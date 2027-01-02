---
title: O console
description: Estilos do console, dashboard, comandos e arquivos de log.
---

# O console

O console do Calcite funciona como o do vanilla, então painéis e wrappers que leem as linhas do vanilla também leem as do Calcite. Em um terminal, ele pode ter o visual do Calcite.

## Dois estilos {#two-styles}

`console-style` em `calcite.properties` escolhe um:

- **`auto`**, o padrão: o visual próprio do Calcite em um terminal e as linhas exatas do vanilla em um arquivo, em um pipe ou sob um painel de hospedagem (como Pterodactyl ou Pelican, detectados por `P_SERVER_UUID`). Painéis e wrappers como Pterodactyl, Pelican, AMP e Crafty leem linhas como `Done (...)! For help`.
- **`calcite`** ou **`vanilla`**: sempre aquele estilo.

`logs/latest.log` sempre tem as linhas do vanilla.

`Done (...)! For help` aparece quando os jogadores já podem entrar. Com plugins, isso acontece depois que eles terminam de se preparar. O tempo indicado é contado a partir de `Preparing level`, portanto inclui os plugins.

O visual do Calcite começa com o cartão quando o servidor fica pronto, no lugar das linhas do vanilla de `Starting minecraft server version` até `Done`. Depois dele, cada linha tem a hora, um símbolo do que aconteceu e o texto: `→` para um jogador entrando, `←` para um saindo ou barrado, `▲` para um aviso e `×` para um erro. Linhas que não dizem nada de novo a quem administra o servidor, como `Loading properties`, não aparecem. `NO_COLOR` desliga as cores e mantém o layout.

## O dashboard {#the-dashboard}

`console-dashboard=bottom` ou `top` fixa uma barra nessa borda do terminal, redesenhada uma vez por segundo, enquanto o log rola:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** é o número de ticks por segundo nos últimos 100 ticks, e **MSPT** é a média de milissegundos que eles levaram. O TPS fica âmbar abaixo de 19.5 e vermelho abaixo de 15; o MSPT fica âmbar acima de 40 e vermelho acima de 50.
- **CPU** é a fatia de todos os processadores que o processo usou no último segundo, e **RAM** é quanto ele ocupa do que pode usar: a memória da máquina ou o limite de um contêiner.
- **Players**, os **chunks** na visão deles e há quanto tempo o servidor está **up**.
- Com plugins ativos, quantos são e os milissegundos que eles levam por tick, em âmbar a partir de 20 e em vermelho a partir de 40. Enquanto o `pregen` roda, quanto dele já foi feito e os chunks por segundo.

A CPU fica âmbar a partir de 80% e vermelha a partir de 95%, e a RAM a partir de 80% e 90% do que pode usar. Em um terminal estreito demais para uma linha só, a barra ocupa duas.

Os comandos são digitados ao lado da barra, depois do `›`, com as teclas de um shell: setas, Home e End, Ctrl+Esquerda e Ctrl+Direita para pular de palavra em palavra, cima e baixo para os comandos digitados antes, e Ctrl+A, E, U, K e W como em um shell. Ctrl+C para o servidor, e um segundo Ctrl+C o encerra na hora.

A barra só é desenhada em um terminal que informa o tamanho e aceita entrada bruta, nunca em um arquivo, um pipe ou um painel, que recebem o log simples.

## Comandos {#commands}

O console aceita o que um console do vanilla aceita, entre os ticks, então o `stop` de um painel funciona. Todo comando que um servidor dedicado do vanilla tem roda, lido da própria árvore de comandos do vanilla, com os mesmos argumentos, erros, respostas e resultados, tanto no console quanto para os jogadores, conforme o nível de permissão. O que ele não conhece recebe a resposta do vanilla.

Onde o Calcite é diferente:

