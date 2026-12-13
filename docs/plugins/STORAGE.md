---
title: World Storage Provider Contract
description: Phase 7 requirements for plugin world storage providers (P7.13f): pinned selection, crash recovery, lossless section deltas, bounded off-tick I/O, and the production and optional work that follows.
---

# World Storage Provider Contract (`P7.13f`)

Status: design only (`D2280`, [CAL-1715](https://acta.aaenz.no/aaen-studios/calcite#CAL-1715)). Nothing on this page is implemented, and no part of it is a passed gate. It splits world storage out of the worldgen and dynamic worlds provider (`P7.13c`, [CAL-1567](https://acta.aaenz.no/aaen-studios/calcite#CAL-1567)) in the [plugin host design](DESIGN.md) (`D2274`).

| Level | Card | Needed for |
| --- | --- | --- |
| P0: pinned providers and crash recovery | [CAL-1716](https://acta.aaenz.no/aaen-studios/calcite#CAL-1716) | Phase 7, gate G7.9 |
| P1: lossless section deltas and bounded I/O | [CAL-1717](https://acta.aaenz.no/aaen-studios/calcite#CAL-1717) | Phase 7, gate G7.9 |
| P2: conversion, maintenance and profiling | [CAL-1718](https://acta.aaenz.no/aaen-studios/calcite#CAL-1718) | Recommending a provider for production. Not a gate |
| P3: snapshots and copy-on-write clones | [CAL-1719](https://acta.aaenz.no/aaen-studios/calcite#CAL-1719) | Optional. Not a gate, not required of any backend |

## 1. What exists today

- **Default storage.** Chunks, entities and POIs are Anvil region files under each dimension's folder (`region/`, `entities/`, `poi/`), read and written by `storage.region` and `storage.regions` in vanilla's write order (D165, D166).
- **Rescue journal.** `storage.rescue` writes every chunk changed in play to a synced batch before its region file is written. A level's IO thread writes a chunk only after `ChunkGate` (`src/server/chunk_jobs.calx`) says a later batch is durable. Recovery runs on every start, before the world is read.
- **ABI 1.0.** `plugins/api/v1/calcite_v1.toml` declares a `chunk_storage` provider (exclusive, `dynamic_worlds` feature, `worldgen` scope) with three ops. `load` and `save` take only a chunk's X and Z and the whole chunk NBT as Anvil saves it, and `flush` makes earlier saves durable. `world_create` takes a `storage` setting of `anvil`, `memory` or a plugin's target.
- **Not routed.** `provider_claim` in `src/plugin/host.calx` accepts only the permissions and worldgen providers and returns `unsupported` for `chunk_storage`. The host does not implement `world_create`, so it returns `unsupported` too.

The 1.0 ops cannot tell two worlds with the same coordinates apart, carry no entity or POI records, have no delete, presence or scan, and give a missing chunk and an unreadable one the same empty answer. The `worldgen` scope is stateless and seeded per chunk and stage, which suits generation but not open files, handles or ordered writes.

## 2. Compatibility

- The 1.0 ops keep their meaning, and none gains a required argument. A backend that implements only whole-NBT `load`, `save` and `flush` stays valid.
- Everything below is added under D35: appended functions, ops, statuses and features with a later `since`, which a provider opts into and the host offers. The host never assumes an extension the provider did not accept.
- Anvil stays the default and is unchanged. A world without a storage provider is written byte for byte as it is now.
- No runtime or ABI change comes with this page. Each extension's schema entries land with the card that implements it, through `calx tools/gen_plugin_abi.calx`.

## 3. P0: pinned providers and crash recovery (CAL-1716)

**Storage context.** The host and provider negotiate a dedicated off-tick storage context, separate from the `worldgen` scope. A storage instance lives from open to close: open, then load, save, delete, presence, scan and flush, then drain and close. Calls never run on the tick, and results enter the tick as recorded inputs at the same cut a finished Anvil load would (D21), so `--replay` never calls the provider.

**Identity.** Every record is keyed by world, dimension, record kind and chunk coordinates. The world and dimension are stable names saved with the world, never runtime handles. The record kinds are chunk, entities and POI, matching the three region folders. Two worlds with the same coordinates never share a key.

**Selection.** Storage is chosen explicitly per world: in configuration for ordinary worlds and by `world_create`'s `storage` setting for dynamic ones. The world records the provider's ID and format version the first time it is written. On a later start:

- a world pinned to a provider that is missing, disabled, faulted or reports another format does not open, with a translated error;
- the host never falls back to Anvil, regenerates chunks, or fails over to another provider, and changing a world's provider is a conversion (P2), not a setting.

**Records.** Chunk, entity and POI records go through the provider, including empty and deleted ones: an entity chunk with no entities and a removed POI section are tombstones, not missing keys. Presence checks and the structure-start reads generation makes on chunks that are not loaded go through it too.

**Order and revisions.**

- Calls for one key complete in the order the host issued them. Calls for different keys may run in parallel.
- A read sees the host's own earlier writes to that key, durable or not.
- Each save carries the revision it replaces. A provider rejects a save whose base revision is stale, and the host keeps the record dirty and saves it again from current state.
- A record whose save failed, or that changed again while a save was in flight, stays dirty until a save of its newest state succeeds.
- A redelivered save of a revision already stored has no further effect.

**Results.** Each load or save result is one of:

- absent: the key was never stored. This is benign, and the chunk generates as it would under Anvil;
- corrupt: stored bytes do not read. The chunk is not generated over, the error is logged and shown to OPs, and the record stays as stored;
- transient: the call may succeed if repeated. The host retries with backoff, and the record stays dirty;
- permanent: the provider cannot serve the key. Saves stop reporting done, and OPs are alerted. Nothing falls back.

**Crash and journal sequencing.** The rescue journal keeps its role for provider worlds:

1. A record changed in play goes into a journal batch, synced, before the provider receives it, as `ChunkGate` holds Anvil writes now.
2. The provider's successful `flush` reports the highest journal sequence it covers. Journal records at or below it may then be dropped, and none above it.
3. Recovery opens the pinned provider first, then replays the journal's newer records into it through the same ordered save path. Revisions make replay idempotent.
4. A world whose provider cannot open at recovery is left as it is, and the journal is kept.

A save is reported done only after the provider's flush is durable and fenced against the journal.

**Lifecycle.** World unload, plugin reload and hot restart drain the storage instance: no new calls, in-flight calls complete or fail, a final flush, then close. One process and one instance write a world at a time. In a hot restart the parent drains and closes before the child opens. A reload opens the new instance only after the old one is closed.

**Ephemeral storage.** `memory` storage and providers that declare themselves ephemeral are never journaled and never reported as durable. Their worlds are gone after a stop. A provider is not described as persistent until its recovery tests pass.

**Tests (P0).** Crash cuts between each step of a save across player, chunk, entity and POI changes; redelivered and failed flushes; a provider absent at start and reconnecting; two worlds with identical coordinates; Anvil parity with no provider; ephemeral worlds; deterministic `--replay`; and native and WASM providers with the same results.

## 4. P1: lossless section deltas and bounded I/O (CAL-1717)

**Negotiation.** A provider may accept section loads and delta saves. One that does not keeps the whole-NBT path. Both paths store the same chunk.

**Lossless sections.** A section record keeps everything `storage.chunk`'s `SectionData` and `ChunkData` hold:

- block states, and biomes in both forms: the final section's 4,096 per-block cells (`world.biome_palette`, `BIOME_ENTRIES`) and the proto-chunk `noise_biomes`, 4 by 4 by 4 (64 cells), present between `minecraft:noise_biomes` and `minecraft:features`. The worldgen `ChunkSection` layout carries only the 64 cells, so it is not the storage format;
- palettes by namespaced ID, as Anvil's are, so a stored section reads the same after registries change, custom entries included (D2277);
- block and sky light, block and fluid ticks, block entities, heightmaps, structure starts and references, generation status, post-processing, blending and upgrade data, and fields Calcite does not read, kept as opaque bytes.

**Deltas.** A delta save names the chunk's base and new revisions and carries only:

- changed sections;
- chunk-level fields changed without any section change (metadata-only edits, such as inhabited time or ticks);
- clear masks for sections or fields to remove.

A rejected base revision makes the host send a full snapshot of the chunk instead. On the negotiated path the host builds no whole-chunk NBT for a save.

**Bounded I/O.** The storage context offers, for the provider's own store only:

- scoped random and vectored reads and writes, through handles that are closed at drain;
- sync, and locks held only within the context;
- batches, with limits the host sets on outstanding requests and bytes per provider, and cancellation;
- bounded queues: when full, the host holds back saves and keeps records dirty. It never drops a record or stalls the tick.

Memory mapping is not part of the contract. A host may use it where the platform allows, but WASM providers and some systems copy, and observable results are the same either way. Native and WASM providers share all semantics on this page.

**Tests (P1).** A single-block edit and a metadata-only edit round-trip through deltas. Stale acknowledgements and out-of-order workers are rejected and recovered by snapshot. Final and proto biome sections round-trip unchanged. Each test measures bytes encoded, copied and written, and write amplification, with the rescue journal's records counted alongside the provider's writes. Wall time is reported, not used as the pass condition.

## 5. Gate G7.9

G7.9 in [`docs/PLAN.md`](../PLAN.md) stays unchecked until P0 and P1 pass together on one build:

- Anvil parity with no storage provider, and identical results from native and WASM providers;
- crash recovery through the rescue journal for chunk, entity, POI and player changes;
- a missing or mismatched pinned provider stops that world, with no fallback, regeneration or failover;
- a single-block save on the negotiated delta path builds no whole-chunk NBT, measured across the provider's write and the journal record. A journal that still writes the whole chunk fails it.

No speedup is promised by this gate.

## 6. After the gate

**P2 (CAL-1718), before recommending a provider for production.** Bounded scans and inspection. Offline conversion between Anvil and a provider, in both directions, under the world lock, into a separate destination, with the source kept, every stream checked for equivalence, mismatches reported, interrupted runs resumed safely, and an explicit cutover that changes the world's pin. Compaction and space reuse run off the tick within a budget, never inside a flush. Counters for backed-up bytes, queue pressure, latency percentiles, write amplification, cache, retries and flush and maintenance time. Round-trip, interruption and recovery tests with native and WASM backends, documented limits and translated operator messages.

**P3 (CAL-1719), optional.** Negotiated snapshots, incremental backup, isolated template clones, read-only mounts and verified rollback, taken at consistent checkpoints: the point a full save's flush is fenced against the journal. A chunk-store snapshot holds chunks, entities and POIs only. A full world backup also needs `level.dat`, players, saved data and `plugins-data/`. A backend may decline every P3 capability.

## 7. Order

1. P0, with Anvil unchanged and only explicit opt-in worlds using a provider.
2. P1 on top of P0. Whole-NBT backends stay valid.
3. G7.9 evidence on one build.
4. P2, then a production recommendation.

P3 may follow P0 at any point.
