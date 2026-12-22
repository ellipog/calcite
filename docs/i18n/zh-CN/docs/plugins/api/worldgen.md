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

向生成中的区块添加实体。在 `structure_starts` 和 `biomes` 中不可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 107 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_entity(uint64_t ctx, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | 实体类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 区块内的位置。在 `features` 中，也可以是周围的八个区块。 |
| `nbt` | `bytes` | 实体的额外 NBT，也可为空。 |

成功时返回 0。

## worldgen_add_block_entity

向生成中的区块添加方块实体。在 `structure_starts`、`biomes` 和 `initial_mobs` 中不可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 108 | 1.0 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_add_block_entity(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 区块内的位置。在 `features` 中，也可以是周围的八个区块。 |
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

包装或替换指定维度中的选定区块生成阶段。出生点、结构查找、生物群系查找和基础高度只能替换；包含任一操作的包装掩码会返回 `bad_argument`。若要跨维度声明整个生成器，请使用同一掩码，并将目标留空或设为 `*`。旧版世界生成声明只覆盖地形。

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
| `stages` | `u32` | 每个 `WorldgenStage` 对应一位，第 7 位表示出生点，第 8 位表示结构查找，第 9 位表示生物群系查找，第 10 位表示基础高度。第 4 位不代表单独的阶段。零值和未知位无效。同一插件对同一目标中已声明的阶段或操作再次声明时会发生冲突。 |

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
| 270 | 1.15 | global, 仅加载阶段 | `providers` | `worldgen` | 不绑定协议版本 |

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

当前声明的生成器所使用的设置。如果世界已有生成器，则为随世界保存的设置。对于不是用 `worldgen_generator` 作出的声明，返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_config(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 设置。

## worldgen_block_get

正在生成的区块中的一个方块，包含本次调用自身对区段和方块的更改。在 `features` 中，还可以读取周围的八个区块，内容为调用开始时的状态。它们的地形和洞穴一定已经就绪，但它们自己的地物可能还没有。在 `provider_call_vanilla` 之后，读取的是原版的结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_block_get(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块。 |

结果： `u32`. 方块状态的 ID。

## worldgen_block_set

在正在装饰的区块或其周围八个区块之一中设置方块，仅可用于 `features`。方块在本次调用的区段之后，按调用设置的顺序写入。写入整个区段会丢弃此前在其中设置的方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_block_set(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块。 |
| `state` | `u32` | 方块状态的 ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 更改的方式，通常为 `clients`。 |

成功时返回 0。

## worldgen_section_read_at

一个完整的区段，读取方式与 `worldgen_block_get` 读取方块相同。在 `features` 中，还可以读取周围的八个区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_section_read_at(uint64_t ctx, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk_x` | `i32` | 区块的 X。 |
| `section_y` | `i32` | 区段的 Y 索引。 |
| `chunk_z` | `i32` | 区块的 Z。 |

结果： [`layout:ChunkSection`](types.md#chunksection). 区段。

## worldgen_schedule_tick

安排一个方块刻或流体刻，在区块加载到世界后运行。可用于 `terrain`、`surface_and_carvers`、`carvers` 和 `features`。只有 `features` 可以涉及周围的八个区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 275 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_schedule_tick(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint64_t target, int32_t priority);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块。 |
| `target` | [`handle:registry_entry`](README.md#handles) | 接收计划刻的方块或流体。如果运行时该处是其他内容，则丢弃该计划刻。 |
| `priority` | `i32` | 原版的计划刻优先级，从 -3（最先）到 3（最后）。流体为 0。 |

成功时返回 0。

## worldgen_place_feature

放置一个已放置地物；如果没有该 ID 的已放置地物，则放置地物。仅可用于 `features`。放置在调用之后进行，与设置的方块按同一顺序执行，因此本次调用中之后的读取看不到它。如果数据包中两者都没有，返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_feature(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 地物的 ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 起点，位于该区块或其周围八个区块之一。 |
| `seed` | `i64` | 随机数的种子。 |

成功时返回 0。

## worldgen_place_template

放置一个结构模板，仅可用于 `features`，在调用之后进行，与设置的方块按同一顺序执行。该区块及其周围八个区块之外的方块会被略过，因此更大的模板应从它延伸到的每个区块分别放置。不存在的模板会在日志中留下警告。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_template(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* pos_ptr, size_t pos_len, uint32_t mirror, uint32_t rotation, float integrity, int64_t seed, uint32_t entities);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 模板的 ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 模板的角，距离该区块最多 512 格。 |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | 镜像，最先应用。 |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | 镜像之后的旋转。 |
| `integrity` | `f32` | 保留的方块比例，从 0 到 1。 |
| `seed` | `i64` | 随机数的种子。 |
| `entities` | `bool` | 是否添加模板中的实体。 |

成功时返回 0。

## worldgen_place_vanilla

在本次调用的结果上运行原版自身工作的一部分。`structures` 和 `features` 可用于 `features`，与设置的方块按同一顺序执行。`carvers` 可用于 `surface_and_carvers`，在有插件声明了 `carvers` 阶段的地方不执行任何操作。其他组合返回 `wrong_phase`。本次调用已请求过的部分，或已通过 `provider_call_vanilla` 运行的部分，返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_place_vanilla(uint64_t ctx, uint32_t parts);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `parts` | [`enum:VanillaPart`](types.md#vanillapart) | 要运行的部分。 |

成功时返回 0。

## worldgen_start_structure

请求在该区块中开始一个结构，仅可用于 `structure_starts`。原版会布置其部件；如果有插件声明了 `base_height`，则使用它给出的高度。已在该处开始或无法容纳的结构会被略过。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_start_structure(uint64_t ctx, uint64_t structure, uint32_t any_biome);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `structure` | [`handle:registry_entry`](README.md#handles) | 结构。 |
| `any_biome` | `bool` | 是否跳过结构的生物群系检查。 |

成功时返回 0。

## worldgen_biome_at

该维度的原版生成器在世界任意位置的某个方块处给出的生物群系。不包括自定义生物群系。使用数据包为该维度设置的内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_biome_at(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块。 |

结果： `u32`. 生物群系的运行时 ID，与 `ChunkSection` 中的相同。

## worldgen_climate

该维度的原版生成器在世界任意位置的某个方块处给出的气候。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_climate(uint64_t ctx, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块。 |

结果： [`layout:ClimatePoint`](types.md#climatepoint). 气候。

## worldgen_height_at

世界任意位置的一列中，原版基础地形的高度，此时尚未应用地表规则、洞穴和地物。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_height_at(uint64_t ctx, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `x` | `i32` | 方块的 X。 |
| `z` | `i32` | 方块的 Z。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 高度图。 |

结果： `i32`. 计入的最高方块上方一格的 Y。

## worldgen_column_read

世界任意位置的一列中，原版基础地形的方块，此时尚未应用地表规则、洞穴和地物。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_column_read(uint64_t ctx, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `x` | `i32` | 方块的 X。 |
| `z` | `i32` | 方块的 Z。 |

结果： `bytes`. 每个方块一个方块状态 ID，为小端序 `u32`，从世界最低的 Y 开始向上排列。

## worldgen_sea_level

该维度的原版生成器的海平面高度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_sea_level(uint64_t ctx, int32_t* out);
```

结果： `i32`. Y。

## worldgen_data_write

将插件的数据随正在生成的区块一起保存。之后的阶段用 `worldgen_data_read` 读取。区块进入世界后、`chunk_load` 事件之前，它们会成为区块的已保存数据，可用 `data_read` 以相同的键读取。在 `structure_starts` 和 `biomes` 中不可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_data_write(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `str` | 键，与 `data_write` 相同。再次写入会替换其数据。 |
| `value` | `bytes` | 未命名的 NBT 对象，最多 65536 字节。 |

成功时返回 0。

## worldgen_data_read

读取先前阶段或本次调用随区块保存的数据。在 `features` 中，还可以读取周围的八个区块。如果没有数据，返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_data_read(uint64_t ctx, int32_t chunk_x, int32_t chunk_z, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |
| `key` | `str` | 键。 |

结果： `bytes`. NBT 对象。

## worldgen_cache_get

任一生成工作线程用 `worldgen_cache_put` 为此声明和此世界保存的字节。对于从未保存或为腾出空间而被移除的键，返回 `not_found`，因此应随时准备重新计算该值。首个未找到某个键的调用负责计算该值：其他请求该键的调用会等待，直到该值被保存或该调用结束。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_cache_get(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `bytes` | 键，1 到 64 字节。 |

结果： `bytes`. 字节内容。

## worldgen_cache_put

与为此声明和此世界生成区块的所有工作线程共享字节，直到为腾出空间而被移除或服务器停止。字节内容只能取决于键、种子和设置，否则每次生成的区块会不一样。如果键已存在，则保留最先写入的字节。在无法共享的场合返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.15 | worldgen | 无 | `worldgen` | 不绑定协议版本 |

```c
int32_t calcite_v1_worldgen_cache_put(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `bytes` | 键，1 到 64 字节。 |
| `value` | `bytes` | 最多 16777216 字节。 |

成功时返回 0。
