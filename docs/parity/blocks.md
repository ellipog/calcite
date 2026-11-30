# Blocks and block entities: what Calcite lacks against vanilla 26.3

Calcite's per-method class dispatch (`onPlace`, `affectNeighborsAfterRemoval`, `neighborChanged`, `tick`, `randomTick`, `updateShape`, `canSurvive`, `mayPlaceOn`, `handlePrecipitation`, signals, `getAnalogOutputSignal`, `getStateForPlacement`, `canBeReplaced`, `setPlacedBy`, `useItemOn`, `useWithoutItem`) names every declaring class in `generated/26.3/block_flags.json` except the ones in this table (`coverage.calx` → `coverage.txt`). `attack`, `stepOn`, `fallOn`, `bounceOn`, `playerWillDestroy`, `playerDestroy`, `spawnAfterBreak`, `triggerEvent`, bone meal, `onLand`/`onBrokenAfterFall`, pick block and the block entity tickers were checked by hand and are complete apart from the rows below. Paths are under `src/`.

| vanilla class | overrides Calcite lacks | where in Calcite | size |
| --- | --- | --- | --- |
| **Redstone** | | | |
| `TestBlock` | `tick` (`TestBlockEntity.reset`: clears `triggered`, a START block unpowered and its neighbours told) falls through to `Unimplemented "tick of TestBlock"`. `getStateForPlacement` (mode from the item's `block_state`) is missing, so the `test_block` item places nothing. `useWithoutItem` for an op only says "Editing minecraft:test_block" and sends nothing | world/block_updates.calx:1295; world/placing.calx:1122; world/block_use.calx:764-768 | s |
| `TargetBlock` | `onProjectileHit` from any projectile but an arrow or trident (snowball, egg, potion, XP bottle, wind charge, shulker bullet, llama spit, firework rocket, fishing hook): no signal, no 20-tick reset and no `target_hit` trigger. `struck_missing` only reports it | world/thrown.calx:1560 (`struck_missing`), callers world/entities.calx:7304, 7384, 7857, 7892, 8044 and world/thrown.calx:777 | s |
| `NoteBlock` (under a player head) | `triggerEvent` with the `custom_head` instrument: the head's `note_block_sound` throws instead of playing | world/block_updates.calx:409-412 | xs |
| **Plants** | | | |
| `CropBlock` (wheat, carrots, potatoes, beetroots, torchflower crop) | `entityInside`: a ravager breaks the crop with drops under `mob_griefing`. `touch_block` has no `CropBlock` arm and returns `Touched.Nothing` | world/inside.calx:811-898 | xs |
| `PitcherCropBlock` | `entityInside`: same ravager break as `CropBlock` | world/inside.calx:811-898 | xs |
| `EyeblossomBlock` | `entityInside`: a bee in an open eyeblossom gets Poison for 25 ticks (not on peaceful, not if it's already poisoned). Bees exist (mob.calx `BEE`), but the doc comment at inside.calx:810 marks this as not done | world/inside.calx:810, 897 | xs |
| `LilyPadBlock` | `entityInside`: a boat breaks the lily pad (`destroyBlock` with drops, the boat as breaker). The boat code only leaves it out of friction | world/inside.calx:811-898; world/boat.calx:663 | xs |
| `FrogspawnBlock` | `entityInside`: a falling block entity destroys it | world/inside.calx:811-898; world/falling_block.calx:240 | xs |
| `VineBlock` | `getStateForPlacement` (face clicked and existing faces merged) is missing: placing the `vine` item reports "Placing minecraft:vine, a VineBlock" and places nothing | world/placing.calx:1122 | s |
| `MultifaceBlock` (`resin_clump`; inherited by `GlowLichenBlock` and `SculkVeinBlock` through `MultifaceSpreadeableBlock`) | `getStateForPlacement` (face clicked, faces added to an existing block, waterlogged) is missing, so `glow_lichen`, `sculk_vein` and `resin_clump` items place nothing. Only `canBeReplaced` is there | world/placing.calx:1122 (fallthrough; only placing.calx:488 names it, for `canBeReplaced`) | s |
| `SpeleothemBlock` (`PointedDripstoneBlock`, sulfur spike) | `onProjectileHit`: a trident moving faster than 0.6 breaks it (`mayInteract` and `mayBreak`). `block_reacts` has no speleothem arm | server/network.calx:25344-25455; world/arrow.calx:975-984 | xs |
| `ChorusFlowerBlock` | `onProjectileHit` from non-arrow projectiles (breaks with drops). Arrows work | world/thrown.calx:1560 | xs |
| `BigDripleafBlock` | `onProjectileHit` from non-arrow projectiles (tilts to full). Arrows work | world/thrown.calx:1560 | xs |
| `SnifferEggBlock` | `onPlace`: the `BLOCK_PLACE` game event isn't posted (the code says so), so sculk sensors don't hear it | world/block_updates.calx:246-258 | xs |
| **Containers** | | | |
| Lockable containers (`BaseContainerBlockEntity`: chest, trapped chest, barrel, furnaces, dispenser, dropper, hopper, shulker box, brewing stand, beacon, crafter) | `useWithoutItem` → `canOpen`: `LockCode.canUnlock` is missing, so a container with a `lock` component never opens (reported missing) | world/containers.calx:323-334 | s |
| `LecternBlock` | Resolving a written book's text (selectors, scores, NBT) when it's put on the lectern. Clicks in the lectern menu are only reported | world/block_use.calx:460; server/network.calx:14161 | s |
| `DecoratedPotBlock` | `onProjectileHit` from non-arrow projectiles (crack and break). A projectile `can_break` component (adventure mode) is reported missing for arrows too | world/thrown.calx:1560; server/network.calx:25416, 25562 | xs |
| `ComposterBlock` | `useItemOn`: a compostable whose `layers` is an inline number provider, or a key other than vanilla's four `compostable/*`, throws | world/block_use.calx:1818-1839 | xs |
| `CopperGolemStatueBlock`, `WeatheringCopperGolemStatueBlock` | `useItemOn` with a non-axe, non-honeycomb item: cycling the pose (state, sound, game event). It returns Done and says "Posing copper golem statues" | world/block_use.calx:366-374 | xs |
| `DispenserBlock` | Enchantment effects on a dispensed projectile as it spawns. A dispensed shulker box whose item components don't map to block entity data throws | server/network.calx:14892; world/dispenser.calx:563 | xs |
| `BeehiveBlockEntity` | An occupant that isn't a bee (for example one put in with `/data`) is never released | world/block_entity_ticks.calx:552-555 | xs |
| **Fire and explosives** | | | |
| `BeehiveBlock` | `onExplosionHit` → `angerNearbyBees` is missing (the comment still says Calcite has no bees, but `anger_nearby_bees` exists at network.calx:45401). `getDrops`: blown up by primed TNT, a creeper, a wither skull, the wither or a TNT minecart, the hive lets its bees out (`EMERGENCY`); now they're lost | world/explosion.calx:316-356 | s |
| `TntBlock` | `useItemOn` in adventure mode with a `can_break` item, and `onProjectileHit` by an arrow with `can_break`: both reported missing | world/block_use.calx:960; server/network.calx:25416, 25562 | xs |
| **Sculk** | | | |
| `SculkShriekerBlock` | `stepOn` via `tryGetPlayer`: a mob ridden or controlled by a player, and an item a player threw, are reported missing instead of shrieking | world/living.calx:3208-3216; world/body.calx:887-889 | xs |
| `SculkBlock` (`SculkSpreader` charge replacing a block) | `pushEntitiesUp` when the block it replaces is lower than a full block | world/sculk_spread.calx:454 | xs |
| **Spawners** | | | |
| `SpawnerBlock` / `SpawnerBlockEntity` (`BaseSpawner.serverTick`) | Spawn data whose entity isn't one Calcite reads ("A spawner's {name}"). Mobs whose spawner spawn rule Calcite lacks (`spawner_rules` returns none, as for the silverfish) | server/network.calx:23554, 23742; world/natural.calx:1887-1900, 2001 | m |
| `TrialSpawnerBlock` / `TrialSpawnerBlockEntity` | Species Calcite doesn't have ("A trial spawner's {name}"), a spawn rule missing for its mob, and a spawn egg used on it to set its mob (`overrideEntityToSpawn`) | server/network.calx:21945, 22001, 68966 | s |
| **Portals** | | | |
| `EndGatewayBlock` / `TheEndGatewayBlockEntity` | `getPortalDestination` / `findOrCreateValidTeleportPos` for an entity that isn't a player going through a gateway with no exit yet (`GatewayExit.Missing`). Exit creation where the chunks it reads aren't full | server/level.calx:10791-10796, 2817 | m |
| `NetherPortalBlock` | `getPortalDestination` for entities when the far chunks aren't loaded yet (vanilla waits a tick), or when there's no way out (vanilla keeps the entity where it is). An entity that can't be read again on the other side | server/network.calx:37767, 38475, 38479, 38501 | m |
| `EndPortalBlock` | `teleportSameDimension`, and an ender pearl leaving the End whose owner hasn't seen the credits | server/network.calx:38484, 38586 | s |
| `EndPortalFrameBlock` (via `EnderEyeItem.useOn`) | `pushEntitiesUp` for players standing on the frame when an eye fills it | server/network.calx:43254 | xs |
| **Technical (game master blocks)** | | | |
| `CommandBlock` | `setPlacedBy`: `TrackOutput` from `send_command_feedback`, `automatic` for chain and repeating blocks, `setPoweredAndUpdate` (reported unimplemented). `useWithoutItem` for an op (`openCommandBlock`, its data sent to the client) only says "Editing" | server/network.calx:44674; world/block_use.calx:764-768 | s |
| `StructureBlock` | `setPlacedBy` (`createdBy` sets the author). `useWithoutItem` edit screen data for an op | server/network.calx:44674; world/block_use.calx:764-768 | xs |
| `JigsawBlock` / `JigsawBlockEntity` | `useWithoutItem` edit screen data for an op. `generate` from `ServerboundJigsawGenerate` (`JigsawPlacement.generateJigsaw`) | world/block_use.calx:764-768; server/network.calx:45902-45907 | l |
| `TestInstanceBlock` | `useWithoutItem` edit screen data for an op | world/block_use.calx:764-768 | xs |
| **Falling blocks** | | | |
| `FallingBlock` (`FallingBlockEntity` landing) | Block entity data carried by the entity (`block_data`, for example from a summon) isn't applied to the placed block | server/network.calx:17019-17021 | xs |
| **Other** | | | |
| `AmethystBlock` (amethyst block, budding amethyst, clusters and buds) | `onProjectileHit` chime from non-arrow projectiles. Arrows work | world/thrown.calx:1560 | xs |
| `BellBlock` | `onProjectileHit` ring from non-arrow projectiles. Arrows work | world/thrown.calx:1560 | xs |
| `SignBlock` | `useWithoutItem` click events whose commands need op permission | world/block_use.calx:1291 | xs |
| `PotentSulfurBlock` | Nausea from its eruption on an armor stand | server/network.calx:5747 | xs |
| 25 `entityInside` classes hit by a firework rocket (`BaseFireBlock`, `BasePressurePlateBlock`, `BigDripleafBlock`, `BubbleColumnBlock`, `ButtonBlock`, `CactusBlock`, `CampfireBlock`, `CropBlock`, `DetectorRailBlock`, `EndGatewayBlock`, `EndPortalBlock`, `EyeblossomBlock`, `FrogspawnBlock`, `HoneyBlock`, `HopperBlock`, `LavaCauldronBlock`, `LayeredCauldronBlock`, `LilyPadBlock`, `NetherPortalBlock`, `PitcherCropBlock`, `PowderSnowBlock`, `SweetBerryBushBlock`, `TripWireBlock`, `WebBlock`, `WitherRoseBlock`) | `entityInside` as `FireworkRocketEntity.onHitBlock` runs it: nothing happens, it's only reported | world/thrown.calx:1573 (`rocket_inside_missing`); world/entities.calx:7888 | m |
