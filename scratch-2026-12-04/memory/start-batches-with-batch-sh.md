---
name: start-batches-with-batch-sh
description: "Start rig batches with t175/batch.sh (slots + cleanup + disk check) and RIG_SLOTS=6, not runat_agent.sh directly"
metadata:
  node_type: memory
  type: project
  originSessionId: 1cd5f23a-daac-46e8-a5ad-d597817a56fa
  modified: 2026-12-03T19:31:27.858Z
---

Since 2026-12-02, start rig batches with `RIG_SLOTS=6 bash build/scratch/d533/t175/batch.sh TAG WT COMMIT SESSIONS...`. Use `batchf.sh TAG WT COMMIT "FLAGS" SESSIONS...` to pass runner flags.

Before running runat_agent.sh, it:
- takes one of `RIG_SLOTS` slots, waiting for a free one. The script's default is 4, but 6 fit since builds are skipped (CAL-666): 4 batches measured 31% CPU on average, 61% at peak, with 21 GB of RAM free;
- runs `rig/runner/cleanup.calx` (CAL-668), logging to `cleanup.log`;
- waits while the disk has under 40 GiB free.

Batch numbers that open cards cite go in `t175/keep-batches.txt`, so cleanup keeps their output past 2 days.

**Why:** On 2026-12-02, 5–6 batches at once, each relinking Calcite per session, pushed the PC to 100% CPU with 5.7 GB of RAM free. The disk had filled before too (CAL-600).

**How to apply:**
- Never edit a .sh file that a running batch is executing: bash reads scripts as it goes. Write a new script instead.
- A runner with CAL-667 reads vanilla from the shared cache at `calcite/build/rig/vanilla-cache`. `--fresh-vanilla` records it anyway. Before 3340eaeb, `tools/repo.root()` found the main checkout from a worktree's own runner pass, which broke batch 716.
- A runner with CAL-670 records both sides at once. `--one-side-at-a-time` turns that off.
- A background bash wrapper is stopped at 30 minutes, but the batch under it keeps running. Wait on `done<TAG>.txt` with an until-loop given a long timeout.
- Free disk also drops from loom's test temp folders (LOO-586), not the rig.
- After a card lands, run `t175/landed.sh WT...` on the worktrees it used. Cards land squashed, so their WIP commits never reach origin/main, and cleanup only removes a worktree whose HEAD is on origin/main. `landed.sh` detaches each one onto origin/main, and cleanup removes it after an hour without writes. Then delete the card's local branches by hand.
- `rebase` a branch made on WIP commits with `--onto origin/main <last WIP base>`, or it replays the WIP commits that already landed squashed.
- Slots aren't a queue: each waiting batch polls every 30 s, and whichever looks first when one frees gets it. With a dozen children's batches waiting (2026-12-03), a landing batch can wait over an hour. To see who holds and who waits, read `/proc/<pid>/cmdline` for `slots/N/pid` and for every `batch*.sh` process. Run my own landing batches through `t175/batchq.sh` (same arguments as batchf.sh), which checks every 2 s and so gets the next free slot. Unlike batchp.sh, it also refuses a folder that isn't the top of its own worktree. Cleanup removes idle t175 worktrees but leaves their empty folders inside the main checkout's tree. On 2026-12-03 a batch queued on such a folder (wt614) nearly ran `git checkout --detach` in the main checkout. Check a t175 worktree still exists before reusing it. A batch that is still only waiting can be stopped and requeued: stop its task, then kill the `batchf.sh TAG` process, whose PID shows in no `slots/*/pid`.
- `done<TAG>.txt` saying "agent build failed", with `hs_err_pid*.log` and `replay_pid*.log` left in the checkout's root, means the JVM ran out of commit memory (javac building the oracle), not a code error. On 2026-12-03 evening only about 3 GB of 65 GB commit was free, and two builds in a row failed this way. Rerun under a new tag, delete the two logs, and check out your branch again, because runat_agent.sh leaves the checkout detached at the commit.
- Verify a landing with `t175/verifyq.sh WT`. It names its output files after the worktree, so two can run at once. verify-land.sh shares one set of files.
- See [[land-small-and-often]] and [[no-edits-while-sessions-build]].
