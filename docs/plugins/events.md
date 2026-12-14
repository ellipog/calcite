---
title: Events
description: Handling the server's events with @on, changing and cancelling them, and defining events of a plugin's own.
---

# Events

A handler is a function with `@on` and the event's name. It runs in the event's scope, in the region where the event happened, in the global instance or, for a connection's events, on the network thread, and gets the event as an `Event`: `e.get` and `e.player` read its fields, `ctx.event_set_field` changes a mutable one, and `Event.cancel` cancels a cancellable one. The host only dispatches events an enabled plugin handles: an unused event costs one bit test.

## Example

Players whose names start with `A` join and leave without a message. Everyone else gets the plugin's own.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

The plugin requests the `events` capability in `plugin.toml`, which is granted on request.

## Order and cancelling

`@on` takes a priority: `Priority.Early`, `Priority.Normal` (the default), `Priority.Late` or `Priority.Observe`. Handlers run in that order; within a priority, plugins run in dependency order, then by ID. A cancelled event goes on to the later handlers, which can uncancel it. `Observe` handlers see the outcome and can't change it.

What a handler does, such as a teleport or an inventory change, is committed when it returns, even if a later handler cancels the event. A plugin that must act only on what really happened does it in an `Observe` handler, which sees the outcome.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Cancelling `"player_move_block"` rejects the move the way the server rejects one itself: the player is put back where they were and their velocity is zeroed. What the move caused before that, such as step sounds or a fall reset, stays.

## Calls

The attributes make these calls; a plugin without the SDK makes them itself.

| Call | Returns | Fails with |
| --- | --- | --- |
| `event_subscribe` | Subscribes to an event at a priority, at load. `@on` calls it. | `conflict` for a second subscription at the same priority, `wrong_phase` after the load. |
| `event_cancel` | Cancels or uncancels the current event. | `denied` in an `Observe` handler or where the event can't be cancelled, `wrong_phase` outside an event handler. |
| `event_cancelled` | Whether the current event is cancelled so far. | `wrong_phase` outside an event handler. |
| `event_set_field` | Changes one of the current event's mutable fields, as NBT. Empty bytes leave an optional field out. | `not_found` for a field the event doesn't have, `denied` for one that isn't mutable or can't be changed any more, or in an `Observe` handler, `bad_argument` for a value of the wrong type. |
| `event_define` | Defines an event of the plugin's own, at load, from an `@event` struct. | |
| `event_fire` | Fires one of the plugin's events, running its subscribers in this scope. | |

Not in the host yet: `event_define`, `event_fire`. A plugin with an `@event` part fails to load with `unsupported` until they are.

## Events

Each field is an NBT tag: a handle such as `player` is a long, a position an int array of 3. Fields marked with a star can be changed. Every field is in the [event reference](api/events.md).

### Connections

These run in the net scope, with a `NetCtx`.

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"status_ping"` | no | `connection`, `protocol`, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | yes | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | no | `connection`, `player` |

A tick fires at most 16 `"status_ping"` and 16 `"pre_auth"` events, so a peer that opens connection after connection can't have the handlers called for each. Ticks the server runs early, as when it catches up, start a new count only half a tick's time or more after the last one did, so a tick's time fires at most twice as many. A ping past that gets the server's own status, as with no plugin. A login past that waits for a later tick, in the order the connections came, and is asked then. A login whose handler didn't run, its plugin's tick budget spent, waits too, and every handler is asked again, so a `"pre_auth"` handler can see one login more than once. One login from an address waits at a time: an IPv4 address, or an IPv6 address's first 48 bits, and behind Velocity the address the proxy forwards. Another login from that address while one waits is refused as a try too soon, without asking the handlers. A peer with many addresses can still delay logins this way: each waits a tick for every 16 ahead of it, and a login times out after 30 seconds. No login goes on before every enabled plugin's handler has run. A disabled plugin's handler no longer runs, so once faults disable a plugin, for example a slow `"status_ping"` handler going over its budget, its `"pre_auth"` handler no longer checks logins.

### Players

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"player_join"` | no | `player`, `message`* |
| `"player_quit"` | no | `player`, `message`* |
| `"player_kick"` | yes | `player`, `reason`* |
| `"player_move_block"` | yes | `player`, `from`, `to`, `cause` |
| `"player_teleport"` | yes | `player`, `from`, `to`*, `to_world`* |
| `"player_change_world"` | no | `player`, `from`, `to` |
| `"player_respawn"` | no | `player`, `world`*, `at`* |
| `"player_chat"` | yes | `player`, `message`, `filter_mask`* |
| `"command_preprocess"` | yes | `player`, `command`* |
| `"player_interact_block"` | yes | `player`, `pos`, `face`, `hand`, `item` |
| `"player_interact_entity"` | yes | `player`, `entity`, `hand` |

