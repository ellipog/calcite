---
title: How to let older Minecraft versions join your server
description: Let players on Minecraft 1.8 and newer join one server, with Refract on Calcite, or ViaVersion, ViaBackwards and ViaRewind on Paper, Velocity and Fabric.
---

# How to let older Minecraft versions join your server

A Minecraft server only takes players on its own version. A plugin that translates between versions lets the others in, and players install nothing:

| Server | What to install | Who can join |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 to 26.4.1 |
| [Paper and Velocity](#paper-and-velocity) | ViaVersion and ViaBackwards, and ViaRewind for the oldest | 1.7 and newer |
| [Fabric](#fabric) | ViaFabric, ViaBackwards and ViaRewind | 1.7 and newer |

## Calcite

[Refract](https://calcitemc.com/plugins/refract) runs on Linux and on Windows x64. It has no macOS version.

1. Type this in the console:

   ```text
   plugin install refract
   ```

2. Type `restart`. The log says `Loaded plugin refract`.

Players join on the address they always use. There's no proxy or extra port.

### Chat for 1.19.2 and older

With `online-mode=true`, players on 1.19.2 and older can join and play, but not chat, because their game can't sign messages the way 26.4 asks for. To let them, set this in `calcite.properties` and restart:

```properties
unsigned-chat-for-older-versions=true
```

Everyone else still signs their messages. Those of the older players are unsigned, so they can't be reported to Mojang or hidden in the game's Social Interactions screen. Anyone can join with an older version, so with this on, signing is a player's choice. [Unsigned chat](configuration.md#unsigned-chat) says more.

### What players on older versions see

What a game doesn't know is shown as the closest thing it has. Refract offers players a small resource pack, once, that makes newer blocks, items and sounds look and sound as they should. Anyone who says no can still play.

| Version | With the pack |
| --- | --- |
| 1.17 to 26.3 | Nearly everything looks as it should |
| 1.9 to 1.16.5 | Most blocks and items look as they should. Players see 256 of the world's 384 blocks of height |
| 1.8 | Most newer blocks, items and mobs look like an older one, and there's no off hand. Players turn the pack on themselves |

Refract's page has [every version](https://github.com/TrygveDev/refract#compatibility), with how much of 26.4.1 each one shows.

### Good to know

- Many older players cost tick time. Refract's own test on a small machine took 10 to 11 ms of each tick with 20 players on mixed versions, and 53 ms with 50. A tick has 50 ms.
- Crossbows load too fast on 1.8 to 1.13.2, which matters for PvP.
- On Linux, players on older versions stay on through a `restart`. On Windows everyone has to join again.

## Paper and Velocity

| Plugin | Lets in |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versions newer than your server |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versions older than your server. Needs ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 and 1.8. Needs both of the others |

1. Download the ones you need. On 27 December 2026, those for 26.4.1 were beta builds. The project recommends the newest beta, and the same kind of build for all three.
2. Put them in `plugins` and restart the server.

With ViaBackwards, players on versions before 1.17 can't see or use blocks below y 0 or above y 255.

## Fabric

Put [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards) and, for 1.7 and 1.8, [ViaRewind](https://modrinth.com/mod/viarewind) in the server's `mods` folder, with [Fabric API](https://modrinth.com/mod/fabric-api). On 27 December 2026, ViaFabric for 26.4.1 was an alpha build.

This only helps if your other mods don't add blocks or items. If they do, players need those mods too, and the Minecraft version they were made for.
