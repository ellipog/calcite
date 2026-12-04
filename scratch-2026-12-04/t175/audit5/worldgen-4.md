# worldgen-4: gap audit, round 4 (CAL-520)

Vanilla 26.3 `net/minecraft/world/level/levelgen/` against `wt-audit5/src/worldgen/` (and `src/server/level.calx` for the running-level side of `FeatureAccess`).

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| (none found) | No gap found in this slice: every method read gives the same values, draws, blocks and order as vanilla. | see "Went through" below | - | Line-by-line comparison; details per class below |

## Near misses checked and found equal (not gaps)

These looked like they could differ and didn't, so a next round needn't recheck them:

- `PowFunction.compileConstExponent`: exponent ±0.5/2/3 → `Sqrt`/`Square`/`Cube` samplers (float `x*x*x`, not `Math.pow`), negative → `Reciprocal`, ±1 → base. Same in `density.calx:1286`.
- `BinaryFunction.compileSampler`: `sub` with a constant right side is `ConstAdd(-c)`, `div` with a constant right side is `ConstMul(1/c)`; min/max with ranges that don't meet compile to the winning side. Same in `density.calx:1206`. `MulSampler`/`DivSampler` skip the right side when left is 0, `Min`/`MaxSampler` skip by the right range's bound: same in `sampler.calx:743-790`.
- `LerpFunction` samplers short-circuit at alpha 0 and 1, including the const-first/const-second variants: same (`sampler.calx:805-840`).
- `BlendedNoise.compileSampler`: under legacy random, `createRandom("terrain")` is `LegacyRandomSource(seed)`; the two limit fbms, then main; `Lerp(Clamp(main+0.5,0,1), min, max)`. Same (`density.calx:1404`).
- `EndIslandFunction`: `LegacyRandomSource(seed)`, 17292 draws consumed, then the simplex; clamp of `newDoffs` to [-100, 80]; `Mth.sqrt` of float. Same (`density.calx:1088`, `sampler.calx:521`).
- `FindTopSurfaceFunction`: wrapped in a `SliceFunction.YSampler(…, 0)`, `Mth.floor(upper / cell) * cell` with int wrap (Calx wraps like Java). Same (`density.calx:1196`, `sampler.calx:912`).
- `InterpolatedFunction.Sampler.sampleValue`: 2×2×2 volume and `Mth.lerp3` order. Same (`sampler.calx:875`).
- `DfRewriteRule.SliceUniformAxes`: skips constant and gradient, X then Z then Y slices, skipping axes already sliced; domain axes per type (blend markers 5, beardifier 7, noise by its scales). Same (`density.calx:759-938`).
- `IntervalSelectFunction` (linear scan, NaN → last) and `CubicSpline.Multipoint.sample` (binary search, coordinate first, then y1, y2): same.
- `MaterialSystem.buildSurface`: eroded badlands at the starting height before the height is read again, `waterHeight` not reset by stone, the stone-below lookahead to `minY - 1`, the frozen ocean extension after the column with `getMinSurfaceLevel`, `setBlock` marking fluids for post-processing. Same (`material.calx:1383`). The span evaluation (D237/D240/D299) gives the same per-block answers because every condition is pure; ore veins draw from a positional random, so order doesn't matter.
- `generateBands`/`makeBands`, `getBand` (negative index throws as Java does), `getSurfaceDepth`, `StoneDepthCondition` (`(int) Mth.map` of the secondary noise), `VerticalGradientCondition` (`nextFloat < Mth.map`), `TemperatureCondition` (`< 0.15`), `shouldMeltFrozenOceanIcebergSlightly` (`> 0.1`), `YCondition`/`WaterCondition` with `add_stone_depth`: all the same.
- `OreVeinRule`: draw order density → `nextFloat > density` → richness → `nextFloat < richness` and gap `< 0` → raw-ore `nextFloat`. Same (`material.calx:1350`). Richness is sampled per point instead of prefilled (D237), but its first point is still sampled at compile so a throw happens at the same step.
- `MonsterRoomFeature`: hole count, wall loop `dy` 3..-1, cave air under non-solid, mossy `nextInt(4)`, chest attempts 2×3 with `reorient`, loot seed `nextLong`, spawner `nextInt(4)`. The empty `spawnPotentials` draws nothing in `getOrCreateNextSpawnData`. Same (`features.calx:1893`).
- `BlueIceFeature`, `BlockBlobFeature` (`betweenClosed` order x, y, z; `distSqr <= tr*tr`; flags 3), `BlockPileFeature` (two floats per block, then `< 0.031`; dirt path `nextBoolean`; flags 260): same (`features.calx:2733-2950`).
- `IcebergFeature`: `randomness` drawn before `nextInt` in `setIcebergBlock`; cut-out loop bound redrawn each iteration; smooth's W/E/N/S order; flags 3. Same (`overworld.calx:185-418`).
- `EndSpikeFeature`: `SingleThreadedRandomSource` shuffle (`Util.toShuffledList`), `distToLowCornerSqr <= r*r+1`, cage bars, crystal NBT (`Invulnerable`, `beam_target`, `ShowBottom`), yaw `nextFloat*360`, bedrock under it, then `FireBlock.getState`. Same (`end.calx:119-260`).
- `EndPodiumFeature`: `closerThan` 2.5/3.5, the active portal's `dropPreviousAndSetBlock` (`WorldGenRegion.destroyBlock` sets air with flags 3 and drops nothing; the running level drops). Same (`end.calx:353`, `region.calx:1259`, `server/level.calx:12907`).
- `StructurePiece`: `getWorldX/Y/Z`, `setOrientation` mirror/rotation, `placeBlock` (mirror then rotate, flags 2, fluid tick at delay 0, `SHAPE_CHECK_BLOCKS` marked), mineshaft's `canBeReplaced`, `generateBox` both forms (selector draws only where it isn't skipped as air), `generateMaybeBox` (always draws first), `maybeGenerateBlock`, `generateUpperHalfSphere` (float maths, `<= 1.05`), `fillColumnDown` (`> minY + 1`), `isReplaceableByStructures`, `reorient`, `createChest`, `createDispenser`. Same (`drawing.calx:20-420`).
- `WoodlandMansionPieces.createRoof`: all three passes, every offset and rotation, called with `above(16)` (base, third) and `above(27)` (third, none). Same (`mansion.calx:489-744`).
- `Blender`: `Long2ObjectOpenHashMap` order kept for the float sums and the biome tie-break, `Mth.length` float overloads, `blockY / 8` truncation for density cells, the `cellY == getMinY()` quirk returning 0.1, `getBlendingDataValue`'s NW/W/N fallbacks, the shift noise (xoroshiro 42), the carving filter distance, `generateBorderTicks` sides and ranges. Same (`blending.calx:300-950`, `generator.calx:1647`).

