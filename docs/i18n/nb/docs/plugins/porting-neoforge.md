---
title: Portere en NeoForge- eller Forge-mod
description: Hva hendelser, registre og capabilities i NeoForge og Forge tilsvarer i Calcites plugin-API, og hvordan du regner om enheter for væske og energi.
---

# Portere en NeoForge- eller Forge-mod

Les [Portere en Fabric-mod](porting-fabric.md) først. Valg av plugintype, nettverk, mixins og det som ikke har noe motstykke, er likt her. Denne siden har navnene som er annerledes, og [lagring](#items-fluids-and-energy) for alle tre lasterne. Navnene gjelder for Minecraft 26.4.

[Skanneren](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) viser hvilke NeoForge- eller Forge-klasser en mod bruker og hva de tilsvarer i Calcite.

## Hendelser {#events}

En håndterer som avbryter, blir en som kaller `Event.cancel`, når [hendelsen](events.md) kan avbrytes. Navnet i Forge står i parentes der det er et annet.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` eller [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, som ikke kan endre meldingen |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, bare når et klikk begynner, og `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, for spillere |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, som trenger `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` og `xp` i `"block_break"`, for spillere. Tøm dem hvis ingenting skal slippes: Å avbryte gjør om bruddet. Det som alt har dukket opp delvis, som innholdet i en kiste, kan ikke endres. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, før skjold og rustning, så `amount` viser ikke om treffet dreper. Den kommer ikke for treff som målet ignorerer. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` og `drops` i dem. Avbryt `"entity_damage"` for å hindre et dødsfall. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, men ikke for entiteter som lastes sammen med chunken sin |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Innhold og data {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` og `@fluid`](registries.md#example), eller `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` og `@session`](data-and-config.md) |
| Egne capabilities | [Tjenester](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Globale loot-modifikatorer | [`loot_table_add`](registries.md#loot-tables) for å legge til puljer, en [`"loot"`-leverandør](providers.md#loot) for tabellene den dekker, eller `drops` ovenfor |
| Biom-modifikatorer | [`spawns`](entities.md#spawning-by-itself) for en egen mob. Legg ved hele biomfilen i `data/` for alt annet. |
| Data maps | Ingen, unntatt for `Flammable`: nøklene `ignite` og `burn` for en egen blokk |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Gjenstander, væsker og energi {#items-fluids-and-energy}

I en [live-instans](live-instance.md#containers-and-stacks) når `calcite.transfer` lagringen til andre plugins:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` fra Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities på en stabel | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities på en entitet | Ingen |

- Ingenting rulles tilbake. `move_to` prøver begge endene først og legger tilbake det som blir til overs. Ikke flytt det som står i `unconfirmed` på nytt, for det kan ha kommet fram.
- Hvert kall returnerer det som ble flyttet. `insertItem` i Forge returnerer det som ikke fikk plass.
- `HeldItems`, `HeldFluids` og `HeldEnergy` endrer bare sin egen `stack`. Legg den tilbake i plassen sin rett etterpå, ellers går det som ble flyttet tapt eller finnes dobbelt.
- `ItemStorage` gir `not_found` for kister, ovner og andre beholdere fra vanilla. Bruk `live_container`, `live_container_read` og `live_container_set` for dem.
- For å tilby ditt eget lager setter du [`storage: 1b`](live-instance.md#containers-and-stacks) i definisjonen. Svar på `storage_read` og `storage_move` for en blokk, eller `item_storage_read` og `item_storage_move` for en gjenstand.

### Enheter {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Bøtte | 81000 droplets | 1000 mB | 81000 droplets |
| Energi | 1 E | 1 FE | 1 |
| Mengder | `long` | `int` for å flytte, `long` for å lese i NeoForge | `i64` |

1 mB er 81 droplets. Mengder fra Fabric blir som de er. Gang kapasiteter, oppskriftsmengder og hastigheter i mB med 81, behold droplets, og del bare for å vise mB eller sende dem til klientmoden. En tank som teller i mB, mister væske i avrundingen: Flasken i vanilla er 27000 droplets, og det er ikke et helt antall mB.
