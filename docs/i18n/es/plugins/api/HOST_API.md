---
title: Borrador de la API del host
description: El contrato único contra el que compilan tanto los plugins nativos en Calx como los complementos WASM.
---

# Borrador de la API del host

Estado: borrador v0 (`P0.5`). Este es el contrato único contra el que compilan ambos tipos de plugin. Los enlaces nativos de Calx, las importaciones WASM y la documentación de referencia se generan todos a partir de aquí, así que todo lo descrito debe funcionar en ambos tipos de plugin. Las llamadas están escritas tal como las ve un plugin en Calx, en la sintaxis proyectada de los [complementos de ejemplo](../samples/README.md). La definición real se escribe en la Fase 7 (`P7.1`).

## Reglas {#rules}

Provienen de [`docs/decisions.md`](../../docs/decisions.md):

- **Llamadas por lotes.** Una llamada mueve un lote de datos, no un bloque individual.
- **Instancias.** Cada plugin se ejecuta como una instancia por región más una instancia global, y las instancias se comunican mediante mensajes (D16). El código de región no guarda estado propio (D42).
- **Vistas y handles.** Los objetos vivos son vistas que duran un solo manejador. Los handles pueden almacenarse y enviarse (D24, D43). Un handle obsoleto devuelve un error que el plugin debe gestionar.
- **Límites.** Los plugins nativos solo acceden a esta API salvo que estén marcados como confiables en la configuración del servidor (D15).
- **Determinismo.** La aleatoriedad y el tiempo vienen del host (D44). Los resultados de la E/S de plugins son entradas (D21).
- **Semver.** Un plugin compilado contra la versión mayor N carga en cualquier Calcite con la misma versión mayor (D35).
- **Documentado.** Cada función, tipo y evento lleva un comentario de documentación, y la compilación falla sin él. La documentación de referencia se genera a partir de esos comentarios (D41).

## Lo que necesita un buen desarrollo de plugins de esta API {#what-great-plugin-development-needs-from-this-api}

Este es el listón para el borrador. Cada caso debería ocupar unas pocas líneas.

