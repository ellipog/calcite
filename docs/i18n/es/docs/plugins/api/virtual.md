---
title: Virtual objects
description: The calcite_v1 functions in the virtual group.
---

# Virtual objects

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Packet-only objects shown to chosen players.

## virtual_create

Creates a packet-only object, shown to no one yet.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | What it is. |
| `spec` | `bytes` | Its contents as an NBT compound, in the shape the virtual objects guide gives for its kind. |

Resultado: [`handle:virtual_object`](README.md#handles). The object.

## virtual_update

Changes a packet-only object, resending it to the players who see it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `spec` | `bytes` | The changed fields, as an NBT compound. |

Devuelve 0 si la operación se completa correctamente.

## virtual_show

Shows a packet-only object to a player.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Devuelve 0 si la operación se completa correctamente.

## virtual_hide

Hides a packet-only object from a player.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Devuelve 0 si la operación se completa correctamente.

## virtual_destroy

Destroys a packet-only object, removing it from every player who sees it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |

Devuelve 0 si la operación se completa correctamente.
