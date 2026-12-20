---
title: Protocolo y conexiones
description: Funciones de calcite_v1 del grupo de red.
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

Envía a una conexión un paquete construido por el plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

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
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | independiente de la versión del protocolo |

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
| 134 | 1.0 | net, global | `auth` | `providers` | independiente de la versión del protocolo |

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

Activa o desactiva una interceptación del plugin de paquetes hacia el cliente para una conexión o para todas. Para todas incluye las futuras y borra los ajustes individuales. Al principio está activa para todas. Durante la carga solo se puede configurar para todas, fijando el estado inicial. En una llamada de red afecta a los paquetes enviados tras retornar; en los demás casos, a partir del siguiente tick. Devuelve `bad_handle` si la suscripción no es una interceptación saliente del plugin o la clave no es un identificador de conexión, y `stale_handle` si la conexión ya no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Una interceptación de paquetes hacia el cliente que devuelve `packet_intercept`. |
| `connection` | `u64` | El identificador de la conexión, o 0 para todas. |
| `on` | `bool` | Si se interceptan sus paquetes. |

Devuelve 0 si la operación se completa correctamente.
