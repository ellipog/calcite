# Entities: what Calcite lacks against vanilla 26.3

Every row was checked in Calcite's code. Entity types Calcite runs in full are left out. Sizes: xs < ~30 lines, s ~30-150, m ~150-500, l ~500-1500, xl > 1500.

| vanilla thing (class) | what Calcite lacks | where in Calcite | size |
|---|---|---|---|
| **Markers, interactions and displays** | | | |
| **Tameables** | | | |
| `Wolf.hurtArmor` → `doHurtEquipment(BODY)` | Damage in `#bypasses_wolf_armor` but not `#bypasses_armor` (magic, thorns, wither, drowning, freezing, starving) should still wear the wolf's armor, by at least 1 or a quarter of it, `doHurtEquipment`. Calcite wears it only when it takes the whole hit. | src/world/living.calx:2195 (`actually_hurt`) | xs |
| `TamableAnimal.getTeam` (a pet's own team) | A sweep spares the attacker's pets and those of players on their team, but a pet in a scoreboard team of its own isn't checked, as mobs don't join teams yet (CAL-517). | src/server/network.calx:49239 (`sweep_attack`) | xs |
| `Consumable.onConsume` for a fox (instant potion effects, riding) | A fox eating something whose `potion_contents` has an instant effect (healing, harming, saturation) reports `Shown.Missing` for it, as mobs take no instant effects yet. A fox riding something as it eats chorus fruit reports `Shown.Missing` instead of getting off and teleporting. | src/world/mob.calx:27550 (`fox_eats`), :27625 (`fox_teleport`) | s |
| `CatRelaxOnOwnerGoal.giveMorningGift` (holder in another level) | A cat whose leash holder is in another dimension teleports about its own block instead of its holder's, and reports `Shown.Missing`. | src/world/mob.calx:30644 (`cat_gift`) | xs |
| **Golems and helpers** | | | |
| `HappyGhast.continuousHeal` (`isInClouds`) | Its 20-tick fast healing counts rain and snow at its block (`precipitationAt`) but not being in the clouds. `isInClouds` reads the spatially interpolated `visual/cloud_color` (its alpha) and `visual/cloud_height`, and Calcite has no ARGB colour attributes or spatial interpolation. | src/world/mob.calx:21732 (`happy_ghast_heal`); src/world/environment.calx | s |
| **Villagers and traders** | | | |
| `AssignProfessionFromJobSite` with a job site in another dimension; `Villager.releasePoi` and `GoToPotentialJobSite.stop` where that dimension's POI chunk isn't read | A villager with no profession within 2 of a potential job site whose memory is in another dimension doesn't take that site's profession: the brain tick would need the other level's POI type and a `refreshBrain` mid-tick (`Shown.Missing`). A ticket given back in another dimension (`ReleasePoi`) is dropped with a `Missing` notice when that level hasn't read the chunk's POIs, which vanilla reads then. | src/world/mob.calx:15416; src/server/network.calx:28416 (`release_poi_in`) | xs |
| `Villager.notifyTradeUpdated` from a hurt by the trading player that isn't a melee hit | The yes or no sound and the result slot sold again as a trading villager's offers are priced again on a hurt (`sells_repriced`) only happen on a melee hit by its trading player, through `hurt_mob`. An arrow they shot or `/damage ... by` them reprices the offers but doesn't play the sound or send the slot again. | src/server/network.calx:48979 (`hurt_mob`) | xs |
| **Raids** | | | |
| **Monsters: undead and common** | | | |
| **Monsters: special** | | | |
| **Nether mobs** | | | |
| `Shulker.onPeekAmountChange` (push) of a player riding with it | A player riding the same vehicle as an opening shulker is pushed; `isPassengerOfSameVehicle` should leave them, as `peek_push` leaves entities. | src/server/network.calx (`Shown.PeekPush`) | xs |
| **Illagers** | | | |
| **Bosses** | | | |
| `EnderDragon` phase without its tick | An unknown phase reports `Shown.Missing("An ender dragon's phase {phase}, its tick and its flight")` (only reachable from a bad saved phase). | src/world/mob.calx:35009 | xs |
| `WitherBoss.aiStep` powered particles (`level.random`) | With no level random lent, its 1-in-4 particle draw uses a throwaway random and reports `Shown.Missing` (RNG parity only). | src/world/mob.calx:8659-8670 | xs |
| **Shared mob mechanics** | | | |
| `Brain` tick without the level's random | Any brain mob ticked with no level random lent reports `Shown.Missing("A brain's tick without its level's random")` (RNG parity only). | src/world/mob.calx:12281 | xs |
| **Non-mob entities** | | | |
| `AbstractBoat` leash (`Leashable.restoreLeashFromSave`) | A boat whose saved leash points at a knot position doesn't make the knot there, and a boat leashed while it rides something doesn't get off. Both reported. | src/world/boat.calx:474-480 | xs |
| `ArmorStand` hurt and effects | Reported as missing: post-attack enchantment effects of its equipment when an arrow or an ender dragon's wing or head strike hits it, and an enchanted spear's effects when a mob stabs it. | src/server/network.calx:25073, :20928, :72106 | xs |
| `FireworkRocketItem.use` while gliding | The gliding player's leads aren't dropped when they boost (`dropAllLeashConnections`); reported. | src/server/network.calx:69324 | xs |
| `ThrownTrident` riptide (`Player.checkAutoSpinAttack`, `TridentItem.releaseUsing`) | Riptide's sweep, its hit on a player or armor stand, explosions from its hit, wear on the trident in the hand it came from, and a thrown trident's `use_remainder` are all reported missing. | src/server/network.calx:46422, :46440, :49356, :68050, :68130 | s |
| `ThrownEnderpearl.onHit` across dimensions | A pearl whose owner isn't a player doesn't bring that owner from another dimension, and an End portal doesn't keep a pearl whose owner hasn't seen the credits. Both reported. | src/server/network.calx:69877, :38586 | xs |
| `FallingBlockEntity` `TileEntityData` on landing | Merged into the block entity it places and loaded, but where Calcite can't load that block entity's type yet, it's reported. | src/server/network.calx:17131 | xs |
| `AreaEffectCloud` `custom_particle` of a vibration toward an entity | A vibration particle whose destination is an entity, read back as only its UUID, can't be written to the client; Calcite reports it and keeps the cloud's own color. Vanilla's stream codec throws on it. | src/server/network.calx:33472, :33515 | xs |
| `Entity.teleport` (`/tp`) to another dimension of kept types | A mannequin or another type Calcite keeps but doesn't run can't be read again in the target dimension, so the teleport fails and reports. | src/server/network.calx:39246 | xs |
| **Riding and vehicles** | | | |
| **Spawning** | | | |
| `MobBucketItem.spawn` for `axolotl_bucket`, `tadpole_bucket` | Emptying an axolotl or tadpole bucket lets nothing out; both go through `mobs_from_item`. Fish and sulfur cube buckets work. | src/server/network.calx:68763, :75325-75330 | xs (with the maker fix) |
| `NaturalSpawner.spawnCategoryForPosition` / `spawnMobsForChunkGeneration` for frogs, camels, axolotls | Frogs (swamps, mangroves), camels (desert) and axolotls (lush caves) can't be made. Once one is picked, natural spawning ends the category for that chunk this tick, and chunk-generation spawning ends the chunk's spawning and logs "{name} among the mobs chunks spawn as they generate", which also cuts short the other mobs of those biomes. | src/world/natural.calx:1308, :1588; src/server/network.calx:32216 | xs (with the maker fix) |
| `Husk.finalizeSpawn` camel-husk jockey | A husk that wins the 0.1 draw gets its iron spear, but `make_kind(CAMEL_HUSK)` returns none, so there's no camel husk mount and no parched rider. | src/world/mob.calx:7534-7536, :7653 | xs (with the maker fix) |
| `SpawnEggItem.useOn` on a trial spawner (`TrialSpawnerBlockEntity.setEntityId`) | Reports "A spawn egg setting a trial spawner's type" and does nothing. | src/server/network.calx:68966 | s |
| **Attributes** | | | |
| `Entity.setPosRaw` → `updateWaypoint` for mobs and armor stands | A mob's or armor stand's waypoint is looked at again once, as its tick ends, not at each `setPosRaw`. Its update packets come after its tick's sounds, and one moved outside its tick (`/tp`, an enderman's teleport) isn't updated till its next tick. A non-player whose icon `/waypoint modify` changed from another dimension isn't tracked in the source's. | src/world/living.calx:3318; src/server/network.calx:18153 | xs |

## Stale gap comments (not gaps)

These comments or README notes say something is missing that Calcite now does. They're not counted above:

- goals.calx:36-48, 60, 67: creakings, llamas, turtles and axolotls "Calcite doesn't make yet". All are species now. The goals they describe are still gaps (`LATER_AVOID_CREAKING`, powder snow, `SEEK_AXOLOTL`), except the wolf's avoid-llama goal.
- `LATER_TRIDENT` and `LATER_BREED` are defined but unused. Drowned trident throwing and horse breeding are implemented.
- mob.calx:110-121, the module's "Not yet" list (loot pickup, riding, creeper explosions, conversions, cures). All are done.
- mob.calx:3568, llama breeding "Calcite hasn't yet". Llamas breed.
- mob.calx:24202, turtles "which Calcite hasn't yet", and mob.calx:34000, rabbits and foxes "aren't in Calcite".
- README `world.mob` row: trading, golem summoning and job-site yielding "Missing notices"; README `world.brain` row: `Behavior.Unmade` (gone).
- path_finder.calx:21 (strider), navigation.calx:20 (riding mob) and spawners.calx:11 (cat spawner) say these come later. All three are done.
