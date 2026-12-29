---
title: Asynkron I/O
description: Skicka HTTP-förfrågningar, läs och skriv filer, fråga SQLite och öppna sockets utan att hålla upp ticken.
---

# Asynkron I/O

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

I/O utanför ticken vars slutföranden kommer in i ticken som inspelade indata, så att `--replay` återskapar dem utan omvärlden (D21).

## async_http

Startar en HTTP- eller HTTPS-förfrågan utanför ticken. I nätomfånget får bara autentiseringsleverantörens inloggningsåteranrop och en översättarplugins `frame`-anrop under inloggningen (utom `closed` och `accepted`) starta en. En hanterare av `player_login` får också göra det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound: `method`, `url`, `headers` och `body`. |
| `callback` | `u32` | Återanropets nummer som pluginens `on_call` får när den är klar. |

Resultat: [`handle:async_op`](README.md#handles). Åtgärden.

## async_file

Startar en filåtgärd under `plugins/<id>/files/`, utanför ticken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | Vad som ska göras. |
| `path` | `str` | En sökväg relativt `plugins/<id>/files/`, som inte kan lämna den. |
| `data` | `bytes` | Det som ska skrivas eller läggas till, eller tomt. |
| `callback` | `u32` | Återanropets nummer. |

Resultat: [`handle:async_op`](README.md#handles). Åtgärden.

## async_sql

Kör en sats på pluginens egen SQLite-databas, utanför ticken. I nätomfånget får bara autentiseringsleverantörens inloggningsåteranrop och en översättarplugins `frame`-anrop under inloggningen (utom `closed` och `accepted`) starta en. En hanterare av `player_login` får också göra det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `sql` | `str` | Satsen, med `?`-parametrar. |
| `params` | `bytes` | En NBT-lista med parametrarna. |
| `callback` | `u32` | Återanropets nummer. |

Resultat: [`handle:async_op`](README.md#handles). Åtgärden.

## async_socket

Öppnar en socket utanför ticken. Varje meddelande den tar emot slutför åtgärden igen. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP, WebSocket eller TLS. |
| `address` | `str` | `host:port`, eller en URL med `ws://` eller `wss://`. |
| `callback` | `u32` | Återanropets nummer. |

Resultat: [`handle:async_op`](README.md#handles). Socketen.

## async_send

Skickar byte på en öppen socket. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `data` | `bytes` | Bytena. |

Returnerar 0 vid framgång.

## async_result

Resultatet av en slutförd åtgärd, som det spelats in i indataloggen. Ger `pending` innan den är klar. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Åtgärden. |

Resultat: `bytes`. En NBT-compound: `ok`, sedan `status`, `headers` och `body` för HTTP, `data` för filer och socketar, `rows` för SQL, eller `error`.

## async_cancel

Avbryter en åtgärd, eller stänger en socket. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Åtgärden. |

Returnerar 0 vid framgång.

## async_udp_listen

Lyssnar utanför ticken. Den första framgången bekräftar bindningen. Senare återanrop bär omgångar av datagram för `kit.udp_messages`. Inte tillgänglig under inspelning eller uppspelning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `address` | `str` | En lokal IP-adress eller `localhost` och en port från 1024 till 65535. Med `from` efter en radbrytning kommer varje datagram med adressen det är från (sedan 1.900). Läs dem med kit.udp_messages_from. |
| `callback` | `u32` | Återanropsnumret. |

Resultat: [`handle:async_op`](README.md#handles). Lyssnaren. Använd `kit.udp_reply` för att skicka och `async_cancel` för att stänga den.

## async_wait

Håller upp servern tills en av pluginens åtgärder har ett resultat eller en av dess socketar ett meddelande, eller tills `timeout_ms` har gått. Kod skriven för Paper gör detta när den frågar webben eller en databas på huvudtråden. `async_result` ger sedan resultatet, och callbacken anropas inte för det. Nästa anrop ger nästa. Tiden räknas inte mot pluginens budgetar. I en tick kan en plugin vänta så länge som `hold_tick` låter den ta på sig, 5 sekunder, och alla plugins tillsammans 15 med sina filer och chunkar, mindre när `crash-hang-seconds` eller `max-tick-time` är under 25 sekunder. Medan servern startar, före den första ticken, har en plugin en minut. En native plugin får `unsupported`. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `timeout_ms` | `u32` | Det längsta den ska vänta, i millisekunder. |

Resultat: [`layout:AsyncWait`](types.md#asyncwait). Vad som kom, och hur lång tid det tog.

## async_tcp_listen

Lyssnar efter TCP-anslutningar. Det första resultatet säger att porten är öppen, med `address` och `port`, eller varför den inte är det. Varje anslutning som kommer är ett resultat med `connection`, en egen operation med samma återanrop, och `address` och `port` den kommer från. Det den skickar och dess slut är resultat av den operationen, som för en TCP-socket. Avbryts lyssnaren stängs porten, medan anslutningarna förblir öppna. `denied` för en adress som operatörens `listen` inte tillåter, och under inspelning eller uppspelning. Servern loggar varje port en plugin öppnar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `address` | `str` | `värd:port`, med en av maskinens IP-adresser, `localhost`, eller `*` för alla adresser. Port 0 är en som systemet väljer. En under 1024 kräver operatörens `listen`. |
| `callback` | `u32` | Återanropsnumret. |

Resultat: [`handle:async_op`](README.md#handles). Lyssnaren. `async_cancel` stänger porten.

## between_ask

Ber om ett `between`-anrop så snart servern har tid mellan två tick. Att be igen innan det kommer ändrar ingenting. Ger `unsupported` till en plugin utan `between_ticks = true` i sin `plugin.toml`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Returnerar 0 vid framgång.

## between_left

Hur mycket längre `between`-anropet får hålla på, så som det står i indataloggen. En plugin som har mer att göra än vad som får plats tittar på detta mellan sina steg och ber sedan om ett nytt anrop. Det den tar utöver detta dras av från dess senare anrop. I en tick säger det hur länge pluginen får hålla på med arbete som lika gärna kan vänta till tiden mellan tickarna: alla pluginer har tillsammans 5 ms för det i varje tick. Före den första ticken, och medan pluginen laddas, laddas om eller avslutas, är det i stället upp till 10 sekunder. I en tick som har pågått i en sekund är det 0.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Returnerar antalet. Tiden som är kvar, i mikrosekunder.

## async_hash

Hashar ett lösenord utanför ticken, eftersom det ska ta tid att lagra och kontrollera ett: med Argon2, BCrypt eller PBKDF2. Några få hashar körs samtidigt, med 256 MiB minne tillsammans, och de andra väntar på sin tur. `bad_argument` för en begäran som inte kan läsas eller som ber om mer än en hash får kosta. I nätomfånget får bara autentiseringsleverantörens inloggningsåteranrop och en översättarplugins `frame`-anrop under inloggningen (utom `closed` och `accepted`) starta en. En hanterare av `player_login` får också göra det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `request` | `bytes` | En NBT-compound: `algorithm`, en av `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` och `pbkdf2_sha512`, `password` och `salt`, bytearrayer, `rounds`, hur många gånger, och `length`, hur många byte som ska ges, 32 när den utelämnas. Argon2 har också `memory` i KiB, 65536 när den utelämnas, `lanes`, 1 när den utelämnas, och bytearrayerna `secret` och `data`. |
| `callback` | `u32` | Återanropets nummer, som pluginens `on_call` får när åtgärden är klar. `async_result` har då hashens byte i `data`. |

Resultat: [`handle:async_op`](README.md#handles). Åtgärden.

## async_start_tls

Fortsätter med TLS över en öppen TCP-socket, för ett protokoll som börjar okrypterat och sedan växlar, när pluginen har läst serverns svar på det. Socketen behåller sin handle. Nästa resultat säger att den är öppen igen, med det som avtalades, som för en socket av typen `tls`, eller varför inte, och då är socketen stängd: den går aldrig tillbaka till okrypterat. Fram till det resultatet ger `async_send` `pending` och skickar ingenting. Det som skickades innan går först. `conflict` så länge pluginen inte har fått något som servern har skickat, `pending` innan socketen är öppen, `bad_handle` för allt annat än en TCP-anslutning som pluginen öppnade, och `bad_argument` för en värd som inte kan vara en. Säger servern mer före handskakningen avvisas det, eftersom det kom okrypterat, och socketen stängs. I nätomfånget får bara en hanterare av `player_login` anropa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `server` | `str` | Vem serverns certifikat måste gälla för: namnet pluginen anslöt till, utan porten. Certifikat i PEM efter en radbrytning litas på i stället för systemets. |
| `own_check` | `bool` | Om pluginen klarar sig utan Calcites kontroll av det certifikatet, eftersom den kontrollerar det själv eller godtar vilket som helst. Det gäller bara för en server på den här maskinen eller på en privat adress, efter vart socketen faktiskt är ansluten. Då är `checked` i resultatet 0, med IP-adressen i `address`. På alla andra ställen kontrolleras det ändå. |

Returnerar 0 vid framgång.
