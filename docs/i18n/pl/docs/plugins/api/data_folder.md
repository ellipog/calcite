---
title: Folder danych
description: W jednym z podfolderów plugins/ możesz wyświetlać listę plików, odczytywać je, zapisywać, zmieniać ich nazwy i usuwać je.
---

# Folder danych

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Synchroniczny odczyt i zapis w jednym folderze w `plugins/`. Ścieżki są względne wobec tego folderu, a nazwy rozdziela znak `/`. Jeśli `data_folder` w `plugin.toml` jest listą, ścieżka zaczyna się od nazwy swojego folderu. Jeśli wywołanie się nie powiedzie, funkcja zwraca `not_found`, gdy brakuje pliku lub któregoś folderu na ścieżce, `denied`, gdy ścieżka prowadzi poza folder lub system odmawia dostępu, `budget_exceeded` po przekroczeniu limitu wywołań lub bajtów oraz `io_error` w pozostałych przypadkach. Funkcja `last_error` podaje wtedy opis przyczyny. Czas spędzony w tych wywołaniach nie wlicza się do limitów wtyczki.

## data_folder_read

Odczytuje cały plik. Jeśli plik ma więcej niż 16 MiB, zwraca `io_error`: taki plik odczytuje w częściach `data_folder_read_part`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik. |

Wynik: `bytes`. Zawartość pliku.

## data_folder_write

Zastępuje cały plik lub tworzy go, jeśli nie istnieje. Nową zawartość zapisuje w osobnym pliku w tym samym katalogu, a następnie zmienia jego nazwę na docelową, zastępując poprzedni plik. Dzięki temu w razie awarii pozostaje stary albo nowy plik. Katalog nadrzędny musi istnieć.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik. |
| `data` | `bytes` | Zawartość pliku, maksymalnie 16 MiB. |

W razie powodzenia zwraca 0.

## data_folder_append

Dopisuje dane na końcu pliku lub tworzy plik, jeśli go nie ma. Katalog nadrzędny musi istnieć.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik. |
| `data` | `bytes` | Dane do dopisania, maksymalnie 16 MiB. |

W razie powodzenia zwraca 0.

## data_folder_stat

Określa, czy ścieżka wskazuje na plik, czy na katalog, oraz podaje rozmiar i czas ostatniej modyfikacji. Jeśli pod tą ścieżką niczego nie ma, zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Ścieżka lub pusta wartość oznaczająca sam katalog danych. |

