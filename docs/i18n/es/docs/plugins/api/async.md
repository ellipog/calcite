---
title: E/S asíncrona
description: Haz solicitudes HTTP, lee y escribe archivos, consulta SQLite y abre sockets sin retrasar el tick.
---

# E/S asíncrona

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

E/S fuera del tick. Sus resultados entran en el tick como entradas registradas, de modo que `--replay` los reproduce sin depender del exterior (D21).

## async_http

Inicia una solicitud HTTP o HTTPS fuera del tick. En el ámbito net, solo pueden iniciarla el callback de inicio de sesión del proveedor de autenticación y las llamadas `frame` de login de un plugin traductor (salvo `closed` y `accepted`).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `request` | `bytes` | Un compuesto NBT: `method`, `url`, `headers` y `body`. |
| `callback` | `u32` | El número de callback que recibe el `on_call` del plugin al completarse. |

Resultado: [`handle:async_op`](README.md#handles). La operación.

## async_file

Inicia una operación de archivo en `plugins/<id>/files/` fuera del tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | El tipo de operación. |
| `path` | `str` | Una ruta relativa a `plugins/<id>/files/` que no puede salir de ese directorio. |
| `data` | `bytes` | El contenido a escribir o añadir, o un valor vacío. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). La operación.

## async_sql

Ejecuta una instrucción en la base SQLite del complemento fuera del tick. En el ámbito net, solo pueden iniciarla el callback de inicio de sesión del proveedor de autenticación y las llamadas `frame` de login de un plugin traductor (salvo `closed` y `accepted`).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `sql` | `str` | La sentencia con parámetros `?`. |
| `params` | `bytes` | Una lista NBT de los parámetros. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). La operación.

## async_socket

Abre un socket fuera del tick. Cada mensaje recibido vuelve a completar la operación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | El protocolo: TCP, UDP o WebSocket. |
| `address` | `str` | `host:port`, o una URL `ws://` o `wss://`. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). El socket.

## async_send

Envía bytes por un socket abierto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | El socket. |
| `data` | `bytes` | Los bytes a enviar. |

Devuelve 0 si la operación se completa correctamente.

## async_result

El resultado de una operación completada, tal como consta en el registro de entradas. Antes de completarse, devuelve `pending`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | La operación. |

Resultado: `bytes`. Un compuesto NBT con `ok` y luego `status`, `headers` y `body` para HTTP, `data` para archivos y sockets, `rows` para SQL o `error`.

## async_cancel

Cancela una operación o cierra un socket.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | La operación. |

Devuelve 0 si la operación se completa correctamente.

## async_udp_listen

Escucha fuera del tick. El primer resultado correcto confirma la apertura. Las llamadas posteriores entregan lotes para kit.udp_messages. No disponible al grabar o reproducir.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `address` | `str` | Una IP local literal o localhost y un puerto de 1024 a 65535. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). El socket de escucha. Usa kit.udp_reply para responder y async_cancel para cerrarlo.
