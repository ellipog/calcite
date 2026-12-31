---
title: Como deixar versões antigas do Minecraft entrarem no seu servidor
description: Deixe jogadores do Minecraft 1.8 em diante entrarem no mesmo servidor, com o Refract no Calcite, ou ViaVersion, ViaBackwards e ViaRewind no Paper, no Velocity e no Fabric.
---

# Como deixar versões antigas do Minecraft entrarem no seu servidor

Um servidor de Minecraft só aceita jogadores na mesma versão que ele. Um plugin que traduz entre versões deixa os outros entrarem, e os jogadores não instalam nada:

| Servidor | O que instalar | Quem pode entrar |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | Da 1.8 à 26.4.1 |
| [Paper e Velocity](#paper-and-velocity) | ViaVersion e ViaBackwards, e ViaRewind para as mais antigas | 1.7 em diante |
| [Fabric](#fabric) | ViaFabric, ViaBackwards e ViaRewind | 1.7 em diante |

## Calcite {#calcite}

O [Refract](https://calcitemc.com/pt/plugins/refract) roda no Linux e no Windows x64. Ele não tem versão para macOS.

1. Digite isto no console:

   ```text
   plugin install refract
   ```

2. Digite `restart`. O log diz `Plugin refract`.

Os jogadores entram pelo endereço de sempre. Não há proxy nem porta extra.

### Chat na 1.19.2 e anteriores {#chat-for-1192-and-older}

Com `online-mode=true`, jogadores na 1.19.2 e anteriores podem entrar e jogar, mas não usar o chat, porque o jogo deles não consegue assinar mensagens do jeito que a 26.4 pede. Para permitir isso, defina isto em `calcite.properties` e reinicie:

```properties
unsigned-chat-for-older-versions=true
```

Todos os outros continuam assinando as mensagens. As dos jogadores em versões antigas não são assinadas, então não podem ser denunciadas à Mojang nem ocultadas na tela de interações sociais do jogo. Qualquer um pode entrar com uma versão mais antiga, então, com isso ligado, assinar é escolha de cada jogador. Veja mais em [Chat sem assinatura](configuration.md#unsigned-chat).

### O que os jogadores em versões antigas veem {#what-players-on-older-versions-see}

O que um jogo não conhece aparece como a coisa mais parecida que ele tem. O Refract oferece aos jogadores, uma única vez, um pequeno pacote de recursos que faz blocos, itens e sons mais novos terem a aparência e o som que deveriam. Quem recusa ainda pode jogar.

| Versão | Com o pacote |
| --- | --- |
| Da 1.17 à 26.3 | Quase tudo aparece como deveria |
| Da 1.9 à 1.16.5 | A maioria dos blocos e itens aparece como deveria. Os jogadores veem 256 dos 384 blocos de altura do mundo |
| 1.8 | A maioria dos blocos, itens e mobs mais novos aparece como um mais antigo, e não há mão secundária. Os próprios jogadores ativam o pacote |

A página do Refract tem [todas as versões](https://github.com/TrygveDev/refract#compatibility), com o quanto da 26.4.1 cada uma mostra.

### Bom saber {#good-to-know}

- Muitos jogadores em versões antigas consomem tempo de tick. No teste do próprio Refract em uma máquina pequena, ele levou de 10 a 11 ms de cada tick com 20 jogadores em versões variadas, e 53 ms com 50. Um tick tem 50 ms.
- As bestas carregam rápido demais da 1.8 à 1.13.2, o que faz diferença no PvP.
- No Linux, os jogadores em versões antigas continuam conectados durante um `restart`. No Windows, todo mundo precisa entrar de novo.

## Paper e Velocity {#paper-and-velocity}

| Plugin | Deixa entrar |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versões mais novas que a do seu servidor |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versões mais antigas que a do seu servidor. Precisa do ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 e 1.8. Precisa dos outros dois |

1. Baixe os que você precisa. Em 27 de dezembro de 2026, os plugins para a 26.4.1 eram builds beta. O projeto recomenda a beta mais nova, e o mesmo tipo de build para os três.
2. Coloque-os em `plugins` e reinicie o servidor.

Com o ViaBackwards, jogadores em versões anteriores à 1.17 não conseguem ver nem usar blocos abaixo de y 0 ou acima de y 255.

## Fabric {#fabric}

Coloque o [ViaFabric](https://modrinth.com/mod/viafabric), o [ViaBackwards](https://modrinth.com/mod/viabackwards) e, para a 1.7 e a 1.8, o [ViaRewind](https://modrinth.com/mod/viarewind) na pasta `mods` do servidor, com a [Fabric API](https://modrinth.com/mod/fabric-api). Em 27 de dezembro de 2026, o ViaFabric para a 26.4.1 era uma build alfa.

Isso só ajuda se os seus outros mods não adicionarem blocos ou itens. Se adicionarem, os jogadores também precisam desses mods, e da versão do Minecraft para a qual eles foram feitos.
