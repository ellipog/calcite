---
title: Eventos
description: Todos os eventos que um plugin pode tratar, como a entrada de um jogador ou a quebra de um bloco, com os campos e se podem ser cancelados.
---

# Eventos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Inscreva-se uma vez por evento e prioridade com `event_subscribe`. Em `CallKind.event`, o alvo da chamada de retorno é o ID do evento. Se o plugin se inscrever no mesmo evento com várias prioridades, os 32 bits baixos continuam sendo o ID, e os 32 altos contêm a prioridade mais um. Em cada prioridade, os plugins executam por ordem de dependência e depois por ID. O SDK executa os manipuladores correspondentes na ordem dos campos do plugin.

O manipulador lê com `invocation_input` um composto NBT cujas chaves são os nomes dos campos. Altera campos mutáveis com `event_set_field` e cancela eventos que permitem cancelamento com `event_cancel`. Cancelar não interrompe o despacho. Manipuladores posteriores podem desfazer o cancelamento até `observe`, que é somente leitura.

Os tipos de campo correspondem a tags NBT: inteiros, valores de ponto flutuante e booleanos usam suas tags (booleanos como bytes), identificadores usam inteiros longos, `str` usa uma string, `text` um componente de texto, `item` um composto de pilha de itens, `nbt` um composto, `block_pos` um array de 3 inteiros, `vec3` uma lista de 3 valores de precisão dupla e `list:` uma lista. Um campo opcional sem valor é omitido.

## status_ping

Um cliente consultou o estado do servidor na lista. Alterar os campos muda a resposta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão que consultou o estado. |
| `protocol` | `u32` | sim | A versão do protocolo que o cliente informou usar. |
| `motd` | `text` | sim | A mensagem do dia. |
| `online` | `i32` | sim | O número de jogadores exibido. |
| `max_players` | `i32` | sim | O limite de jogadores exibido. |
| `version_name` | `str` | sim | O nome da versão exibido. |

## pre_auth

Um cliente iniciou a conexão antes da autenticação. Cancelar recusa a entrada com o motivo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `name` | `str` | não | O nome informado pelo cliente. |
| `address` | `str` | não | O endereço do cliente, ou o encaminhado pelo proxy. |
| `reason` | `text` | sim | O motivo da recusa de entrada se for cancelado. |

## configuration_start

Uma conexão entrou no estado de configuração, depois do login ou ao voltar a esse estado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## player_join

Um jogador entrou e já está no mundo. Para jogadores transferidos em uma reinicialização a quente, `hot_restart_adopt` dispara no lugar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `message` | `text` | sim | A mensagem de entrada. Se omitida, nenhuma é enviada. Opcional. |

## player_quit

Um jogador saiu.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `message` | `text` | sim | A mensagem de saída. Se omitida, nenhuma é enviada. Opcional. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | não | Por que esta sessão terminou. Desde a versão 1.99. |

## player_kick

Um jogador está sendo expulso. Cancelar faz com que ele permaneça no servidor.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `reason` | `text` | sim | O motivo exibido ao jogador. |

## player_move_block

Um jogador se moveu para outro bloco. Os ouvintes só são consultados sobre movimentos que o servidor aceita. Cancelar faz o servidor rejeitar o movimento como qualquer outro: corrige a posição do jogador e zera a velocidade. Os efeitos anteriores à rejeição permanecem: reenvio do bloco de apoio, sons de passos, eventos do jogo, pulo, reinício da queda e chunks carregados para verificar o movimento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | `block_pos` | não | O bloco de onde saiu. |
| `to` | `block_pos` | não | O bloco em que entrou. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | não | O motivo do movimento do jogador. |

## player_teleport

