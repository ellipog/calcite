---
title: Random ticks and precipitation differ between opted-in split worlds and WHOLE
kind: feature
cases:
  - world:split-random-ticks
---

# Random ticks and precipitation differ between opted-in split worlds and WHOLE

**Vanilla:** The dimension ticks chunks in order using its level and block-position
random streams. Later chunks see terrain effects from earlier chunks.

**Calcite:** WHOLE keeps that behavior. With `--live-region-actors` and multiple
owners in a dimension, eligible chunks use streams seeded by world, dimension,
tick, and owner. An unsupported state does not exclude a chunk. At the first
unsupported hit, the worker records the position, state, and consumed
block-position draw, then stops that owner's turn. After the successful worker
prefixes publish in owner order, the coordinator replays the recorded position
through the ordinary random-tick step against live terrain. It then finishes
that owner's chunk and remaining chunks with the same streams. Later hits can
observe a replayed hit's edits, including changes to which sections tick, so
the worker does not run them speculatively. These continuations run in owner
and hit order. Chunks without an owned halo and failed trials still run on the
coordinator after the continuations. Plugins and RNG tapes keep the serial path.

**Why:** [D2486](../../docs/decisions.md) uses lent state as allowed by D52.
Different draws and publication order can change terrain and later events,
including packets and saved chunks. The same layout stays byte-identical across
worker counts and replay (D21). The `src/rig/live_bot_gate.calx` harness compares
the raw packets and saved files.
