---
title: World Storage Provider Contract
description: Phase 7 requirements for plugin world storage providers (P7.13f): pinned selection, crash recovery, lossless section deltas, bounded off-tick I/O, and the production and optional work that follows.
---

# World Storage Provider Contract (`P7.13f`)

Status: P0's pinned providers and P1's section deltas are implemented for dynamic worlds, and gate G7.9 is still open (`D2280`, `D2281`, CAL-1715, CAL-1723). There is no setting that puts an ordinary world on a provider yet. The rest of P1's storage I/O (CAL-2448) and P2 aren't built. This page splits world storage out of the worldgen and dynamic worlds provider (`P7.13c`, CAL-1567) in the [plugin host design](DESIGN.md) (`D2274`).

| Level | Task | Needed for |
| --- | --- | --- |
| P0: pinned providers and crash recovery | CAL-1716 | Phase 7, gate G7.9 |
| P1: lossless section deltas and bounded I/O | CAL-1717 | Phase 7, gate G7.9 |
| P2: conversion, maintenance and profiling | CAL-1718 | Recommending a provider for production. Not a gate |
| P3: snapshots and copy-on-write clones | CAL-1719 | Optional. Not a gate, not required of any backend |

## 1. What exists today

- **Default storage.** Chunks, entities and POIs are Anvil region files under each dimension's folder (`region/`, `entities/`, `poi/`), read and written by `storage.region` and `storage.regions` in vanilla's write order (D165, D166).
- **Rescue journal.** `storage.rescue` writes every chunk changed in play to a synced batch before its region file is written. A level's IO thread writes a chunk only after `ChunkGate` (`src/server/chunk_jobs.calx`) says a later batch is durable. Recovery runs on every start, before the world is read.
- **Plugin storage.** A plugin offers a store with `storage_claim(target, format)` at load. `world_create` selects it by its target name, which pins the new world to the plugin's ID and format. Its calls run in the `storage` scope with a `StorageCtx`, and its files go through `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `storage_file_read_at`, `storage_file_write_at` and `storage_file_size`. The [reference](api/provider.md) gives each call.
- **ABI 1.0's `chunk_storage`.** The older ops, which can't be claimed: `provider_claim` returns `unsupported` for them. `plugins/api/v1/calcite_v1.toml` declares a `chunk_storage` provider (exclusive, `dynamic_worlds` feature, `worldgen` scope) with three ops. `load` and `save` take only a chunk's X and Z and the whole chunk NBT as Anvil saves it, and `flush` makes earlier saves durable. `world_create` takes a `storage` setting of `anvil`, `memory` or a plugin's target.
- **Record stores.** The chunk and entity IO threads read and write through `storage.store.RecordStore`, one per world, dimension and record kind, with Anvil behind it and its files unchanged (D2290). `StoreOwners` lets each world and dimension open once at a time. A store can also run a `StorageInstance` on a thread of its own, as a provider world's does. A hot restart's seal and a stop drain every kind's store, so an instance is flushed and closed before the new process has the world. An instance gets a batch split where it names a key twice, so a crash can leave it at a revision Anvil never shows (A1, B1, A2 leaving A1 and B1). Rescue recovery reads and writes chunk and entity records through each folder's store. Through a store other than the world's own region files it is restartable and reaches the journal's revision whatever revision a cut left, A1 included (D2306). The offline tools still use `RegionStorage` directly. A chunk or entity thread asked whether it has written what it was handed, as the journal asks after a full save before letting go of that save's records, has an instance flush first, and answers no if the flush fails, so that full save prunes none of the journal's chunk and entity records (CAL-1877). Anvil answers as before. A hot restart asks the same and seals the world only once every thread has said yes within the freeze's 30 seconds; a no, or no answer by then, fails the restart, naming the store, with the journal kept and nothing sealed, and the next restart or stop asks again (D2333). Each call to an instance, in play and in a stop's or hot restart's drain, is given up on after 30 seconds of wall time, and in recovery after 130 (D2580). That faults the instance for all three kinds: the call fails, an answer that comes late is never taken, and one error names the store and the call, from a server that fails to start too. Its saves stay dirty and the journal keeps them, so a stop keeps the journal, a hot restart fails and runs on without handing over the world, and recovery stops as `Retry`. Recovery lets go of the journal only after the instance's last flush and close have returned, and stops as `Retry` where they fail. Before its first call to a provider's store, recovery logs that it is recovering through it. Ordinary instances keep the faulted dimension held until the process ends (CAL-1886). An internal recoverable instance instead gives the service one bounded attempt to wait for the old call to return, close the old instance, and open and replay synced journal records into a replacement. It leaves the journal in place, rejects writes older than records already replayed, and refuses calls until restart if the attempt fails. Saves its provider refuses are held and tried again (Refused saves in section 3). Once the threads have answered about a full save, the next one lets go of exactly the journal records taken before that save's base, whatever their tick. A batch between ticks (a console command, a management call, a player leaving) or a tick while `/tick freeze` holds the time can record a chunk at that save's tick after the threads were asked, and that record stays (D2373, CAL-1976). A failed or timed-out provider load leaves the record unavailable rather than treating it as missing (CAL-2171).
- **World IDs.** `storage.store.WorldId` mints a provider world's ID and reads one back, and `storage.pin` writes and reads the pin record that keeps it (Identity in section 3). `StoreOwners.open_pinned` opens a provider world's stores under its ID, held by its folder, and refuses a copy of the world opened beside it. Dynamic worlds select a provider through `world_create` and the provider's storage claim. A world without a provider gets no storage pin.
- **No state between calls.** `src/plugin/isolation.calx` runs a native plugin's load with `Slots.start`, its registered callbacks with `Slots.run` and other calls with `Heap.run`. Each call's heap is reset when it returns. Only the registration handles frozen at load survive between calls, and Calx has no global variables, so outside a storage instance a native plugin has no mutable state that persists. A WASM plugin's global calls go to its global store, which keeps its linear memory. Its worldgen stages take a store from a pool for the chunk workers (`WasmStores`).

