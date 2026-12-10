---
title: Rodando o Calcite
description: Instalação, configuração, pré-geração, proxies, console e profiling.
---

# Rodando o Calcite

Este guia é para quem administra um servidor Calcite. Ele foi escrito para o Calcite como ele está agora, antes da primeira versão: você baixa uma build nightly ou compila a partir do código-fonte, e ele faz o que o [status](#what-works-today) abaixo diz. O site renderiza estas páginas, mas aqui elas também são Markdown puro.

## O que funciona hoje {#what-works-today}

O Calcite passou pelos gates das fases 0 a 5 do seu [plano](../PLAN.md), e a fase 6, simulação, está chegando ao fim. Um cliente de Minecraft: Java Edition consegue:

- encontrá-lo na lista de servidores e entrar, em modo online com contas da Mojang ou em modo offline, direto ou por um proxy Velocity;
- conversar no chat assinado, que é verificado como o vanilla verifica;
- explorar mundos gerados como o vanilla gera, no Overworld, no Nether e no End, com datapacks como o Terralith, enquanto o servidor salva e carrega esses mundos no formato do vanilla;
- jogar no modo sobrevivência como no vanilla: quebrar, colocar e usar blocos e itens, inventários, crafting, fundição na fornalha, poções, encantamento e trocas com aldeões; mobs com sua IA, reprodução e spawn; redstone, fluidos e ticks de bloco; combate, efeitos, loot e conquistas; raids, o Ender Dragon e o Wither.

O rig compara cada uma dessas coisas com o próprio servidor do vanilla, pacote a pacote; as [diferenças](../../rig/differences/README.md) que o Calcite mantém de propósito estão listadas. Os comandos do vanilla funcionam, entre eles `ban`, `whitelist` e `op`, com as funções, predicados, modificadores de item e receitas dos datapacks, `/reload` e `/datapack`. Um recurso que o Calcite ainda não tem é registrado no console assim que alguém esbarra nele, como "… isn't in Calcite yet". Os plugins chegam na fase 7.

No Linux e no macOS, os jogadores continuam conectados enquanto o servidor reinicia em uma build nova e também durante um crash, que perde no máximo cerca de um quarto de segundo de jogo: veja [Reinícios, crashes e hospedagem](../hosting.md).

## Páginas {#pages}

1. [Primeiros passos](start.md)
2. [Configuração](configuration.md)
3. [Reinícios, crashes e hospedagem](../hosting.md)
4. [Pré-geração de chunks](../pregen.md)
5. [Atrás de um proxy](proxies.md)
6. [O console](console.md)
7. [Gravação e replay](recording.md)
8. [Mundos e vanilla](vanilla.md)
9. [Profiling](profiling.md)
