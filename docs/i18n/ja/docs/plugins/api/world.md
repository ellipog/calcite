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

実行時にワールドを作成または読み込みます。返されたハンドルは最初は保留中です。`world_open_state` で状態を確認できます。オープンに成功した直後のティック境界でワールドが公開されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内にある新しいディメンションの ID。 |
| `settings` | `bytes` | NBT コンパウンド: 文字列の `dimension_type` と `generator` (`generator` はバニラのノイズ設定 ID)、long 型の `seed`、省略可能な文字列の `storage` (既定値は `anvil` で、唯一サポートされるストレージ)。 |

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

## terrain_top_y

公開済みのワールドで、完全に読み込まれたチャンクの高さマップの列を1つ読み取ります。呼び出し元リージョン外も対象です。未準備なら `pending` を返します。地形は読み込まず、生成用の高さマップは指定できません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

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

呼び出しが成功したら、移動先チャンク1つに一時的な読み込みチケットを予約します。処理は後続のティックで行われ、プレイヤーは移動しません。準備状況は `terrain_top_y` または `terrain_block_get` で確認できます。サーバー全体で保留中と有効なチケットが16件に達すると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | region, global | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 移動先のワールド。 |
| `x` | `i32` | ワールドの範囲内のブロック X 座標。 |
| `z` | `i32` | ワールドの範囲内のブロック Z 座標。 |

成功時は 0 を返します。
