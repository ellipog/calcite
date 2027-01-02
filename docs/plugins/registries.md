---
title: Registries
description: Adding blocks, items, entity types, recipes and other registry entries as a plugin loads, and how clients see them.
---

# Registries

A plugin adds entries to the game's registries while it loads, before the world loads: blocks with their states, items, entity types and the rest. New entries go at the end of each registry. A custom entry's numeric ID comes after every vanilla entry in its registry, so no vanilla ID moves, and saves name entries by namespaced ID, so a world keeps its custom blocks and items when a plugin update numbers them differently. Once plugins have loaded, the registries are frozen, except that a [live reload](reloading.md) can add or update certain entries as described below if the operator set `plugin-reload-registry-policy=reconfigure`.

## Example

A lamp block that behaves as a redstone lamp, with a `lit` property, and the item that places it.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Attribute | Registers |
| --- | --- |
| `@block(id, template:)` | A block that behaves as `template` (default `minecraft:stone`). Each field is one of its properties: a `bool` has the values `false` and `true`, an integer the values of `@range(min, max)`, which fit in its type and don't count from an `i32` past 2,147,483,647, and a `String` those of `@values("a", "b")`, written in lowercase letters, digits and `_`. Each field's default is a literal, and the defaults are its default state. A block has at most 65,536 states. |
| `@item(id, base:)` | An item whose definition keys are its fields at their defaults: `max_stack` (`i32`), `components` (a `String` of SNBT for a compound, such as `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` and `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` and `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (a `List<String>` of literals), `storage`, `reloadable` and `retired` (`bool`). `base` can be the argument instead of a field. A field with another name or type, or a value the server refuses, such as a `max_stack` outside 1 to 99 or a `block` or `base` that isn't an ID, fails the build. |
| `@entity(id)` | An entity type, in the same way, with `template` and `display` (`String`), `width`, `height` and `eye_height` (`f32`), `category` (`String`), `tracking_range` and `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` and `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (a `String` of SNBT for a list of 3 numbers), `mob` (a `String` of SNBT for a compound), `data` (a `String` of SNBT for a list of slot compounds) and `callbacks` (`List<String>`). The server checks a `data` slot's `codec`, and that its `default` fits it, when it loads the plugin. |
| `@fluid(id)` | A fluid whose definition keys are its fields at their defaults: `block` and `bucket` (`String`), `tick_rate`, `spread` and `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` or `lava`), `fall_distance` (`f32`) and `translation_key` (`String`, the key a client translates for its name, by default its block's). `REGISTRY_FLUID` definitions take the same keys. |

Keys a field can't give, such as a block's `resistance` or its redstone signal in some states, go through `registry_register` and `block_states_register` in a part of their own. The same lamp, as blast resistant as stone and giving a redstone signal of 15 when lit:

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registering needs the `registries` capability, which the server grants when `plugin.toml` asks for it, unless the operator denies it. With `require-trusted-plugins=true`, the operator has to add the plugin to `trusted-plugins` or grant it ([capabilities](capabilities-and-budgets.md#capabilities)):

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Calls

These calls work only in the global instance while the plugin loads. `recipe_register` and `loot_table_add` have sections of their own: [recipes](#recipes) and [loot tables](#loot-tables).

| Call | Does | Fails with |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Adds an entry to a `REGISTRY_*` registry and returns its handle. `name` is in the plugin's namespace, its ID: `lamp` and `lamps:lamp` are the same. `definition` is an NBT compound of the keys below. | `missing_capability` without `registries`. `wrong_phase` after load. `bad_argument` for a registry that isn't one, a name that isn't an ID, is in another namespace or is reserved (in `minecraft` or `calcite`, or an entry vanilla has), or a definition that isn't an NBT compound or doesn't read, for an item with no `base` without `modded_clients`, for a block with a `shown` that isn't a vanilla block state, and for a block a vanilla client would predict otherwise than the server has it without `modded_clients`. `last_error` says what's wrong with a definition. `conflict` for a name that's taken. `budget_exceeded` for a definition too large for the call. |
| `block_states_register(block, properties)` | Gives a custom block its states and returns the first state's ID. The rest follow in mixed-radix order, properties in name order, the last changing fastest. | `missing_capability`, `wrong_phase` after load, for a block whose states are already given, or once the next block is registered. `bad_handle` for a handle that isn't a custom block. `denied` for another plugin's block. `bad_argument` for properties that don't read, a `shown` that isn't a vanilla block state, or, without `modded_clients`, a state a vanilla client would predict otherwise than the server has it. `budget_exceeded`. |

`properties` is a compound of `properties`, each property's list of values; `default`, the default state's values; and `states`, a list of compounds, each with `when`, the property values it matches, and the block keys for light, shape and signals that those states have of their own. Property names and values are ASCII letters, digits, `_`, `-`, `.` and `+`, which a command reads without quotes. A block can have up to 65,536 states. Values that count up by one from an `i32`, such as `0`, `1` and `2`, make an integer property, which holds an `i32`, so values that start at or below 2,147,483,647 and count past it are refused with `bad_argument`. A block's states can also go in its definition under the same keys. Give them before the next block is registered: a block given none has one state.

`id_resolve` finds custom entries by name, as it finds vanilla ones.

A `calcite.registry_sets.RegistrySet` holds entries from one registry, in the order you added them. `add` and `add_entry` return false for a duplicate. `names` gives a snapshot. `entries` resolves the names for the current call.

Use `from_nbt` and `to_nbt` for predicates that take one name, a list of names or a tag like `#minecraft:logs`. A tag stays a tag. `contains` checks the current packs through `id_in_tag`. It can fail during load or for an unknown tag. For a tag, `names` gives `none` and `entries` gives `unsupported`. `entries` gives `not_found` if a reload took away one of its names. `contains` still works for the others. In a [live instance](live-instance.md), `live_tag` lists what a tag holds. In a `"feature"` callback only block tags can be tested, and a tag that doesn't exist holds nothing.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

In a native live instance, `set.snapshot(ctx)` expands a tag in pack order or checks an explicit list in insertion order. The resulting `RegistrySnapshot` keeps each name once. An empty tag succeeds, a missing tag gives `not_found`, and loot tables and dimensions give `unsupported`. A tag snapshot skips retired items and keeps the remaining entries in order. For explicit lists, `set.explicit_snapshot(ctx)` works in any scope, including WebAssembly.

Use `len()` to count the names, iterate over `names()` or test a saved name with `contains_name`. Use `contains(ctx, entry)` to check a current handle and `entries(ctx)` to resolve every name again. If one fails, you get no partial list. A snapshot stored in the live instance keeps its names across `/reload`. Take a new snapshot of the original set to see changes. `/plugin reload` replaces the live instance and discards its snapshots.

`intersection` and `difference` keep the left side's order. `union` appends new names in the order they appear on the right. Mixing registries gives `bad_argument`, even for empty snapshots.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Choosing animal variants

After plugin load, `ctx.synced_entry_name("cat_variant", "black")` returns `minecraft:black` if the entry is active. The lookup uses the synchronized registry bound to the call. A file on disk alone doesn't make an entry active. A missing name or a registry outside this set gives `not_found`.

Use `calcite.variants` in a region or with `whole_world` to select [registered variants](live-instance.md#animal-variants) on an existing cat, chicken, cow, frog, pig, wolf or zombie nautilus. `AnimalVariants.read` reads the full entity NBT. `VariantEdit` checks each supplied `skin` and `sound` against the species before queuing one `world_write` merge. Frogs and zombie nautiluses take only a skin.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

An omitted field keeps its value. A successful call means the change was queued. Read the animal in a later callback to confirm the result. An animal you spawned earlier in the same call can't be read or edited yet and gives `stale_handle`. Give `entity_spawn` its `variant` in the NBT instead.

## Game events

In any scope, use `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` to get a step's handle. Pass it to `ctx.game_event_info` to read its `range` of 16 blocks and its `frequency` of 1. Reading these values needs no extra capability. To send the event, a live plugin can call `live_game_event`.

The range tells the server which chunk sections to search. Each listener also checks its own distance. Use `id_in_tag` to check the current data pack tags. A frequency of 0 means the event has no vibration frequency.

From API 1.122 a plugin can give its own events a range and frequency. During load, pass `registry_register` the registry `REGISTRY_GAME_EVENT`, the name `bell` and this NBT compound.

```snbt
{notification:{radius:8,frequency:4}}
```

With the namespace `camp` the ID is `camp:bell`. To let sensors hear the bell, add that ID to `data/minecraft/tags/game_event/vibrations.json` in a data pack. A live plugin can then call `live_game_event` with that ID. The tag still applies after a pack reload only if the new packs include it.

A `radius` of 16 is enough for every listener in the game. A sculk sensor hears up to 8 blocks away, and a calibrated sensor, warden or allay up to 16. A larger one only gives the server more chunk sections to search. A plugin made for an older API keeps such a `notification` as plain data, and the server logs a warning.

Earlier API versions and definitions without `notification` keep a name only. Reading its settings returns `unsupported` and sending it returns `not_found`.

## Effects and potions

Use `calcite.status_effects` in any scope. `EffectType.read(ctx, speed, 1)` (`effect_info`) gives the color and category of Speed II. Its `modifiers` list tells you how much it changes movement speed. `potion_effects(ctx, potion, 0.5f32)` returns a `List<ItemEffect>` with durations halved and rounded down to at least one tick. Read a dose’s definition at its own strength with `effect(ctx, dose)`. These calls use registry handles. They do not apply effects or include a bottle’s custom doses.

## Tag files

Use `calcite.tag_files` to write a tag in a data pack. Save the JSON from `tools_file` at the returned path, `data/garden/tags/item/tools.json`. Write `TagEntry.id` without a leading `#`. Set `tag: true` to include another tag from the same registry and `required: false` to skip a missing reference.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` and `TagFile.json` preserve the order and repeated references in one file. A missing namespace becomes `minecraft`. The server combines the packs in order, expands nested tags and keeps the first occurrence of each entry. Use `replace: true` to discard earlier layers. Read the current members with `live_tag`.

## Dialog lists

Use `calcite.dialog_lists` to write a data pack menu. Save the returned JSON at `data/garden/dialog/guide.json` and define the tag at `data/garden/tags/dialog/trails.json`. For a prompt whose answer goes back to your plugin, see [virtual dialogs](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` takes the whole list's tag ID without `#`. `Dialogs.Entries` keeps the order and repeats of named and inline dialogs. `DialogList.read` accepts an empty list or a single destination too. `json` writes a single destination on its own. Omitted namespaces on names and tags become `minecraft`.

`columns` defaults to 2 and must be positive. `button_width` defaults to 150 and ranges from 1 to 1024. To use `after_action` set to `none`, set `pause` to false. `DialogList.live` reads the selected pack file by ID. The server resolves IDs and tags and checks rich text, actions, body elements and inputs when it loads the packs.

`/reload` rereads tags and keeps the dialog definitions loaded at startup. After you edit a dialog file, `DialogList.live` can read the new version while players still receive the old one until the server restarts.

To show a list with [`dialog_show`](virtual-objects.md#pause-screen-dialogs) or open it from the Esc screen, turn its JSON into NBT with `to_bytes(parse_snbt("{json}")!)`. `to_bytes` is in `calcite.kit` and `parse_snbt` in `std.nbt`. Both calls accept up to 64 levels of nesting. A data pack file can have more.

## What can be registered

| Registry | Definition keys |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, the vanilla block whose behavior it has (default `minecraft:stone`); `shown`, the vanilla state vanilla clients are shown in its place, such as `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` and `opacity`, 0 to 15; `collision` and `outline`, lists of boxes `[x0, y0, z0, x1, y1, z1]` in sixteenths of a block; `support`, boxes too, the shape that what stands on it or hangs from it goes by (default its collision's); `ignite` and `burn`, 0 to 255, how likely fire beside it catches it and burns it away (default its template's); `weak`, `strong` and `conductor`, its redstone signal; `analog`, whether a comparator reads it (default its template's); `loot_table`, what it drops (default the one of its own ID, `<namespace>:blocks/<path>`, where the plugin's or a world's data pack has it, and else its template's; `minecraft:empty` for nothing), and `tool`, whether it drops only for the right tool; `push`, what a piston does to it: `push_pull`, `push`, `popped`, `immoveable` or `ignore_entity`; `bounce`, how much of a fall it gives back, 0 to 1; `replaceable`, `random_ticks`; `solid`, whether it blocks motion, so that rain stops on it and mobs count it as the top of a column (default whether it has a `collision`); `suffocates`, whether someone with their head in it chokes, `burns`, whether lava sets it alight, and `map_color`, the number of its color on maps (each default its template's); `skylight`, whether the sky's light falls through it whole, `occludes`, `shape_occludes` and `occlusion`, the faces it covers as bits in the order of the directions, which are how it hides light and its neighbours (default its template's); `fluid`, the fluid in it, and `fluid_level`, 0 for a source, 1 to 7 less and less and 8 for falling; `air`; `fall_damage`, the share of a fall onto it that's left to hurt, 0 to 1; `landing_particles`, whether what lands on it throws up its dust (default true); `friction`, how slippery it is; `passes_power`, whether it passes on the power around it where it's a `conductor` (default true); `wire`, the sides redstone wire connects to it from, 1 shifted by the direction from the wire to it (0 down, 1 up, 2 north, 3 south, 4 west, 5 east) and 64 for wire one block higher or lower; `pathfindable`, whether mobs path through it; `picked`, the item it's picked as; `absorbs`, the types of thrown items, such as `minecraft:egg`, that are gone as they hit it with nothing else coming of them; `no_flow`, the axis, `x` or `z`, a fluid over it doesn't flow along, or three steps from -1 to 1 to the block whose `no_flow` it takes; `plain_rail`, whether it's a rail that does only what every rail does, whatever its template does more; `door`, whether it's a `wooden` door, an `iron` one or a `trapdoor` to mobs, wind charges and ladders, which go by its `open`, `half`, `facing` and `powered` and have its plugin open it, its `open` callback; `collision_for`, a compound of its collision for a `player`, an `item` and a `minecart` where it's another for them; `scaffold`, whether its collision is only for what's above it and isn't going down, as scaffolding's, where sneaking climbs down; `counts_as`, the key in its block entity's saved data of the block state (`{id, properties}`) it counts as in its place for how slippery, hard, loud and blast resistant it is, what digs it, how it breaks a fall, what bosses break and whether it powers an enchanting table; `turned`, `left_right` and `front_back`, [what its states become](#blocks-that-turn) as a structure turns or mirrors them; `own_shape`, whether the plugin gives single ones boxes of their own with `live_block_boxes` (default false), which are only their outline where `collision` is empty; `weathers`, the block it weathers into at random, as copper does, `age`, how weathered it is, 0 to 3, and `waxed`, the block a honeycomb makes of it; `block_entity`, and `has_block_entity`, false for states without it; `container`, whether hoppers, droppers and crafters put stacks into it and take them out, as its plugin's live instance answers `container_read`; `item`, the item it is, which a player who picks it gets and which doubles a slab of it (default the first custom item whose `block` it is; without one it has none); and its states. |
| `REGISTRY_ITEM` | `max_stack`, 1 to 99 (default 64); `components`, the data components every stack has unless it says otherwise; `block`, the block it places where its plugin doesn't take the use itself, by the rules of that block's `template`: a slab doubles, stairs turn, a wall connects and a door gets its upper half; `base`, the vanilla item vanilla clients are shown in its place; `creative`, whether a creative player can make it (default true); `use_duration`, how many ticks a use of it lasts, at least 1 (default what its components say); `crafting_remainder`, the item one of it leaves behind in crafting, brewing or as fuel; `can_fit_inside_container`, whether putting it inside a container item such as a shulker box is allowed, by default false where its block is a shulker box and true otherwise; `swings`, false where a player's arm that holds it stays still; `breaks_blocks`, false where a player breaks no block with it in the main hand; `callbacks`, a list of `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` and `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`; `predicate`, an item predicate that comes with it, for commands and packs: `id`, its name in `minecraft:data_component_predicate_type`, `field`, the field of the codec's record it compares with the value it's given, and `default`, that field's value for a stack without the component. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, the blocks it can be at; `ticks`; `sync`, whether changes are sent to the chunk's players. |
| `REGISTRY_ENTITY_TYPE` | `mob`, which [makes it a mob](entities.md#mobs); `template`, the vanilla type shown to clients without the custom type; `width` and `height`, each finite and 0 or more (0 by 0 as vanilla's `marker` is), and `eye_height`; `category`; `tracking_range` in chunks and `update_interval` in ticks; `fire_immune`, `summonable`; `sync_velocity`, whether its motion is sent as it changes (default true); `no_gravity`; `no_physics`, whether it goes through blocks as its plugin moves it; `held`, `[x, y, z]`, where what it rides holds it, from its feet; `saved`, whether it's saved with its chunk, what rides it too (default true); `solo_rider`, whether a player who's alone on it takes it along as they leave, as from a horse, rather than leaving it in its chunk (default true); `attached`, whether it hangs on a block as a painting does: a piston, a shulker or anything else that moves or pushes it calls its `hurt` with `minecraft:generic_kill` instead of moving it, and an explosion that leaves blocks alone or comes from something in water doesn't reach it (default false); `pickable`, whether arrows and other projectiles, fishing hooks and spears hit it, by its box, and call its `hurt` where they do damage (default false); `ignore_rider_moves`, whether nothing comes of what the client of a player riding it says of where it is, for a vehicle that every client moves by itself while the plugin says where it is: without it, one more than a block off is logged and sent back. With it, a place other than the server's only counts as the player doing something, for the idle timeout (default false); `pick_item`, the item a player gets who picks it with the middle mouse button; `data`, its own synced data slots. |
| `REGISTRY_FLUID` | `block`, its fluid block, whose `level` property says how much of it there is, 0 for a source, 1 to 7 less and less and 8 for falling (without one it doesn't flow); `bucket`, its bucket item, which players and dispensers empty and fill; `tick_rate`, the ticks between its steps (default 5); `spread`, how far it flows on flat ground, 1 to 8 (default 4; of the distances from 4 to 6 vanilla's rules have none, so they come to 3; water's is 7); `slope_distance`, how far it looks for a way down, 1 to 8 (default 4); `source_conversion`, whether two sources make a third (default true); `turns_lava`, two block states, such as `minecraft:oak_log[axis=x]`, that a source of lava and flowing lava beside it turn to; `physics`, how what's in it moves: `none`, as in air (default), `water`, so it swims, floats and drowns as in water, or `lava`, so it's slowed as in shallow lava and doesn't burn, and items sink; `translation_key`, the key a client translates for its name (default its block's, `block.<namespace>.<path>`); and `fall_distance`, the share of a fall that's left after each move in it, 0 to 1 (default 0 for `water`, 0.5 for `lava`, 1 for `none`). Another fluid flows into its place only where its block is in the block tag `minecraft:washed_away_by_fluids`, as water and lava are, which the plugin's data pack adds. There's room for 29 fluids, all plugins' together. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | Optional `notification` with exactly two integers, `radius` from 0 to 128 and `frequency` from 0 to 15. With settings, the full ID can use up to 256 bytes. |
| `REGISTRY_SOUND_EVENT` | `range`, the fixed distance it's heard at. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, a vanilla argument type (default `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` or `neutral`; `color`, `0xRRGGBB`; `instant`; `modifiers`, a list of what it changes while it lasts, each with `attribute`, one of vanilla's and in the list once, `amount`, how much for each level, and `operation`, `add_value` (default), `add_multiplied_base` or `add_multiplied_total`. Anything else it does is up to the plugin. Players and mobs keep it when they're saved, and `/effect` gives it by its ID. A client is only told of it where a remapping gives it. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`, its sprite in the client's `map_decorations` atlas (default its own ID); `show_on_item_frame`, whether it's drawn on a map in a frame (default false); `track_count`, whether it counts toward the 256 decorations over which a map takes no more banners (default false). Marks of it are put on maps with [`live_map_mark`](live-instance.md#marks-on-maps). A client without it isn't sent them. |

Keys an entry doesn't have take their defaults, and keys the host doesn't know are kept. Blocks and entity types also take `callbacks`, the methods their plugin handles for them, below. Biomes, dimension types and damage types keep the definition as given, which is the entry's data pack contents. Give all the keys vanilla's file has that clients read, or a client can't join. The host checks [enchantments](#enchantments) with the same codec as a data pack.

A plugin's damage types follow the selected packs' types. A pack can include `frost:chill` in `data/minecraft/tags/damage_type/is_freezing.json`. Combat uses that tag and the registered definition from the first hit. A pack and a plugin can't both define the same type.

When stacking items or checking an exact item predicate, the server compares a plugin's data component by its stored NBT value. For example, a plugin can give a field named `color` the distinct values `"red"` and `"#FF5555"`. Those colors still match in a vanilla `minecraft:custom_name`.

A block whose definition has `container` is also reachable by another plugin's live instance only when the definition has `container_shared: 1b`; without it those calls give `not_found` and the block's instance isn't asked, while hoppers, droppers and crafters still reach it.

A block whose definition has `storage: 1b` lets other plugins' live instances reach its resource storage through `live_storage_read` and `live_storage_move`, with a `StorageKind`: item, fluid or energy. Its live instance answers `storage_read` and `storage_move`; kinds it doesn't support are answered with nothing. Without `storage`, such calls give `not_found` and the block's instance isn't asked. The slot-based `container` interface stays separate, for hoppers and inventories. A plugin on the calling side can use the typed storages in [`calcite.transfer`](live-instance.md#containers-and-stacks).

An item's definition can have `storage: 1b` too. Other plugins' live instances can then read and change what it holds through `live_item_storage_read` and `live_item_storage_move`. See [Live instances](live-instance.md#containers-and-stacks).

### Biomes and dimension types

The worlds know a plugin's `REGISTRY_BIOME` and `REGISTRY_DIMENSION_TYPE` entries as they know vanilla's. [`world_create`](worlds-and-blocks.md) takes a dimension type of the plugin's. Section writes, edits, world generation providers, `/fillbiome` and `/locate biome` take its biomes, and they're saved with the chunks by name.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` and `height` have to be multiples of 16, and the world has to be between -2032 and 2032. Otherwise the world doesn't open.
- Vanilla's generators don't place a plugin's biome. What puts it in a world is the plugin.
- Without the plugin, a chunk saved with its biome has `minecraft:plains` there.
- Don't name one in a data pack's tag. The tags load before these entries, so the server doesn't start.

### Blocks that turn

A structure that's placed turned or mirrored, by `/place`, a structure block, a jigsaw or world generation, and `blocks_transform` turn and mirror the states of vanilla's blocks. A plugin's block stays as it is unless its definition says which of its states each one becomes:

| Key | After |
| --- | --- |
| `turned` | A quarter turn clockwise. A half turn is two of them, and a quarter turn counterclockwise three. |
| `left_right` | Mirrored left to right: north and south change places. |
| `front_back` | Mirrored front to back: east and west change places. |

Each is an int array with one number for each of the block's states, in the order `block_states_register` gives them, 0 for the first. A block that faces `north`, `east`, `south` or `west`, in that order:

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

A list of another length, or with a number that isn't one of the block's states, is refused with `bad_argument`: by `registry_register` where the definition has the `properties`, and else by `block_states_register`. A block that's never given states doesn't turn.

## Enchantments

With `registries`, register an `Enchantment` at load time or pass its data pack fields as NBT to `registry_register(REGISTRY_ENCHANTMENT, ...)`. The server runs the vanilla `effects` it supports. Use a plugin handler to apply a custom mob effect. In this example, `events` and `world_write` let the plugin award one XP point per level on each attack attempt, even if the target takes no damage.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Try `/enchant @s runes:edge 2` with a sword in hand. `level_on` reads active levels, `stored_in` reads stored levels and `book` makes an enchanted book. `Levels.of` chooses the right component for an `ItemEdit`. With `Levels.set`, zero removes a level and 1 to 255 sets it directly, bypassing ordinary limits and conflicts. Use `Levels.put` before building the stack.

After loading, use `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) from `calcite.enchantments` to check the item type. Add `primary: true` to test the primary item rule. Level-based selection skips this check for a plain book (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) checks both exclusions and treats the same enchantment as a conflict. Use `levels.conflicts(ctx, id)` for active or stored levels. A missing name is an error even if another entry already conflicts.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) returns a detached `List` of (full enchantment ID, level) pairs in pick order for cost 20 and seed 42. It uses the stack’s `enchantable` value and `minecraft:in_enchanting_table`. Pass `tag: ""` for all enchantments. A missing tag is an error. The list is empty if nothing qualifies. For a plain book, the picks are candidates for stored levels. Check existing levels separately before merging. The preview leaves the item, inventory, experience and player seed alone. The preview stops before the enchanting table’s final steps. For a plain book with more than one pick, the table removes one at random. It draws a clue if any picks remain.

Vanilla clients receive the entry at configuration. Add its ID to `#minecraft:in_enchanting_table` in a data pack to offer it at the table. Keep the ID stable across restarts. A duplicate ID in a pack stops loading, and a reload cannot remove an enchantment.

An enchantment can name plugin items, blocks, entity types, sounds and mob effects declared later. The copy sent to a vanilla client omits effects that client cannot read. If a reference is still missing when the packs load, Calcite warns and skips the affected part. From API 1.56, check `last_error` after `bad_argument` for an invalid definition. Older plugins, including those for 1.0, can still supply no bytes or any compound. Calcite keeps the readable fields, supplies defaults for the rest and warns once per affected definition.

If the plugin or pack is missing at startup, a known item keeps valid custom levels in `calcite:inactive_enchantments` at the root of the stack, separate from `custom_data`. When the definition returns, reading the saved item or returning a stack from a plugin vault restores those levels through the normal codec. Removing the component explicitly takes precedence. Otherwise a current level wins over a saved one with the same ID.

From API 1.56, `ItemEdit` and `inventory_set` can carry this field with a copied stack. A fresh stack omits it. For earlier API versions, Calcite hides the field in inventory reads and item event fields. It can preserve the levels when the plugin reads a stack and writes a matching edit to the same slot in the same call. Copying to another slot can lose them. Back up before removing item types or switching to an older server.

## Callbacks

The host calls the plugin that registered a custom block or entity type for each callback its `callbacks` lists, with call kind `callback`. The target is the type's registry entry handle, and the input is the callback's bit as a little-endian `u32`, then its layout.

| Callback | Called | Answer |
| --- | --- | --- |
| Block `neighbor` | After the template's, as a block next to it changes. | A delay, or nothing. |
| Block `tick` | After the template's, as a tick scheduled for it comes. | A delay, or nothing. |
| Block `random_tick` | After the template's, as it ticks randomly. Its states tick randomly unless a state says otherwise. | A delay, or nothing. |
| Block `place` | After the template's, as it's placed. | A delay, or nothing. |
| Block `use` | Before the template's, as a player uses it. | 1 when the plugin handled it, so the template's use doesn't run, or nothing. After nothing, the click still ends there if the call changed what the hand holds. |
| Block `break` | After the template's, as a player breaks it outside creative mode with something that harvests it, where vanilla's `playerDestroy` runs. | Nothing. |
| Block `remove` | As another block takes its place. | Nothing. |
| Block `shape` | After the template's, as a block next to it changes shape. | Nothing. |
| Block `inside` | As an entity's box is in the block's space, once a tick. | Nothing. |
| Block `land` | For each move an entity makes while it stands on it. | Nothing. |
| Block `step_on` | Each tick an entity is on the ground on it. | Nothing. |
| Block `fall_on` | As an entity lands on it from a fall, before the fall hurts it or, for a minecart, its riders. | 1 so it doesn't hurt, or nothing, which leaves it to the block's `fall_damage` or what it `counts_as`. It changes nothing for a falling block, or for a TNT minecart that blows up. |
| Block `projectile` | As a projectile hits it. | Nothing. |
| Block `minecart` | As a minecart goes along it, where it's a rail. | Nothing. |
| Block `neighbor_changed_entity` | As what a comparator reads of the block beside it changes, such as a container's stacks. | Nothing. |
| Block `before_break` | Before a player breaks it, in creative mode too. The block and its block entity are still there. | 1 to have the block stay, or nothing. |
| Block `pick` | As a player picks it, in place of its `picked` item. | The stack it's picked as, with its length before it as a little-endian `u32`, or nothing for none. |
| Block `drops` | In place of its loot table, before it drops. As a player breaks it, the block and its block entity are still there. | The stacks to drop, each with its length before it as a little-endian `u32`. |
| Item `use_tick` | Each tick a player goes on using it. | Nothing. |
| Item `finish` | As its use has lasted all its ticks. | 1 when the plugin did what it does, or nothing to use up what the call left in the hand, if it's still the same item, as its `minecraft:consumable` says. |
| Item `release` | As the player lets go of it before then. | 1 where that did something, or nothing. |
| Item `stacked_on` | As a player clicks a slot with it on the cursor. Creative players' clicks in their own inventory happen on the client. | What the slot and then the cursor hold instead, each stack with its length before it as a little-endian `u32`, or nothing for the click's own effect. |
| Item `stacked_on_me` | As a player clicks a slot it's in, and the cursor's stack didn't take the click. | As `stacked_on`. |
| Entity `tick` | After its own tick, as its turn ends. | Nothing. |
| Entity `physics` | After `tick`, with where the entity is and how it's moving. | A `Vec3`, the motion to move it by, each axis finite and at most 10 blocks. The server stops it at blocks. Returning nothing keeps it still. |
| Entity `interact` | Before the default, as a player uses it. | 1 when the plugin handled it, so the default doesn't run, or nothing. |
| Entity `collide` | As another entity overlaps it. Neither is pushed. | Nothing. |
| Entity `hurt` | As it's hit, after any combat provider, with the damage type, the attacker and the amount. | 1 to take the hit. 0 or nothing ignores it, so a type without this callback can't be hurt. |

A delay is a little-endian `u32` of 1 to 72000 ticks after which the block ticks again, if it's still the same state then. Any other answer fails the call, and a call that fails changes nothing.

The calls run on the tick thread, in the block's or entity's region, on the tick budget, and can read their region's blocks with `block_get`, `blocks_read` and `world_top_y`, set them with `block_set` and `blocks_write`, and use the [entity calls](entities.md#calls) on what's there. What they set is queued behind the calls already waiting. `use`, `before_break`, `break`, `interact`, and `fall_on` and `drops` where a player falls and digs run as the player acts. What an entity does to a block in its tick, `inside`, `land`, `step_on`, `fall_on` and `minecart`, is called after the entities of its world have ticked, in the order they ticked. A block's other callbacks are queued in its level and called as the step that brought them about ends, such as a scheduled tick or a player's packet, in the order they came, and the calls those bring about are queued behind them. A chain more than 512 calls long stops there, and the server logs what it skipped.

In a plugin with the `live` capability these calls go to its [live instance](live-instance.md#what-a-change-sets-off), can use the `live_*` functions and aren't on the tick budget.

With the SDK, `@block` and `@entity` take an `on_` argument for each callback, naming the function it calls, and add the callback to `callbacks`:

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

A block's `on_neighbor`, `on_tick`, `on_random_tick` and `on_place` functions return a delay, 0 for none; `on_use` and an entity's `on_interact` return whether they handled the use; `on_break` and an entity's `on_tick` and `on_collide` return nothing. An entity's `on_physics` returns a `Vec3?`, and its `on_hurt` whether it takes the hit.

A wisp that floats up 0.02 blocks a tick and shrugs off everything but magic:

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

A custom block names its block entity type in `block_entity`. With `ticks: 1b` on that type, its registering plugin receives a callback each tick the block entity is eligible to tick, in block entity order. The target is the block entity type's entry handle; the input is `BLOCK_CALLBACK_TICK` followed by `BlockTickCall`, and the answer must be empty. Use `block_entity_nbt_read` and `block_entity_nbt_merge` for its saved data. With `sync: 1b` (the default), changed data and initial chunk data are sent to clients that have a remap or a vanilla view of the type.

## Sulfur cube archetypes

Use `calcite.sulfur` to describe what a block does when a sulfur cube swallows it. Write the JSON from `cube_file` to the returned path in your data pack. `Archetype.read` takes JSON directly. `Archetype.live` reads the highest-priority selected pack's file with `live` and returns `not_found` if it is missing.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` takes a tag name without the leading `#`. The separate item tag `#minecraft:sulfur_cube_swallowable` controls which items a cube can swallow. Several archetypes can match the same item.

`ExplosionSettings.fuse` is a positive number of ticks. `SoundSettings.push_sound_cooldown` is in seconds. Use `DamageAmount` for constant, uniform, clamped normal or trapezoidal contact damage. `location_based_effects` keeps the JSON for each effect and its optional condition. The server checks their contents and registry references when the pack loads.

## Damage types

Use `calcite.damage_types` to prepare a data pack. Save the JSON from `frost_file` at the returned path, `data/bells/damage_type/frost.json`. After the server loads the pack, pass `bells:frost` to `live_entity_hurt`. The `message_id` is the suffix of a death message translation key.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` takes JSON and `DamageType.live` reads the selected pack file. Neither changes the registry. `exhaustion` must fit a finite `f32`. `DamageType.json` omits `effects` and `death_message_type` when they have their defaults, `hurt` and `default`. Damage type tags belong in separate files.

## Clients

Biomes, dimension types, enchantments and damage types are synchronized registries: the server sends them to each client as it configures, and custom entries are added to what it sends.

The other registries aren't sent in configuration. Blocks, items with a `base`, and entities with a `template` have vanilla views. Command trees name a custom argument type's `fallback` in its place. A modded client can use its own IDs through a connection's [remap](raw-packets.md#registry-remapping).

### Blocks on vanilla clients

Each custom block state is sent as a vanilla state: the state its `shown` names, or by default its template's state with the same values of the properties both have. Properties a `shown` leaves out take the custom state's values where the shown block has them. A block entity of a custom type is sent as the vanilla type of the block its blocks are shown as, where they're all shown with the same one, and otherwise isn't sent.

A property with the same name as one of the template's gives each state the behavior of the template's matching state: a block templated on `minecraft:redstone_lamp` with a `lit` property gives light 15 when lit, and one templated on `minecraft:oak_door` with the door's properties has the door's shape in each state. A value the template's property doesn't have takes the template's default. Keys the definition gives win over the template's.

A vanilla client predicts some of what a block does: its collision and outline shapes, its light and opacity, its fluid, whether it's replaceable, its hardness, and what using it does. The server refuses a block whose state differs from its shown state in any of these unless the plugin has `modded_clients`, since a vanilla client would collide with, light, mine or use it otherwise than the server does. A block with a `use` callback can't be shown as a block whose use the client predicts, such as a chest or a door. A block that keeps its template's use needs every property of the template, with the template's values in the same order. A block shown as one whose shape a client moves by where it stands or what's on it, such as a flower, bamboo, scaffolding or powder snow, is refused too, since the server doesn't move a custom block's shape. Sounds, redstone signals, blast resistance and random ticks aren't predicted and can differ. A `shown` that isn't a vanilla block state is refused with or without `modded_clients`.

Block tags and statistics a vanilla client is sent leave custom blocks out. A connection with its own remap of blocks, and every connection while a plugin remaps blocks for the server, is sent the remapped IDs instead. A world saves custom blocks by ID, and a server without the plugin reads them as air.

Set `display` on a block or entity definition to an item model ID such as `lamps:lamp`. With `@block` use `display: "lamps:lamp"`; with `@entity` use a `display` field and a `template`. Include `assets/lamps/items/lamp.json` in that plugin's resource pack. Only vanilla viewers that successfully load the served pack see the extra item display, centered on the block or following the entity. The template still determines collision and hitboxes. The display is not saved and cannot be interacted with.

### Items on vanilla clients

An item's `base` is a vanilla item other than air, and every client is sent a stack of the item as a stack of its base: the item's own components over the base's, with `custom_data` holding `"calcite:item"` set to the item's ID. So the stack has the item's name, stack size and other components, and looks like its base. An item with no `item_name` of its own is named by its translation key, `item.<namespace>.<path>`, which a resource pack can give, and otherwise by its path in title case: `lamps:lamp` is `Lamp`. Recipes, the recipe book and components that list items, such as `repairable`, give the base where they would give the item. Item tags leave the item out, and its statistics aren't sent.

**Compatible edits.** With `reconfigure`, the same plugin can declare the item again in `on_load` with different `swings` and `breaks_blocks` flags. It can also add, change or remove these `minecraft` defaults (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) and change the duration of `use_cooldown`. The cooldown group stays fixed. Every other field must match, including the base, stack limit, callbacks and plugin data.

Existing stacks use the new defaults unless the stack itself overrides or removes a component. For example, changing `item_model` updates a wand already in a player's hand and leaves a wand with its own model alone. Invalid defaults or a failed worker switch leave the old definition in place.

**Replacing an item.** With `reconfigure`, set `ItemType.reloadable` to `true` or declare `reloadable:1b` on the new definition. Use the same plugin and name. Both definitions need a vanilla base. You can change the base, stack limit, components and callbacks without changing the numeric ID. Set `max_stack` to 1 for damageable items. Lowering the limit leaves larger stacks intact until split. Declare items before their recipes.

**Retiring an item.** Omit a reloadable item on reload or declare only `{retired:1b}`. The name and ID stay reserved. Old stacks appear as barriers and the item has no callbacks or registry lookup. On each fresh start call `calcite.item_types.retire_item(ctx, name)` while saves still contain the item. To restore those stacks, declare the original name again with `reloadable:1b`.

The server refuses an item with no `base` unless the plugin has the `modded_clients` capability, since only a client with a mod that adds the item can show it.

An item whose `components` make it `enchantable` takes the enchantments its `base` takes: in the enchanting table and the anvil, with `/enchant` and from loot. With `base: "minecraft:mace"` and `enchantable: {value: 15}` it takes `minecraft:density` but not `minecraft:sharpness`. A data pack that changes what the base takes changes it for the item too. An item without `enchantable`, such as a menu's button that looks like a sword, takes nothing by its base. An enchantment whose `supported_items` names an item, or a tag it's in, goes on it whatever its base. Only a `minecraft:mace` makes the mace's smash attack, so Density, which adds to it, does nothing on an item that's only shown as one. Sweeping Edge works only on an item in the item tag `minecraft:swords`, as only those sweep.

An item with a `max_damage` and a `max_stack` of 1 starts with a `damage` of 0, as in vanilla, unless its `components` give another. So it can wear and break, two of it join in an anvil, a grindstone or a crafting grid, and Unbreaking and Mending work on it. What wears it is in its own `components`, not its base's: with `weapon`, each hit does. Give it `unbreakable: {}` if it should never wear.

A dispenser drops a plugin's item, whatever it does with the item's `base`, unless its `components` give a `dispense_behavior`.

If a fluid's `bucket` item is missing or retired, players and dispensers leave the source in place. Once the item is restored, players can pour the fluid from saved buckets again.

`custom_data` is the client's to write in creative mode, as it is in vanilla, so a creative player can make a stack of any custom item by giving a stack of its base the marker. The server makes it the custom item, without the plugin's own components, which the client is never sent. An item with `creative` set to false (default true) can't be made that way. The server ignores a creative slot it would fill, and in creative a stack that is or holds one can't be moved or taken away: the client is sent the slot again.

`"calcite:item"` in `custom_data` is the server's: `registry_register` refuses an item definition whose components set it, and `item_make` refuses components that set it.

## Patterns and paintings

Use `calcite.artwork` to prepare data pack entries. Write the JSON from `gallery_file` to `data/gallery/painting_variant/dawn.json` before packaging. Supply the texture in a resource pack. Paintings are 1 to 16 blocks wide and high. Both the title and the author are optional.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Data pack folder | Build JSON | Read JSON | Read with `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

The live calls read the file from the highest-priority selected pack and return `not_found` if it is missing. Trim descriptions, painting titles and authors keep their text styles. Omitting `decal` sets it to false.

On an `ItemEdit`, `ArmorTrim.set` and `ArmorTrim.read` accept named and inline entries, as do `set_banner_layers` and `banner_layers`. Inline trim descriptions use `Tag`. Use `TrimMaterialRef.set` for a smithing ingredient. `set_painting` and `set_pottery_pattern` take registry keys. Call `build` to check the references.

### Placed banners and decorated pots

Read loaded blocks in your region or use `whole_world` on the server. Read before queuing changes to the same block. `PlacedBanner.read` gets the base dye from the block state and keeps the styled name and ordered layers. `DecoratedPot.read` takes a snapshot without opening the pot. Both accept saved data through `decode(ctx, state, bytes)`.

The pot's `back`, `left`, `right` and `front` follow its facing. Each side is an optional `ItemEdit` template. An absent side stays distinct from a brick. `pot_decorations(ctx, item)` reads the same sides on an item. Decorations retain inactive enchantments. Both the side templates and the stack inside the pot keep saved counts from 1 to 99 even when the current stack limit is lower. Check each stack with `build(ctx)` before writing.

`PotContents.Empty`, `PotContents.Item` and `PotContents.Loot` distinguish an empty pot, a stored stack and a pending loot table with its seed. The reader rounds a numeric `LootTableSeed` down and uses 0 if it is missing. It ignores the seed when there is no `LootTable`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Recipes

`recipe_register(name, definition)` adds a recipe while the plugin loads. `definition` is JSON text in the form a data pack recipe has, with a full `type`. It needs `registries`.

Since API 1.107, a slot in a shaped or shapeless recipe can take a tag such as `"#minecraft:planks"`. Use it on its own. Lists and component checks still take item IDs. When the server builds the recipe table it resolves tags against the selected packs. If a tag is missing or empty, it skips the whole recipe and says so in the log. A tag can also hold plugins' items. Reloading the packs can change the choices or bring back a skipped recipe.

A plugin that synchronizes recipes to modded clients can call `recipe_stream` after the recipe table is ready. Pass the serializer IDs the client announced. It encodes the active table, including compatible plugin declarations, with the vanilla network codecs. The plugin decides when and on which channel to send the bytes. For a payload that uses vanilla recipe holders, use `recipe_holders_stream`.

Register the custom recipe and its calcite:example example through recipe_register after registering the crafting serializer. Raw custom serializer recipes from datapacks retain only their type, so declare their examples through this API.

Custom crafting serializers can include a finite example in the recipe JSON as `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. The outer `type` still names the plugin serializer, registered with `crafting: 1b`. The server keeps using its live matcher. Recipe synchronization validates the example and sends it under the original recipe ID using the standard shaped or shapeless serializer. The author must make the example match what the provider actually crafts. Missing or invalid examples are omitted. Ingredient component predicates remain omitted because the standard client codec cannot represent them. A `player_only` declaration is included, since players can craft it.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Type | Notes |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | An ingredient can be `{"item": ..., "components": {...}}`, which must match each listed component in full. Such recipes aren't in the recipe book. |
| `crafting_transmute` | Copies the `input` item's components to one `result`. `material_count` is 1 to 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | One `ingredient` and a `cookingtime` of 1 to 32767 ticks. |
| `brewing` | `input`, `reagent` and one `output` for each bottle. [`"brew"`](events.md#world) has an example. |
| `stonecutting` | One `ingredient`. |
| `smithing_transform` | `base`, and an optional `template` and `addition`. |
| `smithing_trim` | A `pattern` instead of a `result`. It's skipped if the server doesn't have the pattern. |

Each type starts with `minecraft:`. In the crafting types, `"player_only": true` leaves the recipe to players: crafters skip it. To make a recipe depend on who crafts it, check in [`"craft_item"`](events.md#blocks-items-and-inventories). Ingredients outside the crafting grid are vanilla items. A result can be one of the plugin's own items if it's registered already and has a `base`.

Use `GridIngredient` and `IngredientPart` from `calcite.ingredients` for one shaped `key` value or one entry in `ingredients`. Call `.json()` on `GridIngredient.Item("flint")` or `GridIngredient.Choices(set)` with a nonempty `RegistrySet` of items or an item tag from `RegistrySet.tag`. Air gives `bad_argument`. So does a tag on a server before API 1.107.

With `Json` from `std.json`, `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` requires a book named Notes. Other checks are `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` and `PotionDurationScale`. Supply each at most once. Each listed component must match its effective value, including defaults. Extra components are allowed. `recipe_register` checks the complete recipe.

`calcite.recipes` offers four optional helpers. Each has a `.json()` method that returns `Json`. Call `.register(ctx)` during load to pass the recipe to `recipe_register`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` takes a `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` or `Campfire`). Set `ticks` to 1–32767 and `experience` to 0–32767. Campfires require zero experience.

Use `CraftingRecipe` with `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` or `Transmute(input, material, count)`. In shaped and shapeless recipes, `GridIngredient` can match an item tag or check components.

Use `StonecuttingRecipe` for the stonecutter. `SmithingRecipe` takes `SmithingResult.Transform(RecipeResult)` or `SmithingResult.Trim(pattern)`. Trims require all three input sets, `template`, `base` and `addition`. For stations and transmuting, supply nonempty lists of ordinary Minecraft item names. Tags aren’t accepted there.

`RecipeResult` holds `item`, `count` and optional `components` built from `IngredientPart` values. The server still checks registry entries, ownership, stack limits, patterns and recipe size. In `Transmute`, `count` is the number of material slots, 1 to 8. Its result needs a count of 1 and no components, and the input, material and result can’t share an item. `SmithingResult.Transform` also needs a count of 1. A list can’t name the same item twice.

A data pack recipe with the same name wins. By default, a plugin reload must declare the same recipes.

With `plugin-reload-registry-policy=reconfigure`, declare the full list in `on_load`. Keep a name to change its recipe, add a name to introduce one, or omit it to remove it. A successful reload preserves plugin order and updates recipe books and open crafting previews. If the server refuses the reload, the old recipes stay in effect.

It fails with `bad_argument` for a definition that doesn't read or is over 8192 bytes, or a name over 256 bytes or in another namespace, `conflict` for a name already used, `budget_exceeded` past 256 recipes for the plugin or 1024 for all plugins, and `wrong_phase` after load.

## Changing vanilla recipes

A plugin's [data pack](#in-a-data-pack) can change or remove vanilla's recipes without any code. To change one, ship a file at the same path. For example, `data/minecraft/recipe/torch.json` replaces the torch recipe, and players still unlock it as before.

To remove one, add a `filter` to the `pack.mcmeta` beside `data/`. Hide the advancement that unlocks the recipe too. It names the recipe, and the server doesn't start if an advancement names a recipe that isn't there.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` and `path` are regular expressions that can match any part of the text, so `^` and `$` keep them from hiding other files. The filter hides matching files in every pack that loads before the plugin's. With `below_world`, the world's packs load after it, so a server owner can bring the recipe back with a data pack. The server reads `pack.mcmeta` only if the plugin has a `data/` folder.

## Loot tables

`loot_table_add(table, definition, flags)` adds pools to a loot table while the plugin loads. The table can be vanilla's, a data pack's or the plugin's own. It needs `registries` and API 1.157.

`definition` is JSON text with only `pools`, written as in a data pack's table. The pools roll after the table's own, in plugin load order. The server adds them when it loads the data packs, at start and at each `/reload`, so no plugin code runs when the table rolls.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

With `flags` 0, a table supplied by one of the world's data packs stays as that pack has it. Pass `LOOT_ADD_DATA_PACKS` to add the pools there too.

The server leaves out an addition it can't use and logs why, with the plugin's name: the table doesn't exist, the pools don't read or nest so deep that the table would pass 512 levels, or they name something that isn't there. If a plugin's pools would stop the data packs from loading, such as a table that contains itself, all of that plugin's additions are left out.

By default, a plugin reload must declare the same additions in the same order. With `plugin-reload-registry-policy=reconfigure`, the new list replaces the old one and the tables change at the next `/reload`. A disabled plugin's pools are gone after the next `/reload`.

A server with additions doesn't use the boot cache, so it takes longer to start. A long chain of tables that each name the next one more than once can make loading very slow.

It fails with `bad_argument` for a table that isn't an ID or is over 256 bytes, for a definition over 8192 bytes or with anything but a nonempty list of `pools`, and for other flags. It fails with `budget_exceeded` past 256 additions for the plugin or 1024 for all plugins, and `wrong_phase` after load.

## Instruments and jukebox songs

Use `calcite.sounds` to build the JSON for a data pack. Save the result of `song_file()` as `data/bells/jukebox_song/chime.json` before packaging. For an instrument, pass an `Instrument<Json>` to `Instrument.json` and use `data/bells/instrument/chime.json`. Durations are in seconds. `register_sound` registers a sound event at load with `registries`.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

`JukeboxSong.live` and `Instrument.live` read the highest-priority selected pack's file with `live`. A missing file returns `not_found`. Use `JukeboxSong.read` or `Instrument.read` for JSON you already have. On an `ItemEdit`, `set_song` takes a song key and `song_of` reads the effective key. `InstrumentRef.set` and `InstrumentRef.read` also support an inline `Instrument<Tag>`. Build the item to check its references.

## Block sound sets

A `BlockSoundSet` can specify separate sounds for breaking, stepping, placing, hitting and landing. Each is optional and accepts a named or inline `SoundEvent`. Both `volume` (0.00001 to 10) and `pitch` (0.00001 to 2) default to 1.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

With `live`, `BlockSoundSet.live` reads the highest-priority file for a key. A missing file returns `not_found`. Use `BlockSoundSet.read` for JSON you already have. Save this example’s output as `data/minecraft/block_sound_set/amethyst_block.json` in a data pack. Editing the definition leaves the running world unchanged. Looking up a file by key does not tell you which set a block state uses.

## In a data pack

The files in a plugin's `data/`, and in any other data pack, can name the plugin's blocks, items, components, fluids and entity types by their IDs, in recipes, tags, loot tables, advancements, enchantments and block transformers.

A plugin's data pack loads after the world's packs, so its files win over theirs. To let a world's packs change or remove what the plugin ships, as with a Fabric mod, put a `pack.mcmeta` beside its `data/`, in `plugins/<id>/` or at the top of the `.calcite` bundle, with `"calcite": {"below_world": true}` next to `pack`. The pack then loads right after vanilla's.

A file that depends on the plugin's config can be made as the plugin loads: `data_pack_file(path, contents)` adds it to the plugin's data pack for this start, over a file the plugin ships at the same path. For files that change how the world generates, build them from what `worldgen_config_offer` returns. That's the config the world keeps, so its new chunks fit the old ones after someone edits the settings.

The world keeps a config offered for a dimension by its name, such as `minecraft:overworld`, but not one offered for `*`. The plugin then counts as one that generates that dimension: the server doesn't start with the world if the plugin is missing or an update doesn't name the older version in [`continues`](worldgen.md). Only a plugin running native can add files this way. If its own pack has a link in it, or a folder where the plugin adds a file, the log says so and the whole pack is left out. A world that keeps such a config then doesn't start either.

A recipe's `type` can be a `recipe_serializer` a plugin registered. The server checks only that the file is an object with a type it knows. No recipe book shows the recipe, but advancements and recipe tags can name it. The plugin reads the file itself with `live_resource`, from its [live instance](live-instance.md#data-packs).

The server never makes such a recipe in a furnace or stonecutter. It makes it in a crafting table, a player's own grid and a crafter where the serializer's definition has `crafting: 1b`, as with Java's `CustomRecipe`. The plugin's live instance then says what a grid makes, in the live call `craft`:

- The input is the grid's width and height as little-endian `u32`s, without the empty rows and columns around what's in it, then the recipe's ID, then each slot's stack row by row, all with a count of 1. The ID and each stack have their length before them as a little-endian `u32`.
- The answer is the stack the grid makes, or nothing if it doesn't match. Then the recipes after it get their turn.
- Each slot keeps its item's `crafting_remainder`.

The server keeps each answer and asks again only for another grid, after `/reload`, or once the live instance has started anew, so an answer can depend only on the input. The calls come with no player, and a plugin that fails makes nothing. `live_craft` passes over these recipes for grids the server hasn't asked about yet.

Blocks and entities that keep state in memory and act every tick are in [Live instances](live-instance.md).

## A data pack of its own

A plugin can also make a data pack as it loads, with whatever a data pack can have: enchantments, damage types, tags, recipes, loot tables and the rest, in any namespace. It's a second pack beside the one the plugin ships, and `data_pack_put` puts files in it. Native and WASM plugins can both use it, while `data_pack_file` adds to the shipped pack and works only in a native plugin. The second pack is read after the world's packs and the plugin's `data` folder. `/datapack list` shows it as `plugin/<id>/made`. It's made anew each time the plugin loads, so it can follow the plugin's settings.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

In a tag, what other packs have stays unless the file has `"replace": true`.

| Call | Does | Fails with |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Puts a file in the pack, or replaces the one it gave for that path. JSON has to be JSON. What's in it is checked as the server reads its packs. | `missing_capability` without `registries`. `denied` without `console` for functions, structures, world generation, trial spawners and the tags of functions, which can run commands. `wrong_phase` after load. `bad_argument` for a path a pack can't have, text that isn't JSON or a pack that's too large, with the reason in `last_error`. |
| `data_pack_read(folder)` | Gives the JSON files in a folder such as `tags/item`, with the folders in it: an NBT compound with a list for each file's ID, of the file as each pack has it, the lowest pack's first. It has Minecraft's packs, the world's and those of the plugins loaded before this one. | `missing_capability` without `registries`. `wrong_phase` after load. `bad_argument` for a folder a pack can't have. |

If the pack can't be read as the server starts, the server logs why, turns the plugin off and starts without it. While the server runs, the plugin can only be reloaded if it gives the same files. Otherwise it takes a restart.

Reference: [registry](api/registry.md).
