---
title: E/S asíncrona
description: Haz solicitudes HTTP, lee y escribe archivos, consulta SQLite y abre sockets sin retrasar el tick.
---

# E/S asíncrona

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

E/S fuera del tick. Sus resultados entran en el tick como entradas registradas, de modo que `--replay` los reproduce sin depender del exterior (D21).

## async_http

Inicia una solicitud HTTP o HTTPS fuera del tick. En el ámbito net, solo pueden iniciarla el callback de inicio de sesión del proveedor de autenticación y las llamadas `frame` de login de un plugin traductor (salvo `closed` y `accepted`). También puede hacerlo un controlador de `player_login`.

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

Ejecuta una instrucción en la base SQLite del complemento fuera del tick. En el ámbito net, solo pueden iniciarla el callback de inicio de sesión del proveedor de autenticación y las llamadas `frame` de login de un plugin traductor (salvo `closed` y `accepted`). También puede hacerlo un controlador de `player_login`.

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

Abre un socket fuera del tick. Cada mensaje recibido vuelve a completar la operación. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | El protocolo: TCP, UDP, WebSocket o TLS. |
| `address` | `str` | `host:port`, o una URL `ws://` o `wss://`. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). El socket.

## async_send

Envía bytes por un socket abierto. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | El socket. |
| `data` | `bytes` | Los bytes a enviar. |

Devuelve 0 si la operación se completa correctamente.

## async_result

El resultado de una operación completada, tal como consta en el registro de entradas. Antes de completarse, devuelve `pending`. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | La operación. |

Resultado: `bytes`. Un compuesto NBT con `ok` y luego `status`, `headers` y `body` para HTTP, `data` para archivos y sockets, `rows` para SQL o `error`.

## async_cancel

Cancela una operación o cierra un socket. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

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
| `address` | `str` | Una IP local literal o localhost y un puerto de 1024 a 65535. Con `from` tras un salto de línea, cada datagrama llega con la dirección de su remitente (desde 1.900): léelos con kit.udp_messages_from. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). El socket de escucha. Usa kit.udp_reply para responder y async_cancel para cerrarlo.

## async_wait

Detiene el servidor hasta que una de las operaciones del plugin tiene un resultado o uno de sus sockets un mensaje, o hasta que pasa `timeout_ms`. El código escrito para Paper hace esto cuando consulta la web o una base de datos en el hilo principal. Después, `async_result` da el resultado, y no se llama al callback por él. La siguiente llamada da el siguiente. Ese tiempo no cuenta para los presupuestos del plugin. En un tick, un plugin puede esperar tanto como `hold_tick` le deja tardar en uno, 5 segundos, y todos los plugins juntos 15 con sus archivos y chunks, menos si `crash-hang-seconds` o `max-tick-time` equivale a menos de 25 segundos. Mientras el servidor arranca, antes del primer tick, un plugin tiene un minuto. Un plugin nativo recibe `unsupported`. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `timeout_ms` | `u32` | Lo máximo que esperará, en milisegundos. |

