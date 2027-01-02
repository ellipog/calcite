---
title: Tarefas e mensagens
description: Como executar código mais tarde ou em um timer, e enviar dados entre as instâncias de um plugin e para outros plugins.
---

# Tarefas e mensagens

Uma tarefa executa um callback do plugin depois de um atraso, uma vez ou repetidamente, onde quer que esteja aquilo que ela acompanha na hora em que vence. Uma mensagem leva bytes de uma das instâncias de um plugin para outra, ou para outro plugin, e chega em uma fase posterior, nunca durante a chamada que a enviou. O que uma tarefa ou mensagem precisa viaja com ela como bytes.

Um handler que falha não agenda tarefas nem envia mensagens: o que ele agendou e enviou é descartado junto com o resto das suas alterações.

## Exemplo {#example}

A cada cinco minutos, a instância global envia uma dica a cada jogador online. A mensagem é tratada na região em que o jogador está quando ela chega.

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` agenda uma tarefa repetida na instância global quando o plugin carrega. Nem as tarefas nem as mensagens entre as instâncias do próprio plugin exigem uma capacidade.

## Tarefas {#tasks}

`task_schedule` acompanha o dono indicado por `TaskOn`. Use `TaskOn.Global` para a instância global ou `TaskOn.Player(p)` para um jogador. Uma tarefa global roda na fase global com um `GlobalCtx`. A tarefa de um jogador roda na fase do mundo, na região em que o jogador estiver no momento, com um `RegionCtx`, e deixa de existir quando o jogador sai. A de um chunk, em `TaskOn.Chunk(c)` com um handle de [`chunk_at`](worlds-and-blocks.md#chunks), roda na mesma fase, na região do chunk. Uma execução que vence enquanto o chunk não está totalmente carregado é pulada, então uma tarefa que roda uma vez se perde nesse caso. Ela deixa de existir quando o chunk é descarregado. A de uma entidade, em `TaskOn.Entity(e)`, roda na mesma fase, na região em que a entidade estiver, e deixa de existir quando a entidade some ou é descarregada. A entidade de um jogador conta como o jogador.

`delay` e `period` são em ticks. Uma tarefa agendada no tick T roda pela primeira vez no tick T + `delay`, e um `delay` de 0 conta como 1, então uma tarefa nunca roda no tick que a agendou. Com um `period` acima de 0, ela roda de novo a cada `period` ticks depois disso, até ser cancelada ou seu dono deixar de existir; com 0, roda uma vez. Se não sobrar tempo em um tick para uma tarefa que roda uma vez, ela roda no tick seguinte. O mesmo vale para uma que o servidor [interrompe no meio](#messages) porque o tick acabou. Uma que se repete pula essa vez e espera a próxima.

O callback é um número que o plugin escolhe, e o host o devolve com as capturas: os bytes dados quando a tarefa foi agendada. `@task` em `fn(ctx: RegionCtx, captures: List<u8>)`, ou o mesmo com `GlobalCtx`, escolhe o número e cria o `after(ctx, on, delay, period, captures)` da parte, que a agenda. Use `RegionCtx` para uma tarefa em um jogador, uma entidade ou um chunk e `GlobalCtx` para uma global. `@every(ticks:, delay:)` em `fn(ctx: GlobalCtx)` é um timer global sem capturas. As capturas podem ter até 64 KiB. Coloque nelas o que a tarefa precisa para encontrar seu alvo de novo, como o UUID de um jogador, como faz o aquecimento do [exemplo Homes](../../../../../plugins/samples/homes/homes.calx).

Um plugin pode ter até 65.536 tarefas. Uma tarefa agendada em uma região é confirmada na barreira no fim do tick. Se várias regiões ocuparem as últimas vagas livres do plugin em um mesmo tick, vencem os IDs de região menores e, depois, a ordem em que as tarefas foram agendadas; o host registra no log cada tarefa que rejeita, e o handle dela fica obsoleto.

A partir da API `1.159`, use `calcite.kit.schedule_until_leave` para receber um callback quando um jogador sair, uma entidade desaparecer ou for descarregada, ou um chunk for descarregado. Com dois componentes `@task`, `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` agenda `Ready` para rodar após 20 ticks com um `RegionCtx`. Você também pode tratar os números dos callbacks em `on_call`.

Se o dono sair antes da execução de uma tarefa única já confirmada ou enquanto uma repetição estiver pendente, a tarefa mantém o identificador e passa a rodar uma única vez na instância global. A limpeza não executa código do plugin. `on_leave` (aqui, `Left`) fica agendado para o próximo tick de tarefas, com os `captures` originais e um `GlobalCtx` sem acesso à região. O orçamento normal por tick se aplica e você ainda pode cancelar a tarefa. Nesse momento os dados de sessão do jogador já não existem, um handle de jogador guardado retorna `stale_handle` e o mesmo jogador pode já ter voltado. Coloque tudo o que precisar em `captures`, com uma marca própria para cada reserva e não só o UUID.

Um dono recém-vinculado tem 600 ticks para aparecer. Se uma entidade provisória nunca aparecer, a tarefa confirmada considera que ela saiu ao fim desse prazo. Mudar de região, ficar temporariamente sem região ou aguardar a configuração do cliente não conta como saída. Uma falha no agendamento, o término normal de uma tarefa de execução única, o cancelamento, a reversão de alterações, a rejeição na barreira e o descarregamento ou a substituição do plugin não acionam `on_leave`. Ao parar o servidor, nenhum dos dois callbacks roda, então limpe o que você salvou em `on_unload` ou no próximo carregamento. Uma reinicialização a quente mantém a tarefa.

Uma tarefa única cujo chunk não está totalmente carregado na hora fica pendente e roda mais tarde. Com `task_schedule` ela se perde.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Agenda uma tarefa e retorna seu handle. `owner` é um `TASK_OWNER_*` e `key` o handle dele, ou 0 para a instância global. `schedule(ctx, on, delay, period, callback, captures)` e o `after` de `@task` a envolvem. Região ou instância global. | `bad_argument` para um dono desconhecido, capturas com mais de 64 KiB, ou um plugin com 65.536 tarefas. `bad_handle` para uma chave que não é o tipo de handle do dono. `stale_handle` para um jogador que não está online no início do tick, uma entidade que não está lá, e um handle de chunk que não vale mais. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Retorna o identificador da tarefa de um jogador, uma entidade ou um chunk. O identificador regional é provisório até a barreira. Disponível em `RegionCtx`, `GlobalCtx` e `ServerCtx`. | Valem os erros de `task_schedule`. `TaskOn.Global` também retorna `bad_argument`. |
| `task_cancel(task)` | Cancela uma tarefa, incluindo uma que vence neste tick e ainda não rodou. `cancel_task(ctx, task)` a envolve. Região ou instância global. | `bad_handle` para um handle que não é de tarefa. `stale_handle` se a tarefa não estiver mais pendente ou pertencer a outro plugin. |

Use `task_current` dentro de uma tarefa para obter seu handle. Uma tarefa de execução única já saiu da fila. Se ela se repete, `task_queued` ainda vê a próxima execução até o cancelamento. `task_pending` e `task_cancel_all` veem as mesmas tarefas que `task_cancel`, incluindo as mudanças desta chamada e os handles provisórios da região. Um jogador pode levar uma tarefa para outra região na mesma sessão. As mudanças de outras regiões aparecem na barreira. Tarefas agendadas após o cancelamento em grupo são mantidas. `task_cancel_all` cancela todas as tarefas que o plugin vê em todas as regiões e para todos os jogadores, incluindo os timers de `@every`. Para cancelar só algumas, veja o dono em cada linha de `task_pending` e cancele-as com `task_cancel`. O que uma chamada de serviço agenda ou cancela só aparece quando a chamada mais externa termina. Após um reinício a quente, uma tarefa de execução única agendada com `task_schedule` e já vencida ainda roda, mas você não pode mais vê-la nem cancelá-la. Uma tarefa já vencida de `task_schedule_until_leave` continua agendada durante a transferência. Você pode vê-la e cancelá-la até que ela rode ou que o novo host confirme a saída do dono.

## Mensagens {#messages}

Uma mensagem vai para um `To`: `To.Global`, a instância global do plugin, ou `To.Player(p)`, `To.Entity(e)` ou `To.Chunk(c)`, a região em que o jogador, a entidade ou o chunk estiver quando a mensagem chegar. Uma mensagem para uma entidade é descartada se até lá a entidade tiver sumido ou sido descarregada, e uma para um chunk se o chunk não estiver carregado. Quando o envio dá certo, a mensagem foi aceita, não entregue: o alvo dela ainda pode sumir antes que ela chegue.

O destinatário distingue as mensagens pelo canal, um número. Uma struct com `@message(channel:, region:, global:)` é enviada com seu `send(ctx, to, how)`, que a codifica como NBT, e é lida de volta no canal, que por padrão é um número derivado do nome da struct. `region` e `global` nomeiam as funções, `fn(ctx: RegionCtx, m: Self) ! AbiError` e a mesma com `GlobalCtx`, que a tratam onde ela chega. Uma mensagem sem handler onde chega é descartada. O handler não fica sabendo quem enviou a mensagem, nem para qual jogador ela foi, então coloque isso na mensagem.

`Delivery` diz o que fazer com uma mensagem para um jogador que já saiu quando ela é entregue. Por padrão, ela é descartada. Com `Delivery { offline_keep: true }`, ela é guardada até o jogador entrar de novo, até um limite de 1.024 mensagens guardadas e 8 MiB delas no servidor; acima disso, é descartada. Com `Delivery { load: true }`, uma mensagem para um chunk que não está carregado é guardada dentro dos mesmos limites enquanto o servidor carrega o chunk. O chunk ocupa um dos [`plugin-terrain-tickets`](../guide/configuration.md) que todos os plugins dividem, então a mensagem espera enquanto todos estiverem ocupados. O chunk pode ser descarregado de novo depois que a mensagem é entregue.

Uma mensagem também pode chegar em um tick em que não sobra tempo para o plugin. Nesse caso, ela espera o tick seguinte e vai na frente das mais novas. O mesmo vale para as demais mensagens de um tick quando o plugin já recebeu uma e resta menos de um décimo do seu orçamento de tick, para que muitas mensagens pequenas não se somem em uma falha. Até 1.024 mensagens e 8 MiB delas podem esperar assim no servidor; acima disso, são descartadas e o log avisa. Quando metade disso está ocupada, um plugin que ainda tinha mensagens esperando as recebe até esgotar o orçamento, e ultrapassá-lo volta a ser uma falha.

Em um servidor atrasado, o tick pode acabar enquanto um handler roda. O servidor então interrompe a chamada, e [nada do que ela colocou na fila acontece](capabilities-and-budgets.md#budgets). A mensagem é processada mais uma vez desde o início no tick seguinte, antes das mais novas, e dessa vez só o orçamento de tick do plugin pode interrompê-la. Os arquivos que ela gravou na [pasta de dados](data-and-config.md#the-data-folder) ficam, então um handler que os grava precisa poder fazer isso duas vezes. O mesmo vale para uma tarefa que roda uma vez.

O host encaminha as mensagens na barreira no fim de cada tick e de novo quando as fases global e do mundo começam. Cada uma vai, em uma ordem fixa, para a próxima fase que executa seu alvo: primeiro as guardadas, depois as da instância global, depois as de cada região em ordem crescente de ID de região, as de cada remetente na ordem em que ele as enviou. Uma mensagem da instância global chega à região de um jogador na fase do mundo do mesmo tick. Uma mensagem de uma região para a instância global chega na próxima fase global, que é mais tarde no mesmo tick se foi enviada na fase de pacotes. Uma mensagem de uma região para um jogador chega na fase de pacotes do tick seguinte. Hoje o servidor executa o mundo como uma única região.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Envia um payload em um canal para uma das instâncias do próprio plugin. `target` é um `MESSAGE_TARGET_*` e `key` o handle dele, ou 0 para a instância global. `flags` são as de `Delivery`: 1 para guardá-la para um jogador offline, e 2 para carregar um chunk. `send(ctx, to, channel, payload, how)` e o `send` de uma struct `@message` a envolvem. Região, instância global ou chamada de rede. A partir de uma chamada de rede, ela só sai quando a chamada retorna com sucesso. | `bad_argument` para um alvo desconhecido, `flags` acima de 3, ou um payload com mais de 1 MiB. `bad_handle` e `stale_handle` como `task_schedule` os gera. `unsupported` para uma entidade em uma chamada de rede. |
| `message_send_plugin(plugin, channel, payload)` | Envia um payload em um canal para a instância global de outro plugin, pelo ID dele. Exige `messaging`, que é concedida mediante solicitação. `send_plugin(ctx, plugin, channel, payload)` a envolve. Região ou instância global. | `missing_capability` sem `messaging`. `not_found` para um plugin que não está carregado. `bad_argument` para um payload com mais de 1 MiB. |

O plugin que recebe pega o payload no canal em sua instância global, como pega as próprias mensagens. Uma struct `@message` ali com um `channel:` explícito e um handler `global` o lê, então quem envia passa esse canal e o NBT de uma struct com os mesmos campos: `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

Quando um plugin é descarregado, as tarefas dele e as mensagens para ele e dele são descartadas.

Em um plugin com uma [instância live](live-instance.md#later), tarefas e mensagens veem a memória dela, mas não podem usar as funções `live_*`.

Referência (em inglês): [task](../../../../../docs/plugins/api/task.md), [message](../../../../../docs/plugins/api/message.md).
