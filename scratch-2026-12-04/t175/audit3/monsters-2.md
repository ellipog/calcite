# Gap audit round 2: monsters-2

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `Warden.canTargetEntity`, `Warden.VibrationUser.canReceiveVibration` | No world-border checks. Vanilla turns away a target whose box is outside the border (`getWorldBorder().isWithinBounds(livingEntity.getBoundingBox())`) and a vibration whose position is outside it (`isWithinBounds(pos)`). Calcite does neither, so a warden angers at, sniffs, roars at and sonic-booms entities outside the border, and hears vibrations from outside it. The comment gives the reason as "The world border isn't in Calcite's yet", but `world/border.calx` exists and other code already uses `isWithinBounds`. | `src/world/mob.calx:42950-42963` (`warden_can_target`); `src/world/game_events.calx:87-98` (warden listener); `src/server/network.calx:6436-6447` (`warden_deaf_to`) | s | Vanilla `Warden.java` `canTargetEntity`'s last condition and `canReceiveVibration`'s `level.getWorldBorder().isWithinBounds(pos)`. Grepped `src/` for `isWithinBounds`/`border` beside the warden code: nothing. |
| `Warden.VibrationUser.canReceiveVibration` → `canTargetEntity` → `isAlliedTo` | Before the warden hears a vibration, it checks the source with creative/spectator/alive only (players) or warden/invulnerable/dead only (mobs), never `isAlliedTo`. A warden on a team therefore hears its allies' vibrations: tendril clicks (entity event 61, `entity.warden.tendril_clicks`), a 40-tick `VIBRATION_COOLDOWN`, and possibly a disturbance location. Vanilla drops those vibrations. `warden_may_target` has the ally check (CAL-517); this filter doesn't. | `src/server/network.calx:6438-6447` (`warden_deaf_to`); `src/world/entities.calx:12095-12103` (`warden_ignores`) | xs | Vanilla `canReceiveVibration`: `!(context.sourceEntity() instanceof LivingEntity l && !canTargetEntity(l))`, and `canTargetEntity` includes `!this.isAlliedTo(entity)`. |
| `Guardian` target goal (`NearestAttackableTargetGoal<LivingEntity>` with `GuardianAttackSelector`) → `NearestAttackableTargetGoal.getTargetSearchArea` | Calcite searches squids and axolotls only 4 blocks above and below the guardian's box. In 26.3, `getTargetSearchArea` inflates the box by the follow range (16) on all three axes, so vanilla guardians target squids and axolotls up to 16 blocks above or below. The comment cites the old `inflate(d, 4, d)`. | `src/world/mob.calx:24975-24989` (`p.y > b.max_y + 4.0 or p.y + f64(p.height) < b.min_y - 4.0`) | xs | 26.3 `NearestAttackableTargetGoal.getTargetSearchArea` returns `getBoundingBox().inflate(followDistance, followDistance, followDistance)`. |
| `Skeleton.addAdditionalSaveData` → `ConversionTracker.addAdditionalSaveData` | Calcite always saves `FreezingTime` as -1. Vanilla saves the running freeze count while the skeleton is in powder snow (`isAfflicted`), so in Calcite a skeleton saved or unloaded mid-freeze restarts its 140-tick count on reload. The zombie's drowning save does pass its affliction. | `src/world/mob.calx:39655` (`save_conversion(mut t, "FreezingTime", "StrayConversionTime", MONSTER_OWN, false)`) vs `:39629` (zombie passes `self.living.body.water_eyes`) | xs | Vanilla `ConversionTracker.addAdditionalSaveData` writes `afflictionTime` when `isAfflicted.getAsBoolean()` (skeleton: `isInPowderSnow`), else -1. |
| `Warden.canTargetEntity` | Calcite never lets a warden target an axolotl that is playing dead: `warden_can_target` accepts a mob only where `n.enemy` is set, and `Near.enemy` is false while it plays dead. Vanilla `canTargetEntity` doesn't call `canBeSeenAsEnemy`, so a warden still angers at, roars at and attacks it. | `src/world/mob.calx:42961` (`return n.species == PLAYER or n.enemy`); `src/world/entities.calx:11753` (`enemy: not ... invulnerable and not e.playing_dead()`) | xs | Vanilla `Warden.canTargetEntity` checks `isInvulnerable()` and `isDeadOrDying()` only. `Axolotl.canBeSeenAsEnemy` is the only place playing dead is checked, and only `TargetingConditions.isCombat` reads it, which the warden's brain doesn't use. |
| `AngerManagement.angerByUuid` (`Object2IntOpenHashMap<UUID>`) | Calcite keeps lost suspects in a list in insertion order. Vanilla iterates a hash map, so: (a) `createUuidAngerPairs` saves `anger.suspects` past the live suspects in hash order, not insertion order; (b) `convertFromUuids` re-adds suspects in hash order, which breaks ties in the stable sort; (c) a save with a UUID listed twice loads once in vanilla (last wins) but twice in Calcite. | `src/world/warden.calx:48` (`by_uuid: List<...>`), `:55-76` (`from_tag` pushes each pair), `:151-172` (`tick_kept`) | xs | Vanilla `AngerManagement` constructor `angerByUuid.put(...)` per pair; `tick`/`convertFromUuids` iterate `object2IntEntrySet()`. |

