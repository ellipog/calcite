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
| `CommandInput.read(data)` | Odczytuje dane wejściowe polecenia. Pole `command` zawiera nazwę użytą przy rejestracji, `label` nazwę w postaci wpisanej przez nadawcę, np. `shop:balance`, `path` wszystkie słowa ścieżki, `sender` nadawcę typu `Source`, a `args` argumenty według nazw. Pole `suggest` wskazuje argument, którego dotyczy prośba o podpowiedzi, oraz wpisaną dotąd część tekstu. |
| `arg_text(cmd, name)` | Zwraca argument typu `String` lub nieprzetworzony tekst argumentu zdefiniowanego przez wtyczkę. |
| `arg_value<T>(cmd, name)` | Odczytuje argument jako wartość typu `T`, np. `i32`, `BlockPos` lub `Greedy`. |
| `arg_player(cmd, name)` | Zwraca argument typu `Player`. |
| `arg_parsed<T>(cmd, name)` | Zwraca argument wtyczki odczytany przez `T.parse_arg`. |
| `need(value, name)` | Zwraca wartość lub błąd „missing argument”, jeśli brakuje wymaganego argumentu. |
| `reply(ctx, text, failure)` | Wysyła `text` do nadawcy. Jeśli flaga `failure` jest ustawiona, tekst jest czerwony. |
| `suggest(ctx, options)` | Odpowiada na prośbę o podpowiedzi. Wysyła pierwsze 1000 propozycji. Wybrana propozycja zastępuje cały argument. Aby uzupełnić kolejne słowo argumentu typu `greedy`, zwróć znacznik złożony z polami `options` i `from`. W drugim polu podaj liczbę jednostek kodowych UTF-16 przed tym słowem. Propozycja może tam też być osobnym złożonym tagiem z `text`, `tooltip`, czyli komponentem tekstowym, i `number`, według której jest sortowana. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Tworzy specyfikację dla funkcji `command_register`. Parametr `replace` jest opcjonalny i po ustawieniu na true przejmuje `/<name>` od Vanilla, jak klucz specyfikacji poniżej. Do tworzenia poszczególnych argumentów służy `arg_spec`. |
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
| `replace` | Wartość logiczna. Wtyczka z uprawnieniem `whole_world` może przejąć nazwę `/<name>` zajętą przez wbudowane polecenie gry, tak jak wtyczka Bukkit. Wbudowane polecenie jest wtedy dostępne jako `/minecraft:<name>`, a w funkcjach nadal działa pod dotychczasową nazwą. |
| `replace_calcite` | To samo dla nazwy polecenia Calcite, np. `/health`. Polecenie Calcite nazywa się wtedy `/calcite:<name>`, a dziennik informuje o tym raz. |
| `blocks` | Wartość logiczna. Polecenie wykonują także bloki poleceń i wagoniki z takim blokiem, w zakresie `"global"`. `CommandInput.block` informuje, który to był, a `sender` to `Source.Console`. Jeśli polecenie przejmuje nazwę polecenia gry, bloki poleceń też wykonują pod tą nazwą polecenie wtyczki, a polecenie gry po `minecraft:`. Bez `blocks` nazwa pozostaje tam nazwą polecenia gry. `block.name` to jego nazwa: własna, `@`, jeśli jej nie ma, lub nazwa bytu, jako który `execute as` wykonuje polecenie. |
| `alias` | Wartość logiczna. Nazwa jest tylko inną nazwą polecenia. Jeśli tak nazywa się polecenie innej wtyczki, to ono otrzymuje `/<name>`, niezależnie od kolejności. |
| `qualified_only` | Wartość logiczna. Polecenie to tylko `/<plugin>:<name>`. `/<name>` pozostaje przy innym poleceniu o tej nazwie albo jest nieznanym poleceniem. Z `replace` polecenie vanilla o tej nazwie to tylko `/minecraft:<name>`. |
| `namespace` | Jeden z [folderów danych](data-and-config.md) wtyczki małymi literami, np. `shop`: polecenie to wtedy `/shop:<name>` zamiast `/<plugin>:<name>`. Polecenia o tej samej ścieżce i różnych przestrzeniach nazw to różne polecenia, a samą nazwę otrzymuje pierwsze. Wymaga uprawnienia `data_folder`. Z `whole_world` może to być też dowolne inne słowo, ale nie `minecraft`, `calcite` ani identyfikator lub folder innej wtyczki. |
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

