# Creaking plan (CAL-412, in wt2 after the warden WIP)

Vanilla: world/entity/monster/creaking/{Creaking,CreakingAi}.java, level/block/entity/CreakingHeartBlockEntity.java,
level/block/CreakingHeartBlock.java, util/SpawnUtil (ON_TOP_OF_COLLIDER_NO_LEAVES, checkCollisions true, SPAWNER).

Bridge (as spawners are): level's block entity loop pushes `hearts_ticked` (like `spawners_ticked`), network runs
`heart_tick(d, pos)` after the loop with entities. Heart state kept per pos (like `brewing`): ticks_existed, ticker,
emitter, emitter_target, output_signal; creaking UUID in the block entity tag as "creaking" (saved).
Creaking's tick asks whether the heart at home protects it: entities get, before they tick, each loaded heart's creaking
UUID by pos (snapshot), `heart_protects(home, uuid)`.

Heart serverTick, in order: ticks_existed++; analog output = 15 - floor(clamp(dist,0,32)/32*15) where protector found,
else 0; changed -> updateNeighbourForOutputSignal. emitter>0: >50 two trail particles (toward, away); %10 with target:
target = protector box center; sound creaking_heart_hurt at lerp(0.2+0.8*(100-e)/100) BLOCKS, volume e/2/100+0.5;
emitter--. `ticker-- < 0`: ticker = nextInt(5)+20 (level random); updated state (uprooted without logs and no creaking;
else awake if CREAKING_ACTIVE env attribute (night) else dormant) -> setBlockAndUpdate, return if uprooted. No creaking:
awake, spawning monsters, not peaceful, a player within 32 (getNearestPlayer, not creative-excluding? false = any) ->
spawnProtector: trySpawnMob(CREAKING, SPAWNER, pos, 5, 16, 8, ON_TOP_OF_COLLIDER_NO_LEAVES, true); game event
entity_place; entity event 60; setTransient(home, maluses). Then creaking makeSound(creaking_spawn), heart sound
creaking_heart_spawn BLOCKS 1 1. With creaking: (not active-time and not persistent) or dist > 34 or playerIsStuckInYou
(counter>4 of eye inside box, NEAREST_PLAYERS) -> removeProtector(null) -> tearDown.
getCreakingProtector: by UUID; not found and ticks_existed >= 30 -> cleared.

Creaking: monster, 1 health, 3 attack, 0.4 speed, 32 follow, step 1.0625, xp 0, can float; data CAN_MOVE true,
IS_ACTIVE false, IS_TEARING_DOWN false, HOME_POS optional block pos. Brain: sensors NEAREST_LIVING, NEAREST_PLAYERS;
core Swim(0.8, only canMove), LookAtTargetSink(45,90), MoveToTargetSink; idle(10): StartAttacking(isActive, NEAREST_
VISIBLE_ATTACKABLE_PLAYER), SetEntityLookTargetSometimes(8, 30..60), RunOne(stroll 0.3 x2, walk to look target 0.3/3
x2, DoNothing 30..60 x1); fight(10): walk to target 1.0, Melee(canMove, 40), StopAttacking(target not in
NEAREST_VISIBLE_ATTACKABLE_PLAYERS). updateActivity: can't move -> default activity, else FIGHT, IDLE.
aiStep: invulnerability/attack anim counters; checkCanMove (players near; canAttack & not allied; looking at me
isLookingAtMe(0.5,false,true, eyeY, y+0.5*scale, mid) unless active and wearing disguise (carved pumpkin);
activate within 144 sq: ATTACK_TARGET, game event entity_action, sound activate, IS_ACTIVE); change -> entity_action
game event, sound unfreeze / stopInPlace + freeze; CAN_MOVE set. Controls (look, move, jump, nav, body) do nothing
frozen. push/knockback/isPushable only when can move.
tick: home and heart doesn't protect -> health 0. tickDeath: heart-bound and tearing down -> deathTime++, >45 tearDown.
tearDown: crumble particles (pale oak wood 100, awake heart 10, center, spread 0.3 size), death sound, discard.
hurtServer with home and not bypass: not invulnerable, anim<=0, alive; responsible player or living/projectile direct
else false; anim 8, event 66, game event entity_action; heart protects -> player ? creakingHurt (heart: particles 20,
awake -> 2..3 resin spreads, emitter 100, target center); hurt sound (creaking.sway). Return true, no damage.
removeProtector(damage source) from explosion: deathEffects (die, twitch), tearing down, health 0.
Sounds: ambient none active else creaking.ambient; hurt sway when heart-bound; death creaking.death; step 0.15.
Saves home_pos. Fire immune heart-bound; no portals heart-bound. HomeNodeEvaluator: BLOCKED beyond 1024 sq of home
where not nearer than the mob.
Heart block: comparator from output_signal; onExplosionHit -> removeProtector(source); preRemoveSideEffects ->
removeProtector(null) (CAL-296's last part). hasRequiredLogs: pale oak logs along its axis both sides.

Mob hooks found (wt2 line numbers drift):
- aiStep prefix: next to `if self.species == FOX { self.fox_ai_start(...) }` before `think` (counters, check_can_move).
- nav tick in think_after (`self.navigation.tick`) skip frozen; move control chain add `else if CREAKING and frozen {}`
  before `else if self.moves.tick`; look chain before `else if self.species != BEE`; jump: frozen -> jumping false,
  jump flag kept; body turn: before `} else if self.refuse_to_move() {` (~9103).
- step branch in think_after like BREEZE: tick_brain then frozen ? use_default() : set_first_valid([FIGHT, IDLE]).
- isLookingAtMe: like `stared_by` (~23918) but cone 0.5 not over distance, three gaze heights (eyeY, y+0.5*scale,
  mid), line of sight VISUAL (see through transparent) and fluid NONE; `sees` is the collider one, needs a visual one.
- data: CAN_MOVE MONSTER_OWN, IS_ACTIVE +1, IS_TEARING_DOWN +2, HOME_POS +3 (OPTIONAL_BLOCK_POS).
- Brain consts already in wt2 brain.calx: creaking_sensors/activities, STOP_CREAKING 6, FIND_CREAKING 9, WHO_CAN_MOVE 3.
