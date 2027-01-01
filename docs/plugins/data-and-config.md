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

## Persistent data by key

Use `calcite.persistent_data` when the keys vary at runtime. `PersistentData.new()` starts empty. `load(ctx, per)` and `save(ctx, per)` use one saved record per plugin and owner, separate from `@save`. Pass a `Per` from `calcite.kit`. The `persistence` capability and the 1 MiB record limit apply. In the global instance, `load_player` and `save_player` use a UUID and work offline too.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Use paths like `craft/rank` with lowercase ASCII letters, digits, `_`, `-`, `.` or `/`. On items, `write_item` replaces the valid paths in your plugin’s namespace in `custom_data`. Other keys survive. Keys your plugin put on the item after `from_item`, with `put_data` too, are removed. Build the [edited item](inventories.md) before writing it to a slot. Clients can see this data. Keep authoritative values on the server.

`set` and `get<T>` use `Nbt`, including lists and nested containers. Use `set_string` and `get_string` for strings, `set_tag` and `tag` for arrays and other raw tags. `keys()` returns a snapshot. `has` checks presence and `has_type` checks the stored `DataKind`. A missing path gives `none` or the fallback passed to `get_or`. A wrong type, even a different integer width, gives `bad_layout`. Inside an `@nbt` record a smaller integer is widened, as everywhere else.

`copy_to(mut target, false)` keeps existing values. Pass `true` to overwrite matches. `bytes()` encodes one unnamed NBT compound with relative paths. `read_bytes(bytes)` replaces the contents and `read_bytes(bytes, false)` merges, keeping incoming values on conflicts. The limit is 64 nested containers and 2 MiB both encoded and accounted. A failed import leaves the contents unchanged.

### Data on a custom block entity

Use `BlockIdentity` with a type your plugin registered. Call `initialize` with a fresh positive serial on placement. In a later region callback, `load_data(ctx, serial)` checks the type, world, position and serial. It returns an empty `PersistentData` if the placement has no record yet.

`save_data` needs `world_write` and replaces the whole record once the call has succeeded. Until then `load_data` gives the old one, so load once, change the record and save it. The last save in a call wins. Use `remove` or `clear` to take keys out. The entire block entity must fit in 1 MiB, or the save fails with `budget_exceeded`. A block that takes this one's place starts with an empty record. One that can't be read fails with `bad_layout`, and saving an empty `PersistentData` resets it.

Sync is on by default. Register the type with `sync:0b` to keep the record out of ordinary client updates. Commands and backups can copy the data. Keep secrets and ownership checks separate.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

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

## Config sections

