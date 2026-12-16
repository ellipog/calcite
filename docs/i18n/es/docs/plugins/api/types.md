---
title: Types
description: The calcite_v1 enums and the layouts of its bulk records.
---

# Types

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

## Enums {#enums}

Enums cross the ABI as `u32`. A flags enum is a bit set of its values.

### LogLevel

How severe a log line is.

| Value | Number | Means |
| --- | --- | --- |
| `trace` | 0 | Detail for tracing a problem. |
| `debug` | 1 | Detail for debugging. |
| `info` | 2 | Normal operation. |
| `warn` | 3 | Something the operator should look at. |
| `error` | 4 | Something failed. |

### GameMode

A player's game mode.

| Value | Number | Means |
| --- | --- | --- |
| `survival` | 0 | Survival. |
| `creative` | 1 | Creative. |
| `adventure` | 2 | Adventure. |
| `spectator` | 3 | Spectator. |

### Registry

The registries a namespaced ID is resolved in or registered into.

| Value | Number | Means |
| --- | --- | --- |
| `block` | 0 | Blocks. |
| `item` | 1 | Items. |
| `entity_type` | 2 | Entity types. |
| `block_entity_type` | 3 | Block entity types. |
| `fluid` | 4 | Fluids. |
| `biome` | 5 | Biomes. |
| `dimension_type` | 6 | Dimension types. |
| `sound_event` | 7 | Sound events. |
| `particle_type` | 8 | Particle types. |
| `mob_effect` | 9 | Mob effects. |
| `enchantment` | 10 | Enchantments. |
| `data_component_type` | 11 | Data component types, with their wire and NBT codecs. |
| `menu` | 12 | Menu (screen) types. |
| `recipe_type` | 13 | Recipe types. |
| `recipe_serializer` | 14 | Recipe serializers. |
| `command_argument_type` | 15 | Command argument types. |
| `damage_type` | 16 | Damage types. |
| `potion` | 17 | Potions. |
| `attribute` | 18 | Entity attributes. |
| `game_event` | 19 | Game events, such as sculk vibrations. |
| `density_function` | 20 | Worldgen density functions. |
| `structure` | 21 | Worldgen structures. |
| `loot_table` | 22 | Loot tables. |
| `dimension` | 23 | Dimensions (level stems). |
| `villager_profession` | 24 | Villager professions. |

### Heightmap

Vanilla's heightmap types.

| Value | Number | Means |
| --- | --- | --- |
| `world_surface_wg` | 0 | The highest non-air block, during generation. |
| `world_surface` | 1 | The highest non-air block. |
| `ocean_floor_wg` | 2 | The highest motion-blocking block, during generation. |
| `ocean_floor` | 3 | The highest motion-blocking block. |
| `motion_blocking` | 4 | The highest block that blocks motion or holds a fluid. |
| `motion_blocking_no_leaves` | 5 | As `motion_blocking`, leaving out leaves. |

### BlockUpdate

How a block change is applied, as vanilla's `setBlock` flags. The usual value is `neighbors` plus `clients`. A bit set.

| Value | Number | Means |
| --- | --- | --- |
| `neighbors` | 1 | Update neighboring blocks. |
| `clients` | 2 | Send the change to clients. |
| `invisible` | 4 | Don't re-render on clients. |
| `immediate` | 8 | Re-render on clients at once. |
| `known_shape` | 16 | Skip neighbor shape updates. |
| `suppress_drops` | 32 | Drop nothing from a block that is replaced. |
| `move_by_piston` | 64 | The block is being moved by a piston. |
| `skip_shape_update_on_wire` | 128 | Skip redstone wire's shape updates around the block. |
| `skip_block_entity_sideeffects` | 256 | The block entity taken away does nothing as it goes: a container doesn't drop what it holds. |
| `skip_on_place` | 512 | Don't run the new block's `onPlace`. |

### Priority

When a handler runs among others for the same event or packet. Within a priority, dependencies run first, then plugins in ID order.

