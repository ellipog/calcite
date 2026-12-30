---
title: Serwer, czas i losowość
description: Odczytuj czas gry i listę graczy online, wysyłaj wiadomości do wszystkich i generuj liczby losowe, które będą takie same przy odtwarzaniu rozgrywki.
---

# Serwer, czas i losowość

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Czas gry, czas rzeczywisty w danym ticku, spis graczy, wiadomości do wszystkich i własne deterministyczne strumienie liczb losowych wtyczki (D44).

## server_tick

Liczba ticków od utworzenia świata, czyli czas gry w podstawowej wersji Minecrafta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Wynik: `i64`. Czas gry.

## server_now_millis

Czas zegara systemowego odczytany raz na początku tego ticka i zapisany w dzienniku danych wejściowych. Dzięki temu każde wywołanie w tym samym ticku zwraca ten sam czas, a `--replay` go odtwarza (D44).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Wynik: `i64`. Liczba milisekund od początku epoki Uniksa.

## server_players

Lista graczy z początku tego ticka w ustalonej kolejności.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layouts:PlayerInfo`](types.md#playerinfo). Jeden rekord na każdego gracza online.

## server_broadcast

Wysyła wiadomość systemową do wszystkich graczy online lub tylko do tych, którzy mają wskazane uprawnienie. Wiadomość jest rozsyłana przy barierze synchronizacji w tym samym ticku. Zwraca `denied` podczas `plugin_broadcast`, również w usługach wywołanych przez procedurę obsługi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `bytes` | Wiadomość jako komponent tekstowy NBT. |
| `permission` | `str` | Węzeł uprawnienia wymaganego od gracza lub pusty ciąg dla wszystkich graczy. |

W razie powodzenia zwraca 0.

## server_protocol

Wersja protokołu używana przez ten serwer.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Wynik: `u32`. Numer wersji protokołu.

## server_game_version

Wersja Minecrafta, na której działa ten serwer, np. `26.4`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Nazwa wersji.

## random_u64

Kolejna wartość z własnego strumienia liczb losowych wtyczki w tym regionie, w instancji globalnej lub na tym etapie generowania chunka. Ziarno strumienia jest wyznaczane deterministycznie (D44). Dla wtyczki z `follows = "paper"` pochodzi ona zamiast tego z tajnej wartości systemu, której nikt nie może odgadnąć.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Wynik: `u64`. 64 losowe bity.

## random_bytes

Bajty z tego samego strumienia, z którego korzysta `random_u64`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `len` | `u32` | Liczba bajtów. |

Wynik: `bytes`. Losowe bajty w liczbie `len`.

## server_worlds

Wszystkie wczytane światy wraz z ich zakresami wysokości budowania. Pierwszy na liście jest świat podstawowy (Overworld). Funkcja `world_name` zwraca nazwę świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layouts:WorldInfo`](types.md#worldinfo). Jeden rekord na świat.

## server_online_mode

Czy serwer weryfikuje konta graczy w usłudze Mojang zgodnie z ustawieniem `online-mode`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## server_max_players

Limit graczy na serwerze określony przez `max-players`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Zwraca liczbę elementów. Maksymalna liczba graczy.

## server_level_name

Nazwa folderu świata określona przez `level-name`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Nazwa, np. `world`.

## server_plugins

Wyświetla włączone wtyczki w kolejności ładowania. Nowa wersja pojawia się dopiero po przejęciu działania. Gdy lista przekracza 1 MiB, zwraca `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Jedna para `id version` w każdym wierszu, bez metadanych kompilacji. Pomiń wszystko, co wiersz zawiera dalej, bo późniejsze wersje mogą dodać więcej. Pusty wynik, jeśli nie ma włączonych wtyczek.

## server_ticking_worlds

Czy to wywołanie trwa, gdy serwer jest w trakcie ticku świata, bez względu na to, którego. Zamrożony tick też się liczy. Zagnieżdżone wywołania widzą tę samą fazę. Zarówno `tick_start`, jak i `tick_end` odbywają się poza nią.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## server_pause_hold

Określa, czy ta wtyczka zapobiega wstrzymaniu pustego serwera. Działa w `on_load`, poleceniu globalnym lub zadaniu globalnym. W pozostałych przypadkach zwraca `wrong_phase`, także w poleceniu wtyczki `live`, która może zamiast tego zaplanować zadanie globalne. Liczy się tylko ostatnie żądanie udanego wywołania. Nieznane polecenie lub polecenie zgłaszające błąd niczego nie zmienia. Wyłączenie lub zastąpienie wtyczki usuwa jej żądanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `ticks` | `u32` | Przez ile ticków serwera ma działać, albo wartość z `PauseHold`. Zastępuje to, co zostało z poprzedniego żądania tej wtyczki, i nie wpływa na żądania innych. |

W razie powodzenia zwraca 0.

## server_paused

Zwraca ostatnią decyzję o wstrzymaniu pustego serwera. Odczyt nie wpływa na odliczanie. Żądanie działa od następnej decyzji. Ta wartość jest niezależna od `/tick freeze`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## network_servers

Serwery sieci, do której należy ten serwer, łącznie z nim samym, w kolejności z `network.toml`. Puste dla serwera, który nie należy do sieci.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Nienazwana lista NBT złożona z compoundów, po jednym na serwer: ciągi `id` i `name` oraz bajty `entry` i `here`, równe 1 dla serwera, na który trafiają nowi gracze, i dla tego serwera.

## plugin_description

Odczytuje opis aktywnej wtyczki i sprawdza jej zależności względem aktywnych wersji. Podczas przeładowania dotychczasowy opis pozostaje widoczny do chwili przejęcia pracy przez nową wersję. Nieprawidłowy identyfikator daje `bad_argument`. Brak wtyczki lub jej wyłączenie daje `not_found`. Opis może obejmować do 128 zależności i 512 porównań wersji. Sprawdzany tekst i wynik mają osobne limity po 64 KiB. Przekroczenie limitu daje `budget_exceeded` i pozostawia dostęp do `server_plugins`. W `on_load` wtyczka nie może jeszcze odczytać własnego nowego opisu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `plugin` | `str` | Dokładny identyfikator wtyczki. |

Wynik: `bytes`. Jeden nienazwany związek NBT. Napisy `id`, `name`, `version`. Dwie liczby typu long `api_major`, `api_minor`. Opcjonalny napis `mc_version`. Flaga bajtowa `reloadable`. Lista związków według identyfikatora `dependencies` (`id`, `soft`, `state`). `state` (jedna z wartości `absent`, `mismatch`, `matched`). Późniejsze wersje mogą dodać kolejne stany.

## server_build

Odczytaj wersje gry, protokołu i API działającego serwera oraz publiczne dane wydania zapisane przy kompilacji. Lokalna kompilacja może nie zawierać tych danych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Jeden nienazwany znacznik złożony NBT. Napisy `channel` i `game_version`, liczba int `protocol`, liczby long `api_major` i `api_minor` oraz opcjonalne napisy `tag`, `commit`, `commit_time` i `base_time`. `channel` to `release`, `nightly`, `maintenance`, `custom` lub `dev`, a późniejsze wersje mogą dodać kolejne. `tag` to tag wydania, na przykład `v1.1.0`, `commit` to pełny hash rewizji, a czas podano w UTC, na przykład `2026-12-25T03:27:28Z`.

## scoreboard_read

Obecna tablica wyników świata, bez zmian zleconych w tym wywołaniu: złożony tag NBT, w jakim zapisuje ją gra, z `Objectives`, `PlayerScores`, `DisplaySlots` i `Teams`, z których każde jest pomijane, dopóki jest puste.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Tablica wyników.

## scoreboard_change

Po zakończeniu wywołania zmienia tablicę wyników świata w podanej kolejności, tak jak `/scoreboard` i `/team`, ale nikogo o tym nie informując. Zmiana, której nie da się wykonać, np. wynik nieistniejącego celu, zostaje pominięta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `changes` | `bytes` | Lista NBT złożonych tagów, każdy z `op`, w postaciach podanych w przewodniku po graczach. |

W razie powodzenia zwraca 0.

## access_read

Jedna z list określających, kto może dołączyć do gry i co wolno graczom, bez zmian zażądanych w tym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Lista. |

Wynik: `bytes`. Lista NBT złożonych tagów. Operator ma `uuid`, `name`, `level` i `bypass`, gracz na białej liście `uuid` i `name`, a ban `uuid` i `name` albo `ip`, a do tego `created` i `source` oraz `expires` i `reason`, jeśli je ma. Czas jest podany w milisekundach od 1970 roku.

## access_change

Zmienia jedną z tych list po zakończeniu wywołania i zapisuje ją. Nikt nie otrzymuje powiadomienia i nikt obecny na serwerze nie zostaje rozłączony. Do tego służy `player_kick`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | Lista. |
| `entry` | `bytes` | Złożony tag NBT w postaci zwracanej przez `access_read`. `uuid` lub `ip` określa, kogo dotyczy wpis, a resztę można pominąć. |
| `add` | `bool` | Czy dodać wpis, zastępując istniejący, czy go usunąć. |

W razie powodzenia zwraca 0.

## server_settings

Ustawienia, z którymi serwer teraz działa, według nazw w `server.properties`. Polecenie lub API zarządzania mogło zmienić któreś od uruchomienia serwera. Zawiera wszystkie ustawienia znane podstawowej wersji gry oprócz haseł, kluczy i podobnych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony tag NBT: bajt dla każdego ustawienia włączonego lub wyłączonego, int dla liczby i ciąg znaków dla pozostałych. `server-port` ma wartość 0, dopóki serwer nie zacznie przyjmować połączeń.

## server_set_setting

Po zakończeniu wywołania zmienia ustawienie wraz z jego działaniem i zapisuje je w `server.properties`, tak jak API zarządzania. Zwraca `not_found` dla ustawienia, którego nie można zmienić podczas działania serwera, oraz `bad_argument` dla niedozwolonej wartości.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Jego nazwa w `server.properties`, np. `max-players` lub `white-list`. |
| `value` | `bytes` | Wartość w postaci zwracanej przez `server_settings`. |

W razie powodzenia zwraca 0.

## server_data_version

Numer, jaki gra nadaje formatowi zapisywanych danych. Rośnie z każdą wersją: 5141 dla 26.4.1.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Wynik: `i32`. Liczba.

## server_data_packs

Paczki danych znalezione przez serwer wraz z informacją, które są włączone, tak jak w `/datapack list`. Złożony tag NBT z dwiema listami. `packs` zawiera złożony tag dla każdej paczki, w kolejności ID: `id`, `title` i `description` jako komponenty tekstowe, `shown`, czyli tekst pokazywany przez to polecenie, `source` (`built_in`, `feature`, `world` lub `plugin`), `compatibility` (`compatible`, `too_old`, `too_new` lub `unknown`) i `features`, czyli wymagane flagi funkcji. `enabled` zawiera ID włączonych w kolejności wczytywania. Aby włączyć lub wyłączyć paczkę, wykonaj `datapack` za pomocą `command_run_console`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `refresh` | `bool` | Czy najpierw ponownie wyszukać paczki, tak jak `/datapack list`. Jest to możliwe tylko w zakresie serwera, a gdzie indziej zwraca `wrong_scope`. Paczka, której już nie ma, jest potem wyłączona, a nic innego nie zmienia się do następnego przeładowania. |

Wynik: `bytes`. Paczki, złożony tag NBT.

## server_time_zone

Nazwa strefy czasowej komputera, na którym działa serwer, według bazy tz, np. `Europe/Oslo`. Służy wtyczkom, które pokazują godzinę lub na nią czekają. Różnica między strefą a UTC zmienia się w ciągu roku, więc sprawdzaj ją dla chwili, o którą chodzi. Nazwa to `UTC`, jeśli komputer jej nie podaje. Jest odczytywana podczas uruchamiania serwera i zapisywana w dzienniku danych wejściowych, więc `--replay` zwraca tę samą.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Nazwa, np. `Europe/Oslo`.
