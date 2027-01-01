---
title: A game up to 1.12.2 that loads a resource pack may be silent for longer
kind: feature
cases:
  - network:resource-pack-load-seconds
---

# A game up to 1.12.2 that loads a resource pack may be silent for longer

**Vanilla:** `ServerCommonPacketListenerImpl.keepConnectionAlive` (Vanilla 26.4) disconnects a client that hasn't answered the last keep-alive when the next is due, 15 seconds later, and the read timeout one that has sent nothing for 30 seconds, whatever the client is doing.

**Calcite:** does the same for every client on the server's own version. Only one that a plugin translates for has longer, and only while it loads a resource pack: a game from before 1.13 with a pack the server offered it, as `Network.offer_pack` in [`src/server/network.calx`](../../src/server/network.calx) has it, and any whose translator says so with `connection_loads_pack`. [`src/server/pack_loads.calx`](../../src/server/pack_loads.calx) keeps till when. Until then `keep_alive` and `swept` leave it alone, for at most `resource-pack-load-seconds` in `calcite.properties`, 120 by default. With 0 they do what vanilla does. [`src/test/configuration.calx`](../../src/test/configuration.calx) checks how long a client lasts with each setting, on the server's own version and on an older one, with a pack, without one and when it repeats itself.

**Why:** a game up to 1.12.2 answers nothing while it loads a pack, and on a slow computer that takes longer than vanilla waits ([D3047](../../docs/decisions/D3047.md)). Later ones answer meanwhile, so they never need the time.

The rig's clients are on the server's own version and answer every keep-alive, so `network:resource-pack-load-seconds` names the case one would have.
