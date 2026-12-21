---
title: Complementos de ejemplo
description: Hogares, Filtro de chat, Solicitudes de teletransporte, Corazón de zombi y Suministros aéreos compilan con el SDK (API 1.0).
---

# Complementos de ejemplo

Estos cinco plugins se escribieron primero con una sintaxis proyectada de Calx (`P0.1`). Los cinco se compilan como bibliotecas nativas o WebAssembly. Calcite prueba ambas versiones.

| Complemento | Qué pone a prueba | Archivo |
| --- | --- | --- |
| Hogares | Comandos, datos persistentes por jugador, teletransporte | [`homes/homes.calx`](homes/homes.calx) |
| Filtro de chat | Eventos que pueden cancelar o modificar lo que ocurre, manejo de cadenas | [`chatfilter/chatfilter.calx`](chatfilter/chatfilter.calx) |
| Corazón de zombi (botín de mob personalizado) | Eventos de entidades y botín, creación de un objeto | [`zombieheart/zombieheart.calx`](zombieheart/zombieheart.calx) |
| Solicitudes de teletransporte (teletransporte entre regiones) | Mensajes entre instancias de región, traspaso de un jugador a otra región | [`tpa/tpa.calx`](tpa/tpa.calx) |
| Suministros aéreos (evento temporal del mundo) | Planificador, instancia global, difusión a todas las regiones | [`supplydrop/supplydrop.calx`](supplydrop/supplydrop.calx) |

Hogares compila con el SDK, con su manifiesto en [`homes/homes.toml`](homes/homes.toml) y su paquete en [`homes/calx.toml`](homes/calx.toml).

Filtro de chat usa [`chatfilter/chatfilter.toml`](chatfilter/chatfilter.toml) y [`chatfilter/calx.toml`](chatfilter/calx.toml). Desde `chatfilter/`, ejecuta `calx build --plugin chatfilter.calx` o `calx build --target wasm32 chatfilter.calx`. Instala el binario junto a `chatfilter.toml` y configura `words`, `action` (`mask`, `block` o `strike`), `strikes_to_mute` y `mute_minutes` en `plugins/chatfilter/config.toml`. Por defecto, la lista de palabras está vacía. La máscara cambia lo que ven los destinatarios, no el texto firmado que reciben. Los operadores pueden usar `/chatfilter mute <player> [minutes]` y `/chatfilter unmute <player>`.

## Solicitudes de teletransporte {#teleport-requests}

`/tpa <jugador>` solicita teletransportarse hasta otro jugador. El destinatario puede pulsar Aceptar o Rechazar, o usar `/tpaccept [jugador]` y `/tpdeny [jugador]`. Sin nombre, se usa la solicitud pendiente más reciente. Los tres comandos usan `tpa.use`. Las solicitudes caducan tras `expire_ticks` (1200 ticks del servidor, unos 60 segundos, por defecto). El teletransporte usa la posición más reciente del destinatario al entregarse la aceptación. Si cualquiera de los jugadores se ha desconectado, no se realiza.

[Manifiesto](tpa/tpa.toml) · [`calx.toml`](tpa/calx.toml)

Corazón de zombi añade un objeto comestible al botín de los zombis abatidos por jugadores. Saqueo en el arma que se empuñaba al morir el zombi aumenta la probabilidad. Desde `zombieheart/`, ejecuta `calx build --plugin zombieheart.calx` o `calx build --target wasm32 zombieheart.calx`. Instala el binario junto a `zombieheart.toml`, concede `registries` y `world_write` y configura `chance`, `looting_bonus` y `heal` en `plugins/zombieheart/config.toml`.

Suministros aéreos coloca cofres con botín cerca de jugadores conectados y retira los que caducan sin abrirse. Desde `supplydrop/`, ejecuta `calx build --plugin supplydrop.calx` o `calx build --target wasm32 supplydrop.calx`. Empaqueta el binario con `supplydrop.toml` como `plugin.toml`. Incluye `data/` en un paquete nativo de confianza o cópialo a `plugins/supplydrop/data/` para cualquiera de las dos versiones. Concede `persistence` y `world_write`.

