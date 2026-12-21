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
| `inventory_open_virtual(player, menu, title)` | Abre una pantalla de contenedor sin ningún bloque detrás y devuelve su inventario. Requiere la característica y la capacidad `virtual`. | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

Abre menús de cofre (`minecraft:generic_9x1` a `minecraft:generic_9x6`), `minecraft:anvil` y `minecraft:hopper`. Usa el identificador devuelto para llenar las ranuras durante la llamada de apertura. `inventory_click` proporciona una instantánea de solo lectura. Los clics no mueven objetos del menú ni del jugador; al cerrar se restaura el cursor.

En un menú virtual, `inventory_click` requiere la ventana y el estado actuales. Si llega un segundo clic con el estado anterior al primer clic, Calcite vuelve a enviar el contenido y el objeto del cursor sin volver a llamar al controlador.

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## Cambiar el título sin volver a abrir el cofre

Para pasar de página en un cofre virtual con seguimiento, pasa la edición de `inventory_edit_virtual` a `inventory_set_virtual_title` en la misma llamada. Actualiza las ranuras en esa misma edición. Si falla una escritura, se descarta la edición completa.

## Entregar un kit completo

En un comando de entrega de kits en la región del jugador, lee `player_grant_sequence` y pasa el número siguiente a `player_grant_items`. Si no cabe el kit entero, no se entrega nada. Vuelve a consultar la secuencia en otro comando antes de marcar el kit como recibido.

Referencia (en inglés): [inventario](../../../../../docs/plugins/api/inventory.md).
