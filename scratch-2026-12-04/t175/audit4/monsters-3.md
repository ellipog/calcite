# monsters-3: gaps

Vanilla 26.3 `world/entity/monster/**` (Drowned goals, the rest of the piglins, Creaking and its heart, each monster's own goal and control classes) compared with Calcite main at `wt-audit4`.

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `PiglinAi.putInInventory` → `throwItemsTowardRandomPos(singletonList(leftover))`; `stopHoldingOffHandItem`'s baby branch `throwItems(singletonList(mainHandItem))` | Vanilla throws even when nothing is left over, because the list holds `ItemStack.EMPTY` and the `!itemStacks.isEmpty()` test only checks the list. Every `putInInventory` still runs `getRandomNearbyPos`, which is `LandRandomPos.getPos(body, 4, 2)` on the piglin's own random. It also swings the off hand (an animate packet) and adds an empty `ItemEntity`: a new entity ID and an add-entity packet, then the item discards itself on its next tick. A baby with an empty main hand does the same through `throwItems`, toward the nearest visible player, or else drawing a random place. Calcite queues a throw only when `add_to` returns a leftover, and skips an empty main hand. This happens on every gold-nugget pickup (nuggets aren't `#piglin_loved` and can't be equipped) and every loved non-ingot item the piglin gives up, so it is common at barter farms. | `world/mob.calx:19609-19617` (`put_in_inventory`: `if let rest = left`), `:19682` (`if let main = self.living.equipment[0].copy()`), `:19622` `throw_scattered` | m | `PiglinAi.java:409-439`; `BehaviorUtils.throwItem` builds `new ItemEntity(..., EMPTY)` and calls `addFreshEntity`; `ItemEntity.tick` discards an empty one |
| `CreakingHeartBlockEntity.serverTick` order within `Level.tickBlockEntities` | Calcite pulls hearts out of the block-entity pass (`hearts_ticked`) and ticks them after every other block entity, the spawners, the entities' hearing, the shriekers and the bells. Vanilla ticks each heart in its place in the ticker list, so its level-random draws come in a different order relative to other block entities that draw from the level random in the same tick: the `ticker` `nextInt(5)`, the trail particles at 7 draws each, and `SpawnUtil` in `spawnProtector`. Those other block entities include sculk catalysts (`updateCursors(level.getRandom())`) and hives with bees (`nextDouble() < 0.005`). D1061 doesn't say this is deliberate. | `server/level.calx:4941-4946` (`hearts_ticked.push`), `server/network.calx:6412` (`tick_hearts` after `tick_bells`) | s | `CreakingHeartBlockEntity.java:71-136`; spawners, trial spawners and vaults already tick in their places (`network.calx:6385-6404`) |
| `Mob.registerDebugValues` goal names: the `BreakDoorGoal` that a zombie gets from `setCanBreakDoors` | `goal_class_name` names any `Goal.Door` with `breaks` as `"VindicatorBreakDoorGoal"`, so a zombie's or drowned's door goal goes out as `VindicatorBreakDoorGoal` in the goal-selector debug view. Its class's `getSimpleName()` is `BreakDoorGoal`. | `world/goal_names.calx:110`; the zombie's goal is `DoorGoal { breaks: true, zombie: true }`, `world/mob.calx:36166` | xs | `Zombie.java:98` (`new BreakDoorGoal(this, DOOR_BREAKING_PREDICATE)`) |
| `PiglinAi.mobInteract` → `playerHeldItemStack.consumeAndReturn(1, player)` → `holdInOffhand` | Calcite gets only the held item's name and puts a fresh `minecraft:gold_ingot` in the off hand. Any components on the player's ingot (custom name, lore and so on) are lost from the off-hand stack, from its equipment packet and from the guaranteed drop if the piglin dies while admiring. | `world/mob.calx:19718-19736` (`piglin_interact(item: String, ...)`, `stack_of(String("minecraft:gold_ingot"))`) | xs | `PiglinAi.java:540-551`, `Piglin.holdInOffHand` stores the stack it's given |
| `StopHoldingItemIfNoLongerAdmiring` | Vanilla keeps any off-hand item with the `BLOCKS_ATTACKS` component. Calcite keeps only an item named `minecraft:shield`, so a non-shield item given `blocks_attacks` gets bartered, equipped or put away. | `world/mob.calx:14493-14495` (`held_name(...) == "minecraft:shield"`) | xs | `StopHoldingItemIfNoLongerAdmiring.java:11` (`!body.getOffhandItem().has(DataComponents.BLOCKS_ATTACKS)`) |

## Stale comments

- `world/goals.calx:43-45`: `LATER_AVOID_LLAMA` says "llamas, which Calcite doesn't make yet". Calcite makes llamas (`world/mob.calx:527` `LLAMA`, `:587` `TRADER_LLAMA`), the wolf's avoid goal is `Goal.Avoid` with `llama` (`world/goal_names.calx:160`), and nothing in `world/mob.calx` adds `Goal.Later(LATER_AVOID_LLAMA)` any more. The constant and its `later_name` branch (`goal_names.calx:387`) are dead. This is outside the slice (wolf); I found it while checking `Goal.Later`.

## Covered

Each of these was compared method by method (`canUse`, `canContinueToUse`, `start`, `tick`, `stop`, and for move controls, the draws and their order) and matches, apart from the rows above:

- `Drowned`: `DrownedGoToWaterGoal`, `DrownedGoToBeachGoal` (with `MoveToBlockGoal.canUse/start/tick` and `findNearestBlock`), `DrownedSwimUpGoal` (`DefaultRandomPos.getPosTowards` with a zero direction gives the same `atan2(0,0) - PI/2` arc), `DrownedMoveControl`, `DrownedAttackGoal.canUse/canContinueToUse`, `okTarget` (in the target selector too), `travelInWater`, `updateSwimming`, `isPushedByFluid`, `closeToNextPos`, and the goal flags.
- `Zombie`: `setCanBreakDoors` wiring, the zombie's `BreakDoorGoal` (hard only, no draw to start), `ZombieAttackTurtleEggGoal`/`RemoveBlockGoal` (`canUse` timers, `acceptedDistance` 1.14, the egg and poof particle draws, both sounds and the pitch sources).
- `Vindicator`: `VindicatorBreakDoorGoal` (raid gate, `reducedTickDelay(10)` draw, 240 ticks, the NORMAL/HARD predicate), `VindicatorJohnnyAttackGoal` gate.
- `PiglinBrute`: `customServerAiStep` (brain, `updateActivity`, the activity sound, `maybePlayActivitySound`'s level-random `nextFloat() < 0.0125`, the conversion step), `playAngrySound`, `hurtServer` → `wasHurtBy`, `wantsToPickUp`, ambient only while idle.
- `PiglinBruteAi`: the core, idle and fight activity lists and weights, `findNearestValidAttackTarget`, `initMemories`.
- `PiglinAi`: `updateActivity`, `getSoundForActivity` order, `wasHurtBy` (avoid-target erase, baby branch, hoglins outnumbering, `maybeRetaliate` with the AVOID check and the 4-block test), `angerNearbyPiglins` (box inflated by 16, idle, `canSee`, universal anger), `setAngerTarget`, `wantsToPickup`, `pickUpItem`, `holdInOffhand`, `stopHoldingOffHandItem`, bartering (loot roll, throw target, swing), `avoidRepellent` (`SetWalkTargetAwayFrom.pos(NEAREST_REPELLENT, 1.0, 8, false)`), `avoidZombified`/`babyAvoidNemesis` (`CopyMemoryWithExpiry` gates checked before the predicate's draw), `retreatFromNearestTarget`.
- `AbstractPiglin`: `customServerAiStep` conversion timer (300 ticks, the sound skipped on peaceful), `isConverting` (immune, no-AI, `PIGLINS_ZOMBIFY`).
- `Creaking`: `tick`'s heart link, `aiStep` (`checkCanMove`, `isLookingAtMe` with three gaze heights and a VISUAL clip, activate/deactivate), `hurtServer`, `tearDown` particles and sound, `creakingDeathEffects`, `playerIsStuckInYou`, `customServerAiStep`/`CreakingAi.updateActivity`, `CreakingAi` Swim gate, controls and navigation off while frozen, `HomeNodeEvaluator`, `setTransient` maluses.
- `CreakingHeartBlockEntity`: `serverTick` body, `updateCreakingState`, `getCreakingProtector` (30-tick grace), `spawnProtector`, `creakingHurt`, `spreadResin` (shuffled directions, BFS 2 deep, 64 at most), `emitParticles`, `removeProtector`, `computeAnalogOutputSignal`.
- `Spider`: `SpiderAttackGoal` (vehicle check after `super.canUse`, the light-level let-go draw), `SpiderTargetGoal` light gate before the interval draw.
- `Blaze`: `BlazeAttackGoal` (all branches, the fireball's triangle draws, event 1018), `customServerAiStep` height offset.
- `Ghast`: `GhastMoveControl` (`floatDuration` draw, `canReach`, careful mode), `GhastShootFireballGoal` (charge, 1015/1016, the fireball's place from `getViewVector` with the head yaw), `RandomFloatAroundGoal` (64 tries, home check, heightmap clamp), `GhastLookGoal`/`faceMovementDirection`.
- `Vex`: `VexChargeAttackGoal`, `VexRandomMoveGoal`, `VexCopyOwnerTargetGoal` (`forNonCombat` checks), `VexMoveControl`.
- `Phantom`: `PhantomAttackStrategyGoal`, `PhantomSweepAttackGoal` (cat search and hiss, `wasHurtRecently`), `PhantomCircleAroundAnchorGoal`, `PhantomAttackPlayerTargetGoal` (scan timer, box, highest first), `PhantomMoveControl`.
- `Guardian`/`ElderGuardian`: `GuardianAttackGoal` (60 and 80 tick durations, damage, event 21), `GuardianMoveControl`, `aiStep` flop draws, `GuardianAttackSelector`, the elder's `customServerAiStep` (fatigue every 1200 ticks, home).
- `Shulker`: `ShulkerAttackGoal` (bullet timing draw, shoot sound draws), `ShulkerPeekGoal`, `ShulkerDefenseAttackGoal` (team gate before the draw, search area), `ShulkerNearestAttackGoal` (player targets use `getNearestPlayer`, so the search area doesn't apply).
- `Silverfish`: `SilverfishMergeWithStoneGoal`, `SilverfishWakeUpFriendsGoal` (scan order, resuming after a block is woken, the coin toss).
- `AbstractCubeMob` (`Slime`, `MagmaCube`): `CubeMobAttackGoal`, `CubeMobFloatGoal`, `CubeMobKeepOnJumpingGoal`, `CubeMobRandomDirectionGoal`. (`canAttack` in the attack goal is redundant with the target selector's `canContinueToUse`, which runs first.)
- `SpellcasterIllager`: `SpellcasterCastingSpellGoal`, `SpellcasterUseSpellGoal`.
- `Evoker`: `EvokerCastingSpellGoal`, `EvokerSummonSpellGoal` (vex count conditions, offset and life draws), `EvokerAttackSpellGoal` (fang layout), `EvokerWololoSpellGoal`.
- `Illusioner`: `IllusionerMirrorSpellGoal`, `IllusionerBlindnessSpellGoal` (`isHarderThan(2)`).
- `Witch`: `aiStep` (cooldown, drink choice draw order, drink finish, event 15), `performRangedAttack`, `NearestHealableRaiderTargetGoal`, `NearestAttackableWitchTargetGoal`.
- `Ravager`: `aiStep` (speed lerp, leaf breaking order, roar/attack/stun counters, the `stunEffect` draws done server-side).
- `Strider`: `StriderGoToLavaGoal` (recalculates every 20 ticks, the lava block itself as the move-to target).
- `Breeze`: `Shoot` (range, firing height, uncertainty), `Slide`, `ShootWhenStuck`.
- `Warden`: `WardenAi` activity lists, durations and gates, `Sniffing`, `Emerging`, `Digging`.
- `Husk`: `doHurtTarget` hunger, and the camel husk jockey is present (draw order not traced). `Bogged`/`Stray` have no goal classes of their own.

## Not covered, or only skimmed (for a next round)

- `breeze/LongJump` in detail and the full `BreezeAi` activity list.
- `Warden`'s `Roar`, `SonicBoom`, `SetRoarTarget`, `TryToSniff`, `SetWardenLookTarget`, `AngerManagement`.
- `Shulker`: `ShulkerLookControl.getYRotD` math, `ShulkerBodyRotationControl`, teleport and peek physics.
- `Pillager`: `RangedCrossbowAttackGoal`, and `Raider.HoldGroundAttackGoal`.
- `Strider.StriderPathNavigation.isStableDestination`; `Creaking.CreakingPathNavigation.tick` traced only through `creaking_frozen`.
- `Bogged`'s 50/70 bow intervals (comment at `world/mob.calx:3792`, not traced); the `Illusioner`'s bow goal.
- `Husk.finalizeSpawn` draw order; `Endermite` (no goal classes; its life timer wasn't checked).
- `BreakDoorGoal.tick`'s `!isSwinging()` against Calcite's `swing_duration < 0` (`world/mob.calx:25646`): looks right, not proven.
- `StartAdmiringItemIfSeen`, `StopAdmiringIfTiredOfTryingToReachItem`, `StopAdmiringIfItemTooFarAway`, `StartHuntingHoglin`: read in vanilla, not compared with Calcite.
