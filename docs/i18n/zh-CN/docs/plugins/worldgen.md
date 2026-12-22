---
title: 世界生成
description: 用插件生成维度，从只替换地形到完整的生成器。
---

# 世界生成

`"worldgen"` 提供者为某个维度生成地形。服务器在其区块工作线程上调用它，每个区块的每个阶段调用一次，插件以 16x16x16 的区块段为单位读写区块。

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

声明方式与[提供者](providers.md)中相同：需要 `providers` 能力，目标是维度 ID（如 `minecraft:overworld`），或表示所有维度的 `*`。除非声明用于包装某些阶段，否则还需要 `replace: true`。优先级最高者赢得某个维度，管理员可以在 `plugins/overrides.toml` 中指定。不带 `stages:` 时，声明只覆盖负责填充方块状态的 `terrain` 阶段，且不能包装。

`stages:` 用掩码选择声明覆盖的内容：每个 [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage) 为 `1 << stage`，出生点为 128，结构查找为 256，生物群系查找为 512，基础高度为 1024。`stages: 36` 覆盖 `terrain` 和 `features`。省略 `replace: true` 即可包装区块阶段。使用 `stages:` 时，`@override` 用 `worldgen_claim` 而不是 `provider_claim` 注册。掩码为空、含有未知位，或目标既不是 `*` 也不是命名空间 ID 时，`worldgen_claim` 返回 `bad_argument`；插件已为该目标声明其中某个阶段时返回 `conflict`；加载之后调用返回 `wrong_phase`。

## 何时运行 {#when-it-runs}

原生提供者必须由服务器从源码构建，需要设置 `compile-source-plugins=true`，并将 ID 列在 `trusted-source-plugins` 而非 `trusted-plugins` 中。预编译的原生库不能生成地形。WASM 提供者不需要这两项设置。录制会保存已提交的地形结果；回放读取这些结果，不调用提供者。

没有该功能时，`provider_claim` 以 `unsupported` 失败，插件无法加载。无论有没有该功能，`@override` 都会在插件加载时声明，因此可选的提供者需要自己注册。一种做法是把提供者放进单独的插件。另一种做法保留一个插件：手写一个 `Part`，让它的 `part_target` 只在 `has_feature(FEATURE_WORLDGEN)` 为真时调用生成的提供者的 `part_target`，并把 `part_call` 转发给它。

`initial_mobs` 包装器可以保留或抑制原版生物生成，并用 `worldgen_add_entity` 添加实体，但不能查看或改写原版生成的生物。原版仍在光照计算完成后生成生物，提供者添加的实体使用常规 ID 和种子。回放使用已录制的生成决定和实体。

在阶段掩码中，地表规则和雕刻合为一个阶段 `surface_and_carvers`，除非有插件声明了 `carvers`。此时 `surface_and_carvers` 只应用地表规则，`carvers` 在其后运行。仅转发给原版的包装器必须生成与原版完全相同的区块。

出生点、结构查找、生物群系查找和基础高度仅支持替换。包装掩码包含其中任一项时会返回 `bad_argument`。

对于 `structure_starts`，替换提供者通过 `invocation_output` 返回一个保存格式的结构起点 NBT 列表。任一起点无效都会导致整个结果被拒绝，并产生警告。只有明确请求时才使用原版逻辑。回放使用已录制的输出，不再调用提供者；从存档重新加载时，结构起点保持不变。

调用会同时在多个工作线程上运行，因此提供者不能在调用之间保留状态。区块所需的一切都来自阶段、种子和区块自身的区块段。失败或出错的调用会计入插件的故障上限。插件被禁用后，后续区块由下一个声明者或原版生成。

## 完整的生成器 {#a-whole-generator}

