---
title: Ekwipunki i przedmioty
description: Odczytuj i zmieniaj zawartość ekwipunków, twórz przedmioty i otwieraj menu niepowiązane z żadnym blokiem.
---

# Ekwipunki i przedmioty

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Dostęp do ekwipunków przez uchwyty, wirtualne pojemniki i stosy przedmiotów w formacie NBT.

## inventory_size

Zwraca liczbę slotów w ekwipunku. Zwraca `conflict` dla edycji śledzonego menu, w której nie powiódł się zapis, jeśli wtyczka deklaruje API 1.174 lub nowsze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek. |

Zwraca liczbę elementów. Liczba slotów.

## inventory_get

Stos przedmiotów w slocie. Zwraca `conflict` dla edycji śledzonego menu, w której nie powiódł się zapis, jeśli wtyczka deklaruje API 1.174 lub nowsze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek. |
| `slot` | `u32` | Slot. |

Wynik: `bytes`. Stos przedmiotów w formacie NBT. Dla pustego slotu wynik jest pusty.

## inventory_set

Umieszcza stos przedmiotów w slocie. Zwraca `denied` dla migawki tylko do odczytu, np. ze zdarzenia `inventory_click`, oraz `conflict` dla ekwipunku gracza po użyciu `player_drop_slot`, `player_drop_stack`, `player_grant_items` lub `player_item_transaction` w tym samym wywołaniu. Zwraca też `conflict` dla ekwipunku gracza w `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` i `player_advancement_awarded`, również w wywoływanych przez nie usługach i własnych zdarzeniach. Gdy uruchomiona jest wtyczka z `follows = "paper"`, `item_damage` i `item_mend` dopuszczają to wywołanie, chyba że gracz kończy jeść lub pić. Stos trafia wtedy do slotu, zanim przedmiot się zużyje lub zostanie naprawiony, a stos umieszczony w slocie tego przedmiotu pozostaje bez zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek. |
| `slot` | `u32` | Slot. |
| `item` | `bytes` | Stos przedmiotów w formacie NBT lub pusta wartość, aby wyczyścić slot. |

W razie powodzenia zwraca 0.

## inventory_open_virtual

Dodaje do kolejki żądanie otwarcia ekranu skrzyni, kowadła lub leja bez odpowiadającego mu bloku w świecie. Kliknięcia wywołują zdarzenie `inventory_click` bez przenoszenia przedmiotów. Funkcja zwraca `unsupported` dla innego typu menu oraz `denied` podczas obsługi `container_open` lub `container_close`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Typ menu. |
| `title` | `bytes` | Tytuł w postaci komponentu tekstowego NBT. |

