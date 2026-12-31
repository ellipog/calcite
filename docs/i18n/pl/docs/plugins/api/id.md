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
