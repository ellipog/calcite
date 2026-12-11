---
title: Profiling
description: Built-in server profiler, /tps, /mspt, /health, replay profiling, calcitemc.com/profile, and Linux perf.
---

# Profiling

Calcite ships with a built-in profiler, an always-on lag spike recorder, live performance commands, and a web viewer at [calcitemc.com/profile](https://calcitemc.com/profile). It works on Linux, Windows, and macOS with no extra permissions or shell access.

## Live commands

| Command | Level | What it shows |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Rolling TPS (5s, 10s, 1m, 5m, 15m), 10s MSPT median/p95/max, process CPU, and RAM |
| `/mspt` | 2 (gamemaster) | Tick duration percentiles (avg, p50, p95, p99, max) over 10s, 1m, and 5m, plus top tick phases |
| `/health` | 2 (gamemaster) | Full health snapshot: TPS, MSPT, CPU, RAM, loaded and ticking chunks, entities, block entities, worker queues, and recent spikes |
| `/profile ...` | 3 (admin) | Built-in deep profiler and spike inspector (also under `/calcite profile ...`) |

## Built-in profiler

Start a recording in chat or the console:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

While running, Calcite measures every tick phase per dimension (between ticks, scheduled tasks, datapack functions, block and fluid ticks, chunk ticking subphases, block events, entities, block entities, network, and persistence), every ticked entity type, every ticking block entity type, per-chunk spatial hotspots, and datapack functions.

When stopped:

- The full report is saved locally under `debug/profiling/calcite-<timestamp>.calcite-profile.json`.
- Unless `--local` is passed or `profile-upload=false` is set in `calcite.properties`, Calcite uploads a gzipped copy in the background (never blocking a tick) to `profile-url` (default `https://calcitemc.com`) and prints a clickable link.
- By default, uploaded profiles are **ephemeral**: anyone with the random URL can read the link while open (up to 2 hours), and the first browser tab that opens it owns the session and deletes it 15 seconds after closing. Click **Share for 24h** in the viewer (or run `/profile stop --share`) to create a world-readable link that lasts 24 hours.
- Profiles never include player names, UUIDs, or IP addresses. They do include busy chunk coordinates, dimension IDs, datapack function IDs, OS/CPU/RAM counts, and the server commit.

Other `/profile` subcommands:

| Subcommand | What it does |
| --- | --- |
| `/profile status` | Elapsed time and ticks captured |
| `/profile cancel` | Discards the running recording without saving or uploading |
| `/profile spikes` | Lists recent automatic lag spikes captured by the always-on flight recorder (ticks at or above `profile-spike-ms`, default 50 ms) |
| `/profile entities` | Live entity and active block entity counts by type and dimension |
| `/profile chunks` | Densest loaded chunks with clickable `/tp` coordinates |
| `/profile monitor [ms\|stop]` | Streams slow ticks above `ms` (default 50) to chat or console (at most once per second) |

Vanilla `/perf start|stop` uses the same scoped profiler, writing full hierarchical breakdowns into `server/profiling.txt` and `server/profile.json` inside `debug/profiling/*.zip` (which can be dropped directly onto `calcitemc.com/profile`).

## Replay profiling and A/B diffs

Calcite's deterministic replay mode can run under the built-in profiler:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Drop `before.calcite-profile.json` onto `calcitemc.com/profile` and click **Compare file** with `after.calcite-profile.json` to inspect exact per-phase and per-entity deltas on identical inputs.

## Overload warnings

Like vanilla, Calcite warns when the tick loop falls more than `1 s + 20 * step` behind (2 s at 20 TPS) and at least `10 s + 100 * step` of game time (15 s, or 300 ticks at 20 TPS) has passed since the previous warning. `logs/latest.log` and `console-style=vanilla` keep vanilla's exact `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind` line.

Because of that 300-tick throttle window, a steady overload reports the accumulated backlog across the whole window rather than a single freeze: at an average of 85 ms/tick, 300 ticks take about 25.5 s of wall time while advancing 15 s of game time, producing a ~10,500 ms (~210 tick) warning roughly every 25 s. In `console-style=calcite`, the warning shows the window duration and average tick time directly (for example, `10500 ms behind over the last 25 s (avg 85 ms/tick), skipping 210 ticks`). Use `/mspt` or `/profile spikes` to tell steady overload apart from isolated stalls.

## Native CPU profiling with Linux `perf`

Linux nightly builds keep every function's frame pointer, so `perf record -g` follows each sample's whole call stack, and they aren't stripped, so it names each function. The frame pointers cost no time that could be measured: six replays of the same recorded session took 8.7 to 10.4 seconds with them and 9.2 to 10.6 seconds without.

### The server thread

Ticks run on the process's first thread, whose id is the process's. This samples it 499 times a second for 15 seconds:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-p` in place of `-t` samples every thread, the chunk generator's workers and the network's too. Run `tick query` or `tps` in the console while it records.

To read it:

| Command | Shows |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | The share of samples in each function and what it calls |
| `perf report -i calcite.data --no-children --sort symbol -g none` | The share in each function's own code |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | The stacks that led to `NAME` |

A function's name is its module's path and its own, joined by `__`: `server_level__Level__structure_starts_at` is `Level.structure_starts_at` in `src/server/level.calx`.

### Not `--call-graph dwarf`

`--call-graph dwarf` copies at most 64 KB of the stack with each sample, and unwinds from that copy. Some of the functions every tick passes through keep more than that on the stack, `Network.tick_level` 150 KB of it, so its stacks stop a frame or two above the sample. `-g` follows the frame pointers instead.

### In Docker

perf in a container needs it started with `--cap-add PERFMON`. perf on the host can sample the server too, by the process id the host sees.

### Your own build

`CALX_PROFILE=1` keeps the frame pointers in a build from source:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows builds don't need them: profilers on Windows unwind from the tables every x64 program has.
