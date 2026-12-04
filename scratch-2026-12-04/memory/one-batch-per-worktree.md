---
name: one-batch-per-worktree
description: Never queue two rig batches into the same worktree; batchq checks out its commit and a second batch switches it under the first
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-12-04T06:31:12.264Z
---

Never queue a second rig batch (batchq.sh) into a worktree that already has one queued or running, even a one-session re-run. Each batch checks out its own commit in that worktree, so the second switches the tree under the first and the first's later sessions run the wrong commit (2026-12-04: stack 13's batch 1632 ran half its sessions on 263a92c5 because a duel re-run 1630 was queued in wt-land1275; the new sessions failed with "what's the scenario").

**Why:** results from a mixed checkout look like real differences or missing sessions and cost a full re-run.

**How to apply:** for bisects and re-runs, use a worktree with no batch queued (make a fresh detached one under t175 if needed), and check `done<TAG>.txt`'s start line names the commit you meant. See [[no-edits-while-sessions-build]] and [[rig-tags-get-reused]].
