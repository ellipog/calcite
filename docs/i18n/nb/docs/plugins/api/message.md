---
title: Meldinger
description: Send data mellom instansene av en plugin og til andre plugins.
---

# Meldinger

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Meldinger mellom instanser av samme plugin og til andre plugins. De leveres i fast rekkefølge ved barrieren (D16, D50).

## message_send

Sender en melding til en av pluginens egne instanser. Den leveres ved barrieren. At kallet lykkes, betyr at meldingen er godtatt, ikke at den er kommet fram. Målet kan fortsatt forsvinne før det. Fra et net-kall sendes den når kallet returnerer uten feil, så en håndterer for nyttelast kan overlate arbeid til regionen der spilleren er.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Hvor meldingen skal. |
| `key` | `u64` | Mottakerens handle, eller 0 for den globale instansen. |
| `channel` | `u32` | Kanalen som mottakerens `on_call` får. |
| `payload` | `bytes` | Nyttelasten, kodet av pluginen. |
| `flags` | `u32` | Bit 1 lagrer meldingen til en frakoblet spiller logger inn. Bit 2 beholder den for en chunk som ikke er lastet inn, og laster inn chunken. |

Returnerer 0 når kallet lykkes.

## message_send_plugin

Sender en melding til den globale instansen av en annen plugin. Meldingen leveres ved barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `plugin` | `str` | ID-en til pluginen som mottar meldingen. |
| `channel` | `u32` | Kanalen. |
| `payload` | `bytes` | Nyttelasten. |

Returnerer 0 når kallet lykkes.
