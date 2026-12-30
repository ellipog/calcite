---
title: Llamar al host
description: Las llamadas que usa todo plugin: registro, la entrada y la salida de la llamada, tiempo de juego, aleatoriedad, IDs con espacio de nombres y texto.
---

# Llamar al host

Cada contexto tiene solo las llamadas que acepta su ámbito. Las tablas indican qué ámbitos no tienen una llamada y dónde falla en un ámbito que sí la tiene. Cada una es un método del contexto con el mismo nombre que la función: `ctx.server_tick()`, `ctx.id_resolve(...)`.

## Ejemplo {#example}

Una vez por minuto, la instancia global registra el tiempo de juego y el número de jugadores conectados, y luego elige uno al azar con el flujo aleatorio propio del plugin.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` lee un flujo al que el host da una semilla determinista, así que `--replay` elige al mismo jugador. Úsalo, y no la aleatoriedad del sistema, para todo lo que cambie el juego.

## Núcleo {#core}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `abi_version` | La versión de la ABI del host, `major << 16 \| minor`. | |
| `has_feature` | Si el host ofrece una característica, como `FEATURE_ASYNC_IO`. | |
| `has_capability` | Si al plugin se le concedió una capacidad, como `CAP_FILES`. | |
| `plugin_limits` | Cuánta memoria puede tener el plugin y cuánta pila puede usar una llamada, ambas en bytes. La pila es 0 para un plugin nativo. | |
| `late_mark` | Hace que el servidor marque un número en la memoria del plugin cuando una llamada ha agotado su tiempo, para que el plugin pueda terminarla por sí mismo. Para plugins WebAssembly hechos para Paper con `hold_tick`. | `unsupported` para cualquier otro plugin. |
| `last_error` | Por qué falló la última llamada fallida de este manejador, en palabras, o una cadena vacía. | |
| `log` | Escribe una línea en el registro del servidor con el ID del plugin, a un nivel `LOG_LEVEL_*`. | `budget_exceeded` al pasar de 128 líneas o 64 KiB en un manejador. |
| `console_send` | Escribe un mensaje en la consola tal cual, con sus colores y sin el ID del plugin. El archivo de registro tiene su texto. Para responder a un comando, usa `command_reply`. | Como `log`, y `bad_argument` si no es un componente de texto. |
| `plugin_id` | El ID del plugin según `plugin.toml`. | |
| `invocation_input` | Los bytes que el host pasó a esta llamada. Los atributos los leen por ti. | |
| `invocation_output` | Fija el resultado de esta llamada, como la respuesta a una operación de proveedor. Los atributos lo fijan por ti. | |
| `scratch_read` | Parte del único búfer temporal del plugin, la tabla de destinos que el SDK publica al cargar. Es de solo lectura y se conserva hasta que el plugin se descarga. El SDK lo lee. | `bad_handle` para cualquier otro búfer. |
| `scratch_free` | Libera un búfer temporal antes de que termine el manejador. | |
| `take_result` | Un resultado más largo que el búfer que recibió la llamada. El SDK la llama y agranda el búfer. | `not_found` cuando no hay nada guardado. |

## Tiempo y aleatoriedad {#time-and-randomness}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `server_tick` | Los ticks desde que se creó el mundo, el tiempo de juego de vanilla. | `unsupported` en los hilos de trabajo de worldgen. |
| `server_now_millis` | Los milisegundos desde la época Unix, leídos una vez al inicio del tick y grabados, así que todos los que llaman durante el tick ven la misma hora. No disponible en worldgen. | |
| `server_time_zone` | El nombre de la zona horaria de la máquina del servidor en la base de datos tz, como `Europe/Oslo`. `UTC` si la máquina no lo indica. | |
| `server_players` | Un `PlayerInfo` por cada jugador conectado al inicio del tick, en un orden fijo. No disponible en worldgen. | `wrong_phase` donde el host no tiene directorio de jugadores, como durante la carga. |
| `server_broadcast` | Pone en cola un mensaje del sistema para todos los jugadores conectados o solo para los que tengan un permiso. La consola recibe una copia por defecto. Disponible en los ámbitos region, global y server. | `bad_argument` si los bytes no son un componente de texto, el mensaje supera 1 MiB o el permiso no es un nodo válido. `budget_exceeded` cuando la llamada agota sus bytes de efecto. `denied` durante `plugin_broadcast`, incluso en los servicios que invocan sus manejadores. |
| `server_protocol` | La versión del protocolo que habla el servidor. | |
| `server_game_version` | La versión de Minecraft, como `26.4.1`. | |
| `server_build` | Lee el canal, las versiones y los datos de publicación disponibles. | |
| `server_plugins` | Los plugins activos en orden de carga, un par `id version` por línea, sin metadatos de compilación. Fuera de la generación del mundo. Requiere `messaging`. | `budget_exceeded` si supera 1 MiB. |
| `server_data_version` | El número que el juego da al formato de sus datos guardados, que sube con cada versión: 5141 para 26.4.1. | |
| `server_data_packs` | Los paquetes de datos que ha encontrado el servidor y cuáles están activados, como NBT. Con `refresh` los busca antes de nuevo, y eso solo se puede en el ámbito del servidor. | `wrong_scope` con `refresh` en otro ámbito, `wrong_phase` mientras el servidor no está listo para ello. |
| `plugin_description` | Lee la versión declarada de la API, el nombre visible y las dependencias con `messaging`. | Un ID no válido da `bad_argument`. Un complemento ausente o deshabilitado da `not_found`. |
| `random_u64` | 64 bits del flujo propio del plugin en esta región, en la instancia global o en esta etapa de chunk. No disponible en el ámbito net. | |
| `random_bytes` | `len` bytes del mismo flujo. No disponible en el ámbito net. | `bad_argument` por encima de 65.536 bytes. |

`PluginList` de `calcite.plugins` lee una instantánea. `entries` conserva el orden, `enabled` busca un ID exacto y `version` devuelve `none` si el plugin no está. En `on_load`, el ID propio que da `plugin_id` aún no tiene versión o conserva la anterior durante una recarga. Si el reemplazo falla, sigue activa la anterior. Vuelve a leer la lista tras `plugin_enabled` o `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` ordena los plugins compatibles que estén presentes. Un plugin de la lista puede no ofrecer ningún servicio. Consulta las versiones con `plugin_services`. Cuando vayas a usar un servicio, obtén su handle con `service_lookup`.

`PluginDescription.lookup` devuelve una instantánea. `reloadable` es la opción del manifiesto. Una dependencia puede faltar, tener una versión incompatible o coincidir. Una coincidencia no proporciona un identificador de servicio. Vuelve a consultar la descripción tras un cambio. En `on_load`, un plugin ve todavía su descripción anterior, o ninguna en la primera carga. Las versiones posteriores pueden añadir estados de dependencia, que llegan como `DependencyState.Other`.

`ServerBuild.read` no requiere permisos. `commit_time` y `base_time` indican las fechas del commit usado y del último commit de main incluido. `pins_match` comprueba la versión mayor de la API declarada y la versión de Minecraft si se especificó. Comprueba por separado los permisos y la disponibilidad de cada llamada. `channel` es `release`, `nightly`, `maintenance`, `custom` o `dev`, y las versiones posteriores pueden añadir más. Un servidor compilado desde el código fuente es `dev` y no tiene etiqueta, commit ni fechas.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

Se permiten hasta 128 dependencias y 512 comparaciones de versiones. El texto examinado y el resultado tienen un límite de 64 KiB cada uno. Superarlo da `budget_exceeded` y mantiene disponible `server_plugins`.

## IDs y texto {#ids-and-text}

Los registros se identifican con constantes `REGISTRY_*`, o con su propio nombre, como `minecraft:enchantment`, en las llamadas que llegan a cualquier registro del servidor. Un handle de `id_resolve` sigue siendo válido durante toda la ejecución del servidor; resuelve los nombres al cargar y guarda los handles.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `id_resolve` | Un handle para un ID con espacio de nombres, como `minecraft:stone`, en un registro. | `not_found` |
| `id_name` | El ID con espacio de nombres de un handle. | `bad_handle` |
| `id_in_tag` | Si una entrada está en una etiqueta, tal como la definen los paquetes de datos en ese momento. En un [callback de `"feature"`](worldgen.md#feature-types) solo se consultan bloques en la instantánea del registro del lugar de colocación. Si falta la etiqueta, devuelve `0`. | `bad_handle` para una entrada no válida y `wrong_phase` durante la carga. En el callback, `unsupported` para entradas que no sean bloques. Fuera de él, `unsupported` para `loot_table` y `dimension`, `bad_argument` para un ID de etiqueta no válido y `not_found` para una etiqueta desconocida. |
| `entity_type_flags` | Si las entidades de un tipo se pueden generar con `/summon`, son inmunes al fuego, aparecen lejos de los jugadores y pueden estar en un mundo en pacífico. | `not_found` |
| `registry_names` | Los ID de cualquier registro, o los de sus etiquetas. | `not_found` |
| `registry_read` | Lo que dice el archivo de un paquete de datos sobre una entrada, como un encantamiento, en NBT. Están las entradas propias de los paquetes de datos y las de Minecraft. | `not_found`. `unsupported` para lo que el juego define en su código, como los objetos. |
| `tag_entries` | Los ID de una etiqueta de cualquier registro, tal como la definen los paquetes de datos en ese momento. | `not_found` |
| `block_state_resolve` | El ID en tiempo de ejecución de un estado de bloque escrito como lo escriben los comandos, como `minecraft:oak_stairs[facing=east]`. Las propiedades que se omiten toman su valor por defecto. | `not_found` si el bloque no existe. `bad_argument` si el texto no se puede leer. `wrong_phase` durante la carga para un bloque personalizado cuyos estados aún no se han dado. |
| `block_state_name` | Un estado de bloque escrito con todas sus propiedades, como `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` después del último estado. |
| `text_parse` | Un componente de texto, como NBT, a partir de marcado como `<green>Hi <bold>{name}`. `kit.Text.parse` lo envuelve. | `unsupported` en los hilos de trabajo de worldgen. |
| `text_plain` | El texto plano de un componente, con las traducciones en inglés, tal como las registra el servidor. Una clave que vanilla no tiene da el texto alternativo del componente o la propia clave. Mientras se cargan los plugins al arrancar, los textos de vanilla aún no se han leído, así que una traducción siempre da su texto alternativo o su clave. | `bad_argument` si los bytes no son un componente de texto. `unsupported` en los hilos de trabajo de worldgen. |

## Vectores y cajas {#vectors-and-boxes}

Con `calcite.geometry` puedes operar con valores `Vec3`, `Location` y `Aabb` sin llamar al servidor. `rotate` recibe radianes. `direction` lee los ángulos de giro e inclinación en grados. Si los mundos son distintos, `location_distance` devuelve `none`.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` incluye las caras de coordenadas mínimas y excluye las de coordenadas máximas. `ray_trace` devuelve la primera cara al alcance o la cara de salida si el rayo parte del interior. Si no llega a ninguna cara o la dirección es un vector nulo, devuelve `none`. Solo comprueba la caja indicada. Los bloques intermedios no detienen el rayo. `player_location` está a los pies del jugador, así que sube `y` hasta los ojos antes de apuntar: 1,62 bloques si el jugador está de pie.

