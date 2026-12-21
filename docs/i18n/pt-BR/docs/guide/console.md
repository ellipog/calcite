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

Os comandos são digitados ao lado da barra, depois do `›`, com as teclas de um shell: setas, Home e End, Ctrl+Esquerda e Ctrl+Direita para pular de palavra em palavra, cima e baixo para os comandos digitados antes. Ctrl+C para o servidor, e um segundo Ctrl+C o encerra na hora.

A barra só é desenhada em um terminal que informa o tamanho e aceita entrada bruta, nunca em um arquivo, um pipe ou um painel, que recebem o log simples.

## Comandos {#commands}

O console aceita o que um console do vanilla aceita, entre os ticks, então o `stop` de um painel funciona. Todo comando que um servidor dedicado do vanilla tem roda, lido da própria árvore de comandos do vanilla, com os mesmos argumentos, erros, respostas e resultados, tanto no console quanto para os jogadores, conforme o nível de permissão. O que ele não conhece recebe a resposta do vanilla.

Onde o Calcite é diferente:

- **`locate`** encontra a estrutura, o bioma ou o ponto de interesse mais próximo em qualquer lugar, e na dimensão que o tiver, enquanto o do vanilla para no primeiro que encontra ([locate structure](../../rig/differences/locate-nearest.md), [locate biome](../../rig/differences/locate-biome-nearest.md), [locate poi](../../rig/differences/locate-poi-anywhere.md)). Uma busca longa responde quando termina, sem segurar o tick.
- **`jfr`** falha como em uma JVM sem o Flight Recorder, já que o Calcite não é uma JVM ([jfr](../../rig/differences/no-flight-recorder.md)). `perf` e `debug` gravam o que o Calcite consegue.
- **`test`** roda testes de função. Os testes baseados em blocos falham como testes que o Calcite ainda não roda (CAL-376).
- **`version`** termina com uma linha sobre a build do Calcite: a versão publicada ou que é uma build de desenvolvimento, o commit e a plataforma.

Os comandos próprios do Calcite vêm depois dos do vanilla:

| Comando | O que faz |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Atalhos para `gamemode creative`, `survival`, `adventure` e `spectator` |
| `pregen ...` | Gera uma área com antecedência ([Pré-geração de chunks](../pregen.md)) |
| `flyspeed [<speed>]` | A velocidade de voo de um jogador, como múltiplo da do vanilla, até 1,000, para testes. Enquanto ele voa, a distância que um movimento pode percorrer antes de ser considerado rápido demais cresce junto, então um voo rápido não é puxado de volta |
| `dimension <dimension> [<player>]` | Leva um jogador para outra dimensão, para testes |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv]` | Mostra ou troca o idioma dos comandos e avisos do Calcite (no console, muda também a interface do console e os logs do Calcite) |

## Logs {#logs}

Cada linha vai para o console e para `logs/latest.log`, no padrão da Mojang, `[12:04:31] [Server thread/INFO]: ...`, e o arquivo é rotacionado como o do vanilla: ao iniciar e na primeira linha de cada dia, para `logs/<day>-<N>.log.gz`, com no máximo sete por dia. O arquivo é escrito, rotacionado e comprimido fora da thread do servidor, então um disco lento nunca segura um tick.
