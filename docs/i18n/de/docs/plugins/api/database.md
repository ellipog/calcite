---
title: Datenbanken im Datenordner
description: SQLite-Datenbanken im Datenordner öffnen und ihren Inhalt lesen und ändern.
---

# Datenbanken im Datenordner

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

SQLite-Datenbanken im Datenordner des Plugins, Aufruf für Aufruf gesteuert wie über die eigene Schnittstelle von SQLite. Das ist für Code gedacht, der einen Datenbanktreiber mitbringt, etwa ein aus Java konvertiertes Plugin. `async_sql` ist einfacher und hält den Tick nicht auf. SQL erreicht keine Datei außerhalb des Ordners: Ein `ATTACH`, das `database_run` allein erhält, nimmt einen Pfad darin an, und jedes andere, ebenso wie `VACUUM INTO`, nur eine Datenbank im Speicher. Jeder Aufruf liefert eine Antwort, die mit 33 Bytes in Little-Endian-Reihenfolge beginnt: der Ergebniscode von SQLite (`i32`), Flags (`u8`: 1 für eine offene Transaktion, 2, wenn der Aufruf fehlschlug, weil SQLite auf eine Sperre gewartet hätte, die eine andere Verbindung des Plugins haben kann, 4 für einen Aufruf, der außerhalb des Ticks weiterläuft), `changes()`, `total_changes()` und die ID der zuletzt eingefügten Zeile (je `i64`) sowie die Länge des Fehlertexts von SQLite (`u32`), der am Ende der Antwort steht. Auch ein Fehler von SQLite ist eine solche Antwort. Ein fehlgeschlagener Aufruf liefert `bad_handle` für eine unbekannte Datenbank oder Anweisung, `denied` für einen Pfad außerhalb des Ordners und `budget_exceeded` jenseits der Grenzen des Datenordners. Die Dauer dieser Aufrufe wird nicht auf die Budgets des Plugins angerechnet.

## database_open

Öffnet eine Datenbank oder legt sie an. Ihr Ordner muss vorhanden sein. Ein Plugin kann 64 offen haben. Sie werden mit ihm geschlossen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Die Datei oder leer für eine Datenbank im Arbeitsspeicher. |
| `flags` | `u32` | Die Flags von SQLite: 1 nur lesen, 2 lesen und schreiben und 4 zusammen mit 2 eine fehlende Datei anlegen. 0 entspricht 6. |

Ergebnis: `bytes`. Eine Antwort mit der Nummer der Datenbank (`u32`) für die anderen Aufrufe.

## database_close

Schließt eine Datenbank und verwirft ihre Anweisungen. Eine offene Transaktion wird zurückgerollt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Die Datenbank. |

Ergebnis: `bytes`. Eine Antwort.

## database_run

Führt alle Anweisungen eines Texts aus, ohne ihre Zeilen zu liefern.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Die Datenbank. |
| `sql` | `bytes` | Die Anweisungen in UTF-8. |
| `later` | `bool` | Ob der Aufruf außerhalb des Ticks weiterlaufen darf, wenn er lange dauert, etwa bei einem Commit, der auf den Datenträger wartet. Die Antwort hat dann Flag 4 und eine Nummer (`u32`) für `database_result`, und andere Aufrufe für die Datenbank warten darauf. Bei einem nativen Plugin geschieht das nie. |

Ergebnis: `bytes`. Eine Antwort damit, wie viele Bytes des Texts erledigt sind (`u32`), gegebenenfalls bis zur fehlgeschlagenen Anweisung.

## database_prepare

Kompiliert die erste Anweisung eines Texts.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Die Datenbank. |
| `sql` | `bytes` | Die Anweisung in UTF-8. |

Ergebnis: `bytes`. Eine Antwort mit der Nummer der Anweisung (`u32`), 0, wenn der Text keine enthält, dann der Anzahl ihrer Parameter (`u32`), ob sie nur liest (`u8`), der Anzahl der Spalten ihrer Zeilen (`u32`) und deren Namen mit vorangestellter Länge (`u32`).

