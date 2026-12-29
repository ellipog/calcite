---
title: Geração de mundos
description: Gere terreno e defina blocos, mapas de altura, entidades e entidades de bloco enquanto um chunk é criado.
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

Substitui um dos mapas de altura do chunk, para geradores que já conhecem suas alturas. Retorna `wrong_phase` durante `complete` e `initial_mobs`.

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

Encapsula ou substitui etapas selecionadas da geração de chunks de uma dimensão. A posição inicial e a busca de estruturas só admitem substituição. Uma máscara de encapsulamento que inclua qualquer uma dessas operações retorna `bad_argument`. Para abranger um gerador inteiro em todas as dimensões, use a mesma máscara com o alvo vazio ou `*`. Uma reivindicação de geração antiga abrange apenas o terreno. `complete` exige `complete_worldgen`, o modo de substituição, uma dimensão específica e a máscara 512 sem outros bits. Reivindicações de outras etapas de chunk para a dimensão, inclusive com curingas, e de tipos de característica retornam `conflict`. A posição de spawn (128) e a busca de estruturas (256) podem ser reivindicadas ao lado, cada uma por conta própria.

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

## worldgen_random_next

Os próximos bits da aleatoriedade com que uma característica é colocada, `BitRandomSource.next`. O que coloca características depois dela continua de onde ela para. Só em uma chamada do provedor `feature`: `wrong_phase` em qualquer outra. `bad_argument` para um número de bits que não seja de 1 a 32.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | nenhuma | `feature_types` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `bits` | `u32` | Quantos bits, de 1 a 32. |

Resultado: `i32`. Os bits, como um número a partir de 0, ou com 32 deles qualquer `i32`.

## worldgen_height

`getHeight` onde uma característica está sendo colocada: um acima do bloco mais alto que um mapa de altura conta em uma coluna, ou o Y mais baixo do mundo se não conta nenhum. Só em uma chamada do provedor `feature`: `wrong_phase` em qualquer outra. `bad_argument` para um mapa de altura que não existe, e `out_of_region` além dos chunks em que a característica pode escrever, 3 por 3 ao redor do que é decorado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | nenhuma | `feature_types` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `heightmap` | `u32` | O número do mapa de altura em `Heightmap.Types`: 0 `WORLD_SURFACE_WG`, 1 `WORLD_SURFACE`, 2 `OCEAN_FLOOR_WG`, 3 `OCEAN_FLOOR`, 4 `MOTION_BLOCKING`, 5 `MOTION_BLOCKING_NO_LEAVES`. Os dois `_WG` estão como o terreno os deixou. |
| `x` | `i32` | Coordenada X. |
| `z` | `i32` | Coordenada Z. |

Resultado: `i32`. A altura.

## worldgen_blocks_read

Os estados de bloco de uma caixa onde uma característica está sendo colocada, também o que ela mesma escreveu ali. Só em uma chamada do provedor `feature`: `wrong_phase` em qualquer outra. `bad_argument` para uma caixa cujo segundo canto está abaixo do primeiro, ou com mais de 33 blocos por lado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | nenhuma | `feature_types` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `x0` | `i32` | O X do seu canto mais baixo. |
| `y0` | `i32` | Seu Y. |
| `z0` | `i32` | Seu Z. |
| `x1` | `i32` | O X do seu canto mais alto, que faz parte da caixa. |
| `y1` | `i32` | Seu Y. |
| `z1` | `i32` | Seu Z. |

Resultado: `bytes`. Um estado `u32` little-endian por bloco, por Y, depois Z, depois X. O maior `u32` onde a característica não pode escrever, `ensureCanWrite`, ou fora do mundo.

## worldgen_blocks_write

Põe estados de bloco onde uma característica está sendo colocada, nas suas seções como os minérios, `BulkSectionAccess`: nenhum mapa de altura muda, nenhum bloco ao lado muda de forma e nenhuma entidade de bloco é criada. Só em uma chamada do provedor `feature`: `wrong_phase` em qualquer outra. `bad_argument` para um estado que não existe, `bad_layout` para uma linha incompleta e `out_of_region` onde a característica não pode escrever ou fora do mundo. Nesses casos nenhum deles é posto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | nenhuma | `feature_types` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `blocks` | `bytes` | Uma linha por bloco: X, Y e Z como `i32` little-endian, seguidos do estado como `u32`. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_config_offer

Oferece a configuração deste plugin para uma dimensão em que ele gera. O mundo guarda a configuração com a qual o plugin gera parte dessa dimensão pela primeira vez e continua com ela, seja o que for oferecido depois. Chame a função para cada dimensão, ou com `*` para as que você não citar. Uma segunda oferta para a mesma dimensão substitui a primeira. Uma configuração vazia não é guardada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, somente durante o carregamento | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `dimension` | `str` | Identificador da dimensão. Vazio ou `*` abrange todas as dimensões sem uma oferta própria. |
| `config` | `bytes` | Até 64 KiB em qualquer formato, com os mesmos bytes para as mesmas configurações. Uma maior retorna `bad_argument`. |

Resultado: `bytes`. A configuração que o mundo guarda para a dimensão, ou a oferecida se ele não guarda nenhuma. Com `*` é sempre a oferecida, pois cada dimensão pode guardar outra.

## worldgen_config

A configuração deste plugin para o mundo em geração: a que o mundo guarda ou, se não houver nenhuma, a oferecida com `worldgen_config_offer`. Leia-a em cada chamada de geração em vez de guardá-la no carregamento, pois cada dimensão pode ter outra.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. A configuração, vazia se não houver nenhuma.
