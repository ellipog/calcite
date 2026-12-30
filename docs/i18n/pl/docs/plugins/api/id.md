---
title: Identyfikatory z przestrzenią nazw
description: Wyszukuj bloki, przedmioty i inne obiekty po nazwie, np. minecraft:stone, aby wtyczka działała także po zmianie identyfikatorów liczbowych w grze Minecraft.
---

# Identyfikatory z przestrzenią nazw

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Zamiana identyfikatorów z przestrzenią nazw na uchwyty podczas ładowania. Dzięki temu w kodzie wtyczki nie zapisuje się na stałe identyfikatorów liczbowych gry, a po aktualizacji gry Minecraft nie trzeba ponownie kompilować wtyczki.

## id_resolve

Wyszukuje wpis według ID z przestrzenią nazw w rejestrze gry lub wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Rejestr. |
| `name` | `str` | ID, np. `minecraft:diamond_sword`. |

Wynik: [`handle:registry_entry`](README.md#handles). Wpis.

## id_name

ID wpisu rejestru wraz z przestrzenią nazw.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Wpis. |

Wynik: `str`. ID wpisu.

## id_in_tag

Sprawdza, czy wpis rejestru należy do tagu zgodnie z bieżącymi definicjami z paczek danych. Rejestry bez tabeli tagów (tabele łupów i wymiary) zwracają `unsupported`. Jeśli rejestr nie zawiera danego tagu, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Wpis. |
| `tag` | `str` | Tag, np. `minecraft:logs`, bez znaku `#`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## block_state_resolve

Ustala ID stanu bloku na podstawie zapisu używanego w poleceniach.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `str` | Stan, np. `minecraft:chest[facing=north]`. Pominięte właściwości przyjmują wartości domyślne. |

Wynik: `u32`. ID stanu bloku ważne do końca bieżącej sesji serwera.

## block_state_name

Zapis stanu bloku z nazwą bloku i wszystkimi właściwościami.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | ID stanu bloku w bieżącej sesji serwera. |

Wynik: `str`. Stan, np. `minecraft:chest[facing=north,type=single,waterlogged=false]`.

## game_event_info

Odczytuje zasięg i częstotliwość wibracji. Zarejestrowane zdarzenie bez ustawień powiadomień zwraca `unsupported`. Nieznany wpis lub wpis z innego rejestru zwraca `bad_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | Wpis w rejestrze zdarzeń gry. |

Wynik: [`layout:GameEventInfo`](types.md#gameeventinfo). Zasięg i częstotliwość zdarzenia.

## synced_entry_name

Wyszukuje jedną nazwę w synchronizowanym rejestrze pakietu danych. Pominięta lub pusta przestrzeń nazw oznacza `minecraft`. Zwraca `wrong_phase` podczas ładowania wtyczki lub przed powiązaniem rejestrów, `bad_argument` dla błędnego lub zbyt długiego identyfikatora i `not_found` dla nieznanego wpisu lub rejestru spoza tej grupy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | `str` | Synchronizowany rejestr, na przykład `minecraft:cat_variant`. |
| `name` | `str` | Szukany wpis, na przykład `black`. |

Wynik: `str`. Pełny identyfikator, na przykład `minecraft:black`.

## effect_info

Odczytuje definicję efektu i modyfikatory atrybutów dla podanej siły. Nieznany wpis zwraca `bad_handle`. Wzmocnienie spoza zakresu od 0 do 255 zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | Wbudowany wpis `mob_effect` lub wpis zarejestrowany przez wtyczkę. |
| `amplifier` | `i32` | Wzmocnienie od 0 do 255. Pierwszy poziom ma wartość 0. |

Wynik: `bytes`. Złożony znacznik NBT z polami `id` i `category` (ciągi znaków), `color` (int), `instant` (byte) i listą `modifiers`. Każdy modyfikator jest złożonym znacznikiem z polami `id`, `attribute` i `operation` (ciągi znaków) oraz `amount` (double). Gdy nie ma modyfikatorów, lista jest pusta. Efekt może też mieć `particle` (ciąg znaków) z `tinted` (byte) oraz `sound` (ciąg znaków). W późniejszych wersjach mogą pojawić się nowe klucze.

## potion_effects

Odczytuje kolejne efekty bazowej mikstury. Nieznany wpis zwraca `bad_handle`. Zarejestrowana nazwa bez wbudowanej definicji zwraca `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | Wpis `potion`. |
| `scale` | `f32` | Mnożnik czasu trwania. Wartość 1 zachowuje pierwotny czas trwania. Wartość ujemna, NaN lub nieskończoność zwraca `bad_argument`. Przy wartości 0 każdy dodatni czas trwania skraca się do jednego ticka. |

Wynik: `bytes`. Złożony znacznik NBT z listą `effects`, która dla wody jest pusta. Każdy efekt ma `id`. Brak `duration`, podanego w tickach, gdzie -1 oznacza brak końca, lub `amplifier` oznacza 0. Brak `ambient` oznacza false, brak `show_particles` true, a brak `show_icon` tę samą wartość co `show_particles`. `amplifier` to bajt odczytywany bez znaku, od 0 do 255. W późniejszych wersjach mogą pojawić się nowe klucze.

## id_translation_key

Klucz tłumaczenia nazwy bloku, przedmiotu lub typu bytu, na przykład `block.minecraft.stone`. Pochodnia, tabliczka, głowa lub sztandar na ścianie ma klucz stojącego odpowiednika. Klucz przedmiotu pochodzi z domyślnej wartości `item_name`. Wpis wtyczki ma klucz w przestrzeni nazw wtyczki, który może przetłumaczyć paczka zasobów. Zwraca `not_found` dla przedmiotu z nazwą zapisaną wprost, `unsupported` dla innego rejestru, `bad_handle` dla uchwytu, który niczego nie wskazuje, i `wrong_phase` podczas wczytywania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | Blok, przedmiot lub typ bytu. |

Wynik: `str`. Klucz.

## registry_names

ID z rejestru, także te z paczek danych i wtyczek, lub ID jego tagów zgodnie z bieżącymi definicjami z paczek danych. Zwraca `not_found`, jeśli serwer nie ma takiego rejestru. Dla receptur służy `recipe_names`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | `str` | Rejestr, np. `minecraft:enchantment` lub `minecraft:worldgen/biome`. |
| `tags` | `bool` | Czy zamiast tego podać jego tagi, bez znaku `#`. |

Wynik: `bytes`. Lista NBT ciągów znaków w kolejności z rejestru.

## tag_entries

Wpisy tagu zgodnie z bieżącymi definicjami z paczek danych. Zwraca `not_found`, jeśli nie ma takiego rejestru lub tagu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | `str` | Rejestr, do którego należy tag, np. `minecraft:item`. |
| `tag` | `str` | Tag, np. `minecraft:logs`, bez znaku `#`. |

Wynik: `bytes`. Lista NBT z ID każdego wpisu, w kolejności z tagu.

## registry_read

Wpis rejestru definiowanego przez paczki danych, np. zaklęcie, utwór muzyczny lub obraz. Pozostaje taki sam do ponownego uruchomienia serwera. Zwraca `not_found`, jeśli nie ma takiego rejestru lub wpisu, oraz `unsupported` dla wpisu, z którego serwer ma tylko ID: dotyczy to wpisów definiowanych przez grę w kodzie, np. przedmiotów, i tych nielicznych, których plik nie jest obiektem, np. funkcji gęstości będącej liczbą. Efekt statusu jest dostępny: jego `category`, `color` i `instant` oraz `attribute_modifiers` na pierwszym poziomie, w takiej postaci, jaką ma przedmiot.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | `str` | Rejestr, np. `minecraft:enchantment`. |
| `name` | `str` | ID wpisu, np. `minecraft:sharpness`. |

Wynik: `bytes`. Złożony tag NBT z polami, które ma jego plik w paczce danych.

## block_table

Wszystkie bloki z ich stanami i właściwościami stanów, do jednorazowego odczytania. Dzięki temu wtyczka może sama posługiwać się numerami stanów. Numer stanu to pierwszy numer jego bloku powiększony, dla każdej właściwości, o pozycję jej wartości pomnożoną przez liczbę stanów tworzonych przez kolejne właściwości.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony tag NBT. Według bloku, w kolejności ID: `blocks` zawiera nazwy, tablice int `first` i `default` pierwszy i domyślny stan, `class` pozycję klasy Java z podstawowej wersji gry w `classes`, a `starts`, dłuższa o jeden, miejsce, od którego właściwości zaczynają się w tablicy int `of`. Ta zawiera pozycje w `properties`, liście złożonych tagów z `name` i `values`. `states` to liczba stanów.

## block_facts

Właściwości każdego stanu bloku, niezależne od miejsca, do jednorazowego odczytania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony tag NBT. Według stanu: tablice bajtów `light`, `map_color` i `sound`, czyli pozycja w `sounds`, tablica int `shape`, czyli pozycja w `shapes`, i tablica int `flags`. Według bloku: `hardness`, `resistance`, `push_reaction` (0 normalna, 1 zniszczenie, 2 blokada, 3 ignorowanie, 4 tylko pchanie), `redstone` (1 daje sygnał, 2 jest odczytywany przez komparatory, 3 jedno i drugie), `reacts` (1 reaguje na zmianę sąsiedniego bloku, 2 na postawienie, 3 na jedno i drugie) i `item`. Kształt to lista najniższych i najwyższych narożników prostopadłościanów, po sześć liczb na każdy. Flagi to: 1 stały, 2 zastępowalny, 4 bez kolizji, 8 kolizja pełnego sześcianu, 16 ciekły, 32 zapalany przez lawę, 64 przewodzi czerwony kamień, 128 losowe ticki, 256 może zasłaniać sąsiednie ściany, 512 zawiera płyn, 1024 ma byt blokowy, 2048 bez właściwego narzędzia nic z niego nie wypada, 4096 sam określa, czy dusi, a 8192, że dusi. Od bitu 14 następuje po sześć bitów dla ścian: dół, góra, północ, południe, zachód i wschód, które utrzymują coś całego, coś na środku i coś sztywnego.

## entity_type_flags

Co dotyczy wszystkich bytów danego typu, z podstawowej wersji gry lub z wtyczki. `not_found`, jeśli takiego typu nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | `str` | ID typu, np. `minecraft:pig`. |

Wynik: `u32`. Bity `EntityTypeFlag`. Mogą dojść kolejne, więc pomijaj te, których nie znasz.