Wynik: [`handle:inventory`](README.md#handles). Ekwipunek pojemnika z możliwością zapisu podczas bieżącego wywołania.

## item_make

Tworzy stos przedmiotów i sprawdza zgodność jego komponentów danych z ich kodekami.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Przedmiot. |
| `count` | `i32` | Liczba przedmiotów w stosie. |
| `components` | `bytes` | Złożony znacznik NBT ze zmianami komponentów danych lub pusta wartość. |

Wynik: `bytes`. Stos przedmiotów w formacie NBT.

## item_component

Zwraca jeden komponent danych stosu przedmiotów. Jeśli stos go nie modyfikuje, zwraca domyślną wartość dla danego przedmiotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos przedmiotów w formacie NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | Typ komponentu danych. |

Wynik: `bytes`. Wartość komponentu w formacie NBT. Jeśli stos nie ma tego komponentu, wynik jest pusty.

## inventory_track_virtual

Rozpoczyna śledzenie wirtualnego menu, które czeka na otwarcie. Użyj tej funkcji tylko raz w trakcie wywołania otwierającego menu. Tylko właściciel otrzymuje powiadomienia `virtual_menu`. Przed edycją lub zamknięciem widoku poczekaj na `opened`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek zwrócony przez `inventory_open_virtual`. |
| `key` | `i64` | Nieujemna liczba wybrana przez wtyczkę. Może być zerem. |

Wynik: `i64`. Dodatni numer widoku dla tego gracza, ważny tylko do zakończenia bieżącej sesji serwera.

## inventory_edit_virtual

Umożliwia edycję kopii slotów wyświetlanych w otwartym menu wtyczki. Wszystkie zmiany są stosowane jednocześnie, jeśli wywołanie zakończy się powodzeniem i nadal otwarty jest ten sam widok.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie, który ma otwarte menu. |
| `view` | `i64` | Numer widoku zwrócony przez `inventory_track_virtual`. |

Wynik: [`handle:inventory`](README.md#handles). Kopia z możliwością zapisu, ważna tylko podczas tego wywołania. Zapis za pomocą `inventory_set` wymaga uprawnienia `world_write`.

## inventory_close_virtual

Dodaje do kolejki żądanie zamknięcia otwartego menu wtyczki. Menu zamknie się po udanym wywołaniu tylko wtedy, gdy nadal otwarty jest ten sam widok.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie, który ma otwarte menu. |
| `view` | `i64` | Numer widoku zwrócony przez `inventory_track_virtual`. |

W razie powodzenia zwraca 0.

## inventory_set_virtual_title

Ustawia nowy tytuł w ramach edycji śledzonej wirtualnej skrzyni. Zmiany tytułu i zawartości slotów są stosowane razem, bez zamykania widoku. Jeśli zapis się nie powiedzie, wszystkie zmiany z tej edycji zostaną odrzucone.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Edycja zwrócona przez `inventory_edit_virtual` w bieżącym wywołaniu. |
| `title` | `bytes` | Tytuł w postaci komponentu tekstowego NBT. |

W razie powodzenia zwraca 0.

## player_grant_sequence

Odczytuje numer ostatniego zatwierdzonego przyznania przedmiotów przez tę wtyczkę nadawcy polecenia regionalnego. Potwierdź przyznanie w późniejszym poleceniu. Samo przygotowanie operacji nie gwarantuje powodzenia. Numery obowiązują wyłącznie w bieżącej sesji i procesie serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, który wydał to polecenie. |

Wynik: `i64`. Zero przed pierwszym przyznaniem przedmiotów, potem numer ostatniego zatwierdzonego przyznania.

## player_grant_items

Przygotowuje jednorazowe dodanie przedmiotów do 36 slotów paska szybkiego dostępu i ekwipunku nadawcy polecenia. Gracz otrzyma wszystkie przedmioty albo żadnego. Pełny ekwipunek powoduje zwrócenie denied, także w trybie kreatywnym. Powtórzenie lub pominięcie numeru albo kolidująca zmiana slotu powoduje zwrócenie conflict. Przedmioty nie wypadają na ziemię, a wyposażenie się nie zmienia. Przyznanie przedmiotów zostaje zatwierdzone po pomyślnym wykonaniu polecenia i zastosowaniu pozostałych zmian z kolejki, o ile sesja, pozycja, wybrany slot i zawartość ekwipunku nadal się zgadzają. Odpowiedź sygnalizująca błąd anuluje przyznanie. Sprawdź później player_grant_sequence.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, który wydał to polecenie. |
| `sequence` | `i64` | Kolejny numer, począwszy od jedynki. Przy ponowieniu próby w tej samej sesji użyj tego samego numeru. |
| `items` | `bytes` | Jedna bezimienna lista NBT zawierająca od 1 do 36 prawidłowych stosów przedmiotów, maksymalnie 262144 bajty. Każdy stos musi mieścić się we własnym limicie. |

W razie powodzenia zwraca 0.

## player_item_lore

Zastępuje opisy przedmiotów wyświetlane przez tę wtyczkę jednemu graczowi w ekwipunku i otwartym pojemniku. Dopasowuje stos według klucza calcite:lore w custom_data, a w razie braku klucza według zarejestrowanego identyfikatora przedmiotu. Akceptuje tylko przestrzeń nazw wtyczki wywołującej funkcję. Zapisany stos pozostaje bez zmian. W trybie kreatywnym widać oryginalny opis. Zmiany obowiązują do ich zastąpienia, przeładowania wtyczki lub rozłączenia gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz w tym regionie, któremu wyświetlane są opisy. |
| `rows` | `bytes` | Tag złożony NBT przypisujący maksymalnie 32 identyfikatorom z przestrzenią nazw listy zawierające do 16 dosłownych ciągów znaków. Limit wynosi 256 bajtów w kodowaniu UTF-8 na wiersz i 8192 bajty łącznie. Pusta lista ukrywa opis. Pusty ciąg bajtów usuwa wszystkie zmiany opisów wprowadzone przez tę wtyczkę dla tego gracza. |

W razie powodzenia zwraca 0.

## inventory_set_virtual_interactive

Pozwala graczom przenosić przedmioty w śledzonym menu wirtualnym. Funkcję należy wywołać w trakcie otwierania menu. Maski `put` i `take` mają po jednym bicie na każdy slot. Najmniej znaczący bit odpowiada slotowi 0. Slot może pozwalać na wkładanie przedmiotów, ich wyjmowanie, obie te czynności lub pozostać zablokowany i działać jako przycisk. Dostępne są wszystkie rodzaje kliknięć obsługiwane przez skrzynię. Jeśli żaden bit nie jest ustawiony, menu składa się z samych przycisków, tak jak bez tego wywołania. Zdarzenie `inventory_click` nadal poprzedza obsługę kliknięcia i pozwala je anulować. Następnie `virtual_menu` wysyła `click` po przeniesieniu przedmiotów, także gdy kliknięcie niczego nie przeniosło, a przy zamknięciu wysyła `closed` wraz z zawartością slotów. Przedmioty te należą do wtyczki, więc musi ona zapisywać je po każdym kliknięciu. Zamknięcie menu zwraca tylko przedmioty trzymane na kursorze. Funkcja zwraca `conflict` dla menu, które nie jest śledzone, `unsupported` dla kowadła, `bad_argument` dla bitu poza ostatnim slotem oraz `denied` dla menu innej wtyczki lub menu, które jest już otwarte.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek zwrócony przez `inventory_open_virtual`. |
| `put` | `u64` | Sloty, do których gracze mogą wkładać przedmioty. |
| `take` | `u64` | Sloty, z których gracze mogą wyjmować przedmioty. |

W razie powodzenia zwraca 0.

## crafting_transfer

Dodaje do kolejki przeniesienie przedmiotów bieżącego klienta do jego otwartego stołu rzemieślniczego z vanilli, w całości albo wcale. Wywołuj w funkcji obsługi danych niestandardowych w fazie gry. Uczestniczy w tym tylko dziewięć slotów składników i 36 głównych slotów ekwipunku. Ekwipunek zmienia się tylko po pełnym przeniesieniu. Serwer ponownie oblicza wynik i wysyła zmiany w menu. Jeśli podasz kanał odpowiedzi, serwer dopisze do prefiksu odpowiedzi bajt 1 po wykonaniu lub 0 po odmowie. Pusty kanał oznacza brak odpowiedzi. Najpierw występuje `recipe_book_place`, a jego anulowanie oznacza odmowę przeniesienia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `moves` | `bytes` | Od 1 do 45 trójek bajtów bez znaku: slot źródłowy w menu (1 do 45), docelowy slot składnika (1 do 9) i dodatnia liczba na jeden zestaw. |
| `use_max` | `bool` | Umieszcza jak najwięcej pełnych zestawów. |
| `reply` | `str` | Opcjonalny kanał danych w fazie gry zarejestrowany przez tę wtyczkę. |
| `reply_prefix` | `bytes` | Do 128 bajtów przed bajtem wyniku. Pusty, gdy nie ma kanału odpowiedzi. |

W razie powodzenia zwraca 0.

## player_item_sequence

Odczytuje numer ostatniej zatwierdzonej transakcji przedmiotów tej wtyczki dla gracza. Sprawdź go w późniejszym wywołaniu. Numer zapisuje się razem z ekwipunkiem. Uszkodzony wpis zwraca bad_layout. Po zapisaniu 1024 identyfikatorów wtyczek nowy identyfikator otrzymuje budget_exceeded.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, do którego ekwipunku to wywołanie ma dostęp. |

Wynik: `i64`. Zero przed pierwszą transakcją, a potem numer ostatniej zatwierdzonej transakcji.

## player_item_transaction

Przygotowuje jednocześnie zamiany i nagrody w poleceniu regionalnym nadawcy lub w pierwszej funkcji obsługującej player_use_item, która ustawi handled na true. Inne wywołania zwracają wrong_phase. Brak użytego pola, pozostawienie go bez zmian lub nieprawidłowe żądanie skutkuje bad_argument. Tylko brak miejsca zwraca denied. Nieaktualny stos, błędny numer, powtórzone pole lub kolidujący zapis, na przykład after_use, daje conflict. Błędny NBT lub uszkodzony wpis daje bad_layout. Przekroczenie limitu wpisów lub efektów daje budget_exceeded. Niepowodzenie polecenia, anulowanie użycia lub inny zapis w ekwipunku może spowodować odrzucenie planu bez powiadomienia. Sprawdź później player_item_sequence.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Nadawca polecenia lub gracz używający przedmiotu. |
| `sequence` | `i64` | Kolejny numer, zaczynając od jednego. Przy ponowieniu użyj tego samego numeru. |
| `request` | `bytes` | Nienazwany złożony tag NBT o rozmiarze do 262144 bajtów, łącznie z before i after. Lista changes zawiera od 1 do 41 różnych pól. Każdy wpis zawiera liczbę Int o nazwie slot i opcjonalne stosy before i after. Brak stosu oznacza puste pole. Opcjonalna lista give dodaje od 1 do 36 stosów po zamianach. Polecenie może wysłać samo give. |

W razie powodzenia zwraca 0.

## item_crafting_remainder

Zwraca przedmiot, który zwykle pozostaje w siatce wytwarzania po zużyciu jednej sztuki składnika. Pozostaje jedna sztuka z domyślnymi komponentami. `not_found`, gdy nic nie pozostaje lub pozostały przedmiot jest niedostępny. `bad_handle`, gdy wpis jest nieprawidłowy, przedmiot został wycofany lub wpis pochodzi z innego rejestru. `wrong_phase` podczas ładowania lub zanim rejestry przedmiotów będą gotowe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Wpis składnika w rejestrze przedmiotów. |

Wynik: [`handle:registry_entry`](README.md#handles). Wpis pozostałego przedmiotu w rejestrze.

## item_potion

Odczytuje zawartość mikstury w stosie, efekty bazowe przed użyciem i wyświetlany kolor. Nie nakłada efektów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos w formacie NBT. |

Wynik: `bytes`. Złożony znacznik NBT z zapisaną wartością `contents`, listą `base_effects` i 32-bitową liczbą całkowitą `color`. Każdy efekt ma `id`. Brak `duration`, podanego w tickach, gdzie -1 oznacza brak końca, lub `amplifier` oznacza 0. Brak `ambient` oznacza false, brak `show_particles` true, a brak `show_icon` tę samą wartość co `show_particles`. `amplifier` to bajt odczytywany bez znaku, od 0 do 255. Brak bajtów, gdy brakuje komponentu lub stos jest pusty.

## trade_price

Oblicza pierwszy koszt według tych samych zasad co menu handlu. Nie zmienia oferty, zapasów ani gracza. Zwraca `wrong_phase` w czasie ładowania i zanim rejestry przedmiotów będą gotowe, a `bad_argument` dla nieprawidłowej oferty lub klienta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `offer` | `bytes` | Nienazwana lista NBT dostawcy wymian z dokładnie jedną ofertą, do 1 MiB. |
| `villager` | `bool` | Oblicza cenę specjalną dla klienta osadnika. Przy false używa zapisanej wartości. |
| `reputation` | `i32` | Reputacja u tego osadnika. Dla zapisanej ceny podaj 0. |
| `hero` | `i32` | Wzmacniacz efektu Bohater wioski od 0 do 255 albo -1 bez efektu. Dla zapisanej ceny podaj -1. |

Wynik: `i32`. Liczba przedmiotów pierwszego kosztu od 1 do limitu stosu.

## enchantment_conflicts

Sprawdza, czy zaklęcia są identyczne lub jedno wyklucza drugie. Podczas wczytywania zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | Pierwsze zaklęcie. |
| `second` | [`handle:registry_entry`](README.md#handles) | Drugie zaklęcie. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## enchantment_supports

Sprawdza, czy bieżące reguły pozwalają nałożyć zaklęcie na ten typ przedmiotu. Podczas wczytywania zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | Zaklęcie. |
| `item` | [`handle:registry_entry`](README.md#handles) | Typ przedmiotu. |
| `primary` | `bool` | Wymaga też, by przedmiot należał do podstawowych przy wyborze według poziomów. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## item_enchantment_preview

Losuje zaklęcia bez nakładania ich na przedmiot i bez użycia ziarna gracza. Pomija istniejące poziomy. Zwraca `wrong_phase` podczas wczytywania i `not_found`, jeśli brakuje tagu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Niepusty stos przedmiotów w formacie NBT z ewentualnymi zmianami `enchantable`. |
| `cost` | `i32` | Koszt w poziomach przed losową korektą, od 1 do 238609311. |
| `seed` | `i64` | Ziarno dla nowego generatora liczb losowych starszego typu. |
| `tag` | `str` | Tag zaklęć bez `#` lub pusty ciąg znaków dla wszystkich zaklęć. |

Wynik: `bytes`. Lista NBT w kolejności wyboru. Każdy tag złożony zawiera ciąg znaków `id` i pole `level` typu Int. Lista jest pusta, jeśli żadne zaklęcie nie spełnia warunków.

## item_defaults

Domyślne wartości zarejestrowane dla typu przedmiotu przed zastosowaniem nadpisań lub usunięć ze stosu. Zwraca `wrong_phase` w `on_load`, także przy ponownym wczytaniu wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Typ przedmiotu. |

Wynik: `bytes`. Binarny znacznik NBT typu compound z pełnymi identyfikatorami komponentów jako kluczami.

## player_drop_slot

Zleca jeden wyrzut z ekwipunku gracza, który wykonuje polecenie. Dla pustego slotu zwraca `not_found`. Kolejny wyrzut, przyznanie przedmiotów, transakcja przedmiotami lub zapis do ekwipunku tego gracza w tym samym wywołaniu powoduje `conflict` niezależnie od kolejności. Zwraca `denied` dla każdego poza graczem wykonującym polecenie oraz dla przypisanego przedmiotu, `wrong_phase`, gdy polecenie działa wewnątrz innego wyrzutu lub zmiany ekwipunku, `stale_handle` dla gracza, który właśnie wychodzi, i `budget_exceeded` dla stosu zbyt dużego dla wywołania. Nawet jeśli polecenie się powiedzie, na wyrzut muszą zezwolić zarówno `item_drop`, jak i `entity_spawn`. Wyrzut zostaje odrzucony jako `changed`, jeśli od wywołania gracz zmienił położenie, świat, tryb gry lub wybrany slot albo otworzył lub zamknął menu, także za sprawą samego polecenia. Zobacz `player_drop_result`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz wykonujący to polecenie. |
| `request` | `i64` | Liczba dodatnia wybrana przez wtyczkę do powiązania żądania z wynikiem. Ponowne użycie tej liczby nie zapobiega kolejnemu wyrzutowi. |
| `slot` | `u32` | Slot ekwipunku od 0 do 40, w tym sloty zbroi i drugiej ręki. |
| `amount` | `i32` | Liczba przedmiotów do pobrania. Podaj co najmniej jeden. Serwer pobierze najwyżej tyle, ile jest dostępnych. Zmiana wyrzucanego przedmiotu nie wpływa na tę liczbę. |
| `scatter` | `bool` | Wartość true oznacza wyrzut w losowym kierunku, a false w kierunku, w którym patrzy gracz. |

W razie powodzenia zwraca 0.

## player_drop_stack

Zleca graczowi wykonującemu polecenie wyrzucenie nowego stosu bez pobierania go z ekwipunku. Współdzieli limit z `player_drop_slot` i podlega tym samym kontrolom. Udane wywołanie jedynie dodaje żądanie do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz wykonujący to polecenie. |
| `request` | `i64` | Liczba dodatnia wybrana przez wtyczkę do powiązania żądania z wynikiem. Ponowne użycie tej liczby nie zapobiega kolejnemu wyrzutowi. |
| `stack` | `bytes` | Jeden bezimienny tag złożony opisujący przedmiot, do 262144 bajtów. Liczba przedmiotów nie może przekroczyć limitu stosu. |
| `scatter` | `bool` | Wartość true oznacza wyrzut w losowym kierunku, a false w kierunku, w którym patrzy gracz. |

W razie powodzenia zwraca 0.

## item_compost_chance

Szansa od 0 do 1, że jedna sztuka przedmiotu ze stosu doda warstwę do kompostownika. Zależy od komponentu `compostable` stosu i wczytanych paczek danych. Kompostownik z 7 lub więcej warstwami niczego nie przyjmuje, więc szansa wynosi 0. Zwraca `not_found` dla pustego stosu lub przedmiotu, którego kompostowniki nie przyjmują, `unsupported`, jeśli paczka danych uzależnia szansę od czegoś więcej niż stan bloku kompostownika, `bad_argument` dla nieprawidłowego stosu lub stanu i `wrong_phase` podczas wczytywania. Błędny format NBT lub dodatkowe bajty po danych NBT powodują błąd `bad_layout`. Prawidłowe są tylko stany kompostownika. Działania arytmetyczne i reguły wymagające ponad 256 kroków dostawców też zwracają `unsupported`, podobnie jak nazwany predykat, `uniform` lub `binomial`, których granice albo liczba prób same są losowane, oraz `binomial`, którego `p` nie jest zwykłą liczbą.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos przedmiotów w formacie NBT. |
| `state` | `u32` | Stan bloku kompostownika. W vanilli pusty zawsze zyskuje pierwszą warstwę. |

Wynik: `f64`. Szansa. 0 oznacza też przedmiot, który kompostowniki przyjmują, nigdy nie zyskując warstwy.

## item_parse

Odczytuje przedmiot zapisany tak jak w poleceniu, np. `minecraft:stick[max_stack_size=5]`. To, co następuje po nim, nie jest odczytywane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `str` | Tekst. |

Wynik: `bytes`. Złożony tag NBT: `item`, czyli stos z jedną sztuką, i `read`, czyli liczba zajętych jednostek UTF-16 tekstu, albo `error`, czyli opis błędu po angielsku, taki jak w poleceniu.

## menu_info

Menu otwarte przez gracza, ze zmianami z tego wywołania. Własny ekwipunek gracza też jest menu, o numerze 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: `bytes`. Złożony tag NBT: `number`, inny przy każdym otwarciu, `id`, czyli ID pojemnika w pakietach, 0 dla własnego, `last_id`, czyli ostatnie ID menu tego gracza, po którym następuje kolejne, od 1 do 100, `menu`, czyli ID typu menu, `inventory` dla własnego lub `mount` dla zwierzęcia, `size`, czyli liczba slotów powyżej własnych, `slots`, czyli liczba wszystkich, oraz `title`. Jeśli występują: `container`, czyli własny pojemnik wtyczki, `world` i `pos` bloku, `entity`, `of`, czyli ID typu bloku lub bytu, `name`, czyli tekst wpisany w kowadle, i `offers`, czyli oferty handlarza. `keeps` ma wartość 1, gdy zawartość po zamknięciu zostaje w menu, zamiast wrócić do gracza.

## inventory_find

Ekwipunek wszystkiego, co go ma. To, co się w nim umieści, zaczyna obowiązywać po powrocie z wywołania. Zwraca `not_found`, jeśli go nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `holder` | `bytes` | Złożony tag NBT z jednym z tych uchwytów: `player`, `ender_chest` gracza, `menu` gracza, które zawiera wszystkie sloty tego, co ma otwarte, a na końcu kursor, `quiet_menu`, czyli te same sloty, ale stół nic nie tworzy z tego, co się tam umieści, `entity`, `equipment` bytu, czyli 8 slotów od głównej ręki do siodła, lub `quiet_equipment`, czyli te same sloty, ale nikt nie słyszy zakładania. Albo `container`, czyli numer własnego pojemnika tej wtyczki, który ktoś ma otwarty, lub `block`, czyli jego pozycja, wraz z jego `world`. |

Wynik: [`handle:inventory`](README.md#handles). Ekwipunek na czas tego wywołania.

## inventory_read

Wszystkie sloty ekwipunku naraz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ekwipunek. |

Wynik: `bytes`. Lista NBT ze stosem przedmiotów dla każdego slotu i pustym złożonym tagiem dla pustego.

## menu_open

Po powrocie z wywołania otwiera graczowi menu, chyba że anuluje to funkcja obsługi `container_open`. Kliknięcia przenoszą w nim przedmioty tak jak w każdym innym. Gracze, którzy otworzą ten sam pojemnik, dzielą go, a znika on, gdy zamknie go ostatni z nich.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `menu` | `str` | ID typu menu lub pusta wartość, aby wynikało z bloku lub bytu. |
| `title` | `bytes` | Tytuł jako komponent tekstowy NBT lub pusta wartość dla domyślnego. |
| `over` | `bytes` | Co pokazuje, tak jak w `inventory_find`: `player`, `ender_chest`, `entity`, `block` lub `container`, dla nowego z dowolnym numerem wybranym przez wtyczkę. Pusta wartość oznacza samodzielne menu, np. kowadło. `station`, czyli pozycja w świecie gracza, to to samo przy tym bloku, a menu zamyka się po oddaleniu, chyba że `stay` ma wartość 1. Przy `keep` równym 1 zawartość jego własnych slotów pozostaje własnością wtyczki i gracz nie dostaje jej przy zamknięciu. `id` od 1 do 100 to ID pojemnika używane zamiast następnego. `offers`, czyli lista taka jak w `menu_set_offers`, tworzy menu handlarza z tymi ofertami. |
| `items` | `bytes` | Początkowa zawartość nowego pojemnika lub samodzielnego menu, w postaci zwracanej przez `inventory_read`, lub pusta wartość. |

Wynik: `i64`. Numer menu, który `menu_info` podaje po jego otwarciu.

## menu_close

Po powrocie z wywołania zamyka menu otwarte przez gracza. Jeśli żadne nie jest otwarte, zamyka jego własny ekwipunek, o ile jest na ekranie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

W razie powodzenia zwraca 0.

## menu_set_title

Zmienia tytuł menu otwartego przez gracza, które zostaje mu ponownie wysłane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `title` | `bytes` | Tytuł w postaci komponentu tekstowego NBT. |

W razie powodzenia zwraca 0.

## menu_refresh

Ponownie wysyła graczowi całą zawartość ekwipunku i otwartego menu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

W razie powodzenia zwraca 0.

## menu_property

Jedna z liczb, które menu pokazuje oprócz przedmiotów, np. postęp strzałki pieca.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `property` | `i32` | Jej pozycja, taka jak w protokole. Kowadło ma trzy dodatkowe: 1 to liczba przedmiotów zużywanych do naprawy, 2 to najniższy koszt uznawany za zbyt wysoki, a 3 określa, czy zaklęcia mogą przekraczać najwyższy poziom. |

Wynik: `i32`. Liczba, 0, jeśli menu nie ma jej w tym miejscu.

## menu_set_property

Zmienia jedną z tych liczb. W menu, które ją przechowuje, np. dla kosztu w kowadle, strony na pulpicie, efektów magicznej latarni lub slotów wytwarzacza, ma ona znaczenie. W innym widzi ją tylko gracz, dopóki serwer nie wyśle własnej.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `property` | `i32` | Jej pozycja, taka jak w `menu_property`. |
| `value` | `i32` | Liczba. |

W razie powodzenia zwraca 0.

## container_revision

Mówi, czy zmienił się jeden z pojemników tej wtyczki, bez odczytywania go. Zwraca `not_found`, jeśli nikt nie ma go otwartego.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `container` | `i64` | Jego numer. |

Wynik: `i64`. Liczba rosnąca z każdą zmianą.

## item_upgrade

Stos przedmiotów zapisany przez starszą wersję Minecrafta, w postaci używanej przez obecną. Zwraca `bad_argument` dla stosu, którego nie można odczytać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `bytes` | Stos przedmiotów jako NBT w postaci z tamtej wersji. |
| `version` | `i32` | Wersja danych tamtej wersji, np. 3700 dla 1.20.4. |

Wynik: `bytes`. Stos przedmiotów w formacie NBT.

## menu_set_offers

Zmienia oferty w menu handlarza otwartym przez wtyczkę z `offers`. Dla każdego innego zwraca `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `offers` | `bytes` | Lista NBT ofert, każda w takiej postaci, w jakiej zapisuje je osadnik. |
| `show` | `bool` | Czy gracz widzi je teraz. Zapłata jest z nimi porównywana tak czy inaczej. |

W razie powodzenia zwraca 0.

## item_to_packet

Stos przedmiotów w takiej postaci jak w pakiecie do klienta, dla pakietu pisanego przez wtyczkę: liczba sztuk, a jeśli nie jest to 0, także numer przedmiotu i pozostałe dane. Zwraca `bad_argument` dla stosu, którego nie można odczytać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `bytes` | Stos przedmiotów jako NBT lub brak bajtów, jeśli go nie ma. |

Wynik: `bytes`. Jego bajty w pakiecie.

## item_from_packet

Stos przedmiotów z danego miejsca w pakiecie wysyłanym do klienta. Zwraca `bad_argument`, jeśli go tam nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Bajty pakietu od stosu przedmiotów. Po nim może być coś jeszcze. |

Wynik: `bytes`. Złożony tag NBT: `item`, czyli stos przedmiotów jako NBT, pomijany, jeśli go nie ma, oraz `size`, czyli liczba zajętych bajtów.

## menu_leave

Po powrocie z wywołania zamyka menu otwarte przez gracza, nie informując o tym klienta. Klient pokazuje je dalej, dopóki w jego miejscu nie otworzy się inne, dzięki czemu kursor myszy zostaje na miejscu, albo do `menu_close`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

W razie powodzenia zwraca 0.
