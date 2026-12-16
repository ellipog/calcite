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
| `inventory_open_virtual(player, menu, title)` | Abre uma tela de contêiner sem bloco por trás e retorna o inventário dela. Veja [Menus de plugin](#plugin-menus). Precisa do recurso e da capacidade `virtual`. | `bad_handle` para uma entrada que não é um tipo de menu. `bad_argument` para um tipo de menu que ela não abre ou um título que não é um componente de texto. `bad_layout` se o título não for NBT. `out_of_region`, `stale_handle`. |
| `inventory_close(inventory)` | Fecha um menu de plugin, como se o jogador o fechasse, quando a chamada retorna. Precisa do recurso e da capacidade `virtual`. | `stale_handle` para um menu já fechado ou de outro plugin. `out_of_region`. |

## Menus de plugin {#plugin-menus}

`inventory_open_virtual` abre uma tela de contêiner sem bloco por trás: um baú de uma a seis fileiras (de `minecraft:generic_9x1` a `minecraft:generic_9x6`), a de um ejetor (`minecraft:generic_3x3`) ou a de um funil (`minecraft:hopper`). É assim que um plugin monta um menu de itens para clicar, como uma loja ou uma lista de túmulos. Ela abre quando a chamada retorna, fecha a tela que o jogador tinha aberta e usa como título um componente de texto NBT.

Os slots do menu começam vazios e pertencem ao plugin. O identificador retornado continua válido enquanto o menu está aberto, então o plugin pode guardá-lo e mudar o menu em qualquer chamada posterior na região do jogador: `inventory_size` dá o número de slots, `inventory_get` lê um slot e `inventory_set` muda um e o envia ao jogador quando a chamada retorna. Só o plugin que abriu o menu pode usar o identificador.

Cada clique no menu dispara `inventory_click` com o identificador do menu em `inventory`, e o `slot` conta primeiro os slots do menu e depois os 36 do jogador. Um clique que não é cancelado move itens como faria num baú, e o plugin vê o resultado nos slots. Cancelá-lo envia ao jogador o menu e o cursor como estavam. Um plugin que faz botões cancela todos os cliques e age conforme o slot clicado. Um menu cujo plugin é desativado ou descarregado fecha.

`container_close` dispara quando o menu fecha, por qualquer motivo: o jogador fechou, `inventory_close`, outra tela abriu, morte ou saída do servidor. O handler ainda pode ler os slots, mas as mudanças feitas neles são descartadas. Itens deixados no menu não vão para lugar nenhum; um plugin que deixa os jogadores colocarem itens os recupera aqui. O que o jogador levava no cursor volta para o inventário dele, como em qualquer contêiner.

```calx
import calcite.{AbiError, Inventory, Player, REGISTRY_ITEM, REGISTRY_MENU, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Source, Text}
import std.nbt.{Tag}

@plugin(id: "pickaxe_shop", name: "Pickaxe shop", version: "0.1.0")
pub struct PickaxeShop {
    shop: Shop
    clicked: Clicked
}

// `/shop` opens one row with a pickaxe to take for free.
@command("shop")
pub fn shop(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.parse(String("<red>Only players can shop."))
    if let err(_) = open(ctx, player) { fail Text.parse(String("<red>The shop is closed.")) }
}

fn open(ctx: RegionCtx, player: Player) ! AbiError {
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let menu = try ctx.inventory_open_virtual(player, row, try Text.parse(String("Shop")).component(ctx))
    let pickaxe = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:iron_pickaxe"))
    try ctx.inventory_set(menu, 4, try ctx.item_make(pickaxe, 1, []))
}

// Every click is cancelled; the pickaxe's gives the player one and closes the shop.
@on("inventory_click")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.Long(raw) = e.fields["inventory"] else return
    let menu = Inventory { raw: u64.wrap(raw) }
    let ok(size) = ctx.inventory_size(menu) else return
    if size != 9 { return }
    try Event.cancel(ctx, true)
    let Tag.Int(slot) = e.fields["slot"] else return
    if slot != 4 { return }
    let bag = try ctx.player_inventory(player)
    for free in 0u32..36 {
        if (try ctx.inventory_get(bag, free)).is_empty() {
            try ctx.inventory_set(bag, free, try ctx.inventory_get(menu, 4))
            break
        }
    }
    try ctx.inventory_close(menu)
}
```

O plugin pede `commands`, `events`, `virtual` e `world_write`.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Referência (em inglês): [inventory](../../../../../docs/plugins/api/inventory.md).
