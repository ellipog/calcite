---
title: Worlds
description: The calcite_v1 functions in the world group.
---

# Worlds

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Worlds, heightmaps, sounds and particles, and worlds made at run time.

## world_by_name

A loaded world by its dimension's ID.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | The dimension, such as `minecraft:the_nether`. |

結果: [`handle:world`](README.md#handles). The world.

## world_name

A world's dimension ID.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |

結果: `str`. The ID.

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
| `name` | `str` | The new dimension's ID, in the plugin's namespace. |
| `settings` | `bytes` | An NBT compound: `dimension_type`, `generator` (a vanilla generator or a plugin's worldgen provider target), `storage` (`anvil`, `memory` or a plugin's chunk storage target) and `seed`. |

結果: [`handle:world`](README.md#handles). The world.

## world_unload

Unloads a world the plugin created, moving its players to the overworld's spawn first.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `save` | `bool` | Save it first. |

成功時は 0 を返します。

## world_top_y

The top of a column by one of vanilla's heightmaps, from the world as it is while the call runs, as `block_get` reads it. A chunk keeps four heightmaps, so `world_surface_wg` and `ocean_floor_wg`, which only a generating chunk has, return `bad_argument`. Returns `out_of_region` for another world or a column outside the calling region, `not_found` where the column's chunk isn't fully loaded, and `wrong_phase` in a permission provider's call.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | The world. |
| `x` | `i32` | Block X, in this region. |
| `z` | `i32` | Block Z, in this region. |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |

結果: `i32`. The Y above the highest matching block.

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
| `world` | [`handle:world`](README.md#handles) | The world. |
| `sound` | [`handle:registry_entry`](README.md#handles) | The sound event. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where. |
| `volume` | `f32` | Volume, 1 for normal. |
| `pitch` | `f32` | Pitch, 1 for normal. |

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
| `world` | [`handle:world`](README.md#handles) | The world. |
| `particle` | [`handle:registry_entry`](README.md#handles) | The particle type. |
| `at` | [`layout:Vec3`](types.md#vec3) | The center. |
| `spread` | [`layout:Vec3`](types.md#vec3) | The spread along each axis. |
| `count` | `i32` | How many. |
| `speed` | `f32` | Their speed. |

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
