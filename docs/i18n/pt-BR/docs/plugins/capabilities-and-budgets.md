---
title: Capacidades e orçamentos
description: As capacidades que um plugin pede, o tempo e a memória que cada chamada dele recebe, e o que acontece quando uma chamada falha.
---

# Capacidades e orçamentos

Um plugin pede capacidades no `plugin.toml` dele. Cada chamada ao plugin roda com um orçamento de tempo e dentro de um limite de memória. Uma chamada que entra em pânico ou estoura o orçamento é uma falha, e um plugin que falha com frequência demais é desativado até o servidor reiniciar.

## Capacidades {#capabilities}

Uma capacidade é algo que o plugin tem permissão de fazer, como `files` ou `net_http`. O plugin lista as que precisa no `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Por padrão (`require-trusted-plugins=false`), o Calcite concede as capacidades conhecidas de `plugin.toml`, exceto [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` e as listadas em `deny` de `plugins/capabilities.toml`. O proprietário precisa conceder essas seis capacidades explicitamente, mesmo a plugins confiáveis. Para elas, `deny` prevalece sobre `grant`. Quando um plugin recebe automaticamente capacidades elevadas (fora das 9 básicas e sem concessão explícita), o Calcite registra essas capacidades na inicialização.

Defina `require-trusted-plugins=true` em `calcite.properties` para o modo estrito. No modo estrito, 9 das 41 capacidades são concedidas só por pedir e as outras 32 exigem que o operador as conceda em `plugins/capabilities.toml`, onde `deny` revoga uma capacidade.

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

