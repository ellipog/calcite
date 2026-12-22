---
title: Data and config
description: Keeping records per player, entity, chunk, world or the plugin with @save and @session, and reading the plugin's config.toml with @config.
---

# Data and config

The host keeps a plugin's data for it: NBT records that belong to a player, an entity, a chunk, a world or the plugin's global instance. A record moves with its owner from region to region, and saved records are written beside the world with its saves. A native plugin keeps no state of its own between calls, except in a [live instance](live-instance.md), so anything it must remember goes here. Its settings go in `plugins/<id>/config.toml`, which the host reads and the plugin fills with its defaults.

## Example

Each player is greeted with how many times they've joined. The greeting comes from the config.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

The plugin requests `events` and `persistence` in `plugin.toml`, which are granted on request. On the first run the host writes `plugins/visits/config.toml` with the default:

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Owners and lifetimes

A record is found by its owner, its lifetime and its name. The owner is a `DataOwner` and a key:

| Owner | Key | Kept by |
| --- | --- | --- |
| `global` | 0 | The plugin. |
| `player` | A player handle | The player's UUID, so it's there again when they rejoin. |
| `entity` | An entity handle | The entity's UUID. |
| `chunk` | A chunk handle | The chunk's world and position. It moves with the chunk when regions split and merge. |
| `world` | A world handle | The world's name. |

An `entity` key is the handle of an entity in any world, or of one the same call has just spawned. A player's entity counts as the player, and a part of an ender dragon as the dragon. An entity's saved records are removed when it's gone for good: killed, despawned or discarded, whether or not the plugin is loaded at the time. If the world refuses an entity a call spawned, its saved records are removed after 30 seconds. They stay when it unloads with its chunk or changes dimension. A parrot that lands on a player's shoulder is discarded, so its records are removed. A chunk key is a handle from [`chunk_at`](worlds-and-blocks.md#chunks) or a chunk event.

The lifetime is a `Lifetime`:

| Lifetime | Lasts |
| --- | --- |
| `saved` | Until removed. Written beside the world with each autosave and at shutdown, and through the rescue journal, so a crash never leaves it out of step with the world. |
| `session` | In memory until its owner goes away (a player logs out, an entity is gone or unloads, or a chunk or world unloads) or the server stops. A hot restart carries it over. One for an entity or a chunk that isn't loaded at the time goes after 30 seconds if the entity or chunk still isn't. |

Saved records are in `plugins-data/<id>/` beside the world's folder, never inside it, so the world's own files stay as vanilla writes them.

## When writes are seen

A call's own reads see its writes at once. In a region, later calls in that region see them for the rest of the tick. Another region sees them before the barrier in two cases only: a player's session record, written in a call for that player, follows the player's handle, and a player's saved records follow them from one of their commands to the next. The barrier at the end of the tick applies each region's writes in ascending region order, after which every region and the global instance see them. The server runs the world as one region today. Writes from the global instance apply when its call returns. A call that fails drops its writes.

## Records with @save and @session

`@save(per: Owner.Player)` goes on a struct and makes it a saved record, one per owner. `@session` makes a session record. `per` is `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` or `Owner.World`. Every field needs a default, since a record that isn't there yet is read as a blank one.

The struct gets three methods. The owner parameter is left out for `Owner.Global`:

| Method | Does |
| --- | --- |
| `of(ctx, owner)` | The record, or a blank one where there's none. |
| `put(ctx, owner)` | Stores the record. |
| `clear(ctx, owner)` | Removes it. |

They're wrappers for the SDK's `load`, `save` and `forget`, which take any type that implements `Stored` and a `Per`, such as `load<RegionCtx, Tally>(ctx, Per.Player(player))`. A record's name is its type's name, so renaming the struct starts a new record.

When the fields change, raise `version`: `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. A record stored at an older version is passed to the `@migrate` function `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String` before it's read. A renamed field can keep reading its old name with `@was("old")`. A record stored at a newer version than the plugin's isn't read: `of` logs why and fails with `bad_layout`.

## Data calls

These work in a region and the global instance, and need `persistence`.

| Call | Does | Fails with |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | The record as an NBT compound, or empty bytes if there's none. | `bad_argument` for an unknown owner, or a `global` key other than 0. `bad_handle` for a key that isn't the owner's kind of handle. `stale_handle` for a player, entity, chunk or world the server doesn't know. |
| `data_write(owner, key, lifetime, name, nbt)` | Stores the record. | As `data_read`, and `bad_argument` for a name that's empty or over 256 bytes, a record over 1 MiB or an unknown lifetime. `bad_layout` if `nbt` isn't one NBT compound, if writing it out again would make a key or string over 65535 bytes or the record over 1 MiB, or if a saved one nests too deep to save. `io_error` if the owner's saved file is there but can't be read. |
| `data_remove(owner, key, lifetime, name)` | Removes the record. | As `data_read`, and `bad_argument` for an unknown lifetime. `io_error` as for `data_write`. From the global instance, `not_found` if there's no record. In a region, removing a missing record succeeds. |

`player_data_read(uuid, name)` and `player_data_write(uuid, name, nbt)` reach a player's saved records by UUID, even while they're offline, from the global instance only. They're the same records `Owner.Player` with `saved` gives, and fail as `data_read` and `data_write` do. An absent record reads as empty bytes. Writing for a player who has never joined does not create a profile or session. Session records need the player online.

## Config

`@config` goes on a struct whose fields are the plugin's settings, each with its default. A field's `///` comment is written above its key. Fields can be `bool`, integers, `f32`, `f64`, `String`, `List<String>` and `List<i64>`. A field marked `@derived` isn't in the file, and the struct's own `derive(mut self)` sets it after the rest are read.

At load, the struct calls `write_default_config`: the first time it writes the defaults to `plugins/<id>/config.toml`, and later it adds any key the file lacks, keeping the operator's values and comments. `Config.get(ctx)` returns the config as of this tick. Keys the file lacks are at their defaults. If the file has a value of the wrong type, `get` logs why and returns every default. A struct that implements `Configured` can be read with the SDK's `config<C, T>(ctx)` instead.

The host reads the file when the plugin loads, and again when a [live reload](reloading.md) loads its new version. It can stage a reload of the file alone, which takes effect at the barrier so every region and the global instance see the same config for a whole tick, but nothing in the server starts one yet: otherwise an edit to the file takes effect when the server restarts.

| Call | Does | Fails with |
| --- | --- | --- |
| `config_read()` | The text of `config.toml` as of this tick. Region or global instance. | |
| `config_write_default(toml)` | Writes `toml` as the config if there's no file yet, or adds the keys from it that the file lacks. The file is written when the load succeeds. `@config` calls it. Global instance, load phase only. | `bad_argument` if `toml` isn't TOML. `io_error` if the existing file can't be read. A file that can't be written is logged. `wrong_phase` after load. |

Plugin data is separate from where the world's chunks are kept. A plugin can also store the chunks of worlds made with `world_create`: see [creating worlds](worlds-and-blocks.md#storage) and the [world storage provider contract](STORAGE.md).

Reference: [data](api/data.md), [config](api/config.md).
