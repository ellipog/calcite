---
title: Inventories and items
description: The calcite_v1 functions in the inventory group.
---

# Inventories and items

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Inventories by handle, virtual containers, and item stacks as NBT.

## inventory_size

How many slots an inventory has.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |

件数を返します。 How many slots it has.

## inventory_get

The item stack in a slot.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |

結果: `bytes`. The item stack as NBT, empty for an empty slot.

## inventory_set

Puts an item stack in a slot.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |
| `item` | `bytes` | The item stack as NBT, or empty to clear the slot. |

成功時は 0 を返します。

## inventory_open_virtual

Opens a container screen backed by no block, whose clicks come to the plugin as `inventory_click` events.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `menu` | [`handle:registry_entry`](README.md#handles) | The menu type. |
| `title` | `bytes` | The title, as an NBT text component. |

結果: [`handle:inventory`](README.md#handles). The container's inventory.

## item_make

Builds an item stack, checking its data components against their codecs.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | The item. |
| `count` | `i32` | The stack size. |
| `components` | `bytes` | An NBT compound of data component patches, or empty. |

結果: `bytes`. The item stack as NBT.

## item_component

One data component of an item stack, with the item's default if the stack doesn't patch it.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | The item stack as NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | The data component type. |

結果: `bytes`. The component's value as NBT, empty if the stack has none.
