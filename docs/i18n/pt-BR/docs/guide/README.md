---
title: Rodando o Calcite
description: Guias para rodar um servidor de Minecraft com o Calcite. Instalação, amigos, migração do vanilla ou do Paper, Docker, Pterodactyl, lag, plugins e configurações.
---

# Rodando o Calcite

## O que funciona hoje {#what-works-today}

O Calcite passou pelos gates das fases 0 a 6 do seu [plano](../../../../PLAN.md). Na fase 7, plugins, faltam dois gates: ports de mods de servidor listados no diretório de plugins e plugins que armazenam mundos por conta própria. Um cliente de Minecraft: Java Edition consegue:

- encontrá-lo na lista de servidores e entrar, em modo online com contas da Mojang ou em modo offline, direto ou por um proxy Velocity;
- conversar no chat assinado, que é verificado como o vanilla verifica;
- explorar mundos gerados como o vanilla gera, no Overworld, no Nether e no End, com datapacks como o Terralith, enquanto o servidor salva e carrega esses mundos no formato do vanilla;
- jogar no modo sobrevivência como no vanilla: quebrar, colocar e usar blocos e itens, inventários, crafting, fundição na fornalha, poções, encantamento e trocas com aldeões; mobs com sua IA, reprodução e spawn; redstone, fluidos e ticks de bloco; combate, efeitos, loot e conquistas; raids, o Ender Dragon e o Wither.

O rig compara cada uma dessas coisas com o próprio servidor do vanilla, pacote a pacote; as [diferenças](../../../../../rig/differences/README.md) que o Calcite mantém de propósito estão listadas. Os comandos do vanilla funcionam, entre eles `ban`, `whitelist` e `op`, com as funções, predicados, modificadores de item e receitas dos datapacks, `/reload` e `/datapack`. Um recurso que o Calcite ainda não tem é registrado no console assim que alguém esbarra nele, como "… isn't in Calcite yet". Os [plugins](installing-plugins.md) são instalados com `/plugin`.

No Linux e no macOS, os jogadores continuam conectados enquanto o servidor reinicia em uma build nova e também durante um crash, que perde no máximo cerca de um quarto de segundo de jogo: veja [Reinícios, crashes e hospedagem](../hosting.md).

## Páginas {#pages}

1. [Primeiros passos](start.md)
2. [Servidor de Minecraft para jogar com amigos](friends.md)
3. [Migrar do vanilla ou do Paper](vanilla.md)
4. [Configuração](configuration.md)
5. [Reinícios, crashes e hospedagem](../hosting.md)
6. [Como reiniciar um servidor de Minecraft sem expulsar os jogadores](restart-without-kicking.md)
7. [Servidor de Minecraft no Docker](docker.md)
8. [Egg para Pterodactyl e Pelican](pterodactyl.md)
9. [Como tirar o lag do servidor](lag.md)
10. [Analisar o lag do servidor](profiling.md)
11. [Como pré-gerar chunks](../pregen.md)
12. [Atrás de um proxy](proxies.md)
13. [O console](console.md)
14. [Instalar plugins](installing-plugins.md)
15. [Como montar um servidor de Create com plugins](create-server.md)
16. [Gravação e replay](recording.md)
17. [Mapas de mundos e geradores](maps.md)
18. [Seu primeiro plugin nativo em Calx](../plugins/first-plugin.md)
