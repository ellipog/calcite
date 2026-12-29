# Two stationary clients at view distance 32

This is the setup from [#8](https://github.com/ellipog/calcite/issues/8). Hold view distance at 32, keep the clients together and change only simulation distance. The usual [bot benchmark](README.md#bot-benchmark) measures a different case with moving clients on a flat world.

## Prepare a world

Use a disposable server bound to loopback only. The swarm joins an offline server. Keep it off public interfaces. Build the server and swarm in release mode from the same checkout.

```sh
calx build --release src/calcite.calx -o build/calcite
calx build --release src/rig/swarm.calx -o build/swarm
```

Use a normal survival world, normal difficulty, structures enabled and seed `8500081009970950196`. Set `server-ip=127.0.0.1`, `online-mode=false`, `white-list=false`, `view-distance=32`, `simulation-distance=32`, `network-compression-threshold=256` and `max-players=2` in the test folder's `server.properties`. Set `chunk-workers=4` and `gpu-worldgen=off` in `calcite.properties`.

Start the server. From its console, generate the same square before each comparison.

```text
pregen dimension minecraft:overworld
pregen shape square
pregen pattern region
pregen center 8 8
pregen radius 800
pregen selection
pregen start
```

Check that the selection is 101 × 101 chunks. Let generation finish, stop the server and keep this world as the source for each run.

## Run a pair

1. Start with a fresh copy of that world. In the console run `gamerule respawn_radius 0`. Keep natural spawning, random ticks, entity movement and collisions enabled.
2. From a second terminal, start the swarm. Use the port the server is listening on.

   ```sh
   build/swarm 25565 2 2 260 32 --speed=0 --verify-view --held --wait-for-view=90
   ```

3. Wait for `every bot has its view`. Check that both bots have 3,725 distinct chunks, with the same center. Wait another nine seconds. Use `data get entity bot0 Pos` and `data get entity bot1 Pos` to check they are still in the same chunk. If they spawned apart, check the spawn radius and start the run again.
4. Run `profile start --local`, then `tick query` every five seconds for 65 seconds. Run `profile stop --local`. Check both positions again. Keep the profile from `debug/profiling/` locally. End the swarm before stopping the server. To end it early, pass `--stop-file=PATH` at launch and create that file after the measurement.
5. In the swarm's final JSON require `joined=2`, `views_held=2`, `views_kept=2`, `closed=0`, no deaths and no kicks. Discard a run if either bot lost its view or moved away during the measurement.
6. Repeat from a fresh copy with `simulation-distance=8`. Alternate which distance runs first for at least four pairs. Keep the server's CPU allocation and the swarm's CPU allocation fixed. Use separate cores if available.

Report the median of the per-run mean tick times and of the per-run 95th percentiles. Include the tick count, ticks over 50 ms, TPS, build, machine and the distance settings. Time spent loading the view is separate. If a run overloads, the [warning describes accumulated backlog](../docs/guide/profiling.md).

## What the swarm checks

Normally the swarm counts chunk packets. With `--verify-view`, duplicates cannot fill a gap. The bot tracks chunk coordinates using the server's view shape, removes forgotten chunks and checks the center against its position. The first shared view sets `all_loaded_ms`. The final `views_held` counts bots with a full view then. A bot that lost a chunk and got it back counts there but drops out of `views_kept`. The check is intended for stationary trials with view distances 2 through 32.

To find where the tick goes, make a separate release build with `CALX_PROFILE=1` and sample the server thread after the same warmup. Keep those samples separate from the measurements above. Count stacks under the tick function and report the denominator. Several functions on one stack each get a sample, so their percentages can overlap.
