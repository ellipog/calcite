---
title: Ekwipunki i przedmioty
description: Odczytuj i zmieniaj zawartość ekwipunków, twórz przedmioty i otwieraj menu niepowiązane z żadnym blokiem.
---

# Ekwipunki i przedmioty

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Dostęp do ekwipunków przez uchwyty, wirtualne pojemniki i stosy przedmiotów w formacie NBT.

## inventory_size

Zwraca liczbę slotów w ekwipunku.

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

Stos przedmiotów w slocie.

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

Umieszcza stos przedmiotów w slocie. Zwraca `denied` dla migawki tylko do odczytu, np. ze zdarzenia `inventory_click`, oraz `conflict` dla ekwipunku gracza po użyciu `player_grant_items` w tym samym wywołaniu.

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

## item_parse

Leser en gjenstand skrevet som i en kommando, for eksempel `minecraft:stick[max_stack_size=5]`. Det som kommer etter den, leses ikke.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.31 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `text` | `str` | Teksten. |

Wynik: `bytes`. En NBT-samling: `item`, en stabel med én, og `read`, hvor mange UTF-16-enheter av teksten den tar, eller ellers `error`, hva som er galt med den på engelsk, slik en kommando sier det.

## menu_info

Menyen en spiller har åpen, med det dette kallet har endret på den. Spillerens eget inventar er også en, med tallet 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

Wynik: `bytes`. En NBT-samling: `number`, et nytt for hver åpning, `id`, beholder-ID-en som pakkene har, 0 for spillerens eget, `last_id`, den siste en av menyene deres hadde, som den neste følger etter, fra 1 til 100, `menu`, ID-en til menytypen, `inventory` for spillerens eget eller `mount` for et dyrs, `size`, plassene over spillerens egne, `slots`, alle sammen, og `title`. De den har: `container`, pluginens egen, `world` og `pos` for blokken, `entity`, `of`, ID-en til blokken eller enhetstypen, `name`, det som er skrevet i en ambolt, og `offers`, det en handelsmann selger.

## inventory_find

Inventaret til alt som har et. Det som legges i det, gjelder når kallet er ferdig. `not_found` hvis det ikke finnes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `holder` | `bytes` | En NBT-samling med én av disse, en referanse: `player`, `ender_chest` for en spiller, `menu` for en spiller, som har alle plassene i det spilleren har åpent og pekeren sist, eller `quiet_menu`, de samme plassene, der et bord ikke lager noe av det som legges i, `entity`, `equipment` for en enhet, 8 plasser fra hovedhånden til salen, eller `quiet_equipment`, de samme plassene, der ingen hører det som tas på. Eller `container`, tallet til en av pluginens egne som noen har åpen, eller `block`, posisjonen, med `world`. |

Wynik: [`handle:inventory`](README.md#handles). Inventaret, for dette kallet.

## inventory_read

Alle plassene i et inventar på én gang.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |

Wynik: `bytes`. En NBT-liste med en gjenstandsstabel for hver plass, og en tom samling for en som er tom.

## menu_open

Åpner en meny for en spiller når kallet er ferdig, hvis ikke en `container_open`-behandler avbryter det. Klikk flytter gjenstander i den som i alle andre. Spillere som åpner samme beholder, deler den, og den er borte når den siste lukker den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `menu` | `str` | ID-en til menytypen, eller tom for å gå etter blokken eller enheten. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent, eller tom for menyens egen. |
| `over` | `bytes` | Hva den viser, som for `inventory_find`: `player`, `ender_chest`, `entity`, `block` eller `container`, med et tall pluginen velger for en ny. Tom for en meny som virker av seg selv, slik som en ambolt. `station`, en posisjon i spillerens verden, er det samme ved den blokken, og den lukkes langt derfra hvis ikke `stay` er 1. Med `keep` lik 1 forblir det som ligger i menyens egne plasser pluginens, og spilleren får det ikke tilbake når den lukkes. `id`, fra 1 til 100, er beholder-ID-en den får i stedet for den neste. `offers`, en liste som `menu_set_offers` tar, er menyen til en handelsmann som selger dem. |
| `items` | `bytes` | Det en ny beholder eller en meny som virker av seg selv, starter med, slik `inventory_read` gir det, eller tom for ingenting. |

Wynik: `i64`. Tallet til menyen, som `menu_info` har når den er åpen.

## menu_close

Lukker menyen en spiller har åpen når kallet er ferdig. Er ingen åpen, lukkes spillerens eget inventar hvis det er på skjermen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

W razie powodzenia zwraca 0.

## menu_set_title

Endrer tittelen på menyen en spiller har åpen, som sendes til spilleren på nytt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `title` | `bytes` | Tittelen, som en NBT-tekstkomponent. |

W razie powodzenia zwraca 0.

## menu_refresh

Sender en spiller alt i inventaret og menyen de har åpen på nytt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

W razie powodzenia zwraca 0.

## menu_property

Et av tallene en meny viser utenom gjenstandene, for eksempel hvor langt pilen i en smelteovn er kommet.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, som i protokollen. En ambolt har tre til: 1 er hvor mange gjenstander reparasjonen tar, 2 den laveste kostnaden som er for høy, og 3 om fortryllelser kan gå over sitt høyeste nivå. |

Wynik: `i32`. Tallet, 0 hvis menyen ikke har noe der.

## menu_set_property

Endrer et av disse tallene. I en meny som holder på det, slik som kostnaden på en ambolt, siden i en lesepult, effektene i et fyrlys eller plassene i en fabrikator, gjelder det. I andre er det bare spilleren som ser det, til serveren neste gang sender sitt eget.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `property` | `i32` | Plassen, slik `menu_property` har den. |
| `value` | `i32` | Tallet. |

W razie powodzenia zwraca 0.

## container_revision

Forteller om en av pluginens beholdere er endret, uten å lese den. `not_found` hvis ingen har den åpen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `container` | `i64` | Tallet til beholderen. |

Wynik: `i64`. Et tall som vokser for hver endring.

## item_upgrade

En gjenstandsstabel som en eldre versjon av Minecraft lagret, slik denne lagrer den. `bad_argument` for en som ikke kan leses.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Wynik: `bytes`. Gjenstandsstabelen som NBT.

## menu_set_offers

Endrer hva menyen til en handelsmann selger, der pluginen åpnet den med `offers`. `unsupported` for alle andre.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `offers` | `bytes` | En NBT-liste med tilbud, hvert slik en landsbyboers lagres. |
| `show` | `bool` | Om spilleren ser dem nå. Betalingen sjekkes mot dem uansett. |

W razie powodzenia zwraca 0.

## item_to_packet

En gjenstandsstabel slik en pakke til en klient har den, for en pakke som en plugin skriver: hvor mange, og hvis det ikke er 0 gjenstandens nummer og det den har utover det. `bad_argument` for en som ikke kan leses.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `bytes` | Gjenstandsstabelen som NBT, eller ingen byte for ingen. |

Wynik: `bytes`. Bytene dens i pakken.

## item_from_packet

Gjenstandsstabelen som en pakke til en klient har på et sted. `bad_argument` der det ikke er noen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Bytene i pakken fra gjenstandsstabelen og utover. Det kan komme mer etter den. |

Wynik: `bytes`. En NBT-compound: `item`, gjenstandsstabelen som NBT, utelatt for ingen, og `size`, hvor mange av bytene den tok.

## menu_leave

Lukker menyen en spiller har åpen når kallet er ferdig, uten å si fra til klienten. Den fortsetter å vise menyen til en annen åpnes i stedet, så musepekeren blir der den er, eller til `menu_close`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |

W razie powodzenia zwraca 0.
