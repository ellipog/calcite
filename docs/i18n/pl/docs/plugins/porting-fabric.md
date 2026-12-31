---
title: Przenoszenie moda z platformy Fabric
description: Które zdarzenia, rejestry i mechanizmy komunikacji sieciowej oraz przechowywania danych z Fabric API mają odpowiedniki w API wtyczek Calcite, a które ich nie mają.
---

# Przenoszenie moda z platformy Fabric

Calcite nie ładuje modów z platformy Fabric. Ponieważ Calcite nie powstał w Javie, nie ma w nim klas, które mod mógłby wywołać, a mixin zmienić. Aby przenieść moda, napisz od nowa jego część serwerową jako wtyczkę w języku Calx. Większość plików z paczki danych możesz wykorzystać bez zmian. Jeśli wtyczka obsługuje protokół moda, gracze mogą nadal używać go na kliencie z platformą Fabric.

Jeśli znasz Fabric API, na tej stronie znajdziesz odpowiedniki jego funkcji w Calcite. Nazwy po stronie Fabric pochodzą z Fabric API dla Minecrafta 26.4.1. Zanim zaczniesz, zbuduj [swoją pierwszą wtyczkę](first-plugin.md). Sprawdź też licencję moda, bo przy przenoszeniu korzystasz z jego kodu.

[Skaner Fabric](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) wyświetla wywołania Fabric API używane przez mod i ich odpowiedniki w Calcite.

## Wybór rodzaju wtyczki {#pick-the-kind-of-plugin}

