---
title: Egg para Pterodactyl e Pelican
description: Monte um servidor de Minecraft com o Calcite em um painel Pterodactyl ou Pelican. Importe o egg, crie o servidor, escolha uma versão e atualize.
---

# Egg para Pterodactyl e Pelican

Com o egg do Calcite, um painel Pterodactyl ou Pelican instala o servidor, inicia, para e mostra o console dele. Você precisa de um painel com um node funcionando e de uma conta de administrador nele. Se o painel é de uma empresa de hospedagem, peça a ela que importe o egg.

Estes passos foram testados no Pterodactyl 1.15.3 e 2.0.0, e no Pelican 1.0.1.

## 1. Importe o egg {#1-import-the-egg}

| Painel | Egg | Onde, na área de administração |
| --- | --- | --- |
| Pterodactyl 2 | [Egg do Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, depois Import egg |
| Pterodactyl 1 | [Egg do Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, depois Import Egg. Escolha um nest, como Minecraft |
| Pelican | [Egg do Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, depois Import, depois URL |

No Pterodactyl, salve o egg como arquivo e escolha esse arquivo. No Pelican, cole o endereço do egg.

## 2. Crie o servidor {#2-create-the-server}

1. Na área de administração, crie um servidor. Escolha o dono, o node e uma porta, que o painel chama de allocation.
2. Escolha o egg Calcite.
3. Em **Calcite build**, escreva `release` para a versão estável mais nova, ou mantenha `latest` para a nightly mais nova. [Nightlies e versões estáveis](start.md#nightlies-and-stable-releases) explica a diferença.
4. Defina os limites de memória, disco e CPU. 100% de CPU é uma thread, e no Pterodactyl 0 significa sem limite.
5. Crie o servidor. O painel então baixa e instala o Calcite.

## 3. Inicie {#3-start-it}

1. Abra o servidor e clique em Start.
2. Na primeira vez, o painel mostra o EULA do Minecraft. Se você concorda, clique em I Accept, e o servidor inicia.
3. Quando o console disser `Done`, entre pelo Minecraft com o endereço do node e a porta do servidor, como `203.0.113.5:25565`.
4. Para usar comandos no jogo, escreva `op` e o seu nome de jogador no console do painel.

O botão Stop salva o mundo e para o servidor. `restart` no console reinicia o servidor enquanto [os jogadores continuam conectados](../hosting.md#hot-restarts).

## Atualize {#update-it}

1. Faça um backup do servidor e pare-o.
2. Para mudar para outra versão, ajuste **Calcite build** em Startup.
3. Em Settings, reinstale o servidor.
4. Inicie-o.

A reinstalação troca o programa e mantém o mundo, as configurações e os plugins.

## Mude as configurações {#change-the-settings}

Mude `server.properties` e `calcite.properties` em Files e reinicie o servidor. [Configuração](configuration.md) lista as opções. A porta vem do painel: o egg a escreve em `server.properties` a cada início.

[Docker](docker.md#pterodactyl-and-pelican) tem todas as variáveis do egg, os reinícios sem queda para uma versão nova e as atualizações automáticas.
