---
title: Worlds and blocks
description: Finding and creating worlds, changing their borders and rules, reading and setting blocks, whole chunk sections, sounds and particles.
---

# Worlds and blocks

A plugin names a world with a `World` handle, one per loaded dimension. Block calls take a world and a `BlockPos` in the calling region, and blocks are runtime block-state IDs, as in [World generation](worldgen.md). For machines whose changes depend on each other within a tick, a native plugin can have a [live instance](live-instance.md), which changes blocks in any world at once.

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

## Creating worlds

A plugin can create worlds while the server runs, clone them from a template, and save, reset or delete them. These calls run in the global instance and need the `dynamic_worlds` capability, which is granted when the manifest asks for it unless the operator denies it. With `require-trusted-plugins=true` it needs a `grant`, or the plugin in `trusted-plugins` ([capabilities](capabilities-and-budgets.md#capabilities)).

Each call only queues the work, which happens off the tick. Keep the `World` handle and ask again on a later tick.

| Call | Does | Fails with |
| --- | --- | --- |
| `world_create(name, settings)` | Creates a world in the plugin's namespace, or opens the one already saved under that name. Returns a handle that starts pending. | `denied` for another plugin's namespace. `bad_argument` for a name over 255 bytes or one that can't be a folder, settings that aren't one compound, settings with a key missing or of the wrong type, or `like` together with `dimension_type`, `generator` or `seed`. `bad_layout` for settings that aren't one NBT tag. `not_found` for a `like` that names no loaded world. `conflict` for a world that's loaded or on its way. `unsupported` for a `source` with another `storage`. `wrong_phase` during load, in a service call or in an event handler run during a [live call](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` or `WORLD_OPEN_STATE_FAILED`, as of the last tick boundary. A failure's reason is in the server log. A world that isn't ready can't be found by name. | `stale_handle` for a handle that isn't one of these or a world that's gone. |
| `world_unload(world, save)` | Saves and unloads a world the plugin created. `save` must be true. It fails with `pending` until it's done: call it again on later ticks. | `conflict` while a player is in the world or it's still loading or saving chunks. Nobody is moved, so teleport them out and call it again. `bad_argument` when `save` is false. `denied` for another plugin's world. `io_error` when it couldn't be saved. |
| `world_snapshot(world)` | Saves and unloads the world, then keeps a copy of it, in place of the last one. | As `world_unload`, and see below. |
| `world_regenerate(world)` | Replaces the snapshot before regenerating the empty world with the same settings. Poll as for `world_snapshot`. | As for `world_snapshot`. A second rescue journal causes `conflict`. If the reset fails after the save, the new snapshot stays in place. |
| `world_rollback(world)` | Unloads the world and puts the snapshot back. | The same. |
| `world_delete(world)` | Unloads the world and deletes it and its snapshot. The template stays. | The same. |
| `world_open(name, settings)` | Opens a world in any namespace while the call waits, and makes it where there's none. The handle works at once. | `conflict` for a world that's open or on its way. `bad_argument` as for `world_create`. `io_error` when it couldn't be made or read. `wrong_phase` during load, in a service call and in the middle of other work with the worlds, as in an event about a block that changes by itself. `unsupported` in a native plugin, and while input is recorded or replayed. |
| `world_close(world, save)` | Closes a world that a plugin opened while the call waits. Without `save`, what changed in it since it was last saved is dropped. Players the same call sent to another world are out of it first. | `conflict` while a player is in the world. `denied` for the Overworld, and for the server's own Nether or End when the plugin has no `whole_world`. `io_error` when it couldn't be saved. Otherwise as `world_open`. |
| `world_remove(name)` | Deletes the folder of a world that isn't open, while the call waits. | `conflict` for a world that's open or on its way, or with another world or a link in its folder. `denied` for the Overworld, and for a folder the server didn't make when the plugin has no `whole_world`. `not_found` when there's none. `io_error` when the disk fails. Otherwise as `world_open`. |
| `world_move_out(name, path)` | Moves the folder of a world that isn't open into the plugin's data folder while the call waits, for a plugin that keeps the old world as it makes a new one. | `conflict` when something is at the path already. `not_found` when there's no such world or the folder above the path is missing. Otherwise as `world_remove` and `data_folder_make`. |
| `world_clone(from, to)` | Copies a world to a new name while the call waits, with its chunks, mobs, data and settings. `world_open` opens the copy. An open world is saved first. | `conflict` when the new name is taken. Otherwise as `world_remove`. |

`settings` is an NBT compound:

| Key | Holds |
| --- | --- |
| `dimension_type` | A dimension type's ID, such as `minecraft:overworld` or [the plugin's own](registries.md#biomes-and-dimension-types). |
| `generator` | A noise settings ID such as `minecraft:overworld`, or `minecraft:flat`. |
| `seed` | A long. |
| `like` | From API 1.11, in place of the three above. The name of a loaded world. The new one is generated as it was, without telling the plugin the seed. |
| `flat` | Required for `minecraft:flat`. Example `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Optional fixed biome for noise generation, such as `minecraft:desert`. |
| `structures` | Optional. Use `0b` to disable structures or `1b` to enable them. |
| `storage` | Optional. `anvil`, the default, or the name of a plugin's [storage claim](STORAGE.md). |
| `source` | Optional, with `anvil` only. The name of a template to copy when the world doesn't exist yet. |
| `snapshot` | Requires API 1.188. Older hosts ignore this field. Copy a snapshot to a fresh Anvil world in the same namespace with matching settings and no provider pins. `snapshot:"vault:arena"` |
| `seamless` | Optional. The byte 1 lets players go in and out without a loading screen, where both worlds have the same dimension type: their client isn't told that it's another world, and only gets other chunks and entities. It isn't saved with the world, so give it each time. A server that doesn't know it yet ignores it, and players get the loading screen. |

Omit `flat`, `biome` and `structures` with `like`. Otherwise, use the same values each time you open the world.

`world_open` is for code that needs the world in the same call, such as a plugin converted from Java, and holds the tick up meanwhile. It takes no `storage` or `source`, a world that's saved already keeps its settings whatever is given, and it knows eight more keys. Those settings are in the world's `data/minecraft/world_gen_settings.dat`, so what a plugin changes there while the world is closed counts. With `minecraft:flat` as `generator`, the compound `flat` has what `generator_settings` in `server.properties` would, and `minecraft:debug` makes the world with every block state. `biome` is the ID of the one biome of a world with noise settings. `stem` is a compound with the world's `type` and `generator` as a dimension in a data pack has them, in place of `dimension_type`, `generator` and `flat`. `structures` is a byte, 0 for a world without any. `temporary` is a byte, 1 for a world that's deleted when it closes, or at the next start after a crash, and that `world_load` and `world_unload` don't tell of. `made` and `without` are for a world whose terrain the plugin [makes itself](worldgen.md#in-the-running-plugin). `rules` is a compound with a byte, 1 or 0, for `pvp`, `spawn_mobs` or both, which a new world then has of its own. One that's there already or copied from an older one keeps what it has. `older` is the name of a world that a plugin made on a Bukkit server from before 26.1, whose folder is beside the server's world. Where `name` has no folder yet, the server copies that one first and never changes it. It takes `whole_world`. A new world gets its spawn where vanilla would put a new world's, unless the plugin makes some of its terrain, and `world_look` has it as `spawn`.

A world that's saved already opens only with the `dimension_type`, `generator`, `seed` and `storage` it was made with. Players and terrain in a created world work as in any other, and it's gone from the list after a restart until the plugin creates it again, with its saved chunks.

`/duel` opens a copy of the template `duel`, and once it's ready the plugin gives it a small border:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

It requests `commands`, `dynamic_worlds`, `persistence` and `world_write`.

### Templates

To clone a template, set `world-templates` in `calcite.properties` to a directory (absolute or relative to the server universe). Put an offline Anvil world in a named subfolder and pass that name as the optional NBT string `source` to `world_create`. Names use lowercase ASCII letters, digits, `_` and `-`. Calcite stages `region`, `entities`, `poi` and `data` off-tick, then publishes the world at a tick barrier. Existing destinations are reopened, not overwritten. The template's `level.dat` and player files are not copied; the creation settings still determine the dimension and generator.

To restore from a backup, an owner can keep dated copies of a dimension's folder there, such as `daily-2026-12-30`. From API 1.186, `world_template_list` gives their names and dates, and `source_area` in the settings copies only the region files around the area that's wanted, so a large backup opens quickly. Open the copy with `like` and `source`, read the area with [`copy_area`](#protect-log-and-edit-a-world), paste it into the real world as an edit that can be undone, then delete the copy with `world_delete`. A chunk the backup doesn't have is generated, so check that the area was explored by then. Copy a backup in under another name and rename it once it's whole, as a folder that's still being copied is listed too. The date is when files were last added to the `region` folder or removed from it, so a backup updated in place keeps its old date. Opening a world that already exists ignores `source` and `source_area`, so delete an old copy first or open the new one under another name.

### Snapshots, rollback and deletion

`world_snapshot`, `world_rollback` and `world_delete` fail with `unsupported` for a world in a plugin's storage. The world has to be one the server made, fresh or from a template: a folder that was there before fails with `conflict`. So does an occupied or busy world, or one with another of these operations or an unload waiting.

Each fails with `pending` until it's done, so call the same one again on later ticks. Afterwards the handle is dead. Open the world again by name with `world_create` for a new one.

With `io_error` nothing is lost. A world that couldn't be saved is still open. One whose files couldn't be changed is as it was, but closed, so open it by name to go on with it. The log says why. While the server can't write something it saved before, as on a full disk, these calls give `io_error`, until it can. They also do while a [storage plugin](STORAGE.md) refuses a save, until it takes it.

They're safe with `rescue-journal=true`, the default. Before a world is deleted or rolled back, the journal lets go of what it holds of it, so a crash later can't bring the world back or put newer chunks into it. A crash before the world's files change leaves it as it was when it closed. If the server couldn't remove an older file of the journal, `world_delete` and `world_rollback` fail with `conflict` and leave the world open. The next full save tries to remove it again.

For that the server writes the journal anew without the world, away from the tick. It took up to a quarter of a second for a 32 MiB journal on the machine it was measured on, about a second for 256 MiB, past which its files are merged by default, and two to three seconds for 500 MiB, about the most it holds. With the CPU and the disk busy it can take several times as long. Until it's done, the tick waits if you unload another world or make one of these calls for it. To clear several worlds, wait for one to be done before you start the next.

A snapshot also keeps which plugins generated the world, and a rollback has them go on with it. If one of them no longer fits, as when it's gone or has a version that doesn't go on from the old one, `world_rollback` fails with `conflict` and leaves the world open. The log says why. See [World generation](worldgen.md#when-it-runs).

A plugin's own [saved records](data-and-config.md) aren't deleted or rolled back with the world. Those for the world and its chunks are kept under its name, so a new world with the same name has them. Clear what you don't want before you delete the world, or once the new one is open.

### Storage

With `rescue-journal=true`, the server journals dynamic Anvil worlds, and recovers their files after a crash before a plugin can open them again. A world in a plugin's storage needs the journal and doesn't open without it. Input logs record what each open, unload and file operation gave, and a replay uses those results without touching the files.

A plugin that stores worlds itself calls `storage_claim(target, format)` as it loads, with a name and a format version above 0. `anvil` and `memory` are taken. A `world_create` whose `storage` is that name uses it. While the server runs one of the plugin's storage calls, `storage_current_handle` gives the open store, and `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` and `storage_file_sync` work on files in its folder and nowhere else. [World storage providers](STORAGE.md) has the contract.

## Real world borders

These run in the global instance on any loaded world, and change that world only. The changes need `world_write`. They're checked at once, applied at the tick barrier after the call succeeds, and dropped if it fails.

| Call | Does | Fails with |
| --- | --- | --- |
| `world_border(world)` | A `WorldBorderState`: the center, the diameter now, the `target` it's moving to and the `remaining_ticks`. Changes queued earlier in the call are in it. | `stale_handle` for a world that isn't loaded. |
| `world_set_border_center(world, x, z)` | Moves the center. | `bad_argument` past 29,999,984 either way. |
| `world_set_border_size(world, diameter, ticks)` | Resizes the border over `ticks`, or at once for 0. `40.0, 600` shrinks it to 40 blocks in 30 seconds. | `bad_argument` for a diameter outside 1 to 59,999,968 or negative ticks. |

Unlike the [virtual border](virtual-objects.md#camera-and-border), the real one stops and hurts players.

## Game features

`world_game_features(world)` (API 1.135)

Lists the game features enabled in a loaded world. Use `calcite.worlds.game_features(ctx, world)` to check for an experiment such as `minecraft:minecart_improvements`. `has_feature` checks host capabilities. This call has the same scopes and errors as `world_state`.

## Rules, time and weather

These read any loaded world, from a region or the global instance, and need no capability. They came with API 1.23.

| Call | Does | Fails with |
| --- | --- | --- |
| `world_state(world)` | A `WorldState`: the clock's `time`, the `day` it's in, the `day_length`, the `moon_phase`, the `difficulty` and `WORLD_FLAG_` bits for rain, thunder, PvP, mob spawning and more. | `stale_handle` for a world that isn't loaded, `pending` for one that's still opening and `io_error` for one that couldn't be opened. `bad_handle` for a handle that isn't a world's. `wrong_phase` while the plugin loads. |
| `world_game_rule(world, rule)` | The rule's value as `/gamerule` shows it: `true`, `false` or a number. `pvp`, `spawn_mobs` and `natural_health_regeneration` return this world's override when set, or what `/gamerule` set in a world that a plugin made. | The same, and `not_found` for a rule the server doesn't have. |

Both already show what the same call changed with the calls below, except the moon, which follows a new time once it's applied. `WORLD_FLAG_TIME_RUNNING` stays set during `/tick freeze`. `calcite.worlds` answers the usual questions from them:

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

[`"world_state_change"` and `"game_rule_change"`](events.md#world) tell a plugin when one of these changes.

The calls that change them run in the global instance on any loaded world, need `world_write`, and are applied at the tick barrier after the call succeeds:

| Call | Does | Fails with |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Whether players can hurt each other there. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Override natural health regeneration. An empty value restores inheritance. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Set warning distance and time, safe distance and damage per block. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Whether mobs spawn there. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 peaceful, 1 easy, 2 normal or 3 hard. | `bad_argument` for another number. |
| `world_set_time(world, ticks)` | Sets the world's default clock. From then on the world has a time of its own, which `/time` run in it moves too. | `bad_argument` for negative ticks. `unsupported` for a world without a clock. |
| `world_set_weather(world, weather, ticks)` | 0 clear, 1 rain or 2 thunder, for that long. Fires `"weather_change"`. | `bad_argument` for another number or a duration below 1. `unsupported` for a world without weather. |
| `world_set_biome_remap(world, pairs)` | Since API 1.178, shows players other biomes without changing saved chunks. `pairs` holds little-endian `u32` pairs, a biome's ID and the one to show for it, up to 65,536 bytes. A new table replaces the world's old one, another plugin's too. Needs `virtual`, not `world_write`. | `bad_argument` for a wrong length, too many bytes or an ID out of range. |
| `world_clear_biome_remap(world)` | Since API 1.178, brings the real biomes back where this plugin set the table. Needs `virtual`, not `world_write`. | |

### Void damage

API 1.148 adds `world_void_damage(world)` for reads and `world_set_void_damage(world, enabled, amount, offset)` for writes. Only the global or whole-world instance with `world_write` can change it. The change applies at the tick barrier and lasts until unload.

The damage line is the minimum build height plus `offset`. A negative value puts the line below the floor. The default is `-64`. Living entities take 4 damage by default when strictly below the line. An armor stand still dies on a positive hit. Use a finite offset and a finite amount of at least zero. Turning damage off leaves the other values in place. The rule does not change how items or projectiles disappear.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Clocks and timelines

Use `calcite.clocks` to prepare data-pack files. Save the first JSON value below as `data/market/world_clock/bell.json` and the second as `data/market/timeline/day.json`. A clock file is an empty object. Its running time stays on the server. The last argument of `add_marker` makes `market:open` appear in command suggestions.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` and `Timeline.live` read the selected pack files. Use `Timeline.read` for JSON you already have. Keep marker keys unique per clock. Markers must fall before the period ends, while the last keyframe of a track can land on the boundary. Set `period_ticks` to `none` for one-time markers. Pass the driving clock's ticks to `occurs_at` and `resolve_to`. Use `WorldState.time` only for the world's default clock. At a repeating marker, `resolve_to` advances a full period.

Once the pack is loaded, pass the second JSON value from `market_day()` as `file`. `Timeline.sample` reads `market:bell` in this world even if another clock is the default. At tick 100 this example returns 1300, the absolute tick of the next opening. Pauses and rate changes affect when it arrives.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

In `RegionCtx`, `ServerCtx`, `GlobalCtx` or `LiveCtx`, `default_clock(ctx, world)` (ABI `world_clock`) returns `none` for a world without a default. `WorldClock.state` and `Timeline.sample` report `not_found` for a missing named clock. `ClockState` gives its `name`, whole `ticks` and `fraction`. `is_default` identifies the default and `own_clocks` means the world has its own set of clocks. `rate` is the configured speed. `shown_rate()` returns zero when `paused` is true or `advance_time` is false.

Use `PlayerSky.read(ctx, player)` (ABI `player_sky`) in `RegionCtx` for a local player, or in `ServerCtx` or `LiveCtx`. It includes committed overrides and edits already queued by this callback. `mode` and `ticks` can hold or offset only the default clock. `clock` gives the values the server would send, or `none` without a default. The client controls rendering. `weather` is the override (`-1` follows the world) and `has_weather` tells you whether the world supports weather.

## Looking at a place before a teleport

`block_get` sees only the calling region. These see any loaded world, from a region or the global instance, so a plugin can find a safe spot before it teleports someone:

| Call | Does | Fails with |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Asks the server to load the chunk with block `x`, `z`, once the call succeeds. Nobody moves. Asking for the same chunk again costs nothing. Needs `world_write`. | `budget_exceeded` once plugins hold `plugin-terrain-tickets` chunks between them (16 by default). `wrong_phase` during load or in a service call. |
| `terrain_request_batch(world, chunks)` | Requests 1 to 16 chunks, counting repeats. The server accepts the whole batch or none of it. Loading can generate terrain. | `bad_argument` for an invalid count or coordinate. `budget_exceeded` if the new tickets or the batch would exceed a limit. |
| `terrain_top_y(world, x, z, heightmap)` | The Y above the highest block in the column. | `pending` until the chunk is fully loaded. `bad_argument` for the two heightmaps only a generating chunk has. |
| `terrain_block_get(world, pos)` | The block state there. | `pending` until the chunk is fully loaded. `bad_argument` above or below the world. |

Ask on one tick and read on a later one. Never wait inside a call. The server lets a chunk go `plugin-terrain-ready-ticks` ticks after it's loaded (100 by default). Both settings are in `calcite.properties`. X and Z go from -30,000,000 up to but not including 30,000,000.

With API 1.154, declare `world_write` and `events`. Subscribe to [`"terrain_result"`](events.md#world) first. Make the request in a region, global or server tick call. Use **chunk coordinates** from `-1875000` through `1874999` on both axes. In `calcite.terrain`, `request` takes a list of `TerrainChunk` values. `request_area` includes both corners and visits each row in increasing X before advancing Z. This asks for nine chunks around the origin.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Keep the positive request number. Tickets share the limit with `terrain_request`. For a new ticket the server checks the terrain up to 101 times. While the world is paused, successive checks can have the same tick number. By default a repeat request uses the remaining time. Pass `renew: true` to `request` or `request_area` to restart `plugin-terrain-ready-ticks` for ready chunks. Loading deadlines stay fixed. Renewal pauses above the ticket limit. Older hosts return `bad_argument` for this option. Up to 8 batches per plugin and 256 across the server can await delivery. A world still opening gives `pending`. If it failed to open, the call gives `io_error`. The ticket limit is for the whole server, so one plugin can use it up. Ask for few chunks at a time and try again after `budget_exceeded`. A chunk that is ready stays loaded until the result is delivered and normally for 20 ticks after it. If the plugin reloads first, no result comes, so ask again.

Without the subscription you get `wrong_phase`. The same applies during load and shutdown and in live, provider, service and suggestion calls. A command that reports failure discards the batch even if the request returned a number.

## Blocks

Writes take [`BlockUpdate`](api/types.md#blockupdate) flags, as vanilla's `setBlock` does. The usual value is `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Writes need `world_write`.

| Call | Does | Fails with |
| --- | --- | --- |
| `block_get(world, pos)` | The block state at a position, from the world as it is while the call runs. In `mob_ai`'s `sense` that's as it was before any entity moved this tick, in `act` as it is when the mob's turn begins, with what earlier turns changed, and in a `combat` call as it is at the hit. Above and below the world it's `minecraft:void_air`. | `out_of_region` for another world or a position outside the calling region. `not_found` where its chunk isn't fully loaded. `stale_handle` for a world that isn't loaded. `wrong_phase` in a permission provider's call. |
| `block_set(world, pos, state, flags)` | Sets the block state at a position, as vanilla's `setBlock` does with `flags`, once the call has succeeded. See [When blocks are set](#when-blocks-are-set). | `bad_argument` for a position above or below the world, a state that isn't one or an unknown flag. `out_of_region` for another world or a position outside the calling region. `not_found` where its chunk isn't fully loaded. `budget_exceeded` past 32,768 blocks in one call, its services' included, or past 262,144 in the `server` scope. `stale_handle` for a world that isn't loaded. `wrong_phase` in a `mob_ai`, `combat` or `block_rules` call or a permission provider's call. |
| `block_conditions(world, pos)` | The block state, biome, temperature, downfall and suffocation rule at this position. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Queues a natural tick for nonpersistent leaves at distance 7. The state must still match when the write runs. Normal guards, tick rules and drops apply. Asked for while the chunks get their random ticks, it runs after them. | The same as `block_set`. |
| `blocks_read(world, box)` | Every state in a `BlockBox`, both corners included, as little-endian `u32`s in Y, then Z, then X order, so X changes fastest. At most 4,096 blocks, such as a 16 by 16 by 16 cube. Each block as `block_get` reads it. | `bad_argument` for more than 4,096 blocks or a side the wrong way round. `out_of_region` for another world or a box reaching a chunk outside the calling region. `not_found`, with nothing read, where a chunk in the box isn't fully loaded. `stale_handle` for a world that isn't loaded. `wrong_phase` in a permission provider's call. |
| `blocks_write(world, box, states, flags)` | Sets every state in a box, in the same order, each as `block_set` sets it. At most 4,096 blocks. | `bad_argument` for more than 4,096 blocks, a side the wrong way round or states that aren't 4 bytes a block. Any refusal `block_set` would give one of the blocks refuses the whole box, and nothing is set. |
| `block_entity_nbt_read(world, pos)` | A block entity's NBT, as `/data get block` shows it. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Merges NBT into a block entity, as `/data merge block` does, and sends it to clients. | `out_of_region`. `not_found` where there's no block entity. `bad_layout` for bytes that aren't one NBT tag, `bad_argument` for one that isn't a compound. `denied` without `console` for the blocks vanilla lets only operators set data on: command blocks, lecterns, signs, hanging signs, spawners and trial spawners. `budget_exceeded` over 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Sets the unrolled loot table and seed of a loaded block container in this region, as `/data merge block` does. Needs `world_write`. Queue it after `block_set` to equip a newly placed container in the same call. Zero uses the normal random source. | `bad_argument` for an invalid table ID or a block that does not keep a loot table. |

### Biome, climate and suffocation at a block

Since API 1.144, `RegionCtx` and `ServerCtx` can read [`BlockConditions`](api/types.md#blockconditions) from a full chunk. `ChunkView.biome` samples every fourth block on each axis. `block_conditions` reads the resolved biome at the exact coordinates, including changes from `fillbiome`. A region call sees the applied block until its queued writes take effect.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` uses this world's sea level. `downfall` can be zero even when the read succeeds. Missing climate data gives `not_found`. `suffocating` follows the block's current rule, including a shulker box's lid. An entity's position and immunity still determine whether it takes damage. If a server call gets `conflict` after a write, read again once the change has taken effect.

### Placed banners

`placed_banner_layers` reads the `BannerLayer` list on a standing or wall banner, in order. A plain banner gives an empty list. `set_placed_banner_layers` needs `world_write` and replaces just the patterns. Pass `[]` to clear them. The name, base color and facing stay the same.

Before queuing a `block_entity_nbt_merge`, the SDK checks the entire nonempty list with the item codec, including named patterns from data packs. It leaves inventories alone. The whole banner must still fit in the 1 MiB read limit. In a region call you still read the old layers until the call succeeds. Another replacement can overwrite yours. A banner placed with `block_set` can be painted from the next call on. Without a block entity there you get `not_found`, and with one of another kind `bad_argument`. If another banner takes its place before the write runs, that one gets the patterns.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Block data and faces

`BlockFace.relative` counts grid steps and returns `none` on coordinate overflow. Only the six faces of a block have an `axis()` and an `id()`. This fills the oak stairs above a block with water, keeping their shape and facing.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

`BlockData.parse` lets the server fill in defaults. `matches` checks only the properties written in the pattern. `merge` applies just those properties and requires a parsed pattern for the same block. `text(true)` omits defaults you left out. A block that was read, edited, merged or transformed no longer counts as a pattern: it matches only its exact state, and `merge` refuses it. `transform` uses `blocks_transform` on one state. Only `place` writes to the world, with the same `world_write` requirement as `block_set`.

## Beacons

`Beacon.read` takes one snapshot in the current region, or on the server with `whole_world`. It leaves the menu and payment alone. `tier` is the last base measurement, from 0 to 4. A newly loaded beacon starts at zero. A blocked beam can leave the previous tier in place. `primary` and `secondary` hold the selected `BeaconPower` values, even if the base has since shrunk. A missing block entity gives `not_found` and another type gives `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` shows what a pulse would give. It cannot tell whether a beam is clear or who received an effect. Tier zero or a missing primary gives an empty list. Only tier four uses the second choice. Repeating the primary raises its `amplifier` from 0 to 1. A distinct secondary follows the primary. Each effect lasts `ticks` game ticks. `Beacon.decode(bytes)` reads one saved `minecraft:beacon` compound up to 1 MiB. Missing or unsupported powers become `none`. An absent `Levels` means zero and a malformed tier gives `bad_layout`.

## Saved machine state

`Machine.read` reads one saved block entity in this region, or on the server with `whole_world`. It leaves the menu and inventory alone.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` covers furnaces, blast furnaces and smokers. `progress` holds fuel ticks left, cooking ticks spent and both totals. `fuel_speed` belongs to the current fuel. `recipes_used` keeps counts by recipe ID until the result is taken. A stored zero differs from a missing key.
- `HopperState.cooldown` delays transfers while positive. A new hopper can have −1. `Crafter` gives the remaining animation ticks, the trigger flag and which of the nine slots are disabled in row order. Only a value of 1 sets `triggered`. Repeated or out-of-range indices in `disabled_slots` have no effect. Slots with items stay enabled.
- `Jukebox` keeps the record ID and playlist position (−1 if absent). `elapsed` is a saved tick count. Zero means the start of a song. A stopped record can have no timer. Without a record, `ticks_since_song_started` is ignored.
- `Hive` includes every saved occupant of a hive or nest, their entity IDs and timers, and the optional flower position. The minimum stay alone cannot predict when a bee will leave. `flower_pos` accepts a numeric list or array.

`Machine.decode(bytes)` takes one saved NBT compound up to 1 MiB. An unsupported block entity gives `bad_argument`, malformed fields give `bad_layout` and excess size gives `budget_exceeded`. Later versions may add more `Machine` cases.

## What a block is like

These say what a block state is like wherever it's placed, for vanilla's blocks and plugins' own. They came with API 1.39, need no world and no capability, and work in every scope once plugins have loaded. Only a storage call, a worldgen provider's `init` and `shutdown`, and the handlers of the [action record events](events.md#blocks-items-and-inventories) get `wrong_phase`.

| Call | Returns | Fails with |
| --- | --- | --- |
| `block_info(state)` | A [`BlockInfo`](api/types.md#blockinfo): the block, its hardness and blast resistance, the light it gives off and takes, its fluid and block entity, how it burns, its sturdy faces, what a piston does to it, the item that places it, how slippery it is, its color on a map, and `BLOCK_FLAG_` bits such as solid, replaceable, falling or needing a tool. | `bad_argument` for a number that isn't a state. `wrong_phase` during the load. |
| `block_shape(state, kind)` | The boxes of its collision, for `BLOCK_SHAPE_KIND_COLLISION`, or of the outline a player points at, for `BLOCK_SHAPE_KIND_OUTLINE`. 48 bytes each, and none for an empty shape. | The same, and `bad_argument` for another kind. |
| `block_traits(state)` | Since API 1.176, what a block asks of a piston, its sounds, and which faces hold up a lantern or a rail. | The same as `block_info`, and `wrong_phase` until the data packs are read. |

`calcite.blocks` reads the answers for you. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` and `sturdy(info, face)` take a `BlockInfo`. `collision(ctx, state)` and `outline(ctx, state)` give a list of `ShapeBox`es, and `top(boxes)` how high they reach.

Fire and lava are separate questions. `catches_fire(info)` is whether fire can spread to a block, and `burns_away(info)` whether it can destroy it. A waterlogged block does neither. `lit_by_lava(info)` is whether lava nearby can set fire to it. Lava lights a chest, which fire doesn't spread to, but not a hay bale, which burns.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` reads `block_info` and `block_traits` together. `reaction` is what the block asks of a piston and `info.push` what a piston does with it. A chest asks for nothing special and still stays put, because of its block entity. `supports(face, support)` says whether a face holds up a lever, a lantern or a rail. `sounds` has the block's sounds as the loaded data packs give them.

The shape is the block's own, before anything around it counts. In the world, flowers, bamboo, pointed dripstone and a few others stand a little off center, and shulker boxes, moving pistons, scaffolding and powder snow change shape with what they hold or who asks. For the shape there, see [A block where it stands](#a-block-where-it-stands).

The first of these calls makes the server work out every state, once. That time doesn't count toward a plugin's tick budget.

### Block names

`block_name(ctx, state)` in `calcite.item_names` gives what players call a block, as text that each client shows in its own language. It needs API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Don't build the translation key from the block's ID. A torch, sign, head or banner on a wall goes by the name of the standing one, and clients have no text at all for a wall banner. [`id_translation_key`](api/id.md#id_translation_key) gives the right key for a block, an item or an entity type.

A plugin's block gets a key in the plugin's namespace, `block.smith.deco.lamp` for `smith:deco/lamp`, which your resource pack can translate. Without a translation, players see the path in title case, `Deco Lamp`.

### Points of interest

Since API 1.120, `point_of_interest(ctx, state)` in `calcite.blocks` returns a `PointOfInterest` or `none`. The head of a red bed has `kind` equal to `minecraft:home`. Its foot and a straw bed have no point. A plugin's block has no point today, whatever its template has. Later versions may let it have one.

For a bell, `kind` is `minecraft:meeting`, `max_tickets` is 32 and `valid_range` is 6 blocks. The limit stays the same as mobs claim tickets. A beehive has a point with a limit of zero. The helper maps `not_found` from `block_poi(state)` to `none` and passes through other errors. Like `block_info`, it needs no world or capability.

### Fluid height

`FluidState.of(info)` reads a `BlockInfo` without calling the server. In a dry block, `entry` is `none` and `amount` is 0. A source and a falling fluid both have an amount of 8. Check `source` or `is_falling()` to tell them apart.

`own_height()` gives the amount in ninths of a block. `height(above)` returns 1 if the block directly above holds the same fluid. Otherwise it returns the fluid's own height. A source and its flowing states share one registry entry. Water in a waterlogged block counts as water.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Fluid current

Since API 1.119, `block_fluid_current(world, pos, state)` gives the direction a fluid flows in at one place, the way it pushes entities there. It's a vector of length 1, or zero for a dry block or still fluid, and says nothing about how hard the push is. Pass the result of `block_get` for the current there now, or another state to try it out. A ledge can pull a stream sideways and a wall can turn falling water down.

Only committed neighbors count. In the server scope `block_get` shows a block the call has just set, but the current is still the one from before.

It returns `bad_argument` for an invalid state or height, `out_of_region` across a region's edge, `not_found` where a neighboring chunk isn't loaded or is being unloaded, and `wrong_phase` in a provider's call or a permission check.

### A block where it stands

Since API 1.176, these calls read a block at its position, in a region or the server scope. They never load a chunk or take a missing one for air. In a permission check or a `mob_ai` call they give `wrong_phase`.

| Call | Returns | Fails with |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | The boxes `state` would have there, as `block_shape` gives them. Flowers are off center, and a shulker box is as open as the one there. | `bad_argument` for a state, kind or height there isn't. `not_found` where the chunk isn't full or is being unloaded. `out_of_region` outside the calling region. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Where a line meets this one block and its fluid, nearer first, and on which side. Blocks in between don't stop it. | The same, and `conflict` for a block this server call has just set. |
| `block_signals(world, pos)` | The redstone signals on its six sides, as [`BlockSignals`](api/types.md#blocksignals). | `not_found` or `out_of_region` for any chunk within 3 blocks. `conflict` where a plugin's `block_rules` decides the power nearby. |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck) bits: whether `state` could stay there, and whether it would suffocate someone. | `not_found` or `out_of_region` for any chunk within 1 block. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` goes by the collision and `bounding_box` by the outline. An open fence gate has a box but stops nobody. `collision_at` and `outline_at` list all boxes in world coordinates.

For each side, `Signals` has what the block there gives this one (`received`), what it powers it with directly (`direct`), what this one gives that side (`given`) and the power of dust there (`dust`). `power()` is the strongest dust that gives it a signal, or 15 if only something else does. Blocks set earlier in the same call don't count yet, for `block_check` either.

`Ray.on_block` tests one block. `Ray.first_loaded` goes through up to `limit` blocks, 256 by default, and fails at the first one it can't read, so a hit is never behind a gap. A line that crosses more than `limit` blocks fails with `bad_argument` before it reads any. Live instances use `Ray.first_block` and `Signals.live` instead. In the server scope the ray passes through blocks this call has removed. A block it has set to a non-air state stops the search with `conflict` until the change takes effect.

## Reading signs

`Sign.read(ctx, world, pos)` reads a loaded sign or hanging sign in this region, or on the server with `whole_world`. `Sign.decode(ctx, bytes)` reads one saved compound up to 1 MiB in any `Ctx`. The snapshot includes `hanging`, `waxed` and `allow_op_features`. Both `front` and `back` give the dye `color`, `glowing`, four `messages` and optional `filtered_messages`. Each line keeps the original `component` and its `plain` text.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

In `player_sign_command`, `SignView.for_command` reads the clicked side again before each command. An earlier command may have changed the sign. If it removed the sign, the call returns `none` and the remaining commands can still run. The event omits the player’s filtering preference. The saved flags grant no rights. Changing the command still requires `console`.

`Sign.filtered_side(front)` gives the same view from a snapshot. `filtered_lines` always has four lines. `has_filtered_copy` is true only when this side has a valid `filtered_messages` list. If the list is missing or malformed, all four lines come from this side’s `messages`.

## Campfires

`Campfire.read` reads a regular or soul campfire once in the current region, or on the server with `whole_world`. It checks each stack with the item codec. Use `slots` to inspect all four positions, or `slot(index)` for a checked index from 0 to 3. An empty position has `item == none` and can still have `elapsed` and `total` ticks. Editing an `ItemEdit` in the snapshot leaves the block alone.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` accepts one saved `minecraft:campfire` compound up to 1 MiB. `Items` can be absent or sparse. Each stack needs a distinct byte `Slot` from 0 to 3. Missing `CookingTimes` or `CookingTotalTimes` entries start at zero and only the first four integers in each array count. A different block entity gives `bad_argument`. Malformed slots or timers give `bad_layout`. Block and item errors pass through.

## Brewing stands

`BrewingStand.read(ctx, world, pos)` reads the four menu counters once in the current region, or on the server with `whole_world`. The first pair below shows time left and total time in ticks. The second shows remaining charges and the total supplied by the last refuel. An item in the fuel slot can still be waiting to refill the stand.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

During `brew_start` the stand has spent one charge. A change to the proposed duration takes effect after the handlers return. During `brew` one tick remains, before any refill on that tick and before the ingredient is consumed.

`BrewingStand.decode(bytes)` accepts one saved `minecraft:brewing_stand` compound up to 1 MiB. Missing `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) and `total_fuel` values default to 0, 400, 0 and 20 respectively. A new stand saves 0 for both totals until its first brew and refuel, so check them before you divide. A nonnumeric counter gives `bad_layout`. A different block entity gives `bad_argument`.

## When blocks are set

A call's writes aren't set while it runs. The host checks each one as the call makes it and keeps it with the call. Only a call that succeeds sets its blocks: one that returns an error, faults or runs out of time sets none, while a call before it in the same step still sets its own.

The blocks are set as the step that made the call ends. A step is a command, a packet and the events it sets off, a suggestion's answer, a player leaving, or one block or entity's tick. A player's join is a step of its own as they enter play. A tick runs its players' callbacks in three steps, in this order: finished I/O, the messages delivered as the tick starts, any join not called back yet and `tick_start`; the global tick with its global messages and tasks; then the other messages and tasks due that tick. A later step sees the blocks an earlier one set, but a task doesn't see the blocks set by another task due in the same step. Blocks are set in the order the calls made them, after anything the step queued before them. What setting them sets off comes next, round by round: neighbour updates, block callbacks, and the writes those make. A chain more than 512 rounds deep stops there, and the server logs how many blocks it skipped. Setting a block and the callback it sets off take a round each, so a callback that sets a block that calls it again repeats about 256 times.

The `tick_end` handlers form a separate step after the worlds and connections have ticked. Their queued writes apply together after the global handler finishes.

What handlers of an event about a block did to blocks is there before the server goes on with the event. These are `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` and `block_harvest`. A block that a `block_break` handler sets in place of the one being broken is the one that breaks and drops. If the handler sets air, nothing drops.

So neither the call nor the handlers after it in the same step read its writes: `block_get` right after `block_set` gives the old state. The host can't show a write before it's set, because what `setBlock` leaves can differ from the state asked for. Sand set in the air falls, a torch with nothing under it pops, and a block's `onPlace` can change it. Setting blocks only after the call succeeds also means a call that fails partway leaves the world as it was.

## Trial spawners and vaults

`TrialSpawner.read` and `Vault.read` each read a loaded block and its saved block entity in the current region, or on the server with `whole_world`. The block supplies `phase` and `ominous`. The snapshots keep only these, the clocks and the ranges. No player lists or rewards are returned.

`cooldown_ends_at`, `next_mob_spawns_at` and the vault's `state_updating_resumes_at` are absolute game ticks. Zero means unset. Pass one `server_tick()` value to `ticks_until` for every deadline. An expired timer returns zero. A deadline alone cannot predict a spawn or a payout.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

The spawner's `target_cooldown_length` defaults to 36,000 ticks and `required_player_range` to 14 blocks (1–128). A vault's `activation_range` and `deactivation_range` default to 4 and 4.5 blocks. For `decode(state, bytes)` use a matching `BlockData` and full saved tag from the same tick, up to 1 MiB. A mismatched type gives `bad_argument`. Invalid timers or ranges give `bad_layout`.

### Spawner settings

Use `calcite.spawners` to edit a snapshot. `SpawnerSettings.read` reads a mob spawner. `decode(bytes)` expects its full saved tag, with ID `minecraft:mob_spawner`. A delay of `-1` requests a fresh draw. A player range of `0` disables activation. A negative range removes the distance check.

`TrialSettings.read` keeps `normal` and `ominous` separate. `TrialConfig.Named` preserves the registry key. `TrialConfig.Inline` holds the spawn rules and weighted rewards. `targets(additional_players)` rounds down after counting players beyond the first. This example prepares a change only for inline ominous settings.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Reading checks field types so you can repair unusual saved values. `patch()` checks and returns only the fields that differ from the original read. If nothing changed, it returns an empty compound. A changed list replaces the whole list and keeps extra fields on entries you carry over.

In the same callback, use `block_entity_nbt_merge` on the block you read. This queues the edit and requires both `world_write` and `console`. The server checks the block and applies its save rules. Read the block again after each merge before editing it further.

For both kinds of spawner, changing `potentials` leaves the mob already chosen in place. A merge cannot delete keys. If replacing `next_spawn` on a mob spawner would drop rules, equipment or other data, `patch()` gives `bad_argument`. Replace `potentials` and set `delay = -1` for a fresh draw on activation. `SpawnPotential.of` checks the ID syntax without looking up the mob. For trial spawners the cooldown and player range are read-only.

## Restoring changes

API 1.5 adds `world_restore(world, plan)`, which undoes a group of related changes, such as a broken chest, the items it spilled and what players picked up of them. It changes them only if the blocks, items and slots still hold what the plan expects. Otherwise it reports a conflict and changes nothing.

For [guarded recovery](inventories.md#inventory-recovery), pair `Recovery.world` with `Recovery.set_block`, `Recovery.held` with `Recovery.set_held` or `Recovery.entity` with `Recovery.invert_entity`. Pass the full snapshot. The server can refuse unloaded targets or an unsafe inverse. Check `status` and `durability` on each block receipt. Rows in different worlds commit independently.

The call needs `world_write` and `action_audit`, which needs an operator's [grant](events.md#events-that-need-another-capability) with `require-trusted-plugins=true`, and a `"world_restore_result"` handler, the only place the outcome arrives. Make it from a region call, such as a command or a task. The handlers of the [action record events](events.md#blocks-items-and-inventories) can't make it, so store their records with `data_write` and build the plan from them later.

The plan is an NBT compound:

| Key | Holds |
| --- | --- |
| `key` | An optional Long, given back in the result. |
| `flags` | Optional `BlockUpdate` flags for the blocks, an Int. They must include `BLOCK_UPDATE_SUPPRESS_DROPS` and `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, so a container the plan replaces spills nothing. The default adds `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | The blocks to set. Each has `pos` (three integers), `expect` (the state that must be there, as a break record's `after` writes it), `state` (the state to set, as its `before` writes it), an optional `expect_entity` (the block entity that must be there, none for none) and an optional `entity` (the new block entity's data, in place of what it had, so a container holds only the `Items` it gives; a vault keeps its `server_data` where this has none). Without `entity`, the block entity is as setting the block leaves it. |
| `items` | Dropped items to take back. Each has `uuid` (the item entity's UUID string, as `spills` and pickup records give it), `expect` (the stack it must hold, count included) and an optional `take` (how many, 1 to the stack's count; the default is all of them). |
| `slots` | Player slots to set. Each has `player` (a UUID string), `slot` (a menu slot from 9 to 45, numbered as pickup records number them), an optional `expect` (the stack that must be there; leave it out for an empty slot) and an optional `set` (the stack to put there; leave it out to empty it). |

A plan names at most 4,096 entries, and none twice. The host checks the plan as the call is made:

- `bad_argument` for an empty or malformed plan, a state that doesn't parse, a stack that isn't one, a `take` out of range, a slot whose `set` is its `expect`, or `flags` without `BLOCK_UPDATE_SUPPRESS_DROPS` and `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Also for an `entity` whose `Items` aren't each a stack with a `Slot` of its own and a count of 1 or more, or that would fill itself: one with a `LootTable` or an `ejecting_loot_table`, or a `container` or `container_loot` component, with or without `minecraft:`.
- `conflict` for a plan that would leave more of some item than it finds. For each kind of item (its ID and components), what the plan's `entity` tags hold above their `expect_entity`, plus what its `set` stacks hold above their `expect`, may not pass what its `items` take. An `entity` holds the stacks in its `Items`, `Book`, `RecordItem` and `item`, and a vault's in its `server_data.items_to_eject`; a block without one counts for nothing, and so does an `expect_entity`'s `server_data` where the `entity` has none, as the vault keeps it. The blocks themselves don't count, nor what they're made of, such as a decorated pot's `sherds`, nor items inside other items, such as a shulker box's contents. So take back a broken container's own drop as well as its contents. The check keeps an undo from copying items; it doesn't limit what `world_write` can make otherwise.
- `out_of_region` for a block outside the calling region, and `wrong_phase` and `stale_handle` where `block_set` would give them. Items can be anywhere in the world, and slots can belong to any online player. A plugin without a `"world_restore_result"` subscription, or a call that can't make one, also gets `wrong_phase`.
- `budget_exceeded` for a plan of more than 4,096 entries or 1 MiB, or with 256 restores waiting already.

The plan runs as the next tick starts, at most 16 a tick in the order they were made, and at most 256 wait across all plugins, counting those due this tick and results not yet delivered. Then the server compares every entry with the world:

- A block conflicts if its chunk isn't fully loaded (`unloaded`), if its state or block entity isn't what the plan expects (`changed`), if it has an `entity` and its `state` has no block entity to take it (`no_block_entity`), or if another plugin's box refuses it (`guarded`).
- An item conflicts if no dropped item with its UUID is in that world (`missing`), if its stack isn't `expect` (`changed`), or if another plugin's box refuses it (`guarded`). An item that merged into another, went into a hopper or despawned is missing.
- A slot conflicts if its player isn't online (`offline`), or if the slot doesn't hold `expect` (`changed`). A duplicate player UUID gives `ambiguous`.

If anything conflicts, the server changes nothing. Otherwise it takes the items, sets the slots, then sets the blocks in order, each with its `entity`. Only once all are set, and where the flags have `BLOCK_UPDATE_NEIGHBORS`, are their neighbours told, in the same order, so one block's going can't break another the plan sets, such as a piston's base after its head. Shape updates still run as each block is set, so where a plan removes a block and what stands on it, list what stands on it first. In both cases each of the plugin's `"world_restore_result"` handlers gets a `record` once, a tick later for a handler the plugin's budget had no time left for, with:

| Key | Holds |
| --- | --- |
| `schema` | Int 1. |
| `key` | The plan's `key`, if it had one. |
| `tick`, `time` | The server tick and the Unix time in milliseconds. |
| `world` | The dimension ID. Left out if the world was unloaded. |
| `outcome` | `"applied"` or `"conflict"`. |
| `status` | Since 1.192, `applied`, `partial`, `failed` or `conflict`. The older `outcome` can still say `applied` when rows fail. |
| `entries`, `failed_count`, `complete` | Total entries and unsuccessful entries, both Int. `complete` is Byte 1 only after full success. |
| `conflicts` | One compound per conflict: `kind` (`"block"`, `"item"`, `"slot"` or `"world"`), `index` (its place in the plan's list), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` or `"guarded"`) and, for `changed`, `found`: the state as text, or the block entity, stack or slot found, an empty compound for none. Empty when applied. |
| `op` | When applied, the session-local action number, from the same counter as the records' `op`. |
| `failed` | When applied, one compound per entry that didn't take, with `kind`, `index` and `reason` `"failed"` or `"not_applied"`: an item whose count couldn't be set, or a block that wasn't its `state` once all were set, such as TNT lit as it's placed, or whose `entity` didn't load or lost a stack it gave, such as one in a slot the container doesn't have. Left out when every entry took. After a failed item debit, skipped rows have reason `not_applied`. |
| `trimmed` | Byte 1 when the record would pass the 1 MiB event limit, so each conflict's `found` is left out. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Protect, log and edit a world

API 1.11 gives region protection, change logging and large edits their own calls. `calcite.world_tools` wraps them in types. Ask for `action_audit` to read changes and `world_write` for the rest. The raw calls are `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview`, `world_copy`.

`set_guards` replaces the boxes this plugin guards in a world. The server applies them itself, without calling the plugin, to explosions, fire, fluids, pistons, mobs, growth and the other causes in [`world_guards_set`](api/world.md#world_guards_set). Use `deny_from_outside` to stop water or a piston at the border while leaving those inside alone. Overlapping boxes use the highest priority that mentions the cause. The boxes survive a reload and a fault that disables the plugin, so set them again only when they change. They're saved with the world, so they hold from the first tick after a restart, and those of a plugin that isn't there wait for it. Should the file they're in, `data/calcite/guards.dat` in the dimension's folder, be damaged, they protect nothing until the plugin sets them again. The server's log names the world then, and the file is kept as `guards.dat_old`.

The same boxes keep players from breaking, building, opening containers, using doors, hurting animals and the rest of the acts there, `ACT_BREAK` to `ACT_WARP`, and `all_player_acts` names the usual ones. `members` picks which of the lists given to `set_guards` is let do them, `exempt` lists players no box refuses, `message`, at most 65,535 bytes, is shown to whoever is refused, and `corners` cuts a box down to a polygon.

Boxes can also refuse going in (`ACT_ENTER`) and out (`ACT_LEAVE`), dropping and picking up items, ender pearls and chorus fruit, and with `all_commanded` what commands and other plugins change. A plugin's own boxes never stop it, and a command or an edit made for a member is let through. That includes the entities they add, change or remove, as `/summon` and `/kill` do. `ACT_ARRIVE` refuses arriving by a command's teleport, joining or respawning, and someone who would join or respawn there goes to the world's spawn. `ACT_HEAL` and `ACT_HUNGER` stop natural healing and hunger, for members too. Give a box `mobs`, and what it says of spawning is about those entity types only. Give it a `tag`, and `"player_boxes_changed"` tells this plugin as a player goes in or out, however they went. To decide a single act yourself, cancel `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` or [`"player_attack_entity"`](events.md).

From API 1.40 a box can be about some things only. `types` names blocks, entity types and items, or tags of them after a `#`, a plugin's own among them, and all the box says is then about those, or with `all_but` about everything else. Boxes of a lower priority decide the rest. So a plot that refuses building can still let anyone put up torches, with a second box over it, which `Guard.about` makes from the first. What a mob or an explosion does is about the entity behind it. What the world does is about the block that grows, spreads, decays or melts, or what its place turns into. What a player builds with, puts down or changes is about the item and about the block or entity, and one of them in `types` is enough. Where the item has no part in it, as in setting a repeater, turning what's in a frame or sitting on a cushion, it's about the block or entity alone, and so are breaking, hitting, opening and using. A list with nothing in it is about nothing. `all_typed` has the causes such a box may name, and `set_guards` fails with `bad_argument` for another. A name the server doesn't have is about nothing, and a tag follows `/reload`.

Use `types` to protect a plugin's own mobs from player attacks. As in 1.0, boxes without `types` still protect `pickable` objects against direct hits and projectiles through `ACT_BREAK` and `ACT_PLACED_HURT`. Tags and names like `:bat` match only in `types`. The old `mobs` list still takes entity type IDs for spawning alone. Only lists used by `types` count toward the limit of 65,536 names per call, and each shared list counts once.

Some of the flags a region plugin usually has, as boxes:

| Flag | Cause | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

A box is asked about the block a player breaks or puts down, with its other half, and not about what goes with it. One that keeps signs, torches or rails lets someone dig the block they're on, which drops them, and one that keeps short grass, snow or water lets them build into it. Name what they stand on as well, or cancel `"block_break"` and `"block_place"`. What another plugin makes of a block in `"block_place"` isn't asked about again. Lighting a creeper is `ACT_USE_ENTITY`, about the creeper, so `lighter` doesn't stop it. A golem or a wither is the exception: if a box refuses a change to one block of the pattern, or the chest a copper golem leaves, nothing is built and every block stays.

An item put in a frame and one turned there are the same act, and so are riding a mob and feeding it. A box that keeps `#minecraft:logs` from growing leaves a tree without a trunk, so name the sapling to stop it whole. Beds and respawn anchors blow up with no entity behind them, so only a box with `all_but` or without `types` stops them.

`joined` makes boxes with the same number one place for `deny_from_outside`: water, lava and pistons go from one into the other, and still not in from anywhere else. It's for claims made of several boxes. Another plugin's boxes with that number are apart from yours.

`message` is plain text. For colors, translations or a hover, give `text` a component instead, such as `try Text.parse("<red>This plot is taken").component(ctx)`. A `translate` with a `fallback` shows each player their own language where a resource pack has it. It's sent again for each click that's refused, so keep it short. `set_guards` fails with `bad_argument` for a `text` over 64 KiB.

`read_guards` gives this plugin's boxes back as `set_guards` takes them, with the highest priority first. It's for checking what a world still has after a restart, or for a plugin that keeps nothing of its own. It gives what holds now, so not what the same call has just set, and it reads every box each time, so don't call it every tick.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Boxes don't tell kinds of damage apart. [`"entity_damage"`](events.md) does, so cancel that instead. This example lays out a plot with two boxes and two exceptions:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` keeps every later change of a block in the world, and of container slots and block entity data unless `data` is false. Each change names its cause and, where the server knows them, the player or entity, the plugin and the block it came from. A command's names the player who ran it. World generation isn't recorded. With `items`, it also keeps each dropped item's way: dropped, taken, joined to another or lost, with its UUID from `ItemIds.of`. What a player throws has that player as its cause, and so does what drops from a block they mine or a mob they kill in melee. Only a thrown item has a `thrower` in its `ItemIds`, the player or mob who threw it. Where the cause is a player who isn't the `thrower`, a mob threw it because of them, as an allay or a copper golem may. One that goes through a portal is lost in one world and made in the other, both with `CAUSE_PORTAL`, and keeps its thrower. One a command or a plugin takes there has that as its cause. With `entities`, it keeps item frames, paintings, armor stands, boats, minecarts and end crystals put up and lost, with the data that puts one back.

With `held`, from API 1.42 on, it also keeps each slot that changes in an item frame, an armor stand, a chest boat, a minecart with a chest or a hopper and a player's ender chest. `HeldChange.of` reads such a change: the entity's UUID or the ender chest's owner, the slot, the stack before and after and how far a frame's item is turned. It turns on `entities` as well, because one put up or lost with items in it gives a single change, with all it holds in its data. A chunk that loads or unloads changes nothing. Where a stack goes between an entity and a block or a dropped item, the entity's change can come after the other's. An ender chest's change is at its owner's place, in the world they're in. Donkeys and other animals with chests, and what mobs wear, aren't kept. An older server refuses `held` with `bad_argument`.

To put such a stack back, look first whether the slot still holds what the change left in it, as none of these calls does.

- An item frame: `entity_nbt_merge` with `Item` and `ItemRotation`. An `Item` of `minecraft:air` empties it.
- A chest boat or a minecart: `entity_nbt_merge` with `Items`, which replaces the whole list. Take the list from `entity_nbt_read` and change the slot in it.
- One that's gone: `Edit.add_entity` with the data of its `CHANGE_ENTITY_GONE`, which has all it held.
- An ender chest, while its owner is online: `item replace entity <name> enderchest.<slot> with <item>`, run with `command_run_console`.

Read pages with `read_changes` and store each before you read on from its `next`, which lets the server forget the earlier ones. If `missed` isn't 0, the plugin read too slowly and that many changes are gone. `MISSED_UNKNOWN` is no count, but stands for a number from an earlier log.

Each world has a log of its own, with its own numbers, and it isn't saved. A new one begins when the server starts, a hot restart included, when the world is loaded again, and when a plugin starts watching a world none was watching. A `next` from an earlier log gives a page from the oldest change kept, with `missed` set to `MISSED_UNKNOWN`, even if the plugin had read everything. A plugin reload doesn't begin a new log. `"server_stopping"` can still read the log, so read to its end there, and in `"tick_end"` if a crash may lose nothing. `on_unload` can't. Store with each page whether its `waiting` was 0. After a restart, that tells whether the plugin was behind. What changed after its last read, as players left and the server stopped, isn't kept for any plugin.

`Edit` collects blocks for `queue`, which spreads them over ticks and loads the chunks it needs. Set each block once, as parts of a large edit run side by side. `read_edit` gives the progress and, at the end, the rows that undo it. `queue_rows` applies those, leaving blocks that have changed since. If an edit set some blocks twice and its undo takes more than one page, queue each page once the edit of the one before is done, or some of those blocks stay as they are. An edit doesn't survive a server stop. A block another plugin's box protects counts as a conflict. From API 1.31, `refused` counts those conflicts only with `stream: true` and stays zero otherwise. `set_line` and `fill` take as little room as one block for each row going east, `set_biome` sets biomes, and `add_entity` and `remove_entity` add and take out entities, all of which the undo brings back. A cell with several biomes gets back only the one in its lowest corner. An edit that keeps undo leaves a block in place and counts a failure in `failed` if it can't write the block entity's NBT. Only with `stream: true` does it also skip a block or entity and count a failure if the undo row and its 64-byte page header would exceed 1 MiB. What breaks beside an edit isn't in its undo, such as a torch on a wall it took or the other half of a door. Pass `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE` and those stay as they are.

`copy_area` copies a box of any size up to 268,435,456 blocks, near or far, with its block entity data and, if asked, its biomes and entities. Read its rows with `read_edit` once it's done, then `paste` each page moved as far as you like, or go through `rows_in` to turn or filter them first. While an edit or a copy goes on in a world, paintings and item frames there don't fall if their wall is missing, so they can be pasted before it. A plugin's copies, edits and undo rows hold at most 64 MiB in a world, and one that finds no more room stops there with `EDIT_STOPPED`, or with `stream: true` waits for its rows to be read. With `stream: true`, the copy stops before a row that would exceed 1 MiB with its 64-byte page header. Asking a box takes far less than a microsecond however many there are, watching adds a little to each block change, and nothing is recorded in a world no plugin watches.

From API 1.186, `preview_feature` tries a feature such as `minecraft:oak` at a position without changing the world, a data pack's or a plugin's among them. Follow it with `read_edit`, whose rows are the blocks it would set, then place them with `queue_rows`, or with `paste` to move or turn them. They go through other plugins' boxes and can be undone like any edit, and the same seed gives the same rows while the world there stays as it is. `failed` counts the entities the feature would add, which the rows leave out along with block ticks and neighbor updates. A preview that ends with `EDIT_STOPPED` has -1 in `failed` where there's no such feature and -2 where it failed partway. With 0 or more, it ran out of room and its rows aren't all of it. A plugin can have 64 previews waiting in a world.

For each row from `rows_in`, keep it with `edit.row(row)` or skip it. Skip `ROW_ADD_ENTITY` to leave out a copied entity. In a line of at least five blocks, `edit.row(try row.block_span(3, 2))` keeps the fourth and fifth blocks going east before any turn. Use `edit.row(try row.block_span(3, 1, some(stone)))` to replace the fourth. A single block starts at offset 0. The result keeps `expect` and drops the block entity data only if the state changes. To turn a chest and keep its items, put the data back with `data: row.data.copy()`.

`tree_rows(bytes, origin)` in `calcite.world_tools` reads an existing `live_tree` result in order, including air. Give the sapling's position as `origin` for world coordinates or omit it for offsets. Calling `live_tree` advances the world's random generator. Reading the rows leaves it alone. The rows hold block states only, so a bee nest comes out empty.

To put an area back as it was first generated, open a scratch world with `world_like`, which sets `like` in the settings above, and use `copy_area` on it for the same box. Paste the rows into the real world without moving them, then remove the scratch world with `world_delete`. This needs the `dynamic_worlds` capability.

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

This one says who took what out of chest boats, minecarts, frames, stands and ender chests:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Put items back into a container

`Edit.set_slot`, from API 1.33, sets one slot of a container, near or far, and leaves the rest of it alone. Give it what should be in the slot by then as `expect`, or `none` for anything, and a slot someone has used since stays as it is and counts as a conflict. `undo_slot` does this for a change `read_changes` gave: it puts back what was in the slot, or the text of a sign and the record in a jukebox, if what replaced it is still there.

- A stack is NBT without a slot, as a logged change has it, and empty for nothing.
- Slots are the block entity's own, so each half of a double chest has 0 to 26.
- The server reads and writes all a container holds, even for one slot. So each row counts towards `rate` as a block for each slot, and one more for each 8 bytes of the container's data. So does taking or setting a whole block that holds data, or an entity. A chest full of filled shulker boxes can count as over 10,000 blocks.
- The block itself stays as it is, but for a chiseled bookshelf, a jukebox and a lectern, which show in their state whether something is in them.
- A container whose loot isn't rolled yet refuses all of it as conflicts. An item the server can't read, a slot the container hasn't, or a loot table counts in `failed`, and what was there stays. So a chest whose loot has been rolled can be emptied again, but not unrolled.
- An open menu shows the new stack in the same tick. A player who took the stack first keeps it, and the edit then finds a conflict, so nothing is doubled.
- The undo of such an edit is read and queued like any other.

To inspect an undo before queuing it, call `row.slots()` on each row from `rows_in`. Each `SlotEdit` gives the slot, the stack to restore and the expected contents. Slot `-1` holds the block entity's other data. An empty `stack` clears the slot. For `expect`, `none` accepts anything and `some([])` requires an empty slot. Rows of other kinds return an empty list.

Keep each streamed undo row intact, including its optional block entity guard. `rows_in` separates the guard from `EditRow.data`. Pass the row to `Edit.row` to keep both.

`/guard_chests` starts to log, and `/give_back` undoes what was moved since. A slot that changed several times is set once, as parts of a large edit run side by side:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

It requests `action_audit`, `commands`, `permissions` and `world_write`.

### Paste a copy mirrored or turned

Give `paste` a `turn`, from API 1.34, and the server places the rows: mirrored, then turned about the block `about`, then moved by `by`. The plugin passes each page on as it read it, whatever it holds.

- `mirror` and `rotation` are those of [`blocks_transform`](#mirror-and-rotate-a-selection), `BLOCK_MIRROR_UPSIDE_DOWN` among them, and blocks turn as they do there. Chests keep their items and signs their text.
- Item frames and paintings turn with their wall, and other entities with what rides them. Upside down, those stay upright, as high up in their block as they were.
- References to other places in the data, like a bee's `hive_pos` or an end gateway's `exit_portal`, keep their original coordinates.
- `Turn {}` only moves the rows. That's quicker than `paste` without it, which goes through each row in the plugin.
- `Turn.place` says where a block goes, for finding the corners of the area a paste will cover.
- Biomes come in cells of 4 blocks each way. They line up where the corner of a turned cell lands on the corner of another, and else go to the cell it lands in.
- `Edit.turn` does the same for the rows you add to an `Edit` after it. A state they expect is compared as you gave it, not turned.
- An edit that would put a block above or below the world is refused whole, with `bad_argument`.

`/copy_house` copies an area, and `/paste_house` puts it down turned a quarter with its corner where you say:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

It requests `commands`, `permissions`, `persistence` and `world_write`.

### Replace and mix blocks in a large area

`Edit.fill_box`, from API 1.32, is one row of an edit whatever its size, so the plugin does the same work for ten blocks as for ten million. `states` names the blocks it may replace and `mix` the ones it puts there, and the server picks for each block.

- `states` takes ranges of state IDs. `states_of` gives a block's, whichever way it's turned. With `except: true` it's every state but those.
- Blocks the set leaves out stay and aren't conflicts. All edits in a world together change at most 65,536 blocks a tick, and every eight blocks an edit leaves as they were count as one of those, as of its `rate`. A box of 100 by 100 by 100 blocks takes at least 16 ticks if all of it changes, and 2 if none does.
- `mix` takes states with how much each weighs. The same mix and seed give a place the same block each time, so an area can be done in parts, or again.
- What `states` and `mix` give is good only in the `Edit` they were called on, for blocks, lines and boxes added after it. An edit has at most 64 of each.
- A box has at most 268,435,456 blocks in one row, and `fill_box` splits a larger one.
- Undoing a mix takes about 24 bytes a block, so one of more than 2.8 million blocks reaches the 64 MiB. Queue it with `stream: true` and read its rows as it runs, as shown below, or with `undo: false`.

`/weather_walls` turns the stone in an area into a mix that looks old, and leaves everything else:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

It requests `commands`, `permissions` and `world_write`.

### Keep an edit's undo through a crash

Rows read once an edit has ended are lost if the server stops or crashes before that, while the blocks it had changed stay. Queue the edit with `stream: true`, from API 1.31, and `read_edit` gives the rows as it runs. Read them each tick and keep each page with `save_rows` in the same call. Blocks change before `@every` and `tick_start` run, and the rescue journal saves a tick's blocks and records together, so a killed server comes back with both or neither. A stop saves both too.

- Streamed rows come in the order the blocks changed. Undo with the last page first, each page turned by `last_first` and queued once the edit before it is done.
- Reading on from `next` tells the server that you have the rows before it, which it then forgets. That frees their part of the 64 MiB, so an edit's undo can be of any size. The rows it was queued with still count until they're done. A read from before those it still has gives no rows, and `next` is then the first it has.
- Rows a plugin hasn't kept are lost at a crash. So are those of the last tick if its call in it failed, or was skipped or stopped because [its time ran out](capabilities-and-budgets.md). Before a stop, `"server_stopping"` can read and keep the last ones.
- If the plugin falls behind and the 64 MiB are full, the edit waits for it to read on, and stops after 1,200 ticks without any room. It stops at once if the plugin has no streamed rows left to read, and once the plugin is turned off. While a plugin's streamed edit or copy goes on in a world, those it queued there later wait once they leave less than 32 MiB, so it can read them one after another.
- Reading and keeping a page takes your plugin's time, 10 ms a tick unless the server's owner gives it more. A plugin that goes over it five times in a minute is turned off, and its streamed edits stop where they are. Blocks that differ from the ones beside them each take a row of their own, so keep such an edit at a `rate` of 8,192 or less.
- A streamed edit waits while the server is paused with nobody on it, since no plugin runs then.
- The order of the two saves holds with the rescue journal, which is on by default. With `rescue-journal=false`, a crash can leave blocks without their rows.
- All of a world's records are one file, written again whenever one changes. For more than a few MiB of rows, write each page to a [file](async-io.md) too, one at a time, and use `forget_rows` once `@io` says it's written, never before.

An edit's number is only good until the server stops. Keep it in a `@session` record, and what's needed to undo it in saved ones.

`/pave` lays a floor and keeps what was there, and `/unpave` puts it back, after a crash in the middle of `/pave` too:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

It requests `commands`, `permissions`, `persistence` and `world_write`.

## Chunks

| Call | Does | Fails with |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | A whole section's states and biomes, as a `ChunkSection`. | `bad_argument` for a chunk coordinate outside -134217728 to 134217727, or a section above or below the world. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Replaces a whole section, relights it and sends it to clients. Needs `world_write`. | `bad_argument` for a chunk coordinate outside -134217728 to 134217727, a section above or below the world, or a block state or biome number that doesn't exist. `bad_layout` if `states` or `biomes` has the wrong length or `reserved` isn't 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | The chunk at chunk coordinates, for its NBT, its [records](data-and-config.md#owners-and-lifetimes) and its tasks. | `bad_argument` for a chunk coordinate outside -134217728 to 134217727. `out_of_region`, `not_found`. `budget_exceeded` when the server is out of chunk handles. |
| `chunk_nbt_read(chunk)` | The chunk's NBT as Anvil saves it, in a scratch buffer for `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` for a chunk handle that's no longer good. `budget_exceeded` with too many scratch buffers. |
| `chunk_structure_starts(chunk)` | Indexed structures that start in this chunk. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` above 65536 bytes. |

Import `ChunkStarts` from `calcite.structure_starts`. Pass the handle from `chunk_at` or the current `"chunk_load"` event to `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. The snapshot gives the chunk coordinates `chunk_x` and `chunk_z` and lists `starts` in saved order. Each start has a `structure` ID, a `references` count, inclusive `bounds` and a `pieces` field of type `List<StartPiece>`. Each piece has a `kind`, empty if absent, and inclusive `bounds` as a `BlockBox`. The call skips starts without boxes and never loads chunks or follows references. Pieces can reach into other chunks. The index alone cannot tell you which blocks were placed.

When you write a `ChunkSection`, each block takes its own value from `states`. The 64 entries in `biomes` sample each 4×4×4 cell at its lowest X, Y and Z. `/fillbiome` can change a single block and leave several biomes in one cell. A section write or queued biome edit fills the whole cell only if its sample changes. Each block in an unchanged or protected cell keeps its biome. A queued edit's undo row saves only the old sample and can't restore the mix.

Block entity and chunk data calls require an ordinary region call and a full chunk in that region. Writes take effect only after a successful call; reads see committed data. A handle returned by `chunk_at` can be kept across calls; a handle supplied by a chunk event is valid only during its callback. Each read checks that the chunk is still fully loaded in the caller's region. Read the uncompressed Anvil NBT with `scratch_read` and release it with `scratch_free`.

`calcite.chunk_view.ChunkView` keeps a copy of a loaded chunk in a region or `whole_world` call. Use `ChunkView.section(ctx, world, cx, sy, cz)` for one section at `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` reads all sections in turn. Neither loads terrain. A failed read stops the capture.

`state(x, y, z)` and `biome(x, y, z)` take local X and Z from 0 to 15 and a world Y. They return `none` outside the copy. `section_non_air(sy)` counts blocks other than air in that section. `contains_state` and `contains_biome` search the copy. These reads never consult the world again.

For column heights, pass `some(HEIGHTMAP_WORLD_SURFACE)` as the last argument to `capture`. This adds 256 reads. `top_y(x, z)` gives the Y one above the highest matching block, or `none` without a map or outside the chunk.

## More about blocks, chunks and worlds

Since API 1.193. Each call's reference has what it takes, what it gives and what it fails with.

| Call | Does |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Every block with its states and their properties, to read once: with it a plugin can work with state numbers itself. |
| [`block_facts()`](api/id.md#block_facts) | What every block state is like, wherever it is, to read once. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | The biome, the light, the redstone signals and the climate of a block, and whether a state could stay there. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | The outline of a block state, as a player who looks at it sees it. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | What a block would drop if it were broken, without breaking it. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Does something to a block as the game does it, when the step that made the call ends, in turn with the blocks the call sets. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Does what setting a block that's already there would do, without setting it: tells its neighbors, the clients or both. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | What a feature, as a tree, would set at a place, without setting it. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | What a structure made at a place would set in one chunk, without setting it. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | What a loot table gives, rolled from a random of the plugin's, without putting it anywhere. |
| [`template_read(name)`](api/world.md#template_read) | Reads a structure template as its file has it: one of the data packs or of the world's `generated` folder. |
| [`template_look(world, template)`](api/world.md#template_look) | What a structure template would set at a place, without setting it. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | A piece of an older world, such as a block state or an entity, as this version saves it. |
| [`map_look(map, part)`](api/world.md#map_look) | Reads one part of a map. |
| [`map_change(act)`](api/world.md#map_change) | Makes a map or changes one, at once. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Reads one part of what a chunk is like as it stands, without loading it. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | The blocks, the biomes or the light of a whole loaded chunk in one call. |
| [`world_look(world, part)`](api/world.md#world_look) | Reads one part of a loaded world, with what this call and those before it did to it counted in. |
| [`world_change(world, act)`](api/world.md#world_change) | Changes something about a loaded world at the tick barrier after a successful call. |

## Mirror and rotate a selection

`blocks_transform(box, states, mirror, rotation)` takes the bytes `blocks_read` gave for a box, mirrors them, then turns them, and gives back bytes for `blocks_write`. Stairs, doors and the like turn with the box, as vanilla's structures do. It changes no blocks. Block entities and entities aren't in the bytes, so a chest comes out empty.

- `mirror` is `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` or `BLOCK_MIRROR_FRONT_BACK`, and `rotation` is `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` or `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` turns the box upside down, and `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` and `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` mirror it sideways too. Slabs, stairs, trapdoors, doors and tall plants, dripstone, bells, lanterns, crafters, jigsaws, buttons, levers and grindstones, and what faces up or down turn over with it, and so do the up and down sides of mushroom blocks, chorus plants and things like glow lichen. A block with no such state, such as a rail, a vine, a torch or a hopper, keeps its own, and one that can't stay where it ends up breaks as usual if you write it with block updates. The three are from API 1.34. An older server returns `bad_argument` for them.
- Only the size of `box` counts, at most 4,096 blocks. A quarter turn swaps its X and Z sizes, so the box you write must have them swapped too.
- It fails with `bad_argument` for a box, a number of bytes, a state, a mirror or a rotation that isn't right, and with `wrong_phase` outside a region.

`/turned` copies the 5 by 5 by 5 blocks around the player to a spot 8 blocks east, turned a quarter:

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Sounds and particles

| Call | Does | Fails with |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Plays a sound event to the players in vanilla's range of it. Volume and pitch are 1 for normal. | `bad_argument` for a volume or pitch that's negative or not finite, or a position outside the world. `bad_handle` for something that isn't a sound event. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Shows particles to the players within 32 blocks. | `bad_argument` for a negative count or speed, or a position outside the world. `bad_handle` for something that isn't a particle type. `out_of_region`. `unsupported` for a particle that needs options. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Shows a particle with its options to the players within 32 blocks, or to one `player`. With `PARTICLE_FLAG_FORCE` in `flags`, it shows up to 512 blocks away and to players who have particles turned down, as `/particle` with `force` does. Without it, a client shows none that are over 32 blocks away. | `bad_argument` for a type or options that vanilla doesn't read, an item that can't be sent, a particle over 1 MiB, an unknown flag, a negative count or speed, a position outside the world, or a `world` that isn't the `player`'s. `bad_layout` for broken NBT. `out_of_region`, also for a `player` in another region or world. `stale_handle` for a `player` who left or died. `unsupported` for a particle type that a plugin registered. |

`player_play_sound(player, sound, at, volume, pitch)` and `player_particles(player, particle, at, spread, count, speed)` send to one player, however far away the point is, and fail the same way. The position is in the player's world.

The particles that take options are `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` and the four `geyser` ones. Only `particle_show` can show them. `particle` is an NBT compound of the `type` and its options, named as in `/particle`, and `calcite.kit.Particle` makes it:

| Method | Particle |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Dust of the color `0xRRGGBB`, at a scale from 0.01 to 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Dust that fades from one color to another. |
| `Particle.block(state, name: "minecraft:block")` | Bits of a block, its state written as `block_state_name` gives it. `name` picks another of the particles made of a block. |
| `Particle.item(stack)` | Bits of an item, as `item_make` gives it. |
| `Particle.of(name)` | Any type. `set(option, value)` gives it an option. |

This shows orange dust around the player, to everyone near:

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` is from API 1.18. An older server still loads the plugin, native or WASM, but the call returns `unsupported` there and shows nothing. `unsupported` is also what a plugin's own particle type gives, so check first that `ctx.abi_version()` is at least `0x10012`, which is 1.18.

Reference: [world](api/world.md), [block](api/block.md).
