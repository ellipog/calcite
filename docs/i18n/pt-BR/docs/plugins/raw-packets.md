---
title: Pacotes brutos e clientes com mods
description: Como interceptar os pacotes que um cliente envia, canais de payload personalizado, tarefas de configuração e o remapeamento de registros para clientes com mods.
---

# Pacotes brutos e clientes com mods

Estas chamadas trabalham na conexão de um cliente antes do tick e fora dele: os pacotes que o cliente envia, os payloads personalizados, as tarefas de configuração que rodam antes de um jogador entrar e os IDs que um cliente recebe. Ports para o servidor de mods de cliente as usam para detectar um mod, verificar sua versão e sincronizar seus registros. As chamadas de pacotes brutos nomeiam os pacotes pelo número deles em uma versão de protocolo, então um plugin que as usa fica preso a essa versão. Sem nada registrado, a rede se comporta exatamente como a do vanilla.

## Exemplo {#example}

Um mod anuncia o canal `hello_mod:version`. Os clientes que o têm recebem a versão do mod do servidor durante a configuração.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, Connection, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "hello_mod", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    // Each connection runs the task once in configuration, after the registries are synced.
    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK {
            return none
        }
        let ctx = NetCtx { token: token }
        let current = Connection { raw: 0x0900000000000000 }
        if announced(data, "hello_mod:version") {
            if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                return some(e.code)
            }
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, true, []) {
            return some(e.code)
        }
        return some(0)
    }
}

// The task's input is the channels the client announced, joined by NUL bytes.
fn announced(data: List<u8>, channel: str) -> bool {
    let text = String.from_utf8(data.copy()) ?? String()
    for c in text.split("\u{0}") {
        if c == channel {
            return true
        }
    }
    return false
}
```

O plugin solicita `modded_clients` em `plugin.toml`, que o operador concede em `plugins/capabilities.toml`. Um cliente com o mod recebe um byte, a versão do mod no servidor, e todo cliente segue para o jogo. O SDK ainda não tem atributo para chamadas net, então a parte implementa `Part` à mão.

## O escopo net {#the-net-scope}

As chamadas de pacote, de tarefa de configuração e de payload personalizado rodam no escopo net, com um `NetCtx`, na thread de rede enquanto ela trata a conexão. Elas ficam fora de todas as regiões: uma chamada cuja referência não lista o escopo net, como qualquer chamada de mundo, entidade ou inventário, falha com `wrong_scope`. As buscas de jogadores funcionam, sobre os jogadores online no início do tick.

Em uma chamada net, o handle `Connection { raw: 0x0900000000000000 }` nomeia a conexão a que a chamada se refere. O próprio handle ativo dela também funciona. Qualquer outra conexão falha com `stale_handle`.

Substituições, envios, tarefas concluídas e remapeamentos são reunidos durante a chamada e aplicados à conexão quando ela retorna. Se a chamada retornar um status negativo ou parar com uma falha (fault), nada disso é aplicado, e o cliente de uma tarefa de configuração é recusado.

Uma chamada net roda para cada pacote que o cliente dela envia. Ela usa o orçamento para clientes do plugin em vez do orçamento do tick, e só é uma falha se ela sozinha passar do orçamento do tick. O tempo dela conta para o que esse cliente pode levar no tick, e assim que as chamadas dele passam disso, os outros pacotes do cliente esperam, em ordem, por um tick posterior: veja [Enxurradas](events.md#floods).

## Capacidades e recursos {#capabilities-and-features}

| Chamadas | Capacidade | Recurso |
| --- | --- | --- |
| `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap` | `modded_clients` | `modded_clients` |

Nenhuma das duas capacidades é concedida mediante solicitação. Uma chamada sem sua capacidade falha com `missing_capability`. O host só oferece o recurso `raw_packets` a um plugin cujo `plugin.toml` liste os protocolos para os quais ele foi feito, então, sem essa lista, as chamadas de pacotes brutos falham com `unsupported`.

## IDs de pacote e versões de protocolo {#packet-ids-and-protocol-versions}

Um ID de pacote é o número do pacote na lista de pacotes do seu estado de protocolo, e os números mudam entre versões do Minecraft: o mesmo ID nomeia um pacote diferente em outra versão. O Calcite fala o protocolo 778, Minecraft 26.4. Um plugin que lê, substitui ou monta pacotes lista os protocolos que trata:

```toml
protocol = [778]
```

O host verifica essa lista no carregamento: um plugin cuja lista não inclui 778 é recusado e não é carregado. Um plugin sem lista é carregado, mas sem o recurso `raw_packets`. Canais, tarefas de configuração e remapeamento de registros nomeiam as coisas pelo ID com namespace, então não precisam da lista `protocol` e continuam funcionando entre versões.

## Interceptar pacotes {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` se inscreve, no carregamento, em um tipo de pacote que o cliente envia, em um estado de protocolo: o handshake (`PROTOCOL_STATE_HANDSHAKE` e o pacote 0, cujo ID é o mesmo em todas as versões), ou um pacote para o servidor no status, na configuração ou no jogo, pelo ID dele nesta versão do protocolo. O login, onde ficam os pacotes da autenticação, e os pacotes para o cliente falham com `unsupported`. Alguns pacotes continuam sendo do Calcite:

