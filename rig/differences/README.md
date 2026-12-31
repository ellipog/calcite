---
title: Deliberate differences
description: Every place Calcite means to differ from vanilla, the rig cases it affects, and why.
---

# Deliberate differences

Calcite matches vanilla bit for bit, except where it means not to: a vanilla bug or exploit it fixes, or one of the other kinds below (`P1.8`). Each such difference gets one file here. The scoreboard reports cases a difference covers separately, as **Difference**, instead of counting them as failures. So a fix never looks like a regression, and a failure nobody explained never hides as a fix.

## What changes in the game

Most of the list is about security, crashes, saves, logs and the system the server runs on. These are the ones that can change something in the game itself:

| What | By default | To get vanilla's |
| --- | --- | --- |
| Natural mob spawning, random ticks such as crops growing, rain and snow run on several threads while players are far apart. The rules are vanilla's, but the random picks differ, and each area counts the mob cap by itself during a tick, so there can be more mobs than it allows. See [spawning](split-natural-spawning.md), [random ticks](split-random-ticks.md) and [crowded areas](split-hot-regions.md) | On with 3 processors or more | `parallel-regions=false` |
| Chunks [load and are sent faster](chunk-sending.md), so one may start ticking earlier or later | On | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` and `chunk-send-batches=1` |
| `/locate` finds the nearest [structure](locate-nearest.md), [biome](locate-biome-nearest.md) or [point of interest](locate-poi-anywhere.md) at any distance, and in other dimensions. Eyes of ender and dolphins search as in vanilla | On | No setting |
| A chest's lid [isn't left the wrong way round](container-viewers.md) after a player with it open is teleported away | On | No setting |
| A fast player, as with riptide, [isn't sent back](moves-after-hitch.md) when their moves come together after a hitch, and the log says less of moves that are too quick | On | `late-move-ticks=0` checks moves as vanilla does |
| Lots of TNT going off at once [can be spread over several ticks](tnt-max-tick-time.md) | Off | `tnt-max-tick-time=0`, the default |
| Piles of minecarts and boats [can push fewer of each other](vehicle-crowd-limit.md) | Off | `vehicle-crowd-limit=0`, the default |
| Lots of blocks falling at once [can wait for each other](falling-block-limit.md) | Off | `falling-block-limit=0`, the default |

Where trees, ores or structures of neighbouring chunks overlap, the blocks [can also differ](chunk-generation-pipeline.md), much as they can between two vanilla servers with the same seed.

The settings are in `calcite.properties`. Restart the server after changing them.

No entry changes redstone, combat or mob AI. The `exploit` entries are about attacks on the server, such as too many connections or files made to fill its memory, not about farms or glitches in the game.

Anything else that differs from vanilla is a bug. Please [report it](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

## All differences

| File | Kind | What changes |
| --- | --- | --- |
| [`ban-ended.md`](ban-ended.md) | bug | A ban that has ended lets the player in, where vanilla's login throws once |
| [`brand.md`](brand.md) | identity | The server's brand, which a client shows, is `calcite` |
| [`chunk-decompression-cap.md`](chunk-decompression-cap.md) | exploit | Region chunk decompression is capped at 128 MiB to stop zip-bomb `.mca` files from exhausting memory |
| [`chunk-generation-pipeline.md`](chunk-generation-pipeline.md) | performance | Cell-based chunk generation saves fewer intermediate and unused spawn-search chunks on disk |
| [`chunk-sending.md`](chunk-sending.md) | feature | Chunks load and are sent to players faster than vanilla's limits let them be |
| [`container-viewers.md`](container-viewers.md) | bug | A chest whose viewer is teleported away counts them out once, so its lid isn't left the wrong way round |
| [`crash-guard-recovery.md`](crash-guard-recovery.md) | feature | Crashes recover players via `crash-guard` and rescue journal, quarantine broken chunks/entities, and reset wedged light engines |
| [`deterministic-level-order-and-flat-layers.md`](deterministic-level-order-and-flat-layers.md) | platform | Dimension creation order and flat-layer adjustment timing are deterministic rather than JVM hash or worker-race order |
| [`flat-unchanged-chunks.md`](flat-unchanged-chunks.md) | performance | Unchanged flat-world chunks are not written to region files |
| [`game-listener-connection-cap.md`](game-listener-connection-cap.md) | exploit | Open game listener connections are capped at `max-players + 256` instead of growing without bound |
| [`heartbeat.md`](heartbeat.md) | feature | The server tells calcitemc.com once an hour that it's running, with a random ID and nothing else |
| [`item-component-depth.md`](item-component-depth.md) | exploit | An item a client sends with components or hidden effects nested past 64 deep ends its connection |
| [`jvm-server-properties.md`](jvm-server-properties.md) | platform | JVM-only `use-native-transport` and `enable-jmx-monitoring` flags are parsed and ignored |
| [`lists-kept.md`](lists-kept.md) | bug | A player list that can't be read is left as it is, where vanilla writes what it read over it |
| [`locate-biome-nearest.md`](locate-biome-nearest.md) | feature | `locate biome` finds the nearest anywhere, at the biome's edge, and in the dimension that has it |
| [`locate-nearest.md`](locate-nearest.md) | feature | `locate structure` finds the nearest anywhere, and in the dimension that has it |
| [`locate-poi-anywhere.md`](locate-poi-anywhere.md) | feature | `locate poi` finds the nearest point of interest the level has, past 256 blocks too |
| [`log-line-endings.md`](log-line-endings.md) | platform | logs/latest.log ends its lines with `\n` on Windows too |
| [`log-second-roll.md`](log-second-roll.md) | bug | logs/latest.log rolls once at start, so an archive isn't lost |
| [`log-standing-on-air.md`](log-standing-on-air.md) | bug | Support-block resends still send the packets, without logging vanilla's noisy `standing on air` line (MC-311474) |
| [`lone-surrogate.md`](lone-surrogate.md) | platform | Half a surrogate pair escaped in lenient JSON text reads as U+FFFD, where vanilla keeps the half |
| [`management-client-cap.md`](management-client-cap.md) | exploit | Open management client connections are capped at 32 instead of growing without bound |
| [`management-server-tls.md`](management-server-tls.md) | platform | Management server TLS is TLS 1.3-only (P-256, RSA 2048-4096, Ed25519) and rejects certificate-only keystores at startup |
| [`management-waiting-request-cap.md`](management-waiting-request-cap.md) | exploit | A management client that sends more than 128 KiB while its request waits is closed |
| [`max-tick-time-behind.md`](max-tick-time-behind.md) | bug | The watchdog stops a server for one tick that takes too long, not for being behind |
| [`moves-after-hitch.md`](moves-after-hitch.md) | bug | A fast player's moves that come together after a hitch each count, and `moved too quickly!` is logged at most once in 30 seconds |
| [`no-flight-recorder.md`](no-flight-recorder.md) | platform | `jfr` and `--jfrProfile` fail as on a JVM without the Flight Recorder |
| [`own-commands.md`](own-commands.md) | identity | Game masters and owners get Calcite's own commands in their commands packet, after vanilla's |
| [`own-version.md`](own-version.md) | identity | `/version` ends with a line for Calcite's build, after vanilla's lines |
| [`pack-overlay-parent-dir.md`](pack-overlay-parent-dir.md) | exploit | Pack overlays reject `".."` as a directory name so folder packs cannot read outside their directory |
| [`packets-too-large.md`](packets-too-large.md) | bug | A chunk, item or entity with too much data for a packet doesn't disconnect players |
| [`paper-world-settings.md`](paper-world-settings.md) | feature | A world from Paper keeps its seed, game rules, weather, time and scheduled functions, which Paper has in the Overworld's folder |
| [`pending-connections-per-address.md`](pending-connections-per-address.md) | exploit | One address may have 32 connections open whose players haven't joined, and more are closed at once |
| [`properties-on-windows.md`](properties-on-windows.md) | platform | server.properties ends its lines with `\n` on Windows, and its date names the zone by its offset there |
| [`properties-range-percentage.md`](properties-range-percentage.md) | bug | A server.properties `entity-broadcast-range-percentage` that isn't a number is the default, instead of stopping the server |
| [`properties-whitelist-default.md`](properties-whitelist-default.md) | feature | `white-list` in server.properties defaults to `false`, so fresh servers let players join without editing `whitelist.json` first |
| [`query-challenge-expiry-and-cap.md`](query-challenge-expiry-and-cap.md) | exploit | GS4 query challenges expire after 30 s and are capped at 1024 active addresses, where vanilla's clock mismatch keeps them forever |
| [`query-local-host.md`](query-local-host.md) | platform | Query `hostip` reads an IPv4-mapped name service answer as IPv4, doesn't look up a machine name outside ASCII, and on macOS skips interfaces that are up without a link, when `server-ip` is empty or `0.0.0.0` |
| [`query-plugins.md`](query-plugins.md) | feature | With `enable-query` on, the full query lists the plugins enabled, where vanilla's list is always empty |
| [`rcon-client-cap.md`](rcon-client-cap.md) | exploit | Open RCON client connections are capped at 32 instead of growing without bound |
| [`refused-save-temp-file.md`](refused-save-temp-file.md) | feature | A player's save that's refused leaves no temporary file, as it's tried again |
| [`save-pending-light.md`](save-pending-light.md) | bug | Chunk saves include pending light changes from earlier block edits |
| [`snbt-depth.md`](snbt-depth.md) | bug | Deeply nested SNBT is rejected at depth 512, instead of overflowing the stack |
| [`split-hot-regions.md`](split-hot-regions.md) | feature | With `parallel-regions`, a crowded region's random ticks and precipitation run by cell while its dimension has players in others too |
| [`split-natural-spawning.md`](split-natural-spawning.md) | feature | With `parallel-regions` and players in two or more regions, each region spawns mobs over its own chunks, with its own random streams |
| [`split-random-ticks.md`](split-random-ticks.md) | feature | With `parallel-regions` and players in two or more regions, random ticks and precipitation run on each region's worker, on streams of each chunk's own |
| [`text-filter-pending-cap.md`](text-filter-pending-cap.md) | exploit | Per-player pending text-filter requests are capped at 256 and overflow messages are marked fully filtered |
| [`text-filtering-player-safety.md`](text-filtering-player-safety.md) | platform | Microsoft Player Safety text filter (`text-filtering-version=1`) is not ported, and HTTPS handshake shares the connect timeout |
| [`tnt-max-tick-time.md`](tnt-max-tick-time.md) | feature | With `tnt-max-tick-time`, TNT waits for the next tick once a tick has taken that long. Off by default |
| [`vehicle-crowd-limit.md`](vehicle-crowd-limit.md) | feature | With `vehicle-crowd-limit`, a minecart or boat pushes only so many others. Off by default |
| [`falling-block-limit.md`](falling-block-limit.md) | feature | With `falling-block-limit`, blocks wait to fall while that many do. Off by default |
| [`usercache-renamed-expiry.md`](usercache-renamed-expiry.md) | bug | Expiring a renamed player's old `usercache.json` entry keeps the same UUID's newer profile |
| [`waiting-connection-unread-limit.md`](waiting-connection-unread-limit.md) | exploit | A client that sends more than 2 MiB while the server has its connection wait, or 8 MiB in play, is disconnected |

## A difference file

One Markdown file per difference, named for it, such as `snbt-depth.md`:

```markdown
---
title: SNBT nesting has a fixed depth limit
kind: bug
cases:
  - nbt:snbt-compound-depth-51?
  - nbt:snbt-list-depth-51?
