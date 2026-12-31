---
title: Funções de provedores
description: Substitua ou envolva um sistema do jogo, como a IA dos mobs, a verificação de permissões ou o local onde os chunks são salvos.
---

# Funções de provedores

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Reivindicação de sistemas de jogo para envolvê-los ou substituí-los e chamada ao próximo provedor ou ao jogo base.

## provider_claim

Reivindica um sistema de jogo para um alvo, para envolvê-lo ou substituí-lo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `provider` | `provider` | O ID do provedor. |
| `target` | `str` | O alvo coberto, como `minecraft:overworld` ou `minecraft:zombie`, ou vazio para tudo. Um alvo vazio para `auth` cobre apenas logins diretos offline. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Envolver ou substituir. |
| `priority` | `i32` | O valor mais alto executa primeiro entre wrappers e vence entre substituições. |

Resultado: [`handle:provider`](README.md#handles). A reivindicação.

## provider_call_next

Executa o próximo provedor da cadeia para a operação atual: um wrapper de outro plugin, uma substituição ou a implementação do jogo base. Uma vez por operação, e fora de `mob_ai` e `block_rules` apenas se `provider_call_vanilla` não tiver sido executado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | A reivindicação associada à chamada atual. |
| `input` | `bytes` | A entrada da operação, original ou modificada. |

Resultado: `bytes`. A saída da operação.

## provider_call_vanilla

Executa a implementação do jogo base da operação atual e ignora o restante da cadeia. Uma vez por operação, e fora de `mob_ai` e `block_rules` apenas se `provider_call_next` não tiver sido executado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | A reivindicação associada à chamada atual. |
| `input` | `bytes` | A entrada da operação. |

Resultado: `bytes`. A saída da operação.

## permission_invalidate

O provedor de permissões ativo chama fora da verificação de permissões após uma mudança em jogador ou grupo. Se o callback retornar com sucesso, todas as decisões sobre comandos expiram, inclusive as do tick atual, e os jogadores online recebem árvores novas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Retorna 0 se a operação for bem-sucedida.

## goal_remove

Remove um objetivo normal ou de seleção de alvos pelo nome da classe do jogo base dos mobs de um tipo guiado por objetivos. Vale para novos mobs e, a partir do próximo tick, para os já carregados. O objetivo mantém sua posição, mas não inicia mais; se estiver executando, para com seu próprio `stop` no próximo tick completo de objetivos do mob. Um nome que não existe no jogo base retorna `not_found`. Aceita um objetivo que o tipo não adicione ou só adicione sob certas condições, como `BreakDoorGoal` quando um zumbi pode quebrar portas. A alteração vale quando o tipo o adicionar, inclusive após mudança de arma ou dificuldade. Se este ou outro plugin ativo já o editou na mesma prioridade, ou se uma das prioridades for -1, retorna `conflict`. Ao desativar o plugin, o objetivo volta no próximo tick. Tipos guiados por cérebro, como aldeões, e tipos que não são mobs retornam `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de mob, como `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | A lista de objetivos ou de seleção de alvos. |
| `goal` | `str` | O nome da classe do objetivo sem o pacote, como `RandomStrollGoal`. O objetivo corpo a corpo do esqueleto é `MeleeAttackGoal`. |
| `priority` | `i32` | A prioridade que o tipo usa ao adicioná-lo, ou -1 para todas. |

Retorna 0 se a operação for bem-sucedida.

## goal_move

Muda, pelo nome de classe do jogo base, a prioridade de um objetivo normal ou de seleção de alvos em todos os mobs do tipo guiado por objetivos, com a mesma abrangência de `goal_remove`. O seletor consulta na ordem original de adição; se outro objetivo ficar com a mesma prioridade, essa ordem decide qual vem primeiro. Como no jogo base, um objetivo só assume controles de outro em execução com número maior; objetivos de mesma prioridade não se substituem. Nomes, conflitos e efeitos ao desativar seguem `goal_remove`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de mob, como `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | A lista de objetivos ou de seleção de alvos. |
| `goal` | `str` | O nome da classe do objetivo sem o pacote, como `RandomStrollGoal`. |
| `priority` | `i32` | A prioridade que o tipo usa ao adicioná-lo, ou -1 para todas. |
| `to` | `i32` | A nova prioridade, no mínimo 0. |

Retorna 0 se a operação for bem-sucedida.

## goal_add

Adiciona um objetivo do plugin à lista de objetivos ou de seleção de alvos de todo mob de um tipo guiado por objetivos, após os objetivos do tipo, com a mesma abrangência de `goal_remove`. O seletor o executa pela operação `goal` de `mob_ai` e usa o identificador retornado como alvo; não é preciso reivindicar `mob_ai`. Os objetivos de vários plugins entram na ordem de carregamento. Mobs de um tipo com objetivo de plugin são atualizados apenas na thread do servidor, nunca nas threads de trabalho. Isso aumenta o tempo do tick quando há muitos deles; remover ou mudar prioridades não aumenta. Ao desativar o plugin, o objetivo sai no próximo tick sem chamar `stop`; o mob que o executava descarta o caminho e o alvo quando o objetivo os controlava. Tipos guiados por cérebro, como aldeões, e tipos que não são mobs retornam `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de mob, como `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | A lista de objetivos ou de seleção de alvos. |
| `priority` | `i32` | A prioridade, no mínimo 0. Um número menor executa primeiro e assume os controles de um objetivo em execução com número maior. |
| `flags` | `u32` | Os controles que assume: 1 movimento, 2 olhar, 4 salto, 8 alvo. Outros bits retornam `bad_argument`. |
| `every_tick` | `bool` | Se atualiza a cada tick, `requiresUpdateEveryTick`; caso contrário, a cada dois ticks, como a maioria dos objetivos do jogo base. |

Resultado: [`handle:provider`](README.md#handles). O objetivo, destino de suas chamadas `goal`.

## path_malus_set

Define a penalidade de um tipo de caminho para todos os mobs de um tipo, como `setPathfindingMalus` do jogo base: os novos e os já carregados a partir do próximo tick. Prevalece sobre o valor do tipo e sobre alterações posteriores de objetivos ou navegação, como a penalidade de água de um lobo ao seguir o dono. -1 impede passar por esses blocos, 0 não acrescenta custo e um valor positivo acrescenta esse custo por passo. Como no jogo base, um local onde o mob pode ficar começa como `blocked` e adota os tipos em sua caixa com penalidade no mínimo igual. Se `blocked` tiver penalidade positiva, locais de menor custo continuam `blocked`. O mob mantém o caminho até procurar outro. A busca não chama o plugin e continua em threads de trabalho. Outra atribuição para o mesmo tipo de mob e de caminho por este ou outro plugin ativo retorna `conflict`. Ao desativar o plugin, a penalidade original volta no próximo tick. Tipos que não são mobs e o manequim e o dragão do End, que não se movem por busca de caminhos, retornam `unsupported`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de mob, como `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | O tipo de caminho. |
| `malus` | `f32` | A penalidade, finita e no mínimo -1. |

Retorna 0 se a operação for bem-sucedida.

## path_block_type_set

Substitui o tipo de caminho de um estado de bloco, inclusive personalizado, no lugar do definido pelo bloco e pelas tags de bloco `pathfinding` do mundo. Vale para todos os mobs a partir do próximo tick. Um mob mantém seu caminho até procurar outro. Os blocos vizinhos são afetados como no jogo base: blocos abertos ao lado de um estado `damaging` se tornam `damaging_in_neighbor`. Aceita apenas tipos que o próprio bloco pode ter: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` e `damage_cautious`. Outro tipo ou um estado inexistente retorna `bad_argument`. Uma segunda atribuição para o estado por este ou outro plugin ativo retorna `conflict`. Ao desativar o plugin, os estados voltam aos tipos originais no próximo tick.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `state` | `u32` | O ID de estado de bloco em tempo de execução, como o fornecido por `block_states_register`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | O tipo de caminho. |

Retorna 0 se a operação for bem-sucedida.

## provider_claim_ops

Limita uma reivindicação compatível às operações indicadas. As demais seguem pela cadeia. Uma reivindicação de chunks de worldgen abrange apenas `stage` por padrão; inclua `stage` para ativar `init` e `init` para ativar `shutdown`. Surgimento e localização são selecionados pela máscara de etapas. Os demais tipos compatíveis abrangem todas as operações por padrão. Um provedor incompatível retorna `unsupported` e uma reivindicação de outro plugin retorna `stale_handle`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | A reivindicação. |
| `ops` | `u32` | As operações cobertas, com `1 << op` para cada uma. Zero ou um bit de uma operação inexistente no provedor retorna `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.

## storage_claim

Oferece armazenamento negociado para um alvo nomeado. O host recusa um alvo vazio e os nomes reservados `anvil` e `memory`. Uma declaração antiga de `chunk_storage` não pode abrir um mundo vinculado a um provedor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, somente durante o carregamento | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | Nome que um mundo pode selecionar explicitamente. |
| `format` | `u32` | Versão diferente de zero do formato de armazenamento registrado no vínculo. |

Resultado: [`handle:provider`](README.md#handles). Declaração usada ao abrir uma instância de armazenamento.

## storage_file_read

Lê um arquivo regular no armazenamento atual. Se não existir, retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |

Resultado: `bytes`. Conteúdo do arquivo.

## storage_file_replace

Substitui atomicamente um arquivo regular no armazenamento atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |
| `data` | `bytes` | Conteúdo de substituição. |

Retorna 0 se a operação for bem-sucedida.

## storage_file_rename

Move atomicamente um arquivo regular dentro do armazenamento atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `from` | `str` | Nome de origem. |
| `to` | `str` | Nome de destino. |

Retorna 0 se a operação for bem-sucedida.

## storage_file_remove

Remove um arquivo regular do armazenamento atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |

Retorna 0 se a operação for bem-sucedida.

## storage_file_sync

Persiste um arquivo ou diretório do armazenamento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo, ou vazio para sincronizar o diretório do armazenamento. |

Retorna 0 se a operação for bem-sucedida.

## storage_file_read_at

Lê até `len` bytes de um arquivo regular do armazenamento a partir de `offset`. Se o arquivo não existir, retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |
| `offset` | `u64` | Primeiro byte a ler. |
| `len` | `u32` | Número máximo de bytes a ler, até 16 MiB. |

Resultado: `bytes`. Bytes lidos. O resultado fica vazio no fim do arquivo ou depois dele.

## storage_file_write_at

Escreve a partir de `offset` sem truncar o arquivo. Cria o arquivo se ele não existir e preenche lacunas com zeros. A escrita não é atômica nem sincronizada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |
| `offset` | `u64` | Primeiro byte a escrever. |
| `data` | `bytes` | Bytes a escrever, até 16 MiB. |

Retorna 0 se a operação for bem-sucedida.

## storage_file_size

Retorna o tamanho de um arquivo regular do armazenamento. Se o arquivo não existir, retorna `not_found`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `store` | `u64` | Identificador ativo do armazenamento, recebido na abertura. |
| `name` | `str` | Nome relativo do arquivo. |

Resultado: `u64`. Tamanho em bytes.

## brain_sensor_edit

Remove ou reordena um sensor nativo pelo nome em um tipo de criatura que usa Brain. Aplica as alterações na ordem de registro. Se não houver entrada correspondente ou o destino estiver fora da lista, o Brain não muda. Não aceita tipos que usam objetivos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de criatura, como `minecraft:villager`. |
| `sensor` | `str` | O nome do sensor nativo, como `nearest_living_entities`. |
| `order` | `i32` | A posição de destino na lista de sensores, a partir de zero, ou -1 para remover. |

Retorna 0 se a operação for bem-sucedida.

## brain_behavior_edit

Remove ou reordena um comportamento nativo pelo nome dentro de uma atividade de um tipo de criatura que usa Brain. Aplica as alterações na ordem de registro. Se não houver entrada correspondente ou o destino estiver fora da lista, o Brain não muda. Não aceita tipos que usam objetivos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, somente durante o carregamento | `providers` | `providers` | independente da versão do protocolo |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `target` | `str` | O tipo de criatura, como `minecraft:villager`. |
| `activity` | `str` | O nome da atividade nativa, como `core`. |
| `behavior` | `str` | O nome do comportamento nativo, como `move_to_target`. |
| `occurrence` | `u32` | A ocorrência do nome na atividade, a partir de zero. |
| `order` | `i32` | A posição de destino na atividade, a partir de zero, ou -1 para remover. |

Retorna 0 se a operação for bem-sucedida.

## storage_current_handle

Retorna o identificador ativo do armazenamento para esta chamada, o mesmo que `open` recebeu. Um provedor pode usá-lo em vez de guardar o identificador entre chamadas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | independente da versão do protocolo |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. O identificador ativo do armazenamento.
