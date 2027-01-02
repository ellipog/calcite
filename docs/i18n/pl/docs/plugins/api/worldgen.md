---
title: Generowanie świata
description: Generuj teren, ustawiając bloki, mapy wysokości, byty i byty blokowe podczas tworzenia chunka.
---

# Generowanie świata

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Sekcje, mapy wysokości, byty i byty blokowe dostępne na danym etapie generowania chunka w kontekście generowania świata.

## worldgen_stage

Chunk i etap przetwarzane w bieżącym wywołaniu generatora świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layout:StageInfo`](types.md#stageinfo). Etap.

## worldgen_seed

Ziarno bieżącego etapu generowania chunka, wyznaczone na podstawie ziarna świata, identyfikatora wtyczki, chunka i etapu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

Wynik: `u64`. Ziarno.

## worldgen_section_read

Sekcja generowanego chunka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `section_y` | `i32` | Indeks sekcji na osi Y. |

Wynik: [`layout:ChunkSection`](types.md#chunksection). Sekcja w stanie po poprzednich etapach.

## worldgen_section_write

Zastępuje sekcję generowanego chunka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `section_y` | `i32` | Indeks sekcji na osi Y. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Nowa zawartość. |

W razie powodzenia zwraca 0.

## worldgen_heightmap_write

Zastępuje jedną z map wysokości chunka. Przydaje się generatorom, które znają już wysokości terenu. W etapach `complete` i `initial_mobs` zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Mapa wysokości. |
| `heights` | `bytes` | 256 wysokości typu `i32` w formacie little-endian, pod indeksami wyznaczanymi przez `z * 16 + x`. |

W razie powodzenia zwraca 0.

## worldgen_add_entity

Dodaje byt do generowanego chunka. Niedostępne dla zgłoszenia `worldgen_generator` w `structure_starts` i `biomes`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Typ bytu. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w obrębie chunka. W `features` zgłoszenie `worldgen_generator` może też użyć ośmiu sąsiednich chunków. |
| `nbt` | `bytes` | Dodatkowe dane NBT bytu. Pole może być puste. |

W razie powodzenia zwraca 0.

## worldgen_add_block_entity

Dodaje byt blokowy do generowanego chunka. Niedostępne w `initial_mobs`, a dla zgłoszenia `worldgen_generator` także w `structure_starts` i `biomes`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w obrębie chunka. W `features` zgłoszenie `worldgen_generator` może też użyć ośmiu sąsiednich chunków. |
| `nbt` | `bytes` | Dane NBT bytu blokowego. |

W razie powodzenia zwraca 0.

## worldgen_density

Oblicza w pozycji bloku wartość funkcji gęstości z podstawowej wersji gry lub z paczki danych. Korzysta z próbnika zainicjowanego ziarnem generowanego wymiaru i nie przesuwa strumienia liczb losowych bieżącego etapu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | Funkcja gęstości. |
| `x` | `i32` | Współrzędna X bloku. |
| `y` | `i32` | Współrzędna Y bloku. |
| `z` | `i32` | Współrzędna Z bloku. |

Wynik: `f64`. Gęstość.

## worldgen_sections_read

W jednym wywołaniu odczytuje wszystkie sekcje chunka na bieżącym etapie, uwzględniając oczekujące zapisy z tego etapu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Kolejne rekordy `ChunkSection` w formacie little-endian, od najniższej do najwyższej sekcji świata.

## worldgen_sections_write

W jednym wywołaniu przygotowuje zastąpienie wszystkich sekcji. Nieprawidłowy rekord pozostawia wszystkie oczekujące zapisy bez zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `sections` | `bytes` | Dokładnie `height / 16` kolejnych rekordów `ChunkSection` w formacie little-endian, począwszy od najniższej sekcji. |

W razie powodzenia zwraca 0.

## worldgen_claim

Pozwala opakować lub zastąpić wybrane etapy generowania chunka w danym wymiarze. Ustalanie punktu startowego, wyszukiwanie struktur i biomów oraz wysokości bazowe można tylko zastąpić. Jeśli maska opakowania zawiera którąkolwiek z tych operacji, funkcja zwraca `bad_argument`. Aby objąć cały generator we wszystkich wymiarach, użyj tej samej maski i pozostaw cel pusty lub podaj `*`. Zgłoszenie obsługi generowania świata w starszym formacie obejmuje tylko teren. `complete` wymaga `complete_worldgen`, trybu zastępowania, konkretnego wymiaru i maski 512 bez innych bitów. Zgłoszenia innych etapów chunka dla tego wymiaru, w tym z `*`, oraz typów elementów terenu powodują `conflict`. Miejsce odradzania (128) i wyszukiwanie struktur (256) można zgłosić obok, każde osobnym zgłoszeniem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, tylko w fazie wczytywania | `providers` | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Identyfikator wymiaru. Pusta wartość lub `*` oznacza wszystkie wymiary. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Opakowanie lub zastąpienie. |
| `priority` | `i32` | Spośród dostawców opakowujących mechanizm gry jako pierwszy działa ten o najwyższym priorytecie. Spośród zastępujących go serwer wybiera tego o najwyższym priorytecie. |
| `stages` | `u32` | Po jednym bicie na każdy etap `WorldgenStage`, bit 7 dla punktu startowego, bit 8 dla wyszukiwania struktur, bit 10 dla wysokości bazowych i bit 12 dla wyszukiwania biomów. Bit 4 nie oznacza osobnego etapu. Maska zerowa i nieznane bity są niedozwolone. Ponowne zgłoszenie przez tę wtyczkę obsługi tego samego etapu lub operacji dla tego samego celu powoduje konflikt. |

Wynik: [`handle:provider`](README.md#handles). Zgłoszenie obsługi.

## worldgen_raw_seed

Niezmienione ziarno generowanego świata. Standardowe wymiary gry mają wspólne ziarno świata, a światy dynamiczne korzystają z własnych skonfigurowanych ziaren. W odróżnieniu od `worldgen_seed` ta wartość nie zależy od wtyczki, chunka ani etapu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

Wynik: `i64`. Ziarno świata jako 64-bitowa liczba całkowita ze znakiem.

## worldgen_random_next

Zwraca kolejne bity z generatora liczb losowych używanego przy umieszczaniu elementu świata, zgodnie z `BitRandomSource.next`. Generowanie kolejnych elementów korzysta z tego samego generatora od miejsca, w którym zakończyło się bieżące wywołanie. Funkcja jest dostępna tylko podczas wywołania dostawcy `feature`. W pozostałych przypadkach zwraca `wrong_phase`. Zwraca `bad_argument` dla liczby bitów spoza zakresu od 1 do 32.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | brak | `feature_types` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `bits` | `u32` | Liczba bitów od 1 do 32. |

Wynik: `i32`. Bity jako liczba od 0 wzwyż, a przy 32 bitach jako dowolna wartość typu `i32`.

## worldgen_height

Odpowiednik `getHeight` w miejscu umieszczania elementu świata. Zwraca współrzędną Y tuż nad najwyższym blokiem uwzględnianym przez mapę wysokości w danej kolumnie lub najniższe Y świata, jeśli mapa nie uwzględnia żadnego bloku. Funkcja jest dostępna tylko podczas wywołania dostawcy `feature`. W pozostałych przypadkach zwraca `wrong_phase`. Zwraca `bad_argument` dla nieistniejącej mapy wysokości oraz `out_of_region` poza obszarem, w którym element może zapisywać bloki. Obszar ten ma wymiary 3 na 3 chunki i jest wyśrodkowany na dekorowanym chunku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | brak | `feature_types` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `heightmap` | `u32` | Numer mapy wysokości w `Heightmap.Types`. Wartości to 0 `WORLD_SURFACE_WG`, 1 `WORLD_SURFACE`, 2 `OCEAN_FLOOR_WG`, 3 `OCEAN_FLOOR`, 4 `MOTION_BLOCKING` i 5 `MOTION_BLOCKING_NO_LEAVES`. Obie mapy z końcówką `_WG` odzwierciedlają stan po wygenerowaniu terenu. |
| `x` | `i32` | Współrzędna X. |
| `z` | `i32` | Współrzędna Z. |

Wynik: `i32`. Wysokość.

## worldgen_blocks_read

Zwraca stany bloków w prostopadłościennym obszarze, w którym umieszczany jest element świata, z uwzględnieniem zmian wprowadzonych już przez ten element. Funkcja jest dostępna tylko podczas wywołania dostawcy `feature`. W pozostałych przypadkach zwraca `wrong_phase`. Zwraca `bad_argument`, jeśli drugi narożnik obszaru leży poniżej pierwszego lub którykolwiek bok ma więcej niż 33 bloki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | brak | `feature_types` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `x0` | `i32` | Współrzędna X dolnego narożnika. |
| `y0` | `i32` | Współrzędna Y dolnego narożnika. |
| `z0` | `i32` | Współrzędna Z dolnego narożnika. |
| `x1` | `i32` | Współrzędna X górnego narożnika, który należy do obszaru. |
| `y1` | `i32` | Współrzędna Y górnego narożnika. |
| `z1` | `i32` | Współrzędna Z górnego narożnika. |

Wynik: `bytes`. Jeden stan typu `u32` w formacie little-endian na blok, w kolejności według Y, potem Z, a następnie X. Maksymalna wartość typu `u32` oznacza miejsce, w którym element nie może zapisywać bloków zgodnie z `ensureCanWrite`, lub pozycję poza światem.

## worldgen_blocks_write

Zapisuje stany bloków w miejscu umieszczania elementu świata bezpośrednio w sekcjach, tak jak przy generowaniu rud za pomocą `BulkSectionAccess`. Nie zmienia map wysokości, nie aktualizuje kształtów sąsiednich bloków ani nie tworzy bytów blokowych. Funkcja jest dostępna tylko podczas wywołania dostawcy `feature`. W pozostałych przypadkach zwraca `wrong_phase`. Zwraca `bad_argument` dla nieistniejącego stanu, `bad_layout` dla niepełnego wiersza oraz `out_of_region` dla pozycji poza zasięgiem zapisu elementu lub poza światem. W razie błędu nie zapisuje żadnego bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | brak | `feature_types` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `blocks` | `bytes` | Jeden wiersz na blok. Najpierw współrzędne X, Y i Z typu `i32` w formacie little-endian, następnie stan typu `u32`. |

W razie powodzenia zwraca 0.

## worldgen_config_offer

Proponuje konfigurację tej wtyczki dla wymiaru, który wtyczka generuje. Świat zachowuje konfigurację, z którą wtyczka po raz pierwszy wygeneruje część tego wymiaru, i używa jej dalej bez względu na późniejsze propozycje. Wywołaj tę funkcję dla każdego wymiaru albo podaj `*` dla tych, których nie wymieniasz. Druga propozycja dla tego samego wymiaru zastępuje pierwszą. Pusta konfiguracja nie jest zachowywana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, tylko w fazie wczytywania | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `dimension` | `str` | Identyfikator wymiaru. Pusta wartość lub `*` oznacza wszystkie wymiary bez własnej propozycji. |
| `config` | `bytes` | Do 64 KiB w dowolnym formacie, z tymi samymi bajtami dla tych samych ustawień. Większa zwraca `bad_argument`. |

Wynik: `bytes`. Konfiguracja, którą świat zachowuje dla tego wymiaru, albo zaproponowana, jeśli nie ma żadnej. Dla `*` zawsze jest to zaproponowana, bo każdy wymiar może mieć inną.

## worldgen_config

Konfiguracja tej wtyczki dla generowanego świata: zachowana przez świat albo, jeśli nie ma żadnej, zaproponowana przez `worldgen_config_offer`. Odczytuj ją w każdym wywołaniu generowania świata, zamiast przechowywać ją od wczytania, bo każdy wymiar może mieć inną.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Konfiguracja, pusta, jeśli nie ma żadnej.

## worldgen_generator

Zgłasza obsługę wybranych etapów przez kompletny generator. Podstawowa wersja gry nigdy ich nie generuje, więc `provider_call_vanilla` zwraca tam `unsupported`. Opakowania innych wtyczek działają wokół wyniku generatora. Jeśli generator zawiedzie lub zostanie wyłączony, nowe chunki w wymiarze czekają, a jego miejsca nie zajmuje ani podstawowa wersja gry, ani inna wtyczka. Ustawienia generatora podaj przez `worldgen_config_offer`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 621 | 1.190 | global, tylko w fazie wczytywania | `providers` | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Identyfikator wymiaru. Pusta wartość lub `*` oznacza wszystkie wymiary. |
| `priority` | `i32` | Spośród zastępujących dostawców wygrywa ten o wyższym priorytecie. |
| `stages` | `u32` | Ta sama maska co w `worldgen_claim`, z co najmniej jednym etapem chunka. |

Wynik: [`handle:provider`](README.md#handles). Zgłoszenie obsługi.

## worldgen_block_get

Blok generowanego chunka, z uwzględnieniem sekcji i bloków zapisanych w tym wywołaniu. W `features` można też czytać osiem sąsiednich chunków w stanie z początku wywołania. Ich teren i jaskinie są zawsze gotowe, ale ich własnych elementów terenu może jeszcze nie być. Po `provider_call_vanilla` odczyty zwracają wynik podstawowej wersji gry.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok. |

Wynik: `u32`. Identyfikator stanu bloku.

## worldgen_block_set

Ustawia blok w dekorowanym chunku lub w jednym z ośmiu sąsiednich, tylko w `features`. Bloki są ustawiane po sekcjach z tego wywołania, w kolejności zapisu. Zapisanie całej sekcji usuwa bloki ustawione w niej wcześniej.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok. |
| `state` | `u32` | Identyfikator stanu bloku. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Sposób zastosowania zmiany, zwykle `clients`. |

W razie powodzenia zwraca 0.

## worldgen_section_read_at

Cała sekcja, odczytana tak, jak `worldgen_block_get` czyta bloki. W `features` można też czytać osiem sąsiednich chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `section_y` | `i32` | Indeks sekcji na osi Y. |
| `chunk_z` | `i32` | Współrzędna Z chunka. |

Wynik: [`layout:ChunkSection`](types.md#chunksection). Sekcja.

## worldgen_schedule_tick

Planuje tick bloku lub płynu, który wykona się po wczytaniu chunka w świecie. Działa w `terrain`, `surface_and_carvers`, `carvers` i `features`. Tylko `features` sięga ośmiu sąsiednich chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok. |
| `target` | [`handle:registry_entry`](README.md#handles) | Blok lub płyn, którego dotyczy tick. Tick przepada, jeśli w chwili wykonania jest tam coś innego. |
| `priority` | `i32` | Priorytet ticku z podstawowej wersji gry, od -3 (pierwszy) do 3 (ostatni). Zero dla płynów. |

W razie powodzenia zwraca 0.

## worldgen_place_feature

Umieszcza rozmieszczony element terenu albo, jeśli nie ma takiego o tym identyfikatorze, zwykły element terenu, tylko w `features`. Dzieje się to po zakończeniu wywołania, w kolejności razem z ustawianymi blokami, więc późniejsze odczyty w wywołaniu go nie widzą. Zwraca `not_found`, jeśli paczki danych nie mają żadnego z nich. `budget_exceeded`, gdy jeden etap chunka ma już 256 elementów terenu i szablonów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | Identyfikator elementu terenu. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Punkt początkowy, w chunku lub w jednym z ośmiu sąsiednich. |
| `seed` | `i64` | Ziarno jego liczb losowych. |

W razie powodzenia zwraca 0.

## worldgen_place_template

Umieszcza szablon struktury, tylko w `features`, po zakończeniu wywołania i w kolejności razem z ustawianymi blokami. Bloki poza chunkiem i ośmioma sąsiednimi są pomijane, więc większy szablon umieszczaj z każdego chunka, do którego sięga. Brak szablonu powoduje ostrzeżenie w logu. `budget_exceeded`, gdy jeden etap chunka ma już 256 elementów terenu i szablonów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | Identyfikator szablonu. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Róg szablonu, do 512 bloków od chunka. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Odbicie wykonywane najpierw. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Obrót po odbiciu. |
| `integrity` | `f32` | Część bloków, która zostaje, od 0 do 1. |
| `seed` | `i64` | Ziarno jego liczb losowych. |
| `entities` | `bool` | Czy dodać byty z szablonu. |

W razie powodzenia zwraca 0.

## worldgen_place_vanilla

Wykonuje części pracy podstawowej wersji gry na wyniku wywołania. `structures` i `features` działają w `features`, w kolejności razem z ustawianymi blokami. `carvers` działa w `surface_and_carvers` i nic nie robi, gdy wtyczka zgłosiła obsługę etapu `carvers`. Inne kombinacje zwracają `wrong_phase`. Część zlecona już wcześniej w tym wywołaniu lub wykonana przez `provider_call_vanilla` zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | Co wykonać. |

W razie powodzenia zwraca 0.

## worldgen_start_structure

Zleca rozpoczęcie struktury w chunku, tylko w `structure_starts`. Podstawowa wersja gry rozkłada jej części na wysokościach z `base_height`, jeśli wtyczka zgłosiła ich obsługę. Struktura, która już się tam zaczyna lub się nie mieści, jest pomijana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | Struktura. |
| `any_biome` | `bool` | Czy pominąć sprawdzanie biomu struktury. |

W razie powodzenia zwraca 0.

## worldgen_biome_at

Biom, który standardowy generator wymiaru ma w miejscu bloku, w dowolnym punkcie świata. Nie obejmuje własnych biomów wtyczek. Używa ustawień wymiaru z paczek danych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok. |

Wynik: `u32`. Identyfikator biomu w czasie działania, jak w `ChunkSection`.

## worldgen_climate

Klimat, który standardowy generator wymiaru ma w miejscu bloku, w dowolnym punkcie świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok. |

Wynik: [`layout:ClimatePoint`](types.md#climatepoint). Klimat.

## worldgen_height_at

Wysokość podstawowego terenu gry w kolumnie, w dowolnym punkcie świata, przed regułami powierzchni, jaskiniami i elementami terenu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `x` | `i32` | Współrzędna X bloku. |
| `z` | `i32` | Współrzędna Z bloku. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Mapa wysokości. |

Wynik: `i32`. Współrzędna Y nad najwyższym uwzględnianym blokiem.

## worldgen_column_read

Bloki podstawowego terenu gry w kolumnie, w dowolnym punkcie świata, przed regułami powierzchni, jaskiniami i elementami terenu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `x` | `i32` | Współrzędna X bloku. |
| `z` | `i32` | Współrzędna Z bloku. |

Wynik: `bytes`. Po jednym identyfikatorze stanu bloku na blok jako `u32` w formacie little-endian, od najniższego Y świata w górę.

## worldgen_sea_level

Poziom morza w standardowym generatorze wymiaru.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

Wynik: `i32`. Współrzędna Y.

## worldgen_data_write

Zachowuje dane tej wtyczki z generowanym chunkiem. Późniejsze etapy odczytują je funkcją `worldgen_data_read`. Gdy chunk jest już w świecie, jeszcze przed jego zdarzeniem `chunk_load`, są to zapisane dane chunka, które `data_read` znajduje pod tym samym kluczem. Niedostępne w `structure_starts`, `biomes` i `complete`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `key` | `str` | Klucz, jak w `data_write`. Ponowny zapis zastępuje dane. |
| `value` | `bytes` | Tag złożony NBT bez nazwy, do 65536 bajtów i 508 poziomów zagnieżdżenia. |

W razie powodzenia zwraca 0.

## worldgen_data_read

Odczytuje dane, które wcześniejszy etap lub to wywołanie zachowały z chunkiem. W `features` można też czytać osiem sąsiednich chunków. Zwraca `not_found`, jeśli danych nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunka. |
| `key` | `str` | Klucz. |

Wynik: `bytes`. Tag złożony NBT.

## worldgen_cache_get

Bajty, które dowolny wątek roboczy generatora zachował funkcją `worldgen_cache_put` dla tego zgłoszenia i świata. Zwraca `not_found` dla klucza, którego nigdy nie zachowano lub który usunięto, aby zwolnić miejsce, więc zawsze bądź gotów obliczyć wartość ponownie. Oblicza ją pierwsze wywołanie, które nie znajdzie klucza. Inne, które o niego pytają, czekają, aż zostanie zachowany lub aż tamto wywołanie się skończy. Wywołania punktu odrodzenia i wyszukiwania nie czekają.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `key` | `bytes` | Klucz, od 1 do 64 bajtów. |

Wynik: `bytes`. Bajty.

## worldgen_cache_put

Udostępnia bajty wszystkim wątkom roboczym generatora dla tego zgłoszenia i świata, dopóki nie zostaną usunięte, aby zwolnić miejsce, lub serwer się nie zatrzyma. Bajty mogą zależeć tylko od klucza, ziarna i ustawień, w przeciwnym razie chunki będą się różnić między uruchomieniami. Jeśli klucz jest już zachowany, zostają pierwsze bajty. Zwraca `unsupported` tam, gdzie niczego nie można udostępnić.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.190 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `key` | `bytes` | Klucz, od 1 do 64 bajtów. |
| `value` | `bytes` | Do 16777216 bajtów. |

W razie powodzenia zwraca 0.
