---
title: Worldgen
description: The calcite_v1 functions in the worldgen group.
---

# Worldgen

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

A chunk stage's sections, heightmaps, entities and block entities, in a worldgen context.

## worldgen_stage

The chunk and stage this worldgen invocation works on.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layout:StageInfo`](types.md#stageinfo). The stage.

## worldgen_seed

The seed for this chunk stage, from the world seed, the plugin's ID, the chunk and the stage.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

结果： `u64`. The seed.

## worldgen_section_read

A section of the chunk being generated.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |

结果： [`layout:ChunkSection`](types.md#chunksection). The section as earlier stages left it.

## worldgen_section_write

Replaces a section of the chunk being generated.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `section_y` | `i32` | The section's Y index. |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | The new contents. |

成功时返回 0。

## worldgen_heightmap_write

Replaces one of the chunk's heightmaps, for generators that know their heights.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | The heightmap. |
| `heights` | `bytes` | 256 little-endian `i32` heights, at index `z * 16 + x`. |

成功时返回 0。

## worldgen_add_entity

Adds an entity to the chunk being generated.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | The entity type. |
| `at` | [`layout:Vec3`](types.md#vec3) | Where, inside the chunk. |
| `nbt` | `bytes` | Extra entity NBT, or empty. |

成功时返回 0。

## worldgen_add_block_entity

Adds a block entity to the chunk being generated.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Where, inside the chunk. |
| `nbt` | `bytes` | The block entity's NBT. |

成功时返回 0。

## worldgen_density

Samples a density function, vanilla's or a data pack's, at a block, for generators that build on vanilla's noise.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | The density function. |
| `x` | `i32` | Block X. |
| `y` | `i32` | Block Y. |
| `z` | `i32` | Block Z. |

结果： `f64`. The density.

## worldgen_sections_read

Reads every section of the chunk stage in one call, including the stage's pending writes.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. Consecutive little-endian `ChunkSection` records, from the world's lowest section to its highest.

## worldgen_sections_write

Stages a replacement for every section in one call. An invalid record leaves all pending writes unchanged.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `sections` | `bytes` | Exactly `height / 16` consecutive little-endian `ChunkSection` records, lowest section first. |

成功时返回 0。

## worldgen_claim

包装或替换指定维度中的选定区块生成阶段。出生点和结构查找只能替换；包含任一操作的包装掩码会返回 `bad_argument`。若要跨维度声明整个生成器，请使用同一掩码，并将目标留空或设为 `*`。旧版世界生成声明只覆盖地形。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 168 | 1.0 | global, 仅加载阶段 | `providers` | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint32_t stages, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 维度标识符；留空或使用 `*` 表示所有维度。 |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | 包装或替换。 |
| `priority` | `i32` | 优先级越高，包装越早执行，且在多个替换中胜出。 |
| `stages` | `u32` | 每个 `WorldgenStage` 对应一位，第 7 位表示出生点，第 8 位表示结构查找。第 4 位不代表单独的阶段。零值和未知位无效。同一插件对同一目标中已声明的阶段或操作再次声明时会发生冲突。 |

结果： [`handle:provider`](README.md#handles). 声明句柄。
