---
title: Unchanged flat-world chunks are not written to region files
kind: performance
cases:
  - world:flat-unchanged-chunks
---

# Unchanged flat-world chunks are not written to region files

**Vanilla:** `ChunkMap.save` writes every `ProtoChunk` a chunk holder releases, even in a flat world where no block was modified. On a fresh flat Overworld (`eyes`), vanilla writes 1225 chunks to region files.

**Calcite:** writes a flat-world chunk to disk only once a block in it is modified, and never saves a part-way flat chunk ([D384](../../docs/decisions.md), [D1754](../../docs/decisions.md), `CAL-145`, `CAL-902`). On the same world, Calcite writes 25 modified chunks.

**Why:** an untouched flat chunk regenerates identically from the world's flat settings every time, so saving hundreds of identical untouched chunks only wastes disk space and I/O. Players observe identical blocks and packets; only offline region-file tools see fewer chunks on disk.

No rig probe compares untouched flat-chunk counts on disk, so `world:flat-unchanged-chunks` names the case one would have.
