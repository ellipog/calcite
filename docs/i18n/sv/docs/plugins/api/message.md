---
title: Meddelanden
description: Skicka data mellan en plugins instanser och till andra plugins.
---

# Meddelanden

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Meddelanden mellan en plugins instanser och till andra pluginer, levererade vid barriären i en fast ordning (D16, D50).

## message_send

Skickar ett meddelande till en av pluginens egna instanser, levererat vid barriären. Att anropet lyckas betyder att meddelandet godtogs, inte att det kom fram: målet kan fortfarande försvinna innan dess. Från ett nätanrop går det ut när anropet returnerar utan fel, så att en payload-hanterare kan lämna arbete till regionen som håller dess spelare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Vart det går. |
| `key` | `u64` | Målets handtag, eller 0 för den globala instansen. |
| `channel` | `u32` | Kanalen som mottagarens `on_call` får. |
| `payload` | `bytes` | Payloaden, kodad av pluginen. |
| `flags` | `u32` | Bitar: 1 behåll det åt en spelare som inte är inloggad tills spelaren ansluter, 2 behåll det åt en chunk som inte är inläst och läs in chunken. |

Returnerar 0 vid framgång.

## message_send_plugin

Skickar ett meddelande till en annan plugins globala instans, levererat vid barriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | versionstålig |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `plugin` | `str` | Den mottagande pluginens id. |
| `channel` | `u32` | Kanalen. |
| `payload` | `bytes` | Payloaden. |

Returnerar 0 vid framgång.
