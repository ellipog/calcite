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

Um cliente consultou o estado do servidor na lista. Alterar os campos muda a resposta e, desde a 1.193, cancelar fecha a conexão sem resposta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão que consultou o estado. |
| `protocol` | `u32` | sim | A versão do protocolo que o cliente informou usar. |
| `motd` | `text` | sim | A mensagem do dia. |
| `online` | `i32` | sim | O número de jogadores exibido. |
| `max_players` | `i32` | sim | O limite de jogadores exibido. |
| `version_name` | `str` | sim | O nome da versão exibido. |
| `sample` | `list:str` | sim | Os nomes que um cliente mostra ao passar o ponteiro sobre o número de jogadores. São enviados os primeiros 100, de até 256 bytes cada. |
| `hide_players` | `bool` | sim | Se os números e os nomes são omitidos, de modo que os clientes mostram `???`. |
| `icon` | `str` | sim | Um ícone mostrado no lugar do ícone do servidor: um PNG de 64 por 64 em base64. É omitido até que um manipulador dê um. Um vazio não mostra nenhum, e um que não seja base64 ou passe de 64 KiB não muda nada. Opcional. |
| `contact` | `str` | sim | Como falar com quem cuida do servidor, `status-contact-details` em `server.properties`. Vazio se não houver, e um com mais de 1 KiB não muda nada. Adicionado no Calcite 1.193. |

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
| `to_player` | `bool` | sim | Nunca é enviado. Defina como true para que a mensagem chegue também ao jogador que entrou, a quem, do contrário, como no jogo base, ela não é enviada. Desde a 1.193. Opcional. |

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
| `kicked` | `bool` | não | Se ele sai porque foi expulso. Omitido nos outros casos. Desde a 1.193. Opcional. |

## player_kick

Um jogador está sendo expulso. Cancelar faz com que ele permaneça no servidor.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `reason` | `text` | sim | O motivo exibido ao jogador. |
| `by_plugin` | `bool` | não | Se um plugin pediu isso com `player_kick`, e não `/kick`. Desde a 1.193. |
| `leave_message` | `text` | sim | O que é dito aos outros quando ele sai. Enquanto um plugin que segue o Paper está rodando, o nome não tem nada em que clicar, como lá. Se omitido, ninguém é avisado. Desde a 1.193. Opcional. |
| `cause` | `str` | não | Por quê: `command` para `/kick`, `plugin`, `ban` para `/ban`, `ip_ban` para `/ban-ip`, `whitelist` quando o jogador não está em uma whitelist aplicada, `idle` quando ficou tempo demais sem fazer nada, ou `flying`, quando o servidor expulsa quem flutua por tempo demais. Todos, exceto os dois primeiros, só vêm enquanto um plugin com `whole_world` está carregado. Desde a 1.193. Opcional. |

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
| `gateway` | `block_pos` | não | O portal de passagem do End que o leva, no mundo em que ele está. Enviado por hosts a partir da 1.193. Opcional. |
| `yaw` | `f32` | sim | Para onde ele vai olhar, em graus. Com `facing` no `/tp`, ele só se vira depois de chegar, então é para onde ele olha antes disso. Enviado por hosts a partir da 1.193. Opcional. |
| `pitch` | `f32` | sim | Quanto para cima ou para baixo ele vai olhar, em graus. Enviado por hosts a partir da 1.193. Opcional. |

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
| `yaw` | `f32` | sim | Para onde ele vai olhar. Desde a 1.193. |
| `pitch` | `f32` | sim | Quanto para cima ou para baixo. Desde a 1.193. |
| `kind` | `str` | não | Onde ele renasce: `bed`, `anchor`, `forced` para um lugar dado por um comando ou plugin, ou `world`. Desde a 1.193. |
| `missing` | `bool` | não | Se a cama ou a âncora dele sumiu. Desde a 1.193. |
| `ends` | `bool` | não | Se ele vem dos créditos do End e não da morte. Desde a 1.193. |
| `asked` | `bool` | não | Se é um plugin que faz a pessoa renascer, e não o cliente dela. Desde a 1.193. |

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
| `shown` | `nbt` | sim | O que aparece no lugar do texto, que continua sendo enviado como o remetente o assinou. `lines` é uma lista de compounds com `to`, uma lista de identificadores de jogadores, e `text`, um componente de texto. Com `whole` em 1, `text` é a linha inteira; caso contrário, é o que vem depois do nome do remetente. `console` é o componente de texto que o console recebe. Se estiver vazio, nada é registrado. Quem não está em nenhuma linha recebe a mensagem como ela é. Desde 1.193. Opcional. |
| `by_plugin` | `bool` | não | Se um plugin fez o jogador dizer isso. É omitido quando ele mesmo escreveu. Opcional. |

## command_preprocess

Um comando está prestes a ser executado: o de um jogador em sua região, ou o do console na barreira de sincronização. Alterar o `command` do console exige `console` e, sem ela, retorna `missing_capability`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que enviou o comando. É omitido quando vem do console. Opcional. |
| `command` | `str` | sim | O comando, sem a `/` que um jogador digita. Um alterado para começar com `/` só roda se o comando de um plugin tiver esse nome, como `//set`. Se não tiver, é descartado. |
| `rcon` | `bool` | não | Se chegou por RCON. É omitido nos demais casos. Opcional. |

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
| `at` | `vec3` | não | Em que parte do bloco clicou, como um lugar no mundo. Desde a 1.193. |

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
| `at` | `vec3` | não | Em que parte da entidade clicou, a partir dos pés dela. Desde a 1.193. |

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
| `drop_data` | `list:nbt` | sim | O que um plugin deu às entidades de item que caem, um compound para cada item de `drops`, na mesma ordem. Cada um é mesclado ao seu item quando ele surge, como o `nbt` de `item_drop`, e o item recebe o `UUID` dele. Fica ausente até um plugin definir. Uma lista com tamanho diferente de `drops` não faz nada. Adicionado no Calcite 1.193. Opcional. |
| `stays` | `bool` | não | Se o bloco fica, aconteça o que acontecer com o evento, como um bloco de comando para um jogador sem permissão. Só os plugins feitos para o Paper ficam sabendo; nos demais casos é omitido. Desde 1.193. Opcional. |
| `told` | `bool` | não | Se é só sobre o que cai, porque o plugin já sabe da quebra: ele fez o jogador quebrar o bloco com `break_block`, ou o evento chega pela segunda vez, como `drops_later` pediu. Nos demais casos é omitido. Desde 1.193. Opcional. |
| `drops_later` | `i32` | sim | Vale 1 quando os plugins com `follows = "paper"` podem saber mais tarde o que cai. Se um deles definir 2, todos eles recebem o evento de novo, com `told`, quando o bloco já não está lá e a ferramenta se desgastou. Então `drops` é o que está prestes a cair. Com 0 ninguém é avisado e, junto com `told`, 0 faz com que nenhum item caia. Nos demais casos é omitido. Desde 1.193. Opcional. |
| `data` | `nbt` | não | A entidade de bloco como era, quando o evento chega de novo, como `drops_later` pediu. Nos demais casos é omitido. Desde 1.193. Opcional. |

## block_place

Um jogador está colocando um bloco. Dispara antes de o servidor gravar o bloco ou usar o item, então cancelar deixa o mundo e a pilha na mão como estavam. Um plugin com `follows = "paper"` também o recebe quando um jogador muda um bloco ao usar um item nele, como ao acender uma vela. Nenhum outro plugin o recebe nesse caso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A posição onde foi colocado. |
| `state` | `u32` | sim | Seu ID de estado de bloco em tempo de execução. |
| `against` | `block_pos` | não | O bloco contra o qual foi colocado. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura o bloco. Desde a 1.193. |
| `data` | `nbt` | sim | O que a entidade de bloco dele vai ter, como o item dá e como `block_entity_nbt_read` mostraria. Falta em um bloco sem uma. O que um manipulador define é dado a ela quando o bloco está colocado. O `id`, `x`, `y` e `z` dela não podem ser mudados. Desde a 1.193. Opcional. |

## item_drop

Um jogador está largando um item. Cancelar mantém o item onde estava. O que um jogador no modo criativo larga é um item novo, então cancelar isso não adiciona nada ao inventário. Quando ele joga da mão, um plugin com `follows = "paper"` encontra o item já fora do espaço. O que ele colocar ali fica, e o item cai mesmo assim ou vai para outro espaço se for cancelado. Os outros plugins encontram o espaço como estava. Ao jogar algo de uma janela é igual, mas só enquanto nenhum outro plugin escuta este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | sim | A pilha de itens largada. |
| `uuid` | `str` | não | O UUID que a entidade do item terá. Ela ainda não está no mundo. Opcional. |
| `entity_id` | `i32` | não | O número pelo qual os clientes vão conhecê-la. Opcional. |
| `nbt` | `nbt` | sim | O que essa entidade salvará, como `entity_nbt_read` daria, mas sem a pilha. As mudanças são mescladas nela quando ela surge. O `id`, o `UUID` e o `Pos` não podem ser mudados. Opcional. |
| `spawns` | `bool` | sim | Defina como falso para a pilha sumir: ela sai do inventário e nada surge. Cancelar vem antes disso. Opcional. |

## item_pickup

Um jogador está prestes a recolher uma entidade de item.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade de item. |
| `item` | `item` | sim | Sua pilha de itens. Outra posta aqui é recolhida no lugar. Pode ser alterada desde a 1.193. |
| `remaining` | `i32` | não | Quantos itens ficariam no chão com o inventário que o jogador tinha antes da execução dos manipuladores. Desde a versão 1.108. |
| `show_pickup` | `bool` | sim | Indica se os jogadores que acompanham o item recebem a animação de coleta quando a pilha inteira é recolhida. Começa em true. Os clientes tocam o som de coleta junto com ela. Desde a versão 1.108. |

## item_consumed

Um jogador terminou de comer ou beber um item. Cancelar mantém o item e não aplica o efeito. Um plugin com `follows = "paper"` também o recebe quando um jogador usou um pincel, uma luneta, um berrante ou uma trouxa por todo o tempo possível de uma vez. Nenhum outro plugin o recebe nesse caso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | sim | A pilha. Se for outra, ela é consumida no lugar, e o que sobrar dela fica na mão. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão em que está. Opcional. |
| `replacement` | `item` | sim | O que fica nessa mão depois, se for para ser algo diferente do normal. Opcional. |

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
| `menu` | `i64` | não | O número do menu, como `menu_info` o dá. Opcional. |
| `accepts` | `bool` | não | Se o espaço aceita o que o clique poria ali: o que está no cursor ou, em uma troca, no outro espaço. Omitido fora da janela. Opcional. |
| `gives` | `bool` | não | Se o jogador pode pegar o que está no espaço. Opcional. |
| `most` | `i32` | não | Quantos do que o clique poria ali cabem no espaço. Opcional. |
| `clicked` | `item` | não | O que estava no espaço no momento do clique, omitido se estava vazio. Um manipulador anterior pode ter posto outra coisa ali desde então. Adicionado no Calcite 1.193. Opcional. |
| `info` | `nbt` | não | O que `menu_info` dizia do menu no momento do clique. Um manipulador anterior pode tê-lo fechado desde então. Adicionado no Calcite 1.193. Opcional. |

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
| `info` | `nbt` | não | O que `menu_info` dirá do menu, omitido para um virtual. Opcional. |
| `title` | `text` | sim | O título que o jogador vê. Só um plugin com `api_version` 1.193 ou posterior pode alterá-lo. Opcional. |

## container_close

