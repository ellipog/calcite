---
title: Calling the host
description: The calls every plugin uses: logging, the call's input and output, game time, randomness, namespaced IDs and text.
---

# Calling the host

Each context has only the calls its scope accepts. The tables say which scopes a call leaves out, and where it fails in a scope it's in. Each is a method on the context, named as the function is: `ctx.server_tick()`, `ctx.id_resolve(...)`.

## Example

Once a minute, the global instance logs the game time and the number of players online, then picks one at random from the plugin's own random stream.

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

`random_u64` reads a stream the host seeds deterministically, so `--replay` picks the same player. Use it, not the system's randomness, for anything that changes the game.

## Core

| Call | Returns | Fails with |
| --- | --- | --- |
| `abi_version` | The host's ABI version, `major << 16 \| minor`. | |
| `has_feature` | Whether the host offers a feature, such as `FEATURE_ASYNC_IO`. | |
| `has_capability` | Whether the plugin was granted a capability, such as `CAP_FILES`. | |
| `plugin_limits` | How much memory the plugin may have and how much of the stack a call may use, both in bytes. The stack is 0 for a native plugin. | |
| `late_mark` | Has the server mark a number in the plugin's memory once a call has used up its time, so the plugin can end the call itself. For WebAssembly plugins made for Paper with `hold_tick`. | `unsupported` for any other plugin. |
| `last_error` | Why the last failed call in this handler failed, in words, or an empty string. | |
| `log` | Writes a line to the server log under the plugin's ID, at a `LOG_LEVEL_*`. | `budget_exceeded` past 128 lines or 64 KiB in one handler. |
| `console_send` | Writes a message to the console as it is, colors included, without the plugin's ID. The log file has its text. To answer a command, use `command_reply`. | As `log`, and `bad_argument` if it isn't a text component. |
| `plugin_id` | The plugin's ID from `plugin.toml`. | |
| `invocation_input` | The bytes the host passed to this call. The attributes read it for you. | |
| `invocation_output` | Sets this call's result, such as a provider operation's answer. The attributes set it for you. | |
| `scratch_read` | Part of the plugin's one scratch buffer, the target table the SDK publishes at load. It's read-only and kept until the plugin unloads. The SDK reads it. | `bad_handle` for any other buffer. |
| `scratch_free` | Frees a scratch buffer before the handler ends. | |
| `take_result` | A result that was longer than the buffer the call was given. The SDK calls it and grows the buffer. | `not_found` when nothing is kept. |

## Time and randomness

| Call | Returns | Fails with |
| --- | --- | --- |
| `server_tick` | Ticks since the world was created, vanilla's game time. | `unsupported` on worldgen workers. |
| `server_now_millis` | Milliseconds since the Unix epoch, read once at the start of the tick and recorded, so every caller in the tick sees the same time. Not in worldgen. | |
| `server_time_zone` | The name of the time zone the server's machine is in, as the tz database has it, such as `Europe/Oslo`. `UTC` where the machine doesn't say. | |
| `server_players` | A `PlayerInfo` for each online player as of the start of the tick, in a fixed order. Not in worldgen. | `wrong_phase` where the host has no player directory, such as during the load. |
| `server_broadcast` | Queues a system message for online players, optionally restricted by permission. The console gets a copy by default. Available in the region, global and server scopes. | `bad_argument` if the bytes aren't a text component, the message is over 1 MiB, or the permission isn't a valid node. `budget_exceeded` when the call runs out of effect bytes. `denied` during `plugin_broadcast`, including in services called by its handlers. |
| `server_protocol` | The protocol version the server speaks. | |
| `server_game_version` | The Minecraft version, such as `26.4.1`. | |
| `server_build` | Read the server’s release channel, versions and optional stamps. | |
| `server_plugins` | The enabled plugins in load order, one `id version` per line. The version omits build metadata. Outside worldgen. Needs `messaging`. | `budget_exceeded` over 1 MiB. |
| `server_data_version` | The number the game gives the format of its saved data, which goes up with each version: 5141 for 26.4.1. | |
| `server_data_packs` | The data packs the server has found and which of them are on, as NBT. With `refresh` it looks for them again first, which only the server scope can do. | `wrong_scope` for `refresh` in another scope, `wrong_phase` while the server isn't ready for it. |
| `plugin_description` | Read the declared API version, display name and dependencies with `messaging`. | An invalid ID gives `bad_argument`. A missing or disabled plugin gives `not_found`. |
| `random_u64` | 64 bits from the plugin's own stream in this region, the global instance or this chunk stage. Not in the net scope. | |
| `random_bytes` | `len` bytes from the same stream. Not in the net scope. | `bad_argument` above 65,536 bytes. |

