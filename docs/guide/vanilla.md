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

Worlds round-trip: Calcite reads and writes vanilla's format, its region files, `level.dat`, player data and the rest, so a world can move from vanilla to Calcite and back. Keep a backup anyway: Calcite is pre-release.

A world from Paper 26.4.1 opens as it is. Paper keeps the seed, game rules, weather, time, wandering trader and scheduled functions in each dimension's folder, and Calcite takes the Overworld's for the whole world. Paper's own files stay as they are.

Calcite upgrades a world from an older version as vanilla upgrades it, with vanilla's fixes from 1.9 on; like vanilla, it reads anything older as 1.9's. A world still in the McRegion format, from before 1.2, isn't opened.

## Data packs

A world's data packs, in its `datapacks` folder, load as vanilla loads them, with their overlays and filters, and worldgen packs such as Terralith and Terratonic generate as they do in vanilla. Vanilla's own data comes from Mojang's client jar, read from an installed game or downloaded the first time; Calcite contains no Mojang code or assets.

## Deliberate differences

Each place Calcite means to differ from vanilla is listed, with the rig cases it covers, so a fix never hides a failure and a failure never passes as a fix. Each is a `bug` vanilla has that Calcite fixes, an `exploit` it closes, a `feature` where Calcite does more than vanilla, Calcite saying what it is (`identity`), a shortcut players can't notice but the rig can (`performance`), or vanilla depending on its JVM or system (`platform`).

<!-- differences -->

The list, with each difference's cases, is in [`rig/differences/`](../../rig/differences/README.md).
