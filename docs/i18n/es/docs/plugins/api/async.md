---
title: Async I/O
description: The calcite_v1 functions in the async group.
---

# Async I/O

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Off-tick I/O whose completions enter the tick as recorded inputs, so `--replay` reproduces them without the outside world (D21).

## async_http

Starts an HTTP or HTTPS request off the tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global | `net_http` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `request` | `bytes` | An NBT compound: `method`, `url`, `headers` and `body`. |
| `callback` | `u32` | The callback number the plugin's `on_call` gets on completion. |

Resultado: [`handle:async_op`](README.md#handles). The operation.

## async_file

Starts a file operation under `plugins/<id>/files/`, off the tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global | `files` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | What to do. |
| `path` | `str` | A path relative to `plugins/<id>/files/`, which can't leave it. |
| `data` | `bytes` | What to write or append, or empty. |
| `callback` | `u32` | The callback number. |

Resultado: [`handle:async_op`](README.md#handles). The operation.

## async_sql

Runs a statement on the plugin's own SQLite database, off the tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global | `sqlite` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `sql` | `str` | The statement, with `?` parameters. |
| `params` | `bytes` | An NBT list of the parameters. |
| `callback` | `u32` | The callback number. |

Resultado: [`handle:async_op`](README.md#handles). The operation.

## async_socket

Opens a socket off the tick. Each message it receives completes the operation again.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global | `sockets` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | TCP, UDP or WebSocket. |
| `address` | `str` | `host:port`, or a `ws://` or `wss://` URL. |
| `callback` | `u32` | The callback number. |

Resultado: [`handle:async_op`](README.md#handles). The socket.

## async_send

Sends bytes on an open socket.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | The socket. |
| `data` | `bytes` | The bytes. |

Devuelve 0 si la operación se completa correctamente.

## async_result

The result of a completed operation, as recorded in the input log. Gives `pending` before it completes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | The operation. |

Resultado: `bytes`. An NBT compound: `ok`, then `status`, `headers` and `body` for HTTP, `data` for files and sockets, `rows` for SQL, or `error`.

## async_cancel

Cancels an operation, or closes a socket.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | The operation. |

Devuelve 0 si la operación se completa correctamente.
