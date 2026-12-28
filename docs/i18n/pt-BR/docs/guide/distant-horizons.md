---
title: Como usar o Distant Horizons em um servidor
description: Envie terreno distante aos jogadores com o Distant Horizons ou o Voxy, usando o Ridgeline no Calcite, um plugin no Paper ou o próprio mod no Fabric e no NeoForge.
---

# Como usar o Distant Horizons em um servidor

O Distant Horizons funciona em qualquer servidor, mas sozinho ele só mostra lugares onde o jogador já esteve. Com a ajuda do servidor, ele também mostra terreno que o jogador não visitou:

| Servidor | O que instalar nele | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric e NeoForge](#fabric-and-neoforge) | O próprio Distant Horizons | Todas as versões para as quais ele é feito, inclusive a 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Até a 26.2 em 27 de dezembro de 2026 |

Jogadores sem o mod podem entrar nos três.

## Calcite {#calcite}

O [Ridgeline](https://calcitemc.com/pt/plugins/ridgeline) envia terreno ao Distant Horizons 3.4.1 e 3.5.0, e ao [Voxy](#voxy).

1. Digite isto no console:

   ```text
   plugin install ridgeline
   ```

2. Digite `restart`. O log diz `Loaded plugin ridgeline`.
3. Se você [oculta os minérios do x-ray](stop-xray.md), defina `anti_xray = 1` em `plugins/ridgeline/config.toml` antes que jogadores se conectem e digite `restart` de novo. O Ridgeline envia o terreno como ele é, então `hide-ores` não o cobre.

### O que os jogadores fazem {#what-players-do}

1. Instalam o [Distant Horizons](https://modrinth.com/mod/distanthorizons) para o Minecraft 26.4.1, no Fabric ou no NeoForge.
2. Ativam a geração distante (Distant Generation) nas configurações dele.
3. Entram no servidor. O terreno vai sendo preenchido a partir do centro.

### Configurações {#settings}

Elas ficam em `plugins/ridgeline/config.toml`. Reinicie depois de mudá-las.

| Nome | Padrão | O que faz |
| --- | --- | --- |
| `radius` | 64 | Até que distância enviar, em chunks, no máximo 512. 64 chunks são 1024 blocos |
| `generation` | 1 | Gera terreno que ninguém visitou. Com `0`, só é enviado o terreno que já está carregado ou em cache |
| `generation_radius` | 0 | Gera terreno novo só até esta distância do centro, em chunks. `0` é em toda parte |
| `anti_xray` | 0 | Com `1`, envia só a superfície do solo, sem cavernas nem minérios enterrados |
| `requests_per_second` | 2 | Seções de 4 por 4 chunks por jogador e por segundo |
| `slices_per_tick` | 24 | Quanto terreno o Ridgeline lê em um tick |

**O mundo cresce no disco** à medida que terreno é gerado para jogadores que enxergam longe. Para limitar isso, [pré-gere](../pregen.md) uma área e depois defina `generation_radius` com o raio dela em chunks. Um chunk tem 16 blocos.

### Carregar mais rápido {#load-it-faster}

O Distant Horizons aceita 500 KB por segundo de um servidor por padrão. Os jogadores podem aumentar `playerBandwidthLimit` nas configurações do mod. No servidor, aumente `requests_per_second` e `slices_per_tick` junto. Se `mspt` mostrar ticks lentos, diminua os dois de novo.

### Voxy {#voxy}

Os jogadores precisam do [Voxy](https://modrinth.com/mod/voxy) e do [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 ou mais novo. Em 27 de dezembro de 2026, os lançamentos do Voxy iam só até o Minecraft 26.3, então na 26.4.1 é preciso uma build de desenvolvimento.

## Fabric e NeoForge {#fabric-and-neoforge}

1. Coloque o [Distant Horizons](https://modrinth.com/mod/distanthorizons) na pasta `mods` do servidor, na mesma versão que os jogadores têm.
2. Deixe a geração distante ativada nas configurações do Distant Horizons do servidor. Sem ela, o servidor não envia nada.
3. Os jogadores também o instalam e ativam a geração distante.

## Paper {#paper}

1. Coloque o [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) na pasta `plugins` e reinicie.
2. Se os seus mundos não se chamam `world`, `world_nether` e `world_the_end`, adicione os nomes deles nas configurações do plugin.
3. Digite `dhs pregen` para gerar o terreno distante com antecedência.

Defina `generate_new_chunks: false` se o mundo não deve crescer.
