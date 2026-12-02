# Entities: what Calcite lacks against vanilla 26.3

Every row was checked in Calcite's code. Entity types Calcite runs in full are left out. Sizes: xs < ~30 lines, s ~30-150, m ~150-500, l ~500-1500, xl > 1500.

| vanilla thing (class) | what Calcite lacks | where in Calcite | size |
|---|---|---|---|
| **Markers, interactions and displays** | | | |
| **Tameables** | | | |
| `Consumable.onConsume` for a fox (instant potion effects, riding) | A fox eating something whose `potion_contents` has an instant effect (healing, harming, saturation) reports `Shown.Missing` for it, as mobs take no instant effects yet. A fox riding something as it eats chorus fruit reports `Shown.Missing` instead of getting off and teleporting. | src/world/mob.calx:27550 (`fox_eats`), :27625 (`fox_teleport`) | s |
| `CatRelaxOnOwnerGoal.giveMorningGift` (holder in another level) | A cat whose leash holder is in another dimension teleports about its own block instead of its holder's, and reports `Shown.Missing`. | src/world/mob.calx:30644 (`cat_gift`) | xs |
| **Golems and helpers** | | | |
| `HappyGhast.continuousHeal` (`isInClouds`) | The clouds are read as the dimension's layers give them, `visual/cloud_color`'s alpha and `visual/cloud_height` (CAL-620), not spatially interpolated over the biomes about it; no vanilla biome sets either, so only a pack's biome that does is missed | src/world/mob.calx:21732 (`happy_ghast_heal`); src/world/environment.calx | s |
| **Villagers and traders** | | | |
| `AssignProfessionFromJobSite` with a job site in another dimension; `Villager.releasePoi` and `GoToPotentialJobSite.stop` where that dimension's POI chunk isn't read | A villager with no profession within 2 of a potential job site whose memory is in another dimension doesn't take that site's profession: the brain tick would need the other level's POI type and a `refreshBrain` mid-tick (`Shown.Missing`). A ticket given back in another dimension (`ReleasePoi`) is dropped with a `Missing` notice when that level hasn't read the chunk's POIs, which vanilla reads then. | src/world/mob.calx:15416; src/server/network.calx:28416 (`release_poi_in`) | xs |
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
| `ThrownTrident` riptide (`Player.checkAutoSpinAttack`, `TridentItem.releaseUsing`) | A spin's trident moved out of the hand it was used from during the spin isn't worn by its hit; reported. Vanilla wears the same stack wherever it went. | src/server/network.calx (`attack_after`) | xs |
| `ThrownEnderpearl.onHit` across dimensions | A pearl whose owner isn't a player doesn't bring that owner from another dimension, and an End portal doesn't keep a pearl whose owner hasn't seen the credits. Both reported. | src/server/network.calx:69877, :38586 | xs |
| `FallingBlockEntity` `TileEntityData` on landing | Merged into the block entity it places and loaded, but where Calcite can't load that block entity's type yet, it's reported. | src/server/network.calx:17131 | xs |
| `AreaEffectCloud` `custom_particle` of a vibration toward an entity | A vibration particle whose destination is an entity, read back as only its UUID, can't be written to the client; Calcite reports it and keeps the cloud's own color. Vanilla's stream codec throws on it. | src/server/network.calx:33472, :33515 | xs |
| `Entity.teleport` (`/tp`) to another dimension of kept types | A mannequin or another type Calcite keeps but doesn't run can't be read again in the target dimension, so the teleport fails and reports. | src/server/network.calx:39246 | xs |
| **Riding and vehicles** | | | |
| **Spawning** | | | |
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
