---
title: Núcleo
description: Comprueba la versión y las funciones de la API de plugins, lee la entrada de una llamada, devuelve su salida y escribe en el registro del servidor.
---

# Núcleo

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Versión de la ABI, funciones, capacidades, errores, registros y entrada y salida de la invocación actual.

## abi_version

La versión de la ABI del anfitrión. Si el plugin se compiló para una versión menor posterior, comprueba las funciones disponibles antes de usar las añadidas desde entonces.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. La versión como `major << 16 | minor`.

## has_feature

Si el anfitrión ofrece una función (`host.has(feature)`).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `feature` | `u32` | El bit de la función. |

Devuelve 1 si se cumple la condición y 0 si no.

## has_capability

Si se concedió una capacidad a este plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `capability` | `u32` | El bit de la capacidad. |

Devuelve 1 si se cumple la condición y 0 si no.

## last_error

El motivo del fallo de la última llamada de esta invocación, en forma de texto para registros y mensajes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El mensaje, vacío si no ha fallado ninguna llamada.

## log

Escribe una línea en el registro del servidor con el nombre del plugin.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | El nivel de gravedad de la línea. |
| `message` | `str` | La línea del registro. |

Devuelve 0 si la operación se completa correctamente.

## plugin_id

El ID del plugin, tomado de su `plugin.toml`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El identificador.

## invocation_input

La entrada de la llamada actual del anfitrión, según su `CallKind`. El plugin la recupera, de modo que el anfitrión nunca escribe en la memoria del plugin sin que se lo pidan.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. La entrada.

## invocation_output

Fija la salida de la llamada actual del anfitrión: el resultado de una operación de proveedor o de una llamada de servicio, o las sugerencias de un comando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `data` | `bytes` | La salida, que sustituye cualquier valor anterior. |

Devuelve 0 si la operación se completa correctamente.

## scratch_read

Lee hasta `len` bytes de un búfer temporal a partir de `offset`, para recuperar resultados grandes por partes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | El búfer. |
| `offset` | `u64` | El primer byte que se lee. |
| `len` | `u32` | El número máximo de bytes que se pueden leer. |

Resultado: `bytes`. Hasta `len` bytes desde `offset`, o vacío si `offset` está al final o más allá.

## scratch_free

Libera un búfer temporal antes de que termine la invocación, que lo liberaría de todos modos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | El búfer. |

Devuelve 0 si la operación se completa correctamente.

## take_result

Devuelve el resultado completo de la última llamada de esta invocación cuyo resultado `str`, `bytes` o de estructura no cupo en el búfer y quedó guardado en el anfitrión. No hace falta repetir la llamada. Devuelve `not_found` si no hay nada guardado. Los bytes pertenecen a la invocación: se borran al caber en el búfer, se conservan si este es pequeño y se descartan al terminar la invocación.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Los bytes del resultado guardado.

## plugin_limits

Cuánta memoria y pila puede usar aquí este plugin, que su operador puede cambiar con `heap-mb`. Un plugin con su propio gestor de memoria, como uno convertido de Java, lo pregunta al cargarse e informa a su manera de que se le acaba, antes de que el servidor lo detenga.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layout:PluginLimits`](types.md#pluginlimits). Los límites.

## console_send

Envía un mensaje a la consola: una línea en el registro del servidor sin el nombre del plugin delante, como las del propio servidor. Una consola que muestra colores tiene los del mensaje, y el archivo de registro solo su texto, con las partes traducibles en el idioma del servidor. Cada llamada escribe una línea, con los saltos de línea que tenga el mensaje. Cuenta para lo que una llamada puede registrar igual que `log`. Lo que responde a un comando va con `command_reply`, que también llega a RCON.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `message` | `bytes` | El mensaje como componente de texto NBT. |

Devuelve 0 si la operación se completa correctamente.

## part_running

Indica qué parte del plugin se ejecuta a partir de aquí en esta llamada, para un plugin hecho de varios, como un paquete de plugins convertidos. Si la llamada falla o se detiene por su tiempo, su combustible o su memoria, el registro y el informe nombran la parte que se ejecutaba, y la que más tiempo de la llamada usó si es otra. Un nombre vacío lo termina, y cada llamada empieza sin ninguno.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre de la parte, de 256 bytes como máximo. Una llamada puede nombrar 256 partes. |

Devuelve 0 si la operación se completa correctamente.

## guards_logins

Indica que el plugin comprueba quién puede jugar, como uno que pide una contraseña a los jugadores, o que ya no lo hace. Cuando un plugin que lo indicó deja de funcionar, por sus fallos o porque lo indica él mismo, el registro y los operadores reciben el aviso de que no se comprueban los inicios de sesión, o de qué otro plugin sigue haciéndolo. Una versión nueva lo indica otra vez al cargarse.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | Cómo lo llaman las líneas, para un plugin formado por varios, de 256 bytes como máximo. Vacío para el ID del plugin. |
| `on` | `bool` | Si los comprueba. |

Devuelve 0 si la operación se completa correctamente.

## late_mark

Permite que el plugin termine sus propias llamadas lentas, como hace uno convertido de Java con un error que solo ve esa llamada. Cuando una llamada ha agotado su tiempo, el servidor suma `step` al número de 32 bits que hay en `at` en la memoria del plugin, y lo repite cada cierto tiempo mientras la llamada sigue. El código del plugin mira ese número y termina lo que hace. Una llamada que sigue hasta que los plugins ya no pueden detener más el tick se detiene igualmente para siempre. Se pide una vez, al cargar el plugin. Para un plugin WebAssembly hecho para Paper con `hold_tick`. `unsupported` para cualquier otro.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `at` | `u64` | La dirección del número en la memoria del plugin. |
| `step` | `u32` | Lo que se suma cada vez. |

Devuelve 0 si la operación se completa correctamente.