| Co robi mod | Jaką wtyczkę wybrać |
| --- | --- |
| Reaguje na zdarzenia, dodaje polecenia lub wprowadza przedmioty i proste bloki | Zwykłą wtyczkę. Do serwera mogą dołączać gracze z klientami bez modyfikacji. Wtyczkę możesz też skompilować do formatu [WebAssembly](wasm.md). |
| Ma własne maszyny, sieci, pojazdy lub menu z własnymi slotami | Wtyczkę z [instancją live](live-instance.md), która zachowuje stan w pamięci i od razu wprowadza zmiany w świecie. Wymaga to wtyczki natywnej z uprawnieniem `live`. |
| Wymaga moda po stronie klienta | Wtyczkę dowolnego rodzaju z uprawnieniem `modded_clients`. Zobacz [Komunikacja sieciowa](#networking). |

Zwykła wtyczka nie zachowuje niczego w pamięci między wywołaniami. Dlatego pole statyczne lub mapę z kodu w Javie zastąp [rekordem trwałym lub sesyjnym](data-and-config.md). Zmiany wchodzą w życie po zakończeniu funkcji obsługi. Jeśli funkcja zakończy się błędem, nic się nie zmieni.

## Przykład przeniesienia prostego moda {#a-small-port}

Ten kod dla platformy Fabric zlicza bloki zniszczone przez każdego gracza:

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

W Calcite dane dołączone do gracza przechowujesz w rekordzie `@save`, a funkcję zwrotną zastępujesz funkcją obsługi z atrybutem `@on`:

```calx
import calcite.{AbiError, EVENT_FLAG_CANCELLED, RegionCtx}
import calcite.attrs.{Owner, Priority, on, plugin, save}
import calcite.kit.{Event}

@plugin(id: "miner", name: "Miner", version: "0.1.0")
pub struct Miner {
    mined: Mined
    count: Count
}

@save(per: Owner.Player)
pub struct Mined {
    pub blocks: i32 = 0
}

@on("block_break", priority: Priority.Observe)
pub fn count(ctx: RegionCtx, e: Event) ! AbiError {
    if (try ctx.event_flags()) & EVENT_FLAG_CANCELLED != 0 { return }
    let player = e.player("player") else return
    var mined = try Mined.of(ctx, player)
    mined.blocks += 1
    try mined.put(ctx, player)
}
```

W pliku `plugin.toml` wtyczka prosi o uprawnienia `events` i `persistence`. Funkcja obsługi z priorytetem `Observe` uruchamia się po wszystkich pozostałych, więc może sprawdzić, czy któraś z nich anulowała zniszczenie bloku. W tym momencie blok zwykle nadal jest na swoim miejscu.

Zapisany rekord pozostaje po śmierci gracza. Fabric resetuje wtedy dołączone dane, chyba że przy ich definiowaniu użyjesz `copyOnDeath()`.

## Zdarzenia {#events}

Funkcję zwrotną Fabric, która zwraca `false` lub `InteractionResult.FAIL`, zastąp funkcją obsługi wywołującą `Event.cancel`. W odróżnieniu od Fabric w Calcite anulowane [zdarzenie](events.md) nadal trafia do kolejnych funkcji obsługi.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, tylko po udanym przeładowaniu |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Do zadań wykonywanych co kilka ticków użyj [`@every`](tasks-and-messages.md#tasks). |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`, tuż przed powiadomieniem klienta. Możesz jeszcze zmienić miejsce odrodzenia gracza. |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Aby zapobiec zniszczeniu bloku, anuluj `"player_break_check"`. Wymaga to `protect_mining`. Za pomocą `"block_break"` zmienisz upuszczane przedmioty i doświadczenie. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"` z funkcją obsługi o priorytecie `Observe` dla `AFTER`. Jeśli blok musi już być usunięty, użyj `"block_break_committed"`. Wymaga to uprawnienia `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, które pozwala też zmienić wielkość obrażeń |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` dla mobów, `"player_death"` dla graczy |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, tylko dla efektów ze spożytych przedmiotów, miotanych mikstur, chmur efektów i strzał z efektem |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"` z polem `generated` odpowiadającym `CHUNK_GENERATE` oraz `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, tylko dla graczy |

`ServerEntityEvents.ENTITY_LOAD` nie ma dokładnego odpowiednika. Zdarzenie `"entity_spawn"` występuje przy pojawieniu się nowych bytów, ale nie przy wczytywaniu bytów razem z chunkiem.

## Zawartość gry i dane {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` dla bloków, przedmiotów, typów bytów i płynów | [`@block`, `@item`, `@entity` i `@fluid`](registries.md#example) lub `registry_register` dla pozostałych kluczy i rejestrów |
| Nadpisywanie metod klas `Block`, `Item` lub `Entity` | `template` lub `base` dla standardowego zachowania i [funkcje zwrotne](registries.md#callbacks) dla własnego |
| `FlammableBlockRegistry` | Klucze `ignite` i `burn` bloku (Tylko dla własnych bloków) |
| Receptury, tagi, postępy i tabele łupów w `data/` | Te same pliki w [katalogu `data/` wtyczki](registries.md#in-a-data-pack) |
| Receptury dodawane w kodzie | [`recipe_register`](registries.md#recipes) |
| Zmienianie receptur z podstawowej gry | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Dodaj pule podczas wczytywania tabel za pomocą [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` w zdarzeniach `"block_break"` i `"entity_death"` lub [dostawca `"loot"`](providers.md#loot) dla obsługiwanych przez niego tabel |
| `BiomeModifications.addSpawn` dla własnego moba | [`spawns`](entities.md#spawning-by-itself) w definicji moba |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` i `@session`](data-and-config.md) dla gracza, bytu, chunka, świata lub wtyczki |
| Dane własnej encji bloku | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity) lub `live_block_entity_write` w instancji live |
| Plik konfiguracji lub biblioteka do jej obsługi | [`@config`](data-and-config.md#config) z ustawieniami w pliku `plugins/<id>/config.toml` |
| `Storage<T>` z Transfer API | W instancji live użyj [`calcite.transfer`](live-instance.md#containers-and-stacks), aby uzyskać dostęp do magazynu zasobów innej wtyczki. Aby udostępnić własny, odpowiadaj na wywołania `storage_read` i `storage_move`. [Jednostki i nazwy z innych platform](porting-neoforge.md#items-fluids-and-energy) |
| API dla innych modów | [Usługi](services.md) |

Domyślnie Calcite ładuje katalog `data/` wtyczki po paczkach danych świata, więc pliki wtyczki mają pierwszeństwo. Na platformie Fabric pliki moda mają niższy priorytet niż paczki świata. Aby zachować tę kolejność, ustaw [`below_world`](registries.md#in-a-data-pack) w pliku `pack.mcmeta` wtyczki.

Klient bez modyfikacji wyświetla własny blok wtyczki zgodnie ze stanem `shown` lub wzorcem bloku, a własny przedmiot jako przedmiot wskazany przez `base`. Przedmiot bez `base` wymaga klienta z modem. Zobacz [Klienci](registries.md#clients).

## Komunikacja sieciowa {#networking}

Mod po stronie klienta nadal działa, jeśli wtyczka używa tych samych kanałów i zapisuje te same bajty. Calcite nie zna implementacji `StreamCodec` używanych przez mod, więc wtyczka sama odczytuje i zapisuje dane każdej wiadomości.

| Fabric API | Calcite |
| --- | --- |
| Odczyt i zapis pól (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels), a następnie osobne wywołanie obsługi wiadomości dla każdej porcji danych |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Synchronizacja rejestrów | Calcite nie wysyła mapowania automatycznie. Podaj numery klienta w wywołaniu [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

Dane trafiają do wątku sieciowego, w którym wtyczka nie ma dostępu do świata. Przekaż je do regionu gracza za pomocą [`message_send`](tasks-and-messages.md#messages). Gdy trwa zadanie konfiguracyjne wtyczki, jej dane trafiają do tego zadania. Podczas gry [instancja live](live-instance.md#clients-with-the-mod) otrzymuje bezpośrednio dane ze swojej przestrzeni nazw.

## Mixiny {#mixins}

Calcite nie obsługuje mixinów. Ustal, do czego służy dany mixin, i wypróbuj kolejno te rozwiązania:

1. [Zdarzenie](events.md), które pozwala anulować lub zmienić akcję.
2. [Dostawca](providers.md), który uzupełnia o własną logikę lub zastępuje cały system gry, np. walkę, sztuczną inteligencję mobów, reguły bloków, obsługę płynów, pojawianie się mobów, handel lub generowanie świata.
3. [Instancja live](live-instance.md), którą serwer pyta o kliknięcia, zanim na nie zareaguje.

Jeśli żadne z tych rozwiązań nie pozwala zareagować w odpowiednim momencie, [utwórz zgłoszenie](https://github.com/ellipog/calcite/issues) i opisz, co i kiedy zmienia mod. Nowe zdarzenia i funkcje można dodawać bez zakłócania działania innych wtyczek.

## Co nie ma odpowiednika {#without-a-counterpart}

- W Calcite nie możesz z poziomu kodu dodawać elementów terenu do istniejących biomów tak jak za pomocą `BiomeModifications.addFeature`. Dołącz cały plik biomu w katalogu `data/`.
- Wtyczka nie może korzystać z bibliotek Javy, a inne mody na platformie Fabric nie mogą jej wywoływać.
