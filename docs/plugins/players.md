---
title: Players
description: Finding players, reading where they are, and messaging, teleporting and changing them.
---

# Players

A plugin names a player with a `Player` handle. Handlers get one from the event (`e.player("player")`), and `server_players`, `player_by_name` and `player_by_uuid` look players up. A handle stands for one session: once the player leaves, `player_online` says no and the other calls fail with `stale_handle`.

A player on the death screen is still online. Their inventory, food, XP and advancements can be read, but calls that change these or use the player's entity fail with `stale_handle` until they respawn. Older versions of Calcite refuse the reads too.

For a snapshot of a living player, import `calcite.player_history.{PlayerHistory}` and call `try PlayerHistory.read(ctx, player)` in a region, server or live handler. It gives the death screen score, sleep timer, exhaustion, previous game mode if known, whether the player has seen the credits and their shrieker warnings. The last death and chosen spawn can each be absent. Their dimension IDs and block positions do not tell you whether it is safe to respawn there.

This reads the full entity compound once, with the same region and 1 MiB limits as `entity_nbt_read`. Keep the result for the call. If you have the compound already, use `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

The plugin requests `events`, `player_admin` and `world_write` in `plugin.toml`, which are granted on request.

Changes are queued and applied in order when the handler returns. Later reads in the same call already see most of them, so `player_game_mode` returns the new mode right after `player_set_game_mode`. The exceptions, such as experience, prefixes, suffixes and skins, are noted below.

## Regions

Most calls work only on a player in the calling region, and fail with `out_of_region` for a player elsewhere. A handler for an event about a player runs in that player's region. Lookups (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) work in any region, in the global instance and on the network thread.

## Finding players

| Call | Returns | Fails with |
| --- | --- | --- |
| `player_by_uuid(uuid)` | The online player with that UUID, or else a player the server has seen before. | `not_found`. `wrong_phase` during load. |
| `player_by_name(name)` | The same, by name, ignoring case. | `not_found`. `wrong_phase` during load. |
| `player_online(player)` | Whether the player is online, as of the start of the tick. A handle from an earlier session is offline. | `wrong_phase` during load. |
| `player_name(player)` | The player's name. | `stale_handle` for a player the server doesn't know. |
| `player_uuid(player)` | The player's UUID. | `stale_handle`. |
| `player_locale(player)` | The language the client is set to, such as `en_us`. It works on the network thread too, for any online player. | `stale_handle`. `out_of_region` in a region or the global instance for a player in another region. |

A handle for a player who is offline but has been seen before works only with `player_name`, `player_uuid` and `player_online`.

## Account profiles

In API 1.160, queue `player_profile_by_name` or `player_profile_by_uuid` only from `GlobalCtx` or from `ServerCtx` with `whole_world`. Request `events` and `net_http` and subscribe to `"player_profile_result"` first. Use 1 to 16 ASCII letters, digits or underscores for a name.

Providers, service handlers, command completion handlers and live instances cannot queue lookups. This also applies during `server_stopping` and unload. If a command replies with an error, the server drops the lookups it queued.

Each accepted request returns a positive `i64` that matches `request` in the event. The server takes up to 4 requests from the queue per tick and sends at most 1 to the account services. Each request counts toward the limits of 8 per plugin and 64 across the server until delivery finishes. A full queue returns `budget_exceeded`.

Reloading or disabling the plugin stops delivery. Pending service calls keep their slots until the server collects the replies.

Lookups share a bounded profile cache with `/fetchprofile`. A name lookup can read an unexpired UUID mapping. It creates no offline identities and leaves saved users and their last-use order unchanged. Set `cache_only: true` to prevent network requests.

Use `ProfileResult.read(e)`. On `ok`, `profile` contains the UUID, name and properties with optional signatures. Properties follow the event order, which may differ from the service response. `cached` includes cached misses. `not_found` means that no account matches, or with `cache_only` that the cache has none. `io_error` means that the account services failed, which says nothing about the account. When they refuse a request because there were too many, the server sends them no lookups for 60 seconds, and after three failures in a row for 30 seconds. A lookup that needs them gets `io_error` at once during that time. In the event, `budget_exceeded` means the profile was too large to send.

This example also needs `commands`. The sender gets the request number. The server logs the property count or the result status.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Reading a player

| Call | Returns | Fails with |
| --- | --- | --- |
| `player_location(player)` | A `Location`: the world handle, `x`, `y`, `z`, `yaw` and `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` or `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | An `Abilities`: `flags` (1 invulnerable, 2 flying, 4 may fly, 8 creative: breaks blocks at once and uses up no items), `fly_speed` and `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | An `ExperienceStatus` with the committed `level`, bar fraction `progress` and stored `total` (`XpTotal`) when the callback began. Pending changes from `player_give_experience` are excluded. | `wrong_phase` if the snapshot is unavailable. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | Reads the player's enchanting table seed at the start of the callback. | `wrong_phase` without a snapshot. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Whether the player completed an advancement such as `minecraft:story/root`. Only a known, incomplete advancement returns `false`. | `bad_argument` for an invalid ID, `not_found` for an unknown advancement. `wrong_phase` if the snapshot is unavailable. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | The player's progress in one advancement, with the time of each criterion. `AdvancementProgress.read` decodes it: see [Advancements](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `advancement_ids()`, `advancement_read(id)` | Every advancement's ID, and what one of them is: its name, criteria and requirements, where it's in its tree and how it's shown. Server scope with `whole_world`. In a region, `advancement_list` and `advancement_info` say the same: see [Advancements](#advancements). | `not_found` for an unknown advancement, `wrong_phase` in any other scope. |
| `advancement_load(id, json, keep)`, `advancement_remove(id)` | Adding an advancement while the server runs, and taking it out of what the world keeps. It's there at once, so one call can add it, grant it and take it out again, and the player sees the toast. It's gone after `/reload` or a restart, unless `keep` had the world keep it. Server scope with `whole_world` and `world_write`. | `conflict` when the ID is taken, `bad_argument` when it isn't an advancement, `wrong_phase` in any other scope. |
| `player_advancement_read(player, id)`, `player_advancement_change(player, id, criterion, grant)` | How far the player is with one, with when they got each criterion, and granting or taking back a criterion. Server scope with `whole_world`. | `not_found` for an unknown advancement, `stale_handle`, `wrong_phase` in any other scope. |
| `player_entity(player)` | The player's `Entity`, for `entity_snapshot`. Respawning, changing worlds or leaving makes it stale. | `unsupported` before the player's entity exists. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | The player's inventory, for this call. See [Inventories](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | The player's selected hotbar slot index, `0` through `8` (matching the hotbar slots of `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | A `Merchant` for the trading menu the player has open: the merchant's `entity`, a villager's trading `xp` and `level`, and `flags` (1 a villager, not a wandering trader; 2 it has a job site). A wandering trader's `xp` and `level` are 0. | `not_found` when no trading menu is open. `out_of_region`, `stale_handle`. |

