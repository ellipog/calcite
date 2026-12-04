**Your cards** are named in the message that sent you here, on the Acta board aaen-studios/calcite. Each lists gaps CAL-520's gap audit (round 3) found, each a subtask, and points at the audit's full table in `C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\audit4\`. Read each card with get_task first. Move each to in_progress (assignee Elliot) as you start it, tick each subtask as you finish it, and keep one progress comment per card.

The audit read main at 8fcd7982; line numbers may have moved since.

For each gap:
1. Read vanilla's code for it and confirm the gap is real on origin/main. If it isn't, say why and tick it with a note.
2. Make Calcite do what vanilla does. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add a unit test where one fits. Where the rig can show it, add steps to a session (or a new session) so vanilla and Calcite are compared on it.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main with the branch name the message gives.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- Rig sessions: `RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh <tag> <your checkout> <commit> <session>...`, with tags from the range the message gives only. Results land in `done<tag>.txt` and `sess<tag>-<session>.txt` in that folder. The rig is busy and a batch may wait an hour or more for a slot: run one batch with every session your change touches, not many small ones, and start it in the background with a long timeout (up to 2 hours); if the command is stopped at its time limit, the batch goes on, so wait for `all done <tag>` in its done file. A batch builds from your checkout, so don't edit or check out other commits there while it runs; work in a second worktree of your own if you need to.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its rows when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle. Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, one commit per gap, each with the message `WIP CAL-NNN: <what it does, in plain words>`, on your local branch.

**Reply with:**
- the branch and its last SHA;
- the check results and the batch's results (match or differ, per session);
- each gap: fixed (with its test or session), not a gap (and why), or left (and why);
- one decision row per card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-NNN](https://acta.aaenz.no/aaen-studios/calcite#CAL-NNN)) | why, citing vanilla, ending with the evidence and the rig batch | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
