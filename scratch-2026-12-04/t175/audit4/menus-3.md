# menus-3: gaps

| Vanilla (class.method) | What Calcite lacks or does differently | Calcite code (file:line), or what you searched for | Size (xs, s, m, l) | Evidence |
|---|---|---|---|---|
| `BundleContents.selectedItem` / `BundleItem.overrideOtherStackedOnMe`, `overrideStackedOnOther`, `removeOne` | Vanilla keeps the bundle's selected item on the stack (`bundle_contents` selection), so it moves with the bundle on QUICK_MOVE, SWAP, CLONE and when the cursor carries it, and a carried bundle's secondary click empty-slot drop (`removeOne`) takes the selected item. Calcite keeps the pick per menu slot, so it's lost when the bundle moves, and the carried bundle's secondary click always removes with index -1 (the first item). | `src/world/menu.calx:442-445` (`bundle_picks` by slot), `menu.calx:967-979` (`select_bundle_item`), `menu.calx:1003-1016` (`prune_picks`), `menu.calx:1051` (`bundle_remove_one(mut held, -1, items)`) | s | Read `BundleContents.Mutable.removeOne` / `getSelectedItem` and the item's `toggleSelectedItem` path, against Calcite's per-slot list. A player who selects an item in a bundle, picks the bundle up and right-clicks an empty slot gets the selected item in vanilla and the first one in Calcite. |
| `AbstractContainerMenu.doClick` (SWAP, both stacks non-empty) | Vanilla calls `target.onTake(player, targetItemStack)` in both sub-branches (split and whole). Calcite's both-non-empty branch never calls `on_take`, so e.g. hotbar-key swapping a brewed potion out of a brewing stand bottle slot skips `PotionSlot.onTake` (`BREWED_POTION` criterion), and `Slot.onTake`'s `setChanged`. | `src/world/menu.calx:791-806` (no `on_take`); vanilla `AbstractContainerMenu.java:496-508` | xs | Code read side by side: vanilla 499 and 507 call `onTake`; Calcite's `set_by_player` calls only. |
| `ItemCombinerMenu.slotsChanged` (smithing) | Vanilla's `super.slotsChanged` broadcasts changes mid-click (listeners told of each slot before any is sent) whenever a smithing input changes. Calcite does this for the anvil (`listen_first`) but `smith_result` never sets `s.broadcast`, so slot listeners (`INVENTORY_CHANGED`, recipe unlocks it causes) fire interleaved with the slot packets instead of all before them. | `src/world/menu.calx:2832-2836` (`smith_result`, no `s.broadcast`); `network.calx:16341-16373` (flag use, anvil's `listen_first`) | xs | `ItemCombinerMenu.java:96-101` and `SmithingMenu.java:97-98` call `super.slotsChanged`; grep of `s.broadcast = true` in menu.calx shows stonecutter, grindstone, crafter, loom, cartography, enchanting, not smithing. |
| `SpawnEggItem.use` (water) → `Player.mayUseItemAt` | Vanilla's adventure-mode check is on `pos.relative(direction.getOpposite())` for the hit position. Calcite checks `can_place_on` against the hit liquid block itself. | `src/server/network.calx:78983` (`may_place_on(d, f, held, state, hit.bx, hit.by, hit.bz)`); vanilla `Player.java:1599-1607` | xs | Code read: vanilla `mayUseItemAt` builds the offset position; Calcite passes the hit block's. Affects adventure players whose egg has `can_place_on`. |
| `MapItemSavedData.toggleBanner` | Vanilla adds a banner marker while `!isTrackedCountOverLimit(256)`, i.e. `trackedDecorationCount <= 256`. Calcite adds only while `tracked < 256`, refusing the 257th tracked decoration vanilla allows. | `src/world/maps.calx:664` (`if self.tracked < 256`); `maps.calx:728-730` has `tracked_over` with vanilla's `>` but isn't used here | xs | `MapItemSavedData.java:476-478` `return this.trackedDecorationCount > limit;`, called with 256 in `toggleBanner`. |
| `MerchantMenu.removed` | Vanilla drops both payment slots (`SERVER_ONLY`) when `!player.isAlive()` or disconnected. Calcite drops them only when the connection closes or the player is removed, so a dead player whose merchant menu closes in the 20 ticks before removal (villager dies or moves past 4 blocks, `AbstractVillager.stillValid`) gets the payments put back into an inventory already dropped, and they're lost instead of dropped. | `src/server/network.calx:16671` (`if con.closing or con.player.removed`) | xs | `MerchantMenu.java:159` checks `!player.isAlive()`; `AbstractContainerMenu.dropOrPlaceInInventory` (used by other menus) checks `isRemoved()`, which Calcite does follow (D427). |