| Value | Number | Means |
| --- | --- | --- |
| `early` | 0 | First. Can change and cancel the outcome. |
| `normal` | 1 | The default. Can change and cancel the outcome. |
| `late` | 2 | After `normal`. Can change and cancel the outcome. |
| `observe` | 3 | Last, seeing the final outcome. Can't change it. |

### PermissionDefault

Who has a permission node when no permission provider says otherwise.

| Value | Number | Means |
| --- | --- | --- |
| `everyone` | 0 | Every player. |
| `op_level_1` | 1 | Operators of level 1 and up. |
| `op_level_2` | 2 | Operators of level 2 and up. |
| `op_level_3` | 3 | Operators of level 3 and up. |
| `op_level_4` | 4 | Operators of level 4. |
| `nobody` | 5 | No one, until granted. |

### DataOwner

What a stored record belongs to and moves with (D36).

| Value | Number | Means |
| --- | --- | --- |
| `global` | 0 | The plugin's global instance. The key is 0. |
| `player` | 1 | A player, by player handle, stored by UUID. |
| `entity` | 2 | An entity, by entity handle, stored by UUID. |
| `chunk` | 3 | A chunk, by chunk handle, moving through region splits and merges. |
| `world` | 4 | A world, by world handle. |

### Lifetime

How long a stored record lasts.

| Value | Number | Means |
| --- | --- | --- |
| `saved` | 0 | Saved beside the world with autosaves, at shutdown and in the rescue journal. |
| `session` | 1 | Kept in memory until its owner goes away or the server stops, and carried through hot restarts. |

### TaskOwner

What a scheduled task follows. It runs in whichever region its owner is in when it fires.

| Value | Number | Means |
| --- | --- | --- |
| `global` | 0 | The global instance. The key is 0. |
| `player` | 1 | A player, dropped when they log out. |
| `entity` | 2 | An entity, dropped when it is removed. |
| `chunk` | 3 | A chunk, dropped when it unloads. |

### MessageTarget

Where a message goes. Messages are delivered at the barrier, in ascending sender ID then send order (D50).

| Value | Number | Means |
| --- | --- | --- |
| `global` | 0 | The plugin's global instance. The key is 0. |
| `player` | 1 | The region holding a player. |
| `entity` | 2 | The region holding an entity. |
| `chunk` | 3 | The region holding a chunk. |

### ProviderMode

How a provider claims a game system.

| Value | Number | Means |
| --- | --- | --- |
| `wrap` | 0 | Runs around the next provider, which it can call with `provider_call_next`. Wraps compose in priority order. |
| `replace` | 1 | Replaces the system for its target outright. One plugin wins each target, and a conflict is logged and told to operators in chat. |

### WorldOpenState

Estado de la apertura de un mundo dinámico en la última barrera de tick.

| Value | Number | Means |
| --- | --- | --- |
| `pending` | 0 | Todavía no se ha publicado. |
| `ready` | 1 | Publicado y disponible. |
| `failed` | 2 | El mundo no se abrió. |

### VirtualKind

The kinds of packet-only objects.

| Value | Number | Means |
| --- | --- | --- |
| `fake_block` | 0 | Blocks shown in place of the real ones. |
| `fake_entity` | 1 | An entity, including display entities, that exists only in packets. |
| `hologram` | 2 | Lines of text floating at a position. |
| `boss_bar` | 3 | A boss bar. |
| `scoreboard` | 4 | Un objetivo de la barra lateral o un equipo mostrado sin modificar el marcador del mundo. |
| `tab_list` | 5 | Una entrada sintética en la lista de la tecla Tab del jugador. |
| `dialog` | 6 | A dialog screen. |
| `camera` | 7 | A camera position the player sees from. |
| `world_border` | 8 | A world border shown to the player alone. |

### FileOp

What an async file operation does, inside the plugin's own folder.

