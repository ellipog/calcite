---
title: Configuration
description: server.properties, calcite.properties, server icon, and access lists.
---

# Configuration

A Calcite server's folder looks like a vanilla server's, and Calcite reads vanilla's files as vanilla reads them, so a server's folder can move over unchanged. Calcite's own settings go in a file of their own, `calcite.properties`.

## server.properties

Vanilla's file, read as vanilla reads it: UTF-8, or ISO-8859-1 if it isn't, with Java's rules for escapes, continued lines and comments. A setting that's missing or doesn't parse is its default.

As the server starts, it writes the file back as vanilla does, so a new server gets one with every setting vanilla has, at vanilla's default. The one exception is `white-list`, which is `true` in vanilla's and `false` in Calcite's ([why](../../rig/differences/properties-whitelist-default.md)). Keys vanilla doesn't read are kept as they are.

The [server.properties generator](https://calcitemc.com/server-properties-generator) makes the file for a new server, and the [MOTD editor](https://calcitemc.com/minecraft-motd-editor) makes the `motd` line and the icon.

What each setting does:

| Setting | What it does |
| --- | --- |
| `server-ip`, `server-port` | Where it listens. Leave `server-ip` empty for every IPv4 and IPv6 address. The port is 25565 by default |
| `online-mode` | Checks players' accounts with Mojang. On by default |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | What the server list shows |
| `enable-legacy-status`, `status-contact-details` | Whether it answers the server list of clients from before 1.7, on by default, and contact details sent with the status |
| `white-list` | Lets in only the players on `whitelist.json` and operators. Off by default |
| `enforce-whitelist` | Also kicks players already on the server who aren't on the whitelist, when the whitelist is turned on or reloaded, or someone is taken off it. Off by default |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | The world's folder, and how a new one is made |
| `generator-settings` | A new flat world's layers and biome, as JSON, with `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | The data packs a new world starts with and without, by ID, separated by commas |
| `max-world-size` | How far from 0, 0 the world border can reach, in blocks. 29999984 by default, which is the most |
| `gamemode`, `difficulty`, `hardcore` | A name, such as `creative`, or vanilla's number |
| `force-gamemode` | Puts players in `gamemode` each time they join. Off by default |
| `spawn-protection` | How far from the spawn only operators can build, in blocks, while there are any operators. 16 by default, 0 is off |
| `allow-flight` | Doesn't kick players for flying in survival. Off by default |
| `player-idle-timeout` | Kicks players who do nothing for this many minutes. 0, the default, never does |
| `op-permission-level`, `function-permission-level` | The permission level of new operators, 4 by default, and of data packs' functions, 2 by default |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Tells operators what commands from the console and RCON did. On by default |
| `pause-when-empty-seconds` | Pauses the world after this many seconds with nobody online. 60 by default, 0 or less never does. [Deep sleep](../hosting.md#deep-sleep) shuts the server down instead |
| `max-chained-neighbor-updates` | How many block updates one change may set off. 1000000 by default, below 0 is no limit |
| `view-distance`, `simulation-distance` | How far players see, and how far the world runs, in chunks |
| `network-compression-threshold`, `rate-limit` | Packets bigger than this are compressed; a player who sends more packets a second than `rate-limit` is kicked |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Signed chat, proxy checks and transfers, as in vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | The burst of chat and commands a player may send |
| `log-ips` | `false` logs `IP hidden` for every address |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | The resource pack players are offered |
| `enable-code-of-conduct` | Shows the `.txt` files in `codeofconduct/` to each player in their language, to accept before they join |
| `bug-report-link` | The link the game's pause menu offers for reporting a bug |
| `region-file-compression`, `sync-chunk-writes` | How region files are written |
| `entity-broadcast-range-percentage` | How far away players see entities, as a percentage of each kind's range |
| `max-tick-time` | A tick that takes this many milliseconds too long stops the server and writes a crash report to `crash-reports/`. A server that's only behind goes on. 60000 by default, `-1` turns it off |
| `enable-rcon`, `rcon.port`, `rcon.password` | Remote console. Off by default, and off while the password is empty. Port 25575 |
| `enable-query`, `query.port` | Answers GameSpy 4 queries, on UDP. Off by default. Port 25565. `query-plugins` in `calcite.properties` says whether it lists plugins |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | The management server: its address, `localhost` by default, its port, where 0 picks a free one, the 40 letters and digits a client signs in with, made as the file's first written, the web origins let in, and the seconds between the status notices it sends, 0 for none. Off by default |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | TLS for the management server, on by default, with a PKCS #12 keystore. The password can be in the environment variable `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD` instead. TLS 1.3 only ([why](../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | A text filter service for chat, signs and books. Version 0, the default, works. Version 1, the Player Safety Service, can't sign in yet |
| `allowed-connection-ids` | Lets in only connections whose address has one of these `_id` values, separated by commas. Empty lets in all |
| `key-rotation-period-seconds` | How often the key that logins are encrypted with is replaced. 60 by default, 0 is for every login |
| `use-native-transport`, `enable-jmx-monitoring` | Nothing in Calcite: they set up vanilla's JVM |

As a guard against floods, Calcite holds at most `max-players` + 256 game connections, 32 RCON connections and 32 management clients at once, and closes any more.

## calcite.properties

Calcite's own settings, in the same format, read the same way. A server that has none writes one, with each setting at its default and a comment on what it does:

<!-- calcite.properties -->

A setting that stops the server, such as forwarding with no secret, is logged as `Failed to start the minecraft server: ...`.

## The server icon

`server-icon.png`, beside `server.properties`, is the picture in the server list. It must be a 64 × 64 PNG, as vanilla checks it.

## Who may join

Calcite reads vanilla's lists as it starts, as vanilla writes them, and writes an empty one where there's none:

| File | What it holds |
| --- | --- |
| `whitelist.json` | The players `white-list=true` lets in, by UUID and name |
| `ops.json` | Operators, with their `level` and whether they may join a full server, `bypassesPlayerLimit` |
| `banned-players.json` | Banned players, with the reason and when the ban ends, if it does |
| `banned-ips.json` | Banned addresses |

Players are told what vanilla tells them: that they're banned, why and until when, that they aren't on the whitelist, or that the server is full. `ban`, `pardon`, `whitelist`, `op` and `deop` change the lists and save them, as vanilla's do. A list changed by hand is read again when the server starts, or for the whitelist on `whitelist reload`.

## Tries to log in

Vanilla lets an address try to log in as often as it likes. On a public server, `login-throttle=4000` in `calcite.properties` refuses a try from an address that tried less than 4 seconds before, and tells the player to wait a moment.

An address can also have at most 32 connections open whose players haven't joined yet, status pings included. Any more are closed at once, and the log says so at most once a minute for each address. An IPv6 address counts together with the rest of its /48. Players who have joined don't count, so any number of them can play from one address. `pending-connections-per-address` sets the limit, and `0` means no limit, as in vanilla.

`127.0.0.1` and the addresses of private networks, Tailscale's `100.64.0.0/10` included, have no limit, since a proxy or tunnel you run may give every player one of those. With `velocity-forwarding` on, no address has one. If a proxy or tunnel elsewhere gives all players one public address, raise the limit.

## Slow resource packs

A game up to 1.12.2, let in by a plugin such as [Refract](older-versions.md#calcite), stands still while it loads a resource pack and answers nothing until it's done. On a slow computer that can take longer than the 15 to 30 seconds vanilla waits for an answer. So Calcite waits longer for a player on one of those versions who was offered a pack.

| Setting | Default | What it sets |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | How many seconds Minecraft 1.12.2 and older, where a plugin lets them in, may answer nothing while they load a resource pack, from 0 to 600. Everyone else has vanilla's time, and with `0` so have they |

If their connection breaks meanwhile, the player can be seen as online for that long. Games from 1.13 on answer while they load, so they get no extra time.

## Late moves

When the server or a player's connection hitches for a moment, several of the player's moves come at once. Vanilla then sends back whoever is fast, such as with a riptide trident or an elytra. Calcite takes those moves if they're no more than the player had time for, each no longer than a single move may be.

| Setting | Default | What it sets |
| --- | --- | --- |
| `late-move-ticks` | `10` | How many ticks of late moves are taken at once, from 0 to 20. A higher number is easier on players with a bad connection, but lets modified clients move further at once. `0` checks moves exactly as vanilla does |

## Unsigned chat

With `enforce-secure-profile=true`, every chat message has to be signed by the player's game. Players on 1.19.2 and older, whom a plugin such as [Refract](older-versions.md#calcite) lets in, can't sign in a way that can be checked, so their messages are refused.

| Setting | Default | What it sets |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Lets players on 1.19.2 and older chat without signing. Everyone else still has to sign |

What you give up:

- Any player can get this by joining with an older version, or with a changed game that says it is one. With this on, signing is a player's choice.
- Their messages can't be reported to Mojang, and players can't hide them in the game's Social Interactions screen. They also reach players who chose Only Show Secure Chat, or whose account only allows chat with friends. Bans, `/msg` and chat plugins work as for everyone else.
- Only the server's own login shows who wrote them. The log marks their chat and `/me` with `[Not Secure]`. Whispers and team messages aren't logged.

With `enforce-secure-profile=false` or `online-mode=false`, nobody has to sign and this setting does nothing.

## Anti-xray

An x-ray client draws the world without its stone, so it shows every ore and buried chest the server sends it. Calcite's anti-xray stops sending what no player can see. It's off by default and comes in layers, each turned on in `calcite.properties`; the others need `hide-ores=true`.

- `hide-ores=true` sends each block worth finding, an ore, a chest or other container, a spawner and the like, that's walled in on all six sides by full opaque blocks as the dimension's own stone: an ore in granite as stone, one below y 0 in the Overworld as deepslate. What isn't walled in is sent as it is. When a block beside a hidden one is broken, burnt, blown up or pushed away, the hidden one is sent as it is in the same tick, so players never see anything wrong. A hidden chest's block entity isn't sent either, and a section's palette never names a hidden kind.
- `hide-ores-decoys=veins` adds small veins of fake ore here and there deep in the rock, of the kinds that generate at that height; `full` sends every block of rock deep enough as an ore, the real ones among them, so an x-ray client sees a wall of ore. Nothing within 5 blocks of air, a fluid or a block a player can see through is ever a fake, and the fakes a dig comes near are sent as what they are before the player reaches them, so mining never shows one.
- `hide-ores-raycast=true` hides the same kinds of block on cave walls too, where no daylight reaches them. Each player is sent those within 3 sections (48 blocks) of theirs only while a line from their eyes reaches them, and past that, out to their view distance, those in the caves joined to theirs. It runs for every player every tick, on two background threads, so it's the costly layer.
- `hide-ores-extra-blocks` names more blocks to hide, by ID, separated by commas.

What a chunk hides depends only on its blocks, never on who's looking, so its packet is worked out once, on the threads that encode packets, and shared by every player it's sent to. With anti-xray off, every packet is byte for byte what it was before.

| Setting | Default | What it sets |
| --- | --- | --- |
| `hide-ores` | `false` | Sends walled-in ores, chests, spawners and the like as the stone around them |
| `hide-ores-decoys` | `false` | `false`, `veins` or `full`: fake ores deep in the rock. `true` is read as `veins` |
| `hide-ores-raycast` | `false` | Hides them on dark cave walls too, till a player can see them |
| `hide-ores-extra-blocks` | empty | More blocks to hide, by ID, separated by commas, as `vault,trial_spawner` |

A change takes effect at the next start, and the server says what's on as it starts. While anti-xray is on, `/mspt` has a line with its time.

A plugin can change just these four settings in `calcite.properties`. It must request `ore_settings` in `plugin.toml`, and you must grant it in `plugins/capabilities.toml` even with `require-trusted-plugins=false` or a trusted plugin. Replace `oretools` with its ID.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

A matching `deny` wins. Restart to apply a new grant. Check the log for the plugin ID and old and new values or a write error. Saved changes take effect on the following start. Use an existing, writable UTF-8 `calcite.properties` file up to 256 KiB. Keep each edited key on one line and define it only once.

## Seed cracking

A world's seed decides where its ores, structures and loot are. Anyone who knows the seed, or works it out from what their game client sees, can map the whole world offline and go straight to the diamonds, strongholds and ancient cities. Calcite is open source, so how it turns a seed into a world is no secret either.

With `seed-protection=true` in `calcite.properties`, Calcite places ores (the large iron and copper veins too), other features, structures, the rooms and treasure inside them, and loot rolled without a seed of its own, such as vault rewards, fishing and drops, from a secret key instead of from the seed. Terrain, biomes and caves still follow the seed, so the world looks and plays the same and players notice nothing. A known or cracked seed then tells where the hills are, but not where anything valuable is. It doesn't stop x-ray.

- The key is made the first time the server starts with the setting on and saved at once in the world folder, as `data/calcite/worldgen_secret.dat`. It's never sent to players, logged or shown. Back it up with the world, and leave it out of copies of the world you share: with it, anyone can work out the placement again.
- Only chunks generated while it's on are placed this way. Turned on in a world that's been played, what's already generated stays as it is. New chunks beside old ones may cut an ore vein or a tree at the border, as any change of seed would. `/locate` and eyes of ender find only structures placed with the key, so a village generated before, in land already explored, isn't found by them any more.
- Turned off again, new chunks follow the seed again. Turned on again, the same key carries on.
- If the key file is lost, the next start with the setting on makes a new key, and new chunks are placed apart from the old ones. If the file is there but can't be read, the server doesn't start, and says to put a copy back or remove it.
- The world stays an ordinary world: vanilla opens it, ignores the key file and generates any new chunks from the seed.
- `/seed` still shows the seed to operators.
- It costs a few microseconds a chunk, and only as chunks are generated.

## Big TNT explosions

When thousands of TNT go off together, vanilla works out every explosion in the tick it's due in, and the server stands still until it's done. `tnt-max-tick-time=20` in `calcite.properties` keeps it running: once a tick has taken 20 milliseconds, TNT that hasn't had its turn waits for the next tick.

- All of it still goes off, and an explosion still pushes TNT that waits. It takes longer until the last one has gone off, and players see waiting TNT hang in the air.
- Each TNT waits for as many ticks as the others, and TNT always gets at least 5 milliseconds of a tick.
- The rest of a tick comes after its TNT, so ticks take longer than the setting says. That's why 20 suits most servers, not 50.
- While all TNT fits in the time it has, everything goes off in the tick it would in vanilla. Past that, a TNT cannon may miss. Leave the setting off where that matters more than lag.

It's off by default, and does nothing while the server records its inputs.

## Lag machines

Some machines are built to slow a server down, and some farms do it by accident. Two settings in `calcite.properties` limit what vanilla has no limit for. Both are off by default.

| Setting | Default | What it sets |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | How many other minecarts and boats each one pushes in a tick. In vanilla, every one in a pile pushes all the others, so twice as many take four times as long. `24` suits most servers. `0` means no limit |
| `falling-block-limit` | `0` | How many blocks, such as sand, gravel and anvils, can be falling in a dimension at once. More stay where they are until others have landed. `5000` suits most servers. `0` means no limit |

- With `vehicle-crowd-limit`, minecarts and boats past the limit pass through each other for that tick. Fewer in one place act as in vanilla.
- With `falling-block-limit`, all the sand still falls, only later. Until the limit is reached, blocks fall as in vanilla. A stalactite that falls while the limit is reached may break into pieces, and each drops an item.

## Multithreading

Chunks are generated, lit, loaded and saved, and packets encoded and compressed, on threads of their own. With three processors or more, the server also spreads part of each tick over several threads in a dimension whose players are far apart, about 30 chunks or more: natural spawning, random ticks such as crops growing, rain and snow. Entities tick on one thread either way, so nothing changes while everyone is in one place.

Mobs then spawn and crops grow by vanilla's rules and at vanilla's rates, but not on exactly the spots vanilla would pick.

To turn it off, set `parallel-regions=false` in `calcite.properties` and restart the server. The default, `auto`, goes by how many processors the server may use, and `true` turns it on with one or two as well. The server logs `Parallel regions: on` or `Parallel regions: off` as it starts.

## Language

Calcite's own commands, in-game notices (restart and crash hotbar messages, rejoin and upgrade reasons, pregen updates), and Calcite-styled console UI and server logs are available in English (`en`), Simplified Chinese (`zh`), Japanese (`ja`), Spanish (`es`), Brazilian Portuguese (`pt`), Norwegian Bokmål (`nb`), Swedish (`sv`), German (`de`), and Polish (`pl`).

By default `language=auto` in `calcite.properties`:

- Each player in game sees Calcite messages in their Minecraft client's language, falling back to English if Calcite doesn't have it yet.
- Interactive terminals detect the system locale (`LC_ALL`, `LC_MESSAGES`, `LANG`); pipes, hosting panels, and `logs/latest.log` stay vanilla-compatible.
- Setting `language=zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`, or `en` (or tags like `zh-CN`, `pt-BR`, `nb-NO` and `sv-SE`) sets the server language explicitly.
- Operators and the console can switch language live with `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Any custom restart or crash message edited in `calcite.properties` is kept verbatim instead of being localized.

## Heartbeat

To count active Calcite servers without collecting metrics, a server sends one small HTTPS POST to `https://calcitemc.com/api/heartbeat` 3 minutes after startup and once per hour after that. The request body contains only a random per-install UUID stored in `cache/heartbeat-id`:

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Nothing else is sent: no OS or hardware info, no player count or names, no world name, no MOTD, and no port or address. The receiver disables HTTP access logging, strips forwarded IP headers, and stores only `(id, last_seen)` to count unique servers active within a 90-minute window. It also keeps the highest count of each day. The [homepage](https://calcitemc.com/) shows both numbers.

The heartbeat runs on a background thread with short timeouts, fails silently when offline, and never runs during `--replay` or test rig sessions. To disable it, set `heartbeat=false` in `calcite.properties`.

## Updates and upgrades

Calcite separates same-version updates from cross-version Minecraft upgrades:

- `update` downloads the newest nightly for your current Minecraft version, or the newest stable release if the server follows those, verifies its SHA-256 checksum directly against `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`, saves the current binary and the Wasmtime library beside it as `calcite.prev` and `libwasmtime.so.prev` (on Windows `wasmtime.dll.prev` and `calcite.pdb.prev`, on macOS `libwasmtime.dylib.prev`), swaps the new ones in together, and hot-restarts without kicking players (on Linux and macOS; Windows renames the running `.exe` and restarts cleanly). A build without a Wasmtime library, such as the 26.3 builds, leaves the library beside the server as it is. Use `update check` for a dry run, `update <tag>` for a specific build, such as `update 1.0.0`, and `update rollback` to put the previous binary and library back. After an update that was cut short and undone, the binary and library running are already the ones from before it, so `update rollback` says there is no update to roll back and leaves them. If the last change included plugins, `update rollback` also puts `plugins/` and `plugins-data/` back at the restart, and if it was only plugins, it leaves the binary as it is (see [Plugins across upgrades and rollbacks](../hosting.md#plugins-across-upgrades-and-rollbacks)). `update --plugins` updates the installed plugins too. It first checks the plugin directory `calcite.properties` picks (see [The plugin directory](#the-plugin-directory)) and stops the update if that check fails.
- `update channel` says whether the server follows nightlies or stable releases, and `update channel release` and `update channel nightly` switch it. They change `update-channel` in `calcite.properties`, which is `auto` by default: nightlies on a nightly, stable releases on a stable release. Switching installs nothing by itself. If the server runs a nightly with changes that the newest stable release doesn't have, `update` says so and installs nothing, unless you add `--force` ([Nightlies and stable releases](start.md#nightlies-and-stable-releases)).
- `upgrade` (or `upgrade <version>`) upgrades to a newer Minecraft version (refusing downgrades). Before it backs up or downloads anything, it checks each plugin in `plugins/` against the target: the plugin API major version in `api_version`, a pinned `mc_version` and pinned `protocol` numbers. It lists each plugin that doesn't fit and why, and, on a line of its own, each plugin it can't check because the target's plugin API version or protocol isn't known, then stops. Releases from before `releases.json` gave the protocol have none, so against one of them a plugin that pins `protocol` always stops it. `upgrade <version> --force` goes ahead anyway; `--no-plugins` doesn't skip the check. Where plugins run as WASM, it then downloads the release and checks that each still compiles with the release's Wasmtime library. If one doesn't, the upgrade stops, and `--force` doesn't skip that. By default it then snapshots the world folder into `backups/pre-upgrade-<from>-<timestamp>/` and, where there are plugins, `plugins/` and `plugins-data/` into `backups/pre-upgrade-<from>-<timestamp>-plugins/` (`--no-backup` skips both), disconnects players with the new version notice, and launches the upgraded binary. Plugin updates aren't part of an upgrade yet. Use `upgrade check` to list newer Minecraft versions.

A Legacy x86-64-v2 build (see [Download a nightly](start.md#download-a-nightly)) updates and upgrades only to Legacy builds. When the release it would install has no Legacy archive, `update` and `upgrade` stop with a message before they back up or download anything, and never install the Standard x86-64-v3 build, which needs AVX2.

Release discovery reads `https://calcitemc.com/api/releases.json` so servers on shared hosting IPs avoid GitHub's API rate limit, while all archives and checksums are downloaded directly from GitHub Releases.

Only `upgrade` moves to a newer Minecraft version. `update` can run by itself, with two settings in `calcite.properties`:

- `auto-update` is `check` by default, which says in the console when a newer build is out. `apply` installs it, and `off` does neither. It looks 15 seconds after the start and every 6 hours after that. Where the environment variable `CI` or `GITHUB_ACTIONS` is set, it's off.
- `auto-update-when` is `anytime` by default. With `empty`, `apply` waits until nobody is online.

From RCON, `update` and `upgrade` need `restart-into-from-rcon=true`; `update check`, `upgrade check` and `update channel` on its own don't.

## Plugins

Plugins can show virtual HUD elements to selected players without changing the world scoreboard.

The default `plugin-reload-registry-policy=refuse` requires `/restart` for changes to synced registries. Set `reconfigure` to allow additions and [compatible item edits](../plugins/registries.md#items-on-vanilla-clients) without disconnecting players. Existing IDs, block-state ranges and handles stay the same. A plugin can also replace, retire or restore its own items with a vanilla base. Other changes to existing entries, apart from the plugin's own recipes, and changes to network hooks still require `/restart`. Reloads are refused while recording or replaying.

With `reconfigure`, `/plugin reload` lets a plugin add, change or remove its own [recipes](../plugins/registries.md#recipes). If only recipes change, players stay in play without going through client configuration.

For a plugin that exports services, a [live reload](../plugins/reloading.md#services) also checks whether the new version can keep the handles its callers are using.

`/plugin install <id>` installs a plugin from the store: see [Installing plugins](installing-plugins.md). To add one yourself, put it in `plugins/`, beside `server.properties`:

| What | Loads as |
| --- | --- |
| `name.calcite` | A zip with `plugin.toml` and one or more builds: `plugin.wasm`, native libraries under `native/` or source under `src/`. `data/` and `assets/` are optional |
| `name.wasm` | A loose WASM module with an optional `name.toml` manifest beside it |
| `name.so`, `name.dll`, `name.dylib` | A native library, with its `plugin.toml` as `name.toml` beside it where it has one |
| A folder with `plugin.toml` and `calx.toml` | Trusted source, built when `compile-source-plugins` is on or the server runs with `--dev`, and cached in `cache/plugins/` |

Install a WASM plugin **one way only**: put `plugins/hello.calcite` with just `plugin.toml` and `plugin.wasm` at the root of the zip, or place `plugins/hello.wasm` and `plugins/hello.toml` side by side.

By default, a plugin not listed in `trusted-plugins` runs its `plugin.wasm` if present, or its matching native build otherwise. A listed plugin prefers the native build matching the server's OS and CPU (for example, `native/linux-x64.so`). With no native match, it uses `plugin.wasm` if present.

Set `require-trusted-plugins=true` for strict mode: refuse unlisted prebuilt native libraries, require explicit capability grants in `plugins/capabilities.toml` for elevated capabilities, and load bundled `data/` packs only from trusted native plugins. In this mode an unlisted bundle with a matching native build is refused, even if it contains `plugin.wasm`, unless `wasm-plugins` selects WASM.

To run a plugin's `plugin.wasm` instead, add its ID to `wasm-plugins` (comma-separated). It then runs on WASM even where it has a native build or isn't in `trusted-plugins`, and a listed plugin with no `plugin.wasm` isn't loaded. `wasm-plugins=*` does the same for every plugin with a `plugin.wasm`. A plugin without one loads as it would without the setting, and the console warns once if it runs native. `*` and IDs can be combined: a listed ID with no `plugin.wasm` is still refused.

A plugin forced to WASM keeps its capabilities: under `require-trusted-plugins=true`, a trusted one still gets every capability it asks for except `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player`, and `protect_mining`, as natively, and each of them works on WASM. Its `data/` pack isn't loaded, because only native plugins load a bundled `data/` pack. It also runs differently:

- `usize` and `isize` are 32 bits, not 64.
- `plugin-heap-mb` caps the memory of each of its instances rather than what one call holds, and that memory lasts between calls and never shrinks. Its calls share one instance, and a terrain plugin has up to 16 more for its worldgen stages.
- A call over its time budget is stopped where it is, about 1 ms past it (16 ms on Windows). A native call is stopped only when its fuel runs out, where it was built with fuel, and one that returns late counts as a fault.
- After a panic, a trap or a call stopped over its budget, the plugin's next call runs in a new instance, so whatever it kept in its own memory is gone. What the server keeps for it, such as its data and its tasks, stays. A plugin that asks for `hold_tick`, as those converted from Java do, is started again from the beginning as the tick ends and loses what it hadn't saved.

A replay runs the plugins in `plugins/` with the current `calcite.properties`, whatever the recording ran. Replaying a recording with a different `wasm-plugins` matches only where both builds behave the same.

Wasmtime is a shared library, separate from the plugin manifest. When the first WASM plugin loads, the server checks the file named by `CALCITE_WASMTIME`, then looks beside the server executable for `libwasmtime.so`, `wasmtime.dll` or `libwasmtime.dylib`. It doesn't download Wasmtime automatically.

Bundles must have unique entry names and fit within 512 MiB both on disk and unpacked. Each unpacked entry is limited to 128 MiB, except `plugin.wasm` with 256 MiB and `plugin.toml` with 1 MiB. A native plugin can log up to 128 lines and 64 KiB per call, counting line breaks within messages.

They're read in parallel as the server starts and load in the order their dependencies need, and the console says how long each took. A plugin's call that panics or runs over `plugin-tick-budget-ms` is stopped without stopping the server, and leaves a report in `crash-reports/plugin-<time>-<id>.txt`. After `plugin-fault-limit` such faults within `plugin-fault-window-seconds` it's disabled, and operators are told in chat. `plugin-fault-limit=0` never disables one, and `fault-limit` in `plugins/capabilities.toml` sets the limit for one plugin ([Faults](../plugins/capabilities-and-budgets.md#faults)). If the permissions provider is disabled, only level 4 operators keep otherwise open plugin permissions until it's loaded again or another plugin takes over. Set `plugin-permission-fallback=true` to use each permission’s default. Players may then gain permissions they were denied. The same rule applies if `permissions` in `plugins/overrides.toml` names a valid plugin ID but no plugin claims permissions. If this happens at startup, Calcite logs a warning. Restart the server after correcting the pin. Calcite checks the pin at startup and when a reloaded plugin takes, keeps or gives up that role.

Budgets count the CPU time a plugin's calls take on their thread, so time the machine spends on other work, as when it's overloaded or swapping, doesn't count against the plugin. Past four times a budget in real time, and never less than the wait allowance, a plugin is over it whatever its CPU time, which catches one that sleeps or waits on a lock or I/O. The allowance is `plugin-call-wait-ms` in `calcite.properties` (1000 ms by default, 50 to 10000), and `wait-ms` under `[plugins.<id>]` in `plugins/capabilities.toml` sets it for one plugin. Plugins that may hold the tick up and live instances keep their longer allowance. On Linux and Windows, that real time leaves out how long the machine held the thread back, as when every processor is busy or a container's CPU limit is used up. On Windows it counts if the thread also slept or waited on something at about that time, and on macOS it always counts, as they don't say how long it was. A call the server stops to keep to its own tick deadline, before the plugin's budget is used up, has its effects dropped but isn't a fault. `plugin-worldgen-budget-ms` (500 by default) is the budget for each stage of a chunk a plugin generates.

`plugin-terrain-tickets` limits the total number of pending and active [terrain requests](../plugins/api/world.md#terrain_request) across all plugins. The default is 16 and the minimum is 1. Each ticket waits up to 100 ticks for its chunk to become full. Once the chunk is full, `plugin-terrain-ready-ticks` (default 100, minimum 1) controls how long the ticket stays active: values of 100 or less cap the remaining lifetime without extending it, while values above 100 keep the full chunk loaded for that many ticks. Short lifetimes suit background generation but can unload a chunk before a plugin reads it. Raising either setting allows more chunks to stay loaded or generate concurrently and can increase memory use and world size.

By default (`require-trusted-plugins=false`), Calcite grants the known capabilities in `plugin.toml` except `ore_settings`, `pause_hold` and those listed under `deny`. Calcite logs elevated grants at startup. With `require-trusted-plugins=true`, elevated capabilities are granted in `plugins/capabilities.toml`, which can also revoke capabilities or give a plugin its own budgets (if the file exists but can't be read or parsed, no plugins load until it's fixed):

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

A plugin that exports services runs in other plugins' calls, and any plugin can call it. Each call to a service is stopped at its cap, the smaller of the service's tick budget and what its caller has left less 1 ms, and the caller is charged at most that. A service whose CPU time ends more than 2 ms past its cap is at fault, not its caller (18 ms for a WebAssembly service on Windows), and so is one that takes more than four times its cap in real time, and at least its wait allowance. That real-time limit counts the service's own services' real time too, and is never more than what its caller has left of its own wall allowance (four times its tick budget or the wait allowance, whichever is larger), which the real time of the caller's earlier services counts toward, nor less than 2 ms past its cap, and a caller with none of it left has its service calls refused. The tick waits for the service to stop, though: a WebAssembly one is stopped within about 1 ms past its cap, or 16 ms on Windows, where the system's timer runs in 15.6 ms steps, and a native one when its fuel runs out, later the slower its code runs for its fuel. A service that faults by running further past its cap, such as a native one that sleeps, holds the tick longer each time, until its faults disable it: with the defaults, after 5 in a minute.

Opening a prebuilt native library can run code before Calcite can inspect it. Native code runs in the server process without a sandbox, even if the plugin is not listed. Calcite warns when it loads an unlisted native library and logs any elevated capabilities granted automatically when `require-trusted-plugins=false`. Add an ID to `trusted-plugins` only if you trust its binary. In strict mode (`require-trusted-plugins=true`), unlisted plugins get only the 9 capabilities granted on request or explicit entries in `plugins/capabilities.toml`, while listed plugins get every requested capability except `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player`, and `protect_mining`, which require explicit grants in `plugins/capabilities.toml`.

For development, add only IDs whose source you trust to `trusted-source-plugins` (comma-separated). This permits `--safe-only` builds without granting extra host capabilities or allowing prebuilt libraries. It is not a sandbox: even a helper module can write files or stop the server. Source using `unsafe`, `extern`, C (`[c]`) or extra dependencies requires `trusted-plugins` instead.

Neither `--dev` nor `compile-source-plugins` grants trust. Calcite checks trust for folders, bundled source and cached builds, and verifies cached libraries against the build record. Keep `plugins/` and `cache/plugins/` under server control. `cache/plugins/compiled/` holds the compiled code of WebAssembly plugins, so that a start doesn't compile them again. It takes up to three times the size of their `.wasm` files, and you can delete it while the server is stopped. A plugin that crashes the server stays quarantined until `quarantine release <id>`.

[Cameras and borders](../plugins/virtual-objects.md#camera-and-border) are per player. [Sounds and particles](../plugins/worlds-and-blocks.md) can target one player or nearby players.

### Plugin resource packs

Plugins can give players resource packs in two ways. Players download both from the game's own port, so there's nothing to set up.

**The pack made from plugins' `assets/` folders** is offered to every player who joins, separately from the server's `resource-pack`. A player can decline it. Calcite merges `assets/` from enabled plugins' bundles or source folders. If two plugins supply the same path, the last loaded wins and Calcite logs the conflict. After a plugin reload or a hot restart, the players who are online get a new pack only if its contents changed. Vanilla `/reload` doesn't rebuild it. To go without the pack, set `plugin-resource-pack-assets` to `false`.

**Packs a plugin publishes** while the server runs go to the players the plugin gives the address to. For plugin authors, see [Resource packs](../plugins/resource-packs.md).

Calcite keeps a copy of each pack that the game's port serves, in `cache/plugins/packs/`, and deletes it when the pack is replaced or withdrawn, its plugin stops running or the server stops, so removing a plugin leaves none behind. These settings in `calcite.properties` are for these packs:

| Setting | Default | What it sets |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Whether players are offered the pack made from plugins' `assets/` folders |
| `plugin-resource-pack-url` | empty | The start of every pack's address, for when players can't download from the address they join by. The game's port answers requests under it, or the address in `plugin-resource-pack-bind` if that's set |
| `plugin-resource-pack-bind` | empty | An address and port of its own for the packs, such as `127.0.0.1:8660`, for a web server or reverse proxy that passes requests on to it. Set `plugin-resource-pack-url` too, to the address players reach. The proxy must leave the URL's path unchanged |
| `plugin-resource-pack-downloads-per-address` | `16` | How many packs one IP address can download at once from the game's port. `0` means no limit |

- **Velocity:** Players' clients connect to the proxy, which can't hand out packs. Until you set `plugin-resource-pack-url`, players aren't offered the pack made from `assets/` folders, and plugins get no address for theirs. Give it an address that reaches this server directly, such as `http://203.0.113.5:25566/`, or a web server that passes requests on to it.
- **Tunnels and other TCP proxies:** These need no setup if they pass connections on unchanged. If they make all players seem to come from one IP address, raise `plugin-resource-pack-downloads-per-address` or set it to `0`. If they let only Minecraft traffic through, downloads fail, and you need `plugin-resource-pack-url`.
- **Bandwidth:** Downloads share the server's connection with the game. All of them together get at most 80 MiB per second, and at most 256 run at once. This is the limit that protects the server. The one per address only keeps one client from taking every place.
- **Restarts:** With `crash-keep-players` on, a download goes on through a hot restart. Without it the download is cut, and the player has to start it again.
- **Access:** The game's port sends packs over plain HTTP, and anyone who has a pack's address can download it.

### Plugins converted from Java

A plugin made from a Java plugin for Paper has `follows = "paper"` in its `plugin.toml`, which the converter writes. While such a plugin runs, the server does these things as Paper does:

| What | In the game | As on Paper |
| --- | --- | --- |
| What the others are told when a player is kicked | The name can be clicked | The name is plain text |
| The name of who writes in the chat | The name can be clicked | The name is plain text |
| When a player first joined and last logged in | Not saved | Saved in the player's file, in `bukkit` and `Paper` |
| The hotbar slot a player holds after they die and respawn | The first | The one they held |
| The way a player has gone since their last footstep, after they die and respawn | Counted from zero | Counted on |
| What a player's client gets with the inventory after a respawn or a change of world | No attributes | The player's attributes too |
| What a player kept as they died, with `keepInventory`, for advancements about items in the inventory | Counts as new after the respawn | Doesn't count as new |
| Selectors, scores and data in a book, as it's opened or put on a lectern | They're filled in and the book is marked as done | The book stays as it is |
| What `/time` and sleep change in a world that a plugin gave a time of its own | That world's time and the one all other worlds share | That world's time alone |
| Riding a player | Nothing can | A plugin can have a player or an entity do it |
| A monster that such a plugin spawns on peaceful | It can't be spawned | It's spawned, and gone a tick later |
| Where a player ends up on getting off what they ride | Plugins hear nothing of it | Plugins hear of it as a teleport, and can refuse it or choose another place |
| What a player is told about a command that can't be read | Two messages | One message with both lines |
| Suggestions for a command when there are none | An empty answer | No answer |
| A player who's dead and hasn't respawned | Can chat and run commands | Can't |
| What comes into the world first when a mob dies | Its items | Its experience |
| What comes first when a player dies | The message, then what they drop | What they drop, then the message |
| A menu that's open as its player dies | It stays open until their body goes, a second later | It closes at once, and what's on the cursor or in a crafting grid is thrown |
| The damage of a thrown trident with a `damage` of its own saved | 8, before enchantments | What's saved, before enchantments |
| Who gets the rights when `/op` names somebody who hasn't joined yet, on a server that checks no accounts | Whoever has that name in small letters | Whoever has the name as it's typed |
| Where others hear a block being placed | At the new block | At the block that was clicked |
| The UUID of a new world that such a plugin makes | Always the same for a world of that name | A random one, kept in the world's folder |
| A copy of an open world's folder that still has that world's UUID | A plugin can open it | It isn't opened, and the console says why |
| What a plugin puts in a player's hand, or takes out of it, as a block they break is about to go | It's changed once the block has broken | It's changed first: the block drops by what's in the hand then, and that wears |
| What a plugin puts in a player's inventory as one of their items wears or is repaired | It can't put anything there then | It's there before the item wears or is repaired |
| What a thrown item, fireball, bullet or rocket does at a block after such a plugin refuses its hit | It's gone without its effect, and a rocket flies on | It has its effect, and only the block does nothing |
| The times of a furnace or a brewing stand that a plugin sets through the menu a player has open on it | Only shown, until the block sends its own a tick later | Set in the block, which goes on from there |
| What others are sent of a shulker box, a chest, a bundle or a loaded crossbow that somebody holds or wears, or that lies there or hangs in a frame | All that's in it | An empty box, a bundle with paper in it, as much as it's full, and a crossbow with a plain arrow or rocket. Who has it in their inventory sees all of it |
| What a player's client is told of armor and the off hand that change while a menu is open | Nothing until the menu closes | Each change, a tick later |
| The name a player is shown by | The one they joined with | A plugin can change it until the player leaves. What they may do, and what's saved of them, still goes by their own account |

Everything else stays as in the game, and so does all of it on a server without such a plugin. To keep these as in the game too, set `follow-paper=false` in `calcite.properties`. The default is `true`. A converted plugin that counts on one of them may then work differently than on Paper.

Some plugins need each other. Some use another plugin's classes, and some ask other plugins before they do some things themselves. One that fells whole trees asks about each block, so that a plugin that protects land can refuse. On Calcite both only work within a bundle, so converted separately, the first breaks blocks on protected land. To convert all plugins of a server, put their jars in a folder and run `calx tools/jar2calcite.calx FOLDER --each plugins`. Plugins that need each other then go into one bundle, and each of the others gets its own. The converter says which go together and why, and which plugins still aren't asked about something. The server's log names those too.

To update a plugin that's in a bundle with others, put its new jar in place of the old one and run the same command again, as all plugins of a bundle have to be converted together. A call that takes too long ends with an error in the log, and the plugins go on. By default that's after 12.5 seconds, half of `crash-hang-seconds`. On a slow machine with heavy plugins, set `crash-hang-seconds=60` in `calcite.properties`, and a call can take 30 seconds. Players whose client hears nothing for 30 seconds still lose the connection. If one of them crashes, or its call doesn't end even then, all in that bundle stop until you reload it. A bundle can hold at most 256 MiB of code. If plugins that ask each other don't all fit, those that ask about blocks stay together first, then those that ask about damage and teleports. With `--apart` added, only plugins that need each other's classes share a bundle. To put all plugins into one, run `calx tools/jar2calcite.calx FOLDER plugins/converted.calcite`. That takes more memory and longer to load.

The first start with a new or updated plugin compiles it, which takes longer and needs more memory than later starts. Six plugins took about 30 seconds on an i9-13900K with 8 threads, and at most 0.8 GiB with a bundle each. As one bundle they took about 40 seconds and 2 GiB. Later starts took less than a second and at most 0.4 GiB. The log warns before the server compiles a plugin that needs more memory than is free.

If the log says that a plugin was converted with an older converter, convert its jar again.

### Plugin web pages

Plugins with the `web` capability can have web pages, such as a map, at the address players join by: `http://play.example.com:25565`. The pages are on the game's own port, so there's no other port to open. For plugin authors, see [Web pages](../plugins/web-pages.md).

| Setting | Default | What it sets |
| --- | --- | --- |
| `plugin-web` | `true` | Whether plugins can have web pages |
| `plugin-web-url` | empty | Where browsers find the pages, for when they can't use the address players join by. The links plugins give start with it. If it has a path, whatever passes the requests on has to take the path off |
| `plugin-web-bind` | empty | An address and port of its own for the pages, such as `0.0.0.0:8100`. While this is empty, they're on the game's port. If only this machine reaches the address, set `plugin-web-url` too |
| `plugin-web-connections-per-address` | `32` | How many connections one public IP address can have to the pages at once. `0` means no limit |

- **HTTPS:** The pages come over plain HTTP, so anyone on the way can read them, sign-ins included. For HTTPS, put a web server such as Caddy or nginx in front. Have it pass requests on to the game's port or to `plugin-web-bind`, with the `Host` header unchanged, and set `plugin-web-url` to its `https://` address. All visitors then seem to come from the web server.
- **Velocity:** Browsers can't reach the pages through the proxy. Set `plugin-web-url` to an address that reaches this server directly, or a web server that passes requests on to it.
- **Safety:** A plugin with `web` picks a program on this machine that visitors can then reach. With `require-trusted-plugins=true`, only plugins in `trusted-plugins` and those you grant it to get it.
- **Load:** The pages have a thread of their own, so visitors don't slow the game down, but they share the server's bandwidth. All pages together have at most 1,000 connections and 64 MiB of memory for what waits to be sent. On Linux and macOS each connection takes two file descriptors. Calcite raises its own limit for them, but there's room for fewer connections where `ulimit -Hn` is below 2,512.
- **Restarts:** With `crash-keep-players` on, the pages stay up through a crash and a hot restart, on Linux and macOS. Without it, open pages are cut, and browsers have to connect again.
- **Windows:** Pages on the game's port can be held up by a tick that takes long. With `plugin-web-bind` they aren't.

### AI agents

With `agent-tools=true`, AI agents such as Claude Code and Codex can use the server over MCP, each with a key of its own. It's off by default.

1. Set `agent-tools=true` and restart. The log says where agents connect: `http://localhost:25585/mcp`, or on `management-server-port` if you've set one.
2. Type `agents add <name> <level>` in the console. The key is written to `agents/<name>.key`.
3. Give the agent the address, and the key as a bearer token: `Authorization: Bearer <key>`.

The level is `look`, `play` or `full`. Each has the tools of those before it.

- **`look`** shows how the server is doing and who's on, tick times, memory and what each plugin costs, the log and the settings, and the blocks, the entities and a map of an area. It changes nothing.
- **`play`** also has a player of its own, named `AI-<name>`, that joins, looks around, walks, chats, breaks and places blocks, uses items, fights, opens containers and crafts. It needs no Minecraft account and isn't checked against the whitelist, but you can kick and ban it. It takes no player's place and isn't waited for to sleep. At most 8 play at once. Each agent has one player, so for a second one, add another agent. One leaves when its agent hasn't used it for 10 minutes, and when the server restarts or goes back to a moment. Its player doesn't see through walls, but the tools of `look` do.
- **`full`** runs commands as the console does, changes settings and runs ticks. Give it only to an agent you'd trust with the console. Operators are told what its commands do. It can't use `/agents`. As over RCON, it can update Calcite and change plugins only with `restart-into-from-rcon=true`. It can also [save a moment](#moments) of the server and go back to it.
- **Plugins:** With `full`, an agent can also write plugins in Calx, build them and put them on the server. That needs [Calx](https://calxlang.com) on the server's computer. A plugin can change anything in the game, so give `full` only to an agent you'd trust with the whole server. Agents' plugins run as sandboxed WebAssembly, and their source is in `agents/plugins/`. A new one starts at the next restart. These tools leave your other plugins alone. None of this needs `restart-into-from-rcon`.

- **Who can connect:** Only programs on this computer. For others, set `management-server-host` to an address they can reach and `management-server-tls-keystore` to your certificate. Without TLS, agents can't connect there.
- **With the management server on:** Agents use its address and port. Set `management-server-port`, as 0 picks a new one at each start.
- **Log:** What each agent does is in `logs/agents/<name>.log`.
- **Secrets:** Agents never see passwords or keys. Text that players wrote is marked as theirs, so an agent can tell it from yours. They do see the rest of the log and the settings, such as players' IP addresses and the world's seed.
- **Removing one:** `agents remove <name>`. Its key stops working at once.

### Moments

`/moment save <name>` keeps the whole server as it is now: every dimension, the players, and what plugins keep. `/moment back <name>` puts the server back there, with the players still connected. They see a loading screen. It's for trying something and undoing it, and needs permission level 4 or the console.

- **After going back:** The game is frozen until `/tick unfreeze`. To let it run at once, use `/moment back <name> run`.
- **What stays as it is now:** Calcite, plugins and their `config.toml`, the settings, operators, the whitelist, bans and agents.
- **Undoing it:** The server from before is kept as the moment `before-going-back`. The next going back replaces it.
- **What can't be undone:** What a plugin did over the network, and files that a native plugin keeps on its own. `save_moment` and `list_moments` tell an agent which plugins may have done that.
- **What starts over:** What a mob was after, an open chest or a half-broken block, as after a restart.
- **Space:** Moments are in the folder `moments`, at most 10, and `before-going-back` on top. Files that didn't change are shared between them where the disk can do that. 1 GB has to be left free.
- **When it's refused:** A storage plugin keeps the server's world, inputs are being recorded, the disk is too full, or a folder it has to move has a link in it or is a disk of its own. Going back is also refused if the moment is from another world or Minecraft version, or a plugin that made its terrain is missing.
- **On Windows, and with `hot-restart=false`:** The server stops and starts again to go back, so players have to join again. With `crash-guard=false` it can't.

Moments aren't backups, as they're on the same disk as the world.

### The plugin directory

`update --plugins` fetches a signed key list and index from a plugin directory. It updates installed `.calcite` bundles known to that index to newer approved releases, even if the server binary is current. It verifies the exact approved ID, version, and SHA-256 before installing. `--force` does not bypass approval. An installed release the directory has withdrawn since is reported, and left in place. A plugin that's running is reloaded live where it can be, and otherwise its old version runs until the next restart. The server restarts by itself only when Calcite is updated too. Scheduled updates never install plugins. [`/plugin`](installing-plugins.md) installs only from the official directory.

Three settings in `calcite.properties` pick the directory:

| Setting | Default | What it sets |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | Where `keys.json`, `index.json` and `blobs/` are fetched from: `https://` and ending in `/`, or `http://` only on this machine |
| `plugin-directory-id` | `official` | The ID the directory's signatures name |
| `plugin-directory-root-keys` | empty | The root keys of a directory other than the official one: each a key ID, a space and the public key as 64 lowercase hex digits, separated by commas |

The official directory, `official`, is trusted only through the root keys built into Calcite. No setting adds one: root keys set beside it stop `update --plugins`. With another address it's a mirror, checked against those same keys.

A directory of your own needs its own ID, its address and at least one root key. `calx src/directory/keys.calx public ROOT.pem` prints a root key's public key. An ID that is `official` with other capitals, such as `Official`, is refused.

Settings that can't be used don't stop the server: it logs what's wrong as it starts, and `update --plugins` stops with that reason, without updating Calcite, until they're fixed. What was seen of each directory is kept in `plugin-directory/` beside the world, by its ID.

#### Signing a static directory

A directory of your own can be plain files on a static host, signed from a folder of `.calcite` bundles with `keys.calx sign-index`:

1. Make the keys. `calx src/directory/keys.calx dev --dir DIR` makes throwaway ones for testing in `DIR` (a root key, an online key and a key list) and prints the directory ID, `dev`, and the root key for `plugin-directory-root-keys`. For a real directory, make both keys with `keys.calx new`, keep the root key offline, and sign the key list with `keys.calx sign-keys`. Their options are at the top of `src/directory/keys.calx`.
2. Sign the index:

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Each new bundle in `BUNDLES` is checked as the official directory checks an upload, and listed. `OUT` gets `keys.json`, `index.json` and `blobs/`.
3. Upload `OUT` as it is, and set `plugin-directory-url` to its address, `plugin-directory-id` to the ID and `plugin-directory-root-keys` to the root key.

Keep `STATE` and don't serve it: each index is numbered from the last one it signed, and Calcite refuses an older index, or another with the same number. If `STATE` is lost, have the root sign a key list with `--index-floor` above the last index. An index is good for 7 days, or fewer with `--days`, and never past the online key's end in the key list, so sign again before it ends. New bundles are listed in file name order, and Calcite takes the last one listed for a plugin as its latest release. A release stays listed after its bundle leaves `BUNDLES`, until `--withdraw SHA256` withdraws it for good. `--reason TEXT` keeps why in `STATE` with each release it withdraws. `sign-index` writes nothing to `OUT` when a bundle is refused or the index there withdrew it, the key list is older than the one there, the index would be numbered at or below the one there, or `OUT` holds anything but the directory's files.

### Migrating plugin files

If you upgrade from a version where the plugin file API used `plugins/<id>/` directly, Calcite won't move existing files for you.

1. Stop the server and back up `plugins/`.
2. Move only data files the plugin accesses through the file API to `plugins/<id>/files/`. Leave manifests (`plugin.toml`), binaries, configuration (`config.toml`) and SQLite databases (`plugin.sqlite`) in place.
3. Preserve each relative path. For example, create `plugins/maps/files/tiles/` if needed and move `plugins/maps/tiles/spawn.json` to `plugins/maps/files/tiles/spawn.json`. If the destination exists, don't overwrite it. Compare both copies and resolve any differences before restarting.