No modo estrito, um plugin cujo ID está em `trusted-plugins` recebe todas as capacidades que pede, exceto `session_op`, `action_audit`, `udp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` e `protect_mining`, que continuam exigindo `grant`. Essas concessões não isolam o código nativo. A [referência](../../../../../docs/plugins/api/README.md#capabilities) indica quais capacidades são concedidas por pedir. Com `require-trusted-plugins=true`, o sim de um provedor de permissões a um comando do Minecraft só conta se o plugin também tiver `session_op`, e o não sempre conta.

Um plugin que pede uma capacidade que não recebe carrega mesmo assim. O console cita o que não foi concedido, `has_capability` retorna false para isso, e cada função que precisa disso retorna `missing_capability`. Uma [recarga](reloading.md) cuja nova versão receberia outras capacidades é recusada, então a mudança exige reiniciar. Quando uma configuração válida revoga permissões de recuperação, o plugin as perde na próxima recarga, mesmo se a nova versão não carregar.

Para [ler instantâneos do inventário](inventories.md#inventory-recovery), solicite `recovery_read` no `plugin.toml`. O proprietário pode conceder essa permissão ao plugin `records` em `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

Se uma falha desativar um plugin, as regras de `reserved_loot` continuam valendo. Se o plugin estiver ausente, falhar ao carregar ou não tiver permissão, os contêineres ficam desprotegidos.

### Manter o servidor ativo sem jogadores {#keeping-an-empty-server-ticking}

Solicite `pause_hold` e peça ao proprietário que conceda a capacidade em `plugins/capabilities.toml`. Para continuar um trabalho depois que todos saírem, chame `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` em `on_load`, em um comando global ou em uma tarefa global. Ao terminar, chame `server_pause_hold(PAUSE_HOLD_RELEASE)`. Repetir o pedido não o duplica. Se o servidor já estiver pausado, os mundos voltam a funcionar no tick seguinte. Quando o último pedido é retirado e ninguém está jogando, a contagem de `pause-when-empty-seconds` recomeça.

Em vez de `PAUSE_HOLD_UNTIL_RELEASED`, você pode passar um número de ticks do servidor. O pedido então termina sozinho. Cada plugin tem um só pedido, então cada chamada substitui o que resta do anterior. O servidor registra quando ele começa e termina. Tudo isso exige a API 1.123.

Um mundo sem jogadores continua seguindo a regra do próprio jogo. Depois de 300 ticks, as entidades e entidades de bloco dele param e ele não recebe `level_tick`. Se o trabalho precisar delas, mantenha um chunk desse mundo carregado com `/forceload`.

`server_paused()` indica a última decisão de pausa por falta de jogadores. A leitura mantém a contagem regressiva. Um pedido entra em vigor na próxima decisão. O valor independe de `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

Desativar um plugin remove o pedido dele. Após uma recarga bem-sucedida ou uma reinicialização, o plugin precisa pedir de novo. Se a recarga falhar, a versão anterior continua ativa. Reinicie o servidor para alterar as permissões. O pedido não cancela `/tick freeze` nem impede o desligamento. Enquanto ele vale, o servidor não entra em [sono profundo](../hosting.md#deep-sleep).

## Orçamentos {#budgets}

| Chamada | Orçamento |
|---|---|
| A maioria das chamadas em um tick: eventos, comandos, tarefas | O orçamento de tick, 10 ms por padrão, dividido entre as chamadas do plugin no tick. Cada chamada recebe o que resta dele no tick. |
| As mesmas chamadas de um plugin com [`hold_tick`](#plugins-that-may-be-slow), e as que respondem ao que um cliente enviou | 5 s, ou um quinto de `crash-hang-seconds` ou de `max-tick-time` se for menos |
| Uma chamada pelo que um cliente enviou, como um handler de `"player_move"`, ou a chamada de um cliente de gerenciamento a um [método RPC](services.md#management-rpc-methods) de um plugin | O orçamento de tick para cada chamada, com as chamadas de cada cliente limitadas a uma parte de mais um orçamento de tick ([enxurradas](events.md#floods)) |
| Uma etapa de geração do mundo | O orçamento de geração do mundo, 500 ms por padrão, para cada etapa de um chunk |
| A chamada a um plugin de armazenamento pelo mundo que ele guarda | O orçamento de geração do mundo para cada chamada, e pelo menos 10 s de tempo real ([o que um orçamento mede](#what-a-budget-measures)) |
| A chamada de um hook de rede bruto para um pacote que o servidor envia | O orçamento de tick, dividido entre as chamadas do plugin para pacotes que o servidor envia no tick, separado das outras chamadas dele ([pacotes brutos](raw-packets.md#budget)) |
| A chamada de outro plugin a um dos [serviços](services.md#time) dele, ou o handler dele de um [evento de outro plugin](events.md#a-plugins-own-events) | O orçamento de tick para cada chamada, à parte das chamadas próprias dele no tick, e nunca mais do que resta a quem chama menos 1 ms |
| Uma [camada](providers.md#wraps) de `"mob_ai"` para a qual a camada anterior passa uma chamada | O que resta do orçamento de tick do plugin, como nas outras chamadas dele no tick, e nunca mais do que resta a quem chama menos 1 ms. O tempo dela não é cobrado de quem chama. |
| Toda chamada de um plugin com uma [instância live](live-instance.md#limits), exceto as das duas linhas acima, as de geração de mundo, os quadros de pacotes brutos, `on_load` e `on_unload` | 5 s para cada chamada, ou um quinto de `crash-hang-seconds` ou `max-tick-time` se for menor, à parte do orçamento de tick. O dobro para o `start` da instância. |
| `on_load`, `on_unload`, `on_reload` e os handlers de `"server_started"` e `"server_stopping"` | 5 s |

Quando as chamadas de um plugin em um tick já gastaram o orçamento de tick dele, as chamadas seguintes nesse tick são puladas, sem falha. Mensagens, tarefas que rodam uma vez e os resultados de [operações assíncronas](async-io.md) não se perdem: elas [esperam o tick seguinte](tasks-and-messages.md#messages).

O prazo do tick do servidor é independente do orçamento do plugin. Ele não vale para um comando dado no console ou por RCON, que é executado mesmo em um tick atrasado. Se o prazo interromper uma chamada antes que o plugin esgote seu orçamento, o servidor descarta os efeitos pendentes da chamada. Uma mensagem ou uma tarefa que roda uma vez ganha então [mais uma tentativa](tasks-and-messages.md#messages) no tick seguinte. A interrupção não conta como falha nem desativa o plugin, e a reprodução interrompe a chamada no ponto registrado. O log informa o plugin e o handler, no máximo uma vez por minuto para cada um. Um plugin que precise de mais tempo pode pedir `hold_tick`. Em um servidor que não dá conta, os plugins ainda têm o primeiro décimo de cada tick, 5 ms a 20 ticks por segundo. O prazo não vale para um handler de um evento que ele pode cancelar, que é chamado também em um tick atrasado, mas vale para um handler `Observe`. O orçamento do próprio plugin continua valendo: depois de gasto, os handlers dele são pulados e o que poderiam ter cancelado acontece, a menos que um pacote de um jogador o tenha causado.

O operador define os padrões com `plugin-tick-budget-ms` (de 1 a 1000), `plugin-call-wait-ms` (de 50 a 10000) e `plugin-worldgen-budget-ms` (de 1 a 60000) em `calcite.properties`, e os de um plugin em `plugins/capabilities.toml`, onde `tick-budget-ms` vai até 60000, `wait-ms` vai de 50 a 10000 e `worldgen-budget-ms` até 600000:

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
heap-mb = 512
```

Em um tradutor de protocolos, `frame-budget-ms` limita cada quadro de entrada ou saída e o aviso de encerramento (de 1 a 60000 ms). Uma instalação nova permite 20 ms por quadro e 10 ms para o trabalho normal do tick. Sem `frame-budget-ms`, vale o `tick-budget-ms` explícito do plugin ou, na ausência dele, o limite de tick personalizado do servidor. Os quadros recebidos continuam contando na cota do cliente que os enviou. Uma falha do tradutor desconecta o cliente.

### Plugins que podem ser lentos {#plugins-that-may-be-slow}

Código escrito para o Paper segura o servidor enquanto trabalha, e nada o interrompe. Por isso, um plugin convertido de Java pede `hold_tick`. O servidor então espera até 5 segundos pelas chamadas dele em um tick, em vez de interromper uma aos 10 ms, e o prazo do tick também não as interrompe. Um `tick-budget-ms` que você der ao plugin pelo nome vale no lugar dos 5 segundos. Os outros plugins mantêm o orçamento que tinham.

Quando um plugin assim segura o servidor por 50 ms ou mais em um tick, o log diz por quanto tempo e em qual handler, no máximo uma vez a cada 10 segundos. Uma chamada que nunca termina é interrompida depois dos 5 segundos, bem antes de `crash-hang-seconds` reiniciar o servidor. Quando esses plugins já seguraram um tick por um segundo no total, as chamadas seguintes deles nesse tick são puladas, como depois de um orçamento esgotado.

Com `require-trusted-plugins=true`, `hold_tick` precisa da sua concessão ou de um plugin confiável. Sem ele, o plugin ainda carrega, com os 10 ms de sempre, e o console avisa que ele pode parar de funcionar.

### O que um orçamento mede {#what-a-budget-measures}

Um orçamento conta o tempo de CPU que a thread do plugin gasta na chamada, incluindo as funções do host que ela chama. O tempo que a thread passa esperando para rodar, como quando a máquina está sobrecarregada ou usando swap, não conta. Uma chamada que leva mais que o quádruplo do orçamento em tempo real, e pelo menos a margem de espera, estoura o orçamento seja qual for o tempo de CPU. Assim, uma que dorme ou espera um lock ou E/S pode segurar o tick até a margem de espera, mas não por mais tempo. A margem de espera é de um segundo por padrão: `plugin-call-wait-ms` (de 50 a 10000 ms) em `calcite.properties` e `wait-ms` sob `[plugins.<id>]` em `plugins/capabilities.toml` a definem. A margem de espera pode ser maior que `crash-hang-seconds` ou `max-tick-time`; a reinicialização por travamento ainda para o servidor primeiro. Plugins que podem segurar o tick e instâncias live mantêm a margem maior de uma vez e meia o orçamento. No Linux e no Windows, esse tempo real não inclui o tempo em que a máquina segurou a thread, como quando todos os processadores estão ocupados ou o limite de CPU de um contêiner acabou. No Windows ele conta se a thread também dormiu ou esperou por algo mais ou menos nesse momento, e no macOS conta sempre, porque eles não dizem quanto foi. Um quadro de um tradutor tem pelo menos 1 segundo de tempo real, porque cada um que estoura o orçamento desconecta um jogador. O tempo gasto nas chamadas da [pasta de dados](data-and-config.md#the-data-folder) não conta para nenhum dos dois limites.

A chamada a um plugin de armazenamento pelo mundo que ele guarda tem pelo menos 10 segundos de tempo real, porque espera o disco. Durante os `plugin-fault-window-seconds` segundos depois de uma falha do plugin, o limite volta a ser o quádruplo do orçamento, então um que trava toda vez não segura o `save-all flush` por muito tempo.

### Como uma chamada é interrompida {#how-a-call-is-stopped}

- **Nativo.** O código compilado com `--plugin` conta combustível nos saltos de volta dos laços e na entrada de cada função, 1.000.000 para cada milissegundo de orçamento, e uma chamada que fica sem ele para onde está. Uma chamada que estoura o orçamento sem ficar sem combustível, como uma que passa o tempo no host ou dormindo, para na próxima função do host que chamar, ou roda até o fim se não chamar nenhuma, e conta como falha nos dois casos.
- **WebAssembly.** O combustível conta instruções, 2.000.000 para cada milissegundo de orçamento, então um laço infinito para na mesma instrução em qualquer máquina. O motor também confere o tempo a cada milissegundo e interrompe uma chamada cerca de 1 ms depois que ela passa do orçamento inteiro ou do limite em tempo real (16 ms no Windows). Uma chamada que termina acima do que restava ao tick dela falha ao retornar.

## Memória {#memory}

`plugin-heap-mb` em `calcite.properties` (256 MiB por padrão, de 1 a 1024) ou o `heap-mb` próprio de um plugin limita a memória dele. Enquanto `plugin-heap-mb` for 256, um plugin com `hold_tick` e sem `heap-mb` próprio tem 512.

- **Nativo.** Cada chamada roda em um heap próprio do plugin que comporta até o limite e é esvaziado quando a chamada retorna. Uma chamada que o enche entra em pânico, o que é uma falha. O que um plugin guarda entre chamadas fica no host, como os [dados e a configuração](data-and-config.md) dele, e nos handles de registro que ele define em `on_load`. Um plugin com a capacidade `live` também tem uma [instância live](live-instance.md), cuja memória não é esvaziada.
- **WebAssembly.** O limite vale para a memória linear de cada instância, que dura entre chamadas e nunca diminui. As chamadas do plugin compartilham uma instância, e um plugin de terreno tem até 16 a mais para as etapas de geração do mundo. O módulo não consegue aumentar a memória além do limite: um plugin em Calx entra em pânico, o que é uma falha.

Um plugin nativo escrito em outra linguagem, como C ou Rust, não tem nenhum desses limites. As chamadas dele rodam na memória do próprio servidor: nenhum combustível é contado, não há limite de memória, e o que uma chamada aloca não é liberado quando ela retorna ou falha. Uma chamada que estoura o orçamento ainda para na próxima função do host que chamar, mas deixa como estava tudo o que tinha aberto ou bloqueado. Se não chamar nenhuma, roda até o fim, então um laço infinito segura o servidor até o `crash-hang-seconds` reiniciá-lo. Instale um plugin assim só se você confia no autor, ou compile-o para WebAssembly, onde os limites valem em qualquer linguagem.

## Falhas {#faults}

Uma chamada falha quando:

- entra em pânico, ou uma chamada WebAssembly gera um trap,
- fica sem combustível ou estoura o orçamento,
- o `on_call` dela retorna um status negativo, exceto o de um serviço ou o de um handler de um evento de outro plugin, cujo status volta para quem chamou.

Todas, menos um status negativo, gravam `crash-reports/plugin-<time>-<id>.txt`, no formato dos crash reports do vanilla.

Uma falha custa ao plugin só aquela chamada, e a próxima roda normalmente. Depois de um pânico, um trap ou uma chamada interrompida por estourar o orçamento, um plugin WebAssembly recebe uma instância nova para a próxima:

- O que o host guarda permanece: os registros, as tarefas, os handlers, os comandos, as reivindicações, os serviços e os handles do plugin, e tudo o que ele estiver esperando, como um arquivo.
- O que o módulo guardava na própria memória entre chamadas se perde. Um plugin em Calx só guarda algo ali se usar `Global` de `std.memory`, que então fica vazio. Em um plugin em C ou Rust, todas as variáveis estáticas voltam ao valor inicial, e o `on_load` não roda de novo para defini-las. Guarde em um [registro](data-and-config.md) o que precisa durar, e faça o código que precisa de um valor em cache lê-lo de novo quando ele não estiver lá. O `on_unload` também roda na instância nova, então, se ele salva variáveis estáticas, precisa verificar antes se elas foram carregadas. Senão, ele sobrescreve o registro com os valores iniciais.

Um plugin que pede [`hold_tick`](#plugins-that-may-be-slow) é iniciado de novo desde o começo. Um plugin convertido de Java tem tudo o que sabe nessa memória, então, em uma instância nova, não faria nada nem registraria nenhuma falha. Ele não é chamado durante o resto do tick. Depois é [recarregado](reloading.md) a partir do código em execução, com `on_load`, mas sem `on_unload`, então o que não tinha salvado se perde. A falha conta para o limite como qualquer outra, e um plugin que não pode ser iniciado de novo é desativado. Isso não acontece enquanto o servidor grava as entradas dele, nem com um plugin que tem `reloadable = false`, que gera terreno ou que adiciona arquivos ao pacote de dados dele. As próximas chamadas desses plugins falham até você reiniciar o servidor ou o limite de falhas desativá-los.

Um plugin que [armazena mundos](../../../../../docs/plugins/STORAGE.md) faz isso em uma instância separada da que atende às outras chamadas dele. Uma falha em uma chamada de armazenamento fecha essa instância, seja nativa ou WebAssembly, e o servidor abre uma nova.

Uma [instância live](live-instance.md#faults) que é interrompida perde a memória e recomeça.

Quando um tradutor de protocolo falha em um quadro, a linha no log e o relatório também dizem no que ele trabalhava: o pacote, o jogador e o tamanho do corpo do pacote, por exemplo `in play/minecraft:container_set_content to Steve, 214312 bytes`. Um pacote de um cliente mais antigo é indicado pelo número que tem no protocolo desse cliente.

Depois de `plugin-fault-limit` falhas (5 por padrão) em `plugin-fault-window-seconds` (60 por padrão), o plugin é desativado: ele não é mais chamado, o heap dele é liberado, e o terminal, o log e os operadores no chat são avisados. Ele continua desativado até o servidor reiniciar, já que `/plugin reload` só aceita um plugin em execução. Um plugin com geração do mundo em andamento é desativado quando ela termina. Se o provedor de permissões for desativado, só os operadores de nível 4 mantêm as permissões disponíveis dos plugins até que o servidor seja reiniciado ou outro plugin assuma a função. Com `plugin-permission-fallback=true`, vale o padrão de cada permissão. Os jogadores podem receber permissões que antes lhes eram negadas. A mesma regra vale se `permissions` em `plugins/overrides.toml` indicar um ID de plugin válido e nenhum plugin assumir o controle das permissões. Se isso ocorrer na inicialização, o Calcite registra um aviso no log. Reinicie o servidor depois de corrigir o identificador. O Calcite verifica essa configuração ao iniciar e quando o plugin recarregado assume, mantém ou deixa essa função.

Um tradutor de protocolos que dá a cada conexão um heap próprio (`TRANSLATE_FLAG_CONNECTION_HEAP`) pode entrar em pânico ou retornar um erro em uma chamada para um cliente. Esse cliente é desconectado, e a falha não conta para o limite, então os outros jogadores em uma versão mais antiga continuam conectados. Em cada janela, só as 5 primeiras falhas desse tipo geram uma linha no log e um relatório de falha. Depois, uma única linha diz quantas outras houve. Uma chamada que passa do seu orçamento conta, porque atrasa o servidor para todos.

Use `plugin-fault-limit=0` para nunca desativar um plugin por causa das falhas dele, por exemplo um tradutor do qual dependem todos os jogadores em uma versão mais antiga. Para um único plugin, defina `fault-limit` (de 0 a 1000) em `[plugins.<id>]` no arquivo `plugins/capabilities.toml`. Para esse plugin, ele substitui o limite do servidor.

Com um limite de 0, uma chamada que falha ainda é interrompida, e o cliente cujo quadro fez o tradutor falhar ainda é desconectado. Em cada janela, só as 5 primeiras falhas geram uma linha no log e um relatório de falha. Depois, uma única linha diz quantas outras houve.

## Quarentena {#quarantine}

O isolamento não consegue conter tudo o que um plugin nativo de confiança faz: uma falha no código `unsafe` dele, como uma falha de segmentação, encerra o servidor. Cada chamada roda sob o contexto `plugin:<id>:<handler>`, então o crash report cita o plugin, e o servidor o põe em [quarentena](../hosting.md#the-crash-report-and-the-quarantine). Ele não carrega na próxima inicialização até que um operador tire a entrada dele com `quarantine release`, pelo número que `quarantine list` dá a ela.
