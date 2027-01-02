---
title: Światy
description: Twórz, kopiuj, zapisuj i przywracaj światy, ustawiaj w nich czas, pogodę, granicę i poziom trudności, odtwarzaj dźwięki i wyświetlaj cząsteczki.
---

# Światy

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Światy, w tym tworzone podczas pracy serwera, oraz mapy wysokości, dźwięki i cząsteczki.

## world_by_name

Wyszukuje wczytany świat według identyfikatora jego wymiaru.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Wymiar, np. `minecraft:the_nether`. |

Wynik: [`handle:world`](README.md#handles). Świat.

## world_name

Identyfikator wymiaru świata. Zamknięty świat ma go jeszcze w swoim `world_unload` oraz w `player_change_world` graczy, którzy musieli go opuścić.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |

Wynik: `str`. Identyfikator.

## world_create

Tworzy lub wczytuje świat podczas pracy serwera. Zwrócony uchwyt ma początkowo stan oczekiwania. Stan sprawdzisz za pomocą `world_open_state`. Po pomyślnym otwarciu serwer udostępnia świat na pierwszej barierze synchronizacji ticka. Jeśli przygotowania do otwarcia nadal trwają, uchwyt może pozostać w stanie oczekiwania również po następnym ticku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Identyfikator nowego wymiaru w przestrzeni nazw wtyczki. |
| `settings` | `bytes` | Złożony tag NBT zawierający ciąg znaków `dimension_type`, ciąg znaków `generator` (identyfikator ustawień szumu z podstawowej wersji gry lub `minecraft:flat`), liczbę typu long `seed`, opcjonalny ciąg znaków `storage` (domyślnie `anvil` lub nazwa podana przez wtyczkę w `storage_claim`) oraz opcjonalny ciąg znaków `source` (nazwa szablonu Anvil, używana tylko z `anvil` i tylko wtedy, gdy świat docelowy jeszcze nie istnieje). Od wersji API 1.11 można w ciągu znaków `like` podać nazwę wczytanego świata zamiast `dimension_type`, `generator` i `seed`. Nowy świat jest wtedy generowany tak samo jak wskazany świat, bez ujawniania wtyczce jego ziarna. Od wersji 1.186 API `source_area`, tablica liczb całkowitych z najmniejszymi x i z oraz największymi x i z w blokach, kopiuje tylko te pliki regionów szablonu, które zawierają blok z tego obszaru. Reszta zostaje wygenerowana, a chunki szablonu ładowane na stałe nie są kopiowane. Podobnie jak `source` jest ignorowane, gdy świat już istnieje. Od wersji API 1.188 opcjonalny ciąg znaków `snapshot` kopiuje migawkę do nowego świata Anvil w tej samej przestrzeni nazw o zgodnych ustawieniach i bez przypięć dostawców (na przykład `vault:arena`); starsze serwery ignorują to pole. Dla `minecraft:flat` podaj `flat` z polami `biome` i `layers`. Przy generowaniu z szumem pole `biome` ustawia stały biom. Oba warianty obsługują `structures` (`0b` lub `1b`). Pomiń te opcje przy `like` i zachowaj ich wartości przy ponownym otwarciu świata. |

Wynik: [`handle:world`](README.md#handles). Świat oczekujący na otwarcie.

## world_unload

Zleca zwolnienie z pamięci świata utworzonego przez wtyczkę i zwraca stan pending. Serwer wykona operację na barierze synchronizacji ticka. Ponawiaj wywołanie, aby sprawdzić wynik. Konflikt oznacza, że w świecie są gracze lub trwa w nim operacja. Wtyczka może teleportować graczy do innego świata i spróbować ponownie. Funkcja sama nie przenosi graczy. Operacja powiedzie się tylko po trwałym zapisaniu danych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `save` | `bool` | Wymagana jest wartość true. Zwalnianie świata bez zapisu nie jest obsługiwane. |

W razie powodzenia zwraca 0.

## world_top_y

Zwraca wysokość kolumny według jednej ze standardowych map wysokości gry. Podobnie jak `block_get` odczytuje stan świata z chwili wywołania. Chunk przechowuje cztery mapy wysokości, dlatego dla `world_surface_wg` i `ocean_floor_wg`, dostępnych wyłącznie podczas generowania chunka, funkcja zwraca `bad_argument`. Zwraca też `out_of_region` dla innego świata lub kolumny poza regionem wywołującym, `not_found`, jeśli chunk z tą kolumną nie jest w pełni wczytany, oraz `wrong_phase` podczas wywołania dostawcy uprawnień.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | Współrzędna X bloku w tym regionie. |
| `z` | `i32` | Współrzędna Z bloku w tym regionie. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Mapa wysokości. |

Wynik: `i32`. Współrzędna Y tuż nad najwyższym blokiem spełniającym warunek.

## world_play_sound

Odtwarza dźwięk graczom znajdującym się w standardowym zasięgu słyszalności w świecie, z którego pochodzi wywołanie. Pozycja musi leżeć w regionie wywołującym.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Zdarzenie dźwiękowe. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza zwykłą głośność. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza zwykłą wysokość. |

W razie powodzenia zwraca 0.

## world_particles

Wyświetla cząsteczki w standardowym zasięgu 32 bloków. Pozycja musi leżeć w regionie, z którego pochodzi wywołanie. Dla typów cząsteczek z opcjami funkcja zwraca `unsupported`. Do ich wyświetlania użyj `particle_show`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Typ cząsteczki. |
| `at` | [`layout:Vec3`](types.md#vec3) | Środek. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Rozrzut wzdłuż każdej osi. |
| `count` | `i32` | Liczba cząsteczek. |
| `speed` | `f32` | Prędkość cząsteczek. |

W razie powodzenia zwraca 0.

## world_open_state

Informuje, czy świat nadal czeka na otwarcie, jest już dostępny, czy też otwarcie się nie powiodło. Świata oczekującego ani takiego, którego nie udało się otworzyć, nie można wyszukać po nazwie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Uchwyt zwrócony przez `world_create`. |

Wynik: [`enum:WorldOpenState`](types.md#worldopenstate). Wynik z ostatniej bariery synchronizacji ticka.

## world_border

Odczytuje rzeczywistą granicę wczytanego świata, uwzględniając zaakceptowane zmiany dodane do kolejki w tym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |

Wynik: [`layout:WorldBorderState`](types.md#worldborderstate). Stan granicy świata.

## world_set_border_size

Dodaje do kolejki zmianę średnicy rzeczywistej granicy świata. Po udanym wywołaniu serwer zastosuje zmianę na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `diameter` | `f64` | Docelowa średnica w blokach, od 1 do 59999968 włącznie. |
| `ticks` | `i32` | Czas trwania w tickach lub zero, aby wprowadzić zmianę natychmiast. |

W razie powodzenia zwraca 0.

## world_set_border_center

Dodaje do kolejki zmianę środka rzeczywistej granicy świata. Po udanym wywołaniu serwer zastosuje zmianę na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `x` | `f64` | Współrzędna X środka w blokach. Jej wartość bezwzględna nie może przekraczać 29999984. |
| `z` | `f64` | Współrzędna Z środka w blokach. Jej wartość bezwzględna nie może przekraczać 29999984. |

W razie powodzenia zwraca 0.

## world_set_pvp

Zleca włączenie lub wyłączenie walki między graczami w wybranym świecie na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `enabled` | `bool` | Czy włączyć walkę między graczami. |

W razie powodzenia zwraca 0.

## world_set_spawning

Zleca nadpisanie reguły spawn_mobs w wybranym świecie na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `enabled` | `bool` | Czy włączyć pojawianie się mobów. |

W razie powodzenia zwraca 0.

## world_set_difficulty

Ustawia poziom trudności wybranego świata. Zmiana wchodzi w życie na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `difficulty` | `i32` | Wartość 0 oznacza poziom pokojowy, 1 łatwy, 2 normalny, a 3 trudny. |

W razie powodzenia zwraca 0.

## world_set_time

Ustawia domyślny zegar wybranego świata. Zmiana wchodzi w życie na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `ticks` | `i32` | Liczba ticków, które upłynęły na zegarze. Musi być nieujemna. |

W razie powodzenia zwraca 0.

## world_set_weather

Ustawia pogodę w wybranym świecie. Zmiana wchodzi w życie na barierze synchronizacji ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `weather` | `i32` | Wartość 0 oznacza bezchmurne niebo, 1 deszcz, a 2 burzę. |
| `ticks` | `i32` | Czas trwania w tickach. Musi być dodatni. |

W razie powodzenia zwraca 0.

## world_snapshot

Poza tickiem trwale zapisuje pusty świat dynamiczny w formacie Anvil, zwalnia go z pamięci i zastępuje jego jedyną migawkę nową. Po otrzymaniu `pending` ponawiaj wywołanie, aby sprawdzić wynik. Po zakończeniu operacji ponownie otwórz świat, podając jego nazwę.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Dynamiczny świat wtyczki w formacie Anvil. |

W razie powodzenia zwraca 0.

## world_rollback

Poza tickiem zwalnia z pamięci pusty świat dynamiczny w formacie Anvil i przywraca go z migawki. Po otrzymaniu `pending` ponawiaj wywołanie, aby sprawdzić wynik. Po zakończeniu operacji ponownie otwórz świat, podając jego nazwę. W razie błędu `io_error` pliki świata pozostają w pierwotnym stanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Dynamiczny świat wtyczki w formacie Anvil. |

W razie powodzenia zwraca 0.

## world_delete

Poza tickiem zwalnia z pamięci pusty świat dynamiczny w formacie Anvil i usuwa go wraz z migawką. Po otrzymaniu `pending` ponawiaj wywołanie, aby sprawdzić wynik. Szablon pozostaje bez zmian. W razie błędu `io_error` pliki świata pozostają w pierwotnym stanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Dynamiczny świat wtyczki w formacie Anvil. |

W razie powodzenia zwraca 0.

## terrain_top_y

Odczytuje jedną kolumnę bieżącej mapy wysokości z w pełni wczytanego chunka udostępnionego świata, także poza regionem, z którego pochodzi wywołanie. Jeśli chunk nie jest w pełni wczytany, funkcja zwraca pending. Nigdy nie wczytuje terenu. Nie przyjmuje map wysokości używanych przy generowaniu świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat docelowy. |
| `x` | `i32` | Współrzędna X bloku w granicach świata. |
| `z` | `i32` | Współrzędna Z bloku w granicach świata. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | Bieżąca mapa wysokości. |

Wynik: `i32`. Współrzędna Y tuż nad najwyższym pasującym blokiem.

## terrain_request

Po pomyślnym zakończeniu wywołania dodaje do kolejki tymczasowy bilet wczytania jednego docelowego chunka. Bilet zaczyna działać w jednym z kolejnych ticków i nie przenosi żadnego gracza. Powodzenie wywołania nie oznacza, że chunk jest już gotowy. Sprawdzaj jego stan za pomocą terrain_top_y lub terrain_block_get. Funkcja zwraca budget_exceeded, gdy łączna liczba oczekujących i aktywnych biletów osiągnie ogólnoserwerowy limit plugin-terrain-tickets, który domyślnie wynosi 16.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat docelowy. |
| `x` | `i32` | Współrzędna X bloku w granicach świata. |
| `z` | `i32` | Współrzędna Z bloku w granicach świata. |

W razie powodzenia zwraca 0.

## world_restore

Dodaje do kolejki warunkowe przywrócenie powiązanych bloków, upuszczonych przedmiotów i slotów ekwipunku gracza. Wymaga też `action_audit` i subskrypcji zdarzenia `world_restore_result`. Na początku następnego ticka serwer porównuje stan każdego bloku, przedmiotu i slotu z oczekiwaniami planu, po czym wprowadza wszystkie zmiany albo żadnej. Funkcja zwraca `conflict`, jeśli po wykonaniu planu któregoś przedmiotu byłoby więcej niż przed jego wykonaniem, `bad_argument` dla nieprawidłowego planu lub flag, które pozwoliłyby na wysypanie się zawartości pojemnika, `out_of_region` dla bloku poza regionem wywołującym, `budget_exceeded` po przekroczeniu 4,096 wpisów lub 1 MiB w jednym wywołaniu albo gdy w kolejce czeka już 256 operacji przywracania, a także `wrong_phase` w tych samych sytuacjach co `block_set`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat regionu wywołującego. |
| `plan` | `bytes` | Plan w postaci złożonego tagu NBT. Zobacz przewodnik po światach i blokach. |

Wynik: `i64`. Numer żądania w obrębie wtyczki. Tylko zdarzenie `world_restore_result` informuje, czy coś się zmieniło.

## world_changes_watch

Określa, które zmiany w świecie obserwuje ta wtyczka. Dopóki choć jedna wtyczka prowadzi obserwację, serwer zapisuje w kolejności wystąpienia wszystkie zmiany bloków niezależnie od ich przyczyny. Na żądanie zapisuje też zmiany zawartości pojemników i innych bytów blokowych oraz to, co dzieje się z każdym upuszczonym przedmiotem. Obserwacja rozpoczyna się od następnego ticka, zastępuje poprzednie ustawienia wtyczki dla tego świata, trwa po przeładowaniu i kończy się po zwolnieniu lub wyłączeniu wtyczki. Zmiany odczytasz za pomocą `world_changes_read`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `kinds` | `u32` | Wartość 1 oznacza bloki. Dodaj 2 dla slotów pojemników i danych bytów blokowych, 4 dla upuszczonych przedmiotów oraz 8 dla ramek na przedmioty, obrazów, stojaków na zbroję, łodzi, wagoników i kryształów Endu. Podaj 0, aby zakończyć obserwację. Od wersji 1.42 API możesz dodać 16 dla każdego slotu z zawartością ramek na przedmioty, stojaków na zbroję, łodzi ze skrzynią, wagoników ze skrzynią i z lejem oraz skrzyń Endu. Wartość ta włącza również 8. Starszy serwer odrzuca 16, zwracając `bad_argument`. |

W razie powodzenia zwraca 0.

## world_changes_read

Odczytuje stronę zmian zachowanych dla obserwowanego świata w kolejności od najstarszej. Inne wtyczki nadal mogą odczytać te same zmiany. Żądając zmian od określonego numeru, wtyczka sygnalizuje, że nie potrzebuje już wcześniejszych wpisów. Serwer usuwa je, gdy potwierdzą to wszystkie wtyczki obserwujące ten świat. Przechowuje najwyżej 262,144 zmiany lub 32 MiB danych. Po przekroczeniu któregokolwiek limitu usuwa najstarsze zmiany, które na stronie są liczone jako pominięte. Nowy dziennik powstaje przy uruchomieniu serwera, ponownym wczytaniu świata lub rozpoczęciu obserwacji świata, którego nie obserwowała żadna wtyczka. Podanie numeru z wcześniejszego dziennika zwraca stronę zaczynającą się od najstarszej zachowanej zmiany i liczbę pominiętych zmian równą 9,223,372,036,854,775,807, ponieważ w międzyczasie nikt ich nie zliczał. Funkcja zwraca `not_found` dla świata, którego ta wtyczka jeszcze nie obserwuje, oraz `wrong_phase` w wywołaniu, które nie może odczytać danych świata. Strona zawiera też rodzaje zmian, o które poprosiła tylko inna wtyczka, a późniejsze wersje serwera mogą dodawać kolejne rodzaje, więc pomijaj te, których nie znasz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `from` | `i64` | Numer pierwszej zmiany do odczytania uzyskany z poprzedniej strony lub 0, aby zacząć od najstarszej zachowanej zmiany i nie liczyć żadnej jako pominiętej. |
| `most` | `i32` | Maksymalna liczba zmian do odczytania, od 1 do 16,384. Strona mieści do 1 MiB danych lub jedną większą zmianę. |

Wynik: `bytes`. Dane są zapisane w porządku little-endian. Kolejne pola to `i64` numer, od którego należy zacząć następny odczyt, `i64` numer pierwszej zmiany na tej stronie, `i64` liczba pominiętych zmian, `i64` liczba zmian nadal oczekujących oraz `i32` liczby zmian i przyczyn. Każda zmiana zajmuje 56 bajtów i zawiera kolejno `i64` czas gry, `i32` współrzędne x, y i z, `u32` poprzedni i nowy stan bloku, `i32` slot lub -1, `i32` rodzaj zmiany (0 blok, 1 dane bytu blokowego, 2 slot, 3 przedmiot upuszczony w świecie, 4 podniesiony przez gracza, moba lub lej, 5 połączony z innym, 6 utracony, 7 umieszczenie ramki na przedmiot, obrazu, stojaka na zbroję, łodzi, wagonika lub kryształu Endu, 8 zniknięcie takiego obiektu, 9 slot z zawartością bytu lub skrzyni Endu), `i32` indeks przyczyny, `i32` długości danych sprzed zmiany i po niej oraz 8 bajtów zerowych. Każdy wpis przyczyny zawiera kolejno `i32` kod przyczyny, `i32` flagi (1 podano sprawcę, 2 podano miejsce), UUID sprawcy jako dwie liczby `i64`, `i32` współrzędne źródłowe x, y i z, a następnie typ bytu i identyfikator wtyczki. Dla każdego z tych dwóch ciągów najpierw zapisana jest długość typu `i32`, a następnie dane w kodowaniu UTF-8. Dalej znajdują się w tej samej kolejności dane każdej zmiany sprzed jej wystąpienia i po niej, w formacie NBT. Dla przedmiotu dane po zmianie to stos, a dane sprzed zmiany to dwa identyfikatory UUID, każdy w postaci dwóch liczb `i64`. Pierwszy należy do samego przedmiotu, drugi do gracza lub moba, który go wyrzucił w przypadku rodzaju 3, albo do przedmiotu, z którym się połączył w przypadku rodzaju 5. W pozostałych przypadkach drugi identyfikator wypełniają zera. Kody przyczyn odpowiadają kodom z `world_guards_set`, a dodatkowo 0 oznacza inną przyczynę, 1 gracza, 2 wtyczkę, 3 polecenie (sprawcą jest gracz, który je wydał), 19 lej, 28 redstone, 29 portal i 30 przedmiot, który leżał zbyt długo. Dla rodzajów 7 i 8 UUID bytu jest podany tak jak UUID przedmiotu, a dane bytu są zapisane jako dane po zmianie. Dla rodzaju 9 dane sprzed zmiany zawierają UUID posiadacza jako dwie liczby `i64`, typ jego bytu jako długość typu `i32` i tekst w UTF-8, a następnie stos w formacie NBT lub puste dane w razie braku stosu. Dane po zmianie to nowy stos. Posiadaczem skrzyni Endu jest jej gracz, podany jako `minecraft:player` w miejscu, w którym się znajduje. Ramka ma slot 0, a jej pola stanów bloku określają poprzedni i obecny obrót przedmiotu, od 0 do 7. Sloty stojaka na zbroję to 0 główna ręka, 1 druga ręka, 2 stopy, 3 nogi, 4 tułów i 5 głowa. Jeśli wtyczka poprosiła o wartość 16, zawartość bytu w chwili jego zniszczenia znajduje się w danych jego zmiany rodzaju 8 i nie ma osobnych zmian.

## world_guards_set

Zastępuje zestaw obszarów chronionych przez tę wtyczkę w danym świecie. Na każdym wątku przetwarzającym ticki świata serwer sam egzekwuje zakazy obowiązujące w obszarze, bez wywoływania wtyczki. Ochrona działa nawet po wyłączeniu wtyczki z powodu błędu lub przekroczenia limitu zasobów. Obszary obowiązują od następnego ticka do zastąpienia ich nowymi lub zwolnienia wtyczki. Przetrwają przeładowanie i ponowne uruchomienie serwera, ponieważ są zapisywane wraz ze światem i obowiązują jeszcze przed jego pierwszym tickiem. Obszary nieobecnej wtyczki czekają na jej powrót. Spośród obszarów danej wtyczki, które mają regułę dla danej przyczyny, decyduje obszar o najwyższym priorytecie. Przy równych priorytetach wygrywa zakaz. Żadna wtyczka nie może zezwolić w swoim obszarze na coś, czego zabrania inna. Dla obszaru można podać następujące przyczyny zmian bloków. Kod 2 oznacza zmiany wprowadzane przez inną wtyczkę, 3 zmiany wywołane poleceniem, 4 TNT, 5 creepery, 6 kule ognia, 7 Withera, 8 inne eksplozje, 9 rozprzestrzenianie się ognia, 10 spalanie bloków, 11 zapłon od lawy, 12 pioruny, 13 wodę, 14 lawę, 15 przemianę lawy lub wody w kamień albo lód, 16 tłoki, 17 spadające bloki, 18 dozowniki, 20 moby, 21 wzrost, także po użyciu mączki kostnej, 22 rozprzestrzenianie się trawy, grzybów i sculku, 23 obumieranie liści, koralowców, trawy i nylium, 24 powstawanie śniegu i lodu, 25 topnienie śniegu i lodu, 26 wysychanie pola uprawnego, a 27 utlenianie się miedzi. Kod 29 oznacza zapalenie portalu do Netheru. Zakaz w jednym miejscu wewnątrz ramy blokuje cały portal. Źródłem jest ogień. Cztery kolejne kody dotyczą innych zdarzeń niż zmiany bloków. Kod 32 oznacza zadanie obrażeń innemu graczowi, gdy co najmniej jeden z graczy jest w obszarze, 33 pojawienie się mobów w sposób naturalny lub z generatora, 34 dowolne obrażenia gracza, a 35 uszkodzenie ramek na przedmioty, obrazów, stojaków na zbroję, pojazdów i kryształów Endu przez pocisk, moba lub eksplozję. Kolejne kody dotyczą czynności graczy, których można zabronić wszystkim poza członkami obszaru. Kod 36 oznacza niszczenie bloków, wiszących bytów, stojaków i pojazdów, 37 ich umieszczanie lub modyfikowanie, 38 korzystanie z drzwi, przycisków, dźwigni, łóżek i stanowisk pracy, 39 otwieranie pojemników na przedmioty (książkę na pulpicie nadal można czytać), 40 korzystanie z mobów i pojazdów, 41 zadawanie obrażeń zwierzętom, 42 zadawanie obrażeń potworom, 43 deptanie pól uprawnych, żółwich jaj i lodu, 44 aktywowanie płyt naciskowych, linek i dużych spadkoliści, 45 wejście do obszaru, a 46 wyjście z niego, zarówno pieszo, jak i podczas jazdy, przez portal lub w wyniku przeniesienia przez inną wtyczkę. Kod 47 oznacza upuszczanie przedmiotów, 48 ich podnoszenie, a 49 teleportację enderperłą lub owocem refrenusu z obszaru lub do niego. Do tej grupy należy też kod 53, czyli przybycie do obszaru przez teleportację poleceniem, dołączenie do gry lub odrodzenie. Gracz, który miałby tam dołączyć do gry lub się odrodzić, trafia do punktu startowego świata, nawet jeśli tam również obowiązuje zakaz. Trafienie bloku pociskiem wystrzelonym przez gracza liczy się jako działanie tego gracza, nawet gdy opuści już grę. To samo dotyczy aktywowania elementu z grupy 44 przez wierzchowca lub pojazd gracza. Pocisków wystrzelonych przez dozowniki lub moby ani upuszczonych przedmiotów nie przypisuje się żadnemu graczowi. Członków obszaru nie dotyczą też zakazy 2 i 3. Własne obszary wtyczki nigdy nie blokują jej działań. Pozostałe kody dotyczą również członków obszaru. Kod 50 oznacza obrażenia gracza od upadku, 51 obrażenia gracza zadane przez moba, 52 pojawianie się potworów tam, gdzie mogą pojawiać się inne moby, 54 odzyskiwanie zdrowia dzięki jedzeniu lub na pokojowym poziomie trudności, a 55 narastanie głodu. Zarówno 2, jak i 3 obejmują dodawanie, przenoszenie, ranienie i usuwanie bytów innych niż gracze oraz zmiany ich danych i przedmiotów. Eksplozja zablokowana w obszarze pozostawia też bez zmian znajdujące się w nim ramki na przedmioty, obrazy, stojaki, pojazdy i upuszczone przedmioty. Jeśli obszar ma listę typów, wszystkie jego reguły dotyczą tylko tych typów lub wszystkich oprócz nich, a o reszcie decydują obszary o niższym priorytecie. Taki obszar może zawierać następujące kody. Kody od 4 do 8 dotyczą bytu, który wybucha, a którego nie ma w przypadku łóżka i kotwicy odrodzenia. Kod 20 dotyczy moba. Kody 21, 22, 23 i 25 dotyczą bloku, który rośnie, rozprzestrzenia się, obumiera lub topnieje, albo tego, w co zmienia się jego miejsce, a kod 24 tego, co powstaje. Kody 33 i 52 dotyczą moba, a 35 i od 40 do 42 bytu. Kod 36 dotyczy niszczonego bloku lub bytu. Kod 37 dotyczy umieszczanego lub zmienianego bloku lub bytu albo użytego przedmiotu, jeśli ma on w tym udział, inaczej niż przy ustawianiu przekaźnika, zbieraniu jagód lub obracaniu zawartości ramki na przedmiot. Kody 38, 39, 43 i 44 dotyczą bloku lub otwieranego bytu, a kod 49 przedmiotu. Nazwa obowiązuje w każdym rejestrze, który ją zawiera. Nazwa nieobecna w żadnym rejestrze nie dotyczy niczego, a tag oznacza swoją bieżącą zawartość, również po `/reload`. Obszary o tym samym numerze stanowią jedno miejsce przy ocenie tego, co pochodzi z zewnątrz. Funkcja zwraca `bad_argument`, jeśli definicja obszaru jest nieprawidłowa, komunikat jest za długi do wyświetlenia, listy przekraczają dozwoloną długość, podano inną przyczynę lub obszar z listą typów zawiera przyczynę, która nie dotyczy żadnego typu. Komunikat będący komponentem tekstowym powoduje te same błędy co w `player_send`, czyli `bad_layout` dla bajtów, które nie są danymi NBT, `bad_argument` dla danych, które nie są komponentem, i `wrong_phase`, zanim serwer może odczytać komponent.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `boxes` | `bytes` | Dane w formacie little-endian, maksymalnie 65,536 obszarów i 8 MiB. Pusty zestaw wyłącza ochronę. Na początku znajdują się liczby obszarów, grup, wierzchołków i komunikatów typu `u32`, identyfikator typu `u32` wskazujący grupę zwolnioną z zakazów we wszystkich obszarach oraz liczba list typu `u32`. Dalej na każdy obszar przypada 80 bajtów. Kolejne pola to najmniejsze współrzędne x, y i z typu `i32`, największe współrzędne x, y i z typu `i32` (oba narożniki należą do obszaru), priorytet typu `i32`, grupa członków typu `u32`, indeks typu `u32` wskazujący pierwszy wierzchołek wielokąta ograniczającego obszar i liczba wierzchołków typu `u32` od 3 do 1,024 lub 0 dla całego prostopadłościanu, numer typu `u32` wskazujący komunikat wyświetlany graczowi przy odmowie oraz znacznik typu `u32` zgłaszany przez `player_boxes_changed` lub 0. Następnie podaje się trzy maski typu `u64` z jednym bitem na przyczynę, `1 << cause`. Określają one kolejno przyczyny zabronione, dozwolone i zabronione tylko wtedy, gdy źródło leży poza obszarem. Ostatnia maska nie może zawierać kodów 2, 3 ani kodów od 36 wzwyż. Dalej znajduje się numer typu `u32` wskazujący listę mobów, których dotyczą kody 33 i 52, lub 0 dla wszystkich mobów. Kolejne pole typu `u16` wskazuje listę typów, których dotyczą wszystkie reguły obszaru. Jest to jedna z pierwszych 4,096 list, powiększona o 32,768, jeśli reguły dotyczą wszystkiego oprócz tych typów, lub 0, jeśli dotyczą wszystkiego. Ostatnie pole typu `u16` zawiera numer obszarów, z którymi ten obszar stanowi jedno miejsce, lub 0. Przed wersją 1.40 zamiast tych dwóch pól były 4 bajty zerowe. Po obszarach zapisuje się kolejno grupy, wierzchołki, komunikaty i listy. Każda grupa zawiera liczbę graczy typu `u32`, 4 bajty zerowe oraz UUID graczy, każdy jako dwie liczby typu `i64`. Każdy wierzchołek zawiera współrzędne x i z typu `i32`. Każdy komunikat zawiera długość typu `u32` oraz tekst w UTF-8, który może zajmować najwyżej 65,535 bajtów w kodowaniu Modified UTF-8. Od wersji 1.40, jeśli najwyższy bit długości jest ustawiony, komunikat zawiera zamiast tekstu najwyżej 64 KiB danych NBT komponentu tekstowego w postaci przyjmowanej przez `player_send`. Każda lista zawiera liczbę wpisów typu `u32` i identyfikatory zapisane tak jak komunikaty. Na liście mobów są to typy bytów, a na liście typów bloki, typy bytów i przedmioty lub ich tagi poprzedzone znakiem `#`. Aby chronić moby wtyczki przed atakami graczy, użyj `types`. Tak jak w wersji 1.0 obszary bez `types` nadal chronią obiekty z cechą `pickable` przed bezpośrednimi uderzeniami i pociskami za pomocą `ACT_BREAK` i `ACT_PLACED_HURT`. Tagi i nazwy takie jak `:bat` działają tylko w `types`. Starsza lista `mobs` nadal przyjmuje ID typów bytów i dotyczy wyłącznie pojawiania się mobów. Do limitu 65,536 nazw na wywołanie liczą się tylko listy używane przez `types`, a każda wspólna lista liczy się raz. Grupy, komunikaty i listy są numerowane od 1, a 0 oznacza brak. |

W razie powodzenia zwraca 0.

## world_edit

Dodaje do kolejki edycję dowolnej liczby bloków, biomów i bytów w dowolnym miejscu świata. Edycja rozpoczyna się w następnym ticku. Serwer zmienia bloki w podanej kolejności, najwyżej `rate` na tick, wczytuje chunki w miarę potrzeb i kontynuuje pracę nawet po zwolnieniu wtyczki. Zastępowane bloki nie upuszczają żadnych przedmiotów, niezależnie od zawartości. Jeśli blok różni się od oczekiwanego lub inna wtyczka chroni obszar przed zmianą, serwer pozostawia blok bez zmian i odnotowuje konflikt. Za pomocą `world_edit_read` sprawdzisz postęp i pobierzesz wiersze pozwalające cofnąć edycję. W rejestrze zmian serwer wskazuje jako przyczynę wtyczkę i `actor`. Po ponownym uruchomieniu serwer nie wznawia przerwanej edycji. Edycja zatrzymuje się także wtedy, gdy zabraknie miejsca na wiersze cofania. Ustaw bit 30 w `flags`, aby w obu przypadkach móc cofnąć wykonaną część. Edycja z tym bitem zatrzymuje się również po wyłączeniu wtyczki. Gdy brakuje miejsca na jej wiersze, czeka do minuty, aż wtyczka odczyta kolejne. Jeśli edycja z możliwością cofnięcia nie może zapisać danych NBT bytu blokowego, pozostawia blok na miejscu i odnotowuje błąd. Tylko z bitem 30 pomija też blok lub byt i odnotowuje błąd, gdy wiersz cofania wraz z 64-bajtowym nagłówkiem strony przekroczyłby 1 MiB. Funkcja zwraca `budget_exceeded`, gdy edycje i wiersze cofania tej wtyczki zajmują w świecie 64 MiB, oraz `bad_argument` w przypadku nieprawidłowych wierszy, nieznanego stanu bloku lub wysokości poza granicami świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `flags` | `u32` | Flagi `BLOCK_UPDATE_*` dla każdego bloku, takie jak w `block_set`. Bit 31 wyłącza zapisywanie wierszy cofania. Bit 30, dostępny od wersji 1.31 API, pozwala funkcji `world_edit_read` zwracać te wiersze w trakcie edycji i nie może występować razem z bitem 31. Starszy serwer odrzuca go, zwracając `bad_argument`. |
| `rate` | `i32` | Maksymalna liczba bloków zmienianych w jednym ticku, od 1 do 65,536. Wszystkie edycje w danym świecie mają wspólny limit 65,536. Każde osiem bloków pozostawionych bez zmian liczy się jak jeden. |
| `actor_most` | `i64` | Bardziej znacząca połowa UUID gracza, dla którego wykonywana jest edycja, lub 0. |
| `actor_least` | `i64` | Mniej znacząca połowa identyfikatora lub 0. |
| `rows` | `bytes` | Bloki w formacie little-endian. Każdy wiersz zawiera współrzędne x, y i z typu `i32`, oczekiwany stan bieżący typu `u32` lub 0xFFFFFFFF dla dowolnego stanu, stan docelowy typu `u32`, a następnie długość danych bytu blokowego typu `i32` i same dane w postaci złożonego tagu NBT. Ujemna długość oznacza inny rodzaj wiersza. Wartość -1 ustawia rząd bloków w kierunku wschodnim, a po niej następuje liczba bloków typu `i32`. Wartość -2 ustawia biom w kolejnych komórkach o wymiarach 4 na 4 na 4, licząc w górę. Pole stanu zawiera identyfikator biomu w rejestrze, a kolejne pole typu `i32` określa liczbę komórek. Wartość -3 dodaje byt, a po niej następuje długość jego danych NBT typu `i32` i same dane NBT. Wartość -4 usuwa byt wraz ze wszystkimi pasażerami poza graczami, a po niej następuje UUID bytu w postaci dwóch liczb typu `i64`. Wartość -6 ustawia prostopadłościan. Zawiera liczbę 12, a po niej trzy wymiary typu `i32`, kolejno na wschód, w górę i na południe, obejmujące łącznie najwyżej 268,435,456 bloków. Serwer wypełnia go chunk po chunku, a w każdym z nich kolejno na wschód, na południe i w górę. Wartość -7 definiuje zestaw stanów, a -8 mieszankę stanów dla dalszych wierszy w tym wywołaniu. Pole x zawiera numer od 0 do 63, pola y i z mają wartość 0, dalej znajduje się długość reszty danych typu `i32`, a po niej od 1 do 4,096 par liczb typu `u32`. Pary zestawu to pierwszy i ostatni stan każdego zakresu. Pole oczekiwanego stanu ma wtedy wartość 0 dla podanych stanów lub 1 dla wszystkich oprócz podanych, a pole stanu docelowego wartość 0. Pary mieszanki to stan i jego waga, która musi wynosić co najmniej 1, przy sumie wag do 2,147,483,647. Pola stanu oczekiwanego i docelowego zawierają wtedy młodszą i starszą połowę ziarna. Aby użyć zestawu, wiersz bloku, rzędu lub prostopadłościanu podaje jako stan oczekiwany 0xC0000000 plus numer zestawu. Aby użyć mieszanki, podaje jako stan docelowy 0xC0000000 plus numer mieszanki, ale nie może wtedy zawierać danych bytu blokowego. Blok spoza zestawu liczy się jako przetworzony i nie jest konfliktem. Wybór stanu z mieszanki zależy wyłącznie od pozycji bloku i ziarna i jest taki sam w każdej wersji. Zdefiniowanie zestawu lub mieszanki liczy się do `rate` jako tyle bloków, ile zawiera par. Od wersji 1.33 API wartość -9 ustawia sloty pojemnika w danym miejscu, nie zmieniając pozostałych slotów ani bloku. Tylko rzeźbiona biblioteczka, szafa grająca i pulpit pokazują potem w swoim stanie, co zawierają. Pole stanu docelowego ma wartość 0, a po nim następuje długość reszty danych typu `i32`. Dalej dla każdego z 1 do 256 slotów, bez powtórzeń, znajdują się numer slotu typu `i32`, długość oczekiwanego stosu typu `i32` lub -1 dla dowolnej zawartości, długość wstawianego stosu typu `i32` oraz oba stosy jako złożone tagi NBT bez slotu, w postaci zwracanej przez `world_changes_read`, lub puste dane w razie braku stosu. Slot -1 oznacza dane bytu blokowego inne niż przedmioty, np. tekst tabliczki lub płytę w szafie grającej. Każdy slot liczy się tak jak blok. Tabela łupów w slocie -1 powoduje błąd, ponieważ łupy zastąpiłyby całą zawartość pojemnika. Slot z zawartością inną niż oczekiwana jest konfliktem. Konfliktami są też wszystkie sloty, jeśli w danym miejscu nie ma bytu blokowego lub łupy nie zostały jeszcze wylosowane. Slot, który nie zachowałby stosu, powoduje błąd. Stos nie liczy się jako przedmiot utworzony ani utracony, więc żadne zdarzenie o niego nie pyta. Wartość -5 określa rozmieszczenie kolejnych wierszy aż do następnego wiersza -5. Pole oczekiwanego stanu zawiera `BlockMirror`, pole stanu docelowego `BlockRotation`, a długość reszty danych wynosi 0. Wiersze są najpierw odbijane, potem obracane wokół bloku 0, 0, 0, a na końcu przesuwane o x, y i z tego wiersza. Dotyczy to również stanów bloków i bytów. Byt odwrócony do góry nogami zachowuje jednak pionową pozycję, z wyjątkiem ramek na przedmioty i obrazów. Biom trafia do komórki, w której znajdzie się narożnik jego komórki. Oczekiwany stan jest porównywany w podanej postaci, a wiersz -4 się nie zmienia. Jeden taki wiersz może wykraczać poza limit 1 MiB. Starszy serwer odrzuca edycję zawierającą którykolwiek z tych wierszy, zwracając `bad_argument`. |

Wynik: `i64`. Numer edycji.

## world_edit_read

Zwraca postęp jednej z edycji tej wtyczki, a po jej zakończeniu także wiersze cofania, począwszy od ostatnio zmienionego bloku. W przypadku `world_copy` zwraca skopiowaną zawartość. Aby cofnąć edycję, przekaż te wiersze do `world_edit`. Każdy wiersz wymaga stanu bloku pozostawionego przez edycję, więc późniejsze zmiany zostają zachowane. Edycja dodana do kolejki z bitem 30 w `flags` lub kopia z wartością 4 w `kinds` udostępnia wiersze także w trakcie działania, w kolejności ich tworzenia. Aby cofnąć taką edycję, użyj tych wierszy od ostatniego do pierwszego. Wiersz, który można już odczytać, nigdy się nie zmienia, a wiersze z danego ticka można odczytać od fazy pakietów tego ticka. Odczyt takiej edycji od numeru większego niż 0 oznacza, że wtyczka ma już wcześniejsze wiersze. Jeśli wywołanie się powiedzie, serwer je usuwa i przestają się one liczyć do limitu 64 MiB. Odczyt od pozycji sprzed pierwszego zachowanego wiersza nie zwraca wierszy, a jedynie numer, od którego należy kontynuować. Gdy serwer jest wstrzymany z powodu braku graczy, taka edycja czeka, ponieważ serwer nie wywołuje wtedy żadnej wtyczki. Serwer przechowuje zakończoną edycję przez 12,000 ticków. Funkcja zwraca `not_found` dla każdej innej edycji, a także w ticku, w którym edycja trafiła do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `edit` | `i64` | Numer edycji. |
| `from` | `i64` | Liczba wierszy do pominięcia podana na poprzedniej stronie lub 0. |
| `most` | `i32` | Maksymalna liczba wierszy cofania do odczytania, od 0 do 65,536. Strona zawiera najwyżej 1 MiB danych. Tylko edycje i kopie bez odczytu w trakcie działania mogą zwrócić pojedynczy większy wiersz. |

Wynik: `bytes`. Dane w formacie little-endian. Najpierw stan typu `i32` (0 oczekuje, 1 w toku, 2 zakończona, 3 zatrzymana), liczba typu `u32` określająca konflikty wynikające z odmowy w obszarze innej wtyczki, która nie rośnie po osiągnięciu wartości maksymalnej (bajty od 4 do 7 są zerowe, chyba że edycja używa bitu 30 w API 1.31 lub nowszym), a następnie liczby typu `i64` określające kolejno liczbę bloków już przetworzonych, wszystkich bloków, bloków zmienionych, konfliktów, nieudanych operacji na blokach, wierszy cofania do pominięcia przy następnym odczycie i wszystkich wierszy cofania, łącznie z już usuniętymi. Dalej znajdują się wiersze cofania w formacie przyjmowanym przez `world_edit`.

## world_edit_end

Na początku następnego ticka zatrzymuje jedną z edycji tej wtyczki, zachowując wiersze pozwalające cofnąć już wprowadzone zmiany. Jeśli edycja już się zakończyła, usuwa jej zapis.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `edit` | `i64` | Numer edycji. |

W razie powodzenia zwraca 0.

## world_copy

Zleca skopiowanie dowolnego prostopadłościennego obszaru świata do wierszy w formacie przyjmowanym przez `world_edit`. Kopiowanie rozpoczyna się w następnym ticku. W każdym ticku serwer odczytuje najwyżej `rate` bloków i w miarę potrzeby wczytuje kolejne chunki. Postęp sprawdzisz za pomocą `world_edit_read`. Po zakończeniu kopiowania funkcja ta zwraca wiersze w kolejności kopiowania. Usuń kopię za pomocą `world_edit_end`. Kopia nie uwzględnia zmian wprowadzonych po odczytaniu danego miejsca. Aby wkleić zawartość w innym miejscu, dodaj to samo przesunięcie do pozycji w każdym wierszu lub, od wersji 1.34 API, umieść przed wierszami wiersz -5, który może je też odbić i obrócić. Kopiowanie zatrzymuje się, gdy kopia wraz z edycjami tej wtyczki przekroczyłaby 64 MiB, więc większą kopię odczytuj w trakcie kopiowania, dodając 4 do `kinds`. Z wartością 4 w `kinds` kopiowanie zatrzymuje się przed wierszem, który wraz z 64-bajtowym nagłówkiem strony przekroczyłby 1 MiB. Funkcja zwraca `budget_exceeded` dla obszaru większego niż 268,435,456 bloków lub przy braku miejsca oraz `bad_argument`, jeśli narożniki podano w odwrotnej kolejności lub obszar wykracza poza świat.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Obszar wraz z oboma narożnikami. |
| `kinds` | `u32` | Dodatkowe dane do skopiowania oprócz bloków i danych bytów blokowych. Wartość 1 oznacza biomy, a 2 byty z wyjątkiem graczy. Od wersji 1.31 API możesz dodać 4, aby odczytywać wiersze w trakcie kopiowania zgodnie z opisem `world_edit_read`. Starszy serwer odrzuca tę wartość, zwracając `bad_argument`. |
| `rate` | `i32` | Maksymalna liczba bloków odczytywanych w jednym ticku, od 1 do 65,536. Wszystkie edycje i operacje kopiowania w danym świecie mają wspólny limit 65,536. |

Wynik: `i64`. Numer kopii nadawany tak samo jak numer edycji.

## particle_show

Wyświetla cząsteczki dowolnego typu z podstawowej wersji gry z opcjami przyjmowanymi przez `/particle`, np. kolorem dla `minecraft:dust` lub blokiem dla `minecraft:block`. Jeśli nie podano `player`, pozycja musi leżeć w regionie, z którego pochodzi wywołanie. Funkcja zwraca `bad_argument`, gdy podstawowa wersja gry nie rozpoznaje typu lub opcji albo gdy nie można wysłać przedmiotu. Dla typu cząsteczek zarejestrowanego przez wtyczkę zwraca `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `particle` | `bytes` | Bezimienny tag złożony w binarnym formacie NBT zawierający `type` i opcje tego typu, jak w `/particle`. Od wersji 1.193 także `speeds`, czyli trzy wartości float dla osi zamiast `speed`, oraz `randomization` o wartości `default`, `alternative` lub `alternative_with_speed`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt środkowy. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Rozrzut wzdłuż każdej osi. |
| `count` | `i32` | Liczba cząsteczek. Wartość 0 oznacza jedną cząsteczkę poruszającą się w kierunku `spread` z prędkością `speed`. |
| `speed` | `f32` | Prędkość cząsteczek. |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | Bity `ParticleFlag` lub 0. Ustawienie innych bitów powoduje zwrócenie `bad_argument`. |
| `player` | [`handle:player`](README.md#handles) | Jedyny gracz, do którego mają trafić cząsteczki. Musi znajdować się w tym regionie i w świecie `world`. Wartość null oznacza wszystkich graczy w promieniu 32 bloków lub 512 bloków z flagą `force`. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## chunk_loaded

Sprawdza, czy serwer wczytał dany chunk i można odczytać jego bloki. Działa w każdym wczytanym świecie. Funkcja niczego nie wczytuje. Aby zlecić wczytanie chunku, użyj `terrain_request`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## chunk_load

Przed powrotem z wywołania wczytuje chunk i w razie potrzeby go generuje, aby można było odczytać jego bloki. Serwer czeka na chunk tak jak w Paper, a czasu oczekiwania nie wlicza do limitów wtyczki. Funkcja zwraca 0, jeśli serwer nie może czekać, np. podczas zdarzenia w trakcie ticku bytu lub podczas wczytywania albo wyładowywania chunku. Ten sam wynik zwraca, gdy w danym ticku serwer czekał już 15 sekund na pliki i chunki wtyczek. Limit jest krótszy, jeśli czas określony przez `crash-hang-seconds` lub `max-tick-time` wynosi mniej niż 25 sekund. Chunk może być dostępny w późniejszym ticku. Funkcja nie utrzymuje chunku w pamięci, więc już po kilku tickach może on zostać wyładowany. Tylko wtyczki WebAssembly mogą czekać na chunk. Wtyczka natywna otrzymuje `unsupported` dla niewczytanego chunku i może poprosić o jego wczytanie przez `terrain_request`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## world_uuid

Stały UUID świata, który nie zmienia się po ponownym uruchomieniu serwera. Jest to UUID zapisany przez Bukkit w pliku `uid.dat` w folderze świata lub wygenerowany na podstawie ziarna i wymiaru świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |

Wynik: [`layout:Uuid`](types.md#uuid). UUID.

## world_sound

Odtwarza dźwięk wszystkim graczom w zasięgu słyszalności. Nazwę dźwięku podaje się tak samo jak w `player_sound`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, do którego należy ten region. |
| `sound` | `str` | Identyfikator dźwięku. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Kategoria określająca, który suwak reguluje głośność dźwięku. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza zwykłą głośność. Powyżej 1 dźwięk słychać z większej odległości. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza zwykłą wysokość. |

W razie powodzenia zwraca 0.

## world_state

Odczytuje czas, pogodę, poziom trudności i ustawienia wczytanego świata z uwzględnieniem zmian wprowadzonych w bieżącym wywołaniu przez `world_set_*`. Faza Księżyca dostosuje się do ustawionego w tym wywołaniu czasu po zastosowaniu zmiany. Funkcja `server_tick` podaje czas gry wspólny dla wszystkich światów. Funkcja zwraca `stale_handle`, jeśli świat nie jest wczytany, `pending`, jeśli nadal trwa otwieranie świata, `io_error`, jeśli nie udało się go otworzyć, `bad_handle`, jeśli uchwyt nie wskazuje świata, oraz `wrong_phase` podczas ładowania wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |

Wynik: [`layout:WorldState`](types.md#worldstate). Stan świata.

## world_game_rule

Odczytuje regułę gry we wczytanym świecie. Światy mają wspólne reguły, ale `pvp` i `spawn_mobs` zwracają wartości ustawione dla danego świata przez `world_set_pvp` i `world_set_spawning` lub przez `/gamerule` w świecie utworzonym przez wtyczkę. Funkcja zwraca `not_found`, jeśli serwer nie zna reguły lub wymagany przez nią eksperyment jest wyłączony, `stale_handle`, jeśli świat nie jest wczytany, `pending`, jeśli nadal trwa otwieranie świata, `io_error`, jeśli nie udało się go otworzyć, `bad_handle`, jeśli uchwyt nie wskazuje świata, oraz `wrong_phase` podczas ładowania wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `rule` | `str` | Identyfikator reguły, np. `minecraft:keep_inventory`. Można pominąć przedrostek `minecraft:`. |

Wynik: `str`. Wartość `true`, `false` lub liczba całkowita w postaci wyświetlanej przez `/gamerule`.

## world_guards_read

Zwraca obszary chronione przez tę wtyczkę w danym świecie, np. zachowane po ponownym uruchomieniu serwera. Podaje obszary obowiązujące w danej chwili, więc nie uwzględnia ustawionych w tym samym wywołaniu, i nigdy nie zwraca obszarów innej wtyczki. Po połączeniu stron `world_guards_set` przyjmuje je bez zmian. Obszary są uporządkowane od najwyższego priorytetu, a przy równych priorytetach w kolejności podania. Członkowie każdej grupy są uporządkowani według UUID, a nazwy zawierają przestrzeń nazw. Wtyczka bez obszarów w tym świecie odczytuje zestaw bez obszarów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `from` | `i64` | Liczba bajtów do pominięcia. Najpierw 0, a potem liczba bajtów już odczytanych. Odczytaj wszystkie strony w jednym wywołaniu wtyczki, ponieważ każda dotyczy obszarów obowiązujących w danej chwili. |

Wynik: `bytes`. Dane w formacie little-endian. Najpierw łączna liczba bajtów typu `i64`, a następnie do 1 MiB tych bajtów od pozycji `from`, w formacie przyjmowanym przez `world_guards_set`. Poza końcem danych nie ma dalszych bajtów.

## chunk_entities_loaded

Sprawdza, czy chunk jest w pełni wczytany i jego byty są gotowe. Wstrzymany lub pusty chunk też może być gotowy. Wywołanie nie wczytuje chunka ani nie rozpoczyna odczytu. Wynik pozostaje fałszywy, jeśli zapisanych bytów chunka nie da się odczytać. Byty mogą też zniknąć i zostać odczytane ponownie, gdy chunk pozostaje wczytany, więc sprawdzaj i szukaj w tym samym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunku. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## world_game_features

Wylicza funkcje gry włączone we wczytanym świecie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |

Wynik: `bytes`. Lista NBT z identyfikatorami funkcji w postaci ciągów znaków. Kolejność może się zmieniać.

## world_void_damage

Odczytuje zasadę wraz ze zmianami zleconymi w tym wywołaniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |

Wynik: [`layout:WorldVoid`](types.md#worldvoid). Obrażenia od pustki dla żywych istot we wczytanym świecie.

## world_set_void_damage

Zleca zmianę na granicy ticka. Zasada obowiązuje do wyładowania świata. Ujemne obrażenia i wartości nieskończone lub NaN skutkują `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `enabled` | `bool` | Czy pustka zadaje obrażenia. |
| `amount` | `f32` | Obrażenia na uderzenie przed zastosowaniem zwykłych zasad. Zero pomija uderzenie. |
| `offset` | `f64` | Wysokość względem dolnej granicy budowania. Wartości ujemne ustawiają próg obrażeń poniżej tej granicy. Wartość domyślna to -64. Obrażenia dotyczą tylko bytów poniżej progu. |

W razie powodzenia zwraca 0.

## world_sound_with

Jak `world_sound` z opcjami odtwarzania. Stały zasięg albo ten, z którym wtyczka zarejestrowała dźwięk, zastępuje promień zależny od głośności. Dźwięk otrzymują tylko gracze w odległości mniejszej od tego promienia, a klient nadal ścisza go zależnie od głośności.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, do którego należy ten region. |
| `sound` | `str` | Identyfikator dźwięku. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Kategoria określająca, który suwak reguluje głośność dźwięku. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza zwykłą głośność. Powyżej 1 dźwięk słychać z większej odległości. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza zwykłą wysokość. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Opcjonalne ustawienia wariantu, kodowania i zasięgu dźwięku. Nieużywane pola ustaw na zero. |

W razie powodzenia zwraca 0.

## world_clock

Odczytuje działający lub wstrzymany zegar w tym świecie. Uwzględnia zmiany czasu zakolejkowane w tym wywołaniu. Nieprawidłowy klucz daje `bad_argument`, a nieznany `not_found`. `paused` oznacza pauzę samego zegara i pozostaje fałszem, gdy zegary zatrzymuje `/tick freeze`. Usunięty świat daje `stale_handle`, a świat w trakcie otwierania `pending`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `name` | `str` | Klucz z `world_clock` lub pusty ciąg znaków dla zegara domyślnego. |

Wynik: `bytes`. Złożony znacznik NBT zawierający `name` (ciąg znaków), `ticks` (long), `fraction` i ustawioną wartość `rate` (float) oraz flagi bajtowe `paused`, `advance_time`, `is_default` i `own_clocks`. Pusty, gdy nie wskazano zegara, a świat nie ma zegara domyślnego.

## terrain_request_batch

Prosi o tymczasowe bilety wczytywania dla wszystkich chunków albo żadnego. Wczytywanie może wygenerować teren. Najpierw zasubskrybuj `terrain_result`. Limit biletów jest wspólny z `terrain_request`. Limit dotyczy całego serwera. Gotowy chunk pozostaje wczytany do dostarczenia wyniku. Przeładowanie wtyczki usuwa wynik.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat docelowy. |
| `chunks` | `bytes` | Od jednej do szesnastu par współrzędnych chunków. Każda para to X, a następnie Z jako `i32` w porządku little-endian od -1875000 do 1874999 włącznie. |
| `flags` | `u32` | Bit 0 odnawia bilety gotowych chunków w granicach limitu serwera. Pozostałe bity powodują `bad_argument`. |

Wynik: `i64`. Dodatni numer tego żądania, który powtarza jego `terrain_result`.

## region_owns_chunks

Sprawdza, czy bieżące wywołanie ma pod kontrolą prostokąt chunków wraz z oboma narożnikami. Granice muszą być uporządkowane, mieścić się w 32-bitowych współrzędnych bloków ze znakiem i obejmować najwyżej 1024 chunki. Nie ładuje ani nie rezerwuje chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `min_x` | `i32` | Najmniejsze X chunka. |
| `min_z` | `i32` | Najmniejsze Z chunka. |
| `max_x` | `i32` | Największe X chunka. |
| `max_z` | `i32` | Największe Z chunka. |

Wynik: `bool`. Prawda w zakresie serwera lub gdy wszystkie chunki należą do regionu, także tymczasowo. Fałsz w wywołaniach globalnych i na żywo.

## world_drop_item

Umieszcza w kolejce utworzenie bytu przedmiotu z podanego stosu bez zmiany ekwipunku. Przed zarezerwowaniem ID sprawdza przypisania stosu i jego zawartości do graczy oraz możliwość zapisu stosu. Obowiązują te same reguły zakresu, ochrony i anulowania co w `entity_spawn`. Nie wywołuje zdarzeń wyrzucenia przedmiotu przez gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja w regionie, z którego pochodzi wywołanie. |
| `stack` | `bytes` | Niepusty stos w formacie NBT, maksymalnie 262144 bajty. |
| `settings` | `bytes` | Opcjonalny tag złożony NBT o rozmiarze do 1024 bajtów. `Health`, `Age` i `PickupDelay` to krótkie liczby całkowite, a `Owner` i `Thrower` to identyfikatory UUID. Domyślnie przedmiot można podnieść po dziesięciu tickach. |

Wynik: [`handle:entity`](README.md#handles). Zarezerwowany byt. Jeśli serwer później odmówi utworzenia bytu, uchwyt może utracić ważność.

## world_set_biome_remap

Pokazuje graczom inne biomy w wybranym świecie, zamieniając ID biomów tylko w pakietach. Tabela działa od bariery ticku i jest wysyłana przez `chunks_biomes` do graczy, którzy mają tam chunki. Wszystkie pary działają jednocześnie, więc można zamienić dwa biomy miejscami. Jeśli `from_id` występuje kilka razy, liczy się ostatnie. Świat ma tylko jedną tabelę: nowa zastępuje poprzednią, także należącą do innej wtyczki, która się o tym nie dowiaduje i nie odzyskuje swojej tabeli. Zapisane chunki nigdy się nie zmieniają, a tabela znika, gdy jej wtyczka zostanie wyładowana lub wyłączona. Pusty bufor albo taki, który niczego nie zmienia, usuwa tabelę tej wtyczki. Każda zmiana wysyła każdemu graczowi w tym świecie biomy wszystkich jego chunków, więc nie rób tego w każdym ticku. Chunki oddalone od gracza o ponad 33 chunki mogą zachować dotychczasowe biomy do czasu ponownego wysłania. Zwraca `bad_argument`, gdy `pairs` ma ponad 65 536 bajtów, nie jest wielokrotnością 8 bajtów lub zawiera ID biomu spoza zakresu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Załadowany świat. |
| `pairs` | `bytes` | Spakowane pary little-endian `[u32 from_id, u32 to_id]` uruchomieniowych ID biomów, najwyżej 8192. ID to dolne 32 bity uchwytu z `id_resolve`. |

W razie powodzenia zwraca 0.

## world_clear_biome_remap

Usuwa na barierze ticku tabelę biomów, którą ta wtyczka ustawiła przez `world_set_biome_remap` w wybranym świecie, i wysyła prawdziwe biomy graczom, którzy mają tam chunki. Tabela innej wtyczki zostaje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Załadowany świat. |

W razie powodzenia zwraca 0.

## world_feature_preview

Zleca próbę umieszczenia elementu generatora (feature), na przykład `minecraft:oak`, w dowolnym miejscu świata, bez zmieniania świata. Wczytuje dziewięć chunków wokół pozycji, a jeden świat próbuje jednego elementu na tick. Postęp sprawdzisz za pomocą `world_edit_read`, która zwraca bloki i dane encji bloków, jakie zostałyby ustawione, jako wiersze przyjmowane przez `world_edit`. Usuń podgląd za pomocą `world_edit_end`. Każdy wiersz oczekuje bloku, który tam był, więc wiersze przekazane do `world_edit` respektują obszary chronione innych wtyczek, można je cofnąć i nie ruszają tego, co się od tego czasu zmieniło. Działają też elementy z paczek danych i typy dodane przez wtyczki. To samo ziarno w niezmienionym świecie daje te same wiersze. Wiersze nie obejmują wszystkiego, co robi `/place feature`: brakuje encji, które są liczone jako nieudane, a także ticków bloków i aktualizacji sąsiadów. Nieznany element kończy się zatrzymaniem z wartością -1 w `failed`, a taki, który zawiedzie w trakcie, z wartością -2, w obu przypadkach bez wierszy. Jeśli zatrzymany podgląd ma tam 0 lub więcej, zabrakło miejsca i wiersze są niepełne. Element, dla którego nie ma miejsca, kończy się jako gotowy, zwykle bez wierszy. Funkcja zwraca `bad_argument` dla ID bez przestrzeni nazw lub pozycji poza światem oraz `budget_exceeded`, gdy nie ma już miejsca lub w tym świecie czekają już 64 podglądy wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `feature` | `str` | ID elementu w postaci przyjmowanej przez `/place feature`. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Miejsce próby. |
| `seed` | `i64` | Ziarno losowych wyborów. |

Wynik: `i64`. Numer podglądu nadawany tak samo jak numer edycji.

## world_template_list

Szablony światów, które właściciel serwera umieścił w `world-templates` i które `world_create` przyjmuje jako `source`. Każdy wiersz zawiera nazwę, spację i czas ostatniej zmiany folderu `region` w milisekundach uniksowych, od najnowszego. Późniejsze wersje mogą dodać w wierszu kolejne dane po następnej spacji, więc czytaj datę tylko do niej. Data mówi, kiedy ostatnio dodano lub usunięto pliki w tym folderze, więc kopia aktualizowana na miejscu zachowuje starą. Właściciel może tam trzymać kopie zapasowe, z których wtyczka przywraca dane. Funkcja za każdym razem czyta dysk, więc nie wywołuj jej w każdym ticku. Zwraca najwyżej 4096 szablonów, a gdy jest ich więcej, niekoniecznie najnowsze, i pomija foldery bez folderu `region` lub o nazwie, której `source` nie przyjmuje. Zwraca `unsupported`, jeśli właściciel nie ustawił folderu, `io_error`, jeśli nie da się go odczytać, oraz `budget_exceeded`, jeśli wtyczki zbyt długo czekały na pliki w tym ticku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Wiersze albo pusty tekst, jeśli nie ma żadnego.

## world_regenerate

Zastępuje migawkę przed ponownym wygenerowaniem pustego świata z tymi samymi ustawieniami. Sprawdzaj jak w `world_snapshot`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Dynamiczny świat wtyczki w formacie Anvil. |

W razie powodzenia zwraca 0.

## world_set_game_rule

Zapisuje regułę na koniec ticka tylko dla tego wymiaru.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `rule` | `str` | Tylko `minecraft:natural_health_regeneration`. |
| `value` | `str` | `true`, `false` lub pusty ciąg, aby dziedziczyć. |

W razie powodzenia zwraca 0.

## world_set_border_effects

Ustawia ostrzeżenia i obrażenia razem. Wartości muszą być skończone i nieujemne.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `distance` | `i32` | Odległość ostrzeżenia w blokach. |
| `ticks` | `i32` | Czas ostrzeżenia w tickach. |
| `buffer` | `f64` | Bezpieczny margines poza granicą w blokach. |
| `damage` | `f64` | Obrażenia za każdy kolejny blok. |

W razie powodzenia zwraca 0.

## recovery_watch

Rozpoczyna lub zatrzymuje zapisywanie historii przywracania dla tej wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `enabled` | `bool` | true rozpoczyna śledzenie, false je zatrzymuje. |

W razie powodzenia zwraca 0.

## recovery_query

Dodaje do kolejki zapytanie o dane przywracania. Odczytaj odpowiedź za pomocą `recovery_result`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `request` | `bytes` | Bezimienny znacznik złożony NBT z polami `kind` i `body` zapytania. |

Wynik: `i64`. Numer żądania dla tej wtyczki.

## recovery_apply

Dodaje do kolejki przywracanie z kontrolą bieżącego stanu. Wymaga też `world_write` i `action_audit`. Przyznanie rekompensaty wymaga dodatkowo `recovery_compensate`. Sprawdź wynik za pomocą `recovery_result`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `request` | `bytes` | Bezimienny znacznik złożony NBT z polami `kind` i `body` operacji. |

Wynik: `i64`. Numer żądania dla tej wtyczki. Samo przyjęcie żądania nie potwierdza wprowadzenia zmian.

## recovery_result

Odczytuje zakres bajtów z niezmiennej odpowiedzi NBT. Zwraca `not_found`, gdy odpowiedź nie jest jeszcze gotowa, a `stale_handle`, gdy numer żądania wygasł lub należy do innej wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `ticket` | `i64` | Numer żądania, który ta wtyczka otrzymała z `recovery_query` lub `recovery_apply`. |
| `offset` | `i32` | Pierwszy bajt do odczytania, licząc od zera. |
| `limit` | `i32` | Liczba bajtów do odczytania, od 1 do 1 048 576. |

Wynik: `bytes`. Żądane bajty do końca odpowiedzi. Strona krótsza od żądanej, także pusta, oznacza koniec.

## world_look

Odczytuje jedną część wczytanego świata, z uwzględnieniem tego, co zrobiły z nim to wywołanie i wcześniejsze. `time` zawiera `clock`, czyli zegar, według którego działa świat, jeśli go ma, `time`, czyli ticki tego zegara lub 0 bez niego, `paused`, jeśli stoi, `rate`, czyli jego tempo, `game_time`, `fixed`, jeśli pora dnia się nie zmienia, `bright`, jeśli niebo jest tak jasne, że nikt nie może spać, i `burns`, jeśli słońce podpala potwory. `weather` zawiera `raining`, `thundering` oraz to, ile ticków potrwają jeszcze bezchmurna pogoda (`clear`), deszcz (`rain`) i burza (`thunder`). `rules` zawiera reguły gry serwera, a reguły typu tak/nie jako bajt. `settings` zawiera `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, równe 1, jeśli powstają struktury, `weather`, równe 1, jeśli może padać, oraz `made` i `without` w postaci przekazanej do `world_open` lub 0. `spawning` zawiera `monsters` i `animals`, równe 1, jeśli pojawiają się samoczynnie, oraz `limits` i `every`, czyli ile może ich być na gracza i co ile ticków pojawiają się kolejne, po kolei dla `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` i `water_ambient`. `ticks` zawiera tempo ticków serwera `rate`, informację, czy jest `frozen` lub `sprinting`, ile `steps` i ile ze `sprint` jeszcze pozostało, jak długo trwały ostatnie ticki, `times`, oraz ich średnią `average`, w nanosekundach. `raids` zawiera `raids`, każdy z numerem `raid`, `started`, stanem `status`, czyli `ongoing`, `victory`, `loss` lub `stopped`, `ticks`, `omen`, liczbą fal `waves`, które się pojawiły (`spawned`), `pos`, UUID bohaterów `heroes`, uchwytami najeźdźców `raiders` i ich łącznym zdrowiem `health`. `battle` w świecie z walką ze smokiem zawiera `killed`, `previously_killed`, UUID smoka `dragon`, miejsce portalu wyjściowego `portal`, etap `stage` powrotu smoka od 0 do 4, liczbę `gateways`, które jeszcze się pojawią, oraz UUID kryształów `crystals`, które go przywracają. Oba mają `bar`, czyli pasek bossa na ekranach graczy: `title`, `color` i `style`, każde jako liczbę, `flags`, czyli sumę 1 dla przyciemnienia nieba, 2 dla muzyki i 4 dla mgły, `visible`, `progress` i UUID graczy `players`, którzy go widzą. `border` zawiera `damage` za każdy blok poza `buffer`, `warning_distance` i `warning_time` w tickach. `spawn` zawiera `pos`, `yaw` i `pitch` lub tylko `height`, czyli Y wybrane przez generator, jeśli świat nie ma go ustawionego. `spawn` podaje też w `first`, czy gracze trafiają najpierw do tego świata. `generator` zawiera `stem`, czyli `type` i `generator` świata w postaci, jaką ma wymiar w paczce danych, `seed`, `structures` i `server`, równe 1 dla świata tworzonego samodzielnie przez serwer. `chunks` zawiera chunki wczytane (`loaded`) i wczytane na stałe (`forced`), spakowane jako `x & 0xFFFFFFFF | z << 32`. Dla innej części zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `part` | `str` | Która część. |

Wynik: `bytes`. Ta część jako złożony tag NBT.

## world_change

Po udanym wywołaniu zmienia na barierze ticka właściwość wczytanego świata. `world_look` uwzględnia ją od razu. Zwraca `not_found` dla nieistniejącej reguły gry, `unsupported` dla zegara lub pogody, których świat nie ma, oraz `bad_argument` dla wszystkiego innego, co jest niemożliwe.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `act` | `bytes` | Złożony tag NBT, którego `act` określa czynność. `rule` ustawia regułę gry serwera `rule` na `value`, 1 lub 0 dla reguły typu tak/nie, albo własną regułę świata, jeśli jest to `pvp` lub `spawn_mobs`, a świat utworzyła wtyczka. `time` ustawia zegar świata na `time` ticków. `weather` ustawia `raining`, `thundering` oraz to, ile ticków potrwają jeszcze bezchmurna pogoda (`clear`), deszcz (`rain`) i burza (`thunder`). `spawn` ustawia punkt startowy, `pos`, `yaw` i `pitch`, w którym gracze pojawiają się tylko w Nadziemiu. Gdy `first` ma wartość 1, od tej chwili gracze trafiają najpierw do tego świata. `border` ustawia `damage`, `buffer`, `warning_distance` i `warning_time`. `clock` zatrzymuje zegar świata, `paused`, lub zmienia jego tempo `rate`. `autosave` określa, czy świat zapisuje się samoczynnie. `distances` ustawia, jak daleko gracze w nim widzą, `view`, i jak daleko od nich świat wykonuje ticki, `simulation`, od 2 do 32 chunków lub -1 dla wartości serwera. `spawning` określa, czy `monsters` i `animals` pojawiają się samoczynnie, oraz `limit` i `every` jednej kategorii `category`, np. `minecraft:monster`, lub -1 dla wartości z gry. `ticks` ustawia tempo ticków serwera `rate`, zamraża go przez `frozen` i pozwala wykonać `steps` ticków podczas zamrożenia lub `sprint` o podanej liczbie ticków, a 0 kończy jedno i drugie. `raid` ustawia `omen` i `waves` najazdu o numerze `raid`. `battle` ustawia `previously_killed`, przywraca smoka przez `respawn`, za pomocą kryształów `crystals` o tych UUID lub tych wokół jego portalu, przenosi to do etapu `stage` od 0 do 4 lub kończy przy -1, przez `reset` przywraca kryształy na kolumnach, tworzy `gateway`, w `pos`, jeśli je podano, oraz tworzy portal wyjściowy `portal`, otwarty przy 1. `bar` zmienia pasek bossa najazdu o numerze `raid`, a bez niego pasek walki ze smokiem: dowolne z jego właściwości oraz to, komu jest pokazywany, przez `add` i `remove`, czyli listy UUID graczy. `game_event` wywołuje zdarzenie gry `event`, np. `minecraft:step`, w miejscu podanym trzema wartościami double `at`, pochodzące od bytu o uchwycie `by`, jeśli go podano, tak aby usłyszał je sculk. `force` utrzymuje chunk `x`, `z` wczytany, jeśli `forced` ma wartość 1, i zwalnia go przy 0. `ticket` robi to dla wtyczki przez `held`, dopóki go nie zwolni lub nie zakończy działania. `load` wczytuje chunk `x`, `z` w późniejszych tickach i wkrótce potem go zwalnia: `chunk_loaded` informuje, kiedy jest gotowy. `inhabited` ustawia, przez ile ticków `ticks` w pobliżu byli gracze. `resend` wysyła go ponownie graczom, którzy go mają. `save` zapisuje światy. To, co pominięto w `weather` i `border`, pozostaje bez zmian. |

W razie powodzenia zwraca 0.

## feature_look

Co element terenu, np. drzewo, ustawiłby w danym miejscu, bez ustawiania go. Za każdym razem wynik jest inny. Niewczytane chunki wokół liczą się jako powietrze. Zwraca to samo co `block_get`, jeśli nie można odczytać bloku, `not_found` dla nieistniejącego elementu oraz `budget_exceeded` dla elementu z większą liczbą bloków, niż się mieści. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja. |
| `feature` | `str` | ID elementu terenu. |
| `is_placed` | `bool` | Czy jest to ID rozmieszczonego elementu, który sam wybiera miejsca wokół pozycji. |

Wynik: `bytes`. Złożony tag NBT: `placed`, równe 1, jeśli element zostałby tam umieszczony, `blocks`, czyli kolejno X, Y, Z i stan każdego bloku, `data`, czyli lista bytów blokowych, każdy z `pos` i `data`, oraz `entities`, czyli dane bytów.

## chunk_look

Odczytuje jedną część obecnego stanu chunka bez wczytywania go. `state` zawiera `loaded`, `generated`, `forced`, `inhabited`, czyli liczbę ticków z graczami w pobliżu, `ticking`, czyli jaka jego część wykonuje ticki: 0 żadna, 1 bloki, 2 także byty, oraz `tickets`, czyli ID wtyczek utrzymujących go wczytanym. Chunki płaskiego świata, w których nic nie ustawiono, nie są zapisywane, więc liczą się jako `generated` tylko od uruchomienia serwera. `contents` zawiera `block_entities`, czyli kolejno X, Y i Z każdego bytu blokowego. `viewers` zawiera `players`, czyli uchwyty graczy, których klienci go mają. `structures` zawiera `structures`, czyli listę sięgających do niego struktur, każda z `id`, chunkiem początkowym `x`, `z` oraz `pieces`, czyli najniższym i najwyższym narożnikiem każdego elementu, po sześć liczb. Zwraca `bad_argument` dla innej części. Wtyczka natywna otrzymuje `unsupported` dla `state` niewczytanego chunka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |
| `part` | `str` | Która część. |

Wynik: `bytes`. Ta część jako złożony tag NBT.

## chunk_layer

Bloki, biomy lub światło całego wczytanego chunka w jednym wywołaniu. Zwraca `not_found`, jeśli chunk nie jest wczytany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Które z nich. |

Wynik: `bytes`. Sekcje chunka od najniższej. Każda zaczyna się od bajtu: 1, gdy następuje jedna wartość dla całej sekcji, 0, gdy następuje po jednej dla każdego bloku, o indeksie `(y * 16 + z) * 16 + x`. Blok to `u32` w formacie little-endian z numerem stanu, biom tak samo z numerem w rejestrze, a poziom światła to jeden bajt.

## world_open

Otwiera świat, a wywołanie na to czeka, i tworzy go, jeśli nie ma świata o tej nazwie. Jest dostępny do końca wywołania. Świat otwierany już wcześniej zachowuje ustawienia, z którymi go utworzono, niezależnie od podanych teraz: te z jego `data/minecraft/world_gen_settings.dat`, więc liczy się to, co wtyczka zmieniła tam, gdy był zamknięty. Nowy otrzymuje punkt startowy tam, gdzie umieściłaby go podstawowa wersja gry, chyba że wtyczka tworzy część jego terenu. Zwraca `conflict`, jeśli świat o tej nazwie jest otwarty, `io_error`, jeśli nie można go utworzyć lub odczytać, z powodem w dzienniku, oraz `wrong_phase` w trakcie innej pracy ze światami, np. w zdarzeniu dotyczącym bloku, który zmienia się samoczynnie. Wtyczki natywne, nagrania i odtworzenia otrzymują `unsupported`: dla nich świat otwiera `world_create`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID świata w dowolnej przestrzeni nazw. |
| `settings` | `bytes` | Złożony tag NBT: ciąg znaków `dimension_type`, ciąg znaków `generator`, czyli ID ustawień szumu, `minecraft:flat` lub `minecraft:debug`, czyli świat z każdym stanem bloku, long `seed`, złożony tag `flat` z ustawieniami świata płaskiego, takimi jak `generator_settings` w `server.properties`, opcjonalny ciąg znaków `biome`, czyli jedyny biom świata z ustawieniami szumu, oraz opcjonalny bajt `structures`, 0 dla świata bez struktur. Ciąg znaków `like` może wskazać wczytany świat zamiast `dimension_type`, `generator`, `seed` i `flat`. Złożony tag `stem` może zastąpić `dimension_type`, `generator` i `flat`, ale nie obok `like`: to `type` i `generator` świata w postaci, jaką ma wymiar w paczce danych. Bajt `temporary` równy 1 oznacza świat usuwany przy zamknięciu lub, po awarii, przy następnym uruchomieniu: zapisany już świat o tej nazwie daje wtedy `io_error`, a `world_load` i `world_unload` o nim nie informują. Int `made` określa, co wtyczka tworzy sama, `1 << stage` dla etapów `biomes`, `terrain` i `surface_and_carvers` z `WorldgenStage`: o chunku, który na to czeka, informuje `terrain_wanted`. Int `without` określa, czego nie tworzy podstawowa wersja gry: 1 to szum, 2 powierzchnia, 4 jaskinie, 8 elementy terenu i to, z czego zbudowane są struktury, a 16 moby, z którymi pojawia się chunk. Żadna z tych wartości nie jest zapisywana ze światem, który otwarty bez nich w całości tworzy podstawowa wersja gry. `rules` to złożony tag z bajtem, 1 lub 0, dla `pvp`, `spawn_mobs` lub obu, które nowy świat ma wtedy własne. Świat już istniejący lub skopiowany ze starszego zachowuje swoje. Ciąg znaków `older` to nazwa świata utworzonego przez wtyczkę na serwerze Bukkit sprzed 26.1, którego folder leży obok świata serwera. Jeśli `name` nie ma jeszcze folderu, serwer kopiuje tamten w obecnym układzie, z ziarnem, punktem startowym, czasem, pogodą, poziomem trudności, granicą i biletami chunków, jakie miał, i otwiera kopię. Starszy folder nigdy się nie zmienia. Jeśli nie można go skopiować lub trwa to dłużej niż dziesięć sekund, gdy gracze są online, zwracane jest `io_error`. Wymaga to `whole_world`, a bez niego odpowiedzią jest `denied`. |

Wynik: [`handle:world`](README.md#handles). Świat.

## world_close

Zamyka świat otwarty przez wtyczkę, a wywołanie na to czeka. Z `whole_world` zamyka też Nether lub End serwera, które otworzą się ponownie takie, jakie były, przez `world_open` lub przy następnym uruchomieniu. Uchwyt przestaje potem istnieć. Najpierw wykonywane jest to, co wywołanie zrobiło wcześniej: gracze wysłani do innego świata są już poza nim, a przy `save` zapisywane jest też to, co w nim zmieniono. Wtyczki dowiadują się o `player_change_world` tych graczy po zakończeniu wywołania. Zwraca `conflict`, jeśli jest w nim gracz, `denied` dla Nadziemia, a bez tego uprawnienia także dla Netheru i Endu, `io_error`, jeśli nie można go zapisać, a poza tym to samo co `world_open`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `save` | `bool` | Czy zapisać zmiany w świecie. Bez tego po ponownym otwarciu jest taki, jak przy ostatnim zapisie, a serwer sam zapisuje świat co kilka minut. |

W razie powodzenia zwraca 0.

## terrain_next

Następny chunk czekający na tę wtyczkę w świecie, który otworzyła z `made`. Wątek roboczy chunków czeka z nim, aż `terrain_make` poda odpowiedź. Zwraca `not_found`, jeśli żaden nie czeka. O czekającym chunku informuje zdarzenie `terrain_wanted`. `chunk_load` nie może czekać na taki chunk i zwraca 0: wtyczka tworzy wtedy to, co czeka, i wczytuje go ponownie. Wtyczki natywne otrzymują `unsupported`: dla nich teren tworzy dostawca `worldgen`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Złożony tag NBT: long `id`, ciąg znaków `name`, czyli ID świata, wartości int `x` i `z`, int `stage`, czyli `WorldgenStage`, wartości int `min_y` i `height`, tablica bajtów `biomes`, a jeśli podstawowa wersja gry już coś utworzyła, także tablica bajtów `blocks`, obie w postaci przyjmowanej przez `terrain_make`.

## terrain_make

Nadaje chunkowi zwróconemu przez `terrain_next` bloki i biomy oraz pozwala kontynuować jego generowanie. Zwraca `not_found`, jeśli chunk już nie czeka, oraz `bad_argument` dla bloków lub biomów, które nie pasują do chunku tego świata. Chunk wtedy nadal czeka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `u64` | `id` chunku. |
| `blocks` | `bytes` | Bloki chunku, sekcja po sekcji od najniższej, lub nic, aby je pozostawić. Każda zaczyna się od bajtu: 1, jeśli następuje jeden stan dla całej sekcji, 0, jeśli po jednym dla każdego bloku, pod indeksem `(y * 16 + z) * 16 + x`. Stan to `u32` w formacie little-endian. |
| `biomes` | `bytes` | Jego biomy w tej samej postaci, po 64 na sekcję, jeden na każde 4 bloki w każdym kierunku, pod indeksem `(y * 4 + z) * 4 + x`, lub nic, aby je pozostawić. |
| `again` | `bool` | Czy pytać wtyczkę o ten etap dla pozostałych chunków świata. Bez tego od tej chwili pozostają takie, jakie są. |

W razie powodzenia zwraca 0.

## loot_look

Co daje tabela łupów, losowana z generatora wtyczki, bez umieszczania tego gdziekolwiek. Zwraca `not_found` dla nieistniejącej tabeli. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, w którym odbywa się losowanie. |
| `roll` | `bytes` | Złożony tag NBT z ID tabeli w `table` i z `pos`, czyli trzema wartościami double określającymi miejsce losowania. Bez `pos` wraca tylko `type` tabeli. `random` to stan generatora jako long, `luck` to float, `this` to uchwyt bytu, którego dotyczą łupy, a `killer` gracza, który go zabił. `filled` rozkłada łupy po slotach pojemnika: po bajcie na slot, 1, jeśli coś w nim jest. |

Wynik: `bytes`. Złożony tag NBT: `type` tabeli, `items`, czyli stosy, a jeśli podano `filled`, także `slots`, czyli slot dla każdego z nich, i `over`, równe 1, gdy było ich więcej, niż się mieści, oraz `random`, czyli stan generatora po losowaniu.

## template_read

Odczytuje szablon struktury w postaci z jego pliku: z paczek danych lub z folderu `generated` świata. Zwraca `not_found` dla nieistniejącego. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID szablonu, np. `minecraft:igloo/top`. |

Wynik: `bytes`. Szablon jako złożony tag NBT.

## template_look

Co szablon struktury ustawiłby w danym miejscu, bez ustawiania tego. Niewczytane chunki liczą się jako powietrze. Zwraca `bad_argument` dla niepoprawnego szablonu. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `template` | `bytes` | Złożony tag NBT z szablonem i sposobem jego umieszczenia. `size` podaje liczbę bloków wzdłuż X, Y i Z, najwyżej po 96, a `states` ich stany wzdłuż X, potem Z, potem Y, z wartością -1 tam, gdzie szablon pozostawia blok bez zmian. `data` wymienia byty blokowe, każdy z `at`, czyli miejscem w `states`, i `data`, a `entities` byty, każdy z `pos`, czyli trzema wartościami double, `block`, czyli trzema wartościami int, i `data`. `pos` określa położenie pierwszego narożnika, `rotation` to `none`, `clockwise_90`, `180` lub `counterclockwise_90`, `mirror` to `none`, `left_right` lub `front_back`, `integrity` to część zachowywanych bloków, od 0 do 1, wybieranych według wartości long `seed`, a `with_entities` równe 0 pomija byty. |

Wynik: `bytes`. Złożony tag NBT: `placed`, równe 1, jeśli szablon zostałby umieszczony, `from` i `size`, czyli zajmowany prostopadłościan, `states`, czyli czym byłby każdy blok prostopadłościanu, w tej samej kolejności, z wartością -1 tam, gdzie nic się nie zmienia, `beside`, czyli X, Y, Z i stan każdego bloku dookoła, który zmienia się wraz z nim, `data`, czyli lista bytów blokowych, każdy z `pos` i `data`, `entities`, czyli dane bytów z ich `Pos`, oraz `random`, czyli stan użytego generatora po losowaniu.

## map_look

Odczytuje jedną część mapy. `view` zawiera środek `x` i `z`, `scale` od 0 do 4, `dimension`, czyli ID świata mapy, `tracking` i `unlimited`, czyli czy pokazuje graczy, także odległych, `locked` oraz `drawn`, czyli ID rysującej ją wtyczki, jeśli taka jest. `picture` zawiera `colors`, czyli bajt na każdy ze 128 na 128 pikseli, wiersz po wierszu, i `icons`, czyli to, co się na niej znajduje, każde z `type`, czyli ID w `minecraft:map_decoration_type`, `x` i `y` od -128 do 127, `rotation` od 0 do 15 i `name`, jeśli ma nazwę. Zwraca `not_found` dla nieistniejącej mapy. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | Numer mapy, który przedmiot ma w `minecraft:map_id`. |
| `part` | `str` | Która część. |

Wynik: `bytes`. Ta część jako złożony tag NBT.

## map_change

Natychmiast tworzy lub zmienia mapę. Zwraca `not_found` dla nieistniejącej mapy. Mogą to robić tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `act` | `bytes` | Złożony tag NBT, którego `act` określa czynność. `make` tworzy mapę świata `world`, czyli uchwytu, wokół `x`, `z`, z `scale`, `tracking` i `unlimited` takimi jak w `map_look`. `explore` tworzy mapę pokazującą zarys terenu, tak jak mapa odkrywcy, świata `world` wokół `x`, `z` w skali `scale`. `set` nadaje mapie `map` te z wartości `x`, `z`, `scale`, `world`, `tracking`, `unlimited` i `locked`, które podano. `draw` określa w `drawn`, czy wtyczka sama rysuje mapę `map`. Takiej mapy serwer nikomu nie wysyła: `map_wanted` prosi o nią wtyczkę, a ta pokazuje ją za pomocą `show_map` z `entity_act`. |

Wynik: `bytes`. Złożony tag NBT z numerem mapy w `map`.

## structure_look

Co struktura utworzona w danym miejscu ustawiłaby w jednym chunku, bez ustawiania tego. Jest to struktura, którą temu miejscu przypisuje ziarno świata, w dowolnym biomie. Jeśli w ciągu jednego ticka pytasz kolejno o jej chunki, pozostaje ta sama, a jej części zachowują wysokość nadaną przez pierwszy chunk. Niewczytane chunki liczą się jako powietrze. Zwraca `not_found` dla nieistniejącej struktury, `bad_argument` dla miejsca poza światem i `budget_exceeded` dla chunku z większą liczbą bloków, niż się mieści. Mogą o to pytać tylko wtyczki WebAssembly, a wtyczka natywna otrzymuje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Pozycja. Struktura zaczyna się w chunku tej pozycji. |
| `structure` | `str` | ID struktury. |
| `chunk_x` | `i32` | Współrzędna X chunku. Odpowiedź dla każdego chunku zawiera `box`, także dla takiego, w którym struktury nie ma. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |

Wynik: `bytes`. Złożony tag NBT: `placed`, równe 1, jeśli struktura może się tam znaleźć, `box`, czyli najniższy i najwyższy narożnik całości, oraz to, co ustawiłaby w chunku: `blocks`, `data` i `entities` takie jak w `feature_look`.

## data_upgrade

Część świata zapisana przez starszą wersję Minecrafta, w postaci używanej przez obecną. `kind` to `block_state`, `block_entity`, `entity`, `chunk`, `player` lub `structure` albo `item_name` lub `biome`, które mają swoje ID w `id`. Chunk może mieć `dimension` w `__context`, gdzie umieszcza je Minecraft. Część równie nowa wraca bez zmian. Zwraca `bad_argument` dla nieistniejącego rodzaju i dla części, której Minecraft nie potrafi zaktualizować. Dla stosu przedmiotów służy `item_upgrade`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | `str` | Rodzaj obiektu. |
| `data` | `bytes` | Ta część, złożony tag NBT w postaci z tamtej wersji. |
| `version` | `i32` | Wersja danych tamtej wersji, np. 3700 dla 1.20.4. |

Wynik: `bytes`. Zaktualizowana część jako złożony tag NBT.

## chunks_load

Wczytuje kilka chunków przed powrotem, tak jak `chunk_load` wczytuje jeden, a nowe tworzy równolegle. Zwraca `budget_exceeded` dla więcej niż 4096.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunks` | `bytes` | X i Z każdego chunka jako `i32` w formacie little-endian. |

Wynik: `u32`. Ile z nich jest teraz wczytanych. Mniej, niż zażądano, jeśli serwer nie może czekać lub wykorzystał już dozwolony czas oczekiwania w tym ticku.

## world_move_out

Przenosi katalog świata, który nie jest otwarty, do katalogu danych wtyczki, a wywołanie na to czeka. Służy wtyczkom, które zachowują stary świat, gdy tworzą nowy o tej samej nazwie. Odbywa się to w jednym kroku, więc jeśli serwer w tym czasie się zatrzyma, świat będzie albo w starym, albo w nowym miejscu. Gdy katalog danych jest na innym dysku, świat jest najpierw kopiowany, a potem usuwany, więc zatrzymanie między tymi krokami pozostawia obie kopie. W przypadku katalogu, którego nie utworzył serwer, wtyczka potrzebuje też `whole_world`. Zwraca `conflict`, gdy pod tą ścieżką już coś jest, `not_found`, gdy takiego świata nie ma lub brakuje katalogu nad tą ścieżką, a poza tym to samo co `world_remove` i `data_folder_make`. Powód podaje `last_error`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID świata, w dowolnej przestrzeni nazw. |
| `path` | `str` | Miejsce katalogu w katalogu danych, według zasad `data_folder_make`. |

W razie powodzenia zwraca 0.

## world_remove

Usuwa folder świata, który nie jest otwarty, a wywołanie na to czeka. Nazwy można potem użyć dla nowego świata. Folder jest najpierw odsuwany na bok w jednym kroku, więc jeśli serwer się w tym czasie zatrzyma, świat pozostanie w całości albo zniknie. W przypadku folderu, którego nie utworzył serwer, np. skopiowanego ręcznie, wtyczka potrzebuje też `whole_world`. Zwraca `not_found`, jeśli nie ma takiego folderu, `denied` bez tego uprawnienia lub dla Nadziemia, `conflict`, jeśli świat jest otwarty lub właśnie się otwiera, przechowuje go dostawca zapisu albo w jego folderze jest inny świat lub dowiązanie, `io_error`, jeśli zawodzi dysk, a poza tym to samo co `world_open`. Powód podaje `last_error`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID świata w dowolnej przestrzeni nazw. |

W razie powodzenia zwraca 0.

## world_clone

Kopiuje folder świata pod nową nazwę, a wywołanie na to czeka. Kopiowane są chunki, moby, punkty zainteresowania i dane oraz ustawienia, z którymi świat utworzono, a kopię otwiera `world_open`. Otwarty świat jest najpierw zapisywany. Kopia powstaje obok swojego miejsca i zostaje przeniesiona w całości, więc jeśli serwer się w tym czasie zatrzyma, nie pozostawi żadnej. W przypadku folderu, którego nie utworzył serwer, wtyczka potrzebuje też `whole_world`. Zwraca `not_found`, jeśli nie ma takiego świata, `conflict`, jeśli nowa nazwa jest zajęta lub świat przechowuje dostawca zapisu, `io_error`, jeśli nie można go zapisać lub zawodzi dysk, a poza tym to samo co `world_remove`. Powód podaje `last_error`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `str` | ID kopiowanego świata, otwartego lub nie. |
| `to` | `str` | ID kopii w dowolnej przestrzeni nazw. |

W razie powodzenia zwraca 0.
