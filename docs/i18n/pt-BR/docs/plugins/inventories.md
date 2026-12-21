---
title: Inventários
description: Como ler e alterar os inventários dos jogadores, montar pilhas de itens e abrir contêineres sem um bloco por trás.
---

# Inventários

Um plugin obtém o inventário de um jogador com `player_inventory` e o lê e escreve um slot por vez. As pilhas de itens atravessam a ABI como NBT, do jeito que o vanilla as salva: um compound com `id`, `count` e `components` opcional. Um slot vazio corresponde a bytes vazios.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

O plugin solicita as capacidades `events` e `world_write` em `plugin.toml`, que são concedidas mediante solicitação.

## Inventários de jogadores {#player-inventories}

O inventário de um jogador tem 41 slots: de 0 a 8 a hotbar, de 9 a 35 o restante, de 36 a 39 pés, pernas, peito e cabeça, e 40 a mão secundária. O handle de `player_inventory` vale até o fim da chamada. As escritas entram em uma fila e são aplicadas em ordem quando o handler retorna, e leituras posteriores na mesma chamada já as veem.

| Chamada | Retorna | Falha com |
| --- | --- | --- |
| `player_inventory(player)` | O inventário do jogador. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | O número de slots, 41. | `stale_handle` para um handle de outra chamada ou de um jogador que saiu. `out_of_region`. |
| `inventory_get(inventory, slot)` | A pilha em um slot como NBT, ou bytes vazios para um slot vazio. | `bad_argument` para um slot acima de 40. `stale_handle`, `out_of_region`. |
| `inventory_set(inventory, slot, item)` | Coloca uma pilha em um slot, ou o esvazia com bytes vazios. Exige `world_write`. | `bad_argument` para um slot acima de 40, uma pilha sem um `id` do tipo string, ou componentes que não correspondem aos seus codecs. `bad_layout` se `item` não for NBT. `stale_handle`, `out_of_region`. |

## Itens e contêineres {#items-and-containers}

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `item_make(item, count, components)` | Monta uma pilha de `count` de `item`, a entrada de registro de um item, com `components`: um compound de patches de componentes de dados, como o `components` de uma pilha os guarda, em que `!` antes de um ID remove esse componente, ou bytes vazios para nenhum. Retorna a pilha como NBT, como `inventory_set` a aceita. A pilha é verificada como o vanilla verifica uma montada a partir do argumento de item de um comando: cada componente com o codec dele, e a quantidade de 1 até o tamanho máximo de pilha do item. | `bad_handle` para uma entrada que não é um item. `bad_argument` para ar, uma quantidade fora de 1 até o tamanho da pilha, um tipo de componente que não existe, um valor que o codec dele não aceita, um componente de plugin que é enviado mas nunca salvo, um `custom_data` que define `"calcite:item"`, uma pilha com mais de 2 MiB de NBT, ou `components` que não é um compound. `bad_layout` se `components` não for NBT. `wrong_phase` antes de o mundo ter os registros dele, como em `on_load`. |
| `item_component(stack, component)` | Um componente de dados de uma pilha como NBT, dada a entrada de registro do tipo de componente: o valor da própria pilha, ou senão o padrão do item dela. Bytes vazios quando nenhum dos dois o tem, ou para uma pilha vazia. | `bad_handle` para uma entrada que não é um tipo de componente. `bad_argument` para uma pilha que não é lida como uma. `bad_layout` se `stack` não for NBT. `wrong_phase` antes de o mundo ter os registros dele. |
| `inventory_open_virtual(player, menu, title)` | Abre uma tela de contêiner sem bloco por trás e retorna o inventário dela. Exige o recurso e a capacidade `virtual`. | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

Abre menus de baú (`minecraft:generic_9x1` a `minecraft:generic_9x6`), `minecraft:anvil` e `minecraft:hopper`. Use o identificador retornado para preencher os espaços durante a chamada de abertura. `inventory_click` fornece um instantâneo somente para leitura. Os cliques não movem itens do menu nem do jogador; fechar restaura o cursor.

Em um menu virtual, `inventory_click` exige que a janela e o estado do menu sejam os atuais. Se um segundo clique chegar com o estado anterior ao primeiro clique, o Calcite reenvia o conteúdo e o item no cursor sem chamar o manipulador outra vez.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## Mudar o título sem reabrir o baú

Para mudar de página em um baú virtual rastreado, passe a edição de `inventory_edit_virtual` para `inventory_set_virtual_title` na mesma chamada. Atualize os espaços nessa mesma edição. Se uma gravação falhar, a edição inteira será descartada.

## Entregar um kit completo

Em um comando de entrega de kits na região do jogador, consulte `player_grant_sequence` e passe o número seguinte para `player_grant_items`. Se o kit inteiro não couber, nenhum item será entregue. Confira a sequência em um comando posterior antes de marcar o kit como recebido.

Referência (em inglês): [inventory](../../../../../docs/plugins/api/inventory.md).
