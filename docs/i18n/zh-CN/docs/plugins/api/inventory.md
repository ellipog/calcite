---
title: 物品栏和物品
description: 读取和更改物品栏，创建物品，并打开没有对应方块的菜单。
---

# 物品栏和物品

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

通过句柄访问物品栏、虚拟容器和 NBT 格式的物品堆。

## inventory_size

获取物品栏的槽位数。如果插件声明了 API 1.174 或更高版本，对受跟踪菜单的编辑有一次写入失败后，读取该编辑会返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |

返回数量。 槽位数。

## inventory_get

槽位中的物品堆。如果插件声明了 API 1.174 或更高版本，对受跟踪菜单的编辑有一次写入失败后，读取该编辑会返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |
| `slot` | `u32` | 槽位。 |

结果： `bytes`. NBT 格式的物品堆，空槽位返回空值。

## inventory_set

将物品堆放入槽位。对只读快照（例如 `inventory_click` 的快照）返回 `denied`；同一次调用中已调用过 `player_drop_slot`、`player_drop_stack`、`player_grant_items` 或 `player_item_transaction` 时，对玩家的物品栏返回 `conflict`。在 `item_damage`、`item_mend`、`projectile_prepare`、`projectile_launch`、`projectile_fired` 和 `player_advancement_awarded` 中对该玩家的物品栏操作也会返回 `conflict`，包括这些事件调用的服务和自定义事件。在带有 `follows = "paper"` 的插件运行时，`item_damage` 和 `item_mend` 允许此调用，但玩家即将吃完或喝完东西时除外。此时物品堆会在物品磨损或修复之前放入槽位；放进该物品自身槽位的物品堆会保持原样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |
| `slot` | `u32` | 槽位。 |
| `item` | `bytes` | NBT 格式的物品堆；传空值则清空槽位。 |

成功时返回 0。

## inventory_open_virtual

将不关联方块的箱子、铁砧或漏斗界面加入待打开队列。点击会触发 `inventory_click`，但不会移动物品。其他菜单类型返回 `unsupported`，在 `container_open` 或 `container_close` 处理程序中返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | 菜单类型。 |
| `title` | `bytes` | 采用 NBT 文本组件的标题。 |

