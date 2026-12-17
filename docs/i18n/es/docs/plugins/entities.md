---
title: Entidades
description: Cómo leer la posición, el movimiento y el estado de las entidades, y generarlas, moverlas, dañarlas y cambiarlas.
---

# Entidades

Un plugin identifica a una entidad con un handle `Entity` y la lee como un `EntitySnapshot`. Las llamadas de entidades se ejecutan en una región y funcionan con las entidades de esa región.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

El host encuentra las entidades de los jugadores mediante `player_entity`, y los mobs solo en las llamadas de un [proveedor de IA de mobs](providers.md#mob-ai) y de un [proveedor de combate](providers.md#combat), que los ven como dice esa sección. Además de `entity_snapshot`, esas llamadas tienen `entities_in_box`, y `act` tiene `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect` y `entity_remove_effect` para su propio mob. La llamada de un comando tiene `entity_spawn`. Las demás devuelven `unsupported`.

## Instantáneas {#snapshots}

`entity_snapshot(entity)` devuelve un `EntitySnapshot`:

| Campo | Contiene |
| --- | --- |
| `entity` | El handle de la entidad. |
| `kind` | La entrada de registro del tipo de entidad, para `id_name`. |
| `uuid_most`, `uuid_least` | El UUID. |
| `x`, `y`, `z` | La posición. |
| `vx`, `vy`, `vz` | El movimiento, en bloques por tick. |
| `yaw`, `pitch` | Hacia dónde mira. |
| `health` | La vida, o 0 para una entidad que no es un ser vivo. |
| `flags` | 1 en el suelo, 2 agachada, 4 corriendo, 8 en llamas, 16 invisible, 32 brillante, 64 ser vivo, 128 un jugador. |

Falla con `stale_handle` para una entidad que no encuentra y con `out_of_region` para una que está en otra región. El handle de un mob fuera de las llamadas de IA de mobs devuelve `unsupported`.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lee la entidad, como se indica arriba. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Una instantánea de cada entidad cuya posición está dentro de un `BlockBox`, en un orden fijo: los jugadores y después los mobs tal como estaban cuando empezaron las llamadas `sense` del tick, o en las llamadas de combate como dice [Combate](providers.md#combat). Solo en las llamadas de IA de mobs y de combate. | `unsupported` en otros casos. |
| `entity_spawn(world, kind, at, nbt)` | Genera una entidad de un tipo vanilla o [personalizado](#custom-entity-types), como hace `/summon`, cuando vuelve la llamada, y la devuelve. Toma su ID y su UUID en la llamada, en el orden en que los tomaría `/summon`, y las partes de un dragón del End toman los siguientes. Una montura o un jinete que `/summon` añade con ella, como los de un jinete arácnido, toma los suyos después de las demás entidades que genera la llamada. `nbt` es NBT de entidad adicional, o está vacío. Requiere `world_write`. Solo en la llamada de un comando. Una llamada que falla no genera nada. | `out_of_region` para una posición en otro mundo o fuera de la región de la llamada; `wrong_scope` en la llamada de un comando global; `denied` para un tipo que no se puede invocar, o, en pacífico, uno que `/summon` rechaza ahí; `bad_argument` para una posición fuera del mundo o un NBT que no es un compuesto o tiene `Passengers`; `bad_layout` para un `nbt` que no se puede leer; `wrong_phase` fuera de la llamada de un comando. |
| `entity_remove(entity)` | Elimina la entidad sin matarla, así que no suelta nada. Requiere `world_write`. | `unsupported`. |
| `entity_teleport(entity, to)` | Mueve la entidad a una `Location` y la pasa a otra región si el destino está allí. Requiere `world_write`. | `unsupported`. |
| `entity_set_velocity(entity, velocity)` | Fija el movimiento, en bloques por tick. Requiere `world_write`. Solo para el mob que actúa en el `act` de un proveedor de IA de mobs, y se aplica con sus demás órdenes. | `wrong_phase` en `sense`, `denied` para otra entidad y `unsupported` fuera de las llamadas de IA de mobs. |
| `entity_damage(entity, amount, source, attacker)` | Daña la entidad según las reglas de vanilla y cualquier proveedor de combate, como hace `/damage`. `source` es un tipo de daño, y `attacker`, un mob o ninguno. Requiere `world_write`. Solo para el mob que actúa en el `act` de un proveedor de IA de mobs, y se aplica al volver la llamada, con `attacker` un mob de su región o el propio mob. | `bad_argument` para una cantidad menor que 0 o no finita, un `source` que no es un tipo de daño, o un atacante que es un jugador o un animal domesticado o caballo con dueño; `stale_handle` u `out_of_region` para el atacante; `wrong_phase` en `sense`, `denied` para otra entidad y `unsupported` fuera de las llamadas de IA de mobs. |
| `entity_heal(entity, amount)` | Cura a una entidad viva, hasta su vida máxima. Requiere `world_write`. Solo para el mob que actúa en el `act` de un proveedor de IA de mobs, y se aplica al volver la llamada. | `bad_argument` para una cantidad menor que 0 o no finita; `wrong_phase` en `sense`, `denied` para otra entidad y `unsupported` fuera de las llamadas de IA de mobs. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Da a una entidad viva un efecto de mob durante `duration` ticks (-1 para siempre), como hace `/effect give`. `flags`: 1 ambiental, 2 mostrar partículas, 4 mostrar icono. Requiere `world_write`. Solo para el mob que actúa en el `act` de un proveedor de IA de mobs, y se aplica al volver la llamada. | `bad_argument` para un `effect` que no es un efecto de mob, una `duration` de 0 o menor que -1, un `amplifier` fuera de 0 a 255 u otros bits en `flags`; `wrong_phase` en `sense`, `denied` para otra entidad y `unsupported` fuera de las llamadas de IA de mobs. |
| `entity_remove_effect(entity, effect)` | Quita un efecto de mob a una entidad viva. Requiere `world_write`. Solo para el mob que actúa en el `act` de un proveedor de IA de mobs, y se aplica al volver la llamada. | `bad_argument` para un `effect` que no es un efecto de mob; `wrong_phase` en `sense`, `denied` para otra entidad y `unsupported` fuera de las llamadas de IA de mobs. |
| `entity_nbt_read(entity)` | El NBT de la entidad, tal como lo muestra `/data get entity`. | `unsupported`. |
| `entity_nbt_merge(entity, nbt)` | Combina NBT con el de la entidad, como hace `/data merge entity`. Requiere `world_write`. | `unsupported`. |

Aún no están en el host: `entity_remove`, `entity_teleport`, `entity_nbt_read`, `entity_nbt_merge`. Devuelven `unsupported`.

## Tipos de entidad personalizados {#custom-entity-types}

Un tipo de entidad que un plugin [registra](registries.md) se genera con `entity_spawn`, y con `/summon` cuando es `summonable`. Su entidad tiene una posición, una rotación, etiquetas y lo demás que tiene toda entidad, con el tamaño del tipo, que puede ser 0 por 0. Todavía no se mueve por sí sola. Al guardarse, conserva cada clave que el servidor no lee, como las del propio plugin. Una guardada cuyo plugin no está cargado se descarta al cargarse su chunk, como vanilla descarta una entidad de un tipo que no conoce.

Un cliente que conoce el tipo personalizado por su [remapeo](raw-packets.md#registry-remapping) recibe ese tipo. Los demás reciben el `template` de vanilla en `add_entity`, o no reciben la entidad si se omite. Sin `modded_clients`, `width`, `height` y `eye_height` deben coincidir con los de la plantilla o el registro devuelve `bad_argument`. Cada ranura de `data` dentro de la plantilla debe usar el mismo serializador en ese índice; las ranuras que la exceden no se envían a clientes de vanilla. Los guardados conservan el ID personalizado.

Referencia (en inglés): [entidad](../../../../../docs/plugins/api/entity.md).