For one chunk use `player_chunk_sent(player, chunk_x, chunk_z)`. For several, call `player_sent_chunks(player)` once and use `contains(x, z)`, `contains_key(key)` or `next()`. A chunk waiting for its first batch is absent even if the server already tracks its entities. Neither call loads chunks or waits for the client. The snapshot stays as it was until you take another one. A chunk that has to be sent anew counts as not sent while it waits. In a live instance's `chunk_watch`, the chunks about to go out don't count yet.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Each result of `next()` has a world, X and Z. Its `key()` packs X in the low 32 bits and Z in the high 32. Use `rewind()` to start over. Returns `stale_handle` for a player who has left or who died and isn't in a world, `out_of_region` for one in another region, `wrong_phase` while their client is being reconfigured or they are changing worlds, `not_found` while their view is withheld during recording or replay, and `unsupported` in a call that can't reach their connection.

## Recipe book

Use `RecipeBook.read(ctx, player)` in a region, server or live call that can read the player's entity. It reads the whole compound once, subject to the 1 MiB limit of `entity_nbt_read`. If you already have it, use `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

A missing `recipeBook` gives `none`. An empty book has two empty sets. `known` holds the recipes the player has learned and `highlighted` those still marked for display. Each keeps the saved order of namespaced IDs. A reload can leave IDs for removed recipes in either set. Knowing a recipe doesn't mean the player can craft it.

The `open` and `filtering` flags on `crafting`, `furnace`, `blast_furnace` and `smoker` tell you whether each tab is open and whether the player selected the filter for craftable recipes.

## Advancements

