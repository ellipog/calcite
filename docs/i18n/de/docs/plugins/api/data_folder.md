---
title: Datenordner
description: Dateien in einem Ordner unter plugins/ lesen, schreiben, auflisten, umbenennen und entfernen.
---

# Datenordner

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ein Ordner unter `plugins/` mit synchronem Lese- und Schreibzugriff. Pfade sind relativ zu diesem Ordner, mit `/` als Trennzeichen. Ist `data_folder` in der `plugin.toml` eine Liste, beginnt ein Pfad mit dem Namen seines Ordners. Fehlt die Datei oder ein Ordner im Pfad, liefert der Aufruf `not_found`. Bei einem Pfad außerhalb des Ordners oder einer Zugriffsverweigerung durch das System lautet das Ergebnis `denied`, bei Überschreitung der Aufruf- oder Bytegrenzen `budget_exceeded` und bei allen anderen Fehlern `io_error`. `last_error` beschreibt den Grund. Die Dauer dieser Aufrufe wird nicht auf die Budgets des Plugins angerechnet.

## data_folder_read

Liest eine Datei vollständig ein. Bei mehr als 16 MiB lautet das Ergebnis `io_error`. Eine solche liest `data_folder_read_part` in Teilen.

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

## data_folder_space

Sagt, wie groß der Datenträger einer Datei oder eines Ordners ist und wie viel davon frei ist. Für den Datenordner selbst gibt es schon eine Antwort, bevor er existiert. Jeder andere Pfad liefert `not_found`, wenn dort nichts ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Pfad oder ein leerer Wert für den Datenordner selbst. |

Ergebnis: [`layout:DataFolderSpace`](types.md#datafolderspace). Der Speicherplatz des Datenträgers.

## data_folder_set_modified

Setzt, wann eine Datei oder ein Ordner zuletzt geändert wurde, ohne den Inhalt zu ändern. Es gelten dieselben Pfade wie bei `data_folder_write`. Liefert `not_found`, wenn dort nichts ist, und `denied` bei einer schreibgeschützten Datei.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei oder der Ordner. |
| `modified` | `i64` | Der Zeitpunkt in Millisekunden seit 1970. |

Gibt bei Erfolg 0 zurück.

## world_file_open

Öffnet eine Datei im Weltordner des Servers zum Lesen und liefert ihre Nummer, größer als 0. Gelesen wird eine Kopie der Datei in ihrem jetzigen Stand, mit allem, was der Server zum Schreiben in sie ausgegeben hat. Eine Regionsdatei ist also vollständig, egal wie lange das Plugin braucht und was der Server währenddessen speichert. Ob mehrere Dateien zusammenpassen, ist Sache des Plugins: `save-off`, `save-all flush`, die Dateien, dann `save-on`. Die Kopie entsteht außerhalb des Ticks, daher wartet dieser Aufruf nie. Höchstens 16 Dateien gleichzeitig. Jenseits der Grenzen für Kopien und für freien Speicherplatz kommt `budget_exceeded`. `not_found`, wenn es die Datei nicht gibt, und `denied` für das Geheimnis der Welt, `worldgen_secret.dat`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei, wie `world_folder_list` sie nennt. |

Ergebnis: `u32`. Die Nummer der Datei.

## world_file_read

Liest aus einer offenen Datei. Nur am Ende der Datei kommen weniger Bytes als verlangt und dahinter keine. Solange ihre Kopie noch nicht da ist, kommt `pending`, und `io_error`, wenn sie sich nicht anlegen lässt. Eine Aufzeichnung behält, wie viele Bytes gelesen wurden, und ihre Prüfsumme, nicht die Bytes. Eine Wiedergabe, die zu einem Lesevorgang kommt, stimmt also ab dort nicht mehr überein.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `file` | `u32` | Die Nummer, die `world_file_open` geliefert hat. |
| `from` | `u64` | Die Stelle des ersten Bytes in der Datei. |
| `length` | `u32` | Wie viele Bytes, höchstens 16 MiB. |
| `wait` | `bool` | Ob auf die Kopie gewartet wird, solange ein Tick noch warten darf. Der Server steht währenddessen still. Der eigene Thread eines Plugins fragt daher besser erneut. |

Ergebnis: `bytes`. Die Angaben zum Eintrag am angegebenen Pfad.

## world_file_close

Gibt eine offene Datei frei. Alle eines Plugins werden freigegeben, wenn es endet oder eine neue Version es ablöst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `file` | `u32` | Die Nummer, die `world_file_open` geliefert hat. |

Gibt bei Erfolg 0 zurück.

## world_folder_stat

Sagt, ob ein Pfad im Weltordner des Servers eine Datei oder ein Ordner ist, wie groß sie ist und wann zuletzt etwas geändert wurde. Es ist für ein Plugin gedacht, das nach Welten sucht, wie die für Bukkit: `dimensions/minecraft/the_nether` ist der Ordner des Nethers. Eine offene Welt hat ihre Ordner `region`, `entities`, `poi` und `data`, schon bevor darin etwas gespeichert ist, ebenso eine geschlossene, die ein Plugin erstellt hat. Außerhalb von `dimensions` nennt es nur, was direkt im Ordner liegt. Was in einer Datei steht, sagt es nicht. Liefert `not_found`, wenn dort nichts ist. Ein Plugin mit `world_files` erfährt alles, was im Ordner ist.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Pfad oder leer für den Weltordner selbst. |

Ergebnis: [`layout:DataFolderStat`](types.md#datafolderstat). Die Angaben zum Eintrag am angegebenen Pfad.

## world_folder_list

Listet die Namen in einem Ordner im Weltordner des Servers auf, nach ihren Bytes sortiert und nach den Regeln von `world_folder_stat`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Der Ordner oder leer für den Weltordner selbst. |

Ergebnis: `str`. Die Namen, jeweils durch ein Nullbyte getrennt. Bei einem leeren Ordner ist das Ergebnis leer.

## data_folder_read_part

Liest einen Teil einer Datei, etwa einer, die für `data_folder_read` zu groß ist. Weniger Bytes als verlangt gibt es nur am Dateiende, dahinter keine. Jeder Aufruf öffnet die Datei neu. Ändert sie sich zwischen zwei Aufrufen, können die Teile aus beiden Fassungen stammen. `bad_argument` bei mehr als 16 MiB auf einmal.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei. |
| `from` | `u64` | Die Position des ersten Bytes in der Datei. |
| `length` | `u64` | Die Anzahl der Bytes, höchstens 16 MiB. |

Ergebnis: `bytes`. Die gelesenen Bytes.
