---
name: no-edits-while-sessions-build
description: "rig sessions rebuild calcite.exe from the worktree at each session's start, so never edit src/ in a worktree while a session batch runs from it"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a1a674fd-6b9f-47f9-89e9-393cf3ba201d
  modified: 2026-12-02T08:27:05.906Z
---

`rig/runner/sessions.calx` runs `calx build --release src/calcite.calx` at the start of every session, from the worktree as it is then. Editing `src/` in that worktree while a batch is queued makes later sessions build the half-done edit and fail ("no play line") or test the wrong code.

**Why:** on 2026-12-02 (CAL-495 landing) three sessions of a 22-session batch failed to build because of an uncompiled edit made mid-batch, and had to be rerun.

**How to apply:** while a batch runs, write edits in a separate scratch copy or as a patch file (`git diff > x.patch`, then `git checkout --` the files), and apply them only after the batch ends. Related: [[killed-background-loops-keep-running]].
