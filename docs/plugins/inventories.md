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
| `item_make(item, count, components)` | Builds a stack from an item, a count and data component patches, checking the components against their codecs. | `unsupported`. |
| `item_component(stack, component)` | One data component of a stack, or the item's default if the stack doesn't change it. | `unsupported`. |
| `inventory_open_virtual(player, menu, title)` | Opens a container screen with no block behind it and returns its inventory. Needs the `virtual` feature and capability. | `unsupported`. |

Not in the host yet: `item_make`, `item_component`, `inventory_open_virtual`. They return `unsupported`.

Until `item_make` works, build a stack's NBT yourself with `std.nbt`, as the example on [Players](players.md) does.

Reference: [inventory](api/inventory.md).
