---
title: Wywoływanie funkcji hosta
description: Jak zapisywać komunikaty w dzienniku, obsługiwać dane wejściowe i wyjściowe wywołania oraz korzystać z czasu gry, wartości losowych, identyfikatorów z przestrzenią nazw i tekstu.
---

# Wywoływanie funkcji hosta

Każdy kontekst udostępnia tylko funkcje dozwolone w jego zakresie. W tabelach znajdziesz informacje o tym, w których zakresach dana funkcja jest niedostępna i kiedy może zwrócić błąd w obsługiwanym zakresie. Funkcje wywołujesz jako metody kontekstu o tych samych nazwach, np. `ctx.server_tick()` i `ctx.id_resolve(...)`.

## Przykład {#example}

Raz na minutę instancja globalna zapisuje w dzienniku czas gry i liczbę graczy na serwerze. Następnie losuje jednego z nich, korzystając ze strumienia liczb losowych przypisanego do wtyczki.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

Funkcja `random_u64` odczytuje wartości ze strumienia, dla którego host wyznacza ziarno w sposób deterministyczny. Dzięki temu przy odtwarzaniu z opcją `--replay` wylosowany zostanie ten sam gracz. Do wszystkiego, co wpływa na przebieg gry, używaj tej funkcji zamiast systemowego generatora liczb losowych.

## Podstawowe funkcje {#core}

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `abi_version` | Wersja ABI hosta w postaci `major << 16 \| minor`. | |
| `has_feature` | Czy host oferuje daną możliwość, np. `FEATURE_ASYNC_IO`. | |
| `has_capability` | Czy wtyczka otrzymała dane uprawnienie, np. `CAP_FILES`. | |
| `plugin_limits` | Ile pamięci może zająć wtyczka i jaką część stosu może wykorzystać jedno wywołanie. Obie wartości są wyrażone w bajtach. Dla wtyczki natywnej wartość dotycząca stosu wynosi 0. | |
| `late_mark` | Sprawia, że serwer oznacza liczbę w pamięci wtyczki, gdy wywołanie zużyje swój czas, aby wtyczka mogła sama je zakończyć. Dla wtyczek WebAssembly napisanych dla Paper z uprawnieniem `hold_tick`. | `unsupported` dla każdej innej wtyczki. |
| `last_error` | Opis przyczyny ostatniego nieudanego wywołania w tej procedurze obsługi lub pusty ciąg znaków. | |
| `log` | Zapisuje w dzienniku serwera wiersz z identyfikatorem wtyczki na poziomie określonym przez `LOG_LEVEL_*`. | `budget_exceeded` po przekroczeniu 128 wierszy lub 64 KiB w jednej procedurze obsługi. |
| `console_send` | Zapisuje wiadomość w konsoli bez zmian, razem z kolorami i bez identyfikatora wtyczki. Plik dziennika zawiera jej tekst. Aby odpowiedzieć na polecenie, użyj `command_reply`. | Tak jak `log` oraz `bad_argument`, jeśli nie jest to komponent tekstowy. |
| `plugin_id` | Identyfikator wtyczki z pliku `plugin.toml`. | |
| `invocation_input` | Bajty przekazane przez hosta do tego wywołania. Kod wygenerowany przez atrybuty odczytuje je za ciebie. | |
| `invocation_output` | Ustawia wynik wywołania, np. odpowiedź na żądanie skierowane do dostawcy. Kod wygenerowany przez atrybuty ustawia go za ciebie. | |
| `scratch_read` | Fragment jedynego bufora roboczego wtyczki. Zawiera on tablicę celów wywołań, którą SDK udostępnia podczas wczytywania wtyczki. Bufor służy tylko do odczytu i istnieje do chwili usunięcia wtyczki z pamięci. Dane z niego odczytuje SDK. | `bad_handle` w przypadku każdego innego bufora. |
| `scratch_free` | Zwalnia bufor roboczy przed zakończeniem procedury obsługi. | |
| `take_result` | Wynik, który nie zmieścił się w buforze przekazanym do wywołania. SDK wywołuje tę funkcję i powiększa bufor. | `not_found`, jeśli nie zachowano żadnego wyniku. |

