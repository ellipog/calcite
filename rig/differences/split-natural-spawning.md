---
title: Natural spawning differs between opted-in split worlds and WHOLE
kind: feature
cases:
  - world:split-natural-spawning
---

# Natural spawning differs between opted-in split worlds and WHOLE

**Vanilla:** One dimension-wide spawn pass uses one random stream, and each
spawned mob is available to later chunks in that pass.

**Calcite:** WHOLE keeps that behavior. With `--live-region-actors` and a split
dimension, regions spawn over their own chunks in shuffled order, with their
own spawn random streams, IDs and seeds. Foreign biome charges and newly spawned
mobs become visible across regions at the barrier. Thundering ticks spawn
serially on the coordinator. Dimensions with a natural-spawning plugin provider installed also spawn serially on the coordinator.
The same layout is byte-identical across worker
counts (D21).

**Why:** [D2450](../../docs/decisions.md) permits parallel natural spawning in
the opt-in split layout. The resulting mobs can graze or grief in different
places, changing terrain and which chunks are saved. The two-capture
`src/rig/live_bot_gate.calx` harness compares these layouts.
