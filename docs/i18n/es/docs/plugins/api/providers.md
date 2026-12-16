---
title: Providers
description: Every replaceable calcite_v1 game system and its ops.
---

# Providers

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

A plugin claims a provider with `provider_claim`, for a target or everything, to wrap or replace it. The host calls its `calcite_v1_on_call` with `CallKind.provider` and the claim's handle; the input starts with the op's ID as a little-endian `u32`, and the plugin sets the output with `invocation_output`. A wrap calls `provider_call_next`; a replacement can call `provider_call_vanilla`. When two plugins replace an exclusive provider's target, the higher priority wins, `plugins/overrides.toml` can say otherwise, and the conflict is logged and told to operators in chat.

## worldgen

Chunk generation for a dimension, whole or by stage, on chunk worker threads. A replacement of one stage leaves the rest to vanilla.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | sí |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Runs one `WorldgenStage` for a chunk. | The op ID. Read the chunk with `worldgen_stage` and its sections with `worldgen_section_read`. | Para `structure_starts`, devuelve con `invocation_output` una lista NBT de compuestos de inicio en el formato de guardado. Un inicio no válido invalida el resultado entero. Las demás etapas no devuelven nada: usa las funciones de generación de mundos para escribir secciones, mapas de altura, entidades y entidades de bloque. |
| `spawn_position` | 1 | Picks the world's spawn position. | The op ID, then the world handle as a little-endian `u64`. | A `BlockPos`. |
| `locate_structure` | 2 | Finds the nearest structure for `/locate`. | The op ID, then an NBT compound: `structure` and `from` as a block position. | A `BlockPos`, or nothing if there's none in range. |

## chunk_storage

Where a world's chunks are kept: in memory for ephemeral worlds, or a custom store. Calls come off the tick, like vanilla's chunk I/O.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | sí |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `load` | 0 | Loads a chunk. | The op ID, then the chunk's X and Z as little-endian `i32`s. | The chunk's NBT as Anvil saves it, or nothing if it doesn't exist. |
| `save` | 1 | Saves a chunk. | The op ID, the chunk's X and Z as little-endian `i32`s, then its NBT. | Nothing. |
| `flush` | 2 | Makes every save so far durable, before the world's save is reported done. | The op ID. | Nothing. |

## mob_ai

