---
title: Eventos
description: Como tratar os eventos do servidor com @on, alterá-los e cancelá-los, e definir eventos do próprio plugin.
---

# Eventos

Um handler é uma função com `@on` e o nome do evento. Ele roda no escopo do evento, na região onde o evento aconteceu, na instância global ou, para os eventos de uma conexão, na thread de rede, e recebe o evento como um `Event`: `e.get` e `e.player` leem seus campos, `ctx.event_set_field` altera um mutável e `Event.cancel` cancela um evento cancelável. O host só despacha eventos que algum plugin ativado trata: um evento sem uso custa um teste de bit.

O primeiro parâmetro é o contexto do escopo em que o evento roda, `RegionCtx`, `GlobalCtx` ou `NetCtx`, ou então `u64`, o token de contexto bruto. Com o contexto de um escopo em que o evento não roda, o plugin não compila. Três eventos rodam em dois escopos. Um handler de `"tick_end"` ou `"resource_pack_status"` com um contexto recebe só as chamadas do próprio escopo, e um com `u64` recebe todas. Um handler de `"command_preprocess"` precisa receber `u64`, para que um plugin que bloqueia comandos não deixe nenhum passar. O SDK aplica essas regras quando o plugin é compilado. Em um plugin compilado com um SDK mais antigo, um handler recebe todas as chamadas, seja qual for o contexto, então um de `"tick_end"` com `GlobalCtx` também roda uma vez por região ativa. Depois que o plugin é recompilado, ele roda uma vez por tick.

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

`@on` recebe uma prioridade: `Priority.Early`, `Priority.Normal` (o padrão), `Priority.Late` ou `Priority.Observe`. Os handlers rodam nessa ordem. Dentro de uma prioridade, os plugins rodam na ordem das dependências e depois pelo ID. Um evento cancelado continua para os handlers seguintes, que podem desfazer o cancelamento. Handlers `Observe` veem o resultado e não podem alterá-lo. O veto em `player_break_check` ou `block_break_check` é definitivo.

O que um handler faz, como um teleporte ou uma mudança de inventário, fica confirmado quando ele retorna, mesmo que um handler seguinte cancele o evento. Um plugin que só deve agir sobre o que de fato aconteceu faz isso em um handler `Observe`, que vê o resultado.

`ctx.event_flags()` diz a um handler o que ele pode fazer antes que ele faça algo: `EVENT_FLAG_CANCELLABLE` se pode cancelar o evento, `EVENT_FLAG_WRITABLE` se pode alterar um campo e `EVENT_FLAG_CANCELLED` se o evento está cancelado até o momento. Leia antes de um efeito que dependa do cancelamento, porque alguns eventos nem sempre podem ser cancelados, como um `"block_break"`.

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

Cancelar `"player_move"` ou `"player_move_block"` rejeita o movimento do mesmo jeito que o servidor rejeita um por conta própria: o jogador volta para onde estava e sua velocidade é zerada. Cancelar `"player_move"` também o vira de volta para onde olhava. Os dois só disparam com o movimento do próprio jogador, então `cause` em `"player_move_block"` hoje é sempre `MOVE_CAUSE_WALK`. O que o movimento já causou antes disso, como sons de passos ou o reinício da queda, permanece.

## Enxurradas {#floods}

Um cliente pode disparar alguns eventos com a frequência que quiser: `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` e `"connection_configured"` ao conectar, e `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` e `"block_break"` em jogo. Os handlers deles, os comandos de plugin de um jogador e suas sugestões, e os hooks de rede brutos aos quais os pacotes de um cliente chegam rodam no orçamento para clientes do plugin, separado do orçamento do tick, então um cliente que envia o mais rápido que pode nunca desabilita um plugin cujos handlers são rápidos. Também usam esse orçamento `"configuration_click"`, `"cookie_answer"` e `"query"`, este último pelo endereço de onde veio.

- Cada chamada recebe o orçamento do tick inteiro só para ela, e só é uma falha se ela sozinha passar dele. Um handler lento em toda chamada ainda é desabilitado depois de `plugin-fault-limit` falhas.
- Em um tick, as chamadas que não são de hooks de rede brutos dividem mais um orçamento do tick, e as de um cliente usam no máximo um quarto dele. Um cliente é um jogador assim que a conexão dele está na configuração e, antes disso, o endereço de onde vêm as conexões dele, como para os logins que esperam.
- Uma chamada de handler de evento que começaria depois do quarto do cliente, ou depois do orçamento dividido, não roda e não é uma falha. Um ping recebe o status do próprio servidor, um login espera um tick posterior, as sugestões ficam como estavam e um comando falha. Um movimento ou uma quebra é recusado, como se cancelado, quando um handler que podia cancelá-lo não rodou, então uma enxurrada não passa por uma verificação: um movimento recusado manda o jogador de volta.
- O que as chamadas de um cliente passam do quarto dele sai dos quartos dos ticks seguintes, então um cliente cuja única chamada usa quase todo o orçamento espera vários ticks antes da próxima. A primeira chamada de um jogador em um tick roda mesmo com o orçamento dividido esgotado, a não ser que ele ainda deva tempo assim, então as enxurradas de outros não impedem que o primeiro evento de um jogador em um tick seja atendido. Um endereço não tem essa chamada.
- A chamada de um hook de rede bruto, para um pacote que o cliente envia, uma tarefa de configuração, um payload personalizado ou uma resposta de login, sempre roda, porque pulá-la recusaria o cliente, o deixaria travado ou deixaria o que ele enviou passar sem a verificação do hook. O tempo dela conta para o quarto do cliente, então um cliente que inunda um hook tem puladas as chamadas dos próprios handlers de eventos, mas não para o orçamento dividido, então não pula as de nenhum outro cliente. Assim que as chamadas de um hook levam um cliente além do seu quarto, o servidor não processa mais nenhum pacote desse cliente até o próximo tick, e depois continua de onde parou: todo pacote ainda chega aos hooks, em ordem, alguns ticks depois numa enxurrada, e o tick continua limitado. O que o cliente envia nesse meio-tempo espera na memória do servidor, então onde clientes não confiáveis alcançam o canal de um plugin, configure também `rate-limit` no `server.properties`.

Um handler que precisa ver cada evento de um cliente, como a verificação de movimento de um anticheat, tem que levar bem menos de um quarto do orçamento do tick com todos os eventos desse cliente em um tick: passado isso, os movimentos do cliente são recusados até um tick posterior. O servidor responde um pedido de sugestões por jogador a cada tick, como o vanilla.

## Eventos próprios de um plugin {#a-plugins-own-events}

Uma struct com `@event` e um nome é um evento que o plugin define ao carregar. Cada campo é enviado aos inscritos; um com `@mutable` pode ser alterado por eles, e o resto é somente leitura. Um campo não pode ser opcional. `fire` roda os inscritos antes de retornar, com a ordem e o cancelamento descritos acima, e devolve se o evento terminou cancelado e seus campos como eles os deixaram.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

Outro plugin se inscreve com `@on` e o plugin e o nome do evento, e depende desse plugin para que ele carregue antes. O carregamento falha se o evento não existir; com `optional: true`, o handler fica de fora em vez disso. O mesmo vale para um evento nativo que um servidor mais antigo não tem.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Os handlers rodam no escopo de quem dispara o evento, e só aqueles cujo contexto combina com ele: `RegionCtx` numa região, `GlobalCtx` na fase global e `u64` em qualquer um dos dois. Cada um roda como uma chamada de serviço, com o que resta da chamada de quem dispara, e junto com os serviços que chamam chegam a no máximo 4 chamadas de profundidade. Um handler que falha não altera nada, e o seguinte roda. Um parado por falta de tempo também não altera nada e, como quando uma chamada de serviço esgota o orçamento de roteamento, nenhum handler posterior roda nesse disparo; sua próxima chamada roda como antes. Um plugin não recebe os próprios eventos. O host confere os nomes e os tipos NBT conhecidos ao disparar um evento, mesmo sem assinantes, e confere os tipos conhecidos ao alterar um campo. Um tipo incorreto, inclusive em um elemento de lista, retorna `bad_argument`. Os nomes de tipos personalizados não descrevem sua estrutura NBT. Se nenhum handler definir um campo, quem dispara recebe de volta os bytes que enviou.

Uma recarga ao vivo mantém o ID do evento e seus inscritos. A nova versão pode adicionar campos, mas uma que remove um campo ou muda seu tipo ou se ele é mutável não é recarregada.

## Filtros de entidades {#entity-filters}

Alguns eventos são sobre entidades, e um plugin costuma se importar só com alguns tipos. `@entity_filter` em uma struct vazia diz quais, e `@on` recebe o nome da struct como seu `filter`. O handler então roda para as entidades que passam, e as outras não custam nada ao plugin.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

Uma entidade precisa atender a cada argumento dado. `types` é um ou mais IDs de tipos de entidade, dos quais basta um. `type_tag` é uma tag de tipos de entidade, sem o `#`. `category` é uma categoria de mobs, como `monster` ou `creature`; `misc` é para o que não surge sozinho, como itens, barcos, aldeões e jogadores. IDs sem namespace são os do vanilla, e os tipos de entidade de um plugin também funcionam. Um tipo ou uma tag que o servidor não tem não corresponde a nada e vai para o log. As tags são lidas de novo depois de `/reload`. `Livestock.has(ctx, entity)` consulta uma entidade em qualquer chamada de região.

`filter` funciona com `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` e `"portal_exit"`. Em `"projectile_hit"` e `"projectile_enter_liquid"`, ele olha o projétil, não o que ele atinge. Em um plugin, um handler com filtro tem o evento e a prioridade só para ele, então dê outra prioridade ao segundo. Um plugin pode criar até 64 filtros.

## Chamadas {#calls}