`block_path(start, end, limit)` recorre bloques enteros, incluidos los de ambos extremos. Una coordenada inválida o un recorrido de más de `limit` bloques da `none`. Recórrelo con `for` o llama a `next()` para obtener cada posición. `remaining()` indica cuántas quedan. Si la línea cruza varias caras a la vez, avanza por Z, luego por Y y por último por X. Un punto sobre una cara pertenece al bloque del lado con la coordenada mayor. Por eso, un recorrido que termina donde `live_clip` tocó una cara este, sur o superior no incluye el bloque tocado. No lee bloques ni carga chunks.

## Todo el mundo {#the-whole-world}

Las llamadas de un plugin se ejecutan en una región, o en el ámbito global sin ninguna, y llegan al resto del servidor mediante [mensajes](tasks-and-messages.md#messages). El código escrito para un servidor de un solo hilo, como un plugin de Bukkit convertido, necesita llegar a cualquier jugador, bloque o entidad desde cualquier llamada. Para eso pide `whole_world` en `plugin.toml`:

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Sus eventos, comandos, tareas, mensajes, resultados asíncronos, diálogos, callbacks y métodos RPC se ejecutan entonces en el ámbito del servidor y reciben un `ServerCtx`, que tiene las llamadas de `RegionCtx` y de `GlobalCtx`. Donde la referencia dice "en esta región", vale cualquier región y mundo. La carga, la descarga, los proveedores y los servicios conservan sus ámbitos habituales. Las llamadas se ejecutan en el hilo del servidor mientras no se procesa ninguna región, y entre ellas las regiones siguen procesándose en paralelo.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Una llamada ve sus propios cambios al momento: los jugadores y entidades donde los movió, los bloques que puso, las entidades que creó o eliminó, y los objetos, modos de juego, habilidades, comida y experiencia que fijó. El daño, la curación, los efectos, los datos de entidades de bloque y los mapas de altura se ven en llamadas posteriores. En una llamada `whole_world`, en cambio, las consultas de altura cuentan los bloques puestos antes. El host aplica los cambios cuando la llamada vuelve, si terminó bien, y mueve a los jugadores al final del tick, tras cargar los chunks a los que llegan.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `server_worlds` | Un `WorldInfo` por cada mundo cargado: su identificador, su Y más baja y su altura. También en los ámbitos de región y global. | `wrong_phase` durante la carga. |
| `chunk_loaded` | Si un chunk está cargado, en cualquier mundo. También en los ámbitos de región y global. [`terrain_request`](worlds-and-blocks.md) pide uno que no lo está, que llega unos ticks después. | `bad_argument` para una coordenada de chunk fuera de -134217728 a 134217727. `stale_handle` para un mundo que no está cargado. |
| `chunk_entities_loaded` | Indica si el chunk está completamente cargado y sus entidades están listas. Un chunk pausado o vacío también puede estar listo. La consulta no carga el chunk ni inicia una lectura. Funciona en cualquier mundo, también en los ámbitos de región y global. Sigue siendo falso para un chunk cuyas entidades guardadas no se pueden leer. Las entidades también pueden irse y volver a leerse mientras el chunk sigue cargado, así que comprueba y busca en la misma llamada. | `bad_argument` para una coordenada de chunk fuera de -134217728 a 134217727. `stale_handle` para un mundo que no está cargado. |
| `entity_world` | El mundo en el que está una entidad. También en el ámbito de región. | `stale_handle` |
| `entity_by_uuid` | Una entidad cargada, o la de un jugador conectado, por su UUID. Solo en el ámbito del servidor. | `not_found` |
| `player_has_played` | Si un jugador ya ha estado en el servidor. También en el ámbito net. | |
| `players_known` | Todos los que tienen datos guardados en el servidor, con cuándo se guardaron por última vez. Lee los nombres de los archivos, así que no en cada tick. Solo en el ámbito del servidor. | |
| `chunk_load` | Carga un chunk antes de volver, y lo genera si no existe. El servidor lo espera, sin contar para los presupuestos del plugin. 0 cuando no puede esperar, como en medio del tick de una entidad, o cuando este tick ya ha esperado 15 segundos por los [archivos](data-and-config.md) y chunks de los plugins. El chunk puede estar en un tick posterior. Requiere `world_write`. Solo en el ámbito del servidor. | `stale_handle` para un mundo que no está cargado. `bad_argument` más allá del borde del mundo. `unsupported` en un plugin nativo, para un chunk que no está cargado. |
| `chunks_load` | Carga hasta 4096 chunks igual que `chunk_load` carga uno, y genera los nuevos en paralelo. Devuelve cuántos de ellos están cargados entonces. | Como `chunk_load`, pero siempre `unsupported` en un plugin nativo. `budget_exceeded` para más. |
| `world_uuid` | El UUID propio de un mundo, el mismo tras un reinicio. Lo da el `uid.dat` de Bukkit en la carpeta del mundo, si existe. También en los ámbitos de región y global. | `wrong_phase` durante la carga. `stale_handle` |
| `player_op_level` | El nivel de un operador por su UUID, conectado o no, y 0 para cualquier otro. También en los ámbitos de región, global y net. | `wrong_phase` durante la carga. |
| `player_sound`, `world_sound` | Reproducen un sonido con el nombre que usa `/playsound`, en un control `SOUND_CATEGORY_*`. También en el ámbito de región. | `bad_argument` para un nombre que no es un ID o un control desconocido. |
| `player_sound_with`, `world_sound_with` | Añaden `SoundOptions` al final de la llamada de sonido correspondiente. Disponibles en `RegionCtx`, `ServerCtx` y `LiveCtx`. | `bad_argument` si los indicadores, el alcance o los campos sin usar tienen valores no válidos. |
| `permission_check_default` | `permission_check`, con el valor por defecto de quien llama para un nodo que ningún plugin registró. También en los ámbitos de región, global y net. | `bad_handle` para un handle que no es de un jugador. `stale_handle` para un jugador que el servidor no conoce. `bad_argument` para un valor predeterminado mayor que 6. `denied` dentro de la propia comprobación de un proveedor de permisos. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` y `level-name`. También en los ámbitos de región, global y net. | `wrong_phase` durante la carga. |
| `network_servers` | Los servidores de la [red](../guide/network.md) a la que pertenece este, incluido él mismo, como una lista NBT. La lee `servers(ctx)` del SDK. Vacía para un servidor que no está en ninguna. También en los ámbitos de región y global. | `wrong_phase` durante la carga. |

## Sonidos posicionales {#positional-sounds}

Usa `calcite.sounds.SoundEvent` en `RegionCtx` o `ServerCtx`. `play_to` envía la prueba a un solo jugador en la posición `at` de su mundo, sin que el servidor compruebe la distancia. `play_at` envía la campanada a los jugadores de `world` que estén a menos de 24 bloques. El alcance decide quién recibe el sonido. Después, el cliente lo atenúa a lo largo de `16 × max(1, volume)` bloques, salvo que el paquete indique otra `attenuation_distance`. Por eso la campana tiene un volumen de 1,5: así se oye a esa distancia.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

El radio de `SoundEvent.Named` y de los sonidos definidos directamente sin alcance fijo es de `16 × max(1, volume)` bloques. Un sonido que tu plugin registró con un alcance usa ese alcance. `SoundEvent.Inline` permite fijar el radio incluso para un sonido integrado. El volumen y el tono valen 1 por defecto. Una semilla `i64` explícita, incluido el cero, permite al cliente repetir una variante sin consumir números aleatorios del mundo. Si la omites, el servidor genera un número por sonido.

En las llamadas directas, combina los bits de `SoundFlag` en `SoundOptions.flags` (`u32`). Activa `1` para indicar `seed`, `2` para un sonido definido directamente y `4` para fijar `range` en bloques (un `f32` finito y no negativo). El bit `4` requiere `2`. Deja a cero los campos y bits sin usar.

Las firmas, los ámbitos y las disposiciones de datos están en la referencia (en inglés): [Núcleo](../../../../../docs/plugins/api/core.md), [Servidor, tiempo y aleatoriedad](../../../../../docs/plugins/api/server.md), [IDs con espacio de nombres](../../../../../docs/plugins/api/id.md) y [Texto](../../../../../docs/plugins/api/text.md).
