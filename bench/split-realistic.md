# Live split-layout benchmark

The fixture uses normal Overworld generation, seed 84756. Before timing, `/pregen` generates a 256-block radius at each of eight locations 1,024 blocks apart. Each site has a small walking platform, eight persistent pigs and sheep, and three observer/lamp clocks. Natural spawning and random tick speed stay at their defaults; the fixture starts with rain.

A round starts all the servers it compares, each with its own copy of the saved fixture and its own bots. They run side by side until every bot has its view, and then take turns. A server runs for two seconds, then it and its bots are stopped (`SIGSTOP`) while the others have their turns. So each has the server CPUs to itself while it runs, and what else the machine does falls on all of them alike. One hundred TCP bots teleport into the eight sites, walk up to 16 blocks from their respective starting points, chat and send occasional use-item packets. A view and simulation distance of 10 keeps the walking paths and their chunk demand inside the pregenerated areas.

After ten turns each to warm up, every server has 20 timed turns (`CALCITE_REALISTIC_TURNS` sets another number, from 6 to 100). Its tick times and phases come from its local profiler. Only whole ticks count, and none that begin in the last 400 ms of a turn, as which of those fit depends on how long they take. A tick longer than that can still be left out when it begins sooner. Each of a server's turns is compared with the first server's turns just before and after it, weighted by how near each is. Each round starts one server later than the round before.

The bots' clock stands still while they're stopped, so they chat and use items as often for each second their server runs as they would if it ran alone. Two things differ from a server that does. The time in the parts of chunk ticking isn't given, as the profiler only has their sums, with the time the server was stopped in them. And the crash guard is off, so the bots connect to the server itself, not through its supervisor.

## Run

