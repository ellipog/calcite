---
title: Server, time and randomness
description: The calcite_v1 functions in the server group.
---

# Server, time and randomness

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Game time, the tick's wall clock, the player directory, broadcasts and the plugin's own deterministic random streams (D44).

## server_tick

Ticks since the world was created, vanilla's game time.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. The game time.

## server_now_millis

The wall clock read once at the start of this tick and recorded in the input log, so every caller in a tick sees the same time and `--replay` reproduces it (D44).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

Resultado: `i64`. Milliseconds since the Unix epoch.

## server_players

The player directory as of the start of this tick, in a fixed order.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: [`layouts:PlayerInfo`](types.md#playerinfo). One record per online player.

## server_broadcast

Sends a system message to every online player, or every one with a permission. It fans out at the barrier, in the same tick.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | The message, as an NBT text component. |
| `permission` | `str` | The permission node a player needs, or empty for everyone. |

Devuelve 0 si la operación se completa correctamente.

## server_protocol

The protocol version this server speaks.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

Resultado: `u32`. The protocol version number.

## server_game_version

The Minecraft version this server runs, such as `26.4`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. The version name.

## random_u64

The next value from the plugin's own random stream in this region, the global instance, or this chunk stage, seeded deterministically (D44).

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

Resultado: `u64`. 64 random bits.

## random_bytes

Bytes from the same stream as `random_u64`.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `len` | `u32` | How many bytes. |

Resultado: `bytes`. `len` random bytes.