## Czas i wartości losowe {#time-and-randomness}

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `server_tick` | Liczba ticków od utworzenia świata, czyli czas gry w podstawowej wersji Minecrafta. | `unsupported` w wątkach roboczych generujących świat. |
| `server_now_millis` | Liczba milisekund od początku epoki Uniksa. Serwer odczytuje ją i zapisuje raz, na początku ticka, więc każde wywołanie w tym ticku zwraca ten sam czas. Funkcja niedostępna podczas generowania świata. | |
| `server_time_zone` | Nazwa strefy czasowej komputera, na którym działa serwer, według bazy tz, np. `Europe/Oslo`. `UTC`, jeśli komputer jej nie podaje. | |
| `server_players` | Rekord `PlayerInfo` dla każdego gracza obecnego na serwerze na początku ticka. Rekordy mają stałą kolejność. Funkcja niedostępna podczas generowania świata. | `wrong_phase`, gdy host nie ma jeszcze listy graczy, np. podczas wczytywania wtyczki. |
| `server_broadcast` | Dodaje do kolejki wiadomość systemową do wszystkich graczy online lub tylko tych ze wskazanym uprawnieniem. Konsola domyślnie otrzymuje kopię. Dostępne w zakresach region, global i server. | `bad_argument`, jeśli bajty nie reprezentują komponentu tekstowego, wiadomość przekracza 1 MiB lub podano nieprawidłowy węzeł uprawnień. `budget_exceeded`, gdy wywołanie wyczerpie bajty efektów. `denied` podczas obsługi `plugin_broadcast`, również w wywołanych wtedy usługach. |
| `server_protocol` | Wersja protokołu używanego przez serwer. | |
| `server_game_version` | Wersja Minecrafta, np. `26.4.1`. | |
| `server_build` | Odczytaj kanał wydania serwera, wersje i dostępne dane kompilacji. | |
| `server_plugins` | Włączone wtyczki w kolejności ładowania, po jednej parze `id version` w wierszu, bez metadanych kompilacji. Poza generowaniem świata. Wymaga `messaging`. | `budget_exceeded` powyżej 1 MiB. |
| `server_data_version` | Numer, jaki gra nadaje formatowi zapisywanych danych. Rośnie z każdą wersją: 5141 dla 26.4.1. | |
| `server_data_packs` | Paczki danych znalezione przez serwer wraz z informacją, które są włączone, jako NBT. Z `refresh` najpierw ponownie ich szuka, co jest możliwe tylko w zakresie serwera. | `wrong_scope` dla `refresh` w innym zakresie, `wrong_phase`, dopóki serwer nie jest na to gotowy. |
| `plugin_description` | Odczytuje zadeklarowaną wersję API, nazwę wyświetlaną i zależności za pomocą `messaging`. | Nieprawidłowy identyfikator daje `bad_argument`. Brak wtyczki lub jej wyłączenie daje `not_found`. |
| `random_u64` | 64 bity z własnego strumienia liczb losowych wtyczki w danym regionie, w instancji globalnej lub na danym etapie generowania chunka. Funkcja niedostępna w zakresie sieciowym. | |
| `random_bytes` | `len` bajtów z tego samego strumienia. Funkcja niedostępna w zakresie sieciowym. | `bad_argument` przy żądaniu więcej niż 65 536 bajtów. |

`PluginList` z `calcite.plugins` odczytuje stan w chwili wywołania. `entries` zachowuje kolejność, `enabled` sprawdza dokładny identyfikator, a `version` zwraca `none`, gdy wtyczki nie ma. W `on_load` własny identyfikator z `plugin_id` nie ma jeszcze wersji lub przy przeładowaniu wskazuje poprzednią. Jeśli wymiana się nie uda, poprzednia wersja pozostaje aktywna. Odczytaj listę ponownie po `plugin_enabled` lub `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` ustala kolejność ładowania obecnych i zgodnych wtyczek. Wtyczka na liście nie musi udostępniać usługi. Sprawdź wersje za pomocą `plugin_services`. Gdy chcesz użyć usługi, pobierz jej uchwyt przez `service_lookup`.

