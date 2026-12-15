---
title: Entities
description: The calcite_v1 functions in the entity group.
---

# Entities

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Entities by handle, and entity snapshots in bulk.

## entity_snapshot

An entity's position, motion, health and flags. Players are served everywhere. Mobs are served in `mob_ai` calls: the acting mob as it is now, others as they were when the tick's `sense` calls began; and in `combat` calls, as the `combat` provider says. A mob's handle outside those returns `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |

Resultado: [`layout:EntitySnapshot`](types.md#entitysnapshot). The snapshot.

## entity_spawn

Spawns an entity, as `/summon` does, once the call returns. It takes its ID and UUID in the call, in the order `/summon` would, and an ender dragon's parts take the next ones; a mount or rider `/summon` adds with it, such as a spider jockey's, takes its own after the call's other spawns. Only in a command's call: elsewhere it returns `wrong_phase`. Returns `out_of_region` for another world or a position outside the calling region, `wrong_scope` in a global command's call, and `denied` for a type that can't be summoned or, on peaceful, one `/summon` refuses there. A call that faults spawns nothing.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `kind` | [`handle:registry_entry`](README.md#handles) | The entity type, vanilla or custom, one that can be summoned. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where, in this region. |
| `nbt` | `bytes` | Extra entity NBT, or empty. |

Resultado: [`handle:entity`](README.md#handles). The new entity.

## entity_remove

Removes an entity without killing it, dropping nothing.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |

Devuelve 0 si la operación se completa correctamente.

## entity_teleport

Asks to teleport an entity, handed over at the barrier when it leaves the region.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `to` | [`layout:Location`](types.md#location) | Where to. |

Devuelve 0 si la operación se completa correctamente.

## entity_set_velocity

Sets an entity's velocity. Served in `mob_ai`'s `act`, and a goal's `start`, `stop` and `tick`, for the acting mob, applied with its other orders before it moves. Returns `wrong_phase` in `sense`, `can_use` and `can_continue`, `denied` for another entity and `unsupported` elsewhere.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Blocks per tick, each component finite and at most 10 either way. |

Devuelve 0 si la operación se completa correctamente.

## entity_damage

Damages an entity, running vanilla's damage rules and any combat provider. Served in `mob_ai`'s `act` for the acting mob, applied as the call returns, as `/damage` deals it. No player is credited with the damage, so an attacker that is a player, or a tame animal or horse with an owner, returns `bad_argument`. A mob a player hurt in the last 100 ticks still counts as that player's kill, as with `/damage` in vanilla. Returns `wrong_phase` in `sense` and in `goal`, `denied` for another entity and `unsupported` elsewhere.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `amount` | `f32` | The damage, before armor: finite and at least 0. |
| `source` | [`handle:registry_entry`](README.md#handles) | The damage type. |
| `attacker` | [`handle:entity`](README.md#handles) | The attacking mob, in this region, or null: not a player, nor a tame animal or horse with an owner. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## entity_heal

Heals a living entity, capped at its maximum health. Served in `mob_ai`'s `act` for the acting mob, applied as the call returns. Returns `wrong_phase` in `sense` and in `goal`, `denied` for another entity and `unsupported` elsewhere.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `amount` | `f32` | Health points, finite and at least 0. |

Devuelve 0 si la operación se completa correctamente.

## entity_add_effect

Gives a living entity a mob effect. Served in `mob_ai`'s `act` for the acting mob, applied as the call returns, as `/effect give` gives it. Returns `wrong_phase` in `sense` and in `goal`, `denied` for another entity and `unsupported` elsewhere.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `effect` | [`handle:registry_entry`](README.md#handles) | The mob effect. |
| `duration` | `i32` | Ticks, at least 1, or -1 for infinite. |
| `amplifier` | `i32` | The level minus one, from 0 to 255. |
| `flags` | `u32` | Bits: 1 ambient, 2 show particles, 4 show icon. No other bits. |

Devuelve 0 si la operación se completa correctamente.

## entity_nbt_read

An entity's full NBT, as `/data get entity` shows it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |

Resultado: `bytes`. The NBT compound.

## entity_nbt_merge

Merges NBT into an entity, as `/data merge entity` does.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `nbt` | `bytes` | The NBT compound to merge. |

Devuelve 0 si la operación se completa correctamente.

## entities_in_box

Snapshots of every entity whose position is in a box, in one call. Served in `mob_ai` calls: players first, then mobs in tick order, as they were before any entity moved this tick, when the `sense` calls began; and in `combat` calls, as the `combat` provider says. Elsewhere it returns `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | The box, in this region. |

Resultado: [`layouts:EntitySnapshot`](types.md#entitysnapshot). One snapshot per entity, in a fixed order.

## mob_navigate

Orders the acting mob in `mob_ai`'s `act`, or a goal's `start`, `stop` or `tick`, to walk to a point, as a goal's `moveTo` does: its navigation finds the path and moves it. Returns `wrong_phase` in `sense`, `can_use` and `can_continue`, and `denied` elsewhere or for another mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The acting mob. |
| `to` | [`layout:Vec3`](types.md#vec3) | Where to: finite, within 30,000,000 blocks across, and with y between -4,096 and 4,096. |
| `speed` | `f64` | Its speed modifier, finite and between 0 and 10 inclusive. 1 is its normal walking speed. |

Devuelve 0 si la operación se completa correctamente.

## mob_stop

Orders the acting mob in `mob_ai`'s `act`, or a goal's `start`, `stop` or `tick`, to drop its path. Returns `wrong_phase` in `sense`, `can_use` and `can_continue`, and `denied` elsewhere or for another mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The acting mob. |

Devuelve 0 si la operación se completa correctamente.

## mob_look_at

Orders the acting mob in `mob_ai`'s `act`, or a goal's `start`, `stop` or `tick`, to turn its head toward a point at its usual speed. Returns `wrong_phase` in `sense`, `can_use` and `can_continue`, and `denied` elsewhere or for another mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The acting mob. |
| `at` | [`layout:Vec3`](types.md#vec3) | The point: finite, within 30,000,000 blocks across and 20,000,000 up or down. |

Devuelve 0 si la operación se completa correctamente.

## mob_set_target

Orders the acting mob in `mob_ai`'s `act`, or a goal's `start`, `stop` or `tick`, to take up a target, as a target goal does, or to drop the one it has. A target it can't attack leaves it with none: a dead entity, a player in creative or spectator mode, a ghast, one an iron golem won't attack, or a tame mob's owner. A mob with an owner takes up only what a tame wolf would for its owner: not its owner, a creeper, a ghast, a tame wolf with the same owner, any other tame animal or tamed horse, or a player its owner can't harm, and no player while its owner is offline. A target it may not take still returns `ok`, and leaves it with no target. A creeper ordered to take a goat keeps the target it had, as in vanilla. Returns `wrong_phase` in `sense`, `can_use` and `can_continue`, and `denied` elsewhere or for another mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The acting mob. |
| `target` | [`handle:entity`](README.md#handles) | A mob or player in this region other than the acting mob, or null for none. Puede ser un identificador nulo. |

Devuelve 0 si la operación se completa correctamente.

## mob_attack

Orders the acting mob in `mob_ai`'s `act`, or a goal's `start`, `stop` or `tick`, to hit an entity, as a melee goal does: when it thinks, if the entity is within its reach and in its sight, it swings and deals its attack. An entity `mob_set_target` would leave it without, such as a dead one or a player in creative mode, isn't hit, nor is one out of reach or sight, and the call still returns `ok`. Nothing paces the hits, so the plugin sets the cooldown. A mob with an owner hits only what `mob_set_target` would let it take up, and a tame wolf whose type a plugin claims gives its owner nothing for what it deals. A mob with an attack damage but no melee attack in vanilla, such as a guardian, an evoker, an illusioner, a witch, a wither, a parrot or a rabbit, strikes for that damage, and a slime or magma cube for its size; a creeper swings and deals nothing. Returns `unsupported` for a mob whose type has no attack damage, such as a cow or a horse, and for a tiny slime, which hurts nothing, `wrong_phase` in `sense`, `can_use` and `can_continue`, and `denied` elsewhere or for another mob.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The acting mob. |
| `target` | [`handle:entity`](README.md#handles) | A mob or player in this region other than the acting mob. |

Devuelve 0 si la operación se completa correctamente.

## entity_remove_effect

Takes a mob effect off a living entity. Served in `mob_ai`'s `act` for the acting mob, applied as the call returns. Returns `wrong_phase` in `sense` and in `goal`, `denied` for another entity and `unsupported` elsewhere.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | The entity, in this region. |
| `effect` | [`handle:registry_entry`](README.md#handles) | The mob effect. |

Devuelve 0 si la operación se completa correctamente.
