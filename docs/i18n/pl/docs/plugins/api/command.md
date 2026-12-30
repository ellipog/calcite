---
title: Polecenia
description: Dodawaj polecenia z argumentami, odpowiadaj osobom, które je wpisały, i wykonuj polecenia konsoli.
---

# Polecenia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Drzewa poleceń Brigadier rejestrowane podczas ładowania, odpowiedzi dla nadawców i polecenia konsoli.

## command_register

Rejestruje drzewo poleceń. Host filtruje je według uprawnień i wysyła klientom jako część standardowego drzewa gry. Dzięki temu klient uzupełnia i sprawdza argumenty tak jak w przypadku wbudowanych poleceń.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, tylko w fazie wczytywania | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `spec` | `bytes` | Złożony znacznik NBT. Pole `path` zawiera dosłowne słowa polecenia, z których pierwsze może zaczynać się od własnego znaku `/`. Pole `args` zawiera argumenty z odpowiadającymi im parserami Brigadier, `optional_from` to indeks pierwszego opcjonalnego argumentu, a `permission` to węzeł uprawnienia. Pole `scope` określa zakres. Wartość `region` udostępnia polecenie graczom, `global` również konsoli, a `live` zarówno graczom, jak i konsoli. W tym ostatnim przypadku polecenie wykonuje aktywna instancja wtyczki. Pole logiczne `replace` pozwala przejąć nazwę wbudowanego polecenia gry, a `replace_calcite` nazwę polecenia Calcite. Oba wymagają `whole_world`. Pole `namespace` to jeden z katalogów danych wtyczki zapisany małymi literami, umieszczany przed nazwą zamiast ID wtyczki. Od wersji 1.900 jest też pole logiczne `joins`, dla części polecenia, które ma gra albo inna wtyczka: przy ścieżce `team` i `shop` polecenie `/team shop` należy do wtyczki, a reszta `/team` pozostaje bez zmian, dla tych samych osób. Ono także wymaga `whole_world`. Można też podać `help`, opcjonalny zwykły tekst dla `/help`, do ośmiu wierszy i 2048 bajtów w UTF-8. Spośród znaków sterujących C0 i C1 dozwolony jest tylko znak nowego wiersza LF. Znaki tabulacji, DEL i znak paragrafu (`U+00A7`) rozpoczynający kody kolorów są niedozwolone. `@command` sprawdza tekst pomocy podczas kompilacji. Serwer sprawdza go przy rejestracji polecenia. |

