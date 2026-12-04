**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: https://calxlang.com/llms.txt and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does, down to the order of random draws, packets and game events. Read CLAUDE.md, docs/decisions.md's last rows (the row format) and the comments around the code you change.

**Your card(s)** come from a second gap audit. Each card's description lists its gaps, and the audit file it names (in C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\audit2\) has the full table: vanilla's method, what Calcite does differently, Calcite's file:line and the evidence. Read the card on Acta (board aaen-studios/calcite) and the audit file first.

**Start.** In your checkout: `git fetch origin`, then `git checkout -b <branch given below> origin/main`.

**For each gap (subtask):**
1. Check it's real on this commit: read vanilla's code and Calcite's. The auditor can be wrong. If it isn't a gap, say why and tick it off.
2. Make the change as vanilla does it. Comments say what vanilla does in plain words, name vanilla's method and cite the card (CAL-NNN). Match the surrounding code's style.
3. Add or extend a unit test in src/test/ where the behaviour can be shown there (the existing tests show the style). Where it can't, say which rig session shows it.
4. Commit: one commit per gap or per small group of related gaps, message `WIP CAL-NNN: <what it does, in plain words>`.
5. Tick the subtask on the card.

Do the small gaps first. If a gap turns out to need far more than its size says, or something Calx lacks (a std module, a language feature), leave it, say why, and go on. Don't build a missing Calx piece. Don't redo work another open card covers (search_tasks first when in doubt).

**Checks.** Put C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows first on PATH.
- `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- The unit tests you touched: `calx src/test/<file>.calx` (each `main` ends by printing `ok`).
- `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`: its output must have no `: error:` lines.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rig.** Read C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\brief-rig.md. Use only the tags in your range. Pick the existing sessions that exercise the code you changed (rig/README.md has a paragraph per session; grep rig/runner/session_configs.calx). Run them on your last commit, and run the same sessions on the origin/main commit you started from as a base (as a separate tag, in the same checkout before you start editing or after you've committed everything). A session that differs on both is not yours; one that matched on the base and differs on yours is. Don't add sessions.

**Rules.**
- Don't push or merge. Don't touch docs/decisions.md; put a decision row per card in your final message instead: `| DNNNN | 2026-12-03 | <what changed> ([CAL-NNN](https://acta.aaenz.no/aaen-studios/calcite#CAL-NNN)) | <why, naming vanilla's classes and methods, ending "Rig: <sessions that match>."> | Phase 6 |`.
- On the card: assignee Elliot; one progress comment kept up to date with edit_comment; don't move it to done or review.
- No git stash (WIP commits). No AI attribution anywhere (commits, comments, cards).
- No Python: any helper script is Calx, written to a file and run with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created. Don't touch other worktrees or other batches' files in t175.
- Don't wait idle while a batch runs: work on the next gap in your head and in reading, but don't edit your checkout until the batch ends (it builds from the checkout).

**Reply with:**
- the branch and its last SHA, and the base commit;
- the check results;
- one line per gap: fixed (vanilla method, and the test or session that shows it), not a gap (why), or left (why);
- each session's result on your commit and on the base;
- the decision row(s);
- anything you noticed that looks wrong against vanilla but isn't on your card.
