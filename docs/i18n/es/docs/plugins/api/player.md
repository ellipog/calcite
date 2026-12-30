---
title: Jugadores
description: Busca jugadores, lee su nombre y ubicación, y envíales mensajes, teletranspórtalos, cúralos o modifícalos.
---

# Jugadores

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Jugadores accesibles por identificador: nombres, ubicaciones, mensajes, teletransportes, modos de juego y conexiones.

## player_by_uuid

Busca por UUID a un jugador que el servidor conoce, esté conectado o no.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El valor UUID. |

Resultado: [`handle:player`](README.md#handles). El jugador.

## player_by_name

Busca por nombre a un jugador que el servidor conoce, sin distinguir mayúsculas de minúsculas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | El nombre. |

Resultado: [`handle:player`](README.md#handles). El jugador.

## player_name

El nombre de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: `str`. El nombre.

## player_uuid

El UUID de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: [`layout:Uuid`](types.md#uuid). El valor UUID.

## player_online

Si el jugador estaba conectado al comienzo de este tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Devuelve 1 si se cumple la condición y 0 si no.

## player_send

Envía a un jugador un mensaje del sistema o una línea sobre la barra rápida.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `text` | `bytes` | El mensaje como componente de texto NBT. |
| `overlay` | `bool` | Si se muestra sobre la barra rápida en lugar de en el chat. |

Devuelve 0 si la operación se completa correctamente.

## player_location

La posición del jugador y hacia dónde mira.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:Location`](types.md#location). La ubicación y orientación.

## player_teleport

Solicita teletransportar a un jugador. Dentro de la región es inmediato; si sale de ella, se transfiere en la barrera una vez cargados los chunks de destino.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `to` | [`layout:Location`](types.md#location) | El destino. |

Devuelve 0 si la operación se completa correctamente.

## player_game_mode

El modo de juego de un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`enum:GameMode`](types.md#gamemode). El modo de juego.

## player_set_game_mode

Cambia el modo de juego de un jugador, igual que `/gamemode`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | El nuevo modo de juego. |

Devuelve 0 si la operación se completa correctamente.

## player_kick

Desconecta a un jugador indicando el motivo, como hace `/kick`. La desconexión se pone en cola: cuando el manejador o callback que hizo la llamada regresa, `player_kick` se dispara como en `/kick`, y una cancelación mantiene al jugador aquí. Quien llamó ve el resultado en su propio manejador de `player_kick`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `reason` | `bytes` | El motivo como componente de texto NBT. |

Devuelve 0 si la operación se completa correctamente.

## player_locale

El idioma configurado en el cliente del jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: `str`. La configuración regional, por ejemplo `en_us`.

## player_inventory

El inventario propio del jugador, con 41 ranuras: 0 a 8 para la barra rápida, 9 a 35 para el resto, 36 a 39 para pies, piernas, torso y cabeza, y 40 para la mano secundaria. Los cambios se aplican al retornar la llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`handle:inventory`](README.md#handles). El inventario, válido durante esta invocación.

## player_connection

La conexión de un jugador, para cargas personalizadas y paquetes sin procesar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |

Resultado: [`handle:connection`](README.md#handles). La conexión.

## player_transfer

Envía a un jugador a otro servidor, como `/transfer`. El envío queda en cola. Cuando retorna el manejador o callback que hizo la llamada, se dispara `player_transfer` como con `/transfer`; si se cancela, se descarta el envío. El llamante recibe el resultado en su propio manejador `player_transfer`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `server` | `str` | El nombre de host o la dirección del servidor. |
| `port` | `u32` | El puerto del servidor. |

Devuelve 0 si la operación se completa correctamente.

## team_create

Encola la creación de un equipo persistente del marcador si no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | El nombre del equipo: de 1 a 16 letras ASCII, dígitos, puntos, guiones bajos o guiones. |

Devuelve 0 si la operación se completa correctamente.

## team_remove

Encola la eliminación de un equipo real y de las pertenencias de sus miembros, si existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | El nombre del equipo. |

Devuelve 0 si la operación se completa correctamente.

## team_format

Encola el formato de un equipo real. Ignora los equipos inexistentes y conserva las demás opciones.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | El nombre del equipo. |
| `color` | `i32` | El color de vanilla, de 0 a 15, o -1 para restablecerlo. |
| `prefix` | `str` | Marcado antes del nombre de cada miembro, de hasta 256 bytes. |
| `suffix` | `str` | Marcado después del nombre de cada miembro, de hasta 256 bytes. |

Devuelve 0 si la operación se completa correctamente.

## player_set_team

Encola un cambio de pertenencia a un equipo real y reemplaza cualquier equipo anterior. Los equipos inexistentes se ignoran.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |
| `team` | `str` | El nombre del equipo, o vacío para abandonarlo. |

Devuelve 0 si la operación se completa correctamente.

## player_set_prefix

Encola un prefijo de sesión para el remitente del chat, la lista de jugadores y una etiqueta independiente sobre su cabeza. No cambia los equipos ni el contenido firmado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |
| `prefix` | `str` | Marcado de hasta 256 bytes, o vacío para borrar el prefijo del plugin. |

Devuelve 0 si la operación se completa correctamente.

## player_set_op_level

Encola un nivel de operador válido solo en la sesión hasta que se borre, se desconecte el jugador o se descargue el plugin. No modifica ops.json.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |
| `level` | `i32` | El nivel efectivo de operador, de 0 a 4. |

Devuelve 0 si la operación se completa correctamente.

## player_clear_op_level

Encola la eliminación del ajuste del plugin y restaura el nivel de operador persistente actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |

Devuelve 0 si la operación se completa correctamente.

## player_entity

Devuelve la entidad de un jugador local para usarla con `entity_snapshot`. Reaparecer, cambiar de mundo o desconectarse invalida el identificador. Las demás llamadas de entidad también lo aceptan, salvo `entity_remove`, `entity_nbt_merge` y `entity_nbt_remove`, que devuelven `denied` para un jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`handle:entity`](README.md#handles). La entidad del jugador.

## player_abilities

Las habilidades de un jugador: si puede volar, si está volando, si es invulnerable y sus velocidades de vuelo y marcha.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:Abilities`](types.md#abilities). Las habilidades.

## player_set_abilities

Cambia las habilidades de un jugador y las envía a su cliente al retornar con éxito. Las lecturas reflejan los cambios de habilidades y de modo de juego en el orden de las llamadas. Cambiar de modo actualiza las banderas pero conserva ambas velocidades. Al entrar en Creativo, el servidor comprueba al confirmar si hay un aterrizaje cerca del suelo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Solo son válidos los bits 0 a 3. Para estar volando hay que tener permiso para volar. Ambas velocidades deben ser finitas y estar entre 0 y 1 inclusive. |

Devuelve 0 si la operación se completa correctamente.

## player_heal

Tras una llamada exitosa, cura a un jugador vivo de esta región sin superar su salud máxima actual. El tick normal del jugador envía al cliente cualquier cambio de salud.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `amount` | `f32` | Puntos de salud que se añaden. La cantidad debe ser finita y no negativa. No revive a un jugador muerto. |

Devuelve 0 si la operación se completa correctamente.

## player_play_sound

Envía un sonido solo a este jugador de la región que hace la llamada, sin comprobar la distancia en el servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que recibe el efecto. |
| `sound` | [`handle:registry_entry`](README.md#handles) | El evento de sonido. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición en el mundo del jugador. |
| `volume` | `f32` | El volumen, con 1 como valor normal. |
| `pitch` | `f32` | El tono, con 1 como valor normal. |

Devuelve 0 si la operación se completa correctamente.

## player_particles

Envía partículas solo a este jugador de la región que hace la llamada, sin comprobar la distancia en el servidor. Los tipos de partículas con opciones devuelven `unsupported`: muéstralos con `particle_show`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador que recibe el efecto. |
| `particle` | [`handle:registry_entry`](README.md#handles) | El tipo de partícula. |
| `at` | [`layout:Vec3`](types.md#vec3) | La posición en el mundo del jugador. |
| `spread` | [`layout:Vec3`](types.md#vec3) | La dispersión a lo largo de cada eje. |
| `count` | `i32` | La cantidad de partículas. |
| `speed` | `f32` | La velocidad de las partículas. |

Devuelve 0 si la operación se completa correctamente.

## player_prefix

Lee el prefijo efectivo de la instantánea del jugador, con las capas temporales antes del prefijo base. No incluye el formato del equipo ni las escrituras pendientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador en línea. |

Resultado: `bytes`. El prefijo como componente de texto NBT, o un componente vacío si no hay prefijo.

## player_set_prefix_layer

Encola una capa temporal para el complemento que llama. La capa añadida más recientemente va primero; actualizarla no cambia su posición. Las capas preceden al prefijo base y se eliminan al desconectarse el jugador o al descargar o recargar correctamente el complemento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador en línea. |
| `prefix` | `str` | Marcado de hasta 256 bytes, o vacío para borrar solo tu capa. |

Devuelve 0 si la operación se completa correctamente.

## connection_player

El jugador de la conexión actual durante el juego, por ejemplo quien envió una carga útil personalizada. Su identificador tiene la misma ranura y generación que la conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión actual. |

Resultado: [`handle:player`](README.md#handles). El jugador.

## player_merchant

El comerciante cuyo menú de comercio tiene abierto un jugador. `not_found` si no tiene ninguno abierto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:Merchant`](types.md#merchant). El comerciante.

## player_merchant_reset

Genera ofertas nuevas para el aldeano cuyo menú de comercio tiene abierto un jugador, igual que vanilla genera las primeras ofertas de un aldeano según su profesión y nivel, y se las muestra al jugador. Se aplica cuando la llamada termina, si el menú sigue abierto. `not_found` si no tiene ninguno abierto, `bad_argument` para el de un comerciante ambulante.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Devuelve 0 si la operación se completa correctamente.

## player_give_experience

Tras una llamada exitosa, da puntos de experiencia a un jugador vivo de esta región, como hace `/xp add <jugador> <puntos> points`: se actualizan su nivel, su barra y su total, y se le vuelven a enviar al cliente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `points` | `i32` | Puntos de experiencia que se añaden. Una cantidad negativa quita puntos, sin bajar de 0. |

Devuelve 0 si la operación se completa correctamente.

## player_send_title

Tras una llamada exitosa, envía al jugador los tiempos, el subtítulo y el título.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `title` | `bytes` | Título como componente de texto NBT, o bytes vacíos para dejarlo sin cambios. |
| `subtitle` | `bytes` | Subtítulo como componente de texto NBT, o bytes vacíos para dejarlo sin cambios. |
| `fade_in` | `i32` | Duración no negativa de la aparición en ticks. |
| `stay` | `i32` | Duración no negativa de la visualización en ticks. |
| `fade_out` | `i32` | Duración no negativa de la desaparición en ticks. |

Devuelve 0 si la operación se completa correctamente.

## player_clear_title

Borra el título y el subtítulo del jugador tras una llamada exitosa.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `reset` | `bool` | Restablece también los tiempos predeterminados del cliente. |

Devuelve 0 si la operación se completa correctamente.

## player_food

Lee el alimento y la saturación del jugador, incluidos los cambios de esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:FoodStatus`](types.md#foodstatus). El nivel de alimento y la saturación.

## player_set_food

Tras una llamada exitosa, fija el alimento y la saturación y sincroniza el cliente. No cambia el agotamiento.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `food` | `i32` | Nivel de alimento de 0 a 20. |
| `saturation` | `f32` | Saturación de 0 al nivel de alimento. |

Devuelve 0 si la operación se completa correctamente.

## player_open_book

Tras una llamada exitosa, abre un libro escrito para el jugador sin cambiar su inventario. El cliente no notifica cambios de página ni el cierre.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `book` | `bytes` | Un libro escrito como compuesto NBT sin nombre con written_book_content. Las páginas se envían tal como se proporcionan. |

Devuelve 0 si la operación se completa correctamente.

## player_selected_slot

La ranura de la barra rápida que el jugador tiene seleccionada (de 0 a 8, igual que las ranuras de la barra rápida de `player_inventory`).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: `u32`. El índice de la ranura seleccionada de la barra rápida, de 0 a 8.

## player_ban_create

Crea un veto de jugador tras un comando global o una llamada programada que termine correctamente, y desconecta al jugador si está conectado. Si ya hay un veto activo u otro cambio pendiente para este jugador, devuelve `conflict`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |
| `name` | `str` | El nombre del jugador. |
| `expires` | `i64` | Vencimiento en milisegundos Unix, o cero para un veto permanente. El vencimiento que se guarda se redondea al segundo entero siguiente. |
| `reason` | `str` | Motivo del veto, o una cadena vacía para usar el predeterminado. |

Devuelve 0 si la operación se completa correctamente.

## player_ban_read

Lee el veto activo durante un comando global o una llamada programada, sin incluir cambios pendientes. Si no hay veto activo, devuelve `not_found`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |

Resultado: `bytes`. Un compuesto NBT con las cadenas `entry`, `name` y `source`, `created` en milisegundos Unix y los campos opcionales `expires` en milisegundos Unix y `reason`. La cadena `entry` solo vale hasta que se reinicie el servidor.

## player_ban_pardon

Elimina el veto tras un comando global o una llamada programada que termine correctamente, solo si la misma entrada sigue activa. Devuelve `not_found` si no hay veto activo y `conflict` si la entrada cambió o hay otro cambio pendiente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |
| `entry` | `str` | La cadena `entry` que devuelve `player_ban_read`. |

Devuelve 0 si la operación se completa correctamente.

## player_skin

Lee la propiedad de texturas visible de un jugador conectado en la última instantánea. No incluye cambios pendientes. Usa `kit.player_head` para obtener una cabeza con esta apariencia o una cabeza sin textura si falta la propiedad.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador conectado. |

Resultado: `bytes`. Compuesto NBT sin nombre con la cadena value y la cadena opcional signature, o un compuesto vacío para la apariencia predeterminada.

## player_set_skin

Solicita una capa de textura temporal para este complemento. Las capas nuevas van primero. Las actualizaciones conservan su posición. Otros clientes pueden rechazar la textura o la firma. No modifica la cuenta ni fuerza una reaparición local. El cliente del jugador recibe el cambio al reaparecer o cambiar de dimensión de forma normal fuera del modo espectador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador conectado. |
| `skin` | `bytes` | Compuesto NBT sin nombre con value en Base64 y signature opcional en Base64. Usa una propiedad de texturas normal con URL de texturas de Minecraft. |

Devuelve 0 si la operación se completa correctamente.

## player_reset_skin

Quita solo la capa de textura de este complemento. Las capas también caducan al desconectarse el jugador, al descargar el complemento y al recargarlo correctamente.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador conectado. |

Devuelve 0 si la operación se completa correctamente.

## player_experience

Lee la experiencia confirmada del jugador al inicio de esta llamada. Excluye los cambios pendientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:ExperienceStatus`](types.md#experiencestatus). El nivel, el progreso y el total guardado.

## player_advancement_done

Comprueba si el jugador ha completado un progreso. Devuelve `bad_argument` si el ID no es válido y `not_found` si el progreso no existe.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `id` | `str` | El ID del progreso. El espacio de nombres predeterminado es `minecraft`. |

Resultado: `bool`. Verdadero si está completo y falso si existe pero está incompleto.

## player_teleport_cost

Encola un teletransporte y cobra los niveles solo si se realiza. Con cero usa `player_teleport`. Si el coste es positivo, cambiar el mundo de destino, un chunk de destino sin cargar o carecer de niveles al moverse cancela el viaje sin cobrar. Se pueden modificar las coordenadas dentro del mundo solicitado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `to` | [`layout:Location`](types.md#location) | El destino. |
| `levels` | `i32` | Niveles que se cobrarán. Un coste negativo devuelve `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## player_equipment_effects

Sustituye las bonificaciones pasivas de este plugin para la instantánea actual de player_equipment_changed. Los efectos normales del mismo tipo tienen prioridad. Entre las piezas de equipo gana el amplificador más alto. Las bonificaciones no se guardan y caducan al cambiar el equipo, morir, desconectarse, perder el permiso o recargar el plugin. Se descartan las solicitudes pendientes obsoletas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de este evento de equipo. |
| `revision` | `i64` | La revisión positiva del evento actual. |
| `rows` | `bytes` | Compuesto NBT con hasta ocho identificadores de efectos de minecraft y amplificadores Int de 0 a 255. Un compuesto vacío borra las bonificaciones. Efectos admitidos (speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling, dolphins_grace). |

Devuelve 0 si la operación se completa correctamente.

## player_mining_views

Lee hasta 32 observaciones de minería recientes de un jugador conectado en esta región. Un paquete en cola no confirma que se recibiera, que el jugador lo viera ni su intención. Los datos no disponibles quedan como desconocidos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado en esta región. |
| `after` | `i64` | Lee a partir de la entrada siguiente a este número de secuencia. Empieza por cero. No se admiten valores negativos. |

Resultado: `bytes`. Un compuesto NBT sin nombre con la sesión, el mundo, el cursor, el indicador de lagunas y las entradas ordenadas. La guía de eventos describe los campos.

## mining_visibility_settings

Lee la configuración activa de visibilidad de minerales sin revelar semillas ni claves de señuelos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT sin nombre con la configuración.

## mining_visibility_stats

Lee los contadores globales de visibilidad de minerales sin identidades ni posiciones.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Un compuesto NBT sin nombre con los contadores.

## player_visibility_profile

Lee el perfil de visibilidad y las restricciones disponibles en la región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | La sesión actual del jugador. |

Resultado: `bytes`. Compuesto NBT sin nombre con mundo, revisión, perfil, ticks restantes, rayos, señuelos y disponibilidad del modo estricto.

## player_set_visibility_profile

Pone en cola un perfil temporal más estricto con la revisión que devolvió `player_visibility_profile`. Solo el plugin titular puede renovar o retirar su concesión. Los ajustes de mundo del operador siguen siendo el mínimo. Vuelve a leer en el siguiente ciclo para confirmarlo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | La sesión actual del jugador. |
| `revision` | `i64` | Revisión actual en el mundo. Si no coincide devuelve conflict. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` retira tu concesión. Un valor que este servidor no tenga devuelve `bad_argument`, y `strict_rays` sin `hide-ores-raycast` devuelve `unsupported`. |
| `ticks` | `i32` | Duración de la concesión, de 1 a 1200 ticks del servidor, o 0 para retirarla. |

Devuelve 0 si la operación se completa correctamente.

## player_set_time

Muestra a un jugador su propia hora del día, en el reloj por defecto del mundo en el que esté, tras una llamada exitosa. Nada cambia para el servidor ni para los demás. Dura hasta que se vuelve a poner, el jugador se va, el servidor se reinicia o el plugin se detiene o se recarga. Si dos plugins la ponen, cuenta la última.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `mode` | `i32` | 0 para la hora del mundo, 1 para fijarla en `ticks` o 2 para ir `ticks` por delante de la del mundo. |
| `ticks` | `i32` | Ticks de reloj, 24.000 por día, menores que cero solo en el modo 2. Se ignora en el modo 0. |

Devuelve 0 si la operación se completa correctamente.

## player_set_weather

Muestra a un jugador su propio clima, en los mundos que tienen clima, tras una llamada exitosa. Nada cambia para el servidor ni para los demás, y los rayos siguen cayendo donde caen. Dura lo mismo que `player_set_time`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `weather` | `i32` | 0 despejado, 1 lluvia, 2 tormenta o -1 para el del mundo. |

Devuelve 0 si la operación se completa correctamente.

## player_teleport_cost_points

Como `player_teleport_cost`, pero el precio va en puntos de experiencia, que valen lo mismo en cualquier nivel. El jugador puede gastar los puntos hasta su nivel y los de su barra, no el total guardado. Los puntos se cobran solo si el teletransporte se realiza. Con cero usa `player_teleport`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `to` | [`layout:Location`](types.md#location) | El destino. |
| `points` | `i32` | Puntos que se cobrarán. Un coste negativo devuelve `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## player_give_levels

Tras una llamada exitosa, da niveles completos a un jugador vivo de esta región, como hace `/xp add <jugador> <niveles> levels`. La barra sigue igual de llena.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `levels` | `i32` | Niveles que se añaden. Una cantidad negativa quita niveles. Quitar más de los que tiene lo deja en el nivel 0 con la barra vacía. |

Devuelve 0 si la operación se completa correctamente.

## player_set_experience

Tras una llamada exitosa, sustituye el nivel, la barra y el total guardado de un jugador vivo y los envía al cliente. Lo que `player_experience` leyó antes se restaura con exactitud. No suena ninguna subida de nivel.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Nivel de 0 a 238609311, progreso desde 0 y menor que 1, y un total de al menos 0. |

Devuelve 0 si la operación se completa correctamente.

## player_show_experience

Muestra a un jugador otro nivel y otra barra, por ejemplo una cuenta atrás, sin cambiar su experiencia. Permanece hasta el siguiente envío de su experiencia real, como cuando cambia o el jugador reaparece. Para restaurarla, muestra lo que lee `player_experience`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `level` | `i32` | El nivel que se muestra, como mínimo 0. Con 0 no aparece ningún número. |
| `progress` | `f32` | Cuánto se muestra llena la barra, de 0 a 1. |

Devuelve 0 si la operación se completa correctamente.

## player_has_played

Indica si un jugador ya ha estado en este servidor, conectado o no: tiene datos guardados, o los tenía al entrar. `player_by_name` y `player_uuid` dan el UUID de un jugador desconectado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |

Devuelve 1 si se cumple la condición y 0 si no.

## player_op_level

El nivel de operador de un jugador, esté conectado o no.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |

Devuelve la cantidad. De 1 a 4, o 0 para un jugador que no es operador.

## player_sound

Reproduce un sonido para un jugador, con el nombre que usa `/playsound`, así que también funciona uno que solo está en un paquete de recursos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `sound` | `str` | El ID del sonido, como `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | El control de volumen con el que suena. |
| `at` | [`layout:Vec3`](types.md#vec3) | En qué punto del mundo del jugador. |
| `volume` | `f32` | Volumen, 1 para el normal. |
| `pitch` | `f32` | Tono, 1 para el normal. |

Devuelve 0 si la operación se completa correctamente.

## player_move_by

Mueve a un jugador una distancia dentro del mundo en el que está, como hace `/tp @s ~100 ~ ~`. Su cliente la suma al punto donde esté en ese momento y sigue caminando y mirando como antes, algo que `player_teleport` interrumpe. Por lo demás funciona como `player_teleport`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `by` | [`layout:Vec3`](types.md#vec3) | Cuánto en cada eje. |

Devuelve 0 si la operación se completa correctamente.

## player_set_suffix

Pone en cola un texto con marcado que se muestra después del nombre de un jugador como remitente del chat y en la lista de jugadores, detrás de lo que un equipo añade al nombre. En la etiqueta sobre su cabeza, que es una línea propia encima del nombre, va detrás del prefijo. Los equipos y los mensajes firmados quedan como están. Solo se muestra el sufijo de un plugin a la vez: ponerlo sustituye al de otro plugin. Se conserva al recargar el plugin y desaparece cuando el jugador se desconecta o el plugin se desactiva.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |
| `suffix` | `str` | Marcado de hasta 256 bytes sin caracteres de control, o vacío para borrar el sufijo del plugin. El de otro plugin se queda. |

Devuelve 0 si la operación se completa correctamente.

## player_suffix

Lee el sufijo que los plugins dieron a un jugador, de la instantánea del jugador. No incluye lo que un equipo añade detrás del nombre ni las escrituras pendientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador conectado. |

Resultado: `bytes`. El sufijo como componente de texto NBT, o un componente vacío si no hay sufijo.

## player_merchant_preview

Reserva ofertas futuras y envía la vista previa si sigue abierto el menú del mismo aldeano y el cliente anunció el canal. La carga contiene 0 si está vacía o 1 seguido de las ofertas en formato vanilla. Las ofertas se guardan y se desbloquean al subir de nivel. Sin `protocol` en `plugin.toml` devuelve `unsupported`. Las ofertas se generan en la posición del aldeano al solicitar la vista previa, sin ajustes por reputación ni Héroe de la aldea. Al reiniciar se pueden volver a sortear los mapas de exploración de vanilla hasta que se desbloquee su nivel. Entonces el servidor busca destinos en segundo plano desde la posición actual del aldeano. Las ofertas aparecen cuando los mapas están listos. Si no encuentra destino, el servidor prueba otra oferta sin usar del mismo conjunto. Solo se aplaza el modificador de mapa de exploración seguido del filtro de descarte de vanilla. Otros formatos de paquetes de datos pueden buscar durante el tick. Se conservan los lotes con mapas ya creados. Las cargas demasiado grandes se omiten sin error. Vuelve a solicitar la vista previa tras cada reinicio o subida de nivel. `not_found` sin menú abierto o con un canal sin registrar. `bad_argument` para un comerciante ambulante. `denied` si el plugin no puede usar el canal.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | ligada a la versión del protocolo |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Jugador con el menú de comercio abierto. |
| `channel` | `str` | Canal de juego registrado por el plugin. |

Devuelve 0 si la operación se completa correctamente.

## player_enchantment_seed

Lee la semilla con la que una mesa de encantamientos crea las ofertas de un jugador. Cambia cada vez que encanta. Excluye los cambios pendientes.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: `i32`. La semilla.

## player_set_enchantment_seed

Tras una llamada exitosa, asigna la semilla con la que una mesa de encantamientos crea las ofertas de un jugador. Una mesa que tenga abierta vuelve a crear sus ofertas en el siguiente tick. El mismo objeto, la misma semilla y las mismas librerías dan siempre las mismas ofertas. Asignar la semilla que ya tenía no cambia nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `seed` | `i32` | La semilla. Un jugador guardado con 0 recibe una aleatoria la próxima vez que entra. |

Devuelve 0 si la operación se completa correctamente.

## player_post_effects

Enumera en orden los efectos de posprocesado del jugador, incluidos los cambios de esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |

Resultado: `bytes`. Una lista NBT sin nombre de cadenas con los identificadores completos.

## player_set_post_effects

Reemplaza la lista si la llamada tiene éxito. Conserva la primera aparición de cada identificador. Una lista vacía quita todos los efectos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `effects` | `bytes` | Una lista NBT sin nombre de hasta 1024 cadenas. La entrada y la lista con los identificadores completos deben caber en 1 MiB cada una. |

Resultado: `bool`. Si la lista cambió.

## player_change_post_effect

Añade al final un efecto que falta o quita la primera coincidencia.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `effect` | `str` | Un identificador de efecto. Si se omite el espacio de nombres se usa `minecraft`. |
| `add` | `bool` | True para añadir, false para quitar. |

Resultado: `bool`. Si la lista cambió.

## player_resend_post_effects

Vuelve a enviar la lista actual si la llamada tiene éxito, aunque no haya cambiado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |

Devuelve 0 si la operación se completa correctamente.

## player_chunk_sent

Consulta el envío de un chunk del mundo del jugador sin cargarlo. Devuelve `stale_handle` para un jugador que se ha ido o que murió y no está en ningún mundo, `out_of_region` para uno en otra región, `wrong_phase` mientras su cliente se reconfigura o cambia de mundo, `not_found` mientras su vista se oculta al grabar o reproducir, y `unsupported` en una llamada que no puede acceder a su conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador en esta región. |
| `chunk_x` | `i32` | X del chunk. |
| `chunk_z` | `i32` | Z del chunk. |

Resultado: `bool`. Verdadero desde que el servidor envía el chunk y mientras lo considere enviado. No confirma la recepción.

## player_sent_chunks

Copia los chunks que el servidor ha enviado al jugador y aún considera enviados. La llamada debe tener acceso al jugador. Devuelve `stale_handle` para un jugador que se ha ido o que murió y no está en ningún mundo, `out_of_region` para uno en otra región, `wrong_phase` mientras su cliente se reconfigura o cambia de mundo, `not_found` mientras su vista se oculta al grabar o reproducir, y `unsupported` en una llamada que no puede acceder a su conexión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador en esta región. |

Resultado: `bytes`. Todos los valores van en little-endian: el tamaño de la cabecera como `u32` (ahora 32), la distancia de visión como `i32`, el identificador del mundo como `u64`, luego el centro X, el centro Z y el ancho como `i32` y 4 bytes a cero. Tras la cabecera hay un bit por chunk, primero el bit más bajo de cada byte, con relleno hasta 8 bytes: filas por X y dentro de cada fila por Z, desde el centro menos la mitad del ancho, redondeada hacia abajo. Un bit activo es un chunk enviado. Un ancho de 0 indica que aún no hay vista. Una versión posterior puede alargar la cabecera, así que salta tantos bytes como indique. `SentChunks.read` lo lee.

## player_spin_attack

Inicia el ataque giratorio del jugador cuando la llamada termina bien, o lo termina. El impulso, la elevación y el sonido del tridente son independientes. Devuelve `denied` si el jugador es espectador o va montado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Un jugador vivo en esta región. |
| `ticks` | `i32` | Duración en ticks, de 1 a 1200, o 0 para terminar el giro actual. |
| `damage` | `f32` | Daño base finito y no negativo, antes del tiempo de recarga y los demás modificadores. |
| `item` | `bytes` | Una pila NBT como arma independiente o una secuencia vacía de bytes si el jugador gira desarmado. |

Devuelve 0 si la operación se completa correctamente.

## player_teleport_request

Solicita teletransportar al jugador cuando estén listos los chunks de destino. Requiere una suscripción a `player_teleport_result`. Espera a la barrera incluso dentro de una región. Devuelve `wrong_phase` fuera de la llamada propia o sin suscripción y `budget_exceeded` con 8 viajes en espera para este jugador o 256 en el servidor, contando todos los plugins.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |
| `to` | [`layout:Location`](types.md#location) | El destino absoluto. |

Resultado: `i64`. Un número de solicitud positivo. Todavía no confirma la llegada.

## player_reconfigure

Solicita una nueva configuración para un jugador en partida. También requiere `modded_clients`. En la siguiente barrera del tick se atiende la primera solicitud de cada jugador. Tras sincronizar los registros, solo se ejecuta la tarea elegida de este plugin. Usa `config_task_finish` en su callback de red para reanudar el juego o rechazar al cliente. El éxito indica que la solicitud está en la cola. Devuelve `conflict` si el jugador está ocupado, `unsupported` si el cliente está traducido o pasa por una pasarela y durante una grabación, `denied` si la tarea es de otro plugin y `wrong_phase` si el jugador está muerto o ya se está configurando.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `task` | [`handle:config_task`](README.md#handles) | Una tarea de configuración registrada por este plugin. |

Devuelve 0 si la operación se completa correctamente.

## player_ally_rules

Lee las reglas temporales de alianza de este plugin para un jugador, incluidos los cambios de esta llamada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: `bytes`. Un compuesto NBT en formato de red con un compuesto por cada clave de regla, que contiene su `team`. Versiones posteriores pueden añadir campos.

## player_set_ally_rule

Añade o sustituye una regla para un jugador. Mientras exista el equipo indicado, las comprobaciones de alianza incluyen a sus criaturas y soportes para armaduras. La pertenencia al equipo y el PvP siguen igual. Una quinta clave entre todos los plugins devuelve `budget_exceeded`. Versiones posteriores pueden permitir más. Las reglas caducan al desconectarse, desactivar o recargar el plugin o reiniciar el servidor.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `key` | `str` | Una clave del espacio de nombres de este plugin, de hasta 128 bytes. |
| `team` | `str` | El nombre del equipo, de hasta 128 bytes: letras ASCII, dígitos, puntos, guiones bajos, guiones o signos más, como en `/team add`. |

Devuelve 0 si la operación se completa correctamente.

## player_remove_ally_rule

Elimina una regla de este plugin para el jugador. Si la clave no existe, no cambia nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `key` | `str` | Una clave del espacio de nombres de este plugin, de hasta 128 bytes. |

Devuelve 0 si la operación se completa correctamente.

## player_change_server

Envía a un jugador a otro servidor de la red con la conexión que ya tiene. El envío queda en cola. Cuando retorna el manejador o callback que hizo la llamada, se dispara `player_change_server`, y cancelarlo descarta el envío. El jugador sigue jugando aquí hasta que el otro servidor tenga sitio para él. Si no lo tiene, se queda y el chat le dice por qué. Devuelve `not_found` para un servidor que no está en la red, `bad_argument` para este mismo y `denied` en un manejador de `player_transfer` o `player_change_server`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `server` | `str` | El ID del servidor en `network.toml`. |

Devuelve 0 si la operación se completa correctamente.

## player_menu_view

Lee el menú confirmado durante una llamada de región o servidor con acceso al inventario. Devuelve `wrong_phase` durante el turno de una criatura, mientras un clic o una receta ocupa el menú, cuando faltan las entidades necesarias o si un servicio, un proveedor o `mob_ai` consulta una pantalla con seguimiento. Devuelve `denied` si la pantalla no tiene seguimiento o pertenece a otro complemento, `conflict` si el contenedor dejó de ser válido o adquirió una `LootTable`, `unsupported` para una pantalla de una instancia en vivo y `budget_exceeded` si supera 1 MiB.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |

Resultado: `bytes`. Un compuesto NBT sin nombre. La pila opcional `carried` acompaña a `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). El compuesto `contents` usa índices decimales y omite los huecos vacíos. Los campos adicionales dependen del menú. Se lee con `MenuView.read`. Los campos adicionales forman uno de estos grupos (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` contiene el ID del menú, `mount` para una montura o `inventory` para la cuadrícula de fabricación del jugador. El fabricador incluye las nueve entradas y excluye la ranura del resultado. Las versiones posteriores pueden añadir campos.

## player_sound_with

Como `player_sound` con ajustes opcionales. El paquete incluye el alcance fijo. El servidor lo envía al destinatario a cualquier distancia.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `sound` | `str` | El ID del sonido, como `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | El control de volumen con el que suena. |
| `at` | [`layout:Vec3`](types.md#vec3) | En qué punto del mundo del jugador. |
| `volume` | `f32` | Volumen, 1 para el normal. |
| `pitch` | `f32` | Tono, 1 para el normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Ajustes opcionales de variante, codificación y alcance del sonido. Deja en cero los campos que no uses. |

Devuelve 0 si la operación se completa correctamente.

## player_sky

Lee la hora y el clima configurados para un jugador, incluidos los cambios pendientes de esta llamada. La hora personal solo afecta al reloj predeterminado. Un jugador de otra región da `out_of_region`. Las versiones posteriores pueden añadir más valores a `mode` y `weather`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador de esta región. |

Resultado: `bytes`. Un compuesto NBT con `mode` y `ticks` de `player_set_time`, `weather` de `player_set_weather` (enteros) y `has_weather` (byte). Si hay un reloj predeterminado, `clock` contiene `name`, `ticks`, `fraction` y `rate` tal como los enviaría el servidor.

## player_profile_by_name

Encola una consulta de perfil por nombre de cuenta. Suscríbete primero a `player_profile_result`. No se admiten consultas desde proveedores, manejadores de servicios, autocompletado de comandos, instancias live o `server_stopping`, ni al retirar el plugin de la memoria.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | Entre uno y dieciséis caracteres ASCII, solo letras, dígitos y guiones bajos. La consulta por nombre puede leer un vínculo vigente con un UUID. No crea usuarios sin conexión ni modifica los usuarios guardados o su orden de uso reciente. |
| `cache_only` | `bool` | Consulta solo la caché. No inicies una petición de red. |

Resultado: `i64`. El número positivo que devuelve la consulta.

## player_profile_by_uuid

Encola una consulta de perfil por UUID. Suscríbete primero a `player_profile_result`. No se admiten consultas desde proveedores, manejadores de servicios, autocompletado de comandos, instancias live o `server_stopping`, ni al retirar el plugin de la memoria.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID de la cuenta. |
| `cache_only` | `bool` | Consulta solo la caché. No inicies una petición de red. |

Resultado: `i64`. El número positivo que devuelve la consulta.

## player_advancement

Lee el estado actual del jugador en un progreso. En una llamada en vivo incluye lo que la propia llamada acaba de conceder o retirar. Devuelve `bad_argument` si el ID no es válido, `not_found` si el progreso no existe, `budget_exceeded` si supera 1 MiB y `unsupported` en una llamada sin acceso a la conexión del jugador.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `id` | `str` | El ID del progreso. El espacio de nombres predeterminado es `minecraft`. |

Resultado: `bytes`. Un compuesto NBT sin nombre con la cadena `id`, el indicador de tipo byte `done` y la lista `criteria`. Cada criterio es un compuesto con la cadena `name` y, si el jugador lo tiene, el long `obtained` en milisegundos desde 1970 UTC. El juego guarda segundos enteros, así que los milisegundos se pierden cuando el estado se vuelve a cargar. Las versiones posteriores pueden añadir campos.

## player_counters

Lee lo que el servidor cuenta de un jugador: fuerza del ataque, tiempo inactivo, recogida de experiencia, agotamiento y advertencias de chilladores de sculk. Los cambios se ven cuando acaba el evento o el paso en que se hicieron.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:PlayerCounters`](types.md#playercounters). Los contadores actuales.

## player_counters_edit

Cambia los contadores elegidos de un jugador tras una llamada exitosa, todos o ninguno, cuando acaba el evento o el paso. No se envía nada al cliente, cuyo indicador de ataque lleva su propia cuenta.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | Los cambios. |

Devuelve 0 si la operación se completa correctamente.

## player_set_last_death

Fija el lugar donde murió por última vez un jugador, o lo olvida, tras una llamada exitosa. Su cliente lo sabe la próxima vez que entre, reaparezca o cambie de mundo, y desde entonces una brújula de recuperación apunta allí.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `world` | [`handle:world`](README.md#handles) | El mundo, cargado ahora, o 0 para olvidar el lugar. Puede ser un identificador nulo. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | El bloque, con Y de -2048 a 2047. Todo cero para olvidar el lugar. |

Devuelve 0 si la operación se completa correctamente.

## player_food_rates

Lee con qué frecuencia la comida cura a un jugador y el hambre lo daña, incluido lo que han fijado esta llamada y los manejadores anteriores.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: [`layout:FoodRates`](types.md#foodrates). Las frecuencias actuales.

## player_set_food_rates

Fija con qué frecuencia la comida cura a un jugador y el hambre lo daña tras una llamada exitosa, las tres frecuencias a la vez y para nadie más. Las lecturas las dan enseguida, y se aplican cuando acaba el evento o el paso. Duran hasta que el jugador muera o se vaya, o hasta un reinicio en caliente, y no se guardan.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | Las frecuencias. |

Devuelve 0 si la operación se completa correctamente.

## player_set_view

Establece lo que se cuenta al cliente de un jugador sobre otro jugador o una entidad, tras una llamada exitosa. Solo cambia el cliente. Los demás siguen viendo al objetivo, que se sigue moviendo, choca, golpea y recibe golpes. Cada plugin tiene su propia vista de un objetivo y el jugador recibe la que menos muestra, así que un objetivo vuelve a verse cuando ningún plugin lo retiene. Mientras está oculto, no llega nada de lo que un plugin muestre de él y el cliente no puede actuar sobre él con su ID. Una vista dura hasta que el plugin pone otra, se detiene o se recarga, hasta que uno de los dos jugadores se va o hasta que la entidad desaparece o se descarga. Poner una vista del propio jugador devuelve `bad_argument`. También `unlisted` para una entidad. Una entidad debe estar en esta región y otro jugador puede estar en cualquier sitio. Un plugin puede ocultar a un jugador hasta 1024 objetivos y uno más devuelve `budget_exceeded`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador cuyo cliente es, en esta región. |
| `target` | `u64` | El handle de un jugador o de una entidad. |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` termina la vista de este plugin. Un valor que este servidor no tiene devuelve `bad_argument`. |

Devuelve 0 si la operación se completa correctamente.

## player_view

Lee en qué dejan los plugins un objetivo para un jugador, con lo que esta llamada ha puesto. No dice si el objetivo está lo bastante cerca para verse. Un jugador que no está en la lista Tab por un objeto `tab_list` cuenta como `unlisted`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador cuyo cliente es, en esta región. |
| `target` | `u64` | El handle de un jugador o de una entidad, como para `player_set_view`. |

Resultado: `u32`. El `PlayerView` que recibe el jugador en los bits 0 a 7 y el de este plugin en los bits 8 a 15. Ignora los demás bits.

## player_set_list_order

Establece el lugar de un jugador en la lista Tab de todos, tras una llamada exitosa. Los números más altos van primero y todos empiezan en 0. Dura hasta que se vuelve a poner, el jugador se va o el plugin se detiene o se recarga. Si dos plugins lo ponen, cuenta el último.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `order` | `i32` | El orden, 0 como mínimo. 0 también termina el orden de este plugin. |

Devuelve 0 si la operación se completa correctamente.

## player_list_order

Lee el orden de un jugador en la lista Tab, con lo que esta llamada ha puesto.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |

Resultado: `i32`. El orden, 0 salvo que un plugin haya puesto otro.

## player_show_blocks

Muestra a un jugador, una sola vez, otros bloques en lugar de los reales. Nada cambia para el servidor ni para los demás. Cada uno permanece hasta que el cliente del jugador vuelve a recibir ese bloque, como cuando cambia, el jugador lo usa, se reenvía su chunk o el jugador está de pie sobre él sin que haya nada en realidad. Romper uno donde en realidad no hay nada solo lo quita un momento. Un bloque falso de un objeto en ese lugar queda por encima. Omite los bloques por encima o por debajo del mundo y los de chunks que el cliente no tiene. Devuelve `bad_argument` con más de 4096 bloques, bytes que no forman filas completas, un estado que no existe o una posición fuera de los límites del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `blocks` | `bytes` | Una fila de 16 bytes por bloque, little-endian: X, Y y Z como `i32` y luego el estado de bloque como `u32`, o 0xFFFFFFFF para lo que el jugador vería ahí sin esta llamada. Si dos filas indican el mismo lugar, cuenta la última. |

Devuelve 0 si la operación se completa correctamente.

## player_show_block_entity

Muestra a un jugador, una sola vez, otros datos en una entidad de bloque, como el texto de un cartel. El cliente los ignora si no encajan con el bloque que tiene ahí, así que muestra antes el bloque. Solo se envían los campos que los clientes reciben normalmente. Duran hasta que el cliente recibe otros datos u otro bloque en ese lugar, o el jugador lo rompe. Se omiten donde se omitiría un bloque de `player_show_blocks` o donde hay un bloque falso de un objeto. Devuelve `bad_argument` para un tipo del que los clientes no reciben nada, como un cofre, o una posición fuera de los límites del mundo, y `bad_layout` para bytes que no son una única etiqueta NBT.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Dónde está el bloque, en el mundo del jugador. |
| `nbt` | `bytes` | Los datos como compuesto NBT, tal como los devuelve `block_entity_nbt_read`. Su `id` es el tipo. |

Devuelve 0 si la operación se completa correctamente.

## player_show_destroy_progress

Muestra a un jugador, una sola vez, grietas en un bloque, como si algo lo estuviera rompiendo. El cliente las quita a los 20 segundos si no las vuelve a recibir, y para cada causante o número solo las muestra en un bloque a la vez. No hace nada por encima ni por debajo del mundo, ni en un chunk que el cliente no tiene. Devuelve `bad_argument` para un progreso fuera de -1 a 9 o una posición fuera de los límites del mundo.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador, en esta región. |
| `breaker` | [`handle:entity`](README.md#handles) | Quién parece romperlo, en esta región, o un valor nulo para usar `number`. Puede ser un identificador nulo. |
| `number` | `i32` | De quién son las grietas si no se indica quién rompe el bloque: un número propio del plugin por debajo de 0, o el ID de red de una entidad. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Dónde está el bloque, en el mundo del jugador. |
| `progress` | `i32` | De 0 a 9, o -1 para quitarlas. |

Devuelve 0 si la operación se completa correctamente.

## player_show_equipment

Muestra a un jugador, una sola vez, otro equipo en una entidad viva. La entidad conserva lo que tiene. Una ranura sigue así hasta que cambia lo que contiene en realidad o el cliente del jugador pierde de vista a la entidad. No hace nada si el cliente no tiene la entidad. Devuelve `bad_argument` para algo que no es una entidad viva, una ranura desconocida o una pila que no se puede leer, `bad_layout` para bytes que no son una única etiqueta NBT, `stale_handle` para un observador que se ha ido o está muerto, y `out_of_region` si la entidad o el observador está fuera de la región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El observador, en esta región. |
| `entity` | [`handle:entity`](README.md#handles) | De quién es el equipo, en esta región. Puede ser el propio observador. |
| `equipment` | `bytes` | Un compuesto de pilas como las que devuelve `item_make`, por ranura: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` y `saddle`. Un compuesto vacío muestra la ranura vacía, y una ranura omitida se queda como está. Sin ninguna ranura, vuelve a mostrar lo que la entidad tiene en realidad. |

Devuelve 0 si la operación se completa correctamente.

## player_show_effect

Muestra a un jugador, una sola vez, un efecto de estado en una entidad viva, sin aplicárselo. El cliente no quita un efecto cuando se acaba su tiempo, así que muestra que ha desaparecido cuando termines. No hace nada si el cliente no tiene la entidad. Devuelve `bad_argument` para algo que no es una entidad viva o un número fuera de su intervalo, `bad_handle` para algo que no es un efecto de estado, `stale_handle` para un observador que se ha ido o está muerto, y `out_of_region` si la entidad o el observador está fuera de la región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El observador, en esta región. |
| `entity` | [`handle:entity`](README.md#handles) | Quién parece tenerlo, en esta región. Puede ser el propio observador. |
| `effect` | [`handle:registry_entry`](README.md#handles) | El efecto de estado. |
| `duration` | `i32` | La duración en ticks, al menos 1, -1 para que no termine, o 0 para mostrar que ha desaparecido. |
| `amplifier` | `i32` | El nivel menos uno, de 0 a 255. |
| `flags` | `u32` | Bits admitidos: 1 ambiental, 2 muestra partículas, 4 muestra el icono. No admite otros bits. |

Devuelve 0 si la operación se completa correctamente.

## player_show_entity_event

Reproduce para un jugador, una sola vez, un evento de una entidad, como 35 para el uso de un tótem. En el servidor no ocurre nada. No hace nada si el cliente no tiene la entidad. Devuelve `bad_argument` para un número mayor que 127, para 21 en algo que no sea un guardián y para 63 en algo que no sea un sniffer, porque el cliente perdería la conexión, `stale_handle` para un observador que se ha ido o está muerto, y `out_of_region` si la entidad o el observador está fuera de la región.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El observador, en esta región. |
| `entity` | [`handle:entity`](README.md#handles) | De quién es el evento, en esta región. Puede ser el propio observador. |
| `event` | `u32` | El número del evento, de 0 a 127. |

Devuelve 0 si la operación se completa correctamente.
