---
title: A chunk, item or entity with too much data for a packet doesn't disconnect players
kind: bug
cases:
  - network:packets-too-large
---

# A chunk, item or entity with too much data for a packet doesn't disconnect players

**Vanilla:** `CompressionEncoder` throws for a packet past 8 MiB, and `Varint21LengthFieldPrepender` for one past 2 MiB compressed. The client throws for a stack whose NBT counts past `NbtAccounter`'s 2 MiB. Either way the player is disconnected, and again each time they join: by a chunk with full shelves or signs, a chest or an inventory with full shulker boxes, or an armor stand that wears one.

**Calcite:** sends such a packet in parts where parts fit, and a stack that fits no packet without its largest components, by `Fit` in [`src/server/packet_fit.calx`](../../src/server/packet_fit.calx). The server's own stack keeps everything, also when a creative client sends a shortened one back ([D3039](../../docs/decisions/D3039.md)).

**Why:** anyone with a few full shulker boxes could keep other players out of a place, or off the server. A packet vanilla can send, and its client can read, is the same as vanilla's.

No session has a packet that large, so `network:packets-too-large` names the case one would have. [`src/test/packet_fit.calx`](../../src/test/packet_fit.calx) covers it.
