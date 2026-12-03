# Entities: what Calcite lacks against vanilla 26.3

Every row was checked in Calcite's code. Entity types Calcite runs in full are left out. Sizes: xs < ~30 lines, s ~30-150, m ~150-500, l ~500-1500, xl > 1500.

| vanilla thing (class) | what Calcite lacks | where in Calcite | size |
|---|---|---|---|
| **Markers, interactions and displays** | | | |
| **Tameables** | | | |
| `TeleportRandomlyConsumeEffect.apply` for a mob riding something | A mob riding something as it eats chorus fruit draws its tries after the first around where it rode, not where it gets off. Vanilla's `stopRiding` puts it where it gets off, `dismountVehicle`, after its first try is drawn, and the rest start from there; Calcite works out where a mob gets off only as the next entity's tick begins. | src/world/mob.calx (`mob_teleport_randomly`) | s |
| **Golems and helpers** | | | |
| **Villagers and traders** | | | |
| `AssignProfessionFromJobSite`, `Villager.releasePoi` and `GoToPotentialJobSite.stop` where another dimension's POI chunk isn't read | A villager taking a profession at a job site in another dimension gets no profession, and a ticket given back there (`ReleasePoi`) is dropped, each with a `Missing` notice, when that level hasn't read the chunk's POIs, which vanilla reads then. | src/server/network.calx (`poi_type_in`, `release_poi_in`) | xs |
| **Raids** | | | |
| **Monsters: undead and common** | | | |
| **Monsters: special** | | | |
| **Nether mobs** | | | |
| **Illagers** | | | |
| **Bosses** | | | |
| **Shared mob mechanics** | | | |
| **Non-mob entities** | | | |
| `ArmorStand` hurt and effects | Reported as missing: post-attack enchantment effects of its equipment when an arrow a player shot or no one shot hits it, and their effects on the arrow of a mob's that hit it, `DAMAGING_ENTITY`; and an enchanted spear's effects when a mob stabs it. A mob's arrow and an ender dragon's wing or head strike do them, `stand_worn_on_mob`. | src/server/network.calx (`arrow_post_attack`'s stand branch, `mob_stab_stand`, `stand_worn_on_mob`) | xs |
| `ThrownTrident` riptide (`Player.checkAutoSpinAttack`, `TridentItem.releaseUsing`) | A spin's trident is followed through the player's inventory and cursor, but where something moves it out of both whole, it's reported when it would be worn. That covers the cursor's thrown out, one dropped as a menu closes with no room, one swapped or exchanged into a container's own slot, a creative drag over two slots or more, and a creative pick with no free slot. Vanilla wears that same stack where it went, in an item entity or a container. | src/server/network.calx (`spin_wear`) | xs |
| `AreaEffectCloud` `custom_particle` of a vibration toward an entity | A vibration particle whose destination is an entity, read back as only its UUID, can't be written to the client; Calcite reports it and keeps the cloud's own color. Vanilla's stream codec throws on it. | src/server/network.calx:33472, :33515 | xs |
| **Riding and vehicles** | | | |
| **Spawning** | | | |
| **Attributes** | | | |
| `Entity.setPosRaw` → `updateWaypoint` for mobs and armor stands | A mob's or armor stand's waypoint is looked at again once a tick, not at each `setPosRaw`: where its last own move in the tick put it (CAL-683), so a tick where it moves itself twice, or something else moves it after, sends one update for where it is as its tick ends, among its sounds where that last move was, or after them where only something else moved it. One moved outside its tick other than by `/tp` (an enderman's teleport as it's hurt) isn't updated till its next tick. A non-player whose icon `/waypoint modify` changed from another dimension isn't tracked in the source's. | src/world/living.calx (`waypoint_at_end`); src/server/network.calx (`Shown.Waypoint`, `waypoint_moved`) | xs |

## Stale gap comments (not gaps)

These comments or README notes say something is missing that Calcite now does. They're not counted above:

- goals.calx:36-48, 60, 67: creakings, llamas, turtles and axolotls "Calcite doesn't make yet". All are species now. The goals they describe are still gaps (`LATER_AVOID_CREAKING`, powder snow, `SEEK_AXOLOTL`), except the wolf's avoid-llama goal.
- `LATER_TRIDENT` and `LATER_BREED` are defined but unused. Drowned trident throwing and horse breeding are implemented.
- mob.calx:110-121, the module's "Not yet" list (loot pickup, riding, creeper explosions, conversions, cures). All are done.
- mob.calx:3568, llama breeding "Calcite hasn't yet". Llamas breed.
- mob.calx:24202, turtles "which Calcite hasn't yet", and mob.calx:34000, rabbits and foxes "aren't in Calcite".
- README `world.mob` row: trading, golem summoning and job-site yielding "Missing notices"; README `world.brain` row: `Behavior.Unmade` (gone).
- path_finder.calx:21 (strider), navigation.calx:20 (riding mob) and spawners.calx:11 (cat spawner) say these come later. All three are done.
