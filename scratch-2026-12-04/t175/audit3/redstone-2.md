# redstone-2: gap audit (round 2, CAL-520)

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `SculkSensorBlock.stepOn` | Vanilla skips the step when the entity is a warden (`!entity.is(EntityTypes.WARDEN)`). Calcite's mob step has no warden check, so a warden walking over an inactive sensor force-schedules a `STEP` vibration. The sensor then activates: power, tendril clicking, resonance and the clicking sound. This shows up in every ancient city. | `src/world/mob.calx:9500` (`Stepped.Sensor(at) => self.living.sensor_step(...)` for any species); `src/world/living.calx:3424`; `src/server/network.calx:19590` (`force_step`) | xs | vanilla `SculkSensorBlock.java:91-99`; no `WARDEN` test in `tick_rest` (mob.calx:9441-9500) |
| `SculkShriekerBlockEntity.tryGetPlayer` (in `VibrationUser.canReceiveVibration` and `onReceiveVibration`) | Vanilla traces the source of `sculk_sensor_tendrils_clicking` back to a player in four ways: the player, the player controlling the entity, a projectile's owner, or an `ItemEntity`'s owner. Calcite sets `EventSource.responsible` only when a player is the direct source, so the shrieker refuses everything else. Example: a player's arrow, a ridden horse or boat, or a dropped item sets off a sensor, and the shrieker beside it never shrieks or warns. On arrival, Calcite also looks up a player only by the vibration's source or owner UUID (`slot_of_uuid`). It never resolves a controlling passenger or an item's owner. | `src/world/game_events.calx:180` (`source.responsible == none`); `responsible` set only at `src/server/network.calx:84584`; `src/world/entities.calx:1058-1070` (`event_source` never sets it); `src/server/level.calx:10788` (`source_of`: only players have it); `src/server/network.calx:6495-6497` | s | vanilla `SculkShriekerBlockEntity.java` `tryGetPlayer` and `VibrationUser.canReceiveVibration`/`onReceiveVibration` |
| `ShulkerBoxBlock.playerWillDestroy` (creative) | Vanilla's `!shulkerBoxBlockEntity.isEmpty()` runs `RandomizableContainerBlockEntity.isEmpty`, which calls `unpackLootTable(null)`. So a creative player breaking a box whose loot is still unrolled gets loot rolled for no one: no luck, no `THIS_ENTITY`, no `player_generates_container_loot` trigger. Calcite counts only the saved `Items`. It finds none, so it runs `unpack_for(con)`, which rolls the loot *for the player* and then drops the box whole. | `src/server/network.calx:51129-51136` (`holds_items` then `unpack_for(mut con, ...)`) | xs | vanilla `RandomizableContainerBlockEntity.java:49-52`, `ShulkerBoxBlock.playerWillDestroy` |
| `VibrationSystem.User.isValidVibration` (`getListenableEvents`), `GameEventTags.IGNORE_VIBRATIONS_SNEAKING` | Calcite hard-codes the game-event tags as lists of names instead of reading them from the data packs: `#vibrations` (as `frequency != 0`), `#shrieker_can_listen`, `#warden_can_listen`, `#allay_can_listen` (only `note_block_play`) and `#ignore_vibrations_sneaking`. A data pack that edits these tags has no effect. For example, removing `step` from `#vibrations` still lets sensors hear steps, and events added to `#warden_can_listen` aren't heard by wardens. | `src/world/vibrations.calx:16` (`frequency`), `:319` (`ignored_sneaking`); `src/world/game_events.calx:132` (`warden_listens`), `:174` (`listens`), `:100` (allay); searched `src` for `tags/game_event`, `game_event_tag`: none | s | vanilla `VibrationSystem.User.isValidVibration`, `SculkShriekerBlockEntity.VibrationUser.getListenableEvents`; `data/minecraft/tags/game_event/*.json` |
| `RedstoneWireBlock.updatePowerStrength` / `ExperimentalRedstoneWireEvaluator`, `ExperimentalRedstoneUtils.initialOrientation`, `CollectingNeighborUpdater.MultiNeighborUpdate` (orientation order) | Calcite always uses the default evaluator. With the `redstone_experiments` feature flag on, vanilla uses the experimental wire evaluator. It also orders the neighbour updates of diodes, observers and wire by `Orientation`, which draws `Orientation.random` from the level's random. Calcite reads the flag name, but its wire and diodes never check it. | `src/world/block_updates.calx:1767` (`wire_power`, default only); `src/storage/level.calx:35` (flag named, unused); comment at `src/server/network.calx:51934` ("experimental redstone, which Calcite doesn't have"); searched `src` for `ExperimentalRedstone`, `REDSTONE_EXPERIMENTS`: none | l | vanilla `RedstoneWireBlock.java:264-276`, `ExperimentalRedstoneUtils.java:9-21`, `DiodeBlock.updateNeighborsInFront` |
| `VaultSharedData.updateConnectedPlayersWithinRange` | Vanilla replaces `connectedPlayers` with a `Collectors.toSet()` `HashSet<UUID>`, so the saved `shared_data.connected_players` and the copy in the block entity's update packet are in HashSet bucket order. Calcite keeps them in player-slot order. With 2 or more players by a vault, the save and the packet bytes differ. The trial spawner already does this ordering (`in_set_order`, CAL-461); the vault doesn't. | `src/server/network.calx:25260` (`vault_connect` builds `found` in `trial_players` slot order); `src/world/vault.calx:201` (`set_connected` keeps that order) | xs | vanilla `VaultSharedData.java:67-79`, `UUIDUtil.CODEC_LINKED_SET` |
| `VibrationSystem.User.onDataChanged` → `BlockEntity.setChanged` → `Level.updateNeighbourForOutputSignal` | When a sensor's or shrieker's vibration data changes, Calcite doesn't tell the comparators around it. In vanilla, every change calls `setChanged` and so `updateNeighbourForOutputSignal`: a vibration chosen, each travel tick while it's on its way, and its arrival. Those comparators then run `checkTickOnNeighbor`. Calcite only writes the `listener` tag. | `src/world/game_events.calx:324` (`set_block_entity_value` only); `src/server/level.calx:11399-11417` (no output-signal update); `src/world/block_entity_ticks.calx:250-275` | xs | vanilla `VibrationSystem.Ticker.tick`, `SculkSensorBlockEntity.VibrationUser.onDataChanged`, `BlockEntity.setChanged(level,pos,state)` |
| `StructureBlockEntity.saveStructure` (`getOrCreate` + `setAuthor`) | Example: a SAVE-mode block sized 0 names a template that exists only in vanilla's data. Vanilla's `getOrCreate` loads that template, fills nothing and sets its author, so a later LOAD of it reports that author. Calcite returns none and leaves the template's author as `?`. Calcite's own comment says it leaves this to vanilla's data. | `src/server/level.calx:7124-7131` (`if self.vanilla_template(id) { return none }`) | xs | vanilla `StructureBlockEntity.java:319-359` |
| `StructureBlockEntity.getEnclosingBoundingBox` (`detectSize`) | Vanilla's `findBlocksIn` reads every block state within ±80 blocks across the whole height. `ServerLevel.getBlockState` loads any chunk that isn't loaded, so corner blocks in unloaded chunks are found. Calcite scans only the block entities of chunks it has loaded. | `src/server/level.calx:7292-7330` (`block_entities_of(k)`) | xs | vanilla `StructureBlockEntity.getEnclosingBoundingBox` |
| `SculkVeinBlock.attemptPlaceSculk` → `Block.pushEntitiesUp` | For a block a data pack adds to `#sculk_replaceable` whose collision shape isn't one full-width box from the floor, Calcite reports unimplemented and pushes nothing. | `src/world/sculk_spread.calx:463`, `:468` (`unimplemented(...)`) | xs | Calcite's own `unimplemented` |
| `TrialSpawner.spawnMob` | Two unimplemented paths. First, a trial spawner whose mob type's spawn rule has no "spawner form" in Calcite reports "A trial spawner's spawn rules for its mob" and spawns nothing. Second, an entity type Calcite stores but doesn't run reports "A trial spawner's {name}". | `src/server/network.calx:24772`, `:24968` | m | Calcite's own `unimplemented`; `src/world/natural.calx:2100` ("None for a rule whose spawner form Calcite hasn't") |

