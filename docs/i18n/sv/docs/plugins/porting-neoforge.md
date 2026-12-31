---
title: Porta en NeoForge- eller Forge-modd
description: Vad händelser, register och capabilities i NeoForge och Forge motsvaras av i Calcites plugin-API, och hur du räknar om enheter för vätska och energi.
---

# Porta en NeoForge- eller Forge-modd

Läs [Porta en Fabric-modd](porting-fabric.md) först. Valet av plugintyp, nätverk, mixins och det som saknar motsvarighet är likadant här. Den här sidan har namnen som skiljer sig och [lagring](#items-fluids-and-energy) för alla tre laddarna. Namnen gäller Minecraft 26.4.

[Skannern](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) visar vilka NeoForge- eller Forge-klasser en modd använder och vad de motsvarar i Calcite.

## Händelser {#events}

En hanterare som avbryter blir en som anropar `Event.cancel`, när [händelsen](events.md) går att avbryta. Namnet i Forge står inom parentes där det är ett annat.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` eller [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, som inte kan ändra meddelandet |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, bara när ett klick börjar, och `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, för spelare |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, som behöver `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` och `xp` i `"block_break"`, för spelare. Töm dem om inget ska släppas: att avbryta gör brytningen ogjord. Det som redan har dykt upp delvis, som innehållet i en kista, kan inte ändras. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, före sköldar och rustning, så `amount` visar inte om träffen dödar. Den kommer inte för träffar som målet ignorerar. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` och deras `drops`. Avbryt `"entity_damage"` för att förhindra en död. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, men inte för entiteter som läses in med sin chunk |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Innehåll och data {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` och `@fluid`](registries.md#example), eller `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` och `@session`](data-and-config.md) |
| Egna capabilities | [Tjänster](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Globala loot-modifierare | [`loot_table_add`](registries.md#loot-tables) för att lägga till pooler, en [`"loot"`-leverantör](providers.md#loot) för de tabeller den täcker, eller `drops` ovan |
| Biommodifierare | [`spawns`](entities.md#spawning-by-itself) för en egen mobb. Skicka med hela biomfilen i `data/` för allt annat. |
| Data maps | Ingen, utom för `Flammable`: nycklarna `ignite` och `burn` för ett eget block |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Föremål, vätskor och energi {#items-fluids-and-energy}

I en [live-instans](live-instance.md#containers-and-stacks) når `calcite.transfer` andra plugins lagring:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` från Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities på en stapel | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities på en entitet | Ingen |

- Inget rullas tillbaka. `move_to` provar båda ändarna först och lägger tillbaka det som blir över. Flytta inte det som står i `unconfirmed` igen, för det kan ha kommit fram.
- Varje anrop returnerar det som flyttades. `insertItem` i Forge returnerar det som inte fick plats.
- `HeldItems`, `HeldFluids` och `HeldEnergy` ändrar bara sin egen `stack`. Lägg tillbaka den på sin plats direkt efteråt, annars går det som flyttades förlorat eller finns dubbelt.
- `ItemStorage` ger `not_found` för kistor, ugnar och andra behållare från vanilla. Använd `live_container`, `live_container_read` och `live_container_set` för dem.
- För att erbjuda ditt eget lager sätter du [`storage: 1b`](live-instance.md#containers-and-stacks) i definitionen. Svara på `storage_read` och `storage_move` för ett block, eller `item_storage_read` och `item_storage_move` för ett föremål.

### Enheter {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Hink | 81000 droplets | 1000 mB | 81000 droplets |
| Energi | 1 E | 1 FE | 1 |
| Mängder | `long` | `int` för att flytta, `long` för att läsa i NeoForge | `i64` |

1 mB är 81 droplets. Mängder från Fabric förblir som de är. Multiplicera kapaciteter, receptmängder och hastigheter i mB med 81, behåll droplets och dividera bara för att visa mB eller skicka dem till klientmodden. En tank som räknar i mB förlorar vätska vid avrundning: flaskan i vanilla är 27000 droplets, vilket inte är ett helt antal mB.
