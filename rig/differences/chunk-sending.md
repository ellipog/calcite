---
title: Chunks load and are sent faster than vanilla's limits
kind: feature
cases:
  - network:chunk-send-rate
---

# Chunks load and are sent faster than vanilla's limits

**Vanilla:** `DistanceManager`'s throttling dispatcher lets players' tickets load 4 chunks at once, each until it ticks its entities. `PlayerChunkSender` sends a player one batch of chunks a tick, with as many chunks as their client asks for, up to 64.

**Calcite:** sends and loads more, by four settings in `calcite.properties`:

| Setting | Default | What it does |
| --- | --- | --- |
| `player-chunk-loads` | 256 | How many chunks players' tickets load at once ([D234](../../docs/decisions.md), [D1094](../../docs/decisions.md)) |
| `chunk-send-cap` | 0 | The most chunks a tick a player is sent. 0 sends as many as their client asks for ([D242](../../docs/decisions.md)) |
| `chunk-send-boost` | 4.0 | A client that asks for fewer than 64 chunks a tick is sent this many times as many, up to 64 ([D272](../../docs/decisions.md)) |
| `chunk-send-batches` | 8 | The most batches a tick's chunks go to a player in ([D894](../../docs/decisions.md)) |

`player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` and `chunk-send-batches=1` give vanilla's limits.

**Why:** a join or a flight fills the view sooner. The chunks are the same, but a chunk may start ticking earlier or later than it would in vanilla.

The protocol suites run Calcite with vanilla's loads, boost and batches, so no session shows the difference, and `network:chunk-send-rate` names the case one would have.
