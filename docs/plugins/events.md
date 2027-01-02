---
title: Events
description: Handling the server's events with @on, changing and cancelling them, and defining events of a plugin's own.
---

# Events

A handler is a function with `@on` and the event's name. It runs in the event's scope, in the region where the event happened, in the global instance or, for a connection's events, on the network thread, and gets the event as an `Event`: `e.get` and `e.player` read its fields, `ctx.event_set_field` changes a mutable one, and `Event.cancel` cancels a cancellable one. The host only dispatches events an enabled plugin handles: an unused event costs one bit test.

The first parameter is the context of the scope the event runs in, `RegionCtx`, `GlobalCtx` or `NetCtx`, or `u64`, the raw context token. With the context of a scope the event doesn't run in, the plugin doesn't build. Three events run in two scopes. A `"tick_end"` or `"resource_pack_status"` handler with a context gets only the calls in its own scope, and one with `u64` gets them all. A `"command_preprocess"` handler has to take `u64`, so that a plugin that blocks commands doesn't miss any. The SDK applies these rules when the plugin is built. In a plugin built with an older SDK, a handler gets every call whatever its context, so a `"tick_end"` handler with `GlobalCtx` also runs once per active region. Once the plugin is rebuilt, it runs once a tick.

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

`@on` takes a priority: `Priority.Early`, `Priority.Normal` (the default), `Priority.Late` or `Priority.Observe`. Handlers run in that order; within a priority, plugins run in dependency order, then by ID. A cancelled event goes on to the later handlers, which can uncancel it. `Observe` handlers see the outcome and can't change it. A veto in `player_break_check` or `block_break_check` cannot be revoked.

What a handler does, such as a teleport or an inventory change, is committed when it returns, even if a later handler cancels the event. A plugin that must act only on what really happened does it in an `Observe` handler, which sees the outcome.

`ctx.event_flags()` tells a handler what it can do before it does anything: `EVENT_FLAG_CANCELLABLE` if it can cancel the event, `EVENT_FLAG_WRITABLE` if it can change a field, and `EVENT_FLAG_CANCELLED` if the event is cancelled so far. Read it before an effect that needs the event cancelled, since some events can't always be, such as a `"block_break"`.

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

Cancelling `"player_move"` or `"player_move_block"` rejects the move the way the server rejects one itself: the player is put back where they were and their velocity is zeroed. A cancelled `"player_move"` also turns them back the way they faced. Both fire only for a player's own movement, so `cause` in `"player_move_block"` is always `MOVE_CAUSE_WALK` today. What the move caused before that, such as step sounds or a fall reset, stays.

## Floods

A client can fire some events as often as it likes: `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` and `"connection_configured"` by connecting, and `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` and `"block_break"` in play. Their handlers, a player's plugin commands and their suggestions, and the raw network hooks a client's packets reach run on the plugin's budget for clients, apart from its tick budget, so a client that sends as fast as it can never disables a plugin whose handlers are quick. `"configuration_click"`, `"cookie_answer"` and `"query"` run on it too, the last for the address it came from.

- Each call gets the whole tick budget for itself, and is a fault only if it alone runs past that. A handler slow on every call is still disabled after `plugin-fault-limit` faults.
- In a tick, the calls other than raw network hooks' share one more tick budget, and one client's calls take at most a quarter of it. A client is a player once their connection is configuring, and before that the address its connections come from, as for logins that wait.
- An event handler's call that would start past its client's quarter, or past the shared budget, doesn't run and isn't a fault. A ping gets the server's own status, a login waits for a later tick, suggestions stay as they were and a command fails. A move or a break is refused, as if cancelled, where a handler that could cancel it didn't run, so a flood can't get past a check: a refused move sends the player back.
- What a client's calls run past its quarter comes off its quarters in the ticks after, so a client whose one call takes most of the budget waits several ticks before its next. A player's first call in a tick runs even when the shared budget is spent, unless they still owe time that way, so others' floods can't keep a player's first event in a tick from being heard. An address gets no such call.
- A raw network hook's call, for a packet a client sends, a configuration task, a custom payload or a login answer, always runs, since skipping it would refuse the client, stall it or let what it sent past the hook unchecked. Its time counts toward its client's quarter, so a client that floods a hook has its own event handlers' calls skipped, but not toward the shared budget, so it skips no other client's. Once a hook's calls take a client past its quarter, the server handles none of that client's other packets until the next tick, then goes on where it stopped: every packet still reaches the hooks, in order, a few ticks later in a flood, and the tick stays bounded. What the client sends meanwhile waits in the server's memory, so where untrusted clients can reach a plugin's channel, set `rate-limit` in `server.properties` too.

A handler that must see every event of a client, such as an anti-cheat's move check, has to take well under a quarter of the tick budget for all of that client's events in a tick: past that, the client's moves are refused until a later tick. The server answers one request for suggestions per player a tick, as vanilla does.

## A plugin's own events

A struct with `@event` and a name is an event the plugin defines as it loads. Each field is sent to subscribers; one with `@mutable` can be changed by them, and the rest are read-only. A field can't be optional. `fire` runs the subscribers before it returns, in the order and with the cancelling above, and gives back whether the event ended cancelled and its fields as they left them.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

Another plugin subscribes with `@on` and the event's plugin and name, and depends on that plugin so it loads first. The load fails if the event isn't there; with `optional: true` the handler is left out instead. The same goes for a built-in event that an older server doesn't have.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Handlers run in the firer's scope, and only those whose context fits it: `RegionCtx` in a region, `GlobalCtx` in the global phase and `u64` in either. Each runs as a service call does, on what the firer's call has left, and together with the services they call they are at most 4 calls deep. A handler that fails changes nothing, and the next one runs. One stopped for time changes nothing either, and as when a service call exhausts the routed budget, no later handler runs in that fire; its next call runs as before. A plugin doesn't hear its own events. The host checks field names and known NBT types on fire, even with no subscribers, and checks known types on field changes. Type mismatches, including list elements, return `bad_argument`. Custom type names do not describe their NBT layout. Where no handler sets a field, the firer gets back the bytes it sent.

A live reload keeps an event's ID and subscribers. The new version may add fields, but one that drops a field or changes its type or whether it's mutable isn't reloaded.

## Entity filters

Some events are about entities, and a plugin often cares about a few types only. `@entity_filter` on an empty struct says which, and `@on` takes the struct's name as its `filter`. The handler then runs for the entities that pass, and the others cost the plugin nothing.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

An entity has to meet each argument given. `types` is one or more entity type IDs, any of which will do. `type_tag` is an entity type tag, without its `#`. `category` is a mob category, such as `monster` or `creature`; `misc` is for what doesn't spawn by itself, such as items, boats, villagers and players. IDs without a namespace are vanilla's, and a plugin's own entity types work too. A type or tag the server doesn't have matches nothing, and is logged. Tags are read again after `/reload`. `Livestock.has(ctx, entity)` asks about one entity in any region call.

`filter` works for `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` and `"portal_exit"`. For `"projectile_hit"` and `"projectile_enter_liquid"` it looks at the projectile, not at what it hits. In a plugin, a handler with a filter has its event and priority to itself, so give a second one another priority. A plugin can make up to 64 filters.

## Calls

The attributes make these calls; a plugin without the SDK makes them itself.

