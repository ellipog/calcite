---
title: A client that loads a resource pack may be silent for longer
kind: feature
cases:
  - network:resource-pack-load-seconds
---

# A client that loads a resource pack may be silent for longer

**Vanilla:** `ServerCommonPacketListenerImpl.keepConnectionAlive` (Vanilla 26.4) disconnects a client that hasn't answered the last keep-alive when the next is due, 15 seconds later, and the read timeout one that has sent nothing for 30 seconds, whatever the client is doing.

**Calcite:** does the same, except for a client that has taken a resource pack it was offered. `Network.pack_word` in [`src/server/network.calx`](../../src/server/network.calx) starts its time as it accepts the pack and again as it has fetched it, and ends it when the client is done. Until then `keep_alive` and `swept` leave it alone, for at most `resource-pack-load-seconds` in `calcite.properties`, 120 by default. With 0 they do what vanilla does. [`src/test/configuration.calx`](../../src/test/configuration.calx) checks how long a client lasts with each setting, with a pack, without one and when it repeats itself.

**Why:** a game up to 1.12.2, which a plugin can let in, answers nothing while it loads a pack, and on a slow computer that takes longer than vanilla waits ([D3045](../../docs/decisions/D3045.md)). Clients on the server's own version answer meanwhile, so they never need the time.

The rig's clients answer every keep-alive, so `network:resource-pack-load-seconds` names the case one would have.
