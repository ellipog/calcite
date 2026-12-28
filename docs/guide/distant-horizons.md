---
title: How to use Distant Horizons on a server
description: Send distant terrain to players with Distant Horizons or Voxy, with Ridgeline on Calcite, a plugin on Paper, or the mod itself on Fabric and NeoForge.
---

# How to use Distant Horizons on a server

Distant Horizons works on any server, but by itself it only shows places the player has already been. With help from the server it also shows terrain they haven't visited:

| Server | What to install on it | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric and NeoForge](#fabric-and-neoforge) | Distant Horizons itself | Every version it's made for, 26.4.1 included |
| [Paper](#paper) | Distant Horizons Support | Up to 26.2 on 27 December 2026 |

Players without the mod can join all three.

## Calcite

[Ridgeline](https://calcitemc.com/plugins/ridgeline) sends terrain to Distant Horizons 3.4.1 and 3.5.0, and to [Voxy](#voxy).

1. Type this in the console:

   ```text
   plugin install ridgeline
   ```

2. Type `restart`. The log says `Loaded plugin ridgeline`.
3. If you [hide ores from x-ray](stop-xray.md), set `anti_xray = 1` in `plugins/ridgeline/config.toml` before players connect, and `restart` again. Ridgeline sends terrain as it is, so `hide-ores` doesn't cover it.

### What players do

1. Install [Distant Horizons](https://modrinth.com/mod/distanthorizons) for Minecraft 26.4.1, on Fabric or NeoForge.
2. Turn on distant generation in its settings.
3. Join. The terrain fills in from the middle.

### Settings

They're in `plugins/ridgeline/config.toml`. Restart after you change them.

| Name | Default | What it does |
| --- | --- | --- |
| `radius` | 64 | How far to send, in chunks, up to 512. 64 chunks is 1,024 blocks |
| `generation` | 1 | Makes terrain nobody has visited. With `0`, only terrain that's already loaded or cached is sent |
| `generation_radius` | 0 | Makes new terrain only within this many chunks of the center. `0` is everywhere |
| `anti_xray` | 0 | With `1`, sends only the top of the ground, without caves and buried ores |
| `requests_per_second` | 2 | Sections of 4 by 4 chunks for each player and second |
| `slices_per_tick` | 24 | How much terrain Ridgeline reads in a tick |

**The world grows on disk** as terrain is made for players who see far. To limit it, [pregenerate](../pregen.md) an area, then set `generation_radius` to its radius in chunks. A chunk is 16 blocks.

### Load it faster

Distant Horizons takes 500 KB a second from a server by default. Players can raise `playerBandwidthLimit` in its settings. On the server, raise `requests_per_second` and `slices_per_tick` along with it. If `mspt` shows slow ticks, lower them again.

### Voxy

Players need [Voxy](https://modrinth.com/mod/voxy) and [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 or newer. On 27 December 2026, Voxy's releases stopped at Minecraft 26.3, so on 26.4.1 it takes a development build.

## Fabric and NeoForge

1. Put [Distant Horizons](https://modrinth.com/mod/distanthorizons) in the server's `mods` folder, the same version that players have.
2. Leave distant generation on in the server's Distant Horizons settings. Without it, the server sends nothing.
3. Players install it too and turn on distant generation.

## Paper

1. Put [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) in the `plugins` folder and restart.
2. If your worlds aren't named `world`, `world_nether` and `world_the_end`, add their names in the plugin's settings.
3. Type `dhs pregen` to make the distant terrain ahead of time.

Set `generate_new_chunks: false` if the world shouldn't grow.
