---
title: Set game rule packet entries are capped at 64
kind: exploit
cases:
  - protocol:set-game-rule-entry-cap
---

# Set game rule packet entries are capped at 64

**Vanilla:** In `ServerboundSetGameRulePacket` (Vanilla 26.4), `STREAM_CODEC` decodes `entries` with an unbounded `ByteBufCodecs.list()`. A malformed packet can declare a huge entry count before the reader hits EOF or frame limits.

**Calcite:** `ServerboundSetGameRule.entries` in [`src/protocol/play.calx`](../../src/protocol/play.calx) is annotated with `@max(64)`, rejecting lists with more than 64 entries before decoding their elements. [`src/test/packets.calx`](../../src/test/packets.calx) covers lists at and above the limit.

**Why:** Vanilla 26.4 defines 59 game rules, so a legitimate client never sends more than 59 entries in one packet. Capping the list at 64 rejects oversized entry counts up front before allocating per-entry values.

No rig probe sends a `set_game_rule` packet with more than 64 entries, so `protocol:set-game-rule-entry-cap` names the case one would have.
