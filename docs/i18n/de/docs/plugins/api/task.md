---
title: Aufgaben
description: Code später oder in regelmäßigen Abständen ausführen und die Ausführung abbrechen.
---

# Aufgaben

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Verzögerte und wiederkehrende Aufgaben, die ihrem Besitzer über Regionsgrenzen hinweg folgen.

## task_schedule

Plant eine einmalige oder wiederkehrende Aufgabe mit Verzögerung. Die erfassten Daten bleiben bei der Aufgabe, auch wenn ihr Besitzer die Region wechselt. Ein regionales Handle ist bis zur Tick-Barriere vorläufig. Konkurrieren Regionen um die letzten Plätze, haben niedrigere Regions-IDs Vorrang. Danach entscheidet die Reihenfolge der Anfragen. Der Host protokolliert jedes abgelehnte Handle, das dadurch ungültig wird.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Das Ziel, dem die Aufgabe folgt. |
| `key` | `u64` | Das Handle des Besitzers oder 0 für die globale Instanz. |
| `delay` | `u32` | Ticks bis zur ersten Ausführung. |
| `period` | `u32` | Ticks zwischen Ausführungen oder 0 für eine einmalige Ausführung. |
| `callback` | `u32` | Die Callback-Nummer, die `on_call` des Plugins erhält. |
| `captures` | `bytes` | Die vom Plugin kodierten Daten, die die Aufgabe zur Ausführung benötigt. |

Ergebnis: [`handle:task`](README.md#handles). Die Aufgabe.

## task_cancel

Bricht eine Aufgabe ab.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Die Aufgabe. |

Gibt bei Erfolg 0 zurück.
