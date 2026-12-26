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

## advancement_list

Alle advancements som finnes, også de som bare gir oppskrifter.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-liste med ID-en til hver av dem, i rekkefølgen serveren har dem.

## advancement_read

Hva en advancement er: hvordan den vises, hvor den er i treet sitt og hva som skal til. `not_found` hvis ingen har denne ID-en.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Wynik: `bytes`. En NBT-sammensetning: `id`, `name` slik den står i chatten, `criteria`, en liste med navnene på kriteriene, `requirements`, en liste med lister av dem, der ett fra hver er nok, `parent` hvis den har en, `root` og `children`, som ID-er. En som vises, har også `display` med `title`, `description`, `icon`, `frame` (`task`, `goal` eller `challenge`), `background` hvis den har en, `toast`, `announce`, `hidden`, `x` og `y`.

## recipe_add

Legger til en oppskrift mens serveren kjører. Den er der til `/reload`, en omstart eller `recipe_remove`. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en oppskrift.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften, i et hvilket som helst navnerom. |
| `recipe` | `bytes` | En NBT-sammensetning med feltene en oppskrift i en datapakke har. Resultatet er en hel gjenstandsstabel med hvilke som helst komponenter. En ingrediens kan være en sammensetning med `calcite:exact`, en liste med gjenstandsstabler, for bare å ta imot dem. Resultatet av en smioppskrift har også komponentene til gjenstanden den lages av, med mindre `calcite:copies` er usann. En oppskrift for crafting, smiing eller tilberedning med `calcite:by_claim` satt til sann passer bare der en registrering for `recipes` navngir den. |

W razie powodzenia zwraca 0.

## recipe_remove

Tar bort en oppskrift til `/reload` eller en omstart, også en fra en datapakke. `not_found` hvis oppskriften ikke finnes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

W razie powodzenia zwraca 0.

## recipe_reset

Setter oppskriftene tilbake slik datapakkene har dem, eller tar bort alle.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `empty` | `bool` | Om alle oppskriftene skal bort. |

W razie powodzenia zwraca 0.

## recipe_names

ID-en til hver oppskrift, i rekkefølgen serveren prøver dem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-liste med strenger.

## recipe_read

En oppskrift, slik `recipe_add` tar imot den. `not_found` hvis oppskriften ikke finnes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til oppskriften. |

Wynik: `bytes`. En NBT-sammensetning med feltene til oppskriften.

## recipe_match

Det et håndverksrutenett ville laget, uten å lage det. Den bruker oppskriftene slik de var da kallet begynte. `not_found` hvis det ikke blir noe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `width` | `i32` | Bredden på rutenettet, 1 til 3. |
| `height` | `i32` | Høyden på rutenettet, 1 til 3. |
| `items` | `bytes` | En NBT-sammensetning med gjenstandsstablene etter plass, talt fra 0 rad for rad. Utelat tomme plasser. |

Wynik: `bytes`. En NBT-sammensetning med `recipe`, ID-en til oppskriften, `result`, stabelen den lager, og `remaining`, stablene som blir igjen i rutenettet etter plass, for eksempel tomme bøtter.

## advancement_load

Legger til en advancement mens serveren kjører. Resten av kallet kan lese den og gi den, og klientene får vite det når ticket er over, med varselet hvis den er gitt innen da. `keep` sier om verdenen skal beholde den, i datapakken `bukkit`, slik Paper gjør. En som ikke beholdes, er der til `/reload` eller en omstart. `conflict` hvis det finnes en med samme ID, og `bad_argument` hvis det ikke er en advancement eller, med `keep`, hvis ID-en ikke kan være et filnavn.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |
| `json` | `str` | Advancementen, slik fila i en datapakke har den. |
| `keep` | `bool` | Om verdenen skal beholde den. |

W razie powodzenia zwraca 0.

## advancement_remove

Tar en advancement ut av det verdenen beholder for `advancement_load`. Som i Paper blir den værende til `/reload` eller en omstart, så en spiller kan fortsatt få den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | ID-en. Standard navnerom er `minecraft`. |

Wynik: `bool`. Om verdenen beholdt den.

## brew_mix_add

Legger til en blanding for bryggestativer mens serveren kjører. Den bruker én av ingrediensen og gjør hver flaske den tar til resultatet. Blandinger kommer før oppskrifter, den sist tillagte først. De er ikke i listen over oppskrifter, men `recipe_read` og `recipe_remove` tar ID-ene deres. Den er der til en omstart, `brew_mix_remove` eller en omlasting av pluginene. `conflict` hvis det finnes en blanding eller en oppskrift med samme ID, og `bad_argument` hvis det ikke er en blanding.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 700 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen, i et hvilket som helst navnerom. |
| `mix` | `bytes` | En NBT-sammensetning med `input`, det som går i plassene til flaskene, `ingredient` og `result`, en hel gjenstandsstabel med hvilke som helst komponenter. De to første er en ingrediens slik `recipe_add` tar den, eller `calcite:asks` for å bli spurt om hver stabel av hendelsen `brew_mix`. Plassene slipper inn gjenstander og ikke stabler, så med `calcite:asks` sier du hvilke i `input_items` og `ingredient_items`, som også er ingredienser. Uten den andre blir blandingen aldri brygget, med mindre en annen oppskrift tar gjenstanden til ingrediensen. |

W razie powodzenia zwraca 0.

## brew_mix_remove

Tar bort en blanding igjen. `not_found` hvis blandingen ikke finnes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 701 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til blandingen. |

W razie powodzenia zwraca 0.

## brew_mix_reset

Tar bort alle blandinger plugins har lagt til.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

W razie powodzenia zwraca 0.

## data_pack_file

Legger en fil i pluginens egen datapakke, som lastes etter verdenens pakker og pluginens `data`-mappe. Den kan legge til i alle registre og tagger i alle navnerom, og endre det spillet har. Pakken lages på nytt hver gang pluginen lastes, så gi alle filene hver gang. Mens serveren kjører, kan pluginen bare lastes på nytt hvis den gir de samme filene. `bad_argument` hvis banen eller JSON-en er feil, med grunnen i `last_error`. `denied` uten rettigheten `console` for det som kan kjøre kommandoer: `function`, `structure`, `worldgen`, `trial_spawner` og tagger for funksjoner. Hvis pakken ikke kan leses når serveren starter, slår serveren av pluginen og starter uten den.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.31 | global, tylko w fazie wczytywania | `registries` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Filens bane i pakken, som `data/my_plugin/enchantment/zap.json`. En overlay-mappe kan stå foran `data`, og `pack.mcmeta` er også en fil. |
| `contents` | `bytes` | Innholdet i filen, høyst 16 MiB. |

W razie powodzenia zwraca 0.

## data_pack_read

Leser JSON-filene i en mappe i datapakkene som lastes, før verdenen gjør det: Minecrafts egen pakke, verdenens, og dem fra pluginene som er lastet før denne. Det denne pluginen gir, er ikke der ennå. `bad_argument` hvis det ikke er en mappe en pakke kan ha.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.31 | global, tylko w fazie wczytywania | `registries` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `folder` | `str` | Mappen i hvert navnerom, som `tags/item` eller `enchantment`. Mappene i den teller også. |

Wynik: `bytes`. En NBT-compound med en liste for hver fils ID: filen slik hver pakke har den, som en byte-array, den laveste pakkens først.