The 1.0 ops cannot tell two worlds with the same coordinates apart, carry no entity or POI records, have no delete, presence or scan, and give a missing chunk and an unreadable one the same empty answer. A failed read or write can only be a negative status, which counts as a fault toward auto-disable (D25). The `worldgen` scope is stateless and seeded per chunk and stage, which suits generation but not open files, handles or ordered writes.

## 2. Compatibility

- The 1.0 ops keep their meaning, and none gains a required argument. They can't open a pinned world.
- Everything below is added under D35: appended functions, ops, statuses and features with a later `since`, which a provider opts into and the host offers. The host never assumes an extension the provider did not accept.
- Anvil stays the default and is unchanged. A world without a storage provider is written byte for byte as it is now.
- Each extension's schema entries land with the task that implements it, through `calx tools/gen_plugin_abi.calx`.

## 3. P0: pinned providers and crash recovery (CAL-1716)

Plain level names keep their journal and recovery files in `rescue/<level>`.
For a level named by a path, the directory is `rescue-paths/<sha256>`, keyed by the exact
UTF-8 level name. This keeps that world's journals out of another world's recovery and archive
folders. On upgrade, startup moves the level's unfinished journals from the old location
before recovery and leaves other levels' journals and completed archives in place.

**Storage context.** The host and provider negotiate a dedicated off-tick storage context, separate from the `worldgen` scope. A storage instance lives from open to close: open, then load, save, delete, presence, scan and flush, then drain and close. Calls never run on the tick, and results enter the tick as recorded inputs at the same cut a finished Anvil load would (D21), so `--replay` never calls the provider. Each world and dimension has its own store, written by one instance at a time (Lifecycle below).

**Instance state.** An instance keeps its memory from open to close. Its calls do not reset it: a native provider runs in a persistent instance heap (`std.plugin.Instance`), not `Heap.run`, and a WASM provider in a store of its own. The SDK hands a `--safe-only` provider its state on each call, so it needs no `unsafe` code or globals. An instance may hold:

- the store handles described below, which the host owns and closes at drain and after a fault;
- caches and indexes of its own stored records;
- accepted saves it has not flushed yet.

