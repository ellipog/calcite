---
name: rig-runs-out-of-memory
description: "when many batches run, rig sessions fail from lack of memory; a session with no play line, or a sudden flood of \"only Calcite sends it\", is that, not a parity difference"
metadata:
  node_type: memory
  type: project
  originSessionId: de672e2a-5ffc-43f3-8e62-9cacdc6a30bb
  modified: 2026-12-03T20:31:13.027Z
---

On 2026-12-03, with six batches running after T3 restarts, the PC had about 7 GB of 48 GB free. Batches failed in three ways:
- the agent build: `agent build failed`, javac "insufficient memory", with `hs_err_pid*.log` and `replay_pid*.log` left in the worktree root;
- Calcite's release build in each session: `LLVM ERROR: out of memory`, and the `done` line has no play result. clang leaves `<hash>-<hex>.c/.sh` reproducers in `%TEMP%`, about 4 MB each, named in the sess file;
- vanilla's JVM mid-session: `vanilla: <s>: N chunks` with no "left at game time", vanilla's draws stop ("vanilla nothing"), and a flood of "only Calcite sends it". An `hs_err` log is in `build/rig/sessions/<s>/vanilla/`.

**Why:** these look like regressions, but they come from the shared PC's load.

**How to apply:** before trusting a difference, grep the sess file for "out of memory" and "exited with status", and check that both servers say "left at game time". Re-run that session alone. Delete the crash logs and reproducers your own batch left, by the exact paths. See [[start-batches-with-batch-sh]] and [[killed-background-loops-keep-running]].
