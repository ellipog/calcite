---
title: Benchmarks
description: How Calcite's server is timed with 100 bot players, generating a world with Terralith and Terratonic beside vanilla, Paper and C2ME on the same machine, and without them beside Pumpkin, vanilla, Paper and C2ME, with Mojang's own client joining and flying at 25 and 100 times vanilla's speed, and with its light engine against vanilla's, and its region runtime on 1 to 32 threads, how to run each, and the results.
---

# Benchmarks

Five with recorded results, each on a release build:

- [the bots](#bot-benchmark), which time the server with 100 players on it;
- [worldgen](#worldgen-benchmark), which times generating a world with Terralith and Terratonic, set up as C2ME's own benchmark is, beside vanilla, Paper and C2ME on the same machine, and without the packs beside Pumpkin, vanilla, Paper and C2ME;
- [a real client](#a-real-client), Mojang's own, joining a new world at view distance 32 and flying over it at 25 and 100 times vanilla's speed, with the server's memory;
- [light](#light), Calcite's light engine against vanilla's;
- [regions](#regions), the runtime that ticks regions in parallel, on 1 to 32 threads.

[The split-layout benchmark](split-realistic.md) and [loading a new area with Calcite and Basalt](basalt.md) have their own results. [The other benchmarks](#other-benchmarks) record nothing here.

## Calcite properties and plugins

Set `BENCH_CALCITE_PROPS` to a semicolon-separated list of `key=value` properties. Benchmarks that write `calcite.properties` append them to their defaults, so later values override earlier ones. The split-layout benchmark is the exception: it writes its own and reads neither variable. The in-process mob AI benchmark applies the same overrides to its plugin settings when run with `--plugins`.

Set `BENCH_EXPECT_PLUGINS` to the plugin IDs that must load, separated by commas or spaces. Server benchmarks check Calcite's startup log before accepting results; the mob AI benchmark checks the loaded plugins directly. The list does not grant trust or install any plugins.

```sh
BENCH_CALCITE_PROPS='trusted-plugins=homes;heartbeat=false' BENCH_EXPECT_PLUGINS=homes calx bench/run.calx
```

## Bot benchmark

D34 tracks performance per commit, from the tick-loop benchmark in Phase 3 to a fixed bot scenario from Phase 4. This is that scenario (P4.10, [D154](../docs/decisions.md)): the real server, its release build, with players on it.

```sh
calx bench/run.calx                       # 5 runs of the scenario, and the change from what's recorded
calx bench/run.calx --record              # the same, written to bench/results/bots-<platform>.json
calx bench/run.calx --runs 1 --bots 20 --seconds 20     # a quick look, not recorded
```

The runner builds the server and the bots with calx into `build/bench/<platform>/`, then runs each in `build/bench/<platform>/world/`, a fresh start each time.

### The scenario

- **The server** is the release build, in offline mode with the whitelist off, with vanilla's compression threshold of 256, and view and simulation distance 10, so a player has 473 chunks in view. `max-players` is 1000.
- **The world is flat**, `level-type=minecraft:flat`, and new for each run, as it was when the scenario was set, before Calcite generated terrain. So this times the tick loop and the network with 100 players, not worldgen; [the worldgen benchmark](#worldgen-benchmark) and [the real client's flights](../rig/README.md#a-real-client) time chunks being made and sent.
- **100 bots join**, 20 a second, over TCP on 127.0.0.1. Each does what a client must to stay: logs in, finishes configuration, accepts its teleport, acknowledges each chunk batch, answers keep-alives and ends a tick every 50 ms.
- **Once a bot has every chunk of its view**, it walks at walking speed, 0.21585 blocks a tick, on a heading of its own: its index times the golden angle. So the players spread out, and the server sends each a new row of chunks every few seconds, the whole run.
- **Each bot chats every 10 seconds**, starting at a second of its own, and every message goes to all 100.
- **The run lasts 45 seconds**, then the server is told `stop`.

The bots are [`src/rig/swarm.calx`](../src/rig/swarm.calx), on one thread of their own process. They're made from Calcite's own protocol code; the format is checked elsewhere, by the network tests and vanilla's codecs ([D145](../docs/decisions.md)).

### What's measured

| Measure | What it is |
| --- | --- |
| MSPT, mean, p99 and max | The server thread's work for each tick and what it handled since the one before, as the console's bar counts it, over the steady part: from 2 seconds after the last bot had its chunks to the end |
| TPS | Ticks a second over the steady part |
| MSPT while joining | The same, from the first bot's connection to the last's last spawn chunk |
| Join to all chunks | Each bot's time from connecting to having every chunk of its view |
| CPU time | The server process's, on every thread, from start to end |
| Peak memory | The server's peak working set on Windows, and its peak resident set on Linux |
| Chunks sent, bytes to the bots | What the bots received, which only changes with the protocol |

The tick times come from the server itself: `--tick-times FILE` writes each tick's start and work as it ends. The rest come from the system and the bots. Each number is the median of the runs. A run is a fresh process, after one start that isn't measured, so a new build has made its boot cache first.

A later run prints each number beside the recorded one, and names any that's more than 5% worse, which D34 says to look into before more work lands. The numbers come from one machine, since CI runners are too noisy to compare.

### Results

On the reference machine, an i9-13900K, the medians of 5 runs, recorded in [`results/`](results/) with the commit, the Calx compiler's commit and the machine. Linux is Ubuntu in WSL 2 on the same machine.

| Measure | Windows 11 | Linux |
| --- | --- | --- |
| MSPT, mean | 0.419 ms | 0.472 ms |
| MSPT, p99 | 1.112 ms | 1.259 ms |
| MSPT, max | 1.644 ms | 1.853 ms |
| TPS | 20.00 | 20.00 |
| MSPT while joining, mean | 1.164 ms | 6.135 ms |
| MSPT while joining, max | 3.422 ms | 34.639 ms |
| Join to all chunks, median | 549 ms | 552 ms |
| Join to all chunks, max | 604 ms | 603 ms |
| CPU time | 3.03 s | 2.92 s |
| Peak memory | 70.0 MiB | 68.3 MiB |
| Chunks sent | 80251 | 80362 |
| Bytes to the bots | 21.3 MiB | 21.3 MiB |

Commit 565d961, Calx 5bc903e, after worldgen's speed-ups (CAL-107) and the server's tick in vanilla's order ([D295](../docs/decisions.md)). At 868e0a0, recorded at the end of Phase 5, the mean MSPT was 0.400 ms on Windows and 0.471 ms on Linux; at 1195b56, the end of Phase 4, 0.455 and 0.452; and at 08e6657, the first recorded, 0.508 and 0.459. The tick thread no longer compresses packets or compares every pair of players ([D291](../docs/decisions.md), [D292](../docs/decisions.md)).

This set is flagged against 868e0a0's: its p99 and max are 10 to 29% higher on both platforms, and its CPU time 8 to 9%. On Windows the flags stayed in 10 runs, at 1.086 ms, 1.554 ms and 3.27 s. That's the machine's, the evening it was recorded, and not the code's: 868e0a0, built with the same compiler and run in turn with 565d961 on the same evening, 6 runs each, measured 0.419 and 0.421 ms mean, 1.073 and 1.095 ms p99, 1.534 and 1.520 ms max, and 3.27 and 2.93 s of CPU. So D295's vanilla work each tick, the time sent to everyone every 20 ticks and everyone's latency every 601, costs too little to see here.

Since then the chunk tick does vanilla's work for the chunks around the players: natural spawning, random ticks, precipitation and the light spawning reads (D314 to D340). With the bench's 100 players spread over the flat world, that's 200 to 400 chunks where mobs may spawn and about 360 whose blocks tick, so at cfdaf9e the mean MSPT is 4.4 to 4.9 ms on Windows and 4.8 on Linux, one run each, on a machine that was running a game on about two cores at the time, so they're rough. The largest single part is natural spawning's search for the nearest player at each step of a pack, over all 100, as vanilla's is. The bots haven't been recorded since Phase 6 ended, so the table is from before mobs spawned and ticked ([D394](../docs/decisions.md), CAL-152).

A join takes about 550 ms, half what it did. The client's first batch is 9 chunks. The bots then ask for 25 a tick, and since [D272](../docs/decisions.md) a client that asks for fewer than 64 is sent 4 times as many, up to 64. So 473 chunks take about 9 ticks, where at 1195b56 they took 20. Sending a join's chunks faster makes its ticks dearer: the mean MSPT while joining went from 0.964 to 1.125 ms on Windows.

On Linux under WSL, the ticks while joining average 6.1 ms, and the worst was 35 ms. They were 8.6 ms before D291 too (D292), and on Windows on the same machine they're 1.1 ms, so this is still to be found (CAL-108). Peak memory went from 47 to 69 MiB over Phase 5; it was 67 to 69 MiB before D291 as well (D292).

Since then the worst tick while joining has moved with how chunks load. On Windows, in 15-second runs, it went from 2.0 ms to 4.4 when chunks began to be read on threads (d30ab20), since the first bot's come back in one burst, and to 10.6 when the level began to light them (3b8d324). Lighting a tick's worth at a time brought it to 4.8 ms, and on a world vanilla generated, where most chunks need their light spread, to 7.9 ms from 41.0, the medians of 3 30-second runs ([D197](../docs/decisions.md)).

The runs are noisy, from the system and the other threads: one run's mean MSPT is from 0.46 to 0.56 ms on Windows, about ±10%. CPU time on Windows varies more, from 2.3 to 3.6 s in one set of runs, and a worst tick can be one the system held up, such as 18 ms while joining in one run on Linux where the others were 2 to 4. So before looking into a number flagged as more than 5% worse, run it again with `--runs 10`, and look into it if it stays.

## Worldgen benchmark

```sh
calx bench/terralith.calx                      # Calcite at 1, 8, 16 and 32 workers, not recorded
calx bench/terralith.calx --record             # the same, written to bench/results/terralith-<platform>.json
calx bench/terralith.calx --threads 8 --radius 512     # a quick look, not recorded
calx bench/terralith.calx --no-packs --record  # vanilla's own worldgen, the same runs, to bench/results/worldgen-<platform>.json
calx bench/pumpkin.calx --record               # Pumpkin 0.3.0+26.4-26.70 with ChunkLoader 0.3.0, to bench/results/pumpkin-worldgen-<platform>.json
calx bench/others.calx --record                # vanilla, Paper and C2ME, the same runs, to bench/results/others-<platform>.json
calx bench/others.calx --servers c2me --threads 8 --radius 512     # a quick look at one, not recorded
calx bench/worldgen.calx --prepare-only        # fetch jars/packs, build Calcite, and first-boot Java servers
calx bench/worldgen.calx --passes 3 --threads 1,2,4,8,16,32 --servers calcite,pumpkin --workloads vanilla --record
calx bench/worldgen.calx --passes 3 --threads 1,2,4,8,16,32 --record   # full rotating 3-pass median suite (one server at a time)
```

[C2ME](https://modrinth.com/mod/c2me-fabric) publishes a benchmark of how fast it generates a world with [Terralith](https://modrinth.com/datapack/terralith) and [Terratonic](https://modrinth.com/datapack/terratonic), beside Paper and vanilla. [`terralith.calx`](terralith.calx) runs it on Calcite (CAL-92), [`pumpkin.calx`](pumpkin.calx) runs the vanilla-terrain workload on [Pumpkin](https://pumpkinmc.org/) with ChunkLoader (CAL-2535), [`others.calx`](others.calx) runs it on vanilla, Paper and C2ME on the same machine ([D293](../docs/decisions.md)), and [`worldgen.calx`](worldgen.calx) runs the servers over multiple rotating passes (strictly one server process at a time, taking the median and supporting `--resume`). They all follow C2ME's benchmark setup over smaller areas so a full pass across 1, 2, 4, 8, 16 and 32 threads stays practical:

- **The packs** are the versions made for 26.3, Terralith 2.6.5+26.3 and Terratonic 3.0.31, fetched from Modrinth into `build/bench/packs/` and checked against their SHA-512s. They're Stardust Labs', so they're never committed.
- **The seed** is C2ME's, 114862964781274189.
- **One launch on a fresh world**: a warm-up of a 512-block radius about the origin, then the measured run, a 1,024-block radius about 1,000,000, 1,000,000. Chunky and ChunkLoader count 16,641 chunks there, 129 a side. Calcite's `pregen` takes a chunk where its middle is ([D275](../docs/decisions.md)), so it counts 16,384, 128 a side; the rates are a second either way. C2ME's own benchmark measures a 3,072-block radius after a 1,536-block warm-up, 148,225 chunks, which takes vanilla hours on one thread.

Calcite runs from the release build in `build/bench/<platform>/terralith/`, with `chunk-workers` set to the thread count, and generates with its own `pregen` command. Pumpkin runs in `build/bench/<platform>/pumpkin/`. The Java servers each run in their own folder in `build/bench/<platform>/java/` with Chunky 1.5.3 and its `force-load-existing-chunks` on, as C2ME's benchmark has it:

| Server | What runs | Threads set by |
| --- | --- | --- |
| Pumpkin | Pumpkin 0.3.0+26.4-26.70 (`anvil` storage, ZLib level 6, `lighting = "default"`) with ChunkLoader 0.3.0 (`batch_size = 256`, `auto_throttle = false`, `rate_limit = 0`) | `taskset` on Linux (P-cores first) for 1 to 16 threads; unrestricted at 32 |
| Vanilla | Fabric loader 0.20.1 with Fabric API 0.165.0 | `-Dmax.bg.threads` |
| Paper | Paper 26.3-238 | `chunk-system.worker-threads`, with `io-threads` at 4 |
| C2ME | C2ME 0.4.2-alpha.0.115, with Lithium 0.26.3, ScalableLux 0.3.0-alpha.0.6, VMP 0.2.0+beta.7.238 and zfastnoise 1.1.2, as C2ME's benchmark runs it | C2ME's `globalExecutorParallelism` |

Pumpkin ships no built-in `/pregen` command and no worldgen worker-thread config knob, so `pumpkin.calx` drives pregeneration with the official ChunkLoader WASM plugin from Pumpkin Market (`batch_size = 256` and `auto_throttle = false`, more than twice as fast as ChunkLoader's default `batch_size = 32` in exploratory probes), pins the Pumpkin process to that many logical CPUs with `taskset` (physical P-cores first, then P-core HT siblings, then E-cores) below 32 threads, and leaves it unrestricted at 32 threads. Note that `taskset` bounds the entire Pumpkin process (tick thread, WASM plugin, lighting, compression and I/O) to N logical CPUs, whereas Calcite and the Java servers cap only their worker pools and run light/save/I/O threads unpinned; total launch CPU seconds are shown alongside throughput so efficiency is directly comparable. Pumpkin is configured for standard Anvil `.mca` storage with ZLib level 6 and `lighting = "default"` (note that Calcite's bulk `/pregen` uses deflate level 3 when `deterministic-saves` is off; an exploratory 32-thread r=512 check with Pumpkin's default LZ4 compression vs ZLib level 6 differed by under 1%, and a single 32-thread r=1,024 check with Pumpkin's native `.pump` format measured 1,241.2 chunks/s vs Anvil's 1,346.2 median). Auditing Pumpkin's saved `.mca` chunks confirms all target chunks reach `Status = minecraft:full` with `isLightOn = 1` and populated `SkyLight` and `BlockLight` arrays, though Pumpkin's `.mca` output does not currently write a `structures` compound.

Each Java server runs on JDK 25.0.5.1 (Temurin) with C2ME's JVM flags: a 16 GiB ZGC heap, touched up front, with compact object headers. Large pages are left out, since Windows only gives them to a process with a privilege it doesn't have. The jars are fetched into `build/bench/jars/` and checked against their hashes, and Fabric and Paper fetch Mojang's server themselves.

Vanilla with Chunky puts off unloading chunks while its ticks are behind, and its heap fills. At 8 threads over C2ME's area, its 16 GiB were full 120,000 chunks into the measured run. It then fell from 150 to 200 chunks a second to 21, with its ticks 2.3 s behind. C2ME's benchmark gives vanilla a patched Chunky that forces chunks to unload, and doesn't publish it. So `others.calx` types vanilla's own `save-all flush` every 120 seconds instead, which unloads them. On a 1,536-block area at 8 threads:

- without it, vanilla's heap after each major collection grew past 14 GiB in 400 seconds;
- with it, the heap stayed at 3 to 4.5 GiB;
- vanilla made 116.6 chunks a second with it, against 127.4 without, a cost of 8%. A flush every 30 seconds cost 14%.

Each reports the measured run's chunks a second, overall and steady, and the CPU time and peak memory the system gives for the whole launch. Calcite also reports any warning the server logged, and how its workers' time split between the generator's stages:

- the strongholds' rings
- the structures' starts
- the biomes
- the terrain
- the features
- finishing a chunk as the server's, with its sky's light sources and its bytes

The stage times come from the server: `--stage-times FILE` keeps the seconds its workers have spent on each kind of job in the file as they go ([D287](../docs/decisions.md)). The steady rate counts the chunks a second from the progress line at 10% done to the one at 90%. That leaves out the start, while the first starts and biomes fill the generator's pipeline, and the last chunks, which fewer workers share.

With `--no-packs`, `terralith.calx`'s runs have no packs, so they time vanilla's own worldgen, on the same seed and areas.

Whether what Calcite generates with the packs is vanilla's is checked by the rig's [`terragen.calx`](../rig/README.md#worldgen-with-packs), on a sample of chunks: every one of its 264 has what must be vanilla's.

### Results

With Terralith and Terratonic, on the reference machine, an i9-13900K on Linux, in chunks a second over the measured run: the median of 3 rotating passes across all four servers (Minecraft 26.3, strictly one server process at a time). Calcite's are recorded in [`results/terralith-linux.json`](results/terralith-linux.json) at commit dbd4af7 with Calx 662de4a, and the others' in [`results/others-linux.json`](results/others-linux.json) at commit 841828d:

| Threads | Calcite | C2ME | Paper | Vanilla | Calcite CPU |
| --- | --- | --- | --- | --- | --- |
| 1 | 239.5 | 57.2 | 60.9 | 40.4 | 128 s |
| 2 | 470.0 | 115.4 | 120.2 | 57.5 | 119 s |
| 4 | 895.6 | 232.3 | 231.1 | 78.1 | 119 s |
| 8 | 1,398.0 | 442.8 | 369.3 | 86.5 | 131 s |
| 16 | 1,602.7 | 657.1 | 407.7 | 89.4 | 171 s |
| 32 | 1,771.6 | 848.7 | 398.7 | 90.2 | 236 s |

Calcite was the fastest at every thread count. It made 4.19 times C2ME's rate on one thread, 3.16 times on 8, 2.44 times on 16 and 2.09 times on 32. On one and two threads Paper came second, and Calcite made 3.93 and 3.91 times its rate. Paper peaked around 408 chunks a second at 16 threads and stayed flat at 32. Vanilla plateaued around 90 chunks a second from 8 threads up. Earlier on Windows 11 at commit 565d961 (`results/terralith-windows.json`), Calcite made 80.1, 414.8, 610.2 and 878.6 across 1, 8, 16 and 32 threads (and 60.8, 389.7, 521.8 and 746.0 at 868e0a0).

Over the whole launch, warm-up included, Calcite used the least CPU time: on one thread 128 s, against Paper's 430 s, C2ME's 466 s and vanilla's 606 s, and at 8 threads 131 s, against 465, 497 and 693. The Java servers' peak memory is their 16 GiB heap, which C2ME's flags touch up front, so it isn't compared. Calcite's 26.3 branch predates the 26.4 shared-table and carver memory cuts, so its pregen RSS (recorded in the JSON files) isn't highlighted alongside the 26.4 server's memory; a fresh 26.4 suite is tracked in CAL-1515. The steady rates are in the results: Calcite's are 240.3, 475.1, 899.9 and 1,411.7 at 1, 2, 4 and 8 threads (16 and 32 threads finish in 10.2 and 9.2 s, before two progress lines fall between 10% and 90%).

Calcite's workers spent 66 to 78% of their time on terrain, 17 to 29% on features, 2% on starts, 1% on biomes and 1% finishing chunks. Starts took 9% at 32 threads at 868e0a0, as the workers queued for the templates; since the first worker to ask for one loads it ([D294](../docs/decisions.md)), they take 2% at every count.

Vanilla's own worldgen, without the packs: Calcite (Minecraft 26.4.1, commit 65e0d92, Calx `0.1.0-nightly.202612191518`, compiler commit `b90ad439cc8a`) and Pumpkin (`0.3.0+26.4-26.70`, ChunkLoader `0.3.0`) over 3 rotating passes on the same machine (kernel `7.3.6-17-omarchy`), recorded in [`results/worldgen-linux.json`](results/worldgen-linux.json) and [`results/pumpkin-worldgen-linux.json`](results/pumpkin-worldgen-linux.json), beside the earlier 3-pass Minecraft 26.3 Java baselines recorded on the same machine (`7.3.6-11-omarchy`) in [`results/others-worldgen-linux.json`](results/others-worldgen-linux.json) at commit 841828d:

| Threads | Calcite | Pumpkin | C2ME | Paper | Vanilla | Calcite CPU | Pumpkin CPU |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 599.2 | 128.8 | 82.8 | 90.1 | 63.1 | 50 s | 162 s |
| 2 | 1,187.7 | 206.2 | 169.5 | 177.7 | 82.6 | 49 s | 166 s |
| 4 | 2,261.4 | 278.1 | 341.9 | 356.4 | 183.6 | 50 s | 165 s |
| 8 | 3,720.7 | 518.9 | 664.6 | 668.2 | 229.6 | 60 s | 172 s |
| 16 | 5,213.2 | 864.0 | 997.8 | 826.6 | 241.2 | 76 s | 198 s |
| 32 | 5,538.9 | 1,346.2 | 1,265.4 | 796.9 | 253.0 | 95 s | 241 s |

Calcite led every thread count: 4.65 times Pumpkin's rate on one thread (7.24 times C2ME's, 6.65 times Paper's, 9.49 times vanilla's), 7.17 times Pumpkin on 8 (5.60 times C2ME), 6.03 times Pumpkin on 16 (5.22 times C2ME), and 4.11 times Pumpkin on 32 (4.38 times C2ME, 21.89 times vanilla). Pumpkin was the fastest competitor on 1, 2 and 32 threads (reaching 1,346.2 chunks/s unrestricted at 32 threads), while C2ME led it on 4 to 16 threads and Paper on 4 and 8, because Pumpkin sizes its internal compute pool from half its visible CPUs (at 16 threads Pumpkin's three passes were 864.0, 909.4 and one slow outlier at 491.0; all pass spreads are in the JSON files). Over the whole launch, Calcite used 50 s of CPU on one thread (against Pumpkin's 162 s, Paper's 308 s, C2ME's 343 s and vanilla's 401 s), 60 s at 8 threads (against 172, 335, 360 and 476 s), and 95 s at 32 threads (against 241, 491, 585 and 676 s). Peak RSS ranged from 761 MiB (1 thread) to 1,307 MiB (32 threads) for Calcite, and 668 MiB to 1,079 MiB for Pumpkin. Earlier on Linux 26.3 at commit dbd4af7, Calcite made 484.9, 950.0, 1,785.6, 3,012.7, 3,542.6 and 3,824.4 across 1 to 32 threads; earlier on Windows 11 (`results/worldgen-windows.json`), Calcite made 150.6, 1,014.1, 1,559.4 and 2,022.1 at 565d961 (and 136.3, 832.1, 1,286.4 and 1,689.8 at 868e0a0). Here the workers spent 59 to 62% on terrain, 29 to 31% on features, 3% on biomes, 2% on starts and 3 to 4% finishing chunks. These go through the whole server, as a player's chunks do: each chunk is lit, saved to its region file, deflated, and kept until it's let go. The generator by itself, with no server around it, made 3,078 to 3,091 chunks a second on 31 workers under WSL, over a 120-chunk radius on another seed (CAL-88).

### SteelMC

[Raw runs on Windows](results/steelmc-worldgen-windows.json) compare a fresh Overworld square on
one machine. [SteelMC's startup task](https://steelmc.dev/reference/benchmarks/) runs at the
origin. It cannot run the warmed, distant square above. These numbers stay out of the Linux curves
and the pregeneration calculator.

| Generation workers | Server | Minecraft | Median task | Task range | Chunks/s | Median launch to exit |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 4 | Calcite | 26.4.1 | 7.93 s | 7.35–8.60 s | 1,286 | 8.74 s |
| 4 | SteelMC | 26.3 | 15.04 s | 14.68–16.67 s | 678 | 19.14 s |
| 8 | Calcite | 26.4.1 | 3.78 s | 3.60–3.91 s | 2,696 | 4.48 s |
| 8 | SteelMC | 26.3 | 7.78 s | 7.20–9.80 s | 1,311 | 11.33 s |

We repeated all 24 runs with [SteelMC's 26.4.1 development build](https://github.com/Steel-Foundation/SteelMC/pull/1062)
at [5e30fbeb51](https://github.com/Steel-Foundation/SteelMC/tree/5e30fbeb51f7daf1a339833cb7d2f1fa34909c4f)
and the same Calcite executable. This puts both on Minecraft 26.4.1. Compare within each table.
Even Calcite's times changed between sessions. [Raw runs on 26.4.1](results/steelmc-26.4.1-worldgen-windows.json).

| Generation workers | Server | Minecraft | Median task | Task range | Chunks/s | Median launch to exit |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 4 | Calcite | 26.4.1 | 7.23 s | 7.00–7.70 s | 1,411 | 7.96 s |
| 4 | SteelMC | 26.4.1 | 13.18 s | 12.87–13.29 s | 774 | 14.96 s |
| 8 | Calcite | 26.4.1 | 3.40 s | 3.30–3.46 s | 3,000 | 4.05 s |
| 8 | SteelMC | 26.4.1 | 6.83 s | 6.73–7.23 s | 1,493 | 8.19 s |

To repeat the run on Windows 11 with a Ryzen 7 9800X3D, use release builds from the commits in
the JSON. [Calcite 3d2a998678](https://github.com/ellipog/calcite/tree/3d2a99867814b5985e7a61873d19c2990fdd0fc9)
used Calx 55c20296bf1a with `CALX_LTO=0` and a prepared vanilla data cache.
[SteelMC 0.17.4](https://github.com/Steel-Foundation/SteelMC/tree/6b99fab9afd78a8ad1764cf99dea8779fd9aa678)
and the development build used the pinned nightly and `cargo build --release --locked -p steel`. The only SteelMC source
change was to bind the TCP listener to loopback in `steel/src/lib.rs`. Both ran at below-normal
priority on the same drive. Allow one logical processor per physical core, masks `0x55` and
`0x5555` for four and eight workers. Other desktop work can affect the timings.

1. Run one server at a time with no players, plugins or extra packs. Use normal terrain, structures,
   view and simulation distances of 10, seed `8500081009970950196`, and a new world for every run.
   Use an accepted EULA for each test. Run six passes per setting, reversing server and worker-count
   order each pass. There is no warm-up task.
2. For Calcite use `chunk-workers` of 4 or 8, `gpu-worldgen=off`, `crash-guard=false`,
   `record-inputs=false` and `console-dashboard=off`. Select the Overworld and use `pregen shape square`,
   `pregen pattern region`, `pregen center 8 8`, `pregen radius 800`, then `pregen start`. The center
   is the middle of chunk (0, 0). Time from the console's `Pregenerating` message to `Pregen minecraft:overworld done`.
3. For SteelMC set `server.threads.chunk_generation` to the same count, `PREGEN_SIZE=101` and
   `PREGEN_WINDOW_SIZE=64`. Start with `--plain`. Time from `Preparing spawn area` to
   `Spawn area prepared`. The local test kept the public key request on loopback, so the expected
   startup warning preceded the task. No client connected.
4. Use a monotonic clock for both pairs of messages. Send `stop` once the task has finished
   and the console accepts commands. Also time process creation through clean exit, including
   startup, saving and shutdown. Divide 10,201 by the median task time for the rate. The median
   of six samples averages the two middle times.

The square covers chunk coordinates −50 through 50 on both axes. Spawn selection can prepare part
of it before the clock starts. Every run saved all 10,201 requested chunks at full status, checked
by coordinates and status in Calcite's Anvil records and by the full entries in SteelMC's region
index. The checks do not establish block or entity parity. SteelMC logged skipped entities and
discarded block entities in both sessions. Neither test measures gameplay with players online.

### Disk space

What a pregenerated chunk takes on the disk, for the site's pregeneration calculator, recorded in [`results/pregen-disk-linux.json`](results/pregen-disk-linux.json): the 1.0.0 release (Minecraft 26.4.1, commit fe8d579) with 4 `chunk-workers` and its other settings at their defaults, on a new world with the same seed. `pregen` made three squares of 4,096 chunks in each dimension, around 0, 0, around 10,240, 10,240 and around -20,480, 5,120, and then the server was stopped. The sizes are the files' own.

| Dimension | Region files, a chunk | Entities and points of interest, a chunk | Around the squares, a chunk along the edge |
| --- | --- | --- | --- |
| Overworld | 9,929 bytes | 388 bytes | 82,688 bytes |
| Nether | 6,470 bytes | 131 bytes | 59,760 bytes |
| End | 4,350 bytes | 15 bytes | 54,645 bytes |

The chunks around an area are made in part and saved too. That's the last column, over the 256 chunks along each square's four edges, so it matters less the larger the area is.

## A real client

```sh
calx bench/client.calx                # a join and flights at 25 and 100 times vanilla's flying speed, not recorded
calx bench/client.calx --record       # the same, written to bench/results/client-<platform>.json
```

The bots pace themselves as the server lets them. A real player's client asks for chunks as fast as it takes them in, renders them, and flies over them, so what a player gets is measured with Mojang's own 26.4.1 client, through the rig's [`realclient.calx`](../rig/README.md#a-real-client) ([D162](../docs/decisions.md)). For each speed, [`client.calx`](client.calx) starts the release server on a new world, with C2ME's seed, and the client joins at render and view distance 32:

1. Its join is timed through the rig's relay: the chunks it's sent, and when it had 95% of them and all.
2. Once the chunks have stopped coming for 3 seconds, and 15 more have passed, the server's memory is read as a still player's.
3. The client types `/flyspeed`, takes off and flies forward for 30 seconds. Four times a second the relay counts how much of the circle of 32 chunks about the player the client has, and how far the nearest chunk it doesn't have is. The server's ticks come from its `--tick-times` file.
4. It stops, and the chunks have up to a minute to catch up.

Memory is the server's resident set on Linux (working set on Windows): before the client joined, 15 seconds after the server was ready, then with the player still, and the most it had, which is the flight's peak. It needs a desktop and a launcher that has run 26.4.1, and takes the client's window to the front while it flies, so it isn't in CI.

### Results

On the reference machine, Linux, Minecraft 26.4, recorded in [`results/client-linux.json`](results/client-linux.json) at commit 5a670b3 (server code from 101d1ef) with Calx 662de4a. The server uses its default worker cap (16 generator workers in live play). The view is the 3,209 chunks within 32 of the player's.

| | 25× | 100× |
| --- | --- | --- |
| Join: the client had 95% of its 3,725 chunks | 3.07 s | 3.12 s |
| Join: the client had all of them | 3.21 s | 3.22 s |
| Flight speed | 269 blocks a second | 1,077 blocks a second |
| Chunks sent a second while flying | 1,131 | 598 |
| The view the client had, mean | 98.4% | 8.1% |
| The view the client had, least | 93.6% | 0.0% |
| The nearest chunk it didn't have, median | 30.0 chunks away | 0.0 |
| MSPT while flying, mean | 31.28 ms | 24.50 ms |
| MSPT while flying, p99 | 72.14 ms | 89.89 ms |
| MSPT while flying, max | 108.62 ms | 204.64 ms |
| Memory, idle | 176.3 MiB | 175.3 MiB |
| Memory, a still view-32 player | 790.8 MiB | 818.1 MiB |
| Memory, at the most | 1,365 MiB | 1,268 MiB |

At 25 times vanilla's speed the client has nearly all of its view the whole flight, and what it lacks is at the edge: the nearest missing chunk is 30 chunks away at the median, and never nearer than 26. At 100 times it flies 67 chunks a second, so the circle ahead of it needs about 4,360 new chunks a second, faster than the live server can generate, simulate, light, encode and send under its 16-worker cap, and the player outruns its chunks within the first seconds. The generator drops what nothing wants any more as the player goes past it ([D243](../docs/decisions.md)). The client is told to forget each chunk that leaves its view, sent or not, as vanilla tells it: 131,709 at 100×.

Compared to the earlier pre-Phase-6 Windows 11 26.3 run in [`results/client-windows.json`](results/client-windows.json) at commit 565d961 (4.88 ms mean at 25×, 76.6 MiB idle, 365.0 MiB still, 1,117 MiB peak), the server now runs full Phase 6 simulation on every newly generated chunk (post-processing, fluid and block ticks, natural mob spawning, random ticks, entity tracking and ticking, and the rescue journal) while holding 98.4% view coverage at 269 blocks a second.

The peak is the generator's, while it's making over a thousand chunks a second, and it's handed back once the workers go quiet ([D226, D228](../docs/decisions.md)). A still view-32 player costs about 615 MiB over idle on Linux RSS: the chunks it's sent and the border the server holds about them, with their blocks, light, POIs, scheduled ticks and entities.

## Light

```sh
calx rig/runner/light_timing.calx    # Calcite's light engine against vanilla's, 15 runs of each workload
```

[`light_timing.calx`](../rig/README.md) runs the rig's `light` probe on vanilla's server and on Calcite, each a few times to warm up and then 15 times, with three workloads: a flat 9×9 chunks, 7×7 chunks of random terrain, and the same with 5,000 random edits relit. Each is run twice, once whole and once with only its chunks and blocks, so the difference is the light. It says whether both engines' light came out the same, which the probe also checks nibble for nibble.

### Results

On the reference machine, Linux, Minecraft 26.4.1, at commit a26b892 with Calx `0.1.0-nightly.202612302102` (`6b62d71dd9d1`), the median of 15 runs each; the light is the run with it less the run without:

| Workload | Vanilla | Calcite | Calcite is |
| --- | --- | --- | --- |
| Flat, 9×9 chunks | 3.30 ms | 2.86 ms | 1.15× as fast |
| Terrain, 7×7 chunks | 185.87 ms | 40.32 ms | 4.61× as fast |
| Terrain, 7×7 chunks, 5,000 edits relit | 238.44 ms | 52.33 ms | 4.56× as fast |

Both engines' light came out the same in every workload. A flat world's light is the sky's, a level at a time, so there's little to do either way, and its ratio moves between runs. Two more passes straight after gave 1.27× and 1.03× on the flat world, 4.70× and 4.78× on terrain, and 4.63× and 4.59× with the edits. Earlier at commit 65e0d92 (26.4.1), the terrain workloads measured 186.62 / 50.42 ms (3.70×) and 252.26 / 104.46 ms (2.41×); at commit 101d1ef (26.4), the terrain workloads measured 200.55 / 127.04 ms (1.58×) and 259.85 / 182.74 ms (1.42×); at commit 565d961 (26.3), they measured 252.4 / 141.7 ms (1.78×) and 311.1 / 194.7 ms (1.60×). Both engines take the same steps, the ones each case lists, on the probe's one thread; how the server batches light on a thread of its own ([D264, D265](../docs/decisions.md)) isn't part of what's timed.

## Regions

See also [the live split-layout benchmark](split-realistic.md) for WHOLE and split on the real server, and for what one overloaded region does to the others. [`region_order.calx`](region_order.calx) works out how much sooner the work the regions share could end in another order.

```sh
calx run --release src/rig/regions_bench.calx                     # 1 to 32 threads, 3 runs each
calx run --release src/rig/regions_bench.calx -- --threads 1,4 --players 16 --csv regions.csv
```

[`regions_bench.calx`](../src/rig/regions_bench.calx) times `server.regions`, the runtime that ticks regions in parallel ([D2273](../docs/decisions.md), CAL-101), on the simulated world its lockstep test uses (`src/test/support/region_sim.calx`), not on the server: the game's own tick runs as one region by default. 64 players stand 40 chunks apart on an 8 by 8 grid, each a region of their own with a simulation distance of 12 chunks. 150 bodies start around each, and every tick each body moves, does 600 rounds of xorshift, and now and then makes another, taking an entity ID, a unique seed and a loot draw from the lent state; bodies that cross into another region's chunks are handed off at the barrier, and each region mails the others in its dimension. Each thread count runs the same script 3 times after 40 ticks of warm-up, 300 ticks timed, and the world's digest must be the same after every tick on every thread count, or the run stops.

### Results

On an i9-13900K (8 performance cores with 2 threads each, 16 efficiency cores) under Linux, at commit 569b7c2 with Calx 0.1.0-nightly.202612091728, the median of 3 runs each, while other work kept the machine's load average near 10:

| Threads | MSPT, mean | MSPT, p99 | Barrier, mean | Speed-up |
| --- | --- | --- | --- | --- |
| 1 | 14.303 ms | 24.045 ms | 0.084 ms | 1.00× |
| 2 | 7.338 ms | 12.109 ms | 0.081 ms | 1.95× |
| 4 | 3.781 ms | 6.370 ms | 0.074 ms | 3.78× |
| 8 | 2.111 ms | 3.637 ms | 0.074 ms | 6.78× |
| 16 | 1.274 ms | 2.163 ms | 0.068 ms | 11.23× |
| 24 | 1.028 ms | 1.977 ms | 0.083 ms | 13.91× |
| 32 | 1.182 ms | 2.428 ms | 0.099 ms | 12.10× |

The world came out the same on each, after each of the 340 ticks, with 35,469 bodies at the end and 11 of them in no region's chunks, so the global actor's. The barrier, which collects the mail, adopts the handoffs, lays out the regions and lends the state again, costs under 0.1 ms with 64 regions. Past 16 threads the rest runs on efficiency cores and on what the machine's other work leaves, and at 32 the threads contend with that work, so the tick gets slower again; an earlier sweep the same minute measured 1.60×, 3.27×, 11.25×, 12.94× and 9.99× at 2, 4, 16, 24 and 32 threads, so the numbers past 16 threads move with the load.

## Other benchmarks

To compare how far chunks tick while both players see the same terrain, follow
[Two stationary clients at view distance 32](simulation-distance.md).

These print their results, or write them where they're told. None is recorded in `results/`. Each one's header, or `--help`, has its options.

| Benchmark | What it times |
| --- | --- |
| [`boot.calx`](boot.calx) | Starting with a folder datapack of about 40 MiB of JSON, with a warm cache and a cold one. `--base PATH` compares two builds |
| [`scoreboard_journal_bench.calx`](../src/rig/scoreboard_journal_bench.calx) | Five server ticks with a rescue journal, with and without a score change before each batch |
| [`scoreboard_cmd_bench.calx`](../src/rig/scoreboard_cmd_bench.calx) | Silent datapack loops of 2,000 `/scoreboard players add` and `/scoreboard players operation` commands |
| [`join_scoreboard_bench.calx`](../src/rig/join_scoreboard_bench.calx) | Joining 10 players to a server whose scoreboard holds 5,000 tracked score entries and 1 displayed sidebar |
| [`if_blocks_bench.calx`](../src/rig/if_blocks_bench.calx) | `/execute if blocks` (`all` and `masked`) over 32×32×32 (32,768-block) matching regions |
| [`hoppers.calx`](hoppers.calx) | A 100×100 field of 1 to 10 layers of barrels and hoppers, on Calcite or a Java server. `--mixed` adds furnaces, mobs, items and minecarts |
| [`technical.calx`](technical.calx) | Hopper chains, item sorters, furnace arrays, redstone, pistons and hopper minecarts, on Calcite or a Java server |
| [`grant_bench.calx`](../src/rig/grant_bench.calx) | Time to grant and revoke all advancements and unlock every recipe for one player |
| [`tnt.calx`](tnt.calx) | TNT chain reactions, on Calcite or a Java server |
| [`wide_states.calx`](wide_states.calx) | Vanilla's own worldgen on one build or two, in passes that alternate |
| [`dispenser_bench.calx`](../src/rig/dispenser_bench.calx) | The tick with dispensers on clocks or 50 to 500 full droppers on one signal, with up to 5,000 mobs elsewhere in the level; `volley` runs only the droppers |
| [`crafter_volley_bench.calx`](../src/rig/crafter_volley_bench.calx) | The slowest tick as 50 to 250 crafters on one signal throw what they make, and as many dispensers shoot arrows |
| [`chest_unload_bench.calx`](../src/rig/chest_unload_bench.calx) | The slowest tick as 16 chunks with up to 16,384 full chests unload, unchanged or with a block changed in each, and as they load again |
| [`unload_scan_bench.calx`](../src/rig/unload_scan_bench.calx) | The slowest tick as 480 empty chunks unload while up to 2,000 furnaces cook elsewhere in the level |
| [`entity_save_bench.calx`](../src/rig/entity_save_bench.calx) | Time for `save-all flush` with a crowded chunk and a digest of the entities read back from disk |
| [`channel_crowd_bench.calx`](../src/rig/channel_crowd_bench.calx) | The tick as a crowd watches cows wander, without a plugin and with one that only opens a network channel or, with `--chat`, intercepts chat |
| [`golem_chests_bench.calx`](../src/rig/golem_chests_bench.calx) | The tick as 1 or 10 copper golems look for chests among 4,096 full ones, as placed and as loaded from disk |
| [`hopper_pickup_bench.calx`](../src/rig/hopper_pickup_bench.calx) | Server ticks as four hoppers collect stacks of drops and feed barrels |
| [`hopper_shulker_bench.calx`](../src/rig/hopper_shulker_bench.calx) | Server ticks as 64 hoppers pull from 64 double chests filled with plain stone stacks or full shulker boxes |
| [`bone_meal_chests_bench.calx`](../src/rig/bone_meal_chests_bench.calx) | The slowest tick of one bone meal on grass, alone and beside 1,344 full chests, as they were placed and once loaded again |
| [`macro_bench.calx`](../src/rig/macro_bench.calx) | Repeated calls to a 20-line macro function rotating four argument sets, beside a plain function doing the same |
| [`storage_loop_bench.calx`](../src/rig/storage_loop_bench.calx) | A datapack function interleaving 200 `data modify storage` and `scoreboard players add` commands with 0 to 500 storage entries |
| [`ring_search_bench.calx`](../src/rig/ring_search_bench.calx) | Serial stronghold placement, including biome searches, for 1 to 4,095 positions |
| [`map_marks_bench.calx`](../src/rig/map_marks_bench.calx) | Adding up to 2,000 visible plugin marks and checking 1,000 marks against 10, 100 and 500 loaded plugins |
| [`packet_profile_bench.calx`](../src/rig/packet_profile_bench.calx) | Writing the packet section of a profile with 0, 1, 20 and 100 players |
| [`map_fluid_bench.calx`](../src/rig/map_fluid_bench.calx) | 40 ticks of flowing water with 0 and 1,000 loaded maps in the world |
| [`loot_chest_maps_bench.calx`](../src/rig/loot_chest_maps_bench.calx) | Opening a chest whose loot isn't made yet, with 0, 100 and 1,000 loaded maps |
| [`selector_predicate_bench.calx`](../src/rig/selector_predicate_bench.calx) | `@e[predicate=...]` over 500 cows with 1 and 30 players on the server, beside `@e[type=cow]` without a predicate |
| [`villager_gossip_bench.calx`](../src/rig/villager_gossip_bench.calx) | Server ticks in a 200-villager trading hall where each villager holds 0, 1, or 20 gossip entries |
| [`poi_query_bench.calx`](../src/rig/poi_query_bench.calx) | `Pois.in_range` spatial queries (radius 48 and 128) across an 81-chunk village area |
| [`spawn_terrain_bench.calx`](../src/rig/spawn_terrain_bench.calx) | Server ticks with parallel natural spawning active and two hoppers transferring an item inside a chunk holding 0, 256, or 1,024 full chests |
| [`data_get_bench.calx`](../src/rig/data_get_bench.calx) | `/data get` inside datapack functions across 200 villagers (`Pos[0]` scaled, `Pos`, whole entity) and 200-entry command storage |
| [`data_merge_bench.calx`](../src/rig/data_merge_bench.calx) | 200 `/data merge storage` commands updating a top-level or nested key inside a 500-key command storage compound |
| [`full_pickup_bench.calx`](../src/rig/full_pickup_bench.calx) | The tick as 5 or 20 players with no room left, for blocks or filled shulker boxes, stand on 30 dropped stacks each |
| [`item_takers_bench.calx`](../src/rig/item_takers_bench.calx) | The tick as 20 or 100 hopper minecarts, piglins or villagers are near dropped items they have no room for, beside the items alone |
| [`inv_changed_bench.calx`](../src/rig/inv_changed_bench.calx) | Idle and single-slot-change ticks with 20 players carrying 0, 12, or 35 full shulker boxes |
| [`crafting_lookup_bench.calx`](../src/rig/crafting_lookup_bench.calx) | Crafting recipe lookups (`world.crafting.find`) across vanilla 26.4.1 recipes for non-matching and shaped grids |
| [`mob_farm_bench.calx`](../src/rig/mob_farm_bench.calx) | Server tick times, packet and movement digests in a walled pen with a player, live mobs and configurable cramming damage |
| [`mob_ai_bench.calx`](../src/rig/mob_ai_bench.calx) | [Mob turns across regions](#mob-turns-across-regions), without a plugin and with one running their AI |
| [`mob_pen_bench.calx`](../src/rig/mob_pen_bench.calx) | The tick with 100 to 300 cows, piglins, zombified piglins, villagers, baby villagers, axolotls or hoglins crowded in a small pen |
| [`player_move_bench.calx`](../src/rig/player_move_bench.calx) | Time per move with no plugin, an idle listener, a handler that reads the mover or one that lists all players, with empty or full inventories |
| [`slot_event_bench.calx`](../src/rig/slot_event_bench.calx) | Time per `player_slot_change` event with an idle listener across 10 to 200 online players |
| [`entity_data_bench.calx`](../src/rig/entity_data_bench.calx) | The tick as 25 players in a crowd of 50 to 150 start or stop sneaking, without a plugin and with one that has a custom item |
| [`packet_cache_bench.calx`](../src/rig/packet_cache_bench.calx) | Cached chunk packet hits when 20 players teleport into chunks holding 256 and 1,024 signs |
| [`clone_bench.calx`](../src/rig/clone_bench.calx) | `/clone` of 4,096 and 16,384 block volumes with 0 and 100 wandering mobs loaded |
| [`inv_adv_bench.calx`](../src/rig/inv_adv_bench.calx) | `inventory_changed` advancement checks across 20 players with warm plans, 20 distinct first-time items, and after a revoked advancement |
| [`if_items_bench.calx`](../src/rig/if_items_bench.calx) | `/execute if items` across a full 27-slot chest and a 36-slot player inventory |
| [`loot_cache_bench.calx`](../src/rig/loot_cache_bench.calx) | 100 `/loot replace block` rolls of `chests/simple_dungeon` and `chests/end_city_treasure` |
| [`gate_cost.calx`](../src/rig/gate_cost.calx) | What passing connections through the supervisor costs, for `crash-keep-players` |
| [`item_level_bench.calx`](../src/rig/item_level_bench.calx), [`item_ticks_bench.calx`](../src/rig/item_ticks_bench.calx) | Item entities' collisions and ticks |
| [`item_merge_bench.calx`](../src/rig/item_merge_bench.calx) | Server ticks with dropped items, including merge checks for named items and items with distinct serial numbers in custom data |
| [`mass_teleport_bench.calx`](../src/rig/mass_teleport_bench.calx) | Time to show a crowd in enchanted armour to each other after a teleport, with and without shared spawn packets |
| [`registry_load_bench.calx`](../src/rig/registry_load_bench.calx) | Loading the registries |
| [`entity_tick_bench.calx`](../src/rig/entity_tick_bench.calx) | Server ticks with one kind of entity, including orbs, displays and mobs with waypoints (1,000 by default) |
| [`entity_updates_bench.calx`](../src/rig/entity_updates_bench.calx) | Time to tick a server when falling items send their positions to 48 players |
| [`autosave_players_bench.calx`](../src/rig/autosave_players_bench.calx) | Time a save of 20 and 100 players takes on the server thread, by how many statistics and advancements they have |
| [`vehicle_move_bench.calx`](../src/rig/vehicle_move_bench.calx) | Server ticks with 10 and 50 players standing, and riding horses and boats, with and without enchanted equipment |
| [`entity_scenes_bench.calx`](../src/rig/entity_scenes_bench.calx) | Compare tick times, saved entities and packets in crowds of vehicles, mobs, items and orbs |

`hoppers.calx`, `technical.calx` and `tnt.calx` take `--server` (a Calcite binary or a server jar), `--dir` (a new folder) and `--eula-file` (an `eula.txt` you've accepted).

### Mob turns across regions

To measure what the worker pool does for mob turns, keep the four areas, the order of turns and the regional updates the same.

```sh
calx run --release src/rig/mob_ai_bench.calx -- --areas 4 --workers 4 --schedule direct --digest
calx run --release src/rig/mob_ai_bench.calx -- --areas 4 --workers 4 --schedule workers --digest
```

| Schedule | Entity turns | Regional updates |
|---|---|---|
| `whole` | One pass | Off |
| `regions` | One pass | On when players are far enough apart |
| `split` | By owner on the tick thread | Off |
| `direct` | By owner on the tick thread | On |
| `workers` | By owner, ready mob turns on the worker pool | On |

The first two match the server's two settings for `parallel-regions`. The last three are for tests and need several areas. As before, omitting `--schedule` selects `whole` in one area and `split` in several. The separate `--serial` switch controls plugin sensing.

Compare the two digests, then vary `--workers` and check each schedule against itself. A digest covers the 20 ticks after timing. Changing the order of turns or regional updates can give a mob different random numbers. Wave width counts the most mob turns ready together in a timed tick, even when one thread runs them.
