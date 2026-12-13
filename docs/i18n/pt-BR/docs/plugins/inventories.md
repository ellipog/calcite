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
| `item_make(item, count, components)` | Monta uma pilha a partir de um item, uma quantidade e patches de componentes de dados, verificando os componentes com os codecs deles. | `unsupported`. |
| `item_component(stack, component)` | Um componente de dados de uma pilha, ou o padrão do item se a pilha não o altera. | `unsupported`. |
| `inventory_open_virtual(player, menu, title)` | Abre uma tela de contêiner sem bloco por trás e retorna o inventário dela. Exige o recurso e a capacidade `virtual`. | `unsupported`. |

Ainda não estão no host: `item_make`, `item_component`, `inventory_open_virtual`. Elas retornam `unsupported`.

Até `item_make` funcionar, monte você mesmo o NBT de uma pilha com `std.nbt`, como faz o exemplo em [Jogadores](players.md).

Referência (em inglês): [inventory](../../../../../docs/plugins/api/inventory.md).
