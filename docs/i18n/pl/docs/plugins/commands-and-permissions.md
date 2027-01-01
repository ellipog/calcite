---
title: Polecenia i uprawnienia
description: Jak rejestrować polecenia za pomocą @command, odczytywać argumenty, wysyłać odpowiedzi i ograniczać dostęp za pomocą węzłów uprawnień.
---

# Polecenia i uprawnienia

Wtyczka rejestruje swoje polecenia podczas wczytywania. Host dodaje je do drzewa poleceń Brigadier używanego przez Minecrafta. Dzięki temu klient podpowiada i sprawdza argumenty tak samo jak w przypadku wbudowanych poleceń gry. Polecenie może wymagać uprawnienia określonego przez węzeł. Gracz bez tego uprawnienia nie widzi polecenia i nie może go wykonać. Podczas wczytywania wtyczka rejestruje też węzły i dla każdego z nich określa, kto domyślnie ma dane uprawnienie.

## Przykład {#example}

Polecenie `/ping` pokazuje opóźnienie połączenia gracza. Każdy może sprawdzić własny ping, a operatorzy od poziomu 2 mogą sprawdzić ping dowolnego gracza. Polecenie można też wykonać z konsoli i przez RCON, podając nazwę gracza.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

Wtyczka prosi o uprawnienie `commands` w pliku `plugin.toml`. Serwer przyznaje je na żądanie.

## Polecenia z atrybutem @command {#commands-with-command}

Oznacz funkcję atrybutem `@command("name")`, aby podczas wczytywania wtyczki zarejestrować ją jako polecenie `/name`. Parametry funkcji określają sposób wykonania polecenia.

