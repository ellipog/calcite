---
title: Kjernefunksjoner
description: Sjekk versjonen og funksjonene i plugin-API-et, les inndataene til et kall, returner utdata, og skriv til serverloggen.
---

# Kjernefunksjoner

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

ABI-versjon, funksjoner, rettigheter, feil, logging og inn- og utdata for det aktive kallet.

## abi_version

Hostens ABI-versjon. En plugin bygget mot en nyere underversjon sjekker støtte før den bruker funksjoner som er lagt til siden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Versjonen som `major << 16 | minor`.

## has_feature

Om hosten støtter en funksjon (`host.has(feature)`).

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `feature` | `u32` | Biten for funksjonen. |

Returnerer 1 for ja og 0 for nei.

## has_capability

Om pluginen har fått en rettighet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `capability` | `u32` | Biten for rettigheten. |

Returnerer 1 for ja og 0 for nei.

## last_error

Grunnen til at det siste funksjonskallet i denne kjøringen mislyktes, i klartekst til logger og meldinger.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Meldingen, eller tom tekst hvis ingen kall har mislyktes.

## log

Skriver en linje i serverloggen under pluginens navn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | Alvorlighetsgraden til logglinjen. |
| `message` | `str` | Linjen. |

Returnerer 0 når kallet lykkes.

## plugin_id

Pluginens ID fra `plugin.toml`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. ID-en.

## invocation_input

Inndataene til det aktive kallet fra hosten, slik `CallKind` beskriver dem. Pluginen henter selv inndataene, så hosten skriver bare til pluginminnet når den blir bedt om det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Inndataene.

## invocation_output

Setter utdataene fra det aktive kallet fra hosten. Det kan være resultatet av en leverandøroperasjon eller et tjenestekall, eller forslag til en kommando.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Utdataene som erstatter eventuelle tidligere utdata. |

Returnerer 0 når kallet lykkes.

## scratch_read

Leser opptil `len` byte fra `offset` i en midlertidig buffer, slik at du kan lese store resultater i deler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufferen. |
| `offset` | `u64` | Første byte som skal leses. |
| `len` | `u32` | Maksimalt antall byte som skal leses. |

Resultat: `bytes`. Opptil `len` byte fra `offset`, eller tomt hvis `offset` er ved eller etter slutten.

## scratch_free

Frigjør en midlertidig buffer før kallet avsluttes. Ellers frigjøres den automatisk når kallet avsluttes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufferen. |

Returnerer 0 når kallet lykkes.

## take_result

Hele resultatet fra siste funksjonskall i denne kjøringen der `str`, `bytes` eller en post var for stor for bufferen. Hosten tar vare på bytene så du kan lese dem uten å gjenta kallet. Hvis ingen byte er lagret, får du `not_found`. Bytene tilhører den aktive kjøringen. De beholdes hvis bufferen fortsatt er for liten, og slettes når de får plass eller kjøringen avsluttes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. De lagrede resultatbytene.

## plugin_limits

Hvor mye minne og stack denne pluginen kan bruke her, som operatøren kan endre med `heap-mb`. En plugin som styrer minnet sitt selv, slik en som er konvertert fra Java gjør, spør når den lastes og sier fra på sin egen måte når det tar slutt, før serveren stopper den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layout:PluginLimits`](types.md#pluginlimits). Grensene.

## console_send

Sender konsollen en melding: en linje i serverloggen uten pluginens navn foran, slik serveren skriver sine egne. En konsoll som viser farger, har meldingens, og loggfilen bare teksten, med oversettbare deler på serverens språk. Ett kall gir én linje, med linjeskiftene meldingen har. Den teller mot det et kall kan logge, akkurat som `log`. Det som svarer på en kommando, går med `command_reply`, som RCON også får.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `message` | `bytes` | Meldingen som en NBT-tekstkomponent. |

Returnerer 0 når kallet lykkes.

## part_running

Sier hvilken del av pluginen som kjører herfra i dette kallet, for en plugin som består av flere, slik en pakke med konverterte plugins gjør. Hvis kallet feiler eller stoppes for tiden, drivstoffet eller minnet sitt, står navnet på delen som kjørte i loggen og rapporten, og den som brukte mest av kallets tid hvis det er en annen. Et tomt navn avslutter det, og hvert kall begynner uten noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Navnet på delen, høyst 256 byte. Et kall kan navngi 256 deler. |

Returnerer 0 når kallet lykkes.

## guards_logins

Sier at pluginen sjekker hvem som får spille, slik en som ber spillerne om et passord gjør, eller at den ikke gjør det lenger. Når en plugin som har sagt det går av, på grunn av feilene sine eller fordi den sier det selv, får loggen og operatørene vite at innlogginger ikke sjekkes, eller hvilken annen plugin som fortsatt gjør det. En ny versjon sier det igjen når den lastes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Hva linjene kaller den, for en plugin som er satt sammen av flere, høyst 256 byte. Tomt for pluginens ID. |
| `on` | `bool` | Om den sjekker dem. |

Returnerer 0 når kallet lykkes.

## late_mark

Lar pluginen avslutte sine egne trege kall, slik en som er konvertert fra Java gjør med en feil som bare det kallet ser. Når et kall har brukt opp tiden sin, legger serveren `step` til 32-biters tallet på `at` i pluginens minne, og gjør det igjen med jevne mellomrom så lenge kallet varer. Pluginens kode ser på det tallet og avslutter det den gjør. Et kall som varer til plugins ikke lenger kan holde ticken igjen, stoppes fortsatt for godt. Bes om én gang, når pluginen lastes. For en WebAssembly-plugin laget for Paper med `hold_tick`. `unsupported` for alle andre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `at` | `u64` | Adressen til tallet i pluginens minne. |
| `step` | `u32` | Det som legges til hver gang. |

Returnerer 0 når kallet lykkes.
