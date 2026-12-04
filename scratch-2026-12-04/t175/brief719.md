**Your cards:** CAL-719 ("Match structure-origin's spawning chunk order at tick 41") and CAL-693 ("Make a player's arrival chunks entity-ticking before the next tick, as vanilla's wait between ticks does"), on the Acta board aaen-studios/calcite. Read both with get_task first: they hold the evidence (sessions, batches, tick numbers, ticket counts). Move each to in_progress, assignee Elliot, when you start it, and keep one progress comment per card.

Both are about the chunk system's order and timing: which chunks are spawn candidates and in what order (`DistanceManager.getSpawnCandidateChunks`, a fastutil `Long2ObjectOpenHashMap` key set in hash order, then `Util.shuffle`), and which chunks are entity-ticking `Ready` by the start of a tick (vanilla's `managedBlock` in `waitUntilNextTick` keeps running main-thread chunk tasks between ticks: the player ticket throttler's releases and full promotions). They may share a cause, so look at CAL-719 first: it's smaller.

Useful:
- fastutil 8.5.18's jar is at oracle/work/libraries/it/unimi/dsi/fastutil/8.5.18/fastutil-8.5.18.jar and a JDK at /c/Users/Ellio/tools/jdk-25.0.5+8, if you need fastutil's real iteration order as an oracle for a test (Java only as an oracle, never as a script language). `src/java/` has Calcite's copies of fastutil maps (`long_set`, `object_set`, `uuid_int_map` among them): reuse their hashing.
- The vanilla agent (oracle/vanilla-adapter) can trace more of vanilla's side if the tapes and tickets.txt aren't enough; its `Trace` class writes `tickets.txt`.
- Sessions: `structure-origin` for CAL-719; `nether-water`, `nether-water-roof` and `tp-dimension` for CAL-693.

Work in a worktree of your own from origin/main, on a branch per card (`cal-719-...`, `cal-693-...`), or one branch named for both if the fix is shared. If CAL-693 turns out too big to finish well, finish CAL-719, then write on CAL-693 exactly what you found and stop there.

Your rig tag range is 1160 to 1179.

