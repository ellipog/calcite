---
title: Rejestry
description: Jak podczas ładowania wtyczki dodawać do rejestrów bloki, przedmioty, typy bytów, receptury i inne wpisy oraz jak widzą je klienci.
---

# Rejestry

Podczas ładowania wtyczki, jeszcze przed wczytaniem świata, możesz dodawać do rejestrów gry bloki wraz z ich stanami, przedmioty, typy bytów i inne wpisy. Nowe wpisy można dopisywać tylko na końcu rejestru. Otrzymują numery po wszystkich standardowych wpisach danego rejestru, więc żaden standardowy identyfikator liczbowy się nie zmienia. W zapisach świata wpisy mają identyfikatory z przestrzenią nazw. Dzięki temu świat zachowuje bloki i przedmioty wtyczki, nawet gdy jej aktualizacja zmieni ich numerację. Po załadowaniu wtyczek Calcite blokuje rejestry. Jeśli operator ustawił `plugin-reload-registry-policy=reconfigure`, podczas [przeładowania wtyczki bez zatrzymywania serwera](reloading.md) można dodawać lub aktualizować niektóre wpisy zgodnie z poniższym opisem.

## Przykład {#example}

Poniższy przykład definiuje blok z właściwością `lit`, który działa jak lampa redstone, oraz przedmiot służący do jego stawiania.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Atrybut | Co rejestruje |
| --- | --- |
| `@block(id, template:)` | Blok, który zachowuje się jak blok wskazany przez `template` (domyślnie `minecraft:stone`). Każde pole odpowiada jednej właściwości. Pole typu `bool` przyjmuje wartości `false` i `true`, a pole całkowitoliczbowe wartości z zakresu `@range(min, max)`. Muszą się one mieścić w typie pola, a jeśli zakres zaczyna się od wartości mieszczącej się w `i32`, nie może przekroczyć 2 147 483 647. Pole typu `String` przyjmuje wartości z `@values("a", "b")`, zapisane małymi literami, cyframi i znakiem `_`. Domyślna wartość każdego pola musi być literałem. Razem wartości te określają domyślny stan bloku. Blok może mieć do 65 536 stanów. |
| `@item(id, base:)` | Przedmiot, którego definicję tworzą nazwy pól i ich wartości domyślne. Obsługiwane pola to `max_stack` (`i32`), `components` (`String` zawierający złożony tag NBT w formacie SNBT, na przykład `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` i `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` i `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (`List<String>` zawierająca literały), `storage`, `reloadable` i `retired` (`bool`). Zamiast pola `base` możesz użyć argumentu atrybutu. Kompilacja kończy się błędem, jeśli pole ma inną nazwę lub typ albo wartość niedozwoloną przez serwer, na przykład `max_stack` spoza zakresu od 1 do 99 lub `block` albo `base` bez prawidłowego identyfikatora. |
| `@entity(id)` | Typ bytu definiowany w ten sam sposób. Dostępne pola to `template` i `display` (`String`), `width`, `height` i `eye_height` (`f32`), `category` (`String`), `tracking_range` i `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` i `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (`String` z listą 3 liczb w formacie SNBT), `mob` (`String` z tagiem złożonym w formacie SNBT), `data` (`String` z listą złożonych tagów slotów w formacie SNBT) oraz `callbacks` (`List<String>`). Podczas ładowania wtyczki serwer sprawdza `codec` każdego slotu w `data` oraz zgodność wartości `default` z tym kodekiem. |
| `@fluid(id)` | Płyn, którego kluczami definicji są pola z wartościami domyślnymi: `block` i `bucket` (`String`), `tick_rate`, `spread` i `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` lub `lava`), `fall_distance` (`f32`) oraz `translation_key` (`String`, klucz, który klient tłumaczy na nazwę, domyślnie klucz bloku). Definicje `REGISTRY_FLUID` przyjmują te same klucze. |

