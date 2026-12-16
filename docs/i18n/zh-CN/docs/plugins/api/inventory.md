---
title: 物品栏和物品
description: calcite_v1 物品栏组中的函数。
---

# 物品栏和物品

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

通过句柄访问物品栏、虚拟容器和 NBT 格式的物品堆。

## inventory_size

获取物品栏的槽位数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |

返回数量。 槽位数。

## inventory_get

槽位中的物品堆。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 物品栏。 |
| `slot` | `u32` | 槽位。 |

结果： `bytes`. NBT 格式的物品堆，空槽位返回空值。

## inventory_set

将物品堆放入槽位。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | 不绑定协议版本 |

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

在调用返回时打开不关联任何方块的容器界面，并关闭玩家已打开的界面。其槽位初始为空，归插件所有：界面打开期间，任何调用都可以用 `inventory_get`、`inventory_set` 和 `inventory_size` 操作它们。每次点击都会带着此句柄发送给 `inventory_click`；未被取消的点击会像在箱子里一样移动物品。界面关闭时触发 `container_close`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | 菜单类型：`minecraft:generic_9x1` 到 `minecraft:generic_9x6`、`minecraft:generic_3x3` 或 `minecraft:hopper`。 |
| `title` | `bytes` | 采用 NBT 文本组件的标题。 |

结果： [`handle:inventory`](README.md#handles). 菜单的物品栏，在关闭前有效。

## item_make

构建物品堆，并使用相应编解码器验证其数据组件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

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
| 73 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 格式的物品堆。 |
| `component` | [`handle:registry_entry`](README.md#handles) | 数据组件类型。 |

结果： `bytes`. NBT 格式的组件值；物品堆没有该组件时返回空值。

## inventory_close

在调用返回时关闭 `inventory_open_virtual` 打开的菜单，如同玩家自己关闭一样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_close(uint64_t ctx, uint64_t inventory);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | 菜单的物品栏。 |

成功时返回 0。
