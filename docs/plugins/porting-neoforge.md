---
title: Porting a NeoForge or Forge mod
description: Where NeoForge's and Forge's events, registries and capabilities have a counterpart in Calcite's plugin API, and how to convert fluid and energy units.
---

# Porting a NeoForge or Forge mod

Read [Porting a Fabric mod](porting-fabric.md) first. How to pick a kind of plugin, networking, mixins and what has no counterpart are the same here. This page has the names that differ, and [storage](#items-fluids-and-energy) for all three loaders. The names are those for Minecraft 26.4.

The [scanner](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) lists the NeoForge or Forge classes a mod uses and their Calcite counterparts.

## Events

A handler that cancels becomes one that calls `Event.cancel`, where the [event](events.md) can be cancelled. Forge's name is in brackets where it differs.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"`, or [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, which can't change the message |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, only for the start of a click, and `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, for players |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, which needs `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` and `xp` in `"block_break"`, for players. To drop nothing, empty them: cancelling undoes the break. What has partly spawned already, such as a chest's contents, can't be changed. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, before shields and armor, so `amount` doesn't tell whether the hit kills. It doesn't come for hits the target ignores. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` and their `drops`. To prevent a death, cancel `"entity_damage"`. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, but not for entities that load with their chunk |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Content and data

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` and `@fluid`](registries.md#example), or `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` and `@session`](data-and-config.md) |
| Capabilities of your own | [Services](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Global loot modifiers | [`loot_table_add`](registries.md#loot-tables) to add pools, a [`"loot"` provider](providers.md#loot) for the tables it covers, or the `drops` above |
| Biome modifiers | [`spawns`](entities.md#spawning-by-itself) for a mob of your own. For anything else, ship the whole biome file in `data/`. |
| Data maps | None, except `Flammable`: the `ignite` and `burn` keys of a block of your own |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Items, fluids and energy

In a [live instance](live-instance.md#containers-and-stacks), `calcite.transfer` reaches the storage of other plugins:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| Team Reborn's `EnergyStorage` | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities of a stack | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities of an entity | None |

- Nothing is rolled back. `move_to` tries both ends first and puts back what's left over. Don't move what's in `unconfirmed` again, as it may have arrived.
- Every call returns what moved. Forge's `insertItem` returns what didn't fit.
- `HeldItems`, `HeldFluids` and `HeldEnergy` only change their `stack`. Put it back in its slot right after, or what moved is lost or there twice.
- `ItemStorage` gives `not_found` for vanilla's chests, furnaces and other containers. Use `live_container`, `live_container_read` and `live_container_set` for those.
- To offer storage of your own, set [`storage: 1b`](live-instance.md#containers-and-stacks) in the definition. Answer `storage_read` and `storage_move` for a block, or `item_storage_read` and `item_storage_move` for an item.

### Units

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Bucket | 81000 droplets | 1000 mB | 81000 droplets |
| Energy | 1 E | 1 FE | 1 |
| Amounts | `long` | `int` to move, `long` to read in NeoForge | `i64` |

1 mB is 81 droplets. Fabric's amounts stay as they are. Multiply capacities, recipe amounts and rates in mB by 81, keep droplets, and divide only to show mB or to send them to the client mod. A tank that counts in mB loses fluid to rounding: vanilla's bottle is 27000 droplets, which isn't a whole number of mB.
