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
