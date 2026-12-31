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

## permission_list

Enumera los permisos registrados por los plugins, incluso antes de que se consulten por primera vez. Primero aparecen los nodos explícitos y luego los espacios de nombres, cada grupo ordenado por nombre. Un nombre registrado de ambas formas aparece dos veces. Lee todas las páginas en un mismo callback. La función no comprueba los permisos de ningún jugador ni consulta a ningún proveedor. Mientras se cargan los plugins, la lista solo contiene lo registrado hasta ese momento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `in_namespaces` | `bool` | Empieza con false. Para la página siguiente, indica si la última fila era un espacio de nombres. |
| `after` | `str` | Empieza con una cadena vacía. Para la página siguiente, pasa el último nombre recibido. La lectura comienza después de ese nombre. Si la cadena no está vacía, debe ser un nodo de permiso válido. |
| `limit` | `u32` | Número máximo de filas que se devuelven, de 1 a 128. Si el límite o el nombre no son válidos, la función devuelve `bad_argument`. |

Resultado: `bytes`. Dos valores `u32` en orden little-endian indican el total de ambos tipos y el número de filas de esta página. Cada fila empieza con un `u16` en orden little-endian, el número de bytes del resto de la fila. Después vienen un byte para el tipo (0 para un nodo, 1 para un espacio de nombres), un byte para el valor declarado de `PermissionDefault` y dos valores `u16` en orden little-endian con las longitudes en bytes del nombre y del ID del plugin que lo registró. A continuación aparecen las dos cadenas UTF-8 en ese orden. Omite lo que una fila tenga después y las filas de otro tipo, ya que las versiones posteriores pueden añadir ambas cosas. Una página vacía indica el fin de la lista.
