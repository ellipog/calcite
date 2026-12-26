---
title: Oppgaver
description: Kjør kode senere eller med faste mellomrom, og avbryt den.
---

# Oppgaver

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Forsinkede og gjentakende oppgaver som følger eieren på tvers av regioner.

## task_schedule

Planlegger en oppgave etter en forsinkelse, én gang eller gjentatte ganger. Verdiene oppgaven har fanget opp, følger med når eieren flytter til en annen region. Et regionalt handle er foreløpig fram til barrieren. Konkurrerer regioner om de siste plassene, vinner laveste region-ID, deretter innsendingsrekkefølgen. Hosten logger hvert avvist handle, som blir ugyldig.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Hva oppgaven følger. |
| `key` | `u64` | Eierens handle, eller 0 for den globale instansen. |
| `delay` | `u32` | Antall tick før første kjøring. |
| `period` | `u32` | Antall tick mellom kjøringer, eller 0 for å kjøre én gang. |
| `callback` | `u32` | Callbacknummeret som pluginens `on_call` får. |
| `captures` | `bytes` | Det oppgaven trenger når den kjører, kodet av pluginen. |

Resultat: [`handle:task`](README.md#handles). Oppgaven.

## task_cancel

Avbryter en oppgave.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Oppgaven. |

Returnerer 0 når kallet lykkes.
