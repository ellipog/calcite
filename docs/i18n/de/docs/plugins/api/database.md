---
title: Databaser i datamappen
description: Åpne SQLite-databaser i datamappen til pluginen, og les og endre det som ligger i dem.
---

# Databaser i datamappen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

SQLite-databaser i pluginens datamappe, styrt ett kall om gangen slik SQLites eget grensesnitt er. Det er for kode som har med sin egen databasedriver, som en plugin konvertert fra Java. `async_sql` er enklere, og holder ikke ticken igjen. SQL når ingen filer utenfor mappen: en `ATTACH` som `database_run` får alene, tar en sti i den, og enhver annen, som `VACUUM INTO`, bare en database i minnet. Hvert kall gir et svar som begynner med 33 byte, little-endian: resultatkoden fra SQLite (`i32`), flagg (`u8`: 1 for en åpen transaksjon, 2 der kallet mislyktes fordi SQLite ville ha ventet på en lås, som en annen av pluginens tilkoblinger kan ha, 4 for et kall som fortsetter utenfor ticken), `changes()`, `total_changes()` og ID-en til raden som sist ble satt inn (`i64` hver), og lengden på det SQLite sier om en feil (`u32`), som står på slutten av svaret. En feil i SQLite er også et slikt svar. Et kall som mislykkes, gir `bad_handle` for en database eller en setning som ikke finnes, `denied` for en sti utenfor mappen, og `budget_exceeded` over datamappens grenser. Tiden disse kallene bruker, teller ikke mot pluginens budsjetter.

## database_open

Åpner en database, eller lager den. Mappen den ligger i, må finnes. En plugin kan ha 64 åpne, og de lukkes sammen med den.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Filen, eller tomt for en database i minnet. |
| `flags` | `u32` | Flaggene til SQLite: 1 for bare å lese, 2 for å lese og skrive, og 4 sammen med 2 for å lage en fil som mangler. 0 er det samme som 6. |

Ergebnis: `bytes`. Et svar med nummeret til databasen (`u32`), til de andre kallene.

## database_close

Lukker en database og fjerner setningene dens. En transaksjon som står åpen, rulles tilbake.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Databasen. |

Ergebnis: `bytes`. Et svar.

## database_run

Kjører alle setningene i en tekst, uten å gi radene deres.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `sql` | `bytes` | Setningene, i UTF-8. |
| `later` | `bool` | Om den kan fortsette utenfor ticken der den tar lang tid, slik en commit som venter på disken gjør. Svaret har da flagg 4 og et nummer (`u32`) til `database_result`, og andre kall på databasen venter på den. Et kall fra en native plugin gjør det aldri. |

Ergebnis: `bytes`. Et svar med hvor mange byte av teksten som er ferdige (`u32`), fram til setningen som mislyktes, hvis en gjorde det.

## database_prepare

Kompilerer den første setningen i en tekst.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `sql` | `bytes` | Setningen, i UTF-8. |

Ergebnis: `bytes`. Et svar med nummeret til setningen (`u32`), 0 der teksten ikke har noen, og så hvor mange parametere den har (`u32`), om den bare leser (`u8`), hvor mange kolonner radene har (`u32`), og navnet på hver av dem, med lengden (`u32`) først.

## database_step

Kjører en setning til den er ferdig eller har gitt nok rader. Koden i svaret er 100 fra SQLite der det kan være flere, og 101 ved slutten.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Setningen. |
| `start` | `bool` | Om den begynner på nytt, med verdiene i `values`. Ellers fortsetter den der den stoppet. |
| `values` | `bytes` | En verdi for hver parameter: en byte for hva den er, og så verdien. 0 er null, 1 et heltall (`i64`), 2 et desimaltall (`f64`), og 3 en tekst og 4 en blob, hver med lengden (`u32`) først. |
| `most` | `u32` | Den stopper etter raden som får dem over så mange byte, så 0 er én rad. |
| `later` | `bool` | Om den kan fortsette utenfor ticken der den tar lang tid, slik en commit som venter på disken gjør. Svaret har da flagg 4 og et nummer (`u32`) til `database_result`, og andre kall på databasen venter på den. Et kall fra en native plugin gjør det aldri. |

Ergebnis: `bytes`. Et svar med hvor mange kolonner radene har og hvor mange rader det er (`u32` hver), og så verdiene i hver rad, som i `values`. Et desimaltall har teksten SQLite har for det, etter seg, med lengden (`u32`) først.

## database_reset

Lar en setning gå tilbake til starten og gi fra seg låsene sine, eller fjerner den. Koden i svaret er det det siste steget mislyktes med, eller 0.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Setningen. |
| `drop` | `bool` | Om den skal fjernes. |

Ergebnis: `bytes`. Et svar.

## database_set

Endrer en innstilling for tilkoblingen til en database.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `setting` | `u32` | 0 for hvor mange millisekunder den venter på låsen til et annet program, 1 for å stoppe setningene som er i gang, og fra 16 for grensene i SQLite, etter numrene deres i SQLite pluss 16. |
| `value` | `i64` | Den nye verdien. En negativ endrer ingenting. |

Ergebnis: `bytes`. Et svar med det den var før (`i64`).

## database_columns

Sier hvor kolonnene i radene til en setning kommer fra.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `statement` | `u32` | Setningen. |

Ergebnis: `bytes`. Et svar med hvor mange det er (`u32`), og for hver flagg (`u8`: 1 der den ikke kan være null, 2 for en primærnøkkel, 4 der den teller opp av seg selv), typen den ble laget med, og tabellen, hver med lengden (`u32`) først. De er tomme for en kolonne som ikke er rett fra en tabell.

## database_copy

Kopierer en database til en fil i datamappen, eller en slik fil over databasen, slik sikkerhetskopieringen i SQLite gjør.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `name` | `str` | Hvilken av databasene i tilkoblingen, som `main`. |
| `path` | `str` | Filen. |
| `restore` | `bool` | Om det går fra filen til databasen. |

Ergebnis: `bytes`. Et svar med hvor mange sider som ble kopiert (`u32`).

## database_result

Gir svaret på et kall som fortsatte utenfor ticken, én gang.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.31 | region, global, net, server, live | `data_folder` | `data_folder` | versionsunabhängig |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `call` | `u32` | Nummeret til kallet. |
| `wait` | `bool` | Om det skal ventes på det, noe som holder ticken igjen. |

Ergebnis: `bytes`. Svaret på kallet, eller et nytt med flagg 4 mens det er i gang.
