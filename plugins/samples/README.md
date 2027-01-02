---
title: Sample addons
description: Homes, Chat filter, Teleport requests, Zombie heart, Supply drops, and Keeper build with the plugin SDK.
---

# Sample addons

These six plugins build as native libraries or as WebAssembly with the plugin SDK. Calcite tests both builds on a test server. The [plugin host API](../api/HOST_API.md) and its guides explain the attributes and calls they use.

| Addon | Stresses | File |
| --- | --- | --- |
| Homes | Commands, persistent per-player data, teleporting | [`homes/homes.calx`](homes/homes.calx) |
| Chat filter | Events that can cancel or change what happens, string handling | [`chatfilter/chatfilter.calx`](chatfilter/chatfilter.calx) |
| Zombie heart (custom mob drop) | Entity and loot events, making an item | [`zombieheart/zombieheart.calx`](zombieheart/zombieheart.calx) |
| Teleport requests (cross-region teleport) | Messages between region instances, handing a player to another region | [`tpa/tpa.calx`](tpa/tpa.calx) |
| Supply drops (timed world event) | Scheduler, the global instance, broadcasting to every region | [`supplydrop/supplydrop.calx`](supplydrop/supplydrop.calx) |
| Keeper (protection, logging and editing) | Guard boxes, the change log, queued world edits and their undo | [`keeper/keeper.calx`](keeper/keeper.calx) |

By default a plugin gets the capabilities its manifest requests. Where a sample below needs a grant, that's only with `require-trusted-plugins=true`. See [Capabilities and budgets](../../docs/plugins/capabilities-and-budgets.md).

Homes builds against the SDK, with its manifest in [`homes/homes.toml`](homes/homes.toml) and its package in [`homes/calx.toml`](homes/calx.toml).

Chat filter uses [`chatfilter/chatfilter.toml`](chatfilter/chatfilter.toml) and [`chatfilter/calx.toml`](chatfilter/calx.toml). Build from `chatfilter/` with `calx build --plugin chatfilter.calx` or `calx build --target wasm32 chatfilter.calx`. Install the binary beside `chatfilter.toml`, then set `words`, `action` (`mask`, `block`, or `strike`), `strikes_to_mute`, and `mute_minutes` in `plugins/chatfilter/config.toml`. The word list is empty by default. A mask changes what recipients see, not the signed text they receive. Operators can run `/chatfilter mute <player> [minutes]` and `/chatfilter unmute <player>`.

## Teleport requests

`/tpa <player>` asks to teleport to another player. The recipient can click Accept or Deny, or use `/tpaccept [player]` and `/tpdeny [player]`. Without a name, these commands use the newest pending request. All three use `tpa.use`. Requests expire after `expire_ticks` (default: 1200 server ticks, about 60 seconds). Teleport uses the recipient's latest position when acceptance is delivered. If either player has left, no teleport occurs.

[Manifest](tpa/tpa.toml) · [`calx.toml`](tpa/calx.toml)

Zombie heart adds an edible red-dye item to the drops of zombies killed by players. Looting on the weapon held at death improves the odds. Build from `zombieheart/` with `calx build --plugin zombieheart.calx` or `calx build --target wasm32 zombieheart.calx`, then install the binary beside [`zombieheart.toml`](zombieheart/zombieheart.toml). It needs a grant for `registries`. Set `chance`, `looting_bonus`, and `heal` in `plugins/zombieheart/config.toml`.

Supply drops places loot chests near online players and removes expired chests that no one opened. Build from `supplydrop/` with `calx build --plugin supplydrop.calx` or `calx build --target wasm32 supplydrop.calx`. [Package the build](../../docs/plugins/packaging.md) with [`supplydrop.toml`](supplydrop/supplydrop.toml) as `plugin.toml`. Include the supplied `data/` directory in a native bundle, or copy it to `plugins/supplydrop/data/` for either runtime. With `require-trusted-plugins=true`, a bundle's own `data/` loads only if the plugin is in `trusted-plugins`. Set `every` and `lifetime` in ticks, `min_players`, `radius` in blocks, and `loot` in `plugins/supplydrop/config.toml`. A drop tries the player's column if its chosen column is unavailable. An expired crate waits until a player is in a region that can edit it.