`PluginDescription.lookup` zwraca migawkę. `reloadable` pochodzi z manifestu. Zależność może być nieobecna, mieć niezgodną wersję lub pasować. Zgodność nie daje uchwytu do usługi. Po zmianie wtyczki odczytaj opis ponownie. W `on_load` wtyczka widzi jeszcze swój poprzedni opis, a przy pierwszym wczytaniu żadnego. Późniejsze wersje mogą dodać stany zależności, które przychodzą jako `DependencyState.Other`.

`ServerBuild.read` nie wymaga uprawnień. `commit_time` i `base_time` podają datę rewizji użytej do kompilacji i ostatniej uwzględnionej rewizji z gałęzi main. `pins_match` sprawdza zadeklarowaną główną wersję API i wersję Minecrafta, jeśli ją wskazano. Osobno sprawdź uprawnienia i dostępność każdego wywołania. `channel` to `release`, `nightly`, `maintenance`, `custom` lub `dev`, a późniejsze wersje mogą dodać kolejne. Serwer skompilowany ze źródeł ma kanał `dev` i nie ma tagu, rewizji ani dat.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

Opis może obejmować do 128 zależności i 512 porównań wersji. Sprawdzany tekst i wynik mają osobne limity po 64 KiB. Przekroczenie limitu daje `budget_exceeded` i pozostawia dostęp do `server_plugins`.

## Identyfikatory i tekst {#ids-and-text}

