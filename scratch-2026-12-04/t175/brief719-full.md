**Your cards:** CAL-719 ("Match structure-origin's spawning chunk order at tick 41") and CAL-693 ("Make a player's arrival chunks entity-ticking before the next tick, as vanilla's wait between ticks does"), on the Acta board aaen-studios/calcite. Read both with get_task first: they hold the evidence (sessions, batches, tick numbers, ticket counts). Move each to in_progress, assignee Elliot, when you start it, and keep one progress comment per card.

Both are about the chunk system's order and timing: which chunks are spawn candidates and in what order (`DistanceManager.getSpawnCandidateChunks`, a fastutil `Long2ObjectOpenHashMap` key set in hash order, then `Util.shuffle`), and which chunks are entity-ticking `Ready` by the start of a tick (vanilla's `managedBlock` in `waitUntilNextTick` keeps running main-thread chunk tasks between ticks: the player ticket throttler's releases and full promotions). They may share a cause, so look at CAL-719 first: it's smaller.

Useful:
- fastutil 8.5.18's jar is at oracle/work/libraries/it/unimi/dsi/fastutil/8.5.18/fastutil-8.5.18.jar and a JDK at /c/Users/Ellio/tools/jdk-25.0.5+8, if you need fastutil's real iteration order as an oracle for a test (Java only as an oracle, never as a script language). `src/java/` has Calcite's copies of fastutil maps (`long_set`, `object_set`, `uuid_int_map` among them): reuse their hashing.
- The vanilla agent (oracle/vanilla-adapter) can trace more of vanilla's side if the tapes and tickets.txt aren't enough; its `Trace` class writes `tickets.txt`.
- Sessions: `structure-origin` for CAL-719; `nether-water`, `nether-water-roof` and `tp-dimension` for CAL-693.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main, a branch per card (`cal-719-...`, `cal-693-...`), or one branch named for both if the fix is shared. If CAL-693 turns out too big to finish well, finish CAL-719, then write on CAL-693 exactly what you found and stop there.

Your rig tag range is 1160 to 1179.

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
- for each card: the cause, what you changed (with the vanilla methods), the test that shows it, and the rig batches with their results (play line per session);
- a decision row per card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-N](https://acta.aaenz.no/aaen-studios/calcite#CAL-N)) | why, citing vanilla, ending "Rig: ..." | Phase 6 |`), in your reply;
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
