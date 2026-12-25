---
title: Nachrichten
description: Daten zwischen Instanzen eines Plugins und an andere Plugins senden.
---

# Nachrichten

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Nachrichten zwischen den Instanzen eines Plugins und an andere Plugins. Die Zustellung erfolgt an der Barriere in fester Reihenfolge (D16, D50).

## message_send

Sendet eine Nachricht an eine eigene Instanz des Plugins. Die Zustellung erfolgt an der Synchronisationsbarriere. Ein Erfolg bestätigt nur die Annahme, da das Ziel vor der Zustellung verschwinden kann. Bei einem Netzwerkaufruf wird die Nachricht nach erfolgreicher Rückkehr verschickt. So kann ein Handler für benutzerdefinierte Nutzdaten Aufgaben an die Region seines Spielers übergeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Das Nachrichtenziel. |
| `key` | `u64` | Das Handle des Ziels oder 0 für die globale Instanz. |
| `channel` | `u32` | Der Kanal, den der Empfänger in `on_call` erhält. |
| `payload` | `bytes` | Die vom Plugin kodierten Nutzdaten. |
| `flags` | `u32` | Bit 1 hält die Nachricht für einen Offline-Spieler bis zur Anmeldung zurück. Bit 2 hält sie für einen ungeladenen Chunk zurück und veranlasst dessen Laden. |

Gibt bei Erfolg 0 zurück.

## message_send_plugin

Sendet eine Nachricht an die globale Instanz eines anderen Plugins. Die Zustellung erfolgt an der Synchronisationsbarriere.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `plugin` | `str` | Die ID des empfangenden Plugins. |
| `channel` | `u32` | Der Kanal. |
| `payload` | `bytes` | Die Nutzdaten. |

Gibt bei Erfolg 0 zurück.
