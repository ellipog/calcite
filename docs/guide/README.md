---
title: Running Calcite
description: Guides to running a Minecraft server with Calcite. Setup, friends, moving from vanilla or Paper, Docker, Pterodactyl, lag, plugins and settings.
---

# Running Calcite

## What works today

Calcite has passed the gates of Phases 0 to 6 of its [plan](../PLAN.md). Phase 7, plugins, has two gates left: listings of server-side mod ports in the plugin directory, and plugins that store worlds themselves. A Minecraft: Java Edition client can:

- find it in the server list and join, in online mode with Mojang's accounts or in offline mode, directly or through a Velocity proxy;
- chat, with signed chat checked as vanilla checks it;
- explore worlds generated as vanilla generates them, in the Overworld, the Nether and the End, with data packs such as Terralith, while the server saves and loads them in vanilla's format;
- play survival as in vanilla: breaking, placing and using blocks and items, inventories, crafting, smelting, brewing, enchanting and trading; mobs with their AI, breeding and spawning; redstone, fluids and block ticks; combat, effects, loot and advancements; raids, the Ender Dragon and the Wither.

The rig compares each of these with vanilla's own server, packet for packet; the [differences](../../rig/differences/README.md) Calcite keeps on purpose are listed. Vanilla's commands work, `ban`, `whitelist` and `op` among them, with data packs' functions, predicates, item modifiers and recipes, `/reload` and `/datapack`. A feature Calcite doesn't have yet is logged in the console as it's reached, as "… isn't in Calcite yet". [Plugins](installing-plugins.md) are installed with `/plugin`.

On Linux and macOS, players stay connected while the server restarts into a new build, and through a crash, which loses at most about a quarter second of play: see [Restarts, crashes and hosting](../hosting.md).

## Pages

1. [Getting started](start.md)
2. [Hosting a server for friends](friends.md)
3. [Moving from vanilla or Paper](vanilla.md)
4. [Configuration](configuration.md)
5. [How much RAM does a Minecraft server need?](server-ram.md)
6. [Restarts, crashes and hosting](../hosting.md)
7. [How to restart a Minecraft server without kicking players](restart-without-kicking.md)
8. [Minecraft server in Docker](docker.md)
9. [Pterodactyl and Pelican egg](pterodactyl.md)
10. [How to fix server lag](lag.md)
11. [Profiling server lag](profiling.md)
12. [How to pregenerate chunks](../pregen.md)
13. [Behind a proxy](proxies.md)
14. [Several servers on one port](network.md)
15. [How to let older Minecraft versions join your server](older-versions.md)
16. [How to stop x-ray on a Minecraft server](stop-xray.md)
17. [The console](console.md)
18. [Installing plugins](installing-plugins.md)
19. [How to run a Create server with plugins](create-server.md)
20. [How to use Distant Horizons on a server](distant-horizons.md)
21. [Recording and replay](recording.md)
22. [Maps of worlds and generators](maps.md)
23. [How to make a Minecraft plugin without Java](plugin-without-java.md)
24. [Your first native Calx plugin](../plugins/first-plugin.md)
