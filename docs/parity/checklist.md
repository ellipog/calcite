# Vanilla 26.4 checklist

Every entry of vanilla 26.4's reports, registries, built-in data pack and decompiled mob AI, against the rig's sessions and [coverage.md](coverage.md) ([CAL-529](https://acta.aaenz.no/aaen-studios/calcite#CAL-529)). Written by `calx run --release rig/runner/checklist.calx`: don't edit it.

## Classes

Calcite runs one class's code for every block, item or entity vanilla makes as it, and one loot function's for every table that uses it, so a class counts as covered when a session names any of its members.

| Category | Classes | Named by a session | None | None, and not in coverage.md | A session counts when |
|---|---|---|---|---|---|
| [Recipe types](checklist/recipe-types.md) | 22 | 16 | 6 | 6 | its ID, or a recipe's result beside its station, is named |
| [Trade kinds](checklist/trade-kinds.md) | 13 | 13 | 0 | 0 | a profession that has one is named |
| [Block classes](checklist/block-classes.md) | 257 | 243 | 14 | 2 | a block of the class is named |
| [Item classes](checklist/item-classes.md) | 64 | 63 | 1 | 1 | an item of the class is named |
| [Entity classes](checklist/entity-classes.md) | 143 | 141 | 2 | 2 | an entity of the class is named |
| [Loot functions](checklist/loot-functions.md) | 42 | 40 | 2 | 1 | a step runs it, or a loot table that uses it is named |
| [Loot conditions](checklist/loot-conditions.md) | 20 | 19 | 1 | 1 | a step tests it, or a loot table that uses it is named |
| [Loot entry types](checklist/loot-entries.md) | 9 | 9 | 0 | 0 | a loot table that uses it is named |

### No session reaches, by risk

Differs: H where Calcite's hand-written source never names the class or function, M where it does once or twice, L otherwise and for the plain `Block`, `Item` and `BlockItem`. Seen: H for blocks, items and entities, L where every member is operator-only, M otherwise. Rows rated L on either are only in the category tables.

| # | Class | Category | Members | coverage.md | Differs | Seen |
|---|---|---|---|---|---|---|
| 1 | `IceCrystalBlock` | Block classes | 1 blocks: ice_crystal | yes | H | H |
| 2 | `IceBallItem` | Item classes | 1 items: ice_ball | no | M | H |
| 3 | `enchantment_active_check` | Loot conditions | no loot tables | no | M | M |

## Summary

| Category | Entries | Named by a session | None | None, and not in coverage.md | A session counts when |
|---|---|---|---|---|---|
| [Blocks](checklist/blocks.md) | 1311 | 392 | 919 | 110 | its ID is named |
| [Items](checklist/items.md) | 1686 | 621 | 1065 | 141 | its ID is named |
| [Entities](checklist/entities.md) | 163 | 161 | 2 | 2 | its ID is named |
| [Commands](checklist/commands.md) | 1374 | 544 | 830 | 96 | a step's command parses through it |
| [Game rules](checklist/game-rules.md) | 59 | 38 | 21 | 5 | its ID is named |
| [Loot tables](checklist/loot-tables.md) | 1473 | 542 | 931 | 931 | its path, or its block or entity, is named |
| [Advancements](checklist/advancements.md) | 127 | 29 | 98 | 82 | its ID is named |
| [Advancement triggers](checklist/triggers.md) | 58 | 38 | 20 | 1 | its ID, or an advancement that uses it, is named |
| [Recipes](checklist/recipes.md) | 2107 | 151 | 1956 | 1897 | its result is named beside its station |
| [Recipe types](checklist/recipe-types.md) | 22 | 16 | 6 | 6 | its ID, or a recipe's result beside its station, is named |
| [Enchantments](checklist/enchantments.md) | 43 | 35 | 8 | 0 | its ID is named |
| [Enchantment effect components](checklist/enchantment-effects.md) | 31 | 30 | 1 | 1 | its ID, or an enchantment that uses it, is named |
| [Mob effects](checklist/mob-effects.md) | 41 | 39 | 2 | 1 | its ID is named |
| [Damage types](checklist/damage-types.md) | 51 | 44 | 7 | 5 | its ID is named |
| [Mob goals](checklist/goals.md) | 183 | 181 | 2 | 2 | an entity that uses it is named |
| [Brain behaviours](checklist/behaviours.md) | 123 | 123 | 0 | 0 | an entity that uses it is named |
| [Block entity types](checklist/block-entities.md) | 49 | 47 | 2 | 1 | its ID, or a block that has one, is named |
| [Particles](checklist/particles.md) | 128 | 62 | 66 | 62 | its ID is named |
| [Sound events](checklist/sounds.md) | 2049 | 1721 | 328 | 328 | its subject (the entity, block or item) is named |
| [Data components](checklist/components.md) | 123 | 94 | 29 | 20 | a step sets, removes or tests it |
| [Villager professions](checklist/professions.md) | 15 | 14 | 1 | 1 | its ID is named |
| [Trade sets](checklist/trade-sets.md) | 68 | 68 | 0 | 0 | its profession is named |
| [Villager trades](checklist/trades.md) | 393 | 37 | 356 | 356 | its item is named beside its profession |
| [Structures](checklist/structures.md) | 52 | 20 | 32 | 31 | its ID is named |
| [Configured features](checklist/features.md) | 261 | 45 | 216 | 211 | its ID is named |
| [Placed features](checklist/placed-features.md) | 299 | 79 | 220 | 217 | its ID or its feature's is named |
| All | 12289 | 5171 | 7118 | 4507 | |

Of the sessions' 23827 commands, 87 don't parse against vanilla's tree: pieces of commands the steps build, and commands sent to be refused.

## Left out of coverage.md, by risk

Entries no session names and coverage.md doesn't either. Differs: H where Calcite's hand-written source never names it (its ID, or the class or type vanilla makes it as), M where it does once or twice, L otherwise, for blocks and items vanilla makes as the plain class, and for entries only data defines. Seen: by category, L for operator-only blocks and items and for particles only a client spawns. Rows rated L on either are only in the category tables.

| # | Entry | Category | Detail | Differs | Seen |
|---|---|---|---|---|---|
| 1 | `RangedZombieMeleeAttackGoal` | Mob goals | frostbite | M | H |
| 2 | `RangedZombieRangedAttackGoal` | Mob goals | frostbite | M | H |