Klucze, których nie da się podać w polach, takie jak `resistance` bloku czy siła sygnału redstone w wybranych stanach, ustaw w osobnej części wtyczki za pomocą `registry_register` i `block_states_register`. W tym przykładzie ta sama lampa ma odporność na wybuchy równą odporności kamienia, a gdy świeci, emituje sygnał redstone o sile 15.

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Rejestracja wymaga uprawnienia `registries`. Serwer przyznaje je na żądanie w pliku `plugin.toml`, o ile operator nie odmówi jego przyznania. Przy ustawieniu `require-trusted-plugins=true` operator musi dodać wtyczkę do listy `trusted-plugins` lub jawnie przyznać jej [uprawnienie](capabilities-and-budgets.md#capabilities).

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Wywołania {#calls}

Te wywołania działają tylko w instancji globalnej podczas ładowania wtyczki. Funkcje `recipe_register` i `loot_table_add` opisano w osobnych sekcjach: [receptury](#recipes) i [tabele łupów](#loot-tables).

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Dodaje wpis do rejestru `REGISTRY_*` i zwraca jego uchwyt. Nazwa `name` należy do przestrzeni nazw wyznaczonej przez identyfikator wtyczki, więc `lamp` i `lamps:lamp` oznaczają to samo. Argument `definition` jest złożonym tagiem NBT z opisanymi poniżej kluczami. | `missing_capability` bez uprawnienia `registries`. `wrong_phase` po załadowaniu wtyczki. `bad_argument` dla nieprawidłowego rejestru, nazwy, która nie jest identyfikatorem, należy do innej przestrzeni nazw lub jest zastrzeżona (przestrzenie `minecraft` i `calcite` oraz wpisy z podstawowej gry), a także definicji, która nie jest złożonym tagiem NBT lub której nie można odczytać. Ten sam błąd występuje dla przedmiotu bez `base`, gdy brakuje uprawnienia `modded_clients`, dla bloku, którego `shown` nie jest stanem bloku z podstawowej gry, oraz dla bloku, którego zachowanie klient bez modyfikacji przewidziałby inaczej niż serwer, jeśli wtyczka nie ma `modded_clients`. `last_error` podaje, co jest nie tak z definicją. `conflict` dla zajętej nazwy. `budget_exceeded` dla definicji zbyt dużej na jedno wywołanie. |
| `block_states_register(block, properties)` | Definiuje stany bloku wtyczki i zwraca identyfikator pierwszego stanu. Kolejne stany są numerowane w systemie o mieszanej podstawie. Właściwości są uporządkowane według nazw, a ostatnia zmienia się najszybciej. | `missing_capability` przy braku uprawnienia. `wrong_phase` po załadowaniu wtyczki, po zdefiniowaniu stanów tego bloku lub po zarejestrowaniu następnego bloku. `bad_handle`, jeśli uchwyt nie wskazuje bloku dodanego przez wtyczkę. `denied` dla bloku innej wtyczki. `bad_argument` dla nieczytelnych właściwości, wartości `shown`, która nie jest stanem bloku z podstawowej gry, lub, przy braku `modded_clients`, stanu, którego zachowanie klient bez modyfikacji przewidziałby inaczej niż serwer. Możliwy jest też błąd `budget_exceeded`. |

Argument `properties` to złożony tag NBT. Zawiera `properties` z listą wartości każdej właściwości, `default` z wartościami stanu domyślnego i `states` z listą tagów złożonych. Każdy z nich podaje w `when` pasujące wartości właściwości oraz w osobnych kluczach bloku ustawienia światła, kształtu i sygnałów dla tych stanów. Nazwy i wartości właściwości mogą zawierać litery ASCII, cyfry oraz znaki `_`, `-`, `.` i `+`. Polecenia odczytują je bez cudzysłowów. Blok może mieć do 65 536 stanów. Wartości rosnące co jeden od liczby mieszczącej się w `i32`, na przykład `0`, `1` i `2`, tworzą właściwość całkowitoliczbową typu `i32`. Dlatego ciąg, który zaczyna się od liczby nie większej niż 2 147 483 647 i przekracza tę granicę, powoduje błąd `bad_argument`. Stany można też podać w definicji bloku pod tymi samymi kluczami. Zrób to przed zarejestrowaniem następnego bloku. Blok bez określonych stanów ma jeden stan.

Funkcja `id_resolve` wyszukuje po nazwie zarówno wpisy dodane przez wtyczki, jak i standardowe wpisy gry.

`calcite.registry_sets.RegistrySet` przechowuje wpisy jednego rejestru w kolejności dodawania. Dla duplikatu `add` i `add_entry` zwracają false. `names` daje kopię listy nazw, a `entries` wyszukuje je dla bieżącego wywołania.

Używaj `from_nbt` i `to_nbt` do predykatów, które przyjmują nazwę, listę nazw lub tag taki jak `#minecraft:logs`. Tag pozostaje tagiem. `contains` sprawdza aktualne paczki przez `id_in_tag`. Sprawdzenie może się nie udać podczas ładowania lub dla nieznanego tagu. Dla tagu `names` zwraca `none`, a `entries` zwraca `unsupported`. `entries` daje `not_found`, jeśli przeładowanie usunęło jedną z nazw. `contains` nadal działa dla pozostałych. W [instancji live](live-instance.md) `live_tag` podaje zawartość tagu. W wywołaniu `"feature"` można sprawdzać tylko tagi bloków, a nieistniejący tag jest pusty.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

W instancji live natywnej wtyczki `set.snapshot(ctx)` rozwija tag w kolejności pakietów lub sprawdza jawną listę w kolejności dodawania wpisów. Wynikowy `RegistrySnapshot` zawiera każdą nazwę tylko raz. Pusty tag jest prawidłowy. Brak tagu daje `not_found`, a tabele łupów i wymiary zwracają `unsupported`. Migawka tagu pomija wycofane przedmioty i zachowuje kolejność pozostałych wpisów. Dla jawnych list `set.explicit_snapshot(ctx)` działa w każdym zakresie, również w WebAssembly.

Odczytaj liczbę wpisów za pomocą `len()`, przejdź po `names()` lub sprawdź zapisaną nazwę przez `contains_name`. Użyj `contains(ctx, entry)`, aby sprawdzić bieżący uchwyt, i `entries(ctx)`, aby ponownie odszukać wszystkie nazwy. Jeśli choć jednej nie da się znaleźć, nie otrzymasz częściowej listy. Migawka zapisana w instancji live zachowuje nazwy po wykonaniu `/reload`. Aby zobaczyć zmiany, utwórz nową migawkę pierwotnego zbioru. Polecenie `/plugin reload` zastępuje instancję live i usuwa zapisane w niej migawki.

`intersection` i `difference` zachowują kolejność z lewej strony. `union` dopisuje nowe nazwy w kolejności ich występowania po prawej stronie. Łączenie różnych rejestrów daje `bad_argument` nawet przy pustych migawkach.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Wybór wariantów zwierząt {#choosing-animal-variants}

Po załadowaniu wtyczki `ctx.synced_entry_name("cat_variant", "black")` zwraca `minecraft:black`, jeśli wpis jest aktywny. Wyszukiwanie korzysta z synchronizowanego rejestru powiązanego z wywołaniem. Sam plik na dysku nie aktywuje wpisu. Nieznana nazwa lub rejestr spoza tej grupy daje `not_found`.

Użyj `calcite.variants` w regionie lub z `whole_world`, aby wybrać [zarejestrowane warianty](live-instance.md#animal-variants) dla istniejącego kota, kury, krowy, żaby, świni, wilka lub łodzika zombie. `AnimalVariants.read` odczytuje całe NBT bytu. `VariantEdit` sprawdza podane wartości `skin` i `sound` dla danego gatunku przed dodaniem jednej zmiany do kolejki z użyciem `world_write`. Żabom i łodzikom zombie można zmienić tylko wygląd.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Pominięte pola zachowują wartości. Udane wywołanie oznacza, że zmiana trafiła do kolejki. Aby potwierdzić wynik, odczytaj zwierzę ponownie w późniejszym wywołaniu zwrotnym. Zwierzęcia przywołanego wcześniej w tym samym wywołaniu nie można jeszcze odczytać ani zmienić, co daje `stale_handle`. Podaj wtedy `variant` w NBT dla `entity_spawn`.

## Zdarzenia gry {#game-events}

W dowolnym zakresie wywołaj `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")`, aby uzyskać uchwyt zdarzenia kroku. Przekaż go do `ctx.game_event_info`, aby odczytać zasięg (`range`) 16 bloków i częstotliwość (`frequency`) 1. Odczyt nie wymaga dodatkowych uprawnień. Wtyczka z instancją live może wysłać zdarzenie przez `live_game_event`.

Zasięg określa, które sekcje chunków przeszuka serwer. Każdy odbiorca sprawdza też odległość od źródła. Użyj `id_in_tag`, aby sprawdzić aktualne tagi pakietów danych. Częstotliwość 0 oznacza, że zdarzenie nie ma częstotliwości wibracji.

Od wersji API 1.122 wtyczka może określić zasięg i częstotliwość własnych zdarzeń. Przy ładowaniu przekaż do `registry_register` rejestr `REGISTRY_GAME_EVENT`, nazwę `bell` i poniższy złożony tag NBT.

```snbt
{notification:{radius:8,frequency:4}}
```

W przestrzeni nazw `camp` identyfikator to `camp:bell`. Aby czujniki słyszały dzwon, dodaj ten identyfikator do `data/minecraft/tags/game_event/vibrations.json` w paczce danych. Wtyczka w trybie live może wtedy wywołać `live_game_event` z tym identyfikatorem. Po przeładowaniu obowiązują tagi z nowych paczek.

`radius` równy 16 wystarcza dla każdego odbiorcy w grze. Sculkowy czujnik słyszy z odległości do 8 bloków, a kalibrowany czujnik, warden i allay do 16. Większa wartość daje serwerowi tylko więcej sekcji chunków do przeszukania. We wtyczce dla starszego API takie `notification` pozostaje zwykłymi danymi, a serwer zapisuje ostrzeżenie w logu.

Starsze wersje API i definicje bez `notification` rezerwują tylko nazwę. Odczyt ustawień zwraca `unsupported`, a wysłanie zdarzenia zwraca `not_found`.

## Efekty i mikstury {#effects-and-potions}

`calcite.status_effects` działa w każdym zakresie. `EffectType.read(ctx, speed, 1)` (`effect_info`) zwraca kolor i kategorię efektu Szybkość II. Lista `modifiers` wskazuje, o ile zmienia się prędkość ruchu. `potion_effects(ctx, potion, 0.5f32)` zwraca `List<ItemEffect>` z czasem trwania skróconym o połowę i zaokrąglonym w dół do pełnych ticków, ale nie krótszym niż jeden tick. Użyj `effect(ctx, dose)`, aby odczytać definicję efektu o sile danej dawki. Wywołania używają uchwytów rejestru. Nie nakładają efektów i pomijają niestandardowe efekty w butelce.

## Pliki tagów {#tag-files}

Użyj `calcite.tag_files`, aby zapisać tag w paczce danych. Zapisz JSON z `tools_file` pod zwróconą ścieżką `data/garden/tags/item/tools.json`. Podaj `TagEntry.id` bez początkowego znaku `#`. Ustaw `tag: true`, aby dołączyć inny tag z tego samego rejestru, lub `required: false`, aby pominąć odwołanie do nieistniejącego elementu.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` i `TagFile.json` zachowują kolejność i powtórzenia odwołań w jednym pliku. Domyślna przestrzeń nazw to `minecraft`. Serwer łączy paczki po kolei, rozwija zagnieżdżone tagi i zachowuje pierwsze wystąpienie każdego wpisu. Użyj `replace: true`, aby odrzucić wpisy z wcześniejszych paczek, a `live_tag`, aby odczytać aktualną zawartość tagu.

## Listy okien dialogowych {#dialog-lists}

Użyj `calcite.dialog_lists`, aby utworzyć menu w paczce danych. Zapisz zwrócony JSON w `data/garden/dialog/guide.json`, a tag zdefiniuj w `data/garden/tags/dialog/trails.json`. Jeśli odpowiedź ma trafić do wtyczki, zobacz [wirtualne okna dialogowe](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` przyjmuje identyfikator tagu dla całej listy bez znaku `#`. `Dialogs.Entries` zachowuje kolejność i powtórzenia okien wskazanych nazwą oraz zdefiniowanych bezpośrednio na liście. `DialogList.read` akceptuje też pustą listę lub pojedynczy cel. `json` zapisuje pojedynczy cel bez otaczającej go listy. Nazwy i tagi bez przestrzeni nazw otrzymują `minecraft`.

`columns` ma domyślną wartość 2 i musi być dodatnie. `button_width` ma domyślną wartość 150 i przyjmuje wartości od 1 do 1024. Aby ustawić `after_action` na `none`, ustaw `pause` na false. `DialogList.live` odczytuje wybrany plik paczki według identyfikatora. Podczas ładowania paczek serwer wyszukuje identyfikatory i tagi oraz sprawdza formatowany tekst, akcje, elementy treści i pola wejściowe.

Polecenie `/reload` ponownie odczytuje tagi i zachowuje definicje okien dialogowych wczytane przy starcie serwera. Po zmianie pliku okna dialogowego `DialogList.live` może odczytać nową wersję. Do ponownego uruchomienia serwera gracze nadal otrzymują starą wersję.

Aby pokazać listę przez [`dialog_show`](virtual-objects.md#pause-screen-dialogs) albo otwierać ją z ekranu Esc, zamień jej JSON na NBT za pomocą `to_bytes(parse_snbt("{json}")!)`. `to_bytes` jest w `calcite.kit`, a `parse_snbt` w `std.nbt`. Oba wywołania przyjmują do 64 poziomów zagnieżdżenia. Plik w paczce danych może mieć ich więcej.

## Co można zarejestrować {#what-can-be-registered}

| Rejestr | Klucze definicji |
| --- | --- |
| `REGISTRY_BLOCK` | `template` wskazuje blok z podstawowej gry, którego zachowanie przejmuje nowy blok (domyślnie `minecraft:stone`). `shown` określa stan standardowego bloku widoczny w jego miejsce dla klientów bez modyfikacji, na przykład `minecraft:oak_slab[type=top]`. Kolejne klucze to `hardness`, `resistance`, `sound` oraz `light` i `opacity` o wartościach od 0 do 15. `collision` i `outline` to listy prostopadłościanów `[x0, y0, z0, x1, y1, z1]` o współrzędnych w szesnastych częściach bloku. `support` również za pomocą prostopadłościanów określa kształt, na którym mogą stać lub z którego mogą zwisać inne bloki (domyślnie kształt kolizji). `ignite` i `burn` określają w skali od 0 do 255, jak łatwo sąsiedni ogień podpala i spala blok (domyślnie jak we wzorcu). `weak`, `strong` i `conductor` sterują sygnałem redstone, a `analog` określa, czy komparator odczytuje sygnał z bloku (domyślnie jak we wzorcu). `loot_table` wyznacza łupy. Domyślnie obowiązuje tabela o identyfikatorze bloku `<namespace>:blocks/<path>`, jeśli istnieje w paczce danych wtyczki lub świata, a w przeciwnym razie tabela wzorca. Wartość `minecraft:empty` oznacza brak łupów. `tool` określa, czy do uzyskania łupów potrzeba odpowiedniego narzędzia. `push` określa reakcję na tłok i przyjmuje wartości `push_pull`, `push`, `popped`, `immoveable` lub `ignore_entity`. `bounce` określa w skali od 0 do 1, jaką część prędkości spadania byt odzyskuje przy odbiciu. Dostępne są też `replaceable` i `random_ticks`. `solid` określa, czy blok zatrzymuje ruch, a tym samym deszcz, i czy moby uznają go za szczyt kolumny (domyślnie zależy od obecności `collision`). `suffocates` określa, czy byt z głową wewnątrz bloku się dusi, `burns` określa, czy lawa podpala blok, a `map_color` to numer koloru na mapie (domyślnie jak we wzorcu). `skylight` określa, czy światło z nieba przechodzi przez blok bez osłabienia. `occludes`, `shape_occludes` i `occlusion` sterują zasłanianiem światła i sąsiednich bloków. Zasłonięte ściany oznacza się bitami w kolejności kierunków (domyślnie jak we wzorcu). `fluid` wskazuje płyn w bloku, a `fluid_level` jego poziom. Wartość 0 oznacza źródło, od 1 do 7 coraz niższy poziom, a 8 spadający płyn. Dostępny jest też klucz `air`. `fall_damage` określa w skali od 0 do 1, jaka część obrażeń od upadku pozostaje po lądowaniu na bloku. `landing_particles` określa, czy przy lądowaniu unosi się pył (domyślnie tak), a `friction` określa śliskość. `passes_power` decyduje, czy blok będący przewodnikiem (`conductor`) przekazuje sygnał redstone z otoczenia (domyślnie tak). `wire` wyznacza strony, z których pył redstone łączy się z blokiem. Przesuń bitowo 1 w lewo o numer kierunku od pyłu do bloku (0 w dół, 1 w górę, 2 na północ, 3 na południe, 4 na zachód, 5 na wschód). Wartość 64 oznacza pył o blok wyżej lub niżej. `pathfindable` określa, czy moby mogą wytyczać drogę przez blok. `picked` wskazuje przedmiot otrzymywany po wybraniu bloku. `absorbs` wymienia typy rzucanych przedmiotów, takich jak `minecraft:egg`, które po trafieniu w blok znikają bez dodatkowych skutków. `no_flow` wskazuje oś `x` lub `z`, wzdłuż której płyn nad blokiem nie może płynąć, albo trzy przesunięcia od -1 do 1 do bloku, z którego ma pochodzić wartość `no_flow`. `plain_rail` ogranicza działanie toru do cech wspólnych wszystkim torom, nawet jeśli wzorzec ma dodatkowe funkcje. `door` określa, czy moby, ładunki wiatru i drabiny traktują blok jak drewniane drzwi (`wooden`), żelazne drzwi (`iron`) czy klapę (`trapdoor`). Uwzględniają przy tym `open`, `half`, `facing` i `powered`, a otwarcie zlecają wtyczce przez funkcję zwrotną `open`. `collision_for` to tag złożony z odrębnymi kształtami kolizji dla `player`, `item` i `minecart`, jeśli różnią się od zwykłego kształtu. Przy włączonym `scaffold` kolizja działa jak na rusztowaniu. Obejmuje tylko byty, które znajdują się nad blokiem i nie poruszają się w dół. Skradanie pozwala zejść niżej. `counts_as` wskazuje klucz w zapisanych danych bytu blokowego, pod którym znajduje się zastępczy stan bloku (`{id, properties}`). Stan ten określa śliskość, twardość, głośność, odporność na wybuchy, narzędzie do wydobycia, amortyzację upadku, możliwość zniszczenia przez bossów i wpływ na stół do zaklinania. `turned`, `left_right` i `front_back` określają [stany po przekształceniu](#blocks-that-turn) przy obrocie lub odbiciu lustrzanym struktury. `own_shape` pozwala wtyczce przypisać poszczególnym blokom własne prostopadłościany przez `live_block_boxes` (domyślnie wyłączone). Przy pustym `collision` wyznaczają one tylko obrys. `weathers` wskazuje blok, w który ten blok losowo się zmienia, tak jak miedź podczas utleniania. `age` określa stopień tego procesu od 0 do 3, a `waxed` wskazuje blok powstający po użyciu plastra miodu. `block_entity` określa typ bytu blokowego. W stanach bez takiego bytu `has_block_entity` ma wartość fałsz. `container` określa, czy leje, podajniki i wytwarzacze mogą wkładać i wyjmować stosy zgodnie z odpowiedzią instancji live wtyczki na `container_read`. `item` wskazuje przedmiot otrzymywany po wybraniu bloku, którym można też połączyć dwa półbloki w pełny blok. Domyślnie jest to pierwszy przedmiot wtyczki, którego pole `block` wskazuje ten blok. Jeśli żaden nie pasuje, blok nie ma przypisanego przedmiotu. Definicja obejmuje też stany bloku. |
| `REGISTRY_ITEM` | `max_stack` przyjmuje wartości od 1 do 99 (domyślnie 64). `components` określa komponenty danych wspólne dla wszystkich stosów, o ile dany stos ich nie nadpisze. `block` wskazuje blok stawiany wtedy, gdy wtyczka sama nie obsłuży użycia przedmiotu. Obowiązują reguły wzorca `template` tego bloku. Półbloki łączą się w pełny blok, schody się obracają, mur łączy się z sąsiednimi blokami, a drzwi otrzymują górną połowę. `base` wskazuje przedmiot z podstawowej gry pokazywany w jego miejsce klientom bez modyfikacji. `creative` określa, czy gracz w trybie kreatywnym może utworzyć przedmiot (domyślnie tak). `use_duration` to czas użycia w tickach, co najmniej 1 (domyślnie według komponentów). `crafting_remainder` wskazuje przedmiot pozostały po zużyciu jednej sztuki przy wytwarzaniu, warzeniu mikstur lub jako paliwa. `can_fit_inside_container` określa, czy można umieścić przedmiot w przedmiocie-kontenerze, takim jak skrzynka shulkera; domyślnie false, gdy jego blok jest skrzynką shulkera, i true w pozostałych przypadkach. Ustaw `swings` na fałsz, jeśli ręka gracza trzymająca przedmiot ma pozostać nieruchoma, a `breaks_blocks` na fałsz, jeśli gracz z tym przedmiotem w głównej ręce nie może niszczyć bloków. `callbacks` to lista funkcji zwrotnych wybranych spośród `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` i `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | Oprócz `codec`, `persistent` i `synced` możesz podać `predicate`, czyli powiązany z komponentem predykat przedmiotu do użycia w poleceniach i paczkach danych. Klucz `id` określa jego nazwę w `minecraft:data_component_predicate_type`, `field` wskazuje pole rekordu kodeka porównywane z podaną wartością, a `default` określa wartość tego pola dla stosu bez komponentu. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks` wymienia bloki, w których może występować byt tego typu. Dostępne są też `ticks` oraz `sync`. Ten ostatni klucz określa, czy gracze śledzący chunk otrzymują zmiany. |
| `REGISTRY_ENTITY_TYPE` | `mob` [czyni go mobem](entities.md#mobs). `template` wskazuje standardowy typ pokazywany klientom, które nie znają typu wtyczki. Wartości `width` i `height` muszą być skończone i wynosić co najmniej 0 (dopuszczalne jest 0 × 0, jak w standardowym typie `marker`). Dostępne są też `eye_height` i `category`. `tracking_range` podaje się w chunkach, a `update_interval` w tickach. Kolejne klucze to `fire_immune`, `summonable` oraz `sync_velocity`, który określa, czy serwer wysyła zmiany prędkości (domyślnie tak). `no_gravity` wyłącza grawitację, a `no_physics` pozwala bytowi przenikać przez bloki, gdy przesuwa go wtyczka. `held` to punkt `[x, y, z]` liczony od stóp bytu, w którym podtrzymuje go pojazd lub wierzchowiec. `saved` określa, czy byt i jego pasażerowie są zapisywani razem z chunkiem (domyślnie tak). `solo_rider` określa, czy przy wyjściu z gry gracz będący jedynym pasażerem zabiera byt ze sobą, jak w przypadku konia, zamiast zostawiać go w chunku (domyślnie tak). `attached` określa, czy byt wisi na bloku jak obraz (domyślnie nie). Próba przesunięcia lub popchnięcia go przez tłok, shulkera lub inny obiekt wywołuje wówczas `hurt` z typem obrażeń `minecraft:generic_kill` zamiast go przesunąć. Wybuch, który nie niszczy bloków lub którego źródło znajduje się w wodzie, nie dosięga takiego bytu. `pickable` określa, czy strzały i inne pociski, haczyki wędek oraz włócznie mogą trafić w obszar kolizji bytu i wywołać `hurt`, gdy zadają obrażenia (domyślnie nie). `ignore_rider_moves` pozwala ignorować położenie pojazdu zgłaszane przez klienta pasażera. Przydaje się w przypadku pojazdu, którego ruch każdy klient oblicza samodzielnie, a pozycję ustala wtyczka. Gdy opcja jest wyłączona (domyślnie), serwer zapisuje w dzienniku rozbieżności większe niż jeden blok i odsyła poprawną pozycję. Gdy jest włączona, pozycja różniąca się od serwerowej jedynie zeruje licznik bezczynności gracza. `pick_item` wskazuje przedmiot, który gracz otrzymuje po wybraniu bytu środkowym przyciskiem myszy. `data` zawiera własne sloty synchronizowanych danych bytu. |
| `REGISTRY_FLUID` | `block` wskazuje blok reprezentujący płyn. Jego właściwość `level` określa poziom płynu. Wartość 0 oznacza źródło, od 1 do 7 coraz niższy poziom, a 8 spadający płyn. Bez bloku płyn się nie rozlewa. `bucket` wskazuje wiadro, które gracze i dozowniki mogą napełniać i opróżniać. `tick_rate` to liczba ticków między kolejnymi krokami symulacji (domyślnie 5). `spread` określa zasięg przepływu po płaskim podłożu od 1 do 8 (domyślnie 4). Reguły podstawowej gry nie przewidują odległości od 4 do 6, więc dają one zasięg 3. Dla wody zasięg wynosi 7. `slope_distance` określa, jak daleko płyn szuka drogi w dół, od 1 do 8 (domyślnie 4). `source_conversion` określa, czy dwa źródła tworzą trzecie (domyślnie tak). `turns_lava` zawiera dwa stany bloków, na przykład `minecraft:oak_log[axis=x]`, w które przy kontakcie z płynem zamieniają się odpowiednio źródło lawy i płynąca lawa. `physics` określa zasady ruchu w płynie. Wartość `none` oznacza ruch jak w powietrzu (domyślnie), `water` pozwala pływać, unosić się i tonąć jak w wodzie, a `lava` spowalnia ruch jak w płytkiej lawie, ale nie podpala bytów i sprawia, że przedmioty toną. `translation_key` to klucz, który klient tłumaczy na nazwę (domyślnie klucz bloku, `block.<namespace>.<path>`). `fall_distance` określa w skali od 0 do 1, jaka część przebytej drogi spadania pozostaje po każdym ruchu w płynie (domyślnie 0 dla `water`, 0,5 dla `lava` i 1 dla `none`). Inny płyn może zająć jego miejsce tylko wtedy, gdy paczka danych wtyczki doda jego blok do tagu `minecraft:washed_away_by_fluids`, do którego należą też woda i lawa. Wszystkie wtyczki mogą dodać łącznie do 29 płynów. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | Opcjonalny tag `notification` zawiera dokładnie dwie liczby całkowite, `radius` od 0 do 128 oraz `frequency` od 0 do 15. Przy tych ustawieniach pełny identyfikator może mieć do 256 bajtów. |
| `REGISTRY_SOUND_EVENT` | `range` określa stały zasięg słyszalności dźwięku. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec` oraz `fallback`, czyli zastępczy typ argumentu z podstawowej gry (domyślnie `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category` o wartości `beneficial`, `harmful` lub `neutral`, `color` w formacie `0xRRGGBB` oraz `instant`. `modifiers` to lista tego, co efekt zmienia, dopóki trwa, każda pozycja z `attribute`, atrybutem z gry podstawowej, który może wystąpić tylko raz, `amount`, czyli wartością na poziom, i `operation`: `add_value` (domyślnie), `add_multiplied_base` lub `add_multiplied_total`. Za wszystko inne odpowiada wtyczka. Gracze i moby zachowują go po zapisie, a `/effect` nadaje go po ID. Klient dowiaduje się o nim tylko wtedy, gdy zawiera go mapowanie. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id` wskazuje grafikę w atlasie `map_decorations` klienta (domyślnie identyfikator samego wpisu). `show_on_item_frame` określa, czy znacznik jest widoczny na mapie w ramce (domyślnie nie). `track_count` określa, czy znacznik wlicza się do limitu 256 dekoracji, po przekroczeniu którego nie można już dodawać sztandarów do mapy (domyślnie nie). Aby umieścić taki znacznik na mapie, użyj [`live_map_mark`](live-instance.md#marks-on-maps). Klient, który nie zna tego typu, nie otrzymuje takich znaczników. |

Jeśli we wpisie brakuje klucza, obowiązuje jego wartość domyślna. Host zachowuje też klucze, których nie rozpoznaje. Dla bloków i typów bytów możesz dodatkowo podać `callbacks`, czyli opisaną poniżej listę metod obsługiwanych przez wtyczkę. Biomy, typy wymiarów i typy obrażeń zachowują podaną definicję, czyli zawartość wpisu z paczki danych. Podaj wszystkie klucze z pliku vanilla, które odczytują klienty, bo inaczej klient nie dołączy do gry. Host sprawdza [zaklęcia](#enchantments) tym samym kodekiem co w paczkach danych.

Typy obrażeń z wtyczek następują po typach z wybranych pakietów. Pakiet może uwzględnić `frost:chill` w `data/minecraft/tags/damage_type/is_freezing.json`. Tag i zarejestrowana definicja działają od pierwszego trafienia. Pakiet i wtyczka nie mogą definiować tego samego typu.

Gdy serwer łączy przedmioty w stosy lub sprawdza dokładne dopasowanie, porównuje zapisane wartości NBT komponentów danych wtyczki. Wtyczka może więc rozróżniać na przykład `"red"` i `"#FF5555"` w polu `color`. W komponencie `minecraft:custom_name` oba zapisy nadal oznaczają ten sam kolor tekstu.

Blok, którego definicja ma `container`, jest też osiągalny dla instancji live innej wtyczki tylko wtedy, gdy definicja ma `container_shared: 1b`; bez tego te wywołania zwracają `not_found`, a instancja bloku nie jest pytana, choć leje, podajniki i wytwarzacze nadal do niego docierają.

Blok, którego definicja ma `storage: 1b`, pozwala instancjom innych wtyczek korzystać z jego magazynu zasobów przez `live_storage_read` i `live_storage_move` z podanym `StorageKind`: przedmiot, płyn lub energia. Jego instancja odpowiada na `storage_read` i `storage_move`, a dla nieobsługiwanych rodzajów nie zwraca niczego. Bez `storage` takie wywołania dają `not_found`, a instancja bloku nie jest pytana. Interfejs `container` oparty na slotach pozostaje osobny, dla lejów i ekwipunków. Wtyczka po stronie wywołującej może użyć magazynów z typami z [`calcite.transfer`](live-instance.md#containers-and-stacks).

Definicja przedmiotu również może mieć `storage: 1b`. Instancje innych wtyczek mogą wtedy odczytywać i zmieniać jego zawartość przez `live_item_storage_read` i `live_item_storage_move`. Zobacz [Instancje live](live-instance.md#containers-and-stacks).

### Biomy i typy wymiarów {#biomes-and-dimension-types}

Światy znają wpisy wtyczki w `REGISTRY_BIOME` i `REGISTRY_DIMENSION_TYPE` tak samo jak wpisy vanilla. [`world_create`](worlds-and-blocks.md) przyjmuje typ wymiaru wtyczki. Zapisy sekcji, edycje, dostawcy generowania świata, `/fillbiome` i `/locate biome` przyjmują jej biomy, a w chunkach zapisuje się je pod nazwą.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` i `height` muszą być wielokrotnościami 16, a świat musi mieścić się między -2032 a 2032. W przeciwnym razie świat się nie otworzy.
- Generatory vanilla nie umieszczają biomu wtyczki. Do świata wstawia go sama wtyczka.
- Bez wtyczki chunk zapisany z jej biomem ma w tym miejscu `minecraft:plains`.
- Nie wymieniaj ich w tagu paczki danych. Tagi wczytują się przed tymi wpisami, więc serwer się nie uruchomi.

### Obracanie i odbijanie bloków {#blocks-that-turn}

Gdy polecenie `/place`, blok struktur, blok układanki lub generator świata umieszcza obróconą albo odbitą lustrzanie strukturę, odpowiednio zmieniają się stany standardowych bloków. Tak samo działa `blocks_transform`. Blok wtyczki pozostaje bez zmian, chyba że w jego definicji określisz, w jaki stan ma przejść każdy z jego stanów.

| Klucz | Przekształcenie |
| --- | --- |
| `turned` | Ćwierć obrotu zgodnie z ruchem wskazówek zegara. Dwa takie kroki dają pół obrotu, a trzy odpowiadają ćwierci obrotu w przeciwną stronę. |
| `left_right` | Odbicie lustrzane w osi lewo–prawo. Północ i południe zamieniają się miejscami. |
| `front_back` | Odbicie lustrzane w osi przód–tył. Wschód i zachód zamieniają się miejscami. |

Każdy z tych kluczy zawiera tablicę liczb całkowitych, po jednej dla każdego stanu bloku, w kolejności nadanej przez `block_states_register`. Numer 0 oznacza pierwszy stan. W poniższym przykładzie kolejne kierunki bloku to `north`, `east`, `south` i `west`.

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

Lista o niewłaściwej długości lub zawierająca numer, który nie odpowiada żadnemu stanowi bloku, powoduje błąd `bad_argument`. Jeśli definicja zawiera `properties`, błąd zwraca `registry_register`, a w przeciwnym razie `block_states_register`. Blok bez zdefiniowanych stanów się nie obraca.

## Zaklęcia {#enchantments}

Z uprawnieniem `registries` zarejestruj `Enchantment` podczas ładowania lub przekaż pola paczki danych jako NBT do `registry_register(REGISTRY_ENCHANTMENT, ...)`. Serwer wykonuje obsługiwane efekty z podstawowej gry podane w `effects`. Do nakładania własnego efektu statusu użyj procedury obsługi zdarzenia we wtyczce. W tym przykładzie wtyczka używa też `events` i `world_write`, aby przy każdej próbie ataku przyznać jeden punkt doświadczenia za poziom, nawet jeśli cel nie odniesie obrażeń.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Trzymając miecz, wypróbuj `/enchant @s runes:edge 2`. Funkcja `level_on` odczytuje poziomy aktywne, `stored_in` zapisane, a `book` tworzy zaklętą książkę. `Levels.of` wybiera komponent dla `ItemEdit`. W `Levels.set` wartość 0 usuwa zaklęcie, a wartości od 1 do 255 ustawiają poziom bez sprawdzania zwykłych ograniczeń i konfliktów. Wywołaj `Levels.put` przed utworzeniem stosu.

Po wczytaniu sprawdź typ przedmiotu za pomocą `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) z modułu `calcite.enchantments`. Dodaj `primary: true`, aby sprawdzić, czy przedmiot należy do podstawowych. Przy wyborze według poziomów ten warunek jest pomijany dla zwykłej książki (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) sprawdza wykluczenia w obu kierunkach i uznaje dwa takie same zaklęcia za konflikt. Do sprawdzania aktywnych lub zapisanych poziomów służy `levels.conflicts(ctx, id)`. Nieznana nazwa powoduje błąd nawet wtedy, gdy wcześniej wykryto konflikt.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) zwraca niezależną listę `List` par (pełny identyfikator zaklęcia, poziom) w kolejności wyboru dla kosztu 20 poziomów i ziarna 42. Przy wyborze używa wartości `enchantable` stosu oraz `minecraft:in_enchanting_table`. Podaj `tag: ""`, aby uwzględnić wszystkie zaklęcia. Brak tagu powoduje błąd. Jeśli żadne zaklęcie nie spełnia warunków, lista jest pusta. W przypadku zwykłej książki podgląd pokazuje poziomy, które można zapisać. Przed połączeniem sprawdź osobno istniejące poziomy. Podgląd pozostawia przedmiot, ekwipunek, doświadczenie i ziarno gracza bez zmian. Podgląd kończy się przed ostatnimi krokami stołu do zaklinania. Jeśli stół wybierze kilka zaklęć dla zwykłej książki, losowo usuwa jedno z nich. Jeśli pozostało jakieś zaklęcie, losuje wskazówkę.

Klient bez modyfikacji dostaje wpis podczas konfiguracji. Dodaj ID do `#minecraft:in_enchanting_table` w paczce danych, aby udostępnić zaklęcie na stole do zaklinania. Zachowaj to samo ID po ponownym uruchomieniu. Powtórzone ID w paczce zatrzymuje ładowanie, a przeładowanie nie może usunąć zaklęcia.

Zaklęcie może wskazywać na przedmioty, bloki, typy bytów, dźwięki i efekty statusu, które wtyczka zarejestruje później. W kopii wysyłanej do klienta bez modyfikacji serwer pomija efekty, których klient nie potrafi odczytać. Jeśli po załadowaniu paczek nadal brakuje wskazanego wpisu, Calcite zgłasza ostrzeżenie i pomija odpowiednią część. Od API 1.56 przy nieprawidłowej definicji sprawdź `last_error` po błędzie `bad_argument`. Starsze wtyczki, w tym te dla wersji 1.0, nadal mogą przekazać zero bajtów lub dowolny złożony tag NBT. Calcite zachowuje pola, które da się odczytać, dla pozostałych stosuje wartości domyślne i raz ostrzega o każdej takiej definicji.

Jeśli przy starcie brakuje wtyczki lub paczki, znany przedmiot zachowuje poprawne poziomy niestandardowych zaklęć w polu `calcite:inactive_enchantments` w głównym tagu stosu, oddzielnie od `custom_data`. Gdy definicja powróci, zwykły kodek przywraca poziomy przy odczycie zapisanego przedmiotu lub zwróceniu stosu ze schowka wtyczki. Jawne usunięcie komponentu ma pierwszeństwo. W pozostałych przypadkach aktualny poziom ma pierwszeństwo przed zapisanym poziomem o tym samym ID.

Od API 1.56 `ItemEdit` i `inventory_set` mogą zachować pole przy kopiowaniu stosu. W nowym stosie go nie ma. W starszych wersjach API Calcite ukrywa je przy odczycie ekwipunku i w polach zdarzeń zawierających przedmioty. Może zachować poziomy, gdy wtyczka odczyta stos i w tym samym wywołaniu zapisze jego zmodyfikowaną wersję w tym samym slocie. Przy kopiowaniu do innego slotu poziomy mogą zniknąć. Przed usunięciem typów przedmiotów lub powrotem do starszej wersji serwera zrób kopię zapasową.

## Funkcje zwrotne {#callbacks}

Dla każdej funkcji zwrotnej wymienionej w `callbacks` host wysyła do wtyczki, która zarejestrowała blok lub typ bytu, wywołanie rodzaju `callback`. Celem jest uchwyt wpisu danego typu w rejestrze. Dane wejściowe zaczynają się od bitu funkcji zwrotnej zapisanego jako `u32` w porządku little-endian. Po nim następują dane w formacie właściwym dla tej funkcji.

| Funkcja zwrotna | Kiedy jest wywoływana | Odpowiedź |
| --- | --- | --- |
| Blok `neighbor` | Po obsłudze przez wzorzec, gdy zmienia się sąsiedni blok. | Opóźnienie lub brak odpowiedzi. |
| Blok `tick` | Po obsłudze przez wzorzec, gdy nadchodzi zaplanowany tick bloku. | Opóźnienie lub brak odpowiedzi. |
| Blok `random_tick` | Po obsłudze przez wzorzec, podczas losowego ticka bloku. Losowe ticki są domyślnie włączone dla każdego stanu, chyba że jego definicja stanowi inaczej. | Opóźnienie lub brak odpowiedzi. |
| Blok `place` | Po obsłudze przez wzorzec, gdy blok zostaje postawiony. | Opóźnienie lub brak odpowiedzi. |
| Blok `use` | Przed obsługą przez wzorzec, gdy gracz używa bloku. | Zwróć 1, jeśli wtyczka obsłużyła użycie i należy pominąć działanie wzorca. W przeciwnym razie nie zwracaj nic. Nawet przy pustej odpowiedzi obsługa kliknięcia kończy się tutaj, jeśli wywołanie zmieniło zawartość ręki gracza. |
| Blok `break` | Po obsłudze przez wzorzec, gdy poza trybem kreatywnym gracz niszczy blok czymś, co pozwala go wydobyć. W podstawowej grze odpowiada temu `playerDestroy`. | Brak. |
| Blok `remove` | Gdy inny blok zajmuje jego miejsce. | Brak. |
| Blok `shape` | Po obsłudze przez wzorzec, gdy sąsiedni blok zmienia kształt. | Brak. |
| Blok `inside` | Raz na tick, gdy obszar kolizji bytu nachodzi na przestrzeń bloku. | Brak. |
| Blok `land` | Przy każdym ruchu bytu stojącego na tym bloku. | Brak. |
| Blok `step_on` | W każdym ticku, w którym byt ma kontakt z podłożem na tym bloku. | Brak. |
| Blok `fall_on` | Gdy po upadku byt ląduje na bloku, zanim otrzyma obrażenia od upadku, a w przypadku wagonika, zanim otrzymają je pasażerowie. | Zwróć 1, aby zapobiec obrażeniom, lub nie zwracaj nic, aby o obrażeniach decydowało `fall_damage` bloku lub stan wskazany przez `counts_as`. Odpowiedź nie ma wpływu na spadający blok ani na wybuchający wagonik z TNT. |
| Blok `projectile` | Gdy pocisk trafia w blok. | Brak. |
| Blok `minecart` | Gdy po bloku będącym torem przejeżdża wagonik. | Brak. |
| Blok `neighbor_changed_entity` | Gdy zmienia się to, co komparator odczytuje z sąsiedniego bloku, na przykład stosy w kontenerze. | Brak. |
| Blok `before_break` | Zanim gracz zniszczy blok, również w trybie kreatywnym. Blok i jego byt blokowy wciąż są na miejscu. | Zwróć 1, aby zachować blok, lub nie zwracaj nic. |
| Blok `pick` | Gdy gracz wybiera blok. Funkcja zastępuje wybór przedmiotu z pola `picked`. | Stos do pobrania, poprzedzony długością zapisaną jako `u32` w porządku little-endian. Nie zwracaj nic, jeśli gracz nie ma otrzymać przedmiotu. |
| Blok `drops` | Zamiast tabeli łupów, zanim z bloku wypadną przedmioty. Jeśli blok niszczy gracz, blok i jego byt blokowy wciąż są na miejscu. | Stosy, które mają wypaść z bloku. Każdy poprzedź jego długością zapisaną jako `u32` w porządku little-endian. |
| Przedmiot `use_tick` | W każdym ticku, w którym gracz nadal używa przedmiotu. | Brak. |
| Przedmiot `finish` | Gdy upłynie pełny czas użycia przedmiotu. | Zwróć 1, jeśli wtyczka obsłużyła działanie przedmiotu. Jeśli nie zwrócisz nic i po wywołaniu gracz nadal trzyma ten sam przedmiot, serwer zużyje go zgodnie z `minecraft:consumable`. |
| Przedmiot `release` | Gdy gracz wcześniej przestanie używać przedmiotu. | Zwróć 1, jeśli przerwanie użycia odniosło skutek, lub nie zwracaj nic. |
| Przedmiot `stacked_on` | Gdy gracz klika slot, trzymając przedmiot na kursorze. W trybie kreatywnym kliknięcia we własnym ekwipunku obsługuje klient. | Nowy stos w slocie, a następnie nowy stos na kursorze. Każdy poprzedź jego długością zapisaną jako `u32` w porządku little-endian. Nie zwracaj nic, aby zachować zwykły efekt kliknięcia. |
| Przedmiot `stacked_on_me` | Gdy gracz klika slot z tym przedmiotem, a stos na kursorze nie obsłużył kliknięcia. | Tak jak w `stacked_on`. |
| Byt `tick` | Tuż po ticku danego bytu, na zakończenie jego tury. | Brak. |
| Byt `physics` | Po `tick`, z informacjami o położeniu i ruchu bytu. | Wektor przesunięcia `Vec3`. Każda składowa musi być skończona i mieć wartość bezwzględną najwyżej 10 bloków. Serwer zatrzymuje byt na przeszkodach. Pusta odpowiedź pozostawia go w miejscu. |
| Byt `interact` | Przed domyślną obsługą interakcji gracza z bytem. | Zwróć 1, jeśli wtyczka obsłużyła interakcję i należy pominąć domyślne działanie. W przeciwnym razie nie zwracaj nic. |
| Byt `collide` | Gdy inny byt na niego nachodzi. Żaden z nich nie zostaje odepchnięty. | Brak. |
| Byt `hurt` | Gdy byt zostaje trafiony, po wywołaniu ewentualnego dostawcy mechaniki walki. Funkcja otrzymuje typ obrażeń, napastnika i wielkość obrażeń. | Zwróć 1, aby przyjąć trafienie. Wartość 0 lub pusta odpowiedź oznacza zignorowanie trafienia, więc byt typu bez tej funkcji nie może otrzymać obrażeń. |

Opóźnienie to liczba od 1 do 72 000 ticków zapisana jako `u32` w porządku little-endian. Po tym czasie blok otrzyma kolejny tick, o ile nadal będzie w tym samym stanie. Odpowiedź niezgodna z wymaganym formatem powoduje błąd wywołania. Nieudane wywołanie niczego nie zmienia.

Wywołania wykonują się w wątku ticka, w regionie bloku lub bytu, i obciążają budżet na tick. Mogą odczytywać bloki w swoim regionie za pomocą `block_get`, `blocks_read` i `world_top_y`, zmieniać je za pomocą `block_set` i `blocks_write` oraz korzystać z [funkcji obsługujących byty](entities.md#calls) w tym regionie. Zmiany trafiają do kolejki za oczekującymi już wywołaniami. Funkcje `use`, `before_break`, `break` i `interact` działają w trakcie akcji gracza, podobnie jak `fall_on` przy upadku gracza i `drops` przy wydobywaniu przez niego bloku. Jeśli podczas swojego ticka byt wyzwoli `inside`, `land`, `step_on`, `fall_on` lub `minecart`, serwer wywoła te funkcje po zakończeniu ticków wszystkich bytów w danym świecie, w kolejności ich ticków. Pozostałe funkcje zwrotne bloku trafiają do kolejki danego świata. Serwer wywołuje je w kolejności zgłoszeń na koniec etapu, który je wyzwolił, na przykład zaplanowanego ticka lub obsługi pakietu gracza. Kolejne wywołania zlecone przez te funkcje trafiają na koniec kolejki. Po 512 wywołaniach serwer przerywa łańcuch i zapisuje w dzienniku, co pominął.

Jeśli wtyczka ma uprawnienie `live`, te wywołania trafiają do jej [instancji live](live-instance.md#what-a-change-sets-off). Mogą korzystać z funkcji `live_*` i nie obciążają budżetu na tick.

W SDK atrybuty `@block` i `@entity` przyjmują dla każdej funkcji zwrotnej argument z przedrostkiem `on_`, który wskazuje nazwę wywoływanej funkcji. Atrybuty dodają tę funkcję zwrotną do listy `callbacks`.

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

Funkcje bloku `on_neighbor`, `on_tick`, `on_random_tick` i `on_place` zwracają opóźnienie. Wartość 0 oznacza, że nie należy planować kolejnego ticka. Funkcja bloku `on_use` i funkcja bytu `on_interact` informują, czy obsłużyły interakcję. Funkcja bloku `on_break` oraz funkcje bytu `on_tick` i `on_collide` niczego nie zwracają. Funkcja bytu `on_physics` zwraca wartość typu `Vec3?`, a `on_hurt` określa, czy byt przyjmuje trafienie.

W tym przykładzie błędny ognik unosi się o 0,02 bloku na tick i jest odporny na wszystkie obrażenia poza magicznymi.

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

W definicji bloku wtyczki pole `block_entity` wskazuje typ bytu blokowego. Przy ustawieniu `ticks: 1b` w definicji tego typu serwer wywołuje funkcję zwrotną wtyczki, która go zarejestrowała, w każdym ticku, w którym dany byt blokowy podlega aktualizacji. Obowiązuje kolejność przetwarzania bytów blokowych. Celem jest uchwyt wpisu typu bytu blokowego. Dane wejściowe to `BLOCK_CALLBACK_TICK`, a następnie `BlockTickCall`. Odpowiedź musi być pusta. Do obsługi zapisanych danych służą `block_entity_nbt_read` i `block_entity_nbt_merge`. Przy domyślnym ustawieniu `sync: 1b` serwer wysyła zmiany i początkowe dane chunka do klientów, dla których zdefiniowano mapowanie tego typu lub jego odpowiednik z podstawowej gry.

## Archetypy kostek siarki {#sulfur-cube-archetypes}

Za pomocą `calcite.sulfur` określisz działanie bloku po połknięciu przez kostkę siarki. Zapisz JSON z `cube_file` pod zwróconą ścieżką w paczce danych. `Archetype.read` przyjmuje bezpośrednio JSON. `Archetype.live` używa `live` do odczytu pliku z wybranej paczki o najwyższym priorytecie. Jeśli pliku brakuje, zwraca `not_found`.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` przyjmuje nazwę tagu bez początkowego znaku `#`. Osobny tag przedmiotów `#minecraft:sulfur_cube_swallowable` określa, które przedmioty kostka może połknąć. Do jednego przedmiotu może pasować kilka archetypów.

`ExplosionSettings.fuse` to dodatnia liczba ticków. `SoundSettings.push_sound_cooldown` podaje się w sekundach. Za pomocą `DamageAmount` ustawisz stałe obrażenia przy kontakcie lub wybierzesz rozkład jednostajny, ograniczony normalny albo trapezowy. `location_based_effects` zachowuje JSON każdego efektu i jego opcjonalnego warunku. Podczas ładowania paczki serwer sprawdza ich zawartość oraz odwołania do rejestru.

## Typy obrażeń {#damage-types}

Przygotuj paczkę danych za pomocą `calcite.damage_types`. Zapisz JSON zwrócony przez `frost_file` pod ścieżką zwróconą przez tę funkcję, czyli `data/bells/damage_type/frost.json`. Gdy serwer wczyta paczkę, przekaż `bells:frost` do `live_entity_hurt`. Pole `message_id` to końcówka klucza tłumaczenia komunikatu o śmierci.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` odczytuje JSON, a `DamageType.live` odczytuje wybrany plik paczki. Żadna z tych funkcji nie zmienia rejestru. Wartość `exhaustion` musi mieścić się w zakresie skończonych liczb typu `f32`. `DamageType.json` pomija pola `effects` i `death_message_type`, gdy mają wartości domyślne, odpowiednio `hurt` i `default`. Tagi typów obrażeń zapisz w osobnych plikach.

## Klienci {#clients}

Rejestry biomów, typów wymiarów, zaklęć i typów obrażeń podlegają synchronizacji. Podczas konfiguracji serwer wysyła je każdemu klientowi wraz z wpisami dodanymi przez wtyczki.

Pozostałych rejestrów serwer nie wysyła podczas konfiguracji. Bloki, przedmioty z polem `base` i byty z polem `template` mają odpowiedniki w podstawowej grze. W drzewie poleceń własny typ argumentu wtyczki zastępuje typ wskazany w `fallback`. Klient z modami może korzystać z własnych identyfikatorów dzięki [mapowaniu](raw-packets.md#registry-remapping) dla danego połączenia.

### Bloki w klientach bez modyfikacji {#blocks-on-vanilla-clients}

Każdy stan bloku wtyczki trafia do klienta jako stan bloku z podstawowej gry. Jest to stan wskazany przez `shown` albo domyślnie stan wzorca o tych samych wartościach wspólnych właściwości. Jeśli w `shown` pominiesz właściwość dostępną w wyświetlanym bloku, przyjmie ona wartość ze stanu bloku wtyczki. Dla własnego typu bytu blokowego wtyczki serwer sprawdza, jak klient widzi powiązane z nim bloki. Jeśli wszystkim odpowiada ten sam typ bytu blokowego z podstawowej gry, serwer wysyła byt pod tym standardowym typem. W przeciwnym razie go nie wysyła.

Właściwość o tej samej nazwie co we wzorcu nadaje każdemu stanowi zachowanie odpowiadającego mu stanu wzorca. Na przykład blok oparty na `minecraft:redstone_lamp` z właściwością `lit` po włączeniu emituje światło o poziomie 15. Blok oparty na `minecraft:oak_door` z właściwościami drzwi ma w każdym stanie kształt odpowiadający położeniu drzwi. Jeśli wzorzec nie obsługuje danej wartości właściwości, obowiązuje jego wartość domyślna. Klucze podane w definicji mają pierwszeństwo przed kluczami wzorca.

Klient bez modyfikacji sam przewiduje część cech i zachowań bloku. Należą do nich kształt kolizji i obrys, emitowane światło i nieprzezroczystość, zawarty w bloku płyn, możliwość zastąpienia bloku, jego twardość oraz efekt użycia. Jeśli stan bloku różni się pod którymkolwiek z tych względów od stanu pokazywanego klientowi, serwer odrzuca blok, chyba że wtyczka ma uprawnienie `modded_clients`. W przeciwnym razie klient bez modyfikacji inaczej niż serwer obsługiwałby kolizje, oświetlenie, wydobywanie lub używanie bloku. Bloku z funkcją zwrotną `use` nie można pokazać jako bloku, którego użycie przewiduje klient, na przykład skrzyni lub drzwi. Blok zachowujący sposób użycia wzorca musi mieć wszystkie jego właściwości i te same wartości w tej samej kolejności. Serwer odrzuca też bloki wyświetlane jako takie, których kształt klient przesuwa w zależności od ich położenia lub tego, co się na nich znajduje. Dotyczy to na przykład kwiatów, bambusa, rusztowania i sypkiego śniegu. Serwer nie przesuwa bowiem kształtu bloku wtyczki. Dźwięki, sygnały redstone, odporność na wybuchy i losowe ticki mogą się różnić, ponieważ klient ich nie przewiduje. Serwer zawsze odrzuca wartość `shown`, która nie jest stanem bloku z podstawowej gry, niezależnie od uprawnienia `modded_clients`.

W tagach i statystykach bloków wysyłanych do klienta bez modyfikacji serwer pomija bloki wtyczek. Jeśli połączenie ma własne mapowanie bloków, klient otrzymuje identyfikatory zgodne z tym mapowaniem. Gdy wtyczka mapuje bloki dla całego serwera, dotyczy to wszystkich połączeń. Świat zapisuje bloki wtyczek według identyfikatorów. Serwer bez danej wtyczki odczytuje jej bloki jako powietrze.

W definicji bloku lub bytu ustaw `display` na identyfikator modelu przedmiotu, na przykład `lamps:lamp`. W atrybucie `@block` podaj `display: "lamps:lamp"`. W przypadku `@entity` użyj pól `display` i `template`. Dodaj plik `assets/lamps/items/lamp.json` do paczki zasobów tej wtyczki. Dodatkowy model przedmiotu widzą tylko gracze korzystający z klienta bez modyfikacji, którym udało się wczytać udostępnioną paczkę. Model pojawia się na środku bloku lub podąża za bytem. Wzorzec nadal określa kolizje i obszary trafień. Model nie jest zapisywany i nie można z nim wchodzić w interakcje.

### Przedmioty w klientach bez modyfikacji {#items-on-vanilla-clients}

Pole `base` wskazuje przedmiot bazowy z podstawowej gry, inny niż powietrze. Każdy klient otrzymuje stos przedmiotu wtyczki jako stos przedmiotu bazowego. Własne komponenty przedmiotu nakładają się na komponenty bazy, a w `custom_data` klucz `"calcite:item"` zawiera identyfikator przedmiotu wtyczki. Stos wygląda więc jak stos przedmiotu bazowego, ale zachowuje nazwę, maksymalny rozmiar i pozostałe komponenty przedmiotu wtyczki. Jeśli przedmiot nie ma własnego `item_name`, jego nazwę określa klucz tłumaczenia `item.<namespace>.<path>`. Tłumaczenie może pochodzić z paczki zasobów. Jeśli go brakuje, nazwą jest ścieżka z każdym wyrazem pisanym wielką literą, więc `lamps:lamp` otrzyma nazwę `Lamp`. W recepturach, książce receptur i komponentach wymieniających przedmioty, takich jak `repairable`, w miejsce przedmiotu wtyczki pojawia się jego baza. Tagi przedmiotów pomijają przedmiot wtyczki, a serwer nie wysyła jego statystyk.

**Zgodne zmiany.** Przy ustawieniu `reconfigure` ta sama wtyczka może ponownie zadeklarować przedmiot w `on_load` z innymi wartościami `swings` i `breaks_blocks`. Może też dodać, zmienić lub usunąć następujące domyślne komponenty z przestrzeni `minecraft` (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) i zmienić czas trwania `use_cooldown`. Grupa odnowienia pozostaje bez zmian. Wszystkie inne pola muszą być identyczne, w tym baza, limit stosu, funkcje zwrotne i dane wtyczki.

Istniejące stosy korzystają z nowych wartości domyślnych z wyjątkiem komponentów, które dany stos nadpisuje lub usuwa. Na przykład zmiana `item_model` aktualizuje różdżkę trzymaną przez gracza, lecz nie wpływa na różdżkę z własnym modelem. Jeśli wartości są nieprawidłowe lub wątki robocze nie przełączą się na nowe dane, obowiązuje poprzednia definicja.

**Zastępowanie przedmiotu.** Przy ustawieniu `reconfigure` nadaj polu `ItemType.reloadable` wartość `true` lub podaj `reloadable:1b` w nowej definicji. Użyj tej samej wtyczki i nazwy. Obie definicje muszą opierać się na przedmiocie z vanilla. Możesz zmienić przedmiot bazowy, limit stosu, komponenty i funkcje zwrotne bez zmiany identyfikatora liczbowego. Dla przedmiotów o ograniczonej trwałości ustaw `max_stack` na 1. Po obniżeniu limitu większe stosy pozostają w całości do chwili podziału. Zadeklaruj przedmioty przed ich recepturami.

**Wycofywanie przedmiotu.** Przy ponownym wczytaniu wtyczki pomiń przedmiot oznaczony jako pozwalający na ponowne wczytanie lub zadeklaruj samo `{retired:1b}`. Nazwa i identyfikator pozostaną zarezerwowane. Istniejące stosy będą widoczne jako bariery. Przedmiot straci funkcje zwrotne i nie będzie można go wyszukać w rejestrze. Dopóki przedmiot występuje w zapisanych światach, wywołuj `calcite.item_types.retire_item(ctx, name)` przy każdym uruchomieniu serwera. Aby przywrócić stosy, ponownie zadeklaruj pierwotną nazwę z `reloadable:1b`.

Serwer odrzuca przedmiot bez `base`, chyba że wtyczka ma uprawnienie `modded_clients`. Taki przedmiot może wyświetlić tylko klient z modem, który go dodaje.

Jeśli w `components` przedmiotu znajduje się `enchantable`, można na niego nałożyć te same zaklęcia co na jego `base`. Dotyczy to stołu do zaklinania, kowadła, polecenia `/enchant` i zaklęć z łupów. Przedmiot z `base: "minecraft:mace"` i `enchantable: {value: 15}` przyjmie `minecraft:density`, ale nie `minecraft:sharpness`. Jeśli paczka danych zmieni zestaw zaklęć dostępnych dla bazy, zmiana obejmie też przedmiot. Przedmiot bez `enchantable`, na przykład przycisk menu wyglądający jak miecz, nie dziedziczy po bazie żadnych zaklęć. Jeśli pole `supported_items` zaklęcia wskazuje dany przedmiot lub tag, do którego należy, można nałożyć na niego to zaklęcie niezależnie od bazy. Tylko `minecraft:mace` pozwala wykonać miażdżący atak buławą, więc wzmacniająca go Gęstość nie działa na przedmiot, który jedynie wygląda jak buława. Szerokie ostrze działa tylko na przedmiotach z tagiem `minecraft:swords`, bo tylko nimi można wykonać atak obszarowy.

Przedmiot z ustawionym `max_damage` i wartością `max_stack` równą 1 zaczyna z wartością `damage` równą 0, tak jak w podstawowej grze, chyba że w `components` podano inną wartość. Taki przedmiot może się zużyć i zniszczyć. Dwa egzemplarze można połączyć na kowadle, w kamieniu szlifierskim lub w siatce wytwarzania. Działają też zaklęcia Niezniszczalność i Naprawa. O tym, co zużywa przedmiot, decydują jego własne `components`, niezależnie od bazy. Na przykład przy `weapon` zużywa go każde trafienie. Jeśli przedmiot ma się nigdy nie zużywać, ustaw `unbreakable: {}`.

Dozownik wyrzuca przedmiot wtyczki niezależnie od tego, jak obsługuje jego `base`, chyba że w `components` przedmiotu określono `dispense_behavior`.

Jeśli przedmiot wskazany w polu `bucket` nie jest zarejestrowany lub został wycofany, gracze i dozowniki nie mogą nabrać płynu ze źródła. Po przywróceniu przedmiotu gracze mogą znowu wylewać płyn z wcześniej napełnionych wiader.

W trybie kreatywnym klient może zapisywać `custom_data`, tak jak w podstawowej grze. Gracz może więc utworzyć stos dowolnego przedmiotu wtyczki, dodając odpowiedni znacznik do stosu przedmiotu bazowego. Serwer przekształca stos w przedmiot wtyczki bez jej własnych komponentów, których nigdy nie wysyła klientowi. Jeśli ustawisz `creative` na fałsz (domyślnie prawda), przedmiotu nie da się utworzyć w ten sposób. Serwer ignoruje próbę umieszczenia go w slocie w trybie kreatywnym. W tym trybie nie można też przenieść ani usunąć stosu takich przedmiotów ani stosu, który zawiera taki przedmiot. Serwer ponownie wysyła klientowi zawartość slotu.

Klucz `"calcite:item"` w `custom_data` jest zastrzeżony dla serwera. Funkcja `registry_register` odrzuca definicję przedmiotu, którego komponenty ustawiają ten klucz, a `item_make` odrzuca same komponenty, które go ustawiają.

## Wzory i obrazy {#patterns-and-paintings}

Użyj `calcite.artwork`, aby przygotować wpisy do paczki danych. Przed spakowaniem zapisz JSON z `gallery_file` w pliku `data/gallery/painting_variant/dawn.json`. Teksturę dołącz do paczki zasobów. Szerokość i wysokość obrazu wynoszą od 1 do 16 bloków. Tytuł i autor są opcjonalni.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Folder w paczce danych | Tworzenie JSON | Odczyt JSON | Odczyt przez `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

Wywołania na żywo odczytują plik z wybranej paczki o najwyższym priorytecie. Jeśli go brakuje, zwracają `not_found`. Opisy zdobień zbroi, tytuły obrazów i nazwiska autorów zachowują formatowanie tekstu. Pominięcie `decal` oznacza wartość false.

W `ItemEdit` metody `ArmorTrim.set` i `ArmorTrim.read` obsługują wpisy wskazane nazwą i zdefiniowane bezpośrednio w przedmiocie. Tak samo działają `set_banner_layers` i `banner_layers`. Opisy zdobień osadzone w przedmiocie używają typu `Tag`. Do składnika kowalskiego użyj `TrimMaterialRef.set`. Funkcje `set_painting` i `set_pottery_pattern` przyjmują klucze rejestru. Wywołaj `build`, aby sprawdzić odwołania.

### Ustawione sztandary i zdobione garnki {#placed-banners-and-decorated-pots}

Odczytuj wczytane bloki w swoim regionie lub użyj `whole_world` w kontekście serwera. Zrób to przed dodaniem zmian tego samego bloku do kolejki. `PlacedBanner.read` pobiera kolor tła ze stanu bloku i zachowuje formatowanie nazwy oraz kolejność warstw wzoru. `DecoratedPot.read` tworzy migawkę bez otwierania garnka. Obie metody odczytują zapisane dane za pomocą `decode(ctx, state, bytes)`.

Strony `back`, `left`, `right` i `front` zależą od ustawienia garnka. Każda strona może mieć szablon `ItemEdit`. Brak wartości różni się od jawnie podanej cegły. Użyj `pot_decorations(ctx, item)`, aby odczytać te same strony przedmiotu. Dekoracje zachowują nieaktywne zaklęcia. Zarówno szablony poszczególnych stron, jak i stos w garnku zachowują zapisaną liczbę przedmiotów od 1 do 99, nawet jeśli bieżący limit stosu jest niższy. Przed zapisem sprawdź każdy stos za pomocą `build(ctx)`.

`PotContents.Empty` oznacza pusty garnek, `PotContents.Item` przechowywany stos, a `PotContents.Loot` tabelę łupów z ziarnem przed losowaniem. Wartość liczbowa pola `LootTableSeed` jest zaokrąglana w dół. Jeśli brakuje tego pola, przyjmowana jest wartość 0. W przypadku braku `LootTable` ziarno jest pomijane.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Receptury {#recipes}

Wywołanie `recipe_register(name, definition)` dodaje recepturę podczas ładowania wtyczki. Argument `definition` to tekst JSON w formacie receptury z paczki danych, z pełnym identyfikatorem w polu `type`. Wywołanie wymaga uprawnienia `registries`.

Od API 1.107 pole receptury z ustalonym układem lub bez niego może zawierać pojedynczy tag, np. `"#minecraft:planks"`. Listy i warunki komponentów nadal wymagają identyfikatorów przedmiotów. Podczas tworzenia tabeli receptur serwer odczytuje tagi z wybranych paczek. Jeśli brakuje tagu lub jest on pusty, serwer pomija całą recepturę i zapisuje to w dzienniku. Tag może też zawierać przedmioty wtyczek. Ponowne wczytanie paczek może zmienić wybór lub przywrócić pominiętą recepturę.

Wtyczka, która synchronizuje receptury z klientami z modami, może wywołać `recipe_stream`, gdy tabela receptur jest gotowa. Przekaż ID serializatorów, które ogłosił klient. Funkcja koduje aktywne receptury, w tym zgodne deklaracje wtyczek, sieciowymi kodekami vanilli. To wtyczka decyduje, kiedy i jakim kanałem wysłać bajty. Do danych z wpisami receptur vanilli użyj `recipe_holders_stream`.

Własną recepturę z przykładem `calcite:example` zarejestruj przez `recipe_register` po zarejestrowaniu serializatora wytwarzania. Z receptur z paczek danych, które używają własnego serializatora, zostaje tylko typ, dlatego ich przykłady podaj przez to API.

Receptury z własnym serializatorem wytwarzania mogą zawierać w JSON konkretny przykład: `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. Zewnętrzne pole `type` nadal wskazuje serializator wtyczki, zarejestrowany z `crafting: 1b`. Serwer nadal dopasowuje recepturę przez instancję live wtyczki. Podczas synchronizacji sprawdza przykład i wysyła go pod pierwotnym ID receptury, używając standardowego serializatora z określonym układem składników lub bez niego. To autor musi zadbać, aby przykład odpowiadał temu, co wtyczka faktycznie wytwarza. Brakujące i nieprawidłowe przykłady są pomijane, podobnie jak składniki z warunkami dotyczącymi komponentów, których standardowy kodek klienta nie potrafi zapisać. Receptury z `player_only` są uwzględniane, bo gracze mogą je wytwarzać.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Typ | Uwagi |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | Składnik może mieć postać `{"item": ..., "components": {...}}`. Każdy wymieniony komponent musi się w pełni zgadzać. Takie receptury nie pojawiają się w książce receptur. |
| `crafting_transmute` | Kopiuje komponenty przedmiotu `input` do jednej sztuki przedmiotu `result`. Wartość `material_count` wynosi od 1 do 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | Jeden składnik `ingredient` i czas `cookingtime` od 1 do 32 767 ticków. |
| `brewing` | `input`, `reagent` i jeden `output` na każdą butelkę. Przykład znajdziesz w opisie zdarzenia [`"brew"`](events.md#world). |
| `stonecutting` | Jeden składnik `ingredient`. |
| `smithing_transform` | `base` oraz opcjonalne `template` i `addition`. |
| `smithing_trim` | Pole `pattern` zamiast `result`. Jeśli serwer nie ma wskazanego wzoru, pomija recepturę. |

Każdy typ zaczyna się od `minecraft:`. W recepturach wytwarzania ustawienie `"player_only": true` ogranicza użycie receptury do graczy. Wytwarzacze ją pomijają. Jeśli dostępność receptury ma zależeć od tego, kto wytwarza przedmiot, sprawdź to podczas obsługi [`"craft_item"`](events.md#blocks-items-and-inventories). Poza siatką wytwarzania składnikami są przedmioty z podstawowej gry. Wynikiem może być własny przedmiot wtyczki, jeśli został już zarejestrowany i ma pole `base`.

Do przygotowania jednej wartości `key` w recepturze z ustalonym układem lub jednego wpisu `ingredients` służą `GridIngredient` i `IngredientPart` z `calcite.ingredients`. Wywołaj `.json()` na `GridIngredient.Item("flint")` lub `GridIngredient.Choices(set)` z niepustym zbiorem przedmiotów `RegistrySet` lub tagiem przedmiotów z `RegistrySet.tag`. Powietrze powoduje błąd `bad_argument`. Podobnie tag na serwerze sprzed API 1.107.

Z użyciem `Json` z `std.json` wyrażenie `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` wymaga książki o nazwie Notes. Można też sprawdzać `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` i `PotionDurationScale`. Każdy warunek podaj najwyżej raz. Wartość każdego wskazanego komponentu musi się zgadzać, także gdy wynika z ustawień domyślnych. Dodatkowe komponenty są dozwolone. `recipe_register` sprawdza całą recepturę.

`calcite.recipes` udostępnia cztery opcjonalne typy pomocnicze. W każdym z nich `.json()` zwraca wartość `Json`. Wywołaj `.register(ctx)` podczas wczytywania, aby zarejestrować recepturę przez `recipe_register`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` przyjmuje wartość typu `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` lub `Campfire`). Ustaw `ticks` na wartość od 1 do 32 767, a `experience` od 0 do 32 767. Dla ogniska liczba punktów doświadczenia musi wynosić zero.

Użyj `CraftingRecipe` z `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` lub `Transmute(input, material, count)`. W recepturach z ustalonym lub dowolnym układem składników `GridIngredient` pozwala sprawdzić tag przedmiotów lub ich komponenty.

Do przecinarki służy `StonecuttingRecipe`. `SmithingRecipe` przyjmuje `SmithingResult.Transform(RecipeResult)` lub `SmithingResult.Trim(pattern)`. Zdobienie zbroi wymaga wszystkich trzech zestawów składników, `template`, `base` i `addition`. Przy gotowaniu, cięciu kamienia, kowalstwie i transmutacji podaj niepuste listy nazw przedmiotów z podstawowej wersji Minecrafta. Te listy nie przyjmują tagów.

`RecipeResult` zawiera `item`, `count` i opcjonalne pole `components` z wartościami typu `IngredientPart`. Serwer nadal sprawdza wpisy w rejestrze, właściciela, limity stosów, wzory i rozmiar receptury. W `Transmute` pole `count` to liczba miejsc na materiał, od 1 do 8. Wynik musi mieć liczbę 1 i nie może mieć komponentów, a wejście, materiał i wynik nie mogą mieć wspólnego przedmiotu. `SmithingResult.Transform` także wymaga liczby 1. Lista nie może zawierać tego samego przedmiotu dwa razy.

Receptura z paczki danych o tej samej nazwie ma pierwszeństwo. Domyślnie podczas przeładowania wtyczka musi zadeklarować te same receptury.

Przy ustawieniu `plugin-reload-registry-policy=reconfigure` zadeklaruj pełną listę w `on_load`. Zachowaj nazwę, aby zmienić recepturę, nadaj nową nazwę, aby dodać recepturę, lub pomiń recepturę, aby ją usunąć. Po udanym przeładowaniu kolejność wtyczek pozostaje bez zmian, a serwer aktualizuje książki receptur i podgląd wyników w otwartych oknach wytwarzania. Jeśli serwer odrzuci przeładowanie, nadal obowiązują dotychczasowe receptury.

Wywołanie zwraca błąd `bad_argument`, jeśli nie da się odczytać definicji, jej rozmiar przekracza 8192 bajty albo nazwa ma więcej niż 256 bajtów lub należy do innej przestrzeni nazw. Zajęta nazwa powoduje błąd `conflict`. Przekroczenie limitu 256 receptur na wtyczkę lub 1024 na wszystkie wtyczki powoduje błąd `budget_exceeded`. Po załadowaniu wtyczki wywołanie zwraca `wrong_phase`.

## Zmienianie receptur z podstawowej gry {#changing-vanilla-recipes}

[Paczka danych](#in-a-data-pack) wtyczki może zmieniać i usuwać receptury z podstawowej gry bez żadnego kodu. Aby zmienić recepturę, dołącz plik o tej samej ścieżce. Na przykład `data/minecraft/recipe/torch.json` zastępuje recepturę pochodni, a gracze nadal odblokowują ją tak jak wcześniej.

Aby usunąć recepturę, dodaj `filter` do pliku `pack.mcmeta` obok folderu `data/`. Ukryj też postęp, który ją odblokowuje. Postęp odwołuje się do receptury, a serwer nie uruchomi się, jeśli postęp odwołuje się do receptury, której nie ma.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` i `path` to wyrażenia regularne, które mogą pasować do dowolnej części tekstu, więc `^` i `$` chronią przed ukryciem innych plików. Filtr ukrywa pasujące pliki we wszystkich paczkach ładowanych przed paczką wtyczki. Z `below_world` paczki świata ładują się po niej, więc właściciel serwera może przywrócić recepturę paczką danych. Serwer czyta `pack.mcmeta` tylko wtedy, gdy wtyczka ma folder `data/`.

## Tabele łupów {#loot-tables}

`loot_table_add(table, definition, flags)` dodaje pule do tabeli łupów podczas ładowania wtyczki. Tabela może pochodzić z vanilla, z paczki danych lub z samej wtyczki. Wywołanie wymaga `registries` i API 1.157.

`definition` to tekst JSON zawierający tylko `pools`, zapisany tak jak w tabeli z paczki danych. Pule są losowane po pulach tabeli, w kolejności ładowania wtyczek. Serwer dodaje je, gdy wczytuje paczki danych, czyli przy starcie i przy każdym `/reload`, więc podczas losowania nie działa żaden kod wtyczki.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

Przy `flags` równym 0 tabela z paczki danych świata pozostaje taka, jak w tej paczce. Podaj `LOOT_ADD_DATA_PACKS`, aby dodać pule także tam.

Serwer pomija dodatek, którego nie może użyć, i zapisuje w logu powód wraz z nazwą wtyczki: tabela nie istnieje, pul nie da się odczytać lub wskazują coś, czego nie ma. Jeśli pule wtyczki uniemożliwiłyby wczytanie paczek danych, na przykład przez tabelę zawierającą samą siebie, serwer pomija wszystkie dodatki tej wtyczki.

Domyślnie przeładowana wtyczka musi zadeklarować te same dodatki w tej samej kolejności. Przy ustawieniu `plugin-reload-registry-policy=reconfigure` nowa lista zastępuje starą, a tabele zmieniają się przy następnym `/reload`.

Serwer z dodatkami nie korzysta z pamięci podręcznej rozruchu, więc uruchamia się dłużej. Długi łańcuch tabel, z których każda kilka razy wymienia następną, może bardzo spowolnić wczytywanie. Pule, przez które tabela miałaby ponad 512 poziomów, są pomijane. Po następnym `/reload` pule wyłączonej wtyczki znikają.

Wywołanie zwraca `bad_argument`, gdy tabela nie jest identyfikatorem lub przekracza 256 bajtów, gdy definicja przekracza 8192 bajty lub zawiera coś innego niż niepustą listę `pools`, oraz przy innych flagach. Zwraca `budget_exceeded` powyżej 256 dodatków na wtyczkę lub 1024 łącznie, a po załadowaniu `wrong_phase`.

## Instrumenty i utwory szafy grającej {#instruments-and-jukebox-songs}

Za pomocą `calcite.sounds` przygotujesz JSON dla paczki danych. Przed spakowaniem zapisz wynik `song_file()` w pliku `data/bells/jukebox_song/chime.json`. Aby dodać instrument, przekaż `Instrument<Json>` do `Instrument.json` i zapisz wynik w `data/bells/instrument/chime.json`. Czas trwania podaje się w sekundach. Z uprawnieniem `registries` funkcja `register_sound` rejestruje zdarzenie dźwiękowe podczas ładowania.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

Z uprawnieniem `live` funkcje `JukeboxSong.live` i `Instrument.live` odczytują plik z wybranej paczki o najwyższym priorytecie, która go zawiera. Gdy pliku brakuje, zwracają `not_found`. Do odczytu gotowego JSON użyj `JukeboxSong.read` lub `Instrument.read`. Dla `ItemEdit` funkcja `set_song` przyjmuje klucz utworu, a `song_of` odczytuje obowiązujący klucz. `InstrumentRef.set` i `InstrumentRef.read` obsługują też `Instrument<Tag>` zdefiniowany bezpośrednio w przedmiocie. Odwołania są sprawdzane podczas tworzenia przedmiotu.

## Zestawy dźwięków bloków {#block-sound-sets}

`BlockSoundSet` pozwala osobno określić dźwięki niszczenia, stąpania, stawiania, uderzania i lądowania na bloku. Każdy dźwięk jest opcjonalny. Możesz podać nazwę zdarzenia `SoundEvent` lub zdefiniować je bezpośrednio. Wartością domyślną zarówno `volume` (od 0,00001 do 10), jak i `pitch` (od 0,00001 do 2) jest 1.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

Z uprawnieniem `live` metoda `BlockSoundSet.live` odczytuje plik o najwyższym priorytecie dla danego klucza. Jeśli pliku brakuje, zwraca `not_found`. Do odczytu gotowego JSON użyj `BlockSoundSet.read`. Zapisz wynik przykładu w paczce danych jako `data/minecraft/block_sound_set/amethyst_block.json`. Edycja definicji nie zmienia działającego świata. Wyszukanie pliku po kluczu nie wskazuje, którego zestawu używa dany stan bloku.

## W paczce danych {#in-a-data-pack}

Pliki w katalogu `data/` wtyczki oraz w każdej innej paczce danych mogą odwoływać się do bloków, przedmiotów, komponentów, płynów i typów bytów wtyczki za pomocą ich identyfikatorów. Możesz ich używać w recepturach, tagach, tabelach łupów, postępach, zaklęciach i przekształceniach bloków.

Paczka danych wtyczki ładuje się po paczkach świata, więc jej pliki mają pierwszeństwo. Aby paczki świata mogły zmieniać lub usuwać zawartość dostarczaną przez wtyczkę, tak jak w przypadku moda na platformie Fabric, umieść plik `pack.mcmeta` obok folderu `data/` w katalogu `plugins/<id>/` lub w głównym katalogu pakietu `.calcite`. W pliku obok klucza `pack` dodaj `"calcite": {"below_world": true}`. Paczka wtyczki załaduje się wtedy zaraz po paczce podstawowej gry.

Plik zależny od konfiguracji wtyczki można utworzyć podczas jej ładowania: `data_pack_file(path, contents)` dodaje go do paczki danych wtyczki na czas tego uruchomienia, z pierwszeństwem przed plikiem dostarczanym przez wtyczkę pod tą samą ścieżką. Pliki zmieniające generowanie świata twórz na podstawie tego, co zwraca `worldgen_config_offer`. To konfiguracja, którą świat zachowuje, więc jego nowe chunki pasują do starych także po zmianie ustawień.

Świat zachowuje konfigurację zaproponowaną dla wymiaru podanego z nazwy, na przykład `minecraft:overworld`, ale nie tę dla `*`. Wtyczka liczy się wtedy jako generująca ten wymiar: serwer nie uruchomi się z tym światem, jeśli wtyczki brakuje albo jeśli aktualizacja nie wymienia starszej wersji w [`continues`](worldgen.md). W ten sposób pliki może dodawać tylko wtyczka działająca w trybie natywnym. Jeśli jej własna paczka zawiera dowiązanie albo folder w miejscu, w którym wtyczka dodaje plik, informuje o tym dziennik, a cała paczka jest pomijana. Świat, który zachowuje taką konfigurację, też się wtedy nie uruchomi.

Pole `type` receptury może wskazywać `recipe_serializer` zarejestrowany przez wtyczkę. Serwer sprawdza tylko, czy plik zawiera obiekt znanego typu. Receptura nie pojawia się w żadnej książce receptur, ale mogą się do niej odwoływać postępy i tagi receptur. Wtyczka sama odczytuje plik za pomocą `live_resource` ze swojej [instancji live](live-instance.md#data-packs).

Serwer nigdy nie stosuje takiej receptury w piecu ani w przecinarce. Jeśli definicja serializatora zawiera `crafting: 1b`, serwer stosuje ją na stole rzemieślniczym, w siatce wytwarzania gracza i w wytwarzaczu, podobnie jak `CustomRecipe` w Javie. Wtedy instancja live wtyczki określa wynik wytwarzania dla danej siatki w wywołaniu `craft`.

- Dane wejściowe zaczynają się od szerokości i wysokości siatki zapisanych jako liczby `u32` w porządku little-endian. Wymiary pomijają puste wiersze i kolumny wokół zajętego obszaru. Dalej następuje identyfikator receptury, a po nim stosy z kolejnych slotów, wiersz po wierszu, każdy z liczbą przedmiotów równą 1. Identyfikator i każdy stos są poprzedzone swoją długością zapisaną jako `u32` w porządku little-endian.
- Zwróć stos powstający z zawartości siatki. Jeśli receptura nie pasuje, nie zwracaj nic. Serwer sprawdzi wtedy kolejne receptury.
- W każdym slocie pozostaje przedmiot wskazany przez `crafting_remainder` danego składnika.

Serwer zapamiętuje każdą odpowiedź. Pyta ponownie tylko dla innej zawartości siatki, po `/reload` lub po ponownym uruchomieniu instancji live. Dlatego odpowiedź może zależeć wyłącznie od danych wejściowych. Wywołania nie zawierają informacji o graczu. W razie błędu wtyczki nic nie powstanie. Funkcja `live_craft` pomija te receptury w przypadku siatek, o które serwer jeszcze nie pytał.

Więcej o blokach i bytach, które przechowują stan w pamięci i działają w każdym ticku, przeczytasz w rozdziale [Instancje live](live-instance.md).

## Własna paczka danych {#a-data-pack-of-its-own}

Wtyczka może też podczas wczytywania utworzyć paczkę danych ze wszystkim, co może zawierać paczka danych: zaklęciami, typami obrażeń, tagami, recepturami, tabelami łupów i innymi, w dowolnej przestrzeni nazw. To druga paczka, obok tej dostarczanej z wtyczką, a pliki umieszcza w niej `data_pack_put`. Mogą z niej korzystać wtyczki natywne i WASM. `data_pack_file` dodaje natomiast pliki do paczki dostarczanej z wtyczką i działa tylko we wtyczce natywnej. Druga paczka jest odczytywana po paczkach świata i folderze `data` wtyczki. `/datapack list` pokazuje ją jako `plugin/<id>/made`. Powstaje od nowa przy każdym wczytaniu wtyczki, więc może zależeć od jej ustawień.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

W tagu pozostaje to, co mają inne paczki, chyba że plik zawiera `"replace": true`.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Umieszcza plik w paczce lub zastępuje podany wcześniej dla tej ścieżki. JSON musi być poprawny. Zawartość jest sprawdzana, gdy serwer odczytuje paczki. | `missing_capability` bez `registries`. `denied` bez `console` dla funkcji, struktur, generowania świata, spawnerów prób i tagów funkcji, które mogą wykonywać polecenia. `wrong_phase` po wczytaniu. `bad_argument` dla ścieżki niemożliwej w paczce, tekstu, który nie jest JSON-em, lub zbyt dużej paczki, z powodem w `last_error`. |
| `data_pack_read(folder)` | Zwraca pliki JSON z folderu takiego jak `tags/item`, wraz z folderami w nim: złożony tag NBT z listą dla ID każdego pliku, zawierającą jego wersję z każdej paczki, od najniższej. Obejmuje paczki Minecrafta, świata i wtyczek wczytanych przed tą. | `missing_capability` bez `registries`. `wrong_phase` po wczytaniu. `bad_argument` dla folderu niemożliwego w paczce. |

Jeśli paczki nie można odczytać podczas uruchamiania serwera, serwer zapisuje powód w dzienniku, wyłącza wtyczkę i uruchamia się bez niej. Podczas działania serwera wtyczkę można przeładować tylko wtedy, gdy podaje te same pliki. W innym przypadku potrzebne jest ponowne uruchomienie.

Zobacz też [opis funkcji API do obsługi rejestrów](api/registry.md).
