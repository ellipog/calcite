---
title: Pterodactyl and Pelican egg
description: Set up a Minecraft server with Calcite on a Pterodactyl or Pelican panel. Import the egg, create the server, pick a version and update it.
---

# Pterodactyl and Pelican egg

With Calcite's egg, a Pterodactyl or Pelican panel installs the server, starts and stops it, and shows its console. You need a panel with a node that works, and an administrator account on it. If a hosting company runs the panel, ask them to import the egg.

These steps were tried on Pterodactyl 1.15.3 and 2.0.0, and on Pelican 1.0.1.

## 1. Import the egg

| Panel | Egg | Where in the admin area |
| --- | --- | --- |
| Pterodactyl 2 | [Pterodactyl egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, then Import egg |
| Pterodactyl 1 | [Pterodactyl egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, then Import Egg. Choose a nest, such as Minecraft |
| Pelican | [Pelican egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, then Import, then URL |

For Pterodactyl, save the egg as a file and choose that file. For Pelican, paste the egg's address.

## 2. Create the server

1. In the admin area, create a server. Choose its owner, its node and a port, which the panel calls an allocation.
2. Choose the egg Calcite.
3. Under **Calcite build**, write `release` for the newest stable release, or keep `latest` for the newest nightly. [Nightlies and stable releases](start.md#nightlies-and-stable-releases) says how they differ.
4. Set the limits for memory, disk and CPU. 100% CPU is one thread, and 0 is no limit in Pterodactyl.
5. Create the server. The panel then downloads and installs Calcite.

## 3. Start it

1. Open the server and press Start.
2. The first time, the panel shows the Minecraft EULA. If you agree, press I Accept, and the server starts.
3. When the console says `Done`, join in Minecraft with the node's address and the server's port, such as `203.0.113.5:25565`.
4. To use commands in the game, write `op` and your player name in the panel's console.

The Stop button saves the world and stops the server. `restart` in the console restarts it while [players stay connected](../hosting.md#hot-restarts).

## Update it

1. Back up the server and stop it.
2. To change to another build, set **Calcite build** under Startup.
3. Under Settings, reinstall the server.
4. Start it.

A reinstall replaces the program and keeps the world, the settings and the plugins.

## Change the settings

Change `server.properties` and `calcite.properties` under Files, and restart the server. [Configuration](configuration.md) lists the settings. The port comes from the panel: the egg writes it to `server.properties` on each start.

[Docker](docker.md#pterodactyl-and-pelican) has every variable of the egg, hot restarts into a new build, and automatic updates.
