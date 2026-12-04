# animals-3: animals' own goals, brain plumbing (round 3)

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `Dolphin.DolphinSwimToTreasureGoal.tick` | Not there. The `DOLPHIN_TREASURE` branch handles can-use, continue, start and stop but has no `GOAL_TICK`. Vanilla's tick: when `closeToNextPos()` (nav target within 12 of the dolphin, `Dolphin.java:355`) or the nav is done, it picks `DefaultRandomPos.getPosTowards(16, 1, PI/8)`, falls back to `(8, 4, PI/2)`, picks again with `(8, 5, PI/2)` if that spot isn't water or WATER-pathfindable, and sets `stuck` when the result is null. It then calls `setLookAt(next, maxHeadYRot + 20, maxHeadXRot)` and `moveTo(next, 1.3)`, and on a level-random `nextInt(40) == 0` sends entity event 38. Without the tick, a fed dolphin that has found treasure never swims toward it, never gets `stuck`, never sends event 38, and makes none of those draws. Because the goal is uninterruptible (MOVE\|LOOK), it holds the dolphin until air < 100. | `world/mob.calx:6804-6838` (`dolphin_goal`, `DOLPHIN_TREASURE`). Grepped `closeToNextPos`, `close_to_next_pos`, `getPosTowards` near the dolphin code: the only `close_to_next_pos` is the Drowned's (`mob.calx:22682`). | m | `Dolphin.java` `DolphinSwimToTreasureGoal.tick`, `closeToNextPos` |
| `Fox.registerGoals` (`FoxMeleeAttackGoal` 1.2F), `FoxEatBerriesGoal` (`super(1.2F, 12, 1)`), `FoxSearchForItemsGoal.tick/start` (`moveTo(..., 1.2F)`) | Speed is the double `1.2`. Vanilla widens the float `1.2F` to `1.2000000476837158`, so walk speed and the path-follow arithmetic differ in the last bits. | `world/mob.calx:3567` (`Melee { speed: 1.2 }`), `:28101` and `:28122` (berries `move_to(..., 1.2)`), `:28143` (items `move_to_entity(..., 1.2)`) | xs | `Fox.java:194, 198, 1264, 1272`. Other goals in Calcite already use `f64(1.2f32)` (Panda, Dolphin, Bee pollinate). |
| `Bee.registerGoals` (`BeeAttackGoal(this, 1.4F, true)`) | Speed is the double `1.4`. Vanilla's is `1.4F`, which widens to `1.399999976158142`. | `world/mob.calx:2886` (`Melee { speed: 1.4, ... bee: true }`) | xs | `Bee.java:176` |
| `Rabbit.RaidGardenGoal` (`super(rabbit, 0.7F, 16)`) | Moves at the double `0.7`. Vanilla's is `0.7F`, which widens to `0.699999988079071`. | `world/mob.calx:31258`, `:31273` (`raid_garden_goal` `move_to(..., 0.7)`) | xs | `Rabbit.java:600` |
| `Cat.CatRelaxOnOwnerGoal.start/tick` (`moveTo(..., 1.1F)`) | Moves at the double `1.1`. Vanilla's is `1.1F`, which widens to `1.100000023841858`. | `world/mob.calx:31395`, `:31429` (`cat_relax_goal` `move_to(..., 1.1)`) | xs | `Cat.java:587, 638` |
| `AvoidEntityGoal.tick` (avoided entity removed mid-flight) | Vanilla keeps the stale `toAvoid` reference and still sets the speed modifier each tick from its last position (sprint if dist² < 49, else walk), until the path is done. When the avoided player or mob is no longer in `players`, Calcite returns early and skips `set_speed_modifier`, so the flee speed stays at whatever the last tick set. | `world/mob.calx:31834-31841` (`avoid_goal` tick: `let p = self.followed(players, id) else return false` comes before the speed modifier is set) | xs | `AvoidEntityGoal.java` `tick` (no null or removed check on `toAvoid`) |

## Stale "not yet" comments

- `world/goals.calx:43-44` says `LATER_AVOID_LLAMA` is a goal Calcite "doesn't make yet". The wolf's llama avoid exists as `Goal.Avoid(Avoid { ..., species: LLAMA, llama: true })` (`mob.calx:3475`), and nothing uses the constant.
- `world/mob.calx:3737` says Calcite "hasn't yet" bred llamas. `free_partner` and `breed` handle llamas (CAL-319).
- `world/mob.calx:22228-22229` says the ghastling's brain "doesn't run yet". `happy_ghast_step` runs `tick_brain` with `[PANIC, IDLE]`.
- `world/mob.calx:22311` says the nautilus has no idle activity yet. It sets `[FIGHT, IDLE]`, and `nautilus_activities` exists (`brain.calx:3008`).
- `world/mob.calx:116` (header) says "LATER_ ones that are still added". The only one still added is `LATER_POWDER_SNOW`, and it is implemented (`mob.calx:23397`).
- `world/mob.calx:6742-6746` says the dolphin's treasure lookup is missing. It exists: `treasure_wanted` and `treasure_sought` (`mob.calx:19410-19424`). What's actually missing is the goal's tick (row 1).

## Vanilla classes gone through

