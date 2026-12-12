---
title: Chunk saves include pending light changes from earlier block edits
kind: bug
cases:
  - world:save-pending-light
---

**Vanilla:** In 26.4, `fill` followed by `save-all flush` in the same tick can save a
roof with the skylight from before it was placed, even with `isLightOn` set.

**Calcite:** Before taking a chunk's light snapshot for a save or unload, the light
worker runs any pending block checks. Later edits in the queue do not affect that
snapshot. The regression is `save_between_light_edits` in `src/test/level.calx`.

**Why:** A reload can otherwise trust stale light for the saved blocks (CAL-1658).
