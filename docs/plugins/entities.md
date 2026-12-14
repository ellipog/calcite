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

The host finds players' entities through `player_entity`, and mobs only in a [mob AI provider's](providers.md#mob-ai) calls. Besides `entity_snapshot`, those calls also have `entities_in_box`, and `act` has `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect` and `entity_remove_effect` for its own mob. The rest return `unsupported`.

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

It fails with `stale_handle` for an entity it can't find, and `out_of_region` for one in another region. A mob's handle outside mob AI calls returns `unsupported`.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `entity_snapshot(entity)` | Reads the entity, as above. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | A snapshot of every entity whose position is in a `BlockBox`, in a fixed order: players, then mobs as they were when the tick's `sense` calls began. Only in mob AI calls. | `unsupported` elsewhere. |
| `entity_spawn(world, kind, at, nbt)` | Spawns an entity, as `/summon` does, and returns it. `nbt` is extra entity NBT, or empty. Needs `world_write`. | `unsupported`. |
| `entity_remove(entity)` | Removes the entity without killing it, so it drops nothing. Needs `world_write`. | `unsupported`. |
| `entity_teleport(entity, to)` | Moves the entity to a `Location`, handing it over to another region if the destination is there. Needs `world_write`. | `unsupported`. |
| `entity_set_velocity(entity, velocity)` | Sets the motion, in blocks per tick. Needs `world_write`. Only for the acting mob in a mob AI provider's `act`, applied with its other orders. | `wrong_phase` in `sense`, `denied` for another entity and `unsupported` outside mob AI calls. |
| `entity_damage(entity, amount, source, attacker)` | Damages the entity by vanilla's rules and any combat provider, as `/damage` does. `source` is a damage type, `attacker` a mob or none. Needs `world_write`. Only for the acting mob in a mob AI provider's `act`, applied as the call returns, with `attacker` a mob in its region or the mob itself. | `bad_argument` for an amount below 0 or not finite, a `source` that isn't a damage type, or an attacker that is a player or a tame animal or horse with an owner; `stale_handle` or `out_of_region` for the attacker; `wrong_phase` in `sense`, `denied` for another entity and `unsupported` outside mob AI calls. |
| `entity_heal(entity, amount)` | Heals a living entity, up to its maximum health. Needs `world_write`. Only for the acting mob in a mob AI provider's `act`, applied as the call returns. | `bad_argument` for an amount below 0 or not finite; `wrong_phase` in `sense`, `denied` for another entity and `unsupported` outside mob AI calls. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Gives a living entity a mob effect for `duration` ticks (-1 for ever), as `/effect give` does. `flags`: 1 ambient, 2 show particles, 4 show icon. Needs `world_write`. Only for the acting mob in a mob AI provider's `act`, applied as the call returns. | `bad_argument` for an `effect` that isn't a mob effect, a `duration` of 0 or below -1, an `amplifier` outside 0 to 255 or other `flags` bits; `wrong_phase` in `sense`, `denied` for another entity and `unsupported` outside mob AI calls. |
| `entity_remove_effect(entity, effect)` | Takes a mob effect off a living entity. Needs `world_write`. Only for the acting mob in a mob AI provider's `act`, applied as the call returns. | `bad_argument` for an `effect` that isn't a mob effect; `wrong_phase` in `sense`, `denied` for another entity and `unsupported` outside mob AI calls. |
| `entity_nbt_read(entity)` | The entity's NBT, as `/data get entity` shows it. | `unsupported`. |
| `entity_nbt_merge(entity, nbt)` | Merges NBT into the entity, as `/data merge entity` does. Needs `world_write`. | `unsupported`. |

Not in the host yet: `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_nbt_read`, `entity_nbt_merge`. They return `unsupported`.

Reference: [entity](api/entity.md).
