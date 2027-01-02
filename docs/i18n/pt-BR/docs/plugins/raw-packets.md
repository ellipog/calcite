---
title: Pacotes brutos e clientes com mods
description: Como interceptar os pacotes que um cliente envia e recebe, canais de payload personalizado, tarefas de configuração e o remapeamento de registros para clientes com mods.
---

# Pacotes brutos e clientes com mods

Estas chamadas trabalham na conexão de um cliente antes do tick e fora dele: os pacotes que o cliente envia e os que ele recebe, os payloads personalizados, as tarefas de configuração que rodam antes de um jogador entrar e os IDs que um cliente recebe. Ports para o servidor de mods de cliente as usam para detectar um mod, verificar sua versão e sincronizar seus registros. As chamadas de pacotes brutos nomeiam os pacotes pelo número deles em uma versão de protocolo, então um plugin que as usa fica preso a essa versão. Sem nada registrado, a rede se comporta exatamente como a do vanilla.

## Exemplo {#example}

Um cliente que anuncia `hello_mod:version` deve devolver o byte de versão do servidor no mesmo canal. Os outros podem entrar diretamente.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

O plugin solicita `modded_clients` em `plugin.toml`. Com `require-trusted-plugins=true`, o operador também precisa concedê-la em `plugins/capabilities.toml`.

Passe os bytes originais de `Part.part_call` para `NetPayload.from_input(ctx, data)` ou leia os dados do host com `NetPayload.read(ctx)`. Os mesmos bytes podem representar uma lista de canais ou uma resposta. Use `current_connection()` apenas durante a chamada de rede.

## O escopo net {#the-net-scope}

As chamadas de pacote, de tarefa de configuração e de payload personalizado rodam no escopo net, com um `NetCtx`, na thread de rede enquanto ela trata a conexão. Elas ficam fora de todas as regiões: uma chamada cuja referência não lista o escopo net, como qualquer chamada de blocos ou inventário, falha com `wrong_scope`. As buscas de jogadores funcionam, sobre os jogadores online no início do tick.

Uma chamada de pacote de um plugin com `whole_world` também pode ler as entidades de todos os mundos: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `world_entities`, `player_entity`, e `entity_act` com `get_data`, `get_state` ou `get_synced`. Para qualquer outro plugin, elas falham com `wrong_scope`. A chamada lê uma entidade como ela está quando a chamada roda, embora o snapshot de um jogador seja do início do tick, e não pode mudar nada. Para que todas as entidades estejam no lugar nessa hora, um pacote que o servidor envia no estado play espera, se um plugin assim o intercepta, até o servidor descarregar as conexões da próxima vez, no mesmo tick. Tudo o que é enviado depois a essa conexão espera atrás dele. A entidade pode ter mudado desde que o pacote foi criado, ou não existir mais.

Em uma chamada net, o handle `Connection { raw: 0x0900000000000000 }` nomeia a conexão a que a chamada se refere. O próprio handle ativo dela também funciona. Qualquer outra conexão falha com `stale_handle`.

Substituições, envios, tarefas concluídas e remapeamentos são reunidos durante a chamada e aplicados à conexão quando ela retorna. Se a chamada retornar um status negativo ou parar com uma falha (fault), nada disso é aplicado, e o cliente de uma tarefa de configuração é recusado.