Wynik: [`layout:DataFolderStat`](types.md#datafolderstat). Informacje o pliku lub katalogu.

## data_folder_list

Zwraca nazwy wpisów w katalogu, posortowane według wartości bajtów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Katalog lub pusta wartość oznaczająca sam katalog danych. |

Wynik: `str`. Nazwy oddzielone bajtem zerowym. Dla pustego katalogu wynik jest pusty.

## data_folder_make

Tworzy katalog i wszystkie brakujące katalogi nadrzędne. Zwraca 1, jeśli katalog został utworzony, lub 0, jeśli już istniał. Jeśli któryś element ścieżki jest plikiem, zwraca `io_error`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Katalog lub pusta wartość oznaczająca sam katalog danych. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## data_folder_remove

Usuwa plik lub pusty katalog. Dla niepustego katalogu zwraca `io_error`, a dla samego katalogu danych `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik lub katalog. |

W razie powodzenia zwraca 0.

## data_folder_rename

Przenosi plik lub katalog w obrębie katalogu danych. Plik zastępuje istniejący plik pod ścieżką docelową. Katalog można przenieść tylko pod wolną ścieżkę. W przeciwnym razie funkcja zwraca `io_error`. Nadrzędny katalog docelowy musi istnieć.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `str` | Plik lub katalog do przeniesienia. |
| `to` | `str` | Nowa ścieżka. |

W razie powodzenia zwraca 0.

## data_folder_space

Podaje rozmiar dysku, na którym znajduje się plik lub katalog, i ilość wolnego miejsca. Dla samego katalogu danych odpowiedź jest dostępna, zanim powstanie, a każda inna ścieżka zwraca `not_found`, gdy niczego tam nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Ścieżka lub pusta wartość oznaczająca sam katalog danych. |

Wynik: [`layout:DataFolderSpace`](types.md#datafolderspace). Miejsce na dysku.

## data_folder_set_modified

Ustawia czas ostatniej zmiany pliku lub katalogu bez zmiany zawartości. Przyjmuje te same ścieżki co `data_folder_write`. Zwraca `not_found`, gdy niczego tam nie ma, oraz `denied` dla pliku tylko do odczytu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik lub katalog. |
| `modified` | `i64` | Czas w milisekundach od 1970 roku. |

W razie powodzenia zwraca 0.

## world_file_open

Otwiera do odczytu plik w folderze świata serwera i podaje jego numer, większy od 0. Odczytywana jest kopia pliku w obecnym stanie, ze wszystkim, co serwer przekazał do zapisania w nim, więc plik regionu jest kompletny niezależnie od tego, ile czasu zajmie to wtyczce i co serwer w tym czasie zapisze. O spójność kilku plików dba wtyczka: `save-off`, `save-all flush`, pliki, a potem `save-on`. Kopia powstaje poza tickiem, więc wywołanie nigdy nie czeka. Najwyżej 16 plików naraz, a po przekroczeniu limitów kopii i wolnego miejsca na dysku zwraca `budget_exceeded`. Zwraca `not_found`, jeśli nie ma takiego pliku, oraz `denied` dla sekretu świata, `worldgen_secret.dat`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik w postaci podawanej przez `world_folder_list`. |

Wynik: `u32`. Numer pliku.

## world_file_read

Odczytuje z otwartego pliku. Zwraca mniej bajtów, niż żądano, tylko na końcu pliku, a za nim żadnych. Dopóki kopii jeszcze nie ma, zwraca `pending`, a jeśli nie można jej utworzyć, `io_error`. Nagranie zachowuje liczbę odczytanych bajtów i ich sumę kontrolną, a nie same bajty, więc odtwarzanie, które dojdzie do odczytu, przestaje być od tego miejsca zgodne.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `file` | `u32` | Numer zwrócony przez `world_file_open`. |
| `from` | `u64` | Miejsce pierwszego bajtu w pliku. |
| `length` | `u32` | Liczba bajtów, najwyżej 16 MiB. |
| `wait` | `bool` | Czy czekać na kopię, tak długo, jak tick może jeszcze czekać. Serwer w tym czasie stoi, więc własny wątek wtyczki powinien raczej zapytać ponownie. |

Wynik: `bytes`. Informacje o pliku lub katalogu.

## world_file_close

Zwalnia otwarty plik. Wszystkie pliki wtyczki zostają zwolnione, gdy kończy ona działanie lub przejmuje je nowa wersja.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `file` | `u32` | Numer zwrócony przez `world_file_open`. |

W razie powodzenia zwraca 0.

## world_folder_stat

Informuje, czy ścieżka w folderze świata serwera to plik, czy folder, jaki ma rozmiar i kiedy ostatnio ją zmieniono. Służy wtyczkom szukającym światów, tak jak te dla Bukkit: `dimensions/minecraft/the_nether` to folder Netheru. Otwarty świat ma foldery `region`, `entities`, `poi` i `data`, nawet zanim coś w nich zapisano, podobnie jak zamknięty świat utworzony przez wtyczkę. Poza `dimensions` informuje tylko o tym, co leży bezpośrednio w folderze. Nie podaje zawartości plików. Zwraca `not_found`, jeśli nic tam nie ma. Wtyczka z `world_files` dowiaduje się o wszystkim, co jest w folderze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Ścieżka lub pusta wartość dla samego folderu świata. |

Wynik: [`layout:DataFolderStat`](types.md#datafolderstat). Informacje o pliku lub katalogu.

## world_folder_list

Wymienia nazwy w folderze wewnątrz folderu świata serwera, posortowane według bajtów, zgodnie z zasadami `world_folder_stat`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Folder lub pusta wartość dla samego folderu świata. |

Wynik: `str`. Nazwy oddzielone bajtem zerowym. Dla pustego katalogu wynik jest pusty.

## data_folder_read_part

Odczytuje część pliku, np. takiego, który jest za duży dla `data_folder_read`. Mniej bajtów, niż zażądano, zwraca tylko na końcu pliku, a za nim żadnych. Każde wywołanie otwiera plik na nowo, więc jeśli zmieni się on między dwoma wywołaniami, części mogą pochodzić z obu wersji. `bad_argument` przy ponad 16 MiB naraz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Plik. |
| `from` | `u64` | Pozycja pierwszego bajtu w pliku. |
| `length` | `u64` | Liczba bajtów, maksymalnie 16 MiB. |

Wynik: `bytes`. Odczytane bajty.