`PluginList` in `calcite.plugins` reads one snapshot. `entries` keeps the order, `enabled` tests an exact ID and `version` gives `none` for an absent plugin. In `on_load` the plugin's own ID from `plugin_id` has no version yet, or the old one during a reload. A failed replacement leaves the old version in place. Read again after `plugin_enabled` or `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` orders compatible plugins when present. A listed plugin needn't export a service. Inspect the versions with `plugin_services`. Call `service_lookup` for a handle when you need to use a service.

`PluginDescription.lookup` returns a snapshot. `reloadable` is the manifest setting. A dependency may be absent, present with an incompatible version or matched. A match gives no service handle. Look up the description again after a plugin changes. In `on_load` a plugin still sees its old description, or none on its first load. Later versions can add dependency states, which come as `DependencyState.Other`.

`ServerBuild.read` needs no grant. `commit_time` and `base_time` give the dates of the build’s commit and the latest commit from main it includes. `pins_match` checks the declared API major and any Minecraft version pin. Check permissions and support for individual calls separately. `channel` is `release`, `nightly`, `maintenance`, `custom` or `dev`, and later versions can add more. A build from source is `dev` and has no tag, commit or dates.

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

The description can include up to 128 dependencies and 512 version comparisons. The server checks up to 64 KiB of text and returns up to 64 KiB of data. Going over a limit gives `budget_exceeded` and leaves `server_plugins` available.

## IDs and text

Registries are named by `REGISTRY_*` constants, or by their own names, such as `minecraft:enchantment`, for the calls that reach every registry the server has. A handle from `id_resolve` stays valid for the server run; resolve names at load and keep the handles.

