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

## task_current

Gibt die Aufgabe dieses Callbacks zurück. Andere Aufrufe ergeben `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

Ergebnis: [`handle:task`](README.md#handles). Die laufende Aufgabe.

## task_queued

Prüft, ob die Aufgabe dieses Plugins in diesem Aufruf als ausstehend gilt. Veraltete oder fremde Aufgaben ergeben false.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | Die zu prüfende Aufgabe. |

Ergebnis: `bool`. Ob eine Ausführung aussteht.

## task_pending

Listet die sichtbaren Aufgaben dieses Plugins samt Änderungen dieses Aufrufs auf. Nur der Callback erhält die mitgegebenen Daten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layouts:TaskInfo`](types.md#taskinfo). Ein `TaskInfo` pro ausstehender Aufgabe.

## task_cancel_all

Bricht alle sichtbaren ausstehenden Aufgaben dieses Plugins ab, egal wem sie folgen, auch die Timer von `@every`. Der laufende Callback läuft weiter. Schlägt der Aufruf fehl, werden die Abbrüche verworfen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

Ergebnis: `u32`. Die Anzahl abgebrochener Aufgaben.

## task_schedule_until_leave

Plant eine einmalige oder wiederkehrende Aufgabe für einen Spieler, eine Entität oder einen Chunk. Ein regionales Handle ist bis zur Barriere vorläufig. Verschwindet der Besitzer bei ausstehender Aufgabe, ist unter demselben Handle ein einmaliger globaler Aufruf von `on_leave` für den nächsten Aufgabentick vorgesehen. Es gelten die üblichen Regeln für Zeitbudget und Abbruch. Ein globaler Besitzer führt zu `bad_argument`. Erscheint eine vorläufige Entität nie, gilt sie nach 600 Ticks als verschwunden. Ist der Chunk einer einmaligen Aufgabe zum Ausführungszeitpunkt noch nicht vollständig geladen, bleibt sie ausstehend und läuft später. Bei `task_schedule` entfällt sie.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | Das Ziel, dem die Aufgabe folgt. |
| `key` | `u64` | Das Handle des Besitzers. Bei Angabe der Entität eines Spielers folgt die Aufgabe dem Spieler. |
| `delay` | `u32` | Ticks bis zur ersten Ausführung. |
| `period` | `u32` | Ticks zwischen Ausführungen oder 0 für eine einmalige Ausführung. |
| `callback` | `u32` | Die Callback-Nummer, die `on_call` des Plugins erhält. |
| `on_leave` | `u32` | Die Callback-Nummer, die `on_call` im globalen Kontext zusammen mit den ursprünglich übergebenen Daten erhält. Der Callback hat keinen Regionszugriff. |
| `captures` | `bytes` | Die vom Plugin kodierten Daten, die die Aufgabe zur Ausführung benötigt. |

Ergebnis: [`handle:task`](README.md#handles). Die Aufgabe.