It may not hold files, sockets, processes or threads of its own, since the host cannot close them when a call faults. Calls into one instance run one at a time. Nothing in instance memory is durable or carried over: after a stop, a crash, a fault, a reload or a hot restart, a new instance starts empty and rebuilds what it needs from its store. A fault in a storage call ends that instance. The host closes its handles, counts the fault (D25), opens a new instance and replays the outstanding journal batches into it, as recovery does (step 4 below), so accepted saves the old instance lost are delivered again. A load returns the newest accepted revision of its key, whatever the instance has cached. Instance state is never an input to the tick, and `--replay` opens no instance, so a cache, a lost queue or a rebuilt index cannot change a replay.

**Identity.** Every record is keyed by world, dimension, record kind and chunk coordinates. The world and dimension are names, never runtime handles. The record kinds are chunk, entities and POI, matching the three region folders. Two worlds with the same coordinates never share a key. Open gives the instance its world and dimension names and the pinned format version, and each call names its record kind and coordinates.

- **A provider world's name** is its world ID: 16 bytes from the system's secure random source, written as 32 lowercase hex digits, as a rescue attempt's ID is. Nothing else is one: not a UUID's text, other cases or other lengths. It is minted when the world first selects a provider and saved in the world's pin record, `storage/pin.txt` in the world's folder, beside the Overworld's store. A provider's ID never has a `.`, so the record can't be taken for a store. The record is text, each line ending in `\n`: `calcite storage pin`, `format=1`, `provider=<the provider's ID>`, `provider-format=<its format version>` and `world=<the ID>`. It is written beside its place as `pin.txt.part`, synced, then moved into place with its folder synced. A `.part` left by a crash is never read as a record, and the next first selection writes over it. Later starts read the record and never write it again. A record with no world ID, a malformed one, or any other bytes than those lines stops the world, with a translated line naming the record and saying to restore it from a backup. A minted ID is random, so a session recorded for `--replay` takes it from the world's folder or the recording, never from a fresh mint on replay.
- **An Anvil world's name** is its folder's name, the level name. Nothing is minted or written for it. It is not claimed stable: a renamed folder changes it, and a copy in another folder has another.
- **Copies.** `StoreOwners`, which lets each world and dimension open once at a time, and the rescue journal stay keyed by the world's folder. A copy of a provider world's folder carries its pin record, and so its ID, and the provider keys the world's records by that ID. So within one server, which opens every world through one `StoreOwners`, a world whose ID is already open for a world in another folder is refused, with a translated line naming both folders, until the other's stores are closed. The host can't see the same copy opened by another process or on another machine, so a provider whose records more than one process or machine can reach holds its own lock. Giving a copy its own ID when it is made is P3's (CAL-1719).

**Store.** The host places and opens each instance's store: a folder named for the provider's ID under `storage/` in the dimension's folder, beside `region/`, `entities/` and `poi/`, so a copy of the world folder carries it and the world lock covers it. Open gives the instance a handle to the store, never a path. The provider reads and writes only through that handle: whole reads and writes of named files, positional reads and writes, file size, rename, removal and sync, inside the store. `storage_current_handle` returns that handle on any storage call, so a provider need not keep it from open. A provider that keeps no files, such as an ephemeral one, ignores the store. A host path is not offered: it would reach past the provider's store, differ between a world and its copy, and mean nothing to a WASM provider.

**Positional I/O (D2310).** `storage_file_read_at` reads up to the requested length from a byte offset, returning fewer bytes at EOF and no bytes at or beyond it. `storage_file_write_at` creates a missing file, leaves bytes outside the written range unchanged and fills gaps with zeros. `storage_file_size` returns the file length in bytes. The existing store handle, relative-path and drain rules apply. The server keeps up to 32 of a store's files open between calls, so it doesn't notice another program replacing one while the world runs. Each positional transfer is capped at 16 MiB. A positional write is not atomic and is not durable until synced. The provider detects a torn record and reports it as `corrupt`; the rescue journal still redelivers unflushed saves.

**Selection.** Storage is chosen explicitly per world: by `world_create`'s `storage` setting for dynamic worlds, and in configuration for ordinary ones, which has no setting for it yet. `storage_claim` only offers a store under the claim's target name, which `world_create` then names for a world. A claim never moves a world onto a provider. An empty target or `*`, which other providers use for everything, is refused for storage, and so are the reserved names `anvil` and `memory`. If two plugins claim one target, a new world can't select it. Claim priority never changes the provider a world is pinned to. The world records the provider's ID and format version in its pin record, with its new world ID, the first time it selects one (Identity above). On a later start:

- a world pinned to a provider that is missing, disabled, faulted or reports another format does not open, with a translated error;
- the host never falls back to Anvil, regenerates chunks, or fails over to another provider, and changing a world's provider is a conversion (P2), not a setting.

**Records.** Chunk, entity and POI records go through the provider, including empty and deleted ones: an entity chunk with no entities and a removed POI section are tombstones, not missing keys. Presence checks and the structure-start reads generation makes on chunks that are not loaded go through it too.

**Deletion.** A delete stores a tombstone for its key, with a base and a new revision as a save has. The host sends one where vanilla clears a record from its region file: an entity chunk saved empty while it is not in the storage's known-empty set (`EntityStorage.storeEntities` adds it to `emptyChunks` and writes `IOWorker.STORE_EMPTY`, and `RegionFileStorage.write` calls `RegionFile.clear`), and a record that P2's tools remove. Vanilla rewrites chunk and POI records whole and never clears them in play. A tombstone loads as vanilla reads a cleared record: an entity chunk with no entities, and a chunk that generates as if absent. An empty or truncated save payload is never a delete. The provider rejects it, so a broken write cannot erase a chunk. P2 compaction reclaims a tombstone's space, not the delete.

**Order and revisions.**

- Calls for one key complete in the order the host issued them. Calls for different keys may run in parallel.
- A read sees the host's own earlier writes to that key, durable or not.
- Each save names its base (the revision it replaces, or absence for a first write) and new revision. The provider checks the base and applies the save atomically. Redelivery of an already stored revision has no further effect.
- The host takes the base from what the open instance last gave it or accepted, and loads the record first only where it doesn't know it, or for a section save of a chunk that has a record. A chunk that `presence` left out has no base till it's saved, so `presence` must list every chunk with a record. So a save, not a load before it, is what finds that something else changed a record since (D2606).
- A failed save or an edit made while a save is in flight leaves the record dirty. Only acceptance of its newest revision clears it, or the journal having it where the provider refused it (Refused saves below). The host ignores stale acknowledgements.

**Results.** The negotiated ops distinguish:

- present (load): the record, including a tombstone, and its revision;
- accepted (save): the revision the provider accepted. This is not a durability acknowledgement;
- conflict (save): the base is stale. The provider changes nothing and the host keeps current edits dirty;
- absent (load): the key was never stored. This is benign, and the chunk generates as it would under Anvil;
- corrupt: stored bytes do not read. The chunk is not generated over, the error is logged and shown to OPs, and the record stays as stored;
- transient: the call may succeed if repeated. The host holds a save in the rescue journal and asks again, further and further apart (Refused saves below);
- permanent: the provider cannot serve the key. A save is held and tried again as a transient one is, `save-all flush` reports a failure, and the log says that saves are refused. Nothing falls back.

Each of these is the op's result, not a negative status. A negative status is a fault (D25), so a corrupt record or a full disk never counts toward auto-disabling the plugin.

In play, only a confirmed absence allows new records to take the place of missing data. A failed or timed-out provider read does not generate replacement terrain, clear an entity record, or initialize an empty POI record. Failed presence checks still cause a read, and failed reads of saved structure starts do not count as absence. Anvil's handling of unreadable chunks is unchanged.

After a conflict the host reads the current base and reconciles its pending edits against it. It retries only with a full snapshot fenced by that base revision. If the base changes again, the check fails again. Edits that cannot be reconciled stay dirty rather than overwrite newer state.

**Refused saves (D2580).** A save the provider refuses is in the rescue journal already, so it counts as saved. The host holds it and gives it to the same instance again.

- A load of a held record isn't asked of the provider. The host answers it with the held contents.
- The first retry comes after 1 second, then 2, 4, 8, 16 and every 30. For each record the provider gets a load, then one save from the revision it has to the newest one, with everything held of the record. A section provider gets a snapshot. A retry that gave it anything ends with a flush.
- 8 refusals in a row end a pass, and the next pass goes on from there. A provider that has refused to save 8 records and taken none since gets no other saves meanwhile.
- A refused flush is tried again the same way. Refusing one must not undo the saves the provider took: it still has them, and the next flush that works makes them durable too. The journal keeps every save the provider took since its last flush that worked, and hands them to it again after a crash.
- A provider whose revision isn't one the host gave it for the record keeps its record, and the journal keeps the host's. That's a record something else changed while the world was open, or while a journal was left, such as one edited by hand in a database. The log names the world, the record and the two ways out: put the record back as it was, its revision included, and the next retry saves the host's changes, or stop the server and move the rescue journal away, which drops them. Till one of them is done a stop keeps the journal, and the next start stops before it changes anything, with the record and both ways in the log. The [hosting guide](../hosting.md#the-rescue-journal) has the steps for whoever runs the server.
- An instance that replaces a faulted one and lacks a record the journal's saves build on ends the store until a restart.
- The journal holds up to 256 MiB of refused saves for each dimension, and memory up to 256 MiB more. While flushes are refused, the saves taken since the last one count towards the first. Saves past both fail, till the provider takes some.
- While anything is held, a full save doesn't prune its records, `save-all flush` reports a failure, an unload and a hot restart are refused, and a stop keeps the journal. The flush, the unload and the hot restart also fail while a record's last save has failed.
- Chunks the generator hasn't finished aren't saved to a provider yet (CAL-2890), nor is what it changes later in a chunk the provider has (CAL-2944). The server says so once for each world. It isn't a refused save: a hot restart and a prune go on (CAL-2985).

**Crash and journal sequencing.** A provider world never runs without the rescue journal. With `rescue-journal=false`, a world with a pin record doesn't start, with a translated line naming the setting, and neither does one whose record can't be read; a world with no record starts as before. The journal keeps its role for provider worlds:

1. A record changed in play goes into a journal batch, synced, before the provider receives it, as `ChunkGate` holds Anvil writes now. Saves to one store share a sync: up to 64 records with different keys, and as few as one for a provider that answers slowly. The provider still gets each record as a call of its own, in order (D2553).
2. A successful `flush` reports the highest journal sequence it covers and acknowledges only the provider's covered, durable writes. It says nothing about unrelated records, even at earlier sequences.
3. The host prunes only a contiguous prefix of whole batches. For each batch, every affected writer must acknowledge durability of its part: players, `level.dat`, other saved data, plugin data and every affected store. At a gap or failure the host keeps that batch and all later batches, even if later flushes succeed.
4. Recovery opens the pinned provider before changing the world. If it is missing or cannot open, the world and journal stay intact; a missing provider's records never go to the region files. Each provider call in a recovery has 30 seconds of CPU time and 2 minutes on the clock, since nobody is playing and one that runs out stops the start (D2580). A store it is given must be of its folder's dimension and record kind, name the world's ID as its world, and be the provider's own rather than the world's region files, or nothing changes and the world does not start. Otherwise the host replays outstanding batches in order, idempotently, through each record's owner. Only the provider's own chunk, entity and POI records go through its ordered save path. Replay skips revisions already applied or superseded. Recovery is restartable (D2306): a failure puts nothing back, keeps the journal and the copies of what it replaced, and the world does not start until a later start applies the journal again. The journal is let go only after every record is written, flushed and read back through its store, and every store closed, a matched journal too. For a corrupt wire-v1 record, recovery may restore the journal's record only through an ordinary save or delete whose explicit journal base the provider verifies. A provider that cannot verify the base must not overwrite the record or report it as absent. Recovery keeps the journal and refuses to open the world, logging the record key and the reason (D2433). Before its first change an attempt writes a marker: the level, the world's ID, a random ID, each region folder it writes and whether through the provider's store or the world's own region files, each journal it applies with its length and SHA-256, and the SHA-256 of what it writes; then a `changing` flag, then the marker again saying it may change the world, each renamed into place so its folder is synced before the world changes; a resumed attempt writes the flag and the marker again the same way before its first change. The marker proves only that this level's attempt with that journal set, for that world and through those stores, was begun; with the flag or the marker saying so, that it may have changed the world. A later start resumes only with that exact set, each journal once, of that length and hash and no other, the same writes, the same world and the same folders, each with the same kind of store, so an attempt begun through a provider is never finished into the region files (CAL-1939). Otherwise nothing changes, nothing is set aside, and the world does not start, as with an attempt's folder holding the flag or copies and no marker of its own. A marker that doesn't say it may have changed the world, without the flag, in a folder holding only what an attempt writes before its first change, means nothing changed: it is removed and the start is a first one; a folder holding more stops the start. A world with no provider and no marker is recovered as before, put-back on a failure included, except that a rescue folder that exists but cannot be read stops the start instead of reading as empty, another level's marker stops it too, and a cut-off attempt's `.part` folder holding only what an attempt writes before its first change is removed. A world without a provider never starts an attempt of its own. An attempt folder it finds is still checked: refuse recovery when it shows changes without its marker, remove it if it was cut off before its first change, or resume it if its marker or flag says changes may have begun and its recorded stores and journal set match.

If a store returns bytes that cannot be unpacked during restartable recovery, the host copies the raw bytes to `replaced/` before applying the journal. This is the stored sector data for an inline record, or the external payload when available. The copy may not be valid NBT.

The host reports a world save done only when the durable prefix covers the save.

**Lifecycle.** World unload, plugin reload and hot restart drain the storage instance: no new calls, in-flight calls complete or fail, a final flush, then close. One process owns a world at a time, and each world and dimension store has one writer instance at a time, through reload and hot restart too. In a hot restart the parent drains and closes every instance before the child opens any. A reload, or a new instance after a fault, opens only after the old one is closed. A server that fails to start once its stores are open drains and closes every instance before it ends. Any other process that ends without a stop (the watchdog, a crash, a kill, running out of memory) doesn't close its instances: the next start opens new ones and replays the journal into them.

**Ephemeral storage.** `memory` storage and providers that declare themselves ephemeral are never journaled and never reported as durable. Their worlds are gone after a stop. A provider is not described as persistent until its recovery tests pass.

The pinned store uses the recoverable worker and its caller deadline. A timeout cannot interrupt a provider callback. The old instance must return and close before the worker can open a replacement, and the pinned world and dimension stay claimed while it waits. Dynamic provider worlds use the level's shared saver journal, with player and provider records in the same synced batch. The replacement replays the synced records for its own pin without retiring them.

If a dynamic world's pinned provider is missing or no longer offers its pinned format, startup names the world, its pin and the reason. If a pending batch contains both a write for that world and a player write, startup refuses and leaves the batch intact. A player write in a separate batch does not block startup. In that case only the pinned world's open is refused. Its pending records are retained in the shared rescue journal, outside ordinary saver rotation, and replay on a later startup with the matching provider before the world can open. Nothing is replayed into Anvil or another provider.

Dynamic Anvil worlds use the ordinary rescue journal when it is enabled. Their chunks, entities and points of interest are captured alongside player and level data. Recovery restores their region files before plugins can reopen them. A successful unload waits for the journal and all three stores to be durable. Before such a world is deleted or rolled back, the journal lets go of its records (D2594).

**Tests (P0).** Crash cuts between each step of a save across player, chunk, entity and POI changes; redelivered and failed flushes; a provider absent at start and reconnecting; two worlds with identical coordinates; Anvil parity with no provider; ephemeral worlds; deterministic `--replay`; and native and WASM providers with the same results. A fault in a storage call after accepted but unflushed saves, recovered by a new instance from the journal; an entity chunk emptied, unloaded and loaded again, matching Anvil's cleared record; two dimensions with identical coordinates kept in separate stores.

Move an item from a player to a chest in one batch. Delay or fail the player write and crash after only the chunk provider has flushed. The batch must survive. After recovery, including repeated replay, the chest holds the item exactly once and the player no longer has it.

## 4. P1: lossless section deltas and bounded I/O (CAL-1717)

**Negotiation.** A provider may accept section loads and delta saves. One that does not keeps the whole-NBT path. Both paths store the same chunk.

The wire-v1 open request is unchanged. A provider can append a little-endian `u32` capability mask to the successful open reply. No mask or a zero mask keeps the whole-NBT path and its format-5 provider journal. Bit 0 opts into section deltas for chunks only. Unknown bits are refused. Entity and POI records still use format 5.

Section reads (operation 8) use the usual chunk key and return the usual revision and length-prefixed payload. The payload is a format-3 snapshot with a zero base. Section saves (operation 9) use the usual chunk key, sequence and revision fence, followed by a byte selecting delta (0) or snapshot (1), then a length-prefixed format-3 payload. Section revisions use the low eight bytes of the wire revision, little-endian, with the high eight bytes zero. The payload and wire revisions must agree. The provider replies with the accepted revision or a conflict, just as for whole-NBT saves.

**Batches (not built yet).** A provider may also accept several saves or deletes in one call. Each keeps its own key, base, revision and result, a batch is not atomic across keys, and a provider that declines gets one call per record, with the same results. Byte offsets into whole-chunk NBT are not offered: they would tie the contract to one encoder's layout. A provider that wants sections negotiates the section path, which hands them over already split.

**Lossless sections.** A section record keeps everything `storage.chunk`'s `SectionData` and `ChunkData` hold:

- block states, and biomes in both forms: the final section's 4,096 per-block cells (`world.biome_palette`, `BIOME_ENTRIES`) and the proto-chunk `noise_biomes`, 4 by 4 by 4 (64 cells), present between `minecraft:noise_biomes` and `minecraft:features`. The worldgen `ChunkSection` layout carries only the 64 cells, so it is not the storage format;
- palettes by namespaced ID, as Anvil's are, so a stored section reads the same after registries change, custom entries included (D2277);
- block and sky light, block and fluid ticks, block entities, heightmaps, structure starts and references, generation status, post-processing, blending and upgrade data, and fields Calcite does not read, kept as opaque bytes.

**Deltas.** A delta save names the chunk's base and new revisions and applies all changes together in the new revision:

- changed sections;
- every changed chunk-level field, whether or not a section changed;
- clear masks for removed sections or fields, alone or alongside updates.

Unmentioned sections and fields stay unchanged. A metadata-only edit needs no section payload. On a conflict the P0 retry uses a full snapshot of sections and metadata. The negotiated path builds no whole-chunk NBT, even for that retry.

**Rescue codec (D2379).** Format 3 uses the existing checksummed batch framing with distinct section snapshot and delta record kinds. A record carries its base and new revisions, followed by ordered section slots and named metadata edits. Values are opaque bytes; a clear is distinct from an empty value, and section slots preserve order even when two sections have the same height. Format-2 readers refuse the new header. Anvil still writes format 2. A dynamic provider's section records use the same format-3 payload with a pinned world ID prefix in the shared saver frame. When a provider negotiates sections, the host syncs the record before dispatch, and uses it during worker replacement and restart.

**Bounded I/O.** Positional I/O and sync exist. The rest is CAL-2448. The storage context offers, for the provider's own store only:

- vectored reads and writes, through handles that are closed at drain (positional I/O is P0);
- sync, and locks held only within the context;
- batches, with limits the host sets on outstanding requests and bytes per provider, and cancellation;
- bounded queues: when full, the host holds back saves and keeps records dirty. It never drops a record or stalls the tick.

Memory mapping is not part of the contract. A host may use it where the platform allows, but WASM providers and some systems copy, and observable results are the same either way. Native and WASM providers share all semantics on this page.

**Tests (P1).** Round-trip a single-block edit, a metadata-only edit and a mixed delta that changes a block, updates its heightmap and clears a scheduled tick in one revision. Check that unrelated fields survive. Deliver worker results out of order and verify that stale acknowledgements cannot clear newer edits. Force a base conflict, advance the base again before the snapshot retry and verify that neither save overwrites newer state. Final and proto biome sections round-trip unchanged. Each test measures bytes encoded, copied and written, and write amplification, with the rescue journal's records counted alongside the provider's writes. Wall time is reported, not used as the pass condition.

## 5. Gate G7.9

G7.9 in [`docs/PLAN.md`](../PLAN.md) stays unchecked until P0 and section-delta parity pass together on one build. The remaining P1 storage-file I/O work (CAL-2448) does not block this gate:

- Anvil parity with no storage provider, and identical results from native and WASM providers;
- crash recovery through the rescue journal for chunk, entity, POI and player changes;
- a missing or mismatched pinned provider stops that world, with no fallback, regeneration or failover;
- a single-block save on the negotiated delta path builds no whole-chunk NBT, measured across the provider's write and the journal record. A journal that still writes the whole chunk fails it.

No speedup is promised by this gate.

## 6. After the gate

**P2 (CAL-1718), before recommending a provider for production.** Bounded scans and inspection. Offline conversion between Anvil and a provider, in both directions, under the world lock, into a separate destination, with the source kept, every stream checked for equivalence, mismatches reported, interrupted runs resumed safely, and an explicit cutover that changes the world's pin. Compaction and space reuse run off the tick within a budget, never inside a flush. Counters for backed-up bytes, queue pressure, latency percentiles, write amplification, cache, retries and flush and maintenance time. Round-trip, interruption and recovery tests with native and WASM backends, documented limits and translated operator messages.

**P3 (CAL-1719), optional.** Negotiated snapshots, incremental backup, isolated template clones, read-only mounts and verified rollback, taken at consistent checkpoints: the point the durable journal prefix covers a full save. A chunk-store snapshot holds chunks, entities and POIs only. A full world backup also needs `level.dat`, players, saved data and `plugins-data/`. A backend may decline every P3 capability. For dynamic Anvil worlds the host has template clones, `world_snapshot`, `world_rollback` and `world_delete` already: see [Worlds and blocks](worlds-and-blocks.md).

## 7. Order

1. P0, with Anvil unchanged and only explicit opt-in worlds using a provider.
2. P1 on top of P0. Providers that take only whole-NBT saves stay valid.
3. G7.9 evidence on one build.
4. P2, then a production recommendation.

P3 may follow P0 at any point.

## 8. Open questions

- **Ephemeral provider fault (P0, Elliot to decide).** What happens to a world whose ephemeral provider's instance faults and loses its records.
- **Delete results (P0).** How a delete reports acceptance, a stale-base conflict and an idempotent redelivery. Its base and revision suggest it follows a save's rules.
- **Duplicate keys in a batch (P1).** Whether one batch may name a key twice, and in what order such entries apply.
- **POI sections (P0, P1).** When removing a POI section clears it within the saved record and when the whole record becomes a tombstone.
- **Faults during flush and recovery (P0).** A fault during recovery follows the restartable rule (D2306). Nothing is put back, the journal and the copies of what it replaced stay, and the world does not start. The next start applies the journal again, skipping what the last attempt finished, and restores the world files and records to the journal's contents. The crash tests cut at step boundaries. A crash during a file replacement can leave a temporary file beside the destination or an empty destination that the next attempt copies to `replaced/`. A provider auto-disabled while recovery replays into it is such a fault: while it stays disabled the world does not open (section 3), and the journal waits. A flush that fails after a full save stops that save pruning the journal's chunk and entity records (CAL-1877), apart from the gaps section 1 lists. A recoverable instance's refused flush keeps the records it was for (D2580). A fault during a hot restart's flush fails the restart and keeps the journal (D2333). A fault during a stop's last flush keeps the journal too, with a warning naming the store, and the next start recovers from it (D2334). So does a save the provider refused, where no later save of that chunk worked (D2562). A call past its bound (section 1) is such a fault wherever it is made, in play, in a drain or in recovery, so none of them waits on a hung provider (CAL-1886).
- **Store handles (P0).** Which handles become invalid at a fault, at drain and at a hot restart's handoff, and what a call using one gets back.
- **Compaction (P2).** What revision metadata of a tombstone survives compaction, so later saves still check their base.
