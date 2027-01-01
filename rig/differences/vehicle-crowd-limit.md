---
title: With vehicle-crowd-limit, a minecart or boat pushes only so many others
kind: feature
cases:
  - world:vehicle-crowd-limit
---

# With `vehicle-crowd-limit`, a minecart or boat pushes only so many others

**Vanilla:** each minecart and boat pushes every other one about it, every tick, and collides with all of them as it moves.

**Calcite:** does the same unless `vehicle-crowd-limit` in `calcite.properties` is over 0. Then `Entities.crowd_found` in [`src/world/entities.calx`](../../src/world/entities.calx) gives each no more others than that, a different few for each. What rides them counts too, and pushes nothing in a pile itself ([D3065](../../docs/decisions/D3065.md)). Other mobs, and players, are pushed as ever. [`src/test/lag_machines.calx`](../../src/test/lag_machines.calx) checks that a pile still spreads and that nothing's flung out of it.

**Why:** the cost of a pile grows with its square, so some hundreds of minecarts in one place slow a server for everyone ([D3037](../../docs/decisions/D3037.md)). It's off by default.

The rig runs Calcite without it, so `world:vehicle-crowd-limit` names the case one would have.
