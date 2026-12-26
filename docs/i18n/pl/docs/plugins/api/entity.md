---
title: Byty
description: Twórz, przenoś i usuwaj byty, zadawaj im obrażenia, lecz je i odczytuj ich dane. Wskazuj mobom, dokąd mają iść i co atakować.
---

# Byty

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Dostęp do bytów przez uchwyty i zbiorcze pobieranie migawek ich stanu.

## entity_snapshot

Pozycja, ruch, zdrowie i flagi bytu. Dane graczy są dostępne wszędzie. W wywołaniach `mob_ai` dla działającego moba dostępny jest stan bieżący, a dla pozostałych mobów stan z chwili rozpoczęcia wywołań `sense` w tym ticku. W wywołaniach `combat` obowiązują zasady dostawcy `combat`. Zwykłe wywołania regionalne odczytują dane lokalnych bytów z migawki wywołania zwrotnego.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |

Wynik: [`layout:EntitySnapshot`](types.md#entitysnapshot). Migawka.

## entity_spawn

Po powrocie z wywołania przywołuje byt tak jak `/summon`. Byt otrzymuje ID i UUID już podczas wywołania, w kolejności zgodnej z `/summon`. Części Smoka Endu otrzymują kolejne identyfikatory. Jeśli `/summon` dodaje wraz z bytem wierzchowca lub jeźdźca, jak w przypadku szkieletu na pająku, otrzymuje on własne identyfikatory po pozostałych bytach przywoływanych w tym wywołaniu. Zwykłe zdarzenia, zadania i polecenia regionalne mogą przywoływać byty, gdy mogą zarezerwować dla nich ID. W przeciwnym razie funkcja zwraca `wrong_phase`. Zwraca `out_of_region` dla innego świata lub pozycji poza regionem wywołania, `wrong_scope` w wywołaniu polecenia globalnego oraz `denied` dla typu, którego nie można przywołać, lub na pokojowym poziomie trudności dla typu odrzucanego na tym poziomie przez `/summon`. W razie awarii wywołania nie pojawia się żaden byt. W funkcji obsługi `player_death` przywoływanie jest dozwolone poza turami bytów. Gdy śmierć nastąpi w trakcie ticku bytu lub podczas stosowania efektu przekazanego z innego regionu, funkcja obsługi nadal się wykonuje, ale `entity_spawn` zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Wbudowany lub niestandardowy typ bytu, który można przywołać. |
| `at` | [`layout:Vec3`](types.md#vec3) | Miejsce przywołania w tym regionie. |
| `nbt` | `bytes` | Dodatkowe dane NBT bytu lub pusta wartość. |

Wynik: [`handle:entity`](README.md#handles). Nowy byt.

## entity_remove

Usuwa byt bez zabijania go i bez pozostawiania przedmiotów. Zwykłe wywołania regionalne dodają operację do kolejki. Graczy nie można usuwać (`denied`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |

W razie powodzenia zwraca 0.

## entity_teleport

Zleca teleportację bytu. Jeśli byt opuszcza region, przekazanie go do nowego regionu następuje na barierze synchronizacyjnej. Zwykłe wywołania regionalne dodają operację do kolejki. Funkcja zwraca `denied` podczas obsługi `player_teleport`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `to` | [`layout:Location`](types.md#location) | Miejsce docelowe. |

W razie powodzenia zwraca 0.

## entity_set_velocity

Ustawia prędkość bytu. Mechanizm `mob_ai` w fazie `act` oraz w fazach `start`, `stop` i `tick` celu pozwala ustawić prędkość działającego moba. Serwer stosuje zmianę razem z pozostałymi poleceniami dla moba przed jego ruchem. Funkcja zwraca `wrong_phase` w fazach `sense`, `can_use` i `can_continue` oraz `denied` w wywołaniu `mob_ai` dla każdego bytu poza obsługiwanym mobem. Zwykłe wywołania regionalne przyjmują dowolny byt z regionu i dodają operację do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `velocity` | [`layout:Vec3`](types.md#vec3) | Prędkość w blokach na tick. Każda składowa musi być skończona, a jej wartość bezwzględna nie może przekraczać 10. |

W razie powodzenia zwraca 0.

## entity_damage

Zadaje bytowi obrażenia zgodnie z zasadami podstawowej wersji gry i z uwzględnieniem ewentualnego dostawcy obsługi walki. Mechanizm `mob_ai` w fazie `act` pozwala zadać obrażenia działającemu mobowi. Serwer stosuje je przy powrocie z wywołania, tak jak `/damage`. Obrażenia nie są przypisywane żadnemu graczowi, dlatego funkcja zwraca `bad_argument`, jeśli atakującym jest gracz, oswojone zwierzę lub koń z właścicielem. Jeśli gracz zranił moba w ciągu ostatnich 100 ticków, zabicie moba nadal zalicza się temu graczowi, tak jak w przypadku `/damage` w podstawowej wersji gry. Funkcja zwraca `wrong_phase` w fazach `sense` i `goal` oraz `denied` w wywołaniu `mob_ai` dla każdego bytu poza obsługiwanym mobem. Zwykłe wywołania regionalne przyjmują dowolny byt z regionu i dodają operację do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `amount` | `f32` | Obrażenia przed uwzględnieniem pancerza. Wartość musi być skończona i wynosić co najmniej 0. |
| `source` | [`handle:registry_entry`](README.md#handles) | Typ obrażeń. |
| `attacker` | [`handle:entity`](README.md#handles) | Atakujący mob w tym regionie lub null. Atakującym nie może być gracz, oswojone zwierzę ani koń z właścicielem. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## entity_heal

Leczy żywy byt do poziomu nieprzekraczającego jego maksymalnego zdrowia. Mechanizm `mob_ai` w fazie `act` pozwala leczyć działającego moba. Serwer stosuje leczenie przy powrocie z wywołania. Funkcja zwraca `wrong_phase` w fazach `sense` i `goal` oraz `denied` w wywołaniu `mob_ai` dla każdego bytu poza obsługiwanym mobem. Zwykłe wywołania regionalne przyjmują dowolny byt z regionu i dodają operację do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `amount` | `f32` | Liczba punktów zdrowia. Wartość musi być skończona i wynosić co najmniej 0. |

W razie powodzenia zwraca 0.

## entity_add_effect

Nadaje żywemu bytowi efekt statusu. Mechanizm `mob_ai` w fazie `act` pozwala nadać efekt działającemu mobowi. Serwer stosuje go przy powrocie z wywołania, tak jak `/effect give`. Funkcja zwraca `wrong_phase` w fazach `sense` i `goal` oraz `denied` w wywołaniu `mob_ai` dla każdego bytu poza obsługiwanym mobem. Zwykłe wywołania regionalne przyjmują dowolny byt z regionu i dodają operację do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Efekt statusu. |
| `duration` | `i32` | Czas w tickach, co najmniej 1, lub -1 dla efektu bezterminowego. |
| `amplifier` | `i32` | Poziom pomniejszony o jeden, od 0 do 255. |
| `flags` | `u32` | W masce bitowej 1 oznacza efekt otoczenia, 2 włącza wyświetlanie cząsteczek, a 4 wyświetlanie ikony. Inne bity są niedozwolone. |

W razie powodzenia zwraca 0.

## entity_nbt_read

Pełne dane NBT bytu w postaci wyświetlanej przez `/data get entity`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |

Wynik: `bytes`. Złożony znacznik NBT.

## entity_nbt_merge

Scala dane NBT z danymi bytu tak jak `/data merge entity`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `nbt` | `bytes` | Złożony znacznik NBT do scalenia. |

W razie powodzenia zwraca 0.

## entities_in_box

Zwraca w jednym wywołaniu migawki wszystkich bytów, których pozycje znajdują się w prostopadłościanie. W wywołaniach `mob_ai` najpierw zwraca graczy, potem moby w kolejności przetwarzania w ticku. Migawki przedstawiają stan z początku wywołań `sense`, zanim jakikolwiek byt się poruszył w tym ticku. W wywołaniach `combat` obowiązują zasady dostawcy `combat`. W zwykłych wywołaniach regionalnych najpierw zwraca graczy w kolejności dołączania, a następnie pozostałe byty w kolejności ich ID.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Prostopadłościan w tym regionie. |

Wynik: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Po jednej migawce na byt, w ustalonej kolejności.

## mob_navigate

W wywołaniu `mob_ai` w fazie `act` lub w metodzie `start`, `stop` albo `tick` zadania nakazuje aktywnemu mobowi dojść do wskazanego punktu tak jak metoda `moveTo` zadania. System nawigacji moba wyznacza trasę i prowadzi go do celu. Funkcja zwraca `wrong_phase` w `sense`, `can_use` i `can_continue`, a `denied` w innych kontekstach lub dla innego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny mob. |
| `to` | [`layout:Vec3`](types.md#vec3) | Punkt docelowy o skończonych współrzędnych, do 30,000,000 bloków w poziomie i ze współrzędną y od -4,096 do 4,096. |
| `speed` | `f64` | Modyfikator prędkości będący liczbą skończoną od 0 do 10 włącznie. Wartość 1 oznacza zwykłą prędkość chodzenia moba. |

W razie powodzenia zwraca 0.

## mob_stop

W wywołaniu `mob_ai` w fazie `act` lub w metodzie `start`, `stop` albo `tick` zadania nakazuje aktywnemu mobowi porzucić wyznaczoną trasę. Funkcja zwraca `wrong_phase` w `sense`, `can_use` i `can_continue`, a `denied` w innych kontekstach lub dla innego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny mob. |

W razie powodzenia zwraca 0.

## mob_look_at

W wywołaniu `mob_ai` w fazie `act` lub w metodzie `start`, `stop` albo `tick` zadania nakazuje aktywnemu mobowi obrócić głowę w stronę wskazanego punktu ze zwykłą dla niego prędkością. Funkcja zwraca `wrong_phase` w `sense`, `can_use` i `can_continue`, a `denied` w innych kontekstach lub dla innego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny mob. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt o skończonych współrzędnych, do 30,000,000 bloków w poziomie i 20,000,000 bloków w górę lub w dół. |

W razie powodzenia zwraca 0.

## mob_set_target

W wywołaniu `mob_ai` w fazie `act` lub w metodzie `start`, `stop` albo `tick` zadania nakazuje aktywnemu mobowi obrać cel tak jak w zadaniu wyboru celu albo porzucić bieżący cel. Jeśli mob nie może zaatakować wskazanego bytu, pozostaje bez celu. Dotyczy to martwego bytu, gracza w trybie kreatywnym lub obserwatora, ghasta, bytu, którego nie zaatakuje żelazny golem, oraz właściciela oswojonego moba. Mob mający właściciela może obrać za cel tylko taki byt, jaki wybrałby oswojony wilk w obronie właściciela. Wyklucza to samego właściciela, creepera, ghasta, oswojonego wilka tego samego właściciela, inne oswojone zwierzęta, w tym oswojone konie, oraz graczy, którym właściciel nie może zadać obrażeń. Gdy właściciel jest offline, mob nie może obrać za cel żadnego gracza. Wskazanie niedozwolonego celu nadal zwraca `ok` i pozostawia moba bez celu. Tak jak w podstawowej wersji gry, creeper zachowuje dotychczasowy cel, jeśli otrzyma polecenie obrania kozy za cel. Funkcja zwraca `wrong_phase` w `sense`, `can_use` i `can_continue`, a `denied` w innych kontekstach lub dla innego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny mob. |
| `target` | [`handle:entity`](README.md#handles) | Inny mob lub gracz w tym samym regionie albo null, aby usunąć cel. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## mob_attack

W wywołaniu `mob_ai` w fazie `act` lub w metodzie `start`, `stop` albo `tick` zadania nakazuje aktywnemu mobowi zaatakować byt tak jak w zadaniu walki wręcz. Podczas podejmowania decyzji mob wykonuje zamach i atakuje, jeśli widzi byt i ma go w zasięgu. Nie trafia bytów, których nie mógłby obrać za cel przez `mob_set_target`, np. martwych bytów lub graczy w trybie kreatywnym, ani bytów poza zasięgiem lub polem widzenia. Funkcja nadal zwraca wtedy `ok`. Gra nie narzuca odstępu między ciosami, więc ustala go wtyczka. Mob mający właściciela uderza tylko te byty, które mógłby obrać za cel przez `mob_set_target`. Jeśli wtyczka przejęła obsługę typu oswojonego wilka, obrażenia zadane przez wilka nie są zaliczane jego właścicielowi. Mob, który ma określoną wartość obrażeń od ataku, ale w podstawowej wersji gry nie walczy wręcz, np. strażnik, przywoływacz, iluzjoner, wiedźma, wither, papuga lub królik, zadaje obrażenia równe tej wartości. Obrażenia zadawane przez szlam i kostkę magmy zależą od ich rozmiaru. Creeper wykonuje zamach bez zadawania obrażeń. Funkcja zwraca `unsupported` dla moba, którego typ nie ma określonych obrażeń od ataku, np. krowy lub konia, oraz dla najmniejszego szlamu, który nie zadaje obrażeń. Zwraca `wrong_phase` w `sense`, `can_use` i `can_continue`, a `denied` w innych kontekstach lub dla innego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny mob. |
| `target` | [`handle:entity`](README.md#handles) | Inny mob lub gracz w tym samym regionie. |

W razie powodzenia zwraca 0.

## entity_remove_effect

Usuwa efekt statusu z żywego bytu. Mechanizm `mob_ai` w fazie `act` pozwala usunąć efekt z działającego moba. Serwer usuwa go przy powrocie z wywołania. Funkcja zwraca `wrong_phase` w fazach `sense` i `goal` oraz `denied` w wywołaniu `mob_ai` dla każdego bytu poza obsługiwanym mobem. Zwykłe wywołania regionalne przyjmują dowolny byt z regionu i dodają operację do kolejki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Efekt statusu. |

W razie powodzenia zwraca 0.

## entity_world

Świat, w którym znajduje się byt. Może to być również byt gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |

Wynik: [`handle:world`](README.md#handles). Świat.

## entity_by_uuid

Wyszukuje wczytany byt w dowolnym świecie według UUID. UUID gracza online wskazuje na jego byt. Jeśli żaden taki byt nie jest wczytany, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Identyfikator UUID. |

Wynik: [`handle:entity`](README.md#handles). Byt.

## entity_body

Det en entitet er akkurat nå og ikke lagrer, også en spiller, som et NBT-compound: `number`, ID-en i pakkene; `box`, kollisjonsboksen som seks desimaltall; `eyes`, hvor høyt øynene sitter; `pose`; `vehicle` og `passengers`, med UUID; `flags`, en liste over det som stemmer av `water`, `lava`, `rain`, `snow`, `bubbles`, `gliding`, `swimming`, `sneaking`, `sprinting`, `glowing`, `invisible`, `climbing` og `blocking`; `ticks`, hvor lenge den har levd; og, når den har dem, `target`, `killer`, `hand` og `using` for gjenstanden den bruker, og `last_damage`. Guiden om entiteter har alle nøklene.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_body(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |

Wynik: `bytes`. NBT-compoundet.

## entity_attribute

Ett av attributtene til en entitet, også en spiller, som et NBT-compound: `base`, `value`, med alle endringer, og `modifiers`, hver med `id`, `amount` og `operation`. Gir `not_found` for et attributt entiteten ikke har.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_attribute(uint64_t ctx, uint64_t entity, const uint8_t* attribute_ptr, size_t attribute_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |
| `attribute` | `str` | Attributtet, for eksempel `minecraft:max_health`. |

Wynik: `bytes`. NBT-compoundet.

## world_entities

Øyeblikksbilder av alle entiteter som er lastet inn i en verden: spillerne i den rekkefølgen de kom, så de andre etter entitets-ID.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.31 | server | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_entities(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |

Wynik: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Ett øyeblikksbilde per entitet.

## entity_act

Gjør noe med en entitet, også en spiller, med en gang, slik at neste kall leser det som kom av det. Det kallet har satt i kø for entiteter før dette, blir gjort først. Det blir stående selv om kallet feiler etterpå, og utløser ingen hendelser hos plugins: den som kaller, vet hva den gjorde. Når en hendelse behandles, er serveren midt i et steg, så der blir det gjort når steget er ferdig, og svaret er `{later: 1b}`. Det en native plugin ber om, venter alltid slik. En handling med et navn som begynner på `get_`, ser bare etter, så den svarer i en håndterer også, men gir en native plugin `wrong_phase`. Guiden om entiteter lister opp hva som kan gjøres.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_act(uint64_t ctx, uint64_t entity, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Entiteten, i hvilken som helst verden. |
| `act` | `str` | Hva som skal gjøres, for eksempel `set`, `hurt` eller `ride`. |
| `with` | `bytes` | Det handlingen trenger, et NBT-compound. |

Wynik: `bytes`. Det som kom av det, som et NBT-compound, eller ingenting.

## world_act

Gjør noe i en verden med en gang, slik `entity_act` gjør med en entitet: `explode` og `save`, og `get_ray`, `get_structure`, `get_biome`, `get_poi`, `get_near`, `get_burn` og `get_saved`, som bare ser. Guiden om entiteter sier hva hver av dem trenger.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.31 | server | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_world_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Verdenen. |
| `act` | `str` | Hva som skal gjøres. |
| `with` | `bytes` | Det handlingen trenger, et NBT-compound. |

Wynik: `bytes`. Det som kom av det, som et NBT-compound, eller ingenting.
