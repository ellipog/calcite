---
title: Raw packets and modded clients
description: Intercepting the packets a client sends and is sent, custom payload channels, configuration tasks and registry remapping for modded clients.
---

# Raw packets and modded clients

These calls work on a client's connection before and outside the tick: the packets a client sends and those it's sent, custom payloads, configuration tasks that run before a player joins, and the IDs a client is sent. Server-side ports of client mods use them to detect a mod, check its version and sync its registries. Raw packet calls name packets by their number in one protocol version, so a plugin that uses them is pinned to that version. With nothing registered, the network behaves exactly as vanilla's does.

## Example

A client that announces `hello_mod:version` must reply with the server's version byte on the same channel. Other clients can join immediately.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

The plugin requests `modded_clients` in `plugin.toml`. With `require-trusted-plugins=true`, the operator also has to grant it in `plugins/capabilities.toml`.

Call `NetPayload.from_input(ctx, data)` with the original bytes passed to `Part.part_call` or use `NetPayload.read(ctx)` to read them from the host. The same bytes can represent a list of channels or a reply. Use `current_connection()` only during the net call.

## The net scope

Packet, configuration task and custom payload calls run in the net scope, with a `NetCtx`, on the network thread while it handles the connection. They are outside every region: a call whose reference doesn't list the net scope, such as any call for blocks or inventories, fails with `wrong_scope`. Player lookups work, against the players online at the start of the tick.

A packet call of a plugin granted `whole_world` can also read the entities of every world: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `world_entities`, `player_entity`, and `entity_act` with `get_data`, `get_state` or `get_synced`. For any other plugin these fail with `wrong_scope`. The call reads an entity as it is when the call runs, though a player's snapshot is from the start of the tick, and it can't change anything. So that every entity is in its place then, a packet the server sends in play waits until the server next flushes its connections, in the same tick, if such a plugin intercepts it. Everything sent to the connection after it waits behind it. The entity may have changed since the packet was made, or be gone.

In a net call, the handle `Connection { raw: 0x0900000000000000 }` names the connection the call is for. Its own live handle works too. Any other connection fails with `stale_handle`.

Replacements, sends, finished tasks and remappings are gathered during the call and applied to the connection when it returns. If the call returns a negative status or faults, none of them apply, and a configuration task's client is refused.