## Pack links {#pack-links}

Pack links publica paquetes de recursos y da a los jugadores enlaces para descargarlos. `/pack` muestra los paquetes, y al hacer clic en uno se descarga en el navegador. El comando usa `packlink.use`.

Compila [`packlink.calx`](packlink/packlink.calx) desde `packlink/` con `calx build --plugin packlink.calx` o `calx build --target wasm32 packlink.calx`. Instala el binario junto a [`packlink.toml`](packlink/packlink.toml). Pon zips terminados, o carpetas con un `pack.mcmeta`, en `plugins/packlink/files/`, y escribe sus nombres en `plugins/packlink/config.toml`, por ejemplo `packs = ["blocks.zip", "sounds"]`. Los jugadores descargan desde el propio puerto del juego. Consulta [Paquetes de recursos](../../docs/plugins/resource-packs.md).

## Demostración para clientes con mods {#modded-client-showcase}

Compila [`modded_showcase.calx`](modded_showcase/modded_showcase.calx) desde `modded_showcase/` con `calx build --plugin modded_showcase.calx` o `calx build --target wasm32 modded_showcase.calx`. Instala el binario junto a [`modded_showcase.toml`](modded_showcase/modded_showcase.toml). Concede `registries` y `modded_clients` a `[plugins.modded_showcase]` en `plugins/capabilities.toml`.

Usa un servidor de pruebas: los clientes que no anuncien `modded_showcase:version` en `minecraft:register` antes de responder a Select Known Packs no pueden entrar. El servidor sincroniza el tipo de daño `modded_showcase:resonance` y envía un reto de versión de un byte (`1`) por `modded_showcase:version`. El cliente comprueba la entrada del registro y responde por el mismo canal con un byte que indica la versión que admite. Solo la versión `1` permite terminar la configuración. La prueba TCP simula este cliente; no se incluye un mod de cliente para Fabric ni para NeoForge.

## Demostraciones de generación de mundo e IA y combate de criaturas {#world-generation-and-mob-aicombat-showcases}

- [Generación de mundo](../../../../../plugins/samples/worldgen_showcase/README.md): Sustituye el terreno de la superficie por crestas de granito con vetas de diorita determinadas por la semilla.
- [IA y combate de criaturas](../../../../../plugins/samples/mob_ai_showcase/README.md): Hace que los zombis cacen cerdos y reciban la mitad del daño.

## Cómo se estructura un plugin {#how-a-plugin-is-laid-out}

Un plugin es un único módulo con una declaración `@plugin(...)`. Su código se reparte en tres tipos de lugar:

- **`region { ... }`** contiene los manejadores que se ejecutan dentro de una región: eventos, comandos de jugadores y mensajes enviados a un jugador o a una posición. Hay una copia por región (D16), pero no tiene campos. Dentro de él, `region` es la región actual.
- **`global { ... }`** contiene la instancia global: temporizadores, estado de todo el mundo y mensajes enviados a `global`. Hay exactamente una. Dentro de él, `global` es la propia instancia.
- **Nivel superior** contiene tipos, configuración, permisos, objetos y funciones que funcionan en cualquier sitio. Un comando que pueda ejecutar la consola también vive aquí, porque un comando de jugador corre en su región y el de la consola en la instancia global, así que su cuerpo solo puede usar lo que tienen ambos.

Tres nombres están siempre disponibles: `config` (la configuración del plugin, igual en todas las regiones durante un tick), `server` (el directorio de jugadores, difusiones y tiempo) y las propias declaraciones del plugin.

## Sintaxis usada en los borradores {#syntax-used-in-the-drafts}

