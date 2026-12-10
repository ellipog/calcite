---
title: Crashes recover players and quarantine broken chunks or entities
kind: feature
cases:
  - crash:guard-recovery
---

# Crashes recover players and quarantine broken chunks or entities

**Vanilla:** an uncaught error on the tick thread stops the server, writes a JVM `CrashReport` (including a thread dump, `Level stats`, and Java details), and disconnects every player. A `kill -9` or out-of-memory kill loses everything since the last autosave and chunk saves, which can duplicate or drop items moved into containers. `ChunkMap.handleChunkLoadFailure` overwrites a chunk whose read throws with newly generated terrain, and an exception in `ThreadedLevelLightEngine.runUpdate` skips `scheduled.set(false)`, wedging that dimension's lighting permanently.

**Calcite:** handles failures for safety and uptime instead:

- **Crash guard and rescue journal (`CAL-1039` to `CAL-1043`):** with `crash-guard` and `crash-keep-players` (on by default on Linux and macOS), the supervisor holds connected players across a crash, returns them to configuration, hands them to the restarted server, and replays the rescue journal (`rescue/<level>/`, every 5 ticks) so at most 0.3 seconds of play is lost without item duplication.
- **Crash reports and quarantine (`CAL-1038`, `CAL-1044`, `CAL-1045`):** a dedicated crash keeper writes crash reports with vanilla's category structure and a Calx stack trace (without JVM thread dumps, Java details, or live world fields the crashed thread was mutating). After a crash the crashed thread's state is not saved over disk; the offending entity, block entity, or chunk is quarantined in `calcite-quarantine.json` (`quarantine list` / `release`), and the server restarts.
- **Chunk read quarantine (`CAL-1046`):** a chunk read that panics (a Calcite bug, not a damaged file) has its raw bytes copied to `debug/quarantine/<dimension>/<x>.<z>.chunk` and is served as a generated chunk without overwriting the original on disk. Genuinely corrupt streams still regenerate as vanilla does.
- **Panic isolation and light recovery (`CAL-1046`, `CAL-1050`):** Calx does not unwind exceptions, so Calcite isolates panics with `std.panic.isolate` in chunk reading/encoding/generation, packet coding, command parsing, and light steps. When a light step panics, Calcite discards that light engine and relights loaded chunks cleanly instead of leaving lighting permanently stuck.

**Why:** keeping players connected, preserving chunk bytes on bugs, and recovering lighting are strictly safer for live servers than losing worlds or halting on recoverable faults.

`src/rig/crash_guard.calx` verifies crash recovery directly; `crash:guard-recovery` names the case for the scoreboard registry.
