---
title: Datenordner
description: Dateien in einem Ordner unter plugins/ lesen, schreiben, auflisten, umbenennen und entfernen.
---

# Datenordner

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ein Ordner unter `plugins/` mit synchronem Lese- und Schreibzugriff. Pfade sind relativ zu diesem Ordner, mit `/` als Trennzeichen. Fehlt die Datei oder ein Ordner im Pfad, liefert der Aufruf `not_found`. Bei einem Pfad außerhalb des Ordners oder einer Zugriffsverweigerung durch das System lautet das Ergebnis `denied`, bei Überschreitung der Aufruf- oder Bytegrenzen `budget_exceeded` und bei allen anderen Fehlern `io_error`. `last_error` beschreibt den Grund. Die Dauer dieser Aufrufe wird nicht auf die Budgets des Plugins angerechnet.

## data_folder_read

Liest eine Datei vollständig ein. Bei mehr als 16 MiB lautet das Ergebnis `io_error`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei. |

Ergebnis: `bytes`. Der Dateiinhalt.

## data_folder_write

Ersetzt eine Datei vollständig oder erstellt sie. Der neue Inhalt wird zunächst in eine separate Datei im selben Ordner geschrieben. Diese ersetzt durch Umbenennen die Zieldatei. So bleibt bei einem Absturz entweder die alte oder die neue Datei erhalten. Der übergeordnete Ordner muss vorhanden sein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei. |
| `data` | `bytes` | Der neue Dateiinhalt, höchstens 16 MiB. |

Gibt bei Erfolg 0 zurück.

## data_folder_append

Hängt Daten an eine Datei an oder erstellt die Datei. Der übergeordnete Ordner muss vorhanden sein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei. |
| `data` | `bytes` | Die anzuhängenden Daten, höchstens 16 MiB. |

Gibt bei Erfolg 0 zurück.

## data_folder_stat

Gibt an, ob der Pfad auf eine Datei oder einen Ordner verweist, wie groß der Eintrag ist und wann er zuletzt geändert wurde. Fehlt der Eintrag, lautet das Ergebnis `not_found`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Pfad oder ein leerer Wert für den Datenordner selbst. |

Ergebnis: [`layout:DataFolderStat`](types.md#datafolderstat). Die Angaben zum Eintrag am angegebenen Pfad.

## data_folder_list

Listet die Namen in einem Ordner auf, sortiert nach ihren Bytes.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Ordner oder ein leerer Wert für den Datenordner selbst. |

Ergebnis: `str`. Die Namen, jeweils durch ein Nullbyte getrennt. Bei einem leeren Ordner ist das Ergebnis leer.

## data_folder_make

Erstellt einen Ordner und alle fehlenden übergeordneten Ordner. Liefert 1, wenn der Ordner angelegt wurde, und 0, wenn er bereits vorhanden war. Blockiert eine Datei den Pfad, lautet das Ergebnis `io_error`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Ordner oder ein leerer Wert für den Datenordner selbst. |

Gibt 1 für ja und 0 für nein zurück.

## data_folder_remove

Entfernt eine Datei oder einen leeren Ordner. Bei einem nicht leeren Ordner liefert der Aufruf `io_error`, beim Datenordner selbst `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei oder der Ordner. |

Gibt bei Erfolg 0 zurück.

## data_folder_rename

Verschiebt eine Datei oder einen Ordner innerhalb des Datenordners. Eine Datei ersetzt eine vorhandene Datei am Zielpfad. Für einen Ordner muss der Zielpfad frei sein, sonst lautet das Ergebnis `io_error`. Der übergeordnete Zielordner muss vorhanden sein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `from` | `str` | Die zu verschiebende Datei oder der zu verschiebende Ordner. |
| `to` | `str` | Der neue Pfad. |

Gibt bei Erfolg 0 zurück.
