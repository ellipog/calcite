---
title: Running Calcite
description: How to run a Calcite server, from building it to letting players in, pregenerating chunks, proxies, the console, recordings and profiling.
---

# Running Calcite

This guide is for whoever runs a Calcite server. It's written as Calcite is now, before its first release: you download a nightly build or build it from source, and it does what the [status](#what-works-today) below says. The website renders these pages; each is plain Markdown here too.

## What works today

Calcite has passed the gates of Phases 0 to 5 of its [plan](../PLAN.md), and Phase 6, simulation, is closing. A Minecraft: Java Edition 26.3 client can:

- find it in the server list and join, in online mode with Mojang's accounts or in offline mode, directly or through a Velocity proxy;
- chat, with signed chat checked as vanilla checks it;
- explore worlds generated as vanilla generates them, in the Overworld, the Nether and the End, with data packs such as Terralith, while the server saves and loads them in vanilla's format;
- play survival as in vanilla: breaking, placing and using blocks and items, inventories, crafting, smelting, brewing, enchanting and trading; mobs with their AI, breeding and spawning; redstone, fluids and block ticks; combat, effects, loot and advancements; raids, the Ender Dragon and the Wither.

The rig compares each of these with vanilla's own server, packet for packet; the [differences](../../rig/differences/README.md) Calcite keeps on purpose are listed. Vanilla's commands work, `ban`, `whitelist` and `op` among them, with data packs' functions, predicates, item modifiers and recipes, `/reload` and `/datapack`. A feature Calcite doesn't have yet is logged in the console as it's reached, as "… isn't in Calcite yet". Plugins come in Phase 7.

On Linux and macOS, players stay connected while the server restarts into a new build, and through a crash, which loses at most about a quarter second of play: see [Restarts, crashes and hosting](../hosting.md).

## Pages

1. [Getting started](start.md)
2. [Configuration](configuration.md)
3. [Restarts, crashes and hosting](../hosting.md)
4. [Pregenerating chunks](../pregen.md)
5. [Behind a proxy](proxies.md)
6. [The console](console.md)
7. [Recording and replay](recording.md)
8. [Worlds and vanilla](vanilla.md)
9. [Profiling](profiling.md)
