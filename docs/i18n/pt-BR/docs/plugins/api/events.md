---
title: Events
description: Every calcite_v1 event, the scopes its handlers run in, and its fields.
---

# Events

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Subscribe once per event and priority with `event_subscribe`. For `CallKind.event`, the callback target is the event ID. If the plugin subscribes to that event at multiple priorities, the low 32 bits still hold the ID and the high 32 bits hold the priority plus one. Within a priority, plugins run in dependency order, then by ID. The SDK runs matching handlers in plugin field order.

The handler reads the fields with `invocation_input`, an NBT compound keyed by field name, changes mutable ones with `event_set_field`, and cancels a cancellable event with `event_cancel`. Cancellation does not stop dispatch. Later handlers can undo it until `observe`, which is read-only.

Field types map to NBT tags: integers, floats and bools to their tags (a bool as a byte), handles to longs, `str` to a string, `text` to a text component, `item` to an item stack compound, `nbt` to a compound, `block_pos` to an int array of 3, `vec3` to a list of 3 doubles, and `list:` to a list. An optional field is left out when it has no value.

## status_ping

A client pinged the server list. Changing the fields changes the reply.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | The pinging connection. |
| `protocol` | `u32` | não | The protocol version the client said it speaks. |
| `motd` | `text` | sim | The message of the day. |
| `online` | `i32` | sim | The player count shown. |
| `max_players` | `i32` | sim | The maximum shown. |
| `version_name` | `str` | sim | The version name shown. |

## pre_auth

A client started logging in, before authentication. Cancelling refuses it with the reason.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | The connection. |
| `name` | `str` | não | The name the client gave. |
| `address` | `str` | não | The client's address, or the forwarded one behind a proxy. |
| `reason` | `text` | sim | Why it's refused, if cancelled. |

## configuration_start

