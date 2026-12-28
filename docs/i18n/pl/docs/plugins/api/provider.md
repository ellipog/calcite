---
title: Funkcje dostawców
description: Przejmuj lub opakowuj mechanizmy gry, takie jak AI mobów, sprawdzanie uprawnień czy wybór miejsca zapisu chunków.
---

# Funkcje dostawców

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Zgłaszanie obsługi mechanizmów gry w celu ich opakowania lub zastąpienia oraz wywoływanie następnego dostawcy lub standardowego dostawcy gry.

## provider_claim

Zgłasza obsługę mechanizmu gry dla wskazanego celu, aby opakować lub zastąpić jego implementację.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `provider` | `provider` | Identyfikator dostawcy. |
| `target` | `str` | Cel objęty zgłoszeniem, np. `minecraft:overworld` lub `minecraft:zombie`, albo pusty ciąg dla wszystkich celów. Pusty cel dla `auth` obejmuje tylko bezpośrednie logowania w trybie offline. |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | Opakowanie lub zastąpienie implementacji. |
| `priority` | `i32` | Wyższy priorytet oznacza wcześniejsze uruchomienie funkcji opakowującej i pierwszeństwo przy wyborze implementacji zastępczej. |

Wynik: [`handle:provider`](README.md#handles). Zgłoszenie obsługi.

## provider_call_next

Uruchamia kolejnego dostawcę w łańcuchu dla bieżącej operacji. Może to być funkcja opakowująca innej wtyczki, implementacja zastępcza lub implementacja z podstawowej wersji gry. Funkcję można wywołać raz na operację, a poza `mob_ai` i `block_rules` tylko wtedy, gdy nie wywołano jeszcze `provider_call_vanilla`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Zgłoszenie obsługi, którego dotyczy bieżące wywołanie. |
| `input` | `bytes` | Dane wejściowe operacji w postaci pierwotnej lub zmienionej. |

Wynik: `bytes`. Dane wyjściowe operacji.

## provider_call_vanilla

Uruchamia implementację bieżącej operacji z podstawowej wersji gry, pomijając pozostałą część łańcucha. Funkcję można wywołać raz na operację, a poza `mob_ai` i `block_rules` tylko wtedy, gdy nie wywołano jeszcze `provider_call_next`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | brak | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Zgłoszenie obsługi, którego dotyczy bieżące wywołanie. |
| `input` | `bytes` | Dane wejściowe operacji. |

Wynik: `bytes`. Dane wyjściowe operacji.

## permission_invalidate

Aktywny dostawca uprawnień wywołuje tę funkcję po zmianie dotyczącej gracza lub grupy, poza sprawdzaniem uprawnień. Po pomyślnym zakończeniu funkcji zwrotnej tracą ważność wszystkie decyzje o dostępie do poleceń, także z bieżącego ticka, a gracze online otrzymują zaktualizowane drzewa poleceń.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

W razie powodzenia zwraca 0.

## goal_remove

Usuwa cel z listy celów zachowania lub celów wyboru przeciwnika na podstawie nazwy jego klasy z podstawowej wersji gry. Zmiana obejmuje wszystkie moby danego typu sterowanego celami. Dla nowo tworzonych mobów obowiązuje od razu, a dla już wczytanych od następnego ticku. Cel zachowuje swoje miejsce, ale nigdy się nie uruchamia. Aktywny cel zatrzyma się przez własne wywołanie `stop` przy najbliższej pełnej aktualizacji celów moba. Jeśli żaden wbudowany cel nie ma podanej nazwy, funkcja zwraca `not_found`. Można podać nazwę celu, którego dany typ nie dodaje lub dodaje tylko w określonych stanach, np. `BreakDoorGoal`, który zombie dodaje tylko wtedy, gdy może wyważać drzwi. Zmiana obowiązuje zawsze, gdy typ dodaje ten cel, także później, np. po zmianie broni lub poziomu trudności. Jeśli wcześniejsza zmiana tej lub innej włączonej wtyczki obejmuje już ten sam cel z tym samym priorytetem albo którakolwiek ze zmian ma priorytet -1, funkcja zwraca `conflict`. Po wyłączeniu wtyczki moby odzyskują cel w następnym ticku. Dla typu sterowanego przez Brain, np. osadnika, oraz typu, który nie jest mobem, funkcja zwraca `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Lista celów zachowania lub celów wyboru przeciwnika. |
| `goal` | `str` | Nazwa klasy celu bez nazwy pakietu, np. `RandomStrollGoal`. Cel walki wręcz szkieletu to `MeleeAttackGoal`. |
| `priority` | `i32` | Priorytet, z jakim typ dodaje cel, lub -1 dla wszystkich priorytetów. |

W razie powodzenia zwraca 0.

## goal_move

Zmienia priorytet celu na liście celów zachowania lub celów wyboru przeciwnika u wszystkich mobów danego typu sterowanego celami. Wskazuje się go nazwą klasy z podstawowej wersji gry. Zakres zmian jest taki jak w `goal_remove`. Cel zachowuje swoje miejsce w kolejności, w jakiej typ dodaje cele i w jakiej selektor je sprawdza. Jeśli nowy priorytet ma już inny cel, kolejność dodania rozstrzyga, który z nich będzie pierwszy. Tak jak w podstawowej wersji gry cel może przejąć sterowanie tylko od aktywnego celu o wyższym numerze priorytetu, więc cele o równym priorytecie nie zastępują się nawzajem. Nazwy, konflikty i skutki wyłączenia wtyczki podlegają takim samym zasadom jak w `goal_remove`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Lista celów zachowania lub celów wyboru przeciwnika. |
| `goal` | `str` | Nazwa klasy celu bez nazwy pakietu, np. `RandomStrollGoal`. |
| `priority` | `i32` | Priorytet, z jakim typ dodaje cel, lub -1 dla wszystkich priorytetów. |
| `to` | `i32` | Nowy priorytet celu, 0 lub więcej. |

W razie powodzenia zwraca 0.

## goal_add

Dodaje własny cel wtyczki do listy celów zachowania lub celów wyboru przeciwnika u każdego moba danego typu sterowanego celami. Cel trafia za cele dodane przez sam typ, a zakres zmian jest taki jak w `goal_remove`. Selektor uruchamia cel przez mechanizm `mob_ai` za pomocą operacji `goal`, przekazując zwrócony uchwyt jako obiekt docelowy. Nie trzeba przejmować obsługi `mob_ai`. Cele dodawane do jednego typu przez kilka wtyczek są ustawiane w kolejności ładowania wtyczek. Jeśli typ ma cel dodany przez wtyczkę, serwer przetwarza jego moby w każdym ticku wyłącznie na wątku serwera, nigdy na wątkach roboczych. Przy dużej liczbie takich mobów wydłuża to czas ticku. Usuwanie celów i zmiana ich priorytetu nie mają takiego kosztu. Po wyłączeniu wtyczki serwer w następnym ticku usuwa cel z mobów bez wywoływania `stop`. Mob, u którego cel był aktywny, porzuca ścieżkę i przestaje śledzić przeciwnika, jeśli cel sterował tymi czynnościami. Dla typu sterowanego przez Brain, np. osadnika, oraz typu, który nie jest mobem, funkcja zwraca `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:zombie`. |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | Lista celów zachowania lub celów wyboru przeciwnika. |
| `priority` | `i32` | Priorytet celu, 0 lub więcej. Cel o niższym numerze uruchamia się wcześniej i przejmuje sterowanie od aktywnego celu o wyższym numerze. |
| `flags` | `u32` | Przejmowane funkcje sterowania. Wartość 1 oznacza ruch, 2 kierunek patrzenia, 4 skok, a 8 wybór przeciwnika. Ustawienie innych bitów powoduje zwrócenie `bad_argument`. |
| `every_tick` | `bool` | Czy cel jest aktualizowany w każdym ticku (`requiresUpdateEveryTick`), czy co drugi tick, jak większość wbudowanych celów gry. |

Wynik: [`handle:provider`](README.md#handles). Dodany cel, do którego są kierowane wywołania `goal`.

## path_malus_set

Ustawia karę za dany typ ścieżki dla wszystkich mobów wskazanego typu, jak `setPathfindingMalus` w podstawowej wersji gry. Ustawienie obejmuje nowo tworzone moby od razu, a już wczytane od następnego ticka. Ma pierwszeństwo przed domyślną karą dla tego typu moba i późniejszymi zmianami wynikającymi z celów moba lub nawigacji, np. zmianą kary za wodę u wilka podążającego za właścicielem. Wartość -1 wyklucza bloki danego typu z tras moba, 0 oznacza brak dodatkowego kosztu, a większa wartość zwiększa o tyle koszt każdego kroku na taki blok. Jak w podstawowej wersji gry miejsce, w którym może stanąć mob, ma początkowo typ `blocked`. Przy sprawdzaniu kolejnych typów w obrębie bryły kolizji moba miejsce przyjmuje dany typ, jeśli jego kara jest co najmniej równa bieżącej. Jeśli więc kara za `blocked` przekracza 0, miejsca o typach z niższym kosztem pozostają oznaczone jako `blocked`. Mob zachowuje wyznaczoną trasę, dopóki nie zacznie szukać kolejnej. Wyznaczanie tras nie wywołuje wtyczki, więc nadal odbywa się w wątkach roboczych. Ponowne ustawienie kary dla tej samej pary typu moba i typu ścieżki przez tę lub inną włączoną wtyczkę zwraca `conflict`. Po wyłączeniu wtyczki objęte nią moby wracają w następnym ticku do domyślnych kar swojego typu. Dla typu, który nie jest mobem, funkcja zwraca `unsupported`. Dotyczy to również manekina i smoka Endu, których ruch nie zależy od wyznaczania tras.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:zombie`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Typ ścieżki. |
| `malus` | `f32` | Kara musi być liczbą skończoną nie mniejszą niż -1. |

W razie powodzenia zwraca 0.

## path_block_type_set

Przypisuje stanowi bloku, także niestandardowego, typ ścieżki używany przy wyznaczaniu tras. Od następnego ticka dla wszystkich mobów zastępuje on typ wynikający z samego bloku i tagów bloków `pathfinding` w danym świecie. Mob zachowuje wyznaczoną trasę, dopóki nie zacznie szukać kolejnej. Tak jak w podstawowej wersji gry stan bloku wpływa na typy sąsiednich bloków. Otwarte bloki obok stanu oznaczonego jako `damaging` mają więc typ `damaging_in_neighbor`. Dopuszczalne są wyłącznie typy, które blok może mieć niezależnie od otoczenia. Są to `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` i `damage_cautious`. Dla innego typu lub stanu, którego nie ma żaden blok, funkcja zwraca `bad_argument`. Próba ponownego przypisania typu temu samemu stanowi przez tę lub inną włączoną wtyczkę zwraca `conflict`. Po wyłączeniu wtyczki stany wracają do pierwotnych typów w następnym ticku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | `u32` | Identyfikator stanu bloku w czasie działania serwera, taki jak zwracany przez `block_states_register`. |
| `path_type` | [`enum:PathType`](types.md#pathtype) | Typ ścieżki. |

W razie powodzenia zwraca 0.

## provider_claim_ops

Ogranicza zgłoszenie obsługi do wskazanych operacji, jeśli dany rodzaj zgłoszenia na to pozwala. Pozostałe operacje przechodzą do dalszej części łańcucha. Zgłoszenie obsługi generowania chunków domyślnie obejmuje tylko `stage`. Uwzględnij `stage`, aby włączyć `init`, oraz `init`, aby włączyć `shutdown`. Wybór punktu odrodzenia i wyszukiwanie struktur podczas generowania świata włącza się osobno za pomocą maski etapów. Inne obsługiwane rodzaje zgłoszeń domyślnie obejmują wszystkie swoje operacje. Dla nieobsługiwanego dostawcy funkcja zwraca `unsupported`, a dla zgłoszenia nienależącego do tej wtyczki zwraca `stale_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | Zgłoszenie obsługi. |
| `ops` | `u32` | Operacje objęte zgłoszeniem, po `1 << op` dla każdej. Wartość zero lub bit operacji niedostępnej u dostawcy powoduje zwrócenie `bad_argument`. |

W razie powodzenia zwraca 0.

## storage_claim

Oferuje obsługę magazynu danych z negocjacją formatu dla celu o podanej nazwie. Host odrzuca pusty cel oraz zastrzeżone cele `anvil` i `memory`. Zgłoszenie obsługi `chunk_storage` w starszym trybie nie pozwala otworzyć świata z przypisanym magazynem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, tylko w fazie wczytywania | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Nazwa, którą można jawnie wybrać w ustawieniach świata. |
| `format` | `u32` | Niezerowy numer wersji formatu magazynu używany przy przypisywaniu go do świata. |

Wynik: [`handle:provider`](README.md#handles). Zgłoszenie obsługi używane przy otwieraniu instancji magazynu.

## storage_file_read

Odczytuje zwykły plik z bieżącego magazynu. Jeśli plik nie istnieje, zwraca not_found.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |

Wynik: `bytes`. Zawartość pliku.

## storage_file_replace

Atomowo zastępuje zwykły plik w bieżącym magazynie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |
| `data` | `bytes` | Nowa zawartość pliku. |

W razie powodzenia zwraca 0.

## storage_file_rename

Atomowo przenosi zwykły plik w obrębie bieżącego magazynu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `from` | `str` | Nazwa źródłowa. |
| `to` | `str` | Nazwa docelowa. |

W razie powodzenia zwraca 0.

## storage_file_remove

Usuwa zwykły plik z bieżącego magazynu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |

W razie powodzenia zwraca 0.

## storage_file_sync

Utrwala na dysku zmiany w pliku lub katalogu magazynu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku lub pusty ciąg, aby zsynchronizować katalog magazynu. |

W razie powodzenia zwraca 0.

## storage_file_read_at

Odczytuje do `len` bajtów ze zwykłego pliku w magazynie od pozycji `offset`. Jeśli plik nie istnieje, zwraca not_found.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |
| `offset` | `u64` | Pierwszy bajt do odczytania. |
| `len` | `u32` | Maksymalna liczba bajtów do odczytania, do 16 MiB. |

Wynik: `bytes`. Odczytane bajty lub pusty ciąg bajtów, jeśli odczyt zaczyna się na końcu pliku lub za nim.

## storage_file_write_at

Zapisuje dane od pozycji `offset` bez skracania pliku. Jeśli plik nie istnieje, tworzy go. Luki wypełnia zerami. Zapis nie jest atomowy ani synchronizowany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |
| `offset` | `u64` | Pierwszy bajt do zapisania. |
| `data` | `bytes` | Bajty do zapisania, do 16 MiB. |

W razie powodzenia zwraca 0.

## storage_file_size

Zwraca rozmiar zwykłego pliku w magazynie. Jeśli plik nie istnieje, zwraca not_found.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `store` | `u64` | Uchwyt aktywnego magazynu z wywołania open. |
| `name` | `str` | Względna ścieżka do pliku. |

Wynik: `u64`. Rozmiar w bajtach.

## brain_sensor_edit

Usuwa wskazany z nazwy wbudowany czujnik lub zmienia jego kolejność na liście czujników typu moba sterowanego przez Brain. Zmiany są stosowane w kolejności rejestracji. Jeśli nie ma pasującego wpisu lub pozycja docelowa wykracza poza zakres, zmiana nie wpływa na daną instancję Brain. Typy mobów sterowane celami nie są obsługiwane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:villager`. |
| `sensor` | `str` | Nazwa wbudowanego czujnika, np. `nearest_living_entities`. |
| `order` | `i32` | Pozycja docelowa na liście czujników, liczona od zera, lub -1, aby usunąć czujnik. |

W razie powodzenia zwraca 0.

## brain_behavior_edit

Usuwa wskazane z nazwy wbudowane zachowanie lub zmienia jego kolejność w obrębie jednej aktywności typu moba sterowanego przez Brain. Zmiany są stosowane w kolejności rejestracji. Jeśli nie ma pasującego wpisu lub pozycja docelowa wykracza poza zakres, zmiana nie wpływa na daną instancję Brain. Typy mobów sterowane celami nie są obsługiwane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, tylko w fazie wczytywania | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `target` | `str` | Typ moba, np. `minecraft:villager`. |
| `activity` | `str` | Nazwa wbudowanej aktywności, np. `core`. |
| `behavior` | `str` | Nazwa wbudowanego zachowania, np. `move_to_target`. |
| `occurrence` | `u32` | Numer wystąpienia tej nazwy w danej aktywności, liczony od zera. |
| `order` | `i32` | Pozycja docelowa w obrębie aktywności, liczona od zera, lub -1, aby usunąć zachowanie. |

W razie powodzenia zwraca 0.

## storage_current_handle

Zwraca uchwyt aktywnego magazynu dla bieżącego wywołania, ten sam, który otrzymała funkcja `open`. Dostawca może go w ten sposób pobierać zamiast przechowywać między wywołaniami.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | odporne na zmiany wersji |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

Wynik: `u64`. Uchwyt aktywnego magazynu.
