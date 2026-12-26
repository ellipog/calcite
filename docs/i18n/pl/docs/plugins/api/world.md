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

Identyfikator wymiaru świata.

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
| `settings` | `bytes` | Złożony tag NBT zawierający ciąg znaków `dimension_type`, ciąg znaków `generator` (identyfikator ustawień szumu z podstawowej wersji gry), liczbę typu long `seed`, opcjonalny ciąg znaków `storage` (domyślnie `anvil` lub nazwa podana przez wtyczkę w `storage_claim`) oraz opcjonalny ciąg znaków `source` (nazwa szablonu Anvil, używana tylko z `anvil` i tylko wtedy, gdy świat docelowy jeszcze nie istnieje). Od wersji API 1.11 można w ciągu znaków `like` podać nazwę wczytanego świata zamiast `dimension_type`, `generator` i `seed`. Nowy świat jest wtedy generowany tak samo jak wskazany świat, bez ujawniania wtyczce jego ziarna. |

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
| `kinds` | `u32` | Wartość 1 oznacza bloki. Dodaj 2 dla slotów pojemników i danych bytów blokowych, 4 dla upuszczonych przedmiotów oraz 8 dla ramek na przedmioty, obrazów, stojaków na zbroję, łodzi, wagoników i kryształów Endu. Podaj 0, aby zakończyć obserwację. |

W razie powodzenia zwraca 0.

## world_changes_read

Odczytuje stronę zmian zachowanych dla obserwowanego świata w kolejności od najstarszej. Inne wtyczki nadal mogą odczytać te same zmiany. Żądając zmian od określonego numeru, wtyczka sygnalizuje, że nie potrzebuje już wcześniejszych wpisów. Serwer usuwa je, gdy potwierdzą to wszystkie wtyczki obserwujące ten świat. Przechowuje najwyżej 262,144 zmiany lub 32 MiB danych. Po przekroczeniu któregokolwiek limitu usuwa najstarsze zmiany, które na stronie są liczone jako pominięte. Nowy dziennik powstaje przy uruchomieniu serwera, ponownym wczytaniu świata lub rozpoczęciu obserwacji świata, którego nie obserwowała żadna wtyczka. Podanie numeru z wcześniejszego dziennika zwraca stronę zaczynającą się od najstarszej zachowanej zmiany i liczbę pominiętych zmian równą 9,223,372,036,854,775,807, ponieważ w międzyczasie nikt ich nie zliczał. Funkcja zwraca `not_found` dla świata, którego ta wtyczka jeszcze nie obserwuje, oraz `wrong_phase` w wywołaniu, które nie może odczytać danych świata.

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

Wynik: `bytes`. Dane są zapisane w porządku little-endian. Kolejne pola to `i64` numer, od którego należy zacząć następny odczyt, `i64` numer pierwszej zmiany na tej stronie, `i64` liczba pominiętych zmian, `i64` liczba zmian nadal oczekujących oraz `i32` liczby zmian i przyczyn. Każda zmiana zajmuje 56 bajtów i zawiera kolejno `i64` czas gry, `i32` współrzędne x, y i z, `u32` poprzedni i nowy stan bloku, `i32` slot lub -1, `i32` rodzaj zmiany (0 blok, 1 dane bytu blokowego, 2 slot, 3 przedmiot upuszczony w świecie, 4 podniesiony przez gracza, moba lub lej, 5 połączony z innym, 6 utracony, 7 umieszczenie ramki na przedmiot, obrazu, stojaka na zbroję, łodzi, wagonika lub kryształu Endu, 8 zniknięcie takiego obiektu), `i32` indeks przyczyny, `i32` długości danych sprzed zmiany i po niej oraz 8 bajtów zerowych. Każdy wpis przyczyny zawiera kolejno `i32` kod przyczyny, `i32` flagi (1 podano sprawcę, 2 podano miejsce), UUID sprawcy jako dwie liczby `i64`, `i32` współrzędne źródłowe x, y i z, a następnie typ bytu i identyfikator wtyczki. Dla każdego z tych dwóch ciągów najpierw zapisana jest długość typu `i32`, a następnie dane w kodowaniu UTF-8. Dalej znajdują się w tej samej kolejności dane każdej zmiany sprzed jej wystąpienia i po niej, w formacie NBT. Dla przedmiotu dane po zmianie to stos, a dane sprzed zmiany to dwa identyfikatory UUID, każdy w postaci dwóch liczb `i64`. Pierwszy należy do samego przedmiotu, drugi do gracza lub moba, który go wyrzucił w przypadku rodzaju 3, albo do przedmiotu, z którym się połączył w przypadku rodzaju 5. W pozostałych przypadkach drugi identyfikator wypełniają zera. Kody przyczyn odpowiadają kodom z `world_guards_set`, a dodatkowo 0 oznacza inną przyczynę, 1 gracza, 2 wtyczkę, 3 polecenie (sprawcą jest gracz, który je wydał), 19 lej, 28 redstone, 29 portal i 30 przedmiot, który leżał zbyt długo. Dla rodzajów 7 i 8 UUID bytu jest podany tak jak UUID przedmiotu, a dane bytu są zapisane jako dane po zmianie.

## world_guards_set

