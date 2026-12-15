---
title: Registries
description: Adding blocks, items, entity types and other registry entries as a plugin loads, and how clients see them.
---

# Registries

A plugin adds entries to the game's registries while it loads, before the world loads: blocks with their states, items, entity types and the rest. Registries are append-only. A custom entry's numeric ID comes after every vanilla entry in its registry, so no vanilla ID moves, and saves name entries by namespaced ID, so a world keeps its custom blocks and items when a plugin update numbers them differently. Once plugins have loaded, the registries are frozen.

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
| `@item(id, base:)` | An item whose definition keys are its fields at their defaults: `max_stack` (`i32`), `components` (a `String` of SNBT for a compound, such as `#"{'minecraft:rarity': 'rare'}"#`), `block` and `base` (`String`) and `creative` (`bool`). `base` can be the argument instead of a field. A field with another name or type, or a value the server refuses, such as a `max_stack` outside 1 to 99 or a `block` or `base` that isn't an ID, fails the build. |
| `@entity(id)` | An entity type, in the same way, with `width`, `height` and `eye_height` (`f32`), `category` (`String`), `tracking_range` and `update_interval` (`i32`), `fire_immune` and `summonable` (`bool`), `data` (a `String` of SNBT for a list of slot compounds) and `callbacks` (`List<String>`). The server checks a `data` slot's `codec`, and that its `default` fits it, when it loads the plugin. |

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

Registering needs the `registries` capability, which only the operator grants:

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Calls

Both calls work only in the global instance while the plugin loads.

| Call | Does | Fails with |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Adds an entry to a `REGISTRY_*` registry and returns its handle. `name` is in the plugin's namespace, its ID: `lamp` and `lamps:lamp` are the same. `definition` is an NBT compound of the keys below. | `missing_capability` without `registries`. `wrong_phase` after load. `bad_argument` for a registry that isn't one, a name that isn't an ID, is in another namespace or is reserved (in `minecraft` or `calcite`, or an entry vanilla has), or a definition that isn't an NBT compound or doesn't read, for an item with no `base` without `modded_clients`, for a block with a `shown` that isn't a vanilla block state, and for a block a vanilla client would predict otherwise than the server has it without `modded_clients`. `conflict` for a name that's taken. `budget_exceeded` for a definition too large for the call. |
| `block_states_register(block, properties)` | Gives a custom block its states and returns the first state's ID. The rest follow in mixed-radix order, properties in name order, the last changing fastest. | `missing_capability`, `wrong_phase` after load, for a block whose states are already given, or once the next block is registered. `bad_handle` for a handle that isn't a custom block. `denied` for another plugin's block. `bad_argument` for properties that don't read, a `shown` that isn't a vanilla block state, or, without `modded_clients`, a state a vanilla client would predict otherwise than the server has it. `budget_exceeded`. |

`properties` is a compound of `properties`, each property's list of values; `default`, the default state's values; and `states`, a list of compounds, each with `when`, the property values it matches, and the block keys for light, shape and signals that those states have of their own. Property names and values are ASCII letters, digits, `_`, `-`, `.` and `+`, which a command reads without quotes. A block can have up to 65,536 states. Values that count up by one from an `i32`, such as `0`, `1` and `2`, make an integer property, which holds an `i32`, so values that start at or below 2,147,483,647 and count past it are refused with `bad_argument`. A block's states can also go in its definition under the same keys. Give them before the next block is registered: a block given none has one state.

`id_resolve` finds custom entries by name, as it finds vanilla ones.

## What can be registered

