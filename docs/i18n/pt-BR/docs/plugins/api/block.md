---
title: Blocos e chunks
description: Leia e defina blocos um a um ou em massa, altere entidades de bloco como baús e quebre blocos como um jogador faria.
---

# Blocos e chunks

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Estados de bloco individuais, em caixas e em seções de chunk, e NBT de entidades de bloco.

## block_get

Lê o estado de bloco em uma posição como está o mundo durante a chamada. Em `sense` de `mob_ai`, é o estado anterior ao movimento de qualquer entidade no tick; em `act`, o do início do turno do mob, incluindo alterações dos turnos anteriores; em `goal`, o daquele ponto do turno; em `combat`, o do golpe. As alterações de `block_set` e `blocks_write` só aparecem quando termina a etapa que fez as chamadas. Acima ou abaixo do mundo, retorna `minecraft:void_air`, como no jogo base. Retorna `out_of_region` para outro mundo ou posição fora da região, `not_found` quando o chunk não está todo carregado e `wrong_phase` em chamada de provedor de permissões.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |

Resultado: `u32`. O ID de estado de bloco em tempo de execução.

## block_set

Define o estado de bloco em uma posição como o `setBlock` do jogo base com `flags`, no fim da etapa que fez a chamada e apenas se ela tiver sucesso. Se retornar erro, falhar ou ficar sem tempo, nada é alterado. Os blocos são escritos na ordem das chamadas da etapa; nem a chamada nem os manipuladores posteriores da etapa leem as alterações. Retorna `out_of_region` para outro mundo ou posição fora da região, `bad_argument` para posição acima ou abaixo do mundo, estado inválido ou flag desconhecida, `not_found` se o chunk não estiver todo carregado, `budget_exceeded` acima de 32.768 blocos em uma chamada, incluindo seus serviços, ou de 262.144 no escopo `server`, e `wrong_phase` em chamadas `mob_ai`, `combat`, `block_rules` ou de um provedor de permissões. Onde a caixa de outro plugin recusa a mudança (`world_guards_set`), o bloco fica como está.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Como é aplicado. |

Retorna 0 se a operação for bem-sucedida.

## blocks_read

Lê todos os estados de bloco de uma caixa em uma chamada, cada um como em `block_get`. A caixa aceita até 4.096 blocos, por exemplo um cubo de 16 × 16 × 16. Uma caixa maior ou com um lado invertido retorna `bad_argument`. Retorna `out_of_region` para outro mundo ou se abranger um chunk fora da região, `not_found` sem ler nada se algum chunk não estiver totalmente carregado e `wrong_phase` em chamada de provedor de permissões.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | A caixa, nesta região. |

Resultado: `bytes`. Um estado `u32` little-endian por bloco, na ordem Y, depois Z e depois X.

## blocks_write

Define todos os estados de bloco de uma caixa em uma chamada, como `block_set`, na ordem Y, Z e X. Como em `blocks_read`, cabem até 4.096 blocos. Se passar desse limite, houver um lado invertido ou os estados não tiverem 4 bytes por bloco, retorna `bad_argument`. Se `block_set` rejeitaria um bloco, toda a caixa é rejeitada e nada é alterado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | A caixa, nesta região. |
| `states` | `bytes` | Um estado `u32` little-endian por bloco, na ordem Y, depois Z e depois X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Como são aplicados. |

Retorna 0 se a operação for bem-sucedida.

## block_entity_nbt_read

O NBT da entidade de bloco, como exibido por `/data get block`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |

Resultado: `bytes`. O composto NBT.

## block_entity_nbt_merge

Mescla NBT em uma entidade de bloco, como `/data merge block`, e sincroniza com os clientes. Sem `console`, retorna `denied` para blocos de comando, atris, placas, placas suspensas, geradores de criaturas e geradores do desafio, cujos dados o vanilla só deixa operadores definirem. Retorna `budget_exceeded` acima de 1 MiB.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `nbt` | `bytes` | O composto NBT a mesclar. |

Retorna 0 se a operação for bem-sucedida.

## chunk_section_read

Os estados de bloco e biomas de uma seção inteira do chunk.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk, nesta região. |
| `section_y` | `i32` | O índice Y da seção. |
| `chunk_z` | `i32` | A coordenada Z do chunk, nesta região. |