Zastępuje zestaw obszarów chronionych przez tę wtyczkę w danym świecie. Na każdym wątku przetwarzającym ticki świata serwer sam egzekwuje zakazy obowiązujące w obszarze, bez wywoływania wtyczki. Ochrona działa nawet po wyłączeniu wtyczki z powodu błędu lub przekroczenia limitu zasobów. Obszary obowiązują od następnego ticka do zastąpienia ich nowymi lub zwolnienia wtyczki. Przetrwają przeładowanie i ponowne uruchomienie serwera, ponieważ są zapisywane wraz ze światem i obowiązują jeszcze przed jego pierwszym tickiem. Obszary nieobecnej wtyczki czekają na jej powrót. Spośród obszarów danej wtyczki, które mają regułę dla danej przyczyny, decyduje obszar o najwyższym priorytecie. Przy równych priorytetach wygrywa zakaz. Żadna wtyczka nie może zezwolić w swoim obszarze na coś, czego zabrania inna. Dla obszaru można podać następujące przyczyny zmian bloków. Kod 2 oznacza zmiany wprowadzane przez inną wtyczkę, 3 zmiany wywołane poleceniem, 4 TNT, 5 creepery, 6 kule ognia, 7 Withera, 8 inne eksplozje, 9 rozprzestrzenianie się ognia, 10 spalanie bloków, 11 zapłon od lawy, 12 pioruny, 13 wodę, 14 lawę, 15 przemianę lawy lub wody w kamień albo lód, 16 tłoki, 17 spadające bloki, 18 dozowniki, 20 moby, 21 wzrost, także po użyciu mączki kostnej, 22 rozprzestrzenianie się trawy, grzybów i sculku, 23 obumieranie liści, koralowców, trawy i nylium, 24 powstawanie śniegu i lodu, 25 topnienie śniegu i lodu, 26 wysychanie pola uprawnego, a 27 utlenianie się miedzi. Cztery kolejne kody dotyczą innych zdarzeń niż zmiany bloków. Kod 32 oznacza zadanie obrażeń innemu graczowi, gdy co najmniej jeden z graczy jest w obszarze, 33 pojawienie się mobów w sposób naturalny lub z generatora, 34 dowolne obrażenia gracza, a 35 uszkodzenie ramek na przedmioty, obrazów, stojaków na zbroję, pojazdów i kryształów Endu przez pocisk, moba lub eksplozję. Kolejne kody dotyczą czynności graczy, których można zabronić wszystkim poza członkami obszaru. Kod 36 oznacza niszczenie bloków, wiszących bytów, stojaków i pojazdów, 37 ich umieszczanie lub modyfikowanie, 38 korzystanie z drzwi, przycisków, dźwigni, łóżek i stanowisk pracy, 39 otwieranie pojemników na przedmioty (książkę na pulpicie nadal można czytać), 40 korzystanie z mobów i pojazdów, 41 zadawanie obrażeń zwierzętom, 42 zadawanie obrażeń potworom, 43 deptanie pól uprawnych, żółwich jaj i lodu, 44 aktywowanie płyt naciskowych, linek i dużych spadkoliści, 45 wejście do obszaru, a 46 wyjście z niego, zarówno pieszo, jak i podczas jazdy, przez portal lub w wyniku przeniesienia przez inną wtyczkę. Kod 47 oznacza upuszczanie przedmiotów, 48 ich podnoszenie, a 49 teleportację enderperłą lub owocem refrenusu z obszaru lub do niego. Do tej grupy należy też kod 53, czyli przybycie do obszaru przez teleportację poleceniem, dołączenie do gry lub odrodzenie. Gracz, który miałby tam dołączyć do gry lub się odrodzić, trafia do punktu startowego świata, nawet jeśli tam również obowiązuje zakaz. Trafienie bloku pociskiem wystrzelonym przez gracza liczy się jako działanie tego gracza, nawet gdy opuści już grę. To samo dotyczy aktywowania elementu z grupy 44 przez wierzchowca lub pojazd gracza. Pocisków wystrzelonych przez dozowniki lub moby ani upuszczonych przedmiotów nie przypisuje się żadnemu graczowi. Członków obszaru nie dotyczą też zakazy 2 i 3. Własne obszary wtyczki nigdy nie blokują jej działań. Pozostałe kody dotyczą również członków obszaru. Kod 50 oznacza obrażenia gracza od upadku, 51 obrażenia gracza zadane przez moba, 52 pojawianie się potworów tam, gdzie mogą pojawiać się inne moby, 54 odzyskiwanie zdrowia dzięki jedzeniu lub na pokojowym poziomie trudności, a 55 narastanie głodu. Zarówno 2, jak i 3 obejmują dodawanie, przenoszenie, ranienie i usuwanie bytów innych niż gracze oraz zmiany ich danych i przedmiotów. Eksplozja zablokowana w obszarze pozostawia też bez zmian znajdujące się w nim ramki na przedmioty, obrazy, stojaki, pojazdy i upuszczone przedmioty. Funkcja zwraca `bad_argument`, jeśli definicja obszaru jest nieprawidłowa, komunikat jest za długi do wyświetlenia lub podano inną przyczynę.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `boxes` | `bytes` | Dane w formacie little-endian, maksymalnie 65,536 obszarów i 8 MiB. Pusty zestaw wyłącza ochronę. Na początku znajdują się liczby obszarów, grup, wierzchołków i komunikatów typu `u32`, identyfikator typu `u32` wskazujący grupę zwolnioną z zakazów we wszystkich obszarach oraz liczba list mobów typu `u32`. Dalej na każdy obszar przypada 80 bajtów. Kolejne pola to najmniejsze współrzędne x, y i z typu `i32`, największe współrzędne x, y i z typu `i32` (oba narożniki należą do obszaru), priorytet typu `i32`, grupa członków typu `u32`, indeks typu `u32` wskazujący pierwszy wierzchołek wielokąta ograniczającego obszar i liczba wierzchołków typu `u32` od 3 do 1,024 lub 0 dla całego prostopadłościanu, numer typu `u32` wskazujący komunikat wyświetlany graczowi przy odmowie oraz znacznik typu `u32` zgłaszany przez `player_boxes_changed` lub 0. Następnie podaje się trzy maski typu `u64` z jednym bitem na przyczynę, `1 << cause`. Określają one kolejno przyczyny zabronione, dozwolone i zabronione tylko wtedy, gdy źródło leży poza obszarem. Ostatnia maska nie może zawierać kodów 2, 3 ani kodów od 36 wzwyż. Dalej znajduje się numer typu `u32` wskazujący listę mobów, których dotyczą kody 33 i 52, lub 0 dla wszystkich mobów, a na końcu 4 bajty zerowe. Po obszarach zapisuje się kolejno grupy, wierzchołki, komunikaty i listy mobów. Każda grupa zawiera liczbę graczy typu `u32`, 4 bajty zerowe oraz UUID graczy, każdy jako dwie liczby typu `i64`. Każdy wierzchołek zawiera współrzędne x i z typu `i32`. Każdy komunikat zawiera długość typu `u32` oraz tekst w UTF-8, który może zajmować najwyżej 65,535 bajtów w kodowaniu Modified UTF-8. Każda lista mobów zawiera liczbę wpisów typu `u32` i identyfikatory typów bytów zapisane tak jak komunikaty. Grupy, komunikaty i listy są numerowane od 1, a 0 oznacza brak. |

