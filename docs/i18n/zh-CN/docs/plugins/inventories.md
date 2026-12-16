---
title: 物品栏
description: 读取和更改玩家的物品栏，构建物品堆叠，以及打开背后没有方块的容器。
---

# 物品栏

插件用 `player_inventory` 获取玩家的物品栏，并逐个槽位读写。物品堆叠以 NBT 形式跨越 ABI，格式与原版保存的相同：一个包含 `id`、`count` 和可选 `components` 的复合标签。空槽位为空字节。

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

插件在 `plugin.toml` 中申请 `events` 和 `world_write` 能力，这些能力在申请后即授予。

## 玩家物品栏 {#player-inventories}

玩家的物品栏有 41 个槽位：0 到 8 为快捷栏，9 到 35 为其余部分，36 到 39 依次为脚、腿、胸和头，40 为副手。`player_inventory` 返回的句柄在本次调用的剩余时间内有效。写入会排入队列，在处理函数返回时按顺序应用，同一调用中之后的读取已能看到这些写入。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `player_inventory(player)` | 玩家的物品栏。 | `out_of_region`、`stale_handle`。 |
| `inventory_size(inventory)` | 槽位数，即 41。 | 句柄来自其他调用或玩家已离开时返回 `stale_handle`。`out_of_region`。 |
| `inventory_get(inventory, slot)` | 槽位中的堆叠，格式为 NBT；空槽位为空字节。 | 槽位超过 40 时返回 `bad_argument`。`stale_handle`、`out_of_region`。 |
| `inventory_set(inventory, slot, item)` | 将堆叠放入槽位，传入空字节时清空该槽位。需要 `world_write`。 | 槽位超过 40、堆叠没有字符串类型的 `id`，或组件与其编解码器不匹配时返回 `bad_argument`。`item` 不是 NBT 时返回 `bad_layout`。`stale_handle`、`out_of_region`。 |

## 物品和容器 {#items-and-containers}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `item_make(item, count, components)` | 用 `item`（物品的注册表条目）构建一个数量为 `count` 的堆叠，并带上 `components`：一个数据组件补丁复合标签，格式与堆叠的 `components` 相同，ID 前加 `!` 表示移除该组件；不带组件时传入空字节。以 NBT 形式返回该堆叠，格式与 `inventory_set` 接受的相同。堆叠按原版检查由命令物品参数构建的堆叠的方式检查：每个组件按其编解码器检查，数量须在 1 到物品的最大堆叠数量之间。 | 条目不是物品时返回 `bad_handle`。空气、数量不在 1 到最大堆叠数量之间、组件类型不存在、值不被其编解码器接受、插件组件只发送而不保存、`custom_data` 设置了 `"calcite:item"`、堆叠的 NBT 超过 2 MiB，或 `components` 不是复合标签时返回 `bad_argument`。`components` 不是 NBT 时返回 `bad_layout`。世界尚未加载注册表时（如在 `on_load` 中）返回 `wrong_phase`。 |
| `item_component(stack, component)` | 根据组件类型的注册表条目，以 NBT 形式返回堆叠的某个数据组件：堆叠自身的值，否则为物品的默认值。两者都没有时，或堆叠为空时，返回空字节。 | 条目不是组件类型时返回 `bad_handle`。堆叠无法读取为堆叠时返回 `bad_argument`。`stack` 不是 NBT 时返回 `bad_layout`。世界尚未加载注册表时返回 `wrong_phase`。 |
| `inventory_open_virtual(player, menu, title)` | 打开一个背后没有方块的容器界面，并返回其物品栏。参见[插件菜单](#plugin-menus)。需要 `virtual` 功能和权限。 | 条目不是菜单类型时返回 `bad_handle`。菜单类型不受支持，或标题不是文本组件时返回 `bad_argument`。标题不是 NBT 时返回 `bad_layout`。`out_of_region`、`stale_handle`。 |
| `inventory_close(inventory)` | 在调用返回时关闭插件菜单，如同玩家自己关闭一样。需要 `virtual` 功能和权限。 | 菜单已关闭或属于其他插件时返回 `stale_handle`。`out_of_region`。 |

## 插件菜单 {#plugin-menus}

`inventory_open_virtual` 会打开一个背后没有方块的容器界面：一到六行的箱子（`minecraft:generic_9x1` 到 `minecraft:generic_9x6`）、发射器界面（`minecraft:generic_3x3`）或漏斗界面（`minecraft:hopper`）。插件可以用它制作供玩家点击的物品菜单，比如商店或墓地列表。界面在调用返回时打开，会先关闭玩家已打开的界面，标题是一个 NBT 文本组件。

菜单的槽位初始为空，归插件所有。返回的句柄在菜单打开期间一直有效，因此插件可以保存它，并在玩家所在区域的后续任何调用中修改菜单：`inventory_size` 返回槽位数，`inventory_get` 读取某个槽位，`inventory_set` 修改某个槽位，并在调用返回时发送给玩家。只有打开菜单的插件可以使用这个句柄。

菜单中的每次点击都会触发 `inventory_click`，其 `inventory` 为菜单的句柄，`slot` 先计菜单的槽位，再计玩家的 36 个槽位。未被取消的点击会像在箱子里一样移动物品，插件可以在槽位中看到结果。取消点击会把菜单和光标按原样重新发给玩家。制作按钮的插件会取消所有点击，并根据被点击的槽位执行操作。插件被禁用或卸载后，它的菜单会关闭。

无论因何关闭（玩家关闭、`inventory_close`、打开了其他界面、死亡或离开），菜单关闭时都会触发 `container_close`。处理器仍可读取槽位，但对槽位的修改会被丢弃。留在菜单里的物品不会去往任何地方；允许玩家放入物品的插件应在这里取回它们。玩家光标上拿着的物品会像任何容器一样回到其物品栏。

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

该插件请求 `commands`、`events`、`virtual` 和 `world_write`。

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

参考文档（英文）：[inventory](../../../../../docs/plugins/api/inventory.md)。
