---
title: Analisar o lag do servidor
description: Veja o que causa lag em um servidor de Minecraft com o profiler embutido do Calcite. O que /tps, /mspt, /health e /profile mostram, o relatório no navegador e o perf no Linux.
---

# Analisar o lag do servidor

Para encontrar e corrigir o lag passo a passo, comece por [Como tirar o lag do servidor](lag.md). Esta página tem todos os comandos e explica o que há em um relatório.

O Calcite vem com um profiler embutido, um gravador de picos de lag sempre ligado, comandos de desempenho ao vivo e um visualizador web em [calcitemc.com/profile](https://calcitemc.com/profile). Funciona no Linux, no Windows e no macOS, sem permissões extras nem acesso ao shell.

## Comandos ao vivo {#live-commands}

| Comando | Nível | O que mostra |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | TPS recente (5 s, 10 s, 1 min, 5 min e 15 min), mediana, p95 e máximo do MSPT em 10 s, CPU e RAM do processo e, se houver plugins carregados, o tempo deles por tick |
| `/mspt` | 2 (gamemaster) | Duração dos ticks (média, p50, p95, p99 e máximo) em 10 s, 1 min e 5 min, as fases que mais tomam tempo, a parte do tick usada pelos plugins, os três plugins mais lentos e a parte do anti-xray quando ele está ligado |
| `/health` | 2 (gamemaster) | Estado completo: TPS, MSPT, CPU, RAM, chunks carregados e em tick, entidades, entidades de bloco, filas de trabalho, picos de lag recentes, e os plugins carregados e desativados, o tempo deles por tick, as falhas e o heap; com o anti-xray ligado, também as camadas, o tempo por tick dentro e fora da thread do servidor e a memória dele |
| `/profile ...` | 3 (admin) | Profiler embutido para uma análise mais profunda, e visualização dos picos de lag |

## Profiler embutido {#built-in-profiler}

Inicie uma gravação no chat ou no console:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

`start` aceita uma duração opcional, como `30s` ou `2m`, depois da qual a gravação para sozinha, e `--share` ou `--local`, que o `stop` pode mudar. Sem duração, ela roda até `/profile stop`. `/profile stop --private` envia sem compartilhar, não importa o que o `start` tenha dito.

Enquanto roda, o Calcite mede cada fase do tick por dimensão (entre ticks, tarefas agendadas, funções de datapacks, ticks de bloco e de fluido, subfases do tick de chunks, eventos de bloco, entidades, entidades de bloco, rede e persistência), cada tipo de entidade e de entidade de bloco que roda ticks, os pontos mais pesados por chunk, as funções de datapacks, o tempo de cada plugin por handler e o tempo do anti-xray por parte.

Ele também mede os passos que preenchem o resto de um tick, como a vez dos plugins e as verificações com os serviços da Mojang, e os passos mais longos dentro das fases, como o salvamento e o envio de chunks. No Linux, o relatório também traz por quanto tempo a thread de ticks rodou e por quanto tempo ela esperou um processador em cada tick, e quantas vezes o servidor esgotou sua cota de CPU, se tiver uma. Se um tick lento passou a maior parte do tempo esperando, faltou CPU na máquina ou o servidor tinha esgotado sua cota. Se ele não rodou nem esperou, foi um disco ou outra thread que o segurou, ou o host de um servidor virtual ficou com esse tempo. O relatório traz o máximo que o host pode ter tirado de um tick assim. O visualizador diz qual foi a causa em cada tick lento em que as medições deixam isso claro, e lista os passos mais longos do tick. Tudo isso acrescenta cerca de 0,01 ms a cada tick enquanto um perfil roda, ou 0,03 ms com uma cota de CPU.

O relatório também traz o que as outras threads do servidor fizeram. De cada grupo de threads, como as que geram chunks ou gravam arquivos de região, ele diz quantas threads havia e, em alguns, quanto trabalho o grupo tinha no fim de cada tick. No Linux, ele também diz que parte do tempo elas ficaram ocupadas e que parte esperaram um processador. Mostra também quantos chunks o servidor tinha pedido que ainda não estavam prontos. O relatório traz ainda o que a própria thread de ticks esperou, como um chunk de que precisava na hora ou arquivos sendo gravados no disco, quantas vezes e por quanto tempo. O visualizador mostra uma espera dessas em um tick lento quando ela foi pelo menos um décimo do tick. No Linux, as threads são lidas a cada 10 segundos, o que leva cerca de 0,5 ms com 60 threads. Nenhum tick do relatório fica mais longo por isso. O relatório também conta os chunks lidos, gerados, iluminados, salvos e enviados em cada tick, e quanto desse trabalho restava ao fim do tick. O visualizador mostra os totais e o que cada tick lento fez.

A cada 5 segundos, aproximadamente, o relatório anota quantos chunks, entidades, entidades de bloco ativas e jogadores existem e quanta memória o servidor usa, com a parte ocupada pelos chunks carregados, plugins, anti-xray e arquivos mapeados na memória. Para um plugin, é o máximo que ele usou desde que foi carregado. Em um perfil longo, isso é feito com menos frequência. Ele conta quantas vezes os arquivos de região e o diário de resgate foram forçados ao disco e quanto tempo isso levou. No Linux, também traz o que o servidor leu do disco e gravou nele, suas faltas de página e quantas vezes suas threads tiveram que ceder um processador. Quando o tempo das entidades, das entidades de bloco, dos chunks ou da rede, ou a memória, cresce pelo menos um quarto a mais do que a quantidade daquilo a que se refere, o visualizador mostra isso entre as descobertas. Para isso é preciso um perfil de cerca de 40 segundos ou mais.

Ele também conta os pacotes enviados e recebidos: quantos houve de cada tipo, o tamanho antes da compressão e, nos enviados, também depois dela, e quanto receberam os jogadores com mais dados, até 100 deles. Os jogadores são apenas números, na ordem em que o perfil os encontrou, e quem entra de novo recebe um número novo. O relatório traz ainda o tempo gasto codificando e comprimindo pacotes em todas as threads e o tempo que a thread de ticks levou para entregá-los à rede. Um jogador em outra versão do jogo, aceito por um plugin, usa tipos de pacote que o servidor não conhece, e por isso eles aparecem como desconhecidos.

Ao parar:

- O relatório completo é salvo localmente em `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Ao lado fica um arquivo com o mesmo nome que termina em `.txt` e diz em texto simples o que consumiu o tempo, para um agente de IA ou para quem prefere ler a abrir o visualizador.
- A menos que você passe `--local` ou defina `profile-upload=false` em `calcite.properties`, o Calcite envia uma cópia comprimida com gzip em segundo plano (sem nunca bloquear um tick) para `profile-url` (por padrão, `https://calcitemc.com`) e mostra um link clicável.
- Por padrão, os perfis enviados são **temporários**: qualquer pessoa com a URL aleatória pode ler o link enquanto ele está aberto (por até 2 horas), e a primeira aba do navegador que o abre é dona da sessão e a apaga 15 segundos depois de ser fechada. Um link que ninguém abre é apagado depois de 15 minutos. Clique em **Compartilhar por 24 horas** no visualizador (ou rode `/profile stop --share`) para criar um link que qualquer pessoa pode ler e que dura 24 horas.
- Os perfis nunca incluem nomes de jogadores, UUIDs nem endereços IP. Eles incluem coordenadas de chunks movimentados, IDs de dimensões, IDs de funções de datapacks, dados de sistema, CPU e RAM e o commit do servidor.
- Eles também dizem com o que o servidor rodou: sua compilação, com o commit, a branch e se havia alterações locais, o nome do processador, se ele detectou que estava em um contêiner, quantas threads cada grupo tem, e as configurações e regras do jogo que afetam a velocidade. Nenhuma configuração que contenha texto livre, um caminho, um endereço ou uma porta é incluída, nem o nome do mundo. Os pacotes de dados do vanilla aparecem pelo nome, e os outros são apenas contados.

Outros subcomandos de `/profile`:

| Subcomando | O que faz |
| --- | --- |
| `/profile status` | Tempo decorrido e ticks capturados |
| `/profile cancel` | Descarta a gravação em andamento sem salvar nem enviar |
| `/profile spikes` | Lista os picos de lag recentes capturados automaticamente pelo gravador, que está sempre ligado (ticks de `profile-spike-ms` ou mais, 50 ms por padrão) |
| `/profile entities` | Contagem ao vivo de entidades e de entidades de bloco ativas, por tipo e dimensão |
| `/profile chunks` | Os chunks carregados mais densos, com coordenadas clicáveis para `/tp` |
| `/profile plugins` | O tempo por tick de cada plugin, as chamadas, a duração média e a da mais longa, os estouros de orçamento, as falhas, o heap e os handlers que mais tomaram tempo; enquanto um perfil roda, o que cada um fez desde que ele começou |
| `/profile xray` | O tempo do anti-xray por parte e onde cada parte roda, o que ele contou e a memória dele; enquanto um perfil roda, desde que ele começou, senão desde que o servidor iniciou |
| `/profile monitor [ms\|stop]` | Mostra no chat ou no console, conforme acontecem, os ticks lentos acima de `ms` (50 por padrão), no máximo um por segundo |

Quando `chunks` é a fase mais demorada de um tick lento, `/profile spikes` e `/profile monitor` mostram entre parênteses qual parte dessa fase levou mais tempo. O relatório de `/diag` e o arquivo `debug/snapshots/stall-<time>.txt` também mostram o nome e a duração dessa parte. Esse tempo já está incluído no total de `chunks` de todas as dimensões. Por exemplo, `chunk_unload` mede o descarregamento de chunks. `tick_and_events` cobre o intervalo entre a atualização dos tickets e o envio das mudanças, incluindo o processamento dos ticks de chunks, dos itens soltos e dos eventos.

O `/perf start|stop` do vanilla usa o mesmo profiler e escreve a análise hierárquica completa em `server/profiling.txt` e `server/profile.json`, dentro de `debug/profiling/*.zip` (que pode ser arrastado direto para `calcitemc.com/profile`).

## Um arquivo para entregar {#a-file-to-hand-over}

Quando um servidor está com lag, trava ou crashou, o `/diag` grava um único arquivo de texto para quem for investigar. Ele exige nível de permissão 4 e também funciona pelo console. O comando perfila o servidor por 10 segundos, grava `debug/diag/diag-<time>.txt` na pasta do servidor e diz qual parte dos ticks demorou mais. Nada é enviado.

O arquivo contém:

- a versão, a máquina, a memória, as threads e as configurações e regras de jogo que um perfil inclui
- os tempos dos ticks, os últimos picos de lag, as entidades e os chunks mais movimentados com suas coordenadas, e o tempo de cada plugin
- os três últimos crash reports dos últimos 30 dias
- os três últimos snapshots de um tick longo dos últimos 30 dias
- os últimos avisos e erros do log, até 500 linhas, e os do log anterior se o servidor iniciou há menos de meia hora
- o que o perfil diz, em texto simples
- o perfil, que abre no visualizador se você salvar essa parte em um arquivo separado

Se já houver outro perfilamento rodando, o arquivo é gravado na hora, sem perfil.

Ele não inclui nomes, UUIDs nem endereços dos jogadores, chat, comandos, a semente do mundo nem caminhos fora da pasta do servidor. Do log, ele mostra só as linhas que o Calcite sabe que podem ser compartilhadas. Qualquer outro aviso, como o de um plugin, aparece com o horário e com `[left out]` no lugar do texto, para você encontrá-lo no log do próprio servidor. Quando uma linha repete uma configuração que não é compartilhada, como uma senha, aparece `[setting]`. Leia o arquivo antes de compartilhar.

O `/diag full` mantém todas as linhas do log, com os nomes, os endereços, o chat, os comandos e os caminhos que houver nelas. A semente e o que as configurações contêm continuam de fora.

## Plugins {#plugins}

Toda chamada a um plugin é cronometrada, sempre, com ou sem um perfil em andamento. O tempo de um plugin é só o dele: quando o handler chama o serviço de outro plugin, o tempo do serviço vai para a linha do provedor, não para a de quem chamou. Isso difere de `plugin-tick-budget-ms`, que cobra de quem chama o tempo dos serviços que ele espera, já que foi ele que decidiu chamá-los. Etapas em threads de trabalho, como a geração do mundo, rodam fora do tick e são contadas à parte.

Cada plugin mantém uma linha por handler (`on_load`, `command`, `task`, cada evento e o resto) com chamadas, tempo, chamada mais longa, estouros de orçamento e falhas. O tempo por tick é uma média móvel de mais ou menos o último minuto.

O heap de um plugin, que `/health`, `/profile plugins`, o relatório de um perfil e `calcite:plugins` mostram, é a maior quantidade de memória que ele ocupou de uma vez. O heap de um plugin nativo é esvaziado quando cada chamada retorna, então é o máximo que uma única chamada ocupou desde que o plugin carregou, incluindo os heaps temporários das etapas de geração de mundo. O de um plugin WASM é o máximo que a memória dele ocupou desde que ele carregou, mesmo que depois uma falha tenha dado a ele uma instância nova. `/health` soma os heaps dos plugins, então o total pode ser maior do que o que eles ocuparam ao mesmo tempo.

- Um pico de lag ou uma linha de `/profile monitor` aponta o plugin que mais tomou tempo naquele tick e seu handler mais lento, quando os plugins tomaram parte dele.
- O relatório de um perfil traz uma lista `plugins` com as linhas de cada plugin durante a gravação, entre elas o tempo, os estouros de orçamento e as falhas das etapas em threads de trabalho, e o tempo de plugins de cada tick e de cada pico. No resumo, `plugin_ns` é o tempo de plugins dentro dos ticks e `plugin_between_ns` o tempo entre eles, como os eventos dos pacotes dos jogadores; os dois somam o tempo das linhas.
- Uma [recarga ao vivo](../plugins/reloading.md) mantém as linhas de um plugin, então o tempo dele conta nas duas versões, e `on_reload` tem uma linha própria.
- A barra do console mostra quantos plugins estão ativos e o tempo deles por tick.
- Com `enable-query`, a consulta completa lista os plugins ativos e suas versões, como o Bukkit faz. `query-plugins=false` no `calcite.properties` não lista nenhum, como o vanilla.
- O servidor de gerenciamento responde a `calcite:plugins` com as linhas de cada plugin em JSON, incluindo as etapas em threads de trabalho e os métodos RPC de gerenciamento que ele registrou. `rpc.discover` não o lista, então o documento continua igual ao do vanilla.

## Anti-xray {#anti-xray}

Com o anti-xray ligado, o tempo dele é medido sempre, haja ou não um perfil em andamento, em dez partes. Cada parte roda em um de três lugares, e só um deles pode deixar o servidor lento:

| Onde | Partes | Pode deixar os ticks lentos? |
| --- | --- | --- |
| Thread do tick | `rays` (resultados da linha de visão recolhidos e avisados das mudanças), `sight` (blocos ocultos mostrados quando os jogadores passam a vê-los), `far` (seções distantes mostradas), `keep` (pacotes de revelação guardados), `block_changes` (a linha de visão avisada de mudanças de blocos), `repair` (blocos ocultos que uma mudança descobriu, enviados, e minérios falsos que ela desfez) | Sim. Esse tempo fica dentro do tick, principalmente nas fases de rede e de chunks |
| Threads de raios | `watch` (os raios da linha de visão), `reach` (as seções distantes dela) | Não, rodam ao lado do tick |
| Escritores de chunks | `writer` (blocos ocultados ao escrever os pacotes de chunk), `decoys` (os minérios falsos neles) | Não, rodam ao lado do tick, nas mesmas threads que escrevem todos os pacotes de chunk |

- `/mspt` mostra a fatia do trabalho da thread do tick que fica com o anti-xray em 10 s, 1 min e 5 min, e o tempo dele por tick nas threads de raios e nos escritores de chunks.
- `/health` mostra as camadas, o tempo por tick em cada lugar no último minuto e a memória que ele ocupa agora, com um botão para `/profile xray`.
- Uma linha de pico de lag ou de `/profile monitor` cita o anti-xray e a parte mais lenta dele quando ele levou um décimo daquele tick ou mais.
- O relatório de um perfil tem uma seção `hide_ores`: o modo e as camadas; o tempo na thread do tick no total, por tick, como fatia do trabalho dos ticks e no tick mais lento; o tempo nas threads de raios e nos escritores de chunks; o tempo, os ticks e o máximo de cada parte; o que ele contou durante a gravação; e a memória agora e o máximo desde que o servidor iniciou. O resumo tem `xray_ns`, `xray_share` e `xray_off_tick_ns`, cada tick o seu `xray_ns` e cada pico o seu `xray_ns`, `xray_part` e `xray_part_ns`. A árvore põe as partes que rodam no envio de chunks sob esse passo da fase de rede, `send_chunks`, como `hide_ores`.
- O que ele conta: os chunks enviados escondendo blocos, os blocos enviados como outro e os minérios falsos enviados com eles; os passos da linha de visão, as linhas testadas, os passos cortados pelo orçamento de tempo e as varreduras das seções distantes; os blocos que mostrou e escondeu de novo, as seções que mostrou de uma vez, as entidades de bloco que enviou e os bytes delas; as mudanças mostradas um tick atrasadas; e quantas vezes respondeu a um cliente que perguntava por um bloco oculto para ele, e quantas dessas foram limitadas.
- A memória: as vigílias e seções distantes da linha de visão, o terreno que os raios leem, os caches de revelação de cada nível e os pacotes de chunk que eles guardam, com o máximo de cada um, e quantos blocos que o chunk escondia foram mostrados aos jogadores.
- Com o anti-xray desligado, nada disso é medido nem mostrado, e um perfil não tem seção `hide_ores`.
- Nenhuma linha cita um jogador. As contagens e os tempos são totais.

## Profiling de replays e comparações A/B {#replay-profiling-and-ab-diffs}

O modo de replay determinístico do Calcite pode rodar com o profiler embutido:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Arraste `before.calcite-profile.json` para `calcitemc.com/profile` e clique em **Comparar com um arquivo** com `after.calcite-profile.json` para ver as diferenças exatas por fase e por entidade com as mesmas entradas. O conteúdo em texto simples fica ao lado, em `before.calcite-profile.txt` e `after.calcite-profile.txt`.

## Avisos de sobrecarga {#overload-warnings}

Assim como no vanilla, o Calcite emite um aviso quando o loop de ticks atrasa mais de `1 s + 20 * step` (2 s a 20 TPS) e pelo menos `10 s + 100 * step` de tempo de jogo (15 s, ou 300 ticks a 20 TPS) se passaram desde o aviso anterior. `logs/latest.log` e `console-style=vanilla` mantêm a linha exata do vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Por causa dessa janela de 300 ticks, uma sobrecarga contínua relata o atraso acumulado na janela inteira, e não uma travada única: com média de 85 ms/tick, 300 ticks levam cerca de 25,5 s de tempo real enquanto avançam 15 s de tempo de jogo, gerando um aviso de ~10.500 ms (~210 ticks) a cada ~25 s. Em `console-style=calcite`, o aviso mostra a duração da janela e o tempo médio por tick diretamente (por exemplo, `10500 ms de atraso acumulado nos últimos 25 s (média 85 ms/tick), pulando 210 ticks`). Use `/mspt` ou `/profile spikes` para diferenciar sobrecarga contínua de travadas isoladas.

O aviso também diz o que tomou o tempo: a parte do tick que mais demorou enquanto o servidor se atrasava e sua porcentagem, o tick mais longo, os chunks carregados e a memória que o servidor usa. A parte e o tick mais longo são dos últimos 600 ticks, no máximo. Em `logs/latest.log` e com `console-style=vanilla`, isso é uma linha própria logo depois da linha do vanilla, por exemplo `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Com `console-style=calcite`, fica no fim da mesma linha. `The delay came between two ticks` significa que a maior parte do atraso aconteceu enquanto nenhum tick rodava, por exemplo porque a máquina estava pausada.

Quando um tick leva 5 segundos ou mais e o servidor sai dele, o Calcite também grava `debug/snapshots/stall-<time>.txt` e avisa no log. O arquivo tem o tempo de cada parte desse tick e dos 100 anteriores, tirado do gravador que está sempre ligado, então não é preciso provocar o problema de novo com um perfil rodando. No máximo um é gravado por minuto, e os cinco mais recentes são mantidos. Um tick do qual o servidor nunca sai fica no crash report do watchdog.

## Profiling nativo de CPU com o `perf` do Linux {#native-cpu-profiling-with-linux-perf}

As builds nightly para Linux mantêm o frame pointer de cada função, então o `perf record -g` acompanha a pilha de chamadas inteira de cada amostra, e, como não são stripped, o perf consegue dar nome a cada função. Os frame pointers não custam tempo mensurável: seis replays da mesma sessão gravada levaram de 8.7 a 10.4 segundos com eles e de 9.2 a 10.6 segundos sem eles.

### A thread do servidor {#the-server-thread}

Os ticks rodam na primeira thread do processo, cujo id é o do processo. O comando abaixo amostra essa thread 499 vezes por segundo durante 15 segundos:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-p` no lugar de `-t` amostra todas as threads, inclusive as dos workers do gerador de chunks e as da rede. Rode `tick query` ou `tps` no console enquanto ele grava.

Para ler o resultado:

| Comando | Mostra |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | A fatia das amostras em cada função e no que ela chama |
| `perf report -i calcite.data --no-children --sort symbol -g none` | A fatia no código próprio de cada função |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | As pilhas que levaram a `NAME` |

O nome de uma função é o caminho do módulo e o nome dela, unidos por `__`: `server_level__Level__structure_starts_at` é `Level.structure_starts_at` em `src/server/level.calx`.

### Não use `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` copia no máximo 64 KB da pilha a cada amostra e desenrola a partir dessa cópia. Algumas das funções pelas quais todo tick passa guardam mais que isso na pilha (`Network.tick_level` guarda 150 KB), então as pilhas delas terminam um ou dois frames acima da amostra. Já o `-g` segue os frame pointers.

### No Docker {#in-docker}

Para usar o perf dentro de um contêiner, é preciso iniciá-lo com `--cap-add PERFMON`. O perf no host também consegue amostrar o servidor, pelo id de processo que o host enxerga.

### Sua própria build {#your-own-build}

`CALX_PROFILE=1` mantém os frame pointers em uma build feita a partir do código-fonte:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

As builds para Windows não precisam deles: os profilers no Windows desenrolam a pilha a partir das tabelas que todo programa x64 tem.