W razie powodzenia zwraca 0.

## world_edit

Dodaje do kolejki edycję dowolnej liczby bloków, biomów i bytów w dowolnym miejscu świata. Edycja rozpoczyna się w następnym ticku. Serwer zmienia bloki w podanej kolejności, najwyżej `rate` na tick, wczytuje chunki w miarę potrzeb i kontynuuje pracę nawet po zwolnieniu wtyczki. Zastępowane bloki nie upuszczają żadnych przedmiotów, niezależnie od zawartości. Jeśli blok różni się od oczekiwanego lub inna wtyczka chroni obszar przed zmianą, serwer pozostawia blok bez zmian i odnotowuje konflikt. Za pomocą `world_edit_read` sprawdzisz postęp i pobierzesz wiersze pozwalające cofnąć edycję. W rejestrze zmian serwer wskazuje jako przyczynę wtyczkę i `actor`. Po ponownym uruchomieniu serwer nie wznawia przerwanej edycji. Edycja zatrzymuje się także wtedy, gdy zabraknie miejsca na wiersze cofania. Funkcja zwraca `budget_exceeded`, gdy edycje i wiersze cofania tej wtyczki zajmują w świecie 64 MiB, oraz `bad_argument` w przypadku nieprawidłowych wierszy, nieznanego stanu bloku lub wysokości poza granicami świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `flags` | `u32` | Flagi `BLOCK_UPDATE_*` dla każdego bloku, takie jak w `block_set`. Bit 31 wyłącza zapisywanie wierszy cofania. |
| `rate` | `i32` | Maksymalna liczba bloków zmienianych w jednym ticku, od 1 do 65,536. Wszystkie edycje w danym świecie mają wspólny limit 65,536. |
| `actor_most` | `i64` | Bardziej znacząca połowa UUID gracza, dla którego wykonywana jest edycja, lub 0. |
| `actor_least` | `i64` | Mniej znacząca połowa identyfikatora lub 0. |
| `rows` | `bytes` | Bloki w formacie little-endian. Każdy wiersz zawiera współrzędne x, y i z typu `i32`, oczekiwany stan bieżący typu `u32` lub 0xFFFFFFFF dla dowolnego stanu, stan docelowy typu `u32`, a następnie długość danych bytu blokowego typu `i32` i same dane w postaci złożonego tagu NBT. Ujemna długość oznacza inny rodzaj wiersza. Wartość -1 ustawia rząd bloków w kierunku wschodnim, a po niej następuje liczba bloków typu `i32`. Wartość -2 ustawia biom w kolejnych komórkach o wymiarach 4 na 4 na 4, licząc w górę. Pole stanu zawiera identyfikator biomu w rejestrze, a kolejne pole typu `i32` określa liczbę komórek. Wartość -3 dodaje byt, a po niej następuje długość jego danych NBT typu `i32` i same dane NBT. Wartość -4 usuwa byt wraz ze wszystkimi pasażerami poza graczami, a po niej następuje UUID bytu w postaci dwóch liczb typu `i64`. |

Wynik: `i64`. Numer edycji.

## world_edit_read

Zwraca postęp jednej z edycji tej wtyczki, a po jej zakończeniu także wiersze cofania, począwszy od ostatnio zmienionego bloku. W przypadku `world_copy` zwraca skopiowaną zawartość. Aby cofnąć edycję, przekaż te wiersze do `world_edit`. Każdy wiersz wymaga stanu bloku pozostawionego przez edycję, więc późniejsze zmiany zostają zachowane. Serwer przechowuje zakończoną edycję przez 12,000 ticków. Funkcja zwraca `not_found` dla każdej innej edycji, a także w ticku, w którym edycja trafiła do kolejki.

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
| `from` | `i64` | Liczba wierszy cofania do pominięcia podana na poprzedniej stronie lub 0. |
| `most` | `i32` | Maksymalna liczba wierszy cofania do odczytania, od 0 do 65,536. Strona zawiera najwyżej 1 MiB danych lub jeden większy wiersz. |

