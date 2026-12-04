You're fixing vanilla-parity gaps in Calcite, a Minecraft 26.3 server written in Calx. Calx is a strict language; its docs are at C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Put `/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows` on PATH for `calx`.

Read CLAUDE.md, src/README.md and rig/README.md in your worktree first. Vanilla's decompiled source is at oracle/decompiled/26.3/net/minecraft. Use the main checkout, C:\Users\Ellio\Documents\GitHub\mc-server\calcite, if your worktree doesn't have it.

## Background

A full rig baseline of every session at main bf0b4ca7 ran as batches 560–565. It ran with D1169's bot-ack gate, so differences from a bot action landing a tick apart are gone: don't explain a difference as "timing" without proof.

Each session's results are in C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/:
- `sess56N-NAME.txt` is the comparison.
- `done56N.txt` is the batch summary.
- The recorded packets, entity traces, tickets and tapes are in that folder's `wt-*/build/rig/sessions/NAME/{vanilla,calcite}/`. The runner is named on the first line of the matching `q56N.log`, or found by `ls -d wt-*/build/rig/sessions/NAME`.
- Older runs of the same session are in other `sess*-NAME.txt` and `done*.txt` files there, for history.

Main has moved on since bf0b4ca7: D1170 (CAL-502 blending), D1171 (CAL-491 projectile block hits) and D1172 (CAL-74 file upgrades). Check whether one of those already explains a difference.

## Your job

For each session in your group:
1. Find the cause.
2. Check the Acta board aaen-studios/calcite (list_tasks / search_tasks) for a card that already covers it:
   - If a card exists, add the case to it as a comment.
   - If no card exists and the cause is a Calcite gap, fix it.
   - If the fix is large, create a card (assignee Elliot, project "Phase 6: Simulation", label sim, `public` unset) and fix it if you can.
3. If a difference comes from the session or the rig rather than Calcite, fix that: a nondeterministic world, an unseeded vanilla random, or a session doing something both servers can't do the same way.

## Rules

- Work on a branch from origin/main named after your group (given below). Make WIP commits and don't push.
- Do NOT run rig sessions (`rig/runner/sessions.calx`); the coordinator queues them. You can:
  - read session output;
  - run `calx check src/calcite.calx`;
  - run unit tests (`calx src/test/run.calx -- <names>`);
  - run probes.
- Write decision rows in rowGROUP.txt at the worktree root, one per fix, in docs/decisions.md's format: `| DNUM | 2026-12-01 | ... | Phase 6 |`.
- Never use Python; write scratch scripts in Calx. Don't run interpreters via stdin.
- Check any delete command's exact path first, and delete only what you created.
- No AI attribution in commits.
- If Calx is missing something, file it on Acta board aaen-studios/clx.

## Report back

- Each session's cause and what you did.
- The commit SHA to batch.
- The sessions to run: your group plus anything your change touches.
- Cards created or commented.
- Anything left.
