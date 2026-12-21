---
title: ワールド生成
description: calcite_v1 のワールド生成グループの関数。
---

# ワールド生成

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ワールド生成コンテキストにおけるチャンク段階のセクション、高さマップ、エンティティ、ブロックエンティティ。

## worldgen_stage

このワールド生成呼び出しが処理するチャンクと段階。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layout:StageInfo`](types.md#stageinfo). 段階。

## worldgen_seed

現在のチャンク段階のシード。ワールドシード、プラグイン ID、チャンク、段階から決まります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

結果: `u64`. シード。

## worldgen_section_read

生成中のチャンクのセクション。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `section_y` | `i32` | セクションの Y インデックス。 |

結果: [`layout:ChunkSection`](types.md#chunksection). 前の段階が残したセクション。

## worldgen_section_write

生成中のチャンクのセクションを置き換えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `section_y` | `i32` | セクションの Y インデックス。 |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | 新しい内容。 |

成功時は 0 を返します。

## worldgen_heightmap_write

チャンクの高さマップの一つを置き換えます。高さが既知のジェネレーター向けです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 高さマップ。 |
| `heights` | `bytes` | リトルエンディアンの `i32` 高さ 256 個。インデックスは `z * 16 + x`。 |

成功時は 0 を返します。

## worldgen_add_entity

生成中のチャンクにエンティティを追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | エンティティの種類。 |
| `at` | [`layout:Vec3`](types.md#vec3) | チャンク内の位置。 |
| `nbt` | `bytes` | エンティティに追加する NBT。空でもかまいません。 |

成功時は 0 を返します。

## worldgen_add_block_entity

生成中のチャンクにブロックエンティティを追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | チャンク内の位置。 |
| `nbt` | `bytes` | ブロックエンティティの NBT。 |

成功時は 0 を返します。

## worldgen_density

生成中のディメンションのシードで初期化されたサンプラーを使い、指定ブロックでバニラまたはデータパックの密度関数をサンプリングします。ステージの乱数列は進みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | 密度関数。 |
| `x` | `i32` | ブロックの X 座標。 |
| `y` | `i32` | ブロックの Y 座標。 |
| `z` | `i32` | ブロックの Z 座標。 |

結果: `f64`. 密度の値。

## worldgen_sections_read

一度の呼び出しでこのチャンク段階の全セクションを読みます。この段階の保留中の書き込みも含みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. ワールドの最下部から最上部までの連続するリトルエンディアンの `ChunkSection` レコード。

## worldgen_sections_write

一度の呼び出しで全セクションの置き換えを準備します。不正なレコードがあれば保留中の書き込みは一切変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `sections` | `bytes` | ちょうど `height / 16` 個の連続するリトルエンディアンの `ChunkSection` レコード。最下部のセクションから並べます。 |

成功時は 0 を返します。

## worldgen_claim

ディメンション内で選んだチャンク生成ステージをラップまたは置き換えます。スポーン地点と構造物検索は置き換えのみ可能です。どちらかをラップ用マスクに含めると `bad_argument` を返します。全ディメンションのジェネレーター全体を対象にするには、同じマスクを使い、対象を空にするか `*` を指定します。従来のワールド生成のクレームは地形のみを対象とします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, ロード時のみ | `providers` | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | ディメンションの識別子。空または `*` は全ディメンションを表します。 |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | ラップまたは置き換え。 |
| `priority` | `i32` | 値が大きいほどラップは先に実行され、置き換えでは優先されます。 |
| `stages` | `u32` | `WorldgenStage` ごとに 1 ビットを割り当て、ビット 7 はスポーン地点、ビット 8 は構造物検索です。ビット 4 は独立したステージではありません。ゼロや未定義のビットは無効です。同じプラグインが同じ対象について取得済みのステージや操作を再び要求すると競合します。 |

結果: [`handle:provider`](README.md#handles). クレームのハンドル。

## worldgen_raw_seed

生成対象ワールドの元のシードです。Vanilla のディメンションはワールドのシードを共有し、動的ワールドは個別に設定されたシードを使います。`worldgen_seed` と異なり、プラグイン、チャンク、ステージには依存しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

結果: `i64`. 符号付き 64 ビットのワールドシード。

## worldgen_generator

ジェネレーター全体として、選んだステージを取得します。これらのステージでは Vanilla の生成は行われないため、`provider_call_vanilla` は `unsupported` を返します。他のプラグインのラップは、このジェネレーターの結果を包む形で実行されます。ジェネレーターが失敗するか無効になると、そのディメンションの新しいチャンクは待機し、Vanilla や他のプラグインが代わりに生成することはありません。プラグイン ID、`version`、`config` は、各ディメンションでチャンクを生成したジェネレーターを識別します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, ロード時のみ | `providers` | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | ディメンションの識別子。空または `*` は全ディメンションを表します。 |
| `priority` | `i32` | 置き換え同士では値が大きいものが優先されます。 |
| `stages` | `u32` | `worldgen_claim` と同じマスク。チャンクステージを 1 つ以上含めます。 |
| `version` | `str` | ジェネレーターの出力のバージョン。1～64 バイト。同じシードと設定で異なるチャンクになる場合にのみ変更します。 |
| `config` | `bytes` | この対象に対するジェネレーターの設定。形式は自由で、最大 65536 バイト。空でも構いません。 |

結果: [`handle:provider`](README.md#handles). クレームのハンドル。

## worldgen_config

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. TODO

## worldgen_block_get

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

結果: `u32`. TODO

## worldgen_block_set

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `state` | `u32` | TODO |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | TODO |

成功時は 0 を返します。

## worldgen_section_read_at

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `section_y` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |

結果: [`layout:ChunkSection`](types.md#chunksection). TODO

## worldgen_schedule_tick

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `target` | [`handle:registry_entry`](README.md#handles) | TODO |
| `priority` | `i32` | TODO |

成功時は 0 を返します。

## worldgen_place_feature

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `seed` | `i64` | TODO |

成功時は 0 を返します。

## worldgen_place_template

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | TODO |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | TODO |
| `integrity` | `f32` | TODO |
| `seed` | `i64` | TODO |
| `entities` | `bool` | TODO |

成功時は 0 を返します。

## worldgen_place_vanilla

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | TODO |

成功時は 0 を返します。

## worldgen_start_structure

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | TODO |
| `any_biome` | `bool` | TODO |

成功時は 0 を返します。

## worldgen_biome_at

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

結果: `u32`. TODO

## worldgen_climate

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

結果: [`layout:ClimatePoint`](types.md#climatepoint). TODO

## worldgen_height_at

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | TODO |

結果: `i32`. TODO

## worldgen_column_read

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |

結果: `bytes`. TODO

## worldgen_sea_level

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

結果: `i32`. TODO

## worldgen_data_write

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `str` | TODO |
| `value` | `bytes` | TODO |

成功時は 0 を返します。

## worldgen_data_read

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |
| `key` | `str` | TODO |

結果: `bytes`. TODO

## worldgen_cache_get

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `bytes` | TODO |

結果: `bytes`. TODO

## worldgen_cache_put

TODO

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.8 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `bytes` | TODO |
| `value` | `bytes` | TODO |

成功時は 0 を返します。
