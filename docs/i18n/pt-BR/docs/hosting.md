---
title: Reinícios, crashes e hospedagem
description: Reinícios sem queda, recuperação de crashes, o diário de resgate e hospedagem.
---

# Hospedando o Calcite

O Calcite é código aberto sob a [Licença MIT](../../../../LICENSE). Qualquer pessoa pode rodar ou oferecer o Calcite, inclusive empresas de hospedagem e painéis de controle, sem licença separada nem cadastro. Mantenha o `LICENSE` e o `NOTICE` junto com as cópias que você distribuir, como a Licença MIT exige.

Para o diretório de plugins e o site de publicação, consulte o [guia de operações da Store](../../../store-operations.md) (em inglês).

## Reinícios sem queda {#hot-restarts}

Um reinício sem queda troca o servidor em execução por um novo processo, com uma build nova ou a mesma, e os jogadores continuam conectados. Eles não veem tela de carregamento e não recebem os chunks de novo, a não ser que os minérios falsos (`hide-ores-decoys`) estejam ativados. O mundo para por um instante, mais ou menos o tempo de um pico de lag, e depois o jogo continua.

Formas de iniciar um:

- `restart` no console, ou `/restart` para quem é operador de nível 4;
- `restart into <path>` no console, que inicia o programa nesse caminho no lugar do `restart-binary`. O RCON só pode usar esse comando com `restart-into-from-rcon=true`, e os jogadores não podem;
- `restart transfer`, que manda os jogadores para o novo processo por transferência, como acontece quando não dá para levá-los junto (veja abaixo);
- SIGUSR2, como em `kill -USR2 <pid>` ou `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT e SIGHUP continuam parando o servidor.

Reinícios sem queda precisam de Linux ou macOS e são testados no Linux. No Windows e quando o servidor está gravando as entradas (`record-inputs`), o `restart` para o servidor e depois o inicia de novo ([Reinícios que param o servidor antes](#restarts-that-stop-first)). Quem está conectado por um plugin que traduz a versão de protocolo também continua conectado se o plugin conseguir assumir a conexão de novo. Se não, é avisado para entrar de novo.

### O que acontece {#what-happens}

1. Em um reinício sem queda direto, o servidor antigo inicia logo o novo programa como filho dele com `--prewarm`, enquanto continua rodando ticks. O filho herda o socket de escuta, o socket de cada jogador no mundo, o canal do retentor e um canal de controle privado. Antes de iniciá-lo, o servidor antigo tira uma cópia do estado dos arquivos que o filho lê e que o servidor em execução pode gravar (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` e `usercache.json`). O filho abre a pasta do mundo sem pegar o bloqueio dela, deixa o `server.properties` intacto e segura suas linhas de log. Ele inicializa até o que não muda enquanto o servidor antigo roda (datapacks, registros, geradores de mundo, dados de blocos e mobs, codecs de itens e tabelas de loot), avisa pelo canal de controle que está aquecido e espera. Enquanto isso, o servidor antigo salva os chunks alterados desde o último salvamento deles, por até 15 segundos, para que haja menos a salvar quando ele congelar. Um `stop` enquanto ele aquece cancela o aquecimento e para o filho, e outro `restart` espera.
2. Assim que o filho avisa que está aquecido e esse salvamento termina, o servidor antigo congela. Com `restart-messages` ligado, os jogadores recebem um aviso na hotbar: "Restarting… back in a moment". Por padrão, eles não recebem nenhum aviso de um reinício sem queda. O servidor para de rodar ticks e para de ler o que os jogadores enviam, que fica esperando, sem ser lido, nos buffers do sistema. O que ele já tinha lido e ainda não tinha processado é processado primeiro, como o próximo tick faria, e os blocos alterados desde o último tick são enviados. Ele também para de aceitar conexões, então as novas ficam esperando no backlog do sistema pelo processo que seguir em frente. A tela aberta de cada jogador é fechada, e o que estava no cursor ou na grade de craft volta para o inventário. As conexões que ainda estão fazendo login ou configuração recebem o aviso para entrar de novo daqui a pouco.
3. O mundo é salvo como o `stop` o salva, mas sem descarregar nada: jogadores, chunks, entidades, pontos de interesse, os dados do mundo e o `level.dat`. O servidor espera até que tudo esteja no disco (por até 30 segundos) e, enquanto isso, envia a hora aos clientes a cada 10 segundos, para que um salvamento demorado não faça a conexão deles dar timeout. Depois envia a hora mais uma vez. A partir daí, o servidor antigo não escreve nem lê os arquivos do mundo, inclusive para a geração de mundo, até que o reinício falhe e ele continue rodando, quando os lê de novo do zero. O diário de resgate dele é removido antes, como acontece numa parada limpa, e o novo processo começa o seu próprio; um servidor antigo que continua rodando começa o diário de novo. Em seguida, o servidor antigo solta o bloqueio do mundo.
4. Antes de entregar qualquer coisa ao filho aquecido, o servidor antigo verifica se todos os jogadores agora no mundo já tinham sido passados a ele quando o aquecimento começou, e se nenhum dos arquivos verificados mudou desde então. Se algum jogador saiu durante o aquecimento, o servidor antigo primeiro informa o socket dele para que o filho o feche. Por esse canal de controle, ele envia então o estado da conexão de cada jogador: o estado da criptografia nas duas direções, no meio do fluxo, o limite de compressão, os pacotes que chegaram e não foram lidos, os bytes já enviados para a conexão do jogador que o sistema ainda não tinha aceitado (o filho os envia primeiro), o keep-alive, o ID de entidade do jogador, os chunks que o cliente dele tem, as confirmações de teletransporte e de alteração de bloco ainda pendentes, o bloco que ele está quebrando, os IDs de container, a sessão de chat e a cadeia de assinaturas, as assinaturas de chat que o cliente dele guarda e os tempos de recarga de itens.
5. Ao receber a entrega, o filho fecha os sockets dos jogadores que saíram, despeja as linhas de log que segurou, grava o `server.properties`, pega o bloqueio do mundo e lê o `level.dat` de novo como o congelamento o deixou. Se os datapacks ativados ou desativados, as feature flags ativadas ou as configurações do gerador do mundo tiverem mudado desde o início do aquecimento, ele diz o motivo e para, deixando o servidor antigo continuar rodando. Só então ele lê os dados salvos (gamerules, placares, invasões e o resto) e os jogadores, para que nada salvo durante o congelamento seja lido desatualizado. Ele prepara os chunks e as conquistas de cada jogador e avisa que está pronto. Se não puder assumir, por exemplo porque as configurações do servidor de gerenciamento estão erradas ou porque precisaria atualizar os arquivos do mundo, ele diz o motivo em vez de assumir, antes de gravar nos arquivos do mundo. Até receber a ordem de assumir, só o servidor antigo lê ou escreve no socket de um jogador.
6. O servidor antigo para o RCON, o listener de query e o servidor de gerenciamento, para que o filho possa escutar nas portas deles, e manda o filho assumir. O filho assume os sockets e coloca cada jogador no jogo do jeito que o cliente dele já está, sem reenviar nada que ele já tenha. O cliente recebe cópias novas das entidades ao redor, das boss bars, da árvore de comandos e do inventário, e de tudo o que mudou desde que ele entrou (veja abaixo). O que cada jogador enviou é lido quando os chunks ao redor dele estão carregados, para que nada do que ele faz caia em um chunk que o servidor ainda não tem. Com `restart-messages` ligado, os jogadores veem "Back! (restart took 312 ms)".
7. O filho avisa que está rodando depois de rodar por 3 segundos. Até lá, o servidor antigo espera, sem rodar ticks, e continua lendo o console, repassando o que for digitado para o filho executar, inclusive comandos digitados durante o salvamento. O filho passa a ler o console por conta própria quando o servidor antigo sai, então os dois nunca o leem ao mesmo tempo. Um reinício pedido nesses segundos espera até o servidor antigo sair. Um stop para o filho, e o servidor antigo solta o controle.

Quando o processo pré-aquecido não pode ser usado:

