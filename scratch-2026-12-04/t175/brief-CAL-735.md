**Your card:** CAL-735 ("Match wither-death when its session runs to game time 823") on the Acta board aaen-studios/calcite. Read it with get_task first: it gives the batches where `wither-death` matches and differs, what differs first, and a kept session to study. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

The session leaves at game time 822 or 823 from run to run, on both servers alike, because of the bot's timing. Where it leaves at 823 Calcite differs from vanilla, so some wither behaviour differs when the steps fall a tick differently. The kept session with both sides' recordings is `C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\wt501\build\rig\sessions\wither-death` (batch 1462): each side's `wither-death.jsonl` (packets), `tape.txt`, draws and logs. Copy it somewhere of your own first, as that worktree is reused.

1. From the kept session, find the first tick where the two sides differ and what each did then (the wither's `NoGravity`, its turn against vanilla's move, its block breaking at tick 612, the End's chunk ticks starting at 651 against 642).
2. Read `WitherBoss` (`customServerAiStep`, `aiStep`, `destroyBlocksTick`, its goals) and `FlyingMoveControl` against Calcite's wither code (grep `WitherBoss` in `src/`), and find which step Calcite does a tick apart or in another order.
3. Make it vanilla's. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Add a unit test where one fits.
4. Show it in the rig: run `wither-death` several times (it varies with timing; put it in one batch with the wither sessions, and run that batch twice if one run leaves at 822), and say which game time each run left at and whether it matched.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-735-wither-death-timing`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- Rig sessions: `RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh <tag> <your checkout> <commit> <session>...`, with tags from 1540 to 1559 only. Results land in `done<tag>.txt` and `sess<tag>-<session>.txt` in that folder; add `--keep` as the fourth argument (before the sessions) to keep the session folders. The rig is busy: put everything you need in one batch. A batch builds from your checkout, so don't edit or check out other commits there while it runs; work in a second worktree of your own if you need to. Run it in the background and keep working while it waits.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its row when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle. Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, one commit per cause, each with the message `WIP CAL-735: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results and each batch's results (match or differ, and the game time each `wither-death` run left at);
- what differed and why;
- one decision row for the card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-735](https://acta.aaenz.no/aaen-studios/calcite#CAL-735)) | why, citing vanilla, ending with the evidence and the rig batch | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
