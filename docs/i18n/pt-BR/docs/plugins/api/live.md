---
title: Instância live
description: Altere blocos, entidades e mundos na hora a partir de um plugin nativo na thread do servidor.
---

# Instância live

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

O que a instância live de um plugin chama. Cada função age na hora e vê o que as anteriores fizeram. As posições podem estar em qualquer chunk carregado de qualquer mundo. Quando uma delas recebe ou dá uma pilha, é o ID em tempo de execução do seu item como `u32` little-endian, sua quantidade como `i32` little-endian e, se houver, seu patch de componentes como composto NBT binário sem nome, um removido como `!` e seu ID; nenhum byte é uma pilha vazia. Um componente que não pode ser codificado fica de fora de uma pilha dada, e um item que não está registrado a torna vazia. Uma posição além de 30.000.000 blocos em x ou z, ou 20.000.000 em y, e NBT com mais de 496 níveis são `bad_argument`. O que outro plugin protege contra plugins com `world_guards_set` dá `conflict`, ou false quando a função diz se algo mudou. As entidades e os blocos do próprio plugin que estão ali podem ser alterados, mas não se podem pôr novos.

## live_event

Obtém um callback pendente para os blocos do plugin, causado por suas próprias mudanças: o alvo como `u64` little-endian, seguido da entrada. Os mundos vêm na sua ordem e, dentro de um, o mais antigo primeiro. A essa altura o bloco pode ser outro. Dá 0 bytes quando nenhum espera. Os que não são obtidos são chamados quando a chamada termina, assim como um `fall_on` cuja resposta o servidor espera. `drops` vem antes do `remove` do bloco e não é respondido aqui: o próprio plugin solta as pilhas. Um passageiro que deixou uma das entidades do plugin vem primeiro, com 0 como alvo, seguido do `LiveCall` `entity_dismount` como `u32` little-endian e de sua entrada: `live_entity_place` o põe em outro lugar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. O callback, ou nada.

## live_block_get

O estado de bloco de uma posição. Dá `not_found` se seu chunk não está totalmente carregado, e o estado do ar acima ou abaixo do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `u32`. O ID de estado de bloco em tempo de execução.

## live_blocks_read

Todos os estados de bloco de uma caixa de no máximo 4.096 blocos. Dá `not_found` se um chunk dela não está totalmente carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | A caixa. |

Resultado: `bytes`. Um estado `u32` little-endian por bloco, na ordem Y, depois Z e depois X.

## live_block_set

Define o estado de bloco de uma posição como o `setBlock` do vanilla com `flags`. Os callbacks que isso causa para os blocos do próprio plugin esperam em `live_event`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Como é aplicado. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_block_break

Quebra o bloco de uma posição como o `destroyBlock` do vanilla, com suas partículas e seu som.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `drop` | `bool` | Se solta o que quebrá-lo sem ferramenta dá. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_block_update

Avisa os blocos ao redor de uma posição, ou os clientes, de que ela mudou.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | Quem é avisado. |
| `side` | `u32` | O lado a que `what` se refere: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `source` | `u32` | O estado de bloco cujo bloco mudou. |

Retorna 0 se a operação for bem-sucedida.

## live_signal

Um sinal de redstone em uma posição, de 0 a 15.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Que sinal. |
| `side` | `u32` | O lado a que `what` se refere: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |

Retorna a quantidade. O sinal.

## live_signal_set

Define os sinais de redstone que um bloco do plugin dá a partir de agora, no lugar dos do seu estado, até o bloco sumir. Dá `bad_argument` para qualquer outro bloco. Atualize os blocos ao redor depois.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `weak` | `u32` | `getSignal` de cada lado, 4 bits cada, com o lado 0 nos mais baixos. |
| `strong` | `u32` | `getDirectSignal` de cada lado, do mesmo modo. |
| `analog` | `i32` | O que comparadores leem dele, de 0 a 15, ou -1 para nada. |

Retorna 0 se a operação for bem-sucedida.

## live_tick_schedule

Agenda um tick para o bloco de uma posição, como `scheduleTick`. Um que já espera ali para esse bloco fica como está. `conflict` se outro plugin o protege, a não ser que o bloco seja do próprio plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `delay` | `u32` | Em quantos ticks, no máximo 72.000. |
| `priority` | `i32` | Sua prioridade, de -3 a 3, a mais baixa primeiro. 0 é a normal. |

Retorna 0 se a operação for bem-sucedida.

## live_block_entity_read

Os dados salvos da entidade de bloco de uma posição. Dá `not_found` se não há nenhuma. Desde a 1.173, se ela é de outro plugin, ele é perguntado antes com `block_entity_read`, então o que só tinha na memória vem junto. Um que está no meio de uma chamada, ou cuja instância não está ativa, não é perguntado, e nenhum é enquanto outro plugin pergunta a este: nesse caso vem o que foi gravado por último. Dá `budget_exceeded` quando outros plugins já ocuparam em um tick todo o tempo que o watchdog permite.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Um composto NBT binário sem nome.

## live_block_entity_write

