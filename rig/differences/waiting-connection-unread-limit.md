---
title: A waiting connection that sends too much is closed
kind: exploit
cases:
  - network:waiting-unread-limit
---

# A waiting connection that sends too much is closed

**Vanilla:** `ProtocolSwapHandler.handleInboundTerminalPacket` (Vanilla 26.4) turns off Netty's `autoRead` when a packet ends a phase, so nothing more is read from the client until the next phase is set up, and what it sends waits in the system's socket buffers. The connection isn't closed for it.

**Calcite:** `Network.decode` in [`src/server/network.calx`](../../src/server/network.calx) has a connection wait there too, and also while plugins are still to be asked about its handshake or login, while a plugin's budget for clients is spent, and after a hot restart until the player's chunks are loaded. Calx's `std.net` can't stop reading one socket, so what the client sends meanwhile is read into memory. A connection with more than `MOST_UNREAD` waiting there, one frame of the longest (2 MiB), or in play `MOST_UNREAD_IN_PLAY`, four of them (8 MiB), is told `disconnect.exceeded_packet_rate` where its phase has a disconnect packet, and closed. The limit is on what's left unread because the connection waits: a burst that's read as it comes closes nothing, however long. Tests in `src/server/network.calx` cover a wait in each phase, at the limit and one byte past it, and a burst of twice the limit. With `crash-guard` on, what a client sends waits in the supervisor too, while the server reads nothing, as in a long tick. `MOST_QUEUED` in [`src/server/proxy.calx`](../../src/server/proxy.calx) limits that to the same 8 MiB, past which the client is closed without a word.

**Why:** Nothing else bounded those bytes, as `rate-limit` counts packets once they're read, so a client that never logged in could have the server keep whatever it sent. A real client waits for the server before play and has sent a few KB by then. In play it sends a few KB a second, and a keep-alive that goes unanswered ends the wait within 30 seconds.

No rig probe sends that much to a waiting connection, so `network:waiting-unread-limit` names the case one would have.
