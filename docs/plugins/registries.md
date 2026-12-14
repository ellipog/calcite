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

@item("lamps:lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Attribute | Registers |
| --- | --- |
| `@block(id, template:)` | A block that behaves as `template` (default `minecraft:stone`). Each field is one of its properties: a `bool` has the values `false` and `true`, an integer the values of `@range(min, max)`, which fit in its type, and a `String` those of `@values("a", "b")`, written in lowercase letters, digits and `_`. Each field's default is a literal, and the defaults are its default state. A block has at most 65,536 states. |
| `@item(id)` | An item whose definition keys are its fields at their defaults: `max_stack` (`i32`), `components` (a `String` of SNBT for a compound, such as `#"{'minecraft:rarity': 'rare'}"#`) and `block` (`String`). A field with another name or type, or a value the server refuses, such as a `max_stack` outside 1 to 99 or a `block` that isn't an ID, fails the build. |
| `@entity(id)` | An entity type, in the same way, with `width`, `height` and `eye_height` (`f32`), `category` (`String`), `tracking_range` and `update_interval` (`i32`), `fire_immune` and `summonable` (`bool`), `data` (a `String` of SNBT for a list of slot compounds) and `callbacks` (`List<String>`). The server checks a `data` slot's `codec`, and that its `default` fits it, when it loads the plugin. |

Keys a field can't give, such as a block's `hardness` or its light in some states, go through `registry_register` and `block_states_register` in a part of their own. The same lamp, glowing at level 12 when lit:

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
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", hardness: 0.3f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, light: 12}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp"}"#))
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
| `registry_register(registry, name, definition)` | Adds an entry to a `REGISTRY_*` registry and returns its handle. `name` is in the plugin's namespace, its ID: `lamp` and `lamps:lamp` are the same. `definition` is an NBT compound of the keys below. | `missing_capability` without `registries`. `wrong_phase` after load. `bad_argument` for a registry that isn't one, a name that isn't an ID or is in another namespace, or a definition that isn't an NBT compound or doesn't read. `conflict` for a name that's taken. `budget_exceeded` for a definition too large for the call. |
| `block_states_register(block, properties)` | Gives a custom block its states and returns the first state's ID. The rest follow in mixed-radix order, properties in name order, the last changing fastest. | `missing_capability`, `wrong_phase` after load, for a block whose states are already given, or once the next block is registered. `bad_handle` for a handle that isn't a custom block. `denied` for another plugin's block. `bad_argument` for properties that don't read. `budget_exceeded`. |

`properties` is a compound of `properties`, each property's list of values; `default`, the default state's values; and `states`, a list of compounds, each with `when`, the property values it matches, and the block keys for light, shape and signals that those states have of their own. A block can have up to 65,536 states. A block's states can also go in its definition under the same keys. Give them before the next block is registered: a block given none has one state.

`id_resolve` finds custom entries by name, as it finds vanilla ones.

## What can be registered

| Registry | Definition keys |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, the vanilla block whose behavior it has (default `minecraft:stone`); `hardness`, `resistance`, `sound`; `light` and `opacity`, 0 to 15; `collision` and `outline`, lists of boxes `[x0, y0, z0, x1, y1, z1]` in sixteenths of a block; `weak`, `strong` and `conductor`, its redstone signal; `replaceable`, `random_ticks`; `block_entity`; `item`; and its states. |
| `REGISTRY_ITEM` | `max_stack`, 1 to 99 (default 64); `components`, the data components every stack has unless it says otherwise; `block`, the block it places. |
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

The other registries aren't sent. A client knows their entries from its own mods, and the server sends a custom block, item or entity by its numeric ID, so a client without a mod that adds the same entries can't show it. The host doesn't show a vanilla client a vanilla block, item or entity in place of a custom one. Command trees are the exception: they name a custom argument type's `fallback` in its place. A modded client whose mods number entries differently is sent its own IDs through a remap for its connection, which [Raw packets and modded clients](raw-packets.md) covers.

Reference: [registry](api/registry.md).
