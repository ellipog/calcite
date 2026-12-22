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

## Restoring changes {#restoring-changes}

API 1.5 adds `world_restore(world, plan)`, which undoes a group of related changes, such as a broken chest, the items it spilled and what players picked up of them. It changes them only if the blocks, items and slots still hold what the plan expects. Otherwise it reports a conflict and changes nothing.

The call needs `world_write` and `action_audit`, which the operator grants in `plugins/capabilities.toml`, and a `"world_restore_result"` handler, the only place the outcome arrives. Make it from a region call, such as a command or a task. The handlers of the [action record events](events.md#blocks-items-and-inventories) can't make it, so store their records with `data_write` and build the plan from them later.

The plan is an NBT compound:

| Key | Holds |
| --- | --- |
| `key` | An optional Long, given back in the result. |
| `flags` | Optional `BlockUpdate` flags for the blocks, an Int. They must include `BLOCK_UPDATE_SUPPRESS_DROPS` and `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, so a container the plan replaces spills nothing. The default adds `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | The blocks to set. Each has `pos` (three integers), `expect` (the state that must be there, as a break record's `after` writes it), `state` (the state to set, as its `before` writes it), an optional `expect_entity` (the block entity that must be there, none for none) and an optional `entity` (the new block entity's data, in place of what it had, so a container holds only the `Items` it gives; a vault keeps its `server_data` where this has none). Without `entity`, the block entity is as setting the block leaves it. |
| `items` | Dropped items to take back. Each has `uuid` (the item entity's UUID string, as `spills` and pickup records give it), `expect` (the stack it must hold, count included) and an optional `take` (how many, 1 to the stack's count; the default is all of them). |
| `slots` | Player slots to set. Each has `player` (a UUID string), `slot` (a menu slot from 9 to 45, numbered as pickup records number them), an optional `expect` (the stack that must be there; leave it out for an empty slot) and an optional `set` (the stack to put there; leave it out to empty it). |

A plan names at most 4,096 entries, and none twice. The host checks the plan as the call is made:

* `bad_argument` for an empty or malformed plan, a state that doesn't parse, a stack that isn't one, a `take` out of range, a slot whose `set` is its `expect`, or `flags` without `BLOCK_UPDATE_SUPPRESS_DROPS` and `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Also for an `entity` whose `Items` aren't each a stack with a `Slot` of its own and a count of 1 or more, or that would fill itself: one with a `LootTable` or an `ejecting_loot_table`, or a `container` or `container_loot` component, with or without `minecraft:`.
* `conflict` for a plan that would leave more of some item than it finds. For each kind of item (its ID and components), what the plan's `entity` tags hold above their `expect_entity`, plus what its `set` stacks hold above their `expect`, may not pass what its `items` take. An `entity` holds the stacks in its `Items`, `Book`, `RecordItem` and `item`, and a vault's in its `server_data.items_to_eject`; a block without one counts for nothing, and so does an `expect_entity`'s `server_data` where the `entity` has none, as the vault keeps it. The blocks themselves don't count, nor what they're made of, such as a decorated pot's `sherds`, nor items inside other items, such as a shulker box's contents. So take back a broken container's own drop as well as its contents. The check keeps an undo from copying items; it doesn't limit what `world_write` can make otherwise.
* `out_of_region` for a block outside the calling region, and `wrong_phase` and `stale_handle` where `block_set` would give them. Items can be anywhere in the world, and slots can belong to any online player. A plugin without a `"world_restore_result"` subscription, or a call that can't make one, also gets `wrong_phase`.
* `budget_exceeded` for a plan of more than 4,096 entries or 1 MiB, or with 256 restores waiting already.

The plan runs as the next tick starts, at most 16 a tick in the order they were made, and at most 256 wait across all plugins, counting those due this tick and results not yet delivered. Then the server compares every entry with the world:

* A block conflicts if its chunk isn't fully loaded (`unloaded`), if its state or block entity isn't what the plan expects (`changed`), if it has an `entity` and its `state` has no block entity to take it (`no_block_entity`), or if another plugin's box refuses it (`guarded`).
* An item conflicts if no dropped item with its UUID is in that world (`missing`), or if its stack isn't `expect` (`changed`). An item that merged into another, went into a hopper or despawned is missing.
* A slot conflicts if its player isn't online (`offline`), or if the slot doesn't hold `expect` (`changed`).

If anything conflicts, the server changes nothing. Otherwise it takes the items, sets the slots, then sets the blocks in order, each with its `entity`. Only once all are set, and where the flags have `BLOCK_UPDATE_NEIGHBORS`, are their neighbours told, in the same order, so one block's going can't break another the plan sets, such as a piston's base after its head. Shape updates still run as each block is set, so where a plan removes a block and what stands on it, list what stands on it first. In both cases each of the plugin's `"world_restore_result"` handlers gets a `record` once, a tick later for a handler the plugin's budget had no time left for, with:

| Key | Holds |
| --- | --- |
| `schema` | Int 1. |
| `key` | The plan's `key`, if it had one. |
| `tick`, `time` | The server tick and the Unix time in milliseconds. |
| `world` | The dimension ID. Left out if the world was unloaded. |
| `outcome` | `"applied"` or `"conflict"`. |
| `conflicts` | One compound per conflict: `kind` (`"block"`, `"item"`, `"slot"` or `"world"`), `index` (its place in the plan's list), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"` or `"no_block_entity"`) and, for `changed`, `found`: the state as text, or the block entity, stack or slot found, an empty compound for none. Empty when applied. |
| `op` | When applied, the session-local action number, from the same counter as the records' `op`. |
| `failed` | When applied, one compound per entry that didn't take, with `kind`, `index` and `reason` `"failed"`: an item whose count couldn't be set, or a block that wasn't its `state` once all were set, such as TNT lit as it's placed, or whose `entity` didn't load or lost a stack it gave, such as one in a slot the container doesn't have. Left out when every entry took. |
| `trimmed` | Byte 1 when the record would pass the 1 MiB event limit, so each conflict's `found` is left out. |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## Protect, log and edit a world {#protect-log-and-edit}

