---
title: How to run a Create server with plugins
description: Run the Create mod and plugins on one Minecraft server, with Create Onward on Calcite for 26.4.1, or with Arclight or NeoForge for 1.21.1.
---

# How to run a Create server with plugins

Create is a mod for NeoForge, and plugins for Paper, Spigot and Bukkit don't load on NeoForge. There are three ways to get both:

| Way | Minecraft | Plugins | What players install |
| --- | --- | --- | --- |
| [Calcite with Create Onward](#calcite-with-create-onward) | 26.4.1 | Calcite's own | Fabric and Create Onward |
| [Arclight with Create](#arclight-with-create) | 1.21.1 | Bukkit and Spigot | NeoForge and Create |
| [NeoForge with Create, and mods in place of plugins](#mods-in-place-of-plugins) | 1.21.1 | None | NeoForge and Create |

If you already have a world with Create, or want its add-ons, stay on NeoForge. Add-ons are mods, so they don't load on Calcite.

## Calcite with Create Onward

[Create Onward](https://calcitemc.com/plugins/create) is an unofficial port of Create 6.0.9. On Calcite it's a plugin, and it runs beside the others. It has Create's rotating machines, belts, fluids, contraptions, trains, packages, schematics and redstone. The Create team doesn't make or support it, so report problems [to Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Set up the server

1. [Install Calcite](start.md) on Linux, Windows or a Mac with Apple silicon, and start it.
2. Type this in its console:

   ```text
   plugin install create
   ```

3. Install the other plugins you want. `plugin browse` lists what's in the [plugin store](https://calcitemc.com/plugins):

   ```text
   plugin install calcentials
   ```

4. Type `restart`, then `plugin list` to see that they're running.

### What players install

1. [Fabric Loader](https://fabricmc.net/use/) for Minecraft 26.4.1.
2. The mod: download `create-onward-26.4.1-6.0.9-3.jar` from [its latest release](https://github.com/ellipog/create-onward/releases/latest) and put it in the `mods` folder. It doesn't need Fabric API.
3. Start the game. The first start downloads Create's textures, models and sounds from GitHub, about 35 MB, as they can't be shared in the mod's file.

Players without the mod can't join. They're told which mod they need.

### Plugins to go with it

These three loaded together with Create Onward 1.0.1 on Calcite 1.0.0:

| Plugin | What it adds | Install it with |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/plugins/calcentials) | Homes, warps, spawn, teleport requests, kits and an economy | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/plugins/caledit) | WorldEdit's essentials: a wand, set, replace, copy, paste, undo and schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/plugins/universal_graves) | A grave that keeps your items and XP when you die | `plugin install universal_graves` |

Plugins made for Paper, Spigot or Bukkit don't load on Calcite.

### Good to know

- The settings are in `plugins/create/config.toml`. They're the ones the mod has in `config/create/server.json`.
- Don't open a world made with Create for NeoForge. What's in its machines can get lost.
- In a world you already have, zinc ore is only in chunks made after you installed Create Onward.
- Machines and contraptions leave places alone that another plugin protects, such as a land claim.
- `restart` keeps players connected on Linux and macOS, and in their seat if they're on a train. See [How to restart a Minecraft server without kicking players](restart-without-kicking.md).
- Back up the world before you remove the plugin. Create's blocks and items are gone without it.

## Arclight with Create

[Arclight](https://github.com/IzzelAliz/Arclight) is a separate project that adds Bukkit's plugin support to NeoForge, Forge and Fabric servers. Its newest stable release for Minecraft 1.21.1 is 1.0.1, and [Create](https://modrinth.com/mod/create) has a version for 1.21.1 on NeoForge.

1. Download the NeoForge file for 1.21.1 from [Arclight's releases](https://github.com/IzzelAliz/Arclight/releases) and start it once.
2. Put Create in `mods` and the plugins in `plugins`, then restart the server.

We haven't tried Create on it. Try your plugins on a copy of your world first, since plugins aren't made with Create's blocks in mind.

## Mods in place of plugins

Many plugins have a mod that does the same job. These have a version for NeoForge 1.21.1, and players don't need to install them:

| For | Mod |
| --- | --- |
| Permissions | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Editing the world | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Land claims | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

For Minecraft 26.4.1 on Fabric, Create Onward also has a file for the server, `create-onward-26.4.1-6.0.9-3-server.jar`, in [its latest release](https://github.com/ellipog/create-onward/releases/latest).
