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

Adiciona uma entidade ao chunk em geração. Uma reivindicação de `worldgen_generator` não pode usá-la em `structure_starts` nem em `biomes`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição dentro do chunk. Em `features`, uma reivindicação de `worldgen_generator` também pode usar os oito chunks ao redor. |
| `nbt` | `bytes` | NBT adicional da entidade ou um valor vazio. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_add_block_entity

Adiciona uma entidade de bloco ao chunk em geração. Não está disponível em `initial_mobs`. Uma reivindicação de `worldgen_generator` também não pode usá-la em `structure_starts` nem em `biomes`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição dentro do chunk. Em `features`, uma reivindicação de `worldgen_generator` também pode usar os oito chunks ao redor. |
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

Encapsula ou substitui etapas selecionadas da geração de chunks de uma dimensão. A posição inicial, a busca de estruturas e de biomas e as alturas base só admitem substituição. Uma máscara de encapsulamento que inclua qualquer uma dessas operações retorna `bad_argument`. Para abranger um gerador inteiro em todas as dimensões, use a mesma máscara com o alvo vazio ou `*`. Uma reivindicação de geração antiga abrange apenas o terreno. `complete` exige `complete_worldgen`, o modo de substituição, uma dimensão específica e a máscara 512 sem outros bits. Reivindicações de outras etapas de chunk para a dimensão, inclusive com curingas, e de tipos de característica retornam `conflict`. A posição de spawn (128) e a busca de estruturas (256) podem ser reivindicadas ao lado, cada uma por conta própria.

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
| `stages` | `u32` | Um bit por `WorldgenStage`, o bit 7 para a posição inicial, o bit 8 para a busca de estruturas, o bit 10 para as alturas base e o bit 12 para a busca de biomas. O bit 4 não representa uma etapa separada. Zero e bits desconhecidos são inválidos. Há conflito se o mesmo plugin reivindicar novamente uma etapa ou operação já reivindicada para o mesmo alvo. |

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

## worldgen_generator

Reivindica as etapas selecionadas para um gerador inteiro. O Vanilla nunca é gerado nelas, então `provider_call_vanilla` retorna `unsupported`. Os encapsulamentos de outros plugins rodam em torno do resultado do gerador. Se o gerador falhar ou for desativado, os novos chunks da dimensão esperam, e nem o Vanilla nem outro plugin assume o lugar dele. Ofereça as configurações com `worldgen_config_offer`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.182 | global, somente durante o carregamento | `providers` | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | Identificador da dimensão. Deixe vazio ou use `*` para todas as dimensões. |
| `priority` | `i32` | A prioridade mais alta prevalece entre as substituições. |
| `stages` | `u32` | A mesma máscara de `worldgen_claim`, com pelo menos uma etapa de chunk. |

