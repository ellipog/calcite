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

Ustawia stan bloku na podanej pozycji tak jak `setBlock` z `flags` w podstawowej wersji gry, na końcu kroku, w którym nastąpiło wywołanie, i tylko wtedy, gdy się ono powiedzie. Wywołanie, które zwróci błąd, ulegnie awarii lub przekroczy czas, niczego nie ustawia. Wywołania z jednego kroku ustawiają bloki w swojej kolejności, więc ani to wywołanie, ani kolejne funkcje obsługi w tym kroku nie odczytają jeszcze zmian. Zwraca `out_of_region` dla innego świata lub pozycji poza regionem wywołania, `bad_argument` dla pozycji nad światem lub pod nim, nieprawidłowego stanu albo nieznanej flagi, `not_found`, gdy chunk nie jest w pełni wczytany, `budget_exceeded` powyżej 32,768 bloków w jednym wywołaniu razem z jego usługami lub powyżej 262,144 w zakresie `server`, a także `wrong_phase` w wywołaniu `mob_ai`, `combat` lub `block_rules` albo wywołaniu dostawcy uprawnień. Jeśli zmianę blokuje obszar innej wtyczki (`world_guards_set`), blok pozostaje bez zmian.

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

Wykonuje odbicie lustrzane prostopadłościanu ze stanami bloków, a następnie go obraca. Pozycje i stany zmieniają się tak jak przy umieszczaniu struktur w podstawowej wersji gry, która nie zna odwracania do góry nogami. Przy takim odwróceniu stan zamienia górę z dołem, podłogę z sufitem oraz kierunki w górę i w dół, jeśli blok ma oba warianty. Pozostałe stany się nie zmieniają. Bloki wtyczki obracają się zgodnie ze swoimi definicjami lub pozostają bez zmian. Funkcja nie odczytuje ani nie zapisuje bloków w świecie. Bufor nie zawiera danych bytów blokowych ani samych bytów. Funkcja zwraca `wrong_phase` bez dostępu do aktywnego rejestru regionu oraz `bad_argument` w przypadku nieprawidłowego prostopadłościanu, długości bufora, ID stanu, odbicia lub obrotu.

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

Wynik: `bytes`. Taki sam układ danych dla `blocks_write`, począwszy od nowego narożnika o najmniejszych współrzędnych. Ćwierć obrotu zamienia miejscami wymiary X i Z. Długość wzdłuż osi Y pozostaje bez zmian.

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

## block_info

Opisuje stan bloku z podstawowej wersji gry lub z wtyczki, w tym blok, twardość, światło, płyn i palność. Funkcja nie wymaga świata, a wynik dla danego stanu nie zmienia się do końca pracy serwera. Zwraca `bad_argument` dla liczby, która nie jest stanem, oraz `wrong_phase` podczas ładowania, gdy nie ma jeszcze wszystkich bloków wtyczek, w wywołaniu zapisu świata oraz w `init` i `shutdown` dostawcy generowania świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |

