---
title: Worlds and vanilla
description: Vanilla parity checks, intentional differences, and moving worlds.
---

# Worlds and vanilla

Calcite means to do what vanilla does, to the bit, wherever a player, a farm or a data pack could tell. The exceptions are vanilla's bugs and exploits, which it fixes and lists.

## How it's checked

An oracle rig runs the same inputs through vanilla's server code and through Calcite's, and compares the results bit for bit: floats as raw bits, so a near miss is a failure. Vanilla's results are recorded once and their hashes committed, and Calcite is scored against them on every change. The rig covers, among the rest:

- **Worldgen.** The Overworld, the Nether and the End pass the worldgen suites on the rig's grid of seeds, block for block. With Terralith and Terratonic, every one of 264 sampled chunks has what must be vanilla's; the blocks that differ are those the order chunks are decorated in decides, which vanilla doesn't fix either.
- **Light.** Every block gets the same light level, from 0 to 15, as in vanilla, in every workload.
- **The protocol.** The login and configuration suites match vanilla packet for packet, and Mojang's own client joins, walks and chats.
- **Saves.** A world vanilla made, loaded and saved by Calcite, reads back in vanilla.
- **Lockstep.** A session recorded on many threads, replayed on one, gives the same packets and lines.

How the rig works, and how to run it, is in [its README](../../rig/README.md).

## Moving a world

Calcite reads and writes vanilla's format, its region files, `level.dat`, player data and the rest, so a world can move from vanilla or Paper to Calcite and back.

### To Calcite

1. Stop the old server and copy its whole folder somewhere safe.
2. [Install Calcite](start.md) in a new folder, start it once, and stop it.
3. Delete the new world, `world` in Calcite's folder, and copy the old one there in its place. If it has another name, set `level-name` in `server.properties` to that name.
4. To keep the settings and player lists, copy `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` and `banned-ips.json` too.
5. Start Calcite.

If you installed as root on Linux, or use Docker, the copied files have to belong to the user the server runs as: `calcite` with the installer, uid 1000 in the [Docker image](docker.md#data).

From Paper:

- Paper's plugins, their data and Paper's own settings don't work in Calcite.
- A world from Paper 26.4.1 opens as it is. Paper keeps the seed, game rules, weather, time, wandering trader and scheduled functions in each dimension's folder, and Calcite takes the Overworld's for the whole world. Paper's own files stay as they are.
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

## Data packs

A world's data packs, in its `datapacks` folder, load as vanilla loads them, with their overlays and filters, and worldgen packs such as Terralith and Terratonic generate as they do in vanilla. Vanilla's own data comes from Mojang's client jar, read from an installed game or downloaded the first time; Calcite contains no Mojang code or assets.

## Deliberate differences

Each place Calcite means to differ from vanilla is listed, with the rig cases it covers, so a fix never hides a failure and a failure never passes as a fix. Each is a `bug` vanilla has that Calcite fixes, an `exploit` it closes, a `feature` where Calcite does more than vanilla, Calcite saying what it is (`identity`), a shortcut players can't notice but the rig can (`performance`), or vanilla depending on its JVM or system (`platform`).

<!-- differences -->

The list, with each difference's cases, is in [`rig/differences/`](../../rig/differences/README.md).