| Registry | Definition keys |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, the vanilla block whose behavior it has (default `minecraft:stone`); `shown`, the vanilla state vanilla clients are shown in its place, such as `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` and `opacity`, 0 to 15; `collision` and `outline`, lists of boxes `[x0, y0, z0, x1, y1, z1]` in sixteenths of a block; `weak`, `strong` and `conductor`, its redstone signal; `replaceable`, `random_ticks`; `block_entity`; `item`; and its states. |
| `REGISTRY_ITEM` | `max_stack`, 1 to 99 (default 64); `components`, the data components every stack has unless it says otherwise; `block`, the block it places; `base`, the vanilla item vanilla clients are shown in its place; `creative`, whether a creative player can make it (default true). |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, the blocks it can be at; `ticks`; `sync`, whether changes are sent to the chunk's players. |
| `REGISTRY_ENTITY_TYPE` | `width` and `height`, each finite and 0 or more (0 by 0 as vanilla's `marker` is), and `eye_height`; `category`; `tracking_range` in chunks and `update_interval` in ticks; `fire_immune`, `summonable`; `data`, its own synced data slots. |
| `REGISTRY_FLUID` | `block`, `bucket`, `tick_rate`, `spread` (1 to 8), `source_conversion`. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_SOUND_EVENT` | `range`, the fixed distance it's heard at. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, a vanilla argument type (default `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` or `neutral`; `color`, `0xRRGGBB`; `instant`. |

Keys an entry doesn't have take their defaults, and keys the host doesn't know are kept. Blocks and entity types also take `callbacks`, but the host doesn't call plugins for them yet. Every other registry, such as biomes, enchantments and damage types, keeps the definition as given, which is the entry's data pack contents; the host doesn't check it.

## Clients

Biomes, dimension types, enchantments and damage types are synchronized registries: the server sends them to each client as it configures, and custom entries are added to what it sends.

The other registries aren't sent. A client knows their entries from its own mods, and the server sends a custom entity by its numeric ID, so a client without a mod that adds the same entries can't show it. Blocks and items with a `base` are the exceptions, below, and so are command trees: they name a custom argument type's `fallback` in its place. A modded client whose mods number entries differently is sent its own IDs through a remap for its connection, which [Raw packets and modded clients](raw-packets.md) covers.

### Blocks on vanilla clients

Each custom block state is sent as a vanilla state: the state its `shown` names, or by default its template's state with the same values of the properties both have. Properties a `shown` leaves out take the custom state's values where the shown block has them. A block entity of a custom type is sent as the vanilla type of the block its blocks are shown as, where they're all shown with the same one, and otherwise isn't sent.

A property with the same name as one of the template's gives each state the behavior of the template's matching state: a block templated on `minecraft:redstone_lamp` with a `lit` property gives light 15 when lit, and one templated on `minecraft:oak_door` with the door's properties has the door's shape in each state. A value the template's property doesn't have takes the template's default. Keys the definition gives win over the template's.

A vanilla client predicts some of what a block does: its collision and outline shapes, its light and opacity, its fluid, whether it's replaceable, its hardness, and what using it does. The server refuses a block whose state differs from its shown state in any of these unless the plugin has `modded_clients`, since a vanilla client would collide with, light, mine or use it otherwise than the server does. A block with a `use` callback can't be shown as a block whose use the client predicts, such as a chest or a door. A block that keeps its template's use needs every property of the template, with the template's values in the same order. A block shown as one whose shape a client moves by where it stands or what's on it, such as a flower, bamboo, scaffolding or powder snow, is refused too, since the server doesn't move a custom block's shape. Sounds, redstone signals, blast resistance and random ticks aren't predicted and can differ. A `shown` that isn't a vanilla block state is refused with or without `modded_clients`.

Block tags and statistics a vanilla client is sent leave custom blocks out. A connection with its own remap of blocks, and every connection while a plugin remaps blocks for the server, is sent the remapped IDs instead. A world saves custom blocks by ID, and a server without the plugin reads them as air.

### Items on vanilla clients

An item's `base` is a vanilla item other than air, and every client is sent a stack of the item as a stack of its base: the item's own components over the base's, with `custom_data` holding `"calcite:item"` set to the item's ID. So the stack has the item's name, stack size and other components, and looks like its base. An item with no `item_name` of its own is named by its translation key, `item.<namespace>.<path>`, which a resource pack can give, and otherwise by its path in title case: `lamps:lamp` is `Lamp`. Recipes, the recipe book and components that list items, such as `repairable`, give the base where they would give the item. Item tags leave the item out, and its statistics aren't sent.

The server refuses an item with no `base` unless the plugin has the `modded_clients` capability, since only a client with a mod that adds the item can show it.

`custom_data` is the client's to write in creative mode, as it is in vanilla, so a creative player can make a stack of any custom item by giving a stack of its base the marker. The server makes it the custom item, without the plugin's own components, which the client is never sent. An item with `creative` set to false (default true) can't be made that way. The server ignores a creative slot it would fill, and in creative a stack that is or holds one can't be moved or taken away: the client is sent the slot again.

`"calcite:item"` in `custom_data` is the server's: `registry_register` refuses an item definition whose components set it, and `item_make` refuses components that set it.

Reference: [registry](api/registry.md).