结果： [`handle:inventory`](README.md#handles). 容器的物品栏，可在当前调用中写入。

## item_make

构建物品堆，并使用相应编解码器验证其数据组件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | 物品。 |
| `count` | `i32` | 堆叠数量。 |
| `components` | `bytes` | 包含数据组件改动的 NBT 复合标签，也可以为空。 |

结果： `bytes`. NBT 格式的物品堆。

## item_component

获取物品堆的一个数据组件。如果物品堆未覆盖该组件，则使用物品默认值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 格式的物品堆。 |
| `component` | [`handle:registry_entry`](README.md#handles) | 数据组件类型。 |

结果： `bytes`. NBT 格式的组件值；物品堆没有该组件时返回空值。

## inventory_track_virtual

在打开虚拟菜单的调用中，为待打开的菜单启用一次跟踪。只有菜单所有者会收到 `virtual_menu` 通知。请等到收到 `opened` 后再编辑或关闭视图。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | `inventory_open_virtual` 返回的物品栏。 |
| `key` | `i64` | 插件指定的非负数，可以为零。 |

结果： `i64`. 此玩家的正整数视图编号，仅在本次服务器运行期间有效。

## inventory_edit_virtual

编辑插件已打开菜单的显示槽位副本。调用成功且同一视图仍处于打开状态时，所有更改将一并生效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 正在此区域查看菜单的玩家。 |
| `view` | `i64` | `inventory_track_virtual` 返回的视图编号。 |

结果： [`handle:inventory`](README.md#handles). 仅在本次调用期间有效的可写副本。使用 `inventory_set` 写入需要 `world_write`。

## inventory_close_virtual

将关闭插件已打开菜单的请求加入队列。仅在调用成功且同一视图仍处于打开状态时关闭。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 正在此区域查看菜单的玩家。 |
| `view` | `i64` | `inventory_track_virtual` 返回的视图编号。 |

成功时返回 0。

## inventory_set_virtual_title

为正在跟踪的虚拟箱子暂存新标题。标题和槽位会同时更新，无需关闭界面。任一写入失败都会放弃整次编辑。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 本次调用中由 `inventory_edit_virtual` 返回的可编辑物品栏。 |
| `title` | `bytes` | 采用 NBT 文本组件的标题。 |

成功时返回 0。

## player_grant_sequence

读取本插件最近一次向区域命令发送者成功发放物品的序号。请在后续命令中确认，提交申请并不代表已经发放。序号仅在当前会话和服务器进程中有效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 发送此命令的玩家。 |

结果： `i64`. 首次发放前为零，之后为最近一次成功发放的序号。

## player_grant_items

申请将全部物品一次性放入发送者的快捷栏和背包共36格。空间不足时即使在创造模式也返回 denied。序号重复、跳号或槽位编辑冲突会返回 conflict。不会丢弃物品或更改装备。命令成功且其他改动完成后，只有会话、位置、所选槽位和背包内容仍相同时才会发放。错误回复会取消发放。请稍后检查 player_grant_sequence。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 发送此命令的玩家。 |
| `sequence` | `i64` | 从一开始的下一个序号。在同一会话中重试时请使用相同序号。 |
| `items` | `bytes` | 无名 NBT 列表，含1至36组有效物品，最多262144字节。各组不能超过自身堆叠上限。 |

成功时返回 0。

## player_item_lore

替换该插件在某位玩家背包和打开容器中的物品说明。按 custom_data 中的 calcite:lore 或物品 ID 匹配，仅限插件自己的命名空间。不修改存档，创造模式显示原文。插件重载或断开连接时清除。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域的玩家。 |
| `rows` | `bytes` | NBT 复合标签，最多 32 个 ID，每个 ID 最多 16 行，每行最多 256 个 UTF-8 字节，共 8192 字节。空列表隐藏说明，零字节清除全部覆盖。 |

成功时返回 0。

## inventory_set_virtual_interactive

在打开菜单的调用中，允许玩家在已跟踪的虚拟菜单里移动物品。`put` 和 `take` 中每个槽位各占一位，最低位对应槽位 0：一个槽位可以放入物品、取出物品、两者皆可，或保持锁定、当作按钮，对箱子接受的任何点击方式都有效。没有设置任何位时，它是按钮菜单，与不调用此函数相同。`inventory_click` 仍在点击之前触发，并可取消点击。物品移动后，`virtual_menu` 发送 `click`，没有移动任何物品的点击也会发送；关闭时发送 `closed`，并带有槽位中的物品。这些物品属于插件，因此插件应在每次点击时保存它们：关闭菜单只会归还光标上的物品。菜单未被跟踪时返回 `conflict`，铁砧返回 `unsupported`，有超出最后一个槽位的位时返回 `bad_argument`，菜单属于其他插件或已经打开时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | `inventory_open_virtual` 返回的物品栏。 |
| `put` | `u64` | 玩家可以放入物品的槽位。 |
| `take` | `u64` | 玩家可以取出物品的槽位。 |

成功时返回 0。

## crafting_transfer

在游戏阶段的自定义负载处理器中调用，将物品原子地移入玩家当前打开的原版工作台。只使用九个输入槽和主物品栏的 36 个槽。仅在完整摆放成功后更新物品栏并重新计算合成结果。若指定本插件的应答通道，则在应答末尾附加一个字节，成功为 1，拒绝为 0。移动之前会先触发 `recipe_book_place`，取消该事件即拒绝此次移动。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `moves` | `bytes` | 1 到 45 组三字节：来源槽（1 到 45）、目标输入槽（1 到 9）和每组所需的正数数量。 |
| `use_max` | `bool` | 摆放尽可能多的完整套数。 |
| `reply` | `str` | 可选的游戏阶段应答通道。 |
| `reply_prefix` | `bytes` | 结果前最多 128 字节。没有应答通道时留空。 |

成功时返回 0。

## player_item_sequence

读取此插件为该玩家最后提交的物品事务编号。请在之后的调用中确认。编号随物品栏一起保存。回执损坏时返回 bad_layout。已记录 1024 个插件 ID 时，新 ID 会得到 budget_exceeded。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本次调用可以访问其物品栏的玩家。 |

结果： `i64`. 首次事务前为零，之后为上次提交的编号。

## player_item_transaction

在发送者的区域命令中，或在首个将 handled 设为 true 的 player_use_item 处理器中，一起暂存物品替换和奖励。其他调用返回 wrong_phase。未指定所用槽位、槽位内容不变或请求无效时返回 bad_argument。只有空间不足时才返回 denied。物品堆已变、编号不符、槽位重复或存在冲突的写入（例如 after_use）时返回 conflict。NBT 格式错误或回执损坏时返回 bad_layout。超出回执或效果上限时返回 budget_exceeded。命令失败、取消使用或其他物品栏写入仍可能导致计划被丢弃，且不会另行通知。请稍后检查 player_item_sequence。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 命令发送者或使用物品的玩家。 |
| `sequence` | `i64` | 下一个编号，从一开始。重试时使用相同编号。 |
| `request` | `bytes` | 未命名的 NBT 复合标签，最多 262144 字节，before 和 after 都计入上限。changes 列表指定 1 到 41 个互不重复的槽位。每行包含 Int 类型的 slot 以及可选的 before 和 after 物品堆。省略物品堆表示空槽。可选的 give 列表在替换后添加 1 到 36 堆物品。命令可以只发送 give。 |

成功时返回 0。

## item_crafting_remainder

返回一份原料通常会在合成栏中留下的物品。留下的数量是一个，带有默认组件。 没有剩余物品或该物品不可用时返回 `not_found`。条目无效、物品已停用或条目属于其他注册表时返回 `bad_handle`。加载期间或物品注册表尚未就绪时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | 原料的物品注册表条目。 |

结果： [`handle:registry_entry`](README.md#handles). 剩余物品的注册表条目。

## item_potion

读取物品堆叠的药水内容、生效前的基础效果和显示颜色。不会施加效果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 格式的物品堆叠。 |

结果： `bytes`. NBT 复合标签，包含已保存的 `contents`、列表 `base_effects` 和 32 位整数 `color`。每个效果都有 `id`。`duration`（单位为刻，-1 表示永久）或 `amplifier` 缺失时为 0，`ambient` 缺失时为 false，`show_particles` 缺失时为 true，`show_icon` 缺失时与 `show_particles` 相同。`amplifier` 是一个字节，应按无符号数读取，范围为 0 到 255。组件缺失或物品堆叠为空时返回空字节串。

## trade_price

按交易菜单的规则计算第一项费用。不修改交易、库存或玩家。加载期间或物品注册表就绪前返回 `wrong_phase`，交易或顾客参数无效时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `offer` | `bytes` | 交易提供方的无名 NBT 列表，只能包含一项交易，最大 1 MiB。 |
| `villager` | `bool` | 是否为村民的顾客重新计算特殊价格。false 表示使用保存的值。 |
| `reputation` | `i32` | 顾客在该村民处的声望。使用保存的价格时填 0。 |
| `hero` | `i32` | 村庄英雄效果的增幅值为 0 到 255，无效果时填 -1。使用保存的价格时填 -1。 |

结果： `i32`. 第一项费用的物品数量，最少为 1，最多为堆叠上限。

## enchantment_conflicts

检查两个附魔是否相同，或其中一个是否排斥另一个。加载期间返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | 第一个附魔。 |
| `second` | [`handle:registry_entry`](README.md#handles) | 第二个附魔。 |

是则返回 1，否则返回 0。

## enchantment_supports

检查当前规则是否允许在此物品类型上使用该附魔。加载期间返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | 要检查的附魔。 |
| `item` | [`handle:registry_entry`](README.md#handles) | 物品类型。 |
| `primary` | `bool` | 同时要求该物品属于按等级选择附魔时的首选物品。 |

是则返回 1，否则返回 0。

## item_enchantment_preview

选择附魔，不应用结果，也不使用玩家的种子。忽略现有等级。加载期间返回 `wrong_phase`，标签不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | 以 NBT 表示的非空物品堆，包含对 `enchantable` 的修改。 |
| `cost` | `i32` | 随机调整前需要的等级数，范围为 1 到 238609311。 |
| `seed` | `i64` | 用于新建传统随机数源的种子。 |
| `tag` | `str` | 不带 `#` 的附魔标签。空字符串表示所有附魔。 |

结果： `bytes`. 按选取顺序排列的 NBT 列表。每个复合标签都包含字符串类型的 `id` 和 Int 类型的 `level`。如果没有符合条件的附魔，列表为空。

## item_defaults

物品类型已注册的默认值，尚未应用物品堆的覆盖或移除操作。在加载回调中调用会返回 `wrong_phase`，重新加载插件时的 `on_load` 也不例外。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | 物品类型。 |

结果： `bytes`. 以完整组件 ID 为键的二进制 NBT 复合标签。

## player_drop_slot

暂存一次从命令发送者的物品栏丢出物品的请求。槽位为空时返回 `not_found`。同一次调用中再次请求丢出物品，或同时发放物品、执行物品事务或写入发送者的物品栏，无论先后顺序，都返回 `conflict`。对命令发送者以外的玩家以及绑定的物品返回 `denied`；命令在另一次丢出或物品栏更改过程中运行时返回 `wrong_phase`；玩家正在离开时返回 `stale_handle`；物品堆对本次调用过大时返回 `budget_exceeded`。即使命令执行成功，也要等 `item_drop` 和 `entity_spawn` 都允许后才会丢出物品。如果调用之后发送者移动了位置，更换了世界、游戏模式或选中的槽位，或者打开或关闭了菜单，即使是命令自身造成的，也会以 `changed` 拒绝。参见 `player_drop_result`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 执行此命令的玩家。 |
| `request` | `i64` | 插件选定的正数，用于匹配结果。重复使用同一个数仍可能再次丢出物品。 |
| `slot` | `u32` | 物品栏槽位编号，范围为 0 到 40，包含盔甲和副手槽位。 |
| `amount` | `i32` | 要取出的数量，至少为一个，最多取出槽位中的现有数量。修改准备丢出的物品不会改变这个数量。 |
| `scatter` | `bool` | 为 true 时向随机方向抛出物品。为 false 时朝玩家注视的方向抛出。 |

成功时返回 0。

## player_drop_stack

暂存一次让命令发送者丢出新物品堆的请求，不从物品栏取出物品。与 `player_drop_slot` 共用次数限制，并接受相同的检查。调用成功只表示请求已排队。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 执行此命令的玩家。 |
| `request` | `i64` | 插件选定的正数，用于匹配结果。重复使用同一个数仍可能再次丢出物品。 |
| `stack` | `bytes` | 一个未命名的物品复合标签，最多 262144 字节。物品数量不能超过该物品的堆叠上限。 |
| `scatter` | `bool` | 为 true 时向随机方向抛出物品。为 false 时朝玩家注视的方向抛出。 |

成功时返回 0。

## item_compost_chance

物品堆中的单个物品为堆肥桶增加一层的概率，范围为 0 到 1。取决于物品堆的 `compostable` 组件和已加载的数据包。达到 7 层的堆肥桶不再接受任何物品，因此概率为 0。物品堆为空或堆肥桶不接受该物品时返回 `not_found`。数据包让概率取决于堆肥桶方块状态以外的因素时返回 `unsupported`。物品堆或状态无效时返回 `bad_argument`。加载期间返回 `wrong_phase`。NBT 格式错误或末尾有多余字节时返回 `bad_layout`。只接受堆肥桶的方块状态。算术运算和需要超过 256 步提供器求值的规则也会返回 `unsupported`。具名谓词、上下限或次数本身也要抽取的 `uniform` 或 `binomial`，以及 `p` 不是普通数字的 `binomial` 也一样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 格式的物品堆。 |
| `state` | `u32` | 堆肥桶的方块状态。在原版中，空堆肥桶总能得到第一层。 |

结果： `f64`. 概率。堆肥桶接受但永远不会增加层数的物品也是 0。

## item_parse

读取以命令写法表示的物品，例如 `minecraft:stick[max_stack_size=5]`。其后的内容不会读取。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `str` | 文本。 |

结果： `bytes`. NBT compound：`item`，数量为一的物品堆；`read`，它占用文本的多少个 UTF-16 单元；无法读取时则为 `error`，以英文说明问题，措辞与命令相同。

## menu_info

玩家打开的菜单，包含本次调用对它的更改。玩家自己的物品栏也算一个，编号为 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： `bytes`. 一个 NBT 复合标签：`number`，每次打开都不同；`id`，数据包使用的容器 ID，玩家自己的为 0；`last_id`，该玩家的菜单上一次使用的 ID，下一个紧随其后，从 1 到 100；`menu`，菜单类型的 ID，玩家自己的为 `inventory`，动物的为 `mount`；`size`，玩家自己栏位上方的栏位数；`slots`，全部栏位数；以及 `title`。有则包含：`container`，插件自己的容器；方块的 `world` 和 `pos`；`entity`；`of`，方块或实体类型的 ID；`name`，铁砧中输入的文字；以及 `offers`，商人出售的内容。如果菜单关闭时其中的物品留在菜单里而不是还给玩家，`keeps` 为 1。

## inventory_find

任何拥有物品栏的对象的物品栏。放入的内容在调用返回时生效。没有则返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `holder` | `bytes` | 一个 NBT 复合标签，包含以下之一的句柄：`player`；玩家的 `ender_chest`；玩家的 `menu`，包含其打开的菜单的所有栏位，光标在最后；`quiet_menu`，栏位相同，但工作台不会用放入的物品做出任何东西；`entity`；实体的 `equipment`，从主手到鞍共 8 个栏位；或 `quiet_equipment`，栏位相同，但装备时没有声音。或者 `container`，本插件自己的、有人打开着的容器的编号；或者 `block`，它的位置，并附上它的 `world`。 |

结果： [`handle:inventory`](README.md#handles). 物品栏，仅限本次调用。

## inventory_read

一次读取物品栏的所有栏位。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |

结果： `bytes`. 一个 NBT 列表，每个栏位一个物品堆，空栏位为空的复合标签。

## menu_open

在调用返回时为玩家打开菜单，除非 `container_open` 处理程序取消它。点击会像其他菜单一样移动其中的物品。打开同一容器的玩家共享它，最后一人关闭后它就消失。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `menu` | `str` | 菜单类型的 ID，留空则由方块或实体决定。 |
| `title` | `bytes` | 标题，NBT 文本组件，留空则用它自己的。 |
| `over` | `bytes` | 它显示的内容，与 `inventory_find` 相同：`player`、`ender_chest`、`entity`、`block` 或 `container`，新容器可用插件自选的任意编号。对铁砧这类自行工作的菜单则留空。`station`，玩家所在世界中的一个位置，表示在该方块处打开同样的菜单，除非 `stay` 为 1，否则离开那里就会关闭。`keep` 为 1 时，菜单自身栏位里的东西仍归插件所有，关闭时不会还给玩家。`id` 为 1 到 100 之间的数，表示它使用的容器 ID，而不是下一个。`offers`，与 `menu_set_offers` 所用相同的列表，表示出售这些交易的商人菜单。 |
| `items` | `bytes` | 新容器或自行工作的菜单一开始包含的物品，格式与 `inventory_read` 给出的相同，留空则什么都没有。 |

结果： `i64`. 菜单的编号，打开后 `menu_info` 会给出它。

## menu_close

在调用返回时关闭玩家打开的菜单。如果没有打开的菜单，则关闭屏幕上玩家自己的物品栏。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

成功时返回 0。

## menu_set_title

更改玩家打开的菜单的标题，并重新发送给玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `title` | `bytes` | 标题，NBT 文本组件。 |

成功时返回 0。

## menu_refresh

把玩家物品栏和所打开菜单中的全部内容重新发送给玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

成功时返回 0。

## menu_property

菜单除物品外显示的数值之一，例如熔炉箭头的进度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `property` | `i32` | 它的位置，与协议中相同。铁砧另有三个：1 是修复消耗的物品数量，2 是被视为过于昂贵的最低花费，3 是附魔能否超过其最高等级。 |

结果： `i32`. 数值，如果菜单在那里没有则为 0。

## menu_set_property

更改其中一个数值。在会保存它的菜单中，例如铁砧的花费、讲台的页码、信标的效果或合成器的栏位，它会真正生效。在其他菜单中只有玩家能看到，直到服务器下次发送自己的数值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `property` | `i32` | 它的位置，与 `menu_property` 中相同。 |
| `value` | `i32` | 数值。 |

成功时返回 0。

## container_revision

说明本插件的某个容器是否有变化，而无需读取它。没有人打开它时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `container` | `i64` | 它的编号。 |

结果： `i64`. 每次变化都会增大的数字。

## item_upgrade

把旧版 Minecraft 保存的物品堆转换为当前版本保存的形式。无法读取时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | `bytes` | NBT 形式的物品堆，采用该版本的结构。 |
| `version` | `i32` | 该版本的数据版本，例如 1.20.4 为 3700。 |

结果： `bytes`. NBT 形式的物品堆。

## menu_set_offers

更改商人菜单出售的内容，仅限插件用 `offers` 打开的菜单。其他菜单返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `offers` | `bytes` | 一个 NBT 交易列表，每项与村民保存的格式相同。 |
| `show` | `bool` | 玩家是否立即看到。无论如何，付款都会按它们检查。 |

成功时返回 0。

## item_to_packet

物品堆在发给客户端的数据包中的形式，供插件自己编写数据包时使用：先是数量，若不为 0，则接着是物品的编号和它另外带有的内容。无法读取时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | `bytes` | NBT 形式的物品堆，没有物品则为零字节。 |

结果： `bytes`. 它在数据包中的字节。

## item_from_packet

发给客户端的数据包中某个位置的物品堆。那里没有物品堆时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | 数据包从该物品堆开始的字节，其后可以还有别的内容。 |

结果： `bytes`. 一个 NBT 复合标签：`item` 是 NBT 形式的物品堆，没有物品时省略；`size` 是它占用的字节数。

## menu_leave

在调用返回时关闭玩家打开的菜单，但不通知其客户端。客户端会继续显示该菜单，直到另一个菜单取而代之，因此鼠标指针保持原位，或者直到 `menu_close`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

成功时返回 0。
