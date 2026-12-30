---
title: プレイヤー
description: プレイヤーを検索し、名前と位置を読み取り、メッセージの送信、テレポート、回復、状態の変更を行います。
---

# プレイヤー

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ハンドルで扱うプレイヤー。名前、位置、メッセージ、テレポート、ゲームモード、接続。

## player_by_uuid

サーバーが認識済みのプレイヤーを UUID で検索します。オフラインでも構いません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID の値。 |

結果: [`handle:player`](README.md#handles). プレイヤー。

## player_by_name

サーバーが認識済みのプレイヤーを、大文字小文字を区別せず名前で検索します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 名前。 |

結果: [`handle:player`](README.md#handles). プレイヤー。

## player_name

プレイヤー名。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: `str`. 名前。

## player_uuid

プレイヤーの UUID。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: [`layout:Uuid`](types.md#uuid). UUID の値。

## player_online

このティックの開始時にプレイヤーがオンラインだったか。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

該当する場合は 1、そうでなければ 0 を返します。

## player_send

プレイヤーにシステムメッセージ、またはホットバー上に表示するテキストを送ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `text` | `bytes` | NBT テキストコンポーネントで表したメッセージ。 |
| `overlay` | `bool` | チャットではなくホットバーの上に表示するか。 |

成功時は 0 を返します。

## player_location

プレイヤーの位置と向き。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

結果: [`layout:Location`](types.md#location). 位置と向き。

## player_teleport

プレイヤーのテレポートを要求します。同じリージョン内なら即座に移動します。それ以外は移動先のチャンクがロードされた後、バリアで引き渡します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `to` | [`layout:Location`](types.md#location) | 移動先。 |

成功時は 0 を返します。

## player_game_mode

プレイヤーのゲームモード。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

結果: [`enum:GameMode`](types.md#gamemode). ゲームモード。

## player_set_game_mode

`/gamemode` と同様にプレイヤーのゲームモードを変更します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `mode` | [`enum:GameMode`](types.md#gamemode) | 新しいゲームモード。 |

成功時は 0 を返します。

## player_kick

理由付きでプレイヤーを切断します（`/kick` と同様）。切断はキューに入れられます。呼び出しを行ったハンドラまたはコールバックが戻ると、`player_kick` が `/kick` のときのように発火し、キャンセルされるとプレイヤーはここに残ります。呼び出し元は、自身の `player_kick` ハンドラで結果を確認できます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `reason` | `bytes` | NBT テキストコンポーネントで表した理由。 |

成功時は 0 を返します。

## player_locale

プレイヤーのクライアントで設定された言語。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: `str`. ロケール。例: `en_us`。

## player_inventory

プレイヤー自身のインベントリ。41 スロットあり、0～8 はホットバー、9～35 は残りの所持品、36～39 は順に足、脚、胴、頭、40 はオフハンドです。変更は呼び出しが戻るときに反映されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

結果: [`handle:inventory`](README.md#handles). インベントリ。この呼び出し中だけ有効です。

## player_connection

プレイヤーの接続。カスタムペイロードと生パケットに使用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: [`handle:connection`](README.md#handles). 接続。

## player_transfer

`/transfer` と同様にプレイヤーを別のサーバーに送ります。転送はキューに入ります。呼び出したハンドラーまたはコールバックが戻ると、`/transfer` と同様に `player_transfer` が発火し、キャンセルされると転送を破棄します。結果は呼び出し元自身の `player_transfer` ハンドラーで分かります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `server` | `str` | サーバーのホスト名またはアドレス。 |
| `port` | `u32` | サーバーのポート。 |

成功時は 0 を返します。

## team_create

永続的なスコアボードチームが存在しなければ、作成をキューに入れます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | チーム名。ASCII の英字、数字、ドット、アンダースコア、ハイフンからなる 1～16 文字。 |

成功時は 0 を返します。

## team_remove

実際のチームが存在すれば、チームとメンバー所属の削除をキューに入れます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | チーム名。 |

成功時は 0 を返します。

## team_format

実際のチームの書式変更をキューに入れます。存在しないチームは無視し、他の設定は変えません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `team` | `str` | チーム名。 |
| `color` | `i32` | バニラの色番号 0～15。リセットは -1。 |
| `prefix` | `str` | 各メンバー名の前に付けるマークアップ。最大 256 バイト。 |
| `suffix` | `str` | 各メンバー名の後ろに付けるマークアップ。最大 256 バイト。 |

成功時は 0 を返します。

## player_set_team

実際のチーム所属の変更をキューに入れ、以前の所属を置き換えます。存在しないチームは無視します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |
| `team` | `str` | チーム名。空なら脱退します。 |

成功時は 0 を返します。

## player_set_prefix

チャット送信者名、Tab リスト、独立した頭上ラベルに表示するセッション専用の接頭辞をキューに入れます。チームや署名付きコンテンツには触れません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |
| `prefix` | `str` | 最大 256 バイトのマークアップ。空ならこのプラグインの接頭辞を消去します。 |

成功時は 0 を返します。

## player_set_op_level

セッション専用のオペレーターレベルを設定する処理をキューに入れます。解除、切断、またはアンロードまで有効です。ops.json には書き込みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |
| `level` | `i32` | 有効なオペレーターレベル。0～4。 |

成功時は 0 を返します。

## player_clear_op_level

このプラグインの上書き解除をキューに入れ、現在保存されているオペレーターレベルに戻します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |

成功時は 0 を返します。

## player_entity

このリージョンのプレイヤーのエンティティを `entity_snapshot` 用に返します。リスポーン、ワールドの移動、切断でハンドルは無効になります。他のエンティティ呼び出しにも使えますが、`entity_remove`、`entity_nbt_merge`、`entity_nbt_remove` はプレイヤーに対して `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

結果: [`handle:entity`](README.md#handles). プレイヤーのエンティティ。

## player_abilities

プレイヤーの能力。飛行可能か、飛行中か、無敵か、および飛行速度と歩行速度。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |

結果: [`layout:Abilities`](types.md#abilities). 能力。

## player_set_abilities

プレイヤーの能力を変更し、呼び出しが成功して戻るとクライアントに送信します。読み取りには能力とゲームモードの変更が呼び出し順に反映されます。モード変更はフラグを更新しますが、両方の速度は維持します。クリエイティブへ移行すると、反映時にサーバーは地面付近での着地を確認します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `abilities` | [`layout:Abilities`](types.md#abilities) | 有効なのはビット 0～3 のみ。飛行中にするには飛行可能である必要があります。両方の速度は有限で 0 以上 1 以下です。 |

成功時は 0 を返します。

## player_heal

呼び出しに成功すると、このリージョンの生存中のプレイヤーの体力を、現在の最大値を超えない範囲で回復します。体力の変化は通常のプレイヤーティックでクライアントに送信されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 166 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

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

呼び出し元のリージョンにいるこのプレイヤーだけにパーティクルを送信します。サーバー側では距離を確認しません。オプションのあるパーティクルの種類では `unsupported` を返します。その場合は `particle_show` を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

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

## player_prefix

プレイヤーのスナップショットから有効なプラグイン接頭辞を読み取ります。一時レイヤーは基本の接頭辞の前に付きます。スコアボードのチーム書式や保留中の変更は含みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |

結果: `bytes`. NBT テキストコンポーネントの接頭辞。接頭辞がなければ空のコンポーネント。

## player_set_prefix_layer

呼び出したプラグインの一時レイヤーをキューに追加します。最後に追加したレイヤーが先頭になり、更新時は位置が変わりません。レイヤーは基本の接頭辞の前に付き、切断、アンロード、またはリロード成功時に削除されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |
| `prefix` | `str` | 最大 256 バイトのマークアップ。空なら自分のレイヤーだけを消去します。 |

成功時は 0 を返します。

## connection_player

プレイ中の現在の接続のプレイヤー（カスタムペイロードの送信者など）。そのハンドルは接続と同じスロットと世代を持ちます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 現在の接続。 |

結果: [`handle:player`](README.md#handles). プレイヤー。

## player_merchant

プレイヤーが取引メニューを開いている商人。開いていなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー（このリージョン内）。 |

結果: [`layout:Merchant`](types.md#merchant). 商人。

## player_merchant_reset

プレイヤーが取引メニューを開いている村人の取引を新しく引き直します。バニラが職業とレベルに応じて村人の最初の取引を決めるのと同じ方法で引き、プレイヤーに表示します。呼び出しが戻ったときに、メニューがまだ開いていれば適用されます。開いていなければ `not_found`、行商人のものなら `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー（このリージョン内）。 |

成功時は 0 を返します。

## player_give_experience

呼び出しに成功すると、このリージョンの生存中のプレイヤーに経験値を与えます。`/xp add <プレイヤー> <ポイント> points` と同じく、レベル、経験値バー、合計が更新され、クライアントに再送されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `points` | `i32` | 加える経験値。負の値なら 0 を下限として減らします。 |

成功時は 0 を返します。

## player_send_title

呼び出しが成功すると、表示時間、サブタイトル、タイトルの順にプレイヤーへ送信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `title` | `bytes` | NBT テキストコンポーネントのタイトル。空のバイト列なら変更しません。 |
| `subtitle` | `bytes` | NBT テキストコンポーネントのサブタイトル。空のバイト列なら変更しません。 |
| `fade_in` | `i32` | フェードインの時間（0 以上のティック数）。 |
| `stay` | `i32` | 表示時間（0 以上のティック数）。 |
| `fade_out` | `i32` | フェードアウトの時間（0 以上のティック数）。 |

成功時は 0 を返します。

## player_clear_title

呼び出しが成功すると、プレイヤーのタイトルとサブタイトルを消します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `reset` | `bool` | 表示時間もクライアントの初期値に戻します。 |

成功時は 0 を返します。

## player_food

プレイヤーの満腹度と隠し満腹度を読み取ります。同じ呼び出し内での変更も反映します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: [`layout:FoodStatus`](types.md#foodstatus). 満腹度と隠し満腹度。

## player_set_food

呼び出しが成功すると満腹度と隠し満腹度を設定し、クライアントと同期します。疲労度は変更しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `food` | `i32` | 0～20 の満腹度。 |
| `saturation` | `f32` | 0 から満腹度までの隠し満腹度。 |

成功時は 0 を返します。

## player_open_book

呼び出しが成功すると、インベントリを変えずに署名済みの本を開きます。ページ移動や閉じる操作はクライアントから通知されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `book` | `bytes` | written_book_content を持つ署名済みの本を表す無名の NBT コンパウンド。ページは渡されたまま送信されます。 |

成功時は 0 を返します。

## player_selected_slot

プレイヤーが現在選択しているホットバーのスロット（0〜8、`player_inventory` のホットバーと同じ番号）。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | この領域にいるプレイヤー。 |

結果: `u32`. 選択されているホットバーのスロット番号（0〜8）。

## player_ban_create

グローバルコマンドまたはスケジュールされたコールバックが成功すると、プレイヤーを BAN し、オンラインなら切断します。有効な BAN や同じプレイヤーへの保留中の変更があれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |
| `name` | `str` | プレイヤー名。 |
| `expires` | `i64` | 有効期限を Unix 時刻のミリ秒で指定します。0 は無期限です。保存時は秒単位に切り上げます。 |
| `reason` | `str` | BAN の理由。空文字列なら既定の理由を使います。 |

成功時は 0 を返します。

## player_ban_read

グローバルコマンドまたはスケジュールされたコールバックで、有効な BAN を読み取ります。保留中の変更は含めません。有効な BAN がなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |

結果: `bytes`. 文字列の `entry`、`name`、`source`、Unix 時刻のミリ秒で表す `created`、省略可能な `expires`（Unix 時刻のミリ秒）と `reason` を含む NBT コンパウンド。`entry` はサーバーを再起動すると無効になります。

## player_ban_pardon

グローバルコマンドまたはスケジュールされたコールバックが成功し、同じ BAN エントリーが有効な場合に限り解除します。有効な BAN がなければ `not_found`、別のエントリーや保留中の変更があれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |
| `entry` | `str` | `player_ban_read` が返す `entry` 文字列。 |

成功時は 0 を返します。

## player_skin

直近のスナップショットからオンラインプレイヤーの表示用テクスチャプロパティを読み取ります。保留中の変更は含みません。`kit.player_head` はこの見た目の頭を 1 個返します。プロパティがない場合は通常の頭を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインプレイヤー。 |

結果: `bytes`. 文字列 value と任意の文字列 signature を含む無名の NBT コンパウンド。既定の外見なら空のコンパウンド。

## player_set_skin

このプラグイン用の一時的なテクスチャレイヤーを登録します。新規レイヤーが優先され、更新時は順序を維持します。他のクライアントがテクスチャや署名を拒否することがあります。アカウントは変更せず、ローカルでのリスポーンも強制しません。 本人のクライアントには、スペクテイターモード以外での通常のリスポーン時またはディメンション移動時に変更が送られます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインプレイヤー。 |
| `skin` | `bytes` | Base64 の value と任意の Base64 の signature を含む無名の NBT コンパウンド。Minecraft のテクスチャ URL を含む通常のテクスチャプロパティを使います。 |

成功時は 0 を返します。

## player_reset_skin

このプラグインのテクスチャレイヤーだけを削除します。切断、アンロード、正常な再読み込みでもレイヤーは失効します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインプレイヤー。 |

成功時は 0 を返します。

## player_experience

このコールバックの開始時に確定していたプレイヤーの経験値を読み取ります。保留中の変更は含みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: [`layout:ExperienceStatus`](types.md#experiencestatus). レベル、進捗率、保存された合計値。

## player_advancement_done

プレイヤーが進捗を達成したかを調べます。ID の形式が正しくない場合は `bad_argument`、進捗が存在しない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `id` | `str` | 進捗の ID。名前空間の既定値は `minecraft` です。 |

結果: `bool`. 達成済みの場合は真、存在するが未達成の場合は偽。

## player_teleport_cost

テレポートをキューに入れ、移動が成功したときだけレベルを消費します。消費量がゼロなら `player_teleport` を使います。正の値の場合、移動先のワールドが変更されたり、移動先のチャンクが未読み込みだったり、移動時にレベルが不足したりすると、レベルを消費せずに中止します。指定されたワールド内での座標変更は可能です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `to` | [`layout:Location`](types.md#location) | 移動先。 |
| `levels` | `i32` | 消費するレベル数。負の値は `bad_argument` を返します。 |

成功時は 0 を返します。

## player_equipment_effects

現在の player_equipment_changed に対するこのプラグインの常時ボーナスを置き換えます。同じ種類の通常の効果が優先され、装備同士では最も大きい増幅値が使われます。ボーナスは保存されず、装備変更、死亡、切断、権限喪失、プラグインの再読み込みで失効します。古くなった保留中の変更は破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | この装備イベントのプレイヤー。 |
| `revision` | `i64` | 現在のイベントの正のリビジョン番号。 |
| `rows` | `bytes` | 最大 8 個の minecraft 効果 ID を 0～255 の Int 増幅値に対応付ける NBT 複合タグ。空の複合タグで解除します。対応する効果（speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling, dolphins_grace）。 |

成功時は 0 を返します。

## player_mining_views

このリージョンで接続中のプレイヤー 1 人について、最近の採掘の観測記録を最大 32 件読み取ります。送信キューの記録から受信、視認、意図は確認できません。未対応の観測や欠落は不明として扱います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンで接続中のプレイヤー。 |
| `after` | `i64` | この連番の次から読み取ります。最初は 0 を指定します。負の値は無効です。 |

結果: `bytes`. セッション、ワールド、カーソル、欠落フラグ、順序付きの記録を含む無名の NBT コンパウンドです。各フィールドはイベントガイドに記載されています。

## mining_visibility_settings

ワールドのシードやおとりの鍵を公開せず、鉱石の表示設定を取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 設定を含む無名の NBT コンパウンドです。

## mining_visibility_stats

プレイヤーの識別情報や座標を含まない鉱石表示の集計値を取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 集計値を含む無名の NBT コンパウンドです。

## player_visibility_profile

この地域のプレイヤーの視界設定と適用可能な制限を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 現在のプレイヤーセッション。 |

結果: `bytes`. ワールド、リビジョン、設定、残りティック数、光線、おとり、厳格モードの可否を含む無名の NBT 複合タグ。

## player_set_visibility_profile

`player_visibility_profile` が返したリビジョンを使って、一時的なより厳しい設定をキューに入れます。更新や解除ができるのは、それを所有するプラグインだけです。管理者のワールド設定が下限のままです。次のフレームで読み直して確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 現在のプレイヤーセッション。 |
| `revision` | `i64` | 現在のワールドのリビジョン。不一致は conflict を返します。 |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` は自分のリースを解除します。このサーバーにない値は `bad_argument`、`hide-ores-raycast` なしの `strict_rays` は `unsupported` を返します。 |
| `ticks` | `i32` | リースの長さ。1 から 1200 サーバーティック、解除時は 0。 |

成功時は 0 を返します。

## player_set_time

呼び出しが成功すると、1人のプレイヤーに、今いるワールドの既定の時計でそのプレイヤーだけの時刻を見せます。サーバーやほかのプレイヤーには何も変わりません。もう一度設定するか、プレイヤーが退出するか、サーバーが再起動するか、プラグインが停止または再読み込みされるまで続きます。2つのプラグインが設定した場合は、後のものが有効です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `mode` | `i32` | 0 はワールドの時刻、1 は `ticks` で固定、2 はワールドの時刻より `ticks` 進めます。 |
| `ticks` | `i32` | 時計のティック。1日は 24,000 です。0 未満はモード 2 でのみ使えます。モード 0 では無視されます。 |

成功時は 0 を返します。

## player_set_weather

呼び出しが成功すると、天気のあるワールドで、1人のプレイヤーにそのプレイヤーだけの天気を見せます。サーバーやほかのプレイヤーには何も変わらず、雷は落ちるところに落ちます。`player_set_time` と同じだけ続きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `weather` | `i32` | 0 は晴れ、1 は雨、2 は雷雨、-1 はワールドの天気です。 |

成功時は 0 を返します。

## player_teleport_cost_points

料金を経験値ポイントで支払う `player_teleport_cost` です。ポイントの価値はどのレベルでも同じです。使えるのは現在のレベルまでのポイントと経験値バーの分で、保存済みの合計値ではありません。移動が成功したときだけ消費します。ゼロなら `player_teleport` を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `to` | [`layout:Location`](types.md#location) | 移動先。 |
| `points` | `i32` | 消費するポイント数。負の値は `bad_argument` を返します。 |

成功時は 0 を返します。

## player_give_levels

呼び出しに成功すると、このリージョンの生存中のプレイヤーにレベルを与えます。`/xp add <プレイヤー> <レベル> levels` と同じです。経験値バーの割合は変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `levels` | `i32` | 加えるレベル数。負の値ならレベルを減らします。現在より多く減らすと、レベル 0 でバーが空になります。 |

成功時は 0 を返します。

## player_set_experience

呼び出しに成功すると、生存中のプレイヤーのレベル、経験値バー、保存済みの合計値を置き換え、クライアントに送ります。以前に `player_experience` で読んだ値を渡すと、そのまま元に戻ります。レベルアップの音は鳴りません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | レベルは 0 から 238609311、進行度は 0 以上 1 未満、合計は 0 以上。 |

成功時は 0 を返します。

## player_show_experience

経験値を変えずに、カウントダウンなど別のレベルとバーをプレイヤーに表示します。経験値の変化やリスポーンなどで実際の経験値が次に送られるまで残ります。元に戻すには `player_experience` で読んだ値を表示します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `level` | `i32` | 表示するレベル。0 以上。0 なら数字は表示されません。 |
| `progress` | `f32` | 表示するバーの割合。0 から 1。 |

成功時は 0 を返します。

## player_has_played

プレイヤーが以前このサーバーに来たことがあるかどうかを、オンラインかどうかにかかわらず返します。保存データがあるか、参加時にあった場合に真です。オフラインのプレイヤーの UUID は `player_by_name` と `player_uuid` で取得できます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |

該当する場合は 1、そうでなければ 0 を返します。

## player_op_level

オンラインかどうかにかかわらず、プレイヤーのオペレーターレベル。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |

件数を返します。 1 から 4。オペレーターでなければ 0。

## player_sound

1 人のプレイヤーに音を鳴らします。名前は `/playsound` と同じ書き方なので、リソースパックにしかない音も使えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `sound` | `str` | `minecraft:entity.enderman.teleport` などの音の ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 鳴らすときのスライダー。 |
| `at` | [`layout:Vec3`](types.md#vec3) | プレイヤーのワールド内の位置。 |
| `volume` | `f32` | 音量。通常は 1。 |
| `pitch` | `f32` | 音の高さ。通常は 1。 |

成功時は 0 を返します。

## player_move_by

プレイヤーを、いるワールドの中で指定した距離だけ動かします。`/tp @s ~100 ~ ~` と同じです。クライアントはその時点の自分の位置に距離を足し、歩く動きも視点もそのまま続けます。`player_teleport` ではどちらも止まります。それ以外は `player_teleport` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `by` | [`layout:Vec3`](types.md#vec3) | 各軸に沿った距離。 |

成功時は 0 を返します。

## player_set_suffix

チャットの送信者名と Tab リストで、プレイヤーの名前の後ろに表示するマークアップをキューに入れます。チームが名前に付け加えるものより後ろに付きます。名前の上の独立した行である頭上ラベルでは、接頭辞の後に続きます。チームと署名付きメッセージはそのままです。表示される接尾辞は一度に 1 つのプラグインのものだけで、設定するとほかのプラグインのものと入れ替わります。プラグインをリロードしても残り、プレイヤーが切断するか、プラグインが無効になると消えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |
| `suffix` | `str` | 制御文字を含まない最大 256 バイトのマークアップ。空ならこのプラグインの接尾辞を消去します。ほかのプラグインのものは残ります。 |

成功時は 0 を返します。

## player_suffix

プレイヤーのスナップショットから、プラグインがプレイヤーに付けた接尾辞を読み取ります。チームが名前の後ろに付け加えるものや、保留中の変更は含みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | オンラインのプレイヤー。 |

結果: `bytes`. NBT テキストコンポーネントの接尾辞。接尾辞がなければ空のテキストコンポーネント。

## player_merchant_preview

村人の将来の取引を確保し、同じ村人のメニューが開いていてクライアントがチャンネルを通知済みならプレビューを送ります。取引がなければ 0、あれば 1 の後にバニラ形式の取引データが続きます。確保した取引は保存され、レベルアップで解放されます。 `plugin.toml` に `protocol` がないと `unsupported` を返します。取引はプレビュー時の村人の位置で生成され、価格には評判や村の英雄の効果が反映されません。バニラの探検家の地図は取引レベルが解放されるまでリセットで再抽選できます。解放時に村人の現在地からバックグラウンドで目的地を探し、地図が完成すると取引が表示されます。目的地が見つからない場合は同じ取引セットから未使用の候補を試します。検索を遅らせるのはバニラと同じく探検家の地図の変更処理に破棄フィルターが続く場合だけです。別の形式のデータパックではティック中に検索することがあります。作成済みの地図を含む組はリセットしても変わりません。大きすぎるペイロードはエラーなしで省略されます。リセット後やレベルアップ後は再度要求してください。 取引画面が閉じているかチャンネルが未登録なら `not_found`、行商人なら `bad_argument`、チャンネルを使用できなければ `denied`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 取引メニューを開いているプレイヤー。 |
| `channel` | `str` | プラグインが登録したプレイ用チャンネル。 |

成功時は 0 を返します。

## player_enchantment_seed

エンチャントテーブルがプレイヤーへの候補を作るときに使うシードを読み取ります。エンチャントするたびに変わります。保留中の変更は含みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `i32`. シード。

## player_set_enchantment_seed

呼び出しに成功すると、エンチャントテーブルがプレイヤーへの候補を作るときに使うシードを設定します。開いているテーブルは、次のティックで候補を作り直します。アイテム、シード、本棚が同じなら候補は常に同じです。すでに同じシードなら何も変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `seed` | `i32` | シード。0 で保存されたプレイヤーには、次に参加したときランダムなシードが割り当てられます。 |

成功時は 0 を返します。

## player_post_effects

今回の呼び出しでの変更も含め、プレイヤーのポストエフェクトを順番に列挙する。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `bytes`. 完全なエフェクト ID を文字列で格納した無名の NBT リスト。

## player_set_post_effects

呼び出し成功時に一覧を置き換える。各 ID は最初の出現だけを残す。空のリストはすべてのエフェクトを解除する。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `effects` | `bytes` | 最大 1,024 個の文字列からなる無名の NBT リスト。入力と完全な ID のリストはいずれも 1 MiB 以内。 |

結果: `bool`. リストが変わったかどうか。

## player_change_post_effect

未登録のポストエフェクトを末尾に追加するか、最初に一致したものを削除する。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `effect` | `str` | エフェクト ID。名前空間を省略すると `minecraft` になる。 |
| `add` | `bool` | 追加は true、削除は false。 |

結果: `bool`. リストが変わったかどうか。

## player_resend_post_effects

呼び出し成功時に、変更がなくても現在のリストを再送する。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

成功時は 0 を返します。

## player_chunk_sent

プレイヤーのワールドでチャンクが送信済みかを確認します。チャンクは読み込みません。退出したプレイヤーや、死亡してどのワールドにもいないプレイヤーには `stale_handle`、別のリージョンのプレイヤーには `out_of_region`、クライアントの再設定中やワールドの移動中は `wrong_phase`、記録や再生中に表示が非公開の間は `not_found`、接続を参照できない呼び出しでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `chunk_x` | `i32` | チャンクの X。 |
| `chunk_z` | `i32` | チャンクの Z。 |

結果: `bool`. サーバーが送信し、送信済みとして保持している間は真です。受信の確認にはなりません。

## player_sent_chunks

サーバーがプレイヤーに送信し、送信済みとして保持しているチャンクをコピーします。プレイヤーにアクセスできる呼び出しで使います。退出したプレイヤーや、死亡してどのワールドにもいないプレイヤーには `stale_handle`、別のリージョンのプレイヤーには `out_of_region`、クライアントの再設定中やワールドの移動中は `wrong_phase`、記録や再生中に表示が非公開の間は `not_found`、接続を参照できない呼び出しでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `bytes`. 値はすべてリトルエンディアンです。ヘッダーのサイズが `u32`（現在は 32）、描画距離が `i32`、ワールドハンドルが `u64`、続いて中心 X、中心 Z、幅が `i32`、その後に 0 が 4 バイトです。ヘッダーの後はチャンクごとに 1 ビットで、各バイトの最下位ビットから並び、8 バイト単位に揃えます。X ごとの行で、行の中は Z の順です。どちらも、中心から幅の半分（切り捨て）を引いた位置から始まります。立っているビットが送信済みのチャンクです。幅 0 は表示範囲がまだないことを示します。後のバージョンでヘッダーが長くなることがあるため、示されたバイト数だけ飛ばしてください。`SentChunks.read` で読み取れます。

## player_spin_attack

呼び出しに成功するとプレイヤーの回転攻撃を開始、または終了します。トライデントの加速、浮き上がり、効果音は別の処理です。観戦者または乗り物に乗っているプレイヤーの場合は `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョン内の生存中のプレイヤー。 |
| `ticks` | `i32` | 持続時間のティック数です。1 から 1200 を指定します。0 は現在の回転を終了します。 |
| `damage` | `f32` | クールダウンなどの補正前の基本ダメージ。0 以上の有限値です。 |
| `item` | `bytes` | 独立した武器として使う NBT スタック。素手で回転する場合は空のバイト列です。 |

成功時は 0 を返します。

## player_teleport_request

目的地のチャンクが用意できたらプレイヤーをテレポートするよう依頼します。`player_teleport_result` の購読が必要です。同じリージョン内でも同期点まで待ちます。自身の呼び出し以外や未購読の場合は `wrong_phase`、このプレイヤーの保留中の依頼が 8 件、またはサーバー全体 (全プラグインの合計) で 256 件ある場合は `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `to` | [`layout:Location`](types.md#location) | 絶対座標で指定した目的地。 |

結果: `i64`. 正のリクエスト番号。到着はまだ確定していません。

## player_reconfigure

プレイ中のプレイヤーに再度コンフィグレーションを要求します。`modded_clients` も必要です。次のティックの同期点では、各プレイヤーへの最初の要求だけが処理されます。レジストリの同期後に実行されるのは、このプラグインが選んだタスクだけです。そのネットワークコールバックで `config_task_finish` を呼び、プレイを再開させるか、接続を拒否します。成功は要求がキューに入ったことを示します。手を離せないプレイヤーには `conflict`、プロトコル変換中またはゲート経由のクライアントと記録中は `unsupported`、別のプラグインのタスクには `denied`、死亡中または設定中のプレイヤーには `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `task` | [`handle:config_task`](README.md#handles) | このプラグインが登録したコンフィグレーションタスク。 |

成功時は 0 を返します。

## player_ally_rules

このプラグインがプレイヤーに設定した一時的な同盟ルールを、この呼び出し中の変更も含めて読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `bytes`. ネットワーク形式の NBT コンパウンド。ルールのキーごとに `team` を持つコンパウンドが入ります。今後のバージョンでフィールドが増えることがあります。

## player_set_ally_rule

プレイヤーのルールを追加または置換します。指定したチームが存在する間、そのチームのモブと防具立てを味方と判定します。所属チームと PvP は変わりません。全プラグインで 5 個目のキーを追加すると `budget_exceeded` を返します。今後のバージョンで上限が増えることがあります。切断、プラグインの無効化や再読み込み、サーバーの再起動で失効します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `key` | `str` | このプラグインの名前空間に属する 128 バイト以内のキー。 |
| `team` | `str` | 128 バイト以内のチーム名。`/team add` と同じく、ASCII の英字、数字、ドット、アンダースコア、ハイフン、プラス記号を使えます。 |

成功時は 0 を返します。

## player_remove_ally_rule

プレイヤーに対してこのプラグインが設定したルールを 1 件削除します。存在しないキーは無視します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `key` | `str` | このプラグインの名前空間に属する 128 バイト以内のキー。 |

成功時は 0 を返します。

## player_change_server

プレイヤーを今の接続のまま、ネットワーク内の別のサーバーに送ります。移動はキューに入ります。呼び出したハンドラーまたはコールバックが戻ると `player_change_server` が発火し、キャンセルされると移動を破棄します。移動先に空きができるまで、プレイヤーはここで遊び続けます。空きがなければここに残り、理由がチャットで伝えられます。ネットワークにないサーバーには `not_found`、このサーバー自身には `bad_argument`、`player_transfer` または `player_change_server` のハンドラー内では `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `server` | `str` | `network.toml` でのサーバーの ID。 |

成功時は 0 を返します。

## player_menu_view

インベントリを参照できるリージョンまたはサーバーの呼び出しで、確定済みのメニューを読みます。モブのターン中、クリックやレシピの処理でメニューを取り出している間、必要なエンティティを参照できない間、またはサービス、プロバイダー、`mob_ai` から追跡中の画面を読むと `wrong_phase` を返します。未追跡の画面や他のプラグインの画面には `denied`、無効になったコンテナや後から `LootTable` が設定されたコンテナには `conflict`、ライブインスタンスの画面には `unsupported`、1 MiB を超える場合は `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `bytes`. 名前のない NBT コンパウンドです。カーソルのスタック `carried` は任意で、常に `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int) を含みます。空きスロットを省いた `contents` のキーは 10 進の番号です。追加のフィールドはメニューによって異なります。`MenuView.read` でデコードします。 追加フィールドの組み合わせは次のいずれかです (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)).`menu` はメニュー ID で、騎乗中の動物のインベントリでは `mount`、プレイヤー自身のクラフト欄では `inventory` です。自動作業台では 9 個の入力スロットのみを含み、出力スロットは含みません。今後のバージョンでフィールドが増える場合があります。

## player_sound_with

`player_sound` に再生オプションを追加します。固定距離はパケットに含まれます。サーバーは距離にかかわらず対象プレイヤーに送信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `sound` | `str` | `minecraft:entity.enderman.teleport` などの音の ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 鳴らすときのスライダー。 |
| `at` | [`layout:Vec3`](types.md#vec3) | プレイヤーのワールド内の位置。 |
| `volume` | `f32` | 音量。通常は 1。 |
| `pitch` | `f32` | 音の高さ。通常は 1。 |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | サウンドの種類、エンコード、可聴距離を指定するオプション。未使用のフィールドは 0 にします。 |

成功時は 0 を返します。

## player_sky

プレイヤー個別の時刻と天候の設定を、この呼び出しで予約した変更も含めて読み取ります。個別の時刻は既定の時計にのみ適用されます。別のリージョンのプレイヤーでは `out_of_region` を返します。今後のバージョンで `mode` と `weather` の値が増えることがあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `bytes`. `player_set_time` の `mode` と `ticks`、`player_set_weather` の `weather`（整数）、`has_weather`（byte）を含む NBT コンパウンド。既定の時計がある場合、`clock` にはサーバーが送信する際の `name`、`ticks`、`fraction`、`rate` が入ります。

## player_profile_by_name

アカウント名でプロフィールの照会を予約します。先に `player_profile_result` を購読してください。プロバイダー、サービスハンドラー、コマンドの入力候補を返す処理、ライブインスタンス、`server_stopping` の処理、プラグインのアンロード中は照会をキューに入れられません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | ASCII の英数字とアンダースコアで 1～16 文字です。名前による照会では、有効期限内の UUID との対応を読み取れます。オフライン用のユーザーは作成せず、保存済みのユーザーや最終使用順も変更しません。 |
| `cache_only` | `bool` | キャッシュだけを調べ、ネットワークへの要求を開始しません。 |

結果: `i64`. 照会時に返された正の番号です。

## player_profile_by_uuid

UUID でプロフィールの照会を予約します。先に `player_profile_result` を購読してください。プロバイダー、サービスハンドラー、コマンドの入力候補を返す処理、ライブインスタンス、`server_stopping` の処理、プラグインのアンロード中は照会をキューに入れられません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | アカウントの UUID です。 |
| `cache_only` | `bool` | キャッシュだけを調べ、ネットワークへの要求を開始しません。 |

結果: `i64`. 照会時に返された正の番号です。

## player_advancement

1 つの進捗について、プレイヤーの現在の達成状況を読み取ります。ライブ呼び出しでは、その呼び出しが直前に与えたり取り消したりした分も含みます。ID の形式が正しくない場合は `bad_argument`、進捗が存在しない場合は `not_found`、1 MiB を超える場合は `budget_exceeded`、プレイヤーの接続に届かない呼び出しでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `id` | `str` | 進捗の ID。名前空間の既定値は `minecraft` です。 |

結果: `bytes`. 文字列 `id`、バイトのフラグ `done`、リスト `criteria` を持つ、名前のない NBT 複合タグ。各達成基準は文字列 `name` を持つ複合タグで、プレイヤーが満たしていれば long の `obtained` も持ちます。値は 1970 年 UTC からのミリ秒です。ゲームは秒単位で保存するため、達成状況が読み込み直されるとミリ秒は失われます。今後のバージョンでフィールドが追加されることがあります。

## player_counters

サーバーがプレイヤーについて数えている値を読み取ります。攻撃の強さ、放置時間、経験値の取得、空腹の疲労度、スカルクシュリーカーの警告です。変更は、それを行ったイベントまたはステップが終わると見えるようになります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: [`layout:PlayerCounters`](types.md#playercounters). 現在のカウンター。

## player_counters_edit

呼び出しが成功すると、選んだカウンターをすべて変更するか、まったく変更しません。変更はイベントまたはステップが終わったときに反映されます。クライアントには何も送らず、攻撃力の表示はクライアントが自分で数えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | 変更内容。 |

成功時は 0 を返します。

## player_set_last_death

呼び出しが成功すると、プレイヤーが最後に死亡した場所を設定または消去します。クライアントには次に参加、リスポーン、またはワールドを移動したときに伝わり、それ以降リカバリーコンパスがそこを指します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `world` | [`handle:world`](README.md#handles) | 現在読み込まれているワールド。場所を消去するには 0。 ヌルハンドルを指定できます。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロックの位置。Y は -2048 から 2047 です。場所を消去するにはすべてゼロ。 |

成功時は 0 を返します。

## player_food_rates

プレイヤーが食料で回復する間隔と空腹でダメージを受ける間隔を読み取ります。この呼び出しと先に動いたハンドラーが設定した値も反映します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: [`layout:FoodRates`](types.md#foodrates). 現在の間隔。

## player_set_food_rates

呼び出しが成功すると、プレイヤーが食料で回復する間隔と空腹でダメージを受ける間隔を設定します。三つともまとめて設定し、ほかのプレイヤーには影響しません。読み取りにはすぐに反映され、実際の効果はイベントまたはステップが終わったときから始まります。プレイヤーの死亡、退出、ホットリスタートまで続き、保存されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | 設定する間隔。 |

成功時は 0 を返します。

## player_set_view

呼び出しが成功すると、1 人のプレイヤーのクライアントに、ほかのプレイヤーやエンティティについて何を伝えるかを設定します。変わるのはそのクライアントだけです。ほかの全員には対象が見え、対象は動き、ぶつかり、攻撃し、攻撃を受けます。プラグインごとに対象のビューがあり、プレイヤーにはその中で最も見せないものが適用されます。どのプラグインも隠さなくなると、対象は再び表示されます。隠れている間は、プラグインが対象について表示したものは届かず、クライアントが ID を使って対象を操作することもできません。ビューは、プラグインが別のものを設定するか、停止または再読み込みされるか、どちらかのプレイヤーが退出するか、エンティティがいなくなるかアンロードされるまで続きます。プレイヤー自身のビューを設定すると `bad_argument` を返します。エンティティへの `unlisted` も同じです。エンティティはこのリージョンにいる必要がありますが、ほかのプレイヤーはどこにいてもかまいません。1 つのプラグインが 1 人のプレイヤーから隠せる対象は 1024 個までで、さらに 1 個増やすと `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | クライアントの持ち主で、このリージョンにいるプレイヤー。 |
| `target` | `u64` | プレイヤーまたはエンティティのハンドル。 |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` でこのプラグインのビューが終わります。このサーバーにない値では `bad_argument` を返します。 |

成功時は 0 を返します。

## player_view

プラグインが 1 人のプレイヤーに対して対象をどう見せているかを、この呼び出しで設定したものも含めて読みます。対象が見えるほど近くにいるかどうかは示しません。`tab_list` オブジェクトによって Tab リストから外れているプレイヤーは `unlisted` として扱います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | クライアントの持ち主で、このリージョンにいるプレイヤー。 |
| `target` | `u64` | プレイヤーまたはエンティティのハンドル。`player_set_view` と同じです。 |

結果: `u32`. ビット 0 から 7 はプレイヤーに適用される `PlayerView`、ビット 8 から 15 はこのプラグイン自身のものです。ほかのビットは無視してください。

## player_set_list_order

呼び出しが成功すると、全員の Tab リストでのプレイヤーの位置を設定します。数が大きいほど先に並び、最初は全員 0 です。もう一度設定するか、プレイヤーが退出するか、プラグインが停止または再読み込みされるまで続きます。2 つのプラグインが設定した場合は、後のものが有効です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `order` | `i32` | 順序。0 以上です。0 を指定すると、このプラグインが設定した順序も終わります。 |

成功時は 0 を返します。

## player_list_order

Tab リストでのプレイヤーの順序を、この呼び出しで設定したものも含めて読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |

結果: `i32`. 順序。プラグインが設定していなければ 0 です。

## player_show_blocks

本物とは別のブロックを、プレイヤーに一度だけ表示します。サーバーやほかのプレイヤーには何も変わりません。表示は、そのブロックが次にクライアントへ送られるまで残ります。ブロックが変わったとき、プレイヤーがそれを使ったとき、チャンクが送り直されたとき、実際には何もないのにその上に立ったときなどです。実際には何もない場所のブロックを壊しても、一瞬消えるだけです。同じ位置にある偽のブロックのオブジェクトは、その上に表示されたままです。ワールドより上や下のブロックと、クライアントが持っていないチャンクのブロックは省かれます。4096 個を超えるブロック、行の途中で終わるバイト列、存在しない状態、ワールドの限界を超える位置には `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `blocks` | `bytes` | ブロックごとに 16 バイトの行をリトルエンディアンで並べます。X、Y、Z を `i32`、続いてブロック状態を `u32` で入れます。0xFFFFFFFF は、この呼び出しがなければそこに見えるものを表します。同じ位置の行がふたつあれば、後のものが有効です。 |

成功時は 0 を返します。

## player_show_block_entity

看板の文字など、ブロックエンティティの別のデータをプレイヤーに一度だけ表示します。クライアントがその位置に持つブロックと合わなければ無視されるので、先にブロックを表示してください。送られるのは、ふだんクライアントに送られるフィールドだけです。その位置に別のデータや別のブロックが送られるか、プレイヤーがそれを壊すまで残ります。`player_show_blocks` のブロックが省かれる位置と、偽のブロックのオブジェクトがある位置では送られません。チェストのようにクライアントへ何も送られない種類や、ワールドの限界を超える位置には `bad_argument`、単一の NBT タグでないバイト列には `bad_layout` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | プレイヤーがいるワールドでのブロックの位置。 |
| `nbt` | `bytes` | `block_entity_nbt_read` が返すのと同じ NBT コンパウンドのデータ。`id` が種類です。 |

成功時は 0 を返します。

## player_show_destroy_progress

何かが壊しているかのように、ブロックのひびをプレイヤーに一度だけ表示します。送り直さなければ、クライアントは 20 秒後にひびを消します。壊すエンティティや番号ごとに、ひびが出るのは一度にひとつのブロックだけです。ワールドより上や下、クライアントが持っていないチャンクでは何もしません。-1 から 9 の範囲にない進み具合や、ワールドの限界を超える位置には `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいるプレイヤー。 |
| `breaker` | [`handle:entity`](README.md#handles) | ブロックを壊しているように見せる、このリージョン内のエンティティ。`number` を使う場合は null。 ヌルハンドルを指定できます。 |
| `number` | `i32` | 壊すエンティティを指定しない場合のひびの持ち主。0 未満のプラグイン独自の数、またはエンティティのネットワーク ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | プレイヤーがいるワールドでのブロックの位置。 |
| `progress` | `i32` | 0 から 9。消すには -1。 |

成功時は 0 を返します。

## player_show_equipment

生物エンティティの装備を、別のものとしてプレイヤーに一度だけ表示します。実際の装備は変わりません。スロットの表示は、実際の中身が変わるか、プレイヤーのクライアントがエンティティを見失うまで残ります。クライアントがそのエンティティを持っていなければ何もしません。生物でないエンティティ、不明なスロット、読めないスタックには `bad_argument`、単一の NBT タグでないバイト列には `bad_layout`、表示先のプレイヤーが退出したか死亡していれば `stale_handle`、エンティティか表示先のプレイヤーがリージョンの外にいれば `out_of_region` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいる、表示先のプレイヤー。 |
| `entity` | [`handle:entity`](README.md#handles) | 装備を表示する、このリージョン内のエンティティ。表示先のプレイヤー本人も指定できます。 |
| `equipment` | `bytes` | `item_make` が返すスタックをスロットごとに入れたコンパウンド。スロットは `mainhand`、`offhand`、`head`、`chest`、`legs`、`feet`、`body`、`saddle` です。空のコンパウンドはスロットを空に見せ、省いたスロットはそのまま残ります。スロットがひとつもなければ、エンティティの実際の装備を再び表示します。 |

成功時は 0 を返します。

## player_show_effect

生物エンティティに実際には与えずに、ステータス効果をプレイヤーに一度だけ表示します。クライアントは時間が過ぎても効果を消さないので、終わったら消えた状態を表示してください。クライアントがそのエンティティを持っていなければ何もしません。生物でないエンティティや範囲外の数には `bad_argument`、ステータス効果でないものには `bad_handle`、表示先のプレイヤーが退出したか死亡していれば `stale_handle`、エンティティか表示先のプレイヤーがリージョンの外にいれば `out_of_region` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいる、表示先のプレイヤー。 |
| `entity` | [`handle:entity`](README.md#handles) | 効果があるように見せる、このリージョン内のエンティティ。表示先のプレイヤー本人も指定できます。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | ステータス効果。 |
| `duration` | `i32` | 持続ティック数。1 以上、無期限は -1、消えた状態を見せるには 0。 |
| `amplifier` | `i32` | レベルから 1 を引いた値。0～255。 |
| `flags` | `u32` | 使用できるビット: 1 環境効果、2 パーティクル表示、4 アイコン表示。他のビットは不可。 |

成功時は 0 を返します。

## player_show_entity_event

トーテムの使用を表す 35 など、エンティティのイベントをプレイヤーに一度だけ再生します。サーバーでは何も起こりません。クライアントがそのエンティティを持っていなければ何もしません。127 を超える数と、クライアントの接続が切れてしまうガーディアン以外への 21、スニッファー以外への 63 には `bad_argument`、表示先のプレイヤーが退出したか死亡していれば `stale_handle`、エンティティか表示先のプレイヤーがリージョンの外にいれば `out_of_region` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンにいる、表示先のプレイヤー。 |
| `entity` | [`handle:entity`](README.md#handles) | イベントを再生する、このリージョン内のエンティティ。表示先のプレイヤー本人も指定できます。 |
| `event` | `u32` | イベントの番号。0 から 127。 |

成功時は 0 を返します。
