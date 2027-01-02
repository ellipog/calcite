---
title: E/S asíncrona
description: Solicitudes HTTP, archivos, SQLite y sockets fuera del tick, con los resultados grabados para la reproducción.
---

# E/S asíncrona

Al inicio de cada tick de juego, el servidor recoge las operaciones completadas y llama a `@io` por orden de identificador antes de `tick_start`. Activa `record-inputs` para reproducir los resultados.

Solicita la capacidad `files` (`CAP_FILES`) que exige la ABI con `capabilities = ["files"]` en `plugin.toml`. Escribe `hello` en `plugins/notes/files/note.txt`. Las rutas son relativas a `plugins/<id>/files/`. La lectura no envía datos, por eso se pasa `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Solicitud y resultado {#submission-and-completion}

`refresh` solicita una lectura cada 1200 ticks. Si falta la capacidad o la ruta no es válida (por ejemplo, `../note.txt`), `try` propaga un `AbiError` de inmediato. Si se rechaza la solicitud, no se llama al callback.

Si se acepta, recibes un `AsyncOp`, no los bytes. `@io` genera `Loaded.callback()` a partir de `loaded`. Incluye ambos componentes en `Notes`. Aquí las dos funciones usan `GlobalCtx`. Para una solicitud regional, usa `RegionCtx` en el callback. Las solicitudes regionales esperan en la cola hasta la barrera de sincronización.

Otro hilo lee el archivo fuera del hilo del tick. Al terminar, comprueba `r.ok` antes de usar `r.data`. Si el archivo no existe o supera los 16 MiB, `r.ok == false` y `r.error` indica el motivo. Un archivo vacío puede leerse correctamente.

El callback regional sigue la sesión del jugador que inició la solicitud. Si el jugador se desconecta, el callback recibe el resultado, pero pierde el acceso local a los jugadores.

Para cancelar, conserva el identificador y llama a `try kit.cancel_io(ctx, op)` desde el mismo plugin. Cuando la cancelación surte efecto, el host descarta los resultados que lleguen después. No deshace el trabajo ya realizado. El identificador de una lectura completada caduca en la siguiente recogida de resultados.

## Las llamadas {#the-calls}

Cada llamada que inicia un trabajo recibe un número de callback, como `Loaded.callback()`, y devuelve un `AsyncOp` al momento. El resultado vuelve como una llamada a ese manejador `@io` al inicio de un tick posterior, como un compuesto NBT: `ok` y después `status`, `headers` y `body` para HTTP, `data` para archivos y mensajes de socket, `rows` para SQL, o `error` cuando `ok` es false. `IoResult` lo lee, con el cuerpo en `data`. Los resultados que llegan en un tick sin tiempo para el plugin esperan al tick siguiente y van antes que los más nuevos. De los sockets pueden esperar hasta 1.024 mensajes y 8 MiB en el servidor. A partir de ahí se descartan, y el registro lo indica. La tabla indica la función de `kit` que envuelve cada llamada.

Solo la instancia global puede iniciar `async_udp_listen` y `async_tcp_listen`. Las demás funciones se pueden usar tanto en una región como en la instancia global. Iniciar una falla con `missing_capability` sin su capacidad, y con `denied` mientras el plugin tiene 256 operaciones en curso. Con `require-trusted-plugins=true`, `files` y `sqlite` se siguen concediendo al solicitarlas, pero `net_http`, `sockets`, `udp_listen` y `tcp_listen` requieren que el operador las conceda en `plugins/capabilities.toml`.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `async_http(request, callback)` | Envía una solicitud HTTP o HTTPS: un compuesto NBT con `method` (`GET` si se omite), `url`, `headers`, cada uno un compuesto con `name` y `value`, y `body`. `kit.http` lo construye a partir de un `Request`. `redirects`, 10 si se omite, es el máximo que sigue, y con 0 la respuesta es la propia redirección. La solicitud tiene 30 segundos, o `timeout_ms` si es menos, y un cuerpo de respuesta de más de 16 MiB falla. Requiere `net_http`. | `bad_argument` para una URL que no es `http://` ni `https://` o que tiene un espacio, un `CONNECT`, un cuerpo en un `GET` o `HEAD`, o una cabecera `Host`, `Content-Length`, `Transfer-Encoding` o `Connection`, que fija el host. |
| `async_file(op, path, data, callback)` | Lee, escribe, añade al final, elimina o lista (`FileOp`) una ruta dentro de `plugins/<id>/files/`. Una escritura reemplaza el archivo entero. Una escritura o un añadido crea las carpetas que necesita. Un listado da los nombres, ordenados, uno por línea. `entries` también da una línea por cada uno, con su tamaño en bytes, o -1 para una carpeta, y su última modificación, en milisegundos desde 1970, antes del nombre: `1532 1766390400000 house.nbt`. Omite los enlaces. `kit.file` la envuelve. Requiere `files`. | `bad_argument` para una operación desconocida o datos de más de 16 MiB. `denied` para una ruta vacía, absoluta o de más de 512 bytes, o que tiene una parte vacía, una parte que termina en `.` o en un espacio, una parte `.` o `..`, un nombre de dispositivo de Windows como `NUL`, un carácter NUL, una `\` o un `:`. Una ruta que pasa por un enlace simbólico falla en el resultado. También una que contiene un nombre formado por `.calcite-write-` y 32 dígitos hexadecimales en minúscula: el servidor escribe primero en un archivo así, y un listado lo omite. |
| `async_sql(sql, params, callback)` | Ejecuta una sentencia con parámetros `?` en la base de datos propia del plugin, `plugins/<id>/plugin.sqlite`. `params` es una lista NBT de compuestos que contienen uno de `int`, `real`, `text` o `blob`, o nada para null. Unos bytes vacíos o una etiqueta de fin NBT significan que no hay parámetros. `rows` contiene los mismos compuestos, y `last_insert_id` el ID de la última fila insertada. `kit.sql` recibe valores `SqlValue`. Requiere `sqlite`. | `bad_argument` para una sentencia vacía, una de más de 1 MiB, `params` de más de 16 MiB, o más de 1.024 parámetros. `bad_layout` cuando `params` no está vacío ni es una lista NBT o una etiqueta de fin. |
| `async_hash(request, callback)` | Calcula el hash de una contraseña con Argon2, BCrypt o PBKDF2: un compound NBT de `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256`...), `password`, `salt`, `rounds` y `length`, y para Argon2 `memory` en KiB, `lanes`, `secret` y `data`. Los bytes llegan en `data`. `rounds` son las pasadas de Argon2, las iteraciones de PBKDF2 y, en BCrypt, 2 elevado a su coste. BCrypt da 24 bytes, de los que un hash guardado conserva 23. Se ejecutan 4 a la vez como máximo, con 256 MiB entre todos, y los demás esperan. Esperar uno con `async_wait` detiene el servidor hasta que termina. No necesita ninguna capacidad. | `bad_argument` para una petición que no se puede leer, una sal de menos de 8 bytes con Argon2 o que no sea de 16 con BCrypt, más de 256 MiB, 16 carriles o 8 GiB en todas las pasadas, un coste de BCrypt mayor que 18 o más de 10 millones de iteraciones. |
| `async_socket(kind, address, callback)` | Abre una conexión TCP, UDP, TLS o WebSocket (`kit.Socket`) a `host:port`, o a una URL `ws://` o `wss://`. Cada mensaje que recibe vuelve a completar la operación: los datos TCP en trozos de hasta 16 MiB, cada datagrama UDP de la dirección a la que se abrió, y cada mensaje WebSocket entero. Un mensaje WebSocket de más de 16 MiB termina el socket con un fallo. Un socket TCP también se completa una vez cuando se conecta, sin datos pero con `address`, la dirección IP a la que se conectó. Un socket TLS es uno TCP cifrado, y siempre se comprueban el certificado del servidor, su nombre y sus fechas. Su primer resultado tiene `version`, `cipher` y `certificates`, los del servidor en DER. Para confiar en certificados propios en lugar de los del sistema, ponlos en PEM tras un salto de línea en la dirección. Cuando se cierra o falla, su último resultado tiene `ok` false. `kit.socket` la envuelve. Requiere `sockets`. | `bad_argument` para una dirección que no se puede analizar, o un host UDP que no es una dirección IP ni `localhost`. |
| `async_udp_listen(address, callback)` | Escucha datagramas UDP, desde un callback global en un servidor en vivo. Requiere `udp_listen`. El primer éxito confirma la apertura. Lee los demás lotes con `kit.udp_messages` y responde con `kit.udp_reply`. Para saber de qué dirección viene cada datagrama, pon `from` tras un salto de línea en `address` y lee los lotes con `kit.udp_messages_from`. Un remitente puede falsear esa dirección. Un par caduca tras unas 1200 recogidas sin datagramas. Autentica a los jugadores por separado. Cada receptor guarda hasta 1024 pares recientes. Un datagrama admite hasta 4096 bytes. Cada recogida admite hasta 256 mensajes y 262144 bytes, incluidos 10 bytes por mensaje. Los datagramas sobrantes se descartan sin llamar al callback. | `denied` al grabar o reproducir, o al pasar de 4 receptores en un plugin. `bad_argument` si no se usa una IP local o `localhost` y un puerto de 1024 a 65535. |
| `async_tcp_listen(address, callback)` | Escucha conexiones TCP, desde un callback global en un servidor en vivo. Requiere `tcp_listen`, y una dirección que el operador [permita](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` es `host:puerto`, con `*` para todas las direcciones de la máquina y el puerto 0 para uno que elija el sistema. El primer resultado dice que el puerto está abierto, con su `address` y su `port`. Cada conexión que llega completa de nuevo la escucha con `connection`, un `AsyncOp` propio con el mismo callback, y los `address` y `port` de los que viene. Lo que envía y su final son resultados de esa operación, como los de un socket TCP. Un plugin puede tener 128 abiertas, y las demás esperan. Cancelar la escucha cierra el puerto, y sus conexiones siguen abiertas. Una [recarga](reloading.md) pasa el puerto a la nueva versión sin cerrarlo. | `denied` para una dirección que el operador no permite, y al grabar o reproducir. `bad_argument` si la dirección no es una dirección IP, `localhost` o `*` con un puerto. Un puerto ocupado falla en el resultado, y también un quinto. |
| `async_send(op, data)` | Envía bytes por un socket abierto. `kit.send_bytes` la envuelve. | `bad_handle` para una operación que no es un socket abierto. `stale_handle` cuando ya no existe. `not_found` para la operación de otro plugin. `bad_argument` en un receptor UDP para datos que no son una respuesta que `kit.udp_reply` podría haber escrito. `denied` mientras queden 2 MiB por enviar en una conexión que llegó a una escucha TCP: envía el resto en un tick posterior. |
| `async_start_tls(op, server, own_check)` | Continúa con TLS sobre una conexión TCP que el plugin tiene abierta, para un protocolo que empieza sin cifrar y luego cambia, como el de MySQL o `STARTTLS` en el correo. Llámala cuando ya se haya leído la respuesta del servidor al cambio. El socket conserva su handle, y su siguiente resultado dice que vuelve a estar abierto, con `version`, `cipher`, `certificates` y `checked`, o por qué no, y entonces queda cerrado. Nunca vuelve a ir sin cifrar. `server` es el nombre para el que debe ser el certificado, seguido, tras un salto de línea, de los certificados en los que confiar en lugar de los del sistema. `own_check` dice que el plugin prescinde de la comprobación de Calcite, porque comprueba el certificado él mismo o acepta cualquiera. Solo vale para un servidor en la misma máquina o en una dirección privada, según adónde esté conectado realmente el socket. Entonces `checked` es 0 y `address` dice dónde está. Necesita `sockets`. | `pending` antes de que el socket esté abierto, y mientras ya está en camino: `async_send` también lo devuelve entonces, y no envía nada. `conflict` mientras el plugin no haya recibido algo que el servidor envió. `bad_handle` para todo lo que no sea una conexión TCP abierta por el plugin. `bad_argument` para un host que no puede serlo, o certificados que no se pueden leer. Si el servidor dice algo más antes del handshake, la conexión falla, porque llegó sin cifrar. |
| `async_result(op)` | El resultado que grabó el registro de entradas. `@io` lo lee por ti. El de una operación única dura hasta la siguiente recogida, y el de un socket hasta su siguiente mensaje. `kit.result` la envuelve. | `pending` antes de que se complete. `stale_handle` cuando ya no existe. `not_found` para la operación de otro plugin. |
| `async_cancel(op)` | Cancela una operación o cierra un socket. Un resultado que llega después se descarta. `kit.cancel_io` la envuelve. | `stale_handle` cuando ya no existe. `not_found` para la operación de otro plugin. |
| `async_wait(timeout_ms)` | Detiene el servidor hasta que una de las operaciones del plugin tiene un resultado o uno de sus sockets un mensaje, o hasta que se acaba el tiempo, y dice cuál. Después lo lee `async_result`, hasta que el plugin vuelve a esperar o hasta la siguiente recogida. No se llama a `@io` por él. Un resultado de otro plugin se queda para la recogida. Solo pueden esperar la instancia global de un plugin WebAssembly, las llamadas que alcanzan todo el servidor y los manejadores de `"player_login"`. Necesita [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), que limita cuánto. | `unsupported` en un plugin nativo. Que se acabe el tiempo no es un fallo: lo dice `end`. |
| `between_ask()` | Pide una llamada a `@on_between` en cuanto haya tiempo [entre dos ticks](#between-two-ticks). Pedirla otra vez antes de que llegue no cambia nada. | `unsupported` sin `between_ticks = true` en `plugin.toml`. |
| `between_left()` | Cuántos microsegundos puede durar todavía el turno entre dos ticks. En un tick, cuánto puede seguir el plugin con [trabajo que puede esperar](#work-that-can-wait). | |

Todos los plugins comparten el hilo que ejecuta las sentencias, así que cada una puede usar 500 ms de tiempo de CPU y tardar 5 segundos en total. La que supera cualquiera de los dos límites falla con `interrupted`. Dentro de una transacción, envía después `ROLLBACK`. Si SQLite ya la ha revertido, falla sin causar ningún daño.

La base de datos de un plugin está limitada a su archivo, así que `ATTACH`, `VACUUM` y los pragmas fallan. Solo se acepta `PRAGMA journal_mode = WAL`, enviado solo y sin parámetros. Da a la base de datos un registro de escritura anticipada (WAL), que hace mucho más rápidas las escrituras pequeñas, y responde con una fila, `wal`. El archivo conserva el registro a partir de entonces, así que basta con pedirlo una vez. Pedirlo de nuevo no hace daño, y un plugin no puede desactivarlo. A cambio, un corte de luz puede hacer que se pierdan las últimas escrituras, aunque no daña la base de datos. La sentencia falla dentro de una transacción y mientras otro programa usa el archivo, y entonces la base de datos sigue como estaba. Un servidor más antiguo siempre la rechaza.

Con el registro, las escrituras más recientes están en `plugin.sqlite-wal` hasta que SQLite las pasa a `plugin.sqlite`. Tras una transacción grande, el registro conserva ese tamaño hasta que el plugin se descarga o el servidor se detiene. Detén el servidor antes de copiar la base de datos a mano o de abrirla con otro programa. Las copias de los dos archivos hechas en momentos distintos no encajan entre sí, y otro programa puede quitar el registro mientras el servidor aún escribe en él. Tras un cierre inesperado, el registro puede contener las últimas escrituras, así que copia los dos archivos.

`async_send`, `async_result` y `async_cancel` dan estos errores al momento, también en una región, y las tres dan `bad_handle` para un handle que no es de una operación. Lo que pide una región ocurre en la barrera, pero las llamadas del plugin lo ven antes: la propia llamada, y todas las posteriores una vez que termina bien. Una operación iniciada en este tick está en `pending`, un socket abierto en este tick acepta envíos y una operación cancelada da `stale_handle`. Si un socket ya se ha cerrado al llegar a la barrera, los envíos que lo esperaban se descartan y el servidor registra una advertencia.

## Entre dos ticks {#between-two-ticks}

Normalmente un resultado espera al inicio del siguiente tick, así que diez preguntas que necesitan cada una la respuesta de la anterior tardan diez ticks. Con `between_ticks = true` en su `plugin.toml`, un plugin recibe resultados también entre dos ticks, en cuanto llegan, y lo que pide entonces sale enseguida.

Después de sus funciones `@io`, el servidor llama a la función `@on_between` del plugin, `fn name(ctx: GlobalCtx)`, si la tiene. El plugin también puede pedir esa llamada con `between_ask`.

- Un turno, es decir, las funciones `@io` y `@on_between` juntas, puede durar 10 ms, y `between_left` dice cuánto queda. Todos los plugins juntos tienen 30 ms entre dos ticks. Lo que un turno tarda de más se descuenta de los siguientes.
- El servidor atiende los paquetes de los jugadores entre dos turnos, así que el mundo puede haber cambiado desde el último. Las tareas, los datagramas para un receptor UDP y una conexión a un puerto TCP que no tiene otra abierta siguen llegando con el tick.
- Un servidor cuyos ticks duran sus 50 ms completos no tiene tiempo entre ellos. Los resultados llegan entonces al inicio del siguiente tick, como sin la clave.

### Trabajo que puede esperar {#work-that-can-wait}

Un plugin con mucho que calcular puede hacerlo por pasos y mirar `between_left` después de cada uno. Entre dos ticks es lo que queda del turno. En un tick es lo que queda de los 5 ms que todos los plugins juntos tienen para ese trabajo, así que avanza un poco incluso en un servidor sin tiempo entre ticks. Con 0, el plugin deja el resto para más tarde y pide un turno con `between_ask`. Antes del primer tick, y mientras el plugin se carga, se recarga o se cierra, son hasta 10 segundos. En un tick que ya dura un segundo es 0.

## Grabación y reproducción {#recording-and-replay}

Mientras haya operaciones en curso, en cada recogida (`ServiceHost.cut`) el `Link` que graba guarda un lote `PLUGIN_IO`, aunque esté vacío. Las entradas se ordenan por identificador de operación e incluyen ese identificador, el resultado codificado y una marca de fin. La reproducción asocia las mismas operaciones por identificador y devuelve cada lote en la misma recogida sin volver a leer el archivo.

Mantén las grabaciones en privado. Pueden contener el archivo completo y mensajes de error, aunque el plugin solo escriba el número de bytes en el registro.

Referencia (en inglés): [async](../../../../../docs/plugins/api/async.md).
