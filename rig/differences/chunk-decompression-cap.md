---
title: Region chunk decompression is capped at 32 MiB
kind: exploit
cases:
  - storage:region-chunk-decompression-cap
---

# Region chunk decompression is capped at 32 MiB

**Vanilla:** In `RegionFile` (Vanilla 26.4), `getChunkDataInputStream` wraps each chunk's compressed payload in a `GZIPInputStream`, `InflaterInputStream`, or `FastLZ4InputStream` with no upper bound on decompressed output size. A crafted or corrupted `.mca` region file containing a small zip-bomb payload can expand into gigabytes of memory when a chunk is loaded.

**Calcite:** `uncompress_into` in [`src/storage/region.calx`](../../src/storage/region.calx) caps decompressed chunk streams at `INFLATE_LIMIT = 33554432` (32 MiB), matching the rest-file limit, and fails loading the chunk with an error if the compressed stream expands past 32 MiB instead of allocating without bound. [`src/test/regions.calx`](../../src/test/regions.calx) covers the cap.

**Why:** Legitimate chunks are well under 1 MiB. Capping decompression at 32 MiB stops zip-bomb `.mca` files from exhausting server memory while leaving normal worlds unaffected.

No rig probe loads a 32 MiB chunk payload, so `storage:region-chunk-decompression-cap` names the case one would have.
