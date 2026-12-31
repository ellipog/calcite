---
title: With falling-block-limit, blocks wait to fall while many others do
kind: feature
cases:
  - world:falling-block-limit
---

# With `falling-block-limit`, blocks wait to fall while many others do

**Vanilla:** a block with nothing under it falls in the tick it's due to, however many do.

**Calcite:** does the same unless `falling-block-limit` in `calcite.properties` is over 0. Then, with that many falling in the dimension, `Level.begin_fall` in [`src/server/level.calx`](../../src/server/level.calx) leaves the next where it is and has it try again 10 ticks later. [`src/test/lag_machines.calx`](../../src/test/lag_machines.calx) checks that no more fall at once and that all of it lands.

**Why:** a hundred thousand blocks let go at once hold up a tick for everyone ([D3037](../../docs/decisions/D3037.md)). It's off by default.

The rig runs Calcite without it, so `world:falling-block-limit` names the case one would have.
