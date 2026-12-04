# living-2: gap audit, round 2 (CAL-520)

Vanilla: `oracle\decompiled\26.3\net\minecraft\`. Calcite: `wt-audit\src\` (paths below are relative to it).

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `Mob.interact` (Mob.java:1127, 1136), `Player.interactOn` (Player.java:838), `Entity.interact` untie (Entity.java:2380) | A player's interaction with a mob doesn't post `ENTITY_INTERACT` (vibration frequency 6). Vanilla posts it, with the player as source, whenever `checkAndHandleImportantInteractions` or `mobInteract` takes the action, when an item's `interactLivingEntity` does (name tag, saddle, dye, shears and the like), and when a leash is untied. Calcite posts it only for the armadillo brush. That's once where vanilla posts twice (Armadillo.java:334, then Mob.java:1136), and from the armadillo, not the player. | Searched `entity_interact"` in src: hits only at `world/mob.calx:33774` (armadillo brush), `server/network.calx:17455` (dispensed brush) and the shelf at `world/block_use.calx:580`. Mob interaction is at `server/network.calx:56422-56960` and `world/mob.calx:33755-33850`. | s | Sculk sensors and wardens don't hear mob interactions. A calibrated sensor reads the wrong frequency. |
| `RandomizableContainerBlockEntity.canOpen` / `ServerPlayer.openMenu` | A spectator opening a chest, barrel or similar container with a loot table not rolled yet: vanilla refuses with `container.spectatorCantOpen` (red, action bar), doesn't roll the loot and opens no menu. Calcite unpacks the loot (drawing from the loot random) and opens the menu. | The spectator branch at `server/network.calx:45229` and `open_container` at `server/network.calx:14732-14792` (`unpack_for` at 14381). Searched `spectatorCantOpen` in src: no hits. | s | Loot gets rolled (and the random advances) by spectators. The container fills and a menu opens where vanilla shows a message. |
| `ServerPlayer.teleport(TeleportTransition)` / `teleportSpectators` | A player changing dimension doesn't take along the spectators whose camera is on them. Vanilla teleports each such spectator to the same `TeleportTransition` and resets their camera when needed. Calcite leaves them in the old dimension, still spectating an entity that's gone. | `change_dimension_by` at `server/network.calx:17638-17711` has no spectator pass. `set_camera` and `follow_camera` are at 64577-64640. Searched `teleportSpectators` and `teleport_spectators`: no hits. | s | Spectators following a player through a portal or `/tp` to another dimension stay behind. |
| `ServerPlayer.restoreFrom` (keepEverything, the End exit) | Shoulder entities (parrots) aren't copied. Vanilla's `restoreFrom` with keepEverything copies `shoulderEntityLeft` and `shoulderEntityRight`. Calcite's rebuilt player leaves them out. | `respawned_player` at `server/network.calx:85345-85386`. The struct literal at 85386 copies no shoulder field. | s | A parrot on a player's shoulder is lost leaving the End through the exit portal. |
| `Entity.interact` (Entity.java:2353) | Sneak-using a lead on a leashable that's leashed to someone else (taking the leash over) doesn't post `ENTITY_ACTION` with the player as context. | Leash branch at `server/network.calx:56555`. Searched `entity_action"`: only mob-side posts in `world/mob.calx` (11619-11850, 30017, 30533). | xs | One vibration (frequency 4) missing. |
| `Player.startSleeping` / `LivingEntity.startSleeping` | Vanilla stops riding first (`if (this.isPassenger()) this.stopRiding();`). Calcite doesn't. | `start_sleeping` at `server/network.calx:44704`. | xs | A player in a minecart or boat next to a bed who uses the bed sleeps while still a passenger. |
| `ServerPlayer.startSleepInBed` / `ZombifiedPiglin.isPreventingPlayerRest` | Vanilla counts a monster near the bed only where `isPreventingPlayerRest(level, player)` is true. A zombified piglin is true only when angry at that player. Calcite counts every monster. | `monster_near_bed` at `server/network.calx:44684`, and the comment at 44580. | xs | Zombified piglins in the Nether (where beds explode anyway) or nearby farms block sleep with `block.minecraft.bed.not_safe`. |
| `AgeableMob.ageBoundaryReached` | When a baby grows up while riding a boat that's too small for it (`!this.isBaby()` and a `Boat` vehicle that can't fit an adult), vanilla dismounts it. Calcite only resets the baby flag and size. | `set_age` at `world/mob.calx:6101` (doc comment at 6099). | xs | A grown mob stays seated in a boat it would be thrown out of. |
| `NeutralMob.updatePersistentAnger` (NeutralMob.java:84-86) | The creative, spectator and peaceful release applies only when the anger target is a `Player`. Calcite's loop runs over every follower, mobs included, so in peaceful a neutral mob angry at another mob lets go. | `update_anger` at `world/mob.calx:26086-26090` (no `p.mob` check). | xs | Peaceful only, and only for mob-on-mob anger. |
| `AgeableMob` / age lock (golden dandelion) | Vanilla checks the `#cannot_be_age_locked` entity type tag. Calcite hard-codes zombie horse, skeleton horse and villager, so a data pack can't change the tag. | `age_lock` at `world/mob.calx:34246`. | xs | Only differs with a data pack that edits the tag. |
| `Mob.equipItemIfPossible` / `canHoldItem` | Possible gap: the `canHoldItem` check isn't run as its own step. Some subclasses (piglin, fox, allay, dolphin, villager) override it. Calcite's `wants_to_pick_up` and `can_replace` may cover them, but I didn't check each override. | `equip_if_possible` at `world/mob.calx:38100-38112`. | xs | Not confirmed. Check the subclass overrides against `wants_to_pick_up`. |

