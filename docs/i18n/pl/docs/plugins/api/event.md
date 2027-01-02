---
title: Funkcje obsługi zdarzeń
description: Subskrybuj zdarzenia serwera, zmieniaj je lub anuluj i definiuj własne zdarzenia wtyczki.
---

# Funkcje obsługi zdarzeń

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Subskrypcje zdarzeń, modyfikowanie i anulowanie bieżącego zdarzenia oraz zdarzenia definiowane przez wtyczki.

## event_subscribe

Subskrybuje zdarzenie w imieniu wtyczki. Host przekazuje tylko zdarzenia subskrybowane przez co najmniej jedną wtyczkę, więc nieużywane zdarzenia nie powodują narzutu. Niektóre zdarzenia wymagają dodatkowego uprawnienia oprócz `events`. Bez niego funkcja zwraca `missing_capability`. Uprawnienie `action_audit` jest wymagane dla `block_break_check`, `block_break_committed`, `item_pickup_committed` i `world_restore_result`, `protect_mining` dla `player_break_check` z priorytetem poniżej `observe`, `mine_as_player` dla `player_mined` i `player_break_result`, a `virtual` dla `virtual_menu`. `player_teleport_result`, `player_drop_result` i `terrain_result` wymagają też `world_write`. `plugin_broadcast` wymaga `broadcast_filter`. Subskrypcja `service_change` wymaga też uprawnienia `messaging`. `player_profile_result` wymaga też `net_http`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 74 | 1.0 | global, tylko w fazie wczytywania | `events` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_subscribe(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | `event` | ID zdarzenia. |
| `priority` | [`enum:Priority`](types.md#priority) | Moment uruchomienia funkcji obsługi. |

Wynik: [`handle:subscription`](README.md#handles). Subskrypcja.

## event_cancel

Anuluje bieżące zdarzenie lub cofa jego anulowanie. Anulowanie pozostaje w mocy, dopóki kolejna funkcja obsługi go nie cofnie. Zwraca `denied` podczas obsługi z priorytetem `observe` lub gdy danego zdarzenia nie można anulować, jak w niektórych przypadkach `block_break`. Zmiany wprowadzone przez funkcję obsługi są zatwierdzane w chwili jej zakończenia niezależnie od tego, czy zdarzenie ostatecznie zostanie anulowane. Sprzeciwu zgłoszonego w `player_break_check`, `block_break_check` lub `player_sign_command` nie można wycofać. Próba wycofania zwraca `denied`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 75 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_cancel(uint64_t ctx, uint32_t cancelled);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `cancelled` | `bool` | Czy zdarzenie ma zostać anulowane. |

W razie powodzenia zwraca 0.

## event_cancelled

Czy bieżące zdarzenie jest w tej chwili anulowane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 76 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_cancelled(uint64_t ctx);
```

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## event_set_field

Zmienia jedno z modyfikowalnych pól bieżącego zdarzenia. Zmianę widzą kolejne funkcje obsługi, a w przypadku zdarzenia wtyczki również kod, który je wywołał. Funkcja zwraca `denied` przy obsłudze z priorytetem `observe`, dla pola zdarzenia wtyczki przeznaczonego tylko do odczytu lub pola, którego nie można już zmienić, np. w zdarzeniu `block_break` dla pola `drops`, gdy część przedmiotów już wypadła. Dla zdarzenia wbudowanego zwraca `bad_argument`, jeśli wartość ma nieprawidłowy typ lub wykracza poza zakres pola albo jeśli przedmiot podany osobno lub na liście jest nieprawidłowy bądź nie można go zapisać. Przykłady obejmują brak `id`, nieznany identyfikator lub zbyt głęboko zagnieżdżone dane. W zdarzeniach `block_break`, `entity_death` i `player_death` pole `drops` nie może również zawierać narzędzia z całkowicie wyczerpaną wytrzymałością. Dla zdarzenia wtyczki funkcja zwraca `not_found` dla pola niewymienionego w schemacie oraz `bad_argument`, gdy znacznik NBT wartości jest inny niż znacznik pola.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 77 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_set_field(uint64_t ctx, const uint8_t* field_ptr, size_t field_len, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `field` | `str` | Nazwa pola. |
| `value` | `bytes` | Nowa wartość w postaci znacznika NBT odpowiadającego jej typowi. Pusta wartość powoduje pominięcie pola opcjonalnego. Pól zdarzenia wtyczki nie można pomijać. |

W razie powodzenia zwraca 0.

## event_define

Definiuje zdarzenie wtyczki, które mogą subskrybować inne wtyczki. Zdarzenie zachowuje ID przy przeładowywaniu wtyczki w trakcie pracy serwera. Nowa wersja wtyczki może przy ponownym definiowaniu zdarzenia dodać pola. Jeśli usunie pole, zmieni jego typ lub możliwość jego modyfikacji, serwer odrzuci przeładowanie. Funkcja zwraca `bad_argument` dla nieprawidłowej nazwy lub schematu, `conflict` dla nazwy zdefiniowanej już przez wtyczkę podczas tego ładowania oraz `budget_exceeded`, gdy wtyczka zdefiniuje ponad 256 zdarzeń w bieżącej sesji serwera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 78 | 1.0 | global, tylko w fazie wczytywania | `messaging` | `plugin_events` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_define(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* schema_ptr, size_t schema_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa zdarzenia w przestrzeni nazw wtyczki. Tak jak nazwa usługi zawiera od 1 do 128 znaków spośród `a-z`, `0-9`, `_`, `-` i `.`. |
| `schema` | `bytes` | Złożony znacznik NBT z jednym wpisem na każde pole. Limit wynosi 64 wpisy. Każdy wpis jest znacznikiem złożonym zawierającym `type`, czyli ciąg znaków z nazwą typu pola dla subskrybentów, oraz `mutable`, czyli bajt o wartości 1, jeśli subskrybenci mogą zmieniać pole za pomocą `event_set_field`. Pole bez `mutable` jest tylko do odczytu. |

Wynik: `u32`. ID zdarzenia większe lub równe `plugin_event_base`.

## event_fire

Wywołuje zdarzenie zdefiniowane przez tę wtyczkę. Przed powrotem uruchamia w bieżącym zakresie funkcje obsługi subskrybentów w takiej samej kolejności i z tymi samymi zasadami anulowania co dla zdarzeń wbudowanych. Każda funkcja obsługi działa na zasadach wywołania usługi. Ma do dyspozycji najwyżej tyle czasu, ile pozostało wywołującemu, a głębokość zagnieżdżenia nie może przekraczać 4 wywołań, wliczając usługi i zdarzenia. Serwer zachowuje zmiany tylko wtedy, gdy kod wywołujący zdarzenie zakończy się powodzeniem. Serwer pomija funkcję obsługi, jeśli brakuje na nią czasu lub jej wtyczka jest już w łańcuchu wywołań. Funkcja zwraca `denied` dla zdarzenia innej wtyczki oraz w wywołaniach `mob_ai`, `on_unload` i dostawcy uprawnień, a także `not_found` dla nieznanego zdarzenia. Dane muszą zawierać wszystkie pola ze schematu i tylko te pola, każde pod właściwą nazwą, dokładnie raz i w najkrótszej postaci. Naruszenie tych wymagań powoduje zwrócenie `bad_argument`. Ten sam błąd występuje, gdy ciąg znaków zawiera surowy bajt zerowy, rozmiar danych przekracza 1 MiB lub typ NBT wartości nie zgadza się z typem pola. Kontrola odbywa się nawet przy braku subskrybentów. Funkcja zwraca `wrong_phase` w `on_load`. Pola, których typ ma nazwę nadaną w samym schemacie, nie podlegają dalszej weryfikacji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 79 | 1.0 | region, global, server, live | `messaging` | `plugin_events` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_fire(uint64_t ctx, uint32_t event, const uint8_t* payload_ptr, size_t payload_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | `u32` | ID zwrócone przez `event_define`. |
| `payload` | `bytes` | Pola w postaci złożonego znacznika NBT zawierającego wszystkie pola ze schematu. |

Wynik: `bytes`. Jeden bajt o wartości 1, jeśli zdarzenie ostatecznie anulowano, lub 0 w przeciwnym razie. Dalej znajduje się złożony znacznik NBT z polami w stanie pozostawionym przez funkcje obsługi. Jeśli żadna z nich nie ustawiła żadnego pola, zwracane są oryginalne bajty danych.

## event_lookup

Wyszukuje zdarzenie innej wtyczki według nazwy, aby można je było zasubskrybować przez `event_subscribe`. Jeśli wtyczka wywołująca ma wymaganą lub opcjonalną zależność od wtyczki definiującej zdarzenie, ta druga ładuje się jako pierwsza. Funkcja zwraca `not_found`, jeśli wtyczka definiująca zdarzenie nie jest załadowana lub nie definiuje takiego zdarzenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 156 | 1.0 | global, tylko w fazie wczytywania | `events` | `plugin_events` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `plugin` | `str` | ID wtyczki definiującej zdarzenie. |
| `name` | `str` | Nazwa zdarzenia. |

Wynik: `u32`. ID zdarzenia.

## event_flags

Informuje, czy funkcja obsługi może anulować bieżące zdarzenie lub zmienić któreś z jego pól oraz czy zdarzenie jest w tej chwili anulowane. Sprawdź te informacje przed wykonaniem czynności wymagającej anulowania zdarzenia, ponieważ niektóre zdarzenia, np. `block_break`, można anulować tylko w określonych sytuacjach. Funkcja obsługi o priorytecie `observe` nie otrzymuje ani flagi `cancellable`, ani `writable`. Poza funkcją obsługi zdarzenia wywołanie zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.17 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_flags(uint64_t ctx, uint32_t* out);
```

Wynik: [`enum:EventFlag`](types.md#eventflag). Bity `EventFlag`.

## event_subscribe_filtered

Subskrybuje zdarzenie dla bytów spełniających warunki filtra, więc dla pozostałych funkcja obsługi nie jest wywoływana. Działa dla `entity_death`, `entity_land`, `mob_block_contact`, `player_attack_entity`, `player_spin_contact`, `player_interact_entity`, `effect_apply`, `entity_effect_tick`, `sulfur_launch`, `projectile_hit`, `projectile_enter_liquid`, `portal_use` i `portal_exit`, a dla innych zdarzeń zwraca `bad_argument`. W obu zdarzeniach dotyczących pocisków filtr sprawdza sam pocisk. Wtyczka może subskrybować zdarzenie raz dla każdego priorytetu, z filtrem lub bez niego. Kolejna próba zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 439 | 1.43 | global, tylko w fazie wczytywania | `events` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_subscribe_filtered(uint64_t ctx, uint32_t event, uint32_t priority, uint64_t filter, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | `event` | ID zdarzenia. |
| `priority` | [`enum:Priority`](types.md#priority) | Moment uruchomienia funkcji obsługi. |
| `filter` | [`handle:filter`](README.md#handles) | Filtr należący do tej wtyczki. |

Wynik: [`handle:subscription`](README.md#handles). Subskrypcja.

## event_set_required

Określa, czy po wyłączeniu wtyczki gracze mogą dalej niszczyć bloki bez jej funkcji obsługi `player_break_check` o priorytecie `priority`. Funkcja obsługi jest wymagana, jeśli to wywołanie nie stanowi inaczej: gdy jej wtyczka jest wyłączona, każde zniszczenie bloku jest odrzucane aż do ponownego uruchomienia serwera. Gdy `required` ma wartość false, bloki można niszczyć bez niej. Dopóki wtyczka działa, nieudane wywołanie funkcji obsługi nadal odrzuca dane zniszczenie. Zwraca `unsupported` dla innego zdarzenia, `bad_argument` dla `observe`, które nigdy nie blokuje zniszczenia, oraz `not_found`, jeśli wtyczka nie subskrybuje zdarzenia z priorytetem `priority`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 443 | 1.47 | global, tylko w fazie wczytywania | `events` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_set_required(uint64_t ctx, uint32_t event, uint32_t priority, uint32_t required);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | `event` | ID zdarzenia `player_break_check`. |
| `priority` | [`enum:Priority`](types.md#priority) | Priorytet, z którym zasubskrybowano funkcję obsługi. |
| `required` | `bool` | Czy bez funkcji obsługi niszczenie bloków jest odrzucane. |

W razie powodzenia zwraca 0.

## event_mend_plan

Podczas `item_mend` sprawdza propozycję dla tego kroku po dotychczasowych zmianach celu, wielkości naprawy i pozostałego doświadczenia. Anulowanie lub nieprawidłowy cel nie zużywa doświadczenia. Poza tym zdarzeniem zwraca `wrong_phase`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 514 | 1.137 | region, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_mend_plan(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Nienazwany złożony tag NBT z polami Int `target`, `amount`, `spent` i `left` oraz polem Byte `cancelled`. Wielkość naprawy ogranicza uszkodzenie celu. Kolejne procedury obsługi mogą zmienić tę propozycję.

## event_levels

Określa, na których z sześciu poziomów `EventLevel` wtyczka otrzymuje subskrybowane zdarzenie wbudowane, zamiast priorytetów z `event_subscribe`. Obowiązuje po zakończeniu wywołania, także podczas działania serwera, a przy pustym zbiorze wtyczka nie jest wywoływana dla zdarzenia. W obrębie poziomu funkcje obsługi działają w kolejności zgłoszenia. `early`, `normal` i `late` odpowiadają tym z `Priority`, a `observe` następuje po wszystkich sześciu. Każde wywołanie mówi, których poziomów dotyczy: jego cel to ID zdarzenia plus zbiór pomnożony przez 2^40. Kolejne poziomy, pomiędzy którymi nikt inny nie nasłuchuje, przychodzą w jednym wywołaniu. Funkcja obsługi `@on` tego zdarzenia jest wywoływana dla każdego z nich.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 754 | 1.193 | region, global, net, server, live | `events` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_event_levels(uint64_t ctx, uint32_t event, uint32_t levels);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `event` | `event` | ID zdarzenia. Dla własnego zdarzenia wtyczki zwraca `bad_argument`, a dla niesubskrybowanego `not_found`. |
| `levels` | [`enum:EventLevel`](types.md#eventlevel) | Bity `EventLevel`, 0 oznacza żaden. Inne bity zwracają `bad_argument`. |

W razie powodzenia zwraca 0.
