---
title: ワールド
description: ワールドを作成、コピー、保存、復元し、時刻、天候、ボーダー、難易度を設定し、サウンドとパーティクルを再生します。
---

# ワールド

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ワールド、高さマップ、サウンドとパーティクル、稼働中に作成するワールド。

## world_by_name

ディメンション ID でロード済みのワールドを取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 52 | 1.0 | region, global, worldgen, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内にある新しいディメンションの ID。 |
| `settings` | `bytes` | NBT コンパウンド: 文字列の `dimension_type` と `generator`（バニラのノイズ設定 ID または `minecraft:flat`）、long 型の `seed`、任意の文字列 `storage`（既定値の `anvil`、またはプラグインの `storage_claim` の名前）、任意の文字列 `source`（`anvil` を使い、保存先が存在しない場合にだけ使う Anvil テンプレート名）。API 1.11 以降は、`dimension_type`、`generator`、`seed` の代わりに、文字列 `like` で読み込み済みのワールドを指定できます。新しいワールドは、シード値をプラグインに知らせずに、そのワールドと同じように生成されます。API 1.186 以降の `source_area` は、ブロック単位の最小の x と z、最大の x と z を並べた int 配列で、その範囲のブロックを含むテンプレートのリージョンファイルだけをコピーします。残りは生成され、テンプレートの強制読み込みチャンクはコピーされません。ワールドがすでに存在する場合は、`source` と同じく無視されます。API 1.188 以降の任意の文字列 `snapshot` は、同じ名前空間で設定が一致しプロバイダーの固定がない新しい Anvil ワールドへスナップショットをコピーします（例: `vault:arena`）。古いホストでは無視されます。`minecraft:flat` では `biome` と `layers` を含む `flat` が必要です。ノイズ生成では `biome` でバイオームを固定できます。どちらも `structures`（`0b` または `1b`）を指定できます。`like` と併用せず、再び開くときは同じ設定を使います。 |

