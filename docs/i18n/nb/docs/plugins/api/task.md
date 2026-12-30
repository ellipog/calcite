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

## task_current

Gir oppgaven som kjører dette tilbakekallet. Andre kall gir `not_found`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Resultat: [`handle:task`](README.md#handles). Oppgaven som kjører.

## task_queued

Sjekker om oppgaven til dette programtillegget står i kø slik dette kallet ser den. En utløpt eller fremmed oppgave gir false.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Oppgaven som skal sjekkes. |

Resultat: `bool`. Om en kjøring venter.

## task_pending

Lister de synlige oppgavene til dette programtillegget med endringene i dette kallet. Bare tilbakekallet får de lagrede dataene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layouts:TaskInfo`](types.md#taskinfo). Én `TaskInfo` per ventende oppgave.

## task_cancel_all

Avbryter de synlige ventende oppgavene til denne pluginen, uansett hvem de følger, også timerne fra `@every`. Tilbakekallet som kjører fortsetter. Mislykkes kallet, forkastes avbruddene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Antall avbrutte oppgaver.

## task_schedule_until_leave

Planlegger en engangsoppgave eller en gjentakende oppgave for en spiller, en entitet eller en chunk. Et regionalt handle er foreløpig fram til barrieren. Hvis eieren forsvinner mens oppgaven venter, beholder den handlet og skal kjøre `on_leave` én gang globalt i neste oppgavetick. De vanlige reglene for tidsbudsjett og avbrudd gjelder. En global eier gir `bad_argument`. En foreløpig entitet som aldri dukker opp, regnes som borte etter 600 tick. Hvis chunken til en engangsoppgave ikke er helt lastet inn når den skal kjøre, blir oppgaven stående og kjører senere. Med `task_schedule` faller den bort.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Hva oppgaven følger. |
| `key` | `u64` | Eierens handle. Angir du en spillers entitet, følger oppgaven spilleren. |
| `delay` | `u32` | Antall tick før første kjøring. |
| `period` | `u32` | Antall tick mellom kjøringer, eller 0 for å kjøre én gang. |
| `callback` | `u32` | Callbacknummeret som pluginens `on_call` får. |
| `on_leave` | `u32` | Funksjonsnummeret som sendes til `on_call` i globalt omfang sammen med de opprinnelige bytene. Funksjonen har ikke tilgang til regionen. |
| `captures` | `bytes` | Det oppgaven trenger når den kjører, kodet av pluginen. |

Resultat: [`handle:task`](README.md#handles). Oppgaven.
