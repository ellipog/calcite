---
title: How much RAM does a Minecraft server need?
description: How much memory a Minecraft server uses on Calcite and vanilla, measured with 1 to 20 players, how much Paper recommends, and what uses the most.
---

# How much RAM does a Minecraft server need?

It depends most on how much of the world is loaded: how far players see, and how far apart they are.

## Calcite

Calcite isn't a Java program, so there's no amount to set. It takes what it needs and gives it back when players leave.

Calcite 1.0.0 on Linux with 4 processor threads, on a new world with view distance 10:

| Players online | What it used | Ran with a limit of |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 in one place | 320 MiB | 512 MiB |
| 5, far apart | 800 to 900 MiB | 1 GiB |
| 10, far apart | 1.2 to 1.3 GiB | 2 GiB |
| 20, far apart | 1.9 to 2.2 GiB | 3 GiB. With 2 GiB it ran out of memory |

With nobody online it used 105 MiB.

The players were bots that walked. Those far apart were spread over 6,000 blocks of new terrain, so each had their own part of the world loaded and nobody shared any. There were no plugins, and the processor was an i9-13900K. With all 32 of its threads, 20 players far apart took 2.2 to 2.6 GiB.

- **Leave room for a restart.** The new server starts before the old one stops, so for some seconds two run at once. With 10 players far apart on 32 threads, memory rose from 1.6 GiB to 2.3 GiB during a restart.
- **See what it uses now** with `tps` in the console.

### Use less while nobody is online

On Linux and macOS, set this in `calcite.properties`:

```properties
deep-sleep=true
```

The server shuts down once nobody has been online for a minute, and starts again when somebody joins. Asleep on Linux it uses less than 1 MB. The world stands still meanwhile. See [Deep sleep](../hosting.md#deep-sleep).

## Paper and other Java servers

You set how much a Java server gets with `-Xms` and `-Xmx`, both the same:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

It fills that up as it runs, keeps it when players leave, and needs more on top. Mojang's server for 26.4.1, with the same bots on the same 4 threads:

| Players online | `-Xmx` | What it used |
| --- | --- | --- |
| 1 | `1G` | 1.4 GiB |
| 20 in one place | `1G` | 1.4 GiB |
| 5, far apart | `1G` | 1.6 GiB |

[Paper's documentation](https://docs.papermc.io/paper/aikars-flags/) recommends at least 6 to 10 GB, however few players there are. For a modpack, see what its page says.

- **Don't give it everything.** Paper recommends an `-Xmx` 1,000 to 1,500 MB below what your host gives you, so `-Xmx6500M` on an 8 GB server.
- **More isn't always better.** Past what the server needs, extra memory does nothing for lag.

## What uses the most

- **View distance.** At 10, each player has 473 chunks around them. At 16, it's 1,057. Lower `view-distance` in `server.properties` first.
- **Players far apart.** Each needs a part of the world of their own. 20 players in one place took about as much as one.
- **Mods and plugins.** Check what each one says it needs.

If the server lags but has memory left, more memory won't help. Look at [the profiler](profiling.md) instead.