Um jogador fechou um contêiner.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | O inventário do contêiner. |
| `info` | `nbt` | não | O que `menu_info` dizia do menu. Opcional. |
| `reason` | `str` | não | Por que fechou: `player`, `open_new` por outro menu, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` ou `unknown`. Opcional. |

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
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Enviado por hosts a partir da 1.193. Opcional. |
| `guards` | `nbt` | não | O que o protege, cada parte um double, que falta quando não faz nada. O que ainda será tirado de `amount`, nesta ordem: `shield`, a parte que um escudo erguido segura; `armor` e `toughness`, os pontos; `resistance` e `enchantments`, a parte que cada um tira; e `absorption`, os pontos. O que `amount` já inclui: `last`, o que o golpe anterior cobre; `cold`, quanto a mais o frio o fere; e `hat`, a parte que o capacete tira. Adicionado no Calcite 1.193. Opcional. |
| `final` | `f32` | sim | Nunca é enviado. Defina para tirar exatamente essa quantidade, seja qual for a proteção, embora a absorção ainda tire a parte dela antes. Finito e no mínimo 0. Adicionado no Calcite 1.193. Opcional. |
| `critical` | `bool` | não | Se é o golpe crítico de um jogador. Adicionado no Calcite 1.193. Opcional. |
| `sweep` | `bool` | não | Se o ataque giratório de um jogador a alcança ao lado de quem levou o golpe. Adicionado no Calcite 1.193. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `attacker`, como a flecha. Enviado por hosts a partir da 1.193. Opcional. |

## entity_death

Uma criatura está prestes a morrer. Se for cancelado, ela continua viva com `revive` de vida e nada cai (adicionado no Calcite 1.193). A essa altura, quem a matou já recebeu o crédito e um saqueador já deixou a invasão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | sim | `core` |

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
| `revive` | `f32` | sim | A vida com que ela fica se a morte for cancelada, maior que 0 e no máximo a vida máxima. Se faltar, é a vida máxima. Adicionado no Calcite 1.193. Opcional. |
| `sound` | `str` | sim | O ID do som com que ela morre, como `minecraft:entity.zombie.death`. Se faltar, nada é ouvido. Adicionado no Calcite 1.193. Opcional. |
| `sound_category` | `str` | sim | Como o que esse som toca, com o nome que o `/playsound` usa, como `hostile`. Adicionado no Calcite 1.193. Opcional. |
| `sound_volume` | `f32` | sim | O volume, 1 é o normal. Adicionado no Calcite 1.193. Opcional. |
| `sound_pitch` | `f32` | sim | O tom, 1 é o normal. Adicionado no Calcite 1.193. Opcional. |
| `by` | [`handle:entity`](README.md#handles) | não | Quem causou o dano fatal, jogador ou não, se conhecido. Adicionado no Calcite 1.193. Opcional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | não | O que o infligiu, como a flecha ou a TNT, se conhecido. É o mesmo que `by` quando ele próprio o fez. Adicionado no Calcite 1.193. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Enviado por hosts a partir da 1.193. Opcional. |

## entity_heal

Um jogador ou uma criatura está prestes a recuperar vida.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `amount` | `f32` | sim | Pontos de vida, finitos e no mínimo 0. |
| `reason` | `str` | não | O motivo: `eating`, `peaceful`, `regen`, `magic`, `wither` ou `plugin`. |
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
| `cause` | `str` | não | Como o efeito foi aplicado. Pode ser `drink`, `consume`, `splash`, `cloud`, `arrow` ou `plugin`, este último para o que um plugin dá a uma criatura com `told` no seu `entity_act`. |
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
| `face` | [`enum:Face`](types.md#face) | não | A face desse bloco. Adicionado no Calcite 1.193. Opcional. |

## explosion

Uma explosão está prestes a quebrar blocos e ferir entidades. Cancelar impede tudo, inclusive o som. Um creeper cuja explosão é cancelada fica, apagado. Um handler pode tirar blocos de `blocks`; os que adicionar são ignorados. Mudar `power` recalcula os blocos, e então `blocks` é ignorado. Para manter explosões fora de um lugar, `world_guards_set` faz isso sem uma chamada.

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
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que explodiu, se ainda estiver no mundo. TNT acesa e cristais do End já não estão nesse momento. Enviado por hosts a partir da 1.193. Opcional. |
| `uuid` | `str` | não | O UUID da entidade que explodiu, presente ou não, quando o servidor sabe. Enviado por hosts a partir da 1.193. Opcional. |
| `fire` | `bool` | sim | Se deixa fogo onde quebra blocos. Enviado por hosts a partir da 1.193. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Enviado por hosts a partir da 1.193. Opcional. |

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
| `to` | [`handle:world`](README.md#handles) | sim | O mundo para o qual ele vai. Pode ser mudado em um portal do Nether, e quando um jogador atravessa um do End. Nos outros casos a mudança retorna `denied`. Só um jogador pode ser levado dentro do mundo em que está: outra entidade fica onde está. |
| `entry` | `block_pos` | não | O bloco do portal em `from` que iniciou a viagem. Para um espectador, é o bloco em que ele clicou. Desde a versão 1.115. |
| `gateway_exact` | `bool` | não | Apenas nas passagens do End. Indica se a passagem usa o bloco exato do vínculo. Opcional. |
| `gateway_link` | `block_pos` | não | O bloco de saída salvo, se houver. A busca pode escolher outro ponto de chegada. Opcional. |
| `gateway_destination` | `vec3` | sim | Chegada exata no mesmo mundo para esta viagem. Requer `world_write`. Opcional. |
| `kind` | `str` | não | De que tipo: `nether`, `end` ou `gateway`. Enviado por hosts a partir da 1.193. Opcional. |
| `at` | `vec3` | sim | Para onde o leva, antes de procurar uma saída lá. Pode ser mudado em um portal do Nether, e quando um jogador atravessa um do End, que então o leva a esse lugar exato. Enviado por hosts a partir da 1.193. Opcional. |
| `search_radius` | `i32` | sim | A que distância procura um portal lá, em blocos, no máximo 256. Só para um portal do Nether, desde a 1.193. Opcional. |
| `creates` | `bool` | sim | Se um portal é construído quando não há nenhum. Sem ele, não vai a lugar nenhum. Só para um portal do Nether, desde a 1.193. Opcional. |
| `creation_radius` | `i32` | sim | A que distância procura espaço para construir um, no máximo 64. Só para um portal do Nether, desde a 1.193. Opcional. |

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
| `x` | `i32` | não | O X dele, em chunks. Enviado por hosts a partir da 1.193. Opcional. |
| `z` | `i32` | não | O Z dele, em chunks. Enviado por hosts a partir da 1.193. Opcional. |

## chunk_unload

Um chunk está prestes a ser descarregado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `chunk` | [`handle:chunk`](README.md#handles) | não | O chunk. |
| `x` | `i32` | não | O X dele, em chunks. Enviado por hosts a partir da 1.193. Opcional. |
| `z` | `i32` | não | O Z dele, em chunks. Enviado por hosts a partir da 1.193. Opcional. |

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
| `was_raining` | `bool` | não | Se chovia antes. Enviado por hosts a partir da 1.193. Opcional. |
| `was_thundering` | `bool` | não | Se havia trovões antes. Enviado por hosts a partir da 1.193. Opcional. |
| `cause` | `i32` | não | O que o muda: 0 para o próprio tempo, 1 para uma noite passada dormindo, 2 para um plugin e 3 para um comando. Enviado por hosts a partir da 1.193. Opcional. |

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
| `took` | `i64` | não | Quanto o tick durou até agora, em nanossegundos. Adicionado no Calcite 1.193. |
| `left` | `i64` | não | Quanto falta para o próximo tick, em nanossegundos. Menor que 0 se ele já está atrasado. Adicionado no Calcite 1.193. |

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

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo, quando um plugin feito para o Paper mandou salvar só este. Só outros plugins com `follows = "paper"` são avisados. Omitido quando são todos os mundos. Opcional. |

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

Um cliente entrou e o servidor verificou o banimento, a lista de permissões e se havia vaga. Se o servidor recusar a entrada, o evento começa cancelado com o motivo. Cancelar recusa a entrada com o motivo. Desfazer o cancelamento permite passar pela verificação que o recusou; as demais continuam valendo. O servidor para enquanto os manipuladores são executados, então eles podem consultar um banco de dados ou a web e esperar a resposta com `async_wait`. Nenhum outro evento de um login permite isso.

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
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `address` | `str` | não | O endereço do cliente, ou o encaminhado pelo proxy. |
| `transferred` | `bool` | não | Se a conexão veio de uma transferência. |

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
| `from` | `i32` | sim | Onde essa parte começa em `command`, em unidades UTF-16. Ela fica sempre dentro do comando. Adicionado no Calcite 1.193. |
| `length` | `i32` | sim | O comprimento dessa parte, em unidades UTF-16. Adicionado no Calcite 1.193. |
| `tooltips` | `list:nbt` | sim | O que o cliente mostra sobre a sugestão sob o ponteiro: uma lista de compounds, cada um com a sugestão em `text` e um componente de texto em `tooltip`. As que não têm dica não aparecem. Adicionado no Calcite 1.193. |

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

Um jogador está prestes a morrer, antes que alguém seja avisado e antes que algo caia. Se for cancelado, ele continua vivo com `revive` de vida e nada mais da morte acontece (adicionado no Calcite 1.193). Com `keepInventory` ligado (ou para um espectador), `drops` fica vazio e `xp` é 0. Itens com Maldição do Desaparecimento e outras tabelas de saque não estão em `drops`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | sim | `core` |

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
| `message` | `text` | sim | O que é dito a todos e o que a tela de morte mostra. Se faltar, ninguém é avisado e a tela não dá nenhum motivo. Adicionado no Calcite 1.193. Opcional. |
| `screen_message` | `text` | sim | O que a tela de morte mostra no lugar de `message`. Adicionado no Calcite 1.193. Opcional. |
| `show_messages` | `bool` | sim | Se `message` é mostrado, como diz `showDeathMessages`, a menos que um manipulador mude isso. Adicionado no Calcite 1.193. Opcional. |
| `keep_inventory` | `bool` | sim | Se ele mantém o que carrega, como diz `keepInventory`, a menos que um manipulador mude isso. `drops` cai de qualquer forma. Adicionado no Calcite 1.193. Opcional. |
| `keep_level` | `bool` | sim | Se ele mantém a experiência, como diz `keepInventory`, a menos que um manipulador mude isso. `xp` cai de qualquer forma. Adicionado no Calcite 1.193. Opcional. |
| `keep_items` | `list:item` | sim | Itens com que ele fica quando perde o resto. Tire-os de `drops`, ou haverá dois de cada. Adicionado no Calcite 1.193. Opcional. |
| `respawn_xp` | `i32` | sim | Pontos de experiência que ele recebe ao renascer, a menos que `keep_level` esteja ligado. Adicionado no Calcite 1.193. Opcional. |
| `respawn_level` | `i32` | sim | O nível com que ele renasce, antes de somar `respawn_xp`, a menos que `keep_level` esteja ligado. Adicionado no Calcite 1.193. Opcional. |
| `respawn_total_xp` | `i32` | sim | A experiência total com que ele renasce, antes de somar `respawn_xp`, a menos que `keep_level` esteja ligado. Adicionado no Calcite 1.193. Opcional. |
| `revive` | `f32` | sim | A vida com que ele fica se a morte for cancelada, maior que 0 e no máximo a vida máxima. Se faltar, é a vida máxima. Adicionado no Calcite 1.193. Opcional. |
| `sound` | `str` | sim | O ID do som que os outros ouvem quando ele morre, como `minecraft:entity.player.death`. Se faltar, nada é ouvido. Adicionado no Calcite 1.193. Opcional. |
| `sound_category` | `str` | sim | Como o que esse som toca, com o nome que o `/playsound` usa, como `player`. Adicionado no Calcite 1.193. Opcional. |
| `sound_volume` | `f32` | sim | O volume, 1 é o normal. Adicionado no Calcite 1.193. Opcional. |
| `sound_pitch` | `f32` | sim | O tom, 1 é o normal. Adicionado no Calcite 1.193. Opcional. |
| `by` | [`handle:entity`](README.md#handles) | não | Quem causou o dano fatal, jogador ou não, se conhecido. Adicionado no Calcite 1.193. Opcional. |
| `dealt_by` | [`handle:entity`](README.md#handles) | não | O que o infligiu, como a flecha ou a TNT, se conhecido. É o mesmo que `by` quando ele próprio o fez. Adicionado no Calcite 1.193. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Enviado por hosts a partir da 1.193. Opcional. |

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
| `block` | `block_pos` | não | O bloco para o qual o jogador olha, se houver um ao alcance e nenhuma entidade na frente. Desde a 1.193. Opcional. |
| `face` | [`enum:Face`](types.md#face) | não | A face desse bloco para a qual o jogador olha. Desde a 1.193. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade para a qual olha, se houver uma ao seu alcance e nenhum bloco na frente. Desde a 1.193. Opcional. |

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
| `fuel` | `i32` | não | Para quantas levas mais o combustível serve. |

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
| `block` | `block_pos` | não | O bloco ao seu alcance para o qual olha, atrás de qualquer entidade. Desde a 1.193. Opcional. |
| `face` | [`enum:Face`](types.md#face) | não | A face dele para a qual olha. Desde a 1.193. Opcional. |
| `at` | `vec3` | não | Para que parte dele olha, como um lugar no mundo. Desde a 1.193. Opcional. |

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
| `aimed` | `bool` | não | Se é o golpe em si, e não um golpe em arco que também atinge a entidade. A estocada de uma lança o é para cada entidade que atinge, logo antes de feri-la. Adicionado no Calcite 1.193. Opcional. |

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
| `entity` | [`handle:entity`](README.md#handles) | não | O orbe, se os pontos vierem de um. Adicionado no Calcite 1.193. Opcional. |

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
| `world` | [`handle:world`](README.md#handles) | não | O mundo que tem a regra só para si, um criado por um plugin. Omitido para uma regra do servidor, que os outros mundos compartilham. Enviado por hosts a partir da 1.193. Opcional. |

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
| `reason` | `str` | não | `dropped` em caso de sucesso, `denied` se o arremesso foi recusado ou `changed` se as condições iniciais deixaram de valer. `vanished` se um manipulador de `item_drop` definiu `spawns` como false: a pilha saiu do inventário e nenhum item apareceu. |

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

## entity_change_block

Uma entidade está prestes a mudar um bloco: um enderman pega ou deixa um, um bloco em queda se assenta, uma ovelha pasta, um zumbi quebra uma porta, uma criatura ou um jogador pisoteia terra arada, um jogador come um pedaço de bolo, põe uma vela nele, enche uma composteira, trabalha um bloco com enxada, pá ou machado, encera cobre, põe um olho de ender em uma moldura, derrama água na terra, escova areia ou cascalho suspeito, colhe bagas brilhantes, ilumina minério de redstone, derrete neve fofa ou inclina uma gotejafolha grande, uma flecha em chamas acende TNT, uma garrafa de água arremessada apaga um fogo, um devastador ou um wither quebra o que está no caminho, ou um barco uma vitória-régia. Cancelar mantém o bloco. Um bloco em queda recusado some e não solta nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `from` | `u32` | não | O estado dele agora. |
| `state` | `u32` | não | O estado que ele recebe. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## entity_shoot

Um jogador ou uma criatura está prestes a atirar com um arco ou uma besta. Dispara antes do `entity_coming` do que é atirado. Cancelar impede que o projétil entre no mundo. A munição é gasta mesmo assim. `entity_coming` não vem para um projétil que um plugin remove aqui.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | Quem atira. |
| `projectile` | [`handle:entity`](README.md#handles) | não | O que é atirado. Pode ser lido e mudado como qualquer outra entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `weapon` | `item` | não | O arco ou a besta. |
| `ammo` | `item` | não | O que ele atira. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura a arma. |
| `force` | `f32` | não | Quanto o arco foi puxado, de 0 a 1, ou um terço da velocidade com que uma besta ou uma criatura atira. |

## player_toggle

Um jogador está prestes a começar ou parar de se agachar, correr, voar, planar ou nadar, conforme o cliente ou o movimento dele. Cancelar o deixa como está, e o cliente é avisado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `what` | `str` | não | `sneak`, `sprint`, `fly`, `glide` ou `swim`. |
| `on` | `bool` | não | Se ele começa. |

## player_food

A comida de um jogador está prestes a mudar porque ele come, fica com fome ou tem um efeito de saturação. Cancelar deixa a comida e a saturação como estão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `food` | `i32` | sim | A comida dele depois. Um valor mudado fica entre 0 e 20. |
| `item` | `item` | não | O que ele come. Opcional. |
| `why` | `str` | não | `eat`, `hunger` ou `effect`. |
| `whole` | `i32` | não | O que `food` seria se nada o limitasse a 20. |

## entity_combust

Uma criatura, um jogador, um item no chão ou um orbe de experiência pegou fogo, antes de o fogo fazer efeito. Cancelar devolve o fogo que tinha antes, que quase sempre é nenhum. Em um servidor com um plugin feito para o Paper, vem também para barcos, carrinhos de mina, suportes de armadura, projéteis e bolas de fogo, cada vez que o fogo os acende.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | Quem queima. |
| `seconds` | `f32` | sim | Por quanto tempo, antes de a armadura encurtar. |
| `by` | [`handle:entity`](README.md#handles) | não | A entidade que causou isso, como um zumbi em chamas, uma flecha ou um raio. Opcional. |
| `why` | `str` | não | `entity`, `fire`, `lava` ou `sun`. `other` é o fogo próprio de uma bola de fogo, ou um suporte de armadura aceso pelo que o fere. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## player_fish

Um jogador lança uma vara de pescar ou a recolhe, ou um peixe se aproxima, morde a isca ou escapa. Cancelar um lançamento impede que o anzol entre no mundo, cancelar uma mordida faz o peixe ir embora antes que alguém o veja ou ouça, e cancelar o resto deixa o anzol onde está. Que um peixe se aproxime ou escape não pode ser cancelado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `hook` | [`handle:entity`](README.md#handles) | não | O anzol. |
| `state` | `str` | não | `fishing` ao lançar, `caught_fish`, `caught_entity`, `in_ground`, `reel_in`, ou `bite` quando um peixe morde a isca, `lured` quando um se aproxima e `failed_attempt` quando um escapou. |
| `caught` | [`handle:entity`](README.md#handles) | não | A entidade que ele puxa, ou o item que pescou, que ainda não está no mundo e pode ser mudado. Opcional. |
| `xp` | `i32` | sim | A experiência que uma captura dá. Não menos que 0. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura a vara. |

## player_shear

Um jogador está prestes a tosquiar uma criatura, e já está decidido o que sai dela. Cancelar deixa a criatura e a tesoura como estão. `entity_shear` pergunta antes disso e vem primeiro. Ele também vale para uma sela e outras coisas que uma criatura usa.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `item` | `item` | não | A tesoura. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que a segura. |
| `items` | `list:item` | sim | O que sai dela. |

## player_bed

Um jogador está prestes a se deitar em uma cama, tentou se deitar em uma que não serve, ou sai de uma. Cancelar o mantém de pé e, em uma cama que não serve, também evita a mensagem e a explosão. Sair da cama não pode ser cancelado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A cama. |
| `what` | `str` | não | `enter` ou `leave`. |
| `result` | `str` | não | Se ele dormiria: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` ou `explosion`. |
| `allows` | `bool` | sim | Se ele se deita. True para `ok` e false para os outros, a menos que um manipulador mude isso. |
| `explodes` | `bool` | sim | Se a cama explode, ou se uma cama de palha se quebra. Ausente onde não faria isso. Opcional. |
| `message` | `text` | sim | O que ele fica sabendo sobre uma cama que não serve. Opcional. |
| `may_sleep` | `bool` | não | Com `enter`, se agora dá para dormir ali em uma cama dessas, seja qual for o impedimento. Uma cama também pode estar longe demais de dia. Opcional. |
| `sets_spawn` | `str` | não | Com `enter`, se a cama define agora o ponto de renascimento ali: `yes`, `too_light` se precisa estar escuro ou `never`. Opcional. |

## player_hide

Um plugin escondeu um jogador ou uma entidade de um jogador, ou volta a mostrar. É avisado no fim desse tick. Enquanto um plugin escuta isto, quem entra não é mostrado a ninguém, nem ninguém a essa pessoa, até os plugins receberem `player_join`, então quem é escondido ali nunca chegou a ser visto.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador de quem é escondido. |
| `uuid` | `str` | não | O UUID de quem ou do que é escondido, em minúsculas e com hífens. |
| `hidden` | `bool` | não | Se o jogador não pode mais ver. |

## entity_interact

Uma entidade que não é um jogador está prestes a acionar um bloco por estar sobre ele, dentro dele ou junto a ele. Cancelar mantém o bloco como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `how` | `str` | não | O que ela faz: pisar em uma placa de pressão (`plate`), apertar um botão de madeira (`button`), puxar uma linha de armadilha (`tripwire`), inclinar uma plantaforma (`dripleaf`), acender um minério (`ore`), abrir uma porta (`door`), pisotear terra arada (`trample`) ou pisar em um ovo (`egg`). |

