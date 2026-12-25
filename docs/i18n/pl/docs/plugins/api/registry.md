---
title: Własne rejestry
description: Dodawaj własne bloki, przedmioty, receptury i inne wpisy wtyczki przed wczytaniem świata.
---

# Własne rejestry

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Własne wpisy rejestrów, które można jedynie dopisywać podczas ładowania wtyczki, przed wczytaniem świata.

## registry_register

Dodaje wpis do rejestru przed wczytaniem świata. Wpisy można tylko dopisywać. Są zapisywane według identyfikatora z przestrzenią nazw, dzięki czemu pozostają w światach po aktualizacji wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, tylko w fazie wczytywania | `registries` | `custom_registries` | odporne na zmiany wersji |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | Rejestr. |
| `name` | `str` | Identyfikator wpisu w przestrzeni nazw wtyczki. |
| `definition` | `bytes` | Wpis w postaci tagu złożonego NBT o strukturze określonej w formacie paczki danych danego rejestru lub w dokumentacji technicznej. Dla bloku lub bytu można ustawić `display` na identyfikator modelu przedmiotu z paczki zasobów udostępnianej przez daną wtyczkę. Byt wymaga też pola `template`. |

Wynik: [`handle:registry_entry`](README.md#handles). Wpis.

## block_states_register

Przypisuje niestandardowemu blokowi właściwości, które wyznaczają ciąg kolejnych ID stanów bloku, a także kształty, oświetlenie i dźwięki każdego stanu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, tylko w fazie wczytywania | `registries` | `custom_registries` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | Niestandardowy blok. |
| `properties` | `bytes` | Złożony znacznik NBT z właściwościami i ustawieniami poszczególnych stanów. |

Wynik: `u32`. ID pierwszego stanu bloku. Kolejne ID są uporządkowane zgodnie z systemem pozycyjnym o mieszanych podstawach.

## recipe_register

Rejestruje recepturę podczas ładowania. Użyj prefiksu `minecraft:` z jednym z typów `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` lub `smithing_trim`. Paczki danych mają pierwszeństwo. Zmiany wymagają ponownego uruchomienia serwera. Limity wynoszą 256 receptur na wtyczkę i 1024 łącznie. W recepturach z określonym układem składników, bez określonego układu oraz w recepturach transmutacji ustaw `player_only` na true, aby wykluczyć automatyczne wytwarzanie i mieszanie barwników. Uprawnienia gracza sprawdzaj w `craft_item`. Wartość domyślna to false. W przypadku zdobienia zbroi podaj nazwany wzór `pattern` zamiast `result`. Serwer pomija receptury, dla których brakuje wzorów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, tylko w fazie wczytywania | `registries` | `custom_registries` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Identyfikator receptury w przestrzeni nazw tej wtyczki, do 256 bajtów. |
| `definition` | `str` | Dane w formacie JSON paczki danych o rozmiarze do 8192 bajtów. Jako wyniki i składniki w siatce można podać wbudowane przedmioty lub ich niestandardowe odpowiedniki zarejestrowane wcześniej przez tę wtyczkę. W siatce zapis `{item, components}` wymaga pełnej zgodności każdego wymienionego komponentu z uwzględnieniem wartości domyślnych przedmiotu. Takie receptury nie pojawiają się w książce receptur. Wyniki i warunki sprawdzane w siatce obsługują nazwy, opisy, modele przedmiotów, niestandardowe dane modeli, `minecraft:potion_contents` oraz `minecraft:potion_duration_scale` (typ float, 0–64). Mikstura może łączyć wbudowaną bazę z maksymalnie 32 niestandardowymi efektami (czas trwania 1–1000000 ticków, wzmocnienie 0–255). Składniki na stanowiskach określa się za pomocą identyfikatorów z podstawowej wersji gry lub niepustych list identyfikatorów. Obróbka cieplna i cięcie kamienia przyjmują jeden składnik `ingredient`. Obróbka cieplna wymaga pola `cookingtime` (1–32767 ticków). Opcjonalne pole `experience` przyjmuje wartości od 0 do 32767, a dla ognisk musi wynosić 0. Warzenie przyjmuje obiekty `input` i `reagent` z polem `item` i opcjonalnym filtrem `potion_contents.potions` dla mikstur bazowych. Każda pasująca butelka daje jeden przedmiot `output`. Kowalstwo wymaga `base`, przyjmuje opcjonalne `template` i `addition` oraz daje jeden przedmiot `result`. Transmutacja przyjmuje osobne identyfikatory z podstawowej wersji gry lub ich listy dla `input` i `material`. Kopiuje zestaw zmian komponentów ze składnika wejściowego na jeden inny przedmiot `result` z podstawowej wersji gry bez nadpisywania wartości. Pole `material_count` określa stałą liczbę slotów od 1 do 8 (domyślnie 1). Przy warzeniu można też filtrować `potion_contents.effects` za pomocą `contains`, `count` i `size`. Każdy test przypisuje identyfikatorom efektów opcjonalne zakresy `duration` i `amplifier` oraz wartości logiczne `ambient` i `visible`. Każda lista i każdy test przyjmują od 1 do 32 wpisów. Jeśli podano zarówno `potions`, jak i `effects`, oba warunki muszą być spełnione. |

W razie powodzenia zwraca 0.
