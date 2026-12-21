---
title: Chunk generation scheduling saves fewer intermediate and unused spawn-search chunks
kind: performance
cases:
  - world:generation-pipeline-saves
---

# Chunk generation scheduling saves fewer intermediate and unused spawn-search chunks

**Vanilla:** `ChunkMap` drives each chunk step-by-step through `ChunkPyramid.GENERATION_PYRAMID` and saves every intermediate `ProtoChunk` at whatever status it reached when the server stops. During `setInitialSpawn`, `PlayerSpawnFinder.getSpawnPosInChunk` loads each tried chunk of the spiral full on the server thread and saves it with its generated mobs. Stopping a fresh `--demo` world of seed 536 immediately after startup saves 552 chunks across partial statuses (`full`, `initialize_light`, `terrain`, `biomes`, `structure_starts`).

**Calcite:** schedules generation jobs in cells, parks in-progress chunks on stop ([D215](../../docs/decisions.md), [D683](../../docs/decisions.md)), and loads only the chunk where spawn is found ([D685](../../docs/decisions.md), [D1378](../../docs/decisions.md), `CAL-557`). The chosen spawn position matches vanilla, and the disk holds fewer partial intermediate chunks.

Every generated full chunk matches vanilla block-for-block, except in two places where the order chunks are decorated in decides the blocks:

- **Neighbouring chunks whose features overlap.** Calcite hands chunks out by ticket level and decorates each one's neighbours in vanilla's order ([D2335](../../docs/decisions.md), `CAL-2018`). Which of two chunks at one level vanilla decorates first is its worker threads' timing ([D688](../../docs/decisions.md)), so two vanilla runs can differ there too.
- **Overlapping starts of one structure**, such as large ocean ruins, in a chunk Calcite decorates before vanilla would have saved it and read it back. Calcite places them in the order it first found them, where vanilla's order can change with that read ([D2126](../../docs/decisions.md)).

**Why:** cell-based scheduling and avoiding redundant full loads during spawn search give much higher generation throughput and lower I/O without changing the spawn location, or any full chunk but in those two places.

No rig probe asserts exact intermediate `ProtoChunk` file counts on immediate stop, so `world:generation-pipeline-saves` names the case one would have.