| Value | Number | Means |
| --- | --- | --- |
| `read` | 0 | Reads the whole file. |
| `write` | 1 | Replaces the file atomically. |
| `append` | 2 | Appends to the file. |
| `delete` | 3 | Removes the file. |
| `list` | 4 | Lists a folder's names, one per line. |

### SocketKind

The kinds of async sockets.

| Value | Number | Means |
| --- | --- | --- |
| `tcp` | 0 | A TCP connection. |
| `udp` | 1 | A UDP socket. |
| `websocket` | 2 | A WebSocket connection. |

### ProtocolState

The protocol's connection states.

| Value | Number | Means |
| --- | --- | --- |
| `handshake` | 0 | The handshake. |
| `status` | 1 | Status pings. |
| `login` | 2 | Login. |
| `configuration` | 3 | Configuration. |
| `play` | 4 | Play. |

### Direction

Which way a packet travels.

| Value | Number | Means |
| --- | --- | --- |
| `serverbound` | 0 | From the client to the server. |
| `clientbound` | 1 | From the server to the client. |

### CallKind

Why the host calls a plugin's `calcite_v1_on_call`. The input, if any, is read with `invocation_input`.

| Value | Number | Means |
| --- | --- | --- |
| `event` | 0 | An event. The target is the event ID. Only when this plugin subscribes to the same event at multiple priorities, the high 32 bits hold the priority plus one. The input is an NBT compound of event fields. |
| `command` | 1 | A command. The target is the command handle and the input its arguments as an NBT compound. |
| `task` | 2 | A task fired. The target is the callback number given to `task_schedule` and the input its captures. |
| `message` | 3 | A message arrived. The target is its channel and the input its payload. |
| `provider` | 4 | A provider operation. The target is the provider handle, or for `mob_ai`'s `goal` op the handle `goal_add` gave; the operation and input are as the provider's op says. |
| `service` | 5 | Another plugin called an exported service. The target is the service handle. The input is the function index as a little-endian u32, the calling plugin's ID as a length byte and that many bytes, then the caller's input. A service checks the caller's ID before it acts for it. |
| `async` | 6 | An async operation completed. The target is the callback number; read the result with `async_result`. |
| `packet` | 7 | An intercepted packet. The target is the subscription handle; read it with `packet_read`. |
| `config_task` | 8 | A configuration task step. The target is the task handle. At start, input is the client's NUL-separated channel list (possibly empty). On reply it is the channel as a protocol string followed by the payload. |
| `reload` | 9 | The plugin was reloaded live, after its new version's `calcite_v1_on_load` succeeded and it took over. The target is 0 and the input the version it replaced, as UTF-8. |
| `rpc` | 10 | A management server client called a method registered with `rpc_register`. The target is the method handle and the input the request's `params` as JSON text, empty when it has none. The result, set with `invocation_output`, is JSON text, and none answers `null`. A negative status answers error -32603, with the output text, at most 1 KiB, as its `data`, and isn't a fault, as a service's failure isn't; a panic or a budget stop answers it with no `data`. |
| `callback` | 11 | A custom block's or entity type's callback, one its `callbacks` names, called on the plugin that registered the type. The target is the type's registry entry handle. The input is the callback's bit, a `BlockCallback` or `EntityCallback`, as a little-endian u32, then the layout that callback names. It runs on the tick thread, in the block's or entity's region, on the tick budget: `use`, `break` and `interact` as the player acts, an entity's `tick` as its turn ends, and a block's `neighbor`, `place`, `tick` and `random_tick` as the step that brought them about ends, in the order they were brought about. It can read the blocks of its region with `block_get`, `blocks_read` and `world_top_y`. The answer is empty, or for `use` and `interact` one byte, 1 when the plugin handled it and the template's own doesn't run, or for `neighbor`, `tick`, `random_tick` and `place` a little-endian u32 delay of 1 to 72000 ticks, which schedules a tick at the block's position when the block there is still that state. Any other answer is a failure, and a call that fails does nothing more. |
| `dialog` | 12 | La primera respuesta válida del jugador a un diálogo virtual. Solo se envía a su propietario con el presupuesto del cliente. El destino es el identificador del objeto virtual. La entrada es un compuesto NBT con player (identificador Long del jugador), button (Int con índice desde cero) y fields (compuesto de cadenas no confiables). Devuelve un estado, no un paquete. |

