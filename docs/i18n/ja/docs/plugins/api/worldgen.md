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

生成中のチャンクにエンティティを追加します。`structure_starts` と `biomes` では使えません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | エンティティの種類。 |
| `at` | [`layout:Vec3`](types.md#vec3) | チャンク内の位置。`features` では周囲の 8 チャンクも指定できます。 |
| `nbt` | `bytes` | エンティティに追加する NBT。空でもかまいません。 |

成功時は 0 を返します。

## worldgen_add_block_entity

生成中のチャンクにブロックエンティティを追加します。`structure_starts`、`biomes`、`initial_mobs` では使えません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | チャンク内の位置。`features` では周囲の 8 チャンクも指定できます。 |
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

ディメンション内で選んだチャンク生成ステージをラップまたは置き換えます。スポーン地点、構造物とバイオームの検索、基礎の高さは置き換えのみ可能です。いずれかをラップ用マスクに含めると `bad_argument` を返します。全ディメンションのジェネレーター全体を対象にするには、同じマスクを使い、対象を空にするか `*` を指定します。従来のワールド生成のクレームは地形のみを対象とします。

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
| `stages` | `u32` | `WorldgenStage` ごとに 1 ビットを割り当て、ビット 7 はスポーン地点、ビット 8 は構造物検索、ビット 9 はバイオーム検索、ビット 10 は基礎の高さです。ビット 4 は独立したステージではありません。ゼロや未定義のビットは無効です。同じプラグインが同じ対象について取得済みのステージや操作を再び要求すると競合します。 |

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
| 270 | 1.15 | global, ロード時のみ | `providers` | `worldgen` | プロトコルバージョンに非依存 |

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

現在のクレームのジェネレーターが使う設定。すでにジェネレーターがあるワールドでは、ワールドに保存されている設定です。`worldgen_generator` によらないクレームでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 設定。

## worldgen_block_get

生成中のチャンクのブロック。この呼び出しで変更したセクションとブロックも反映されます。`features` では周囲の 8 チャンクも、呼び出し開始時の状態で読めます。周囲の地形と洞窟は必ずできていますが、地物はまだのことがあります。`provider_call_vanilla` の後はバニラの結果を読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロック。 |

結果: `u32`. ブロック状態の ID。

## worldgen_block_set

装飾中のチャンクか周囲の 8 チャンクにブロックを置きます。`features` でのみ使えます。ブロックは呼び出しのセクションの後に、置いた順で反映されます。セクション全体を書き込むと、それより前にそこへ置いたブロックは破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロック。 |
| `state` | `u32` | ブロック状態の ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 変更の方法。通常は `clients`。 |

成功時は 0 を返します。

## worldgen_section_read_at

`worldgen_block_get` がブロックを読むのと同じように読む、セクション全体。`features` では周囲の 8 チャンクも読めます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk_x` | `i32` | チャンクの X。 |
| `section_y` | `i32` | セクションの Y インデックス。 |
| `chunk_z` | `i32` | チャンクの Z。 |

結果: [`layout:ChunkSection`](types.md#chunksection). セクション。

## worldgen_schedule_tick

ブロックまたは液体の tick を予約します。チャンクがワールドに読み込まれると実行されます。`terrain`、`surface_and_carvers`、`carvers`、`features` で使えます。周囲の 8 チャンクに届くのは `features` だけです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロック。 |
| `target` | [`handle:registry_entry`](README.md#handles) | tick を受けるブロックまたは液体。実行時に別のものがそこにあれば、tick は破棄されます。 |
| `priority` | `i32` | tick に対するバニラの優先度。-3（最初）から 3（最後）。液体では 0。 |

成功時は 0 を返します。

## worldgen_place_feature

配置済み地物を配置します。その ID の配置済み地物がなければ地物を配置します。`features` でのみ使えます。配置は呼び出しの後、置いたブロックと同じ順序の中で行われるため、呼び出し内の以降の読み取りには現れません。データパックにどちらもない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | 地物の ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 起点。チャンク内か周囲の 8 チャンク内。 |
| `seed` | `i64` | 乱数のシード。 |

成功時は 0 を返します。

## worldgen_place_template

構造物テンプレートを配置します。`features` でのみ使え、呼び出しの後、置いたブロックと同じ順序の中で行われます。チャンクと周囲の 8 チャンクの外にあるブロックは省かれるため、それより大きいテンプレートは、届くチャンクそれぞれから配置してください。存在しないテンプレートはログに警告を残します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | テンプレートの ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | テンプレートの角。チャンクから最大 512 ブロック。 |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | 反転。最初に適用されます。 |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | 反転の後の回転。 |
| `integrity` | `f32` | 残すブロックの割合。0 から 1。 |
| `seed` | `i64` | 乱数のシード。 |
| `entities` | `bool` | テンプレートのエンティティを追加するかどうか。 |

成功時は 0 を返します。

## worldgen_place_vanilla

呼び出しの結果に対して、バニラ自身の処理の一部を実行します。`structures` と `features` は `features` で使え、置いたブロックと同じ順序の中で実行されます。`carvers` は `surface_and_carvers` で使え、プラグインが `carvers` ステージをクレームしている場所では何もしません。それ以外の組み合わせは `wrong_phase` を返します。この呼び出しですでに指定した部分や、`provider_call_vanilla` で実行済みの部分は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | 実行するもの。 |

成功時は 0 を返します。

## worldgen_start_structure

チャンクで構造物を開始するよう求めます。`structure_starts` でのみ使えます。パーツはバニラが配置し、プラグインが `base_height` をクレームしている場所ではその高さを使います。すでにそこで開始している構造物や、収まらない構造物は省かれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | 構造物。 |
| `any_biome` | `bool` | 構造物のバイオームの確認を省くかどうか。 |

成功時は 0 を返します。

## worldgen_biome_at

ディメンションのバニラのジェネレーターが、ワールド内の任意のブロックに割り当てるバイオーム。カスタムバイオームは含みません。データパックによるディメンション自身の設定を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロック。 |

結果: `u32`. `ChunkSection` と同じ、バイオームの実行時 ID。

## worldgen_climate

ディメンションのバニラのジェネレーターが、ワールド内の任意のブロックに割り当てる気候。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロック。 |

結果: [`layout:ClimatePoint`](types.md#climatepoint). 気候。

## worldgen_height_at

ワールド内の任意の列における、バニラの基礎地形の高さ。地表ルール、洞窟、地物が加わる前のものです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `x` | `i32` | ブロックの X。 |
| `z` | `i32` | ブロックの Z。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | ハイトマップ。 |

結果: `i32`. 対象となる最も高いブロックの 1 つ上の Y。

## worldgen_column_read

ワールド内の任意の列における、バニラの基礎地形のブロック。地表ルール、洞窟、地物が加わる前のものです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `x` | `i32` | ブロックの X。 |
| `z` | `i32` | ブロックの Z。 |

結果: `bytes`. ブロックごとに 1 つのブロック状態 ID。リトルエンディアンの `u32` で、ワールドの最も低い Y から上へ並びます。

## worldgen_sea_level

ディメンションのバニラのジェネレーターの海面の高さ。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

結果: `i32`. Y。

## worldgen_data_write

生成中のチャンクにプラグインのデータを保存します。以降のステージは `worldgen_data_read` で読みます。チャンクがワールドに入ると、`chunk_load` イベントの前にチャンクの保存データになり、`data_read` で同じキーから読めます。`structure_starts` と `biomes` では使えません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `str` | `data_write` と同じキー。もう一度書き込むとデータが置き換わります。 |
| `value` | `bytes` | 名前のない NBT オブジェクト。最大 65536 バイト。 |

成功時は 0 を返します。

## worldgen_data_read

前のステージまたはこの呼び出しがチャンクに保存したデータを読みます。`features` では周囲の 8 チャンクも読めます。データがない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk_x` | `i32` | チャンクの X。 |
| `chunk_z` | `i32` | チャンクの Z。 |
| `key` | `str` | キー。 |

結果: `bytes`. NBT オブジェクト。

## worldgen_cache_get

いずれかの生成ワーカーが、このクレームとこのワールドのために `worldgen_cache_put` で保存したバイト列。一度も保存されていないキーや、空きを作るために削除されたキーには `not_found` を返すため、いつでも値を計算し直せるようにしてください。キーを最初に見つけられなかった呼び出しがその値を計算します。同じキーを求める他の呼び出しは、値が保存されるか、その呼び出しが終わるまで待ちます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `bytes` | キー。1 から 64 バイト。 |

結果: `bytes`. バイト列。

## worldgen_cache_put

このクレームとこのワールドを生成するすべてのワーカーとバイト列を共有します。空きを作るために削除されるか、サーバーが停止するまで残ります。バイト列はキー、シード、設定だけから決まるようにしてください。そうでないと、チャンクが生成のたびに変わります。キーがすでにある場合は最初のバイト列が残ります。共有できない場所では `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.15 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `key` | `bytes` | キー。1 から 64 バイト。 |
| `value` | `bytes` | 最大 16777216 バイト。 |

成功時は 0 を返します。
