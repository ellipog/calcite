---
title: Open RCON client connections are capped at 32
kind: exploit
cases:
  - rcon:client-connection-cap
---

# Open RCON client connections are capped at 32

**Vanilla:** In `RconThread` (Vanilla 26.4), `run()` accepts TCP connections in a loop and spawns a new `RconClient` thread for every accepted socket with no limit on open connections. An exposed RCON port can be flooded with idle TCP connections until file descriptors or threads are exhausted.

**Calcite:** `Listener` in [`src/server/rcon.calx`](../../src/server/rcon.calx) caps simultaneous open RCON connections at `MAX_CLIENTS = 32` and immediately closes any connection accepted while already at the limit. [`src/test/rcon.calx`](../../src/test/rcon.calx) covers the cap.

**Why:** RCON is an administrative interface that never needs more than a handful of concurrent clients. Bounding open connections at 32 closes a simple TCP connection-flood and file-descriptor exhaustion vector without affecting normal RCON use or players.

No rig probe opens more than 32 concurrent RCON connections, so `rcon:client-connection-cap` names the case one would have.