| Necesidad | Dónde se cubre |
| --- | --- |
| **Eventos tipados** con prioridades y cancelación, ejecutados en la región donde ocurrió el evento | [Eventos](#events) |
| **Comandos** declarados como árboles al estilo Brigadier y enviados al cliente, para que los comandos de plugins tengan el mismo autocompletado y validación de argumentos que los de vanilla | [Comandos](#commands) |
| **Datos persistentes** por jugador, entidad, chunk y mundo, guardados en archivos propios de Calcite junto al mundo (D36). Los datos que deben viajar con un objeto o una entidad usan el componente `custom_data` de vanilla | [Datos](#persistent-and-session-data) |
| **Texto** construido a partir de componentes, con una sintaxis corta de formato para colores y estilos | [Texto](#text) |
| **Planificación** por ticks, en la región o en la instancia global | [Planificación](#scheduling) |
| **Mensajería** entre las instancias de un plugin, incluido el traspaso de un jugador de una región a otra | [Mensajes](#messages) |
| **APIs entre plugins**: un plugin puede exportar funciones tipadas y mensajes para otros plugins | [Qué exponen los plugins](#plugins-expose) |
| **Permisos**: nodos de permiso con valores predeterminados por nivel de op | [Permisos](#permissions) |
| **Contenido personalizado sin mods de cliente**: componentes de datos, modelos de objetos, diálogos y registros de datapacks | [Objetos](#items-and-custom-content) |
| **Perfilado**: tiempo de tick por plugin y por manejador, siempre activo | [Límites y perfilado](#limits-panics-and-profiling) |

## Dos capas {#two-layers}

La API tiene dos capas, y solo la inferior es el contrato estable:

1. **La ABI.** Funciones planas con argumentos simples: enteros, flotantes, handles (de 64 bits), búferes de bytes y cadenas UTF-8 como puntero y longitud. Los plugins nativos la reciben como una tabla de punteros a función. Los complementos WASM reciben las mismas funciones como importaciones del módulo `calcite_v1`. Se versiona por la versión mayor de la API, y las versiones menores solo añaden funciones. Esta capa es lo que cubre semver (D35).
2. **La biblioteca `calcite`.** Lo que usa realmente el código del plugin: vistas, atributos, texto `t"..."`, eventos tipados, el árbol de comandos a partir de firmas de función. Se compila dentro del plugin y llama a la ABI. Puede cambiar entre versiones sin romper plugins ya compilados. Un SDK de WASM para otro lenguaje (`P9.6`) es su propia biblioteca sobre la misma ABI.

### Cómo la biblioteca se apoya en la ABI {#how-the-library-meets-the-abi}

- **Cada llamada lleva un contexto**: la invocación del manejador desde la que se hizo. Así el host conoce la región, comprueba que una vista se use en el sitio correcto, imputa el tiempo al plugin y aplica los presupuestos. No se puede confiar en que un plugin WASM trate las vistas como de segunda clase, así que el host verifica en tiempo de ejecución lo que el compilador de Calx ya verificó.
- **Las vistas son handles más el contexto.** `Player` en un manejador es el handle del jugador, válido solo en esa invocación y solo en esa región.
- **Los datos guardados, datos de sesión y mensajes son bytes.** La biblioteca los codifica como un compuesto NBT indexado por nombres de campo. Se lee con herramientas NBT corrientes, acepta campos nuevos con sus valores predeterminados y usa el mismo formato tanto si los datos se guardan, se retienen para entrega posterior o se envían entre regiones. El host posee los bytes, de modo que los datos pueden moverse con un jugador entre regiones y sobrevivir a una recarga de plugin. La biblioteca decodifica un valor la primera vez que un manejador lo toca y lo vuelve a escribir al final del manejador si cambió.
- **El texto cruza como componentes de texto NBT**, la misma codificación que usa el protocolo desde 1.20.3, de modo que el host puede validarlo y enviarlo sin conversión.
- **Las instancias de región son intercambiables.** Como el código de región no guarda estado (D42), el host no necesita una instancia por región. Mantiene una por hilo trabajador y ejecuta el trabajo de la región que toque. Dividir o fusionar regiones no cuesta nada a los plugins.

## Dónde se ejecuta el código {#where-code-runs}

| Lugar | Ejecuta | Puede usar |
| --- | --- | --- |
| `region { }` | Eventos, comandos de jugadores, mensajes a un jugador o posición, tareas sobre un jugador | Vistas de cualquier cosa en la región, todo lo de "en cualquier sitio" |
| `global { }` | Temporizadores `@every`, mensajes a `global`, `@load` y `@unload` | Sus propios campos `@save`, el directorio de jugadores, todo lo de "en cualquier sitio". Sin vistas: la fase global solo ve regiones mediante mensajes |
| Nivel superior | Tipos, configuración, permisos, objetos y comandos que puede ejecutar la consola | Solo lo que funciona en ambos: `config`, `server`, `send`, el remitente |

Un comando de jugador se ejecuta en la región del jugador durante la fase de paquetes. Un comando de consola se ejecuta en la barrera (D50). Por eso un comando usable desde consola solo tiene acceso a lo que funciona en ambos sitios.

## El manifiesto {#the-manifest}

El compilador convierte los atributos en un manifiesto dentro del binario del plugin. El host lo lee al cargarlo, antes de ejecutar nada de código del plugin:

- `@plugin`: ID, nombre, versión, versión mayor de la API, dependencias
- Cada `@command`: su ruta, tipos de argumentos, permiso y contexto en que se ejecuta
- Cada `@on`: el evento y la prioridad. El host solo despacha eventos a los que algún plugin esté suscrito, así que un evento sin suscriptores no cuesta nada
- Cada tipo `@permission`, `@item`, `@config`, `@save`, `@session` y `@message`, con su esquema
- Cada `@export` y cada `@event` definido por el plugin

## Servidor y tiempo {#server-and-time}

| Llamada | Dónde | Qué hace |
| --- | --- | --- |
| `server.tick() -> Tick` | en cualquier sitio | Ticks desde que se creó el mundo (el tiempo de juego de vanilla) |
| `server.now() -> Instant` | en cualquier sitio | Hora del reloj de pared leída una vez al inicio de este tick y registrada en el log de entradas (D44) |
| `server.players() -> List<PlayerInfo>` | en cualquier sitio | El directorio de jugadores al inicio de este tick, en orden fijo. `PlayerInfo` tiene `ref`, `name()`, `uuid`, `world`, `location`, `block_position()` |
| `server.broadcast(text, permission: Permission? = none)` | en cualquier sitio | Envía a todos los jugadores en línea, o a todos los que tengan el permiso. Se reparte en la barrera, en el mismo tick |
| `server.broadcast_sound(sound, volume: f32 = 1.0, pitch: f32 = 1.0)` | en cualquier sitio | Reproduce un sonido a todos los jugadores en línea en su propia posición |
| `Tick`, `Ticks`, `Instant`, `Duration` | tipos | El tiempo de juego y el tiempo real son tipos distintos, así que no se pueden mezclar. `Ticks.seconds(n)` es `20 * n` ticks |

## Jugadores y handles {#players-and-handles}

| Llamada | Dónde | Qué hace |
| --- | --- | --- |
| `p.ref() -> PlayerRef` | región | Un handle hacia este jugador que puede almacenarse y enviarse |
| `p.name() -> String`, `p.uuid() -> Uuid` | región | |
| `p.send(text)` | región | Un mensaje de chat del sistema |
| `p.location() -> Location`, `p.block_position() -> BlockPos`, `p.eye_position() -> Vec3` | región | `Location` es mundo, posición y rotación, un valor plano |
| `p.has(permission) -> bool` | región | |
| `p.heal(amount: f32)` | región | Puntos de salud, con tope en la salud máxima |
| `p.teleport(to: Location)` | región | Una solicitud. Dentro de la región ocurre de inmediato. Si no, el jugador se traspasa en la barrera tras cargarse los chunks de destino |
| `p.teleport_to(target: PlayerRef, on_fail: \|Player, TeleportError\|)` | región | Resuelve la posición de `target` en la barrera, de modo que el jugador llega a donde esté el objetivo en ese momento |
| `p.after(ticks: Ticks, \|Player\| { }) -> Task` | región | Consulta [Planificación](#scheduling) |
| `p.data(T) -> view of T` | región | Consulta [Datos](#persistent-and-session-data) |
| `ref.name() -> String`, `ref.online() -> bool` | en cualquier sitio | Desde el directorio. Funciona para jugadores desconectados que el servidor ya haya visto |
| `ref == other` | en cualquier sitio | Los handles se comparan por jugador |

Las entidades tienen la misma forma: una vista `Entity` con `kind`, `ref() -> EntityRef`, posición, `data(T)` y las llamadas de entidad viva (`heal`, efectos, atributos) cuando el tipo las admite.

## Mundo y bloques {#world-and-blocks}

| Llamada | Dónde | Qué hace |
| --- | --- | --- |
| `region.world -> World` | región | El mundo en el que está esta región. Una vista |
| `world.block(pos) -> BlockState` | región | `state.is(Block.chest)` comprueba el tipo de bloque |
| `world.set_block(pos, state, drops: bool = false)` | región | Actualiza vecinos y clientes igual que `setBlock` de vanilla con sus banderas predeterminadas |
| `world.blocks(box) -> BlockBuffer`, `world.set_blocks(buffer)` | región | Las versiones por lotes: una sola llamada para una caja completa de estados de bloque |
| `world.top_y(x, z, Heightmap) -> i32` | región | El bloque más alto según uno de los mapas de altura de vanilla |
| `world.block_entity(pos, T) -> T?` | región | Un handle tipado de entidad de bloque, como `Chest`, o none si no lo es |
| `chest.set_loot_table(key, seed: i64)` | región | Botín generado al abrirse por primera vez, igual que los cofres de mazmorras |
| `world.chunk_at(pos) -> Chunk` | región | Una vista del chunk, para `data(T)` |
| `world.play_sound(sound, at: Vec3, volume, pitch)`, `world.particles(particle, at, count, spread)` | región | Enviado a los jugadores en rango, igual que en vanilla |
| `region.random() -> Random` | región | El flujo aleatorio propio de este plugin en esta región (D44) |
| `global.random() -> Random` | global | El flujo aleatorio propio de este plugin en la instancia global |

Una posición fuera de los chunks de la región es un error. Con D47 eso solo pasa cuando el código intenta alcanzar espacio sin cargar, lo cual requiere un mensaje en su lugar.

## Datos persistentes y de sesión {#persistent-and-session-data}

| Declaración | Vive | Se guarda | Se mueve con |
| --- | --- | --- | --- |
| `@save(per: Player) struct T` | Con el jugador, indexado por UUID | Junto al mundo (D36) | El jugador |
| `@save(per: Entity) struct T` | Con la entidad, indexado por UUID | Junto al mundo | La entidad |
| `@save(per: Chunk) struct T` | Con el chunk | Junto al mundo, con el chunk | El chunk, a través de divisiones y fusiones |
| `@session(per: Player) struct T` | Con el jugador en línea | Nunca | El jugador, hasta que se desconecta |
| `@save var x` en `global { }` | En la instancia global | Junto al mundo | Nada, solo hay una |

- `x.data(T)` devuelve una vista de los datos, creada con los valores predeterminados de los campos la primera vez.
- Los datos que deban viajar con un objeto, o sobrevivir a un paso por vanilla en una entidad, van en el componente `custom_data` de vanilla.
- Añadir un campo es seguro. `@was("old_name")` en un campo lee datos guardados bajo su nombre anterior. `@migrate fn` en el tipo convierte datos de una versión anterior del plugin cuando cambiaron los tipos de los campos.
- Los datos se guardan con el autoguardado del mundo y al apagar.

## Configuración {#config}

- `@config struct Config` se carga desde `plugins/<id>/config.toml`. Las claves que faltan toman los valores predeterminados de los campos, y el host escribe un archivo completo en el primer arranque.
- `config` es idéntico en todas partes durante un tick. Una recarga (`/calcite reload <plugin>`) surte efecto en la barrera.
- Los campos `@derived` se calculan tras cada carga y se comparten en solo lectura.
- Una configuración inválida hace fallar la recarga mostrando el error, y se conserva la configuración anterior.

## Texto {#text}

- `t"<green>Hello <white>{name}"` construye un componente de texto en tiempo de compilación. Las etiquetas son al estilo MiniMessage (colores, estilos, `<click:...>` y `<hover:...>`), verificadas por el compilador. Las cadenas interpoladas se escapan. Un `Text` interpolado se inserta como componente.
- `text.on_click(run: String)`, `on_click(suggest: String)`, `on_click(open_url: String)`, `text.on_hover(Text)`.
- `a + b` y `Text.join(separator, list)` combinan texto.
- `Text.translatable(key, args)` usa el idioma del cliente.

## Comandos {#commands}

- `@command(path, permission:)` sobre una función. Las palabras de la ruta son literales (`"chatfilter mute"`), y los parámetros tras el remitente son argumentos, en orden. Un parámetro con valor predeterminado es opcional.
- El primer parámetro indica quién puede ejecutarlo: `Player` (solo jugadores, en su región), o `Sender` (jugadores y consola, por lo que la función debe estar en el nivel superior).
- Los tipos de argumento provienen de los analizadores de vanilla (`i32` con límites, `f64`, `bool`, `String` como palabra, cadena entrecomillada o resto codicioso, `BlockPos`, `Vec3`, `Duration`, argumentos de objeto, bloque y entidad) o de un tipo de plugin que implemente `Argument`:

```calx
interface Argument {
    const parser: Brigadier       // qué valida el cliente mientras escribes
    fn parse(raw: String) -> Self ! Text
    fn suggest(s: Suggest, sender: Player)
}
```

- Los argumentos `PlayerRef` autocompletan con cualquier jugador que el servidor haya visto, en línea o desconectado, como `/ban`.
- Fallar con `Text` se lo muestra en rojo al remitente, igual que los errores de comandos de vanilla.
- El host envía los comandos de plugins a los clientes como parte del árbol de comandos de vanilla, filtrados por permiso, de modo que cada cliente solo ve lo que puede ejecutar.

## Eventos {#events}

- `@on(Event, priority: early | normal | late | observe)` sobre una función en `region { }`.
- Los manejadores se ejecutan en la región donde ocurre el evento, en el punto del código de vanilla donde ocurre, antes de que vanilla actúe según el resultado.
- Dentro de una prioridad, los plugins se ejecutan en un orden fijo: primero las dependencias y después por ID de plugin. Nada depende del momento de carga.
- `early`, `normal` y `late` pueden cambiar el resultado. `observe` corre al final, ve el resultado definitivo y no puede cambiarlo.
- Un evento cancelado sigue cancelado a menos que un manejador posterior lo descancele explícitamente.
- `event_cancel` devuelve `denied` cuando el evento no se puede cancelar. Un `block_break` no se puede cancelar cuando las recompensas de progresos que provoca ejecutan algo que el servidor no puede deshacer, como un comando de un plugin o un cambio en otro jugador: para entonces el bloque ya no está y la función de recompensa ya se ejecutó. Sus `drops` y `xp` se pueden seguir cambiando.
- Los eventos llevan vistas para lo que está en la región e instantáneas para lo que puede estar en otro sitio.

Los eventos que necesitan los ejemplos:

| Evento | Campos | Puede cambiar |
| --- | --- | --- |
| `PlayerMoveBlock` | `player`, `from`, `to: BlockPos`, `cause: MoveCause` (`Walk`, `Teleport`, `Vehicle`, `Pushed`) | cancelar (devuelve al jugador atrás) |
| `PlayerChat` | `player`, `message: String` | `cancel()`, `mask(range)` (D45) |
| `EntityDeath` | `entity`, `player_kill: PlayerRef?` (un jugador lo hirió en los últimos 100 ticks), `weapon: ItemStack?` (una instantánea), `drops: List<ItemStack>`, `xp: i32` | `drops`, `xp` |
| `ItemConsumed` | `player`, `item: ItemStack` | cancelar (conserva el objeto, no da comida) |
| `ContainerOpen` | `player`, `block_position: BlockPos?`, `container` | cancelar |

El primer conjunto completo (Fase 7) cubre además entradas y salidas, rotura y colocación de bloques, interacción con bloques y entidades, daño, clics de inventario, soltar y recoger objetos, reaparición, cambios de mundo, explosiones y portales.

## Planificación {#scheduling}

| Llamada | Dónde | Qué hace |
| --- | --- | --- |
| `p.after(ticks: n) \|p\| { }` | región | Se ejecuta en la región en la que esté el jugador cuando se dispare. Se descarta si se desconecta. Devuelve una `Task` |
| `e.after(ticks: n) \|e\| { }`, `chunk.after(...)` | región | Lo mismo para una entidad o un chunk |
| `task.cancel()` | en cualquier sitio | `Task` es un handle, así que puede guardarse en datos de sesión o guardados |
| `@every(ticks: n)` | global | Un temporizador repetitivo en la fase global. `n` se vuelve a leer después de cada ejecución |

La clausura de una tarea solo puede capturar valores enviables (D43). La biblioteca codifica las capturas para que una tarea sobreviva cuando su jugador pasa a otra región.

## Mensajes {#messages}

| Llamada | Dónde | Qué hace |
| --- | --- | --- |
| `send player_ref Msg { }` | en cualquier sitio | A la región del jugador. Se descarta si está desconectado |
| `send player_ref Msg { }, offline: keep` | en cualquier sitio | Se guarda junto a sus datos hasta que se conecte |
| `send global Msg { }` | región | A la instancia global de este plugin |
| `send region_at(world, pos, load: true) Msg { }` | en cualquier sitio | A la región a la que pertenezca ese chunk al entregarse. Carga primero el chunk |
| `send region_at(world, pos, load: false) Msg { }` | en cualquier sitio | Se guarda junto al chunk hasta que vuelva a cargarse (D46) |
| `@receive fn f(p: Player, m: Msg)` | región | Un mensaje dirigido a un jugador |
| `@receive fn f(m: Msg)` | región o global | Un mensaje dirigido a una posición o a `global` |

- Un mensaje se procesa la siguiente vez que corre su destino (D50).
- La entrega se ordena por región emisora y luego por orden de envío (D20).
- Los tipos `@message` solo contienen valores enviables: datos planos y handles.

## Permisos {#permissions}

- `@permission("node", default: everyone | op | op(level))` declara un nodo.
- `p.has(node)` lo comprueba.
- Los plugins nativos y WASM con `providers` pueden llamar a `provider_claim(PROVIDER_PERMISSIONS, "", PROVIDER_MODE_REPLACE, priority)` durante la carga. Gana el de mayor prioridad y, en caso de empate, el primero en cargarse. Para elegir un candidato por ID, escribe `permissions = "ranks"` en el nivel superior de `plugins/overrides.toml`. Calcite avisa de los conflictos en el registro y en el chat de los operadores.
- El destino de `CALL_KIND_PROVIDER` es el identificador de la reserva. `invocation_input` contiene la operación `u32` (consulta = 0) y el identificador de jugador `u64`, ambos en little-endian, seguidos del nodo en UTF-8. En la región se pueden consultar `player_uuid`, `player_location` y `world_name`. Escribe un byte con `invocation_output`: 1 permite, 0 deniega y 2 hereda del padre.
- Los nodos de vanilla empiezan por `minecraft.command.<command>` y añaden un segmento por cada literal consecutivo. Los cuatro modos de `gamemode` también tienen nodos: `minecraft.command.gamemode.creative` incluye `gmc`. `tell` y `w` usan `minecraft.command.msg`. El hijo tiene prioridad. Sin decisión o sin proveedor se aplican los requisitos de vanilla. Un permiso no cambia el nivel de operador ni habilita selectores. `execute run` comprueba por separado el comando anidado.
- Las decisiones caducan en cada tick. Tras cambiar un rango o grupo, el proveedor activo puede llamar a `permission_invalidate()` desde un callback de red, global o regional, pero no durante una consulta de permisos. Las decisiones caducan en cuanto el callback termina correctamente. Calcite revisa por turnos los árboles de los jugadores conectados y envía los cambios sin necesidad de reconectar. Los comandos usan las decisiones actuales, no el último árbol enviado. Si el plugin no tiene tiempo para responder a una consulta necesaria, el comando no se ejecuta.

## Objetos y contenido personalizado {#items-and-custom-content}

- `@item("id") const X = CustomItem { base: Item.x, components: [...] }` declara un objeto construido a partir de un objeto vanilla y componentes de datos. Los clientes no necesitan mods ni paquete de recursos.
- El host marca cada pila con `{"calcite:item": "<plugin>:<id>"}` en `custom_data`. `stack.is(X)` lo comprueba y `X.stack(count:)` crea una.
- `Component.*` cubre los componentes de datos de vanilla (nombre, descripción, rareza, brillo, tamaño máximo de pila, consumible, comida, modelo de objeto y el resto), generados a partir de los registros de vanilla.
- Más adelante (`P9.7`): diálogos, modelos de objetos desde un paquete de recursos aportado por el plugin y entradas de registro de datapacks (encantamientos, mesas de botín, tipos de daño).
- Los plugins pueden incluir un datapack en `plugins/<id>/data/`, que se carga junto con los del mundo. La mesa de botín de suministros aéreos es un ejemplo.

## Registros {#registries}

Constantes tipadas para todo lo que contienen los registros de vanilla, generadas a partir de los datos de vanilla (Fase 2): `Block`, `Item`, `EntityKind`, `Enchantment`, `Sound`, `Particle`, `Heightmap`, `MobEffect`, y claves como `LootTableKey`, `WorldKey`. Se nombran según su ID vanilla (`Item.red_dye`). Las entradas de datapacks desconocidas en tiempo de compilación se buscan por clave al cargar.

## E/S de plugins {#plugin-io}

`async_file` ahora resuelve las rutas desde `plugins/<id>/files/` en vez de `plugins/<id>/`. Sigue pasando `tiles/spawn.json`, no `files/tiles/spawn.json`. El plugin `maps` ahora lee `plugins/maps/files/tiles/spawn.json`.

Indica las rutas relativas que usa tu plugin en las [instrucciones de actualización](../../docs/guide/configuration.md#migrating-plugin-files). Mueve solo los datos a los que accedes mediante la API de archivos. Deja en su sitio los manifiestos, los binarios, la configuración y las bases de datos SQLite. Si el archivo de destino ya existe, compara ambas copias en lugar de sobrescribirlo.

Para las operaciones HTTP, de archivos y de bases de datos:

- `http.get(url) then |response| { }` y similares inician la E/S fuera de los hilos de tick.
- El resultado vuelve en un tick posterior como entrada, registrado en el log de entradas, de modo que una reproducción obtiene el mismo resultado sin repetir la E/S (D21).
- Los complementos WASM solo tienen E/S mediante estas llamadas, y únicamente con las capacidades que les conceda la configuración del servidor. Los plugins nativos confiables también pueden llamar directamente a C (D15).

## Qué exponen los plugins {#plugins-expose}

- **Ciclo de vida:** funciones `@load` y `@unload` en `global { }`.
- **Recarga en caliente:** en una barrera, el host deja de despachar a la versión anterior, conserva todos los datos de cada plugin (son bytes que posee el host), intercambia el código y vuelve a ejecutar `@load`. El código de región no tiene estado, así que no hay nada más que mover. Los campos `@save` de la instancia global pasan con la misma codificación, usando `@was` y `@migrate` para los cambios.
- **APIs exportadas:** `@export fn` y `@export interface` hacen funciones invocables por otros plugins, solo con argumentos enviables. Una llamada desde código de región ejecuta el código de región del otro plugin en la misma región y el mismo contexto de manejador, de forma síncrona. El manifiesto lista las exportaciones y un plugin declara los plugins de los que depende.
- **Eventos de plugin:** `@event struct E` declara un evento al que otros plugins pueden suscribirse con `@on`. `fire E { }` lo despacha en la región actual, con las mismas reglas de prioridad.

## Límites, pánicos y perfilado {#limits-panics-and-profiling}

- Un pánico en un manejador detiene esa instancia del plugin, y su región sigue ejecutando ticks. Un plugin que entra en pánico repetidamente se desactiva (D25).
- Presupuestos de tick: los plugins nativos llevan comprobaciones de presupuesto insertadas por el compilador en los saltos hacia atrás de bucles (`P7.3`). WASM usa la interrupción del runtime. Un manejador que excede su presupuesto se detiene como un pánico.
- Los plugins nativos solo acceden a esta API salvo que sean confiables (D15). Los complementos WASM solo acceden a esta API, siempre.
- El host cronometra cada despacho, así que el tiempo de tick por plugin y por manejador está siempre disponible (`P7.6`).

## Versionado {#versioning}

- El manifiesto indica la versión mayor de la API. Un plugin carga en cualquier Calcite con la misma versión mayor (D35).
- Las versiones menores solo añaden funciones. `host.has(feature)` comprueba una en tiempo de ejecución para que un plugin pueda usar llamadas nuevas cuando estén presentes.
- Eliminar o cambiar una llamada requiere una versión mayor y un ciclo de obsolescencia. Las llamadas obsoletas advierten al cargar.

## Cobertura de los ejemplos (G0.3) {#coverage-of-the-samples-g03}

Cada llamada que hacen los cinco ejemplos y dónde está cubierta aquí:

| Ejemplo | Llamadas | Secciones |
| --- | --- | --- |
| Hogares | `@config`, `@permission`, `@save`, `@session`, `Argument`, `Suggest.add`, `@command`, `p.data`, `p.has`, `p.location`, `p.send`, `p.teleport`, `p.after`, `Task.cancel`, `@on(PlayerMoveBlock)`, `MoveCause`, `on_click`, `on_hover`, `Text.join` | Configuración, Permisos, Datos, Comandos, Jugadores, Planificación, Eventos, Texto |
| Filtro de chat | `@derived`, `@on(PlayerChat)`, `e.cancel`, `e.mask`, `server.broadcast(permission:)`, `server.now`, `Instant`, `Duration`, `Sender`, argumentos `PlayerRef`, `send ..., offline: keep`, `@receive` | Configuración, Eventos, Servidor, Comandos, Mensajes |
| Corazón de zombi | `@item`, `CustomItem`, `Component.*`, `@on(EntityDeath)`, `e.player_kill`, `e.weapon`, `enchantment_level`, `e.drops`, `HEART.stack`, `region.random`, `@on(ItemConsumed)`, `e.item.is`, `p.heal`, `p.eye_position`, `world.particles`, `EntityKind`, `Item`, `Enchantment`, `Particle` | Objetos, Eventos, Mundo, Jugadores, Registros |
| Solicitudes de teletransporte | `@message`, `send player_ref`, `@receive` con un jugador, `p.ref`, `p.name`, `ref.name`, `ref.online`, `p.teleport_to`, `TeleportError`, `p.after`, `LinkedMap` (biblioteca estándar) | Mensajes, Jugadores, Planificación |
| Suministros aéreos | `global { }`, `@save var`, `@every`, `server.players`, `PlayerInfo`, `global.random`, `send region_at(load:)`, `send global`, `server.broadcast`, `server.broadcast_sound`, `server.tick`, `world.top_y`, `Heightmap`, `world.set_block(drops:)`, `world.block`, `world.block_entity(_, Chest)`, `set_loot_table`, `@save(per: Chunk)`, `world.chunk_at`, `world.play_sound`, `@on(ContainerOpen)`, datapacks de plugin | Servidor, Mensajes, Datos, Mundo, Eventos, Objetos |

## Preguntas abiertas {#open-questions}

- **Código asíncrono entre ticks.** `await` entre ticks haría que flujos de varios pasos como las solicitudes de teletransporte se leyeran de arriba abajo (README de ejemplos).
- **Cachés de región.** Si un plugin real necesita estado por región, una caché que el host pueda descartar en cualquier división o fusión (D42).
- **Mensajes imposibles de entregar.** Si un plugin puede pedir aviso cuando se descarta un mensaje.
- **Llamadas entre plugins entre regiones.** Solo se han esbozado las llamadas dentro de la misma región. Todo lo demás es un mensaje.
