---
title: How to pregenerate chunks
description: Pregenerate the chunks of a Minecraft world with /pregen before players explore it, so they don't wait for new terrain. It has the Chunky mod's subcommands.
---

# How to pregenerate chunks

Calcite can pregenerate the chunks of a Minecraft world, as the Chunky mod does, so players exploring there never wait on world generation. It's built in: there's nothing to install. The command is `/pregen`, with Chunky's subcommands, so they carry over. Only the console and operators at level 4 can use it, as it can keep every generator thread busy for hours.

## Quick start

```
pregen radius 5000
pregen start
```

That generates every chunk within 5000 blocks of 0, 0 in a square, in the dimension you're in, or the Overworld from the console. The console says how it's going every 5 seconds, and the dashboard shows how far it's come and how fast:

```
Pregen minecraft:overworld: 36466 of 62500 chunks (58.35%), 2071 a second, 19 s spent, 13 s left, at 63, 30
Pregen minecraft:overworld done: 62500 chunks in 31 s, 1956 a second
```

## Choosing what to generate

Each player, and the console, has a selection of their own. It starts as Chunky's default: a square 500 blocks around 0, 0, region by region. A player's is forgotten when they leave. These change it, and the next `pregen start` uses it:

| Command | What it does |
| --- | --- |
| `pregen dimension <dimension>` | The dimension, such as `minecraft:the_nether`. Chunky's `pregen world <dimension>` works too. Until it's set, it's the dimension you're in. |
| `pregen center [<x> <z>]` | The center, in blocks. Without `x` and `z`, it's where you stand. |
| `pregen spawn` | The center at the world's spawn. |
| `pregen radius <radius> [<radius_z>]` | The radius, in blocks. A rectangle or an ellipse can have another along `z`. |
| `pregen shape <shape>` | `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` or `star`. A triangle's, pentagon's, hexagon's or star's first point is to the north. |
| `pregen pattern <pattern>` | The order chunks are generated in: `region`, a region file's 32 × 32 chunks at a time, which writes each file in one go and is the fastest; `concentric`, square rings out from the center; `spiral`, one spiral out from it; or `loop`, row by row. |
| `pregen worldborder` | A square the size of the widest world border, 29,999,984 blocks around 0, 0, whatever the world's own border is set to. |
| `pregen selection` | Says what the selection is now, and how many chunks it holds. |

A chunk is in the area when its middle is in the shape.

## Running tasks

| Command | What it does |
| --- | --- |
| `pregen start` | Starts generating the selection. Each dimension can have one task at a time. |
| `pregen pause` | Pauses every task. The chunks it's working on finish first. |
| `pregen continue` | Carries on with every paused task. |
| `pregen cancel` | Cancels every task. |
| `pregen progress` | Says how each task is going. |
| `pregen quiet <seconds>` | How often the console is told how the tasks are going: every 5 seconds until it's set. |
| `pregen silent` | Turns those progress lines off, or back on, and those in the chat of the player who started a task. Starting, finishing, pausing and cancelling are still said. |

The player who started a task is told in chat each time another tenth of it is done, and when it's finished. Operators are told when a task starts, pauses, carries on or is cancelled, as vanilla tells them of other commands.

## How it works

A task holds up to 1024 chunks at once, or with nobody online 64 for each generator thread, from 192 to 1536. It loads each with a ticket of its own, and lets it go once the chunk is fully generated and lit. The chunk is then saved and unloaded, so memory stays flat however large the area is. A chunk that's already saved fully generated is read, not generated again.

Tasks survive restarts and crashes. How far each has come is saved in the world's `data/calcite/pregen.dat`: as it starts, pauses, carries on, is cancelled or finishes, every 30 seconds while it runs, and with each save of the world. When the server starts, each task carries on where it was, paused if it was paused. The chunks it was working on when it stopped are generated again or read.

If a plugin that generates a dimension's chunks is disabled, the task there pauses and says so. Fix the plugin, restart the server and run `pregen continue`.

Players come first. While a player's chunks are loading in the dimension, as they join or travel into new terrain, a task starts no new chunks, and its progress line says `giving way to players`. It carries on once their chunks are in. On our test machine, a real client joining at view distance 32 had 90% of its chunks at 2.8 s with no pregen running and at 3.5 to 3.7 s with one running.

A pregenerated chunk is the chunk a player walking there would have generated, apart from details such as ores and patches of granite. Those depend on the order chunks are generated in, as in vanilla, and can differ where two pregenerations meet or where one was restarted.

On our test machine, with 32 threads, a new world's Overworld pregenerates at about 2,000 chunks a second: a 2000-block radius, 62,500 chunks, takes 31 seconds, with the server using at most 764 MB. It runs as fast as Calcite generates chunks, so it's faster on more cores. `chunk-workers` in calcite.properties sets how many threads generate chunks.

The [pregeneration calculator](https://calcitemc.com/pregeneration-calculator) gives the chunks, time and disk space for a radius or world border.

## With a graphics card

A graphics card can work out the bulk of each new chunk's terrain: the stone, the caves, and the water and lava in them. The processor still does the biomes, the surface, ores, structures, plants and light. With the server on four cores of a Core i9-13900K, an RTX 4090 took 5 to 10% of the processor's work off pregenerating the Overworld. It takes more off where terrain is a larger part of the work. The small graphics built into a processor can be too slow to help.

It's off until `gpu-worldgen` in calcite.properties says otherwise:

| `gpu-worldgen` | When the card is used |
| --- | --- |
| `off` | Never. The default. |
| `pregen` | While `/pregen` runs. It's let go of a minute after, and chunks are generated on the processor again. |
| `always` | For every new chunk, in play too. |

To generate a world before you open the server, set `gpu-worldgen=pregen`, start the server, and run `pregen start` from the console before anyone joins. There's nothing to change back after: once the task is done, the server doesn't use the card.

The chunks are the same with a card as without. Before it uses a card, Calcite has it do a few thousand sums, and leaves it alone if any come out different from the processor's. After that the card works every chunk out twice, and the processor works out the first 16, and one in 16 after, as well. If two answers for a chunk differ, the card isn't used again until the server restarts, and the log says so. A card that's faulty now and then is found that way before a wrong chunk gets into the world. One that gets a chunk wrong the same way both times is only found when the processor does that chunk too, so some wrong chunks can come before it. The log then names the region files that have chunks the card made, so you can have them generated again. Don't use a card that's unstable or overclocked too far.

A card needs a driver with OpenCL, which comes with the usual graphics driver on Windows and may be a package of its own on Linux, and double precision, which Apple's don't have. It's been tried on an NVIDIA and an AMD card. `gpu-worldgen-device` picks one by part of its name, such as `nvidia`, where there are several. The first time, the driver takes a few seconds to compile what it runs, and the processor generates the chunks till then.

Nothing waits for the card. A chunk it hasn't finished in time is generated on the processor. If there's no card or driver, the server says why and generates everything on the processor. The driver runs in a process of its own, so if it crashes or hangs, the server carries on: it tries the card again after a few seconds, and leaves it alone after three failures in a row.

Some chunks are always generated on the processor: those beside chunks from an older version, which are blended into them, and those of a dimension whose data pack uses something the card can't do exactly. With some data packs the card does only a part of a dimension's terrain, and saves less. The log says when a dimension is left out or only done in part, and why.
