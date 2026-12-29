---
title: Datamapp
description: Läs, skriv, lista, byt namn på och ta bort filer i en mapp i plugins/.
---

# Datamapp

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

En mapp i `plugins/` som läses och skrivs direkt. Sökvägar är relativa till den, med `/` mellan namnen. Där `data_folder` i `plugin.toml` är en lista börjar en sökväg med mappens namn. Ett anrop som misslyckas ger `not_found` när filen eller en mapp på vägen inte finns, `denied` för en sökväg utanför mappen eller en som systemet nekar, `budget_exceeded` över gränserna för anrop och byte, och `io_error` för allt annat. `last_error` säger sedan varför i ord. Tiden i de här anropen räknas inte mot pluginens budgetar.

## data_folder_read

Läser en hel fil. En över 16 MiB ger `io_error`: `data_folder_read_part` läser den i delar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen. |

Resultat: `bytes`. Filens innehåll.

## data_folder_write

Ersätter en hel fil, eller skapar den. Innehållet skrivs bredvid filen och byter sedan namn över den, så en krasch lämnar kvar antingen den gamla filen eller den nya. Mappen den ligger i måste finnas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `data` | `bytes` | Det den ska innehålla, högst 16 MiB. |

Returnerar 0 vid framgång.

## data_folder_append

Lägger till i slutet av en fil, eller skapar den. Mappen den ligger i måste finnas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `data` | `bytes` | Det som ska läggas till, högst 16 MiB. |

Returnerar 0 vid framgång.

## data_folder_stat

Säger om en sökväg är en fil eller en mapp, hur stor den är och när den senast ändrades. Ger `not_found` när inget finns där.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Sökvägen, eller tomt för själva datamappen. |

Resultat: [`layout:DataFolderStat`](types.md#datafolderstat). Det som finns där.

## data_folder_list

Listar namnen i en mapp, sorterade efter sina byte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt för själva datamappen. |

Resultat: `str`. Namnen med en nollbyte emellan, tomt för en tom mapp.

## data_folder_make

Skapar en mapp och varje mapp som saknas på vägen dit. Ger 1 om den skapade mappen och 0 om den redan fanns. En fil i vägen ger `io_error`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt för själva datamappen. |

Returnerar 1 för ja och 0 för nej.

## data_folder_remove

Tar bort en fil eller en tom mapp. En mapp med något i ger `io_error`, och själva datamappen `denied`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |

Returnerar 0 vid framgång.

## data_folder_rename

Flyttar en fil eller mapp inom datamappen. En fil ersätter en fil på den nya sökvägen. En mapp kan bara flyttas till en ledig sökväg, annars blir det `io_error`. Mappen den flyttas till måste finnas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `from` | `str` | Det som ska flyttas. |
| `to` | `str` | Den nya sökvägen. |

Returnerar 0 vid framgång.

## data_folder_space

Säger hur stor disken är som en fil eller mapp ligger på, och hur mycket av den som är ledigt. Själva datamappen har ett svar innan den finns, och varje annan sökväg ger `not_found` när det inte finns något där.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Sökvägen, eller tom för själva datamappen. |

Resultat: [`layout:DataFolderSpace`](types.md#datafolderspace). Utrymmet på disken.

## data_folder_set_modified

Sätter när en fil eller mapp senast ändrades, utan att ändra innehållet. Sökvägarna är de som `data_folder_write` tar. Ger `not_found` när det inte finns något där, och `denied` för en skrivskyddad fil.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |
| `modified` | `i64` | Tidpunkten, i millisekunder sedan 1970. |

Returnerar 0 vid framgång.

## world_file_open

Öppnar en fil i serverns världsmapp för läsning och ger dess nummer, större än 0. Det som läses är en kopia av filen som den är nu, med allt som servern har lämnat ifrån sig för att skrivas till den. En regionfil är därför hel, hur lång tid pluginen än tar på sig och vad servern än sparar under tiden. Om flera filer passar ihop är upp till pluginen: `save-off`, `save-all flush`, filerna och sedan `save-on`. Kopian görs utanför ticken, så det här anropet väntar aldrig. Högst 16 filer åt gången, och över gränserna för kopior och ledigt diskutrymme ger det `budget_exceeded`. `not_found` när det inte finns någon sådan fil, och `denied` för världens egen hemlighet, `worldgen_secret.dat`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen, som `world_folder_list` har den. |

Resultat: `u32`. Filens nummer.

## world_file_read

Läser från en öppen fil. Ger färre byte än vad som begärdes bara vid filens slut, och inga efter det. Så länge kopian inte är klar ger det `pending`, och `io_error` om den inte kan göras. En inspelning behåller hur många byte som lästes och deras kontrollsumma, inte själva byten, så en uppspelning som kommer till en läsning är inte längre densamma därifrån.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `file` | `u32` | Numret som `world_file_open` gav. |
| `from` | `u64` | Den första bytens plats i filen. |
| `length` | `u32` | Hur många byte, högst 16 MiB. |
| `wait` | `bool` | Om anropet ska vänta på kopian, så länge som en tick fortfarande får vänta. Servern står stilla under tiden, så en plugins egen tråd bör hellre fråga igen. |

Resultat: `bytes`. Det som finns där.

## world_file_close

Släpper en öppen fil. Alla filer som en plugin har öppna släpps när den avslutas eller en ny version av den tar över.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `file` | `u32` | Numret som `world_file_open` gav. |

Returnerar 0 vid framgång.

## world_folder_stat

Säger om en sökväg i serverns världsmapp är en fil eller en mapp, hur stor den är och när den senast ändrades. Det är för en plugin som letar efter världar, som Bukkits gör: `dimensions/minecraft/the_nether` är mappen för Nether. En öppen värld har sina mappar `region`, `entities`, `poi` och `data` även innan något har sparats i dem, och det har också en stängd värld som en plugin gjorde. Utanför `dimensions` berättar den bara om det som ligger direkt i mappen. Innehållet i filer ges inte. Ger `not_found` när inget finns där. En plugin med `world_files` får veta om allt som finns i den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Sökvägen, eller tomt för själva världsmappen. |

Resultat: [`layout:DataFolderStat`](types.md#datafolderstat). Det som finns där.

## world_folder_list

Listar namnen i en mapp i serverns världsmapp, sorterade efter sina byte, enligt reglerna för `world_folder_stat`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt för själva världsmappen. |

Resultat: `str`. Namnen med en nollbyte emellan, tomt för en tom mapp.

## data_folder_read_part

Läser en del av en fil, för en som är större än `data_folder_read` tar. Ger färre byte än vad som begärdes bara vid filens slut, och inga efter det. Varje anrop öppnar filen på nytt, så en fil som ändras mellan två anrop kan ge delar av båda. `bad_argument` för mer än 16 MiB åt gången.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versionstålig |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `from` | `u64` | Den första bytens plats i filen. |
| `length` | `u64` | Hur många byte, högst 16 MiB. |

Resultat: `bytes`. Det som finns där.
