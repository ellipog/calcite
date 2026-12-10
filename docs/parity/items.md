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
| `can_break` / `can_place_on` (`AdventureModePredicate` with `BlockPredicate`) | `blocks`, `state` and `nbt` are tested, and the last block tested is kept, `lastCheckedBlock` (CAL-597). Vanilla keeps that on each predicate object, which copies of a stack share and each decode makes anew; Calcite keeps one per player and component, told apart by the component's value, and a projectile's own `can_break` keeps none ([CAL-599](https://acta.aaenz.no/aaen-studios/calcite#CAL-599)) | src/world/digging.calx (`adventure_test`) | xs |
| **Data components: entity data and spawning** | | | |
| **Data components: blocks and containers** | | | |
| **Data components: books and instruments** | | | |
| **Dispensers: behaviors (`DispenseItemBehavior.bootStrap`, `DispenserBlock.getDefaultDispenseMethod`)** | | | |
| **Enchantments: effect components** | | | |
| `LivingEntity.getDamageAfterArmorAbsorb` of a horse's body armor that a hurt breaks | The armor's wear is worked out in the hurt (`hurt_wear`, CAL-807), but the level takes the broken armor off after the hurt, so its armor still counts for that hurt. Vanilla's `hurtAndBreak` breaks it in `hurtArmor`, before `getArmorValue` is read ([CAL-854](https://acta.aaenz.no/aaen-studios/calcite#CAL-854)) | src/world/living.calx (`actually_hurt`), src/server/network.calx (`wear_living_by`) | xs |
| **Enchantments: entity effect types** | | | |
| `SummonEntityEffect` (`summon_entity`) | A type that isn't a mob is made by reading it from its ID alone (`entity_from`), not by its type's constructor, so one that Calcite keeps but doesn't run is reported and not summoned. Where the summoner is a player whose connection is out as the effect runs, the bolt has no cause | src/server/network.calx (`enchanted_summon`, `summoned_other`) | s |
| **Enchantments: providers** | | | |
| **Loot: conditions** | | | |
| **Loot: entity predicates** | | | |
| **Loot: item, block and location predicates** | | | |
| **Loot: number, score and NBT providers** | | | |
| **Loot: pool entries** | | | |
| **Loot: functions** | | | |
| **Advancements: criterion triggers** | | | |
| **Menus: opening and validity** | | | |
| **Combat: damage types and sources** | | | |
| `CombatTracker.getMessageForAssistedFall` / `getLocalizedDeathMessage` | A name the hurt's caller didn't give is found among the level's entities at the hurt and again at death (`named_blame`, `named_now`), any entity's, and a name found at the hurt is kept once the entity's gone (`death-gone`, `death-creeper`). Where the level's entities were out at the hurt and the entity is gone by the death, the message says `death.attack.generic` and the gap is reported. Vanilla keeps the entity in the damage source, so it's named even then | src/server/network.calx (`named_blame`, `entity_name_in`) | xs |
| A projectile an armor stand owns as a living cause (`CombatTracker.shouldEnterCombat`, `DamageSource.scalesWithDifficulty`) | A rocket, wind charge, fireball or thrown potion an armor stand owns hurts as if nothing living caused it, so a player it hurts isn't brought into combat and its damage doesn't scale with difficulty; an arrow's counts the stand. The explosions' `mob_griefing` checks read the same flag for vanilla's `Mob` test ([CAL-810](https://acta.aaenz.no/aaen-studios/calcite#CAL-810)) | src/server/network.calx (`rocket_hurt`, `wind_hurts`, `fireball_hurts_by`, `splash_source`, `wind_burst`, `wither_skull_hit`, `large_fireball_hit`) | s |
| **Combat: attacks, weapons and blocking** | | | |
