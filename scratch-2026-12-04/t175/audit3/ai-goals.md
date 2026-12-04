# ai-goals

Paths: Calcite under `wt-audit\src\`, vanilla under `oracle\decompiled\26.3\net\minecraft\world\entity\`.

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| SwellGoal.tick | The tick looks for the kept target only in `players`. A creeper that targets a mob (HurtByTargetGoal after a skeleton's arrow or a snow golem's snowball) starts the goal, since canUse goes through `target_in`, which also searches `self.prey`. Each tick it then sets swell dir -1, so it holds MOVE and never explodes. Vanilla swells at any live LivingEntity target within 7 that it can see. | world/mob.calx:26554 (`for p in players { if p.id == kept ...`); canUse at 26540 uses `target_in(players)` | s | SwellGoal.java:26 (`this.target = getTarget()`), tick lines 35-47 test `this.target` whatever its type |
| ResetUniversalAngerTargetGoal.start (alertOthersOfSameType) | Only a zombified piglin alerts its kind. Wolf and Bee are registered with `alertOthersOfSameType = true` in vanilla, but in Calcite they reset only themselves. `reset_anger_near` also resets only ZOMBIFIED_PIGLIN, where vanilla filters by `mob.getClass()`. | world/mob.calx:23289 (`if call == GOAL_START and self.species == ZOMBIFIED_PIGLIN { self.reset_others = true }`); world/entities.calx:11496 (`if o.species == ZOMBIFIED_PIGLIN`) | s | Wolf.java:149 and Bee.java:195 (`new ResetUniversalAngerTargetGoal<>(this, true)`); ResetUniversalAngerTargetGoal.getNearbyMobsOfSameType uses `getEntitiesOfClass(mob.getClass(), unitCube.inflate(followRange, 10, followRange))` |
| ResetUniversalAngerTargetGoal.wasHurtByPlayer | `hurt_by_in(players)` also matches a mob in `self.prey`, but vanilla requires `getLastHurtByMob().is(EntityType.PLAYER)`. With universalAnger on, a wolf, bee, iron golem, enderman, polar bear or zombified piglin hurt by a mob forgets its target and redraws its anger time (and a zombified piglin alerts the rest). | world/mob.calx:26133 (`self.hurt_by_in(players) != none`), hurt_by_in at 24192 searches players then `self.prey` | xs | ResetUniversalAngerTargetGoal.wasHurtByPlayer: `lastHurtByMob != null && lastHurtByMob.is(EntityType.PLAYER) && timestamp > last` |
| RandomStrollGoal.canUse / canContinueToUse (hasControllingPassenger) | canUse checks only `self.controlled`, a mob steering (D710), and not a player steering, which is `player_controller`. canContinue has no check at all. A stroll that started before a player mounted and steered (saddled horse, pig with a carrot on a stick, strider, camel, happy ghast) goes on pathing under the player. | world/mob.calx:32229 (canUse `if self.controlled`), 32257 (canContinue is only `not self.navigation.is_done()`) | s | RandomStrollGoal.java:38 and :70 (`!this.mob.hasControllingPassenger()` in both) |
| MoveBackToVillageGoal.getPosition, GolemRandomStrollInVillageGoal.getRandomVillageSection | Calcite walks sections with z fastest (dx, dy, dz nested). Vanilla `SectionPos.cube(...)` (Cursor3D) goes x fastest, then y, then z. So the min-by-distance tie-break (MoveBackToVillage) and the `nextInt(size)` index into the list (golem) pick a different section from the same draw. | world/mob.calx:32564 `village_stroll_position` (section loops), 32618 `golem_villager`, 32640 `golem_poi` | xs | GolemRandomStrollInVillageGoal.java:79-82 (`SectionPos.cube(..., 2)` then `get(random.nextInt(size))`); `Cursor3D.advance` increments x first |
| FollowParentGoal.canUse | A parent must be the same species: `k.species != self.species`. Vanilla searches `getEntitiesOfClass(animal.getClass(), ...)`, so a baby llama also follows an adult trader llama (TraderLlama extends Llama). | world/mob.calx:35099 `follow_parent_goal` (`if k.species != self.species or k.age < 0 { continue }`) | xs | FollowParentGoal.java:29 (`getEntitiesOfClass((Class) this.animal.getClass(), box.inflate(8, 4, 8))`) |
| OfferFlowerGoal.canUse | It checks the villager only by distance (`d > 36.0`). There is no line-of-sight test and no visibility-percent range from `TargetingConditions.forNonCombat().range(6)`, so a golem offers a flower to a villager behind a wall, or to an invisible one. | world/mob.calx:32407 `flower_goal` (only `d > 36.0` at 32410) | xs | OfferFlowerGoal.java:16 (`OFFER_TARGET_CONTEXT = forNonCombat().range(6.0)`, no `ignoreLineOfSight`), :41 `getNearestEntity(..., OFFER_TARGET_CONTEXT, ...)` |
| PiglinSpecificSensor.doTick, PiglinBruteSpecificSensor.doTick (nemesis) | The nemesis is a wither skeleton only. A WitherBoss isn't counted, so piglins and brutes don't take NEAREST_VISIBLE_NEMESIS from a wither, which Calcite does spawn. | world/mob.calx:13117 (brute, `find_closest_of(..., WITHER_SKELETON, ...)`), 13180 (piglin, `e.species == WITHER_SKELETON`) | xs | PiglinBruteSpecificSensor.java:29 and PiglinSpecificSensor.java:91 (`instanceof WitherSkeleton \|\| instanceof WitherBoss`) |
| PiglinSpecificSensor.doTick (nearest player not wearing gold) | Calcite tests `attackable_near(e)`, which adds an ally check. Vanilla's `body.canAttack(entity)` has no team or allied test, so a player on the piglin's team who doesn't wear gold is NEAREST_TARGETABLE_PLAYER_NOT_WEARING_GOLD in vanilla but not in Calcite. | world/mob.calx:13174 (`self.attackable_near(e)`), attackable_near at 34694 | xs | PiglinSpecificSensor.java:84 (`body.canAttack(entity)`) |
| TamableAnimal.canTeleportTo | Calcite tests only block colliders. Vanilla's `level.noCollision(this, box.move(delta))` also refuses on entity colliders (a boat, a shulker) and the world border. | world/mob.calx:30778 `teleport_to_owner` (`m.colliders` is blocks only) | xs | TamableAnimal.java:276-288 (`noCollision(this, getBoundingBox().move(delta))`) |
| BreedGoal.getFreePartner (PARTNER_TARGETING) | The partner is checked by plain distance (`d > 64.0`). Vanilla's `forNonCombat().range(8).ignoreLineOfSight()` still scales the range by the partner's visibility percent, so an invisible partner, or one wearing a matching head, is at a different range. | world/mob.calx:34879 `free_partner` | xs | BreedGoal.java:11 (`forNonCombat().range(8.0).ignoreLineOfSight()`), :64 `getNearbyEntities(..., PARTNER_TARGETING, ...)` |
| SpearUseGoal.tick (chargeSpeedModifier) | The charge speed is read only from `self.steering`. Vanilla reads `getRootVehicle()`, when that is a Mob, so a spear user riding something it doesn't control directly (a stacked mount) charges at 1 in Calcite instead of the root mob's modifier. | world/mob.calx:27408 `spear_goal` | xs | SpearUseGoal.java:86-89 (`mount = getRootVehicle(); if (mount instanceof Mob vehicleMob) speedModifier = vehicleMob.chargeSpeedModifier()`) |
| MoveThroughVillageGoal.canUse | It adds a `self.controlled` check that vanilla lacks. A mob being steered (D710) never starts the goal in Calcite, but vanilla starts it. D710 names stroll, leap and village goals as not starting, yet MoveThroughVillageGoal has no `hasControllingPassenger` test (only RandomStrollGoal does), so D710's note goes further than vanilla. | world/mob.calx:25166 (`if self.controlled`) | xs | MoveThroughVillageGoal.java canUse has no controlling-passenger check (`rg hasControllingPassenger ai/goal/MoveThroughVillageGoal.java` finds nothing) |

## Vanilla classes gone through

Goals:
- AvoidEntityGoal, BegGoal, BreakDoorGoal, BreathAirGoal, BreedGoal
- CatLieOnBlockGoal, CatSitOnBlockGoal, ClimbOnTopOfPowderSnowGoal
- DolphinJumpGoal, DoorInteractGoal, EatBlockGoal, FleeSunGoal, FloatGoal
- FollowPlayerRiddenEntityGoal (canUse, canContinue, start, stop and tick all match), FollowFlockLeaderGoal, FollowMobGoal, FollowOwnerGoal, FollowParentGoal
- GolemRandomStrollInVillageGoal, InteractGoal, LandOnOwnersShoulderGoal, LeapAtTargetGoal, LlamaFollowCaravanGoal
- LookAtPlayerGoal, LookAtTradingPlayerGoal, MoveBackToVillageGoal, MoveThroughVillageGoal, MoveTowardsRestrictionGoal, MoveTowardsTargetGoal, MoveToBlockGoal
- OcelotAttackGoal, OfferFlowerGoal, OpenDoorGoal, PanicGoal
- PathfindToRaidGoal, RandomLookAroundGoal, RandomStandGoal, RandomStrollGoal, RandomSwimmingGoal
- RangedAttackGoal, RangedBowAttackGoal, RangedCrossbowAttackGoal, RemoveBlockGoal, RestrictSunGoal, RunAroundLikeCrazyGoal
- SitWhenOrderedToGoal, SpearUseGoal, StrollThroughVillageGoal, SwellGoal, TemptGoal, TradeWithPlayerGoal, TryFindLiquidGoal (the dolphin's; TryFindWaterGoal's search was checked via `look_for_water`), UseItemGoal
- WaterAvoidingRandomFlyingGoal, WaterAvoidingRandomStrollGoal, ZombieAttackGoal

Target goals:
- OwnerHurtByTargetGoal, OwnerHurtTargetGoal, ResetUniversalAngerTargetGoal
- NearestHealableRaiderTargetGoal, NearestAttackableWitchTargetGoal
- DefendVillageTargetGoal (in passing; covered in round 1)

Sensors:
- HoglinSpecificSensor, PiglinSpecificSensor, PiglinBruteSpecificSensor
- AxolotlAttackablesSensor, FrogAttackablesSensor, BreezeAttackEntitySensor, WardenEntitySensor
- NearestBedSensor, SecondaryPoiSensor, NearestItemSensor
- AdultSensor, AdultSensorAnyType, IsInWaterSensor, HurtBySensor

Controls:
- FlyingMoveControl, JumpControl, SmoothSwimmingMoveControl, SmoothSwimmingLookControl

## Not reached, or only partly

- AvoidEntityGoal.tick when the avoided entity has been removed mid-flight: not traced through. It is minor at most.
- WrappedGoal and Goal.adjustedTickDelay are skipped as GoalSelector internals, which round 1 covered.
- Each mob's own inner goal classes (e.g. Fox's, Bee's, Panda's, Turtle's) are outside this slice's `ai/goal` package. Only the ones the slice's classes lead into were followed.
- RangedBowAttackGoal and RangedCrossbowAttackGoal were compared for state and timing only. The projectile spawn itself (`performRangedAttack`) belongs to the mobs' slices.

## Stale comments

- world/goals.calx:34-45 `LATER_BREED`, `LATER_TRIDENT` and `LATER_AVOID_LLAMA` are "comes later" placeholders. Only goal_names.calx:378-387 still reads them, and no mob registers them. Their comments say horse breeding, thrown tridents and llamas are missing, but `Goal.Breed` (mob.calx:3512…), `Goal.Ranged { drowned }` (goal_names.calx:125) and `Goal.Avoid { llama }` (goal_names.calx:160) now cover them.
- world/goals.calx:51-54, the `SEEK_PLAYER…` comment, says baby turtles on land are something "Calcite hasn't yet, so those find nothing". `SEEK_TURTLE` does match baby turtles out of water at world/mob.calx:25093.
- world/goals.calx:594-596, the `Goal.ResetAnger` comment, calls the goal "an enderman's, which alerts no others". It is registered for six kinds (mob.calx:2902, 3047, 3063, 3133, 3489, 3663). In vanilla, bee, wolf and zombified piglin alert others (see the table).
- world/mob.calx:26130 says "Only players hurt mobs so far." Mobs do hurt mobs in Calcite (`hurt_by_in` searches `self.prey`), and that is why the anger-reset row above exists.
- world/mob.calx:13114 and :13137 say "as Calcite makes no withers". Calcite does spawn the wither, so its absence from the piglin nemesis checks is now a gap (see the table).
- docs/decisions.md D710 says the village goals don't start while steered. For MoveThroughVillageGoal this matches no vanilla check (see the table).