A mob type's AI, in two phases so crowded regions can run the first in parallel (CAL-1561). Replacing a goal-driven type, such as `minecraft:zombie`, runs `sense` and `act` in place of its goals each tick; vanilla still moves it, steers its vehicle and runs its sensing. A `wrap` claim runs around the type's AI, and each layer hands its op on with `provider_call_next` or `provider_call_vanilla`, as the Wraps section of the providers guide has it. `*`, types that aren't mobs and brain-driven types such as villagers and piglins return `unsupported`. `[mob_ai]` in `plugins/overrides.toml` picks among plugins claiming one type. `goal` runs the goals plugins add to a type's own with `goal_add`, without a claim.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | sí |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Reads the world without changing it, before any entity moves this tick, for every claimed mob in the region in tick order. May run on several threads at once. `block_get`, `blocks_read` and `world_top_y` read the blocks as they are before any entity moves. Functions that change something return `wrong_phase`; `random_u64` and `random_bytes` draw from a stream seeded from the world seed, the plugin, the mob, the game time and the op, apart from every vanilla random. | The op ID, then the mob's `EntitySnapshot`. | Up to 4 KiB of state, kept by the host and handed to `act` this tick. |
| `act` | 1 | Gives the mob its orders at the start of its own turn, in entity order on the tick thread. `block_get`, `blocks_read` and `world_top_y` read the blocks as they are then, with what the turns before it changed. The orders apply only if the call succeeds, and only the last of each kind counts: the last `mob_navigate` or `mob_stop`, the last `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` and `entity_heal`, and for each effect the last `entity_add_effect` or `entity_remove_effect`. Damage, healing and effects apply as the call returns, in the order of those last calls, and the other orders where its goals would run; once damage kills the mob, none of the rest apply. When no plugin claims the type any more, or another plugin takes it over, its mobs drop the target the plugin gave them; effects it gave stay, as `/effect give` leaves them. Functions that change players or send payloads return `wrong_phase`. A mob whose `sense` failed, was skipped or gave more than 4 KiB, or that died after it, gets no `act` and no orders this tick. | The op ID, the mob's `EntitySnapshot` as it is now, then the state `sense` gave. | Nothing. Steer the mob with `mob_navigate`, `mob_stop`, `mob_look_at` and `entity_set_velocity`, fight with `mob_set_target` and `mob_attack`, and change it with `entity_damage`, `entity_heal`, `entity_add_effect` and `entity_remove_effect`. |
| `goal` | 2 | Runs a goal that `goal_add` added, for one mob, as its goal selector asks it, on the tick thread in the middle of the mob's turn. The target is the goal's handle. `can_use` and `can_continue` only read, as `sense` does: functions that change something return `wrong_phase`. `start`, `stop` and `tick` steer the mob with `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` and `mob_attack`, which apply as the call returns, only the last of each kind; `entity_damage`, `entity_heal`, `entity_add_effect` and `entity_remove_effect` return `wrong_phase`. `block_get`, `blocks_read` and `world_top_y` read the blocks as they are then, and `entities_in_box` and other mobs' handles see the mobs as they were before any entity moved this tick. A call that faults, runs out of time or returns an error answers no in `can_use` and `can_continue` and does nothing in the other phases; a `stop` that doesn't run drops the mob's path and target where the goal holds those controls. A disabled plugin's goals are asked nothing and answer no until they're taken out at the next tick. A type whose AI a plugin's `mob_ai` replaces runs no goals, plugin goals included. Functions that change players or send payloads return `wrong_phase`. | The op ID, the `GoalPhase` as a little-endian `u32`, then the mob's `EntitySnapshot` as it is now. | In `can_use` and `can_continue`, one byte: 1 for yes, anything else for no. Nothing in the other phases. |

## pathfinding

Path searches and node costs for mobs.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Finds a path. | The op ID, the mob's handle as a little-endian `u64`, then the goal as a `BlockPos`. | The path as `BlockPos` records, or nothing if there's none. |
| `node_cost` | 1 | Prices one node of a search. | The op ID, the mob's handle as a little-endian `u64`, then a `BlockPos`. | A little-endian `f32` cost, or negative to block the node. |

## spawning

Natural and special spawners: what spawns where and when.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Picks a chunk's natural spawns for a tick. | The op ID, then an NBT compound: `chunk`, `category` and `caps`. | An NBT list of entities to spawn, each with `type`, `pos` and `nbt`. |
| `special` | 1 | Runs a special spawner. | The op ID, then an NBT compound naming the spawner, such as `phantom` or `wandering_trader`. | An NBT list of entities to spawn. |

## combat

