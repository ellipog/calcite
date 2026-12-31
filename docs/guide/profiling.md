---
title: Profiling server lag
description: See what makes a Minecraft server lag with Calcite's built-in profiler. What /tps, /mspt, /health and /profile show, the report in the browser, and Linux perf.
---

# Profiling server lag

To find and fix lag step by step, start with [How to fix server lag](lag.md). This page has every command and what a report holds.

Calcite ships with a built-in profiler, an always-on lag spike recorder, live performance commands, and a web viewer at [calcitemc.com/profile](https://calcitemc.com/profile). It works on Linux, Windows, and macOS with no extra permissions or shell access.

## Live commands

| Command | Level | What it shows |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | Rolling TPS (5s, 10s, 1m, 5m, 15m), 10s MSPT median/p95/max, process CPU, and RAM, plus plugins' time per tick when any are loaded |
| `/mspt` | 2 (gamemaster) | Tick duration percentiles (avg, p50, p95, p99, max) over 10s, 1m, and 5m, plus top tick phases, plugins' share of the tick, the three slowest plugins, and anti-xray's share of the tick when it's on |
| `/health` | 2 (gamemaster) | Full health snapshot: TPS, MSPT, CPU, RAM, loaded and ticking chunks, entities, block entities, worker queues, recent spikes, plugins loaded, disabled, their time per tick, faults, and heap, and, when anti-xray is on, its layers, its time per tick on and off the tick thread, and its memory |
| `/profile ...` | 3 (admin) | Built-in deep profiler and spike inspector |

## Built-in profiler

Start a recording in chat or the console:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

`start` takes an optional length, such as `30s` or `2m`, after which the recording stops by itself, and `--share` or `--local`, which `stop` can override. Without a length it runs until `/profile stop`. `/profile stop --private` uploads without sharing, whatever `start` said.

While running, Calcite measures every tick phase per dimension (between ticks, scheduled tasks, datapack functions, block and fluid ticks, chunk ticking subphases, block events, entities, block entities, network, and persistence), every ticked entity type, every ticking block entity type, per-chunk spatial hotspots, datapack functions, each plugin's time per handler, and anti-xray's time by part.

It also times the steps that fill the rest of a tick, such as plugins' turns and the checks with Mojang's services, and the longest steps inside the phases, such as saves and sending chunks. On Linux the report also has how long the tick thread ran and how long it waited for a processor in each tick, and how often the server used up its CPU quota, if it has one. When a slow tick mostly waited, the machine was short of CPU or the server had used up its quota. When it neither ran nor waited, a disk or another thread held it up, or the host of a virtual server took the time. The report has the most the host can have taken of such a tick. The viewer says which it was on each slow tick whose readings settle it, and lists the tick's longest steps. All of this adds about 0.01 ms to each tick while a profile runs, or 0.03 ms under a CPU quota.

The report also has what the server's other threads did. For each group of them, such as those that generate chunks or write region files, it has how many threads there were and, for some, how much work the group had in hand at the end of each tick. On Linux it also has how much of the time they were busy, and how much they waited for a processor. It has how many chunks the server had asked for that weren't ready yet. And it has what the tick thread itself waited for, such as a chunk it needed at once or files written to the disk, with how often and for how long. The viewer shows a wait on a slow tick where it was a tenth of the tick or more. On Linux, the threads are read every 10 seconds, which takes about 0.5 ms with 60 of them. No tick in the report is longer for it. The report also counts the chunks read, generated, lit, saved and sent in each tick, and how much of that work was left as the tick ended. The viewer shows the totals, and what each slow tick did.

About every 5 seconds the report notes how many chunks, entities, ticking block entities and players there are and how much memory the server uses, with what loaded chunks, plugins, anti-xray and mapped files hold of it. For a plugin that's the most it has used since it loaded. A long profile notes it less often. It counts how often region files and the rescue journal were forced to the disk, and how long that took. On Linux it also has what the server read from the disk and wrote to it, its page faults, and how often its threads had to give up a processor. When the time for entities, block entities, chunks or the network, or the memory, grew at least a quarter more than the number of things it's for, the viewer lists that among its findings. It needs a profile of about 40 seconds or more for that.

It also counts the packets sent and received: how many of each kind, their size before compression and, for those sent, as they went, and how much the players with the most got, up to 100 of them. Players are only numbers, in the order the profile met them, and someone who joins again gets a new number. With those are the time spent encoding and compressing packets on all threads, and the time the tick thread spent handing them to the network. A player on another game version, let in by a plugin, has packets of kinds the server doesn't know, so they're listed as unknown.

When stopped:

- The full report is saved locally under `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Beside it, a file with the same name that ends in `.txt` says in plain text what took the time, for an AI agent or anyone who'd rather read than open the viewer.
- Unless `--local` is passed or `profile-upload=false` is set in `calcite.properties`, Calcite uploads a gzipped copy in the background (never blocking a tick) to `profile-url` (default `https://calcitemc.com`) and prints a clickable link.
- By default, uploaded profiles are **ephemeral**: anyone with the random URL can read the link while open (up to 2 hours), and the first browser tab that opens it owns the session and deletes it 15 seconds after closing. A link nobody opens is deleted after 15 minutes. Click **Share for 24h** in the viewer (or run `/profile stop --share`) to create a world-readable link that lasts 24 hours.
- Profiles never include player names, UUIDs, or IP addresses. They do include busy chunk coordinates, dimension IDs, datapack function IDs, OS/CPU/RAM counts, and the server commit.
- They also say what the server ran with: its build, with the commit, the branch and whether it had local changes, the processor's name, whether it could tell it was in a container, how many threads each pool has, and the settings and game rules that affect speed. No setting that holds free text, a path, an address or a port is ever included, nor the world's name. Vanilla's data packs are named, and others only counted.

Other `/profile` subcommands:

| Subcommand | What it does |
| --- | --- |
| `/profile status` | Elapsed time and ticks captured |
| `/profile cancel` | Discards the running recording without saving or uploading |
| `/profile spikes` | Lists recent automatic lag spikes captured by the always-on flight recorder (ticks at or above `profile-spike-ms`, default 50 ms) |
| `/profile entities` | Live entity and active block entity counts by type and dimension |
| `/profile chunks` | Densest loaded chunks with clickable `/tp` coordinates |
| `/profile plugins` | Each plugin's time per tick, calls, mean and longest call, budget hits, faults, heap, and the handlers that took most of its time; while a profile runs, what each did since it started |
| `/profile xray` | Anti-xray's time by part and where each part runs, what it counted, and its memory; while a profile runs, since it started, else since the server started |
| `/profile monitor [ms\|stop]` | Streams slow ticks above `ms` (default 50) to chat or console (at most once per second) |

When a slow tick spends the most time in `chunks`, `/profile spikes` and `/profile monitor` show the longest part in parentheses. The report from `/diag` and the file `debug/snapshots/stall-<time>.txt` also show the name and duration of that part. Its time is already included in `chunks` across all dimensions. For example, `chunk_unload` covers unloading chunks. The label `tick_and_events` covers the time between updating tickets and broadcasting changes, including chunk ticks, drops and events.

Vanilla `/perf start|stop` uses the same scoped profiler, writing full hierarchical breakdowns into `server/profiling.txt` and `server/profile.json` inside `debug/profiling/*.zip` (which can be dropped directly onto `calcitemc.com/profile`).

## A file to hand over

When a server lags, stalls or has crashed, `/diag` writes one text file for whoever looks into it. It needs permission level 4, and works from the console too. It profiles the server for 10 seconds, then writes `debug/diag/diag-<time>.txt` in the server's folder and says which part of the ticks took the longest. Nothing is uploaded.

The file has:

- the version, the machine, the memory, the threads, and the settings and game rules a profile has
- the ticks' times, the last lag spikes, the entities and the busiest chunks with their coordinates, and each plugin's time
- the last three crash reports from the past 30 days
- the last three snapshots of a long tick from the past 30 days
- the log's last warnings and errors, up to 500 lines, and those of the log before it if the server started less than half an hour ago
- what the profile says, in plain text
- the profile, which opens in the viewer if you save that part as a file of its own

If another profile is running, the file is written at once, without one.

It leaves out players' names, UUIDs and addresses, chat, commands, the world's seed, and paths outside the server's folder. Of the log it shows only the lines Calcite knows are fit to share. Any other warning, such as one from a plugin, is there by its time, with `[left out]` for its text, so you can find it in the server's own log. Where a line repeats a setting that isn't shared, such as a password, it says `[setting]`. Read the file before you share it.

`/diag full` keeps every line of the log, with the names, addresses, chat, commands and paths in it. It still leaves out the seed and what the settings hold.

## Plugins

Every call into a plugin is timed, always, whether or not a profile is running. A plugin's time is its own: when its handler calls another plugin's service, the service's time goes on the provider's row, not the caller's. This differs from `plugin-tick-budget-ms`, which charges the caller for the services it waits on, since the caller chose to make them. Worker stages, such as world generation, run off the tick and are counted apart.

Each plugin keeps a row per handler (`on_load`, `command`, `task`, each event, and the rest) with its calls, time, longest call, budget hits, and faults. Its time per tick is a moving average over about the last minute.

A plugin's heap, which `/health`, `/profile plugins`, a profile's report and `calcite:plugins` show, is the most memory it has held at once. A native plugin's heap is emptied when each call returns, so it's the most any one call held since the plugin loaded, its worldgen stages' scratch heaps included. A WASM plugin's is the most its memory has held since it loaded, even if a fault has given it a new instance since. `/health` adds the plugins' heaps up, so its total can be more than they ever held at the same time.

- A lag spike or a `/profile monitor` line names the plugin that took most of that tick, and its slowest handler, when plugins took any of it.
- A profile's report has a `plugins` list with each plugin's rows for the recording, its worker stages' time, budget hits and faults among them, and each tick's and spike's plugin time. In its summary, `plugin_ns` is plugin time inside the ticks and `plugin_between_ns` the time between them, such as events from players' packets; the two add up to the rows' time.
- A [live reload](../plugins/reloading.md) keeps a plugin's rows, so its time counts across both versions, and `on_reload` has a row of its own.
- The console bar shows how many plugins are enabled and their time per tick.
- With `enable-query`, the full query lists the plugins enabled and their versions, as Bukkit's does. `query-plugins=false` in `calcite.properties` lists none, as vanilla's does.
- The management server answers `calcite:plugins` with each plugin's rows, worker stages included, and the management RPC methods it registered, as JSON. `rpc.discover` doesn't list it, so its document stays vanilla's.

## Anti-xray

When anti-xray is on, its time is measured always, whether or not a profile is running, in ten parts. Each part runs in one of three places, and only one of them can lag the server:

| Where | Parts | Can it slow ticks? |
| --- | --- | --- |
| Tick thread | `rays` (line of sight's results taken back and told what changed), `sight` (hidden blocks shown as players come to see them), `far` (far sections shown), `keep` (reveal packets kept), `block_changes` (line of sight told of block changes), `repair` (hidden blocks a change uncovered sent, and fake ores it ended) | Yes. This time is inside the tick, mostly in the network and chunk phases |
| Ray threads | `watch` (line of sight's rays), `reach` (its far sections) | No, they run beside the tick |
| Chunk writers | `writer` (blocks hidden as chunk packets are written), `decoys` (the fake ores in them) | No, they run beside the tick, on the same threads that write every chunk packet |

- `/mspt` shows anti-xray's share of the tick thread's work over 10s, 1m, and 5m, and its time per tick on the ray threads and chunk writers.
- `/health` shows its layers, its time per tick over the last minute on each, and the memory it holds now, with a button for `/profile xray`.
- A lag spike or a `/profile monitor` line names anti-xray and its slowest part when it took a tenth of that tick or more.
- A profile's report has an `hide_ores` section: its mode and layers, its time on the tick thread in all, per tick, as a share of the ticks' work and in its slowest tick, its time on the ray threads and chunk writers, each part's time, ticks and longest, what it counted during the recording, and its memory now and at most since the server started. Its summary has `xray_ns`, `xray_share`, and `xray_off_tick_ns`, each tick its `xray_ns`, and each spike its `xray_ns`, `xray_part`, and `xray_part_ns`. The tree puts the parts that run as chunks are sent under that step of the network phase, `send_chunks`, as `hide_ores`.
- What it counts: the chunks sent hiding blocks, the blocks they sent as another, and the fake ores they were sent with; line of sight's steps, the lines it tried, the steps cut short by its time budget, and its far sections' walks; the blocks it showed and hid again, the sections it showed at once, the block entities it sent, and their bytes; the changes it showed a tick late; and how often it answered a client asking after a block hidden from it, and how often that was capped.
- Its memory: line of sight's watches and far sections, the terrain its rays read, the levels' reveal caches, and the chunk packets they keep, with the most each held, and how many blocks players were shown that their chunk hid.
- With anti-xray off, none of this is measured or shown, and a profile has no `hide_ores` section.
- No row names a player. The counts and times are totals.

## Replay profiling and A/B diffs

Calcite's deterministic replay mode can run under the built-in profiler:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Drop `before.calcite-profile.json` onto `calcitemc.com/profile` and click **Compare file** with `after.calcite-profile.json` to inspect exact per-phase and per-entity deltas on identical inputs. What each of them says in plain text is beside it, in `before.calcite-profile.txt` and `after.calcite-profile.txt`.

## Overload warnings

Like vanilla, Calcite warns when the tick loop falls more than `1 s + 20 * step` behind (2 s at 20 TPS) and at least `10 s + 100 * step` of game time (15 s, or 300 ticks at 20 TPS) has passed since the previous warning. `logs/latest.log` and `console-style=vanilla` keep vanilla's exact `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind` line.

Because of that 300-tick throttle window, a steady overload reports the accumulated backlog across the whole window rather than a single freeze: at an average of 85 ms/tick, 300 ticks take about 25.5 s of wall time while advancing 15 s of game time, producing a ~10,500 ms (~210 tick) warning roughly every 25 s. In `console-style=calcite`, the warning shows the window duration and average tick time directly (for example, `10500 ms behind over the last 25 s (avg 85 ms/tick), skipping 210 ticks`). Use `/mspt` or `/profile spikes` to tell steady overload apart from isolated stalls.

The warning also says what took the time: the part of the tick that took most while the server fell behind and its share, the longest tick, the loaded chunks and the memory the server uses. The part and the longest tick are from the last 600 ticks at most. In `logs/latest.log` and `console-style=vanilla` that's a line of its own right after vanilla's, for example `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. In `console-style=calcite` it's the end of the same line. `The delay came between two ticks` means that most of the delay came while no tick was running, for example because the machine was paused.

When one tick takes 5 seconds or more and the server gets through it, Calcite also writes `debug/snapshots/stall-<time>.txt` and says so in the log. The file has the time of each part of that tick and of the 100 ticks before it, from the recorder that's always on, so you don't have to make it happen again with a profile running. At most one is written a minute, and the newest five are kept. A tick the server never gets through is in the watchdog's crash report instead.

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
