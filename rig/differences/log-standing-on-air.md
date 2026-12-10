---
title: Support-block resends do not log "standing on air"
kind: bug
cases:
  - log:standing-on-air
---

# Support-block resends do not log "standing on air"

**Vanilla:** `ServerGamePacketListenerImpl.forceSendPlayerSupportBlocks` logs `Player <name> standing on air - force-sending blocks below` at `INFO` level every 200 ticks (10 seconds) whenever a client reports `onGround` while the server's `verticalCollisionBelow` is false. In 26.3 and 26.4 this frequently triggers false positives during normal play ([MC-311474](https://bugs.mojang.com/browse/MC-311474)), spamming server consoles and `logs/latest.log`.

**Calcite:** still force-sends the support blocks and their block-entity updates on the exact same condition and 200-tick cooldown, preserving ghost-block recovery and packet parity with vanilla, but omits the noisy `INFO` log line ([CAL-1539](https://acta.aaenz.no/aaen-studios/calcite#CAL-1539)). [`src/test/cal_1539.calx`](../../src/test/cal_1539.calx) checks that the packets are still sent while no `standing on air` line is logged.

**Why:** the log line is harmless spam from an open Mojang bug (Spigot hides it to debug in SPIGOT-8156) and clutters hosting panel consoles and logs. No gameplay or protocol behavior depends on logging it.

No rig probe compares server log files yet, so `log:standing-on-air` names the case one would have.
