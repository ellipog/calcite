---
title: Datamappe
description: Les, skriv, list opp, gi nytt navn til og fjern filer i én mappe i plugins/.
---

# Datamappe

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Én mappe i `plugins/`, lest og skrevet med én gang. Stier er relative til den, med `/` mellom navnene. Der `data_folder` i `plugin.toml` er en liste, begynner en sti med navnet på mappen. Et kall som mislykkes, gir `not_found` når filen eller en mappe på veien ikke finnes, `denied` for en sti utenfor mappen eller en systemet nekter, `budget_exceeded` over grensene for kall og byte, og `io_error` for alt annet. `last_error` sier så hvorfor i klartekst. Tiden disse kallene bruker, teller ikke mot pluginens budsjetter.

## data_folder_read

Leser en hel fil. En over 16 MiB gir `io_error`: `data_folder_read_part` leser den i deler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen. |

Resultat: `bytes`. Innholdet i filen.

## data_folder_write

Erstatter en hel fil, eller lager den. Innholdet skrives ved siden av filen, som så får det nye navnet over seg, så et krasj etterlater enten den gamle filen eller den nye. Mappen den ligger i, må finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `data` | `bytes` | Det den skal inneholde, høyst 16 MiB. |

Returnerer 0 når kallet lykkes.

## data_folder_append

Legger til på slutten av en fil, eller lager den. Mappen den ligger i, må finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `data` | `bytes` | Det som skal legges til, høyst 16 MiB. |

Returnerer 0 når kallet lykkes.

## data_folder_stat

Sier om en sti er en fil eller en mappe, hvor stor den er, og når den sist ble endret. Gir `not_found` når ingenting er der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Stien, eller tomt for selve datamappen. |

Resultat: [`layout:DataFolderStat`](types.md#datafolderstat). Det som er der.

## data_folder_list

Lister navnene i en mappe, sortert etter bytene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt for selve datamappen. |

Resultat: `str`. Navnene med en nullbyte mellom seg, tomt for en tom mappe.

## data_folder_make

Lager en mappe og hver manglende mappe på veien til den. Gir 1 hvis den laget mappen, og 0 hvis den alt var der. En fil i veien gir `io_error`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt for selve datamappen. |

Returnerer 1 for ja og 0 for nei.

## data_folder_remove

Fjerner en fil eller en tom mappe. En mappe med noe i gir `io_error`, og selve datamappen `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |

Returnerer 0 når kallet lykkes.

## data_folder_rename

Flytter en fil eller mappe innenfor datamappen. En fil erstatter en fil på den nye stien. En mappe kan bare flyttes til en ledig sti, ellers blir det `io_error`. Mappen den flyttes til, må finnes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `from` | `str` | Det som skal flyttes. |
| `to` | `str` | Den nye stien. |

Returnerer 0 når kallet lykkes.

## data_folder_space

Sier hvor stor disken en fil eller mappe ligger på, er, og hvor mye av den som er ledig. Selve datamappen har et svar før den finnes, og enhver annen sti gir `not_found` når det ikke er noe der.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Stien, eller tom for selve datamappen. |

Resultat: [`layout:DataFolderSpace`](types.md#datafolderspace). Plassen på disken.

## data_folder_set_modified

Setter når en fil eller mappe sist ble endret, uten å endre innholdet. Stiene er de samme som `data_folder_write` tar. Gir `not_found` når det ikke er noe der, og `denied` for en skrivebeskyttet fil.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen eller mappen. |
| `modified` | `i64` | Tidspunktet, i millisekunder siden 1970. |

Returnerer 0 når kallet lykkes.

## world_file_open

Åpner en fil i serverens verdensmappe for lesing og gir nummeret dens, større enn 0. Det som leses, er en kopi av filen slik den er nå, med alt serveren har gitt fra seg for å skrives til den. En regionfil er derfor hel, uansett hvor lang tid pluginen bruker og hva serveren lagrer imens. Om flere filer passer sammen, er opp til pluginen: `save-off`, `save-all flush`, filene og så `save-on`. Kopien lages utenfor ticken, så dette kallet venter aldri. Høyst 16 filer om gangen, og over grensene for kopier og ledig plass på disken gir det `budget_exceeded`. `not_found` når det ikke finnes noen slik fil, og `denied` for verdenens egen hemmelighet, `worldgen_secret.dat`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen, slik `world_folder_list` har den. |

Resultat: `u32`. Filens nummer.

## world_file_read

Leser fra en åpen fil. Gir færre byte enn det ble bedt om bare ved slutten av filen, og ingen etter den. Så lenge kopien ikke er klar, gir det `pending`, og `io_error` hvis den ikke kan lages. Et opptak tar vare på hvor mange byte som ble lest og kontrollsummen deres, ikke selve bytene, så en avspilling som kommer til en lesing, er ikke lenger den samme derfra.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |
| `from` | `u64` | Plassen til den første byten i filen. |
| `length` | `u32` | Hvor mange byte, høyst 16 MiB. |
| `wait` | `bool` | Om kallet skal vente på kopien, så lenge en tick fortsatt kan vente. Serveren står stille imens, så en plugins egen tråd bør heller spørre igjen. |

Resultat: `bytes`. Det som er der.

## world_file_close

Gir slipp på en åpen fil. Alle filene til en plugin slippes når den avsluttes eller en ny versjon av den tar over.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `file` | `u32` | Nummeret `world_file_open` ga. |

Returnerer 0 når kallet lykkes.

## world_folder_stat

Sier om en sti i serverens verdensmappe er en fil eller en mappe, hvor stor den er, og når den sist ble endret. Det er for en plugin som leter etter verdener, slik Bukkits gjør: `dimensions/minecraft/the_nether` er mappen til Nether. En åpen verden har mappene `region`, `entities`, `poi` og `data` også før noe er lagret i dem, og det har også en lukket verden som en plugin laget. Utenfor `dimensions` forteller den bare om det som ligger rett i mappen. Innholdet i filer gis ikke. Gir `not_found` når ingenting er der. En plugin med `world_files` får vite om alt som er i den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Stien, eller tomt for selve verdensmappen. |

Resultat: [`layout:DataFolderStat`](types.md#datafolderstat). Det som er der.

## world_folder_list

Lister navnene i en mappe i serverens verdensmappe, sortert etter bytene, etter reglene for `world_folder_stat`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Mappen, eller tomt for selve verdensmappen. |

Resultat: `str`. Navnene med en nullbyte mellom seg, tomt for en tom mappe.

## data_folder_read_part

Leser en del av en fil, for en som er større enn `data_folder_read` tar. Gir færre byte enn det ble bedt om bare ved slutten av filen, og ingen etter den. Hvert kall åpner filen på nytt, så en fil som endres mellom to kall, kan gi deler av begge. `bad_argument` for mer enn 16 MiB om gangen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | versjonsuavhengig |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Filen. |
| `from` | `u64` | Plassen til den første byten i filen. |
| `length` | `u64` | Hvor mange byte, høyst 16 MiB. |

Resultat: `bytes`. Det som er der.
