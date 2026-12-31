---
title: Paczki zasobów
description: Publikuj paczki zasobów z poziomu wtyczki i sprawdzaj adresy, z których gracze je pobierają.
---

# Paczki zasobów

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Paczki publikowane przez wtyczkę podczas pracy serwera i adresy, z których gracze pobierają poszczególne paczki.

## resource_pack_publish

Poza cyklem ticków publikuje paczkę zasobów do pobrania przez graczy. Calcite odczytuje paczkę lub kompresuje ją do formatu ZIP, sprawdza, czy jest to archiwum ZIP z plikiem `pack.mcmeta` w katalogu głównym, oblicza jej skrót i zachowuje własną kopię. Późniejsze zmiany plików wtyczki nie wpływają więc na udostępnianą zawartość. W chwili uruchomienia funkcji zwrotnej paczka jest już dostępna i pozostaje dostępna do wycofania, zastąpienia lub wyładowania wtyczki. Przeładowanie w trakcie pracy i restart na gorąco zachowują paczkę. Po zwykłym uruchomieniu serwera opublikuj ją ponownie. Przy ponownej publikacji pod tą samą nazwą nowa paczka zastępuje starą dopiero wtedy, gdy jest gotowa. W razie niepowodzenia stara pozostaje dostępna. Gracze nie otrzymują automatycznie propozycji pobrania paczki. Przekaż im adres z `resource_pack_url`. Paczka może mieć do 250 MiB, czyli tyle, ile maksymalnie pobiera klient. Wtyczka może mieć do 128 paczek o łącznym rozmiarze do 1 GiB. Funkcja zwraca `denied`, gdy ścieżka prowadzi poza folder lub gdy w toku jest już 256 operacji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | brak | `resource_packs` | odporne na zmiany wersji |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa paczki nadana przez wtyczkę. Musi zawierać od 1 do 64 znaków spośród liter od `a` do `z`, cyfr od `0` do `9` oraz znaków `_`, `-` i `.`. W przeciwnym razie funkcja zwraca `bad_argument`. |
| `source` | [`enum:PackSource`](types.md#packsource) | Źródło, z którego ma powstać paczka. |
| `data` | `bytes` | Dla `file` i `folder` podaj ścieżkę w kodowaniu UTF-8 względem `plugins/<id>/files/`, a dla `bundle` względem `assets/`. Dla `zip` podaj archiwum ZIP, a dla `entries` tag złożony. |
| `file_name` | `str` | Nazwa, pod którą przeglądarka zapisuje paczkę, lub pusty ciąg, aby użyć `<name>.zip`. Znaki inne niż litery ASCII, cyfry, spacje i `._-()+` są zastępowane przez `_`. |
| `callback` | `u32` | Numer funkcji zwrotnej, który `on_call` wtyczki otrzyma po zakończeniu operacji. Funkcja `async_result` zwraca wtedy bezimienny tag złożony NBT zawierający `ok` i `name`, a następnie `sha1` (String, zapis szesnastkowy małymi literami), `size` (Long) i `path` (String, `/<sha1>.zip`) lub `error`. |

Wynik: [`handle:async_op`](README.md#handles). Operacja. Można ją zatrzymać przed zakończeniem za pomocą `async_cancel`.

## resource_pack_withdraw

Wycofuje jedną lub wszystkie paczki opublikowane przez tę wtyczkę. Przy wywołaniu w zakresie regionu zmiana wchodzi w życie pod koniec ticka. Rozpoczęte pobieranie dobiegnie końca, a nowe żądanie otrzyma odpowiedź 404. Gracze, którzy już wczytali paczkę, zachowują ją. Podanie nazwy nieistniejącej paczki nie jest błędem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | brak | `resource_packs` | odporne na zmiany wersji |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa paczki lub pusty ciąg dla wszystkich paczek tej wtyczki. |

W razie powodzenia zwraca 0.

## resource_pack_list

Wyświetla listę opublikowanych paczek tej wtyczki według nazw.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | brak | `resource_packs` | odporne na zmiany wersji |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Bezimienna lista NBT złożona z tagów zawierających pola tekstowe `name`, `sha1` (zapis szesnastkowy małymi literami) i `file_name` oraz pole `size` (Long).

## resource_pack_url

Adres, z którego gracz pobiera jedną z paczek tej wtyczki. Jeśli operator ustawił `plugin-resource-pack-url`, adres tworzy się przez dopisanie `<sha1>.zip` do tej wartości. W przeciwnym razie ma on postać `http://<host>:<port>/<sha1>.zip` z hostem i portem, z którymi połączył się klient gracza. Żądanie obsługuje port gry. Jeśli nie ma paczki o podanej nazwie, funkcja zwraca `not_found`. Gdy operator nie skonfigurował adresu i nie można go ustalić, funkcja zwraca `denied`. Dzieje się tak przy przekazywaniu połączeń przez Velocity lub gdy klient podał host inny niż zwykła nazwa lub adres IP.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | brak | `resource_packs` | odporne na zmiany wersji |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie gracza lub uchwyt bieżącego połączenia. |
| `name` | `str` | Nazwa paczki. |

Wynik: `str`. Adres.
