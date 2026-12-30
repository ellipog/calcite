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

Nakazuje mobowi dojść do wskazanego punktu tak jak metoda `moveTo` zadania. System nawigacji moba wyznacza trasę i prowadzi go do celu. W fazie `act` wywołania `mob_ai` oraz w metodach `start`, `stop` i `tick` zadania przyjmuje tylko aktywnego moba, a dla innego zwraca `denied`. W `sense`, `can_use` i `can_continue` zwraca `wrong_phase`. Hosty od wersji 1.45 przyjmują tę funkcję także w innych wywołaniach regionu, dla dowolnego moba w regionie. Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. W takich wywołaniach funkcja zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina, a także dla moba, który nie chodzi po ścieżkach: szlamu, kostki magmy, siarkowego sześcianu, ghasta, szczęśliwego ghasta, fantoma, vexa, nietoperza, kałamarnicy, świecącej kałamarnicy i shulkera. Starsze hosty zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `to` | [`layout:Vec3`](types.md#vec3) | Punkt docelowy o skończonych współrzędnych, do 30,000,000 bloków w poziomie i ze współrzędną y od -4,096 do 4,096. |
| `speed` | `f64` | Modyfikator prędkości będący liczbą skończoną od 0 do 10 włącznie. Wartość 1 oznacza zwykłą prędkość chodzenia moba. |

W razie powodzenia zwraca 0.

## mob_stop

Nakazuje mobowi porzucić wyznaczoną trasę. W fazie `act` wywołania `mob_ai` oraz w metodach `start`, `stop` i `tick` zadania przyjmuje tylko aktywnego moba, a dla innego zwraca `denied`. W `sense`, `can_use` i `can_continue` zwraca `wrong_phase`. Hosty od wersji 1.45 przyjmują tę funkcję także w innych wywołaniach regionu, dla dowolnego moba w regionie. Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. W takich wywołaniach funkcja zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina. Starsze hosty zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |

W razie powodzenia zwraca 0.

## mob_look_at

Nakazuje mobowi obrócić głowę w stronę wskazanego punktu ze zwykłą dla niego prędkością. W fazie `act` wywołania `mob_ai` oraz w metodach `start`, `stop` i `tick` zadania przyjmuje tylko aktywnego moba, a dla innego zwraca `denied`. W `sense`, `can_use` i `can_continue` zwraca `wrong_phase`. Hosty od wersji 1.45 przyjmują tę funkcję także w innych wywołaniach regionu, dla dowolnego moba w regionie. Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. W takich wywołaniach funkcja zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina. Starsze hosty zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt o skończonych współrzędnych, do 30,000,000 bloków w poziomie i 20,000,000 bloków w górę lub w dół. |

W razie powodzenia zwraca 0.

## mob_set_target

Nakazuje mobowi obrać cel tak jak w zadaniu wyboru celu albo porzucić bieżący cel. Jeśli mob nie może zaatakować wskazanego bytu, pozostaje bez celu. Dotyczy to martwego bytu, gracza w trybie kreatywnym lub obserwatora, ghasta, bytu, którego nie zaatakuje żelazny golem, oraz właściciela oswojonego moba. Mob mający właściciela może obrać za cel tylko taki byt, jaki wybrałby oswojony wilk w obronie właściciela. Wyklucza to samego właściciela, creepera, ghasta, oswojonego wilka tego samego właściciela, inne oswojone zwierzęta, w tym oswojone konie, oraz graczy, którym właściciel nie może zadać obrażeń. Gdy właściciel jest offline, mob nie może obrać za cel żadnego gracza. Wskazanie niedozwolonego celu nadal zwraca `ok` i pozostawia moba bez celu. Tak jak w podstawowej wersji gry, creeper zachowuje dotychczasowy cel, jeśli otrzyma polecenie obrania kozy za cel. W fazie `act` wywołania `mob_ai` oraz w metodach `start`, `stop` i `tick` zadania przyjmuje tylko aktywnego moba, a dla innego zwraca `denied`. W `sense`, `can_use` i `can_continue` zwraca `wrong_phase`. Hosty od wersji 1.45 przyjmują tę funkcję także w innych wywołaniach regionu, dla dowolnego moba w regionie. Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. W takich wywołaniach funkcja zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina. Starsze hosty zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `target` | [`handle:entity`](README.md#handles) | Inny mob lub gracz w tym samym regionie albo null, aby usunąć cel. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## mob_attack

Nakazuje mobowi zaatakować byt tak jak w zadaniu walki wręcz. Podczas podejmowania decyzji mob wykonuje zamach i atakuje, jeśli widzi byt i ma go w zasięgu. Nie trafia bytów, których nie mógłby obrać za cel przez `mob_set_target`, np. martwych bytów lub graczy w trybie kreatywnym, ani bytów poza zasięgiem lub polem widzenia. Funkcja nadal zwraca wtedy `ok`. Gra nie narzuca odstępu między ciosami, więc ustala go wtyczka. Mob mający właściciela uderza tylko te byty, które mógłby obrać za cel przez `mob_set_target`. Jeśli wtyczka przejęła obsługę typu oswojonego wilka, obrażenia zadane przez wilka nie są zaliczane jego właścicielowi. Mob, który ma określoną wartość obrażeń od ataku, ale w podstawowej wersji gry nie walczy wręcz, np. strażnik, przywoływacz, iluzjoner, wiedźma, wither, papuga lub królik, zadaje obrażenia równe tej wartości. Obrażenia zadawane przez szlam i kostkę magmy zależą od ich rozmiaru. Creeper wykonuje zamach bez zadawania obrażeń. Funkcja zwraca `unsupported` dla moba, którego typ nie ma określonych obrażeń od ataku, np. krowy lub konia, oraz dla najmniejszego szlamu, który nie zadaje obrażeń. W fazie `act` wywołania `mob_ai` oraz w metodach `start`, `stop` i `tick` zadania przyjmuje tylko aktywnego moba, a dla innego zwraca `denied`. W `sense`, `can_use` i `can_continue` zwraca `wrong_phase`. Hosty od wersji 1.45 przyjmują tę funkcję także w innych wywołaniach regionu, dla dowolnego moba w regionie. Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. W takich wywołaniach funkcja zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina. Starsze hosty zwracają `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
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

## entity_filter

Tworzy filtr bytów podczas ładowania wtyczki lub wyszukuje filtr utworzony wtedy z tego samego `spec`. Byt musi spełniać warunek każdego podanego klucza. `types` to lista ID typów bytów, z których wystarczy dowolny. `type_tag` to tag typów bytów bez znaku `#`. `category` to kategoria mobów, np. `monster`, `creature` lub `misc`. Bez kluczy filtr przepuszcza każdy byt. ID bez przestrzeni nazw dotyczą podstawowej wersji gry. Typ lub tag, którego serwer nie ma, do niczego nie pasuje i jest raz odnotowywany w dzienniku. Tagi są ponownie odczytywane po `/reload`. Funkcja zwraca `bad_argument` dla nieznanego klucza lub kategorii, `budget_exceeded` po przekroczeniu 64 filtrów w jednej wtyczce, a po zakończeniu ładowania `not_found` dla filtra, którego wtyczka nie utworzyła. Filtr innej wtyczki powoduje błąd `stale_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `spec` | `bytes` | Tag złożony NBT z warunkami filtra. Wszystkie pola `types`, `type_tag` i `category` są opcjonalne. |

Wynik: [`handle:filter`](README.md#handles). Filtr. Ten sam `spec` zawsze daje ten sam filtr.

## entity_matches

Informuje, czy byt, w tym gracz, spełnia warunki filtra.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `filter` | [`handle:filter`](README.md#handles) | Filtr należący do tej wtyczki. |

Wynik: `bool`. Czy byt spełnia warunki.

## entity_swing

Po udanym wywołaniu zleca wymach ręką żywej istoty. Nie zeruje siły ataku. Nic się nie dzieje w pierwszej połowie wcześniejszego wymachu ani wtedy, gdy przedmiot w ręce gracza na to nie pozwala.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, mob lub stojak na zbroję. |
| `hand` | `u32` | 0 dla głównej ręki, 1 dla drugiej. |
| `kind` | `u32` | 0 bez animacji, 1 dla uderzenia, 2 dla pchnięcia. |
| `duration` | `i32` | Podstawowy czas w tickach, co najmniej zero. Wymachu nie można zakończyć wcześniej. |
| `to_self` | `bool` | Wyślij animację również do gracza wykonującego wymach. |

W razie powodzenia zwraca 0.

## entity_hurt_animation

Po udanym wywołaniu dodaje animację trafienia do kolejki. Byt nie otrzymuje obrażeń ani odrzutu. Animację widzą gracze śledzący byt oraz sam trafiony gracz, jeśli zostanie wskazany jako odbiorca.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, mob lub stojak na zbroję, który ma wyglądać na trafiony. |
| `yaw` | `f32` | Kierunek trafienia w stopniach, zgodnie z ruchem wskazówek zegara, licząc od przodu. Wartość musi być skończona. Wpływa tylko na kamerę trafionego gracza. |
| `viewer` | [`handle:player`](README.md#handles) | Jeden odbiorca, także sam trafiony gracz. Po pominięciu tego parametru animację widzą wszyscy gracze śledzący byt z wyjątkiem trafionego. Może to być uchwyt null. |
| `to_self` | `bool` | Pokaż trafienie także trafionemu graczowi, oprócz odbiorcy lub graczy śledzących byt. Parametr jest pomijany w przypadku innych bytów. |

W razie powodzenia zwraca 0.

## projectile_hit_entity

Dodaje do kolejki trafienie pociskiem w byt. Nawet po przyjęciu żądania można anulować trafienie w `projectile_hit`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Strzała, rzucony przedmiot, haczyk, kula ognia lub inny pocisk w locie. |
| `target` | [`handle:entity`](README.md#handles) | Inny byt w tym samym świecie. |
| `use_point` | `bool` | Używa `at` dla zdarzenia gry przy lądowaniu. W przeciwnym razie używa położenia pocisku w chwili obsługi trafienia. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt o skończonych współrzędnych w świecie. Ignorowany, gdy `use_point` jest fałszywe. |

W razie powodzenia zwraca 0.

## entity_nbt_remove

Usuwa jedno pole NBT najwyższego poziomu podczas wprowadzania zmiany. Brak pola niczego nie zmienia. Dla gracza oraz dla `id`, `UUID` i `Pos` zwraca `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `name` | `str` | Dosłowna nazwa pola o długości od 1 do 65535 bajtów. |

W razie powodzenia zwraca 0.

## entity_damage_with

Dodaje do kolejki trafienie ze źródłem i danymi wtyczki. Serwer ustala reguły obrażeń. Trafienie zadziała, nawet jeśli `direct` lub `attacker` już nie istnieje, jak śnieżka po własnym trafieniu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, który otrzyma obrażenia. |
| `amount` | `f32` | Skończone, nieujemne obrażenia przed uwzględnieniem pancerza. |
| `source` | [`layout:DamageSource`](types.md#damagesource) | Dozwolona jest tylko flaga 512 oznaczająca położenie. Atakujący wymaga bezpośredniego źródła. Żaden z nich nie może być graczem ani zwierzęciem z właścicielem. |
| `context` | `bytes` | Złożony znacznik NBT w formacie sieciowym do 4096 bajtów. Dekoder ma limit 16384 bajtów. Puste bajty oznaczają pusty znacznik złożony. |

W razie powodzenia zwraca 0.

## entity_weapon

Odczytuje stos przedmiotów używany w bieżącym ataku. Inne typy bytów zwracają `bad_argument`. Przy ograniczonym widoku wywołanie może zwrócić `unsupported` lub `wrong_phase`. Odpowiedź powyżej 1 MiB daje `budget_exceeded`. Jeśli za ten byt odpowiada inny wątek, wywołanie zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie lub dowolny wczytany byt z uprawnieniem `whole_world`. |

Wynik: `bytes`. Nienazwany znacznik złożony NBT zawierający ciąg `source` (`main_hand`, `off_hand`, `spin`, `arrow`, `spectral_arrow`, `trident`, `snowball` lub `ice_ball`) i opcjonalny stos `item`. `AttackWeapon.read` sprawdza poprawność stosu.

## entities_in_box_filtered

Odczytuje te same pozycje w tej samej kolejności co `entities_in_box` i zachowuje tylko byty spełniające zarejestrowany filtr. Filtr sprawdza bezpośrednio migawki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Granice bloków włącznie. |
| `filter` | [`handle:filter`](README.md#handles) | Filtr zarejestrowany przez tę wtyczkę. |

Wynik: [`layouts:EntitySnapshot`](types.md#entitysnapshot). Pasujące migawki w kolejności zapytania.

## entity_active_item

Odczytuje przedmiot używany w chwili ostatniej aktualizacji. Funkcja zwrotna musi mieć dostęp do lokalnego bytu. Oczekujące zmiany w slotach nie wpływają na odczyt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, żywy mob lub stojak na zbroję. |

Wynik: `bytes`. Bezimienny znacznik NBT typu Compound o rozmiarze do 1 MiB. Jest pusty, gdy byt niczego nie używa lub brakuje stosu, którego można użyć. W pozostałych przypadkach zawiera `hand` (Int, 0 dla głównej ręki lub 1 dla drugiej), `item` (Compound), `duration` i `remaining` (Int) oraz opcjonalnie `block_delay` (Int, tylko dla graczy). Czas jest podany w tickach ze znakiem. `remaining` może być ujemne.

## entity_display_update

Zmienia ustawienia istniejącego bytu wyświetlającego bez ponownego wczytywania zawartości. Interpolacja rozpoczyna się od nowa tylko po jawnym podaniu opóźnienia startu. Bez niego zmiana transformacji, trybu billboard, jasności, ustawień cienia lub czasu interpolacji powoduje przeskok trwającej animacji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |
| `nbt` | `bytes` | Ustawienia w złożonym tagu NBT. |

W razie powodzenia zwraca 0.

## entity_display_delay

Odczytuje opóźnienie startu, które śledzi byt wyświetlający.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w tym regionie. |

Wynik: `i32`. Opóźnienie w taktach jako liczba ze znakiem.

## entity_recovery

Odczytuje pociski tkwiące w ciele i ochronę przed kolejnymi trafieniami. Dla bytu niedostępnego w ograniczonym widoku wywołanie może zwrócić `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, mob lub stojak na zbroję w zakresie wywołania. |

Wynik: [`layout:LivingRecovery`](types.md#livingrecovery). Bieżące liczby, czasy odliczania i próg obrażeń.

## entity_fishing_hook

Odczytuje haczyk wędki. Nie losuje liczb i nie sprawdza żadnego bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Haczyk wędki w tym regionie. Inny byt zwraca `bad_argument`. |

Wynik: [`layout:FishingHook`](types.md#fishinghook). Haczyk w obecnym stanie. Funkcja obsługi `fishing_hook_state` zastaje jeszcze stan, z którego haczyk wychodzi.

## mob_route

Odczytuje trasę, na której jest mob. Zwraca `not_found` dla moba bez trasy, `unsupported` dla bytu, który tak jak przy `mob_navigate` nie chodzi po ścieżkach, a `conflict` dla moba w środku jego tury.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |

Wynik: `bytes`. Trasa w kolejności little-endian: indeks następnego węzła (`u32`), 1, jeśli dociera do celu (`u32`), x, y i z celu oraz zasięg (każde `i32`), liczba bloków od ostatniego węzła do celu wzdłuż osi (`f32`), liczba węzłów (`u32`), a potem x, y i z (każde `i32`) każdego węzła.

## mob_find_route

Znajduje trasę, którą mob poszedłby z miejsca, w którym jest, z uwzględnieniem jego rozmiaru, kosztów ścieżek i limitów. Czyta tylko załadowane chunki i nie zmienia moba ani jego liczb losowych. Jeśli celu nie da się osiągnąć, trasa kończy się tak blisko, jak dotarło wyszukiwanie. Zwraca `not_found`, gdy mob nie może teraz szukać trasy, np. w powietrzu, gdy trasy nie ma lub gdy cel leży poza granicą świata lub w niezaładowanym chunku. Zwraca `unsupported` dla bytu, który nie chodzi po ścieżkach, lub typu, którego `pathfinding` zajęła wtyczka, a w środku tury moba może zwrócić `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Blok docelowy, do 30,000,000 bloków w poziomie i 4,096 w górę lub w dół. Mob, który chodzi, kieruje się na podłoże w tym miejscu. |
| `reach` | `i32` | Ile bloków od celu, wzdłuż osi, liczy się jako dotarcie, od 0 do 256. |

Wynik: `bytes`. Trasa w postaci zwracanej przez `mob_route`, z pierwszym węzłem jako następnym.

## mob_follow_route

Nakazuje mobowi pójść trasą, którą dla niego znaleziono, na tych samych zasadach co `mob_navigate`. Ruszając, mob szuka trasy ponownie i idzie nią tylko wtedy, gdy nadal kończy się w `end`. W przeciwnym razie robi dalej to, co robił. Polecenie zastępuje wydane wcześniej `mob_navigate` lub `mob_stop`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Cel trasy. |
| `reach` | `i32` | Zasięg trasy, od 0 do 256. |
| `end` | [`layout:BlockPos`](types.md#blockpos) | Ostatni węzeł trasy. |
| `speed` | `f64` | Modyfikator prędkości będący liczbą skończoną od 0 do 10 włącznie. |

W razie powodzenia zwraca 0.

## mob_navigation

Odczytuje, jak mob znajduje swoje trasy i nimi podąża. Zwraca `not_found` dla moba w chunku, który nie jest aktualizowany, `unsupported` dla bytu, który nie chodzi po ścieżkach, a w środku tury moba może zwrócić `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |

Wynik: [`layout:MobNavigation`](types.md#mobnavigation). Jego ustawienia i limity.

## mob_set_navigation

Ustawia, na co pozwalają trasy moba, dopóki pozostaje załadowany. Zmiana wchodzi w życie przy powrocie z wywołania i dotyczy następnej trasy, której mob szuka. Ochrona pozostawia moba bez zmian. W wywołaniach zadania zwraca `wrong_phase`. Niektóre z tych ustawień zmienia sama gra, np. drzwi vindicatora podczas najazdu, i zastępuje wtedy twoje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie, który chodzi po ścieżkach. |
| `chosen` | `u32` | Bity 1 ustaw unoszenie się na wodzie, 2 może się unosić, 4 ustaw otwieranie drzwi, 8 może otwierać drzwi, 16 ustaw przechodzenie przez otwarte drzwi, 32 może przechodzić. |

W razie powodzenia zwraca 0.

## mob_start_route

Wysyła moba trasą do bloku i podaje, czy mob idzie. Wyszukuje tak jak `mob_find_route`, a mob rusza trasą przy powrocie z wywołania, zanim jego zadania wykonają się następnym razem. Wynik to false, gdy trasy nie ma, gdy cel leży poza granicą świata lub w niezaładowanym chunku lub gdy mob nie może teraz szukać trasy albo nie działa samodzielnie. Zmiany, które to samo wywołanie wprowadza w świecie, mogą go jeszcze zatrzymać. W wywołaniach dostawcy zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | Blok docelowy, tak jak w `mob_find_route`. |
| `reach` | `i32` | Ile bloków od celu, wzdłuż osi, liczy się jako dotarcie, od 0 do 256. |
| `speed` | `f64` | Modyfikator prędkości będący liczbą skończoną od 0 do 10 włącznie. |

Wynik: `bool`. Czy mob idzie.

## mob_look

Nakazuje mobowi obrócić głowę w stronę punktu z wybraną prędkością, na tych samych zasadach co `mob_look_at`. Liczy się jako ten sam rodzaj polecenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `at` | [`layout:Vec3`](types.md#vec3) | Punkt. |
| `turn` | `f32` | O ile stopni głowa obraca się w każdym ticku, od 0 do 180. |
| `tilt` | `f32` | O ile stopni najwyżej patrzy w górę lub w dół, od 0 do 180. |

W razie powodzenia zwraca 0.

## mob_behavior

Odczytuje, jak mob zachowuje się samodzielnie. Zwraca `unsupported` dla bytu, który nie jest mobem, oraz dla smoka Endu i manekina, a w środku tury moba może zwrócić `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |

Wynik: [`layout:MobBehavior`](types.md#mobbehavior). Jak zachowuje się teraz.

## mob_set_behavior

Ustawia, jak mob zachowuje się samodzielnie. Mob, który nie działa, nadal się porusza, gdy ktoś go popchnie lub uderzy albo gdy spada, i unosi się na wodzie, jeśli robiłyby to jego zadania, ale nie wykonuje poleceń. Zmiana wchodzi w życie przy powrocie z wywołania i zapisuje się razem z mobem. Ochrona pozostawia moba bez zmian. W wywołaniach zadania zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Mob w tym regionie. |
| `chosen` | `u32` | Bity 1 ustaw, czy działa samodzielnie, 2 działa, 4 ustaw, co robi na poziomie pokojowym, 8 znika, 16 zostaje, żaden z nich dla zachowania jego typu. |

W razie powodzenia zwraca 0.
