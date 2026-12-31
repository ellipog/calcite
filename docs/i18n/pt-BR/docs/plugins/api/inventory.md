---
title: Inventários e itens
description: Leia e altere inventários, crie itens e abra menus sem nenhum bloco por trás.
---

# Inventários e itens

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Inventários acessíveis por identificador, contêineres virtuais e pilhas de itens em NBT.

## inventory_size

Obtém o número de slots de um inventário. Dá `conflict` para a edição de um menu monitorado depois que uma gravação nela falha, se o plugin declarar a API 1.174 ou uma mais recente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |

Retorna a quantidade. O número de slots.

## inventory_get

A pilha de itens em um slot. Dá `conflict` para a edição de um menu monitorado depois que uma gravação nela falha, se o plugin declarar a API 1.174 ou uma mais recente.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |
| `slot` | `u32` | O slot. |

Resultado: `bytes`. A pilha de itens em NBT, vazia se o slot estiver vazio.

## inventory_set

Coloca uma pilha de itens em um slot. Retorna `denied` para um instantâneo somente para leitura, como o de `inventory_click`, e `conflict` para o inventário de um jogador depois de `player_drop_slot`, `player_drop_stack`, `player_grant_items` ou `player_item_transaction` na mesma chamada. Também retorna `conflict` para o inventário do jogador em `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` e `player_advancement_awarded`, inclusive nos serviços e eventos personalizados que eles chamarem. Enquanto um plugin com `follows = "paper"` está em execução, `item_damage` e `item_mend` permitem a chamada, exceto enquanto o jogador termina de comer ou beber. Nesse caso, a pilha já está no slot antes de o item se desgastar ou ser reparado, e a que for colocada no slot desse item fica como está.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |
| `slot` | `u32` | O slot. |
| `item` | `bytes` | A pilha de itens em NBT, ou um valor vazio para limpar o slot. |

Retorna 0 se a operação for bem-sucedida.

## inventory_open_virtual

