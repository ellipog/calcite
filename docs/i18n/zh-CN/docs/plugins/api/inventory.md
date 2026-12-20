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

将不关联方块的箱子、铁砧或漏斗界面加入待打开队列。点击会触发 `inventory_click`，但不会移动物品。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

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
| 72 | 1.0 | region, global, worldgen, net, storage | 无 | `core` | 不绑定协议版本 |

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
| 73 | 1.0 | region, global, worldgen, net, storage | 无 | `core` | 不绑定协议版本 |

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
| 218 | 1.4 | region | `virtual` | `virtual` | 不绑定协议版本 |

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
| 219 | 1.4 | region | `virtual` | `virtual` | 不绑定协议版本 |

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
| 220 | 1.4 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 正在此区域查看菜单的玩家。 |
| `view` | `i64` | `inventory_track_virtual` 返回的视图编号。 |

成功时返回 0。
