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
| `item_make(item, count, components)` | Crea un stack a partir de un objeto, una cantidad y parches de componentes de datos, y comprueba los componentes con sus codecs. | `unsupported`. |
| `item_component(stack, component)` | Un componente de datos de un stack, o el predeterminado del objeto si el stack no lo cambia. | `unsupported`. |
| `inventory_open_virtual(player, menu, title)` | Abre una pantalla de contenedor sin ningún bloque detrás y devuelve su inventario. Requiere la característica y la capacidad `virtual`. | `unsupported`. |

Aún no están en el host: `item_make`, `item_component`, `inventory_open_virtual`. Devuelven `unsupported`.

Hasta que `item_make` funcione, crea tú mismo el NBT de un stack con `std.nbt`, como hace el ejemplo de [Jugadores](players.md).

Referencia (en inglés): [inventario](../../../../../docs/plugins/api/inventory.md).