Resultado: [`handle:provider`](README.md#handles). O identificador da reivindicação.

## worldgen_block_get

Um bloco do chunk que está sendo gerado, com as alterações de seções e blocos da própria chamada. Em `features`, também é possível ler os oito chunks ao redor, como estão no início da chamada. O terreno e as cavernas deles já estão sempre prontos, mas talvez não os próprios elementos do terreno. Depois de `provider_call_vanilla`, lê o resultado do jogo base.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco. |

Resultado: `u32`. O ID do estado de bloco.

## worldgen_block_set

Coloca um bloco no chunk que está sendo decorado ou em um dos oito ao redor, somente em `features`. Os blocos são colocados depois das seções da chamada, na ordem em que a chamada os colocou. Gravar uma seção inteira descarta os blocos colocados nela antes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco. |
| `state` | `u32` | O ID do estado de bloco. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Como fazer a alteração, normalmente `clients`. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_section_read_at

Uma seção inteira, lida da mesma forma que `worldgen_block_get` lê blocos. Em `features`, também é possível ler os oito chunks ao redor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 616 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk_x` | `i32` | O X do chunk. |
| `section_y` | `i32` | O índice Y da seção. |
| `chunk_z` | `i32` | O Z do chunk. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). A seção.

## worldgen_schedule_tick

Agenda um tick de bloco ou de fluido, que é executado quando o chunk está carregado no mundo. Funciona em `terrain`, `surface_and_carvers`, `carvers` e `features`. Somente `features` alcança os oito chunks ao redor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco. |
| `target` | [`handle:registry_entry`](README.md#handles) | O bloco ou fluido que recebe o tick. O tick é descartado se houver outra coisa ali quando ele for executado. |
| `priority` | `i32` | A prioridade do jogo base para o tick, de -3 (primeiro) a 3 (último). Zero para fluidos. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_feature

Posiciona um elemento do terreno posicionado ou, se não houver nenhum com esse ID, um elemento do terreno, somente em `features`. Isso acontece depois da chamada, em ordem com os blocos colocados, então as leituras seguintes da chamada não o veem. Retorna `not_found` se os pacotes de dados não tiverem nenhum dos dois. `budget_exceeded` quando uma etapa de um chunk já tem 256 elementos do terreno e modelos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID do elemento. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A origem, no chunk ou em um dos oito ao redor. |
| `seed` | `i64` | A semente dos números aleatórios. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_template

Posiciona um modelo de estrutura, somente em `features`, depois da chamada e em ordem com os blocos colocados. Os blocos fora do chunk e dos oito ao redor são ignorados, então posicione um modelo maior a partir de cada chunk que ele alcança. Um modelo que não existe gera um aviso no log. `budget_exceeded` quando uma etapa de um chunk já tem 256 elementos do terreno e modelos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O ID do modelo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O canto do modelo, a no máximo 512 blocos do chunk. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | O espelhamento, feito primeiro. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | A rotação depois do espelhamento. |
| `integrity` | `f32` | A parte dos blocos que é mantida, de 0 a 1. |
| `seed` | `i64` | A semente dos números aleatórios. |
| `entities` | `bool` | Se as entidades do modelo devem ser adicionadas. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_place_vanilla

Executa partes do trabalho do jogo base sobre o resultado da chamada. `structures` e `features` funcionam em `features`, em ordem com os blocos colocados. `carvers` funciona em `surface_and_carvers` e não faz nada onde um plugin reivindicou a etapa `carvers`. Outras combinações retornam `wrong_phase`. Uma parte já pedida na chamada, ou que foi executada com `provider_call_vanilla`, retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | O que executar. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_start_structure

Pede que uma estrutura comece no chunk, somente em `structure_starts`. O jogo base distribui as peças, nas alturas que `base_height` dá onde um plugin as reivindicou. Uma estrutura que já começa ali ou que não cabe é ignorada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | A estrutura. |
| `any_biome` | `bool` | Se a verificação do bioma da estrutura deve ser ignorada. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_biome_at

O bioma que o gerador do jogo base da dimensão tem em um bloco, em qualquer lugar do mundo. Não inclui biomas personalizados. Usa as configurações da própria dimensão definidas em pacotes de dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco. |

Resultado: `u32`. O ID do bioma em tempo de execução, como em `ChunkSection`.

## worldgen_climate

O clima que o gerador do jogo base da dimensão tem em um bloco, em qualquer lugar do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco. |

Resultado: [`layout:ClimatePoint`](types.md#climatepoint). O clima.

## worldgen_height_at

A altura do terreno base do jogo base em uma coluna, em qualquer lugar do mundo, antes das regras de superfície, das cavernas e dos elementos do terreno.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `x` | `i32` | O X do bloco. |
| `z` | `i32` | O Z do bloco. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | O mapa de alturas. |

Resultado: `i32`. O Y acima do bloco mais alto que conta.

## worldgen_column_read

Os blocos do terreno base do jogo base em uma coluna, em qualquer lugar do mundo, antes das regras de superfície, das cavernas e dos elementos do terreno.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `x` | `i32` | O X do bloco. |
| `z` | `i32` | O Z do bloco. |

Resultado: `bytes`. Um ID de estado por bloco, como `u32` em little-endian, a partir do Y mais baixo do mundo.

## worldgen_sea_level

O nível do mar do gerador do jogo base da dimensão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. O Y.

## worldgen_data_write

Guarda dados do plugin com o chunk que está sendo gerado. As etapas seguintes os leem com `worldgen_data_read`. Quando o chunk está no mundo, antes do evento `chunk_load`, eles são os dados salvos do chunk, que `data_read` encontra com a mesma chave. Não está disponível em `structure_starts`, `biomes` nem `complete`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `str` | A chave, como em `data_write`. Gravá-la de novo substitui os dados. |
| `value` | `bytes` | Um objeto NBT sem nome, de até 65536 bytes e 508 níveis de profundidade. |

Retorna 0 se a operação for bem-sucedida.

## worldgen_data_read

Lê dados que uma etapa anterior ou esta chamada guardou com um chunk. Em `features`, também é possível ler os oito chunks ao redor. Retorna `not_found` se não houver nenhum.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk_x` | `i32` | O X do chunk. |
| `chunk_z` | `i32` | O Z do chunk. |
| `key` | `str` | A chave. |

Resultado: `bytes`. O objeto NBT.

## worldgen_cache_get

Bytes que qualquer thread de geração guardou com `worldgen_cache_put` para esta reivindicação e este mundo. Retorna `not_found` para uma chave que nunca foi guardada ou que foi removida para abrir espaço, então esteja sempre pronto para calcular o valor de novo. A primeira chamada que não encontra uma chave é a que deve calculá-la: as outras que a pedem esperam até que ela seja guardada ou essa chamada termine. As chamadas de ponto de surgimento e de busca não esperam.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `bytes` | A chave, de 1 a 64 bytes. |

Resultado: `bytes`. Os bytes.

## worldgen_cache_put

Compartilha bytes com todas as threads que geram para esta reivindicação e este mundo, até que sejam removidos para abrir espaço ou o servidor pare. Os bytes só podem depender da chave, da semente e das configurações; caso contrário, os chunks mudariam de uma vez para outra. Se a chave já existir, os primeiros bytes são mantidos. Retorna `unsupported` onde nada pode ser compartilhado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.182 | worldgen | nenhuma | `worldgen` | independente da versão do protocolo |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `bytes` | A chave, de 1 a 64 bytes. |
| `value` | `bytes` | Até 16777216 bytes. |

Retorna 0 se a operação for bem-sucedida.
