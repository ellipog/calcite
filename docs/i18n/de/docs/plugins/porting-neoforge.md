---
title: Eine NeoForge- oder Forge-Mod portieren
description: Welche Entsprechungen es in der Plugin-API von Calcite für Ereignisse, Registries und Capabilities von NeoForge und Forge gibt und wie du Einheiten für Flüssigkeiten und Energie umrechnest.
---

# Eine NeoForge- oder Forge-Mod portieren

Lies zuerst [Eine Fabric-Mod portieren](porting-fabric.md). Die Wahl des Plugin-Typs, das Netzwerk, Mixins und alles ohne Entsprechung sind hier gleich. Auf dieser Seite stehen die Namen, die abweichen, und der [Speicher](#items-fluids-and-energy) für alle drei Loader. Die Namen gelten für Minecraft 26.4.

Der [Scanner](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) zeigt die Klassen von NeoForge oder Forge, die eine Mod verwendet, und ihre Entsprechungen in Calcite.

## Ereignisse {#events}

Aus einem Handler, der abbricht, wird einer, der `Event.cancel` aufruft, sofern sich das [Ereignis](events.md) abbrechen lässt. Weicht der Name in Forge ab, steht er in Klammern.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` oder [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, das die Nachricht nicht ändern kann |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, nur für den Beginn eines Klicks, und `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, für Spieler |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, das `protect_mining` braucht |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` und `xp` in `"block_break"`, für Spieler. Soll nichts herauskommen, leere sie: Abbrechen macht den Abbau rückgängig. Wovon ein Teil schon erschienen ist, etwa vom Inhalt einer Truhe, lässt sich nicht mehr ändern. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, vor Schilden und Rüstung, daher zeigt `amount` nicht, ob der Treffer tötet. Bei Treffern, die das Ziel ignoriert, kommt es nicht. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` und deren `drops`. Um einen Tod zu verhindern, brich `"entity_damage"` ab. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, aber nicht für Entitäten, die mit ihrem Chunk geladen werden |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Inhalte und Daten {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` und `@fluid`](registries.md#example) oder `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` und `@session`](data-and-config.md) |
| Eigene Capabilities | [Dienste](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Globale Loot-Modifier | [`loot_table_add`](registries.md#loot-tables), um Pools hinzuzufügen, ein [`"loot"`-Provider](providers.md#loot) für die Tabellen, die er abdeckt, oder die `drops` oben |
| Biom-Modifier | [`spawns`](entities.md#spawning-by-itself) für einen eigenen Mob. Liefere für alles andere die ganze Biomdatei in `data/` mit. |
| Data Maps | Keine, außer für `Flammable`: die Schlüssel `ignite` und `burn` eines eigenen Blocks |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Gegenstände, Flüssigkeiten und Energie {#items-fluids-and-energy}

In einer [Live-Instanz](live-instance.md#containers-and-stacks) erreichst du mit `calcite.transfer` den Speicher anderer Plugins:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` von Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities eines Stapels | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities einer Entität | Keine |

- Nichts wird rückgängig gemacht. `move_to` probiert erst beide Enden aus und legt zurück, was übrig bleibt. Bewege nicht noch einmal, was in `unconfirmed` steht, denn es kann angekommen sein.
- Jeder Aufruf gibt zurück, was bewegt wurde. `insertItem` in Forge gibt zurück, was nicht hineinpasste.
- `HeldItems`, `HeldFluids` und `HeldEnergy` ändern nur ihren `stack`. Lege ihn gleich danach zurück in seinen Slot, sonst ist das Bewegte verloren oder doppelt da.
- `ItemStorage` ergibt `not_found` bei Truhen, Öfen und anderen Behältern von Vanilla. Verwende für sie `live_container`, `live_container_read` und `live_container_set`.
- Um eigenen Speicher anzubieten, setze [`storage: 1b`](live-instance.md#containers-and-stacks) in der Definition. Beantworte `storage_read` und `storage_move` für einen Block oder `item_storage_read` und `item_storage_move` für einen Gegenstand.

### Einheiten {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Eimer | 81000 Droplets | 1000 mB | 81000 Droplets |
| Energie | 1 E | 1 FE | 1 |
| Mengen | `long` | `int` zum Bewegen, in NeoForge `long` zum Lesen | `i64` |

1 mB sind 81 Droplets. Mengen aus Fabric bleiben, wie sie sind. Multipliziere Kapazitäten, Rezeptmengen und Raten in mB mit 81, bleib bei Droplets und teile nur, um mB anzuzeigen oder an die Client-Mod zu senden. Ein Tank, der in mB zählt, verliert durch Runden Flüssigkeit: Die Flasche in Vanilla hat 27000 Droplets, und das ist keine ganze Zahl von mB.