Os atributos fazem estas chamadas. Um plugin sem o SDK as faz por conta própria.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `event_subscribe` | Inscreve-se em um evento com uma prioridade, no carregamento. `@on` a chama. | `missing_capability` para um evento que [exige uma](#events-that-need-another-capability) que o plugin não tem, `conflict` para uma segunda inscrição com a mesma prioridade, `denied` para um evento do próprio plugin, `not_found` para um evento de plugin que ninguém definiu, `bad_argument` para um evento nativo que este servidor não tem ou uma prioridade além de `Observe`, `wrong_phase` depois do carregamento. |
| `event_subscribe_filtered` | Inscreve-se em um evento para as entidades que um [filtro](#entity-filters) aceita, no carregamento. `@on` a chama quando há um `filter`. | Como `event_subscribe`, e `bad_argument` para um evento que não aceita filtro, `bad_handle` ou `stale_handle` para um filtro que não é do plugin. |
| `event_cancel` | Cancela o evento atual ou desfaz o cancelamento. | `denied` em um handler `Observe`, para um evento que não pode ser cancelado ou ao tentar desfazer o veto de um `"player_break_check"` ou `"block_break_check"`, `wrong_phase` fora de um handler de evento. |
| `event_levels` | Diz em quais de seis níveis o plugin ouve um evento embutido que ele assina, a qualquer momento. | `bad_argument` para um nível que não existe ou um evento próprio de um plugin. `not_found` para um evento que o plugin não assina. |
| `event_cancelled` | Se o evento atual está cancelado até o momento. | `wrong_phase` fora de um handler de evento. |
| `event_flags` | O que o handler pode fazer com o evento atual, como bits `EVENT_FLAG_`: se pode cancelá-lo ou alterar um campo, e se ele está cancelado até o momento. | `wrong_phase` fora de um handler de evento. |
| `event_set_field` | Altera um dos campos mutáveis do evento atual, em NBT. Bytes vazios omitem um campo opcional. | `not_found` para um campo que o evento não tem, `denied` para um que não é mutável ou que já não pode ser alterado, ou em um handler `Observe`, `bad_argument` para um valor do tipo errado ou fora do intervalo, ou para um item que não é válido ou não pode ser salvo, como um desconhecido, `missing_capability` para o comando de um `"command_preprocess"` do console ou de um `"player_sign_command"` sem `console`. Definir ou remover `velocity` em `portal_exit` sem `world_write` retorna `missing_capability`. |
| `event_define` | Define um evento do próprio plugin, no carregamento, a partir de uma struct `@event`, e devolve seu ID. | `bad_argument` para um nome ou esquema inválido, `conflict` para um nome definido duas vezes num carregamento, `budget_exceeded` depois de 256 eventos. |
| `event_lookup` | Procura um evento de outro plugin pelo ID do plugin e pelo nome do evento, no carregamento. `@on` a chama. | `not_found` quando o plugin não está carregado ou não tem esse evento. |
| `event_fire` | Dispara um dos eventos do plugin, executando seus inscritos neste escopo, e devolve se ele terminou cancelado e seus campos. | `denied` para um evento de outro plugin e em `on_unload`, na chamada de um provedor de permissões ou numa chamada `mob_ai`, `not_found` para um desconhecido, `bad_argument` para uma carga sem exatamente os campos do evento, com um valor do tipo errado, com o nome de um campo repetido ou escrito de uma forma mais longa que o necessário ou com um byte zero não codificado numa string, ou para uma com mais de 1 MiB, haja inscritos ou não, `wrong_phase` no carregamento. |

## Eventos que exigem outra capacidade {#events-that-need-another-capability}

Todo handler precisa de `events`. Estes precisam de mais uma, e a inscrição sem ela retorna `missing_capability`:

| Evento | Também exige |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, mesmo só para observar |
| `"player_break_check"`, exceto em `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Por padrão, o servidor concede as capacidades pedidas para esses eventos, a menos que o operador as negue. Com `require-trusted-plugins=true`, `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` e `mine_from_origin` precisam cada uma de um `grant` em `plugins/capabilities.toml`, mesmo para um plugin em `trusted-plugins`. Veja [capacidades](capabilities-and-budgets.md#capabilities).

Importe `calcite.broadcasts.{Broadcast}` e use `var notice = try Broadcast.read(event)` em um manipulador global de `plugin_broadcast`. O servidor verifica a permissão primeiro. Só os jogadores em `notice.players` podem receber a mensagem. O campo `notice.plugin` é somente leitura e identifica o remetente. O plugin também recebe os próprios anúncios.

`Broadcast.replace` muda o texto e `Broadcast.to_console` controla a cópia enviada ao console. Use `try notice.exclude(ctx, players)` para acrescentar jogadores às exclusões dos filtros anteriores. Gravar diretamente em `excluded_recipients` com `event_set_field` substitui toda a lista. Um filtro posterior pode desfazer um cancelamento. O servidor registra qual plugin fez cada alteração, sem incluir o texto nem os destinatários nesse registro.

Se um filtro falhar ou esgotar seu tempo, o envio continua sem as alterações dele. Se a mensagem e a lista de destinatários juntas excederem o limite do evento, o servidor registra um aviso e envia o original ao console e aos jogadores com permissão. Durante o evento, `server_broadcast` retorna `denied` até mesmo por meio de um serviço. Uma tarefa agendada ou um comando de console na fila ainda pode enviar outro anúncio mais tarde. O chat assinado, as mensagens diretas, `/say`, `/tellraw` e os avisos de entrada, saída, morte e progresso não passam por esse evento.

## Eventos {#events}

Cada campo é uma tag NBT: um handle como `player` é um long, uma posição é um array de 3 ints. Um campo marcado com `*` pode ser alterado. Um marcado com `?` pode faltar, então leia-o com um valor alternativo. Todos os campos estão na [referência de eventos](../../../../../docs/plugins/api/events.md) (em inglês).

### Conexões {#connections}

Estes rodam no escopo net, com um `NetCtx`, exceto `"resource_pack_status"` em jogo.

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"status_ping"` | sim | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | sim | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | não | `connection`, `player` |
| `"login_profile"` | sim | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | sim | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | sim | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | não | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | não | `connection`, `player`, `text`*? |
| `"connection_configured"` | não | `connection`, `player`, `hold`* |
| `"configuration_click"` | não | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | não | `connection`, `player`, `key`, `value`? |

Em `"status_ping"`, `protocol` começa com a versão que o cliente disse usar. Alterá-lo muda o número na resposta, que decide se o cliente mostra o servidor como compatível. Só um plugin com `api_version` 1.193 ou mais recente, ou um feito a partir de um plugin Java, pode cancelá-lo. Os outros recebem `denied`.

`"resource_pack_status"` informa o que um cliente diz ter feito com um pacote de recursos: `pack` é o UUID do pacote e `action`, o status. Enquanto o jogador está na configuração, o evento traz `connection` e roda no escopo net. Em jogo, traz `player` e roda na região do jogador. Um handler com `NetCtx` recebe só o primeiro caso, e um com `RegionCtx`, só o segundo. Um com `u64` recebe os dois e verifica qual campo está presente. O evento não muda o que o servidor faz com um pacote obrigatório.

`"connection_configured"` dispara quando o servidor não tem mais nada a perguntar a um cliente em configuração e só falta preparar o lugar do jogador no mundo. Um handler que ativa `hold` segura o cliente ali, por exemplo para mostrar a ele um diálogo com `connection_act` e esperar o `"configuration_click"`, até o plugin chamar `connection_go_on`. Um plugin só pode soltar o que ele mesmo segura, e o cliente segue quando nenhum plugin o segura. Um plugin que é desativado ou recarregado solta tudo o que segurava. Um cliente segurado ainda precisa responder aos keep-alives, não está online e não conta para `max-players`, que é verificado no login e de novo quando o jogador entra. Depois de 5 minutos, o log diz uma vez quem está seguro e por quais plugins. Um reinício a quente pede a um cliente segurado que entre de novo, como faz com qualquer cliente em configuração, e enquanto houver um é recusada uma recarga que mude registros sincronizados. Se um handler não rodou porque o orçamento para clientes acabou, todos são perguntados de novo um tick depois.

`"player_login"` dispara depois que o servidor verificou o banimento do jogador, a whitelist e se ainda há vaga. Quando o servidor recusa o login, o evento já começa cancelado com o motivo do servidor, e desfazer o cancelamento deixa o jogador passar pela verificação que o recusou, mas as outras verificações do servidor continuam valendo. Cancelar um login que o servidor aceitou o recusa com `reason`. O jogador ainda não está online, mas um handler pode perguntar por ele com `player_op_level` e `permission_check_default`. O servidor para durante este evento, então um plugin que pode segurá-lo pode consultar aqui um banco de dados ou a web e esperar a resposta com [`async_wait`](async-io.md#the-calls).

`"player_entering"` é a última chance de recusar um jogador. Dispara quando a configuração dele termina, logo antes de ele entrar, e funciona como `"player_login"`: começa cancelado se o servidor o recusar agora, por um banimento feito ou uma vaga ocupada desde o login. Se um plugin o deixou passar por uma das verificações do servidor em `"player_login"`, essa verificação não o recusa de novo, e `waived` tem o motivo que ela teria dado. O evento vem depois dos pacotes de recursos e das outras tarefas de configuração, então um plugin que espera por uma delas pode decidir aqui.

`"login_profile"` é disparado antes disso, quando já se sabe quem é um cliente e nada mais foi verificado. Um manipulador pode alterar `name`, `uuid` e `properties`, e tudo depois segue o que o último deixou: `"player_login"`, os banimentos, a lista de permissões, a lista de operadores, quem já está online e o arquivo do jogador. Qualquer plugin pode alterar `properties`, onde fica a skin. Alterar `name` ou `uuid` exige `auth`, e o log diz qual plugin deixou quem entrar como quem. Um cliente é recusado se ficar com um nome ou UUID que nenhum jogador pode ter, ou se um manipulador falhar. Se o servidor tem um provedor de autenticação, ele responde primeiro. Um cliente que um provedor de identidade local atestou mantém o nome e o UUID. Um jogador com um UUID diferente do do próprio cliente não tem chat assinado, pois a chave do cliente vale para o dele. Um handler que precisa esperar algo, como um banco de dados, ativa `hold`. Então só este login espera, até o plugin chamar `connection_go_on`, e o mesmo handler recebe o evento de novo com o que deixou. Os seguintes vêm depois. Um login dura no máximo 30 segundos, e depois disso o cliente é recusado, assim como se o plugin que o segura for desativado ou recarregado. Se o cliente sai enquanto o login está seguro, os handlers ainda recebem o evento até o fim, com `left` definido, e o que eles deixam não tem efeito. Isso acaba no máximo um minuto depois do início do login.

Um tick dispara no máximo 16 eventos `"player_login"`. Um login além disso, ou um cujo handler não rodou, espera um tick seguinte como em `"pre_auth"` abaixo, com um só login esperando por endereço de cada vez.

Um tick dispara no máximo 16 eventos `"status_ping"` e 16 `"pre_auth"`, então um cliente que abre uma conexão após a outra não consegue fazer os handlers serem chamados para cada uma. Os ticks que o servidor roda adiantados, como quando recupera o atraso, só começam uma nova contagem se tiver passado pelo menos meio tick desde a anterior, então no tempo de um tick disparam no máximo o dobro. Um ping além disso recebe o status do próprio servidor, como sem plugins. Um login além disso espera um tick posterior, na ordem em que as conexões chegaram, e é consultado então. Um login cujo handler não rodou, como quando o orçamento para clientes do plugin, ou a parte do endereço dele nesse orçamento, se esgotou, também espera, e todos os handlers são consultados de novo, então um handler de `"pre_auth"` pode ver o mesmo login mais de uma vez. Só um login por endereço espera de cada vez: um endereço IPv4, ou os primeiros 48 bits de um endereço IPv6, e atrás do Velocity o endereço que o proxy encaminha. Outro login desse endereço enquanto um espera é recusado por tentar cedo demais, sem consultar os handlers. Um cliente com muitos endereços ainda consegue atrasar logins assim: cada um espera um tick para cada 16 à sua frente, e um login expira depois de 30 segundos. Nenhum login segue antes de o handler de cada plugin habilitado ter rodado. O handler de um plugin desabilitado não roda mais, então quando falhas desabilitam um plugin, por exemplo um handler de `"status_ping"` que passa do orçamento em toda chamada, o handler de `"pre_auth"` dele deixa de verificar os logins. Pings sozinhos, por mais que sejam, não desabilitam um plugin cujo handler é rápido: veja [Enxurradas](#floods).

### Jogadores {#players}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"player_join_place"` | não | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | não | `player` |
| `"player_join"` | não | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | não | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | não | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | sim | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | sim | `player`, `host`*, `port`* |
| `"player_change_server"` | sim | `player`, `server`* |
| `"player_move"` | sim | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | sim | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | não | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | sim | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | não | `player`, `from`, `to` |
| `"player_respawn"` | não | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | sim | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | sim | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | sim | `player`?, `command`*, `rcon`? |
| `"block_command"` | sim | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | não | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | não | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | sim | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | sim | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | sim | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | sim | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | sim | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | não | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | sim | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | sim | `player`, `world`, `pos` |
| `"player_bed_leave"` | não | `player`, `world`, `pos` |
| `"player_attack_block"` | sim | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | sim | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | sim | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | sim | `player`, `entity` |
| `"player_boxes_changed"` | não | `player`, `world`, `change` |
| `"player_experience_gain"` | sim | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | não | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | sim | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | não | `player`, `advancement`, `criterion` |
| `"player_use_item"` | sim | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | sim | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | sim | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | sim | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | não | `player`, `pos`, `item`? |
| `"player_release_item"` | não | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | sim | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | não | `player`, `item`, `map`* |
| `"item_pick"` | sim | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | sim | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | sim | `player`, `pos` |
| `"lectern_take"` | sim | `player`, `pos`, `item` |
| `"lectern_page"` | sim | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | sim | `player`, `pos`, `item`* |
| `"book_edit"` | sim | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | sim | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | sim | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | sim | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | não | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | sim | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | sim | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | sim | `player` |
| `"flower_pot"` | sim | `player`, `pos`, `item`, `places` |
| `"move_failed"` | não | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | sim | `player`, `velocity`*, `before`? |
| `"player_riptide"` | sim | `player`, `item`, `velocity` |
| `"advancement_criterion"` | sim | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | não | `player`, `advancement`, `message`*? |
| `"block_harvest"` | sim | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | sim | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | sim | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | não | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | não | `player`, `uuid`, `hidden` |
| `"player_bed"` | sim | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | sim | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | sim | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | sim | `player`, `why`, `amount`* |
| `"player_lunge"` | sim | `player`, `power`* |
| `"player_statistic"` | sim | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | sim | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | sim | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | não | `player`, `input` |
| `"player_use_unknown"` | não | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | sim | `player`, `what`, `on` |
| `"client_payload"` | não | `player`, `channel`, `payload` |
| `"client_channels"` | não | `player`, `channels`, `added` |
| `"client_options"` | não | `player`, `options`, `before` |
| `"player_op_change"` | não | `player`, `old_level`, `new_level` |
| `"player_loaded"` | não | `player`, `timeout` |
| `"custom_click"` | não | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | não | `player` |
| `"player_slot_change"` | sim | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | não | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | não | `player` |

Um jogador que um hot restart trouxe junto recebe `"hot_restart_adopt"` no lugar de `"player_join"`, nunca os dois. `how` diz se ele continuou jogando, passou de novo pela configuração ou saiu por uma transferência e voltou. Ninguém é avisado de que ele entrou, então não há mensagem.

Cada handler de `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` e `"hot_restart_adopt"` recebe um orçamento de tick inteiro. O tempo só é debitado daquele jogador, e o handler não é pulado quando a cota do jogador acaba. Se o handler exceder seu próprio limite, isso ainda pode contar como uma falha do plugin.

Em `"player_quit"` você ainda pode mudar o jogador que sai com `entity_act` e pelo inventário, e isso é salvo com ele. Quem é morto ali estará morto quando voltar, e o que carregava cai. Teletransportes, `entity_damage`, `entity_add_effect` e as outras funções `entity_` que esperam o fim da chamada não chegam mais a ele.

`"player_kick"` dispara uma vez por jogador conectado selecionado por `/kick`, antes da desconexão, e para o `player_kick` de um plugin quando a chamada termina, com `by_plugin` ativado. Cancelar o evento mantém o jogador conectado e o exclui do resultado do comando. A alteração de `reason` aparece tanto na tela de desconexão quanto na resposta do comando. Banimentos, erros de protocolo, desconexões pela API de gerenciamento e quedas de conexão não disparam esse evento.

Desde a versão 1.99, o campo `cause` é somente leitura e contém um `QuitCause`. Leia o valor com `let cause: u32? = e.get("cause")`. Se a outra ponta fechar a conexão ou a causa for desconhecida, o valor será `disconnected`. Uma expulsão ou um banimento resulta em `kicked`, um prazo vencido em `timed_out`, uma falha de pacote em `fault` e outra decisão do servidor em `server`. O valor só será `transferred` quando o gateway liberar o jogador. Solicitar uma transferência, cancelar uma expulsão ou iniciar uma reconfiguração não dispara por si só o evento de saída. Alterar ou omitir `message` mantém `cause` intacto.

Um jogador inativo por tempo demais resulta em `idle`, e um cuja conta entrou de novo, em `replaced`. O `connection_disconnect` de um plugin conta como expulsão. Depois de `/transfer` ou `player_transfer`, o próprio cliente fecha a conexão, o que resulta em `disconnected`. Em um servidor mais antigo, `e.get` retorna `none`. Versões futuras podem trazer novas causas: trate como `server` as que você não conhece.

`"player_transfer"` dispara antes que `/transfer` ou uma chamada `player_transfer` de um plugin envie um jogador para outro servidor. Cancelar mantém o jogador aqui, e `/transfer` não o conta. Um handler pode mudar `host` e `port`; um host vazio, ou uma porta fora de 1 a 65535, mantém o anterior. As transferências do próprio hot restart não o disparam.

`"player_change_server"` dispara antes que uma chamada `player_change_server` de um plugin envie um jogador para outro servidor da [rede](../guide/network.md). Cancelar mantém o jogador aqui. Um handler pode mudar `server`; um ID que não seja outro servidor da rede mantém o anterior. Não dispara quando a rede manda um jogador de volta para o servidor de entrada, por exemplo depois de uma expulsão. Seus handlers não podem chamar `player_change_server`, `player_transfer` nem `player_kick`.

No escopo `net`, `player_kick` coloca a solicitação na fila. O evento dispara quando o callback termina e a conexão volta ao seu lugar. O manipulador de expulsão pode cancelá-la e chamar `player_transfer` para enviar o jogador a outro servidor. Ambos os manipuladores recusam `player_kick`. Só o de transferência recusa `player_transfer`.

`"player_move"` dispara a cada pacote de movimento que muda onde o jogador está ou para onde ele olha, depois que o servidor aceitou o movimento, e antes de `"player_move_block"`, que não dispara se ele for cancelado. `to_yaw` e `to_pitch` são como o servidor os guarda, o yaw de -180 a 180 e o pitch de -90 a 90. Movimentos montado ou dormindo, ou enquanto o servidor espera a resposta de um teleporte, não o disparam.

Desde a API 1.96, `"player_teleport"` informa os sinalizadores originais de `TeleportRelative` em `e.get<u32>("relatives")`. Por exemplo, `TELEPORT_RELATIVE_X` indica que o cliente soma um deslocamento à coordenada X atual. `player_move_by` ativa os nove sinalizadores. Uma pérola do ender ativa `yaw` e `pitch`. Portais do Nether, portais de passagem do End e a fruta do coro também ativam os quatro sinalizadores de velocidade. Entrar no End ativa os mesmos, exceto `yaw`. Sair do End, usar `/tp` até uma entidade e os outros teletransportes de plugins não ativam nenhum. Um `/tp` para outro mundo nunca ativa os sinalizadores de posição, e um com `facing` vira o jogador depois do movimento. Sempre leia e escreva `to` com coordenadas absolutas. Se `to_world` for diferente do mundo solicitado após a execução de todos os manipuladores, o servidor desativa os três sinalizadores de posição no pacote enviado. Todos os manipuladores continuam vendo os sinalizadores originais.

`"tab_complete"` dispara quando um jogador pede as sugestões de um comando. Um handler pode adicionar, remover ou reordenar `suggestions`. Uma que já estava mantém sua dica; uma nova não tem. Depois o servidor envia as primeiras 1000, cada uma substituindo a mesma parte do comando. Um handler que define `tooltips` decide todas, e `from` e `length` mudam qual parte do comando as sugestões substituem.

`"player_chat"` é executado no orçamento do cliente, depois do filtro de texto do servidor e antes de distribuir o chat normal do jogador. Se for cancelada, ninguém recebe a mensagem. Uma máscara do plugin se aplica a todos os destinatários, exceto o remetente, independentemente da configuração do filtro. Se o plugin não definir uma máscara válida, a máscara do vanilla continua respeitando essa configuração. O texto assinado nunca muda. `shown` acrescenta ao lado dele outras palavras, diferentes para cada jogador se você quiser, que o cliente mostra no lugar dele (D3009).

O campo opcional `filter_mask` é um composto com um `type` que pode ser `pass_through`, `fully_filtered` ou `partially_filtered`. Em uma máscara parcial, `mask` é um vetor de inteiros longos cujos bits marcam unidades de código UTF-16, começando pelo bit menos significativo. O servidor ignora máscaras inválidas.

Para esconder uma mensagem de alguns jogadores, defina `excluded_recipients` como uma lista de handles de jogador, por exemplo todos que ignoram o remetente. O remetente também pode estar nela. Um handler que define a lista substitui a anterior, então leia-a primeiro e acrescente a ela. Handles vencidos, repetidos ou que não são de um jogador não fazem nada.

`"command_preprocess"` roda antes do comando de um jogador, na região dele. Também roda na instância global para comandos do console, em que `player` falta. O handler recebe `u64` e os dois casos. Crie o contexto para as chamadas a partir desse token: `RegionCtx { token: token }` quando `player` está presente e `GlobalCtx { token: token }` quando falta. Cancelar pula o comando. Alterar `command` para o console exige a capacidade `console`. Escreva-o sem a `/` que um jogador digita. Um `command` alterado para começar com `/` só roda se o comando de um plugin tiver esse nome, como `//set`. Se não tiver, ele é pulado.

`"player_sign_command"` roda na região do jogador antes de cada ação `run_command` do lado da placa em que ele clicou. `front` é verdadeiro para a frente. A placa precisa permitir recursos de operador. O comando é executado a partir do centro da placa com o nível de permissão de mestre do jogo. Só um plugin com `console` pode alterar `command`. A barra inicial segue as mesmas regras de `"command_preprocess"`. Cancelar interrompe a linha atual e as ações restantes do clique. O mesmo acontece se um handler falhar, esgotar o orçamento ou deixar um comando que o servidor recusa. Um handler posterior não pode desfazer o cancelamento, e tentar retorna `denied`. Os efeitos das linhas anteriores e o corante ou a cera já aplicados permanecem. Gravar no inventário desse jogador durante a chamada retorna `conflict`.

`"block_command"` roda na instância global antes que um bloco de comando, ou um carrinho com um, execute o comando dele. `pos` ou `minecart` diz qual é. Vem uma vez para a linha inteira, não de novo para o que `execute` executa. Cancelar impede que o comando rode, e o bloco fica com 0 sucessos. Alterar `command` exige `console`, como nos do próprio console. Dispara toda vez que um bloco roda, o que pode ser a cada tick, então mantenha o handler curto.

`"player_bed_enter"` dispara quando nada mais impede o jogador de dormir. Cancele para mantê-lo acordado. O jogo não diz o motivo, então envie uma mensagem. `"player_game_mode_change"` dispara antes de um modo de jogo mudar, e `cause` diz o que o muda. Um handler que quer outro modo cancela o evento e define esse modo. Ninguém é consultado sobre um modo que um handler deste evento define com `player_set_game_mode`.

`"player_sign_change"` e `"player_book_edit"` disparam antes de salvar o que um jogador escreveu. Altere `lines`, `pages` ou `title` para salvar outra coisa. O texto que você define não passa pelo filtro de texto do servidor. Esses dois e `"player_bed_enter"` usam o orçamento do cliente, e nada acontece se o seu handler for pulado por causa disso. O mesmo vale para `"player_game_mode_change"` quando `cause` é `client`.

`"player_custom_click"` permite que um texto ou um botão de diálogo chame o seu plugin. Dê a ele um evento de clique `custom` com um ID no namespace do seu plugin. Um cliente pode enviar qualquer ID e conteúdo quando quiser, então verifique o que o jogador pode fazer antes de agir.

As interações com blocos, itens e entidades rodam no orçamento do cliente. Cancelar uma interação com um bloco ou uma entidade pula a ação normal dela. Em um handler de `"player_interact_entity"`, `entity_snapshot` lê a entidade que foi clicada.

A partir da API 1.110, `drop_leads` começa como `true` em cada evento `"player_interact_entity"`. Use `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` para soltar os laços sem que caiam como itens. Cortar vários laços do mesmo nó na cerca continua gastando apenas um ponto de durabilidade da tesoura. Com `true`, valem as regras normais. Ao soltar seu próprio laço no modo criativo, nada cai. A opção não afeta ejetores nem laços que se rompem pela distância. Bater no nó é um ataque, não este evento, então os laços dele caem. O mesmo vale para quem usa um foguete enquanto plana.

`"player_attack_block"` é um clique esquerdo em um bloco, antes que algo aconteça com ele: antes que um bloco musical toque, o minério de redstone acenda ou a primeira rachadura apareça. Ele chega uma vez a cada vez que um jogador começa um bloco, não a cada tick em que cava, e no criativo a cada bloco que quebra. Use-o para uma ferramenta que marca ou inspeciona blocos, ou para impedir que um bloco musical toque. Para impedir que um bloco seja quebrado, cancele `"player_break_check"` ou use uma [caixa](worlds-and-blocks.md#protect-log-and-edit-a-world), porque um cliente modificado pode terminar uma escavação que nunca começou. No criativo, ele também chega com uma espada na mão, que ali não quebra nada. Cancelar encerra a escavação. O jogador recebe de volta o bloco e o que há nele, e ninguém mais vê uma rachadura. O cliente do próprio jogador desenha rachaduras enquanto o botão está pressionado, o que um servidor não pode impedir, e, quando acha que o bloco quebrou, começa de novo, então o evento chega de novo. Um espectador, ou um jogador no modo aventura cuja ferramenta não pode quebrar o bloco, não envia mais do que um `"player_swing"`.

Se você mover o jogador para fora do alcance do bloco no mesmo mundo, o golpe será interrompido. A mudança para outro mundo só acontece depois do clique. Para impedir o golpe, cancele também o evento.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

O cliente pode enviar `"player_use_item"` para qualquer mão, inclusive após uma interação com um bloco ou uma entidade que não teve efeito. Isso não garante que o jogador mirou no ar. Confira `hand`, `item` e `sneaking`. Para uma ação própria, defina `handled` como true. Defina `cooldown_ticks` (0 a 72000), com ou sem `handled`, para iniciar uma recarga no grupo normal da pilha. Ela começa com o uso e substitui a recarga do próprio item. Cancelar tem prioridade e não inicia a recarga. Não há evento com a mão vazia, em modo espectador ou com uma pilha já em recarga. As [habilidades de itens](inventories.md#item-abilities) do SDK fazem essas verificações.

A partir da versão 1.57, um manipulador com `world_write` pode usar `after_use` para gastar uma carga ao assumir o uso do item. Mantenha o ID do item e `use_cooldown` e não aumente a quantidade. Um composto vazio esvazia a mão. Uma sequência de bytes vazia retira a proposta. `handled` deve ser true quando esse mesmo manipulador retornar. `Observe` vê a proposta antes que o servidor confira a mão. Se o uso for cancelado ou o conteúdo da mão mudar, a alteração e a recarga serão descartadas. A carga também é gasta se o manipulador teleportar o jogador.
Só com `handled`, o item continua na mão do jogador. Para gastá-lo e dar uma recompensa na mesma operação, veja [Transações de itens](inventories.md#spending-items-and-giving-rewards).

`"player_client_tick_end"` é disparado na região do jogador quando o servidor processa um pacote `client_tick_end`, antes de zerar os indicadores de movimento do jogador. O cliente pode enviar vários desses pacotes em um tick do servidor ou nenhum. Se o orçamento do cliente acabar, o handler pode deixar de receber uma notificação. Para saber quando termina a fase do mundo no servidor, use `"tick_end"`.

`"player_swing"` observa a solicitação de um cliente para balançar o braço antes de o servidor processá-la. Informa a mão principal, seu item quando houver e se o jogador está agachado segundo o servidor. Desde a API 1.113 você pode cancelá-lo, e os outros jogadores não veem o movimento. A força do ataque é reiniciada mesmo assim. Se um orçamento pular o seu manipulador, o movimento aparece. A estocada de uma lança e o movimento ao usar um item ou bloco não disparam este evento. `"player_slot_change"` pode rejeitar outro espaço da barra rápida: o servidor reenvia o anterior sem interromper o uso do item. Os espaços vão de 0 a 8.

`"virtual_interact"` avisa o plugin que criou uma [entidade que existe só em pacotes](virtual-objects.md) de que um jogador a atacou ou usou. `object` é o handle do objeto virtual. `hand`, `hit` (em relação à entidade) e `secondary` (agachado) faltam em um ataque, e os três são o que o cliente afirma, então confira tudo o que importa.

`"player_respawn"` dispara antes que o servidor envie o pacote de renascimento, inclusive após os créditos do End. Um handler pode mudar `world` e `at` para esse renascimento sem mudar o ponto salvo. `"player_change_world"` dispara após o jogador entrar em outro mundo, inclusive ao renascer.

`"player_bed"` dispara quando um jogador sai de uma cama e antes que ele se deite em uma, também em uma cama que não serve. Nesse caso, `result` diz por quê. Defina `allows` como true para deixar que ele se deite mesmo assim, ou como false para que continue de pé. Uma cama explode no Nether, a menos que um manipulador defina `explodes` como false. `message` é o que o jogador fica sabendo. Cancelar o mantém de pé, sem mensagem e sem explosão.

`"player_death"` dispara quando um jogador está prestes a morrer, antes que alguém seja avisado e antes que algo caia, na região onde ele está. `source` é o tipo de dano. `attacker` é o jogador conectado que causou o dano fatal, e `killer`, aquele a quem o servidor credita a morte, que pode ser outro: um jogador empurrado para a lava tem um `killer` e nenhum `attacker`. `weapon` é uma cópia da arma de `killer` naquele momento. `direct` diz se quem causou o dano também foi quem o aplicou, então é falso para uma flecha. Os cinco podem faltar.

Cancelá-lo mantém o jogador vivo com `revive` de vida, ou com a vida toda se faltar, e nada mais da morte acontece. Caso contrário, `message` é o que é dito a todos e o que a tela de morte mostra, a menos que `screen_message` seja definido. `keep_inventory` e `keep_level` começam como a regra `keepInventory` os define, e não alteram `drops` nem `xp`. Então, para que um jogador mantenha tudo, ligue os dois, esvazie `drops` e defina `xp` como 0. Para que ele mantenha alguns itens, passe-os de `drops` para `keep_items`. Os outros ouvem `sound`, e nada se você cancelar o evento ou retirar o campo. O que ele tinha no cursor ou em uma grade de criação não está em `drops`: cai quando ele renasce ou sai, e `"item_spill"` pergunta por cada pilha, assim como por uma pilha que você acrescentou a `drops`. Quando um handler roda, o inventário do jogador já não tem o que cai, e o que você puser nele some quando ele renasce. Um plugin feito a partir de um plugin Java ainda encontra tudo lá. Só um plugin com `api_version` 1.193 ou mais recente, ou um feito a partir de um plugin Java, pode cancelá-lo. Os outros recebem `denied`.

O evento dispara depois que os itens com Maldição do Desaparecimento somem e antes que qualquer coisa caia. `drops` são as pilhas do inventário e do equipamento que vão cair, na ordem dos slots, e `xp` é a experiência que vai ser solta; com `keepInventory` ligado (ou para um espectador), `drops` fica vazio e `xp` é 0. Substituir `drops` muda o que cai no chão: uma lista vazia não derruba nada, o que um plugin de túmulos pode usar depois de guardar os itens. Itens de outras tabelas de saque não estão em `drops`. A morte não pode ser cancelada. O servidor pode enviar a própria mensagem de morte antes ou depois deste evento, então não conte com a ordem.

### Blocos, itens e inventários {#blocks-items-and-inventories}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"player_break_check"` | sim | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | sim | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | não | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | sim | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | sim | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | não | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | sim | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | sim | `player`, `entity`, `item`* |
| `"orb_pickup"` | sim | `player`, `entity` |
| `"block_break_check"` | sim | `player`, `record` |
| `"block_break_committed"` | não | `player`, `record` |
| `"item_pickup_committed"` | não | `player`, `record` |
| `"world_restore_result"` | não | `request`, `world`, `record` |
| `"item_consumed"` | sim | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | sim | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | não | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | não | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | sim | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | não | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | sim | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | não | `player`, `info`, `reason` |
| `"container_close"` | não | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | sim | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | não | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | sim | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | sim | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | sim | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | sim | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | sim | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | sim | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | sim | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | sim | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | sim | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | sim | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | não | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | sim | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | sim | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | não | `player`, `changes` |
| `"menu_drag"` | sim | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | sim | `player`, `slot`, `item`*? |
| `"inventory_close"` | não | `player` |
| `"swap_hands"` | sim | `player`, `main`*?, `off`*? |
| `"item_break"` | não | `player`, `item`, `slot` |
| `"menu_result"` | não | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | sim | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | sim | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | sim | `player`, `info`, `index` |
| `"trade_result"` | não | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | não | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | sim | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | sim | `player`, `info`, `recipe`* |
| `"recipe_place"` | sim | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | não | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | sim | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) Um cubo de enxofre aceitou um bloco da mão de um jogador. Cancele para manter as duas pilhas no lugar. Alterar o item proposto requer `world_write` e mantém intacta a pilha do jogador. Se o cubo estiver vazio, `old` não aparece. `item` representa um bloco. Se não mudar, o jogador gasta um como de costume, exceto no modo criativo. O substituto deve estar sem vínculo, caber no espaço de equipamento, pertencer a `#minecraft:sulfur_cube_swallowable` e ter tipo diferente de `old`. Se a verificação ou um manipulador com permissão para cancelar falhar, as duas pilhas ficam no lugar. O inventário do jogador fica reservado durante a chamada. A coleta no chão e os ejetores são tratados separadamente.

`"sulfur_launch"` (1.133) Um gêiser de enxofre potente impulsionou uma entidade para cima. Cada impulso aplicado é informado, inclusive em jogadores. O filtro seleciona a entidade lançada. `pos` indica o bloco e `source` a saída acima da água. `velocity` é a velocidade adicionada e `motion` é a resultante, em blocos por tick. Uma mudança apenas na distância de queda não gera aviso. A chamada é pulada se os plugins não tiverem mais tempo nesse tick.

`"jukebox_playlist_advance"` (1.73) Uma jukebox está prestes a trocar um disco com o recipiente acima dela. Cancelar mantém as duas pilhas no lugar. O cursor fica no espaço escolhido. Se o disco anterior ia tocar de novo, ele toca. Uma jukebox vazia pode tentar novamente no próximo tick. O inventário é uma cópia somente para leitura neste manipulador. Uma falha em um manipulador com permissão para cancelar a troca também a impede. Observadores não podem cancelar. O que um manipulador muda no recipiente ou na jukebox acontece depois da troca, então cancele primeiro se quiser mover os discos você mesmo e passe um `expect` para `Edit.set_slot`. Se não der para decidir, cancele em vez de falhar: um plugin que falha repetidamente é desativado, e as trocas continuam sem ele. Uma jukebox vazia pergunta até 20 vezes por segundo. Em um baú duplo, `inventory` e `slot` abrangem só a metade acima da jukebox. Discos com dados demais para um evento (mais de 1 MiB) ficam no lugar enquanto houver um manipulador que possa cancelar, e ele não é chamado.

`"player_break_check"`, `"block_break"` e `"player_mined"` incluem `input_flags` quando o cliente já informou seus controles de movimento. São os últimos que ele informou, lidos no tick em que o bloco quebra (incluindo quebras secundárias): frente 1, trás 2, esquerda 4, direita 8, pular 16, agachar 32, correr 64. Bits superiores não definidos são zerados.

`"item_damage"` dispara logo antes de um item do jogador perder durabilidade. `"mob_item_damage"` faz o mesmo para uma criatura. `asked` indica o custo original e `amount` o que resta após os encantamentos. O evento não dispara no modo criativo, para um item inquebrável ou quando o custo cai a zero. Cancele ou defina `amount` como zero para poupar o item. A ação continua. Com Multidisparo, cada projétil tem seu próprio custo. Um tridente arremessado mantém pelo menos um ponto mesmo quando um plugin aumenta o custo.

Ejetores e a cópia da arma que o projétil carrega não disparam esses eventos. Durante uma chamada ao vivo de um plugin, nenhum dos dois eventos de desgaste nem `item_mend` dispara. Mesmo com `whole_world`, o plugin não pode carregar um chunk ausente durante esses três eventos.

`slot` segue a numeração de `inventory_get` (0–40) e vale -1 para o item no cursor e qualquer outro fora do inventário. `equipment` identifica o espaço de equipamento. Durante `item_damage` e `item_mend`, `inventory_set` por enquanto retorna `STATUS_CONFLICT` para o inventário do jogador. Use os campos do evento. A chamada só funciona enquanto um plugin com `follows = "paper"` está em execução. Nesse caso, a pilha já está lá antes de o item se desgastar ou ser reparado, e uma colocada no slot desse item fica como você a deu. Mesmo assim, a chamada retorna `STATUS_CONFLICT` enquanto o jogador termina de comer ou beber. Este exemplo protege o último ponto de uma pilha quando `heirloom:keep` tem o valor inteiro 1 em `minecraft:custom_data`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` dispara a cada reparo pago com experiência. O campo `orb` é omitido na mineração. Ao cancelar, o jogador recebe os `points` restantes. Defina `target` como outro espaço do inventário para reparar outro item danificado. Se o espaço estiver vazio ou o item intacto, o jogador recebe todos os pontos. O servidor limita `amount` ao dano no item de destino. Para mudar o custo normal, defina `left` entre zero e `points`. A experiência que sobrar pode reparar outro item. A sequência termina quando uma alteração torna o reparo gratuito ou no 64º evento.

`send_to` muda o destino, mas `Mend.amount()` continua indicando o reparo do item original até você definir uma quantidade. Por padrão, o servidor aplica todo o valor de `worth` ao novo item, até o limite do dano. Definir `amount` permite reparar mais do que a experiência cobre. O custo é arredondado para baixo, e um reparo que custa menos de um ponto sai de graça.

Durante `item_mend`, `Mend.proposal(ctx)` chama `event_mend_plan` e lê o alvo `target`, a quantidade limitada pelo dano `amount`, o gasto `spent`, o restante `left` e o estado de cancelamento `cancelled` após as edições feitas até o momento. Se `points` vale 7 e `worth` vale 21, reparar 11 custa 3 e sobram 4. Com um alvo válido, o restante definido explicitamente tem prioridade. Se houver cancelamento ou o alvo for inválido, todos os pontos são mantidos. Outro manipulador ainda pode alterar a proposta.

Para uma ação `mending` concluída, `MendSettlement.read(e)` lê `mend_slot`, `xp_spent`, `xp_left` e `xp_source` de `player_action`. O espaço indica o índice no inventário no momento do reparo ou -1 fora do inventário. A origem é `orb` ou `mining`. O restante é registrado antes do próximo reparo ou de `player_experience_gain`. Só há aviso quando a durabilidade aumenta. Em hosts antigos ou em outras ações, o retorno é `none`.

Este plugin devolve metade do custo, arredondada para baixo, quando `tinker:discount` tem o valor inteiro 1 na pilha.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

Se houver um ouvinte para um desses três eventos, o evento completo, incluindo a pilha e os demais campos, deve caber em 1 MiB (1.048.576 bytes). O decodificador de NBT tem um limite de memória de 2 MiB. Se o servidor não puder codificar o evento ou lê-lo de volta, o ouvinte não recebe nada e a alteração é considerada cancelada. A ação continua, o item permanece como estava e o jogador recebe a experiência restante. Sem um ouvinte para esse evento, o jogo aplica o custo normal.

`"player_item_wear"` diz a um plugin quais itens de um jogador perderam durabilidade em um tick. Dispara no próximo tick de jogo do jogador, depois dos encantamentos e dos reparos no mesmo tick, como Remendo, e omite um espaço sem perda líquida. `changes` é uma lista com um composto por espaço: `slot` (0 a 45 no menu do próprio jogador, ou 46 para o cursor), `item` (a pilha antes da primeira mudança do tick nela), `max` e `left` (durabilidade restante, 0 quando quebrou). Este plugin avisa quando uma ferramenta está quase no fim:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` ocorre após `"inventory_click"` quando o jogador pode retirar um resultado da grade do inventário ou da bancada de trabalho. A prévia e os cliques que não retiram nada não disparam o evento. Shift+clique ou Ctrl+Q oferece cada lote em ordem. `recipe` contém o ID da receita. Editar `result` muda o que o jogador recebe sem mudar os ingredientes nem as sobras. Os descartes explícitos passam depois por `"item_drop"`. Cancelar um lote ou descarte, substituir o menu ou escrever no inventário do jogador descarta o clique inteiro. As alterações do próprio manipulador são mantidas. Com Shift e clique, se a pilha exibida não couber mais, o servidor verifica se ainda há espaço para o último resultado aprovado. Cada lote exige nova aprovação.

Use `"player_crafted"` para contar fabricações concluídas. Cada lote é informado em ordem após a confirmação do clique inteiro, incluindo as verificações de descarte. Se o segundo lote for cancelado, nenhum dos dois será informado. Os campos são somente leitura. `batch` começa em 1 e `batches` é o total do clique. `result` inclui as alterações de `"craft_item"` e precede o processamento de mapas e as alterações nos itens descartados. Não há garantia de que o item tenha chegado ao inventário.

`"player_trade"` e `"player_station_take"` ocorrem após `"inventory_click"`, antes de um jogador fazer uma troca com um aldeão ou vendedor ambulante, ou retirar o resultado de um cortador de pedras, tear ou bancada de cartografia. São disparados uma vez por retirada, antes que ela gaste algo. Se Shift+clique, Ctrl+Q ou um clique duplo fizerem várias, `batch` as conta a partir de 1. Um inventário cheio, um cursor que não comporta o resultado ou uma oferta esgotada não disparam nada. Nenhum campo pode ser alterado. Cancelar interrompe o clique ali: o que já foi retirado permanece, e o menu é reenviado ao jogador. O mesmo acontece se um manipulador mudar as ofertas do comerciante, o que está selecionado no menu do bloco ou o inventário, o cursor, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador, e o que o manipulador fez permanece. Matar o jogador ou remover o comerciante ou o bloco só acontece depois do clique inteiro, então um manipulador que faça isso também deve cancelar. Um resultado descartado passa depois por `"item_drop"`. Os dois usam o orçamento do cliente, e a retirada é recusada se o seu manipulador for pulado por causa disso. Menus de `inventory_open_virtual` não disparam nenhum dos dois.

`"item_pickup"` é disparado quando o jogador pode recolher pelo menos um item. `item` representa a pilha inteira. Desde a 1.193, um manipulador pode pôr ali outra pilha, que é recolhida no lugar. O cancelamento deixa a pilha no chão para outra tentativa. O inventário é editado antes da transferência, então uma tentativa permitida pode mover menos itens ou nenhum. Se o manipulador pedir a remoção da entidade, também deve cancelar a coleta.

A partir da API 1.108, `remaining` estima quantos itens ficariam no chão antes da execução do primeiro manipulador. Alterações no inventário podem mudar o resultado. Consulte `"item_pickup_committed"` para saber quantos itens entraram no inventário. Defina `show_pickup` como `false` para ocultar a animação de coleta de todos que acompanham o item, inclusive de quem o recolhe. Cada tentativa começa com `true`. Normalmente a animação só é enviada quando a pilha inteira é recolhida. A entidade recolhida é removida mesmo quando a animação fica oculta. Ocultá-la também silencia a coleta, pois os clientes tocam o som junto com a animação.

A API 1.4 inclui três eventos para plugins que precisam de um registro de ações: `"block_break_check"`, `"block_break_committed"` e `"item_pickup_committed"`. Eles exigem `events` e `action_audit`. Os registros podem revelar o conteúdo de contêineres e dados privados do inventário, então um operador que não confia esses dados a um plugin deve negar `action_audit` a ele.

`"block_break_check"` é disparado depois da aprovação em `"player_break_check"` e antes da simulação, tanto para mineração direta quanto para pedidos de plugins. Um veto ou uma falha impede a remoção do bloco. O veto é definitivo. Se o plugin de proteção for desativado por falhas, a mineração fica bloqueada até que você corrija ou remova o plugin e reinicie o servidor. Confira se ele foi carregado ao iniciar. Sem um manipulador, não há proteção.

Os três eventos incluem `player` e um composto NBT `record` imutável. É possível ler metadados da chamada, `event_flags`, `event_cancelled`, nome e UUID do jogador, configuração e dados próprios e escrever no log. Verificações podem cancelar. Em um evento confirmado, `event_cancel` retorna `denied`. Só os eventos confirmados podem gravar dados do plugin com `persistence`. As demais chamadas retornam `STATUS_WRONG_PHASE`.

- Cada registro contém `schema` (Int 1), `op` (Long da sessão), `actor` (UUID em texto), `name`, `world` (ID da dimensão), `tick` e `time` (milissegundos Unix). Só as ações confirmadas têm `sequence`, contador da sessão compartilhado pelas quebras e coletas. Notificações ignoradas ou grandes demais podem deixar lacunas. O contador não garante um histórico completo.
- As quebras compartilham `op`, `origin` e `secondary` com a verificação normal. Incluem `pos` (três inteiros), `before` (estado) e, se houver, `before_entity`. A verificação precede a geração do saque. `"block_break_committed"` descreve a remoção com `after` e, se houver, `after_entity`. Em `spills`, cada `slot` do contêiner se associa ao `uuid` e à pilha `stack` do item gerado. `complete` cobre apenas o conteúdo rastreado na geração. Exclui o item do próprio bloco, vizinhos e fusões posteriores.
- `"item_pickup_committed"` só é disparado se o inventário ganhar itens. Inclui `uuid`, pilha oferecida `stack`, quantidade recebida `gained`, quantidade restante no chão `remaining` e posições alteradas `slots`. Cada entrada inclui `slot` do menu do jogador, `before` opcional e `after`. No modo criativo, um item pode desaparecer sem entrar no inventário.

A API 1.5 adiciona `"world_restore_result"`, o resultado de uma chamada a `world_restore`. Ele é disparado só na instância global do plugin que fez a chamada, com o número `request` da chamada, o handle `world` e um composto NBT `record`. Assinar exige `action_audit`. [Restaurar mudanças](worlds-and-blocks.md#restoring-changes) descreve o plano e o registro.

Use `player_teleport_request` para saber como terminou a viagem. Procure o número em `request` de `"player_teleport_result"`. Um erro ou comando que falhe descarta a viagem. O servidor processa até 16 solicitações por tick após as transferências comuns. Pede os chunks ausentes à fila de terreno e tenta de novo até 100 vezes. Em um redirecionamento, os chunks precisam estar prontos na hora. O resultado chega em uma chamada global posterior. Recarregar ou desativar o plugin encerra a entrega à instância antiga. `moved` confirma que o servidor definiu a posição, mesmo no mesmo lugar. Não espera o cliente. Com mais de 16 solicitações em espera, cada uma é tentada menos de uma vez por tick. Uma tentativa que encontra a fila de terreno cheia não conta, até 1.200 delas. Uma solicitação pode esperar segundos, então pode tirar o jogador do lugar onde um teletransporte mais recente o deixou. Um jogador pode ter 8 solicitações em espera e o servidor 256, somando todos os plugins. `unavailable` também vale para um jogador morto ou renascendo. Se o servidor parar, as que esperam terminam sem resultado. Versões futuras podem acrescentar motivos, então trate um desconhecido como não movido.

O servidor envia `"player_profile_result"` em uma chamada global posterior apenas à instância do plugin que fez a [consulta de perfil](players.md#account-profiles), mesmo quando o resultado vem do cache. Associe `request` ao valor `i64` positivo retornado pela chamada. Desativar ou recarregar o plugin encerra a entrega para essa instância.

Use `"player_break_check"` para proteger um bloco antes da remoção, inclusive quando um plugin solicita a quebra. O primeiro golpe já pode ter ativado um efeito do bloco. Um manipulador pode consultar, registrar ou cancelar. Os manipuladores seguintes não podem desfazer um veto.

Um observador só precisa de `events`. Um manipulador com poder de veto também precisa de `protect_mining`. Se o manipulador falhar, o servidor rejeita a quebra. Se o plugin for desativado após falhas repetidas, a mineração fica bloqueada até que você corrija ou remova o plugin e reinicie o servidor.

Desde a API 1.47, um plugin que não protege nada pode deixar a mineração continuar sem o manipulador dele quando for desativado, com `required: false`:

```calx
@on("player_break_check", required: false)
```

Enquanto o plugin está em execução, uma chamada que falha ainda nega aquela quebra. O padrão é `true`, e um plugin que protege blocos deve mantê-lo. Se um plugin tiver dois manipuladores com a mesma prioridade, ambos precisam de `required: false`. Em um servidor anterior à API 1.47, a mineração continua parada sem o manipulador. Sem os atributos do SDK, chame `event_set_required` durante o carregamento.

Use o UUID do jogador e uma regra local na verificação. É possível ler os dados ou a configuração do plugin. Não é possível chamar `permission_check`, funções de inventário ou outros serviços aqui.

Para solicitar outro bloco, declare `events` e `mine_as_player` no manifesto da API 1.2. Inscreva-se em `"player_mined"` na região e em `"player_break_result"` na instância global.

A partir da API 1.4, ative `instant_xp` em cada chamada de `player_mined` para receber diretamente a `xp` da fila. Remendo usa o valor de cada orbe primeiro. Os outros orbes permanecem no mundo. Sem uma decisão, com outra ferramenta ou com a fila indisponível, os orbes caem normalmente. Reparar a mesma ferramenta na mão mantém o prazo original da solicitação.

Aguarde uma mineração bem-sucedida no modo sobrevivência com `secondary = false`. Chame `try_break_as_player(player, world, pos, expected, origin)` na região com o estado exato do bloco de destino e o número da operação original. Só a última mineração direta autoriza solicitações por até 200 ticks. O plugin escolhe os alvos e o ritmo. Em um tick posterior, o servidor verifica novamente o jogador, o mundo, a região, o alcance, o bloco e a ferramenta.

O alcance normal continua valendo ao se mover. Para terminar um grupo fora desse alcance, peça `mine_as_player` e `mine_from_origin` junto com `events` no manifesto da API 1.6. O servidor então também aceita alvos a até 16 blocos do bloco original, medidos entre os centros em três dimensões. O operador pode mudar a distância para um plugin com `mining-origin-radius` (de 1 a 64) em `[plugins.<id>]` no arquivo `plugins/capabilities.toml`, por exemplo `mining-origin-radius = 32`. Essa opção não concede capacidades. Qualquer outro valor é registrado no log, e 16 é usado. Quebras adicionais não movem o centro nem estendem os 200 ticks. O teletransporte interrompe a série. As verificações de carregamento, região, ferramenta e proteção continuam valendo.

Na API 1.6, `player_break_result` com `reason = "denied"` e `check_failed = true` indica que um manipulador obrigatório de `player_break_check` ou `block_break_check` falhou ou não pôde ser executado. Um veto por si só deixa o campo ausente. Ignorar um observador não o ativa. O campo não identifica um orçamento específico.

Envie a solicitação no evento direto, em um comando de região ou em uma tarefa agendada para esse jogador. Você pode receber `STATUS_CONFLICT` imediatamente se a ferramenta quebrar, a origem expirar ou o bloco mudar. Se o bloco mudar depois que a solicitação entrar na fila, o resultado será `stale`. O servidor mantém até 256 solicitações na fila e processa até 16 por tick.

Guarde o número de solicitação retornado. Só o plugin solicitante recebe o resultado. Conte a mineração apenas quando `reason` for `mined`. Cada quebra solicitada tem seu próprio `op` e o mesmo `origin`. Ao iniciar uma série, ignore os eventos com `secondary = true`. Descarte os identificadores pendentes ao recarregar ou desativar o plugin. Se o orçamento de execução se esgotar, você pode perder um resultado. A falta de resposta não garante que o bloco continue no lugar.

**Observações de mineração (API 1.9).** Solicite `mining_observer` no manifesto. Com `require-trusted-plugins=true`, o operador precisa conceder a permissão explicitamente até para plugins confiáveis; sem esse modo, ela é concedida a menos que esteja em `deny`. Ela só permite leitura. O servidor guarda um histórico só enquanto um plugin em execução tiver a permissão e o esquece quando nenhum tiver. Na região do jogador, chame `player_mining_views(player, after)` primeiro com zero e depois com `next` para a mesma sessão e o mesmo mundo. Cada página NBT inclui até 32 dos últimos 128 registros. Pare se estiver vazia. Descarte conclusões anteriores após lacunas, invalidações ou mudanças de sessão ou mundo.

Cada registro representa uma ação de mineração ou uma atualização próxima na fila, a no máximo 6 blocos em cada eixo da última escavação do jogador e até 3 ticks depois dela. Um pacote que um plugin traduziu, interceptou ou cobriu com blocos falsos não é lido e gera um registro `invalidated`. Um pacote não comprova entrega, visão nem intenção. Dados desconhecidos continuam desconhecidos. Uma isca pode cobrir minério real. Só as iscas esparsas têm um identificador de grupo local. Ignore o modo completo, grupos ambíguos e correções sem causa conhecida. Consulte `mining_visibility_settings()` e `mining_visibility_stats()` globalmente ou em uma região. As amostras são atualizadas a cada 20 ticks. Não há estatísticas durante gravação ou reprodução. Com o anti-xray ligado, `player_mining_views` e as duas chamadas do perfil também retornam `not_found` nesses casos, porque o que foi mostrado a um jogador depende de tempos que a gravação não guarda. Alterações nas configurações exigem reinício.

Os campos de um registro são `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`, e cada um só aparece quando o servidor o conhece. `prior` e `current` descrevem uma imagem como `real`, `concealed`, `fake` ou `unknown`. `cause` é um de `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. Quando uma isca é removida, `prior` traz o `state` dela, o `group` do veio, `underlay = "ground_only"` quando não havia nada valioso embaixo, e o `tick` em que o chunk entrou na fila. `kit.read_mining_views` decodifica uma página. `type` é um de `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Os registros também trazem `seq`, `gamemode`, `secondary`, `origin` e `restored`, que vale 1 quando o que estava oculto passa a ser mostrado como é. Uma imagem também tem `packet`, `tick` e `source`, que é `single`, `section`, `chunk` ou `chunk_repair`, e `chunk_packet` quando o pacote do chunk foi anotado. Uma falsa tem `mode`, `veins` ou `full`, e `underlay`, que é `mixed_or_unknown` quando não é `ground_only`. Após uma invalidação, o `kind` dela e o `cause` do registro são `invalidated`.

**Perfil estrito de raios (API 1.9).** A capacidade separada `visibility_control`, concedida do mesmo modo, permite usar `player_visibility_profile(player)` e `player_set_visibility_profile(player, revision, profile, ticks)` na região do jogador. Use a revisão recém-lida. Quando `strict_supported` está ativo, `strict_rays` desativa a previsão por 1 a 1200 ticks. Consulte após o próximo cálculo. O titular pode remover o perfil com `ordinary` e zero ticks. O perfil também termina quando o jogador muda de mundo ou vira espectador, quando o plugin é desativado ou perde a capacidade e quando os plugins são recarregados. A codificação compartilhada de iscas permanece fixa. Com mudanças sobrepostas ou dados incompletos, `cause` é desconhecida. Não deduza o autor pelo horário.

**Lotes ordenados (API 1.6).** Declare `events` e `mine_as_player`. Inscreva-se em `player_mined` na região. Os lotes não enviam `player_break_result`. Após uma mineração direta, use `queue_breaks(ctx, player, world, origin, targets, reserve)` de `calcite.kit` ou chame `break_blocks_as_player` diretamente. Guarde o identificador retornado.

Envie de 1 a 1024 entradas `BreakTarget` distintas com posição `pos` e estado exato em tempo de execução `expected`. Defina `parent` como zero para um alvo independente ou use o índice, a partir de um, de um vizinho anterior que compartilhe uma face, aresta ou vértice. Se o vizinho falhar, o filho recebe `blocked`. Use `reserve` para conservar uma durabilidade mínima da ferramenta. Zero permite o desgaste normal. Uma quebra recusada para preservar esse mínimo recebe `tool_reserve`.

A fila de lotes do servidor comporta 4096 alvos no total. Uma lista inválida é rejeitada por inteiro. Uma lista válida pode levar vários ticks e ter sucesso parcial. O prazo original de 200 ticks, o carregamento dos chunks, a região, o alcance, a ferramenta e a proteção continuam sendo verificados para cada alvo.

Os plugins compartilham a fila. Cada jogador pode ter até 2048 alvos na fila por vez. O servidor alterna entre jogadores a cada bloco e mantém a ordem dos lotes de cada um. Enviar vários lotes não concede turnos extras. Se a fila estiver cheia, aguarde antes de enviar uma lista menor. Uma solicitação recusada retorna `budget_exceeded` sem ticket. A espera não prolonga o prazo original. Os lotes de um jogador também aguardam enquanto ele escava outro bloco, e terminam se ele quebrar um diretamente. Solicitações individuais não aguardam.

O servidor processa até 32 pedidos de quebra por tick entre todos os jogadores, incluindo até 16 pedidos individuais. Divida trabalhos maiores em vários lotes. Os índices dos pais só valem no mesmo lote. Espere o resultado `mined` antes de continuar um ramo em outro lote. Enviar mais pedidos não reinicia o prazo de 200 ticks. O plugin escolhe quais blocos vizinhos incluir.

A partir do próximo tick, chame `poll_breaks(ctx, ticket, offset)` em uma região ou no escopo global, ou leia `break_batch_result` diretamente. Comece com `offset` em zero. Cada página contém até 64 entradas já resolvidas em `results`, na ordem de envio. Só `mined` indica sucesso, mas avance `results.len()` posições, incluindo as falhas. Se a página estiver vazia, mantenha a posição e aguarde o próximo tick. Pare quando `complete()` for verdadeiro, ou seja, quando a página terminar em `count`, o número total de alvos enviados. Os identificadores pertencem à instância do plugin e expiram 200 ticks após a conclusão. Depois de uma recarga ou expiração, a consulta pode retornar `not_found`. Nunca repita uma quebra só porque o resultado está faltando.

`"inventory_click"` usa o orçamento do cliente. Cancelá-lo deixa tudo onde estava. O cliente já moveu os itens, então o servidor devolve cada espaço que o cliente diz ter mudado e o item do cursor, ou o menu inteiro quando o ID de estado do clique é antigo. Seu inventário é uma cópia somente para leitura, na ordem dos espaços do menu, válida apenas durante o manipulador. `slot` é -999 em um clique fora da janela, e `carried` é a pilha no cursor, ausente quando não há nenhuma.

`"recipe_book_place"` é executado antes de o livro de receitas mover os itens de um jogador para a grade de fabricação ou a fornalha aberta, algo que `"inventory_click"` não percebe. Cancelá-lo não move nada. Ele chega mesmo quando o jogador tem itens de menos, pois então o livro só mostra o que falta. `all` é true em um shift-clique, que pede tantos quanto couberem. `inventory` tem os espaços do menu aberto, como em `"inventory_click"`. Um plugin que mantém os itens de um jogador no lugar precisa dos dois eventos. Também é executado antes de o `crafting_transfer` de um plugin mover algo, com a receita que os itens formariam.

`"player_attack_entity"` dispara antes do golpe de um jogador com a própria mão em qualquer entidade ao alcance, incluindo jogadores, molduras, suportes de armadura e veículos. Não dispara para projéteis.

`"player_block_contact"` Um jogador toca um dos blocos nativos listados no guia de eventos, como fogo ou uma teia. Versões posteriores podem adicionar outros. Cancelar ignora apenas a reação desse bloco a esse contato. O mesmo bloco pode perguntar de novo no próximo tick. Vale para fogo, fogueiras acesas, cactos, caldeirões com conteúdo, teias, neve fofa, blocos de mel, colunas de bolhas, arbustos de bagas doces e rosas do Wither. A lista inclui apenas blocos nativos, não os dos plugins, e versões posteriores podem ampliá-la. Se um orçamento pular seu handler, o bloco age mesmo assim. O que um handler faz com o jogador, como um teleporte, acontece depois que todos os blocos do passo agiram. O servidor pergunta na ordem do movimento antes de combinar os efeitos. O contato com fluidos, as regras de queda das tags e a entrada no bloco para progressos continuam valendo. O cliente pode prever o movimento localmente.
`"player_spin_contact"` Antes que um jogador em rotação atinja outro jogador, uma criatura ou um suporte de armaduras. Cancele para pular esse alvo. A rotação pode atingir o próximo no mesmo tick. Um golpe permitido encerra a rotação e inverte o movimento como de costume. O cliente ainda pode prever um rebote. Enquanto um alvo pulado continuar ao alcance, o evento dispara de novo para ele a cada tick. Se um orçamento pular seu handler, o alvo é pulado. As rotações iniciadas com `player_spin_attack` também o disparam. O golpe da própria rotação não dispara `"player_attack_entity"`, então um plugin que protege entidades precisa dos dois eventos.

`"player_boxes_changed"` dispara quando um jogador entra ou sai, de qualquer forma, de uma caixa que este plugin etiquetou em `set_guards`, no máximo uma vez por tick e depois do movimento. `BoxesChanged.of(e)` em `calcite.world_tools` lê as etiquetas. Caixas com a mesma etiqueta são um só lugar. Não pode ser cancelado: para isso, recuse `ACT_ENTER` ou `ACT_LEAVE` na caixa.

`"player_experience_gain"` é disparado quando um jogador pega um orbe (`reason` é `orb`) ou recebe a experiência de uma colheita com `instant_xp` (`mining`), depois que Remendo pega a parte dele. Mude `amount` para um número inteiro de no mínimo 0, como o dobro para um bônus de experiência. Se cancelado, o jogador não ganha nada, mas o orbe é consumido mesmo assim. O que os tratadores pedem é aplicado depois da etapa atual. Experiência de comandos, progressos e plugins não o dispara, então um tratador pode dar experiência sem ser chamado de novo.

`"player_level_change"` é disparado quando o nível de um jogador muda por qualquer causa, na próxima barreira de plugins. Várias mudanças nesse intervalo chegam como uma só, de `old_level` a `new_level`, então níveis podem ser pulados. Morrer e perder os níveis o dispara ao renascer. Entrar no servidor não.

`"anvil_prepare"` é disparado quando uma das pilhas de uma bigorna ou o nome digitado nela muda, desde que haja algo no primeiro espaço. Ao digitar um nome, é disparado uma vez por tecla. `result` é o que o jogo base produz, e falta quando não produz nada. `cost` são os níveis, `materials` quantos itens da segunda pilha são usados e `limit` o custo a partir do qual é caro demais. Um manipulador pode mudar os quatro, e pode definir um `result` onde o jogo base não tem nenhum. O que o último manipulador deixa é o que o menu mostra, o que se ganha ao pegar o resultado e quanto custa, seja como for que o jogador o pegue. Com um `cost` de 0, é de graça. A primeira pilha é sempre usada inteira. Onde o jogo base não produz nada, `materials` começa como a segunda pilha inteira. Se for cancelado, não há nada para pegar.

Quando o jogo base limita o nível de um encantamento, `uncapped` e `uncapped_cost` indicam o item sem esse limite e quanto ele custaria. `uncapped_cost` pode passar de 32767. O método `lift_caps` de `AnvilWork` em `calcite.enchanting` escolhe esse item e limita `cost` a 32767. Este exemplo dobra o preço e fixa em 60 níveis o valor máximo que se pode pagar.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

A partir de 40 níveis, o cliente escreve "Muito caro!" no lugar do custo, seja qual for o `limit`, exceto no criativo. Plugins não podem mudar esse texto. Um jogador com níveis suficientes ainda pode pegar o resultado, então um que custe 40 ou mais ganha uma linha cinza com o custo no fim da sua descrição, só enquanto está no menu. Se esse texto não servir, mantenha o custo abaixo de 40.

`"grindstone_prepare"` é disparado quando uma das pilhas de um rebolo muda, desde que haja alguma. `xp_min` e `xp_max` são a menor e a maior experiência que ele solta, e a quantidade é sorteada entre as duas quando o resultado é pego. Defina as duas com o mesmo número para uma quantidade exata, ou com 0 para nenhuma. As duas pilhas são sempre usadas inteiras. `GrindstoneWork`, de `calcite.enchanting`, lê este evento. Os dois espaços de entrada continuam aceitando apenas os itens que o jogo base permite, ou seja, itens que podem sofrer desgaste ou que têm encantamentos.

O cliente calcula o resultado do jogo base. Um clique enviado antes de receber um resultado alterado não retira nada. Se apenas parte da pilha couber ao clicar com Shift, o jogador larga o restante somente se um plugin tiver alterado o item resultante ou a quantidade. Mudar só o preço preserva o comportamento do jogo base. Se um manipulador falhar, suas alterações serão descartadas. Se não houver tempo para iniciá-lo, o menu aguarda um tick posterior para oferecer o resultado. Recarregar ou desativar plugins atualiza os menus abertos. Menus virtuais não disparam esses eventos.

Atualmente, `"smithing_prepare"` só é disparado quando uma receita de ferraria corresponde às entradas e produz um item. Os campos `recipe` e `result` são opcionais. Com `SmithingWork` de `calcite.enchanting`, o manipulador pode substituir o resultado ou removê-lo com `clear_result(ctx)`. Ajuste `template_cost` e `addition_cost` de zero à quantidade no espaço correspondente. Cada retirada consome um item base e as quantidades combinadas. Com um ouvinte, o clique com Shift retira um resultado e o próximo exige outra decisão. O cliente não exibe um rótulo para custos personalizados.

Na bigorna, no rebolo e na bancada de ferraria, uma mesma pilha grande pode aparecer várias vezes no evento de preparação. Esses três eventos têm espaço extra para as cópias. Se o evento ainda for grande demais, o servidor pula os manipuladores, registra um aviso e usa o resultado e os custos do jogo base. O servidor registra o aviso uma vez por tipo de evento.

`"enchanting_prepare"` é disparado quando o item ou o lápis-lazúli de uma mesa de encantamentos muda, desde que haja um item. `offers` traz as três ofertas. Cada uma tem o nível que pede (`required_level`), tudo o que dá (`enchantments`) e o único encantamento mostrado ao jogador (`clue` e `clue_level`). O que o último manipulador deixa é o que a mesa mostra e o que cada botão dá. Um item que o jogo base não encanta tem `enchantable` em false e nenhuma oferta, mas um manipulador pode criar ofertas para ele. Se for cancelado, não resta nenhuma. O cliente envia o número do botão. Se as ofertas mudarem enquanto o clique estiver a caminho, o servidor usa a nova oferta daquele botão.

A dica é sempre algo que a oferta dá. Se um manipulador muda `enchantments` e não mexe na dica, o servidor a troca. Um manipulador ainda pode mostrar outro encantamento de propósito, ou deixar `clue` como uma string vazia para não mostrar nenhum. Nesse caso, o cliente não mostra a descrição daquela oferta. O cliente também confere por conta própria se o jogador tem 1, 2 ou 3 níveis e a mesma quantidade de lápis-lazúli, então uma oferta não pode ser clicada com menos.

`"enchanting_apply"` é disparado quando o jogador escolhe uma oferta que pode pagar. `required_level` indica o nível necessário para escolhê-la. `clue` e `clue_level` indicam o encantamento exibido, se houver. O manipulador pode alterar o item, os `enchantments`, os níveis efetivamente cobrados (`levels`) e o lápis-lazúli consumido (`lapis`). Antes da cobrança, o servidor verifica novamente o jogador, o menu aberto e as condições de pagamento. O cancelamento ou uma falha na verificação impede o encantamento. `TableOffers` e `TableEnchant` de `calcite.enchanting` leem os dois eventos. Este plugin adiciona Remendo à última oferta quando pelo menos 30 estantes alcançam a mesa e cobra 5 níveis por essa oferta.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

As ofertas são criadas a partir de uma semente que muda a cada vez que o jogador encanta. `player_enchantment_seed` a lê, e `player_set_enchantment_seed` a define e faz uma mesa aberta criar suas ofertas de novo. Se um manipulador de `"enchanting_apply"` a definir, essa semente fica no lugar de uma nova. Um manipulador que falha perde suas mudanças. Se a parte do tick do jogador não deixar tempo para um manipulador, a mesa não tem ofertas até que ele rode em um tick posterior, e clicar em uma não faz nada. Quando um plugin é recarregado, ou o servidor o desativa, a pergunta é feita de novo para cada mesa aberta.

`"player_advancement_criterion"` é disparado antes de o servidor registrar um novo critério, exceto durante chamadas de plugins em modo live. Cancelar o evento ignora apenas esse critério. O jogador mantém o progresso anterior e pode cumprir o critério depois. Ao conceder um avanço inteiro, `/advancement` tenta conceder todos os critérios pendentes e conta o avanço uma única vez se conceder pelo menos um.

`"player_advancement_awarded"` é disparado quando um critério completa um progresso, antes das recompensas e dos anúncios, que podem demorar. `advancement` é o ID de registro e `criterion` indica o último critério. Revogar e completar o progresso de novo dispara o evento outra vez. Concessões duplicadas e progressos concluídos durante chamadas ao vivo de plugins, incluindo `live_player_grant`, não disparam o evento.

Valem os limites de tempo habituais por cliente. Se o tempo se esgotar, um manipulador pode deixar de receber a notificação. Durante este evento, `inventory_set` retorna `STATUS_CONFLICT` para o inventário do jogador do evento. Agende as alterações no inventário para depois da ação.

A API 1.4 permite atualizar botões sem reabrir a tela. Assine `"virtual_menu"` com `events` e `virtual`. No mesmo callback que chama `inventory_open_virtual`, chame `inventory_track_virtual(inventory, key)` uma única vez. Guarde a `view` retornada com o UUID do jogador. Jogadores diferentes podem usar a mesma `key`.

Aguarde `opened`. Em `click`, o instantâneo continua sendo somente leitura. Em um callback regional do mesmo jogador, use `inventory_edit_virtual(player, view)` e `inventory_set` com `world_write` para alterar apenas os `size` espaços superiores. O servidor aplica as mudanças de uma vez e mantém a janela e a pilha no cursor. Se a escrita ou o callback falhar, a edição é descartada. Cancelar `inventory_click` impede o aviso de clique ao proprietário. Em um menu em que `inventory_set_virtual_interactive` permite mover itens, `click` vem depois que eles se moveram, e `closed` também traz um `inventory`, com o que havia nos espaços do menu. Só pode haver uma edição ou um fechamento pendente por visualização. Os próximos manipuladores recebem `STATUS_CONFLICT` até o servidor aplicar a operação. Se um manipulador falhar ou a edição for descartada, o próximo poderá tentar de novo.

Feche o menu com `inventory_close_virtual(player, view)`. Descarte a referência à tela em `closed`, `rejected` ou ao recarregar. Após uma desconexão, talvez só haja o `uuid`. Não guarde identificadores de inventário entre callbacks. Descarte os identificadores de visualização salvos quando o jogador se desconectar ou ao receber `"hot_restart_adopt"`. Eles só valem durante uma execução do servidor.

Um `"block_break"` não pode ser cancelado quando as recompensas de conquistas que ele dispara executam algo que o servidor não pode desfazer, como um comando de plugin ou uma mudança em outro jogador: nesse ponto o bloco já se foi e a recompensa já rodou, então `Event.cancel` retorna `denied`. Também não pode ser cancelado um cuja quebra atualiza um bloco que um plugin reivindica com `"block_rules"`, porque o servidor não pode consultar esse plugin antes da quebra. Seus `drops` e `xp` ainda podem ser alterados, exceto um tipo do qual algo já apareceu, como o conteúdo de um baú ou a XP de uma fornalha. `ctx.event_flags()` avisa o handler com antecedência. Os plugins feitos para o Paper também ficam sabendo de um bloco que não vai quebrar: cancelado desde o início quando o que um jogador no criativo segura não consegue quebrá-lo, como uma espada, e com `stays` quando só mestres de jogo podem. Se um deles desfaz o cancelamento, o primeiro quebra mesmo, e então todos os outros plugins ficam sabendo como de qualquer quebra. De um que não quebra, nenhum outro plugin é avisado.

`"block_place"` é disparado após as verificações de interação e colocação, antes de gravar o bloco ou consumir o item. `pos` é o destino e `against` é o bloco que o jogador clicou ou mirou na água. Cancelar impede que a colocação altere o mundo ou o item na mão. Um `state` de substituição válido é usado no lugar do estado do item; estados inválidos e alterações em colocações de vários blocos, como camas e portas, mantêm o estado original. Em um bloco com entidade de bloco, `data` é o que ela vai ter, como o item dá. Um manipulador pode mudar isso, e o bloco recebe quando está colocado.

`"item_drop"` dispara antes de o jogador jogar fora uma pilha da mão, de uma trouxa, do cursor ou de um espaço do menu, inclusive no modo criativo. Em um clique, só dispara depois que `"inventory_click"` permite a ação. Cancelar mantém os itens na origem e reenvia o menu. Se o item seria criado no modo criativo, cancelar não adiciona nada ao inventário. Editar `item` muda o que cai no chão. A quantidade retirada da origem continua a mesma. Os itens que caem ao morrer e os devolvidos ao fechar um menu são tratados separadamente. O servidor rejeita o descarte pendente se um manipulador reescrever o slot de origem, mesmo com um item idêntico. Para um clique no menu, isso inclui todos os slots do jogador que seriam regravados.

Em um contêiner comum, `"container_open"` é disparado depois de gerar os itens da tabela de saque, se houver, e antes de abrir o menu. `pos` falta em um contêiner que não é um bloco, como um carrinho com baú. O identificador `inventory` só é válido durante esse manipulador. Leia com `inventory_size` e `inventory_get`. Em contêineres de blocos, baús do Ender e veículos com inventário, manipuladores que não sejam observadores também podem usar `inventory_set` se o jogador não estiver no modo espectador. Os manipuladores posteriores veem as alterações pendentes, mas elas só são aplicadas se o menu abrir. Cancelar impede que o menu abra e sincroniza novamente o inventário do jogador sem desfazer a geração dos itens.

**Reserva de saque (API 1.62).** Peça a capacidade `reserved_loot` na raiz do `plugin.toml` e liste de 1 a 32 regras. Cada regra associa um ID de entidade de bloco a um diretório de tabelas de saque terminado em `/`.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

A reserva vale para baús e barris que correspondam à regra e não tenham itens armazenados. Funis e carrinhos de mina com funil não podem inserir nem retirar itens. Se as duas metades de um baú duplo estiverem carregadas e só uma corresponder à regra, o baú continua compartilhado. Ao carregar os plugins, o Calcite avisa se dois deles reservam diretórios de tabelas de saque que se sobrepõem para o mesmo tipo de bloco ou se o proprietário não tem um handler de `"container_open"` que possa aprovar a abertura. Um handler com prioridade `Observe` só pode observar. Nos dois casos, os contêineres afetados permanecem fechados.

**Proteja o bloco.** Se um jogador quebrar um baú ou barril reservado ou uma explosão o destruir, nenhum item do saque cairá e todos perderão acesso à tabela de saque daquele bloco. Cancele `"block_break"` quando possível. Para impedir a quebra antes que o bloco seja removido, use `"player_break_check"` com `protect_mining`. Em `"explosion"`, retire o bloco de `blocks` sem alterar `power`.

Desde a API 1.62, para blocos reservados, `"container_open"` inclui `pos` e o ID do proprietário em `reserved_by`. Todos os handlers recebem um inventário vazio e somente leitura. Só o proprietário pode definir `loot_action`. Escolha `LOOT_ACTION_RESUME` (1) para restaurar uma visualização salva ou `LOOT_ACTION_ROLL` (2) para sortear o saque desse jogador. Para retirar a solicitação, use `LOOT_ACTION_NONE` (0).

Só o proprietário recebe a segunda chamada. Os campos `loot_action` e `loot_result` usam a enumeração `LootAction`. Na segunda chamada, `loot_result` indica a ação aprovada. O inventário somente leitura vem vazio ao restaurar uma visualização ou traz o novo saque após o sorteio. O bloco mantém a tabela. Abra um menu virtual rastreado em uma tarefa do jogador. O proprietário nunca recebe `"container_open"` para o próprio menu reservado. Para confirmar que o menu foi aberto, aguarde `"virtual_menu"` com o valor `opened` no campo `phase`. Outros plugins ainda podem vetar a abertura do menu em `"container_open"`. Essa chamada omite `pos` e dispensa `loot_action`.

Por padrão, a verificação vale para todos os menus virtuais rastreados do proprietário que só permitem retiradas (`take` diferente de zero e `put` igual a zero). Para limitá-la a determinadas chaves passadas a `inventory_track_virtual`, defina `reserved_loot_view = 7` ou `reserved_loot_view = [7, 9]` na raiz do `plugin.toml`. É possível indicar de 1 a 32 chaves inteiras não negativas.

Para proteger depósitos e retiradas no mesmo menu, defina `reserved_loot_deposits = true` na raiz do `plugin.toml` e indique as chaves em `reserved_loot_view`. As mesmas verificações passam a valer também para os menus rastreados que usam uma dessas chaves e cujas máscaras `put` e `take` são ambas diferentes de zero. O valor padrão é `false`. A chave exige `api_version = "1.70"`. Um servidor mais antigo carrega o plugin mesmo assim, mas ignora a chave e permite os depósitos sem perguntar. Para evitar isso, faça o plugin falhar no carregamento se `ctx.abi_version()` for menor que `0x10046`, que é 1.70.

Na chamada privada com `loot_prepare` para um menu bidirecional, `inventory` mostra em modo somente leitura como ficariam os espaços superiores após o clique. Recuse o clique se não puder salvá-los. A prévia não confirma a transferência.

Desde a API 1.62, confira `reserved_by` e `reserved_view` em `"inventory_click"` nesses menus. Só o proprietário pode definir `loot_approve = true` e deve fazer isso nas duas chamadas. Quando as demais verificações passam, só ele recebe a segunda chamada, com `loot_prepare = true`. Registre a transferência pendente antes de aprová-la nessa chamada. Em qualquer uma das duas chamadas, você pode revogar a aprovação com `loot_approve = false` antes de retornar. Salve o conteúdo real dos slots ao receber a notificação `"virtual_menu"` correspondente antes de permitir outra transferência. Se essa notificação não chegar, por exemplo porque o jogador foi teleportado, a primeira chamada de `"inventory_click"` do próximo clique traz os slots atuais em `inventory`. A fase `closed` traz os finais.

Tanto ao abrir um contêiner reservado quanto ao clicar, um veto, a falta de aprovação ou um erro em qualquer handler com poder de veto impede a ação.

Em ticks de alta carga, o Calcite pode adiar a abertura de contêineres reservados, os cliques nos menus correspondentes e as tarefas de jogador que o plugin responsável agenda para uma única execução. A fila preserva a ordem das ações de cada conexão. O Calcite rejeita cliques com Shift baseados em um estado desatualizado do menu se a ação for depositar itens do inventário do jogador ou retirá-los de um slot do menu cujo conteúdo mudou.

Ative `inventory_events_actor_only = true` no `plugin.toml` somente se `container_open`, `inventory_click` e `virtual_menu` funcionarem com apenas o jogador que executou a ação na lista de jogadores. Em uma transmissão, só precisam ativar a opção os plugins habilitados que escutam aquele evento.

`"container_close"` é disparado uma vez ao fechar ou substituir um menu aberto, inclusive um menu virtual. Ao desconectar, o evento ocorre antes de `"player_quit"`. A cópia somente para leitura em `inventory` contém apenas os espaços do contêiner no momento do fechamento e expira ao fim do manipulador. Esse manipulador não pode cancelar o fechamento nem abrir um menu virtual. O evento não ocorre quando a abertura é recusada ou quando o jogador fecha o próprio inventário.

`"container_closing"` é disparado antes disso, com o menu ainda aberto e tudo nos slots e no cursor. `menu_info` e `inventory_find` o mostram como está, e `inventory_set` o altera. O que um manipulador tira não volta para o jogador, nem quando ele está saindo do servidor. Não é possível cancelar o fechamento, e um menu que o manipulador abre vem depois dele.

### Entidades {#entities}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"player_natural_spawning"` | sim | `player`, `world`, `radius`* |
| `"entity_construct"` | sim | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | sim | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | sim | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | não | `entity`, `world` |
| `"player_shear"` | sim | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | sim | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | sim | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | sim | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | sim | `entity`, `player` |
| `"entity_breed"` | sim | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | sim | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | sim | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | não | `entity`, `reason` |
| `"entity_left"` | não | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | sim | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | sim | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | sim | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | sim | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | sim | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | sim | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | sim | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | não | `player`, `effect`, `active_again` |
| `"player_action"` | não | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | não | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | não | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | não | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | não | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | não | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | sim | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | sim | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | não | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | não | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | não | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | sim | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | sim | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | sim | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | sim | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | sim | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | sim | `entity`, `target`*? |
| `"entity_combust"` | sim | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | sim | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | sim | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | sim | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | não | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | sim | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | sim | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | sim | `entity`, `owner` |
| `"creeper_charge"` | sim | `entity`, `bolt`? |
| `"entity_knockback"` | sim | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | sim | `entity`, `at` |
| `"item_merge"` | sim | `entity`, `target` |
| `"potion_splash"` | sim | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | sim | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | não | `player`, `hand`?, `saves`* |
| `"slime_split"` | sim | `body`, `world`, `count`* |
| `"stand_swap"` | sim | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | sim | `entity`, `had`, `air`* |
| `"merchant_offer"` | sim | `entity`, `offer`* |
| `"xp_bottle"` | não | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | sim | `entity`, `targets`* |
| `"entity_moved"` | sim | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | sim | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | não | `entity`, `hand`?, `saves`* |
| `"object_damage"` | sim | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | sim | `body`, `world`, `pieces` |
| `"armor_stand_death"` | sim | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | sim | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | não | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | sim | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | sim | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | sim | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | não | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | sim | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | sim | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | sim | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | sim | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | sim | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | sim | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | sim | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | sim | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | sim | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | não | `entity`, `world` |
| `"entity_track"` | sim | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | não | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` e `"portal_touch"` disparam quando o tick termina, pelo que aconteceu nele. A entidade de `"entity_left"` já não está lá, então leia `body`. Ao contrário de `"entity_coming"`, `"entity_add"` também dispara para o que é carregado com o chunk ou vem de outra dimensão.

Na próxima barreira de plugins, `"entity_target"` compara o alvo anterior à primeira mudança no turno do mob com o alvo atual. Se forem iguais, o evento não dispara. Cancelar restaura o alvo anterior se ainda estiver disponível ou remove o alvo caso contrário. Isso não desfaz um ataque já realizado.

O que causou o dano pode já não estar lá quando um evento o cita: uma bola de neve que acertou, uma poção que quebrou, uma TNT que explodiu. As chamadas então não encontram nada para o handle, por isso leia em `gone` o que era.

`"player_lunge"` dispara quando a lança de um jogador está prestes a empurrá-lo, depois do que a estocada em si fez e antes de ela se desgastar, dar fome ou ser ouvida. Uma estocada que não empurra ninguém, como com pouca comida, não o dispara, nem a de um mob.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` e `"player_exhaustion"` podem disparar a cada tick para cada entidade envolvida. Mantenha esses manipuladores rápidos.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` e `"vehicle_tick"` podem disparar a cada tick para cada criatura ou veículo que existe, então inscreva-se só onde precisar deles. Todos, menos o primeiro, disparam quando o tick termina, assim como `"entity_track"`, `"equipment_change"` e `"player_statistic"`. Cancelar um destes desfaz o que aconteceu, ou vale a partir do próximo tick.

`"entity_act"` cobre o que criaturas, jogadores e outras entidades fazem e que não tem um evento próprio. `act` diz o que fazem, e os outros campos dependem disso. Os campos marcados com `*` nesta tabela podem ser alterados.

| `act` | O que acontece | Campos |
| --- | --- | --- |
| `fall_in_love` | Um jogador alimenta um animal, e ele fica pronto para procriar. | `other`: o jogador. `amount`*: por quantos ticks. |
| `fertilize_egg` | Uma tartaruga, um sapo ou um farejador se acasala e vai botar ovos. | `other`: o par. `amount`*: a experiência que dá. `data`: `breeder`, o UUID do jogador que o alimentou. |
| `go_home` | Uma tartaruga parte para a praia onde bota os ovos. | |
| `dig` | Uma tartaruga começa a cavar um ninho. | `at`: onde. |
| `lay_eggs` | Uma tartaruga bota seus ovos. | `at`: onde. `amount`*: quantos. |
| `regrow_wool` | Uma ovelha que comeu grama recupera a lã. | |
| `dye` | Um jogador tinge uma ovelha ou a coleira de um animal de estimação. | `other`: o jogador. `word`*: a cor. |
| `sit_down`, `stand_up` | Um animal de estimação, uma raposa ou um panda se senta ou se levanta. | |
| `tell_death` | Um animal de estimação morreu, e o dono está prestes a saber. | `other`: o dono. `data`*: `message`, o que ele fica sabendo. |
| `enter_block` | Uma abelha entra na sua colmeia. | `at`: a colmeia. |
| `change_career` | Um aldeão ganha uma profissão ou a perde. | `word`*: a profissão, `minecraft:none` quando a perde. |
| `restock_trade` | Um aldeão repõe uma troca. | `data`: a troca. |
| `get_angry` | Um piglin zumbificado fica com raiva. | `other`: de quem. `amount`*: por quantos ticks. |
| `fall_asleep`, `wake_up` | Um morcego dorme ou acorda. | |
| `shiver`, `warm_up` | Um marchador sente frio ou se aquece. | |
| `ready_potion`, `drink_potion` | Uma bruxa pega uma poção ou acabou de bebê-la. | `data`*: a poção. |
| `throw_potion` | Uma bruxa arremessa uma poção. | `other`: em quem. `data`*: a poção. |
| `notice_stare` | Um enderman verifica se um jogador o encara. | `other`: o jogador. `amount`*: 1 se ele se incomoda, senão 0. |
| `escape` | Um enderman se teletransportou por conta própria. | `at`: onde estava. `word`: por quê, um de `runaway`, `stare`, `indirect` e `critical_hit`. |
| `cast_spell` | Um invocador ou um ilusionista lança um feitiço. | `word`: o feitiço. |
| `ignite` | Um jogador acende um creeper. | `other`: o jogador. `amount`*: quantos ticks até explodir. |
| `puff` | Um baiacu infla ou murcha. | `amount`: quanto, de 0 a 2. `was`: quanto antes. |
| `choose_container` | Um golem de cobre escolhe um recipiente para ir até ele. | `at`: o recipiente. |
| `judge_item` | Um golem de cobre verifica se o item dele vai em um recipiente. | `at`: o recipiente. `data`: o item. `word`*: `yes` ou `no`. |
| `suspect` | A raiva de um sentinela por alguém muda. | `other`: por quem. `amount`*: quanta raiva ele tem. `was`: quanta tinha antes. |
| `appear` | Um guardião-mestre aparece na tela de um jogador. | `other`: o jogador. |
| `spring_trap` | A armadilha de um cavalo-esqueleto dispara. | |
| `phase` | O dragão de Ender passa para outra fase. | `amount`*: o número da fase. `was`: o da anterior. |
| `load_crossbow` | Uma criatura ou um jogador carregou uma besta. | `word`: `mainhand` ou `offhand`. `amount`*: com 0, a munição não é gasta. `data`: a besta. |
| `pose` | Uma criatura ou um jogador mudou de pose. Não pode ser cancelado. | `word`: a pose. `amount`: o número dela. `was`: o da anterior. |
| `stick_arrows` | O número de flechas cravadas em uma criatura ou em um jogador muda. | `amount`*: quantas. `was`: quantas antes. |
| `damage_item` | Algo que uma criatura veste se desgasta. | `word`: o espaço. `amount`*: quanto. `data`: o item. |
| `ride_jump` | Um cavalo ou um camelo pula com quem o monta. | `other`: quem o monta. `amount`: com quanta força. |
| `merge_orb` | Um orbe de experiência absorve outro. | `other`: o outro orbe. |
| `explode` | Um fogo de artifício explode. | `at`: onde. |
| `name` | Um jogador dá nome a uma entidade com uma etiqueta. | `other`: a entidade. `data`*: `name`. `amount`*: com 0, ela ainda pode desaparecer sozinha. |
| `lock_age` | Um jogador impede que um filhote cresça, ou o deixa crescer de novo. | `other`: o animal. `amount`: 1 ou 0. `word`: a mão. `data`: o item. |
| `change_frame` | Um jogador põe algo em uma moldura, gira ou tira. | `other`: a moldura. `word`: `place`, `rotate` ou `remove`. `data`*: o item. |
| `smash` | Um jogador acerta uma entidade com uma maça depois de cair. | `other`: a entidade. `amount`*: 1 se for um ataque esmagador, senão 0. `data`: a maça. |
| `lower_shield` | Um golpe inutiliza o escudo de um jogador. | `other`: quem golpeou. `amount`*: por quantos ticks. |
| `ready_arrow` | Um arco ou uma besta escolhe uma flecha que o jogador carrega. | `data`: a flecha. Cancelar passa para a próxima. |
| `reset_cooldown` | O ataque de um jogador volta a carregar depois de um golpe. | `other`: quem ele golpeou. `amount`: quanto estava carregado, de 0 a 1. |
| `wait_for_xp` | Um jogador espera antes de pegar outro orbe. | `amount`*: quantos ticks. |
| `spectate`, `stop_spectating` | Um espectador começa ou para de ver pelos olhos de uma entidade. | `other`: a entidade. |

`"entity_go"` é a mesma coisa para como as criaturas se movem. `act` é `find_path` (`at` é aonde leva, `other` quem ela persegue), `jump`, ou o que um slime faz: `wander`, `swim`, `chase` (`other` é quem) e `turn` (`amount`* é a direção em graus).

As criaturas perguntam algumas dessas coisas repetidamente, como um olhar, um feitiço ou o caminho de um slime. A resposta então vale a partir do próximo tick delas.

`"entity_coming"` dispara quando uma entidade entra em um mundo, antes que qualquer jogador a veja e a tempo de alterá-la pelo identificador. Cancelar a deixa de fora. Nesse caso, uma criatura que viraria outra continua como está, e o item usado para colocar ou arremessar a entidade não é gasto. Defina `spends` como false para o jogador ficar com o que arremessa. O que é salvo ou gerado com o chunk ou vem de outra dimensão não o dispara. O que a chamada de um plugin gera na hora o dispara quando a chamada termina. Nesse momento já está no mundo, e cancelar o retira.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` e `"hanging_break"` disparam antes que aconteça, então cancelar deixa tudo como está. A mesma coisa pode voltar logo em seguida: uma criatura parada no fogo queima por mais tempo a cada tick, e uma que não pode ter um alvo procura outro de novo. Um jogador fica um segundo no fogo antes de queimar, e `"entity_combust"` só dispara a partir daí. Faça com que esses manipuladores sejam rápidos.

`"entity_mount"` e `"entity_leash"` disparam tanto no começo quanto no fim. Se você impede um montador de descer, ele também não é teletransportado. Um jogador que morre desce quando volta. Uma criatura que morre, um montador cujo veículo sumiu e uma guia esticada demais se soltam, não importa o que um manipulador diga.

`"entity_knockback"` dispara antes que um golpe ou uma explosão empurre uma criatura ou um jogador. Um golpe pode empurrar duas vezes, uma por si mesmo e outra pela corrida ou por um encantamento, e dispara a cada vez. Defina `push` para mudar o que é somado ao movimento.

`"entity_damage"` é disparado quando um jogador ou uma criatura está prestes a sofrer dano. O alvo não é imune ao golpe, e o escudo, a armadura e o cooldown de dano dele ainda não fizeram nada. Se você cancelar, é como se o golpe nunca tivesse vindo: sem dano, empurrão, som ou cooldown. `amount` é o dano do golpe antes do escudo e da armadura. `knockback` é o empurrão que acompanha o dano, 0.4 ou 0, sem o empurrão extra de uma corrida, de um encantamento ou de uma explosão. Em ambos, informe um número finito, no mínimo 0. `guards` é o que o escudo, a armadura, os efeitos e os encantamentos dele vão tirar de `amount`. Defina `final` para tirar exatamente essa quantidade. Um golpe que o cooldown ignora não o dispara, então ficar na lava não o dispara a cada tick. Em um golpe mais forte durante o cooldown, `amount` é só o que passa do golpe anterior. Os golpes seguintes são medidos pelo golpe como ele veio, não importa o que um manipulador fez dele. O dano que um plugin causa com `entity_damage` também o dispara, assim como o que uma [instância live](live-instance.md) causa, exceto para o próprio plugin dessa instância. `/kill` e o vazio também o disparam, então um manipulador que cancela todos os golpes também os impede. `attacker` é a entidade que causou o golpe, como o arqueiro no caso de uma flecha, e os manipuladores podem lê-la. Uma flecha que ninguém atirou é o próprio `attacker`. O campo falta quando nada causou o golpe ou quando quem o causou já não existe. Se um plugin reivindica `invulnerability`, um golpe em um jogador o dispara também durante o cooldown, porque a reivindicação decide depois. Suportes de armaduras, barcos, carrinhos de mina, entidades penduradas, cristais do End, itens e entidades personalizadas não o disparam. Uma entidade personalizada tem o próprio [callback `hurt`](registries.md). Para alterar a armadura, os escudos ou o cooldown, reivindique o [provedor `"combat"`](providers.md#combat).

Um golpe de `entity_damage_with` também traz `context_owner`, o ID do plugin definido pelo servidor, e `context`, o composto NBT do plugin. Todos os ouvintes podem ler os dois campos. Eles não podem ser alterados nem passam a outro golpe.

`"entity_death"` dispara quando um mob está prestes a morrer. `killer` é o jogador que o feriu nos últimos 100 ticks, e `weapon`, o que ele segurava quando o mob morreu. `source`, `attacker` e `direct` têm o mesmo sentido que em `"player_death"`. Alterar `drops` e `xp` muda o que cai. O servidor pode enviar a própria mensagem de morte, como a que o dono de um animal de estimação recebe, antes ou depois deste evento, então não conte com a ordem. A morte de um jogador dispara `"player_death"` no lugar deste. Cancelá-lo mantém o mob vivo com `revive` de vida e nada cai, mas quem o matou já recebeu o crédito e um saqueador já deixou a invasão. `sound` é o que se ouve da morte, e nada se ouve quando você a cancela. Antes de uma morte, `"player_totem"` ou `"mob_totem"` pergunta se um totem da imortalidade os salva. Defina `saves` como true para salvá-los sem um. Só um plugin com `api_version` 1.193 ou mais recente, ou um feito a partir de um plugin Java, pode cancelá-lo. Os outros recebem `denied`.

Dois pares de eventos avisam do que chega e do que sai:

- `"entity_spawn"`: algo novo está prestes a chegar e ainda não está lá. Use-o para impedir que apareça.
- `"entity_coming"`: o mesmo momento, mas você pode usar a entidade como qualquer outra e sabe quem a colocou, lançou ou soltou. Use-o se precisar disso.
- `"entity_remove"`: algo se foi de vez. Use-o para limpar o que você guardava de uma entidade.
- `"entity_left"`: algo deixou o mundo de qualquer forma, também ao ser descarregado ou ao ir para outro mundo, com os dados salvos. Use-o se você guarda algo para cada entidade carregada.

`"player_natural_spawning"` é executado em `RegionCtx` no máximo uma vez por tick para cada jogador que não seja espectador, antes da geração natural e somente quando algum tipo de criatura está abaixo do seu limite. Defina `radius` como um inteiro de 0 a 8 (padrão 8). Um grupo pode começar em um chunk válido se o centro estiver a menos de `16 * radius` blocos na horizontal de pelo menos um participante. Cancelar ou definir zero remove apenas a contribuição desse jogador naquele tick. Grupos podem cruzar o limite. Os limites de criaturas, as distâncias mínimas dos jogadores, o tempo habitado, os geradores especiais e os blocos geradores permanecem iguais. Leia `radius` em vez de supor 8, pois uma versão posterior pode partir de outro valor. Um handler que falha, ou que o servidor pula porque o plugin já gastou seu tempo, deixa o raio como os handlers anteriores o definiram. Um jogador que está se desconectando não é consultado e conta com o raio padrão.

`"entity_construct"` dispara para golens de neve, ferro e cobre e para o Wither quando as proteções permitem alterar o padrão. Leia `entity` com `entity_snapshot`. Cada posição em `blocks` corresponde ao ID de estado em tempo de execução no mesmo índice de `states`. A lista percorre cada coluna de cima para baixo, incluindo os espaços que precisam ser ar. Posições em outra região não concedem acesso extra. Cancelar mantém os blocos e pula `"entity_spawn"`. Caso contrário, esse evento ainda pode recusar a mesma entidade antes de qualquer bloco ser removido. Durante o evento, a nova entidade só pode ser lida com `entity_snapshot`. Chamadas que a alteram, leem o NBT dela ou a procuram em uma caixa retornam `unsupported`. Se a chamada de uma instância live completar o padrão, o evento não dispara.

`"entity_spawn"` dispara antes que uma entidade chegue a um mundo, seja qual for a origem: um mob, um item solto, uma flecha, um barco, um bloco que cai ou um raio. `reason` é um [`SpawnReason`](api/types.md#spawnreason). A entidade ainda não está lá: só os handlers do evento podem lê-la, com `entity_snapshot`, e `entities_in_box` não a encontra. Eles podem mudá-la como qualquer outra, e isso é feito quando ela já está. Para um bloco que cai, TNT, um golem ou um wither, `entities_in_box` retorna `unsupported`. Uma montaria e quem a monta disparam um cada. Não dispara para jogadores, para o que volta com um chunk salvo ou com um jogador, nem para o que passa por um portal. Também não dispara durante uma chamada de uma [instância live](live-instance.md) nem para um chunk que a chamada de um plugin carrega.

Desde a versão 1.114, leia o campo opcional `orb_source` com `let source: u32? = e.get("orb_source")`. O valor de somente leitura [`OrbSource`](api/types.md#orbsource) indica se o novo orbe de experiência veio de um frasco (`bottle`), uma troca (`trade`), reprodução de animais (`breeding`) ou uma captura na pesca (`fishing`). O campo `reason` não muda. O campo de origem é omitido nos demais casos, inclusive em orbes invocados e recompensas de origem desconhecida. Cancelar impede que apenas esse orbe apareça. Uma recompensa somada diretamente a um orbe existente não dispara o evento de surgimento. Versões futuras podem acrescentar origens e incluir o campo em mais orbes, como os de mortes e blocos minerados. Se ele faltar ou o valor não for conhecido, trate a origem como desconhecida.

Se você cancelar, a entidade não chega. O que a trouxe não é devolvido: o ovo, o barco ou a flecha são gastos, os pais já se reproduziram, um gerador espera o tempo de sempre, e um item solto ou a experiência se perdem. Para mudar o que cai, use `"item_drop"` e os `drops` de `"block_break"` e `"entity_death"`. Aquilo de que a entidade sairia fica: um mob prestes a virar outro continua como está e recomeça a espera, e os blocos de um bloco que cai, da TNT, de um golem ou de um wither ficam onde estão. `/summon` falha. A TNT `unstable` que um jogador quebra some de qualquer forma, um piglin ainda solta o que carrega, e um invasor recusado conta como derrotado.

Desde a versão 1.91, `"entity_spawn"` inclui `parent` quando um shulker se duplica. Versões futuras podem incluí-lo em outros surgimentos, então confira o tipo da entidade. O novo shulker mantém o motivo `breeding`. Se você cancelar, o original ficará no destino do teletransporte. Para ler os dados dele, ainda é preciso ter acesso à região dele.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` e `"entity_convert"` (1.184) perguntam antes que uma criatura ganhe um dono, tenha um filhote, perca algo para uma tesoura ou vire outro tipo. O vanilla já decidiu, e nada disso foi feito ainda. Nenhum campo pode ser alterado. Cancelar deixa isto:

- `"entity_tame"`: uma tentativa falha. A comida é gasta, e um cavalo montado derruba o jogador.
- `"entity_breed"`: nenhum filhote, ovo, experiência ou progresso. Os animais saem do modo de acasalamento e podem ser alimentados de novo na hora. Os aldeões agem como se nenhuma cama estivesse livre.
- `"entity_shear"`: a criatura e a tesoura como estavam. Um ejetor faz o clique de quando falha.
- `"entity_convert"`: a criatura como está. Uma espera que acabou, como a de um zumbi debaixo d'água, recomeça por inteiro. Um aldeão morto por um zumbi morre, e o raio fere um porco ou um aldeão.

A ação também é descartada se um handler remover ou mover a criatura ou o outro dos pais, ou mudar o equipamento. Quando um jogador alimenta ou tosquia, o mesmo vale para o item na mão, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo e a posição, e então a comida fica. Esses dois casos usam o orçamento do cliente e contam como cancelados se seu handler for pulado por isso. O filhote ou a nova criatura passa depois por `"entity_spawn"`. Se só esse for cancelado, os pais ficam como se tivessem tido o filhote. Uma coguvaca dispara `"entity_shear"` e depois `"entity_convert"` antes de qualquer coisa cair. O que os próprios plugins fazem não dispara nenhum deles.

`"phantom_spawn"` (1.91) consulta cada membro de um grupo gerado por insônia antes de criar o primeiro. `player` identifica o jogador que está há muito tempo sem dormir. Todos compartilham a mesma `pos`. `index` começa em zero e `count` mantém o tamanho original do grupo. Cancele para pular um membro. Se também definir `abort_group` como `true`, o servidor pula o restante desse grupo. Os outros jogadores mantêm sua vez. Cada fantasma criado ainda dispara `"entity_spawn"` com o motivo `natural`. Se um provedor `spawning` responder por `minecraft:phantom`, ele cria o próprio grupo e `"phantom_spawn"` não é executado.

Uma entidade gerada por um handler também dispara o evento. O que os handlers de qualquer evento pedem por causa dela espera o próximo tick, que faz no máximo 256 dessas gerações em cada mundo, então handlers que geram algo a cada geração não seguram um tick. Depois de 16 seguidas, ou com 4.096 na espera, o resto é pulado e registrado no log. O que acontece sozinho em um tick posterior conta de novo, como areia que cai, e também o que um handler de `"entity_remove"` gera, então limite isso você mesmo.

`"entity_remove"` dispara quando uma entidade se foi de vez. `reason` é `killed` quando ela foi morta, também com `/kill`, e `discarded` para todo o resto, como um mob que desapareceu, um item que foi pego ou um mob que virou outro. Dispara depois dos turnos dos mobs daquele tick, e só os handlers dele ainda podem ler a entidade, como ela era ao sair. Não dispara para jogadores, para o que é descarregado com o chunk ou com o jogador, nem para o que passa por um portal.

`"explosion"` dispara antes que uma explosão quebre blocos e fira entidades. Tire blocos de `blocks` para poupá-los; os que você adicionar são ignorados. Mudar `power` recalcula os blocos, e então `blocks` é ignorado. Cancelar impede tudo, inclusive o som. Se uma explosão quebrar tantos blocos que o evento não caiba em 1 MiB, ou no limite de 2 MiB do decodificador NBT, ela não acontece enquanto algum plugin estiver ouvindo. `cause` usa os números de [`world_guards_set`](api/world.md#world_guards_set), que mantém explosões fora de um lugar sem chamar o plugin.

`"falling_block_land"` dispara quando um bloco em queda se assenta, ou vira um item, caso em que `dropped` é verdadeiro. `state` é o bloco que caiu. A entidade em queda ainda pode ser lida no handler. Um pouso adiado para um tick posterior ou um bloco que caiu por tempo demais não o dispara.

Na próxima barreira, `player_action` informa ações concluídas em ordem, até 64 por jogador. Para impedi-las, cancele a interação original. O ID do alvo é temporário e local ao mundo. Recarga, morte, viagem, desconexão e limites de execução podem causar perdas. Evite recompensas duplicadas. Filtre as chaves com `item_triggers.Filter.Action`. Cada projétil e cada pilha de itens pescados contam separadamente.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Use `block_placed` para identificar o bloco principal após a colocação. O estado pode diferir do item. `piston_committed` informa origens, destinos e estados em listas paralelas no início do movimento. Use `block_instances.Blocks` para mover os registros juntos e confirmá-los após verificar o destino. Invalide ao remover o bloco, descarregar a área, transferir o controle ou perder eventos. O cache não comprova propriedade após uma substituição pelo mesmo estado.

Use `BlockIdentity` para salvar um número de série na entidade de bloco do seu plugin. Prefira um tipo sem sincronização. Após `initialize`, confirme com `read` em outra chamada. A substituição normal remove o número. Um backup ou comando pode restaurá-lo. Verifique a propriedade separadamente.

Para salvar o progresso, configure `progression.Track` com uma chave estável e limites cumulativos crescentes. Passe a revisão de `read` a `change`. Revisões repetidas e gastos acima do saldo são recusados. `unlocked` indica apenas níveis inéditos. Evite duplicar recompensas externas em novas tentativas.

`"entity_heal"` é disparado quando um jogador ferido ou uma criatura ferida está prestes a recuperar vida. `reason` vale `eating` para comida, saturação e o que um jogador dá a uma criatura, como o lingote a um golem de ferro, `peaceful` para a dificuldade Pacífico, `regen` para Regeneração e para uma criatura que se cura sozinha, como um Wither, um allay, um cavalo ou um ghast feliz, `magic` para vida instantânea ou `wither` quando um crânio de Wither lançado por ele mata algo. Em `amount`, informe um número finito de pontos de vida, no mínimo 0. A vida não passa do máximo. Cancelar impede só a cura: a bebida ou a comida é gasta mesmo assim e a cura natural continua consumindo saturação ou comida. As mudanças pedidas por um manipulador são aplicadas ao fim da etapa atual. O evento não ocorre nas chamadas de um plugin a `entity_heal` nem com jogadores e criaturas de vida cheia. Suportes de armaduras e um dragão do End curado pelos cristais dele também não o disparam. A ação `heal` dispara o evento para os outros plugins, com `plugin` como `reason` quando o plugin não informa nenhum.

Desde a versão 1.111, `e.get<u32>("source")` retorna o valor de `HealSource`, que é somente leitura. Quando `reason` é `regen`, esse valor distingue o efeito de regeneração (`regeneration`), uma criatura que se cura por conta própria (`passive`) e um wither que surge (`wither_spawn`). Para `eating`, `food` indica que o próprio jogador recupera vida e `interaction` indica que o jogador alimenta ou conserta uma criatura. Servidores anteriores omitem `source`. Versões futuras podem acrescentar outros valores, então siga `reason` para os que você não conhece.

`"entity_land"` ocorre uma vez por queda com distância positiva, antes da reação do bloco, inclusive em blocos personalizados. Altere `distance` para ajustar a distância usada pelo bloco e pelo cálculo do dano. Com zero o bloco ainda pode reagir. Cancele para evitar a reação e o dano. O pouso, o movimento, a poeira e a vibração do chão continuam. Um passageiro que só compartilha o dano não gera outro evento. As outras mudanças que o handler pede são aplicadas depois do pouso, então cancele para evitar a reação. O handler não consegue ler o NBT de um mob: `entity_nbt_read` retorna `unsupported`. Sem um filtro de entidades, ele recebe todos os tipos de seres vivos. Qualquer tipo de mob que ele receba mantém os mobs na thread principal do servidor, então informe só os tipos de que precisa. Um filtro só com jogadores não tem custo para os mobs.

`"mob_block_contact"` ocorre antes de um bloco do jogo base agir sobre um mob, mesmo que ele seja imune. Abrange fogo, fogueiras acesas, cactos, caldeirões com conteúdo, teias de aranha, neve fofa, blocos de mel, colunas de bolhas, arbustos de bagas doces, rosas do Wither e flores de olhos. Versões futuras podem incluir outros blocos nessa lista.

O servidor dispara o evento para um bloco de cada vez. Se o primeiro cacto matar o mob, o evento não será disparado para o próximo cacto. Cancele para ignorar o efeito desse bloco nesta passagem. Se um porco tocar dois blocos de fogo e você cancelar um, o outro ainda pode queimá-lo. Um pistão pode fazê-lo passar pelo mesmo bloco de novo no mesmo tick.

Se o servidor pular um handler porque o plugin esgotou seu orçamento, o bloco ainda terá efeito, a menos que outro handler cancele o evento. Fluidos, a redefinição da distância de queda, pousos, sinais e portais seguem suas próprias regras.

`filter` seleciona o mob. Só os tipos correspondentes precisam da thread principal do servidor para este evento. Basta uma inscrição sem filtro para que o servidor processe todos os mobs na thread principal. Leia o estado com `entity_snapshot`. Durante o turno, `entity_nbt_read` retorna `unsupported` e as outras mudanças aguardam o fim do turno.

`"projectile_hit"` é disparado quando uma flecha, um tridente, um item arremessado, uma bola de fogo, um projétil de vento, um projétil de shulker, um cuspe de lhama, uma boia de pesca ou um foguete de fogos de artifício atinge uma entidade ou um bloco, antes que o impacto tenha qualquer efeito. `entity` é o que foi atingido, que pode ser um jogador; no caso do dragão de Ender é o próprio dragão, seja qual for a parte atingida. Caso contrário, `pos` é o bloco. Cancelar um impacto em uma entidade deixa o projétil seguir voando, e ele não atinge mais essa entidade. Cancelar um impacto em um bloco deixa o bloco como está. Um item arremessado, uma bola de fogo, um projétil de shulker ou um cuspe some sem seu efeito; uma flecha, um tridente ou uma boia para ali mesmo assim, e um foguete segue voando. Quando quem cancela é um plugin feito para Paper, como um convertido, só o bloco fica como está, e o projétil tem o efeito de sempre. Uma flecha que atinge várias entidades dispara o evento para cada uma. Uma boia apoiada em um bloco, ou um foguete pressionado contra um, o dispara a cada tick. A borda do mundo não o dispara. O que um handler muda no mundo só muda depois do impacto. O que um plugin feito para Paper faz ali com entidades e jogadores acontece antes do impacto, então uma entidade que ele remove não sofre dano. O que ele faz com o projétil só acontece depois.

`"dragon_cloud"` (1.133) O bafo do dragão ou uma bola de fogo do dragão está prestes a formar uma nuvem. Cancelar impede a nuvem e, no caso da bola de fogo, o efeito visual do impacto. O evento `entity_spawn` ainda pode impedir a criação da nuvem depois. Na região da nuvem, leia o centro de `entity` com `entity_snapshot`. Quando `cause` é `breath`, `source` é o dragão pousado. Para `fireball`, compare `source` com `projectile` em `"projectile_hit"`. O impacto já ocorreu e a bola de fogo pode já ter sumido. Cancelar a nuvem mantém o impacto e a remoção da bola de fogo.

Só uma bola de fogo informa `targets`. A lista traz até 1024 candidatos ao centro na ordem da busca e pode estar vazia. O primeiro a menos de quatro blocos define o centro, mesmo quando `more` indica que a lista está incompleta. Os identificadores não dão acesso a outras regiões. A nuvem aplica os efeitos mais tarde.

`"projectile_enter_liquid"` avisa que um dos projéteis de `"projectile_hit"` entrou na água ou na lava. Procure o mesmo `projectile` em `"projectile_fired"` para identificar o item usado. Ele vem antes de um impacto no fim do mesmo movimento, mas a boia de pesca e o cuspe de lhama atingem primeiro. Uma boia que flutua não o dispara de novo, nem um projétil que só segue aquilo a que está preso. Nada é avisado para um projétil que já não existe, como um foguete que explodiu no mesmo tick. O que um handler muda no mundo só muda depois do impacto. A chamada é pulada se os plugins não tiverem mais tempo nesse tick.

`"fishing_hook_state"` é executado na região do anzol logo antes da mudança de estado. Associe `hook` a `projectile` de `"projectile_fired"`. Leia `before` e `after` como `FishingHookState`. Um anzol no ar (`flying`) passa para `hooked` ao fisgar uma entidade ou para `bobbing` ao chegar à água. Quando a entidade se solta, o anzol volta ao estado de voo. `player` só aparece se o jogador que está pescando ainda estiver nesse mundo. Lançar o anzol, recolher a linha e continuar boiando não geram avisos. Todos os campos são somente leitura e não é possível cancelar a mudança. A chamada é pulada se os plugins não tiverem mais tempo nesse tick, e a mudança não é avisada de novo.

`"fishing_hook_progress"` informa uma mudança enquanto `hook` boia na água. Leia `phase` como `FishingHookProgress`. Em `lured`, um peixe começa a se aproximar. Em `bite`, o jogador pode puxá-lo. Em `missed`, o peixe escapou. `ticks` é o novo contador, de 20 a 80 em `lured`, de 20 a 40 em `bite` e zero em `missed`. A chuva e a cobertura podem alterar a velocidade de aproximação. Os contadores param fora da água. A região do anzol recebe um aviso somente de leitura por mudança, com `player` apenas se o pescador continuar nesse mundo. Recolher a linha ou remover o anzol não dispara `missed`. Versões futuras podem acrescentar fases, então ignore os valores que você não conhece.

`"thrown_egg_hatch"` (API 1.127) é disparado uma vez depois que um ovo arremessado atinge algo, também quando vem de um ejetor ou quando o sorteio deu zero. Não é disparado se o impacto for cancelado ou se um bloco absorver o ovo. Ovos que chocam como blocos, como os de tartaruga e de farejador, não fazem parte. Chame `entity_snapshot` com `projectile` para ler o ovo no momento do impacto. `shooter` pode estar ausente. `rolled` é quantas galinhas o ovo sorteou, de 0 a 4. Com `world_write`, você pode definir `count` de 0 a 4, mesmo se o sorteio deu zero, e `kind` como um tipo de mob que possa ser invocado ali. Os mobs são filhotes se o tipo tiver idade. Cancelar impede todos os nascimentos. Cada mob ainda precisa de espaço e passa por `"entity_spawn"` com `SPAWN_REASON_OTHER` em `reason`.

Cancele `"projectile_prepare"` para impedir a salva inteira antes de gastar munição ou durabilidade. Se o servidor pular uma verificação que tem um ouvinte, o uso também será recusado. Na besta, `phase` vale `load` antes de retirar a munição e `launch` antes do disparo. Os demais projéteis usam `launch`. Se cancelar `launch`, a besta continua carregada. Só o arco informa a força do disparo em `power`, de 0,1 a 1. O olho do End faz a consulta antes de buscar uma fortaleza, mesmo que não encontre nenhuma. Recolher a linha e usar Correnteza não disparam esse evento.

`"projectile_fired"` informa cada projétil aceito pelo mundo antes dos encantamentos de geração. Compare `projectile` em `"projectile_hit"`. Os dois eventos só se aplicam a usos por jogadores, incluindo tridentes arremessados, foguetes lançados à mão e olhos do End.

Todos os projéteis de uma salva têm o mesmo número positivo `shot` na conexão atual do jogador. O `index` começa em 0, inclusive para um disparo único. Projéteis cancelados ou recusados deixam lacunas. O servidor pode pular a notificação se o orçamento do jogador acabar ou se o evento for grande demais. Não use essas notificações para contar munição.

Os dois eventos informam a mão usada em `hand` e a pilha completa antes do uso em `item`, com os dados personalizados e toda a carga da besta. Em um arremesso, é o item que o jogador tinha na mão. Quando presente, `ammo` contém a pilha escolhida antes da retirada, o primeiro projétil carregado antes de disparar a besta ou a flecha ou o foguete que saiu da arma. Use `Filter.Weapon` para o item na mão e `Filter.Stack` para a munição separada. Em ambos os manipuladores, `inventory_set` no inventário do jogador retorna `STATUS_CONFLICT`. Isso também vale para os serviços e eventos personalizados que qualquer um dos dois manipuladores chamar.

`"projectile_launch"` é disparado antes de um jogador lançar uma flecha, um foguete com uma besta, uma poção arremessável, uma pérola do End, uma bola de neve, uma bola de gelo, um ovo, um frasco de experiência, uma carga de vento ou um anzol. Você pode cancelar cada disparo separadamente. O cancelamento impede que o projétil apareça e evita os efeitos de encantamentos ativados nesse momento. O uso do item ainda conta, inclusive o consumo do item e o desgaste da arma. Com um arco ou uma besta, `"entity_shoot"` vem primeiro. Se você cancelar esse evento, o projétil não sai e a arma não se desgasta, e nem `"projectile_launch"` nem `"projectile_fired"` vêm depois.

Ao lançar a vara, `fishing_max_distance` indica o mais longe que o anzol pode ficar de seu dono, em blocos. O valor inicial é 32. Um handler só pode alterá-lo ao lançar a vara, para um valor acima de 0 e até 512, e não pode apagá-lo. No limite exato, o anzol continua preso. A distância é verificada novamente no próximo tick ou ao recolher a linha. Os clientes só mostram um anzol a até cerca de 64 blocos do jogador, e a linha acaba quando o chunk do anzol é descarregado. Para uma linha mais longa, mantenha esse chunk carregado.

`shooter` é o handle do jogador como entidade. O handle `projectile` só tem um instantâneo quando a entidade entra no mundo. O anzol não tem `item`. É possível alterar `velocity`, em blocos por tick, com cada componente de -10 a 10, e desde a API 1.78 também `fishing_max_distance`. Tridentes arremessados, olhos de ender, disparos de criaturas, ejetores, foguetes usados à mão, invocações, transferências e carregamentos de entidades não disparam o evento.

Valem os limites de tempo habituais por cliente. Se o tempo se esgotar e um manipulador que poderia cancelar o disparo for ignorado, o servidor pode impedir o lançamento. O uso do item ainda conta. Durante este evento, `inventory_set` retorna `STATUS_CONFLICT` para o inventário do jogador do evento. Agende as alterações no inventário para depois da ação.

`"portal_use"` é disparado uma vez quando um jogador ou outra entidade está prestes a atravessar um portal do Nether, um portal do End ou um portal de passagem do End, ou quando um jogador clica em um deles no modo espectador. Ele ocorre antes de a saída ser construída, então cancelar não deixa nenhum portal, plataforma do End nem saída nova. Depois de um cancelamento, um jogador que entrou andando precisa sair do portal e esperar 10 ticks para tentar de novo. As outras entidades precisam ficar fora por 300 ticks; barcos, carrinhos de mina e mobs montados por um jogador, por 10; e projéteis, por 2. O que monta uma entidade vai junto sem um evento próprio, inclusive jogadores. Para mandar o jogador a outro lugar, cancele e chame `player_teleport`, que encerra a viagem. Para outra entidade, cancele e chame `entity_teleport`. Use `"player_teleport"` com a causa `portal` quando precisar da saída exata. Os créditos finais e as viagens bloqueadas pela regra `allow_entering_nether_using_portals` não o disparam.

Um manipulador também pode mudar `to` e `at` quando um jogador ou outra entidade atravessa um portal do Nether, e quando um jogador atravessa um do End. Um portal do Nether procura então uma saída lá, e um do End leva o jogador a esse lugar exato. Nos outros casos a mudança retorna `denied`. Uma entidade que não é um jogador não pode ser levada dentro do mundo em que está, e fica onde está.

Desde a API 1.115, `entry` (um `BlockPos`) é o bloco do portal em `from` que iniciou a viagem. Para um espectador, é o bloco em que ele clicou.

Desde a API 1.125, uma viagem por uma passagem do End tem mais três campos. `gateway_exact` indica se a passagem leva direto ao bloco de saída salvo, e `gateway_link` é esse bloco, se houver. Sem `gateway_exact`, o viajante pode chegar a um ponto próximo. Com `world_write`, defina `gateway_destination` com as coordenadas exatas do mesmo mundo onde esta viagem deve terminar. O servidor então não procura nem constrói uma saída e mantém o vínculo. O lugar precisa estar na mesma região da viagem, senão a chamada retorna `out_of_region`, e em um chunk carregado com suas entidades, senão retorna `not_found`. Para um lugar mais distante, cancele e chame `player_teleport` ou `entity_teleport`. Limpe o campo para usar a chegada normal. O cancelamento continua tendo prioridade, e para jogadores `player_teleport` vem em seguida como de costume.

Desde a API 1.164, `"portal_exit"` é disparado uma vez para a entidade que atravessa um portal do Nether, um portal do End ou um portal de passagem do End. Isso ocorre após `"portal_use"` e as mudanças de `"player_teleport"`, quando o servidor já definiu o ponto de chegada e a velocidade, antes de aplicá-los. A viagem ainda pode falhar. Passageiros, entidades que a seguem e jogadores que a observam não recebem um evento separado. Comandos e o teletransporte posterior do dono de uma pérola do End também não disparam o evento.

`entity` é a entidade que viaja no mundo `from`. O filtro seleciona essa entidade. Se não for um jogador, leia com `entity_snapshot`. O NBT dela não pode ser lido aqui e, a caminho de outro mundo, as outras chamadas retornam `stale_handle`. Para ler ou mudar a própria entidade, use `portal_use`. O que está montado nela ainda está em `from`. `portal` mantém a rota original (`nether`, `end` ou `gateway`). `to` e `destination` indicam o mundo e as coordenadas finais. `before` é o movimento usado no cálculo. Para um jogador, o servidor usa o último movimento que conhece. Um veículo pode usar o de quem o conduz. Esse valor pode diferir da velocidade armazenada. `proposed` é a velocidade absoluta habitual após a mudança de direção ou a redefinição da velocidade. Pode passar do que `velocity` aceita.

Com `world_write`, defina `velocity` para esta viagem em blocos por tick. Cada componente deve ser finito e ficar entre -10 e 10, inclusive. O campo começa ausente. Mesmo que você atribua a ele o valor de `proposed`, a velocidade passa a ser absoluta. Se remover o campo, o servidor e o cliente mantêm o movimento habitual, incluindo os sinalizadores relativos. O evento não pode ser cancelado. Para impedir a viagem antes da construção da saída, cancele `portal_use`. A velocidade se aplica só na passagem. As entidades que precisam ficar paradas continuam sujeitas a essa regra. A física pode mudar a velocidade em seguida.

Os impactos, os danos, as curas e as viagens de entidades disparam na thread do servidor, um de cada vez. Dentro de uma região, seguem a ordem dos ticks das entidades. Não dependa da ordem entre regiões.

Os manipuladores de `"entity_damage"` e `"entity_heal"` rodam no meio do tick, então os lentos o deixam mais longo. No turno de uma criatura, os manipuladores leem os jogadores como estavam no começo do tick, mas os inventários e o NBT deles, e as outras entidades do mundo dela, como estão agora. Esse NBT não inclui o que um jogador monta nem as pérolas de ender dele. A criatura é a única cujo NBT eles podem ler. O que um manipulador muda é aplicado depois do turno. Até lá, os outros manipuladores veem a mudança no inventário de um jogador, mas não no NBT. O jogador atingido tem o que um manipulador lhe dá durante o resto do golpe, então um totem colocado na mão o salva.

`"entity_effect_tick"` é disparado logo antes de um efeito ativo agir sobre um jogador, um mob ou um suporte de armaduras, mesmo que a ação não mude nada, como uma cura com a vida cheia. `regeneration`, `poison` e `wither` agem em seus intervalos. `hunger`, `absorption`, `bad_omen` e `freezing` agem a cada tick, e `raid_omen` uma única vez, quando resta um tick. `instant_health`, `instant_damage` e `saturation` agem a cada tick enquanto estão ativos. Outros efeitos nunca disparam o evento, nem a dose imediata de uma poção. Cancele para evitar a ação. A contagem continua, então o efeito pode expirar ou dar lugar a um mais fraco. Sem a ação, `absorption` permanece depois que seus corações acabam, `bad_omen` não vira `raid_omen`, e `raid_omen` termina sem invasão. `duration` indica os ticks restantes antes da ação, ou -1 se o efeito for infinito. `player` aparece apenas para jogadores. As outras mudanças que o handler pede são aplicadas depois da ação. No turno de um mob, os handlers leem os jogadores como estavam no início do tick. O handler não consegue ler o NBT de um suporte de armaduras: `entity_nbt_read` retorna `unsupported`. Mantenha os handlers curtos. Sem um filtro de entidades, ele recebe todos os tipos de seres vivos. Qualquer tipo de mob que ele receba mantém os mobs na thread principal do servidor, então informe só os tipos de que precisa. Um filtro só com jogadores não tem custo para os mobs.

`"effect_apply"` é disparado uma vez por efeito e alvo ao consumir itens, com poções arremessáveis, com nuvens de efeito em área (inclusive as de poções prolongadas) e quando uma flecha com efeito atinge um jogador ou uma criatura. `cause` vale `drink`, `consume`, `splash`, `cloud` ou `arrow`. `potion` distingue `minecraft:swiftness`, `minecraft:long_swiftness` e `minecraft:strong_swiftness`, mesmo que todas concedam velocidade. Uma mistura personalizada pode não ter poção base. Em doses do tipo `cloud`, `cloud_uuid` identifica a nuvem e `source_uuid` identifica o dono, quando conhecido. Se o bônus deve valer só uma vez por nuvem, registre em conjunto a nuvem, o alvo e o efeito. Duas nuvens podem ter o mesmo dono.

`"player_effect_removed"` dispara quando um efeito de um jogador termina: a última camada expirou, um comando o limpou ou um item o removeu. Chega na próxima barreira de plugins, na ordem dos pacotes, e não pode ser cancelado. Uma camada oculta que volta a ficar ativa, a limpeza silenciosa na morte e a desconexão não geram o evento. Confira `active_again` antes de parar um temporizador, caso o mesmo tipo possa ter sido aplicado de novo.

`"player_effect_end"` conta o mesmo com o que restava do efeito e por que ele acabou, e também avisa dos efeitos que se vão com a morte de um jogador.

Use `"player_effect_give"` para proteger jogadores dos efeitos de um sinalizador, um comando ou uma criatura. Um sinalizador e um canalizador dão os seus repetidamente a todos que alcançam, e um casco de tartaruga em cada tick, então mantenha o handler curto. Com `"player_effect_expire"` você pode manter um efeito que se esgotou. Para criaturas e suportes de armadura, `"mob_effect_give"` chega antes que um comando lhes dê um efeito, e `"mob_effect_end"` antes que um se esgote ou um comando o tire, e quando morrem com ele.

Em `"player_equipment_changed"`, recalcule os bônus a partir de `after`, inclusive quando `initial` for verdadeiro. Os slots omitidos estão vazios. Se `unavailable` for verdadeiro, descarte os bônus em cache e aguarde um novo retrato. Com `world_write`, chame `ctx.player_equipment_effects(player, revision, rows)` no mesmo manipulador. Se o capacete em `head` atender aos requisitos, codifique `{"minecraft:night_vision":0}` como composto NBT. Envie o conjunto completo de até oito efeitos aceitos ou um composto vazio para removê-los. Os efeitos normais do mesmo tipo têm prioridade.

Use `calcite.item_stats` para combinar até 64 fontes por estatística. Dê uma chave distinta a cada slot e bônus de conjunto. O plugin implementa o comportamento sem criar atributos do Minecraft. Para outras ações, `calcite.item_triggers.first_trigger` retorna o índice da primeira regra correspondente a um evento. A função não executa a ação nem combina eventos distintos.

Conte peças em espaços distintos com `calcite.equipment.set_count`. Combine bônus com `Bonuses.offer` e chame `apply` uma vez. Após uma chamada ignorada, pode chegar um novo estado inicial. Recrie o estado sem dar recompensas. Use os dados do jogador e do equipamento aqui e agende consultas a outras criaturas separadamente. Mantenha uma tabela `calcite.item_cooldowns.Cooldowns` por jogador na região dele, com até 64 grupos em recarga. Descarte-a ao sair ou reiniciar o relógio.

`drink` identifica os efeitos de `minecraft:potion_contents`. `consume` identifica as entradas `minecraft:apply_effects` de `minecraft:consumable.on_consume_effects` quando o grupo passa pelo teste de probabilidade. O mesmo item pode ativar ambos. Cancelar um efeito não afeta os demais do grupo. Os efeitos de totens são tratados separadamente. `consume` também inclui o ensopado suspeito e os frascos sombrios. Cancelar um efeito ainda consome o item.

`flags` tem os mesmos bits de `entity_add_effect`: 1 para ambiente, 2 para partículas e 4 para o ícone. Em um efeito instantâneo, não pode ser alterado.

Antes de prolongar uma dose, leia `current_duration`, `current_amplifier` e `current_flags`. Esses campos de somente leitura descrevem o efeito ativo do mesmo tipo sem as camadas ocultas. Os três ficam ausentes se o alvo não tiver esse efeito. A duração -1 é infinita. Todas as doses de uma flecha com efeito veem os mesmos efeitos iniciais.

Defina `duration` após o ajuste do jogo como um número positivo de ticks ou `-1` para duração infinita. Quando `instant` for verdadeiro, só será possível alterar `amplifier`. O cancelamento ignora apenas essa dose. O jogo continua cuidando do frasco, da nuvem e dos outros alvos. Para impedir o consumo da poção, cancele `"item_consumed"` antes. As regras de combinação e imunidade continuam valendo. Cancelar preserva o dano e o empurrão da flecha. Comandos e flechas espectrais não disparam esse evento.

### Mundo {#world}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"chunk_load"` | não | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | não | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | não | `request`, `world`, `chunks` |
| `"structure_placed"` | não | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | não | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | sim | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | sim | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | não | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | não | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | sim | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | sim | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | não | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | sim | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | não | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | sim | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | não | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | sim | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | sim | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | sim | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | sim | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | sim | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | sim | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | sim | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | sim | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | sim | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | sim | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | sim | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | sim | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | sim | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | sim | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | sim | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | sim | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | sim | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | não | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | não | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | sim | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | sim | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | não | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | sim | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | sim | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | sim | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | sim | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | sim | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | sim | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | não | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | não | `world`, `name`, `plugin` |
| `"world_unload"` | não | `world`, `name`, `plugin` |
| `"terrain_wanted"` | não | `plugin` |
| `"chunk_entities"` | não | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | sim | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | não | `map` |
| `"map_wanted"` | não | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | sim | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | sim | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | sim | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | sim | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | sim | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | sim | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | sim | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | sim | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | sim | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | sim | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | não | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | não | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | sim | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | não | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | sim | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | não | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | não | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | não | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | sim | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | sim | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | sim | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | sim | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | não | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | não | `rule`, `cause`, `before`, `after`, `world`? |

Só a instância do plugin que chamou [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) recebe `"terrain_result"` em uma chamada global posterior. Use `TerrainResult.read(e)` de `calcite.terrain`. Compare `request` com o número que você guardou. O handle `world` já pode ter expirado. Cada `TerrainReport` em `chunks` traz `x`, `z`, o `tick` do servidor em que o chunk foi verificado e o `status`. As linhas mantêm a ordem do pedido, inclusive as duplicatas. `tick` é o mesmo tempo que `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) indica que o terreno estava disponível naquele tick. `expired` (`TerrainStatus.Expired`) indica que o tempo de espera acabou. `closed` (`TerrainStatus.Closed`) indica que o mundo foi fechado. Mesmo que todas as linhas indiquem `ready`, os chunks podem ter ficado prontos em momentos diferentes. Confira de novo antes de usar. O relatório não mantém o chunk carregado nem garante que ele pertença à sua região ou que as entidades estejam prontas. Versões futuras podem adicionar mais estados, que chegam como `TerrainStatus.Other`.

`"structure_placed"` ocorre uma vez na região de `pos` quando `/place structure` termina em todos os chunks. Leia `calcite.structure_starts.StructurePlacement` com `StructurePlacement.read(e)`. A caixa de `min` a `max`, incluindo os limites, abrange as peças finais. Pode incluir espaços vazios e deixar de fora alterações além das peças. Falhas, colocações incompletas, outros comandos e a geração natural não disparam o evento. O comando não salva um início de estrutura.

`"brew_start"` é chamado uma vez quando o suporte usa combustível para começar um novo preparo. O valor inicial de `ticks` reflete a velocidade do combustível. Use um inteiro de 1 a 32767 para atualizar ao mesmo tempo o preparo e a barra de progresso. Um preparo salvo continua sem reiniciar. O suporte verifica as receitas novamente antes de `"brew"`.

`"brew"` é chamado uma vez na região do suporte quando o preparo termina. Consulte o mesmo espaço em `bottles`, `recipes` e `results`. Envie todo o composto `results` em uma única chamada. Não é possível incluir saídas em espaços vazios nem em garrafas sem resultado. Uma edição rejeitada mantém os últimos resultados válidos.

Cancelar preserva as garrafas e o ingrediente sem gerar sobras. O preparo já gastou o combustível. O suporte só pode recomeçar ou reabastecer quando uma garrafa ou o ingrediente mudar, as receitas ou o suporte forem recarregados ou o último ouvinte for removido. Trocar apenas o combustível não reinicia o preparo.

Para um plugin nativo ou Wasm chamado `kettle` e habilitado, salve este arquivo em `plugins/kettle/data/kettle/recipe/infusion.json` antes de iniciar o servidor. A receita usa qualquer `minecraft:potion` e um fragmento de ametista. Se a garrafa do espaço 0 corresponder à receita, `recipes["0"]` terá o ID `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Execute `/reload` depois de editar o arquivo. Se a recarga for bem-sucedida, um preparo em andamento mantém o tempo restante e verifica a receita atual ao terminar. Um suporte em pausa pode começar outro preparo se os ingredientes ainda corresponderem à receita e houver combustível. A recarga não altera as garrafas prontas.

`"block_form"` usa o orçamento do tick na região do bloco quando um bloco vai se formar sozinho: pedregulho, obsidiana, basalto e pedra a partir de lava, gelo quebradiço, gelo e camadas de neve pelo frio, e concreto a partir do seu pó. Defina `result` como o ID de outro estado de bloco para mudar o que se forma, como um minério em um gerador de pedregulho. Aceita qualquer estado, menos o de um líquido ou, quando pó de concreto endurece, o de um pó de concreto; esses falham com `bad_argument`. Cancelar deixa o bloco como está, sem o chiado, e o servidor pode perguntar de novo na próxima vez que o bloco for atualizado. A recusa de uma área protegida vem primeiro e não dispara nada. Blocos que um jogador, um mob, um comando ou um plugin coloca não o disparam, e por isso Passos Gelados, golens de neve e pó colocado direto na água também não. Blocos que o servidor termina ao carregar um chunk também não. Para o pó que um pistão empurrou, o servidor pergunta antes de colocá-lo, então `block_get` ainda encontra ali o pistão em movimento.

`"block_physics"` usa o orçamento do tick na região do bloco que reage, antes do manipulador de mudanças nos vizinhos. `source` é a posição que originou a notificação, mesmo quando ela é retransmitida. O cancelamento pula essa reação, sem desfazer a mudança na origem nem impedir atualizações de forma separadas.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` e `"fluid_flow"` usam o orçamento do tick na região do bloco, antes de ele mudar por conta própria. Cancelar deixa o bloco como está, e ele não solta nada. Se você mudar `state`, ele passa a ser esse estado. `cause` usa os números de [`world_guards_set`](api/world.md#world_guards_set). O fogo que se espalha dispara `"block_ignite"` e depois `"block_spread"`. Uma mudança feita por um plugin ou um comando não dispara nenhum deles, nem o que decorre de uma mudança ao lado. Enquanto um plugin escuta algum deles, os ticks aleatórios rodam em uma só thread.

`"structure_grow"`, `"portal_create"` e `"sponge_absorb"` são executados no orçamento do tick na região do bloco, antes que qualquer bloco de `states` mude. Um handler pode tirar blocos, mudar seus estados ou acrescentar outros, e o que sobra é o que muda. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` e `"sign_change"` também são executados ali, antes que o bloco ou o item mude. Enquanto um plugin escuta algum dos três primeiros, os ticks aleatórios são executados em uma única thread.

Cancelar `"tnt_prime"` mantém o bloco, então o TNT de uma área protegida sobrevive a um fogo ou a uma explosão ao lado. O fogo tenta de novo, e o evento é disparado a cada vez. O TNT que um jogador quebra some de qualquer forma. Nesse caso, cancelar só impede que ele seja aceso.

`"redstone_change"` usa o orçamento do tick na região do pó de redstone, antes que qualquer um dos dois avaliadores aplique uma mudança de potência. As alterações em `new_power` são limitadas ao intervalo de 0 a 15 e afetam o pó que recebe o sinal. Tudo o mais que a redstone liga e desliga dispara `"redstone_switch"` na região do bloco, antes de mudar. Um bloco que só fica ligado ou desligado permanece como está, a menos que `new_power` ainda seja o que ele teria, e placas de pressão, alvos, sensores de luz do dia e sensores de sculk aceitam o que for definido. Um baú com armadilha dá mesmo assim quantos o têm aberto. O evento não vem para ejetores, liberadores, funis, pistões, crafters nem toca-discos.

Um plugin com `whole_world` alcança nos dois os blocos e entidades de todos os mundos, e o NBT e os inventários dos jogadores. Quando uma entidade provoca um deles de outra forma que não com uma placa de pressão ou um fio de armadilha, como uma flecha em um botão de madeira ou uma ovelha que come grama, pode ser que os jogadores sejam as únicas entidades que ele pode ler. Nesse caso `entities_in_box` devolve `wrong_phase` e a leitura pelo identificador, `stale_handle`, e o NBT dos jogadores não inclui o que eles montam nem as pérolas de ender deles.

`"weather_change"` roda na instância global com o orçamento de tick do servidor antes de a chuva ou o trovão mudar pelo ciclo do clima, por um comando, pelas configurações de mundo de um plugin ou pelo sono. Cancelar mantém os indicadores anteriores; o ciclo natural ainda avança seus temporizadores e consome os mesmos valores aleatórios. `raining` e `thundering` podem ser editados. Mudanças só nos temporizadores não disparam o evento.

`"rule_change"` e `"time_skip"` rodam na instância global com o orçamento de tick do servidor, antes que a regra ou o relógio mude. O que um plugin muda por conta própria dispara quando o tick termina. `"game_event"` e `"fluid_change"` são executados no orçamento do tick na região do bloco. `"game_event"` dispara a quase cada passo e cada bloco que muda, então olhe primeiro para `event`. `"chunk_view"` dispara no fim de um tick para cada jogador cujos chunks mudaram nele. `"chunk_entities"` dispara quando as entidades salvas de um chunk estão no mundo, e de novo antes que sejam salvas e saiam dele.

`"raid_change"`, `"border_change"`, `"structure_locate"` e `"difficulty_change"` rodam na instância global com o orçamento de tick do servidor. Uma invasão só pode ser impedida em seu `trigger`, e uma borda em `size` e `center`. O que um plugin muda por conta própria, de uma borda ou da dificuldade, dispara quando a chamada termina, então a borda que ele lê logo depois ainda é a que definiu. `"structure_locate"` é para comandos, golfinhos e olhos de ender, não para o que um plugin procura por conta própria. A busca segura o servidor, e `found` responde sem ela.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` e `"block_ring"` são executados no orçamento do tick na região do bloco, antes que algo aconteça. `"block_destroy"` é para blocos que quebram sozinhos ou por um comando; um jogador que minera um dispara `"block_break"`. `"map_ready"` e `"map_wanted"` rodam na instância global no fim de um tick. `"map_wanted"` só dispara para mapas que um plugin disse que desenha, com `map_change`.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` e `"block_shear"` rodam com o orçamento de tick na região do bloco, antes que algo aconteça. `"block_hears"` pode vir muitas vezes por tick perto de um sensor, então faça pouco nele. Ele começa com se o bloco ouviria o evento, e `hears` muda isso nos dois sentidos, mas uma parede de lã ainda o barra. `"beacon_effect"` dispara para cada jogador ao alcance e cada efeito. `"lock_check"` não dispara para o que um plugin abre.

`"block_act"` e `"block_crack"` rodam no orçamento do tick na região do bloco. `"block_can_build"` dispara sempre que alguém tenta colocar um bloco, antes de `"block_place"`, e com `allowed` um manipulador pode deixá-lo onde o servidor diz que não cabe, ou o contrário. `"block_crack"` chega várias vezes enquanto um bloco é minerado, então faça pouco nele. `"spawn_change"` roda na instância global depois que o ponto mudou de lugar.

`"world_load"` e `"world_unload"` rodam na instância global com o orçamento de tick do servidor, quando a chamada que abriu ou fechou o mundo termina, também para o plugin que fez isso. Eles disparam para os mundos que os plugins abrem e fecham enquanto o servidor funciona, não para os do próprio servidor quando ele inicia e para. Para um mundo fechado antes que `"world_load"` pudesse disparar, nenhum dos dois dispara. Em `"world_unload"` o mundo não existe mais, então use `name`: `world_name` ainda responde para `world`, e nada mais responde.

`/weather` altera o clima compartilhado e informa o Overworld. Se for cancelado, o comando falha sem mensagem de sucesso e `execute store success` grava `0`. Se um handler trocar tempo limpo com duração definida por chuva ou trovão, o novo clima usa a duração solicitada.

A API 1.23 acrescenta `"world_state_change"` e `"game_rule_change"`, que contam a um plugin o que mudou em vez de consultá-lo antes. `"world_state_change"` dispara quando a hora de um mundo é movida, seu relógio começa ou para, ou seu clima, dificuldade, PvP ou surgimento de mobs muda, seja qual for o motivo. `what` é uma constante `WORLD_STATE_FIELD_` e diz como ler `before` e `after`. `cause` é uma constante `STATE_CAUSE_`: um comando, o sono, o ciclo do clima, um plugin, os menus de um operador, o servidor de gerenciamento ou um teste do jogo. Um comando que alcança vários mundos gera um evento para cada um.

Os dois rodam na instância global na próxima barreira de plugins, na ordem em que as coisas mudaram. Um plugin que já gastou seu orçamento do tick os recebe em um tick posterior. Mudanças na mesma coisa nesse intervalo chegam como um único evento, ou como nenhum se tudo terminar como estava. A passagem do tempo, uma regra definida com o valor que já tem e um mundo que carrega ou descarrega não os disparam. `/gamerule pvp false` dispara `"game_rule_change"` pela regra e `"world_state_change"` por cada mundo sem uma configuração própria de PvP. Um handler pode devolver um valor ao que era, o que chega como outro evento um tick depois. Um mundo criado por um plugin tem seus próprios `pvp` e `spawn_mobs`, definidos com `/gamerule` nele. A partir da API 1.193 o evento traz então esse mundo em `world`. O campo é omitido quando a regra é do servidor. Um plugin que não lê `world` entende essa mudança como uma do servidor, embora os outros mundos mantenham seu valor: `world_game_rule` diz o que cada mundo tem.

O evento `"piston_move"` roda na região do pistão antes de ele estender ou retrair. `blocks` lista as posições originais dos blocos que o pistão empurraria ou puxaria, não dos que quebraria. A API 1.5 adiciona `destroyed`, os blocos que o movimento quebraria, e `affected`, cada posição que o movimento mudaria: o pistão, a cabeça dele, onde cada bloco movido começa e termina e cada bloco quebrado, uma vez cada. Quando um pistão grudento retrai enquanto um bloco duas posições à frente ainda está sendo empurrado na mesma direção, por ele ou por outro pistão, `affected` também tem essa posição, onde o bloco para. Se o que o pistão puxaria muda entre o evento e o movimento, de modo que o movimento mudaria uma posição que `affected` não lista, só a cabeça volta. Blocos que as atualizações de bloco do movimento mudam depois, como uma tocha que fica sem apoio, não são listados. Um plugin de proteção confere `affected`, para que um pistão fora de uma área protegida não consiga empurrar um bloco para dentro dela. Cancelar o evento impede o movimento.

### Servidor {#server}

| Evento | Cancelável | Campos |
| --- | --- | --- |
| `"player_initial_spawn"` | sim | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | sim | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | não | `tick` |
| `"tick_end"` | não | `tick`, `took`, `left` |
| `"experience_orb_rules"` | não | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | não | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | não | |
| `"server_started"` | não | `game_port`? |
| `"server_stopping"` | não | |
| `"restart_handoff"` | não | |
| `"autosave"` | não | `world`? |
| `"whitelist_toggled"` | não | `on` |
| `"whitelist_change"` | sim | `name`, `uuid`, `add` |
| `"query"` | não | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | não | `lines` |
| `"plugin_enabled"` | não | `plugin` |
| `"plugin_broadcast"` | sim | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | não | `plugin`, `reason` |
| `"service_change"` | não | `plugin`, `name`, `version`, `reason` |

Os dois eventos ocorrem na instância global antes de o jogador aparecer online. Use `player` apenas para verificar permissões. Em `"player_initial_spawn"`, escolha um local seguro com `world` e `at` antes do carregamento dos chunks. O servidor verifica as regras de entrada do novo destino, mas não o chão. Em `"player_admission"`, o destino já está definido. Consulte `server_players` para confirmar se ainda há vagas. Cancelar qualquer evento desconecta o jogador com `reason`.

Estes rodam na instância global. `"tick_end"` também roda em cada região: um handler com `GlobalCtx` recebe uma chamada por tick, um com `RegionCtx`, uma por região ativa, e um com `u64`, todas.

Depois da fase dos mundos e antes da barreira, `"tick_end"` roda uma vez por região ativa, na ordem das dimensões e depois por ID de região. Por último, roda uma vez na instância global. Tickets de simulação podem manter uma região ativa sem jogadores. Sem regiões, só ocorre a chamada global. Com a simulação congelada, o mesmo horário do jogo pode se repetir. O evento não dispara durante a preparação dos mundos nem quando o servidor vazio está em pausa. As chamadas compartilham o orçamento restante do tick. Um handler não pode alterar `tick`, cancelar esse evento ou dispará-lo de forma recursiva. `took` e `left` são lidos uma vez, antes da primeira chamada do tick.

Desde a API 1.121, `ctx.server_ticking_worlds()` retorna `true` enquanto o servidor está no meio do tick de um mundo, inclusive nos serviços chamados nesse período. Pode ser um mundo diferente daquele da sua chamada. Ticks congelados e mundos sem jogadores também contam. Em `tick_start` e `tick_end`, retorna `false`, e também sempre que um servidor vazio está pausado. O resultado pode variar até para o mesmo evento, então consulte em cada chamada. Para um mob, `entity_effect_tick` ocorre durante o tick do mundo. Para um jogador, ocorre mais tarde, quando o servidor processa as conexões. O que atinge outra região também ocorre mais tarde e vê `false`. A consulta não exige permissão nem altera o acesso às regiões.

`"experience_orb_rules"` é disparado uma vez por tick na instância global, antes de `"tick_start"`, e vale para todos os mundos. Os quatro campos editáveis começam cada tick com os valores do Vanilla. Um valor fora do intervalo dá `bad_argument` e não muda nada. `merge_distance` é a quantos blocos além de cada lado da sua caixa delimitadora um orbe procura outros para se juntar (de 0 a 8, padrão 0,5). Ele procura a cada 20 ticks, inclusive através de paredes. Com `combine_values`, orbes de qualquer valor se juntam em um só com o total, até 32.767 pontos de experiência. Remendo e `"player_experience_gain"` veem então esse total como um único orbe. Se o total for maior, continuam valendo as regras do Vanilla. `pickup_limit` é quantos dos orbes em que toca um jogador coleta de uma vez (de 1 a 1.024, padrão 1). Cada orbe de uma pilha conta e passa por Remendo separadamente. `pickup_delay` é a espera em ticks até a próxima coleta (de 0 a 20, padrão 2). Com 0, o jogador pode coletar de várias pilhas até o limite. Com uma espera maior, só coleta da primeira pilha.

`"server_started"` dispara uma vez ao concluir a inicialização. `"server_stopping"` dispara antes de descarregar os plugins e antes do salvamento final, tanto na parada normal quanto no encerramento com transferência de jogadores. Uma reinicialização a quente dispara `"restart_handoff"` no lugar dele, quando o servidor já não executa ticks e antes de salvar, então o que um manipulador muda em mundos e inventários é salvo e passa para o processo novo. Se a reinicialização falhar depois disso, o servidor continua rodando, e um plugin com `whole_world` tem a função `@on_reload` chamada com a própria versão. Os manipuladores desses dois eventos rodam do último plugin carregado para o primeiro. `"player_quit"` não dispara para os jogadores conectados quando o servidor para, com ou sem transferência, então salve também em `"server_stopping"` ou em `on_unload` o que você guarda deles. Em `"server_stopping"`, um plugin pode ler blocos, as últimas linhas das edições dele e as últimas mudanças que observa, mas uma edição que ele coloca na fila ali nunca começa. Os três eventos usam a instância global, e cada manipulador tem os mesmos 5 segundos que `on_load`. `game_port` é a porta em que os clientes Java se conectam, e só está presente quando o servidor usa o provedor de identidade local dele e conhece a porta.

`"chunk_load"` dispara quando um chunk com região proprietária fica completo pela primeira vez. `generated` é verdadeiro para terreno recém-gerado e falso para um chunk lido do disco. `"chunk_unload"` dispara antes de descartar um chunk que já esteve completo durante o jogo, não ao apenas perder esse estado nem no desligamento. Os dois handlers recebem `world` e `chunk`, podem consultar o chunk durante a chamada e usam o orçamento de tick da região proprietária. Chunks sem região (`GLOBAL`) não disparam nenhum dos dois eventos. Sem assinantes, o processamento não muda; a reprodução mantém a ordem das chamadas. Nos dois é possível buscar jogadores, mas a maioria das outras chamadas sobre um jogador falha com `out_of_region`, mesmo que ele esteja na região do chunk.

Chunks carregados antes da primeira atribuição de regiões, incluindo carregamentos forçados salvos, não disparam `chunk_load`. O handle `chunk` do evento só vale durante a chamada; os retornados por `chunk_at` continuam válidos entre chamadas. Durante `chunk_unload`, é possível consultar o chunk que será descarregado, mas escritas nele retornam `not_found`.

`"autosave"` é disparado antes de um salvamento programado e quando o servidor pausa por estar vazio. Não ocorre no salvamento manual nem no desligamento. Um plugin com `follows = "paper"` também o recebe com `/save-all`, e com `world` para um único mundo que outro plugin desse tipo salva. Registros persistentes gravados com a capacidade `persistence` entram nesse salvamento. `"datapack_reload"` ocorre após um `/reload` ou uma mudança de seleção de pacotes bem-sucedida. São notificações globais. Permitem consultar mundos e jogadores, compartilham o orçamento do tick atual e não podem ser canceladas.

`"whitelist_toggled"` e `"whitelist_change"` só disparam quando algo muda: não por um jogador que já está na lista de permissões, nem quando ela é ativada duas vezes.

`"log_lines"` informa a um plugin com a capacidade `server_log` o que diz o log do servidor, como precisa um que mostra o console em um chat fora do jogo. `lines` tem tudo o que uma volta do loop do servidor escreveu, então chega um pouco depois daquilo de que fala. `plugin` diz de quem é uma linha, e um plugin também recebe as próprias. As linhas que surgem deste evento não são comunicadas de novo, nem ao plugin que as escreveu nem a outro. O log pode conter dados privados, como os endereços dos jogadores e senhas em comandos, então peça a capacidade só se precisar dela.

Um plugin recebe `"plugin_enabled"` quando outro termina de carregar depois dele. O manipulador global recebe o ID em `plugin`. Avisos anteriores não são repetidos. Declare as dependências obrigatórias no manifesto. Se uma dependência exportar um serviço, use [`service_lookup`](services.md) com `messaging` durante o carregamento para conferir a versão necessária.

Uma recarga confirmada envia `"plugin_disabled"` com `reload` em `reason` e depois `"plugin_enabled"`. Se o carregamento ou a substituição for recusado, não haverá aviso de ativação nem de recarga. Quando uma falha desativa um plugin, `budget` indica que o tempo ou o combustível acabou e `faults` indica um pânico ou um retorno de erro. O aviso chega fora da chamada que falhou, no próximo tick ou antes de recarregar ou encerrar. Falhas nos ouvintes aguardam o fim do aviso atual. O encerramento definitivo segue a ordem inversa e só envia `unload` a ouvintes ainda ativos. Uma transferência reversível não envia avisos de descarregamento.

Com `events` e `messaging`, o plugin recebe `"service_change"` uma vez por serviço, na ordem de exportação, após o aviso do plugin correspondente. Só recebe alterações de outros plugins após a inscrição. `export` adiciona um registro. Os outros motivos removem um registro. Uma recarga bem-sucedida informa primeiro as exportações antigas com `reload` e depois as novas com `export`, mesmo que o identificador seja mantido. Uma substituição malsucedida não gera aviso. Se o tempo de um ouvinte acabar, no próximo tick o servidor tenta de novo apenas as prioridades ignoradas antes de enviar as alterações mais recentes. No desligamento, o serviço já está indisponível quando chega o aviso `unload`.

Disparados hoje: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_initial_spawn"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. O servidor ainda não dispara os outros eventos.
