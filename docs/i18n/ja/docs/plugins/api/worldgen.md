---
title: Worldgen
description: The calcite_v1 functions in the worldgen group.
---

# Worldgen

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context.

## worldgen_stage

The chunk and stage this worldgen invocation works on.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layout:StageInfo`](types.md#stageinfo). The stage.

## worldgen_seed

The seed for this chunk stage, from the world seed, the plugin's ID, the chunk and the stage.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

結果: `u64`. The seed.

## worldgen_section_read

A section of the chunk being generated.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |

結果: [`layout:ChunkSection`](types.md#chunksection). The section as earlier stages left it.

## worldgen_section_write

Replaces a section of the chunk being generated.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | The new contents. |

成功時は 0 を返します。

## worldgen_heightmap_write

Replaces one of the chunk's heightmaps, for generators that know their heights.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |
| `heights` | `bytes` | 256 little-endian `i32` heights, at index `z * 16 + x`. |

成功時は 0 を返します。

## worldgen_add_entity

Adds an entity to the chunk being generated.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | The entity type. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where, inside the chunk. |
| `nbt` | `bytes` | Extra entity NBT, or empty. |

成功時は 0 を返します。

## worldgen_add_block_entity

Adds a block entity to the chunk being generated.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Where, inside the chunk. |
| `nbt` | `bytes` | The block entity's NBT. |

成功時は 0 を返します。

## worldgen_density

Samples a density function, vanilla's or a data pack's, at a block, for generators that build on vanilla's noise.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | The density function. |
| `x` | `i32` | Block X. |
| `y` | `i32` | Block Y. |
| `z` | `i32` | Block Z. |

結果: `f64`. The density.

## worldgen_sections_read

Reads every section of the chunk stage in one call, including the stage's pending writes.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. Consecutive little-endian `ChunkSection` records, from the world's lowest section to its highest.

## worldgen_sections_write

Stages a replacement for every section in one call. An invalid record leaves all pending writes unchanged.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | なし | `worldgen` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `sections` | `bytes` | Exactly `height / 16` consecutive little-endian `ChunkSection` records, lowest section first. |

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
