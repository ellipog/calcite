---
title: Rodando o Calcite
description: Instalação, configuração, pré-geração, proxies, console e profiling.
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
2. [Jogar com amigos](friends.md)
3. [Configuração](configuration.md)
4. [Reinícios, crashes e hospedagem](../hosting.md)
5. [Docker e painéis de hospedagem](docker.md)
6. [Pré-geração de chunks](../pregen.md)
7. [Atrás de um proxy](proxies.md)
8. [O console](console.md)
9. [Instalar plugins](installing-plugins.md)
10. [Gravação e replay](recording.md)
11. [Mundos e vanilla](vanilla.md)
12. [Mapas de mundos e geradores](maps.md)
13. [Profiling](profiling.md)
14. [Seu primeiro plugin nativo em Calx](../plugins/first-plugin.md)