## Stale comments

- `src/world/game_events.calx:8`: "Entities' listeners are said to be missing." But `post` handles allay, warden and jukebox listeners (`game_events.calx:74-118`).
- `src/server/network.calx:24317-24318`: "An ominous trial spawner's item spawners are said to be missing." But `trial_item_spawner` (`network.calx:25034`) runs `spawnOminousOminousItemSpawner` and is called at `network.calx:24351`.

## Vanilla classes covered

Compared line by line, with no gap found beyond the table:

- `RedstoneWireBlock`: `getBlockSignal`, `checkCornerChangeAt`, `onPlace`, `affectNeighborsAfterRemoval`, `updateNeighborsOfNeighboringWires`, `neighborChanged`
- `DefaultRedstoneWireEvaluator`, `RedstoneWireEvaluator.getIncomingWireSignal`, including the 7-element `HashSet` bucket order (`Vec3i.hashCode`, `HashMap.hash`)
- `DiodeBlock`: `tick`, `neighborChanged`, `checkTickOnNeighbor`, `getInputSignal`, `getAlternateSignal`, `shouldPrioritize`, `updateNeighborsInFront`
- `SignalGetter.getControlInputSignal`
- `RepeaterBlock`: `isLocked`, `updateShape`, delay
- `ComparatorBlock`: `getInputSignal` with item frame, `calculateOutputSignal`, `shouldTurnOn`, `checkTickOnNeighbor`, `refreshOutputState`
- `ObserverBlock`: `tick`, `updateShape`/`startSignal`
- `TargetBlock`: `getRedstoneStrength`, `updateRedstoneOutput`, `tick`, arrow durations
- `PoweredRailBlock`: `findPoweredRailSignal`, `isSameRailWithPower`, `updateState`
- `DetectorRailBlock`: `checkPressed`, `updatePowerToConnected`, `tick`, `getSearchBB`, analog output hook
- `RailBlock.updateState`
- `BaseRailBlock`: `neighborChanged`, `shouldBeRemoved`, `affectNeighborsAfterRemoval`
- `PistonStructureResolver`: `resolve`, `addBlockLine`, `reorderListAtCollision`, `addBranchingBlocks`, `isSticky`, `canStickToEachOther`
- `PistonBaseBlock.isPushable`
- `SculkSensorBlock`: `tick`, `activate`, `deactivate`, `tryResonateVibration` (pitch table), `stepOn` (apart from the warden), `canActivate`
- `CalibratedSculkSensorBlock` and its block entity: back signal, radius 16, active ticks 10
- `SculkSensorBlockEntity.VibrationUser`: `canReceiveVibration`, `onReceiveVibration`, `last_vibration_frequency`
- `VibrationSystem.Listener`: `handleGameEvent`, `forceScheduleVibration`, `isOccluded`
- `VibrationSystem.Ticker`: select, reload particle, `receiveVibration`, adjacent chunks ticking
- `VibrationSelector`
- `VibrationInfo` codec
- frequency table vs `#vibrations`
- `SculkSpreader`: `updateCursors` with merge, the charge map's fastutil order and the 3006 data; `ChargeCursor.update`, `getValidMovementPos`, `isMovementUnobstructed`; `addCursors`
- `SculkBehaviour.DEFAULT`
- `SculkBlock`: `attemptUseCharge`, `getDecayPenalty`, `canPlaceGrowth`, growth state
- `SculkVeinBlock`: `regrow`, `onDischarged`, `attemptUseCharge`, `attemptPlaceSculk`, `hasSubstrateAccess`
- `SculkShriekerBlockEntity`: `tryShriek`, `tryToWarn`, `shriek`, `canRespond`, `tryRespond`, `playWardenReplySound`, `trySummonWarden` (apart from `tryGetPlayer`)
- `ShulkerBoxBlockEntity`: `updateAnimation`, `moveCollidedEntities` (deferral recorded in D695/D705), `triggerEvent`, `startOpen`/`stopOpen`
- `ShulkerBoxBlock`: `canOpen`, `getDrops` contents, creative whole drop
- `SnifferEggBlock`: `tick`, `onPlace`
- `BigDripleafBlock`: `tick`, `entityInside`, `neighborChanged`, `setTilt`, `resetTilt`, tilt sounds and delays
- `SmallDripleafBlock`, `SeaPickleBlock`, `SeagrassBlock`: `performBonemeal`
- `StemBlock`: `randomTick`, `performBonemeal`
- `SugarCaneBlock.randomTick`
- `VineBlock`: `randomTick`, `canSpread`, `copyRandomFaces`
- `ChangeOverTimeBlock`: `changeOverTime`, `getNextState`
- `WeatheringCopperDoorBlock.randomTick` (lower half)
- `WeatheringCopperChestBlock.randomTick`
- `CopperChestBlock.updateShape` (exists)
- `WeatheringCopperGolemStatueBlock`: weathering and `removeStatue` (exists)
- `TrapDoorBlock.neighborChanged`
- `TrappedChestBlockEntity.signalOpenCount`
- `PotentSulfurBlock`: `validBlockState`, ticker dispatch
- `SulfurSpikeBlock`: growth length 2, landing event 1052
- `StructureBlock`: `neighborChanged`, `trigger`
- `StructureBlockEntity`: `placeStructure`, `placeStructureIfSameSize`, `loadStructureInfo`
- `TheEndGatewayBlockEntity`: `portalTick`, `triggerCooldown` (D592-D595)
- `VaultBlockEntity.Server`: `tick`, `tryInsertKey`, `unlock`, `cycleDisplayItemFromLootTable`, `playInsertFailSound`
- `VaultState`: `tickAndGetNext`, `onEnter`/`onExit`, `ejectResultItem`
- `VaultServerData.addToRewardedPlayers` (cap of 128)
- `TrialSpawnerState`: `tickAndGetNext`, `spawnOminousOminousItemSpawner`, `calculatePositionToSpawnSpawner`, `selectEntityToSpawnItemAbove`
- `TrialSpawnerStateData` set order (already `in_set_order`)

