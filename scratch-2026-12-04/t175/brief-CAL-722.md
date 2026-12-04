**Your card:** CAL-722 ("Throw as vanilla's file fixer does for a level.dat Player that isn't a compound") on the Acta board aaen-studios/calcite. Read it with get_task first: it gives vanilla's answer for `Player:5` and says what else to check. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

The CAL-688 child found it: `storage/filefix.calx`'s `player_uuid` fails with `Unimplemented: a level.dat Player that isn't a compound, which vanilla's file fixer upgrades`, so the `filefix` probe answers `unimplemented`. Vanilla's `LevelDatToSavedDataFileFix.extractPlayerDataToFile` runs `DataFixTypes.PLAYER.update` on it, DataFixerUpper logs the failed read and hands back the tag as it was, and the write to the nil UUID's file then throws. That child checked its answers through the vanilla adapter (`oracle/vanilla-adapter`, built with `calx oracle/adapter.calx`), with the `filefix` probe's cases in `cases/filefix/` and vanilla's expected answers in `expected/26.3/filefix.json`. Read rig/README.md on probes and how vanilla's answers are recorded.

Then:
1. Record vanilla's answer for each kind of non-compound `Player` tag: a number, a string, a list, an empty list, a byte array and the other tag types. Note each one's log lines, what it throws and what it leaves on disk.
2. Make Calcite give the same lines and the same failure, leaving the world as vanilla leaves it. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add each as a `filefix` case, with its generated entry and vanilla's expected answer as the probe's tooling makes them, and add a unit test where one fits.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-722-level-dat-player-tag`.

Your rig tag range is 1440 to 1459. You likely need no session batch; the `filefix` probe and the unit tests are the evidence.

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
