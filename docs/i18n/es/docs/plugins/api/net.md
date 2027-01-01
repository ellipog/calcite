---
title: Protocolo y conexiones
description: Lee, modifica y envía paquetes sin procesar, usa canales de datos personalizados y decide quién puede iniciar sesión.
---

# Protocolo y conexiones

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Paquetes sin procesar, saludo inicial, canales de cargas personalizadas, tareas de configuración, reasignación de registros y decisiones de inicio de sesión. Las funciones de paquetes sin procesar se fijan a una versión de protocolo.

## packet_intercept

Intercepta un tipo de paquete enviado o recibido por el cliente. Los paquetes llegan como llamadas `packet` en contexto de red. Devuelve `unsupported` durante el inicio de sesión y `denied` para los paquetes reservados por Calcite.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, solo durante la carga | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | El estado de la conexión. |
| `direction` | [`enum:Direction`](types.md#direction) | La dirección en que viaja. |
| `packet` | `u32` | El ID del paquete en esta versión del protocolo. |
| `priority` | [`enum:Priority`](types.md#priority) | Cuándo se ejecuta el manejador. |

Resultado: [`handle:subscription`](README.md#handles). La suscripción.

## packet_read

El cuerpo del paquete interceptado, sin su longitud ni su ID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. El cuerpo.

## packet_replace

Reemplaza el cuerpo del paquete interceptado. Si lo envía el servidor, devuelve `denied` cuando el cliente responde según las posiciones en las listas del servidor y `bad_argument` para un cuerpo de más de 1 MiB.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `data` | `bytes` | El cuerpo nuevo. |

Devuelve 0 si la operación se completa correctamente.

## packet_cancel

Descarta el paquete interceptado. Devuelve `denied` para el saludo inicial y para paquetes del servidor cuyo contenido Calcite mantiene para la conexión o que requieren una respuesta del cliente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Devuelve 0 si la operación se completa correctamente.

## packet_send

Envía a una conexión un paquete construido por el plugin. En el ámbito del servidor sale en orden con los mensajes, títulos y menús de la misma llamada; desde una región o la instancia global, al empezar el siguiente tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | El estado para el que va el paquete, que debe ser el de la conexión. |
| `packet` | `u32` | El ID del paquete. |
| `data` | `bytes` | El cuerpo. |

Devuelve 0 si la operación se completa correctamente.

## handshake_read

El saludo inicial de la conexión actual tal como lo envió el cliente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. El cuerpo del paquete de saludo inicial.

## handshake_replace

Reemplaza el saludo inicial de la conexión actual antes de que Calcite lo lea, como en el reenvío de un proxy.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `data` | `bytes` | El cuerpo nuevo. |

Devuelve 0 si la operación se completa correctamente.

## channel_register

Registra un canal de cargas personalizadas y lo anuncia en `minecraft:register`. Las cargas llegan como entrada de la invocación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, solo durante la carga | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `channel` | `str` | El ID del canal. |
| `states` | `u32` | Los estados en los que está abierto, un bit por valor de `ProtocolState`. |

Devuelve 0 si la operación se completa correctamente.

## custom_payload_send

Envía una carga personalizada por un canal registrado. En llamadas regionales o globales, el éxito solo indica que se puso en cola. Tras una invocación correcta, la red descarta la carga si la conexión caducó, el estado de protocolo pasó a uno no admitido o el cliente no anunció el canal en el estado de juego.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `channel` | `str` | El ID del canal. |
| `payload` | `bytes` | La carga útil. |

Devuelve 0 si la operación se completa correctamente.

## config_task_register

Registra una tarea que cada conexión ejecuta antes de terminar la configuración, para detectar mods, limitar versiones o sincronizar registros.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, solo durante la carga | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre de la tarea en el espacio de nombres del plugin. |

Resultado: [`handle:config_task`](README.md#handles). La tarea.

## config_task_finish

Finaliza una tarea de configuración de una conexión. Permite continuar la configuración o desconecta al cliente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `task` | [`handle:config_task`](README.md#handles) | La tarea. |
| `accept` | `bool` | Si se permite que el cliente continúe. |
| `reason` | `bytes` | El motivo del rechazo como componente de texto NBT, o un valor vacío. |

Devuelve 0 si la operación se completa correctamente.

## registry_remap

Reasigna los ID de red de un registro para una conexión, cuando los mods del cliente numeran las entradas de otra forma.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `registry` | [`enum:Registry`](types.md#registry) | El registro. |
| `mapping` | `bytes` | Pares `u32` little-endian: primero el ID del servidor y luego el del cliente. |

Devuelve 0 si la operación se completa correctamente.

## auth_complete

Decide un inicio de sesión gestionado por un proveedor de autenticación. En la llamada al proveedor, usa el identificador de conexión. En un callback global posterior, usa el token de inicio de sesión de la llamada al proveedor. La decisión solo se aplica si el callback tiene éxito.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual en el ámbito net o el token de inicio de sesión diferido en el ámbito global. |
| `accept` | `bool` | Si se permite entrar. |
| `profile` | `bytes` | Compuesto NBT sin nombre: `uuid` (cuatro enteros), `name` (cadena) y `properties` (lista de compuestos con las cadenas `name`, `value` y `signature` opcional), o el componente de texto del rechazo en `reason`. |

Devuelve 0 si la operación se completa correctamente.

## packet_intercept_for

Activa o desactiva una interceptación del plugin de paquetes hacia el cliente para una conexión o para todas. Para todas incluye las futuras y borra los ajustes individuales. Al principio está activa para todas. Durante la carga solo se puede configurar para todas, fijando el estado inicial. En una llamada de red afecta a los paquetes enviados tras retornar; en el ámbito del servidor, a lo que se envía después en el orden de la llamada; en los demás casos, a partir del siguiente tick. Devuelve `bad_handle` si la suscripción no es una interceptación saliente del plugin o la clave no es un identificador de conexión, y `stale_handle` si la conexión ya no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Una interceptación de paquetes hacia el cliente que devuelve `packet_intercept`. |
| `connection` | `u64` | El identificador de la conexión, o 0 para todas. |
| `on` | `bool` | Si se interceptan sus paquetes. |

Devuelve 0 si la operación se completa correctamente.

## connection_translate

Reclama la traducción exclusiva de tramas en bruto para la conexión actual durante su llamada de paquete de handshake. Una vez reclamada, cada trama entrante en status, login, configuration y play llega a este plugin como llamada `frame` antes de decodificarla, y cada trama saliente de Calcite pasa por `frame` tras codificarla (incluidos paquetes solo observables y de cambio de estado). Devuelve `denied` en `PRIORITY_OBSERVE`, `wrong_phase` fuera de un handshake, `bad_argument` si el protocolo no es positivo o hay bits de bandera desconocidos, `conflict` si otro plugin ya la reclamó y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual. |
| `client_protocol` | `i32` | La versión de protocolo que habla el cliente (positiva). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Máscara de bits de `TranslateFlag` (0 para traducción estándar). |

Devuelve 0 si la operación se completa correctamente.

## frame_replace

Reemplaza el ID de paquete y el cuerpo del paquete de la llamada `frame` actual. Los reemplazos entrantes se decodifican en Calcite con el nuevo ID; los salientes se envían directos al cliente sin restricciones de solo observación ni tabla de IDs del servidor. Devuelve `wrong_phase` fuera de una llamada `frame` entrante o saliente, `bad_argument` si el ID supera `0x7FFFFFFF` o el cuerpo supera 2 MiB, y `budget_exceeded` al superar el límite de 8 MiB.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `packet` | `u32` | El ID de paquete de reemplazo en red. |
| `data` | `bytes` | El cuerpo del paquete de reemplazo, sin longitud ni ID. |

Devuelve 0 si la operación se completa correctamente.

## frame_emit

Emite una trama en bruto en una conexión reclamada por este plugin con `connection_translate`. Las tramas `clientbound` van directo al cliente en orden de llamada con `connection_set_encryption` y `connection_set_compression`; las `serverbound` entran directo al manejador de paquetes de Calcite sin volver a llamar a `frame`. Desde el ámbito `global`, la trama se aplica en el hilo de red. Devuelve `denied` si este plugin no reclamó la conexión o en `PRIORITY_OBSERVE`, `wrong_phase` en `closed`, llamadas de proveedor de autenticación o `serverbound` en `accepted`, `bad_argument` para una dirección no válida, un ID de paquete superior a `0x7FFFFFFF` o un cuerpo superior a 2 MiB, `stale_handle` si la conexión se cerró y `budget_exceeded` al superar 8 MiB.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión reclamada. |
| `direction` | [`enum:Direction`](types.md#direction) | Si se inyecta hacia el servidor en Calcite o se envía hacia el cliente. |
| `packet` | `u32` | El ID de paquete en red. |
| `data` | `bytes` | El cuerpo del paquete, sin longitud ni ID. |

Devuelve 0 si la operación se completa correctamente.

## connection_state_read

Lee el búfer privado de bytes por conexión de este plugin guardado en `connection`, o devuelve bytes vacíos si no hay estado. El estado está aislado por plugin y se libera automáticamente al cerrar la conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |

Resultado: `bytes`. Los bytes guardados, o vacío si no se ha definido.

## connection_state_write

Guarda el búfer privado de bytes por conexión de este plugin en `connection` (hasta 256 KiB; vacío lo borra). Visible de inmediato para lecturas posteriores en la misma llamada y persiste entre llamadas hasta la desconexión. Devuelve `wrong_phase` en `closed` o llamadas de proveedor de autenticación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `data` | `bytes` | Los bytes a guardar (máximo 256 KiB; vacío lo borra). |

Devuelve 0 si la operación se completa correctamente.

## connection_protocol_set

Establece la versión de protocolo del cliente registrada en la conexión actual, usada por `connection_info` y por la derivación de claves X25519 en modo online. Devuelve `denied` en `PRIORITY_OBSERVE` o si otro plugin reclamó la conexión con `connection_translate`, `bad_argument` si el protocolo no es positivo, `wrong_phase` en `closed`, `accepted`, llamadas de proveedor de autenticación, tras iniciar cifrado o en configuration/play, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual. |
| `protocol` | `i32` | La versión de protocolo del cliente (positiva). |

Devuelve 0 si la operación se completa correctamente.

## connection_info

Devuelve metadatos de `connection` como compuesto NBT binario sin nombre con `handle` (Long), `protocol` (Int), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, umbral configurado en el servidor, -1 si desactivada), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, adonde se conectó el cliente), `typed_host` (String, lo que escribió el jugador, distinto de `host` cuando un registro SRV lo envió a otro sitio; solo lo indican los clientes desde la 26.4 y, si no, es `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int) y, desde 1.900, `transferred` (Byte), si otro servidor envió aquí al cliente, `brand` (String), cómo se llama a sí mismo el cliente, ausente hasta que lo diga, `channels` (List de String), los canales de datos personalizados que anunció el cliente, y `options` (Compound), las opciones del propio cliente: `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`) y, mientras un plugin llame al jugador de otra forma, `display_name`, un componente de texto, y `display_end` (String), los códigos `§` con los que acaba. Cuando un plugin los ha fijado, `header` y `footer`, componentes de texto, son lo que hay encima y debajo de la lista del jugador, y `tab_count` (Int) cuántas veces se ha fijado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |

Resultado: `bytes`. Un compuesto NBT binario sin nombre con los metadatos de la conexión y el servidor.

## connection_disconnect

Desconecta limpiamente `connection` con `reason`, enviando el paquete de desconexión adecuado al estado (`login_disconnect` en handshake login/transfer o login, `disconnect` en configuration o play, o cierre limpio en status o antes de recibir handshake). Permite reemplazar el rechazo de versión incompatible por defecto. Devuelve `denied` en `PRIORITY_OBSERVE` y `wrong_phase` en `closed`, llamadas de proveedor de autenticación o mientras ya se traduce un paquete de desconexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión a desconectar. |
| `reason` | `bytes` | El motivo como componente de texto NBT, o vacío para el mensaje predeterminado. |

Devuelve 0 si la operación se completa correctamente.

## connection_set_encryption

Activa el cifrado de transporte AES-128-CFB8 en una conexión reclamada con `connection_translate`, en el orden exacto de llamada respecto a `frame_emit`. Pasa 16 bytes para el cifrado simétrico anterior a 26.4 (`in_key = in_iv = out_key = out_iv = secret`), o 64 bytes (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) para el cifrado con claves separadas de 26.4+. Devuelve `denied` si el plugin no reclamó la conexión, `bad_argument` para otra longitud y `wrong_phase` fuera de login o si el cifrado ya está activo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión reclamada. |
| `keys` | `bytes` | 16 bytes (secreto simétrico) o 64 bytes (`in_key`, `in_iv`, `out_key`, `out_iv`). |

Devuelve 0 si la operación se completa correctamente.

## connection_set_compression

Configura la compresión zlib en una conexión reclamada con `connection_translate`, en el orden exacto de llamada respecto a `frame_emit`. Pasa un umbral no negativo en bytes para activarla o -1 para desactivarla. Devuelve `denied` si el plugin no reclamó la conexión y `bad_argument` si el umbral es menor que -1.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión reclamada. |
| `threshold` | `i32` | Umbral de compresión en bytes, o -1 para desactivarla. |

Devuelve 0 si la operación se completa correctamente.

## connection_login_complete

Completa el inicio de sesión de una conexión reclamada con `connection_translate` y `TRANSLATE_FLAG_OWN_LOGIN`. Ejecuta las comprobaciones normales de acceso de Calcite (`pre_auth`, baneos, lista blanca, límite de jugadores, evento `player_login` y sesión duplicada) sin enviar paquetes de login 26.4.1, y entra en configuration inmediatamente (por defecto) o espera en `ProtocolSwitching` `login_acknowledged` si `enter_configuration` es 0. Devuelve `denied` si el plugin no reclamó con `own_login` o en `PRIORITY_OBSERVE`, `wrong_phase` fuera de login, en `closed` o si ya se inició, y `bad_argument` si el compuesto de perfil no es válido (más de 1 MiB, nombre de usuario no válido, más de 16 propiedades, o propiedad `name`/`value`/`signature` de más de 64/32767/1024 unidades UTF-16).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión reclamada. |
| `profile` | `bytes` | Compuesto NBT binario sin nombre con `name` (String, obligatorio), `uuid` opcional (String con o sin guiones o IntArray de 4 elementos), `properties` opcional (lista de hasta 16 `{name, value, signature?}`) y `enter_configuration` opcional (Byte o Int, por defecto 1). |

Devuelve 0 si la operación se completa correctamente.

## registry_remap_fallback

Define un mapeo saliente de respaldo varios-a-uno para un registro en la conexión actual, permitiendo que varios IDs del servidor apunten al mismo ID del cliente (por ejemplo bloques nuevos a piedra). Reemplaza cualquier mapeo biyectivo o de respaldo previo en ese registro. Para `block`, los pares son `(server_block_state_id, client_block_state_id)`; para los demás registros, `(server_id, client_id)`. Un mapeo vacío borra un respaldo activo sin tocar un `registry_remap` biyectivo. Devuelve `denied` en `PRIORITY_OBSERVE`, `wrong_phase` en hooks de paquete fuera del handshake, `closed`, `accepted` o proveedor de autenticación, `bad_argument` si el registro es desconocido, la longitud no es divisible por 8, hay un ID de servidor duplicado o un ID de cliente fuera de rango, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual. |
| `registry` | [`enum:Registry`](types.md#registry) | El registro. |
| `mapping` | `bytes` | Pares `u32` en little-endian: ID del servidor (o estado de bloque para `block`) y luego ID de respaldo del cliente. |

Devuelve 0 si la operación se completa correctamente.

## custom_payload_channel

Identifica el canal de la carga útil personalizada actual. El destino numérico y los bytes de la carga útil no cambian. Devuelve `wrong_phase` fuera de una llamada de red `message` para un canal de este plugin, incluso durante una tarea de configuración.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El ID completo del canal con su espacio de nombres.

## connection_server_steers

Establece si el servidor mueve lo que conduce el jugador de `connection`, para un cliente traducido de cuando los clientes aún no lo hacían ellos mismos. Mientras está activado, el caballo, camello, cerdo, lavagante, nautilo, ghast feliz, barco o balsa que conduce se mueve según las teclas de su último `player_input`, su mirada y sus saltos de montura, como lo habría movido un cliente actual. Se le envía como a cualquiera que lo vea, y se ignora su `move_vehicle` para ello. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión. Devuelve `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `on` | `bool` | Si el servidor mueve lo que conduce. |

Devuelve 0 si la operación se completa correctamente.

## connection_clicks_by_item

Establece si un stack al que un `container_click` en `connection` no da componentes se compara solo por su objeto y cantidad, para un cliente traducido cuyos componentes no se pueden describir como los del servidor. Calcite compara lo que un clic dice que tiene el cliente con lo que tiene el servidor, y envía lo que difiere. Mientras está activado, `sin componentes` significa `no se sabe` en lugar de `ninguno`, de modo que un stack encantado o con nombre no se envía de nuevo tras cada clic. Un stack al que se da algún componente, puesto o quitado, se sigue comparando por completo. En ambos casos los clics mueven los stacks propios del servidor, y un ID de estado antiguo sigue haciendo que se envíe todo. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión. Devuelve `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `on` | `bool` | Si los stacks sin componentes se comparan solo por objeto y cantidad. |

Devuelve 0 si la operación se completa correctamente.

## connection_use_once

Establece si un clic de un cliente traducido usa una sola cosa. Un clic son hasta cuatro usos, en este orden: la mano principal sobre el bloque o la entidad, la mano principal por sí sola, la otra mano sobre ellos y la otra mano por sí sola. Un cliente de la versión del servidor se detiene en el primero que se acepta o que falla sobre un bloque. Uno más antiguo, al que se le muestra otro bloque u objeto en lugar de uno que no conoce, se equivoca y continúa. Mientras está activado, los usos posteriores de un clic que ha terminado no hacen nada: se confirma su secuencia y se vuelven a enviar el inventario y los bloques en los que se hizo clic. Si un uso se deja pasar, le toca al siguiente. Cuentan como el mismo clic en el mismo tick o en el siguiente, sin nada en medio salvo movimientos del brazo, respuestas a keep-alives y pings, confirmaciones de lotes de chunks y, antes de un `use_item`, un `move_player_pos_rot` hacia donde está el jugador, o hacia cualquier sitio si va montado en algo, con su `client_tick_end`. Tras un uso sobre un bloque o una entidad cuentan durante 10 ticks si en medio no hubo ni un movimiento del brazo, ya que un paquete perdido por la línea se vuelve a enviar más tarde. Eso vale solo para un plugin compilado para la API 1.179 o una posterior, declare lo que declare su `plugin.toml`. Si omites un movimiento del brazo, envía en su lugar un `client_tick_end`, porque es lo que indica que el propio juego del cliente aceptó el clic. Un uso cancelado por un plugin no cuenta como aceptado. Está desactivado hasta que se establece, y se mantiene hasta que se vuelve a establecer o se cierra la conexión. Devuelve `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `on` | `bool` | Si se omiten los usos que siguen a uno aceptado, hasta que termine el clic. |

Devuelve 0 si la operación se completa correctamente.

## connection_resend

Vuelve a enviar a un cliente traducido los chunks y objetos que ya tiene, para uno al que se le muestran de otra forma a partir de ahora, por ejemplo cuando ha aceptado un paquete de recursos. Tras una llamada correcta salen del más cercano al más lejano, al ritmo al que el cliente acepta chunks, en el espacio que dejan los que aún le faltan. Los objetos de su inventario, y los del menú que tenga abierto, salen enseguida. Cada chunk es un `level_chunk_with_light` con lo que el chunk contiene al enviarse, y llega al plugin como un frame igual que cualquier otro. Mientras tanto el cliente conserva sus chunks, así que lo que cambia y se mueve en ellos se envía como antes. Los chunks a más de 33 del jugador en cualquiera de los dos ejes no se vuelven a enviar. Una llamada mientras aún quedan algunos empieza de nuevo. Devuelve `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |

Devuelve 0 si la operación se completa correctamente.

## pack_registry_send

Envía a un cliente en configuración un registro de paquetes de datos de su mod, que el cliente espera de cualquier servidor: uno que un mod añade a `RegistryDataLoader.SYNCHRONIZED_REGISTRIES`. Sus entradas son los archivos `.json` de `data/<namespace>/<folder>/` de los paquetes de datos activados, y de las carpetas que contiene. El ID de un archivo es `<namespace>:<path>` sin `.json`. Cuenta el archivo del último paquete con cada ID, y el cliente los recibe ordenados por ID, con su JSON como NBT. Los campos nulos se omiten. Un archivo que no se puede enviar se anota en el registro del servidor y se omite: el que no es JSON, tiene un nulo en una lista o supera 1 MiB. Sin archivos, el cliente recibe un registro vacío. Se envía cuando la llamada ha terminado, en orden con sus payloads personalizados, y una vez por configuración, aunque se llame más veces. `bad_argument` para un nombre o una carpeta que no puede serlo, `wrong_phase` fuera de la configuración y `denied` para un registro que envía el propio servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `registry` | `str` | El nombre del registro, como `mymod:gem_type`. |
| `folder` | `str` | La carpeta en cada espacio de nombres, como `mymod/gem_type`. |

Devuelve 0 si la operación se completa correctamente.

## connection_resend_chunk

Vuelve a enviar a un cliente traducido un solo chunk que ya tiene, para uno al que le conviene más el chunk que lo que cambió en él. Por ejemplo, un juego hasta 1.13.2 calcula por su cuenta la luz de cada bloque de un `section_blocks_update`, y se queda parado con un suelo grande muy por encima del terreno. Tras una llamada correcta el chunk sale antes que los que `connection_resend` puso en cola, en el espacio que dejan los que al cliente aún le faltan, en cuanto la luz ha tenido en cuenta lo que cambió antes de la llamada, casi siempre en unos pocos ticks. Es un `level_chunk_with_light` con lo que el chunk contiene al enviarse, y llega al plugin como un frame igual que cualquier otro. Mientras tanto el cliente conserva el chunk, así que lo que cambia y se mueve en él se envía como antes. Si se pide de nuevo mientras espera, un chunk sale como máximo dos veces, la última con todo lo anterior a la última llamada. Con 1024 de ellos en espera, uno más hace que se envíen todos los que el cliente tiene, como hace `connection_resend`. No se envía nada para uno que el cliente no tiene, ni para uno a más de 33 del jugador en cualquiera de los dos ejes. Devuelve `bad_argument` para un chunk fuera del mundo, `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `chunk_x` | `i32` | La coordenada X del chunk, la X del bloque dividida entre 16 y redondeada hacia abajo. |
| `chunk_z` | `i32` | La coordenada Z del chunk. |

Devuelve 0 si la operación se completa correctamente.

## connection_resend_light

Vuelve a enviar a un cliente traducido la luz de algunas secciones de un chunk que ya tiene, para uno al que se le muestra otro bloque en lugar de uno que no conoce. Un cliente calcula por su cuenta la luz alrededor de un bloque que cambia, a partir del bloque que se le muestra, así que una lámpara mostrada como un bloque que no da luz se queda a oscuras. Tras una llamada correcta se envía al cliente un `light_update` con la luz del cielo y la de los bloques de esas secciones, en cuanto el motor de luz ha tenido en cuenta todo lo que cambió antes de la llamada, casi siempre en el tick siguiente. Llega al plugin como un frame igual que cualquier otro. Las llamadas para el mismo chunk hechas hasta entonces se envían como una sola, con todas las secciones desde la más baja hasta la más alta que se pidieron. Lo que se pide mientras la luz ya trabaja en la primera se envía como una más, detrás de ella. No se envía nada para un chunk que el cliente no tiene, ni para uno a más de 33 del jugador en cualquiera de los dos ejes. Con 1024 chunks en espera de su luz, uno más hace que se envíen todos los que el cliente tiene, como hace `connection_resend`. Devuelve `bad_argument` para un chunk fuera del mundo o si `highest_section` está por debajo de `lowest_section`, `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de play y en llamadas `closed`, `accepted` o de proveedor de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `chunk_x` | `i32` | La coordenada X del chunk, la X del bloque dividida entre 16 y redondeada hacia abajo. |
| `chunk_z` | `i32` | La coordenada Z del chunk. |
| `lowest_section` | `i32` | La coordenada Y de la sección más baja, la Y del bloque dividida entre 16 y redondeada hacia abajo. La que está justo debajo del mundo también tiene luz, y lo que queda más abajo se omite. |
| `highest_section` | `i32` | La coordenada Y de la sección más alta. La que está justo encima del mundo también tiene luz, y lo que queda más arriba se omite. |

Devuelve 0 si la operación se completa correctamente.

## net_payload_kind

Identifica la entrada de la llamada actual a `config_task` o `message`. Conserva el destino y los bytes de entrada. Devuelve `wrong_phase` fuera de las llamadas para los canales o tareas del propio plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Resultado: [`enum:NetPayloadKind`](types.md#netpayloadkind). El tipo de entrada de esta llamada.

## frame_next

Pasa al siguiente paquete que espera al traductor en la misma llamada `frame`. Calcite guarda los paquetes de juego que envía a un cliente reclamado con `batch_frames` y los entrega juntos, a más tardar al terminar el tick, para que una llamada pueda responder a muchos. Lo que la llamada hizo con el paquete anterior queda como su respuesta. A partir de ahí, `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` y `frame_emit` son para el siguiente, que vuelve a tener entero el límite de cambios de 8 MiB. Da 0 cuando no queda ninguno que tomar en esta llamada: lo que aún espera llega en otra. El estado es la longitud del cuerpo del paquete. `connection_frames` del SDK la llama por sí mismo. Devuelve `wrong_phase` fuera de una llamada `frame` serverbound o clientbound.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. El objetivo del paquete, empaquetado como el de una llamada `frame`, o 0 si no hay ninguno.

## connection_loads_pack

Indica que un cliente traducido empieza a cargar un paquete de recursos o, con `on` desactivado, que vuelve a responder. Sirve para todo paquete que Calcite no ofrece él mismo, lo ofrezca este plugin u otro con `packet_send`. Un juego hasta 1.12.2 se queda parado mientras carga un paquete: no lee nada ni responde a los keep-alive, así que un ordenador lento sería expulsado por ello. Una vez activado, el cliente puede no responder nada durante `resource-pack-load-seconds` de `calcite.properties`, 120 si el dueño no lo ha cambiado, contados desde la llamada. Actívalo cuando el cliente diga que acepta el paquete y otra vez cuando diga que lo ha descargado, que es cuando un juego antiguo empieza a cargarlo. Activarlo de nuevo no hace nada si no se ha leído nada del cliente desde la última vez. Desactívalo en cuanto el cliente vuelva a responder, o uno que se vaya después conservará su sitio hasta que acabe el tiempo. Eso termina el tiempo de todos los paquetes que carga. Si el paquete lo ofrece Calcite a un juego hasta 1.12.2, él mismo lee las respuestas del cliente. Devuelve `denied` en `PRIORITY_OBSERVE` o si este plugin no reclamó la conexión con `connection_translate`, `wrong_phase` fuera de la configuración y del juego y en las llamadas `closed`, `accepted` y de proveedores de autenticación, y `stale_handle` para otra conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual, reclamada por este plugin. |
| `on` | `bool` | Si el cliente empieza a cargar un paquete o vuelve a responder. |

Devuelve 0 si la operación se completa correctamente.

## channel_open

Abre un canal de datos personalizados en juego, en cualquier momento, al terminar la llamada. A diferencia de uno de `channel_register`, puede tenerlo abierto cualquier número de plugins. Los clientes se enteran por `minecraft:register`, tanto los que están en el juego como los que entren, y lo que envían por él dispara `client_payload`. Un plugin que se desactiva o se recarga suelta sus canales. `conflict` para un canal que un plugin registró al cargar, `minecraft:register`, `minecraft:unregister` y el de Velocity.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `channel` | `str` | El ID del canal. |

Devuelve 0 si la operación se completa correctamente.

## channel_close

Suelta un canal que el plugin abrió con `channel_open`. Los clientes se enteran cuando ningún plugin lo tiene abierto, salvo que alguno lo tenga abierto con `channel_open_quietly` y `at_join`. También suelta un canal de `channel_open_quietly`, y entonces ningún cliente se entera. Uno que no tenga abierto no cambia nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `channel` | `str` | El ID del canal. |

Devuelve 0 si la operación se completa correctamente.

## player_send_payload

Envía a un jugador datos personalizados por un canal que el plugin abrió con `channel_open`, al terminar la llamada. Se descartan si el cliente no ha anunciado el canal, como indica `connection_info`, o si el plugin no lo tiene abierto en ese momento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `channel` | `str` | El ID del canal. |
| `payload` | `bytes` | Los datos, hasta 1 MiB. |

Devuelve 0 si la operación se completa correctamente.

## connection_go_on

Suelta una conexión que este plugin retiene desde `connection_configured` o `login_profile`, al empezar el siguiente tick. El cliente sigue cuando ningún otro plugin lo retiene, y después de `login_profile` el controlador que lo retuvo recibe el evento otra vez. No hace nada con una conexión que este plugin no retiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |

Devuelve 0 si la operación se completa correctamente.

## connection_act

Hace algo con una conexión en configuración o en juego al empezar el siguiente tick, en el orden de las llamadas. `show_dialog` recibe `dialog`, el ID de uno que tiene el servidor o uno entero, y sin él cierra el que esté abierto. `store_cookie` recibe `key` y `value`, una matriz de hasta 5120 bytes. `ask_cookie` recibe `key`, y la respuesta llega como `cookie_answer`. `show_links` recibe `links`, cada uno con un `type` de 0 a 9 o un `name`, y una `url`. `report_details` recibe `details`, hasta 32 textos por sus títulos, para los informes de fallos del cliente. `transfer` recibe `host` y `port`, y no dispara `player_transfer`. `disconnect` recibe `reason`, un componente de texto, y no dispara `player_kick`. `payload` recibe `channel`, que el plugin ha abierto con `channel_open`, y `payload`, una matriz de bytes, y se descarta si el cliente no ha anunciado el canal. `reset_chat` hace que un cliente en configuración olvide su chat firmado. `add_pack` recibe el `id` de un paquete de recursos, un UUID como cuatro enteros, su `url` y, si se quiere, `hash`, `required` y `prompt`, y lo que el cliente haga con él llega como `resource_pack_status`. `remove_pack` recibe un `id`, y sin él quita todos los paquetes. `transfer` y `disconnect` necesitan además `player_admin`, y `payload` necesita `modded_clients`. Lo que al final no se pueda hacer, como un diálogo que el servidor no tiene, queda en el registro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |
| `act` | `str` | Qué hacer. Otra palabra es `bad_argument`. |
| `with` | `bytes` | Lo que recibe la acción, un compound NBT. |

Devuelve 0 si la operación se completa correctamente.

## connection_mods

Devuelve los mods que el cliente de `connection` dice tener, como una lista NBT binaria sin nombre de compounds con `id` (String) y `properties` (Compound), cada una un String por su ID. Los clientes desde 26.4 los envían al empezar la configuración. La lista está vacía para un cliente que no envió ninguno, lo que no significa que no los tenga.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión. |

Resultado: `bytes`. Una lista NBT binaria sin nombre de compounds.

## channel_open_quietly

Abre un canal como `channel_open`, pero los clientes solo se enteran como en Paper. Nadie se entera cuando se abre o se cierra. Con `at_join`, cada cliente se entera al entrar: en un `minecraft:register` justo después de la marca en la configuración y en otro justo después del inicio de sesión en juego. Paper lo hace con los canales que escuchan sus plugins. Sin él no se entera ningún cliente, como con un canal por el que un plugin solo envía. Una llamada para un canal que el plugin ya tiene abierto, con cualquiera de las dos funciones, cambia cómo se enteran los clientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `channel` | `str` | El ID del canal. |
| `at_join` | `bool` | Si los clientes se enteran de él al entrar. |

Devuelve 0 si la operación se completa correctamente.