This needs Linux, TCP ports 25687 to 25692 free, and about 1.5 GB of memory for each server a round compares. Run from the repository root with the pinned Calx toolchain. Each output directory must be new. A round deletes its copies of the world once it has run. Allow at least 35 GiB for the raw parity captures. Install the site dependencies before rendering the chart. On a machine that does other work at the same time, start the timing runs as [below](#on-a-busy-machine).

```sh
mkdir -p build/bench/split-realistic
out=build/bench/split-realistic
calx build --release src/calcite.calx -o "$out/server"
calx build --release src/rig/split_realistic_server.calx -o "$out/bench-server"
calx build --release src/rig/swarm.calx -o "$out/swarm"
calx run --release bench/split_realistic.calx -- prepare "$out/fixture" "$out/bench-server"
calx run --release bench/split_realistic.calx -- run "$out/timing" "$out/fixture" "$out/bench-server" "$out/swarm"
calx run --release bench/split_realistic.calx -- parity "$out/parity" "$out/fixture" "$out/bench-server" "$out/swarm" "$out/server"
calx run --release bench/split_realistic_report.calx -- "$out/results.json" "$(git rev-parse HEAD)" "100 bots=$out/timing"
cd site
bun run chart -- "../$out/timing/chart.json" --both --out "../$out/split-realistic.png"
```

`run` writes `timings.csv`, `phases.csv` and `noise.csv` with a row for each server and round, and `turns.csv` with each turn beside the first server's. `noise.csv` has the machine's load, the share of its own turns the server's tick thread waited for a CPU, and the clock speed of the server's CPUs. `summary.txt` gives each mode's change from the first one, for the tick and then for each phase, those that got slower first. It's the change of the mean over all turns, so the phases' changes add up to the tick's. Its 95% range allows for turns close together being alike, but not for rounds that differ as a whole, so the tick's change is also given by round. That shows how much it depends on where the mobs and bots of a round happen to go.

`run OUT FIXTURE BENCH_SERVER SWARM ROUNDS FIRST_ROUND` starts counting rounds at `FIRST_ROUND`, so one comparison can be several runs. The default is three rounds. The report takes their folders with commas between, `"100 bots=$out/timing-1,$out/timing-2"`, and can take several comparisons. Set `CALCITE_REALISTIC_BOTS` to a number of bots from 8 to 100.

WHOLE uses the default tick path. The split modes run with `--live-region-actors`, which isn't finished and is off by default. The default modes are WHOLE and split pools 1, 2, 4 and 8. The first four pin the server to CPUs 0–3 and the bots to 4–7. The last, `split-8-shared`, pins both processes to 0–7, so it is not an isolated comparison with the others.

Set `CALCITE_REALISTIC_SERVER_CPUS`, `CALCITE_REALISTIC_BOT_CPUS` and `CALCITE_REALISTIC_SHARED_CPUS` to override those CPU lists using `taskset -c` syntax. Set `CALCITE_REALISTIC_MODES` to the modes to time, up to six in all with the one to compare with first, from `whole`, `split-1`, `split-2`, `split-4`, `split-8`, `split-8-shared` and `split-16`. Only `split-8-shared` uses the shared list.

```sh
CALCITE_REALISTIC_SERVER_CPUS=0-15 CALCITE_REALISTIC_BOT_CPUS=16-31 \
  CALCITE_REALISTIC_MODES=whole,split-1,split-2,split-4,split-8,split-16 \
  calx run --release bench/split_realistic.calx -- run "$out/timing-32cpu" "$out/fixture" "$out/bench-server" "$out/swarm"
```

Use `ab OUT FIXTURE BASE_SERVER HEAD_SERVER SWARM [ROUNDS] [MODE]` to compare two builds of the benchmark executable in one mode, `split-4` by default, in the same way. It writes the same files, with the builds named `base` and `head`.

Use `windows OUT FIXTURE BENCH_SERVER SWARM [LEGS] [MODE]` for a change that can be switched while the server runs. Build the server with the change on only when `self.ticks / 20 % 2 == 1`. Each window of 20 ticks with it on is compared with the windows with it off just before and after, so both sides share the bots, the world and whatever else the machine does. `summary.txt` gives the change to the tick and to each phase as for `run`.

`prepare FIXTURE SERVER [RADIUS] [flat]` pregenerates a radius of 256 blocks, or 512. With `flat` after the radius, it makes a flat world with random tick speed 48. Set `CALCITE_REALISTIC_VIEW` to a view and simulation distance from 2 to 10. A smaller distance puts a larger share of each region's chunks on its border.

Set `CALCITE_REALISTIC_HUB` to a spacing from 1 to 64 blocks to put every bot at the first site instead, on a square grid that far apart, so they make one crowded region. The bots don't fall, so the fixture gives each bot a stone floor at y 127 under all of its roam, with air above it, and each bot is teleported there as soon as it joins. The pads follow `CALCITE_REALISTIC_BOTS` and `CALCITE_REALISTIC_HUB`, so prepare and run a hub fixture with the same values. With 100 bots, a spacing of 48 needs a fixture prepared with a 512-block radius, and its region weighs enough to be cut into cells (D2512).

Set `CALCITE_REALISTIC_SITES` to a number of sites from 8 to 64, with at least a bot for each. A fixture prepared with it set also has a fence around each platform, which keeps the mobs `loads` adds there. Prepare and run such a fixture with the same number.

Use `loads OUT FIXTURE BENCH_SERVER SWARM LOADS [ROUNDS] [MODE]` to see what one overloaded region does to the others. It times one server in one mode, `split-8` by default, under each of the loads in `LOADS`, which has commas between them and the one to compare with first:

- `even`: the fixture as it is.
- `heavy`: more mobs and clocks, all at one site.
- `spread`: as many more, shared out over all the sites.
- `spikes`: TNT that goes off over one site, all in the same tick of every 100.

`CALCITE_REALISTIC_EXTRA` has the number of mobs, clocks and TNT, `2000,225,500` unless it's set. Natural spawning is off under every load. A lone player soon has some 75 mobs around them, and with 64 players and the full view those alone take the tick to about 500 ms, which hides what a load adds. Set `CALCITE_REALISTIC_VIEW=3` for the same reason; the platform and its mobs still fit. Each bot also uses an item every 470 ms and times how long the server takes to answer, which it does in its next tick. `answers.csv` has those times for the bots at the light sites and for those at the heavy one, and `late.csv` how many ticks took over 50 ms. The rest is as for `run`. `CALCITE_REALISTIC_LOAD` sets the load for `ab`, `windows`, `smoke` and `parity`.

With `CALCITE_WEATHER_LOAN_AUDIT=1` the servers also print what each region cost in every tick to their `console.txt`. [`region_order.calx`](region_order.calx) reads those files and gives what each kind of work cost the heaviest region and the others, how long the workers waited for each other, and the most that another order of the regions could save. The audit takes time of its own, so don't use such a run's times for anything else.

Use `smoke OUT FIXTURE BENCH_SERVER SWARM MODE` for one leg without a timing CSV. For example, set `CALCITE_REALISTIC_BOTS=8` and use `split-16` to check that the harness launches the 16-worker mode before starting the full benchmark.

The benchmark executable sets the Calx worker count and caps packet encoding at three threads in every mode. Timing runs do not record inputs or dump packets. Parity records WHOLE with the benchmark executable and replays it on the unwrapped server, then records split at pool 4 and replays at pool 1. Each comparison checks the replay result and raw packet bytes, and removes both packet streams once they match, keeping them when they differ. See D21 and D52 in [the decisions](../docs/decisions.md).

## On a busy machine

Two rules, for a machine that builds and tests other things at the same time:

- To compare two builds or two modes, use `ab` or `run`, whose servers take turns. Never compare runs made one after the other: on such a machine the same build took 45 to 74 ms from one run to the next.
- For a change that can be switched while the server runs, use `windows`, with 1,200 ticks or more (`CALCITE_REALISTIC_TICKS`).

Give the server's tick thread and each region worker a core of their own, with the server's other threads and the bots on other cores. When no CPU is idle, the server's own threads otherwise wake on the tick thread's CPU and take turns with it, which kept it waiting for 14 to 66% of the time. With `CALCITE_REALISTIC_OTHER_CPUS` set, the tick thread gets the first of `CALCITE_REALISTIC_SERVER_CPUS`, each region worker the next one, and every other thread of the server the CPUs in `CALCITE_REALISTIC_OTHER_CPUS`. List one CPU of each core first, and leave the second ones for modes with more workers than cores. A mode needs a server CPU for each worker, and `whole` has four. `split-8-shared` isn't pinned like this. The threads are pinned once the bots have their view, before the turns that warm the servers up, and a run stops with an error if one isn't on its CPUs when the timed turns begin.

Run it as a systemd unit with a higher CPU weight than the other work. This is for 8 cores with two CPUs each, 0 to 15, and 16 cores with one, 16 to 31:

```sh
calx build --release bench/split_realistic.calx -o "$out/split-realistic"
export CALCITE_REALISTIC_BOTS=40 CALCITE_REALISTIC_SERVER_CPUS=0,2,4,6,8,10,12,14 \
  CALCITE_REALISTIC_OTHER_CPUS=16-19 CALCITE_REALISTIC_BOT_CPUS=20-31
systemd-run --user --unit=split-realistic --wait --pipe --collect --same-dir -p CPUWeight=500 \
  -E CALCITE_REALISTIC_BOTS -E CALCITE_REALISTIC_SERVER_CPUS -E CALCITE_REALISTIC_OTHER_CPUS -E CALCITE_REALISTIC_BOT_CPUS \
  taskset -c 16-31 "$out/split-realistic" ab "$out/ab" "$out/fixture" "$out/base-server" "$out/head-server" "$out/swarm" 5 split-4
```

`systemctl --user stop split-realistic` ends it early.

What this can't take away is the noise from the second CPU of each core, the shared cache, memory bandwidth and the clock speed. To see how much is left, give `ab` the same server twice. On an Intel Core i9-13900K at loads of 21 to 48, split 4 with 40 bots against itself came out at -0.8% (95% range -4.8 to +3.3) in one run of five rounds, and at -2.4% (-5.6 to +0.8) in another. Each took 12 minutes. The rounds on their own were between -8.3% and +4.0%. So a run like that can tell differences of about 5% or more.

## Results

### 40 bots on 22 December 2026

Three rounds on an Intel Core i9-13900K (8 cores with two CPUs each and 16 with one, 46.7 GiB of memory, Linux 7.3.6), at loads of 42 to 47 from other work. The server is revision `104eafc4b`, built with Calx `0.1.0-nightly.202612211340`, and its fixture was prepared with a 512-block radius. The settings were the ones [above](#on-a-busy-machine) with these two changed:

```sh
export CALCITE_REALISTIC_SERVER_CPUS=0,2,4,6,8,10,12,14,1,3,5,7,9,11,13,15
export CALCITE_REALISTIC_MODES=whole,split-1,split-2,split-4,split-8,split-16
```

Times are in ms/tick, the median of the rounds (lowest to highest). [`results/split-realistic-linux.json`](results/split-realistic-linux.json) has every round.

| Mode | Mean | p50 | p95 | p99 | Mean against WHOLE (95% range) | By round |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WHOLE | 100.1 (97.5 to 106.5) | 95.4 (94.2 to 106.8) | 165.6 (143.8 to 174.9) | 278.9 (253.6 to 315.0) | | |
| Split 1 | 104.6 (99.1 to 113.2) | 100.9 (97.5 to 110.6) | 150.5 (135.5 to 178.6) | 295.5 (283.5 to 349.1) | +2.7% (-1.7 to +7.1) | -1.2 to +6.5 |
| Split 2 | 84.6 (83.9 to 91.1) | 82.8 (80.6 to 85.1) | 131.1 (126.6 to 136.2) | 221.6 (215.2 to 410.2) | -13.1% (-20.7 to -5.6) | -21.0 to -1.8 |
| Split 4 | 74.8 (67.9 to 75.5) | 71.8 (63.6 to 72.0) | 118.9 (100.6 to 123.8) | 208.0 (202.9 to 209.0) | -29.1% (-35.0 to -23.1) | -30.9 to -25.8 |
| Split 8 | 72.8 (65.4 to 76.2) | 66.9 (63.4 to 71.8) | 120.9 (93.8 to 144.0) | 207.9 (174.1 to 213.8) | -29.2% (-34.3 to -24.1) | -34.9 to -25.5 |
| Split 16 | 70.8 (66.4 to 73.3) | 66.8 (62.9 to 70.0) | 108.8 (93.4 to 122.1) | 177.4 (169.9 to 219.7) | -32.6% (-36.0 to -29.2) | -35.7 to -29.8 |

WHOLE still split entity turns by region in this run, as every server did then. It has ticked them in one pass since ([D2568](../docs/decisions/D2568.md)), so its times here, and split's against them, are out of date. With 40 bots, that took WHOLE from 82.7 to 35.4 ms/tick (95% range -61.4 to -53.1%) and its entities from 59.0 to 16.3, on a Ryzen 9 9950X3D, measured with `windows` by a copy of the driver changed to run on Windows.

Split was faster from 2 threads up, but no mode reached the 50 ms tick budget. The ranges for 4, 8 and 16 threads overlap, so this doesn't say which is fastest. Read the gains on 8 and 16 threads as at least this much: other work took part of the cores, and the eight sites make eight regions, so 16 threads are more than there are regions.

In 20-second profiles of the same server, the tick thread was outside every parallel loop for 74% of the tick on 4 threads and 79% on 8. More threads can't shorten that part.

A phase counts as slower in split when the whole 95% range of its change is above zero. From 2 threads up, none was. On one thread, three were:

| Phase | Split 1 against WHOLE, ms/tick (95% range) |
| --- | ---: |
| Chunk ticking | +2.9 (+1.7 to +4.2) |
| Network and packets | +0.4 (+0.1 to +0.8) |
| Scheduled tasks | +0.3 (+0.1 to +0.5) |

WHOLE runs with four workers here and split 1 with one, so that isn't the cost of splitting alone.

Each phase in every mode, in ms/tick, the median of the rounds:

| Phase | WHOLE | Split 1 | Split 2 | Split 4 | Split 8 | Split 16 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Entities | 64.50 | 63.78 | 52.94 | 46.74 | 45.25 | 45.43 |
| Chunk ticking | 21.79 | 24.64 | 16.40 | 12.67 | 10.80 | 10.94 |
| Block entities | 4.14 | 3.58 | 3.53 | 3.59 | 3.59 | 3.50 |
| Network and packets | 4.09 | 4.45 | 4.29 | 4.45 | 4.56 | 4.44 |
| Between ticks | 2.55 | 2.92 | 2.24 | 2.37 | 3.85 | 2.01 |
| Scheduled tasks | 2.50 | 2.75 | 2.49 | 2.44 | 2.41 | 2.38 |
| Block and fluid ticks | 1.06 | 1.18 | 0.78 | 0.65 | 0.70 | 0.80 |
| Other | 0.48 | 0.46 | 0.38 | 0.42 | 0.40 | 0.40 |
| Saving and journal | 0.45 | 0.40 | 0.44 | 0.44 | 0.45 | 0.51 |
| Block events | 0.02 | 0.02 | 0.02 | 0.02 | 0.02 | 0.02 |
| Datapack functions | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

### Earlier runs

These timed one server at a time, and split has changed a lot since, so don't compare their times with the ones above. They also predate the fixed encoder cap. In those runs, changing the pool width also changed packet encoding capacity, so the comparisons do not isolate region-worker scaling.

Five rotating rounds on an eight-vCPU Intel Xeon Linux VM, using server revision `0530d6db9` and Calx `0.1.0-nightly.202612162121`. Values are the median per-leg statistic (minimum to maximum across rounds), in ms/tick.

| Mode | Mean | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: |
| WHOLE | 150.80 (146.30–151.53) | 138.97 (137.59–141.56) | 217.94 (202.22–232.56) | 260.41 (226.99–270.63) |
| Split 1 | 196.11 (190.33–204.92) | 183.64 (181.75–197.98) | 257.92 (234.83–292.35) | 313.92 (267.68–343.14) |
| Split 2 | 196.63 (186.94–205.95) | 186.57 (178.85–199.87) | 256.89 (250.40–275.80) | 282.86 (275.07–319.13) |
| Split 4 | 197.59 (195.05–206.76) | 186.50 (180.05–187.52) | 276.72 (265.77–309.17) | 327.46 (300.75–338.67) |
| Split 8 (shared CPUs) | 192.72 (181.38–208.79) | 182.64 (172.47–194.66) | 262.34 (236.26–280.14) | 318.79 (256.30–331.48) |

WHOLE had the lowest median at every reported percentile. No split pool reached the 50 ms tick budget.

[Light chart](https://raw.githubusercontent.com/ellipog/calcite/media/charts/tick/split-realistic/split-realistic.png) · [Dark chart](https://raw.githubusercontent.com/ellipog/calcite/media/charts/tick/split-realistic/split-realistic-dark.png)

#### 40-bot run

Use a separate fixture to measure 40 bots on terrain pregenerated to a 512-block radius (4,096 chunks per site). This changes both the bot count and pregeneration radius compared with the table above.

```sh
calx run --release bench/split_realistic.calx -- prepare "$out/fixture-wide" "$out/bench-server" 512
CALCITE_REALISTIC_BOTS=40 calx run --release bench/split_realistic.calx -- run "$out/timing-40" "$out/fixture-wide" "$out/bench-server" "$out/swarm"
```

Five rotating rounds, in ms/tick. Values are the median per-leg statistic (minimum to maximum).

| Mode | Mean | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: |
| WHOLE | 76.49 (74.97–78.09) | 73.50 (72.19–75.04) | 94.34 (89.89–95.75) | 107.21 (97.93–116.16) |
| Split 1 | 120.35 (116.64–123.80) | 115.18 (113.61–117.32) | 142.75 (135.39–162.17) | 159.60 (147.92–222.17) |
| Split 2 | 120.07 (118.17–121.27) | 115.41 (114.92–117.79) | 141.77 (137.63–144.73) | 163.71 (161.32–208.71) |
| Split 4 | 120.51 (114.37–134.33) | 116.86 (110.31–128.04) | 149.14 (137.87–175.94) | 162.74 (154.61–259.35) |
| Split 8 (shared CPUs) | 124.46 (115.41–132.48) | 119.95 (112.09–129.04) | 153.38 (136.36–155.01) | 168.22 (153.50–178.35) |

Neither layout reached the 50 ms tick budget, even at 40 bots. In the separate 40-bot profiles, chunk ticking took 15.082 ms/tick in WHOLE and 46.657 at split pool 4. Random ticks and precipitation (8.305 vs 29.372) and natural spawning (3.999 vs 13.688) accounted for most of that gap. Both profiles recorded zero world generation time.

#### Phase profile

Separate profiler runs covered 227 WHOLE ticks and 213 split pool 4 ticks. Values are wall-clock ms per profiled tick. Chunk subphases are included in chunk ticking, not additive to it.

| Phase | WHOLE | Split 4 | Split path |
| --- | ---: | ---: | --- |
| Entities | 100.648 | 101.385 | Mixed: coordinator and owner turns |
| Chunk ticking | 19.664 | 64.233 | Mixed |
| ↳ Random ticks and precipitation | 9.598 | 41.033 | Owner trials and coordinator fallback |
| ↳ Natural spawning | 4.918 | 17.162 | Coordinator setup, eligible owner turns and publication |
| Scheduled tasks | 18.507 | 25.004 | Coordinator |
| Network and packets | 5.287 | 6.251 | Coordinator dispatch and flush |
| Block and fluid ticks | 2.774 | 3.439 | Coordinator |
| ↳ Chunk tickets (chunk ticking) | 2.085 | 2.532 | Coordinator |
| Between ticks | 2.058 | 2.481 | Coordinator, including worker completions |
| Block entities | 2.327 | 2.450 | Coordinator |
| ↳ Broadcast changes (chunk ticking) | 1.810 | 1.963 | Coordinator |
| Other | 0.575 | 0.750 | Unattributed |
| Saving and journal | 0.400 | 0.381 | Coordinator bookkeeping |
| Block events | 0.016 | 0.019 | Coordinator |
| Datapack functions | 0.001 | 0.001 | Coordinator |

The profiler does not separate coordinator time from worker time inside entities, random ticks or natural spawning. The largest measured coordinator-only phase was scheduled tasks, which includes handling queued packets before the world tick. The largest difference between these two profiles was in chunk ticking.
