---
title: The watchdog stops a server for a tick that takes too long, not for being behind
kind: bug
cases:
  - lifecycle:max-tick-time-behind
---

# The watchdog stops a server for a tick that takes too long, not for being behind

**Vanilla:** `ServerWatchdog` compares the time with `MinecraftServer.getNextTickTime`, when the next tick is due. Each tick moves that on by 50 ms, whatever it took, and "Can't keep up!" is logged, and the ticks missed skipped, at most once in 300 ticks. If every tick takes over 250 ms, the server is 60 seconds behind before the next warning. The watchdog then logs "A single server tick took 60.00 seconds" and stops it, though no tick took even one.

**Calcite:** counts `max-tick-time` from when the next tick is due, but never from before the running tick started, `Watch.tick` in [`src/server/watchdog.calx`](../../src/server/watchdog.calx). So a server that's behind goes on, and a tick that never ends stops it as in vanilla. When "Can't keep up!" is logged, and what it says, is the same. [`src/test/watchdog_behind.calx`](../../src/test/watchdog_behind.calx) runs a server twice the limit behind, then one tick that never ends.

**Why:** the setting and the message are about a single tick, and stopping a slow server disconnects everyone from a game that was still going ([D2629](../../docs/decisions/D2629.md)).

No rig probe makes a server lag, so `lifecycle:max-tick-time-behind` names the case one would have.