A net call runs for every packet its client sends. It runs on the plugin's budget for clients rather than its tick budget, and is a fault only if it alone runs past the tick budget. Its time counts toward what that client may take in the tick, and once the client's calls pass that, its other packets wait, in order, for a later tick: see [Floods](events.md#floods). A call for a packet the server sends has a [budget](#budget) of its own.

## Capabilities and features

| Calls | Capability | Feature |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` needs no capability. The [reference](api/net.md) gives the capability of each connection and frame call a protocol translator uses.

With `require-trusted-plugins=true`, neither capability is granted on request. A call without its capability fails with `missing_capability`. The host offers the `raw_packets` feature only to a plugin whose `plugin.toml` lists the protocols it's built for, so without that list the raw packet calls fail with `unsupported`.

## Packet IDs and protocol versions

A packet ID is the packet's number in its protocol state's packet list, and the numbers move between Minecraft versions: the same ID names a different packet in another version. Calcite speaks protocol 779, Minecraft 26.4.1. A plugin that reads, replaces or builds packets lists the protocols it handles:

```toml
protocol = [779]
```

The host checks that list at load: a plugin whose list doesn't include 779 is refused and not loaded. A plugin with no list loads, but without the `raw_packets` feature. Channels, configuration tasks and registry remapping name things by namespaced ID, so they need no `protocol` list and keep working across versions.

## Intercepting packets

`packet_intercept(state, direction, packet, priority)` subscribes at load to one type of packet, in one protocol state: the handshake (`PROTOCOL_STATE_HANDSHAKE` and packet 0, whose ID is the same in every version), or a packet a client sends or is sent in status, configuration or play, by its ID in this protocol version. Login, where sign-in's packets are, fails with `unsupported`. The packets the server sends are under [Packets the server sends](#packets-the-server-sends). Some packets a client sends stay Calcite's:

| Packets | Intercepting them |
| --- | --- |
| Configuration's `finish_configuration` and play's `configuration_acknowledged` | Fails with `denied`. They move the client to another state, which changes how the rest of what it sends is read. |
| `keep_alive` and `pong` in configuration and play, and `ping_request` in status and play | Works only at `PRIORITY_OBSERVE`, and fails with `denied` at any other priority. The server times the connection by them. |

Each packet a client sends goes to every interception of its type as a `CALL_KIND_PACKET` call in the net scope, whose target is the subscription. The calls run on the network thread, in the order the client sent its packets, before Calcite reads the packet, and in the same order however many region workers the server runs. They run by priority, then in plugin load order, and each sees the packet as the one before left it. A cancel drops the packet: Calcite never reads it, and no interception after sees it. An interception at `PRIORITY_OBSERVE` sees the packet but can't change it. What a call sends goes out once it returns, before Calcite answers the packet.

A replacement of a packet a client sends must read as exactly one packet of its type, as Calcite reads it. One that doesn't is ignored, the packet goes on as it was, and the server log says so the first time each interception does it. A play packet Calcite doesn't read yet takes any body.

Play replacements also pass the normal codec checks for the packet, including those for container clicks and creative inventory stacks. Later interceptions see the last accepted body.

For the handshake, Calcite then splits the host name at NUL bytes, where Forge and NeoForge clients add markers such as `FML3`, and takes off the connection properties that clients since 26.4 put after a `?`. `connection_info` gives the rest as `host`, and the host the player typed as `typed_host`. `packet_read` gives the host name as the client sent it. A client can send any name, so don't decide who may join by it. Velocity's modern forwarding comes later, in login, and these calls don't touch it.

Interceptions of what a client sends run on the plugin's budget for clients, as every net call for a client does. Their time counts toward what their client may take in the tick, so a slow interception makes that client's later packets wait for a later tick, still in the order it sent them, and leaves other clients' packets alone.

If a plugin intercepts handshakes, Calcite runs the interception chain for at most 16 handshakes per gameplay tick, across all peers. Once the limit is reached, remaining handshakes and their following packets wait. On later ticks, waiting handshakes run in the order their connections were accepted. With no handshake interception, this limit does not apply.

For virtual hosts, use `calcite.handshake` during a handshake interception with `raw_packets` and the matching protocol pin. `server_hostname(ctx)` reads the name before the query or first marker. `set_server_hostname(ctx, name)` changes only that name, preserving the query, markers, protocol, port and intention. It leaves the peer address, identity and session alone. Observers cannot change the name.

`server_hostname` gives the address the client connected to. If the domain has an SRV record, that is the record's target, and `typed_host` from `connection_info` is the name the player typed. Changing the name doesn't change `typed_host`. Names keep the letter case and any dot at the end that the client sent, so ignore both when you compare them. `set_server_hostname` starts from the handshake as the call received it and replaces an earlier `handshake_replace` in the same call.

Use a nonempty name containing only Unicode letters and numbers, `.`, `-` or `_`. The whole field, including the existing suffix, must fit in 1024 UTF-16 code units. An invalid replacement returns `bad_argument` and a malformed handshake returns `bad_layout`.

| Call | Does | Fails with |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Subscribes to a packet type, at load. Returns the subscription. | `unsupported` in login. `bad_argument` for a state or direction that doesn't exist, an ID past the state's packets going that way, or a priority past `PRIORITY_OBSERVE`. `denied` for the packets above, and the packets the server sends that [stay Calcite's](#what-an-interception-may-change). `wrong_phase` after load. |
| `packet_intercept_for(subscription, connection, on)` | Turns an interception of a packet the server sends on or off for one connection, or, with `connection` 0, for every connection, which also clears what was set for single connections. At load, only for every connection. | `bad_handle` for a subscription that isn't one of the plugin's interceptions of a packet the server sends, or a key that isn't a connection handle. `stale_handle` for a single connection at load, another connection in a net call, and from a region or the global instance, a connection that isn't an online player's. `wrong_phase` in a mob AI provider's call. |
| `handshake_read()` | The handshake's body, without its length and ID: the protocol version, the host name, the port and the intention, as the client wrote them or the last interception left them. | `wrong_phase` outside a packet call for the handshake. |
| `handshake_replace(data)` | Replaces the handshake's body, as a proxy's forwarding does. A body that doesn't read as exactly one handshake is ignored, and so is any replacement at `PRIORITY_OBSERVE`. | `wrong_phase` outside a packet call for the handshake. `budget_exceeded` once the call's queued changes pass 8 MiB. |
| `packet_read()` | The intercepted packet's body, without its length and ID, as the client wrote it or Calcite built it, or as the last interception left it. | `wrong_phase` outside a packet call. |
| `packet_replace(data)` | Replaces the intercepted packet's body. For a packet a client sends, a body that doesn't read as exactly one packet of its type is ignored. Any replacement at `PRIORITY_OBSERVE` is ignored. | `wrong_phase` outside a packet call. `budget_exceeded` once the call's queued changes pass 8 MiB. For a packet the server sends, `bad_argument` for a body over 1 MiB, and `denied` where it [takes no replacement](#what-an-interception-may-change). |
| `packet_cancel()` | Drops the intercepted packet. Ignored at `PRIORITY_OBSERVE`. | `wrong_phase` outside a packet call. `denied` for the handshake, and for a packet the server sends that [can't be dropped](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Sends a packet the plugin built: see [Sending packets](#sending-packets). | See below. |

## Packets the server sends

An interception of a packet the server sends sees each packet of its type that Calcite sends a connection in status, configuration or play: replies, the world and its chunks, entities, fake blocks, and what Calcite sends again when something is hidden or shown. Only what a plugin sends itself, with `packet_send` or `custom_payload_send`, skips the interceptions.

Each packet goes to every interception of its type that is on for the connection, as a `CALL_KIND_PACKET` call in the net scope for that connection, whose target is the subscription. The calls run on the network thread as the packet is sent, in the order Calcite sends that connection its packets, and in the same order however many region workers the server runs. They run by priority, then in plugin load order, and each sees the packet as the one before left it. A cancel drops the packet, and no interception after sees it. An interception at `PRIORITY_OBSERVE` sees the packet but can't change it. What a call sends goes out right after the packet, or in its place if the call dropped it. If a plugin's call is under way as a packet is sent, the packet waits until that call is over, and everything sent to the connection after it waits behind it.

The plugins' fake blocks are laid over a packet first, then the interceptions run, and then the connection's [registry remapping](#registry-remapping) puts in the client's IDs, so an interception reads and writes the server's IDs. A replacement goes out as given, up to 1 MiB. Calcite doesn't read it, so a body the client can't read disconnects that client, as with `packet_send`. On a connection with registry remapping, a replacement the remapping can't read goes out as the packet was before it, and the server log says so the first time each interception does it.

Three exceptions are already in the client's ID space when the interception runs: the particles and sound in `explode`, the block state in a falling block's `add_entity`, and the enchantment and beacon effect IDs in `container_set_data`. Use the client's IDs when replacing those fields.

Every interception of a packet the server sends starts on for every connection. `packet_intercept_for` turns it off or on for every connection or for one, so a plugin can intercept only the connections it needs. From a net call the change applies to the packets sent after the call returns, from the [server scope](calling-the-host.md) to what's sent after it in the call's order, and from a region or the global instance from the start of the next tick. A reload starts each interception again as the new version's load sets it, for every connection.

Calcite prepares chunks on other threads ahead of time, but a connection with an interception of `level_chunk_with_light` on gets its chunks prepared on the network thread as they're sent, so they cost more to send.

### What an interception may change

Some packets the server sends stay Calcite's, or keep the fields Calcite and the client both rely on:

| Packets | Interception |
| --- | --- |
| Play's `bundle_delimiter`, `start_configuration`, `chunk_batch_start` and `chunk_batch_finished`, and configuration's `finish_configuration` | `packet_intercept` fails with `denied`. They frame the packets around them, or move the client to another state. |
| Status's `pong_response`. Configuration's `keep_alive`, `ping`, `registry_data`, `update_tags` and `update_enabled_features`. Play's `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` and `move_vehicle` | Only at `PRIORITY_OBSERVE`. `packet_intercept` fails with `denied` at any other priority. The server times the connection by them, waits for the client to answer them, or keeps a copy of what they tell the client, which a cancel or change would leave out of step: the level and dimension, the player's place, view, held slot, abilities and camera, block acknowledgements, the command tree, Calcite's own screens and the vehicle. The registries, tags and features say how the client reads every registry ID sent after them. |
| Configuration's `select_known_packs` and `code_of_conduct`. Play's `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` and `player_look_at` | `packet_cancel` fails with `denied`. The server waits for the client to answer them, or keeps what they tell it. |
| Play's `login` | No cancel, and a replacement keeps the player's entity ID, the list of worlds in any order, the type and ID of the world the player is in, and their current and previous game mode. |
| Play's `player_chat` | A cancelled message counts as never sent to that client. A replacement keeps what is signed and counted: the message's place, sender, signature, text, time, salt and last seen signatures. The content shown instead of the text, the filter mask and the chat type can change. |
| Play's `level_chunk_with_light` | No cancel, and a replacement keeps the chunk's coordinates, which the server marks as sent. |
| Configuration's `resource_pack_push` | No cancel, and a replacement keeps the pack's UUID, which the client answers with. |
| Play's `open_screen` and `container_set_content` | No cancel, and a replacement keeps its first two fields: the container ID, then the menu type or the state ID. The client sends them back with each click. |
| Play's `container_set_slot` | No cancel, and a replacement keeps the container ID, the state ID and the slot. |
| Play's `set_player_inventory` and `player_combat_kill` | No cancel, and a replacement keeps the slot, or the player's entity ID. |
| Play's `boss_event` | No cancel, and a replacement keeps the bar's UUID and the operation. |
| Play's `set_player_team` and `set_objective` | No cancel, and a replacement keeps the name and the method. |
| Play's `add_entity` | A replacement keeps the entity ID, its UUID and its type. |
| Play's `merchant_offers`, `update_recipes`, `recipe_book_add` and `recipe_book_remove` | `packet_replace` fails with `denied`. The client answers with places in their lists, which the server reads against its own. |

A replacement that changes a field it must keep is ignored, the packet goes on as it was, and the server log says so the first time each interception does it.

### Budget

A plugin's calls for packets the server sends share a budget of their own in each tick, as long as its tick budget (`plugin-tick-budget-ms`), apart from its other calls, so they can't use up its tick handlers' time. It counts CPU time, with the same real-time limit as every budget ([what a budget measures](capabilities-and-budgets.md#what-a-budget-measures)). The call that runs past it is a fault, and the plugin's interceptions are skipped for the rest of the tick, their packets going as they were. The server log says so the first time. However many packets a tick sends, one plugin's interceptions add at most its tick budget, or the real-time limit, and one call to the tick, and enough faults (`plugin-fault-limit`, 5 within 60 seconds by default) disable the plugin, which ends its interceptions. A native call that spends its time in the host's calls is found to have run past it only when it returns ([how a call is stopped](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Sending packets

`packet_send(connection, state, packet, data)` sends the client a packet the plugin built. `packet` is its ID in `state` in this protocol version, and `data` is its body, without its length and ID. Calcite doesn't read the body, so a body the client can't read disconnects that client, as any bad packet does. It goes out the way Calcite's own packets do, compressed and encrypted with them, and a connection's registry remapping applies to it too. Three parts reach the client as written: the particles and sound in `explode`, the block state in a falling block's `add_entity`, and `container_set_data` values.

From a net call, it goes to the call's own connection, in the connection's current state, once the call returns, in order with the call's custom payloads. From a region or the global instance, it goes to a connection in play, through the live handle that `player_connection` gives. Success means it's queued: the network sends it as the next tick starts, or drops it if by then the connection is gone or has left play. From the [server scope](calling-the-host.md) it doesn't wait for the next tick. What such a call sends a player, its messages, titles, menus, packets and payloads, goes out as the call ends, in the order it asked for them.

| Fails with | When |
| --- | --- |
| `unsupported` | `state` is login. |
| `bad_argument` | `state` has no clientbound packet with that ID (handshake and status have none here), or the body is over 1 MiB. |
| `denied` | The packet is play's `bundle_delimiter` or `start_configuration`, or configuration's `finish_configuration`. They change how the client reads what follows, so only Calcite sends them. |
| `wrong_phase` | In a net call, `state` isn't the connection's state. From a region or the global instance, `state` isn't play. In a mob AI provider's call. |
| `stale_handle` | In a net call, another connection. From a region or the global instance, the current-connection handle, or a player who has left or is leaving. |
| `bad_handle` | `connection` isn't a connection handle. |
| `budget_exceeded` | The call's queued changes pass 8 MiB. |

### Drawing on a map

Use `calcite.maps` to send one connection a rectangle of pixels. Sending needs `raw_packets` and protocol 779. `Patch.send` always preserves markers. The saved map stays intact. Later server updates can cover the drawing. `filled_map(id)` makes an item for an existing ID. `map_id(ctx, item)` reads it. Take the scale and lock flag from `live_map` in a live instance.

Use `send_markers` for markers alone. For a single update with pixels, pass `markers: list` to `Patch.send_with_markers`. Either list replaces every marker this viewer sees on that map, including server markers. An empty list clears them. Later map updates can replace them again. Use `live_map_mark` for a saved mark.

`MarkerKind.named` accepts the 40 vanilla keys that `marker_names()` returns as a `List<String>`. The `x` and `y` of a `Marker` are half pixels from the center, from -128 to 127. Positive `x` points right and positive `y` points down. On each axis, canvas pixel `p` maps to marker coordinate `2 * p - 128`. `rotation` is 0–15 in sixteenths of a turn. An optional `label` is plain text. The SDK accepts up to 256 markers and 65,535 bytes of modified UTF-8 across their labels. Invalid input returns `bad_argument` before any part of the update is sent.

Keep a `Canvas` for each distinct view. `Canvas.new()` starts transparent. `Canvas.new(base)` takes 16,384 bytes in row order. `put` and `fill` take `none` to reveal the base. Bytes 0–3 draw transparent and 248–255 are invalid. `draw` checks the whole source before clipping to coordinates 0–127. `packed` combines a block’s `map_color` with a shade from 0 to 3. For RGB matching, pass your 244 colors for bytes 4–247 in order to `Palette.from_rgb`. `nearest` checks up to 244 colors and returns 0 for alpha below 128.

If you have the high shade of each base, give `Palette.from_bases` 61 values in `0xRRGGBB` format, in order from base 1 to 61. It derives all four shades. For `0xAARRGGBB` pixels, `nearest_argb`, `pack_argb` and `draw_argb` use the same fixed RGB weights as `nearest` by default (`ColorMatch.Fixed`). Choose `ColorMatch.RedMean` to adjust the red and blue weights by the average red value of each pair. Ties go to the lower byte.

Even with caching, converting a detailed 128 by 128 image with many distinct colors can exceed your plugin's budget for one tick. Convert it in `on_load` if you can keep the result, or convert it in strips over several ticks.

Both bulk operations accept up to 16,384 pixels. Drawing requires positive dimensions and exactly one pixel per position in row order, even outside the canvas. Alpha below 128 hides the base with byte 0. `Palette.argb` and `Patch.argb` export bytes 0–3 as zero and opaque colors with alpha 255. The preview below puts an 8 by 8 icon in the center of a full map.

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` gives a full view. Send it first, also when the canvas has a base. `changes()` gives one rectangle with the pixels between changes too. The canvas doesn't know the saved map's pixels, so without a base those are transparent. Call `acknowledge(patch)` once all intended sends of that patch are queued. Pixels changed after `changes()` stay pending.

A canvas stays in memory only in a live instance or in a Wasm plugin's `Global`. An ordinary native plugin's memory is cleared after each call. Build the canvas again there and send `snapshot()`.

## Custom payload channels

`channel_register(channel, states)` registers a channel at load, open in the protocol states `states` names, one bit per state: `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` or `PROTOCOL_STATE_PLAY`. Calcite announces the channels open in configuration and in play to each client in `minecraft:register` as it enters those states, and keeps the channels each client announces (up to 256, of up to 128 bytes each).

A payload the client sends on the plugin's channel, in a state the channel is open in, arrives as a `CALL_KIND_MESSAGE` call in the net scope with the payload as its input. While the plugin's own configuration task runs, it goes to the task instead (see below). Payloads on channels nobody registered are dropped, as vanilla drops them.

In login, the server sends a payload as a query. A declined query gives `NetPayload.LoginDeclined`. An answer gives `NetPayload.LoginReply`, even if it contains zero bytes. Both carry the channel name.

| Call | Does | Fails with |
| --- | --- | --- |
| `channel_register(channel, states)` | Registers a channel, at load. A name without a namespace gets `minecraft:`. Registering the same channel again with the same states does nothing. | `bad_argument` for a name that isn't a namespaced ID, no states, or a state other than login, configuration and play. `conflict` for another plugin's channel, the same channel with other states, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` and `velocity:player_info`. `wrong_phase` after load. |
| `custom_payload_channel()` | Read the full channel name of the current incoming payload. Its numeric target and bytes stay unchanged. | `wrong_phase` outside a network message on this plugin's own channel. |
| `net_payload_kind()` | Identify a task start, task reply, login outcome, configuration message or play message without changing the input. | `wrong_phase` outside a task or message for the calling plugin. |
| `custom_payload_send(connection, channel, payload)` | Sends a payload on one of the plugin's channels. In a net call it goes out once the call returns. | `bad_argument` over 1 MiB. `not_found` for a channel no plugin registered. `denied` for another plugin's channel. In a net call, `wrong_phase` for a channel that isn't open in the connection's state, and `stale_handle` for another connection. |
| `connection_player(connection)` | The player on the current connection, in play, such as the one who sent a payload. | `wrong_phase` outside play. `stale_handle` for another connection. |
| `channel_open(channel)` | Opens a channel in play at any time, as Bukkit's plugin messaging does. Any number of plugins can have the same one open. Clients are told, and what they send fires `"client_payload"` in the player's region. A plugin that's disabled or reloaded lets go of its channels. | `bad_argument` for a name that isn't an ID. `conflict` for a channel some plugin registered at load, `minecraft:register`, `minecraft:unregister` and `velocity:player_info`. |
| `channel_close(channel)` | Lets go of a channel the plugin opened. Clients are told once nobody has it open. One from `channel_open_quietly` goes without a word. | As `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Opens a channel as `channel_open` does, but tells clients of it only as Paper does, for a plugin that follows Paper. Nobody is told as it's opened or closed. With `at_join`, each client is told as it joins: in one `minecraft:register` right after the brand in configuration and in one right after the login in play, with a NUL byte after each ID. Without it no client is told. | As `channel_open`. |
| `player_send_payload(player, channel, payload)` | Sends a player a payload on a channel the plugin opened, once the call is over. It's dropped if the client hasn't announced the channel. | `bad_argument` over 1 MiB. `stale_handle` for a player who left. |

From a region or the global instance, success means the payload is queued. The network sends it after the call, or drops it if the connection is gone, its state isn't one the channel is open in, or, in play, the client hasn't announced the channel. Those calls need the connection's live handle, which `player_connection` gives for an online player. The current-connection handle fails with `stale_handle` there.

A net call can't touch the world. To act on a payload in the game, a handler gets its sender with `connection_player` and sends a message to that player's region with `message_send` (see [Tasks and messages](tasks-and-messages.md)). The message goes out only if the call succeeds, and the region gets it at the next barrier. A `@message` struct's NBT and channel work as the payload: `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Reading and writing fields

`calcite.payloads` reads and writes a payload's fields as Minecraft's `FriendlyByteBuf` (`PacketByteBuf` in Yarn's names) does, so a plugin can talk to the client half of a mod. Use the fields in the order the mod's codec has them.

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

A field that's missing or malformed fails with `bad_layout`, and text that isn't UTF-8 with `bad_utf8`. A client can send anything, so catch these errors in the handler, drop the payload and return 0. A negative status counts as a fault, and too many faults turn the plugin off. `count` refuses a list longer than the bytes left could hold; pass the fewest bytes an element takes, such as `count(8)` for longs. `finish` fails if bytes are left over. The raw input of a configuration task's later calls starts with the channel's name, which `text` reads. `NetPayload.TaskReply` already has the channel and the body apart. Item stacks, text components and registry entries have no reader here.

Read an unnamed NBT tag with `try r.nbt()` and write one with `try w.nbt(value)`. The value is a `std.nbt.Tag?`, and `none` is a lone zero. In the mod, `FriendlyByteBuf.readNbt()` takes only a compound or `none`, and `ByteBufCodecs.TAG` takes any tag but not `none`. Each field allows 65536 bytes, 4096 tags and 32 nested containers, including the wrappers of mixed lists. If a tag is malformed or over these limits, `r.nbt()` fails with `bad_layout` and leaves the reader where it was. If a tag can't be written, `w.nbt` fails with `bad_argument` and appends nothing.

## Configuration tasks

`config_task_register(name)` registers a task at load. On login, the connection runs all registered tasks in order after registry sync and waits for each to finish.

To repeat one task for a player already in play, call `player_reconfigure(player, task)` from the player's region or server scope with both `player_admin` and `modded_clients`. Use a task your plugin registered. Success queues a request, and the task's own call tells you it went ahead. A busy player gives `conflict`: one asleep, in a menu, with items on the cursor or in the crafting grid, or still settling after joining or a teleport. Ask again a little later. A client that a plugin translates or that came through a gateway gives `unsupported`, and so does any request while the server records or replays. The tick barrier can still drop a request, when the player got busy in the same tick, another plugin asked first, or the server is stopping, restarting or switching registries.

The player stays in the world and other connections can join. After the client acknowledges the switch and syncs registries, only the chosen task runs. You can remember an earlier visit with `connection_state_write` and `connection_state_read`. Answer with `config_task_finish` in the task callback. Accepting starts the final client handshake. Refusal, failure, disabling or replacing the owner, or taking over 30 seconds for the whole exchange disconnects the player. The usual client acknowledgement deadlines still apply. Until then the player can't act but can still be hurt, so pick a safe moment.

A task starts as a `CALL_KIND_CONFIG_TASK` call in the net scope, whose target is the task's handle and whose input is the channels the client has announced so far, joined by NUL bytes. The task can finish in that call, or wait for the client: while it waits, each payload the client sends on one of the plugin's channels comes to the task as another call, whose input is the channel name as a protocol string (its length as a VarInt, then UTF-8), then the payload.

A task that isn't finished within 30 seconds, or whose plugin is disabled while it waits, disconnects the client with vanilla's incompatible-client message.

| Call | Does | Fails with |
| --- | --- | --- |
| `config_task_register(name)` | Registers a task, at load, and returns its handle. A name without a namespace gets the plugin's ID as one. | `bad_argument` for a name in another namespace or one that isn't an ID. `conflict` for a name that's taken. `wrong_phase` after load. |
| `config_task_finish(connection, task, accept, reason)` | Finishes the task for the connection. `accept` lets configuration go on to the next task. Otherwise the client is disconnected with `reason`, an NBT text component, or vanilla's incompatible-client message when `reason` is empty. | `bad_handle` for a `connection` or `task` that isn't a handle of that kind. `wrong_phase` outside this task's own call, for any task but the one the call is for, or for a second finish in the same call. `stale_handle` for another connection. `budget_exceeded` once the call's queued changes pass 8 MiB. |

## Registry remapping

A client whose mods add registry entries may number them differently from the server. `registry_remap(connection, registry, mapping)` tells Calcite how that connection's client numbers one registry, and from then on the IDs the server sends that client are translated. `mapping` is little-endian `u32` pairs, the server's ID and then the client's. IDs it doesn't list go out unchanged. An empty mapping removes the connection's remapping for that registry. Where a configuration task remaps a registry that has tags, the client is sent the tags once more as the tasks end, with the plugins' own blocks where it now knows them.

| Call | Does | Fails with |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Remaps a registry's network IDs for one connection. Works in any net call but a packet call. | `bad_argument` for an unknown registry, a length that isn't a multiple of 8, a server ID listed twice, two server IDs mapped to one client ID, a client ID out of range, or a data-driven registry whose pairs don't swap IDs among themselves. For blocks, also `bad_argument` for an ID that isn't a block, a block other than air mapped to air (0), or a block mapped onto one with a different number of states, unless the blocks swap IDs in a cycle. `wrong_phase` in a packet call. `stale_handle` for another connection. |
| `registry_remap_fallback(connection, registry, mapping)` | Sets a many-to-one outbound fallback mapping for one connection (for example mapping newer block states to stone). Requires `raw_packets`. For `block`, pairs are `(server_block_state_id, client_block_state_id)`; for other registries, `(server_id, client_id)`. Empty clears it. | `bad_argument` for an unknown registry, a length not divisible by 8, a duplicate server ID or an out-of-range client ID. `stale_handle` for another connection. |

## Data pack registries

A mod can add a data pack registry of its own that the server sends every client, as vanilla does with biomes and enchantments: on Fabric and NeoForge, one the mod syncs. Such a client expects the registry from any server, and fails on the first ID it looks up in one it never got. `pack_registry_send(connection, registry, folder)` sends it from the enabled data packs, the plugin's own [`data` folder](packaging.md) among them. Call it in a configuration task, for a client whose channels say it has the mod.

| Call | Does | Fails with |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Sends the registry `registry`, such as `mymod:gem_type`, once the call returns, in order with its custom payloads. Its entries are the `.json` files in `data/<namespace>/<folder>/` and the folders below it. Calling it again for the same registry in one configuration does nothing. | `bad_argument` for a registry or folder that can't be a name. `denied` for a registry the server sends itself. `wrong_phase` outside configuration. `stale_handle` for another connection. `budget_exceeded` once the call's queued changes pass 8 MiB. |

An entry's ID is `<namespace>:<path>` without the folder and `.json`. Where more than one pack has a file, the last pack's counts. The entries are sorted by ID, which is also the order the client numbers them in. Each is the file's JSON as NBT: whole numbers in the smallest type that holds them, `true` and `false` as bytes, and fields that are null left out. A mod's codec reads that as it would read the file. A file that isn't JSON, has a null in a list, or is over 1 MiB is left out, and the server log says why. A registry with no files is sent empty.

The server reads the files for the first client and again at each `/reload`. Clients that are connected keep what they got until they go through configuration again.

## Protocol translation and connection state

A protocol translator plugin can claim a connection during its handshake packet call with `connection_translate(connection, client_protocol, flags)` (requiring `raw_packets`). Once claimed:

- Every inbound frame in status, login, configuration and play arrives as a `CALL_KIND_FRAME` call before Calcite decodes it, and every outbound frame Calcite sends arrives as a `CALL_KIND_FRAME` call after encoding (including observe-only and state-transition packets).
- `target` packs `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection`: 0 serverbound, 1 clientbound, 2 closed, 3 accepted; `closed` calls are read-only) and `packet_id = target >> 16`. If a `CALL_KIND_FRAME` call fails, Calcite fails closed and disconnects the client.
- `packet_read()` returns the packet body; `packet_cancel()` drops the frame; `packet_replace(data)` replaces the body with the same ID; `frame_replace(packet, data)` replaces both ID and body; `frame_emit(connection, direction, packet, data)` emits extra frames in either direction (including from global scope).
- A translator that claims with `TRANSLATE_FLAG_BATCH_FRAMES` gets the packets to the client in play together (minor version 181): as the tick ends, or sooner where something has to come after them, such as a packet from the client. One call can answer many. `frame_next()` goes on to the next packet and returns its target, and what the call did before that stays the answer to the packet before. It returns 0 when none is left, and when a tenth of the time a call has is used, so the rest comes in a call of its own. Calx plugins dispatch with `calcite.abi.connection_frames`, which does this for a `ConnectionFrames` handler. What a call does beside its answer counts later than without the flag. A `registry_remap` or `packet_intercept_for` misses the packets already waiting, what `packet_send` sends goes behind them, and other calls read what `connection_state_write` keeps once they're handed over. An older server answers `bad_argument` to the flag, so check `abi_version()` before you set it.
- Online-mode X25519 session key derivation uses the client's original handshake protocol (or the value set by `connection_translate` / `connection_protocol_set`), so 26.4 (778) clients can join in online mode after rewriting the handshake.
- During login `CALL_KIND_FRAME` calls (excluding `closed` and `accepted`), a translator plugin may start `async_http` and `async_sql` operations. Passing `TRANSLATE_FLAG_OWN_LOGIN` hands the entire login wire exchange to the plugin: Calcite forwards login frames to `CALL_KIND_FRAME` and lets the plugin control `connection_set_encryption`, `connection_set_compression` (applied in exact call order with `frame_emit`) and `connection_login_complete`.
- To send login success only after admission, claim with both `TRANSLATE_FLAG_OWN_LOGIN` and `TRANSLATE_FLAG_NOTIFY_ACCEPTED`. Call `connection_login_complete` with the proposed profile. Once access checks pass and any previous session has left, Calcite calls the translator once with `FRAME_DIRECTION_ACCEPTED`, login state and packet ID zero. Read the resolved profile with `packet_read()` (unnamed NBT with `name`, `uuid` as four ints and optional `properties`). Send the reply with `clientbound` `frame_emit` before Calcite starts configuration or waits for the client's acknowledgement. This is a notice with no underlying packet (`serverbound` `frame_emit`, `packet_cancel`, `packet_replace` and `frame_replace` return `wrong_phase`). A refusal or disconnect during admission never sends it. The flag changes neither authentication nor access checks.
- For releases from 1.8 through 26.3 a translator may request `TRANSLATE_FLAG_LEGACY_LOGIN` on the login handshake. The claimed protocol must match the client's original handshake. In online mode Calcite handles key exchange, encryption and session verification. Pass both `key` packets unchanged. For 1.19 through 1.19.2 Calcite reads credentials before hello translation and checks signed challenges and certificates. The translator still handles the compression switch and converts the login success reply. This flag is incompatible with `own_login`. With `velocity-forwarding=true` there is no key exchange. Calcite asks the proxy for the player with a `custom_query` on `velocity:player_info`, as for a native client, so pass it and its answer unchanged. Clients before 1.13 have no such packet and are refused at the handshake.
- With `TRANSLATE_FLAG_RESUME` the player stays connected through a hot restart (minor version 21). The old plugin goes on translating until the new process takes over, also after its `on_unload`. The new process then shows the client's original handshake to its own plugins, and the one that claims the connection with this flag takes over. Its first frames are clientbound ones in `play` that clear the client's boss bars (`boss_event`) and tab list (`player_info_remove`), then `start_configuration`. All it knows of the connection's past is what the plugin with the same ID last stored with `connection_state_write` in the old process: `connection_state_read` returns that from the `handshake` call on. It may come from another version of the plugin. Configuration, `login` and the world follow as for a player who joins. For a client from before 1.20.2, which has no configuration, the plugin answers `start_configuration` and what follows itself, and has to make the client start over at the new `login`. If no plugin claims the connection, it's closed. Without the flag, the player is told to join again as the server freezes. A crash closes a claimed connection either way, and the player can join again.
- `connection_state_read` and `connection_state_write` store up to 256 KiB of plugin-private state per connection across calls (freed on disconnect), `connection_info` returns connection and server protocol metadata (including the live connection handle), `connection_mods` returns the mods the client says it has, `connection_disconnect` sends a state-appropriate disconnect packet (including custom handshake refusals), `config_read` works in net scope, and `status_ping` can modify its `protocol` field.
- Some older clients, such as 1.8, leave it to the server to move what they ride, where a current client moves it itself and sends `move_vehicle`. `connection_server_steers(connection, true)` has Calcite do it for a claimed connection: a horse, camel, pig, strider, nautilus, happy ghast, boat or raft its player steers is moved by the keys of their last `player_input`, their look and their riding jumps (`player_command`), as a current client would have moved it. The player is sent its moves like everyone who sees it, and their `move_vehicle` for it is ignored. Call it in play, for example from the frame of the clientbound `login`. It's off until set, and kept until set again or the connection closes. No other connection is affected.
- `connection_clicks_by_item(connection, true)` is for a claimed client whose item components can't be told of as the server's are. A `container_click` says what the client has in each slot it changed, and Calcite sends every slot that differs again. With this on, a stack in a click with no components, neither set nor removed, is compared by its item and count alone, so an enchanted or named stack isn't sent again after every click. Pass a stack's component hashes on where they're right, and leave all of them out where they can't be: one with any is still compared in full. The server moves its own stacks either way, and a click with a stale state ID still gets the whole menu back. Call it in play. It's off until set, and kept until set again or the connection closes.
- `connection_use_once(connection, true)` is for a claimed client that's shown another block or item in the place of one it doesn't know. One click is up to four uses: the main hand on the block or entity, the main hand by itself, then the other hand the same way. A client of the server's version stops at the first that's taken. An older one that thinks nothing happened goes on, so a pearl put in a decorated pot is followed by one thrown, and a honeycomb that waxed copper by a torch from the other hand. With this on, the uses behind the one that was taken do nothing, and the client gets its inventory and the clicked blocks again. While a menu is open, the other hand's slot comes as `set_player_inventory`. Where nothing was taken, the next use has its turn. Pass everything on as the client sends it, its moves and tick ends too: anything but a swing or an answer to the server ends the click, and so does more than a tick, or more than 10 where not even a swing came behind a use on a block or an entity and your plugin is built for API 1.179 or newer. Only a move that repeats the position, or gives any while the player rides something, right before a `use_item`, as clients from 1.17 to 1.20.6 send, doesn't. If you leave out a swing, send a `client_tick_end` in its place, as the swing is what says that the client's own game took the click. Call it in play. It's off until set, and kept until set again or the connection closes.
- `connection_loads_pack(connection, on)` is for a claimed client that loads a resource pack Calcite doesn't offer itself. A game up to 1.12.2 stands still while it loads one and doesn't answer keep-alives. Turn it on when the client says that it takes the pack and again when it says that it has fetched it, and it may answer nothing for `resource-pack-load-seconds`. Turn it off as soon as it answers again. It isn't needed for the packs Calcite offers such games.
- `connection_resend(connection)` is for a claimed client that's shown the same blocks and items otherwise from now on, such as when it took a resource pack while its player was in. Calcite sends it the chunks it has once more, nearest first, at the pace it takes them and after those it's still to get. Each arrives as a frame like any other, so translate it the way it should be now. The client keeps its chunks meanwhile, and what changes and moves in them is sent as before, so until a chunk comes the client may see blocks in it translated both ways. The items in its inventory and in a menu it has open go at once. Entities aren't sent again. Call it in play, once for each change, as a call while some are still to go starts over.
- `connection_resend_chunk(connection, chunk_x, chunk_z)` is for a claimed client that's better off with a whole chunk than with the list of what changed in it. A game up to 1.13.2 works out the light for each block of a `section_blocks_update` by itself, so a large floor high above the ground makes it stand still for seconds, while a chunk brings its light. Cancel the change, call this, and translate the chunk when it arrives, most often within a few ticks: it waits for the light of what changed before the call. It holds everything that changed until it's sent.
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` is for a claimed client that's shown another block in the place of one it doesn't know. A client works out the light around a block that changes by itself, so a lamp shown as one that gives no light stays dark until the chunk comes again. Call this when you translate such a change, for each chunk the light reaches, those beside it too, with the sections it reaches there, and the client is sent a `light_update` with the server's light as soon as that's worked out, most often in the next tick. There's nothing to cancel.
- Passing `TRANSLATE_FLAG_CONNECTION_HEAP` (native Calx SDK plugins only; other runtimes and C plugins without `calcite_sdk_frame_root` receive `unsupported`) runs each claimed connection's `CALL_KIND_FRAME` calls in a persistent per-connection heap limited by the plugin's `heap-mb` budget. Dispatch frames through `calcite.abi.connection_frame` with a `ConnectionFrames` handler; the SDK creates the handler on the first frame, reuses it across frames, and frees that connection's heap on close, fault, or plugin unload or disable. Closing a connection that never ran a frame does not allocate a connection heap. As many persistent connection heaps may be active across the server as the game port lets in connections, `max-players` + 256, but at most 768, so that worldgen and other plugins have some of their own; excess connections fail closed with a warning log without faulting or disabling the plugin. The first is logged at once, and those in the next minute in one line with their number.

The server side of a mod with blocks, menus and payloads of its own usually needs a [live instance](live-instance.md#clients-with-the-mod), which also gets what clients send on any channel in the plugin's namespace.

Reference: [net](api/net.md).
