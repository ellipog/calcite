---
title: Uppgifter
description: Kör kod senare eller med jämna mellanrum, och avbryt den.
---

# Uppgifter

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Fördröjda och upprepade uppgifter som följer sin ägare mellan regioner.

## task_schedule

Schemalägger en uppgift efter en fördröjning, en gång eller upprepat. Dess fångster följer med den, så den överlever att dess ägare flyttar till en annan region. Ett regionalt handtag är preliminärt fram till barriären. Om regioner konkurrerar om de sista platserna vinner lägre region-id:n, och sedan inskickningsordningen. Värden loggar varje avvisat handtag, som blir inaktuellt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Vad den följer. |
| `key` | `u64` | Ägarens handtag, eller 0 för den globala instansen. |
| `delay` | `u32` | Tickar innan den körs första gången. |
| `period` | `u32` | Tickar mellan körningar, eller 0 för att köra en gång. |
| `callback` | `u32` | Återanropets nummer som pluginens `on_call` får. |
| `captures` | `bytes` | Det som uppgiften behöver när den körs, kodat av pluginen. |

Resultat: [`handle:task`](README.md#handles). Uppgiften.

## task_cancel

Avbryter en uppgift.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Uppgiften. |

Returnerar 0 vid framgång.

## task_current

Ger uppgiften som kör det här återanropet. Andra anrop ger `not_found`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Resultat: [`handle:task`](README.md#handles). Uppgiften som körs.

## task_queued

Kontrollerar om insticksprogrammets uppgift står i kö som det här anropet ser den. En föråldrad uppgift eller en annans uppgift ger false.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Uppgiften att kontrollera. |

Resultat: `bool`. Om en körning väntar.

## task_pending

Listar insticksprogrammets synliga uppgifter med ändringarna i det här anropet. Bara återanropet får medskickade data.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:TaskInfo`](types.md#taskinfo). En `TaskInfo` per väntande uppgift.

## task_cancel_all

Avbryter pluginens synliga väntande uppgifter, vem de än följer, även timrarna från `@every`. Pågående återanrop fortsätter. Om anropet misslyckas återställs uppgifterna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Antalet avbrutna uppgifter.

## task_schedule_until_leave

Schemalägger en engångsuppgift eller en återkommande uppgift för en spelare, en entitet eller en chunk. Ett regionalt handtag är preliminärt fram till barriären. Om ägaren försvinner medan uppgiften väntar behåller den handtaget och ska köra `on_leave` en gång globalt vid nästa uppgiftstick. Vanliga regler för tidsbudget och avbrott gäller. En global ägare ger `bad_argument`. En preliminär entitet som aldrig dyker upp räknas som försvunnen efter 600 tickar. Om chunken för en engångsuppgift inte är helt inläst när den ska köras ligger uppgiften kvar och körs senare. Med `task_schedule` försvinner den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Vad den följer. |
| `key` | `u64` | Ägarens handtag. Om du anger en spelares entitet följer uppgiften spelaren. |
| `delay` | `u32` | Tickar innan den körs första gången. |
| `period` | `u32` | Tickar mellan körningar, eller 0 för att köra en gång. |
| `callback` | `u32` | Återanropets nummer som pluginens `on_call` får. |
| `on_leave` | `u32` | Återanropsnumret som skickas till `on_call` i globalt omfång tillsammans med de ursprungliga bytena. Återanropet har inte tillgång till regionen. |
| `captures` | `bytes` | Det som uppgiften behöver när den körs, kodat av pluginen. |

Resultat: [`handle:task`](README.md#handles). Uppgiften.
