---
title: Random ticks and precipitation differ between worlds split by region and WHOLE
kind: feature
cases:
  - world:split-random-ticks
---

# Random ticks and precipitation differ between worlds split by region and WHOLE

**Vanilla:** The dimension ticks chunks in order using its level and block-position
random streams. Later chunks see terrain effects from earlier chunks.

**Calcite:** WHOLE keeps that behavior. With `parallel-regions` on and players in
two or more of a dimension's regions
([D2616](../../docs/decisions/D2616.md)), eligible chunks run on their owners'
workers, each on its own streams seeded by world, dimension, tick, and chunk. An unsupported state
does not exclude a chunk. At the chunk's first unsupported hit, the worker
records the position, state, and consumed block-position draw, keeps what the
chunk did before it, and goes on with its next chunk. A chunk with work the
worker can't stage, such as precipitation that changes a block or a write beside
a block that isn't plain, is undone on the worker, which goes on with its next
chunk. A border chunk, whose 3x3 reaches chunks another owner holds, reads those
chunks as the wave started. Grass or mycelium it spreads there, and other dirt,
grass and mycelium writes there, go to the barrier as mail carrying the state
the worker read. The barrier publishes the workers' writes in owner order and
makes each letter into another owner's chunk, with its updates, only while the
block still has that state, so of two spreads onto one dirt block in a wave the
second is dropped. The
coordinator then runs, by owner and chunk order and on each chunk's streams, the
undone chunks from their start and the stopped ones from the recorded hit,
through the ordinary random-tick step against live terrain. Later hits can
observe a replayed hit's edits, including changes to which sections tick, so the
worker does not run them speculatively. Chunks no worker takes run last on the
dimension's streams. Plugins and RNG tapes keep the serial path.

**Why:** [D2486](../../docs/decisions.md) and [D2508](../../docs/decisions.md)
use lent state as allowed by D52.
Different draws and publication order can change terrain and later events,
including packets and saved chunks. The same layout stays byte-identical across
worker counts and replay (D21). The `src/rig/live_bot_gate.calx` harness compares
the raw packets and saved files.
