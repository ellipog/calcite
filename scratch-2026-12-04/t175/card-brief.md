You're fixing vanilla-parity gaps in Calcite, a Minecraft 26.3 server written in Calx. Calx is strict; its docs are at C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Put `/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows` on PATH for `calx`.

Repo: C:\Users\Ellio\Documents\GitHub\mc-server\calcite. Read CLAUDE.md, src/README.md and rig/README.md first. Vanilla's decompiled source is at oracle/decompiled/26.3/net/minecraft.

## Setup

For each card:
1. Read it on the Acta board aaen-studios/calcite with get_task. It has the evidence: the session, the batch, and what differs.
2. Rig output is in C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/:
   - `sessNNN-NAME.txt` is a comparison.
   - `doneNNN.txt` is a batch summary.
   - Recorded packets and traces are under `wt-*/build/rig/sessions/NAME/{vanilla,calcite}/`.
3. Make one worktree per card, from origin/main: `git fetch origin`, then `git worktree add .claude/worktrees/cal-NNN -b cal-NNN-short-name origin/main` in the repo. If a branch for the card already exists (`git branch --list 'cal-NNN*'`), use it.
4. Move the card to in_progress, assigned to Elliot.

## The work

- Find vanilla's behaviour in the decompiled source and make Calcite match it.
- Add a unit test where src/test/ covers that area.
- If the card needs a new or changed rig session, register it in all four places:
  - src/rig/session.calx known scenario names
  - rig/runner/sessions.calx other_scenarios
  - rig/runner/session_configs.calx
  - the count in rig/runner/tests/test_sessions.calx
- Check with `calx check src/calcite.calx`, `calx check rig/runner/sessions.calx`, `calx test rig/runner/tests/test_sessions.calx`, and the relevant unit tests (`calx src/test/run.calx -- <names>`).
- Commit on the card's branch, as WIP is fine. Don't push.
- Write the decision row in `rowNNN.txt` at the worktree root, in docs/decisions.md's format: `| DNUM | 2026-12-01 | what | why, citing vanilla's classes | Phase 6 |`. Leave it uncommitted.
- Keep one progress comment on the card with what you found and the commit.

## Rules

- Do NOT run rig sessions (`rig/runner/sessions.calx`). The coordinator queues them; you can read old output.
- Never use Python; scratch scripts go in Calx. Never run an interpreter via stdin.
- Never use git stash.
- Check any delete command's exact path first, and delete only what you created.
- No AI attribution in commits or comments.
- If Calx is missing something, file it on the Acta board aaen-studios/clx (assignee Elliot), work around it, and carry on.
- If a card turns out to be large or blocked, comment why on it, move on, and say so in your report.

## Report

One block per card:
- the cause, and what you changed
- the branch, worktree and commit SHA
- the sessions to run, existing configs in rig/runner/session_configs.calx
- anything left over
