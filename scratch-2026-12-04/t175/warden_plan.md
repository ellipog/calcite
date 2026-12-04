# Warden plan (CAL-207, in wt2 on dd53e747)

Vanilla: oracle/decompiled/26.3/net/minecraft/world/entity/monster/warden/{Warden,WardenAi,AngerManagement,AngerLevel}.java,
world/entity/ai/behavior/warden/*.java, ai/sensing/WardenEntitySensor.java, util/SpawnUtil.java.

Done:
- brain.calx (wd_brain.pl): memories 98-110, MEMORIES 111, names, saved_as; ACTIVITY_EMERGE 23/ROAR 24/INVESTIGATE 25;
  SENSOR_WARDEN_ENTITY 20; LOOK_TARGET_ONLY -202; STOP_WARDEN 5; Behavior variants Emerging, Digging, Roar, RoarTarget,
  WardenLook, Sniffing, TryToSniff, SonicBoom, ForceUnmount, DigCooldown + needs; warden_sensors/memories/activities.

To do in mob.calx (checklist from BREEZE sites):
- const WARDEN 85; enemy_kind; built() monster branch (brain made, memories registered, fire immune, maluses
  UNPASSABLE_RAIL 0, DAMAGING 8, POWDER_SNOW 8, LAVA 8, FIRE 0, FIRE_IN_NEIGHBOR 0; can float; xp 5; never despawns;
  nextStep moveDist+0.55; canRide false; knockback resist 1).
- species_named/type_name/shape (0.9 x 2.9, eyes default 0.85h; digging/emerging height 1.0), data_of (CLIENT_ANGER_LEVEL int).
- refresh_sounds (ambient by anger, none roaring/digging/emerging; hurt/death; step 10 loud; volume 4).
- tracking range 16; hurt_and_death; experience_reward 5; load/save "anger" {suspects:[{uuid,anger}]} and "listener".
- tick: Ticker (allay-like Carried), dig cooldown when persistent; customServerAiStep: brain tick, darkness every
  (tickCount+id)%120 within 20 (source = warden: allied check), anger tick every 20 + sync, updateActivity order
  EMERGE, DIG, ROAR, FIGHT, INVESTIGATE, SNIFF, IDLE.
- behaviors in may_start/start/still/tick/stop; sensor SENSOR_WARDEN_ENTITY; StopAttacking STOP_WARDEN (no tired);
  LookAt LOOK_TARGET_ONLY.
- listener (radius 16, #warden_can_listen, canReceive rules, canTriggerAvoidVibration) + onReceiveVibration anger.
- hurtServer anger; doHurtTarget event 4 + attack_impact + sonic cooldown 40; doPush anger; invulnerable/ignore explosion
  while digging/emerging; not pushable then; dampens vibrations.
- add entity packet data 1 when emerging.
- Shrieker summon: SpawnUtil.trySpawnMob(WARDEN, TRIGGERED, 20, 5, 6, ON_TOP_OF_COLLIDER, false); monster spawn rules
  (isDarkEnoughToSpawn draws level random); finalizeSpawn (DIG_COOLDOWN 1200; emerging pose + IS_EMERGING 134; agitated).
- Sessions: wardens (summoned by command near survival bot), warden-summon (shrieker at warning 3 in the dark).
