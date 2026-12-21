# Live split-layout benchmark

The fixture uses normal Overworld generation, seed 84756. Before timing, `/pregen` generates a 256-block radius at each of eight locations 1,024 blocks apart. Each site has a small walking platform, eight persistent pigs and sheep, and three observer/lamp clocks. Natural spawning and random tick speed stay at their defaults; the fixture starts with rain.

Each leg copies the same saved fixture and starts a fresh server. One hundred TCP bots teleport into the eight sites, walk up to 16 blocks from their respective starting points, chat and send occasional use-item packets. A view and simulation distance of 10 keeps the walking paths and their chunk demand inside the pregenerated areas. The timed window is the last 200 ticks reported by `/mspt`, after 20 seconds of warmup and at least 200 additional game ticks. The harness rotates the starting mode each round.

## Run

On Linux, use a quiet machine with CPUs 0 through 7 available and TCP port 25687 free. Run from the repository root with the pinned Calx toolchain. Each output directory must be new. Allow at least 35 GiB for the fixture, run directories and raw parity captures. Install the site dependencies before rendering the chart.

```sh
mkdir -p build/bench/split-realistic
out=build/bench/split-realistic
calx build --release src/calcite.calx -o "$out/server"
calx build --release src/rig/split_realistic_server.calx -o "$out/bench-server"
calx build --release src/rig/swarm.calx -o "$out/swarm"
calx run --release bench/split_realistic.calx -- prepare "$out/fixture" "$out/bench-server"
calx run --release bench/split_realistic.calx -- run "$out/timing" "$out/fixture" "$out/bench-server" "$out/swarm"
calx run --release bench/split_realistic.calx -- profile "$out/profile" "$out/fixture" "$out/bench-server" "$out/swarm"
calx run --release bench/split_realistic.calx -- parity "$out/parity" "$out/fixture" "$out/bench-server" "$out/swarm" "$out/server"
calx run --release bench/split_realistic_report.calx -- "$out/timing/timings.csv" "$out/chart.json" "$out/profile"
cd site
bun run chart -- "../$out/chart.json" --both --out "../$out/split-realistic.png"
```

WHOLE uses the default tick path. The split modes run with `--live-region-actors`, which isn't finished and is off by default. The default rotation is WHOLE and split pools 1, 2, 4 and 8. The first four modes pin the server to CPUs 0–3 and the bots to 4–7. Split 8 pins both processes to 0–7, so it is not an isolated comparison with the others.

Set `CALCITE_REALISTIC_SERVER_CPUS`, `CALCITE_REALISTIC_BOT_CPUS` and `CALCITE_REALISTIC_SHARED_CPUS` to override those CPU lists using `taskset -c` syntax. For a 32-CPU run, set the server and bot lists to `0-15` and `16-31`, respectively. Set the shared list to `0-31` for the shared comparison, and set `CALCITE_REALISTIC_SPLIT_16=1` to add split 16 to the rotation. Split 16 uses the separate server and bot lists.

```sh
CALCITE_REALISTIC_SERVER_CPUS=0-15 CALCITE_REALISTIC_BOT_CPUS=16-31 \
  CALCITE_REALISTIC_SHARED_CPUS=0-31 CALCITE_REALISTIC_SPLIT_16=1 \
  calx run --release bench/split_realistic.calx -- run "$out/timing-32cpu" "$out/fixture" "$out/bench-server" "$out/swarm"
```

`run` takes the number of rounds as a last argument, 5 by default and at least 5. Set `CALCITE_REALISTIC_BOTS` to a number of bots from 8 to 100.

Use `ab OUT FIXTURE BASE_SERVER HEAD_SERVER SWARM [BLOCKS] [MODE]` to compare two builds of the benchmark executable in one mode, `split-4` by default. Each of the five default blocks, or at least three, runs base, head, head and base legs. `timings.csv` lists each leg. `summary.txt` gives each build's median mean, p50 and p95, and the median of the per-block deltas (the head legs' average minus the base legs'). Each leg's world copy is deleted once the leg has run.

`prepare FIXTURE SERVER [RADIUS] [flat]` pregenerates a radius of 256 blocks, or 512. With `flat` after the radius, it makes a flat world with random tick speed 48. Set `CALCITE_REALISTIC_VIEW` to a view and simulation distance from 2 to 10. A smaller distance puts a larger share of each region's chunks on its border.

Set `CALCITE_REALISTIC_HUB` to a spacing from 1 to 64 blocks to put every bot at the first site instead, on a square grid that far apart, so they make one crowded region. The bots don't fall, so the fixture gives each bot a stone floor at y 127 under all of its roam, with air above it, and each bot is teleported there as soon as it joins. The pads follow `CALCITE_REALISTIC_BOTS` and `CALCITE_REALISTIC_HUB`, so prepare and run a hub fixture with the same values. With 100 bots, a spacing of 48 needs a fixture prepared with a 512-block radius, and its region weighs enough to be cut into cells (D2512).

Use `smoke OUT FIXTURE BENCH_SERVER SWARM MODE` for one leg without a timing CSV. For example, set `CALCITE_REALISTIC_BOTS=8` and use `split-16` to check that the harness launches the 16-worker mode before starting the full benchmark.

The benchmark executable sets the Calx worker count and caps packet encoding at three threads in every mode. Timing runs do not record inputs or dump packets. The separate profile runs enable Calcite's local profiler after warmup. Parity records WHOLE with the benchmark executable and replays it on the unwrapped server, then records split at pool 4 and replays at pool 1. Each comparison checks the replay result and raw packet bytes, and removes both packet streams once they match, keeping them when they differ. See D21 and D52 in [the decisions](../docs/decisions.md).

## Results

The historical runs below predate the fixed encoder cap. In those runs, changing the pool width also changed packet encoding capacity, so the comparisons do not isolate region-worker scaling.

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

### 40-bot run

Use a separate fixture to measure 40 bots on terrain pregenerated to a 512-block radius (4,096 chunks per site). This changes both the bot count and pregeneration radius compared with the table above.

```sh
calx run --release bench/split_realistic.calx -- prepare "$out/fixture-wide" "$out/bench-server" 512
CALCITE_REALISTIC_BOTS=40 calx run --release bench/split_realistic.calx -- run "$out/timing-40" "$out/fixture-wide" "$out/bench-server" "$out/swarm"
CALCITE_REALISTIC_BOTS=40 calx run --release bench/split_realistic.calx -- profile "$out/profile-40" "$out/fixture-wide" "$out/bench-server" "$out/swarm"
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

### Phase profile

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
