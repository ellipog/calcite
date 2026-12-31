---
title: A fast player's moves that come together aren't too quick, and the log says less of moves that are
kind: bug
cases:
  - world:moves-after-hitch
  - log:moved-too-quickly
---

# A fast player's moves that come together aren't too quick, and the log says less of moves that are

**Vanilla:** `ServerGamePacketListenerImpl.handlePlayerPositionChange` lets the moves that came in one tick go 10 blocks times the square root of their number, and counts more than five as one. After a short hitch, a player who uses riptide or an elytra is sent back, with `moved too quickly!` logged each time.

**Calcite:** counts each move their client had time for, for 10 blocks of its own, `Network.moves_let` in [`src/server/network.calx`](../../src/server/network.calx). Further than that is refused as in vanilla. `moved too quickly!` and `moved wrongly!` are each logged at most once in 30 seconds for a player. [`src/test/fast_moves.calx`](../../src/test/fast_moves.calx) checks both.

**Why:** the player did nothing wrong, and on average nobody gets further than vanilla lets them ([D3038](../../docs/decisions/D3038.md)).

With `rig-gate`, both are as in vanilla. The cases name what a probe would check.
