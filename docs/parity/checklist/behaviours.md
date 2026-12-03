# Brain behaviours

[Checklist](../checklist.md)

| Brain behaviour | Entities that use it | Sessions | coverage.md | Calcite | Differs | Seen |
|---|---|---|---|---|---|---|
| `AcquirePoi` | villager | `traders`, `cure`, `villager` +56 | no | 12 | L | H |
| `ActivityData` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +162 | no | 2 | M | H |
| `AnimalMakeLove` | armadillo, axolotl, camel, camel_husk, frog, goat, hoglin, nautilus +1 | `armadillo`, `requeue`, `brush` +53 | no | 10 | L | H |
| `AnimalPanic` | allay, armadillo, camel, camel_husk, copper_golem, frog, goat, happy_ghast +3 | `armadillo`, `requeue`, `brush` +61 | no | 6 | L | H |
| `ArmadilloBallUp` | armadillo | `armadillo`, `requeue`, `brush` +5 | no | 5 | L | H |
| `ArmadilloPanic` | armadillo | `armadillo`, `requeue`, `brush` +5 | no | 5 | L | H |
| `AssignProfessionFromJobSite` | villager | `traders`, `cure`, `villager` +56 | no | 6 | L | H |
| `BabyFollowAdult` | armadillo, axolotl, camel, camel_husk, goat, happy_ghast, hoglin | `armadillo`, `requeue`, `brush` +43 | no | 2 | M | H |
| `BackUpIfTooClose` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `BecomePassiveIfMemoryPresent` | hoglin | `ridden-break`, `hoglins`, `zoglins` +2 | no | 2 | M | H |
| `Brain` | allay, armadillo, armor_stand, axolotl, bat, bee, blaze, bogged +85 | `dig`, `dig-creative`, `place-creative` +589 | no | 229 | L | H |
| `CamelPanic` | camel, camel_husk | `camel-mob-rider`, `camels`, `camel-breed` +4 | no | 4 | L | H |
| `CelebrateVillagersSurvivedRaid` | villager | `traders`, `cure`, `villager` +56 | no | 8 | L | H |
| `ChargeAttack` | nautilus, zombie_nautilus | `water-effects`, `variant-eggs`, `nether-water` +9 | no | 21 | L | H |
| `CopyMemoryWithExpiry` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 4 | L | H |
| `CountDownCooldownTicks` | allay, armadillo, axolotl, camel, camel_husk, copper_golem, frog, goat +5 | `armadillo`, `requeue`, `brush` +65 | no | 2 | M | H |
| `Croak` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | yes | 14 | L | H |
| `CrossbowAttack` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 14 | L | H |
| `Digging` | sniffer, warden | `sniffers`, `sniffer-breed`, `frogs` +6 | yes | 25 | L | H |
| `DismountOrSkipMounting` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `Emerging` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 13 | L | H |
| `EraseMemoryIf` | axolotl, hoglin, piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +34 | no | 3 | L | H |
| `FeelingHappy` | sniffer | `sniffers`, `sniffer-breed`, `frogs` | no | 4 | L | H |
| `FinishedDigging` | sniffer | `sniffers`, `sniffer-breed`, `frogs` | no | 4 | L | H |
| `FollowTemptation` | armadillo, axolotl, camel, camel_husk, frog, goat, happy_ghast, nautilus +3 | `armadillo`, `requeue`, `brush` +55 | no | 2 | M | H |
| `ForceUnmount` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 10 | L | H |
| `GiveGiftToHero` | villager | `traders`, `cure`, `villager` +56 | no | 11 | L | H |
| `GoAndGiveItemsToTarget` | allay | `allay-dupe`, `allays`, `allay-notes` +3 | no | 5 | L | H |
| `GoToClosestVillage` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `GoToPotentialJobSite` | villager | `traders`, `cure`, `villager` +56 | no | 5 | L | H |
| `GoToTargetLocation` | piglin, warden | `spawner-kinds`, `piglin-drops`, `wall-heads` +30 | no | 4 | L | H |
| `GoToWantedItem` | allay, piglin, villager | `traders`, `cure`, `villager` +85 | no | 4 | L | H |
| `HarvestFarmland` | villager | `traders`, `cure`, `villager` +56 | no | 12 | L | H |
| `InsideBrownianWalk` | villager | `traders`, `cure`, `villager` +56 | no | 3 | L | H |
| `InteractWith` | piglin, piglin_brute, villager | `traders`, `cure`, `villager` +80 | no | 11 | L | H |
| `InteractWithDoor` | copper_golem, piglin, piglin_brute, villager | `traders`, `cure`, `villager` +88 | no | 3 | L | H |
| `JumpOnBed` | villager | `traders`, `cure`, `villager` +56 | no | 20 | L | H |
| `LocateHidingPlace` | villager | `traders`, `cure`, `villager` +56 | no | 4 | L | H |
| `LongJump` | breeze | `breezes`, `breeze-deflect`, `debug-views` | no | 20 | L | H |
| `LongJumpMidJump` | frog, goat | `spawner-kinds`, `item-functions`, `adv-reach` +16 | no | 6 | L | H |
| `LongJumpToPreferredBlock` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | no | 4 | L | H |
| `LongJumpToRandomPos` | frog, goat | `spawner-kinds`, `item-functions`, `adv-reach` +16 | no | 10 | L | H |
| `LookAndFollowTradingPlayerSink` | villager | `traders`, `cure`, `villager` +56 | no | 4 | L | H |
| `LookAtTargetSink` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +162 | no | 11 | L | H |
| `MeleeAttack` | axolotl, creaking, hoglin, piglin, piglin_brute, warden, zoglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +52 | no | 4 | L | H |
| `Mount` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | yes | 16 | L | H |
| `MoveToSkySeeingSpot` | villager | `traders`, `cure`, `villager` +56 | no | 3 | L | H |
| `MoveToTargetSink` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +13 | `traders`, `armadillo`, `requeue` +162 | no | 16 | L | H |
| `PlayDead` | axolotl | `spawner-kinds`, `axolotl-flowing`, `guardian-axolotl` +5 | no | 12 | L | H |
| `PlayTagWithOtherKids` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `PoiCompetitorScan` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `PrepareRamNearestTarget` | goat | `item-functions`, `adv-reach`, `goats` +8 | no | 8 | L | H |
| `RamTarget` | goat | `item-functions`, `adv-reach`, `goats` +8 | no | 13 | L | H |
| `RandomLookAround` | armadillo, camel, camel_husk | `armadillo`, `requeue`, `brush` +12 | no | 4 | L | H |
| `RandomSitting` | camel, camel_husk | `camel-mob-rider`, `camels`, `camel-breed` +4 | no | 5 | L | H |
| `RandomStroll` | allay, armadillo, axolotl, breeze, camel, camel_husk, copper_golem, creaking +12 | `armadillo`, `requeue`, `brush` +110 | no | 9 | L | H |
| `ReactToBell` | villager | `traders`, `cure`, `villager` +56 | no | 7 | L | H |
| `RememberIfHoglinWasKilled` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `ResetProfession` | villager | `traders`, `cure`, `villager` +56 | no | 7 | L | H |
| `ResetRaidStatus` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `RingBell` | villager | `traders`, `cure`, `villager` +56 | no | 7 | L | H |
| `Roar` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | yes | 15 | L | H |
| `Scenting` | sniffer | `sniffers`, `sniffer-breed`, `frogs` | no | 5 | L | H |
| `Searching` | sniffer | `sniffers`, `sniffer-breed`, `frogs` | no | 5 | L | H |
| `SetClosestHomeAsWalkTarget` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `SetEntityLookTarget` | piglin, piglin_brute, sniffer, villager, warden | `traders`, `cure`, `villager` +89 | no | 8 | L | H |
| `SetEntityLookTargetSometimes` | allay, armadillo, axolotl, camel, camel_husk, copper_golem, creaking, frog +5 | `armadillo`, `requeue`, `brush` +88 | no | 4 | L | H |
| `SetHiddenState` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `SetLookAndInteract` | piglin, piglin_brute, villager | `traders`, `cure`, `villager` +80 | no | 2 | M | H |
| `SetRaidStatus` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `SetRoarTarget` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 2 | M | H |
| `SetWalkTargetAwayFrom` | hoglin, piglin, villager | `traders`, `cure`, `villager` +83 | no | 7 | L | H |
| `SetWalkTargetFromAttackTargetIfTargetOutOfReach` | axolotl, creaking, hoglin, piglin, piglin_brute, warden, zoglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +52 | no | 2 | M | H |
| `SetWalkTargetFromBlockMemory` | villager | `traders`, `cure`, `villager` +56 | no | 4 | L | H |
| `SetWalkTargetFromLookTarget` | allay, armadillo, axolotl, camel, camel_husk, creaking, frog, goat +9 | `traders`, `armadillo`, `requeue` +151 | no | 3 | L | H |
| `SetWardenLookTarget` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 2 | M | H |
| `Shoot` | breeze | `breezes`, `breeze-deflect`, `debug-views` | yes | 7 | L | H |
| `ShootTongue` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | no | 10 | L | H |
| `ShootWhenStuck` | breeze | `breezes`, `breeze-deflect`, `debug-views` | no | 4 | L | H |
| `ShowTradesToPlayer` | villager | `traders`, `cure`, `villager` +56 | no | 11 | L | H |
| `SleepInBed` | villager | `traders`, `cure`, `villager` +56 | no | 6 | L | H |
| `Slide` | breeze | `breezes`, `breeze-deflect`, `debug-views` | yes | 5 | L | H |
| `SlideToTargetSink` | breeze | `breezes`, `breeze-deflect`, `debug-views` | no | 5 | L | H |
| `Sniffing` | sniffer, warden | `sniffers`, `sniffer-breed`, `frogs` +6 | no | 18 | L | H |
| `SocializeAtBell` | villager | `traders`, `cure`, `villager` +56 | no | 8 | L | H |
| `SonicBoom` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 21 | L | H |
| `SpearApproach` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 18 | L | H |
| `SpearAttack` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 19 | L | H |
| `SpearRetreat` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 15 | L | H |
| `StartAdmiringItemIfSeen` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StartAttacking` | axolotl, breeze, creaking, frog, hoglin, nautilus, piglin, piglin_brute +2 | `spawner-kinds`, `piglin-drops`, `water-effects` +67 | no | 30 | L | H |
| `StartCelebratingIfTargetDead` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StartHuntingHoglin` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 5 | L | H |
| `StayCloseToTarget` | allay | `allay-dupe`, `allays`, `allay-notes` +3 | no | 2 | M | H |
| `StopAdmiringIfItemTooFarAway` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StopAdmiringIfTiredOfTryingToReachItem` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StopAttackingIfTargetInvalid` | axolotl, breeze, creaking, frog, hoglin, piglin, piglin_brute, warden +1 | `spawner-kinds`, `piglin-drops`, `wall-heads` +61 | no | 4 | L | H |
| `StopBeingAngryIfTargetDead` | piglin, piglin_brute | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StopHoldingItemIfNoLongerAdmiring` | piglin | `spawner-kinds`, `piglin-drops`, `wall-heads` +24 | no | 2 | M | H |
| `StrollAroundPoi` | piglin_brute, villager | `traders`, `cure`, `villager` +59 | no | 10 | L | H |
| `StrollToPoi` | piglin_brute, villager | `traders`, `cure`, `villager` +59 | no | 8 | L | H |
| `StrollToPoiList` | villager | `traders`, `cure`, `villager` +56 | no | 7 | L | H |
| `Swim` | allay, armadillo, breeze, camel, camel_husk, creaking, goat, happy_ghast +3 | `traders`, `armadillo`, `requeue` +112 | yes | 21 | L | H |
| `TradeWithVillager` | villager | `traders`, `cure`, `villager` +56 | no | 17 | L | H |
| `TransportItemsBetweenContainers` | copper_golem | `steered-splash`, `pick-data`, `copper-golems` +6 | no | 10 | L | H |
| `TriggerGate` | piglin, villager | `traders`, `cure`, `villager` +80 | no | 8 | L | H |
| `TryFindLand` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | no | 3 | L | H |
| `TryFindLandNearLiquid` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | no | 2 | M | H |
| `TryFindLiquid` | axolotl | `spawner-kinds`, `axolotl-flowing`, `guardian-axolotl` +5 | no | 2 | M | H |
| `TryLaySpawnOnFluidNearLand` | frog | `spawner-kinds`, `frogs`, `frog-breed` +5 | no | 2 | M | H |
| `TryToSniff` | warden | `sculk-shriek`, `sculk-removed`, `wardens` +3 | no | 7 | L | H |
| `UpdateActivityFromSchedule` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `UseBonemeal` | villager | `traders`, `cure`, `villager` +56 | no | 9 | L | H |
| `ValidateNearbyPoi` | villager | `traders`, `cure`, `villager` +56 | no | 3 | L | H |
| `ValidatePlayDead` | axolotl | `spawner-kinds`, `axolotl-flowing`, `guardian-axolotl` +5 | no | 7 | L | H |
| `VillageBoundRandomStroll` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `VillagerCalmDown` | villager | `traders`, `cure`, `villager` +56 | no | 2 | M | H |
| `VillagerMakeLove` | villager | `traders`, `cure`, `villager` +56 | no | 10 | L | H |
| `VillagerPanicTrigger` | villager | `traders`, `cure`, `villager` +56 | no | 3 | L | H |
| `WakeUp` | villager | `traders`, `cure`, `villager` +56 | no | 7 | L | H |
| `WorkAtComposter` | villager | `traders`, `cure`, `villager` +56 | no | 8 | L | H |
| `WorkAtPoi` | villager | `traders`, `cure`, `villager` +56 | no | 13 | L | H |
| `YieldJobSite` | villager | `traders`, `cure`, `villager` +56 | no | 10 | L | H |
