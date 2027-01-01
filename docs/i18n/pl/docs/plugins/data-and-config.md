---
title: Dane i konfiguracja
description: Jak używać @save i @session do przechowywania rekordów graczy, bytów, chunków, światów i samej wtyczki oraz odczytywać plik config.toml wtyczki za pomocą @config.
---

# Dane i konfiguracja

Host przechowuje dane wtyczki w postaci rekordów NBT. Każdy rekord należy do gracza, bytu, chunka, świata lub instancji globalnej wtyczki. Gdy właściciel zmienia region, rekord przenosi się razem z nim. Przy każdym zapisie świata host zapisuje trwałe rekordy obok katalogu świata. Wtyczka natywna zachowuje własny stan między wywołaniami tylko w [instancji live](live-instance.md), więc wszystko, co ma zapamiętać poza nią, umieść w rekordach. Ustawienia wtyczki znajdują się w pliku `plugins/<id>/config.toml`. Host odczytuje ten plik, a wtyczka uzupełnia go wartościami domyślnymi.

## Przykład {#example}

Przy każdym wejściu na serwer gracz widzi powitanie i liczbę swoich dotychczasowych wizyt. Treść powitania pochodzi z konfiguracji.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

Wtyczka prosi o uprawnienia `events` i `persistence` w pliku `plugin.toml`. Oba są przyznawane na żądanie. Przy pierwszym uruchomieniu host tworzy plik `plugins/visits/config.toml` z domyślnym powitaniem.

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Właściciele i czas życia rekordów {#owners-and-lifetimes}

Rekord wyszukujesz według właściciela, czasu życia i nazwy. Właściciela określa para złożona z wartości typu `DataOwner` i klucza.

| Właściciel | Klucz | Z czym jest powiązany rekord |
| --- | --- | --- |
| `global` | 0 | Z samą wtyczką. |
| `player` | Uchwyt gracza | Z identyfikatorem UUID gracza. Rekord jest znów dostępny po powrocie gracza na serwer. |
| `entity` | Uchwyt bytu | Z identyfikatorem UUID bytu. |
| `chunk` | Uchwyt chunka | Ze światem i położeniem chunka. Przy podziale i łączeniu regionów rekord przenosi się wraz z chunkiem. |
| `world` | Uchwyt świata | Z nazwą świata. |

Kluczem dla `entity` może być uchwyt bytu z dowolnego świata, także bytu utworzonego przed chwilą w tym samym wywołaniu. Byt gracza jest traktowany jak sam gracz, a część ciała smoka Endu jak cały smok. Gdy byt ginie, znika na stałe lub zostaje usunięty, serwer usuwa jego trwałe rekordy niezależnie od tego, czy wtyczka jest w tej chwili wczytana. Jeśli świat nie przyjmie bytu utworzonego w trakcie wywołania, serwer usunie jego trwałe rekordy po 30 sekundach. Rekordy pozostają, gdy byt zostaje wyładowany razem z chunkiem lub zmienia wymiar. Gdy papuga siada na ramieniu gracza, serwer usuwa zarówno byt papugi, jak i jego rekordy. Kluczem chunka jest uchwyt uzyskany z funkcji [`chunk_at`](worlds-and-blocks.md#chunks) lub ze zdarzenia dotyczącego chunka.

Czas życia określa wartość typu `Lifetime`.

| Czas życia | Jak długo rekord jest przechowywany |
| --- | --- |
| `saved` | Do chwili usunięcia. Przy każdym automatycznym zapisie i przy wyłączaniu serwera host zapisuje rekord obok katalogu świata. Rekord trafia też do dziennika ratunkowego, dzięki czemu po awarii pozostaje spójny ze stanem świata. |
| `session` | W pamięci do chwili, gdy właściciel rekordu przestanie być dostępny lub serwer zakończy pracę. Zależnie od właściciela rekord znika po wylogowaniu gracza, zniknięciu lub wyładowaniu bytu albo wyładowaniu chunka lub świata. Przy restarcie bez rozłączania graczy rekord przechodzi do nowego procesu. Jeśli rekord powstał dla niewczytanego bytu lub chunka, serwer usuwa go po 30 sekundach, o ile do tego czasu nie wczyta właściciela. |

Serwer przechowuje trwałe rekordy w `plugins-data/<id>/` obok katalogu świata, zawsze poza nim. Dzięki temu pliki świata zachowują format, w jakim zapisuje je serwer Vanilla.

## Kiedy widać zmiany {#when-writes-are-seen}

W tym samym wywołaniu możesz od razu odczytać zapisane przez siebie dane. W danym regionie widzą je też wszystkie kolejne wywołania do końca ticka. Przed barierą synchronizacyjną inny region widzi te zmiany tylko w dwóch przypadkach. Rekord sesji gracza zapisany w wywołaniu dotyczącym tego gracza jest dostępny wraz z jego uchwytem, a zmiany w trwałych rekordach gracza wprowadzone przez jedno z jego poleceń są widoczne przy następnym poleceniu. Na barierze pod koniec ticka serwer stosuje zmiany w kolejności rosnących identyfikatorów regionów. Odtąd widzą je wszystkie regiony i instancja globalna. Obecnie serwer traktuje cały świat jako jeden region. Zmiany wprowadzone przez instancję globalną wchodzą w życie po zakończeniu jej wywołania. Jeśli wywołanie się nie powiedzie, serwer odrzuca wprowadzone w nim zmiany.

## Rekordy z atrybutami @save i @session {#records-with-save-and-session}

Gdy oznaczysz strukturę atrybutem `@save(per: Owner.Player)`, każdy właściciel otrzyma osobny trwały rekord tego typu. Atrybut `@session` tworzy rekord sesji. Parametr `per` przyjmuje jedną z wartości `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` lub `Owner.World`. Każde pole musi mieć wartość domyślną, ponieważ przy próbie odczytu rekordu, który jeszcze nie istnieje, otrzymasz pusty rekord.

Struktura otrzymuje trzy metody. W przypadku `Owner.Global` pomiń parametr właściciela.

| Metoda | Działanie |
| --- | --- |
| `of(ctx, owner)` | Zwraca rekord. Jeśli rekord jeszcze nie istnieje, zwraca pusty. |
| `put(ctx, owner)` | Zapisuje rekord. |
| `clear(ctx, owner)` | Usuwa rekord. |

Te metody korzystają z funkcji SDK `load`, `save` i `forget`. Funkcje te obsługują dowolny typ implementujący `Stored` i przyjmują wartość typu `Per`, np. `load<RegionCtx, Tally>(ctx, Per.Player(player))`. Rekord nosi nazwę swojego typu, więc po zmianie nazwy struktury zaczniesz korzystać z nowego rekordu.

Po zmianie pól zwiększ wartość `version`, np. `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Przed odczytem rekord zapisany w starszej wersji trafia do funkcji z atrybutem `@migrate`. W tym przykładzie jest to `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String`. Po zmianie nazwy pola możesz nadal odczytywać je pod starą nazwą dzięki `@was("old")`. Jeśli wersja zapisanego rekordu jest nowsza niż obsługiwana przez wtyczkę, odczyt się nie powiedzie. Metoda `of` zapisze przyczynę w dzienniku i zwróci błąd `bad_layout`.

## Trwałe dane według klucza {#persistent-data-by-key}

Użyj `calcite.persistent_data`, gdy klucze zmieniają się w trakcie działania wtyczki. `PersistentData.new()` tworzy pusty kontener. `load(ctx, per)` i `save(ctx, per)` używają jednego trwałego rekordu na wtyczkę i właściciela, niezależnie od `@save`. Przekaż `Per` z `calcite.kit`. Wymagane jest uprawnienie `persistence`, a limit wynosi 1 MiB na rekord. W instancji globalnej `load_player` i `save_player` przyjmują UUID i działają również dla graczy offline.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Używaj ścieżek takich jak `craft/rank`, złożonych z małych liter ASCII, cyfr oraz znaków `_`, `-`, `.` lub `/`. W przedmiotach `write_item` zastępuje prawidłowe ścieżki w przestrzeni nazw twojej wtyczki w `custom_data`. Pozostałe klucze zostają zachowane. Klucze, które twoja wtyczka dodała do przedmiotu po `from_item`, także przez `put_data`, zostają usunięte. Zbuduj [zmodyfikowany przedmiot](inventories.md), zanim zapiszesz go w slocie. Klienci widzą te dane. Wiążące wartości przechowuj na serwerze.

`set` i `get<T>` korzystają z `Nbt`, również w przypadku list i zagnieżdżonych kontenerów. Do napisów służą `set_string` i `get_string`, a do tablic i innych surowych znaczników `set_tag` i `tag`. `keys()` zwraca kopię bieżącej listy kluczy. `has` sprawdza istnienie ścieżki, a `has_type` sprawdza zapisany `DataKind`. Gdy ścieżki brakuje, otrzymasz `none` lub wartość domyślną przekazaną do `get_or`. Błędny typ daje `bad_layout`, nawet gdy różni się tylko szerokość liczby całkowitej. Wewnątrz rekordu `@nbt` mniejsza liczba całkowita jest rozszerzana, tak jak wszędzie indziej.

`copy_to(mut target, false)` zachowuje istniejące wartości. Przekaż `true`, aby nadpisać wartości o tych samych kluczach. `bytes()` koduje pojedynczy bezimienny znacznik złożony NBT ze ścieżkami względnymi. `read_bytes(bytes)` zastępuje zawartość, a `read_bytes(bytes, false)` scala dane, zachowując w razie konfliktu wczytane wartości. Limit to 64 zagnieżdżone kontenery i po 2 MiB dla zakodowanych danych oraz rozliczanej pamięci. Nieudany import pozostawia zawartość bez zmian.

### Dane własnej encji bloku {#data-on-a-custom-block-entity}

Użyj `BlockIdentity` dla typu zarejestrowanego przez twoją wtyczkę. Przy stawianiu bloku wywołaj `initialize` z nowym dodatnim numerem seryjnym. W kolejnym wywołaniu regionu `load_data(ctx, serial)` sprawdza typ, świat, pozycję i numer seryjny. Jeśli nie ma jeszcze rekordu, zwraca pusty obiekt `PersistentData`.

`save_data` wymaga `world_write` i zastępuje cały rekord po udanym wywołaniu. Do tego czasu `load_data` zwraca poprzedni, więc wczytaj go raz, zmień i zapisz. Przy kilku zapisach w jednym wywołaniu liczy się ostatni. Klucze usuwa się przez `remove` lub `clear`. Cała encja bloku musi zmieścić się w 1 MiB, inaczej zapis kończy się błędem `budget_exceeded`. Blok, który zajmie miejsce tego bloku, zaczyna z pustym rekordem. Rekord, którego nie da się odczytać, daje błąd `bad_layout`, a zapisanie pustego `PersistentData` go resetuje.

Synchronizacja jest domyślnie włączona. Zarejestruj typ z `sync:0b`, aby pominąć rekord w zwykłych aktualizacjach wysyłanych do klienta. Polecenia i kopie zapasowe mogą powielać dane. Poufne informacje przechowuj oddzielnie i niezależnie sprawdzaj własność.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Dostęp do danych {#data-calls}

Poniższe funkcje działają w regionie i w instancji globalnej. Wymagają uprawnienia `persistence`.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | Zwraca rekord w postaci tagu złożonego NBT lub pusty ciąg bajtów, jeśli rekord nie istnieje. | `bad_argument`, jeśli typ właściciela jest nieznany lub klucz dla `global` jest różny od 0. `bad_handle`, jeśli rodzaj uchwytu podanego jako klucz nie pasuje do rodzaju właściciela. `stale_handle`, jeśli serwer nie rozpoznaje gracza, bytu, chunka lub świata. |
| `data_write(owner, key, lifetime, name, nbt)` | Zapisuje rekord. | Te same błędy co dla `data_read` oraz `bad_argument`, jeśli nazwa jest pusta lub dłuższa niż 256 bajtów, rekord przekracza 1 MiB albo czas życia jest nieznany. `bad_layout`, jeśli `nbt` nie jest pojedynczym tagiem złożonym NBT lub trwały rekord jest zbyt głęboko zagnieżdżony, by dało się go zapisać. Ten sam błąd wystąpi, jeśli po ponownym zakodowaniu klucz lub ciąg znaków przekroczyłby 65 535 bajtów albo cały rekord przekroczyłby 1 MiB. `io_error`, jeśli plik z trwałymi rekordami właściciela istnieje, ale nie można go odczytać. |
| `data_remove(owner, key, lifetime, name)` | Usuwa rekord. | Te same błędy co dla `data_read` oraz `bad_argument`, jeśli czas życia jest nieznany. `io_error` w tych samych przypadkach co dla `data_write`. W instancji globalnej próba usunięcia nieistniejącego rekordu zwraca `not_found`. W regionie taka operacja się udaje. |

Funkcje `player_data_read(uuid, name)` i `player_data_write(uuid, name, nbt)` są dostępne tylko w instancji globalnej. Pozwalają odczytywać i zapisywać trwałe rekordy gracza na podstawie jego UUID, nawet gdy gracz jest offline. To te same rekordy, do których masz dostęp przez `Owner.Player` z czasem życia `saved`. Funkcje zwracają takie same błędy jak `data_read` i `data_write`. Odczyt nieistniejącego rekordu zwraca pusty ciąg bajtów. Zapis danych gracza, który nigdy nie dołączył do serwera, nie tworzy profilu ani sesji. Rekordy sesji są dostępne tylko wtedy, gdy gracz jest online.

## Konfiguracja {#config}

Atrybutem `@config` oznaczasz strukturę, której pola odpowiadają ustawieniom wtyczki. Każde pole ma własną wartość domyślną. W pliku nad kluczem każdego ustawienia pojawia się komentarz `///` z odpowiedniego pola. Pola mogą mieć typ `bool`, dowolny typ całkowity albo typ `f32`, `f64`, `String`, `List<String>` lub `List<i64>`. Pole oznaczone atrybutem `@derived` nie trafia do pliku. Jego wartość ustala metoda `derive(mut self)` tej struktury po odczytaniu pozostałych pól.

Podczas wczytywania wtyczki struktura wywołuje `write_default_config`. Za pierwszym razem funkcja zapisuje wartości domyślne w pliku `plugins/<id>/config.toml`. Przy kolejnych wywołaniach dopisuje brakujące klucze, zachowując wartości i komentarze operatora. Metoda `Config.get(ctx)` zwraca konfigurację obowiązującą w bieżącym ticku. Brakujące klucze mają wartości domyślne. Jeśli choć jedna wartość w pliku ma niewłaściwy typ, `get` zapisuje przyczynę w dzienniku i zwraca domyślne wartości wszystkich ustawień. Strukturę implementującą `Configured` możesz też odczytać za pomocą funkcji SDK `config<C, T>(ctx)`.

Host odczytuje plik podczas wczytywania wtyczki i ponownie przy [zmianie jej wersji na działającym serwerze](reloading.md). Potrafi też przygotować ponowne wczytanie samego pliku. Zmiany weszłyby wówczas w życie na barierze synchronizacyjnej, aby wszystkie regiony i instancja globalna korzystały przez cały tick z tej samej konfiguracji. Serwer jeszcze nie uruchamia takiej operacji, więc jeśli nie wczytasz wtyczki ponownie, zmiany w pliku zaczną obowiązywać dopiero po restarcie serwera.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `config_read()` | Zwraca treść pliku `config.toml` obowiązującą w bieżącym ticku. Dostępne w regionie i w instancji globalnej. | |
| `config_write_default(toml)` | Jeśli plik jeszcze nie istnieje, zapisuje `toml` jako konfigurację. W przeciwnym razie dopisuje tylko te klucze, których brakuje w pliku. Zapis następuje po pomyślnym wczytaniu wtyczki. Z tej funkcji korzysta `@config`. Dostępne tylko w instancji globalnej w fazie wczytywania. | `bad_argument`, jeśli `toml` nie jest poprawnym dokumentem TOML. `io_error`, jeśli nie można odczytać istniejącego pliku. Jeśli pliku nie można zapisać, host odnotowuje to w dzienniku. `wrong_phase` po zakończeniu wczytywania. |

## Sekcje konfiguracji {#config-sections}

Użyj `calcite.configuration` dla zagnieżdżonych ustawień lub kluczy poznawanych dopiero w czasie działania programu. W ścieżkach obowiązują zasady cytowania TOML. `quote` zamienia dowolną nazwę w jedną część ścieżki, nawet jeśli zawiera ona kropkę lub cudzysłów. Wartość 3 jest używana tylko wtedy, gdy brakuje ustawienia. Nieprawidłowa ścieżka, błędny typ lub wartość poza zakresem powodują błąd.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` wylicza nazwy w sekcji, a `paths()` ścieżki wszystkich kluczy na każdym poziomie. `set_defaults` i `add_default` ustawiają wartości zapasowe. `is_set` je pomija, a `has` je uwzględnia. `section` zwraca niezależną kopię. `set` i `remove` zmieniają kopię w pamięci. `encode()` tworzy sprawdzony tekst TOML bez komentarzy i wartości zapasowych. Podczas ładowania `write_defaults` dopisuje do `config.toml` te wartości sekcji, których brakuje w pliku, także zapasowe.

Zachowaj `SectionPath` między przeładowaniami i przekaż bieżące ustawienia do `read` lub `defaults`. Zacznij od `SectionPath.root()` albo odczytaj ścieżkę TOML. `child` dodaje jeden dosłowny klucz, więc `north.east` jest tu nazwą jednej grupy. `parent` przechodzi o poziom wyżej, a `relative_to` podaje ścieżkę względem sekcji nadrzędnej. `install` umieszcza pod tą ścieżką tabelę z kopią jawnie ustawionych wartości i zastępuje każdą lokalną wartość w tym miejscu, nawet jeśli nie jest tabelą. Wartości domyślne w miejscu docelowym i plik pozostają bez zmian.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

`SectionPath` działa też bezpośrednio na twoich ustawieniach. `section(settings, path)` znajduje sekcję poniżej, a gdy jej nie ma, zwraca `none`. `create` tworzy sekcję z kopią wartości innej albo pustą, gdy podasz `Section.new()`. `set` i `remove` zmieniają w niej ustawienie, a `at` zwraca pełną ścieżkę ustawienia dla pozostałych metod `settings`, np. `get_int`, `set_typed` lub `add_default`. Sekcja nadrzędna i wszystkie inne ścieżki od razu widzą zmianę. Każde z tych wywołań zgłasza błąd, jeśli ścieżka nie prowadzi już do sekcji. Gdy `create` zastąpi sekcję, starsze ścieżki prowadzą do nowej.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

W ścieżkach z innym separatorem, np. `groups/north.east` z polecenia, `SectionPath.split(text, '/')` bierze każdą nazwę tak, jak jest zapisana. `join('/')` łączy je z powrotem i zgłasza błąd, jeśli nazwa zawiera `/`.

`get_bools` odczytuje tablicę wartości logicznych, a `get_numbers` tablicę liczb całkowitych lub zmiennoprzecinkowych. Jedna wartość niewłaściwego typu przerywa odczyt. `fill_defaults` uzupełnia brakujące wartości domyślne również wewnątrz tabel. Istniejące tablice pozostają bez zmian. Aby nałożyć kilka warstw, wywołaj `set_defaults` z wartościami, które mają pierwszeństwo, a potem `fill_defaults` z następnymi. `get_defaults()` zwraca osobną kopię wartości domyślnych, również tych przesłoniętych przez bieżące ustawienia.

Jedna błędna wartość nie musi przekreślać pozostałych. Ustaw wartości domyślne, a potem wywołaj `drop_mistyped()`. Funkcja usuwa każde ustawienie, którego typ różni się od typu wartości domyślnej, dzięki czemu obowiązuje wartość domyślna, i zwraca komunikat o każdym z nich. Liczba całkowita pasuje tam, gdzie wartość domyślna jest zmiennoprzecinkowa, a tablica musi zawierać elementy tego samego typu co tablica domyślna. `set_vector` i `set_location` zapisują liczby zmiennoprzecinkowe, więc podawaj ich wartości domyślne z kropką dziesiętną, na przykład `y = 64.0`. [Ustawienia z typem](#typed-settings) nie są sprawdzane. Ustawienia bez wartości domyślnej pozostają, a plik się nie zmienia. Wartość może mieć właściwy typ, a mimo to powodować błąd, na przykład liczba spoza zakresu. Usuń ją wtedy przez `remove` i odczytaj ustawienie ponownie, aby otrzymać wartość domyślną.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

Dla tablicy mieszanej `array(path)` wybiera całą tablicę z pliku, nawet gdy jest pusta. Jeśli brakuje klucza lub wartość ma inny typ, wybiera tablicę domyślną albo zwraca `none`, gdy takiej tablicy nie ma. `array_or(path, fallback)` używa podanej listy zamiast wartości domyślnych z konfiguracji. Pominięcie listy oznacza `[]`. `is_array(path)` sprawdza wartości domyślne tylko wtedy, gdy w pliku nie ma klucza. Nieprawidłowe ścieżki i ścieżki przechodzące przez skalar nadal powodują błąd.

Ten przykład zachowuje rozmiary fal od 1 do 64. Dla `waves.sizes = [4, "8", false, 0, 4]` zwraca `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Metody `ConfigArray` pomijają niepasujące elementy, zachowują kolejność i powtórzenia oraz nie sięgają ponownie po wartości domyślne. `strings()` przyjmuje napisy, liczby i wartości logiczne. `bools()` przyjmuje wartości logiczne i dokładnie takie napisy jak `"true"` i `"false"`. `sections()` wybiera tylko tabele.

`i8s()`, `i16s()`, `i32s()` i `i64s()` sprawdzają zakres liczb dziesiętnych zapisanych jako tekst, także z cyframi z podstawowej płaszczyzny wielojęzycznej Unicode (BMP). Przy zwężaniu liczby całkowitej pozostają najmłodsze bity. W `i8s()` liczba 128 daje −128, a napis `"128"` jest pomijany. Liczby zmiennoprzecinkowe są obcinane w kierunku zera i ograniczane do granic zakresu. NaN daje zero. Dla 8 i 16 bitów najpierw następuje zamiana liczby zmiennoprzecinkowej na `i32`, a potem wybór najmłodszych bitów. `f32s()` i `f64s()` przyjmują tekst liczbowy, NaN i nieskończoności. W razie potrzeby sprawdź, czy wartości są skończone.

`utf16_units()` przyjmuje napisy zawierające dokładnie jedną jednostkę kodową UTF-16 i 16 najmłodszych bitów liczb po konwersji na `i32`. Wyniki mają typ `u16`. Zmień niezależną listę `items` i zapisz ją z powrotem w migawce za pomocą `settings.set(path, Toml.Array(values.items))`.

Użyj `get_rgb`, aby odczytać 24-bitowy kolor jako liczbę całkowitą. W tabeli z polami `x`, `y` i `z` funkcja `get_block_pos` wymaga 32-bitowych liczb całkowitych ze znakiem, a `get_vector` przyjmuje liczby skończone. Funkcja `get_location` wymaga też nazwy świata w polu `world`. Kąty `yaw` i `pitch` są w stopniach i domyślnie wynoszą zero. Wartości domyślne mogą uzupełniać poszczególne pola. Brak ustawienia daje `none`. Niepełne ustawienie lub zły typ powoduje błąd.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Zapisz pełny identyfikator wymiaru w polu `world`. Wyszukiwanie wymaga dokładnej zgodności nazwy. Dla Nadziemia użyj `minecraft:overworld`. Skrócona nazwa `overworld` nie zostanie rozpoznana. Pobierz go przez `NamedLocation.capture(ctx, at)`, a gdy potrzebujesz położenia, znajdź wczytany świat przez `resolve(ctx)`. Wyszukiwanie nigdy nie wczytuje świata. W tej samej migawce funkcje `set_rgb`, `set_block_pos`, `set_vector` i `set_location` zastępują w pamięci całe wybrane ustawienie.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` odczytuje kolor z kryciem na początku, więc `0x80ff0000` to półprzezroczysta czerwień. `get_uuid` odczytuje UUID z łącznikami lub bez nich. `get_timestamp` odczytuje datę i godzinę z przesunięciem względem UTC, np. `2027-01-05T18:00:00Z`, i tak jak `now_millis` w `calcite.kit` zwraca liczbę milisekund od 1970 roku. Brak przesunięcia powoduje błąd. Do zapisu służą `set_argb`, `set_uuid` i `set_timestamp`.

Gdy rejestry przedmiotów są dostępne, `settings.get_item(ctx, "reward")` odczytuje cały stos z jednego ciągu SNBT. Przed zmianą migawki `settings.set_item(ctx, "reward", item)` sprawdza, czy zapisanie i ponowne odczytanie stosu zachowuje jego zawartość. Oba wywołania używają mechanizmów sprawdzania przedmiotów hosta i ograniczają tekst SNBT do 2 MiB. Nie zmieniają ekwipunku.

Jeśli brak ustawienia przedmiotu, odczyt zwraca `none`. Błędy typu `String` wskazują ścieżkę i przyczynę niepowodzenia podczas analizy lub weryfikacji. Limit 64 poziomów zagnieżdżenia kontenerów dotyczy całego stosu, w tym korzenia i komponentów.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` odczytuje komponent tekstowy z jednego ciągu SNBT, zapisanego tak jak dla `/tellraw`. `set_text` zapisuje komponent w całości, razem z akcjami po kliknięciu i najechaniu kursorem. W obu przypadkach host sprawdza, czy to komponent, a limity są takie same jak dla stosu. Wynikiem jest NBT dla wywołań takich jak `player_send`. Zwykły tekst wymaga własnych cudzysłowów, co pokazuje `goodbye`. W przypadku [tekstu ze znacznikami](calling-the-host.md#ids-and-text), np. `<gold>Hello`, odczytaj napis i przekaż go do `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` i `get_texts` odczytują tablicę takich ciągów, a `set_items` i `set_texts` ją zapisują. Jeden błędny element przerywa całe wywołanie. Błąd wskazuje ten element, np. `starter[1]` oznacza drugi. `sections(path)` zwraca każdą tabelę z tablicy tabel jako sekcję, a `set_sections` zapisuje je z powrotem bez wartości domyślnych.

`copy_to(mut target, replace)` kopiuje wartości sekcji do innej, tabela po tabeli. Przy `false` sekcja docelowa zachowuje swoje wartości, a przy `true` pierwszeństwo mają kopiowane. Ustawienie z typem jest zawsze zachowywane lub zastępowane w całości. Wartości domyślne nie są kopiowane. Aby ustawić je jawnie, skopiuj sekcję zwróconą przez `get_defaults()`.

Dla zapisanego rekordu lub wiadomości `snapshot()` zwraca `SectionSnapshot` z ustawionymi wartościami. Zgłasza błąd, jeśli jakaś wartość nie zachowałaby się w TOML, np. 30 lutego, a rekord pozostaje bez zmian. `section()` zwraca te wartości do odczytu i edycji, bez wartości domyślnych. W tym przykładzie własne wybory gracza mają pierwszeństwo przed ustawieniami z pliku.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Ustawienia z typem {#typed-settings}

Gdy jedno ustawienie może zawierać różne rzeczy, zapisz razem z nim typ. `set_typed` zapisuje tabelę z nazwą typu, a `typed` odczytuje wartość tylko jako ten typ. Jeśli w pliku jest inny typ albo nie ma nic, otrzymasz wartość domyślną, o ile ma właściwy typ, a w przeciwnym razie `none`. `typed_or(path, fallback)` używa podanej wartości zamiast domyślnej z konfiguracji. Wartość jest zawsze brana w całości, więc wartości domyślne nie uzupełniają pojedynczych pól. Robi to natomiast `write_defaults`, które dodaje każdy klucz brakujący w pliku. Właściwy `type` z nieprawidłowym polem powoduje błąd.

| Typ | `type` w pliku | Pola |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` i `z`, a w razie potrzeby `world`, `yaw` i `pitch` |
| `Direction` | `direction` | `yaw` i `pitch` |
| `Vec3` | `vector` | `x`, `y` i `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` tworzy `SavedLocation`, `PlayerRef` lub `SavedItem`, a `resolve(ctx)` odnajduje oryginał: wczytany świat, gracza, którego serwer już widział, albo przedmiot z rejestrów. Jeśli go nie ma, `resolve` zgłasza błąd. `Direction.toward(vector)` i `vector()` zamieniają wektory na kierunki i odwrotnie. Puste pole `world` oznacza brak świata, więc położenie powyżej otrzymuje świat 0. Zostaw ten wiersz, bo `write_defaults` uzupełnia brakujące pole `world` z wartości domyślnej. Przykład umieszcza położenie w świecie areny.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

Dla własnego typu zaimplementuj `Setting` z nazwą zaczynającą się od identyfikatora wtyczki. Konwersję pisze `@toml` z `std.toml`. `set_typed` ponownie odczytuje tabelę i zgłasza błąd, jeśli coś zostało utracone.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Ustawienia ukrywania rud na serwerze {#server-ore-settings}

Poproś o `commands` i `ore_settings` w `plugin.toml` (`api_version = "1.68"`), a właściciela poproś o [jawne nadanie uprawnienia](../guide/configuration.md#anti-xray). Zezwól na wykonywanie polecenia tylko administratorom. W funkcji obsługi polecenia w zakresie regionu, globalnym lub serwera użyj `try ctx.ore_setting("hide-ores", "true")`. Każdy klucz podaj najwyżej raz w jednym poleceniu.

`hide-ores` i `hide-ores-raycast` przyjmują `true` lub `false`. Dla `hide-ores-decoys` dozwolone są `false`, `veins`, `true` (tak samo jak `veins`) lub `full`. `hide-ores-extra-blocks` przyjmuje do 64 identyfikatorów zarejestrowanych bloków oddzielonych przecinkami, np. `vault,trial_spawner`. Pusty ciąg znaków czyści listę. Limit wynosi 4096 bajtów z przestrzeniami nazw.

Udane wywołanie dodaje zmianę do kolejki. Jeśli funkcja obsługi zakończy się pomyślnie bez odpowiedzi z błędem, Calcite zapisze zmiany razem poza wątkiem ticków. Zaczną obowiązywać od następnego uruchomienia. Sprawdź w dzienniku poprzednie i nowe wartości lub błąd zapisu.

Powtórzony klucz albo trwający zapis powoduje `conflict`. Nieprawidłowy klucz lub wartość zwraca `bad_argument`, nieznany blok zwraca `not_found`, a wywołanie poza poleceniem, także podczas podpowiadania, zwraca `wrong_phase`. Podczas nagrywania, odtwarzania lub zamykania serwera albo przy wyłączonym zapisie wywołanie zwraca `denied`. Serwer odrzuca ustawienia kontrolowane przez zmienne środowiskowe i niejednoznaczne wpisy w pliku.

## Katalog danych {#the-data-folder}

Wtyczka przeniesiona z Javy może nadal przechowywać pliki w `plugins/<Name>/` oraz odczytywać je i zapisywać bezpośrednio w trakcie wykonywania kodu. W polu `data_folder` w pliku `plugin.toml` wskaż jeden katalog w `plugins/`. Poniższe funkcje działają w tym katalogu i od razu zwracają wynik, również w `on_load`.

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

Jeśli piszesz wtyczkę dla Calcite, lepiej skorzystaj z opisanych wyżej rekordów i konfiguracji lub z funkcji [`async_file`](async-io.md), która nie blokuje ticka.

Nazwa musi być zapisana tak samo jak nazwa katalogu i mieć od 1 do 64 znaków. Dozwolone są litery, cyfry oraz znaki `_`, `-` i `.`. Serwer nie wczyta wtyczki, jeśli wskazany katalog należy do innej wtyczki lub zawiera kod źródłowy którejś z wtyczek. Przy tym porównaniu wielkość liter nie ma znaczenia. Jeśli dwie wtyczki wskazują ten sam katalog, serwer nie wczyta żadnej z nich. Usuń jedną albo dodaj dla niej `data_folder` do listy `deny` w pliku `plugins/capabilities.toml`. Przy ustawieniu `require-trusted-plugins=true` operator musi przyznać wtyczce to uprawnienie lub oznaczyć ją jako zaufaną. Calcite umieszcza w katalogu plik `.calcite-owner` z ID wtyczki. Wtyczka nie widzi tego pliku i nie może go zmienić. Konsola raz informuje, który katalog otrzymała wtyczka.

Serwer nie wczyta wtyczki także wtedy, gdy w `plugins/<id>/` jest plik `.calcite-owner` innej wtyczki. W przeciwnym razie potraktowałaby pliki tamtej wtyczki jako własną konfigurację i własny pakiet danych. Przenieś lub usuń ten katalog. Aby zostawić pliki nowej wtyczce, usuń tylko `.calcite-owner`.

`data_folder` może też być listą, np. `["Vault", "Shop"]`, dla wtyczki, która była kilkoma wtyczkami Javy. Każdej nazwy dotyczą te same zasady, a ścieżka zaczyna się wtedy od nazwy swojego folderu: `Vault/config.yml`. `data_folder_rename` może przenieść plik z jednego folderu do drugiego. Wiersz dziennika zaczynający się od `[Vault] ` pokazuje tę nazwę zamiast identyfikatora wtyczki, a polecenie może mieć przed sobą nazwę folderu: zobacz [polecenia](commands-and-permissions.md).

| Wywołanie | Działanie |
| --- | --- |
| `data_folder_read(path)` | Odczytuje cały plik o rozmiarze do 16 MiB. |
| `data_folder_read_part(path, from, length)` | Od wersji 1.900 odczytuje do 16 MiB pliku, zaczynając od podanego bajtu. Na końcu pliku zwraca mniej bajtów lub żadnych. Do plików większych niż 16 MiB. |
| `data_folder_write(path, data)` | Tworzy lub zastępuje plik o rozmiarze do 16 MiB. Najpierw zapisuje dane w pliku tymczasowym w tym samym katalogu, a następnie zmienia jego nazwę na docelową. Dzięki temu po awarii serwera pozostaje albo stary, albo nowy plik. |
| `data_folder_append(path, data)` | Dopisuje dane na końcu pliku lub tworzy plik, jeśli jeszcze go nie ma. |
| `data_folder_stat(path)` | Zwraca strukturę `DataFolderStat` z informacją, czy to plik, czy katalog, a także z rozmiarem i czasem ostatniej modyfikacji. |
| `data_folder_list(path)` | Zwraca posortowane nazwy plików i podkatalogów, oddzielone bajtem o wartości zero. |
| `data_folder_make(path)` | Tworzy katalog wraz z brakującymi katalogami nadrzędnymi. Zwraca 1, jeśli katalog powstał, lub 0, jeśli już istniał. |
| `data_folder_remove(path)` | Usuwa plik lub pusty katalog. |
| `data_folder_rename(from, to)` | Przenosi plik lub katalog. Przenoszony plik zastępuje istniejący plik docelowy. |
| `data_folder_space(path)` | Wartość `DataFolderSpace`: rozmiar dysku, ilość wolnego miejsca i to, ile może zapełnić serwer. |
| `data_folder_set_modified(path, modified)` | Ustawia czas ostatniej zmiany pliku lub folderu, w milisekundach od 1970 roku. |

Funkcje te działają w regionie, w instancji globalnej i w kontekście `NetCtx`. Ścieżkę podajesz względem katalogu danych. Nazwy oddzielasz znakiem `/`. Cała ścieżka może mieć do 512 bajtów. Pusta ścieżka oznacza sam katalog danych w operacjach `stat`, `list`, `make` i `space`. Operacje `write`, `append` i `rename` nie tworzą katalogu docelowego pliku. Jeśli wywołanie się nie powiedzie, przyczynę znajdziesz w `last_error`, np. `plugins/SetHome/homes.yml: not found`.

| Stan | Przyczyna |
| --- | --- |
| `not_found` | Brakuje pliku lub jednego z katalogów na ścieżce do niego. |
| `denied` | Ścieżka wychodzi poza katalog danych lub prowadzi przez dowiązanie, system odmawia dostępu, plik jest tylko do odczytu lub ścieżka wskazuje na plik `plugin.toml` w głównym katalogu danych wtyczki. |
| `io_error` | Inny błąd, np. brak miejsca na dysku, katalog zamiast pliku, niepusty katalog lub odczyt w całości pliku większego niż 16 MiB. |
| `budget_exceeded` | W tym ticku wtyczka wykonała już 4096 wywołań lub przesłała 64 MiB danych albo serwer czekał łącznie 15 sekund na pliki i [chunki](calling-the-host.md) wszystkich wtyczek. Limit oczekiwania jest krótszy, jeśli ustawienie `crash-hang-seconds` lub `max-tick-time` odpowiada czasowi poniżej 25 sekund. W `on_load` i `on_unload`, a dla wtyczki z [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow) w każdym ticku, limity wynoszą 65 536 wywołań i 1 GiB. Wczytywanie i wyładowywanie przy uruchamianiu i zatrzymywaniu serwera nie ma limitu czasu. |

Od wersji 1.900 `world_folder_stat(path)` i `world_folder_list(path)` mówią to samo o folderze świata serwera, dla wtyczki, która szuka tam światów: `dimensions/minecraft/the_nether` to folder Netheru. Otwarty świat ma foldery `region`, `entities`, `poi` i `data`, zanim cokolwiek w nich zapisano. Wywołania podają nazwy, rozmiary i czasy, nigdy zawartość pliku, a poza `dimensions` tylko to, co leży bezpośrednio w folderze świata.

Z uprawnieniem `world_files` wtyczka, np. tworząca kopie zapasowe, widzi cały folder świata i może go odczytywać: `world_file_open(path)` zwraca numer, `world_file_read(file, from, length, wait)` części pliku, a `world_file_close(file)` go zwalnia. Odczytywana jest kopia utworzona przez serwer, więc plik regionu jest kompletny niezależnie od tego, ile czasu zajmie to wtyczce i co zostanie w tym czasie zapisane ([D3000](../../../../decisions/D3000.md)). Dopóki kopii nie ma, odczyt zwraca `pending` lub z `wait` na nią czeka, co wstrzymuje tick. Każdy plik jest kompletny sam w sobie. Aby wszystkie pliki kopii zapasowej pochodziły z jednej chwili, użyj najpierw `save-off` i `save-all flush`, a potem `save-on`. Wtyczka ma otwartych najwyżej 16 plików. Kopie serwera zajmują razem najwyżej 1 GiB, z wyjątkiem jedynego otwartego pliku, i zawsze pozostawiają 1 GiB wolnego miejsca na dysku. Sekret świata dla `seed-protection`, `worldgen_secret.dat`, nie jest pokazywany: kto go ma, może obliczyć, gdzie są rudy. Przechowuj jego kopię samodzielnie razem z kopiami zapasowymi. Nagranie zachowuje liczbę odczytanych bajtów i ich sumę kontrolną, a nie zawartość, więc odtwarzanie, które dojdzie do odczytu, przestaje być od tego miejsca zgodne.

Serwer czeka na zakończenie operacji dyskowych tak samo jak Paper, więc wolny dysk wydłuża tick. Czas oczekiwania nie wlicza się do [budżetów wtyczki](capabilities-and-budgets.md#what-a-budget-measures) i nie może spowodować błędu wywołania.

Zapisane dane pozostają nawet wtedy, gdy wywołanie zakończy się później błędem. Podczas [wczytywania nowej wersji wtyczki](reloading.md) oraz w okresie próbnym nowego procesu przy restarcie bez rozłączania graczy serwer przechowuje zmiany w pamięci. Wtyczka widzi je już we własnych wywołaniach, ale na dysk trafiają dopiero po przejęciu pracy przez nową wersję lub nowy proces. Nagranie zawiera wyniki wszystkich wywołań, w tym zawartość plików, z wyjątkiem plików świata. Podczas odtwarzania serwer nie odczytuje ani nie zapisuje plików.

Jeśli nazwa katalogu jest taka sama jak identyfikator wtyczki, bez względu na wielkość liter, serwer nie wczytuje paczki danych z `plugins/<id>/data/`.

Od wersji 1.900 to samo uprawnienie daje wtyczce bazy danych SQLite w jej folderze danych, np. `homes.db`, którą miała w Paper, przez [wywołania baz danych](api/database.md). Służą kodowi, który ma własny sterownik bazy danych: dla wtyczki napisanej dla Calcite lepsze jest [`async_sql`](async-io.md). Obowiązują je zasady ścieżek folderu oraz jego limity bajtów i czasu, ale nie wliczają się do jego wywołań. Instrukcja, która nadal trwa, gdy minie czas ticka, kończy się z `interrupted` z SQLite, a w `on_load` lub `on_unload` podczas uruchamiania lub zatrzymywania serwera ma 10 minut. Wywołanie z `later` wstrzymuje tick najwyżej na 5 ms, wspólnych dla wszystkich wtyczek, a potem trwa dalej poza nim. SQLite sam zapisuje plik, więc zmiany nowej wersji podczas wczytywania lub okresu próbnego nie pozostają w pamięci: są od razu w pliku, nawet jeśli ta wersja nie przejmie pracy. Bazy danych starej wersji zamykają się, gdy pracę przejmie nowa.

| Wywołanie | Działanie |
| --- | --- |
| `database_open(path, flags)` | Otwiera plik lub, gdy ścieżka jest pusta, bazę danych w pamięci. |
| `database_run(database, sql, later)` | Wykonuje wszystkie instrukcje w tekście, bez zwracania ich wierszy. |
| `database_prepare(database, sql)` | Kompiluje instrukcję i podaje jej parametry i kolumny. |
| `database_step(statement, start, values, most, later)` | Wykonuje instrukcję dalej i zwraca jej następne wiersze. |
| `database_result(call, wait)` | Zwraca odpowiedź wywołania, które trwało dalej poza tickiem. |
| `database_columns(statement)` | Podaje tabelę i typ każdej kolumny. |
| `database_reset(statement, drop)` | Rozpoczyna instrukcję od nowa lub ją usuwa. |
| `database_set(database, setting, value)` | Ustawia czas czekania na blokadę lub jeden z limitów SQLite albo zatrzymuje to, co trwa. |
| `database_copy(database, name, path, restore)` | Kopiuje bazę danych do pliku lub plik do bazy danych. |
| `database_close(database)` | Zamyka bazę danych. |

Serwer przechowuje dane wtyczki oddzielnie od chunków świata. Wtyczka może też sama przechowywać chunki światów utworzonych za pomocą `world_create`. Więcej informacji znajdziesz w rozdziale o [tworzeniu światów](worlds-and-blocks.md#storage) i w [specyfikacji interfejsu dostawcy odpowiedzialnego za przechowywanie świata](../../../../plugins/STORAGE.md).

Zobacz dokumentację API [danych](api/data.md), [konfiguracji](api/config.md) i [katalogu danych](api/data_folder.md).
