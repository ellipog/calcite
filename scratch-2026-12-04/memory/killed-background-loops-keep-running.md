---
name: killed-background-loops-keep-running
description: A background bash task stopped by its time limit or TaskStop leaves its child script loops (runat_*.sh) running on Windows, and a T3 restart kills them
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-12-03T18:45:39.662Z
---

When a background Bash task hits its time limit or is stopped with TaskStop, only the top shell dies. A `bash runat_agent.sh ...` it started keeps going through its sessions in that worktree. A batch queued "after" it then runs in the same worktree at the same time: checkouts change under the running loop, and `calcite.exe` can't be rebuilt.

**Why:** On 2026-11-29, batch 402 was killed at the 30-minute default limit, its loop kept running, and the requeued batches 404, 406 and 407 collided with it in wt-run2 (406 failed, 402's late results came from mixed commits).

**How to apply:** Start rig batches with `timeout: 7200000`, never the default. If one is stopped anyway, list the processes (`Get-CimInstance Win32_Process` filtered on `runat_` or the worktree's path) and `taskkill /PID <loop bash> /T /F` the loop and its parent shell before queuing anything in that worktree. Results from a loop that ran on past the checkout of another commit aren't trustworthy.

The surviving shells include a chain script that runs several `batch.sh` calls in turn, not just the loop, and Git Bash's `ps -ef` doesn't show any of them. On 2026-12-03 (CAL-683) a stopped chain script went on to start its next batch while a requeued copy of that batch ran too, so two batch 903s overlapped in one worktree. Find survivors with `Get-CimInstance Win32_Process` only, and follow each `ParentProcessId` up to the chain script.

The same goes for a `batch.sh` still waiting for a slot. On 2026-12-03 (CAL-709/706), batch 1121 sat two hours in the slot loop while all six slots were busy, so the 7200000 limit stopped it. Its loop survived invisibly, got a slot five minutes later, and a requeued 1121 ran beside it in the same checkout. When slots may be full, launch the batch with `nohup bash batch.sh ... > log 2>&1 < /dev/null & disown` (Git Bash has no `setsid`) and wait in a separate background task on `all done TAG` in `doneTAG.txt`. That waiting task can be restarted safely.

A T3 server restart is different: it kills a batch started as a plain background task, loop and all. On 2026-12-03 (CAL-697) batch 1041 died after 32 of 37 sessions when T3 restarted. Its done file just stops, with no `all done` line. Rerun only the missing sessions under a new tag, launched with nohup as above.
