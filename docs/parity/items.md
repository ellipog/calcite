# Calcite gaps: items, combat and progression (vanilla 26.3)

Size: xs < 20 lines, s 20-100, m 100-300, l 300-1000, xl > 1000. Bold rows are sub-area headings.

| vanilla thing (class) | what Calcite lacks | where in Calcite (file:line, or "none") | rough size |
|---|---|---|---|
| **Items: entities placed or spawned from items** | | | |
| **Items: used on blocks** | | | |
| **Items: used in the air or over time** | | | |
| **Items: hooks run for mobs** | | | |
| **Items: crafting hooks** | | | |
| **Data components: use and consume** | | | |
| **Data components: combat** | | | |
| **Data components: adventure-mode predicates** | | | |
| **Data components: entity data and spawning** | | | |
| **Data components: blocks and containers** | | | |
| **Data components: books and instruments** | | | |
| **Dispensers: behaviors (`DispenseItemBehavior.bootStrap`, `DispenserBlock.getDefaultDispenseMethod`)** | | | |
| **Enchantments: effect components** | | | |
| **Enchantments: entity effect types** | | | |
| **Enchantments: providers** | | | |
| **Loot: conditions** | | | |
| `EntityHasScoreCondition` (`entity_scores`), `EnvironmentAttributeCheck` (`environment_attribute_check`), `TeamPredicate` (`team`), `ScoreboardValue` (int `score`), `StorageValue` / `StorageNbtProvider` (`storage`), `EnvironmentAttributeValue` (float `environment_attribute`) | The scores, command storages, environment attributes and teams reach every roll the network makes (`give_context`): commands, `compute`, selector predicates, entity rolls (`roll_entity_loot`, `roll_inline_loot`: deaths, fishing, shearing, brushing, gifts), chests and chest vehicles a player opens, merchants' offers, the vault's display and advancement criteria. The rolls the level makes by itself (block drops, containers unpacked by no one, and the composter's, a farmer's composting among them, brewing stand's and furnace's providers) read them as the network last lent them (`lend_loot`): as the level's tick or the part of it that rolls began, or as the command or packet being handled began. So what an entity's tick changes in between, such as a kill's score, isn't read till the next lend. Only the objectives, storages and attributes the world's loot names are lent, so a provider a stack holds inline that names another doesn't find it. Enchantment effects get none of them, as their 40 or so contexts are each built where they're used. There `entity_scores` and `score` report "Scores in loot where its caller didn't give them" and a `score` provider uses its fallback, `environment_attribute_check` is false and the provider gives 0, both reported, a storage reads empty, and `team` is reported | src/server/network.calx (`give_context`, `lend_loot`) | m |
| `DamageSourceCondition` context | The enchantment damage contexts (`mob_damage_context`, `body_damage_context`, `damage_context`, `mob_on_mob_context`) pass `damage_source: true` without `damage_tags`, so any `tags` test there reports "Damage type tags in loot". Each of their 20 or so callers deals its own type (`mob_attack`, `mob_attack_no_aggro`, `sting`, `player_attack`, `mace_smash`, `indirect_magic`, …) and would pass its tags | src/server/network.calx (`mob_damage_context`, `body_damage_context`, `mob_on_mob_context`) | s |
| **Loot: entity predicates** | | | |
| `EntityNbtPredicate`, `PassengerPredicate`, `TargetedEntityPredicate`, `EntitySlotsPredicate`, whole `VehiclePredicate`, `EntityExactDataComponentsPredicate` / `EntityPartialComponentsPredicate` (`components`, `predicates`), `PlayerPredicate`'s `stats`, `recipes`, `advancements` and `looking_at` | Read where a roll asks for them (`asks_of`), of each context entity with an ID, in every roll that goes through `give_context` (`asked_again`). The entity is read from its level. A player is read from their connection, or from the one a criterion or chest is for. A block's drops read their breaker as the network lends it, with what the block's table asks (`lend_seen`). Reported ("…where it isn't known") and false for an entity read from what its hit kept after it's gone (`gone_looted`), for a player whose connection is out of the server's list while the roll runs, for an enderman whose carried block drops as it dies (it's out of its level's entities then), and in enchantment effects, which don't go through `give_context`. There `vehicle` falls back to its type and passengers | src/server/network.calx (`give_context`, `asked_again`, `lend_seen`) | s |
| `EntityFlagsPredicate`, `SteppingOnPredicate`, `EntityLocationPredicate` of an entity gone before its context is read | A projectile, explosive or dragon part read after it's gone, from what its hit kept (`gone_looted`: a fireball's, wind charge's, wither skull's, rocket's, thrown potion's, ender pearl's, fangs', crystal's, TNT's, falling block's, lightning bolt's, a target block's arrow's, a dragon part's), has no `is_in_water` or `stepping_on`, and those are reported and false. An entity a criterion names that's no longer in its level has no place either | src/server/network.calx (`gone_looted`, `entity_looted`) | s |
| **Loot: item, block and location predicates** | | | |
| `LocationPredicate.structures` | Reported where the chunk's structure references aren't held whole, where vanilla would load the chunk | src/world/loot.calx:4863 | xs |
| **Loot: number, score and NBT providers** | | | |
| `ContextNbtProvider` (entity targets), `CopyComponentsFunction` from an entity | An entity's data and components are read as the entity predicates above read them (`give_context`), and are reported ("The data of {kind}", "The components of {kind}") for the same entities: gone ones, players whose connection is out while the roll runs, an enderman as its carried block drops, and the entities of enchantment effects | src/world/loot.calx (`looted_entity`), src/server/network.calx (`asked_again`) | s |
| **Loot: pool entries** | | | |
| `SlotLoot` (`slots` entry) | An entity's slot ranges are read as the entity predicates above read them (`give_context`), and are reported for the same entities | src/world/loot.calx (`slot_stacks`) | s |
| **Loot: functions** | | | |
| `SetNameFunction` / `SetLoreFunction` (with `entity`) | Resolved for the entity in every roll that goes through `give_context` (`resolve_for_entity`), and for a block's breaker as the network lends it (`lend_known`). Reported where the entity has no ID, as one read after it's gone (`gone_looted`). Also reported in a block's drops where the breaker can't be found to resolve for as it's lent: a player breaking it, whose connection is out of the server's list as the break's handled, and a villager harvesting, a silverfish waking or an enderman dying, whose level's entities are out | src/server/network.calx (`give_world`, `lend_known`), src/world/loot.calx (`loot_component`) | s |
| **Advancements: criterion triggers** | | | |
| **Menus: opening and validity** | | | |
| **Combat: damage types and sources** | | | |
| **Combat: attacks, weapons and blocking** | | | |
