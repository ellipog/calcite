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

Envía un mensaje del sistema a todos los jugadores conectados o a los que tengan un permiso. Se distribuye en la barrera del mismo tick. Devuelve `denied` durante `plugin_broadcast`, también en los servicios llamados por un manejador.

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

El siguiente valor del flujo aleatorio del plugin en esta región, instancia global o etapa del chunk, con semilla determinista (D44). En un plugin con `follows = "paper"` procede de un secreto del sistema que nadie puede deducir.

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
| 292 | 1.20 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## server_max_players

Cuántos jugadores admite el servidor, `max-players`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

Devuelve la cantidad. El máximo de jugadores.

## server_level_name

El nombre de la carpeta del mundo, `level-name`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El nombre, como `world`.

## server_plugins

Lista los plugins activos en orden de carga. Una versión nueva aparece cuando entra en servicio. Si la lista supera 1 MiB, devuelve `budget_exceeded`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. Un par `id version` por línea, sin metadatos de compilación. Ignora lo que una fila tenga después, ya que versiones posteriores pueden añadir más. La lista está vacía si no hay plugins activos.

## server_ticking_worlds

Indica si esta llamada se ejecuta mientras el servidor está en medio del tick de un mundo, sea cual sea. Un tick congelado también cuenta. Las llamadas anidadas ven la misma fase. Tanto `tick_start` como `tick_end` se ejecutan fuera de ella.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## server_pause_hold

Indica si este plugin impide la pausa del servidor vacío. Se admite en `on_load`, un comando global o una tarea global. En otros casos devuelve `wrong_phase`, también en un comando de un plugin `live`, que puede programar una tarea global. Solo se aplica la última petición de una llamada correcta. Un comando desconocido o que notifique un fallo no cambia nada. Al desactivar o reemplazar el plugin se retira su petición.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `ticks` | `u32` | Durante cuántos ticks del servidor se mantiene, o un valor de `PauseHold`. Reemplaza lo que quede de la petición anterior de este plugin y no afecta a las de otros. |

Devuelve 0 si la operación se completa correctamente.

## server_paused

Indica la última decisión de pausa por falta de jugadores. La consulta no altera la cuenta atrás. Una solicitud surte efecto en la siguiente decisión. Este valor es independiente de `/tick freeze`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

Devuelve 1 si se cumple la condición y 0 si no.

## network_servers

Los servidores de la red a la que pertenece este servidor, incluido él mismo, en el orden de `network.toml`. Vacío para un servidor que no está en una red.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT sin nombre de compuestos, uno por servidor: las cadenas `id` y `name`, y los bytes `entry` y `here`, que valen 1 para el servidor al que llegan los jugadores nuevos y para este.

## plugin_description

Lee la descripción de un plugin habilitado y comprueba sus dependencias con las versiones activas. Durante una recarga, la descripción anterior sigue visible hasta que se activa la nueva versión. Un ID no válido da `bad_argument`. Un plugin ausente o deshabilitado da `not_found`. Se permiten hasta 128 dependencias y 512 comparaciones de versiones. El texto examinado y el resultado tienen un límite de 64 KiB cada uno. Superarlo da `budget_exceeded` y mantiene disponible `server_plugins`. Un plugin todavía no puede leer su propia descripción nueva en `on_load`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `plugin` | `str` | El ID exacto del complemento. |

Resultado: `bytes`. Un compuesto NBT sin nombre. Cadenas `id`, `name`, `version`. Dos valores de tipo long `api_major`, `api_minor`. Cadena opcional `mc_version`. Indicador de un byte `reloadable`. Lista de compuestos ordenada por ID `dependencies` (`id`, `soft`, `state`). `state` (uno de `absent`, `mismatch`, `matched`). Las versiones posteriores pueden añadir más estados.

## server_build

Lee las versiones del juego, el protocolo y la API del servidor en ejecución y los datos públicos de la publicación incluidos al compilar. Una compilación local puede omitirlos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT sin nombre. Cadenas `channel` y `game_version`, el int `protocol`, los long `api_major` y `api_minor` y las cadenas opcionales `tag`, `commit`, `commit_time` y `base_time`. `channel` es `release`, `nightly`, `maintenance`, `custom` o `dev`, y las versiones posteriores pueden añadir más. `tag` es una etiqueta de publicación como `v1.1.0`, `commit` un hash de commit completo y las horas están en UTC, como `2026-12-25T03:27:28Z`.

