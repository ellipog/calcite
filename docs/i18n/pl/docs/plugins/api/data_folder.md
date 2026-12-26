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

## data_folder_space

Sier hvor stor disken en fil eller mappe ligger på, er, og hvor mye av den som er ledig. Selve datamappen har et svar før den finnes, og enhver annen sti gir `not_found` når det ikke er noe der.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Stien, eller tom for selve datamappen. |

Wynik: [`layout:DataFolderSpace`](types.md#datafolderspace). Plassen på disken.

## data_folder_set_modified

Setter når en fil eller mappe sist ble endret, uten å endre innholdet. Stiene er de samme som `data_folder_write` tar. Gir `not_found` når det ikke er noe der, og `denied` for en skrivebeskyttet fil.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |
| `modified` | `i64` | Tidspunktet, i millisekunder siden 1970. |

W razie powodzenia zwraca 0.

## world_file_open

Åpner en fil i serverens verdensmappe for lesing og gir nummeret dens, større enn 0. Det som leses, er en kopi av filen slik den er nå, med alt serveren har gitt fra seg for å skrives til den. En regionfil er derfor hel, uansett hvor lang tid pluginen bruker og hva serveren lagrer imens. Om flere filer passer sammen, er opp til pluginen: `save-off`, `save-all flush`, filene og så `save-on`. Kopien lages utenfor ticken, så dette kallet venter aldri. Høyst 16 filer om gangen, og over grensene for kopier og ledig plass på disken gir det `budget_exceeded`. `not_found` når det ikke finnes noen slik fil, og `denied` for verdenens egen hemmelighet, `worldgen_secret.dat`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 658 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Filen, slik `world_folder_list` har den. |

Wynik: `u32`. Filens nummer.

## world_file_read

Leser fra en åpen fil. Gir færre byte enn det ble bedt om bare ved slutten av filen, og ingen etter den. Så lenge kopien ikke er klar, gir det `pending`, og `io_error` hvis den ikke kan lages. Et opptak tar vare på hvor mange byte som ble lest og kontrollsummen deres, ikke selve bytene, så en avspilling som kommer til en lesing, er ikke lenger den samme derfra.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 659 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |
| `from` | `u64` | Plassen til den første byten i filen. |
| `length` | `u32` | Hvor mange byte, høyst 16 MiB. |
| `wait` | `bool` | Om kallet skal vente på kopien, så lenge en tick fortsatt kan vente. Serveren står stille imens, så en plugins egen tråd bør heller spørre igjen. |

Wynik: `bytes`. Det som er der.

## world_file_close

Gir slipp på en åpen fil. Alle filene til en plugin slippes når den avsluttes eller en ny versjon av den tar over.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 662 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |

W razie powodzenia zwraca 0.

## world_folder_stat

Sier om en sti i serverens verdensmappe er en fil eller en mappe, hvor stor den er, og når den sist ble endret. Det er for en plugin som leter etter verdener, slik Bukkits gjør: `dimensions/minecraft/the_nether` er mappen til Nether. En åpen verden har mappene `region`, `entities`, `poi` og `data` også før noe er lagret i dem, og det har også en lukket verden som en plugin laget. Utenfor `dimensions` forteller den bare om det som ligger rett i mappen. Innholdet i filer gis ikke. Gir `not_found` når ingenting er der. En plugin med `world_files` får vite om alt som er i den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 680 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Stien, eller tomt for selve verdensmappen. |

Wynik: [`layout:DataFolderStat`](types.md#datafolderstat). Det som er der.

## world_folder_list

Lister navnene i en mappe i serverens verdensmappe, sortert etter bytene, etter reglene for `world_folder_stat`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 681 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt for selve verdensmappen. |

Wynik: `str`. Navnene med en nullbyte mellom seg, tomt for en tom mappe.
