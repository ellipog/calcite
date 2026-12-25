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
