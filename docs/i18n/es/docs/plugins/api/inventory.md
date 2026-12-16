---
title: Inventories and items
description: The calcite_v1 functions in the inventory group.
---

# Inventories and items

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Inventories by handle, virtual containers, and item stacks as NBT.

## inventory_size

How many slots an inventory has.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |

Devuelve la cantidad. How many slots it has.

## inventory_get

The item stack in a slot.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |

Resultado: `bytes`. The item stack as NBT, empty for an empty slot.

## inventory_set

Puts an item stack in a slot.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | The inventory. |
| `slot` | `u32` | The slot. |
| `item` | `bytes` | The item stack as NBT, or empty to clear the slot. |

Devuelve 0 si la operación se completa correctamente.

## inventory_open_virtual

Opens a container screen backed by no block, whose clicks come to the plugin as `inventory_click` events.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `menu` | [`handle:registry_entry`](README.md#handles) | The menu type. |
| `title` | `bytes` | The title, as an NBT text component. |

Resultado: [`handle:inventory`](README.md#handles). The container's inventory.

## item_make

Builds an item stack, checking its data components against their codecs.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | The item. |
| `count` | `i32` | The stack size. |
| `components` | `bytes` | An NBT compound of data component patches, or empty. |

Resultado: `bytes`. The item stack as NBT.

## item_component

One data component of an item stack, with the item's default if the stack doesn't patch it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | The item stack as NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | The data component type. |

Resultado: `bytes`. The component's value as NBT, empty if the stack has none.
