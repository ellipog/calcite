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
| `last_error` | Por qué falló la última llamada fallida de este manejador, en palabras, o una cadena vacía. | |
| `log` | Escribe una línea en el registro del servidor con el ID del plugin, a un nivel `LOG_LEVEL_*`. | `budget_exceeded` al pasar de 128 líneas o 64 KiB en un manejador. |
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
| `server_players` | Un `PlayerInfo` por cada jugador conectado al inicio del tick, en un orden fijo. No disponible en worldgen. | `wrong_phase` donde el host no tiene directorio de jugadores, como durante la carga. |
| `server_broadcast` | Envía un mensaje del sistema a la consola y a todos los jugadores conectados, o solo a los que tengan un permiso. Solo en los ámbitos region y global. | `bad_argument` si los bytes no son un componente de texto o el permiso no es un nodo válido. |
| `server_protocol` | La versión del protocolo que habla el servidor. | |
| `server_game_version` | La versión de Minecraft, como `26.4.1`. | |
| `random_u64` | 64 bits del flujo propio del plugin en esta región, en la instancia global o en esta etapa de chunk. No disponible en el ámbito net. | |
| `random_bytes` | `len` bytes del mismo flujo. No disponible en el ámbito net. | `bad_argument` por encima de 65.536 bytes. |

## IDs y texto {#ids-and-text}

Los registros se identifican con constantes `REGISTRY_*`. Un handle de `id_resolve` sigue siendo válido durante toda la ejecución del servidor; resuelve los nombres al cargar y guarda los handles.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `id_resolve` | Un handle para un ID con espacio de nombres, como `minecraft:stone`, en un registro. | `not_found` |
| `id_name` | El ID con espacio de nombres de un handle. | `bad_handle` |
| `id_in_tag` | Si una entrada está en una etiqueta, tal como la definen los paquetes de datos en ese momento. | `unsupported`, salvo para un bloque en una llamada del [proveedor `"feature"`](worldgen.md#feature-types). |
| `block_state_resolve` | El ID en tiempo de ejecución de un estado de bloque escrito como lo escriben los comandos, como `minecraft:oak_stairs[facing=east]`. Las propiedades que se omiten toman su valor por defecto. | `not_found` si el bloque no existe. `bad_argument` si el texto no se puede leer. `wrong_phase` durante la carga para un bloque personalizado cuyos estados aún no se han dado. |
| `block_state_name` | Un estado de bloque escrito con todas sus propiedades, como `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` después del último estado. |
| `text_parse` | Un componente de texto, como NBT, a partir de marcado como `<green>Hi <bold>{name}`. `kit.Text.parse` lo envuelve. | `unsupported` en los hilos de trabajo de worldgen. |
| `text_plain` | El texto plano de un componente, con las traducciones en inglés, tal como las registra el servidor. Una clave que vanilla no tiene da el texto alternativo del componente o la propia clave. Mientras se cargan los plugins al arrancar, los textos de vanilla aún no se han leído, así que una traducción siempre da su texto alternativo o su clave. | `bad_argument` si los bytes no son un componente de texto. `unsupported` en los hilos de trabajo de worldgen. |

Aún no están en el host: `server_protocol`, `server_game_version`. Devuelven `unsupported`.

Las firmas, los ámbitos y las disposiciones de datos están en la referencia (en inglés): [Núcleo](../../../../../docs/plugins/api/core.md), [Servidor, tiempo y aleatoriedad](../../../../../docs/plugins/api/server.md), [IDs con espacio de nombres](../../../../../docs/plugins/api/id.md) y [Texto](../../../../../docs/plugins/api/text.md).