## Classes gone through

Each was compared line by line, and they match apart from the rows above:

- **Inventory:**
  - `Inventory`: `add`, `addResource`, `getSlotWithRemainingSpace` (selected slot, then 40, then 0-35), `getFreeSlot`, `placeItemBackInInventory`, `dropAll` and `tick` (`world/menu.calx:2392-3022`, `world/inventory.calx`).
  - `PlayerEquipment`, with the slot order mainhand, offhand, feet, legs, chest, head, body, saddle.
  - `StackedContents` / `RecipePicker`, `StackedItemContents` and the recipe-book placement (`world/stacked.calx`, `world/menu.calx:3499-3699`). The insertion order is deliberate (D27, D908).
- **Attributes:** `AttributeInstance`: value maths, the order of add value, add multiplied base and add multiplied total, add, addOrUpdate (value equality), remove and save. `AttributeMap`: save, load, `getAttributesToSync` and `getAttributesToUpdate`. Also `DefaultAttributes` and the `RangedAttribute` clamps (`world/attributes.calx`).
- **Damage:**
  - `CombatRules.getDamageAfterAbsorb` and `getDamageAfterMagicAbsorb`, and the armor effectiveness clamp from the weapon's `ARMOR_EFFECTIVENESS` (`world/living.calx:2411`, 6152-6208).
  - `DamageType` difficulty scaling, `DamageScaling` and `DamageEffects` (`world/damage.calx:351`).
- **Mob:**
  - `Mob`: `pickUpItem` and the `aiStep` looting (`world/entities.calx:11243-11348`), `equipItemIfPossible`, `canReplaceCurrentItem` (`world/mob.calx:38030-38330`), `checkDespawn` (`world/mob.calx:5931`) and `doHurtTarget` (`server/network.calx:21502-21757`).
  - The `serverAiStep` order (`world/mob.calx:21389-21480`) and the `noActionTime` count (`world/mob.calx:8800-8840`).
  - The `interact` paths for name tag, leash and spawn egg (`world/mob.calx:33470-33850`, `server/network.calx:56422-56960`) and drop chances (`world/mob.calx:37996-38027`).
- **Other mob classes:** `PathfinderMob` (walk target value and the panic/restriction basics), `AgeableMob` (age, `setAge` and the growth item), `NeutralMob` (anger timer, target and release) and `TamableAnimal` (tame, sit, owner death message at `world/mob.calx:36161`).
- **Player:** `Player.attack` with the crit (animate action 1), the magic crit (action 2), knockback, sweep (`server/network.calx:52083-52343`, 55738-56036) and `swing` (53518-53604). Also `Player.startSleepInBed`, `stopSleepInBed` and wake-up animate action 0 (`server/network.calx:44416-44760`).
- **ServerPlayer:** the respawn path (`server/network.calx:82970-83066`), `restoreFrom`, `changeDimension`, `openMenu` and `updateOptions` (`server/network.calx:85424`).
- **ServerPlayerGameMode:** `handleBlockBreakAction`, `destroyAndAck` and the break-progress tick, including vanilla's `delayedTickStart` quirk (`server/network.calx:50602-50720`, 50984-51018).
- **LightningBolt** (`world/lightning.calx`, `server/network.calx:38908-39221`): fire, hits, `thunderHit`, the `LIGHTNING_STRIKE` game event and copper deoxidising.
- **Marker** (`world/display.calx`).
- **EntitySelector:** find, sort and limit (`server/network.calx:67654-67839`). `EntitySelectorParser` parses all 21 options (`command/selector.calx:409-760`), and `getSelector`, `createAabb` and `finalizePredicates` (rotation wrap, level) match (`command/selector.calx:171-207`, 371-382).
- **EquipmentSlot**, `EquipmentSlotGroup` and the equipment slot indices.

## Not reached

- The per-option predicates in `EntitySelectorOptions` (`type`, `nbt`, `scores`, `advancements`, `predicate`, `team` and `gamemode` matching). Only their parsing and the selector's finalisation were compared.
- `PathfinderMob`'s leash behaviour (`closeRangeLeashBehaviour` and the elastic pull).
- `ServerPlayerGameMode.destroyBlock`, `useItem`, `useItemOn` and `changeGameModeForPlayer`.
- `Mob.populateDefaultEquipmentSlots`, `enchantSpawnedEquipment`, `finalizeSpawn`, `dropPreservedEquipment` and equipment shearing.
- `DamageSources` (which source each cause builds) and `CombatTracker` (death messages).
- `canHoldItem` overrides in Mob subclasses (see the last row).

## Stale "not yet" comments

- `server/network.calx:38906-38907` says the `LIGHTNING_STRIKE` game event is something Calcite doesn't do yet. It does: `bolt_strikes` posts it at 38936 and 38947.
- `server/network.calx:44580` says every monster prevents rest, "as every monster Calcite..." That's true of Calcite's code but not of vanilla, where zombified piglins only block sleep when angry (see the table). It's a gap, not a deliberate difference: no decisions.md row covers it.
