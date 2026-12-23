---
title: ID con espacio de nombres
description: Funciones de calcite_v1 del grupo id.
---

# ID con espacio de nombres

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Los ID con espacio de nombres se resuelven a identificadores de ejecución durante la carga. Así, los plugins compilados no incorporan los ID numéricos de vanilla y siguen funcionando tras actualizar Minecraft sin recompilarlos.

## id_resolve

Resuelve un ID con espacio de nombres en un registro de vanilla o de un plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | El registro. |
| `name` | `str` | El ID, por ejemplo `minecraft:diamond_sword`. |

Resultado: [`handle:registry_entry`](README.md#handles). La entrada del registro.

## id_name

Obtiene el ID con espacio de nombres de una entrada del registro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | La entrada del registro. |

Resultado: `str`. El ID con espacio de nombres.

## id_in_tag

Si una entrada de un registro está en una etiqueta, tal como la definen ahora los paquetes de datos. Ninguna entrada está en una etiqueta que no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | La entrada del registro. |
| `tag` | `str` | La etiqueta, por ejemplo `minecraft:logs`, sin el `#`. |

Devuelve 1 si se cumple la condición y 0 si no.

## block_state_resolve

Resuelve un estado de bloque escrito con la sintaxis de los comandos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `str` | El estado, por ejemplo `minecraft:chest[facing=north]`. Las propiedades omitidas toman sus valores por defecto. |

Resultado: `u32`. El ID de ejecución del estado de bloque, válido hasta que se detenga el servidor.

## block_state_name

Devuelve el estado de bloque como texto, con el bloque y todas sus propiedades.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | El ID de ejecución del estado de bloque. |

Resultado: `str`. El estado, por ejemplo `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## tag_entries

Las entradas de una etiqueta, tal como la definen ahora los paquetes de datos. `not_found` si no existe esa etiqueta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.21 | region, global, worldgen, net, storage, server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, uint32_t registry, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | El registro al que pertenece la etiqueta. |
| `tag` | `str` | La etiqueta, como `minecraft:logs`, sin el `#`. |

Resultado: `bytes`. Una lista NBT con el ID de cada una, en el orden de la etiqueta.
