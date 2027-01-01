---
title: Protokoll og tilkoblinger
description: Les, endre og send rå pakker, bruk egne payload-kanaler, og bestem hvem som får logge inn.
---

# Protokoll og tilkoblinger

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Råpakker, håndtrykk, egendefinerte datakanaler, konfigurasjonsoppgaver, omtilordning av register-ID-er og avgjørelser ved innlogging. Råpakkefunksjoner er bundet til protokollversjonen.

## packet_intercept

Fanger opp en pakketype som klienten sender eller mottar. Pakkene kommer som `packet`-kall i en net-kontekst. Under innlogging får du `unsupported`. For pakker Calcite håndterer selv, får du `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, bare i innlastingsfasen | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Tilkoblingstilstanden. |
| `direction` | [`enum:Direction`](types.md#direction) | Retningen pakken sendes i. |
| `packet` | `u32` | Pakkens ID i denne protokollversjonen. |
| `priority` | [`enum:Priority`](types.md#priority) | Når håndtereren kjører. |

Resultat: [`handle:subscription`](README.md#handles). Abonnementet.

## packet_read

Innholdet i den oppfangede pakken uten lengde og ID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Innholdet.

## packet_replace

Erstatter innholdet i den oppfangede pakken. For pakker fra serveren får du `denied` hvis klienten svarer med posisjoner i pakkens lister, og `bad_argument` hvis innholdet er større enn 1 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## packet_cancel

Forkaster den oppfangede pakken. Gir `denied` for håndtrykket og for pakker fra serveren hvis Calcite lagrer innholdet for tilkoblingen eller venter på svar fra klienten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Returnerer 0 når kallet lykkes.

## packet_send

Sender en pakke pluginen har laget, over en tilkobling. I servervirkeområdet går den ut i rekkefølge med meldingene, titlene og menyene fra samme kall, og fra en region eller den globale instansen når neste tick starter.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Tilstanden pakken gjelder for. Den må samsvare med tilstanden til tilkoblingen. |
| `packet` | `u32` | Pakkens ID. |
| `data` | `bytes` | Innholdet. |

Returnerer 0 når kallet lykkes.

## handshake_read

Håndtrykket for den aktive tilkoblingen slik klienten sendte det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Innholdet i håndtrykkspakken.

## handshake_replace

Erstatter håndtrykket for den aktive tilkoblingen før Calcite leser det, slik en proxy gjør ved videresending.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## channel_register

Registrerer en egendefinert datakanal som kunngjøres i `minecraft:register`. Nyttelastene på kanalen blir inndata til kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, bare i innlastingsfasen | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `channel` | `str` | Kanalens ID. |
| `states` | `u32` | Tilstandene der kanalen er åpen, én bit per `ProtocolState`-verdi. |

Returnerer 0 når kallet lykkes.

## custom_payload_send

Sender en egendefinert nyttelast på en registrert kanal. I regionale og globale kall betyr et vellykket svar at nyttelasten står i kø. Etter et vellykket kall forkaster nettverkslaget nyttelasten hvis tilkoblingen er utdatert, protokolltilstanden er endret til en kanalen ikke støtter, eller klienten ikke har kunngjort kanalen i spilltilstanden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `channel` | `str` | Kanalens ID. |
| `payload` | `bytes` | Nyttelasten. |

Returnerer 0 når kallet lykkes.

## config_task_register

Registrerer en konfigurasjonsoppgave som alle tilkoblinger kjører før konfigurasjonen avsluttes. Den kan oppdage mods, kontrollere versjoner eller synkronisere registre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, bare i innlastingsfasen | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Oppgavens navn i pluginens navnerom. |

Resultat: [`handle:config_task`](README.md#handles). Oppgaven.

## config_task_finish

Fullfører en konfigurasjonsoppgave for en tilkobling og lar konfigurasjonen fortsette eller kobler fra klienten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `task` | [`handle:config_task`](README.md#handles) | Oppgaven. |
| `accept` | `bool` | La klienten fortsette. |
| `reason` | `bytes` | Årsaken til avvisningen som en NBT-tekstkomponent, eller tomt. |

Returnerer 0 når kallet lykkes.

## registry_remap

Omtilordner nettverks-ID-ene i et register for én tilkobling når klientens mods nummererer oppføringene annerledes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `mapping` | `bytes` | Par av `u32`-verdier i little-endian-format med serverens ID først og deretter klientens. |

Returnerer 0 når kallet lykkes.

## auth_complete

Avgjør en innlogging håndtert av en autentiseringsleverandør. Bruk tilkoblingens handle i leverandørkallet. I en senere global callback bruker du innloggingstokenet fra leverandørkallet. Avgjørelsen gjelder bare hvis callbacken lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktive tilkoblingen i net-konteksten eller tokenet for utsatt innlogging i global kontekst. |
| `accept` | `bool` | Slipp spilleren inn. |
| `profile` | `bytes` | En navnløs NBT-compound med `uuid` (tabell med fire heltall), `name` (streng) og `properties` (liste over compounder med strengene `name`, `value` og eventuelt `signature`), eller avvisningens tekstkomponent under `reason`. |

Returnerer 0 når kallet lykkes.

## packet_intercept_for

Slår av eller på én av pluginens avlyttinger av pakker til klienten. Endringen kan gjelde én tilkobling eller alle, også fremtidige. Velger du alle, nullstilles innstillingene per tilkobling. Avlytting er i utgangspunktet på for alle. Under innlasting kan du bare angi startinnstillingen for alle tilkoblinger samlet. I et net-kall gjelder endringen for pakker sendt etter at kallet returnerer, i servervirkeområdet for det som sendes etter den i kallets rekkefølge, ellers fra starten av neste tick. Gir `bad_handle` hvis abonnementet ikke gjelder pluginens egen avlytting av pakker til klienten eller nøkkelen ikke er et tilkoblingshandle, og `stale_handle` hvis tilkoblingen er borte.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | En avlytting av pakker til klienten fra `packet_intercept`. |
| `connection` | `u64` | Tilkoblingens handle, eller 0 for alle tilkoblinger. |
| `on` | `bool` | Om pakkene skal fanges opp. |

Returnerer 0 når kallet lykkes.

## connection_translate

Tar eksklusivt eierskap til rå rammeoversettelse for gjeldende tilkobling under handshake-pakkekallet. Deretter går hver innkommende ramme i status, login, configuration og play til denne pluginen som et `frame`-kall før Calcite dekoder den, og hver utgående ramme Calcite sender går til et `frame`-kall etter koding (inkludert kun-observerbare og tilstandsbyttende pakker). Gir `denied` i `PRIORITY_OBSERVE`, `wrong_phase` utenfor handshake, `bad_argument` for ikke-positiv protokoll eller ukjente flagg, `conflict` hvis en annen plugin allerede har tatt tilkoblingen, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling. |
| `client_protocol` | `i32` | Protokollversjonen klienten snakker (positiv). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Bitmaske av `TranslateFlag` (0 for standard oversettelse). |

Returnerer 0 når kallet lykkes.

## frame_replace

Erstatter både pakke-ID og kropp for pakken i gjeldende `frame`-kall. Innkommende erstatninger dekodes av Calcite med den nye ID-en; utgående sendes rett til klienten uten begrensningene for kun-observerbare pakker eller serverens ID-tabell. Gir `wrong_phase` utenfor innkommende eller utgående `frame`-kall, `bad_argument` hvis ID er over `0x7FFFFFFF` eller kroppen overstiger 2 MiB, og `budget_exceeded` over 8 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `packet` | `u32` | Ny pakke-ID på linjen. |
| `data` | `bytes` | Ny pakkekropp uten lengde eller pakke-ID. |

Returnerer 0 når kallet lykkes.

## frame_emit

Sender en rå protokollramme på en tilkobling denne pluginen har tatt over med `connection_translate`. `clientbound`-rammer går rett til klienten i kallrekkefølge med `connection_set_encryption` og `connection_set_compression`; `serverbound`-rammer mates rett inn i Calcites pakkehåndterer uten å kalle `frame` på nytt. Fra `global`-kontekst anvendes rammen på nettverkstråden. Gir `denied` hvis pluginen ikke eier tilkoblingen eller i `PRIORITY_OBSERVE`, `wrong_phase` ved `closed`, autentiseringsleverandørkall eller `serverbound` ved `accepted`, `bad_argument` ved ugyldig retning, ID over `0x7FFFFFFF` eller kropp over 2 MiB, `stale_handle` hvis tilkoblingen er borte, og `budget_exceeded` over 8 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen som er tatt over. |
| `direction` | [`enum:Direction`](types.md#direction) | Om rammen skal injiseres mot serveren i Calcite eller sendes mot klienten. |
| `packet` | `u32` | Pakke-ID på linjen. |
| `data` | `bytes` | Pakkekroppen uten lengde eller pakke-ID. |

Returnerer 0 når kallet lykkes.

## connection_state_read

Leser denne pluginens private bytebuffer per tilkobling lagret på `connection`, eller tomme byte hvis ingenting er lagret. Tilstanden er isolert per plugin og frigjøres automatisk når tilkoblingen lukkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |

Resultat: `bytes`. De lagrede bytene, eller tom hvis ikke satt.

## connection_state_write

Lagrer denne pluginens private bytebuffer per tilkobling på `connection` (opptil 256 KiB; tom fjerner den). Synlig umiddelbart for senere lesinger i samme kall og beholdes mellom kall til tilkoblingen lukkes. Gir `wrong_phase` ved `closed` eller autentiseringsleverandørkall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `data` | `bytes` | Bytene som skal lagres (høyst 256 KiB; tom fjerner). |

Returnerer 0 når kallet lykkes.

## connection_protocol_set

Setter klientens protokollversjon registrert på gjeldende tilkobling, som `connection_info` rapporterer og X25519-nøkkelutledningen bruker i online-modus. Gir `denied` i `PRIORITY_OBSERVE` eller hvis en annen plugin tok tilkoblingen med `connection_translate`, `bad_argument` for ikke-positiv protokoll, `wrong_phase` ved `closed`, `accepted`, autentiseringsleverandørkall, etter at kryptering starter eller i configuration/play, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling. |
| `protocol` | `i32` | Klientens protokollversjon (positiv). |

Returnerer 0 når kallet lykkes.

## connection_info

Returnerer metadata for `connection` som en navnløs binær NBT-compound med `handle` (Long), `protocol` (Int), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, serverens konfigurerte terskel, -1 hvis avslått), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, der klienten koblet seg til), `typed_host` (String, det spilleren skrev inn, som er noe annet enn `host` når en SRV-oppføring sendte dem videre; bare klienter fra og med 26.4 oppgir det, og ellers er det `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int) og, siden 1.900, `transferred` (Byte), om en annen server sendte klienten hit, `brand` (String), hva klienten kaller seg, utelatt til den sier det, `channels` (List av String), kanalene for egne datapakker klienten har meldt fra om, og `options` (Compound), klientens egne innstillinger: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`) og, så lenge en plugin kaller spilleren noe annet, `display_name`, en tekstkomponent, og `display_end` (String), `§`-kodene det slutter med. Når en plugin har satt dem, er `header` og `footer`, tekstkomponenter, det som står over og under listen til spilleren, og `tab_count` (Int) hvor mange ganger det er satt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |

Resultat: `bytes`. En navnløs binær NBT-compound med tilkoblings- og servermetadata.

## connection_disconnect

Kobler fra `connection` på en ryddig måte med `reason`, og sender riktig frakoblingspakke for tilstanden (`login_disconnect` ved handshake login/transfer eller login, `disconnect` i configuration eller play, eller lukker i status eller før handshake er mottatt). Gir `denied` i `PRIORITY_OBSERVE` og `wrong_phase` ved `closed`, autentiseringsleverandørkall eller mens en frakoblingspakke allerede oversettes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen som skal kobles fra. |
| `reason` | `bytes` | Årsaken som en NBT-tekstkomponent, eller tom for standardmelding. |

Returnerer 0 når kallet lykkes.

## connection_set_encryption

Slår på AES-128-CFB8-transportkryptering på en tilkobling tatt over med `connection_translate`, i nøyaktig kallrekkefølge med `frame_emit`. Send 16 byte for symmetrisk pre-26.4-kryptering (`in_key = in_iv = out_key = out_iv = secret`) eller 64 byte (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) for kryptering med delte nøkler fra og med 26.4. Gir `denied` hvis pluginen ikke eier tilkoblingen, `bad_argument` ved annen lengde, og `wrong_phase` utenfor login eller hvis kryptering allerede er på.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen som er tatt over. |
| `keys` | `bytes` | 16 byte (symmetrisk nøkkel) eller 64 byte (`in_key`, `in_iv`, `out_key`, `out_iv`). |

Returnerer 0 når kallet lykkes.

## connection_set_compression

Setter zlib-komprimering på en tilkobling tatt over med `connection_translate`, i nøyaktig kallrekkefølge med `frame_emit`. Send en ikke-negativ terskel i byte for å slå den på, eller -1 for å slå den av. Gir `denied` hvis pluginen ikke eier tilkoblingen og `bad_argument` for terskel under -1.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen som er tatt over. |
| `threshold` | `i32` | Komprimeringsterskel i byte, eller -1 for å slå av. |

Returnerer 0 når kallet lykkes.

## connection_login_complete

Fullfører innlogging for en tilkobling tatt over med `connection_translate` og `TRANSLATE_FLAG_OWN_LOGIN`. Kjører Calcites vanlige tilgangssjekker (`pre_auth`, utestengelser, hviteliste, spillergrense, `player_login`-hendelsen og dobbel innlogging) uten å sende 26.4.1-innloggingspakker, og går deretter rett til configuration (standard) eller venter i `ProtocolSwitching` på `login_acknowledged` når `enter_configuration` er 0. Gir `denied` hvis pluginen ikke tok tilkoblingen med `own_login` eller i `PRIORITY_OBSERVE`, `wrong_phase` utenfor login, ved `closed` eller hvis fullføring allerede er startet, og `bad_argument` for en ugyldig profil-compound (over 1 MiB, ugyldig brukernavn, over 16 egenskaper, eller `name`/`value`/`signature` i en egenskap på over 64/32767/1024 UTF-16-enheter).

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen som er tatt over. |
| `profile` | `bytes` | Navnløs binær NBT-compound med `name` (String, påkrevd), valgfri `uuid` (String med bindestreker eller med 32 heksadesimale tegn, eller IntArray med 4 elementer), valgfri `properties` (liste med opptil 16 `{name, value, signature?}`) og valgfri `enter_configuration` (Byte eller Int, standard 1). |

Returnerer 0 når kallet lykkes.

## registry_remap_fallback

Setter en utgående mange-til-én-reservetilordning for et register på gjeldende tilkobling, slik at flere server-ID-er kan peke til samme klient-ID (for eksempel nye blokker til stein). Erstatter enhver eksisterende bijektiv eller reservetilordning på det registeret. For `block` er parene `(server_block_state_id, client_block_state_id)`; for øvrige registre `(server_id, client_id)`. Tom tilordning fjerner en aktiv reservetilordning uten å røre en bijektiv `registry_remap`. Gir `denied` i `PRIORITY_OBSERVE`, `wrong_phase` i pakkehooker utenfor handshake, `closed`, `accepted` eller autentiseringsleverandørkall, `bad_argument` for et ukjent register, en lengde som ikke er delelig med 8, en server-ID som er oppgitt to ganger, eller en klient-ID utenfor gyldig område, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling. |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `mapping` | `bytes` | Little-endian `u32`-par: server-ID (eller blokktilstands-ID for `block`), deretter klientens reserve-ID. |

Returnerer 0 når kallet lykkes.

## custom_payload_channel

Identifiserer kanalen for den gjeldende egendefinerte nyttelasten. Det numeriske målet og bytene i nyttelasten er uendret. Gir `wrong_phase` utenfor et `message`-kall i nettverksomfanget for en kanal som denne pluginen eier, også under en konfigurasjonsoppgave.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `str`. Kanalens fulle ID med navnerom.

## connection_server_steers

Setter om serveren flytter det spilleren på `connection` styrer, for en oversatt klient fra før klientene gjorde det selv. Mens det er på, flyttes hesten, kamelen, grisen, strideren, nautilusen, den glade ghasten, båten eller flåten de styrer etter tastene i deres siste `player_input`, blikket og ridehoppene deres, slik en nåværende klient ville ha flyttet den. Bevegelsen sendes til dem som til alle andre som ser den, og `move_vehicle` fra dem ignoreres for den. Av til det settes, og beholdes til det settes igjen eller tilkoblingen lukkes. Gir `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `on` | `bool` | Om serveren flytter det de styrer. |