Rejestry wskazujesz za pomocą stałych `REGISTRY_*`, a w wywołaniach obejmujących każdy rejestr serwera za pomocą ich własnych nazw, np. `minecraft:enchantment`. Uchwyt zwrócony przez `id_resolve` pozostaje ważny do końca pracy serwera. Pobierz więc uchwyty na podstawie nazw podczas wczytywania wtyczki i zachowaj je na później.

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `id_resolve` | Uchwyt wpisu wyszukanego w rejestrze na podstawie identyfikatora z przestrzenią nazw, np. `minecraft:stone`. | `not_found` |
| `id_name` | Identyfikator z przestrzenią nazw odpowiadający uchwytowi. | `bad_handle` |
| `id_in_tag` | Czy wpis należy do danego tagu zgodnie z aktualnymi definicjami w paczkach danych. [Funkcja zwrotna `"feature"`](worldgen.md#feature-types) sprawdza tylko bloki, korzystając z migawki rejestru w miejscu rozmieszczenia. Jeśli tag tam nie istnieje, zwraca `0`. | `bad_handle` dla nieprawidłowego wpisu i `wrong_phase` podczas ładowania. W funkcji zwrotnej `"feature"` `unsupported` dla wpisów innych niż bloki. Poza nią `unsupported` dla `loot_table` i `dimension`, `bad_argument` dla nieprawidłowego identyfikatora tagu i `not_found` dla nieznanego tagu. |
| `entity_type_flags` | Czy byty danego typu można przywołać, czy są odporne na ogień, pojawiają się daleko od graczy i mogą być w świecie w trybie pokojowym. | `not_found` |
| `registry_names` | ID z dowolnego rejestru lub ID jego tagów. | `not_found` |
| `registry_read` | Co plik paczki danych mówi o wpisie, np. zaklęciu, jako NBT. Obejmuje własne wpisy paczek danych i wpisy Minecrafta. | `not_found`. `unsupported` dla tego, co gra definiuje w kodzie, np. przedmiotów. |
| `tag_entries` | ID z tagu dowolnego rejestru, zgodnie z bieżącymi definicjami w paczkach danych. | `not_found` |
| `block_state_resolve` | Używany przez serwer identyfikator stanu bloku podanego w składni poleceń, np. `minecraft:oak_stairs[facing=east]`. Pominięte właściwości przyjmują wartości domyślne. | `not_found`, jeśli blok nie istnieje. `bad_argument`, jeśli nie można odczytać podanego tekstu. `wrong_phase` podczas wczytywania wtyczki, jeśli nie określono jeszcze stanów niestandardowego bloku. |
| `block_state_name` | Stan bloku z wyszczególnieniem wszystkich właściwości, np. `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument`, jeśli identyfikator wykracza poza zakres stanów. |
| `text_parse` | Komponent tekstowy w formacie NBT utworzony z tekstu ze znacznikami, np. `<green>Hi <bold>{name}`. Z tej funkcji korzysta `kit.Text.parse`. | `unsupported` w wątkach roboczych generujących świat. |
| `text_plain` | Zwykły tekst komponentu z angielskimi tłumaczeniami, tak jak w dzienniku serwera. Jeśli w podstawowej wersji gry brakuje klucza, funkcja zwraca tekst zastępczy komponentu lub sam klucz. Gdy serwer przy starcie wczytuje wtyczki, nie ma jeszcze w pamięci tekstów gry, więc próba tłumaczenia zawsze zwraca tekst zastępczy lub klucz. | `bad_argument`, jeśli bajty nie reprezentują komponentu tekstowego. `unsupported` w wątkach roboczych generujących świat. |

## Wektory i prostopadłościany {#vectors-and-boxes}

Moduł `calcite.geometry` pozwala wykonywać obliczenia na wartościach `Vec3`, `Location` i `Aabb` bez wywołań serwera. `rotate` przyjmuje kąty w radianach. `direction` odczytuje kąty obrotu i nachylenia w stopniach. Dla różnych światów `location_distance` zwraca `none`.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` uwzględnia ściany o najmniejszych współrzędnych i pomija ściany o największych współrzędnych. `ray_trace` zwraca pierwszą ścianę w zasięgu, a gdy promień wychodzi ze środka, ścianę wyjściową. Jeśli promień nie trafi lub kierunek jest wektorem zerowym, zwraca `none`. Sprawdzany jest tylko wskazany prostopadłościan. Bloki po drodze nie zatrzymują promienia. `player_location` to pozycja stóp gracza, więc przed celowaniem podnieś `y` do wysokości oczu, o 1,62 bloku dla stojącego gracza.

`block_path(start, end, limit)` przechodzi przez całe bloki, licząc też bloki na obu końcach. Przy nieprawidłowej współrzędnej lub trasie dłuższej niż `limit` bloków zwraca `none`. Użyj pętli `for` albo wywołuj `next()` dla każdej pozycji. `remaining()` podaje liczbę pozostałych pozycji. Przy jednoczesnym przecięciu kilku ścian kolejność osi to Z, Y, X. Punkt na ścianie należy do bloku po stronie większej współrzędnej. Dlatego trasa zakończona tam, gdzie `live_clip` trafił w ścianę wschodnią, południową lub górną, pomija trafiony blok. Przejście nie odczytuje bloków ani nie wczytuje chunków.

## Dostęp do całego świata {#the-whole-world}

Wywołania wtyczki wykonują się w jednym regionie albo w zakresie globalnym, bez przypisanego regionu. Z resztą serwera wtyczka komunikuje się za pomocą [wiadomości](tasks-and-messages.md#messages). Kod pisany z myślą o jednowątkowym serwerze, na przykład wtyczka przeniesiona z Bukkit, potrzebuje przy każdym wywołaniu dostępu do dowolnego gracza, bloku lub bytu. W tym celu wtyczka prosi o uprawnienie `whole_world` w pliku `plugin.toml`.

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Obsługa zdarzeń, poleceń, zadań, wiadomości, wyników operacji asynchronicznych i okien dialogowych oraz wywołania zwrotne i metody RPC działają wtedy w zakresie serwera. Otrzymują kontekst `ServerCtx`, który łączy funkcje kontekstów `RegionCtx` i `GlobalCtx`. Wszędzie tam, gdzie dokumentacja API mówi „w tym regionie”, możesz wybrać dowolny region w dowolnym świecie. Zakresy wywołań dostawców i usług oraz wywołań przy wczytywaniu i usuwaniu wtyczki z pamięci pozostają bez zmian. Wywołania w zakresie serwera wykonują się w jego głównym wątku, gdy żaden region nie przetwarza ticka. Między wywołaniami regiony nadal przetwarzają ticki równolegle.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Już w trakcie wywołania widać wprowadzone w nim zmiany. Dotyczy to nowych pozycji graczy i bytów, ustawionych bloków, przywołanych i usuniętych bytów oraz zmian przedmiotów, trybów gry, zdolności, poziomu głodu i doświadczenia. Obrażenia, leczenie, efekty, dane bytów bloków i mapy wysokości widać dopiero w kolejnych wywołaniach. W wywołaniu `whole_world` zapytania o wysokość uwzględniają jednak bloki ustawione wcześniej. Host wprowadza zmiany po pomyślnym zakończeniu wywołania. Graczy przenosi na koniec ticka, wczytując przy tym docelowe chunki.

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `server_worlds` | Rekord `WorldInfo` dla każdego wczytanego świata. Zawiera uchwyt świata, najmniejszą współrzędną Y i wysokość świata. Funkcja dostępna także w zakresie regionalnym i globalnym. | `wrong_phase` podczas wczytywania wtyczki. |
| `chunk_loaded` | Czy dany chunk jest wczytany. Możesz wskazać dowolny świat. Funkcja dostępna także w zakresie regionalnym i globalnym. Za pomocą [`terrain_request`](worlds-and-blocks.md) możesz poprosić o wczytanie brakującego chunka. Będzie dostępny po kilku tickach. | `bad_argument`, jeśli współrzędna chunka wykracza poza zakres od -134217728 do 134217727. `stale_handle`, jeśli świat nie jest wczytany. |
| `chunk_entities_loaded` | Sprawdza, czy chunk jest w pełni wczytany i jego byty są gotowe. Wstrzymany lub pusty chunk też może być gotowy. Wywołanie nie wczytuje chunka ani nie rozpoczyna odczytu. Działa w dowolnym świecie, także w zakresie regionalnym i globalnym. Wynik pozostaje fałszywy, jeśli zapisanych bytów chunka nie da się odczytać. Byty mogą też zniknąć i zostać odczytane ponownie, gdy chunk pozostaje wczytany, więc sprawdzaj i szukaj w tym samym wywołaniu. | `bad_argument`, jeśli współrzędna chunka wykracza poza zakres od -134217728 do 134217727. `stale_handle`, jeśli świat nie jest wczytany. |
| `entity_world` | Świat, w którym znajduje się byt. Funkcja dostępna także w zakresie regionalnym. | `stale_handle` |
| `entity_by_uuid` | Wczytany byt lub byt gracza obecnego na serwerze, wyszukany według UUID. Funkcja dostępna tylko w zakresie serwera. | `not_found` |
| `player_has_played` | Czy gracz był już wcześniej na serwerze. Funkcja dostępna także w zakresie sieciowym. | |
| `players_known` | Wszyscy, którzy mają zapisane dane na serwerze, wraz z czasem ostatniego zapisu. Funkcja odczytuje nazwy plików, więc nie używaj jej w każdym ticku. Dostępna tylko w zakresie serwera. | |
| `chunk_load` | Wczytuje chunk przed zakończeniem wywołania i w razie potrzeby go generuje. Serwer czeka na wczytanie, a czasu oczekiwania nie wlicza do budżetów wtyczki. Funkcja zwraca 0, gdy serwer nie może czekać, np. podczas przetwarzania ticka bytu, albo gdy w tym ticku czekał już 15 sekund na [pliki](data-and-config.md) i chunki dla wtyczek. Chunk może być dostępny w późniejszym ticku. Funkcja wymaga uprawnienia `world_write` i jest dostępna tylko w zakresie serwera. | `stale_handle`, jeśli świat nie jest wczytany. `bad_argument` poza granicą świata. `unsupported` we wtyczce natywnej, jeśli chunk nie jest wczytany. |
| `chunks_load` | Wczytuje do 4096 chunków tak, jak `chunk_load` wczytuje jeden, a nowe tworzy równolegle. Zwraca liczbę tych, które są potem wczytane. | Tak jak `chunk_load`, ale we wtyczce natywnej zawsze `unsupported`. `budget_exceeded` przy większej liczbie. |
| `world_uuid` | UUID świata, który pozostaje taki sam po ponownym uruchomieniu serwera. Jeśli w katalogu świata istnieje plik `uid.dat` z serwera Bukkit, to z niego pochodzi UUID. Funkcja dostępna także w zakresie regionalnym i globalnym. | `wrong_phase` podczas wczytywania wtyczki. `stale_handle` |
| `player_op_level` | Poziom operatora o podanym UUID, nawet jeśli nie ma go teraz na serwerze. Dla pozostałych graczy zwraca 0. Funkcja dostępna także w zakresie regionalnym, globalnym i sieciowym. | `wrong_phase` podczas wczytywania wtyczki. |
| `player_sound`, `world_sound` | Odtwarzają dźwięk o nazwie podanej jak w poleceniu `/playsound`. Jego głośność reguluje suwak wskazany przez `SOUND_CATEGORY_*`. Funkcje dostępne także w zakresie regionalnym. | `bad_argument`, jeśli nazwa nie jest identyfikatorem lub wskazano nieznany suwak. |
| `player_sound_with`, `world_sound_with` | Przyjmują `SoundOptions` jako ostatni argument odpowiedniego wywołania. Dostępne w `RegionCtx`, `ServerCtx` i `LiveCtx`. | `bad_argument` przy błędnych flagach, zasięgu lub wartościach nieużywanych pól. |
| `permission_check_default` | Działa jak `permission_check`, ale jeśli żadna wtyczka nie zarejestrowała węzła, stosuje wartość domyślną podaną przez wywołującego. Funkcja dostępna także w zakresie regionalnym, globalnym i sieciowym. | `bad_handle`, jeśli uchwyt nie należy do gracza. `stale_handle`, jeśli serwer nie zna gracza. `bad_argument`, jeśli wartość domyślna przekracza 6. `denied` przy wywołaniu w trakcie sprawdzania uprawnień przez samego dostawcę. |
| `server_online_mode`, `server_max_players`, `server_level_name` | Wartości ustawień `online-mode`, `max-players` i `level-name`. Funkcje dostępne także w zakresie regionalnym, globalnym i sieciowym. | `wrong_phase` podczas wczytywania wtyczki. |
| `network_servers` | Serwery [sieci](../guide/network.md), do której należy ten serwer, łącznie z nim samym, jako lista NBT. Odczytuje ją `servers(ctx)` z SDK. Pusta dla serwera spoza sieci. Funkcja dostępna także w zakresie regionalnym i globalnym. | `wrong_phase` podczas wczytywania wtyczki. |

## Dźwięki pozycyjne {#positional-sounds}

Użyj `calcite.sounds.SoundEvent` w `RegionCtx` lub `ServerCtx`. `play_to` wysyła odsłuch jednemu graczowi bez sprawdzania odległości przez serwer. Pozycja `at` odnosi się do świata tego gracza. `play_at` wysyła dźwięk dzwonu do graczy w `world` oddalonych od źródła o mniej niż 24 bloki. Zasięg decyduje o tym, kto otrzyma dźwięk. Klient ścisza go potem na odcinku `16 × max(1, volume)` bloków, chyba że paczka podaje inne `attenuation_distance`. Dlatego dzwon ma głośność 1,5: dzięki temu słychać go z tej odległości.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

Promień dla `SoundEvent.Named` i dźwięków zdefiniowanych bezpośrednio bez stałego zasięgu wynosi `16 × max(1, volume)` bloków. Dźwięk zarejestrowany przez twoją wtyczkę z zasięgiem używa tego zasięgu. `SoundEvent.Inline` pozwala ustalić stały promień również dla wbudowanego dźwięku. Domyślna głośność i wysokość dźwięku wynoszą 1. Jawne ziarno typu `i64`, także zero, pozwala klientowi powtórzyć wariant bez pobierania liczby z generatora świata. Jeśli je pominiesz, serwer losuje jedną liczbę na dźwięk.

W bezpośrednich wywołaniach połącz bity `SoundFlag` w `SoundOptions.flags` (`u32`). Ustaw `1` dla jawnego `seed`, `2` dla dźwięku zdefiniowanego bezpośrednio i `4` dla stałego zasięgu `range` w blokach (skończona, nieujemna wartość `f32`). Bit `4` wymaga `2`. Pozostaw zera w nieużywanych polach i bitach.

Sygnatury funkcji, zakresy i układy danych znajdziesz w dokumentacji API w rozdziałach [Podstawy](api/core.md), [Serwer, czas i losowość](api/server.md), [Identyfikatory z przestrzenią nazw](api/id.md) oraz [Tekst](api/text.md).