Wynik: [`handle:command`](README.md#handles). Polecenie.

## command_reply

Odpowiada nadawcy bieżącego polecenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `bytes` | Odpowiedź w postaci komponentu tekstowego NBT. |
| `failure` | `bool` | Wyświetla odpowiedź na czerwono jako komunikat o niepowodzeniu, tak jak błędy w podstawowej wersji gry. |

W razie powodzenia zwraca 0.

## command_run_console

Wykonuje polecenie w imieniu konsoli na barierze synchronizacyjnej.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `line` | `str` | Polecenie bez znaku `/`. |

W razie powodzenia zwraca 0.

## command_add

Rejestruje polecenie tak jak `command_register`, ale po wczytaniu wtyczki. Gracze mają je w następnej wysłanej liście poleceń, najpóźniej w kolejnym ticku. Jeśli wywołanie ulegnie awarii, polecenie nie zostanie zarejestrowane. Wtyczka może mieć 4096 poleceń.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `spec` | `bytes` | Specyfikacja polecenia w postaci przyjmowanej przez `command_register`. |

Wynik: [`handle:command`](README.md#handles). Polecenie.

## command_remove

Wycofuje polecenie zarejestrowane przez wtyczkę. Zwraca `stale_handle` dla polecenia, którego ona nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | Polecenie. |

W razie powodzenia zwraca 0.

## player_run_command

Na barierze wykonuje polecenie jako gracz, z jego uprawnieniami. Działa to tak, jakby gracz je wpisał, ale `command_preprocess` nie jest wywoływane. Polecenie z podpisaną wiadomością, np. `/msg`, nie zostanie wykonane na serwerze wymuszającym podpisy. Gracz ma to, co dawały mu `player_set_permissions` i lista operatorów w chwili zlecenia, nawet jeśli to samo wywołanie to odbierze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `line` | `str` | Polecenie bez znaku `/`. |

W razie powodzenia zwraca 0.

## command_names

Nazwy wszystkich poleceń, własnych serwera i wtyczek, te drugie także z przestrzenią nazw, np. `shop:balance`. Jest wśród nich polecenie dodane w tym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Lista NBT wartości string, bez `/`.

## command_run_now

Wykonuje polecenie jako konsola, byt lub blok poleceń przed powrotem, po wszystkim, co wywołanie zrobiło do tej pory, więc następne wywołanie odczyta już jego skutki. Pozostają one, nawet jeśli wywołanie potem się nie powiedzie. `command_preprocess` nie jest wywoływane. Gdy trwa inne polecenie, np. własne polecenie wtyczki lub zdarzenie przez nie wywołane, to trafia do jego kolejki, tak jak w grze: wykona się po zakończeniu wywołania i wszystkiego, co wydano wcześniej, `later` ma wartość `command`, a `known` mówi, czy wykonujący ma to polecenie. Z `hears` nie czeka na to. Jeśli z innego powodu nie może się jeszcze wykonać, trafia do kolejki tak jak w `command_run_console`, a `later` podaje powód: `heard`, wtyczka nasłuchuje czegoś, co polecenie może wywołać, a serwer nie wywołuje żadnej wtyczki w trakcie wywołania innej; `before`, czeka jeszcze wcześniejsze polecenie; `packets`, wtyczka przechwytuje dane wysyłane klientom; `busy`, serwer jest w trakcie innej czynności; `plugin`, jest to polecenie innej wtyczki; lub `native`, wywołuje wtyczka natywna. Wiersz, którego nie można odczytać, nie jest wykonywany, nikt nie jest powiadamiany, a `fault` mówi, co jest z nim nie tak.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `bytes` | Kto je wykonuje, złożony tag NBT. Pusty oznacza konsolę. `entity`, czyli uchwyt, to byt, a wagonik z blokiem poleceń wykonuje je jako byt. `block`, czyli pozycja, i `world`, czyli uchwyt, to blok poleceń. `at`, czyli trzy wartości double, `yaw`, `pitch`, `world` i `level` od 0 do 4 zmieniają miejsce, w którym konsola lub byt je wykonuje, i to, co im wolno. Z `hears` równym 1 komunikaty wracają w `said` i nikt inny ich nie otrzymuje. Od wersji 1.900 przy `as_is` równym 1 wiersz z `/function` uruchamia funkcję tak, jak wywołuje ją sam kod gry: nikt nie pyta, czy wolno im używać `/function`, polecenia funkcji działają niezależnie od ich własnych uprawnień, a ich odpowiedzi do nich trafiają, ale znak `@` działa tylko wtedy, gdy sami mogą go używać. |
| `line` | `str` | Polecenie bez znaku `/`. |

Wynik: `bytes`. Złożony tag NBT. `fault`, jeśli wiersza nie można odczytać, z angielskim komunikatem gry i miejscem w wierszu, a do tego `known` równe 1. `later`, jeśli polecenie trafiło do kolejki, a przy `command` także `known`. W pozostałych przypadkach `known`, czyli czy wykonujący ma to polecenie, `success` i `result`, czyli wynik, a z `hears` także `said`, czyli lista komponentów tekstowych.

## player_run_command_now

Wykonuje polecenie jako gracz, z jego uprawnieniami, przed powrotem, tak jak `command_run_now` dla konsoli. Jeśli nie może się jeszcze wykonać, trafia do kolejki tak jak w `player_run_command`, a `later` podaje powód.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `line` | `str` | Polecenie bez znaku `/`. |

Wynik: `bytes`. Tak jak w `command_run_now`, bez `said`.

## argument_look

Analizuje jeden argument polecenia dla wtyczki, która sama odczytuje swoje polecenia. `read` mówi, jak daleko w tekście dociera parser Minecrafta i co z niego odczytuje albo co i gdzie jest błędne. `suggest` podaje, co Minecraft tam podpowiada, `find`, które byty, profile lub miejsce oznacza to dla pytającego, a `test`, czy predykat jest spełniony dla bloku lub przedmiotu. Funkcja niczego nie zmienia. To, czy wolno używać selektorów, określa wywołujący w `selectors` pod `by`, a serwer nie sprawdza uprawnień. Przewodnik po poleceniach wymienia pytania i odpowiedzi. Zwraca `bad_argument` dla nieistniejącego pytania lub typu, `stale_handle` dla bytu lub świata, którego już nie ma, `budget_exceeded` dla tekstu dłuższego niż 32,767 jednostek UTF-16 lub selektora wybierającego ponad 65,536 bytów oraz `wrong_phase`, gdy serwer jest w trakcie innej czynności i nie może się rozejrzeć. Wtyczka natywna otrzymuje `unsupported` dla `find` z `game_profile`, bo może to wymagać oczekiwania na odpowiedź Mojang.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `ask` | `bytes` | Co przeanalizować, złożony tag NBT. |

Wynik: `bytes`. Wynik analizy, złożony tag NBT.

## command_turn

W trakcie wykonywania polecenia sprawia, że jego kolejka wywoła wtyczkę, gdy do tego dojdzie, po wszystkim, co wydano wcześniej: będzie to wywołanie polecenia, którego dane wejściowe zawierają `turn`, czyli numer, i puste `command`. Dzięki temu wtyczka wykonująca własne polecenie zachowuje kolejność gry. Zwraca false, jeśli żadne polecenie nie trwa, i wtedy nic nie robi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `number` | `i64` | Co otrzyma wywołanie, aby wtyczka mogła je rozpoznać. |

Wynik: `bool`. Czy trwa polecenie, które teraz to ma.

## command_check

Czy można by wykonać dany wiersz: czy wykonujący ma polecenie wskazane pierwszym słowem i co jest nie tak z resztą, z punktu widzenia `command_run_now`. Nic nie jest wykonywane i nikt nie jest powiadamiany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `bytes` | Kto miałby go wykonać, tak jak w `command_run_now`, lub `player`, czyli uchwyt, dla gracza. |
| `line` | `str` | Polecenie bez znaku `/`. |

Wynik: `bytes`. Złożony tag NBT: `known`, czyli czy ma to polecenie, oraz `fault`, czyli co jest nie tak z wierszem, jeśli nie można go odczytać. Gdy polecenie nie istnieje lub jest niepełne, `unknown` to komponent tekstowy, który by zobaczył.