## database_step

Führt eine Anweisung aus, bis sie endet oder genug Zeilen geliefert hat. Der Code der Antwort ist 100 von SQLite, wenn es mehr geben kann, und am Ende 101.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Die Anweisung. |
| `start` | `bool` | Ob sie neu beginnt, mit den Werten in `values`. Sonst macht sie dort weiter, wo sie angehalten hat. |
| `values` | `bytes` | Ein Wert für jeden Parameter: ein Byte für seine Art, dann der Wert. 0 ist null, 1 eine Ganzzahl (`i64`), 2 eine Kommazahl (`f64`), 3 ein Text und 4 ein Blob, beide mit vorangestellter Länge (`u32`). |
| `most` | `u32` | Sie stoppt nach der Zeile, mit der so viele Bytes überschritten werden. 0 ergibt also eine Zeile. |
| `later` | `bool` | Ob der Aufruf außerhalb des Ticks weiterlaufen darf, wenn er lange dauert, etwa bei einem Commit, der auf den Datenträger wartet. Die Antwort hat dann Flag 4 und eine Nummer (`u32`) für `database_result`, und andere Aufrufe für die Datenbank warten darauf. Bei einem nativen Plugin geschieht das nie. |

Ergebnis: `bytes`. Eine Antwort mit der Anzahl der Spalten und der Anzahl der Zeilen (je `u32`), dann den Werten jeder Zeile wie in `values`. Auf eine Kommazahl folgt ihr Text laut SQLite mit vorangestellter Länge (`u32`).

## database_reset

Setzt eine Anweisung auf den Anfang zurück und gibt ihre Sperren frei oder verwirft sie. Der Code der Antwort ist der Fehler ihres letzten Schritts oder 0.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Die Anweisung. |
| `drop` | `bool` | Ob sie verworfen wird. |

Ergebnis: `bytes`. Eine Antwort.

## database_set

Ändert eine Einstellung der Verbindung einer Datenbank.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Die Datenbank. |
| `setting` | `u32` | 0 für die Anzahl der Millisekunden, die sie auf die Sperre eines anderen Programms wartet, 1 zum Stoppen laufender Anweisungen und ab 16 für die Grenzen von SQLite, mit deren Nummern in SQLite plus 16. |
| `value` | `i64` | Der neue Wert. Ein negativer ändert nichts. |

Ergebnis: `bytes`. Eine Antwort mit dem vorherigen Wert (`i64`).

## database_columns

Sagt, woher die Spalten der Zeilen einer Anweisung kommen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Die Anweisung. |

Ergebnis: `bytes`. Eine Antwort mit der Anzahl (`u32`) und für jede Spalte ihren Flags (`u8`: 1, wenn sie nicht null sein darf, 2 für einen Primärschlüssel, 4, wenn sie automatisch hochzählt), dem Typ, mit dem sie angelegt wurde, und ihrer Tabelle, beide mit vorangestellter Länge (`u32`). Bei einer Spalte, die nicht direkt aus einer Tabelle stammt, sind sie leer.

## database_copy

Kopiert eine Datenbank in eine Datei im Datenordner oder eine solche Datei über die Datenbank, wie die Sicherung von SQLite.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Die Datenbank. |
| `name` | `str` | Welche Datenbank der Verbindung, etwa `main`. |
| `path` | `str` | Die Datei. |
| `restore` | `bool` | Ob von der Datei in die Datenbank kopiert wird. |

Ergebnis: `bytes`. Eine Antwort mit der Anzahl der kopierten Seiten (`u32`).

## database_result

Liefert einmal die Antwort eines Aufrufs, der außerhalb des Ticks weiterlief.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `call` | `u32` | Die Nummer des Aufrufs. |
| `wait` | `bool` | Ob darauf gewartet wird, was den Tick aufhält. |

Ergebnis: `bytes`. Die Antwort des Aufrufs oder, solange er läuft, erneut eine mit Flag 4.
