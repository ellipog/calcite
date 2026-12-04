---
name: rig-tags-get-reused
description: Rig batch TAG ranges given to one agent get used by others too; check t175 for done/sess/slot<TAG> before each batch
metadata:
  node_type: memory
  type: project
  originSessionId: 3384e271-2a63-4d9e-adfb-7cc26ecd28ac
  modified: 2026-12-03T18:46:27.408Z
---

On 2026-12-03 the CAL-505/613 agent was given TAGs 960–979, but other agents' batches had already written done/sess/slot files for 960–965, 968–970 and 972–976 (other commits in their `start` lines). Reusing a TAG would overwrite their results or mix them with yours.

**Why:** ranges handed out to parallel agents overlap, and nothing in batch.sh reserves a TAG.

**How to apply:** before each batch, `ls .../t175 | grep -cE "^(done|sess|slot)<TAG>[.-]"` must print 0; take free TAGs from the top of the range and say in the reply which were already taken. All 6 slots can also stay busy for over an hour, so give the batch the 2-hour background limit. Related: [[start-batches-with-batch-sh]], [[killed-background-loops-keep-running]].