Returnerer 0 når kallet lykkes.

## connection_clicks_by_item

Setter om en stabel som en `container_click` på `connection` ikke gir noen komponenter, bare sammenlignes på item og antall, for en oversatt klient som ikke kan beskrive komponentene slik serveren gjør. Calcite sammenligner det et klikk sier at klienten har med det serveren har, og sender det som er forskjellig. Mens det er på, betyr `ingen komponenter` at de er `ukjent` i stedet for `ingen`, så en enchantet eller navngitt stabel ikke sendes på nytt etter hvert klikk. En stabel som får en komponent, satt eller fjernet, sammenlignes fortsatt i sin helhet. Klikkene flytter uansett serverens egne stabler, og en gammel tilstands-ID gjør fortsatt at alt sendes. Av til det settes, og beholdes til det settes igjen eller tilkoblingen lukkes. Gir `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `on` | `bool` | Om stabler uten komponenter bare sammenlignes på item og antall. |

Returnerer 0 når kallet lykkes.

## connection_use_once

Setter om ett klikk fra en oversatt klient bare bruker én ting. Et klikk er opptil fire bruk, i denne rekkefølgen: hovedhånden på blokken eller entiteten, hovedhånden alene, den andre hånden på den, den andre hånden alene. En klient på serverens versjon stopper ved den første som blir tatt imot, eller som mislykkes på en blokk. En eldre klient som får vist en annen blokk eller et annet item i stedet for noe den ikke kjenner, tar feil og går videre. Mens det er på, gjør de senere brukene i et klikk som er over, ingenting: sekvensen deres bekreftes, og inventaret og de klikkede blokkene sendes på nytt. Slippes en bruk forbi, er det den neste sin tur. De regnes som samme klikk i samme tick eller den neste, uten noe annet imellom enn armbevegelser, svar på keep-alive og ping, kvitteringer for chunk-bunker og, før en `use_item`, én `move_player_pos_rot` til der spilleren er, eller til hvor som helst mens spilleren sitter i eller på noe, med sin `client_tick_end`. Bak en bruk på en blokk eller en entitet regnes de slik i 10 ticks hvis det ikke engang kom en armbevegelse imellom, siden en pakke som gikk tapt på linjen, sendes på nytt senere. Det gjelder bare for en plugin som er bygd for API 1.179 eller nyere, uansett hva `plugin.toml` oppgir. Utelater du en armbevegelse, send en `client_tick_end` i stedet på samme plass, for det er den som forteller at klientens eget spill tok imot klikket. En bruk som en plugin avbrøt, regnes ikke som tatt imot. Av til det settes, og beholdes til det settes igjen eller tilkoblingen lukkes. Gir `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `on` | `bool` | Om brukene bak en som ble tatt imot, utelates til klikket er over. |

