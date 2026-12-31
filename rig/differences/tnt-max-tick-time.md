---
title: With tnt-max-tick-time, TNT past the tick's time waits for the next tick
kind: feature
cases:
  - world:tnt-max-tick-time
---

# With `tnt-max-tick-time`, TNT past the tick's time waits for the next tick

**Vanilla:** `PrimedTnt.tick` runs for every primed TNT in every tick, and each explosion is worked out in the tick its fuse ends in, however long that takes.

**Calcite:** does the same unless `tnt-max-tick-time` in `calcite.properties` is over 0. Then, once that many milliseconds of a tick are gone and TNT has had at least 5 of them, `Entities.tnt_rests` in [`src/world/entities.calx`](../../src/world/entities.calx) leaves the rest as it is until a later tick. Each has one turn a round, and the next round begins once all have had theirs. Explosions still push TNT that waits. TNT that rides or carries something never waits. Tests in [`src/test/tnt.calx`](../../src/test/tnt.calx) cover the turns, and that TNT goes just as it would with a turn every tick.

Meanwhile players are sent waiting TNT with no gravity, no motion and a long fuse. Their client would otherwise let it fall, and drop it once its own count of the fuse ran out.

**Why:** 30,000 TNT going off together take seconds of a single tick, and everyone on the server is stuck for as long. A tick's time isn't the same twice, so with the setting on, what goes off when isn't either ([D2611](../../docs/decisions/D2611.md)). That's why it's off by default, and off while the server records, replays or runs for the rig.

The rig runs Calcite without it, so `world:tnt-max-tick-time` names the case one would have.
