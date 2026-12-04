**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Your checkout starts at the commit given above. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. Read it for every change: the goal is Calcite doing exactly what vanilla does, down to the order of random draws, packets and game events. docs/parity/README.md explains the parity files.


**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`; `calx test` finds no tests in them).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`, which type-checks every test file. Its output must have no `: error:` lines.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- Run the rig only through the batch script below, never rig/runner/sessions.calx directly.
- Add a rig session only if no existing one shows the behaviour; register it in src/rig/session.calx's known names, rig/runner/sessions.calx, rig/runner/session_configs.calx and the count in rig/runner/tests/test_sessions.calx.
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its row when the work lands.
- No AI attribution anywhere.
- Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, one commit per cause, each with the message `WIP CAL-NNN: <what it does, in plain words>`. Keep them on a new local branch named after the card (given above).

**Reply with:**
- the branch and its last SHA;
- the check results;
- for each card: the cause, what you changed (with the vanilla methods), the test that shows it, and the rig batches with their results (play line per session);
- a decision row per card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-N](https://acta.aaenz.no/aaen-studios/calcite#CAL-N)) | why, citing vanilla, ending "Rig: ..." | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla but isn't one of your rows.