### BlockCallback

A custom block's callbacks, a bit each, as its definition's `callbacks` names them: which of vanilla's block methods its plugin handles for it.

| Value | Number | Means |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`: a block beside it changed. After the template's own, while the block is still that state. Input `BlockNeighborCall`. |
| `tick` | 2 | `tick`: a tick scheduled at its position ran. After the template's own. Input `BlockTickCall`. |
| `random_tick` | 4 | `randomTick`: it got a random tick. Its states tick randomly. After the template's own. Input `BlockTickCall`. |
| `use` | 8 | `useWithoutItem` and `useItemOn`: a player used it. Before the template's own. Input `BlockUseCall`. |
| `break` | 16 | `playerDestroy`: a player broke it. After the template's own. Input `BlockBreakCall`. |
| `place` | 32 | `onPlace`: it was placed. After the template's own. Input `BlockPlaceCall`. |

### EntityCallback

A custom entity type's callbacks, a bit each, as its definition's `callbacks` names them.

| Value | Number | Means |
| --- | --- | --- |
| `tick` | 1 | Its tick, after the template's own. Input `EntityTickCall`. |
| `physics` | 2 | Its movement and physics. Input `EntityPhysicsCall`. Not called yet. |
| `collide` | 4 | Its collision with other entities. Input `EntityCollideCall`. Not called yet. |
| `interact` | 8 | A player's interaction with it, before the template's own. Input `EntityInteractCall`. |
| `hurt` | 16 | Its hurt. Input `EntityHurtCall`. Not called yet. |

### GoalSelector

Which of a mob's goal selectors a goal edit is for.

| Value | Number | Means |
| --- | --- | --- |
| `goals` | 0 | Its goals, `goalSelector`. |
| `targets` | 1 | Its target goals, `targetSelector`. |

### GoalPhase

What a mob's goal selector asks a plugin goal in `mob_ai`'s `goal` op.

| Value | Number | Means |
| --- | --- | --- |
| `can_use` | 0 | Whether it can start, `canUse`. |
| `can_continue` | 1 | Whether it can go on running, `canContinueToUse`. |
| `start` | 2 | It starts, `start`. |
| `stop` | 3 | It stops, `stop`. |
| `tick` | 4 | It runs this tick, `tick`. |

### MoveCause

Why a player moved.

| Value | Number | Means |
| --- | --- | --- |
| `walk` | 0 | The player's own movement. |
| `teleport` | 1 | A teleport. |
| `vehicle` | 2 | A vehicle they ride. |
| `pushed` | 3 | Pushed by an entity, a piston or water. |

### Adoption

How a hot restart carried a player over.

| Value | Number | Means |
| --- | --- | --- |
| `kept` | 0 | Kept in play on the same connection. |
| `reconfigured` | 1 | Kept on the same connection, sent through configuration again. |
| `transferred` | 2 | Sent away by a transfer and back on a new connection. |

### Hand

Which hand an interaction uses.

| Value | Number | Means |
| --- | --- | --- |
| `main` | 0 | The main hand. |
| `off` | 1 | The off hand. |

### Face

A block face.

| Value | Number | Means |
| --- | --- | --- |
| `down` | 0 | -Y. |
| `up` | 1 | +Y. |
| `north` | 2 | -Z. |
| `south` | 3 | +Z. |
| `west` | 4 | -X. |
| `east` | 5 | +X. |

### ClickAction

What an inventory click does, as vanilla's click types.

| Value | Number | Means |
| --- | --- | --- |
| `pickup` | 0 | Pick up or put down. |
| `quick_move` | 1 | Shift-click. |
| `swap` | 2 | Swap with a hotbar slot or the off hand. |
| `clone` | 3 | Middle-click clone, in creative mode. |
| `throw` | 4 | Drop. |
| `quick_craft` | 5 | Drag across slots. |
| `pickup_all` | 6 | Double-click to collect. |

### SpawnReason

Why an entity spawned.

| Value | Number | Means |
| --- | --- | --- |
| `natural` | 0 | Natural spawning. |
| `spawner` | 1 | A spawner or trial spawner. |
| `spawn_egg` | 2 | A spawn egg. |
| `breeding` | 3 | Breeding. |
| `command` | 4 | A command. |
| `plugin` | 5 | A plugin. |
| `chunk_generation` | 6 | Chunk generation. |
| `structure` | 7 | A structure. |
| `conversion` | 8 | Another entity converting, such as a zombie villager curing. |
| `other` | 9 | Anything else. |

### WorldgenStage

The chunk generation stages a worldgen provider can replace or wrap.

| Value | Number | Means |
| --- | --- | --- |
| `structure_starts` | 0 | Places structure starts. |
| `biomes` | 1 | Fills the biome buffers. |
| `terrain` | 2 | Fills the block-state buffers with the base terrain. |
| `surface_and_carvers` | 3 | Aplica las reglas de superficie combinadas y excava cuevas y cañones. El valor 4 no representa una etapa independiente. |
| `features` | 5 | Places features and structure pieces. |
| `initial_mobs` | 6 | Genera las primeras criaturas del chunk. Un envoltorio puede conservar o suprimir la aparición de criaturas de vanilla y añadir entidades, pero no puede inspeccionar ni modificar las criaturas de vanilla. |

### PathType

What pathfinding makes of a block, vanilla's `PathType`, in its order. Each value's default malus is given in brackets.

| Value | Number | Means |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`, a block a mob can't pass (-1). |
| `open` | 1 | `OPEN`, air or a block it can pass through (0). |
| `walkable` | 2 | `WALKABLE`, an open block it can stand in, over a solid one (0). |
| `walkable_door` | 3 | `WALKABLE_DOOR` (0). |
| `drop_down` | 4 | `DROP_DOWN`, a trapdoor, lily pad or big dripleaf (0). |
| `powder_snow` | 5 | `POWDER_SNOW` (-1). |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`, an open block over powder snow (0). |
| `fence` | 7 | `FENCE`, a fence, wall or shut fence gate (-1). |
| `lava` | 8 | `LAVA` (-1). |
| `water` | 9 | `WATER` (8). |
| `water_border` | 10 | `WATER_BORDER`, an open block beside water (8). |
| `rail` | 11 | `RAIL` (0). |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL` (-1). |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`, an open block beside fire or lava (8). |
| `fire` | 14 | `FIRE`, fire, lava, a magma block, a lava cauldron or a lit campfire (16). |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`, an open block beside a damaging one (8). |
| `damaging` | 16 | `DAMAGING`, a cactus or sweet berry bush (-1). |
| `door_open` | 17 | `DOOR_OPEN` (0). |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`, a shut door opened by hand (-1). |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`, a shut door that isn't (-1). |
| `breach` | 20 | `BREACH`, air over water that a dolphin may leap through (4). |
| `leaves` | 21 | `LEAVES` (-1). |
| `sticky` | 22 | `STICKY`, a honey block (8). |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`, cocoa (0). |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`, a wither rose or pointed dripstone (0). |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`, an open block over a drop-down one (0). |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER` (4). |