Wynik: `bytes`. Dane w formacie little-endian. Najpierw stan typu `i32` (0 oczekuje, 1 w toku, 2 zakończona, 3 zatrzymana), 4 bajty zerowe, a następnie liczby typu `i64` określające kolejno liczbę bloków już przetworzonych, wszystkich bloków, bloków zmienionych, konfliktów, nieudanych operacji na blokach, wierszy cofania do pominięcia przy następnym odczycie i wszystkich wierszy cofania. Dalej znajdują się wiersze cofania w formacie przyjmowanym przez `world_edit`.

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

Zleca skopiowanie dowolnego prostopadłościennego obszaru świata do wierszy w formacie przyjmowanym przez `world_edit`. Kopiowanie rozpoczyna się w następnym ticku. W każdym ticku serwer odczytuje najwyżej `rate` bloków i w miarę potrzeby wczytuje kolejne chunki. Postęp sprawdzisz za pomocą `world_edit_read`. Po zakończeniu kopiowania funkcja ta zwraca wiersze w kolejności kopiowania. Usuń kopię za pomocą `world_edit_end`. Kopia nie uwzględnia zmian wprowadzonych po odczytaniu danego miejsca. Aby wkleić zawartość w innym miejscu, dodaj to samo przesunięcie do pozycji w każdym wierszu. Kopiowanie zatrzymuje się, gdy kopia wraz z edycjami tej wtyczki przekroczyłaby 64 MiB. Funkcja zwraca `budget_exceeded` dla obszaru większego niż 268,435,456 bloków lub przy braku miejsca oraz `bad_argument`, jeśli narożniki podano w odwrotnej kolejności lub obszar wykracza poza świat.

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
| `kinds` | `u32` | Dodatkowe dane do skopiowania oprócz bloków i danych bytów blokowych. Wartość 1 oznacza biomy, a 2 byty z wyjątkiem graczy. |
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
| `particle` | `bytes` | Bezimienny tag złożony w binarnym formacie NBT zawierający `type` i opcje tego typu, jak w `/particle`. |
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

Odczytuje regułę gry we wczytanym świecie. Światy mają wspólne reguły, ale `pvp` i `spawn_mobs` zwracają wartości ustawione dla danego świata przez `world_set_pvp` i `world_set_spawning`. Funkcja zwraca `not_found`, jeśli serwer nie zna reguły lub wymagany przez nią eksperyment jest wyłączony, `stale_handle`, jeśli świat nie jest wczytany, `pending`, jeśli nadal trwa otwieranie świata, `io_error`, jeśli nie udało się go otworzyć, `bad_handle`, jeśli uchwyt nie wskazuje świata, oraz `wrong_phase` podczas ładowania wtyczki.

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

## world_look

