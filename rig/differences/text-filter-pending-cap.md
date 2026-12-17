---
title: Per-player pending text-filter requests are capped at 256
kind: exploit
cases:
  - text-filter:pending-request-cap
---

# Per-player pending text-filter requests are capped at 256

**Vanilla:** In `ServerTextFilter.PlayerContext` (Vanilla 26.4), each player's filtering requests are queued into an unbounded `ConsecutiveExecutor`. If the external HTTP text-filter endpoint stalls or responds slowly while a player sends chat or book edits, the pending queue can grow without bound.

**Calcite:** `Filtering` in [`src/server/text_filter.calx`](../../src/server/text_filter.calx) caps pending text-filter requests per player at `MAX_PENDING = 256` and immediately marks overflow messages as `FilteredText.fully_filtered` instead of queuing them indefinitely. [`src/test/text_filter.calx`](../../src/test/text_filter.calx) covers the cap.

**Why:** Normal play never accumulates 256 in-flight text-filter HTTP requests for one player. Bounding the queue prevents a stalled filter service plus message spam from exhausting server memory, while failing closed by filtering overflow text.

No rig probe queues more than 256 pending text-filter requests for one player, so `text-filter:pending-request-cap` names the case one would have.