## scoreboard_read

El marcador del mundo tal como está ahora, sin lo que esta llamada ha pedido cambiar: el compuesto NBT con el que lo guarda el juego, con `Objectives`, `PlayerScores`, `DisplaySlots` y `Teams`, cada uno omitido si está vacío.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. El marcador.

## scoreboard_change

Cambia el marcador del mundo al terminar la llamada, en el orden dado, como hacen `/scoreboard` y `/team` pero sin decir nada a nadie. Un cambio que no se puede hacer, como la puntuación de un objetivo que no existe, se omite.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `changes` | `bytes` | Una lista NBT de compuestos, cada uno con un `op`, con las formas que da la guía de jugadores. |

Devuelve 0 si la operación se completa correctamente.

## access_read

Una de las listas que dicen quién puede entrar y qué puede hacer, sin lo que esta llamada ha pedido cambiar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | La lista. |

Resultado: `bytes`. Una lista NBT de compuestos. Un operador tiene `uuid`, `name`, `level` y `bypass`; un jugador de la lista blanca, `uuid` y `name`; un bloqueo, `uuid` y `name` o bien `ip`, `created` y `source`, y `expires` y `reason` si los tiene. Los tiempos están en milisegundos desde 1970.

## access_change

Cambia una de esas listas al terminar la llamada y la guarda. No se avisa a nadie ni se desconecta a nadie que esté dentro: eso lo hace `player_kick`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | La lista. |
| `entry` | `bytes` | Un compuesto NBT como los que da `access_read`. `uuid`, o `ip`, dice de quién es, y el resto se puede omitir. |
| `add` | `bool` | Si se añade, sobre la que haya, o se quita. |

Devuelve 0 si la operación se completa correctamente.

## server_settings

Los ajustes con los que funciona el servidor ahora, por sus nombres en `server.properties`. Un comando o la API de administración puede haber cambiado alguno desde que arrancó. Están todos los que conoce vanilla menos contraseñas, claves y similares.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT: un byte para cada ajuste que se activa o desactiva, un int para un número y una cadena para el resto. `server-port` es 0 hasta que el servidor escucha.

## server_set_setting

Cambia un ajuste y lo que hace al terminar la llamada, y lo escribe en `server.properties`, como hace la API de administración. `not_found` para uno que no se puede cambiar con el servidor en marcha, y `bad_argument` para un valor que no puede tener.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | Su nombre en `server.properties`, como `max-players` o `white-list`. |
| `value` | `bytes` | El valor, como lo da `server_settings`. |

Devuelve 0 si la operación se completa correctamente.

## server_data_version

El número que el juego da al formato de sus datos guardados, que sube con cada versión: 5141 para 26.4.1.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

Resultado: `i32`. El número.

## server_data_packs

Los paquetes de datos que ha encontrado el servidor y cuáles están activados, como los tiene `/datapack list`. Un compound NBT con dos listas. `packs` tiene un compound por paquete, en el orden de sus ID: `id`; `title` y `description` como componentes de texto; `shown`, el texto con que lo muestra ese comando; `source` (`built_in`, `feature`, `world` o `plugin`); `compatibility` (`compatible`, `too_old`, `too_new` o `unknown`), y `features`, las características que necesita. `enabled` tiene los ID de los activados, en el orden en que se cargan. Para activar o desactivar uno, ejecuta `datapack` con `command_run_console`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `refresh` | `bool` | Si antes hay que volver a buscar paquetes, como hace `/datapack list`. Solo se puede en el ámbito del servidor; en los demás da `wrong_scope`. Un paquete que ya no está queda desactivado, y nada más cambia hasta la próxima recarga. |

Resultado: `bytes`. Los paquetes, un compound NBT.

## server_time_zone

El nombre de la zona horaria de la máquina del servidor en la base de datos tz, por ejemplo `Europe/Oslo`. Es para un plugin que muestra una hora del día o espera a una. La diferencia con UTC cambia a lo largo del año, así que búscala para el momento en cuestión. Es `UTC` si la máquina no lo indica. Se lee al arrancar el servidor y se guarda en el registro de entradas, así que `--replay` da el mismo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. El nombre, por ejemplo `Europe/Oslo`.
