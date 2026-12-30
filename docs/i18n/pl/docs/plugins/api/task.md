---
title: Zadania
description: Uruchamiaj kod z opóźnieniem lub cyklicznie i anuluj zaplanowane wykonania.
---

# Zadania

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Zadania opóźnione i cykliczne, które podążają za właścicielem między regionami.

## task_schedule

Planuje jednorazowe lub cykliczne wykonanie zadania po określonym opóźnieniu. Przechwycone dane są przenoszone razem z zadaniem, dzięki czemu zadanie pozostaje aktywne po przejściu właściciela do innego regionu. Uchwyt regionalny jest tymczasowy do chwili osiągnięcia bariery synchronizacji. Jeśli kilka regionów ubiega się o ostatnie wolne miejsca, pierwszeństwo mają regiony o niższych identyfikatorach, a następnie decyduje kolejność zgłoszeń. Host odnotowuje w dzienniku każdy odrzucony uchwyt, który traci ważność.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Typ właściciela, za którym podąża zadanie. |
| `key` | `u64` | Uchwyt właściciela lub 0 dla instancji globalnej. |
| `delay` | `u32` | Liczba ticków do pierwszego wykonania. |
| `period` | `u32` | Liczba ticków między wykonaniami lub 0, aby wykonać zadanie tylko raz. |
| `callback` | `u32` | Numer funkcji zwrotnej przekazywany do `on_call` wtyczki. |
| `captures` | `bytes` | Zakodowane przez wtyczkę dane potrzebne do wykonania zadania. |

Wynik: [`handle:task`](README.md#handles). Zadanie.

## task_cancel

Anuluje zadanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Zadanie. |

W razie powodzenia zwraca 0.

## task_current

Zwraca zadanie wykonujące tę funkcję zwrotną. Inne wywołania zwracają `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Wynik: [`handle:task`](README.md#handles). Wykonywane zadanie.

## task_queued

Sprawdza, czy z perspektywy tego wywołania zadanie wtyczki jest w kolejce. Zadanie nieaktualne lub innej wtyczki daje false.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Sprawdzane zadanie. |

Wynik: `bool`. Czy wykonanie czeka w kolejce.

## task_pending

Zwraca widoczne zadania wtyczki wraz ze zmianami z tego wywołania. Przechwycone dane otrzymuje tylko funkcja zwrotna.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: [`layouts:TaskInfo`](types.md#taskinfo). Jeden `TaskInfo` na oczekujące zadanie.

## task_cancel_all

Anuluje widoczne oczekujące zadania tej wtyczki, bez względu na właściciela, także timery z `@every`. Bieżąca funkcja zwrotna działa dalej. Nieudane wywołanie cofa anulowanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Wynik: `u32`. Liczba anulowanych zadań.

## task_schedule_until_leave

Planuje zadanie jednorazowe lub cykliczne dla gracza, bytu lub chunka. Uchwyt regionalny jest tymczasowy do chwili zatwierdzenia na barierze. Gdy właściciel zniknie w trakcie oczekiwania, zadanie zachowuje uchwyt, a serwer planuje jedno globalne wywołanie `on_leave` na następny tick zadań. Obowiązują zwykłe zasady dotyczące limitu czasu i anulowania. Właściciel globalny powoduje błąd `bad_argument`. Jeśli tymczasowy byt w ogóle się nie pojawi, po 600 tickach jest uznawany za utracony. Jeśli chunk zadania jednorazowego nie jest w pełni wczytany w chwili wykonania, zadanie czeka i wykona się później, a `task_schedule` je odrzuca.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Typ właściciela, za którym podąża zadanie. |
| `key` | `u64` | Uchwyt właściciela. Jeśli wskażesz byt gracza, zadanie podąża za graczem. |
| `delay` | `u32` | Liczba ticków do pierwszego wykonania. |
| `period` | `u32` | Liczba ticków między wykonaniami lub 0, aby wykonać zadanie tylko raz. |
| `callback` | `u32` | Numer funkcji zwrotnej przekazywany do `on_call` wtyczki. |
| `on_leave` | `u32` | Numer funkcji zwrotnej przekazywany do `on_call` w kontekście globalnym wraz z pierwotnymi danymi. Funkcja nie ma dostępu do regionu. |
| `captures` | `bytes` | Zakodowane przez wtyczkę dane potrzebne do wykonania zadania. |

Wynik: [`handle:task`](README.md#handles). Zadanie.