A connection entered the configuration state, after login or when sent back to it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | The connection. |
| `player` | [`handle:player`](README.md#handles) | não | The player. |

## player_join

A player joined and is in the world. A hot restart's carried players get `hot_restart_adopt` in its place.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `message` | `text` | sim | The join message, left out to send none. Optional. |

## player_quit

A player left.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `message` | `text` | sim | The quit message, left out to send none. Optional. |

## player_kick

A player is being kicked. Cancelling keeps them.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `reason` | `text` | sim | The reason they see. |

## player_move_block

A player moved into another block. Listeners are asked only about moves the server accepts. Cancelling makes the server reject the move the way it rejects one itself: the player is corrected back, velocity is zeroed, and what the move already caused before the rejection (support resend, step sounds, game events, jump, fall reset, chunks loaded to check it) stays, as for any rejected move.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `from` | `block_pos` | não | The block they left. |
| `to` | `block_pos` | não | The block they entered. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | não | Why they moved. |

## player_teleport

A player is about to teleport.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `from` | `vec3` | não | Where they are. |
| `to` | `vec3` | sim | Where they're going. |
| `to_world` | [`handle:world`](README.md#handles) | sim | The world they're going to. |

## player_change_world

A player arrived in another world.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `from` | [`handle:world`](README.md#handles) | não | The world they left. |
| `to` | [`handle:world`](README.md#handles) | não | The world they're in now. |

## player_respawn

A player is respawning.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `world` | [`handle:world`](README.md#handles) | sim | The world they respawn in. |
| `at` | `vec3` | sim | Where they respawn. |

## player_chat

A player sent a signed chat message. It can be cancelled or masked with vanilla's filter mask, never altered, so its signature holds (D45).

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `message` | `str` | não | The message. |
| `filter_mask` | `nbt` | sim | Vanilla's filter mask: `type`, and `mask` as a long array for a partial mask. Optional. |

## command_preprocess

A command is about to run, from a player in their region or from the console at the barrier.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player who sent it, left out for the console. Optional. |
| `command` | `str` | sim | The command, without the `/`. |

## player_interact_block

A player used an item on a block, or clicked it with an empty hand.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `pos` | `block_pos` | não | The block. |
| `face` | [`enum:Face`](types.md#face) | não | The face clicked. |
| `hand` | [`enum:Hand`](types.md#hand) | não | The hand used. |
| `item` | `item` | não | The item in that hand, left out if empty. Optional. |

## player_interact_entity

A player used an item on an entity, or clicked it with an empty hand.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `hand` | [`enum:Hand`](types.md#hand) | não | The hand used. |

## block_break

A player broke a block. Cancelling restores it. A break can't be cancelled when the advancement rewards it sets off run something the server can't take back, such as a plugin command or a change to another player: by then the block is gone and the reward function has run, so `event_cancel` returns `denied`. Its `drops` and `xp` can still be changed, except a kind of which some has already spawned, such as a chest's contents or a furnace's XP: `event_set_field` returns `denied` for it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `pos` | `block_pos` | não | The block. |
| `state` | `u32` | não | Its runtime block-state ID. |
| `drops` | `list:item` | sim | What it drops. |
| `xp` | `i32` | sim | The experience it drops. |

## block_place

A player placed a block. Cancelling removes it and gives the item back.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `pos` | `block_pos` | não | Where it was placed. |
| `state` | `u32` | sim | Its runtime block-state ID. |
| `against` | `block_pos` | não | The block it was placed against. |

## item_drop

A player dropped an item. Cancelling keeps it in their inventory.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `item` | `item` | sim | The stack dropped. |

## item_pickup

A player is about to pick up an item entity.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `entity` | [`handle:entity`](README.md#handles) | não | The item entity. |
| `item` | `item` | não | Its stack. |

## item_consumed

A player finished eating or drinking an item. Cancelling keeps the item and gives no effect.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `item` | `item` | não | The stack. |

## inventory_click

A player clicked in an open container or their inventory, a virtual container included.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | The open inventory. |
| `slot` | `i32` | não | The slot, or -999 for outside the window. |
| `button` | `i32` | não | The mouse button or hotbar key. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | não | What the click does. |

## container_open

A player is opening a container.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `pos` | `block_pos` | não | The container's block, left out for one without a block, such as an entity's. Optional. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | The container's inventory. |

## container_close

A player closed a container.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `inventory` | [`handle:inventory`](README.md#handles) | não | The container's inventory. |

## craft_item

A player is taking a crafting result.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `recipe` | `str` | não | The recipe's ID. |
| `result` | `item` | sim | The result. |

## entity_spawn

An entity is about to spawn. Cancelling stops it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | não | Why it spawns. |

## entity_remove

An entity was removed: killed, discarded or despawned.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `reason` | `str` | não | Vanilla's removal reason, such as `killed` or `discarded`. |

## entity_damage

An entity is about to take damage.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `source` | [`handle:registry_entry`](README.md#handles) | não | The damage type. |
| `attacker` | [`handle:entity`](README.md#handles) | não | The attacking entity, if any. Optional. |
| `amount` | `f32` | sim | The damage, before armor. |
| `knockback` | `f64` | sim | The knockback strength. |

## entity_death

Uma criatura morreu.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `killer` | [`handle:player`](README.md#handles) | não | The player who hurt it in the last 100 ticks, if any. Optional. |
| `weapon` | `item` | não | Uma captura da arma de quem matou a criatura, no momento da morte. Optional. |
| `drops` | `list:item` | sim | What it drops. |
| `xp` | `i32` | sim | The experience it drops. |

## entity_heal

A living entity is about to heal.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `amount` | `f32` | sim | Health points. |
| `reason` | `str` | não | Why, such as `regen`, `eating` or `magic`. |

## effect_apply

A living entity is about to get a mob effect.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `effect` | [`handle:registry_entry`](README.md#handles) | não | The mob effect. |
| `duration` | `i32` | sim | Ticks, or -1 for infinite. |
| `amplifier` | `i32` | sim | The level minus one. |

## projectile_hit

A projectile hit an entity or a block. Cancelling lets it pass.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | não | The projectile. |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity hit, if any. Optional. |
| `pos` | `block_pos` | não | The block hit, if any. Optional. |

## explosion

An explosion is about to break blocks and hurt entities.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `center` | `vec3` | não | Its center. |
| `power` | `f32` | sim | Its power. |
| `blocks` | `list:block_pos` | sim | The blocks it breaks. |
| `entities` | [`list:handle:entity`](README.md#handles) | não | The entities it reaches. |

## entity_target

A mob is choosing a new target.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The mob. |
| `target` | [`handle:entity`](README.md#handles) | sim | The new target, left out for none. Optional. |

## portal_use

An entity is about to go through a portal.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | não | The entity. |
| `from` | [`handle:world`](README.md#handles) | não | The world it leaves. |
| `to` | [`handle:world`](README.md#handles) | sim | The world it goes to. |

## chunk_load

A chunk loaded into the region.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `chunk` | [`handle:chunk`](README.md#handles) | não | The chunk. |
| `generated` | `bool` | não | Whether it was generated just now. |

## chunk_unload

A chunk is about to unload.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `chunk` | [`handle:chunk`](README.md#handles) | não | The chunk. |

## block_physics

A block is about to react to a neighbor's change. Cancelling skips the update.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `pos` | `block_pos` | não | The block updated. |
| `state` | `u32` | não | Its runtime block-state ID. |
| `source` | `block_pos` | não | The neighbor that changed. |

## redstone_change

A redstone component's power is changing.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `pos` | `block_pos` | não | The component. |
| `old_power` | `i32` | não | Its power before. |
| `new_power` | `i32` | sim | Its power after. |

## piston_move

A piston is about to extend or retract.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `pos` | `block_pos` | não | The piston. |
| `extending` | `bool` | não | Whether it extends. |
| `blocks` | `list:block_pos` | não | The blocks it moves. |

## weather_change

A world's weather is changing.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | não | The world. |
| `raining` | `bool` | sim | Whether it rains. |
| `thundering` | `bool` | sim | Whether it thunders. |

## tick_start

A tick is starting, in each region and the global phase.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | region, global | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `tick` | `i64` | não | The game time. |

## tick_end

A tick's world phase has finished, in each region and the global phase.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `tick` | `i64` | não | The game time. |

## datapack_reload

Data packs were reloaded with `/reload`. Resolved tags may have changed.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | não | `core` |

## server_started

The server finished starting and listens for players.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | não | `core` |

## server_stopping

The server is stopping, before it saves.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | não | `core` |

## autosave

An autosave is starting. Plugin data is saved with it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | não | `core` |

## plugin_enabled

Another plugin finished loading.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `plugin` | `str` | não | Its ID. |

## plugin_disabled

Another plugin was disabled or unloaded.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `plugin` | `str` | não | Its ID. |
| `reason` | `str` | não | Why: `unload`, `reload`, `faults` or `budget`. |

## player_login

A client logged in and the server checked its ban, the whitelist and room for it. It starts cancelled, with the server's reason, where the server refuses it. Cancelling refuses it with the reason; uncancelling lets it past the check that refused it, and the server's other checks still apply.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | não | The connection. |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `address` | `str` | não | The client's address, or the forwarded one behind a proxy. |
| `transferred` | `bool` | não | Whether it came by a transfer. |
| `reason` | `text` | sim | Why it's refused, if cancelled. |

## player_transfer

A player is about to be sent to another server, by `/transfer` or `player_transfer`. Cancelling keeps them here. A hot restart's own transfers don't fire it.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `host` | `str` | sim | The server's host name or address. An empty one keeps the one before. |
| `port` | `i32` | sim | The server's port. One outside 1 to 65535 keeps the one before. |

## hot_restart_adopt

A hot restart carried a player over into this process. It comes in place of `player_join`, with no join message.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `how` | [`enum:Adoption`](types.md#adoption) | não | How they came over. |

## player_move

A player moved or turned on their own, before `player_move_block`. Cancelling sends them back, facing the way they did.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | sim | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `from` | `vec3` | não | Where they were. |
| `to` | `vec3` | não | Where they're going. |
| `from_yaw` | `f32` | não | Their yaw before. |
| `from_pitch` | `f32` | não | Their pitch before. |
| `to_yaw` | `f32` | não | Their yaw after. |
| `to_pitch` | `f32` | não | Their pitch after. |

## tab_complete

A player asked for a command's suggestions. The host sends the first 1000 left after the handlers.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | The player. |
| `command` | `str` | não | What they typed, without the slash. |
| `suggestions` | `list:str` | sim | The suggestions, each replacing the same range of the command. |

## virtual_interact

Um jogador atacou ou usou uma entidade falsa visível. Apenas o plugin proprietário recebe este evento, que usa o orçamento do cliente. Nenhuma ação de entidade do vanilla é executada. Os campos `hand`, `hit` e `secondary` vêm do cliente.

| ID | Since | Scopes | Cancellable | Feature |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | não | `core` |

| Field | Type | Mutable | Description |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | não | O jogador. |
| `object` | [`handle:virtual_object`](README.md#handles) | não | O objeto virtual da entidade falsa ativa, não seu ID de rede. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | não | Atacar ou interagir. |
| `hand` | [`enum:Hand`](types.md#hand) | não | A mão usada. Omitida em ataques. Optional. |
| `hit` | `vec3` | não | A posição do acerto relativa à entidade. Omitida em ataques. Optional. |
| `secondary` | `bool` | não | Se o jogador manteve pressionado o controle de agachar. Omitido em ataques. Optional. |
