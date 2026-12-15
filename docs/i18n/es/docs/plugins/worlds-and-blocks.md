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

El host busca mundos, y lee bloques y mapas de altura dentro de las llamadas de los proveedores de [IA de mobs](providers.md#mob-ai) y de [combate](providers.md#combat) y en los [callbacks de bloques y entidades personalizados](registries.md#callbacks). Aún no cambia bloques, y todas las demás llamadas de bloques, chunks, sonidos y partículas devuelven `unsupported`.

## Mundos {#worlds}

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `world_by_name(name)` | El mundo cargado de un ID de dimensión, como `minecraft:the_nether`. | `not_found`. `wrong_phase` donde el host no tiene lista de mundos. |
| `world_name(world)` | El ID de dimensión del mundo. También funciona en llamadas de worldgen. | `stale_handle` para un mundo que no está cargado. |
| `world_top_y(world, x, z, heightmap)` | La Y por encima del bloque más alto de una columna según uno de los mapas de altura de vanilla, `HEIGHTMAP_WORLD_SURFACE` y los demás. Dentro de las llamadas `mob_ai` y `combat` y de los callbacks de bloques y entidades personalizados, a partir de los mismos bloques que lee `block_get`. | `bad_argument` para `HEIGHTMAP_WORLD_SURFACE_WG` y `HEIGHTMAP_OCEAN_FLOOR_WG`, que solo guarda un chunk mientras se genera. `out_of_region` para otro mundo o una columna fuera de la región que llama. `not_found` donde el chunk de la columna no está cargado del todo. `stale_handle` para un mundo que no está cargado. `unsupported` fuera de esas llamadas. |
| `world_play_sound(world, sound, at, volume, pitch)` | Reproduce un evento de sonido para los jugadores que están al alcance. El volumen y el tono normales son 1. | `unsupported`. |
| `world_particles(world, particle, at, spread, count, speed)` | Muestra partículas a los jugadores que están al alcance, como hace `/particle`. | `unsupported`. |
| `world_create(name, settings)` | Crea o carga un mundo en el espacio de nombres del plugin, listo a partir del siguiente tick. `settings` es un compuesto NBT: `dimension_type`, `generator`, `storage` y `seed`. Solo en la instancia global. Requiere la característica y la capacidad `dynamic_worlds`. | `unsupported`. |
| `world_unload(world, save)` | Descarga un mundo que creó el plugin, después de mover a sus jugadores al punto de aparición del overworld. Requiere `dynamic_worlds`. | `unsupported`. |

Un plugin que no es de confianza solo recibe la capacidad `dynamic_worlds` si el operador se la concede en `plugins/capabilities.toml`. Uno de confianza la recibe al pedirla. En ambos casos, el host aún no ofrece la característica.

## Bloques {#blocks}

Las escrituras reciben flags `BLOCK_UPDATE_*`, como `setBlock` de vanilla. El valor habitual es `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Las escrituras requieren `world_write`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `block_get(world, pos)` | El estado de bloque en una posición, dentro de las llamadas `mob_ai` y `combat`: en `sense` tal como estaba antes de que se moviera ninguna entidad en este tick, en `act` tal como está al empezar el turno del mob, con lo que cambiaron los turnos anteriores, y en `combat` tal como está en el momento del golpe. También en los callbacks de bloques y entidades personalizados, tal como está cuando se ejecuta el callback. Por encima y por debajo del mundo es `minecraft:void_air`. | `out_of_region` para otro mundo o una posición fuera de la región que llama. `not_found` donde su chunk no está cargado del todo. `stale_handle` para un mundo que no está cargado. `unsupported` fuera de esas llamadas. |
| `block_set(world, pos, state, flags)` | Fija el estado de bloque en una posición. | `unsupported`. |
| `blocks_read(world, box)` | Todos los estados de un `BlockBox`, con las dos esquinas incluidas, como `u32` en little-endian en orden Y, luego Z, luego X, de modo que X cambia más rápido. Como mucho 4.096 bloques, por ejemplo un cubo de 16 por 16 por 16. Dentro de las llamadas `mob_ai` y `combat` y de los callbacks de bloques y entidades personalizados, cada bloque como lo lee `block_get`. | `bad_argument` para más de 4.096 bloques o un lado al revés. `out_of_region` para otro mundo o una caja que llega a un chunk fuera de la región que llama. `not_found`, sin leer nada, donde un chunk de la caja no está cargado del todo. `stale_handle` para un mundo que no está cargado. `unsupported` fuera de esas llamadas. |
| `blocks_write(world, box, states, flags)` | Fija todos los estados de una caja, en el mismo orden. | `unsupported`. |
| `block_entity_nbt_read(world, pos)` | El NBT de una entidad de bloque, tal como lo muestra `/data get block`. | `unsupported`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Combina NBT con el de una entidad de bloque, como hace `/data merge block`, y la envía a los clientes. | `unsupported`. |

## Chunks {#chunks}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Los estados y biomas de una sección entera, como una `ChunkSection`. | `unsupported`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Reemplaza una sección entera, recalcula su iluminación y la envía a los clientes. Requiere `world_write`. | `unsupported`. |
| `chunk_at(world, chunk_x, chunk_z)` | El chunk en unas coordenadas de chunk, para leer su NBT. | `unsupported`. |
| `chunk_nbt_read(chunk)` | El NBT del chunk tal como lo guarda Anvil, en un búfer temporal para `scratch_read`. | `unsupported`. |

Aún no están en el host: `world_play_sound`, `world_particles`, `world_create`, `world_unload`, `block_set`, `blocks_write`, `block_entity_nbt_read`, `block_entity_nbt_merge`, `chunk_section_read`, `chunk_section_write`, `chunk_at`, `chunk_nbt_read`. Devuelven `unsupported`.

Referencia (en inglés): [mundo](../../../../../docs/plugins/api/world.md), [bloque](../../../../../docs/plugins/api/block.md).