Wynik: [`layout:BlockInfo`](types.md#blockinfo). Opis stanu bloku.

## block_shape

Zwraca prostopadłościany tworzące kształt stanu bloku, bez uwzględniania żadnego bytu i przed przesunięciem zależnym od pozycji. W świecie kształt może być inny. Kwiaty, bambus, spiczasty naciek i kilka innych bloków stoją nieco poza środkiem, kształt rusztowania i sypkiego śniegu zależy od tego, kto o niego pyta, a kształt otwartej shulkerowej skrzyni i bloku przesuwanego przez tłok od bytu blokowego. Funkcja zwraca `bad_argument` dla liczby, która nie jest stanem lub wartością `BlockShapeKind`, oraz `wrong_phase` w tych samych przypadkach co `block_info`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Rodzaj kształtu. |

Wynik: `bytes`. 48 bajtów na prostopadłościan. Najpierw współrzędne X, Y i Z narożnika o najmniejszych współrzędnych, a potem narożnika o największych, jako wartości `f64` w formacie little-endian, w blokach od narożnika bloku o najmniejszych współrzędnych. Dla pustego kształtu wynik jest pusty. Prostopadłościan może wystawać poza blok, tak jak kształt kolizji płotu.

## block_fluid_current

Oblicza, w którą stronę płynie płyn danego stanu w danym miejscu, na podstawie zastosowanych bloków w czterech sąsiednich kolumnach. Blok ustawiony wcześniej w tym samym wywołaniu się nie liczy. Wynik jest kierunkiem i nie mówi nic o sile popychania. Zwraca `bad_argument` dla błędnego stanu lub wysokości, `out_of_region` po przekroczeniu granicy regionu, `not_found`, gdy sąsiedni chunk nie jest wczytany lub jest właśnie wyładowywany, oraz `wrong_phase` w wywołaniu dostawcy lub podczas sprawdzania uprawnień.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Środek i czterej sąsiedzi muszą znajdować się we wczytanych chunkach tego regionu. |
| `state` | `u32` | Identyfikator stanu do sprawdzenia w środku. |

Wynik: [`layout:Vec3`](types.md#vec3). Wektor jednostkowy lub zerowy, jeśli blok jest suchy albo płyn stoi.

## block_poi

Punkt zainteresowania dla danego stanu bloku. Wywołanie ma takie same warunki dostępności jak `block_info` i nie odczytuje żadnego chunka. Zwraca `not_found` dla prawidłowego stanu bez punktu, `bad_argument` dla nieprawidłowego stanu i `wrong_phase` podczas ładowania lub bez dostępu do rejestrów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |

Wynik: `bytes`. Bezimienny związek NBT z polami `type` (ciąg znaków z przestrzenią nazw), `max_tickets` (Int, pojemność typu) i `valid_range` (Int, odległość w blokach, na jaką musi się zbliżyć mob). Późniejsze wersje mogą dodać klucze oraz typy, których nie znasz.

## chunk_structure_starts

Kopiuje w kolejności zapisu początki struktur z indeksu należące do w pełni załadowanego chunka. Pomija początki bez obwiedni części, nie podąża za odwołaniami ani nie ładuje chunków. Zwraca `not_found`, gdy chunk nie jest już w pełni załadowany, lub `budget_exceeded` po przekroczeniu 65536 bajtów, bez częściowego wyniku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | Chunk w tym regionie uzyskany z `chunk_at` lub bieżącego zdarzenia `chunk_load`. |

Wynik: `bytes`. Współrzędne X i Z chunka jako `i32` w porządku little-endian, a następnie początki aż do końca danych. Każdy początek i każda część zaczynają się od długości danych jako `u32`, bez uwzględniania samego pola długości. Początek zawiera długość identyfikatora w UTF-8 jako `u32`, liczbę odwołań jako `i32`, liczbę części jako `u32`, identyfikator i części w kolejności zapisu. Każda część zawiera długość nazwy typu w UTF-8 jako `u32`, obwiednię `BlockBox` wraz z granicami i nazwę typu, pustą dla nieznanego typu. Pomiń pozostałe bajty na końcu każdego rekordu.

## block_conditions

Odczytuje w pełni wczytany chunk bez wczytywania ani generowania terenu. Zwraca `bad_argument` poza zakresem wysokości budowania, `not_found` przy braku danych bloku, biomu lub klimatu, `out_of_region` poza regionem wywołującym oraz `conflict`, gdy wywołanie serwerowe widzi oczekującą zmianę bloku. Sprawdzanie uprawnień lub wywołanie `mob_ai` zwraca `wrong_phase`. Wywołania bez dostępu do światów zwracają `unsupported`. Nieprawidłowy uchwyt świata daje `stale_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat do odczytu. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja bloku w tym świecie. |

Wynik: [`layout:BlockConditions`](types.md#blockconditions). Warunki w miejscu tego bloku.

## block_traits

To, czego `block_info` nie mówi o stanie bloku: jego dźwięki, co jeszcze utrzymają jego ściany i jakiej reakcji blok oczekuje od tłoka. Nie odczytuje żadnego świata. Dźwięki pochodzą z paczek wczytanych przy uruchomieniu serwera. Zwraca `bad_argument` dla liczby, która nie jest stanem, oraz `wrong_phase` wtedy, gdy robi to `block_info`, i zanim zostaną wczytane paczki danych. Podparcie na ścianie wynika tylko z kształtu. Nadal obowiązują reguły umieszczania, takie jak `unstable_bottom_center`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |

Wynik: `bytes`. Nienazwany element NBT typu compound. `push` to reakcja, jakiej blok oczekuje od tłoka: `push_pull`, `push`, `popped`, `immoveable` lub `ignore_entity`. `BlockInfo.push` to, co tłok wtedy robi. `occludes` (Byte) ma wartość 1, jeśli blok może zasłaniać ściany sąsiednich bloków. `center` i `rigid` (Int) mają po jednym bicie dla każdej ściany, która utrzyma latarnię lub tory, z numeracją jak w `BlockInfo.sturdy`. `sounds` to jego zestaw dźwięków zapisany tak jak w paczce danych. `sound_set` to klucz tego zestawu, pomijany dla cichego zestawu gry. Późniejsze wersje mogą dodać klucze oraz nieznane ci reakcje.

## block_shape_at

Prostopadłościany kształtu stanu takie, jakie są na danej pozycji, bez uwzględniania żadnego bytu. Kwiaty i bambus stoją poza środkiem, shulkerowa skrzynia jest otwarta tak jak ta, która tam stoi, a blok przesuwany przez tłok jest tam, gdzie wskazuje jego byt blokowy. Można wypróbować dowolny stan bez względu na to, co tam stoi. Nigdy nie wczytuje chunka. Zwraca `bad_argument` dla stanu, rodzaju lub wysokości, które nie istnieją, `not_found`, gdy chunk nie jest w pełni wczytany albo jest właśnie usuwany z pamięci, `out_of_region` poza regionem wywołującym oraz `wrong_phase` podczas sprawdzania uprawnień lub w wywołaniu `mob_ai`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym świecie. |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera, np. z `block_get`. |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | Rodzaj kształtu. |

Wynik: `bytes`. Prostopadłościany w formacie `block_shape`, w blokach od narożnika bloku o najmniejszych współrzędnych. Dla pustego kształtu wynik jest pusty.

## block_ray

Co linia trafia w bloku na jednej pozycji, dokądkolwiek poza tym prowadzi. Bloki po drodze jej nie zatrzymują. Jeśli trafia w blok i jego płyn, zwraca oba trafienia, od najbliższego, a przy równej odległości najpierw blok. Nigdy nie wczytuje chunka. Zwraca `bad_argument` dla punktu lub wysokości poza światem, `conflict`, gdy czeka tam jeszcze zmiana bloku z tego wywołania serwerowego, a poza tym to samo co `block_shape_at`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Jedyny sprawdzany blok. |
| `from` | [`layout:Vec3`](types.md#vec3) | Początek linii. |
| `to` | [`layout:Vec3`](types.md#vec3) | Koniec linii. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Który kształt bloku się liczy. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Które płyny się liczą. |

Wynik: [`layouts:LiveRayHit`](types.md#liverayhit). Jeden `LiveRayHit` na trafienie. Gdy linia w nic nie trafi lub nie ma długości, lista jest pusta.

## block_signals

Sygnały redstone na danej pozycji. To, dokąd prowadzi przewód redstone, zależy od otaczających go bloków, więc każdy chunk w odległości do 3 bloków musi być w pełni wczytany i nie może być właśnie usuwany z pamięci, a w wywołaniu regionu musi także do niego należeć. W przeciwnym razie zwraca `not_found` lub `out_of_region`, nigdy domysł. Oczekujące zmiany z tego samego wywołania jeszcze się nie liczą. Zwraca `conflict`, jeśli `block_rules` wtyczki decyduje o mocy tego bloku lub bloku oddalonego o najwyżej 2 bloki, `unsupported` dla bloku, którego sygnału serwer nie zna, `bad_argument` dla wysokości poza światem oraz `wrong_phase` podczas sprawdzania uprawnień lub w wywołaniu `mob_ai`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym świecie. |

Wynik: [`layout:BlockSignals`](types.md#blocksignals). Sygnały po jego sześciu stronach.

## block_check

Czy stan bloku mógłby pozostać na danej pozycji i czy dusiłby tam kogoś. Niczego nie stawia. Każdy chunk w odległości do 1 bloku musi być w pełni wczytany, a w wywołaniu regionu także do niego należeć. Oczekujące zmiany z tego samego wywołania jeszcze się nie liczą. Zwraca `unsupported` dla bloku, którego reguły serwer nie zna, a poza tym to samo co `block_shape_at`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym świecie. |
| `state` | `u32` | ID wypróbowywanego stanu bloku nadane w czasie działania serwera. |

Wynik: `u32`. Bity `BlockCheck`.

## block_look

Biom, światło, sygnały czerwonego kamienia i klimat bloku oraz to, czy dany stan mógłby się tam utrzymać. Odpowiada stanowi świata w trakcie wywołania, więc nie uwzględnia zmian bloków dokonanych przez to wywołanie. Zwraca to samo co `block_get`, jeśli nie można odczytać bloku, także nad światem i pod nim.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `state` | `u32` | Stan, którego dotyczy `stands`. |

Wynik: [`layout:BlockLook`](types.md#blocklook). Właściwości tego miejsca.

## block_act

Wykonuje na bloku czynność tak, jak robi to gra, na końcu kroku, w którym nastąpiło wywołanie, w kolejności wspólnej z blokami ustawianymi przez wywołanie. Zwraca to samo co `block_set` oraz `bad_argument` dla wszystkiego, czego tu nie wymieniono. Bez `console` akcja `data` zwraca `denied` dla tych samych bloków co `block_entity_nbt_merge`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `act` | `bytes` | Złożony tag NBT, którego `act` określa czynność. `break` niszczy blok przedmiotem `tool`, który można pominąć, i zostawia zawarty w nim płyn: z łupami odpowiednimi dla narzędzia, jeśli `drop` ma wartość 1, z cząsteczkami i dźwiękiem, jeśli `effect` ma wartość 1, oraz z doświadczeniem, jeśli `experience` ma wartość 1. `drops` i `contents`, które można pominąć, to listy przedmiotów, które wypadają zamiast łupów i zawartości, dla wtyczki, która powiadomiła już o nich własne funkcje obsługi. `drop_data` i `contents_data` zawierają to, co dostaje każdy z nich, tak jak `drop_data` w `block_break`. Jeśli w chwili zniszczenia blok jest już inny albo zawiera coś innego, wszystkie cztery są ignorowane. `meal` używa mączki kostnej na ścianie `face`: 0 dół, 1 góra, 2 północ, 3 południe, 4 zachód, 5 wschód. `tick`, `random_tick` i `fluid_tick` wykonują odpowiedni tick. `data` nadaje bytowi blokowemu wszystkie dane z `data` zamiast obecnych. `event` pokazuje tam zdarzenie poziomu `event` z `data` albo z utworem z płyty `record`. `biome` nadaje mu biom o wpisie rejestru `biome`. `work` każe mu zrobić to, do czego służy, zależnie od `what`: `ring` uderza w dzwon od strony `face`, `play` i `stop` włączają i wyłączają płytę w szafie grającej, `eject` ją wysuwa, `bloom` każe sculkowemu katalizatorowi rozprzestrzenić `charge` sculku, najwyżej 32000, z miejsca `at`, czyli tablicy int z x, y i z, `shriek` każe wrzeszczącemu blokowi ostrzec gracza `by`, a `wobble` kołysze ozdobnym dzbanem tak, jak gdy coś do niego trafia, lub z `face` 1, jak gdy nic nie trafia. `by` to uchwyt bytu i można go pominąć dla dzwonu. `lid` trzyma otwarte wieko skrzyni, beczki lub skrzyni shulkera, jeśli `open` ma wartość 1, jakby otworzył je jeszcze jeden gracz, a przy 0 je puszcza. `neighbor` informuje blok, że zmienił się sąsiedni blok, który miał stan `state`. `place` każe mu zrobić to, co robi, gdy zastępuje stan `state`. `placed` każe mu zrobić to, co robi po postawieniu z przedmiotu `item`, który można pominąć: ustawić drugą połowę łóżka lub drzwi albo sprawdzić wejście przekaźnika. |

W razie powodzenia zwraca 0.

## block_drops

Co wypadłoby z bloku po zniszczeniu, bez jego niszczenia. Wartości losowe są za każdym razem losowane od nowa. Zwraca to samo co `block_get`, jeśli nie można odczytać bloku, `budget_exceeded`, jeśli wynik się nie mieści, oraz `bad_argument` dla nieprawidłowego stanu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `state` | `u32` | Stan bloku. |
| `how` | `bytes` | Złożony tag NBT: `tool`, czyli użyty przedmiot, `entity`, czyli uchwyt tego, kto niszczy blok, `data`, czyli dane bytu blokowego, i `contents`, 1, aby poznać też zawartość. Każde z nich można pominąć. Używane są wtedy dane z tego miejsca, jeśli blok tam jest. |

Wynik: `bytes`. Złożony tag NBT, którego `items` to przedmioty. Na życzenie `contents` to przedmioty, które wysypałby stojący tam pojemnik przy zniszczeniu, w kolejności i częściach, w jakich by wypadły. Pomijane dla każdego innego bloku, dla łupów jeszcze niewylosowanych i gdy w środku jest przedmiot przypisany do gracza.

## block_outline

Obrys stanu bloku widoczny dla patrzącego na niego gracza. Kształt kolizji podaje `block_facts`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | Stan. |
| `x` | `i32` | Współrzędna X bloku, która przesuwa niektóre rośliny. |
| `z` | `i32` | Współrzędna Z bloku. |

Wynik: `bytes`. Najniższy i najwyższy narożnik każdego z prostopadłościanów wewnątrz bloku, po sześć `f64` w formacie little-endian.

## block_update

Robi to, co ustawienie z `flags` bloku, który już tam jest, ale bez jego ustawiania, na końcu kroku, w którym nastąpiło wywołanie: sąsiedzi dowiadują się o zmianie, gracze mający ten chunk otrzymują blok, a bez `known_shape` otaczające bloki na nowo przyjmują kształt. Tuż po ustawieniu tego bloku przez `block_set` to on przejmuje flagi, więc blok jest ustawiany raz z nimi wszystkimi, ale zastąpiony blok nie robi tego, co zwykle przy znikaniu. Zwraca to samo co `block_set`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja w tym regionie. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Co zostanie zrobione. |

W razie powodzenia zwraca 0.
