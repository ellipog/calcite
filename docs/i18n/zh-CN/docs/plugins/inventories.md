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
| `item_make(item, count, components)` | 由物品、数量和数据组件补丁构建一个堆叠，并按编解码器检查组件。 | `unsupported`。 |
| `item_component(stack, component)` | 堆叠的某个数据组件；如果堆叠没有更改该组件，则为物品的默认值。 | `unsupported`。 |
| `inventory_open_virtual(player, menu, title)` | 打开一个背后没有方块的容器界面，并返回其物品栏。需要 `virtual` 功能和能力。 | `unsupported`。 |

宿主尚未实现：`item_make`、`item_component`、`inventory_open_virtual`。它们返回 `unsupported`。

在 `item_make` 可用之前，请像[玩家](players.md)中的示例那样，用 `std.nbt` 自行构建堆叠的 NBT。

参考文档（英文）：[inventory](../../../../../docs/plugins/api/inventory.md)。