Enfileira a abertura de uma tela de baú, bigorna ou funil sem bloco associado. Os cliques emitem `inventory_click` sem mover itens. Retorna `unsupported` para outro tipo de menu e `denied` em um manipulador de `container_open` ou `container_close`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `menu` | [`handle:registry_entry`](README.md#handles) | O tipo de menu. |
| `title` | `bytes` | O título como componente de texto NBT. |

Resultado: [`handle:inventory`](README.md#handles). O inventário do contêiner, gravável durante a chamada atual.

## item_make

Monta uma pilha de itens e valida seus componentes de dados com os codecs correspondentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | O item. |
| `count` | `i32` | A quantidade de itens na pilha. |
| `components` | `bytes` | Um composto NBT com as alterações dos componentes de dados, ou um valor vazio. |

Resultado: `bytes`. A pilha de itens em NBT.

## item_component

Obtém um componente de dados de uma pilha. Se a pilha não o alterar, usa o valor padrão do item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha de itens em NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | O tipo do componente de dados. |

Resultado: `bytes`. O valor do componente em NBT, vazio se a pilha não o tiver.

## inventory_track_virtual

Começa a monitorar um menu virtual pendente uma única vez durante a chamada que o abre. Só o proprietário recebe notificações de `virtual_menu`. Aguarde `opened` antes de editar ou fechar a visualização.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário retornado por `inventory_open_virtual`. |
| `key` | `i64` | Um número maior ou igual a zero escolhido pelo plugin. |

Resultado: `i64`. Um número de visualização positivo para este jogador, válido apenas durante a execução atual do servidor.

## inventory_edit_virtual

Edita uma cópia dos espaços exibidos no seu menu aberto. As alterações são aplicadas em conjunto se a chamada for bem-sucedida e a mesma visualização continuar aberta.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que está vendo o menu nesta região. |
| `view` | `i64` | O número de visualização retornado por `inventory_track_virtual`. |

Resultado: [`handle:inventory`](README.md#handles). Uma cópia editável válida apenas durante esta chamada. A gravação com `inventory_set` requer `world_write`.

## inventory_close_virtual

Enfileira o fechamento do seu menu aberto. O menu só será fechado se a chamada for bem-sucedida e a mesma visualização continuar aberta.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que está vendo o menu nesta região. |
| `view` | `i64` | O número de visualização retornado por `inventory_track_virtual`. |

Retorna 0 se a operação for bem-sucedida.

## inventory_set_virtual_title

Define um novo título ao editar um baú virtual rastreado. O título e os espaços são atualizados juntos sem fechar a tela. Se uma gravação falhar, a edição inteira será descartada.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | A edição retornada por `inventory_edit_virtual` nesta chamada. |
| `title` | `bytes` | O título como componente de texto NBT. |

Retorna 0 se a operação for bem-sucedida.

## player_grant_sequence

Lê o último número de entrega confirmado para este plugin e o remetente de um comando de região. Confirme a entrega em um comando posterior. Aceitar a solicitação não confirma a entrega. Os números só valem na sessão e no processo atuais.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que enviou o comando. |

Resultado: `i64`. Zero antes da primeira entrega e depois o último número confirmado.

## player_grant_items

Prepara uma entrega integral nos 36 espaços da barra rápida e do inventário do remetente. Falta de espaço retorna denied mesmo no criativo. Número repetido, salto na sequência ou edição conflitante retorna conflict. Não solta itens nem altera equipamentos. A entrega ocorre após o sucesso do comando e as outras alterações, somente se sessão, posição, seleção e inventário continuarem iguais. Uma resposta de erro cancela a entrega. Verifique player_grant_sequence depois.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que enviou o comando. |
| `sequence` | `i64` | O próximo número, a partir de um. Repita o mesmo número ao tentar novamente na mesma sessão. |
| `items` | `bytes` | Lista NBT sem nome com 1 a 36 pilhas válidas, até 262144 bytes. Cada pilha deve respeitar o próprio limite. |

Retorna 0 se a operação for bem-sucedida.

## player_item_lore

Substitui a descrição deste plugin no inventário e no recipiente aberto de um jogador. Usa calcite:lore em custom_data ou o ID do item no namespace do plugin. Não altera a pilha salva. O modo criativo mostra o original. Expira ao recarregar ou desconectar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador desta região. |
| `rows` | `bytes` | Composto NBT com até 32 IDs e 16 linhas por ID, 256 bytes UTF-8 por linha e 8192 bytes no total. Uma lista vazia oculta a descrição. Envie zero bytes para limpar as alterações. |

Retorna 0 se a operação for bem-sucedida.

## inventory_set_virtual_interactive

Permite que os jogadores movam itens em um menu virtual monitorado, durante a chamada que o abre. `put` e `take` têm um bit para cada espaço, o mais baixo para o espaço 0: um espaço pode receber itens, entregá-los, fazer as duas coisas ou ficar bloqueado como um botão, com qualquer clique que um baú aceite. Sem nenhum bit, é um menu de botões, como sem esta chamada. `inventory_click` ainda vem antes de cada clique e pode cancelá-lo. Depois `virtual_menu` envia `click` quando os itens já se moveram, também para um clique que não moveu nada, e `closed` com o que havia nos espaços. Esses itens são do plugin, então ele deve salvá-los a cada clique: fechar o menu só devolve o que está no cursor. `conflict` para um menu que não é monitorado, `unsupported` para uma bigorna, `bad_argument` para um bit além do último espaço e `denied` para o menu de outro plugin ou um que já está aberto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário retornado por `inventory_open_virtual`. |
| `put` | `u64` | Os espaços em que os jogadores podem pôr itens. |
| `take` | `u64` | Os espaços de que os jogadores podem tirar itens. |

Retorna 0 se a operação for bem-sucedida.

## crafting_transfer

Agenda uma transferência atômica para a bancada de trabalho aberta pelo jogador a partir de um manipulador de payload em jogo. Usa apenas os nove espaços de entrada e os 36 espaços do inventário principal. Uma colocação completa atualiza os inventários e recalcula o resultado. Quando há um canal de resposta do plugin, a resposta termina em 1 se aplicada ou 0 se recusada. Antes chega `recipe_book_place`, e cancelá-lo recusa a transferência.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | independente da versão do protocolo |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `moves` | `bytes` | De 1 a 45 trios de bytes: origem (1 a 45), destino (1 a 9) e quantidade positiva por conjunto. |
| `use_max` | `bool` | Coloca o maior número possível de conjuntos completos. |
| `reply` | `str` | Canal opcional de resposta na fase de jogo. |
| `reply_prefix` | `bytes` | Até 128 bytes antes do resultado. Vazio quando não há canal. |

Retorna 0 se a operação for bem-sucedida.

## player_item_sequence

Lê o número da última transação de itens confirmada para este plugin e jogador. Confira em uma chamada posterior. O número é salvo com o inventário. Um recibo corrompido resulta em bad_layout. Com 1024 IDs de plugins já registrados, um ID novo recebe budget_exceeded.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador cujo inventário está acessível nesta chamada. |

Resultado: `i64`. Zero antes da primeira transação e depois o último número confirmado.

## player_item_transaction

Prepara substituições e recompensas juntas no comando de região do remetente ou no primeiro manipulador de player_use_item que definir handled como true. Outras chamadas retornam wrong_phase. Se o espaço usado estiver ausente ou inalterado ou o pedido for inválido, retorna bad_argument. Apenas a falta de espaço retorna denied. Uma pilha desatualizada, um número incorreto, um espaço repetido ou uma escrita concorrente, como after_use, resulta em conflict. NBT malformado ou recibo corrompido resulta em bad_layout. Exceder os limites de recibos ou efeitos resulta em budget_exceeded. Se o comando falhar, o uso for cancelado ou houver outra escrita no inventário, o plano ainda poderá ser descartado sem aviso. Consulte player_item_sequence depois.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O remetente do comando ou o jogador que usa o item. |
| `sequence` | `i64` | O próximo número, começando em um. Ao tentar novamente, use o mesmo número. |
| `request` | `bytes` | Um composto NBT sem nome de até 262144 bytes, contando before e after. A lista changes contém de 1 a 41 espaços distintos. Cada entrada tem um Int chamado slot e as pilhas opcionais before e after. Uma pilha ausente indica um espaço vazio. A lista opcional give adiciona de 1 a 36 pilhas após as substituições. Um comando pode enviar apenas give. |

Retorna 0 se a operação for bem-sucedida.

## item_crafting_remainder

Retorna o item que costuma ficar na grade de fabricação ao gastar uma unidade do ingrediente. Fica um, com os componentes padrão. `not_found` se não sobrar nenhum item ou se ele estiver indisponível. `bad_handle` se a entrada for inválida, o item tiver sido retirado ou a entrada pertencer a outro registro. `wrong_phase` durante o carregamento ou antes de os registros de itens estarem prontos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | A entrada do ingrediente no registro de itens. |

Resultado: [`handle:registry_entry`](README.md#handles). A entrada do item que sobra no registro.

## item_potion

Lê o conteúdo de poção de uma pilha, os efeitos básicos antes do uso e a cor exibida. Não aplica efeitos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha em NBT. |

Resultado: `bytes`. Um composto NBT com o valor salvo `contents`, a lista `base_effects` e o inteiro de 32 bits `color`. Cada efeito tem um `id`. Sem `duration`, em ticks e com -1 para não terminar, ou sem `amplifier`, o valor é 0. Sem `ambient`, é false, sem `show_particles`, é true, e sem `show_icon`, é igual a `show_particles`. `amplifier` é um byte lido sem sinal, de 0 a 255. Retorna zero bytes se o componente não existir ou a pilha estiver vazia.

## trade_price

Calcula o primeiro custo com as mesmas regras do menu de trocas. Não altera a oferta, o estoque nem o jogador. Retorna `wrong_phase` durante o carregamento ou antes de os registros de itens ficarem prontos e `bad_argument` se a oferta ou o cliente for inválido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `offer` | `bytes` | Lista NBT sem nome de um provedor de trocas com uma única oferta, até 1 MiB. |
| `villager` | `bool` | Recalcula o preço especial para o cliente de um aldeão. Com false usa o valor salvo. |
| `reputation` | `i32` | Reputação com este aldeão. Use 0 para o preço salvo. |
| `hero` | `i32` | Amplificador de Herói da vila de 0 a 255 ou -1 sem efeito. Use -1 para o preço salvo. |

Resultado: `i32`. Quantidade de itens do primeiro custo, de 1 até o limite da pilha.

## enchantment_conflicts

Indica se os encantamentos são iguais ou se um exclui o outro. Durante o carregamento, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | O primeiro encantamento. |
| `second` | [`handle:registry_entry`](README.md#handles) | O segundo encantamento. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## enchantment_supports

Indica se as regras atuais permitem aplicar o encantamento a este tipo de item. Durante o carregamento, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | O encantamento. |
| `item` | [`handle:registry_entry`](README.md#handles) | O tipo de item. |
| `primary` | `bool` | Também exige que o item seja primário na seleção por níveis. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## item_enchantment_preview

Seleciona encantamentos sem aplicá-los nem usar a semente do jogador. Ignora os níveis existentes. Retorna `wrong_phase` durante o carregamento e `not_found` se a tag não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | Uma pilha de itens não vazia em NBT, com as alterações em `enchantable`. |
| `cost` | `i32` | O custo em níveis antes do ajuste aleatório, de 1 a 238609311. |
| `seed` | `i64` | A semente de um novo gerador de números aleatórios do tipo legado. |
| `tag` | `str` | Uma tag de encantamentos sem `#` ou uma string vazia para incluir todos. |

Resultado: `bytes`. Uma lista NBT na ordem de seleção. Cada composto contém uma string `id` e um campo `level` do tipo Int. A lista fica vazia se nenhum encantamento atender aos critérios.

## item_defaults

Os valores padrão registrados para um tipo de item antes das substituições ou remoções da pilha. Retorna `wrong_phase` em `on_load`, inclusive ao recarregar o plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | O tipo de item. |

Resultado: `bytes`. Um composto NBT binário com o ID completo de cada componente como chave.

## player_drop_slot

Prepara o arremesso de itens do inventário de quem executa o comando. Retorna `not_found` se o slot estiver vazio. Um segundo arremesso, uma entrega, uma transação de itens ou uma escrita no inventário do remetente na mesma chamada resulta em `conflict`, em qualquer ordem. Retorna `denied` para qualquer um que não seja o remetente do comando e para um item vinculado, `wrong_phase` quando o comando roda dentro de outro arremesso ou mudança de inventário, `stale_handle` para um jogador que está saindo e `budget_exceeded` para uma pilha grande demais para a chamada. Mesmo que o comando tenha êxito, tanto `item_drop` quanto `entity_spawn` precisam permitir o arremesso. Ele é recusado com `changed` se, desde a chamada, o remetente se moveu, mudou de mundo, de modo de jogo ou de slot selecionado, ou abriu ou fechou um menu, mesmo que pelo próprio comando. Veja `player_drop_result`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que executa este comando. |
| `request` | `i64` | Um número positivo escolhido pelo plugin para associar o pedido ao resultado. Reutilizar esse número não impede outro arremesso. |
| `slot` | `u32` | Um slot do inventário de 0 a 40, incluindo os de armadura e o da mão secundária. |
| `amount` | `i32` | Quantidade a retirar, de pelo menos uma unidade e limitada à quantidade disponível. Editar o item a ser arremessado não altera essa quantidade. |
| `scatter` | `bool` | Com true, o item sai em uma direção aleatória. Com false, vai na direção em que o jogador olha. |

Retorna 0 se a operação for bem-sucedida.

## player_drop_stack

Prepara uma pilha nova para que o remetente do comando a arremesse sem retirá-la do inventário. Compartilha o limite e as verificações de `player_drop_slot`. O sucesso da chamada apenas coloca o pedido na fila.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador que executa este comando. |
| `request` | `i64` | Um número positivo escolhido pelo plugin para associar o pedido ao resultado. Reutilizar esse número não impede outro arremesso. |
| `stack` | `bytes` | Uma tag composta de item sem nome, de até 262144 bytes. A quantidade precisa respeitar o limite da própria pilha. |
| `scatter` | `bool` | Com true, o item sai em uma direção aleatória. Com false, vai na direção em que o jogador olha. |

Retorna 0 se a operação for bem-sucedida.

## item_compost_chance

A chance, de 0 a 1, de um item de uma pilha acrescentar uma camada a uma composteira. Segue o componente `compostable` da pilha e os pacotes de dados carregados. Uma composteira com 7 camadas ou mais não aceita nada, então a chance é 0. Retorna `not_found` para uma pilha vazia ou um item que as composteiras não aceitam, `unsupported` se um pacote de dados fizer a chance depender de mais do que o estado de bloco da composteira, `bad_argument` para uma pilha ou um estado inválido e `wrong_phase` durante o carregamento. NBT malformado ou bytes extras depois dele retornam `bad_layout`. Só são válidos os estados da composteira. Operações aritméticas e regras com mais de 256 etapas de provedores também retornam `unsupported`, assim como um predicado nomeado, um `uniform` ou `binomial` cujos limites ou tentativas também são sorteados e um `binomial` cujo `p` não é um número simples.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha de itens em NBT. |
| `state` | `u32` | O estado de bloco da composteira. No vanilla, uma vazia sempre ganha a primeira camada. |

Resultado: `f64`. A chance. 0 também indica um item que as composteiras aceitam sem nunca ganhar uma camada.

## item_parse

Lê um item escrito como em um comando, por exemplo `minecraft:stick[max_stack_size=5]`. O que vem depois não é lido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `text` | `str` | O texto. |

Resultado: `bytes`. Um composto NBT: `item`, uma pilha de um, e `read`, quantas unidades UTF-16 do texto ele ocupa, ou então `error`, o que há de errado com ele, em inglês, como um comando diz.

## menu_info

O menu que um jogador tem aberto, com o que esta chamada mudou nele. O próprio inventário também é um, com o número 0.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Resultado: `bytes`. Um composto NBT: `number`, outro a cada abertura, `id`, o ID de contêiner que os pacotes trazem, 0 para o próprio, `last_id`, o último que um menu dele teve, que o próximo segue, de 1 a 100, `menu`, o ID do tipo de menu, `inventory` para o próprio ou `mount` para o de um animal, `size`, os espaços acima dos do jogador, `slots`, todos eles, e `title`. Os que ele tiver: `container`, o do próprio plugin, `world` e `pos` do bloco, `entity`, `of`, o ID do bloco ou do tipo de entidade, `name`, o que está escrito em uma bigorna, e `offers`, o que um comerciante vende. `keeps` é 1 quando o conteúdo fica no menu ao fechar, em vez de voltar para o jogador.

## inventory_find

O inventário de qualquer coisa que tenha um. O que é posto nele vale quando a chamada termina. `not_found` se não houver nenhum.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `holder` | `bytes` | Um composto NBT com um destes, um identificador: `player`, `ender_chest` de um jogador, `menu` de um jogador, que tem todos os espaços do que ele tem aberto e o cursor por último, ou `quiet_menu`, os mesmos espaços, onde uma mesa não faz nada com o que é posto, `entity`, `equipment` de uma entidade, 8 espaços da mão principal até a sela, ou `quiet_equipment`, os mesmos espaços, onde ninguém ouve o que é vestido. Ou `container`, o número de um deste plugin que alguém tenha aberto, ou `block`, a posição dele, com seu `world`. |

Resultado: [`handle:inventory`](README.md#handles). O inventário, para esta chamada.

## inventory_read

Todos os espaços de um inventário de uma vez.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |

Resultado: `bytes`. Uma lista NBT com uma pilha de itens para cada espaço, e um composto vazio para o que estiver vazio.

## menu_open

Abre um menu para um jogador quando a chamada termina, a menos que um tratador de `container_open` cancele. Os cliques movem itens nele como em qualquer outro. Jogadores que abrem o mesmo contêiner o compartilham, e ele some quando o último o fecha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `menu` | `str` | O ID do tipo de menu, ou vazio para seguir o bloco ou a entidade. |
| `title` | `bytes` | O título como componente de texto NBT, ou vazio para o próprio do menu. |
| `over` | `bytes` | O que ele mostra, como em `inventory_find`: `player`, `ender_chest`, `entity`, `block` ou `container`, com qualquer número que o plugin escolha para um novo. Vazio para um menu que funciona sozinho, como o de uma bigorna. `station`, uma posição no mundo do jogador, é o mesmo naquele bloco, e ele fecha longe dali a menos que `stay` seja 1. Com `keep` em 1, o que está nos espaços do próprio menu continua sendo do plugin, e o jogador não recebe de volta quando ele fecha. `id`, de 1 a 100, é o ID de contêiner que ele recebe em vez do próximo. `offers`, uma lista como a que `menu_set_offers` recebe, é o menu de um comerciante que as vende. |
| `items` | `bytes` | Com o que um contêiner novo ou um menu que funciona sozinho começa, como `inventory_read` dá, ou vazio para nada. |

Resultado: `i64`. O número do menu, que `menu_info` tem quando ele está aberto.

## menu_close

Fecha o menu que um jogador tem aberto quando a chamada termina. Se nenhum estiver aberto, fecha o próprio inventário dele, se for o que está na tela.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Retorna 0 se a operação for bem-sucedida.

## menu_set_title

Muda o título do menu que um jogador tem aberto, que é enviado a ele de novo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `title` | `bytes` | O título, como componente de texto NBT. |

Retorna 0 se a operação for bem-sucedida.

## menu_refresh

Envia de novo a um jogador tudo do inventário e do menu que ele tem aberto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Retorna 0 se a operação for bem-sucedida.

## menu_property

Um dos números que um menu mostra além dos itens, como o avanço da seta de uma fornalha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `property` | `i32` | O lugar dele, como no protocolo. Uma bigorna tem mais três: 1 é quantos itens o reparo gasta, 2 o menor custo que já é demais e 3 se os encantamentos podem passar do nível máximo. |

Resultado: `i32`. O número, 0 se o menu não tiver nenhum ali.

## menu_set_property

Muda um desses números. Em um menu que o guarda, como o custo de uma bigorna, a página de um atril, os efeitos de um sinalizador ou os espaços de um fabricador, ele vale. Em outro só o jogador o vê, até o servidor enviar o seu.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `property` | `i32` | O lugar dele, como em `menu_property`. |
| `value` | `i32` | O número. |

Retorna 0 se a operação for bem-sucedida.

## container_revision

Diz se um dos contêineres deste plugin mudou, sem lê-lo. `not_found` se ninguém o tiver aberto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `container` | `i64` | O número dele. |

Resultado: `i64`. Um número que cresce a cada mudança.

## item_upgrade

Uma pilha de itens que uma versão mais antiga do Minecraft salvou, como esta a salva. `bad_argument` para uma que não pode ser lida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | `bytes` | A pilha de itens como NBT, na forma que aquela versão tinha. |
| `version` | `i32` | A versão de dados daquela versão, como 3700 para 1.20.4. |

Resultado: `bytes`. A pilha de itens como NBT.

## menu_set_offers

Muda o que o menu de um comerciante vende, se o plugin o abriu com `offers`. `unsupported` para qualquer outro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `offers` | `bytes` | Uma lista NBT de ofertas, cada uma como as de um aldeão são salvas. |
| `show` | `bool` | Se o jogador as vê agora. O que ele paga é conferido com elas de qualquer forma. |

Retorna 0 se a operação for bem-sucedida.

## item_to_packet

Uma pilha de itens como um pacote para um cliente a tem, para um pacote que um plugin escreve: quantos são e, se não for 0, o número do item e o que ele tem além disso. `bad_argument` para uma que não pode ser lida.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | `bytes` | A pilha de itens como NBT, ou nenhum byte para nenhuma. |

Resultado: `bytes`. Os bytes dela no pacote.

## item_from_packet

A pilha de itens que um pacote para um cliente tem em um ponto. `bad_argument` onde não há nenhuma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `data` | `bytes` | Os bytes do pacote a partir da pilha de itens. Pode haver mais depois dela. |

Resultado: `bytes`. Um compound NBT: `item`, a pilha de itens como NBT, omitida para nenhuma, e `size`, quantos dos bytes ela ocupou.

## menu_leave

Fecha o menu que um jogador tem aberto quando a chamada termina, sem avisar o cliente. Ele continua mostrando o menu até outro abrir no lugar, então o ponteiro do mouse fica onde está, ou até `menu_close`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |

Retorna 0 se a operação for bem-sucedida.