Use `calcite.configuration` for nested settings or keys known only at runtime. Paths follow TOML quoting rules. `quote` makes any name one part of a path, even one with a dot or a quote in it. Only a missing setting gets the fallback of 3. A bad path, wrong type or value outside the range fails.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` lists the names in a section, and `paths()` the path of every key at every depth. `set_defaults` and `add_default` supply fallback values. `is_set` ignores them and `has` includes them. `section` returns a separate snapshot. `set` and `remove` edit a snapshot in memory. `encode()` produces checked TOML without comments or fallback values. During load, `write_defaults` adds the section's values, fallback values included, to `config.toml` where the file lacks them.

Keep a `SectionPath` across reloads and pass the latest settings to `read` or `defaults`. Start at `SectionPath.root()` or parse a TOML path. `child` adds one literal key, so `north.east` names a single group here. Use `parent` to go up one level or `relative_to` to get the path below an ancestor. `install` puts a table with a copy of the explicit values at the path and replaces any local value there, even one that is not a table. It keeps the destination's defaults and leaves the file untouched.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

A `SectionPath` also works on your settings directly. `section(settings, path)` finds a section below it, or gives `none`. `create` makes one with a copy of another section's values, or an empty one from `Section.new()`. `set` and `remove` change a setting in it, and `at` gives the setting's whole path for the other methods of `settings`, such as `get_int`, `set_typed` or `add_default`. The parent and every other path see a change at once. Each of these fails if the path no longer leads to a section. After `create` replaces one, older paths lead to the new one.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

For paths with another separator, such as `groups/north.east` from a command, `SectionPath.split(text, '/')` takes each name as it's written. `join('/')` puts them back together, and fails for a name with a `/` in it.

`get_bools` reads an array of booleans and `get_numbers` an array of integers or floats. A single value of the wrong type fails the read. Use `fill_defaults` to fill gaps in the current defaults, including inside tables. It keeps existing arrays whole. To layer defaults, call `set_defaults` with the ones that should win, then `fill_defaults` with the next. `get_defaults()` returns a separate copy of the defaults, even where a setting hides one.

One bad value needn't cost you the rest. Set the defaults, then call `drop_mistyped()`. It removes each setting of another type than its default, so that the default applies, and returns a message about each. An integer is fine where the default is a float, and an array has to hold the same type as the default array. `set_vector` and `set_location` write floats, so give their defaults a decimal point, as in `y = 64.0`. [Typed settings](#typed-settings) aren't checked. Settings without a default stay, and the file isn't changed. A value can have the right type and still fail, such as a number out of range. `remove` it and read again to get the default.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

For a mixed array, `array(path)` selects the file’s whole array, even if empty. A missing key or a value of another type selects a default array if present, otherwise `none`. `array_or(path, fallback)` uses the supplied list instead of configured defaults. Omitting the fallback gives `[]`. `is_array(path)` checks the file value first and consults defaults only for a missing key. Invalid paths and paths through scalars still fail.

The following example keeps wave sizes from 1 to 64. With `waves.sizes = [4, "8", false, 0, 4]` it returns `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

The methods on `ConfigArray` skip incompatible entries, keep order and duplicates and never retry defaults. `strings()` takes strings, numbers and booleans. `bools()` accepts booleans and the exact strings `"true"` and `"false"`. `sections()` takes only tables.

`i8s()`, `i16s()`, `i32s()` and `i64s()` range-check decimal text, including digits in Unicode’s Basic Multilingual Plane (BMP). Narrowing an integer keeps the low bits. For `i8s()`, 128 becomes −128 and `"128"` is skipped. Floats truncate toward zero and clamp to the integer range. NaN gives zero. For 8 and 16 bits, convert floats to `i32` first and keep the low bits. `f32s()` and `f64s()` accept numeric text, NaN and infinities. Check finiteness if required.

`utf16_units()` takes strings of exactly one UTF-16 unit and the low 16 bits of numbers converted to `i32`. Results are `u16` values. Edit the detached `items` list and write it back to the snapshot with `settings.set(path, Toml.Array(values.items))`.

Use `get_rgb` for a 24-bit integer color. For a table with `x`, `y` and `z`, `get_block_pos` requires signed 32-bit integers and `get_vector` accepts finite numbers. `get_location` also requires a `world` name. Angles `yaw` and `pitch` are in degrees and default to zero. Defaults can supply individual fields. A missing setting gives `none`. An incomplete or mistyped setting is an error.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Save the full dimension ID in `world`. Lookup matches the name exactly. For the Overworld use `minecraft:overworld`. The short name `overworld` will not resolve. Use `NamedLocation.capture(ctx, at)` to record it and `resolve(ctx)` to find the loaded world when you need the location. The lookup never loads a world. The same snapshot supports `set_rgb`, `set_block_pos`, `set_vector` and `set_location`. Each replaces the whole setting in memory.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` reads a color with its opacity first, so `0x80ff0000` is a half-transparent red. `get_uuid` reads a UUID with or without hyphens. `get_timestamp` reads a date and time with an offset, such as `2027-01-05T18:00:00Z`, and gives milliseconds since 1970, as `now_millis` in `calcite.kit` does. Without an offset it's an error. `set_argb`, `set_uuid` and `set_timestamp` write them.

Once the item registries are available, `settings.get_item(ctx, "reward")` reads a complete stack from one SNBT string. `settings.set_item(ctx, "reward", item)` checks that the stack survives a round trip before changing the snapshot. Both use the host's item checks and limit SNBT text to 2 MiB. Neither changes an inventory.

A missing item gives `none`. Errors are `String` values naming the path and the parsing or validation problem. The limit of 64 nested containers counts the whole stack, including its root and components.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` reads a text component from one SNBT string, written as for `/tellraw`. `set_text` stores a component in full, with its click and hover events. In both, the host checks that it's a component, and the limits are those of a stack. The result is NBT for calls such as `player_send`. Plain text needs quotes of its own, as `goodbye` shows. For [markup](calling-the-host.md#ids-and-text) such as `<gold>Hello`, read a string and pass it to `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` and `get_texts` read an array of such strings, and `set_items` and `set_texts` write one. One bad entry fails the whole call. The error names it, such as `starter[1]` for the second. `sections(path)` gives each table in an array of tables as a section, and `set_sections` writes them back without their defaults.

