**Your card:** CAL-710 ("Fix the sculk, vault and structure block gaps the second audit's round 2 found") on the Acta board aaen-studios/calcite. Read it with get_task first. Each subtask is a gap CAL-520's second audit found. The full table, with vanilla's and Calcite's lines for each gap, is in C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/audit3/redstone-2.md. Move the card to in_progress (assignee Elliot), tick each subtask as you close it, and keep one progress comment on it.

For each gap:
1. Check it's still missing on origin/main. Other cards may have closed it.
2. Make Calcite do what vanilla does. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add or extend a unit test in src/test/ that shows it (the existing tests show the style).
4. Run the rig sessions that reach it, through the batch script below. Look for existing sessions in rig/README.md and rig/runner/session_configs.calx.

If a gap needs something Calx lacks, or has no meaning outside the JVM, leave it and say why. If one turns out large, finish the rest first and report it.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-710-sculk-vault-structure`.

Your rig tag range is 1400 to 1419.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. Read it for every change: the goal is Calcite doing exactly what vanilla does, down to the order of random draws, packets and game events. docs/parity/README.md explains the parity files.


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
- one line per gap: closed (with the vanilla method and the test that shows it), already done, partly closed (what's left), or left (why);
- the rig batches you ran, with each session's play line;
- one decision row for the card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-N](https://acta.aaenz.no/aaen-studios/calcite#CAL-N)) | why, citing vanilla, ending "Rig: ..." | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla but isn't one of your rows.

**Running the rig.** The rig plays the same scripted session against vanilla and against Calcite and compares the packets, the level random draws ("tapes") and the saves. Run it only through the batch script, which shares the PC's rig slots with other work and caches vanilla's side:

    RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh TAG <your checkout> <commit> SESSION...

For flags, such as `--keep`, which keeps the session folders after a run, use `batchf.sh TAG <checkout> <commit> "FLAGS" SESSION...` from the same folder.

- **TAG** is a number from the range you were given, a new one each run.
- **Commit everything first.** The batch checks out `<commit>` in your checkout, so uncommitted work is lost.
- **Results:**
  - one line per session in `.../t175/done<TAG>.txt`;
  - each session's full report in `.../t175/sess<TAG>-<session>.txt`;
  - the session folders, with --keep, in `<your checkout>/build/rig/sessions/<session>/{vanilla,calcite}/`: the packets (`<session>.jsonl`), the tape (`tape.txt`), the tickets (`tickets.txt`), entities, goals and logs.
- **While a batch runs in your checkout, don't edit files there.** It builds from the checkout.
- A batch takes 5–30 minutes. Do other work, such as reading code, while it runs, and don't poll it in a tight loop.
- Session names are configs in rig/runner/sessions.calx (`--config NAME`).
- Vanilla's side of `fuzz-*` sessions and a few others varies from run to run (`VARIES` in rig/runner/vanilla_cache.calx). Run those twice before trusting a difference.
