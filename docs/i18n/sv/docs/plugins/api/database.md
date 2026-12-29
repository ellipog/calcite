---
title: Databaser i datamappen
description: Öppna SQLite-databaser i pluginens datamapp och läs och ändra det som finns i dem.
---

# Databaser i datamappen

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

SQLite-databaser i pluginens datamapp, styrda ett anrop i taget så som SQLites eget gränssnitt är. Det är för kod som har med sig en databasdrivrutin, som en plugin konverterad från Java. `async_sql` är enklare och håller inte upp ticken. SQL når inga filer utanför mappen: en `ATTACH` som `database_run` får ensam tar en sökväg i den, och alla andra, liksom `VACUUM INTO`, bara en databas i minnet. Varje anrop ger ett svar som börjar med 33 byte, little-endian: SQLites resultatkod (`i32`), flaggor (`u8`: 1 för en öppen transaktion, 2 där anropet misslyckades för att SQLite skulle ha väntat på ett lås, som en annan av pluginens anslutningar kan ha, 4 för ett anrop som fortsätter utanför ticken), `changes()`, `total_changes()` och ID:t för den senast infogade raden (`i64` var), och längden på det SQLite säger om ett fel (`u32`), som står i slutet av svaret. Ett fel i SQLite är också ett sådant svar. Ett anrop som misslyckas ger `bad_handle` för en databas eller en sats som inte finns, `denied` för en sökväg utanför mappen, och `budget_exceeded` över datamappens gränser. Tiden i de här anropen räknas inte mot pluginens budgetar.

## database_open

Öppnar en databas, eller skapar den. Mappen den ligger i måste finnas. En plugin kan ha 64 öppna, och de stängs med den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen, eller tomt för en databas i minnet. |
| `flags` | `u32` | SQLites flaggor: 1 för att bara läsa, 2 för att läsa och skriva, och 4 tillsammans med 2 för att skapa en fil som saknas. 0 är detsamma som 6. |

Resultat: `bytes`. Ett svar med databasens nummer (`u32`), för de andra anropen.

## database_close

Stänger en databas och tar bort dess satser. En transaktion som lämnats öppen rullas tillbaka.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `database` | `u32` | Databasen. |

Resultat: `bytes`. Ett svar.

## database_run

Kör alla satser i en text, utan att ge deras rader.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `sql` | `bytes` | Satserna, i UTF-8. |
| `later` | `bool` | Om det får fortsätta utanför ticken där det tar lång tid, så som en commit som väntar på disken gör. Svaret har då flagga 4 och ett nummer (`u32`) till `database_result`, och andra anrop på databasen väntar på det. Ett anrop från en native plugin gör det aldrig. |

Resultat: `bytes`. Ett svar med hur många byte av texten som är klara (`u32`), fram till satsen som misslyckades om någon gjorde det.

## database_prepare

Kompilerar den första satsen i en text.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `sql` | `bytes` | Satsen, i UTF-8. |

Resultat: `bytes`. Ett svar med satsens nummer (`u32`), 0 där texten inte har någon, och sedan hur många parametrar den har (`u32`), om den bara läser (`u8`), hur många kolumner raderna har (`u32`) och namnet på var och en, med längden (`u32`) först.

## database_step

Kör en sats tills den är klar eller har gett tillräckligt många rader. Svarets kod är SQLites 100 där det kan finnas fler, och 101 vid slutet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `statement` | `u32` | Satsen. |
| `start` | `bool` | Om den börjar om, med värdena i `values`. Annars fortsätter den där den stannade. |
| `values` | `bytes` | Ett värde för varje parameter: en byte för vad det är, och sedan värdet. 0 är null, 1 ett heltal (`i64`), 2 ett decimaltal (`f64`), och 3 en text och 4 en blob, var och en med längden (`u32`) först. |
| `most` | `u32` | Den stannar efter raden som tar dem över så många byte, så 0 är en rad. |
| `later` | `bool` | Om det får fortsätta utanför ticken där det tar lång tid, så som en commit som väntar på disken gör. Svaret har då flagga 4 och ett nummer (`u32`) till `database_result`, och andra anrop på databasen väntar på det. Ett anrop från en native plugin gör det aldrig. |

Resultat: `bytes`. Ett svar med hur många kolumner raderna har och hur många rader det är (`u32` var), och sedan värdena i varje rad, som i `values`. Ett decimaltal har SQLites text för det efter sig, med längden (`u32`) först.

## database_reset

Låter en sats gå tillbaka till sin början och släppa sina lås, eller tar bort den. Svarets kod är det som det senaste steget misslyckades med, eller 0.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `statement` | `u32` | Satsen. |
| `drop` | `bool` | Om den ska tas bort. |

Resultat: `bytes`. Ett svar.

## database_set

Ändrar en inställning för en databas anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `setting` | `u32` | 0 för hur många millisekunder den väntar på ett annat programs lås, 1 för att stoppa satserna som pågår, och från 16 för SQLites gränser, efter deras nummer i SQLite plus 16. |
| `value` | `i64` | Det nya värdet. Ett negativt ändrar ingenting. |

Resultat: `bytes`. Ett svar med vad det var förut (`i64`).

## database_columns

Säger var kolumnerna i en sats rader kommer ifrån.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `statement` | `u32` | Satsen. |

Resultat: `bytes`. Ett svar med hur många de är (`u32`), och för var och en flaggor (`u8`: 1 där den inte kan vara null, 2 för en primärnyckel, 4 där den räknar upp av sig själv), typen den skapades med och tabellen, var och en med längden (`u32`) först. De är tomma för en kolumn som inte kommer direkt från en tabell.

## database_copy

Kopierar en databas till en fil i datamappen, eller en sådan fil över databasen, så som SQLites säkerhetskopiering gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `database` | `u32` | Databasen. |
| `name` | `str` | Vilken av anslutningens databaser, som `main`. |
| `path` | `str` | Filen. |
| `restore` | `bool` | Om det går från filen till databasen. |

Resultat: `bytes`. Ett svar med hur många sidor som kopierades (`u32`).

## database_result

Ger svaret på ett anrop som fortsatte utanför ticken, en gång.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `call` | `u32` | Anropets nummer. |
| `wait` | `bool` | Om det ska väntas på det, vilket håller upp ticken. |

Resultat: `bytes`. Anropets svar, eller ett nytt med flagga 4 medan det pågår.