Uma chamada net roda para cada pacote que o cliente dela envia. Ela usa o orçamento para clientes do plugin em vez do orçamento do tick, e só é uma falha se ela sozinha passar do orçamento do tick. O tempo dela conta para o que esse cliente pode levar no tick, e assim que as chamadas dele passam disso, os outros pacotes do cliente esperam, em ordem, por um tick posterior: veja [Enxurradas](events.md#floods). Uma chamada para um pacote que o servidor envia tem um [orçamento](#budget) próprio.

## Capacidades e recursos {#capabilities-and-features}

| Chamadas | Capacidade | Recurso |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` não precisa de capacidade. A [referência](../../../../../docs/plugins/api/net.md) (em inglês) indica a capacidade de cada chamada de conexão e de frame que um tradutor de protocolo usa.

Com `require-trusted-plugins=true`, nenhuma das duas capacidades é concedida mediante solicitação. Uma chamada sem sua capacidade falha com `missing_capability`. O host só oferece o recurso `raw_packets` a um plugin cujo `plugin.toml` liste os protocolos para os quais ele foi feito, então, sem essa lista, as chamadas de pacotes brutos falham com `unsupported`.

## IDs de pacote e versões de protocolo {#packet-ids-and-protocol-versions}

Um ID de pacote é o número do pacote na lista de pacotes do seu estado de protocolo, e os números mudam entre versões do Minecraft: o mesmo ID nomeia um pacote diferente em outra versão. O Calcite fala o protocolo 779, Minecraft 26.4.1. Um plugin que lê, substitui ou monta pacotes lista os protocolos que trata:

```toml
protocol = [779]
```

O host verifica essa lista no carregamento: um plugin cuja lista não inclui 779 é recusado e não é carregado. Um plugin sem lista é carregado, mas sem o recurso `raw_packets`. Canais, tarefas de configuração e remapeamento de registros nomeiam as coisas pelo ID com namespace, então não precisam da lista `protocol` e continuam funcionando entre versões.

## Interceptar pacotes {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` se inscreve, no carregamento, em um tipo de pacote, em um estado de protocolo: o handshake (`PROTOCOL_STATE_HANDSHAKE` e o pacote 0, cujo ID é o mesmo em todas as versões), ou um pacote que um cliente envia ou recebe no status, na configuração ou no jogo, pelo ID dele nesta versão do protocolo. O login, onde ficam os pacotes da autenticação, falha com `unsupported`. Os pacotes que o servidor envia ficam em [Pacotes que o servidor envia](#packets-the-server-sends). Alguns pacotes que o cliente envia continuam sendo do Calcite:

| Pacotes | Interceptá-los |
| --- | --- |
| `finish_configuration` da configuração e `configuration_acknowledged` do jogo | Falha com `denied`. Eles levam o cliente a outro estado, o que muda como o resto do que ele envia é lido. |
| `keep_alive` e `pong` na configuração e no jogo, e `ping_request` no status e no jogo | Só funciona em `PRIORITY_OBSERVE`, e falha com `denied` em qualquer outra prioridade. O servidor mede a conexão por eles. |

Cada pacote que um cliente envia vai para toda interceptação do tipo dele como uma chamada `CALL_KIND_PACKET` no escopo net, cujo alvo é a inscrição. As chamadas rodam na thread de rede, na ordem em que o cliente enviou os pacotes, antes de o Calcite ler o pacote, e na mesma ordem não importa quantos workers de região o servidor tenha. Elas rodam por prioridade e depois na ordem de carregamento dos plugins, e cada uma vê o pacote como a anterior o deixou. Um cancelamento descarta o pacote: o Calcite nunca o lê, e nenhuma interceptação seguinte o vê. Uma interceptação em `PRIORITY_OBSERVE` vê o pacote, mas não pode mudá-lo. O que uma chamada envia sai quando ela retorna, antes de o Calcite responder ao pacote.

Uma substituição de um pacote que um cliente envia precisa ser lida como exatamente um pacote do tipo dela, como o Calcite o lê. Uma que não é lida assim é ignorada, o pacote segue como estava, e o log do servidor registra isso na primeira vez que cada interceptação faz isso. Um pacote do jogo que o Calcite ainda não lê aceita qualquer corpo.

As substituições de pacotes do jogo também passam pelas verificações normais do codec, incluindo cliques em contêineres e pilhas do inventário criativo. As interceptações seguintes veem o último corpo aceito.

Para o handshake, o Calcite depois divide o nome do host nos bytes NUL, onde clientes Forge e NeoForge acrescentam marcadores como `FML3`, e retira as propriedades de conexão que clientes a partir da 26.4 colocam depois de um `?`. `connection_info` dá o resto como `host`, e o host que o jogador digitou como `typed_host`. `packet_read` dá o nome do host como o cliente o enviou. Um cliente pode enviar qualquer nome, então não o use para decidir quem pode entrar. O encaminhamento moderno do Velocity vem depois, no login, e estas chamadas não mexem nele.

As interceptações do que um cliente envia usam o orçamento para clientes do plugin, como toda chamada net para um cliente. O tempo delas conta para o que o cliente delas pode levar no tick, então uma interceptação lenta faz os pacotes seguintes desse cliente esperarem por um tick posterior, ainda na ordem em que ele os enviou, e não afeta os pacotes dos outros clientes.

Se um plugin intercepta handshakes, o Calcite executa a cadeia de interceptações para no máximo 16 handshakes por tick de jogo, somando todos os clientes. Quando o limite é atingido, os handshakes restantes e os pacotes seguintes aguardam. Nos ticks seguintes, os handshakes pendentes são processados na ordem em que suas conexões foram aceitas. Sem interceptação de handshakes, esse limite não se aplica.

Para escolher um host virtual, use `calcite.handshake` ao interceptar o handshake com `raw_packets` e com a versão de protocolo correspondente fixada. `server_hostname(ctx)` lê o nome antes da consulta ou do primeiro marcador. `set_server_hostname(ctx, name)` altera apenas esse nome e preserva a consulta, os marcadores, o protocolo, a porta e a intenção. O endereço, a identidade e a sessão do cliente permanecem iguais. Observadores não podem mudar o nome.

`server_hostname` dá o endereço ao qual o cliente se conectou. Se o domínio tiver um registro SRV, esse é o destino do registro, e `typed_host` de `connection_info` é o nome que o jogador digitou. Mudar o nome não muda `typed_host`. Os nomes mantêm as maiúsculas e o ponto final que o cliente enviou, então ignore ambos ao compará-los. `set_server_hostname` parte do handshake como a chamada o recebeu e substitui um `handshake_replace` anterior na mesma chamada.

Use um nome não vazio que contenha apenas letras e números Unicode, `.`, `-` ou `_`. O campo inteiro, incluindo o sufixo existente, deve ter no máximo 1024 unidades de código UTF-16. Um novo nome inválido retorna `bad_argument` e um handshake malformado retorna `bad_layout`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Inscreve-se em um tipo de pacote, no carregamento. Retorna a inscrição. | `unsupported` no login. `bad_argument` para um estado ou uma direção que não existe, um ID além dos pacotes do estado nessa direção, ou uma prioridade além de `PRIORITY_OBSERVE`. `denied` para os pacotes acima, e para os pacotes que o servidor envia que [continuam sendo do Calcite](#what-an-interception-may-change). `wrong_phase` depois do carregamento. |
| `packet_intercept_for(subscription, connection, on)` | Liga ou desliga uma interceptação de um pacote que o servidor envia para uma conexão ou, com `connection` 0, para todas as conexões, o que também limpa o que foi definido para conexões específicas. No carregamento, só para todas as conexões. | `bad_handle` para uma inscrição que não é uma das interceptações do plugin de um pacote que o servidor envia, ou uma chave que não é um handle de conexão. `stale_handle` para uma conexão específica no carregamento, outra conexão em uma chamada net, e, em uma região ou na instância global, uma conexão que não é a de um jogador online. `wrong_phase` em uma chamada de um provedor de IA de mobs. |
| `handshake_read()` | O corpo do handshake, sem o comprimento e o ID: a versão do protocolo, o nome do host, a porta e a intenção, como o cliente os escreveu ou a última interceptação os deixou. | `wrong_phase` fora de uma chamada de pacote do handshake. |
| `handshake_replace(data)` | Substitui o corpo do handshake, como faz o encaminhamento de um proxy. Um corpo que não pode ser lido como exatamente um handshake é ignorado, assim como qualquer substituição em `PRIORITY_OBSERVE`. | `wrong_phase` fora de uma chamada de pacote do handshake. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |
| `packet_read()` | O corpo do pacote interceptado, sem o comprimento e o ID, como o cliente o escreveu ou o Calcite o montou, ou como a última interceptação o deixou. | `wrong_phase` fora de uma chamada de pacote. |
| `packet_replace(data)` | Substitui o corpo do pacote interceptado. Para um pacote que um cliente envia, um corpo que não pode ser lido como exatamente um pacote do tipo dele é ignorado. Qualquer substituição em `PRIORITY_OBSERVE` é ignorada. | `wrong_phase` fora de uma chamada de pacote. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. Para um pacote que o servidor envia, `bad_argument` para um corpo acima de 1 MiB, e `denied` onde ele [não aceita substituição](#what-an-interception-may-change). |
| `packet_cancel()` | Descarta o pacote interceptado. É ignorada em `PRIORITY_OBSERVE`. | `wrong_phase` fora de uma chamada de pacote. `denied` para o handshake, e para um pacote que o servidor envia que [não pode ser descartado](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Envia um pacote que o plugin montou: veja [Enviar pacotes](#sending-packets). | Veja abaixo. |

## Pacotes que o servidor envia {#packets-the-server-sends}

Uma interceptação de um pacote que o servidor envia vê cada pacote do tipo dela que o Calcite envia a uma conexão no status, na configuração ou no jogo: respostas, o mundo e os chunks dele, entidades, blocos falsos e o que o Calcite envia de novo quando algo é ocultado ou mostrado. Só o que um plugin envia ele mesmo, com `packet_send` ou `custom_payload_send`, pula as interceptações.

Cada pacote vai para toda interceptação do tipo dele que está ligada para a conexão, como uma chamada `CALL_KIND_PACKET` no escopo net dessa conexão, cujo alvo é a inscrição. As chamadas rodam na thread de rede enquanto o pacote é enviado, na ordem em que o Calcite envia os pacotes a essa conexão, e na mesma ordem não importa quantos workers de região o servidor tenha. Elas rodam por prioridade e depois na ordem de carregamento dos plugins, e cada uma vê o pacote como a anterior o deixou. Um cancelamento descarta o pacote, e nenhuma interceptação seguinte o vê. Uma interceptação em `PRIORITY_OBSERVE` vê o pacote, mas não pode mudá-lo. O que uma chamada envia sai logo depois do pacote, ou no lugar dele se a chamada o descartou. Se a chamada de um plugin estiver em andamento quando o pacote é enviado, ele espera essa chamada terminar, e tudo o que é enviado depois a essa conexão espera atrás dele.

Os blocos falsos dos plugins são aplicados sobre um pacote primeiro, depois as interceptações rodam, e então o [remapeamento de registros](#registry-remapping) da conexão coloca os IDs do cliente, então uma interceptação lê e escreve os IDs do servidor. Uma substituição sai como foi dada, até 1 MiB. O Calcite não a lê, então um corpo que o cliente não consegue ler desconecta esse cliente, como com `packet_send`. Em uma conexão com remapeamento de registros, no lugar de uma substituição que o remapeamento não consegue ler sai o pacote como estava antes dela, e o log do servidor registra isso na primeira vez que cada interceptação faz isso.

Há três exceções que já usam os IDs do cliente quando a interceptação roda: as partículas e o som em `explode`, o estado do bloco em queda em `add_entity` e os IDs de encantamentos e efeitos do sinalizador em `container_set_data`. Use os IDs do cliente ao substituir esses campos.

Toda interceptação de um pacote que o servidor envia começa ligada para todas as conexões. `packet_intercept_for` a desliga ou liga para todas as conexões ou para uma, então um plugin pode interceptar só as conexões de que precisa. Em uma chamada net, a mudança vale para os pacotes enviados depois que a chamada retorna; no [escopo do servidor](calling-the-host.md), para o que é enviado depois dela na ordem da chamada; e em uma região ou na instância global, a partir do início do próximo tick. Um recarregamento recomeça cada interceptação como o carregamento da nova versão a define, para todas as conexões.

O Calcite prepara os chunks em outras threads com antecedência, mas uma conexão com uma interceptação de `level_chunk_with_light` ligada tem os chunks preparados na thread de rede à medida que são enviados, então eles custam mais para enviar.

### O que uma interceptação pode mudar {#what-an-interception-may-change}

Alguns pacotes que o servidor envia continuam sendo do Calcite, ou mantêm os campos dos quais o Calcite e o cliente dependem:

| Pacotes | Interceptação |
| --- | --- |
| `bundle_delimiter`, `start_configuration`, `chunk_batch_start` e `chunk_batch_finished` do jogo, e `finish_configuration` da configuração | `packet_intercept` falha com `denied`. Eles delimitam os pacotes ao redor deles, ou levam o cliente a outro estado. |
| `pong_response` do status. `keep_alive`, `ping`, `registry_data`, `update_tags` e `update_enabled_features` da configuração. `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` e `move_vehicle` do jogo | Só em `PRIORITY_OBSERVE`. `packet_intercept` falha com `denied` em qualquer outra prioridade. O servidor mede a conexão por eles, espera o cliente respondê-los, ou guarda uma cópia do que eles dizem ao cliente, que um cancelamento ou uma mudança deixaria fora de sincronia: o mundo e a dimensão, o lugar do jogador, a visão, o slot selecionado, as habilidades e a câmera dele, as confirmações de blocos, a árvore de comandos, as telas do próprio Calcite e o veículo. Os registros, as tags e os recursos dizem como o cliente lê cada ID de registro enviado depois deles. |
| `select_known_packs` e `code_of_conduct` da configuração. `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` e `player_look_at` do jogo | `packet_cancel` falha com `denied`. O servidor espera o cliente respondê-los, ou guarda o que eles dizem a ele. |
| `login` do jogo | Sem cancelamento, e uma substituição mantém o ID de entidade do jogador, a lista de mundos em qualquer ordem, o tipo e o ID do mundo em que ele está, e os modos de jogo atual e anterior. |
| `player_chat` do jogo | Uma mensagem cancelada conta como nunca enviada a esse cliente. Uma substituição mantém o que é assinado e contado: o lugar da mensagem, o remetente, a assinatura, o texto, a hora, o salt e as últimas assinaturas vistas. O conteúdo mostrado no lugar do texto, a máscara do filtro e o tipo de chat podem mudar. |
| `level_chunk_with_light` do jogo | Sem cancelamento, e uma substituição mantém as coordenadas do chunk, que o servidor marca como enviado. |
| `resource_pack_push` da configuração | Sem cancelamento, e uma substituição mantém o UUID do pacote de recursos, com o qual o cliente responde. |
| `open_screen` e `container_set_content` do jogo | Sem cancelamento, e uma substituição mantém os dois primeiros campos: o ID do contêiner e depois o tipo de menu ou o ID de estado. O cliente os devolve a cada clique. |
| `container_set_slot` do jogo | Sem cancelamento, e uma substituição mantém o ID do contêiner, o ID de estado e o slot. |
| `set_player_inventory` e `player_combat_kill` do jogo | Sem cancelamento, e uma substituição mantém o slot, ou o ID de entidade do jogador. |
| `boss_event` do jogo | Sem cancelamento, e uma substituição mantém o UUID da barra e a operação. |
| `set_player_team` e `set_objective` do jogo | Sem cancelamento, e uma substituição mantém o nome e o método. |
| `add_entity` do jogo | Uma substituição mantém o ID da entidade, o UUID e o tipo dela. |
| `merchant_offers`, `update_recipes`, `recipe_book_add` e `recipe_book_remove` do jogo | `packet_replace` falha com `denied`. O cliente responde com posições nas listas deles, que o servidor lê com base nas próprias listas. |

Uma substituição que muda um campo que precisa manter é ignorada, o pacote segue como estava, e o log do servidor registra isso na primeira vez que cada interceptação faz isso.

### Orçamento {#budget}

As chamadas de um plugin para pacotes que o servidor envia dividem um orçamento próprio em cada tick, do tamanho do orçamento do tick dele (`plugin-tick-budget-ms`), separado das outras chamadas dele, então elas não podem consumir o tempo dos handlers de tick dele. Ele conta o tempo de CPU, com o mesmo limite de tempo real de todo orçamento ([o que um orçamento mede](capabilities-and-budgets.md#what-a-budget-measures)). A chamada que passa dele é uma falha, e as interceptações do plugin são puladas pelo resto do tick, com os pacotes delas saindo como estavam. O log do servidor registra isso na primeira vez. Não importa quantos pacotes um tick envie, as interceptações de um plugin acrescentam no máximo o orçamento do tick dele, ou o limite de tempo real, e uma chamada ao tick, e falhas suficientes (`plugin-fault-limit`, 5 em 60 segundos por padrão) desabilitam o plugin, o que encerra as interceptações dele. Só se descobre que uma chamada nativa que passa o tempo nas chamadas do host passou dele quando ela retorna ([como uma chamada é interrompida](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Enviar pacotes {#sending-packets}

`packet_send(connection, state, packet, data)` envia ao cliente um pacote que o plugin montou. `packet` é o ID dele em `state` nesta versão do protocolo, e `data` é o corpo dele, sem o comprimento e o ID. O Calcite não lê o corpo, então um corpo que o cliente não consegue ler desconecta esse cliente, como qualquer pacote inválido. Ele sai do mesmo jeito que os pacotes do próprio Calcite, comprimido e criptografado com eles, e o remapeamento de registros da conexão também se aplica a ele. Três partes chegam ao cliente como foram escritas: as partículas e o som de `explode`, o estado de bloco no `add_entity` de um bloco caindo e os valores de `container_set_data`.

Em uma chamada net, ele vai para a própria conexão da chamada, no estado atual da conexão, quando a chamada retorna, na ordem com os payloads personalizados da chamada. Em uma região ou na instância global, ele vai para uma conexão no jogo, pelo handle ativo que `player_connection` fornece. Sucesso significa que ele entrou na fila: a rede o envia no início do próximo tick, ou o descarta se até lá a conexão não existir mais ou tiver saído do jogo. No [escopo do servidor](calling-the-host.md), ele não espera o próximo tick. O que essa chamada envia a um jogador, suas mensagens, títulos, menus, pacotes e payloads, sai quando a chamada termina, na ordem em que ela pediu.

| Falha com | Quando |
| --- | --- |
| `unsupported` | `state` é login. |
| `bad_argument` | `state` não tem pacote para o cliente com esse ID (aqui o handshake e o status não têm nenhum), ou o corpo passa de 1 MiB. |
| `denied` | O pacote é `bundle_delimiter` ou `start_configuration` do jogo, ou `finish_configuration` da configuração. Eles mudam como o cliente lê o que vem depois, então só o Calcite os envia. |
| `wrong_phase` | Em uma chamada net, `state` não é o estado da conexão. Em uma região ou na instância global, `state` não é o jogo. Em uma chamada de um provedor de IA de mobs. |
| `stale_handle` | Em uma chamada net, outra conexão. Em uma região ou na instância global, o handle da conexão atual, ou um jogador que saiu ou está saindo. |
| `bad_handle` | `connection` não é um handle de conexão. |
| `budget_exceeded` | As alterações na fila da chamada passam de 8 MiB. |

### Desenhar em um mapa {#drawing-on-a-map}

Use `calcite.maps` para enviar um retângulo de pixels a uma conexão. O envio exige `raw_packets` e o protocolo 779. `Patch.send` sempre preserva os marcadores. O mapa salvo fica intacto. As próximas atualizações do servidor podem cobrir o desenho. `filled_map(id)` cria um item para um ID existente. `map_id(ctx, item)` lê esse ID. Obtenha a escala e o estado de bloqueio com `live_map` em uma instância ao vivo.

Use `send_markers` para enviar apenas marcadores. Para enviar também os pixels na mesma atualização, passe `markers: list` a `Patch.send_with_markers`. As duas listas substituem todos os marcadores que esse jogador vê no mapa, inclusive os do servidor. Uma lista vazia apaga todos eles. Outra atualização do mapa pode substituí-los novamente. Use `live_map_mark` para salvar uma marca.

`MarkerKind.named` aceita as 40 chaves do jogo original que `marker_names()` retorna como `List<String>`. As coordenadas `x` e `y` de um `Marker` vão de -128 a 127 em meios pixels a partir do centro. Valores positivos de `x` apontam para a direita e os de `y` para baixo. Em cada eixo, o pixel `p` do canvas corresponde à coordenada `2 * p - 128` do marcador. `rotation` vai de 0 a 15 em passos de um dezesseis avos de volta. O campo opcional `label` contém texto simples. O SDK aceita até 256 marcadores e um total de 65.535 bytes em UTF-8 modificado para todos os rótulos. Entradas inválidas retornam `bad_argument` sem enviar nenhuma parte da atualização.

Mantenha um `Canvas` para cada visualização distinta. `Canvas.new()` começa transparente. `Canvas.new(base)` recebe 16.384 bytes em ordem de linhas. Em `put` e `fill`, `none` revela o fundo. Os bytes 0–3 desenham pixels transparentes e 248–255 são inválidos. `draw` verifica toda a origem antes de recortar nas coordenadas 0–127. `packed` combina o `map_color` de um bloco com um tom de 0 a 3. Forneça a `Palette.from_rgb` suas 244 cores na ordem dos bytes 4–247. `nearest` compara no máximo 244 cores e retorna 0 para alfa abaixo de 128.

Se você tiver o tom claro de cada cor base, passe a `Palette.from_bases` 61 valores no formato `0xRRGGBB`, na ordem das cores base de 1 a 61. Assim você obtém os quatro tons. Para pixels no formato `0xAARRGGBB`, `nearest_argb`, `pack_argb` e `draw_argb` usam por padrão os mesmos pesos RGB fixos de `nearest` (`ColorMatch.Fixed`). Escolha `ColorMatch.RedMean` para ajustar os pesos do vermelho e do azul de acordo com o valor médio de vermelho em cada par de cores. Em caso de empate, vence o menor byte.

Mesmo com o uso de cache, converter uma imagem detalhada de 128 por 128 pixels com muitas cores distintas pode exceder o orçamento do plugin para um tick. Converta a imagem em `on_load` se puder guardar o resultado ou divida a conversão em faixas ao longo de vários ticks.

As duas operações com listas aceitam até 16.384 pixels. Para desenhar, use dimensões positivas e exatamente um pixel por posição em ordem de linhas, inclusive fora da tela. Um alfa abaixo de 128 oculta o fundo com o byte 0. `Palette.argb` e `Patch.argb` exportam os bytes 0–3 como zero e as cores opacas com alfa 255. A prévia abaixo coloca um ícone de 8 × 8 no centro de um mapa inteiro.

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` fornece a visualização completa. Envie-a primeiro, mesmo quando o canvas tem um fundo. `changes()` fornece um retângulo que inclui também os pixels entre as mudanças. O canvas não conhece os pixels do mapa salvo, então sem um fundo eles ficam transparentes. Chame `acknowledge(patch)` quando todos os envios previstos desse retângulo estiverem na fila. Os pixels alterados depois de `changes()` continuam pendentes.

Um canvas só permanece na memória em uma instância ao vivo ou em um `Global` de um plugin Wasm. A memória de um plugin nativo comum é limpa após cada chamada. Nesse caso, crie o canvas de novo e envie `snapshot()`.

## Canais de payload personalizado {#custom-payload-channels}

`channel_register(channel, states)` registra um canal no carregamento, aberto nos estados de protocolo que `states` nomeia, um bit por estado: `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` ou `PROTOCOL_STATE_PLAY`. O Calcite anuncia os canais abertos na configuração e no jogo a cada cliente em `minecraft:register` quando ele entra nesses estados, e guarda os canais que cada cliente anuncia (até 256, de até 128 bytes cada).

Um payload que o cliente envia no canal do plugin, em um estado em que o canal está aberto, chega como uma chamada `CALL_KIND_MESSAGE` no escopo net, com o payload como entrada. Enquanto a própria tarefa de configuração do plugin roda, ele vai para a tarefa (veja abaixo). Os payloads em canais que ninguém registrou são descartados, como o vanilla os descarta.

No login, o servidor envia os dados como consulta. Se o cliente recusar, você recebe `NetPayload.LoginDeclined`. Uma resposta, mesmo com zero bytes, gera `NetPayload.LoginReply`. Ambos contêm o nome do canal.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `channel_register(channel, states)` | Registra um canal, no carregamento. Um nome sem namespace recebe `minecraft:`. Registrar o mesmo canal de novo com os mesmos estados não faz nada. | `bad_argument` para um nome que não é um ID com namespace, nenhum estado, ou um estado que não seja login, configuração ou jogo. `conflict` para o canal de outro plugin, o mesmo canal com outros estados, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` e `velocity:player_info`. `wrong_phase` depois do carregamento. |
| `custom_payload_channel()` | Lê o nome completo do canal da mensagem recebida. O destino numérico e os bytes continuam iguais. | `wrong_phase` fora de uma mensagem de rede do próprio canal do plugin. |
| `net_payload_kind()` | Identifica início ou resposta de tarefa, resultado de consulta de login ou mensagem de configuração ou jogo sem alterar a entrada. | `wrong_phase` fora de uma tarefa ou mensagem do próprio plugin. |
| `custom_payload_send(connection, channel, payload)` | Envia um payload em um dos canais do plugin. Em uma chamada net, ele sai quando a chamada retorna. | `bad_argument` acima de 1 MiB. `not_found` para um canal que nenhum plugin registrou. `denied` para o canal de outro plugin. Em uma chamada net, `wrong_phase` para um canal que não está aberto no estado da conexão, e `stale_handle` para outra conexão. |
| `connection_player(connection)` | Retorna o jogador da conexão atual durante o jogo, como quem enviou um payload. | `wrong_phase` fora do jogo. `stale_handle` para outra conexão. |
| `channel_open(channel)` | Abre um canal em jogo a qualquer momento, como fazem as mensagens de plugins do Bukkit. Qualquer número de plugins pode ter o mesmo aberto. Os clientes são avisados, e o que enviam dispara `"client_payload"` na região do jogador. Um plugin desativado ou recarregado solta seus canais. | `bad_argument` para um nome que não é um ID. `conflict` para um canal que um plugin registrou no carregamento, `minecraft:register`, `minecraft:unregister` e `velocity:player_info`. |
| `channel_close(channel)` | Solta um canal que o plugin abriu. Os clientes são avisados quando ninguém o tem aberto. Um de `channel_open_quietly` se fecha sem avisar ninguém. | Como `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Abre um canal como `channel_open`, mas os clientes só são avisados como no Paper, para um plugin que segue o Paper. Ninguém é avisado quando ele abre ou fecha. Com `at_join`, cada cliente é avisado ao entrar: em um `minecraft:register` logo depois da marca na configuração e em outro logo depois do login em jogo, com um byte NUL depois de cada ID. Sem ele, nenhum cliente é avisado. | Como `channel_open`. |
| `player_send_payload(player, channel, payload)` | Envia dados a um jogador por um canal que o plugin abriu, quando a chamada termina. São descartados se o cliente não anunciou o canal. | `bad_argument` acima de 1 MiB. `stale_handle` para um jogador que saiu. |

Em uma região ou na instância global, sucesso significa que o payload entrou na fila. A rede o envia depois da chamada, ou o descarta se a conexão não existir mais, se o estado dela não for um em que o canal está aberto ou se, no jogo, o cliente não tiver anunciado o canal. Essas chamadas precisam do handle ativo da conexão, que `player_connection` fornece para um jogador online. O handle da conexão atual falha ali com `stale_handle`.

Uma chamada de rede não pode mexer no mundo. Para agir no jogo a partir de um payload, o handler obtém quem o enviou com `connection_player` e manda uma mensagem para a região desse jogador com `message_send` (veja [Tarefas e mensagens](tasks-and-messages.md)). A mensagem só sai se a chamada tiver sucesso, e a região a recebe na próxima barreira. O NBT e o canal de uma struct `@message` servem como payload: `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Ler e escrever campos {#reading-and-writing-fields}

`calcite.payloads` lê e escreve os campos de um payload como o `FriendlyByteBuf` do Minecraft (`PacketByteBuf` nos nomes do Yarn), para que um plugin possa se comunicar com a parte cliente de um mod. Use os campos na mesma ordem do codec do mod.

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

Um campo ausente ou malformado falha com `bad_layout`, e um texto que não é UTF-8, com `bad_utf8`. Um cliente pode enviar qualquer coisa, então capture esses erros no handler, descarte o payload e retorne 0. Um status negativo conta como falha (fault), e falhas demais desativam o plugin. `count` recusa uma lista maior do que caberia nos bytes restantes; passe o mínimo de bytes que um elemento ocupa, como `count(8)` para valores long. `finish` falha se sobrarem bytes. A entrada bruta das chamadas seguintes de uma tarefa de configuração começa com o nome do canal, que `text` lê. `NetPayload.TaskReply` já traz o canal e o conteúdo separados. Não há leitura de pilhas de itens, componentes de texto nem entradas de registro aqui.

Leia uma tag NBT sem nome com `try r.nbt()` e grave-a com `try w.nbt(value)`. O valor é do tipo `std.nbt.Tag?`, e `none` é um zero isolado. No mod, `FriendlyByteBuf.readNbt()` só aceita um composto ou `none`, e `ByteBufCodecs.TAG` aceita qualquer tag, mas não `none`. Cada campo permite 65536 bytes, 4096 tags e 32 contêineres aninhados, incluindo os invólucros de listas mistas. Se uma tag estiver malformada ou passar desses limites, `r.nbt()` falha com `bad_layout` e o leitor fica onde estava. Se uma tag não puder ser gravada, `w.nbt` falha com `bad_argument` e não acrescenta nada.

## Tarefas de configuração {#configuration-tasks}

`config_task_register(name)` registra uma tarefa no carregamento. No login, a conexão executa todas as tarefas na ordem de registro após sincronizar os registros e aguarda a conclusão de cada uma.

Para repetir uma tarefa para um jogador que já está em jogo, chame `player_reconfigure(player, task)` no escopo da região do jogador ou do servidor com `player_admin` e `modded_clients`. A tarefa deve ter sido registrada pelo seu plugin. O sucesso indica que a solicitação entrou na fila, e a própria chamada da tarefa mostra que ela foi atendida. Um jogador ocupado resulta em `conflict`: dormindo, com um menu aberto, com itens no cursor ou na grade de criação, ou logo depois de entrar ou de se teletransportar. Peça de novo um pouco depois. Um cliente que um plugin traduz ou que veio por um gateway resulta em `unsupported`, assim como qualquer solicitação enquanto o servidor grava ou reproduz. A barreira do tick ainda pode descartar uma solicitação se o jogador ficou ocupado no mesmo tick, se outro plugin pediu antes ou se o servidor está desligando, reiniciando ou trocando de registros.

O jogador permanece no mundo e outros podem entrar. Depois que o cliente confirma a mudança e sincroniza os registros, só a tarefa escolhida é executada. Use `connection_state_write` e `connection_state_read` para lembrar uma execução anterior. Responda com `config_task_finish` no callback da tarefa. A aceitação inicia a confirmação final do cliente. O jogador é desconectado se houver recusa ou falha, se o plugin responsável for desativado ou substituído ou se a troca inteira passar de 30 segundos. Os prazos normais de confirmação do cliente continuam valendo. Até lá, o jogador não pode agir, mas ainda pode sofrer dano, então escolha um momento seguro.

Uma tarefa começa como uma chamada `CALL_KIND_CONFIG_TASK` no escopo net, cujo alvo é o handle da tarefa e cuja entrada são os canais que o cliente anunciou até então, unidos por bytes NUL. A tarefa pode ser concluída nessa chamada ou esperar pelo cliente: enquanto ela espera, cada payload que o cliente envia em um dos canais do plugin chega à tarefa como outra chamada, cuja entrada é o nome do canal como uma string de protocolo (o comprimento como VarInt, depois UTF-8), seguido do payload.

Uma tarefa que não é concluída em 30 segundos, ou cujo plugin é desativado enquanto ela espera, desconecta o cliente com a mensagem de cliente incompatível do vanilla.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `config_task_register(name)` | Registra uma tarefa, no carregamento, e retorna seu handle. Um nome sem namespace recebe o ID do plugin como namespace. | `bad_argument` para um nome em outro namespace ou que não é um ID. `conflict` para um nome já usado. `wrong_phase` depois do carregamento. |
| `config_task_finish(connection, task, accept, reason)` | Conclui a tarefa para a conexão. `accept` deixa a configuração seguir para a próxima tarefa. Caso contrário, o cliente é desconectado com `reason`, um componente de texto em NBT, ou com a mensagem de cliente incompatível do vanilla quando `reason` está vazio. | `bad_handle` para uma `connection` ou `task` que não é um handle desse tipo. `wrong_phase` fora da chamada da própria tarefa, para qualquer tarefa que não seja aquela a que a chamada se refere, ou para uma segunda conclusão na mesma chamada. `stale_handle` para outra conexão. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |

## Remapeamento de registros {#registry-remapping}

Um cliente cujos mods adicionam entradas de registro pode numerá-las de forma diferente do servidor. `registry_remap(connection, registry, mapping)` informa ao Calcite como o cliente dessa conexão numera um registro, e a partir daí os IDs que o servidor envia a esse cliente são traduzidos. `mapping` são pares de `u32` little-endian, o ID do servidor e depois o do cliente. Os IDs que ele não lista saem sem alteração. Um mapeamento vazio remove o remapeamento da conexão para esse registro. Quando uma tarefa de configuração remapeia um registro que tem tags, o cliente recebe as tags mais uma vez no fim das tarefas, com os blocos dos próprios plugins se ele agora os conhece.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Remapeia os IDs de rede de um registro para uma conexão. Funciona em qualquer chamada net, menos em uma chamada de pacote. | `bad_argument` para um registro desconhecido, um comprimento que não é múltiplo de 8, um ID do servidor listado duas vezes, dois IDs do servidor mapeados para um mesmo ID do cliente, um ID do cliente fora do intervalo, ou um registro definido por dados cujos pares não trocam IDs apenas entre si. Para blocos, também `bad_argument` para um ID que não é um bloco, um bloco que não seja ar mapeado para ar (0), ou um bloco mapeado sobre outro com um número diferente de estados, a menos que os blocos troquem IDs em um ciclo. `wrong_phase` em uma chamada de pacote. `stale_handle` para outra conexão. |
| `registry_remap_fallback(connection, registry, mapping)` | Define um mapeamento de fallback de saída muitos-para-um para uma conexão (por exemplo, mapear estados de blocos mais novos para pedra). Requer `raw_packets`. Para `block`, os pares são `(server_block_state_id, client_block_state_id)`; para outros registros, `(server_id, client_id)`. Vazio limpa o mapeamento. | `bad_argument` para um registro desconhecido, comprimento não divisível por 8, ID do servidor duplicado ou ID do cliente fora do intervalo. `stale_handle` para outra conexão. |

## Registros de pacotes de dados {#data-pack-registries}

Um mod pode adicionar um registro próprio de pacotes de dados que o servidor envia a cada cliente, como o vanilla faz com os biomas e os encantamentos: no Fabric e no NeoForge, um que o mod sincroniza. Um cliente assim espera o registro de qualquer servidor e falha no primeiro ID que procura em um que nunca recebeu. `pack_registry_send(connection, registry, folder)` o envia a partir dos pacotes de dados ativados, entre eles a [pasta `data`](packaging.md) do próprio plugin. Chame-a em uma tarefa de configuração, para um cliente cujos canais indicam que ele tem o mod.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Envia o registro `registry`, como `mymod:gem_type`, quando a chamada termina, na ordem com os payloads personalizados dela. As entradas são os arquivos `.json` em `data/<namespace>/<folder>/` e nas pastas abaixo dela. Chamá-la de novo para o mesmo registro em uma mesma configuração não faz nada. | `bad_argument` para um registro ou uma pasta que não pode ser um nome. `denied` para um registro que o próprio servidor envia. `wrong_phase` fora da configuração. `stale_handle` para outra conexão. `budget_exceeded` quando as alterações enfileiradas da chamada passam de 8 MiB. |

O ID de uma entrada é `<namespace>:<path>`, sem a pasta e sem `.json`. Quando mais de um pacote tem um arquivo, vale o do último pacote. As entradas são ordenadas por ID, que é também a ordem em que o cliente as numera. Cada uma é o JSON do arquivo como NBT: os números inteiros no menor tipo que os comporta, `true` e `false` como bytes, e sem os campos nulos. O codec de um mod lê isso como leria o arquivo. Um arquivo que não é JSON, tem um nulo em uma lista ou passa de 1 MiB fica de fora, e o log do servidor diz por quê. Um registro sem arquivos é enviado vazio.

O servidor lê os arquivos para o primeiro cliente e de novo a cada `/reload`. Os clientes conectados ficam com o que receberam até passarem pela configuração de novo.

## Tradução de protocolo e estado da conexão {#protocol-translation-and-connection-state}

Um plugin tradutor de protocolo pode assumir uma conexão durante a chamada de pacote de handshake com `connection_translate(connection, client_protocol, flags)` (requer `raw_packets`). Após assumir:

- Cada quadro recebido em status, login, configuration e play chega como uma chamada `CALL_KIND_FRAME` antes de o Calcite decodificá-lo, e cada quadro enviado pelo Calcite chega como `CALL_KIND_FRAME` após a codificação (incluindo pacotes somente-observação e de transição de estado).
- `target` empacota `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection`: 0 serverbound, 1 clientbound, 2 fechado, 3 aceito; chamadas `closed` são somente leitura) e `packet_id = target >> 16`. Se uma chamada `CALL_KIND_FRAME` falhar, o Calcite falha em modo fechado e desconecta o cliente.
- `packet_read()` lê o corpo do pacote; `packet_cancel()` descarta o quadro; `packet_replace(data)` substitui o corpo mantendo o ID; `frame_replace(packet, data)` substitui ID e corpo; `frame_emit(connection, direction, packet, data)` emite quadros extras em qualquer direção (inclusive a partir do escopo global).
- Um tradutor que reivindica a conexão com `TRANSLATE_FLAG_BATCH_FRAMES` recebe juntos os pacotes para o cliente em play (versão secundária 181): no fim do tick, ou antes quando algo precisa vir depois deles, como um pacote do cliente. Uma chamada pode responder a muitos. `frame_next()` passa ao próximo pacote e retorna o destino dele, e o que a chamada fez antes disso continua sendo a resposta ao pacote anterior. Retorna 0 quando não resta nenhum e quando um décimo do tempo de uma chamada foi usado, então o restante chega em uma chamada própria. Plugins em Calx despacham com `calcite.abi.connection_frames`, que faz isso por um manipulador `ConnectionFrames`. O que uma chamada faz além de responder vale mais tarde do que sem a opção. `registry_remap` e `packet_intercept_for` não alcançam os pacotes que já esperam, o que `packet_send` envia vai atrás deles, e as outras chamadas leem o que `connection_state_write` guarda só depois de eles serem entregues. Um servidor mais antigo responde `bad_argument` à opção, então verifique `abi_version()` antes de usá-la.
- A derivação de chaves de sessão X25519 no modo online usa o protocolo original do handshake do cliente (ou o valor definido por `connection_translate` / `connection_protocol_set`), permitindo que clientes 26.4 (778) entrem em modo online após reescrever o handshake.
- Durante chamadas `CALL_KIND_FRAME` de login (exceto `closed` e `accepted`), um plugin tradutor pode iniciar operações `async_http` e `async_sql`. Passar `TRANSLATE_FLAG_OWN_LOGIN` entrega toda a troca de rede do login ao plugin: o Calcite encaminha os quadros de login para `CALL_KIND_FRAME` e deixa o plugin controlar `connection_set_encryption`, `connection_set_compression` (aplicadas na ordem exata de chamada com `frame_emit`) e `connection_login_complete`.
- Combine `TRANSLATE_FLAG_OWN_LOGIN` e `TRANSLATE_FLAG_NOTIFY_ACCEPTED` para adiar a resposta. Após `connection_login_complete`, as verificações e a espera pela sessão anterior, o plugin recebe uma chamada `FRAME_DIRECTION_ACCEPTED` em login com ID de pacote zero. Leia o perfil final com `packet_read()` (NBT sem nome com `name`, `uuid` como quatro inteiros e `properties` opcionais). Use `frame_emit` `clientbound` antes da configuração ou da espera pela confirmação. O aviso não tem pacote associado (`frame_emit` `serverbound`, `packet_cancel`, `packet_replace` e `frame_replace` retornam `wrong_phase`) e não é enviado se o acesso for negado ou interrompido.
- Para as versões estáveis de 1.8 a 26.3, o tradutor pode solicitar `TRANSLATE_FLAG_LEGACY_LOGIN` ao iniciar a sessão. O protocolo precisa corresponder ao que o cliente anunciou na conexão inicial. No modo online, o Calcite cuida da troca de chaves, da criptografia e da verificação da sessão. Repasse os dois pacotes `key` sem alterações. De 1.19 a 1.19.2, o Calcite lê as credenciais antes da tradução de `hello` e verifica os desafios assinados e os certificados. O tradutor continua adaptando a compressão e a resposta de login bem-sucedido. Não combine essa opção com `own_login`. Com `velocity-forwarding=true` não há troca de chaves: o Calcite pergunta ao proxy pelo jogador com um `custom_query` em `velocity:player_info`, como faz com um cliente nativo, então repasse esse pacote e a resposta sem alterações. Clientes anteriores à 1.13 não têm esse pacote e são recusados na conexão inicial.
- Com `TRANSLATE_FLAG_RESUME` o jogador continua conectado durante um reinício sem queda (versão secundária 21). O plugin antigo segue traduzindo até o processo novo assumir, também depois do seu `on_unload`. O processo novo então mostra o handshake original do cliente aos seus próprios plugins, e quem reivindica a conexão com esta opção assume. Os primeiros quadros vão para o cliente em `play` e tiram as barras de chefe (`boss_event`) e a lista de jogadores (`player_info_remove`); depois vem o `start_configuration`. Do que veio antes, o plugin só conhece o que o plugin com o mesmo ID salvou por último com `connection_state_write` no processo antigo: `connection_state_read` devolve isso a partir da chamada `handshake`. Pode vir de outra versão do plugin. Depois vêm a configuração, o `login` e o mundo como para um jogador que entra. Para um cliente anterior à 1.20.2, que não tem configuração, o próprio plugin responde ao `start_configuration` e ao que vem depois, e precisa fazer o cliente começar de novo no novo `login`. Se nenhum plugin reivindicar a conexão, ela é fechada. Sem a opção, o jogador é avisado para entrar de novo quando o servidor congela. Um crash fecha uma conexão reivindicada nos dois casos, e o jogador pode entrar de novo.
- `connection_state_read` e `connection_state_write` armazenam até 256 KiB de estado privado do plugin por conexão entre chamadas (liberado ao desconectar), `connection_info` retorna metadados da conexão e do protocolo do servidor (incluindo o handle ativo da conexão), `connection_mods` retorna os mods que o cliente diz ter, `connection_disconnect` envia um pacote de desconexão adequado ao estado (incluindo recusas personalizadas no handshake), `config_read` funciona no escopo net e `status_ping` pode alterar seu campo `protocol`.
- Alguns clientes antigos, como o 1.8, deixam para o servidor mover o que montam, enquanto um cliente atual o move por conta própria e envia `move_vehicle`. `connection_server_steers(connection, true)` faz o Calcite mover isso para uma conexão assumida: o cavalo, camelo, porco, lavagante, náutilo, ghast feliz, barco ou jangada que o jogador conduz é movido pelas teclas do último `player_input`, pelo olhar e pelos saltos de montaria (`player_command`), como um cliente atual o teria movido. O jogador recebe os movimentos como todos que o veem, e o `move_vehicle` dele é ignorado nesse caso. Chame em play, por exemplo no quadro do `login` clientbound. Fica desativado até ser definido, e é mantido até ser definido de novo ou a conexão fechar. Nenhuma outra conexão é afetada.
- `connection_clicks_by_item(connection, true)` é para um cliente assumido cujos componentes de itens não podem ser descritos como os do servidor. Um `container_click` diz o que o cliente tem em cada espaço que mudou, e o Calcite envia de novo cada espaço que difere. Com isso ativo, uma pilha em um clique sem componentes, nem definidos nem removidos, é comparada só pelo item e pela quantidade, então uma pilha encantada ou com nome não é enviada de novo a cada clique. Repasse os hashes dos componentes de uma pilha onde estiverem certos e omita todos onde não puderem estar: uma pilha com algum continua sendo comparada por completo. Nos dois casos o servidor move as próprias pilhas, e um clique com um ID de estado antigo ainda recebe o menu inteiro de volta. Chame em play. Fica desativado até ser definido, e é mantido até ser definido de novo ou a conexão fechar.
- `connection_use_once(connection, true)` é para um cliente assumido que vê outro bloco ou item no lugar de um que não conhece. Um clique são até quatro usos: a mão principal no bloco ou na entidade, a mão principal sozinha e depois a outra mão da mesma forma. Um cliente da versão do servidor para no primeiro que é aceito. Um mais antigo, que acha que nada aconteceu, continua, então, depois de colocar uma pérola em um vaso decorado, ele arremessa outra, e, depois de encerar cobre com um favo de mel, coloca a tocha da outra mão. Com isso ativo, os usos que vêm depois do aceito não fazem nada, e o cliente recebe de novo o inventário e os blocos clicados. Enquanto um menu está aberto, o slot da outra mão chega como `set_player_inventory`. Se nada foi aceito, é a vez do próximo uso. Passe tudo adiante como o cliente envia, inclusive os movimentos e os fins de tick: qualquer coisa além de um movimento do braço ou de uma resposta ao servidor encerra o clique, e mais de um tick também, ou mais de 10 se depois de um uso em um bloco ou em uma entidade não houve nem um movimento do braço e o seu plugin foi compilado para a API 1.179 ou uma mais recente. A única exceção é um movimento que só repete a posição, ou que dá qualquer uma enquanto o jogador está montado em algo, logo antes de um `use_item`, como enviam os clientes da 1.17 à 1.20.6. Se você omitir um movimento do braço, envie um `client_tick_end` no lugar dele, pois é ele que diz que o próprio jogo do cliente aceitou o clique. Chame em play. Fica desativado até ser definido, e é mantido até ser definido de novo ou a conexão fechar.
- `connection_loads_pack(connection, on)` é para um cliente reivindicado que carrega um pacote de recursos que o Calcite não oferece ele mesmo. Um jogo até a 1.12.2 fica parado enquanto carrega um e não responde aos keep-alives. Ligue quando o cliente disser que aceita o pacote e de novo quando disser que o baixou, e ele pode não responder nada por `resource-pack-load-seconds`. Desligue assim que ele voltar a responder. Para os pacotes que o Calcite oferece a esses jogos, não é preciso.
- `connection_resend(connection)` é para um cliente assumido que passa a ver os mesmos blocos e itens de outra forma, por exemplo quando aceitou um pacote de recursos enquanto jogava. O Calcite envia mais uma vez os chunks que ele já tem, do mais próximo ao mais distante, no ritmo em que ele os aceita e depois dos que ainda faltam. Cada um chega como um frame igual a qualquer outro, então traduza-o como deve ser agora. Enquanto isso o cliente mantém os chunks dele, e o que muda e se move neles é enviado como antes, então até um chunk chegar o cliente pode ver nele blocos traduzidos das duas formas. Os itens do inventário dele e os de um menu que estiver aberto vão na hora. Entidades não são enviadas de novo. Chame em play, uma vez para cada mudança, pois uma chamada enquanto ainda faltam alguns recomeça do início.
- `connection_resend_chunk(connection, chunk_x, chunk_z)` é para um cliente assumido que fica melhor com um chunk inteiro do que com a lista do que mudou nele. Um jogo até a 1.13.2 calcula sozinho a luz de cada bloco de um `section_blocks_update`, então um piso grande muito acima do solo o deixa parado por segundos, enquanto um chunk já traz a luz. Cancele a mudança, chame esta função e traduza o chunk quando ele chegar, quase sempre em poucos ticks, pois ele espera a luz do que mudou antes da chamada. Ele contém tudo o que mudou até ser enviado.
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` é para um cliente assumido que vê outro bloco no lugar de um que não conhece. Um cliente calcula sozinho a luz em volta de um bloco que muda, então uma lâmpada mostrada como um bloco sem luz continua apagada até o chunk chegar de novo. Chame esta função ao traduzir uma mudança dessas, para cada chunk que a luz alcança, também os vizinhos, com as seções que a luz alcança, e o cliente recebe um `light_update` com a luz do servidor assim que ela estiver calculada, quase sempre no tick seguinte. Não há nada para cancelar.
- Passar `TRANSLATE_FLAG_CONNECTION_HEAP` (apenas plugins nativos do SDK do Calx; outros ambientes e plugins em C sem `calcite_sdk_frame_root` recebem `unsupported`) executa as chamadas `CALL_KIND_FRAME` de cada conexão assumida em um heap persistente por conexão limitado pelo orçamento `heap-mb` do plugin. Despache os quadros por `calcite.abi.connection_frame` com um manipulador `ConnectionFrames`: o SDK cria o manipulador no primeiro quadro, reutiliza-o entre quadros e libera o heap dessa conexão ao fechar, em caso de falha ou ao descarregar ou desativar o plugin. Fechar uma conexão que nunca executou um quadro não aloca um heap de conexão. Podem ficar ativos em todo o servidor tantos heaps de conexão persistentes quantas conexões a porta do jogo aceita, `max-players` + 256, mas no máximo 768, para que sobrem heaps para a geração do mundo e outros plugins; conexões excedentes falham em modo fechado com um aviso no log, sem contar falha nem desativar o plugin. A primeira é registrada na hora, e as do minuto seguinte, em uma única linha com a quantidade.

O lado do servidor de um mod com blocos, menus e payloads próprios costuma precisar de uma [instância live](live-instance.md#clients-with-the-mod), que também recebe o que os clientes enviam em qualquer canal do namespace do plugin.

Referência (em inglês): [net](../../../../../docs/plugins/api/net.md).
