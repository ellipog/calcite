---
title: Chunk generation scheduling saves fewer intermediate and unused spawn-search chunks
kind: performance
cases:
  - world:generation-pipeline-saves
---

# Chunk generation scheduling saves fewer intermediate and unused spawn-search chunks

**Vanilla:** `ChunkMap` drives each chunk step-by-step through `ChunkPyramid.GENERATION_PYRAMID` and saves every intermediate `ProtoChunk` at whatever status it reached when the server stops. During `setInitialSpawn`, `PlayerSpawnFinder.getSpawnPosInChunk` loads each tried chunk of the spiral full on the server thread and saves it with its generated mobs. Stopping a fresh `--demo` world of seed 536 immediately after startup saves 552 chunks across partial statuses (`full`, `initialize_light`, `terrain`, `biomes`, `structure_starts`).

**Calcite:** schedules generation jobs in cells, parks in-progress chunks on stop ([D215](../../docs/decisions.md), [D683](../../docs/decisions.md)), and loads only the chunk where spawn is found ([D685](../../docs/decisions.md), [D1378](../../docs/decisions.md), `CAL-557`). Every generated full chunk matches vanilla block-for-block, except where a neighbour's features overlap it and the two were asked for in another order than vanilla's ticket levels give (`CAL-2018`). The chosen spawn position matches vanilla, and the disk holds fewer partial intermediate chunks.

**Why:** cell-based scheduling and avoiding redundant full loads during spawn search give much higher generation throughput and lower I/O without changing the spawn location, or any full chunk but where the ask order above differs.

No rig probe asserts exact intermediate `ProtoChunk` file counts on immediate stop, so `world:generation-pipeline-saves` names the case one would have.