## Stale comments

- `src/server/network.calx:77396-77397` says Calcite never has the bundle's selection when a bundle is used, but `network.calx:77415` reads `con.player.menu.bundle_pick(slot)`.
- `src/world/mob.calx:37978-37980` says the regeneration effect and the `TRADE` trigger wait, but `network.calx` `traded` (16033-16076) adds `REGENERATION` on level-up and calls `villager_traded`.

## Checked and matching

`resetLastActionTime` on container click, button click and place recipe (`network.calx:52185-52198`); `MerchantOffer` cost formula, `increaseUses`, `updateDemand`, `resetUses`, special price; `MerchantContainer.updateSellItem` with `selectionHint`; `Villager.rewardTradeXp` (3 + nextInt(4)), level-up order with `updateTrades` and `updateSpecialPrices`, `shouldRestock` / `restock` / `catchUpDemand`; `ServerPlaceRecipe` (`testClearGrid`, `clearGrid`, `clampToMaxStackSize`, `moveItemToGrid`); quick craft (`quickcraftSlots`, split types, `getQuickCraftPlaceCount`); pickup all with `canTakeItemForPickAll`; THROW and CLONE; each listed menu's `quickMoveStack`, `mayPlace`, `mayPickup`; beacon payment and `handleSetBeaconPacket`; crafter slot toggles (`handleContainerSlotStateChanged`); loom, stonecutter, cartography button clicks; `CrossbowAttackMob.performCrossbowAttack` / `performShooting` draws; `Fireworks` / `FireworkExplosion` codecs; `MapItemSavedData.tickCarriedBy`, `addDecoration`, `calculateRotation`, frame markers; `EnchantmentHelper.selectEnchantment`, `getAvailableEnchantmentResults`, `filterCompatibleEnchantments`.

## Vanilla classes gone through

- `world/inventory/`: `AbstractContainerMenu` (`doClick` in full, `clearContainer`, `dropOrPlaceInInventory`, `slotsChanged`), `AbstractFurnaceMenu`, `FurnaceResultSlot`, `FurnaceFuelSlot`, `BrewingStandMenu` (and its potion, ingredient and fuel slots), `CrafterMenu`, `CrafterSlot`, `NonInteractiveResultSlot`, `LoomMenu`, `StonecutterMenu`, `CartographyTableMenu`, `SmithingMenu`, `ItemCombinerMenu`, `MerchantMenu`, `MerchantResultSlot`, `MerchantContainer`, `BeaconMenu`, `AbstractCraftingMenu`
- `recipebook/ServerPlaceRecipe`
- `ServerGamePacketListenerImpl`: `handleContainerClick`, `handlePlaceRecipe`, `handleContainerButtonClick`, `handleContainerSlotStateChanged`, `handleSetBeaconPacket`, `handleSelectTrade`, `handleContainerClose`
- `world/item/trading/`: `MerchantOffer`, `MerchantOffers`, `ItemCost`
- `world/entity/npc/villager/`: `AbstractVillager` (`notifyTrade`, `stillValid`, `setTradingPlayer`), `Villager` (trade XP, level-up, restock, demand, special prices)
- `BundleItem`, `BundleContents`, `SpawnEggItem.use`, `CrossbowItem`, `ProjectileWeaponItem`, `CrossbowAttackMob`
- `Fireworks`, `FireworkExplosion`
- `MapItemSavedData`, `MapDecoration`
- `EnchantmentHelper.selectEnchantment`, `getAvailableEnchantmentResults`; `Enchantment.modify*` call sites: item-filtered values (`item_value`), holder values (`holder_value`), mob values (`mob_value`), player values (`player_value`), mob experience (`killer_experience`), crossbow charge time

## Not reached, or only skimmed

- `Enchantment.modify*` call sites beyond those above: durability change, ammo use, projectile count and spread, piercing, knockback, armor effectiveness, fishing luck and speed, trident spin, equipment drops
- `WanderingTrader` offer generation and its restock
- `MapItem.update` (pixel drawing) and how `MapItem.inventoryTick` orders against `tickCarriedBy`
- `ResultSlot.onTake` for the crafting table and inventory grid (`onCraftedBy`, remaining items)
- Remote slot sync with `HashedStack` (`ServerboundContainerClickPacket` changed slots)
- `Fireworks` stream encoding of `flight_duration` above 255
- `AnvilMenu`, `EnchantmentMenu`, `GrindstoneMenu`: outside this slice, read only where they share code with the menus above
