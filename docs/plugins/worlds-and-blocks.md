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

The host looks worlds up, reads blocks and heightmaps in region calls, and sets blocks in region calls other than a [mob AI](providers.md#mob-ai), [combat](providers.md#combat) or [block rules](providers.md#block-rules) provider's. A [permission check](providers.md#permission-checks) does neither, and those calls return `wrong_phase` there.

## Worlds

| Call | Returns | Fails with |
| --- | --- | --- |
| `world_by_name(name)` | The loaded world for a dimension ID, such as `minecraft:the_nether`. | `not_found`. `wrong_phase` where the host has no world list. |
| `world_name(world)` | The world's dimension ID. It works in worldgen calls too. | `stale_handle` for a world that isn't loaded. |
| `world_top_y(world, x, z, heightmap)` | The Y above the highest block in a column by one of vanilla's heightmaps, `HEIGHTMAP_WORLD_SURFACE` and so on, from the same blocks `block_get` reads. | `bad_argument` for `HEIGHTMAP_WORLD_SURFACE_WG` and `HEIGHTMAP_OCEAN_FLOOR_WG`, which only a generating chunk keeps. `out_of_region` for another world or a column outside the calling region. `not_found` where the column's chunk isn't fully loaded. `stale_handle` for a world that isn't loaded. `wrong_phase` in a permission provider's call. |
| `world_play_sound(world, sound, at, volume, pitch)` | Plays a sound event to the players in range. Volume and pitch are 1 for normal. | |
| `world_particles(world, particle, at, spread, count, speed)` | Shows particles to the players in range, as `/particle` does. | |
| `world_create(name, settings)` | Queues an Anvil world in the plugin's namespace. Poll the returned handle with `world_name`: `pending`, the ready world's name, or `io_error`. `settings` is an NBT compound: string `dimension_type`, string `generator` (noise settings ID), long `seed`, and optional string `storage` (`anvil`). Global instance only. | `conflict` for a name already loaded or pending. |
| `world_open_state(world)` | Returns `pending`, `ready` or `failed`. The world is published at the first tick boundary after a successful open; it is not visible by name before then. The handle can stay pending past the next tick while the open is still being prepared. | `stale_handle` |
| `world_unload(world, save)` | Queues unload of a world the plugin created. Pass `true` for `save`. Poll the same call after `pending`. Success requires a durable flush. | `conflict` while the world is busy or occupied. No player is moved; teleport them out and retry. |

Both calls need the `dynamic_worlds` feature and capability. An untrusted plugin needs a grant in `plugins/capabilities.toml`; a trusted plugin gets the capability on request. Input logs record open and unload results. Replay uses those results without opening or flushing the world's stores. With `rescue-journal=true` (the default), the server journals dynamic Anvil worlds and recovers their stores before plugins can reopen them.

`storage_claim(target, format)` registers a named storage offer at load time with a nonzero format version. `anvil` and `memory` are reserved. Negotiated provider selection is still disabled; a claim does not open a store.

In a pinned provider callback, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, and `storage_file_sync` use the opaque handle from the open request. They are available only on the storage worker with that instance's live handle. Names are relative to the store directory and follow the plugin file sandbox rules.

To clone a template, set `world-templates` in `calcite.properties` to a directory (absolute or relative to the server universe). Put an offline Anvil world in a named subfolder and pass that name as the optional NBT string `source` to `world_create`. Names use lowercase ASCII letters, digits, `_` and `-`. Calcite stages `region`, `entities`, `poi` and `data` off-tick, then publishes the world at a tick barrier. Existing destinations are reopened, not overwritten. The template's `level.dat` and player files are not copied; the creation settings still determine the dimension and generator.

`world_snapshot(world)` saves and unloads an empty world, then replaces its single snapshot. `world_rollback(world)` unloads the world and restores the snapshot. `world_delete(world)` unloads it and deletes the instance and snapshot, not the template. These operations require a dynamic Anvil world and `rescue-journal=false`. Only worlds the host created fresh or cloned from a template are eligible. Poll the same call after `pending`. A pre-existing folder without the host's ownership marker returns `conflict`. An occupied or busy world also returns `conflict`; nobody is moved. Once the world has closed, reopen by name with `world_create` to get a new handle. Replay uses the recorded results without performing the file operations.

## Real world borders {#real-world-borders}

Call `world_border(world)` from a global context to read the real border's center, current and target diameters, and remaining transition ticks. With `world_write`, call `world_set_border_center(world, x, z)` and `world_set_border_size(world, diameter, ticks)`. For a 30-second shrink to 40 blocks, pass `40.0, 600`; pass zero ticks to resize immediately. Neither call needs `console`. The setters validate and queue the change; it takes effect at the tick barrier after a successful plugin call, and is dropped if the call faults. Only that world changes. Unlike the virtual border, the real border applies to gameplay.

With `world_write`, a global plugin can also change the selected world's PvP (`world_set_pvp`), mob-spawning rule (`world_set_spawning`), difficulty (`world_set_difficulty`), default clock (`world_set_time`), and weather (`world_set_weather`). These changes also apply at the tick barrier after a successful call.

`terrain_block_get` and `terrain_top_y` can inspect a destination outside the calling region. They return `pending` until the destination chunk is full and never load it. With `world_write`, `terrain_request` can queue a short-lived loading ticket without moving a player. Poll on a later tick rather than waiting in a callback.

## Blocks

Writes take [`BlockUpdate`](api/types.md#blockupdate) flags, as vanilla's `setBlock` does. The usual value is `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Writes need `world_write`.

| Call | Does | Fails with |
| --- | --- | --- |
| `block_get(world, pos)` | The block state at a position, from the world as it is while the call runs. In `mob_ai`'s `sense` that's as it was before any entity moved this tick, in `act` as it is when the mob's turn begins, with what earlier turns changed, and in a `combat` call as it is at the hit. Above and below the world it's `minecraft:void_air`. | `out_of_region` for another world or a position outside the calling region. `not_found` where its chunk isn't fully loaded. `stale_handle` for a world that isn't loaded. `wrong_phase` in a permission provider's call. |
| `block_set(world, pos, state, flags)` | Sets the block state at a position, as vanilla's `setBlock` does with `flags`, once the call has succeeded. See [When blocks are set](#when-blocks-are-set). | `bad_argument` for a position above or below the world, a state that isn't one or an unknown flag. `out_of_region` for another world or a position outside the calling region. `not_found` where its chunk isn't fully loaded. `budget_exceeded` past 32,768 blocks in one call, its services' included. `stale_handle` for a world that isn't loaded. `wrong_phase` in a `mob_ai`, `combat` or `block_rules` call or a permission provider's call. |
| `blocks_read(world, box)` | Every state in a `BlockBox`, both corners included, as little-endian `u32`s in Y, then Z, then X order, so X changes fastest. At most 4,096 blocks, such as a 16 by 16 by 16 cube. Each block as `block_get` reads it. | `bad_argument` for more than 4,096 blocks or a side the wrong way round. `out_of_region` for another world or a box reaching a chunk outside the calling region. `not_found`, with nothing read, where a chunk in the box isn't fully loaded. `stale_handle` for a world that isn't loaded. `wrong_phase` in a permission provider's call. |
| `blocks_write(world, box, states, flags)` | Sets every state in a box, in the same order, each as `block_set` sets it. At most 4,096 blocks. | `bad_argument` for more than 4,096 blocks, a side the wrong way round or states that aren't 4 bytes a block. Any refusal `block_set` would give one of the blocks refuses the whole box, and nothing is set. |
| `block_entity_nbt_read(world, pos)` | A block entity's NBT, as `/data get block` shows it. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Merges NBT into a block entity, as `/data merge block` does, and sends it to clients. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Sets the unrolled loot table and seed of a loaded block container in this region, as `/data merge block` does. Needs `world_write`. Queue it after `block_set` to equip a newly placed container in the same call. Zero uses the normal random source. | `bad_argument` for an invalid table ID or a block that does not keep a loot table. |

## When blocks are set

A call's writes aren't set while it runs. The host checks each one as the call makes it and keeps it with the call. Only a call that succeeds sets its blocks: one that returns an error, faults or runs out of time sets none, while a call before it in the same step still sets its own.

The blocks are set as the step that made the call ends. A step is a command, a packet and the events it sets off, a suggestion's answer, a player leaving, or one block or entity's tick. A player's join is a step of its own as they enter play. A tick runs its players' callbacks in three steps, in this order: finished I/O, the messages delivered as the tick starts, any join not called back yet and `tick_start`; the global tick with its global messages and tasks; then the other messages and tasks due that tick. A later step sees the blocks an earlier one set, but a task doesn't see the blocks set by another task due in the same step. Blocks are set in the order the calls made them, after anything the step queued before them. What setting them sets off comes next, round by round: neighbour updates, block callbacks, and the writes those make. A chain more than 512 rounds deep stops there, and the server logs how many blocks it skipped. Setting a block and the callback it sets off take a round each, so a callback that sets a block that calls it again repeats about 256 times.

The `tick_end` handlers form a separate step after the worlds and connections have ticked. Their queued writes apply together after the global handler finishes.

So neither the call nor the handlers after it in the same step read its writes: `block_get` right after `block_set` gives the old state. The host can't show a write before it's set, because what `setBlock` leaves can differ from the state asked for. Sand set in the air falls, a torch with nothing under it pops, and a block's `onPlace` can change it. Setting blocks only after the call succeeds also means a call that fails partway leaves the world as it was.

## Chunks

| Call | Does | Fails with |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | A whole section's states and biomes, as a `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Replaces a whole section, relights it and sends it to clients. Needs `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | The chunk at chunk coordinates, for its NBT. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | The chunk's NBT as Anvil saves it, in a scratch buffer for `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` and `player_particles` send only to the chosen player, without a server-side distance check. Both particle calls accept only types without options.

Block entity and chunk data calls require an ordinary region call and a full chunk in that region. Writes take effect only after a successful call; reads see committed data. A handle returned by `chunk_at` can be kept across calls; a handle supplied by a chunk event is valid only during its callback. Each read checks that the chunk is still fully loaded in the caller’s region. Read the uncompressed Anvil NBT with `scratch_read` and release it with `scratch_free`.

## Mirror and rotate a selection

Use `blocks_transform` to mirror a box of block states and then rotate it. Inspect the resulting buffer before writing it to the world. Handle block entity data separately.

Reference: [world](api/world.md), [block](api/block.md).
