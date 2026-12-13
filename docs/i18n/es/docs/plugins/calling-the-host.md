---
title: Llamar al host
description: Las llamadas que usa todo plugin: registro, la entrada y la salida de la llamada, tiempo de juego, aleatoriedad, IDs con espacio de nombres y texto.
---

# Llamar al host

Estas llamadas funcionan en todos los ámbitos salvo que la tabla diga lo contrario. Cada una es un método del contexto con el mismo nombre que la función: `ctx.server_tick()`, `ctx.id_resolve(...)`.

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
| `scratch_read` | Parte de un resultado grande que el host guarda en un búfer temporal. | `bad_handle` para el búfer de otra llamada. |
| `scratch_free` | Libera un búfer temporal antes de que termine el manejador. | |
| `take_result` | Un resultado más largo que el búfer que recibió la llamada. El SDK la llama y agranda el búfer. | `not_found` cuando no hay nada guardado. |

## Tiempo y aleatoriedad {#time-and-randomness}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `server_tick` | Los ticks desde que se creó el mundo, el tiempo de juego de vanilla. | |
| `server_now_millis` | Los milisegundos desde la época Unix, leídos una vez al inicio del tick y grabados, así que todos los que llaman durante el tick ven la misma hora. No disponible en worldgen. | |
| `server_players` | Un `PlayerInfo` por cada jugador conectado al inicio del tick, en un orden fijo. No disponible en worldgen. | `wrong_phase` donde el host no tiene directorio de jugadores, como durante la carga. |
| `server_broadcast` | Envía un mensaje del sistema a todos los jugadores conectados, o a todos los que tengan un permiso. | |
| `server_protocol` | La versión del protocolo que habla el servidor. | |
| `server_game_version` | La versión de Minecraft, como `26.4`. | |
| `random_u64` | 64 bits del flujo propio del plugin en esta región, en la instancia global o en esta etapa de chunk. | |
| `random_bytes` | `len` bytes del mismo flujo. | `bad_argument` por encima de 65.536 bytes. |

## IDs y texto {#ids-and-text}

Los registros se identifican con constantes `REGISTRY_*`. Un handle de `id_resolve` sigue siendo válido durante toda la ejecución del servidor; resuelve los nombres al cargar y guarda los handles.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `id_resolve` | Un handle para un ID con espacio de nombres, como `minecraft:stone`, en un registro. | `not_found` |
| `id_name` | El ID con espacio de nombres de un handle. | `bad_handle` |
| `id_in_tag` | Si una entrada está en una etiqueta, tal como la definen los paquetes de datos en ese momento. | |
| `block_state_resolve` | El ID en tiempo de ejecución de un estado de bloque escrito como lo escriben los comandos, como `minecraft:oak_stairs[facing=east]`. | |
| `block_state_name` | Un estado de bloque escrito con todas sus propiedades. | |
| `text_parse` | Un componente de texto, como NBT, a partir de marcado como `<green>Hi <bold>{name}`. `kit.Text.parse` lo envuelve. | `unsupported` en los hilos de trabajo de worldgen. |
| `text_plain` | El texto plano de un componente. | `unsupported` en los hilos de trabajo de worldgen. |

Aún no están en el host: `scratch_free`, `server_broadcast`, `server_protocol`, `server_game_version`, `id_in_tag`, `block_state_resolve`, `block_state_name`. Devuelven `unsupported`.

Las firmas, los ámbitos y las disposiciones de datos están en la referencia (en inglés): [Núcleo](api/core.md), [Servidor, tiempo y aleatoriedad](api/server.md), [IDs con espacio de nombres](api/id.md) y [Texto](api/text.md).