| Pacotes | Interceptá-los |
| --- | --- |
| `finish_configuration` da configuração e `configuration_acknowledged` do jogo | Falha com `denied`. Eles levam o cliente a outro estado, o que muda como o resto do que ele envia é lido. |
| `keep_alive` e `pong` na configuração e no jogo, e `ping_request` no status e no jogo | Só funciona em `PRIORITY_OBSERVE`, e falha com `denied` em qualquer outra prioridade. O servidor mede a conexão por eles. |

Cada pacote vai para toda interceptação do tipo dele como uma chamada `CALL_KIND_PACKET` no escopo net, cujo alvo é a inscrição. As chamadas rodam na thread de rede, na ordem em que o cliente enviou os pacotes, antes de o Calcite ler o pacote, e na mesma ordem não importa quantos workers de região o servidor tenha. Elas rodam por prioridade e depois na ordem de carregamento dos plugins, e cada uma vê o pacote como a anterior o deixou. Um cancelamento descarta o pacote: o Calcite nunca o lê, e nenhuma interceptação seguinte o vê. Uma interceptação em `PRIORITY_OBSERVE` vê o pacote, mas não pode mudá-lo. O que uma chamada envia sai quando ela retorna, antes de o Calcite responder ao pacote.

Uma substituição precisa ser lida como exatamente um pacote do tipo dela, como o Calcite o lê. Uma que não é lida assim é ignorada, o pacote segue como estava, e o log do servidor registra isso na primeira vez que cada interceptação faz isso. Um pacote do jogo que o Calcite ainda não lê aceita qualquer corpo.

Para o handshake, o Calcite depois divide o nome do host nos bytes NUL, onde clientes Forge e NeoForge acrescentam marcadores como `FML3`. O encaminhamento moderno do Velocity vem depois, no login, e estas chamadas não mexem nele.

