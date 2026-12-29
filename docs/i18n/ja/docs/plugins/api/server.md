---
title: サーバー、時刻、乱数
description: ゲーム内時間とオンラインのプレイヤーを読み取り、全員にメッセージを送り、リプレイしても同じになる乱数を取得します。
---

# サーバー、時刻、乱数

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ゲーム内時間、ティックの実時刻、プレイヤーディレクトリ、ブロードキャスト、プラグイン固有の決定的乱数ストリーム (D44)。

## server_tick

ワールド作成からのティック数。バニラのゲーム内時間です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

結果: `i64`. ゲーム内時間。

## server_now_millis

ティック開始時に一度だけ読み取って入力ログに記録した実時刻。同じティックの呼び出し元には同じ時刻が見え、`--replay` でも再現されます (D44)。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

結果: `i64`. Unix エポックからのミリ秒数。

## server_players

このティックの開始時点のプレイヤーディレクトリ。順序は固定です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layouts:PlayerInfo`](types.md#playerinfo). オンラインプレイヤーごとに 1 レコード。

## server_broadcast

すべてのオンラインプレイヤー、または指定権限を持つオンラインプレイヤーにシステムメッセージを送ります。同じティックのバリアで配信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `bytes` | NBT テキストコンポーネントで表したメッセージ。 |
| `permission` | `str` | プレイヤーに必要な権限ノード。空なら全員が対象です。 |

成功時は 0 を返します。

## server_protocol

サーバーが使用するプロトコルのバージョン。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

結果: `u32`. プロトコルのバージョン番号。

## server_game_version

サーバーが稼働している Minecraft バージョン。例: `26.4`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. バージョン名。

## random_u64

このリージョン、グローバルインスタンス、またはこのチャンク段階でのプラグイン固有の乱数ストリームの次の値。シードは決定的です (D44)。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

結果: `u64`. 64 ビットの乱数。

## random_bytes

`random_u64` と同じ乱数ストリームのバイト列。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `len` | `u32` | バイト数。 |

結果: `bytes`. `len` バイトの乱数。

## server_worlds

ロード済みのすべてのワールドを、建築可能な高さとともに返します。先頭はオーバーワールドです。ワールドの名前は `world_name` で取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layouts:WorldInfo`](types.md#worldinfo). ワールドごとに 1 件のレコード。

## server_online_mode

サーバーがプレイヤーのアカウントを Mojang に確認するかどうか（`online-mode`）。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

該当する場合は 1、そうでなければ 0 を返します。

## server_max_players

サーバーが受け入れるプレイヤーの数（`max-players`）。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

件数を返します。 プレイヤーの最大数。

## server_level_name

ワールドのフォルダー名（`level-name`）。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. `world` などの名前。

## server_pause_hold

このプラグインが無人時の一時停止を抑止するかを指定します。`on_load`、グローバルコマンド、グローバルタスク以外では `wrong_phase` を返します。呼び出しが成功した場合に限り、その中の最後の要求が有効になります。コマンドが不明または失敗を報告した場合は変わりません。プラグインの無効化や置き換えで要求が解除されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.96 | global, server, live | `pause_hold` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `on` | `bool` | `true` で無人時もティックを継続し、`false` でこのプラグインの要求だけを解除します。 |

成功時は 0 を返します。

## server_paused

サーバーが無人のときの一時停止について、直近の判定結果を返します。読み取ってもカウントダウンは変わりません。停止を防ぐ要求は次の判定で反映されます。`/tick freeze` とは独立しています。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.96 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

該当する場合は 1、そうでなければ 0 を返します。
