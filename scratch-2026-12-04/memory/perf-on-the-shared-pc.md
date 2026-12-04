---
name: perf-on-the-shared-pc
description: "Calcite MSPT measurements on this PC need the rig paused, a Windows CPU sampler and quiet-minute numbers; pausing the rig doesn't make it idle"
metadata:
  node_type: memory
  type: project
  originSessionId: 09059c4f-58b2-4cfb-ae80-841b4205bd30
  modified: 2026-12-02T12:06:19.598Z
---

Wall-clock MSPT on this PC moves with whatever else runs. Elliot rejected numbers taken while the rig had the PC near 100% CPU as not comparable (2026-12-02, CAL-570). Even with the Phase 6 rig paused, other projects' sessions kept running: a Loom test suite with up to 38 calx processes, Rust builds, and `find /` searches. They pushed Windows to 50–92% CPU and doubled Calcite's tick times in those minutes.

**Why:** WSL guest CPU time counts host preemption, so the server thread's "CPU per tick" tracks wall time and can't separate out the load.

**How to apply:**
- Ask the Phase 6 thread to pause its runners. Don't pause them yourself.
- Sample Windows CPU every 5 s (build/cal570/cpusample.ps1 in the CAL-570 worktree, detached with `-Until`). Report each run's load, and also the stats over minutes under 25%.
- Interleave builds and add a reverse-order round.
- Background tool calls stop at 2 h, so split longer measurements into separate calls.
- A stopped WSL task can leave its processes running ([[killed-background-loops-keep-running]]). Check with `ps` in WSL afterwards.
