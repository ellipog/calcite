---
title: Inventories and items
description: The calcite_v1 functions in the inventory group.
---

# Inventories and items

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Inventories by handle, virtual containers, and item stacks as NBT.

## inventory_size

How many slots an inventory has.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |

返回数量。 How many slots it has.

## inventory_get

The item stack in a slot.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |

结果： `bytes`. The item stack as NBT, empty for an empty slot.

## inventory_set

Puts an item stack in a slot.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |
| `item` | `bytes` | The item stack as NBT, or empty to clear the slot. |

成功时返回 0。

## inventory_open_virtual

Opens a container screen backed by no block, whose clicks come to the plugin as `inventory_click` events.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `menu` | [`handle:registry_entry`](README.md#handles) | The menu type. |
| `title` | `bytes` | The title, as an NBT text component. |

结果： [`handle:inventory`](README.md#handles). The container's inventory.

## item_make

Builds an item stack, checking its data components against their codecs.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | The item. |
| `count` | `i32` | The stack size. |
| `components` | `bytes` | An NBT compound of data component patches, or empty. |

结果： `bytes`. The item stack as NBT.

## item_component

One data component of an item stack, with the item's default if the stack doesn't patch it.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `stack` | `bytes` | The item stack as NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | The data component type. |

结果： `bytes`. The component's value as NBT, empty if the stack has none.
