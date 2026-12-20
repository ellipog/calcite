---
title: Inventarios y objetos
description: Funciones de calcite_v1 del grupo de inventarios.
---

# Inventarios y objetos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Inventarios accesibles por identificador, contenedores virtuales y pilas de objetos en NBT.

## inventory_size

Obtiene el número de ranuras de un inventario.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |

Devuelve la cantidad. El número de ranuras.

## inventory_get

La pila de objetos de una ranura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |
| `slot` | `u32` | La ranura. |

Resultado: `bytes`. La pila de objetos como NBT, vacía si la ranura está vacía.

## inventory_set

Coloca una pila de objetos en una ranura.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario. |
| `slot` | `u32` | La ranura. |
| `item` | `bytes` | La pila de objetos como NBT, o un valor vacío para vaciar la ranura. |

Devuelve 0 si la operación se completa correctamente.

## inventory_open_virtual

Pone en cola una pantalla de cofre, yunque o tolva sin bloque asociado. Los clics emiten `inventory_click` sin mover objetos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `menu` | [`handle:registry_entry`](README.md#handles) | El tipo de menú. |
| `title` | `bytes` | El título como componente de texto NBT. |

Resultado: [`handle:inventory`](README.md#handles). El inventario del contenedor, modificable durante la llamada actual.

## item_make

Construye una pila de objetos y valida sus componentes de datos con sus códecs.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | El objeto. |
| `count` | `i32` | La cantidad de objetos en la pila. |
| `components` | `bytes` | Un compuesto NBT con los cambios de los componentes de datos, o un valor vacío. |

Resultado: `bytes`. La pila de objetos como NBT.

## item_component

Obtiene un componente de datos de una pila. Si la pila no lo modifica, se usa el valor predeterminado del objeto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `stack` | `bytes` | La pila de objetos como NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | El tipo de componente de datos. |

Resultado: `bytes`. El valor del componente como NBT, vacío si la pila no lo tiene.

## inventory_track_virtual

Inicia el seguimiento de un menú virtual pendiente una sola vez durante la llamada que lo abre. Solo el propietario recibe notificaciones de `virtual_menu`. Espera a `opened` antes de editar o cerrar la vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | El inventario devuelto por `inventory_open_virtual`. |
| `key` | `i64` | Un número mayor o igual que cero elegido por el plugin. |

Resultado: `i64`. Un número de vista positivo para este jugador, válido solo durante la ejecución actual del servidor.

## inventory_edit_virtual

Edita una copia de las ranuras visibles de tu menú abierto. Los cambios se aplican juntos si la llamada se completa correctamente y sigue abierta la misma vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que está viendo el menú en esta región. |
| `view` | `i64` | El número de vista que devolvió `inventory_track_virtual`. |

Resultado: [`handle:inventory`](README.md#handles). Una copia editable válida solo durante esta llamada. Escribir con `inventory_set` requiere `world_write`.

## inventory_close_virtual

Solicita el cierre de tu menú abierto. Solo se cierra tras una llamada correcta si sigue abierta la misma vista.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que está viendo el menú en esta región. |
| `view` | `i64` | El número de vista que devolvió `inventory_track_virtual`. |

Devuelve 0 si la operación se completa correctamente.