## Not covered (for the next round)

- `TrialSpawner.spawnMob` placement details: `spawner_place`, the entity read, the 3011/3012 events
- `TrialSpawner.ejectReward` loot roll
- `TrialSpawnerStateData`: `tryDetectPlayers` internals beyond what's shown, `getDispensingItems` seeding (`lowResolutionPosition`), `countAdditionalPlayers`, `PlayerDetector.detect` variants and its `EntitySelector`
- `TrialSpawnerConfig`/`TrialSpawnerConfigs` codec defaults
- `VaultConfig`/`VaultServerData` codecs
- `VaultBlockEntity` save/load and update tag
- `RailState.place`/`connectTo` (the rail shape solver), which was only skimmed
- `StructureBlockEntity`: `fillFromWorld` block ordering, the `saveStructure(true)` disk write, `usedBy`/`isPowered` load and save, `createRandom`
- `ShulkerBoxBlock` `getBlockSupportShape` while open: no Calcite match found for `SHAPES_OPEN_SUPPORT`, but there was no time to trace what support-shape callers would see
- `SculkCatalystBlockEntity.CatalystListener` (outside this slice)
- `SeagrassBlock` and `SmallDripleafBlock` placement/`updateShape` (hooks covered in round 1)
- `WeatheringCopperBulbBlock`, `WeatheringLightningRodBlock`, `WeatheringLanternBlock`, `WeatheringCopperBarsBlock` and `WeatheringCopperChainBlock` own hooks beyond weathering
- the `CopperGolemStatueBlock.useItemOn` pose cycling
