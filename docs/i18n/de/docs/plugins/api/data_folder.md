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

## data_folder_space

Sier hvor stor disken en fil eller mappe ligger på, er, og hvor mye av den som er ledig. Selve datamappen har et svar før den finnes, og enhver annen sti gir `not_found` når det ikke er noe der.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Stien, eller tom for selve datamappen. |

Ergebnis: [`layout:DataFolderSpace`](types.md#datafolderspace). Plassen på disken.

## data_folder_set_modified

Setter når en fil eller mappe sist ble endret, uten å endre innholdet. Stiene er de samme som `data_folder_write` tar. Gir `not_found` når det ikke er noe der, og `denied` for en skrivebeskyttet fil.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |
| `modified` | `i64` | Tidspunktet, i millisekunder siden 1970. |

Gibt bei Erfolg 0 zurück.

## world_file_open

Åpner en fil i serverens verdensmappe for lesing og gir nummeret dens, større enn 0. Det som leses, er en kopi av filen slik den er nå, med alt serveren har gitt fra seg for å skrives til den. En regionfil er derfor hel, uansett hvor lang tid pluginen bruker og hva serveren lagrer imens. Om flere filer passer sammen, er opp til pluginen: `save-off`, `save-all flush`, filene og så `save-on`. Kopien lages utenfor ticken, så dette kallet venter aldri. Høyst 16 filer om gangen, og over grensene for kopier og ledig plass på disken gir det `budget_exceeded`. `not_found` når det ikke finnes noen slik fil, og `denied` for verdenens egen hemmelighet, `worldgen_secret.dat`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 658 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Filen, slik `world_folder_list` har den. |

Ergebnis: `u32`. Filens nummer.

## world_file_read

Leser fra en åpen fil. Gir færre byte enn det ble bedt om bare ved slutten av filen, og ingen etter den. Så lenge kopien ikke er klar, gir det `pending`, og `io_error` hvis den ikke kan lages. Et opptak tar vare på hvor mange byte som ble lest og kontrollsummen deres, ikke selve bytene, så en avspilling som kommer til en lesing, er ikke lenger den samme derfra.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 659 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |
| `from` | `u64` | Plassen til den første byten i filen. |
| `length` | `u32` | Hvor mange byte, høyst 16 MiB. |
| `wait` | `bool` | Om kallet skal vente på kopien, så lenge en tick fortsatt kan vente. Serveren står stille imens, så en plugins egen tråd bør heller spørre igjen. |

Ergebnis: `bytes`. Det som er der.

## world_file_close

Gir slipp på en åpen fil. Alle filene til en plugin slippes når den avsluttes eller en ny versjon av den tar over.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 662 | 1.31 | region, global, net, server, live | `world_files` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |

Gibt bei Erfolg 0 zurück.

## world_folder_stat

Sier om en sti i serverens verdensmappe er en fil eller en mappe, hvor stor den er, og når den sist ble endret. Det er for en plugin som leter etter verdener, slik Bukkits gjør: `dimensions/minecraft/the_nether` er mappen til Nether. En åpen verden har mappene `region`, `entities`, `poi` og `data` også før noe er lagret i dem, og det har også en lukket verden som en plugin laget. Utenfor `dimensions` forteller den bare om det som ligger rett i mappen. Innholdet i filer gis ikke. Gir `not_found` når ingenting er der. En plugin med `world_files` får vite om alt som er i den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 680 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Stien, eller tomt for selve verdensmappen. |

Ergebnis: [`layout:DataFolderStat`](types.md#datafolderstat). Det som er der.

## world_folder_list

Lister navnene i en mappe i serverens verdensmappe, sortert etter bytene, etter reglene for `world_folder_stat`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 681 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt for selve verdensmappen. |

Ergebnis: `str`. Navnene med en nullbyte mellom seg, tomt for en tom mappe.