結果: [`handle:world`](README.md#handles). 保留中のワールド。

## world_unload

プラグインが作成したワールドのアンロードをティック境界に予約し、`pending` を返します。同じ呼び出しで結果を確認します。`conflict` はプレイヤーがいるか処理中であることを示します。プラグインはプレイヤーを別のワールドにテレポートさせてから再試行できます。この呼び出しでプレイヤーは移動せず、データを永続ストレージに書き込んだ後にのみ成功します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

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
| 55 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 56 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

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

バニラで通常使われる 32 ブロックの範囲内にパーティクルを表示します。位置は呼び出し元のリージョン内でなければなりません。オプションのあるパーティクルの種類では `unsupported` を返します。その場合は `particle_show` を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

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
| 190 | 1.1 | global, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 191 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 192 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 193 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 194 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 195 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 196 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 197 | 1.1 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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

空の動的 Anvil ワールドを永続保存してアンロードし、ティックスレッドの外で唯一のスナップショットを置き換えます。`pending` の後は同じ呼び出しで結果を確認し、完了後は名前で開き直します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## world_rollback

空の動的 Anvil ワールドをアンロードし、ティックスレッドの外でスナップショットを復元します。`pending` の後は同じ呼び出しで結果を確認し、完了後は名前で開き直します。`io_error` の後も、ワールドのファイルは元のままです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## world_delete

空の動的 Anvil ワールドをアンロードし、ティックスレッドの外でワールドとスナップショットを削除します。`pending` の後は同じ呼び出しで結果を確認します。テンプレートは変更されません。`io_error` の後も、ワールドのファイルは元のままです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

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
| 225 | 1.5 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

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
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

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
| 230 | 1.5 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 呼び出し元リージョンのワールド。 |
| `plan` | `bytes` | NBT コンパウンドで表したプラン。ワールドとブロックのガイドを参照してください。 |

結果: `i64`. プラグイン内の要求番号。何かが変更されたかどうかは `world_restore_result` でのみ確認できます。

## world_changes_watch

このプラグインがワールドの変更のうち何を監視するかを設定します。どれかのプラグインが監視している間、サーバーは原因を問わず、ブロックの変更と、指定があればコンテナなどブロックエンティティの中身の変更、落ちているアイテムに起きたことを、起きた順にすべて保存します。次のティックから始まり、以前の設定を置き換え、リロードしても維持され、プラグインのアンロードか無効化で終わります。変更は `world_changes_read` で読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `kinds` | `u32` | 1 はブロック。コンテナのスロットとブロックエンティティのデータも見るなら 2 を、落ちているアイテムも見るなら 4 を、額縁、絵画、防具立て、ボート、トロッコ、エンドクリスタルも見るなら 8 を足します。API 1.42 以降は 16 を足すと、額縁、防具立て、チェスト付きのボート、チェスト付きとホッパー付きのトロッコ、エンダーチェストが持つ中身のスロットも 1 つずつ見ます。これには 8 も含まれます。古いサーバーは 16 を `bad_argument` で拒否します。0 は停止。 |

成功時は 0 を返します。

## world_changes_read

監視中のワールドに保存された変更を古い順に1ページ読みます。ほかのプラグインの分は消費しません。ある番号から読むと、このプラグインはそれより前の変更を処理し終えたことになり、そのワールドを監視する全プラグインが処理し終えるとサーバーが破棄します。保存するのは最大 262,144 件または 32 MiB で、超えると古いものから捨て、ページでは取りこぼしとして数えます。新しい記録は、サーバーの起動時、ワールドが読み込み直されたとき、どのプラグインも監視していなかったワールドの監視が始まったときに始まります。以前の記録の番号を渡すと、保存中で最も古い変更からのページが返り、取りこぼしは 9,223,372,036,854,775,807 件になります。その間の変更は数えられていないためです。このプラグインがまだ監視していないワールドでは `not_found`、ワールドを読めない呼び出しでは `wrong_phase` を返します。ページには、ほかのプラグインだけが求めた種類の変更も含まれます。今後のサーバーで種類が増えることもあるので、知らないものは読み飛ばしてください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `from` | `i64` | 最初に読む変更の番号。前のページの値、または保存中で最も古いものなら 0（取りこぼしは 0 件になります）。 |
| `most` | `i32` | 読む変更の最大数。1 から 16,384。1ページは最大 1 MiB で、それより大きい変更は単独で返ります。 |

結果: `bytes`. リトルエンディアン。次に読む番号 `i64`、このページの最初の変更の番号 `i64`、取りこぼした数 `i64`、まだ待っている数 `i64`、変更と原因の数 `i32` が続きます。各変更は 56 バイトで、ゲーム時間 `i64`、x・y・z `i32`、変更前後のブロック状態 `u32`、スロット `i32`（なければ -1）、種類 `i32`（0 はブロック、1 はブロックエンティティのデータ、2 はスロット、3 はアイテムがワールドに落ちた、4 はプレイヤー・モブ・ホッパーが取った、5 は別のアイテムに合流した、6 は失われた、7 は額縁、絵画、防具立て、ボート、トロッコ、エンドクリスタルの設置、8 はその消失、9 はエンティティやエンダーチェストが持つ中身のスロット）、原因の番号 `i32`、変更前後のデータ長 `i32`、0 が 8 バイトです。各原因は、原因 `i32`、フラグ `i32`（1 は実行者あり、2 は場所あり）、実行者の UUID（`i64` 2つ）、発生元の x・y・z `i32`、エンティティの種類とプラグイン ID（それぞれ長さ `i32` と UTF-8）です。その後に各変更の前後のデータが順に NBT で続きます。アイテムの場合、変更前のデータは `i64` 2つずつの UUID が2つで、変更後のデータはスタックです。1つ目の UUID はそのアイテムのもの、2つ目は種類 3 では投げたプレイヤーまたはモブ、種類 5 では合流先のもので、なければ 0 です。原因は `world_guards_set` のもののほか、0 その他、1 プレイヤー、2 プラグイン、3 コマンド（実行したプレイヤーが行為者）、19 ホッパー、28 レッドストーン、29 ポータル、30 長く放置されて消えたアイテムです。種類 7 と 8 では、変更前がアイテムと同じ形のエンティティの UUID、変更後がエンティティのデータです。種類 9 では、変更前が、持ち主の UUID（`i64` 2つ）、そのエンティティタイプ（長さ `i32` と UTF-8）、続いて NBT のスタック（なければ空）、変更後がスタックです。エンダーチェストの持ち主はそのプレイヤーで、位置はプレイヤーのいる場所、種類は `minecraft:player` です。額縁はスロット 0 で、ブロック状態は変更前後のアイテムの回転（0 から 7）です。防具立てのスロットは、0 がメインハンド、1 がオフハンド、2 が足、3 が脚、4 が胴、5 が頭です。16 を求めた場合、エンティティが壊れたときに持っていたものは種類 8 のデータに入り、それ自体の変更はありません。

## world_guards_set

このプラグインが保護するワールドの範囲を置き換えます。サーバーは、範囲が拒否するものを、プラグインを呼ばずに、ワールドを処理するすべてのスレッドで自ら拒否し、プラグインがエラーや予算超過で無効になっても続けます。範囲は次のティックから、置き換えるかプラグインをアンロードするまで有効です。リロードしても再起動しても残ります。ワールドとともに保存され、最初のティックの前から有効です。いないプラグインの範囲は、戻るまで待ちます。同じプラグインの範囲では、その原因に触れている最も優先度の高いものが決め、同順位なら拒否が勝ちます。別のプラグインが拒否するものを許可することはできません。指定できる原因は、2 ほかのプラグインによる変更、3 コマンドによる変更、4 TNT、5 クリーパー、6 火の玉、7 ウィザー、8 その他の爆発、9 火の延焼、10 火によるブロックの焼失、11 溶岩による着火、12 雷、13 水、14 溶岩、15 溶岩や水が石や氷になること、16 ピストン、17 落下ブロック、18 ディスペンサー、20 モブ、21 成長（骨粉も含む）、22 草・キノコ・スカルクの広がり、23 葉・サンゴ・草・ナイリウムの枯死、24 雪と氷の生成、25 雪と氷の融解、26 農地の乾燥、27 銅の風化、29 火によるネザーポータルの開通です。枠の内側で 1 か所でも禁止されていれば、ポータル全体が開通しません。発生元は火の位置です。ブロックの変更ではないものが4つあります。32 はどちらかが範囲内にいるときのプレイヤー同士の攻撃、33 は自然またはスポナーによるモブの出現、34 はプレイヤーが受けるあらゆるダメージ、35 は飛び道具・モブ・爆発による額縁、絵画、防具立て、乗り物、エンドクリスタルへのダメージです。残りはプレイヤーの行動で、範囲はメンバー以外の全員に拒否します。36 はブロック、額縁などの掛かったもの、防具立て、乗り物の破壊、37 はそれらの設置や変更、38 はドア、ボタン、レバー、ベッド、作業用ブロックの使用、39 はアイテムを入れるものを開くこと（書見台の本は読めます）、40 はモブと乗り物の使用、41 は動物への攻撃、42 はモンスターへの攻撃、43 は農地、カメの卵、氷を踏み荒らすこと、44 は感圧板、トリップワイヤー、大きなドリップリーフ、45 は範囲に入ること、46 は範囲から出ること（徒歩、騎乗、ポータル、ほかのプラグインによる移動）、47 はアイテムを落とすこと、48 は拾うこと、49 はそこからまたはそこへのエンダーパールとコーラスフルーツです。53 は、コマンドによるテレポート、参加、リスポーンで範囲に来ることです。そこに参加またはリスポーンするはずだったプレイヤーは、別の範囲が拒否していても、ワールドのスポーン地点へ移ります。プレイヤーがブロックを撃つことは、退出した後でもその人の行為とみなされ、乗っているものが 44 のブロックを通ることも同じです。ディスペンサーやモブが撃ったものと、落としたアイテムは誰の行為にもなりません。メンバーは 2 と 3 も拒否されず、範囲がそれを設定したプラグイン自身を止めることはありません。残りは、50 が落下によるプレイヤーのダメージ、51 がモブによるプレイヤーのダメージ、52 がモンスターだけの出現、54 が食料またはピースフルでの回復、55 が空腹になることで、54 と 55 はメンバーにも適用されます。2 と 3 には、プレイヤー以外のエンティティの追加、移動、ダメージ、削除と、そのデータやアイテムの変更も含まれます。範囲が拒否した爆発は、範囲内の額縁、絵画、防具立て、乗り物、落ちているアイテムも傷つけません。種類のリストを持つ範囲は、指定することすべてをその種類だけ、またはそれ以外のすべてに適用し、残りは優先度の低い範囲に任せます。指定できる原因と、その対象は次のとおりです。4 から 8 は爆発するエンティティ（ベッドとリスポーンアンカーにはありません）、20 はモブ、21、22、23、25 は成長、拡散、枯死、融解するブロックか、その場所が変わった後のもの、24 は生成されるもの、33 と 52 はモブ、35 と 40 から 42 はエンティティ、36 は壊されるブロックまたはエンティティ、37 は設置または変更されるブロック、設置または変更されるエンティティ、あるいはアイテムが関わる場合に使うアイテム（リピーターの調節、ベリーの収穫、額縁の中身の回転では、アイテムは関わりません）、38、39、43、44 はブロック、または開かれるエンティティ、49 はアイテムです。名前は、それを持つすべてのレジストリのものを指します。どのレジストリにもない名前は何も対象にせず、タグは `/reload` の後もその時点の中身を指します。同じ番号の範囲は、外から来るものに対して1つの場所として扱います。範囲の形式の誤り、長すぎて表示できないメッセージ、長すぎるリスト、ほかの原因、種類のリストを持つ範囲でどの種類も対象にしない原因には `bad_argument` を返します。テキストコンポーネントのメッセージは `player_send` と同じように失敗します。NBT でないバイト列には `bad_layout`、コンポーネントでないものには `bad_argument`、サーバーがまだコンポーネントを読めないうちは `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `boxes` | `bytes` | リトルエンディアンで、最大 65,536 個の範囲、8 MiB まで。何も保護しないなら空。最初に、範囲、グループ、角、メッセージの数 `u32`、どの範囲も拒否しないグループ `u32`、リストの数 `u32`。次に範囲ごとに 80 バイトで、最小の x・y・z `i32`、最大の x・y・z `i32`（どちらも範囲に含む）、優先度 `i32`、メンバーのグループ `u32`、範囲を切り抜く多角形の最初の角の番号 `u32` と角の数 `u32`（3～1,024、範囲全体なら 0）、拒否されたプレイヤーに見せるメッセージ `u32`、`player_boxes_changed` が知らせるタグ `u32`（なければ 0）、続いて原因ごとに1ビット `1 << cause` の `u64` マスクが3つで、拒否、許可、範囲外から来た場合だけ拒否（2、3、36 以上は指定不可）の順、さらに 33 と 52 の対象とするモブのリスト `u32`（すべてなら 0）、範囲の指定すべてが対象とする種類のリスト `u16`（最初の 4,096 個のいずれか。それ以外のすべてを対象にするなら 32,768 を足し、絞らないなら 0）、1つの場所として扱う範囲の番号 `u16`（なければ 0）です。最後の2つは、1.40 より前は 0 が 4 バイトでした。その後に、各グループ（数 `u32`、0 が 4 バイト、プレイヤーの UUID を `i64` 2つずつ）、各角（x・z `i32`）、各メッセージ（長さ `u32` と UTF-8、Modified UTF-8 で最大 65,535 バイト。1.40 以降は、長さの最上位ビットを立てて、`player_send` が受け取る形のテキストコンポーネントの NBT を最大 64 KiB 入れることもできます）、各リスト（数 `u32` と、メッセージと同じ形式の ID。モブのリストではエンティティタイプ、種類のリストではブロック、エンティティタイプ、アイテム、または `#` に続けてそれらのタグ）が続きます。プラグイン独自のモブをプレイヤーの攻撃から守るには `types` を指定します。1.0 と同様に、`types` のない範囲でも `ACT_BREAK` と `ACT_PLACED_HURT` により、`pickable` なオブジェクトを直接攻撃や飛び道具から守れます。タグや `:bat` のような名前が一致するのは `types` だけです。従来の `mobs` リストでは、これまでどおりスポーン時だけエンティティタイプの ID を照合します。1 回の呼び出しにつき名前は合計 65,536 個までで、`types` が使うリストだけを数えます。共有するリストは 1 回だけ数えます。グループ、メッセージ、リストは 1 から数え、0 はなしです。 |

成功時は 0 を返します。

## world_edit

ワールドの任意の場所にある任意の数のブロック、バイオーム、エンティティの編集をキューに入れます。次のティックに始まり、渡した順に1ティック最大 `rate` 個を変更し、必要なチャンクは到達時に読み込み、プラグインがアンロードされても続きます。置き換えたブロックは、中身があっても何も落としません。想定と違うブロックと、ほかのプラグインの範囲が拒否するブロックはそのまま残し、競合として数えます。進み具合と取り消し用の行は `world_edit_read` で読みます。サーバーの変更記録には、原因としてプラグインと `actor` が残ります。サーバー停止時に実行中だった編集は後で完了しません。取り消し用の行を置く空きがなくなった編集は、そこで止まります。`flags` のビット 30 を立てると、どちらの場合も進んだところまで取り消せます。このビットの付いた編集は、プラグインが無効になったときも止まります。行を置く空きがなくなると、プラグインが続きを読むのを最大 1 分待ちます。取り消し用の行を残す編集でブロックエンティティの NBT を書き込めない場合、ブロックをそのまま残し、失敗に数えます。ビット 30 を立てた場合に限り、取り消し用の行と 64 バイトのページヘッダーの合計が 1 MiB を超えるブロックやエンティティも飛ばし、失敗に数えます。このプラグインの編集と取り消し用の行がそのワールドで 64 MiB に達していると `budget_exceeded`、行の形式の誤り、未知のブロック状態、ワールド外の高さには `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `flags` | `u32` | 各ブロックの `BLOCK_UPDATE_*` フラグ。`block_set` と同じです。ビット 31 を立てると取り消し用の行を残しません。ビット 30 は API 1.31 以降で使え、編集の実行中に `world_edit_read` で行を読めるようにします。ビット 31 とは併用できません。古いサーバーは `bad_argument` で拒否します。 |
| `rate` | `i32` | 1ティックに変更するブロックの最大数。1 から 65,536。1つのワールドの編集全体で 65,536 を分け合います。変えずに残したブロックは 8 個で 1 個と数えます。 |
| `actor_most` | `i64` | 編集を行うプレイヤーの UUID の上位の半分、または 0。 |
| `actor_least` | `i64` | 下位の半分、または 0。 |
| `rows` | `bytes` | リトルエンディアンのブロック列。x・y・z `i32`、現在そこにあるはずの状態 `u32`（何でもよければ 0xFFFFFFFF）、設定する状態 `u32`、ブロックエンティティのデータ長 `i32`、そのデータの NBT コンパウンド。長さが負なら別の種類の行です。-1 はブロックの列で、東へ並ぶ数 `i32` が続きます。-2 はバイオームで、状態はそのレジストリ ID、上へ並ぶ 4×4×4 のセルの数 `i32` が続きます。-3 はエンティティの追加で、NBT の長さ `i32` とその NBT が続きます。-4 はエンティティと、それに乗っているプレイヤー以外のものすべての削除で、その UUID が `i64` 2つで続きます。 -6 は直方体を設定します。12 に続いて、東、上、南への大きさ `i32` が 3つで、合計は最大 268,435,456 ブロックです。チャンクごとに進み、各チャンクの中では東、南、上の順です。-7 はこの呼び出しの後続の行で使う状態の集合を、-8 は状態の配合を定義します。x は 0 から 63 の番号、y と z は 0 で、残りの長さ `i32` と、1 から 4,096 組の `u32` の組が続きます。集合の組は各区間の最初と最後の状態で、想定する状態はそれらなら 0、それら以外なら 1、設定する状態は 0 です。配合の組は状態とその重み（1 以上、合計 2,147,483,647 まで）で、想定する状態と設定する状態はシードの下位半分と上位半分です。その後のブロック、列、直方体では、0xC0000000 に集合の番号を足したものを想定する状態に、または配合の番号を足したものを設定する状態に使えますが、ブロックエンティティのデータとは併用できません。集合に含まれないブロックは通過するだけで、競合になりません。配合はブロックの位置とシードだけで選び、どのバージョンでも同じ結果になります。定義 1 つは、組の数と同じ数のブロックとして `rate` に数えます。API 1.33 以降、-9 はそこにあるコンテナのスロットを設定し、ほかのスロットとブロックは残します。ただし、模様入りの本棚、ジュークボックス、書見台は、入っているものを状態に反映します。設定する状態は 0 で、残りの長さ `i32` が続き、その後に 1 から 256 個のスロットごとに、重複なしで、番号 `i32`、想定するスタックの長さ `i32`（何でもよければ -1）、入れるスタックの長さ `i32`、そしてその両方が続きます。スタックは `world_changes_read` と同じ、スロットのない NBT コンパウンドで、なければ空です。スロット -1 は、看板の文字やジュークボックスのレコードなど、ブロックエンティティがアイテムのほかに持つものです。スロット 1 つはブロック 1 つとして数えます。スロット -1 に戦利品テーブルを入れると、戦利品がコンテナの中身すべてと入れ替わってしまうため失敗します。想定と違うものが入っているスロットは競合で、そこにブロックエンティティがない場合や戦利品がまだ決まっていない場合はすべてが競合です。スタックを保持できないスロットは失敗します。スタックはアイテムの作成や消失ではないので、イベントは発生しません。 -5 は、次の -5 までの後続の行を配置します。長さは 0、想定する状態は `BlockMirror`、設定する状態は `BlockRotation` です。行はまず反転し、次に 0, 0, 0 のブロックを中心に回転し、最後に x・y・z だけ移動します。ブロックの状態とエンティティにも適用され、上下を逆にしてもエンティティは立ったままですが、額縁と絵画は別です。バイオームは、その角が入るセルに置かれます。想定する状態は渡したとおりに比べ、-4 は変わりません。この行 1 つは 1 MiB とは別に付けられます。古いサーバーは、これらを含む編集を `bad_argument` で拒否します。 |

結果: `i64`. 編集の番号。

## world_edit_read

このプラグインの編集がどこまで進んだかと、終了後は取り消し用の行を、最後に変更したブロックから順に返します。その行を `world_edit` に渡すと取り消せます。各行は編集後のブロックを想定するので、その後に変わったものは残ります。`flags` のビット 30 を立ててキューに入れた編集と、`kinds` に 4 を含むコピーは、実行中にも、作った順に行を返します。そのため、取り消すにはその行を最後から最初へ適用します。いったん読めるようになった行は変わらず、あるティックの行はそのティックのパケットフェーズから読めます。このような編集を 0 より大きい番号から読むと、それより前の行はこのプラグインが受け取り済みということになり、呼び出しが成功するとサーバーがその行を破棄し、64 MiB の計算にも入らなくなります。まだ残っている最初の行より前から読むと、行は返らず、続きを読む番号だけが返ります。プレイヤーがおらずサーバーが一時停止している間は、プラグインが呼び出されないため、このような編集は待ちます。終わった編集は 12,000 ティック保存されます。ほかの編集と、キューに入れたティックでは `not_found` を返します。`world_copy` のコピーでは、コピーした内容を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `edit` | `i64` | 編集の番号。 |
| `from` | `i64` | 読み飛ばす行の数。前のページの値、または 0。 |
| `most` | `i32` | 読む取り消し用の行の最大数。0 から 65,536。1 ページは最大 1 MiB です。実行中の読み取りを有効にしていない編集とコピーに限り、それより大きい行を単独で返すことがあります。 |

結果: `bytes`. リトルエンディアン。状態 `i32`（0 は待機、1 は実行中、2 は完了、3 は停止）、ほかのプラグインの範囲が拒否した競合の数 `u32`（最大値で止まり、編集でビット 30 を立てた場合（API 1.31 以降）を除き、オフセット 4～7 の値は 0 です）、続いて `i64` で、処理したブロック数、全ブロック数、変更数、競合数、失敗数、次に読み飛ばす行数、破棄した行も含む行の総数。その後に `world_edit` が受け取る形の取り消し用の行が続きます。

## world_edit_end

次のティックの開始時に、このプラグインの編集をその時点で止め、済んだ分を取り消す行は残します。終わった編集なら破棄します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `edit` | `i64` | 編集の番号。 |

成功時は 0 を返します。

## world_copy

ワールドの任意の場所の範囲を、`world_edit` が受け取る行にコピーする処理をキューに入れます。次のティックに始まり、1ティックに最大 `rate` ブロックを読み、必要なチャンクを順に読み込みます。進み具合は `world_edit_read` で確認し、終了後は最初にコピーしたものから順に行を読めます。不要になったら `world_edit_end` で破棄します。処理中に読み終えた場所で変わったものは含まれません。別の場所に貼り付けるには、すべての行の位置に同じずれを足すか、API 1.34 以降なら行の前に -5 の行を置きます。後者なら反転と回転もできます。このプラグインの編集と合わせて 64 MiB を超えるコピーはそこで止まるので、大きいものは `kinds` に 4 を足して実行中に読み取ってください。`kinds` に 4 を足すと、64 バイトのページヘッダーと合わせて 1 MiB を超える行の手前でコピーが止まります。268,435,456 ブロックを超えるか空きがなければ `budget_exceeded` を、角が逆の範囲やワールドの外の範囲には `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 範囲。両方の角を含みます。 |
| `kinds` | `u32` | ブロックとブロックエンティティのデータに加えてコピーするもの。1 はバイオーム、2 はプレイヤー以外のエンティティ。API 1.31 以降は 4 を足すと、`world_edit_read` の説明のとおり、実行中に行を読めます。古いサーバーは `bad_argument` で拒否します。 |
| `rate` | `i32` | 1ティックに読む最大ブロック数。1～65,536。1つのワールドの編集とコピーは合わせて 65,536 を分け合います。 |

結果: `i64`. コピーの番号。編集の番号と同じように使います。

## particle_show

バニラのすべての種類のパーティクルを、`/particle` で指定できるオプション付きで表示します。たとえば `minecraft:dust` の色や `minecraft:block` のブロックです。`player` を指定しない場合、位置は呼び出し元のリージョン内でなければなりません。バニラが読み取れない種類やオプション、送信できないアイテムでは `bad_argument`、プラグインが登録したパーティクルの種類では `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `particle` | `bytes` | 名前のないバイナリ NBT の compound。`type` と、その種類のオプションを `/particle` と同じ形で入れます。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 各軸方向の広がり。 |
| `count` | `i32` | パーティクルの数。0 の場合は、`spread` の方向へ `speed` の速さで動くパーティクルを 1 つ表示します。 |
| `speed` | `f32` | パーティクルの速さ。 |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | `ParticleFlag` のビット、または 0。ほかのビットでは `bad_argument` を返します。 |
| `player` | [`handle:player`](README.md#handles) | パーティクルを送る唯一のプレイヤー。このリージョンと `world` にいる必要があります。null の場合は 32 ブロック以内、`force` があれば 512 ブロック以内のすべてのプレイヤーに送ります。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## chunk_loaded

ロード済みワールドのチャンクがロードされていて、ブロックを読めるかどうかを返します。何もロードしません。チャンクは `terrain_request` で要求してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X。 |
| `chunk_z` | `i32` | チャンクの Z。 |

該当する場合は 1、そうでなければ 0 を返します。

## chunk_load

ブロックを読めるように、戻る前にチャンクを読み込みます。まだなければ生成します。Paper と同じくサーバーは読み込みを待ち、その時間はプラグインの予算に数えません。エンティティのティック中や、チャンクの読み込み中・アンロード中のイベントなど、サーバーが待てないときは 0 を返します。ティックがプラグインのファイルとチャンクをすでに 15 秒待ったときも同じで、`crash-hang-seconds` か `max-tick-time` が 25 秒に満たなければこれより短くなります。チャンクは後のティックで読み込まれていることがあります。チャンクは保持されず、数ティック後にアンロードされることがあります。待てるのは WebAssembly プラグインだけです。ネイティブプラグインは、ロードされていないチャンクには `unsupported` を受け取るので、`terrain_request` で要求してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X。 |
| `chunk_z` | `i32` | チャンクの Z。 |

該当する場合は 1、そうでなければ 0 を返します。

## world_uuid

ワールド自身の UUID。再起動後も変わりません。Bukkit がワールドのフォルダーの `uid.dat` に残したもの、なければワールドのシードとディメンションから作ったものです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |

結果: [`layout:Uuid`](types.md#uuid). UUID。

## world_sound

聞こえる距離にいるすべてのプレイヤーに音を鳴らします。名前の書き方は `player_sound` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | このリージョンのワールド。 |
| `sound` | `str` | 音の ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 鳴らすときのスライダー。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 位置。 |
| `volume` | `f32` | 音量。通常は 1。1 より大きいと遠くまで届きます。 |
| `pitch` | `f32` | 音の高さ。通常は 1。 |

成功時は 0 を返します。

## world_state

ロード済みワールドの時刻、天候、難易度、設定を読み取ります。この呼び出しで `world_set_*` により設定した値も反映されます。この呼び出しで設定した時刻に月が追従するのは、適用された後です。すべてのワールドで共通のゲーム時間は `server_tick` で得られます。ロードされていないワールドは `stale_handle`、まだ開いている途中のワールドは `pending`、開けなかったワールドは `io_error`、ワールドのものではないハンドルは `bad_handle`、プラグインのロード中は `wrong_phase` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |

結果: [`layout:WorldState`](types.md#worldstate). ワールドの状態。

## world_game_rule

ロード済みワールドのゲームルールを読み取ります。`pvp`、`spawn_mobs`、`natural_health_regeneration` は、プラグインがこのワールドに設定した値があれば、その値を返します。サーバーにないルールや、実験的機能が無効なルールは `not_found`、ロードされていないワールドは `stale_handle`、まだ開いている途中のワールドは `pending`、開けなかったワールドは `io_error`、ワールドのものではないハンドルは `bad_handle`、プラグインのロード中は `wrong_phase` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `rule` | `str` | ルールの ID。例：`minecraft:keep_inventory`。`minecraft:` は省略できます。 |

結果: `str`. `/gamerule` の表示と同じ `true`、`false`、または整数。

## world_guards_read

このプラグインがワールドで保護している範囲。再起動後にそこにあるものなどを調べられます。返すのは今有効なものなので、同じ呼び出しで設定したものは含まず、ほかのプラグインのものも含みません。ページをつなげれば、そのまま `world_guards_set` に渡せます。範囲は優先度の高い順、同じ優先度なら渡した順、各グループのメンバーは UUID 順で、名前には名前空間が付きます。そのワールドに何もないプラグインは、範囲が 0 個のものを読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `from` | `i64` | 読み飛ばすバイト数。最初は 0、その後は読み取ったバイト数。各ページはその時点で有効な範囲のものなので、すべてのページを 1 回の呼び出しで読み取ってください。 |

結果: `bytes`. リトルエンディアン。全体のバイト数 `i64`、続いて `from` からの最大 1 MiB で、形式は `world_guards_set` が受け取るものと同じです。終わりを過ぎると何も続きません。

## chunk_entities_loaded

チャンクが完全に読み込まれ、エンティティの準備ができているかを返します。一時停止中のチャンクや空のチャンクでも準備ができている場合があります。この確認でチャンクをロードしたり、読み込みを開始したりすることはありません。保存されたエンティティを読み込めないチャンクでは、ずっと false のままです。チャンクがロードされたままでもエンティティがいったん消えて読み直されることがあるため、確認と検索は同じ呼び出しの中で行ってください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X。 |
| `chunk_z` | `i32` | チャンクの Z。 |

該当する場合は 1、そうでなければ 0 を返します。

## world_game_features

読み込んだワールドで有効なゲームの機能を列挙します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |

結果: `bytes`. 機能 ID の文字列を格納した NBT リスト。順序は変わることがあります。

## world_void_damage

この呼び出しで予約した変更を含めて設定を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込まれているワールド。 |

結果: [`layout:WorldVoid`](types.md#worldvoid). 読み込まれているワールドで生物が受ける奈落のダメージ。

## world_set_void_damage

ティック境界で設定を適用し、ワールドをアンロードするまで保持します。負のダメージや有限でない値には `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込まれているワールド。 |
| `enabled` | `bool` | 奈落でダメージを与えるかどうか。 |
| `amount` | `f32` | 通常のダメージ計算を行う前の 1 回分のダメージ。0 なら攻撃を省きます。 |
| `offset` | `f64` | 建築できる最低高度からの差です。負の値でその高度より下に境界を設定します。既定値は -64 です。境界を下回ったときだけダメージを受けます。 |

成功時は 0 を返します。

## world_sound_with

`world_sound` に再生オプションを追加します。固定距離、またはプラグインが音の登録時に指定した範囲が、音量に基づく半径の代わりになります。距離がその半径未満のプレイヤーにだけ送信します。クライアントは引き続き音量に応じて音を小さくします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | このリージョンのワールド。 |
| `sound` | `str` | 音の ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 鳴らすときのスライダー。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 位置。 |
| `volume` | `f32` | 音量。通常は 1。1 より大きいと遠くまで届きます。 |
| `pitch` | `f32` | 音の高さ。通常は 1。 |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | サウンドの種類、エンコード、可聴距離を指定するオプション。未使用のフィールドは 0 にします。 |

成功時は 0 を返します。

## world_clock

このワールドで動作中または一時停止中の時計を読み取ります。この呼び出しで予約した時刻の変更も反映します。キーの形式が不正な場合は `bad_argument`、未知のキーの場合は `not_found` を返します。`paused` は時計自体の一時停止を示し、`/tick freeze` で時計が止まっている間は偽のままです。なくなったワールドでは `stale_handle`、まだ開いている途中のワールドでは `pending` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 対象のワールド。 |
| `name` | `str` | `world_clock` のキー。既定の時計を読むには空文字列を指定します。 |

結果: `bytes`. `name`（文字列）、`ticks`（long）、`fraction` と設定値 `rate`（float）、バイトフラグ `paused`、`advance_time`、`is_default`、`own_clocks` を含む NBT コンパウンド。時計を指定せず、ワールドに既定の時計がない場合は空です。

## terrain_request_batch

すべてのチャンクの一時読み込みチケットをまとめて要求します。一部だけを受け付けることはありません。読み込み時に地形が生成される場合があります。先に `terrain_result` を購読してください。チケット上限は `terrain_request` と共通です。上限はサーバー全体のものです。準備ができたチャンクは、結果が届くまで読み込まれたままです。プラグインを再読み込みすると、結果は届きません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 対象のワールド。 |
| `chunks` | `bytes` | 1 ～ 16 組のチャンク座標。各組は X、Z の順で、それぞれ -1875000 以上 1874999 以下のリトルエンディアン `i32` です。 |
| `flags` | `u32` | ビット 0 はサーバーの上限内で準備済みのチケットを更新します。他のビットは `bad_argument` になります。 |

結果: `i64`. この要求を表す正の番号。対応する `terrain_result` にも同じ番号が入ります。

## region_owns_chunks

現在の呼び出しが、両端を含む長方形の範囲のチャンクを所有しているか調べます。最小値は最大値以下とし、ブロック座標は符号付き32ビット整数の範囲内、チャンク数は最大1,024個です。チャンクの読み込みや予約は行いません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 対象のワールド。 |
| `min_x` | `i32` | チャンクの最小X座標。 |
| `min_z` | `i32` | チャンクの最小Z座標。 |
| `max_x` | `i32` | チャンクの最大X座標。 |
| `max_z` | `i32` | チャンクの最大Z座標。 |

結果: `bool`. サーバースコープの場合、または一時的に借りたものも含めてリージョンが全チャンクを所有している場合は真です。グローバル呼び出しとライブ呼び出しでは偽です。

## world_drop_item

渡したスタックをアイテムエンティティとして出現させる処理をキューに入れます。インベントリは変更しません。ID を予約する前に、スタックとその中身の紐付けを確認し、保存できるかを調べます。スコープ、保護、キャンセルの規則は `entity_spawn` と同じです。プレイヤーがアイテムを投げるイベントは発生しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 呼び出し元のリージョン内の位置。 |
| `stack` | `bytes` | 空でないスタックの NBT。最大 262144 バイトです。 |
| `settings` | `bytes` | 省略可能な NBT コンパウンド。最大 1024 バイトです。`Health`、`Age`、`PickupDelay` は short 型、`Owner` と `Thrower` は UUID で指定します。拾えるまでの待ち時間は既定で十ティックです。 |

結果: [`handle:entity`](README.md#handles). 予約したエンティティです。後で出現が拒否されると、このハンドルは無効になることがあります。

## world_set_biome_remap

選択したワールドで、パケット内のバイオームIDだけを置き換え、プレイヤーに別のバイオームを見せます。表はティックバリアで適用され、そこのチャンクを持つプレイヤーに `chunks_biomes` で送信されます。すべてのペアは同時に適用されるため、2つのバイオームを入れ替えられます。同じ `from_id` が複数ある場合は最後のものが有効です。表はワールドごとに1つだけです。新しい表は、別のプラグインのものも含めて前の表を置き換えます。置き換えられたプラグインには通知されず、その表は戻りません。保存されたチャンクは変更されず、表は所有プラグインのアンロードまたは無効化時に解除されます。空のバッファ、または何も変えないバッファは、このプラグインの表を解除します。変更のたびに、そこにいる各プレイヤーへ持っているすべてのチャンクのバイオームを送信するため、毎ティック変更しないでください。プレイヤーから33チャンクより遠いチャンクは、再送されるまで以前のバイオームのままになることがあります。`pairs` が 65,536 バイトを超える場合、8 バイトの倍数でない場合、範囲外のバイオームIDを含む場合は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込み済みのワールド。 |
| `pairs` | `bytes` | ランタイムバイオームIDのリトルエンディアン `[u32 from_id, u32 to_id]` ペア列。最大 8,192 ペアです。IDは `id_resolve` が返すハンドルの下位 32 ビットです。 |

成功時は 0 を返します。

## world_clear_biome_remap

このプラグインが `world_set_biome_remap` で選択したワールドに設定したバイオームの表をティックバリアで解除し、そこのチャンクを持つプレイヤーに本来のバイオームを送り直します。別のプラグインの表は残ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込み済みのワールド。 |

成功時は 0 を返します。

## world_feature_preview

`minecraft:oak` などの feature を、ワールドを変えずに任意の位置で試す処理をキューに入れます。位置の周囲 9 チャンクを読み込み、1 つのワールドで試すのは 1 ティックに 1 つです。`world_edit_read` で進み具合を確認すると、設置されるはずのブロックとブロックエンティティのデータを `world_edit` が受け取る行として読めます。不要になったら `world_edit_end` で破棄します。各行は元のブロックを期待値に持つので、`world_edit` に渡すと、ほかのプラグインの保護範囲を守り、取り消しができ、その後に変わった場所には触れません。データパックの feature とプラグインの feature タイプも使えます。変わっていないワールドで同じシードを使うと、同じ行になります。行は `/place feature` の動作すべてではありません。エンティティは含まれず失敗として数えられ、ブロックティックと隣接ブロックの更新も含まれません。不明な feature は `failed` が -1、途中で失敗した feature は -2 で停止し、どちらも行はありません。停止して 0 以上なら空きが足りず、行は途中までです。置く場所が見つからない feature は完了になり、たいてい行はありません。名前空間のない ID やワールド外の位置には `bad_argument`、空きがないときや、そのワールドでこのプラグインのプレビューがすでに 64 件待っているときは `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `feature` | `str` | `/place feature` が受け取る feature の ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 試す位置。 |
| `seed` | `i64` | ランダムな選択に使うシード。 |

結果: `i64`. プレビューの番号。編集の番号と同じように使います。

## world_template_list

サーバーの所有者が `world-templates` に置いたワールドテンプレートの一覧です。`world_create` の `source` に使えます。1 行に 1 つ、名前、空白、`region` フォルダーが最後に変わった時刻（Unix ミリ秒）が入り、新しいものから順に並びます。今後のバージョンでは、さらに空白を挟んで項目が増えることがあるので、時刻は次の空白までを読んでください。時刻は、そのフォルダーに最後にファイルが追加または削除された時点です。その場で更新したバックアップの時刻は古いままです。所有者がここにバックアップを置けば、プラグインはそこから復元できます。呼び出すたびにディスクを読むので、毎ティック呼び出さないでください。最大 4,096 件で、それより多い場合は最新のものとは限りません。`region` フォルダーがないものや、`source` が受け取らない名前のものは含まれません。所有者がフォルダーを設定していなければ `unsupported`、読めなければ `io_error`、そのティックでプラグインがファイルを待ちすぎていれば `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. 各行。1 つもなければ空。

## world_regenerate

無人のワールドのスナップショットを置き換えてから同じ設定で再生成します。`world_snapshot` と同様に確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | プラグインの動的 Anvil ワールド。 |

成功時は 0 を返します。

## world_set_game_rule

ティック終了時にこのディメンションだけのルールを保存します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込み済みのワールド。 |
| `rule` | `str` | `minecraft:natural_health_regeneration` のみ。 |
| `value` | `str` | `true`、`false`、継承する場合は空文字列。 |

成功時は 0 を返します。

## world_set_border_effects

警告とダメージを同時に設定します。値はすべて有限かつ非負にしてください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込み済みのワールド。 |
| `distance` | `i32` | 警告距離（ブロック）。 |
| `ticks` | `i32` | 警告時間（ティック）。 |
| `buffer` | `f64` | 境界外の安全距離（ブロック）。 |
| `damage` | `f64` | 安全距離を超えた分のブロックごとのダメージ。 |

成功時は 0 を返します。

## recovery_watch

このプラグイン用の復旧履歴の記録を開始または停止します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `enabled` | `bool` | 監視を開始するには true、停止するには false を指定します。 |

成功時は 0 を返します。

## recovery_query

復旧に関する問い合わせをキューに追加します。応答は `recovery_result` で読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `request` | `bytes` | 問い合わせの `kind` と `body` を含む無名の NBT 複合タグ。 |

結果: `i64`. このプラグイン用のチケット。

## recovery_apply

現在の状態を確認してから実行する復旧要求をキューに追加します。`world_write` と `action_audit` も必要です。補償にはさらに `recovery_compensate` が必要です。結果は `recovery_result` で確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `request` | `bytes` | 操作の `kind` と `body` を含む無名の NBT 複合タグ。 |

結果: `i64`. このプラグイン用のチケット。要求が受理されただけでは、変更が確定したとは限りません。

## recovery_result

内容が変わらない NBT 応答から指定したバイト範囲を読み取ります。応答がまだなければ `not_found`、チケットが期限切れか別のプラグインのものなら `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `ticket` | `i64` | このプラグインが `recovery_query` または `recovery_apply` から受け取ったチケット。 |
| `offset` | `i32` | 読み取りを開始するバイトの位置。先頭は 0 です。 |
| `limit` | `i32` | 読み取るバイト数。1 から 1,048,576 まで。 |

結果: `bytes`. 要求したバイト列を応答の末尾まで返します。0 バイトの場合も含め、ページが要求した長さより短ければ末尾です。
