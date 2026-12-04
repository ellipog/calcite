# Gap audit 2: blocks A–M, block entities A–M, fluids

Slice: `world/level/block/[A-M]*.java`, `world/level/block/entity/[A-M]*.java`, `world/level/material/**`, against Calcite at `wt-audit` (current main).

Most gaps are one kind: a game event that vanilla posts and Calcite doesn't, on paths that D1055 (the game-event row) doesn't list. Sculk sensors, shriekers, wardens and allays see these events, and so do the vibration particles and `sculk_clicking` sounds they produce. That's how a player would notice.

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size | Evidence |
|---|---|---|---|---|
| `LeverBlock.useWithoutItem` → `pull(state, level, pos, null)` | Vanilla posts `BLOCK_ACTIVATE`/`BLOCK_DEACTIVATE` with source `null`. Calcite posts it with the player (`User.source`). Through a sensor, a shrieker then finds a player (`tryGetPlayer`) and shrieks (warning level, maybe a warden), where vanilla's shrieker stays silent. D1055 lists levers among the player-made events, which misreads `pull`'s null. | `src/world/block_use.calx:890-898` (`post_used(..., u, ...)`) | xs | `LeverBlock.java:65` passes `null`, `:87` posts with it |
| `DoorBlock.neighborChanged` | Redstone opening/closing a door plays the sound but posts no `BLOCK_OPEN`/`BLOCK_CLOSE` (source null) | `src/world/block_updates.calx:742-753`, no `post` | xs | `DoorBlock.java:221-223` |
| `FenceGateBlock.neighborChanged` | Same: sound but no `BLOCK_OPEN`/`BLOCK_CLOSE` (null) | `src/world/block_updates.calx:772-783` | xs | `FenceGateBlock.java:180-188` |
| `BellBlock.neighborChanged` → `attemptToRing(null, …)` | A redstone ring sends the block event and sound but not `BLOCK_CHANGE` (null). The use, projectile and explosion paths do post it. | `src/world/block_updates.calx:840-852` | xs | `BellBlock.java:71`, `:137` |
| `EyeblossomBlock.tryChangingState` | No `BLOCK_CHANGE` with `Context.of(old state)` after the flip, on both the random-tick and the scheduled-tick paths. Vanilla posts it between `setBlockAndUpdate` and the trail particle. | `src/world/block_updates.calx:954-992` (`eyeblossom_turn`), called from `random_ticks.calx:686-689` and the `EyeblossomBlock` tick | xs | `EyeblossomBlock.java:75-76` |
| `IceBlock.melt` (random tick) | Melting to water posts no `BLOCK_DESTROY` with `Context.of(ice state)` | `src/world/random_ticks.calx:857-867` (`melt_ice`) | xs | `IceBlock.java:63-65` |
| `FrostedIceBlock.slightlyMelt` / `neighborChanged` → `IceBlock.melt` | Same missing `BLOCK_DESTROY` when frosted ice melts, from its tick and from a neighbour change | `src/world/water_blocks.calx:194-201` (`melt`) | xs | `FrostedIceBlock.java:56-76`, `IceBlock.java:65` |
| `FarmlandBlock.tick` / `randomTick` → `turnToBaseBlock(null, …)` | Farmland turning to dirt from its scheduled tick (can't survive) or from drying out posts no `BLOCK_CHANGE` (`Context.of(null, dirt)`). The scheduled-tick comment says "There are no game events", which is wrong for farmland. Trampling does post it (`network.calx:19225`, `level.calx:3470`). | `src/world/block_updates.calx:1060-1068`; `src/world/random_ticks.calx:1030-1033` | xs | `FarmlandBlock.java:84-86`, `:94`, `:117-121` |
| `CauldronBlock.handlePrecipitation`, `LayeredCauldronBlock.handlePrecipitation` | Rain or snow filling a cauldron posts no `BLOCK_CHANGE`: empty cauldron with `gameEvent(null, …)`, no state; layered with `Context.of(newState)`. `Precipitation.handle`'s level is `LevelWriter + RandomSource`, which can't `post`. | `src/world/precipitation.calx:95-122` | s | `CauldronBlock.java:36-42`, `LayeredCauldronBlock.java:100-105` |
| `CauldronBlock.receiveStalactiteDrip`, `LayeredCauldronBlock.receiveStalactiteDrip` | A drip filling a cauldron posts no `BLOCK_CHANGE` (`Context.of(newState)`) before level event 1046/1047 | `src/world/speleothem.calx:278-309` (`cauldron_drip`) | xs | `CauldronBlock.java:53-64`, `LayeredCauldronBlock.java:119-125` |
| `CaveVines.use` | Picking glow berries posts no `BLOCK_CHANGE` with `Context.of(player, newState)` after the `setBlock` | `src/server/level.calx:3797-3826` (`picked_berries`), `src/server/network.calx:47753-47765`; searched the whole path for `block_change` | xs | `CaveVines.java:36-40` |
| `BeehiveBlockEntity.addOccupant` | A bee going in posts no `BLOCK_CHANGE` with `Context.of(bee, hive state)` after `beehive.enter` | `src/world/block_entity_ticks.calx:514-541` (`add_occupant`), `src/server/level.calx:3512` | s | `BeehiveBlockEntity.java:173-175` |
| `BeehiveBlockEntity.releaseOccupant` | A released occupant posts no `BLOCK_CHANGE` with `Context.of(entity, hive state)` after `beehive.exit`, on each exit: ticked out, emergency, harvest, fire, broken | `src/world/block_entity_ticks.calx:560-640` (`release_occupant`), `src/server/network.calx:79649` (`release_bee`); searched for `post`, none | s | `BeehiveBlockEntity.java:243-245` |
| `BrushableBlock.onBrokenAfterFall` | Suspicious sand/gravel breaking after a fall sends level event 2001 but posts no `BLOCK_DESTROY` at the box's centre, made by the falling block entity | `src/server/network.calx:19510-19528` (`broken_after_fall`) | xs | `BrushableBlock.java:77-82` |
| `CampfireBlockEntity.cookTick` | Calcite skips the `result.isItemEnabled(level.enabledFeatures())` gate. Vanilla leaves a result of a disabled feature in the slot and keeps cooking; Calcite spills it. This only matters with datapack recipes for disabled items. | `src/world/furnace.calx:208-233` | xs | `CampfireBlockEntity.java:33-39` |
| `DecoratedPotBlock.useWithoutItem` | Vanilla does the failed-insert sound, the wobble and `BLOCK_CHANGE` only when there's a `DecoratedPotBlockEntity`, and otherwise passes. Calcite always does them (a pot without its block entity). | `src/world/block_use.calx:794-799` | xs | `DecoratedPotBlock.java:132-144` |

## Checked and found matching

These were compared method by method:
- `FlowingFluid`: `tick`, `getNewLiquid`, `spread`, `spreadToSides`, `getSpread`, `getSlopeDistance`, `isWaterHole`, `canBeReplacedWith`, `spreadTo`, and the EnumMap order of the sides.
- `WaterFluid`, `LavaFluid`: `randomTick` fire spread, `getSpreadDelay`'s draw, lava onto water, fizz.
- `LiquidBlock`: `onPlace`, `neighborChanged`, `shouldSpreadLiquid`, `tick`, bubble columns.
- `FireBlock.tick` and `checkBurnOut`.
- `DaylightDetectorBlock.updateSignalStrength`.
- `BeehiveBlockEntity.serverTick`.
- `BellBlockEntity`: tick, resonate, glow.
- `ContainerOpenersCounter` and the chest, barrel and ender chest sounds.
- `CreakingHeartBlockEntity.serverTick`.
- `DragonEggBlock.teleport`.
- `GrowingPlantHeadBlock`: random tick and bone meal.
- `KelpBlock`.
- `LayeredCauldronBlock.handleEntityOnFireInside`, including the powder-snow-to-water quirk.
- `LightningRodBlock`.
- `setPlacedBy` of every A–M class.
- `playerWillDestroy`: bed, door, double plant, fire, `Block`.
- The `onProjectileHit` overrides: candle, amethyst, bell, dripleaf, campfire, chorus flower, decorated pot.
- `onExplosionHit`: candle, button, door, gate, lever, bell.
- `useItemOn` / `useWithoutItem` of every A–M class.
- `BigDripleafBlock` tilt events.
- `DispenserBlock` failure.
- `CampfireBlock` douse and `placeLiquid`.

A scripted check confirmed that every A–M class declaring `updateShape`, `canSurvive`, `neighborChanged`, `onPlace`, `affectNeighborsAfterRemoval`, `tick` or `getAnalogOutputSignal` is named in Calcite's dispatcher for that hook (`worldgen/shapes.calx`, `worldgen/survive.calx`, `world/block_updates.calx`, `world/sources.calx`, `world/analog_output.calx`). I stopped the same check for `getStateForPlacement` (`world/placing.calx`) before it finished, so placement wasn't checked this way. For `entityInside`, the only class not named in `inside.calx` is `ButtonBlock`, and arrows press buttons through `sources.arrow_press` (D479). Every `levelEvent` and every server-side `playSound` sound event in the slice is in Calcite.

## Notes for other slices and cleanup (not gaps here)

- `TrapDoorBlock.neighborChanged` (T slice) has the same missing `BLOCK_OPEN`/`BLOCK_CLOSE`: its `playSound` posts the event (`TrapDoorBlock.java:108-113`), and Calcite's branch only plays the sound (`block_updates.calx:755-771`).
- `SweetBerryBushBlock.useWithoutItem` (S slice) has the same missing `BLOCK_CHANGE` on picking (`SweetBerryBushBlock.java:129`, `level.calx:3807-3825`).
- Stale comments that say something is missing when it's done:
  - `block_use.calx:631-632`: "Calcite has no mobs"; fences bind leashes at `network.calx:45358`.
  - `random_ticks.calx:663-667`: propagule `advanceTree` "which Calcite doesn't yet"; it calls `trees.advance_tree`.
  - `flowing.calx:6-7`: drops of washed-away blocks "aren't in Calcite yet"; `spread_to` calls `drop_resources`.
  - `network.calx:38235`: "isn't a lightning rod, which Calcite hasn't yet"; it uses `rod_at`.

## Coverage

Gone through, against Calcite:
- Fluids: `FlowingFluid`, `WaterFluid`, `LavaFluid`, `Fluid`, `FluidState`.
- Blocks:
  - `AbstractBedBlock`, `AbstractCandleBlock`, `AbstractCauldronBlock`, `AmethystBlock`, `AnvilBlock`, `BambooStalkBlock` (random tick)
  - `BaseFireBlock`, `BasePressurePlateBlock`, `BeehiveBlock`, `BellBlock`, `BigDripleafBlock`, `BrushableBlock` (fall)
  - `ButtonBlock`, `CakeBlock`, `CampfireBlock`, `CandleBlock`, `CandleCakeBlock`, `CauldronBlock`, `CaveVines`
  - `ChestBlock` (sounds), `ChiseledBookShelfBlock`, `ChorusFlowerBlock` (projectile), `CocoaBlock`, `CommandBlock` (`setPlacedBy`)
  - `ComparatorBlock` (use), `ComposterBlock`, `CopperBulbBlock`, `CopperGolemStatueBlock` (use), `CrafterBlock` (neighbour, `setPlacedBy`)
  - `CreakingHeartBlock`, `CropBlock` (random tick), `DaylightDetectorBlock`, `DecoratedPotBlock`, `DiodeBlock`, `DispenserBlock`
  - `DoorBlock`, `DoublePlantBlock`, `DragonEggBlock`, `DriedGhastBlock` (`setPlacedBy`, random tick), `EyeblossomBlock`, `FarmlandBlock`
  - `FenceBlock`, `FenceGateBlock`, `FireBlock`, `FlowerPotBlock`, `FrostedIceBlock`, `GrowingPlantHeadBlock`, `HopperBlock` (neighbour)
  - `IceBlock`, `JukeboxBlock`, `KelpBlock`, `LayeredCauldronBlock`, `LecternBlock`, `LeverBlock`, `LightBlock`, `LightningRodBlock`
  - `LiquidBlock`, `LeavesBlock` (ticks), `MangrovePropaguleBlock` (random tick), `MossyCarpetBlock` (`setPlacedBy`)
- Block entities: `BeehiveBlockEntity`, `BellBlockEntity`, `CampfireBlockEntity`, `ContainerOpenersCounter`, `CreakingHeartBlockEntity`, `DaylightDetector` ticker, `JukeboxBlockEntity` ticker, `CrafterBlockEntity` ticker.

Not gone through in depth (only the dispatch check, game events, level events and sounds above). The next round can pick these up:
- Blocks:
  - `AttachedStemBlock`, `AzaleaBlock`, `BambooSaplingBlock`, `BannerBlock`, `BarrelBlock`, `BarrierBlock`, the `BaseCoral*` classes
  - `BaseRailBlock` and `DetectorRailBlock` in detail, `BaseTorchBlock`, `BeaconBlock`, `BubbleColumnBlock` (`entityInside`), `BuddingAmethystBlock`
  - `CactusBlock` (random tick, cactus flower), `CalibratedSculkSensorBlock`, `CarvedPumpkinBlock` (golem patterns), `ChorusFlowerBlock`/`ChorusPlantBlock` growth
  - `ConcretePowderBlock`, `ConduitBlock`, `CopperChestBlock`, `CoralBlock`, `DropExperienceBlock`, `EndGatewayBlock`, `EndPortalBlock`
  - `EndPortalFrameBlock`, `FallingBlock`, `FlowerBedBlock`, `GlowLichenBlock`/`MultifaceSpreader`, `GrassBlock`, `HangingMossBlock`, `HangingRootsBlock`
  - `HoneyBlock`, `HugeMushroomBlock`, `InfestedBlock`, `IronBarsBlock`, `JigsawBlock`, `LeafLitterBlock`, `LilyPadBlock`, `MagmaBlock`
  - `MangroveRootsBlock`, `MudBlock`, `MushroomBlock`, `MyceliumBlock`
- Block entities: `AbstractFurnaceBlockEntity`, `BeaconBlockEntity`, `BrewingStandBlockEntity`, `BrushableBlockEntity`, `CalibratedSculkSensorBlockEntity`, `CommandBlockEntity`, `ConduitBlockEntity`, `CrafterBlockEntity` (crafting), `DecoratedPotBlockEntity`, `DispenserBlockEntity`, `HopperBlockEntity`, `JigsawBlockEntity`, `LecternBlockEntity`, and the banner, sign and pattern data classes.
