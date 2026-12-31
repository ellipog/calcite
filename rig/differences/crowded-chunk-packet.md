---
title: A chunk with too much block data for a packet doesn't disconnect players
kind: bug
cases:
  - network:crowded-chunk-packet
---

# A chunk with too much block data for a packet doesn't disconnect players

**Vanilla:** `ClientboundLevelChunkPacketData` has the update tag of every block entity in the chunk. Where that comes to more than 8 MiB, or 2 MiB compressed, `CompressionEncoder` or `Varint21LengthFieldPrepender` throws. The player is disconnected, and again each time they join near the chunk. Signs, banners and shelves with enough in them do it.

**Calcite:** the chunk's packet has at most 1 MiB of update tags. The rest follow, each in a `ClientboundBlockEntityDataPacket`, by `hold_back` in [`src/world/block_entity_updates.calx`](../../src/world/block_entity_updates.calx). A block entity with more than fits any packet is sent without its tag ([D3037](../../docs/decisions/D3037.md)).

**Why:** anyone who can place such blocks could keep other players out of a place, or off the server. Nothing changes for a chunk with less.

No session has a chunk with that much, so `network:crowded-chunk-packet` names the case one would have. [`src/test/block_entity_updates.calx`](../../src/test/block_entity_updates.calx) covers it.
