---
title: Grundfunktionen
description: Version und Funktionen der Plugin-API prüfen, die Eingabe eines Aufrufs lesen, sein Ergebnis zurückgeben und ins Serverlog schreiben.
---

# Grundfunktionen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

ABI-Version, Funktionen, Berechtigungen, Fehler, Logging sowie Ein- und Ausgabe des aktuellen Aufrufs.

## abi_version

Die ABI-Version des Hosts. Wurde ein Plugin für eine neuere Nebenversion kompiliert, prüft es vor der Nutzung später hinzugekommener Funktionen, ob der Host sie unterstützt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Ergebnis: `u32`. Die Version als `major << 16 | minor`.

## has_feature

Ob dieser Host eine Funktion (`host.has(feature)`) bietet.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `feature` | `u32` | Das Bit der Funktion. |

Gibt 1 für ja und 0 für nein zurück.

## has_capability

Ob das Plugin diese Berechtigung erhalten hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `capability` | `u32` | Das Bit der Berechtigung. |

Gibt 1 für ja und 0 für nein zurück.

## last_error

Die Fehlermeldung zum letzten fehlgeschlagenen Aufruf in dieser Ausführung für Protokolle und Nachrichten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Die Meldung oder ein leerer Wert, wenn kein Aufruf fehlgeschlagen ist.

## log

Schreibt eine Zeile unter dem Namen des Plugins ins Serverprotokoll.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | Die Protokollstufe. |
| `message` | `str` | Die Protokollzeile. |

Gibt bei Erfolg 0 zurück.

## plugin_id

Die ID des Plugins aus der Datei `plugin.toml`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Die ID.

## invocation_input

Die Eingabe für den aktuellen Hostaufruf gemäß `CallKind`. Das Plugin ruft die Eingabe selbst ab. So schreibt der Host nie ungefragt in den Speicher des Plugins.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Die Eingabe.

## invocation_output

Legt die Ausgabe für den aktuellen Hostaufruf fest. Das kann das Ergebnis einer Provider-Operation oder eines Dienstaufrufs sein oder die Vorschlagsliste für einen Befehl.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `data` | `bytes` | Die Ausgabe, die jede zuvor festgelegte Ausgabe ersetzt. |

Gibt bei Erfolg 0 zurück.

## scratch_read

Liest bis zu `len` Bytes ab `offset` aus einem temporären Puffer, um große Ergebnisse abschnittsweise abzurufen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Der Puffer. |
| `offset` | `u64` | Das erste zu lesende Byte. |
| `len` | `u32` | Maximale Anzahl zu lesender Bytes. |

Ergebnis: `bytes`. Bis zu `len` Bytes ab `offset` oder eine leere Bytefolge, wenn `offset` am Ende oder dahinter liegt.

## scratch_free

Gibt einen temporären Puffer vorzeitig frei. Am Ende der Ausführung würde er automatisch freigegeben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Der Puffer. |

Gibt bei Erfolg 0 zurück.

## take_result

Liefert das vollständige Ergebnis des letzten Aufrufs dieser Ausführung, dessen `str`-, `bytes`- oder Layout-Ergebnis zu groß für den Puffer war. Der Host hält es zum Abruf bereit, sodass der Aufruf nicht wiederholt werden muss. Liegt kein Ergebnis vor, wird `not_found` zurückgegeben. Die Bytes bleiben bei zu kleinem Abrufpuffer erhalten. Sie werden nach erfolgreichem Abruf oder am Ende der Ausführung verworfen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Die zwischengespeicherten Ergebnisbytes.

## plugin_limits

Gibt an, wie viel Speicher und Stack das Plugin hier nutzen darf. Der Betreiber kann die Grenzen mit `heap-mb` ändern. Ein Plugin mit eigener Speicherverwaltung, etwa ein aus Java konvertiertes Plugin, fragt die Grenzen beim Laden ab und kann Speichermangel selbst melden, bevor der Server es stoppt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: [`layout:PluginLimits`](types.md#pluginlimits). Die Grenzen.

## console_send

Sendet der Konsole eine Nachricht: eine Zeile im Serverlog ohne den Namen des Plugins davor, wie der Server selbst schreibt. Eine Konsole mit Farben zeigt die der Nachricht, die Logdatei nur den Text, übersetzbare Teile in den Worten des Servers. Ein Aufruf ergibt eine Zeile mit den Zeilenumbrüchen der Nachricht. Er zählt wie `log` zu dem, was ein Aufruf protokollieren darf. Antworten auf einen Befehl gehören in `command_reply`, die auch RCON erhält.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `message` | `bytes` | Die Nachricht als NBT-Textkomponente. |

Gibt bei Erfolg 0 zurück.

## part_running

Sagt, welcher Teil des Plugins ab hier in diesem Aufruf läuft, für ein Plugin aus mehreren Teilen wie ein Bündel konvertierter Plugins. Schlägt der Aufruf fehl oder wird er wegen Zeit, Fuel oder Speicher gestoppt, nennen Log und Bericht den laufenden Teil und den mit dem größten Zeitanteil, falls das ein anderer ist. Ein leerer Name beendet das, und jeder Aufruf beginnt ohne einen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Name des Teils, höchstens 256 Bytes. Ein Aufruf kann 256 Teile nennen. |

Gibt bei Erfolg 0 zurück.

## guards_logins

Sagt, dass das Plugin prüft, wer spielen darf, etwa weil es Spieler nach einem Passwort fragt, oder dass es das nicht mehr tut. Wird ein solches Plugin deaktiviert, wegen seiner Fehler oder auf eigenen Wunsch, erfahren Log und Operatoren, dass Anmeldungen nicht geprüft werden oder welches andere Plugin es noch tut. Eine neue Version sagt es beim Laden erneut.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Wie die Meldungen es nennen, bei einem Plugin aus mehreren Teilen, höchstens 256 Bytes. Leer für die Plugin-ID. |
| `on` | `bool` | Ob es sie prüft. |

Gibt bei Erfolg 0 zurück.

## late_mark

Lässt das Plugin seine eigenen langsamen Aufrufe beenden, wie es ein aus Java konvertiertes mit einem Fehler tut, den nur dieser Aufruf sieht. Hat ein Aufruf seine Zeit verbraucht, addiert der Server `step` zu der 32-Bit-Zahl bei `at` im Speicher des Plugins und wiederholt das von Zeit zu Zeit, solange der Aufruf dauert. Der Code des Plugins sieht sich diese Zahl an und beendet, was er tut. Ein Aufruf, der so lange dauert, bis Plugins den Tick nicht länger aufhalten dürfen, wird weiterhin endgültig gestoppt. Wird einmal beim Laden angefordert. Für ein für Paper gemachtes WebAssembly-Plugin mit `hold_tick`, `unsupported` für alle anderen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `at` | `u64` | Die Adresse der Zahl im Speicher des Plugins. |
| `step` | `u32` | Was jedes Mal addiert wird. |

Gibt bei Erfolg 0 zurück.
