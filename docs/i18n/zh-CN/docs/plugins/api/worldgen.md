---
title: 世界生成
description: calcite_v1 世界生成组中的函数。
---

# 世界生成

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

世界生成上下文中，区块当前阶段的区段、高度图、实体和方块实体。

## worldgen_stage

本次世界生成调用处理的区块和阶段。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 102 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_stage(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layout:StageInfo`](types.md#stageinfo). 阶段。

## worldgen_seed

当前区块阶段的种子，取自世界种子、插件 ID、区块和阶段。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 103 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_seed(uint64_t ctx, uint64_t* out);
```

结果： `u64`. 种子。

## worldgen_section_read

生成中区块的一个区段。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 104 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_read(uint64_t ctx, int32_t section_y, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `section_y` | `i32` | 区段的 Y 索引。 |

结果： [`layout:ChunkSection`](types.md#chunksection). 前序阶段处理后的区段。

## worldgen_section_write

替换生成中区块的一个区段。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 105 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_write(uint64_t ctx, int32_t section_y, const uint8_t* section_ptr, size_t section_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `section_y` | `i32` | 区段的 Y 索引。 |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | 新内容。 |

成功时返回 0。

## worldgen_heightmap_write

替换区块的一种高度图，供已知各高度的生成器使用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 106 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_heightmap_write(uint64_t ctx, uint32_t heightmap, const uint8_t* heights_ptr, size_t heights_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 高度图。 |
| `heights` | `bytes` | 256 个小端序 `i32` 高度值，索引为 `z * 16 + x`。 |

成功时返回 0。

## worldgen_add_entity

向生成中的区块添加实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | 实体类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 区块内的位置。 |
| `nbt` | `bytes` | 实体的额外 NBT，也可为空。 |

成功时返回 0。

## worldgen_add_block_entity

向生成中的区块添加方块实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 区块内的位置。 |
| `nbt` | `bytes` | 方块实体的 NBT。 |

成功时返回 0。

## worldgen_density

使用正在生成的维度中由种子初始化的采样器，在指定方块处对原版或数据包的密度函数采样。此操作不会推进阶段的随机数流。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 109 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_density(uint64_t ctx, uint64_t function, int32_t x, int32_t y, int32_t z, double* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `function` | [`handle:registry_entry`](README.md#handles) | 密度函数。 |
| `x` | `i32` | 方块的 X 坐标。 |
| `y` | `i32` | 方块的 Y 坐标。 |
| `z` | `i32` | 方块的 Z 坐标。 |

结果： `f64`. 密度值。

## worldgen_sections_read

一次调用读取当前区块阶段的所有区段，包括该阶段待提交的写入。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 162 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sections_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 连续的小端序 `ChunkSection` 记录，从世界的最低区段到最高区段。

## worldgen_sections_write

一次调用暂存所有区段的替换内容。若有无效记录，则所有待提交的写入保持不变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 163 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sections_write(uint64_t ctx, const uint8_t* sections_ptr, size_t sections_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `sections` | `bytes` | 恰好 `height / 16` 条连续的小端序 `ChunkSection` 记录，最低区段在前。 |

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

## worldgen_raw_seed

正在生成的世界的原始种子。原版各维度共享世界种子；动态世界使用各自配置的种子。与 `worldgen_seed` 不同，此值不依赖插件、区块或阶段。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 227 | 1.5 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_raw_seed(uint64_t ctx, int64_t* out);
```

结果： `i64`. 有符号 64 位世界种子。

## worldgen_generator

为完整的生成器声明所选阶段。这些阶段不会生成原版内容，因此其中的 `provider_call_vanilla` 返回 `unsupported`。其他插件的包装会围绕该生成器的结果运行。如果生成器失败或被禁用，该维度的新区块会等待，原版和其他插件都不会代替它。插件 ID、`version` 和 `config` 用于标识在各维度中生成区块的生成器。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.8 | global, 仅加载阶段 | `providers` | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_generator(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, int32_t priority, uint32_t stages, const uint8_t* version_ptr, size_t version_len, const uint8_t* config_ptr, size_t config_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 维度标识符；留空或使用 `*` 表示所有维度。 |
| `priority` | `i32` | 多个替换中优先级较高者胜出。 |
| `stages` | `u32` | 与 `worldgen_claim` 相同的掩码，至少包含一个区块阶段。 |
| `version` | `str` | 生成器输出的版本，1 到 64 字节。仅当相同种子和配置会生成不同区块时才更改。 |
| `config` | `bytes` | 生成器针对此目标的设置，格式不限，最多 65536 字节。可以为空。 |

结果： [`handle:provider`](README.md#handles). 声明句柄。

## worldgen_config

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. TODO

## worldgen_block_get

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

结果： `u32`. TODO

## worldgen_block_set

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `state` | `u32` | TODO |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | TODO |

成功时返回 0。

## worldgen_section_read_at

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `section_y` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |

结果： [`layout:ChunkSection`](types.md#chunksection). TODO

## worldgen_schedule_tick

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `target` | [`handle:registry_entry`](README.md#handles) | TODO |
| `priority` | `i32` | TODO |

成功时返回 0。

## worldgen_place_feature

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `seed` | `i64` | TODO |

成功时返回 0。

## worldgen_place_template

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | TODO |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | TODO |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | TODO |
| `integrity` | `f32` | TODO |
| `seed` | `i64` | TODO |
| `entities` | `bool` | TODO |

成功时返回 0。

## worldgen_place_vanilla

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | TODO |

成功时返回 0。

## worldgen_start_structure

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | TODO |
| `any_biome` | `bool` | TODO |

成功时返回 0。

## worldgen_biome_at

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

结果： `u32`. TODO

## worldgen_climate

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | TODO |

结果： [`layout:ClimatePoint`](types.md#climatepoint). TODO

## worldgen_height_at

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | TODO |

结果： `i32`. TODO

## worldgen_column_read

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `x` | `i32` | TODO |
| `z` | `i32` | TODO |

结果： `bytes`. TODO

## worldgen_sea_level

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

结果： `i32`. TODO

## worldgen_data_write

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `str` | TODO |
| `value` | `bytes` | TODO |

成功时返回 0。

## worldgen_data_read

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk_x` | `i32` | TODO |
| `chunk_z` | `i32` | TODO |
| `key` | `str` | TODO |

结果： `bytes`. TODO

## worldgen_cache_get

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `bytes` | TODO |

结果： `bytes`. TODO

## worldgen_cache_put

TODO

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.8 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `bytes` | TODO |
| `value` | `bytes` | TODO |

成功时返回 0。
