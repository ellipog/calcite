---
title: Players
description: Finding players, reading where they are, and messaging, teleporting and changing them.
---

# Players

A plugin names a player with a `Player` handle. Handlers get one from the event (`e.player("player")`), and `server_players`, `player_by_name` and `player_by_uuid` look players up. A handle stands for one session: once the player leaves, `player_online` says no and the other calls fail with `stale_handle`.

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

Changes are queued and applied in order when the handler returns. Later reads in the same call already see them, so `player_game_mode` returns the new mode right after `player_set_game_mode`.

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

## Reading a player

| Call | Returns | Fails with |
| --- | --- | --- |
| `player_location(player)` | A `Location`: the world handle, `x`, `y`, `z`, `yaw` and `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` or `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | An `Abilities`: `flags` (1 invulnerable, 2 flying, 4 may fly, 8 creative: breaks blocks at once and uses up no items), `fly_speed` and `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | An `ExperienceStatus` with the committed `level`, bar fraction `progress` and stored `total` (`XpTotal`) when the callback began. Pending changes from `player_give_experience` are excluded. | `wrong_phase` if the snapshot is unavailable. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Whether the player completed an advancement such as `minecraft:story/root`. Only a known, incomplete advancement returns `false`. | `bad_argument` for an invalid ID, `not_found` for an unknown advancement. `wrong_phase` if the snapshot is unavailable. `out_of_region`, `stale_handle`. |
| `player_entity(player)` | The player's `Entity`, for `entity_snapshot`. Respawning, changing worlds or leaving makes it stale. | `unsupported` before the player's entity exists. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | The player's inventory, for this call. See [Inventories](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | The player's selected hotbar slot index, `0` through `8` (matching the hotbar slots of `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | A `Merchant` for the trading menu the player has open: the merchant's `entity`, a villager's trading `xp` and `level`, and `flags` (1 a villager, not a wandering trader; 2 it has a job site). A wandering trader's `xp` and `level` are 0. | `not_found` when no trading menu is open. `out_of_region`, `stale_handle`. |

## Changing a player

| Call | Does | Fails with |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Sends a system message, or a line over the hotbar when `overlay` is true. `text` is an NBT text component, which `Text.component` makes. `tell` wraps it. | `bad_layout` if `text` isn't NBT, `bad_argument` if it isn't a text component or is over 1 MiB. `stale_handle` for a player who is leaving. |
| `player_teleport(player, to)` | Moves the player to a `Location`. Within the region it happens at once. Otherwise the player is handed over to the destination's region after its chunks load. Needs `world_write`. | `bad_argument` if a coordinate, the yaw or the pitch isn't finite, if X or Z isn't from -30,000,000 up to but not including 30,000,000, or if Y isn't from -20,000,000 up to but not including 20,000,000. `bad_handle` if `to.world` isn't a world. `stale_handle` for a world that isn't loaded. |
| `player_teleport_cost(player, to, levels)` | Queues a move for `levels` experience levels. Requires `world_write`. Zero works like `player_teleport`. A paid move checks the balance again and charges only on arrival. Changing coordinates in the requested world is allowed. Cancellation, a world redirect, an unloaded destination chunk or insufficient levels at the move costs nothing. | The errors of `player_teleport`, plus `bad_argument` for a negative cost, `denied` for too few levels when requested and `wrong_phase` if the experience snapshot is unavailable. |
| `player_set_game_mode(player, mode)` | Changes the game mode, as `/gamemode` does. Needs `player_admin`. | `bad_argument` for an unknown mode. |
| `player_heal(player, amount)` | Heals a living player in this region after a successful call, up to their current maximum. Needs `world_write`. The normal health packet reports the change. It can be called from `item_consumed`. | `bad_argument` for a negative or non-finite amount. It does not revive a dead player. |
| `player_give_experience(player, points)` | Gives a living player in this region experience points after a successful call, as `/xp add <player> <points> points` does: their level, bar and total update and the client is sent them again. A negative `points` takes points away, down to 0. Needs `world_write`. | `stale_handle` or `not_found` for a player who is not here or has no entity. |
| `player_merchant_reset(player)` | Draws new offers for the villager whose trading menu the player has open, as vanilla draws a villager's first offers for its profession and level, and shows them to the player with their prices. Applied once the call returns, if the menu is still open. Needs `world_write`. Which villagers may be reset is up to the plugin: read `player_merchant` first. | `not_found` when no trading menu is open. `bad_argument` for a wandering trader's. |
| `player_set_abilities(player, abilities)` | Changes the abilities and sends them to the client. Needs `player_admin`. | `bad_argument` for flags above 15, flying without may fly, or a speed outside 0 to 1. |
| `player_kick(player, reason)` | Disconnects the player with a reason. | `unsupported`. |
| `player_transfer(player, server, port)` | Sends the player to another server, as `/transfer` does. The send is queued: once the handler or callback that made the call returns, `"player_transfer"` fires as it does for `/transfer`, and a cancel drops the send. The caller sees the outcome in its own `"player_transfer"` handler. Needs `player_admin`. | `bad_argument` for an empty `server` or one over 32767 bytes, or a port outside 1 to 65535. `denied` in a `"player_transfer"` handler. `stale_handle` for a player who is leaving. |
| `player_connection(player)` | The player's connection, for [custom payloads and raw packets](raw-packets.md). In `player_login` and `configuration_start` handlers, also the player the event is about, who isn't online yet. | `stale_handle` for a player who isn't online or is leaving. |

Not in the host yet: `player_kick`. It returns `unsupported`.

## Player bans

In global commands and scheduled callbacks, `moderation` lets plugins use `player_ban_create` to ban a player by UUID. A temporary ban lets the first login after expiry proceed to the remaining access checks. Use `player_ban_read` to read the active ban and `player_ban_pardon` with its entry token to remove it only if it is still the same ban.

## Teams, prefixes and operator levels

These work in a region or the global instance, on any online player.

| Call | Does | Fails with |
| --- | --- | --- |
| `team_create(team)` | Creates a scoreboard team, saved with the world, if there isn't one. Needs `world_write`. | `bad_argument` unless the name is 1 to 16 ASCII letters, digits, dots, underscores or hyphens. |
| `team_remove(team)` | Removes a team and its memberships. Needs `world_write`. | `bad_argument` for an invalid name. |
| `team_format(team, color, prefix, suffix)` | Sets a team's color (0 to 15, or -1 to reset) and the markup before and after members' names. Other team options stay. A missing team is ignored. Needs `world_write`. | `bad_argument` for an invalid name, a color out of range or a prefix or suffix over 256 bytes. |
| `player_set_team(player, team)` | Moves the player to a team, or out of their team for `""`. A missing team is ignored. Needs `world_write`. | `bad_argument` for an invalid name. `stale_handle` for a player who isn't online. |
| `player_set_prefix(player, prefix)` | Shows markup before the player's name in chat, in the tab list and in a label above their head, until cleared with `""`. It changes neither teams nor signed chat. Needs `virtual`. | `bad_argument` over 256 bytes. `stale_handle`. |

Use `player_prefix(player)` to read the effective plugin prefix from the player snapshot as an NBT text component. It excludes scoreboard teams and changes still queued. For a temporary prefix such as `[AFK]`, use `player_set_prefix_layer(player, prefix)` with `virtual`. The newest layer goes before older layers and the base prefix. Updating a layer keeps its position; passing `""` clears only your layer. Layers are removed on disconnect, plugin unload or successful reload.
| `player_set_op_level(player, level)` | Gives the player an operator level from 0 to 4 until it's cleared, they disconnect or the plugin unloads. `ops.json` isn't changed. Needs `session_op`. | `bad_argument` outside 0 to 4. `stale_handle`. |
| `player_clear_op_level(player)` | Removes the plugin's operator level, back to the player's saved one. Needs `session_op`. | `stale_handle`. |

`session_op` is never granted on request, even to a trusted plugin. The operator grants it in `plugins/capabilities.toml`.

## Titles, food and books

With ABI 1.1, `player_send_title` sends the timings in ticks, then the subtitle and title. Pass NBT text components, or empty bytes to leave a line unchanged. `player_clear_title` clears both lines and can reset the timings to their client defaults.

`player_food` returns the food level (0 to 20) and saturation (0 up to the food level), including changes staged by the current call. `player_set_food` requires `world_write`, synchronizes the client, and leaves exhaustion alone.

With `virtual`, `player_open_book` opens a written book passed as an NBT item stack without changing the player's inventory. The client does not report page turns or closing the book. Use a [dialog](virtual-objects.md) if you need to confirm an action.

## Temporary skins

Read the last visible texture with `player_skin`. To try a different appearance, call `player_set_skin`. The player may need to respawn or change dimensions to see it. `player_reset_skin` removes only your plugin’s layer.

Reference: [player](api/player.md).