Returnerer 0 når kallet lykkes.

## connection_resend

Sender en oversatt klient chunkene og tingene den har én gang til, for en som får se dem annerledes fra nå av, for eksempel når den har tatt imot en resource pack. Etter et vellykket kall går de nærmeste først, i det tempoet klienten tar imot chunker, på plassen de chunkene den ennå ikke har fått, lar være igjen. Tingene i inventaret, og i menyen den har åpen, går med en gang. Hver chunk er en `level_chunk_with_light` med det chunken inneholder når den sendes, og når pluginen som en frame som alle andre. Klienten beholder chunkene sine imens, så det som endrer og beveger seg i dem, sendes som før. Chunker mer enn 33 fra spilleren langs en av aksene sendes ikke på nytt. Et kall mens noen fortsatt gjenstår, begynner forfra. Gir `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |

Returnerer 0 når kallet lykkes.

## pack_registry_send

Sender en klient i konfigurasjon et datapack-register fra moden dens, som klienten venter å få fra enhver server: et en mod legger til i `RegistryDataLoader.SYNCHRONIZED_REGISTRIES`. Oppføringene er `.json`-filene i `data/<namespace>/<folder>/` i datapackene som er slått på, og i mappene under den. ID-en til en fil er `<namespace>:<path>` uten `.json`. Filen i den siste pakken med hver ID gjelder, og klienten får dem sortert etter ID, med JSON-en som NBT. Felter som er null, utelates. En fil som ikke kan sendes, logges og utelates: en som ikke er JSON, har null i en liste eller er over 1 MiB. Uten filer får klienten et tomt register. Det sendes når kallet er ferdig, i rekkefølge med de egendefinerte dataene fra kallet, og én gang per konfigurasjon, uansett hvor mange ganger det kalles. `bad_argument` for et navn eller en mappe som ikke kan være det, `wrong_phase` utenfor konfigurasjonen og `denied` for et register serveren sender selv.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `registry` | `str` | Navnet på registeret, for eksempel `mymod:gem_type`. |
| `folder` | `str` | Mappen i hvert navnerom, for eksempel `mymod/gem_type`. |

Returnerer 0 når kallet lykkes.

## connection_resend_chunk

Sender en oversatt klient én chunk den har, én gang til, for en som er bedre tjent med chunken enn med det som endret seg i den. Et spill til og med 1.13.2 regner for eksempel ut lyset for hver blokk i en `section_blocks_update` selv, og står stille når det kommer et stort gulv høyt over bakken. Etter et vellykket kall går chunken før dem `connection_resend` har satt i kø, på plassen de chunkene klienten ennå ikke har fått, lar være igjen, så snart lyset har fått med seg det som endret seg før kallet, som oftest innen noen få ticks. Den er en `level_chunk_with_light` med det chunken inneholder når den sendes, og når pluginen som en frame som alle andre. Klienten beholder chunken imens, så det som endrer og beveger seg i den, sendes som før. Bes det om en chunk igjen mens den venter, går den høyst to ganger, den siste med alt fra før det siste kallet. Når 1024 av dem venter, gjør én til at alle chunkene klienten har, sendes, slik `connection_resend` gjør. Ingenting sendes for en klienten ikke har, eller en mer enn 33 fra spilleren langs en av aksene. Gir `bad_argument` for en chunk utenfor verdenen, `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `chunk_x` | `i32` | Chunkens X-koordinat, blokkens X delt på 16 og rundet ned. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |

