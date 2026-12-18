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

WHOLE uses the default tick path. The four split modes enable live region actors. WHOLE and split pools 1, 2 and 4 pin the server to CPUs 0–3 and the bots to 4–7. Pool 8 pins both processes to 0–7, so it is not an isolated comparison with the others.

The benchmark executable sets the Calx worker count before calling the server entry point. Timing runs do not record inputs or dump packets. The separate profile runs enable Calcite's local profiler after warmup. Parity records WHOLE with the benchmark executable and replays it on the unwrapped server, then records split at pool 4 and replays at pool 1. Each comparison checks the replay result and raw packet bytes. See D21 and D52 in [the decisions](../docs/decisions.md).

## Results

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
