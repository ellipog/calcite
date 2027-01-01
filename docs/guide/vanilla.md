---
title: Moving from vanilla or Paper
description: Move your Minecraft world from a vanilla or Paper server and back, see what to use in place of Paper's plugins, and how Calcite is checked against vanilla.
---

# Moving from vanilla or Paper

Calcite reads and writes vanilla's world format: region files, `level.dat`, player data and the rest. So a world can move from a vanilla or Paper server to Calcite and back.

## Moving a world

### To Calcite

1. Stop the old server and copy its whole folder somewhere safe.
2. [Install Calcite](start.md) in a new folder, start it once, and stop it.
3. Delete the new world, `world` in Calcite's folder, and copy the old one there in its place. If it has another name, set `level-name` in `server.properties` to that name.
4. To keep the settings and player lists, copy `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` and `banned-ips.json` too.
5. Start Calcite.

If you installed as root on Linux, or use Docker, the copied files have to belong to the user the server runs as: `calcite` with the installer, uid 1000 in the [Docker image](docker.md#data).

From Paper:

- Plugins for Bukkit, Spigot and Paper don't run on Calcite, and it doesn't read their data or Paper's own settings. See [what to use instead](#plugins-to-use-instead-of-papers).
- What plugins kept on players, mobs and other entities, chunks, and blocks such as chests and signs stays saved with them: Paper's `BukkitValues`, `ChunkBukkitValues` and `PublicBukkitValues`. Plugins [converted from Java](configuration.md#plugins-converted-from-java) read it. What they change is kept in `plugins-data/bukkit/`, and for blocks in the world. If the world goes back to Paper, its plugins find what Paper saved last.
- A world from Paper 26.4.1 opens as it is. Paper keeps the seed, game rules, weather, time, wandering trader and scheduled functions in each dimension's folder, and Calcite takes the Overworld's for the whole world. Paper's own files stay as they are.
- A plugin [converted from Java](configuration.md#plugins-converted-from-java) finds what it saved for each world again, such as homes. It gets each world's UUID from Paper's `data/paper/metadata.dat` in the dimension's folder, so copy that file too.
- Paper before 26.1 keeps the Nether and the End outside the world's folder. Before Calcite opens the world for the first time, copy `world_nether/DIM-1` and `world_the_end/DIM1` into the world's folder, as `DIM-1` and `DIM1`. Without them Calcite makes a new Nether and End.
- If Calcite has already opened such a world, and nobody has been in its new Nether and End, stop it and copy the folders `region`, `entities` and `poi`, those that are there, from `world_nether/DIM-1` into `world/dimensions/minecraft/the_nether` and from `world_the_end/DIM1` into `world/dimensions/minecraft/the_end`. Force-loaded chunks and world borders don't come along that way.

### Back to vanilla or Paper

1. Stop Calcite with `stop`. If it crashed, start it again and then stop it, as it puts the last moments before the crash back into the world when it starts.
2. Copy its whole folder somewhere safe.
3. Copy the world's folder into the other server, in place of the world there. That server has to run the same Minecraft version as Calcite or a newer one.

Blocks that Calcite's plugins added are gone there.

A world that came from Paper 26.4.1 goes on there with the game rules, time, weather and scheduled functions Paper saved last. Changes made to those in Calcite don't come along.

### Older worlds

Calcite upgrades a world from an older version as vanilla upgrades it, with vanilla's fixes from 1.9 on; like vanilla, it reads anything older as 1.9's. A world still in the McRegion format, from before 1.2, isn't opened. Once upgraded, a world doesn't open in the older version any more.

## Plugins to use instead of Paper's

Plugins for Bukkit, Spigot and Paper don't run on Calcite. The ones here do the same job, or part of it. Install one with `/plugin install` and the name in the table, then run `/restart` ([Installing plugins](installing-plugins.md)).

| On Paper | On Calcite | What it does |
| --- | --- | --- |
| Chunky | Built in: [`/pregen`](../pregen.md) | Generates chunks before players get there, with Chunky's subcommands |
| spark | Built in: [`/profile`](profiling.md) | Shows what takes the time when the server lags |
| Paper's anti-xray, Orebfuscator | Built in: [`hide-ores`](configuration.md#anti-xray) | Hides ores and chests from players until they can see them |
| EssentialsX | [`calcentials`](https://calcitemc.com/plugins/calcentials) | Homes, warps, spawn, `/back`, teleport requests, mail, money, kits, jails, mutes and AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/plugins/luxperms) | Ranks, permissions, prefixes and suffixes, in game or in a web editor. It can import what LuckPerms exports. It needs Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/plugins/caledit) | Selects, sets, replaces, copies, pastes and undoes, with brushes and WorldEdit's `.schem` files. Commands have one slash: `/set`, not `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/plugins/refract) | Lets players with Java Edition 1.8 and newer join |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/plugins/bedrock_identity) | Lets Bedrock players join. The server needs Java 21 for it, on Windows or Linux with an x86-64 processor. It's a preview, and needs `hot-restart=false` in `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/plugins/atlas) | A map of the world with the players on it, in a browser on the server's own computer |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/plugins/sunstone) | A 3D map in the browser, at the address players join by. It needs Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/plugins/mercato) | Auctions, chest shops and trades between players |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/plugins/placeholderapi) | Placeholders such as `%player_name%` for Calcite's plugins. Expansions made for Paper don't work |
| SkinsRestorer | [`calskins`](https://calcitemc.com/plugins/calskins) | Changes players' skins |
| Plugins that put a dead player's items in a grave | [`universal_graves`](https://calcitemc.com/plugins/universal_graves) | Keeps items and XP in a grave where the player died |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/plugins/chunkclaim) | Lets players claim chunks, so others can't build there. Windows only |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/plugins/fancyholograms) | Floating text, items and blocks. Windows only |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/plugins/fancynpcs) | Characters that stand in the world and run commands when clicked. Windows only |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/plugins/invseeplusplus) | Opens another player's inventory and ender chest. Windows only |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/plugins/tabmotd) | Text above and below the player list, and the server's text in the server list. Windows only |

The store has no plugin for protected regions (as WorldGuard has), a log of block changes to roll back (CoreProtect) or more worlds (Multiverse).

[Minecraft server software](https://calcitemc.com/minecraft-server-software) compares Calcite with Paper and other servers.

## How it's checked

Calcite has full vanilla parity, to the bit, wherever a player, a farm or a data pack could tell. The exceptions are the [deliberate differences](#deliberate-differences) below, such as vanilla's bugs and exploits, which it fixes and lists.

An oracle rig runs the same inputs through vanilla's server code and through Calcite's, and compares the results bit for bit: floats as raw bits, so a near miss is a failure. Vanilla's results are recorded once and their hashes committed, and Calcite is scored against them on every change. The rig covers, among the rest:

- **Worldgen.** The Overworld, the Nether and the End pass the worldgen suites on the rig's grid of seeds, block for block. With Terralith and Terratonic, every one of 264 sampled chunks has what must be vanilla's; the blocks that differ are those the order chunks are decorated in decides, which vanilla doesn't fix either.
- **Light.** Every block gets the same light level, from 0 to 15, as in vanilla, in every workload.
- **Simulation and gameplay.** Over a thousand protocol-bot sessions run survival gameplay, redstone, fluids, mobs and AI, combat, crafting, trading, enchanting, raids, bosses, advancements, commands and data packs on both vanilla and Calcite, comparing every packet, entity trace and random draw.
- **The protocol.** Login, configuration and play match vanilla packet for packet, and Mojang's own client joins, walks, chats and travels between dimensions.
- **Saves.** A world vanilla made, loaded and saved by Calcite, reads back in vanilla.
- **Lockstep.** A session recorded on many threads, replayed on one, gives the same packets and lines.

How the rig works, and how to run it, is in [its README](../../rig/README.md).

## Data packs

A world's data packs, in its `datapacks` folder, load as vanilla loads them, with their overlays and filters, and worldgen packs such as Terralith and Terratonic generate as they do in vanilla. Vanilla's own data comes from Mojang's client jar, read from an installed game or downloaded the first time; Calcite contains no Mojang code or assets.

## Deliberate differences

Calcite has full vanilla parity. Where it differs on purpose, the difference is on the list below. Most of the list is about security, crashes, saves, logs and the system the server runs on, and nothing on it changes redstone, combat or mob AI. Anything else that differs is a bug, so please [report it](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### What changes in the game

These can change something in the game itself:

| What | By default | To get vanilla's |
| --- | --- | --- |
| Natural mob spawning, random ticks such as crops growing, rain and snow run on several threads while players are far apart. The rules are vanilla's, but the random picks differ, and each area counts the mob cap by itself during a tick, so there can be more mobs than it allows. See [spawning](../../rig/differences/split-natural-spawning.md), [random ticks](../../rig/differences/split-random-ticks.md) and [crowded areas](../../rig/differences/split-hot-regions.md) | On with 3 processors or more | `parallel-regions=false` |
| Chunks [load and are sent faster](../../rig/differences/chunk-sending.md), so one may start ticking earlier or later | On | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` and `chunk-send-batches=1` |
| `/locate` finds the nearest [structure](../../rig/differences/locate-nearest.md), [biome](../../rig/differences/locate-biome-nearest.md) or [point of interest](../../rig/differences/locate-poi-anywhere.md) at any distance, and in other dimensions. Eyes of ender and dolphins search as in vanilla | On | No setting |
| A chest's lid [isn't left the wrong way round](../../rig/differences/container-viewers.md) after a player with it open is teleported away | On | No setting |
| A fast player, as with riptide, [isn't sent back](../../rig/differences/moves-after-hitch.md) when their moves come together after a hitch, and the log says less of moves that are too quick | On | `late-move-ticks=0` checks moves as vanilla does |
| A player on 1.12.2 or older, whom a plugin lets in, [has longer to answer](../../rig/differences/resource-pack-load-seconds.md) while they load a resource pack before the server lets them go | On | `resource-pack-load-seconds=0` |
| Lots of TNT going off at once [can be spread over several ticks](../../rig/differences/tnt-max-tick-time.md) | Off | `tnt-max-tick-time=0`, the default |
| Piles of minecarts and boats [can push fewer of each other](../../rig/differences/vehicle-crowd-limit.md) | Off | `vehicle-crowd-limit=0`, the default |
| Lots of blocks falling at once [can wait for each other](../../rig/differences/falling-block-limit.md) | Off | `falling-block-limit=0`, the default |
| Players on 1.19.2 and older, let in by a plugin, [can chat without signing](../../rig/differences/unsigned-chat-for-older-versions.md) while secure chat is enforced | Off | `unsigned-chat-for-older-versions=false`, the default |

The settings are in `calcite.properties`. Restart the server after changing them. Where trees, ores or structures of neighbouring chunks overlap, the blocks [can also differ](../../rig/differences/chunk-generation-pipeline.md), much as they can between two vanilla servers with the same seed.

### The whole list

Each place Calcite means to differ from vanilla is listed, with the rig cases it covers, so a fix never hides a failure and a failure never passes as a fix. Each is a `bug` vanilla has that Calcite fixes, an `exploit` it closes, a `feature` where Calcite does more than vanilla, Calcite saying what it is (`identity`), a shortcut players can't notice but the rig can (`performance`), or vanilla depending on its JVM or system (`platform`).

<!-- differences -->

The list, with each difference's cases, is in [`rig/differences/`](../../rig/differences/README.md).
