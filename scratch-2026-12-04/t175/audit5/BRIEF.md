# Second gap audit, round 4 (CAL-520): brief for each auditor

Calcite is a Minecraft Java Edition server written from scratch in Calx (a strict language, `.calx` files). Its goal for this phase is to behave exactly like vanilla 26.3's server: same packets, same random draws, same order of work in a tick, same saves. You compare one slice of vanilla's source against Calcite's code and list what Calcite lacks or does differently.

## Where things are

- Vanilla 26.3, decompiled Java: `C:\Users\Ellio\Documents\GitHub\mc-server\calcite\oracle\decompiled\26.3\net\minecraft\`
- Calcite at current main, read-only: `C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\wt-audit5\` (`src/` holds the server; `src/server/network.calx` is the big server file, `src/world/` the simulation, `src/worldgen/`, `src/storage/`, `src/command/`, `src/datafix/`).
- Calcite's recorded decisions: `wt-audit5\docs\decisions.md`. A row there that says a difference is deliberate (for example D29, chunk decoration order) means it isn't a gap.

Don't open `wt-audit5\docs\parity\`, nor the earlier rounds' tables in `...\t175\audit2\`, `...\t175\audit3\` and `...\t175\audit4\`. The audit is meant to be independent of what was found before.

## What to do

1. Go through your slice of vanilla, class by class. For each behaviour that matters to a server (what it sends, what it saves, what it draws from a random, what it changes in the world, the order things happen in a tick), find where Calcite does it. Calcite names vanilla's classes and methods in its comments (`` `LivingEntity.hurtServer` ``), so grep `wt-audit5\src` for the method or class name first.
2. Report a gap only with evidence: you found Calcite's code for it and it differs, or you searched for it (say what you searched for) and it isn't there. Calcite reports some unfinished paths with `unimplemented(...)` or "Calcite can't ... yet"; each of those in your slice is a gap.
3. Calcite comments that say something is missing ("Calcite doesn't ... yet", "not in Calcite yet") can be stale. Check the code before reporting one as a gap, and list stale comments you find under the table.
4. Skip: client-only code (rendering, sounds the client makes alone, screens), JVM-only features (JMX, JFR, native transport), performance, and anything a `docs/decisions.md` row calls deliberate.
5. Don't edit anything in `wt-audit5` or anywhere else except your output file. Don't run builds or the rig.

## Output

Write your findings to `C:\Users\Ellio\Documents\GitHub\mc-server\calcite\build\scratch\d533\t175\audit5\<slice-name>.md` as a Markdown table, one row per gap, most important first:

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |

Keep each cell short and specific: name the field, packet, draw or order that differs. Under the table, list the vanilla classes you went through and those you didn't get to, so a next round can pick them up.

Finish with a one-paragraph summary in your reply: how many gaps, the biggest ones, and what you didn't cover. Your reply is all the parent sees, apart from the file.

## Round 4

Your slice is code the first three rounds didn't reach, or only skimmed; the list you're given names the classes. Gaps found before are on cards and most are fixed on main now, so report what you find against `wt-audit5` as it is. A gap you find may still be known; report it anyway, and the parent sorts that out.
