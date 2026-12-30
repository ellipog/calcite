---
title: Kärna
description: Kontrollera plugin-API:ets version och funktioner, läs indata till ett anrop, returnera utdata och skriv till serverloggen.
---

# Kärna

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

ABI-versionen, funktioner, behörigheter, fel, loggning, och indata och utdata för det aktuella anropet.

## abi_version

Värdens ABI-version. En plugin som byggts mot en senare minorversion kontrollerar funktioner innan den använder funktioner som lagts till sedan dess.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Resultat: `u32`. Versionen som `major << 16 | minor`.

## has_feature

Om den här värden tillhandahåller en funktion (`host.has(feature)`).

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `feature` | `u32` | Funktionens bit. |

Returnerar 1 för ja och 0 för nej.

## has_capability

Om den här pluginen har tilldelats en behörighet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `capability` | `u32` | Behörighetens bit. |

Returnerar 1 för ja och 0 för nej.

## last_error

Varför det senaste anropet i det här anropet misslyckades, i ord, för loggar och meddelanden.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Meddelandet, tomt om inget anrop har misslyckats.

## log

Skriver en rad till serverloggen under pluginens namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | Hur allvarlig raden är. |
| `message` | `str` | Raden. |

Returnerar 0 vid framgång.

## plugin_id

Pluginens id, från dess `plugin.toml`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Id:t.

## invocation_input

Indata för det aktuella anropet från värden, som dess `CallKind` beskriver. Indata hämtas av pluginen, så värden skriver aldrig oinbjuden i pluginens minne.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Indata.

## invocation_output

Sätter utdata för det aktuella anropet från värden: resultatet av en leverantörsåtgärd eller ett tjänsteanrop, eller ett kommandos förslag.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `data` | `bytes` | Utdata, som ersätter det som satts tidigare. |

Returnerar 0 vid framgång.

## scratch_read

Läser upp till `len` byte av en tillfällig buffert med början vid `offset`, för stora resultat som läses i delar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufferten. |
| `offset` | `u64` | Den första byten att läsa. |
| `len` | `u32` | Största antal byte att läsa. |

Resultat: `bytes`. Högst `len` byte från `offset`, eller tomt när `offset` är vid eller efter slutet.

## scratch_free

Frigör en tillfällig buffert innan anropet slutar, vilket ändå skulle frigöra den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | Bufferten. |

Returnerar 0 vid framgång.

## take_result

Hela resultatet av det här anropets senaste anrop vars resultat av typen `str`, `bytes` eller layout var längre än dess buffert, som värden behöll, så att anroparen läser det utan att köra anropet igen. Ger `not_found` när inget är behållet. Behållna byte tillhör anropet, rensas när ett anrop får plats med dem, behålls om det här anropets buffert är för liten, och släpps när anropet slutar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. De behållna resultatbytena.

## plugin_limits

Hur mycket minne och stack det här pluginet får använda här, vilket operatören kan ändra med `heap-mb`. Ett plugin som sköter sitt minne själv, som ett konverterat från Java, frågar när det laddas och säger till på sitt eget sätt när det tar slut, innan servern stoppar det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: [`layout:PluginLimits`](types.md#pluginlimits). Gränserna.

## console_send

Skickar konsolen ett meddelande: en rad i serverloggen utan pluginens namn framför, så som servern skriver sina egna. En konsol som visar färger har meddelandets, och loggfilen bara texten, med översättbara delar på serverns språk. Ett anrop ger en rad, med de radbrytningar meddelandet har. Den räknas mot det ett anrop får logga, precis som `log`. Det som svarar på ett kommando går med `command_reply`, som RCON också får.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `message` | `bytes` | Meddelandet, som en NBT-textkomponent. |

Returnerar 0 vid framgång.

## part_running

Säger vilken del av pluginen som körs härifrån i det här anropet, för en plugin som består av flera, så som ett paket med konverterade plugins gör. Om anropet misslyckas eller stoppas för sin tid, sitt bränsle eller sitt minne står namnet på delen som kördes i loggen och rapporten, och den som tog mest av anropets tid om det är en annan. Ett tomt namn avslutar det, och varje anrop börjar utan något.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Delens namn, högst 256 byte. Ett anrop kan namnge 256 delar. |

Returnerar 0 vid framgång.

## guards_logins

Säger att pluginen kontrollerar vilka som får spela, som en som ber spelarna om ett lösenord gör, eller att den inte gör det längre. När en plugin som har sagt det går av, på grund av sina fel eller för att den säger det själv, får loggen och operatörerna veta att inloggningar inte kontrolleras, eller vilken annan plugin som fortfarande gör det. En ny version säger det igen när den läses in.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Vad raderna kallar den, för en plugin som består av flera, högst 256 byte. Tomt för pluginens ID. |
| `on` | `bool` | Om den kontrollerar dem. |

Returnerar 0 vid framgång.

## late_mark

Låter pluginet avsluta sina egna långsamma anrop, som ett konverterat från Java gör med ett fel som bara det anropet ser. När ett anrop har använt upp sin tid lägger servern till `step` till 32-bitarstalet på `at` i pluginets minne, och gör det igen då och då så länge anropet pågår. Pluginets kod tittar på det talet och avslutar det den gör. Ett anrop som pågår tills plugins inte längre får hålla upp ticken stoppas fortfarande för gott. Begärs en gång, när pluginet laddas. För ett WebAssembly-plugin gjort för Paper med `hold_tick`. `unsupported` för alla andra.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `at` | `u64` | Talets adress i pluginets minne. |
| `step` | `u32` | Det som läggs till varje gång. |

Returnerar 0 vid framgång.
