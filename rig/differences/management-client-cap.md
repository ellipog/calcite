---
title: Open management client connections are capped at 32
kind: exploit
cases:
  - management:client-connection-cap
---

# Open management client connections are capped at 32

**Vanilla:** In `ManagementServer` (Vanilla 26.4), the Netty server accepts WebSocket/HTTP connections with no cap on simultaneous open clients. An exposed management port can be flooded with idle TCP connections until file descriptors or memory are exhausted.

**Calcite:** `Serving.accepted` in [`src/server/management.calx`](../../src/server/management.calx) caps simultaneous open management connections at `MAX_CLIENTS = 32` and immediately closes any connection accepted while already at the limit. [`src/test/management_clients.calx`](../../src/test/management_clients.calx) covers the cap.

**Why:** The management server is an administrative interface that only serves a small number of operators or tools at once. Capping open connections at 32 prevents TCP connection floods from exhausting resources without affecting normal use or players.

No rig probe opens more than 32 concurrent management connections, so `management:client-connection-cap` names the case one would have.