- **Fox:** all inner goals (`FoxFloatGoal`, `FaceplantGoal`, `FoxPanicGoal`, `FoxBreedGoal`, `StalkPreyGoal`, `FoxPounceGoal`, `SeekShelterGoal`, `FoxMeleeAttackGoal`, `SleepGoal`, `FoxFollowParentGoal`, `FoxStrollThroughVillageGoal`, `FoxEatBerriesGoal`, `FoxSearchForItemsGoal`, `FoxLookAtPlayerGoal`, `PerchAndSearchGoal`, `DefendTrustedTargetGoal`, `FoxAlertableEntitiesSelector`, `FoxLookControl`, `FoxMoveControl`). Only the speed literals above differ.
- **Bee:** `BeePollinateGoal`, `BeeGrowCropGoal`, `BeeLocateHiveGoal`, `BeeGoToHiveGoal`, `BeeGoToKnownFlowerGoal`, `BeeWanderGoal`, `BeeEnterHiveGoal`, `BeeAttackGoal`, `BeeHurtByOtherGoal`, `BeeBecomeAngryTargetGoal`, `BeeLookControl`.
- **Panda:** all goals (`PandaMoveControl`, `PandaPanicGoal`, `PandaBreedGoal`, `PandaAttackGoal`, `PandaAvoidGoal`, `PandaSitGoal`, `PandaLieOnBackGoal`, `PandaSneezeGoal`, `PandaRollGoal`, `PandaLookAtPlayerGoal`, `PandaHurtByTargetGoal`).
- **Turtle:** `TurtleMoveControl`, `TurtlePanicGoal`, `TurtleBreedGoal`, `TurtleLayEggGoal`, `TurtleGoToWaterGoal`, `TurtleGoHomeGoal`, `TurtleTravelGoal`, `TurtleRandomStrollGoal`, `TurtlePathNavigation`, breeding with no hearts.
- **Cat / Ocelot:** `CatAvoidEntityGoal`, `CatTemptGoal`, `CatRelaxOnOwnerGoal`, `CatLieOnBedGoal`, `CatSitOnBlockGoal`, `OcelotAttackGoal`, `OcelotAvoidEntityGoal`, `OcelotTemptGoal`.
- **Wolf:** `WolfAvoidEntityGoal` (llamas), `BegGoal`, `WolfPanicGoal`, `TamableAnimal.TamableAnimalPanicGoal`, sit/follow owner, target goals.
- **Parrot:** `ParrotWanderGoal`, `LandOnOwnersShoulderGoal`, `FollowMobGoal`.
- **Dolphin:** `DolphinSwimWithPlayerGoal`, `PlayWithItemsGoal`, `DolphinSwimToTreasureGoal` (row 1).
- **Rabbit:** `RabbitPanicGoal`, `RabbitAvoidEntityGoal`, `RaidGardenGoal`, `RabbitJumpControl`, `RabbitMoveControl`. Only the 0.7F differs.
- **Llama:** `LlamaFollowCaravanGoal`, all of it: canUse's two passes, the 676 distance with ×1.2 quickening and `distCheckCounter`, tick toward the head short by 2, the knot check, stop resetting to 2.1.
- **Polar bear:** `PolarBearMeleeAttackGoal` (standing, warning), `PolarBearHurtByTargetGoal` (a cub only alerts grown bears), `PolarBearAttackPlayersGoal` (cub within 8×4, half follow range), goal list.
- **Squid:** `SquidRandomMovementGoal`, `SquidFleeGoal` (including vanilla's thrown-away `normalize()`).
- **Brains:** `NautilusAi`, `AxolotlAi`, `TadpoleAi`, `FrogAi` activity lists. `ShufflingList` and `GateBehavior.SHUFFLED` seeding are deliberate (D482). `GateBehavior` RUN_ONE/TRY_ALL and ORDERED/SHUFFLED, and `TriggerGate`.
- **`ai/behavior/declarative/`:** `BehaviorBuilder`, `MemoryAccessor`, `MemoryCondition`, `Trigger`. Memory conditions are side-effect-free reads taken at `tryTrigger`, so the builder's evaluation order can't change results.
- **Other behaviors:** `InteractWithDoor` (`closeDoorsThatIHaveOpenedOrPassedThrough`, `isMobComingThroughDoor`), `YieldJobSite` (after its start condition), `UpdateActivityFromSchedule` together with `Brain.updateActivityFromSchedule`, `StrollThroughVillageGoal`.

## Not reached (for a next round)

- **Llama / trader llama:** `LlamaAttackWolfGoal`, `LlamaHurtByTargetGoal`, `TraderLlamaDefendWanderingTraderGoal`. Calcite has them as flagged variants (`goal_names.calx:82, 91`, `goals.calx:1187`), but I didn't compare their logic.
- **Fish:** `AbstractFish.FishSwimGoal`, `FollowFlockLeaderGoal`, `PufferfishPuffGoal`, `TropicalFish` / `Salmon` / `Cod` specifics.
- **Sheep:** `EatBlockGoal`. **Chicken:** goals not checked.
- **Horse family:** `AbstractHorse` goals (`RunAroundLikeCrazyGoal` was only skimmed through `run_around_goal`).
- **Golems:** iron golem (`DefendVillageTargetGoal`, `OfferFlowerGoal`, `GolemRandomStrollInVillageGoal`, `MoveBackToVillageGoal`), snow golem goals, `CopperGolem` brain.
- **Brains, behaviors not compared:** `Camel`, `Sniffer`, `Armadillo`, `Allay`, `Goat`, `HappyGhast`. Also Frog's behaviors (`ShootTongue`, `Croak`, `LongJumpToPreferredBlock`), Axolotl's `PlayDead` / `ValidatePlayDead` and hunting-cooldown details, and the nautilus charge attack.
- **Squid flee edge case:** whether `hurt_by_at` finds every kind of attacker, i.e. mobs outside `prey` (`mob.calx:6368`). Not verified.
