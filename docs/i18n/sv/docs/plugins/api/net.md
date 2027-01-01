---
title: Protokoll och anslutningar
description: Läs, ändra och skicka råa paket, använd egna payload-kanaler och bestäm vem som får logga in.
---

# Protokoll och anslutningar

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Råa paket, handskakningen, egna payload-kanaler, konfigurationsuppgifter, ommappning av register och inloggningsbeslut. Funktionerna för råa paket är protokollbundna.

## packet_intercept

Fångar upp en pakettyp som en klient skickar eller får. Dess paket kommer fram som `packet`-anrop i en nätkontext. Returnerar `unsupported` under inloggningen, och `denied` för de paket som Calcite behåller för sig själv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, bara laddningsfasen | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Anslutningens tillstånd. |
| `direction` | [`enum:Direction`](types.md#direction) | Åt vilket håll det går. |
| `packet` | `u32` | Paketets id i den här protokollversionen. |
| `priority` | [`enum:Priority`](types.md#priority) | När hanteraren körs. |

Resultat: [`handle:subscription`](README.md#handles). Prenumerationen.

## packet_read

Det uppfångade paketets kropp, utan dess längd och id.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Kroppen.

## packet_replace

Ersätter det uppfångade paketets kropp. För ett paket som servern skickar returneras `denied` där dess klient svarar med platser i sina listor, och `bad_argument` för en kropp över 1 MiB.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `data` | `bytes` | Den nya kroppen. |

Returnerar 0 vid framgång.

## packet_cancel

Släpper det uppfångade paketet. Returnerar `denied` för handskakningen, och för ett paket som servern skickar vars innehåll Calcite behåller för anslutningen eller väntar på att klienten ska svara på.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Returnerar 0 vid framgång.

## packet_send

Skickar ett paket som pluginen byggt till en anslutning. I serveromfånget går det ut i ordning med meddelandena, titlarna och menyerna från samma anrop, och från en region eller den globala instansen när nästa tick startar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Tillståndet det gäller, som måste vara anslutningens. |
| `packet` | `u32` | Paketets id. |
| `data` | `bytes` | Kroppen. |

Returnerar 0 vid framgång.

## handshake_read

Den aktuella anslutningens handskakning, som klienten skickade den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Handskakningspaketets kropp.

## handshake_replace

Ersätter den aktuella anslutningens handskakning innan Calcite läser den, som en proxys vidarebefordran gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `data` | `bytes` | Den nya kroppen. |

Returnerar 0 vid framgång.

## channel_register

Registrerar en egen payload-kanal, som tillkännages i `minecraft:register`. Payloads på den kommer fram som anropets indata.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, bara laddningsfasen | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `channel` | `str` | Kanalens id. |
| `states` | `u32` | Tillstånden den är öppen i, en bit per `ProtocolState`-värde. |

Returnerar 0 vid framgång.

## custom_payload_send

Skickar en egen payload på en registrerad kanal. I region- och globala anrop betyder framgång att den ställts i kö, inte levererats. Efter ett lyckat anrop släpper nätverket payloaden om anslutningen är inaktuell, protokolltillståndet ändrats till ett som kanalen inte stöder, eller klienten inte har tillkännagett kanalen i spelet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `channel` | `str` | Kanalens id. |
| `payload` | `bytes` | Payloaden. |

Returnerar 0 vid framgång.

## config_task_register

Registrerar en konfigurationsuppgift, som varje anslutning kör innan konfigurationen är klar: identifiering av moddar, versionsspärrar eller synkning av register.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, bara laddningsfasen | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Uppgiftens namn, i pluginens namnrymd. |

Resultat: [`handle:config_task`](README.md#handles). Uppgiften.

## config_task_finish

Avslutar en konfigurationsuppgift för en anslutning, och låter konfigurationen fortsätta eller kopplar från klienten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `task` | [`handle:config_task`](README.md#handles) | Uppgiften. |
| `accept` | `bool` | Låt klienten fortsätta. |
| `reason` | `bytes` | Varför den avvisades, som en NBT-textkomponent, eller tom. |

Returnerar 0 vid framgång.

## registry_remap

Mappar om ett registers nätverks-id:n för en anslutning, för en klient vars moddar numrerar poster annorlunda.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `registry` | [`enum:Registry`](types.md#registry) | Registret. |
| `mapping` | `bytes` | Little-endian `u32`-par: serverns id, sedan klientens. |

Returnerar 0 vid framgång.

## auth_complete

Avgör en inloggning som hanteras av en autentiseringsleverantör. I leverantörsanropet, använd anslutningens handtag. I ett senare globalt återanrop, använd inloggningstoken från leverantörsanropet. Ett beslut gäller bara om återanropet lyckas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | versionstålig |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen i nätomfånget, eller den uppskjutna inloggningstoken i det globala omfånget. |
| `accept` | `bool` | Släpp in dem. |
| `profile` | `bytes` | En namnlös NBT-compound: `uuid` (array med fyra int), `name` (sträng) och `properties` (lista med compounds med strängarna `name`, `value` och valfri `signature`), eller avvisningens textkomponent under `reason`. |

Returnerar 0 vid framgång.

## packet_intercept_for

Slår på eller av en av pluginens uppfångningar av paket till klienten för en anslutning, eller för varje anslutning, även de som ansluter senare, vilket också rensar det som satts för enskilda anslutningar. En uppfångning av paket till klienten börjar påslagen för varje anslutning. Anropat under laddningen, bara för varje anslutning, anger det hur uppfångningen börjar. I ett nätanrop gäller det paketen som skickas efter att anropet returnerat, i serveromfånget det som skickas efter det i anropets ordning, och på andra ställen från början av nästa tick. Returnerar `bad_handle` för en prenumeration som inte är en av pluginens uppfångningar av paket till klienten eller en nyckel som inte är ett anslutningshandtag, och `stale_handle` för en anslutning som har försvunnit.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | En uppfångning av paket till klienten från `packet_intercept`. |
| `connection` | `u64` | Anslutningens handtag, eller 0 för varje anslutning. |
| `on` | `bool` | Om dess paket fångas upp. |

Returnerar 0 vid framgång.

## connection_translate

Gör anspråk på exklusiv översättning av råa ramar för den aktuella anslutningen under dess anrop för handskakningspaketet. När anspråket är gjort går varje inkommande ram i status, inloggning, konfiguration och spel till den här pluginen som ett `frame`-anrop innan Calcite avkodar den, och varje utgående ram som Calcite skickar går till den här pluginen som ett `frame`-anrop efter kodningen (även paket som bara observeras och paket för tillståndsövergångar). Returnerar `denied` i `PRIORITY_OBSERVE`, `wrong_phase` utanför ett anrop för handskakningspaketet, `bad_argument` för ett protokoll som inte är positivt eller en okänd flaggbit, `conflict` om en annan plugin redan gjort anspråk på anslutningen, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen. |
| `client_protocol` | `i32` | Protokollversionen som klienten talar (positiv). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Bitmask av `TranslateFlag`-flaggor (0 för vanlig översättning). |

Returnerar 0 vid framgång.

## frame_replace

Ersätter både paket-id och kropp för det aktuella `frame`-anropets paket. Inkommande ersättningar avkodas av Calcite som ett paket till servern med det nya id:t; utgående ersättningar skrivs direkt till klientens tråd utan begränsningar för paket som bara observeras eller serverns paket-id:n. Returnerar `wrong_phase` utanför ett `frame`-anrop till servern eller till klienten, `bad_argument` för ett paket-id över `0x7FFFFFFF` eller en kropp över 2 MiB, och `budget_exceeded` över anropets gräns på 8 MiB för ändringar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `packet` | `u32` | Det ersättande paket-id:t på tråden. |
| `data` | `bytes` | Den ersättande paketkroppen, utan längd eller paket-id. |

Returnerar 0 vid framgång.

## frame_emit

Skickar en rå protokollram på en anslutning som den här pluginen gjort anspråk på med `connection_translate`. Ramar med `clientbound` går direkt till klientens tråd i anropsordning med `connection_set_encryption` och `connection_set_compression`; ramar med `serverbound` matas direkt in i Calcites hanterare för inkommande paket utan att gå in i `frame` igen. Från omfånget `global` tillämpas ramen på nätverkstråden. Returnerar `denied` om den här pluginen inte gjort anspråk på anslutningen eller i `PRIORITY_OBSERVE`, `wrong_phase` vid `closed`, i anrop till autentiseringsleverantören eller `serverbound` vid `accepted`, `bad_argument` för en ogiltig riktning, ett paket-id över `0x7FFFFFFF` eller en kropp över 2 MiB, `stale_handle` om anslutningen är borta, och `budget_exceeded` över anropets gräns på 8 MiB för ändringar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen som det gjorts anspråk på. |
| `direction` | [`enum:Direction`](types.md#direction) | Om den ska injiceras till servern i Calcite eller skickas till klienten. |
| `packet` | `u32` | Paket-id:t på tråden. |
| `data` | `bytes` | Paketets kropp, utan längd eller paket-id. |

Returnerar 0 vid framgång.

## connection_state_read

Läser den här pluginens privata bytebuffert per anslutning som sparats på `connection`, eller returnerar tomma byte om ingen har skrivits. Tillståndet är isolerat per plugin och frigörs automatiskt när anslutningen stängs.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |

Resultat: `bytes`. De sparade bytena, eller tomt om inget är satt.

## connection_state_write

Sparar den här pluginens privata bytebuffert per anslutning på `connection` (upp till 256 KiB; tom rensar den). Syns direkt för senare läsningar i samma anrop och finns kvar mellan anrop på den anslutningen tills den kopplas från. Returnerar `wrong_phase` vid `closed` eller i anrop till autentiseringsleverantören.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `data` | `bytes` | Bytena som ska sparas (högst 256 KiB; tom rensar). |

Returnerar 0 vid framgång.

## connection_protocol_set

Sätter klientens protokollversion som registrerats på den aktuella anslutningen, som `connection_info` rapporterar och som härledningen av X25519-sessionsnyckeln i onlineläge använder vid inloggningen. Returnerar `denied` i `PRIORITY_OBSERVE` eller om en annan plugin gjort anspråk på anslutningen med `connection_translate`, `bad_argument` för ett protokoll som inte är positivt, `wrong_phase` vid `closed`, `accepted`, i anrop till autentiseringsleverantören, efter att inloggningens kryptering börjat, eller i konfiguration/spel, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen. |
| `protocol` | `i32` | Klientens protokollversion (positiv). |

Returnerar 0 vid framgång.

## connection_info

Returnerar metadata för `connection` som en namnlös binär NBT-compound med `handle` (Long, den levande anslutningens handtag), `protocol` (Int, klientens protokoll), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, serverns konfigurerade gräns, -1 om avstängd), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, dit klienten anslöt), `typed_host` (String, det spelaren skrev in, som är något annat än `host` när en SRV-post skickade dem vidare; bara klienter från och med 26.4 anger det, och annars är det `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int) och, sedan 1.900, `transferred` (Byte), om en annan server skickade hit klienten, `brand` (String), vad klienten kallar sig, utelämnat tills den säger det, `channels` (List av String), kanalerna för egna datapaket som klienten har anmält, och `options` (Compound), klientens egna inställningar: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`) och, så länge en plugin kallar spelaren något annat, `display_name`, en textkomponent, och `display_end` (String), `§`-koderna det slutar med. När en plugin har satt dem är `header` och `footer`, textkomponenter, det som står ovanför och under spelarens lista, och `tab_count` (Int) hur många gånger det har satts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |

Resultat: `bytes`. En namnlös binär NBT-compound med metadata om anslutningen och serverns protokoll.

## connection_disconnect

Kopplar från `connection` rent med `reason`, och skickar lämpligt frånkopplingspaket för tillståndet (`login_disconnect` i handskakningens inloggning/överföring eller i inloggningen, `disconnect` i konfiguration eller spel, eller stänger rent i status eller innan en handskakning kommit fram). Låter pluginer ersätta Calcites standardavvisning av inkompatibla versioner. Returnerar `denied` i `PRIORITY_OBSERVE` och `wrong_phase` vid `closed`, i anrop till autentiseringsleverantören, eller medan ett frånkopplingspaket redan översätts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | versionstålig |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen som ska kopplas från. |
| `reason` | `bytes` | Orsaken till frånkopplingen som en NBT-textkomponent, eller tom för standardmeddelandet. |

Returnerar 0 vid framgång.

## connection_set_encryption

Aktiverar AES-128-CFB8-kryptering av transporten på en anslutning som den här pluginen gjort anspråk på med `connection_translate`, i exakt anropsordning med `frame_emit`. Ange 16 byte för symmetrisk kryptering före 26.4 (`in_key = in_iv = out_key = out_iv = secret`), eller 64 byte (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) för kryptering med delade nycklar från 26.4. Returnerar `denied` om den här pluginen inte gjort anspråk på anslutningen, `bad_argument` för alla andra längder, och `wrong_phase` utanför inloggningen eller om kryptering redan är aktiv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen som det gjorts anspråk på. |
| `keys` | `bytes` | 16 byte (symmetrisk hemlighet) eller 64 byte (`in_key`, `in_iv`, `out_key`, `out_iv`). |

Returnerar 0 vid framgång.

## connection_set_compression

Sätter zlib-komprimering på tråden för en anslutning som den här pluginen gjort anspråk på med `connection_translate`, i exakt anropsordning med `frame_emit`. Ange en icke-negativ gräns i byte för att slå på komprimering, eller -1 för att stänga av den. Returnerar `denied` om den här pluginen inte gjort anspråk på anslutningen och `bad_argument` för en gräns under -1.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen som det gjorts anspråk på. |
| `threshold` | `i32` | Komprimeringsgränsen i byte, eller -1 för att stänga av. |

Returnerar 0 vid framgång.

## connection_login_complete

Slutför inloggningen för en anslutning som den här pluginen gjort anspråk på med `connection_translate` och `TRANSLATE_FLAG_OWN_LOGIN`. Kör Calcites vanliga åtkomstkontroller (`pre_auth`, bannlysningar, vitlista, max antal spelare, händelsen `player_login` och hantering av dubbla inloggningar) utan att skicka inloggningspaket för 26.4.1, och går sedan in i konfigurationen direkt (standard) eller väntar i `ProtocolSwitching` på `login_acknowledged` när `enter_configuration` är 0. Returnerar `denied` om den här pluginen inte gjort anspråk på anslutningen med `own_login` eller i `PRIORITY_OBSERVE`, `wrong_phase` utanför inloggningen, vid `closed`, eller om slutförandet av inloggningen redan påbörjats, och `bad_argument` för en ogiltig profil-compound (över 1 MiB, ogiltigt användarnamn, över 16 egenskaper, eller egenskapen `name`/`value`/`signature` över 64/32767/1024 UTF-16-enheter).

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen som det gjorts anspråk på. |
| `profile` | `bytes` | Namnlös binär NBT-compound med `name` (String, obligatorisk), valfri `uuid` (String med bindestreck eller 32 hextecken, eller IntArray med 4 element), valfri `properties` (List med upp till 16 compounds `{name, value, signature?}`) och valfri `enter_configuration` (Byte eller Int, standard 1). |

Returnerar 0 vid framgång.

## registry_remap_fallback

Sätter en utgående reservmappning, många till en, för ett register på den aktuella anslutningen, så att flera server-id:n kan mappas till samma klient-id (till exempel för att mappa nyare block till sten). Ersätter en befintlig bijektiv mappning eller reservmappning för det registret. För `block` är paren `(server_block_state_id, client_block_state_id)`; för alla andra register är paren `(server_id, client_id)`. En tom mappning rensar en aktiv reservmappning utan att störa en bijektiv `registry_remap`. Returnerar `denied` i `PRIORITY_OBSERVE`, `wrong_phase` i paketkrokar som inte gäller handskakningen, vid `closed`, `accepted` eller i anrop till autentiseringsleverantören, `bad_argument` för ett okänt register, en längd som inte är delbar med 8, ett dubblerat server-id eller ett klient-id utanför intervallet, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen. |
| `registry` | [`enum:Registry`](types.md#registry) | Registret. |
| `mapping` | `bytes` | Little-endian `u32`-par: serverns id (eller blocktillståndets id för `block`), sedan klientens reserv-id. |

Returnerar 0 vid framgång.

## custom_payload_channel

Identifierar kanalen för den aktuella egna payloaden. Det numeriska målet och payloadens bytes förblir oförändrade. Returnerar `wrong_phase` utanför ett `message`-återanrop i nätverket för en kanal som den här pluginen äger, även under en konfigurationsuppgift.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Det fullständiga kanal-id:t med namnrymd.

## connection_server_steers

Anger om servern flyttar det som spelaren på `connection` styr, för en översatt klient från innan klienterna gjorde det själva. Medan det är på flyttas hästen, kamelen, grisen, stridern, nautilusen, den glada ghasten, båten eller flotten de styr efter tangenterna i deras senaste `player_input`, deras blick och deras ridhopp, så som en nuvarande klient skulle ha flyttat den. Rörelsen skickas till dem som till alla andra som ser den, och deras `move_vehicle` för den ignoreras. Av tills det anges, och behålls tills det anges igen eller anslutningen stängs. Ger `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `on` | `bool` | Om servern flyttar det de styr. |

Returnerar 0 vid framgång.

## connection_clicks_by_item

Anger om en stapel som en `container_click` på `connection` inte ger några komponenter bara jämförs på föremål och antal, för en översatt klient som inte kan beskriva komponenterna som servern gör. Calcite jämför det ett klick säger att klienten har med det servern har, och skickar det som skiljer sig. Medan det är på betyder `inga komponenter` att de är `okända` i stället för `inga`, så en förtrollad eller namngiven stapel skickas inte på nytt efter varje klick. En stapel som får en komponent, satt eller borttagen, jämförs fortfarande i sin helhet. Klicken flyttar i vilket fall serverns egna staplar, och ett gammalt tillstånds-ID gör fortfarande att allt skickas. Av tills det anges, och behålls tills det anges igen eller anslutningen stängs. Ger `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `on` | `bool` | Om staplar utan komponenter bara jämförs på föremål och antal. |

Returnerar 0 vid framgång.

## connection_use_once

Anger om ett klick från en översatt klient bara använder en sak. Ett klick är upp till fyra användningar, i den här ordningen: huvudhanden på blocket eller entiteten, huvudhanden för sig, den andra handen på det, den andra handen för sig. En klient på serverns version stannar vid den första som tas emot, eller som misslyckas på ett block. En äldre klient som får se ett annat block eller föremål i stället för ett den inte känner till tar fel och fortsätter. Medan det är på gör de senare användningarna i ett klick som är över ingenting: deras sekvens bekräftas, och inventariet och de klickade blocken skickas på nytt. Släpps en användning förbi är det nästas tur. De räknas som samma klick i samma tick eller nästa, utan något annat emellan än armrörelser, svar på keep-alive och ping, kvittenser för chunkbuntar och, före en `use_item`, en `move_player_pos_rot` till där spelaren är, eller vart som helst medan spelaren sitter i eller på något, med sin `client_tick_end`. Bakom en användning på ett block eller en entitet räknas de så i 10 tickar om det inte ens kom en armrörelse emellan, eftersom ett paket som gick förlorat på linjen skickas igen senare. Det gäller bara en plugin som är byggd för API 1.179 eller senare, oavsett vad dess `plugin.toml` anger. Utelämnar du en armrörelse, skicka en `client_tick_end` på dess plats, för det är den som säger att klientens eget spel tog emot klicket. En användning som ett plugin avbröt räknas inte som mottagen. Av tills det anges, och behålls tills det anges igen eller anslutningen stängs. Ger `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `on` | `bool` | Om användningarna bakom en som togs emot utelämnas tills klicket är över. |

Returnerar 0 vid framgång.

## connection_resend

Skickar en översatt klient de chunkar och föremål den har en gång till, för en som får se dem annorlunda från och med nu, till exempel när den har tagit emot ett resurspaket. Efter ett lyckat anrop går de närmaste först, i den takt klienten tar emot chunkar, på den plats som de chunkar den ännu inte har fått lämnar. Föremålen i dess inventarie, och i menyn den har öppen, går med en gång. Varje chunk är en `level_chunk_with_light` med det chunken innehåller när den skickas, och når pluginet som en frame som alla andra. Klienten behåller sina chunkar under tiden, så det som ändras och rör sig i dem skickas som förut. Chunkar mer än 33 från spelaren längs någon av axlarna skickas inte igen. Ett anrop medan några fortfarande återstår börjar om. Ger `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |

Returnerar 0 vid framgång.

## pack_registry_send

Skickar en klient i konfiguration ett datapaketsregister från dess modd, som klienten väntar sig från vilken server som helst: ett som en modd lägger till i `RegistryDataLoader.SYNCHRONIZED_REGISTRIES`. Posterna är `.json`-filerna i `data/<namespace>/<folder>/` i de aktiverade datapaketen, och i mapparna under den. En fils id är `<namespace>:<path>` utan `.json`. Filen i det sista paketet med varje id gäller, och klienten får dem sorterade efter id, med sin JSON som NBT. Fält som är null utelämnas. En fil som inte kan skickas loggas och utelämnas: en som inte är JSON, har null i en lista eller är över 1 MiB. Utan filer får klienten ett tomt register. Det skickas när anropet är klart, i ordning med anropets egna payloads, och en gång per konfiguration, hur många gånger det än anropas. `bad_argument` för ett namn eller en mapp som inte kan vara det, `wrong_phase` utanför konfigurationen och `denied` för ett register som servern själv skickar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `registry` | `str` | Registrets namn, till exempel `mymod:gem_type`. |
| `folder` | `str` | Mappen i varje namnrymd, till exempel `mymod/gem_type`. |

Returnerar 0 vid framgång.

## connection_resend_chunk

Skickar en översatt klient en enda chunk den har en gång till, för en som är bättre betjänt av chunken än av det som ändrades i den. Ett spel till och med 1.13.2 räknar till exempel ut ljuset för varje block i en `section_blocks_update` självt, och står stilla när det kommer ett stort golv högt över marken. Efter ett lyckat anrop går chunken före dem som `connection_resend` har köat, på den plats som de chunkar klienten ännu inte har fått lämnar, så snart ljuset har fått med det som ändrades före anropet, oftast inom några få ticks. Den är en `level_chunk_with_light` med det chunken innehåller när den skickas, och når pluginet som en frame som alla andra. Klienten behåller chunken under tiden, så det som ändras och rör sig i den skickas som förut. Begärs en chunk igen medan den väntar går den högst två gånger, den sista med allt från före det sista anropet. När 1 024 av dem väntar gör en till att alla chunkar klienten har skickas, som `connection_resend` gör. Inget skickas för en som klienten inte har, eller en mer än 33 från spelaren längs någon av axlarna. Ger `bad_argument` för en chunk utanför världen, `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `chunk_x` | `i32` | Chunkens X-koordinat, blockets X delat med 16 och avrundat nedåt. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |

Returnerar 0 vid framgång.

## connection_resend_light

Skickar en översatt klient ljuset i några sektioner av en chunk den har en gång till, för en som får se ett annat block i stället för ett den inte känner till. En klient räknar själv ut ljuset runt ett block som ändras, utifrån blocket den får se, så en lampa som visas som ett block utan ljus förblir mörk. Efter ett lyckat anrop får klienten en `light_update` med himmelsljuset och blockljuset i de sektionerna, så snart ljusmotorn har tagit med allt som ändrades före anropet, oftast i nästa tick. Den når pluginet som en frame som alla andra. Anrop för samma chunk dessförinnan skickas som ett, med alla sektioner från den lägsta till den högsta som efterfrågades. Det som efterfrågas medan ljuset redan arbetar med det första skickas som ett till efter det. Inget skickas för en chunk som klienten inte har, eller en mer än 33 från spelaren längs någon av axlarna. När 1 024 chunkar väntar på sitt ljus gör en till att alla chunkar klienten har skickas, som `connection_resend` gör. Ger `bad_argument` för en chunk utanför världen eller om `highest_section` är lägre än `lowest_section`, `denied` i `PRIORITY_OBSERVE` eller om detta plugin inte tog över anslutningen med `connection_translate`, `wrong_phase` utanför play och vid `closed`, `accepted` och anrop till autentiseringsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `chunk_x` | `i32` | Chunkens X-koordinat, blockets X delat med 16 och avrundat nedåt. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |
| `lowest_section` | `i32` | Den lägsta sektionens Y-koordinat, blockets Y delat med 16 och avrundat nedåt. Den precis under världen har också ljus, och det som ligger längre ned utelämnas. |
| `highest_section` | `i32` | Den högsta sektionens Y-koordinat. Den precis ovanför världen har också ljus, och det som ligger längre upp utelämnas. |

Returnerar 0 vid framgång.

## net_payload_kind

Anger vad indata i det aktuella anropet till `config_task` eller `message` avser. Mål och indatabyte förblir oförändrade. Ger `wrong_phase` utanför anrop för pluginens egna kanaler eller uppgifter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Resultat: [`enum:NetPayloadKind`](types.md#netpayloadkind). Typen av indata för det här anropet.

## frame_next

Går vidare till nästa paket som väntar på översättaren i samma `frame`-anrop. Calcite håller kvar spelpaketen det skickar till en klient som tagits över med `batch_frames` och lämnar över dem tillsammans, senast när ticken slutar, så ett anrop kan svara på många av dem. Det anropet gjorde för paketet innan förblir svaret på det. Därefter gäller `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` och `frame_emit` nästa paket, som har hela ändringsgränsen på 8 MiB på nytt. Ger 0 när det inte finns fler att ta i det här anropet: det som fortfarande väntar kommer i ett eget anrop. Statusen är längden på paketets innehåll. SDK:ns `connection_frames` anropar den av sig själv. Ger `wrong_phase` utanför ett serverbound- eller clientbound-`frame`-anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Paketets mål, packat som ett `frame`-anrops eget, eller 0 för inget.

## connection_loads_pack

Säger att en översatt klient börjar läsa in ett resurspaket, eller med `on` av att den svarar igen. Den är för alla resurspaket som Calcite inte erbjuder självt, oavsett om det här pluginet erbjuder dem eller ett annat gör det med `packet_send`. Ett spel till och med 1.12.2 står stilla medan det läser in ett resurspaket. Det läser ingenting och svarar inte på keep-alive, så en långsam dator skulle kopplas från för det. När den är på får klienten låta bli att svara så länge som `resource-pack-load-seconds` i `calcite.properties` anger, 120 sekunder om ägaren inte har ändrat det, räknat från anropet. Slå på den när klienten säger att den tar emot resurspaketet och igen när den säger att den har hämtat det. Det är då ett gammalt spel börjar läsa in det. Att slå på den igen gör ingenting när inget har lästs från klienten sedan förra gången. Slå av den så fort klienten svarar igen, annars behåller en som försvinner efter det sin plats tills tiden är slut. Det avslutar tiden för alla resurspaket som den läser in. När det är Calcite som erbjuder resurspaketet till ett spel till och med 1.12.2 läser det klientens svar självt. Returnerar `denied` i `PRIORITY_OBSERVE` eller om det här pluginet inte har tagit över anslutningen med `connection_translate`, `wrong_phase` utanför konfiguration och spel och i anrop för `closed`, `accepted` och inloggningsleverantörer, och `stale_handle` för en annan anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen, övertagen av detta plugin. |
| `on` | `bool` | Om klienten börjar läsa in ett resurspaket eller svarar igen. |

Returnerar 0 vid framgång.

## channel_open

Öppnar en kanal för egna datapaket i spel, när som helst, när anropet är över. Till skillnad från en från `channel_register` kan hur många plugins som helst ha den öppen. Klienterna får veta om den i `minecraft:register`, både de som är i spelet nu och de som ansluter senare, och det de skickar på den utlöser `client_payload`. En plugin som inaktiveras eller laddas om släpper sina kanaler. `conflict` för en kanal som en plugin registrerade vid inläsningen, `minecraft:register`, `minecraft:unregister` och Velocitys.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | versionstålig |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `channel` | `str` | Kanalens ID. |

Returnerar 0 vid framgång.

## channel_close

Släpper en kanal som pluginen öppnade med `channel_open`. Klienterna får veta det när ingen plugin har den öppen längre, om inte någon plugin har den öppen med `channel_open_quietly` och `at_join`. Anropet släpper också en kanal från `channel_open_quietly`, och då får ingen klient veta det. En kanal den inte har öppen ändrar ingenting.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | versionstålig |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `channel` | `str` | Kanalens ID. |

Returnerar 0 vid framgång.

## player_send_payload

Skickar en spelare ett eget datapaket på en kanal som pluginen öppnade med `channel_open`, när anropet är över. Det kastas om klienten inte har anmält kanalen, som `connection_info` säger, eller om pluginen inte har den öppen då.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | versionstålig |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `channel` | `str` | Kanalens ID. |
| `payload` | `bytes` | Innehållet, upp till 1 MiB. |

Returnerar 0 vid framgång.

## connection_go_on

Släpper en anslutning som den här pluginen håller kvar sedan `connection_configured` eller `login_profile`, när nästa tick startar. Klienten går vidare när ingen annan plugin håller kvar den, och efter `login_profile` får hanteraren som höll kvar den händelsen igen. Gör inget med en anslutning som den här pluginen inte håller kvar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |

Returnerar 0 vid framgång.

## connection_act

Gör något med en anslutning under konfigurationen eller i spel när nästa tick startar, i samma ordning som anropen. `show_dialog` tar `dialog`, ID:t för en som servern har eller en hel dialog, och stänger den öppna utan den. `store_cookie` tar `key` och `value`, en rad på upp till 5120 byte. `ask_cookie` tar `key`, och svaret kommer som `cookie_answer`. `show_links` tar `links`, var och en med en `type` från 0 till 9 eller ett `name`, och en `url`. `report_details` tar `details`, upp till 32 texter efter titel, till klientens kraschrapporter. `transfer` tar `host` och `port`, och utlöser inte `player_transfer`. `disconnect` tar `reason`, en textkomponent, och utlöser inte `player_kick`. `payload` tar `channel`, som pluginen har öppnat med `channel_open`, och `payload`, en rad byte, och kastas om klienten inte har anmält kanalen. `reset_chat` får en klient under konfigurationen att glömma sin signerade chatt. `add_pack` tar `id` för ett resurspaket, ett UUID som fyra heltal, en `url` och eventuellt `hash`, `required` och `prompt`, och vad klienten gör med det kommer som `resource_pack_status`. `remove_pack` tar ett `id`, och tar bort alla paket utan det. `transfer` och `disconnect` behöver också `player_admin`, och `payload` behöver `modded_clients`. Går det ändå inte, till exempel med en dialog som servern inte har, står det i loggen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |
| `act` | `str` | Vad som ska göras. Ett annat ord är `bad_argument`. |
| `with` | `bytes` | Det som handlingen tar, en NBT-compound. |

Returnerar 0 vid framgång.

## connection_mods

Ger de moddar som klienten på `connection` säger att den har, som en namnlös binär NBT-lista av compounds med `id` (String) och `properties` (Compound), var och en en String efter ID. Klienter sedan 26.4 skickar dem när konfigurationen börjar. Listan är tom för en klient som inte har skickat några, vilket inte betyder att den inte har några.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Anslutningen. |

Resultat: `bytes`. En namnlös binär NBT-lista av compounds.

## channel_open_quietly

Öppnar en kanal som `channel_open`, men klienterna får bara veta om den så som Paper gör det. Ingen får veta när den öppnas eller stängs. Med `at_join` får varje klient veta om den när den ansluter: i en `minecraft:register` direkt efter märkesnamnet i konfigurationen och en direkt efter inloggningen i spel. Det gör Paper för kanalerna som pluginerna där lyssnar på. Utan den får ingen klient veta om den, som för en kanal som en plugin bara skickar på. Ett anrop för en kanal som pluginen redan har öppen, med den ena eller den andra funktionen, ändrar hur klienterna får veta om den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | versionstålig |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `channel` | `str` | Kanalens ID. |
| `at_join` | `bool` | Om klienterna får veta om den när de ansluter. |

Returnerar 0 vid framgång.