`@generator` 让插件成为某个维度的生成器。在它列出的阶段中，原版不生成任何内容。如果某个阶段失败，该区块就不会生成，也不会改由原版生成。它在插件加载时通过 `worldgen_generator` 注册。

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` 是每个阶段的 `1 << stage` 与以下操作的值之和：

| 位 | 值 | 对应内容 |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | 出生点 |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | 基础高度 |
| 11 | 2048 | `carvers` |

掩码中未包含的阶段由原版生成。如果 `initial_mobs` 失败，区块仍会完成，只是没有首批生物。失败的 `/locate` 调用不会找到任何结果。

原版会让它布置的结构贴合地面。如果地形不是原版的，请声明基础高度，否则村庄会出现在原版地形所在的高度。`/place structure` 以及没有声明时的 `/locate structure` 仍使用原版的高度。

### 世界会记住什么 {#what-a-world-remembers}

世界首次使用某个生成器打开时，会把生成器的插件、`version`、阶段和设置保存到该维度文件夹中的 `data/calcite/generator.dat`。已有的世界也会得到此文件，其中的旧区块保持不变。

如果插件缺失，或者其 `version` 或阶段与文件不同，服务器将不会启动，因为新区块会与旧区块不匹配。请安装创建该世界时所用的版本，或删除此文件以接受新版本。已保存的设置优先于插件的设置。`settings` 只为还没有设置的世界提供设置，如有不同则会写入日志。

只要相同的种子和设置会生成不同的区块，就要更改 `version`。

### 跨越多个区块的工作 {#work-that-covers-many-chunks}

区块在多个工作线程上以任意顺序生成。河流或受侵蚀的山脉等大于一个区块的内容，无论哪个区块先请求，结果都必须相同。请根据种子和区域位置，按固定大小的区域计算，再用 `worldgen_cache_put` 共享。缓存只用于提高速度，每个插件的容量为 256 MiB：值随时可能被移除，因此相同的键必须始终得到相同的字节。首个未找到某个键的调用负责计算该值，其他请求该键的调用会在 `worldgen_cache_get` 中等待，直到该值被保存或该调用结束。如果不打算保存某个键的值，就不要请求它。

每个阶段有 500 ms，而填充缓存的区块可能需要更久。请在 [`plugins/capabilities.toml`](capabilities-and-budgets.md) 中为插件调高 `worldgen-budget-ms`：默认情况下，一分钟内有五次调用超时就会禁用插件，而生成器被禁用的世界不会再生成新区块。WASM 构建的预算还限制为每毫秒 200 万条指令，繁重的代码可能会提前好几倍用完。

`features` 还可以读写周围的八个区块。那里的地形和洞穴一定已经完成，但它们自己的地物可能还没有。在其他阶段中，请使用缓存，或重新计算相邻区块的部分。

[`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) 模块提供 Perlin 噪声、单形噪声和细胞噪声，带山脊和圆丘的倍频，扭曲，样条，种子和哈希，以及可通过缓存共享的方形高度网格 `Grid`。在所有平台和 WASM 上结果都相同。

### 随区块保存的数据 {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` 在区块生成期间保存一条 `@save(per: Owner.Chunk)` 记录，从 `terrain` 阶段起可用；之后的阶段用 `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` 读取。区块进入世界后，它就是该区块的已保存记录，从 `chunk_load` 事件起可用 `T.of(ctx, chunk)` 读取。这两个函数都在 `calcite.kit` 中。

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md)（英文）是一个使用了以上全部功能的完整主世界生成器。

## 工作线程缓存 {#worker-cache}

加载时用 `provider_claim_ops(claim, 9)` 启用 `init` (3)，或用掩码 `25` 同时启用 `init` 和 `shutdown` (4)。这仅适用于区块声明，出生点和结构查找不变。`init` 接收原始种子、最低 Y、高度和世界 ID。通过 `invocation_output` 返回最多 64 KiB。区块阶段从 `invocation_input` 的操作 ID 后读取这些字节。宿主为每个声明和工作线程副本保留不可变缓存。

相同输入应生成相同字节。不要把状态保存在原生全局变量或 WASM 内存中。钩子没有区块、阶段随机数流或服务器时钟。空闲后缓存可能重建。副本正常退出时，`shutdown` 接收缓存字节。回放读取录制的地形，不运行钩子。

## 调用 {#calls}

只有 `WorldgenCtx` 有这些调用。从其他作用域通过 ABI 调用时，它们以 `wrong_scope` 失败。在不是区块阶段的世界生成调用中，例如 `spawn_position` 操作，区块阶段调用以 `wrong_phase` 失败。

