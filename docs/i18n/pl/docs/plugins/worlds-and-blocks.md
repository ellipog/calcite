---
title: Światy i bloki
description: Jak wyszukiwać i tworzyć światy, zmieniać ich granice i reguły, odczytywać i ustawiać bloki oraz całe sekcje chunków, odtwarzać dźwięki i wyświetlać cząsteczki.
---

# Światy i bloki

Wtyczka odwołuje się do świata za pomocą uchwytu `World`. Każdy wczytany wymiar ma własny uchwyt. Funkcjom operującym na blokach przekazujesz świat i pozycję `BlockPos` w regionie, z którego je wywołujesz. Bloki są reprezentowane przez identyfikatory stanów bloków nadawane w czasie działania serwera, tak jak przy [generowaniu świata](worldgen.md). Jeśli zmiany wprowadzane przez kilka maszyn w obrębie jednego ticka zależą od siebie, natywna wtyczka może korzystać z [instancji live](live-instance.md), która natychmiast zmienia bloki w dowolnym świecie.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

W wywołaniach regionalnych możesz wyszukiwać światy oraz odczytywać bloki i mapy wysokości. Możesz też ustawiać bloki, z wyjątkiem wywołań dostawców [SI mobów](providers.md#mob-ai), [walki](providers.md#combat) i [reguł bloków](providers.md#block-rules). Podczas [sprawdzania uprawnień](providers.md#permission-checks) żadna z tych operacji nie jest dostępna. Wszystkie zwracają wtedy `wrong_phase`.

## Światy {#worlds}

| Wywołanie | Wynik | Błędy |
| --- | --- | --- |
| `world_by_name(name)` | Wczytany świat o podanym identyfikatorze wymiaru, np. `minecraft:the_nether`. | `not_found`. `wrong_phase`, jeśli host nie ma dostępu do listy światów. |
| `world_name(world)` | Identyfikator wymiaru świata. Funkcja działa też podczas generowania świata. | `stale_handle`, jeśli świat nie jest wczytany. |
| `world_top_y(world, x, z, heightmap)` | Współrzędna Y tuż nad najwyższym blokiem w kolumnie według jednej z map wysokości gry, np. `HEIGHTMAP_WORLD_SURFACE`. Funkcja uwzględnia te same bloki, które odczytuje `block_get`. | `bad_argument` dla `HEIGHTMAP_WORLD_SURFACE_WG` i `HEIGHTMAP_OCEAN_FLOOR_WG`, dostępnych tylko w trakcie generowania chunka. `out_of_region` dla innego świata lub kolumny poza regionem wywołania. `not_found`, jeśli chunk z daną kolumną nie jest w pełni wczytany. `stale_handle`, jeśli świat nie jest wczytany. `wrong_phase` w wywołaniu dostawcy uprawnień. |

## Tworzenie światów {#creating-worlds}

W trakcie pracy serwera wtyczka może tworzyć światy, klonować je z szablonu, zapisywać, przywracać do wcześniejszego stanu i usuwać. Funkcje te działają w instancji globalnej i wymagają uprawnienia `dynamic_worlds`. Jeśli wtyczka prosi o nie w manifeście, otrzymuje je, chyba że operator odmówi. Przy ustawieniu `require-trusted-plugins=true` operator musi przyznać uprawnienie przez `grant` lub dodać wtyczkę do `trusted-plugins` (zob. [uprawnienia](capabilities-and-budgets.md#capabilities)).

Każde wywołanie tylko dodaje zadanie do kolejki. Serwer wykonuje je poza tickiem. Zachowaj uchwyt `World` i sprawdź stan w jednym z kolejnych ticków.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `world_create(name, settings)` | Tworzy świat w przestrzeni nazw wtyczki lub otwiera świat zapisany wcześniej pod tą nazwą. Zwraca uchwyt, który początkowo ma stan oczekiwania. | `denied` dla przestrzeni nazw innej wtyczki. `bad_argument`, jeśli nazwa ma ponad 255 bajtów lub nie może być nazwą katalogu, ustawienia nie są pojedynczym tagiem złożonym, w ustawieniach brakuje klucza lub jego wartość ma niewłaściwy typ, a także gdy `like` występuje razem z `dimension_type`, `generator` lub `seed`. `bad_layout`, jeśli ustawienia nie są pojedynczym tagiem NBT. `not_found`, jeśli `like` nie wskazuje żadnego wczytanego świata. `conflict`, jeśli świat jest już wczytany lub trwa jego wczytywanie. `unsupported`, jeśli wraz z `source` wybrano w `storage` format inny niż Anvil. `wrong_phase` podczas wczytywania wtyczki, w wywołaniu usługi lub w obsłudze zdarzenia podczas [wywołania live](live-instance.md). |
| `world_open_state(world)` | Zwraca stan `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` lub `WORLD_OPEN_STATE_FAILED` z ostatniej bariery synchronizacji ticka. W razie niepowodzenia przyczynę znajdziesz w dzienniku serwera. Dopóki świat nie jest gotowy, nie można go znaleźć po nazwie. | `stale_handle`, jeśli uchwyt nie pochodzi z operacji otwarcia świata lub świat już nie istnieje. |
| `world_unload(world, save)` | Zapisuje i wyładowuje świat utworzony przez wtyczkę. Parametr `save` musi mieć wartość „prawda”. Do zakończenia operacji funkcja zwraca `pending`. Ponawiaj wywołanie w kolejnych tickach. | `conflict`, jeśli w świecie są gracze lub nadal trwa wczytywanie albo zapisywanie chunków. Serwer nikogo nie przenosi, więc teleportuj graczy do innego świata i ponów wywołanie. `bad_argument`, gdy `save` ma wartość „fałsz”. `denied` dla świata innej wtyczki. `io_error`, jeśli nie udało się zapisać świata. |
| `world_snapshot(world)` | Zapisuje i wyładowuje świat, po czym tworzy jego migawkę w miejsce poprzedniej. | Jak w `world_unload`. Szczegóły znajdziesz poniżej. |
| `world_regenerate(world)` | Zastępuje migawkę przed ponownym wygenerowaniem pustego świata z tymi samymi ustawieniami. Sprawdzaj jak w `world_snapshot`. | Jak w `world_snapshot`. Dodatkowy dziennik ratunkowy powoduje `conflict`. Jeśli reset się nie powiedzie po zapisaniu nowej migawki, serwer ją zachowa. |
| `world_rollback(world)` | Wyładowuje świat i przywraca go z migawki. | Jak wyżej. |
| `world_delete(world)` | Wyładowuje świat i usuwa go wraz z migawką. Szablon pozostaje bez zmian. | Jak wyżej. |
| `world_open(name, settings)` | Otwiera świat w dowolnej przestrzeni nazw, a wywołanie na to czeka, i tworzy go, jeśli go nie ma. Uchwyt działa od razu. | `conflict` dla świata, który jest otwarty lub właśnie się otwiera. `bad_argument` tak jak w `world_create`. `io_error`, jeśli nie udało się go utworzyć lub odczytać. `wrong_phase` podczas wczytywania, w wywołaniu usługi i w trakcie innej pracy ze światami, np. w zdarzeniu dotyczącym bloku, który zmienia się samoczynnie. `unsupported` we wtyczce natywnej oraz podczas nagrywania lub odtwarzania danych wejściowych. |
| `world_close(world, save)` | Zamyka świat otwarty przez wtyczkę, a wywołanie na to czeka. Bez `save` zmiany od ostatniego zapisu przepadają. Gracze wysłani przez to samo wywołanie do innego świata są już wtedy poza nim. | `conflict`, dopóki w świecie jest gracz. `denied` dla Nadziemia oraz dla Netheru lub Endu serwera, jeśli wtyczka nie ma `whole_world`. `io_error`, jeśli nie udało się go zapisać. Poza tym tak jak `world_open`. |
| `world_remove(name)` | Usuwa folder świata, który nie jest otwarty, a wywołanie na to czeka. | `conflict` dla świata, który jest otwarty lub właśnie się otwiera albo ma w folderze inny świat lub dowiązanie. `denied` dla Nadziemia oraz, jeśli wtyczka nie ma `whole_world`, dla folderu, którego nie utworzył serwer. `not_found`, jeśli go nie ma. `io_error`, jeśli zawodzi dysk. Poza tym tak jak `world_open`. |
| `world_move_out(name, path)` | Przenosi folder świata, który nie jest otwarty, do folderu danych wtyczki, a wywołanie na to czeka. Służy wtyczce, która zachowuje stary świat, gdy tworzy nowy. | `conflict`, jeśli pod tą ścieżką już coś jest. `not_found`, jeśli takiego świata nie ma lub brakuje folderu nad tą ścieżką. Poza tym tak jak `world_remove` i `data_folder_make`. |
| `world_clone(from, to)` | Kopiuje świat pod nową nazwę, a wywołanie na to czeka, wraz z chunkami, mobami, danymi i ustawieniami. Kopię otwiera `world_open`. Otwarty świat jest najpierw zapisywany. | `conflict`, jeśli nowa nazwa jest zajęta. Poza tym tak jak `world_remove`. |

Parametr `settings` to tag złożony NBT o następujących kluczach.

| Klucz | Zawartość |
| --- | --- |
| `dimension_type` | Identyfikator typu wymiaru, np. `minecraft:overworld` lub [własnego typu wtyczki](registries.md#biomes-and-dimension-types). |
| `generator` | Identyfikator ustawień szumu (np. `minecraft:overworld`) lub `minecraft:flat`. |
| `seed` | Ziarno typu Long. |
| `like` | Od wersji 1.11 API możesz zamiast trzech powyższych kluczy podać nazwę wczytanego świata. Serwer wygeneruje nowy świat w taki sam sposób, nie ujawniając wtyczce ziarna. |
| `flat` | Wymagane dla `minecraft:flat`, np. `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Opcjonalny stały biom dla generatora szumu, np. `minecraft:desert`. |
| `structures` | Opcjonalne. `0b` wyłącza generowanie struktur, a `1b` je włącza. |
| `storage` | Opcjonalnie. Domyślnie `anvil`. Możesz też podać nazwę [dostawcy zapisu](../../../../plugins/STORAGE.md) zarejestrowanego przez wtyczkę. |
| `source` | Opcjonalnie, tylko z `anvil`. Nazwa szablonu, który serwer skopiuje, jeśli świat jeszcze nie istnieje. |
| `snapshot` | Wymaga API 1.188. Starsze serwery ignorują to pole. Kopiuje migawkę do nowego świata Anvil w tej samej przestrzeni nazw z tymi samymi ustawieniami i bez przypisanych dostawców. `snapshot:"vault:arena"` |
| `seamless` | Opcjonalnie. Bajt o wartości 1 pozwala graczom wchodzić i wychodzić bez ekranu wczytywania, jeśli oba światy mają ten sam typ wymiaru. Klient nie dowiaduje się, że to inny świat, i dostaje tylko inne chunki i byty. Wartość nie jest zapisywana ze światem, więc podawaj ją za każdym razem. Serwer, który jej jeszcze nie zna, ignoruje ją, a gracze widzą ekran wczytywania. |

Przy `like` pomiń `flat`, `biome` i `structures`. W pozostałych przypadkach podawaj te same wartości przy każdym otwarciu świata.

`world_open` służy kodowi, który potrzebuje świata w tym samym wywołaniu, np. wtyczce przekonwertowanej z Javy, i wstrzymuje w tym czasie tick. Nie przyjmuje `storage` ani `source`, zapisany już świat zachowuje swoje ustawienia niezależnie od podanych, a funkcja zna osiem dodatkowych kluczy. Te ustawienia są w `data/minecraft/world_gen_settings.dat` świata, więc liczy się to, co wtyczka zmieni tam, gdy świat jest zamknięty. Gdy `generator` to `minecraft:flat`, złożony tag `flat` zawiera to, co w `server.properties` zawierałoby `generator_settings`, a `minecraft:debug` tworzy świat z każdym stanem bloku. `biome` to ID jedynego biomu świata z ustawieniami szumu. `stem` to złożony tag z `type` i `generator` świata w postaci, jaką ma wymiar w paczce danych, zamiast `dimension_type`, `generator` i `flat`. `structures` to bajt, 0 dla świata bez struktur. `temporary` to bajt, 1 dla świata usuwanego przy zamknięciu lub, po awarii, przy następnym uruchomieniu, o którym nie informują `world_load` i `world_unload`. `made` i `without` dotyczą świata, którego teren wtyczka [tworzy sama](worldgen.md#in-the-running-plugin). `rules` to złożony tag z bajtem, 1 lub 0, dla `pvp`, `spawn_mobs` lub obu, które nowy świat ma wtedy własne. Świat już istniejący lub skopiowany ze starszego zachowuje swoje. `older` to nazwa świata utworzonego przez wtyczkę na serwerze Bukkit sprzed 26.1, którego folder leży obok świata serwera. Jeśli `name` nie ma jeszcze folderu, serwer najpierw kopiuje tamten i nigdy go nie zmienia. Wymaga to `whole_world`. Nowy świat otrzymuje punkt startowy tam, gdzie umieściłaby go podstawowa wersja gry, chyba że wtyczka tworzy część jego terenu, a `world_look` podaje go jako `spawn`.

Aby otworzyć zapisany świat, podaj te same wartości `dimension_type`, `generator`, `seed` i `storage` co przy jego tworzeniu. Gracze i teren podlegają w nim tym samym zasadom co w innych światach. Po restarcie serwera świat pojawi się na liście dopiero wtedy, gdy wtyczka ponownie go utworzy. Serwer wczyta przy tym również zapisane chunki.

Polecenie `/duel` otwiera kopię szablonu `duel`. Gdy świat jest gotowy, wtyczka ogranicza jego rozmiar, ustawiając granicę blisko środka.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

Wtyczka prosi o uprawnienia `commands`, `dynamic_worlds`, `persistence` i `world_write`.

### Szablony {#templates}

Aby sklonować świat z szablonu, ustaw `world-templates` w pliku `calcite.properties` na ścieżkę do katalogu. Może to być ścieżka bezwzględna lub względna wobec katalogu światów serwera. W osobnym podkatalogu umieść nieużywany przez serwer świat w formacie Anvil. Nazwę podkatalogu przekaż w opcjonalnym polu tekstowym NBT `source` do `world_create`. Nazwa może zawierać małe litery ASCII, cyfry, `_` i `-`. Calcite przygotowuje katalogi `region`, `entities`, `poi` i `data` poza tickiem, po czym udostępnia świat na barierze synchronizacji ticka. Jeśli świat docelowy już istnieje, serwer otwiera go ponownie bez nadpisywania. Plik `level.dat` szablonu i pliki graczy nie są kopiowane. O wymiarze i generatorze nadal decydują ustawienia podane przy tworzeniu świata.

Aby umożliwić przywracanie z kopii zapasowej, właściciel może trzymać tam datowane kopie folderu wymiaru, na przykład `daily-2026-12-30`. Od wersji 1.186 API funkcja `world_template_list` podaje ich nazwy i daty, a `source_area` w ustawieniach kopiuje tylko pliki regionów z potrzebnego obszaru, więc nawet duża kopia otwiera się szybko. Otwórz kopię za pomocą `like` i `source`, odczytaj obszar za pomocą `copy_area`, wklej go do właściwego świata jako edycję, którą można cofnąć, a na koniec usuń kopię za pomocą `world_delete`. Chunk, którego nie ma w kopii zapasowej, zostanie wygenerowany, więc sprawdź, czy obszar był już wtedy odkryty. Skopiuj folder najpierw pod inną nazwą i zmień ją, gdy będzie kompletny, bo folder w trakcie kopiowania też pojawia się na liście. Data mówi, kiedy ostatnio dodano lub usunięto pliki w folderze `region`, więc kopia aktualizowana na miejscu zachowuje starą. Gdy świat już istnieje, `source` i `source_area` są ignorowane, więc najpierw usuń starą kopię albo otwórz nową pod inną nazwą.

### Migawki, przywracanie i usuwanie światów {#snapshots-rollback-and-deletion}

Funkcje `world_snapshot`, `world_rollback` i `world_delete` zwracają `unsupported` dla świata, którego zapisem zarządza wtyczka. Serwer musi sam utworzyć świat od podstaw lub z szablonu. Jeśli katalog istniał już wcześniej, funkcje zwracają `conflict`. Ten sam błąd występuje, jeśli w świecie są gracze, serwer jest zajęty jego obsługą lub w kolejce czeka już jedna z tych operacji albo zamknięcie świata.

Każda z tych funkcji zwraca `pending` do czasu zakończenia operacji. Ponawiaj to samo wywołanie w kolejnych tickach. Po zakończeniu operacji uchwyt traci ważność. Aby uzyskać nowy, otwórz świat ponownie po nazwie za pomocą `world_create`.

Błąd `io_error` nie powoduje utraty danych. Świat, którego nie udało się zapisać, pozostaje otwarty. Jeśli nie udało się zmienić plików świata, świat pozostaje w dotychczasowym stanie, ale jest zamknięty. Aby dalej z niego korzystać, otwórz go po nazwie. Przyczynę błędu znajdziesz w dzienniku. Dopóki serwer nie może ponownie zapisać wcześniej zapisanych danych, np. z powodu braku miejsca na dysku, funkcje te zwracają `io_error`. To samo dzieje się, dopóki [wtyczka obsługująca zapis](../../../../plugins/STORAGE.md) odmawia przyjęcia danych.

Te operacje są bezpieczne przy domyślnym ustawieniu `rescue-journal=true`. Przed usunięciem świata lub przywróceniem go z migawki serwer usuwa jego dane z dziennika ratunkowego. Dzięki temu po późniejszej awarii serwer nie odtworzy usuniętego świata ani nie wczyta do niego nowszych chunków. W razie awarii przed zmianą plików świat pozostaje w takim stanie, w jakim był przy zamknięciu. Jeśli serwer nie mógł usunąć starszego pliku dziennika, `world_delete` i `world_rollback` zwracają `conflict` i pozostawiają świat otwarty. Przy następnym pełnym zapisie serwer ponowi próbę usunięcia pliku.

W tym celu serwer poza tickiem zapisuje dziennik od nowa z pominięciem danego świata. Na komputerze użytym do pomiarów zajęło to do ćwierć sekundy dla dziennika o rozmiarze 32 MiB i około sekundy dla 256 MiB. Po przekroczeniu tego progu serwer domyślnie scala pliki dziennika. Dla 500 MiB, czyli niemal maksymalnego rozmiaru dziennika, zapis trwał od dwóch do trzech sekund. Przy dużym obciążeniu procesora i dysku może potrwać kilka razy dłużej. Jeśli w tym czasie zamkniesz inny świat lub wywołasz dla niego jedną z tych funkcji, tick zaczeka na zakończenie zapisu. Gdy chcesz wyczyścić kilka światów, poczekaj na zakończenie każdej operacji, zanim rozpoczniesz następną.

Migawka przechowuje też informację, które wtyczki wygenerowały świat, i po przywróceniu to one generują go dalej. Jeśli któraś już nie pasuje, na przykład jej brakuje lub jej wersja nie kontynuuje starej, `world_rollback` zwraca `conflict` i pozostawia świat otwarty. Przyczynę znajdziesz w dzienniku. Zobacz [Generowanie świata](worldgen.md#when-it-runs).

Usuwanie i przywracanie świata nie wpływa na [rekordy zapisane przez wtyczkę](data-and-config.md). Rekordy świata i jego chunków są przechowywane pod nazwą świata, więc nowy świat o tej samej nazwie je odziedziczy. Usuń zbędne dane przed usunięciem świata lub po otwarciu nowego.

### Zapis światów {#storage}

Przy ustawieniu `rescue-journal=true` serwer zapisuje zmiany dynamicznych światów w formacie Anvil w dzienniku ratunkowym. Po awarii odtwarza ich pliki, zanim wtyczka będzie mogła ponownie otworzyć te światy. Świat, którego zapisem zarządza wtyczka, wymaga dziennika i bez niego się nie otworzy. Dzienniki danych wejściowych zawierają wyniki każdej operacji otwarcia i zamknięcia świata oraz każdej operacji na plikach. Podczas odtwarzania serwer używa tych wyników bez dostępu do plików.

Wtyczka, która sama zapisuje światy, podczas ładowania wywołuje `storage_claim(target, format)`, podając nazwę i numer wersji formatu większy od 0. Nazwy `anvil` i `memory` są zarezerwowane. Aby funkcja `world_create` użyła tego dostawcy, podaj jego nazwę w polu `storage`. Gdy serwer wywołuje jedną z funkcji wtyczki odpowiedzialnych za zapis, `storage_current_handle` zwraca uchwyt otwartego magazynu, a funkcje `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` i `storage_file_sync` działają wyłącznie na plikach w jego katalogu. Szczegółowe wymagania znajdziesz w rozdziale [Dostawcy zapisu światów](../../../../plugins/STORAGE.md).

## Rzeczywiste granice świata {#real-world-borders}

Poniższe funkcje działają w instancji globalnej i dotyczą tylko wskazanego, wczytanego świata. Wprowadzanie zmian wymaga uprawnienia `world_write`. Serwer od razu sprawdza poprawność zmian. Po pomyślnym zakończeniu wywołania stosuje je na barierze synchronizacji ticka, a w razie niepowodzenia je odrzuca.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `world_border(world)` | Zwraca strukturę `WorldBorderState` zawierającą środek, obecną średnicę, docelową średnicę `target` i liczbę pozostałych ticków `remaining_ticks`. Uwzględnia zmiany dodane wcześniej do kolejki w tym samym wywołaniu. | `stale_handle`, jeśli świat nie jest wczytany. |
| `world_set_border_center(world, x, z)` | Przesuwa środek granicy. | `bad_argument`, jeśli wartość bezwzględna którejkolwiek współrzędnej przekracza 29 999 984. |
| `world_set_border_size(world, diameter, ticks)` | Zmienia średnicę w ciągu `ticks` ticków lub od razu, jeśli podasz 0. Wartości `40.0, 600` zmniejszają średnicę do 40 bloków w ciągu 30 sekund. | `bad_argument`, jeśli średnica wykracza poza zakres od 1 do 59 999 968 lub liczba ticków jest ujemna. |

W odróżnieniu od [granicy wirtualnej](virtual-objects.md#camera-and-border) rzeczywista granica świata zatrzymuje graczy i zadaje im obrażenia.

## Funkcje gry {#game-features}

`world_game_features(world)` (API 1.135)

Wylicza funkcje gry włączone we wczytanym świecie. Użyj `calcite.worlds.game_features(ctx, world)`, aby sprawdzić, czy eksperyment taki jak `minecraft:minecart_improvements` jest włączony. `has_feature` sprawdza możliwości hosta. Zakresy wywołania i błędy są takie same jak w `world_state`.

## Reguły, czas i pogoda {#rules-time-and-weather}

Poniższe funkcje odczytują dane dowolnego wczytanego świata. Możesz je wywołać z regionu lub z instancji globalnej bez dodatkowych uprawnień. Są dostępne od wersji 1.23 API.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `world_state(world)` | Zwraca strukturę `WorldState` zawierającą wskazanie zegara `time`, bieżący dzień `day`, długość dnia `day_length`, fazę Księżyca `moon_phase`, poziom trudności `difficulty` i bity `WORLD_FLAG_` informujące m.in. o deszczu, burzy, PvP i pojawianiu się mobów. | `stale_handle`, jeśli świat nie jest wczytany, `pending`, jeśli trwa jego otwieranie, i `io_error`, jeśli nie udało się go otworzyć. `bad_handle`, jeśli uchwyt nie wskazuje na świat. `wrong_phase` podczas wczytywania wtyczki. |
| `world_game_rule(world, rule)` | Zwraca wartość reguły w postaci wyświetlanej przez `/gamerule`, czyli `true`, `false` lub liczbę. Jeśli `pvp`, `spawn_mobs` i `natural_health_regeneration` ustawiła dla danego świata wtyczka lub, w świecie utworzonym przez wtyczkę, `/gamerule`, funkcja zwraca jego własne wartości. | Jak wyżej, a także `not_found`, jeśli serwer nie zna danej reguły. |

Obie funkcje uwzględniają zmiany wprowadzone w tym samym wywołaniu za pomocą poniższych funkcji. Wyjątkiem jest faza Księżyca, która zmienia się dopiero po zastosowaniu nowego czasu. Flaga `WORLD_FLAG_TIME_RUNNING` pozostaje ustawiona również podczas `/tick freeze`. Moduł `calcite.worlds` ułatwia sprawdzanie typowych warunków na podstawie tych danych.

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

Zdarzenia [`"world_state_change"` i `"game_rule_change"`](events.md#world) powiadamiają wtyczkę o zmianach tych ustawień.

Funkcje zmieniające ustawienia działają w instancji globalnej dla dowolnego wczytanego świata i wymagają uprawnienia `world_write`. Serwer wprowadza zmiany na barierze synchronizacji ticka po pomyślnym zakończeniu wywołania.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Określa, czy gracze mogą w tym świecie zadawać sobie nawzajem obrażenia. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Zmienia naturalną regenerację. Pusta wartość przywraca dziedziczenie. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Ustawia odległość i czas ostrzeżenia, margines oraz obrażenia za blok. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Określa, czy w tym świecie pojawiają się moby. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | Ustawia poziom trudności. 0 oznacza pokojowy, 1 łatwy, 2 normalny, a 3 trudny. | `bad_argument` dla innej liczby. |
| `world_set_time(world, ticks)` | Ustawia domyślny zegar świata. Od tej chwili świat ma własny czas, który można też zmieniać poleceniem `/time` wykonanym w tym świecie. | `bad_argument` dla ujemnej liczby ticków. `unsupported` dla świata bez zegara. |
| `world_set_weather(world, weather, ticks)` | Ustawia pogodę na podaną liczbę ticków. 0 oznacza bezchmurne niebo, 1 deszcz, a 2 burzę. Wywołuje zdarzenie `"weather_change"`. | `bad_argument` dla innej liczby lub czasu trwania krótszego niż 1 tick. `unsupported` dla świata bez pogody. |
| `world_set_biome_remap(world, pairs)` | Od API 1.178: pokazuje graczom inne biomy bez zmiany zapisanych chunków. `pairs` zawiera pary `u32` little-endian, ID biomu i ID pokazywane zamiast niego, najwyżej 65 536 bajtów. Nowa tabela zastępuje poprzednią tabelę świata, także innej wtyczki. Wymaga `virtual`, nie `world_write`. | `bad_argument` dla złej długości, zbyt wielu bajtów lub ID spoza zakresu. |
| `world_clear_biome_remap(world)` | Od API 1.178: przywraca prawdziwe biomy, jeśli tabelę ustawiła ta wtyczka. Wymaga `virtual`, nie `world_write`. | |

### Obrażenia od pustki {#void-damage}

Od wersji API 1.148 regułę odczytasz przez `world_void_damage(world)`, a zmienisz przez `world_set_void_damage(world, enabled, amount, offset)`. Zmiana wymaga `world_write` w instancji globalnej lub obejmującej cały świat. Obowiązuje od granicy ticka do wyładowania świata.

Próg obrażeń to minimalna wysokość budowania powiększona o `offset`. Wartość ujemna ustawia próg poniżej tej wysokości. Wartość domyślna to `-64`. Żywe istoty poniżej progu otrzymują domyślnie 4 punkty obrażeń. Dodatnie obrażenia nadal niszczą stojak na zbroję. Podaj skończone wartości i nieujemne obrażenia. Wyłączenie obrażeń zachowuje pozostałe wartości. Zasada nie zmienia momentu znikania przedmiotów i pocisków.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Zegary i osie czasu {#clocks-and-timelines}

Za pomocą `calcite.clocks` przygotujesz pliki paczki danych. Zapisz pierwszą wartość JSON w `data/market/world_clock/bell.json`, a drugą w `data/market/timeline/day.json`. Plik zegara zawiera pusty obiekt. Upływ czasu śledzi serwer. Ostatni argument `add_marker` sprawia, że `market:open` pojawia się w podpowiedziach poleceń.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` i `Timeline.live` odczytują pliki wybranych paczek. Do gotowego JSON użyj `Timeline.read`. Klucze znaczników muszą być unikalne w obrębie zegara. Znaczniki muszą wypadać przed końcem okresu, a ostatnia klatka kluczowa ścieżki może wypadać dokładnie na jego końcu. Dla jednorazowych znaczników ustaw `period_ticks` na `none`. Do `occurs_at` i `resolve_to` przekaż liczbę ticków zegara sterującego osią czasu. Używaj `WorldState.time` tylko dla domyślnego zegara świata. Gdy zegar wskazuje powtarzający się znacznik, `resolve_to` zwraca czas o cały okres późniejszy.

Po wczytaniu paczki przekaż drugą wartość JSON z `market_day()` jako `file`. `Timeline.sample` odczytuje `market:bell` w tym świecie, nawet jeśli domyślny jest inny zegar. W tiku 100 przykład zwraca 1300, czyli bezwzględny numer tiku kolejnego otwarcia. Pauzy i zmiany tempa wpływają na to, ile czasu zostało do otwarcia.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

W `RegionCtx`, `ServerCtx`, `GlobalCtx` lub `LiveCtx` wywołanie `default_clock(ctx, world)` (ABI `world_clock`) zwraca `none`, jeśli świat nie ma domyślnego zegara. `WorldClock.state` i `Timeline.sample` zgłaszają błąd `not_found`, gdy brakuje zegara o podanej nazwie. `ClockState` zawiera nazwę `name`, liczbę pełnych tików `ticks` i ułamek tiku `fraction`. `is_default` wskazuje zegar domyślny, a `own_clocks` informuje, czy świat ma własny zestaw zegarów. `rate` to ustawione tempo. `shown_rate()` zwraca zero, gdy `paused` ma wartość prawda lub `advance_time` ma wartość fałsz.

Użyj `PlayerSky.read(ctx, player)` (ABI `player_sky`) w `RegionCtx` dla gracza w tym regionie albo w `ServerCtx` lub `LiveCtx`. Wynik uwzględnia zatwierdzone ustawienia gracza i zmiany już dodane do kolejki przez to wywołanie zwrotne. Pola `mode` i `ticks` pozwalają ustalić stałą godzinę lub przesunąć czas tylko na zegarze domyślnym. `clock` zawiera wartości, które wysłałby serwer, albo `none`, gdy nie ma domyślnego zegara. O sposobie wyświetlania decyduje klient. `weather` określa pogodę gracza (`-1` oznacza pogodę świata), a `has_weather` wskazuje, czy świat obsługuje pogodę.

## Sprawdzanie miejsca docelowego przed teleportacją {#looking-at-a-place-before-a-teleport}

Funkcja `block_get` widzi tylko region wywołania. Poniższe funkcje pozwalają z regionu lub z instancji globalnej sprawdzić teren w dowolnym wczytanym świecie. Dzięki temu wtyczka może znaleźć bezpieczne miejsce przed teleportacją gracza.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Zleca serwerowi wczytanie chunka zawierającego blok o współrzędnych `x`, `z` po pomyślnym zakończeniu wywołania. Nikogo nie przenosi. Ponowne zgłoszenie tego samego chunka nic nie kosztuje. Wymaga uprawnienia `world_write`. | `budget_exceeded`, gdy łączna liczba chunków utrzymywanych przez wtyczki osiągnie limit `plugin-terrain-tickets` (domyślnie 16). `wrong_phase` podczas wczytywania wtyczki lub w wywołaniu usługi. |
| `terrain_request_batch(world, chunks)` | Zleca wczytanie od 1 do 16 chunków, licząc powtórzenia. Serwer przyjmuje całą partię albo ją odrzuca. Wczytywanie może spowodować wygenerowanie terenu. | `bad_argument` przy nieprawidłowej liczbie chunków lub współrzędnej. `budget_exceeded`, jeśli nowe bilety lub partia przekroczyłyby limit. |
| `terrain_top_y(world, x, z, heightmap)` | Zwraca współrzędną Y tuż nad najwyższym blokiem w kolumnie. | `pending` do pełnego wczytania chunka. `bad_argument` dla dwóch map wysokości dostępnych tylko w trakcie generowania chunka. |
| `terrain_block_get(world, pos)` | Zwraca stan bloku w podanym miejscu. | `pending` do pełnego wczytania chunka. `bad_argument` dla pozycji powyżej lub poniżej świata. |

Zleć wczytanie w jednym ticku, a dane odczytaj w jednym z kolejnych. Nigdy nie czekaj wewnątrz wywołania. Serwer zwalnia chunk po upływie `plugin-terrain-ready-ticks` ticków od jego wczytania (domyślnie 100). Oba ustawienia znajdziesz w pliku `calcite.properties`. Współrzędne X i Z muszą być większe lub równe −30 000 000 i mniejsze niż 30 000 000.

Od API 1.154 zadeklaruj `world_write` i `events`. Najpierw zasubskrybuj [`"terrain_result"`](events.md#world). Wyślij żądanie w trakcie ticka z wywołania regionalnego, globalnego lub serwerowego. Na obu osiach podawaj **współrzędne chunków** od `-1875000` do `1874999` włącznie. W module `calcite.terrain` funkcja `request` przyjmuje listę par współrzędnych typu `TerrainChunk`. Funkcja `request_area` uwzględnia oba narożniki. Przechodzi każdy wiersz w kolejności rosnącego X, po czym zwiększa Z. Tak zlecisz wczytanie dziewięciu chunków wokół początku układu współrzędnych.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Zachowaj dodatni numer żądania. Obowiązuje wspólny limit biletów z `terrain_request`. Dla nowego biletu serwer sprawdza teren do 101 razy. Gdy świat jest wstrzymany, kolejne kontrole mogą mieć ten sam numer ticka. Domyślnie ponowne zgłoszenie wykorzystuje pozostały czas biletu. Przekaż `renew: true` do `request` lub `request_area`, aby ponownie odliczyć `plugin-terrain-ready-ticks` dla gotowych chunków. Termin wczytania pozostaje bez zmian. Po przekroczeniu limitu bilety nie są odnawiane. Starsze serwery zwracają dla tej opcji `bad_argument`. Na dostarczenie wyniku może czekać do 8 partii na wtyczkę i do 256 na całym serwerze. Podczas otwierania świata wywołanie zwraca `pending`. Gdy otwarcie się nie powiodło, zwraca `io_error`. Limit biletów dotyczy całego serwera, więc jedna wtyczka może go wyczerpać. Zlecaj po kilka chunków naraz i spróbuj ponownie po `budget_exceeded`. Gotowy chunk pozostaje wczytany do dostarczenia wyniku i zwykle jeszcze przez 20 ticków. Jeśli wtyczka zostanie wcześniej przeładowana, wynik nie nadejdzie i trzeba poprosić ponownie.

Bez subskrypcji, podczas wczytywania i zamykania oraz w wywołaniach na żywo, dostawców, usług i podpowiedzi otrzymasz `wrong_phase`. Jeśli polecenie zgłosi niepowodzenie, serwer odrzuci partię nawet wtedy, gdy żądanie zwróciło już numer.

## Bloki {#blocks}

Przy zapisie podajesz flagi [`BlockUpdate`](api/types.md#blockupdate), tak jak w funkcji `setBlock` w standardowym Minecrafcie. Zwykle używa się wartości `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Zapis wymaga uprawnienia `world_write`.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `block_get(world, pos)` | Zwraca stan bloku w podanym miejscu według stanu świata w chwili wywołania. Dla dostawcy `mob_ai` w fazie `sense` jest to stan sprzed ruchu jakiegokolwiek bytu w tym ticku, a w fazie `act` stan z początku tury moba, uwzględniający zmiany z wcześniejszych tur. W wywołaniu `combat` liczy się stan z chwili trafienia. Powyżej i poniżej świata funkcja zwraca `minecraft:void_air`. | `out_of_region` dla innego świata lub pozycji poza regionem wywołania. `not_found`, jeśli chunk nie jest w pełni wczytany. `stale_handle`, jeśli świat nie jest wczytany. `wrong_phase` w wywołaniu dostawcy uprawnień. |
| `block_set(world, pos, state, flags)` | Po pomyślnym zakończeniu wywołania ustawia stan bloku w podanym miejscu, tak jak `setBlock` z flagami `flags` w standardowym Minecrafcie. Zobacz, [kiedy serwer ustawia bloki](#when-blocks-are-set). | `bad_argument` dla pozycji powyżej lub poniżej świata, nieprawidłowego stanu lub nieznanej flagi. `out_of_region` dla innego świata lub pozycji poza regionem wywołania. `not_found`, jeśli chunk nie jest w pełni wczytany. `budget_exceeded` po przekroczeniu 32 768 bloków w jednym wywołaniu, wliczając wywołane w nim usługi, lub 262 144 w zakresie `server`. `stale_handle`, jeśli świat nie jest wczytany. `wrong_phase` w wywołaniu `mob_ai`, `combat`, `block_rules` lub dostawcy uprawnień. |
| `block_conditions(world, pos)` | Stan bloku, biom, temperatura, opady i reguła duszenia w tym miejscu. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Dodaje do kolejki naturalny tick liści, które nie są trwałe i mają odległość 7. W chwili zapisu stan liści musi się nadal zgadzać. Obowiązują zwykłe zasady ochrony, przetwarzania ticków i wypadania przedmiotów. Jeśli wywołasz tę funkcję podczas losowych ticków chunków, serwer wykona operację po ich zakończeniu. | Jak w `block_set`. |
| `blocks_read(world, box)` | Odczytuje wszystkie stany bloków w obszarze `BlockBox`, włącznie z oboma narożnikami. Zwraca je jako wartości `u32` w porządku little-endian, kolejno według Y, Z i X, więc X zmienia się najszybciej. Limit wynosi 4096 bloków, np. sześcian 16 × 16 × 16. Każdy blok jest odczytywany tak jak przez `block_get`. | `bad_argument` dla ponad 4096 bloków lub odwróconych granic na którejkolwiek osi. `out_of_region` dla innego świata lub obszaru sięgającego do chunka poza regionem wywołania. `not_found`, jeśli choć jeden chunk w obszarze nie jest w pełni wczytany. Funkcja nic wtedy nie odczytuje. `stale_handle`, jeśli świat nie jest wczytany. `wrong_phase` w wywołaniu dostawcy uprawnień. |
| `blocks_write(world, box, states, flags)` | Ustawia stany wszystkich bloków w obszarze w tej samej kolejności, każdy tak jak `block_set`. Limit wynosi 4096 bloków. | `bad_argument` dla ponad 4096 bloków, odwróconych granic na którejkolwiek osi lub danych stanów o rozmiarze innym niż 4 bajty na blok. Jeśli funkcja `block_set` odrzuciłaby choć jeden blok, serwer odrzuca cały zapis i nie zmienia żadnego bloku. |
| `block_entity_nbt_read(world, pos)` | Zwraca dane NBT bytu blokowego w takiej postaci, jaką pokazuje `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Scala podane dane NBT z danymi bytu blokowego, tak jak `/data merge block`, i wysyła wynik do klientów. | `out_of_region`. `not_found`, jeśli nie ma tam bytu blokowego. `bad_layout`, jeśli bajty nie tworzą pojedynczego tagu NBT, i `bad_argument`, jeśli nie jest to tag złożony. `denied` bez uprawnienia `console` w przypadku bloków, których dane w standardowym Minecrafcie mogą zmieniać tylko operatorzy. Należą do nich bloki poleceń, pulpity, tabliczki, wiszące tabliczki, generatory potworów i generatory prób. `budget_exceeded` po przekroczeniu 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Ustawia tabelę łupów i ziarno dla wczytanego bloku pojemnika w tym regionie, tak jak `/data merge block`. Łupy pozostają do wylosowania. Funkcja wymaga uprawnienia `world_write`. Aby w tym samym wywołaniu przypisać łupy nowo postawionemu pojemnikowi, dodaj tę operację do kolejki po `block_set`. Wartość zero oznacza użycie standardowego źródła losowości. | `bad_argument` dla nieprawidłowego identyfikatora tabeli lub bloku, który nie przechowuje tabeli łupów. |

### Biom, klimat i duszenie w miejscu bloku {#biome-climate-and-suffocation-at-a-block}

Od wersji API 1.144 konteksty `RegionCtx` i `ServerCtx` mogą odczytać [`BlockConditions`](api/types.md#blockconditions) z w pełni wczytanego chunka. `ChunkView.biome` pobiera próbkę co czwarty blok wzdłuż każdej osi. `block_conditions` odczytuje biom ustalony dla dokładnych współrzędnych z uwzględnieniem zmian wprowadzonych przez `fillbiome`. Wywołanie w regionie widzi dotychczasowy blok do chwili zastosowania oczekujących zmian.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` uwzględnia poziom morza w tym świecie. `downfall` może wynosić zero również przy udanym odczycie. Brak danych klimatycznych daje `not_found`. `suffocating` uwzględnia bieżącą regułę bloku, w tym położenie wieka shulkerowej skrzyni. Obrażenia zależą też od pozycji i odporności bytu. Jeśli po zapisie wywołanie serwerowe zwróci `conflict`, ponów odczyt po zastosowaniu zmiany.

### Ustawione sztandary {#placed-banners}

`placed_banner_layers` odczytuje w kolejności listę warstw `BannerLayer` sztandaru stojącego na ziemi lub wiszącego na ścianie. Sztandar bez wzorów daje pustą listę. `set_placed_banner_layers` wymaga `world_write` i zastępuje tylko wzory. Przekaż `[]`, aby je usunąć. Nazwa, kolor tła i kierunek pozostają bez zmian.

Zanim SDK zakolejkuje `block_entity_nbt_merge`, sprawdza całą niepustą listę za pomocą kodeka przedmiotów, w tym nazwane wzory z paczek danych. Ekwipunek nie ulega zmianie. Cały sztandar po zmianie musi się zmieścić w limicie odczytu wynoszącym 1 MiB. W wywołaniu regionu nadal odczytujesz stare warstwy, dopóki wywołanie nie zakończy się powodzeniem. Kolejna zamiana może nadpisać Twoje zmiany. Sztandar postawiony przez `block_set` można pomalować od następnego wywołania. Bez encji bloku w tym miejscu dostaniesz `not_found`, a przy encji innego rodzaju `bad_argument`. Jeśli przed zapisem stanie tam inny sztandar, to on dostanie wzory.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Dane i ściany bloku {#block-data-and-faces}

`BlockFace.relative` odlicza kroki na siatce bloków i zwraca `none`, gdy współrzędna wykracza poza zakres. Tylko sześć ścian bloku ma oś (`axis()`) i identyfikator (`id()`). Ten przykład zalewa wodą dębowe schody nad blokiem, zachowując ich kształt i kierunek.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Przy `BlockData.parse` serwer uzupełnia wartości domyślne. `matches` sprawdza tylko właściwości podane we wzorcu. `merge` stosuje tylko te właściwości i wymaga wzorca odczytanego z tekstu dla tego samego typu bloku. `text(true)` pomija niepodane wartości domyślne. Blok odczytany ze świata, zmieniony, scalony lub przekształcony nie jest już wzorcem: pasuje tylko do dokładnie swojego stanu, a `merge` go odrzuca. `transform` wywołuje `blocks_transform` dla jednego stanu. Tylko `place` zmienia świat i podobnie jak `block_set` wymaga `world_write`.

## Magiczne latarnie {#beacons}

`Beacon.read` pobiera jedną migawkę w bieżącym regionie albo na serwerze z uprawnieniem `whole_world`. Menu i płatność pozostają bez zmian. `tier` to ostatnio zmierzony poziom piramidy od 0 do 4. Tuż po wczytaniu latarni wynosi zero. Po zablokowaniu wiązki może się utrzymać poprzedni poziom. `primary` i `secondary` przechowują wybrane wartości `BeaconPower`, nawet jeśli piramida od tego czasu zmalała. Brak encji bloku daje `not_found`, a inny jej typ daje `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` pokazuje efekty, które nadałby impuls. Nie określa, czy wiązka ma wolną drogę ani kto otrzymał efekt. Poziom zero lub brak głównego efektu daje pustą listę. Drugi wybór liczy się tylko na poziomie czwartym. Powtórzenie głównego efektu zwiększa `amplifier` z 0 do 1. Inny efekt dodatkowy pojawia się po głównym. Każdy efekt trwa `ticks` ticków gry. `Beacon.decode(bytes)` odczytuje jeden zapisany tag złożony `minecraft:beacon` o rozmiarze do 1 MiB. Brakujące lub nieobsługiwane moce dają `none`. Brak `Levels` oznacza zero. Nieprawidłowy poziom daje `bad_layout`.

## Zapisany stan maszyn {#saved-machine-state}

`Machine.read` odczytuje jedną zapisaną encję bloku w bieżącym regionie lub na serwerze z `whole_world`. Menu i ekwipunek pozostają bez zmian.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` obejmuje piece, piece hutnicze i wędzarki. `progress` zawiera pozostały czas spalania paliwa, czas dotychczasowego przetwarzania i oba całkowite czasy w tickach. `fuel_speed` dotyczy bieżącego paliwa. `recipes_used` przechowuje liczbę użyć według identyfikatora receptury do chwili odebrania wyniku. Zapisane zero różni się od braku klucza.
- `HopperState.cooldown` opóźnia przesyłanie, dopóki ma wartość dodatnią. Nowy lej może mieć wartość −1. `Crafter` podaje pozostałe ticki animacji, stan wyzwolenia i blokady dziewięciu pól w kolejności wierszy. Tylko wartość 1 ustawia `triggered`. Powtórzone indeksy i indeksy spoza zakresu w `disabled_slots` nie mają wpływu na wynik. Pola z przedmiotami pozostają aktywne.
- `Jukebox` przechowuje identyfikator płyty i pozycję na liście odtwarzania (−1, gdy jej brak). `elapsed` to zapisana liczba ticków. Zero oznacza początek utworu. Po zatrzymaniu odtwarzania płyta może pozostać w szafie bez licznika czasu. Przy braku płyty `ticks_since_song_started` jest pomijane.
- `Hive` zawiera wszystkich zapisanych mieszkańców ula lub gniazda, ich identyfikatory encji i czasy oraz opcjonalną pozycję kwiatu. Sam minimalny czas pobytu nie określa chwili wylotu pszczoły. `flower_pos` przyjmuje listę lub tablicę liczb.

`Machine.decode(bytes)` odczytuje jeden zapisany tag złożony NBT o rozmiarze do 1 MiB. Nieobsługiwana encja bloku daje `bad_argument`, błędne pola dają `bad_layout`, a przekroczenie rozmiaru daje `budget_exceeded`. W późniejszych wersjach mogą pojawić się nowe warianty `Machine`.

## Właściwości bloku {#what-a-block-is-like}

Poniższe funkcje opisują stan bloku niezależnie od miejsca, w którym się znajduje. Dotyczy to zarówno bloków z wersji Vanilla, jak i bloków wtyczek. Funkcje są dostępne od wersji 1.39 API, nie wymagają świata ani dodatkowych uprawnień i działają w każdym zakresie po załadowaniu wtyczek. Zwracają `wrong_phase` tylko w wywołaniu zapisu świata, w `init` i `shutdown` dostawcy generowania świata oraz podczas obsługi [zdarzeń rejestrujących działania](events.md#blocks-items-and-inventories).

| Wywołanie | Wynik | Błędy |
| --- | --- | --- |
| `block_info(state)` | Struktura [`BlockInfo`](api/types.md#blockinfo) opisująca blok, jego twardość i odporność na wybuchy, światło emitowane i pochłaniane, płyn i byt blokowy, palność, ściany dające oparcie, reakcję na tłok, przedmiot, którym stawia się blok, śliskość, kolor na mapie i bity `BLOCK_FLAG_`, które wskazują m.in., czy blok jest stały, można go zastąpić, spada lub wymaga narzędzia. | `bad_argument` dla liczby, która nie jest stanem. `wrong_phase` podczas ładowania. |
| `block_shape(state, kind)` | Prostopadłościany tworzące kształt kolizji dla `BLOCK_SHAPE_KIND_COLLISION` lub obrys, na który wskazuje gracz, dla `BLOCK_SHAPE_KIND_OUTLINE`. Każdy zajmuje 48 bajtów. Dla pustego kształtu wynik jest pusty. | Jak wyżej, a także `bad_argument` dla innego rodzaju kształtu. |
| `block_traits(state)` | Od API 1.176: czego blok oczekuje od tłoka, jakie ma dźwięki i które ściany utrzymają latarnię lub tory. | Jak `block_info`, a także `wrong_phase`, dopóki nie zostaną wczytane paczki danych. |

Moduł `calcite.blocks` ułatwia odczytywanie wyników. Funkcje `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` i `sturdy(info, face)` przyjmują `BlockInfo`. Funkcje `collision(ctx, state)` i `outline(ctx, state)` zwracają listę struktur `ShapeBox`, a `top(boxes)` podaje, jak wysoko sięgają.

Ogień i lawa to osobne pytania. `catches_fire(info)` mówi, czy ogień może przenieść się na blok, a `burns_away(info)`, czy może go zniszczyć. Zalanemu blokowi nie grozi ani jedno, ani drugie. `lit_by_lava(info)` mówi, czy pobliska lawa może go podpalić. Lawa podpala skrzynię, na którą ogień się nie przenosi, ale nie snop siana, choć ten się pali.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` odczytuje razem `block_info` i `block_traits`. `reaction` to reakcja, jakiej blok oczekuje od tłoka, a `info.push` to, co tłok z nim robi. Skrzynia nie oczekuje niczego szczególnego, a mimo to zostaje na miejscu ze względu na swój byt blokowy. `supports(face, support)` mówi, czy ściana utrzyma dźwignię, latarnię lub tory. `sounds` zawiera dźwięki bloku zgodne z wczytanymi paczkami danych.

Funkcja zwraca kształt samego bloku, bez uwzględniania otoczenia. W świecie kwiaty, bambus, spiczasty naciek i kilka innych bloków stoją nieco poza środkiem, a kształt shulkerowych skrzyń, bloków przesuwanych przez tłok, rusztowania i sypkiego śniegu zależy od ich zawartości lub od tego, kto o niego pyta. Kształt w konkretnym miejscu opisuje sekcja [Blok na swoim miejscu](#a-block-where-it-stands).

Przy pierwszym z tych wywołań serwer jednorazowo oblicza dane wszystkich stanów. Ten czas nie obciąża budżetu wtyczki na tick.

### Nazwy bloków {#block-names}

`block_name(ctx, state)` z `calcite.item_names` zwraca nazwę, pod którą gracze znają blok, jako tekst wyświetlany przez każdego klienta w jego języku. Wymaga API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Nie twórz klucza tłumaczenia z ID bloku. Pochodnia, tabliczka, głowa lub sztandar na ścianie ma nazwę stojącego odpowiednika, a dla sztandaru na ścianie klienci nie mają żadnego tekstu. [`id_translation_key`](api/id.md#id_translation_key) zwraca właściwy klucz bloku, przedmiotu lub typu bytu.

Blok wtyczki dostaje klucz w przestrzeni nazw wtyczki, `block.smith.deco.lamp` dla `smith:deco/lamp`, który może przetłumaczyć twoja paczka zasobów. Bez tłumaczenia gracze widzą ścieżkę, w której każde słowo zaczyna się wielką literą, `Deco Lamp`.

### Punkty zainteresowania {#points-of-interest}

Od API 1.120 funkcja `point_of_interest(ctx, state)` z modułu `calcite.blocks` zwraca `PointOfInterest` lub `none`. Przy wezgłowiu czerwonego łóżka `kind` ma wartość `minecraft:home`. Druga połowa łóżka i łóżko ze słomy nie mają punktu. Blok wtyczki na razie nie ma punktu, bez względu na to, co ma jego szablon. Późniejsze wersje mogą na to pozwolić.

Dla dzwonu `kind` ma wartość `minecraft:meeting`, `max_tickets` wynosi 32, a `valid_range` to 6 bloków. Limit pozostaje stały, gdy moby zajmują miejsca. Ul ma punkt o limicie zero. Funkcja zamienia `not_found` z `block_poi(state)` na `none` i przekazuje pozostałe błędy. Podobnie jak `block_info`, nie wymaga świata ani uprawnień.

### Wysokość płynu {#fluid-height}

`FluidState.of(info)` odczytuje `BlockInfo` bez wywołania serwera. W suchym bloku `entry` ma wartość `none`, a `amount` wynosi 0. Zarówno źródło (`source`), jak i spadający płyn mają ilość równą 8. Funkcja `is_falling()` pozwala sprawdzić, czy płyn spada.

`own_height()` podaje ilość płynu w dziewiątych częściach bloku. Jeśli blok bezpośrednio powyżej zawiera ten sam płyn, `height(above)` zwraca 1. W pozostałych przypadkach zwraca wysokość samego płynu w bloku. Źródło i strumień tego samego płynu mają wspólny wpis w rejestrze. Woda w zalanym bloku też liczy się jako woda.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Prąd płynu {#fluid-current}

Od API 1.119 `block_fluid_current(world, pos, state)` podaje kierunek, w którym płyn płynie w danym miejscu, czyli dokąd popycha tam byty. To wektor o długości 1 albo zerowy, jeśli blok jest suchy lub płyn stoi, i nie mówi nic o sile popychania. Przekaż wynik `block_get`, aby poznać obecny prąd, albo inny stan, aby go wypróbować. Krawędź może skierować nurt w bok, a ściana skierować spadającą wodę w dół.

Liczą się tylko zastosowane zmiany u sąsiadów. W zakresie serwera `block_get` pokazuje blok, który wywołanie właśnie ustawiło, ale prąd jest jeszcze taki jak wcześniej.

Funkcja zwraca `bad_argument` dla błędnego stanu lub wysokości, `out_of_region` po przekroczeniu granicy regionu, `not_found`, gdy sąsiedni chunk nie jest wczytany lub jest właśnie wyładowywany, oraz `wrong_phase` w wywołaniu dostawcy lub podczas sprawdzania uprawnień.

### Blok na swoim miejscu {#a-block-where-it-stands}

Od API 1.176 te wywołania odczytują blok na jego pozycji, w regionie lub w zakresie serwera. Nigdy nie wczytują chunka ani nie traktują brakującego jak powietrza. Podczas sprawdzania uprawnień i w wywołaniu `mob_ai` zwracają `wrong_phase`.

| Wywołanie | Wynik | Błędy |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | Prostopadłościany, które `state` miałby w tym miejscu, w formacie `block_shape`. Kwiaty stoją poza środkiem, a shulkerowa skrzynia jest otwarta tak jak ta, która tam stoi. | `bad_argument` dla stanu, rodzaju lub wysokości, które nie istnieją. `not_found`, gdy chunk nie jest w pełni wczytany albo jest właśnie usuwany z pamięci. `out_of_region` poza regionem wywołania. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Gdzie i z której strony linia trafia w ten jeden blok i jego płyn, od najbliższego trafienia. Bloki po drodze jej nie zatrzymują. | Jak wyżej, a także `conflict` dla bloku, który to wywołanie serwerowe właśnie ustawiło. |
| `block_signals(world, pos)` | Sygnały redstone po jego sześciu stronach jako [`BlockSignals`](api/types.md#blocksignals). | `not_found` lub `out_of_region` dla dowolnego chunka w odległości do 3 bloków. `conflict`, gdy `block_rules` wtyczki decyduje o mocy w pobliżu. |
| `block_check(world, pos, state)` | Bity [`BlockCheck`](api/types.md#blockcheck): czy `state` mógłby tam pozostać i czy kogoś by dusił. | `not_found` lub `out_of_region` dla dowolnego chunka w odległości do 1 bloku. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` kieruje się kolizją, a `bounding_box` obrysem. Otwarta furtka ma prostopadłościan, ale nikogo nie zatrzymuje. `collision_at` i `outline_at` zwracają wszystkie prostopadłościany we współrzędnych świata.

`Signals` podaje dla każdej strony sygnał, który tamtejszy blok daje temu (`received`), moc, którą bezpośrednio go zasila (`direct`), sygnał, który ten blok daje w tę stronę (`given`), oraz moc przewodu redstone po tej stronie (`dust`). `power()` to moc najsilniejszego przewodu, który daje mu sygnał, albo 15, jeśli daje go tylko coś innego. Bloki ustawione wcześniej w tym samym wywołaniu jeszcze się nie liczą, także dla `block_check`.

`Ray.on_block` sprawdza jeden blok. `Ray.first_loaded` przechodzi przez najwyżej `limit` bloków, domyślnie 256, i kończy się błędem na pierwszym, którego nie może odczytać, więc trafienie nigdy nie leży za luką. Linia przechodząca przez więcej niż `limit` bloków kończy się błędem `bad_argument`, zanim odczyta którykolwiek. Instancje live używają zamiast tego `Ray.first_block` i `Signals.live`. W kontekście serwera promień przechodzi przez bloki usunięte w tym wywołaniu. Przy bloku ustawionym na stan inny niż powietrze wyszukiwanie kończy się błędem `conflict`, dopóki zmiana nie zostanie zastosowana.

## Odczytywanie tabliczek {#reading-signs}

`Sign.read(ctx, world, pos)` odczytuje wczytaną tabliczkę zwykłą lub wiszącą w bieżącym regionie. W zakresie serwera wymaga `whole_world`. `Sign.decode(ctx, bytes)` odczytuje w dowolnym kontekście `Ctx` pojedynczy zapisany tag złożony o rozmiarze do 1 MiB. Migawka zawiera `hanging`, `waxed` i `allow_op_features`. Zarówno przód `front`, jak i tył `back` mają kolor barwnika `color`, stan świecenia `glowing`, cztery wiersze w `messages` i opcjonalne `filtered_messages`. Każdy wiersz zachowuje oryginalny komponent `component` i zwykły tekst `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

W zdarzeniu `player_sign_command` wywołanie `SignView.for_command` ponownie odczytuje klikniętą stronę przed wykonaniem każdego polecenia. Wcześniejsze polecenie mogło zmienić tabliczkę. Jeśli ją usunęło, wywołanie zwraca `none`, a pozostałe polecenia nadal mogą się wykonać. Zdarzenie nie udostępnia ustawień filtrowania gracza. Zapisane flagi nie nadają uprawnień. Zmiana polecenia nadal wymaga `console`.

`Sign.filtered_side(front)` udostępnia ten sam widok z migawki. Pole `filtered_lines` zawsze zawiera cztery wiersze. Pole `has_filtered_copy` ma wartość prawda tylko wtedy, gdy dana strona zawiera poprawną listę `filtered_messages`. Jeśli listy brakuje lub ma ona błędny format, wszystkie cztery wiersze pochodzą z `messages` po tej samej stronie.

## Ogniska {#campfires}

`Campfire.read` odczytuje zwykłe ognisko lub ognisko dusz jeden raz w bieżącym regionie albo na serwerze z uprawnieniem `whole_world`. Kodek przedmiotów sprawdza każdy stos. Użyj `slots`, aby przejrzeć cztery miejsca, lub `slot(index)`, aby sprawdzić indeks od 0 do 3. Dla pustego miejsca `item == none`, ale `elapsed` i `total` mogą nadal zawierać liczbę ticków. Zmiany w `ItemEdit` w tej migawce pozostawiają blok bez zmian.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` przyjmuje jeden zapisany tag złożony `minecraft:campfire` o rozmiarze do 1 MiB. Pole `Items` można pominąć lub zapisać tylko zajęte miejsca. Każdy stos wymaga innej wartości `Slot` typu bajt od 0 do 3. Brakujące wartości `CookingTimes` i `CookingTotalTimes` zaczynają od zera. Liczą się tylko cztery pierwsze liczby całkowite w każdej tablicy. Inny typ encji bloku zwraca `bad_argument`. Nieprawidłowy format miejsca lub czasu zwraca `bad_layout`. Błędy bloku i przedmiotów są przekazywane dalej.

## Statywy alchemiczne {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` odczytuje naraz cztery liczniki menu w bieżącym regionie lub na serwerze z `whole_world`. Pierwsza para pokazuje pozostały i całkowity czas w tickach. Druga pokazuje liczbę pozostałych jednostek paliwa i ich łączną liczbę przy ostatnim uzupełnieniu. W slocie paliwa nadal może znajdować się niewykorzystany przedmiot.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

W chwili `brew_start` statyw zużył już jedną jednostkę paliwa. Zmiany proponowanego czasu obowiązują po zakończeniu obsługi zdarzenia. W chwili `brew` pozostał jeden tick, przed ewentualnym uzupełnieniem paliwa w tym ticku i zużyciem składnika.

`BrewingStand.decode(bytes)` przyjmuje jeden zapisany tag złożony `minecraft:brewing_stand` o rozmiarze do 1 MiB. Brakujące wartości `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) i `total_fuel` mają domyślnie odpowiednio 0, 400, 0 i 20. Nowy statyw zapisuje 0 w obu sumach do pierwszego warzenia i pierwszego uzupełnienia paliwa, więc sprawdź je przed dzieleniem. Licznik o wartości innej niż liczba daje `bad_layout`, a inna encja bloku daje `bad_argument`.

## Kiedy serwer ustawia bloki {#when-blocks-are-set}

Serwer nie ustawia bloków w trakcie wywołania. Host na bieżąco sprawdza każdą zgłoszoną zmianę i zachowuje ją do końca wywołania. Ustawia bloki tylko wtedy, gdy wywołanie się powiedzie. Jeśli funkcja zwróci błąd, wystąpi błąd wykonania lub zabraknie czasu, serwer odrzuca wszystkie zmiany z tego wywołania. Nadal zastosuje zmiany zgłoszone przez wcześniejsze udane wywołanie w tym samym kroku.

Serwer ustawia bloki na koniec kroku, w którym nastąpiło wywołanie. Osobnym krokiem jest wykonanie polecenia, przetworzenie pakietu wraz z wywołanymi przez niego zdarzeniami, odpowiedź na prośbę o podpowiedzi do polecenia, wyjście gracza z serwera albo tick pojedynczego bloku lub bytu. Wejście gracza do gry również stanowi osobny krok. W każdym ticku serwer wykonuje funkcje zwrotne graczy w trzech krokach. Najpierw przetwarza zakończone operacje wejścia i wyjścia, wiadomości dostarczone na początku ticka, nieobsłużone jeszcze wejścia graczy do gry i `tick_start`. Następnie wykonuje globalny tick wraz z globalnymi wiadomościami i zadaniami. Na końcu obsługuje pozostałe wiadomości i zadania przypadające na ten tick. Każdy kolejny krok widzi bloki ustawione w poprzednich krokach, ale zadanie nie widzi zmian innego zadania z tego samego kroku. Serwer ustawia bloki w kolejności zgłoszeń, po wykonaniu operacji dodanych wcześniej do kolejki w tym kroku. Potem w kolejnych rundach przetwarza aktualizacje sąsiednich bloków, funkcje zwrotne bloków oraz zgłoszone przez nie zapisy. Po 512 rundach serwer przerywa łańcuch i zapisuje w dzienniku liczbę pominiętych bloków. Ustawienie bloku i uruchomienie wywołanej w ten sposób funkcji zwrotnej zajmują po jednej rundzie. Jeśli funkcja zwrotna ustawia blok i tym samym wywołuje się ponownie, wykona się około 256 razy.

Funkcje obsługujące `tick_end` tworzą osobny krok po zakończeniu ticka światów i połączeń. Gdy globalna funkcja obsługi zakończy działanie, serwer stosuje razem wszystkie zapisy z tego kroku.

To, co z blokami zrobiły funkcje obsługi zdarzenia dotyczącego bloku, jest gotowe, zanim serwer przejdzie dalej ze zdarzeniem. Są to `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` i `block_harvest`. Jeśli funkcja obsługi `block_break` ustawi blok w miejscu niszczonego, to on zostanie zniszczony i upuści przedmioty. Jeśli ustawi powietrze, nic nie wypadnie.

Ani samo wywołanie, ani kolejne funkcje obsługi w tym samym kroku nie widzą jeszcze zgłoszonych w nim zmian. Funkcja `block_get` wywołana tuż po `block_set` zwraca stary stan. Host nie może wcześniej pokazać wyniku zapisu, bo stan po wykonaniu `setBlock` może się różnić od żądanego. Piasek umieszczony w powietrzu spadnie, pochodnia bez podpory odpadnie, a blok może zmienić swój stan we własnej funkcji `onPlace`. Ponieważ serwer ustawia bloki dopiero po pomyślnym zakończeniu wywołania, świat pozostaje bez zmian nawet wtedy, gdy wywołanie zawiedzie w połowie.

## Próbne przywoływacze i skarbce {#trial-spawners-and-vaults}

`TrialSpawner.read` i `Vault.read` odczytują wczytany blok i jego zapisaną jednostkę bloku w bieżącym regionie lub na serwerze z uprawnieniem `whole_world`. Blok określa `phase` i `ominous`. Migawki zawierają tylko te wartości, czasy i zasięgi. Nie zawierają list graczy ani nagród.

`cooldown_ends_at`, `next_mob_spawns_at` i `state_updating_resumes_at` skarbca to bezwzględne wartości czasu gry w tickach. Zero oznacza brak terminu. Przekaż tę samą wartość `server_tick()` do `ticks_until` dla każdego terminu. Po upływie terminu funkcja zwraca zero. Sam termin nie pozwala przewidzieć pojawienia się moba ani wydania nagrody.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

Domyślna wartość `target_cooldown_length` przywoływacza to 36 000 ticków, a `required_player_range` to 14 bloków (1–128). Dla skarbca wartości `activation_range` i `deactivation_range` wynoszą domyślnie 4 i 4,5 bloku. Do `decode(state, bytes)` przekaż pasujące do siebie `BlockData` i pełny zapisany tag z tego samego ticka, do 1 MiB. Niezgodność typów daje `bad_argument`, a nieprawidłowe czasy lub zasięgi dają `bad_layout`.

### Ustawienia przywoływaczy {#spawner-settings}

Użyj `calcite.spawners`, aby edytować kopię danych. `SpawnerSettings.read` odczytuje zwykły przywoływacz stworzeń. `decode(bytes)` oczekuje pełnego zapisanego znacznika o identyfikatorze `minecraft:mob_spawner`. Opóźnienie `-1` oznacza ponowne losowanie. Zasięg wykrywania gracza równy `0` wyłącza aktywację, a wartość ujemna pomija sprawdzanie odległości.

`TrialSettings.read` osobno przechowuje warianty `normal` i `ominous`. `TrialConfig.Named` zachowuje klucz rejestru. `TrialConfig.Inline` zawiera reguły przywoływania i nagrody z przypisanymi wagami. `targets(additional_players)` zaokrągla w dół po uwzględnieniu każdego gracza poza pierwszym. Przykład przygotowuje zmianę tylko dla złowrogiego wariantu zapisanego bezpośrednio w bloku.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Podczas odczytu sprawdzane są typy pól, dzięki czemu możesz poprawić nietypowe zapisane wartości. `patch()` sprawdza i zwraca tylko pola, które różnią się od wartości z pierwszego odczytu. Bez zmian otrzymasz pusty znacznik złożony. Zmieniona lista zastępuje całą poprzednią listę i zachowuje dodatkowe pola wpisów, które przenosisz.

W tym samym wywołaniu zwrotnym użyj `block_entity_nbt_merge` na odczytanym bloku, aby dodać zmianę do kolejki. Wymagane są uprawnienia `world_write` i `console`. Serwer sprawdza blok i stosuje własne reguły zapisu. Po każdym scaleniu odczytaj blok ponownie, zanim wprowadzisz kolejne zmiany.

W obu rodzajach przywoływaczy zmiana `potentials` nie wpływa na już wylosowane stworzenie. Scalanie nie pozwala usuwać kluczy. Jeśli zastąpienie `next_spawn` w zwykłym przywoływaczu usunęłoby reguły, wyposażenie lub inne dane, `patch()` zwraca `bad_argument`. Zastąp `potentials` i ustaw `delay = -1`, aby przy aktywacji nastąpiło ponowne losowanie. `SpawnPotential.of` sprawdza składnię identyfikatora bez wyszukiwania stworzenia. W próbnym przywoływaczu czas odnowienia i zasięg wykrywania gracza są tylko do odczytu.

## Cofanie zmian {#restoring-changes}

Od wersji 1.5 API funkcja `world_restore(world, plan)` pozwala cofnąć grupę powiązanych zmian. Możesz na przykład przywrócić zniszczoną skrzynię i zebrać przedmioty, które z niej wypadły, również te podniesione już przez graczy. Serwer wykona plan tylko wtedy, gdy stan bloków, przedmiotów i slotów nadal odpowiada temu, czego oczekuje plan. W przeciwnym razie zgłosi konflikt i niczego nie zmieni.

Aby [przywrócić dane po sprawdzeniu stanu](inventories.md#inventory-recovery), połącz `Recovery.world` z `Recovery.set_block`, `Recovery.held` z `Recovery.set_held` lub `Recovery.entity` z `Recovery.invert_entity`. Przekaż całą migawkę. Serwer może odrzucić operację, jeśli cel nie został wczytany lub odwrócenie zmiany nie jest bezpieczne. Sprawdź `status` i `durability` w każdym potwierdzeniu zmiany bloku. Wiersze z różnych światów są zatwierdzane niezależnie.

Funkcja wymaga uprawnień `world_write` i `action_audit`. To drugie wymaga [zgody operatora](events.md#events-that-need-another-capability) przy ustawieniu `require-trusted-plugins=true`. Zarejestruj też funkcję obsługi zdarzenia `"world_restore_result"`, bo tylko w ten sposób otrzymasz wynik. Cofanie zmian rozpocznij w wywołaniu regionalnym, np. w poleceniu lub zadaniu. Nie możesz tego zrobić podczas obsługi [zdarzeń rejestrujących działania](events.md#blocks-items-and-inventories). Zapisz ich rekordy za pomocą `data_write` i na ich podstawie przygotuj plan później.

Plan to tag złożony NBT o następujących kluczach.

| Klucz | Zawartość |
| --- | --- |
| `key` | Opcjonalna wartość typu Long, zwracana wraz z wynikiem. |
| `flags` | Opcjonalne flagi `BlockUpdate` dla bloków, zapisane jako Int. Muszą zawierać `BLOCK_UPDATE_SUPPRESS_DROPS` i `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, aby z pojemnika zastępowanego przez plan nic nie wypadło. Domyślnie ustawione są też `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Bloki do ustawienia. Każdy wpis zawiera `pos` (trzy liczby całkowite), `expect` (oczekiwany stan w formacie pola `after` z rekordu zniszczenia bloku) i `state` (stan do ustawienia w formacie pola `before`). Opcjonalne pole `expect_entity` określa oczekiwany byt blokowy. Pomiń je, jeśli w tym miejscu nie powinno być bytu blokowego. Opcjonalne pole `entity` zastępuje dotychczasowe dane bytu blokowego. Pojemnik będzie więc zawierał tylko przedmioty podane w `Items`. Skarbiec zachowuje dotychczasowe `server_data`, jeśli w nowych danych nie ma tego pola. Jeśli pominiesz `entity`, byt blokowy pozostanie w stanie, jaki uzyska po ustawieniu bloku. |
| `items` | Leżące w świecie przedmioty do odebrania. Każdy wpis zawiera `uuid` (UUID bytu przedmiotu w postaci tekstu, jak w `spills` i rekordach podniesienia przedmiotu), `expect` (oczekiwany stos wraz z liczbą sztuk) oraz opcjonalnie `take` (liczbę sztuk do odebrania, od 1 do liczby sztuk w stosie, domyślnie cały stos). |
| `slots` | Sloty ekwipunku graczy do zmiany. Każdy wpis zawiera `player` (UUID w postaci tekstu) i `slot` (numer slotu w menu od 9 do 45 według numeracji z rekordów podniesienia przedmiotu). Opcjonalne pole `expect` określa oczekiwany stos. Pomiń je, jeśli slot ma być pusty przed zmianą. Opcjonalne pole `set` określa stos do wstawienia. Pomiń je, aby opróżnić slot. |

Plan może zawierać najwyżej 4096 wpisów bez powtórzeń. Host sprawdza plan w chwili wywołania i może zwrócić następujące błędy.

- `bad_argument`, jeśli plan jest pusty lub ma błędną strukturę, nie można odczytać stanu, stos jest nieprawidłowy, wartość `take` wykracza poza zakres, wpis slotu ma takie same wartości `set` i `expect` albo w `flags` brakuje którejś z wymaganych flag `BLOCK_UPDATE_SUPPRESS_DROPS` i `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Ten sam błąd oznacza też nieprawidłową zawartość pola `entity`. Każdy wpis w `Items` musi być stosem z unikatowym numerem `Slot` i liczbą sztuk wynoszącą co najmniej 1. Serwer odrzuca też byty, które same wypełniłyby się przedmiotami, czyli takie, które mają `LootTable` lub `ejecting_loot_table` albo komponent `container` lub `container_loot`, z prefiksem `minecraft:` lub bez niego.
- `conflict`, jeśli po wykonaniu planu jakiegoś przedmiotu byłoby więcej niż przedtem. Dla każdego rodzaju przedmiotu (identyfikatora i komponentów) serwer sumuje przyrost liczby sztuk w tagach `entity` względem `expect_entity` oraz w stosach `set` względem `expect`. Suma nie może przekroczyć liczby sztuk odebranych w ramach `items`. W `entity` liczą się stosy w polach `Items`, `Book`, `RecordItem` i `item`, a w skarbcu również w `server_data.items_to_eject`. Blok bez bytu blokowego nic nie wnosi do sumy. W tagu `expect_entity` serwer pomija pole `server_data`, jeśli brakuje go w `entity`, ponieważ skarbiec zachowuje wtedy swoje dane. Nie liczą się same bloki, ich składniki, np. `sherds` zdobionego garnka, ani przedmioty wewnątrz innych przedmiotów, np. zawartość shulkerowej skrzyni. Po zniszczeniu pojemnika odbierz więc zarówno sam pojemnik w postaci przedmiotu, jak i jego zawartość. Ta kontrola zapobiega powielaniu przedmiotów przy cofaniu zmian. Nie ogranicza tego, co możesz tworzyć za pomocą `world_write` w innych sytuacjach.
- `out_of_region` dla bloku poza regionem wywołania oraz `wrong_phase` i `stale_handle` w tych samych przypadkach co w `block_set`. Przedmioty mogą znajdować się w dowolnym miejscu w tym świecie, a sloty mogą należeć do dowolnego gracza obecnego na serwerze. Jeśli wtyczka nie subskrybuje zdarzenia `"world_restore_result"` lub w danym wywołaniu nie można go wygenerować, funkcja również zwraca `wrong_phase`.
- `budget_exceeded`, jeśli plan zawiera ponad 4096 wpisów, zajmuje ponad 1 MiB lub na wykonanie czeka już 256 operacji przywracania.

Serwer przystępuje do wykonania planu na początku następnego ticka. Przetwarza do 16 planów na tick w kolejności zgłoszeń. Łącznie dla wszystkich wtyczek może oczekiwać do 256 operacji, wliczając te przypadające na bieżący tick i te, których wyników jeszcze nie dostarczono. Serwer porównuje każdy wpis ze stanem świata.

- Dla bloku konflikt występuje, gdy jego chunk nie jest w pełni wczytany (`unloaded`), stan bloku lub byt blokowy odbiega od oczekiwań (`changed`), plan zawiera `entity`, ale docelowy `state` nie przewiduje bytu blokowego (`no_block_entity`), lub obszar chroniony przez inną wtyczkę nie pozwala na zmianę (`guarded`).
- Dla przedmiotu konflikt występuje, gdy w tym świecie nie ma leżącego przedmiotu o podanym UUID (`missing`), stos różni się od `expect` (`changed`) lub obszar chroniony przez inną wtyczkę nie pozwala na zmianę (`guarded`). Za brakujący uznaje się też przedmiot, który połączył się z innym stosem, trafił do leja lub zniknął po upływie czasu.
- Dla slotu konflikt występuje, gdy gracza nie ma na serwerze (`offline`) lub zawartość slotu różni się od `expect` (`changed`). Powtórzony UUID gracza daje `ambiguous`.

Jeśli wystąpi choć jeden konflikt, serwer niczego nie zmieni. W przeciwnym razie odbierze przedmioty, ustawi zawartość slotów, a następnie ustawi po kolei bloki, każdy wraz z jego `entity`. Dopiero po ustawieniu wszystkich bloków serwer powiadomi w tej samej kolejności sąsiadów tych bloków, dla których ustawiono flagę `BLOCK_UPDATE_NEIGHBORS`. Dzięki temu usunięcie jednego bloku nie zniszczy innego bloku z planu, np. podstawy tłoka po usunięciu jego głowicy. Aktualizacje kształtu nadal zachodzą przy ustawianiu każdego bloku. Jeśli plan usuwa blok i to, co na nim stoi, najpierw wymień to, co stoi na bloku. Zarówno przy powodzeniu, jak i w razie konfliktu każda funkcja wtyczki obsługująca `"world_restore_result"` otrzyma wynik dokładnie raz. Pole `record` zawiera poniższe dane. Jeśli w budżecie wtyczki zabraknie czasu na daną funkcję, otrzyma ona wynik o tick później.

| Klucz | Zawartość |
| --- | --- |
| `schema` | Wartość 1 typu Int. |
| `key` | Wartość `key` z planu, jeśli ją podano. |
| `tick`, `time` | Tick serwera i czas uniksowy w milisekundach. |
| `world` | Identyfikator wymiaru. Pole jest pomijane, jeśli świat został zamknięty. |
| `outcome` | `"applied"` lub `"conflict"`. |
| `status` | Od wersji 1.192 wartość `applied`, `partial`, `failed` lub `conflict`. Starsze pole `outcome` może mieć wartość `applied` nawet wtedy, gdy część wierszy nie została zastosowana. |
| `entries`, `failed_count`, `complete` | Łączna liczba wpisów i liczba wpisów, których nie zastosowano, obie typu Int. `complete` ma wartość Byte 1 tylko po pełnym sukcesie. |
| `conflicts` | Jeden tag złożony na konflikt. Zawiera `kind` (`"block"`, `"item"`, `"slot"` lub `"world"`), `index` (pozycję wpisu na liście w planie) i `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` lub `"guarded"`). Dla `changed` pole `found` zawiera zastany stan w postaci tekstu albo znaleziony byt blokowy, stos lub slot. Jeśli niczego nie znaleziono, jest to pusty tag złożony. Po zastosowaniu planu lista konfliktów jest pusta. |
| `op` | Po zastosowaniu planu zawiera numer działania w bieżącej sesji z tego samego licznika co `op` w rekordach działań. |
| `failed` | Po zastosowaniu planu zawiera po jednym tagu złożonym na każdy wpis, którego nie udało się zrealizować. Tag zawiera pola `kind` i `index` oraz pole `reason` o wartości `"failed"` lub `"not_applied"`. Może chodzić o przedmiot, dla którego nie udało się ustawić liczby sztuk, lub o blok, który po ustawieniu wszystkich bloków nie miał stanu `state`, np. TNT odpalone w chwili postawienia. Trafia tu też blok, jeśli nie udało się wczytać jego bytu blokowego z pola `entity` lub byt utracił przekazany stos, np. przypisany do nieistniejącego slotu pojemnika. Jeśli wszystkie wpisy udało się zrealizować, pole jest pomijane. Jeśli nie uda się odebrać przedmiotów, pominięte wiersze mają przyczynę `not_applied`. |
| `trimmed` | Bajt o wartości 1, gdy rekord przekroczyłby limit 1 MiB na zdarzenie. Serwer pomija wtedy pole `found` w każdym konflikcie. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Ochrona świata, rejestrowanie zmian i edycja terenu {#protect-log-and-edit-a-world}

Od wersji 1.11 API osobne funkcje służą do ochrony regionów, rejestrowania zmian i edycji dużych obszarów. Moduł `calcite.world_tools` udostępnia typy ułatwiające korzystanie z tych funkcji. Do odczytu zmian poproś o uprawnienie `action_audit`, a do pozostałych operacji o `world_write`. Bezpośrednio w API masz do dyspozycji funkcje `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview` i `world_copy`.

Funkcja `set_guards` zastępuje wszystkie obszary chronione przez tę wtyczkę w danym świecie. Serwer sam egzekwuje ochronę bez wywoływania wtyczki. Obejmuje ona wybuchy, ogień, płyny, tłoki, moby, wzrost roślin i pozostałe przyczyny zmian wymienione w opisie [`world_guards_set`](api/world.md#world_guards_set). Użyj `deny_from_outside`, aby zatrzymać na granicy wodę lub tłok działający z zewnątrz, a wewnątrz obszaru pozwolić im działać normalnie. Tam, gdzie obszary się pokrywają, obowiązuje reguła o najwyższym priorytecie spośród tych, które dotyczą danej przyczyny. Ochrona działa nadal po przeładowaniu wtyczki, a nawet po jej wyłączeniu z powodu błędu. Dlatego ustawiaj obszary ponownie tylko wtedy, gdy się zmienią. Serwer zapisuje je razem ze światem, więc po ponownym uruchomieniu obowiązują już od pierwszego ticka. Jeśli brakuje wtyczki, jej obszary pozostają zapisane do czasu jej powrotu. Gdy plik `data/calcite/guards.dat` w katalogu wymiaru jest uszkodzony, ochrona nie działa, dopóki wtyczka ponownie nie ustawi obszarów. Serwer zapisuje wtedy w dzienniku nazwę świata i zachowuje uszkodzony plik pod nazwą `guards.dat_old`.

Na tych samych obszarach można zabronić graczom niszczenia i stawiania bloków, otwierania pojemników, używania drzwi, zadawania obrażeń zwierzętom i wykonywania pozostałych czynności od `ACT_BREAK` do `ACT_WARP`. Funkcja `all_player_acts` obejmuje najczęstsze z nich. Pole `members` wskazuje, która z list przekazanych do `set_guards` obejmuje graczy uprawnionych do tych czynności. Pole `exempt` zawiera listę graczy zwolnionych z ograniczeń we wszystkich obszarach. Gracz, któremu odmówiono wykonania czynności, zobaczy komunikat `message` o długości do 65 535 bajtów. Za pomocą `corners` możesz ograniczyć obszar do wielokąta.

Możesz też zabronić wchodzenia na obszar (`ACT_ENTER`) i wychodzenia z niego (`ACT_LEAVE`), wyrzucania i podnoszenia przedmiotów oraz używania pereł Endu i owoców refrenusu. Flaga `all_commanded` pozwala zablokować zmiany wprowadzane przez polecenia i inne wtyczki. Własne obszary ochrony nigdy nie blokują wtyczki. Serwer zezwala też na polecenia i edycje wykonywane w imieniu członka danej grupy. Dotyczy to również dodawania, zmieniania i usuwania bytów, np. poleceniami `/summon` i `/kill`. Flaga `ACT_ARRIVE` blokuje pojawienie się na obszarze w wyniku teleportacji poleceniem, dołączenia do gry lub odrodzenia. Gracz, który miałby tam dołączyć do gry lub się odrodzić, trafia do punktu odrodzenia świata. Flagi `ACT_HEAL` i `ACT_HUNGER` wyłączają naturalną regenerację zdrowia i głód również dla członków grupy. Jeśli ustawisz pole `mobs`, reguły pojawiania się mobów obejmą tylko wskazane typy bytów. Gdy nadasz obszarowi `tag`, zdarzenie `"player_boxes_changed"` powiadomi wtyczkę o każdym wejściu gracza na obszar i wyjściu z niego, niezależnie od sposobu przekroczenia granicy. Jeśli chcesz samodzielnie rozstrzygać poszczególne przypadki, anuluj zdarzenie `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` lub [`"player_attack_entity"`](events.md).

Od wersji 1.40 API obszar może dotyczyć tylko wybranych rzeczy. Pole `types` zawiera nazwy bloków, typów bytów i przedmiotów lub ich tagi poprzedzone znakiem `#`, w tym pochodzące z wtyczek. Wszystkie reguły obszaru dotyczą wtedy tylko tych pozycji, a z `all_but` wszystkich pozostałych. O reszcie decydują obszary o niższym priorytecie. Dzięki temu na działce z zakazem budowania możesz pozwolić każdemu stawiać pochodnie. Wystarczy drugi obszar w tym samym miejscu, który `Guard.about` tworzy na podstawie pierwszego. Przy działaniu moba lub wybuchu liczy się byt, który je wywołał. Przy zmianach zachodzących w świecie liczy się blok, który rośnie, rozprzestrzenia się, obumiera lub topnieje, albo to, w co zmienia się dane miejsce. Gdy gracz buduje, umieszcza coś lub zmienia, liczy się przedmiot oraz blok lub byt i wystarczy, że jedno z nich jest w `types`. Jeśli przedmiot nie ma znaczenia, np. przy ustawianiu przekaźnika, obracaniu zawartości ramki lub siadaniu na poduszce, liczy się tylko blok lub byt. Tak samo jest przy niszczeniu, uderzaniu, otwieraniu i używaniu. Pusta lista nie dotyczy niczego. Funkcja `all_typed` zwraca przyczyny, które można podać w takim obszarze. Dla innej `set_guards` zwraca `bad_argument`. Nazwa, której serwer nie zna, nie dotyczy niczego, a zawartość tagu aktualizuje się po `/reload`.

Aby chronić moby wtyczki przed atakami graczy, użyj `types`. Tak jak w wersji 1.0 obszary bez `types` nadal chronią obiekty z cechą `pickable` przed bezpośrednimi uderzeniami i pociskami za pomocą `ACT_BREAK` i `ACT_PLACED_HURT`. Tagi i nazwy takie jak `:bat` działają tylko w `types`. Starsza lista `mobs` nadal przyjmuje identyfikatory typów bytów i dotyczy wyłącznie pojawiania się mobów. Do limitu 65 536 nazw na wywołanie liczą się tylko listy używane przez `types`, a każda wspólna lista liczy się raz.

Poniższa tabela pokazuje, jak odtworzyć niektóre flagi typowe dla wtyczek chroniących regiony.

| Flaga | Przyczyna | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

Serwer sprawdza w obszarze blok, który gracz niszczy lub stawia, wraz z jego drugą połową, ale nie to, co znika razem z nim. Obszar chroniący tabliczki, pochodnie lub tory pozwala wykopać blok, na którym się znajdują, przez co odpadną. Obszar chroniący niską trawę, śnieg lub wodę pozwala postawić blok w ich miejscu. Podaj więc również to, na czym stoją, lub anuluj `"block_break"` i `"block_place"`. Serwer nie sprawdza ponownie bloku, który inna wtyczka zmieniła podczas obsługi `"block_place"`. Podpalenie creepera to `ACT_USE_ENTITY` dotyczące creepera, więc `lighter` go nie zablokuje. Wyjątkiem są golemy i withery: jeśli obszar odmówi zmiany jednego bloku wzoru albo skrzyni, którą zostawia miedziany golem, nic nie powstanie i wszystkie bloki zostaną.

Włożenie przedmiotu do ramki i jego obrócenie to ta sama czynność, podobnie jak dosiadanie moba i karmienie go. Obszar, który nie pozwala rosnąć `#minecraft:logs`, pozostawi drzewo bez pnia, więc aby całkowicie zatrzymać wzrost, podaj sadzonkę. Za wybuchem łóżka lub kotwicy odrodzenia nie stoi żaden byt, więc zatrzyma go tylko obszar z `all_but` lub bez `types`.

Pole `joined` łączy obszary o tym samym numerze w jedno miejsce na potrzeby `deny_from_outside`. Woda, lawa i tłoki mogą działać między nimi, ale nadal nie z innych miejsc. Przydaje się to na działkach złożonych z kilku obszarów. Obszary innej wtyczki o tym samym numerze pozostają oddzielone od twoich.

Pole `message` zawiera zwykły tekst. Jeśli potrzebujesz kolorów, tłumaczeń lub tekstu po najechaniu kursorem, przekaż w `text` komponent, np. `try Text.parse("<red>This plot is taken").component(ctx)`. Komponent `translate` z polem `fallback` pokazuje każdemu graczowi tekst w jego języku, jeśli zawiera go paczka zasobów. Serwer wysyła komunikat przy każdym odrzuconym kliknięciu, więc niech będzie krótki. Jeśli `text` przekracza 64 KiB, `set_guards` zwraca `bad_argument`.

Funkcja `read_guards` zwraca obszary tej wtyczki w postaci przyjmowanej przez `set_guards`, zaczynając od najwyższego priorytetu. Pozwala sprawdzić, jakie obszary świat zachował po ponownym uruchomieniu. Przydaje się też wtyczce, która sama ich nie przechowuje. Zwraca obszary obowiązujące w danej chwili, więc nie uwzględnia tych ustawionych w tym samym wywołaniu. Za każdym razem odczytuje wszystkie obszary, dlatego nie wywołuj jej w każdym ticku.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Obszary nie rozróżniają rodzajów obrażeń. Robi to [`"entity_damage"`](events.md), więc w takim przypadku anuluj to zdarzenie. Poniższy przykład wyznacza działkę złożoną z dwóch obszarów i dwóch wyjątków.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

Po wywołaniu `watch_changes` serwer rejestruje każdą kolejną zmianę bloku w świecie. Rejestruje też zmiany slotów pojemników i danych bytów blokowych, chyba że parametr `data` ma wartość „fałsz”. Każdy wpis podaje przyczynę zmiany oraz, jeśli serwer zna te informacje, gracza lub byt, wtyczkę i blok, które ją wywołały. Dla polecenia wpis wskazuje gracza, który je wykonał. Generowanie świata nie jest rejestrowane. Jeśli włączysz `items`, serwer będzie też śledził losy każdego przedmiotu leżącego w świecie, od wyrzucenia lub wypadnięcia po podniesienie, połączenie z innym stosem lub zniknięcie. Każdy wpis zawiera UUID z `ItemIds.of`. Serwer przypisuje graczowi przedmioty, które ten wyrzucił, a także te, które wypadły z wydobytego przez niego bloku lub z moba zabitego przez niego w walce wręcz. Tylko wyrzucony przedmiot ma pole `thrower` w `ItemIds`. Wskazuje ono gracza lub moba, który go wyrzucił. Jeśli jako przyczynę wskazano gracza, ale pole `thrower` wskazuje kogoś innego, przedmiot wyrzucił za sprawą tego gracza mob, np. otuszek lub miedziany golem. Przejście przez portal jest rejestrowane jako zniknięcie przedmiotu w jednym świecie i utworzenie go w drugim. Oba wpisy mają przyczynę `CAUSE_PORTAL`, a informacja o tym, kto wyrzucił przedmiot, zostaje zachowana. Jeśli przedmiot przeniesiono do drugiego świata za pomocą polecenia lub wtyczki, serwer podaje jako przyczynę to polecenie lub tę wtyczkę. Po włączeniu `entities` serwer rejestruje też umieszczanie i znikanie ramek na przedmioty, obrazów, stojaków na zbroję, łodzi, wagoników i kryształów Endu wraz z danymi potrzebnymi do ich odtworzenia.

Od wersji 1.42 API parametr `held` włącza też rejestrowanie każdej zmiany slotu w ramce na przedmiot, stojaku na zbroję, łodzi ze skrzynią, wagoniku ze skrzynią lub lejem oraz skrzyni Endu gracza. Taką zmianę odczytasz za pomocą `HeldChange.of`. Zawiera ona UUID bytu lub właściciela skrzyni Endu, slot, stos przed zmianą i po niej oraz obrót przedmiotu w ramce. Parametr `held` włącza również `entities`, ponieważ byt umieszczony lub utracony wraz z przedmiotami daje jedną zmianę z całą zawartością w danych. Wczytanie lub wyładowanie chunka niczego nie zmienia. Gdy stos przechodzi między bytem a blokiem lub leżącym przedmiotem, zmiana bytu może nastąpić po tej drugiej. Zmiana skrzyni Endu ma pozycję jej właściciela w świecie, w którym się on znajduje. Serwer nie rejestruje zawartości osłów i innych zwierząt ze skrzyniami ani tego, co noszą moby. Starszy serwer odrzuca `held`, zwracając `bad_argument`.

Zanim przywrócisz taki stos, sprawdź, czy slot nadal zawiera to, co pozostawiła w nim zmiana, ponieważ żadne z poniższych wywołań tego nie robi.

- W ramce na przedmiot użyj `entity_nbt_merge` z polami `Item` i `ItemRotation`. Wartość `minecraft:air` w `Item` opróżnia ramkę.
- W łodzi ze skrzynią lub wagoniku użyj `entity_nbt_merge` z polem `Items`, które zastępuje całą listę. Pobierz listę za pomocą `entity_nbt_read` i zmień w niej odpowiedni slot.
- Jeśli byt już nie istnieje, użyj `Edit.add_entity` z danymi jego zmiany `CHANGE_ENTITY_GONE`, które zawierają wszystko, co przechowywał.
- W skrzyni Endu, gdy jej właściciel jest online, użyj `item replace entity <name> enderchest.<slot> with <item>` przez `command_run_console`.

Pobieraj strony za pomocą `read_changes`. Zapisz każdą stronę, zanim odczytasz następną od pozycji `next`, bo ten odczyt pozwala serwerowi usunąć wcześniejsze wpisy. Wartość `missed` różna od 0 oznacza, że wtyczka czytała zbyt wolno i tyle zmian przepadło. Wyjątkiem jest `MISSED_UNKNOWN`, które oznacza użycie numeru z poprzedniego dziennika i nie określa liczby utraconych zmian.

Każdy świat ma własny dziennik z własną numeracją. Serwer nie zapisuje go na dysku. Nowy dziennik powstaje przy każdym uruchomieniu serwera, w tym przy restarcie na gorąco, po ponownym wczytaniu świata oraz gdy wtyczka zaczyna obserwować świat, którego w danej chwili nie obserwuje żadna inna wtyczka. Jeśli podasz `next` z poprzedniego dziennika, otrzymasz stronę od najstarszej zachowanej zmiany z polem `missed` ustawionym na `MISSED_UNKNOWN`, nawet jeśli wtyczka zdążyła wszystko odczytać. Przeładowanie wtyczki nie rozpoczyna nowego dziennika. Podczas obsługi `"server_stopping"` nadal można odczytać dziennik, więc przeczytaj go tam do końca, a jeśli awaria nie może spowodować żadnej straty, także podczas obsługi `"tick_end"`. W `on_unload` nie można tego zrobić. Przy każdej stronie zapisz, czy pole `waiting` miało wartość 0. Po restarcie dowiesz się dzięki temu, czy wtyczka nadążała z odczytem. Serwer nie zachowuje dla żadnej wtyczki zmian, które zaszły po jej ostatnim odczycie, gdy gracze opuszczali grę, a serwer kończył pracę.

Obiekt `Edit` gromadzi bloki, a metoda `queue` rozkłada ich ustawianie na kolejne ticki i wczytuje potrzebne chunki. Każdy blok ustawiaj tylko raz, ponieważ serwer wykonuje części dużej edycji równolegle. Funkcja `read_edit` zwraca postęp operacji, a po jej zakończeniu również wiersze potrzebne do jej cofnięcia. Funkcja `queue_rows` stosuje te wiersze, pomijając bloki, które od tego czasu się zmieniły. Jeśli edycja ustawiła niektóre bloki dwukrotnie, a wiersze do jej cofnięcia zajmują więcej niż jedną stronę, dodawaj każdą stronę do kolejki dopiero po zakończeniu edycji z poprzedniej. W przeciwnym razie część tych bloków pozostanie bez zmian. Zatrzymanie serwera przerywa edycję bez możliwości jej wznowienia. Blok chroniony przez obszar innej wtyczki liczy się jako konflikt. Od wersji 1.31 API pole `refused` podaje liczbę takich konfliktów tylko przy `stream: true`, a w pozostałych przypadkach ma wartość zero. Dzięki `set_line` i `fill` każdy rząd bloków biegnący na wschód może zajmować tyle miejsca co pojedynczy blok. Funkcja `set_biome` ustawia biomy, a `add_entity` i `remove_entity` dodają i usuwają byty. Wszystkie te zmiany można cofnąć. Komórka z kilkoma biomami odzyskuje tylko biom z narożnika o najniższych współrzędnych. Jeśli edycja z możliwością cofnięcia nie może zapisać danych NBT bytu blokowego, pozostawia blok na miejscu i dolicza błąd do `failed`. Tylko przy `stream: true` pomija też blok lub byt i dolicza błąd, gdy wiersz cofania wraz z 64-bajtowym nagłówkiem strony przekroczyłby 1 MiB. Wiersze cofania nie obejmują tego, co zniszczy się obok edytowanych bloków, np. pochodni na usuniętej ścianie lub drugiej połowy drzwi. Aby takie elementy pozostały bez zmian, przekaż `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE`.

Funkcja `copy_area` kopiuje prostopadłościenny obszar o wielkości do 268 435 456 bloków, niezależnie od odległości. Kopiuje również dane bytów blokowych, a na żądanie także biomy i byty. Po zakończeniu operacji odczytaj wiersze za pomocą `read_edit`, a następnie wklej każdą stronę za pomocą `paste` z dowolnym przesunięciem. Jeśli chcesz najpierw obrócić lub przefiltrować dane, przejdź po wierszach za pomocą `rows_in`. Podczas edycji lub kopiowania w danym świecie obrazy i ramki na przedmioty nie odpadają nawet wtedy, gdy brakuje ściany, więc możesz je wkleić przed ścianą. Kopie, edycje i wiersze służące do cofania zmian jednej wtyczki mogą łącznie zajmować w danym świecie do 64 MiB. Gdy zabraknie miejsca, bieżąca operacja zatrzymuje się ze stanem `EDIT_STOPPED`, a z `stream: true` czeka na odczytanie jej wierszy. Przy `stream: true` kopiowanie zatrzymuje się przed wierszem, który wraz z 64-bajtowym nagłówkiem strony przekroczyłby 1 MiB. Sprawdzenie ochrony zajmuje znacznie mniej niż mikrosekundę niezależnie od liczby obszarów. Obserwowanie świata nieznacznie zwiększa koszt każdej zmiany bloku. W świecie, którego nie obserwuje żadna wtyczka, serwer niczego nie rejestruje.

Od wersji 1.186 API funkcja `preview_feature` próbuje umieścić element generatora, na przykład `minecraft:oak`, w podanym miejscu bez zmieniania świata. Działa też z elementami z paczek danych i wtyczek. Następnie odczytaj wiersze za pomocą `read_edit`. Zawierają bloki, które zostałyby ustawione. Umieść je za pomocą `queue_rows` albo przesuń lub obróć za pomocą `paste`. Respektują obszary chronione innych wtyczek i można je cofnąć jak każdą edycję. To samo ziarno daje te same wiersze, dopóki świat w tym miejscu się nie zmieni. Pole `failed` podaje liczbę encji, które dodałby element. Wiersze ich nie zawierają, podobnie jak ticków bloków i aktualizacji sąsiadów. Jeśli podgląd kończy się stanem `EDIT_STOPPED`, wartość -1 w `failed` oznacza, że taki element nie istnieje, a -2, że zawiódł w trakcie. Przy 0 lub więcej zabrakło miejsca i wiersze są niepełne. W jednym świecie mogą czekać 64 podglądy wtyczki.

Każdy wiersz z `rows_in` możesz zachować za pomocą `edit.row(row)` lub pominąć. Pomiń `ROW_ADD_ENTITY`, aby wykluczyć skopiowany byt. W rzędzie co najmniej pięciu bloków `edit.row(try row.block_span(3, 2))` zachowuje czwarty i piąty blok, licząc na wschód przed obrotem. Aby zastąpić czwarty, użyj `edit.row(try row.block_span(3, 1, some(stone)))`. Pojedynczy blok ma przesunięcie 0. Wynik zachowuje `expect` i pomija dane bytu bloku tylko wtedy, gdy zmienia się stan. Aby obrócić skrzynię i zachować jej zawartość, przywróć dane przez `data: row.data.copy()`.

Funkcja `tree_rows(bytes, origin)` z `calcite.world_tools` odczytuje po kolei wcześniejszy wynik `live_tree`, w tym powietrze. Podaj pozycję sadzonki jako `origin`, aby uzyskać współrzędne świata, lub pomiń ją, aby uzyskać przesunięcia. Wywołanie `live_tree` zmienia stan generatora liczb losowych świata. Odczyt wierszy pozostawia ten stan bez zmian. Wiersze zawierają tylko stany bloków, więc gniazdo pszczół będzie puste.

Aby przywrócić obszar do stanu z chwili wygenerowania, otwórz tymczasowy świat za pomocą `world_like`. Funkcja ta ustawia pole `like` w opisanych wyżej ustawieniach. Skopiuj z tymczasowego świata ten sam obszar za pomocą `copy_area`. Wklej wiersze do właściwego świata bez przesunięcia, po czym usuń tymczasowy świat za pomocą `world_delete`. Ta operacja wymaga uprawnienia `dynamic_worlds`.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

Ta wtyczka pokazuje, kto i co zabrał z łodzi ze skrzyniami, wagoników, ramek, stojaków i skrzyń Endu.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Przywracanie przedmiotów do pojemnika {#put-items-back-into-a-container}

Metoda `Edit.set_slot`, dostępna od wersji 1.33 API, ustawia jeden slot pojemnika niezależnie od odległości i nie zmienia pozostałych. W `expect` podaj to, co powinno się wtedy znajdować w slocie, lub `none`, jeśli zawartość nie ma znaczenia. Slot, którego ktoś w międzyczasie użył, pozostaje bez zmian i liczy się jako konflikt. Metoda `undo_slot` robi to na podstawie zmiany odczytanej przez `read_changes`. Przywraca poprzednią zawartość slotu, tekst tabliczki lub płytę w szafie grającej, jeśli nadal znajduje się tam to, co je zastąpiło.

- Stos podaj jako dane NBT bez slotu, w takiej postaci jak w zarejestrowanej zmianie. Puste dane oznaczają brak przedmiotu.
- Sloty mają numery bytu blokowego, więc każda połowa podwójnej skrzyni ma sloty od 0 do 26.
- Serwer odczytuje i zapisuje całą zawartość pojemnika, nawet gdy zmieniasz jeden slot. Dlatego każdy wiersz liczy się do `rate` jako jeden blok za każdy slot i jeden za każde 8 bajtów danych pojemnika. Tak samo liczy się skopiowanie lub ustawienie całego bloku z danymi albo bytu. Skrzynia pełna wypełnionych shulkerowych skrzyń może liczyć się jako ponad 10 000 bloków.
- Sam blok pozostaje bez zmian. Wyjątkiem są rzeźbiona biblioteczka, szafa grająca i pulpit, których stan pokazuje, czy coś się w nich znajduje.
- Jeśli łupy w pojemniku nie zostały jeszcze wylosowane, wszystkie jego sloty są konfliktami. Przedmiot, którego serwer nie może odczytać, slot nieistniejący w pojemniku i tabela łupów liczą się do `failed`, a dotychczasowa zawartość pozostaje. Skrzynię, której łupy już wylosowano, można więc ponownie opróżnić, ale nie można cofnąć losowania.
- Otwarte menu pokazuje nowy stos w tym samym ticku. Gracz, który wcześniej zabrał stos, zachowuje go, a edycja napotyka wtedy konflikt, więc nic się nie powiela.
- Wiersze potrzebne do cofnięcia takiej edycji odczytujesz i dodajesz do kolejki tak jak przy każdej innej.

Aby sprawdzić zmiany przed ich cofnięciem, wywołaj `row.slots()` dla każdego wiersza z `rows_in`. Każdy `SlotEdit` podaje numer slotu, stos do przywrócenia i oczekiwaną zawartość. Slot `-1` zawiera pozostałe dane encji bloku. Pusty `stack` opróżnia slot. W polu `expect` wartość `none` dopuszcza dowolną zawartość, a `some([])` wymaga pustego slotu. Wiersze innych typów zwracają pustą listę.

Zachowaj każdy wiersz cofania w całości, łącznie z opcjonalnym warunkiem dotyczącym bytu blokowego. `rows_in` oddziela ten warunek od `EditRow.data`. Przekaż wiersz do `Edit.row`, aby zachować obie części.

Polecenie `/guard_chests` włącza rejestrowanie, a `/give_back` cofa późniejsze przeniesienia. Slot, który zmienił się kilka razy, jest ustawiany tylko raz, ponieważ części dużej edycji działają równolegle.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Wtyczka prosi o uprawnienia `action_audit`, `commands`, `permissions` i `world_write`.

### Wklejanie kopii odbitej lub obróconej {#paste-a-copy-mirrored-or-turned}

Od wersji 1.34 API możesz przekazać do `paste` parametr `turn`, a serwer sam rozmieści wiersze. Najpierw wykona odbicie, potem obrót wokół bloku `about`, a na końcu przesunięcie o `by`. Wtyczka przekazuje każdą stronę w takiej postaci, w jakiej ją odczytała, niezależnie od zawartości.

- Pola `mirror` i `rotation` przyjmują te same wartości co [`blocks_transform`](#mirror-and-rotate-a-selection), w tym `BLOCK_MIRROR_UPSIDE_DOWN`, a bloki obracają się tak samo jak tam. Skrzynie zachowują przedmioty, a tabliczki tekst.
- Ramki na przedmioty i obrazy obracają się wraz ze ścianą, a pozostałe byty wraz ze swoimi pasażerami. Przy odwróceniu do góry nogami te pozostałe byty zachowują pionową pozycję i tę samą wysokość wewnątrz bloku.
- Odwołania do innych miejsc zapisane w danych, np. `hive_pos` pszczoły lub `exit_portal` bramy Endu, zachowują pierwotne współrzędne.
- `Turn {}` tylko przesuwa wiersze. Działa to szybciej niż `paste` bez tego parametru, ponieważ wtedy wtyczka sama przechodzi po każdym wierszu.
- Metoda `Turn.place` podaje, gdzie trafi dany blok. Dzięki niej wyznaczysz narożniki obszaru, który zajmie wklejona kopia.
- Biomy są zapisane w komórkach o boku 4 bloków. Pasują dokładnie, gdy narożnik obróconej komórki trafia w narożnik innej. W przeciwnym razie biom trafia do komórki, w której znajdzie się ten narożnik.
- Metoda `Edit.turn` działa tak samo na wiersze dodane do `Edit` po jej wywołaniu. Oczekiwany stan jest porównywany w podanej postaci, bez obracania.
- Jeśli edycja umieściłaby jakiś blok powyżej lub poniżej świata, serwer odrzuca ją w całości, zwracając `bad_argument`.

Polecenie `/copy_house` kopiuje obszar, a `/paste_house` wstawia go z obrotem o 90° tak, aby jego narożnik znalazł się we wskazanym miejscu.

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Wtyczka prosi o uprawnienia `commands`, `permissions`, `persistence` i `world_write`.

### Zastępowanie i mieszanie bloków na dużym obszarze {#replace-and-mix-blocks-in-a-large-area}

Metoda `Edit.fill_box`, dostępna od wersji 1.32 API, tworzy jeden wiersz edycji niezależnie od wielkości obszaru. Wtyczka wykonuje więc tyle samo pracy przy dziesięciu blokach co przy dziesięciu milionach. Metoda `states` wskazuje bloki, które można zastąpić, a `mix` bloki, które mają się tam znaleźć. Serwer wybiera jeden z nich osobno dla każdego miejsca.

- Metoda `states` przyjmuje zakresy identyfikatorów stanów. Funkcja `states_of` zwraca zakres dla danego bloku niezależnie od jego ustawienia. Z `except: true` zestaw obejmuje wszystkie stany oprócz podanych.
- Bloki spoza zestawu pozostają bez zmian i nie są konfliktami. Wszystkie edycje w świecie zmieniają łącznie do 65 536 bloków na tick, a każde osiem bloków, które edycja pozostawia bez zmian, liczy się jak jeden z nich, także w jej `rate`. Obszar 100 × 100 × 100 bloków zajmuje co najmniej 16 ticków, jeśli zmienia się cały, i 2, jeśli nic się nie zmienia.
- Metoda `mix` przyjmuje stany wraz z ich wagami. Ta sama mieszanka i to samo ziarno dają w danym miejscu zawsze ten sam blok, więc obszar możesz wypełniać po części lub ponownie.
- Wyniki `states` i `mix` działają tylko w obiekcie `Edit`, na którym wywołano te metody, dla bloków, rzędów i obszarów dodanych później. Jedna edycja może zawierać najwyżej 64 zestawy i 64 mieszanki.
- Jeden wiersz może obejmować najwyżej 268 435 456 bloków. Większy obszar metoda `fill_box` dzieli na części.
- Dane do cofnięcia mieszanki zajmują około 24 bajtów na blok, więc przy ponad 2,8 miliona bloków osiągną limit 64 MiB. Dodaj wtedy edycję do kolejki z `stream: true` i odczytuj wiersze w trakcie jej działania, jak pokazano poniżej, albo użyj `undo: false`.

Polecenie `/weather_walls` zamienia kamień na danym obszarze w mieszankę, która wygląda na starą, i pozostawia resztę bez zmian.

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Wtyczka prosi o uprawnienia `commands`, `permissions` i `world_write`.

### Cofanie edycji po awarii {#keep-an-edits-undo-through-a-crash}

Jeśli odczytujesz wiersze dopiero po zakończeniu edycji, a serwer wcześniej się zatrzyma lub ulegnie awarii, wiersze przepadną, a zmienione już bloki pozostaną. Od wersji 1.31 API możesz dodać edycję do kolejki z `stream: true`. Funkcja `read_edit` zwraca wtedy wiersze już w trakcie edycji. Odczytuj je w każdym ticku i w tym samym wywołaniu zapisuj każdą stronę za pomocą `save_rows`. Bloki zmieniają się przed uruchomieniem `@every` i `tick_start`, a dziennik ratunkowy zapisuje bloki i rekordy z danego ticka razem. Dlatego po nagłym przerwaniu pracy serwera odzyskasz albo jedno i drugie, albo żadne z nich. Zwykłe zatrzymanie serwera również zapisuje oba rodzaje danych.

- Wiersze przekazywane na bieżąco mają kolejność, w jakiej zmieniały się bloki. Cofanie zacznij od ostatniej strony. Odwróć każdą stronę za pomocą `last_first` i dodaj ją do kolejki dopiero po zakończeniu poprzedniej edycji.
- Odczyt od pozycji `next` informuje serwer, że masz już wcześniejsze wiersze, więc serwer je usuwa. Zwalnia to zajmowaną przez nie część limitu 64 MiB, dzięki czemu dane do cofnięcia edycji mogą mieć dowolny rozmiar. Wiersze, z którymi edycja trafiła do kolejki, liczą się do limitu, dopóki nie zostaną wykonane. Odczyt od pozycji wcześniejszej niż pierwszy zachowany wiersz nie zwraca żadnych wierszy, a `next` wskazuje wtedy pierwszy z zachowanych.
- Wiersze, których wtyczka nie zapisała, przepadają przy awarii serwera. To samo dotyczy wierszy z ostatniego ticka, jeśli wywołanie wtyczki w tym ticku się nie powiodło, zostało pominięte lub zostało przerwane, bo [skończył się jego czas](capabilities-and-budgets.md). Przed zatrzymaniem serwera ostatnie wiersze można odczytać i zapisać podczas obsługi `"server_stopping"`.
- Jeśli wtyczka nie nadąża i 64 MiB są pełne, edycja czeka, aż odczyta ona kolejne wiersze, i zatrzymuje się po 1200 tickach bez miejsca. Zatrzymuje się od razu, jeśli wtyczce nie zostały żadne strumieniowane wiersze do odczytania, oraz po wyłączeniu wtyczki. Dopóki w świecie trwa strumieniowana edycja lub kopia wtyczki, te dodane przez nią później czekają, gdy zostawiają mniej niż 32 MiB wolnego miejsca. Dzięki temu można je odczytywać po kolei.
- Odczyt i zapis strony zużywają czas wtyczki, czyli 10 ms na tick, chyba że właściciel serwera przyzna jej więcej. Wtyczka, która przekroczy ten czas pięć razy w ciągu minuty, zostaje wyłączona, a jej edycje z `stream: true` zatrzymują się w miejscu, do którego dotarły. Każdy blok różniący się od sąsiednich zajmuje osobny wiersz, więc przy takiej edycji ustaw `rate` na najwyżej 8 192.
- Edycja z `stream: true` czeka, gdy serwer jest wstrzymany z powodu braku graczy, ponieważ nie działa wtedy żadna wtyczka.
- Kolejność obu zapisów gwarantuje dziennik ratunkowy, który jest domyślnie włączony. Przy `rescue-journal=false` po awarii mogą pozostać zmienione bloki bez odpowiadających im wierszy.
- Wszystkie rekordy świata znajdują się w jednym pliku, który serwer zapisuje od nowa po każdej zmianie. Jeśli wiersze zajmują więcej niż kilka MiB, zapisuj każdą stronę także do [pliku](async-io.md), po jednej naraz. Funkcję `forget_rows` wywołuj dopiero wtedy, gdy `@io` potwierdzi zapis, nigdy wcześniej.

Numer edycji jest ważny tylko do zatrzymania serwera. Przechowuj go w rekordzie `@session`, a dane potrzebne do cofnięcia edycji w rekordach zapisywanych na dysku.

Polecenie `/pave` układa podłogę i zachowuje to, co było w jej miejscu, a `/unpave` przywraca poprzedni stan, również po awarii w trakcie `/pave`.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Wtyczka prosi o uprawnienia `commands`, `permissions`, `persistence` i `world_write`.

## Chunki {#chunks}

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Zwraca stany bloków i biomy całej sekcji w postaci struktury `ChunkSection`. | `bad_argument`, jeśli współrzędna chunka wykracza poza zakres od -134217728 do 134217727 albo sekcja leży nad światem lub pod nim. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Zastępuje całą sekcję, ponownie oblicza jej oświetlenie i wysyła ją do klientów. Wymaga uprawnienia `world_write`. | `bad_argument`, jeśli współrzędna chunka wykracza poza zakres od -134217728 do 134217727, sekcja leży nad światem lub pod nim albo numer stanu bloku lub biomu nie istnieje. `bad_layout`, jeśli `states` lub `biomes` ma niewłaściwą długość albo `reserved` jest różne od 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Zwraca uchwyt chunka na podstawie współrzędnych w siatce chunków. Pozwala on uzyskać dostęp do danych NBT, [rekordów](data-and-config.md#owners-and-lifetimes) i zadań chunka. | `bad_argument`, jeśli współrzędna chunka wykracza poza zakres od -134217728 do 134217727. `out_of_region`, `not_found`. `budget_exceeded`, jeśli serwerowi zabrakło wolnych uchwytów chunków. |
| `chunk_nbt_read(chunk)` | Umieszcza dane NBT chunka w formacie zapisu Anvil w buforze tymczasowym do odczytu przez `scratch_read`. | `out_of_region`, `not_found`. `stale_handle`, jeśli uchwyt chunka stracił ważność. `budget_exceeded`, jeśli jest za dużo buforów tymczasowych. |
| `chunk_structure_starts(chunk)` | Struktury z indeksu rozpoczynające się w tym chunku. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` po przekroczeniu 65536 bajtów. |

Zaimportuj `ChunkStarts` z `calcite.structure_starts`. Przekaż uchwyt z `chunk_at` lub bieżącego zdarzenia `"chunk_load"` do `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. Migawka zawiera współrzędne chunka `chunk_x` i `chunk_z` oraz listę `starts` w kolejności zapisu. Każdy początek ma identyfikator `structure`, liczbę odwołań `references`, granice `bounds` wraz z krawędziami i pole `pieces` typu `List<StartPiece>`. Każda część ma pole `kind`, puste w razie braku typu, oraz granice `bounds` w postaci `BlockBox` obejmującej obie krawędzie. Wywołanie pomija początki bez obwiedni, nie ładuje chunków i nie podąża za odwołaniami. Części mogą sięgać do innych chunków. Sam indeks nie wskazuje, które bloki zostały umieszczone.

Przy zapisie `ChunkSection` każdy blok otrzymuje stan z własnego wpisu w `states`. Każdy z 64 wpisów w `biomes` podaje biom z narożnika komórki 4×4×4 o najniższych współrzędnych X, Y i Z. `/fillbiome` może zmienić pojedynczy blok, przez co w jednej komórce znajdzie się kilka biomów. Zapis sekcji lub zmiana biomu z kolejki wypełnia całą komórkę tylko wtedy, gdy zmienia się wartość w tym narożniku. W komórkach niezmienionych lub chronionych każdy blok zachowuje swój biom. Wiersz służący do cofnięcia zmiany z kolejki zachowuje tylko poprzednią wartość z narożnika i nie odtworzy układu różnych biomów.

Dostęp do danych bytów blokowych i chunków wymaga zwykłego wywołania regionalnego i w pełni wczytanego chunka w danym regionie. Zmiany wchodzą w życie dopiero po pomyślnym zakończeniu wywołania. Odczyty zwracają zatwierdzone dane. Uchwyt zwrócony przez `chunk_at` możesz zachować między wywołaniami. Uchwyt przekazany w zdarzeniu dotyczącym chunka jest ważny tylko w trakcie obsługi tego zdarzenia. Przy każdym odczycie serwer sprawdza, czy chunk jest nadal w pełni wczytany w regionie wywołania. Odczytaj nieskompresowane dane NBT w formacie Anvil za pomocą `scratch_read`, a następnie zwolnij bufor za pomocą `scratch_free`.

W wywołaniu regionu lub `whole_world` moduł `calcite.chunk_view.ChunkView` zachowuje kopię wczytanego chunka. Aby odczytać jedną sekcję, użyj `ChunkView.section(ctx, world, cx, sy, cz)`, gdzie `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` odczytuje kolejno wszystkie sekcje. Żadne z tych wywołań nie wczytuje terenu. Błąd odczytu przerywa kopiowanie.

`state(x, y, z)` i `biome(x, y, z)` przyjmują lokalne współrzędne X i Z od 0 do 15 oraz współrzędną Y świata. Poza zakresem kopii zwracają `none`. `section_non_air(sy)` zlicza w sekcji bloki inne niż powietrze. `contains_state` i `contains_biome` przeszukują kopię. Te zapytania nie odczytują ponownie danych świata.

Aby pobrać wysokości kolumn, przekaż `some(HEIGHTMAP_WORLD_SURFACE)` jako ostatni argument `capture`. Wymaga to 256 dodatkowych odczytów. `top_y(x, z)` zwraca współrzędną Y tuż nad najwyższym pasującym blokiem lub `none`, jeśli nie ma mapy wysokości albo kolumna leży poza chunkiem.

## Więcej o blokach, chunkach i światach {#more-about-blocks-chunks-and-worlds}

Od API 1.193. Dokumentacja każdego wywołania podaje, co przyjmuje, co zwraca i jakie błędy zgłasza.

| Wywołanie | Działanie |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Wszystkie bloki z ich stanami i właściwościami, do jednorazowego odczytania: dzięki temu wtyczka może sama pracować z numerami stanów. |
| [`block_facts()`](api/id.md#block_facts) | Właściwości każdego stanu bloku, niezależnie od miejsca, do jednorazowego odczytania. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | Biom, światło, sygnały redstone i klimat bloku oraz to, czy dany stan mógłby się tam utrzymać. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | Obrys stanu bloku, taki jaki widzi patrzący na niego gracz. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | Co upuściłby blok po zniszczeniu, bez niszczenia go. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Robi coś z blokiem tak, jak robi to gra, na końcu kroku, który spowodował wywołanie, w kolejności z blokami ustawianymi przez wywołanie. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Robi to, co zrobiłoby ustawienie bloku, który już tam jest, bez ustawiania go: powiadamia sąsiadów, klientów lub jednych i drugich. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | Co element terenu, np. drzewo, ustawiłby w danym miejscu, bez ustawiania go. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | Co struktura utworzona w danym miejscu ustawiłaby w jednym chunku, bez ustawiania tego. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | Co daje tabela łupów, losowana z generatora wtyczki, bez umieszczania tego gdziekolwiek. |
| [`template_read(name)`](api/world.md#template_read) | Odczytuje szablon struktury w postaci z jego pliku: z paczek danych lub z folderu `generated` świata. |
| [`template_look(world, template)`](api/world.md#template_look) | Co szablon struktury ustawiłby w danym miejscu, bez ustawiania tego. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | Fragment starszego świata, np. stan bloku lub byt, w postaci zapisywanej przez obecną wersję. |
| [`map_look(map, part)`](api/world.md#map_look) | Odczytuje jedną część mapy. |
| [`map_change(act)`](api/world.md#map_change) | Natychmiast tworzy lub zmienia mapę. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Odczytuje jedną część obecnego stanu chunku, bez wczytywania go. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Bloki, biomy lub światło całego wczytanego chunku w jednym wywołaniu. |
| [`world_look(world, part)`](api/world.md#world_look) | Odczytuje jedną część wczytanego świata, z uwzględnieniem tego, co zrobiły z nim to wywołanie i wcześniejsze. |
| [`world_change(world, act)`](api/world.md#world_change) | Po udanym wywołaniu zmienia na barierze ticka właściwość wczytanego świata. |

## Odbicie lustrzane i obracanie zaznaczenia {#mirror-and-rotate-a-selection}

Funkcja `blocks_transform(box, states, mirror, rotation)` przyjmuje bajty zwrócone przez `blocks_read` dla danego obszaru, wykonuje odbicie lustrzane, a potem obrót i zwraca bajty gotowe do przekazania do `blocks_write`. Schody, drzwi i podobne bloki obracają się wraz z całym obszarem, tak jak w strukturach standardowego Minecrafta. Sama funkcja nie zmienia żadnych bloków. Dane nie zawierają bytów blokowych ani innych bytów, więc skopiowana skrzynia będzie pusta.

- Parametr `mirror` przyjmuje wartość `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` lub `BLOCK_MIRROR_FRONT_BACK`, a `rotation` wartość `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` lub `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` odwraca obszar do góry nogami, a `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` i `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` dodatkowo wykonują odbicie w poziomie. Wraz z obszarem odwracają się płyty, schody, klapy, drzwi i wysokie rośliny, nacieki, dzwony, latarnie, wytwarzacze, bloki konstrukcyjne, przyciski, dźwignie i kamienie szlifierskie oraz wszystko, co jest skierowane w górę lub w dół. To samo dotyczy górnych i dolnych ścian bloków grzybów, łodyg refrenusu i bloków takich jak świecący porost. Blok bez takiego stanu, np. tory, pnącza, pochodnia lub lej, zachowuje swój stan. Jeśli blok nie może pozostać w nowym miejscu, a zapisujesz go z aktualizacjami bloków, zniszczy się jak zwykle. Te trzy wartości są dostępne od wersji 1.34 API. Starszy serwer zwraca dla nich `bad_argument`.
- Liczą się tylko wymiary obszaru `box`. Może on zawierać do 4096 bloków. Obrót o 90° zamienia miejscami wymiary wzdłuż osi X i Z, więc w obszarze docelowym również musisz je zamienić.
- Funkcja zwraca `bad_argument` dla nieprawidłowego obszaru, liczby bajtów, stanu bloku, odbicia lub obrotu, a `wrong_phase` poza wywołaniem regionalnym.

Polecenie `/turned` kopiuje obszar 5 × 5 × 5 bloków wokół gracza w miejsce oddalone o 8 bloków na wschód i obraca kopię o 90°.

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Dźwięki i cząsteczki {#sounds-and-particles}

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Odtwarza dźwięk graczom w standardowym zasięgu danego zdarzenia dźwiękowego w grze. Zwykła głośność i wysokość dźwięku mają wartość 1. | `bad_argument`, jeśli głośność lub wysokość dźwięku jest ujemna albo nie jest liczbą skończoną lub jeśli pozycja leży poza światem. `bad_handle`, jeśli uchwyt nie wskazuje na zdarzenie dźwiękowe. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Wyświetla cząsteczki graczom w promieniu 32 bloków. | `bad_argument` dla ujemnej liczby cząsteczek, ujemnej prędkości lub pozycji poza światem. `bad_handle`, jeśli uchwyt nie wskazuje na typ cząsteczki. `out_of_region`. `unsupported` dla cząsteczki wymagającej opcji. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Wyświetla cząsteczkę z podanymi opcjami graczom w promieniu 32 bloków lub jednemu graczowi `player`. Jeśli ustawisz `PARTICLE_FLAG_FORCE` w `flags`, zobaczą ją gracze w odległości do 512 bloków, również ci, którzy ograniczyli liczbę wyświetlanych cząsteczek, tak jak przy `/particle` z opcją `force`. Bez tej flagi klient nie pokazuje cząsteczek oddalonych o ponad 32 bloki. | `bad_argument` dla typu lub opcji nierozpoznawanych przez standardowy Minecraft, przedmiotu, którego nie można wysłać, cząsteczki o rozmiarze ponad 1 MiB, nieznanej flagi, ujemnej liczby cząsteczek lub prędkości, pozycji poza światem lub gdy `world` nie jest światem gracza `player`. `bad_layout` dla uszkodzonych danych NBT. `out_of_region` również wtedy, gdy `player` jest w innym regionie lub świecie. `stale_handle`, jeśli gracz `player` opuścił serwer lub zginął. `unsupported` dla typu cząsteczki zarejestrowanego przez wtyczkę. |

Funkcje `player_play_sound(player, sound, at, volume, pitch)` i `player_particles(player, particle, at, spread, count, speed)` wysyłają dźwięk lub cząsteczki jednemu graczowi niezależnie od jego odległości od wskazanego punktu i zwracają te same błędy. Podana pozycja odnosi się do świata gracza.

Opcje przyjmują cząsteczki `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` oraz cztery warianty `geyser`. Może je wyświetlać tylko `particle_show`. Parametr `particle` to tag złożony NBT zawierający pole `type` oraz opcje o takich samych nazwach jak w poleceniu `/particle`. Do tworzenia tego tagu służy `calcite.kit.Particle`.

| Metoda | Cząsteczka |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Pył o kolorze `0xRRGGBB` w skali od 0,01 do 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Pył stopniowo zmieniający kolor z jednego na drugi. |
| `Particle.block(state, name: "minecraft:block")` | Odłamki bloku. Stan bloku podaj w postaci zwracanej przez `block_state_name`. Parametr `name` pozwala wybrać inny rodzaj cząsteczki tworzonej z bloku. |
| `Particle.item(stack)` | Fragmenty przedmiotu przekazanego w postaci zwracanej przez `item_make`. |
| `Particle.of(name)` | Dowolny typ cząsteczki. Opcje ustawisz za pomocą `set(option, value)`. |

W tym przykładzie wszyscy gracze w pobliżu widzą pomarańczowy pył wokół gracza, który wykonał polecenie.

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

Funkcja `particle_show` jest dostępna od wersji 1.18 API. Starszy serwer nadal wczyta wtyczkę natywną lub WASM, ale wywołanie zwróci `unsupported` i niczego nie wyświetli. Ten sam błąd `unsupported` występuje dla własnego typu cząsteczki wtyczki, więc najpierw sprawdź, czy `ctx.abi_version()` zwraca co najmniej `0x10012`, czyli wersję 1.18.

Zobacz też dokumentację [world](api/world.md) i [block](api/block.md).
