---
title: Random ticks and precipitation in a hot split region run by cell
kind: feature
cases:
  - world:split-hot-regions
---

# Random ticks and precipitation in a hot split region run by cell

**Vanilla:** The dimension ticks chunks in order using its level and block-position
random streams. Later chunks see terrain effects from earlier chunks.

**Calcite:** WHOLE keeps that behavior. With `parallel-regions` on, every 20 ticks
the barrier weighs each region by its block-ticking chunks plus the entities in
them. A region over 2048 is hot until it weighs under 1536. A hot region whose
footprints (its players' simulation squares and its ticket anchors' squares)
reach two or more cells of a fixed grid of 16 by 16 chunks is cut along that grid
for the random-tick and precipitation wave: each cell's chunks run on their own
worker, as a separate owner's would (see
[split-random-ticks.md](split-random-ticks.md)). No region is cut in a dimension
without players in two or more of its regions
([D2616](../../docs/decisions/D2616.md)), so a server whose players are together
ticks as it does with the setting off. Everything else is as it is for a region that isn't cut: natural
spawning runs by region, and entities and scheduled ticks run for the whole
dimension in one pass. Cells abut, so a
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

## Why entities aren't run by cell

Cutting a hub's entities along the same grid was tried and made them slower
(CAL-2557). The hub had 16 players and 1024 mobs in nine cells, on a flat world
with view and simulation distance 10 and natural spawning off. Entity time per
tick, averaged over 120 ticks on the eight P-cores of an i9-13900K:

| Mobs | Workers | One region | Nine cells |
| --- | --- | --- | --- |
| Mixed | 4 | 4.2 ms | 12.1 ms |
| Mixed | 8 | 4.0 ms | 12.0 ms |
| Passive | 4 | 2.8 and 3.0 ms | 10.4 and 10.2 ms |
| Hostile | 4 | 5.9 ms (machine busy) | 13.1 ms |

With one more player far away, so the hub was already one of two regions, the
cells were slower in 8 of 10 pairs of runs, all on a busy machine.

A level with one region keeps shortcuts that a split tick turns off, and cells
that touch can't be sealed from each other, so each mob also needs a copy of its
row for the others to read. These times are from before a split tick kept its hot
rows (CAL-2677).

## When mobs run on workers

Mobs run on workers only in tests, which can split entity turns by region too.
A split tick lends mobs to workers only while two or more regions each have a mob
ready at the same moment, and then one mob from each region at a time. Mobs tick
in the order they came into the level, with the players among them, so mobs that
came before a player joined never run beside ones that came after. Where only
one region has mobs, they all tick on the tick thread, however many workers there
are. So one player far away from a hub, with no mobs near them, splits the level
without moving any of the hub's mobs to a worker.
