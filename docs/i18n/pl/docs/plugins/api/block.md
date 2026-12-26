---
title: Bloki i chunki
description: Odczytuj i ustawiaj bloki pojedynczo lub zbiorczo, modyfikuj byty blokowe, takie jak skrzynie, i niszcz bloki tak jak gracz.
---

# Bloki i chunki

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Stany bloków odczytywane i ustawiane pojedynczo lub zbiorczo w prostopadłościennych obszarach i sekcjach chunków oraz dane NBT bytów blokowych.

## block_get

Stan bloku w danej pozycji według stanu świata w chwili wywołania. W `mob_ai` odczyt w fazie `sense` zwraca stan sprzed ruchu jakiegokolwiek bytu w tym ticku, a w fazie `act` stan z początku tury moba, z uwzględnieniem zmian z wcześniejszych tur. W `goal` liczy się stan w danym momencie tury moba, a w `combat` stan w chwili trafienia. Zmiany z `block_set` i `blocks_write` są widoczne dopiero po zakończeniu kroku, w którym wywołano te funkcje. Powyżej i poniżej granic świata wynikiem jest `minecraft:void_air`, tak jak w podstawowej wersji gry. Funkcja zwraca `out_of_region` dla innego świata lub pozycji poza regionem wywołania, `not_found`, jeśli chunk nie jest w pełni wczytany, oraz `wrong_phase` w wywołaniu dostawcy uprawnień.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |

Wynik: `u32`. ID stanu bloku w bieżącej sesji serwera.

## block_set

Ustawia stan bloku w danej pozycji tak jak funkcja `setBlock` w podstawowej wersji gry z uwzględnieniem `flags`. Zmiana następuje po zakończeniu kroku, w którym wykonano wywołanie, i tylko w razie jego powodzenia. Zwrócenie błędu, awaria lub przekroczenie limitu czasu pozostawia bloki bez zmian. Serwer stosuje zmiany w kolejności wywołań w danym kroku. Ani samo wywołanie, ani kolejne funkcje obsługi w tym kroku nie odczytają jeszcze nowych stanów. Funkcja zwraca `out_of_region` dla innego świata lub pozycji poza regionem wywołania, `bad_argument` dla pozycji powyżej lub poniżej granic świata, nieprawidłowego stanu lub nieznanej flagi, `not_found`, jeśli chunk nie jest w pełni wczytany, `budget_exceeded` po przekroczeniu 32,768 bloków w jednym wywołaniu, wliczając wywołane usługi, oraz `wrong_phase` w wywołaniu `mob_ai`, `combat`, `block_rules` lub dostawcy uprawnień. Jeśli inna wtyczka zabrania zmiany na danym obszarze (`world_guards_set`), blok pozostaje bez zmian.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `state` | `u32` | ID stanu bloku w bieżącej sesji serwera. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Sposób zastosowania zmiany. |

W razie powodzenia zwraca 0.

## blocks_read

Odczytuje w jednym wywołaniu stany wszystkich bloków w prostopadłościanie, każdy tak jak `block_get`. Prostopadłościan może zawierać maksymalnie 4,096 bloków. Tyle mieści sześcian o wymiarach 16 × 16 × 16. Jeśli jest większy lub granice na którejś osi podano w odwrotnej kolejności, funkcja zwraca `bad_argument`. Zwraca `out_of_region` dla innego świata lub gdy którykolwiek chunk przecinający prostopadłościan leży poza regionem wywołania, `not_found` bez odczytu jakichkolwiek danych, gdy choć jeden chunk nie jest w pełni wczytany, oraz `wrong_phase` w wywołaniu dostawcy uprawnień.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Prostopadłościan w tym regionie. |

Wynik: `bytes`. Jeden stan na blok, zapisany jako `u32` w formacie little-endian, w kolejności Y, następnie Z, a na końcu X.

## blocks_write

Ustawia w jednym wywołaniu stany wszystkich bloków w prostopadłościanie, każdy tak jak `block_set`, w kolejności Y, następnie Z, a na końcu X. Tak jak w `blocks_read` prostopadłościan może zawierać maksymalnie 4,096 bloków. Jeśli jest większy, granice na którejś osi podano w odwrotnej kolejności lub na stan bloku nie przypadają dokładnie 4 bajty, funkcja zwraca `bad_argument`. Jeśli `block_set` odrzuca zmianę choćby jednego bloku, serwer odrzuca cały prostopadłościan i niczego nie zmienia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Prostopadłościan w tym regionie. |
| `states` | `bytes` | Jeden stan na blok, zapisany jako `u32` w formacie little-endian, w kolejności Y, następnie Z, a na końcu X. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Sposób zastosowania zmian. |

W razie powodzenia zwraca 0.