Resultado: [`layout:ChunkSection`](types.md#chunksection). A seção.

## chunk_section_write

Substitui os estados de bloco e biomas de uma seção inteira do chunk, recalcula sua iluminação e a reenvia aos clientes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk, nesta região. |
| `section_y` | `i32` | O índice Y da seção. |
| `chunk_z` | `i32` | A coordenada Z do chunk, nesta região. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | O novo conteúdo. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Como é aplicado. |

Retorna 0 se a operação for bem-sucedida.

## chunk_at

Obtém um chunk por suas coordenadas, para dados e tarefas do chunk.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `chunk_x` | `i32` | A coordenada X do chunk, nesta região. |
| `chunk_z` | `i32` | A coordenada Z do chunk, nesta região. |

Resultado: [`handle:chunk`](README.md#handles). O chunk.

## chunk_nbt_read

O NBT do chunk em formato de arquivo Anvil sem compressão, em um buffer temporário.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | O chunk, nesta região. |

Resultado: [`handle:scratch`](README.md#handles). O buffer que contém o composto NBT.

## container_set_loot_table

Define a tabela de saque ainda não sorteada e a semente de um bloco contêiner carregado nesta região. Após uma chamada bem-sucedida, altera os dados da entidade de bloco na ordem de escrita dos blocos, substituindo os itens armazenados. O saque é sorteado normalmente no primeiro acesso. Na mesma chamada, é possível primeiro colocar o contêiner com `block_set`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo desta região. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição do bloco contêiner que aceita saque. |
| `table` | `str` | O ID de recurso da tabela de saque. Se o namespace for omitido, usa `minecraft`. |
| `seed` | `i64` | A semente, ou zero para usar a fonte aleatória normal. |

Retorna 0 se a operação for bem-sucedida.

## try_break_as_player

Coloca um bloco na fila para um tick posterior. Primeiro, inscreva-se em `player_mined` e `player_break_result`. A última quebra direta bem-sucedida no modo sobrevivência autoriza solicitações por até 200 ticks. Antes de minerar, o servidor verifica novamente o jogador conectado, o mundo, a região, o alcance, o bloco e a ferramenta. Uma solicitação rejeitada nunca minera o bloco. Com `mine_from_origin`, alvos fora do alcance normal também são aceitos a até 16 blocos da extração original em três dimensões, ou até a distância que o operador definir para o plugin. As quebras seguintes não alteram o centro nem renovam o prazo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que minerou o bloco original. |
| `world` | [`handle:world`](README.md#handles) | O mundo desse jogador. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O alvo nesta região. |
| `expected` | `u32` | O estado exato do bloco esperado no destino em tempo de execução. |
| `origin` | `i64` | A operação original de um evento `player_mined` direto. |

Resultado: `i64`. Um número de solicitação local ao plugin. Só `player_break_result` confirma se o bloco foi minerado.

## terrain_block_get

Lê um bloco em um chunk completo de um mundo publicado, inclusive fora da região da chamada. Retorna `pending` se o chunk não estiver completo. Não carrega terreno. X e Z devem estar dentro dos limites do mundo, e Y dentro da altura de construção.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo de destino. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição do bloco. |

Resultado: `u32`. O ID de execução do estado do bloco.

## blocks_transform

Espelha uma caixa de estados de bloco e depois a gira. As posições e os estados seguem as regras de posicionamento de estruturas do vanilla, que não tem nada de cabeça para baixo. Virado, um estado troca cima e baixo, chão e teto, e para cima e para baixo quando o bloco tem os dois, e os outros ficam como estão. Os blocos de um plugin giram como dizem suas definições, ou ficam como estão. Nenhum bloco é lido ou gravado. O buffer não contém dados de entidades de bloco nem entidades. Retorna `wrong_phase` se o registro ativo da região não estiver disponível e `bad_argument` se a caixa, o tamanho do buffer, um ID de estado, o espelhamento ou a rotação forem inválidos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Só as dimensões importam, incluindo as duas extremidades. O limite é de 4.096 blocos. |
| `states` | `bytes` | Os bytes de `blocks_read`, um `u32` little-endian por bloco na ordem Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | O espelhamento aplicado primeiro. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | A rotação após o espelhamento. |

Resultado: `bytes`. O mesmo formato para `blocks_write`, a partir do novo canto com as menores coordenadas. Um quarto de volta troca os comprimentos em X e Z. O comprimento em Y não muda.

## break_blocks_as_player

Após minerar um bloco diretamente no modo sobrevivência, enfileire de 1 a 1024 blocos distintos em ordem. Inscreva-se em `player_mined`. O servidor valida toda a lista antes de aceitá-la e verifica cada bloco novamente ao processá-lo. Se um bloco pai falhar, todos os descendentes ficam bloqueados. Consulte `break_batch_result` em vez de esperar por `player_break_result`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que minerou o bloco original. |
| `world` | [`handle:world`](README.md#handles) | O mundo desse jogador. |
| `origin` | `i64` | A operação original de um evento `player_mined` direto. |
| `targets` | `bytes` | Registros consecutivos de 20 bytes em ordem little-endian com `x:i32`, `y:i32`, `z:i32`, `expected:u32` (estado exato em tempo de execução) e `parent:u32`. Use zero para um bloco independente ou o índice, a partir de um, de um bloco anterior que compartilhe uma face, aresta ou vértice. |
| `reserve` | `i32` | Durabilidade mínima restante da ferramenta. Zero aplica o desgaste normal. Valores negativos são inválidos. |

Resultado: `i64`. Um identificador para esta instância do plugin. A entrada na fila não confirma a mineração.

## break_batch_result

A partir do próximo tick, leia até 64 resultados já definidos em ordem. Avance pela quantidade recebida até atingir o total `count`. Os identificadores valem por 200 ticks após a conclusão. Identificadores desconhecidos, expirados, de outra instância ou anteriores à recarga retornam `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `ticket` | `i64` | O identificador retornado por `break_blocks_as_player`. |
| `offset` | `i32` | Índice inicial a partir de zero. Valores negativos ou acima de `count` retornam `bad_argument`. No fim dos resultados disponíveis ou além dele, a página fica vazia. |

Resultado: `bytes`. Um composto NBT sem nome com `origin:Long`, `count:Int`, `offset:Int` e `results:List<Compound>`. Cada entrada contém `pos:IntArray`, `op:Long` e `reason:String`. Além dos motivos de `player_break_result`, há `blocked` quando o pai falha e `tool_reserve` para preservar a durabilidade mínima.

## block_decay_leaves

Enfileira um tick natural para folhas não persistentes a distância 7. Usa as verificações, o limite e a ordem de `block_set`. O sucesso só confirma a inclusão na fila. Ignora estados alterados, outros blocos, folhas com suporte ou persistentes e posições protegidas. Valem as regras e os itens soltos de costume.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |

Retorna 0 se a operação for bem-sucedida.

## block_info

Como é um estado de bloco, do vanilla ou de um plugin: o bloco, a dureza, a luz, o fluido, como ele queima e mais. Não precisa de mundo, e a resposta para um estado é a mesma enquanto o servidor estiver no ar. Retorna `bad_argument` para um número que não é um estado e `wrong_phase` durante o carregamento, quando os blocos personalizados ainda não estão todos lá, e em uma chamada de armazenamento ou no `init` ou `shutdown` de um provedor de geração do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |

Resultado: [`layout:BlockInfo`](types.md#blockinfo). Como ele é.

## block_shape

As caixas que compõem a forma de um estado de bloco, sem nenhuma entidade em mente e antes de qualquer deslocamento pela posição. No mundo ela pode mudar: flores, bambus, espeleotemas pontiagudos e alguns outros ficam um pouco fora do centro, andaimes e neve fofa dependem de quem pergunta, e uma caixa de shulker aberta e um pistão em movimento, da entidade de bloco. Retorna `bad_argument` para um número que não é um estado ou um `BlockShapeKind`, e `wrong_phase` onde `block_info` o retorna.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Qual forma. |

Resultado: `bytes`. 48 bytes por caixa: X, Y e Z do canto menor e depois do maior, como `f64` little-endian, em blocos a partir do canto menor do bloco. Nada para uma forma vazia. Uma caixa pode passar do bloco, como a colisão de uma cerca.

## block_fluid_current

Calcula em que direção o fluido de um estado corre em um lugar, a partir dos blocos já aplicados nas quatro colunas vizinhas. Um bloco colocado antes na mesma chamada não conta. O resultado é uma direção e não diz nada sobre a força do empurrão. Retorna `bad_argument` para estado ou altura inválidos, `out_of_region` ao cruzar o limite de uma região, `not_found` se um chunk vizinho não estiver carregado ou estiver sendo descarregado, e `wrong_phase` na chamada de um provedor ou em uma verificação de permissão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O bloco central e seus quatro vizinhos precisam estar em chunks carregados desta região. |
| `state` | `u32` | O ID do estado a testar no centro. |

Resultado: [`layout:Vec3`](types.md#vec3). Um vetor unitário ou zero se o bloco estiver seco ou o fluido estiver parado.

## block_poi

O ponto de interesse deste estado de bloco. A chamada tem a mesma disponibilidade de `block_info` e não lê nenhum chunk. Retorna `not_found` para um estado válido sem ponto de interesse, `bad_argument` para um estado inválido e `wrong_phase` durante o carregamento ou sem os registros.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |

Resultado: `bytes`. Um composto NBT sem nome com `type` (string com namespace), `max_tickets` (Int, capacidade do tipo) e `valid_range` (Int, distância em blocos a que um mob precisa chegar). Versões futuras podem adicionar chaves, e tipos que você não conhece.

## chunk_structure_starts

Copia na ordem salva os inícios de estruturas indexados que pertencem a um chunk totalmente carregado. Ignora inícios sem caixas delimitadoras das peças, não segue referências nem carrega chunks. Retorna `not_found` se o chunk já não estiver totalmente carregado e `budget_exceeded` acima de 65536 bytes, sem resultado parcial.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Um chunk desta região obtido com `chunk_at` ou pelo evento `chunk_load` atual. |

Resultado: `bytes`. X e Z do chunk como `i32` em little-endian, seguidos pelos inícios até o fim dos dados. Cada início e cada peça começam com o tamanho dos dados como `u32`, sem incluir o próprio campo de tamanho. Um início contém o tamanho do ID em UTF-8 como `u32`, a contagem de referências como `i32`, a contagem de peças como `u32`, o ID e as peças na ordem salva. Cada peça contém o tamanho do tipo em UTF-8 como `u32`, uma `BlockBox` com limites inclusivos e o tipo, vazio se for desconhecido. Ignore os bytes restantes no fim de cada registro.

## block_conditions

Lê um chunk totalmente carregado sem carregar nem gerar terreno. Retorna `bad_argument` fora dos limites de altura de construção, `not_found` se faltam dados do bloco, do bioma ou do clima, `out_of_region` fora da região que fez a chamada e `conflict` se a chamada de servidor vê uma alteração de bloco pendente. Uma consulta de permissão ou chamada de `mob_ai` recebe `wrong_phase`. Chamadas sem acesso aos mundos recebem `unsupported`. Um identificador de mundo inválido retorna `stale_handle`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo a consultar. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição do bloco nesse mundo. |

Resultado: [`layout:BlockConditions`](types.md#blockconditions). As condições neste bloco.

## block_traits

O que `block_info` não diz sobre um estado de bloco: seus sons, o que mais as faces sustentam e o que o bloco pede a um pistão. Não lê nenhum mundo. Os sons vêm dos pacotes carregados ao iniciar o servidor. Retorna `bad_argument` para um número que não é um estado e `wrong_phase` onde `block_info` também retorna ou antes que os pacotes de dados sejam lidos. O apoio de cada face considera apenas a forma. Regras de posicionamento como `unstable_bottom_center` continuam valendo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de estado de bloco em tempo de execução. |

Resultado: `bytes`. Um compound NBT sem nome. `push` é o que o bloco pede a um pistão: `push_pull`, `push`, `popped`, `immoveable` ou `ignore_entity`. `BlockInfo.push` é o que um pistão faz então. `occludes` (Byte) é 1 se ele pode esconder as faces dos blocos ao lado. `center` e `rigid` (Int) têm um bit para cada face que sustenta um lampião ou um trilho, numerados como em `BlockInfo.sturdy`. `sounds` é o conjunto de sons, escrito como em um pacote de dados. `sound_set` é a chave desse conjunto, omitida no conjunto silencioso do jogo. Versões futuras podem trazer outras chaves e reações que você não conhece.

## block_shape_at

As caixas da forma de um estado como são em uma posição, sem nenhuma entidade em mente. Flores e bambus ficam fora do centro, uma caixa de shulker está tão aberta quanto a que está ali, e um pistão em movimento fica onde a entidade de bloco o tem. Dá para testar qualquer estado, não importa o que esteja ali. Nunca carrega um chunk. Retorna `bad_argument` para um estado, um tipo ou uma altura que não existe, `not_found` onde o chunk não está completo ou está sendo descarregado, `out_of_region` fora da região que chama e `wrong_phase` em uma consulta de permissão ou chamada de `mob_ai`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição nesse mundo. |
| `state` | `u32` | O ID de estado de bloco em tempo de execução, como o de `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Qual forma. |

Resultado: `bytes`. Caixas como as de `block_shape`, em blocos a partir do canto menor do bloco. Nada para uma forma vazia.

## block_ray

O que uma linha encontra do bloco em uma posição, aonde quer que ela vá. Blocos no caminho não a param. Se ela acerta o bloco e o fluido dele, retorna os dois, o mais próximo primeiro e, em caso de empate, o bloco. Nunca carrega um chunk. Retorna `bad_argument` para um ponto ou uma altura fora do mundo, `conflict` se uma alteração de bloco desta chamada do servidor ainda espera ali e, no mais, o mesmo que `block_shape_at`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | O único bloco a testar. |
| `from` | [`layout:Vec3`](types.md#vec3) | Onde a linha começa. |
| `to` | [`layout:Vec3`](types.md#vec3) | Onde ela termina. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Qual forma do bloco conta. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Quais fluidos contam. |

Resultado: [`layouts:LiveRayHit`](types.md#liverayhit). Um `LiveRayHit` por contato. Se a linha não acerta nada ou não tem comprimento, a lista fica vazia.

## block_signals

Os sinais de redstone em uma posição. O pó aponta para onde os blocos em volta deixam, então todo chunk a até 3 blocos precisa estar completo, não estar sendo descarregado e, em uma chamada de região, pertencer à região. Senão, retorna `not_found` ou `out_of_region`, nunca um palpite. Alterações pendentes da mesma chamada ainda não contam. Retorna `conflict` se as `block_rules` de um plugin decidem a energia deste bloco ou de um a até 2 blocos, `unsupported` para um bloco cujo sinal o servidor não conhece, `bad_argument` para uma altura fora do mundo e `wrong_phase` em uma consulta de permissão ou chamada de `mob_ai`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição nesse mundo. |

Resultado: [`layout:BlockSignals`](types.md#blocksignals). Os sinais nos seis lados dele.

## block_check

Se um estado de bloco poderia ficar em uma posição e se sufocaria alguém ali. Não coloca nada. Todo chunk a até 1 bloco precisa estar completo e, em uma chamada de região, pertencer à região. Alterações pendentes da mesma chamada ainda não contam. Retorna `unsupported` para um bloco cuja regra o servidor não conhece e, no mais, o mesmo que `block_shape_at`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição nesse mundo. |
| `state` | `u32` | O ID em tempo de execução do estado de bloco a testar. |

Resultado: `u32`. Bits de `BlockCheck`.

## block_look

O bioma, a luz, os sinais de redstone e o clima de um bloco, e se um estado poderia ficar ali. É como o mundo está enquanto a chamada roda, então o que a própria chamada fez com blocos não entra. Retorna o mesmo que `block_get` quando não consegue ler o bloco, e também acima e abaixo do mundo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `state` | `u32` | O estado de que `stands` trata. |

Resultado: [`layout:BlockLook`](types.md#blocklook). Como é o bloco.

## block_act

Faz algo com um bloco como o jogo faz, quando termina o passo que fez a chamada, em ordem com os blocos que a chamada coloca. Retorna o mesmo que `block_set`, e `bad_argument` para algo diferente do que está aqui. Sem `console`, `data` retorna `denied` para os mesmos blocos que `block_entity_nbt_merge`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `act` | `bytes` | Um compound NBT cujo `act` diz o quê. `break` quebra o bloco com o item `tool`, que pode ser omitido, e deixa o fluido que ele continha: com o que ele solta para a ferramenta se `drop` for 1, as partículas e o som se `effect` for, e a experiência se `experience` for. `drops` e `contents`, que podem ser omitidos, são listas de itens que caem no lugar do que ele solta e do que ele contém, para um plugin que já avisou seus próprios handlers sobre eles. `drop_data` e `contents_data` têm o que cada um recebe, como `drop_data` de `block_break`. Se, ao quebrar, o bloco for outro ou contiver outra coisa, os quatro são ignorados. `meal` usa farinha de osso no lado `face`: 0 baixo, 1 cima, 2 norte, 3 sul, 4 oeste, 5 leste. `tick`, `random_tick` e `fluid_tick` dão um tick nele. `data` dá à entidade de bloco todos os dados de `data` no lugar dos que ela tem. `event` mostra ali o evento de nível `event`, com `data` para ele, ou com a música do disco `record`. `biome` dá a ele o bioma cuja entrada de registro é `biome`. `work` faz com que ele faça aquilo para que serve, conforme `what`: `ring` toca um sino no lado `face`, `play` e `stop` iniciam e param o disco de uma jukebox, `eject` o ejeta, `bloom` faz um catalisador de sculk espalhar `charge` de sculk, no máximo 32000, a partir do lugar `at`, um array de int com x, y e z, `shriek` faz um gritador de sculk avisar o jogador `by`, e `wobble` faz um vaso decorado balançar como quando algo entra, ou com `face` 1 como quando nada entra. `by` é o identificador de uma entidade e pode ser omitido para um sino. `lid` mantém aberta a tampa de um baú, barril ou caixa de shulker se `open` for 1, como se mais um jogador estivesse com ele aberto, e a solta se for 0. `neighbor` avisa a ele que o bloco ao lado, que estava no estado `state`, mudou. `place` faz o que ele faz ao ser posto no lugar do estado `state`. `placed` faz o que ele faz depois de colocado com o item `item`, que pode ser omitido: pôr a outra metade de uma cama ou porta, ou fazer um repetidor olhar sua entrada. |

Retorna 0 se a operação for bem-sucedida.

## block_drops

O que um bloco soltaria se fosse quebrado, sem quebrá-lo. O que depende do acaso é sorteado de novo a cada vez. Retorna o mesmo que `block_get` quando não consegue ler o bloco, `budget_exceeded` para mais do que cabe e `bad_argument` para um estado que não existe.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `state` | `u32` | O estado do bloco. |
| `how` | `bytes` | Um compound NBT: `tool`, o item com que ele é quebrado; `entity`, o identificador de quem o quebra; `data`, os dados da entidade de bloco; e `contents`, 1 para saber também o que ele contém. Todos podem ser omitidos, e então os dados são os que estão ali, se o bloco estiver. |

Resultado: `bytes`. Um compound NBT cujo `items` são os itens. Se pedido, `contents` são os itens que um recipiente ali soltaria ao quebrar, na ordem e nas partes em que cairiam. É omitido para qualquer outro bloco, para saque ainda não sorteado e quando há dentro um item vinculado a um jogador.

## block_outline

O contorno de um estado de bloco, como o vê um jogador que olha para ele. `block_facts` tem aquilo em que se esbarra.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O estado. |
| `x` | `i32` | O X do bloco, que desloca algumas plantas. |
| `z` | `i32` | O Z do bloco. |

Resultado: `bytes`. O canto mais baixo e o mais alto de cada uma das caixas dele dentro do bloco, seis `f64` little-endian cada.

## block_update

Faz o que definir com `flags` o bloco que já está ali faria, sem defini-lo, quando termina a etapa que fez a chamada: os vizinhos ficam sabendo da mudança, os jogadores que têm o chunk recebem o bloco e, sem `known_shape`, os blocos ao redor ajustam a forma. Logo depois de `block_set` definir esse bloco, é ele que recebe as flags, então é definido uma única vez com todas, embora o bloco substituído não faça o que faria ao sair. Retorna o mesmo que `block_set`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | O mundo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | A posição, nesta região. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | O que é feito. |

Retorna 0 se a operação for bem-sucedida.
