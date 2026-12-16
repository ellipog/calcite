---
title: Events
description: Every calcite_v1 event, the scopes its handlers run in, and its fields.
---

# Events

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Subscribe once per event and priority with `event_subscribe`. For `CallKind.event`, the callback target is the event ID. If the plugin subscribes to that event at multiple priorities, the low 32 bits still hold the ID and the high 32 bits hold the priority plus one. Within a priority, plugins run in dependency order, then by ID. The SDK runs matching handlers in plugin field order.

The handler reads the fields with `invocation_input`, an NBT compound keyed by field name, changes mutable ones with `event_set_field`, and cancels a cancellable event with `event_cancel`. Cancellation does not stop dispatch. Later handlers can undo it until `observe`, which is read-only.

Field types map to NBT tags: integers, floats and bools to their tags (a bool as a byte), handles to longs, `str` to a string, `text` to a text component, `item` to an item stack compound, `nbt` to a compound, `block_pos` to an int array of 3, `vec3` to a list of 3 doubles, and `list:` to a list. An optional field is left out when it has no value.

## status_ping

A client pinged the server list. Changing the fields changes the reply.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | The pinging connection. |
| `protocol` | `u32` | no | The protocol version the client said it speaks. |
| `motd` | `text` | sí | The message of the day. |
| `online` | `i32` | sí | The player count shown. |
| `max_players` | `i32` | sí | The maximum shown. |
| `version_name` | `str` | sí | The version name shown. |

## pre_auth

A client started logging in, before authentication. Cancelling refuses it with the reason.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | The connection. |
| `name` | `str` | no | The name the client gave. |
| `address` | `str` | no | The client's address, or the forwarded one behind a proxy. |
| `reason` | `text` | sí | Why it's refused, if cancelled. |

## configuration_start

