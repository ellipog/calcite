---
title: Servidor, tiempo y números aleatorios
description: Lee la hora del juego y los jugadores conectados, envía un mensaje a todos y obtén números aleatorios que se repiten igual en una reproducción.
---

# Servidor, tiempo y números aleatorios

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Tiempo de juego, hora real del tick, directorio de jugadores, mensajes generales y flujos aleatorios deterministas del plugin (D44).

## server_tick

Ticks desde la creación del mundo, el tiempo de juego de vanilla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. El tiempo de juego.

## server_now_millis

La hora real, leída una vez al inicio del tick y guardada en el registro de entradas. Todas las llamadas del tick ven la misma hora y `--replay` la reproduce (D44).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. Milisegundos desde la época Unix.

## server_players

El directorio de jugadores al comienzo del tick, en un orden fijo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:PlayerInfo`](types.md#playerinfo). Un registro por jugador conectado.

## server_broadcast

Envía un mensaje del sistema a todos los jugadores conectados o a los que tengan un permiso. Se distribuye en la barrera del mismo tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | El mensaje como componente de texto NBT. |
| `permission` | `str` | El nodo de permiso requerido, o vacío para enviar a todos. |

Devuelve 0 si la operación se completa correctamente.

## server_protocol

La versión del protocolo que usa el servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. El número de versión del protocolo.

## server_game_version

La versión de Minecraft que ejecuta el servidor, por ejemplo `26.4`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El nombre de la versión.

## random_u64

El siguiente valor del flujo aleatorio del plugin en esta región, instancia global o etapa del chunk, con semilla determinista (D44).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. 64 bits aleatorios.

## random_bytes

Bytes del mismo flujo que `random_u64`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `len` | `u32` | El número de bytes. |

Resultado: `bytes`. `len` bytes aleatorios.

## server_worlds

Todos los mundos cargados con su altura de construcción, el Overworld primero. `world_name` da el nombre de un mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:WorldInfo`](types.md#worldinfo). Un registro por mundo.

## server_online_mode

Si el servidor comprueba las cuentas de los jugadores con Mojang, `online-mode`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## server_max_players

Cuántos jugadores admite el servidor, `max-players`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Devuelve la cantidad. El máximo de jugadores.

## server_level_name

El nombre de la carpeta del mundo, `level-name`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El nombre, como `world`.

## server_pause_hold

Indica si este plugin impide la pausa del servidor vacío. Se admite en `on_load`, un comando global o una tarea global. En otros casos devuelve `wrong_phase`. Solo se aplica la última petición de una llamada correcta. Un comando desconocido o que notifique un fallo no cambia nada. Al desactivar o reemplazar el plugin se retira su petición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.96 | global, server, live | `pause_hold` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t on);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `on` | `bool` | `true` mantiene los ticks sin jugadores. `false` retira solo la petición de este plugin. |

Devuelve 0 si la operación se completa correctamente.

## server_paused

Indica la última decisión de pausa por falta de jugadores. La consulta no altera la cuenta atrás. Una solicitud surte efecto en la siguiente decisión. Este valor es independiente de `/tick freeze`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.96 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.