`calcite.advancements` reads the advancements the server has loaded, after every data pack, and a player's progress in one of them. Use it in a region, server or live call with API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` lists the ID of every loaded advancement, including those of recipes. `Advancement.read` gives an advancement's `name` as chat shows it, its `criteria` and its place in the tree with `parent`, `root` and direct `children`. `requirements` has groups of criteria, and a player needs one criterion of each. `display` is `none` if the advancement is never shown. `root` is `none` if an ancestor isn't loaded.

`AdvancementProgress.read` says in `done` whether the player has finished. `awarded()` and `remaining()` split the criteria, and `obtained(criterion)` gives the time in milliseconds since 1970 UTC. The game saves whole seconds, so the milliseconds are lost when the player rejoins or the data packs reload. Both results are copies. Read them again after a change.

An unknown advancement gives `not_found` and a malformed ID `bad_argument`. A result over 1 MiB gives `budget_exceeded`, and a call that can't reach the server's data or the player's connection gives `unsupported`. The calls behind this are `advancement_list`, `advancement_info` and `player_advancement`.

A native plugin can also change progress in its [live instance](live-instance.md#players). There `progress.award(ctx, criterion)` gives the player a criterion and `progress.revoke(ctx, criterion)` takes it back. Both return whether anything changed. Taking one back leaves rewards in place.

## Changing a player

| Call | Does | Fails with |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Sends a system message, or a line over the hotbar when `overlay` is true. `text` is an NBT text component, which `Text.component` makes. `tell` wraps it. | `bad_layout` if `text` isn't NBT, `bad_argument` if it isn't a text component or is over 1 MiB. `stale_handle` for a player who is leaving. |
| `player_send_to(uuid, text, overlay)` | Whether the player is online. Sends the same by UUID, from any region or the global instance, from API 1.186 on. `kit.tell_uuid` wraps it. | 0 instead of an error for a player who isn't online or is leaving. `bad_layout` and `bad_argument` as `player_send` gives them. |
| `player_teleport(player, to)` | Moves the player to a `Location`. Within the region it happens at once. Otherwise the player is handed over to the destination's region after its chunks load. Needs `world_write`. | `bad_argument` if a coordinate, the yaw or the pitch isn't finite, if X or Z isn't from -30,000,000 up to but not including 30,000,000, or if Y isn't from -20,000,000 up to but not including 20,000,000. `bad_handle` if `to.world` isn't a world. `stale_handle` for a world that isn't loaded, or for a player who is dead, respawning or leaving. `denied` in a `"player_teleport"` handler, where the event's own `to` is changed instead. |
| `player_teleport_request(player, to)` | Ask to teleport a player once the destination chunks are ready. Requires a `player_teleport_result` subscription. The request waits at the barrier even within one region. Returns `wrong_phase` outside the owning call or without the subscription and `budget_exceeded` with 8 trips waiting for this player or 256 on the server, all plugins counted. | Same destination and player checks as `player_teleport`. Needs `world_write`. |
| `player_move_by(player, by)` | Moves the player by a distance in the world they're in, as `/tp @s ~100 ~ ~` does. Their game adds it to wherever it is by then, so they keep walking and looking around, which `player_teleport` stops. Use it between two places that look alike. Needs `world_write`. | The errors of `player_teleport`, with `bad_argument` if a part of the distance isn't finite or if it leads outside those limits. |
| `player_teleport_cost(player, to, levels)` | Queues a move for `levels` experience levels. Requires `world_write`. Zero works like `player_teleport`. A paid move checks the balance again and charges only on arrival. Changing coordinates in the requested world is allowed. Cancellation, a world redirect, an unloaded destination chunk or insufficient levels at the move costs nothing. | The errors of `player_teleport`, plus `bad_argument` for a negative cost, `denied` for too few levels when requested and `wrong_phase` if the experience snapshot is unavailable. |
| `player_teleport_cost_points(player, to, points)` | Queues a move for `points` experience points, which are worth the same at every level. The points up to the player's level and those in their bar count, not `total`. Otherwise it works like `player_teleport_cost`: it charges only on arrival and requires `world_write`. | The errors of `player_teleport_cost`, with `denied` for too few points when requested. |
| `player_set_game_mode(player, mode)` | Changes the game mode, as `/gamemode` does. Needs `player_admin`. | `bad_argument` for an unknown mode. |
| `player_heal(player, amount)` | Heals a living player in this region after a successful call, up to their current maximum. Needs `world_write`. The normal health packet reports the change. It can be called from `item_consumed`. | `bad_argument` for a negative or non-finite amount. It does not revive a dead player. |
| `player_spin_attack(player, ticks, damage, item)` | Starts a spin on a living player after the call succeeds, for 1 to 1200 ticks. A new spin replaces the one before it, a trident's too, and 0 ticks ends it. Use finite, nonnegative base damage. Send an NBT stack or empty bytes for an unarmed spin. The copy cannot wear either hand's item. An axe sent this way doesn't disable a shield, and in an unarmed spin a sword in the main hand can still sweep. The player gets no push, lift or sound from this call. The spin ends on impact, when time runs out or when the player becomes a spectator. Needs `world_write`. | `denied` for a spectator or a riding player, unless `ticks` is 0. `bad_argument` for invalid values, `bad_layout` for bytes that aren't NBT. `stale_handle` for a dead or leaving player, `out_of_region` for one who isn't here, `unsupported` for one without an entity. `wrong_phase` if the server can't read a stack yet. A failed call, respawn or change of world discards the request. |
| `player_give_experience(player, points)` | Gives a living player in this region experience points after a successful call, as `/xp add <player> <points> points` does: their level, bar and total update and the client is sent them again. A negative `points` takes points away, down to 0. Needs `world_write`. | `stale_handle` or `out_of_region` for a player who is not here or has no entity. |
| `player_give_levels(player, levels)` | Gives whole levels after a successful call, as `/xp add <player> <levels> levels` does. The bar keeps how full it is. Negative `levels` takes levels away, down to level 0 and an empty bar. Needs `world_write`. | `stale_handle` or `out_of_region` for a player who is not here or has no entity. |
| `player_set_experience(player, experience)` | Replaces the level, bar and stored total. Pass an `ExperienceStatus` read earlier to put it back exactly, such as after a minigame. Plays no level-up sound. Needs `world_write`. | `bad_argument` for a level outside 0 to 238609311, a progress that isn't from 0 up to but not including 1, or a negative total. |
| `player_show_experience(player, level, progress)` | Shows another level and bar in that player's client alone, such as a countdown. Their experience doesn't change. It stays until their real experience is next sent. Show what `player_experience` reads to put it back. | `bad_argument` for a negative level or a progress outside 0 to 1. |
| `player_set_enchantment_seed(player, seed)` | Sets the seed after a successful call. An open table refreshes its offers on the next tick. The same item, seed and bookshelves give the same offers. Requires `world_write`. | `stale_handle` or `out_of_region` if the player is absent or has no entity. |
| `player_merchant_reset(player)` | Draws new offers for the villager whose trading menu the player has open, as vanilla draws a villager's first offers for its profession and level, and shows them to the player with their prices. Applied once the call returns, if the menu is still open. Needs `world_write`. Which villagers may be reset is up to the plugin: read `player_merchant` first. | `not_found` when no trading menu is open. `bad_argument` for a wandering trader's. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserves a villager's future trade batches and sends a preview to the player after the callback if the same merchant is still open and the client announced the channel. The payload is a byte, 0 if empty or 1 followed by the vanilla MerchantOffers stream encoding. The reserved batches are saved with the villager and become its real offers on level-up. Requires `protocol` in `plugin.toml` or returns `unsupported`. Offers are drawn at the villager's preview location, before reputation and Hero of the Village discounts. Reset can reroll vanilla explorer maps until their level unlocks. At unlock the server searches in the background from the villager's current position. Map offers appear when ready. If no destination is found, the server tries another unused trade from the same set. Only the vanilla explorer map modifier followed by its discard filter is deferred. Other datapack layouts can still search during the tick. Batches with existing maps stay unchanged. Oversized payloads are silently skipped. Request a fresh preview after each reset or level-up. | `not_found` for no open merchant or unregistered channel. `bad_argument` for a wandering trader. `denied` for a channel the plugin cannot use. |
| `player_set_abilities(player, abilities)` | Changes the abilities and sends them to the client. Needs `player_admin`. | `bad_argument` for flags above 15, flying without may fly, or a speed outside 0 to 1. |
| `player_kick(player, reason)` | Disconnects the player with a reason, as `/kick` does. The disconnect is queued: once the handler or callback that made the call returns, `"player_kick"` fires as it does for `/kick`, and a cancel keeps the player here. The caller sees the outcome in its own `"player_kick"` handler. Needs `player_admin`. | `bad_argument` or `bad_layout` for a reason that isn't an NBT text component. `denied` in a `"player_kick"` or `"player_transfer"` handler. `stale_handle` for a player who is leaving. |
| `player_transfer(player, server, port)` | Sends the player to another server, as `/transfer` does. The send is queued: once the handler or callback that made the call returns, `"player_transfer"` fires as it does for `/transfer`, and a cancel drops the send. The caller sees the outcome in its own `"player_transfer"` handler. Needs `player_admin`. | `bad_argument` for an empty `server` or one over 32767 bytes, or a port outside 1 to 65535. `denied` in a `"player_transfer"` handler. `stale_handle` for a player who is leaving. |
| `player_change_server(player, server)` | Sends the player to another server of the [network](../guide/network.md), by its ID in `network.toml`, on the connection they have. The send is queued: once the handler or callback that made the call returns, `"player_change_server"` fires, and a cancel drops the send. The player plays on here until the other server has a place for them. If it has none, they stay and are told why in chat. Needs `player_admin`. | `not_found` for a server that isn't in the network. `bad_argument` for this one. `denied` in a `"player_change_server"` or `"player_transfer"` handler. `stale_handle` for a player who is leaving. |
| `player_connection(player)` | The player's connection, for [custom payloads and raw packets](raw-packets.md). In `player_login` and `configuration_start` handlers, also the player the event is about, who isn't online yet. | `stale_handle` for a player who isn't online or is leaving. |
| `connection_player(connection)` | The reverse, on the network thread: the player on the connection the current call is about, such as who sent a custom payload. | `wrong_phase` outside a net call, or before the connection is in play. |

`calcite.experience` does the sums. `spendable(xp)` gives the points a player can spend, `to_reach(level)` the points it takes to reach a level, `needed(level)` the points from a level to the next, and `from_points(points)` the `ExperienceStatus` they make. `spend(ctx, player, points)` takes the points only if the player can afford them, and says whether it did. Call it once per player in a call, as it doesn't see changes still waiting. `drop_points(ctx, world, at, points)` drops orbs worth that much.

A teleport fires `"player_teleport"` with its `cause`: a command, an ender pearl, a chorus fruit, a portal or a plugin.

## Players without a client

`player_add(world, uuid, name, with)` makes a player nobody plays, for a plugin with `whole_world` and `world_write`. `with` is an NBT compound: `at`, their place as three doubles, and where they have them `yaw`, `pitch`, the skin's `textures` and `signature`, `options`, a compound of what the act of that name takes, and `address` and `port`, which `get_client` then says they come from.

They're a player like any other: in the list, in the world, a target for mobs, counted for sleeping and for `max-players`, though a full server has room for them. The chunks around them stay loaded. There's no login, so no ban or allowlist is asked, and they start anew each time, with nothing that was saved but their statistics and advancements. A real player can have the same name. `player_by_name` and commands then find the one who came first.

Everyone sees them join. `"player_join"` comes once the call is over. To tell them from the others, look for `made` in what the `get_client` [look](entities.md#looks) answers.

Your plugin gives them their ticks, at most once a tick, as otherwise they stand still, also in the air:

```calx
@every(1)
pub fn tick_them(ctx: ServerCtx) ! AbiError {
    for player in try ctx.server_players() {
        let entity = try ctx.player_entity(Player { raw: player.player })
        let ok(Tag.Compound(client)) = from_bytes(try ctx.entity_act(entity, "get_client", [])) else continue
        if client.contains("made") { _ = try ctx.entity_act(entity, "tick", []) }
    }
}
```

They fall, swim and are pushed in that tick. With `forward` in it they walk. `click` has them use, hit and dig, `options` sets what a client would say of itself, such as its view distance, and `leave` has them go. The [entities guide](entities.md#acts) lists what each takes. They take no damage from a fall unless your plugin deals it, and they never fire `"player_move"` or `"player_slot_change"`, as those come from a client.

They leave when your plugin is turned off or reloaded, and before a hot restart. There can be 1,000 at a time.

## Player bans

These need `moderation`, and run only in the global instance's commands and scheduled callbacks (`wrong_phase` elsewhere). They read and change the same bans as `/ban` and `/pardon`, by UUID, so the player can be offline.

| Call | Does | Fails with |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Bans a player once the call returns. `expires` is Unix milliseconds, rounded up to a whole second, or 0 for good. An empty `reason` uses the server's own. | `bad_argument` for a name that isn't a player name, a reason over 4096 bytes, or an `expires` that has passed or is after the year 9999. `conflict` when the player is already banned or another change to their ban is waiting. |
| `player_ban_read(uuid)` | The active ban as an NBT compound: `entry`, `name`, `source`, `created`, and `expires` and `reason` where it has them. Changes made in this call aren't in it. | `not_found` when they aren't banned. |
| `player_ban_pardon(uuid, entry)` | Lifts the ban whose `entry` token `player_ban_read` gave, so a plugin can't lift a ban it hasn't seen. A token is good until the server restarts. | `not_found` when they aren't banned. `conflict` for another entry, or when another change is waiting. |

The first login after a temporary ban ends goes on to the other checks, such as the whitelist.

`/tempban` bans someone for a number of minutes:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

A player who is online is disconnected with vanilla's ban message.

## Teams, prefixes and operator levels

These work in a region or the global instance, on any online player.

| Call | Does | Fails with |
| --- | --- | --- |
| `team_create(team)` | Creates a scoreboard team, saved with the world, if there isn't one. Needs `world_write`. | `bad_argument` unless the name is 1 to 16 ASCII letters, digits, dots, underscores or hyphens. |
| `team_remove(team)` | Removes a team and its memberships. Needs `world_write`. | `bad_argument` for an invalid name. |
| `team_format(team, color, prefix, suffix)` | Sets a team's color (0 to 15, or -1 to reset) and the markup before and after members' names. Other team options stay. A missing team is ignored. Needs `world_write`. | `bad_argument` for an invalid name, a color out of range or a prefix or suffix over 256 bytes. |
| `player_set_team(player, team)` | Moves the player to a team, or out of their team for `""`. A missing team is ignored. Needs `world_write`. | `bad_argument` for an invalid name. `stale_handle` for a player who isn't online. |
| `player_set_prefix(player, prefix)` | Shows markup before the player's name in chat, in the tab list and in a label above their head, until cleared with `""`. It changes neither teams nor signed chat. Needs `virtual`. | `bad_argument` over 256 bytes. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | The same for a temporary prefix such as `[AFK]`, kept apart from the base prefix. The newest layer goes before older ones and the base prefix. Updating a layer keeps its place, and `""` clears only this plugin's. Layers go when the player disconnects or the plugin unloads or reloads. Needs `virtual`. | `bad_argument` over 256 bytes. `stale_handle`. |
| `player_prefix(player)` | The prefix plugins give the player, layers included, as an NBT text component. Teams and changes still queued aren't in it. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Shows markup after the player's name in chat and in the tab list, after what their team adds. The label above the head is a line of its own over the name, so there it follows the prefix. It changes neither teams nor signed chat. One plugin's suffix shows at a time: the last to set one replaces another plugin's, and `""` clears only this plugin's. Needs `virtual`. | `bad_argument` over 256 bytes, or with a control character such as a line break. `stale_handle`. |
| `player_suffix(player)` | The suffix plugins gave the player, as an NBT text component. Teams and changes still queued aren't in it. | `stale_handle`. |
| `player_set_op_level(player, level)` | Gives the player an operator level from 0 to 4 until it's cleared, they disconnect or the plugin unloads. `ops.json` isn't changed. Needs `session_op`. | `bad_argument` outside 0 to 4. `stale_handle`. |
| `player_clear_op_level(player)` | Removes the plugin's operator level, back to the player's saved one. Needs `session_op`. | `stale_handle`. |

`session_op` is granted when the manifest asks for it, unless the operator denies it. With `require-trusted-plugins=true` it needs a `grant` in `plugins/capabilities.toml`, even for a plugin in `trusted-plugins`. See [capabilities](capabilities-and-budgets.md#capabilities).

A prefix and a suffix last until they're cleared, the player leaves or the plugin is disabled, and stay over a reload of the plugin. A hot restart ends them too, and `"player_join"` doesn't fire after one. So set both when a player joins, on `"hot_restart_adopt"` and whenever their rank changes. Setting what's already there sends nothing.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## Temporary allies

From API 1.112, a plugin with `world_write` can give a player in its region a truce with a scoreboard team. For example, `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` lets a guest pass the guards. Mobs and armor stands on that team count as allies when the game checks for them, including target selection and sweep attacks. Most mobs already after the player give up. They don't hit back if the player hurts them, and the player's pets don't share the truce. The player's team, PvP and direct damage rules stay the same. A missing team matches nothing until a team with that name exists.

Use a key in your plugin's namespace, up to 128 bytes. Reusing it replaces the rule. A player can have four rules at once, counting every plugin's. A fifth returns `budget_exceeded`. Later versions may allow more. `player_ally_rules(player)` returns your rules as a network NBT compound, such as `{"camp:visit": {team: "keepers"}}`, including pending edits in this call. Later versions may add fields. `player_remove_ally_rule(player, key)` removes one. A failed call discards its edits. Rules expire when the player disconnects, the plugin stops or reloads, or the server restarts.

## The scoreboard, the lists and the settings

These need an API 1.193 manifest. What they change is changed once the call returns, and the reads don't have it before then. The changes are for the global instance, and `access_read` and `server_settings` work in a region too.

| Call | Does | Fails with |
| --- | --- | --- |
| `scoreboard_read()` | The world's scoreboard as the NBT the game saves: `Objectives`, `PlayerScores`, `DisplaySlots` and `Teams`. Only for a plugin with `whole_world`. | `wrong_phase` for others. |
| `scoreboard_change(changes)` | Makes a list of changes in order, without a word in chat. Each is a compound with an `op` from the table below. Needs `world_write`. | `bad_layout` for anything but a list of compounds. |
| `access_read(list)` | The operators, the whitelist, the player bans or the IP bans, by `AccessList`. Needs `moderation`. | `bad_argument` for another list. |
| `access_change(list, entry, add)` | Adds an entry, over one that's there, or takes it off, and saves the list. `uuid`, or `ip`, says whose it is. Nobody's told or disconnected. Needs `moderation`. | `bad_argument` without a valid `uuid` or `ip`. |
| `server_settings()` | The settings the server runs with now, by their names in `server.properties`. | |
| `server_set_setting(name, value)` | Changes a setting and writes it to `server.properties`. Needs `console`. | `not_found` for one that needs a restart. `bad_argument` for a value it can't have. |

What isn't in a change stays as it is, and an objective or a team that isn't there is made. An empty compound takes a `format` or a score's `display_name` away.

| `op` | Fields |
| --- | --- |
| `objective` | `name`, `criteria` for a new one, `display_name`, `hearts`, `auto_update`, `format` |
| `remove_objective` | `name` |
| `display` | `slot`, such as `sidebar`, and `objective`, empty to show none |
| `score` | `holder`, `objective`, `value`, `display_name`, `format`, and `locked` 0 to unlock a trigger |
| `reset` | `holder`, and `objective`, empty for all of them |
| `team` | `name`, `display_name`, `prefix`, `suffix`, `color` from 0 to 15 or -1 for none, `friendly_fire`, `see_friendly_invisibles`, and `name_tags`, `death_messages` and `collision` as the game numbers them, 0 for always and 1 for never |
| `remove_team` | `name` |
| `join` | `holder`, and the team's `name` |
| `leave` | `holder` |

## Titles, food and books

These need an API 1.1 manifest and work on a player in the calling region.

| Call | Does | Fails with |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Sends the timings, in ticks, then the subtitle and the title. The lines are NBT text components. Empty bytes leave a line as it was. | `bad_argument` for a negative timing, timings that add up to more than 2,147,483,647 or a line that isn't a text component. |
| `player_clear_title(player, reset)` | Clears both lines, and puts the timings back to the client's own when `reset` is true. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Shows this player their own time of day: 1 holds it at `ticks`, 2 keeps it `ticks` ahead of the world's and 0 goes back to the world's. It lasts until they leave, the server restarts or the plugin reloads. | `bad_argument` for another mode, or `ticks` below 0 in mode 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Shows this player their own weather: 0 clear, 1 rain, 2 thunder, or -1 for the world's. It lasts as long. | `bad_argument` for any other. `out_of_region`, `stale_handle`. |
| `player_food(player)` | A `FoodStatus`: `food` (0 to 20) and `saturation` (0 up to `food`), with changes made earlier in this call. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Sets both and tells the client. Exhaustion stays. Needs `world_write`. | `bad_argument` outside those ranges. |
| `player_open_book(player, book)` | Opens a written book on the player's screen without giving it to them. `book` is an NBT item stack. The client doesn't say when a page is turned or the book is closed, so use a [dialog](virtual-objects.md) to confirm something. Needs `virtual`. | `bad_argument` unless the stack is a `minecraft:written_book` with `written_book_content`, or over 1 MiB. |

Use `WritableBook` and `WrittenBook` from `calcite.books` to edit a separate copy. Here `.signed` makes a signed copy. The draft keeps one page and the player sees two. Opening the book requires `virtual`. The client doesn’t report page turns.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Both types use `.read(ctx, item)` to copy book data from an `ItemEdit`. `.write(ctx, mut item)` validates the book before changing the editor. `.build(ctx)` makes a new book stack. To sign a player’s own book and quill, call `.sign(ctx, mut item)` on the `WrittenBook`. The item becomes a written book and keeps its name, lore and other data. `.write` on a book and quill returns `bad_argument`. Page numbers for `.set_page` start at 1.

`BookText` holds a `raw` string and an optional `filtered` string. `BookPage` uses NBT text components for both. A writable book allows up to 100 pages, each with at most 1024 UTF-16 code units. A signed book’s title can use up to 32 units and `generation` ranges from 0 to 3. The server validates formatted pages in signed books.

`player_post_effects` reads the ordered list of shaders a client applies to the world. To change it, use `player_set_post_effects` with a list of IDs or `player_change_post_effect` with a single ID and a flag. Both return whether the list changed. Send an empty list to clear it. Changes normally reach the client at the end of the tick. `player_resend_post_effects` requests a fresh packet when the call succeeds. Changing or resending requires `world_write`.

Use an unnamed NBT list of strings, at most 1,024 IDs and 1 MiB before and after adding missing namespaces. A full ID can be at most 32,767 ASCII bytes. Malformed NBT gives `bad_layout`, an invalid ID or a list outside the limits gives `bad_argument`. If a saved list exceeds the limits, reading, changing one entry or resending gives `budget_exceeded`. You can still replace or clear the list.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Sounds and particles for one player

`player_play_sound(player, sound, at, volume, pitch)` and `player_particles(player, particle, at, spread, count, speed)` send to that player alone, at a point in their world, however far away it is. `world_play_sound` and `world_particles` in [Worlds and blocks](worlds-and-blocks.md#sounds-and-particles) send to everyone near a point, and list the errors. For a particle with options, such as colored dust, give `particle_show` the player.

## Gear bonuses

`player_equipment_effects(player, revision, rows)` gives a player effects for what they wear. It works only in a `"player_equipment_changed"` handler and needs `world_write`. `rows` is an NBT compound of effect IDs and amplifiers from 0 to 255, and it replaces what the plugin gave before. An empty one takes the bonuses away.

- Eight effects at most, from `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` and `dolphins_grace`, each with `minecraft:` in front.
- They end when the gear changes, on death or disconnect, and when the plugin reloads. They're never saved.
- `wrong_phase` in another handler, `denied` for a player other than the event's, `conflict` for an old `revision` or where the event has `unavailable`, `bad_argument` for another effect or amplifier.

The SDK's [equipment helpers](inventories.md#equipment-sets-and-stats) build `rows` from set bonuses.

## Temporary skins

| Call | Does | Fails with |
| --- | --- | --- |
| `player_skin(player)` | The skin others see, as an NBT compound with a string `value` and maybe a `signature`, or an empty one for the default skin. Changes still queued aren't in it. | `stale_handle`. |
| `player_set_skin(player, skin)` | Shows another skin, given the same way. Each plugin has one layer, and the newest goes on top. Needs `virtual`. | `bad_argument` for a `value` over 8192 bytes or a `signature` over 1024, one that isn't a base64 textures property with a `SKIN`, or a texture that isn't on `textures.minecraft.net`. |
| `player_reset_skin(player)` | Takes off only this plugin's layer. Needs `virtual`. | `stale_handle`. |

The account doesn't change, and a layer goes when the player disconnects or the plugin unloads or reloads. Others see a new skin a moment later, since the server limits how often it resends one. The player sees it after they respawn or change dimension. A client can refuse a texture whose signature doesn't check out.

`kit.player_head(ctx, player)` returns a player head with the skin others see, as an item stack's NBT.

In a [live instance](live-instance.md#players) these calls work for every player, and `live_player` and others act at once.

Reference: [player](api/player.md).
