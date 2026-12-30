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

Dodaje byt do generowanego chunka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Typ bytu. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w obrębie chunka. |
| `nbt` | `bytes` | Dodatkowe dane NBT bytu. Pole może być puste. |

W razie powodzenia zwraca 0.

## worldgen_add_block_entity

Dodaje byt blokowy do generowanego chunka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | brak | `worldgen` | odporne na zmiany wersji |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w obrębie chunka. |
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

Pozwala opakować lub zastąpić wybrane etapy generowania chunka w danym wymiarze. Ustalanie punktu startowego i wyszukiwanie struktur można tylko zastąpić. Jeśli maska opakowania zawiera którąkolwiek z tych operacji, funkcja zwraca `bad_argument`. Aby objąć cały generator we wszystkich wymiarach, użyj tej samej maski i pozostaw cel pusty lub podaj `*`. Zgłoszenie obsługi generowania świata w starszym formacie obejmuje tylko teren. `complete` wymaga `complete_worldgen`, trybu zastępowania, konkretnego wymiaru i maski 512 bez innych bitów. Zgłoszenia innych etapów chunka dla tego wymiaru, w tym z `*`, oraz typów elementów terenu powodują `conflict`. Miejsce odradzania (128) i wyszukiwanie struktur (256) można zgłosić obok, każde osobnym zgłoszeniem.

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
| `stages` | `u32` | Po jednym bicie na każdy etap `WorldgenStage`, bit 7 dla punktu startowego i bit 8 dla wyszukiwania struktur. Bit 4 nie oznacza osobnego etapu. Maska zerowa i nieznane bity są niedozwolone. Ponowne zgłoszenie przez tę wtyczkę obsługi tego samego etapu lub operacji dla tego samego celu powoduje konflikt. |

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