- Se o filho em aquecimento não avisar que está aquecido em até `restart-timeout` segundos, o servidor antigo o cancela e o mata, registra o motivo em uma linha que começa com `**** RESTART FAILED` e continua rodando com seus jogadores sem nunca ter congelado. Com `restart-messages` ligado, os jogadores veem "Restart failed, the server runs on".
- Se o filho em aquecimento sair antes ou responder algo diferente de aquecido (por exemplo, uma build antiga sem `--prewarm`), ou se um jogador entrar durante o aquecimento (mesmo em um número de socket usado antes por um jogador que saiu), o servidor antigo o cancela e o mata, e executa o reinício sem pré-aquecimento: congela, salva e inicia o novo programa do zero depois do congelamento.
- Se o novo programa nem puder ser iniciado para o aquecimento, o servidor antigo registra um aviso com o motivo dado pelo sistema e executa o reinício sem pré-aquecimento, que tenta iniciá-lo de novo depois do congelamento.
- Se um jogador entrar durante o congelamento, ou se algum dos arquivos verificados (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` ou `usercache.json`) mudar durante o aquecimento ou o congelamento, o servidor antigo cancela e mata o filho aquecido, inicia o novo programa de novo e entrega a ele o servidor já congelado.

Se, depois do congelamento, o filho disser que não pode assumir, não avisar que está pronto a tempo, sair antes ou não puder ser iniciado (ou se o salvamento não terminar em 30 segundos), o servidor antigo o mata, retoma o bloqueio do mundo e continua rodando com todos os jogadores ainda conectados. O console diz o motivo em uma linha que começa com `**** RESTART FAILED`, e com `restart-messages` ligado os jogadores veem "Restart failed, the server runs on". "A tempo" significa dentro de `restart-timeout` segundos depois que a entrega é enviada após o salvamento terminar, e nunca mais de 27 segundos depois da última vez que os clientes receberam a hora, para que eles não deem timeout.

Um programa enviado sem permissão de execução a recebe de volta antes que o reinício o inicie. Se mesmo assim o sistema não iniciar o novo programa, a linha `**** RESTART FAILED` diz o nome do erro do sistema e o que fazer:

| Erro | Causa comum |
|---|---|
| `EACCES` | O arquivo não tem uma permissão de execução que o servidor consiga dar, o usuário do servidor não consegue abrir alguma pasta do caminho, ou a unidade está montada com `noexec` |
| `ENOEXEC` | Não é um programa que este sistema execute: uma build para outro sistema ou CPU, um script sem a linha `#!`, ou um envio que não terminou |
| `ENOENT` | O arquivo está lá, mas falta algo de que ele precisa para rodar: o interpretador da linha `#!` de um script, ou o carregador ou a biblioteca C de que uma build para outro sistema precisa |
| `EPERM` | Uma política de segurança como SELinux, AppArmor ou o perfil seccomp de um contêiner, ou os atributos do arquivo, impedem executá-lo |
| `ETXTBSY` | O arquivo ainda está aberto para escrita, como durante um envio |

Se o filho terminar, ou não avisar que está rodando em até 60 segundos depois de receber a ordem de assumir, o servidor antigo retoma o servidor: mata o filho, retoma o bloqueio do mundo, volta a escutar e inicia o RCON e o listener de query de novo. O servidor de gerenciamento fica desligado até o próximo reinício. As conexões dos jogadores já tinham passado para o filho, e o servidor antigo não consegue continuar a partir daí, então elas são fechadas e os jogadores podem entrar de novo na hora. Com o supervisor segurando as conexões ([Jogadores durante um crash](#players-through-a-crash)), elas não são fechadas: ele segura os jogadores como num crash, e o servidor antigo os configura de novo e faz o login deles. Só são fechadas as dos jogadores cuja versão de protocolo um plugin traduz. O console diz o motivo em uma linha que começa com `**** RESTART FAILED after the new process took over`.

Depois que o servidor antigo solta o controle, ele sai ou, se for o processo pelo qual o que iniciou o Calcite está esperando, vira um retentor (veja abaixo). O novo processo continua escrevendo no mesmo `logs/latest.log`. Uma build nova que dá crash depois de avisar que está rodando é um crash como qualquer outro: veja [Jogadores durante um crash](#players-through-a-crash).

### Quanto tempo leva {#how-long-it-takes}

O novo processo começa enquanto o servidor antigo ainda está rodando, e o antigo só congela depois que o novo avisa que está aquecido ([D2268](../../../decisions.md)). Assim, os jogadores esperam pelo salvamento e pela entrega, não pela inicialização de um servidor.

Medido com `src/rig/hot_restart.calx` na build de release, no Linux em Docker sob WSL 2 com 16 threads e a máquina ociosa: 2 jogadores online, criptografados e comprimidos, em um mundo superplano novo com distância de renderização 4. "Congelamento até a entrega" vai de quando o servidor antigo parou de rodar ticks até quando o novo processo estava com os jogadores, como o servidor registra no log, na mediana de 6 execuções.

| Jogadores | Modo | Congelamento até a entrega |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 pelo retentor | 140 ms |
| 2 | um jogador sem ler | 147 ms |
| 2 | depois de `view-distance`, `simulation-distance` e `difficulty` mudarem, aplicados no jogo | 143 ms |
| 2 | depois de mudarem configurações que os jogadores já conectados mantêm como estavam | 146 ms |
| 2 | depois de um datapack mudar os registros, os dois jogadores configurados de novo | 140 ms |
| 2 | para outra build | 143 ms |

Antes da D2268 o novo processo só começava depois do congelamento, e os mesmos sete casos levavam de 386 a 871 ms. Um salvamento lento ainda faz o congelamento durar o tempo que precisar: com o salvamento forçado a demorar 25 s, medido antes da D2268, o congelamento foi de 25,3 s, e os clientes recebiam a hora a cada 10 segundos nesse intervalo. Um cliente desiste de um servidor do qual fica 30 segundos sem ouvir nada, então a espera pelo novo processo conta a partir da última vez que os clientes receberam a hora, depois do salvamento.

Enquanto o novo processo carrega o mundo, o antigo ainda segura o seu, então, durante esses segundos, a máquina precisa de memória para dois servidores. Em um contêiner com limite de memória, deixe espaço para os dois, ou o OOM killer do kernel pode encerrar um deles. Se ele encerrar o novo processo, o antigo continua rodando com seus jogadores. Se encerrar o antigo primeiro, os jogadores dele são desconectados.

### Configurações dos reinícios sem queda {#hot-restart-settings}

No calcite.properties:

| Configuração | Padrão | O que faz |
| --- | --- | --- |
| `hot-restart` | `true` | `false` faz o `restart` enviar os jogadores ao novo processo por transferência |
| `restart-binary` | vazio | O programa que um reinício inicia. É lido de novo a cada reinício. Vazio significa o programa com que o servidor foi iniciado, no mesmo caminho |
| `restart-into-from-rcon` | `false` | Permite que o RCON use `restart into <path>`, `update` e `upgrade`. É lido quando o servidor inicia |
| `restart-messages` | `false` | Avisa os jogadores na hotbar que o servidor está reiniciando, que ele voltou e quanto tempo levou, e que um reinício falhou, com os textos abaixo |
| `restart-message-start` | `Restarting… back in a moment` | Mostrado quando o servidor congela. Vazio não mostra nada |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Mostrado quando o novo processo está com os jogadores. `{ms}` é quanto tempo o reinício levou. Vazio não mostra nada |
| `restart-message-failed` | `Restart failed, the server runs on` | Mostrado quando um reinício falha e o servidor continua rodando. Vazio não mostra nada |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Mostrado quando o programa para o qual reiniciar não existe. Vazio não mostra nada |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | O motivo da desconexão de um jogador quando um reinício não consegue mantê-lo conectado e ele precisa entrar de novo. É sempre mostrado; vazio usa o padrão |
| `restart-timeout` | 15 | Segundos que o servidor espera o novo processo ficar pronto antes de pegar os jogadores de volta, de 1 a 25 |

A resposta do próprio comando `restart`, "Restarting the server", é feedback de comando, assim como o "Stopping the server" do `stop`. O jogador que o executou a vê onde a gamerule `send_command_feedback` permite, e os outros operadores veem "[Name: Restarting the server]", como o vanilla mostra o comando de qualquer operador, ou o do console quando `broadcast-console-to-ops` está ligado.

### Atualizando {#upgrading}

Coloque a build nova no caminho de onde o servidor foi iniciado (ou onde o `restart-binary` indicar) e depois use `restart`. O Linux não deixa você sobrescrever um programa em execução ("Text file busy"), então copie a build nova ao lado e renomeie por cima: `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Se o arquivo novo não tiver permissão de execução, como depois de um upload por SFTP ou pelo gerenciador de arquivos de um painel, o reinício a dá ao dono. O processo em execução mantém o arquivo antigo aberto, e o reinício inicia o novo. Um reinício inicia o próprio caminho, não o arquivo para o qual um link apontava quando o servidor iniciou, então mover um link para a build nova também funciona. Para testar uma build sem substituir nada, use `restart into /path/to/calcite`. Se ela falhar ao iniciar, o servidor antigo continua rodando.

Uma build que precisaria atualizar os arquivos do mundo no disco não pode assumir enquanto o servidor antigo os mantém abertos, então o servidor antigo continua rodando e avisa: pare o servidor e inicie a build nova.

### O que mudou desde que os jogadores entraram {#what-changed-since-the-players-joined}

Uma configuração alterada antes do reinício, ou uma build nova, pode fazer o novo processo dizer aos clientes algo diferente do que eles receberam ao entrar. Ele diz o que mudou em uma linha que começa com `Changed since the clients joined` e aplica cada mudança de uma de três maneiras. Nenhuma delas desconecta ninguém.

**No jogo.** O novo processo envia os pacotes que o vanilla envia quando a mesma coisa muda em um servidor em execução:

| O que mudou | O que os jogadores recebem |
| --- | --- |
| `view-distance`, `force-view-distance` | O novo raio, depois os chunks que uma visão mais ampla precisa; uma mais estreita descarta os que ficam além dela |
| `simulation-distance` | A nova distância de simulação |
| `difficulty` | A nova dificuldade |
| `op-permission-level`, operadores | O nível de permissão deles e a árvore de comandos |
| As gamerules `reduced_debug_info`, `immediate_respawn` e `limited_crafting` | O evento de entidade e os eventos de jogo delas |
| `motd`, `server-icon.png` | Os dados do servidor |
| `bug-report-link` | Os links do servidor |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | O resource pack antigo é retirado e o novo é oferecido. Recusar um resource pack obrigatório desconecta o jogador, como no login |
| O pacote feito das pastas `assets/` dos plugins, `plugin-resource-pack-assets` | Se o conteúdo mudou, o pacote antigo é retirado e o novo é oferecido. Caso contrário, os jogadores ficam com o que já têm |
| `max-world-size`, a borda do mundo | A borda do mundo |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Os chunks deles de novo, os mais próximos primeiro, tantos dados quanto ao entrar. Com `hide-ores-decoys` ativado, isso acontece em todo reinício sem queda, porque cada processo coloca os próprios minérios falsos |
| Tags, receitas e conquistas, de datapacks ou de uma build nova | As tags, as receitas, o livro de receitas e as conquistas |
| Os canais que os plugins registram | A lista nova |
| Qualquer outra coisa no jogo | A lista de jogadores, o horário, o clima, o spawn, a taxa de ticks, a vida, a experiência, os efeitos, os atributos, as boss bars, os comandos e o inventário são enviados de novo |

Estas não avisam nada aos clientes e valem a partir do início do novo processo: `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`; os listeners, `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*`, `status-heartbeat-interval`; e todas as configurações do calcite.properties que as outras tabelas desta seção não citam. `crash-guard` e `crash-keep-players` só são lidas quando o processo que você iniciou começa, então um reinício não as muda.

**Mantido para os jogadores já conectados.** Cada conexão mantém o que recebeu ao fazer login, e o novo valor vale para os logins seguintes:

| O que mudou | Para os jogadores já conectados |
| --- | --- |
| `network-compression-threshold` | Cada um mantém o limite que recebeu |
| `enforce-secure-profile` | Cada um mantém o que o login dele disse, e o chat dele é verificado por isso |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Nada: eles já passaram do login |
| `max-players` | Ninguém conectado é mandado embora |
| `white-list`, `enforce-whitelist` | Ninguém conectado é mandado embora |
| `gamemode`, `force-gamemode` | Nada: valem conforme os jogadores entram |
| `enable-code-of-conduct` e seus textos | Nada: valem conforme os jogadores entram |
| `server-ip`, `server-port` | Eles ficam; as novas conexões vão para o novo endereço e porta |
| O par de chaves do servidor, gerado a cada inicialização | Cada um mantém a criptografia que configurou |
| A marca (brand), que dá nome à build | Aparece na tela de debug dos jogadores que entram depois, ou que são configurados de novo |

**Configurados de novo.** O que só a configuração e um novo login conseguem informar a um cliente. Cada jogador é chamado de volta à configuração, passa por ela de novo na mesma conexão, com o que o novo processo informa aos clientes, e depois faz login de novo: uma tela de carregamento rápida, sem desconexão, e ninguém recebe aviso de que alguém saiu ou entrou. Eles voltam no mesmo lugar, com o mesmo inventário e no mesmo veículo, a partir do que o servidor antigo salvou ao congelar. A tela aberta deles foi fechada, como em qualquer reinício sem queda.

| O que mudou |
| --- |
| `hardcore` |
| As dimensões, como um datapack que adiciona ou remove uma |
| Os registros, como um datapack que muda uma variante de pintura, um bioma ou um tipo de dimensão, ou uma build nova com outros registros |
| As feature flags ativadas, como um feature pack |
| Os blocos, itens, entidades e o mais que os plugins registram, como ao adicionar, remover ou atualizar um plugin |
| Um registro de um datapack que um plugin envia aos clientes com o mod dele |
| `level-name`, outro mundo |
| Algo que a build antiga informou aos clientes e que esta build não conhece |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` e `initial-disabled-packs` só são usados quando um mundo é criado, então não mudam nada em um mundo que já existe. `use-native-transport` e `enable-jmx-monitoring` não fazem nada no Calcite.

Os jogadores só são mandados embora quando o novo processo não consegue manter as conexões deles de jeito nenhum: os clientes usam um protocolo que ele não entende (uma versão nova do jogo), ele não consegue ler o formato da entrega, isso foi pedido com `restart transfer`, um mundo guardado por um plugin de armazenamento ainda tem uma recuperação pendente, algo do que foi salvo pode não estar no disco, o mundo é salvo sem o diário de resgate, o servidor roda no Windows ou está gravando as entradas (`record-inputs`). O console diz qual é o caso nas linhas do reinício, e os jogadores são enviados de volta por transferência, ou avisados para entrar de novo onde `accepts-transfers` está desligado (veja abaixo). Uma build mais antiga muitas vezes não consegue ler o que uma mais nova entrega, então reiniciar de volta para uma delas geralmente manda os jogadores embora.

### Reinícios que param o servidor antes {#restarts-that-stop-first}

Às vezes nenhum processo novo consegue assumir o lugar de um servidor que ainda está rodando. Nesse caso, o `restart` para o servidor como o `stop` faz e o inicia de novo depois que ele soltou o mundo. Uma atualização faz o mesmo. É assim:

- no Windows;
- enquanto o servidor grava as entradas (`record-inputs`);
- quando um plugin de armazenamento guarda o mundo do próprio servidor;
- enquanto a recuperação de um mundo criado por um plugin ainda está pendente;
- com `sync-chunk-writes=false`, depois que o disco não conseguiu gravar um arquivo de região;
- enquanto o mundo é salvo sem o diário de resgate, porque ele não pôde ser escrito.

Os jogadores são mandados de volta por transferência ou avisados para entrar de novo, como em [Reiniciando por transferência](#restarting-by-transfer).

O processo que você inicia fica até o último servidor parar, então um contêiner, um serviço, um painel de hospedagem ou um terminal nunca o vê terminar nem inicia um segundo servidor. Se nesse meio-tempo alguém mandar o servidor parar, com `stop`, Ctrl+C ou um sinal, ele fica parado. No Linux e no macOS é o supervisor que inicia o servidor de novo, e com `crash-guard=false` o programa novo toma o lugar do antigo com o mesmo ID de processo.

No Windows, o processo que você inicia roda o servidor em outro `calcite.exe` e espera por ele, então o Gerenciador de Tarefas mostra dois. O primeiro usa cerca de 5 MB, deixa o console para o servidor e termina com o status do servidor, e o `--pidFile` recebe o ID de processo dele. Se você encerrar qualquer um dos dois no Gerenciador de Tarefas, o servidor termina sem salvar. Com `crash-guard=false` há um só processo. Aí o `restart` para o servidor sem iniciá-lo de novo, e uma atualização inicia o novo servidor como um processo separado.

### O retentor {#the-holder}

Com `crash-guard` ligado, que é o padrão no Linux e no macOS, o supervisor (veja [Iniciando de novo depois de um crash](#starting-again-after-a-crash)) é o retentor desde o começo: ele repassa os sinais, recolhe processos encerrados e termina com o último servidor, então nada do que vem a seguir é necessário.

Com `crash-guard=false`, o servidor antigo do primeiro reinício sem queda não pode simplesmente sair se algo estiver esperando pelo processo dele: o PID 1 em um contêiner, um serviço do systemd ou um shell que o executa em um terminal. Então ele se substitui por um processo pequeno com o mesmo PID, que:

- repassa SIGTERM, SIGINT, SIGHUP e SIGUSR2 ao servidor atual, para que `docker stop`, `systemctl stop` e Ctrl+C o parem como antes, e SIGUSR2 o reinicie;
- repassa também um sinal de parada que chega enquanto um reinício faz a entrega: o sinal que o servidor antigo recebeu primeiro vai para o novo junto com a entrega, e o que chega enquanto o retentor assume o lugar espera por ele;
- recolhe processos que terminam, como o PID 1 precisa fazer;
- sai quando o último servidor sai, com o status com que esse servidor saiu.

Ele usa cerca de 6 MB, não abre log e não escreve nada. Os reinícios seguintes o reaproveitam, então só existe um. Se o retentor for morto, o servidor percebe que o canal dele fechou e para de forma limpa.

### Docker {#docker}

Não é preciso nada extra em um contêiner onde o Calcite é o PID 1, com `restart: unless-stopped`:

- o retentor mantém o PID 1 vivo entre os reinícios, e o `docker stop` chega ao servidor por meio dele;
- um reinício não escreve nada que uma inicialização normal não escreva, nem nada fora da pasta do servidor, então um sistema de arquivos raiz somente leitura funciona;
- com a build em um volume, por exemplo `restart-binary=/data/calcite`, copie a build nova para lá e use `docker kill --signal USR2 calcite`;
- dê tempo ao `docker stop` para salvar, como antes: `--stop-timeout 60`.

### Segurança {#security}

O canal de controle é um par de sockets, não um arquivo nem um socket nomeado, então nenhum outro processo consegue se conectar a ele. A entrega, inclusive as chaves de conexão, nunca toca o disco, e nenhuma chave, estado de cifra ou chave de chat é registrada em log. Os sockets dos clientes ficam abertos apenas no servidor antigo e no novo processo. O retentor guarda só o próprio canal. O `restart into` executa o programa nesse caminho como o usuário do servidor, e é por isso que só o console pode usá-lo, e o RCON apenas com `restart-into-from-rcon=true`. Os caminhos são convertidos em absolutos a partir da pasta do servidor antes de serem verificados, então o arquivo verificado é o mesmo que é iniciado.

### O que um reinício sem queda não preserva {#what-a-hot-restart-doesnt-carry-over}

- Os containers de itens abertos são fechados, como em qualquer desconexão. O conteúdo deles é salvo.
- O que o vanilla não salva é resetado como seria ao parar e iniciar o servidor: um item em uso, como um arco sendo puxado ou comida sendo comida, e o `/tick freeze`. Os clientes recebem a taxa de ticks do novo processo e a informação de que ele não está congelado.
- As entidades que não são jogadores recebem IDs novos, já que o mundo é carregado do zero, então são enviadas de novo aos clientes. Elas podem dar um pulo de volta para a posição exata.
- As conexões que ainda estão fazendo login ou sendo configuradas são avisadas para entrar de novo.
- Quem está conectado por um plugin que traduz a versão de protocolo vê o mundo carregar de novo por um instante. O que o plugin sabia da conexão está no processo antigo, então o novo passa o cliente outra vez pela configuração e coloca o jogador onde estava. O jogador faz login de novo, então uma mudança em `unsigned-chat-for-older-versions` vale para ele na hora.
- Isso exige um plugin que consiga começar no meio de uma conexão. Com um que não consegue, os jogadores são avisados para entrar de novo. Eles saem quando o servidor congela, salvos como em qualquer desconexão, e se o reinício falhar depois disso, ainda precisam entrar de novo.

## Reiniciando por transferência {#restarting-by-transfer}

Quando um reinício não consegue entregar as conexões dos jogadores ao novo processo, o Calcite manda cada jogador de volta ao servidor com o pacote de transferência do vanilla, em vez de desconectá-lo. Isso acontece quando a build nova de um reinício sem queda não consegue ler o estado da antiga nem usar o protocolo dos clientes, com `restart transfer`, no Windows e enquanto grava as entradas. Todo o resto que mudou é aplicado aos jogadores que seguem junto (acima). Um novo processo que falha ou não consegue iniciar não leva a uma transferência: o servidor antigo retoma os jogadores dele e continua rodando. Em um reinício sem queda, o servidor antigo só passa os jogadores para o novo processo depois que ele rodou por 3 segundos; se ele falhar antes, o servidor antigo ainda está com eles. Os jogadores veem a tela "Connecting to the server" por um instante e voltam para onde estavam. Eles não veem "joined the game" nem "left the game", e ninguém mais vê também.

O que acontece:

1. A tela aberta de cada jogador é fechada como se ele a tivesse fechado, então o que estava no cursor ou na grade de craft volta para o inventário. Jogadores dormindo são acordados.
2. O mundo é salvo: pelo reinício sem queda antes de iniciar o novo processo, ou pelo próprio reinício quando não há novo processo.
3. Cada jogador no mundo, ou ainda em configuração, recebe um cookie `calcite:restart` e depois uma transferência para o host e a porta a que se conectou, ou para `restart-transfer-address`, se estiver definido. O servidor mantém cada conexão aberta até o cliente ler a transferência e fechá-la, por até 5 segundos, lendo e descartando o que o cliente enviar nesse meio-tempo. Uma conexão fechada com entrada não lida seria resetada, o que pode fazer a transferência se perder antes de o cliente lê-la.
4. Eles se conectam de novo e são autenticados como de costume. O login então pede o cookie. Com um cookie válido, o jogador entra em silêncio, na posição e com a direção do olhar que tinha, de volta em cima do que estava montando.

O que isso exige:

- `accepts-transfers=true` no server.properties. Com ele desligado, o servidor recusaria os jogadores que voltam por transferência, então cada jogador é avisado para entrar de novo, com o texto de `restart-rejoin-message`.
- Algo já precisa estar aceitando conexões nesse endereço quando a transferência sai. Um cliente vanilla se conecta uma vez, na hora, e mostra "Failed to connect to the server" se nada responder. O novo processo de um reinício sem queda já segura o socket de escuta nesse momento. Um reinício que [para o servidor antes](#restarts-that-stop-first) só transfere jogadores quando `restart-transfer-address` aponta para um servidor que responde. Caso contrário, eles recebem a mensagem acima.

Quem recebe a mensagem em vez de uma transferência:

- jogadores que ainda estão fazendo login, porque o protocolo de login não tem pacote de transferência;
- jogadores com uma versão anterior à 1.20.5, conectados por um plugin que a traduz, porque essas versões não têm pacote de transferência;
- jogadores conectados por um plugin que traduz a versão de protocolo deles e não consegue assumir a conexão de novo, quando um novo processo assume, porque eles saem quando o servidor congela, antes de qualquer transferência ser enviada;
- todos, quando `accepts-transfers` está desligado;
- todos, atrás de um proxy Velocity (`velocity-forwarding=true`), porque uma transferência os levaria por fora do proxy.

### restart-transfer-address {#restart-transfer-address}

`restart-transfer-address` no calcite.properties é para onde os jogadores são enviados em vez do endereço a que se conectaram, como `host` ou `host:port`. A porta padrão é 25565, e um endereço IPv6 vai entre colchetes: `[2001:db8::1]:25565`. Defina-o quando os jogadores devem ir para outro servidor enquanto este reinicia, como um lobby, ou quando o endereço que os jogadores digitam não for um para o qual o servidor consiga mandá-los de volta. Antes de enviar alguém para lá, um reinício que [para o servidor antes](#restarts-that-stop-first) para de escutar e depois verifica se o endereço aceita uma conexão, então um endereço que aponta de volta para este servidor falha na verificação em vez de responder por um servidor que está parando. O servidor inicia de novo aqui, tenham os jogadores ido para lá ou não. Para mudar um servidor de lugar de vez, use `stop`.

O servidor nesse endereço precisa do mesmo `calcite-restart.secret` para deixar os jogadores entrarem em silêncio. Sem ele, eles entram como qualquer pessoa. Mantenha os relógios das duas máquinas a poucos segundos um do outro.

### O cookie e o segredo {#the-cookie-and-the-secret}

O cookie guarda um token com:

- o UUID do jogador;
- quando foi criado e quando expira (60 segundos depois);
- um nonce aleatório;
- onde o jogador estava: dimensão, posição, direção do olhar e o UUID do que ele estava montando.

Ele é assinado com HMAC-SHA256 usando um segredo de 32 bytes em `calcite-restart.secret`, na pasta do servidor. Esse arquivo é criado na primeira vez que um reinício precisa dele, legível apenas pelo usuário do servidor (modo 0600), e mantido daí em diante. O Calcite não usa um arquivo de segredo que outros usuários possam ler. Ele avisa isso no log, e se você apagar o arquivo, o próximo reinício cria um novo. Nem o segredo nem um token são escritos no log. Com `record-inputs` ligado, a gravação de entradas guarda os tokens enviados, como já guarda a chave privada do servidor, então mantenha-a tão privada quanto o segredo.

Um login só pede o cookie quando o jogador veio por transferência e o servidor tem um segredo. Um cookie é recusado se:

- a assinatura dele não confere;
- ele expirou, ou diz que foi criado mais de 5 segundos no futuro;
- ele foi criado para outro jogador;
- ele já foi usado antes (cada token vale uma única vez, e um reinício sem queda mantém os já usados);
- ele nem é um token.

Quando um cookie é recusado, o log diz o motivo e o jogador entra como qualquer pessoa. O cookie nunca substitui a autenticação: no modo online, cada jogador ainda é verificado no servidor de sessões da Mojang, e o UUID do cookie precisa bater com o perfil autenticado. Ele só decide se a entrada é silenciosa e onde cai um jogador cujos dados salvos não têm uma posição. O inventário dele e tudo o mais vêm dos dados salvos.

## Plugins em upgrades e rollbacks {#plugins-across-upgrades-and-rollbacks}

Se uma atualização ou um rollback do binário for interrompido, não substitua manualmente o executável por uma versão mais antiga. Ela pode não entender o registro da troca e se recusar a iniciar. Deixe uma versão que entenda o registro terminar a recuperação antes de voltar à versão anterior. Não apague o registro: o executável e a biblioteca Wasmtime podem não corresponder.

`upgrade` copia `plugins/` e `plugins-data/` para `backups/pre-upgrade-<from>-<timestamp>-plugins/` depois do backup do mundo e antes de trocar o programa. Quando há plugins que rodam em WASM, a release já foi baixada nesse ponto, para verificá-los com a biblioteca Wasmtime dela. Cada arquivo é lido de novo e conferido com o seu SHA-256 depois de escrito, e o `plugin-set.txt` na pasta lista cada arquivo com seu SHA-256 e tamanho. A cópia é feita com o servidor rodando, como o backup do mundo. O banco de dados próprio de cada plugin, `plugins/<id>/plugin.sqlite`, e cada banco de dados SQLite que um plugin tem aberto na sua pasta de dados são copiados inteiros, com tudo o que o plugin tinha salvado até ali. Qualquer outro arquivo que um plugin esteja escrevendo naquele momento pode ficar pela metade. Se a cópia falhar, o upgrade para e nada em uso muda.

Nada devolve os backups de um upgrade por você. Para voltar, pare o servidor e devolva manualmente o backup do mundo e o dos plugins, juntos, como um só conjunto: a pasta do mundo de `backups/pre-upgrade-<from>-<timestamp>/`, e `plugins` e `plugins-data` de `backups/pre-upgrade-<from>-<timestamp>-plugins/` no lugar de `plugins/` e `plugins-data/` (mova antes os atuais para outro lugar). Devolver um sem o outro deixa os dados dos plugins sem combinar com o mundo. `upgrade` mostra as duas pastas ao salvá-las.

Cada instalação, atualização e remoção com `plugin` (veja [Instalar plugins](guide/installing-plugins.md)) e cada atualização de plugins com `update --plugins` deixa um ponto de restauração em `backups/`, no lugar do anterior. `plugin rollback confirm`, e `update rollback` se o Calcite não foi atualizado separadamente desde então, devolve `plugins/` e `plugins-data/` como um só conjunto no reinício, antes de qualquer plugin carregar. Primeiro confere o backup com o `plugin-set.txt` e recusa um danificado. No reinício copia o que está lá naquele momento para `backups/plugins-replaced-<time>/`, confere essa cópia e então troca as duas pastas. Se o processo antigo ainda segura um arquivo em alguma das pastas, espera até 20 segundos que ele o solte. Se uma inicialização parar com uma pasta movida para isso, o log diz onde ela está, e nenhum plugin carrega até ela voltar. Um rollback nunca sobrescreve uma pasta `plugins-replaced` anterior. O estado dos plugins do processo antigo não passa para o novo. Se algo falhar antes de as duas pastas estarem no lugar, devolve o que moveu, registra o motivo e o servidor inicia com os plugins que tinha. Se depois não conseguir remover o registro da reversão, nenhum plugin carrega nesse início, e o próximo início completo tenta de novo. Se não conseguir devolvê-los, registra onde está a cópia, nenhum plugin carrega nesse início nem depois de um reinício sem queda até um início completo, e o próximo início completo termina ou desfaz o rollback. A build que inicia depois do rollback precisa ter este rollback; uma mais antiga o deixa para o próximo início de uma build que o tenha.

Com um rollback de plugins marcado, o reinício é completo em todos os sistemas: os jogadores são desconectados e o servidor inicia de novo. Durante um reinício sem queda o processo antigo poderia retomar o servidor e continuar com as pastas trocadas, então um reinício sem queda que comece antes do completo deixa o rollback esperando e avisa. Uma mudança de plugins registra seu ponto de restauração antes de mudar qualquer arquivo de plugin, então se o servidor for encerrado no meio de uma mudança, `plugin rollback` ainda volta ao conjunto de antes. O backup do upgrade acima volta à mão.

Dados de plugins escritos depois do backup não são mesclados ao conjunto restaurado: ficam na pasta `plugins-replaced`. Para recuperar parte deles, pare o servidor, copie os arquivos de que precisa de `backups/plugins-replaced-<time>/plugins-data/<plugin>/` para `plugins-data/<plugin>/` e inicie o servidor. Copie só arquivos que a versão restaurada do plugin consiga ler, porque um plugin pode guardar seus dados de outro jeito de uma versão para outra.

## Depois de um crash {#after-a-crash}

### O que um crash custa a um jogador {#what-a-crash-costs-a-player}

Com as configurações como vêm de fábrica, no Linux ou no macOS, um jogador no mundo quando o servidor dá crash:

1. vê a tela "Reconfiguring" do jogo. A conexão continua aberta, porque o [supervisor](#the-supervisor-holds-the-connections) a segura, e o chat é mantido;
2. volta ao mundo cerca de um segundo depois, onde o servidor o tinha um instante antes do crash;
3. perdeu no máximo cerca de um quarto de segundo do que fez, e nenhum item volta duas vezes nem some.

Ninguém precisa entrar de novo, iniciar o servidor outra vez nem reparar o mundo. O crash report fica em `crash-reports/`, e o que derrubou o servidor fica fora do mundo até que um operador o deixe voltar.

Demora mais quando os jogadores acabaram de passar por muito terreno novo, porque antes cada chunk do diário é gravado no mundo e verificado. Até lá os jogadores continuam conectados e veem "Reconfiguring". Em um teste, restaurar 26.592 chunks e 45.598 chunks de entidades levou de 18 a 27 segundos. Em outro, 25.355 chunks e 50.128 chunks de entidades levaram de 19 a 37 segundos. Os dois rodaram em quatro núcleos de um Core i9-13900K com btrfs. Com 500 ou mais para restaurar, o console diz quantos são e depois, a cada 5 segundos mais ou menos, em que ponto está. Deixe terminar: se for morto, o próximo início faz tudo de novo.

Medido com `src/rig/crash_guard.calx --shipped`: três jogadores colocando blocos, andando, enchendo um baú, renomeando um pet e largando itens, o console definindo uma pontuação e o horário, e o servidor dando crash entre 22 e 31 segundos depois, 10 vezes de cada jeito. A última coluna é um kill -9 com o supervisor e o diário desligados, que salvam como o vanilla, 20 execuções com o último salvamento de 20 a 35 segundos antes do kill. O vanilla faz autosave a cada 5 minutos, então pode perder até isso. Mediana / pior caso, em segundos:

| | Panic na thread do servidor | Panic no tick de um mob | kill -9 do servidor | kill -9, como o vanilla |
| --- | --- | --- | --- | --- |
| De volta ao jogo | 0.93 / 1.54 | 1.02 / 1.76 | 0.64 / 0.93 | Desconectado |
| Servidor rodando de novo | 0.55 / 0.95 | 0.63 / 1.12 | 0.26 / 0.45 | Quando algo o iniciar |
| Maior tempo sem pacote | 0.41 / 0.61 | 0.55 / 0.81 | 0.45 / 0.75 | |
| **Revertido** | | | | |
| Blocos colocados | 0.0 / 0.2 | 0.1 / 0.2 | 0.0 / 0.1 | 7.5 / 9.4 |
| Um baú que um jogador enche | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 6.5 / 9.7 |
| A posição de um jogador | 0.1 / 0.2 | 0.2 / 0.2 | 0.2 / 0.3 | 28.2 / 34.6 |
| O inventário de um jogador | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 27.7 / 34.2 |
| O nome de um pet | 0.0 / 0.0 | 0.0 / 0.1 | 0.0 / 0.0 | 27.5 / 34.0 |
| Itens largados | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 27.3 / 33.8 |
| Uma pontuação | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.1 | 28.1 / 34.6 |
| O horário | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 25.7 / 32.2 |
| Itens duplicados ou perdidos | Nenhum | Nenhum | Nenhum | 15 a 25 de 36 duplicados |

Uma reversão vai de quando o jogador viu a ação surtir efeito (o bloco aparecer, o espaço do baú se encher, o nome do pet mudar, a resposta do console) até o crash. Uma ação que ainda estava a caminho do servidor quando ele deu crash nunca apareceu, então não conta. Em todas as execuções, os três jogadores continuaram conectados, `calcite --check-world` não achou nada de errado e um crash report foi escrito. Nas execuções do mob, o diário trouxe o mob de volta e o novo servidor o tirou ao carregar.

O que cada parte faz, e como desligá-la, no calcite.properties:

| Parte | O que faz | Desligada |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Inicia o servidor de novo depois de um crash e escreve o crash report de um kill ou de um travamento | `crash-guard=false`: um crash encerra o processo, como o do vanilla, e as partes abaixo que dependem dele também deixam de funcionar |
| [Segurando os jogadores](#players-through-a-crash) | Mantém a conexão de cada jogador durante o crash | `crash-keep-players=false`: todos são desconectados e entram de novo quando o servidor voltar |
| [Diário de resgate](#the-rescue-journal) | Guarda o último quarto de segundo de jogo | `rescue-journal=false`: um crash perde o mesmo que perderia no vanilla |
| [Proteção contra travamento](#hangs) | Mata um servidor que parou de rodar ticks e o inicia de novo | `crash-hang-seconds=0` |
| [Proteção contra loop de crashes](#crash-loops) | Deixa o servidor parado depois de 3 crashes em 10 minutos | Não pode ser desligada. `crash-loop-limit=100` é o que mais se aproxima |
| [Quarentena](#the-crash-report-and-the-quarantine) | Mantém o que derrubou o servidor fora do mundo | Sem configuração. `quarantine release <id>` deixa uma coisa voltar |
| Mensagens | Avisa os jogadores segurados que eles estão segurados e por que voltaram | Desligado por padrão. `crash-messages=true` liga |

Diferente do vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| Depois de um crash | O processo termina. Outra coisa precisa iniciá-lo de novo | O supervisor o inicia de novo, em cerca de um segundo |
| Jogadores | Desconectados. Entram de novo quando o servidor voltar | Segurados, e de volta ao jogo em cerca de um segundo |
| Perdido num kill -9 ou no OOM killer | Blocos de cerca de 10 segundos, todo o resto desde o último autosave, até 5 minutos | Cerca de um quarto de segundo |
| Perdido numa exceção na thread do servidor | Nada: ele salva o mundo depois da exceção, a partir do estado em que a exceção o deixou | Cerca de um quarto de segundo. Nada é salvo do mundo que a thread que deu crash estava alterando |
| Itens movidos para um baú antes de um kill -9 | Voltam nos dois lugares | Onde estavam, uma vez |
| O que o derrubou | Carrega de novo na próxima inicialização, e muitas vezes o derruba outra vez | Em quarentena |

### O diário de resgate {#the-rescue-journal}

O Calcite mantém um diário de resgate, para que um crash perca uma fração de segundo de jogo em vez de tudo desde o último autosave, e para que os itens nunca voltem em dois lugares nem em nenhum. Isso é uma melhoria deliberada em relação ao vanilla.

A cada quarto de segundo, no fim de um tick, o servidor escreve o que mudou em `rescue/<level-name>/`, na pasta do servidor, ao lado do mundo e não dentro dele. Quando `level-name` é um caminho, termina com `.` ou espaço, ou tem um caractere que o Windows não permite em um nome, como `:`, a pasta é `rescue-paths/<SHA-256 of level-name>/`. Para um mundo assim, leia `rescue/<level-name>/` abaixo como essa pasta. Tudo é escrito como aquele único tick deixou:

- jogadores: posição, inventário, ender chest, XP, efeitos e o que eles montam, com as conquistas e estatísticas deles a cada 30 segundos;
- `level.dat` e os dados salvos que mudaram: pontuações, mapas, armazenamento de comandos, raids, a borda, o horário e o resto;
- cada chunk alterado no jogo: blocos colocados ou quebrados, baús e outras entidades de bloco alterados;
- as entidades ao redor de cada jogador, as que passaram de um chunk para outro e toda entidade carregada a cada 10 segundos.

Cada escrita é um lote com checksum, sincronizado com o disco. Como um jogador e o baú (ou os itens largados) para onde ele passou itens estão no mesmo lote, um crash os traz de volta juntos. Em um servidor ocupado ou com um disco lento, uma escrita pode vir alguns segundos depois, porque espera até que tudo de que precisa possa ir em um só lote. Todo salvamento normal de um jogador ou dos dados do mundo vai para o diário antes de chegar ao arquivo, e os salvamentos de entidades de cada dimensão são registrados primeiro em um diário próprio, então o diário nunca é mais antigo que o mundo. A pasta do mundo em si é escrita exatamente como o vanilla a escreve. Uma parada limpa remove o diário, e um reinício sem queda também o remove, assim que o salvamento dele está no disco. Se algo não pôde ser salvo, a parada mantém o diário e avisa no log, e a próxima inicialização recupera a partir dele. Com `sync-chunk-writes=false`, um chunk fica no diário até que o arquivo de região em que foi salvo esteja no disco. Se o disco não conseguir gravar esse arquivo, o log avisa e o diário fica. Um reinício sem queda que só descobre isso com o servidor já congelado falha. Nos outros casos, o reinício [para o servidor antes](#restarts-that-stop-first), e ao iniciar ele recupera o que está no diário. Verifique o disco antes de reiniciar.

Na próxima inicialização, antes de ler o mundo, o servidor devolve o diário ao mundo se todos os lotes forem lidos sem problemas: os checksums, cada arquivo e chunk sendo interpretados, o arquivo de cada jogador ser dele, cada chunk estar onde diz estar, a versão de dados deste servidor e o `level.dat` do mundo ser um que o diário viu, para que um mundo restaurado de um backup não seja sobrescrito. Um último lote cortado pelo crash fica de fora. Se um arquivo não puder ser lido ou gravado, como quando o disco está cheio, outro programa está com ele aberto no Windows ou o servidor não tem permissão, o servidor põe de volta o que tinha mudado e tenta de novo por cinco segundos. Se outro programa estiver com o arquivo aberto no Windows, ele tenta por um minuto, e o log diz na hora qual arquivo ele espera: basta fechar esse programa. Depois ele para e o diário fica. O log diz qual é o arquivo e o motivo e, com o disco cheio, cerca de quantos MB faltam. Há dois jeitos de continuar. Libere espaço, ou corrija o que está impedindo, e inicie o servidor de novo: tudo volta. Ou, se o log disser que o mundo está como foi salvo pela última vez, mova `rescue/<level-name>/` para outro lugar e inicie sem o diário: nesse caso, o que aconteceu desde o último salvamento completo é perdido. Um arquivo com um nome longo demais para o disco também nunca pôde ser salvo no mundo, então ele fica de fora e é citado no log, e todo o resto volta. O mesmo vale para um chunk com mais de 128 MiB de dados, porque o servidor não consegue ler um tão grande: ele é recuperado como está em um registro mais antigo do diário, ou continua como foi salvo pela última vez se não houver esse registro ou se o salvamento for mais recente. As entidades sempre voltam do registro, porque o que foi salvo delas não diz de quando é. O log diz qual dos dois aconteceu. Se o `level.dat` nunca mais puder ser lido, coloque no lugar uma cópia mais antiga, como a de um backup. O diário costuma ser mais novo que essa cópia, então ele é movido como descrito a seguir, e o que aconteceu desde o último salvamento é perdido. Se algo estiver errado com o próprio diário, ou se algo não for lido de volta como foi gravado, e nenhuma inicialização anterior tiver começado a aplicar o diário (veja abaixo), o diário inteiro é movido para `rescue/<level-name>/refused-<time>/`, um erro é registrado e o servidor inicia a partir do mundo como ele foi salvo pela última vez. O que ele já tinha mudado é posto de volta antes. Se algo não puder ser posto de volta, como com o disco cheio, ou se a inicialização for cortada no meio, como por outro crash, o diário fica e a próxima inicialização continua com ele. O servidor não inicia até que ele seja aplicado por inteiro, então, se o disco estiver cheio, libere espaço e inicie o servidor de novo. Nesse caso, deixe a pasta de resgate onde está: sem ela o mundo pode ficar incompleto. Se a pasta do mundo estiver vazia, o diário também é movido para `refused-<time>/` e o servidor cria um mundo novo. Se o disco da pasta só não estava montado, o mundo anterior ainda está nele. Pare o servidor e monte o disco. Se houver arquivos `.bin` diretamente em `rescue/<level-name>/`, eles são do mundo novo: mova-os antes para outro lugar. Depois mova os arquivos de `refused-<time>/` de volta para `rescue/<level-name>/` e inicie o servidor novamente. Os arquivos e arquivos de região que o diário substitui são copiados antes para `replaced/` em `rescue/<level-name>/recovering-<id>/`, que vira `rescue/<level-name>/applied-<time>/` quando a recuperação termina, e os últimos 3 diários aplicados são mantidos. Os chunks voltam sem a iluminação, que é recalculada quando eles carregam. O log diz o que voltou:

```
Recuperado de um encerramento inesperado com o diário de resgate: 3 jogadores, level.dat, 7 arquivos de dados, 3 arquivos de avanços e estatísticas, 9 chunks e 105 chunks de entidades, até o tick 800. Os arquivos substituídos estão em ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

Um chunk salvo depois do último lote é revertido para esse lote, para que combine com os jogadores. Quando o [supervisor](#starting-again-after-a-crash) inicia o servidor de novo, a linha cita o crash report.

Quando um plugin guarda os chunks ou as entidades do mundo em um armazenamento próprio, o diário é gravado de volta por esse armazenamento em etapas que uma inicialização seguinte consegue terminar. Antes da primeira mudança, o servidor grava `rescue/<level-name>/recovering-<id>/attempt.bin`, que diz o nível, o mundo, se cada pasta de regiões passa pelo armazenamento do plugin, e cada diário sendo aplicado, com seu tamanho e seu SHA-256, e o que cada mudança substitui é copiado antes para `replaced/`, ao lado dele. Se o armazenamento não puder ser aberto, ou se uma gravação, um flush ou uma releitura falhar, nada é revertido: o diário e as cópias ficam, o log diz que o diário não pôde ser aplicado por completo e por quê, e o servidor não inicia, de propósito, para que o mundo nunca seja jogado no meio do caminho entre o último save e o do diário. Verifique se o plugin está instalado e carrega e se o armazenamento dele está acessível, e inicie o servidor de novo: a próxima inicialização aplica o diário outra vez. Ela só continua pelo mesmo armazenamento, então uma inicialização sem esse plugin não muda nada e também não inicia. Um chunk ou uma entidade que o armazenamento não consegue ler é sobrescrito com o do diário, como um que se lê, sem guardar cópia, e o log o menciona. Quando tudo é relido corretamente, `recovering-<id>/` vira `applied-<time>/`.

Não edite os registros de um armazenamento desses enquanto o servidor estiver rodando, nem depois que ele parou deixando um diário. Se algo além do servidor mudar um registro, como uma edição à mão em um banco de dados pode fazer, o servidor não o sobrescreve. As mudanças do próprio servidor nesse registro ficam no diário, o log diz o mundo e o registro, e o servidor não consegue iniciar de novo enquanto elas estiverem lá. O log de uma inicialização que para por causa disso também diz qual é o registro. Há duas saídas. Para salvar as mudanças do servidor, deixe o registro como estava, incluindo a revisão dele: um servidor rodando tenta de novo em cerca de 30 segundos, e um parado, ao iniciar. Para manter a outra mudança, pare o servidor e mova `rescue/<level-name>/` para outro lugar. Depois de uma parada limpa, isso perde só o que o armazenamento não tinha aceitado. Depois de uma falha do servidor, perde tudo desde o último save.

Se um armazenamento desses estiver acessível, mas se recusar a salvar um registro em toda inicialização, o servidor não inicia e nada se perde. O log diz qual é o registro, por que ele é recusado e indica um arquivo. Se puder, faça o plugin aceitar o registro e inicie o servidor de novo. Se não puder, crie um arquivo vazio `leave-out-refused` em `rescue/<level-name>/` e inicie o servidor. Ele então continua sem os registros que o plugin recusa, aplica todo o resto e cita no log cada um que ficou de fora. O que o diário tem deles é guardado em `rescue/<level-name>/left-out-<time>/`, mas nada o coloca de volta depois. No mundo, o chunk, as entidades ou os pontos de interesse de um registro assim ficam como o armazenamento os tinha por último, então faltam as alterações mais recentes. Se o armazenamento nunca os teve, eles começam do zero: o chunk é gerado de novo, sem nada do que foi construído nele. Um chunk pode então ficar mais antigo que os jogadores e as entidades ao redor, e pode haver itens duplicados ou sumidos. O arquivo vale para uma única inicialização: o servidor o remove quando a recuperação terminar, mesmo que nada tenha ficado de fora. O servidor continua sem iniciar, não deixa nada de fora e mantém o arquivo se o plugin recusar mais de 64 registros, falhar ou não responder, se outra coisa tiver mudado um registro recusado ou se a pasta `left-out-<time>/` não puder ser gravada.

Se uma inicialização anterior começou a aplicar o diário, então pode ter mudado o mundo, e agora o diário não pode ser aplicado, porque um dos diários sumiu ou mudou, o `level.dat` do mundo não é um que o diário viu, ou a versão de dados do servidor mudou, nada é movido nem separado também, e o log diz o que está errado. Para iniciar o servidor, coloque de volta, sem alterações, os diários que aquela inicialização estava aplicando, ou restaure juntos, de um mesmo backup, a pasta do mundo, o armazenamento do plugin e `rescue/<level-name>/`. Deixe `recovering-<id>/` onde está: é por ela que a próxima inicialização sabe que o mundo pode estar no meio do caminho para o do diário. Só se o backup não tiver `rescue/<level-name>/`, e você restaurar dele o mundo inteiro e o armazenamento do plugin, mova essa pasta para outro lugar: assim nada no mundo fica pela metade.

Qualquer diário de um conjunto pode ter o registro mais recente de algum chunk, então os diários são liberados juntos. Antes de mover o primeiro, o servidor grava `rescue/<level-name>/retiring.bin`, que nomeia cada diário com seu tamanho e seu SHA-256 e para onde vão, e remove o arquivo quando o último foi movido. Uma inicialização que o encontra termina de mover esses diários antes de qualquer outra coisa e diz isso no log; um diário alterado desde então é mantido e recuperado como qualquer outro. Um diário que não pode ser movido é removido, e o log diz isso. Se `retiring.bin` não puder ser lido ou for de outro mundo, o servidor não inicia e não move nada. Se um diário que ele nomeia não puder ser lido, ou não puder ser movido nem removido, o servidor não inicia: os diários já movidos continuam onde estão, `retiring.bin` é mantido e a próxima inicialização termina o resto. Nos dois casos, o log diz o que fazer.

Para qualquer mundo, com ou sem um plugin assim, o servidor não inicia e não muda nada enquanto `rescue/<level-name>/` existir mas não puder ser lida, para que um diário nunca seja tomado como perdido: faça dela uma pasta que o servidor consiga ler e inicie-o de novo. Ele também não inicia enquanto essa pasta tiver um `recovering-<id>/` começado para outro mundo, como quando a pasta foi copiada de outro servidor: inicie antes esse mundo para que a recuperação dele termine, ou restaure juntas, de um mesmo backup, a pasta deste mundo, com seu armazenamento, e `rescue/<level-name>/`.

Procure por “Não foi possível aplicar por completo o diário de resgate em …” no log de inicialização. Antes de tentar de novo, confira se `level-name` e a versão do servidor são os mesmos de quando o diário foi gravado. Se em vez disso o log disser que tudo o que dá para recuperar do diário já está no mundo, mas o último passo falhou, inicie o servidor de novo.

Se o armazenamento original foi perdido de vez, restaure um backup correspondente, se houver. Como último recurso, com o servidor parado, faça um backup do mundo e do que restar do armazenamento do plugin, depois mova para outro lugar toda a pasta de resgate indicada no log (normalmente `rescue/<level-name>/`). Isso pula a recuperação, mas não faz um provedor ausente carregar. Se o mundo puder abrir sem o diário, ele pode iniciar em um estado intermediário entre o último salvamento e o que o diário guardou. Depois de começar a jogar nesse estado, recolocar a pasta não desfaz o que aconteceu.

| Configuração (calcite.properties) | Padrão | O que faz |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` desliga o diário, e um crash perde o mesmo que perderia no vanilla |
| `rescue-interval-ticks` | 5 | Ticks entre as escritas do diário, de 1 a 1200. 5 é um quarto de segundo |
| `rescue-journal-max-mb` | 256 | Tamanho em MiB acima do qual o diário é compactado para a última cópia de cada arquivo e chunk, de 16 a 65536. Até terminar, ele pode ocupar cerca do dobro no disco, e mais se isso falhar |

Se o disco não conseguir gravar o diário por um tempo, por exemplo por estar cheio, o servidor continua e diz isso no log, com o motivo. O que falta fica na memória e é tentado de novo, primeiro depois de um segundo e por fim a cada 30 segundos, e o log avisa quando foi gravado. Até lá os chunks e os arquivos dos jogadores também não são gravados no mundo, então um crash perde o que veio desde então e `save-all` diz que não conseguiu salvar. Um arquivo de jogador que não pode ser gravado é tentado de novo do mesmo jeito e não segura mais nada.

Se você parar o servidor nesse meio-tempo, ele salva o mundo sem o diário. Antes, deixa um arquivo vazio na pasta do mundo, `rescue-past-…`, que diz à próxima inicialização que o diário é mais antigo que o mundo. Deixe o arquivo lá: a próxima inicialização o remove.

Quando o diário passa 5 minutos sem poder ser escrito enquanto há alterações esperando por ele, ou quando 256 MiB esperam, o servidor para de esperar e salva o mundo sem ele, como com `rescue-journal=false`. Um crash então perde o que ainda não foi salvo. O mesmo arquivo vazio vai para a pasta do mundo, e o diário antigo fica até que o mundo inteiro esteja salvo. Depois disso um novo diário começa sozinho, e o log diz cada um desses passos. Se o mundo também não puder ser salvo, por exemplo com o disco cheio, seus chunks e entidades esperam na memória e são tentados de novo. Acima de 512 MiB no total, os mais antigos são perdidos, e o log cita cada um, então libere espaço antes disso. Se chunks foram perdidos e não foram salvos de novo, um novo diário só começa depois que você parar e iniciar o servidor. Até um novo diário começar, o reinício [para o servidor antes](#restarts-that-stop-first).

O que isso custa, medido com 20 bots andando e alguns chunks mudando a cada segundo: no quarto de segundo padrão, cerca de 110 KiB/s escritos e 3.5 sincronizações por segundo; a cada segundo (`rescue-interval-ticks=20`), cerca de 45 KiB/s e 1 sincronização. Cada escrita consome cerca de um milissegundo do tick do servidor no padrão com 20 jogadores, e cerca de 5 a cada segundo, em que ela guarda mais. Com 100 jogadores em 8 lugares, são cerca de 2.8 MiB/s e 4 sincronizações por segundo no padrão, e cada escrita consome cerca de 3 milissegundos de um tick. Os chunks são salvos no mundo quando o vanilla os salva, e cada um é escrito no disco quando a próxima escrita do diário é, quase sempre em menos de um quarto de segundo, então o mundo nunca está à frente do diário.

### O que um crash perde {#what-a-crash-loses}

| O quê | Perdido num crash, no máximo |
| --- | --- |
| Jogadores: posição, inventário, ender chest, XP, efeitos | cerca de um quarto de segundo |
| Conquistas e estatísticas | 30 segundos |
| `level.dat` e dados salvos | cerca de um quarto de segundo |
| Blocos e entidades de bloco alterados no jogo, o conteúdo de baús entre eles | cerca de um quarto de segundo |
| Entidades perto de um jogador, ou que se moveram entre chunks: pets, itens largados, molduras, carrinhos de mina | cerca de um quarto de segundo |
| Posição e estado de outras entidades, como um mob vagando dentro do seu chunk | 10 segundos |

Uma escrita vem mais tarde quando mudaram mais chunks do que um tick tem tempo de copiar, ou quando as duas anteriores ainda não estão no disco. Com 100 jogadores, 99 de cada 100 escritas vieram no máximo 6 ticks (0.3 segundo) depois da anterior, e no máximo 8 (0.4 segundo) enquanto todos entravam. Os maiores intervalos vêm do disco: em uma máquina ocupada com outras tarefas, uma escrita levou 3 segundos. Um autosave quase não os aumenta, já que o diário continua escrevendo enquanto os arquivos dele são gravados. Com um terço do tempo para copiar, para representar uma máquina mais lenta, 99 de cada 100 vieram em no máximo 7 ticks, e em no máximo 10 enquanto todos entravam, e o maior intervalo foi de 17.

Com `rescue-journal=false`, um crash perde o mesmo que perderia no vanilla: blocos de cerca de 10 segundos, todo o resto desde o último autosave (até 5 minutos), e os itens movidos para um baú nos últimos minutos voltam nos dois lugares. Os números medidos, com e sem ele, estão em [O que um crash custa a um jogador](#what-a-crash-costs-a-player).

### O crash report e a quarentena {#the-crash-report-and-the-quarantine}

Quando o servidor dá panic, ou dá crash por um sinal como SIGSEGV ou SIGABRT, uma thread própria roda antes de ele terminar:

1. Ela escreve `crash-reports/crash-<time>-server.txt` no formato do vanilla e registra `This crash report has been saved to: <path>`. A descrição e a categoria dizem o que o servidor estava fazendo: "Ticking entity" com o UUID e a posição da entidade, "Ticking block entity" com a posição dela, "Executing command block", um tick de bloco, fluido ou aleatório, uma função, ou um comando e quem o executou, com o nível. A exceção é a mensagem do panic e o stack trace do Calx como linhas `at` do Java.
2. Ela deixa as threads de salvamento terminarem o que o servidor já tinha entregado a elas (jogadores, `level.dat`, dados salvos, chunks, entidades, pontos de interesse), por até 7 segundos. Nada é salvo do mundo que a thread que deu crash estava alterando, já que ele pode estar pela metade. O vanilla salva o mundo inteiro depois de um crash; o Calcite não faz isso, de propósito.
3. Ela coloca em quarentena o que o crash report nomeia, e o servidor termina com status 101.

O vanilla carrega de novo o que o derrubou na próxima inicialização, e dá crash de novo. O Calcite mantém isso de fora:

| O que deu crash | Na próxima inicialização |
| --- | --- |
| Uma entidade | Não é carregada. Os dados dela são salvos em `debug/quarantine/entity-<uuid>.nbt` e a remoção é registrada |
| Uma entidade de bloco | É carregada, mas não roda ticks |
| Um tick de bloco, fluido ou aleatório | Descartado nesse local |
| Um bloco de comando | Não executa |
| Uma função | Não executa |

A lista é o `calcite-quarantine.json`, ao lado do `server.properties`. Ela permanece entre reinícios e builds novas até que uma entrada seja liberada:

- `quarantine list` mostra a lista, cada entrada com o seu número.
- `quarantine release <id>` tira uma entrada da lista. Uma entidade liberada é recolocada a partir dos dados salvos dela, quando o chunk dela está carregado (`forceload add`, ou um jogador por perto).

Ambos precisam de nível de permissão 4, como o `stop`. Um comando que um jogador ou o console digitou não é colocado em quarentena; o crash report diz quem o executou.

Um kill -9, o OOM killer ou um crash antes de o mundo começar a carregar não executa essa thread. Um servidor iniciado com `--after-crash <report>`, como o supervisor o inicia, coloca em quarentena o que as linhas `while:` do crash report nomeiam.

### Verificando os arquivos do mundo {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

lê todos os arquivos do mundo em `<folder>`, a pasta que contém o `level.dat`, e imprime uma linha para cada arquivo que não consegue ler, depois um resumo. Ele termina com status 1 se algum arquivo não pôde ser lido e 0 se todos puderam. Ele verifica:

- arquivos de região, de entidades e de POI: o cabeçalho, onde cada chunk está, que dois chunks não dividem espaço e que todo chunk é lido e é o chunk que a posição dele diz;
- `level.dat`, dados de jogadores e dados salvos, inclusive as cópias `.dat_old`;
- arquivos de conquistas e de estatísticas.

Ele não altera nada e não bloqueia o mundo. Execute-o com o servidor parado: um arquivo que o servidor está escrevendo naquele momento pode aparecer como ausente. Os arquivos temporários que um salvamento deixou para trás (`*.tmp`) são contados, mas não contam como problema.

### Reparar os arquivos de região do mundo {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

repara os arquivos de região, entidades e POI do mundo em `<folder>`, a pasta que contém `level.dat` ou `level.dat_old`. Execute com o servidor parado e como o usuário que executa o servidor: os arquivos alterados pertencem a quem executa o comando.

**O que faz.** Ele adquire o `session.lock` do mundo enquanto roda e para se outro servidor o estiver segurando. Recusa uma pasta sem `level.dat` ou `level.dat_old` e um mundo mantido por um plugin de armazenamento, dizendo qual plugin. Pula `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (onde uma conversão de armazenamento guarda os arquivos antigos), sua própria pasta `repair-backups/`, que o `--check-world` também pula, e arquivos e pastas com link, imprimindo uma linha para cada link pulado. Os chunks mantidos conservam o horário de salvamento e são reescritos a partir do primeiro setor depois do cabeçalho, o que compacta setores compartilhados e espaço não usado. Um chunk cujos bytes estão no arquivo `c.X.Z.mcc` mantém esse arquivo e seu stub é reescrito; um arquivo `c.X.Z.mcc` da região que nenhum chunk mantido usa é removido.

**O que descarta.** Descarta um chunk cuja entrada de cabeçalho aponta para dentro do cabeçalho, além do arquivo ou para nenhum setor, cujo fluxo está truncado ou não descomprime, cuja compressão é desconhecida ou que não é lido como NBT do seu tipo. Um chunk que diz pertencer a outro lugar só é descartado quando o chunk que ele diz ser também está no arquivo com os mesmos dados; se os dados forem diferentes, é mantido com um aviso.

**O que mantém.** Um chunk legível com posição salva errada ou ausente é mantido com um aviso. Um chunk acima de 128 MiB é mantido com um aviso.

**Onde está o backup.** Antes de uma reescrita que descarta um chunk ou remove um arquivo externo, o arquivo de região original e cada arquivo `.mcc` removido são copiados, sincronizados e guardados em uma pasta com data em `repair-backups/`, e o comando imprime o caminho dessa pasta. Os arquivos de região alterados são substituídos em um passo e mantêm o modo do arquivo.

**Como restaurar um backup.** Pare o servidor. Copie o arquivo de região de `<folder>/repair-backups/<date>/` de volta para o caminho antigo em `<folder>` (por exemplo, `dimensions/minecraft/overworld/region/r.0.0.mca`), e copie também os arquivos `.mcc` da mesma pasta. Restaurar um arquivo de região também desfaz tudo o que foi construído nessa região desde o reparo. Inicie o servidor de novo.

O comando imprime uma linha para cada chunk descartado ou mantido com aviso, arquivo removido, link pulado, pasta de backup, arquivo reparado ou compactado e falha, depois um resumo que conta arquivos reparados e compactados separadamente. Ele termina com status 1 se um arquivo não pôde ser lido, listado ou escrito, se não se chama `r.X.Z.mca`, se a pasta não é um mundo ou está bloqueada, ou se um plugin de armazenamento mantém o mundo, e 0 caso contrário.

## Iniciando de novo depois de um crash {#starting-again-after-a-crash}

O vanilla termina quando dá crash, e o que o iniciou precisa iniciá-lo de novo. O Calcite reinicia sozinho. Com `crash-guard=true`, o padrão no Linux e no macOS, o processo que você inicia é um supervisor: ele roda o servidor como um processo separado e o inicia de novo depois de um crash. Ele mantém o ID de processo o tempo todo, então o PID 1 em um contêiner, um serviço do systemd ou um terminal continua esperando por ele, e ele é o [retentor](#the-holder) dos reinícios sem queda.

No Windows não há supervisor. Um crash termina o processo que você iniciou, e o que o iniciou precisa iniciá-lo de novo. Lá, `crash-guard=true` só faz o servidor iniciar de novo [depois de um reinício](#restarts-that-stop-first).

- **Os sinais** passam por ele: SIGTERM, SIGINT e SIGHUP param o servidor, SIGUSR2 o reinicia, e o supervisor termina com o status com que o servidor parou.
- **O console** é o do servidor, como antes. O supervisor repassa a saída de erro padrão do servidor para a sua própria e guarda os últimos 256 KB dela.
- **`--pidFile`** recebe o ID de processo do supervisor, já que é ele que permanece.
- **Os reinícios completos** que o `upgrade`, o `update --plugins` e o `plugin rollback` fazem também passam por ele: ele mantém a porta, espera o servidor antigo terminar e inicia o novo, e os jogadores entram de novo.

### Quando o servidor dá crash {#when-the-server-crashes}

Um crash é o servidor terminando sem `stop` nem sinal de parada: um panic, um abort, um kill -9, o OOM killer ou a [proteção contra travamento](#hangs). O supervisor então:

1. escreve um crash report no formato do vanilla em `crash-reports/crash-<time>-server.txt` e registra `This crash report has been saved to: <path>`. Para um panic, o crash report tem a mensagem do panic e o stack trace do Calx como linhas `at` do Java, na exceção e na parte `-- Head --`. Para um sinal, ele diz qual, com as últimas 20 linhas que o servidor escreveu na saída de erro padrão. Ambos têm os detalhes que o servidor enviou por último, a cada 5 segundos: a contagem de jogadores, os datapacks, as feature flags e a seed. Um crash report que o próprio servidor escreveu é usado como está: o guardião de crashes dele escreve um para um panic ou um crash por um sinal que ele captura ([O crash report e a quarentena](#the-crash-report-and-the-quarantine)), e o watchdog dele escreve um para `max-tick-time`;
2. registra `**** The server crashed (<how>). The crash report is at <path>`, com o total de crashes até aqui;
3. inicia o servidor de novo. O novo servidor registra que foi iniciado depois de um crash, e onde está o crash report.

Os jogadores continuam conectados durante isso: veja [Jogadores durante um crash](#players-through-a-crash). Com `crash-keep-players=false`, eles são desconectados e podem entrar de novo assim que o servidor voltar, e com `crash-messages=true`, cada jogador que entra nos 2 minutos depois do reinício recebe `crash-message-back` no chat. Um crash enquanto o servidor está parando não é seguido de uma nova inicialização. O supervisor escreve o crash report e termina com status 1. O mesmo vale para um crash ou um travamento depois de `stop` ou `/stop` ser digitado no console e antes de o servidor executá-lo, como quando um painel de hospedagem digita `stop` com o servidor travado. Depois de um `stop` digitado, a proteção contra travamento vigia o servidor mesmo sem jogadores em jogo. Um que ainda está iniciando é vigiado a partir de quando o `stop` foi digitado ou do último passo que sua inicialização avançou, o que vier depois, então uma inicialização lenta que continua avançando termina e depois executa o `stop`. A próxima inicialização recupera o mundo do diário de resgate, como depois de qualquer crash.

O novo servidor devolve o que o [diário de resgate](#the-rescue-journal) guardou antes de ler o mundo, então só se perde uma fração de segundo de jogo.

### Panics que não derrubam o servidor {#panics-that-dont-crash-it}

Alguns panics derrubam só aquilo em que estavam, e o servidor continua. Isso vale onde o código que deu panic não pode ter alterado mais nada:

| Onde | O que acontece |
| --- | --- |
| Lendo um chunk do arquivo de região | Os bytes do chunk são copiados para `debug/quarantine/<dimension>/<x>.<z>.chunk` e mantidos no arquivo de região: um novo é gerado no lugar dele, mas nunca é salvo por cima enquanto o servidor roda. O vanilla salva o chunk gerado por cima de um chunk que não consegue ler. |
| Codificando um chunk para salvar | Ele não é salvo desta vez, e é salvo de novo no próximo salvamento |
| Gerando um chunk | Tarefas pequenas são tentadas mais uma vez. Caso contrário, os chunks que a tarefa tinha viram ar e não são salvos, então a próxima inicialização os gera de novo |
| Lendo um pacote de um jogador | Esse jogador é desconectado com `Internal Exception` |
| Codificando pacotes para um jogador | A conexão desse jogador é fechada |
| Interpretando um comando | Quem o enviou recebe "An unexpected error occurred while trying to execute that command" |
| Iluminando chunks | A iluminação da dimensão recomeça e ilumina de novo todo chunk carregado; até lá, os chunks mantêm a luz que tinham. Os chunks salvos nesse meio-tempo são salvos sem iluminação e são iluminados de novo quando carregam outra vez. |
| Consultar plugins sobre um golpe ou uma cura durante a [chamada live](plugins/live-instance.md) de um plugin | O golpe ou a cura continua como se nenhum plugin tivesse sido consultado |
| Mover o jogador de um agente de IA | O jogador sai do jogo e o agente é avisado. Depois de 20 vezes, jogadores de agentes só podem entrar quando o servidor reiniciar |

Cada um escreve um crash report em `crash-reports/contained-<time>-<where>.txt`, ou, no caso de um chunk, em `debug/`, e registra onde ele está. Mais de 20 deles em um minuto no mesmo lugar é um crash, ou mais de 3 na iluminação. Um panic em qualquer outro lugar é um crash.

### O supervisor segura as conexões {#the-supervisor-holds-the-connections}

Com `crash-keep-players=true`, o padrão, o supervisor também segura a porta do servidor e a conexão de cada jogador. Ele aceita cada conexão e a passa ao servidor por um socket local privado, e devolve os bytes do servidor. O servidor continua fazendo a criptografia e a compressão. O supervisor lê uma cópia do que cada cliente envia, que é pouco, então sabe onde cada pacote termina e onde está a criptografia nas duas direções. Ele nunca descriptografa o que o servidor envia. O RCON, a porta de query e o servidor de gerenciamento continuam sendo do próprio servidor.

O custo é baixo. Com 8 jogadores andando com distância de renderização 10, o supervisor usou cerca de 0.12 % de um núcleo por jogador, e um ping da lista de servidores levou de 13 a 17 µs a mais.

Os reinícios sem queda também passam pelo supervisor: o servidor antigo entrega ao novo as conexões locais dele, como entregava sockets antes. Um cliente que para de ler durante um deles tem o que o servidor envia esperando no supervisor em vez de no servidor. Se o novo processo recusar a entrega, os jogadores são enviados de volta pela porta do supervisor por transferência, ou avisados para entrar de novo.

`crash-keep-players=false` faz o servidor escutar na porta ele mesmo, e um crash desconecta todo mundo. Ele também fica desligado enquanto o servidor grava suas entradas (`record-inputs`), e onde `crash-guard` está desligado.

### Jogadores durante um crash {#players-through-a-crash}

Como o supervisor segura as conexões, um crash não derruba a conexão de ninguém. O vanilla não consegue fazer isso: um crash desconecta todo mundo. Quando o servidor dá crash, o supervisor:

1. chama cada jogador em jogo de volta à configuração, do jeito que um servidor faz para enviar novos registros. O cliente mostra a tela "Reconfiguring", limpa o mundo dele e mantém o chat. Um servidor que está escrevendo um core dump tem os jogadores segurados assim que o dump começa, não depois dele;
2. mantém esses clientes vivos com keep-alives enquanto escreve o crash report e inicia o servidor de novo, pelo tempo que isso levar;
3. quando o novo servidor rodou um tick, entrega cada um a ele. O novo servidor os configura de novo e faz o login deles a partir dos dados salvos, sem mensagens de entrada ou saída.

Os jogadores veem uma tela de carregamento por mais ou menos o tempo que o servidor leva para iniciar, e depois voltam ao mundo, onde o servidor os salvou pela última vez. Com `crash-messages=true`, eles também veem `crash-message-held` na hotbar enquanto são segurados, e `crash-message-back` no chat quando voltam. Medido com dois jogadores em um mundo superplano, eles voltaram ao jogo 0.8 segundo depois de um kill -9, 1.3 segundo depois de um panic e 2.2 segundos depois de um abort. Um travamento leva mais, porque o SIGQUIT da proteção contra travamento faz o sistema escrever primeiro um core dump: de 23 a 53 segundos aqui, em uma máquina ocupada, com um keep-alive a cada 10 segundos nesse meio-tempo.

Algumas conexões não podem ser seguradas, porque o cliente está no meio de algo que não pode ser reiniciado:

| Conexão | O que acontece |
| --- | --- |
| Em jogo | Segurada, depois com login feito de novo |
| Fazendo login ou configurando, o servidor ainda não respondeu | Entregue ao novo servidor como uma nova conexão |
| Fazendo login ou configurando, o servidor já respondeu | Recebe `crash-message-rejoin` e é fechada. O jogador pode entrar de novo na hora |
| Por um plugin que traduz a versão de protocolo do cliente, o servidor já respondeu | Fechada sem mensagem, porque o supervisor não conhece os pacotes dessa versão. O jogador pode entrar de novo na hora |
| Ping da lista de servidores | Respondido com o último status que o servidor enviou enquanto não há servidor no ar |
| Conectando enquanto não há servidor no ar | Espera, na tela de login do cliente, até o servidor estar no ar |

Se o servidor der crash `crash-loop-limit` vezes e ficar parado, todos os segurados recebem `crash-loop-message` e são desconectados. Um jogador segurado durante 3 crashes sem voltar ao jogo é solto.

Um travamento também conta como crash. A proteção contra travamento mata um servidor travado depois de `crash-hang-seconds`, 25 por padrão. Os clientes ficam todo esse tempo sem ouvir nada do servidor e desistem depois de 30 segundos, então mantenha esse valor abaixo de 28. Só uma máquina lenta com plugins pesados convertidos do Paper pode precisar de 60, para que a reinicialização não interrompa um salvamento longo, embora jogadores possam perder a conexão enquanto isso.

Se o novo processo de um reinício sem queda morrer depois de assumir os jogadores, o supervisor os segura do mesmo jeito, e o servidor antigo, que retoma o servidor, os configura de novo e faz o login deles. Os jogadores cuja versão de protocolo um plugin traduz são desconectados também nesse caso.

### Loops de crashes {#crash-loops}

Se o servidor der crash `crash-loop-limit` vezes dentro de `crash-loop-minutes`, 3 em 10 por padrão, o supervisor para de iniciá-lo. Ele continua rodando em vez de terminar, para que um contêiner ou um gerenciador de serviços não o reinicie em loop. Ele:

- escreve `crash-reports/crash-loop-<time>.txt`, que lista os crash reports;
- escuta na porta do servidor, onde a lista de servidores mostra `crash-loop-message` e cada login é recusado com ela. Por padrão, é "The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/." Isso não pode ser desligado, já que ninguém consegue entrar, mas o texto pode ser mudado;
- inicia o servidor de novo com SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`), com a contagem zerada;
- termina com status 1 com SIGTERM, SIGINT ou SIGHUP.

### Travamentos {#hangs}

Um servidor que não rodou ticks por `crash-hang-seconds`, 25 por padrão, enquanto há jogadores em jogo, é morto: primeiro com SIGQUIT, para que o sistema possa guardar um core dump, depois SIGKILL, 2 segundos mais tarde, ou até um minuto mais tarde enquanto o sistema escreve o dump. O crash report dele é "Watching Server", como o do watchdog, e ele é iniciado de novo como qualquer crash. Um segundo antes do SIGQUIT, o supervisor pergunta ao servidor o que ele está fazendo, para o crash report. Se o SIGQUIT já estiver na hora quando o supervisor começa a vigiar, como quando `stop` é digitado para um servidor travado sem jogadores em jogo, ele pergunta nesse momento, e o SIGQUIT espera a resposta por até um segundo. Os clientes desistem de um servidor depois de 30 segundos de silêncio. Um reinício sem queda avisa ao supervisor que pode levar até 150 segundos, para que um salvamento lento não seja confundido com um travamento. O `save-all flush` e o salvamento do mundo de um plugin antes de ele ser descarregado ou de se tirar um snapshot dele também avisam, mas um tick que salva ainda é interrompido depois de `max-tick-time`, 60 segundos por padrão. Sem jogadores em jogo, ou com `crash-hang-seconds=0`, os travamentos ficam a cargo de `max-tick-time`, como no vanilla. Depois de `stop` ou `/stop` ser digitado no console, um travamento encerra o supervisor em vez disso, também sem jogadores em jogo: veja [Quando o servidor dá crash](#when-the-server-crashes).

O crash report diz onde o servidor travou, assim como o que o `max-tick-time` escreve:

- Depois da exceção vêm as chamadas em que a thread do servidor estava, a mais interna primeiro, cada uma com seu arquivo e linha. As de um plugin também aparecem.
- "Server thread" diz no que ela estava trabalhando, como uma entidade, um comando ou um plugin, e quanto tempo de processador usou enquanto era observada. Quase nada quer dizer que ela estava esperando.
- "Chunk generator" e "Light and entities" dizem o que faltava para as threads de cada dimensão fazerem e o que as leituras e os salvamentos de chunks dela estavam esperando.
- "Calcite" traz a versão e a build, a memória, as threads, as configurações que afetam a velocidade, as distâncias, os chunks alterados, quem estava jogando e onde, e os plugins.
- "Thread Dump" traz as chamadas de todas as threads.

Você pode publicar o crash report. O Calcite não coloca nele o endereço de nenhum jogador nem caminhos fora da pasta do servidor, e de um comando que alguém digitou só coloca o nome. Ele tem os nomes dos jogadores e onde estavam, a seed do mundo, como os do vanilla, e no do supervisor as últimas linhas que o servidor ou um plugin escreveu na saída de erro padrão. Se os nomes das chamadas não chegarem dentro desse segundo, o crash report traz no lugar deles as posições das chamadas da thread do servidor nos arquivos do Calcite, com o ID da build necessário para consultá-las.

### Configurações para crashes {#crash-settings}

No calcite.properties, lidas quando o servidor inicia e de novo antes de cada inicialização depois de um crash:

| Configuração | Padrão | O que faz |
| --- | --- | --- |
| `crash-guard` | `true` | `false` executa o servidor no processo que você inicia, como o vanilla, sem reinício depois de um crash. No Windows, o `restart` então para o servidor sem iniciá-lo de novo. Lido só quando o processo inicia |
| `crash-loop-limit` | 3 | Quantos crashes dentro de `crash-loop-minutes` fazem o servidor deixar de ser iniciado de novo, de 1 a 100 |
| `crash-loop-minutes` | 10 | Os minutos em que esses crashes são contados, de 1 a 1440 |
| `crash-hang-seconds` | 25 | Quanto tempo o servidor pode ficar sem um tick enquanto há jogadores em jogo antes de ser morto e iniciado de novo, de 3 a 600. 0 desliga |
| `crash-messages` | `false` | Avisa cada jogador que entra nos 2 minutos depois de um reinício por crash, ou por travamento, de que o servidor reiniciou depois de um crash |
| `crash-message-back` | `The server restarted after a crash.` | O que `crash-messages` diz a eles |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | O que a lista de servidores e os logins dizem enquanto o servidor fica parado. `{count}` e `{minutes}` são preenchidos |
| `crash-keep-players` | `true` | O supervisor segura a porta e as conexões dos jogadores, e mantém os jogadores conectados durante um crash ([acima](#players-through-a-crash)). Lido só quando o processo inicia |
| `crash-message-held` | `Back in a moment` | Com `crash-messages`, o que os jogadores veem na hotbar enquanto são segurados durante um crash |
| `crash-message-rejoin` | `The server restarted. Join again.` | O que é dito a um jogador que ainda estava entrando quando o servidor deu crash. Sempre mostrado |

### Docker e systemd {#docker-and-systemd}

Mantenha `restart: unless-stopped` ou `Restart=on-failure`. O supervisor trata os crashes sozinho. Ele só termina quando o servidor para, com o status do servidor, ou com status 1 quando recebe a ordem de parar depois de ter deixado o servidor parado. Dê tempo ao `docker stop` para salvar, como antes: `--stop-timeout 60`.

Assim como o Java, o Calcite aumenta seu limite de arquivos abertos até onde o sistema permite. Se ainda ficar abaixo de 4096, o log avisa quando o servidor inicia. Aumente-o com `LimitNOFILE=` na unit do systemd ou com `docker run --ulimit nofile=`.

## Vários servidores atrás de uma porta {#several-servers-behind-one-port}

Com um `network.toml` ao lado, o processo que você inicia executa vários servidores atrás de uma única porta ([Como funciona uma rede de servidores](../../../network-design.md), em inglês). Ele segura a porta e inicia um supervisor para cada servidor, então o que esta página diz vale para cada um deles separadamente. O que muda é isto:

- **SIGUSR2** para o processo que você iniciou faz o mesmo que `restart` no console dele: todos os servidores em execução reiniciam, um após o outro. Ele também inicia os que terminaram sozinhos, como um que deu crash vezes demais. Um que você parou continua parado, e um que está dormindo continua dormindo. SIGUSR1 não faz nada.
- **SIGTERM, SIGINT e SIGHUP** param todos os servidores. O processo termina quando todos pararam.
- **Um servidor que dá crash vezes demais** termina, e os outros continuam. `start SERVER`, `restart` ou SIGUSR2 o inicia de novo. Até lá, se for o servidor de entrada, quem entra é avisado de que o servidor está fechado.
- **Um servidor que precisa [parar antes](#restarts-that-stop-first)** para reiniciar é iniciado de novo pelo supervisor dele. Os jogadores dele vão para o servidor de entrada. Se for o próprio servidor de entrada, eles são avisados para entrar de novo, e quem entra enquanto isso espera até ele estar no ar.
- **`update`** instala o novo build para todos os servidores, já que eles compartilham um programa. Digitado no console da rede, vai para a entrada ou, se ela não estiver no ar, para o primeiro servidor que estiver. Digitado em um servidor ou no jogo, vai para esse. Esse servidor reinicia primeiro e, quando já roda o novo build, os outros também reiniciam, um após o outro. Se o novo build não iniciar, eles continuam no que têm. O processo que você iniciou, que segura a porta, passa para o novo build por último. Ele continua sendo o mesmo processo, e ninguém é desconectado. Se o novo build não puder assumir o lugar dele, o log avisa, e ele continua no antigo até você parar a rede e iniciá-la de novo.
- **`upgrade`** também troca o programa de todos os servidores, mas verifica os plugins e faz o backup do mundo só do servidor em que você o digitou. Faça antes o backup dos outros. Depois, pare a rede e inicie-a de novo, para que todos passem para a nova versão do Minecraft.
- **`auto-update=apply`** é recusado em uma rede, porque um servidor trocaria o programa dos outros.
- **O log.** O que a própria rede diz, como um crash ou um reinício, fica em `logs/latest.log`, ao lado do `network.toml`. Cada servidor tem o próprio log na pasta dele.
- **O status de saída** é 0 depois de uma parada. Se os servidores terminaram sozinhos, é o status do último que terminou assim, e se nenhum pôde ser iniciado, é 1.

## Guardar o mundo em um plugin de armazenamento {#keeping-the-world-in-a-storage-plugin}

Chunks, entidades e pontos de interesse ficam nos arquivos de região do vanilla, a menos que um plugin de armazenamento os guarde. Coloque o plugin em `plugins/` e conceda a ele `providers` e `dynamic_worlds` em `plugins/capabilities.toml`. Depois, crie um mundo novo com ele ou mova o que você já tem.

| Configuração (calcite.properties) | Padrão | O que faz |
| --- | --- | --- |
| `world-storage` | `anvil` | O que guarda um mundo criado nesta inicialização: `anvil` para os arquivos de região do vanilla, ou o ID de um plugin de armazenamento. Um mundo que já existe fica onde está, e o servidor avisa se for em outro lugar |

Para mover um mundo, pare o servidor, faça um backup e inicie-o uma vez com `--convert-storage <plugin ID>`. `--convert-storage anvil` o traz de volta. O servidor copia todos os registros, lê todos de novo e os compara, e só então usa os novos. Se ele parar antes disso, o mundo está como estava, e a próxima inicialização com a opção começa de novo. O log diz quanto já foi feito e qual foi o resultado.

- Você precisa de espaço para o mundo duas vezes. Os arquivos antigos ficam na pasta `storage/` de cada dimensão, os do Anvil em `storage/anvil/`. Apague-os quando estiver satisfeito com o mundo.
- Os mundos criados por plugins ficam onde estão.
- Esta versão precisa já ter aberto o mundo antes, e `rescue-journal` precisa continuar ativado.
- O log mostra quais registros danificados o servidor ignorou e quantos foram. A conversão para se uma leitura falhar ou se não for possível abrir um arquivo de região.
- Enquanto um plugin guarda o mundo, um reinício é sempre completo: os jogadores são desconectados, e o plugin precisa estar presente para o servidor iniciar. O vanilla e as ferramentas que leem arquivos de região não veem os chunks até você movê-los de volta.
- Antes de voltar para um Calcite mais antigo, pare o servidor normalmente e confira se o log não diz que ainda há salvamentos no diário de resgate. Se houver, uma versão anterior à 1.2 pode parar ao iniciar e informar `truncated section value`. Nesse caso, nada está danificado. Mantenha a pasta `rescue/` e inicie de novo a versão mais recente.

## Sono profundo {#deep-sleep}

Com `deep-sleep=true` no `calcite.properties`, o servidor desliga enquanto ninguém está online e inicia de novo quando alguém entra. Vem desativado por padrão. Foi feito para máquinas que rodam muitos servidores: em um mundo novo, um servidor apenas pausado (`pause-when-empty-seconds`) ocupava 120 MB de memória, e um dormindo no Linux, menos de 0,1 MB. No Linux, um servidor dormindo não usa nada de processador até alguém se conectar. Se `execveat` não estiver disponível, o Calcite tenta reiniciar por meio de `/proc/self/exe`. No macOS, ou quando o sistema impede a reinicialização ou o uso de `memfd_create`, o supervisor inteiro continua na memória, o que no Linux ocupa cerca de 11 MB.

Quando ninguém fica online por `deep-sleep-after-seconds`, o servidor salva e para, como o `stop` faz. O [supervisor](#when-the-server-crashes) continua rodando com o mesmo ID de processo, então um painel de hospedagem ou um contêiner ainda vê o servidor como em execução. Enquanto o servidor dorme, o supervisor:

- responde à lista de servidores com o último status do servidor, que aparece online e sem ninguém;
- inicia o servidor quando um jogador entra. Ele espera na tela de login até o servidor ficar pronto: menos de um segundo em um mundo plano pequeno, e o tempo que o servidor costuma levar para iniciar em um mundo maior;
- inicia o servidor quando algo é digitado no console, que então é executado, e com SIGUSR2;
- termina com status 0 ao receber SIGTERM, SIGINT ou SIGHUP.

Ver o servidor na lista de servidores não o acorda, nem uma verificação de saúde que só se conecta. Qualquer login acorda, inclusive o de um bot ou de um jogador que não está na lista de permissões.

Antes de ativar:

- **O mundo fica parado.** Nada cresce nem se move, como quando o servidor está pausado.
- **Os plugins também param.** Eles são descarregados quando o servidor dorme e carregados de novo quando ele acorda, então não fazem nada nesse intervalo, e o servidor não procura atualizações. Se um plugin muda o que a lista de servidores mostra, aparece a última resposta que ele deu sem ninguém online.
- **O RCON, o query, o servidor de gerenciamento e `agent-tools` precisam estar desativados**, pois nada responderia a eles. Com um deles ativado, o servidor continua acordado e avisa no log. O mesmo vale quando um plugin tem uma porta TCP aberta, para um mapa web ou para votos.
- **Nenhum plugin pode ter [páginas web](plugins/web-pages.md)**, pois nada responderia por elas. Enquanto algum tiver, o servidor continua acordado e avisa no log. `plugin-web=false` as desativa.
- **O supervisor precisa segurar as conexões**: Linux ou macOS, com `crash-guard` e `crash-keep-players` ativados e `record-inputs` desativado. Fora disso, o servidor continua acordado e avisa no log.
- Um comando digitado enquanto o servidor salva para dormir se perde. O `stop` não.
- O servidor não dorme enquanto procura ou baixa uma atualização. Se 10 minutos depois de começar a parar ele ainda não tiver terminado, o supervisor o encerra à força e o inicia de novo, como depois de um [crash](#when-the-server-crashes). `crash-hang-seconds=0` desativa esse limite.

As duas configurações ficam no calcite.properties e são lidas quando o servidor inicia:

| Configuração | Padrão | O que faz |
| --- | --- | --- |
| `deep-sleep` | `false` | `true` desliga o servidor enquanto ninguém está online e o inicia de novo quando alguém entra |
| `deep-sleep-after-seconds` | 60 | Quantos segundos sem ninguém online até o servidor dormir, no mínimo 1 |
