---
title: Własne rejestry
description: Dodawaj własne bloki, przedmioty, receptury i inne wpisy wtyczki przed wczytaniem świata.
---

# Własne rejestry

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Wtyczka rejestruje wpisy podczas ładowania. Nowe identyfikatory trafiają na koniec synchronizowanych rejestrów. Zasady ponownego ładowania opisano przy `registry_register` i `recipe_register`.

## registry_register

Rejestruje wpis podczas wczytywania wtyczki. Świat zapisuje jego identyfikator z przestrzenią nazw. Przy ustawieniu `reconfigure` ta sama wtyczka może ponownie zadeklarować przedmiot ze zgodnymi zmianami wartości domyślnych, `swings` lub `breaks_blocks` i zachować uchwyt. Jeśli przedmiot ma za podstawę przedmiot z vanilla, użyj `reloadable:1b`, by zastąpić definicję, lub `{retired:1b}`, by zarezerwować identyfikator dla zapisanych stosów.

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

Rejestruje recepturę podczas ładowania. Użyj prefiksu `minecraft:` z jednym z typów `crafting_shaped`, `crafting_shapeless`, `crafting_transmute`, `smelting`, `blasting`, `smoking`, `campfire_cooking`, `brewing`, `stonecutting`, `smithing_transform` lub `smithing_trim`. Paczki danych mają pierwszeństwo. Domyślnie zmiany wymagają ponownego uruchomienia serwera. Przy ustawieniu `plugin-reload-registry-policy=reconfigure` udane przeładowanie zastępuje całą listę receptur tej wtyczki. Pominięte receptury są usuwane. Limity wynoszą 256 receptur na wtyczkę i 1024 łącznie. W recepturach z określonym układem składników, bez określonego układu oraz w recepturach transmutacji ustaw `player_only` na true, aby wykluczyć automatyczne wytwarzanie i mieszanie barwników. Uprawnienia gracza sprawdzaj w `craft_item`. Wartość domyślna to false. W przypadku zdobienia zbroi podaj nazwany wzór `pattern` zamiast `result`. Serwer pomija receptury, dla których brakuje wzorów. Własną recepturę z przykładem `calcite:example` zarejestruj przez `recipe_register` po serializatorze. Z receptur z paczek danych, które używają własnego serializatora, zostaje tylko typ, dlatego przykłady trzeba podać przez to API.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, tylko w fazie wczytywania | `registries` | `custom_registries` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Identyfikator receptury w przestrzeni nazw tej wtyczki, do 256 bajtów. |
| `definition` | `str` | Dane w formacie JSON paczki danych o rozmiarze do 8192 bajtów. Jako wyniki i składniki w siatce można podać wbudowane przedmioty lub ich niestandardowe odpowiedniki zarejestrowane wcześniej przez tę wtyczkę. Od wersji 1.107 pole siatki może też zawierać jeden tag przedmiotów, np. `#minecraft:planks`. W siatce zapis `{item, components}` wymaga pełnej zgodności każdego wymienionego komponentu z uwzględnieniem wartości domyślnych przedmiotu. Takie receptury nie pojawiają się w książce receptur. Wyniki i warunki sprawdzane w siatce obsługują nazwy, opisy, modele przedmiotów, niestandardowe dane modeli, `minecraft:potion_contents` oraz `minecraft:potion_duration_scale` (typ float, 0–64). Mikstura może łączyć wbudowaną bazę z maksymalnie 32 niestandardowymi efektami (czas trwania 1–1000000 ticków, wzmocnienie 0–255). Składniki na stanowiskach określa się za pomocą identyfikatorów z podstawowej wersji gry lub niepustych list identyfikatorów. Obróbka cieplna i cięcie kamienia przyjmują jeden składnik `ingredient`. Obróbka cieplna wymaga pola `cookingtime` (1–32767 ticków). Opcjonalne pole `experience` przyjmuje wartości od 0 do 32767, a dla ognisk musi wynosić 0. Warzenie przyjmuje obiekty `input` i `reagent` z polem `item` i opcjonalnym filtrem `potion_contents.potions` dla mikstur bazowych. Każda pasująca butelka daje jeden przedmiot `output`. Kowalstwo wymaga `base`, przyjmuje opcjonalne `template` i `addition` oraz daje jeden przedmiot `result`. Transmutacja przyjmuje osobne identyfikatory z podstawowej wersji gry lub ich listy dla `input` i `material`. Kopiuje zestaw zmian komponentów ze składnika wejściowego na jeden inny przedmiot `result` z podstawowej wersji gry bez nadpisywania wartości. Pole `material_count` określa stałą liczbę slotów od 1 do 8 (domyślnie 1). Przy warzeniu można też filtrować `potion_contents.effects` za pomocą `contains`, `count` i `size`. Każdy test przypisuje identyfikatorom efektów opcjonalne zakresy `duration` i `amplifier` oraz wartości logiczne `ambient` i `visible`. Każda lista i każdy test przyjmują od 1 do 32 wpisów. Jeśli podano zarówno `potions`, jak i `effects`, oba warunki muszą być spełnione. |

