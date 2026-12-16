---
title: Server, time and randomness
description: The calcite_v1 functions in the server group.
---

# Server, time and randomness

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Game time, the tick's wall clock, the player directory, broadcasts and the plugin's own deterministic random streams (D44).

## server_tick

Ticks since the world was created, vanilla's game time.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

結果: `i64`. The game time.

## server_now_millis

The wall clock read once at the start of this tick and recorded in the input log, so every caller in a tick sees the same time and `--replay` reproduces it (D44).

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

結果: `i64`. Milliseconds since the Unix epoch.

## server_players

The player directory as of the start of this tick, in a fixed order.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layouts:PlayerInfo`](types.md#playerinfo). One record per online player.

## server_broadcast

Sends a system message to every online player, or every one with a permission. It fans out at the barrier, in the same tick.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `bytes` | The message, as an NBT text component. |
| `permission` | `str` | The permission node a player needs, or empty for everyone. |

成功時は 0 を返します。

## server_protocol

The protocol version this server speaks.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

結果: `u32`. The protocol version number.

## server_game_version

The Minecraft version this server runs, such as `26.4`.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. The version name.

## random_u64

The next value from the plugin's own random stream in this region, the global instance, or this chunk stage, seeded deterministically (D44).

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

結果: `u64`. 64 random bits.

## random_bytes

Bytes from the same stream as `random_u64`.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `len` | `u32` | How many bytes. |

結果: `bytes`. `len` random bytes.