| Call | Returns | Fails with |
| --- | --- | --- |
| `id_resolve` | A handle for a namespaced ID, such as `minecraft:stone`, in a registry. | `not_found` |
| `id_name` | The namespaced ID of a handle. | `bad_handle` |
| `id_in_tag` | Whether an entry is in a tag, as data packs define it now. A [`"feature"` callback](worldgen.md#feature-types) checks only blocks against the placement site’s registry snapshot. A missing tag returns `0` there. | `bad_handle` for an invalid entry and `wrong_phase` while loading. `unsupported` for non-block entries in a feature callback. Outside that callback, `unsupported` for `loot_table` and `dimension`, `bad_argument` for an invalid tag ID and `not_found` for an unknown tag. |
| `entity_type_flags` | Whether entities of a type can be summoned, stand fire, spawn far from players and can be in a peaceful world. | `not_found` |
| `registry_names` | The IDs in any registry, or those of its tags. | `not_found` |
| `registry_read` | What a data pack's file says of an entry, such as an enchantment, as NBT. It has data packs' own entries and Minecraft's. | `not_found`. `unsupported` for what the game defines in code, such as items. |
| `tag_entries` | The IDs in a tag of any registry, as data packs define it now. | `not_found` |
| `block_state_resolve` | The runtime ID of a block state written as commands write one, such as `minecraft:oak_stairs[facing=east]`. Properties left out take their defaults. | `not_found` for a block there isn't. `bad_argument` for text that doesn't read. `wrong_phase` at load for a custom block whose states aren't given yet. |
| `block_state_name` | A block state written out with every property, such as `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` past the last state. |
| `text_parse` | A text component, as NBT, from markup such as `<green>Hi <bold>{name}`. `kit.Text.parse` wraps it. | `unsupported` on worldgen workers. |
| `text_plain` | A component's plain text, with translations in English as the server logs them. A key vanilla doesn't have gives the component's fallback, or the key itself. While plugins load at startup, vanilla's texts aren't read yet, so a translation always gives its fallback or key. | `bad_argument` if the bytes aren't a text component. `unsupported` on worldgen workers. |

## Vectors and boxes

Use `calcite.geometry` on `Vec3`, `Location` and `Aabb` values without calling the server. `rotate` takes radians. `direction` reads yaw and pitch in degrees. `location_distance` returns `none` for different worlds.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` includes the lower faces and excludes the upper ones. `ray_trace` returns the first face within reach, the exit face when starting inside, or `none` for a miss or a zero direction. It tests only the given box. Blocks in the way do not stop the ray. `player_location` is at the player's feet, so raise `y` to the eyes before you aim, by 1.62 blocks for a standing player.

`block_path(start, end, limit)` returns a cursor over whole blocks. Both endpoint blocks count. An invalid coordinate or a path longer than `limit` blocks gives `none`. Loop over it with `for`, or call `next()` for each position. `remaining()` gives the count left. When the line crosses several faces at once, it steps through Z, then Y, then X. A point on a face belongs to the block on its higher side, so a path that ends where `live_clip` hit an east, south or upper face leaves out the block it hit. The cursor reads no blocks and loads no chunks.

## The whole world

A plugin's calls run in one region, or in the global scope with none, and reach the rest of the server through [messages](tasks-and-messages.md#messages). Code written for a server with one thread, such as a converted Bukkit plugin, needs any player, block or entity from any call. It asks for `whole_world` in `plugin.toml`:

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Its events, commands, tasks, messages, async results, dialogs, callbacks and RPC methods then run in the server scope and take a `ServerCtx`, which has the calls of both `RegionCtx` and `GlobalCtx`. Where the reference says "in this region", any region and world will do. Loading, unloading, providers and services keep their usual scopes. The calls run on the server's thread while no region ticks, and the regions still tick in parallel between them.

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

A call sees its own changes at once: players and entities where it moved them, blocks it set, entities it spawned or removed, and the items, game modes, abilities, food and experience it set. Damage, healing, effects and block entity data show in later calls, and so do heightmaps, except in a `whole_world` call, where height queries count the blocks set before them. The host makes the changes once the call returns, if it succeeded, and moves players at the end of the tick, loading the chunks they arrive in.

| Call | Returns | Fails with |
| --- | --- | --- |
| `server_worlds` | A `WorldInfo` for each loaded world: its handle, lowest Y and height. Also in the region and global scopes. | `wrong_phase` during the load. |
| `chunk_loaded` | Whether a chunk is loaded, in any world. Also in the region and global scopes. [`terrain_request`](worlds-and-blocks.md) asks for one that isn't, which comes a few ticks later. | `bad_argument` for a chunk coordinate outside -134217728 to 134217727. `stale_handle` for a world that isn't loaded. |
| `chunk_entities_loaded` | Whether the chunk is fully loaded and its entities are ready. A paused chunk can be ready. An empty chunk can be ready too. This check never loads the chunk or starts a read. It works in any world, also in the region and global scopes. It stays false for a chunk whose saved entities can't be read. A chunk's entities can also go and be read again while it stays loaded, so check and search in the same call. | `bad_argument` for a chunk coordinate outside -134217728 to 134217727. `stale_handle` for a world that isn't loaded. |
| `entity_world` | The world an entity is in. Also in the region scope. | `stale_handle` |
| `entity_by_uuid` | A loaded entity, or an online player's, by its UUID. Only in the server scope. | `not_found` |
| `player_has_played` | Whether a player has been on the server before. Also in the net scope. | |
| `players_known` | Everybody with saved data on the server, with when they were last saved. It reads the names of the files, so not every tick. Only in the server scope. | |
| `chunk_load` | Loads a chunk before it returns, making it if nothing has. The server waits for it, off the plugin's budgets. 0 where it can't wait, as in the middle of an entity's tick, or once this tick has waited 15 seconds for plugins' [files](data-and-config.md) and chunks. The chunk may be there in a later tick. Needs `world_write`. Only in the server scope. | `stale_handle` for a world that isn't loaded. `bad_argument` past the world's edge. `unsupported` in a native plugin, for a chunk that isn't loaded. |
| `chunks_load` | Loads up to 4096 chunks as `chunk_load` loads one, and makes the new ones side by side. Returns how many of them are loaded then. | As `chunk_load`, but always `unsupported` in a native plugin. `budget_exceeded` for more. |
| `world_uuid` | A world's own UUID, the same after a restart. Bukkit's `uid.dat` in the world's folder gives it where there is one. Also in the region and global scopes. | `wrong_phase` during the load. `stale_handle` |
| `player_op_level` | An operator's level by UUID, online or not, and 0 for anyone else. Also in the region, global and net scopes. | `wrong_phase` during the load. |
| `player_sound`, `world_sound` | Play a sound named as `/playsound` names it, under a `SOUND_CATEGORY_*` slider. Also in the region scope. | `bad_argument` for a name that isn't an ID or an unknown slider. |
| `player_sound_with`, `world_sound_with` | Append `SoundOptions` to the corresponding sound call. Available in `RegionCtx`, `ServerCtx` and `LiveCtx`. | `bad_argument` for invalid flags, range or unused fields. |
| `permission_check_default` | `permission_check`, with the caller's default for a node no plugin registered. Also in the region, global and net scopes. | `bad_handle` for a handle that isn't a player's. `stale_handle` for a player the server doesn't know. `bad_argument` for a default above 6. `denied` inside a permissions provider's own check. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` and `level-name`. Also in the region, global and net scopes. | `wrong_phase` during the load. |
| `network_servers` | The servers of the [network](../guide/network.md) this one is in, itself among them, as an NBT list. The SDK's `servers(ctx)` reads it. Empty for a server that isn't in one. Also in the region and global scopes. | `wrong_phase` during the load. |

## Positional sounds

In `RegionCtx` or `ServerCtx`, use `calcite.sounds.SoundEvent`. `play_to` uses `at` in the player’s world and sends the preview to that player without a server distance check. `play_at` sends the bell to players strictly within 24 blocks in `world`. The range decides who is sent the sound. The client then fades it out over `16 × max(1, volume)` blocks, unless the pack sets another `attenuation_distance`, so the bell has a volume of 1.5 to be heard that far away.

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

The default radius for `SoundEvent.Named` and inline sounds without a fixed range is `16 × max(1, volume)` blocks. A sound your plugin registered with a range uses that range. `SoundEvent.Inline` can fix the radius even for a built-in sound. Volume and pitch default to 1. An explicit `i64` seed, including zero, lets the client repeat a variant without drawing from the world’s random stream. Omit it for one server draw per sound.

For the raw calls, combine bits of `SoundFlag` in `SoundOptions.flags` (`u32`). Set `1` for an explicit `seed`, `2` for an inline sound and `4` for a fixed `range` in blocks (finite, nonnegative `f32`). Bit `4` requires `2`. Leave unused fields and bits at zero.

Signatures, scopes and layouts are in the reference: [Core](api/core.md), [Server, time and randomness](api/server.md), [Namespaced IDs](api/id.md) and [Text](api/text.md).
