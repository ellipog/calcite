---
title: 世界生成
description: 生成地形：在区块生成过程中设置方块、高度图、实体和方块实体。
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

替换区块的一种高度图，供已知各高度的生成器使用。 在 `complete` 和 `initial_mobs` 阶段返回 `wrong_phase`。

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

包装或替换指定维度中的选定区块生成阶段。出生点和结构查找只能替换；包含任一操作的包装掩码会返回 `bad_argument`。若要跨维度声明整个生成器，请使用同一掩码，并将目标留空或设为 `*`。旧版世界生成声明只覆盖地形。`complete` 要求启用 `complete_worldgen`，使用替换模式、指定单个维度且掩码仅为 512。对同一维度上其他区块阶段的声明（包括通配符）以及对地物类型的声明会导致 `conflict`。出生点位置（128）和结构查找（256）可以分别用单独的声明同时注册。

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

## worldgen_random_next

放置特征所用随机数的接下来若干位，`BitRandomSource.next`。之后放置特征的东西从它停下之处继续。仅限 `feature` 提供者的调用，其他调用返回 `wrong_phase`。位数不在 1 至 32 之间时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 414 | 1.22 | worldgen | 无 | `feature_types` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_random_next(uint64_t ctx, uint32_t bits, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `bits` | `u32` | 多少位，1 至 32。 |

结果： `i32`. 这些位，为从 0 起的数；取 32 位时为任意 `i32`。

## worldgen_height

正在放置特征处的 `getHeight`：某列中高度图所计最高方块的上一格；没有则为世界的最低 Y。仅限 `feature` 提供者的调用，其他调用返回 `wrong_phase`。高度图不存在时返回 `bad_argument`；超出特征可写入的区块，即以所装饰区块为中心的 3 乘 3 区块时，返回 `out_of_region`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 415 | 1.22 | worldgen | 无 | `feature_types` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_height(uint64_t ctx, uint32_t heightmap, int32_t x, int32_t z, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `heightmap` | `u32` | 高度图在 `Heightmap.Types` 中的编号：0 `WORLD_SURFACE_WG`、1 `WORLD_SURFACE`、2 `OCEAN_FLOOR_WG`、3 `OCEAN_FLOOR`、4 `MOTION_BLOCKING`、5 `MOTION_BLOCKING_NO_LEAVES`。两个 `_WG` 为地形生成后的样子。 |
| `x` | `i32` | X 坐标。 |
| `z` | `i32` | Z 坐标。 |

结果： `i32`. 高度。

## worldgen_blocks_read

正在放置特征处某个区域的方块状态，包括该特征已写入的内容。仅限 `feature` 提供者的调用，其他调用返回 `wrong_phase`。区域的第二个角低于第一个，或每边超过 33 格时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 416 | 1.22 | worldgen | 无 | `feature_types` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_blocks_read(uint64_t ctx, int32_t x0, int32_t y0, int32_t z0, int32_t x1, int32_t y1, int32_t z1, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `x0` | `i32` | 其最低角的 X。 |
| `y0` | `i32` | 其 Y。 |
| `z0` | `i32` | 其 Z。 |
| `x1` | `i32` | 其最高角的 X，该角包含在区域内。 |
| `y1` | `i32` | 其 Y。 |
| `z1` | `i32` | 其 Z。 |

结果： `bytes`. 每个方块一个小端序 `u32` 状态，先按 Y，再按 Z，再按 X。特征不可写入之处（`ensureCanWrite`）或世界之外为最大的 `u32`。

## worldgen_blocks_write

在正在放置特征处放下方块状态，像矿石那样直接写入其分段，`BulkSectionAccess`：高度图不变，相邻方块不改变形状，也不创建方块实体。仅限 `feature` 提供者的调用，其他调用返回 `wrong_phase`。状态不存在时返回 `bad_argument`，有不完整的行时返回 `bad_layout`，特征不可写入之处或世界之外返回 `out_of_region`。出现这些情况时一个也不会放下。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 417 | 1.22 | worldgen | 无 | `feature_types` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_blocks_write(uint64_t ctx, const uint8_t* blocks_ptr, size_t blocks_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `blocks` | `bytes` | 每个方块一行：X、Y 和 Z（小端序 `i32`），然后是状态（`u32`）。 |

成功时返回 0。

## worldgen_config_offer

为本插件参与生成的维度提供配置。世界会保存插件首次生成该维度部分内容时使用的配置，此后无论提供什么，都继续使用该配置。请为每个维度调用一次，或用 `*` 表示未列出的维度。对同一维度再次提供会替换上一次的配置。空配置不会保存。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 441 | 1.46 | global, 仅加载阶段 | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_config_offer(uint64_t ctx, const uint8_t* dimension_ptr, size_t dimension_len, const uint8_t* config_ptr, size_t config_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `dimension` | `str` | 维度标识符；留空或使用 `*` 表示所有未单独提供配置的维度。 |
| `config` | `bytes` | 任意格式，最多 64 KiB。相同的设置应使用相同的字节。超过此大小会返回 `bad_argument`。 |

结果： `bytes`. 世界为该维度保存的配置；如果没有保存，则为所提供的配置。对于 `*`，始终为所提供的配置，因为每个维度保存的配置可能不同。

## worldgen_config

本插件用于当前所生成世界的配置：世界保存的配置；如果没有保存，则为通过 `worldgen_config_offer` 提供的配置。每个维度的配置可能不同，因此请在每次世界生成调用中读取，不要保留加载时的值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 442 | 1.46 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 配置；如果没有则为空。