- Pierwszy parametr to kontekst. Gdy podasz `ctx: RegionCtx`, polecenie mogą wykonać tylko gracze, każdy w swoim regionie. Gdy podasz `ctx: GlobalCtx`, polecenie wykonuje się w instancji globalnej. Można je wtedy wydać także z konsoli lub przez RCON. Gdy podasz `ctx: ServerCtx`, polecenie działa w zakresie serwera, jeśli wtyczka ma uprawnienie `whole_world`; mogą je wykonać gracze, konsola i RCON.
- Opcjonalny drugi parametr `src: Source` wskazuje, kto wydał polecenie. Może to być `Source.Player(p)`, `Source.Console` lub `Source.Rcon`. Jeśli polecenie wydał gracz, `src.player()` zwraca jego uchwyt.
- Pozostałe parametry to kolejne argumenty polecenia. Argument typu opcjonalnego (`Player?`) lub z wartością domyślną można pominąć. Wszystkie następne argumenty też muszą być opcjonalne.
- Parametr `requires: "node"` wskazuje wymagany węzeł uprawnień, a `aliases: "a, b"` rejestruje to samo polecenie pod dodatkowymi nazwami.
- Nazwa lub alias może zawierać do ośmiu słów. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` rejestruje trzy ścieżki z tą samą funkcją, argumentami, podpowiedziami i uprawnieniem. `/help trip show` wyświetla tekst tylko wtedy, gdy nadawca może wykonać polecenie.
- `@command` sprawdza tekst pomocy podczas kompilacji. Serwer sprawdza go przy rejestracji polecenia.

Funkcja może nie zwracać żadnej wartości lub zwrócić `Text`, który nadawca zobaczy jako odpowiedź. W razie błędu funkcja zwraca `Text` wyświetlany na czerwono. Jeśli wywołanie funkcji hosta się nie powiedzie i przekażesz błąd dalej za pomocą `try`, nadawca zobaczy komunikat „the server refused it” wraz z nazwą statusu.

Każde polecenie jest dostępne jako `/<plugin>:<name>`. Można też użyć krótszej formy `/<name>`, o ile nazwa nie jest już zajęta przez Minecrafta, Calcite lub wtyczkę, której identyfikator jest wcześniejszy w porządku alfabetycznym.

## Argumenty {#arguments}

Typ parametru decyduje o wyborze parsera w bibliotece Brigadier. Dzięki temu klient sprawdza argument przed wysłaniem go na serwer.

| Typ | Parser | Co odczytuje |
| --- | --- | --- |
| `bool` | `bool` | `true` lub `false` |
| `i32`, `i64` | `integer`, `long` | Liczbę całkowitą |
| `f32`, `f64` | `float`, `double` | Liczbę |
| `String` | `word` | Jedno słowo |
| `Phrase` | `quoted_string` | Jedno słowo lub frazę w cudzysłowie |
| `Greedy` | `greedy_string` | Resztę wiersza |
| `Player` | `entity`, jeden gracz | Nazwę gracza lub selektor. Wtyczka otrzymuje uchwyt gracza. Jeśli nie znaleziono pasującego gracza, występuje taki sam błąd jak w podstawowej wersji gry |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Współrzędne, przy czym dla współrzędnych względnych punktem odniesienia jest pozycja nadawcy |
| `Uuid` | `uuid` | Identyfikator UUID |
| Typ implementujący `Argument` | `word`, `quoted_string` lub `greedy_string` | Tekst, który wtyczka sama analizuje i dla którego proponuje uzupełnienia |

Własny typ argumentu wtyczki musi implementować `Argument`. Określ w nim sposób odczytu `READS` (`"word"`, `"phrase"` lub `"greedy"`). Funkcja `parse_arg(raw)` zwraca wartość lub wyjaśnia, dlaczego podany tekst nie jest prawidłową wartością. Funkcja `suggest_arg(partial)` podpowiada uzupełnienia tekstu, który gracz już wpisał. W trakcie pisania klient pyta serwer o podpowiedzi. Wtedy procedura obsługi polecenia we wtyczce otrzymuje prośbę o podpowiedzi i nie wykonuje samego polecenia.

Atrybut `@command` generuje kod odczytujący argumenty. Jeśli wtyczka sama rejestruje polecenia, może odczytać argumenty za pomocą poniższych funkcji pomocniczych SDK. Tak działa przykładowa wtyczka Homes, która każdemu graczowi podpowiada nazwy jego własnych domów.

| Funkcja pomocnicza | Działanie |
| --- | --- |
| `CommandInput.read(data)` | Odczytuje dane wejściowe polecenia. Pole `command` zawiera nazwę użytą przy rejestracji, `path` wszystkie słowa ścieżki, `sender` nadawcę typu `Source`, a `args` argumenty według nazw. Pole `suggest` wskazuje argument, którego dotyczy prośba o podpowiedzi, oraz wpisaną dotąd część tekstu. |
| `arg_text(cmd, name)` | Zwraca argument typu `String` lub nieprzetworzony tekst argumentu zdefiniowanego przez wtyczkę. |
| `arg_value<T>(cmd, name)` | Odczytuje argument jako wartość typu `T`, np. `i32`, `BlockPos` lub `Greedy`. |
| `arg_player(cmd, name)` | Zwraca argument typu `Player`. |
| `arg_parsed<T>(cmd, name)` | Zwraca argument wtyczki odczytany przez `T.parse_arg`. |
| `need(value, name)` | Zwraca wartość lub błąd „missing argument”, jeśli brakuje wymaganego argumentu. |
| `reply(ctx, text, failure)` | Wysyła `text` do nadawcy. Jeśli flaga `failure` jest ustawiona, tekst jest czerwony. |
| `suggest(ctx, options)` | Odpowiada na prośbę o podpowiedzi. Wysyła pierwsze 256 propozycji. Wybrana propozycja zastępuje cały argument. Aby uzupełnić kolejne słowo argumentu typu `greedy`, zwróć znacznik złożony z polami `options` i `from`. W drugim polu podaj liczbę jednostek kodowych UTF-16 przed tym słowem. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Tworzy specyfikację dla funkcji `command_register`. Parametr `replace` jest opcjonalny i po ustawieniu na true przejmuje `/<name>` od Vanilla, jak klucz specyfikacji poniżej. Do tworzenia poszczególnych argumentów służy `arg_spec`. |

Jeśli pominięto argument, funkcje pomocnicze z prefiksem `arg_` zwracają `none`. Jeśli nie da się odczytać argumentu jako wartości oczekiwanego typu, zgłaszają błąd typu `Text`.

### Wybór parsera {#choosing-a-parser}

W `@command` ustaw `parsers`, aby wybrać parser według nazwy parametru. Pary `name=parser` oddziel przecinkami. Każdy parametr podaj najwyżej raz i użyj typu z tabeli. Aliasy korzystają z tych samych parserów.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

Polecenie `/measure 1.25s 2..4 1..2 eyes` zwraca `25 ticks true true eyes`. Wywołanie przez alias `/sample 0 4 ..1.125` używa domyślnej wartości `feet`.

| Typ | Parser | Dane wejściowe i wynik |
| --- | --- | --- |
| `i32` | `time` | Ticki z przyrostkiem `t` lub bez przyrostka, sekundy z `s` (20 ticków) i dni z `d` (24000 ticków). |
| `IntRange` | `int_range` | Przedział liczb całkowitych z włączonymi końcami typu `i32?`. |
| `DoubleRange` | `float_range` | Przedział liczb dziesiętnych z włączonymi końcami typu `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Kryterium takie jak `dummy` lub prawidłowa statystyka, np. `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Nazwy kolorów według identyfikatora od 0 do 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` zwraca 0, `sidebar` 1, a `below_name` 2. Dla `sidebar.team.<color>` dodaj 3 do identyfikatora koloru. `sidebar.team.gold` zwraca 9. |

