---
title: Worldgen
description: The calcite_v1 functions in the worldgen group.
---

# Worldgen

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context.

## worldgen_stage

The chunk and stage this worldgen invocation works on.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:StageInfo`](types.md#stageinfo). The stage.

## worldgen_seed

The seed for this chunk stage, from the world seed, the plugin's ID, the chunk and the stage.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. The seed.

## worldgen_section_read

A section of the chunk being generated.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). The section as earlier stages left it.

## worldgen_section_write

Replaces a section of the chunk being generated.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | The new contents. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_heightmap_write

Replaces one of the chunk's heightmaps, for generators that know their heights.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |
| `heights` | `bytes` | 256 little-endian `i32` heights, at index `z * 16 + x`. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_add_entity

Adds an entity to the chunk being generated.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | The entity type. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where, inside the chunk. |
| `nbt` | `bytes` | Extra entity NBT, or empty. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_add_block_entity

Adds a block entity to the chunk being generated.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Where, inside the chunk. |
| `nbt` | `bytes` | The block entity's NBT. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_density

Samples a density function, vanilla's or a data pack's, at a block, for generators that build on vanilla's noise.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | The density function. |
| `x` | `i32` | Block X. |
| `y` | `i32` | Block Y. |
| `z` | `i32` | Block Z. |

Resultado: `f64`. The density.

## worldgen_sections_read

Reads every section of the chunk stage in one call, including the stage's pending writes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Consecutive little-endian `ChunkSection` records, from the world's lowest section to its highest.

## worldgen_sections_write

Stages a replacement for every section in one call. An invalid record leaves all pending writes unchanged.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | ninguna | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `sections` | `bytes` | Exactly `height / 16` consecutive little-endian `ChunkSection` records, lowest section first. |

Devuelve 0 si la operación se completa correctamente.

## worldgen_claim

Envuelve o reemplaza etapas seleccionadas de la generación de chunks en una dimensión. El punto de aparición y la búsqueda de estructuras solo admiten reemplazo. Una máscara de envoltura que incluya cualquiera de esas operaciones devuelve `bad_argument`. Para abarcar un generador completo en todas las dimensiones, usa la misma máscara y deja el destino vacío o indica `*`. Una declaración de generación antigua solo abarca el terreno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, solo durante la carga | `providers` | `worldgen` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | Identificador de dimensión. Déjalo vacío o usa `*` para todas las dimensiones. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Envolver o reemplazar. |
| `priority` | `i32` | Una prioridad más alta se ejecuta antes al envolver y prevalece al reemplazar. |
| `stages` | `u32` | Un bit por cada `WorldgenStage`, el bit 7 para el punto de aparición y el bit 8 para la búsqueda de estructuras. El bit 4 no representa una etapa independiente. El cero y los bits desconocidos no son válidos. Si el mismo plugin vuelve a declarar una etapa u operación ya declarada para el mismo destino, se produce un conflicto. |

Resultado: [`handle:provider`](README.md#handles). El identificador de la declaración.
