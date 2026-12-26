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

Sender konsollen en melding: en linje i serverloggen uten pluginens navn foran, slik serveren skriver sine egne. En konsoll som viser farger, har meldingens, og loggfilen bare teksten, med oversettbare deler på serverens språk. Ett kall gir én linje, med linjeskiftene meldingen har. Den teller mot det et kall kan logge, akkurat som `log`. Det som svarer på en kommando, går med `command_reply`, som RCON også får.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `message` | `bytes` | Meldingen som en NBT-tekstkomponent. |

Gibt bei Erfolg 0 zurück.

## part_running

Sier hvilken del av pluginen som kjører herfra i dette kallet, for en plugin som består av flere, slik en pakke med konverterte plugins gjør. Hvis kallet feiler eller stoppes for tiden, drivstoffet eller minnet sitt, står navnet på delen som kjørte i loggen og rapporten, og den som brukte mest av kallets tid hvis det er en annen. Et tomt navn avslutter det, og hvert kall begynner uten noe.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Navnet på delen, høyst 256 byte. Et kall kan navngi 256 deler. |

Gibt bei Erfolg 0 zurück.

## guards_logins

Sier at pluginen sjekker hvem som får spille, slik en som ber spillerne om et passord gjør, eller at den ikke gjør det lenger. Når en plugin som har sagt det går av, på grunn av feilene sine eller fordi den sier det selv, får loggen og operatørene vite at innlogginger ikke sjekkes, eller hvilken annen plugin som fortsatt gjør det. En ny versjon sier det igjen når den lastes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 655 | 1.31 | global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Hva linjene kaller den, for en plugin som er satt sammen av flere, høyst 256 byte. Tomt for pluginens ID. |
| `on` | `bool` | Om den sjekker dem. |

Gibt bei Erfolg 0 zurück.
