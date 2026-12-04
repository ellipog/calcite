# Turtles (CAL-201, after D806)

Vanilla: animal/turtle/Turtle.java (650), level/block/TurtleEggBlock.java.

## Turtle
- Animal. Data: HAS_EGG bool, LAYING_EGG bool (after ageable). Saved home_pos (BlockPos codec int array), has_egg.
  read: home_pos or blockPosition. finalize: home = blockPosition, then super.
- Attributes: animal + health 30, speed 0.25, step_height 1.0. Not leashable. Not pushed by fluid.
- Maluses: WATER 0, DOOR_IRON_CLOSED/WOOD_CLOSED/OPEN -1. Nav: AmphibiousPathNavigation (drowned has it, CAL-175)
  with isStableDestination override: travelPos set -> block is water, else block below not air.
- Move: TurtleMoveControl: updateSpeed (in water +0.005 vy; far from home (16) speed max(s/2,0.08); baby max(s/3,0.06);
  on ground max(s/2,0.06)); MOVE_TO and nav not done: dd<1e-5 speed 0 else rotlerp 90, body=yrot,
  speed lerp 0.125 to target, vy += speed*yd*0.1. else speed 0.
- travelInWater: moveRelative 0.1, move, *0.9, no target and (!goingHome or home not within 20) vy -0.005.
- Ambient interval 200; land ambient when not in water, on ground, not baby; else super (turtle.ambient?) — check
  sounds json. Swim sound volume*1.5 TURTLE_SWIM. Hurt/death baby variants. Step SHAMBLE(_BABY) 0.15. nextStep +0.15.
- Baby scale 0.3, baby dims attach passenger (0, height, -0.25) then scale 0.3.
- canFallInLove && !hasEgg. Food #turtle_food. Offspring turtle.
- getWalkTargetValue: !goingHome and water fluid -> 10; onSand -> 10; else light cost.
- aiStep: laying egg and counter>=1 and %5==0 and onSand -> level event 2001 below block id; game event.
- ageBoundaryReached: grown and mob drops -> gift loot gameplay/turtle_grow (scute).
- thunderHit: hurt lightning MAX.
- Spawn rule: y < sea+4, onSand, bright enough.

## Goals
0 TurtlePanic 1.2 (lookForWater 7 else random); 1 TurtleBreed (sets hasEgg, ages 6000, xp nextInt(7)+1, no baby);
1 LayEgg (MoveToBlock 16; home within 9; reached and not in water: counter<1 set laying; >200 sound BLOCKS 0.3
  pitch level random, egg nextInt(4)+1 above, block place event, hasEgg false, laying false, inLove 600; counter++);
2 Tempt 1.1 #turtle_food; 3 GoToWater (MoveToBlock 24, baby speed 2.0, verticalSearchStart -1, recalc %160, 1200);
4 GoHome (random nextInt(reducedTickDelay(700)) and home > 64 or has egg; getPosTowards 16/3 pi/10, 8/7 pi/2, 16/5);
7 Travel (in water; random 1025-512, 9-4, 1025-512; hasChunksAt 34); 8 LookAtPlayer 8; 9 RandomStroll 1.0 interval 100.

## Check first
- MoveToBlockGoal in Calcite (bees/foxes/cats use something?), DefaultRandomPos.getPosTowards, PanicGoal.lookForWater.

# Bats (after turtles)
Vanilla ambient/Bat.java (245). AmbientCreature (not Mob goals). Data BYTE flags (resting 1), set resting in ctor.
Saved BatFlags. Health 6 (mob attributes). Volume 0.1, pitch *0.95. Ambient: resting and own nextInt(4)!=0 -> none.
Not pushable, no doPush, no pushEntities. Movement emission EVENTS, no fall damage, ignores block triggers.
tick: after super, resting -> motion 0, y = floor(y)+1-height; else vy*0.6. isFlapping !resting and tickCount%10==0.
customServerAiStep: resting: above conductor -> nextInt(200) head rot nextInt(360); nearest player non-combat 4 ->
wake, event 1025 unless silent; else wake + 1025. Flying: target cleared if not empty or y<=minY; null or nextInt(30)
or within 2 -> new target x+n7-n7, y+n6-2, z+n7-n7; motion += (signum*0.5 - m)*0.1 (y 0.7f); yRot += wrap(yRotD-yRot);
zza 0.5; nextInt(100) and above conductor -> rest. hurt: resting -> wake. Spawn: natural.calx already reads bats_spawnable_on.

## Bats, more (2026-11-21)
- EntityType: AMBIENT, 0.5 x 0.9, eyes 0.45, clientTrackingRange 5, dontTrackDeltas (no motion packets; Tracker has a crystal flag for it). Not leashable.
- Constructor sets resting (flags 1) but load reads BatFlags or 0: summoned bats aren't resting; natural spawns are.
- Mob.serverAiStep: customServerAiStep then moveControl.tick (WAIT sets zza 0), so zza 0.5 is lost.
- Hooks in mob.calx: construction branch (~1640), think_after species step (~12403), tick-after (~5833 chain), voice_pitch x0.95, sound_volume 0.1, ambient: resting and own nextInt(4)!=0 -> none.
- Nearest player: goals.nearest_player(m, f, blocks, sensing, looker, players, 4.0, body.y, true, 0) (forNonCombat range 4, sight checked).
- Conductor above: f.redstone_conductor(state).
- Level event 1025 at its block, unless silent: Shown.Level?
- canDestroyEgg: also bats -> add to is_turtle (rename is_egg_safe).
- add_mob (network ~21840): Tracker.of_stand then tr.range = mb.tracking_range(); bats need tr.deltas = false (field private in item_tracker.calx:139, make pub or add fn), tracking_range 5.
- Not pushable: mob.pushable() (mob.calx ~4166) false for BAT; push_entities (entities ~5935) skips BAT (empty pushEntities).
- Ignores block triggers: entities.plate_counts (~2973 Entity.Mob arm) and touchers (~3019 Entity.Mob arm), living.calx ~4181 (marker check) — exclude bats; check tripwire too.
- Hurt: hurtServer wakes it before super (after invulnerable check).
- voice_pitch (mob ~25269) x0.95 for BAT; hurt/death sounds entity.bat.hurt/death; ambient entity.bat.ambient.
- hurt (mob ~23458): like parrot, if BAT and not invulnerable_to(...) and resting: set resting false.
