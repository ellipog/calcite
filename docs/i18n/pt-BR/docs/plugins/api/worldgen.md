---
title: Geração de mundos
description: Funções de calcite_v1 do grupo de geração de mundos.
---

# Geração de mundos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Seções, mapas de altura, entidades e entidades de bloco de uma etapa do chunk em um contexto de geração.

## worldgen_stage

O chunk e a etapa que esta invocação de geração processa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:StageInfo`](types.md#stageinfo). A etapa.

## worldgen_seed

A semente desta etapa do chunk, derivada da semente do mundo, do ID do plugin, do chunk e da etapa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. A semente.

## worldgen_section_read

Uma seção do chunk em geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `section_y` | `i32` | O índice Y da seção. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). A seção como deixada pelas etapas anteriores.

## worldgen_section_write

Substitui uma seção do chunk em geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `section_y` | `i32` | O índice Y da seção. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | O novo conteúdo. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_heightmap_write

Substitui um dos mapas de altura do chunk, para geradores que já conhecem suas alturas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | O mapa de altura. |
| `heights` | `bytes` | 256 alturas `i32` em ordem de bytes little-endian, no índice `z * 16 + x`. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_add_entity

Adiciona uma entidade ao chunk em geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição dentro do chunk. |
| `nbt` | `bytes` | NBT adicional da entidade ou um valor vazio. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_add_block_entity

Adiciona uma entidade de bloco ao chunk em geração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição dentro do chunk. |
| `nbt` | `bytes` | O NBT da entidade de bloco. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_density

Avalia em um bloco uma função de densidade do jogo base ou de um datapack, usando o amostrador inicializado com a semente da dimensão em geração. Não avança a sequência aleatória da etapa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | A função de densidade. |
| `x` | `i32` | A coordenada X do bloco. |
| `y` | `i32` | A coordenada Y do bloco. |
| `z` | `i32` | A coordenada Z do bloco. |

Resultado: `f64`. A densidade.

## worldgen_sections_read

Lê todas as seções da etapa do chunk em uma chamada, incluindo as gravações pendentes da etapa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Registros `ChunkSection` consecutivos em ordem de bytes little-endian, da seção mais baixa do mundo à mais alta.

## worldgen_sections_write

Prepara a substituição de todas as seções em uma chamada. Um registro inválido mantém todas as gravações pendentes intactas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `sections` | `bytes` | Exatamente `height / 16` registros `ChunkSection` consecutivos em ordem de bytes little-endian, começando pela seção mais baixa. |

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

## worldgen_raw_seed

A seed original do mundo em geração. As dimensões do Vanilla compartilham a seed do mundo; mundos dinâmicos usam sua própria seed configurada. Ao contrário de `worldgen_seed`, não depende do plugin, do chunk nem do estágio.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. A seed do mundo, um inteiro de 64 bits com sinal.

## worldgen_generator

Reivindica as etapas selecionadas para um gerador inteiro. O Vanilla nunca é gerado nelas, então `provider_call_vanilla` retorna `unsupported`. Os encapsulamentos de outros plugins rodam em torno do resultado do gerador. Se o gerador falhar ou for desativado, os novos chunks da dimensão esperam, e nem o Vanilla nem outro plugin assume o lugar dele. O ID do plugin, `version` e `config` identificam o gerador em cada dimensão em que ele cria chunks.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, somente durante o carregamento | `providers` | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | Identificador da dimensão. Deixe vazio ou use `*` para todas as dimensões. |
| `priority` | `i32` | A prioridade mais alta prevalece entre as substituições. |
| `stages` | `u32` | A mesma máscara de `worldgen_claim`, com pelo menos uma etapa de chunk. |
| `version` | `str` | A versão do resultado do gerador, de 1 a 64 bytes. Altere-a somente quando a mesma seed e configuração produzirem chunks diferentes. |
| `config` | `bytes` | As configurações do gerador para este alvo em qualquer formato, até 65536 bytes. Pode ficar vazio. |

Resultado: [`handle:provider`](README.md#handles). O identificador da reivindicação.

## worldgen_config

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. TODO

## worldgen_block_get

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: `u32`. TODO

## worldgen_block_set

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `state` | `u32` | TODO |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_section_read_at

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `section_y` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |

Resultado: [`layout:ChunkSection`](types.md#chunksection). TODO

## worldgen_schedule_tick

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `target` | [`handle:registry_entry`](README.md#handles) | TODO |
| `priority` | `i32` | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_feature

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `seed` | `i64` | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_template

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | TODO |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | TODO |
| `integrity` | `f32` | TODO |
| `seed` | `i64` | TODO |
| `entities` | `bool` | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_vanilla

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_start_structure

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | TODO |
| `any_biome` | `bool` | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_biome_at

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: `u32`. TODO

## worldgen_climate

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

Resultado: [`layout:ClimatePoint`](types.md#climatepoint). TODO

## worldgen_height_at

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | TODO |

Resultado: `i32`. TODO

## worldgen_column_read

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |

Resultado: `bytes`. TODO

## worldgen_sea_level

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. TODO

## worldgen_data_write

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `str` | TODO |
| `value` | `bytes` | TODO |

Retorna 0 se a operação for bem-sucedida.

## worldgen_data_read

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |
| `key` | `str` | TODO |

Resultado: `bytes`. TODO

## worldgen_cache_get

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `bytes` | TODO |

Resultado: `bytes`. TODO

## worldgen_cache_put

TODO

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.8 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `bytes` | TODO |
| `value` | `bytes` | TODO |

Retorna 0 se a operação for bem-sucedida.
