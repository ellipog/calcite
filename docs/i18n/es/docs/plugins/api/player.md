---
title: Players
description: The calcite_v1 functions in the player group.
---

# Players

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Players by handle: names, locations, messages, teleports, game modes and connections.

## player_by_uuid

A player the server has seen, online or not, by UUID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | The UUID. |

Resultado: [`handle:player`](README.md#handles). The player.

## player_by_name

A player the server has seen, by name, ignoring case.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `name` | `str` | The name. |

Resultado: [`handle:player`](README.md#handles). The player.

## player_name

A player's name.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

Resultado: `str`. The name.

## player_uuid

A player's UUID.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

Resultado: [`layout:Uuid`](types.md#uuid). The UUID.

## player_online

Whether a player is online, as of the start of this tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

Devuelve 1 si se cumple la condición y 0 si no.

## player_send

Sends a player a system message, or a line over the hotbar.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `text` | `bytes` | The message, as an NBT text component. |
| `overlay` | `bool` | Show it over the hotbar rather than in chat. |

Devuelve 0 si la operación se completa correctamente.

## player_location

Where a player is and which way they face.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Resultado: [`layout:Location`](types.md#location). The location.

## player_teleport

Asks to teleport a player. Within the region it happens at once; otherwise the player is handed over at the barrier, after the destination chunks load.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `to` | [`layout:Location`](types.md#location) | Where to. |

Devuelve 0 si la operación se completa correctamente.

## player_game_mode

A player's game mode.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Resultado: [`enum:GameMode`](types.md#gamemode). The game mode.

## player_set_game_mode

Changes a player's game mode, as `/gamemode` does.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | The new game mode. |

Devuelve 0 si la operación se completa correctamente.

## player_kick

Disconnects a player with a reason.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `reason` | `bytes` | The reason, as an NBT text component. |

Devuelve 0 si la operación se completa correctamente.

## player_locale

The language a player's client is set to.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

Resultado: `str`. The locale, such as `en_us`.

## player_inventory

A player's own inventory, 41 slots: 0 to 8 the hotbar, 9 to 35 the rest, 36 to 39 the feet, legs, chest and head, and 40 the off hand. Changes are applied when the call returns.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Resultado: [`handle:inventory`](README.md#handles). The inventory, valid for this invocation.

## player_connection

A player's connection, for custom payloads and raw packets.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

Resultado: [`handle:connection`](README.md#handles). The connection.

## player_transfer

Sends a player to another server, as `/transfer` does. The send is queued: once the handler or callback that made the call returns, `player_transfer` fires as it does for `/transfer`, and a cancel drops the send. The caller sees the outcome in its own `player_transfer` handler.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `server` | `str` | The server's host name or address. |
| `port` | `u32` | The server's port. |

Devuelve 0 si la operación se completa correctamente.

## team_create

Queue creation of a persistent scoreboard team if absent.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | Team name, 1 to 16 ASCII letters, digits, dots, underscores or hyphens. |

Devuelve 0 si la operación se completa correctamente.

## team_remove

Queue removal of a real team and its memberships if present.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | Team name. |

Devuelve 0 si la operación se completa correctamente.

## team_format

Queue a real team's formatting. Missing teams are ignored. Other team options stay unchanged.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `team` | `str` | Team name. |
| `color` | `i32` | Vanilla color 0 to 15, or -1 to reset. |
| `prefix` | `str` | Markup before each member's name, up to 256 bytes. |
| `suffix` | `str` | Markup after each member's name, up to 256 bytes. |

Devuelve 0 si la operación se completa correctamente.

## player_set_team

Queue a real membership change, replacing any previous team. Missing teams are ignored.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region | `world_write` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `team` | `str` | Team name, or empty to leave. |

Devuelve 0 si la operación se completa correctamente.

## player_set_prefix

Queue a session prefix for the chat sender, tab list and a separate overhead label. Does not touch teams or signed content.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region | `virtual` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `prefix` | `str` | Markup up to 256 bytes, or empty to clear your prefix. |

Devuelve 0 si la operación se completa correctamente.

## player_set_op_level

Queue a session-only operator level until cleared, disconnected or unloaded. Does not write ops.json.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region | `session_op` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `level` | `i32` | Effective operator level, 0 through 4. |

Devuelve 0 si la operación se completa correctamente.

## player_clear_op_level

Queue removal of your override, restoring the current persistent operator level.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region | `session_op` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |

Devuelve 0 si la operación se completa correctamente.

## player_entity

Returns a local player's entity for `entity_snapshot`. Respawning, changing worlds or disconnecting invalidates the handle. Other entity calls may return `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Resultado: [`handle:entity`](README.md#handles). The player's entity.

## player_abilities

A player's abilities: whether they may fly and are flying, whether they're invulnerable, and their flying and walking speeds.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

Resultado: [`layout:Abilities`](types.md#abilities). The abilities.

## player_set_abilities

Changes a player's abilities and sends them to their client on successful return. Reads reflect ability and game mode changes in call order. A mode change updates the flags but keeps both speeds. When entering creative, the server checks for a landing near the ground at commit.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Only bits 0 through 3 are valid. Flying requires may fly. Both speeds must be finite and between 0 and 1 inclusive. |

Devuelve 0 si la operación se completa correctamente.

## player_heal

Tras una llamada exitosa, cura a un jugador vivo de esta región sin superar su salud máxima actual. El tick normal del jugador envía al cliente cualquier cambio de salud.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region | `world_write` | `core` | independiente de la versión del protocolo |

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
| 166 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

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

Envía partículas solo a este jugador de la región que hace la llamada, sin comprobar la distancia en el servidor. Los tipos de partículas que requieren opciones devuelven `unsupported`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region | ninguna | `core` | independiente de la versión del protocolo |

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
