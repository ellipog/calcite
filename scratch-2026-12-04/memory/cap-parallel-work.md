---
name: cap-parallel-work
description: "Elliot's PC ran out of memory with ~15 child agents plus 6 rig slots; 5 rig slots is right, keep building children few"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-12-03T21:29:34.011Z
---

On 2026-12-03 Elliot said "stop killing my pc, do a slight amount fewer things": with about 15 delegated children building and checking at once plus 6 rig slots, the PC had 3.6 GB free of 48 (19 calx, 2 lld-link at 5.4 GB, 26 claude) and a child crashed. Then: "you can use 5 rigs, 4 is too few 6 is just a bit too many".

That evening (about 22:40) Elliot raised C:\pagefile.sys to 32 GB initial and 64 GB max, so the commit limit went from about 64 GB to 79.7 GB, and it can grow to about 112 GB. Before that, the commit limit was what failed first: vanilla JVMs crashed, forks failed, and Calcite exited silently mid-session (CAL-723).

**Why:** every child runs its own calx checks and calcite.exe builds; each lld-link takes ~2.7 GB, and Elliot uses the same PC.

**How to apply:** 5 rig slots: `holdslots2.sh 6` in t175 holds slot 6 (children pass RIG_SLOTS=6). Run at most about 6 children that build at once, each doing one heavy step at a time, and start new ones only as others finish. See [[perf-on-the-shared-pc]] and [[start-batches-with-batch-sh]].