A chat message can be cancelled or masked, never changed, so its signature still holds. `"command_preprocess"` also runs in the global instance for console commands.

### Blocks, items and inventories

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"block_break"` | yes | `player`, `pos`, `state`, `drops`*, `xp`* |
| `"block_place"` | yes | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | yes | `player`, `item`* |
| `"item_pickup"` | yes | `player`, `entity`, `item` |
| `"item_consumed"` | yes | `player`, `item` |
| `"inventory_click"` | yes | `player`, `inventory`, `slot`, `button`, `action` |
| `"container_open"` | yes | `player`, `pos`, `inventory` |
| `"container_close"` | no | `player`, `inventory` |
| `"craft_item"` | yes | `player`, `recipe`, `result`* |

A `"block_break"` can't be cancelled once the advancement rewards it sets off run something the server can't take back, such as a plugin command or a change to another player: by then the block is gone and the reward has run, so `Event.cancel` returns `denied`. Its `drops` and `xp` can still be changed, except a kind of which some has already spawned, such as a chest's contents or a furnace's XP.

### Entities

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"entity_spawn"` | yes | `entity`, `reason` |
| `"entity_remove"` | no | `entity`, `reason` |
| `"entity_damage"` | yes | `entity`, `source`, `attacker`, `amount`*, `knockback`* |
| `"entity_death"` | no | `entity`, `killer`, `weapon`, `drops`*, `xp`* |
| `"entity_heal"` | yes | `entity`, `amount`*, `reason` |
| `"effect_apply"` | yes | `entity`, `effect`, `duration`*, `amplifier`* |
| `"projectile_hit"` | yes | `projectile`, `entity`, `pos` |
| `"explosion"` | yes | `world`, `center`, `power`*, `blocks`*, `entities` |
| `"entity_target"` | yes | `entity`, `target`* |
| `"portal_use"` | yes | `entity`, `from`, `to`* |

### World

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"chunk_load"` | no | `world`, `chunk`, `generated` |
| `"chunk_unload"` | no | `world`, `chunk` |
| `"block_physics"` | yes | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | yes | `world`, `pos`, `extending`, `blocks` |
| `"weather_change"` | yes | `world`, `raining`*, `thundering`* |

`"weather_change"` runs in the global instance.

### Server

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"tick_start"` | no | `tick` |
| `"tick_end"` | no | `tick` |
| `"datapack_reload"` | no | |
| `"server_started"` | no | |
| `"server_stopping"` | no | |
| `"autosave"` | no | |
| `"plugin_enabled"` | no | `plugin` |
| `"plugin_disabled"` | no | `plugin`, `reason` |

`"tick_start"` and `"tick_end"` are defined for each region and the global instance. The rest run in the global instance.

Fired today: `"block_break"`, `"configuration_start"`, `"player_join"`, `"player_move_block"`, `"player_quit"`, `"pre_auth"`, `"status_ping"`, `"tick_start"`. The server doesn't fire the other events yet, and fires `"tick_start"` only in the global instance.
