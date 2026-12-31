---
title: Region chunk decompression is capped at 128 MiB
kind: exploit
cases:
  - storage:region-chunk-decompression-cap
---

# Region chunk decompression is capped at 128 MiB

**Vanilla:** In `RegionFile` (Vanilla 26.4), `getChunkDataInputStream` wraps each chunk's compressed payload in a `GZIPInputStream`, `InflaterInputStream`, or `FastLZ4InputStream` with no upper bound on decompressed output size. A crafted or corrupted `.mca` region file containing a small zip-bomb payload can expand into gigabytes of memory when a chunk is loaded.

**Calcite:** `uncompress_into` in [`src/storage/region.calx`](../../src/storage/region.calx) caps decompressed chunk streams at `INFLATE_LIMIT`, 128 MiB. A chunk past it isn't loaded and is never written over: the one generated in its place isn't saved ([D3039](../../docs/decisions/D3039.md)). [`src/test/regions.calx`](../../src/test/regions.calx) and [`src/test/oversized_chunks.calx`](../../src/test/oversized_chunks.calx) cover it.

**Why:** Most chunks are well under 1 MiB, but players can fill one with tens of megabytes of written books. The cap leaves room for those and still stops zip-bomb `.mca` files from exhausting server memory.

No rig probe loads a 128 MiB chunk payload, so `storage:region-chunk-decompression-cap` names the case one would have.