## entity_mount

Uma entidade ou um jogador monta em outra entidade ou desmonta dela. Cancelar impede isso quando `asked` é verdadeiro. Caso contrário, acontece de qualquer forma ou já aconteceu.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | Quem monta. |
| `vehicle` | [`handle:entity`](README.md#handles) | não | O que é montado. |
| `on` | `bool` | não | Se está montando. |
| `asked` | `bool` | não | Se cancelar impede isso. |
| `gone` | `nbt` | não | O que era montado, se já não está lá, como um carrinho que foi removido. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## vehicle_damage

Um barco ou um carrinho de mina está prestes a sofrer dano de um ataque, um projétil ou uma explosão. Se isso o quebra, o evento vem uma segunda vez com `breaks`, e cancelar esse o mantém inteiro.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O barco ou o carrinho de mina. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano. |
| `attacker` | [`handle:entity`](README.md#handles) | não | Quem causou o dano. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `attacker`, como a flecha. Opcional. |
| `amount` | `f32` | sim | O dano. Mudá-lo quando `breaks` é verdadeiro não tem efeito. |
| `breaks` | `bool` | não | Se está prestes a quebrar. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## hanging_break

Uma pintura, uma moldura, o nó de um laço ou uma almofada está prestes a quebrar, ou o item de uma moldura prestes a cair. Cancelar mantém tudo como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O que está pendurado ali. |
| `cause` | `str` | não | `physics` quando nada mais o segura, `obstruction` quando há algo no lugar, `entity`, `explosion` ou `default`. |
| `by` | [`handle:entity`](README.md#handles) | não | Quem ou o que o quebra. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `by`, como a flecha. Opcional. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano, quando sofre dano. Opcional. |
| `item` | `bool` | não | Se só o item da moldura cai, e a moldura fica. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## entity_air

O ar de um jogador ou de uma criatura está prestes a mudar: menos debaixo d'água, mais fora dela, ou o que um plugin define com o ato `air`. Cancelar o deixa como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O jogador ou a criatura. |
| `had` | `i32` | não | Quanto tem agora, em ticks. |
| `air` | `i32` | sim | Quanto está prestes a ter. Em -20 sofre dano e volta a ter 0. |

## entity_leash

O laço de uma entidade está prestes a ser preso em algo, ou se solta. Cancelar impede isso quando é um jogador que o faz. Caso contrário, já aconteceu.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade presa no laço. |
| `holder` | [`handle:entity`](README.md#handles) | não | Em quem ou em que ela fica presa: um jogador ou o nó de uma cerca. É omitido quando o laço se solta. Opcional. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que faz isso. Opcional. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que ele usa. Opcional. |
| `why` | `str` | não | `tie`, ou `player`, `distance` ou `holder_gone` quando se solta. |

## entity_tamed

Um jogador está prestes a domesticar uma criatura. Ela ainda está selvagem quando um manipulador fica sabendo. Cancelar a mantém selvagem, como se a tentativa tivesse falhado. `entity_tame` pergunta primeiro e, se for cancelado, este não é disparado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `owner` | [`handle:player`](README.md#handles) | não | O jogador. |

## creeper_charge

Um raio está prestes a carregar um creeper. Cancelar o deixa como está, mas ele ainda sofre dano.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O creeper. |
| `bolt` | [`handle:entity`](README.md#handles) | não | O raio. Opcional. |

## entity_knockback

Um golpe ou uma explosão está prestes a empurrar uma criatura ou um jogador. Cancelar mantém o movimento como está. Não é disparado quando o empurrão não muda nada, como ao ser resistido, nem para suportes de armaduras.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | Quem é empurrado. |
| `by` | [`handle:entity`](README.md#handles) | não | Quem causou isso: quem golpeou ou quem atirou o que acertou. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `by`, como a flecha. Opcional. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano do golpe de que faz parte. Opcional. |
| `why` | `str` | não | `hurt` para o empurrão de qualquer golpe, `attack` para o que uma corrida ou um encantamento acrescenta, `sweep`, `shield`, `projectile` para o da própria flecha, ou `explosion`. |
| `strength` | `f64` | não | A força dele, antes da resistência. |
| `push` | `vec3` | sim | O que ele acrescenta ao movimento, em blocos por tick. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## client_payload

Um cliente em jogo enviou dados personalizados por um canal que plugins abriram com `channel_open` ou `channel_open_quietly`. Todos os plugins ouvem, não importa quem abriu o canal.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `channel` | `str` | não | O ID do canal. |
| `payload` | `nbt` | não | Os dados, uma matriz de bytes. |

## client_channels

Um cliente em jogo anunciou canais de dados personalizados que não tinha, ou retirou alguns.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `channels` | `list:str` | não | Os IDs dos canais, na ordem em que o cliente os citou. |
| `added` | `bool` | não | Se agora ele os tem. |

## unknown_command

Um jogador, o console, o RCON, um bloco de comando ou um carrinho com um deu um comando que ninguém conhece, ou só o começo de um, e está prestes a ser avisado. Se a mensagem for alterada, ele recebe essa em vez da do servidor, e se for omitida, não recebe nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador, omitido para todos os outros. Opcional. |
| `command` | `str` | não | O comando, sem a `/`. |
| `message` | `text` | sim | O que é dito. Opcional. |
| `rcon` | `bool` | não | Se veio pelo RCON. Omitido nos demais casos. Opcional. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo do bloco de comando ou do carrinho. Omitido para todos os outros. Opcional. |
| `pos` | `block_pos` | não | O bloco de comando. Opcional. |
| `minecart` | [`handle:entity`](README.md#handles) | não | O carrinho com bloco de comando. Opcional. |
| `name` | `str` | não | O nome pelo qual ele atende: o que recebeu, ou `@`. Opcional. |

## commands_sent

O cliente de um jogador está prestes a receber os comandos que mostra e completa. Um nome retirado da lista não é mostrado, mas ainda funciona para quem o digitar e puder usá-lo. Nomes que não estavam lá não são adicionados.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `commands` | `list:str` | sim | Os nomes dos comandos, sem a `/`. |
| `trees` | `list:nbt` | sim | Os argumentos que o cliente mostra dos seus comandos no lugar daqueles com que foram registrados: uma lista, vazia no início, à qual se adicionam compostos de `commands`, os handles deles, e `nodes`. Sem nós, o cliente não mostra nenhum deles. Um nó com `names` é mostrado como os comandos com esses nomes, sejam de quem forem e existam ou não. O servidor continua lendo cada comando como foi registrado. |

## client_options

Um jogador no jogo mudou as opções do seu cliente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `options` | `nbt` | não | As opções, como `connection_info` as informa. |
| `before` | `nbt` | não | As que havia antes. |

## bucket_use

Um jogador está prestes a encher um balde com um bloco, ou a esvaziar um.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que é esvaziado, ou onde é despejado. |
| `clicked` | `block_pos` | não | O bloco em que clicou. |
| `face` | [`enum:Face`](types.md#face) | não | A face em que clicou. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão em que está. |
| `fills` | `bool` | não | Se é enchido, e não esvaziado. |
| `item` | `item` | não | O balde. |
| `result` | `item` | sim | O que recebe por ele. Um jogador no modo criativo mantém o que esvazia. |
| `entity` | [`handle:entity`](README.md#handles) | não | A vaca, coguvaca ou cabra que é ordenhada. Só está presente nesse caso, que acontece em um servidor com um plugin feito para o Paper. `pos` e `clicked` são então o lugar onde ela está. Opcional. |

## player_hit_block

Um jogador clicou em um bloco para minerá-lo. Acontece uma vez por clique, antes de o bloco saber disso e antes de `player_break_check`. Se for cancelado, o bloco fica. Blocos que o jogador não pode minerar, como os da proteção do spawn, não são informados.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `face` | [`enum:Face`](types.md#face) | não | A face em que clicou. |
| `item` | `item` | não | O item na mão principal. É omitido se a mão estiver vazia. Opcional. |
| `instant` | `bool` | sim | Se o bloco quebra na hora, como a grama, e todos no modo criativo. Defina como true para quebrar um que não quebraria. False não tem efeito. |
| `stays` | `bool` | não | Se ele não pode quebrá-lo, como no modo aventura, então é só um clique. Só os plugins feitos para o Paper ficam sabendo; nos demais casos é omitido. Opcional. |

## player_dig_abort

Um jogador soltou um bloco ao seu alcance antes de quebrá-lo, mesmo um que não podia escavar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `item` | `item` | não | O item na mão principal, omitido se estiver vazia. Opcional. |

## player_release_item

Um jogador soltou um item que estava usando, como um arco ou um escudo, antes de ele fazer o que faz nesse momento. Um item que é consumido, como comida, não é solto.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão em que está. |
| `item` | `item` | não | O item. |
| `ticks` | `i32` | não | Por quantos ticks foi usado. |

## player_step

O passo de um jogador está prestes a afundar uma placa de pressão, pisotear terra arada, quebrar um ovo de tartaruga ou inclinar uma gotejafolha grande, ou é sobre minério de redstone. Se for cancelado, o bloco fica como está, e uma placa sobre a qual o jogador continue é perguntada de novo a cada tick. Um passo em uma linha de armadilha não é avisado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |

## restart_handoff

Um hot restart está prestes a salvar o mundo e entregar os jogadores ao novo processo. `on_unload` vem depois do handler do último plugin. O que um handler altera é salvo e levado para o novo processo. Os handlers rodam do último plugin carregado ao primeiro. Se o restart falhar, este processo continua, e um plugin que tem `whole_world` recebe `on_reload` com a própria versão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | não | `core` |

## item_despawn

Um item está ali há cinco minutos e está prestes a sumir. Cancelar o mantém por mais esse mesmo tempo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O item. |
| `at` | `vec3` | não | Onde ele está. |

## potion_splash

Uma poção arremessada quebrou, antes de fazer algo a alguém. Cancelar evita os efeitos e a água dela, e que uma prolongada deixe uma nuvem. O fogo no lugar que ela atingiu já está apagado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A poção. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. |
| `at` | `vec3` | não | Onde ela está. |
| `hit` | [`handle:entity`](README.md#handles) | não | A entidade que ela atingiu. Opcional. |
| `pos` | `block_pos` | não | O bloco que ela atingiu. Opcional. |
| `face` | [`enum:Face`](types.md#face) | não | A face desse bloco. Opcional. |
| `lingering` | `bool` | não | Se é uma poção prolongada. |
| `targets` | [`list:handle:entity`](README.md#handles) | sim | Quem recebe os efeitos, se ela tiver algum: criaturas e jogadores por perto. Um manipulador pode acrescentar outros do mesmo mundo. Vazia para uma poção prolongada. |
| `strengths` | `list:f64` | sim | Uma lista de números decimais, um para cada um de `targets`: com que força ela os alcança, até 1. Quem tem 0 não recebe nada. |
| `hurt` | [`list:handle:entity`](README.md#handles) | sim | Quem a água fere. Um manipulador pode tirar alguns e acrescentar outras criaturas. Opcional. |
| `put_out` | [`list:handle:entity`](README.md#handles) | sim | Quem está em chamas e a água apaga. Opcional. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | sim | Os axolotes a quem a água dá ar. Opcional. |
| `cloud` | [`handle:entity`](README.md#handles) | não | A nuvem que uma poção prolongada deixa. Ela ainda não está no mundo, e um manipulador pode mudá-la. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## entity_birth

Dois animais ou aldeões estão prestes a ter um filhote, que já está feito, com tudo o que recebe deles. Cancelar impede que ele nasça. `entity_breed` pergunta antes de ele existir e vem primeiro. `entity_coming` vem depois. Não é enviado para os que põem ovos ou desovam: tartarugas, sapos e farejadores.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O filhote. Ele ainda não está no mundo, e um manipulador pode mudá-lo. |
| `mother` | [`handle:entity`](README.md#handles) | não | Quem o tem. |
| `father` | [`handle:entity`](README.md#handles) | não | O outro. |
| `breeder` | [`handle:player`](README.md#handles) | não | O jogador que os alimentou. Opcional. |
| `xp` | `i32` | sim | A experiência que isso dá, 0 para nenhuma. |

## player_totem

Um jogador está prestes a morrer, a menos que um totem da imortalidade o salve. É enviado esteja ele segurando um ou não, mas não para aquilo de que um totem nunca salva, como o vazio e `/kill`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura o totem, omitida quando nenhuma segura. Opcional. |
| `saves` | `bool` | sim | Se ele sobrevive, o que gasta o totem. Um manipulador também pode salvá-lo sem um. |

## slime_split

Um slime, um cubo de magma ou um cubo de enxofre morreu e está prestes a se dividir em menores. Cancelar faz com que não reste nenhum.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `body` | `nbt` | não | O que ele era, como em `entity_body`, sem tudo o que vestia ou fazia. Ele já se foi. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |
| `count` | `i32` | sim | Em quantos ele se divide, até 1024. |

## stand_swap

Um jogador está prestes a dar algo a um suporte de armaduras, tirar algo dele, ou as duas coisas. Cancelar deixa os dois como estão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | O suporte de armaduras. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que ele usa. |
| `slot` | `str` | não | Onde no suporte: `mainhand`, `offhand`, `feet`, `legs`, `chest` ou `head`. |
| `held` | `item` | não | O que ele segura. Opcional. |
| `has` | `item` | não | O que o suporte tem ali. Opcional. |

## vehicle_move

Um barco ou um carrinho de mina se moveu ou virou. Disparado uma vez quando o tick termina.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O barco ou o carrinho de mina. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. |
| `from` | `vec3` | não | Onde estava. |
| `to` | `vec3` | não | Onde ela está. |
| `from_yaw` | `f32` | não | Para onde estava virado. |
| `from_pitch` | `f32` | não | O quanto apontava para cima ou para baixo. |
| `yaw` | `f32` | não | Para onde está virado. |
| `pitch` | `f32` | não | O quanto aponta para cima ou para baixo. |

## menu_drag

Um jogador soltou depois de arrastar uma pilha pelos espaços de um menu, antes de ela ser posta neles. Um só espaço também conta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `menu` | `i64` | não | O número do menu, como `menu_info` o dá. |
| `kind` | `i32` | não | 0 para dividir por igual, 1 para um em cada, 2 para uma pilha cheia em cada no modo criativo. |
| `slots` | `nbt` | não | O que cada espaço teria, pelo número no menu. |
| `carried` | `item` | não | A pilha no cursor. Opcional. |
| `left` | `item` | sim | O que fica no cursor, omitido para nada. Opcional. |

## creative_slot

Um jogador no modo criativo põe uma pilha no inventário, ou solta uma, pelo menu criativo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `slot` | `i32` | não | O espaço do menu do inventário dele, ou -1 para soltar. |
| `item` | `item` | sim | A pilha, omitida para esvaziar o espaço. Opcional. |

## inventory_close

Um jogador fechou o próprio inventário, antes de voltar o que está na grade de criação.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## swap_hands

Um jogador está trocando o que segura com o da outra mão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `main` | `item` | sim | O que ficará na mão principal, omitido para nada. Opcional. |
| `off` | `item` | sim | O que ficará na outra mão, omitido para nada. Opcional. |

## item_break

Um item que um jogador usa ou veste está gasto e prestes a quebrar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | A pilha. |
| `slot` | `i32` | não | O espaço dela no inventário do jogador, ou -1 para o cursor. |

## menu_result

Mudou o que há em uma grade de fabricação, uma bigorna, uma mesa de ferraria, um rebolo, uma mesa de cartografia, um tear ou um cortador de pedras, ou o nome em uma bigorna, e o resultado é calculado de novo. Quando um clique fabrica vários, ele vem antes de cada um. `menu_info` e os espaços do menu mostram como está agora.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `slot` | `i32` | não | O espaço do resultado no menu. |
| `result` | `item` | sim | O que ele faz, omitido se não fizer nada. Opcional. |
| `recipe` | `str` | não | O ID da receita, para uma grade de fabricação ou uma mesa de ferraria que faz algo. Opcional. |

## item_move

Um funil, um carrinho com funil, um liberador ou um fabricador está prestes a mover um item de um recipiente para outro. Cancelar deixa o item onde está, e um funil espera antes de tentar de novo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `from` | `nbt` | não | O recipiente que ele deixa: `pos` para um bloco, a primeira metade no caso de um baú grande, ou uma `entity`. |
| `to` | `nbt` | não | O recipiente para onde ele vai, da mesma forma. |
| `item` | `item` | sim | O que é movido. Outra coisa colocada aqui entra no lugar, e o recipiente que ele deixaria fica com o seu. Em um servidor com um plugin feito para o Paper, um funil gasta o seu mesmo assim, como lá. |
| `pushes` | `bool` | não | Se quem move é o recipiente que ele deixa, e não o que o recebe. |

## hopper_pickup

Um funil, ou um carrinho com um, está prestes a recolher um item que está sobre ele ou acima dele. Cancelar deixa o item, e o funil pergunta de novo na próxima tentativa.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O funil, ou o bloco em que o carrinho está. |
| `minecart` | [`handle:entity`](README.md#handles) | não | O carrinho com funil, quando não é um bloco. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade do item. |
| `item` | `item` | não | A pilha dela. |

## furnace_burn

Uma fornalha, um alto-forno ou um defumador está prestes a queimar combustível. Cancelar deixa o combustível, e a fornalha pergunta de novo no próximo tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A fornalha. |
| `item` | `item` | não | O combustível, antes de pegar um. |
| `burn_time` | `i32` | sim | Por quantos ticks ele queima. |
| `consume` | `bool` | sim | Se ela pega um do combustível. |

## furnace_start

Uma fornalha, um alto-forno ou um defumador começa a cozinhar um item.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A fornalha. |
| `item` | `item` | não | O que ela cozinha. |
| `recipe` | `str` | não | O ID da receita. |
| `ticks` | `i32` | sim | Quantos ticks leva. |

## furnace_smelt

Uma fornalha, um alto-forno ou um defumador terminou de cozinhar um item. Cancelar deixa o item, e a fornalha começa com ele de novo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A fornalha. |
| `item` | `item` | não | O que ela cozinhou, antes de pegar um. |
| `result` | `item` | sim | O que sai disso. Se não couber com o que já está na fornalha, não sai nada. |
| `recipe` | `str` | não | O ID da receita. |

## furnace_extract

Um jogador pegou o que uma fornalha fez e recebe a experiência por isso. Vem uma vez para cada receita usada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A fornalha. |
| `recipe` | `str` | não | O ID da receita. |
| `item` | `item` | não | O que foi pego, tudo. |
| `amount` | `i32` | não | Quantos foram pegos. |
| `xp` | `i32` | sim | A experiência. |

## brew_fuel

Um suporte de poções está prestes a pegar combustível. Cancelar deixa o combustível, e o suporte pergunta de novo no próximo tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O suporte de poções. |
| `item` | `item` | não | O combustível, antes de pegar um. |
| `power` | `i32` | sim | Para quantas poções ele serve. |
| `consume` | `bool` | sim | Se ele pega um do combustível. |

## enchant_offers

Uma mesa de encantamentos está prestes a mostrar a um jogador o que pode fazer com um item. Cancelar não mostra nenhuma oferta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `item` | `item` | não | O item na mesa. |
| `offers` | `nbt` | sim | `offers`, uma lista de três compostos com `enchantment`, o ID dele, `level` e `cost`, o nível de experiência que pede. Um composto vazio não é oferta nenhuma. |
| `shelves` | `i32` | não | Quantas estantes a mesa tem. |
| `allowed` | `bool` | sim | Se a mesa faz ofertas para o item. Só vem em um servidor com um plugin feito para o Paper, e só para um item que a mesa não aceita, como um já encantado. Nesse caso é falso: `offers` são as ofertas que ela faria, e ela não mostra nenhuma até um handler definir isto como verdadeiro. Opcional. |

## enchant_item

Um jogador está encantando um item em uma mesa de encantamentos. Cancelar deixa o item, os níveis e a lápis-lazúli como estavam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `item` | `item` | não | O item. |
| `cost` | `i32` | sim | O nível de experiência que pede. Menos são gastos. |
| `button` | `i32` | não | A oferta que ele escolheu, de 0 a 2. |
| `enchantments` | `nbt` | sim | O nível de cada encantamento que ele recebe, pelo ID. |
| `hint` | `str` | não | O encantamento que a oferta mostrava. Opcional. |
| `hint_level` | `i32` | não | O nível que ela mostrava. Opcional. |

## trade_select

Um jogador está escolhendo uma oferta no menu de um comerciante, o que move o pagamento do inventário dele para lá. Cancelar o deixa onde está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `index` | `i32` | não | O lugar da oferta, a partir de 0. Pode ser uma que não existe. |

## entity_add

Uma entidade entrou no mundo dela: surgiu, foi carregada com o chunk ou veio de outro mundo. Disparado quando o tick termina, para as que ainda estão lá.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. |

## merchant_offer

Um aldeão ou um vendedor ambulante está prestes a ter mais uma coisa para negociar. Cancelar a deixa de fora.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O aldeão ou o vendedor. |
| `offer` | `nbt` | sim | A oferta, como o jogo a salva: `buy`, `buyB`, `sell` e o resto. |

## xp_bottle

Um frasco de experiência quebrou e está prestes a dar a experiência dele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O frasco. |
| `hit` | [`handle:entity`](README.md#handles) | não | A entidade que ele atingiu. Opcional. |
| `pos` | `block_pos` | não | O bloco que ele atingiu. Opcional. |
| `face` | [`enum:Face`](types.md#face) | não | A face desse bloco. Opcional. |
| `xp` | `i32` | sim | A experiência, 0 para nenhuma. |
| `shows` | `bool` | sim | Se o respingo é visto e ouvido. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## item_merge

Um item no chão está prestes a se juntar a outro igual. Cancelar os mantém separados, e a pergunta se repete enquanto estiverem perto um do outro.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O item que se junta ao outro. |
| `target` | [`handle:entity`](README.md#handles) | não | O outro item. |

## cloud_apply

Uma nuvem de efeitos, como a de uma poção prolongada, está prestes a dá-los a quem está nela.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A nuvem. |
| `targets` | [`list:handle:entity`](README.md#handles) | sim | Quem recebe os efeitos. Um manipulador pode tirar alguns e acrescentar outros do mesmo mundo. Vazia se nenhum dos que estão dentro os recebe. |

## entity_moved

Uma entidade que não é um jogador está prestes a estar em outro lugar de uma vez: com `/teleport`, ou porque um enderman, um shulker ou um animal de estimação faz isso por conta própria. Não é disparado para portais nem para o que os plugins teleportam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que ela está. |
| `from` | `vec3` | não | Onde ela está. |
| `to_world` | [`handle:world`](README.md#handles) | sim | O mundo para onde ela vai. |
| `to` | `vec3` | sim | Em que lugar dele. |

## portal_touch

Um jogador ou outra entidade está em um portal. Disparado quando cada tick termina enquanto estiver lá, com um dos blocos dele. Cancelar impede que esse tempo conte para atravessá-lo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O jogador ou a entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. |
| `pos` | `block_pos` | não | O bloco do portal. |
| `kind` | `str` | não | `nether`, `end` ou `gateway`. |

## arrow_pickup

Um jogador está prestes a pegar uma flecha ou um tridente. Cancelar o deixa onde está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A flecha ou o tridente. |
| `item` | `item` | sim | O que ele recebe. |

## player_exhaustion

Algo que um jogador fez, ou que aconteceu com ele, está prestes a deixá-lo com mais fome.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `why` | `str` | não | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` ou `unknown`. |
| `amount` | `f32` | sim | Quanto. Em 4, ele perde um ponto de saturação ou de comida. |

## orb_pickup

Um jogador está prestes a pegar um orbe de experiência. Cancelar o deixa onde está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | O orbe. |

## block_ignite

Fogo está prestes a ser aceso onde não havia, ou um jogador está prestes a acender uma vela ou uma fogueira. O que um plugin ou um comando coloca não o dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |
| `item` | `str` | não | Com o que um jogador o acende, como `minecraft:flint_and_steel`. Opcional. |

## block_burn

O fogo está prestes a consumir um bloco.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## block_spread

Um bloco está prestes a se espalhar para outro lugar, como fazem o fogo, a grama e os cogumelos.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## block_formed

Um bloco está prestes a se formar: neve e gelo no frio, pedra onde lava e água se encontram, concreto, cobre mais velho, e o que um golem de neve ou passos gelados deixam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## block_fade

Um bloco está prestes a derreter, morrer, secar ou apagar: gelo e neve, grama, coral, terra arada, folhas e fogo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## block_grow

Uma planta está prestes a crescer um estágio ou um bloco. Árvores e o que mais cresce muitos blocos de uma vez não o disparam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## fluid_flow

A água ou a lava está prestes a fluir de um bloco para o próximo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que muda. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O bloco de onde vem, se houver. Opcional. |

## structure_grow

Algo está prestes a crescer em muitos blocos de uma vez: uma árvore, um cogumelo ou fungo gigante, ou o que a farinha de osso faz. Nenhum deles está lá ainda.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que cresce. |
| `feature` | `str` | não | A feature que é, como `minecraft:fancy_oak`, ou vazio se não for nenhuma. |
| `meal` | `bool` | não | Se é a farinha de osso que faz isso. |
| `states` | `nbt` | sim | `blocks`, quatro inteiros para cada bloco que muda: seu x, y e z e o ID de estado de bloco em execução que ele passa a ter. O que um handler tira fica como está. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## block_dispense

Um ejetor ou liberador está prestes a fazer algo com um item. Cancelar deixa o item dentro dele. O que um liberador move para um contêiner dispara `item_move` em vez disso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O ejetor ou liberador. |
| `item` | `item` | sim | Um do item que ele sorteou. Outro que faz o mesmo é usado no lugar, em troca de um do que foi sorteado. Um que faz outra coisa é usado por si só: o evento dispara de novo para ele, e nada é gasto. |
| `slot` | `i32` | não | O espaço em que está, de 0 a 8. |
| `count` | `i32` | não | Quantos há no slot. |
| `behavior` | `str` | não | O que é feito com ele, como `minecraft:shoot_projectile` ou `minecraft:drop_item`. |
| `to` | `block_pos` | não | O bloco à frente dele. |
| `dropper` | `bool` | não | Se é um liberador. |
| `velocity` | `vec3` | sim | A velocidade com que o item sai, só quando ele é solto. Opcional. |
| `wearer` | `nbt` | não | Quem o vestiria, só quando há alguém, como um composto com o `uuid` em quatro inteiros. Opcional. |

## sign_change

Um jogador está prestes a escrever em uma placa. Cancelar deixa o texto que ela tinha.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A placa. |
| `front` | `bool` | não | Se é a frente da placa. |
| `lines` | `nbt` | sim | `lines`, suas quatro linhas de cima para baixo, cada uma um componente de texto em NBT. |

## portal_create

Um portal está prestes a se formar: aceso em sua moldura, construído onde outro leva, ou a plataforma do End. Quem passaria por um que não é construído fica onde está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O canto mais baixo do interior de um portal do Nether, ou o meio da plataforma. |
| `reason` | `str` | não | `fire`, `nether_pair` ou `end_platform`. |
| `states` | `nbt` | sim | `blocks`, quatro inteiros para cada bloco que muda: seu x, y e z e o ID de estado de bloco em execução que ele passa a ter. O que um handler tira fica como está. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## sponge_absorb

Uma esponja está prestes a absorver a água ao redor. Cancelar deixa a água, e a esponja seca.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A esponja. |
| `states` | `nbt` | sim | `blocks`, quatro inteiros para cada bloco que muda: seu x, y e z e o ID de estado de bloco em execução que ele passa a ter. O que um handler tira fica como está. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## cauldron_change

Um caldeirão está prestes a encher ou esvaziar. Cancelar o deixa como está, e também o item usado nele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O caldeirão. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `reason` | `str` | não | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` por quem queimava nele, ou `natural_fill`. O que se enche ou se esvazia é o balde ou a garrafa, não o caldeirão. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## tnt_prime

Um bloco de TNT está prestes a ser aceso. Cancelar deixa o bloco, também quando um fogo ou uma explosão o levaria. O fogo tenta de novo e dispara o evento a cada vez. Se um jogador quebra o bloco, ele some de qualquer forma, e só o TNT fica sem acender.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O TNT. |
| `reason` | `str` | não | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` ou `dispenser`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `from` | `block_pos` | não | O ejetor ou o fogo que o acendeu, se foi um deles. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | A entidade que o acendeu diretamente, como uma flecha ou outro TNT que explodiu. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## chunk_view

Um jogador recebeu chunks, ou deixou para trás alguns que o cliente dele esquece. Vem no fim do tick, então o que um plugin enviar por conta própria nessa hora chega depois deles.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que os chunks estão. |
| `sent` | `bool` | não | Se foram enviados, e não deixados para trás. |
| `chunks` | `nbt` | não | `chunks`, com dois inteiros para cada um: o X e o Z dele, em chunks. |

## game_event

Aconteceu algo que sensores de sculk, wardens e allays podem ouvir, como um passo ou um bloco colocado. Cancelar impede que qualquer um deles ouça, e o que aconteceu fica como está. Vem com muita frequência: faça pouco nele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco em que acontece. |
| `at` | `vec3` | não | O lugar exato. |
| `event` | `str` | não | O evento de jogo, como `minecraft:step`. |
| `radius` | `i32` | sim | Até onde se ouve, em blocos. No máximo 128. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## rule_change

Um comando, um jogador ou um plugin está prestes a mudar uma regra de jogo. Cancelar a deixa como está. O que plugins mudam dispara quando o tick termina.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo de quem a muda. A regra muda em todos os mundos, mas `pvp` e `spawn_mobs` só nesse se um plugin o criou. |
| `rule` | `str` | não | A regra, como `keep_inventory`. |
| `was` | `i32` | não | O que vale agora. Uma regra de sim ou não é 1 ou 0. |
| `value` | `i32` | sim | O que vai valer. Um valor que a regra não aceita vira o mais próximo que ela aceita. |
| `reason` | `str` | não | `command`, `screen` para a tela de regras de um cliente, ou `plugin`. |
| `actor` | `nbt` | não | O jogador ou a entidade que a muda, como um composto com o `uuid` em quatro inteiros. Opcional. |

## time_skip

O relógio de um mundo está prestes a saltar, por um comando, um plugin ou porque todos dormiram. Cancelar deixa o relógio como está. O que plugins mudam dispara quando o tick termina.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo cujos jogadores dormiram ou que um plugin muda, ou o de quem executou o comando. |
| `clock` | `str` | não | O relógio, como `minecraft:overworld`. |
| `reason` | `str` | não | `command`, `sleep` ou `plugin`. |
| `time` | `i64` | não | Os ticks que o relógio tem agora. |
| `amount` | `i64` | sim | Quantos ticks ele salta, para trás se for menor que 0. |

## chunk_entities

As entidades de um chunk entraram no mundo, ou estão prestes a ser salvas e sair dele com o chunk. Elas podem chegar alguns ticks depois de `chunk_load`, e dispara também para um chunk sem nenhuma.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `x` | `i32` | não | O X do chunk, em chunks. |
| `z` | `i32` | não | O Z do chunk, em chunks. |
| `loaded` | `bool` | não | Se entraram, e não estão saindo. |
| `entities` | [`list:handle:entity`](README.md#handles) | não | As entidades que estão nele. |

## fluid_change

Água ou lava que não recebe mais está prestes a baixar ou secar. Cancelar a mantém na altura em que está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O fluido. |
| `was` | `u32` | não | O ID de estado de bloco em execução dele. |
| `state` | `u32` | sim | O ID de estado de bloco em execução que ele passa a ter. |
| `cause` | `i32` | não | O que o faz, com os números de causa de `world_guards_set`. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## world_load

Um mundo foi aberto enquanto o servidor funciona. O evento dispara quando a chamada que o abriu termina, também para o plugin que fez isso. Se o mundo já tiver sido fechado até lá, nem este evento nem `world_unload` dispara.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `name` | `str` | não | O ID dele. |
| `plugin` | `str` | não | O ID do plugin que o abriu. |

## world_unload

Um mundo foi fechado enquanto o servidor funciona e não existe mais. O evento dispara quando a chamada que o fechou termina, também para o plugin que fez isso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O identificador que ele tinha. |
| `name` | `str` | não | O ID dele. |
| `plugin` | `str` | não | O ID do plugin que o fechou. |

## terrain_wanted

Chunks de mundos que um plugin abriu com `made` esperam por ele. O plugin os pega com `terrain_next` e responde a cada um com `terrain_make`. Dispara entre os ticks, e no meio de um quando o servidor não pode continuar sem o chunk. Um plugin que deixa chunks esperando recebe o pedido de novo um segundo depois.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `plugin` | `str` | não | O ID do plugin por quem esperam. |

## map_ready

Um mapa foi feito, ou lido pela primeira vez desde que o servidor iniciou. Dispara no fim do tick.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `map` | `i32` | não | O número do mapa. |

## map_wanted

Um jogador tem um mapa que um plugin desenha, no inventário ou em uma moldura por perto. Dispara no fim de cada tick para cada um deles, e de cada décimo para um em uma moldura.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `map` | `i32` | não | O número do mapa. |
| `whole` | `bool` | não | Se ele nunca o recebeu. |
| `due` | `bool` | não | Se é a vez dele de receber o que está no mapa, uma vez a cada cinco. |

## loot_generate

O loot de um baú, outro recipiente ou um veículo com baú foi sorteado da loot table dele, porque alguém o abre ou algo olha dentro dele, e está prestes a ser colocado. Cancelar o deixa vazio.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O recipiente, ou o bloco em que um veículo está. |
| `at` | `vec3` | não | O lugar para o qual o loot é feito: o meio do recipiente, ou onde o veículo está. |
| `table` | `str` | não | A loot table, como `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | sim | O que saiu, antes de ser dividido e espalhado pelos espaços. |
| `luck` | `f32` | não | A sorte com que foi sorteado. |
| `entity` | [`handle:entity`](README.md#handles) | não | O veículo, onde é um. Opcional. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## crafter_craft

Um fabricador está prestes a fabricar. Cancelar deixa o que está nele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O fabricador. |
| `recipe` | `str` | não | A receita. |
| `result` | `item` | sim | O que ele faz. |

## block_cook

A comida começa a cozinhar em uma fogueira ou está pronta nela, ou um suporte de poções começa a preparar. Cancelar deixa a comida pronta na fogueira, onde se pergunta por ela de novo no próximo tick, e não faz nada com o que começa. Fornalhas têm `furnace_start` e `furnace_smelt`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A fogueira ou o suporte de poções. |
| `what` | `str` | não | `campfire_start`, `campfire` para a comida pronta, ou `brewing_start`. |
| `item` | `item` | não | A comida, ou o ingrediente do que é preparado. |
| `result` | `item` | sim | O que a comida pronta vira. Opcional. |
| `recipe` | `str` | não | A receita, ou vazio para um suporte de poções. |
| `slot` | `i32` | não | O espaço da fogueira ou do suporte de poções em que está. |
| `ticks` | `i32` | sim | Quantos ticks leva a partir de agora, para o que começa. |
| `total` | `i32` | sim | Quantos ticks a seta de um suporte de poções conta como o total. |
| `source` | `str` | não | O tipo da entidade que colocou comida em uma fogueira, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem a colocou ali, como um composto com o `uuid` em quatro inteiros. Opcional. |

## block_destroy

Um bloco está prestes a quebrar sem ninguém o minerar, como uma tocha que fica sem parede, uma planta que a água alcança, ou um que um comando destrói. Cancelar o deixa como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `was` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `state` | `u32` | não | O ID de estado de bloco em execução que ele deixa: ar, ou a água em que estava. |
| `effect` | `u32` | sim | O ID de estado de bloco em execução do bloco cujas partículas e som são reproduzidos. O ar não tem. |
| `drops` | `bool` | sim | Se ele solta os seus itens. |
| `source` | `str` | não | O tipo da entidade por trás disso, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem está por trás disso, como um composto com o `uuid` em quatro inteiros. Opcional. |

## block_ring

Um bloco musical está prestes a tocar ou um sino a soar, ou um sino que soou mostra os saqueadores por perto. Cancelar deixa os dois primeiros em silêncio.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `what` | `str` | não | `note`, `bell`, ou `resonate` para os saqueadores. |
| `instrument` | `str` | sim | O instrumento de um bloco musical, como o estado de bloco dele o chama, por exemplo `harp`. Opcional. |
| `note` | `i32` | sim | A nota dele, de 0 a 24. Opcional. |
| `side` | [`enum:Face`](types.md#face) | não | O lado em que um sino é atingido. Opcional. |
| `entities` | [`list:handle:entity`](README.md#handles) | sim | Os saqueadores que vão brilhar. Só ficam os que já estavam entre eles. Opcional. |
| `source` | `str` | não | O tipo da entidade que toca um sino, como `minecraft:player`, ou vazio se não houver. |
| `actor` | `nbt` | não | Quem o toca, como um composto com o `uuid` em quatro inteiros. Opcional. |

## lectern_take

Um jogador está tirando o livro de um atril. Cancelar o deixa lá.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O atril. |
| `item` | `item` | não | O livro. |

## book_edit

Um jogador escreveu em um livro ou o assinou, e o servidor está prestes a guardar isso. Cancelar deixa o livro como estava.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `slot` | `i32` | não | O espaço da barra rápida onde o livro está, a partir de 0, ou 40 para a mão secundária. |
| `before` | `item` | não | O livro como está. |
| `after` | `item` | sim | O livro como ficará. |
| `signing` | `bool` | não | Se o assinou, o que o torna um livro escrito. |

## player_game_mode

O modo de jogo de um jogador está prestes a mudar. Cancelar o deixa no modo em que está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | [`enum:GameMode`](types.md#gamemode) | não | O modo de jogo em que está. |
| `to` | [`enum:GameMode`](types.md#gamemode) | não | O modo de jogo em que vai ficar. |
| `cause` | `str` | não | O motivo: `command`, `switcher` para o menu do próprio cliente, `default` para um modo de jogo em que o servidor coloca todos, `hardcore` para uma morte no modo hardcore, ou `plugin`. |
| `message` | `text` | sim | O que é dito a quem deu o comando se for cancelado. Sem ele, nada é dito. Opcional. |

## player_jump

Um jogador pulou, antes do `player_move` do mesmo movimento. Cancelar o manda de volta, olhando para onde olhava.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | `vec3` | não | A posição anterior do jogador. |
| `to` | `vec3` | não | A posição para a qual o jogador vai. |
| `from_yaw` | `f32` | não | O ângulo horizontal antes da mudança. |
| `from_pitch` | `f32` | não | O ângulo vertical antes da mudança. |
| `to_yaw` | `f32` | não | O ângulo horizontal após a mudança. |
| `to_pitch` | `f32` | não | O ângulo vertical após a mudança. |

## elytra_boost

Um jogador que está planando está prestes a usar um foguete para ir mais rápido. Cancelar o deixa como estava, com o foguete ainda na mão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | A pilha de onde vem o foguete. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que a segura. |
| `uuid` | `str` | não | O UUID que o foguete terá como entidade. Ele ainda não está no mundo. |
| `entity_id` | `i32` | não | O número pelo qual os clientes vão conhecê-la. |
| `nbt` | `nbt` | não | O que o foguete vai salvar. |
| `spends` | `bool` | sim | Se o foguete é tirado da pilha. |

## egg_throw

Um ovo que um jogador jogou acertou alguma coisa, choque ou não.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | Quem o jogou. |
| `uuid` | `str` | não | O UUID do ovo como entidade. |
| `entity_id` | `i32` | não | O número pelo qual os clientes o conheciam. |
| `nbt` | `nbt` | não | O que o ovo salva. |
| `hatches` | `bool` | sim | Se alguma coisa choca. |
| `count` | `i32` | sim | Quantos chocam, no máximo 127. |

## sign_open

Um jogador está prestes a editar uma placa, e o cliente dele a abrir o editor. Cancelar o mantém fechado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | A placa. |
| `front` | `bool` | não | Se é a frente que será escrita. |
| `cause` | `str` | não | Por quê: `place` para uma placa que ele acabou de colocar, `use` para uma em que clicou, ou `plugin` para uma que um plugin abriu. |

## deep_sleep

Um jogador dormiu o bastante para ajudar a noite a passar. Cancelar faz com que ele não conte até se levantar e se deitar de novo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## flower_pot

Um jogador está prestes a colocar uma planta em um vaso ou a tirá-la. Cancelar deixa o vaso e o que ele segura como estão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O vaso. |
| `item` | `item` | não | A planta. |
| `places` | `bool` | não | Se ela é colocada, e não tirada. |

## move_failed

O servidor está prestes a recusar o movimento de um jogador e mandá-lo de volta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `from` | `vec3` | não | A posição anterior do jogador. |
| `to` | `vec3` | não | A posição para a qual o jogador vai. |
| `from_yaw` | `f32` | não | O ângulo horizontal antes da mudança. |
| `from_pitch` | `f32` | não | O ângulo vertical antes da mudança. |
| `to_yaw` | `f32` | não | O ângulo horizontal após a mudança. |
| `to_pitch` | `f32` | não | O ângulo vertical após a mudança. |
| `reason` | `str` | não | Por quê: `too_quickly`, `wrongly` quando o servidor chega a um lugar diferente do cliente, ou `into_block`. |
| `allowed` | `bool` | sim | Defina como true para aceitar o movimento mesmo assim. |
| `logged` | `bool` | sim | Se o servidor registra o aviso no log. Ele não tem nenhum para `into_block`. |

## player_velocity

O servidor está prestes a dizer ao cliente de um jogador como ele se move, como depois de um golpe, uma explosão ou um empurrão de um plugin. Cancelar não avisa o cliente, que continua como estava. O servidor mantém o movimento e pergunta de novo a cada tick com o que resta dele, até que não seja cancelado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `velocity` | `vec3` | sim | O movimento dele, em blocos por tick. |
| `before` | `vec3` | não | O que era antes do golpe em questão. Omitido para todo o resto. Opcional. |

## player_riptide

Um jogador solta um tridente com Correnteza e está prestes a ser lançado. O cliente dele já começou por conta própria, então cancelar só impede isso no servidor.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | O tridente. |
| `velocity` | `vec3` | não | O que é somado ao movimento dele, em blocos por tick. |

## advancement_done

Um jogador concluiu um progresso. Em seguida recebe as recompensas, e depois todos são avisados. Progressos que só dão receitas também chegam aqui.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `advancement` | `str` | não | O ID do progresso. |
| `message` | `text` | sim | O que é dito a todos. Omitido se o progresso não for anunciado. Também está aqui quando a regra do jogo `show_advancement_messages` está desativada, e então ninguém é avisado. Opcional. |

## advancement_criterion

Um jogador obteve um dos critérios de um progresso, ou o perdeu. Cancelar desfaz isso antes que o progresso que o critério concluiria seja concluído.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `advancement` | `str` | não | O ID do progresso. |
| `criterion` | `str` | não | O nome do critério. |
| `granted` | `bool` | não | Se o jogador o obteve. Falso quando é retirado. |

## block_harvest

Um jogador está prestes a colher as bagas de um arbusto de bagas doces ou de trepadeiras de caverna, que continuam no lugar. Cancelar deixa as bagas nelas.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O arbusto ou a trepadeira. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que o jogador usa. |
| `items` | `list:item` | sim | O que é colhido. |

## bucket_entity

Um jogador está prestes a colocar um peixe, um axolote, um girino ou um cubo de enxofre em um balde. Cancelar o deixa onde está, e o balde não muda.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | O mob. |
| `item` | `item` | não | O balde que o jogador segura. |
| `result` | `item` | não | O balde com o mob dentro. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura o balde. |

## recipe_discover

Um jogador está prestes a receber no livro de receitas uma receita que não tinha. Cancelar impede que ela entre.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `recipe` | `str` | não | O ID da receita. |
| `notify` | `bool` | sim | Se o cliente mostra isso ao jogador. |

## inventory_slot_change

Mudou o que um espaço do inventário de um jogador contém, seja qual for a causa. O servidor percebe ao atualizar o cliente do jogador, então um espaço que muda duas vezes antes disso chega uma só vez.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `slot` | `i32` | não | O espaço, como as chamadas de inventário os contam. |
| `raw_slot` | `i32` | não | O espaço no menu que o jogador tem aberto, ou no do próprio inventário. |
| `old` | `item` | não | O que continha. Omitido se estava vazio. Opcional. |
| `item` | `item` | não | O que contém agora. Omitido se está vazio. Opcional. |
| `triggers` | `bool` | sim | Se os progressos que olham o inventário ficam sabendo. |

## container_closing

O menu que um jogador tem aberto está prestes a fechar, com tudo ainda nos slots e no cursor. O que um manipulador tira dele não volta para o jogador.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `reason` | `str` | não | Por que fecha, como em `container_close`. |

## player_op_change

O nível de operador de um jogador online é outro, seja qual for a causa. O servidor esqueceu o que lhe responderam sobre as permissões dele, e o que um handler disser com `player_set_permissions` vale para os comandos enviados a ele agora e para ele ser avisado ou não do comando que mudou o nível. Se a chamada de um plugin executou esse comando, o evento chega quando a chamada termina.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `old_level` | `i32` | não | O nível que ele tinha, 0 se nenhum. |
| `new_level` | `i32` | não | O nível que ele tem agora, 0 se nenhum. |

## player_arriving

Um jogador que está entrando está prestes a receber sua primeira lista de comandos. Ele já está online, mas ninguém mais sabe dele ainda, e `player_join` vem depois. O que um manipulador diz com `player_set_permissions` vale para essa lista, que é enviada uma vez. Também é disparado para um jogador mantido em uma reinicialização a quente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## entity_act

Uma criatura, um jogador ou outra entidade está prestes a fazer algo ou acabou de começar. `act` diz o quê, e o guia de eventos lista todos com o que os outros campos significam. Cancelar impede que aconteça.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que está. |
| `act` | `str` | não | O que ela faz, como `fall_in_love` ou `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | não | A outra entidade envolvida, como o jogador que a alimentou. Opcional. |
| `at` | `vec3` | não | Onde, quando há um lugar. Opcional. |
| `word` | `str` | sim | Uma palavra própria do que ela faz, como a nova profissão de um aldeão. Vazia quando não há nenhuma. |
| `amount` | `f64` | sim | Um número próprio do que ela faz, como por quantos ticks. 0 quando não há nenhum. |
| `was` | `f64` | não | Qual era o número antes, quando ele muda, como a raiva de um sentinela. Opcional. |
| `data` | `nbt` | sim | O item, a troca ou o texto de que se trata, como é salvo. Opcional. |

## entity_go

Uma criatura está prestes a se mover. `act` diz como: `find_path`, `jump`, ou `wander`, `swim`, `chase` ou `turn` de um slime. Cancelar impede isso. As criaturas fazem isso o tempo todo, então escute só onde precisar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que está. |
| `act` | `str` | não | O que ela faz. |
| `other` | [`handle:entity`](README.md#handles) | não | Quem ela persegue, para um caminho ou um slime. Opcional. |
| `at` | `vec3` | não | Aonde um caminho leva. Opcional. |
| `amount` | `f64` | sim | A direção para a qual um slime se vira, em graus. 0 para os outros. |

## player_statistic

Uma das estatísticas de um jogador subiu no último tick. Tempos e distâncias, que sobem o tempo todo, não o disparam. Cancelar desfaz isso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `kind` | `str` | não | O tipo de estatística, como `minecraft:mined` ou `minecraft:custom`. |
| `value` | `str` | não | O que é contado, como `minecraft:stone` ou `minecraft:jump`. |
| `was` | `i32` | não | Quantos eram. |
| `now` | `i32` | não | Quantos são. |

## piglin_barter

Um piglin está prestes a jogar o que dá em um escambo. Ao cancelar, ele não dá nada, e o item que recebeu se perde.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O piglin. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |
| `item` | `item` | não | O que ele recebeu. |
| `items` | `list:item` | sim | O que ele dá em troca. |

## merchant_trade

Um jogador está prestes a pegar o que uma troca dá no menu de um mercador. Um clique com Shift dispara uma vez para cada troca. Cancelar deixa a troca e o que ele paga como estão. Ao contrário de `player_trade`, também dispara para um mercador criado por um plugin, e um manipulador pode mudar a troca. Vem primeiro.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `merchant` | [`handle:entity`](README.md#handles) | não | O aldeão ou o mercador ambulante. Ausente para um mercador criado por um plugin. Opcional. |
| `offer` | `nbt` | sim | A troca, como um aldeão a salva. Alterá-la muda o que é pago, não o que é dado. |
| `gives_xp` | `bool` | sim | Se dá experiência, também ao mercador. |
| `counts` | `bool` | sim | Se a troca conta como usada. |

## player_spawn_set

O ponto de renascimento de um jogador está prestes a ser definido, por uma cama, uma âncora de renascimento, `/spawnpoint` ou outro plugin. Cancelar o deixa onde estava.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `why` | `str` | não | O que o define: `bed`, `anchor`, `command` ou `plugin`. |
| `world` | [`handle:world`](README.md#handles) | sim | O mundo em que fica. |
| `to` | `vec3` | sim | O bloco. |
| `yaw` | `f32` | sim | O yaw com que ele renasce. |
| `pitch` | `f32` | sim | O pitch com que ele renasce. |
| `forced` | `bool` | sim | Se ele renasce ali sem uma cama nem uma âncora. |
| `tells` | `bool` | sim | Se ele é avisado. |
| `message` | `text` | sim | O que ele fica sabendo. |

## vehicle_meet

Um barco ou um carrinho de mina bateu em uma entidade ou em um bloco no último tick, ou uma entidade bateu nele. Dispara em cada tick em que se tocam. Cancelar impede que os dois se empurrem no próximo tick e que uma criatura entre em um carrinho de mina. Não deixa um veículo atravessar um bloco.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O barco ou o carrinho de mina. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |
| `other` | [`handle:entity`](README.md#handles) | não | A outra entidade, que pode ser um jogador. Opcional. |
| `pos` | `block_pos` | não | O bloco, quando é um. Opcional. |
| `motion` | `vec3` | não | Como ele se movia ao bater no bloco. Opcional. |
| `boards` | `bool` | não | Se a outra entidade embarcaria. |

## mob_move

Uma criatura ou um suporte de armaduras se moveu ou se virou no último tick. Cancelar o põe de volta onde estava. Dispara a cada tick para cada criatura que se move, então escute só onde precisar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o suporte de armaduras. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. |
| `from` | `vec3` | não | Onde estava. |
| `to` | `vec3` | sim | Onde está agora. |
| `from_yaw` | `f32` | não | O yaw que tinha. |
| `from_pitch` | `f32` | não | O pitch que tinha. |
| `yaw` | `f32` | sim | O yaw que tem agora. |
| `pitch` | `f32` | sim | O pitch que tem agora. |

## vehicle_tick

Um barco ou um carrinho de mina teve seu tick, tenha se movido ou não. Dispara a cada tick para cada um deles, então escute só onde precisar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O barco ou o carrinho de mina. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |

## entity_track

Uma entidade chegou perto o bastante para um jogador vê-la, ou saiu da vista dele. Dispara ao fim do tick, e é então que ela é mostrada. Cancelar o primeiro a esconde dele até que ele tenha ficado fora do alcance dela. O segundo não pode ser cancelado. Ele também dispara para a que foi escondida assim e para a que não está mais no mundo, mas não quando o próprio jogador sai.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade, que pode ser um jogador. |
| `on` | `bool` | não | True quando ele está prestes a vê-la, false quando deixa de vê-la. |
| `gone` | `nbt` | não | O que a entidade era, se ela não está mais no mundo: uma lista com um compound, com `entity`, `world` e `body`, seus dados salvos. Opcional. |

## equipment_change

O que uma criatura, um suporte de armaduras ou um jogador segura ou veste mudou no último tick, ou chegou ao mundo com algo. O desgaste de um item também é uma mudança.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | De quem é, que pode ser um jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |
| `changes` | `nbt` | não | Uma lista do que mudou. Cada um tem `slot`, como `mainhand` ou `chest`, o item `from` e o item `to`. Um item falta onde o espaço estava ou está vazio. |

## player_input

Um jogador pressionou ou soltou uma tecla de movimento. `player_state` ainda dá o que ele pressionava antes.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `input` | `i32` | não | O que ele pressiona agora, um bit para cada: 1 frente, 2 trás, 4 esquerda, 8 direita, 16 pular, 32 agachar, 64 correr. |

## player_use_unknown

Um jogador clicou em uma entidade que o servidor não tem, como uma que um plugin só enviou em pacotes. Objetos virtuais disparam `virtual_interact` em vez disso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `entity_id` | `i32` | não | O número pelo qual o cliente dele a conhece. |
| `attack` | `bool` | não | Se ele a golpeou em vez de usá-la. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que ele usou. Ausente para um golpe. Opcional. |
| `at` | `vec3` | não | Onde ele clicou, em relação à entidade. Ausente para um golpe. Opcional. |

## mob_totem

Uma criatura está prestes a morrer, a menos que um totem da imortalidade a salve. É disparado quer ela segure um ou não, mas não para aquilo de que um totem nunca salva, como o vazio e o `/kill`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura o totem. Falta se nenhuma o segura. Opcional. |
| `saves` | `bool` | sim | Se ela sobrevive, o que gasta o totem. Um manipulador também pode salvá-la sem um. |

## object_damage

Uma entidade que não está viva, como um item no chão, um orbe de experiência, um cristal do End, um projétil de shulker ou um suporte de armadura, está prestes a sofrer dano. Barcos e carrinhos de mina disparam `vehicle_damage`, o que fica pendurado dispara `hanging_break`, e mobs e jogadores disparam `entity_damage`. Um suporte de armadura também o dispara com dano que não faz nada a ele, mas não com `/kill` nem com o vazio. Cancelar a deixa sem dano.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O que sofre o dano. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano. |
| `attacker` | [`handle:entity`](README.md#handles) | não | Quem causou o dano. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `attacker`, como a flecha. Opcional. |
| `amount` | `f32` | sim | O dano. Um cristal do End ou um projétil de shulker some seja qual for. Para um suporte de armadura só importa se é 0, que não faz nada a ele. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## slime_pieces

Os menores em que um slime, um cubo de magma ou um cubo de enxofre se divide estão prontos e prestes a chegar ao mundo, depois de `slime_split`. O que um handler mudar neles vem junto. Cancelar faz com que não reste nenhum.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `body` | `nbt` | não | O que se dividiu, como em `entity_body`, sem tudo o que vestia ou fazia. Ele já se foi. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dele. |
| `pieces` | [`list:handle:entity`](README.md#handles) | não | Os menores. |

## item_spill

Um item está prestes a cair de um jogador que morreu, sem que ele o largue: o que estava no cursor ou em uma grade de fabricação quando ele é tirado do mundo, ou uma pilha que um handler adicionou aos `drops` de `player_death`. Cancelar o devolve ao jogador.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | sim | A pilha. |
| `uuid` | `str` | não | O UUID que a entidade do item terá. Ela ainda não está no mundo. Opcional. |
| `entity_id` | `i32` | não | O número pelo qual os clientes vão conhecê-la. Opcional. |
| `nbt` | `nbt` | sim | O que essa entidade salvará, como em `item_drop`. Opcional. |
| `spawns` | `bool` | sim | Defina como falso para a pilha sumir. Cancelar vem antes disso. Opcional. |

## armor_stand_death

Um suporte de armadura está prestes a quebrar ou a ser morto. Ele ainda está com o que veste. Cancelar o deixa como estava.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | O suporte de armadura. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | O tipo de dano. |
| `attacker` | [`handle:entity`](README.md#handles) | não | Quem causou o dano. Opcional. |
| `direct` | [`handle:entity`](README.md#handles) | não | O que acertou, quando não é `attacker`, como a flecha. Opcional. |
| `drops` | `list:item` | sim | O que cai: o próprio suporte quando um jogador ou uma flecha o quebra, depois o que ele veste. Vazio quando ele é morto ou quando um jogador no modo Criativo o quebra. O que a tabela de saque dele tiver cai à parte. |
| `xp` | `i32` | sim | A experiência que ele deixa, 0 a menos que um handler a defina. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## block_fall

Um bloco está prestes a cair: areia, cascalho, uma bigorna, um andaime, uma estalactite e similares. O bloco em queda que resulta dele ainda não existe, e `entity_coming` avisa dele. Cancelar deixa o bloco como está, até que algo ao lado dele mude. `entity_change_block` avisa quando ele se assenta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | O ID de estado de bloco em execução que cai. |
| `left` | `u32` | não | O ID de estado de bloco em execução que ele deixa, ar ou água. |

## player_respawned

Um jogador renasceu e está no lugar para onde foi. Em um mundo hardcore, ele passa ao modo espectador logo depois.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |

## player_join_place

Onde um jogador que está entrando aparece no jogo, antes de os chunks de lá serem carregados. Ele ainda não está online, mas o identificador já dá o nome e o UUID dele. Não é disparado para um jogador mantido em uma reinicialização a quente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão dele. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | sim | O mundo em que ele entra. |
| `at` | `vec3` | sim | Em que lugar dele. Um fora dos limites do mundo não muda nada. |
| `yaw` | `f32` | sim | Para que lado ele vai olhar. |
| `pitch` | `f32` | sim | Quanto para cima ou para baixo. |
| `first` | `bool` | não | Se ele não tem dados salvos aqui, sendo então um lugar no ponto de nascimento do mundo. |

## login_profile

Já se sabe quem é um cliente, pelo servidor de sessões, pelo provedor de autenticação, por um proxy ou, no modo offline, pelo próprio nome, e nada mais foi verificado. Cancelar o recusa com o motivo. O perfil pode ser alterado, e então os banimentos, a lista de permissões, a lotação, a lista de operadores, o arquivo do jogador e `player_login` seguem o novo. Um cliente também é recusado se um manipulador falhar ou deixar um nome ou UUID que nenhum jogador pode ter. Um manipulador que precisa esperar algo, como um banco de dados, ativa `hold`: este login espera, e nada mais, até o plugin chamar `connection_go_on`. Então o mesmo manipulador recebe o evento de novo, com o que deixou da primeira vez, e os seguintes vêm depois. Ele pode segurá-lo outra vez. Um login dura no máximo 30 segundos, e depois disso o cliente é recusado, assim como se o plugin que o segura for desativado ou recarregado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. O identificador dá o nome e o UUID com que ele chegou. |
| `address` | `str` | não | O endereço do cliente, ou o encaminhado atrás de um proxy. |
| `transferred` | `bool` | não | Se veio por uma transferência. |
| `name` | `str` | sim | O nome, de 1 a 16 caracteres ASCII imprimíveis sem espaços. Só um plugin com `auth` pode alterá-lo. |
| `uuid` | `str` | sim | O UUID como texto. Só um plugin com `auth` pode alterá-lo. |
| `properties` | `list:nbt` | sim | O que o servidor de sessões diz dele, uma lista de compostos com `name`, `value` e, se assinada, `signature`. A skin está na chamada `textures`. |
| `reason` | `text` | sim | Por que é recusado, se cancelado. |
| `hold` | `bool` | sim | Se este plugin segura o login. Cada chamada começa com false. |
| `left` | `bool` | não | Se o cliente saiu enquanto um plugin segurava o login. Os handlers ainda recebem o evento até o fim, por até um minuto depois do início do login, e o que eles deixam não tem efeito. |

## sign_written

Um cliente enviou o que seu jogador escreveu no editor de uma placa. É disparado antes de qualquer verificação, então pode não haver placa ali, como quando ela só foi mostrada ao cliente. Se for cancelado, nada mais é feito com o texto e `sign_change` não é disparado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que ele está. |
| `pos` | `block_pos` | não | Onde a placa está, segundo o cliente dele. |
| `front` | `bool` | não | Se é a frente da placa. |
| `lines` | `nbt` | não | `lines`, as quatro linhas de cima para baixo, cada uma um componente de texto em NBT. |

## player_entering

A configuração de um jogador terminou e ele está prestes a entrar. O evento começa cancelado, com o motivo do servidor, se o servidor o recusar agora: por um banimento feito ou uma vaga ocupada desde o login. Cancelar o recusa com o motivo; desfazer o cancelamento o deixa passar pela verificação que o recusou, e as outras verificações do servidor continuam valendo. Ele também é recusado se um handler não chegou a rodar. Não é disparado para um jogador mantido por um reinício a quente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `address` | `str` | não | O endereço do cliente, ou o encaminhado pelo proxy. |
| `transferred` | `bool` | não | Se a conexão veio de uma transferência. |
| `reason` | `text` | sim | Por que ele é recusado, se for cancelado. |
| `waived` | `text` | não | Por que o servidor o teria recusado se um plugin não o tivesse deixado passar por essa verificação em `player_login`. Opcional. |

## block_command

Um bloco de comando, ou um carrinho com um, está prestes a executar o comando dele. Cancelar impede que ele rode, com 0 sucessos. Alterar `command` exige `console`, e sem ele retorna `missing_capability`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que ele está. |
| `pos` | `block_pos` | não | O bloco de comando. Opcional. |
| `minecart` | [`handle:entity`](README.md#handles) | não | O carrinho com bloco de comando. Opcional. |
| `name` | `str` | não | O nome pelo qual ele atende: o que recebeu, ou `@`. |
| `command` | `str` | sim | O comando como está escrito, com ou sem uma `/` na frente. |

## player_lunge

Um jogador está prestes a dar uma investida com a lança, depois do que a estocada em si fez. Cancelar o deixa onde está, sem o desgaste, a exaustão e o som da investida.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `power` | `i32` | sim | A força dela: o nível do encantamento da lança. O empurrão e a exaustão crescem com ele. Qualquer número serve: 0 não o empurra, e um menor o empurra para trás. |

## player_effect_end

Um jogador não tem mais um efeito. Com a morte, chega quando ele é tirado do mundo, antes de cair o que está no cursor e na grade de fabricação, e nos outros casos na próxima barreira de plugins. Um bônus do que ele veste não conta.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito. |
| `duration` | `i32` | não | Os ticks que restavam, -1 se era infinito. |
| `amplifier` | `i32` | não | O amplificador, 0 para o primeiro nível. |
| `flags` | `i32` | não | 1 para ambiente, 2 para partículas e 4 para o ícone, somados. |
| `cause` | `str` | não | Por que acabou: `expired`, `death`, `totem`, `consume`, `command`, `plugin` ou `other`. |
| `all` | `bool` | não | Se todos os efeitos acabaram de uma vez, como com leite. |

## player_effect_give

O servidor está prestes a dar um efeito a um jogador: de um comando, um sinalizador, um canalizador, um totem ou uma criatura. Se for cancelado, os efeitos ficam como estão. Poções, comida, nuvens e flechas com poção têm `effect_apply` no lugar, e o que um plugin dá só tem este com `told` no seu `entity_act`.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito. |
| `duration` | `i32` | não | Os ticks dele, -1 se for infinito. |
| `amplifier` | `i32` | não | O amplificador, 0 para o primeiro nível. |
| `flags` | `i32` | não | 1 para ambiente, 2 para partículas e 4 para o ícone, somados. |
| `cause` | `str` | não | O que o dá: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (uma espectral), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` ou `other`. |
| `replaces` | `bool` | não | Se muda o que ele tem. Falso quando o efeito que ele tem deste tipo é mais forte ou dura mais. |
| `source` | [`handle:entity`](README.md#handles) | não | A entidade de onde vem, se houver uma. Opcional. |
| `current_duration` | `i32` | não | Os ticks que restam do efeito que ele tem deste tipo. Opcional. |
| `current_amplifier` | `i32` | não | O amplificador do efeito que ele tem deste tipo. Opcional. |
| `current_flags` | `i32` | não | As opções do efeito que ele tem deste tipo. Opcional. |

## player_effect_expire

Um efeito de um jogador se esgotou e está prestes a sair. Se for cancelado, ele fica sem ticks e não faz nada, e o evento volta no próximo tick até que possa sair. Um efeito que esconde outro mais longo do mesmo tipo dá lugar a ele sem este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito. |
| `duration` | `i32` | não | Os ticks que restam: 0, ou mais quando termina antes, como a absorção depois de gasta. |
| `amplifier` | `i32` | não | O amplificador, 0 para o primeiro nível. |
| `flags` | `i32` | não | 1 para ambiente, 2 para partículas e 4 para o ícone, somados. |

## block_shear

Um jogador está prestes a usar uma tesoura em um bloco: para esculpir uma abóbora, tirar favos de uma colmeia ou impedir uma planta de crescer.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `item` | `item` | não | A tesoura. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que a segura. |
| `items` | `list:item` | sim | O que cai. |

## structure_locate

O servidor está prestes a procurar a estrutura mais próxima, para um comando, um golfinho ou um olho de ender. Cancelar não encontra nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `from` | `block_pos` | não | De onde procura. |
| `structures` | `list:str` | sim | As estruturas que procura, como lista de IDs. |
| `radius` | `i32` | sim | Até onde procura, em células do posicionamento das estruturas, cada uma com a largura do seu `spacing`. Um comando segue além se não for mudado. |
| `found` | `nbt` | sim | Uma resposta aceita sem procurar: `structure`, e `pos` como três inteiros. Opcional. |

## difficulty_change

A dificuldade mudou. Dispara para cada mundo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `difficulty` | `i32` | não | A dificuldade: 0 pacífico, 1 fácil, 2 normal, 3 difícil. |
| `reason` | `str` | não | `command`, `player` pelo próprio menu de um operador, ou `plugin`. |
| `actor` | `nbt` | não | Quem a mudou, como um composto com o `uuid` em quatro inteiros. Opcional. |

## beacon_change

Um jogador está prestes a pagar um sinalizador pelos efeitos que ele dá. Cancelar deixa o sinalizador e o pagamento como estão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O sinalizador. |
| `primary` | `str` | sim | O primeiro efeito, como `minecraft:speed`, ou vazio para nenhum. |
| `secondary` | `str` | sim | O segundo efeito, ou vazio para nenhum. |
| `consume` | `bool` | sim | Se o pagamento é gasto. |

## raid_change

Uma invasão está prestes a começar ou a piorar, enviou uma onda ou terminou. Cancelar só tem efeito no primeiro caso e deixa o jogador sem o presságio de invasão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `what` | `str` | não | `trigger` pelo presságio de invasão de um jogador, `wave`, `finish` para uma ganha ou perdida, ou `stop` para uma que acabou e some. |
| `raid` | `nbt` | não | A invasão, como `raids` de `world_look` a mostra. |
| `reason` | `str` | não | Por que acaba: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` ou `rule` pela regra do jogo. Vazio nos outros casos. |
| `actor` | `nbt` | não | O jogador com o presságio, como um composto com o `uuid` em quatro inteiros. Opcional. |
| `raiders` | [`list:handle:entity`](README.md#handles) | não | Os invasores da onda. Opcional. |
| `leader` | [`handle:entity`](README.md#handles) | não | Qual deles leva o estandarte. Opcional. |
| `winners` | `nbt` | não | Os jogadores que a venceram, como lista de UUIDs, cada um em quatro inteiros. Vazia se foi perdida. Opcional. |

## border_change

Um comando ou um plugin está prestes a mudar a borda de um mundo, ou a borda terminou de crescer ou encolher. Cancelar os dois primeiros a deixa como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `what` | `str` | não | `size`, `center`, ou `finish` quando termina. |
| `was` | `f64` | não | A largura que tem agora, ou que tinha antes de se mover. |
| `size` | `f64` | sim | A largura que terá. Fica entre 1 e 59999968. |
| `ticks` | `i64` | sim | Em quantos ticks, ou 0 se for de uma vez. |
| `from` | `vec3` | não | O centro agora, com `y` em 0. |
| `to` | `vec3` | sim | O centro que terá. |

## beacon_effect

Um sinalizador está prestes a dar um efeito a um jogador, como faz a cada quatro segundos.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O sinalizador. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `effect` | `nbt` | sim | O efeito, como os dados salvos de uma entidade o têm: `id`, `amplifier`, `duration`, `ambient`, `show_particles` e `show_icon`. |
| `primary` | `bool` | não | Se é o primeiro efeito do sinalizador, e não o segundo. |

## anvil_damage

Uma bigorna está prestes a ser desgastada pelo que um jogador fez nela. Cancelar a deixa como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A bigorna. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `was` | `u32` | não | O ID de estado de bloco em tempo de execução que tem agora. |
| `state` | `u32` | sim | O ID de estado de bloco em tempo de execução que terá. Ar se ela quebrar. |

## target_hit

Algo atirado ou disparado acertou um bloco alvo, que está prestes a dar seu sinal. Cancelar o deixa sem sinal.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O alvo. |
| `entity` | [`handle:entity`](README.md#handles) | não | O que o acertou. |
| `side` | [`enum:Face`](types.md#face) | não | O lado em que acertou. |
| `signal` | `i32` | sim | A força do sinal, de 0 a 15. |

## vault_change

Um cofre está prestes a mudar de estado ou a mostrar outro item. Cancelar o deixa como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O cofre. |
| `what` | `str` | não | `state` ou `display`. |
| `was` | `str` | não | O estado agora, como `inactive`. |
| `state` | `str` | não | O estado que terá. |
| `item` | `item` | sim | O item que está prestes a mostrar. Opcional. |
| `actor` | `nbt` | não | O jogador que usou sua chave, como um composto com o `uuid` em quatro inteiros. Opcional. |

## block_loot

O saque que um cofre ou um gerador de desafio dá foi sorteado e está prestes a sair. Cancelar não deixa nada dele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `table` | `str` | não | A tabela de saque, como `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | sim | O que saiu dela. |
| `actor` | `nbt` | não | O jogador que abriu um cofre, como um composto com o `uuid` em quatro inteiros. Opcional. |

## block_hears

Um evento do jogo chega a um sensor de sculk, um guinchador, um warden ou um allay que não está ocupado com outro. Dispara antes de procurar uma parede entre eles.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O sensor ou o guinchador, ou o bloco em que estão os olhos de um warden ou de um allay. |
| `event` | `str` | não | O evento do jogo, como `minecraft:step`. |
| `hears` | `bool` | sim | Se o ouve. |
| `actor` | `nbt` | não | Quem o causou, como um composto com o `uuid` em quatro inteiros. Opcional. |

## lock_check

Um jogador está prestes a abrir um bloco que pode ter tranca, como um baú, uma fornalha ou um sinalizador. Dispara antes de olhar a tranca e o item que ele segura, uma vez para cada metade de um baú grande.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O recipiente. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | sim | O que é testado como chave, se houver tranca. Opcional. |
| `result` | `i32` | sim | Se abre: 0 conforme a tranca e a chave, 1 em qualquer caso, 2 de jeito nenhum. |
| `message` | `text` | sim | O texto que recebem se ficar fechado, ou nenhum. Opcional. |
| `sound` | `str` | sim | O som que ouvem nesse caso, ou vazio para nenhum. |

## egg_form

O ovo de dragão está prestes a aparecer, quando o primeiro dragão morre.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O lugar. |
| `was` | `u32` | não | O ID de estado de bloco em tempo de execução que tem agora. |
| `state` | `u32` | sim | O ID de estado de bloco em tempo de execução que terá. |

## block_break_block

A água que entra ou um pistão quebra um bloco, e o que ele solta está prestes a sair.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco que quebra. |
| `state` | `u32` | não | O ID de estado de bloco em tempo de execução dele. |
| `from` | `block_pos` | não | A água ou o pistão que o quebra. |
| `items` | `list:item` | sim | O que ele solta. |

## block_act

Um bloco faz sozinho algo que nenhum outro evento avisa. Só `bloom` pode ser cancelado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco, ou em `bloom` o lugar de onde a carga parte. |
| `what` | `str` | não | `beacon_on` e `beacon_off` quando um sinalizador começa e para de funcionar, `dispense_fail` para um ejetor ou liberador vazio, ou `bloom` para um catalisador de sculk que absorve uma carga. |
| `effect` | `bool` | sim | Se o clique de `dispense_fail` é ouvido. Opcional. |
| `from` | `block_pos` | não | O catalisador de `bloom`. Opcional. |
| `charge` | `i32` | sim | A carga de `bloom`, no máximo 1000. Opcional. |

## block_can_build

Um jogador tenta colocar um bloco, e o servidor já sabe se ele cabe. Dispara antes de `block_place`, e também quando o bloco não cabe.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | Onde ele vai. |
| `state` | `u32` | não | O ID do estado de bloco em execução. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que segura o bloco. |
| `allowed` | `bool` | sim | Se ele pode ir ali. |

## block_crack

As rachaduras de um bloco que alguém minera, ou de uma porta que um zumbi quebra, mudam.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `stage` | `i32` | não | Até onde foi, de 0 a 10, ou -1 quando as rachaduras somem. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que o minera. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura que o quebra. Opcional. |

## spawn_change

O ponto de surgimento de um mundo mudou de lugar, ou um plugin o colocou onde já estava.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que ele está agora. |
| `was_world` | [`handle:world`](README.md#handles) | não | O mundo em que ele estava. |
| `was` | `block_pos` | não | Onde ele estava. |
| `was_yaw` | `f32` | não | Para que lado ele virava. |
| `was_pitch` | `f32` | não | Quanto ele virava para cima ou para baixo. |

## brew_mix

Pergunta sobre uma pilha em um suporte de poções, para uma mistura que `brew_mix_add` recebeu com `calcite:asks`. Uma resposta vale por um segundo para esse tipo de pilha nesse suporte.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O suporte de poções. |
| `mix` | `str` | não | O ID da mistura. Não responda pelas de outros plugins. |
| `ingredient` | `bool` | não | Se está no espaço do ingrediente, e não em um das garrafas. |
| `item` | `item` | não | A pilha. Falta para um lugar sem garrafa, que um preparo que termina também enche se a mistura aceitar. Opcional. |
| `takes` | `bool` | sim | Se a mistura a aceita. Começa como falso. |

## custom_click

Um cliente em jogo clicou em um texto ou em um botão de um diálogo cujo clique é do tipo `custom`. O próprio cliente envia o ID e os dados, então nenhum deles prova o que foi mostrado ao jogador. Cliques em diálogos virtuais não são avisados, nem os que um cliente envia enquanto é configurado, antes de o jogador entrar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `id` | `str` | não | O ID do clique. |
| `payload` | `nbt` | não | O que o clique leva, uma tag de qualquer tipo. Os campos de um diálogo chegam como um composto. Opcional. |

## whitelist_toggled

A lista de permissões está prestes a ser ativada ou desativada, com `/whitelist`, pelo servidor de gerenciamento ou por um plugin.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `on` | `bool` | não | Se depois está ativada. |

## whitelist_change

Um jogador está prestes a entrar na lista de permissões ou sair dela, com `/whitelist`, pelo servidor de gerenciamento ou por um plugin. Cancelar deixa a lista como está. Não dispara quando o arquivo é lido de novo nem quando a lista inteira é esvaziada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `name` | `str` | não | O nome dele, vazio se não for conhecido. |
| `uuid` | `str` | não | O UUID dele, em minúsculas e com hífens. |
| `add` | `bool` | não | True se ele entra nela, false se sai. |

## query

Um programa pediu o estado do servidor pela consulta GameSpy4, que se ativa com `enable-query`. Mudar os campos muda a resposta. Um tick dispara no máximo 16, e um pedido além disso recebe a resposta do próprio servidor. O estado completo é guardado por 5 segundos, como o Minecraft faz, e enviado de novo sem perguntar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `address` | `str` | não | O endereço de onde veio. |
| `full` | `bool` | não | Se pediu o estado completo. O básico não inclui `game_version`, `server_version`, `players` nem `plugins`. |
| `motd` | `str` | sim | A mensagem do dia. |
| `game_version` | `str` | sim | A versão do Minecraft. |
| `map` | `str` | sim | O nome do mundo. |
| `online` | `i32` | sim | O número de jogadores. |
| `max_players` | `i32` | sim | Quantos jogadores cabem. |
| `port` | `i32` | sim | A porta do servidor. |
| `host` | `str` | sim | O endereço do servidor. |
| `server_version` | `str` | sim | O programa do servidor e a versão dele. Vazio se `query-plugins` está desativado ou não há plugins. |
| `players` | `list:str` | sim | Os nomes dos jogadores. |
| `plugins` | `list:str` | sim | Os plugins, cada um com o nome, um espaço e a versão. |

## connection_configured

Um cliente terminou a configuração, menos o lugar do jogador no mundo, que é preparado em seguida. Um plugin que ativa `hold` segura o cliente aqui até chamar `connection_go_on`. Se vários plugins o seguram, ele segue quando todos soltarem. Um plugin que é desativado ou recarregado solta todas as conexões que segurava. O servidor continua enviando keep-alives e desconecta um cliente que não responde. Um cliente segurado não está online nem conta para `max-players`, que é verificado no login e de novo quando o jogador entra. Se um cliente fica seguro por 5 minutos, o log avisa uma vez.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão, em configuração. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que está entrando. Ele ainda não está online. |
| `hold` | `bool` | sim | Se este plugin segura a conexão. Cada plugin recebe false no começo. |

## configuration_click

Um cliente em configuração clicou em um botão de um diálogo cujo clique é do tipo `custom`. No jogo é `custom_click`. O próprio cliente envia o ID e os dados, então nenhum deles prova o que foi mostrado ao jogador.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão, em configuração. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que está entrando. Ele ainda não está online. |
| `id` | `str` | não | O ID do clique. |
| `payload` | `nbt` | não | O que o clique leva, uma tag de qualquer tipo. Os campos de um diálogo chegam como um composto. Opcional. |

## cookie_answer

Um cliente respondeu sobre um cookie que este plugin pediu com `connection_act`. Nenhum outro plugin fica sabendo.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão, em configuração ou no jogo. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador da conexão. Em configuração ele ainda não está online. |
| `key` | `str` | não | A chave do cookie. |
| `value` | `nbt` | não | O que o cookie contém, uma matriz de bytes. Falta se o cliente não o tem. Opcional. |

## code_of_conduct

Um cliente em configuração está prestes a receber o código de conduta, que o jogador precisa aceitar para entrar. Também dispara se o servidor não tem nenhum, para que um handler possa dar um.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | A conexão, em configuração. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que está entrando. Ele ainda não está online. |
| `text` | `str` | sim | O texto, no idioma do cliente se o servidor o tiver. Falta se o servidor não tem nenhum. Um vazio não pede nada, e um com mais de 32767 caracteres não muda nada. Opcional. |

## player_loaded

O cliente de um jogador diz que carregou o mundo ao redor dele, ou não disse isso nos 60 ticks depois de entrar ou renascer. Até lá, o servidor ignora como o jogador se move e o que faz. Também vem quando o cliente carregou outro mundo para onde o jogador foi, e por isso o servidor não espera.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `timeout` | `bool` | não | Se os 60 ticks passaram sem o cliente dizer isso. |

## bundle_select

Um jogador passou para outro item de uma trouxa no menu que tem aberto ou no inventário. Esse sai primeiro.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `slot` | `i32` | não | O espaço da trouxa no menu. |
| `item` | `item` | não | A trouxa. |
| `from` | `i32` | não | O lugar do item escolhido antes, a partir de 0, ou -1 se não havia nenhum. |
| `to` | `i32` | não | O lugar do escolhido agora, da mesma forma. |

## trade_result

O que um mercador dá pelos pagamentos no menu foi calculado de novo, porque um pagamento ou a oferta escolhida mudou.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador que negocia. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `index` | `i32` | não | O lugar da oferta que os pagamentos compram, a partir de 0, ou -1 se não compram nenhuma. |
| `result` | `item` | não | O que ela dá. Fica de fora quando os pagamentos não compram nada. Opcional. |

## hopper_transfer

Um funil ou um carrinho com funil está prestes a procurar em um recipiente um item para mover. Vem antes de `item_move`, uma vez para todos os espaços do recipiente.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O funil, ou o bloco em que o carrinho está. |
| `from` | `nbt` | não | O recipiente em que procura, como em `item_move`. |
| `to` | `nbt` | não | O recipiente para onde o item iria, da mesma forma. |
| `pushes` | `bool` | não | Se quem move é o primeiro recipiente, e não o segundo. |
| `blocked` | `list:i32` | sim | Os espaços do primeiro recipiente de onde nada pode sair. No começo está vazio. |

## hopper_search

Um funil ou um carrinho com funil procura um recipiente de onde tirar ou onde pôr. Vem a cada tentativa, então faça pouco aqui.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O funil, ou o bloco em que o carrinho está. |
| `pushes` | `bool` | não | Se procura um onde pôr, e não um de onde tirar. |
| `search` | `block_pos` | não | Onde procura. |
| `found` | `nbt` | sim | O recipiente que está lá, como em `item_move`, ou um composto vazio se não há nenhum. Um bloco deste mundo posto aqui é usado no lugar. |

## item_cooldown

Itens de um jogador estão prestes a entrar em recarga. Cancelar os deixa prontos para uso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `group` | `str` | não | O grupo de itens que recarrega: o ID que os itens indicam, ou o do próprio item. |
| `item` | `str` | não | O item que foi usado. Fica de fora quando só um grupo foi indicado. Opcional. |
| `ticks` | `i32` | sim | Por quantos ticks. |

## loom_select

Um jogador está escolhendo um padrão em um tear. Cancelar deixa o que estava escolhido.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `pattern` | `str` | sim | O ID do padrão. Outro posto aqui é tecido no lugar. |

## stonecutter_select

Um jogador está escolhendo uma receita em um cortador de pedras. Cancelar deixa a que estava escolhida.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `recipe` | `str` | sim | O ID da receita. Outra para a mesma entrada posta aqui é escolhida no lugar. |

## lectern_page

Um jogador está virando a página de um livro em um atril. Cancelar deixa a página.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O atril. |
| `item` | `item` | não | O livro. |
| `from` | `i32` | não | A página em que está aberto, a partir de 0. |
| `to` | `i32` | sim | A página em que ficará aberto. |
| `jump` | `bool` | não | Se o jogador escolheu a página, e não passou para a seguinte ou a anterior. |

## lectern_insert

Um jogador está pondo um livro em um atril. Cancelar o deixa na mão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O atril. |
| `item` | `item` | sim | O livro. Outro posto aqui vai para o atril no lugar. |

## map_fill

Um jogador usou um mapa vazio, e um mapa novo foi feito para ele.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | O mapa vazio, como estava. |
| `map` | `item` | sim | O mapa novo. Outro item posto aqui é dado ao jogador no lugar. |

## item_pick

Um jogador está pegando um bloco ou uma entidade com o botão do meio do mouse, para ter o item. Cancelar deixa o inventário como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. Opcional. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. Opcional. |
| `item` | `item` | não | O item como que é pego. |
| `data` | `bool` | não | Se o jogador pediu também o que o bloco guarda. |
| `to` | `i32` | sim | O espaço da barra rápida para onde vai, de 0 a 8. |
| `from` | `i32` | sim | O espaço do inventário de onde vem, ou -1 se o jogador não o tem. |

## equipment_swap

Um jogador está vestindo o que tem na mão ao usá-lo. Cancelar o deixa na mão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `item` | `item` | não | O que tem na mão. |
| `slot` | `str` | não | Para onde vai: `head`, `chest`, `legs`, `feet`, `body`, `saddle` ou `offhand`. |
| `worn` | `item` | não | O que veste ali. Opcional. |

## recipe_place

Um jogador clicou em uma receita do livro de receitas, o que põe os ingredientes na grade. Cancelar deixa a grade como está.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `info` | `nbt` | não | O que `menu_info` diz do menu. |
| `recipe` | `str` | sim | O ID da receita. Outra posta aqui é usada no lugar. |
| `all` | `bool` | sim | Se entram todos os que cabem, e não mais um de cada. |

## recipe_book_settings

Um jogador abriu ou fechou um livro de receitas, ou mudou se ele mostra só o que pode fabricar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `book` | `str` | não | Qual: `crafting`, `furnace`, `blast_furnace` ou `smoker`. |
| `open` | `bool` | não | Se está aberto. |
| `filtering` | `bool` | não | Se mostra só o que pode fabricar. |

## compost

Um item está prestes a entrar em uma composteira, de um jogador ou um funil. Cancelar deixa o item e a composteira como estão. O de um funil não pode ser cancelado, porque o item já saiu dele. O que um fazendeiro coloca não é avisado.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | A composteira. |
| `item` | `item` | não | O item. |
| `player` | [`handle:player`](README.md#handles) | não | O jogador de quem vem. Opcional. |
| `levels` | `i32` | sim | Quantas camadas acrescenta. Com 0 o item some e a composteira fica como está. |

## dispenser_shear

Um ejetor está prestes a tosquiar uma criatura à sua frente. Cancelar deixa a criatura e a tesoura como estão.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O ejetor. |
| `item` | `item` | não | A tesoura. |
| `items` | `list:item` | sim | O que sai dela. |

## entity_coming

Uma entidade está prestes a entrar no seu mundo. Cancelar impede isso, e removê-la também. Um handler pode lê-la e mudá-la pelo identificador como qualquer outra entidade, e ninguém a vê até que todos tenham rodado. Não dispara para o que é salvo ou gerado com um chunk ou um jogador, para o que vem de outra dimensão nem para o que um plugin faz surgir no meio da própria chamada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | não | O motivo pelo qual a entidade aparece. |
| `why` | `str` | não | Por que ela surge, com mais detalhes que `reason`: uma palavra como `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` para a de um plugin, ou `default` quando não é nenhuma delas. Podem surgir outras. Opcional. |
| `kind` | `str` | não | O tipo dela, como `minecraft:zombie`. Opcional. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo dela. Opcional. |
| `at` | `vec3` | não | Onde ela surge. Opcional. |
| `placer` | [`handle:player`](README.md#handles) | não | O jogador que a coloca, para o que é colocado a partir de um item: uma pintura, uma moldura, o nó de um laço, um barco, um carrinho de mina, um suporte de armaduras, um cristal do End ou uma almofada. Opcional. |
| `on` | `block_pos` | não | O bloco em que `placer` a coloca. Opcional. |
| `face` | [`enum:Face`](types.md#face) | não | A face desse bloco. Opcional. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão que `placer` usa. Opcional. |
| `stack` | `item` | não | O item que `placer` segura. Opcional. |
| `made_of` | [`handle:entity`](README.md#handles) | não | A entidade que se transforma nesta. `why` diz como: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` ou `sheared`. Ela ainda está lá, e fica se isto for cancelado. Opcional. |
| `old_goes` | `bool` | sim | Se `made_of` some mesmo que isto seja cancelado, de modo que não resta nenhuma das duas. No início é falso, e só existe junto com `made_of`. Opcional. |
| `dropper` | [`handle:entity`](README.md#handles) | não | A entidade que o solta, para um item. Opcional. |
| `bolt` | [`handle:entity`](README.md#handles) | não | O raio que faz `made_of` se transformar nesta. Opcional. |
| `spawner` | `block_pos` | não | O gerador ou o gerador de desafio de onde ela vem, quando é um bloco. Opcional. |
| `thrower` | [`handle:player`](README.md#handles) | não | O jogador que o arremessa, para o que é arremessado a partir de um item: uma bola de neve, um ovo, uma pérola do End, uma poção, um frasco de experiência, uma carga de vento, um tridente ou um foguete de fogos de artifício. Nesse caso, `hand` e `stack` são os dele. Opcional. |
| `spends` | `bool` | sim | Se arremessá-lo gasta um de `stack`. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## entity_left

Uma entidade saiu do mundo dela: morta, descartada, sumida, descarregada ou a caminho de outro mundo. Disparado quando o tick termina.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade. Ela não está mais lá, então só `body` diz o que era. |
| `reason` | `str` | não | O motivo de remoção do vanilla: `killed`, `discarded`, `unloaded_to_chunk` ou `changed_dimension`. |
| `why` | `str` | não | Por que ela se foi, com mais detalhes que `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` ou `discard`. Opcional. |
| `body` | `nbt` | não | O que ela era: os dados salvos com `id` e `UUID`. Opcional. |
| `world` | [`handle:world`](README.md#handles) | não | O mundo em que ela estava. Opcional. |
| `at` | `vec3` | não | Onde ela estava. Opcional. |

## mob_target

Uma criatura está prestes a escolher um alvo ou desiste do que tem. Cancelar a deixa como estava, e um manipulador pode dar outro a ela. Não há aviso sobre criaturas que se guiam por memórias, como piglins e aldeões. Também vem antes de uma criatura seguir a comida na mão de um jogador, cada vez que ela procura, a cada dois ticks ou, se ela se guia por memórias, a cada vinte, e antes de um orbe de experiência ir até um jogador e quando ele o perdeu. Uma criatura com memórias que já está seguindo continua se isso for cancelado, e qualquer outra para.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o orbe de experiência. |
| `target` | [`handle:entity`](README.md#handles) | sim | O novo alvo. É omitido se não houver nenhum. Opcional. |
| `was` | [`handle:entity`](README.md#handles) | não | O alvo que ela tem. É omitido se não houver nenhum. Opcional. |
| `why` | `str` | não | Por quê: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` ou `tempt`, por comida, ou então `forgot_target` ou `target_died` quando ela desiste de um. Opcional. |

## explosion_blocks

Uma explosão feriu e empurrou o que alcançou e está prestes a quebrar blocos. Cancelar mantém os blocos, e a explosão não é vista nem ouvida. Para impedir tudo, cancele `explosion`, que vem antes de alguém se ferir.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `center` | `vec3` | não | Seu centro. |
| `power` | `f32` | não | Sua potência. |
| `blocks` | `list:block_pos` | sim | Os blocos que ela quebra, sem ar. Um handler pode tirar alguns e colocar outros. |
| `effect` | `str` | não | O que ela faz com eles: `destroy`, `destroy_with_decay`, em que parte do que eles soltam se perde, ou `trigger`, como uma carga de vento que abre portas. |
| `yield` | `f32` | sim | Quanto do que os blocos soltam é mantido, de 0 para nada a 1 para tudo. Com `destroy_with_decay` é 1 dividido pela potência. Finito e no mínimo 0. |
| `source` | `str` | não | O tipo da entidade que explodiu, ou vazio se não houver. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade que explodiu, se ainda estiver no mundo. Opcional. |
| `uuid` | `str` | não | O UUID da entidade que explodiu, presente ou não, quando o servidor sabe. Opcional. |
| `actor` | `nbt` | não | Quem a provocou, como um composto com o `uuid` em quatro inteiros, quando o servidor sabe. Opcional. |
| `gone` | `nbt` | não | O que o evento cita e já não está lá, como uma bola de neve que acertou ou uma TNT que explodiu. Uma lista de compounds: os handles `entity` e `world`, e `body`, os dados salvos com `id` e `UUID`. Opcional. |

## log_lines

O servidor escreveu algo no log: linhas próprias, como quem entrou, o que se diz no chat e avisos, e as dos plugins. Precisa da capacidade `server_log`. Chega quando termina uma volta do loop do servidor, com todas as linhas que ela escreveu, portanto um pouco depois daquilo de que falam. As linhas que surgem deste evento, como a que um handler escreve, não são comunicadas de novo. Se nenhum plugin o escuta, não custa nada.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | não | As linhas, da mais antiga para a mais recente. Cada uma é um compound com `level`, o número de um `LogLevel`, `text`, `thread`, o nome da thread, e `time`, em milissegundos desde 1970. A linha de um plugin também tem `plugin`, o ID dele, e `name`, o que aparece entre colchetes antes do texto no log. Um plugin também recebe as próprias linhas. Cada comando que um jogador executa é uma linha como `Alex issued server command: /home`, que não está no log em si. Um texto com mais de 32.000 bytes é cortado. |

## redstone_switch

A redstone está prestes a ligar ou desligar um bloco, ou a dar a ele outra corrente. O pó tem `redstone_change` no lugar deste. Ele vem para alavancas, botões, placas de pressão, ganchos de armadilha, repetidores, comparadores, observadores, lâmpadas, tochas, trilhos, blocos de comando, alvos, sensores de luz do dia, sinos, portas, alçapões, portões de cerca, blocos musicais, lâmpadas de cobre, prateleiras, cabeças de dragão, baús com armadilha, para-raios, atris e sensores de sculk. Não vem para ejetores, liberadores, funis, pistões, crafters nem toca-discos.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | não | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | O mundo. |
| `pos` | `block_pos` | não | O bloco. |
| `old_power` | `i32` | não | A corrente que ele tem agora: 0 ou 15 para um bloco que só fica ligado ou desligado. |
| `new_power` | `i32` | sim | A corrente que ele vai ter, de 0 a 15. Placas de pressão, alvos, sensores de luz do dia e sensores de sculk aceitam o que for definido aqui. Qualquer outro bloco fica como está assim que esta deixa de ser a corrente que ele teria. Um baú com armadilha dá quantos o têm aberto, seja o que for definido. |

## block_uncover

O pincel de um jogador está prestes a revelar o item em areia ou cascalho suspeito, que depois vira areia ou cascalho comum. Não ocorre para um bloco sem nada dentro. Se for cancelado, o item não cai e se perde.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `pos` | `block_pos` | não | O bloco. |
| `state` | `u32` | não | O ID de estado de bloco em execução que ele tem agora. |
| `item` | `item` | sim | O que cai. Com uma pilha vazia, nada cai. |
| `item_data` | `nbt` | sim | O que um plugin deu à entidade de item que cai. É mesclado ao item quando ele surge, como o `nbt` de `item_drop`, e o item recebe o `UUID` dele. Fica ausente até um plugin definir. Opcional. |

## mob_pickup

Uma criatura está prestes a pegar uma entidade de item. Ela ainda tem o que tinha, e o item continua inteiro no chão. Se for cancelado, o item fica e a criatura tenta de novo no próximo tick enquanto ele estiver ao alcance, sempre com este evento. Não ocorre enquanto a regra de jogo `mob_griefing` está desativada, pois as criaturas não pegam nada nesse caso.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | não | A criatura. |
| `entity` | [`handle:entity`](README.md#handles) | não | A entidade de item. |
| `item` | `item` | não | A pilha dela. |
| `remaining` | `i32` | não | Quantos ficam no chão. |
| `takes` | `bool` | sim | Se a criatura o pega por conta própria. É falso para algo que ela deixaria, como uma espada pior que a dela ou o que um panda não come. O evento também ocorre a cada tick nesses casos, e a criatura pega o item se você definir como verdadeiro. |

## mob_effect_end

Um efeito de uma criatura ou de um suporte de armadura está prestes a sair: ele se esgotou, um comando o tira ou ele sai com a morte. Se for cancelado, ele fica. Um que se esgotou fica então sem ticks e não faz nada, e o evento volta no próximo tick até que possa sair. Com uma morte, o evento chega quando o corpo é tirado do mundo, e cancelar não faz nada. Um efeito que esconde outro mais longo do mesmo tipo dá lugar a ele sem este evento.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o suporte de armadura. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito. |
| `duration` | `i32` | não | Os ticks que restam, 0 quando se esgotou e -1 se for infinito. |
| `amplifier` | `i32` | não | O amplificador, 0 para o primeiro nível. |
| `flags` | `i32` | não | 1 para ambiente, 2 para partículas e 4 para o ícone, somados. |
| `cause` | `str` | não | Por que ele sai: `expired`, `command` ou `death`. |
| `all` | `bool` | não | Se todos os efeitos saem de uma vez, como com uma morte. |
| `gone` | `nbt` | não | O que ele era, se uma morte já o tirou do mundo: uma lista de um compound, com `entity`, `world` e `body`, os dados salvos. Opcional. |

## mob_effect_give

Um comando está prestes a dar um efeito a uma criatura ou a um suporte de armadura. Se for cancelado, os efeitos ficam como estão. Poções, nuvens e flechas com poção têm `effect_apply` no lugar.

| ID | Desde | Escopos | Cancelável | Recurso |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | sim | `core` |

| Campo | Tipo | Mutável | Descrição |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | A criatura ou o suporte de armadura. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | O efeito. |
| `duration` | `i32` | não | Os ticks dele, -1 se for infinito. |
| `amplifier` | `i32` | não | O amplificador, 0 para o primeiro nível. |
| `flags` | `i32` | não | 1 para ambiente, 2 para partículas e 4 para o ícone, somados. |
| `cause` | `str` | não | O que o dá. Por enquanto é sempre `command`. |
| `replaces` | `bool` | não | Se muda o que a entidade tem. Falso quando o efeito que ela tem deste tipo é mais forte ou dura mais. |
| `current_duration` | `i32` | não | Os ticks que restam do efeito que ela tem deste tipo. Opcional. |
| `current_amplifier` | `i32` | não | O amplificador do efeito que ela tem deste tipo. Opcional. |
| `current_flags` | `i32` | não | As opções do efeito que ela tem deste tipo. Opcional. |
