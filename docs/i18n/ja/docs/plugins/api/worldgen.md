---
title: ワールド生成
description: 地形を生成します。チャンクの生成中にブロック、ハイトマップ、エンティティ、ブロックエンティティを設定します。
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

チャンクの高さマップの一つを置き換えます。高さが既知のジェネレーター向けです。`complete` と `initial_mobs` では `wrong_phase` を返します。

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

ディメンション内で選んだチャンク生成ステージをラップまたは置き換えます。スポーン地点と構造物検索は置き換えのみ可能です。どちらかをラップ用マスクに含めると `bad_argument` を返します。全ディメンションのジェネレーター全体を対象にするには、同じマスクを使い、対象を空にするか `*` を指定します。従来のワールド生成のクレームは地形のみを対象とします。`complete` には `complete_worldgen`、置換モード、特定のディメンション、他のビットを含まないマスク 512 が必要です。ワイルドカードを含め、同じディメンションの他のチャンクステージの申請と、地物タイプの申請は `conflict` になります。スポーン位置（128）と構造物の検索（256）は、それぞれ別の申請で併用できます。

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

## worldgen_random_next

地物の配置に使う乱数の次のビット。`BitRandomSource.next`。その後に地物を配置するものは、止まったところから続けます。`feature` プロバイダーの呼び出しでだけ使え、ほかでは `wrong_phase`。ビット数が 1 から 32 でなければ `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | なし | `feature_types` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `bits` | `u32` | ビット数。1 から 32。 |

結果: `i32`. ビット。0 からの数で、32 ビットなら任意の `i32`。

## worldgen_height

地物を配置している場所の `getHeight`。ある列でハイトマップが数える最も高いブロックの 1 つ上、数えるものがなければワールドの最も低い Y です。`feature` プロバイダーの呼び出しでだけ使え、ほかでは `wrong_phase`。存在しないハイトマップでは `bad_argument`、地物が書き込めるチャンク、つまり装飾中のチャンクを中心とする 3 かける 3 の外では `out_of_region`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | なし | `feature_types` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `heightmap` | `u32` | `Heightmap.Types` でのハイトマップの番号。0 `WORLD_SURFACE_WG`、1 `WORLD_SURFACE`、2 `OCEAN_FLOOR_WG`、3 `OCEAN_FLOOR`、4 `MOTION_BLOCKING`、5 `MOTION_BLOCKING_NO_LEAVES`。2 つの `_WG` は地形が残したままの状態です。 |
| `x` | `i32` | X 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `i32`. 高さ。

## worldgen_blocks_read

地物を配置している場所の、直方体内のブロック状態。地物自身が書き込んだものも含みます。`feature` プロバイダーの呼び出しでだけ使え、ほかでは `wrong_phase`。2 つ目の角が 1 つ目より低い直方体や、一辺が 33 ブロックを超える直方体では `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | なし | `feature_types` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `x0` | `i32` | 最も低い角の X。 |
| `y0` | `i32` | その Y。 |
| `z0` | `i32` | その Z。 |
| `x1` | `i32` | 最も高い角の X。この角も直方体に含みます。 |
| `y1` | `i32` | その Y。 |
| `z1` | `i32` | その Z。 |

結果: `bytes`. ブロックごとにリトルエンディアンの `u32` の状態を、Y、次に Z、次に X の順で並べます。地物が書き込めない場所（`ensureCanWrite`）とワールドの外は最大の `u32` です。

## worldgen_blocks_write

地物を配置している場所に、鉱石と同じようにセクションへ直接ブロック状態を置きます。`BulkSectionAccess`。ハイトマップは変わらず、隣のブロックの形も変わらず、ブロックエンティティも作られません。`feature` プロバイダーの呼び出しでだけ使え、ほかでは `wrong_phase`。存在しない状態では `bad_argument`、不完全な行では `bad_layout`、地物が書き込めない場所やワールドの外では `out_of_region`。これらの場合は 1 つも置きません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | なし | `feature_types` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `blocks` | `bytes` | ブロックごとに 1 行。X、Y、Z をリトルエンディアンの `i32` で、続いて状態を `u32` で表します。 |

成功時は 0 を返します。

## worldgen_config_offer

プラグインが生成するディメンションの設定を提示します。ワールドは、プラグインがそのディメンションの一部を初めて生成したときの設定を保存し、後から何が提示されてもその設定を使い続けます。ディメンションごとに呼び出すか、名前を挙げないディメンションには `*` を指定します。同じディメンションに再び提示すると、前の提示を置き換えます。空の設定は保存されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, ロード時のみ | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `dimension` | `str` | ディメンションの識別子。空または `*` は、個別に提示していないすべてのディメンションを表します。 |
| `config` | `bytes` | 形式を問わず最大 64 KiB。同じ設定なら同じバイト列にしてください。これより大きいと `bad_argument` を返します。 |

結果: `bytes`. ワールドがそのディメンションに保存している設定。保存していなければ提示した設定です。ディメンションごとに保存内容が異なる場合があるため、`*` では常に提示した設定です。

## worldgen_config

生成中のワールドに使う、このプラグインの設定です。ワールドが保存している設定か、保存していなければ `worldgen_config_offer` で提示した設定です。ディメンションごとに異なる場合があるため、読み込み時の値を保持せず、ワールド生成の呼び出しごとに読み取ってください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 設定。なければ空です。
