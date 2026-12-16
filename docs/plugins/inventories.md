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
| `inventory_open_virtual(player, menu, title)` | Opens a container screen with no block behind it and returns its inventory. See [Plugin menus](#plugin-menus). Needs the `virtual` feature and capability. | `bad_handle` for an entry that isn't a menu type. `bad_argument` for a menu type it doesn't open, or a title that isn't a text component. `bad_layout` if the title isn't NBT. `out_of_region`, `stale_handle`. |
| `inventory_close(inventory)` | Closes a plugin menu, as the player closing it would, when the call returns. Needs the `virtual` feature and capability. | `stale_handle` for a menu that's closed, or another plugin's. `out_of_region`. |

## Plugin menus {#plugin-menus}

`inventory_open_virtual` opens a container screen with no block behind it: a chest of one to six rows (`minecraft:generic_9x1` to `minecraft:generic_9x6`), a dispenser's (`minecraft:generic_3x3`) or a hopper's (`minecraft:hopper`). It's how a plugin builds a menu of items to click, such as a shop or a list of graves. It opens when the call returns, closing the screen the player had open, with the title given as an NBT text component.

The menu's slots start empty and belong to the plugin. The handle it returns stays good while the menu is open, so the plugin can keep it and change the menu from any later call in the player's region: `inventory_size` gives its slot count, `inventory_get` reads a slot, and `inventory_set` changes one and sends it to the player when the call returns. Only the plugin that opened it can use the handle.

Each click in the menu fires `inventory_click` with the menu's handle as its `inventory`, and its `slot` counts the menu's slots first, then the player's 36. A click that isn't cancelled moves items as it would in a chest, and the plugin sees the result in its slots. Cancelling it sends the player the menu and cursor as they were. A plugin making buttons cancels every click and acts on the slot clicked. A menu whose plugin is disabled or unloaded closes.

`container_close` fires as the menu closes, for whatever reason: the player closed it, `inventory_close`, another screen opened, death or leaving. Its handler can still read the slots, but changes to them are dropped. Items left in the menu go nowhere; a plugin that let players put items in takes them back from here. What the player carried on the cursor goes back to their inventory, as from any container.

```calx
import calcite.{AbiError, Inventory, Player, REGISTRY_ITEM, REGISTRY_MENU, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Source, Text}
import std.nbt.{Tag}

@plugin(id: "pickaxe_shop", name: "Pickaxe shop", version: "0.1.0")
pub struct PickaxeShop {
    shop: Shop
    clicked: Clicked
}

// `/shop` opens one row with a pickaxe to take for free.
@command("shop")
pub fn shop(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.parse(String("<red>Only players can shop."))
    if let err(_) = open(ctx, player) { fail Text.parse(String("<red>The shop is closed.")) }
}

fn open(ctx: RegionCtx, player: Player) ! AbiError {
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let menu = try ctx.inventory_open_virtual(player, row, try Text.parse(String("Shop")).component(ctx))
    let pickaxe = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:iron_pickaxe"))
    try ctx.inventory_set(menu, 4, try ctx.item_make(pickaxe, 1, []))
}

// Every click is cancelled; the pickaxe's gives the player one and closes the shop.
@on("inventory_click")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.Long(raw) = e.fields["inventory"] else return
    let menu = Inventory { raw: u64.wrap(raw) }
    let ok(size) = ctx.inventory_size(menu) else return
    if size != 9 { return }
    try Event.cancel(ctx, true)
    let Tag.Int(slot) = e.fields["slot"] else return
    if slot != 4 { return }
    let bag = try ctx.player_inventory(player)
    for free in 0u32..36 {
        if (try ctx.inventory_get(bag, free)).is_empty() {
            try ctx.inventory_set(bag, free, try ctx.inventory_get(menu, 4))
            break
        }
    }
    try ctx.inventory_close(menu)
}
```

The plugin requests `commands`, `events`, `virtual` and `world_write`.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Reference: [inventory](api/inventory.md).
