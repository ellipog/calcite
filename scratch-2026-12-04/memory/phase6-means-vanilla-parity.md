---
name: phase6-means-vanilla-parity
description: "Calcite's simulation (Phase 6) is done only when it matches vanilla basically 100% with no missing features; performance work comes after"
metadata:
  node_type: memory
  type: project
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-12-03T10:40:00.521Z
---

Elliot, 2026-11-30: "simulation is good enough when functionality matches vanilla basically 100%. aka not having any missing features etc. then after that we will work on performance".

**Why:** closing the Phase 6 cards isn't enough. The code had 140 `Unimplemented` paths and several sim cards with no project, and my report read as if Calcite matched vanilla.

**How to apply:** treat every `Unimplemented` path, every unported vanilla feature and every known rig mismatch as Phase 6 work with a card. Never report Phase 6 as done while any of those are open. Perf cards (CAL-101, 152, 169, 479) wait until parity is reached; ask before starting them. See [[land-small-and-often]].

2026-12-03 ~11:45, Elliot narrowed it: Phase 6 is the functionality part only. Finish the parity/sim cards, the bugs, CAL-505, CAL-520's audit, CAL-521/529/530 coverage, then the gate CAL-29, then STOP with a final report and pick up no new work (Elliot takes manual control). Out of scope: perf cards CAL-101, CAL-152 (parked), CAL-169, CAL-479, CAL-664, and CAL-540 (management TLS). Rig cards CAL-669/673/677 only if they clearly speed up the functional cards. Gaps the audit or coverage finds get cards and are done as part of it; say in the report if that adds a lot.

2026-11-30, later: two more gate steps (D1161). G6.4 is a second gap audit (CAL-520) once docs/parity/ is empty: fresh agents, a slice none had before, no old rows shown, and another round if one finds a lot. G6.5 is rig coverage (CAL-521): map which vanilla behaviour each area's sessions actually run, including areas called done (scoreboard, raids, advancement triggers), write sessions for the gaps, and fix what they show. Perf waits for G6.3 to G6.5.
