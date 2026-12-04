**Your cards:** CAL-729 ("Set a neutral mob's target from angry_at as it loads") and CAL-728 ("Track a riding player as a passenger for those who see them") on the Acta board aaen-studios/calcite. Read both with get_task first. Move each to in_progress (assignee Elliot) as you start it and keep one progress comment per card.

The CAL-708 child found both. CAL-708 itself is still being worked on in another checkout (its steps in `select` and `polar-anger` keep clear of these two gaps for now); don't wait for it.

**CAL-729.** Vanilla's `NeutralMob.readPersistentAngerSaveData` calls `setTarget(EntityReference.getLivingEntity(angry_at, level))` as the mob loads. Notes from my look at it:
- `EntityReference.getEntity(level, LivingEntity.class)` goes through `level.getEntityInAnyDimension`, so the target may be in another level, and must be a `LivingEntity` (a player, a mob or an armor stand) not removed.
- `Mob.setTarget` takes it through `asValidTarget` (no creative or spectator player, and the species' own `canAttack`), and the species' `setTarget` overrides run (`Enderman`, `ZombifiedPiglin`, and any other neutral mob's). In Calcite these are `set_target`/`target_to`/`target_from` in `world/mob.calx`.
- The mob being loaded isn't in its level yet, so an entity loaded in the same chunk after it, or in the same `loadEntitiesRecursive` batch, isn't found. Check that against vanilla's chunk entity load.
- Every network path that loads a mob goes through `loaded_mob`/`loaded_mob_turned` and `mob_after_load` in `server/network.calx`; each caller knows its level. A mob's target that is another mob is kept through its `prey` list (`prey_near` in `world/entities.calx` adds its current target). Calcite's targets are entity IDs, which are unique across levels; say what you do for a target in another level and why.
Cover each neutral mob that reads `angry_at` (grep `uuid_of(tag, "angry_at")` in `world/mob.calx`).

**CAL-728.** `tracked_body` in `server/network.calx` builds a player's body for their tracker without its `vehicle`, so `Tracker.run` never takes its passenger branch for a riding player. Make it vanilla's `ServerEntity.sendChanges` for a player that rides, gets off, and sleeps after riding, as the card describes.

To see each in the rig, add steps or a session that shows it (CAL-729: a golem summoned with `angry_at` set to a cow already loaded, as the card says; CAL-728: a player riding a minecart into a bed), so vanilla and Calcite are compared on it.

You get a worktree of your own: run `git fetch origin` there and branch from origin/main as `cal-729-anger-target-on-load`.

Read CLAUDE.md, src/README.md and rig/README.md first.

**Setting.** Calcite is a Minecraft Java 26.3 server written in Calx. Calx docs: calxlang.com, and C:\Users\Ellio\Documents\GitHub\mc-server\calx\docs. Vanilla's decompiled source is at C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft. The goal is Calcite doing exactly what vanilla does.

**Checks.** Use the calx at C:\Users\Ellio\Documents\GitHub\mc-server\calx\build\compiler\windows (put it first on PATH).
- Run the unit tests you touched with `calx src/test/<file>.calx` (each has a `main` that ends by printing `ok`).
- Run `calx check src/calcite.calx` and `calx check src/rig/session.calx`.
- Run `bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/checkall.sh <your checkout>`. Its output must have no `: error:` lines.
- Rig sessions: `RIG_SLOTS=6 bash C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh <tag> <your checkout> <commit> <session>...`, with tags from 1480 to 1499 only. Results land in `done<tag>.txt` and `sess<tag>-<session>.txt` in that folder. The rig is busy: run one batch with everything you need, not many small ones. A batch builds from your checkout, so don't edit or check out other commits there while it runs; work in a second worktree of your own if you need to. Run it in the background and keep working while it waits.
- Calx is strict (no unused names, no shadowing, no implicit conversions). Follow each checker error's suggested fix.

**Rules.**
- No git stash.
- Don't push.
- Don't touch docs/decisions.md; I add its rows when the work lands.
- No AI attribution anywhere.
- Java is allowed only as the vanilla oracle. Don't use Python. Write any helper script in Calx, to a file, and run it with `calx file.calx`. Never feed a script to an interpreter through stdin.
- Before any delete, check the target is an absolute path you created.

**Commits.** Commit as you go, one commit per cause, each with the message `WIP CAL-72N: <what it does, in plain words>`, on the local branch named above.

**Reply with:**
- the branch and its last SHA;
- the check results and each batch's results (match or differ, per session);
- one decision row per card for docs/decisions.md, in its format (`| DNNNN | 2026-12-03 | what ([CAL-72N](https://acta.aaenz.no/aaen-studios/calcite#CAL-72N)) | why, citing vanilla, ending with the evidence and the rig batch | Phase 6 |`), in your reply;
- anything you noticed along the way that looks wrong against vanilla, filed as a todo card assigned to Elliot in project "Phase 6: Simulation", with its URL.
