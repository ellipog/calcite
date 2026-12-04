**Your card:** CAL-744 ("Match vanilla's advancement positions in end-pearl") on the Acta board aaen-studios/calcite. Read it and its comment with get_task first. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

In short: vanilla lays out each advancement tab with `TreeNodePosition.run` in `AdvancementTree.repositionNodes`, walking each node's children in `ReferenceOpenHashSet` (identity-hash) order. Calcite (`src/world/advancements.calx`) walks them in insertion order and says vanilla's order changes from run to run. But vanilla, run fresh five times by the rig, sent the same positions each time, and four of them differ from Calcite's in `end-pearl`.

1. Confirm that vanilla's positions are the same from run to run: start the vanilla server two or three times (the rig's vanilla setup, or the adapter at `oracle/vanilla-adapter`, built with `calx oracle/adapter.calx`), and get each displayed advancement's x and y after load (for example from the `update_advancements` packets a session records, or by having the adapter dump `DisplayInfo` after `ServerAdvancementManager` loads).
2. If they're stable, make Calcite give vanilla's positions for vanilla's own advancements: take the layout from vanilla as generated data, as Calcite's other generated tables are (see `generated/` and how its tables are made and checked), and keep `TreeNodePosition`'s own walk for trees a data pack changes, saying in a comment what can't match there and why. If they aren't stable, say so with the runs, and make the rig treat the `y` that varies as vanilla's own variation, as it does for other things vanilla varies (see `rig/runner/differences.calx`), with a decisions row's reasoning in your reply.
3. Correct the header comment in `advancements.calx`.

Check with the `end-pearl` session and the other sessions that send advancement tabs (grep the sessions list for advancement and story sessions), in one batch.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-744-advancement-positions`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- Rig sessions: `RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh <tag> <your checkout> <commit> <session>...`, with tags from 1560 to 1579 only. Results land in `done<tag>.txt` and `sess<tag>-<session>.txt` in that folder. The rig is busy: put everything you need in one batch. A batch builds from your checkout, so don't edit or check out other commits there while it runs; work in a second worktree of your own if you need to. Run it in the background and keep working while it waits.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its row when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle. Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, each with the message `WIP CAL-744: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results and the batch's results (match or differ, per session);
- whether vanilla's positions were stable, with the runs;
- one decision row for the card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-744](https://acta.aaenz.no/aaen-studios/calcite#CAL-744)) | why, citing vanilla, ending with the evidence and the rig batch | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
