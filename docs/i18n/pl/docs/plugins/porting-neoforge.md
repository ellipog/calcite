---
title: Przenoszenie moda z platformy NeoForge lub Forge
description: Odpowiedniki zdarzeń, rejestrów i capabilities z NeoForge i Forge w API wtyczek Calcite oraz przeliczanie jednostek płynów i energii.
---

# Przenoszenie moda z platformy NeoForge lub Forge

Najpierw przeczytaj [Przenoszenie moda z platformy Fabric](porting-fabric.md). Wybór rodzaju wtyczki, sieć, mixiny i to, co nie ma odpowiednika, wyglądają tu tak samo. Ta strona zawiera nazwy, które się różnią, oraz [magazyny zasobów](#items-fluids-and-energy) dla wszystkich trzech platform. Nazwy dotyczą wersji Minecraft 26.4.

[Skaner](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) wyświetla klasy NeoForge lub Forge używane przez mod i ich odpowiedniki w Calcite.

## Zdarzenia {#events}

Funkcję obsługi, która anuluje zdarzenie, zastąp funkcją wywołującą `Event.cancel`, o ile dane [zdarzenie](events.md) można anulować. Nazwa z Forge jest w nawiasie, jeśli się różni.

| NeoForge (Forge) | Calcite |
| --- | --- |
| `ServerStartedEvent`, `ServerStoppingEvent` | `"server_started"`, `"server_stopping"` |
| `ServerTickEvent` (`TickEvent.ServerTickEvent`) | `"tick_start"`, `"tick_end"` lub [`@every`](tasks-and-messages.md#tasks) |
| `PlayerLoggedInEvent`, `PlayerLoggedOutEvent` | `"player_join"`, `"player_quit"` |
| `PlayerRespawnEvent`, `PlayerChangedDimensionEvent` | `"player_respawn"`, `"player_change_world"` |
| `ServerChatEvent` | `"player_chat"`, bez możliwości zmiany wiadomości |
| `RightClickBlock`, `RightClickItem`, `EntityInteract` (`EntityInteractSpecific`) | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `LeftClickBlock`, `AttackEntityEvent` | `"player_attack_block"`, tylko na początku kliknięcia, oraz `"player_attack_entity"` |
| `EntityPlaceEvent` | `"block_place"`, dla graczy |
| `BreakBlockEvent` (`BlockEvent.BreakEvent`) | `"player_break_check"`, wymaga `protect_mining` |
| `BlockDropsEvent` (`setExpToDrop`) | `drops` i `xp` w `"block_break"`, dla graczy. Aby nic nie wypadło, opróżnij je: anulowanie cofa zniszczenie bloku. Tego, co już częściowo się pojawiło, np. zawartości skrzyni, nie można zmienić. |
| `LivingIncomingDamageEvent` (`LivingAttackEvent`, `LivingHurtEvent`) | `"entity_damage"`, przed tarczą i zbroją, więc `amount` nie mówi, czy trafienie zabije. Nie pojawia się przy trafieniach, które cel ignoruje. |
| `LivingDeathEvent`, `LivingDropsEvent` | `"entity_death"`, `"player_death"` i ich `drops`. Aby zapobiec śmierci, anuluj `"entity_damage"`. |
| `EntityJoinLevelEvent` | `"entity_spawn"`, ale nie dla bytów wczytywanych razem z chunkiem |
| `RegisterCommandsEvent` | [`@command`](commands-and-permissions.md) |

## Zawartość i dane {#content-and-data}

| NeoForge (Forge) | Calcite |
| --- | --- |
| `DeferredRegister` | [`@block`, `@item`, `@entity` i `@fluid`](registries.md#example) lub `registry_register` |
| `AttachmentType` (`AttachCapabilitiesEvent`) | [`@save` i `@session`](data-and-config.md) |
| Własne capabilities | [Usługi](services.md) |
| `ModConfigSpec` (`ForgeConfigSpec`) | [`@config`](data-and-config.md#config) |
| Globalne modyfikatory łupów | [`loot_table_add`](registries.md#loot-tables), aby dodać pule, [dostawca `"loot"`](providers.md#loot) dla tabel, które obsługuje, albo `drops` powyżej |
| Modyfikatory biomów | [`spawns`](entities.md#spawning-by-itself) dla własnego moba. W pozostałych przypadkach dołącz cały plik biomu w `data/`. |
| Data maps | Brak, z wyjątkiem `Flammable`: klucze `ignite` i `burn` własnego bloku |
| `RegisterPayloadHandlersEvent` (`SimpleChannel`) | [`channel_register`](raw-packets.md#custom-payload-channels) |

## Przedmioty, płyny i energia {#items-fluids-and-energy}

W [instancji live](live-instance.md#containers-and-stacks) `calcite.transfer` daje dostęp do magazynów innych wtyczek:

| Fabric | NeoForge | Forge | Calcite |
| --- | --- | --- | --- |
| `Storage<ItemVariant>` | `ResourceHandler<ItemResource>` | `IItemHandler` | `ItemStorage` |
| `Storage<FluidVariant>` | `ResourceHandler<FluidResource>` | `IFluidHandler` | `FluidStorage` |
| `EnergyStorage` z Team Reborn | `EnergyHandler` | `IEnergyStorage` | `EnergyStorage` |
| `SlottedStorage` | `index` | `slot` | `slot(n)` |
| `ContainerItemContext` | `ItemAccess` | Capabilities stosu | `HeldItems`, `HeldFluids`, `HeldEnergy` |
| `Transaction` | `Transaction` | `simulate` | `simulate`, `move_to` |
| `EntityApiLookup` | `EntityCapability` | Capabilities bytu | Brak |

- Nic nie jest wycofywane. `move_to` najpierw sprawdza oba końce i odkłada to, co zostało. Nie przenoś ponownie tego, co jest w `unconfirmed`, bo mogło już dotrzeć.
- Każde wywołanie zwraca to, co przeniesiono. `insertItem` z Forge zwraca to, co się nie zmieściło.
- `HeldItems`, `HeldFluids` i `HeldEnergy` zmieniają tylko swój `stack`. Zaraz potem odłóż go do jego slotu, inaczej to, co przeniesiono, przepadnie lub się podwoi.
- `ItemStorage` zwraca `not_found` dla skrzyń, pieców i innych pojemników z vanilli. Używaj dla nich `live_container`, `live_container_read` i `live_container_set`.
- Aby udostępnić własny magazyn, ustaw [`storage: 1b`](live-instance.md#containers-and-stacks) w definicji. Dla bloku odpowiadaj na `storage_read` i `storage_move`, a dla przedmiotu na `item_storage_read` i `item_storage_move`.

### Jednostki {#units}

| | Fabric | NeoForge, Forge | Calcite |
| --- | --- | --- | --- |
| Wiadro | 81000 droplet | 1000 mB | 81000 droplet |
| Energia | 1 E | 1 FE | 1 |
| Ilości | `long` | `int` przy przenoszeniu, `long` przy odczycie w NeoForge | `i64` |

1 mB to 81 jednostek droplet. Ilości z Fabric pozostają bez zmian. Pomnóż przez 81 pojemności, ilości w przepisach i szybkości podane w mB, przechowuj jednostki droplet i dziel tylko po to, by pokazać mB lub wysłać je do moda na kliencie. Zbiornik liczący w mB traci płyn przy zaokrąglaniu: butelka w vanilla to 27000 jednostek droplet, co nie daje całkowitej liczby mB.
