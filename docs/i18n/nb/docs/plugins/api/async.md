---
title: Asynkron I/O
description: Send HTTP-forespørsler, les og skriv filer, søk i SQLite, og åpne sockets uten å holde igjen ticken.
---

# Asynkron I/O

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

I/O utenfor ticken. Resultatene tas opp som inndata til ticken, slik at `--replay` kan gjenskape dem uten kontakt med omverdenen (D21).

## async_http

Starter en HTTP- eller HTTPS-forespørsel utenfor ticken. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) gjøre dette. En behandler av `player_login` kan også gjøre det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound med `method`, `url`, `headers` og `body`. |
| `callback` | `u32` | Callbacknummeret som pluginens `on_call` får når operasjonen er ferdig. |

Resultat: [`handle:async_op`](README.md#handles). Operasjonen.

## async_file

Starter en filoperasjon i `plugins/<id>/files/` utenfor ticken.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | Hva som skal gjøres. |
| `path` | `str` | En sti relativ til `plugins/<id>/files/`. Den må holde seg innenfor mappen. |
| `data` | `bytes` | Det som skal skrives eller legges til, eller tomt. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Operasjonen.

## async_sql

Kjører en SQL-setning på pluginens egen SQLite-database utenfor ticken. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) gjøre dette. En behandler av `player_login` kan også gjøre det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `sql` | `str` | SQL-setningen med `?` som parametere. |
| `params` | `bytes` | En NBT-liste med parameterne. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Operasjonen.

## async_socket

Åpner en socket utenfor ticken. Operasjonen fullføres på nytt for hver melding socketen mottar. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP, WebSocket eller TLS. |
| `address` | `str` | `host:port` eller en adresse som begynner med `ws://` eller `wss://`. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Socketen.

## async_send

Sender byte gjennom en åpen socket. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `data` | `bytes` | Bytene. |

Returnerer 0 når kallet lykkes.

## async_result

Resultatet av en fullført operasjon slik det er registrert i inndataloggen. Gir `pending` mens operasjonen pågår. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Operasjonen. |

Resultat: `bytes`. En NBT-compound med `ok` og deretter `status`, `headers` og `body` for HTTP, `data` for filer og sockets, `rows` for SQL eller `error` ved feil.

## async_cancel

Avbryter en operasjon eller lukker en socket. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Operasjonen. |

Returnerer 0 når kallet lykkes.

## async_udp_listen

Lytter utenfor ticken. Første vellykkede svar bekrefter at porten er åpnet. Senere callbacks gir grupper av datagrammer til kit.udp_messages. Ikke tilgjengelig ved opptak eller avspilling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `address` | `str` | En lokal IP-adresse eller localhost og en port fra 1024 til 65535. Med `from` etter et linjeskift kommer hvert datagram med adressen det er fra (siden 1.900). Les dem med kit.udp_messages_from. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Lytteren. Bruk kit.udp_reply for å svare og async_cancel for å lukke den.

## async_wait

Holder serveren igjen til en av pluginens operasjoner har et resultat eller en av dens socketer en melding, eller til `timeout_ms` er over. Kode skrevet for Paper gjør dette når den spør nettet eller en database på hovedtråden. `async_result` gir deretter resultatet, og callbacken kalles ikke for det. Det neste kallet gir det neste. Tiden teller ikke mot pluginens budsjetter. I en tick kan en plugin vente like lenge som `hold_tick` lar den bruke på en tick, 5 sekunder, og alle plugins til sammen 15 med filene og chunkene sine, mindre når `crash-hang-seconds` eller `max-tick-time` er under 25 sekunder. Mens serveren starter, før den første ticken, har en plugin ett minutt. En native plugin får `unsupported`. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `timeout_ms` | `u32` | Det lengste den skal vente, i millisekunder. |

