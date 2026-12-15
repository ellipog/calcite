---
title: Blocks and chunks
description: The calcite_v1 functions in the block group.
---

# Blocks and chunks

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Block states one at a time and in bulk boxes and chunk sections, and block entity NBT.

## block_get

The block state at a position, from the world as it is while the call runs. In `mob_ai`'s `sense` that's as it is before any entity moves this tick, in `act` as it is when the mob's turn begins, with what the turns before it changed, in `goal` as it is at that point of the mob's turn, and in `combat` as it is at the hit. What `block_set` and `blocks_write` set isn't there yet: it's set when the step that made the call ends. Above and below the world it's `minecraft:void_air`, as in vanilla. Returns `out_of_region` for another world or a position outside the calling region, `not_found` where its chunk isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | The position, in this region. |

Resultado: `u32`. The runtime block-state ID.

## block_set

Sets the block state at a position, as vanilla's `setBlock` does with `flags`, when the step that made the call ends, and only if the call succeeds: one that returns an error, faults or runs out of time sets nothing. A step's calls set their blocks in the order they made them, so neither the call nor the handlers after it in the step read them back. Returns `out_of_region` for another world or a position outside the calling region, `bad_argument` for a position above or below the world, a state that isn't one or an unknown flag, `not_found` where its chunk isn't fully loaded, `budget_exceeded` past 32,768 blocks in one call, its services' included, and `wrong_phase` in a `mob_ai`, `combat` or `block_rules` call or a permission provider's call.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | The position, in this region. |
| `state` | `u32` | The runtime block-state ID. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | How it's applied. |

Devuelve 0 si la operación se completa correctamente.

## blocks_read

Every block state in a box, in one call, each block as `block_get` reads it. A box holds at most 4,096 blocks, such as a 16 by 16 by 16 cube; a bigger one, or one with a side the wrong way round, returns `bad_argument`. Returns `out_of_region` for another world or where a chunk the box is in is outside the calling region, `not_found`, with nothing read, where one isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | The box, in this region. |

Resultado: `bytes`. One little-endian `u32` state per block, in Y, then Z, then X order.

## blocks_write

Sets every block state in a box, in one call, each as `block_set` sets it, in Y, then Z, then X order. A box holds at most 4,096 blocks, as `blocks_read` reads; a bigger one, one with a side the wrong way round, or states that aren't 4 bytes a block return `bad_argument`. Any refusal `block_set` gives a block refuses the whole box, and nothing is set.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | The box, in this region. |
| `states` | `bytes` | One little-endian `u32` state per block, in Y, then Z, then X order. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | How they're applied. |

Devuelve 0 si la operación se completa correctamente.

## block_entity_nbt_read

A block entity's NBT, as `/data get block` shows it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | The position, in this region. |

Resultado: `bytes`. The NBT compound.

## block_entity_nbt_merge

Merges NBT into a block entity, as `/data merge block` does, and syncs it to clients.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | The position, in this region. |
| `nbt` | `bytes` | The NBT compound to merge. |

Devuelve 0 si la operación se completa correctamente.

## chunk_section_read

A whole chunk section's block states and biomes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `chunk_x` | `i32` | The chunk's X, in this region. |
| `section_y` | `i32` | The section's Y index. |
| `chunk_z` | `i32` | The chunk's Z, in this region. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). The section.

## chunk_section_write

Replaces a whole chunk section's block states and biomes, relighting it and resending it to clients.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `chunk_x` | `i32` | The chunk's X, in this region. |
| `section_y` | `i32` | The section's Y index. |
| `chunk_z` | `i32` | The chunk's Z, in this region. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | The new contents. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | How it's applied. |

Devuelve 0 si la operación se completa correctamente.

## chunk_at

The chunk at chunk coordinates, for chunk data and chunk tasks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `chunk_x` | `i32` | The chunk's X, in this region. |
| `chunk_z` | `i32` | The chunk's Z, in this region. |

Resultado: [`handle:chunk`](README.md#handles). The chunk.

## chunk_nbt_read

A chunk's NBT as Anvil saves it, in a scratch buffer.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | The chunk, in this region. |

Resultado: [`handle:scratch`](README.md#handles). The buffer holding the NBT compound.

## container_set_loot_table

Establece la tabla de botín aún sin sortear y la semilla de un bloque contenedor cargado en esta región. Tras una llamada exitosa, cambia los datos de la entidad de bloque en el orden de escritura de bloques y reemplaza los objetos almacenados. El botín se genera normalmente en el primer acceso. En la misma llamada se puede colocar primero el contenedor con `block_set`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | El mundo de esta región. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | La posición del bloque contenedor que admite botín. |
| `table` | `str` | El ID de recurso de la tabla de botín. Si se omite el espacio de nombres, se usa `minecraft`. |
| `seed` | `i64` | La semilla, o cero para usar la fuente aleatoria normal. |

Devuelve 0 si la operación se completa correctamente.
