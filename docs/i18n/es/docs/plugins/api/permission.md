---
title: Permissions
description: The calcite_v1 functions in the permission group.
---

# Permissions

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Permission nodes with defaults by op level, and checking them.

## permission_register

Registers a permission node with its default.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, solo durante la carga | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `node` | `str` | The node, such as `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Who has it by default. |

Devuelve 0 si la operación se completa correctamente.

## permission_check

Whether a player has a permission node, asking the permission provider if one is claimed.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `node` | `str` | The node. |

Devuelve 1 si se cumple la condición y 0 si no.