## block_entity_nbt_read

Dane NBT bytu blokowego w postaci wyświetlanej przez `/data get block`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |

Wynik: `bytes`. Złożony znacznik NBT.

## block_entity_nbt_merge

Scala dane NBT z danymi bytu blokowego tak jak `/data merge block` i synchronizuje wynik z klientami. Bez uprawnienia `console` zwraca `denied` dla bloków poleceń, pulpitów, tabliczek, wiszących tabliczek, spawnerów i spawnerów prób. W podstawowej wersji gry tylko operatorzy mogą ustawiać ich dane. Po przekroczeniu 1 MiB zwraca `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `nbt` | `bytes` | Złożony znacznik NBT do scalenia. |

W razie powodzenia zwraca 0.

## chunk_section_read

Stany bloków i biomy całej sekcji chunku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku w tym regionie. |
| `section_y` | `i32` | Indeks Y sekcji. |
| `chunk_z` | `i32` | Współrzędna Z chunku w tym regionie. |

Wynik: [`layout:ChunkSection`](types.md#chunksection). Sekcja.

## chunk_section_write

Zastępuje stany bloków i biomy w całej sekcji chunku, ponownie oblicza jej oświetlenie i ponownie wysyła ją klientom.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku w tym regionie. |
| `section_y` | `i32` | Indeks Y sekcji. |
| `chunk_z` | `i32` | Współrzędna Z chunku w tym regionie. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | Nowa zawartość. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Sposób zastosowania zmiany. |

W razie powodzenia zwraca 0.

## chunk_at

Wskazuje chunk na podstawie współrzędnych w siatce chunków. Umożliwia dostęp do danych i zadań tego chunku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku w tym regionie. |
| `chunk_z` | `i32` | Współrzędna Z chunku w tym regionie. |

Wynik: [`handle:chunk`](README.md#handles). Chunk.

## chunk_nbt_read

Zawartość chunku w formacie pliku Anvil, zapisana w buforze tymczasowym jako nieskompresowane dane NBT.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Chunk w tym regionie. |

Wynik: [`handle:scratch`](README.md#handles). Bufor zawierający złożony znacznik NBT.

## container_set_loot_table

Ustawia tabelę łupów i ziarno losowania dla wczytanego bloku pojemnika w tym regionie bez natychmiastowego losowania łupów. Po udanym wywołaniu serwer stosuje zmianę danych bytu blokowego w kolejności zapisu bloków, zastępując przedmioty przechowywane w pojemniku. Łupy są losowane jak zwykle przy pierwszym dostępie. W tym samym wywołaniu można wcześniej umieścić pojemnik za pomocą block_set.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, do którego należy ten region. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja bloku pojemnika, w którym można wylosować łupy. |
| `table` | `str` | ID zasobu tabeli łupów. Pominięcie przestrzeni nazw oznacza minecraft. |
| `seed` | `i64` | Ziarno losowania lub zero, aby użyć standardowego źródła losowości. |

W razie powodzenia zwraca 0.

## try_break_as_player

Dodaje do kolejki wydobycie jednego bloku w późniejszym ticku. Najpierw zasubskrybuj zdarzenia `player_mined` i `player_break_result`. Ostatnie udane wydobycie bloku bezpośrednio przez gracza w trybie przetrwania pozwala składać żądania przez maksymalnie 200 ticków. Przed wydobyciem serwer ponownie sprawdza bieżący stan gracza, świat, region, zasięg, blok i narzędzie. Po odrzuceniu żądania blok nigdy nie zostaje wydobyty. Z uprawnieniem `mine_from_origin` można też wskazać cel poza zwykłym zasięgiem, jeśli znajduje się w odległości najwyżej 16 bloków od miejsca pierwotnego wydobycia, mierzonej w trzech wymiarach, lub w granicach odległości ustawionej dla wtyczki przez operatora. Wydobycie kolejnych bloków nie przesuwa środka tego obszaru ani nie odnawia limitu czasu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, który wydobył pierwotny blok. |
| `world` | [`handle:world`](README.md#handles) | Świat tego gracza. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja docelowa w tym regionie. |
| `expected` | `u32` | Dokładny stan bloku oczekiwany w miejscu docelowym w czasie działania serwera. |
| `origin` | `i64` | Pierwotna operacja ze zdarzenia `player_mined` wywołanego bezpośrednio przez gracza. |

Wynik: `i64`. Numer żądania lokalny dla wtyczki. Tylko zdarzenie `player_break_result` potwierdza, czy blok został wydobyty.

## terrain_block_get

Odczytuje jeden blok z w pełni wczytanego chunka udostępnionego świata, także poza regionem, z którego pochodzi wywołanie. Jeśli chunk nie jest w pełni wczytany, funkcja zwraca pending. Nigdy nie wczytuje terenu. Współrzędne X i Z muszą mieścić się w granicach świata, a Y w zakresie wysokości budowania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat docelowy. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja bloku. |

Wynik: `u32`. Identyfikator stanu bloku w czasie działania serwera.

## blocks_transform

Wykonuje odbicie lustrzane prostopadłościanu ze stanami bloków, a następnie go obraca. Pozycje i stany zmieniają się tak jak przy umieszczaniu struktur w podstawowej wersji gry. Bloki wtyczki obracają się zgodnie ze swoimi definicjami lub pozostają bez zmian. Funkcja nie odczytuje ani nie zapisuje bloków w świecie. Bufor nie zawiera danych bytów blokowych ani samych bytów. Funkcja zwraca `wrong_phase` bez dostępu do aktywnego rejestru regionu oraz `bad_argument` w przypadku nieprawidłowego prostopadłościanu, długości bufora, ID stanu, odbicia lub obrotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Liczą się tylko wymiary z uwzględnieniem obu krańców. Limit wynosi 4,096 bloków. |
| `states` | `bytes` | Bajty z `blocks_read`, po jednej wartości `u32` w formacie little-endian na blok, w kolejności Y, Z, X. |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | Odbicie wykonywane w pierwszej kolejności. |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | Obrót po odbiciu. |

Wynik: `bytes`. Taki sam układ danych dla `blocks_write`, począwszy od nowego narożnika o najmniejszych współrzędnych. Ćwierć obrotu zamienia miejscami wymiary X i Z. Wymiar Y pozostaje bez zmian.

## break_blocks_as_player

Po bezpośrednim wykopaniu bloku przez gracza w trybie przetrwania dodaje do kolejki od 1 do 1024 różnych bloków w podanej kolejności. Zasubskrybuj zdarzenie `player_mined`. Serwer sprawdza całą listę przed dodaniem jej do kolejki, a następnie ponownie sprawdza każdy blok podczas wykonywania operacji. Niepowodzenie operacji nadrzędnej blokuje wszystkie operacje od niej zależne. Odpytuj `break_batch_result` zamiast czekać na `player_break_result`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz, który wykopał pierwszy blok. |
| `world` | [`handle:world`](README.md#handles) | Świat tego gracza. |
| `origin` | `i64` | Pierwotna operacja ze zdarzenia `player_mined` wywołanego bezpośrednio przez gracza. |
| `targets` | `bytes` | Kolejne 20-bajtowe rekordy w formacie little-endian z polami `x:i32`, `y:i32`, `z:i32`, `expected:u32` (dokładny stan w bieżącej sesji serwera) i `parent:u32`. Dla niezależnych bloków podaj zero. W pozostałych przypadkach podaj liczony od jednego indeks wcześniejszego bloku, który styka się z danym blokiem ścianą, krawędzią lub narożnikiem. |
| `reserve` | `i32` | Minimalna wytrzymałość, jaka ma pozostać narzędziu. Zero oznacza zwykłe zużycie. Wartości ujemne są niedozwolone. |

Wynik: `i64`. Identyfikator zlecenia dla tej instancji wtyczki. Dodanie do kolejki nie potwierdza wykopania bloku.

## break_batch_result

Od następnego ticku można odczytać kolejno do 64 gotowych wyników. Zwiększaj przesunięcie o liczbę zwróconych wyników aż do osiągnięcia łącznej liczby `count`. Identyfikatory zakończonych zleceń pozostają ważne przez 200 ticków. Dla identyfikatorów nieznanych, wygasłych, należących do innych wtyczek lub pochodzących sprzed przeładowania funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `ticket` | `i64` | Identyfikator zlecenia zwrócony przez `break_blocks_as_player`. |
| `offset` | `i32` | Indeks początkowy liczony od zera. Wartość spoza zakresu od 0 do `count` powoduje zwrócenie `bad_argument`. Jeśli indeks wskazuje na pierwszy niegotowy wynik lub dalej, strona jest pusta. |

Wynik: `bytes`. Bezimienny złożony znacznik NBT z polami `origin:Long`, `count:Int`, `offset:Int` i `results:List<Compound>`. Każdy wpis zawiera `pos:IntArray`, `op:Long` i `reason:String`. Powody są takie jak w `player_break_result`, z dodatkowymi wartościami `blocked` po niepowodzeniu operacji nadrzędnej i `tool_reserve` po osiągnięciu minimalnej wytrzymałości narzędzia.

## block_decay_leaves

Dodaje do kolejki naturalny tick dla nietrwałych liści o wartości parametru odległości równej 7. Obowiązują te same kontrole, limit zapisu i kolejność co w `block_set`. Powodzenie wywołania oznacza tylko przyjęcie żądania do kolejki. Podczas wykonywania serwer pomija pozycje, w których zmienił się stan bloku, bloki inne niż liście, liście z podparciem lub trwałe oraz pozycje objęte ochroną. Obowiązują zwykłe zasady obsługi ticków i wypadania przedmiotów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `state` | `u32` | Oczekiwane ID stanu bloku w bieżącej sesji serwera. |

W razie powodzenia zwraca 0.

## block_look

Biomet, lyset, redstone-signalene og klimaet til en blokk, og om en tilstand kunne stått der. Det er slik verdenen er mens kallet kjører, så det kallet selv gjorde med blokker er ikke med. Gir det `block_get` gir når den ikke kan lese blokken, og det gjelder over og under verdenen også.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.31 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden `stands` handler om. |

Wynik: [`layout:BlockLook`](types.md#blocklook). Hvordan blokken er.

## block_act

Gjør noe med en blokk slik spillet gjør det, når steget som gjorde kallet er ferdig, i tur og orden med blokkene kallet setter. Gir det samme som `block_set`, og `bad_argument` for noe annet enn det som står her. Uten `console` gir `data` `denied` for de samme blokkene som `block_entity_nbt_merge`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.31 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `break` knuser blokken med gjenstanden `tool`, som kan utelates, og lar væsken den holdt bli igjen: med det den slipper for verktøyet hvis `drop` er 1, partiklene og lyden hvis `effect` er det, og erfaringen hvis `experience` er det. `meal` bruker beinmel på siden `face`: 0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst. `tick`, `random_tick` og `fluid_tick` ticker den. `data` gir blokkentiteten alle dataene i `data` i stedet for dem den har. `event` viser nivåhendelsen `event` der, med `data` til den, eller med sangen på platen `record`. `biome` gir den biomet med registeroppføringen `biome`. `work` får den til å gjøre det den er til for, etter `what`: `ring` ringer med en klokke på siden `face`, `play` og `stop` starter og stopper platen i en platespiller, `eject` tar den ut, `bloom` får en sculk-katalysator til å spre `charge` med sculk, høyst 32000, fra stedet `at`, en int-array med x, y og z, `shriek` får en sculk-hyler til å varsle spilleren `by`, og `wobble` får en dekorert krukke til å vugge som når noe legges i, eller med `face` 1 som når ingenting gjør det. `by` er håndtaket til en enhet og kan utelates for en klokke. `lid` holder lokket på en kiste, en tønne eller en shulkerboks åpent hvis `open` er 1, som om én spiller til hadde den åpen, og slipper det hvis det er 0. `neighbor` sier fra til den om at blokken ved siden av, som var i tilstanden `state`, er endret. `place` lar den gjøre det den gjør når den settes i stedet for tilstanden `state`. `placed` lar den gjøre det den gjør når den er plassert med gjenstanden `item`, som kan utelates: sette den andre halvdelen av en seng eller en dør, eller la en forsterker se på inngangen sin. |

W razie powodzenia zwraca 0.

## block_drops

Hva en blokk ville sluppet hvis den ble knust, uten å knuse den. Det som er tilfeldig, trekkes på nytt hver gang. Gir det `block_get` gir når den ikke kan lese blokken, `budget_exceeded` for mer enn det er plass til, og `bad_argument` for en tilstand som ikke finnes.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.31 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `state` | `u32` | Tilstanden til blokken. |
| `how` | `bytes` | Et NBT-compound: `tool`, gjenstanden den knuses med, `entity`, håndtaket til den som knuser den, og `data`, dataene til blokkentiteten. Alle kan utelates, og da er dataene de som er der, hvis blokken er det. |

Wynik: `bytes`. Et NBT-compound der `items` er gjenstandene.

## block_outline

Omrisset av en blokktilstand, slik en spiller som ser på den, ser det. `block_facts` har det man kan støte mot.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | Tilstanden. |
| `x` | `i32` | X for blokken, som flytter noen planter. |
| `z` | `i32` | Z for blokken. |

Wynik: `bytes`. Det laveste og det høyeste hjørnet av hver av boksene i blokken, seks little-endian `f64` hver.

## block_update

Gjør det som å sette blokken som står der med `flags` ville gjort, uten å sette den, når steget som gjorde kallet er ferdig: Naboene får vite om endringen, spillere som har chunken får blokken, og uten `known_shape` finner blokkene rundt formen sin på nytt. Rett etter at `block_set` satte blokken, er det den som får flaggene, så den settes én gang med alle sammen, men blokken den erstatter gjør ikke det den ellers gjør når den blir borte. Gir det samme som `block_set`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.31 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen i denne regionen. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Hva som gjøres. |

W razie powodzenia zwraca 0.
