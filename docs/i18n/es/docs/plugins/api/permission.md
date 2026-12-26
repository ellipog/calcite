---
title: Permisos
description: Registra nodos de permisos con un valor predeterminado para cada nivel de operador y comprueba si un jugador tiene uno.
---

# Permisos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Nodos de permiso con valores predeterminados según el nivel de operador y comprobación de permisos.

## permission_register

Registra un nodo de permiso con su concesión predeterminada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, solo durante la carga | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `node` | `str` | El nodo de permiso, por ejemplo `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quién tiene el permiso de forma predeterminada. |

Devuelve 0 si la operación se completa correctamente.

## permission_check

Comprueba si un jugador tiene un nodo de permiso. Si hay un proveedor de permisos asignado, lo consulta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `node` | `str` | El nodo de permiso. |

Devuelve 1 si se cumple la condición y 0 si no.

## permission_register_namespace

Fija el valor predeterminado de los nodos descendientes válidos, incluso los que se usan por primera vez tras la carga. Los nodos explícitos tienen prioridad, seguidos del espacio de nombres más específico. La decisión de conceder o denegar de un proveedor de permisos prevalece. El espacio de nombres se elimina al descargar el complemento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, solo durante la carga | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `prefix` | `str` | El ID del complemento o un nodo bajo ese ID, separado por puntos, como `homes.warps` para `homes.warps.spawn`. No incluye el propio prefijo, un punto final ni un comodín. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quién tiene los permisos descendientes de forma predeterminada. |

Devuelve 0 si la operación se completa correctamente.

## permission_check_default

Si un jugador tiene un nodo de permiso, como responde `permission_check`, pero con el valor por defecto de quien llama para un nodo que ningún plugin registró. Un plugin que crea nodos mientras funciona, como pueden hacer los de Bukkit, pasa el valor por defecto que le dio a cada uno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `node` | `str` | El nodo. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quién lo tiene cuando ningún plugin lo registró. |

Devuelve 1 si se cumple la condición y 0 si no.