### Pojedynczy argument {#one-argument-by-itself}

Wtyczka z `whole_world`, która odczytuje swoje polecenia własnym kodem, może poprosić serwer o sprawdzenie jednego argumentu. Rejestruje polecenie z `greedy_string` i pyta `argument_look` o każdą część wiersza. Serwer odpowiada za pomocą parserów i podpowiedzi własnych poleceń, więc selektor, blok lub przedmiot jest odczytywany tak jak w podstawowej wersji gry, z tymi samymi błędami. Tak znajdziesz graczy wskazanych przez selektor:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

Pytanie to złożony tag NBT:

| Klucz | Zawartość |
| --- | --- |
| `do` | `read`, `suggest`, `find` lub `test`. |
| `type` | Typ argumentu: dowolny z podstawowej wersji gry oprócz `score_holder`, np. `entity` lub `block_predicate`. Teksty z Brigadier to `word`, `quoted_string` i `greedy_string`. |
| `props` | Właściwości typu, tak jak w specyfikacji. `vec3` i `vec2` przyjmują też bajt `center`, 0, aby liczby całkowite pozostały bez zmian i nie były przesuwane na środek bloku. `time` przyjmuje `min`. |
| `text` | Wiersz, do 32 767 jednostek UTF-16. |
| `at` | Miejsce w `text`, w którym zaczyna się argument, domyślnie 0. |
| `by` | Złożony tag określający, kto pyta: `entity`, czyli uchwyt bytu, `world`, `pos` i `turn` (obrót w poziomie i w pionie), jeśli nie jest to miejsce tego bytu, oraz bajt `selectors`, 1, jeśli wolno mu używać selektorów, np. `@a`. Serwer nie sprawdza do tego żadnych uprawnień, więc sprawdź je wcześniej. Bez `by` jest to konsola, bez selektorów. |
| `world`, `pos` | Blok, na którym sprawdzany jest `block_predicate`. |
| `item` | Stos, na którym sprawdzany jest `item_predicate`. |
| `about` | Uchwyt bytu, który oznacza `*` w wynikach w `component`. |

Odpowiedź też jest złożonym tagiem:

| `do` | Odpowiedź |
| --- | --- |
| `read` | `end`, czyli miejsce w `text`, w którym argument się kończy, i `value`, czyli jego wartość. Argument wskazujący coś do znalezienia nie ma `value`. |
| `suggest` | `options`, każda z `text`, `tooltip`, jeśli go ma, i `number`, jeśli jest liczbą, oraz `start` i `end`, czyli część `text`, którą zastępują. Podawane są pierwsze 16 384. Jeśli jest ich więcej, `total` podaje liczbę. |
| `find` | `found`: uchwyty bytów wybranych przez selektor, `uuid` i `name` każdego gracza z `game_profile`, miejsce wskazane przez współrzędne, obrót w poziomie i w pionie z `rotation`, liczba z `angle`, nazwa z `function` lub nazwy wszystkich funkcji ze znacznika, tekst `message` z nazwami wybranymi przez jej selektory lub `component`, w którym selektory, wyniki i NBT zastąpiono ich zawartością. |
| `test` | `passed`: 1, 0 lub -1 dla bloku w niewczytanym chunku. |

Jeśli argumentu nie można odczytać lub nie ma jedynego bytu, który ma wskazywać, odpowiedź zawiera tylko `error`, czyli komunikat z podstawowej wersji gry jako komponent tekstowy, i `cursor`, czyli miejsce w `text` lub -1, jeśli go nie ma. Miejsca liczone są w jednostkach UTF-16, tak jak w Brigadier.

### Co widzi gracz {#what-a-player-is-shown}

Klient uzupełnia i sprawdza polecenie na podstawie drzewa poleceń przesłanego przez serwer. Wtyczka, która przyjmuje `greedy_string` i sama odczytuje wiersz, może mimo to pokazać klientowi prawdziwe argumenty polecenia. Za każdym razem, gdy klient gracza ma otrzymać polecenia, wywoływane jest `"commands_sent"` z `trees`, listą początkowo pustą. Dodaj do niej złożony tag dla każdego polecenia, które ma wyglądać inaczej, i zachowaj to, co dodały inne wtyczki:

| Klucz | Zawartość |
| --- | --- |
| `commands` | Lista uchwytów zwróconych przez `command_register` dla poleceń. Drzewo, którego węzły mają `names`, ich nie potrzebuje. |
| `nodes` | Lista węzłów drzewa, z samym poleceniem na początku. Jeśli jest pusta, gracz nie widzi polecenia. |