`copy_to(mut target, replace)` merges a section's values into another's, table by table. With `false` the target keeps what it has, and with `true` the copied values win. A typed setting is always kept or replaced whole. Defaults stay behind. To make them explicit, copy the section `get_defaults()` gives.

For a saved record or a message, `snapshot()` gives a `SectionSnapshot` of the values that were set. It fails if one wouldn't survive in TOML, such as February 30, and the record stays as it was. `section()` gives the values back to read and edit, without their defaults. Here each player's own choices go over the settings in the file.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Typed settings

When one setting can hold different things, store the type with it. `set_typed` writes a table with the name of its type, and `typed` reads a value only as that type. If the file has another type there, or nothing, you get the default if that has the right type, and otherwise `none`. `typed_or(path, fallback)` uses the fallback instead of the configured default. A value is always taken whole, so defaults don't fill in single fields. `write_defaults` still does, since it adds every key the file lacks. The right `type` with a bad field is an error.

| Type | `type` in the file | Fields |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` and `z`, and if needed `world`, `yaw` and `pitch` |
| `Direction` | `direction` | `yaw` and `pitch` |
| `Vec3` | `vector` | `x`, `y` and `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` makes a `SavedLocation`, `PlayerRef` or `SavedItem`, and `resolve(ctx)` finds the original again: a loaded world, a player the server has seen, or an item in the registries. If it isn't there, `resolve` fails. `Direction.toward(vector)` and `vector()` convert between vectors and directions. An empty `world` means there is none, so the location above resolves with a world of 0. Keep the line, since `write_defaults` fills in a missing `world` from the default. The example puts the location in the arena's world.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

For a type of your own, implement `Setting` with a name that starts with your plugin's ID. `@toml` from `std.toml` writes the conversion. `set_typed` reads the table back and fails if anything was lost.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Server ore settings

Request `commands` and `ore_settings` in `plugin.toml` (`api_version = "1.68"`) and ask the owner for the [explicit grant](../guide/configuration.md#anti-xray). Restrict the command to administrators. In a region, global or server command handler, use `try ctx.ore_setting("hide-ores", "true")`. Pass each key at most once per command.

`hide-ores` and `hide-ores-raycast` take `true` or `false`. `hide-ores-decoys` takes `false`, `veins`, `true` (also `veins`) or `full`. `hide-ores-extra-blocks` takes up to 64 registered block IDs separated by commas, such as `vault,trial_spawner`. An empty string clears the list. Keep the list within 4096 bytes including namespaces.

A successful call queues the change. If the handler succeeds without a failure reply, Calcite writes the changes together off the tick thread for the next start. Check the log for the old and new values or a write error.

Duplicate keys and a pending write return `conflict`. Expect `bad_argument` for an invalid key or value, `not_found` for an unknown block and `wrong_phase` outside a command, including suggestions. Recording, replay, shutdown and disabled writes return `denied`. The writer refuses settings controlled by the environment and ambiguous entries in the file.

## The data folder

A plugin that was a Java plugin has its files in `plugins/<Name>/`, and reads and writes them in the middle of its code. It can keep doing both. `data_folder` in `plugin.toml` names one folder in `plugins/`, and the calls below work in it and answer at once, `on_load` included:

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

A plugin written for Calcite does better with the records and config above, or with [`async_file`](async-io.md), which doesn't hold up the tick.

The name is 1 to 64 letters, digits, `_`, `-` and `.`, spelled as the folder is. A plugin isn't loaded if its folder is the folder of another plugin or of a plugin's sources, whatever the case of the letters. If two plugins name one folder, neither is loaded: remove one, or put `data_folder` under `deny` for one in `plugins/capabilities.toml`. With `require-trusted-plugins=true`, the operator has to grant the capability or trust the plugin. Calcite puts a file named `.calcite-owner` in the folder, with the plugin's ID, which the plugin can't see or change. The console says once which folder a plugin gets.

A plugin isn't loaded either if `plugins/<id>/` has another plugin's `.calcite-owner`, as it would take that plugin's files for its own config and data pack. Move or delete the folder. To keep the files for the new plugin, delete `.calcite-owner` instead.

`data_folder` can also be a list, such as `["Vault", "Shop"]`, for a plugin that was several Java plugins. Each name follows the same rules, and a path then starts with its folder's name: `Vault/config.yml`. `data_folder_rename` can move a file from one folder to another. A line in the log that starts with `[Vault] ` shows that name in place of the plugin's ID, and a command can have a folder's name before it: see [commands](commands-and-permissions.md).

| Call | Does |
| --- | --- |
| `data_folder_read(path)` | Reads a whole file, up to 16 MiB. |
| `data_folder_read_part(path, from, length)` | Reads up to 16 MiB of a file from a byte on, since 1.900. Fewer bytes, or none, at its end. For a file over 16 MiB. |
| `data_folder_write(path, data)` | Replaces or makes a file, up to 16 MiB. It's written beside the file and renamed over it, so a crash of the server leaves the old file or the new one. |
| `data_folder_append(path, data)` | Adds to the end of a file, or makes it. |
| `data_folder_stat(path)` | A `DataFolderStat`: file or folder, size, and when it was last changed. |
| `data_folder_list(path)` | The names in a folder, sorted, with a zero byte between them. |
| `data_folder_make(path)` | Makes a folder and those missing on the way. 1 if it made it, 0 if it was there. |
| `data_folder_remove(path)` | Removes a file or an empty folder. |
| `data_folder_rename(from, to)` | Moves a file or folder. A file replaces a file. |
| `data_folder_space(path)` | A `DataFolderSpace`: how big the disk is, how much of it is free, and how much the server can fill. |
| `data_folder_set_modified(path, modified)` | Sets when a file or folder was last changed, in milliseconds since 1970. |

They work in a region, the global instance and `NetCtx`. A path is relative to the folder, has `/` between names and is at most 512 bytes. An empty path is the folder itself, for `stat`, `list`, `make` and `space`. `write`, `append` and `rename` don't make the folder a file goes in. A failed call says why in `last_error`, such as `plugins/SetHome/homes.yml: not found`:

| Status | When |
| --- | --- |
| `not_found` | The file, or a folder on the way to it, isn't there. |
| `denied` | The path leaves the folder or passes through a link, the system refuses it, the file is read-only, or it's `plugin.toml` right in the folder. |
| `io_error` | Anything else: a full disk, a folder where a file is wanted, a folder that isn't empty, or a file over 16 MiB read whole. |
| `budget_exceeded` | The plugin has made 4,096 calls or moved 64 MiB in this tick, or this tick has waited 15 seconds for plugins' files and [chunks](calling-the-host.md), all plugins together. That's less where `crash-hang-seconds` or `max-tick-time` comes to under 25 seconds. In `on_load` and `on_unload`, and for a plugin with [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow) in every tick, it's 65,536 calls and 1 GiB. Loading and unloading have no time limit as the server starts and stops. |

Since 1.900, `world_folder_stat(path)` and `world_folder_list(path)` say the same of the server's world folder, for a plugin that looks there for worlds: `dimensions/minecraft/the_nether` is the Nether's folder. An open world has its `region`, `entities`, `poi` and `data` folders before anything is saved in them. They give names, sizes and times, never what's in a file, and outside `dimensions` only what's right in the world folder.

With the capability `world_files`, a plugin such as one that makes backups sees all of the world folder and can read it: `world_file_open(path)` gives a number, `world_file_read(file, from, length, wait)` parts of the file, and `world_file_close(file)` lets go of it. What it reads is a copy that the server makes, so a region file is whole however long the plugin takes and whatever is saved meanwhile ([D3000](../decisions/D3000.md)). Until the copy is there a read returns `pending`, or waits for it with `wait`, which holds the tick up. Each file is whole by itself. For a backup whose files are all from one moment, use `save-off` and `save-all flush` before, and `save-on` after. A plugin has at most 16 files open. The server's copies together take at most 1 GiB, but for one that's open alone, and always leave 1 GiB of the disk free. The world's secret for `seed-protection`, `worldgen_secret.dat`, isn't shown: whoever has it can work out where the ores are. Keep a copy of it yourself with your backups. A recording keeps how many bytes were read and their checksum, not what was in them, so a replay that comes to a read is no longer the same from there.

The server waits for the disk, as Paper does, so a slow disk makes a slow tick. That time isn't charged to the plugin: it doesn't count toward its [budgets](capabilities-and-budgets.md#what-a-budget-measures), and can't make a call fault.

What a call writes stays, even if the call then fails. While a [reload](reloading.md) loads a new version, or a hot restart's new process is on trial, changes are kept in memory, where the plugin's own calls see them, and are written once it takes over. A recording keeps what every call came to, file contents included but for those of a world, and a replay reads and writes nothing.

If the folder's name is the plugin's own ID, whatever the case, no data pack is read from `plugins/<id>/data/`.

Since 1.900, the same capability gives a plugin SQLite databases in its data folder, such as the `homes.db` it had on Paper, by the [database calls](api/database.md). They're for code that brings a database driver: a plugin written for Calcite does better with [`async_sql`](async-io.md). They follow the folder's rules for paths and its limits in bytes and time, but aren't counted among its calls. A statement still running when the tick's time is up ends with SQLite's `interrupted`, and one in `on_load` or `on_unload` as the server starts or stops has 10 minutes. A call with `later` holds the tick up for 5 ms at most, which all plugins share, and then goes on off it. SQLite writes the file itself, so what a new version changes while it loads or is on trial isn't kept in memory: it's in the file at once, also if that version doesn't take over. The old version's databases close when the new one does.

| Call | Does |
| --- | --- |
| `database_open(path, flags)` | Opens a file, or a database in memory where the path is empty. |
| `database_run(database, sql, later)` | Runs every statement in the text, without giving their rows. |
| `database_prepare(database, sql)` | Compiles a statement, and says which parameters and columns it has. |
| `database_step(statement, start, values, most, later)` | Runs a statement on and gives its next rows. |
| `database_result(call, wait)` | Gives the reply of a call that went on off the tick. |
| `database_columns(statement)` | Says which table and type each column has. |
| `database_reset(statement, drop)` | Has a statement start again, or drops it. |
| `database_set(database, setting, value)` | Sets how long it waits for a lock, or one of SQLite's limits, or stops what's under way. |
| `database_copy(database, name, path, restore)` | Copies a database to a file, or a file over it. |
| `database_close(database)` | Closes a database. |

Plugin data is separate from where the world's chunks are kept. A plugin can also store the chunks of worlds made with `world_create`: see [creating worlds](worlds-and-blocks.md#storage) and the [world storage provider contract](STORAGE.md).

Reference: [data](api/data.md), [config](api/config.md), [data folder](api/data_folder.md).
