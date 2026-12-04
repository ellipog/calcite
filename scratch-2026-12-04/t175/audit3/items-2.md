# Gap audit round 2: items-2

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `MaceItem.knockback` / `knockbackPredicate` (a mob's smash on a mob) | No `attacker.isAlliedTo(nearby)` filter. Players and mobs on the attacking mob's team get pushed. `smash_players` gets striker `none`, so its own alliance check is skipped too. | `src/server/network.calx:23551` (`smash_players(d, none, ...)`), `:23553-23568` (loop has no `side.allied`). `mob_hurt_enemy` at `:23484-23493` has the check. | s | Read both. Vanilla `MaceItem.java:134`. Shows up with teams. |
| `RecipeManager.CachedCheck`: `AbstractFurnaceBlockEntity.quickCheck`, `BrewingStandBlockEntity.quickCheck`, `CampfireBlockEntity` `recipeCache` | No last-recipe hint. Vanilla tries the recipe it used last before the rest. Calcite always takes the first match in order. | `src/world/furnace.calx:44` `cooking_for`, `src/world/brewing.calx:165` `brewing_for`. Grep `lastRecipe\|last_recipe\|CachedCheck\|quickCheck\|recipeCache` in `src`: nothing. | xs | Only matters when two recipes match the same input (datapacks). |
| `BaseContainerBlockEntity.getLootContext` (fuel and brewing-fuel value providers, `CONTAINER_PROCESS`) | The context has origin and block state only. `BLOCK_ENTITY` and `CONTAINER` are missing, so a provider that reads them gets nothing. | `src/world/brewing.calx:71`, `src/world/furnace.calx:120` (`LootParams { origin, state }`) | xs | Vanilla `BaseContainerBlockEntity.java:184-187`. Datapack only. |
| `MobEffectInstance.withScaledDuration` / `mapDuration` | Calcite raises a duration of 0 to 1. Vanilla's `mapDuration` leaves 0 alone (`duration != 0`). | `src/world/effects.calx:348-353` (checks only `infinite()`) | xs | Vanilla `MobEffectInstance.java:195-196`. Reached by `potion_duration_scale` on a 0-tick effect. |
| `RepairItemRecipe.assemble` | Uses the raw `damage` component, not `getDamageValue` (clamped to 0..max). The result's damage is only `max(0)`, but `setDamageValue` clamps to max too. | `src/world/crafting.calx:905-911` | xs | Vanilla `ItemStack.java:429-435`. Matters for damage < 0 or > max_damage. |
| `FireworkRocketRecipe.assemble`, `DecoratedPotRecipe.assemble`, `FireworkStarFadeRecipe.assemble` | Component precedence is reversed. Calcite puts the recipe result's template components under the made ones (`components_of(given)`, then `put`). `ItemStackTemplate.apply` puts the template's over the patch. | `src/world/crafting.calx:782-784` (rocket), `:731-733` (pot), `:828` (fade) | xs | Datapack only: a result template that sets `fireworks` / `pot_decorations` / `firework_explosion`. |
| `BookCloningRecipe.getRemainingItems` | Vanilla `break`s after the first written book, so slots after it get no crafting remainder. Calcite keeps looping and fills later slots' remainders. | `src/world/crafting.calx:121-133` (`cloned` flag, no stop) | xs | Vanilla `BookCloningRecipe.java:131-139`. Datapack only: an ingredient with a remainder after the book. |
| `BundleContents.computeContentWeight` / codec / `Mutable` | Fraction sums are i64 with no overflow. Vanilla's int `Fraction` throws `ArithmeticException`, which becomes a codec error ("Excessive total bundle weight") and refuses the insert. | `src/world/menu.calx:4149` (fraction helpers), `src/world/loot.calx:6492` `bundle_weight` | xs | Needs nested bundles with weights whose int numerators or denominators overflow. |
| `TallGrassBlock.isValidBonemealTarget` | Extra `in_height(y + 1)` check. Vanilla only asks `canSurvive` and `isEmptyBlock(above)`. Above the build limit that is air, so vanilla takes the bone meal there. | `src/world/bone_meal.calx:139` | xs | Short grass or fern at the top build layer. |
| `Registry.getRandomElementOf` (bone meal on corals) | Draws from the blocks in registry order, not the tag's own order. | `src/world/bone_meal.calx:772` `random_of` (`for b in 0..f.block_count`) | xs | Same result with vanilla's coral tags, which list blocks in registry order. Differs only for a datapack that reorders `corals` / `wall_corals`. |
| `GrindstoneMenu.removeNonCursesFrom`: `AnvilMenu.calculateIncreasedRepairCost` once per curse kept | Calcite's `cost * 2 + 1` has no cap and overflows i32 from the 32nd curse. Vanilla's `(int)Math.min(cost * 2L + 1L, 2147483647L)` stops at `Integer.MAX_VALUE`. | `src/world/grindstone.calx:116-118` | xs | Vanilla `AnvilMenu.java:276-278`. Only for an item with 32+ curses (a datapack). |
| `RemoveBinomial.process` | `(int)Math.round(double)` casts a long, which wraps. Calcite saturates (`i32.saturate`). | `src/world/digging.calx:870-871` | xs | Only with n > 2^31. Practically unreachable. |

## Vanilla classes gone through

- **Trades:** `VillagerTrade` (getOffer draws, cost/result functions, `double_trade_price_enchantments`, `ADDITIONAL_TRADE_COST`), `TradeSet`, `TradeCost`, `AbstractVillager.addOffersFromTradeSet`, villager_trade / trade_set data and tags.
- **Item data:** `BundleContents` (weight, fraction maths, `Mutable` insert/remove), `GrowableMutableContainer`, `ItemContainerContents`, `ChargedProjectiles`.
- **Durability and enchantment values:** `ItemStack.hurtAndBreak` / `processDurabilityChange`, `EnchantmentHelper` (value pipelines, random sources), `RemoveBinomial`, `ScaleExponentially`, `LevelBasedValue`, `ItemEnchantments` (order is D522), `Enchantment.modify*` (their randoms).
- **Menus:**
  - `EnchantmentMenu`, `GrindstoneMenu.createResult`, `LoomMenu`, `CartographyTableMenu`.
  - `MapItem` / `MapItemSavedData` scaling, locking and `update` drawing.
  - `CrafterMenu` / `CrafterBlockEntity`.
  - `SmithingMenu`, `SmithingTransformRecipe` / `SmithingTrimRecipe`.
  - `StonecutterMenu`, `BeaconMenu` / `BeaconBlockEntity`.
  - `BrewingStandBlockEntity`, `BrewingRecipe`, `PotionIngredient`, `AbstractFurnaceBlockEntity`.
- **Recipes:**
  - `RecipeManager.CachedCheck`, `ShapedRecipePattern`, `Ingredient`.
  - Transmute, Dye, FireworkRocket, FireworkStar and FireworkStarFade recipes.
  - BannerDuplicate, ShieldDecoration, BookCloning, MapExtending, DecoratedPot, Imbue and RepairItem recipes.
  - `PotDecorations`.
- **Items:**
  - `PotionContents` (incl. `potion_duration_scale`), `MobEffectInstance`.
  - `ProjectileWeaponItem`, `BowItem`, `CrossbowItem` (player path, charging-sound flags), `TridentItem`, `MaceItem`.
  - `FishingRodItem`, `FishingHook` draws.
  - `BoneMealItem`, `GrassBlock`, `TallGrassBlock`.
  - `SpawnEggItem` (spawner / trial spawner `useOn`, `spawnOffspringFromSpawnEgg`, `onlyOpCanSetNbt`).

## Not reached

- `VillagerTrades` / `TradeRebalanceVillagerTrades` (datagen only in 26.3; the data was read instead).
- `MerchantOffer` in depth.
- `BundleItem` click paths (`overrideStackedOnOther` / `overrideOtherStackedOnMe`): only the contents maths was compared.
- The `CrossbowItem` mob path (`performShooting` from `CrossbowAttackMob`) in depth.
- `SpawnEggItem.use` (in water) in depth.
- `Fireworks` / `FireworkExplosion` codecs.
- `MapItemSavedData.tickCarriedBy`, decorations and banner markers.
- `AbstractFurnaceMenu` / `BrewingStandMenu` slot rules and `quickMoveStack` (round 1's click handler).
- `Enchantment.modify*` call sites beyond which random each draws from.

## Stale comments

- `src/world/crafting.calx:8-9` says "A map can't be extended until Calcite keeps maps' data". Map extending is implemented: `extends_map` (`crafting.calx:1227`), map scaling in `level.calx:10583` and `menu.calx:2553`.