Leser én del av en innlastet verden, der det dette kallet og kallene før det har gjort med den er regnet med. `time` har `clock`, klokken den går etter, der den har en, `time`, tikkene på den klokken, eller 0 uten klokke, `paused` der den står stille, `rate`, hvor fort den går, `game_time`, `fixed` der dagen står stille, og `bright` der himmelen er så lys at ingen kan sove. `weather` har `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `rules` har serverens spillregler, der av/på-regler er en byte. `settings` har `dimension_type`, `seed`, `difficulty`, `hardcore`, `pvp`, `spawning`, `sea_level`, `logical_height`, `scale`, `ambient_light`, `sky_light`, `ceiling`, `flat`, `autosave`, `view_distance`, `simulation_distance`, `structures`, som er 1 der det lages strukturer, `weather`, som er 1 der det kan regne, og `made` og `without` slik `world_open` fikk dem, eller 0. `spawning` har `monsters` og `animals`, 1 der de dukker opp av seg selv, og `limits` og `every`, hvor mange det kan være per spiller og hvor mange tick det går mellom hver gang det kommer flere, for `monster`, `creature`, `ambient`, `axolotls`, `underground_water_creature`, `water_creature` og `water_ambient` i tur og orden. `ticks` har serverens tickhastighet, `rate`, om den er frosset, `frozen`, eller spurter, `sprinting`, hvor mange `steps` og hvor mye av en `sprint` som gjenstår, hvor lang tid de siste tickene tok, `times`, og snittet, `average`, i nanosekunder. `raids` har `raids`, hvert med nummeret sitt, `raid`, `started`, `status`, som er `ongoing`, `victory`, `loss` eller `stopped`, `ticks`, `omen`, hvor mange av bølgene, `waves`, som har kommet, `spawned`, `pos`, UUID-ene til heltene, `heroes`, handlene til angriperne, `raiders`, og helsen deres til sammen, `health`. `battle` har, i en verden med en dragekamp, `killed`, `previously_killed`, UUID-en til dragen, `dragon`, hvor utgangsportalen er, `portal`, hvor langt den er kommet med å vende tilbake, `stage`, 0 til 4, hvor mange `gateways` som gjenstår, og UUID-ene til krystallene som henter den tilbake, `crystals`. Begge har en `bar`, bosslinjen på skjermen til spillerne: `title`, `color` og `style`, hver et tall, `flags`, 1 for mørk himmel, 2 for musikk og 4 for tåke, lagt sammen, `visible`, `progress` og UUID-ene til spillerne som ser den, `players`. `border` har `damage` for hver blokk forbi `buffer`, `warning_distance` og `warning_time` i tikk. `spawn` har `pos`, `yaw` og `pitch`, eller bare `height`, Y-en generatoren ville hatt den på, der verdenen ikke har fått noen. `spawn` sier også med `first` om spillere kommer til denne verdenen først. `generator` har `stem`, som er verdenens `type` og `generator` slik en dimensjon i en datapakke har dem, `seed`, `structures` og `server`, som er 1 for en verden serveren lager av seg selv. `chunks` har chunkene som er lastet inn, `loaded`, og de som holdes innlastet, `forced`, pakket som `x & 0xFFFFFFFF | z << 32`. Gir `bad_argument` for andre deler.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `part` | `str` | Hvilken del. |

Wynik: `bytes`. Delen som et NBT-compound.

## world_change

Endrer noe ved en innlastet verden ved tick-barrieren etter et vellykket kall. `world_look` viser det med en gang. Gir `not_found` for en spillregel som ikke finnes, `unsupported` for en klokke eller et vær verdenen ikke har, og `bad_argument` for alt annet som ikke går.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Den innlastede verdenen. |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `rule` setter serverens spillregel `rule` til `value`, 1 eller 0 for av/på, eller verdenens egen hvis det er `pvp` eller `spawn_mobs` og en plugin har laget verdenen. `time` stiller klokken i verdenen til `time` tikk. `weather` setter `raining`, `thundering` og hvor mange tikk klarværet, `clear`, regnet, `rain`, og tordenen, `thunder`, varer til. `spawn` setter startstedet: `pos`, `yaw` og `pitch`. Spillere starter bare der i oververdenen. Med `first` satt til 1 kommer spillere til den verdenen først fra nå av. `border` setter `damage`, `buffer`, `warning_distance` og `warning_time`. `clock` stanser verdenens klokke med `paused` eller gir den en annen `rate`. `autosave` sier om verdenen lagres av seg selv. `distances` setter hvor langt spillerne ser i den, `view`, og hvor langt fra dem den går, `simulation`, 2 til 32 chunker, eller -1 for serverens egen. `spawning` sier om `monsters` og `animals` dukker opp av seg selv, og setter `limit` og `every` for én `category`, for eksempel `minecraft:monster`, eller -1 for spillets egne. `ticks` setter serverens tickhastighet, `rate`, fryser den med `frozen`, og lar den gå `steps` tick mens den er frosset eller en `sprint` på så mange tick, der 0 stopper begge. `raid` setter `omen` og `waves` for raidet med nummeret `raid`. `battle` setter `previously_killed`, henter dragen tilbake med `respawn`, med krystallene som har disse UUID-ene, `crystals`, eller dem rundt portalen, tar det til et trinn, `stage`, 0 til 4, eller avslutter det med -1, setter krystallene på tårnene tilbake med `reset`, lager en `gateway`, ved `pos` hvis den er der, og lager utgangsportalen, `portal`, åpen hvis den er 1. `bar` endrer bosslinjen til raidet med nummeret `raid`, eller uten nummer den til dragekampen: alt det linjen har, og hvem den vises for med `add` og `remove`, lister med UUID-er til spillere. `game_event` lager spillhendelsen `event`, som `minecraft:step`, ved de tre doublene `at`, av entiteten med håndtaket `by` hvis det er med, så sculk hører den. `force` holder chunken `x`, `z` innlastet hvis `forced` er 1, og slipper den hvis det er 0. `ticket` gjør det for pluginen, med `held`, til den slippes eller pluginen stopper. `load` laster chunken `x`, `z` i senere tikk og slipper den kort tid etter: `chunk_loaded` sier når den er der. `inhabited` setter hvor mange tikk, `ticks`, spillere har vært i nærheten av den. `resend` sender den én gang til til spillerne som har den. `save` lagrer verdenene. Det som utelates i `weather` og `border`, blir som det er. |

W razie powodzenia zwraca 0.

## feature_look

Hva en feature, som et tre, ville satt på et sted, uten å sette det. Det blir forskjellig hver gang. Chunker rundt som ikke er lastet inn, regnes som luft. Gir det samme som `block_get` der blokken ikke kan leses, `not_found` for en feature som ikke finnes, og `budget_exceeded` for en med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. |
| `feature` | `str` | ID-en til featuren. |
| `is_placed` | `bool` | Om det er ID-en til en plassert feature, som selv velger steder rundt posisjonen. |

Wynik: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert der, `blocks`, X, Y, Z og tilstanden til hver blokk etter tur, `data`, en liste med blokkentitetene, hver med `pos` og `data`, og `entities`, entitetenes data.

## chunk_look

Leser én del av hvordan en chunk er akkurat nå, uten å laste den inn. `state` har `loaded`, `generated`, `forced`, `inhabited`, tikkene spillere har vært i nærheten, `ticking`, hvor mye av den som tikker: 0 ingenting, 1 blokkene, 2 entitetene også, og `tickets`, ID-ene til pluginene som holder den innlastet. Chunker i en flat verden der ingenting er satt, lagres ikke, så de regnes bare som `generated` fra serveren startet. `contents` har `block_entities`, X, Y og Z for hver blokkentitet etter tur. `viewers` har `players`, håndtakene til spillerne som har den i klienten. `structures` har `structures`, en liste over strukturene som når inn i den, hver med sin `id`, chunken `x`, `z` den begynner i, og `pieces`, det laveste og det høyeste hjørnet av hver del, seks tall hver. Gir `bad_argument` for en annen del. En native plugin får `unsupported` for `state` til en chunk som ikke er lastet inn.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `part` | `str` | Hvilken del. |

Wynik: `bytes`. Delen, som et NBT-compound.

## chunk_layer

Blokkene, biomene eller lyset i en hel innlastet chunk i ett kall. Gir `not_found` der chunken ikke er innlastet.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunk_x` | `i32` | X for chunken. |
| `chunk_z` | `i32` | Z for chunken. |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | Hvilket av dem. |

