---
name: no-shell-cwd-in-kept-sessions
description: "A shell whose cwd is inside build/rig/sessions/<session>/ locks it; the next --keep batch fails with \"system error 32\""
metadata:
  node_type: memory
  type: feedback
  originSessionId: 3384e271-2a63-4d9e-adfb-7cc26ecd28ac
  modified: 2026-12-03T18:46:23.193Z
---

Never leave the Bash tool's working directory inside a kept rig session folder (`<checkout>/build/rig/sessions/<session>/vanilla` or `calcite`). On 2026-12-03 batch 977 of debug-views reported only `sessions: .../debug-views/vanilla: system error 32` (a Windows sharing violation): the rig couldn't replace the folder because the session's own shell had `cd`'d into it to read the packets.

**Why:** Windows won't remove a directory that a process uses as its cwd, and the Bash tool keeps a successful `cd` for the next call.

**How to apply:** read kept packets by absolute path (`F=<checkout>/build/rig/sessions/.../x.jsonl; grep ... "$F"`), not after a bare `cd`; before starting a batch, check `pwd` is outside build/rig. Related: [[start-batches-with-batch-sh]], [[rig-tags-get-reused]].