Resultado: [`layout:AsyncWait`](types.md#asyncwait). Qué llegó y cuánto tardó.

## async_tcp_listen

Escucha conexiones TCP. El primer resultado dice que el puerto está abierto, con su `address` y su `port`, o por qué no lo está. Cada conexión que llega es un resultado con `connection`, una operación propia con el mismo callback, y los `address` y `port` de los que viene. Lo que envía y su final son resultados de esa operación, como los de un socket TCP. Cancelar la escucha cierra el puerto, y sus conexiones siguen abiertas. `denied` para una dirección que el `listen` del operador no permite, y al grabar o reproducir. El servidor registra cada puerto que abre un plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `address` | `str` | `host:puerto`, con una dirección IP de la máquina, `localhost`, o `*` para todas las direcciones. El puerto 0 es uno que elige el sistema. Uno por debajo de 1024 necesita el `listen` del operador. |
| `callback` | `u32` | El número de callback. |

Resultado: [`handle:async_op`](README.md#handles). La escucha. `async_cancel` cierra el puerto.

## between_ask

Pide una llamada `between` en cuanto el servidor tenga tiempo entre dos ticks. Pedirla otra vez antes de que llegue no cambia nada. Devuelve `unsupported` a un plugin sin `between_ticks = true` en su `plugin.toml`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

Devuelve 0 si la operación se completa correctamente.

## between_left

Cuánto más puede durar la llamada `between`, tal como consta en el registro de entradas. Un plugin con más trabajo del que cabe mira esto entre sus pasos y luego pide otra llamada. Lo que tarde de más se descuenta de sus llamadas posteriores. En un tick dice cuánto más puede seguir el plugin con trabajo que también podría esperar al tiempo entre ticks: todos los plugins juntos tienen 5 ms para eso en cada tick. Antes del primer tick, y mientras el plugin se carga, se recarga o se cierra, son hasta 10 segundos. En un tick que ya dura un segundo es 0.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

Devuelve la cantidad. El tiempo que queda, en microsegundos.

## async_hash

Calcula el hash de una contraseña fuera del tick, ya que guardarla y comprobarla debe tardar: con Argon2, BCrypt o PBKDF2. Se ejecutan unos pocos hashes a la vez, con 256 MiB de memoria entre todos, y los demás esperan su turno. `bad_argument` para una petición que no se puede leer o que pide más de lo que puede costar un hash. En el ámbito net, solo pueden iniciarlo el callback de inicio de sesión del proveedor de autenticación y las llamadas `frame` de login de un plugin traductor (salvo `closed` y `accepted`). También puede hacerlo un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | ninguna | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `request` | `bytes` | Un compound NBT: `algorithm`, uno de `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384` y `pbkdf2_sha512`, `password` y `salt`, arrays de bytes, `rounds`, cuántas veces, y `length`, cuántos bytes dar, 32 si se omite. Argon2 tiene además `memory` en KiB, 65536 si se omite, `lanes`, 1 si se omite, y los arrays de bytes `secret` y `data`. |
| `callback` | `u32` | El número de callback que recibe el `on_call` del plugin al terminar. `async_result` tiene entonces los bytes del hash en `data`. |

Resultado: [`handle:async_op`](README.md#handles). La operación.

## async_start_tls

Continúa con TLS sobre un socket TCP abierto, para un protocolo que empieza sin cifrar y luego cambia, cuando el plugin ya ha leído la respuesta del servidor a ese cambio. El socket conserva su handle. Su siguiente resultado dice que vuelve a estar abierto, con lo acordado, como en un socket de tipo `tls`, o por qué no, y entonces el socket queda cerrado: nunca vuelve a ir sin cifrar. Hasta ese resultado, `async_send` devuelve `pending` y no envía nada. Lo enviado antes sale primero. `conflict` mientras el plugin no haya recibido algo que el servidor envió, `pending` antes de que el socket esté abierto, `bad_handle` para todo lo que no sea una conexión TCP abierta por el plugin, y `bad_argument` para un host que no puede serlo. Si el servidor dice algo más antes del handshake, se rechaza, porque llegó sin cifrar, y el socket se cierra. En el ámbito net, solo puede llamarla un controlador de `player_login`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | El socket. |
| `server` | `str` | Para quién debe ser el certificado del servidor: el nombre al que se conectó el plugin, sin el puerto. Se confía en los certificados en PEM que sigan a un salto de línea, en lugar de los del sistema. |
| `own_check` | `bool` | Si el plugin prescinde de la comprobación de ese certificado por parte de Calcite, porque lo comprueba él mismo o acepta cualquiera. Solo vale para un servidor en esta máquina o en una dirección privada, según adónde esté conectado realmente el socket. En ese caso, `checked` es 0 en el resultado, con la IP en `address`. En cualquier otro lugar se comprueba igualmente. |

Devuelve 0 si la operación se completa correctamente.
