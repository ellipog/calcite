---
title: Folder danych
description: W jednym z podfolderów plugins/ możesz wyświetlać listę plików, odczytywać je, zapisywać, zmieniać ich nazwy i usuwać je.
---

# Folder danych

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Synchroniczny odczyt i zapis w jednym folderze w `plugins/`. Ścieżki są względne wobec tego folderu, a nazwy rozdziela znak `/`. Jeśli wywołanie się nie powiedzie, funkcja zwraca `not_found`, gdy brakuje pliku lub któregoś folderu na ścieżce, `denied`, gdy ścieżka prowadzi poza folder lub system odmawia dostępu, `budget_exceeded` po przekroczeniu limitu wywołań lub bajtów oraz `io_error` w pozostałych przypadkach. Funkcja `last_error` podaje wtedy opis przyczyny. Czas spędzony w tych wywołaniach nie wlicza się do limitów wtyczki.

## data_folder_read

Odczytuje cały plik. Jeśli plik ma więcej niż 16 MiB, zwraca `io_error`.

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
