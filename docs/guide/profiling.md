---
title: Profiling
description: Profiling a Calcite server with perf on Linux, and building Calcite with frame pointers.
---

# Profiling

Linux nightly builds keep every function's frame pointer, so `perf record -g` follows each sample's whole call stack, and they aren't stripped, so it names each function. The frame pointers cost no time that could be measured: six replays of the same recorded session took 8.7 to 10.4 seconds with them and 9.2 to 10.6 seconds without.

## The server thread

Ticks run on the process's first thread, whose id is the process's. This samples it 499 times a second for 15 seconds:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-p` in place of `-t` samples every thread, the chunk generator's workers and the network's too. Run `tick query` in the console while it records, for the milliseconds per tick at the time.

To read it:

| Command | Shows |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | The share of samples in each function and what it calls |
| `perf report -i calcite.data --no-children --sort symbol -g none` | The share in each function's own code |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | The stacks that led to `NAME` |

A function's name is its module's path and its own, joined by `__`: `server_level__Level__structure_starts_at` is `Level.structure_starts_at` in `src/server/level.calx`.

## Not `--call-graph dwarf`

`--call-graph dwarf` copies at most 64 KB of the stack with each sample, and unwinds from that copy. Some of the functions every tick passes through keep more than that on the stack, `Network.tick_level` 150 KB of it, so its stacks stop a frame or two above the sample. `-g` follows the frame pointers instead.

## In Docker

perf in a container needs it started with `--cap-add PERFMON`. perf on the host can sample the server too, by the process id the host sees.

## Your own build

`CALX_PROFILE=1` keeps the frame pointers in a build from source:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows builds don't need them: profilers on Windows unwind from the tables every x64 program has.