### HitCooldown

What a hit does against its victim's damage cooldown, the answer of `combat`'s `invulnerability` op.

| Value | Number | Means |
| --- | --- | --- |
| `ignore` | 0 | Nothing: the hit is dropped. |
| `excess` | 1 | Only the damage past the hit that began the cooldown, with no knockback, hurt animation or new cooldown. |
| `full` | 2 | All of it, with knockback and the hurt animation, starting a new cooldown. |

### KnockbackKind

What pushes a victim, in `combat`'s `knockback` op.

| Value | Number | Means |
| --- | --- | --- |
| `hurt` | 0 | A hurt's own knockback, 0.4 back from where the damage came from or along a projectile's way, as a spear's stab gives too. |
| `attack` | 1 | A melee attack's extra knockback, from the attacker's `attack_knockback`, its weapon or its sprint, or a goat's ram or a nautilus's charge. |
| `sweep` | 2 | A sweep attack's push of each entity it sweeps. |
| `shield` | 3 | The push a player takes from a hit their shield blocks part of. |
| `projectile` | 4 | An arrow's or trident's knockback from its weapon. |
| `explosion` | 5 | An explosion's push. |

### BlockRuleAction

What a block does in place of its own code, the `action` of a `BlockRuleAnswer`.

| Value | Number | Means |
| --- | --- | --- |
| `vanilla` | 0 | Its own code runs, as with no claim. |
| `keep` | 1 | Nothing runs, and the block stays as it is. |
| `set` | 2 | The block becomes the answer's state, and nothing else runs. |

