---
title: Eventos
description: Como tratar os eventos do servidor com @on, alterá-los e cancelá-los, e definir eventos do próprio plugin.
---

# Eventos

Um handler é uma função com `@on` e o nome do evento. Ele roda no escopo do evento, na região onde o evento aconteceu, na instância global ou, para os eventos de uma conexão, na thread de rede, e recebe o evento como um `Event`: `e.get` e `e.player` leem seus campos, `ctx.event_set_field` altera um mutável e `Event.cancel` cancela um evento cancelável. O host só despacha eventos que algum plugin ativado trata: um evento sem uso custa um teste de bit.

## Exemplo {#example}

Jogadores cujo nome começa com `A` entram e saem sem mensagem. Todos os outros recebem a mensagem do plugin.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

O plugin solicita a capacidade `events` em `plugin.toml`, que é concedida mediante solicitação.

## Ordem e cancelamento {#order-and-cancelling}

`@on` recebe uma prioridade: `Priority.Early`, `Priority.Normal` (o padrão), `Priority.Late` ou `Priority.Observe`. Os handlers rodam nessa ordem. Dentro de uma prioridade, os plugins rodam na ordem das dependências e depois pelo ID. Um evento cancelado continua para os handlers seguintes, que podem desfazer o cancelamento. Handlers `Observe` veem o resultado e não podem alterá-lo.

O que um handler faz, como um teleporte ou uma mudança de inventário, fica confirmado quando ele retorna, mesmo que um handler seguinte cancele o evento. Um plugin que só deve agir sobre o que de fato aconteceu faz isso em um handler `Observe`, que vê o resultado.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Cancelar `"player_move_block"` rejeita o movimento do mesmo jeito que o servidor rejeita um por conta própria: o jogador volta para onde estava e sua velocidade é zerada. O que o movimento já causou antes disso, como sons de passos ou o reinício da queda, permanece.

## Chamadas {#calls}

Os atributos fazem estas chamadas. Um plugin sem o SDK as faz por conta própria.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `event_subscribe` | Inscreve-se em um evento com uma prioridade, no carregamento. `@on` a chama. | `conflict` para uma segunda inscrição com a mesma prioridade, `wrong_phase` depois do carregamento. |
| `event_cancel` | Cancela o evento atual ou desfaz o cancelamento. | `denied` em um handler `Observe` ou onde o evento não pode ser cancelado, `wrong_phase` fora de um handler de evento. |
| `event_cancelled` | Se o evento atual está cancelado até o momento. | `wrong_phase` fora de um handler de evento. |
| `event_set_field` | Altera um dos campos mutáveis do evento atual, em NBT. Bytes vazios omitem um campo opcional. | `not_found` para um campo que o evento não tem, `denied` para um que não é mutável ou que já não pode ser alterado, ou em um handler `Observe`, `bad_argument` para um valor do tipo errado. |
| `event_define` | Define um evento do próprio plugin, no carregamento, a partir de uma struct `@event`. | |
| `event_fire` | Dispara um dos eventos do plugin, executando seus inscritos neste escopo. | |

Ainda não estão no host: `event_define`, `event_fire`. Um plugin com uma parte `@event` falha ao carregar com `unsupported` até que estejam.

## Eventos {#events}

Cada campo é uma tag NBT: um handle como `player` é um long, uma posição é um array de 3 ints. Os campos marcados com asterisco podem ser alterados. Todos os campos estão na [referência de eventos](../../../../../docs/plugins/api/events.md) (em inglês).

### Conexões {#connections}

