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

Los eventos regionales, las tareas que siguen a un jugador y los comandos regionales pueden consultar entidades locales y encolar cambios con `world_write`. Las lecturas no reflejan los cambios pendientes. Los cambios se aplican en orden al final del paso; si la llamada falla, se descartan. La [IA de mobs](providers.md#mob-ai) y el [combate](providers.md#combat) conservan sus reglas.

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

Falla con `stale_handle` para una entidad que no encuentra y con `out_of_region` para una que está en otra región.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `entity_snapshot(entity)` | Lee la entidad, como se indica arriba. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Jugadores por orden de conexión, seguidos de las demás entidades por ID. | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | Encola la aparición en la región y devuelve su handle. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | Elimina una entidad que no sea un jugador sin matarla ni soltar objetos. | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | Teletransporta una entidad local. Si un jugador sale de la región, el traslado pasa por la barrera. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Fija la velocidad. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | Daña según las reglas del servidor. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | Cura hasta la salud máxima. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Añade un efecto. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Quita un efecto. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | El NBT de la entidad, tal como lo muestra `/data get entity`. | `stale_handle`, `out_of_region`. |
| `entity_nbt_merge(entity, nbt)` | Combina NBT con el de la entidad, como hace `/data merge entity`. Requiere `world_write`. | `stale_handle`, `out_of_region`, `denied`. |

La lectura incluye el NBT de jugadores y las claves conservadas de entidades personalizadas. La combinación conserva el UUID de la entidad y, al igual que el comando, no puede cambiar jugadores. Los selectores aceptan tipos registrados, por ejemplo `@e[type=my_plugin:wisp]`. Una clave conservada con el mismo nombre que un campo de datos personalizado proporciona su valor si coincide con su códec.

## Tipos de entidad personalizados {#custom-entity-types}

Un tipo de entidad que un plugin [registra](registries.md) se genera con `entity_spawn`, y con `/summon` cuando es `summonable`. Su entidad tiene una posición, una rotación, etiquetas y lo demás que tiene toda entidad, con el tamaño del tipo, que puede ser 0 por 0. Todavía no se mueve por sí sola. Al guardarse, conserva cada clave que el servidor no lee, como las del propio plugin. Una guardada cuyo plugin no está cargado se descarta al cargarse su chunk, como vanilla descarta una entidad de un tipo que no conoce.

Un cliente que conoce el tipo personalizado por su [remapeo](raw-packets.md#registry-remapping) recibe ese tipo. Los demás reciben el `template` de vanilla en `add_entity`, o no reciben la entidad si se omite. Sin `modded_clients`, `width`, `height` y `eye_height` deben coincidir con los de la plantilla o el registro devuelve `bad_argument`. Cada ranura de `data` dentro de la plantilla debe usar el mismo serializador en ese índice; las ranuras que la exceden no se envían a clientes de vanilla. Los guardados conservan el ID personalizado.

Referencia (en inglés): [entidad](../../../../../docs/plugins/api/entity.md).
