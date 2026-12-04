# monsters-4 (round 4, CAL-520)

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `Shulker.teleportSomewhere` | Sends no `GameEvent.TELEPORT` at the old block position, `Context.of(this)`, which vanilla posts between `setPos` and level event 2016. Sculk sensors, shriekers and wardens don't hear a shulker teleport. All three callers are affected: hurt below half health, bullet split, failed `findNewAttachment` in tick, and the shulker-box lid push. | `src/world/mob.calx:24218-24262` (`shulker_teleport`): `Shown.Unride`, data, sound, position, `Shown.Level(2016)`, peek, `target_to(none)`, with no `post_at`/`"minecraft:teleport"`. Grep for `"minecraft:teleport"` in `src` finds only the player's (`network.calx:80749`) and the random-teleport path (`mob.calx:28766`, `28796`). | xs | Vanilla `Shulker.java` line 344, `level.gameEvent(GameEvent.TELEPORT, oldPos, GameEvent.Context.of(this))` |
| `Shulker.teleportSomewhere` | Never tests `level.getWorldBorder().isWithinBounds(target)`, and its `noCollision` room test leaves out the border shape that `CollisionGetter.noCollision` adds near the border. A shulker within 8 blocks of the border can teleport outside it. `mob.border` is set on the hurt path (`network.calx:31106`), but `shulker_teleport` never reads it. | `src/world/mob.calx:24216-24217`, comment "The world border's taken to hold it."; `shulker_room` (`mob.calx:24161`) checks blocks and `others` only | xs | Vanilla `Shulker.java` lines 334-337; `CollisionGetter.java` lines 78-79 and 108-110 (`borderCollision`) |

No other gaps in the slice. Everything else listed below matched vanilla: memory requirements, durations, random draws and their order, sounds and their volumes, poses, entity events, packets and save fields.

## Notes (not gaps)

- `ShulkerLookControl.getYRotD`: Calcite multiplies by `RAD_TO_DEG` (`57.2957763671875`, the folded float) where vanilla shows `* 180.0F / (float)Math.PI`. `math/mth.calx:62-65` records this as decided (D415, D442).
- `HoldGroundAttackGoal` shout (`entities.calx:12185`): Calcite tests `< 64` where `TargetingConditions.test` rejects only `> 64`. They differ only at exactly 8.0 blocks. Not worth a card.
- `Digging.stop`: Calcite's `warden_discard` sets `removed` without the `getRemovalReason() == null` guard. Doing it twice changes nothing.
- Stale "not yet" comments in this slice: none found.

## Vanilla classes gone through

- Breeze: `breeze/LongJump` (canRun, the canJumpFromCurrentPosition/snapToSurface/tooCloseForJump/outOfAggroRange helpers, start, tick, stop, isFinishedInhaling/Jumping, calculateOptimalJumpVector with shuffledCopy and jump boost), `BreezeAi` (getActivities: core, idle, fight; `SlideToTargetSink` start and stop; updateActivity), `Shoot` (all of it, including getFiringYPosition), `ShootWhenStuck`, `Slide` (start, randomPointInMiddleCircle, withinInnerCircleRange), `BreezeUtil.randomPointBehindTarget` and `hasLineOfSight`, `Breeze.getFluidJumpThreshold`.
- Warden: `Roar`, `SonicBoom` (start, tick, stop, chest attachment 1.6, damage and knockback in `network.calx:24170`), `SetRoarTarget`, `TryToSniff`, `SetWardenLookTarget`, `Emerging`, `Digging`, `Warden.setAttackTarget`, `AngerManagement` (tick, convertFromUuids, increaseAnger including the uncapped add of the UUID-kept anger, clearAnger, Sorter, highestAnger, codec, save order), the `WardenAi.getActivities` lists.
- Shulker: `ShulkerLookControl.getYRotD` and `getXRotD`, `ShulkerBodyRotationControl`, `tick`/`findNewAttachment`, `canStayAt`, `isPositionBlocked`, `findAttachableSurface`, `teleportSomewhere`, `setPos`, `updatePeekAmount`, `onPeekAmountChange`, `getPhysicalPeek`, `ShulkerAttackGoal.tick`, `ShulkerPeekGoal`, `hurtServer`'s teleport and split trigger.
- Pillager: `RangedCrossbowAttackGoal` (all of it); `Raider.HoldGroundAttackGoal` (all of it, plus the shout in `entities.calx:12173`).
- `Strider.StriderPathNavigation.isStableDestination` (Calcite: `goals.calx:2189`, `mob.calx:2855`); `Creaking.CreakingPathNavigation.tick` (`mob.calx:21727`).
- `Bogged.getHardAttackInterval` and `getAttackInterval`, plus `AbstractSkeleton.reassessWeaponGoal`; Illusioner `registerGoals`, `IllusionerMirrorSpellGoal`, `IllusionerBlindnessSpellGoal` (with the `isHarderThan(2)` test), the `RangedBowAttackGoal` it uses, `performRangedAttack`.
- `Husk.finalizeSpawn` (second loot draw, a camel-husk try for every natural husk because the group data is re-wrapped each time, spawn box, order of camel husk and parched); `Endermite.aiStep` life timer and `Lifetime` save.
- `BreakDoorGoal` (canUse, canContinueToUse, start, stop, and tick's `isSwinging` test against `SwingState`).
- Piglin: `StartAdmiringItemIfSeen`, `StopAdmiringIfTiredOfTryingToReachItem`, `StopAdmiringIfItemTooFarAway`, `StartHuntingHoglin` (plus `PiglinAi.setAngerTarget`, `broadcastAngerTarget`, `setAngerTargetIfCloserThanCurrent`, `dontKillAnyMoreHoglinsForAWhile`).

## Not reached

- `Creaking.HomeNodeEvaluator.getPathType` and the rest of `Creaking`, beyond the navigation tick.
- `Warden` beyond the behaviours above: `WardenSpawnTracker`, vibration listening, `Warden.tick` and its `customServerAiStep`, the `Sniffing` behaviour's internals beyond `stop`.
- `ShulkerBullet` flight and `Shulker.hitByShulkerBullet`'s split, beyond the trigger.
- `Breeze.tick`'s particle draws, checked only against Calcite's comment (`mob.calx:18359`).
- `Illusioner`'s client-only illusion offsets (skipped as client-only).