## Stale comments

None found in the code I read.

## Went through

- `synth/BlendedNoise` (codec ranges, fbm set, compile, legacy random)
- `densityfunction/DensityFunctions` (registry types, `remap`, `HolderHolder`), `DensityFunctionCompiler`, `DfRewriteRule`
- `op/`: `UnaryFunction`, `BinaryFunction`, `RoundFunction`, `PowFunction`, `LerpFunction`, `ClampFunction`, `RangeChoiceFunction`, `IntervalSelectFunction`, `SliceFunction` (compile), `FindTopSurfaceFunction`, `InterpolatedFunction` (sampleValue)
- `generator/`: `EndIslandFunction`, `GradientFunction`, `DistanceToPointFunction`, `ShiftNoiseFunction`, `NoiseFunction` (domain axes, compile), `SimpleDensityFunction`
- `blending/Blender` in full; `BlendingData` only where `Blender` reads it (`getHeight`, `getDensity`, `iterate*`)
- `material/MaterialSystem`, `MaterialRules` (registry), `MaterialRuleContext`, every condition (`AbovePreliminarySurface`, `Biome`, `Hole`, `NoiseThreshold`, `Not`, `Steep`, `StoneDepth`, `Temperature`, `VerticalGradient`, `Water`, `Y`), every rule (`Bandlands`, `Block`, `Condition`, `Sequence`, `OreVein`), and the codecs' fields
- `feature/IcebergFeature`, `EndSpikeFeature`, `EndPodiumFeature`, `MonsterRoomFeature`, `BlueIceFeature`, `BlockBlobFeature`, `BlockPileFeature`
- `structure/StructurePiece` box helpers, `placeBlock`, `reorient`, `createChest`, `createDispenser`, `setOrientation`
- `structure/structures/WoodlandMansionPieces.createRoof`

## Didn't get to, or only skimmed

- Every `sampleVolume` path in `sampler.calx` `fill` (lines 928-2200: `choose_by_y`, `lerp_by_y`, `interpolate`, `sampled_sides`, `fill_runs`) against vanilla's `sampleVolume` of each op, `InterpolatedFunction.sampleVolume` and `SliceFunction`'s X/Y/Z/Xz volume samplers. I only checked the per-point `sampleValue` paths.
- Calcite's own `bounds_over` (`sampler.calx:2287`), an optimizer with no vanilla counterpart: only a value it changes would be a gap, and I didn't check that it never does.
- `SplineFunction`'s volume path (`BufferSplineInput`, D302 reuse) and `CubicSpline.Multipoint.range`, `points_range` (`density.calx:685`).
- `Interval` arithmetic (`worldgen/interval.calx`) that `range()` relies on for the min/max short-circuits.
- `BlendingData` construction (`calculate`, `getDensityColumn`, `getHeightAtXZ`), `BelowZeroRetrogen`.
- The codec failure messages in `density.calx`/`material.calx` (only the accepted shapes and ranges were compared).
- `SpikeFeature` and the other features in `overworld.calx`/`end.calx` outside the list.
