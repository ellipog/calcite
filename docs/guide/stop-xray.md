---
title: How to stop x-ray on a Minecraft server
description: Hide ores from x-ray clients and resource packs on Calcite, Paper, Fabric and NeoForge, and keep players from finding diamonds with the world's seed.
---

# How to stop x-ray on a Minecraft server

A server sends each player every block around them, buried ores included. An x-ray client or resource pack leaves out the stone, so only the ores show. To stop it, the server has to stop sending the ores nobody can see:

| Server | What hides the ores | Set up |
| --- | --- | --- |
| [Calcite](#calcite) | Built in, off by default | One setting |
| [Paper](#paper) | Built in, off by default | A mode, and a list of blocks for each dimension |
| [Fabric and NeoForge](#fabric-and-neoforge) | The AntiXray mod | The same modes as Paper |
| Vanilla | Nothing | |

Players install nothing for any of these, and those who play fair notice nothing.

## Calcite

1. Open `calcite.properties`, next to the server, and set:

   ```properties
   hide-ores=true
   ```

2. Type `restart` in the console. The log then says `Anti-xray: on; extra blocks: none`.

Ores, chests and spawners with solid blocks on all six sides are now sent as the stone around them. When someone breaks a block next to one, it's sent as it is in the same tick.

### Hide more

These all need `hide-ores=true`:

| Setting | What it adds | What it costs |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Small veins of fake ore deep in the rock, so x-ray can't tell which are real | A little bandwidth |
| `hide-ores-decoys=full` | Sends all rock deep enough as ore, so x-ray shows a wall of it | About twice the bandwidth underground |
| `hide-ores-raycast=true` | Hides ores and chests on dark cave walls too, until the player can see them | The most processor time of these, on threads of its own |
| `hide-ores-extra-blocks=vault,trial_spawner` | Hides more blocks, by ID | Nearly nothing |

With `hide-ores-raycast`, an ore in a dark cave can show up a moment late. With either kind of fake ore, a `restart` sends players their chunks again.

Type `mspt` to see how much of each tick it takes. [Anti-xray](configuration.md#anti-xray) has every detail.

### What still shows

- Without `hide-ores-raycast`, ores on cave walls.
- [Distant Horizons](distant-horizons.md) and Voxy get their terrain another way. If you use Ridgeline, set `anti_xray = 1` in `plugins/ridgeline/config.toml` before players connect, and `restart`.

## Keep the seed from giving ores away

Anyone who knows the world's seed can look up where its diamonds and strongholds are, without x-ray. Some client mods work the seed out from what they see.

On Calcite, set this in `calcite.properties` before you make the world:

```properties
seed-protection=true
```

Ores, structures and loot are then placed by a secret key instead of the seed. Terrain and biomes stay as they were. In a world you already have, only new chunks are placed this way. Back up `data/calcite/worldgen_secret.dat` with the world, and leave it out when you share the world. See [Seed cracking](configuration.md#seed-cracking).

On Paper, set `feature-seeds` in the world configuration and the structure seeds in `spigot.yml`. Paper says it isn't a complete solution.

## Paper

1. Open `config/paper-world-defaults.yml` and set these under `anticheat`, `anti-xray`:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Copy the block lists for the Overworld, the Nether and the End from [Paper's guide](https://docs.papermc.io/paper/anti-xray/).
3. Restart the server. `/reload` doesn't apply it.

| Mode | What x-ray sees |
| --- | --- |
| `1` | Stone in place of ores that are covered on every side. The lightest for players' computers |
| `2` | Random ores everywhere |
| `3` | Random ores, one kind for each layer of a chunk. Takes less bandwidth than `2` |

Ores above `max-block-height` aren't hidden, and ores next to air show in every mode unless you add `air` to `hidden-blocks` in mode 2 or 3. Paper warns that adding `air` can lower players' FPS.

## Fabric and NeoForge

[AntiXray](https://modrinth.com/mod/anti-xray) is a port of Paper's anti-xray, with the same three modes. It has versions for Minecraft 26.4.1. Put it in the server's `mods` folder. Its page explains the settings, and recommends mode 3.

## Find players who still do it

Count the deepslate diamond ore each player mines. This works on every Java Edition server:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

The number is next to each name in the player list, and it starts at 0 when you add it. Someone who finds far more than everyone else in the same time is worth watching. Go into spectator mode and see if their tunnels lead straight to ores.
