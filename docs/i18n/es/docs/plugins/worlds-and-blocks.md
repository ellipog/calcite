---
title: Mundos y bloques
description: Cómo encontrar mundos, leer y fijar bloques y entidades de bloque, secciones de chunk enteras, sonidos y partículas.
---

# Mundos y bloques

Un plugin identifica a un mundo con un handle `World`, uno por cada dimensión cargada. Las llamadas de bloques reciben un mundo y una `BlockPos` de la región que llama, y los bloques son IDs en tiempo de ejecución de estados de bloque, como en [Generación de mundos](worldgen.md).

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

El host busca mundos, lee bloques y mapas de altura en las llamadas de región, y fija bloques en las llamadas de región que no son de un proveedor de [IA de mobs](providers.md#mob-ai), de [combate](providers.md#combat) o de [reglas de bloques](providers.md#block-rules). Una [comprobación de permisos](providers.md#permission-checks) no hace ninguna de las dos cosas, y ahí esas llamadas devuelven `wrong_phase`.

## Mundos {#worlds}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `world_by_name(name)` | El mundo cargado de un ID de dimensión, como `minecraft:the_nether`. | `not_found`. `wrong_phase` donde el host no tiene lista de mundos. |
| `world_name(world)` | El ID de dimensión del mundo. También funciona en llamadas de worldgen. | `stale_handle` para un mundo que no está cargado. |
| `world_top_y(world, x, z, heightmap)` | La Y por encima del bloque más alto de una columna según uno de los mapas de altura de vanilla, `HEIGHTMAP_WORLD_SURFACE` y los demás, a partir de los mismos bloques que lee `block_get`. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` y `HEIGHTMAP_OCEAN_FLOOR_WG`, que solo guarda un chunk mientras se genera. `out_of_region` para otro mundo o una columna fuera de la región que llama. `not_found` donde el chunk de la columna no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `world_play_sound(world, sound, at, volume, pitch)` | Reproduce un evento de sonido para los jugadores que están al alcance. El volumen y el tono normales son 1. | |
| `world_particles(world, particle, at, spread, count, speed)` | Muestra partículas a los jugadores que están al alcance, como hace `/particle`. | |
| `world_create(name, settings)` | Crea o carga un mundo en el espacio de nombres del plugin, listo a partir del siguiente tick. `settings` es un compuesto NBT: `dimension_type`, `generator`, `storage` y `seed`. Solo en la instancia global. Requiere la característica y la capacidad `dynamic_worlds`. Consulta el identificador devuelto con `world_name`: `pending`, el nombre del mundo listo o `io_error`. | `conflict` si el nombre ya está cargado o pendiente. |
| `world_open_state(world)` | Devuelve `pending`, `ready` o `failed`. El mundo se publica en el primer límite de tick tras una apertura correcta; antes no se encuentra por nombre. El identificador puede seguir pendiente después del siguiente tick mientras se prepara la apertura. | `stale_handle` |
| `world_unload(world, save)` | Descarga un mundo que creó el plugin. Se rechaza si hay algún jugador dentro, sin moverlo. Teletransporta a los jugadores fuera y vuelve a intentarlo. Solo informa de éxito cuando las escrituras se han guardado de forma duradera. Requiere `dynamic_worlds`. Pasa `true` en `save` y repite la llamada para consultar el resultado tras `pending`. | `conflict` si está ocupado o tiene trabajo pendiente. |

Un plugin que no es de confianza solo recibe la capacidad `dynamic_worlds` si el operador se la concede en `plugins/capabilities.toml`. Uno de confianza la recibe al pedirla. El registro de entradas guarda los resultados de apertura y descarga. La reproducción usa esos resultados sin abrir el almacenamiento ni guardar cambios. Con `rescue-journal=true` (el valor predeterminado), el servidor registra los mundos dinámicos de Anvil en el diario de rescate y recupera su almacenamiento antes de que los plugins puedan volver a abrirlos.

`storage_claim(target, format)` registra al cargar una oferta de almacenamiento con nombre y una versión de formato distinta de cero. `anvil` y `memory` son nombres reservados. La selección negociada de proveedores sigue desactivada; registrar una oferta no abre el almacenamiento.

En un callback de un proveedor fijado, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove` y `storage_file_sync` usan el identificador opaco de la solicitud de apertura. Solo funcionan en el worker de almacenamiento con el identificador activo de la instancia. Los nombres son relativos al directorio del almacén y siguen las reglas del entorno aislado de archivos del plugin.

Para clonar una plantilla, configura `world-templates` en `calcite.properties` con un directorio absoluto o relativo al universo del servidor. Coloca un mundo Anvil sin abrir en una subcarpeta y pasa su nombre como cadena NBT opcional `source` a `world_create`. Usa letras ASCII minúsculas, dígitos, `_` y `-`. Calcite copia `region`, `entities`, `poi` y `data` fuera del tick y publica el mundo en una barrera. Si el destino ya existe, lo abre sin sobrescribirlo. No copia `level.dat` ni los archivos de jugadores; la configuración de creación determina la dimensión y el generador.

`world_snapshot(world)` guarda y descarga un mundo vacío y reemplaza su única instantánea. `world_rollback(world)` descarga el mundo y restaura la instantánea. `world_delete(world)` descarga y elimina la instancia y la instantánea, no la plantilla. Estas operaciones requieren un mundo Anvil dinámico y `rescue-journal=false`. Solo se pueden realizar en mundos que el servidor haya creado desde cero o clonado a partir de una plantilla. Repite la llamada tras `pending`. Una carpeta preexistente sin la marca de propiedad del servidor devuelve `conflict`. También se devuelve `conflict` si el mundo está ocupado o tiene trabajo pendiente; no se mueve a nadie. Una vez cerrado, vuelve a abrirlo por nombre con `world_create` para obtener un identificador nuevo. La reproducción usa los resultados registrados sin efectuar operaciones de archivos.

## Bordes reales del mundo {#real-world-borders}

Desde un contexto global, usa `world_border(world)` para leer el centro, los diámetros actual y objetivo y los ticks restantes del borde real. Con `world_write`, usa `world_set_border_center(world, x, z)` y `world_set_border_size(world, diameter, ticks)`. Para reducirlo a 40 bloques en 30 segundos, pasa `40.0, 600`; usa cero ticks para cambiar el tamaño de inmediato. Ninguna llamada necesita `console`. Las funciones validan y encolan el cambio; se aplica en la barrera del tick tras una llamada exitosa y se descarta si la llamada falla. Solo cambia ese mundo. A diferencia del borde virtual, el real afecta al juego.

Con `world_write`, un plugin global también puede cambiar el combate entre jugadores (`world_set_pvp`), la regla de aparición de criaturas (`world_set_spawning`), la dificultad (`world_set_difficulty`), el reloj predeterminado (`world_set_time`) y el clima (`world_set_weather`) del mundo seleccionado. Los cambios también se aplican en la barrera del tick tras una llamada exitosa.

`terrain_block_get` y `terrain_top_y` pueden consultar un destino fuera de la región de la llamada. Devuelven `pending` hasta que el chunk esté completo, sin cargarlo. Con `world_write`, `terrain_request` encola un ticket temporal sin mover al jugador. Vuelve a consultar en un tick posterior.

## Bloques {#blocks}

Las escrituras reciben flags [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate), como `setBlock` de vanilla. El valor habitual es `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Las escrituras requieren `world_write`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `block_get(world, pos)` | El estado de bloque en una posición, del mundo tal como está mientras corre la llamada. En `sense` de `mob_ai` es tal como estaba antes de que se moviera ninguna entidad en este tick, en `act` tal como está al empezar el turno del mob, con lo que cambiaron los turnos anteriores, y en una llamada `combat` tal como está en el momento del golpe. Por encima y por debajo del mundo es `minecraft:void_air`. | `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `block_set(world, pos, state, flags)` | Fija el estado de bloque en una posición, como `setBlock` de vanilla con `flags`, una vez que la llamada ha tenido éxito. Consulta [Cuándo se fijan los bloques](#when-blocks-are-set). | `bad_argument` para una posición por encima o por debajo del mundo, un estado que no existe o un flag desconocido. `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `budget_exceeded` al pasar de 32.768 bloques en una llamada, incluidos los de sus servicios. `stale_handle` para un mundo que no está cargado. `wrong_phase` en una llamada `mob_ai`, `combat` o `block_rules` o en la llamada de un proveedor de permisos. |
| `blocks_read(world, box)` | Todos los estados de un `BlockBox`, con las dos esquinas incluidas, como `u32` en little-endian en orden Y, luego Z, luego X, de modo que X cambia más rápido. Como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Cada bloque como lo lee `block_get`. | `bad_argument` para más de 4.096 bloques o un lado al revés. `out_of_region` para otro mundo o una caja que llega a un chunk fuera de la región que llama. `not_found`, sin leer nada, donde un chunk de la caja no está cargado del todo. `stale_handle` para un mundo que no está cargado. `wrong_phase` en la llamada de un proveedor de permisos. |
| `blocks_write(world, box, states, flags)` | Fija todos los estados de una caja, en el mismo orden, cada uno como lo fija `block_set`. Como mucho 4.096 bloques. | `bad_argument` para más de 4.096 bloques, un lado al revés o estados que no ocupan 4 bytes por bloque. Cualquier rechazo que `block_set` daría a uno de los bloques rechaza la caja entera, y no se fija nada. |
| `block_entity_nbt_read(world, pos)` | El NBT de una entidad de bloque, tal como lo muestra `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Combina NBT con el de una entidad de bloque, como hace `/data merge block`, y la envía a los clientes. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Establece la tabla de botín aún sin generar y la semilla de un contenedor cargado de esta región, como `/data merge block`. Requiere `world_write`. Llámala después de `block_set` para preparar un contenedor recién colocado en la misma llamada. Cero usa la fuente aleatoria normal. | `bad_argument` si el ID no es válido o el bloque no admite una tabla de botín. |

## Cuándo se fijan los bloques {#when-blocks-are-set}

Las escrituras de una llamada no se fijan mientras corre. El host comprueba cada una cuando la llamada la hace y la guarda con la llamada. Solo una llamada que tiene éxito fija sus bloques: una que devuelve un error, falla o se queda sin tiempo no fija ninguno, mientras que una llamada anterior en el mismo paso sigue fijando los suyos.

Los bloques se fijan cuando termina el paso que hizo la llamada. Un paso es un comando, un paquete y los eventos que desencadena, la respuesta a una sugerencia, la salida de un jugador, o el tick de un bloque o una entidad. La entrada de un jugador es un paso propio cuando entra al juego. Un tick ejecuta los callbacks de sus jugadores en tres pasos, en este orden: la E/S terminada, los mensajes entregados al empezar el tick, las entradas cuyos callbacks aún no se ejecutaron y `tick_start`; el tick global con sus mensajes y tareas globales; y luego los demás mensajes y tareas que vencen en ese tick. Un paso posterior ve los bloques que fijó uno anterior, pero una tarea no ve los bloques que fijó otra tarea que vence en el mismo paso. Los bloques se fijan en el orden en que las llamadas los hicieron, después de lo que el paso puso en cola antes que ellos. Lo que desencadena fijarlos viene después, ronda a ronda: actualizaciones de vecinos, callbacks de bloques y las escrituras que estos hacen. Una cadena de más de 512 rondas se detiene ahí, y el servidor registra cuántos bloques se saltó. Fijar un bloque y el callback que desencadena ocupan una ronda cada uno, así que un callback que fija un bloque que vuelve a llamarlo se repite unas 256 veces.

Los manejadores de `tick_end` forman un paso aparte después de procesar los mundos y las conexiones. Las escrituras en cola se aplican juntas al terminar el manejador global.

Así que ni la llamada ni los manejadores que vienen después en el mismo paso leen sus escrituras: `block_get` justo después de `block_set` da el estado anterior. El host no puede mostrar una escritura antes de fijarla, porque lo que deja `setBlock` puede diferir del estado pedido. La arena fijada en el aire cae, una antorcha sin nada debajo salta, y el `onPlace` de un bloque puede cambiarlo. Fijar los bloques solo después de que la llamada tenga éxito también significa que una llamada que falla a medias deja el mundo como estaba.

## Chunks {#chunks}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Los estados y biomas de una sección entera, como una `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Reemplaza una sección entera, recalcula su iluminación y la envía a los clientes. Requiere `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | El chunk en unas coordenadas de chunk, para leer su NBT. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | El NBT del chunk tal como lo guarda Anvil, en un búfer temporal para `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` y `player_particles` envían solo al jugador elegido sin comprobar la distancia en el servidor. Ambas funciones de partículas solo aceptan tipos sin opciones.

Las llamadas de datos de entidades de bloque y chunks requieren una llamada normal de región y un chunk completo en ella. Las escrituras se aplican si la llamada termina bien; las lecturas ven los datos confirmados. El identificador devuelto por `chunk_at` se puede conservar entre llamadas. El de un evento de chunk solo es válido durante su callback. Cada lectura comprueba que el chunk siga completamente cargado en la región de quien llama. Lee el NBT de Anvil sin comprimir con `scratch_read` y libéralo con `scratch_free`.

## Reflejar y girar una selección

Usa `blocks_transform` para reflejar un volumen de estados de bloque y luego girarlo. Revisa el búfer resultante antes de escribirlo en el mundo. Procesa los datos de las entidades de bloque por separado.

Referencia (en inglés): [mundo](../../../../../docs/plugins/api/world.md), [bloque](../../../../../docs/plugins/api/block.md).