Resultat: [`layout:AsyncWait`](types.md#asyncwait). Hva som kom, og hvor lang tid det tok.

## async_tcp_listen

Lytter etter TCP-tilkoblinger. Det første resultatet sier at porten er åpen, med `address` og `port`, eller hvorfor den ikke er det. Hver tilkobling som kommer, er et resultat med `connection`, en egen operasjon med samme callback, og `address` og `port` den kommer fra. Det den sender, og at den tar slutt, er resultater av den operasjonen, som for en TCP-socket. Avbrytes lytteren, lukkes porten, mens tilkoblingene forblir åpne. `denied` for en adresse operatørens `listen` ikke tillater, og ved opptak eller avspilling. Serveren logger hver port en plugin åpner.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `address` | `str` | `vert:port`, med en av maskinens IP-adresser, `localhost`, eller `*` for alle adresser. Port 0 er en systemet velger. En under 1024 krever operatørens `listen`. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Lytteren. `async_cancel` lukker porten.

## between_ask

Ber om et `between`-kall så snart serveren har tid mellom to tick. Å be igjen før det kommer, endrer ingenting. Returnerer `unsupported` til en plugin uten `between_ticks = true` i `plugin.toml`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Returnerer 0 når kallet lykkes.

## between_left

Hvor mye lenger `between`-kallet kan vare, slik det står i inndataloggen. En plugin med mer å gjøre enn det er plass til, ser på dette mellom stegene sine og ber så om et nytt kall. Det den bruker utover dette, trekkes fra de senere kallene. I et tick sier det hvor lenge pluginen kan fortsette med arbeid som like gjerne kan vente til tiden mellom tickene: alle plugins har til sammen 5 ms til det i hvert tick. Før det første ticket, og mens pluginen lastes, lastes på nytt eller avsluttes, er det i stedet opptil 10 sekunder. I et tick som har vart i ett sekund, er det 0.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Returnerer antallet. Tiden som er igjen, i mikrosekunder.

## async_hash

Hasher et passord utenfor ticken, siden det å lagre og sjekke et skal ta tid: med Argon2, BCrypt eller PBKDF2. Noen få hasher kjører samtidig, med 256 MiB minne til sammen, og de andre venter på tur. `bad_argument` for en forespørsel som ikke kan leses, eller som ber om mer enn én hash får koste. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) starte en. En behandler av `player_login` kan også gjøre det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound: `algorithm`, én av `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` og `pbkdf2_sha512`, `password` og `salt`, bytearrayer, `rounds`, hvor mange ganger, og `length`, hvor mange byte som skal gis, 32 når den utelates. Argon2 har også `memory` i KiB, 65536 når den utelates, `lanes`, 1 når den utelates, og bytearrayene `secret` og `data`. |
| `callback` | `u32` | Callbacknummeret pluginens `on_call` får når den er ferdig. `async_result` har da hashens byte i `data`. |

Resultat: [`handle:async_op`](README.md#handles). Operasjonen.

## async_start_tls

Fortsetter med TLS over en åpen TCP-socket, for en protokoll som begynner ukryptert og så bytter, når pluginen har lest serverens svar på det. Socketen beholder handlen sin. Det neste resultatet sier at den er åpen igjen, med det som ble avtalt, som for en socket av typen `tls`, eller hvorfor ikke, og da er socketen lukket: den går aldri tilbake til ukryptert. Fram til det resultatet gir `async_send` `pending` og sender ingenting. Det som ble sendt før, går først. `conflict` så lenge pluginen ikke har fått noe serveren har sendt, `pending` før socketen er åpen, `bad_handle` for alt annet enn en TCP-tilkobling pluginen åpnet, og `bad_argument` for en vert som ikke kan være en. Sier serveren mer før håndtrykket, avvises det, siden det kom ukryptert, og socketen lukkes. I net-konteksten kan bare en behandler av `player_login` kalle den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `server` | `str` | Hvem serverens sertifikat må gjelde for: navnet pluginen koblet til, uten porten. Sertifikater i PEM etter et linjeskift stoles på i stedet for systemets. |
| `own_check` | `bool` | Om pluginen klarer seg uten Calcites kontroll av det sertifikatet, fordi den kontrollerer det selv eller godtar et hvilket som helst. Det gjelder bare for en server på denne maskinen eller på en privat adresse, etter hvor socketen faktisk er koblet til. Da er `checked` i resultatet 0, med IP-adressen i `address`. Alle andre steder kontrolleres det uansett. |

Returnerer 0 når kallet lykkes.
