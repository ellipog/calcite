---
title: Providers
description: The calcite_v1 functions in the provider group.
---

# Providers

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Claiming game systems to wrap or replace, and calling the next provider or vanilla's.

## provider_claim

Claims a game system for a target, to wrap or replace it.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | `provider` | The provider's ID. |
| `target` | `str` | What it covers, such as `minecraft:overworld` or `minecraft:zombie`, or empty for everything. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Wrap or replace. |
| `priority` | `i32` | Higher runs first among wraps, and wins among replacements. |

Resultado: [`handle:provider`](README.md#handles). The claim.

## provider_call_next

Runs the next provider in the chain for the current operation: another plugin's wrap, a replacement, or vanilla's. Once per operation, and in a `combat` op only where `provider_call_vanilla` hasn't run.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net | ninguna | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | The claim the current call is for. |
| `input` | `bytes` | The operation's input, as given or changed. |

Resultado: `bytes`. The operation's output.

## provider_call_vanilla

Runs vanilla's implementation of the current operation, skipping the rest of the chain. Once per operation, and in a `combat` op only where `provider_call_next` hasn't run.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net | ninguna | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | The claim the current call is for. |
| `input` | `bytes` | The operation's input. |

Resultado: `bytes`. The operation's output.

## permission_invalidate

The active permissions provider calls this outside a permission check after a player or group change. On successful return from the callback all command decisions expire, including this tick's, and online players receive fresh trees.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

Devuelve 0 si la operación se completa correctamente.

## goal_remove

Takes a goal out of a goal-driven mob type's goals or target goals, by its vanilla class name, in every mob of the type: those made from now on, and those already loaded from the next tick. The goal keeps its place but never starts, and one running stops at the mob's next full goal tick through its own `stop`. A name no vanilla goal has returns `not_found`. A name the type doesn't add, or adds only in some states, such as `BreakDoorGoal`, which a zombie adds only when it can break doors, is accepted and applies wherever the type adds it, including later, as a weapon or difficulty changes. An edit of a goal that an earlier edit of this plugin or another enabled plugin already covers, at the same priority or with either at -1, returns `conflict`. When the plugin is disabled, its mobs get the goal back at the next tick. A brain-driven type, such as a villager, and a type that isn't a mob return `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | The mob type, such as `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Its goals or its target goals. |
| `goal` | `str` | The goal's class name without its package, such as `RandomStrollGoal`. The skeleton's melee goal is `MeleeAttackGoal`. |
| `priority` | `i32` | The priority the type adds it at, or -1 for every priority. |

Devuelve 0 si la operación se completa correctamente.

## goal_move

Gives a goal of a goal-driven mob type's goals or target goals another priority, by its vanilla class name, in every mob of the type, as `goal_remove` applies. The goal keeps its place in the order the type adds its goals, which is the order the selector asks them in, so moving it onto a priority another goal holds puts it before or after that goal as the type added them. As in vanilla, a goal only takes the controls of a running goal with a greater priority number, so goals of equal priority don't replace each other. Names, conflicts and the result of a disable are as for `goal_remove`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | The mob type, such as `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Its goals or its target goals. |
| `goal` | `str` | The goal's class name without its package, such as `RandomStrollGoal`. |
| `priority` | `i32` | The priority the type adds it at, or -1 for every priority. |
| `to` | `i32` | Its new priority, 0 or more. |

Devuelve 0 si la operación se completa correctamente.

## goal_add

Adds a goal of the plugin's own to a goal-driven mob type's goals or target goals, after those the type adds, in every mob of the type, as `goal_remove` applies. Its selector runs it through `mob_ai`'s `goal` op, with the returned handle as the target; no `mob_ai` claim is needed. Goals that several plugins add to one type come in load order. A type with a plugin goal ticks on the server's thread only, never on worker threads, which costs a server with many of its mobs some tick time. Removing or moving goals doesn't. When the plugin is disabled, the goal is taken out of its mobs at the next tick without a `stop` call; a mob it was running in drops its path and target where the goal held those controls. A brain-driven type, such as a villager, and a type that isn't a mob return `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | The mob type, such as `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Its goals or its target goals. |
| `priority` | `i32` | Its priority, 0 or more. A lower number runs first and takes the controls of a running goal with a greater one. |
| `flags` | `u32` | The controls it takes: 1 move, 2 look, 4 jump, 8 target. Other bits return `bad_argument`. |
| `every_tick` | `bool` | Whether it ticks every tick, `requiresUpdateEveryTick`, else every other tick, as most vanilla goals. |

Resultado: [`handle:provider`](README.md#handles). The goal, the target of its `goal` calls.

## path_malus_set

Sets a mob type's malus for a path type, vanilla's `setPathfindingMalus`, in every mob of the type: those made from now on, and those already loaded from the next tick. The malus holds over the type's own and over any change the mob's goals or navigation make to it later, such as a wolf's water malus while it follows its owner. -1 keeps the mob's paths out of blocks of that type, 0 makes them cost nothing extra, and a greater value adds that much to each step into one. As in vanilla, a place a mob may stand in starts as `blocked` and takes each type in the mob's box whose malus is at least as great, so with a `blocked` malus over 0, places whose types cost less stay `blocked`. A mob keeps a path it has already found until it looks for another. No path search calls the plugin, so searches still run on worker threads. A second malus for the same type and path type, from this plugin or another enabled one, returns `conflict`. When the plugin is disabled, its mobs go back to their type's own maluses at the next tick. A type that isn't a mob returns `unsupported`, as do the mannequin and the ender dragon, which no path search moves.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | The mob type, such as `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | The path type. |
| `malus` | `f32` | Its malus: finite and at least -1. |

Devuelve 0 si la operación se completa correctamente.

## path_block_type_set

Gives a block state, a custom block's included, the path type pathfinding gives it in place of the one its block and the world's `pathfinding` block tags give it, for every mob, from the next tick. A mob keeps a path it has already found until it looks for another. The blocks around it take their types from it as in vanilla, so the open blocks beside a state given `damaging` are `damaging_in_neighbor`. Only the types a block can have of itself are taken: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` and `damage_cautious`. Another type, or a state no block has, returns `bad_argument`. A second type for the same state, from this plugin or another enabled one, returns `conflict`. When the plugin is disabled, the states go back to their own types at the next tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | `u32` | The runtime block-state ID, such as `block_states_register` gives. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | The path type. |

Devuelve 0 si la operación se completa correctamente.

## provider_claim_ops

Limits one of this plugin's `combat` or `block_rules` claims to some of the provider's ops. Its plugin isn't called for the others, which run the rest of the chain as if it weren't there. Without it a claim covers every op. Another provider's claim returns `unsupported`, and one that isn't this plugin's returns `stale_handle`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, solo durante la carga | `providers` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | The claim. |
| `ops` | `u32` | The ops it covers, `1 << op` for each. Zero, or a bit for an op the provider doesn't have, returns `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## storage_claim

Ofrece almacenamiento negociado para un destino con nombre. El host rechaza un destino vacío y los nombres reservados `anvil` y `memory`. Una declaración antigua de `chunk_storage` no puede abrir un mundo fijado a un proveedor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, solo durante la carga | `dynamic_worlds` | `dynamic_worlds` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `target` | `str` | Nombre que un mundo puede seleccionar explícitamente. |
| `format` | `u32` | Versión no nula del formato de almacenamiento registrado en la fijación. |

Resultado: [`handle:provider`](README.md#handles). Declaración que se usa al abrir una instancia de almacenamiento.