Węzeł to złożony tag:

| Klucz | Zawartość |
| --- | --- |
| `name` | Słowo lub nazwa argumentu. |
| `parser`, `props` | Typ argumentu i jego właściwości, tak jak w `argument_look`. `pattern`, `score_holder` oraz typy łupów, źródeł slotów i dostawców liczb nie mogą być pokazane. Węzeł bez `parser` to słowo. |
| `suggest` | `ask_server`, aby argument uzupełniała wtyczka, tak jak w specyfikacji. |
| `runs` | Bajt 1, jeśli polecenie może się tu kończyć. |
| `restricted` | Bajt 1, jeśli niektórzy gracze nie mogą go używać. Klient pyta wtedy, zanim wykona go kliknięcie na czacie. |
| `children` | Indeksy w `nodes` węzłów, które mogą następować. |
| `redirect` | Indeks węzła, którego dzieci następują po tym, lub -1 dla wszystkich istniejących poleceń, tak jak po `execute run`. |
| `names` | Nazwy poleceń, pod którymi pokazywane jest słowo, w postaci z `commands` zdarzenia. Mogą należeć do kogokolwiek. Nazwa, której nikt nie ma, też jest pokazywana, ale nie można jej wykonać. |
| `adds` | Bajt 1, aby dodać `children` węzła do tego, co te polecenia już mają, zamiast to zastępować. |

Serwer nadal odczytuje polecenie tak, jak je zarejestrowano, więc nie decyduje to o tym, kto może je wykonać. Drzewo, którego nie mógłby użyć żaden klient, np. zapętlone lub z nieistniejącym parserem, jest pomijane z ostrzeżeniem w dzienniku. Gracz widzi wtedy argumenty, z którymi zarejestrowano polecenie. Wszystkie drzewa dla jednego gracza mogą mieć łącznie 8192 węzły.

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

### Polecenia Minecrafta {#minecrafts-commands}

Za pomocą `player_set_permissions` wtyczka z `player_admin` może też nadawać graczom polecenia samego Minecrafta i odbierać te, które mają wszyscy. Ich węzły mają nazwy takie jak w Paper: `minecraft.command.` i polecenie, np. `minecraft.command.time`. Dotyczy to także `minecraft.command.op`: kto je otrzyma, może użyć `/op`, a więc uczynić operatorem samego siebie. Przyznawaj `player_admin` tylko wtyczkom, którym można to powierzyć. Domyślnie `player_admin` wystarcza dla każdego polecenia, tak jak w Paper. Przy `require-trusted-plugins=true` węzeł polecenia Minecrafta lub `minecraft.commandblock` ustawiony na true liczy się tylko od wtyczki, która ma też `session_op`. Do odebrania polecenia także tam wystarcza `player_admin`, a dziennik raz informuje, która wtyczka potrzebuje zgody.

