---
title: Atrás de um proxy
description: Rodando o Calcite atrás de um proxy Velocity com modern forwarding.
---

# Atrás de um proxy

O Calcite recebe jogadores de um proxy [Velocity](https://papermc.io/software/velocity) pelo modern forwarding dele, como o Paper faz. O proxy verifica a conta de cada jogador e repassa quem ele é, assinado com um segredo que os dois lados compartilham.

## Como configurar {#set-it-up}

No `velocity.toml` do Velocity:

```toml
player-info-forwarding-mode = "modern"
```

No `calcite.properties` do Calcite, com o texto do `forwarding.secret` do Velocity:

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Depois, adicione o servidor em `[servers]` no Velocity, como qualquer outro. Mantenha a porta do Calcite fechada para todo mundo, menos o proxy: com o forwarding ligado, ele só deixa os jogadores entrarem por ele.

Os jogadores não conseguem baixar os pacotes de recursos dos plugins pelo proxy. Se algum dos seus plugins tiver um, defina em `plugin-resource-pack-url` um endereço que os jogadores alcancem. Veja [Pacotes de recursos de plugins](configuration.md#plugin-resource-packs).

O mesmo vale para as páginas web dos plugins. Defina em `plugin-web-url` um endereço que os navegadores alcancem. Veja [Páginas web de plugins](configuration.md#plugin-web-pages).

## O que ele faz {#what-it-does}

- Depois do hello do jogador, o Calcite pede ao proxy os dados do jogador em `velocity:player_info`, versão 4, e confere a assinatura com o segredo.
- O jogador recebe o endereço, o UUID, o nome e a skin que o proxy envia. O log mostra esse endereço.
- O proxy já verificou a conta, então `online-mode` é ignorado e o aviso dele não aparece no log.
- `login-throttle` e `pending-connections-per-address` são ignorados, já que todo jogador vem do endereço do proxy.
- O Velocity desconecta um jogador que passa 30 segundos sem dizer nada, seja qual for o valor de `resource-pack-load-seconds`. Se jogadores na 1.12.2 e anteriores caem enquanto carregam um pacote de recursos, aumente também o `read-timeout` em `velocity.toml`.

Um cliente que chega direto ao servidor, sem passar pelo proxy, recebe `This server only lets players in through its Velocity proxy`. Dados assinados com outro segredo, ou que não podem ser lidos, são recusados com uma linha no log dizendo qual foi o caso.

`velocity-forwarding=true` sem `velocity-secret` faz o servidor parar ao iniciar, com uma linha avisando o motivo.

## Versões mais antigas {#older-versions}

Um plugin que traduz o protocolo pode deixar entrar jogadores com versões mais antigas do jogo. Atrás do Velocity, eles precisam da mesma prova que os outros: é o próprio Calcite que pede ao proxy os dados do jogador e confere a assinatura com o segredo. O plugin só muda o formato dos pacotes.

É preciso ter o Minecraft 1.13 ou mais recente, como no forwarding moderno do Velocity. Os jogos mais antigos não têm nenhum pacote para fazer essa pergunta. Os jogadores deles recebem `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`, e uma linha aparece no log. Os modos `legacy` e `bungeeguard` do Velocity funcionam com esses jogos, mas o Calcite não os aceita: `legacy` não traz prova nenhuma, e `bungeeguard` só manda um token junto, que não assina o que o proxy diz sobre o jogador.
