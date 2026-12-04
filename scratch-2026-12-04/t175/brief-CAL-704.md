**Your card:** CAL-704 ("Run the experimental redstone wire evaluator where redstone_experiments is on") on the Acta board aaen-studios/calcite. Read it with get_task first. Move the card to in_progress (assignee Elliot) and keep one progress comment on it. The audit's row for it is row 1 of C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/audit2/blocks-n-z.md.

In a world with the `redstone_experiments` feature flag, vanilla 26.3 runs `ExperimentalRedstoneWireEvaluator` in place of `DefaultRedstoneWireEvaluator`, with `Orientation`, `ExperimentalRedstoneUtils.initialOrientation` and the neighbour updates that carry an orientation. Calcite runs the default redstone everywhere, so it never draws `Orientation.random(level.getRandom())`, and the level random drifts from vanilla's. Read the code that decides between the two (`RedStoneWireBlock`, `RedstoneWireEvaluator`, `Level.updateNeighborsAt` with an `Orientation`, `CollectingNeighborUpdater`), and every block whose behaviour changes with the flag. Look for the call sites passing `ExperimentalRedstoneUtils.initialOrientation` (pistons, observers, repeaters, comparators, buttons, levers, doors, rails and others), and match each one.

Then:
1. Make Calcite do what vanilla does where the flag is on, and keep the default path as it is where it's off. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
2. Add unit tests in src/test/ that show it (the existing tests show the style).
3. Add a rig session for a world with `redstone_experiments` on, if none exists, running wire, a piston, an observer, a repeater and a comparator, and register it as rig/README.md says. Run it, and the existing redstone sessions, through the batch script below. They must match vanilla.

If part of it needs something Calx lacks, finish the rest and report it. If it turns out much larger than one card, finish a coherent part (the wire evaluator and the orientation draws first) and report what's left.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-704-experimental-redstone`.

Your rig tag range is 1420 to 1439.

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
