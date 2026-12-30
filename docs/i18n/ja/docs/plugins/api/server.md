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

すべてのオンラインプレイヤー、または指定権限を持つオンラインプレイヤーにシステムメッセージを送ります。同じティックのバリアで配信します。`plugin_broadcast` の処理中は、ハンドラーが呼び出したサービス内も含めて `denied` を返します。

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

## server_plugins

有効なプラグインを読み込み順に一覧にします。新しいバージョンは引き継ぎが完了した時点で一覧に現れます。1 MiB を超えると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. 1 行に 1 組の `id version`。行のそれより後ろにあるデータは読み飛ばしてください。今後のバージョンで追加される可能性があります。ビルドメタデータは省きます。有効なプラグインがなければ空です。

## server_ticking_worlds

この呼び出しが、サーバーがいずれかのワールドのティックを処理している途中かどうかを返します。停止中のティックも含みます。ネストした呼び出しでも同じフェーズを参照します。`tick_start` と `tick_end` はどちらもこの処理の外で実行されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

該当する場合は 1、そうでなければ 0 を返します。

## server_pause_hold

このプラグインが無人時の一時停止を抑止するかを指定します。`on_load`、グローバルコマンド、グローバルタスク以外では `wrong_phase` を返します。`live` プラグインのコマンドでも同じなので、代わりにグローバルタスクを予約してください。呼び出しが成功した場合に限り、その中の最後の要求が有効になります。コマンドが不明または失敗を報告した場合は変わりません。プラグインの無効化や置き換えで要求が解除されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `ticks` | `u32` | 継続するサーバーのティック数、または `PauseHold` の値です。このプラグインの前の要求の残りを置き換え、他のプラグインの要求には影響しません。 |

成功時は 0 を返します。

## server_paused

サーバーが無人のときの一時停止について、直近の判定結果を返します。読み取ってもカウントダウンは変わりません。停止を防ぐ要求は次の判定で反映されます。`/tick freeze` とは独立しています。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

該当する場合は 1、そうでなければ 0 を返します。

## network_servers

このサーバーが属するネットワークのサーバー。このサーバー自身も含み、`network.toml` での順に並びます。ネットワークに属さないサーバーでは空です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 無名の NBT リストで、サーバーごとに 1 つのコンパウンドがあります。文字列 `id` と `name`、バイト `entry` と `here` を持ち、それぞれ新しいプレイヤーが入るサーバーとこのサーバーで 1 になります。

## plugin_description

有効なプラグインの説明を読み、現在有効なバージョンに対して依存関係を確認します。再読み込み中は新しい版が引き継ぐまで以前の説明が見えます。 無効な ID には `bad_argument`、プラグインが存在しないか無効な場合には `not_found` を返します。 依存関係は 128 件、バージョン比較は 512 回までです。調べるテキストと結果はそれぞれ 64 KiB が上限です。上限を超えると `budget_exceeded` を返します。`server_plugins` は引き続き使えます。プラグインは `on_load` の中で自分自身の新しい説明をまだ読めません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | プラグインの正確な ID。 |

結果: `bytes`. 名前のない NBT コンパウンド 1 個。文字列 `id`, `name`, `version`。long 値 2 個 `api_major`, `api_minor`。任意の文字列 `mc_version`。バイト型のフラグ `reloadable`。ID 順のコンパウンドのリスト `dependencies` (`id`, `soft`, `state`)。`state` (次のいずれか `absent`, `mismatch`, `matched`)。今後のバージョンで状態が増えることがあります。

## server_build

実行中のサーバーのゲーム、プロトコル、API のバージョンと、ビルド時に埋め込まれた公開リリース情報を読み取ります。ローカルビルドには情報がない場合があります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 名前のない NBT コンパウンド。文字列 `channel` と `game_version`、int の `protocol`、long の `api_major` と `api_minor`、省略可能な文字列 `tag`、`commit`、`commit_time`、`base_time`。`channel` は `release`、`nightly`、`maintenance`、`custom`、`dev` のいずれかで、今後のバージョンで増えることがあります。`tag` は `v1.1.0` のようなリリースタグ、`commit` は完全なコミットハッシュです。日時は `2026-12-25T03:27:28Z` のような UTC です。

## server_play_settings

この呼び出しの開始時点で有効なゲーム設定を読み取ります。サーバーの情報がまだ利用できない場合は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.177 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_server_play_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layout:ServerPlaySettings`](types.md#serverplaysettings). 距離、上限、スイッチ。アドレスやファイルパスは返しません。
