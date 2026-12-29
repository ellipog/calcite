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
| 299 | 1.20 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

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

## player_set_permissions

Da permisos a un jugador o se los quita, digan lo que digan su nivel, los valores por defecto y el proveedor de permisos, como hacen los adjuntos de Bukkit. Los permisos indicados son todo lo que el plugin dice de ese jugador desde ahora: un compuesto vacío retira lo que dijo antes. Si varios plugins dicen algo del mismo permiso, decide el último que llamó. Vale hasta que el jugador se va o el plugin se desactiva o se recarga. También cuenta para los comandos de Minecraft, con los nombres que tienen en Paper: `minecraft.command.op` permite que alguien que no es operador ejecute `/op` y se haga operador. Con `require-trusted-plugins=true`, dar los comandos de Minecraft requiere además `session_op`, y quitarlos no.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `nodes` | `bytes` | Un compuesto NBT con un byte por permiso, hasta 4096: 1 si el jugador lo tiene, 0 si no. |

Devuelve 0 si la operación se completa correctamente.

## permission_answers

Hace que el servidor pregunte al plugin si un jugador tiene un nodo de permiso del que no dijo nada con `player_set_permissions`, o que deje de preguntar. Se le pregunta en una llamada de tipo `provider` con el destino vacío: la entrada es la operación, 0, como `u32`, el identificador del jugador como `u64` y el nodo, y la salida un byte, 1 si lo tiene, 0 si no y 2 si no opina. Solo espera la respuesta la comprobación de otro plugin en el ámbito global o server, nunca una en una región. La respuesta se guarda hasta que el plugin llama a `player_set_permissions` para ese jugador o a esta función. Si responden varios plugins, se pregunta al último que la llamó.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `on` | `bool` | Si hay que preguntarle. |

Devuelve 0 si la operación se completa correctamente.

## permission_nodes

Los nodos de permiso que registraron los plugins y los que necesitan sus comandos, para un plugin que dice quién los tiene. Un compuesto NBT: `version`, un long que cambia cuando se añade o se retira uno, y, salvo que sea `seen`, `nodes`, un compuesto con un byte por nodo, su `PermissionDefault`. Uno que ningún plugin registró tiene `op_level_4`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `seen` | `u64` | La versión que el plugin ya tiene, o 0. |

Resultado: `bytes`. Los nodos, un compuesto NBT.

## permission_set_default

Registra un nodo de permiso cuando el plugin ya se ha cargado, o cambia el valor predeterminado de uno que registró. Cuenta de inmediato, también para los comandos que ven los jugadores, y se deshace si la llamada falla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `node` | `str` | El nodo de permiso, por ejemplo `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quién tiene el permiso de forma predeterminada. |

Devuelve 0 si la operación se completa correctamente.