Wynik: `bytes`. Seksjonene i chunken fra den laveste. Hver begynner med en byte: 1 der én verdi for hele seksjonen følger, 0 der det er én for hver blokk, med indeksen `(y * 16 + z) * 16 + x`. En blokk er en little-endian `u32`, tilstanden, et biom også, nummeret i registeret, og et lysnivå en byte.

## world_open

Åpner en verden mens kallet venter, og lager den hvis det ikke finnes noen med det navnet. Den er der resten av kallet. En verden som har vært åpnet før, beholder innstillingene den ble laget med, uansett hva som gis nå: de i `data/minecraft/world_gen_settings.dat`, så det en plugin har endret der mens verdenen var lukket, gjelder. En ny får spawnen sin der vanilla ville lagt en ny verdens, med mindre pluginen lager noe av terrenget. Returnerer `conflict` når en verden med det navnet er åpen, `io_error` når den ikke kan lages eller leses, med årsaken i loggen, og `wrong_phase` midt i annet arbeid med verdenene, som i en hendelse om en blokk som endrer seg av seg selv. Native plugins, opptak og avspillinger får `unsupported`: for dem åpner `world_create` en verden.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Verdenens ID, i et hvilket som helst navnerom. |
| `settings` | `bytes` | En NBT-compound med strengen `dimension_type`, strengen `generator` (en ID for støyinnstillinger, `minecraft:flat` eller `minecraft:debug`, verdenen med alle blokktilstander), `seed` som long, compounden `flat` med innstillingene til en flat verden, slik `generator_settings` har dem i `server.properties`, eventuelt strengen `biome`, det eneste biomet i en verden med støyinnstillinger, og eventuelt byten `structures`, som er 0 for en verden uten strukturer. Strengen `like` kan navngi en lastet verden i stedet for `dimension_type`, `generator`, `seed` og `flat`. Compounden `stem` kan stå i stedet for `dimension_type`, `generator` og `flat`, men ikke sammen med `like`: `type` og `generator` for verdenen, slik en dimensjon i en datapakke har dem. Byten `temporary` er 1 for en verden som slettes når den lukkes, eller ved neste start etter et krasj: da gir en verden med det navnet som er lagret fra før, `io_error`, og verken `world_load` eller `world_unload` sier fra om den. Inten `made` er det pluginen lager av verdenen selv, `1 << stage` for stegene `biomes`, `terrain` og `surface_and_carvers` i `WorldgenStage`: `terrain_wanted` sier fra om chunker som venter på den. Inten `without` er det vanilla ikke lager: 1 for støyen, 2 for overflaten, 4 for huler, 8 for features og det strukturer bygges av, og 16 for mobbene en chunk kommer med. Ingen av dem lagres med verdenen, som er vanilla sin når den åpnes uten dem. `rules` er en compound med en byte, 1 eller 0, for `pvp`, `spawn_mobs` eller begge, som en ny verden da har for seg selv. En som finnes fra før eller er kopiert fra en eldre, beholder det den har. Strengen `older` er navnet på en verden som en plugin laget på en Bukkit-server fra før 26.1, med mappen ved siden av serverens verden. Har `name` ingen mappe ennå, kopierer serveren den, i dagens oppsett og med seeden, spawnen, tiden, været, vanskelighetsgraden, grensen og chunk-billettene den hadde, og åpner kopien. Den eldre mappen endres aldri. Kan den ikke kopieres, blir svaret `io_error`, og det blir det også når det tar mer enn ti sekunder mens spillere er på. Det krever `whole_world`, og uten den er svaret `denied`. |

