# Brain behaviours

[Checklist](../checklist.md)

| Brain behaviour | Entities that use it | Sessions | coverage.md | Calcite | Differs | Seen |
|---|---|---|---|---|---|---|
| `AcquirePoi` | villager | `traders`, `cure`, `villager` +140 | no | 12 | L | H |
| `ActivityData` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +370 | no | 3 | L | H |
| `AnimalMakeLove` | armadillo, axolotl, camel, camel_husk, frog, goat, hoglin, nautilus +1 | `armadillo`, `requeue`, `brush` +112 | no | 10 | L | H |
| `AnimalPanic` | allay, armadillo, camel, camel_husk, copper_golem, frog, goat, happy_ghast +3 | `armadillo`, `requeue`, `brush` +143 | no | 8 | L | H |
| `ArmadilloBallUp` | armadillo | `armadillo`, `requeue`, `brush` +13 | no | 5 | L | H |
| `ArmadilloPanic` | armadillo | `armadillo`, `requeue`, `brush` +13 | no | 5 | L | H |
| `AssignProfessionFromJobSite` | villager | `traders`, `cure`, `villager` +140 | no | 5 | L | H |
| `BabyFollowAdult` | armadillo, axolotl, camel, camel_husk, goat, happy_ghast, hoglin | `armadillo`, `requeue`, `brush` +99 | no | 2 | M | H |
| `BackUpIfTooClose` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `BecomePassiveIfMemoryPresent` | hoglin | `ridden-break`, `hoglin-kill`, `hoglins` +12 | no | 2 | M | H |
| `Brain` | allay, armadillo, armor_stand, axolotl, bat, bee, blaze, bogged +86 | `dig`, `dig-creative`, `place-creative` +1132 | no | 241 | L | H |
| `CamelPanic` | camel, camel_husk | `camel-mob-rider`, `goat-ram-stand`, `camel-water` +19 | no | 4 | L | H |
| `CelebrateVillagersSurvivedRaid` | villager | `traders`, `cure`, `villager` +140 | no | 8 | L | H |
| `ChargeAttack` | nautilus, zombie_nautilus | `water-effects`, `variant-eggs`, `nether-water` +22 | no | 21 | L | H |
| `CopyMemoryWithExpiry` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 4 | L | H |
| `CountDownCooldownTicks` | allay, armadillo, axolotl, camel, camel_husk, copper_golem, frog, goat +5 | `armadillo`, `requeue`, `brush` +151 | no | 2 | M | H |
| `Croak` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | yes | 14 | L | H |
| `CrossbowAttack` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 14 | L | H |
| `Digging` | sniffer, warden | `farm-16`, `warden-ice`, `lent-sources` +31 | yes | 30 | L | H |
| `DismountOrSkipMounting` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `Emerging` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 14 | L | H |
| `EraseMemoryIf` | axolotl, hoglin, piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +72 | no | 3 | L | H |
| `FeelingHappy` | sniffer | `farm-16`, `sniffers`, `sniffer-breed` +4 | no | 4 | L | H |
| `FinishedDigging` | sniffer | `farm-16`, `sniffers`, `sniffer-breed` +4 | no | 4 | L | H |
| `FollowTemptation` | armadillo, axolotl, camel, camel_husk, frog, goat, happy_ghast, nautilus +3 | `armadillo`, `requeue`, `brush` +123 | no | 2 | M | H |
| `ForceUnmount` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 10 | L | H |
| `GiveGiftToHero` | villager | `traders`, `cure`, `villager` +140 | no | 11 | L | H |
| `GoAndGiveItemsToTarget` | allay | `spawner-pathfinders`, `dispense-more`, `allay-dupe` +17 | no | 5 | L | H |
| `GoToClosestVillage` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `GoToPotentialJobSite` | villager | `traders`, `cure`, `villager` +140 | no | 5 | L | H |
| `GoToTargetLocation` | piglin, warden | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +79 | no | 4 | L | H |
| `GoToWantedItem` | allay, piglin, villager | `traders`, `cure`, `villager` +205 | no | 4 | L | H |
| `HarvestFarmland` | villager | `traders`, `cure`, `villager` +140 | no | 12 | L | H |
| `InsideBrownianWalk` | villager | `traders`, `cure`, `villager` +140 | no | 3 | L | H |
| `InteractWith` | piglin, piglin_brute, villager | `traders`, `cure`, `villager` +190 | no | 11 | L | H |
| `InteractWithDoor` | copper_golem, piglin, piglin_brute, villager | `traders`, `cure`, `villager` +208 | no | 3 | L | H |
| `JumpOnBed` | villager | `traders`, `cure`, `villager` +140 | no | 20 | L | H |
| `LocateHidingPlace` | villager | `traders`, `cure`, `villager` +140 | no | 4 | L | H |
| `LongJump` | breeze | `breezes`, `breeze-deflect`, `breeze-pierce` +4 | no | 20 | L | H |
| `LongJumpMidJump` | frog, goat | `spawner-kinds`, `item-functions`, `lurk-boat` +35 | no | 6 | L | H |
| `LongJumpToPreferredBlock` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | no | 4 | L | H |
| `LongJumpToRandomPos` | frog, goat | `spawner-kinds`, `item-functions`, `lurk-boat` +35 | no | 10 | L | H |
| `LookAndFollowTradingPlayerSink` | villager | `traders`, `cure`, `villager` +140 | no | 4 | L | H |
| `LookAtTargetSink` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +370 | no | 11 | L | H |
| `MeleeAttack` | axolotl, creaking, hoglin, piglin, piglin_brute, warden, zoglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +124 | no | 5 | L | H |
| `Mount` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | yes | 17 | L | H |
| `MoveToSkySeeingSpot` | villager | `traders`, `cure`, `villager` +140 | no | 3 | L | H |
| `MoveToTargetSink` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +370 | no | 17 | L | H |
| `PlayDead` | axolotl | `spawner-kinds`, `axolotl-flowing`, `egg-components` +13 | no | 12 | L | H |
| `PlayTagWithOtherKids` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `PoiCompetitorScan` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `PrepareRamNearestTarget` | goat | `item-functions`, `lurk-boat`, `lurk-ping` +21 | no | 8 | L | H |
| `RamTarget` | goat | `item-functions`, `lurk-boat`, `lurk-ping` +21 | no | 13 | L | H |
| `RandomLookAround` | armadillo, camel, camel_husk | `armadillo`, `requeue`, `brush` +34 | no | 4 | L | H |
| `RandomSitting` | camel, camel_husk | `camel-mob-rider`, `goat-ram-stand`, `camel-water` +19 | no | 5 | L | H |
| `RandomStroll` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +12 | `armadillo`, `requeue`, `brush` +253 | no | 9 | L | H |
| `ReactToBell` | villager | `traders`, `cure`, `villager` +140 | no | 7 | L | H |
| `RememberIfHoglinWasKilled` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `ResetProfession` | villager | `traders`, `cure`, `villager` +140 | no | 7 | L | H |
| `ResetRaidStatus` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `RingBell` | villager | `traders`, `cure`, `villager` +140 | no | 7 | L | H |
| `Roar` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | yes | 15 | L | H |
| `Scenting` | sniffer | `farm-16`, `sniffers`, `sniffer-breed` +4 | no | 5 | L | H |
| `Searching` | sniffer | `farm-16`, `sniffers`, `sniffer-breed` +4 | no | 5 | L | H |
| `SetClosestHomeAsWalkTarget` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `SetEntityLookTarget` | piglin, piglin_brute, sniffer, villager, warden | `traders`, `cure`, `villager` +220 | no | 8 | L | H |
| `SetEntityLookTargetSometimes` | allay, armadillo, axolotl, camel, camel_husk, copper_golem, creaking, frog +5 | `armadillo`, `requeue`, `brush` +193 | no | 4 | L | H |
| `SetHiddenState` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `SetLookAndInteract` | piglin, piglin_brute, villager | `traders`, `cure`, `villager` +190 | no | 2 | M | H |
| `SetRaidStatus` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `SetRoarTarget` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 2 | M | H |
| `SetWalkTargetAwayFrom` | hoglin, piglin, villager | `traders`, `cure`, `villager` +195 | no | 9 | L | H |
| `SetWalkTargetFromAttackTargetIfTargetOutOfReach` | axolotl, creaking, hoglin, piglin, piglin_brute, warden, zoglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +124 | no | 2 | M | H |
| `SetWalkTargetFromBlockMemory` | villager | `traders`, `cure`, `villager` +140 | no | 4 | L | H |
| `SetWalkTargetFromLookTarget` | allay, armadillo, axolotl, camel, camel_husk, creaking, frog, goat +9 | `traders`, `armadillo`, `requeue` +336 | no | 3 | L | H |
| `SetWardenLookTarget` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 2 | M | H |
| `Shoot` | breeze | `breezes`, `breeze-deflect`, `breeze-pierce` +4 | yes | 7 | L | H |
| `ShootTongue` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | no | 10 | L | H |
| `ShootWhenStuck` | breeze | `breezes`, `breeze-deflect`, `breeze-pierce` +4 | no | 4 | L | H |
| `ShowTradesToPlayer` | villager | `traders`, `cure`, `villager` +140 | no | 12 | L | H |
| `SleepInBed` | villager | `traders`, `cure`, `villager` +140 | no | 6 | L | H |
| `Slide` | breeze | `breezes`, `breeze-deflect`, `breeze-pierce` +4 | yes | 5 | L | H |
| `SlideToTargetSink` | breeze | `breezes`, `breeze-deflect`, `breeze-pierce` +4 | no | 5 | L | H |
| `Sniffing` | sniffer, warden | `farm-16`, `warden-ice`, `lent-sources` +31 | no | 18 | L | H |
| `SocializeAtBell` | villager | `traders`, `cure`, `villager` +140 | no | 8 | L | H |
| `SonicBoom` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 22 | L | H |
| `SpearApproach` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 18 | L | H |
| `SpearAttack` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 19 | L | H |
| `SpearRetreat` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 15 | L | H |
| `StartAdmiringItemIfSeen` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `StartAttacking` | axolotl, breeze, creaking, frog, hoglin, nautilus, piglin, piglin_brute +2 | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +139 | no | 30 | L | H |
| `StartCelebratingIfTargetDead` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `StartHuntingHoglin` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 5 | L | H |
| `StayCloseToTarget` | allay | `spawner-pathfinders`, `dispense-more`, `allay-dupe` +17 | no | 2 | M | H |
| `StopAdmiringIfItemTooFarAway` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `StopAdmiringIfTiredOfTryingToReachItem` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `StopAttackingIfTargetInvalid` | axolotl, breeze, creaking, frog, hoglin, piglin, piglin_brute, warden +1 | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +140 | no | 6 | L | H |
| `StopBeingAngryIfTargetDead` | piglin, piglin_brute | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +53 | no | 3 | L | H |
| `StopHoldingItemIfNoLongerAdmiring` | piglin | `spawner-kinds`, `chest-vehicle-anger`, `piglin-drops` +52 | no | 2 | M | H |
| `StrollAroundPoi` | piglin_brute, villager | `traders`, `cure`, `villager` +147 | no | 10 | L | H |
| `StrollToPoi` | piglin_brute, villager | `traders`, `cure`, `villager` +147 | no | 8 | L | H |
| `StrollToPoiList` | villager | `traders`, `cure`, `villager` +140 | no | 7 | L | H |
| `Swim` | allay, armadillo, breeze, camel, camel_husk, creaking, goat, happy_ghast +3 | `traders`, `armadillo`, `requeue` +277 | yes | 22 | L | H |
| `TradeWithVillager` | villager | `traders`, `cure`, `villager` +140 | no | 17 | L | H |
| `TransportItemsBetweenContainers` | copper_golem | `data-loads`, `steered-splash`, `dispense-more` +19 | no | 10 | L | H |
| `TriggerGate` | piglin, villager | `traders`, `cure`, `villager` +189 | no | 8 | L | H |
| `TryFindLand` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | no | 3 | L | H |
| `TryFindLandNearLiquid` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | no | 3 | L | H |
| `TryFindLiquid` | axolotl | `spawner-kinds`, `axolotl-flowing`, `egg-components` +13 | no | 2 | M | H |
| `TryLaySpawnOnFluidNearLand` | frog | `spawner-kinds`, `egg-components`, `goat-ram-stand` +14 | no | 2 | M | H |
| `TryToSniff` | warden | `warden-ice`, `lent-sources`, `sculk-shriek` +25 | no | 7 | L | H |
| `UpdateActivityFromSchedule` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `UseBonemeal` | villager | `traders`, `cure`, `villager` +140 | no | 9 | L | H |
| `ValidateNearbyPoi` | villager | `traders`, `cure`, `villager` +140 | no | 6 | L | H |
| `ValidatePlayDead` | axolotl | `spawner-kinds`, `axolotl-flowing`, `egg-components` +13 | no | 7 | L | H |
| `VillageBoundRandomStroll` | villager | `traders`, `cure`, `villager` +140 | no | 2 | M | H |
| `VillagerCalmDown` | villager | `traders`, `cure`, `villager` +140 | no | 5 | L | H |
| `VillagerMakeLove` | villager | `traders`, `cure`, `villager` +140 | no | 10 | L | H |
| `VillagerPanicTrigger` | villager | `traders`, `cure`, `villager` +140 | no | 3 | L | H |
| `WakeUp` | villager | `traders`, `cure`, `villager` +140 | no | 7 | L | H |
| `WorkAtComposter` | villager | `traders`, `cure`, `villager` +140 | no | 8 | L | H |
| `WorkAtPoi` | villager | `traders`, `cure`, `villager` +140 | no | 13 | L | H |
| `YieldJobSite` | villager | `traders`, `cure`, `villager` +140 | no | 10 | L | H |
