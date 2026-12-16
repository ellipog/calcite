---
title: Players
description: The calcite_v1 functions in the player group.
---

# Players

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Players by handle: names, locations, messages, teleports, game modes and connections.

## player_by_uuid

A player the server has seen, online or not, by UUID.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | The UUID. |

结果： [`handle:player`](README.md#handles). The player.

## player_by_name

A player the server has seen, by name, ignoring case.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | The name. |

结果： [`handle:player`](README.md#handles). The player.

## player_name

A player's name.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

结果： `str`. The name.

## player_uuid

A player's UUID.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

结果： [`layout:Uuid`](types.md#uuid). The UUID.

## player_online

Whether a player is online, as of the start of this tick.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

是则返回 1，否则返回 0。

## player_send

Sends a player a system message, or a line over the hotbar.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `text` | `bytes` | The message, as an NBT text component. |
| `overlay` | `bool` | Show it over the hotbar rather than in chat. |

成功时返回 0。

## player_location

Where a player is and which way they face.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

结果： [`layout:Location`](types.md#location). The location.

## player_teleport

Asks to teleport a player. Within the region it happens at once; otherwise the player is handed over at the barrier, after the destination chunks load.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `to` | [`layout:Location`](types.md#location) | Where to. |

成功时返回 0。

## player_game_mode

A player's game mode.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

结果： [`enum:GameMode`](types.md#gamemode). The game mode.

## player_set_game_mode

Changes a player's game mode, as `/gamemode` does.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | The new game mode. |

成功时返回 0。

## player_kick

Disconnects a player with a reason.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `reason` | `bytes` | The reason, as an NBT text component. |

成功时返回 0。

## player_locale

The language a player's client is set to.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

结果： `str`. The locale, such as `en_us`.

## player_inventory

A player's own inventory, 41 slots: 0 to 8 the hotbar, 9 to 35 the rest, 36 to 39 the feet, legs, chest and head, and 40 the off hand. Changes are applied when the call returns.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

结果： [`handle:inventory`](README.md#handles). The inventory, valid for this invocation.

## player_connection

A player's connection, for custom payloads and raw packets.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

结果： [`handle:connection`](README.md#handles). The connection.

## player_transfer

Sends a player to another server, as `/transfer` does. The send is queued: once the handler or callback that made the call returns, `player_transfer` fires as it does for `/transfer`, and a cancel drops the send. The caller sees the outcome in its own `player_transfer` handler.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `server` | `str` | The server's host name or address. |
| `port` | `u32` | The server's port. |

成功时返回 0。

## team_create

Queue creation of a persistent scoreboard team if absent.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | Team name, 1 to 16 ASCII letters, digits, dots, underscores or hyphens. |

成功时返回 0。

## team_remove

Queue removal of a real team and its memberships if present.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | Team name. |

成功时返回 0。

## team_format

Queue a real team's formatting. Missing teams are ignored. Other team options stay unchanged.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | Team name. |
| `color` | `i32` | Vanilla color 0 to 15, or -1 to reset. |
| `prefix` | `str` | Markup before each member's name, up to 256 bytes. |
| `suffix` | `str` | Markup after each member's name, up to 256 bytes. |

成功时返回 0。

## player_set_team

Queue a real membership change, replacing any previous team. Missing teams are ignored.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `team` | `str` | Team name, or empty to leave. |

成功时返回 0。

## player_set_prefix

Queue a session prefix for the chat sender, tab list and a separate overhead label. Does not touch teams or signed content.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `prefix` | `str` | Markup up to 256 bytes, or empty to clear your prefix. |

成功时返回 0。

## player_set_op_level

Queue a session-only operator level until cleared, disconnected or unloaded. Does not write ops.json.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region | `session_op` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `level` | `i32` | Effective operator level, 0 through 4. |

成功时返回 0。

## player_clear_op_level

Queue removal of your override, restoring the current persistent operator level.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region | `session_op` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |

成功时返回 0。

## player_entity

Returns a local player's entity for `entity_snapshot`. Respawning, changing worlds or disconnecting invalidates the handle. Other entity calls may return `unsupported`.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

结果： [`handle:entity`](README.md#handles). The player's entity.

## player_abilities

A player's abilities: whether they may fly and are flying, whether they're invulnerable, and their flying and walking speeds.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

结果： [`layout:Abilities`](types.md#abilities). The abilities.

## player_set_abilities

Changes a player's abilities and sends them to their client on successful return. Reads reflect ability and game mode changes in call order. A mode change updates the flags but keeps both speeds. When entering creative, the server checks for a landing near the ground at commit.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Only bits 0 through 3 are valid. Flying requires may fly. Both speeds must be finite and between 0 and 1 inclusive. |

成功时返回 0。

## player_heal

调用成功后为本区域内仍存活的玩家恢复生命值，不超过当前上限。常规玩家刻处理会将生命值变化发送给客户端。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域内的玩家。 |
| `amount` | `f32` | 要增加的生命值，必须为有限且非负的数。不会复活已死亡的玩家。 |

成功时返回 0。

## player_play_sound

仅向调用区域内的这名玩家发送声音，不在服务器端检查距离。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 接收效果的玩家。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | 声音事件。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 玩家所在世界中的位置。 |
| `volume` | `f32` | 音量，1 为正常值。 |
| `pitch` | `f32` | 音高，1 为正常值。 |

成功时返回 0。

## player_particles

仅向调用区域内的这名玩家发送粒子，不在服务器端检查距离。需要选项的粒子类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 接收效果的玩家。 |
| `particle` | [`handle:registry_entry`](README.md#handles) | 粒子类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 玩家所在世界中的位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 在各坐标轴上的散布范围。 |
| `count` | `i32` | 粒子数量。 |
| `speed` | `f32` | 粒子速度。 |

成功时返回 0。
