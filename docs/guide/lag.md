---
title: How to fix server lag
description: Find what makes your Minecraft server lag with /tps and /profile, and fix it, whether it's mobs, farms, plugins, new terrain or the machine.
---

# How to fix server lag

A Minecraft server runs 20 ticks a second (TPS), so each tick has 50 milliseconds. When ticks take longer, mobs, crops and redstone slow down for everyone. `/profile` records the ticks and shows what takes the time.

The commands here work in chat and, without the `/`, in the server's console. In chat, `/tps` needs permission level 2 and `/profile` level 3. Someone you made an operator with `op` has level 4.

## 1. Check that it's the server

Run `/tps` while it lags:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT is how many milliseconds a tick takes.

| What it shows | What it means |
| --- | --- |
| TPS at 20, and the highest MSPT under 50 | The server keeps up. If a player still lags, look at their connection or their computer. |
| TPS at or near 20, and the highest MSPT far over 50 | A few ticks are slow, and players notice short freezes. |
| TPS under 20 | The server can't keep up. |

## 2. Record a profile

1. While it lags, run `/profile start 60s`.
2. After a minute, it stops by itself and gives you a link.
3. Open the link and read **Findings**, near the top. The most important causes are listed there, with how much of each tick they take.

If the lag comes and goes, run `/profile spikes`. It lists the latest slow ticks and what took the time in each, and the server always records them. `/profile monitor` shows slow ticks as they happen, until you run `/profile monitor stop`.

The report is uploaded to calcitemc.com, and deleted after you close it. To show it to someone else, click **Share for 24h**. To upload nothing, use `/profile start 60s --local`, and drop the file it names on [calcitemc.com/profile](https://calcitemc.com/profile). [Profiling server lag](profiling.md#built-in-profiler) says what's in a report.

## 3. Fix what it found

### Too many mobs or items

Findings says something like "Entities: 98% of tick work" or "villager takes 464.81 ms/tick". "Hot chunk" gives the place, with a command that takes you there.

- `/profile entities` counts each kind of mob and item.
- `/profile chunks` lists the fullest chunks. Click one's coordinates to teleport there.

Keep fewer animals and villagers in one place. `/kill @e[type=minecraft:item]` removes every dropped item in the loaded chunks. The same works for a mob, such as `minecraft:villager`, but it also takes those with a name, and you can't undo it.

The numbers above are from a test with 2,500 villagers in one pen. Once they were gone, the server was back at 20 TPS.

### Hoppers and other machines

Findings names a block, such as `hopper`. `/profile entities` counts these too, under "Top Block Entities". Take down the ones you don't need.

If minecarts, boats or falling sand stand out, [two settings limit them](configuration.md#lag-machines).

### Much of the world running at once

Mobs, crops and redstone run in the chunks within `simulation-distance` of each player. If players are spread out and no single mob or chunk stands out, lower it in `server.properties`, for example from 10 to 5, and run `/restart`. For one player, that took the test server from 441 running chunks to 121. `/health` shows the number as "ticking". Farms farther away than that stand still until someone comes closer.

### Players going to new places

New terrain takes a lot of processor time. Generate it before players get there with [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Plugins

`/profile plugins` lists how long each plugin takes per tick. Update a slow one with `/plugin update <id>`, or remove it with `/plugin remove <id>` and then `/restart`.

### Too little processor time

Findings says "Slow ticks short of CPU" or "Slow ticks throttled by the CPU quota". The ticks were ready to run, but the machine was busy or your hosting plan's CPU limit was used up. Stop other programs on the machine, raise the limit, or lower `simulation-distance`. A report has this only if the server runs on Linux.

### A slow disk

Findings says "Slow ticks that waited on disk or a thread". See if a backup or another program was using the disk at the time, and keep the world on an SSD.

## 4. Check that it worked

Run `/tps` again after 10 seconds. The first two TPS numbers and the MSPT are from the last seconds, and the others still count the time it lagged.

## If you need help

`/diag` profiles the server for 10 seconds and writes a text file in `debug/diag/` that you can give to someone. It needs permission level 4. Read the file before you share it. [A file to hand over](profiling.md#a-file-to-hand-over) says what it has.
