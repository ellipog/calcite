**Your card:** CAL-665 ("Share adventure predicates' kept tests for loot, macros, item modify, split stacks, arrow pickups and edited block entities") on the Acta board aaen-studios/calcite. Read it with get_task first, and D1409 in docs/decisions.md (CAL-612), which it builds on. Move it to in_progress (assignee Elliot) and keep one progress comment on it.

Vanilla's `AdventureModePredicate` keeps the last test it ran (`lastCheckedBlock` and its result) on the predicate object, so which stacks share that object decides when a `can_break`/`can_place_on` predicate with `nbt` is tested again. The card lists six cases where Calcite's sharing differs from vanilla's. For each:
1. Find in vanilla's code which object a stack holds and when a new one is made.
2. Make Calcite's kept tests shared and made the same way. Comments say what vanilla does in plain words, name vanilla's method and cite the card. Match the surrounding code's style.
3. Add a unit test, and cover function `give` and loot in the `adventure-checks` session, as the card says, so vanilla and Calcite are compared on it.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-665-adventure-kept-tests`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- Rig sessions: `RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh <tag> <your checkout> <commit> <session>...`, with tags from 1520 to 1539 only. Results land in `done<tag>.txt` and `sess<tag>-<session>.txt` in that folder. The rig is busy: run one batch with every session your change touches (`adventure-checks` and the other adventure, loot, macro and item modify sessions), not many small ones. A batch builds from your checkout, so don't edit or check out other commits there while it runs; work in a second worktree of your own if you need to. Run it in the background and keep working while it waits.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its row when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle. Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, one commit per case, each with the message `WIP CAL-665: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results and the batch's results (match or differ, per session);
- each of the six cases: fixed (with its test or session), or left (and why);
- one decision row for the card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-665](https://acta.aaenz.no/aaen-studios/calcite#CAL-665)) | why, citing vanilla, ending with the evidence and the rig batch | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
