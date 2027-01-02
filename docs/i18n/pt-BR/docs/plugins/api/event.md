---
title: Funções de eventos
description: Inscreva-se nos eventos do servidor, altere-os ou cancele-os e defina eventos próprios de um plugin.
---

# Funções de eventos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Assinatura de eventos, alteração e cancelamento do evento atual e eventos definidos por plugins.

## event_subscribe

Inscreve o plugin em um evento. O host só distribui eventos que algum plugin assina, então eventos sem assinantes não têm custo. Alguns eventos exigem uma capacidade além de `events` e, sem ela, retornam `missing_capability`: `action_audit` para `block_break_check`, `block_break_committed`, `item_pickup_committed` e `world_restore_result`, `protect_mining` para `player_break_check` abaixo de `observe`, `mine_as_player` para `player_mined` e `player_break_result`, e `virtual` para `virtual_menu`. `player_teleport_result`, `player_drop_result` e `terrain_result` também exigem `world_write`. `plugin_broadcast` exige `broadcast_filter`. A inscrição em `service_change` também requer `messaging`. `player_profile_result` também precisa de `net_http`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, somente durante o carregamento | `events` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | `event` | O ID do evento. |
| `priority` | [`enum:Priority`](types.md#priority) | Quando o manipulador é executado. |

Resultado: [`handle:subscription`](README.md#handles). A assinatura.

## event_cancel

Cancela o evento atual ou desfaz o cancelamento. Ele permanece cancelado até que um manipulador posterior desfaça o cancelamento. Retorna `denied` em um manipulador `observe` ou se o evento não puder ser cancelado, como um `block_break` não cancelável. Os efeitos do manipulador são confirmados no retorno, mesmo se o evento acabar cancelado. O veto em `player_break_check`, `block_break_check` ou `player_sign_command` é definitivo, e tentar desfazê-lo retorna `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `cancelled` | `bool` | Se fica cancelado. |

Retorna 0 se a operação for bem-sucedida.

## event_cancelled

Se o evento atual está cancelado até o momento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## event_set_field

Altera um campo mutável do evento atual. Os manipuladores posteriores veem a alteração e, em um evento de plugin, quem o disparou também. Retorna `denied` em um manipulador `observe`, para um campo somente leitura de um evento de plugin ou para um campo que não pode mais mudar, como `drops` de `block_break` depois que algum item já apareceu. Para eventos nativos, retorna `bad_argument` se o valor for de outro tipo ou estiver fora do intervalo do campo, e também se um item, sozinho ou em uma lista, não for válido ou não puder ser salvo, como um sem `id`, um desconhecido ou um com dados aninhados fundo demais. Os `drops` de `block_break`, `entity_death` e `player_death` também não podem ter uma ferramenta sem durabilidade restante. Para eventos de plugin, retorna `not_found` se o esquema não tiver o campo e `bad_argument` se a tag NBT não corresponder à do campo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `field` | `str` | O nome do campo. |
| `value` | `bytes` | O novo valor com a tag NBT do tipo do campo. Um valor vazio omite um campo opcional. Campos de eventos de plugin não podem ser omitidos. |

Retorna 0 se a operação for bem-sucedida.

## event_define

Define um evento que outros plugins podem assinar. O ID é preservado em recargas a quente. Uma nova versão pode adicionar campos ao redefini-lo, mas não é recarregada se remover um campo ou alterar seu tipo ou sua mutabilidade. Retorna `bad_argument` se o nome ou esquema for inválido, `conflict` se o plugin já definiu esse nome nesta carga e `budget_exceeded` se passar de 256 eventos definidos pelo plugin nesta execução.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, somente durante o carregamento | `messaging` | `plugin_events` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome do evento no namespace do plugin: de 1 a 128 caracteres entre `a-z`, `0-9`, `_`, `-` e `.`, como em um serviço. |
| `schema` | `bytes` | Um composto NBT de até 64 entradas, uma por campo. Cada entrada é um composto com `type`, a string que informa o tipo aos assinantes, e `mutable`, um byte igual a 1 se eles puderem alterá-lo com `event_set_field`. Sem `mutable`, o campo é somente leitura. |

Resultado: `u32`. O ID do evento, igual ou superior a `plugin_event_base`.

## event_fire

Dispara um evento definido pelo plugin. Antes do retorno, executa os assinantes neste escopo, com a ordem e o cancelamento dos eventos nativos. Cada manipulador roda como uma chamada de serviço: limitado ao tempo restante de quem disparou o evento, com profundidade máxima de 4 contando chamadas de serviço e disparos, e com efeitos preservados apenas se a chamada de origem tiver sucesso. Ignora o manipulador se faltar tempo ou se seu plugin já estiver na cadeia. Retorna `denied` para eventos de outro plugin ou em `mob_ai`, `on_unload` ou em chamada de provedor de permissões, e `not_found` para eventos desconhecidos. Retorna `bad_argument`, com ou sem assinantes, se a carga não contiver exatamente os campos do esquema por nome, apenas uma vez cada e em sua forma mais curta, se uma string contiver um byte zero bruto, se passar de 1 MiB ou se o tipo NBT de um valor não for o do seu campo. Em `on_load`, retorna `wrong_phase`. Um campo de um tipo que o próprio esquema nomeia não é verificado além disso.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | `u32` | O ID retornado por `event_define`. |
| `payload` | `bytes` | Um composto NBT com cada campo do esquema. |

Resultado: `bytes`. Um byte, 1 se o evento terminou cancelado ou 0 caso contrário, seguido dos campos resultantes dos manipuladores, como composto NBT. Os campos não alterados mantêm os bytes da carga original.

## event_lookup

Busca pelo nome um evento de outro plugin para assiná-lo com `event_subscribe`. O plugin que o define é carregado primeiro se for uma dependência obrigatória ou opcional do chamador. Retorna `not_found` se esse plugin não estiver carregado ou não definir o evento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, somente durante o carregamento | `events` | `plugin_events` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `plugin` | `str` | O ID do plugin que define o evento. |
| `name` | `str` | O nome do evento. |

Resultado: `u32`. O ID do evento.

## event_flags

O que o manipulador pode fazer com o evento atual: se pode cancelá-lo ou alterar um dos campos, e se ele está cancelado até o momento. Leia antes de um efeito que dependa do cancelamento, já que alguns eventos nem sempre podem ser cancelados, como `block_break`. Um manipulador `observe` não recebe `cancellable` nem `writable`. Retorna `wrong_phase` fora de um manipulador de eventos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Resultado: [`enum:EventFlag`](types.md#eventflag). Os bits de `EventFlag`.

## event_subscribe_filtered

Inscreve o plugin em um evento para as entidades que um filtro aceita, de modo que seu manipulador não é chamado para as outras. Funciona com `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` e `portal_exit`, e retorna `bad_argument` para outros eventos. Nos dois eventos de projétil, o filtro se aplica ao projétil, não ao que ele atinge. Um plugin pode se inscrever em um evento uma vez por prioridade, com ou sem filtro: a segunda retorna `conflict`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, somente durante o carregamento | `events` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | `event` | O ID do evento. |
| `priority` | [`enum:Priority`](types.md#priority) | Quando o manipulador executa. |
| `filter` | [`handle:filter`](README.md#handles) | O filtro, um dos deste plugin. |

Resultado: [`handle:subscription`](README.md#handles). A inscrição.

## event_set_required

Define se os jogadores podem continuar quebrando blocos sem o manipulador de `player_break_check` deste plugin com a prioridade `priority` depois que o plugin é desativado. Um manipulador é obrigatório, a menos que esta chamada diga o contrário: enquanto o plugin dele estiver desativado, toda quebra é negada até o servidor reiniciar. Com `required` em false, as quebras continuam sem ele. Enquanto o plugin está em execução, uma chamada do manipulador que falha ainda nega aquela quebra. Retorna `unsupported` para outro evento, `bad_argument` para `observe`, que nunca impede uma quebra, e `not_found` se o plugin não assina o evento com `priority`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, somente durante o carregamento | `events` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | `event` | O ID de `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | A prioridade com que o manipulador foi assinado. |
| `required` | `bool` | Se as quebras são negadas sem o manipulador. |

Retorna 0 se a operação for bem-sucedida.

## event_mend_plan

Durante `item_mend`, consulte a proposta atual com as alterações de alvo, quantidade e experiência restante. Se houver cancelamento ou o alvo for inválido, não há gasto de experiência. Fora desse evento retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Um composto NBT sem nome com os campos Int `target`, `amount`, `spent` e `left`, e o Byte `cancelled`. O reparo é limitado ao dano do alvo. Os próximos manipuladores ainda podem alterar a proposta.

## event_levels

Diz em quais dos seis níveis de `EventLevel` o plugin ouve um evento embutido que ele assina, no lugar das prioridades de `event_subscribe`. Vale a partir do fim da chamada, também com o servidor em execução, e com um conjunto vazio o plugin não é chamado para o evento. Dentro de um nível, os handlers seguem a ordem em que chegaram. `early`, `normal` e `late` são os mesmos de `Priority`, e `observe` vem depois dos seis. Cada chamada diz para quais níveis é: o alvo é o ID do evento mais o conjunto vezes 2^40. Níveis seguidos sem mais ninguém ouvindo entre eles vêm em uma só chamada. Um handler `@on` do evento é chamado para cada uma delas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `event` | `event` | O ID do evento. Um evento próprio de um plugin retorna `bad_argument`, e um que o plugin não assina, `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | Os bits de `EventLevel`, 0 para nenhum. Outros bits retornam `bad_argument`. |

Retorna 0 se a operação for bem-sucedida.