## Layouts {#layouts}

Layouts are fixed little-endian records, the same in C, Calx and WASM. Offsets and sizes are in bytes.

### Uuid

A UUID as its two halves, as Java's `UUID` holds it. 16 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | The most significant 64 bits. |
| `least` | `u64` | 8 | The least significant 64 bits. |

### BlockPos

A block position. 12 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

A position or vector. 24 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

A world, a position and a rotation. 40 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, in degrees. |
| `pitch` | `f32` | 36 | Pitch, in degrees. |

### BlockBox

A box of blocks, both corners inclusive. Bulk block buffers hold one `u32` state per block, in Y, then Z, then X order. 24 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | The lowest X. |
| `min_y` | `i32` | 4 | The lowest Y. |
| `min_z` | `i32` | 8 | The lowest Z. |
| `max_x` | `i32` | 12 | The highest X. |
| `max_y` | `i32` | 16 | The highest Y. |
| `max_z` | `i32` | 20 | The highest Z. |

### EntitySnapshot

An entity as it was when the call was made. 96 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `kind` | `u64` | 8 | The entity type's `registry_entry` handle. |
| `uuid_most` | `u64` | 16 | The most significant half of its UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of its UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Velocity along X, in blocks per tick. |
| `vy` | `f64` | 64 | Velocity along Y, in blocks per tick. |
| `vz` | `f64` | 72 | Velocity along Z, in blocks per tick. |
| `yaw` | `f32` | 80 | Yaw, in degrees. |
| `pitch` | `f32` | 84 | Pitch, in degrees. |
| `health` | `f32` | 88 | Health, or 0 for an entity that isn't living. |
| `flags` | `u32` | 92 | Bits: 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

### PlayerInfo

A player in the directory, as of the start of the tick. 88 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | The player's handle. |
| `world` | `u64` | 8 | The world they're in. |
| `uuid_most` | `u64` | 16 | The most significant half of their UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of their UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Their `GameMode`. |
| `ping_ms` | `u32` | 60 | Their latency, in milliseconds. |
| `name_len` | `u32` | 64 | How many bytes of `name` are used. |
| `name` | `u8[16]` | 68 | Empty if the name does not fit in 16 ASCII bytes. Use `player_name` for the full name. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

A 16x16x16 chunk section in bulk: runtime block-state IDs and biome indexes, as they cross the ABI once per section. 16648 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Block-state IDs, at index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biome runtime IDs per 4x4x4 cell, at index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | How many states aren't air. The host recounts it on write. |
| `reserved` | `u32` | 16644 | Zero. |

### StageInfo