W `CommandInput.args` typom `i32` i `String` odpowiadają `Tag.Int` i `Tag.String`. Przedział to `Tag.Compound` z polami `min` i `max` typu `Tag.Int` dla liczb całkowitych lub `Tag.Double` dla liczb dziesiętnych. Pojedyncza wartość określa oba końce. Zapis `2..` pomija górną granicę, a `..4` dolną. Pominięta granica ma wartość `none`. Brak obu granic lub odwrotna kolejność powoduje błąd.

### Specyfikacja polecenia {#the-spec}

Użyj złożonego znacznika NBT, aby precyzyjnie określić reguły argumentów, takie jak zakres liczb.

| Klucz | Zawartość |
| --- | --- |
| `path` | Lista stałych słów polecenia, od 1 do 8. Pierwsze słowo może zaczynać się od `/`, co pozwala utworzyć polecenie takie jak `//set`. |
| `args` | Lista argumentów polecenia, maksymalnie 16. |
| `optional_from` | Indeks pierwszego argumentu, który można pominąć. Jeśli wszystkie są wymagane, podaj liczbę argumentów. |
| `permission` | Wymagany węzeł uprawnień lub pusty ciąg znaków. |
| `scope` | Przy `"region"` polecenie mogą wykonać tylko gracze, każdy w swoim regionie. Przy `"global"` polecenie wykonuje się w instancji globalnej i jest dostępne także z konsoli i przez RCON. Przy `"live"` obowiązują te same zasady, ale polecenie wykonuje się w [instancji live](live-instance.md#the-calls-it-gets) wtyczki. |
| `replace` | Wartość logiczna. Wtyczka z uprawnieniem `whole_world` może przejąć nazwę `/<name>` zajętą przez wbudowane polecenie gry, tak jak wtyczka Bukkit. Wbudowane polecenie jest wtedy dostępne jako `/minecraft:<name>`, a w funkcjach nadal działa pod dotychczasową nazwą. Nazw poleceń Calcite nie można przejąć. |
| `help` | Opcjonalny zwykły tekst dla `/help`, do ośmiu wierszy i 2048 bajtów w UTF-8. Spośród znaków sterujących C0 i C1 dozwolony jest tylko znak nowego wiersza LF. Znaki tabulacji, DEL i znak paragrafu (`U+00A7`) rozpoczynający kody kolorów są niedozwolone. |

Jeśli wywołanie polecenia zwróci `COMMAND_ANSWER_UNKNOWN`, oznacza to, że dla nadawcy takie polecenie nie istnieje. Otrzyma on standardową odpowiedź serwera na nieznane polecenie.

Każdy argument ma pola `name` (nazwa) i `parser` (parser) oraz opcjonalne pole `props` (właściwości). Po ustawieniu `suggest: "ask_server"` podpowiedzi dostarcza wtyczka. Dostępne są parsery z podstawowej wersji gry, czyli `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` i `word`.

Zawartość pola `props` zależy od parsera.

- Parsery `integer`, `long`, `float` i `double` przyjmują wartości `min` i `max` tego samego typu co odczytywana liczba. Obie wartości muszą być skończone, a `min` nie może przekraczać `max`. Klient odrzuca liczbę spoza tego zakresu przed wysłaniem jej na serwer.
- `time` przelicza czas na ticki i zaokrągla do najbliższej liczby całkowitej. Przy równych odległościach wybiera większą liczbę. Następnie sprawdza granice `min` i `max` w `props`. Obie należą do przedziału i mają typ `i32` ze znakiem. Muszą się mieścić w zakresie `-2147483648..2147483647`. Domyślny zakres to `0..2147483647`. Aby dopuścić od −20 do 200 ticków, zaimportuj `time_arg` z `calcite.kit` i przekaż `[time_arg("delay", -20, some(200))]` jako `args` do `command_spec`.
- Parser `entity` przyjmuje dwa pola jednobajtowe, `single` (tylko jedno dopasowanie) i `players` (tylko gracze).
- Parser `resource` przyjmuje pole `registry` wskazujące rejestr, w którym musi występować identyfikator.
- `pattern` sprawdza `props.pattern` po stronie klienta i serwera. Opcjonalne `props.error` przyjmuje tekst ze znacznikami do 256 bajtów w UTF-8. Funkcja SDK `pattern_arg(name, pattern, error, ask_server)` przyjmuje `Text` lub `none` i domyślnie nie prosi o podpowiedzi. Klient i serwer pokazują `props.error`, gdy nic nie pasuje na początku argumentu. Jeśli pasuje tylko pierwsza część, jak w `vault:main!`, pokazują komunikat Minecrafta o brakującej spacji. Odczytaj dopasowanie przez `arg_text` lub przekształć je przez `arg_parsed<T>`. Odpowiedz na żądania podpowiedzi przed analizą niepełnych danych.

  Wzorzec i najdłuższe dopasowanie mogą mieć po 128 znaków ASCII. Dozwolone są litery, cyfry, `_`, `-`, `:`, `/` i `#`. Klasa `[...]` dopuszcza też `.` i rosnące zakresy w obrębie `a-z`, `A-Z` lub `0-9`. Dosłowny łącznik umieść na końcu klasy. Powtarzaj znak lub klasę za pomocą `{n}` lub `{min,max}`, podając dodatnie liczby dziesiętne bez zer wiodących, przy czym `min` nie przekracza `max`. Po powtórzeniu o zmiennej długości następny znak lub klasa nie może mieć z nim wspólnych znaków. Na przykład `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` dopuszcza `vault:main/blue-2.0`.

Poniższy składnik wtyczki rejestruje polecenie `/kit give <player> <count>`, w którym można podać liczbę od 1 do 64.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Wywołanie obsługuje następnie funkcja `part_call` tego składnika, tak jak w przykładowej wtyczce Homes. Funkcja `CommandInput.read` zwraca w polu `path` wszystkie słowa ścieżki. Dzięki temu można rozróżnić polecenia zaczynające się od tego samego słowa. Pole `command` zawiera tylko pierwsze słowo. Starszy serwer wysyła wyłącznie to słowo, więc również w polu `path` znajduje się tylko ono. W takim przypadku porównaj pole `target` wywołania z uchwytem zwróconym przez `command_register`.

Jeśli zarejestrujesz polecenie ze ścieżką `["/set"]` lub za pomocą `@command("/set")`, na czacie wpiszesz je jako `//set`, a z identyfikatorem wtyczki jako `/<plugin>:/set`. Konsola i RCON usuwają jeden znak `/` z początku wiersza, więc tam też wpisz `//set`. W pliku funkcji wiersz nie może zaczynać się od `/`, dlatego użyj formy `<plugin>:/set`. Funkcja `command_run_console` przyjmuje wiersz bez zmian, więc przekaż jej `/set`. Starszy serwer odrzuci taką nazwę i zwróci błąd `bad_layout`.

## Węzły uprawnień {#permission-nodes}

Oznacz pustą strukturę atrybutem `@permission("node")`, aby zarejestrować węzeł podczas wczytywania wtyczki. Struktura zyska metody `node()` i `check(ctx, player)`. Druga z nich wywołuje `permission_check`. Nazwa węzła zajmuje od 1 do 128 bajtów i składa się z części oddzielonych kropkami. Każda część może zawierać małe litery, cyfry oraz znaki `_` i `-`. Przykładowe nazwy to `homes.use` i `homes.admin.reload`.

Za pomocą `PermissionDefault` określasz, kto domyślnie ma dane uprawnienie.

| `@permission` | `PermissionDefault` | Kto ma uprawnienie |
| --- | --- | --- |
| `default: Access.Everyone` (domyślnie) | `everyone` | Wszyscy gracze. |
| `default: Access.Op, level: n` | Od `op_level_1` do `op_level_4` | Operatorzy od poziomu `n` wzwyż. Jeśli pominiesz `level`, obowiązuje poziom 1. |
| `default: Access.Nobody` | `nobody` | Nikt, dopóki dostawca uprawnień go nie przyzna. |
| Tylko `permission_register` | `not_op` | Każdy gracz, który nie jest operatorem. |

Wtyczka, która pełni funkcję dostawcy uprawnień, może każdemu graczowi przyznać dowolne uprawnienie lub go odmówić. Przy ustawieniu `require-trusted-plugins=true` serwer uwzględnia zgodę dostawcy na wykonanie wbudowanego polecenia Minecrafta tylko wtedy, gdy sama wtyczka ma uprawnienie `session_op`. Odmowa obowiązuje zawsze. Jeśli dostawca nie podejmie decyzji, obowiązuje ustawienie domyślne. Więcej na ten temat znajdziesz w rozdziale [Dostawcy](providers.md). Uprawnienia określone przez węzły, których nie zarejestrowała żadna wtyczka, mają tylko operatorzy poziomu 4. Jeśli dostawca ma zezwalać na wykonywanie poleceń Minecrafta, powinien poprosić o `session_op` w pliku `plugin.toml`.

Jeśli gracz nie ma uprawnienia określonego przez `requires`, serwer pomija to polecenie w drzewie wysyłanym graczowi. Gracz nie może też wykonać tego polecenia. Gdy zmieni się zestaw poleceń dostępnych dla gracza, serwer wyśle mu nowe drzewo. Może się tak stać po zarejestrowaniu węzła, wczytaniu lub usunięciu wtyczki z pamięci, wywołaniu `permission_invalidate` przez dostawcę uprawnień albo zmianie poziomu operatora. Dostawca, którego odpowiedzi zależą od położenia gracza lub czasu, powinien wywołać tę funkcję także wtedy, gdy się zmienią. W przeciwnym razie drzewo zostanie ustalone ponownie dopiero po 30 sekundach. Przy wykonywaniu i uzupełnianiu polecenia serwer zawsze pyta dostawcę od nowa. Z konsoli i przez RCON można wykonywać wszystkie polecenia globalne bez względu na wymagane uprawnienia. Polecenia regionalne są tam niedostępne.

Każdy region przechowuje wyniki w pamięci podręcznej do końca ticka. Ponowne sprawdzenie tego samego węzła dla tego samego gracza zajmuje więc niewiele czasu.

## Wywołania {#calls}

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `command_register(spec)` | Rejestruje polecenie na podstawie specyfikacji NBT, która zawiera stałe słowa ścieżki, argumenty i ich parsery, indeks pierwszego opcjonalnego argumentu, węzeł uprawnień i zakres. Zwraca uchwyt polecenia. Z tej funkcji korzysta atrybut `@command`. Dostępna tylko w instancji globalnej podczas wczytywania wtyczki. Wymaga uprawnienia `commands`. | `bad_layout`, jeśli nie można odczytać specyfikacji. Przyczynę znajdziesz w dzienniku serwera. Ścieżka może mieć najwyżej 8 słów. Każde słowo musi mieć od 1 do 64 znaków i może zawierać małe litery, cyfry oraz znaki `_`, `-` i `.`. Przed pierwszym słowem może stać znak `/`. Inne przyczyny to więcej niż 16 argumentów, powtarzające się nazwy argumentów, nazwa argumentu typu `message` dłuższa niż 16 znaków, wartości graniczne niezgodne z parserem lub parser niedostępny dla poleceń wtyczek. `conflict`, jeśli wtyczka już zarejestrowała tę ścieżkę lub w tym samym miejscu stałe słowo i argument mają tę samą nazwę. `bad_argument`, jeśli identyfikator wtyczki zawiera `.` i nie może służyć jako prefiks polecenia. `missing_capability`, jeśli `replace` ma wartość true, a wtyczka nie ma uprawnienia `whole_world`. `wrong_phase` po wczytaniu wtyczki. |
| `command_reply(text, failure)` | Odpowiada nadawcy bieżącego polecenia. Gdy flaga `failure` jest ustawiona, odpowiedź jest czerwona. Parametr `text` to komponent tekstowy w formacie NBT. Po pomyślnym zakończeniu wywołania host wysyła odpowiedzi po kolei. W razie błędu je odrzuca. Funkcja dostępna w instancji regionalnej i globalnej oraz w zakresach serwerowym i live. | `bad_argument`, jeśli `text` nie jest komponentem tekstowym lub przekracza 1 MiB. `budget_exceeded`, gdy rozmiar zmian oczekujących w kolejce tego wywołania przekroczy 8 MiB. |
| `command_run_console(line)` | Dodaje do kolejki polecenie bez początkowego `/`. Przy najbliższej barierze synchronizacyjnej serwer wykona je w imieniu konsoli. Jeśli wywołanie zwrotne zakończy się błędem, serwer odrzuci dodane w nim polecenia. Funkcja dostępna w instancji globalnej oraz w zakresach serwerowym i live. Wymaga uprawnienia `console`, które pozwala wykonać dowolne polecenie. Dlatego przy `require-trusted-plugins=true` operator musi [przyznać to uprawnienie](capabilities-and-budgets.md#capabilities) lub oznaczyć wtyczkę jako zaufaną. | `bad_argument`, jeśli wiersz jest pusty lub zawiera znak nowego wiersza. `budget_exceeded` po wyczerpaniu limitu bajtów na zmiany zlecone w tym wywołaniu. |
| `permission_register(node, granted_to)` | Rejestruje węzeł wraz z ustawieniem `PermissionDefault`. Ponowna rejestracja zmienia wartość domyślną. Z funkcji korzysta atrybut `@permission`. Dostępna tylko w instancji globalnej podczas wczytywania wtyczki. | `bad_argument`, jeśli węzeł jest nieprawidłowy lub wartość domyślna przekracza 6. `conflict`, jeśli węzeł zarejestrowała inna wtyczka. `wrong_phase` po wczytaniu wtyczki. |
| `permission_register_namespace(prefix, granted_to)` | Ustawia wartość domyślną dla wszystkich węzłów podrzędnych wobec `prefix`, także tych użytych po raz pierwszy dopiero później, np. `homes.warp.spawn` w obrębie `homes.warp`. Ustawienie nie obejmuje samego prefiksu i obowiązuje do usunięcia wtyczki z pamięci. Funkcja dostępna tylko w instancji globalnej podczas wczytywania wtyczki. | `bad_argument`, jeśli prefiks nie jest ani identyfikatorem wtyczki, ani nazwą w jej przestrzeni nazw, przekracza 126 bajtów lub wartość domyślna przekracza 6. `wrong_phase` po wczytaniu wtyczki. |
| `permission_list(in_namespaces, after, limit)` | Wyświetla najpierw zarejestrowane węzły, a następnie przestrzenie nazw. Dla każdego wpisu podaje identyfikator wtyczki i zadeklarowaną wartość domyślną. Funkcja `calcite.permissions.registrations` z SDK odczytuje w wywołaniu globalnym, serwerowym lub live do 128 wierszy naraz. Zacznij od `false` i pustej nazwy. Następnie przekazuj `is_namespace` i `name` z ostatniego wiersza, aż otrzymasz pustą stronę. Podczas wczytywania wtyczek lista zawiera tylko to, co zarejestrowano do tej pory. | `bad_argument`, gdy limit wykracza poza zakres od 1 do 128 lub podana niepusta nazwa jest nieprawidłowa. |
| `permission_check(player, node)` | Sprawdza, czy gracz ma dane uprawnienie. Zwraca 1, jeśli tak, lub 0, jeśli nie. Jeśli zarejestrowano dostawcę uprawnień, funkcja pyta go o decyzję. W przeciwnym razie uwzględnia ustawienie domyślne i poziom operatora danego gracza. Dostępna w instancji regionalnej i globalnej oraz w zakresach sieciowym, serwerowym i live. | `bad_handle`, jeśli uchwyt nie należy do gracza. `stale_handle`, jeśli serwer nie zna gracza. `denied` przy wywołaniu w trakcie sprawdzania uprawnień przez samego dostawcę. |

Gdy pasuje kilka reguł, pierwszeństwo ma decyzja dostawcy uprawnień, następnie ustawienie przypisane bezpośrednio do węzła, a na końcu ustawienie dla najdłuższego pasującego prefiksu.

Aby znaleźć deklarację dla `homes.edit`, zaimportuj `PermissionLookup` z `calcite.permissions` i zacznij od `var lookup = try PermissionLookup.new("homes.edit")`. Nieprawidłowe nazwy, w tym nazwy zawierające wielkie litery, powodują błąd `bad_argument`. W obrębie tego samego wywołania zwrotnego wywołaj `lookup.add(page)` dla każdej strony zarejestrowanych wpisów. Po ostatniej stronie `lookup.found()` zwraca pasujący wpis lub `none`. Przestrzeń nazw obejmuje tylko nazwy, w których po prefiksie występuje kropka. Zadeklarowana wartość domyślna może się różnić od rzeczywistych uprawnień gracza. Do sprawdzania dostępu używaj `permission_check`.

Szczegóły znajdziesz w dokumentacji API w sekcjach [Polecenia](api/command.md) i [Uprawnienia](api/permission.md).
