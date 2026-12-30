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

Coloca uma pilha de itens em um slot. Retorna `denied` para um instantâneo somente para leitura, como o de `inventory_click`, e `conflict` para o inventário de um jogador depois de `player_drop_slot`, `player_drop_stack`, `player_grant_items` ou `player_item_transaction` na mesma chamada. Também retorna `conflict` para o inventário do jogador em `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` e `player_advancement_awarded`, inclusive nos serviços e eventos personalizados que eles chamarem.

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

## item_tool_preview

Testa uma pilha com um estado de bloco registrado. Simula um jogador novo em chão seco com apenas essa pilha na mão principal. Retorna `wrong_phase` durante o carregamento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 616 | 1.177 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_tool_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha em NBT, com até 262144 bytes. Uma sequência vazia de bytes representa a mão vazia. |
| `state` | `u32` | O ID de um estado de bloco. |

Resultado: [`layout:MiningPreview`](types.md#miningpreview). As regras da ferramenta e as velocidades de mineração.

## enchantment_details

Lê as regras atuais do encantamento e o nome exibido em um determinado nível. Durante o carregamento, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.177 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_enchantment_details(uint64_t ctx, uint64_t enchantment, int32_t level, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | O encantamento. |
| `level` | `i32` | O nível exibido, de 1 a 255. Isso não altera o nível máximo. |

Resultado: `bytes`. Um composto NBT com `id`, `weight`, `max_level`, `min_cost`, `max_cost`, `anvil_cost`, `slots`, `supported_items`, `primary_items` (opcional), `exclusive_set`, `tags`, `description` (opcional) e `display_name`. Os conjuntos contêm os nomes obtidos após resolver as tags e os itens de plugins.

## item_enchanting_offers

Mostra uma prévia dos três botões da mesa de encantamentos sem alterar o item nem a semente do jogador. Durante o carregamento, retorna `wrong_phase`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.177 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_enchanting_offers(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t seed, int32_t shelves, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | Um único item no formato NBT de uma pilha. |
| `seed` | `i32` | A semente de encantamento, com sinal. |
| `shelves` | `i32` | O número de estantes que alcançam a mesa, de 0 a 32. Só as 15 primeiras aumentam os custos. |

Resultado: `bytes`. Três compostos NBT na ordem dos botões. Cada um contém `required_level` e a lista `picks` na ordem de seleção. Uma oferta com encantamentos selecionados também contém `clue`, `clue_level` e a pilha resultante em `result`.

## item_enchantment_pool

Aplica as regras atuais para selecionar encantamentos de uma lista ordenada. Retorna `wrong_phase` durante o carregamento e `not_found` se um encantamento não existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.177 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_enchantment_pool(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* pool_ptr, size_t pool_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | Uma pilha de itens não vazia em NBT, com as alterações em `enchantable`. |
| `cost` | `i32` | O custo antes do ajuste aleatório, de 1 a 238609311. |
| `seed` | `i64` | A semente de um novo gerador de números aleatórios do tipo legado. |
| `pool` | `bytes` | Uma lista NBT de até 1024 nomes distintos de encantamentos. Com uma lista vazia, nenhum é selecionado. |

Resultado: `bytes`. Uma lista NBT na ordem de seleção. Cada composto contém uma string `id` e um campo `level` do tipo Int.