The chunk stage a worldgen invocation works on. 40 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `dimension` | `u64` | 8 | The dimension type's `registry_entry` handle. |
| `chunk_x` | `i32` | 16 | The chunk's X. |
| `chunk_z` | `i32` | 20 | The chunk's Z. |
| `min_y` | `i32` | 24 | The world's lowest block Y. |
| `height` | `i32` | 28 | The world's height in blocks. |
| `stage` | `u32` | 32 | The `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

A player's abilities, as vanilla keeps them and sends them in its player abilities packet. 12 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 flying, 4 may fly, 8 builds instantly (creative). |
| `fly_speed` | `f32` | 4 | Flying speed; vanilla's default is 0.05. |
| `walk_speed` | `f32` | 8 | Walking speed; vanilla's default is 0.1. |

### BlockTickCall

A custom block's `tick` or `random_tick` callback, after the 4-byte callback bit. 24 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |

### BlockNeighborCall

A custom block's `neighbor` callback, after the 4-byte callback bit. 40 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `source` | `u64` | 24 | The `registry_entry` handle of the block whose change this is, as vanilla's `neighborChanged` gets it. |
| `moved` | `u32` | 32 | 1 where a piston moved it, else 0. |
| `orientation` | `u32` | 36 | The index of the vanilla `Orientation` the update came with, `getIndex`, from 0 to 47, where the world has `redstone_experiments`; else 4294967295, `u32` max. |

### BlockUseCall

A custom block's `use` callback, after the 4-byte callback bit. 72 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `player` | `u64` | 24 | The player's handle. |
| `hand` | `u32` | 32 | 0 for the main hand, 1 for the off hand. |
| `face` | `u32` | 36 | The face clicked: 0 down, 1 up, 2 north, 3 south, 4 west, 5 east. |
| `flags` | `u32` | 40 | Bits: 1 sneaking, 2 an item in that hand. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Where the click hit, X. |
| `hit_y` | `f64` | 56 | Where the click hit, Y. |
| `hit_z` | `f64` | 64 | Where the click hit, Z. |

### BlockBreakCall

A custom block's `break` callback, after the 4-byte callback bit. 32 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The runtime block-state ID it had. |
| `player` | `u64` | 24 | The player's handle. |

### BlockPlaceCall

A custom block's `place` callback, after the 4-byte callback bit. 32 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `old` | `u32` | 24 | The runtime block-state ID it replaced. |
| `moved` | `u32` | 28 | 1 where a piston moved it, else 0. |

### EntityTickCall

A custom entity's `tick` callback, after the 4-byte callback bit. 48 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | How many ticks it has lived, this one included. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

A custom entity's `interact` callback, after the 4-byte callback bit. 56 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `player` | `u64` | 16 | The player's handle. |
| `hand` | `u32` | 24 | 0 for the main hand, 1 for the off hand. |
| `flags` | `u32` | 28 | Bits: 1 the point below is set, 2 sneaking. |
| `x` | `f64` | 32 | Where the player clicked on it, from its position, X. |
| `y` | `f64` | 40 | Where the player clicked on it, from its position, Y. |
| `z` | `f64` | 48 | Where the player clicked on it, from its position, Z. |

### EntityPhysicsCall

A custom entity's `physics` callback, after the 4-byte callback bit. Not called yet. 72 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Motion along X, in blocks per tick. |
| `vy` | `f64` | 48 | Motion along Y, in blocks per tick. |
| `vz` | `f64` | 56 | Motion along Z, in blocks per tick. |
| `flags` | `u32` | 64 | Bits: 1 on ground. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

A custom entity's `collide` callback, after the 4-byte callback bit. Not called yet. 32 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `other` | `u64` | 16 | The other entity's handle. |
| `other_kind` | `u64` | 24 | The other entity's type, its `registry_entry` handle. |

### EntityHurtCall

A custom entity's `hurt` callback, after the 4-byte callback bit. Not called yet. 40 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `damage_type` | `u64` | 16 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 24 | The attacker's handle, or 0 for none. |
| `amount` | `f32` | 32 | The damage. |
| `reserved` | `u32` | 36 | Zero. |

### DamageSource

What a hit's damage came from, as `combat` ops get it. 56 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 8 | The entity it's credited to, `getEntity`, as an entity handle; 0 for none. |
| `direct` | `u64` | 16 | The entity that dealt it, `getDirectEntity`, such as an arrow, as an entity handle; 0 for none. |
| `x` | `f64` | 24 | X of where it came from, `getSourcePosition`, where `flags` has 512. |
| `y` | `f64` | 32 | Y of where it came from. |
| `z` | `f64` | 40 | Z of where it came from. |
| `flags` | `u32` | 48 | Bits, from its damage type's tags: 1 bypasses armor, 2 bypasses effects, 4 bypasses resistance, 8 bypasses enchantments, 16 bypasses the damage cooldown, 32 a projectile, 64 an explosion, 128 no knockback, 256 scales with difficulty; and 512 it has a source position. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

What `combat`'s `damage` op works from: vanilla's inputs to its armor, Resistance, protection and witch reductions, with what vanilla draws for them already drawn. 28 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The damage reaching armor, after the hurt's own changes and the damage cooldown. |
| `armor` | `f32` | 4 | The victim's armor after the hit's wear, its `armor` attribute rounded down, also where the damage bypasses armor. |
| `toughness` | `f32` | 8 | Its `armor_toughness` attribute after the hit's wear. |
| `armor_share` | `f32` | 12 | Where `flags` has 1, the share of the damage armor takes after the weapon's `armor_effectiveness` effects, from 0 to 1, as drawn; vanilla's armor formula applies otherwise. |
| `protection` | `f32` | 16 | The protection its enchanted equipment gives against the damage, as drawn; 0 where vanilla draws none, as where Resistance took all of it. |
| `resistance` | `i32` | 20 | The amplifier of its Resistance effect, -1 for none. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` holds the weapon's armor effectiveness, 2 the victim is a witch, 4 it hurt itself, 8 the damage type is in `#witch_resistant_to`. |

