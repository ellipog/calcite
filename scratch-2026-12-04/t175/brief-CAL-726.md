**Your card:** CAL-726 ("Throw as vanilla's file fixer does when a level.dat Player's fixer throws") on the Acta board aaen-studios/calcite. Read it with get_task first: it gives one input and vanilla's answer for it, and says what else to check. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

The CAL-722 child found it while making a level.dat `Player` that isn't a compound fail as vanilla's does (on main, `player_uuid` in `src/storage/filefix.calx`, cases in `cases/filefix/`). It checked its answers through the vanilla adapter (`oracle/vanilla-adapter`, built with `calx oracle/adapter.calx`): the `filefix` probe's cases are in `cases/filefix/gen.calx` and `generated.json`, vanilla's answers are in `expected/26.3/filefix.json`, and `calx rig/runner/rig.calx score --probe filefix` scores Calcite. Read rig/README.md on probes and on how vanilla's answers are recorded.

Then:
1. Find where vanilla's lines and exception come from for the card's input (the 8 `mergeToMap` errors and the cast), and for every other way a player fix or a level.dat fix fails in DataFixerUpper (in Calcite, each place `r.throws` is set, and `read_level`'s path). Record vanilla's answer for each through the adapter.
2. Make Calcite give the same lines and the same failure, leaving the world as vanilla leaves it. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add each as a `filefix` case, with its generated entry and vanilla's hash as the probe's tooling makes them, and add a unit test where one fits.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-726-player-fix-throws`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft, and DataFixerUpper's classes are in the jars the adapter build fetches. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- `calx rig/runner/rig.calx score --probe filefix` must pass every case, and `calx rig/runner/rig.calx check --probe filefix --variants all` must repeat.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its row when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle (the adapter). Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.
- You need no rig session batch for this card.

**Commits.** Commit as you go, one commit per cause, each with the message `WIP CAL-726: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results;
- each failing input you checked: vanilla's answer, and whether Calcite now matches it (with the case name and test);
- one decision row for the card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-726](https://acta.aaenz.no/aaen-studios/calcite#CAL-726)) | why, citing vanilla, ending with the evidence | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla.