Um jogador está prestes a se teletransportar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | `vec3` | não | A posição atual do jogador. |
| `to` | `vec3` | sim | A posição para a qual o jogador vai. |
| `to_world` | [`handle:world`](README.md#handles) | sim | O mundo para o qual o jogador vai. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | não | Por que está sendo teletransportado. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | não | Os sinalizadores originais de valores relativos. As coordenadas em `to` são sempre absolutas. |

## player_change_world

Um jogador chegou a outro mundo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | [`handle:world`](README.md#handles) | não | O mundo de onde o jogador saiu. |
| `to` | [`handle:world`](README.md#handles) | não | O mundo em que o jogador está agora. |

## player_respawn

Um jogador está renascendo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | sim | O mundo em que o jogador renasce. |
| `at` | `vec3` | sim | A posição em que o jogador renasce. |
| `reason` | `str` | não | Motivo original (`bed`, `anchor`, `forced`, `default`, `end`). |

## player_chat

Um jogador enviou uma mensagem de chat assinada. É possível cancelá-la ou ocultá-la com a máscara de filtro do jogo vanilla, mas não alterá-la, para manter a assinatura válida (D45).

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `message` | `str` | não | A mensagem. |
| `filter_mask` | `nbt` | sim | A máscara de filtro do jogo vanilla: `type` e, se a máscara for parcial, `mask` como array de inteiros longos. Opcional. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | sim | Identificadores de jogadores que não devem receber a mensagem. Uma lista ausente ou vazia não exclui ninguém. Substituir a lista substitui as exclusões anteriores. O remetente pode ser excluído. Identificadores duplicados, expirados ou que não sejam de jogadores não têm efeito. Opcional. |

## command_preprocess

Um comando está prestes a ser executado: o de um jogador em sua região, ou o do console na barreira de sincronização. Alterar o `command` do console exige `console` e, sem ela, retorna `missing_capability`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que enviou o comando. É omitido quando vem do console. Opcional. |
| `command` | `str` | sim | O comando, sem a `/` que um jogador digita. Um alterado para começar com `/` só roda se o comando de um plugin tiver esse nome, como `//set`. Se não tiver, é descartado. |

## player_interact_block

Um jogador usou um item em um bloco ou clicou nele com a mão vazia.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `face` | [`enum:Face`](types.md#face) | não | A face do bloco em que se clicou. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `item` | `item` | não | O item nessa mão. É omitido se a mão estiver vazia. Opcional. |
| `use_block` | `bool` | sim | Permite que o bloco clicado responda, inclusive abrindo um menu. O padrão é `true`. Se o clique prosseguir, uma instância ativa ainda poderá tratá-lo e abrir o próprio menu. |
| `use_item` | `bool` | sim | Permite que o bloco use o item na mão e que o item aja ou seja colocado. O padrão é `true`. |

## player_interact_entity

Um jogador usou um item em uma entidade ou clicou nela com a mão vazia.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `drop_leads` | `bool` | sim | Indica se os laços soltos por este clique caem como itens. O padrão é `true`. Use `false` para evitar que caiam sem cancelar o clique. Desde a versão 1.110. |

## block_break

Um jogador quebrou um bloco. Cancelar mantém o bloco. Não é possível cancelar uma quebra que atualiza um bloco que um plugin reivindica com `block_rules`. Também não é possível se as recompensas de progresso acionadas fizerem algo que o servidor não pode desfazer, como executar um comando de plugin ou alterar outro jogador ou outra entidade. Nesse ponto o bloco já sumiu, a função de recompensa já rodou e `event_cancel` retorna `denied`. Ainda é possível mudar `drops` e `xp`, exceto se algo daquele tipo já tiver aparecido, como o conteúdo de um baú ou a experiência de uma fornalha: `event_set_field` retorna `denied` nesse caso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | Seu ID de estado de bloco em tempo de execução. |
| `drops` | `list:item` | sim | Os itens que caem. |
| `xp` | `i32` | sim | A experiência que é liberada. |
| `input_flags` | `i32` | não | Últimos controles de movimento do cliente no tick de execução da quebra (incluindo quebras secundárias): frente 1, trás 2, esquerda 4, direita 8, pular 16, agachar 32, correr 64. Bits superiores não definidos são zerados. Não são códigos de teclas físicas nem prova de movimento. Opcional. |

## block_place

Um jogador está colocando um bloco. Dispara antes de o servidor gravar o bloco ou usar o item, então cancelar deixa o mundo e a pilha na mão como estavam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A posição onde foi colocado. |
| `state` | `u32` | sim | Seu ID de estado de bloco em tempo de execução. |
| `against` | `block_pos` | não | O bloco contra o qual foi colocado. |

## item_drop

Um jogador está largando um item. Cancelar mantém o item onde estava. O que um jogador no modo criativo larga é um item novo, então cancelar isso não adiciona nada ao inventário.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | sim | A pilha de itens largada. |

## item_pickup

Um jogador está prestes a recolher uma entidade de item.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade de item. |
| `item` | `item` | não | Sua pilha de itens. |
| `remaining` | `i32` | não | Quantos itens ficariam no chão com o inventário que o jogador tinha antes da execução dos manipuladores. Desde a versão 1.108. |
| `show_pickup` | `bool` | sim | Indica se os jogadores que acompanham o item recebem a animação de coleta quando a pilha inteira é recolhida. Começa em true. Os clientes tocam o som de coleta junto com ela. Desde a versão 1.108. |

## item_consumed

Um jogador terminou de comer ou beber um item. Cancelar mantém o item e não aplica o efeito.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | A pilha de itens. |

## inventory_click

Um jogador clicou em um contêiner aberto ou no próprio inventário, inclusive em um contêiner virtual.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | O inventário aberto. |
| `slot` | `i32` | não | O slot, ou -999 se o clique foi fora da janela. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra rápida. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. |
| `carried` | `item` | não | A pilha no cursor, omitida se vazia. Opcional. |
| `reserved_view` | `i64` | não | O número da visualização do menu reservado. Desde a versão 1.62. Opcional. |
| `reserved_by` | `str` | não | O plugin proprietário desta visualização reservada. Desde a versão 1.62. Opcional. |
| `loot_prepare` | `bool` | não | Vale `true` na segunda chamada, que só o proprietário recebe após as demais verificações passarem. Desde a versão 1.62. Opcional. |
| `loot_approve` | `bool` | sim | Somente o proprietário pode aprovar o clique. Ele precisa definir `true` nas duas chamadas e pode retirar a aprovação com `false`. Desde a versão 1.62. Opcional. |

## container_open

Um jogador está abrindo um contêiner.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco do contêiner. É omitido se não houver bloco, como no contêiner de uma entidade. Opcional. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | O inventário do contêiner. |
| `reserved_by` | `str` | não | O plugin que reservou este recipiente ainda fechado. Desde a versão 1.62. Opcional. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | sim | Somente o proprietário pode pedir `roll` (um novo sorteio) ou `resume` (retomar uma visualização salva). O valor `none` retira a solicitação. Desde a versão 1.62. Opcional. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | não | Somente o proprietário recebe o resultado. Com `resume`, o inventário fica vazio. Com `roll`, ele contém os novos itens. Desde a versão 1.62. Opcional. |

## container_close

Um jogador fechou um contêiner.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | O inventário do contêiner. |

## craft_item

Um jogador está retirando o resultado de uma fabricação.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `recipe` | `str` | não | O ID da receita. |
| `result` | `item` | sim | O resultado. |
| `grid` | `nbt` | não | Pilhas no início deste lote por índice do espaço, a partir de zero e por linha. Espaços vazios são omitidos. |
| `width` | `i32` | não | Largura da grade, 2 para o inventário ou 3 para a bancada. |
| `batch` | `i32` | não | Número do lote neste clique, começando em um. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra de acesso rápido. |

## entity_spawn

Uma entidade está prestes a chegar a um mundo, seja qual for a origem. Cancelar impede que ela chegue. Ela ainda não está lá: só os manipuladores do evento podem lê-la, e o que eles pedem é feito quando ela já está. O que volta com um chunk salvo ou com um jogador, o que passa por um portal e os próprios jogadores não o disparam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | não | O motivo pelo qual a entidade aparece. |
| `parent` | [`handle:entity`](README.md#handles) | não | Presente quando um shulker se duplica: o shulker original, que já se teleportou. Cancelar impede a criação da cópia e mantém o original no destino. Versões futuras podem incluí-lo em outros surgimentos, então confira o tipo da entidade. Opcional. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | não | O que gerou este novo orbe de experiência, quando conhecido. Desde a versão 1.114. Versões futuras podem incluí-lo em outros orbes, então trate a ausência como origem desconhecida. Opcional. |

## entity_remove

Uma entidade se foi de vez: morreu, foi descartada ou desapareceu. É disparado depois dos turnos dos mobs daquele tick, e só os manipuladores dele ainda podem ler a entidade, como ela era ao sair. O que é descarregado com o chunk ou com o jogador, o que passa por um portal e os jogadores não o disparam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `reason` | `str` | não | O motivo de remoção do jogo vanilla: `killed`, também com `/kill`, ou `discarded` para todo o resto. |

## entity_damage

Um jogador ou uma criatura está prestes a sofrer dano. Se você cancelar, é como se o golpe nunca tivesse vindo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano. |
| `attacker` | [`handle:entity`](README.md#handles) | não | A entidade atacante, se houver. Opcional. |
| `amount` | `f32` | sim | O dano antes do escudo e da armadura. Durante o cooldown de dano, é só o que passa do golpe anterior. Finito e no mínimo 0. |
| `knockback` | `f64` | sim | A intensidade do empurrão que acompanha o dano. Finita e no mínimo 0. |
| `context_owner` | `str` | não | ID do plugin que forneceu o contexto. Opcional. |
| `context` | `nbt` | não | O composto que o plugin forneceu para este golpe. Opcional. |

## entity_death

Uma criatura morreu.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `killer` | [`handle:player`](README.md#handles) | não | O jogador que causou dano à entidade nos últimos 100 ticks, se houver. Opcional. |
| `weapon` | `item` | não | Uma captura da arma de quem matou a criatura, no momento da morte. Opcional. |
| `drops` | `list:item` | sim | Os itens que caem. |
| `xp` | `i32` | sim | A experiência que é liberada. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | Tipo de dano que matou a vítima, se conhecido. Opcional. |
| `attacker` | [`handle:player`](README.md#handles) | não | Jogador conectado que causou o dano fatal, se conhecido. O crédito pela morte pode ser de outro jogador. Opcional. |
| `direct` | `bool` | não | Indica se a própria entidade causadora infligiu o dano, quando ambas as entidades são conhecidas. Opcional. |

## entity_heal

Um jogador ou uma criatura está prestes a recuperar vida.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `amount` | `f32` | sim | Pontos de vida, finitos e no mínimo 0. |
| `reason` | `str` | não | O motivo: `eating`, `peaceful`, `regen`, `magic` ou `wither`. |
| `source` | [`enum:HealSource`](types.md#healsource) | não | A ação que restaura a vida. Desde a versão 1.111. Servidores anteriores indicam a causa apenas em `reason`. Opcional. |

## effect_apply

Antes de aplicar um efeito de poção ou consumível a um alvo. Cancelar ignora apenas essa dose.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito de status. |
| `duration` | `i32` | sim | Duração em ticks após o ajuste do jogo, ou -1 para duração infinita. Aceita valores positivos ou -1. Somente leitura quando `instant` é true. |
| `amplifier` | `i32` | sim | O nível menos um, de 0 a 255. |
| `cause` | `str` | não | Como o efeito foi aplicado. Pode ser `drink`, `consume`, `splash`, `cloud` ou `arrow`. |
| `instant` | `bool` | não | Indica se esta dose é aplicada imediatamente em vez de ser adicionada como efeito ativo. Quando true, `duration` e `flags` são somente leitura. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que recebe o efeito. Omitido para criaturas. Opcional. |
| `potion` | `str` | não | ID da poção base com o namespace e o prefixo `long_` ou `strong_`, se houver. Omitido quando não há poção base. Opcional. |
| `source_uuid` | `str` | não | UUID de quem consumiu o item, arremessou a poção ou disparou a flecha, ou do dono da nuvem, se conhecido. Opcional. |
| `flags` | `u32` | sim | Os mesmos bits de entity_add_effect. Some 1 para ambiente, 2 para partículas e 4 para o ícone. Somente leitura quando `instant` é true. |
| `current_duration` | `i32` | não | Ticks restantes do efeito ativo deste tipo no envio do evento, ou -1 se for infinito. Ausente se não houver esse efeito. Opcional. |
| `current_amplifier` | `i32` | não | Amplificador do efeito ativo. Exclui efeitos ocultos. Opcional. |
| `current_flags` | `u32` | não | Opções de exibição do efeito ativo, com os mesmos bits de flags. Opcional. |
| `cloud_uuid` | `str` | não | UUID da nuvem de efeito em área. Doses repetidas da mesma nuvem compartilham esse valor. Presente apenas em doses de nuvens. Opcional. |

## projectile_hit

Um projétil vai atingir uma entidade ou um bloco. Cancelar o impacto em uma entidade deixa o projétil passar por ela e seguir voando. Cancelar o impacto em um bloco deixa o bloco como está e impede o que o projétil faria ali.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | não | O projétil. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade atingida, se houver. Opcional. |
| `pos` | `block_pos` | não | O bloco atingido, se houver. Opcional. |

## explosion

Uma explosão está prestes a quebrar blocos e ferir entidades. Cancelar impede tudo, inclusive o som. Um handler pode tirar blocos de `blocks`; os que adicionar são ignorados. Mudar `power` recalcula os blocos, e então `blocks` é ignorado. Para manter explosões fora de um lugar, `world_guards_set` faz isso sem uma chamada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `center` | `vec3` | não | Seu centro. |
| `power` | `f32` | sim | A potência da explosão. |
| `blocks` | `list:block_pos` | sim | Os blocos que a explosão quebra. |
| `entities` | [`list:handle:entity`](README.md#handles) | não | As entidades alcançadas pela explosão. |
| `cause` | `i32` | não | O tipo de explosão, com os números de causa de `world_guards_set`: 4 para TNT, 5 para creeper, 6 para bola de fogo, 7 para o wither e 8 para qualquer outra. Enviado por hosts a partir da 1.11. Opcional. |
| `source` | `str` | não | O tipo da entidade que explodiu, como `minecraft:tnt`, ou vazio se não houver, como numa cama. Enviado por hosts a partir da 1.11. Opcional. |
| `actor` | `nbt` | não | Quem a provocou, como um composto com o `uuid` em quatro inteiros, quando o servidor sabe. Enviado por hosts a partir da 1.11. Opcional. |

## entity_target

Uma criatura está escolhendo um novo alvo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `target` | [`handle:entity`](README.md#handles) | sim | O novo alvo. É omitido se não houver nenhum. Opcional. |

## portal_use

Um jogador ou outra entidade vai atravessar um portal, antes de a saída ser construída.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `from` | [`handle:world`](README.md#handles) | não | O mundo de onde a entidade sai. |
| `to` | [`handle:world`](README.md#handles) | não | O mundo para o qual ele vai. |
| `entry` | `block_pos` | não | O bloco do portal em `from` que iniciou a viagem. Para um espectador, é o bloco em que ele clicou. Desde a versão 1.115. |
| `gateway_exact` | `bool` | não | Apenas nas passagens do End. Indica se a passagem usa o bloco exato do vínculo. Opcional. |
| `gateway_link` | `block_pos` | não | O bloco de saída salvo, se houver. A busca pode escolher outro ponto de chegada. Opcional. |
| `gateway_destination` | `vec3` | sim | Chegada exata no mesmo mundo para esta viagem. Requer `world_write`. Opcional. |

## chunk_load

Um chunk foi carregado na região.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | não | O chunk. |
| `generated` | `bool` | não | Se acabou de ser gerado. |

## chunk_unload

Um chunk está prestes a ser descarregado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | não | O chunk. |

## block_physics

Um bloco vai reagir à mudança de um vizinho. Cancelar pula a atualização.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco atualizado. |
| `state` | `u32` | não | Seu ID de estado de bloco em tempo de execução. |
| `source` | `block_pos` | não | O bloco vizinho que mudou. |

## redstone_change

A potência do pó de redstone está mudando. Outros componentes não disparam este evento. Um `new_power` alterado é limitado ao intervalo de 0 a 15.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O componente de redstone. |
| `old_power` | `i32` | não | Sua potência antes da mudança. |
| `new_power` | `i32` | sim | Sua potência após a mudança. |

## piston_move

Um pistão vai se estender ou retrair.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O pistão. |
| `extending` | `bool` | não | Se o pistão se estende. |
| `blocks` | `list:block_pos` | não | Os blocos que o pistão move. |
| `destroyed` | `list:block_pos` | não | Os blocos que ele quebra. Desde a 1.5. |
| `affected` | `list:block_pos` | não | Cada posição que o movimento alteraria, uma única vez: o pistão, a cabeça, as posições de origem e destino dos blocos movidos, os blocos quebrados e onde a retração de um pistão grudento para um bloco que ainda se move. Desde a 1.5. |

## weather_change

O clima de um mundo está mudando.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `raining` | `bool` | sim | Se está chovendo. |
| `thundering` | `bool` | sim | Se há trovões. |

## tick_start

Um tick está começando.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `tick` | `i64` | não | O tempo de jogo. |

## tick_end

A fase de processamento do mundo de um tick terminou, em cada região e na fase global.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `tick` | `i64` | não | O tempo de jogo. |

## datapack_reload

Os pacotes de dados foram recarregados, com `/reload` ou pela mudança de quais pacotes estão selecionados. As tags resolvidas podem ter mudado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | não | `core` |

## server_started

O servidor terminou de iniciar e já aceita conexões de jogadores.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `game_port` | `i32` | não | A porta TCP do Java na inicialização. Só aparece quando a porta é conhecida e o provedor de identidade local configurado está ativo. Opcional. |

## server_stopping

O servidor está parando, antes de salvar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | não | `core` |

## autosave

Um salvamento automático está começando. Os dados dos plugins são salvos junto.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | não | `core` |

## plugin_enabled

Outro plugin terminou de carregar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `plugin` | `str` | não | Seu ID. |

## plugin_disabled

Outro plugin foi desativado ou descarregado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `plugin` | `str` | não | Seu ID. |
| `reason` | `str` | não | O motivo: `unload`, `reload`, `faults` ou `budget`. |

## player_login

Um cliente entrou e o servidor verificou o banimento, a lista de permissões e se havia vaga. Se o servidor recusar a entrada, o evento começa cancelado com o motivo. Cancelar recusa a entrada com o motivo. Desfazer o cancelamento permite passar pela verificação que o recusou; as demais continuam valendo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `address` | `str` | não | O endereço do cliente, ou o encaminhado pelo proxy. |
| `transferred` | `bool` | não | Se a conexão veio de uma transferência. |
| `reason` | `text` | sim | O motivo da recusa de entrada se for cancelado. |

## player_transfer

Um jogador vai ser transferido para outro servidor por `/transfer` ou `player_transfer`. Cancelar faz com que ele fique aqui. As transferências da própria reinicialização a quente não disparam este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `host` | `str` | sim | O nome do host ou endereço do servidor. Se estiver vazio, mantém o valor anterior. |
| `port` | `i32` | sim | A porta do servidor. Se estiver fora do intervalo de 1 a 65535, mantém o valor anterior. |

## hot_restart_adopt

Uma reinicialização a quente transferiu um jogador para este processo. Este evento substitui `player_join` e não envia mensagem de entrada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `how` | [`enum:Adoption`](types.md#adoption) | não | Como ocorreu a transferência. |

## player_move

Um jogador se moveu ou virou por conta própria, antes de `player_move_block`. Cancelar o devolve à posição e à direção anteriores.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | `vec3` | não | A posição anterior do jogador. |
| `to` | `vec3` | não | A posição para a qual o jogador vai. |
| `from_yaw` | `f32` | não | O ângulo horizontal antes da mudança. |
| `from_pitch` | `f32` | não | O ângulo vertical antes da mudança. |
| `to_yaw` | `f32` | não | O ângulo horizontal após a mudança. |
| `to_pitch` | `f32` | não | O ângulo vertical após a mudança. |

## tab_complete

Um jogador pediu sugestões de um comando. O host envia as primeiras 1000 que restarem após os manipuladores.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `command` | `str` | não | O que o jogador digitou, sem a barra inicial. |
| `suggestions` | `list:str` | sim | As sugestões. Cada uma substitui o mesmo trecho do comando. |

## virtual_interact

Um jogador atacou ou usou uma entidade falsa visível. Apenas o plugin proprietário recebe este evento, que usa o orçamento do cliente. Nenhuma ação de entidade do vanilla é executada. Os campos `hand`, `hit` e `secondary` vêm do cliente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `object` | [`handle:virtual_object`](README.md#handles) | não | O objeto virtual da entidade falsa ativa, não seu ID de rede. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | não | Atacar ou interagir. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. Omitida em ataques. Opcional. |
| `hit` | `vec3` | não | A posição do acerto relativa à entidade. Omitida em ataques. Opcional. |
| `secondary` | `bool` | não | Se o jogador manteve pressionado o controle de agachar. Omitido em ataques. Opcional. |

## player_death

Um jogador morreu, depois que os itens com Maldição do Desaparecimento sumiram e antes que algo caísse. Com `keepInventory` ligado (ou para um espectador), `drops` fica vazio e `xp` é 0. Outras tabelas de saque não estão em `drops`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | Onde morreu. |
| `drops` | `list:item` | sim | As pilhas do inventário e do equipamento que ele derruba, na ordem dos slots. |
| `xp` | `i32` | sim | A experiência que ele solta. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | Tipo de dano que matou a vítima, se conhecido. Opcional. |
| `attacker` | [`handle:player`](README.md#handles) | não | Jogador conectado que causou o dano fatal, se conhecido. O crédito pela morte pode ser de outro jogador. Opcional. |
| `direct` | `bool` | não | Indica se a própria entidade causadora infligiu o dano, quando ambas as entidades são conhecidas. Opcional. |
| `killer` | [`handle:player`](README.md#handles) | não | Jogador conectado que recebeu o crédito pela morte, se houver. Opcional. |
| `weapon` | `item` | não | Instantâneo da arma do jogador que recebeu o crédito no momento da morte. Opcional. |

## player_swing

O cliente pediu uma animação da mão principal. Ao cancelar, os outros jogadores não a veem. A força do ataque é reiniciada mesmo assim. Pode ser cancelado desde a versão 1.113.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão principal. |
| `item` | `item` | não | A pilha da mão principal, omitida se estiver vazia. Opcional. |
| `sneaking` | `bool` | não | Se o jogador está agachado segundo o servidor. |

## player_slot_change

O cliente solicitou outro espaço da barra rápida. Cancelar mantém e reenvia o anterior sem interromper o uso do item.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `old_slot` | `i32` | não | O espaço atual, de 0 a 8. |
| `new_slot` | `i32` | não | O espaço solicitado, de 0 a 8. |

## falling_block_land

Um bloco em queda se assentou ou soltará um item. Não dispara se o pouso for adiado ou se a entidade expirar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade do bloco, consultável durante o evento. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que pousou. |
| `pos` | `block_pos` | não | A posição onde pousou. |
| `state` | `u32` | não | O estado do bloco que se assentou ou caiu. |
| `dropped` | `bool` | não | Se vai soltar um item em vez de se assentar. |

## resource_pack_status

O cliente informou o estado do pacote. Na configuração o escopo é de rede; no jogo é de região. Não altera o tratamento de pacotes obrigatórios.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão na configuração. Opcional. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador em jogo. Opcional. |
| `pack` | `str` | não | O UUID do pacote com hífens. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | não | O estado informado. |

## player_break_check

Um jogador está prestes a minerar um bloco. Cancelar impede a quebra antes de qualquer mudança no bloco, na ferramenta, nos itens soltos ou nas recompensas dos avanços.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | O ID do estado do bloco em tempo de execução antes da mineração. |
| `op` | `i64` | não | O número da operação nesta sessão do servidor. |
| `origin` | `i64` | não | O número da operação da quebra direta. É igual a `op` nas quebras diretas. |
| `secondary` | `bool` | não | Indica se um plugin solicitou esta quebra. |
| `input_flags` | `i32` | não | Últimos controles de movimento do cliente no tick de execução da quebra (incluindo quebras secundárias): frente 1, trás 2, esquerda 4, direita 8, pular 16, agachar 32, correr 64. Bits superiores não definidos são zerados. Não são códigos de teclas físicas nem prova de movimento. Opcional. |

## player_mined

Um jogador no modo sobrevivência conseguiu minerar um bloco. Só uma quebra direta pode iniciar outra série de solicitações. Requer `mine_as_player`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | O ID do estado do bloco em tempo de execução antes da mineração. |
| `op` | `i64` | não | O número da operação nesta sessão do servidor. |
| `origin` | `i64` | não | O número da operação da quebra direta. É igual a `op` nas quebras diretas. |
| `secondary` | `bool` | não | Indica se um plugin solicitou esta quebra. |
| `xp` | `i32` | não | Experiência direta que permanece na fila após a edição das recompensas. Zero quando indisponível. |
| `instant_xp` | `bool` | sim | Defina como true para solicitar a coleta imediata desta recompensa. O padrão é false. O servidor repara os equipamentos elegíveis e entrega o restante ao jogador. |
| `input_flags` | `i32` | não | Últimos controles de movimento do cliente no tick de execução da quebra (incluindo quebras secundárias): frente 1, trás 2, esquerda 4, direita 8, pular 16, agachar 32, correr 64. Bits superiores não definidos são zerados. Não são códigos de teclas físicas nem prova de movimento. Opcional. |

## player_break_result

O resultado de `try_break_as_player`. Apenas o plugin que fez a solicitação o recebe, desde que continue ativo. Requer `mine_as_player`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `request` | `i64` | não | O número da solicitação. |
| `origin` | `i64` | não | O número da operação da quebra direta original. |
| `op` | `i64` | não | O número da operação da tentativa ou zero se ela foi rejeitada antes da verificação da quebra. |
| `pos` | `block_pos` | não | O bloco solicitado. |
| `reason` | `str` | não | `mined` em caso de sucesso. Caso contrário, `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` ou `not_harvestable`. |
| `check_failed` | `bool` | não | Verdadeiro apenas se uma verificação obrigatória de mineração falhar ou não puder ser executada. O motivo continua sendo `denied`. Um veto por si só não define este campo. Opcional. |

## virtual_menu

Notificação somente leitura para o proprietário de um menu monitorado. Os manipuladores habituais de `container_open` e `inventory_click` ainda podem cancelar a ação.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | não | `virtual` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `uuid` | `str` | não | O UUID do jogador em letras minúsculas e com hífens, mesmo após a desconexão. |
| `view` | `i64` | não | O número de visualização retornado por `inventory_track_virtual`. |
| `key` | `i64` | não | O número que o plugin forneceu ao começar a monitorar o menu. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | não | O que aconteceu com esta visualização. |
| `size` | `i32` | não | O número de espaços de exibição acima do inventário do jogador. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador, apenas enquanto estiver conectado. Opcional. |
| `slot` | `i32` | não | O slot, ou -999 se o clique foi fora da janela. Opcional. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra rápida. Opcional. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. Opcional. |
| `carried` | `item` | não | A pilha no cursor, omitida se vazia. Opcional. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | Um instantâneo somente leitura na ordem dos espaços do menu, válido apenas durante este callback. Com `click`, os espaços do menu e depois os do jogador. Com `closed`, só os do menu, e apenas se os jogadores podiam mover itens nele. Opcional. |

## block_break_check

Antes de simular a quebra do bloco pelo jogador, com dados da entidade de bloco. Exige `action_audit`. O veto é definitivo. Permite apenas consultas, mensagens de log e cancelamento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `record` | `nbt` | não | Registro imutável da ação. Veja os campos no guia de eventos. |

## block_break_committed

Após o jogador remover um bloco. Exige `action_audit`. O registro cobre o alvo e os itens rastreados até o contêiner de origem, sem incluir o tick inteiro.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `record` | `nbt` | não | Registro imutável da ação. Veja os campos no guia de eventos. |

## item_pickup_committed

Após a coleta de um item do chão alterar o inventário do jogador, mesmo em coletas parciais. Exige `action_audit`. Um UUID igual não descarta a possibilidade de fusão de pilhas.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `record` | `nbt` | não | Registro imutável da ação. Veja os campos no guia de eventos. |

## world_restore_result

O resultado de `world_restore`. Apenas o plugin que fez a solicitação o recebe, desde que continue ativo. Requer `action_audit`. Um conflito não altera nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `request` | `i64` | não | O número da solicitação. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `record` | `nbt` | não | O resultado, a `key` do plano e os conflitos, se houver. Veja os campos no guia de mundos e blocos. |

## brew

No último tick de uma preparação válida, antes de consumir o ingrediente. Cancelar preserva os itens e pausa o preparo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do suporte. |
| `pos` | `block_pos` | não | O suporte de poções. |
| `ingredient` | `item` | não | A pilha do ingrediente antes do consumo de uma unidade. |
| `bottles` | `nbt` | não | Pilhas de entrada por espaço de garrafa ocupado (`0`, `1`, `2`). |
| `recipes` | `nbt` | não | IDs das receitas correspondentes por espaço de garrafa. |
| `results` | `nbt` | sim | Pilhas de saída por espaço de garrafa. Substitua todo o composto de uma vez, mantendo as chaves e um item por espaço alterado. |
| `ticks` | `i32` | não | Duração total do preparo em ticks. |

## brew_start

Depois que o suporte gasta uma carga de combustível para iniciar um novo preparo. Um preparo salvo não reinicia ao ser carregado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do suporte. |
| `pos` | `block_pos` | não | O suporte de poções. |
| `ingredient` | `item` | não | A pilha do ingrediente antes do consumo de uma unidade. |
| `bottles` | `nbt` | não | Pilhas de entrada por espaço de garrafa ocupado (`0`, `1`, `2`). |
| `recipes` | `nbt` | não | IDs das receitas correspondentes por espaço de garrafa. |
| `ticks` | `i32` | sim | Tempo de preparo calculado. Defina de 1 a 32767 ticks para mudar o tempo total e o restante. |

## player_use_item

Antes de usar o item na mão sem direcionar a ação a um bloco ou entidade. O cliente também pode pedir isso após uma interação sem efeito. O cancelamento impede o uso normal e a recarga da substituição.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `item` | `item` | não | A pilha de itens. |
| `sneaking` | `bool` | não | Se o jogador está agachado segundo o servidor. |
| `handled` | `bool` | sim | Defina como true para substituir o uso normal. O tempo de recarga solicitado se aplica ao item original. O item fica na mão, a menos que `after_use` ou uma transação o altere. |
| `cooldown_ticks` | `i32` | sim | De 1 a 72000 para iniciar uma recarga com essa duração em ticks no grupo normal do item, com o uso substituído ou não. Ela começa com o uso e substitui a recarga do próprio item. Com 0 nenhuma é iniciada, e um uso normal mantém a do item. |
| `after_use` | `item` | sim | Pilha proposta. Exige `world_write`. Um composto vazio esvazia a mão. Uma sequência de bytes vazia retira a proposta. Pilhas inválidas ou que não podem ser salvas, aumentos na quantidade e alterações do ID do item ou do `use_cooldown` em vigor resultam em `bad_argument`. Depois de uma transação no mesmo uso, o resultado é `conflict`. A proposta é descartada se `handled` for false quando o manipulador retornar. `Observe` vê a proposta antes da aplicação. Se o uso for cancelado ou o conteúdo da mão mudar, a alteração e a recarga serão descartadas. Opcional. |

## player_crafted

Um lote de fabricação, na ordem de conclusão, após a confirmação do clique inteiro. Cliques rejeitados não geram avisos.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `recipe` | `str` | não | O ID da receita. |
| `result` | `item` | não | O resultado aprovado antes do processamento de mapas e das alterações em itens descartados. |
| `grid` | `nbt` | não | Pilhas no início deste lote por índice do espaço, a partir de zero e por linha. Espaços vazios são omitidos. |
| `width` | `i32` | não | Largura da grade, 2 para o inventário ou 3 para a bancada. |
| `batch` | `i32` | não | Número do lote neste clique, começando em um. |
| `batches` | `i32` | não | Número total de lotes confirmados neste clique. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra de acesso rápido. |

## player_effect_removed

Um efeito saiu da lista ativa de um jogador conectado. A notificação chega em ordem na próxima barreira de plugins. Promover um efeito oculto é uma atualização. Reinícios silenciosos ao morrer e desconexões não geram este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito removido. |
| `active_again` | `bool` | não | Indica se o mesmo tipo de efeito voltou a ficar ativo quando a notificação foi enviada. |

## player_item_wear

Perda líquida de durabilidade após encantamentos e reparos no mesmo tick, como Remendo, agrupada por jogador no próximo tick com uma entrada por espaço desgastado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `changes` | `nbt` | não | Lista de compostos com slot (índice 0-45 do menu do jogador, ou 46 para o cursor do menu aberto), item (pilha antes da primeira mudança de durabilidade desse item no tick), max e left (durabilidade restante, 0 quando quebrado). |

## player_equipment_changed

Equipamento final do jogador na sincronização dos plugins. A primeira observação, o renascimento e o recarregamento do plugin geram um novo retrato. Depois, as mudanças são agrupadas, inclusive as de quantidade e componentes. Slots vazios são omitidos.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que veste ou segura os itens. |
| `revision` | `i64` | não | Número positivo de observação nesta conexão. Cada nova revisão substitui a anterior por completo. |
| `initial` | `bool` | não | Verdadeiro em um novo retrato, mesmo com todos os slots vazios. |
| `before` | `nbt` | não | Equipamento anterior por slot ou um composto vazio em um novo retrato. |
| `after` | `nbt` | não | Pilhas atuais por slot (mainhand, offhand, feet, legs, chest, head, body, saddle). |
| `unavailable` | `bool` | não | Verdadeiro quando o equipamento não cabe no evento. Ambos os compostos ficam vazios. Descarte os bônus anteriores e aguarde um novo retrato. Opcional. |

## player_action

Ação já realizada pelo jogador. Não pode ser cancelada. Os dados opcionais descrevem apenas esta ação.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Jogador que agiu. |
| `world` | [`handle:world`](README.md#handles) | não | Mundo da ação. |
| `action` | `str` | não | Chave da ação. Consulte o guia de eventos. |
| `tick` | `i64` | não | Tick do servidor. |
| `x` | `f64` | não | Coordenada x do jogador. |
| `y` | `f64` | não | Coordenada y do jogador. |
| `z` | `f64` | não | Coordenada z do jogador. |
| `target` | `i32` | não | ID temporário da entidade nesse mundo, sem validade permanente. Opcional. |
| `item` | `str` | não | Chave do item associado. Opcional. |
| `weapon` | `str` | não | Chave do arco ou da besta que disparou o projétil, se conhecida. Opcional. |
| `slot` | `str` | não | Espaço do item reparado. Opcional. |
| `amount` | `i32` | não | Pontos de durabilidade restaurados. Opcional. |
| `block` | `block_pos` | não | O bloco alvo, quando a ação tem um. Opcional. |
| `mend_slot` | `i32` | não | Índice do item no inventário no momento do reparo, ou -1 fora do inventário. Apenas para `mending`. Opcional. |
| `xp_spent` | `i32` | não | Experiência gasta nesta etapa de `mending`. Um reparo gratuito indica zero. Opcional. |
| `xp_left` | `i32` | não | Experiência restante logo após esta etapa de `mending`, antes de outro reparo ou do evento de ganho de experiência. Opcional. |
| `xp_source` | `str` | não | Origem da experiência de `mending`, que pode ser `orb` ou `mining`. Opcional. |

## block_placed

Colocação confirmada do bloco principal após as atualizações. Use block_place para cancelar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Jogador que agiu. |
| `world` | [`handle:world`](README.md#handles) | não | Mundo da ação. |
| `pos` | `block_pos` | não | Posição do bloco principal. |
| `state` | `u32` | não | ID do estado final. |
| `against` | `block_pos` | não | Bloco clicado. |
| `hand` | [`enum:Hand`](types.md#hand) | não | Mão usada. |
| `item` | `str` | não | Chave do item original. |
| `tick` | `i64` | não | Tick do servidor. |

## piston_committed

O pistão iniciou o movimento. Confira o estado final do destino antes de ativar um dispositivo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | Mundo da ação. |
| `pos` | `block_pos` | não | Posição do pistão. |
| `extending` | `bool` | não | Indica se está estendendo. |
| `blocks` | `list:block_pos` | não | Origens na ordem de movimento. |
| `destinations` | `list:block_pos` | não | Destino de cada origem. |
| `states` | `nbt` | não | Vetor de inteiros com os IDs dos estados de origem na mesma ordem. |
| `destroyed` | `list:block_pos` | não | Posições destruídas. |

## player_attack_entity

Um jogador está prestes a golpear com a própria mão uma entidade ao seu alcance: uma criatura, outro jogador, uma moldura, um quadro, um suporte de armadura, um veículo ou qualquer outra que possa ser atingida. Um golpe em arco e uma estocada perguntam uma vez para cada entidade que alcançam. Cancelar deixa a entidade como está, sem dano, repulsão nem fogo. Projéteis não disparam este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade, que pode ser um jogador. |

## player_boxes_changed

Um jogador está em outras caixas etiquetadas do `world_guards_set` deste plugin em relação a um tick atrás: andou, estava montado, foi teletransportado, mudou de mundo ou entrou no servidor, ou as próprias caixas mudaram. Só o plugin dono das caixas é avisado, no máximo uma vez por tick e depois do movimento. Quem deixa o servidor não é informado como saindo de caixas; `player_quit` informa. Para impedi-lo de entrar ou sair, recuse 45 ou 46 na caixa.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que está agora, onde ficam as caixas em que entrou. |
| `change` | `nbt` | não | Um compound com dois arrays de inteiros de etiquetas: `entered` (em que entrou) e `left` (de que saiu). Estas podem ser do mundo em que estava antes. |

## player_experience_gain

Um jogador está prestes a ganhar experiência de um orbe ou de uma colheita recebida com `instant_xp`, depois que Remendo pegou a parte dele. Se cancelado, o jogador não ganha nada e o orbe é consumido mesmo assim. Comandos, progressos e plugins não o disparam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `amount` | `i32` | sim | Pontos de experiência, no mínimo 0. |
| `reason` | `str` | não | De onde vêm: `orb` ou `mining`. |

## player_level_change

O nível de um jogador não é mais o último que os plugins conheciam, seja qual for a causa: experiência, encantamento, uma bigorna, um comando, um plugin ou renascer sem ele. Chega na próxima barreira de plugins, com as mudanças intermediárias reunidas em uma só. Entrar no servidor não o dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `old_level` | `i32` | não | O nível anterior. |
| `new_level` | `i32` | não | O nível atual. |

## world_state_change

A hora de um mundo foi movida, seu relógio começou ou parou, ou seu clima, dificuldade, PvP ou surgimento de mobs não é mais o que era, seja qual for a causa. A passagem do tempo não o dispara. Entregue na próxima barreira de plugins, na ordem em que as coisas mudaram, um evento para cada mundo e campo, com as mudanças intermediárias unidas em uma. `weather_change` pode recusar o clima antes.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | não | O que mudou. |
| `cause` | [`enum:StateCause`](types.md#statecause) | não | O que mudou isso, o último caso tenham sido vários. |
| `before` | `i64` | não | O valor anterior, conforme `what`. |
| `after` | `i64` | não | O valor para o qual mudou. Um relógio em andamento pode ter avançado desde então. |

## game_rule_change

Uma regra do jogo tem um novo valor. Entregue na próxima barreira de plugins, em ordem com `world_state_change`, com as mudanças intermediárias unidas em uma. Definir uma regra com o valor que ela já tem não o dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `rule` | `str` | não | O ID da regra, como `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | não | O que a mudou, o último caso tenham sido vários. |
| `before` | `str` | não | O valor anterior: `true`, `false` ou um número inteiro. |
| `after` | `str` | não | O valor atual. |

## player_advancement_awarded

Este evento informa qual critério completou um progresso. Ocorre antes das recompensas e dos anúncios, que podem atrasar. Se o progresso for revogado e concluído de novo, outra notificação será enviada. Conceder o mesmo critério duas vezes não tem efeito. Concluir o progresso durante uma chamada ao vivo de um plugin, inclusive por meio de `live_player_grant`, não dispara este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que concluiu o progresso. |
| `advancement` | `str` | não | O ID do progresso no registro, como `minecraft:story/root`. |
| `criterion` | `str` | não | O critério cuja concessão completou o progresso. |

## projectile_launch

Este evento ocorre antes que um jogador lance uma flecha, um foguete com uma besta, uma poção arremessável, uma pérola do End, uma bola de neve, uma bola de gelo, um ovo, um frasco de experiência, uma carga de vento ou um anzol. Cada disparo pode ser cancelado separadamente. O cancelamento impede que o projétil apareça e que os encantamentos associados à sua criação sejam ativados. O uso do item continua contando, inclusive o consumo do item e o desgaste da arma. Só é possível alterar `velocity`. O identificador `projectile` só tem um retrato depois que a entidade entra no mundo. Anzóis não têm `item`. Arremessar um tridente não dispara este evento e mantém o comportamento normal do inventário e do projétil. Disparos de criaturas, ejetores, foguetes usados com a mão, entidades invocadas, transferências e carregamentos de entidades também não disparam o evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que lança o projétil. |
| `projectile` | [`handle:entity`](README.md#handles) | não | O projétil prestes a ser lançado. Seu identificador é atribuído antes que ele entre no mundo. |
| `shooter` | [`handle:entity`](README.md#handles) | não | O identificador de entidade do jogador que lança o projétil. |
| `item` | `str` | não | O ID de registro do item usado como projétil ou da pilha que lhe deu origem, como `minecraft:arrow`. Ausente para anzóis. Opcional. |
| `pos` | `vec3` | não | A posição de lançamento, em blocos. |
| `velocity` | `vec3` | sim | A velocidade inicial, em blocos por tick. Cada componente alterado deve ser finito e estar entre -10 e 10, inclusive. |
| `fishing_max_distance` | `f64` | sim | Somente ao lançar a vara de pesca. O mais longe que o anzol pode ficar de seu dono, em blocos, 32 no início. Um handler pode definir um valor acima de 0 e até 512 e não pode apagá-lo. Opcional. |

## recipe_book_place

Um jogador escolheu uma receita no livro de receitas, então o servidor está prestes a mover os itens dele para a grade de fabricação ou a fornalha aberta. Chega mesmo quando ele tem itens de menos e só veria o que falta. Cancelar não move nada. Nenhum `inventory_click` chega por isso. Também chega com `crafting_transfer`, quando o jogador tem os itens e eles formam uma receita.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | O inventário aberto. |
| `recipe` | `str` | não | O ID da receita. |
| `all` | `bool` | não | Se pediu tantos quanto couberem, com shift-clique. |

## player_attack_block

Um jogador clicou com o botão esquerdo em um bloco: começa a cavá-lo, ou o quebra na hora no modo criativo ou quando ele quebra com um golpe. É consultado antes que algo aconteça com ele, ou seja, antes que um bloco musical toque, um minério de redstone acenda ou os efeitos de golpe de uma ferramenta rodem, e antes de `player_break_check`. Cancelar deixa o bloco como está e encerra a escavação, então manter o botão pressionado também não o quebra; o bloco e o que há nele, como o texto de uma placa, são enviados de novo ao jogador. Não é consultado para um bloco fora de alcance, na proteção do spawn ou além da borda do mundo, para um que uma caixa de proteção impede o jogador de quebrar ou que está oculto para ele, nem quando o modo aventura não o deixa quebrá-lo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que o jogador está. |
| `pos` | `block_pos` | não | O bloco. |
| `face` | [`enum:Face`](types.md#face) | não | A face do bloco em que se clicou. |
| `state` | `u32` | não | Seu ID de estado de bloco em tempo de execução. |
| `item` | `item` | não | O item na mão principal, omitido se vazia. Opcional. |

## projectile_prepare

Disparado uma vez antes que o jogador carregue uma besta, dispare uma salva, arremesse um item, lance o anzol, lance um olho do End ou use um foguete. Cancelar preserva a munição, a carga e a durabilidade. Carregar e disparar são usos separados. Recolher a linha e usar Correnteza não disparam o evento. Pular a consulta também impede o uso. O olho do End faz a consulta antes de buscar uma fortaleza.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que usa o item. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `item` | `item` | não | A pilha completa na mão antes do uso, com todos os projéteis carregados. |
| `ammo` | `item` | não | A pilha de munição escolhida antes da retirada ou o primeiro projétil carregado ao disparar uma besta. Ausente quando não há munição separada. Opcional. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | não | Indica se o jogador está carregando ou disparando. |
| `power` | `f32` | não | Força do disparo do arco, de 0,1 a 1. Ausente para outros itens. Opcional. |

## projectile_fired

Disparado uma vez por projétil de jogador aceito pelo mundo, incluindo tridentes arremessados, foguetes lançados à mão e olhos do End. Não ocorre se o lançamento for cancelado ou a geração for recusada. Executado antes dos encantamentos de geração. O servidor pode pular a notificação se o orçamento do jogador acabar ou se o evento for grande demais. Não use essas notificações para contar munição.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que usa o item. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `item` | `item` | não | A pilha completa na mão antes do uso, com todos os projéteis carregados. |
| `ammo` | `item` | não | A flecha ou o foguete que a arma realmente disparou. Ausente quando não há munição separada. Opcional. |
| `projectile` | [`handle:entity`](README.md#handles) | não | O projétil aceito. Use este identificador para reconhecê-lo em `projectile_hit`. |
| `shot` | `i64` | não | Número positivo do disparo na conexão atual do jogador. Todos os projéteis de uma salva têm o mesmo número. |
| `index` | `i32` | não | Posição na salva a partir de 0. Vale 0 para um disparo único. Projéteis cancelados, recusados ou ignorados deixam lacunas. |

## item_damage

Um item que o jogador usa ou veste está prestes a perder durabilidade. Cancelar poupa o item e a ação continua.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | A pilha antes da alteração. |
| `slot` | `i32` | não | Espaço original do inventário ou -1 para um item no cursor ou fora do inventário. |
| `amount` | `i32` | sim | Durabilidade perdida após os encantamentos. Use zero para evitar a perda. |
| `asked` | `i32` | não | Custo de durabilidade antes dos encantamentos. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que usa ou veste o item. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da entidade. |
| `equipment` | `str` | não | O espaço de equipamento, como mainhand ou chest. |
| `left` | `i32` | não | Durabilidade restante antes da alteração. |
| `max` | `i32` | não | Durabilidade máxima. |
| `can_break` | `bool` | não | Indica se esse uso pode quebrar o item. |

## mob_item_damage

O equipamento de uma criatura está prestes a perder durabilidade. Cancelar evita o desgaste.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que usa ou veste o item. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da entidade. |
| `equipment` | `str` | não | O espaço de equipamento, como mainhand ou chest. |
| `item` | `item` | não | A pilha antes da alteração. |
| `amount` | `i32` | sim | Durabilidade perdida após os encantamentos. Use zero para evitar a perda. |
| `asked` | `i32` | não | Custo de durabilidade antes dos encantamentos. |
| `left` | `i32` | não | Durabilidade restante antes da alteração. |
| `max` | `i32` | não | Durabilidade máxima. |

## item_mend

A experiência vai reparar um item. Cancelar deixa o item como está e dá ao jogador a experiência restante.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | A pilha antes da alteração. |
| `slot` | `i32` | não | Espaço original do inventário ou -1 para um item no cursor ou fora do inventário. |
| `orb` | [`handle:entity`](README.md#handles) | não | A esfera de experiência. Omitida para experiência de mineração. Opcional. |
| `points` | `i32` | não | Experiência ainda disponível. |
| `amount` | `i32` | sim | Durabilidade a restaurar. Pode passar de worth até o limite do dano no destino. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da entidade. |
| `equipment` | `str` | não | O espaço de equipamento, como mainhand ou chest. |
| `target` | `i32` | sim | O espaço a reparar. Aceita um índice do inventário de 0 a 40. |
| `worth` | `i32` | não | Durabilidade que a experiência disponível poderia recuperar. |
| `left` | `i32` | sim | Experiência a manter, de zero a points. O custo normal é arredondado para baixo e pode ser zero. Opcional. |

## anvil_prepare

Uma bigorna calcula o que suas pilhas produzem depois que uma delas ou o nome muda. Não é disparado com o primeiro espaço vazio. O que os manipuladores deixam é o que o menu mostra, o que se ganha ao pegar o resultado e quanto custa. Se for cancelado, não há nada para pegar. Pegar o resultado esvazia o primeiro espaço, usa `materials` itens do segundo e `cost` níveis, e pode danificar a bigorna. Um jogador no criativo não paga nada e não tem `limit`. Se as pilhas não couberem no evento, o servidor registra um aviso e usa o resultado do jogo base.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A bigorna; omitida se foi aberta sem um bloco. Opcional. |
| `first` | `item` | não | A pilha no primeiro espaço. |
| `second` | `item` | não | A pilha no segundo espaço; omitida se estiver vazio. Opcional. |
| `name` | `str` | não | O nome digitado, com no máximo 50 caracteres, vazio se não houver. O cliente envia um a cada tecla. |
| `result` | `item` | sim | O que é produzido; omitido se não for nada. Está presente mesmo quando é caro demais para ser oferecido. Defina-o para produzir algo que o jogo base não produz. Opcional. |
| `cost` | `i32` | sim | Os níveis que custa, de 0 a 32767. Com 0, é de graça. |
| `materials` | `i32` | sim | Quantos itens da segunda pilha são usados, no máximo os que houver. |
| `limit` | `i32` | sim | O custo a partir do qual é caro demais: 40 no jogo base, no mínimo 1. Só mudar o nome nunca é. O cliente mostra "Muito caro!" a partir de 40, seja qual for este valor, mas o resultado pode ser pego. |
| `uncapped` | `item` | não | O que seria produzido sem limitar nenhum encantamento ao seu nível máximo; omitido se não houver diferença. Opcional. |
| `uncapped_cost` | `i32` | não | Quanto `uncapped` custaria. O valor pode passar de 32767. O manipulador pode definir `cost` em no máximo 32767. Opcional. |

## grindstone_prepare

Um rebolo calcula o que suas pilhas produzem depois que uma delas muda. Não é disparado com os dois espaços vazios. O que os manipuladores deixam é o que o menu mostra e o que se ganha ao pegar o resultado. Se for cancelado, não há nada para pegar. Pegar o resultado esvazia os dois espaços. Os dois espaços de entrada continuam aceitando apenas os itens que o jogo base permite, ou seja, itens que podem sofrer desgaste ou que têm encantamentos. Se as pilhas não couberem no evento, o servidor registra um aviso e usa o resultado do jogo base.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O rebolo; omitido se foi aberto sem um bloco. Opcional. |
| `first` | `item` | não | A pilha no espaço de cima; omitida se estiver vazio. Opcional. |
| `second` | `item` | não | A pilha no espaço de baixo; omitida se estiver vazio. Opcional. |
| `result` | `item` | sim | O que é produzido; omitido se não for nada. Defina-o para produzir algo que o jogo base não produz. Opcional. |
| `xp_min` | `i32` | sim | A menor experiência que solta, de 0 a 1000000. |
| `xp_max` | `i32` | sim | A maior experiência que solta, de 0 a 1000000. A quantidade é sorteada entre as duas quando o resultado é pego. Abaixo de `xp_min`, conta como `xp_min`. |

## enchanting_prepare

Uma mesa de encantamentos calcula suas três ofertas depois que seu item ou seu lápis-lazúli muda. É disparado com qualquer item, e nunca sem um. O que os manipuladores deixam é o que o menu mostra e o que cada botão dá. Se for cancelado, não há ofertas. A semente continua a mesma.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A mesa; omitida se foi aberta sem um bloco. Opcional. |
| `item` | `item` | não | O item. |
| `enchantable` | `bool` | não | Se o jogo base encanta o item em uma mesa. Ele não cria ofertas para o que não encanta, mas um manipulador pode criar. |
| `shelves` | `i32` | não | Estantes que alcançam a mesa, de 0 a 32. O jogo base conta no máximo 15. |
| `lapis` | `i32` | não | Lápis-lazúli na mesa. |
| `seed` | `i32` | não | A semente com que as ofertas são criadas. |
| `offers` | `list:nbt` | sim | As três ofertas de cima para baixo, cada uma um composto com `required_level`, o nível que pede, de 0 a 32767, 0 se não houver oferta; `enchantments`, tudo o que ela dá, como níveis de 1 a 255 por ID; e `clue` e `clue_level`, o que é mostrado ao jogador. Sem `clue`, o servidor escolhe um dos que a oferta dá, e com ele vazio nenhum é mostrado. A primeira usa 1 nível e 1 lápis-lazúli, a segunda 2 e a terceira 3. Mudar o que uma oferta dá também leva a dica para algo que ela ainda dá, a menos que a dica seja mudada junto. |

## enchanting_apply

Um jogador está prestes a encantar um item em uma mesa de encantamentos. Ele tem o nível e o lápis-lazúli que a oferta pede, a não ser no criativo. Se for cancelado, nada é gasto, e as ofertas e a semente continuam como estavam. Não é disparado para uma oferta que não dá nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A mesa; omitida se foi aberta sem um bloco. Opcional. |
| `button` | `i32` | não | A oferta, de 0 a 2 de cima para baixo. |
| `item` | `item` | sim | O item antes de ser encantado. Defina-o para encantar outro no lugar. Um livro vira um livro encantado depois. |
| `enchantments` | `nbt` | sim | O que ele está prestes a receber, como níveis de 1 a 255 por ID. Um encantamento que o item já tenha em um nível maior fica nesse nível. Um composto vazio não adiciona nenhum, mas o resto acontece mesmo assim. |
| `clue` | `str` | não | O encantamento mostrado ao jogador; omitido se não houver. Opcional. |
| `clue_level` | `i32` | não | O nível de `clue`. Opcional. |
| `required_level` | `i32` | não | O nível que a oferta pede. |
| `levels` | `i32` | sim | Níveis que gasta, de 1 a 3 no jogo base, no mínimo 0. Um jogador no criativo também os paga. Se outro jogador tiver menos, nada acontece. |
| `lapis` | `i32` | sim | Lápis-lazúli que gasta, de 1 a 3 no jogo base, no mínimo 0. Um jogador no criativo não paga nenhum. Se a mesa tiver menos, nada acontece. |

## smithing_prepare

A bancada de ferraria encontrou um resultado para os itens atuais. Os manipuladores podem alterá-lo e definir quantos moldes e adições consumir. Sempre se gasta um item base. Cancelar deixa o espaço do resultado vazio. Cada novo resultado exige uma decisão, mesmo com itens empilhados. Se as pilhas não couberem no evento, o servidor registra um aviso e usa o resultado do jogo base.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A bancada, omitida se foi aberta sem um bloco. Opcional. |
| `recipe` | `str` | não | O ID da receita encontrada, se houver. Atualmente, o evento só é disparado quando há uma receita correspondente. Opcional. |
| `template` | `item` | não | A pilha de moldes, se houver. Opcional. |
| `base` | `item` | não | A pilha base. |
| `addition` | `item` | não | A pilha de adições, se houver. Opcional. |
| `result` | `item` | sim | O resultado que o jogador receberá, omitido quando não há resultado. Para removê-lo, defina uma sequência vazia de bytes. Opcional. |
| `template_cost` | `i32` | sim | Quantos moldes usar, de zero à quantidade no espaço. |
| `addition_cost` | `i32` | sim | Quantas adições usar, de zero à quantidade no espaço. |

## projectile_enter_liquid

Um projétil entrou na água ou na lava. O servidor registra cada entrada ao longo do trajeto, inclusive em blocos encharcados, e examina até 256 células por trecho. Surgir ou permanecer no líquido não conta como entrada. Não é possível cancelar este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | não | O projétil. Compare o identificador com o de `projectile_fired` para saber qual item o lançou. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do projétil. |
| `pos` | `block_pos` | não | O primeiro bloco do trecho de líquido em que o projétil entrou. |
| `fluid` | `str` | não | `minecraft:water` ou `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | não | A entidade viva à qual o projétil pertence, se estiver disponível neste mundo. Opcional. |

## jukebox_playlist_advance

Uma jukebox está prestes a trocar um disco com o recipiente acima dela. Cancelar mantém as duas pilhas no lugar. O cursor fica no espaço escolhido. Se o disco anterior ia tocar de novo, ele toca. Uma jukebox vazia pode tentar novamente no próximo tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A jukebox. |
| `playlist` | `block_pos` | não | O recipiente acima dela. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | Uma cópia da lista de reprodução somente para leitura, válida apenas neste manipulador. Em um baú duplo, só a metade acima da jukebox. |
| `slot` | `i32` | não | O espaço escolhido na lista, contado a partir de zero. |
| `next_disc` | `item` | não | O disco nesse espaço. |
| `current_disc` | `item` | não | O disco na jukebox, omitido quando vazia. Opcional. |

## experience_orb_rules

Define como os orbes de experiência se juntam e são coletados em todos os mundos neste tick. Cada tick começa com os valores padrão do Vanilla.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | sim | A quantos blocos além de cada lado da sua caixa delimitadora um orbe procura outros para se juntar, de 0 a 8. O padrão é 0,5. |
| `combine_values` | `bool` | sim | Se orbes de qualquer valor se juntam em um só com o total, até 32.767 pontos de experiência. O padrão é false, e só se juntam os mesmos orbes que no Vanilla. |
| `pickup_limit` | `i32` | sim | Quantos orbes um jogador coleta de uma vez, de 1 a 1.024. O padrão é 1. Com espera 0, podem vir de várias pilhas. Caso contrário, só da primeira. |
| `pickup_delay` | `i32` | sim | Ticks até a próxima coleta, de 0 a 20. O padrão é 2. |

## player_client_tick_end

O servidor está processando um pacote `client_tick_end` antes de zerar os indicadores de movimento do jogador. O cliente pode enviar vários em um tick do servidor ou nenhum.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## player_sign_command

Disparado antes de cada comando do lado clicado de uma placa com comandos habilitados. Cancelar interrompe o comando e o restante das ações do clique. Só um plugin com `console` pode alterar o comando.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que clicou na placa. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da placa. |
| `pos` | `block_pos` | não | A posição do bloco da placa. |
| `front` | `bool` | não | Verdadeiro para a frente da placa e falso para o verso. |
| `command` | `str` | sim | O comando sem a primeira `/` inicial, se houver. |

## player_natural_spawning

Chamado no máximo uma vez por tick para cada jogador que não seja espectador, antes da geração natural e somente quando algum tipo de criatura está abaixo do seu limite. Um jogador que está se desconectando não é consultado e conta com o raio padrão. Cancelar exclui a contribuição desse jogador naquele tick. Outro jogador ainda pode permitir o mesmo chunk.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador, inclusive no modo criativo. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do jogador. |
| `radius` | `i32` | sim | O raio em chunks, inicialmente 8. Aceita inteiros de 0 a 8. Zero não contribui com nenhum chunk. Um grupo só pode começar em um chunk válido cuja distância horizontal até o centro em blocos seja menor que 16 vezes o raio. |

## fishing_hook_state

Um anzol está prestes a mudar de estado. Não é possível cancelar a mudança. Lançar ou remover o anzol não gera esse aviso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | não | O anzol. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que está o anzol. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | não | O estado atual. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | não | O próximo estado. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que está pescando, se ainda estiver neste mundo. Opcional. |

## entity_land

Um jogador ou entidade viva caiu sobre um bloco. Cancelar impede a reação do bloco à queda e o dano.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que pousou. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco sob a entidade. |
| `state` | `u32` | não | O ID de execução do estado do bloco. |
| `distance` | `f64` | sim | A distância da queda em blocos, finita e não negativa. |

## player_teleport_result

Só a instância do plugin que chamou `player_teleport_request` recebe o resultado. Exige `world_write`. O destino só aparece se o movimento foi concluído.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `request` | `i64` | não | O número retornado pela chamada. |
| `reason` | `str` | não | `moved` em caso de sucesso, `unavailable` se o jogador saiu, está morto ou renascendo, ou se faltar o mundo, `unloaded` se faltarem chunks ou `denied` se o movimento foi recusado. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo após a viagem. Opcional. |
| `position` | `vec3` | não | A posição dos pés após redirecionamentos. Opcional. |
| `yaw` | `f32` | não | O ângulo horizontal final em graus. Opcional. |
| `pitch` | `f32` | não | A inclinação final em graus. Opcional. |

## phantom_spawn

O gerador de fantasmas por insônia encontrou um lugar para um grupo. Antes de criar o grupo, consulta cada membro uma vez. Cancelar pula um membro. Cada fantasma criado ainda dispara entity_spawn.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador cuja falta de sono provocou o surgimento do grupo. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco proposto para todo o grupo. |
| `index` | `i32` | não | A posição do membro no grupo original, a partir de zero. |
| `count` | `i32` | não | O número de fantasmas sorteado antes dos cancelamentos. |
| `abort_group` | `bool` | sim | Defina como true e cancele para pular o restante do grupo desse jogador. O padrão é false. Os outros jogadores mantêm sua vez. |

## entity_effect_tick

Um efeito ativo está prestes a agir. O cancelamento pula apenas esta ação. A contagem do tempo continua.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O jogador, a criatura ou o suporte de armaduras afetado. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito de estado ativo. |
| `duration` | `i32` | não | Ticks restantes antes desta ação, ou -1 para um efeito infinito. |
| `amplifier` | `i32` | não | O nível do efeito menos um. |
| `flags` | `u32` | não | Some 1 para efeito ambiente, 2 para partículas e 4 para o ícone. |
| `player` | [`handle:player`](README.md#handles) | não | Presente apenas quando a entidade afetada é um jogador. Opcional. |

## fishing_hook_progress

Um peixe começou a se aproximar, mordeu a isca ou escapou. Esse aviso não pode ser cancelado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | não | O anzol. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que está o anzol. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | não | O que acabou de acontecer no anzol. |
| `ticks` | `i32` | não | O novo contador de aproximação ou de fisgada, ou zero se o peixe escapou. A chuva e a cobertura alteram a velocidade de aproximação. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que está pescando, se ainda estiver neste mundo. Opcional. |

## player_block_contact

Um jogador toca um dos blocos nativos listados no guia de eventos, como fogo ou uma teia. Versões posteriores podem adicionar outros. Cancelar ignora apenas a reação desse bloco a esse contato. O mesmo bloco pode perguntar de novo no próximo tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco tocado pelo jogador. |
| `state` | `u32` | não | O ID de execução do estado do bloco. |

## player_spin_contact

Antes que um jogador em rotação atinja outro jogador, uma criatura ou um suporte de armaduras. Cancele para pular esse alvo. A rotação pode atingir o próximo no mesmo tick. Um golpe permitido encerra a rotação e inverte o movimento como de costume. O cliente ainda pode prever um rebote.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade, que pode ser um jogador. |

## thrown_egg_hatch

Um ovo arremessado atingiu algo. O cancelamento impede que qualquer mob nasça desse ovo. Ovos que chocam como blocos, como os de tartaruga, não fazem parte.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | não | O ovo no impacto. Consulte seu estado durante esta chamada. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo onde ocorreu o impacto. |
| `item` | `item` | não | A pilha de itens que o ovo carregava. |
| `shooter` | [`handle:entity`](README.md#handles) | não | A entidade viva que o lançou, se ainda estiver disponível neste mundo. Opcional. |
| `rolled` | `i32` | não | Quantas galinhas o ovo sorteou, de 0 a 4. Não muda quando `count` é alterado. |
| `count` | `i32` | sim | Quantidade de mobs que o servidor tentará fazer nascer, de 0 a 4. Alterações exigem `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | sim | O tipo de mob que pode ser invocado, inicialmente `minecraft:chicken`. Alterações exigem `world_write`. |

## entity_construct

Um padrão completo está prestes a se transformar em um golem ou Wither. Cancelar mantém o padrão intacto.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade proposta. Leia seu estado durante esta chamada. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo que contém o padrão. |
| `blocks` | `list:block_pos` | não | Posições do padrão na ordem de remoção, incluindo os espaços que precisam ser ar. |
| `states` | `nbt` | não | Vetor de inteiros com os IDs de estado de bloco em tempo de execução, na ordem de `blocks`. |

## sulfur_cube_swallow

Um cubo de enxofre aceitou um bloco da mão de um jogador. Cancele para manter as duas pilhas no lugar. Alterar o item proposto requer `world_write` e mantém intacta a pilha do jogador.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | O cubo de enxofre. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. |
| `old` | `item` | não | O bloco que o cubo expeliria, se houver. Opcional. |
| `item` | `item` | sim | Um bloco para engolir. O bloco final precisa ser aceito e de um tipo diferente do anterior. |

## sulfur_launch

Um gêiser de enxofre potente impulsionou uma entidade para cima. Cada impulso aplicado é informado, inclusive em jogadores. O filtro seleciona a entidade lançada. A chamada é pulada se os plugins não tiverem mais tempo nesse tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco de enxofre potente. |
| `source` | `block_pos` | não | O ponto onde o gêiser emerge acima da água. |
| `velocity` | `vec3` | não | Velocidade adicionada pelo impulso em blocos por tick. |
| `motion` | `vec3` | não | Velocidade logo após o impulso em blocos por tick. |

## dragon_cloud

O bafo do dragão ou uma bola de fogo do dragão está prestes a formar uma nuvem. Cancelar impede a nuvem e, no caso da bola de fogo, o efeito visual do impacto. O evento `entity_spawn` ainda pode impedir a criação da nuvem depois.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `entity` | [`handle:entity`](README.md#handles) | não | A nuvem antes de surgir. Leia o centro com `entity_snapshot`. |
| `source` | [`handle:entity`](README.md#handles) | não | O dragão ou a bola de fogo. Mesmo se ela já tiver sumido, compare este valor com `projectile` em `projectile_hit`. |
| `cause` | `str` | não | `breath` para o bafo do dragão pousado, `fireball` para o impacto de uma bola de fogo. |
| `radius` | `f32` | não | Raio inicial em blocos. |
| `wait_ticks` | `i32` | não | Espera em ticks até a nuvem começar a aplicar efeitos. |
| `duration` | `i32` | não | Duração em ticks após a espera, a menos que a nuvem seja removida antes. |
| `targets` | [`list:handle:entity`](README.md#handles) | não | Para uma bola de fogo, até 1024 candidatos ao centro, na ordem da busca. A lista pode estar vazia. Nem todos os candidatos serão necessariamente atingidos. Opcional. |
| `more` | `bool` | não | Para uma bola de fogo, verdadeiro se algum candidato foi omitido. Opcional. |

## player_change_server

Um jogador vai ser enviado a outro servidor da rede por `player_change_server`. Cancelar faz com que ele fique aqui. Não é disparado quando a rede manda um jogador de volta para o servidor de entrada, por exemplo depois de uma expulsão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `server` | `str` | sim | O ID do outro servidor. Se não for outro servidor da rede, mantém o valor anterior. |

## mob_block_contact

Um mob tocou um bloco que pode afetá-lo. Cancele para ignorar o efeito desse bloco nesta passagem. Os outros blocos e os fluidos continuam agindo. O filtro seleciona o mob.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O mob. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que o mob tocou. |
| `state` | `u32` | não | O ID de execução do estado do bloco no momento do contato. |

## structure_placed

Um comando `/place structure` concluiu a colocação em todos os chunks sem erros. O evento ocorre uma vez na região da posição solicitada. A geração natural e outros comandos de colocação ficam de fora.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do comando. |
| `structure` | `str` | não | O ID da estrutura com o namespace. |
| `pos` | `block_pos` | não | A posição de bloco solicitada. |
| `min` | `block_pos` | não | As menores coordenadas das peças após a colocação, inclusive. |
| `max` | `block_pos` | não | As maiores coordenadas das peças após a colocação, inclusive. |
| `piece_count` | `i32` | não | A quantidade de peças no início de estrutura final. |

## plugin_broadcast

Uma mensagem do sistema de um plugin está pronta na barreira. Requer `broadcast_filter`. O cancelamento impede o envio aos jogadores e ao console.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `plugin` | `str` | não | ID do plugin que enviou o anúncio. O plugin também recebe os próprios anúncios. |
| `message` | `text` | sim | O componente de texto a enviar. |
| `permission` | `str` | não | O nó de permissão original ou uma string vazia para todos. |
| `players` | [`list:handle:player`](README.md#handles) | não | Jogadores online com permissão, na ordem em que entraram. Nenhum manipulador pode adicionar jogadores. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | sim | Ignora esses jogadores. A nova lista substitui as exclusões anteriores. Identificadores desconhecidos ou repetidos não têm efeito. Opcional. |
| `console` | `bool` | sim | Se o console recebe uma cópia. Começa como verdadeiro. |

## service_change

Outro plugin começou ou deixou de exportar um serviço. Requer `events` e `messaging`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | não | `services` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `plugin` | `str` | não | O ID do plugin que exporta o serviço. |
| `name` | `str` | não | O nome público do serviço, sem o prefixo `live:`. |
| `version` | `str` | não | A versão exportada, sem metadados de compilação. |
| `reason` | `str` | não | `export` adiciona um registro. Os avisos `reload`, `unload`, `faults` e `budget` removem um registro. |

## terrain_result

Envia os resultados à instância do plugin que os solicitou. Cada linha descreve uma verificação anterior. Verifique o chunk novamente antes de usá-lo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `request` | `i64` | não | O número positivo que `terrain_request_batch` retorna. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo solicitado. O identificador pode ter expirado. |
| `chunks` | `nbt` | não | Na ordem do pedido, incluindo duplicatas. Cada composto contém as coordenadas de chunk `x` e `z`, o `tick` do servidor e um `status` de `ready`, `expired` ou `closed`. `tick` é o momento da verificação, como `server_tick` informa. Versões futuras podem adicionar mais estados. |

## player_profile_result

Resultado para a instância do plugin que fez a consulta. Requer `net_http`. Recarregar ou desativar o plugin interrompe a entrega. As chamadas em andamento ocupam suas vagas até o servidor recolher as respostas.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `request` | `i64` | não | O número positivo retornado pela consulta. Se um comando responder com erro, o servidor descartará as consultas que ele enfileirou. |
| `cached` | `bool` | não | Resultado encontrado no cache de perfis compartilhado e de tamanho limitado, inclusive se a resposta salva for negativa. |
| `status` | `i32` | não | `ok` se houver um perfil, `not_found` se nenhuma conta corresponder ou uma consulta só ao cache não encontrar nada, `io_error` se os serviços de contas falharam ou estão em pausa após falhas, `budget_exceeded` se o perfil for grande demais. |
| `profile` | `nbt` | não | UUID, nome e propriedades com assinaturas opcionais. O servidor pode agrupar as propriedades por nome ao montar o evento. Opcional. |

## portal_exit

Disparado uma vez para a entidade que atravessa o portal quando o ponto de chegada e a velocidade já foram definidos, após `portal_use` e as mudanças de `player_teleport`. O filtro seleciona essa entidade. A viagem ainda pode falhar. Definir ou remover `velocity` exige `world_write`. O evento não pode ser cancelado. Cancele `portal_use` para impedir uma viagem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que viaja, no mundo de origem. Se não for um jogador, leia com `entity_snapshot`. O NBT dela não pode ser lido aqui e, a caminho de outro mundo, as outras chamadas retornam `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | não | O mundo de onde ela sai. |
| `to` | [`handle:world`](README.md#handles) | não | O mundo de destino após as alterações. |
| `portal` | `str` | não | A rota original, `nether`, `end` ou `gateway`. |
| `destination` | `vec3` | não | As coordenadas finais de chegada em `to`. |
| `before` | `vec3` | não | O movimento usado no cálculo. Para um jogador, é o último movimento conhecido pelo servidor. Um veículo pode usar o movimento de quem o conduz. Esse valor pode diferir da velocidade armazenada. |
| `proposed` | `vec3` | não | A velocidade absoluta padrão depois de mudar de direção ou zerar a velocidade, em blocos por tick. Pode passar do que `velocity` aceita. |
| `velocity` | `vec3` | sim | Velocidade absoluta para esta viagem. O campo começa ausente. Cada componente deve ser finito e ficar entre -10 e 10 blocos por tick, inclusive. Mesmo com o valor de `proposed`, a velocidade passa a ser absoluta. Remova o campo para manter os sinalizadores relativos habituais. Opcional. |

## player_drop_result

Resultado do arremesso solicitado. Requer `world_write`. Só a instância do plugin que fez o pedido recebe o resultado, enquanto ela e a sessão do jogador continuarem ativas. Se o comando falhar, o pedido será descartado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que executou o comando. |
| `request` | `i64` | não | O número passado na chamada. |
| `slot` | `i32` | não | O slot de origem ou -1 se o plugin forneceu a pilha. |
| `removed` | `i32` | não | Quantidade retirada do inventário. É zero se o arremesso foi recusado ou se o plugin forneceu a pilha. |
| `emitted` | `i32` | não | Quantidade que apareceu no mundo após as edições. É zero se o arremesso foi recusado. |
| `entity` | [`handle:entity`](README.md#handles) | não | A nova entidade de item, apenas em caso de sucesso. Opcional. |
| `reason` | `str` | não | `dropped` em caso de sucesso, `denied` se o arremesso foi recusado ou `changed` se as condições iniciais deixaram de valer. |

## player_bed_enter

Um jogador está prestes a dormir em uma cama, depois de passar por todas as verificações. O ponto de renascimento dele já está definido. Cancelar o mantém acordado e não mostra nenhuma mensagem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da cama. |
| `pos` | `block_pos` | não | A cabeceira da cama. |

## player_bed_leave

Um jogador saiu da cama de manhã, pelo botão, por um golpe ou por um teletransporte. Se ele sair do servidor dormindo, só `player_quit` dispara. Se uma chamada ao vivo de um plugin o acordar, nada dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da cama. |
| `pos` | `block_pos` | não | A cabeceira da cama. Uma cama de palha já sumiu nesse momento. |

## player_game_mode_change

O modo de jogo de um jogador está prestes a mudar para outro. Cancelar mantém o atual. Uma mudança feita por um handler deste evento não o dispara de novo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `old` | [`enum:GameMode`](types.md#gamemode) | não | O modo em que ele está. |
| `new` | [`enum:GameMode`](types.md#gamemode) | não | O modo em que ele ficaria. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | não | Por que muda. Versões posteriores podem adicionar outros motivos. |

## player_sign_change

Um jogador terminou de escrever em uma placa que pode editar. Cancelar deixa a placa como estava, e ele precisa abri-la de novo para escrever.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo da placa. |
| `pos` | `block_pos` | não | A posição do bloco da placa. |
| `front` | `bool` | não | Verdadeiro para a frente da placa e falso para o verso. |
| `lines` | `list:str` | sim | As quatro linhas como texto simples, antes do filtro de texto. Uma lista definida aqui precisa ter quatro, cada uma com no máximo 384 unidades UTF-16 e sem caracteres de controle nem `§`. Uma linha alterada não é filtrada. |

## player_book_edit

Um jogador salva ou assina um livro e pena que está segurando. Cancelar deixa o livro como estava e mostra isso a ele. O que um handler faz no inventário acontece depois que o livro é salvo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `slot` | `i32` | não | O slot do inventário em que o livro está, de 0 a 8 ou 40 para a mão secundária. |
| `pages` | `list:str` | sim | As páginas como texto simples, antes do filtro de texto. No máximo 100, cada uma com no máximo 1024 unidades UTF-16. Uma página alterada não é filtrada. |
| `title` | `str` | sim | O título, só quando ele assina. Pode ser trocado por outro de 1 a 32 unidades UTF-16, mas não adicionado nem omitido. Opcional. |

## player_custom_click

O cliente de um jogador enviou uma ação de clique personalizada, de um evento de clique `custom` em um texto ou de um botão de diálogo. Um cliente pode enviar qualquer ID e conteúdo a qualquer momento, então verifique os dois. Botões de um `dialog` de `virtual_create` não o disparam, pois a resposta vai para o handler dele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `action` | `str` | não | O ID da ação, como `shop:buy`. |
| `payload` | `nbt` | não | O que veio com ela. Pode ser qualquer tag NBT, não só um compound. Opcional. |

## player_trade

Um jogador está prestes a fazer uma troca com um aldeão ou vendedor ambulante. O evento é disparado uma vez por troca, antes de qualquer pagamento, e só se a troca fosse mesmo acontecer. Shift+clique e Ctrl+Q fazem uma troca por vez. Cancelar uma interrompe o clique, e as anteriores permanecem. Nenhum campo pode ser alterado. A troca também é descartada se um manipulador mudar as ofertas do comerciante ou o inventário, o cursor, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Matar o jogador ou remover o comerciante só acontece depois do clique inteiro, então cancele também.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | O aldeão ou vendedor ambulante. |
| `offer` | `i32` | não | A posição da oferta na lista do comerciante, a partir de zero. |
| `cost` | `item` | não | O que esta troca cobra do primeiro item pedido, já com desconto. |
| `second_cost` | `item` | não | O que ela cobra do segundo item, se pedir um. Opcional. |
| `result` | `item` | não | O que a troca dá. |
| `batch` | `i32` | não | Número da troca neste clique, começando em um. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra de acesso rápido. |

## player_station_take

Um jogador está prestes a retirar o resultado de um cortador de pedras, tear ou bancada de cartografia. O evento é disparado uma vez por retirada, antes de qualquer material ser gasto, e só se a retirada fosse mesmo acontecer. Shift+clique, Ctrl+Q e o clique duplo retiram um resultado por vez. Cancelar uma retirada interrompe o clique, e as anteriores permanecem. Nenhum campo pode ser alterado. A retirada também é descartada se um manipulador mudar o que está selecionado no menu ou o inventário, o cursor, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Matar o jogador ou remover o bloco só acontece depois do clique inteiro, então cancele também. Menus de `inventory_open_virtual` não o disparam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco, no mundo do jogador. Omitido se o menu foi aberto sem um bloco. Opcional. |
| `station` | [`enum:Station`](types.md#station) | não | Qual é o bloco. Versões futuras podem acrescentar outros. |
| `recipe` | `str` | não | O ID da receita, só para um cortador de pedras. Opcional. |
| `inputs` | `nbt` | não | As pilhas de entrada inteiras antes desta retirada, por espaço. Um cortador de pedras tem só `0`. Um tear tem o estandarte em `0`, o corante em `1` e o desenho, se houver, em `2`. Uma bancada de cartografia tem o mapa em `0` e o que é acrescentado a ele em `1`. Espaços vazios são omitidos. |
| `result` | `item` | não | O resultado como o menu o mostra. Um mapa ampliado ou bloqueado recebe o novo ID depois do evento. |
| `batch` | `i32` | não | Número da retirada neste clique, começando em um. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | A ação do clique. |
| `button` | `i32` | não | O botão do mouse ou a tecla da barra de acesso rápido. |

## entity_tame

Uma criatura está prestes a ter um jogador como dono, porque ele a alimentou ou porque o cavalo que ele monta cede. O evento é disparado antes que qualquer coisa disso aconteça, e nunca por uma tentativa que falha. Cancelar transforma isso em uma tentativa falha: a comida é gasta, e o cavalo montado derruba o jogador. Nenhum campo pode ser alterado. Ao alimentar, nada acontece e a comida fica se um manipulador remover ou mover a criatura, mudar o equipamento dela, ou mudar o item na mão, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Com um cavalo montado, mover o jogador ou o cavalo, remover o cavalo ou mudar o equipamento dele conta como cancelar. Não o disparam uma raposa ou jaguatirica que passa a confiar em um jogador, filhotes que já nascem domesticados, comandos nem o que os plugins fazem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que seria o dono. |

## entity_breed

Duas criaturas estão prestes a ter um filhote. O evento é disparado antes de o filhote existir e de qualquer um dos pais mudar, também para aldeões que encontraram uma cama livre e para tartarugas, sapos e farejadores, que põem ovos. Ao cancelar, não há filhote, ovo, experiência nem progresso. Os animais saem do modo de acasalamento e podem ser alimentados de novo na hora. Os aldeões agem como se não tivessem encontrado uma cama, e a comida que gastaram não volta. Remover ou mover um dos pais, ou mudar o equipamento dele, conta como cancelar. Nenhum campo pode ser alterado. Depois vem `entity_spawn` com o motivo `breeding` para o filhote. Se só esse for cancelado, os pais ficam como se tivessem tido o filhote. Não o disparam um ovo gerador usado em uma criatura, ovos que chocam, nem um allay ou shulker que se duplica.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O pai ou a mãe de quem é a vez. |
| `partner` | [`handle:entity`](README.md#handles) | não | O outro dos pais. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que alimentou `entity` ou, se não houver, o que alimentou `partner`. Ausente se nenhum dos dois estiver online, e para aldeões. Opcional. |
| `kind` | [`handle:registry_entry`](README.md#handles) | não | O tipo de entidade do filhote, ou do que sai dos ovos. |
| `egg` | `bool` | não | Se em vez disso eles põem ovos. |

## entity_shear

Uma tesoura está prestes a tirar algo de uma criatura: lã, cogumelos, uma abóbora, a flor de um golem de cobre, o bloco de um cubo de enxofre, ou uma sela, um tapete, um arreio ou uma armadura de lobo. O evento é disparado para jogadores e para ejetores, antes de qualquer coisa cair e de a tesoura se gastar. Ao cancelar, a criatura e a tesoura ficam como estavam, e o ejetor faz o clique de quando falha. Nenhum campo pode ser alterado. O mesmo acontece se um manipulador remover ou mover a criatura, mudar o equipamento dela, ou mudar o item na mão, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Com uma coguvaca, `entity_convert` vem em seguida, antes de qualquer coisa cair. Não o disparam uma guia cortada, uma colmeia nem o que os plugins fazem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador com a tesoura. Opcional. |
| `pos` | `block_pos` | não | O ejetor, no mundo da criatura. Opcional. |
| `tool` | `item` | não | A tesoura. |
| `equipment` | `item` | não | O que a criatura veste ou segura e perderia. Ausente para lã, cogumelos e uma abóbora. Opcional. |

## entity_convert

Uma criatura está prestes a virar outro tipo. Nada da nova existe ainda. Ao cancelar, ela fica como está, e uma espera que acabou recomeça por inteiro, então só se pergunta de novo sobre um zumbi na água depois dela. Um aldeão zumbi precisa ser curado outra vez, e um girino volta a crescer do começo. Um aldeão morto por um zumbi morre como por qualquer outro golpe, o raio fere um porco ou aldeão como fere os outros, e a coguvaca não é tosquiada. Remover ou mover a criatura, ou mudar o equipamento dela, conta como cancelar. O que mais um manipulador fizer com a criatura, como dano ou um efeito, pode vir depois da transformação e se perder, então cancele também se isso precisar valer. Nenhum campo pode ser alterado. Depois vem `entity_spawn` com o motivo `conversion` para a nova criatura. Não o disparam slimes que se dividem, um golem de cobre que vira estátua, criaturas em um chunk que é carregado nem o que os plugins fazem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura como é agora. |
| `kind` | [`handle:registry_entry`](README.md#handles) | não | O tipo de entidade que ela vira. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | não | O motivo. Versões futuras podem acrescentar mais. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que tosquia uma coguvaca. Ausente nos outros casos. Opcional. |

## block_form

Um bloco vai se formar sozinho: pedregulho, obsidiana, basalto ou pedra onde a lava encontra algo, gelo quebradiço ou gelo a partir de água, uma camada de neve, ou concreto a partir do seu pó. É disparado antes que o bloco mude, e não para uma mudança que uma área protegida recusa. Cancelar deixa o bloco como está, e o servidor pode perguntar de novo na próxima vez que o bloco for atualizado. O que um jogador, um mob, um comando ou um plugin coloca não o dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | O ID de estado de bloco em tempo de execução que ele tem agora. |
| `result` | `u32` | sim | O ID de estado de bloco em tempo de execução que ele recebe. Pode ser qualquer bloco, menos um líquido ou, quando `state` é um pó de concreto, um pó de concreto. |

## player_initial_spawn

Antes de carregar os chunks de entrada. Altere o mundo e a posição juntos para um destino seguro. O servidor não verifica o chão. Cancelar desconecta o jogador. Não ocorre na reinicialização a quente nem ao renascer.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Jogador ainda offline, apenas para verificar permissões. |
| `uuid` | `str` | não | UUID em minúsculas com hífens. |
| `name` | `str` | não | Nome do perfil. |
| `first_join` | `bool` | não | Não há dados salvos nem visitas anteriores. |
| `world` | [`handle:world`](README.md#handles) | sim | Mundo de destino carregado. |
| `at` | `vec3` | sim | Posição de destino. |
| `reason` | `text` | sim | Mensagem ao cancelar. |

## player_admission

Após a configuração, logo antes da entrada. O destino é fixo. Cancele para negar a entrada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Jogador ainda offline, apenas para verificar permissões. |
| `uuid` | `str` | não | UUID em minúsculas com hífens. |
| `name` | `str` | não | Nome do perfil. |
| `first_join` | `bool` | não | Não há dados salvos nem visitas anteriores. |
| `world` | [`handle:world`](README.md#handles) | não | Mundo de destino carregado. |
| `at` | `vec3` | não | Posição de destino. |
| `reason` | `text` | sim | Mensagem ao cancelar. |

## player_advancement_criterion

Antes de conceder um novo critério fora de uma chamada ao vivo. Cancelar mantém o progresso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Jogador. |
| `advancement` | `str` | não | ID do progresso. |
| `criterion` | `str` | não | Nome do critério. |

## entity_leash

Um jogador está prestes a prender uma entidade a algo novo: com uma guia usada em uma criatura ou em um barco, ao prender o que conduz a uma cerca ou a outra entidade, ou ao pegá-lo de volta de uma cerca. O evento é disparado uma vez para cada entidade, antes de uma guia ser gasta, de um nó aparecer ou de a guia que ela já tem se soltar. Ao cancelar, essa entidade fica como estava, e o uso termina ali se não restar nenhuma para prender. Nenhum campo pode ser alterado. Nada é preso se um manipulador remover ou mover uma delas ou quem a seguraria, mudar o equipamento delas, ou mudar o item na mão, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Não o disparam as lhamas de um vendedor ambulante, uma criatura que vira outra e mantém a guia, uma guia que é carregada com seu chunk, comandos nem o que os plugins fazem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o barco que é preso. |
| `holder` | [`handle:entity`](README.md#handles) | não | O que a seguraria: um jogador, uma criatura, um barco ou o nó em uma cerca. Ausente se a cerca ainda não tiver nó. Opcional. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que faz isso. |
| `pos` | `block_pos` | não | A cerca, no mundo da entidade. Ausente se ela não for presa a uma. Opcional. |

## entity_unleash

Uma entidade está prestes a se soltar da guia e ficar livre. O evento é disparado uma vez para cada entidade, antes de uma guia cair e de a tesoura se gastar. Ao cancelar, ela continua na guia, exceto com a causa `holder_gone`, em que não resta nada para segurá-la e cancelar não faz nada. Com `distance`, ela é então puxada de volta, e o evento só é disparado outra vez depois de a entidade ter voltado ao alcance. Com `boarding`, ele é disparado no tick seguinte da criatura, quando ela já está a bordo, e ao cancelar ela viaja com a guia. Se todas as guias forem mantidas, a tesoura não se gasta e o ejetor faz o clique de quando falha, mas um foguete é usado normalmente. Nenhum campo pode ser alterado. Quando é um jogador ou um ejetor que faz isso, nada se solta se um manipulador remover ou mover uma das entidades, mudar o equipamento dela, ou mudar o item na mão, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Não o disparam uma entidade que passa a ser segurada por outra coisa, que é `entity_leash`, uma que morre, é removida, entra em um balde ou em uma colmeia, muda de mundo ou vira outra, comandos nem o que os plugins fazem.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o barco na guia. |
| `holder` | [`handle:entity`](README.md#handles) | não | O que a segura: um jogador, uma criatura, um barco ou o nó em uma cerca. Ausente com a causa `holder_gone`. Opcional. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | não | O motivo. Versões posteriores podem acrescentar outros. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que faz isso. Ausente se não for um jogador. Opcional. |
| `pos` | `block_pos` | não | O ejetor que a corta, no mundo da entidade. Opcional. |

## entity_equip

Uma criatura está prestes a vestir um item novo ou a pegá-lo na mão: um que ela pega do chão, um que um jogador dá ou um de um ejetor. O evento é disparado antes que qualquer coisa mude de mãos. O mesmo item com outro desgaste também é novo. Ao cancelar, a criatura fica como estava. Um item no chão continua lá, e a criatura o ignora por 30 segundos. Um jogador fica com o item, e um ejetor faz o clique de quando falha. Nenhum campo pode ser alterado. O mesmo acontece se um manipulador remover ou mover a criatura, mudar o equipamento dela, remover o item do chão, ou mudar o item na mão, o inventário, o espaço selecionado da barra de acesso rápido, o menu, o mundo, o modo de jogo ou a posição do jogador. Não o disparam o que uma criatura já tem ao surgir ou ser carregada, uma nova quantidade do mesmo item, o que é tirado, nem o que uma criatura faz, move ou gasta por conta própria. Também não o disparam o que vai para o inventário de um aldeão ou de um allay, jogadores, suportes de armadura e manequins, comandos nem o que os plugins fazem. Um bloco que um jogador dá a um cubo de enxofre dispara `sulfur_cube_swallow` em vez disso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `slot` | `str` | não | O espaço de equipamento, como mainhand ou chest. |
| `old` | `item` | não | O que está no espaço agora. Ausente se estiver vazio. Opcional. |
| `item` | `item` | não | O que vai para o espaço. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | não | Como a criatura o consegue. Versões posteriores podem acrescentar outros. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que o dá. Ausente se não for um jogador. Opcional. |
| `pos` | `block_pos` | não | O ejetor, no mundo da criatura. Opcional. |