W razie powodzenia zwraca 0.

## recipe_stream

Koduje aktywne receptury dla klientów z modami. Obejmuje receptury z wczytanych paczek i deklaracji wtyczek, które potrafi zapisać obsługiwany kodek strumieniowy vanilli, także te z `player_only`. Własne serializatory wytwarzania mogą podać w `calcite:example` sprawdzony przykład z określonym układem składników lub bez niego. Pomijane są składniki z warunkami dotyczącymi komponentów i własne receptury bez przykładu. Zwraca `wrong_phase`, dopóki receptury nie są gotowe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `serializers` | `str` | ID serializatorów obsługiwanych przez klienta, z przestrzenią nazw, oddzielone spacjami. Najwyżej 32 KiB. |
| `offset` | `u64` | Pierwszy bajt do odczytania. Każde wywołanie zwraca najwyżej 1 MiB. Zwiększaj wartość o długość wyniku, aż będzie pusty, bez zmiany pozostałych argumentów. Odczytaj całość w jednym wywołaniu funkcji obsługi, bo między wywołaniami receptury mogą się zmienić. |

Wynik: `bytes`. Liczba grup jako VarInt. Każda grupa zawiera ID serializatora i liczbę receptur jako VarInt, a następnie ID każdej receptury i dane z kodeka strumieniowego vanilli.

## recipe_holders_stream

Koduje aktywne receptury jako wpisy receptur vanilli wraz z występującymi typami receptur. Własne serializatory wytwarzania mogą podać w `calcite:example` sprawdzony przykład z określonym układem składników lub bez niego. Obejmuje receptury z `player_only`. Pomijane są składniki z warunkami dotyczącymi komponentów i własne receptury bez przykładu. Zwraca `wrong_phase`, dopóki receptury nie są gotowe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `offset` | `u64` | Pierwszy bajt do odczytania. Każde wywołanie zwraca najwyżej 1 MiB. Zwiększaj wartość o długość wyniku, aż będzie pusty, bez zmiany pozostałych argumentów. Odczytaj całość w jednym wywołaniu funkcji obsługi, bo między wywołaniami receptury mogą się zmienić. |

Wynik: `bytes`. Liczba typów receptur jako VarInt i ich ID w rejestrze jako VarInt, a następnie liczba receptur jako VarInt. Każda receptura ma swój identyfikator, ID serializatora w rejestrze jako VarInt i dane z kodeka strumieniowego vanilli.

## data_pack_file

Dodaje plik do własnej paczki danych tej wtyczki, `plugin/<id>`, tak jakby wtyczka go dostarczała. Służy do plików zależnych od konfiguracji wtyczki. Ma pierwszeństwo przed plikiem dostarczanym przez wtyczkę pod tą samą ścieżką, a drugie wywołanie dla danej ścieżki zastępuje pierwsze. Pliki obowiązują tylko podczas tego uruchomienia, więc dodawaj je przy każdym ładowaniu wtyczki. Tylko dla wtyczki działającej w trybie natywnym, tak jak `data/` w pakiecie. Wtyczka WASM otrzymuje `unsupported`. Przy `require-trusted-plugins=true` są pomijane, chyba że wtyczka jest zaufana. Wtyczki dodającej pliki nie można przeładować w trakcie działania serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, tylko w fazie wczytywania | `registries` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Ścieżka pliku w paczce, `data/<namespace>/` i dalej, na przykład `data/kettle/recipe/infusion.json`, do 200 bajtów. Każda część zawiera tylko małe litery, cyfry, `_`, `-` i `.`, najwyżej 100 znaków, nie zaczyna się ani nie kończy znakiem `.` i nie jest nazwą, którą Windows otwiera jako urządzenie, na przykład `con`. Wszystko inne zwraca `bad_argument`, podobnie jak plik w miejscu, w którym inny dodany plik potrzebuje folderu. |
| `contents` | `bytes` | Bajty pliku. |

