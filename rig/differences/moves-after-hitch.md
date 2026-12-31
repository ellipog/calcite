---
title: A fast player's moves that come together aren't too quick, and the log says less of moves that are
kind: bug
cases:
  - world:moves-after-hitch
  - log:moved-too-quickly
---

# A fast player's moves that come together aren't too quick, and the log says less of moves that are

**Vanilla:** `ServerGamePacketListenerImpl.handlePlayerPositionChange` lets the moves that came in one tick go 10 blocks times the square root of their number, and counts more than five as one. After a short hitch, a player who uses riptide or an elytra is sent back, with `moved too quickly!` logged each time.

**Calcite:** takes as many moves as their client had time for, up to 20 ticks of it and one, each within 10 blocks (17.3 gliding) of the last, `Network.moves_late` in [`src/server/network.calx`](../../src/server/network.calx). Anything else is refused as in vanilla. `moved too quickly!` and `moved wrongly!` are each logged at most once in 30 seconds for a player, and again for what they steer, with how many weren't logged. [`src/test/fast_moves.calx`](../../src/test/fast_moves.calx) checks both.

**Why:** the player did nothing wrong, and gets no further than with the same moves sent on time ([D3038](../../docs/decisions/D3038.md)).

With `rig-gate`, both are as in vanilla. The cases name what a probe would check.
