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
