---
title: Asynkron I/O
description: Skicka HTTP-förfrågningar, läs och skriv filer, fråga SQLite och öppna sockets utan att hålla upp ticken.
---

# Asynkron I/O

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

I/O utanför ticken vars slutföranden kommer in i ticken som inspelade indata, så att `--replay` återskapar dem utan omvärlden (D21).

## async_http

Startar en HTTP- eller HTTPS-förfrågan utanför ticken. I nätomfånget får bara autentiseringsleverantörens inloggningsåteranrop och en översättarplugins `frame`-anrop under inloggningen (utom `closed` och `accepted`) starta en.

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

Kör en sats på pluginens egen SQLite-databas, utanför ticken. I nätomfånget får bara autentiseringsleverantörens inloggningsåteranrop och en översättarplugins `frame`-anrop under inloggningen (utom `closed` och `accepted`) starta en.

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

Öppnar en socket utanför ticken. Varje meddelande den tar emot slutför åtgärden igen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP eller WebSocket. |
| `address` | `str` | `host:port`, eller en URL med `ws://` eller `wss://`. |
| `callback` | `u32` | Återanropets nummer. |

Resultat: [`handle:async_op`](README.md#handles). Socketen.

## async_send

Skickar byte på en öppen socket.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Socketen. |
| `data` | `bytes` | Bytena. |

Returnerar 0 vid framgång.

## async_result

Resultatet av en slutförd åtgärd, som det spelats in i indataloggen. Ger `pending` innan den är klar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, server, live | ingen | `async_io` | versionstålig |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | Åtgärden. |

Resultat: `bytes`. En NBT-compound: `ok`, sedan `status`, `headers` och `body` för HTTP, `data` för filer och socketar, `rows` för SQL, eller `error`.

## async_cancel

Avbryter en åtgärd, eller stänger en socket.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, server, live | ingen | `async_io` | versionstålig |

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
| `address` | `str` | En lokal IP-adress eller `localhost` och en port från 1024 till 65535. |
| `callback` | `u32` | Återanropsnumret. |

Resultat: [`handle:async_op`](README.md#handles). Lyssnaren. Använd `kit.udp_reply` för att skicka och `async_cancel` för att stänga den.
