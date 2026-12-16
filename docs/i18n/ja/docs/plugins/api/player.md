---
title: Players
description: The calcite_v1 functions in the player group.
---

# Players

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Players by handle: names, locations, messages, teleports, game modes and connections.

## player_by_uuid

A player the server has seen, online or not, by UUID.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | The UUID. |

結果: [`handle:player`](README.md#handles). The player.

## player_by_name

A player the server has seen, by name, ignoring case.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | The name. |

結果: [`handle:player`](README.md#handles). The player.

## player_name

A player's name.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

結果: `str`. The name.

## player_uuid

A player's UUID.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

結果: [`layout:Uuid`](types.md#uuid). The UUID.

## player_online

Whether a player is online, as of the start of this tick.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

該当する場合は 1、そうでなければ 0 を返します。

## player_send

Sends a player a system message, or a line over the hotbar.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `text` | `bytes` | The message, as an NBT text component. |
| `overlay` | `bool` | Show it over the hotbar rather than in chat. |

成功時は 0 を返します。

## player_location

Where a player is and which way they face.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

結果: [`layout:Location`](types.md#location). The location.

## player_teleport

Asks to teleport a player. Within the region it happens at once; otherwise the player is handed over at the barrier, after the destination chunks load.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `to` | [`layout:Location`](types.md#location) | Where to. |

成功時は 0 を返します。

## player_game_mode

A player's game mode.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

結果: [`enum:GameMode`](types.md#gamemode). The game mode.

## player_set_game_mode

Changes a player's game mode, as `/gamemode` does.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | The new game mode. |

成功時は 0 を返します。

## player_kick

Disconnects a player with a reason.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `reason` | `bytes` | The reason, as an NBT text component. |

成功時は 0 を返します。

## player_locale

The language a player's client is set to.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

結果: `str`. The locale, such as `en_us`.

## player_inventory

A player's own inventory, 41 slots: 0 to 8 the hotbar, 9 to 35 the rest, 36 to 39 the feet, legs, chest and head, and 40 the off hand. Changes are applied when the call returns.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

結果: [`handle:inventory`](README.md#handles). The inventory, valid for this invocation.

## player_connection

A player's connection, for custom payloads and raw packets.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |

結果: [`handle:connection`](README.md#handles). The connection.

## player_transfer

Sends a player to another server, as `/transfer` does. The send is queued: once the handler or callback that made the call returns, `player_transfer` fires as it does for `/transfer`, and a cancel drops the send. The caller sees the outcome in its own `player_transfer` handler.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `server` | `str` | The server's host name or address. |
| `port` | `u32` | The server's port. |

成功時は 0 を返します。

## team_create

Queue creation of a persistent scoreboard team if absent.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | Team name, 1 to 16 ASCII letters, digits, dots, underscores or hyphens. |

成功時は 0 を返します。

## team_remove

Queue removal of a real team and its memberships if present.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | Team name. |

成功時は 0 を返します。

## team_format

Queue a real team's formatting. Missing teams are ignored. Other team options stay unchanged.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | Team name. |
| `color` | `i32` | Vanilla color 0 to 15, or -1 to reset. |
| `prefix` | `str` | Markup before each member's name, up to 256 bytes. |
| `suffix` | `str` | Markup after each member's name, up to 256 bytes. |

成功時は 0 を返します。

## player_set_team

Queue a real membership change, replacing any previous team. Missing teams are ignored.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `team` | `str` | Team name, or empty to leave. |

成功時は 0 を返します。

## player_set_prefix

Queue a session prefix for the chat sender, tab list and a separate overhead label. Does not touch teams or signed content.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `prefix` | `str` | Markup up to 256 bytes, or empty to clear your prefix. |

成功時は 0 を返します。

## player_set_op_level

Queue a session-only operator level until cleared, disconnected or unloaded. Does not write ops.json.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region | `session_op` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |
| `level` | `i32` | Effective operator level, 0 through 4. |

成功時は 0 を返します。

## player_clear_op_level

Queue removal of your override, restoring the current persistent operator level.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region | `session_op` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Online player. |

成功時は 0 を返します。

## player_entity

Returns a local player's entity for `entity_snapshot`. Respawning, changing worlds or disconnecting invalidates the handle. Other entity calls may return `unsupported`.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

結果: [`handle:entity`](README.md#handles). The player's entity.

## player_abilities

A player's abilities: whether they may fly and are flying, whether they're invulnerable, and their flying and walking speeds.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

結果: [`layout:Abilities`](types.md#abilities). The abilities.

## player_set_abilities

Changes a player's abilities and sends them to their client on successful return. Reads reflect ability and game mode changes in call order. A mode change updates the flags but keeps both speeds. When entering creative, the server checks for a landing near the ground at commit.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Only bits 0 through 3 are valid. Flying requires may fly. Both speeds must be finite and between 0 and 1 inclusive. |

成功時は 0 を返します。

## player_heal

呼び出しに成功すると、このリージョンの生存中のプレイヤーの体力を、現在の最大値を超えない範囲で回復します。体力の変化は通常のプレイヤーティックでクライアントに送信されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `amount` | `f32` | 加える体力。有限かつ非負でなければなりません。死亡したプレイヤーは復活しません。 |

成功時は 0 を返します。

## player_play_sound

呼び出し元のリージョンにいるこのプレイヤーだけに音を送信します。サーバー側では距離を確認しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 効果の送信先となるプレイヤー。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | サウンドイベント。 |
| `at` | [`layout:Vec3`](types.md#vec3) | プレイヤーのワールド内の位置。 |
| `volume` | `f32` | 音量。1 が標準です。 |
| `pitch` | `f32` | ピッチ。1 が標準です。 |

成功時は 0 を返します。

## player_particles

呼び出し元のリージョンにいるこのプレイヤーだけにパーティクルを送信します。サーバー側では距離を確認しません。オプションが必要なパーティクルの種類では `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 効果の送信先となるプレイヤー。 |
| `particle` | [`handle:registry_entry`](README.md#handles) | パーティクルの種類。 |
| `at` | [`layout:Vec3`](types.md#vec3) | プレイヤーのワールド内の位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 各軸方向の広がり。 |
| `count` | `i32` | パーティクルの数。 |
| `speed` | `f32` | パーティクルの速さ。 |

成功時は 0 を返します。
