---
title: Dimension creation order and flat-layer adjustment timing are deterministic
kind: platform
cases:
  - world:dimension-order
  - world:flat-adjust-timing
---

# Dimension creation order and flat-layer adjustment timing are deterministic

**Vanilla:**

- `MinecraftServer.createLevels` creates levels after the Overworld by iterating the `LevelStem` registry's `HashMap` keyed by `ResourceKey` identity hash codes, so the creation order varies between JVM runs.
- `FlatLevelSource` wraps `FlatLevelGeneratorSettings.adjustGenerationSettings` in `Util.memoize` and triggers it lazily on whichever worker thread first enters `ChunkGenerator.applyBiomeDecoration`. That method mutates `this.layers` in place (nulling non-motion-blocking layers and moving them to `fill_layer`) without synchronization, racing with concurrent `buildTerrain` and `getBaseColumn` workers.

**Calcite:**

- Creates levels in a fixed order: Overworld, Nether, End, then data-pack dimensions sorted by ID (`dimension_order`), while keeping ticking order consistent (`all_levels`).
- Flips `Scheduler.decorated` deterministically when handing out the first decoration job, giving `Starts` and `Terrain` jobs unadjusted layers before that point and adjusted layers after, with no worker data race.

**Why:** both vanilla behaviors are JVM/threading nondeterminism (object identity hash order and an unsynchronized race across chunk workers). Deterministic ordering makes runs reproducible and eliminates the race while producing identical chunks.

No rig probe compares JVM identity hash order or worker races, so `world:dimension-order` and `world:flat-adjust-timing` name the cases one would have.
