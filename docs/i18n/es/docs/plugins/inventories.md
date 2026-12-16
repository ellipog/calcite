---
title: Inventarios
description: Cómo leer y cambiar los inventarios de los jugadores, crear stacks de objetos y abrir contenedores sin un bloque detrás.
---

# Inventarios

Un plugin obtiene el inventario de un jugador con `player_inventory` y lo lee y escribe de ranura en ranura. Los stacks de objetos cruzan la ABI como NBT, tal como los guarda vanilla: un compuesto con `id`, `count` y `components` opcional. Una ranura vacía son bytes vacíos.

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

El plugin solicita `events` y `world_write` en `plugin.toml`, que se conceden al solicitarlas.

## Inventarios de jugadores {#player-inventories}

El inventario de un jugador tiene 41 ranuras: de 0 a 8 la barra rápida, de 9 a 35 el resto, de 36 a 39 los pies, las piernas, el pecho y la cabeza, y 40 la mano secundaria. El handle de `player_inventory` sirve durante el resto de la llamada. Las escrituras se ponen en cola y se aplican en orden cuando el manejador termina, y las lecturas posteriores en la misma llamada ya las ven.

| Llamada | Devuelve | Falla con |
| --- | --- | --- |
| `player_inventory(player)` | El inventario del jugador. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | El número de ranuras, 41. | `stale_handle` para un handle de otra llamada o de un jugador que se ha ido. `out_of_region`. |
| `inventory_get(inventory, slot)` | El stack de una ranura como NBT, o bytes vacíos para una ranura vacía. | `bad_argument` para una ranura por encima de 40. `stale_handle`, `out_of_region`. |
| `inventory_set(inventory, slot, item)` | Pone un stack en una ranura, o la vacía con bytes vacíos. Requiere `world_write`. | `bad_argument` para una ranura por encima de 40, un stack sin un `id` de tipo cadena o componentes que no coinciden con sus codecs. `bad_layout` si `item` no es NBT. `stale_handle`, `out_of_region`. |

## Objetos y contenedores {#items-and-containers}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `item_make(item, count, components)` | Crea un stack de `count` de `item`, la entrada de registro de un objeto, con `components`: un compuesto de parches de componentes de datos, como los guarda el `components` de un stack, donde `!` antes de un ID quita ese componente, o bytes vacíos para ninguno. Devuelve el stack como NBT, tal como lo acepta `inventory_set`. El stack se comprueba como vanilla comprueba uno creado a partir del argumento de objeto de un comando: cada componente con su codec, y la cantidad de 1 al tamaño máximo de stack del objeto. | `bad_handle` para una entrada que no es un objeto. `bad_argument` para el aire, una cantidad fuera de 1 al tamaño de stack, un tipo de componente que no existe, un valor que su codec no acepta, un componente de plugin que se envía pero nunca se guarda, un `custom_data` que pone `"calcite:item"`, un stack de más de 2 MiB de NBT o un `components` que no es un compuesto. `bad_layout` si `components` no es NBT. `wrong_phase` antes de que el mundo tenga sus registros, como en `on_load`. |
| `item_component(stack, component)` | Un componente de datos de un stack como NBT, dada la entrada de registro del tipo de componente: el valor del propio stack, o si no, el predeterminado de su objeto. Bytes vacíos cuando ninguno lo tiene, o para un stack vacío. | `bad_handle` para una entrada que no es un tipo de componente. `bad_argument` para un stack que no se lee como tal. `bad_layout` si `stack` no es NBT. `wrong_phase` antes de que el mundo tenga sus registros. |
| `inventory_open_virtual(player, menu, title)` | Abre una pantalla de contenedor sin ningún bloque detrás y devuelve su inventario. Consulta [Menús de plugin](#plugin-menus). Necesita la característica y la capacidad `virtual`. | `bad_handle` si la entrada no es un tipo de menú. `bad_argument` si es un tipo de menú que no abre o si el título no es un componente de texto. `bad_layout` si el título no es NBT. `out_of_region`, `stale_handle`. |
| `inventory_close(inventory)` | Cierra un menú de plugin, como si lo cerrara el jugador, cuando termina la llamada. Necesita la característica y la capacidad `virtual`. | `stale_handle` si el menú ya se cerró o es de otro plugin. `out_of_region`. |

## Menús de plugin {#plugin-menus}

`inventory_open_virtual` abre una pantalla de contenedor sin ningún bloque detrás: un cofre de una a seis filas (de `minecraft:generic_9x1` a `minecraft:generic_9x6`), la de un dispensador (`minecraft:generic_3x3`) o la de una tolva (`minecraft:hopper`). Así es como un plugin crea un menú de objetos para hacer clic, como una tienda o una lista de tumbas. Se abre cuando termina la llamada, cierra la pantalla que el jugador tuviera abierta y lleva como título un componente de texto NBT.

Las ranuras del menú empiezan vacías y pertenecen al plugin. El identificador que devuelve sigue siendo válido mientras el menú está abierto, así que el plugin puede guardarlo y cambiar el menú desde cualquier llamada posterior en la región del jugador: `inventory_size` da el número de ranuras, `inventory_get` lee una e `inventory_set` cambia una y se la envía al jugador cuando termina la llamada. Solo el plugin que lo abrió puede usar el identificador.

Cada clic en el menú dispara `inventory_click` con el identificador del menú como `inventory`, y su `slot` cuenta primero las ranuras del menú y después las 36 del jugador. Un clic que no se cancela mueve objetos como lo haría en un cofre, y el plugin ve el resultado en sus ranuras. Al cancelarlo, el jugador recibe el menú y el cursor tal como estaban. Un plugin que crea botones cancela todos los clics y actúa según la ranura pulsada. Un menú cuyo plugin se desactiva o se descarga se cierra.

`container_close` se dispara cuando el menú se cierra, por el motivo que sea: el jugador lo cerró, `inventory_close`, se abrió otra pantalla, la muerte o la desconexión. Su manejador aún puede leer las ranuras, pero los cambios que haga en ellas se descartan. Los objetos que queden en el menú no van a ninguna parte; un plugin que deja meter objetos a los jugadores los recupera aquí. Lo que el jugador llevaba en el cursor vuelve a su inventario, como con cualquier contenedor.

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

El plugin pide `commands`, `events`, `virtual` y `world_write`.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Referencia (en inglés): [inventario](../../../../../docs/plugins/api/inventory.md).