Returnerer 0 når kallet lykkes.

## connection_resend_light

Sender en oversatt klient lyset i noen seksjoner av en chunk den har, én gang til, for en som får se en annen blokk i stedet for en den ikke kjenner. En klient regner selv ut lyset rundt en blokk som endrer seg, ut fra blokken den får se, så en lampe som vises som en blokk uten lys, forblir mørk. Etter et vellykket kall får klienten en `light_update` med himmellyset og blokklyset i de seksjonene, så snart lysmotoren har tatt med alt som endret seg før kallet, som oftest i neste tick. Den når pluginen som en frame som alle andre. Kall for samme chunk før det sendes som ett, med alle seksjonene fra den laveste til den høyeste det ble spurt om. Det som blir spurt om mens lysmotoren jobber med det første, sendes som ett til etter det. Ingenting sendes for en chunk klienten ikke har, eller en mer enn 33 fra spilleren langs en av aksene. Når 1024 chunker venter på lyset sitt, gjør én til at alle chunkene klienten har, sendes, slik `connection_resend` gjør. Gir `bad_argument` for en chunk utenfor verdenen eller hvis `highest_section` er lavere enn `lowest_section`, `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke tok tilkoblingen med `connection_translate`, `wrong_phase` utenfor play og ved `closed`, `accepted` og autentiseringsleverandørkall, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `chunk_x` | `i32` | Chunkens X-koordinat, blokkens X delt på 16 og rundet ned. |
| `chunk_z` | `i32` | Chunkens Z-koordinat. |
| `lowest_section` | `i32` | Y-koordinaten til den laveste seksjonen, blokkens Y delt på 16 og rundet ned. Den rett under verdenen har også lys, og det som ligger lenger nede, utelates. |
| `highest_section` | `i32` | Y-koordinaten til den høyeste seksjonen. Den rett over verdenen har også lys, og det som ligger lenger oppe, utelates. |

Returnerer 0 når kallet lykkes.

## net_payload_kind

Angir hva inndataene i det gjeldende `config_task`- eller `message`-kallet er. Målet og inndatabytene er uendret. Gir `wrong_phase` utenfor kall som gjelder pluginens egne kanaler eller oppgaver.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Resultat: [`enum:NetPayloadKind`](types.md#netpayloadkind). Typen inndata for dette kallet.

## frame_next

Går videre til den neste pakken som venter på oversetteren, i samme `frame`-kall. Calcite holder på spillpakkene det sender en klient som er overtatt med `batch_frames`, og leverer dem samlet, senest når ticken slutter, så ett kall kan svare på mange av dem. Det kallet gjorde for pakken før, blir stående som svaret på den. Fra da av gjelder `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` og `frame_emit` den neste, som har hele endringsgrensen på 8 MiB på nytt. Gir 0 når det ikke er flere å ta i dette kallet: det som fortsatt venter, kommer i et eget kall. Statusen er lengden på pakkens innhold. `connection_frames` i SDK-en kaller den av seg selv. Gir `wrong_phase` utenfor et serverbound- eller clientbound-`frame`-kall.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Resultat: `u64`. Pakkens mål, pakket som et `frame`-kalls eget, eller 0 for ingen.

## connection_loads_pack

Sier fra om at en oversatt klient begynner å laste en ressurspakke, eller med `on` av at den svarer igjen. Den er for alle ressurspakker Calcite ikke tilbyr selv, enten denne pluginen tilbyr dem eller en annen gjør det med `packet_send`. Et spill til og med 1.12.2 står stille mens det laster en ressurspakke. Det leser ingenting og svarer ikke på keep-alive, så en treg datamaskin ville blitt koblet fra for det. Når den er på, kan klienten la være å svare så lenge `resource-pack-load-seconds` i `calcite.properties` sier, 120 sekunder hvis ikke eieren har endret det, regnet fra kallet. Slå den på når klienten sier at den tar imot ressurspakken, og igjen når den sier at den har lastet den ned. Det er da et gammelt spill begynner å laste den. Å slå den på igjen gjør ingenting når det ikke er lest noe fra klienten siden sist. Slå den av så snart klienten svarer igjen, ellers beholder en som forsvinner etter det, plassen sin til tiden er ute. Det avslutter tiden for alle ressurspakker den laster. Når det er Calcite som tilbyr ressurspakken til et spill til og med 1.12.2, leser det svarene fra klienten selv. Returnerer `denied` i `PRIORITY_OBSERVE` eller hvis denne pluginen ikke har tatt tilkoblingen med `connection_translate`, `wrong_phase` utenfor konfigurasjon og spill og i kall for `closed`, `accepted` og innloggingsleverandører, og `stale_handle` for en annen tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Gjeldende tilkobling, tatt av denne pluginen. |
| `on` | `bool` | Om klienten begynner å laste en ressurspakke, eller svarer igjen. |

Returnerer 0 når kallet lykkes.

## channel_open

Åpner en kanal for egne datapakker i spill, når som helst, når kallet er over. I motsetning til en fra `channel_register` kan så mange plugins som helst ha den åpen. Klientene får vite om den i `minecraft:register`, både de som er i spillet nå, og de som blir med senere, og det de sender på den, utløser `client_payload`. En plugin som deaktiveres eller lastes på nytt, gir slipp på kanalene sine. `conflict` for en kanal en plugin registrerte ved innlasting, `minecraft:register`, `minecraft:unregister` og Velocitys.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `channel` | `str` | ID-en til kanalen. |

Returnerer 0 når kallet lykkes.

## channel_close

Gir slipp på en kanal pluginen åpnet med `channel_open`. Klientene får vite om det når ingen plugin har den åpen lenger, med mindre en plugin har den åpen med `channel_open_quietly` og `at_join`. Kallet gir også slipp på en kanal fra `channel_open_quietly`, og da får ingen klient vite om det. En kanal den ikke har åpen, endrer ingenting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `channel` | `str` | ID-en til kanalen. |

Returnerer 0 når kallet lykkes.

## player_send_payload

Sender en spiller en egen datapakke på en kanal pluginen åpnet med `channel_open`, når kallet er over. Den forkastes hvis klienten ikke har meldt fra om kanalen, slik `connection_info` sier, eller hvis pluginen ikke har den åpen da.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `channel` | `str` | ID-en til kanalen. |
| `payload` | `bytes` | Innholdet, opptil 1 MiB. |

Returnerer 0 når kallet lykkes.

## connection_go_on

Slipper en tilkobling som denne pluginen holder siden `connection_configured` eller `login_profile`, når neste tick starter. Klienten går videre når ingen andre plugins holder den, og etter `login_profile` får behandleren som holdt den, hendelsen igjen. Gjør ingenting med en tilkobling denne pluginen ikke holder.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |

Returnerer 0 når kallet lykkes.

## connection_act

Gjør noe med en tilkobling under konfigurasjon eller i spill når neste tick starter, i samme rekkefølge som kallene. `show_dialog` tar `dialog`, ID-en til en serveren har eller en hel dialog, og lukker den åpne uten den. `store_cookie` tar `key` og `value`, en rekke på opptil 5120 byte. `ask_cookie` tar `key`, og svaret kommer som `cookie_answer`. `show_links` tar `links`, hver med en `type` fra 0 til 9 eller et `name`, og en `url`. `report_details` tar `details`, opptil 32 tekster etter tittel, til krasjrapportene til klienten. `transfer` tar `host` og `port`, og utløser ikke `player_transfer`. `disconnect` tar `reason`, en tekstkomponent, og utløser ikke `player_kick`. `payload` tar `channel`, som pluginen har åpnet med `channel_open`, og `payload`, en rekke byte, og forkastes hvis klienten ikke har meldt fra om kanalen. `reset_chat` får en klient under konfigurasjon til å glemme den signerte chatten. `add_pack` tar `id`-en til en ressurspakke, en UUID som fire heltall, en `url` og eventuelt `hash`, `required` og `prompt`, og det klienten gjør med den, kommer som `resource_pack_status`. `remove_pack` tar en `id`, og fjerner alle pakkene uten den. `transfer` og `disconnect` trenger også `player_admin`, og `payload` trenger `modded_clients`. Går det ikke likevel, for eksempel med en dialog serveren ikke har, står det i loggen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `act` | `str` | Hva som skal gjøres. Et annet ord er `bad_argument`. |
| `with` | `bytes` | Det handlingen tar, et NBT-compound. |

Returnerer 0 når kallet lykkes.

## connection_mods

Gir moddene klienten på `connection` sier den har, som en navnløs binær NBT-liste av compounds med `id` (String) og `properties` (Compound), hver en String etter ID. Klienter siden 26.4 sender dem når konfigurasjonen starter. Listen er tom for en klient som ikke har sendt noen, og det betyr ikke at den ikke har noen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |

Resultat: `bytes`. En navnløs binær NBT-liste av compounds.

## channel_open_quietly

Åpner en kanal som `channel_open`, men klientene får bare vite om den slik Paper gjør det. Ingen får beskjed når den åpnes eller lukkes. Med `at_join` får hver klient vite om den når den blir med: i én `minecraft:register` rett etter merkenavnet i konfigurasjonen og én rett etter innloggingen i spill. Det gjør Paper for kanalene pluginene der lytter på. Uten får ingen klient vite om den, som for en kanal en plugin bare sender på. Et kall for en kanal pluginen allerede har åpen, med den ene eller den andre funksjonen, endrer hvordan klientene får vite om den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `channel` | `str` | ID-en til kanalen. |
| `at_join` | `bool` | Om klientene får vite om den når de blir med. |

Returnerer 0 når kallet lykkes.
