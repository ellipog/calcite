---
title: Entities
description: Reading entities' position, motion and state, and spawning, moving, damaging and changing them.
---

# Entities

A plugin names an entity with an `Entity` handle and reads it as an `EntitySnapshot`. Entity calls run in a region and work on entities in that region.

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

Normal region events, player-following tasks and region commands can query local entities and queue changes with `world_write`. Reads show the current callback's snapshot, not its queued writes. Successful writes apply in order at step end; a fault discards the call's writes. [Mob AI](providers.md#mob-ai) and [combat](providers.md#combat) retain their provider-specific rules.

## Snapshots

`entity_snapshot(entity)` returns an `EntitySnapshot`:

| Field | Holds |
| --- | --- |
| `entity` | The entity's handle. |
| `kind` | The entity type's registry entry, for `id_name`. |
| `uuid_most`, `uuid_least` | The UUID. |
| `x`, `y`, `z` | The position. |
| `vx`, `vy`, `vz` | The motion, in blocks per tick. |
| `yaw`, `pitch` | Which way it faces. |
| `health` | Health, or 0 for an entity that isn't living. |
| `flags` | 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

It fails with `stale_handle` for an entity it can't find, and `out_of_region` for one in another region.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `entity_snapshot(entity)` | Reads the entity, as above. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Players in join order, then non-players in entity ID order. | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | Queues a summon in this region and returns its handle. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | Removes a non-player without killing it or dropping items. | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | Teleports a local entity. A player's teleport out of the region passes through the barrier. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Sets velocity. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | Deals damage under the server's damage rules. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | Heals up to maximum health. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Adds a mob effect. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Removes a mob effect. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | The entity's NBT, as `/data get entity` shows it. | `stale_handle`, `out_of_region`. |
| `entity_nbt_merge(entity, nbt)` | Merges NBT into the entity, as `/data merge entity` does. Needs `world_write`. | `stale_handle`, `out_of_region`, `denied`. |

Reads include player NBT and custom entities’ retained keys. Merges preserve the entity’s UUID and, like the command, cannot change players. Selectors accept registered types, for example `@e[type=my_plugin:wisp]`. A retained key with the same name as a custom data slot supplies that slot’s value if it matches the slot’s codec.

## Custom entity types

An entity type a plugin [registers](registries.md) is spawned by `entity_spawn`, and by `/summon` where it's `summonable`. Its entity has a position, a rotation, tags and the rest every entity has, at the type's size, which can be 0 by 0. It doesn't move by itself yet. Saved, it keeps every key the server doesn't read, such as the plugin's own. A saved one whose plugin isn't loaded is dropped as its chunk loads, as vanilla drops an entity of a type it doesn't know.

A client that knows the custom type through its [remap](raw-packets.md#registry-remapping) receives that type. Other clients see the vanilla `template` in `add_entity`, or no entity if it is omitted. Without `modded_clients`, `width`, `height` and `eye_height` must equal the template's, or registration returns `bad_argument`. A custom `data` slot within the template's layout must use the same serializer at that index; slots beyond the template are not sent to vanilla clients. Saves keep the custom type ID.

Reference: [entity](api/entity.md).