---

What vanilla does, what Calcite does instead, and why.
```

| Field | Meaning |
| --- | --- |
| `title` | One line saying what Calcite does differently |
| `kind` | `bug` (a vanilla bug Calcite fixes), `exploit` (one it closes), `feature` (where Calcite does more than vanilla, as a search that finds what vanilla's gives up on), `identity` (where Calcite says what it is), `performance` (an unobservable shortcut that the rig can still see), or `platform` (where vanilla depends on its JVM or OS) |
| `cases` | The cases it covers, as `probe:case-id` globs, or `session:SCENARIO/STEP/KIND` for the protocol suites. At least one |

The body says what vanilla does, what Calcite does, and why the difference is worth it. Link the decision if there is one.

## Rules

- **Only listed cases are excused.** A case fails unless a difference here covers it, and a difference covers only the cases it names.
- **A difference that passes is flagged.** If a covered case matches vanilla after all, the scoreboard notes it, since the entry may be out of date.
- **Quarantine is different.** A quarantined case is one where vanilla itself isn't repeatable, found by the self-check and listed in `expected/<version>/quarantine.json`. It isn't scored at all. A difference is a choice Calcite makes. A case can be both.
- **Players should rarely notice.** Fixing a bug that players or farms rely on breaks vanilla parity in a way that matters. Those stay unfixed, or become a config option that's off by default.