Damage, armor, enchantment, knockback, sweep, shield and invulnerability formulas. A claim's target is the type of the op's subject, `minecraft:player` included, or `*` for every type; a type claim takes the place of the same plugin's `*` claim for that type. Each op runs the subject's chain: the wraps on its type and on `*`, the highest priority first, then the first loaded; then the replacement, among the claims on the type itself that cover the op or else among the `*` claims, which `[combat]` in `plugins/overrides.toml` picks among plugins, a type's pin among the `*` claims where no plugin claims the type itself; then vanilla. A layer hands the op on once, with `provider_call_next` or `provider_call_vanilla` but not both. `provider_claim_ops` limits a claim to some ops. Ops run on the tick thread in the middle of the hit, so they only read: functions that change something return `wrong_phase`, and `service_call` and `event_fire` return `denied`. Entity reads see the subject's level's entities and the online players as the tick began, before its packets, or for a hit in a task between ticks, as an RCON command's, as the task began, or for one that plugins' changes between ticks outside a task bring about, as those changes are applied; not live values: an attacker or direct entity that moved earlier in the tick is read where it was then, and one that isn't a mob or a player, as a projectile, isn't found; an attacker who respawned, changed dimension or joined since is named in the `DamageSource` by the handle they have now, which `entity_snapshot` doesn't know yet and answers `stale_handle` for; and after a reload in the tick, entities are read as the reload ended. Block reads are live at the hit, as goal ops read them. The subject's own `EntitySnapshot` and the `DamageSource` fields are the hit's live inputs. `random_u64` and `random_bytes` draw from a stream seeded from the world seed, the plugin, the op, the subject, the game time and how many `combat` calls came before it at that game time, apart from every vanilla random. Vanilla's own inputs come drawn already, so a chain that hands every op on unchanged gives vanilla's answer for each hit. A call that faults, runs out of time, returns an error or answers out of range gets vanilla's answer for that hit, as does the op where its first plugin was disabled during the tick; where a later layer fails, the layer that handed it the op gets no answer and a status: `service_failed` where it faulted, answered out of range or ran past its own time, `budget_exceeded` where the handing layer's time ran out, `stale_handle` where its plugin was disabled during the tick, or else the error it returned. A mob whose type a claim covers for `damage`, `invulnerability` or `knockback` ticks on the tick thread, never on a worker, so a `*` claim of those keeps every mob there but those of the types its plugin claims apart for none of them. Moving mobs there can order their effects, as the IDs and seeds of drops, differently against mobs in other regions, so packets can differ from a run with no plugin; they're the same on one worker or many and on a replay.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Works out what armor, Resistance, enchantments and a witch's resistance leave of a hit, after the armor's wear. Absorption, health, the combat tracker and statistics follow the answer as vanilla's. | The op ID as a little-endian `u32`, the victim's `EntitySnapshot`, the `DamageSource`, then a `DamageIn`. | The damage left for absorption and health, as a little-endian `f32`, at least 0. Vanilla's applies the reductions `DamageIn` names in its order: armor, Resistance, protection, then a witch's. |
| `attack_strength` | 1 | Works out a melee attack's strength. | The op ID, then an NBT compound: `attacker` and `weapon`. | An NBT compound: `damage`, `sweep` and `critical`. |
| `invulnerability` | 2 | Decides what a hit does against its victim's damage cooldown, before `damage`. `excess` sets `last_hurt` to the hit's damage; `full` sets it too. Spawn protection and other invulnerability that isn't the damage cooldown stay vanilla's and come first. | The op ID as a little-endian `u32`, the victim's `EntitySnapshot`, the `DamageSource`, then a `CooldownIn`. | A `CooldownOut`. Vanilla's, where the damage type doesn't bypass the cooldown and more than 10 ticks of it are left, is `ignore` for damage no more than `last_hurt` and `excess` otherwise; else `full` with 20 ticks. An unknown outcome, `full` with a cooldown outside 0 to 1200 ticks, or `excess` for damage no more than `last_hurt` is out of range. |
| `knockback` | 3 | Works out how a hit or an explosion pushes a living victim, wherever vanilla pushes it, even where its resistance leaves nothing. A player, or a mob a player steers, that an explosion pushes is sent how much the answer changes its velocity, as their client moves them; a player a hit pushes is sent the answer where the hit's hurt sends them their motion, as vanilla's push is. The attacker's own slowdown after its attack stays vanilla's, as do armor stands, a hit's push of a sitting ender dragon, which takes none, or of a sulfur cube holding a block, which follows where it was aimed at, though an explosion pushes both and asks, as an arrow does the sulfur cube, a creaking that can't move, which nothing pushes, players an explosion doesn't push (riding, spectating, or flying in creative), and pushes that aren't knockback, such as a mace smash's push of those around it. | The op ID as a little-endian `u32`, the victim's `EntitySnapshot`, whose velocity and on-ground flag are from before the push, the `DamageSource`, then a `KnockbackIn`. | The victim's new velocity, as a `Vec3`, each component finite and at most 10 either way. Vanilla's, with `p` as `strength` times one less `resistance`: for `hurt`, `attack`, `sweep` and `shield`, the velocity as it was where `p` isn't above 0, else half of it across less the way made a unit long times `p`, and on the ground, half of it up and `p` more, at most 0.4; for `projectile`, with `p` at least 0, the velocity and the way made a unit long times `p` and 0.1 up, where that's anything across; for `explosion`, the velocity and the way times `p`, where that's finite. |