Wynik: [`handle:world`](README.md#handles). Verdenen.

## world_close

Lukker en verden som en plugin har åpnet, mens kallet venter. Med `whole_world` lukker det også serverens egen Nether eller End, som åpnes igjen slik de var, med `world_open` eller ved neste start. Etterpå er handlet borte. Det kallet gjorde før det, gjøres først: Spillere det sendte til en annen verden, er ute av den, og med `save` lagres også det som kallet endret i den. Plugins får høre om `player_change_world` for disse spillerne når kallet er over. Returnerer `conflict` når en spiller er i den, `denied` for Oververdenen, og for Nether eller End uten den tillatelsen, `io_error` når den ikke kan lagres, og ellers det samme som `world_open`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `save` | `bool` | Om det som er endret i den, skal lagres. Uten det er den slik den sist ble lagret når den åpnes igjen, og serveren lagrer verdener av seg selv med noen minutters mellomrom. |

W razie powodzenia zwraca 0.

## terrain_next

Den neste chunken som venter på denne pluginen, i en verden den åpnet med `made`. En chunk-arbeider venter med den til `terrain_make` gir svaret. Returnerer `not_found` når ingen venter. Hendelsen `terrain_wanted` sier når en gjør det. `chunk_load` kan ikke vente på en slik chunk og gir 0: Da lager pluginen det som venter, og laster den inn på nytt. Native plugins får `unsupported`: En `worldgen`-leverandør lager terreng for dem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.31 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. En NBT-compound: `id` som long, strengen `name` med ID-en til verdenen, intene `x` og `z`, inten `stage`, en `WorldgenStage`, intene `min_y` og `height`, bytearrayet `biomes` og, når vanilla har laget noe av den fra før, bytearrayet `blocks`, begge slik `terrain_make` tar dem.

## terrain_make

Gir en chunk fra `terrain_next` blokkene og biomene sine, og lar genereringen av den gå videre. Returnerer `not_found` når chunken ikke venter lenger, og `bad_argument` for blokker eller biomer som ikke er en chunk i denne verdenen. Da venter den fortsatt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.31 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `u64` | `id`-en til chunken. |
| `blocks` | `bytes` | Blokkene i chunken, én seksjon etter den andre fra den laveste, eller ingenting for å la dem være. Hver begynner med en byte: 1 når det følger én tilstand for hele seksjonen, 0 når det følger én for hver blokk, på indeksen `(y * 16 + z) * 16 + x`. En tilstand er en `u32` i little-endian. |
| `biomes` | `bytes` | Biomene i samme form, med 64 av dem per seksjon, ett for hver fjerde blokk i hver retning, på indeksen `(y * 4 + z) * 4 + x`, eller ingenting for å la dem være. |
| `again` | `bool` | Om pluginen skal bli spurt om dette steget for de andre chunkene i verdenen. Ellers forblir de som de er herfra. |

W razie powodzenia zwraca 0.

## loot_look

Hva en loot table gir, trukket fra pluginens egen tilfeldighet, uten å legge det noe sted. Returnerer `not_found` for en tabell som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen den trekkes i. |
| `roll` | `bytes` | Et NBT-compound med ID-en til `table`, og med `pos`, tre doubles, der den trekkes. Uten `pos` kommer bare tabellens `type` tilbake. `random` er tilstanden til tilfeldigheten den trekker fra, en long, `luck` en float, `this` handlen til entiteten looten gjelder og `killer` den til spilleren som drepte den. `filled` sprer det over plassene i en beholder: en byte for hver, 1 der plassen har noe. |

Wynik: `bytes`. Et NBT-compound: `type`, tabellens, `items`, stablene, `slots`, hvilken plass hver går til der `filled` ble gitt, og `over`, 1 der det var flere enn det er plass til, og `random`, tilstanden til tilfeldigheten etterpå.

## template_read

Leser en strukturmal slik filen har den: en fra datapakkene eller fra verdenens `generated`-mappe. Returnerer `not_found` for en som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Malens ID, som `minecraft:igloo/top`. |

Wynik: `bytes`. Malen, som et NBT-compound.

## template_look

Hva en strukturmal ville satt på et sted, uten å sette det. Chunker som ikke er lastet inn, regnes som luft. Returnerer `bad_argument` for en mal som ikke gir mening. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `template` | `bytes` | Et NBT-compound med malen og hvordan den plasseres. `size` har hvor mange blokker den er langs X, Y og Z, høyst 96 hver, og `states` tilstandene deres langs X, så Z, så Y, -1 der den lar blokken være. `data` lister blokkentitetene, hver med `at`, plassen blant `states`, og `data`, og `entities` entitetene, hver med `pos`, tre doubles, `block`, tre heltall, og `data`. `pos` sier hvor det første hjørnet kommer, `rotation` er `none`, `clockwise_90`, `180` eller `counterclockwise_90`, `mirror` er `none`, `left_right` eller `front_back`, `integrity` er delen av blokkene som beholdes, 0 til 1, valgt med long-verdien `seed`, og `with_entities` er 0 for å utelate entitetene. |

Wynik: `bytes`. Et NBT-compound: `placed`, 1 hvis den ville blitt plassert, `from` og `size`, boksen den dekker, `states`, hva hver blokk i boksen ville blitt, i samme rekkefølge, -1 der ingenting endres, `beside`, X, Y, Z og tilstanden til hver blokk rundt som endres med den, `data`, en liste med blokkentiteter, hver med `pos` og `data`, `entities`, entitetenes data med `Pos`, og `random`, tilstanden til tilfeldigheten den ble valgt med, etterpå.

## map_look

Leser én del av et kart. `view` har midten, `x` og `z`, `scale`, 0 til 4, `dimension`, ID-en til verdenen det er av, `tracking` og `unlimited`, om det viser spillere og også dem langt unna, `locked`, og `drawn`, ID-en til pluginen som tegner det, der en gjør det. `picture` har `colors`, en byte for hver av de 128 ganger 128 pikslene, rad for rad, og `icons`, det som er på det, hver med sin `type`, en ID i `minecraft:map_decoration_type`, `x` og `y` fra -128 til 127, `rotation`, 0 til 15, og `name`, der den har et. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | Kartets nummer, slik en gjenstand har det i `minecraft:map_id`. |
| `part` | `str` | Hvilken del. |

Wynik: `bytes`. Delen, som et NBT-compound.

## map_change

Lager et kart eller endrer et, med en gang. Returnerer `not_found` for et kart som ikke finnes. Bare WebAssembly-plugins kan: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `act` | `bytes` | Et NBT-compound der `act` sier hva. `make` lager et kart over `world`, en handle, rundt `x`, `z`, med sin `scale`, `tracking` og `unlimited`, slik `map_look` har dem. `explore` lager et som viser omrisset av landskapet, slik et utforskerkart gjør, av `world` rundt `x`, `z` med `scale`. `set` gir `map` de av `x`, `z`, `scale`, `world`, `tracking`, `unlimited` og `locked` som er med. `draw` sier om pluginen tegner `map` selv, `drawn`. Serveren sender ingen et slikt kart: `map_wanted` spør pluginen om det, og den viser det med `show_map` i `entity_act`. |

Wynik: `bytes`. Et NBT-compound med nummeret til `map`.

## structure_look

Hva en struktur laget på et sted ville satt i én chunk, uten å sette det. Det er den strukturen verdenens seed gir stedet, uansett biome. Spørres det om chunkene etter hverandre innenfor ett tikk, er det den samme hele tiden, og delene beholder høyden den første chunken ga dem. Chunker som ikke er lastet inn, regnes som luft. Returnerer `not_found` for en struktur som ikke finnes, `bad_argument` for et sted utenfor verdenen, og `budget_exceeded` for en chunk med flere blokker enn det er plass til. Bare WebAssembly-plugins kan spørre: en native plugin får `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Posisjonen. Strukturen starter i chunken til posisjonen. |
| `structure` | `str` | ID-en til strukturen. |
| `chunk_x` | `i32` | X for chunken. Svaret har `box` for alle chunker, også dem strukturen ikke er i. |
| `chunk_z` | `i32` | Z for chunken. |

Wynik: `bytes`. Et NBT-compound: `placed`, 1 hvis strukturen kan være der, `box`, det laveste og det høyeste hjørnet av hele strukturen, og det den ville satt i chunken: `blocks`, `data` og `entities` slik `feature_look` har dem.

## data_upgrade

Et stykke av en verden som en eldre versjon av Minecraft lagret, slik denne lagrer det. `kind` er `block_state`, `block_entity`, `entity`, `chunk`, `player` eller `structure`, eller `item_name` eller `biome`, som har ID-en sin i `id`. En chunk kan ha dimensjonen sin som `dimension` i `__context`, der Minecraft legger den. Et stykke som er like nytt, kommer tilbake som det er. Gir `bad_argument` for et slag som ikke finnes, og for et stykke Minecraft ikke kan oppgradere. `item_upgrade` gjør det for en gjenstandsstabel.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 625 | 1.31 | region, global, worldgen, net, storage, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | `str` | Hva det er. |
| `data` | `bytes` | Stykket, et NBT-compound i den formen den versjonen hadde. |
| `version` | `i32` | Dataversjonen til den versjonen, for eksempel 3700 for 1.20.4. |

Wynik: `bytes`. Stykket, som et NBT-compound.

## chunks_load

Laster inn flere chunker før kallet returnerer, slik `chunk_load` laster inn én, og lager de nye side om side. Gir `budget_exceeded` for mer enn 4096.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `chunks` | `bytes` | X og Z for hver chunk som little-endian `i32`-er. |

Wynik: `u32`. Hvor mange av dem som er lastet inn nå. Færre enn det ble bedt om når serveren ikke kan vente, eller har ventet så lenge den kan i denne ticken.

## world_move_out

Flytter mappen til en verden som ikke er åpen, til pluginens datamappe, mens kallet venter. Det er for en plugin som tar vare på den gamle verdenen når den lager en ny med samme navn. Det skjer i ett steg, så en server som stopper imens, etterlater verdenen på det ene stedet eller det andre. Ligger datamappen på en annen disk, blir mappen først kopiert og så slettet, og en stopp mellom de to etterlater begge. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `conflict` når det alt ligger noe på stien, `not_found` når verdenen ikke finnes eller mappen over stien mangler, og ellers det samme som `world_remove` og `data_folder_make`. `last_error` gir grunnen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 665 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |
| `path` | `str` | Hvor i datamappen mappen skal, etter reglene for `data_folder_make`. |

W razie powodzenia zwraca 0.

## world_remove

Sletter mappen til en verden som ikke er åpen, mens kallet venter. Navnet kan brukes igjen til en ny verden. Den flyttes først til side i ett steg, så en server som stopper imens, etterlater verdenen hel eller borte. For en mappe serveren ikke laget, som en som ble kopiert inn for hånd, trenger pluginen også `whole_world`. Returnerer `not_found` når mappen ikke finnes, `denied` uten den tillatelsen eller for Oververdenen, `conflict` når verdenen er åpen eller på vei, en lagringsleverandør har den, eller en annen verden eller en lenke ligger i mappen, `io_error` når disken svikter, og ellers det samme som `world_open`. `last_error` gir grunnen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 682 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | ID-en til verdenen, i et hvilket som helst navnerom. |

W razie powodzenia zwraca 0.

## world_clone

Kopierer mappen til en verden til et nytt navn, mens kallet venter. Chunkene, skapningene, interessepunktene og dataene følger med, og innstillingene den ble laget med, og `world_open` åpner kopien. En åpen verden lagres først. Kopien lages ved siden av plassen sin og flyttes inn hel, så en server som stopper imens, etterlater ingen. For en mappe serveren ikke laget, trenger pluginen også `whole_world`. Returnerer `not_found` når verdenen ikke finnes, `conflict` når det nye navnet er opptatt eller en lagringsleverandør har verdenen, `io_error` når den ikke kan lagres eller disken svikter, og ellers det samme som `world_remove`. `last_error` gir grunnen.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 683 | 1.31 | server | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `from` | `str` | ID-en til verdenen som kopieres, åpen eller ikke. |
| `to` | `str` | ID-en til kopien, i et hvilket som helst navnerom. |

W razie powodzenia zwraca 0.
