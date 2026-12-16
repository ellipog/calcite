---
title: Worldgen
description: The calcite_v1 functions in the worldgen group.
---

# Worldgen

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context.

## worldgen_stage

The chunk and stage this worldgen invocation works on.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:StageInfo`](types.md#stageinfo). The stage.

## worldgen_seed

The seed for this chunk stage, from the world seed, the plugin's ID, the chunk and the stage.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. The seed.

## worldgen_section_read

A section of the chunk being generated.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). The section as earlier stages left it.

## worldgen_section_write

Replaces a section of the chunk being generated.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | The new contents. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_heightmap_write

Replaces one of the chunk's heightmaps, for generators that know their heights.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |
| `heights` | `bytes` | 256 little-endian `i32` heights, at index `z * 16 + x`. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_add_entity

Adds an entity to the chunk being generated.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | The entity type. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where, inside the chunk. |
| `nbt` | `bytes` | Extra entity NBT, or empty. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_add_block_entity

Adds a block entity to the chunk being generated.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Where, inside the chunk. |
| `nbt` | `bytes` | The block entity's NBT. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_density

Samples a density function, vanilla's or a data pack's, at a block, for generators that build on vanilla's noise.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | The density function. |
| `x` | `i32` | Block X. |
| `y` | `i32` | Block Y. |
| `z` | `i32` | Block Z. |

Resultado: `f64`. The density.

## worldgen_sections_read

Reads every section of the chunk stage in one call, including the stage's pending writes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Consecutive little-endian `ChunkSection` records, from the world's lowest section to its highest.

## worldgen_sections_write

Stages a replacement for every section in one call. An invalid record leaves all pending writes unchanged.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `sections` | `bytes` | Exactly `height / 16` consecutive little-endian `ChunkSection` records, lowest section first. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_claim

Encapsula ou substitui etapas selecionadas da geração de chunks de uma dimensão. A posição inicial e a busca de estruturas só admitem substituição. Uma máscara de encapsulamento que inclua qualquer uma dessas operações retorna `bad_argument`. Para abranger um gerador inteiro em todas as dimensões, use a mesma máscara com o alvo vazio ou `*`. Uma reivindicação de geração antiga abrange apenas o terreno.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, somente durante o carregamento | `providers` | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | Identificador da dimensão. Deixe vazio ou use `*` para todas as dimensões. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Encapsular ou substituir. |
| `priority` | `i32` | A prioridade mais alta roda primeiro no encapsulamento e prevalece na substituição. |
| `stages` | `u32` | Um bit por `WorldgenStage`, o bit 7 para a posição inicial e o bit 8 para a busca de estruturas. O bit 4 não representa uma etapa separada. Zero e bits desconhecidos são inválidos. Há conflito se o mesmo plugin reivindicar novamente uma etapa ou operação já reivindicada para o mesmo alvo. |

Resultado: [`handle:provider`](README.md#handles). O identificador da reivindicação.
