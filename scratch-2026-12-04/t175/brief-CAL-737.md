**Your cards:** CAL-737, CAL-738, CAL-739, CAL-740 and CAL-741 on the Acta board aaen-studios/calcite. Read each with get_task first; each says what vanilla does, where Calcite differs, and an input that shows it. Move each to in_progress (assignee Elliot) as you start it and keep one progress comment per card.

The CAL-726 child found them while making the file fixer throw as vanilla's does when a singleplayer's or level.dat's data fix throws. That work is on main now or about to be (`datafix.fixes`' `Upgrade` with `Logged` and `Threw`, `storage/filefix.calx`, `cases/filefix/gen.calx`, `test/filefix.calx`, `test/java_uuid.calx`); build on it as it is. If `git log origin/main` doesn't show "CAL-726" yet when you start, branch from origin/main all the same and cherry-pick nothing: tell me, and keep to the cards that don't need it (CAL-737, CAL-738, CAL-741) until it lands, then rebase.

How answers are checked: through the vanilla adapter (`oracle/vanilla-adapter`, built with `calx oracle/adapter.calx`). The `filefix` probe's cases are in `cases/filefix/gen.calx` and `generated.json`, the `datafix` probe's in `cases/datafix/`, vanilla's answers in `expected/26.3/*.json`, and `calx rig/runner/rig.calx score --probe filefix` scores Calcite. Read rig/README.md on probes and on how vanilla's answers are recorded. CAL-738's text filter answers may need a unit test against vanilla's Gson messages instead of a probe; check what vanilla's `ServerTextFilter` gets from `JsonParser.parseString` / `GsonHelper.parse` for each input, through the adapter or a small Java check run against the server jar, and say which.

For each card:
1. Find vanilla's lines and exception for the card's input and for every other input that reaches the same code.
2. Make Calcite give the same lines and the same failure. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add each as a probe case with vanilla's answer as the tooling records it, and a unit test where one fits.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-737-datafix-follow-ups`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft, and DataFixerUpper's classes are in the jars the adapter build fetches. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- `calx rig/runner/rig.calx score --probe filefix` and `--probe datafix` must pass every case, and `check --probe <probe> --variants all` must repeat.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its rows when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle (the adapter, or a check run against vanilla's jar). Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.
- You need no rig session batch for these cards. If CAL-739 changes what a player's login does on a world the rig plays, say which sessions should run, and I'll run them.

**Commits.** Commit as you go, one commit per card or cause, each with the message `WIP CAL-7NN: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results;
- for each card, each input you checked: vanilla's answer, and whether Calcite now matches it (with the case name and test);
- one decision row per card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-7NN](https://acta.aaenz.no/aaen-studios/calcite#CAL-7NN)) | why, citing vanilla, ending with the evidence | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
