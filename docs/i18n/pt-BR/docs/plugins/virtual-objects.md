---
title: Objetos virtuais
description: Objetos que existem só em pacotes, como hologramas, barras de chefe e blocos falsos, mostrados aos jogadores que o plugin escolhe.
---

# Objetos virtuais

Um objeto virtual existe só nos pacotes enviados a alguns jogadores: blocos mostrados no lugar dos reais, entidades, texto flutuante, barras de chefe e assim por diante. O servidor não mantém nenhum bloco ou entidade para ele, e só os jogadores a quem ele é mostrado o veem.

Nada disso funciona ainda. As chamadas exigem o recurso `virtual`, que o host não oferece, e cada uma retorna `unsupported`. Por isso esta página não tem exemplo. Verifique `has_feature(FEATURE_VIRTUAL)` antes de contar com ele.

## Chamadas {#calls}

Um objeto é criado oculto, mostrado aos jogadores um de cada vez e destruído para todos de uma vez. As chamadas exigem a capacidade `virtual`, que é concedida mediante solicitação.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Cria um objeto de um tipo `VIRTUAL_KIND_*` a partir de um compound NBT, ainda sem mostrá-lo a ninguém. Região ou instância global. | `unsupported`. |
| `virtual_update(object, spec)` | Altera alguns campos do objeto e o reenvia aos jogadores que o veem. Região ou instância global. | `unsupported`. |
| `virtual_show(object, player)` | Mostra o objeto a um jogador na região que faz a chamada. | `unsupported`. |
| `virtual_hide(object, player)` | Oculta o objeto de um jogador na região que faz a chamada. | `unsupported`. |
| `virtual_destroy(object)` | Remove o objeto de todos os jogadores que o veem. Região ou instância global. | `unsupported`. |

Ainda não estão no host: `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `inventory_open_virtual`. Elas retornam `unsupported`.

## Tipos {#kinds}

| Tipo | O que é |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Blocos mostrados no lugar dos reais. |
| `VIRTUAL_KIND_FAKE_ENTITY` | Uma entidade, incluindo entidades de exibição. |
| `VIRTUAL_KIND_HOLOGRAM` | Linhas de texto flutuando em uma posição. |
| `VIRTUAL_KIND_BOSS_BAR` | Uma barra de chefe. |
| `VIRTUAL_KIND_SCOREBOARD` | Um objetivo na barra lateral, abaixo do nome ou na lista. |
| `VIRTUAL_KIND_TAB_LIST` | O cabeçalho, o rodapé e as entradas da lista do Tab. |
| `VIRTUAL_KIND_DIALOG` | Uma tela de diálogo. |
| `VIRTUAL_KIND_CAMERA` | Uma posição de câmera de onde o jogador vê. |
| `VIRTUAL_KIND_WORLD_BORDER` | Uma borda do mundo que só aquele jogador vê. |

A referência ainda não traz os campos de `spec` de cada tipo.

Uma tela de contêiner sem bloco por trás é `inventory_open_virtual`, em [Inventários](inventories.md). `player_set_prefix`, em [Jogadores](players.md), também usa a capacidade `virtual` e já funciona hoje.

Referência (em inglês): [virtual](../../../../../docs/plugins/api/virtual.md).