| Sintaxis | Significado |
| --- | --- |
| `let x = ...`, `var x = ...` | Una variable inmutable o mutable |
| `T?`, `none`, `if let x = opt { }` | Un valor opcional. No existe null (D23) |
| `let x = opt else <return, fail or similar>` | Desenvuelve un opcional o sale de la función |
| `a ?? b` | `a` si tiene valor, si no `b` |
| `fn f() -> T ! E`, `fail e` | Una función que puede fallar con un `E` en lugar de devolver un `T` |
| `t"<green>Hi {name}"` | Un componente de texto. Las etiquetas se validan en tiempo de compilación y las cadenas interpoladas se escapan, así que el nombre de un jugador no puede inyectar formato. Los valores `Text` interpolados se insertan como componentes |
| `\|p\| { ... }`, `p.after(ticks: n) \|p\| { ... }` | Una clausura, y una clausura pasada como último argumento |
| `@attribute(args)` | Un atributo al que la API del host da significado, como `@command` o `@save` |
| `send target Msg { ... }` | Envía un mensaje a un jugador, a `global` o a `region_at(world, pos)` |
| `struct Name(String)`, `name.0` | Un tipo envoltorio de un solo campo |
| `Item.red_dye`, `EntityKind.zombie` | Una constante generada a partir de los datos de vanilla, nombrada con su ID vanilla. Los enums escritos a mano, como `MoveCause.Walk`, usan mayúsculas |

### Atributos que define la API del host {#attributes-the-host-api-defines}

| Atributo | Sobre | Significado |
| --- | --- | --- |
| `@plugin(id:, name:, version:, api:)` | el módulo | Metadatos del plugin. `api` es la versión mayor de la API del host (D35) |
| `@config` | un struct | Se carga desde `plugins/<id>/config.toml`, rellenando huecos con los valores predeterminados de los campos. Una recarga surte efecto en la barrera del tick |
| `@derived` | un campo de config | Se calcula a partir de los demás campos cada vez que carga la configuración y luego se comparte en solo lectura |
| `@permission(node, default:)` | un `const` | Declara un nodo de permiso, con `everyone` u `op` como valor predeterminado |
| `@save(per: Player \| Chunk \| Entity)` | un struct | Datos persistentes ligados a ese objeto, en los archivos de Calcite junto al mundo (D36) |
| `@session(per: Player)` | un struct | Datos ligados a un jugador en línea, nunca guardados |
| `@save var` | un campo global | Estado global persistente |
| `@message` | un struct | Un tipo que puede enviarse entre instancias |
| `@item(id)` | un `const` | Un objeto personalizado, creado a partir de un objeto vanilla y componentes de datos |
| `@command(path, permission:)` | una función | Un comando. La ruta y los parámetros forman el árbol Brigadier |
| `@on(Event, priority:)` | una función | Un manejador de evento |
| `@receive` | una función | Procesa un mensaje, elegido según el tipo de mensaje |
| `@every(ticks:)` | una función global | Un temporizador en la fase global |

## Lo que definieron los borradores {#what-the-drafts-found}

Estos son los resultados de diseño. Los que ya son decisiones están registrados en [`../../docs/decisions.md`](../../docs/decisions.md).

