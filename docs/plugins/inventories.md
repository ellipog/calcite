---
title: Inventories
description: Reading and changing players' inventories, building item stacks, and opening containers backed by no block.
---

# Inventories

A plugin gets a player's inventory with `player_inventory` and reads and writes it a slot at a time. Item stacks cross the ABI as NBT, the way vanilla saves them: a compound with `id`, `count` and optional `components`. An empty slot is empty bytes.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

The plugin requests `events` and `world_write` in `plugin.toml`, which are granted on request.

## Player inventories

A player's inventory has 41 slots: 0 to 8 the hotbar, 9 to 35 the rest, 36 to 39 the feet, legs, chest and head, and 40 the off hand. The handle from `player_inventory` is good for the rest of the call. Writes are queued and applied in order when the handler returns, and later reads in the same call already see them.

| Call | Returns | Fails with |
| --- | --- | --- |
| `player_inventory(player)` | The player's inventory. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | The number of slots, 41. | `stale_handle` for a handle from another call or a player who left. `out_of_region`. |
| `inventory_get(inventory, slot)` | The stack in a slot as NBT, or empty bytes for an empty slot. | `bad_argument` for a slot past 40. `stale_handle`, `out_of_region`. |
| `inventory_set(inventory, slot, item)` | Puts a stack in a slot, or clears it for empty bytes. Needs `world_write`. | `bad_argument` for a slot past 40, a stack without a string `id`, or components that don't match their codecs. `bad_layout` if `item` isn't NBT. `stale_handle`, `out_of_region`. |

## Items and containers

| Call | Does | Fails with |
| --- | --- | --- |
| `item_make(item, count, components)` | Builds a stack of `count` of `item`, an item's registry entry, with `components`: a compound of data component patches, as a stack's `components` holds them, where `!` before an ID takes that component away, or empty bytes for none. Returns the stack as NBT, as `inventory_set` takes it. The stack is checked as vanilla checks one made from a command's item argument: each component against its codec, and the count from 1 to the item's stack size. | `bad_handle` for an entry that isn't an item. `bad_argument` for air, a count outside 1 to the stack size, a component type there's none of, a value its codec doesn't take, a plugin component that's sent but never saved, a `custom_data` that sets `"calcite:item"`, a stack that comes to more than 2 MiB of NBT, or `components` that isn't a compound. `bad_layout` if `components` isn't NBT. `wrong_phase` before the world has its registries, as in `on_load`. |
| `item_component(stack, component)` | One data component of a stack as NBT, given the component type's registry entry: the stack's own value, or else its item's default. Empty bytes where neither has it, or for an empty stack. | `bad_handle` for an entry that isn't a component type. `bad_argument` for a stack that doesn't read as one. `bad_layout` if `stack` isn't NBT. `wrong_phase` before the world has its registries. |
| `inventory_open_virtual(player, menu, title)` | Opens a container screen with no block behind it and returns its inventory. Needs the `virtual` feature and capability. | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

Opens chest menus (`minecraft:generic_9x1` through `minecraft:generic_9x6`), `minecraft:anvil`, and `minecraft:hopper`. Use the returned handle to fill slots during the opening callback. `inventory_click` provides a read-only snapshot. Clicks never move menu or player items; closing restores the cursor.

In a virtual menu, `inventory_click` requires the current window and menu state. If a second click arrives with the state from before the first click, Calcite resends the contents and cursor without calling the handler again.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## Change a chest title without reopening it

To change pages in a tracked chest, pass the edit from `inventory_edit_virtual` to `inventory_set_virtual_title` in the same callback. Stage the new slots on that edit too. A failed write discards the entire edit.

## Grant a complete kit

For a kit command in the player’s region, read `player_grant_sequence` and pass the next number to `player_grant_items`. If the whole kit won’t fit, nothing is added. Check the sequence again in a later command before marking the kit as claimed.

Reference: [inventory](api/inventory.md).
