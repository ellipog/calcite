---
title: Open game listener connections are capped at max-players + 256
kind: exploit
cases:
  - network:listener-connection-cap
---

# Open game listener connections are capped at max-players + 256

**Vanilla:** In `ServerConnectionListener` (Vanilla 26.4), the Netty listener accepts TCP connections with no limit on total open sockets, relying only on `max-players` once a connection reaches login. A connection flood that opens idle sockets without completing login can exhaust file descriptors and memory.

**Calcite:** `Network` in [`src/server/network.calx`](../../src/server/network.calx) caps simultaneous open game-listener connections at `max-players + EXTRA_CLIENTS`, where `EXTRA_CLIENTS = 256`, and immediately closes any connection accepted once the limit is reached. [`src/test/server.calx`](../../src/test/server.calx) covers both the cap and a concurrent burst of status pings below the cap.

**Why:** Keeping 256 extra slots above `max-players` leaves ample headroom for server-list status-ping bursts and players waiting in login, while bounding total open sockets against idle TCP connection floods.

No rig probe opens more than `max-players + 256` simultaneous game sockets, so `network:listener-connection-cap` names the case one would have.