## Keeper

Keeper guards one configured box with `world_guards_set`, logs every change of a block (and what containers and block entities hold) in that world to the server log with `world_changes_watch` and `world_changes_read`, and queues a one-block `world_edit` that `/keeper undo` reverses from its undo rows. Build from `keeper/` with `calx build --plugin keeper.calx` or `calx build --target wasm32 keeper.calx`, install the binary beside [`keeper.toml`](keeper/keeper.toml), and set the box in `plugins/keeper/config.toml`. It needs grants for `action_audit` and `world_write` under `[plugins.keeper]` in `plugins/capabilities.toml` when `require-trusted-plugins=true`, and its commands use `keeper.admin`. See [`keeper/README.md`](keeper/README.md) for the box, the log line, and what the guard does and does not refuse.

## Pack links

Pack links publishes resource packs and gives players links to them. `/pack` lists the packs, and a click on one downloads it in the browser. The command uses `packlink.use`.

Build [`packlink.calx`](packlink/packlink.calx) from `packlink/` with `calx build --plugin packlink.calx` or `calx build --target wasm32 packlink.calx`. Install the binary beside [`packlink.toml`](packlink/packlink.toml). Put finished zips, or folders with a `pack.mcmeta`, in `plugins/packlink/files/`, and name them in `plugins/packlink/config.toml`, for example `packs = ["blocks.zip", "sounds"]`. Players download from the game's own port. See [Resource packs](../../docs/plugins/resource-packs.md).

## Web link

Web link puts the pages of a program on this machine at the address players join by, and gives players a link to them. `/web` shows the link, and a click opens it in the browser. The command uses `weblink.use`.

Build [`weblink.calx`](weblink/weblink.calx) from `weblink/` with `calx build --plugin weblink.calx` or `calx build --target wasm32 weblink.calx`. Install the binary beside [`weblink.toml`](weblink/weblink.toml). In `plugins/weblink/config.toml`, set `path`, such as `"/"`, and the program's `address`, such as `"127.0.0.1:8000"`. With `require-trusted-plugins=true`, it needs a grant for `web`. See [Web pages](../../docs/plugins/web-pages.md).

## Servers

Servers takes players from one server of a [network](../../docs/guide/network.md) to another. The Esc screen gets a button that lists the other servers, `/server` shows the same list, and `/server <id>` goes straight to one. The commands use `servers.use`.

Build [`servers.calx`](servers/servers.calx) from `servers/` with `calx build --plugin servers.calx` or `calx build --target wasm32 servers.calx`. In the network's `plugins/`, beside `network.toml`, put the binary and [`servers.toml`](servers/servers.toml): every server gets them from there. In `plugins/servers/config.toml`, `button`, `title` and `icon` set the texts and the icon beside them, `icons` gives servers an icon, such as `["survival=iron_sword"]`, and `hidden` leaves servers out of the list. With `require-trusted-plugins=true` it needs grants for `player_admin` and `virtual`.

## Modded client showcase

Build [`modded_showcase.calx`](modded_showcase/modded_showcase.calx) from `modded_showcase/` with `calx build --plugin modded_showcase.calx` or `calx build --target wasm32 modded_showcase.calx`. Install the binary beside [`modded_showcase.toml`](modded_showcase/modded_showcase.toml). It needs grants for `registries` and `modded_clients`, under `[plugins.modded_showcase]` in `plugins/capabilities.toml`.

Use a test server: clients that do not announce `modded_showcase:version` in `minecraft:register` before answering Select Known Packs cannot join. The server syncs the `modded_showcase:resonance` damage type and sends a one-byte version challenge (`1`) on `modded_showcase:version`. A client checks the registry entry and replies on the same channel with its supported version as one byte. Only version `1` lets configuration finish. The TCP test simulates this client; no Fabric or NeoForge client mod is included.

## Live showcase

[`live_showcase.calx`](live_showcase/live_showcase.calx) adds a gauge with a [live instance](../../docs/plugins/live-instance.md) behind it. Using one turns it and every gauge joined to it by one, up to 15 and then back to 0. They light up, count down by one each second, and a comparator reads them. What they show is saved in their block entities. Get one with `/give @s live_showcase:gauge`.

