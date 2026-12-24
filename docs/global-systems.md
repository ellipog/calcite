---
title: Global systems
description: Every vanilla system that reads or writes beyond one region, where it runs in Calcite, and what changes because of it.
---

# Global systems

Every vanilla system that reads or writes beyond one region, where it runs in Calcite, and whether anyone could tell (`P0.4`). It was built from the decompiled 26.3 server: every `SavedData` type (vanilla's world-wide saved state), every loop over all players or all worlds, and every server-wide counter or random stream. 26.4 has the same `SavedData` types and spawners.

One owner, `WHOLE`, holds every chunk and player and runs the levels, their entities, commands and connections, so those are exact however far apart the players are ([D2568](decisions/D2568.md)). Natural spawning, random ticks and precipitation go to each region's worker instead while a dimension's players are far enough apart to be in several ([D2575](decisions/D2575.md)). Areas that tickets keep ticking away from the players don't count towards that ([D2616](decisions/D2616.md)). The setting for it is `parallel-regions` in `calcite.properties`, by default on from three processors ([D2607](decisions/D2607.md)). With it off, `WHOLE` runs those three too. Entities tick in one pass on the dimension's stream either way; splitting their turns by region too, with what they do to another region's delivered at the barrier (CAL-1580), is only for tests. The other rows that name several regions are the design they'll follow, not what runs today.

This page decides what the global actor is. `src/server/regions.calx` has the phases and the barrier, and `src/server/lent.calx` the lent state. The first sketch of the tick, from before any of it was written, is [`sketches/tick-loop.calx`](sketches/tick-loop.calx).

## The tick, in brief

From D50, which replaces the phase order in D20:

1. **Inputs** for the tick are cut (D21).
2. **Packet phase**, all regions in parallel: messages from the last tick, then this tick's packets.
3. **Global phase**, one thread with access to every region: commands escalated from the packet phase in input order, functions, clocks, then each world's world-wide steps.
4. **World phase**, all regions in parallel: scheduled ticks, chunks, block events, entities, block entities, connections.
5. **Barrier**, one thread again: console and RCON commands (where vanilla's `tickConnection` runs them), then handoffs, region split and merge, message routing, fan-out and flush.

Vanilla handles every packet before the tick it came before, then runs functions, then ticks the worlds. It holds the configuration and play packets that change the world and runs them as the next tick starts, and runs chat and commands as tasks as they come while it waits for the tick, and so does Calcite: the packet phase is the wait between ticks and the tick's start ([D283](decisions.md), [D392](decisions.md)). Handling packets in their own phase before the global phase keeps that order, so a command a player types sees the same game time as in vanilla. A message is handled the next time its destination runs, so a region's message to the global instance during the packet phase is handled in the same tick.

The live server runs these phases on one thread (`Regions.tick_whole`, D2279). `WHOLE` owns every player and chunk, so commands stay local, and the same actor draws IDs, seeds, loot sequences and map IDs throughout the tick. Functions and clocks run in the global phase. Each level still runs its border, weather and other world-wide steps at vanilla's point in that level's tick. The barrier updates the layout from players and ticket anchors. With `parallel-regions` the phases are still driven from that thread (`tick_with_live_actors`), the world phase hands the work named above to the owners' workers, and the barrier updates the layout, and with it which region spawns over which chunks.

## Homes

| Home | Meaning |
| --- | --- |
| **Global** | Runs in the global phase. Regions read it from the tick snapshot |
| **Region** | Runs in a region. The row says which one owns it |
| **Escalated** | Starts in a region, and moves to the global phase if it can reach beyond the region (D51) |
| **Lent** | Server-wide or world-wide state that regions use all the time. With one region (in the server, or in the world for per-world state), the region owns it for the tick and behaves exactly like vanilla. With several, it's split per region or changed by messages (D52) |
| **Fan-out** | Output only, such as sounds or chat. Routed to other regions' players at the barrier and sent in the same tick |
| **Handoff** | Moves an entity or player between regions at the barrier |

**Difference** says what anyone could notice:

- **None**: identical to vanilla.
- **Multi-region**: identical in a single region. With several regions, deterministic, but it can differ in timing or in what random numbers come out (D52).
- **Listed**: different even in a single region. It goes in `rig/differences/`.

## Commands

| System | Home | Difference |
| --- | --- | --- |
| Console and RCON commands | At the barrier after the world phase, where vanilla runs them (`tickConnection`), with access to every region | None |
| Commands typed by players | Region, in the packet phase. Escalated if not region-safe, then run in the same tick's global phase in input order | Multi-region: an escalated command runs after every region's packets for the tick, not in arrival order among them |
| Command blocks (and command block minecarts), advancement reward functions | Region, in the world phase. Escalated if not region-safe, then run in the next tick's global phase | Multi-region: an escalated command runs one tick late, and its comparator output follows a tick later |
| Data pack functions: `#minecraft:tick`, `#minecraft:load`, `/schedule` (vanilla's `TimerQueue`), `/function` from the console | Global, at vanilla's points in the tick | None |
| Command storage (`/data ... storage`) | Global. Region commands that touch it escalate | Follows the command rows |
| Entity selectors | See "Region-safe commands" below | Follows the command rows |
| `/reload` | At the barrier: functions, loot tables, recipes and tags are rebuilt and the snapshot is swapped | None |
| `/gamerule`, `/difficulty`, `/time`, `/weather`, `/worldborder`, `/forceload`, `/setworldspawn`, `/bossbar`, objective and team changes | Global. Always escalated | Follows the command rows |

### Region-safe commands

A command runs in its region only if the compiler of the command (Brigadier's parse, then a check) can prove it touches nothing outside the region (D51):

- `@s`, and positions and block arguments that resolve to chunks the region owns, are region-safe.
- `@p` and `@n` are region-safe when the nearest match in the region is closer than the distance to any other region in that world, which proves nobody outside could be nearer.
- `@a`, `@e` and `@r` are region-safe only with a `distance`, `dx`/`dy`/`dz` or `limit`-plus-`sort=nearest` bound that keeps them inside the region. Without one, vanilla searches every world (`EntitySelector.isWorldLimited`), so they escalate.
- `execute in` another world, storage, scores of holders that aren't entities in the region, and anything in the "always escalated" row escalate.
- A function is region-safe if all its commands are, worked out once per `/reload`. A function with macro lines escalates, since its commands aren't known until it runs.

In a single region, every command is region-safe: there's nothing outside.

## Time, weather, sleeping

| System | Home | Difference |
| --- | --- | --- |
| Tick rate (`/tick` freeze, step, sprint; `ServerTickRateManager`) | Global. The frozen state is in the snapshot | None |
| World clocks, day time and game time (`ServerClockManager`, new in 26.x) | Global. Game time is shared by every world, as in vanilla | None |
| Time sync packets every 20 ticks | Global, fan-out | None |
| Weather cycle (`WeatherData`) | Global | None |
| Chunk random ticks and precipitation | WHOLE uses the dimension's original streams and chunk order. With `parallel-regions` and players in two or more of the dimension's regions, eligible chunks run on their owner's worker, each on its own streams, and publish staged edits in owner order; border chunks mail writes into other owners' chunks to the barrier, which makes each only over the state read; a chunk a worker can't finish is undone or stopped at its first unsupported hit and runs on the coordinator after the barrier. Such a dimension's regions over 2048 ticking chunks and entities are cut along a 16 by 16 chunk grid for this wave, each cell on a worker of its own, till they're under 1536 | Split only (D2486, D2508, D2512, D52, [D2616](decisions/D2616.md)): draws and terrain effects can differ. Worker count does not change a layout's result (D21) |
| Rain, snow and lightning per chunk | Region (`tickChunk`, `tickThunder`) | Multi-region: random numbers come from the region's stream |
| Sleeping (`SleepStatus`): counting sleepers, skipping to morning, waking everyone, clearing rain | Global, after the packet phase, so it sees players who got into or out of bed this tick as vanilla does. The global phase can wake players in any region directly | None |
| Stopwatches (`/stopwatch`, new in 26.x), which read real time | Global, using the wall clock recorded at the start of the tick (D54) | None for players. Replays repeat the recorded times |

## Spawning

| System | Home | Difference |
| --- | --- | --- |
| Phantoms, patrols, cats, village sieges, wandering traders (vanilla's `CustomSpawner`s and `WanderingTraderData`) | Lent per world (`Owners.sole`). With one region in the world (or none, then the global actor), it holds them and runs them at vanilla's point, after ticking chunks. With several, the global phase runs the countdowns once a tick from the world's own stream and picks the player or place, and the region that owns it spawns at that same point in its world phase. The phantoms' look and a siege's setup go to every region of the world, the first in region ID order to set the siege up wins, and its zombies go to the owner of its place. A trader order carries the trader spawner's own random, which comes back at the barrier with whether the trader came | Multi-region: random numbers come from the world's global stream, and a siege's first zombie comes a tick after it's set up |
| Natural spawning: the world-wide mob cap (`NaturalSpawner.SpawnState`) | The whole dimension's mobs, counted as the tick begins, as vanilla counts them. Each region spawns by that count | None |
| Natural spawning: per-player local mob caps (players within 8 chunks) | Region. Always inside one region (D53) | None |
| Natural spawning: spawn turns, random stream, IDs and seeds | WHOLE and thundering ticks run on the coordinator. Dimensions with a natural-spawning plugin provider installed also spawn serially on the coordinator. With `parallel-regions` and players in two or more of the dimension's regions, regions take their own chunks in shuffled order and use their own random stream, forked from the dimension's as the region comes to be, with IDs and seeds lent per D52. Each may spawn what the dimension's mob caps, counted over all of it, leave room for as the tick begins. New mobs are published in region-ID order at the barrier | Split only (D2450, [D2616](decisions/D2616.md)): the spawns, mob behavior, edits they cause, and chunks saved can differ. Worker count does not change a layout's result (D21) |
| Natural spawning: biome spawn potential | WHOLE uses live charges. With `parallel-regions` and players in two or more of the dimension's regions, a region counts foreign charges from the barrier snapshot in ascending region-ID order, then live local charges | Split only (D2450): another region's new charges are not visible until the barrier |
| Mob despawning (nearest player in the world, with 32 and 128 block thresholds) | Region. A player within 128 blocks is always in the same region (D53). Whether any player is in the world at all comes from the directory | None |

## World-wide structures and events

| System | Home | Difference |
| --- | --- | --- |
| Raids (`Raids`) | Region that owns the raid's center chunk. The raid moves with that chunk at the barrier. A world of one region (or none, then the global actor) has its raids whole, as vanilla's level does. With several regions in the server, a new raid's ID and seed come from the global actor at the barrier, in region ID order, so it starts one tick after the omen triggers; an ask within 96 blocks of a raid made before it joins that raid | Multi-region: a raid starts a tick late |
| Dragon fight (`EnderDragonFight`) | Region that owns chunk (0, 0) in the End. The main island is one loaded area, so it's one region (D47) | None |
| World border (`WorldBorder`) | Global. Regions read it from the snapshot for collision and damage | None |
| Maps (`MapItemSavedData`, `MapIndex`) | Lent. With one region, it holds the maps. With several, map pixels and decorations are owned by the global actor. Each region sends its map updates (pixels drawn, and whole maps set with their decorations) at the barrier, applied in region ID order, then in the order made, and reads its own at once. A new map's ID is given out at the barrier | Multi-region: map updates and new maps show up a tick later |
| Lodestone compasses, which check that their lodestone still exists | Region, reading a world-wide set of lodestone positions kept in the snapshot and updated at the barrier | Multi-region: a broken lodestone in another region is noticed a tick later |
| Structure searches: `/locate`, eyes of ender, explorer maps, dolphins | Region, reading a world-wide index of structure starts. Starts are fixed once generated, so the index only grows, and new ones join it at the barrier. A start that hasn't been generated is made by a worldgen worker while the region waits, as vanilla's main thread does | None |
| Points of interest: villages, bells, beds, portals, bees | Region, saved with the chunk. Every vanilla search is 128 blocks or less (D53) | None |

## Scoreboards, boss bars, players, chat

| System | Home | Difference |
| --- | --- | --- |
| Scoreboard objectives, teams and display slots (`ScoreboardSaveData`) | Global. Regions read them from the snapshot for collision rules, name tags and friendly fire | None |
| Scores | Lent. With one region, it holds the scoreboard and changes it at once. With several, the scores are the global actor's: criteria updates (deaths, kills, statistics, health, XP) and a dead entity's removal happen in the holder's region, which reads its own changes at once, and the barrier applies every region's in region ID order, then in the order made, and fans out what they send. Commands that touch other holders' scores (fake players like `#temp`, offline players) escalate | Multi-region: follows the command rows for commands that read other holders |
| Score display packets | Fan-out | None |
| Custom boss bars (`CustomBossEvents`) | Global. Updates fan out | None |
| Player list: joining, leaving, tab list, latency, whitelist, ops, bans | Global. A joining player is placed in the region that owns their position | None |
| Chat, `/msg`, `/say`, `/me`, `/tellraw` | Handled in the sender's region (plugin events, filtering), then global, sorted by the packet's input sequence number, then fan-out in the same tick | None |
| World-wide level events (wither spawn, dragon death, end portal opening) and thunder | Fan-out | None |
| Advancements, statistics, recipe book | With the player | None |
| Respawning in another world or far away | Escalated from the packet phase, so the global phase moves the player to the target region in the same tick | None |

## Chunk tickets and crossing between regions

| System | Home | Difference |
| --- | --- | --- |
| Player tickets (simulation and view distance) and other tickets | Simulation-distance tickets belong to the region that owns the ticking footprint; a ticket outside the region becomes a load request at the barrier and joins a region through the layout (D22, D47, D2272). View-only chunks outside every region's simulation footprint do not tick and may overlap across regions as read-only chunks served to players | None |
| Forced chunks (`/forceload`, `TicketStorage`) | Global, saved. The layout reads them | None |
| Ender pearls: they load chunks as they fly, and are saved with their owner when the owner logs out | Region that owns the pearl. A pearl that lands in another region from its owner hands the owner over at the barrier. The owner keeps handles to their pearls, and logout and login remove and restore them by message | Multi-region: the owner arrives one tick late |
| Nether portals, end portals, end gateways | Handoff to the destination world's region, which finds or creates the portal, loading chunks while it waits as vanilla does | Multi-region (always, since another world is another region): arrival is one tick later |
| `/tp`, `/teleport`, `/spreadplayers`, plugin teleports | Escalated commands, so the global phase moves entities directly. From a command block, one tick late | Follows the command rows |
| Entities walking or flying into another region's ticking chunks | Can't happen: regions merge when simulation footprints come within the merge distance (D47, D2272) | None |
| Vehicles with passengers, leashed mobs | Hand over together | None |

## Counters and randomness

| System | Home | Difference |
| --- | --- | --- |
| Entity network IDs (`ServerLevel.ENTITY_COUNTER`, one counter for the whole server) | Lent. With several regions, each region takes IDs from blocks the global actor hands out | Multi-region: IDs differ. Clients can't see it |
| Unique random seeds (`RandomSupport.generateUniqueSeed`, which mixes in `System.nanoTime()`), used for every entity's random and UUID | Lent, with a recorded starting value instead of the time, so runs repeat. The rig's vanilla adapter has to make vanilla repeat the same way (`P1.2`) | Multi-region: UUIDs and entity randoms differ |
| Loot random sequences (`RandomSequences`): mob drops, block drops and fishing all draw from one server-wide stream per loot table when the roll has no seed | Lent. With several regions, each region forks every sequence from the sequence's state and its region ID. Forks aren't saved, and the saved state is the global one. `/random` escalates | Multi-region: different drops |
| Level random (`Level.random`, one per world, seeded from the time in vanilla) | Per region. With one region it's vanilla's stream, seeded from the recorded seed. A region made by a split forks its parent's | Multi-region: different random numbers |

## Saving

| System | Home | Difference |
| --- | --- | --- |
| Autosave, `/save-all`, stopping | At the barrier: regions save their chunks in parallel, and the global actor saves level data and every saved world-wide store | None |

## What this means for the design

- **The global actor owns:** tick rate, clocks and time, weather, the world border, command storage, scoreboard objectives and teams and non-entity scores, custom boss bars, the player list, forced chunks, wandering trader data, the structure-start index, the lodestone set, map data with several regions, the spawners with several regions, and the server-wide counters and random sequences when they aren't lent.
- **Merge distance (D53, D2272).** Regions merge when two players' simulation footprints come within `MERGE_DISTANCE` (9 chunks: `sim_a + sim_b + 9`) in the same dimension, so every bounded vanilla query (up to 128 blocks for mob despawning and local mob caps) is answered inside one region. View-loaded chunks outside every simulation footprint do not tick and can be shared read-only across regions when `view-distance` exceeds `simulation-distance`.
- **Single-region runs are exact, and the rig tests them that way (D52).** Everything marked "multi-region" is the price of running regions in parallel, and it's all deterministic. The rig has a separate multi-region suite that checks determinism across thread counts, not equality with vanilla.

## Checks for the rig

- Every "None" row needs a case that would catch a mistake.
- The packet phase moved before functions and the world-wide steps on purpose. A case should show a player command reading game time sees vanilla's value.
- Vanilla's level random and unique seeds have to be fixed by the adapter before any case can compare them.
