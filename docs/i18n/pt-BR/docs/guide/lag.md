---
title: Como tirar o lag do servidor
description: Descubra com /tps e /profile o que causa lag no seu servidor de Minecraft e corrija, sejam mobs, farms, plugins, terreno novo ou a máquina.
---

# Como tirar o lag do servidor

Um servidor de Minecraft roda 20 ticks por segundo (TPS), então cada tick tem 50 milissegundos. Quando os ticks demoram mais, os mobs, as plantações e a redstone ficam mais lentos para todos. O `/profile` grava os ticks e mostra o que consome o tempo.

Os comandos deste guia funcionam no chat e, sem a `/`, no console do servidor. No chat, `/tps` precisa do nível de permissão 2 e `/profile` do nível 3. Quem você tornou operador com `op` tem o nível 4.

## 1. Confira se é o servidor {#1-check-that-its-the-server}

Use `/tps` enquanto há lag:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT é quantos milissegundos um tick leva.

| O que aparece | O que significa |
| --- | --- |
| TPS em 20 e o MSPT mais alto abaixo de 50 | O servidor está dando conta. Se um jogador ainda tem lag, confira a conexão ou o computador dele. |
| TPS em 20 ou perto disso e o MSPT mais alto muito acima de 50 | Alguns ticks são lentos, e os jogadores notam travadas curtas. |
| TPS abaixo de 20 | O servidor não está dando conta. |

## 2. Grave um perfil {#2-record-a-profile}

1. Enquanto há lag, use `/profile start 60s`.
2. Depois de um minuto, ele para sozinho e dá um link.
3. Abra o link e leia **Descobertas**, perto do topo. As causas mais importantes estão ali, com quanto de cada tick elas consomem.

Se o lag vai e volta, use `/profile spikes`. Ele lista os últimos ticks lentos e o que consumiu o tempo em cada um, e o servidor sempre os grava. `/profile monitor` mostra os ticks lentos na hora em que acontecem, até você usar `/profile monitor stop`.

O relatório é enviado para calcitemc.com e apagado depois que você o fecha. Para mostrá-lo a outra pessoa, clique em **Compartilhar por 24 horas**. Para não enviar nada, use `/profile start 60s --local` e solte o arquivo indicado em [calcitemc.com/profile](https://calcitemc.com/pt/profile). [Profiler embutido](profiling.md#built-in-profiler) explica o que há em um relatório.

## 3. Corrija o que ele encontrou {#3-fix-what-it-found}

### Mobs ou itens demais {#too-many-mobs-or-items}

Descobertas diz algo como “Entidades: 98% do trabalho dos ticks” ou “villager usa 464,81 ms por tick”. “O chunk (1, 0) em … consome muito tempo” mostra o lugar, com um comando que leva você até lá.

- `/profile entities` conta cada tipo de mob e de item.
- `/profile chunks` lista os chunks mais cheios. Clique nas coordenadas de um deles para se teleportar.

Mantenha menos animais e aldeões no mesmo lugar. `/kill @e[type=minecraft:item]` remove todos os itens caídos nos chunks carregados. O mesmo vale para um mob, como `minecraft:villager`, mas isso também leva os que têm nome, e não dá para desfazer.

Os números acima são de um teste com 2.500 aldeões em um cercado. Depois que eles sumiram, o servidor voltou a 20 TPS.

### Funis e outras máquinas {#hoppers-and-other-machines}

Descobertas mostra o nome de um bloco, como `hopper`. `/profile entities` também conta esses blocos, em “Top Block Entities”. Desmonte os que você não precisa.

Se carrinhos, barcos ou areia caindo se destacarem, [duas configurações os limitam](configuration.md#lag-machines).

### Boa parte do mundo rodando ao mesmo tempo {#much-of-the-world-running-at-once}

Mobs, plantações e redstone rodam nos chunks dentro da `simulation-distance` de cada jogador. Se os jogadores estão espalhados e nenhum mob ou chunk se destaca, diminua esse valor em `server.properties`, por exemplo de 10 para 5, e use `/restart`. Com um jogador, o servidor de teste foi assim de 441 chunks em tick para 121. `/health` mostra o número como “ticking”. Farms mais distantes do que isso ficam paradas até alguém chegar mais perto.

### Jogadores indo a lugares novos {#players-going-to-new-places}

Terreno novo consome muito tempo de processador. Gere-o antes que os jogadores cheguem lá com [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Plugins {#plugins}

`/profile plugins` lista quanto tempo cada plugin leva por tick. Atualize um plugin lento com `/plugin update <id>`, ou remova-o com `/plugin remove <id>` e depois `/restart`.

### Pouco tempo de processador {#too-little-processor-time}

Descobertas diz “Ticks lentos em que faltou CPU” ou “Ticks lentos limitados pela cota de CPU”. Os ticks estavam prontos para rodar, mas a máquina estava ocupada ou o limite de CPU do seu plano de hospedagem tinha acabado. Feche outros programas na máquina, aumente o limite ou diminua a `simulation-distance`. Um relatório só traz isso se o servidor roda no Linux.

### Um disco lento {#a-slow-disk}

Descobertas diz “Ticks lentos que esperaram o disco ou uma thread”. Veja se um backup ou outro programa estava usando o disco naquele momento, e mantenha o mundo em um SSD.

## 4. Confira se funcionou {#4-check-that-it-worked}

Use `/tps` de novo depois de 10 segundos. Os dois primeiros números de TPS e o MSPT são dos últimos segundos, e os outros ainda contam o tempo com lag.

## Se precisar de ajuda {#if-you-need-help}

`/diag` analisa o servidor por 10 segundos e grava em `debug/diag/` um arquivo de texto que você pode entregar a alguém. Ele precisa do nível de permissão 4. Leia o arquivo antes de compartilhar. [Um arquivo para entregar](profiling.md#a-file-to-hand-over) diz o que ele contém.