A connection entered the configuration state, after login or when sent back to it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | The connection. |
| `player` | [`handle:player`](README.md#handles) | no | The player. |

## player_join

A player joined and is in the world. A hot restart's carried players get `hot_restart_adopt` in its place.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `message` | `text` | sí | The join message, left out to send none. Optional. |

## player_quit

A player left.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `message` | `text` | sí | The quit message, left out to send none. Optional. |

## player_kick

A player is being kicked. Cancelling keeps them.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `reason` | `text` | sí | The reason they see. |

## player_move_block

A player moved into another block. Listeners are asked only about moves the server accepts. Cancelling makes the server reject the move the way it rejects one itself: the player is corrected back, velocity is zeroed, and what the move already caused before the rejection (support resend, step sounds, game events, jump, fall reset, chunks loaded to check it) stays, as for any rejected move.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `from` | `block_pos` | no | The block they left. |
| `to` | `block_pos` | no | The block they entered. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | no | Why they moved. |

## player_teleport

A player is about to teleport.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `from` | `vec3` | no | Where they are. |
| `to` | `vec3` | sí | Where they're going. |
| `to_world` | [`handle:world`](README.md#handles) | sí | The world they're going to. |

## player_change_world

A player arrived in another world.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `from` | [`handle:world`](README.md#handles) | no | The world they left. |
| `to` | [`handle:world`](README.md#handles) | no | The world they're in now. |

## player_respawn

A player is respawning.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `world` | [`handle:world`](README.md#handles) | sí | The world they respawn in. |
| `at` | `vec3` | sí | Where they respawn. |

## player_chat

A player sent a signed chat message. It can be cancelled or masked with vanilla's filter mask, never altered, so its signature holds (D45).

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `message` | `str` | no | The message. |
| `filter_mask` | `nbt` | sí | Vanilla's filter mask: `type`, and `mask` as a long array for a partial mask. Optional. |

## command_preprocess

A command is about to run, from a player in their region or from the console at the barrier.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player who sent it, left out for the console. Optional. |
| `command` | `str` | sí | The command, without the `/`. |

## player_interact_block

A player used an item on a block, or clicked it with an empty hand.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `pos` | `block_pos` | no | The block. |
| `face` | [`enum:Face`](types.md#face) | no | The face clicked. |
| `hand` | [`enum:Hand`](types.md#hand) | no | The hand used. |
| `item` | `item` | no | The item in that hand, left out if empty. Optional. |

## player_interact_entity

A player used an item on an entity, or clicked it with an empty hand.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `hand` | [`enum:Hand`](types.md#hand) | no | The hand used. |

## block_break

A player broke a block. Cancelling restores it. A break can't be cancelled when the advancement rewards it sets off run something the server can't take back, such as a plugin command or a change to another player: by then the block is gone and the reward function has run, so `event_cancel` returns `denied`. Its `drops` and `xp` can still be changed, except a kind of which some has already spawned, such as a chest's contents or a furnace's XP: `event_set_field` returns `denied` for it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `pos` | `block_pos` | no | The block. |
| `state` | `u32` | no | Its runtime block-state ID. |
| `drops` | `list:item` | sí | What it drops. |
| `xp` | `i32` | sí | The experience it drops. |

## block_place

A player placed a block. Cancelling removes it and gives the item back.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `pos` | `block_pos` | no | Where it was placed. |
| `state` | `u32` | sí | Its runtime block-state ID. |
| `against` | `block_pos` | no | The block it was placed against. |

## item_drop

A player dropped an item. Cancelling keeps it in their inventory.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `item` | `item` | sí | The stack dropped. |

## item_pickup

A player is about to pick up an item entity.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `entity` | [`handle:entity`](README.md#handles) | no | The item entity. |
| `item` | `item` | no | Its stack. |

## item_consumed

A player finished eating or drinking an item. Cancelling keeps the item and gives no effect.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `item` | `item` | no | The stack. |

## inventory_click

A player clicked in an open container or their inventory, a virtual container included.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | The open inventory. |
| `slot` | `i32` | no | The slot, or -999 for outside the window. |
| `button` | `i32` | no | The mouse button or hotbar key. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | no | What the click does. |

## container_open

A player is opening a container.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `pos` | `block_pos` | no | The container's block, left out for one without a block, such as an entity's. Optional. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | The container's inventory. |

## container_close

A player closed a container.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `inventory` | [`handle:inventory`](README.md#handles) | no | The container's inventory. |

## craft_item

A player is taking a crafting result.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `recipe` | `str` | no | The recipe's ID. |
| `result` | `item` | sí | The result. |

## entity_spawn

An entity is about to spawn. Cancelling stops it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | no | Why it spawns. |

## entity_remove

An entity was removed: killed, discarded or despawned.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `reason` | `str` | no | Vanilla's removal reason, such as `killed` or `discarded`. |

## entity_damage

An entity is about to take damage.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `source` | [`handle:registry_entry`](README.md#handles) | no | The damage type. |
| `attacker` | [`handle:entity`](README.md#handles) | no | The attacking entity, if any. Optional. |
| `amount` | `f32` | sí | The damage, before armor. |
| `knockback` | `f64` | sí | The knockback strength. |

## entity_death

Murió una criatura.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `killer` | [`handle:player`](README.md#handles) | no | The player who hurt it in the last 100 ticks, if any. Optional. |
| `weapon` | `item` | no | Una instantánea del arma de quien mató a la criatura, en el momento de su muerte. Optional. |
| `drops` | `list:item` | sí | What it drops. |
| `xp` | `i32` | sí | The experience it drops. |

## entity_heal

A living entity is about to heal.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `amount` | `f32` | sí | Health points. |
| `reason` | `str` | no | Why, such as `regen`, `eating` or `magic`. |

## effect_apply

A living entity is about to get a mob effect.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `effect` | [`handle:registry_entry`](README.md#handles) | no | The mob effect. |
| `duration` | `i32` | sí | Ticks, or -1 for infinite. |
| `amplifier` | `i32` | sí | The level minus one. |

## projectile_hit

A projectile hit an entity or a block. Cancelling lets it pass.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | no | The projectile. |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity hit, if any. Optional. |
| `pos` | `block_pos` | no | The block hit, if any. Optional. |

## explosion

An explosion is about to break blocks and hurt entities.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `center` | `vec3` | no | Its center. |
| `power` | `f32` | sí | Its power. |
| `blocks` | `list:block_pos` | sí | The blocks it breaks. |
| `entities` | [`list:handle:entity`](README.md#handles) | no | The entities it reaches. |

## entity_target

A mob is choosing a new target.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The mob. |
| `target` | [`handle:entity`](README.md#handles) | sí | The new target, left out for none. Optional. |

## portal_use

An entity is about to go through a portal.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | no | The entity. |
| `from` | [`handle:world`](README.md#handles) | no | The world it leaves. |
| `to` | [`handle:world`](README.md#handles) | sí | The world it goes to. |

## chunk_load

A chunk loaded into the region.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `chunk` | [`handle:chunk`](README.md#handles) | no | The chunk. |
| `generated` | `bool` | no | Whether it was generated just now. |

## chunk_unload

A chunk is about to unload.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `chunk` | [`handle:chunk`](README.md#handles) | no | The chunk. |

## block_physics

A block is about to react to a neighbor's change. Cancelling skips the update.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `pos` | `block_pos` | no | The block updated. |
| `state` | `u32` | no | Its runtime block-state ID. |
| `source` | `block_pos` | no | The neighbor that changed. |

## redstone_change

A redstone component's power is changing.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `pos` | `block_pos` | no | The component. |
| `old_power` | `i32` | no | Its power before. |
| `new_power` | `i32` | sí | Its power after. |

## piston_move

A piston is about to extend or retract.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `pos` | `block_pos` | no | The piston. |
| `extending` | `bool` | no | Whether it extends. |
| `blocks` | `list:block_pos` | no | The blocks it moves. |

## weather_change

A world's weather is changing.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | no | The world. |
| `raining` | `bool` | sí | Whether it rains. |
| `thundering` | `bool` | sí | Whether it thunders. |

## tick_start

A tick is starting, in each region and the global phase.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | region, global | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `tick` | `i64` | no | The game time. |

## tick_end

A tick's world phase has finished, in each region and the global phase.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `tick` | `i64` | no | The game time. |

## datapack_reload

Data packs were reloaded with `/reload`. Resolved tags may have changed.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | no | `core` |

## server_started

The server finished starting and listens for players.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | no | `core` |

## server_stopping

The server is stopping, before it saves.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | no | `core` |

## autosave

An autosave is starting. Plugin data is saved with it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | no | `core` |

## plugin_enabled

Another plugin finished loading.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `plugin` | `str` | no | Its ID. |

## plugin_disabled

Another plugin was disabled or unloaded.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `plugin` | `str` | no | Its ID. |
| `reason` | `str` | no | Why: `unload`, `reload`, `faults` or `budget`. |

## player_login

A client logged in and the server checked its ban, the whitelist and room for it. It starts cancelled, with the server's reason, where the server refuses it. Cancelling refuses it with the reason; uncancelling lets it past the check that refused it, and the server's other checks still apply.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | no | The connection. |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `address` | `str` | no | The client's address, or the forwarded one behind a proxy. |
| `transferred` | `bool` | no | Whether it came by a transfer. |
| `reason` | `text` | sí | Why it's refused, if cancelled. |

## player_transfer

A player is about to be sent to another server, by `/transfer` or `player_transfer`. Cancelling keeps them here. A hot restart's own transfers don't fire it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `host` | `str` | sí | The server's host name or address. An empty one keeps the one before. |
| `port` | `i32` | sí | The server's port. One outside 1 to 65535 keeps the one before. |

## hot_restart_adopt

A hot restart carried a player over into this process. It comes in place of `player_join`, with no join message.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `how` | [`enum:Adoption`](types.md#adoption) | no | How they came over. |

## player_move

A player moved or turned on their own, before `player_move_block`. Cancelling sends them back, facing the way they did.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | sí | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `from` | `vec3` | no | Where they were. |
| `to` | `vec3` | no | Where they're going. |
| `from_yaw` | `f32` | no | Their yaw before. |
| `from_pitch` | `f32` | no | Their pitch before. |
| `to_yaw` | `f32` | no | Their yaw after. |
| `to_pitch` | `f32` | no | Their pitch after. |

## tab_complete

A player asked for a command's suggestions. The host sends the first 1000 left after the handlers.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | The player. |
| `command` | `str` | no | What they typed, without the slash. |
| `suggestions` | `list:str` | sí | The suggestions, each replacing the same range of the command. |

## virtual_interact

Un jugador atacó o usó una entidad falsa visible. Solo el plugin propietario recibe este evento, con cargo al presupuesto del cliente. No se ejecuta ninguna acción de entidad de vanilla. El cliente proporciona los campos `hand`, `hit` y `secondary`.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | no | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | no | El jugador. |
| `object` | [`handle:virtual_object`](README.md#handles) | no | El objeto virtual de la entidad falsa activa, no su ID de red. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | no | Atacar o interactuar. |
| `hand` | [`enum:Hand`](types.md#hand) | no | La mano utilizada. Se omite en los ataques. Optional. |
| `hit` | `vec3` | no | La posición del impacto relativa a la entidad. Se omite en los ataques. Optional. |
| `secondary` | `bool` | no | Si el jugador mantenía pulsado el control para agacharse. Se omite en los ataques. Optional. |