1. **Las regiones no guardan estado de plugins (D42).** Las regiones se dividen y fusionan (D22), así que el estado guardado por región obligaría al código del plugin a dividirlo y fusionarlo. Ninguno de los cinco ejemplos lo necesitó. El estado vive en jugadores, chunks y entidades (y se mueve con ellos), en la instancia global o en la configuración, cuyos valores derivados se comparten en solo lectura.
2. **Vistas y handles (D43).** `Player`, `Region`, los datos de chunk y otros objetos vivos son *vistas*: referencias que no pueden almacenarse, capturarse en una clausura ni enviarse. Solo son válidas en el manejador que las recibió, lo que convierte el aislamiento por región en una comprobación en tiempo de compilación. `PlayerRef` y otros handles (D24) sí pueden almacenarse y enviarse, y resolver uno devuelve una vista únicamente en la región donde está el objeto. El código de un plugin nunca escribe tiempos de vida.
3. **Las clausuras que corren después solo capturan valores enviables.** Una tarea o callback puede dispararse después de que el jugador pase a otra región, así que vuelve a recibir al jugador como una vista nueva (`p.after(...) |p| { ... }`) en lugar de capturar la anterior. El compilador comprueba las capturas.
4. **La aleatoriedad y el tiempo vienen del host (D44).** Cada plugin tiene su propio flujo aleatorio por región y uno en la instancia global, nunca el de vanilla, de modo que instalar un plugin no altera las tiradas siguientes de vanilla. `server.now()` es la hora del reloj de pared capturada una vez al inicio del tick y guardada en el registro de entradas, para que las reproducciones coincidan (D21).
5. **El chat se filtra mediante máscara (D45).** Modificar un mensaje de chat firmado rompe su firma. El filtro enmascara rangos usando la propia máscara de filtro de vanilla, que el cliente muestra como `####`. El host convierte rangos de bytes UTF-8 a las posiciones UTF-16 que usa el protocolo.
6. **Los mensajes tienen reglas explícitas de entrega (D46, D50).** Un mensaje se procesa la siguiente vez que corre su destino: un mensaje de una región a `global` enviado durante el manejo de paquetes se procesa más tarde en el mismo tick, un mensaje de la instancia global a una región se procesa en la fase de mundo de esa región en el mismo tick, y un mensaje entre regiones se procesa en el tick siguiente. A un jugador le llega esté donde esté, y si está desconectado se descarta, o se guarda hasta que entre con `offline: keep`. A una posición llega a la región que sea dueña de ese chunk al entregarse, y si el chunk no está cargado el emisor elige `load: true` (cargarlo y entregar) o `load: false` (entregar la próxima vez que se cargue).
7. **Los eventos llevan instantáneas de hechos de otras regiones.** Un zombi puede morir por una flecha disparada desde otra región, así que `EntityDeath` lleva al atacante como `PlayerRef` y una copia del arma, en lugar de que el manejador cruce regiones.
8. **El teletransporte es una solicitud resuelta en la barrera del tick.** `p.teleport(location)` y `p.teleport_to(player_ref)` traspasan al jugador a otra región o dimensión si hace falta, cargando primero los chunks. `teleport_to` usa la posición del objetivo en la barrera. Los fallos vuelven a un callback en la región del jugador.
9. **Cada región puede leer un directorio de jugadores.** Nombres, handles, mundos y posiciones, tomados en instantánea al inicio de cada tick en orden fijo. Los comandos lo usan para resolver argumentos de jugador, y la instancia global lo usa para elegir jugadores.
10. **Los eventos de grano grueso mantienen baratos los manejadores.** `PlayerMoveBlock` se dispara solo cuando un jugador entra en un bloque nuevo. Los manejadores de movimiento son la fuente más común de lag de plugins en otros servidores.
11. **Los atributos necesitan un mecanismo de generación de código en Calx.** Casi toda funcionalidad de la API del host aquí es un atributo (`@command`, `@save`, `@message` y el resto). Calx necesita una forma de que una biblioteca defina atributos que generen código en tiempo de compilación, el mismo mecanismo que necesita la generación de código de paquetes (`P4.1`), para que la API del host no quede fija en el compilador.
12. **Puntos de paridad con vanilla para el inventario de sistemas globales (`P0.4`).** Los selectores de entidades (`@a[distance=..10]`, `@p`) y los argumentos de nombre de jugador deben ver a los jugadores de todas las regiones, y las difusiones deben llegar a todas las regiones en el mismo tick.

## Qué necesita Calx (para `CALX_SPEC.md` v0) {#what-calx-needs-for-calxspecmd-v0}

- Módulos e importaciones, funciones libres, argumentos con nombre y valores predeterminados de parámetros
- Structs con valores predeterminados en campos, structs envoltorio de un campo, enums y `match` con patrones para enums y opcionales
- Igualdad, hash y orden derivados para tipos planos, de modo que un `HomeName` pueda ser clave de mapa
- Una forma de que un tipo defina cómo aparece en texto, para poder interpolar `{config.mute_for}`
- Interfaces con constantes asociadas (el `parser` de `Argument`) y genéricos (`List<T>`, `Map<K, V>`, `SortedMap`, `LinkedMap`)
- Opcionales con `if let`, `let ... else`, `??` y `map`/`or`, y comparar un `T?` con un `T`
- Tipos de error (`! E`, `fail`), para que un comando pueda fallar con un mensaje
- Clausuras, sintaxis de clausura final y comprobación de capturas para clausuras que corren después
- Vistas como referencias de segunda clase, para que el código de plugins no necesite tiempos de vida
- Una propiedad "enviable" que el compilador deduce para cada tipo: datos planos y handles sí, vistas y clausuras no
- `send` como parte de los actores de región, con destinos proporcionados por la biblioteca
- Atributos definidos por biblioteca y generación de código en tiempo de compilación, y prefijos de literales de cadena definidos por biblioteca como `t"..."` validados en tiempo de compilación
- `let`/`var`, `+=`, `and`/`or`/`not`, `for ... in` y conversiones numéricas explícitas como `f64(x)`

