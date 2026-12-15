---
title: Worlds and blocks
description: Finding worlds, reading and setting blocks and block entities, whole chunk sections, sounds and particles.
---

# Worlds and blocks

A plugin names a world with a `World` handle, one per loaded dimension. Block calls take a world and a `BlockPos` in the calling region, and blocks are runtime block-state IDs, as in [World generation](worldgen.md).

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

The host looks worlds up, and reads blocks and heightmaps inside [mob AI](providers.md#mob-ai) and [combat](providers.md#combat) providers' calls and [custom blocks' and entities' callbacks](registries.md#callbacks). It doesn't change blocks yet, and every other block, chunk, sound and particle call returns `unsupported`.

## Worlds

| Call | Returns | Fails with |
| --- | --- | --- |
| `world_by_name(name)` | The loaded world for a dimension ID, such as `minecraft:the_nether`. | `not_found`. `wrong_phase` where the host has no world list. |
| `world_name(world)` | The world's dimension ID. It works in worldgen calls too. | `stale_handle` for a world that isn't loaded. |
| `world_top_y(world, x, z, heightmap)` | The Y above the highest block in a column by one of vanilla's heightmaps, `HEIGHTMAP_WORLD_SURFACE` and so on. Inside `mob_ai` and `combat` calls and custom blocks' and entities' callbacks, from the same blocks `block_get` reads. | `bad_argument` for `HEIGHTMAP_WORLD_SURFACE_WG` and `HEIGHTMAP_OCEAN_FLOOR_WG`, which only a generating chunk keeps. `out_of_region` for another world or a column outside the calling region. `not_found` where the column's chunk isn't fully loaded. `stale_handle` for a world that isn't loaded. `unsupported` outside those calls. |
| `world_play_sound(world, sound, at, volume, pitch)` | Plays a sound event to the players in range. Volume and pitch are 1 for normal. | `unsupported`. |
| `world_particles(world, particle, at, spread, count, speed)` | Shows particles to the players in range, as `/particle` does. | `unsupported`. |
| `world_create(name, settings)` | Creates or loads a world in the plugin's namespace, ready from the next tick. `settings` is an NBT compound: `dimension_type`, `generator`, `storage` and `seed`. Global instance only. Needs the `dynamic_worlds` feature and capability. | `unsupported`. |
| `world_unload(world, save)` | Unloads a world the plugin created, moving its players to the overworld's spawn first. Needs `dynamic_worlds`. | `unsupported`. |

An untrusted plugin gets the `dynamic_worlds` capability only when the operator grants it in `plugins/capabilities.toml`. A trusted plugin gets it on request. Either way, the host doesn't offer the feature yet.

## Blocks

Writes take `BLOCK_UPDATE_*` flags, as vanilla's `setBlock` does. The usual value is `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Writes need `world_write`.

| Call | Does | Fails with |
| --- | --- | --- |
| `block_get(world, pos)` | The block state at a position, inside `mob_ai` and `combat` calls: in `sense` as it was before any entity moved this tick, in `act` as it is when the mob's turn begins, with what earlier turns changed, and in `combat` as it is at the hit. In custom blocks' and entities' callbacks too, as it is when the callback runs. Above and below the world it's `minecraft:void_air`. | `out_of_region` for another world or a position outside the calling region. `not_found` where its chunk isn't fully loaded. `stale_handle` for a world that isn't loaded. `unsupported` outside those calls. |
| `block_set(world, pos, state, flags)` | Sets the block state at a position. | `unsupported`. |
| `blocks_read(world, box)` | Every state in a `BlockBox`, both corners included, as little-endian `u32`s in Y, then Z, then X order, so X changes fastest. At most 4,096 blocks, such as a 16 by 16 by 16 cube. Inside `mob_ai` and `combat` calls and custom blocks' and entities' callbacks, each block as `block_get` reads it. | `bad_argument` for more than 4,096 blocks or a side the wrong way round. `out_of_region` for another world or a box reaching a chunk outside the calling region. `not_found`, with nothing read, where a chunk in the box isn't fully loaded. `stale_handle` for a world that isn't loaded. `unsupported` outside those calls. |
| `blocks_write(world, box, states, flags)` | Sets every state in a box, in the same order. | `unsupported`. |
| `block_entity_nbt_read(world, pos)` | A block entity's NBT, as `/data get block` shows it. | `unsupported`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Merges NBT into a block entity, as `/data merge block` does, and sends it to clients. | `unsupported`. |

## Chunks

| Call | Does | Fails with |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | A whole section's states and biomes, as a `ChunkSection`. | `unsupported`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Replaces a whole section, relights it and sends it to clients. Needs `world_write`. | `unsupported`. |
| `chunk_at(world, chunk_x, chunk_z)` | The chunk at chunk coordinates, for its NBT. | `unsupported`. |
| `chunk_nbt_read(chunk)` | The chunk's NBT as Anvil saves it, in a scratch buffer for `scratch_read`. | `unsupported`. |

Not in the host yet: `world_play_sound`, `world_particles`, `world_create`, `world_unload`, `block_set`, `blocks_write`, `block_entity_nbt_read`, `block_entity_nbt_merge`, `chunk_section_read`, `chunk_section_write`, `chunk_at`, `chunk_nbt_read`. They return `unsupported`.

Reference: [world](api/world.md), [block](api/block.md).