W razie powodzenia zwraca 0.

## loot_table_add

Dodaje pule do tabeli łupów podczas ładowania. Są losowane po pulach tabeli, w kolejności ładowania wtyczek, i dodawane ponownie przy każdym wczytaniu paczek danych. Podczas losowania nie działa żaden kod wtyczki. Serwer zapisuje w logu dodatek, którego nie może użyć, i wczytuje tabelę bez niego. Domyślnie zmiany wymagają ponownego uruchomienia serwera. Przy ustawieniu `plugin-reload-registry-policy=reconfigure` przeładowanie zastępuje całą listę tej wtyczki, a tabele zmieniają się przy następnym `/reload`. Limity wynoszą 256 dodatków na wtyczkę i 1024 łącznie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, tylko w fazie wczytywania | `registries` | `custom_registries` | odporne na zmiany wersji |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `table` | `str` | Identyfikator tabeli, na przykład `minecraft:chests/simple_dungeon` lub `minecraft:blocks/stone`, do 256 bajtów. |
| `definition` | `str` | JSON paczki danych do 8192 bajtów: obiekt zawierający tylko `pools`, niepustą listę pul łupów. |
| `flags` | `u32` | Flagi `LootAdd`. 0 nie zmienia tabeli z paczki danych świata, a `data_packs` dodaje pule także tam. |

W razie powodzenia zwraca 0.

## advancement_list

Podaje listę postępów wczytanych przez serwer po zastosowaniu wszystkich paczek danych. Odczytaj wszystkie strony w jednym wywołaniu, bo przeładowanie może zmienić listę. Zwraca `bad_argument` dla błędnie sformatowanego `after`, `not_found`, jeśli nie jest on już wczytany, oraz `unsupported` w wywołaniu bez dostępu do danych serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `after` | `str` | Na początku podaj pusty ciąg znaków. Aby pobrać następną stronę, przekaż ostatni zwrócony identyfikator. Odczyt rozpocznie się tuż po nim. |

Wynik: `str`. Pełne identyfikatory w kolejności serwera, po jednym w wierszu, najwyżej 1024 i 1 MiB. Pusty wynik oznacza koniec listy.

## advancement_info

Odczytuje jeden wczytany postęp po zastosowaniu wszystkich paczek danych. Nigdy nie czyta pliku. Zwraca `bad_argument` dla błędnie sformatowanego identyfikatora, `not_found` dla nieznanego postępu, `budget_exceeded` powyżej 1 MiB oraz `unsupported` w wywołaniu bez dostępu do danych serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | Identyfikator postępu. Domyślna przestrzeń nazw to `minecraft`. |

Wynik: `bytes`. Nienazwany tag złożony NBT. `id`, `parent` i `root` to ciągi znaków, `children` i `criteria` to listy ciągów znaków, a `requirements` to lista takich list, z których każdej wystarczy jedno kryterium. `name` to komponent tekstowy wyświetlany na czacie. `display` to tag złożony z polami `title`, `description`, `icon`, `frame` (`task`, `goal` lub `challenge`), `background` i flagami bajtowymi `show_toast`, `announce_to_chat` i `hidden`. `parent` nie występuje dla korzenia lub gdy postęp nadrzędny nie jest wczytany, `root`, gdy któryś przodek nie jest wczytany, `display`, gdy postęp nigdy nie jest wyświetlany, a `background`, gdy go nie ma. Późniejsze wersje mogą dodać pola.