### CooldownIn

What `combat`'s `invulnerability` op works from: a hit and its victim's damage cooldown. 12 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The hit's damage, after the hurt's own changes. |
| `last_hurt` | `f32` | 4 | The damage of the hit that began the cooldown, `lastHurt`. |
| `cooldown` | `i32` | 8 | The ticks of cooldown left, `invulnerableTime`. |

### CooldownOut

What `combat`'s `invulnerability` op answers. 8 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | The `HitCooldown`. |
| `cooldown` | `i32` | 4 | For `full`, the cooldown to start, from 0 to 1200 ticks; vanilla's is 20. Ignored otherwise. |

### KnockbackIn

What `combat`'s `knockback` op works from: vanilla's inputs to its push, with the way vanilla draws for it already drawn. 48 bytes, aligned to 8.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | How hard vanilla pushes before the victim's resistance: 0.4 for `hurt` and `sweep`, the attack's for `attack`, 0.5 for `shield`, six tenths of the weapon's knockback for `projectile`, and for `explosion`, how near its middle the victim is, times how much of the victim it sees, times its knockback multiplier, as a wind charge sets it. |
| `resistance` | `f64` | 8 | What the victim resists of it: its `knockback_resistance` attribute, or for `explosion` its `explosion_knockback_resistance` as the explosion's hurt left it. |
| `x` | `f64` | 16 | X of the way. For `hurt`, `attack`, `sweep` and `shield`, the way across it's pushed back from, as vanilla's `knockback` takes it, not a unit long; for `projectile`, the arrow's motion across; for `explosion`, a unit long away from the middle, or zero. |
| `y` | `f64` | 24 | Y of the way: for `explosion`, else 0. |
| `z` | `f64` | 32 | Z of the way. |
| `kind` | `u32` | 40 | The `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 vanilla drew the way from the victim's random, as it does where the way it was given has `x * x + z * z` under 1.0E-5 and resistance leaves a push. |

### BlockRuleAnswer

What `block_rules`' `neighbor_changed` op answers. 8 bytes, aligned to 4.

| Field | Type | Offset | Means |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | The `BlockRuleAction`. |
| `state` | `u32` | 4 | For `set`, the runtime block-state ID the block becomes. Ignored otherwise. |
