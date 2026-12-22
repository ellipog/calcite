---
title: ワールド
description: calcite_v1 のワールドグループの関数。
---

# ワールド

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ワールド、高さマップ、サウンドとパーティクル、稼働中に作成するワールド。

## world_by_name

ディメンション ID でロード済みのワールドを取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | ディメンション。例: `minecraft:the_nether`。 |

結果: [`handle:world`](README.md#handles). ワールド。

## world_name

ワールドのディメンション ID。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |

結果: `str`. ID の値。

## world_create

実行時にワールドを作成または読み込みます。返されたハンドルは最初は保留中です。`world_open_state` で状態を確認できます。オープンに成功した直後のティック境界でワールドが公開されます。オープンの準備中は、次のティックを過ぎても保留状態が続くことがあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内にある新しいディメンションの ID。 |
| `settings` | `bytes` | NBT コンパウンド: 文字列の `dimension_type` と `generator`（バニラのノイズ設定 ID）、long 型の `seed`、任意の文字列 `storage`（既定値の `anvil`、またはプラグインの `storage_claim` の名前）、任意の文字列 `source`（`anvil` を使い、保存先が存在しない場合にだけ使う Anvil テンプレート名）。 |

結果: [`handle:world`](README.md#handles). 保留中のワールド。

## world_unload

プラグインが作成したワールドのアンロードをティック境界に予約し、`pending` を返します。同じ呼び出しで結果を確認します。`conflict` はプレイヤーがいるか処理中であることを示します。プラグインはプレイヤーを別のワールドにテレポートさせてから再試行できます。この呼び出しでプレイヤーは移動せず、データを永続ストレージに書き込んだ後にのみ成功します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `save` | `bool` | `true` にする必要があります。保存せずにアンロードすることはできません。 |

成功時は 0 を返します。

## world_top_y

バニラの高さマップの一つで列の頂部を取得します。`block_get` と同様、呼び出し実行中の状態を読みます。チャンクは 4 種類の高さマップを保持するため、生成中のチャンクにしかない `world_surface_wg` と `ocean_floor_wg` は `bad_argument` を返します。他ワールドや呼び出し元のリージョン外の列なら `out_of_region`、未完全ロードのチャンクなら `not_found`、権限プロバイダーの呼び出し中なら `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | このリージョン内のブロック X 座標。 |
| `z` | `i32` | このリージョン内のブロック Z 座標。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 高さマップ。 |

結果: `i32`. 条件に合う最上部のブロックの一つ上の Y 座標。

## world_play_sound

呼び出し元リージョンのワールドで、バニラの可聴範囲内にいるプレイヤーに音を再生します。位置は呼び出し元のリージョン内でなければなりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | サウンドイベント。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 再生位置。 |
| `volume` | `f32` | 音量。1 が標準です。 |
| `pitch` | `f32` | ピッチ。1 が標準です。 |

成功時は 0 を返します。

## world_particles

バニラで通常使われる 32 ブロックの範囲内にパーティクルを表示します。位置は呼び出し元のリージョン内でなければなりません。オプションが必要なパーティクルの種類では `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `particle` | [`handle:registry_entry`](README.md#handles) | パーティクルの種類。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 各軸方向の広がり。 |
| `count` | `i32` | パーティクルの数。 |
| `speed` | `f32` | パーティクルの速さ。 |

成功時は 0 を返します。

## world_open_state

要求されたワールドが保留中か、公開済みか、オープンに失敗したかを返します。保留中または失敗したワールドは名前で検索できません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | `world_create` が返したハンドル。 |

結果: [`enum:WorldOpenState`](types.md#worldopenstate). 直近のティック境界での結果。

## world_border

ロード済みワールドの実際の境界を読み取ります。この呼び出しでキューに追加した変更を含みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |

結果: [`layout:WorldBorderState`](types.md#worldborderstate). 境界の状態。

## world_set_border_size

実際の境界の直径の変更をキューに追加し、呼び出し成功後のティックバリアで適用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `diameter` | `f64` | 目標の直径（1 以上 59999968 以下のブロック数）。 |
| `ticks` | `i32` | 期間（ティック）。即時変更は 0。 |

成功時は 0 を返します。

## world_set_border_center

実際の境界の中心の変更をキューに追加し、呼び出し成功後のティックバリアで適用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `x` | `f64` | 中心の X 座標（-29999984 以上 29999984 以下）。 |
| `z` | `f64` | 中心の Z 座標（-29999984 以上 29999984 以下）。 |

成功時は 0 を返します。

## world_set_pvp

選択したワールドのプレイヤー間戦闘の設定をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `enabled` | `bool` | 有効にするかどうか。 |

成功時は 0 を返します。

## world_set_spawning

選択したワールドのモブのスポーン設定をキューに追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `enabled` | `bool` | 有効にするかどうか。 |

成功時は 0 を返します。

## world_set_difficulty

選択したワールドの難易度を設定します。 ティックバリアで適用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `difficulty` | `i32` | 0 ピースフル、1 イージー、2 ノーマル、3 ハード。 |

成功時は 0 を返します。

## world_set_time

選択したワールドのデフォルト時計を設定します。 ティックバリアで適用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `ticks` | `i32` | 経過ティック数（0 以上）。 |

成功時は 0 を返します。

## world_set_weather

選択したワールドの天候を設定します。 ティックバリアで適用します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `weather` | `i32` | 0 晴れ、1 雨、2 雷雨。 |
| `ticks` | `i32` | 期間（正のティック数）。 |

成功時は 0 を返します。

## world_snapshot

空の動的 Anvil ワールドを永続保存してアンロードし、ティックスレッドの外で唯一のスナップショットを置き換えます。`pending` の後は同じ呼び出しで結果を確認し、完了後は名前で開き直します。`rescue-journal` が有効な間（既定）は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## world_rollback

空の動的 Anvil ワールドをアンロードし、ティックスレッドの外でスナップショットを復元します。`pending` の後は同じ呼び出しで結果を確認し、完了後は名前で開き直します。`rescue-journal` が有効な間（既定）は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## world_delete

空の動的 Anvil ワールドをアンロードし、ティックスレッドの外でワールドとスナップショットを削除します。`pending` の後は同じ呼び出しで結果を確認します。テンプレートは変更されません。`rescue-journal` が有効な間（既定）は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## terrain_top_y

公開済みのワールドで、完全に読み込まれたチャンクの高さマップの列を1つ読み取ります。呼び出し元リージョン外も対象です。未準備なら `pending` を返します。地形は読み込まず、生成用の高さマップは指定できません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 移動先のワールド。 |
| `x` | `i32` | ワールドの範囲内のブロック X 座標。 |
| `z` | `i32` | ワールドの範囲内のブロック Z 座標。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 現在の高さマップ。 |

結果: `i32`. 条件に合う最上部のブロックの1つ上の Y 座標。

## terrain_request

呼び出しが成功したら、移動先チャンク1つに一時的な読み込みチケットを予約します。処理は後続のティックで行われ、プレイヤーは移動しません。準備状況は `terrain_top_y` または `terrain_block_get` で確認できます。サーバー全体で保留中と有効なチケットの合計が `plugin-terrain-tickets` の上限に達すると `budget_exceeded` を返します。既定の上限は 16 件です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 移動先のワールド。 |
| `x` | `i32` | ワールドの範囲内のブロック X 座標。 |
| `z` | `i32` | ワールドの範囲内のブロック Z 座標。 |

成功時は 0 を返します。

## world_restore

関連するブロック、ドロップアイテム、プレイヤーのスロットの条件付き復元をキューに入れます。`action_audit` と `world_restore_result` の購読も必要です。次のティックの開始時に、サーバーはプランが期待するすべてのブロック、アイテム、スロットをワールドと照合し、すべてを変更するか、何も変更しません。見つかった量より多くのアイテムを残すプランには `conflict`、形式が不正なプランやコンテナの中身がこぼれるフラグには `bad_argument`、呼び出し元のリージョン外のブロックには `out_of_region`、1 回の呼び出しで 4,096 件または 1 MiB を超える場合や、すでに 256 個の復元が待機している場合は `budget_exceeded` を返します。`block_set` が `wrong_phase` を返す場面では、同じく `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 呼び出し元リージョンのワールド。 |
| `plan` | `bytes` | NBT コンパウンドで表したプラン。ワールドとブロックのガイドを参照してください。 |

結果: `i64`. プラグイン内の要求番号。何かが変更されたかどうかは `world_restore_result` でのみ確認できます。