## Vanilla classes gone through

All match, apart from the rows above:

- Blaze (goals, fireball volleys, `aiStep` hover, `isSensitiveToWater`).
- Breeze, BreezeAi, LongJump, Shoot, ShootWhenStuck, Slide, BreezeUtil. ShootWhenStuck and Slide were checked through the brain lists and their start/stop.
- Creaking and CreakingAi (activities, `doHurtTarget`, `customServerAiStep`).
- Drowned: `registerGoals`, `DrownedTridentAttackGoal`, `performRangedAttack`, and `RangedAttackGoal` itself.
- Endermite, Giant.
- Evoker spell goals (fangs, summon, wololo); SpellcasterIllager casting goal and `customServerAiStep`.
- Ghast (goals, fireball, move control). Guardian (attack goal, move control, `aiStep`, target selector).
- Hoglin, HoglinAi, HoglinBase (`hurtAndThrowTarget`, `throwTarget`). Zoglin.
- Husk. Illusioner (mirror and blindness spells, bow, `finalizeSpawn`).
- MagmaCube, Slime and AbstractCubeMob (jump, move control). Phantom (goals, size, anchor).
- Piglin, PiglinAi (activities, hunting, admiring, bartering throw), AbstractPiglin zombification save. PiglinBruteAi activities.
- StartAdmiringItemIfSeen, StopAdmiringIfItemTooFarAway, StopAdmiringIfTiredOfTryingToReachItem, StopHoldingItemIfNoLongerAdmiring, StartHuntingHoglin, RememberIfHoglinWasKilled.
- Pillager. Silverfish (WakeUpFriends, MergeWithStone, hurt trigger, spawn rule). Skeleton and AbstractSkeleton (bow goal, freeze conversion tick).
- Spider and CaveSpider (attack and target goals, climbing, finalize, poison). Vex.
- Vindicator (break-door goal, Johnny, `customServerAiStep`, finalize). Witch.
- Zombie: goals, `ZombieAttackTurtleEggGoal`/`RemoveBlockGoal` with its sounds and particles, `BreakDoorGoal`.
- Warden (`tick`, `customServerAiStep`, `doHurtTarget`, `hurtServer`, `increaseAngerAt`, vibration user, `finalizeSpawn`, navigation's XZ distance), WardenAi, AngerManagement, AngerLevel.
- The warden behaviours: Roar, SonicBoom, Sniffing, Digging, Emerging, TryToSniff, SetRoarTarget, SetWardenLookTarget, ForceUnmount.
- Shulker goals (attack, peek, nearest-target and defense goals).

## Not reached, or only partly

- Drowned: `DrownedGoToWaterGoal`, `DrownedGoToBeachGoal`, `DrownedSwimUpGoal`, `DrownedMoveControl`, `DrownedAttackGoal`'s `canUse` filter, `okTarget`, `travel`/`updateSwimming`.
- PiglinBrute: the class's own `customServerAiStep`/`playAngrySound`/`hurtServer`; only its activity list and `finalizeSpawn` were compared.
- PiglinAi beyond the parts named above: `getSoundForActivity`, `angerNearbyPiglins`, `wantsToPickup`, and the `avoidRepellent`/`avoidZombified` details.
- Creaking: the link to its heart (`Creaking.tick`'s heart checks and `tearDown`) and its custom move, look and jump controls.
- AbstractPiglin `customServerAiStep`'s conversion timer was only checked through its save fields.

## Stale "not yet" comments

- `src/world/mob.calx:116-121`, the module's "Not yet" list: "a zombie's or skeleton's conversion once it comes, and a skeleton freezing in powder snow, which Calcite doesn't find it in yet". Both exist now: the freeze is at `mob.calx:8312-8318` and conversions go through `convert_step` and `Shown.Converted`. Other items on that list (loot pickup, jockeys, creeper explosions) look stale too, but I didn't verify them.
- `src/world/mob.calx:23994-23997`, `shulker_attack_goal` doc: "its bullet, which Calcite doesn't make yet, said missing". The goal now fires a `ShulkerBullet` that its level makes (D774, about line 24016).
- `src/world/goals.calx:40-42`, `LATER_TRIDENT`: "throwing tridents, which Calcite doesn't make yet". The drowned's trident goal and throw exist (`mob.calx:27118`, `drowned_throw`). The constant is referenced only at `goal_names.calx:384`.
- `src/world/mob.calx:24898-24901`, `nearest_goal` doc: "iron golems and turtles, which Calcite hasn't yet, it finds none of". `nearest_goal` handles `SEEK_GOLEM` (`:25056-25059`) and `SEEK_TURTLE` (`:25093`, baby turtles on land).
- `src/world/mob.calx:42950-42953`, `warden_can_target` doc: "The world border isn't in Calcite's yet". The border exists (`world/border.calx`); this check is simply missing (row 1).
