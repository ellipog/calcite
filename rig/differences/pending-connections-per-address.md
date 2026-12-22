---
title: One address may have 32 connections open whose players haven't joined
kind: exploit
cases:
  - network:pending-connections-per-address
---

# One address may have 32 connections open whose players haven't joined

**Vanilla:** `ServerConnectionListener` (Vanilla 26.4) accepts any number of connections from one address. One that sends nothing is closed after 30 seconds, and another can take its place.

**Calcite:** `Network.address_full` in [`src/server/network.calx`](../../src/server/network.calx) counts the connections an address has open whose players haven't joined, and closes the next one as it's accepted once there are `pending-connections-per-address` of them, 32 by default ([D2546](../../docs/decisions.md)). The /48 an IPv6 address is in counts as one address, and `is_public` in [`src/server/address_limit.calx`](../../src/server/address_limit.calx) leaves out loopback, private, shared (100.64.0.0/10) and link-local ones. With `velocity-forwarding` on, or the setting at 0, there's no limit. Tests in `src/server/network.calx` cover each of these, and [`src/test/cal_2738.calx`](../../src/test/cal_2738.calx) a client that comes through the gate.

**Why:** [The listener's limit](game-listener-connection-cap.md) is for all addresses together, so one address could use it up and keep everyone else out. Players who have joined don't count, so a real client meets the limit only where more than 32 join from one public address at the same moment, and the log then names the setting.

The rig's clients come from this machine, which has no limit, so `network:pending-connections-per-address` names the case one would have.