As interceptações usam o orçamento para clientes do plugin, como toda chamada net. O tempo delas conta para o que o cliente delas pode levar no tick, então uma interceptação lenta faz os pacotes seguintes desse cliente esperarem por um tick posterior, ainda na ordem em que ele os enviou, e não afeta os pacotes dos outros clientes.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Inscreve-se em um tipo de pacote, no carregamento. Retorna a inscrição. | `unsupported` para o login e os pacotes para o cliente. `bad_argument` para um estado ou uma direção que não existe, um ID além dos pacotes para o servidor do estado, ou uma prioridade além de `PRIORITY_OBSERVE`. `denied` para os pacotes acima. `wrong_phase` depois do carregamento. |
| `handshake_read()` | O corpo do handshake, sem o comprimento e o ID: a versão do protocolo, o nome do host, a porta e a intenção, como o cliente os escreveu ou a última interceptação os deixou. | `wrong_phase` fora de uma chamada de pacote do handshake. |
| `handshake_replace(data)` | Substitui o corpo do handshake, como faz o encaminhamento de um proxy. Um corpo que não pode ser lido como exatamente um handshake é ignorado, assim como qualquer substituição em `PRIORITY_OBSERVE`. | `wrong_phase` fora de uma chamada de pacote do handshake. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |
| `packet_read()` | O corpo do pacote interceptado, sem o comprimento e o ID, como o cliente o escreveu ou a última interceptação o deixou. | `wrong_phase` fora de uma chamada de pacote. |
| `packet_replace(data)` | Substitui o corpo do pacote interceptado. Um corpo que não pode ser lido como exatamente um pacote do tipo dele é ignorado, assim como qualquer substituição em `PRIORITY_OBSERVE`. | `wrong_phase` fora de uma chamada de pacote. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |
| `packet_cancel()` | Descarta o pacote interceptado. É ignorada em `PRIORITY_OBSERVE`. | `wrong_phase` fora de uma chamada de pacote. `denied` para o handshake. |
| `packet_send(connection, state, packet, data)` | Envia um pacote que o plugin montou: veja [Enviar pacotes](#sending-packets). | Veja abaixo. |

## Enviar pacotes {#sending-packets}

`packet_send(connection, state, packet, data)` envia ao cliente um pacote que o plugin montou. `packet` é o ID dele em `state` nesta versão do protocolo, e `data` é o corpo dele, sem o comprimento e o ID. O Calcite não lê o corpo, então um corpo que o cliente não consegue ler desconecta esse cliente, como qualquer pacote inválido. Ele sai do mesmo jeito que os pacotes do próprio Calcite, comprimido e criptografado com eles, e o remapeamento de registros da conexão também se aplica a ele. Três partes chegam ao cliente como foram escritas: as partículas e o som de `explode`, o estado de bloco no `add_entity` de um bloco caindo e os valores de `container_set_data`.

Em uma chamada net, ele vai para a própria conexão da chamada, no estado atual da conexão, quando a chamada retorna, na ordem com os payloads personalizados da chamada. Em uma região ou na instância global, ele vai para uma conexão no jogo, pelo handle ativo que `player_connection` fornece. Sucesso significa que ele entrou na fila: a rede o envia no início do próximo tick, ou o descarta se até lá a conexão não existir mais ou tiver saído do jogo.

| Falha com | Quando |
| --- | --- |
| `unsupported` | `state` é login. |
| `bad_argument` | `state` não tem pacote para o cliente com esse ID (aqui o handshake e o status não têm nenhum), ou o corpo passa de 1 MiB. |
| `denied` | O pacote é `bundle_delimiter` ou `start_configuration` do jogo, ou `finish_configuration` da configuração. Eles mudam como o cliente lê o que vem depois, então só o Calcite os envia. |
| `wrong_phase` | Em uma chamada net, `state` não é o estado da conexão. Em uma região ou na instância global, `state` não é o jogo. Em uma chamada de um provedor de IA de mobs. |
| `stale_handle` | Em uma chamada net, outra conexão. Em uma região ou na instância global, o handle da conexão atual, ou um jogador que saiu ou está saindo. |
| `bad_handle` | `connection` não é um handle de conexão. |
| `budget_exceeded` | As alterações na fila da chamada passam de 8 MiB. |

## Canais de payload personalizado {#custom-payload-channels}

`channel_register(channel, states)` registra um canal no carregamento, aberto nos estados de protocolo que `states` nomeia, um bit por estado: `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` ou `PROTOCOL_STATE_PLAY`. O Calcite anuncia os canais abertos na configuração e no jogo a cada cliente em `minecraft:register` quando ele entra nesses estados, e guarda os canais que cada cliente anuncia (até 256, de até 128 bytes cada).

Um payload que o cliente envia no canal do plugin, em um estado em que o canal está aberto, chega como uma chamada `CALL_KIND_MESSAGE` no escopo net, com o payload como entrada. Enquanto a própria tarefa de configuração do plugin roda, ele vai para a tarefa (veja abaixo). Os payloads em canais que ninguém registrou são descartados, como o vanilla os descarta.

No login, um payload que o plugin envia sai como uma consulta de login. A resposta do cliente chega como uma chamada de mensagem no mesmo canal, com uma entrada vazia quando o cliente não entendeu a consulta.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `channel_register(channel, states)` | Registra um canal, no carregamento. Um nome sem namespace recebe `minecraft:`. Registrar o mesmo canal de novo com os mesmos estados não faz nada. | `bad_argument` para um nome que não é um ID com namespace, nenhum estado, ou um estado que não seja login, configuração ou jogo. `conflict` para o canal de outro plugin, o mesmo canal com outros estados, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` e `velocity:player_info`. `wrong_phase` depois do carregamento. |
| `custom_payload_send(connection, channel, payload)` | Envia um payload em um dos canais do plugin. Em uma chamada net, ele sai quando a chamada retorna. | `bad_argument` acima de 1 MiB. `not_found` para um canal que nenhum plugin registrou. `denied` para o canal de outro plugin. Em uma chamada net, `wrong_phase` para um canal que não está aberto no estado da conexão, e `stale_handle` para outra conexão. |

Em uma região ou na instância global, sucesso significa que o payload entrou na fila. A rede o envia depois da chamada, ou o descarta se a conexão não existir mais, se o estado dela não for um em que o canal está aberto ou se, no jogo, o cliente não tiver anunciado o canal. Essas chamadas precisam do handle ativo da conexão, que `player_connection` fornece para um jogador online. O handle da conexão atual falha ali com `stale_handle`.

## Tarefas de configuração {#configuration-tasks}

`config_task_register(name)` registra uma tarefa no carregamento. Toda conexão põe as tarefas dos plugins na fila quando entra na configuração, executa-as na ordem em que foram registradas assim que os registros do servidor estão sincronizados com o cliente, e não termina a configuração até que cada uma seja concluída.

Uma tarefa começa como uma chamada `CALL_KIND_CONFIG_TASK` no escopo net, cujo alvo é o handle da tarefa e cuja entrada são os canais que o cliente anunciou até então, unidos por bytes NUL. A tarefa pode ser concluída nessa chamada ou esperar pelo cliente: enquanto ela espera, cada payload que o cliente envia em um dos canais do plugin chega à tarefa como outra chamada, cuja entrada é o nome do canal como uma string de protocolo (o comprimento como VarInt, depois UTF-8), seguido do payload.

Uma tarefa que não é concluída em 30 segundos, ou cujo plugin é desativado enquanto ela espera, desconecta o cliente com a mensagem de cliente incompatível do vanilla.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `config_task_register(name)` | Registra uma tarefa, no carregamento, e retorna seu handle. Um nome sem namespace recebe o ID do plugin como namespace. | `bad_argument` para um nome em outro namespace ou que não é um ID. `conflict` para um nome já usado. `wrong_phase` depois do carregamento. |
| `config_task_finish(connection, task, accept, reason)` | Conclui a tarefa para a conexão. `accept` deixa a configuração seguir para a próxima tarefa. Caso contrário, o cliente é desconectado com `reason`, um componente de texto em NBT, ou com a mensagem de cliente incompatível do vanilla quando `reason` está vazio. | `bad_handle` para uma `connection` ou `task` que não é um handle desse tipo. `wrong_phase` fora da chamada da própria tarefa, para qualquer tarefa que não seja aquela a que a chamada se refere, ou para uma segunda conclusão na mesma chamada. `stale_handle` para outra conexão. `budget_exceeded` quando as alterações na fila da chamada passam de 8 MiB. |

## Remapeamento de registros {#registry-remapping}

Um cliente cujos mods adicionam entradas de registro pode numerá-las de forma diferente do servidor. `registry_remap(connection, registry, mapping)` informa ao Calcite como o cliente dessa conexão numera um registro, e a partir daí os IDs que o servidor envia a esse cliente são traduzidos. `mapping` são pares de `u32` little-endian, o ID do servidor e depois o do cliente. Os IDs que ele não lista saem sem alteração. Um mapeamento vazio remove o remapeamento da conexão para esse registro.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Remapeia os IDs de rede de um registro para uma conexão. Funciona em qualquer chamada net, menos em uma chamada de pacote. | `bad_argument` para um registro desconhecido, um comprimento que não é múltiplo de 8, um ID do servidor listado duas vezes, dois IDs do servidor mapeados para um mesmo ID do cliente, um ID do cliente fora do intervalo, ou um registro definido por dados cujos pares não trocam IDs apenas entre si. Para blocos, também `bad_argument` para um ID que não é um bloco, um bloco que não seja ar mapeado para ar (0), ou um bloco mapeado sobre outro com um número diferente de estados, a menos que os blocos troquem IDs em um ciclo. `wrong_phase` em uma chamada de pacote. `stale_handle` para outra conexão. |

Referência (em inglês): [net](../../../../../docs/plugins/api/net.md).