Define os dados da entidade de bloco de uma posição. Seu tipo e seu lugar ficam como estão. Para uma entidade de bloco do plugin, `client` é o que os clientes recebem, agora e com o chunk; para qualquer outra, o vanilla decide. Desde a 1.173, o plugin de uma entidade de bloco alheia é avisado com `block_entity_data`, depois do `place` do bloco. Até lá, chamadas de contêiner e de armazenamento nesse bloco dão `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `saved` | `bytes` | O que é salvo, um composto NBT binário sem nome, ou nada para deixar como está. |
| `client` | `bytes` | O que os clientes recebem, um composto NBT binário sem nome, ou nada para deixar como está. |
| `send` | `bool` | Se é enviado agora aos jogadores que veem o chunk. |

Retorna 0 se a operação for bem-sucedida.

## live_chunk_state

Até que ponto um chunk está carregado. Bits: 1 totalmente carregado, 2 seus blocos executam ticks, 4 suas entidades executam ticks. O bit 8 indica que algum plugin o pausou com `live_chunk_pause`, desde a 1.63. Ele também pode estar ativo em um chunk não carregado, então, para saber se está carregado, veja o bit 1, e não se o resultado é 0.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk. |
| `chunk_z` | `i32` | A coordenada Z do chunk. |

Retorna a quantidade. Os bits.

## live_worlds

Todos os mundos abertos, o overworld primeiro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Seus identificadores, cada um um `u64` little-endian.

## live_world

A hora, o clima e a altura de um mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |

Resultado: [`layout:LiveWorld`](types.md#liveworld). O mundo como está agora.

## live_clip

O primeiro bloco ou fluido que uma linha encontra, como faz `Level.clip`. A linha tem no máximo 4.096 blocos em cada eixo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `from` | [`layout:Vec3`](types.md#vec3) | Onde começa. |
| `to` | [`layout:Vec3`](types.md#vec3) | Onde termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Que forma de cada bloco conta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Que fluidos contam. |

Resultado: [`layout:LiveHit`](types.md#livehit). O que encontrou.

## live_collide

Quanto uma caixa pode se mover, segundo `Entity.collideBoundingBox`: contra blocos, a borda do mundo e entidades sólidas, sem subir degraus. Ela se move no máximo 1.000 blocos em cada eixo, e a caixa e seu trajeto abrangem no máximo 33.554.432 blocos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:Aabb`](types.md#aabb) | A caixa. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Quanto deve se mover. |
| `entity` | [`handle:entity`](README.md#handles) | A entidade que se move, que não para a caixa, ou 0. Pode ser um identificador nulo. |

Resultado: [`layout:Vec3`](types.md#vec3). Quanto se move.

## live_level_event

Envia um evento de nível, `levelEvent`, aos jogadores perto de uma posição.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `event` | `i32` | O número do evento. |
| `data` | `i32` | Seus dados. |
| `except` | [`handle:player`](README.md#handles) | Um jogador a quem não é enviado, ou 0. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_destroy_progress

Mostra quanto um bloco já foi quebrado, `destroyBlockProgress`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `breaker` | `i32` | De quem é o progresso: o ID de rede de uma entidade, ou um número do próprio plugin abaixo de 0. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `progress` | `i32` | De 0 a 9, ou -1 para apagá-lo. |

Retorna 0 se a operação for bem-sucedida.

## live_sound

Toca um som em uma posição para os jogadores por perto, como `Level.playSound`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `sound` | [`handle:registry_entry`](README.md#handles) | O evento de som. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Que ajuste de volume ele segue. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição do som. |
| `volume` | `f32` | O volume, com 1 como valor normal. |
| `pitch` | `f32` | O tom, com 1 como valor normal. |
| `except` | [`handle:player`](README.md#handles) | Um jogador a quem não é enviado, ou 0. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_particles

Mostra partículas, como `ServerLevel.sendParticles`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `particle` | `bytes` | A partícula como composto NBT binário sem nome: seu `type` e suas opções, como `/particle` as lê. A partir da API 1.97, o `destination` de uma vibração também pode ser uma entidade. Um servidor mais antigo o recusa com `bad_argument`. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `spread` | [`layout:Vec3`](types.md#vec3) | A dispersão ao longo de cada eixo. |
| `speed` | `f32` | A velocidade das partículas. |
| `count` | `i32` | Quantas, ou 0 para uma que se move segundo `spread`. |
| `far` | `bool` | Se jogadores a até 512 blocos as veem, e não a 32. |
| `only` | [`handle:player`](README.md#handles) | O único jogador a quem mostrá-las, ou 0 para todos por perto. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_game_event

Avisa sensores de sculk e outros ouvintes de um evento de jogo, do próprio jogo ou de um plugin. Retorna `not_found` para um evento que o servidor não conhece ou que não tem configurações de notificação, e `wrong_phase` antes que os dados de blocos do mundo estejam prontos. Onde o chunk não está carregado, a chamada tem sucesso e ninguém ouve.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `event` | `str` | O ID do evento de jogo. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição do som. |
| `entity` | [`handle:entity`](README.md#handles) | Quem a causou, ou 0. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_explode

Provoca uma explosão, como `Level.explode`. Chunks que não estão carregados contam como ar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `power` | `f32` | Sua potência, 4 para a dinamite. |
| `fire` | `bool` | Se deixa fogo. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | O que ela faz com os blocos. |
| `source` | [`handle:entity`](README.md#handles) | Quem a causou, ou 0. Pode ser um identificador nulo. |
| `damage` | `str` | O ID do tipo de dano, ou nada para o próprio de uma explosão. |

Retorna 0 se a operação for bem-sucedida.

## live_drops

O que um bloco solta, `Block.getDrops`, sem quebrá-lo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | O ID em tempo de execução do estado de bloco a quebrar ali. |
| `tool` | `bytes` | A pilha com que é quebrado, ou nada. |
| `entity` | [`handle:entity`](README.md#handles) | Quem o quebra, ou 0. Pode ser um identificador nulo. |

Resultado: `bytes`. As pilhas, cada uma precedida do seu tamanho como `u32` little-endian.

## live_loot

Sorteia uma tabela de saque.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `table` | `str` | O ID da tabela de saque. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição do som. |
| `tool` | `bytes` | A ferramenta do sorteio, uma pilha, ou nada. |
| `entity` | [`handle:entity`](README.md#handles) | A entidade do sorteio, ou 0. Pode ser um identificador nulo. |

Resultado: `bytes`. As pilhas, cada uma precedida do seu tamanho como `u32` little-endian.

## live_light

A luz de uma posição.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Que luz. |

Retorna a quantidade. A luz, de 0 a 15.

## live_biome

O bioma de uma posição.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. O ID do bioma.

## live_survives

Se um estado de bloco poderia se manter em uma posição, `canSurvive`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_entities

As entidades cujas caixas tocam uma caixa, como `Level.getEntities` as encontra, sem espectadores. As partes de um dragão do End vêm depois das demais, com as `others`: `live_entity`, `live_entity_hurt`, `live_entity_attacked` e `live_explode` as aceitam, e para todas as outras funções elas já não existem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:Aabb`](types.md#aabb) | A caixa. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Que tipos, um ou mais bits. |

Resultado: [`layouts:LiveEntity`](types.md#liveentity). As entidades.

## live_entity

Uma entidade como está agora. Dá `not_found` quando já não existe.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |

Resultado: [`layout:LiveEntity`](types.md#liveentity). A entidade.

## live_entity_by_uuid

A entidade com um UUID, também a de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O valor UUID. |

Resultado: [`handle:entity`](README.md#handles). A entidade.

## live_entity_spawn

Adiciona uma entidade a um mundo na hora, como `addFreshEntity`. Um tipo de entidade do plugin não precisa de NBT.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade. |
| `at` | [`layout:Location`](types.md#location) | Para onde. Seu `world` não é lido. |
| `nbt` | `bytes` | O que `/summon` aceitaria, um composto NBT binário sem nome, ou nada. |

Resultado: [`handle:entity`](README.md#handles). A entidade.

## live_item_spawn

Solta uma pilha como entidade de item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | A posição do som. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Sua velocidade. |
| `stack` | `bytes` | A pilha de itens. |
| `delay` | `i32` | Por quantos ticks não pode ser recolhida, ou 32767 para sempre. |

Resultado: [`handle:entity`](README.md#handles). A entidade de item.

## live_entity_remove

Retira uma entidade do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, que não pode ser a de um jogador. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Como some. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_place

Move uma entidade para uma posição sem olhar o que há no caminho.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `at` | [`layout:Location`](types.md#location) | Para onde, e para que lado ela olha. Seu `world` tem de ser aquele em que ela está, ou 0. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Como chega lá. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_move

Move uma entidade por uma distância, como faz `Entity.move`: parada pelo que encontra, com os efeitos de blocos e de queda. Ela se move no máximo 1.000 blocos em cada eixo, e sua caixa e seu trajeto abrangem no máximo 33.554.432 blocos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, que não pode ser a de um jogador. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | O que a move. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Quanto. |

Resultado: [`layout:Vec3`](types.md#vec3). Quanto se moveu.

## live_entity_motion

Define a velocidade de uma entidade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `motion` | [`layout:Vec3`](types.md#vec3) | A velocidade, em blocos por tick. |
| `sync` | `bool` | Se é enviada agora aos clientes, `hurtMarked`. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_set

Define um valor numérico gravável da entidade. Escrever em um campo somente leitura retorna `unsupported`. Os campos a partir de `interested` aceitam 0 ou 1, ou um número inteiro do seu intervalo, e agem como a IA do próprio mob agiria. Ela pode mudá-los de novo no tick seguinte. Os erros são os mesmos de `live_entity_get`, e também `conflict` se outro plugin protege o mob ou se antes ele precisa fazer algo, como beber.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `what` | [`enum:LiveField`](types.md#livefield) | Qual. |
| `value` | `f64` | O novo valor, 0 ou 1 para um que é verdadeiro ou falso. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_read

Os dados salvos de uma entidade, como `/data get entity` os mostra.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |

Resultado: `bytes`. Um composto NBT binário sem nome.

## live_entity_write

Mescla dados aos de uma entidade, como `/data merge entity`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, que não pode ser a de um jogador. |
| `nbt` | `bytes` | Um composto NBT binário sem nome. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_kept

O que o plugin guarda em uma entidade. Para uma entidade de um tipo próprio, é o que está no nível superior do NBT da entidade, também vindo de `/summon`, de estruturas e de chunks salvos, exceto o que toda entidade salva e os valores dos seus dados sincronizados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |

Resultado: `bytes`. O composto NBT binário sem nome que `live_entity_keep` definiu, ou nada.

## live_entity_keep

Guarda dados do próprio plugin em uma entidade. São salvos com ela: no nível superior do seu NBT se é de um tipo do próprio plugin, e do contrário sob `calcite:` e o ID do plugin nos seus dados personalizados, `data`. Em uma entidade própria, as chaves que toda entidade salva também vão para `data`, e as que têm o nome dos seus dados sincronizados ficam de fora, pois `live_entity_slot` os define.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `nbt` | `bytes` | Um composto NBT binário sem nome, ou nada para não guardar nada. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_client

O que um cliente recebe de uma entidade do tipo do plugin quando começa a vê-la, depois dos pacotes da própria entidade, a partir de agora. Não é salvo. Os jogadores perto de uma entidade nova a veem assim que `live_entity_spawn` a adiciona: envie você mesmo o payload a esses, `live_watchers`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `channel` | `str` | O canal de payload personalizado em que é enviado. |
| `payload` | `bytes` | O payload. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_slot

Define um slot de dados sincronizados de uma entidade do tipo do plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `slot` | `u32` | A posição do slot no `data` do tipo de entidade, a partir de 0. |
| `value` | `bytes` | O valor, escrito como o codec do slot o escreve na rede. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_hurt

Fere uma entidade, como faz `hurtServer`. Os handlers de `entity_damage` de outros plugins podem alterá-lo ou cancelá-lo, quando as proteções deles não o recusam antes. Uma entidade de um tipo de um plugin recebe em vez disso o callback `hurt` dela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `damage` | `str` | O ID do tipo de dano. |
| `amount` | `f32` | Quanto dano. |
| `source` | [`handle:entity`](README.md#handles) | Quem está por trás, ou 0. Pode ser um identificador nulo. |
| `direct` | [`handle:entity`](README.md#handles) | O que a atingiu, ou 0. Pode ser um identificador nulo. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_entity_ride

Faz uma entidade montar em outra, como `startRiding`. False se não montou, também quando outro plugin protege uma das duas. Descer é possível mesmo ali.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `vehicle` | [`handle:entity`](README.md#handles) | Em que monta, ou 0 para descer. Pode ser um identificador nulo. |
| `force` | `bool` | Se pode mesmo quando por si só não poderia. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_entity_riders

As entidades montadas em uma, na sua ordem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |

Resultado: `bytes`. Seus identificadores, cada um um `u64` little-endian.

## live_entity_stack

O que uma entidade segura ou veste, ou a pilha que ela é ou mostra.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Onde está. |

Resultado: `bytes`. A pilha, ou nada.

## live_entity_stack_set

Define o que uma entidade segura ou veste, ou a pilha que ela é ou mostra. Quem a vê recebe isso na hora.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Onde está. |
| `stack` | `bytes` | A pilha, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_watchers

Os jogadores que veem uma entidade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. Um jogador vê a si mesmo. |

Resultado: `bytes`. Seus identificadores, cada um um `u64` little-endian.

## live_chunk_watchers

Os jogadores que veem um chunk.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk. |
| `chunk_z` | `i32` | A coordenada Z do chunk. |

Resultado: `bytes`. Seus identificadores, cada um um `u64` little-endian.

## live_player

Um jogador como está agora.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: [`layout:LivePlayer`](types.md#liveplayer). O jogador.

## live_player_stack

Uma pilha no inventário de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `slot` | `u32` | O slot: 0 a 35 o inventário, com a barra rápida primeiro, 36 a 39 pés, pernas, peito e cabeça, 40 a mão secundária. |

Resultado: `bytes`. A pilha, ou nada.

## live_player_stack_set

Define uma pilha no inventário de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `slot` | `u32` | O slot, como em `live_player_stack`. |
| `stack` | `bytes` | A pilha, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_player_give

Põe uma pilha no inventário de um jogador, `Inventory.add`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `stack` | `bytes` | A pilha de itens. |
| `drop` | `bool` | Se o que não cabe é solto aos seus pés. |

Resultado: `bytes`. O que não coube e não foi solto, uma pilha, ou nada.

## live_player_cooldown

Lê e define por quanto tempo um jogador não pode usar um item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `item` | `u32` | O ID em tempo de execução do item. |
| `ticks` | `i32` | Por quantos ticks a partir de agora, ou -1 para deixar como está. `bad_argument` se o fim passar do limite do relógio. |

Retorna a quantidade. Os ticks que restavam antes da chamada.

## live_player_grant

Dá a um jogador um critério de um progresso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `advancement` | `str` | O ID do progresso. |
| `criterion` | `str` | O critério, ou nada para todos. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_player_stat_add

Soma a uma estatística de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `kind` | `str` | O tipo da estatística, como `minecraft:used`. |
| `name` | `str` | O que ela conta, como `minecraft:stick`. |
| `amount` | `i32` | Quanto somar. |

Retorna 0 se a operação for bem-sucedida.

## live_player_using

Faz um jogador começar ou parar de usar o que segura, pelo tempo de uso do item, ou até o plugin pará-lo se o item não tem um tempo próprio.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `hand` | `u32` | 0 a mão principal, 1 a secundária. |
| `on` | `bool` | Se começa. |

Retorna 0 se a operação for bem-sucedida.

## live_menu_open

Abre um menu do plugin para um jogador, fechando o que ele tem aberto. `unsupported` se um título é dado e o cliente dele não conhece o tipo de menu. O que o jogador faz nele chega como as chamadas live `menu_click`, `menu_button` e `menu_close`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `menu` | [`handle:registry_entry`](README.md#handles) | O tipo de menu. |
| `title` | `bytes` | O título, um componente de texto NBT binário sem nome. Nada para não enviar nenhum pacote, para um plugin que envia o seu. |

Retorna a quantidade. O número da janela.

## live_menu_slots

Diz tudo o que há no menu do plugin que um jogador tem aberto. O cliente recebe o que ainda não tem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `stacks` | `bytes` | A pilha de cada slot, precedida do seu tamanho como `u32` little-endian. |
| `carried` | `bytes` | A pilha no cursor, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_menu_slot

Envia uma pilha do menu do plugin que um jogador tem aberto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `slot` | `i32` | O slot, ou -1 para o cursor. |
| `stack` | `bytes` | A pilha, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_menu_number

Envia um dos números do menu do plugin que um jogador tem aberto, `ContainerData`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `index` | `u32` | Qual. |
| `value` | `i32` | O número, de -32768 a 32767. |

Retorna 0 se a operação for bem-sucedida.

## live_menu_close

Fecha o menu do plugin que um jogador tem aberto, sem a chamada live `menu_close`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Retorna 0 se a operação for bem-sucedida.

## live_container

O contêiner do bloco de uma posição, como um baú, com as duas metades se for duplo. Dá `not_found` se não há nenhum. Também vale para um bloco de outro plugin cuja definição tem `container` e `container_shared`: a instância desse plugin responde, como responde a um funil. Dá o número de slots. Dá `not_found` para um contêiner do próprio plugin e para o de outro enquanto este plugin responde a uma chamada dessas. Alcançar contêineres de outro plugin está disponível a partir da API de plugin 1.64; quem chama e oferece suporte a servidores mais antigos deve verificar antes se `abi_version()` é pelo menos `0x10040` (1.64). Esta e as outras chamadas para contêineres dão `budget_exceeded` quando o tempo do tick para outros plugins acabou, então o outro não foi consultado, e `service_failed` quando ele foi consultado e falhou. Um plugin com `api_version` abaixo de 1.138 recebe `not_found` nos dois casos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Retorna a quantidade. O número de slots.

## live_container_read

O que há nos slots de um contêiner.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Para cada slot com uma pilha, seu número e o tamanho da pilha como `u32` little-endian, seguidos da pilha.

## live_container_set

Define um slot de um contêiner e avisa o que o observa. `conflict` se outro plugin o protege, ou protege qualquer uma das metades de um baú duplo. Dá `service_failed` quando o plugin dono do contêiner não conseguiu receber a pilha, embora possa tê-la guardado antes de falhar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `slot` | `u32` | O slot. |
| `stack` | `bytes` | A pilha, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_container_side

Os slots de um contêiner que podem ser alcançados por um lado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `side` | `u32` | O lado: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |

Resultado: `bytes`. O número de cada slot, como `u32` little-endian.

## live_container_may

Se uma pilha pode ser colocada em um slot de um contêiner ou retirada dele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `slot` | `u32` | O slot. |
| `stack` | `bytes` | A pilha de itens. |
| `side` | `u32` | O lado por onde passa, ou 6 para nenhum. |
| `take` | `bool` | Se é retirada. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_tag

O que uma tag contém.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | `str` | O registro, como `minecraft:item`. |
| `tag` | `str` | O ID da tag, sem `#`. |

Resultado: `bytes`. O ID em tempo de execução de cada entrada, como `u32` little-endian, na ordem da tag.

## live_resources

Os arquivos dos pacotes de dados em uma pasta e nas que estão abaixo dela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `folder` | `str` | A pasta em cada namespace, como `recipe` ou `recipe/crafting`. |

Resultado: `bytes`. O ID de cada arquivo com sua pasta e sua extensão, como `create:recipe/crafting/shaft.json`, cada um terminado por um byte zero, em ordem.

## live_resource

Um arquivo dos pacotes de dados, como o dá o pacote de maior prioridade que o tem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `id` | `str` | O arquivo, com o nome que `live_resources` lhe dá. |

Resultado: `bytes`. O que há nele.

## live_item

Os componentes padrão de um item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | `u32` | O ID em tempo de execução do item. |

Resultado: `bytes`. Um composto NBT binário sem nome com cada componente pelo seu ID, como os pacotes de dados os escrevem.

## live_burn_time

Quanto tempo um item queima como combustível de uma fornalha, 0 se não queima.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha de itens. |

Retorna a quantidade. Os ticks.

## live_act

Faz o que um jogador faria com uma pilha na mão, sem um jogador: usa-a, quebra um bloco ou golpeia uma entidade com ela. Dos outros plugins, só os handlers de `entity_damage` e `entity_heal` são consultados, e o que as proteções deles negam a plugins fica como está: nesse caso responde 0 e a pilha como estava. Não gera estatísticas nem progressos, o que mata não dá experiência, e não atrapalha um bloco que coloca. O bloco de um plugin que ela usa ou quebra não recebe `use`, `before_break` nem `break`. Um uso que leva tempo, como comer ou puxar um arco, só começa: responde 1 e a pilha como estava. O que um bloco quebrado ou uma criatura morta solta fica no mundo; `living_drops` vem depois da chamada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `act` | [`layout:LiveAct`](types.md#liveact) | O que é feito, onde e por quem. |
| `stack` | `bytes` | A pilha na mão principal, ou nada. |

Resultado: `bytes`. O que resultou: 1 como `u32` little-endian se fez algo, senão 0, a pilha que ficou na mão precedida do seu tamanho e, do mesmo modo, cada pilha que teria ido para o inventário do jogador.

## live_stack_encode

Uma pilha como os pacotes do jogo a escrevem, `ItemStack.OPTIONAL_STREAM_CODEC`, para um payload que contém uma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha de itens. |

Resultado: `bytes`. Os bytes da pilha em um pacote.

## live_stack_decode

Lê uma pilha como os pacotes do jogo a escrevem. `bad_argument` se os bytes não começam com uma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | Os bytes, que podem continuar depois da pilha. |

Resultado: `bytes`. Quantos bytes a pilha ocupou como `u32` little-endian, seguidos da pilha.

## live_stack_json

Lê uma pilha de JSON como os pacotes de dados a escrevem, por exemplo o resultado de uma receita: `id`, `count` e `components`. `bad_argument` se não pode ser lida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `json` | `str` | O JSON. |

Resultado: `bytes`. A pilha de itens.

## live_may_build

Se um jogador pode alterar o bloco de uma posição do mundo em que está, `mayInteract`: ela está fora da proteção do ponto de nascimento, ou ele é operador, está dentro da borda do mundo, e nenhum `world_guards_set` de um plugin o impede de construir ou quebrar ali. Seu modo de jogo não conta: para isso há `live_may_use`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_craft

Encontra o que uma grade de fabricação produz, também com as receitas especiais do jogo: fogos de artifício, corantes, reparos e similares. `not_found` se não produz nada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo cujos mapas a receita de um mapa lê. |
| `width` | `u32` | A largura da grade, de 1 a 16. |
| `height` | `u32` | Sua altura, de 1 a 16. |
| `grid` | `bytes` | Suas pilhas linha por linha, cada uma precedida do seu tamanho como `u32` little-endian. |

Resultado: `bytes`. O ID da receita precedido do seu tamanho como `u32` little-endian; depois, do mesmo modo, o que ela produz e o que uma fabricação deixa em cada slot da grade no lugar do item que tomou, nada se ele simplesmente é gasto.

## live_player_stacks

Todas as pilhas do inventário de um jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: `bytes`. As pilhas dos slots 0 a 40, na numeração de `live_player_stack`, cada uma precedida do seu tamanho como `u32` little-endian.

## live_block_shape

O que um estado de bloco se tornaria em uma posição quando o bloco de um dos seus lados muda de forma, `updateShape`. Nada é colocado, embora o estado possa agendar um tick ali como faria de verdade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `state` | `u32` | O estado de bloco. |
| `side` | `u32` | O lado em que está o bloco vizinho: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |

Retorna a quantidade. O estado de bloco que se torna.

## live_block_entity_client

O que é enviado aos clientes de qualquer entidade de bloco, `getUpdateTag`, com seu `id`. `not_found` se não há nenhuma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Um composto NBT sem nome.

## live_portal_exit

Aonde o bloco de um portal do Nether leva algo que entra nele. O servidor carrega chunks para isso e cria o portal do outro lado se não há nenhum, o que não pode fazer durante uma chamada: a primeira chamada responde `conflict` e faz com que isso seja procurado quando o tick termina, antes de `tick_end`, e a mesma chamada responde por 100 ticks depois disso. `not_found` se não leva a lugar nenhum.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo em que está o portal. |
| `x` | `i32` | O X do bloco do portal. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |
| `side` | `u32` | Para que lado olha o que entra: 2 norte, 3 sul, 4 oeste, 5 leste. |

Resultado: [`layout:LivePortalExit`](types.md#liveportalexit). Onde sai.

## live_entity_effect

Dá um efeito a uma entidade viva na hora, também a um jogador, `addEffect`, ou retira um ou todos, `removeEffect` e `removeAllEffects`: retorna se isso mudou seus efeitos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `effect` | `str` | O ID do efeito, ou nada para todos quando `ticks` é 0. |
| `ticks` | `i32` | Quanto dura, -1 para sempre, ou 0 para retirá-lo. |
| `amplifier` | `i32` | Seu nível menos um, de 0 a 255. |
| `flags` | `u32` | Bits: 1 ambiente, como o de um sinalizador, 2 partículas, 4 um ícone. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_fluid_tick

Agenda um tick do fluido que está em uma posição, ou retira os ticks de fluido que esperam ali. Nada acontece se não há fluido que possa executar um tick. `conflict` se outro plugin o protege, a não ser que o bloco dali seja do próprio plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `delay` | `i32` | Em quantos ticks, ou -1 para retirar os que esperam. |

Retorna 0 se a operação for bem-sucedida.

## live_scores

As pontuações de um objetivo do placar. `not_found` se esse objetivo não existe.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |

Resultado: `bytes`. Seu título como componente de texto NBT sem nome, precedido do seu tamanho como `u32` little-endian; depois, para cada pontuação, de quem é, o nome de um jogador ou o UUID de uma entidade, precedido do seu tamanho do mesmo modo, e a pontuação como `i32` little-endian.

## live_objective_add

Adiciona um objetivo ao placar: false se já há um com esse nome, que fica como está. `not_found` para um critério desconhecido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | Seu nome. |
| `criterion` | `str` | O que ele conta, `dummy` para o que só é definido à mão. |
| `title` | `bytes` | Seu título, um componente de texto NBT sem nome, ou nada para o nome. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_score_set

Define uma pontuação. `not_found` se esse objetivo não existe, `conflict` para um cujo critério o próprio jogo conta, como `health`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `holder` | `str` | De quem é a pontuação: o nome de um jogador ou qualquer outro texto. |
| `value` | `i32` | A pontuação. |

Retorna 0 se a operação for bem-sucedida.

## live_player_stat_value

Lê uma estatística de um jogador, 0 para uma que nunca contou. `not_found` para uma desconhecida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `kind` | `str` | O tipo da estatística, `minecraft:custom` ou `minecraft:used`, por exemplo. |
| `name` | `str` | O que ela conta. |

Retorna a quantidade. Quanto ela conta.

## live_text_resolve

Põe no lugar das pontuações, dos seletores e do NBT de um componente de texto aquilo que representam, `ComponentUtils.resolve`, como faria um bloco de comando em uma posição. `bad_argument` se um deles não pode ser lido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `text` | `bytes` | O texto, um componente de texto NBT sem nome. |
| `x` | `i32` | O X do bloco para o qual é. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |

Resultado: `bytes`. O texto, um componente de texto NBT sem nome.

## live_entity_level

Leva uma entidade a uma posição em outro mundo, `teleportTo`, também um jogador, tirando-a daquilo em que está montada e com tudo que está montado nela. Depois ela não pode usar um portal por um tempo, `setPortalCooldown`. `not_found` se o chunk de lá não está totalmente carregado, e `conflict` se um plugin recusa o teletransporte de um jogador ou se a entidade já está nesse mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `world` | [`handle:world`](README.md#handles) | O outro mundo. |
| `at` | [`layout:Location`](types.md#location) | Para onde. Seu `world` não é lido. |

Resultado: [`handle:entity`](README.md#handles). A entidade lá. Não use mais o identificador que ela tinha: está obsoleto, a não ser que seja o de um jogador.

## live_entity_box

Define a caixa de uma entidade do tipo do plugin, `setBoundingBox`. Ela se move com a entidade, sem mudar em relação à posição dela, até ser definida de novo. O que procura entidades em uma caixa só a encontra se a posição dela está a até 2 blocos das seções de 16 blocos que a caixa toca, como no vanilla. Não é salvo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `box` | [`layout:Aabb`](types.md#aabb) | A caixa, no mundo, de no máximo 33.554.432 blocos. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_seat

Define onde ficam os pés de um passageiro em uma entidade do tipo do plugin, no lugar do seu assento. Um que já está montado nela fica ali na hora, e a cada tick a partir de então, até ser definido de novo ou o passageiro descer. Defina-o antes de `live_entity_ride` para um que está prestes a montar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Aquilo em que está ou está prestes a montar. |
| `rider` | [`handle:entity`](README.md#handles) | O passageiro, também um jogador. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Da posição do veículo aos pés do passageiro, sem girar com o veículo e sem descontar nada pela forma como o passageiro é preso. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_held

A que altura dos pés uma entidade é presa por aquilo em que está montada, `getVehicleAttachmentPoint`, girado como ela está: um assento menos isto é onde ficam seus pés.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | O passageiro, também um jogador. |
| `vehicle` | [`handle:entity`](README.md#handles) | Aquilo em que está ou vai estar montado. |

Resultado: [`layout:Vec3`](types.md#vec3). Quanto.

## live_entity_spawn_data

O que os clientes que conhecem o tipo recebem no lugar de `add_entity` quando começam a ver uma entidade do tipo do plugin: um payload personalizado cujo corpo é o de `add_entity`, com o ID da entidade primeiro, seguido do payload dado aqui. Não é salvo. Os jogadores perto de uma entidade que `live_entity_spawn` adiciona recebem os pacotes dela quando a chamada live termina, antes de qualquer payload que essa chamada envie, então defina-o logo depois disso. Nada é enviado a quem já a vê.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `channel` | `str` | O canal de payload personalizado, ou nada para voltar a `add_entity`. |
| `payload` | `bytes` | O que vem depois do corpo de `add_entity`. |
| `when_seen` | `bool` | Se o payload é pedido com a chamada live `entity_seen` cada vez que um jogador começa a vê-la. O que é dado aqui serve então só para quem começa antes de esta chamada live terminar, e pode ser nada. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_numbered

A entidade com um ID de rede em um mundo, também a de um jogador, `Level.getEntity`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `id` | `i32` | O ID de rede. |

Resultado: [`handle:entity`](README.md#handles). A entidade.

## live_entity_extra

Dá a uma entidade que não é do plugin um valor sincronizado além dos que sua classe tem no vanilla, como faz o `defineId` de um mod, ou o define de novo. Sai em um pacote próprio quando o tick termina, se o valor mudou, para quem vê a entidade, também o jogador de quem ela é, e para quem passar a vê-la depois. Só o recebem os clientes que têm os tipos de entidade, itens ou blocos do plugin. Não é salvo, e uma entidade que vai para outro mundo é outra.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `place` | `u32` | Qual: 0 é o primeiro depois do último que sua classe tem no vanilla. |
| `serializer` | `u32` | O ID de rede do seu serializador, na numeração dos clientes. |
| `value` | `bytes` | O valor como seu serializador o escreve, ou nada para não enviá-lo mais. Quem já recebeu um o mantém. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_watch

Pede mais chamadas live sobre as entidades do vanilla de um tipo: de uma criatura, de um carrinho ou de um barco, ou de itens. Vale até a instância terminar. `entity_load` também vem para as que já estão lá, quando esta chamada termina.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade, um dos do vanilla. |
| `what` | `u32` | Bits de `LiveWatch`, ou 0 para nenhum. |

Retorna 0 se a operação for bem-sucedida.

## live_block_projectile

Faz um bloco do vanilla reagir ao projétil que o atinge, `onProjectileHit`, como um sino que toca ou uma flor do coro que quebra: retorna se o bloco é dos que reagem a um projétil. Do projétil são lidos a velocidade, se está em chamas e o tipo. Nenhum plugin é avisado, nem com `projectile_hit` nem com um callback.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | O X do bloco. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |
| `side` | `u32` | O lado que atingiu: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. |
| `at` | [`layout:Vec3`](types.md#vec3) | Onde atingiu. |
| `projectile` | [`handle:entity`](README.md#handles) | O projétil, nesse mundo. |
| `owner` | [`handle:entity`](README.md#handles) | De quem é, `getOwner`, ou 0. Pode ser um identificador nulo. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_entity_attacked

Faz o que vem depois de uma entidade viva ferir outra, além do dano: o atacante passa a ser quem a feriu por último, `setLastHurtMob`, então seus lobos domesticados vão atrás dela, e o que a vítima veste e o que o atacante segura fazem o que seus encantamentos fazem nesse momento, `EnchantmentHelper.doPostAttackEffects`, como espinhos que devolvem o dano. Chame-a depois de `live_entity_hurt` se ela respondeu 1.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Quem sofreu o dano. |
| `attacker` | [`handle:entity`](README.md#handles) | Quem está por trás, ou 0. Pode ser um identificador nulo. |
| `direct` | [`handle:entity`](README.md#handles) | O que o causou, como um projétil, no mundo da vítima, ou 0 se é o próprio atacante. Pode ser um identificador nulo. |
| `damage` | `str` | O ID do tipo de dano. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_event

Envia um evento de uma entidade a quem a vê, também ao jogador de quem ela é, `broadcastEntityEvent`: 46 para as partículas de um teletransporte, por exemplo. Só os clientes fazem algo com ele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `event` | `u32` | O número do evento, de 0 a 127. |

Retorna 0 se a operação for bem-sucedida.

## live_tree

O que uma muda se tornaria ali, sem fazê-la crescer: sua árvore cresce em um mundo próprio, com o bloco abaixo da muda (terra para qualquer um de `#minecraft:dirt`) em toda parte abaixo dela, com as do seu tipo entre as 8 ao redor ao lado dela e com ar no resto, a partir da aleatoriedade do mundo, que continua como se ela tivesse crescido. Podzol não é posto em lugar nenhum. A primeira chamada em um mundo demora mais, pois cria o que faz as árvores crescerem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | O X da muda. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |
| `state` | `u32` | O ID em tempo de execução do seu estado de bloco. |

Resultado: `bytes`. Cada bloco que a árvore pôs, como ficou: seu X, Y e Z a partir da muda, cada um um `i32` little-endian, e seu estado, um `u32` little-endian. Ar onde estavam as mudas de que cresceu. Nada se nenhuma cresceu.

## live_entity_through

Deixa uma entidade atravessar um bloco, com o qual ela então não colide. É um bloco de cada vez, e não é salvo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, também a de um jogador. |
| `x` | `i32` | O X do bloco. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |
| `on` | `bool` | False para nenhum bloco, onde quer que estivesse o anterior. |

Retorna 0 se a operação for bem-sucedida.

## live_dispense

Ejeta uma unidade de uma pilha como um ejetor ali faria, segundo o `minecraft:dispense_behavior` do item, sem um ejetor: com seu som e sua fumaça. `not_found` se os chunks ao redor não estão carregados, e `conflict` se outro plugin protege o lugar à frente. Não se pergunta pelos itens do próprio plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | O X do ejetor. |
| `y` | `i32` | Seu Y. |
| `z` | `i32` | Seu Z. |
| `state` | `u32` | O ID em tempo de execução do seu estado de bloco, cujo `facing` diz a direção. |
| `stack` | `bytes` | A pilha de itens. |

Resultado: `bytes`. A pilha como fica: uma unidade a menos, desgastada, aquilo em que se transformou, ou como estava se nada aconteceu. O que ela deixa além disso, como um balde vazio de vários, é lançado à frente.

## live_entity_block_effects

Faz os blocos agirem sobre uma entidade do próprio plugin, `applyEffectsFromBlocks`, de onde ela estava no início do seu último tick até onde está: portais, teias, colunas de bolhas, neve fofa, mel, placas de pressão, cordas de armadilha, fogo e água, e os `inside` e `step_on` dos plugins. Para uma que o plugin move, uma vez por tick depois do movimento. Um portal a leva no seu próximo tick. Uma sem física não é afetada por nenhum.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `alive` | `bool` | Se conta como entidade viva, sobre a qual agem placas de pressão de pedra, arbustos de frutas, fogueiras e blocos de magma. |

Resultado: `bytes`. O que a feriria, em ordem: para cada um, o ID em tempo de execução de um tipo de dano, um `u32` little-endian, e quanto, um `f32` little-endian. Ela não sofre esse dano, e seus `fire_ticks` são definidos e apagados, mas não descontados: as duas coisas cabem ao plugin.

## live_may_build_as

`live_may_build` para alguém que não precisa estar no servidor, pelo seu UUID: se é operador, ou a posição está fora da proteção do ponto de nascimento, e dentro da borda e da altura do mundo, onde nenhum `world_guards_set` de um plugin o impede de construir ou quebrar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Seu UUID. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_block_boxes

Dá a um bloco do plugin caixas próprias onde ele está, no lugar do `collision` e do `outline` do seu estado: elas param o que se move, os projéteis as atingem e as linhas que seguem contornos, também as de `live_clip`, as encontram. Se o estado tem um `collision` vazio, são só o seu `outline`, e nada que se move é parado por elas, projéteis inclusive. Para um bloco cuja definição tem `own_shape`, senão `unsupported`. Somem com o bloco, sua entidade de bloco ou seu chunk, e não são salvas nem enviadas aos clientes: defina-as quando a entidade de bloco carregar e quando mudar aquilo de que dependem. O que fica em cima do bloco ou pende dele ainda segue seu `support`. `not_found` se o chunk não está carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `boxes` | `bytes` | Até 64 caixas, cada uma `x0`, `y0`, `z0`, `x1`, `y1`, `z1` como `f32` little-endian em dezesseis avos de bloco, de -16 a 32. Nenhuma para um bloco que nada encontra. |
| `set` | `bool` | False para voltar à forma do seu estado, sem caixas. |

Retorna 0 se a operação for bem-sucedida.

## live_may_use

Se o modo de jogo de um jogador o deixa usar uma pilha em um bloco ou quebrar o bloco com ela, `mayUseItemAt` e `blockActionRestricted`: sempre onde ele pode construir e, do contrário, no modo aventura, quando o `can_place_on` ou o `can_break` da pilha inclui o bloco. Um espectador não quebra nada. A proteção do ponto de nascimento e a borda do mundo cabem a `live_may_build`. `not_found` se o chunk não está carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `x` | `i32` | O X do próprio bloco, não do lugar ao lado. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `stack` | `bytes` | A pilha, ou nada para uma mão vazia. |
| `breaks` | `bool` | Se é para quebrar o bloco; senão, para usar a pilha nele. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_entity_swing

Balança o braço de um jogador, uma criatura ou um suporte de armaduras para quem os vê, `swing` com `SwingAnimation.DEFAULT`. Como no vanilla, nada é enviado enquanto um balanço anterior está na primeira metade, nem para um jogador cujo item nessa mão tem `swings` false. A força de ataque do jogador fica como está. `bad_argument` para o que não é vivo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | De quem é o braço. |
| `hand` | `u32` | A mão: 0 principal, 1 secundária. |
| `to_self` | `bool` | Se o cliente do próprio jogador também é avisado, para um balanço que ele não começou por si mesmo. Não é lido para os demais. |

Retorna 0 se a operação for bem-sucedida.

## live_map

O que um mapa tem. `not_found` para um sem dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `map` | `i32` | Seu ID, o `minecraft:map_id` de uma pilha. |

Resultado: [`layout:LiveMap`](types.md#livemap). O mapa.

## live_map_mark

Põe uma marca em um mapa, ou muda a do plugin com essa chave: retorna se ela é mostrada, o que acontece a até 63 pixels do centro do mapa. Uma mais distante também é guardada. É salva com o mapa, também enquanto o plugin está ausente, e mostrada enquanto o plugin está carregado. Uma cópia que uma bancada de cartografia bloqueia também a tem; uma que ela amplia, não. Um cliente sem uma entrada para o tipo do plugin não a recebe. `not_found` para um mapa sem dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `map` | `i32` | O ID do mapa. |
| `key` | `str` | A chave da marca, de 1 a 256 bytes. As chaves de outros plugins são separadas. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Sua aparência, uma entrada de `map_decoration_type`, do plugin ou do vanilla. |
| `x` | `f64` | O X no mundo. |
| `z` | `f64` | O Z no mundo. |
| `label` | `bytes` | O nome embaixo dela, um componente de texto NBT sem nome, ou nada. |
| `data` | `bytes` | Até 32.768 bytes do próprio plugin, que `map_mark_check` e `live_map_mark_data` devolvem. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_map_unmark

Tira de um mapa uma das marcas do plugin: retorna se havia uma com essa chave. `not_found` para um mapa sem dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `map` | `i32` | O ID do mapa. |
| `key` | `str` | A chave da marca. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_map_mark_data

Os bytes do próprio plugin de uma das suas marcas. `not_found` se o mapa não tem essa marca, ou não tem dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `map` | `i32` | O ID do mapa. |
| `key` | `str` | A chave da marca. |

Resultado: `bytes`. O que `live_map_mark` recebeu por último.

## live_data_fix

Atualiza um valor de uma versão anterior do jogo para a desta, como o servidor faz com seus próprios salvamentos. `kind` é `structure` para um modelo de estrutura inteiro, `DataFixTypes.STRUCTURE`, `text_component` para um texto, `block_state` para um estado de bloco, `Name` e `Properties`, ou `item_stack` para uma pilha com o que há nela. Um valor tão novo quanto esta versão volta como estava, assim como o que só um mod conhece. `not_found` para outro tipo, `bad_layout` se os bytes não são NBT e `bad_argument` se o valor não pode ser lido como esse tipo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` ou `item_stack`. |
| `nbt` | `bytes` | O valor, NBT sem nome. |
| `version` | `i32` | A versão de dados com que foi salvo, `DataVersion`. |

Resultado: `bytes`. O valor como esta versão o tem, NBT sem nome.

## live_block_placed

Faz o que o bloco de uma posição faz depois de ser colocado, `Block.setPlacedBy` sem ninguém que o colocou: a outra metade de uma cama e de uma porta, o wither de um padrão completo, a linha de uma corda de armadilha, a energia de um bloco de comando. Chame-a depois de `live_block_set`. Um bloco que não tem nada a fazer nesse caso não faz nada. `conflict` se outro plugin protege a posição.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `stack` | `bytes` | A pilha com que é colocado, ou nada. |

Retorna 0 se a operação for bem-sucedida.

## live_guarded

Se o que outros plugins protegem com `world_guards_set` impede este plugin de mudar uma posição: o bloco, o que ele contém e as entidades nele, o que ali é recusado a `live_block_set`, `live_container_set`, `live_entity_remove` e semelhantes. Um plugin que move algo em duas chamadas pergunta antes; senão, o que não conseguiu tirar ele entrega mesmo assim. A metade de um baú duplo conta como protegida se qualquer uma das duas estiver. As proteções do próprio plugin não contam. As próprias entidades, e o que os próprios blocos contêm, ele pode mudar mesmo onde isto dá 2. O chunk não precisa estar carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `u32`. 0 se nenhuma proteção impede o plugin de mudar algo no mundo, e então não é preciso perguntar por outras posições antes da próxima chamada; 1 se alguma impede, mas não aqui; 2 se alguma impede aqui.

## live_chunk_pause

Pausa um chunk, ou o retoma, a partir do início do próximo tick do mundo. Um chunk pausado continua carregado, e os jogadores ainda podem vê-lo, andar nele e alterá-lo, mas suas entidades, entidades de bloco, ticks agendados e ticks aleatórios ficam parados, como além da distância de simulação. Nada nele, exceto jogadores, é empurrado, nem por colisões nem por explosões. O que está montado em algo continua ou para junto com o que o carrega, mas os jogadores sempre continuam e podem descer. Nenhum mob surge nele, nem naturalmente nem como patrulhas, phantoms, gatos, cercos ou vendedores ambulantes. Os mobs que já estão nele não desaparecem, mas ainda contam para os limites de mobs. Ao ser retomado, seus ticks agendados e os tempos de espera de seus funis têm o mesmo tempo restante de antes, mesmo que ele tenha sido salvo ou descarregado nesse meio-tempo, e um tick agendado durante a pausa espera todo o seu atraso. Também funciona com um chunk que ainda não foi carregado. Um plugin pode manter pausados até 65.536 chunks de cada mundo, carregados ou não, e mais um dá `budget_exceeded`. Um chunk continua quando nenhum plugin o mantém pausado. As proteções de `world_guards_set` não impedem uma pausa. As pausas não são salvas. Elas continuam quando uma chamada do plugin falha e quando ele é recarregado, então retome em `stop` o que a nova versão talvez não queira pausado. Elas terminam quando o plugin é desativado ou removido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk. |
| `chunk_z` | `i32` | A coordenada Z do chunk. |
| `on` | `bool` | `true` para pausá-lo, `false` para retomá-lo. |

Retorna 0 se a operação for bem-sucedida.

## live_storage_read

Lê por um lado o armazenamento de recursos de outros plugins em uma posição, como a Transfer API do Fabric lê um `Storage<T>`. Só é possível acessar um bloco cuja definição tenha `storage: 1b`, e a instância dele responde `storage_read`. Dá `not_found` quando não há armazenamento desse tipo ali ou o armazenamento de um terceiro plugin seria acessado, `budget_exceeded` quando o tempo do tick para outros plugins acabou, então a instância do bloco não foi consultada, e `service_failed` quando ela foi consultada e falhou ou respondeu algo impossível. O armazenamento do próprio plugin e os blocos vanilla também dão `not_found`. Existe a partir da API de plugins 1.69; quem dá suporte a servidores mais antigos deve verificar antes se `abi_version()` é pelo menos `0x10045`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | O lado: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste, ou 6 para nenhum. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | O que o armazenamento contém. |

Resultado: `bytes`. Cada visão que o lado alcança, em ordem: seu tamanho como `u32` little-endian, o tamanho da variante como `u32` little-endian, a variante, e a quantidade e a capacidade como `i64` little-endian.

## live_storage_move

Coloca um recurso no armazenamento de outros plugins em uma posição, ou o retira dele, como `Storage.insert` e `Storage.extract` da Transfer API do Fabric. Só é possível acessar um bloco cuja definição tenha `storage: 1b`, e a instância dele responde `storage_move`. Só o mesmo recurso com os mesmos componentes é movido. Com `simulate` verdadeiro nada muda e a resposta é apenas quanto seria movido. Dá `bad_argument` para uma quantidade negativa, um lado acima de 6, um tipo ou recurso desconhecido, uma variante malformada ou uma variante vazia para um item ou fluido; `conflict` quando um movimento real é pedido e outro plugin protege o bloco; `not_found` quando não há esse armazenamento ou o armazenamento de um terceiro plugin seria acessado; `budget_exceeded` quando o tempo do tick para outros plugins acabou, então nada foi movido; e `service_failed` quando a instância do bloco foi consultada e falhou: ela pode ter movido o recurso antes, e não há transação para desfazer isso. Depois de uma chamada que retirou algo, as duas seguintes que colocam algo não são recusadas pelo tempo do tick, para que ele possa ir para outro lugar ou voltar. O armazenamento do próprio plugin e os blocos vanilla dão `not_found`. Existe a partir da API de plugins 1.69; quem dá suporte a servidores mais antigos deve verificar antes se `abi_version()` é pelo menos `0x10045`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | O lado: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste, ou 6 para nenhum. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | O que o armazenamento contém. |
| `variant` | `bytes` | A variante do recurso: vazia para energia; para um item ou fluido, o ID em tempo de execução como `u32` little-endian e, se houver componentes, um composto NBT binário sem nome. |
| `amount` | `i64` | A quantidade máxima a mover: unidades de itens, droplets de fluido ou unidades de energia. |
| `take` | `bool` | Se é retirado; caso contrário, é colocado. |
| `simulate` | `bool` | Se apenas informa quanto seria movido. |

Resultado: `i64`. A quantidade movida, ou que seria movida com `simulate`: unidades de itens, droplets de fluido ou unidades de energia.

## live_entity_swing_animation

Move o braço de um ser vivo na hora. Segue as regras de `live_entity_swing` com a animação e a duração básica que você escolher.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura ou um suporte de armaduras. |
| `hand` | `u32` | 0 para a mão principal e 1 para a secundária. |
| `kind` | `u32` | 0 sem animação, 1 para um golpe e 2 para uma estocada. |
| `duration` | `i32` | Duração básica em ticks, no mínimo zero. |
| `to_self` | `bool` | Enviar a animação também ao jogador que move o braço. |

Retorna 0 se a operação for bem-sucedida.

## live_entity_get

Lê `fishing_max_distance`, `air_drag`, `default_gravity` e `gravity` e, desde a 1.175, também `sitting` e o que um mob está fazendo, ou seja, `interested` e os campos seguintes. Retorna `unsupported` para outros campos, valores de movimento indisponíveis ou `sitting` no que não pode se sentar, `bad_argument` para campos desconhecidos ou que uma entidade desse tipo não tem e `stale_handle` se a entidade não existe mais. O que um mob está fazendo também pode resultar em `not_found` se o chunk dele não estiver totalmente carregado, e em `conflict` ou `out_of_region` enquanto uma região o estiver usando.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade. |
| `what` | [`enum:LiveField`](types.md#livefield) | Qual. |

Resultado: `f64`. O número, 0 ou 1 para um que é verdadeiro ou falso.

## live_entity_hurt_animation

Exibe a animação de impacto imediatamente. Os destinatários e a direção seguem as regras de `entity_hurt_animation`. Não causa dano nem empurra a entidade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | O jogador, mob ou suporte de armadura que vai parecer ter sido atingido. |
| `yaw` | `f32` | Direção do impacto em graus, no sentido horário a partir da frente. O valor precisa ser finito. Só a câmera do jogador atingido usa esse valor. |
| `viewer` | [`handle:player`](README.md#handles) | Um destinatário, que pode ser o próprio jogador atingido. Quando omitido, todos os jogadores que acompanham a entidade veem o impacto, exceto o atingido. Pode ser um identificador nulo. |
| `to_self` | `bool` | Mostrar também ao jogador atingido, além do destinatário ou dos jogadores que acompanham a entidade. É ignorado para outras entidades. |

Retorna 0 se a operação for bem-sucedida.

## live_minecart_explode

Detona imediatamente um carrinho com TNT. Retorna true se houver uma explosão. O carrinho determina a potência. Um carrinho com o pavio aceso preserva os trilhos e os blocos que os sustentam. Com `tnt_explodes` desativado, não há explosão e só são removidos carrinhos com o pavio aceso. Resulta em `conflict` se uma regra de proteção recusar, se o carrinho já estiver explodindo, se ele pertencer a outra região neste tick ou se o próprio movimento ou a potência dele não forem finitos. Resulta em `not_found` em um chunk que não está totalmente carregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Um carrinho com TNT. |
| `igniter` | [`handle:entity`](README.md#handles) | A quem o dano é atribuído, ou 0 para quem acendeu o pavio. Pode ser um identificador nulo. |
| `speed` | `f64` | A velocidade em blocos por tick. Mais velocidade dá uma explosão mais forte, até 5. Passe -1 para usar a velocidade horizontal do próprio carrinho. Outro valor negativo, ou um que não seja finito, resulta em `bad_argument`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_raider

Lê a invasão atual de um invasor carregado. Uma mudança pendente pode resultar em `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma bruxa, um illager ou um devastador. |

Resultado: [`layout:LiveRaider`](types.md#liveraider). O mundo do invasor e sua participação na invasão.

## live_raider_join

Coloca um invasor na última onda de uma invasão, como o jogo faz ao recrutar. Ele nunca se torna o líder da onda. Retorna false se a invasão já contar com ele. Resulta em `not_found` se a invasão não existir ou se o chunk do invasor ou do centro da invasão não estiver totalmente carregado. Resulta em `conflict` se uma regra de proteção recusar, se outra invasão contar com o invasor, se a invasão tiver acabado, não estiver ativa ou não for a mais próxima em um raio de 96 blocos, se a regra `raids` estiver desativada, se o invasor estiver em outro mundo, não puder ser recrutado ou estiver inativo há mais de 2.400 ticks, ou se uma região o estiver usando.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um invasor vivo. |
| `world` | [`handle:world`](README.md#handles) | O mundo ao qual pertencem o invasor e a invasão. |
| `raid` | `i32` | O ID da invasão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_raider_leave

Tira um invasor da invasão sem dar o crédito a ninguém. Retorna false se nenhuma invasão contava com ele. Resulta em `not_found` se o chunk dele não estiver totalmente carregado e em `conflict` se uma regra de proteção na posição do invasor ou no centro da invasão recusar ou se uma região o estiver usando.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um invasor vivo. |
| `may_rejoin` | `bool` | Se ele pode ser recrutado de novo. Com true, uma invasão próxima pode pegá-lo de volta em até um segundo. Também vale para um invasor fora de uma invasão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_player_hook

Procura o anzol atual do jogador neste mundo. Retorna `not_found` se a linha não foi lançada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O pescador. |

Resultado: [`handle:entity`](README.md#handles). O anzol deste lançamento.

## live_hook_pull

Puxa a captura em direção ao pescador sem recolher a linha. Retorna false se nada estiver preso. Uma linha além do comprimento máximo retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Um anzol ativo do pescador. Uma proteção ou uma captura inacessível retorna `conflict`. Um anzol que já não existe retorna `stale_handle` e outra entidade retorna `bad_argument`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_hook_retrieve

Recolhe o anzol e retorna o custo de durabilidade sem desgastar a vara. Se faltar a vara, retorna `conflict`. Uma linha além do comprimento máximo termina sem captura e retorna 0.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Um anzol ativo do pescador. Uma proteção ou uma captura inacessível retorna `conflict`. Um anzol que já não existe retorna `stale_handle` e outra entidade retorna `bad_argument`. |
| `hand` | `u32` | A mão que segura a vara, 0 para a principal ou 1 para a secundária. |

Retorna a quantidade. O custo em pontos de durabilidade.

## live_craft_preview

Simula uma fabricação na ordem das receitas sem alterar inventários. Retorna `not_found` se não houver resultado ou `pending` se uma receita anterior ainda aguardar a resposta do plugin responsável. Não executa callbacks. É uma fabricação na grade de um jogador ou em uma bancada de trabalho, não em um fabricador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo cujos mapas a receita de um mapa lê. |
| `width` | `u32` | A largura da grade, de 1 a 16. |
| `height` | `u32` | Sua altura, de 1 a 16. |
| `grid` | `bytes` | Suas pilhas linha por linha, cada uma precedida do seu tamanho como `u32` little-endian. |

Resultado: `bytes`. O ID da receita em UTF-8, a pilha resultante e uma pilha por célula original após a fabricação. Depois, quantas sobras não couberam, como `u32` little-endian, e para cada uma o seu slot como `u32` little-endian e a sua pilha, na ordem dos slots. O ID e cada pilha começam com seu tamanho em bytes como `u32` little-endian. Versões futuras podem acrescentar dados no fim, então ignore o que vier depois.

## live_item_info

Lê o que os componentes padrão de um item não dizem, seja de vanilla ou de um plugin: o bloco que ele coloca e se cabe em itens contêineres. Uma caixa de shulker não cabe, nem um item de plugin cuja definição diga isso com `can_fit_inside_container` ou cujo bloco tenha uma caixa de shulker como `template`. `item_crafting_remainder` dá o que ele deixa na fabricação. Retorna `bad_argument` para o ar, `not_found` para um item desconhecido ou desativado e `unsupported` enquanto o servidor não estiver pronto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | `u32` | O ID em execução do item. |

Resultado: `bytes`. Um composto NBT binário sem nome: `block` (Long), o handle `registry_entry` do bloco que ele coloca, ausente se não colocar nenhum, e `can_fit_inside_container` (Byte, 0 ou 1), se cabe em uma caixa de shulker ou uma trouxa. Versões futuras podem adicionar chaves.

## live_fluid_info

Lê como é um fluido: a água, a lava ou o de um plugin. Com `world`, como ele corre naquele mundo. A lava é mais rápida e vai mais longe onde a dimensão tem lava rápida, como o Nether, e as regras do jogo dizem se duas fontes de água ou de lava formam uma terceira. Com 0, como no Overworld com as regras padrão. O fluido de um plugin é igual em todos os mundos. Dá `bad_argument` para `minecraft:empty`, `not_found` para um fluido desconhecido ou aposentado, `stale_handle` para um mundo que não está carregado e `unsupported` enquanto o servidor não está pronto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo em que ele corre, ou 0 para os padrões. Pode ser um identificador nulo. |
| `fluid` | `u32` | O ID de execução do fluido. |

Resultado: `bytes`. Um composto NBT binário sem nome: `translation_key` (String), a chave que o cliente traduz para o nome dele; `block` e `bucket` (Long), os handles `registry_entry` do bloco e do balde dele, ausentes quando não há; `tick_rate` (Int), os ticks entre os passos; `spread` (Int), quantos blocos ele corre em terreno plano; `slope_distance` (Int), até onde ele procura uma descida; `source_conversion` (Byte, 0 ou 1), se duas fontes formam uma terceira; `physics` (String), `none`, `water` ou `lava`; e `fall_distance` (Float), a parte de uma queda que resta depois de cada movimento nele. Versões posteriores podem acrescentar chaves e tipos de `physics`.

## live_sign_editor

O jogador que tem a vez de editar uma placa carregada. O servidor continua verificando o texto que ele envia. Retorna `not_found` se não houver editor ou a placa não estiver carregada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da placa. |
| `x` | `i32` | X do bloco. |
| `y` | `i32` | Y do bloco. |
| `z` | `i32` | Z do bloco. |

Resultado: [`layout:Uuid`](types.md#uuid). O UUID do editor.

## live_sign_editor_set

Reserva a placa para um jogador próximo que possa construir ou libera a placa. Para reservar, ambos os lados precisam ser editáveis e estar sem cera. Uma proteção ou outro editor resulta em `conflict`. Uma recusa resulta em `denied`. 0 libera a placa seja de quem for, então confira antes com `live_sign_editor` se é o seu jogador.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da placa. |
| `x` | `i32` | X do bloco. |
| `y` | `i32` | Y do bloco. |
| `z` | `i32` | Z do bloco. |
| `player` | [`handle:player`](README.md#handles) | Um jogador conectado neste mundo ou 0 para liberar a placa. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_explode_with_source

Provoca uma explosão com uma entidade de origem. Outros plugins podem cancelá-la, mudar a potência ou poupar blocos. O chunk do centro precisa estar carregado. Retorna true se houve explosão e false se não houve, normalmente porque foi cancelada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `power` | `f32` | Potência de 0 a 128, 4 para TNT. |
| `fire` | `bool` | Se deixa fogo. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | O que ela faz com os blocos. |
| `source` | [`handle:entity`](README.md#handles) | A entidade que causou a explosão. |
| `damage` | `str` | O ID do tipo de dano, ou nada para o próprio de uma explosão. |
| `flags` | `u32` | Bits de `LiveExplodeFlag`. Qualquer outro bit dá `bad_argument`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_score_triggerable

Verifica se o titular pode usar `/trigger`. Retorna false se a pontuação não existir, estiver bloqueada ou o critério for outro. Retorna `not_found` se o objetivo não existir e `bad_argument` se o nome do titular estiver vazio ou for longo demais para enviar ou salvar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `holder` | `str` | O nome de um jogador ou de outro titular da pontuação. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_score_set_triggerable

Retorna true se mudou o fato de o titular poder usar `/trigger`. Se a pontuação não existir, desbloquear a cria com valor zero e bloquear não faz nada. Retorna `conflict` se o critério não for `trigger`, `not_found` se o objetivo não existir e `bad_argument` se o nome do titular estiver vazio ou for longo demais para enviar ou salvar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `holder` | `str` | O nome de um jogador ou de outro titular da pontuação. |
| `triggerable` | `bool` | Use true para permitir um uso de `/trigger` ou false para bloquear a pontuação. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_player_stack_cooldown

Lê ou altera o tempo de espera do jogador para o grupo usado pela pilha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `stack` | `bytes` | Uma pilha não vazia da instância ao vivo. `bad_argument` se estiver vazia ou for inválida. |
| `ticks` | `i32` | Ticks a partir de agora, 0 para remover a espera ou -1 para consultar. `bad_argument` se o fim passar do limite do relógio. |

Retorna a quantidade. Os ticks que restavam antes da chamada.

## live_environment

Lê as regras da dimensão com a hora e o clima atuais, antes das mudanças do bioma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |

Resultado: `bytes`. Composto NBT com indicadores em bytes e probabilidades em floats. `infiniburn` é o nome opcional de uma tag de blocos. As duas regras de cama descrevem as condições para dormir, definir o ponto de renascimento e destruir a cama. Indicadores: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Probabilidades: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Regras de cama: `bed_rule`, `straw_bed_rule`, cada uma um composto com as strings `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) e os bytes `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Versões futuras podem adicionar chaves e condições, então ignore as que você não conhece.

## live_environment_at

Inclui o bioma deste bloco. Retorna `not_found` se não houver um chunk completo. Não carrega chunks.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo carregado. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Um composto com as mesmas chaves que `live_environment` retorna.

## live_entity_sounds

Consulta os sons mesmo se a entidade estiver silenciada. A consulta não reproduz sons, não altera o estado nem consome números aleatórios. `ambient` reflete o estado atual e retorna o som habitual quando a escolha seria aleatória.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma entidade ativa. |
| `damage` | `str` | Tipo de dano usado para escolher o som do jogador ferido e verificar a armadura do lobo. Um tipo desconhecido retorna `not_found`. |

Resultado: `bytes`. Um composto NBT sempre inclui `source` (Int, um valor de `SoundSource`), `step_from_block` (Byte, 0 ou 1) e os IDs de som `swim`, `splash`, `fast_splash` (String). Os IDs opcionais do tipo String são `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Sons indisponíveis ou desativados são omitidos. Se faltar `step`, o valor 1 indica que o bloco sob os pés determina o som e 0 indica que não há som de passos habitual. Só os mobs têm `volume` (Float) e `ambient_interval` (Int, em ticks). Um manequim não tem nenhum dos dois. Ignore as chaves desconhecidas adicionadas no futuro.

## live_clip_hits

Percorre as células na ordem de `live_clip` com os extremos originais, até 4096 blocos por eixo. Se o segmento atingir um bloco e um fluido na mesma célula, retorna os dois contatos, o mais próximo primeiro. Em caso de empate exato, o bloco vem primeiro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `from` | [`layout:Vec3`](types.md#vec3) | Onde começa. |
| `to` | [`layout:Vec3`](types.md#vec3) | Onde termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Que forma de cada bloco conta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Que fluidos contam. |

Resultado: [`layouts:LiveRayHit`](types.md#liverayhit). Um `LiveRayHit` por contato. Com os fluidos desativados, só restam os contatos com blocos. Se não houver contato ou o segmento tiver comprimento zero, a lista fica vazia.

## live_entity_weapon

Lê a pilha do ataque no momento da chamada ao vivo, incluindo alterações anteriores feitas ao vivo. A chamada retorna `conflict` se outra thread estiver responsável pela entidade.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma entidade de qualquer mundo carregado. |

Resultado: `bytes`. O mesmo composto e limite de tamanho de `entity_weapon`. Use `AttackWeapon.live` para ler.

## live_player_stat_edit

Altera uma estatística imediatamente sem conceder pontos nem redefinir objetivos. Confere a contagem com as alterações pendentes. Retorna `conflict` se o total for diferente ou a chave for ambígua, `not_found` para uma estatística desconhecida e `bad_argument` para uma alteração inválida ou um resultado fora do intervalo de 0 a 2147483647.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `kind` | `str` | O tipo da estatística, `minecraft:custom` ou `minecraft:used`, por exemplo. |
| `name` | `str` | O que ela conta. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | A alteração a aplicar. |
| `amount` | `i32` | A nova contagem ou o valor a somar ou subtrair. |
| `expected` | `i32` | A contagem esperada ou -1 para pular a comparação. |

Retorna a quantidade. A contagem resultante.

## live_team

Lê uma equipe existente do placar. Se a equipe não existir, retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome exato da equipe, que não pode ser vazio. Se passar de 128 bytes em UTF-8, retorna `budget_exceeded`. |

Resultado: `bytes`. Um composto NBT sem nome de até 256 KiB. Contém a string `name` e os inteiros `serial` (positivo) e `count` (número de membros). `title`, `prefix` e `suffix` são componentes de texto. O inteiro `color` vai de 0 a 15, ou vale -1 para indicar ausência de cor. `friendly_fire` e `see_friendly_invisibles` são bytes com valor 0 ou 1. As strings `name_tag_visibility` e `death_message_visibility` valem `always`, `never`, `hideForOtherTeams` ou `hideForOwnTeam`, e `collision_rule` vale `always`, `never`, `pushOtherTeams` ou `pushOwnTeam`. Versões futuras podem adicionar cores e regras.

## live_team_of

Consulta a equipe de uma entrada do placar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `holder` | `str` | A entrada exata, que não pode ser vazia. Se passar de 1.024 bytes em UTF-8, retorna `budget_exceeded`. |

Resultado: `bytes`. O mesmo instantâneo de `live_team`, ou zero bytes se a entrada não tiver equipe.

## live_team_entry

Obtém a entrada da entidade no placar. Um identificador que perdeu a validade resulta em `stale_handle`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, que pode ser um jogador. |

Resultado: `str`. O nome do jogador ou o UUID de outra entidade em texto. Uma parte de um dragão ender dá o UUID do dragão.

## live_team_members

Lê todos os membros na ordem do jogo. Se a equipe não existir, retorna `not_found`. Se o número de série não corresponder, retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome exato da equipe, que não pode ser vazio. Se passar de 128 bytes em UTF-8, retorna `budget_exceeded`. |
| `serial` | `i32` | O número de série positivo do instantâneo, válido apenas durante esta execução do servidor. |

Resultado: `bytes`. Uma lista NBT sem nome com até 4.096 strings e 1 MiB. Se passar de um limite, retorna `budget_exceeded`.

## live_team_edit

Altera uma equipe existente de imediato. Mantém as configurações omitidas. Só retorna true se algum valor mudar. Se a equipe não existir, retorna `not_found`. Se o número de série não corresponder, retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome exato da equipe, que não pode ser vazio. Se passar de 128 bytes em UTF-8, retorna `budget_exceeded`. |
| `serial` | `i32` | O número de série positivo do instantâneo, válido apenas durante esta execução do servidor. |
| `changes` | `bytes` | Um composto NBT sem nome, não vazio, de até 256 KiB. Use as configurações de `live_team`. Os campos `name`, `serial` e `count` são somente leitura. Campos desconhecidos ou dados malformados resultam em `bad_argument`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_team_move

Verifica as duas equipes e todas as entradas antes de mover qualquer uma delas, mesmo se a origem e o destino forem iguais. Se faltar uma equipe, retorna `not_found`. Se o número de série ou a equipe de uma entrada não corresponder, retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `source` | `str` | O nome exato da equipe de origem, ou uma string vazia para exigir entradas sem equipe. |
| `source_serial` | `i32` | O número de série positivo da equipe, ou 0 se o nome estiver vazio. |
| `destination` | `str` | O nome exato da equipe de destino, ou uma string vazia para sair da equipe. |
| `destination_serial` | `i32` | O número de série positivo da equipe, ou 0 se o nome estiver vazio. |
| `entries` | `bytes` | Uma lista NBT sem nome com 1 a 256 strings distintas e não vazias, de até 1.024 bytes em UTF-8 cada e 1 MiB no total. Dados inválidos resultam em `bad_argument`. Exceder um limite resulta em `budget_exceeded`. O mesmo ocorre se, após a mudança, o nome, as configurações e os membros da equipe de destino passassem de 1 MiB no total. |

Retorna a quantidade. O número de entradas que mudaram de equipe.

## live_spawner

Lê os valores atuais de um gerador de criaturas comum. Retorna `not_found` se o chunk não estiver carregado ou não houver um gerador desse tipo ali. Uma resposta com mais de 1 MiB retorna `budget_exceeded`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Um composto NBT sem nome de até 1 MiB. Os sete contadores são inteiros. Inclui `SpawnData` e `SpawnPotentials` quando presentes e os bytes `player_in_range` e `spawner_blocks_work`. A leitura não consome números aleatórios.

## live_cart_spawner

Lê os valores atuais de um carrinho com gerador. Retorna `not_found` se não for um carrinho com gerador carregado e `conflict` enquanto outra região o processa. Uma resposta com mais de 1 MiB retorna `budget_exceeded`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | O carrinho com gerador. |

Resultado: `bytes`. Um composto NBT sem nome de até 1 MiB. Os sete contadores são inteiros. Inclui `SpawnData` e `SpawnPotentials` quando presentes e os bytes `player_in_range` e `spawner_blocks_work`. A leitura não consome números aleatórios.

## live_spawner_edit

Edita um gerador de criaturas comum. Retorna true se algo mudou. Uma recusa mantém todos os campos intactos. Se uma proteção impedir a alteração, retorna `conflict`. `Delay` pode ir até -1, `RequiredPlayerRange` pode ser negativo e os demais começam em 0. Qualquer outra coisa, ou uma espera mínima maior que a máxima, retorna `bad_argument`. Mais de 512 bytes retornam `budget_exceeded`. Retorna `not_found` se o chunk não estiver carregado ou não houver um gerador desse tipo ali.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |
| `changes` | `bytes` | Um composto NBT sem nome de até 512 bytes. Informe um ou mais de `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` e `SpawnRange` como valores short. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_cart_spawner_edit

Edita um carrinho com gerador. Retorna true se algo mudou. Uma recusa mantém todos os campos intactos. Se uma proteção impedir a alteração, retorna `conflict`. `Delay` pode ir até -1, `RequiredPlayerRange` pode ser negativo e os demais começam em 0. Qualquer outra coisa, ou uma espera mínima maior que a máxima, retorna `bad_argument`. Mais de 512 bytes retornam `budget_exceeded`. Retorna `not_found` se não for um carrinho com gerador carregado e `conflict` enquanto outra região o processa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | O carrinho com gerador. |
| `changes` | `bytes` | Um composto NBT sem nome de até 512 bytes. Informe um ou mais de `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` e `SpawnRange` como valores short. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_spawner_reset

Reinicia imediatamente um gerador de criaturas comum. Define a espera, sorteia a próxima criatura se houver opções e envia o evento 1. Não tenta gerar criaturas. Se uma proteção impedir a alteração, retorna `conflict`. Retorna `bad_argument` se as esperas ou os pesos forem grandes demais para o sorteio. Retorna `not_found` se o chunk não estiver carregado ou não houver um gerador desse tipo ali.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Retorna 0 se a operação for bem-sucedida.

## live_cart_spawner_reset

Reinicia imediatamente um carrinho com gerador. Define a espera, sorteia a próxima criatura se houver opções e envia o evento 1. Não tenta gerar criaturas. Se uma proteção impedir a alteração, retorna `conflict`. Retorna `bad_argument` se as esperas ou os pesos forem grandes demais para o sorteio. Retorna `not_found` se não for um carrinho com gerador carregado e `conflict` enquanto outra região o processa.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | O carrinho com gerador. |

Retorna 0 se a operação for bem-sucedida.

## live_trial_spawner

Lê os dois conjuntos de regras do gerador de desafios com os pacotes de dados atuais deste mundo. Retorna `not_found` se o chunk não estiver carregado ou não houver um gerador desse tipo ali. Uma resposta com mais de 1 MiB retorna `budget_exceeded`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | Coordenada X. |
| `y` | `i32` | Coordenada Y. |
| `z` | `i32` | Coordenada Z. |

Resultado: `bytes`. Um composto NBT sem nome de até 1 MiB. Cada modo indica as configurações efetivas, a origem e a chave salva, se houver. Também inclui `target_cooldown_length`, `required_player_range` e `can_spawn`. A origem é `named`, `inline`, `default` ou `missing`. Versões futuras podem adicionar outras.

## live_entity_active_item

Lê o item em uso na última atualização da instância ao vivo. Mudanças de slot pendentes não afetam a leitura.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura viva ou um suporte de armaduras. |

Resultado: `bytes`. Um composto NBT sem nome de até 1 MiB. Fica vazio se nenhum item estiver em uso ou se não houver uma pilha utilizável. Caso contrário, contém `hand` (Int, 0 para a mão principal ou 1 para a secundária), `item` (Compound), `duration` e `remaining` (Int) e, às vezes, `block_delay` (Int, só para jogadores). Os tempos são ticks com sinal. `remaining` pode ser negativo.

## live_actor_controls

Lê os controles atuais e os indicadores de colisão com a permissão `live`. Omite `climbing` se faltarem dados. Nunca solicita chunks.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura viva ou um suporte de armaduras. |

Resultado: `bytes`. Um composto NBT sem nome de até 1024 bytes. `horizontal_collision`, `vertical_collision` e o campo opcional `climbing` são Byte (0 ou 1). Jogadores têm `input_flags` (Int, 0–127). Criaturas e suportes de armaduras têm `body_yaw`, `sideways`, `upward`, `forward` (Float) e `jumping` (Byte, 0 ou 1).

## live_projectile_state

Lê um projétil na instância ao vivo sem causar impactos nem disparar eventos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | O projétil local. |

Resultado: [`layout:LiveProjectile`](types.md#liveprojectile). Um retrato da família, do dono, dos indicadores e dos campos aplicáveis.

## live_arrow_edit

Valida todas as alterações antes de atualizar a própria flecha. Retorna true se algo mudar e false se os valores forem equivalentes. Uma falha posterior do plugin não desfaz a alteração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Uma flecha local comum ou espectral. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Os campos a alterar. Se o contato estiver em pausa, retorna `conflict`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_projectile_can_hit

Verifica se o projétil em voo pode atingir o alvo agora, considerando dono, veículo, equipe, contatos anteriores e partes do dragão. Não causa impactos nem concede permissões. Alcance, proteção e dano são avaliados à parte.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | O projétil local. |
| `target` | [`handle:entity`](README.md#handles) | A entidade candidata no mesmo mundo. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_objective

Lê um objetivo do placar principal sem listar pontuações. Se o objetivo não existir, retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |

Resultado: `bytes`. Um composto NBT sem nome com `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` e o campo opcional `format`. O guia da instância live traz os tipos e limites. Versões posteriores podem adicionar campos, posições e formatos.

## live_objective_edit

Edita o título, a exibição, a atualização automática ou o formato numérico de um objetivo. Retorna true se algo mudou.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `serial` | `i32` | O número de série retornado por `live_objective` na execução atual do servidor. Se o objetivo foi substituído, retorna `conflict`. |
| `changes` | `bytes` | Um composto NBT sem nome com qualquer combinação de `title`, `hearts`, `auto_update`, `format` e `clear_format`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_score

Lê a pontuação de uma entrada. Se ela não existir, a leitura não a cria.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `serial` | `i32` | O número de série de `live_objective`. |
| `holder` | `str` | O nome exato da entrada do placar. |

Resultado: `bytes`. Zero bytes se a pontuação não existir. Caso exista, um composto NBT sem nome com `value`, `locked` e os campos opcionais `label` e `format`.

## live_score_edit

Edita uma pontuação se o valor ainda corresponder ao esperado. Retorna true se algo mudou. Se o valor for diferente ou houver uma tentativa de gravar um valor somente para leitura, retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `serial` | `i32` | O número de série de `live_objective`. |
| `holder` | `str` | O nome exato da entrada do placar. |
| `changes` | `bytes` | Um composto NBT sem nome com o valor atual em `expected` e qualquer combinação de `value`, `label`, `clear_label`, `format` e `clear_format`. Omita `expected` e forneça `value` para criar uma pontuação ausente. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_score_reset

Remove uma pontuação se o valor ainda corresponder ao esperado, mesmo que seja somente para leitura. Retorna false se a pontuação não existir e `conflict` se o valor for diferente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `serial` | `i32` | O número de série de `live_objective`. |
| `holder` | `str` | O nome exato da entrada do placar. |
| `expected` | `i32` | O valor da pontuação a conferir. O bloqueio, o rótulo e o formato numérico ficam fora da comparação. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_equipment_apply

Troca de uma só vez o equipamento de um mob ou de um suporte de armaduras. O mundo, o UUID, o tipo e todos os espaços afetados devem continuar iguais. Se algum espaço mudou, retorna `conflict`, assim como quando uma regra de proteção recusa ou uma região está usando a entidade. Retorna `stale_handle` se a entidade não existe mais ou não é a indicada, `not_found` em um chunk que não está totalmente carregado e `bad_argument` para um jogador, uma entidade que não é viva ou um item que o espaço não aceita. Indica se houve alteração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | A entidade, que não pode ser a de um jogador. |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID. |
| `kind` | [`handle:registry_entry`](README.md#handles) | O tipo de entidade. |
| `changes` | `bytes` | Lista NBT de 1 a 8 compostos, de até 1 MiB tanto no envio quanto na memória, com no máximo 64 níveis de aninhamento. Acima disso, retorna `budget_exceeded`. Cada um tem um `slot` distinto (`LiveSlot` como inteiro) e as pilhas salvas `before` e `after`. Use um composto vazio para um espaço vazio. |
| `quiet` | `bool` | Omite os sons desta troca. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_conversion_state

Lê um tipo de conversão de uma criatura local.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma criatura viva do jogo base em um chunk carregado. |
| `track` | `u32` | 1 água, 2 neve fofa, 3 cura de aldeão zumbi, 4 zumbificação. |

Resultado: [`layout:LiveConversion`](types.md#liveconversion). O temporizador, a exposição e os indicadores atuais.

## live_conversion_edit

Altera na hora a conversão de uma criatura local. Retorna se houve mudança. O tick normal ainda determina se a criatura se converte.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma criatura viva do jogo base em um chunk carregado. |
| `track` | `u32` | 1 água, 2 neve fofa, 3 cura de aldeão zumbi, 4 zumbificação. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | Uma alteração validada para esse tipo de conversão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_mob_timer

Lê um temporizador de uma criatura local.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma criatura viva do jogo base em um chunk carregado. |
| `timer` | `u32` | 1 limite de vida do vex, 2 tempo de vida decorrido do endermite, 3 recarga da duplicação do allay. |

Resultado: [`layout:LiveMobTimer`](types.md#livemobtimer). O temporizador e os indicadores da criatura.

## live_mob_timer_set

Define um temporizador de uma criatura local. Retorna se houve mudança.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma criatura viva do jogo base em um chunk carregado. |
| `timer` | `u32` | 1 limite de vida do vex, 2 tempo de vida decorrido do endermite, 3 recarga da duplicação do allay. |
| `ticks` | `i32` | Ticks a partir de zero. Endermites aceitam até 2400. Use -1 para retirar o limite de vida de um vex ou pausar a recarga de um allay. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_creeper_fuse

Lê o pavio de um creeper local.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um creeper vivo do jogo base em um chunk carregado. |

Resultado: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). O estado atual do pavio e os indicadores.

## live_creeper_fuse_edit

Altera o pavio de um creeper. Retorna se houve mudança. A contagem regressiva e a possível explosão ocorrem no próximo tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um creeper vivo do jogo base em um chunk carregado. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | Uma alteração do pavio validada por inteiro. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_bee_timers

Lê os temporizadores de uma abelha local.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma abelha viva do jogo base em um chunk carregado. |

Resultado: [`layout:LiveBeeTimers`](types.md#livebeetimers). Os contadores e indicadores atuais da abelha.

## live_bee_timers_edit

Altera os temporizadores de uma abelha na hora. Retorna se algo mudou. Dar néctar à abelha zera o tempo sem néctar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Uma abelha viva do jogo base em um chunk carregado. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | Uma alteração da abelha validada por inteiro. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_explode_at

Provoca uma explosão sem entidade de origem. Outros plugins podem cancelá-la, mudar a potência ou poupar blocos. O chunk do centro precisa estar carregado. Retorna true se houve explosão, mesmo que não tenha atingido nada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `at` | [`layout:Vec3`](types.md#vec3) | O centro. |
| `power` | `f32` | Potência de 0 a 128, 4 para TNT. |
| `fire` | `bool` | Se deixa fogo. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | O que ela faz com os blocos. |
| `damage` | `str` | O ID do tipo de dano, ou nada para o próprio de uma explosão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_storage_slot_move

Coloca um recurso em um único slot ou tanque do armazenamento de outros plugins em uma posição, ou o retira dele, como `SlottedStorage.getSlot` do Fabric e os manipuladores de itens e fluidos do NeoForge e do Forge. Os slots são contados a partir de 0 na ordem em que `live_storage_read` lista as visualizações do mesmo lado. No resto é igual a `live_storage_move`, inclusive no que retorna. Dá `unsupported` quando o armazenamento não pode ser acessado por slot, e `0` para um slot que ele não tem. Com `simulate`, também dá `unsupported` quando o plugin do armazenamento não responde `storage_slot_move`, inclusive porque o bloco não tem armazenamento desse tipo nesse lado, o que `live_storage_read` mostra. Um movimento real sem resposta dá `service_failed`, pois pode ter acontecido, então simule primeiro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | O lado: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste, ou 6 para nenhum. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | O que o armazenamento contém. |
| `slot` | `u32` | O slot ou tanque, contado a partir de 0 como `live_storage_read` os lista para este lado. |
| `variant` | `bytes` | A variante do recurso: vazia para energia; para um item ou fluido, o ID em tempo de execução como `u32` little-endian e, se houver componentes, um composto NBT binário sem nome. |
| `amount` | `i64` | A quantidade máxima a mover: unidades de itens, droplets de fluido ou unidades de energia. |
| `take` | `bool` | Se é retirado; caso contrário, é colocado. |
| `simulate` | `bool` | Se apenas informa quanto seria movido. |

Resultado: `i64`. A quantidade movida, ou que seria movida com `simulate`: unidades de itens, droplets de fluido ou unidades de energia.

## live_player_revoke

Retira de um jogador um critério de um progresso. Retorna se ele o tinha. O que o progresso deu a ele é mantido. Retorna `bad_argument` se o ID for inválido e `not_found` se o progresso ou o critério não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `advancement` | `str` | O ID do progresso. |
| `criterion` | `str` | O critério, ou nada para todos. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_scoreboard_names

Lista nomes do placar principal na ordem do jogo. Leia todas as páginas em uma única chamada. Um tipo desconhecido retorna `bad_argument`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | `u32` | 1 os objetivos, 2 as equipes, 3 as entradas cujas pontuações o placar guarda. |
| `offset` | `u32` | Quantos nomes pular. Comece em 0 e some o tamanho de cada página. |

Resultado: `bytes`. Uma lista NBT sem nome com até 4.096 strings e 1 MiB. Zero bytes no fim.

## live_display_slot

Mostra um objetivo em uma posição de exibição ou esvazia a posição. Retorna true se a posição mudou. Uma posição desconhecida retorna `bad_argument`, um objetivo inexistente `not_found` e um substituído `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` ou `sidebar.team.` com uma cor de equipe, como `sidebar.team.red`. |
| `objective` | `str` | O nome do objetivo, ou uma string vazia para esvaziar a posição. |
| `serial` | `i32` | O número de série de `live_objective`, ou 0 se o nome estiver vazio. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_objective_remove

Remove um objetivo com suas pontuações e o tira de todas as posições de exibição. Um objetivo inexistente retorna `not_found` e um substituído `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `objective` | `str` | O nome do objetivo. |
| `serial` | `i32` | O número de série de `live_objective`. |

Retorna 0 se a operação for bem-sucedida.

## live_team_page

Lê uma página dos membros de uma equipe, mesmo que passe dos limites de `live_team_members`. Uma equipe inexistente retorna `not_found` e um número de série diferente `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome exato da equipe, que não pode ser vazio. Se passar de 128 bytes em UTF-8, retorna `budget_exceeded`. |
| `serial` | `i32` | O número de série positivo do instantâneo, válido apenas durante esta execução do servidor. |
| `offset` | `u32` | Quantos nomes pular. Comece em 0 e some o tamanho de cada página. |

Resultado: `bytes`. Uma lista NBT sem nome com até 4.096 strings e 1 MiB. Zero bytes no fim.

## live_entry_reset

Remove uma entrada do placar principal com todas as suas pontuações, mesmo as somente para leitura. Retorna true se o placar tinha a entrada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `holder` | `str` | O nome exato da entrada do placar. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_item_storage_read

O que contém um item de outro plugin, como um tanque ou uma bateria que se carrega, do modo como `ItemStorage.ITEM` e similares do Fabric e as capabilities de itens do NeoForge e do Forge o leem. A definição do item tem `storage: 1b`, e a instância do plugin dele responde `item_storage_read`. A resposta e as falhas são como em `live_storage_read`: `not_found` para itens vanilla, os do próprio plugin e os que não armazenam nada desse tipo. `bad_argument` para uma pilha que não seja de exatamente um.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha, de um. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | O que o armazenamento contém. |

Resultado: `bytes`. As visualizações, como `live_storage_read` as dá.

## live_item_storage_move

Em que se transforma um item de outro plugin quando um recurso é colocado ou retirado. **A chamada em si não altera nada**: ela dá quanto seria movido e a pilha como ela fica, e o plugin a coloca no lugar da antiga ou a descarta, e então nada aconteceu. Por isso não há `simulate`. A definição do item tem `storage: 1b`, e a instância do plugin dele responde `item_storage_move`. Falha como `live_storage_move`, mas nunca com `conflict`; dá `not_found` quando o plugin dele não responde nada e `bad_argument` para uma pilha que não seja de exatamente um.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha, de um. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | O que o armazenamento contém. |
| `variant` | `bytes` | A variante do recurso: vazia para energia; para um item ou fluido, o ID em tempo de execução como `u32` little-endian e, se houver componentes, um composto NBT binário sem nome. |
| `amount` | `i64` | A quantidade máxima a mover: unidades de itens, droplets de fluido ou unidades de energia. |
| `take` | `bool` | Se é retirado; caso contrário, é colocado. |

Resultado: `bytes`. A quantidade como `i64` little-endian e depois a pilha como ela fica, nada para uma vazia.

## live_mob_link

Lê a qual entidade um mob está ligado. Resulta em `not_found` se não houver nenhuma ou se ela não existir mais, e em `bad_argument` para um mob que não tem essa ligação.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um mob vivo em um chunk carregado. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Qual ligação. |

Resultado: [`handle:entity`](README.md#handles). A outra entidade.

## live_mob_link_set

Muda a qual entidade um mob está ligado. A língua de um sapo aceita qualquer outra entidade do mundo dele. Uma lhama deixa a sua caravana e fica atrás de outra lhama que nenhuma segue ainda. Resulta em `conflict` se alguma já a segue ou se outro plugin protege uma lhama que muda, e em `bad_argument` para uma lhama que já está atrás desta. O feitiço de um invocador aceita uma ovelha viva, e a cabeça de um wither, um mob ou jogador vivo. Uma ligação somente leitura resulta em `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um mob vivo em um chunk carregado. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Qual ligação. |
| `other` | [`handle:entity`](README.md#handles) | A outra entidade, ou 0 para nenhuma. Pode ser um identificador nulo. |

Retorna 0 se a operação for bem-sucedida.

## live_mob_spot

Lê um bloco que um mob tem em mente. Resulta em `not_found` se ele não tiver nenhum, e em `bad_argument` para um mob que nunca tem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um mob vivo em um chunk carregado. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Qual. |

Resultado: [`layout:BlockPos`](types.md#blockpos). A posição do bloco.

## live_mob_spot_set

Muda um bloco que um mob tem em mente. Um allay começa a dançar ao som de uma jukebox a menos de 10 blocos. Qualquer outro bloco resulta em `bad_argument`, e um allay sem IA ou em pânico resulta em `conflict`. Se você remover a jukebox dele, ele para.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um mob vivo em um chunk carregado. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Qual. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco, no mundo do mob. |
| `present` | `bool` | True para usar `pos`, false para removê-lo. |

Retorna 0 se a operação for bem-sucedida.

## live_raids

Lê as invasões de um mundo. Uma cujo próprio tick está rodando agora fica de fora.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |

Resultado: [`layouts:LiveRaid`](types.md#liveraid). As invasões.

## live_raid_heroes

Lê quem lutou em uma invasão e vira herói se os jogadores vencerem. Resulta em `not_found` para uma invasão que `live_raids` não retorna.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da invasão. |
| `raid` | `i32` | O ID da invasão. |

Resultado: [`layouts:Uuid`](types.md#uuid). Os jogadores.

## live_raid_set

Muda o nível de presságio de uma invasão ou quantas ondas ela tem. Resulta em `not_found` para uma invasão que `live_raids` não retorna, em `bad_argument` para um número que ela não pode ter e em `conflict` para uma invasão que já acabou, para um nível de presságio abaixo de 2 depois que a onda bônus veio e se outro plugin protege o centro dela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo da invasão. |
| `raid` | `i32` | O ID da invasão. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Qual. |
| `value` | `i32` | O novo valor. |

Retorna 0 se a operação for bem-sucedida.

## live_player_mining

Testa o item selecionado em um bloco do mundo do jogador. Retorna `not_found` se o chunk não estiver totalmente carregado. Não inicia a mineração.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `x` | `i32` | A coordenada X do bloco. |
| `y` | `i32` | A coordenada Y do bloco. |
| `z` | `i32` | A coordenada Z do bloco. |

Resultado: [`layout:MiningPreview`](types.md#miningpreview). As regras da ferramenta e as velocidades de mineração com os atributos e efeitos atuais do jogador.

## live_station_preview

Testa as pilhas fornecidas com as receitas atuais sem abrir um menu, alterar itens, conceder experiência nem chamar um plugin. Se nenhuma receita corresponder, retorna uma lista vazia. Uma receita pode corresponder sem gerar um item, por exemplo ao aplicar o mesmo acabamento de armadura duas vezes. A solicitação e a resposta têm limite de 1 MiB cada. São permitidas até 256 correspondências. Se a prévia exceder algum limite, retorna `budget_exceeded` sem fornecer uma lista parcial.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Um mundo carregado. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | A estação de trabalho a testar. |
| `inputs` | `bytes` | Para cozimento ou corte de pedras, passe uma pilha no formato Live. Para preparar poções, passe primeiro a garrafa e depois o reagente. Para ferraria, passe o molde, a base e a adição, nessa ordem. Somente as pilhas do molde e da adição podem estar vazias. Antes de cada pilha, escreva seu tamanho em bytes como `u32`, com o byte menos significativo primeiro. |

Resultado: `bytes`. Primeiro vem o número de correspondências. Para cada uma, seguem o ID da receita em UTF-8, um composto NBT sem nome e a pilha resultante no formato Live (vazia se não houver produto). Cada campo é precedido do seu tamanho em bytes. Todos os tamanhos e a contagem são codificados como `u32`, com o byte menos significativo primeiro. O composto contém `type`, o ingrediente declarado em `ingredient` ou os campos de ferraria `template`, `base` e `addition` que estiverem presentes, e `result` ou `pattern`. As receitas de poções usam `input`, `reagent` e `output` no lugar dos campos específicos de ferraria ou cozimento. As receitas de cozimento também incluem `cookingtime` em ticks e `experience` como número de ponto flutuante. Ignore os campos após a lista.

## live_entity_recovery

Lê imediatamente os projéteis cravados e a proteção contra golpes consecutivos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura ou um suporte de armaduras já carregado. |

Resultado: [`layout:LivingRecovery`](types.md#livingrecovery). As quantidades, os temporizadores e o limite de dano atuais.

## live_entity_recovery_edit

Atualiza a recuperação imediatamente sem causar um golpe, envenenar nem gerar projéteis. Retorna true se algo mudou.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Um jogador, uma criatura ou um suporte de armaduras já carregado. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Os campos a alterar. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_hook_state

Lê um anzol de pesca na instância live, com as alterações live feitas antes. Não sorteia números nem consulta nenhum bloco.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Um anzol de pesca local. Um que não existe mais retorna `stale_handle`, um que outra região processa retorna `out_of_region` e outra entidade retorna `bad_argument`. |

Resultado: [`layout:FishingHook`](types.md#fishinghook). O anzol como está agora.

## live_hook_timer_set

Altera a contagem em andamento de um anzol que boia, se ainda for a que o plugin leu. Retorna false se ela já tiver esse número de ticks. Os ticks do próprio anzol continuam dali. A chamada não sorteia números nem avisa de nenhum progresso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | O lançamento atual de um pescador que ainda pode pescar com ele, em um chunk carregado. Um lançamento que não existe mais ou não é mais dele retorna `stale_handle`, um que outra região processa retorna `out_of_region`, um chunk não carregado retorna `not_found` e outra entidade retorna `bad_argument`. Uma proteção, a falta de uma vara, uma linha além do comprimento máximo ou um anzol no meio do próprio tick retorna `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | A contagem em andamento. `none` retorna `bad_argument`. |
| `expected` | `i32` | Os ticks que restam nela. Se outra contagem estiver correndo ou se restar outro número, retorna `conflict`. |
| `ticks` | `i32` | Os ticks que devem restar: no mínimo 1 para `wait`, de 1 a 80 para `approach` e de 1 a `expected` para `bite`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## live_hook_restart

Encerra a contagem em andamento de um anzol que boia, com qualquer aproximação ou fisgada, e sorteia uma nova espera do intervalo do lançamento com os números aleatórios do próprio anzol, menos o `lure` da vara, se ele contar. Se der zero ou menos, nenhuma contagem fica correndo, e o próximo tick do anzol na água sorteia de novo. Nenhuma fisgada perdida é avisada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | O lançamento atual, com as mesmas regras de `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | A contagem em andamento, ou `none`. |
| `expected` | `i32` | Os ticks que restam nela, 0 para `none`. Se isso mudou, retorna `conflict`. |

Retorna 0 se a operação for bem-sucedida.

## live_hook_edit

Escolhe de onde um lançamento sorteia as esperas e aproximações posteriores enquanto a linha estiver lançada. Confere a alteração inteira antes de mudar algo. Retorna false se nada mudar. A contagem em andamento continua, e a chamada não sorteia números.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | independente da versão do protocolo |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | O lançamento atual, com as mesmas regras de `live_hook_timer_set`. O anzol também pode estar no ar ou preso a uma entidade. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Os ajustes a alterar. Valores fora dos limites retornam `bad_argument`. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.