| Call | Returns | Fails with |
| --- | --- | --- |
| `event_subscribe` | Subscribes to an event at a priority, at load. `@on` calls it. | `missing_capability` for an event that [needs one](#events-that-need-another-capability) the plugin doesn't have, `conflict` for a second subscription at the same priority, `denied` for the plugin's own event, `not_found` for a plugin event nobody defined, `bad_argument` for a built-in event this server doesn't have or a priority past `Observe`, `wrong_phase` after the load. |
| `event_subscribe_filtered` | Subscribes to an event for the entities a [filter](#entity-filters) takes, at load. `@on` calls it for a `filter`. | As `event_subscribe`, and `bad_argument` for an event that takes no filter, `bad_handle` or `stale_handle` for a filter that isn't the plugin's. |
| `event_cancel` | Cancels or uncancels the current event. | `denied` in an `Observe` handler, for an event that can't be cancelled, or to take back a veto of a `"player_break_check"` or `"block_break_check"`, `wrong_phase` outside an event handler. |
| `event_levels` | Says at which of six levels the plugin hears a built-in event it's subscribed to, at any time. | `bad_argument` for a level there isn't or a plugin's own event. `not_found` for an event the plugin isn't subscribed to. |
| `event_cancelled` | Whether the current event is cancelled so far. | `wrong_phase` outside an event handler. |
| `event_flags` | What the handler can do about the current event, as `EVENT_FLAG_` bits: whether it can cancel it or change a field, and whether it's cancelled so far. | `wrong_phase` outside an event handler. |
| `event_set_field` | Changes one of the current event's mutable fields, as NBT. Empty bytes leave an optional field out. | `not_found` for a field the event doesn't have, `denied` for one that isn't mutable or can't be changed any more, or in an `Observe` handler, `bad_argument` for a value of the wrong type or out of range, or for an item that isn't valid or can't be saved, such as an unknown one, `missing_capability` for the command of a console `"command_preprocess"` or of a `"player_sign_command"` without `console`. Setting or clearing `velocity` on `portal_exit` without `world_write` returns `missing_capability`. |
| `event_define` | Defines an event of the plugin's own, at load, from an `@event` struct, and gives its ID. | `bad_argument` for a bad name or schema, `conflict` for a name defined twice in a load, `budget_exceeded` past 256 events. |
| `event_lookup` | Finds another plugin's event by the plugin's ID and the event's name, at load. `@on` calls it. | `not_found` where the plugin isn't loaded or has no such event. |
| `event_fire` | Fires one of the plugin's events, running its subscribers in this scope, and gives back whether it ended cancelled and its fields. | `denied` for another plugin's event and in `on_unload`, a permission provider's call or a `mob_ai` call, `not_found` for an unknown one, `bad_argument` for a payload without exactly the event's fields, with a value of the wrong type, with a field's name twice or in a longer form than needed or with a raw zero byte in a string, or for one over 1 MiB, whether or not anyone subscribes, `wrong_phase` at load. |

## Events that need another capability

Every handler needs `events`. These need one more, and subscribing without it returns `missing_capability`:

| Event | Also needs |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, even to observe |
| `"player_break_check"`, except at `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

By default the server grants these event capabilities on request unless the operator denies them. With `require-trusted-plugins=true`, `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` and `mine_from_origin` each need a `grant` in `plugins/capabilities.toml`, even for a plugin in `trusted-plugins`. See [capabilities](capabilities-and-budgets.md#capabilities).

Import `calcite.broadcasts.{Broadcast}` and use `var notice = try Broadcast.read(event)` in a global `plugin_broadcast` handler. The server checks the permission first. Only the players in `notice.players` can receive the message. The read-only `notice.plugin` identifies the sender. A plugin also sees its own announcements.

`Broadcast.replace` changes the message and `Broadcast.to_console` controls the console copy. Use `try notice.exclude(ctx, players)` to add to the exclusions from earlier filters. Writing `excluded_recipients` directly with `event_set_field` replaces the list. A later filter can undo a cancellation. The server logs which plugin changed what, without including the text or audience in that entry.

If a filter fails or runs out of time, delivery continues without its changes. If the message and audience do not fit in the event, the server warns and sends the original to the console and eligible players. While the event runs, `server_broadcast` returns `denied` even through a service. A scheduled task or queued console command can still broadcast later. Signed chat, direct messages, `/say`, `/tellraw`, joins, departures, deaths and advancements bypass this event.

## Events

Each field is an NBT tag: a handle such as `player` is a long, a position an int array of 3. A field marked `*` can be changed. One marked `?` can be missing, so read it with a fallback. Every field is in the [event reference](api/events.md).

### Connections

These run in the net scope, with a `NetCtx`, except `"resource_pack_status"` in play.

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"status_ping"` | yes | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | yes | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | no | `connection`, `player` |
| `"login_profile"` | yes | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | yes | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | yes | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | no | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | no | `connection`, `player`, `text`*? |
| `"connection_configured"` | no | `connection`, `player`, `hold`* |
| `"configuration_click"` | no | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | no | `connection`, `player`, `key`, `value`? |

In `"status_ping"`, `protocol` starts as the version the client said it speaks. Changing it changes the number in the reply, which decides whether the client shows the server as compatible. Only a plugin with `api_version` 1.193 or newer, or one made from a Java plugin, can cancel it. Others get `denied`.

`"resource_pack_status"` reports what a client says it did with a resource pack: `pack` is the pack's UUID and `action` the status. While the player is configuring it has `connection` and runs in the net scope. In play it has `player` and runs in the player's region. A handler with `NetCtx` gets only the first, and one with `RegionCtx` only the second. One with `u64` gets both and looks at which field is there. It doesn't change what the server does about a required pack.

`"connection_configured"` fires once the server has nothing left to ask a client in configuration, and only the player's place in the world is still to be made ready. A handler that sets `hold` keeps the client there, for example to show it a dialog with `connection_act` and wait for its `"configuration_click"`, until the plugin calls `connection_go_on`. A plugin can only let go of its own hold, and the client goes on once no plugin holds it. A plugin that's disabled or reloaded lets go of all it held. A held client still has to answer keep-alives, isn't online and doesn't count against `max-players`, which is checked at login and again as the player joins. After 5 minutes the log says once who is held and by which plugins. A hot restart tells a held client to join again, as it does any client in configuration, and a reload that changes synced registries is refused while there is one. If a handler didn't run because the budget for clients was spent, all of them are asked again a tick later.

`"player_login"` fires once the server has checked the player's ban, the whitelist and whether there's room. Where the server refuses the login, the event starts cancelled with the server's reason, and uncancelling it lets the player past the check that refused them, though the server's other checks still apply. Cancelling a login the server let in refuses it with `reason`. The player isn't online yet, but a handler can ask `player_op_level` and `permission_check_default` about them. The server stands still for this event, so a plugin that may hold it up can ask a database or the web here and wait for the answer with [`async_wait`](async-io.md#the-calls).

`"player_entering"` is the last chance to turn a player away. It fires once their configuration is done, right before they join, and works like `"player_login"`: it starts cancelled if the server refuses them now, for a ban made or a place taken since they logged in. If a plugin let them past one of the server's checks at `"player_login"`, that check doesn't refuse them again, and `waived` has the reason it would have given. The event comes after the resource packs and the other configuration tasks, so a plugin that waits for one of those can decide here.

`"login_profile"` fires before that, once it's settled who a client is and nothing else has been checked. A handler can change `name`, `uuid` and `properties`, and everything after goes by what the last one left: `"player_login"`, the bans, the whitelist, the operators' list, who's already online and the player's file. Any plugin can change `properties`, which has the skin. Changing `name` or `uuid` needs `auth`, and the log says which plugin let whom in as whom. A client is turned away if it's left with a name or UUID no player can have, or if a handler fails. Where the server has an authentication provider, the provider answers first. A client a local identity provider vouched for keeps its name and UUID. A player with another UUID than their client's own has no signed chat, as the client's key is for its own. A handler that has to wait for something, such as a database, sets `hold`. Only this login waits then, until the plugin calls `connection_go_on`, and the same handler gets the event again with what it left. The handlers after it follow. A login takes 30 seconds at most, and the client is turned away after that, or if the plugin that holds it is disabled or reloaded. If the client goes while its login is held, the handlers still get the event to its end, with `left` set, and nothing comes of what they leave. That ends a minute after the login began at the latest.

A tick fires at most 16 `"player_login"` events, and a login past that, or one whose handler didn't run, waits for a later tick as at `"pre_auth"` below, one login from an address at a time.

A tick fires at most 16 `"status_ping"` and 16 `"pre_auth"` events, so a peer that opens connection after connection can't have the handlers called for each. Ticks the server runs early, as when it catches up, start a new count only half a tick's time or more after the last one did, so a tick's time fires at most twice as many. A ping past that gets the server's own status, as with no plugin. A login past that waits for a later tick, in the order the connections came, and is asked then. A login whose handler didn't run, as when the plugin's budget for clients or its address's part of it is spent, waits too, and every handler is asked again, so a `"pre_auth"` handler can see one login more than once. One login from an address waits at a time: an IPv4 address, or an IPv6 address's first 48 bits, and behind Velocity the address the proxy forwards. Another login from that address while one waits is refused as a try too soon, without asking the handlers. A peer with many addresses can still delay logins this way: each waits a tick for every 16 ahead of it, and a login times out after 30 seconds. No login goes on before every enabled plugin's handler has run. A disabled plugin's handler no longer runs, so once faults disable a plugin, for example a `"status_ping"` handler that runs past its budget on every call, its `"pre_auth"` handler no longer checks logins. Pings alone, however many, don't disable a plugin whose handler is quick: see [Floods](#floods).

### Players

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"player_join_place"` | no | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | no | `player` |
| `"player_join"` | no | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | no | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | no | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | yes | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | yes | `player`, `host`*, `port`* |
| `"player_change_server"` | yes | `player`, `server`* |
| `"player_move"` | yes | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | yes | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | no | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | yes | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | no | `player`, `from`, `to` |
| `"player_respawn"` | no | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | yes | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | yes | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | yes | `player`?, `command`*, `rcon`? |
| `"block_command"` | yes | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | no | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | no | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | yes | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | yes | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | yes | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | yes | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | yes | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | no | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | yes | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | yes | `player`, `world`, `pos` |
| `"player_bed_leave"` | no | `player`, `world`, `pos` |
| `"player_attack_block"` | yes | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | yes | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | yes | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | yes | `player`, `entity` |
| `"player_boxes_changed"` | no | `player`, `world`, `change` |
| `"player_experience_gain"` | yes | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | no | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | yes | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | no | `player`, `advancement`, `criterion` |
| `"player_use_item"` | yes | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | yes | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | yes | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | yes | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | no | `player`, `pos`, `item`? |
| `"player_release_item"` | no | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | yes | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | no | `player`, `item`, `map`* |
| `"item_pick"` | yes | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | yes | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | yes | `player`, `pos` |
| `"lectern_take"` | yes | `player`, `pos`, `item` |
| `"lectern_page"` | yes | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | yes | `player`, `pos`, `item`* |
| `"book_edit"` | yes | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | yes | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | yes | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | yes | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | no | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | yes | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | yes | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | yes | `player` |
| `"flower_pot"` | yes | `player`, `pos`, `item`, `places` |
| `"move_failed"` | no | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | yes | `player`, `velocity`*, `before`? |
| `"player_riptide"` | yes | `player`, `item`, `velocity` |
| `"advancement_criterion"` | yes | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | no | `player`, `advancement`, `message`*? |
| `"block_harvest"` | yes | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | yes | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | yes | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | no | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | no | `player`, `uuid`, `hidden` |
| `"player_bed"` | yes | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | yes | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | yes | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | yes | `player`, `why`, `amount`* |
| `"player_lunge"` | yes | `player`, `power`* |
| `"player_statistic"` | yes | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | yes | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | yes | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | no | `player`, `input` |
| `"player_use_unknown"` | no | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | yes | `player`, `what`, `on` |
| `"client_payload"` | no | `player`, `channel`, `payload` |
| `"client_channels"` | no | `player`, `channels`, `added` |
| `"client_options"` | no | `player`, `options`, `before` |
| `"player_op_change"` | no | `player`, `old_level`, `new_level` |
| `"player_loaded"` | no | `player`, `timeout` |
| `"custom_click"` | no | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | no | `player` |
| `"player_slot_change"` | yes | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | no | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | no | `player` |

A player a hot restart carried over gets `"hot_restart_adopt"` in place of `"player_join"`, never both. `how` says whether they were kept in play, sent through configuration again, or sent away by a transfer and came back. Nobody is told they joined, so there's no message.

Each `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` and `"hot_restart_adopt"` handler gets its own full tick budget. It is charged only to that player and is not skipped when the player's share is spent. A handler that exceeds its own limit can still fault the plugin.

In `"player_quit"` you can still change the player who leaves with `entity_act` and through their inventory, and it's saved with them. One who's killed there is dead when they come back, and what they carried falls. Teleports, `entity_damage`, `entity_add_effect` and the other `entity_` functions that wait for the callback to end no longer reach them.

`"player_kick"` fires once per online target of `/kick` before disconnection, and for a plugin's `player_kick` once its call is over, with `by_plugin` set. Cancelling keeps that player online and excludes them from the command result. An edited `reason` appears both on the disconnect screen and in command feedback. Bans, protocol errors, management disconnects and lost connections do not fire this event.

Since 1.99 the read-only `cause` is a `QuitCause`. Read it with `let cause: u32? = e.get("cause")`. A peer close or an unknown cause gives `disconnected`. A kick or ban gives `kicked`, a missed deadline `timed_out`, a packet failure `fault` and another server decision `server`. Only a gate releasing the player gives `transferred`. Requesting a transfer, cancelling a kick or starting reconfiguration does not itself fire a quit. Editing or omitting `message` leaves `cause` intact.

A player who did nothing for too long gives `idle`, and one whose account logged in again gives `replaced`. A plugin's `connection_disconnect` counts as a kick. After `/transfer` or `player_transfer` the client closes the connection itself, which gives `disconnected`. On an older server `e.get` gives `none`. Later versions may add causes, so treat one you don't know as `server`.

`"player_transfer"` fires before `/transfer` or a plugin's `player_transfer` call sends a player to another server. Cancelling it keeps the player here, and `/transfer` doesn't count them. A handler can change `host` and `port`; an empty host, or a port outside 1 to 65535, keeps the one before. A hot restart's own transfers don't fire it.

`"player_change_server"` fires before a plugin's `player_change_server` call sends a player to another server of the [network](../guide/network.md). Cancelling it keeps the player here. A handler can change `server`; an ID that isn't another server of the network keeps the one before. It doesn't fire for a player the network sends back to its entry, such as after a kick. Its handlers can't call `player_change_server`, `player_transfer` or `player_kick`.

In `net` scope, `player_kick` queues the request. The server fires the event after the callback returns and the connection is back in its slot. A kick handler can cancel the kick and call `player_transfer` to send the player elsewhere. Both handlers deny `player_kick`. Only the transfer handler denies `player_transfer`.

`"player_move"` fires for each move packet that changes where the player is or which way they face, once the server has taken the move, and before `"player_move_block"`, which doesn't fire if it's cancelled. `to_yaw` and `to_pitch` are as the server keeps them, the yaw from -180 to 180 and the pitch from -90 to 90. Moves while riding or asleep, or while the server waits for a teleport's answer, don't fire it.

Since API 1.96, `"player_teleport"` reports the original `TeleportRelative` flags in `e.get<u32>("relatives")`. For example, `TELEPORT_RELATIVE_X` means the client adds an offset to its current X. `player_move_by` sets all nine flags. An ender pearl sets `yaw` and `pitch`. Nether portals, end gateways and chorus fruit also set the four velocity flags. Entering the End sets the same flags except `yaw`. Leaving the End, `/tp` to an entity and the other plugin teleports set none. A `/tp` into another world never sets the position flags, and one with `facing` turns the player after the move. Always read and write `to` as absolute coordinates. If `to_world` differs from the requested world after all handlers run, the server clears the three position flags in the outgoing packet. Every handler still sees the original flags.

`"tab_complete"` fires when a player asks for a command's suggestions. A handler can add, remove or reorder `suggestions`. One that was there keeps its tooltip; a new one has none. The server then sends the first 1000, each replacing the same part of the command. A handler that sets `tooltips` decides them all, and `from` and `length` change which part of the command the suggestions replace.

`"player_chat"` fires before the server broadcasts ordinary player chat, after the server's text filter, on the client's budget. Cancelling drops the message for everyone. A plugin mask reaches every recipient except the sender, regardless of their text-filter setting. Vanilla's mask keeps its normal opt-in behavior if the plugin does not set a valid mask. The signed text is never changed. `shown` puts other words beside it, for each player their own, which clients show in its place (D3009).

The optional `filter_mask` is a compound with a `type` of `pass_through`, `fully_filtered`, or `partially_filtered`. For a partial mask, `mask` is a long array whose bits mark UTF-16 code units, least significant bit first. The server ignores an invalid mask.

To hide a message from some players, set `excluded_recipients` to a list of player handles, such as everyone who ignores the sender. The sender can be on it too. A handler that sets the list replaces the one before, so read it first and add to it. Handles that are stale, repeated or not a player's do nothing.

`"command_preprocess"` runs before a player's command, in their region. It also runs in the global instance for console commands, where `player` is missing. Its handler takes `u64` and gets both. Make the context for its calls from that token: `RegionCtx { token: token }` where `player` is there, and `GlobalCtx { token: token }` where it's missing. Cancelling skips the command. Changing `command` for the console needs the `console` capability. Write it without the `/` a player types. A `command` changed to start with a `/` runs only if a plugin's command has that name, such as `//set`. Otherwise it's skipped.

`"player_sign_command"` runs in the player's region before each `run_command` action on the side of a sign they clicked. `front` is true for the front. The sign must allow operator features. The command runs from the sign's centre at the game masters' permission level. Only a plugin with `console` can change `command`. Use the same slash rules as for `"command_preprocess"`. Cancelling stops this line and the remaining click actions. So does a handler that fails or runs out of budget, or that leaves a command the server refuses. A later handler can't undo a cancel, and trying returns `denied`. Earlier lines and any dye or wax already applied stay in place. A write to this player's inventory during the handler returns `conflict`.

`"block_command"` runs in the global instance before a command block, or a minecart with one, runs its command. `pos` or `minecart` says which one it is. It comes once for the whole line, not again for what `execute` runs. Cancelling keeps the command from running, and the block then has 0 successes. Changing `command` needs `console`, as for the console's own. It fires each time a block runs, which can be every tick, so keep the handler short.

`"player_bed_enter"` fires once nothing else keeps a player from sleeping. Cancel it to keep them awake. The game doesn't tell them why, so send them a message. `"player_game_mode_change"` fires before a game mode changes, and `cause` says what changes it. A handler that wants another mode cancels the event and sets that one. Nobody is asked about a mode that a handler of this event sets with `player_set_game_mode`.

`"player_sign_change"` and `"player_book_edit"` fire before what a player wrote is saved. Change `lines`, `pages` or `title` to save something else. The text you set skips the server's text filter. These two and `"player_bed_enter"` run on the client's budget, and nothing happens if that skips your handler. So does `"player_game_mode_change"` when `cause` is `client`.

`"player_custom_click"` lets a text or a dialog button call your plugin. Give it a `custom` click event with an ID in your plugin's namespace. A client can send any ID and payload whenever it wants, so check what the player may do before you act on it.

Block, item and entity interactions run on the client's budget. Cancelling a block or entity interaction skips its normal action. In a `"player_interact_entity"` handler, `entity_snapshot` reads the entity that was clicked.

In API 1.110, `drop_leads` starts at `true` on each `"player_interact_entity"`. Use `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` to release the links without dropping any leads. Cutting several leads off a fence knot still wears the shears once. Setting the field to `true` keeps the usual rules, so taking off your own lead in creative mode still drops nothing. Dispensers and leads that snap from distance are unaffected. Hitting the knot is an attack and not this event, so its leads still drop. So do those of a player who fires a rocket while gliding.

`"player_attack_block"` is a left click on a block, before anything happens to it: before a note block plays, redstone ore lights up or the first crack shows. It comes once each time a player starts on a block, not for every tick they dig, and in creative for each block they break. Use it for a tool that marks or inspects blocks, or to keep a note block from playing. To keep a block from being broken, cancel `"player_break_check"` or use a [box](worlds-and-blocks.md#protect-log-and-edit-a-world), as a changed client can finish a dig it never started. In creative it also comes with a sword in hand, which breaks nothing there. Cancelling ends the dig. The player gets the block and what's in it back, and nobody else sees a crack. Their own client draws cracks for as long as they hold the button, which a server can't stop, and when it thinks the block is broken it starts again, so the event comes again. A spectator, or a player in adventure mode whose tool can't break the block, sends no more than a `"player_swing"`.

Moving the player out of reach in the same world stops the hit. A move to another world takes effect after the click. Cancel the event as well if you want to stop the hit.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

A client can send `"player_use_item"` for either hand, including after a block or entity interaction passes. It does not guarantee the player aimed at air. Check `hand`, `item` and `sneaking`. For a custom action set `handled` to true. Set `cooldown_ticks` (0 to 72000), with or without `handled`, to start a cooldown for the stack's normal group. It starts with the use and replaces the item's own cooldown. Cancellation takes priority and starts no cooldown. An empty hand, a spectator or a stack already on cooldown sends no event. The SDK's [item abilities](inventories.md#item-abilities) do these checks.

Since 1.57, `after_use` lets a handler with `world_write` spend a charge on a handled use. Keep the item ID and `use_cooldown` and never increase the count. An empty compound empties the hand. Empty bytes withdraw the proposal. `handled` must be true when that handler returns. `Observe` sees the proposal before the server checks the hand. Cancellation or a changed hand drops both the edit and the timer. A teleport by the handler still costs the charge.
Setting `handled` alone leaves the item in the player's hand. To spend it and give a reward together, see [item transactions](inventories.md#spending-items-and-giving-rewards).

`"player_client_tick_end"` fires in the player's region when the server handles a `client_tick_end` packet, before it clears the player's movement flags. A client can send several of these packets in one server tick or none at all. A handler can miss a notification if the client's budget runs out. Use `"tick_end"` for the end of the server's world phase.

`"player_swing"` sees a client swing request before the server handles it. It reports the main hand, its item if held, and the server's sneak state. Since API 1.113 you can cancel it, which hides the swing from other players. Attack strength still resets. If a budget skips your handler, the swing shows. A spear's stab and the swing of using an item or a block don't fire this event. `"player_slot_change"` can reject a different hotbar slot; the server resends the old slot and keeps any item use running. Slots are 0 to 8.

`"virtual_interact"` tells the plugin that spawned a [packet-only entity](virtual-objects.md) that a player attacked or used it. `object` is the virtual object's handle. `hand`, `hit` (relative to the entity) and `secondary` (sneaking) are missing for an attack, and all three are what the client claims, so check anything that matters.

`"player_respawn"` fires before the server sends the respawn packet, including after the End credits. A handler can change `world` and `at` for this respawn without changing the saved spawn point. `"player_change_world"` fires after the player enters a different world, including on respawn.

`"player_bed"` fires when a player gets out of a bed and before they lie down in one, also in a bed that won't do. `result` then says why. Set `allows` to true to let them in all the same, or to false to keep them up. A bed explodes in the Nether unless a handler sets `explodes` to false. `message` is what they're told. Cancelling keeps them up without a message or an explosion.

`"player_death"` fires as a player is dying, before anybody's told and before anything drops, in the region where they are. `source` is the damage type. `attacker` is the connected player who caused the fatal damage, and `killer` the one the server credits, which can be someone else: a player knocked into lava has a killer and no attacker. `weapon` is a snapshot of the killer's weapon at that moment. `direct` says whether whoever caused the damage also dealt it, so it's false for an arrow. All five can be missing.

Cancelling it keeps the player alive with `revive` health, or all of it when that's missing, and nothing else of the death happens. Otherwise `message` is what everyone's told and what the death screen shows, unless `screen_message` is set. `keep_inventory` and `keep_level` start out as the `keepInventory` game rule has them, and they don't change `drops` and `xp`. So to let a player keep everything, set both, empty `drops` and set `xp` to 0. To let them keep some items, move those from `drops` to `keep_items`. Others hear `sound`, and nothing when you cancel the event or leave the field out. What they had on their cursor or in a crafting grid isn't in `drops`: it falls when they respawn or leave, and `"item_spill"` asks about each stack, as it does about a stack you added to `drops`. As a handler runs, the player's inventory is already without what falls, and what you put in it is gone when they respawn. A plugin made from a Java plugin still finds everything there. Only a plugin with `api_version` 1.193 or newer, or one made from a Java plugin, can cancel it. Others get `denied`.

It fires after Curse of Vanishing items are gone and before anything drops. `drops` are the inventory and equipment stacks about to fall, in slot order, and `xp` is the experience about to drop; with `keepInventory` on (or for a spectator), `drops` is empty and `xp` is 0. Replacing `drops` changes what lands on the ground: an empty list drops nothing, which a graves plugin can use after storing the items. Items from separate loot tables aren't in `drops`. The death can't be cancelled. The server may send its own death message before or after this event, so don't count on the order.

### Blocks, items and inventories

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"player_break_check"` | yes | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | yes | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | no | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | yes | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | yes | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | no | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | yes | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | yes | `player`, `entity`, `item`* |
| `"orb_pickup"` | yes | `player`, `entity` |
| `"block_break_check"` | yes | `player`, `record` |
| `"block_break_committed"` | no | `player`, `record` |
| `"item_pickup_committed"` | no | `player`, `record` |
| `"world_restore_result"` | no | `request`, `world`, `record` |
| `"item_consumed"` | yes | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | yes | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | no | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | no | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | yes | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | no | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | yes | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | no | `player`, `info`, `reason` |
| `"container_close"` | no | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | yes | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | no | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | yes | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | yes | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | yes | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | yes | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | yes | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | yes | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | yes | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | yes | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | yes | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | yes | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | no | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | yes | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | yes | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | no | `player`, `changes` |
| `"menu_drag"` | yes | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | yes | `player`, `slot`, `item`*? |
| `"inventory_close"` | no | `player` |
| `"swap_hands"` | yes | `player`, `main`*?, `off`*? |
| `"item_break"` | no | `player`, `item`, `slot` |
| `"menu_result"` | no | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | yes | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | yes | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | yes | `player`, `info`, `index` |
| `"trade_result"` | no | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | no | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | yes | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | yes | `player`, `info`, `recipe`* |
| `"recipe_place"` | yes | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | no | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | yes | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) A sulfur cube has accepted a block from a player's hand. Cancel to leave both stacks in place. Changing the proposed item needs `world_write` and leaves the player's stack untouched. `old` is absent when the cube is empty. `item` is one block. Leaving it unchanged spends one as usual, except in creative mode. A replacement must be unbound, fit the equipment slot, belong to `#minecraft:sulfur_cube_swallowable` and differ in type from `old`. A failed check or a failed handler that could cancel the exchange leaves both stacks in place. The player’s inventory is reserved during the call. Ground pickups and dispensers run separately.

`"sulfur_launch"` (1.133) A potent sulfur geyser added upward motion to an entity. Reports each applied impulse, including those on players. A filter selects the launched entity. `pos` is the block and `source` is the outlet above the water. `velocity` is the added velocity and `motion` is the resulting velocity, both in blocks per tick. Changing fall distance alone gives no notification. The call is skipped if plugins have no time left in that tick.

`"jukebox_playlist_advance"` (1.73) A jukebox is about to swap discs with the container above it. Cancelling keeps both stacks in place. The cursor stays on the selected slot. A jukebox that was going to replay its old disc does so. An empty one may try again next tick. The inventory is a read-only snapshot for this handler. A failed handler that could cancel the exchange stops it too. Observers can't cancel it. What a handler changes in the container or the jukebox happens after the swap, so cancel first if you want to move the discs yourself, and give `Edit.set_slot` an `expect`. If you can't decide, cancel rather than fail: a plugin that keeps failing is disabled, and the swaps go on without it. An empty jukebox asks up to 20 times a second. For a double chest, `inventory` and `slot` cover only the half above the jukebox. Discs with too much data for an event (over 1 MiB) stay where they are while a handler that can cancel listens, and it isn't called.

`"player_break_check"`, `"block_break"` and `"player_mined"` include `input_flags` when the client has reported its movement controls. They are the last ones it reported, read on the tick the block breaks (including secondary breaks): forward 1, backward 2, left 4, right 8, jump 16, sneak 32, sprint 64. Undefined higher bits are cleared.

`"item_damage"` fires just before a player’s item loses durability. `"mob_item_damage"` does the same for a mob. `asked` is the original cost and `amount` is what remains after enchantments. No event fires for creative use, an unbreakable item or a cost reduced to zero. Cancel or set `amount` to zero to spare the item. The action still happens. Each projectile in Multishot has its own cost. A thrown trident keeps at least one point even if a plugin increases the cost.

Dispensers and a projectile’s own copy of its weapon don’t trigger these events. Neither wear event nor `item_mend` fires during a plugin’s live call. Even a `whole_world` handler can’t load a missing chunk during these three events.

`slot` uses `inventory_get` numbering (0–40) or -1 for the cursor and anything else outside the inventory. `equipment` names the equipment slot. During `item_damage` and `item_mend`, `inventory_set` on the player’s inventory currently returns `STATUS_CONFLICT`. Use the event fields instead. It only goes through while a plugin with `follows = "paper"` runs. The stack is then there before the item wears or is repaired, and one in that item’s own slot stays as you gave it. While the player finishes eating or drinking, the call returns `STATUS_CONFLICT` even then. This example saves the last point on a stack marked with `heirloom:keep` set to the integer 1 in `minecraft:custom_data`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` fires for each repair paid for with experience. `orb` is absent for mining. Cancel to give the remaining `points` to the player. Set `target` to another inventory slot to repair a different damaged item. An empty or undamaged target leaves all points to the player. The server caps `amount` at the damage on the target. Set `left` from zero to `points` to override the normal cost. Unspent experience can mend another item. A free edit ends the chain, as does the 64th event.

`send_to` changes the target, but `Mend.amount()` still reports the original item’s repair until you set an amount. By default the server uses the full `worth` on the new item, up to its damage. An explicit `amount` can repair more than the experience pays for. The cost rounds down, so a repair costing less than one point is free.

During `item_mend`, `Mend.proposal(ctx)` calls `event_mend_plan` and reads the current `target`, capped `amount`, `spent`, `left` and `cancelled` after all edits so far. If 7 `points` have a `worth` of 21, repairing 11 costs 3 and leaves 4. An explicit remainder takes precedence on a valid target. Cancellation or an unusable target leaves all the points. A later handler can change the proposal.

For a committed `mending` action, `MendSettlement.read(e)` reads `mend_slot`, `xp_spent`, `xp_left` and `xp_source` from `player_action`. The slot is the inventory index at repair time or -1 outside the inventory. The source is `orb` or `mining`. The remainder is measured before the next repair or `player_experience_gain`. Only a positive repair produces a notice. Older hosts and other actions return `none`.

This plugin refunds half the cost, rounded down, on a stack marked with `tinker:discount` set to the integer 1.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

With a listener for any of these three events, the full event, including the stack and all other fields, must fit in 1 MiB (1,048,576 bytes) and pass the NBT decoder’s 2 MiB allocation limit. If the server cannot encode or read it back, the handler receives nothing and the change counts as cancelled. The action still happens, the item stays as it was and any unspent experience goes to the player. Without a listener for that event, the game applies the usual cost.

`"player_item_wear"` tells a plugin which of a player's items lost durability in a tick. It fires on the player's next play tick, after enchantments and same-tick repairs such as Mending, and leaves out a slot with no net loss. `changes` is a list with one compound per slot: `slot` (0 to 45 in the player's own menu, or 46 for the cursor), `item` (the stack before the tick's first change to it), `max` and `left` (durability left, 0 when it broke). This plugin warns when a tool is almost gone:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` runs after `"inventory_click"` when a player can take a result from the inventory grid or a crafting table. A preview or a click that takes nothing fires no event. A shift-click or Ctrl+Q offers each batch in order. `recipe` holds the recipe ID. Editing `result` changes what the player receives without changing the ingredients or their remainders. Explicit throws then go through `"item_drop"`. Cancelling any batch or throw, replacing the menu, or writing to the player's inventory discards the whole staged click. The handler's own writes stand. During a shift-click the server checks whether the last approved output would still fit when the displayed stack no longer fits. Each batch still requires a separate decision.

Use `"player_crafted"` to count successful crafts. It reports each batch in order after the full click commits, including any drop checks. If the second batch is vetoed, neither batch is reported. Fields are read-only. `batch` starts at 1 and `batches` is the total for this click. `result` includes edits from `"craft_item"` and precedes map processing and drop edits. It does not guarantee that the stack reached the inventory.

`"player_trade"` and `"player_station_take"` run after `"inventory_click"`, before a player takes a trade from a villager or wandering trader, or a result from a stonecutter, loom or cartography table. They fire once for each take, before it uses anything up. If a shift-click, Ctrl+Q or double-click makes several, `batch` counts them from 1. A full inventory, a cursor that can't hold the result or an offer that's out of stock fires nothing. No field can be changed. Cancelling stops the click there: what it took before stays, and the player is sent the menu again. The same happens if a handler changes the merchant's offers, what's selected in a station, or the player's inventory, cursor, selected hotbar slot, menu, world, game mode or position, and what the handler did stands. Killing the player or removing the merchant or the block waits until the whole click is done, so a handler that does that should cancel as well. A thrown result then goes through `"item_drop"`. Both run on the client's budget, and a take is refused if that skips your handler. Menus from `inventory_open_virtual` fire neither.

`"item_pickup"` runs when a player can collect at least one item. `item` is the full stack offered. Since 1.193 a handler can put another stack in it, which is picked up in its place. Cancelling leaves it on the ground for another attempt. Inventory edits apply before the transfer, so even an allowed attempt can move fewer items or none. If a handler queues removal of the entity, it should cancel the pickup too.

Since API 1.108, `remaining` estimates how many items would stay on the ground before any handler runs. Inventory edits can change the result. For actual gains, use `"item_pickup_committed"`. Set `show_pickup` to `false` to hide the collection animation for everyone tracking the item, including the collector. It starts `true` on every offer. The server normally sends the animation only when the whole stack is taken. It still removes the collected entity if you hide the animation. Hiding it silences the pickup sound too, since clients play it with the animation.

API 1.4 adds three events for plugins that need an action record: `"block_break_check"`, `"block_break_committed"` and `"item_pickup_committed"`. They need `events` and `action_audit`. Records can reveal container contents and private inventory data, so an operator who doesn't trust a plugin with those should deny it `action_audit`.

`"block_break_check"` follows an allowed `"player_break_check"` before simulation. It covers direct and plugin-requested mining. A veto or a failed check prevents removal. A veto cannot be cleared. A disabled guard continues blocking mining until you fix or remove it and restart. Check startup messages to make sure the guard loaded. An absent listener provides no protection.

All three events have a `player` and an immutable NBT compound `record`. Handlers can read call metadata, `event_flags`, `event_cancelled`, the player's name and UUID, configuration and their own data, and can log. Checks can cancel. On a committed event, `event_cancel` returns `denied`. Only committed events can write plugin data, with `persistence`. Other calls return `STATUS_WRONG_PHASE`.

- Each record contains `schema` (Int 1), session-local `op` (Long), `actor` (UUID string), `name`, `world` (dimension ID), `tick` and `time` (Unix milliseconds). Only committed records have `sequence`, a session-local counter shared by removals and pickups. A skipped or oversized notification can leave a gap. A sequence alone cannot prove complete history.
- Break records share `op`, `origin` and `secondary` with the ordinary mining check. They include `pos` (three integers), `before` (block state) and, if present, `before_entity`. A check sees the block before loot is unpacked. `"block_break_committed"` describes the removal, including `after` and optional `after_entity`. Its `spills` list links a container `slot` to a spawned item's `uuid` and `stack`. `complete` covers only the traced container contents at spawn. It excludes the block's own drop, neighboring blocks and later merges.
- `"item_pickup_committed"` fires only when the inventory gains items. It includes the dropped entity's `uuid`, offered `stack`, actual `gained` count, `remaining` count on the ground and changed `slots`. Each row has the player menu `slot`, optional `before` and `after`. Creative overflow can remove a drop without adding anything.

API 1.5 adds `"world_restore_result"`, the outcome of a `world_restore` call. It fires in the global instance of the plugin that made the call, and only there, with the call's `request` number, the `world` handle and an NBT compound `record`. Subscribing needs `action_audit`. [Restoring changes](worlds-and-blocks.md#restoring-changes) describes the plan and the record.

Use `player_teleport_request` when the plugin needs to know how the move turned out. Match its number to `request` in `"player_teleport_result"`. An error or a failed command leaves no trip. The server processes up to 16 requests per tick after ordinary handoffs. It asks for missing chunks through the terrain queue and retries up to 100 times. A redirect needs its chunks ready immediately. The result arrives in a later global call. A reload or disable ends delivery to the old instance. `moved` confirms the server changed the position, even to the same place. It does not wait for the client. With more than 16 requests waiting, each gets a try less often than once a tick. A try that finds the terrain queue full doesn't count, up to 1,200 of them. A request can wait for seconds, so it may take the player away from where a newer teleport put them. One player can have 8 requests waiting and the server 256, over all plugins. `unavailable` also covers a player who is dead or respawning. A server stop ends the waiting ones without a result. Later versions may add reasons, so take one you don't know as not moved.

The server sends `"player_profile_result"` in a later global call only to the plugin instance that requested the [profile lookup](players.md#account-profiles), even on a cache hit. Match `request` to the positive `i64` returned by the call. Disabling or reloading the plugin ends delivery to that instance.

Use `"player_break_check"` to protect a block before removal, including a break requested by a plugin. The initial hit may already have triggered a block effect. A handler can query, log or cancel. Once a handler vetoes removal, a later handler cannot undo that veto.

An observer only needs `events`. A handler that can veto a break also needs `protect_mining`. If that handler fails, the server denies the break. If the plugin is disabled after repeated faults, mining stays blocked until you fix or remove the plugin and restart.

Since API 1.47, a plugin that doesn't protect anything can let mining go on without its handler once it's disabled, with `required: false`:

```calx
@on("player_break_check", required: false)
```

While the plugin runs, a call that fails still denies its break. The default is `true`, and a plugin that protects blocks should keep it. If a plugin has two handlers at the same priority, both need `required: false`. On a server older than API 1.47, mining still stops without the handler. Without the SDK's attributes, call `event_set_required` during load.

Use the player's UUID and a local rule in the check. You can read plugin data or configuration, but you cannot call `permission_check`, inventory functions or other services here.

To request another block, declare `events` and `mine_as_player` in an API 1.2 manifest. Subscribe to `"player_mined"` in the region and `"player_break_result"` globally.

Since API 1.4, set `instant_xp` on each `player_mined` call to deliver its queued `xp` directly. Each original orb value goes through Mending first. Other orbs remain in the world. A missing decision, a changed tool or an unavailable queue leaves normal drops alone. An ordinary repair to the same held tool preserves the original request window.

Wait for a successful survival harvest with `secondary = false`. Call `try_break_as_player(player, world, pos, expected, origin)` in the region with the target's exact block state and the original operation number. Only the latest direct harvest can authorize requests, for up to 200 ticks. Choose the targets and pace in your plugin. The server rechecks the player, world, region, reach, block and tool on a later tick.

Normal reach still applies when the player moves. To finish a group outside that reach, request `mine_as_player` and `mine_from_origin` alongside `events` in an API 1.6 manifest. The server then also accepts targets up to 16 blocks from the original block, measured between centers in three dimensions. The operator can change the distance for one plugin with `mining-origin-radius` (1 to 64) under `[plugins.<id>]` in `plugins/capabilities.toml`, for example `mining-origin-radius = 32`. It grants no capabilities. Any other value is logged, and 16 is used. Additional breaks never move the center or extend the 200 ticks. Teleporting interrupts the series. Loading, region, tool and protection checks still apply.

In API 1.6, a `player_break_result` with `reason = "denied"` and `check_failed = true` means a required `player_break_check` or `block_break_check` handler failed or could not run. An ordinary veto alone leaves the field absent. A skipped observer cannot set it. The field does not identify a specific budget.

Send the request from the direct event, a region command or a scheduled task for that player. A broken tool, an expired origin or a changed target can return `STATUS_CONFLICT` immediately. A target that changes after queuing gives `stale`. The server queues up to 256 requests and processes up to 16 per tick.

Keep the returned request number. Only the requesting plugin receives the result. Count a harvest only when `reason` is `mined`. A requested break carries its own `op` and the same `origin`. Ignore events with `secondary = true` when starting a series. Discard outstanding IDs on reload or disable. If you run out of callback budget, you can miss a result. Never assume a missing result means the block is still there.

**Mining observations (API 1.9).** Request `mining_observer` in the manifest. Under `require-trusted-plugins=true` the operator must grant it explicitly, even to a trusted plugin; otherwise it's given unless `deny` lists it. It allows reads only. The server keeps a history only while a running plugin has it, and forgets it once none does. In a player region callback, call `player_mining_views(player, after)` with zero first, then use `next` for that session and world. Each NBT page holds up to 32 of the last 128 rows. Stop on an empty page. Discard prior conclusions after a gap, invalidation, session change or world change.

A row records a mining action or a nearby queued presentation, one within 6 blocks on each axis of the player's last dig and at most 3 ticks after it. A packet a plugin translated, intercepted or laid fake blocks over isn't read, and makes an `invalidated` row. A packet provides no proof of delivery, sight or intent. Unknown data stays unknown. A fake can cover a real ore. Only sparse decoys have a local group ID. Ignore full mode, ambiguous groups and corrections without a known cause. Read `mining_visibility_settings()` and `mining_visibility_stats()` globally or in a region. Samples refresh every 20 ticks. Stats are unavailable during recording and replay. With anti-xray on, `player_mining_views` and both profile calls return `not_found` there too, since what a player was shown depends on timing a recording doesn't keep. Settings changes require a restart.

A row's fields are `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`, each present where the server knows it. `prior` and `current` describe an image as `real`, `concealed`, `fake`, or `unknown`. `cause` is one of `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. After a decoy is taken back, `prior` gives the decoy's `state`, its vein's `group`, `underlay = "ground_only"` where nothing valuable was under it, and the `tick` its chunk was queued. `kit.read_mining_views` decodes a page. `type` is one of `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Rows also carry `seq`, `gamemode`, `secondary`, `origin` and `restored`, which is 1 where what was hidden is shown as it is. An image also has `packet`, `tick` and `source`, which is `single`, `section`, `chunk` or `chunk_repair`, and `chunk_packet` where its chunk's packet was noted. A fake one has `mode`, `veins` or `full`, and `underlay`, which is `mixed_or_unknown` where it isn't `ground_only`. After an invalidation its kind and the row's `cause` are `invalidated`.

**Strict ray profile (API 1.9).** The separate `visibility_control` capability, granted the same way, allows `player_visibility_profile(player)` and `player_set_visibility_profile(player, revision, profile, ticks)` in the player's region. Use the revision just read. When `strict_supported` is set, `strict_rays` disables predictive lookahead for 1 to 1200 ticks. Read back after the next watch step. The owner can clear with `ordinary` and zero ticks. The profile also ends when the player changes world or turns spectator, when its plugin is disabled or loses the capability, and when plugins are reloaded. Shared decoy encoding stays fixed. A correction's `cause` is unknown if changes overlap or the evidence is incomplete. Never infer an actor from timing.

**Ordered batches (API 1.6).** Declare `events` and `mine_as_player`. Subscribe to `player_mined` in the region. Batches do not send `player_break_result`. After a direct harvest, use `queue_breaks(ctx, player, world, origin, targets, reserve)` from `calcite.kit` or the raw `break_blocks_as_player` call. Save the returned ticket.

Submit 1 to 1024 distinct `BreakTarget` entries with a position `pos` and exact runtime state `expected`. Set `parent` to zero for an independent target or to the one-based index of an earlier neighbor touching by face, edge or corner. If that neighbor fails, the child gets `blocked`. Use `reserve` to keep a minimum amount of tool durability. Zero allows normal wear. A break refused to protect that minimum gets `tool_reserve`.

The server can queue 4096 batch targets in total. An invalid list queues nothing. A valid list can take several ticks and succeed only in part. The original 200-tick window, loaded chunks, region, reach, tool and protection checks still apply to each target.

Batch slots are shared across plugins. Each player can queue up to 2048 targets at once. The server rotates through players one block at a time and keeps each player's tickets in order. Multiple tickets give no extra turns. If the queue is full, wait before submitting a smaller list. A rejected submission returns `budget_exceeded` without a ticket. Waiting does not extend the original deadline. A player's batches also wait while that player digs another block, and end if the player breaks one directly. Single requests do not wait.

The server handles up to 32 requested breaks per tick across all players, including up to 16 single requests. Split larger jobs across tickets. Parent indices are local to a ticket, so wait for a confirmed `mined` result before continuing a branch on another ticket. Submitting more work does not restart the 200-tick window. Plugins choose which neighbors to include.

Starting next tick, call `poll_breaks(ctx, ticket, offset)` in a region or globally, or read `break_batch_result` directly. Start `offset` at zero. Each page has up to 64 settled `results` in submission order. Count only `mined` as success, but advance by `results.len()` including failures. On an empty page, keep the same offset and wait until the next tick. Stop when `complete()` is true, meaning the page ends at `count`, the total number submitted. Tickets belong to the plugin instance and expire 200 ticks after completion. A reload or an expired ticket can give `not_found`. Never retry a break just because its result is missing.

`"inventory_click"` runs on the client's budget. Cancelling it leaves everything where it was. The client has moved the items already, so the server sends back each slot the client says it changed, and the cursor, or the whole menu when the click's state ID is an old one. Its inventory is a read-only snapshot in menu slot order, valid only in that handler. `slot` is -999 for a click outside the window, and `carried` is the stack on the cursor, missing when there is none.

`"recipe_book_place"` runs before the recipe book moves a player's items into the crafting grid or furnace they have open, which `"inventory_click"` doesn't hear of. Cancelling it moves nothing. It comes even where the player has too few items, as the book then only shows what's missing. `all` is true for a shift-click, which asks for as many as fit. `inventory` has the slots of the open menu, as in `"inventory_click"`. A plugin that keeps a player's items in place needs both events. It also runs before a plugin's `crafting_transfer` moves anything, with the recipe the items would make.

`"player_attack_entity"` fires before a player's own hit on any entity they can reach, including players, item frames, armor stands and vehicles. It doesn't fire for projectiles.

`"player_block_contact"` fires when a player touches one of the blocks below. Cancel to skip just this block's reaction for this contact. The same block can ask again next tick. The blocks are fire, lit campfires, cacti, filled cauldrons, cobwebs, powder snow, honey blocks, bubble columns, sweet berry bushes and wither roses. The list covers built-in blocks only, not plugins' own, and later versions may add to it. If a budget skips your handler, the block still acts. What a handler does to the player, such as a teleport, happens after every block of the step has acted. The server asks in movement order before combining the effects. Fluid contact, fall rules from tags and entering the block for advancements still count. Client movement can be predicted locally.
`"player_spin_contact"` fires before a player spinning with Riptide strikes a player, mob or armor stand. Cancel to skip that target. The spin can reach the next one in the same tick. An accepted hit ends the spin and reverses the player's motion as usual. A client can still predict a bounce. While a skipped target stays in reach, the event fires for it again each tick. If a budget skips your handler, the target is skipped. Spins started with `player_spin_attack` fire it too. The spin's own hit doesn't fire `"player_attack_entity"`, so a plugin that protects entities needs both events.

`"player_boxes_changed"` fires when a player goes into or out of a box this plugin tagged in `set_guards`, by any way, once a tick at most and after the move. `BoxesChanged.of(e)` in `calcite.world_tools` reads the tags. Boxes with the same tag are one place. It can't be cancelled: refuse `ACT_ENTER` or `ACT_LEAVE` in the box for that.

`"player_experience_gain"` fires when a player picks up an orb (`reason` is `orb`) or gets the experience of a harvest with `instant_xp` (`mining`), after Mending takes its share. Set `amount` to a whole number of at least 0, such as twice as much for a booster. Cancelling gives nothing, but the orb is still used up. Changes a handler asks for apply after the current step. Experience from commands, advancements and plugins doesn't fire it, so a handler can give experience without being called again.

`"player_level_change"` fires when a player's level changes for any reason, at the next plugin barrier. Several changes in between arrive as one, from `old_level` to `new_level`, so levels can be skipped. Dying and losing the levels fires it on respawn. Joining doesn't fire it.

`"anvil_prepare"` fires when an input changes or a player types a name while the first slot holds an item. The client sends a name for each keystroke. A handler can replace `result` or supply one for inputs that vanilla rejects. It can also change the `cost` in levels, the number of `materials` taken from the second stack and the `limit` at which a job becomes too expensive. The first stack is always consumed. When vanilla has no result, `materials` defaults to the entire second stack. Set `cost` to 0 for free work. Cancelling leaves no result.

When vanilla caps an enchantment, `uncapped` and `uncapped_cost` give the alternative item and price. `uncapped_cost` can exceed 32767. The `lift_caps` method of `AnvilWork` in `calcite.enchanting` selects that item and limits `cost` to 32767. This example doubles the price and sets the highest payable cost to 60 levels.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

The client displays "Too Expensive!" for costs of 40 levels or more outside creative mode. It still permits taking the result when the server allows it. The menu adds a gray line with the price to the preview's tooltip for these results. That line disappears on pickup.

`"grindstone_prepare"` fires when an input changes and at least one slot holds a stack. `GrindstoneWork` in `calcite.enchanting` lets a handler set the result and the experience range. The server draws between `xp_min` and `xp_max` when the player takes the result and consumes both stacks. Set both fields to the same value for an exact award, or both to 0 for none. Both input slots still accept only items that vanilla allows, namely items that can take damage or have enchantments.

The client predicts vanilla results. A click sent before a changed result arrives takes nothing. If a shift-click moves only part of a stack, the player drops the rest only when a plugin changed the output item or count. A price change alone keeps vanilla behavior. Failed handlers lose their edits. If a handler runs out of time before it can start, the menu waits for a later tick before offering a result. Reloading or disabling plugins refreshes open menus. Virtual menus skip these events.

`"smithing_prepare"` currently fires only when a matching smithing recipe produces an item. Treat `recipe` and `result` as optional. With `SmithingWork` in `calcite.enchanting`, a handler can replace `result` or clear it with `clear_result(ctx)`. Set `template_cost` and `addition_cost` from zero through the amount in the respective slot. Each take consumes one base and the agreed charges. With a listener, a shift-click takes one result and the next requires a fresh decision. The client has no label for custom ingredient costs.

An anvil, grindstone or smithing table may include the same large stack more than once in a preparation event. These three events have extra room for the copies. If the event still exceeds the size limit, the server skips the handlers and uses the vanilla result and costs. The server logs a warning once per event type.

`"enchanting_prepare"` fires when the item or lapis lazuli in an enchanting table changes while the item slot is occupied. Each of the three entries in `offers` contains the required level (`required_level`), all granted `enchantments` and a visible hint (`clue` and `clue_level`). The last handler's offers determine what the buttons show and give. Handlers can offer enchantments for items with `enchantable` set to false. Cancelling clears all offers. The client sends the button number. If the offers change while a press is on its way, the server uses the new offer at that button.

When a handler changes the enchantments and leaves the hint alone, the server selects a hint from the updated offer. The handler can also choose another hint explicitly, or use an empty `clue` to hide the tooltip. The client requires 1, 2 or 3 levels and as much lapis lazuli for the respective buttons.

`"enchanting_apply"` fires when the player selects an affordable offer. Read `required_level` for the level needed to select it and `clue` and `clue_level` for the displayed enchantment, if any. A handler can change the item, `enchantments`, the `levels` actually charged and the `lapis` consumed. The server checks the player, the open menu and the payment again before spending anything. Cancellation or a failed check stops the enchantment. `TableOffers` and `TableEnchant` in `calcite.enchanting` read the two events. This plugin adds Mending to the last offer when at least 30 bookshelves reach the table and charges 5 levels for that offer.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

The player's seed changes after each enchantment. `player_enchantment_seed` reads it and `player_set_enchantment_seed` sets it, refreshing offers at an open table on the next tick. A seed set during `"enchanting_apply"` survives the enchantment. A failed handler loses its edits. If a handler has to wait until a later tick, offers stay empty or a button press does nothing. Reloading or disabling a plugin refreshes open tables.

`"player_advancement_criterion"` fires before the server records a new criterion, except during live plugin calls. Cancel it to skip just that criterion. The player keeps previous progress and can earn it later. When granting a whole advancement, `/advancement` tries every missing criterion and counts the advancement once if any were granted.

`"player_advancement_awarded"` fires when a criterion completes an advancement, before rewards and announcements, which may be delayed. `advancement` is the registry ID and `criterion` names the final criterion. Revoking and completing the advancement again fires the event again. Duplicate grants and completions during live plugin calls, including `live_player_grant`, do not fire it.

The usual client budgets apply. If a budget runs out, a handler can miss the notification. During this event, `inventory_set` on the event player’s inventory returns `STATUS_CONFLICT`. Schedule inventory changes for after the action.

API 1.4 can update buttons without reopening the screen. Subscribe to `"virtual_menu"` with `events` and `virtual`. In the callback that calls `inventory_open_virtual`, call `inventory_track_virtual(inventory, key)` once. Save the returned `view` with the player's UUID. Different players may use the same `key`.

Wait for `opened`. On `click`, the snapshot stays read-only. In a region callback for the same player, use `inventory_edit_virtual(player, view)` and `inventory_set` with `world_write` to change only the top `size` slots. The server applies the edits together, keeping the window and cursor stack. A failed write or callback discards the edit. A cancelled `inventory_click` prevents the owner's click notification. In a menu that `inventory_set_virtual_interactive` lets players move items in, `click` comes once they've moved, and `closed` has an `inventory` too, with what the menu's slots held. Only one edit or close can be pending for a view. Later handlers get `STATUS_CONFLICT` until the server applies it. If a handler fails or its edit is discarded, the next handler can try again.

Use `inventory_close_virtual(player, view)` to close the menu. Forget the view on `closed`, `rejected` or reload. A disconnected player may have only a `uuid`. Never keep inventory handles across callbacks. Discard saved view IDs when the player disconnects or you receive `"hot_restart_adopt"`. View IDs belong to one server run.

A `"block_break"` can't be cancelled once the advancement rewards it sets off run something the server can't take back, such as a plugin command or a change to another player: by then the block is gone and the reward has run, so `Event.cancel` returns `denied`. Nor can one whose break updates a block a plugin claims with `"block_rules"`, since the server can't ask that plugin ahead of the break. Its `drops` and `xp` can still be changed, except a kind of which some has already spawned, such as a chest's contents or a furnace's XP. `ctx.event_flags()` tells the handler beforehand. Plugins made for Paper also hear of a block that isn't going to break: cancelled from the start where what a creative player holds can't break it, such as a sword, and with `stays` where only game masters may. If one of them takes the cancel back, the first kind does break, and then every other plugin hears of it as of any break. No other plugin is told of one that doesn't.

`"block_place"` fires after interaction and placement checks, before the server writes the block or consumes the item. `pos` is the destination and `against` is the block the player clicked or targeted on water. Cancelling leaves the world and the held stack unchanged by the placement. A valid replacement `state` is placed instead of the item's state; invalid states and edits to multi-block placements such as beds and doors leave the original state in place. For a block with a block entity, `data` is what that will have, as the item gives it. A handler can change it, and the block gets it once it's placed.

`"item_drop"` runs before a player throws a stack from a hand, bundle, cursor or menu slot, including creative drops. For clicks it runs after `"inventory_click"` allows the click. Cancelling keeps the source intact and resends the menu. A creative drop creates an item, so cancelling it adds nothing to the inventory. Editing `item` changes what lands on the ground. The original quantity still leaves the source. Death drops and items returned when a menu closes use separate paths. The server rejects a stale drop if a handler rewrites the source slot, even with an identical item. For a menu click, this includes every player slot that the click would write back.

For an ordinary container, `"container_open"` fires after any loot table is unpacked, before the menu opens. `pos` is missing for a container that isn't a block, such as a chest minecart. Its `inventory` handle is valid only during that handler. Use `inventory_size` and `inventory_get` to read it. For block containers, ender chests, and container vehicles, non-observing handlers can also use `inventory_set` when the player is not a spectator. Later handlers see staged writes, but they are applied only if the open succeeds. Cancelling prevents the menu from opening and resyncs the player's inventory without undoing loot generation.

**Reserved loot (API 1.62).** At the top level of `plugin.toml`, request `reserved_loot` and list 1 to 32 rules. Each rule pairs a block entity ID with a loot table directory ending in `/`.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

The reservation covers matching chests and barrels with no stored stacks. Hoppers and hopper minecarts cannot move items in or out. If both halves of a double chest are loaded and only one matches, the chest stays shared. At load time, Calcite warns if two plugins claim overlapping loot table directories for the same block type or the owner has no `"container_open"` handler able to approve an open. A handler at `Observe` priority can only watch. In either case, the affected containers stay closed.

**Protect the block.** Breaking or blowing up a reserved chest or barrel drops none of its loot and removes its loot table for everyone. Cancel `"block_break"` where possible. To veto removal before it happens, use `"player_break_check"` with `protect_mining`. In `"explosion"`, remove the block from `blocks` without changing `power`.

Since API 1.62, `"container_open"` for a reserved block includes `pos` and the owner's ID in `reserved_by`. All handlers see an empty, read-only inventory. Only the owner can set `loot_action`. Choose `LOOT_ACTION_RESUME` (1) to reuse a saved view or `LOOT_ACTION_ROLL` (2) to roll loot for this player. Set `LOOT_ACTION_NONE` (0) to withdraw the request.

Both `loot_action` and `loot_result` use the `LootAction` enum. Only the owner gets a second call, with the approved action in `loot_result`. Its read-only inventory is empty for a saved view or contains the new loot. The block keeps its table. Open a tracked virtual menu in a player task. The owner never receives `"container_open"` for its own reserved menu. To confirm that the menu opened, wait for `"virtual_menu"` with `phase` set to `opened`. Other plugins can still veto that menu's `"container_open"`, which omits `pos` and needs no `loot_action`.

By default, the withdrawal check covers all the owner's tracked take-only menus (`take` nonzero, `put` zero). To limit it to particular keys passed to `inventory_track_virtual`, set `reserved_loot_view = 7` or `reserved_loot_view = [7, 9]` at the top level of `plugin.toml`. You can specify 1 to 32 nonnegative integer keys.

To protect deposits and withdrawals in the same menu, set `reserved_loot_deposits = true` at the top level of `plugin.toml` and list the keys in `reserved_loot_view`. The same checks then cover tracked menus with a listed key and nonzero `put` and `take` masks. The default is `false`. The key needs `api_version = "1.70"`. An older server still loads the plugin, but ignores the key and lets deposits through without asking. To prevent that, have the plugin fail as it loads if `ctx.abi_version()` is below `0x10046`, which is 1.70.

On the private `loot_prepare` call for a two-way menu, `inventory` is a read-only preview of the top slots after the proposed click. Refuse the click if you cannot save those slots. The preview does not confirm a transfer.

For these menus, check `reserved_by` and `reserved_view` in `"inventory_click"` (API 1.62). Only the owner can approve the click. It must set `loot_approve = true` on both calls. After the other checks pass, the owner alone gets the second call with `loot_prepare = true`. Record a pending transfer before approving that call. To withdraw approval on either call, set `loot_approve = false` before returning. Save the actual slot contents from the matching `"virtual_menu"` notification before allowing another transfer. If that notification doesn't come, for example because a teleport took the player away, the first `"inventory_click"` call for the next click has the current slots in `inventory`. The `closed` phase has the final ones.

For reserved opens and clicks, any error from a handler that can veto the action counts as a veto. Missing approval also stops the action.

On busy ticks, Calcite can defer reserved opens and clicks, along with the owner's one-shot player tasks. Queued actions stay in order for each connection. Calcite rejects stale shift-clicks that would deposit items from the player's inventory or withdraw items from a menu slot that has changed.

Set `inventory_events_actor_only = true` in `plugin.toml` only if `container_open`, `inventory_click` and `virtual_menu` can work with just the acting player in the player list. A broadcast uses the shorter list only if every enabled plugin listening to that event opts in.

`"container_close"` fires once when an open menu closes or is replaced, including virtual menus. On disconnect it runs before `"player_quit"`. The read-only `inventory` snapshot contains just the container slots as the menu closed. It expires when the handler returns. You can't cancel the close or open a virtual menu from this handler. A refused open and closing the player's own inventory don't fire it.

`"container_closing"` fires before that, while the menu is still open with everything in its slots and on the cursor. `menu_info` and `inventory_find` show it as it is, and `inventory_set` changes it. What a handler takes out isn't given back to the player, also when they're leaving the server. You can't cancel the close, and a menu that the handler opens comes after it.

### Entities

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"player_natural_spawning"` | yes | `player`, `world`, `radius`* |
| `"entity_construct"` | yes | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | yes | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | yes | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | no | `entity`, `world` |
| `"player_shear"` | yes | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | yes | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | yes | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | yes | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | yes | `entity`, `player` |
| `"entity_breed"` | yes | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | yes | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | yes | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | no | `entity`, `reason` |
| `"entity_left"` | no | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | yes | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | yes | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | yes | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | yes | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | yes | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | yes | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | yes | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | no | `player`, `effect`, `active_again` |
| `"player_action"` | no | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | no | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | no | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | no | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | no | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | no | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | yes | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | yes | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | no | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | no | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | no | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | yes | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | yes | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | yes | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | yes | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | yes | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | yes | `entity`, `target`*? |
| `"entity_combust"` | yes | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | yes | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | yes | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | yes | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | no | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | yes | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | yes | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | yes | `entity`, `owner` |
| `"creeper_charge"` | yes | `entity`, `bolt`? |
| `"entity_knockback"` | yes | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | yes | `entity`, `at` |
| `"item_merge"` | yes | `entity`, `target` |
| `"potion_splash"` | yes | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | yes | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | no | `player`, `hand`?, `saves`* |
| `"slime_split"` | yes | `body`, `world`, `count`* |
| `"stand_swap"` | yes | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | yes | `entity`, `had`, `air`* |
| `"merchant_offer"` | yes | `entity`, `offer`* |
| `"xp_bottle"` | no | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | yes | `entity`, `targets`* |
| `"entity_moved"` | yes | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | yes | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | no | `entity`, `hand`?, `saves`* |
| `"object_damage"` | yes | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | yes | `body`, `world`, `pieces` |
| `"armor_stand_death"` | yes | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | yes | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | no | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | yes | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | yes | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | yes | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | no | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | yes | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | yes | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | yes | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | yes | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | yes | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | yes | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | yes | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | yes | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | yes | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | no | `entity`, `world` |
| `"entity_track"` | yes | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | no | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` and `"portal_touch"` fire as the tick ends, for what happened in it. The entity of `"entity_left"` is gone by then, so read `body`. Unlike `"entity_coming"`, `"entity_add"` also fires for what loads with its chunk or comes from another dimension.

At the next plugin barrier, `"entity_target"` compares the target before the first change in a mob’s turn with its current target. No event fires if they match. Cancellation restores the old target if still available, otherwise clears it. It cannot undo an attack the mob already made.

What did the harm may be gone by the time an event names it: a snowball that hit, a potion that broke, TNT that went off. Calls find nothing for its handle then, so read what it was in `gone`.

`"player_lunge"` fires as a player's spear is about to push them, after what the stab itself did and before it wears, tires them or is heard. A stab that pushes nobody, as with too little food, doesn't fire it, and neither does a mob's.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` and `"player_exhaustion"` can fire every tick for each entity they're about. Keep these handlers quick.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` and `"vehicle_tick"` can fire every tick for every mob or vehicle there is, so only subscribe where you need them. All but the first fire as the tick ends, and so do `"entity_track"`, `"equipment_change"` and `"player_statistic"`. Cancelling one of these undoes what happened, or holds from the next tick on.

`"entity_act"` covers what mobs, players and other entities do that has no event of its own. `act` says what they do, and the other fields depend on it. Fields marked with `*` in this table can be changed.

| `act` | What happens | Fields |
| --- | --- | --- |
| `fall_in_love` | A player feeds an animal, and it's ready to breed. | `other`: the player. `amount`*: for how many ticks. |
| `fertilize_egg` | A turtle, a frog or a sniffer mates and will lay eggs. | `other`: its partner. `amount`*: the experience it gives. `data`: `breeder`, the UUID of the player who fed it. |
| `go_home` | A turtle sets off for the beach where it lays its eggs. | |
| `dig` | A turtle starts to dig a nest. | `at`: where. |
| `lay_eggs` | A turtle lays its eggs. | `at`: where. `amount`*: how many. |
| `regrow_wool` | A sheep that ate grass gets its wool back. | |
| `dye` | A player dyes a sheep or a pet's collar. | `other`: the player. `word`*: the color. |
| `sit_down`, `stand_up` | A pet, a fox or a panda sits down or gets up. | |
| `tell_death` | A pet died, and its owner is about to be told. | `other`: the owner. `data`*: `message`, what they're told. |
| `enter_block` | A bee goes into its hive. | `at`: the hive. |
| `change_career` | A villager takes up a profession or loses it. | `word`*: the profession, `minecraft:none` where it loses it. |
| `restock_trade` | A villager restocks a trade. | `data`: the trade. |
| `get_angry` | A zombified piglin gets angry. | `other`: at whom. `amount`*: for how many ticks. |
| `fall_asleep`, `wake_up` | A bat goes to sleep or wakes up. | |
| `shiver`, `warm_up` | A strider gets cold or warm. | |
| `ready_potion`, `drink_potion` | A witch takes out a potion or has drunk it. | `data`*: the potion. |
| `throw_potion` | A witch throws a potion. | `other`: at whom. `data`*: the potion. |
| `notice_stare` | An enderman checks whether a player stares at it. | `other`: the player. `amount`*: 1 if it minds, otherwise 0. |
| `escape` | An enderman has teleported by itself. | `at`: where it was. `word`: why, one of `runaway`, `stare`, `indirect` and `critical_hit`. |
| `cast_spell` | An evoker or an illusioner casts a spell. | `word`: the spell. |
| `ignite` | A player lights a creeper. | `other`: the player. `amount`*: how many ticks until it explodes. |
| `puff` | A pufferfish puffs up or shrinks. | `amount`: how far, from 0 to 2. `was`: how far before. |
| `choose_container` | A copper golem picks a container to go to. | `at`: the container. |
| `judge_item` | A copper golem checks whether its item goes into a container. | `at`: the container. `data`: the item. `word`*: `yes` or `no`. |
| `suspect` | A warden's anger at somebody changes. | `other`: at whom. `amount`*: how angry it is. `was`: how angry it was. |
| `appear` | An elder guardian appears on a player's screen. | `other`: the player. |
| `spring_trap` | A skeleton horse's trap goes off. | |
| `phase` | The ender dragon enters another phase. | `amount`*: the phase's number. `was`: the one before. |
| `load_crossbow` | A mob or a player has loaded a crossbow. | `word`: `mainhand` or `offhand`. `amount`*: 0 lets them keep the ammunition. `data`: the crossbow. |
| `pose` | A mob or a player has changed its pose, which can't be cancelled. | `word`: the pose. `amount`: its number. `was`: the one before. |
| `stick_arrows` | The number of arrows stuck in a mob or a player changes. | `amount`*: how many. `was`: how many before. |
| `damage_item` | Something a mob wears takes damage. | `word`: the slot. `amount`*: how much. `data`: the item. |
| `ride_jump` | A horse or a camel jumps with its rider. | `other`: the rider. `amount`: how hard. |
| `merge_orb` | An experience orb takes in another. | `other`: the other orb. |
| `explode` | A firework rocket explodes. | `at`: where. |
| `name` | A player names an entity with a name tag. | `other`: the entity. `data`*: `name`. `amount`*: 0 lets it despawn all the same. |
| `lock_age` | A player stops a young animal from growing up, or lets it grow again. | `other`: the animal. `amount`: 1 or 0. `word`: the hand. `data`: the item. |
| `change_frame` | A player puts something into an item frame, turns it or takes it out. | `other`: the frame. `word`: `place`, `rotate` or `remove`. `data`*: the item. |
| `smash` | A player hits an entity with a mace after a fall. | `other`: the entity. `amount`*: 1 if it's a smash attack, otherwise 0. `data`: the mace. |
| `lower_shield` | A hit disables a player's shield. | `other`: who hit. `amount`*: for how many ticks. |
| `ready_arrow` | A bow or a crossbow picks an arrow a player carries. | `data`: the arrow. Cancelling moves on to the next one. |
| `reset_cooldown` | A player's attack starts to charge again after a hit. | `other`: whom they hit. `amount`: how far it was charged, from 0 to 1. |
| `wait_for_xp` | A player waits before they pick up another orb. | `amount`*: how many ticks. |
| `spectate`, `stop_spectating` | A spectator starts or stops looking through an entity's eyes. | `other`: the entity. |

`"entity_go"` is the same for how mobs get about. `act` is `find_path` (`at` is where it leads, `other` whom it's after), `jump`, or what a slime does: `wander`, `swim`, `chase` (`other` is whom) and `turn` (`amount`* is the direction in degrees).

Mobs ask some of these over and over, such as a stare, a spell or a slime's way. The answer then holds from their next tick on.

`"entity_coming"` fires as an entity comes into a world, before any player sees it and in time to change it through its handle. Cancelling keeps it out. A mob that was to turn into another stays as it is then, and an item used to place or throw the entity isn't used up. Set `spends` to false to let the player keep what they throw. What's saved or generated with its chunk or comes from another dimension doesn't fire it. What a plugin's call spawns at once fires it when the call has ended. It's in the world by then, and cancelling takes it out.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` and `"hanging_break"` fire before the thing happens, so cancelling leaves everything as it is. The same thing can come again right away: a mob standing in fire burns for longer every tick, and one that may not have a target looks for one again. A player is in a fire for a second before they burn, and `"entity_combust"` fires only from then on. Keep these handlers quick.

`"entity_mount"` and `"entity_leash"` fire both when it starts and when it ends. Where you keep a rider from getting off, they aren't teleported either. A player who dies gets off as they come back. A mob that dies, a rider whose vehicle is gone and a lead stretched too far come off whatever a handler says.

`"entity_knockback"` fires before a hit or an explosion pushes a mob or a player. One hit can push twice, once for itself and once for a sprint or an enchantment, and fires it each time. Set `push` to change what's added to their motion.

`"entity_damage"` fires when a player or a mob is about to be hurt. It isn't immune to the hit, and its shield, armor and damage cooldown have done nothing yet. Cancel it and the hit never came: no damage, push, sound or cooldown. `amount` is what the hit deals before a shield and armor. `knockback` is the push that comes with the damage, 0.4 or 0, without the extra push of a sprint, an enchantment or an explosion. Set either to a finite number, at least 0. `guards` is what its shield, armor, effects and enchantments will take off `amount`. Set `final` to have exactly that much taken instead. A hit the cooldown ignores doesn't fire it, so standing in lava doesn't fire it every tick, and for a stronger hit during the cooldown `amount` is only what's past the last hit. The hits after are measured against the hit as it came, whatever a handler made of it. Damage a plugin deals with `entity_damage` fires it too, and so does what a [live instance](live-instance.md) hurts, except for the live instance's own plugin. `/kill` and the void fire it too, so a handler that cancels every hit stops those as well. `attacker` is the entity that caused the hit, such as the archer for an arrow, and handlers can read it. An arrow nobody shot is its own `attacker`. It's left out when nothing caused the hit or when what did is gone. Where a plugin claims `invulnerability`, a hit on a player fires it during the cooldown as well, as the claim decides later. Armor stands, boats, minecarts, hanging entities, end crystals, items and custom entities don't fire it. A custom entity has a [`hurt` callback](registries.md) of its own. To change armor, shields or the cooldown, claim the [`"combat"` provider](providers.md#combat).

A hit from `entity_damage_with` also has `context_owner`, the plugin ID set by the server, and `context`, the plugin's NBT compound. Every listener can read them. Neither can be edited or carried to another hit.

`"entity_death"` fires as a mob is dying. `killer` is the player who hurt it in the last 100 ticks, and `weapon` what they held as it died. `source`, `attacker` and `direct` read as in `"player_death"`. Changing `drops` and `xp` changes what falls. The server may send its own death message, such as the one a pet's owner gets, before or after this event, so don't count on the order. A player's death fires `"player_death"` instead. Cancelling it keeps the mob alive with `revive` health and nothing drops, but its killer has the credit already and a raider has left its raid. `sound` is what's heard of the death, and nothing is when you cancel it. Before a death, `"player_totem"` or `"mob_totem"` asks whether a totem of undying saves them. Set `saves` to true to save them without one. Only a plugin with `api_version` 1.193 or newer, or one made from a Java plugin, can cancel it. Others get `denied`.

Two pairs of events tell of what comes and goes:

- `"entity_spawn"`: something new is about to come, and isn't there yet. Use it to keep things out.
- `"entity_coming"`: the same moment, but you can use the entity as any other, and you hear who placed, threw or dropped it. Use it if you need that.
- `"entity_remove"`: something is gone for good. Use it to clean up after an entity.
- `"entity_left"`: something left its world in any way, also unloaded or off to another world, with its saved data. Use it if you keep something for each entity that's loaded.

`"player_natural_spawning"` runs in `RegionCtx` at most once a tick for each non-spectator, before natural spawning, and only when a kind of mob is below its cap. Set `radius` to an integer from 0 to 8 (default 8). A pack can start in an eligible chunk if its center is horizontally less than `16 * radius` blocks from at least one participant. Cancelling or setting zero removes only that player’s contribution for this tick. Packs can cross the boundary. Mob caps, player exclusion distances, inhabited time, special spawners and spawner blocks are unchanged. Read `radius` instead of assuming 8, as a later version may start from another value. A handler that fails, or that the server skips because the plugin has used up its time, leaves the radius as the handlers before it set it. A player who is disconnecting isn't asked and counts with the default radius.

`"entity_construct"` fires for snow, iron and copper golems and withers after the guards allow the pattern to change. Read `entity` with `entity_snapshot`. Match each position in `blocks` with the runtime state ID at the same index in `states`. The list runs down each column of the matched pattern, including required air. A position across a region boundary grants no extra access. Cancelling keeps the blocks and skips `"entity_spawn"`. Otherwise that event can still refuse the same entity before any block is cleared. During the event the new entity can only be read with `entity_snapshot`. Calls that change it, read its NBT or look for it in a box return `unsupported`. A pattern that a live instance's call completes doesn't fire the event.

`"entity_spawn"` fires before an entity comes into a world, whatever brings it: a mob, a drop, an arrow, a boat, a falling block or lightning. `reason` is a [`SpawnReason`](api/types.md#spawnreason). The entity isn't there yet: only the event's handlers can read it, with `entity_snapshot`, and `entities_in_box` doesn't find it. They can change it as they can any other, which is done once it's there. For a falling block, TNT, a golem or a wither, `entities_in_box` returns `unsupported`. A mount and its rider each fire one. It doesn't fire for players, for what comes back with a saved chunk or with a player, or for what goes through a portal. Nor does it fire during a call of a [live instance](live-instance.md) or for a chunk that a plugin's call loads.

Since 1.114, read the optional `orb_source` with `let source: u32? = e.get("orb_source")`. This read-only [`OrbSource`](api/types.md#orbsource) identifies a new experience orb from a bottle (`bottle`), a trade (`trade`), breeding (`breeding`) or a fishing catch (`fishing`). The usual `reason` stays the same. Other spawns, including summoned orbs and awards with no known source, omit the field. Cancelling keeps out just that orb. An award merged straight into an existing orb fires no spawn event. Later versions may add sources and set the field for more orbs, such as those of deaths and mined blocks. Treat a missing or unknown value as unknown.

Cancel it and the entity doesn't come. What brought it isn't given back: an egg, a boat or an arrow is used up, the parents have bred, a spawner waits its usual time, and a drop or its experience is lost. To change drops, use `"item_drop"` and the `drops` of `"block_break"` and `"entity_death"`. What the entity would have been made of stays: a mob about to turn into another stays as it is and starts its wait over, and the blocks of a falling block, TNT, a golem or a wither stay where they are. `/summon` fails. `unstable` TNT that a player breaks is gone either way, a piglin still drops what it carries, and a refused raider counts as beaten.

Since 1.91, `"entity_spawn"` includes `parent` when a shulker duplicates. Later versions may set it for other spawns, so check the entity's type. The new shulker still has the `breeding` reason. Cancelling keeps the original at its teleport destination. Reading the parent still requires access to its region.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` and `"entity_convert"` (1.184) ask before a mob gets an owner, has young, loses something to shears or turns into another kind. Vanilla has decided by then, and nothing of it is done yet. No field can be changed. Cancelling leaves this behind:

- `"entity_tame"`: a failed try. The food is used up, and a ridden horse bucks the player off.
- `"entity_breed"`: no young, egg, experience or advancement. Animals are out of love and can be fed again at once. Villagers act as if no bed was free.
- `"entity_shear"`: the mob and the shears as they were. A dispenser clicks as it does when it fails.
- `"entity_convert"`: the mob as it is. A wait that ran out, such as a zombie's under water, starts over in full. A villager killed by a zombie dies, and lightning hurts a pig or a villager.

The action is also dropped if a handler removes or moves the mob or the other parent, or changes its equipment. Where a player feeds or shears, the same goes for their held item, selected hotbar slot, menu, world, game mode and position, and then the food stays. Those two run on the client's budget, and count as refused if that skips your handler. The young or the new mob then goes through `"entity_spawn"`. Cancelling only that leaves the parents as if they'd had it. A mooshroom fires `"entity_shear"` and then `"entity_convert"` before anything drops. What plugins do themselves fires none of these.

`"phantom_spawn"` (1.91) asks about each member of an insomnia group before making any of them. `player` identifies whose lack of sleep triggered it. All members share `pos`. `index` starts at zero and `count` stays at the original group size. Cancel to skip one member, or also set `abort_group` to `true` to skip the rest of this group. Other players keep their turns. Each phantom made still goes through `"entity_spawn"` with reason `natural`. A `spawning` provider that answers for `minecraft:phantom` makes its own group, so `"phantom_spawn"` doesn't run then.

An entity a handler spawns fires the event too. What handlers of any event ask for because of that one waits for the next tick, which does at most 256 such spawns in each world, so handlers that spawn something for every spawn don't hold up a tick. After 16 in a row, or with 4,096 waiting, the rest is skipped and logged. What happens on its own in a later tick counts anew, such as sand that falls, and so does what an `"entity_remove"` handler spawns, so limit those yourself.

`"entity_remove"` fires once an entity is gone for good. `reason` is `killed` where it was killed, `/kill` included, and `discarded` for all else, such as a mob that despawned, an item that was picked up or a mob that turned into another. It fires after the mobs' turns in that tick, and only its handlers can still read the entity, as it was when it went. It doesn't fire for players, for what's unloaded with its chunk or its player, or for what goes through a portal.

`"explosion"` fires before an explosion breaks blocks and hurts entities. Take blocks out of `blocks` to spare them; any you add are ignored. Changing `power` works the blocks out again, and `blocks` is then ignored. Cancelling stops all of it, its sound included. An explosion that breaks so many blocks that the event doesn’t fit in 1 MiB, or in the NBT decoder’s 2 MiB limit, doesn’t go off while a plugin listens. `cause` is numbered as in [`world_guards_set`](api/world.md#world_guards_set), which keeps explosions off a place without a call.

`"falling_block_land"` fires as a falling block settles, or turns into an item where `dropped` is true. `state` is the block that fell. The falling entity can still be read in the handler. A landing put off to a later tick or a block that fell for too long doesn't fire it.

At the next player barrier, `player_action` reports up to 64 committed actions per player in that player's order. There is no ordering guarantee across players. Cancel the original interaction to prevent it. A target ID is temporary and local to that world. Reload, death, travel, disconnection and budget limits can lose observations. Keep rewards idempotent. Match action keys with `item_triggers.Filter.Action`. Each projectile and each fishing loot stack counts separately.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Use `block_placed` to identify the primary block after a successful placement. State can differ from the item. `piston_committed` reports parallel arrays of sources, destinations and state IDs at the start of movement. Use `block_instances.Blocks` to move tickets together and settle them after checking the destination. Invalidate on removal, unload, handoff or gaps. The cache cannot prove ownership after a replacement with the same state.

Use `BlockIdentity` for a serial saved on your own custom block entity. Prefer a type with sync disabled. After `initialize`, check `read` in a later callback. An ordinary replacement starts without the serial. A backup or command can restore the original data, so validate ownership separately.

For a saved player track, give `progression.Track` a stable key and increasing cumulative thresholds. Call `read`, then pass its revision to `change`. A repeated revision fails. Spending cannot overdraw the balance. `unlocked` reports only first-time gains. Keep external rewards separate and retry-safe.

`"entity_heal"` runs when a hurt player or mob is about to heal. `reason` is `eating` for food, saturation and what a player gives a mob, such as an iron golem's ingot, `peaceful` for the Peaceful difficulty, `regen` for Regeneration and for a mob that heals by itself, such as a wither, an allay, a horse or a happy ghast, `magic` for instant health, or `wither` when a wither skull they shot kills something. Set `amount` to a finite number of health points, at least 0. Health still stops at the maximum. Cancelling stops only the healing: the drink or food is still used up and natural healing still costs saturation or food. Changes a handler asks for apply after the current step. A plugin's own `entity_heal` call and players and mobs at full health don't fire it. Armor stands and an ender dragon healed by its crystals don't fire it either. The act `heal` does fire it for the other plugins, with `plugin` as the `reason` where the plugin gives none.

Since 1.111, `e.get<u32>("source")` gives you the read-only `HealSource`. When `reason` is `regen`, the source distinguishes the Regeneration effect (`regeneration`), a mob healing on its own (`passive`) and a wither spawning (`wither_spawn`). For `eating`, `food` means the player recovers health and `interaction` means the player feeds or repairs a mob. Older hosts omit `source`. Later versions may add sources, so handle a value you don't know as `reason` says.

`"entity_land"` runs once for a positive fall before the block reacts, including on a custom block. Set `distance` to change the fall damage and how far the block counts the fall. A distance of zero still lets the block react. Cancel to skip the reaction and damage. The landing itself, movement, dust and the ground vibration still happen. It does not fire again for a rider who only shares the damage. Other changes the handler asks for apply after the landing, so cancel to stop the reaction. The handler can't read a mob's NBT: `entity_nbt_read` returns `unsupported`. Without an entity filter it hears every living type. Any mob type it hears keeps mobs on the server's main thread, so name only the types you need. A filter with only players costs mobs nothing.

`"mob_block_contact"` runs before a vanilla block can affect a mob, even if the mob is immune. It covers fire, lit campfires, cacti, filled cauldrons, cobwebs, powder snow, honey blocks, bubble columns, sweet berry bushes, wither roses and eyeblossoms. Later versions may add more blocks to this list.

The server fires the event one block at a time. If the first cactus kills the mob, the event won't fire for the next cactus. Cancel to skip that block's effect on this pass. If a pig touches two fires, cancelling one still lets the other burn it. A piston can move it through the same block again in one tick.

If the server skips a handler because the plugin has used up its budget, the block still takes effect unless another handler cancels the event. Fluids, fall resets, landings, signals and portals keep their own rules.

`filter` selects the mob. Only matching mob types need the server thread for this event. Even one subscription without a filter keeps every mob on the server's main thread. Read its snapshot with `entity_snapshot`. During the turn, `entity_nbt_read` returns `unsupported` and other changes wait until the turn ends.

`"projectile_hit"` fires when an arrow, trident, thrown item, fireball, wind charge, shulker bullet, llama spit, fishing hook or firework rocket meets an entity or a block, before anything comes of it. `entity` is what it met, which can be a player, and for an ender dragon the dragon, whichever part is hit. Otherwise `pos` is the block. Cancelling a hit on an entity lets the projectile fly on past that entity for good. Cancelling a hit on a block leaves the block alone. A thrown item, fireball, bullet or spit is then gone without its effect, an arrow, trident or hook still stops there, and a rocket flies on. When a plugin made for Paper cancels it, as a converted one does, only the block does nothing, and the projectile has its effect as always. An arrow that meets several entities fires the event for each. A hook lying on a block, or a rocket pressed against one, fires it every tick. The world border doesn't fire it. What a handler changes in the world changes after the hit. What a plugin made for Paper does there to entities and players comes before the hit, so one it takes away isn't hurt. What it does to the projectile waits.

`"dragon_cloud"` (1.133) A dragon's breath or a dragon fireball is about to create a cloud. Cancel to prevent the cloud and, for a fireball, its splash. A later `entity_spawn` can still refuse the cloud. Read the center of `entity` with `entity_snapshot` in the cloud’s region. For `cause` = `breath`, `source` is the sitting dragon. For `fireball`, match `source` to `projectile` in `"projectile_hit"`. The hit has landed and the fireball may already be gone. Cancelling the cloud leaves that hit and the fireball’s removal intact.

Only a fireball reports `targets`. These are up to 1024 candidates for the center, in search order, possibly none. The first within four blocks sets the center, even when `more` indicates that the list was cut short. These handles grant no access to other regions. The cloud applies its effects later.

`"projectile_enter_liquid"` reports that a projectile `"projectile_hit"` covers went into water or lava. Match `projectile` against `"projectile_fired"` to find the item used. It comes before a hit at the end of the same movement, but a fishing hook and llama spit hit first. A floating hook doesn't fire it again, and neither does a projectile that only follows what it's attached to. Nothing is reported for a projectile that's already gone, such as a rocket that burst in the same tick. What a handler changes in the world changes after the hit. The call is skipped if plugins have no time left in that tick.

`"fishing_hook_state"` runs in the hook’s region just before its state changes. Match `hook` to `projectile` in `"projectile_fired"`. Read `before` and `after` as `FishingHookState`. A `flying` hook becomes `hooked` when it catches an entity or `bobbing` when it reaches water. Losing the entity returns it to flight. `player` is present only when the angler is still in that world. Casting, reeling in and staying afloat do not fire this notice. All fields are read-only and the change cannot be cancelled. The call is skipped if plugins have no time left in that tick, and the change isn't reported again.

`"fishing_hook_progress"` reports a change while `hook` is bobbing. Read `phase` as `FishingHookProgress`. At `lured` a fish starts approaching, at `bite` the angler can reel it in, and at `missed` the bite has expired. `ticks` is the new counter, 20 to 80 at `lured`, 20 to 40 at `bite` and zero at `missed`. Rain and cover can change the approach speed. The counters pause out of water. The hook’s region gets one read-only notice per change, with `player` only if the angler is still in that world. Reeling in or removing the hook does not count as `missed`. Later versions may add phases, so ignore a value you don't know.

`"thrown_egg_hatch"` (API 1.127) fires once after a thrown egg lands, also for one from a dispenser and one that rolled zero. If the hit is cancelled or a block takes in the egg, it doesn't fire. Eggs that hatch as blocks, such as turtle and sniffer eggs, aren't part of it. Call `entity_snapshot` on `projectile` for the egg as it landed. `shooter` can be missing. `rolled` is how many chickens the egg rolled, from 0 to 4. With `world_write` you can set `count` from 0 to 4, also for an egg that rolled zero, and `kind` to a mob type that can be summoned there. The mobs are babies where their type has an age. Cancelling stops the whole hatch. Each mob still needs room and goes through `"entity_spawn"` with `reason` `SPAWN_REASON_OTHER`.

Cancel `"projectile_prepare"` to stop the whole volley before the player spends ammo or durability. If the server skips a subscribed preparation check, it refuses the use too. For a crossbow, `phase` is `load` before the player takes ammo and `launch` before firing. Cancel `launch` to keep the crossbow loaded. Other items use only `launch`. Only bows report `power`, from 0.1 to 1. An eye of ender asks before the stronghold search, even if none is found. Reeling in and Riptide skip this event.

`"projectile_fired"` reports each projectile the world accepts, before spawn enchantments. Match `projectile` in `"projectile_hit"`. Both events cover player uses only, including thrown tridents, rockets used by hand and eyes of ender.

All projectiles in a volley share a positive `shot` number on the player’s current connection. `index` starts at 0 for each volley and is 0 for a single shot. Cancelled or rejected projectiles leave gaps. If the player’s budget runs out or the event is too large, a notification can be skipped. Don’t use these notifications to count ammunition.

Both events give the firing `hand` and the full `item` stack before use, including custom data and the entire crossbow load. For a throw, this is the item in hand. When present, `ammo` is the selected stack before drawing, the first loaded projectile before firing a crossbow, or the exact arrow or rocket that flew. Use `Filter.Weapon` for the held item and `Filter.Stack` for the separate ammo. In either callback, `inventory_set` on the player returns `STATUS_CONFLICT`. This also applies to services and custom events called by either handler.

`"projectile_launch"` fires before a player launches an arrow, crossbow rocket, thrown potion, ender pearl, snowball, ice ball, egg, experience bottle, wind charge or fishing hook. You can cancel each shot separately. Cancelling prevents the projectile from spawning and skips enchantment effects that run on spawn. The item use still counts, including item consumption and weapon wear. For a bow or a crossbow, `"entity_shoot"` comes first. Cancelling that one keeps the projectile from flying without wearing the weapon, and neither `"projectile_launch"` nor `"projectile_fired"` follows.

On a rod cast, `fishing_max_distance` is the farthest the hook may be from its owner, in blocks. It starts at 32. A handler can set it above 0 and up to 512, on a rod cast only, and can't clear it. At the limit the hook stays on the line. Its next tick or a reel checks the distance again. Clients show a hook only within about 64 blocks of the player, and the line ends when the chunk the hook is in unloads. For a longer line, keep that chunk loaded.

`shooter` is the player’s entity handle. The `projectile` handle has no snapshot until the entity enters the world. A fishing hook has no `item`. `velocity` can change, in blocks per tick, each part from -10 to 10, and since API 1.78 `fishing_max_distance` can too. Thrown tridents, eyes of ender, mob shots, dispensers, rockets used by hand, summons, transfers and loads do not fire this event.

The usual client budgets apply. If a budget runs out and a handler that could cancel the shot is skipped, the server can block the launch. The item use still counts. During this event, `inventory_set` on the event player’s inventory returns `STATUS_CONFLICT`. Schedule inventory changes for after the action.

`"portal_use"` runs once when a player or another entity is about to go through a Nether portal, end portal or end gateway, or a player clicks one as a spectator. It fires before the way out is built, so cancelling leaves no new portal, End platform or gateway exit. A cancelled player who walked in has to step out of the portal and wait 10 ticks before trying again. Other entities have to stay out for 300 ticks, boats, minecarts and mobs a player rides for 10, and projectiles for 2. What rides an entity goes along without an event of its own, players too. To send the player elsewhere, cancel and call `player_teleport`, which ends the trip. For another entity, cancel and call `entity_teleport`. Use `"player_teleport"` with cause `portal` when you need the exact exit. The end credits and trips the `allow_entering_nether_using_portals` game rule blocks don't fire it.

A handler can also change `to` and `at` where a player or another entity goes through a Nether portal, and where a player goes through an end portal. A Nether portal then looks for a way out there, and an end portal takes the player to that very place. Elsewhere the change gives `denied`. An entity that isn't a player can't be led within the world it's in, and stays where it is.

Since API 1.115, `entry` (a `BlockPos`) is the portal block in `from` that started the trip. For a spectator, the block they clicked.

Since API 1.125, a trip through an End gateway has three more fields. `gateway_exact` tells you whether the gateway leads straight to its stored exit block, and `gateway_link` is that block if it has one. Without `gateway_exact` the traveler can land somewhere near it. With `world_write`, set `gateway_destination` to the exact coordinates in the same world where this trip should end. The server then skips finding or building an exit and leaves the link alone. The place has to be in the same region as the trip, or the call returns `out_of_region`, and in a chunk that's loaded with its entities, or it returns `not_found`. For a place further away, cancel and call `player_teleport` or `entity_teleport`. Clear the field to use the usual landing. Cancelling still wins, and a player's `player_teleport` follows as usual.

Since API 1.164, `"portal_exit"` fires once for the entity taking a Nether portal, End portal or End gateway. It runs after `"portal_use"` and any `"player_teleport"` edits, once the server has calculated the landing and motion and before it applies them. The trip can still fail. Passengers, followers and players watching the traveler get no separate event. Commands and the later teleport of an ender pearl’s owner skip it too.

A filter selects `entity`, the traveler in `from`. Read anything but a player with `entity_snapshot`. Its NBT can't be read here, and on the way to another world the other calls return `stale_handle`, so use `portal_use` to read or change the traveler itself. Whatever rides it is still in `from`. `portal` keeps the original route (`nether`, `end` or `gateway`). `to` and `destination` give the final world and coordinates. `before` is the movement used in the calculation. The server uses a player’s last known movement and can use the driver’s movement for a vehicle. This may differ from the stored velocity. `proposed` is the usual absolute velocity after any turn or reset. It can be past what `velocity` accepts.

With `world_write`, set `velocity` for this trip in blocks per tick. Each component must be finite and between -10 and 10 inclusive. The field is absent at first. Even setting it to `proposed` makes the velocity absolute. Clearing the field keeps the usual server and client motion, including relative flags. The event can't be cancelled. Cancel `portal_use` to stop the trip before construction. The velocity applies only at transfer. Entities that must stay still do so. Physics can change the velocity afterward.

Hits, hurts, heals and entities' trips fire on the server's thread, one at a time. Within a region they fire in the order its entities tick. Don't rely on the order between regions.

`"entity_damage"` and `"entity_heal"` handlers run in the middle of the tick, so slow ones make it longer. In a mob's turn, handlers read players as they were when the tick began, but their inventories and NBT, and the other entities in its world, as they are now. That NBT leaves out what a player rides and their ender pearls. The mob is the only one whose NBT they can read. What a handler changes applies after the turn. Until then other handlers see a player's inventory with the change, but not the NBT. The player being hit has what a handler gives them for the rest of the hit, so a totem put in their hand saves them.

`"entity_effect_tick"` runs just before an active effect acts on a player, mob or armor stand, even if the action would do nothing, such as a heal at full health. `regeneration`, `poison` and `wither` act at their intervals. `hunger`, `absorption`, `bad_omen` and `freezing` act every tick, and `raid_omen` once, with one tick left. `instant_health`, `instant_damage` and `saturation` act every tick while they're active. Other effects never fire it, and neither does the immediate dose of a potion. Cancel to stop the action. The timer still advances, so the effect can expire or reveal a weaker one. Without its action, `absorption` stays after its hearts are used up, `bad_omen` doesn't become `raid_omen`, and `raid_omen` ends without a raid. `duration` is the time left before the action, in ticks, or -1 for an infinite effect. `player` is present only for players. Other changes the handler asks for apply after the action. In a mob's turn, handlers read players as they were when the tick began. The handler can't read an armor stand's NBT: `entity_nbt_read` returns `unsupported`. Keep handlers short. Without an entity filter it hears every living type. Any mob type it hears keeps mobs on the server's main thread, so name only the types you need. A filter with only players costs mobs nothing.

`"effect_apply"` runs once per effect and target for consumed items, splash potions, area effect clouds (including lingering potions) and tipped arrows hitting players or mobs. `cause` is `drink`, `consume`, `splash`, `cloud` or `arrow`. `potion` distinguishes `minecraft:swiftness`, `minecraft:long_swiftness` and `minecraft:strong_swiftness` even though all give speed. A custom mixture may have no base potion. For `cloud` doses, `cloud_uuid` identifies the cloud and `source_uuid` identifies its owner when known. If a bonus should apply only once per cloud, track the cloud, target and effect together. Two clouds can have the same owner.

`"player_effect_removed"` fires when a player's effect ends: its last layer expired, a command cleared it, or an item removed it. It arrives at the next plugin barrier, in packet order, and can't be cancelled. A promoted hidden layer remains active. Silent death resets and disconnects do not send a removal. Check `active_again` before stopping a timer if the same type could have been applied again.

`"player_effect_end"` tells of the same with what the effect had left and why it's gone, and of effects that go with a player's death.

Protect players from a beacon, a command or a mob's effects with `"player_effect_give"`. A beacon and a conduit give theirs again and again to everyone they reach, and a turtle helmet on every tick, so keep its handler short. `"player_effect_expire"` lets you keep an effect that has run out. For mobs and armor stands, `"mob_effect_give"` comes before a command gives them an effect, and `"mob_effect_end"` before one runs out or a command takes it, and as they die with it.

On `"player_equipment_changed"`, rebuild bonuses from `after`, including on `initial` snapshots. Missing slots are empty. If `unavailable` is true, discard your cached bonuses and wait for a fresh snapshot. With `world_write`, call `ctx.player_equipment_effects(player, revision, rows)` in that same callback. For a qualifying helmet in `head`, encode `{"minecraft:night_vision":0}` as an NBT compound. Send the full set of up to eight supported effects or an empty compound to clear it. Ordinary effects of the same type take priority.

Use `calcite.item_stats` to total contributions from up to 64 sources per stat. Give each slot and set bonus its own key. Plugins implement the resulting behavior. These stats do not create vanilla attributes. For separate actions, `calcite.item_triggers.first_trigger` returns the index of the first matching rule for one event. It neither runs the action nor combines separate events.

For armor tiers, use `calcite.equipment.set_count` with distinct slots. Combine bonuses with `Bonuses.offer` and submit once with `apply`. A skipped callback can cause another initial snapshot. Rebuild state without paying rewards on initial snapshots. This callback has player and slot data only for equipment decisions. Schedule unrelated mob queries separately. For shared charges, keep one `calcite.item_cooldowns.Cooldowns` per player on its owning region. Each table holds 64 recovering groups. Discard it on logout or clock reset.

`drink` identifies effects from `minecraft:potion_contents`. `consume` identifies `minecraft:apply_effects` entries in `minecraft:consumable.on_consume_effects` after the group passes its probability check. A single item can trigger both. Cancelling one effect leaves the rest of the group alone. Totem effects are separate. `consume` also covers suspicious stew and ominous bottles. Cancelling an effect still consumes the item.

`flags` has the same bits as `entity_add_effect`: 1 for ambient, 2 for particles and 4 for the icon. For an instant effect it can't be changed.

Before extending a dose, read `current_duration`, `current_amplifier` and `current_flags`. These three read-only fields describe the active effect of the same type, without hidden layers. All three are absent when the target has none. A duration of -1 is infinite. All doses of one tipped arrow see the same starting effects.

Set `duration` after vanilla scaling, in positive ticks or `-1` for infinite. For `instant` effects, only `amplifier` can change. A veto skips just this dose. It leaves the bottle, cloud and other targets to vanilla. To stop the whole drink, cancel `"item_consumed"` first. Normal effect merging and immunity still apply. For arrows, cancelling leaves hit damage and knockback intact. Commands and spectral arrows do not fire this event.

### World

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"chunk_load"` | no | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | no | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | no | `request`, `world`, `chunks` |
| `"structure_placed"` | no | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | no | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | yes | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | yes | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | no | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | no | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | yes | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | yes | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | no | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | yes | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | no | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | yes | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | no | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | yes | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | yes | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | yes | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | yes | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | yes | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | yes | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | yes | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | yes | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | yes | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | yes | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | yes | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | yes | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | yes | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | yes | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | yes | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | yes | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | yes | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | no | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | yes | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | yes | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | no | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | yes | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | yes | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | yes | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | yes | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | yes | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | yes | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | no | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | no | `world`, `name`, `plugin` |
| `"world_unload"` | no | `world`, `name`, `plugin` |
| `"terrain_wanted"` | no | `plugin` |
| `"chunk_entities"` | no | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | yes | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | no | `map` |
| `"map_wanted"` | no | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | yes | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | yes | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | yes | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | yes | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | yes | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | yes | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | yes | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | yes | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | yes | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | yes | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | no | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | no | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | yes | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | no | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | yes | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | no | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | no | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | no | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | yes | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | yes | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | yes | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | yes | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | no | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | no | `rule`, `cause`, `before`, `after`, `world`? |

Only the plugin instance that called [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) gets `"terrain_result"` in a later global call. Use `TerrainResult.read(e)` from `calcite.terrain`. Match `request` to the number you kept. The `world` handle may have expired. In `chunks`, each `TerrainReport` gives `x`, `z`, the server `tick` of the check and a `status`. Rows keep the request order, including duplicates. `tick` is the same time as `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) means the terrain was available at that tick. `expired` (`TerrainStatus.Expired`) means the wait ran out. `closed` (`TerrainStatus.Closed`) means the world closed. Even if every row says `ready`, the chunks may have been ready at different times. Check again before use. The report neither keeps a chunk loaded nor guarantees region ownership or that entities are ready. Later versions can add more statuses, which come as `TerrainStatus.Other`.

`"structure_placed"` runs once in the region of `pos` after `/place structure` finishes every chunk. Read `calcite.structure_starts.StructurePlacement` with `StructurePlacement.read(e)`. The inclusive box from `min` to `max` covers the final pieces. It can include gaps and exclude blocks changed outside the pieces. Failed or incomplete placements, other commands and natural generation send no event. A command adds no saved start.

`"brew_start"` fires once when a stand uses a fuel charge for a new batch. The initial `ticks` reflects fuel speed. Set it to a whole number from 1 to 32767 to update the cook and the progress bar together. A saved cook resumes without another start. The stand checks the actual recipes again before `"brew"`.

`"brew"` runs once in the stand's region when a batch is ready. Look up the same slot in `bottles`, `recipes` and `results`. Set the whole `results` compound in one call. Empty slots and bottles without a result cannot gain outputs. A rejected edit leaves the last valid results intact.

Cancelling preserves all bottles and the ingredient and produces no remainder. The original cook already used its fuel. Further starts and refills wait for a changed bottle or ingredient, a recipe reload, the stand to reload, or the last listener to leave. Changing fuel alone does not restart the batch.

For an enabled native or Wasm plugin named `kettle`, put this file at `plugins/kettle/data/kettle/recipe/infusion.json` before starting the server. The recipe takes any `minecraft:potion` and one amethyst shard. A matching bottle in slot 0 gives `recipes["0"]` the ID `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Run `/reload` after editing the file. On a successful reload, a brew in progress keeps its timer and checks the current recipe at completion. A paused stand can start a new batch if its inputs still match and it has fuel. Reloading does not rewrite finished bottles.

`"block_form"` runs on the tick budget in the block's region when a block is about to form by itself: cobblestone, obsidian, basalt and stone from lava, brittle ice, ice and snow layers from cold, and concrete from its powder. Set `result` to the ID of another block state to change what forms, such as an ore in a cobblestone generator. It takes any state but a liquid's or, where concrete powder hardens, a concrete powder's; those fail with `bad_argument`. Cancelling leaves the block as it is, without the fizz, and the server may ask again the next time the block updates. A protected area's refusal comes first and fires nothing. Blocks that a player, a mob, a command or a plugin places don't fire it, so neither do Frost Walker, snow golems or powder placed straight into water. Nor do blocks the server finishes as it loads a chunk. Powder that a piston pushed is asked about before it's set down, so `block_get` still finds the moving piston there.

`"block_physics"` runs on the tick budget in the reacting block's region, before its neighbor-change handler. `source` is the position that started the notification, even when it was relayed. Cancellation skips that reaction, not the source change or separate shape updates.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` and `"fluid_flow"` run on the tick budget in the block's region, before it changes by itself. Cancelling leaves the block as it is, and it drops nothing. A changed `state` is what it becomes. `cause` is numbered as in [`world_guards_set`](api/world.md#world_guards_set). Fire that spreads fires `"block_ignite"` and then `"block_spread"`. A change by a plugin or a command fires none of them, and neither does what follows from a change beside it. While a plugin listens to any of them, random ticks run on one thread.

`"structure_grow"`, `"portal_create"` and `"sponge_absorb"` run on the tick budget in the block's region, before any block in `states` changes. A handler can take blocks out, change their states or add more, and what's left is what changes. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` and `"sign_change"` run there too, before the block or the item changes. On a server with a plugin made for Paper, `"block_dispense"` also comes for a dropper that puts its item in a container. Its `behavior` is `minecraft:insert_into_container` then, and all a handler can do is cancel it. While a plugin listens to any of the first three, random ticks run on one thread.

Cancelling `"tnt_prime"` keeps the block, so TNT that a claim protects survives a fire or an explosion beside it. The fire tries again, and the event is fired again each time. TNT that a player breaks is gone all the same. There, cancelling only keeps it from being lit.

`"redstone_change"` runs on the tick budget in the dust's region, before either wire evaluator writes a power change. Edits to `new_power` are clamped to 0 to 15 and affect downstream dust. Everything else that redstone switches fires `"redstone_switch"`, in the block's region, before it changes. A block that's only on or off stays as it is unless `new_power` is still what it was to be, and pressure plates, targets, daylight detectors and sculk sensors take what's set. A trapped chest gives how many have it open all the same. It doesn't come for dispensers, droppers, hoppers, pistons, crafters and jukeboxes.

A plugin granted `whole_world` reaches every world's blocks and entities, and players' NBT and inventories, in both. When an entity sets one off in any other way than with a pressure plate or a tripwire, such as an arrow in a wooden button or a sheep eating grass, players may be the only entities it can read. `entities_in_box` then returns `wrong_phase` and reading one by its handle `stale_handle`, and players' NBT leaves out what they ride and their ender pearls.

`"weather_change"` runs in the global instance on the server's tick budget before rain or thunder changes, whether from the weather cycle, a command, a plugin's world settings, or sleeping. Cancelling keeps the previous flags; the natural cycle still advances its timers and consumes the same random draws. Editing `raining` or `thundering` changes the flags applied. Timer-only changes do not fire the event.

`"rule_change"` and `"time_skip"` run in the global instance on the server's tick budget, before the rule or the clock changes. What a plugin changes itself fires once the tick is over. `"game_event"` and `"fluid_change"` run on the tick budget in the block's region. `"game_event"` fires for nearly every step and every block that changes, so look at `event` first. `"chunk_view"` fires at the end of a tick for each player whose chunks changed in it. `"chunk_entities"` fires when a chunk's saved entities are in the world, and again before they are saved and leave it.

`"raid_change"`, `"border_change"`, `"structure_locate"` and `"difficulty_change"` run in the global instance on the server's tick budget. A raid can only be stopped at its `trigger`, and a border at `size` and `center`. What a plugin changes itself, of a border or the difficulty, fires once its call is over, so the border it asks for right after is still the one it set. `"structure_locate"` is for commands, dolphins and eyes of ender, not for what a plugin looks for itself. The search holds the server up, and `found` answers it without one.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` and `"block_ring"` run on the tick budget in the block's region, before anything of it happens. `"block_destroy"` is for blocks that break by themselves or by a command; a player who mines one fires `"block_break"`. `"map_ready"` and `"map_wanted"` run in the global instance at the end of a tick. `"map_wanted"` fires only for maps a plugin said it draws, with `map_change`.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` and `"block_shear"` run on the tick budget in the block's region, before anything of it happens. `"block_hears"` can come many times a tick near a sensor, so do little in it. It starts with whether the block would hear the event, and `hears` changes that either way, but a wall of wool still keeps it out. `"beacon_effect"` fires for each player in reach and each effect. `"lock_check"` isn't fired for what a plugin opens.

`"block_act"` and `"block_crack"` run on the tick budget in the block's region. `"block_can_build"` fires each time somebody tries to place a block, before `"block_place"`, and with `allowed` a handler can let it go where the server says it doesn't fit, or the other way round. `"block_crack"` comes several times while a block is mined, so do little in it. `"spawn_change"` runs in the global instance once the point has moved.

`"world_load"` and `"world_unload"` run in the global instance on the server's tick budget, once the call that opened or closed the world is over, also for the plugin that did it. They fire for worlds that plugins open and close while the server runs, not for the server's own as it starts and stops. For a world that's closed again before `"world_load"` could fire, neither fires. In `"world_unload"` the world is gone, so go by `name`: `world_name` still answers for `world`, and nothing else does.

`/weather` changes shared weather and reports the Overworld. Cancelling it fails the command without a success message, and `execute store success` stores `0`. If a handler changes a timed clear to rain or thunder, the new weather uses the requested duration.

API 1.23 adds `"world_state_change"` and `"game_rule_change"`, which tell a plugin what has changed instead of asking it first. `"world_state_change"` fires when a world's time is moved, its clock starts or stops, or its weather, difficulty, PvP or mob spawning changes, for whatever reason. `what` is a `WORLD_STATE_FIELD_` constant, and says how to read `before` and `after`. `cause` is a `STATE_CAUSE_` constant: a command, sleep, the weather's cycle, a plugin, an operator's menus, the management server or a game test. A command that reaches several worlds gives one event for each of them.

Both run in the global instance at the next plugin barrier, in the order things changed. A plugin whose tick budget is spent is told in a later tick instead. Changes to the same thing in between arrive as one event, or as none if it ends up as it was. Time that passes, a rule set to the value it has, and a world that loads or unloads don't fire them. `/gamerule pvp false` fires `"game_rule_change"` for the rule and `"world_state_change"` for each world without a PvP setting of its own. A handler can set a value back, which arrives as another event a tick later. A world that a plugin made has its own `pvp` and `spawn_mobs`, set with `/gamerule` there. From API 1.193 the event has that world as `world` then. The field is left out when the rule is the server's. A plugin that doesn't read `world` takes such a change for one of the server's, though the other worlds keep their value: `world_game_rule` tells what each world has.

The `"piston_move"` event runs in the piston's region before an extension or retraction. `blocks` lists the original positions of the blocks the piston would push or pull, not blocks it would break. API 1.5 adds `destroyed`, the blocks the move would break, and `affected`, every position the move would change: the piston, its head, where each moved block starts and ends, and each destroyed block, listed once. When a sticky piston retracts while a block two in front of it is still being pushed out the same way, by it or another piston, `affected` also has that position, where the block stops. If what the piston would pull changes between the event and the move, so the move would change a position `affected` doesn't list, only the head goes back in. Blocks the move's block updates change afterwards, such as a torch it leaves without support, aren't listed. A protection plugin checks `affected`, so a piston outside a claim can't push a block into it. Cancelling stops the movement. If only plugins made for Paper cancel what a sticky piston would pull, the piston goes back in all the same and the blocks stay where they are, as on Paper.

### Server

| Event | Cancellable | Fields |
| --- | --- | --- |
| `"player_initial_spawn"` | yes | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | yes | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | no | `tick` |
| `"tick_end"` | no | `tick`, `took`, `left` |
| `"experience_orb_rules"` | no | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | no | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | no | |
| `"server_started"` | no | `game_port`? |
| `"server_stopping"` | no | |
| `"restart_handoff"` | no | |
| `"autosave"` | no | `world`? |
| `"whitelist_toggled"` | no | `on` |
| `"whitelist_change"` | yes | `name`, `uuid`, `add` |
| `"query"` | no | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | no | `lines` |
| `"plugin_enabled"` | no | `plugin` |
| `"plugin_broadcast"` | yes | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | no | `plugin`, `reason` |
| `"service_change"` | no | `plugin`, `name`, `version`, `reason` |

Both placement events run in the global instance before the player appears online. Use `player` only for permission checks. In `"player_initial_spawn"`, pick a safe `world` and `at` before the server loads the surrounding chunks. The server checks arrival guards on a changed destination but does not check the footing. In `"player_admission"`, the destination is fixed. Check `server_players` again here if another player could have taken the last place during configuration. Cancel either event to disconnect the player with `reason`.

These run in the global instance. `"tick_end"` runs in each region too: a handler with `GlobalCtx` gets one call per tick, one with `RegionCtx` a call per active region, and one with `u64` all of them.

After the world phase and before the barrier, `"tick_end"` runs once per active region in dimension order and then by region ID, followed by one global call. Ticking tickets can keep a region active without a player. With no regions only the global call runs. A frozen tick can repeat the same game time. No end event runs during level preparation or an empty-server pause. All calls share the tick's remaining budget. A handler cannot change `tick`, cancel this event or fire it recursively. `took` and `left` are read once, before the first of a tick's calls.

Since API 1.121, `ctx.server_ticking_worlds()` returns `true` while the server is in the middle of a world's tick, including in services called from that tick. It can be another world than the one your call is about. Frozen ticks and worlds without players count too. Both `tick_start` and `tick_end` see `false`, and so does everything while an empty server is paused. Even the same event can give different answers, so ask in each call. A mob's `entity_effect_tick` runs during the world tick, while a player's runs later when the server processes connections. What reaches another region also runs later and sees `false`. This read requires no grant and leaves region access unchanged.

`"experience_orb_rules"` fires once per tick in the global instance, before `"tick_start"`, and covers every world. Its four writable fields start at vanilla's values each tick. A value outside its range gives `bad_argument` and changes nothing. `merge_distance` is how far in blocks an orb looks past each side of its box for orbs to merge with (0 to 8, default 0.5). It looks every 20 ticks, through walls too. With `combine_values`, orbs of any value merge into one orb worth the total, up to 32,767 XP. Mending and `"player_experience_gain"` then see the total as one orb. If the total is higher, vanilla's merging still applies. `pickup_limit` is how many orbs a player collects at once from those they touch (1 to 1,024, default 1), counting each orb in a stack. Each goes through Mending on its own. `pickup_delay` is the wait in ticks before the next pickup (0 to 20, default 2). At 0 a player can take from several stacks up to the limit. With a longer wait they take only from the first stack.

`"server_started"` fires once after startup completes. `"server_stopping"` fires before plugins unload and before the final save on stop or transfer shutdown. A hot restart fires `"restart_handoff"` instead, once the server no longer ticks and before it saves, so what a handler changes in worlds and inventories is saved and carried over. If the restart then fails, the server runs on, and a plugin granted `whole_world` has its `@on_reload` function called with its own version. Handlers of these two run from the last plugin loaded to the first. `"player_quit"` does not fire for players who are online when the server stops, with or without a transfer, so save what you keep for them in `"server_stopping"` or `on_unload` too. In `"server_stopping"`, a plugin can read blocks, its edits' last rows and the last changes it watches, but an edit it queues there never starts. All three events use the global instance, and each handler has the 5 seconds `on_load` has. `game_port` is the port Java clients connect to, and is there only when the server uses its local identity provider and knows the port.

`"chunk_load"` fires when a region-owned chunk first becomes full. `generated` is true for fresh terrain and false for a chunk read from disk. `"chunk_unload"` fires before the server drops a previously full chunk during play, not when it only loses full status or when the server shuts down. Both handlers receive `world` and `chunk`, can inspect the chunk during the callback, and run on its region's tick budget. Unclaimed (`GLOBAL`) chunks do not fire either event. With no listeners, chunk processing is unchanged; recordings replay the callbacks in order. Player lookups work in both, but most other calls on a player fail with `out_of_region`, also for one standing in the chunk's region.

Chunks loaded before the first ownership layout, including saved force-loads, do not fire `chunk_load`. The event's `chunk` handle is valid only during its callback; handles returned by `chunk_at` remain valid across calls. During `chunk_unload`, the departing chunk can be inspected, but writes to it return `not_found`.

`"autosave"` fires before a scheduled save and when the server pauses because it is empty. It does not fire for a manual save or shutdown. A plugin with `follows = "paper"` also gets it for `/save-all`, and with `world` for one world that another such plugin saves. Saved records written with the `persistence` capability are included in that save. `"datapack_reload"` fires after a successful `/reload` or pack selection change. Both are global notifications. They can look up worlds and players, share the current tick budget and cannot be cancelled.

`"whitelist_toggled"` and `"whitelist_change"` fire only where something changes: not for a player who's on the whitelist already, and not when it's turned on twice.

`"log_lines"` tells a plugin with the `server_log` capability what the server's log says, as one needs that shows the console in a chat elsewhere. `lines` has all that one turn of the server's loop logged, so it comes a little after what it's about. `plugin` says whose a line is, and a plugin gets its own lines too. Lines that came of this event don't come in turn, to the plugin that logged them or to any other. The log can hold private things, such as players' addresses and passwords in commands, so only ask for the capability if you need it.

A plugin hears `"plugin_enabled"` for other plugins that finish loading after it. The global handler receives the plugin ID in `plugin`. It gets no earlier notifications. Declare required dependencies in the manifest. For a dependency that exports a service, use [`service_lookup`](services.md) with `messaging` during load to check the version you need.

A committed reload sends `"plugin_disabled"` with `reason` set to `reload`, then `"plugin_enabled"`. A refused load or replacement produces no enable or reload notification. When a failure disables a plugin, observers hear `budget` for a time or fuel limit and `faults` for a panic or failed status. The host delivers these outside the failed call, at the next tick or before a reload or shutdown. A listener failure waits until the current notification finishes. Final shutdown runs in reverse order and reports `unload` only to listeners still running. A reversible handoff sends no unload notifications.

With `events` and `messaging`, a plugin hears `"service_change"` once per service after the corresponding plugin notification, in export order. It hears only changes by other plugins after it subscribes. An `export` adds a registration. All other reasons retire one. A successful reload reports the old exports with `reload` before the new ones with `export`, even if a handle survives. A failed replacement sends nothing. If a listener runs out of time, the host retries only its missed priorities before newer changes on the next tick. At shutdown the service is already unavailable when the listener hears `unload`.

Fired today: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_initial_spawn"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. The server doesn't fire the other events yet.
