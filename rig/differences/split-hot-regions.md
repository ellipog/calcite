---
title: Random ticks and precipitation in a hot split region run by cell
kind: feature
cases:
  - world:split-hot-regions
---

# Random ticks and precipitation in a hot split region run by cell

**Vanilla:** The dimension ticks chunks in order using its level and block-position
random streams. Later chunks see terrain effects from earlier chunks.

**Calcite:** WHOLE keeps that behavior. With `--live-region-actors`, every 20 ticks
the barrier weighs each region by its block-ticking chunks plus the entities in
them. A region over 2048 is hot until it weighs under 1536. A hot region whose
footprints (its players' simulation squares and its ticket anchors' squares)
reach two or more cells of a fixed grid of 16 by 16 chunks is cut along that grid
for the random-tick and precipitation wave: each cell's chunks run on their own
worker, as a separate owner's would (see
[split-random-ticks.md](split-random-ticks.md)). Everything else, entities,
spawning and scheduled ticks included, still runs by region. Cells abut, so a
border chunk's grass, mycelium and dirt writes into a neighbouring cell go to
the barrier as mail. Each such letter is made after the workers' own writes and
their letters to the global actor, and only while the block still has the state
its sender read.

**Why:** [D2512](../../docs/decisions.md) lets a crowded hub use more than one
worker for its random ticks, under D52. The cut depends only on what the world
holds at the barrier, never on time or the number of workers, so the same
layout stays byte-identical across worker counts and replay (D21). The
`src/rig/live_bot_gate.calx` harness compares the raw packets and saved files,
and with `cut` lowers the limits so each site's region is cut, failing if none
is.
