---
title: Bazy danych w folderze danych
description: Otwieranie baz danych SQLite w folderze danych oraz odczytywanie i zmienianie ich zawartości.
---

# Bazy danych w folderze danych

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Bazy danych SQLite w folderze danych wtyczki, obsługiwane wywołanie po wywołaniu, tak jak przez własny interfejs SQLite. Służą kodowi, który ma własny sterownik bazy danych, np. wtyczce przekonwertowanej z Javy. `async_sql` jest prostsze i nie wstrzymuje ticka. SQL nie sięga do żadnego pliku poza folderem: `ATTACH` przekazane do `database_run` jako jedyne przyjmuje ścieżkę w folderze, a każde inne, podobnie jak `VACUUM INTO`, tylko bazę danych w pamięci. Każde wywołanie zwraca odpowiedź zaczynającą się od 33 bajtów w formacie little-endian: kod wyniku SQLite (`i32`), flagi (`u8`: 1 dla otwartej transakcji, 2, jeśli wywołanie się nie powiodło, bo SQLite musiałby czekać na blokadę, którą może mieć inne połączenie wtyczki, 4 dla wywołania, które trwa dalej poza tickiem), `changes()`, `total_changes()` i ID ostatnio wstawionego wiersza (po `i64`) oraz długość opisu błędu SQLite (`u32`), który znajduje się na końcu odpowiedzi. Błąd SQLite także jest taką odpowiedzią. Nieudane wywołanie zwraca `bad_handle` dla nieistniejącej bazy danych lub instrukcji, `denied` dla ścieżki poza folderem i `budget_exceeded` po przekroczeniu limitów folderu danych. Czas spędzony w tych wywołaniach nie wlicza się do limitów wtyczki.

## database_open

Otwiera bazę danych lub ją tworzy. Jej katalog musi już istnieć. Wtyczka może mieć otwarte 64 bazy, które zamykają się razem z nią.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik lub pusta wartość dla bazy danych w pamięci. |
| `flags` | `u32` | Flagi SQLite: 1 tylko do odczytu, 2 do odczytu i zapisu, a 4 razem z 2 tworzy brakujący plik. 0 oznacza to samo co 6. |

Wynik: `bytes`. Odpowiedź z numerem bazy danych (`u32`) dla pozostałych wywołań.

## database_close

Zamyka bazę danych i usuwa jej instrukcje. Otwarta transakcja zostaje wycofana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `database` | `u32` | Baza danych. |

Wynik: `bytes`. Odpowiedź.

## database_run

Wykonuje wszystkie instrukcje z tekstu bez zwracania ich wierszy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `database` | `u32` | Baza danych. |
| `sql` | `bytes` | Instrukcje w UTF-8. |
| `later` | `bool` | Czy może trwać dalej poza tickiem, jeśli zajmuje dużo czasu, np. przy zatwierdzaniu czekającym na dysk. Odpowiedź ma wtedy flagę 4 i numer (`u32`) dla `database_result`, a inne wywołania tej bazy danych czekają. Nigdy nie dotyczy to wywołań wtyczki natywnej. |

Wynik: `bytes`. Odpowiedź z liczbą przetworzonych bajtów tekstu (`u32`), ewentualnie do instrukcji, która się nie powiodła.

## database_prepare

Kompiluje pierwszą instrukcję w tekście.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `database` | `u32` | Baza danych. |
| `sql` | `bytes` | Instrukcja w UTF-8. |

Wynik: `bytes`. Odpowiedź z numerem instrukcji (`u32`), równym 0, jeśli tekst żadnej nie zawiera, a następnie liczbą parametrów (`u32`), informacją, czy tylko odczytuje (`u8`), liczbą kolumn w wierszach (`u32`) i nazwą każdej z nich poprzedzoną długością (`u32`).

## database_step

Wykonuje instrukcję, dopóki się nie skończy lub nie zwróci wystarczającej liczby wierszy. Kod odpowiedzi to 100 z SQLite, gdy może być ich więcej, a na końcu 101.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `statement` | `u32` | Instrukcja. |
| `start` | `bool` | Czy zacząć od nowa, z wartościami z `values`. W przeciwnym razie instrukcja jest kontynuowana od miejsca zatrzymania. |
| `values` | `bytes` | Wartość dla każdego parametru: bajt określający jej rodzaj, a potem sama wartość. 0 to null, 1 liczba całkowita (`i64`), 2 liczba zmiennoprzecinkowa (`f64`), 3 tekst, a 4 blob, oba poprzedzone długością (`u32`). |
| `most` | `u32` | Zatrzymuje się po wierszu, który przekracza tę liczbę bajtów, więc 0 oznacza jeden wiersz. |
| `later` | `bool` | Czy może trwać dalej poza tickiem, jeśli zajmuje dużo czasu, np. przy zatwierdzaniu czekającym na dysk. Odpowiedź ma wtedy flagę 4 i numer (`u32`) dla `database_result`, a inne wywołania tej bazy danych czekają. Nigdy nie dotyczy to wywołań wtyczki natywnej. |

Wynik: `bytes`. Odpowiedź z liczbą kolumn i liczbą wierszy (po `u32`), a następnie wartościami każdego wiersza, tak jak w `values`. Po liczbie zmiennoprzecinkowej następuje jej zapis tekstowy z SQLite, poprzedzony długością (`u32`).

## database_reset

Cofa instrukcję na początek i zwalnia jej blokady albo ją usuwa. Kod odpowiedzi to błąd jej ostatniego kroku lub 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `statement` | `u32` | Instrukcja. |
| `drop` | `bool` | Czy ją usunąć. |

Wynik: `bytes`. Odpowiedź.

## database_set

Zmienia ustawienie połączenia z bazą danych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `database` | `u32` | Baza danych. |
| `setting` | `u32` | 0 dla liczby milisekund oczekiwania na blokadę innego programu, 1, aby zatrzymać trwające instrukcje, a od 16 limity SQLite, według ich numerów w SQLite powiększonych o 16. |
| `value` | `i64` | Nowa wartość. Ujemna niczego nie zmienia. |

Wynik: `bytes`. Odpowiedź z poprzednią wartością (`i64`).

## database_columns

Podaje, skąd pochodzą kolumny wierszy instrukcji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `statement` | `u32` | Instrukcja. |

Wynik: `bytes`. Odpowiedź z liczbą kolumn (`u32`), a dla każdej jej flagi (`u8`: 1, gdy nie może być null, 2 dla klucza głównego, 4, gdy numeruje się sama), typ, z którym ją utworzono, i tabela, oba poprzedzone długością (`u32`). Są puste dla kolumny, która nie pochodzi wprost z tabeli.

## database_copy

Kopiuje bazę danych do pliku w katalogu danych lub taki plik na bazę danych, tak jak kopia zapasowa SQLite.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `database` | `u32` | Baza danych. |
| `name` | `str` | Która baza danych połączenia, np. `main`. |
| `path` | `str` | Plik. |
| `restore` | `bool` | Czy kopiować z pliku do bazy danych. |

Wynik: `bytes`. Odpowiedź z liczbą skopiowanych stron (`u32`).

## database_result

Podaje jeden raz odpowiedź wywołania, które trwało dalej poza tickiem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `call` | `u32` | Numer wywołania. |
| `wait` | `bool` | Czy na nią czekać, co wstrzymuje tick. |

Wynik: `bytes`. Odpowiedź wywołania, a dopóki ono trwa, ponownie odpowiedź z flagą 4.
