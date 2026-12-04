# Gap audit, round 2: worldgen-2

Vanilla 26.3 (`oracle/decompiled/26.3`) against Calcite at `t175/wt-audit` (read-only). Paths below are relative to those two roots.

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `HugeFungusFeature.placeStem` / `placeHat`, planted (`crimson_fungus_planted`, `warped_fungus_planted`, grown by bone meal on a `ServerLevel`) | `level.destroyBlock(pos, true)` is reduced to "set air if not air". Calcite misses four things. (1) The broken block's loot is never dropped: no item entities for crimson/warped roots, weeping vines, grass and so on, and none of the level-random draws `Block.dropResources` makes. (2) No level event 2001 (break particles and sound). (3) No `BLOCK_DESTROY` game event. (4) Calcite sets air where vanilla sets `fluidState.createLegacyBlock()`. So a hat position that held water and then gets no hat block (the hat placement is random) stays water in vanilla and becomes air in Calcite. Calcite already has a destroy-with-drops path for features, `FeatureAccess.feature_replace` (D625), which the end podium uses. | `src/worldgen/nether.calx:242-243` (`destroy`, commented "`WorldGenRegion.destroyBlock` … with nothing dropped"), called at `:167` (stem) and `:204` (hat). Bone meal reaches it through `src/world/bone_meal.calx:302` → `server/level.calx` `grow_feature`/`place_feature`, which replays the region's sets. Compare `src/worldgen/access.calx:82-84`. | s | Vanilla `HugeFungusFeature.java:94,137` calls `destroyBlock(pos, true)`. `NetherFungusBlock.performBonemeal:63` places the feature on the `ServerLevel`. `Level.destroyBlock:274-293` spawns destroy particles, drops resources, sets the fluid's legacy block and posts `BLOCK_DESTROY`. |
| `WorldGenRegion.ensureCanWrite` (from `setBlock`) | A write outside the region's write zone is dropped silently. Vanilla also refuses it, but logs `Detected setBlock in a far chunk [cx, cz], pos: …, status: …` at error level (`Util.logAndPauseIfInIde` → `LOGGER.error`). Vanilla's own features stay inside 3×3. Pack-defined features that reach further (Calcite generates from packs' data, D284) would log this in vanilla and not in Calcite. | `src/worldgen/region.calx:644` (`let c = self.chunk_at(x, z) else return false`), and the same at `:1262`. Searched `src/` for "Detected setBlock in a far chunk", `isWithinWriteZone`, `writeRadius`: no hits. | xs | `server/level/WorldGenRegion.java:299-321`; `util/Util.java:788-793`. |
| `LevelChunk.BoundTickingBlockEntity.tick` | When the block at a ticker's position isn't valid for its block entity's type, vanilla logs `Block entity {type} @ {pos} state {state} invalid for ticking:` once (`loggedInvalidBlockState`) and logs again only after a valid tick. Calcite skips the tick silently. | `src/server/level.calx:4845-4848`. Searched `src/` for "invalid for ticking" and `loggedInvalidBlockState`: no hits. | xs | `world/level/chunk/LevelChunk.java:746-763` |

## Stale comments

- `src/world/game_events.calx:8`: the module doc says "Entities' listeners are said to be missing." But `post` (`:68-121`) handles entity listeners: an allay's vibration listener (`#allay_can_listen` / note block) and its jukebox listener, and a warden's vibration listener (CAL-207). The list matches vanilla's `DynamicGameEventListener` users, which are `Allay` and `Warden` only.

## Vanilla classes gone through

Compared body against body (draw order, conditions, flags and saved data):

- **Features:**
  - Registry: all 58 types in `FeatureTypes` are read by `features.calx`, none falls to `Unsupported`.
  - `Feature` (`setBlock`, `safeSetBlock`, `markAboveForPostProcessing`).
  - `GeodeFeature`, `IcebergFeature`, `SpikeFeature`, `EndSpikeFeature` (spike blocks, cage, crystal tag), `EndPodiumFeature`, `ChorusPlantFeature` with `ChorusFlowerBlock.generatePlant`/`growTreeRecursive` and `ChorusPlantBlock.getStateWithConnections`.
  - `LakeFeature`, `MonsterRoomFeature`, `HugeFungusFeature`, `LargeDripstoneFeature` with its `WindOffsetter`, `SpeleothemUtils.getSpeleothemHeight` and `isCircleMostlyEmbeddedInStone`.
  - `VegetationPatchFeature`, `WaterloggedVegetationPatchFeature`, `BonusChestFeature`.
- **Trees:**
  - `TreeFeature`: `doPlace`, `getMaxFreeTreeHeight`, `place`, `updateLeaves`, flags 19.
  - `FoliagePlacer`: `placeLeavesRow`, `placeLeavesRowWithHangingLeavesBelow`, `tryPlaceExtension`, `tryPlaceLeaf`, `FoliageAttachment` with `foliageHeightOffset`.
  - All 12 foliage placers' `createFoliage`, `foliageHeight` and `shouldSkipLocation`.
  - `PoplarTrunkPlacer`.
  - `TreeDecorator.Context` (lists sorted by Y), `BeehiveDecorator`, `CreakingHeartDecorator`, `ShelfMushroomDecorator`.
- **Carvers (26.3's redesign; there is no `NetherWorldCarver` any more):**
  - `WorldCarver.carveEllipsoid` and `canReach`, `CaveWorldCarver`, `CanyonWorldCarver` (width factors, vertical radius, skip).
  - `NoiseBasedChunkGenerator.generateCarvers` and `applyCarvingMask`.
- **Material system:**
  - `MaterialSystem.erodedBadlandsExtension` and `frozenOceanExtension`. Noise `get` is `float` in 26.3, and Calcite matches it.
  - `MaterialRules` rule and condition types: all 16 are read.
- **Density functions:** every type and op is read: unary, binary and round ops, tiling modes, distance metrics.
- **Climate:** `Climate.RTree` search from the last result. Calcite keeps it per worker and per rig case (D200, deliberate).
- **Structure pieces:**
  - Every piece type of every structure dispatches.
  - `NetherFortressPieces`: all 15 kinds. Bodies of `BridgeCrossing`, `BridgeEndFiller`, `BridgeStraight`, `CastleCorridorStairsPiece`, `CastleCorridorTBalconyPiece`, `CastleEntrance`, `CastleStalkRoom`, the corridor turns with their chest, and `MonsterThrone` with its spawner (`setEntityId` draws nothing for a new spawner).
  - `MineshaftPieces.MineShaftCorridor`: `postProcess`, the chest-minecart `createChest`, `placeSupport`, `maybePlaceCobWeb`, `placeDoubleLowerOrUpperSupport`, `fillPillarDownOrChainUp`, `isSupportingBox`.
  - `StrongholdPieces`: dispatch and `PortalRoom`.
  - `OceanMonumentPieces`: `spawnElder` (persistent, as `ElderGuardian` sets it), `SimpleRoom` and `SimpleTopRoom` draws.
  - Data markers: `EndCityPieces.handleDataMarker` (chest, sentry shulker, elytra frame), the woodland mansion's chests, mages, warriors and allays, and the ocean ruin, shipwreck and igloo markers.
  - `RuinedPortalPiece.postProcess`: `encapsulate`, `spreadNetherrack`, drip columns, vines and leaves. `NetherFossilPieces` `encapsulate`.
- **Structure processors:**
  - All 11 processor types.
  - `BlockAgeProcessor` draws, `RuleProcessor` with `ProcessorRule` test order.
  - `LinearPosTest` and `AxisAlignedLinearPosTest` in floats.
  - `AppendLoot`, `AppendStatic`, `Clear` and `Passthrough` modifiers.
  - `JigsawStructure` codec fields.
- **Light:** `ChunkSkyLightSources`, all methods.
- **Chunks and the generation region:**
  - `LevelChunk` tickers: `updateBlockEntityTicker`, rebind/NULL ticker, `Level.tickBlockEntities` pending list and order.
  - `GameEventDispatcher.post` and `EuclideanGameEventListenerRegistry`.
  - `WorldGenRegion.setBlock`: POI update, DUMMY block entity marker, post-process positions.
- **Storage:** `PrimaryLevelData.parse` and `setTagData` (every field of 26.3's slimmer `level.dat`), `PlayerDataStorage.save`, `load` and `backup`.

## Not gone through (for the next round)

- **Light engine internals:** `LightEngine` queue order, `BlockLightEngine` and `SkyLightEngine` propagation and source updates, `LayerLightSectionStorage` and `SkyLightSectionStorage` section states. I read only the outline of `src/world/light.calx`; the rig's `light` probe covers this.
- **`PalettedContainer` and `Strategy`:** I read vanilla's side but didn't compare it with `std.palette`. Worth checking there:
  - 26.3 splits `Configuration.Global` into `bitsInMemory` and `bitsInStorage`.
  - `unpack` repacks through a `HashMapPalette`.
  - `pack` writes `bitsInStorage`.
  - `getConfigurationForBitCount`: blocks 0 / 1-4→4 linear / 5-8 hashmap / global; biomes 0 / 1 / 2 / 3 linear / global.
- **Other chunk and IO classes:**
  - `IOWorker` priorities and write order: I only noted D166's batch order.
  - `ImposterProtoChunk`: only that `allowWrites` is always false in vanilla.
  - `LevelChunk` apart from tickers and listeners.
- **Terrain internals:** `Aquifer`, `OreVeinifier`, `NoiseChunk`, `BlendedNoise`, `Beardifier`. Material rule evaluation beyond the two extensions.
- **Feature bodies not compared:**
  - Ores and blobs: `OreFeature`, `ScatteredOreFeature`, `DiskFeature`, `ReplaceBlobsFeature`.
  - Nether: `DeltaFeature`, `SteppedColumnClusterFeature`, `RandomNeighborSpreadFeature`.
  - Templates and roots: `SculkPatchFeature`, `FossilFeature`, `TemplateFeature`, `RootSystemFeature`, `MangroveRootPlacer`, `FallenTreeFeature`.
  - Plants and corals: `CoralClaw`/`CoralTree`, `BlockColumnFeature`, `BambooFeature`, `VinesFeature`, `MultifaceGrowthFeature`.
  - Fluids and surface: `SpringFeature`, `UnderwaterMagmaFeature`, `SnowAndFreezeFeature`.
  - End: `EndIslandFeature`, `EndGatewayFeature`, `VoidStartPlatformFeature`.
  - Placements: `ProjectedRandomPatchySquare`, `CuboidPlacement`, the speleothem cluster and pointed speleothem bodies.
- **Tree parts not compared:**
  - Trunk placers other than poplar: fancy, forking, giant, mega jungle, dark oak, bending, upwards branching, cherry.
  - Decorators other than the three listed above: place-on-ground, leave/trunk vine, cocoa, alter-ground, attached-to-leaves/logs, pale moss.
- **Structure pieces:**
  - Box geometry of most pieces (I compared logic and draws, not every coordinate).
  - `WoodlandMansionPieces` grid and room layout.
  - `EndCityPieces` generation recursion.
  - The ocean ruin's large and cluster placement, `ShipwreckPieces` height.
  - The `JigsawPlacement.addPieces` loop.
- **Level storage:** `DerivedLevelData`, `LevelStorageSource`, `TagValueInput`/`TagValueOutput`, `SavedDataStorage`, `CommandStorage`.