Build from `live_showcase/` with `calx build --plugin --release live_showcase.calx`. It's native only. Install the library beside [`live_showcase.toml`](live_showcase/live_showcase.toml), and copy `data/` to `plugins/live_showcase/data/` for its loot table. With `require-trusted-plugins=true` it needs grants for `live` and `registries`.

## World generation and mob AI/combat showcases

- [World generation](worldgen_showcase/README.md): Replace Overworld terrain with granite ridges and seeded diorite seams.
- [Eroded highlands](worldgen_generator/README.md): Generate the whole Overworld, with eroded mountains, caves, biomes and villages.
- [Mob AI and combat](mob_ai_showcase/README.md): Make zombies hunt pigs and take half damage.

## What the drafts found

The five samples were first drafted in imagined Calx syntax (`P0.1`), before the compiler and the host existed. These are the design results. The names and syntax in them are the drafts', not the SDK's. The ones that became decisions are logged in [`../../docs/decisions.md`](../../docs/decisions.md).

1. **Regions keep no plugin state (D42).** Regions split and merge (D22), so state kept per region would need plugin code to split and merge it. None of the five needed it. State lives on players, chunks and entities (and moves with them), in the global instance, or in the config, whose derived values are shared read-only.
2. **Views and handles (D43).** `Player`, `Region`, chunk data and other live objects are *views*: references that can't be stored, captured by a closure or sent. They're valid only in the handler that got them, which is what makes region scoping a compile-time check. `PlayerRef` and other handles (D24) can be stored and sent, and resolving one gives a view only in the region where the object is. Plugin code never writes a lifetime.
3. **Closures that run later capture only values that can be sent.** A task or callback can fire after the player has moved to another region, so it gets the player back as a fresh view (`p.after(...) |p| { ... }`) instead of capturing the old one. The compiler checks the captures.
4. **Randomness and time come from the host (D44).** Each plugin has its own random stream per region and one in the global instance, never vanilla's, so installing a plugin doesn't change what vanilla rolls next. `server.now()` is the wall-clock time captured once at the start of the tick and recorded in the input log, so replays match (D21).
5. **Chat is filtered by masking (D45).** Changing a signed chat message breaks its signature. The filter masks ranges with vanilla's own filter mask, which the client shows as `####`. The host converts UTF-8 byte ranges to the UTF-16 positions the protocol uses.
6. **Messages have explicit delivery rules (D46, D50).** A message is handled the next time its destination runs: a region's message to `global` sent while handling packets is handled later in the same tick, a global instance's message to a region is handled in that region's world phase of the same tick, and a message between regions is handled in the next tick. To a player it goes wherever they are, and if they're offline it's dropped, or kept until they join with `offline: keep`. To a position it goes to whichever region owns that chunk at delivery, and if the chunk isn't loaded the sender chooses `load: true` (load it, then deliver) or `load: false` (deliver when it next loads).
7. **Events carry snapshots of facts from other regions.** A zombie can die to an arrow shot from another region, so `EntityDeath` carries the killer as a `PlayerRef` and a copy of the weapon, instead of the handler reaching across regions.
8. **Teleporting is a request resolved at the tick barrier.** `p.teleport(location)` and `p.teleport_to(player_ref)` hand the player over to another region or dimension if needed, loading chunks first. `teleport_to` uses the target's position at the barrier. Failures come back to a callback in the player's region.
9. **Every region can read a player directory.** Names, handles, worlds and positions, snapshotted at the start of each tick, in a fixed order. Commands use it to resolve player arguments, and the global instance uses it to pick players.
10. **Coarse events keep handlers cheap.** `PlayerMoveBlock` fires only when a player enters a new block. Movement handlers are the most common source of plugin lag on other servers.
11. **Attributes need a codegen mechanism in Calx.** Nearly every host API feature here is an attribute (`@command`, `@save`, `@message` and the rest). Calx needed a way for a library to define attributes that generate code at compile time, so the host API isn't hard-coded into the compiler. It has one now, and the SDK's attributes are written with it.
12. **Vanilla parity issues for the global systems inventory (`P0.4`).** Entity selectors (`@a[distance=..10]`, `@p`) and player-name arguments have to see players in every region, and broadcasts have to reach every region on the same tick.