## Qué necesita la API del host (para `HOST_API.md`) {#what-the-host-api-needs-for-hostapimd}

- **Plugin y configuración:** metadatos, configuración TOML con valores predeterminados, recarga en la barrera del tick, valores derivados de configuración
- **Permisos:** nodos, valores predeterminados `everyone`/`op`, `has`
- **Datos:** datos guardados por jugador, chunk y entidad, datos de sesión por jugador, estado global guardado y adición de campos sin romper datos antiguos
- **Comandos:** rutas literales, argumentos tipados con valores predeterminados, interfaz `Argument` (analizador de cliente, análisis, sugerencias), remitentes jugador y consola, mensajes de fallo, argumentos `PlayerRef` para jugadores en línea o desconectados
- **Texto:** literales etiquetados, acciones de clic y hover, unión y concatenación
- **Jugadores:** `send`, `name`, `ref`, `location`, `block_position`, `eye_position`, `has`, `heal`, `teleport`, `teleport_to`, `after`, `data`
- **Tareas:** tareas diferidas por jugador que se mueven con el jugador y pueden cancelarse, y temporizadores globales
- **Eventos:** `PlayerMoveBlock` con su causa, `PlayerChat` (cancelar, enmascarar), `EntityDeath` (tipo, muerte por jugador, instantánea del arma, botín), `ItemConsumed`, `ContainerOpen`, con prioridades
- **Objetos:** objetos personalizados a partir de objetos vanilla y componentes de datos, `is`, `stack`
- **Mundo:** `top_y` por mapa de altura, `block`, `set_block` (con o sin botín), `block_entity` tipado, `chunk_at`, `play_sound`, `particles`
- **Botín:** mesas de botín y semillas en contenedores, y datapacks de plugin
- **Mensajes:** a un jugador (descartar o guardar si está desconectado), a `global`, a una posición (cargar o esperar), manejadores `@receive`
- **Servidor:** directorio de jugadores, `broadcast` (opcionalmente a un permiso), `broadcast_sound`, `now`, `tick`
- **Aleatoriedad:** `region.random()`, `global.random()`
- **Registros:** constantes tipadas para tipos de entidad, objetos, bloques, encantamientos, sonidos, partículas y mapas de altura, generadas desde los datos de vanilla (Fase 2)

## Preguntas abiertas {#open-questions}

- **Esperar entre ticks.** El flujo de solicitudes de teletransporte se reparte en cinco manejadores. Algo como `await` entre ticks permitiría leerlo de arriba abajo. Revisar cuando la Fase 7 muestre con qué frecuencia lo necesitan los plugins.
- **Cachés de región.** Si un plugin real necesita estado por región, añadir una caché que el host pueda descartar en cualquier división o fusión. Ninguno de los ejemplos la necesitó.
- **Mensajes imposibles de entregar.** Un mensaje a un jugador que se desconectó se descarta en silencio. Un plugin podría querer saberlo.
- **Mensajes retenidos y actualizaciones de plugins.** Un mensaje retenido para un chunk sin cargar o un jugador desconectado puede sobrevivir a la versión del plugin que lo envió, así que los tipos de mensaje necesitan las mismas reglas para añadir campos que los datos guardados.
- **Renombrar campos guardados.** Añadir un campo es seguro. Renombrar uno necesita una forma de indicar cómo se llamaba antes.