- **`locate`** encontra a estrutura, o bioma ou o ponto de interesse mais próximo em qualquer lugar, e na dimensão que o tiver, enquanto o do vanilla para no primeiro que encontra ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). Uma busca longa responde quando termina, sem segurar o tick.
- **`jfr`** falha como em uma JVM sem o Flight Recorder, já que o Calcite não é uma JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` e `debug` gravam o que o Calcite consegue.
- **`test`** roda testes de função e testes baseados em blocos, os dois tipos do vanilla. Um teste de qualquer outro tipo falha como um que o Calcite ainda não roda.
- **`version`** termina com uma linha sobre a build do Calcite: a versão publicada ou que é uma build de desenvolvimento, o commit e a plataforma.

Os comandos próprios do Calcite vêm depois dos do vanilla. `gmc` e os outros atalhos de modo de jogo, `flyspeed`, `dimension`, `language`, `tps`, `mspt` e `health` exigem nível de permissão 2, `profile` exige nível 3, e `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` e `plugin` exigem nível 4:

| Comando | O que faz |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Atalhos para `gamemode creative`, `survival`, `adventure` e `spectator` |
| `tps` | TPS ao vivo (5 s, 10 s, 1 min, 5 min e 15 min), MSPT em 10 s, CPU e RAM |
| `mspt` | Percentis da duração dos ticks (média, p50, p95, p99 e máximo) em 10 s, 1 min e 5 min, e as fases que mais tomam tempo |
| `health` | Estado do servidor: TPS, MSPT, CPU, RAM, contagens por dimensão, filas de trabalho e picos |
| `profile ...` | Profiler embutido: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray`, `monitor` ([Analisar o lag do servidor](profiling.md)) |
| `diag [full]` | Grava um único arquivo com o necessário para investigar um problema: a versão, a máquina, as configurações, os ticks, os últimos crash reports, o fim do log e um perfil ([Um arquivo para entregar](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Gera uma área com antecedência ([Como pré-gerar chunks](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Reinicia o servidor, mantendo os jogadores conectados quando dá. Só o console pode usar `restart into`, e o RCON com `restart-into-from-rcon=true` ([Reinícios sem queda](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Instala a build mais nova para a mesma versão do Minecraft, diz se há uma ou volta para a build anterior ([Atualizações e upgrades](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Diz se o servidor acompanha as nightlies ou as versões estáveis, ou troca isso |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Passa para uma versão mais nova do Minecraft ou lista as mais novas ([Atualizações e upgrades](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Lista o que derrubou o servidor e fica fora do mundo, ou deixa uma coisa voltar ([Quarentena](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Lista os agentes de IA que podem usar o servidor, dá uma chave a um deles ou a retira ([Agentes de IA](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Lista os momentos salvos do servidor, salva um, volta a um ou apaga um ([Momentos](configuration.md#moments)) |
| `plugin ...` | Encontra, instala, atualiza, remove e recarrega plugins ([Instalar plugins](installing-plugins.md)) |
| `flyspeed [<speed>]` | A velocidade de voo de um jogador, como múltiplo da do vanilla, até 1,000, para testes. Enquanto ele voa, a distância que um movimento pode percorrer antes de ser considerado rápido demais cresce junto, então um voo rápido não é puxado de volta |
| `dimension <dimension> [<player>]` | Leva um jogador para outra dimensão, para testes |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Mostra ou troca o idioma dos comandos e avisos do Calcite (no console, muda também a interface do console e os logs do Calcite) |

Um plugin feito para o Paper pode tomar o nome de um destes, como `/health`, assim como faria lá. O log avisa uma vez quando ele inicia. O do próprio Calcite passa a ser `/calcite:health`. Esse nome sempre funciona, então use-o em scripts.

## No chat {#in-chat}

Quando um jogador usa um dos comandos do Calcite, a resposta aparece ao lado de uma borda colorida, então fica claro onde ela começa e termina. A cor mostra como foi:

| Borda | Significado | Exemplo |
| --- | --- | --- |
| Azul | Uma resposta, uma configuração que você mudou ou algo que começou | `tps`, `flyspeed` ou uma página da loja de plugins |
| Verde | Está feito, ou não havia mais nada a fazer | Um backup foi salvo, ou você já tem a build mais recente |
| Amarelo | Está esperando você, ou saiu diferente do que você pediu | Uma build nova ou um plugin que espera uma reinicialização |
| Vermelho | Não foi feito, e por quê | Um download que falhou |

Enquanto o servidor verifica ou baixa algo, ele avisa acima da hotbar. Quando começa a baixar uma build nova ou a fazer um backup, ele avisa no chat também. Passe o mouse sobre o nome de um plugin ou um texto cortado para ver o resto, e clique nas palavras entre colchetes, como `[Instalar]`, para continuar. O console, o RCON e os blocos de comando recebem as mesmas respostas como texto simples.

## Logs {#logs}

Cada linha vai para o console e para `logs/latest.log`, no padrão da Mojang, `[12:04:31] [Server thread/INFO]: ...`, e o arquivo é rotacionado como o do vanilla: ao iniciar e na primeira linha de cada dia, para `logs/<day>-<N>.log.gz`, com no máximo sete por dia. O arquivo é escrito, rotacionado e comprimido fora da thread do servidor, então um disco lento nunca segura um tick.
