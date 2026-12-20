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
| `inventory_open_virtual(player, menu, title)` | 打开一个背后没有方块的容器界面，并返回其物品栏。需要 `virtual` 功能和能力。 | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

支持箱子菜单（`minecraft:generic_9x1` 至 `minecraft:generic_9x6`）、`minecraft:anvil` 和 `minecraft:hopper`。使用返回的句柄在打开菜单的调用中填充槽位。`inventory_click` 提供只读快照。点击不会移动菜单或玩家的物品；关闭时会还原光标。

在虚拟菜单中，只有窗口和菜单状态都与当前值匹配时才会触发 `inventory_click`。如果第二次点击仍使用第一次点击前的状态，Calcite 会重新发送菜单内容和光标上的物品，不会再次调用事件处理函数。

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## 不重新打开箱子就能更改标题

为已跟踪的虚拟箱子翻页时，在同一次回调中把 `inventory_edit_virtual` 返回的编辑句柄传给 `inventory_set_virtual_title`，并用同一句柄更新槽位。任何一次写入失败都会放弃整次编辑。

## 发放完整礼包

在玩家所在区域执行领取礼包的命令时，先读取 `player_grant_sequence`，再把下一个序号传给 `player_grant_items`。背包放不下整个礼包时不会发放任何物品。等下次执行命令时再次核对序号，再将礼包标记为已领取。

参考文档（英文）：[inventory](../../../../../docs/plugins/api/inventory.md)。
