---
title: Asynkron I/O
description: Send HTTP-forespørsler, les og skriv filer, søk i SQLite, og åpne sockets uten å holde igjen ticken.
---

# Asynkron I/O

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

I/O utenfor ticken. Resultatene tas opp som inndata til ticken, slik at `--replay` kan gjenskape dem uten kontakt med omverdenen (D21).

## async_http

Starter en HTTP- eller HTTPS-forespørsel utenfor ticken. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) gjøre dette.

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

Kjører en SQL-setning på pluginens egen SQLite-database utenfor ticken. I net-konteksten kan bare innloggingscallbacken til autentiseringsleverandøren og login-`frame`-kall fra en oversetter-plugin (unntatt `closed` og `accepted`) gjøre dette.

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

Åpner en socket utenfor ticken. Operasjonen fullføres på nytt for hver melding socketen mottar.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP eller WebSocket. |
| `address` | `str` | `host:port` eller en adresse som begynner med `ws://` eller `wss://`. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Socketen.

## async_send

Sender byte gjennom en åpen socket.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `data` | `bytes` | Bytene. |

Returnerer 0 når kallet lykkes.

## async_result

Resultatet av en fullført operasjon slik det er registrert i inndataloggen. Gir `pending` mens operasjonen pågår.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, server, live | ingen | `async_io` | versjonsuavhengig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Operasjonen. |

Resultat: `bytes`. En NBT-compound med `ok` og deretter `status`, `headers` og `body` for HTTP, `data` for filer og sockets, `rows` for SQL eller `error` ved feil.

## async_cancel

Avbryter en operasjon eller lukker en socket.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, server, live | ingen | `async_io` | versjonsuavhengig |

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
| `address` | `str` | En lokal IP-adresse eller localhost og en port fra 1024 til 65535. |
| `callback` | `u32` | Callbacknummeret. |

Resultat: [`handle:async_op`](README.md#handles). Lytteren. Bruk kit.udp_reply for å svare og async_cancel for å lukke den.