- Polecenie wymagające poziomu operatora jest dostępne dla graczy z tym poziomem lub węzłem. Odebranie węzła niczego nie odbiera operatorowi.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` i `/list` nie wymagają poziomu. Gdy wtyczka mówi coś o ich węźle, decyduje on sam, także w przypadku operatorów. `/tell` i `/w` podlegają `minecraft.command.msg`, a `/help` podlega `bukkit.command.help`.
- Po `execute run` polecenie wymaga własnego węzła. Selektory, np. `@a`, wymagają `minecraft.command.selector`.
- Dla graczy bez tego poziomu liczy się też kilka innych węzłów: `minecraft.commandblock` do zmieniania i niszczenia bloków poleceń w trybie kreatywnym, `minecraft.debugstick` dla patyka debugowania w tym trybie, `minecraft.debugstick.always` dla niego w każdym trybie i `minecraft.nbt.place` do stawiania spawnera z jego danymi. `minecraft.nbt.copy` dotyczy wybierania bloku wraz z danymi, co może robić każdy, dopóki nie zostanie mu to odebrane. `minecraft.admin.command_feedback` samo decyduje, kto dowiaduje się o poleceniach wykonywanych przez innych.

Gracz, o którym nie mówi nic żadna wtyczka, ma polecenia wynikające z jego poziomu operatora. To, co mówi wtyczka, obowiązuje od następnego wpisanego polecenia. Klient nie otrzymuje z tego powodu ponownie listy poleceń: robi to [czynność](entities.md#acts) `commands`.

## Wywołania {#calls}

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `command_register(spec)` | Rejestruje polecenie na podstawie specyfikacji NBT, która zawiera stałe słowa ścieżki, argumenty i ich parsery, indeks pierwszego opcjonalnego argumentu, węzeł uprawnień i zakres. Zwraca uchwyt polecenia. Z tej funkcji korzysta atrybut `@command`. Dostępna tylko w instancji globalnej podczas wczytywania wtyczki. Wymaga uprawnienia `commands`. | `bad_layout`, jeśli nie można odczytać specyfikacji. Przyczynę znajdziesz w dzienniku serwera. Ścieżka może mieć najwyżej 8 słów. Każde słowo musi mieć od 1 do 64 bajtów i nie może zawierać spacji, znaku sterującego, `:` ani liter od `A` do `Z`. Inne przyczyny to więcej niż 16 argumentów, powtarzające się nazwy argumentów, nazwa argumentu typu `message` dłuższa niż 16 znaków, wartości graniczne niezgodne z parserem lub parser niedostępny dla poleceń wtyczek. `conflict`, jeśli wtyczka już zarejestrowała tę ścieżkę lub w tym samym miejscu stałe słowo i argument mają tę samą nazwę. `bad_argument`, jeśli identyfikator wtyczki zawiera `.` i nie może służyć jako prefiks polecenia. `missing_capability`, jeśli `replace` ma wartość true, a wtyczka nie ma uprawnienia `whole_world`. `wrong_phase` po wczytaniu wtyczki. |
| `command_reply(text, failure)` | Odpowiada nadawcy bieżącego polecenia. Gdy flaga `failure` jest ustawiona, odpowiedź jest czerwona. Parametr `text` to komponent tekstowy w formacie NBT. Po pomyślnym zakończeniu wywołania host wysyła odpowiedzi po kolei. W razie błędu je odrzuca. Funkcja dostępna w instancji regionalnej i globalnej oraz w zakresach serwerowym i live. | `bad_argument`, jeśli `text` nie jest komponentem tekstowym lub przekracza 1 MiB. `budget_exceeded`, gdy rozmiar zmian oczekujących w kolejce tego wywołania przekroczy 8 MiB. |
| `command_run_console(line)` | Dodaje do kolejki polecenie bez początkowego `/`. Przy najbliższej barierze synchronizacyjnej serwer wykona je w imieniu konsoli. Jeśli wywołanie zwrotne zakończy się błędem, serwer odrzuci dodane w nim polecenia. Zlecone w `"player_quit"` wykonuje się, gdy gracz jeszcze jest na serwerze, a zmiany, jakie w nim wprowadzi, zostają zapisane. Funkcja dostępna w instancji globalnej oraz w zakresach serwerowym i live. Wymaga uprawnienia `console`, które pozwala wykonać dowolne polecenie. Dlatego przy `require-trusted-plugins=true` operator musi [przyznać to uprawnienie](capabilities-and-budgets.md#capabilities) lub oznaczyć wtyczkę jako zaufaną. | `bad_argument`, jeśli wiersz jest pusty lub zawiera znak nowego wiersza. `budget_exceeded` po wyczerpaniu limitu bajtów na zmiany zlecone w tym wywołaniu. |
| `command_add(spec)` | Rejestruje polecenie po wczytaniu wtyczki, ze specyfikacją taką jak dla `command_register`. Gracze mają je najpóźniej w następnym ticku. Nieudane wywołanie zwrotne nie rejestruje żadnego. Instancja globalna. | Tak jak `command_register` oraz `budget_exceeded` powyżej 4096 poleceń. |
| `command_remove(command)` | Wycofuje polecenie zarejestrowane przez wtyczkę. Instancja globalna. | `stale_handle` dla polecenia, którego nie ma. |
| `argument_look(ask)` | Odczytuje, uzupełnia, znajduje lub sprawdza [pojedynczy argument](#one-argument-by-itself), tak jak polecenia samego serwera. Niczego nie zmienia. Tylko w zakresie serwera. | `bad_argument` dla nieistniejącego pytania lub typu albo `at` poza tekstem. `stale_handle` dla bytu lub świata, którego już nie ma. `budget_exceeded` dla tekstu powyżej 32 767 jednostek UTF-16 lub selektora wybierającego ponad 65 536 bytów. `wrong_phase`, gdy serwer jest w trakcie czegoś i nie może tego sprawdzić. `unsupported` dla wtyczki natywnej, która przez `find` pyta o `game_profile`, bo może to wymagać zapytania do Mojang. |
| `command_names()` | Nazwy wszystkich poleceń, serwera i wtyczek, jako lista NBT ciągów znaków. Nazwa polecenia wtyczki występuje też po jej przestrzeni nazw, `<namespace>:<name>`. Region, instancja globalna i sieć. | `wrong_phase` podczas wczytywania. |
| `player_run_command(player, line)` | Dodaje do kolejki polecenie bez początkowego `/`, które na barierze wykona się jako gracz, jakby je wpisał, ale bez `"command_preprocess"`. Gracz ma uprawnienia z chwili zlecenia, nawet jeśli to samo wywołanie je odbiera. Region lub instancja globalna. Wymaga `player_admin`. | `bad_argument` dla pustego wiersza lub zawierającego znak nowego wiersza. `stale_handle` dla gracza, którego już nie ma. |
| `command_run_now(from, line)` | Wykonuje polecenie przed powrotem, jako konsola, byt lub blok poleceń, i zwraca jego wynik. Gdy trwa inne polecenie, np. w funkcji obsługi `@command` lub zdarzenia przez nie wywołanego, trafia do jego kolejki, tak jak w grze, i wykonuje się po zakończeniu wywołania: odpowiedź zawiera wtedy `later` z `command`. Jeśli nie jest to możliwe, np. gdy wtyczka nasłuchuje czegoś, co polecenie wywołuje, trafia do kolejki jak wyżej, a odpowiedź zawiera `later` z powodem. Wiersz, którego nie można odczytać, nie jest wykonywany, a odpowiedź zawiera `fault` z opisem błędu. Tylko w zakresie serwera. | Tak jak `command_run_console` oraz `stale_handle`, gdy wykonawcy już nie ma. |
| `player_run_command_now(player, line)` | To samo jako gracz. | Tak jak `player_run_command`. |
| `command_turn(number)` | Podczas wykonywania polecenia sprawia, że jego kolejka wywoła wtyczkę, gdy do tego dojdzie: jest to wywołanie dla polecenia, którego `CommandInput.turn` jest równe tej liczbie. Zwraca false, jeśli nie trwa żadne polecenie. Tylko w zakresie serwera. | |
| `command_check(from, line)` | Czy ten, kogo wskazuje `from`, ma polecenie, od którego zaczyna się wiersz, w `known`, oraz co jest nie tak z wierszem, w `fault`, jeśli nie można go odczytać. `from` jest takie jak w `command_run_now` lub zawiera `player`. Tylko w zakresie serwera. | `stale_handle`, gdy już go nie ma. |
| `permission_register(node, granted_to)` | Rejestruje węzeł wraz z ustawieniem `PermissionDefault`. Ponowna rejestracja zmienia wartość domyślną. Z funkcji korzysta atrybut `@permission`. Dostępna tylko w instancji globalnej podczas wczytywania wtyczki. | `bad_argument`, jeśli węzeł jest nieprawidłowy lub wartość domyślna przekracza 6. `conflict`, jeśli węzeł zarejestrowała inna wtyczka. `wrong_phase` po wczytaniu wtyczki. |
| `permission_set_default(node, granted_to)` | To samo po wczytaniu wtyczki. Obowiązuje od razu, także dla poleceń widocznych dla graczy, i zostaje cofnięte, jeśli wywołanie się nie powiedzie. Region, instancja globalna i sieć. | Tak jak `permission_register`, ale nigdy `wrong_phase`. `budget_exceeded`, gdy serwer ma już 65536 węzłów. |
| `permission_register_namespace(prefix, granted_to)` | Ustawia wartość domyślną dla wszystkich węzłów podrzędnych wobec `prefix`, także tych użytych po raz pierwszy dopiero później, np. `homes.warp.spawn` w obrębie `homes.warp`. Ustawienie nie obejmuje samego prefiksu i obowiązuje do usunięcia wtyczki z pamięci. Funkcja dostępna tylko w instancji globalnej podczas wczytywania wtyczki. | `bad_argument`, jeśli prefiks nie jest ani identyfikatorem wtyczki, ani nazwą w jej przestrzeni nazw, przekracza 126 bajtów lub wartość domyślna przekracza 6. `wrong_phase` po wczytaniu wtyczki. |
| `permission_list(in_namespaces, after, limit)` | Wyświetla najpierw zarejestrowane węzły, a następnie przestrzenie nazw. Dla każdego wpisu podaje identyfikator wtyczki i zadeklarowaną wartość domyślną. Funkcja `calcite.permissions.registrations` z SDK odczytuje w wywołaniu globalnym, serwerowym lub live do 128 wierszy naraz. Zacznij od `false` i pustej nazwy. Następnie przekazuj `is_namespace` i `name` z ostatniego wiersza, aż otrzymasz pustą stronę. Podczas wczytywania wtyczek lista zawiera tylko to, co zarejestrowano do tej pory. | `bad_argument`, gdy limit wykracza poza zakres od 1 do 128 lub podana niepusta nazwa jest nieprawidłowa. |
| `permission_check(player, node)` | Sprawdza, czy gracz ma dane uprawnienie. Zwraca 1, jeśli tak, lub 0, jeśli nie. Jeśli zarejestrowano dostawcę uprawnień, funkcja pyta go o decyzję. W przeciwnym razie uwzględnia ustawienie domyślne i poziom operatora danego gracza. Dostępna w instancji regionalnej i globalnej oraz w zakresach sieciowym, serwerowym i live. | `bad_handle`, jeśli uchwyt nie należy do gracza. `stale_handle`, jeśli serwer nie zna gracza. `denied` przy wywołaniu w trakcie sprawdzania uprawnień przez samego dostawcę. |
| `player_set_permissions(player, nodes)` | Nadaje graczowi węzły lub je odbiera, niezależnie od wszystkiego innego. `nodes` to złożony tag NBT z bajtem dla każdego, 1 lub 0. Zastępuje wszystko, co wtyczka wcześniej powiedziała o graczu, więc pusty złożony tag to cofa. Gdy wtyczki są niezgodne, decyduje ta, która wywołała funkcję ostatnia. Obowiązuje do wyjścia gracza lub przeładowania wtyczki. Region lub instancja globalna. Wymaga `player_admin`. | `bad_argument` dla niepoprawnego węzła. `budget_exceeded` powyżej 4096 węzłów. `stale_handle` dla gracza, którego już nie ma. |
| `permission_answers(on)` | Sprawia, że serwer pyta wtyczkę o węzły, o których nic nie powiedziała przez `player_set_permissions`, albo przestaje pytać. `permission_check` innej wtyczki w zakresie globalnym lub serwera czeka wtedy na odpowiedź, którą wtyczka podaje w wywołaniu rodzaju `provider` z celem 0, tak jak swoją podaje dostawca uprawnień. Sprawdzenie w regionie nigdy nie czeka. Odpowiedź jest pamiętana, dopóki wtyczka znów nie powie czegoś o tym graczu. Gdy wywołuje to kilka wtyczek, pytana jest ostatnia. Region lub instancja globalna. Wymaga `player_admin`. | |
| `permission_nodes(seen)` | Węzły zarejestrowane przez wtyczki i wymagane przez ich polecenia, każdy ze swoim `PermissionDefault`, oraz `version`. Przekazana następnym razem jako `seen` powoduje pominięcie węzłów, jeśli nic się nie zmieniło. Region, instancja globalna i sieć. | |

Gdy pasuje kilka reguł, pierwszeństwo ma to, co o graczu mówi `player_set_permissions`, następnie odpowiedź wtyczki, która wywołała `permission_answers`, potem decyzja dostawcy uprawnień, ustawienie przypisane bezpośrednio do węzła, a na końcu ustawienie dla najdłuższego pasującego prefiksu.

Aby znaleźć deklarację dla `homes.edit`, zaimportuj `PermissionLookup` z `calcite.permissions` i zacznij od `var lookup = try PermissionLookup.new("homes.edit")`. Nieprawidłowe nazwy, w tym nazwy zawierające wielkie litery, powodują błąd `bad_argument`. W obrębie tego samego wywołania zwrotnego wywołaj `lookup.add(page)` dla każdej strony zarejestrowanych wpisów. Po ostatniej stronie `lookup.found()` zwraca pasujący wpis lub `none`. Przestrzeń nazw obejmuje tylko nazwy, w których po prefiksie występuje kropka. Zadeklarowana wartość domyślna może się różnić od rzeczywistych uprawnień gracza. Do sprawdzania dostępu używaj `permission_check`.

Szczegóły znajdziesz w dokumentacji API w sekcjach [Polecenia](api/command.md) i [Uprawnienia](api/permission.md).