Estes rodam no escopo net, com um `NetCtx`.

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"status_ping"` | não | `connection`, `protocol`, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | sim | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | não | `connection`, `player` |

Um tick dispara no máximo 16 eventos `"status_ping"` e 16 `"pre_auth"`, então um cliente que abre uma conexão após a outra não consegue fazer os handlers serem chamados para cada uma. Os ticks que o servidor roda adiantados, como quando recupera o atraso, só começam uma nova contagem se tiver passado pelo menos meio tick desde a anterior, então no tempo de um tick disparam no máximo o dobro. Um ping além disso recebe o status do próprio servidor, como sem plugins. Um login além disso espera um tick posterior, na ordem em que as conexões chegaram, e é consultado então. Um login cujo handler não rodou porque o plugin esgotou o orçamento do tick também espera, e todos os handlers são consultados de novo, então um handler de `"pre_auth"` pode ver o mesmo login mais de uma vez. Só um login por endereço espera de cada vez: um endereço IPv4, ou os primeiros 48 bits de um endereço IPv6, e atrás do Velocity o endereço que o proxy encaminha. Outro login desse endereço enquanto um espera é recusado por tentar cedo demais, sem consultar os handlers. Um cliente com muitos endereços ainda consegue atrasar logins assim: cada um espera um tick para cada 16 à sua frente, e um login expira depois de 30 segundos. Nenhum login segue antes de o handler de cada plugin habilitado ter rodado. O handler de um plugin desabilitado não roda mais, então quando falhas desabilitam um plugin, por exemplo um handler de `"status_ping"` lento que passa do orçamento, o handler de `"pre_auth"` dele deixa de verificar os logins.

### Jogadores {#players}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"player_join"` | não | `player`, `message`* |
| `"player_quit"` | não | `player`, `message`* |
| `"player_kick"` | sim | `player`, `reason`* |
| `"player_move_block"` | sim | `player`, `from`, `to`, `cause` |
| `"player_teleport"` | sim | `player`, `from`, `to`*, `to_world`* |
| `"player_change_world"` | não | `player`, `from`, `to` |
| `"player_respawn"` | não | `player`, `world`*, `at`* |
| `"player_chat"` | sim | `player`, `message`, `filter_mask`* |
| `"command_preprocess"` | sim | `player`, `command`* |
| `"player_interact_block"` | sim | `player`, `pos`, `face`, `hand`, `item` |
| `"player_interact_entity"` | sim | `player`, `entity`, `hand` |

Uma mensagem de chat pode ser cancelada ou mascarada, nunca alterada, para que sua assinatura continue válida. `"command_preprocess"` também roda na instância global para comandos do console.

### Blocos, itens e inventários {#blocks-items-and-inventories}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"block_break"` | sim | `player`, `pos`, `state`, `drops`*, `xp`* |
| `"block_place"` | sim | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | sim | `player`, `item`* |
| `"item_pickup"` | sim | `player`, `entity`, `item` |
| `"item_consumed"` | sim | `player`, `item` |
| `"inventory_click"` | sim | `player`, `inventory`, `slot`, `button`, `action` |
| `"container_open"` | sim | `player`, `pos`, `inventory` |
| `"container_close"` | não | `player`, `inventory` |
| `"craft_item"` | sim | `player`, `recipe`, `result`* |

Um `"block_break"` não pode ser cancelado quando as recompensas de conquistas que ele dispara executam algo que o servidor não pode desfazer, como um comando de plugin ou uma mudança em outro jogador: nesse ponto o bloco já se foi e a recompensa já rodou, então `Event.cancel` retorna `denied`. Seus `drops` e `xp` ainda podem ser alterados, exceto um tipo do qual algo já apareceu, como o conteúdo de um baú ou a XP de uma fornalha.

### Entidades {#entities}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"entity_spawn"` | sim | `entity`, `reason` |
| `"entity_remove"` | não | `entity`, `reason` |
| `"entity_damage"` | sim | `entity`, `source`, `attacker`, `amount`*, `knockback`* |
| `"entity_death"` | não | `entity`, `killer`, `weapon`, `drops`*, `xp`* |
| `"entity_heal"` | sim | `entity`, `amount`*, `reason` |
| `"effect_apply"` | sim | `entity`, `effect`, `duration`*, `amplifier`* |
| `"projectile_hit"` | sim | `projectile`, `entity`, `pos` |
| `"explosion"` | sim | `world`, `center`, `power`*, `blocks`*, `entities` |
| `"entity_target"` | sim | `entity`, `target`* |
| `"portal_use"` | sim | `entity`, `from`, `to`* |

### Mundo {#world}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"chunk_load"` | não | `world`, `chunk`, `generated` |
| `"chunk_unload"` | não | `world`, `chunk` |
| `"block_physics"` | sim | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | não | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | sim | `world`, `pos`, `extending`, `blocks` |
| `"weather_change"` | sim | `world`, `raining`*, `thundering`* |

`"weather_change"` roda na instância global.

### Servidor {#server}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"tick_start"` | não | `tick` |
| `"tick_end"` | não | `tick` |
| `"datapack_reload"` | não | |
| `"server_started"` | não | |
| `"server_stopping"` | não | |
| `"autosave"` | não | |
| `"plugin_enabled"` | não | `plugin` |
| `"plugin_disabled"` | não | `plugin`, `reason` |

`"tick_start"` e `"tick_end"` são definidos para cada região e para a instância global. Os demais rodam na instância global.

Disparados hoje: `"block_break"`, `"configuration_start"`, `"player_join"`, `"player_move_block"`, `"player_quit"`, `"pre_auth"`, `"status_ping"`, `"tick_start"`. O servidor ainda não dispara os outros eventos e dispara `"tick_start"` apenas na instância global.