| 调用 | 返回 | 规则和错误 |
| --- | --- | --- |
| `worldgen_stage()` | 一个 `StageInfo`：世界的句柄、维度类型、`chunk_x`、`chunk_z`、世界的 `min_y` 和 `height`，以及 `stage`。 | |
| `worldgen_seed()` | 一个 `u64` 种子，由世界种子、插件 ID、区块和阶段生成，每次生成该区块时都相同。 | |
| `worldgen_raw_seed()` | 原始世界种子（`i64`）。原版各维度共享此种子；动态世界使用 `world_create` 指定的种子。 | |
| `worldgen_section_read(section_y)` | 一个 `ChunkSection`：按索引 `(y * 16 + z) * 16 + x` 排列的 4096 个方块状态 ID、64 个生物群系 ID，以及非空气方块数。`section_y` 是区块段的索引，即方块 Y 除以 16。 | 区块段超出世界范围时返回 `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | 无。宿主会重新计算 `non_air`。 | 区块段超出世界范围，或方块状态 ID、生物群系 ID 未知时返回 `bad_argument`。`states` 或 `biomes` 长度错误，或 `reserved` 不为 0 时返回 `bad_layout`。 |
| `worldgen_heightmap_write(heightmap, heights)` | 无。 | 按 `z * 16 + x` 排列的 256 个小端序 `i32` 高度，表示第一个空闲方块，范围为 `min_y` 到 `min_y + height`，含两端。 |
| `worldgen_add_entity(kind, at, nbt)` | 无。 | 坐标必须在区块内。附加 NBT 可以为空，或是一个不含乘客的无名复合标签。宿主设置类型和坐标。 |
| `worldgen_add_block_entity(pos, nbt)` | 无。 | 携带已知方块实体 `id` 的无名复合标签。宿主使用指定坐标，仅当地形生成后该坐标有匹配方块时才保留结果。 |
| `worldgen_density(function, x, y, z)` | 某个方块处的密度。 | 在阶段调用中使用 `id_resolve` 从 `REGISTRY_DENSITY_FUNCTION` 解析函数。采样使用正在生成的维度的种子和数据包，不消耗阶段的随机数。 |
| `worldgen_config()` | 生成器在此世界中的设置。 | 声明不是 `@generator` 时返回 `unsupported`。 |
| `worldgen_cache_get(key)`、`worldgen_cache_put(key, value)` | 此声明的工作线程在此世界中共享的字节。键最多 64 字节，值最多 16 MiB。 | 键不存在时返回 `not_found`。 |
| `worldgen_block_get(pos)`、`worldgen_section_read_at(chunk_x, section_y, chunk_z)` | 一个方块的状态，或一个区块段。 | 在区块之外返回 `out_of_region`；在 `features` 中，则是在周围八个区块之外。 |
| `worldgen_block_set(pos, state, flags)` | 无。 | 仅可用于 `features`。 |
| `worldgen_schedule_tick(pos, target, priority)` | 无。区块加载后，方块或流体会执行计划刻。 | |
| `worldgen_place_vanilla(parts)` | 无。原版在阶段结果上放置生物群系的地物、结构部件或进行雕刻。 | 已运行过的部分返回 `conflict`。在 `surface_and_carvers` 之外雕刻，或在 `features` 之外使用其他部分，返回 `wrong_phase`。 |
| `worldgen_place_feature(id, pos, seed)` | 无。 | 仅可用于 `features`。地物不存在时返回 `not_found`。 |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | 无。 | 仅可用于 `features`。模板不存在时会在日志中留下警告。 |
| `worldgen_start_structure(structure, any_biome)` | 无。由原版布置结构。 | 仅可用于 `structure_starts`。 |
| `worldgen_data_write(key, value)`、`worldgen_data_read(chunk_x, chunk_z, key)` | 随区块保存的插件数据，每项最多 64 KiB。 | 没有数据时返回 `not_found`。 |

以下调用返回该维度原版生成器的结果，适用于世界任意位置，与插件在那里生成的内容无关：`worldgen_height_at`、`worldgen_column_read`、`worldgen_biome_at`、`worldgen_climate` 和 `worldgen_sea_level`。

`features` 中的调用所放置的内容会在调用结束后按请求顺序生效，因此同一次调用无法读回它们。写入整个区块段会丢弃此前在其中设置的方块。

`worldgen_sections_read()` 和 `worldgen_sections_write(bytes)` 一次传输整个阶段的区块段。缓冲区包含从下到上排列的恰好 `height / 16` 条小端序 `ChunkSection` 记录。使用 `ChunkSection.decode_all` 和 `ChunkSection.encode_all` 转换。读取包括待提交的写入；批量写入被拒绝时不会替换任何待提交的区块段。

调用成功后才应用区块段、高度图和实体的更改。

`world_name` 在世界生成调用中同样可用，针对的是 `StageInfo` 中的世界。

参考文档（英文）：[worldgen](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` 提供者](../../../../../docs/plugins/api/providers.md)。