## physics

Entity movement, gravity, drag, fluid pushing and projectile flight.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `move` | 0 | Moves an entity for a tick. | The op ID, then the entity's `EntitySnapshot` and the wanted motion as a `Vec3`. | The motion to apply, as a `Vec3`. |

## block_rules

Block behavior, for vanilla and custom blocks. A claim's target is one block's ID, never `*`; a custom block can be claimed before its plugin registers it, and a target that is no block once every plugin's registries are in claims nothing. Each op runs the block's chain where vanilla's own code for it would run: its wraps, the highest priority first, then the first loaded; then the replacement, which `[block_rules]` in `plugins/overrides.toml` picks among plugins; then vanilla. The claims a tick runs are those of the plugins enabled as it starts, or for a task between ticks, as the task starts. This server runs `neighbor_changed`; claims of the other ops are kept and not called. Vanilla's answer runs nothing in the call, and the block's own code runs once the chain returns, so a chain that hands every op on changes nothing. A call that faults, runs out of time, returns an error or answers out of range gets vanilla's answer.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | A block's neighbor changed: vanilla's `neighborChanged`, for every neighbor update. `set` sets the block as `setBlock` does with flags 3. A custom block's template and then its `neighbor` callback run only for `vanilla`; after `keep` or `set`, neither runs. | The op ID as a little-endian `u32`, then a `BlockNeighborCall`. | A `BlockRuleAnswer`. Vanilla's is `vanilla`. An unknown action, or `set` of a state the server doesn't have, is out of range. |
| `random_tick` | 1 | A block got a random tick. | The op ID, then an NBT compound: `pos` and `state`. | Nothing. |
| `redstone_power` | 2 | La señal débil o directa que un bloque emite por una cara. La reclamación no cambia si el bloque es una fuente de señal o conduce redstone, y nunca se ejecuta durante la generación del mundo. | El ID de operación como `u32` en orden little-endian, seguido de un `BlockPowerCall`. | Un `i32` en orden little-endian de 0 a 15. La respuesta de vanilla lee la señal del propio bloque sin volver a entrar en la cadena. |

## loot

Loot table rolls.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Rolls a loot table. | The op ID, then an NBT compound: `table`, `seed` and the loot context. | An NBT list of item stacks. |

## recipes

Recipe matching and results for crafting, smelting, smithing, stonecutting and custom recipe types.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `match` | 0 | Finds the recipe for some inputs. | The op ID, then an NBT compound: `type` and `inputs`. | An NBT compound: `recipe` and `result`, or nothing for no match. |

## trades

Villager and wandering trader offers.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Makes a trader's new offers. | The op ID, then an NBT compound: `trader`, `profession` and `level`. | An NBT list of offers. |

## auth

Login decisions in place of Mojang's session servers, compatible with proxy forwarding, so offline-mode bridges or custom accounts can log players in.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | sí |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `login` | 0 | A client is logging in. | The op ID, then an NBT compound: `name`, `address` and `forwarded` data. | Nothing. Decide with `auth_complete`, in this call or a later one. |

## permissions

Where permission checks are answered, cached per region for the tick.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | sí |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `check` | 0 | Answers a permission check. | The op ID, the player's handle as a little-endian `u64`, then the node in UTF-8. | One byte: 1 granted, 0 denied, 2 no opinion so the node's default applies. |

## view

What each player is sent: per-player block and entity rewrites, for per-player virtual worlds and disguises.

| ID | Since | Scope | Feature | Exclusive |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | no |

| Op | ID | Does | Input | Output |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Rewrites a chunk before a player is sent it. | The op ID, the player's handle as a little-endian `u64`, then the chunk's X and Z as little-endian `i32`s. | Nothing, or `ChunkSection` records to send in place of the real ones, after a little-endian `i32` lowest section Y. |
| `entity` | 1 | Decides how a player sees an entity. | The op ID, the player's handle, then the entity's handle, as little-endian `u64`s. | One byte: 0 show, 1 hide; then an optional entity type handle to show it as. |