API 1.8 gives region protection, change logging and large edits their own calls. `calcite.world_tools` wraps them in types. Ask for `action_audit` to read changes and `world_write` for the rest. The raw calls are `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` replaces the boxes this plugin guards in a world. The server applies them itself, without calling the plugin, to explosions, fire, fluids, pistons, mobs, growth and the other causes in [`world_guards_set`](api/world.md#world_guards_set). Use `deny_from_outside` to stop water or a piston at the border while leaving those inside alone. Overlapping boxes use the highest priority that mentions the cause. The boxes survive a reload and a fault that disables the plugin, so set them again only when they change. They're saved with the world, so they hold from the first tick after a restart, and those of a plugin that isn't there wait for it.

The same boxes keep players from breaking, building, opening containers, using doors, hurting animals and the rest of the acts there, `ACT_BREAK` to `ACT_WARP`, and `all_player_acts` names the usual ones. `members` picks which of the lists given to `set_guards` is let do them, `exempt` lists players no box refuses, `message` is shown to whoever is refused, and `corners` cuts a box down to a polygon.

Boxes can also refuse going in (`ACT_ENTER`) and out (`ACT_LEAVE`), dropping and picking up items, ender pearls and chorus fruit, and with `all_commanded` what commands and other plugins change. A plugin's own boxes never stop it, and a command or an edit made for a member is let through. A command's teleport, joining and respawning may always take a player in, and `/summon` and `/kill` aren't refused. Give a box `mobs`, and what it says of spawning is about those entity types only. Give it a `tag`, and `"player_boxes_changed"` tells this plugin as a player goes in or out, however they went. To decide a single act yourself, cancel `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` or [`"player_attack_entity"`](events.md).

`watch_changes` keeps every later change of a block in the world, and of container slots and block entity data unless `data` is false. Each change names its cause and, where the server knows them, the player or entity, the plugin and the block it came from. World generation isn't recorded. With `items`, it also keeps each dropped item's way: dropped, taken, joined to another or lost, with its UUID from `ItemIds.of`. One that goes through a portal is lost in one world and made in the other. With `entities`, it keeps item frames, paintings, armor stands, boats, minecarts and end crystals put up and lost, with the data that puts one back.

Read pages with `read_changes` and store each before you read on from its `next`, which lets the server forget the earlier ones. If `missed` isn't 0, the plugin read too slowly and that many changes are gone.

`Edit` collects blocks for `queue`, which spreads them over ticks and loads the chunks it needs. Set each block once, as parts of a large edit run side by side. `read_edit` gives the progress and, at the end, the rows that undo it. `queue_rows` applies those, leaving blocks that have changed since. An edit doesn't survive a server stop. Another plugin's boxes can stop an edit's blocks, which count as conflicts. `set_line` and `fill` take as little room as one block for each row going east, `set_biome` sets biomes, and `add_entity` and `remove_entity` add and take out entities, all of which the undo brings back.

`copy_area` copies a box of any size up to 268,435,456 blocks, near or far, with its block entity data and, if asked, its biomes and entities. Read its rows with `read_edit` once it's done, then `paste` each page moved as far as you like, or go through `rows_in` to turn or filter them first. A plugin's copies, edits and undo rows hold at most 64 MiB in a world. Asking a box takes far less than a microsecond however many there are, watching adds a little to each block change, and nothing is recorded in a world no plugin watches.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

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
