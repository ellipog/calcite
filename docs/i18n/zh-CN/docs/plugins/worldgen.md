---
title: 世界生成
description: 用世界生成提供者生成维度的地形，每次处理一个区块段。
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

`stages:` 用掩码选择声明覆盖的内容：每个 [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage) 为 `1 << stage`，出生点为 128，结构查找为 256。`stages: 36` 覆盖 `terrain` 和 `features`。省略 `replace: true` 即可包装区块阶段。使用 `stages:` 时，`@override` 用 `worldgen_claim` 而不是 `provider_claim` 注册。掩码为空、含有未知位，或目标既不是 `*` 也不是命名空间 ID 时，`worldgen_claim` 返回 `bad_argument`；插件已为该目标声明其中某个阶段时返回 `conflict`；加载之后调用返回 `wrong_phase`。

## 何时运行 {#when-it-runs}

原生提供者必须由服务器从源码构建，需要设置 `compile-source-plugins=true`，并将 ID 列在 `trusted-source-plugins` 而非 `trusted-plugins` 中。预编译的原生库不能生成地形。WASM 提供者不需要这两项设置。录制会保存已提交的地形结果；回放读取这些结果，不调用提供者。

没有该功能时，`provider_claim` 以 `unsupported` 失败，插件无法加载。无论有没有该功能，`@override` 都会在插件加载时声明，因此可选的提供者需要自己注册。一种做法是把提供者放进单独的插件。另一种做法保留一个插件：手写一个 `Part`，让它的 `part_target` 只在 `has_feature(FEATURE_WORLDGEN)` 为真时调用生成的提供者的 `part_target`，并把 `part_call` 转发给它。

`initial_mobs` 包装器可以保留或抑制原版生物生成，并用 `worldgen_add_entity` 添加实体，但不能查看或改写原版生成的生物。原版仍在光照计算完成后生成生物，提供者添加的实体使用常规 ID 和种子。回放使用已录制的生成决定和实体。

在阶段掩码中，地表规则和雕刻合为一个阶段 `surface_and_carvers`。原版交错执行这两项操作，因此不能分别声明。仅转发给原版的包装器必须生成与原版完全相同的区块。

目前，出生点选择和结构查找仅支持替换。包装掩码包含任一操作时会返回 `bad_argument`。

对于 `structure_starts`，替换提供者通过 `invocation_output` 返回一个保存格式的结构起点 NBT 列表。任一起点无效都会导致整个结果被拒绝，并产生警告。只有明确请求时才使用原版逻辑。回放使用已录制的输出，不再调用提供者；从存档重新加载时，结构起点保持不变。

调用会同时在多个工作线程上运行，因此提供者不能在调用之间保留状态。区块所需的一切都来自阶段、种子和区块自身的区块段。失败或出错的调用会计入插件的故障上限。插件被禁用后，后续区块由下一个声明者或原版生成。

[世界与生成器的地图](../guide/maps.md)介绍如何在不启动服务端的情况下绘制生成器的地形，以及如何检查它每次是否生成相同的区块。

## 在运行中的插件里生成 {#in-the-running-plugin}

提供者在插件的副本中运行，不知道插件内存里有什么。如果生成器是运行中插件的一个对象，例如由 Java 转换来的插件，插件就用 [`world_open`](worlds-and-blocks.md) 打开自己的世界，并在 `made` 中写明由它自己生成的阶段。区块工作线程随后会等待插件。

| 调用 | 返回 | 规则和错误 |
| --- | --- | --- |
| `terrain_next()` | 下一个等待的区块，是一个 NBT 复合标签：它的 `id`、世界的 `name`、`x`、`z`、`stage`、`min_y`、`height`、目前的 `biomes`，以及原版已经生成部分内容时的 `blocks`。 | 没有区块等待时为 `not_found`。 |
| `terrain_make(id, blocks, biomes, again)` | 无。 | 方块和生物群系按[参考](api/world.md)中的格式逐个区块段给出，留空则保持原样。没有 `again` 时，不再为世界中的其他区块向插件请求这个阶段。方块或生物群系与世界不符时为 `bad_argument`，区块会继续等待。 |

`"terrain_wanted"` 表示有区块在等待。它在服务器线程上运行，会占住当前刻，因此生成几个就返回：只要还有区块等待，服务器会马上再次请求。`without` 写明原版不生成的部分：1 为噪声，2 为地表，4 为洞穴，8 为地物以及构成结构的方块，16 为区块自带的生物。

`chunk_load` 无法等待一个正在等同一插件的区块，会返回 0。先生成正在等待的内容，再重新加载。生成它的时间也算作等待，不计入插件的预算，但单个区块的耗时不能超过一次调用的上限。每个 tick 总共最多等待 15 秒。在服务器的第一个 tick 之前，没有这个限制。

只有 WASM 插件能这样做，原生插件会得到 `unsupported`。`made` 和 `without` 都不会保存，因此每次打开世界时都要给出。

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

`worldgen_sections_read()` 和 `worldgen_sections_write(bytes)` 一次传输整个阶段的区块段。缓冲区包含从下到上排列的恰好 `height / 16` 条小端序 `ChunkSection` 记录。使用 `ChunkSection.decode_all` 和 `ChunkSection.encode_all` 转换。读取包括待提交的写入；批量写入被拒绝时不会替换任何待提交的区块段。

调用成功后才应用区块段、高度图和实体的更改。

`world_name` 在世界生成调用中同样可用，针对的是 `StageInfo` 中的世界。

参考文档（英文）：[worldgen](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` 提供者](../../../../../docs/plugins/api/providers.md)。
