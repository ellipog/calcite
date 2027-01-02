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

`stages:` 用掩码选择声明覆盖的内容：每个 [`WorldgenStage`](api/types.md#worldgenstage) 为 `1 << stage`，出生点为 128，结构查找为 256，生物群系查找为 4096，基础高度为 1024。`stages: 36` 覆盖 `terrain` 和 `features`。省略 `replace: true` 即可包装区块阶段。使用 `stages:` 时，`@override` 用 `worldgen_claim` 而不是 `provider_claim` 注册。掩码为空、含有未知位，或目标既不是 `*` 也不是命名空间 ID 时，`worldgen_claim` 返回 `bad_argument`；插件已为该目标声明其中某个阶段时返回 `conflict`；加载之后调用返回 `wrong_phase`。

**`complete` (1.132)**. 仅在 `--render-generator` 和 `--check-generator` 使用单个插件时提供此阶段。服务器不提供此功能。从空气开始生成包含生物群系和地物的独立区块。Calcite 负责计算高度图。工具会跳过原版的初始生物生成，并比较生成器提供的实体。`complete` 要求启用 `complete_worldgen`，使用替换模式、指定单个维度且掩码仅为 512。对同一维度上其他区块阶段的声明（包括通配符）以及对地物类型的声明会导致 `conflict`。出生点位置（128）和结构查找（256）可以分别用单独的声明同时注册。

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

在运行中的服务器上，此声明会以 `unsupported` 失败，插件也不会加载，因此请仅在专为这些工具编写的插件中使用。要预览你发布的插件，请按[何时运行](#when-it-runs)所述手动注册：当 `has_feature(FEATURE_COMPLETE_WORLDGEN)` 为 true 时声明 512，否则声明你平常的阶段。

为省略的空气区段返回 `calcite.complete_chunk.biome_plane(columns)`，按 `4 * quart_z + quart_x` 排列 16 个已注册的生物群系 ID。写入的区段使用自己的 64 个 ID。调用失败或平面无效时，所有写入都会被丢弃。顺序和重试不应影响结果。切勿跨区块边界写入。整个区块共用一个阶段的时间预算，默认为 500 毫秒。

## 何时运行 {#when-it-runs}

原生库可以生成地形，由你构建或由服务器构建都行。预编译的原生库的要求与其他预编译原生库相同：在 `require-trusted-plugins=true` 时，其 ID 须列在 `trusted-plugins` 中。要让服务器从源码构建，请设置 `compile-source-plugins=true`，并将 ID 列在 `trusted-source-plugins` 中。WASM 提供者不需要这些设置。在 Calcite 1.0 和 1.1 上，预编译的原生库不能生成地形。录制会保存已提交的地形结果；回放读取这些结果，不调用提供者。

没有该功能时，`provider_claim` 以 `unsupported` 失败，插件无法加载。无论有没有该功能，`@override` 都会在插件加载时声明，因此可选的提供者需要自己注册。一种做法是把提供者放进单独的插件。另一种做法保留一个插件：手写一个 `Part`，让它的 `part_target` 只在 `has_feature(FEATURE_WORLDGEN)` 为真时调用生成的提供者的 `part_target`，并把 `part_call` 转发给它。

`initial_mobs` 包装器可以保留或抑制原版生物生成，并用 `worldgen_add_entity` 添加实体，但不能查看或改写原版生成的生物。原版仍在光照计算完成后生成生物，提供者添加的实体使用常规 ID 和种子。回放使用已录制的生成决定和实体。

在阶段掩码中，地表规则和雕刻合为一个阶段 `surface_and_carvers`，除非有插件声明了 `carvers`。此时 `surface_and_carvers` 只应用地表规则，`carvers` 在其后运行。仅转发给原版的包装器必须生成与原版完全相同的区块。

超平坦世界和调试世界也会执行这些阶段。在那里，`terrain` 的包装器得到的是平坦层，在调试世界中则是空气，而原版的 `surface_and_carvers` 不做任何更改。

出生点、结构查找、生物群系查找和基础高度仅支持替换。包装掩码包含其中任一项时会返回 `bad_argument`。

对于 `structure_starts`，替换提供者通过 `invocation_output` 返回一个保存格式的结构起点 NBT 列表。任一起点无效都会导致整个结果被拒绝，并产生警告。只有明确请求时才使用原版逻辑。回放使用已录制的输出，不再调用提供者；从存档重新加载时，结构起点保持不变。

要在放置前移除部分结构起点，请用 `stages: 1` 仅包装这个阶段。此示例用 `Prune.call_next` 向下一层请求起点，保留废弃矿井以外的所有结构。起点描述的是当前区块的生成计划，不能证明方块已经放置。

`/locate`、探险家地图、末影之眼和海豚都会忽略这个过滤器。它们可能指向最终不会生成的结构起点。

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` 要求传入独立的 NBT 数据，其中包含带命名空间的 ID、当前区块的坐标和非空的结构部件列表。每个部件的 `BB` 数组必须按顺序列出六个整数坐标。过滤器会拒绝格式错误或重复的条目、容器嵌套超过 64 层的数据，以及编码大小或服务器计算的 NBT 大小超过 2 MiB 的数据。服务器仍会检查对注册表和模板的引用。

如果编码后的大小或服务器计算的 NBT 大小超过 2 MiB，SDK 会返回 `STATUS_BUDGET_EXCEEDED`。容器嵌套超过 64 层时也会返回同一状态。此时，示例会跳过整个区块的过滤，原样返回下一层提供的字节。这样就能保留所有起点并继续生成区块。其他错误仍会导致提供器调用失败。

使用 `len` 和 `get` 可以读取结构 ID、区块坐标、引用计数，以及各部件的 ID 和包含两端的边界。`retain` 保留起点的顺序和每个保留起点的所有字节，包括未知字段。全部保留时会返回原始字节，全部移除时会返回编码后的空列表。如果返回空字节缓冲区，服务器将沿用下一层的结果。

调用会同时在多个工作线程上运行，因此提供者不能在调用之间保留状态。区块所需的一切都来自阶段、种子和区块自身的区块段。失败或出错的调用会计入插件的故障上限。对应的区块不会发送也不会保存，服务器会再次请求它。包装器忽略了下层的失败调用时也是如此。

插件被禁用后，在服务器带着正常工作的插件重启之前，它负责生成的维度不再生成新区块。下一个声明者和原版都不会接手，因为它们生成的区块与世界的其余部分不匹配。已保存的区块仍可加载。

世界会在其文件夹的 `data/calcite/generators.dat` 中记录由哪些插件生成各个维度，以及它们的版本和运行顺序。服务端在保存第一个区块之前先保存该文件，并在每次启动时进行比较。对世界来说新的插件会被加入记录。如果它本应取代已生成过部分世界的插件，则无论优先级如何，都由原来的插件继续生成。没有插件参与生成的世界没有这个文件。

如果新区块可能与已保存的区块不一致，服务端就不会启动：文件中的某个插件已不存在、生成的内容比以前少、运行顺序不同，或其版本不能继续文件中记录的版本，以及 `plugins/overrides.toml` 选择了其他插件时。包装器也是如此。如果插件在服务端运行期间打开这样的世界，只有该世界保持关闭。

要用当前安装的插件继续，请在世界的 `data/calcite/` 文件夹中放入名为 `clear-generators` 的空文件，然后启动服务端。它会清除所有维度的列表，删除该文件，并把旧列表保留在新列表旁边。更换生成器、移除包装器，或在列表损坏且没有备份时启动，都需要这样做。

如果新版本用相同的种子生成相同的区块，请在 `plugin.toml` 中写明它可以继续哪些版本：

```toml
[worldgen]
continues = ">=1.4, <2"
```

如果没有写明，由旧版本生成的世界就无法用新版本启动；只要服务端文件夹中有世界需要旧版本，`/plugin update` 和 `/update --plugins` 就会跳过它。退回旧版本也算更改：在 `/plugin rollback` 之后，旧版本必须写明新版本，否则需要清除列表。

如果插件有会改变区块的设置，请让世界保存这些设置。加载时，用 `worldgen_config_offer(dimension, config)` 为它生成的每个维度提供设置，格式自定，最多 64 KiB；未列出的维度用 `*` 表示。在每次世界生成调用中，用 `worldgen_config()` 读取。世界会把插件首次生成某个维度时使用的配置保存在同一个文件中。所有维度和插件合计最多保存 8 MiB；如果服务端运行时打开的世界会因其配置超出此上限，该世界将保持关闭。

如果之后有人更改了插件的设置，该世界仍使用已保存的设置，使新区块保持一致，并在每次启动时写入日志。按上文所述清除列表后，世界会改用新设置。服务端比较的是字节，因此相同的设置应提供相同的字节。插件的新版本会得到旧版本提供的配置，因此只有在能读取某个版本的配置时，才在 `continues` 中写明该版本。

树可能长到相邻区块，影响那里后续的植被生成。要按固定顺序重现这些变化，可以使用 `calcite.population` (API 1.46 及以上)。用 `worldgen_config_offer` 提交 `population_config(x, z, width, depth, origins)`。前四个数字以区块为单位划分重复的窗口网格。每个要填充的区块 (起点) 只列一次，坐标相对于窗口内最小的 X 和 Z。需要时也可列出窗口外一圈区块内的起点。

每次调用时，用 `for_stage(ctx)` 获取窗口，再用包含自有地形和随机数生成器的新 `Populator` 调用 `window.run(terrain)`。它按保存的顺序对每个起点用区块绝对坐标调用 `populate`。全部成功后，只写入请求的区块。随机数种子要由 `worldgen_raw_seed()` 和窗口的 `x`、`z` 得出，因为 `worldgen_seed()` 随区块而变。只用 `worldgen_raw_seed()` 时，每个窗口都会一模一样。每次请求都会重新填充整个窗口，请使用小窗口。玩家的探索路线不影响顺序。

窗口间不共享改动，因此跨越窗口边缘的内容可能在那里被截断。要让外圈的起点与它在自己窗口中的结果一致，请用 `worldgen_raw_seed()` 和该起点自己的区块坐标为每个起点设定种子，并且不要让它依赖其他起点写入的内容。

[世界与生成器的地图](../guide/maps.md)介绍如何在不启动服务端的情况下绘制生成器的地形，以及如何检查它每次是否生成相同的区块。

## 完整的生成器 {#a-whole-generator}

`@generator` 让插件成为某个维度的生成器。在它列出的阶段中，原版不生成任何内容。如果某个阶段失败，该区块就不会生成，也不会改由原版生成。它在插件加载时通过 `worldgen_generator` 注册。

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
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

`Offer` 为新世界提供高度，每个世界都会[保留自己的高度](#when-it-runs)。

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
| 10 | 1024 | 基础高度 |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

掩码中未包含的阶段由原版生成。失败的 `/locate` 调用不会找到任何结果。

原版会让它布置的结构贴合地面。如果地形不是原版的，请声明基础高度，否则村庄会出现在原版地形所在的高度。`/place structure` 以及没有声明时的 `/locate structure` 仍使用原版的高度。

### 跨越多个区块的工作 {#work-that-covers-many-chunks}

区块在多个工作线程上以任意顺序生成。河流或受侵蚀的山脉等大于一个区块的内容，无论哪个区块先请求，结果都必须相同。请根据种子和区域位置，按固定大小的区域计算，再用 `worldgen_cache_put` 共享。缓存只用于提高速度，每个插件的容量为 256 MiB：值随时可能被移除，因此相同的键必须始终得到相同的字节。首个未找到某个键的调用负责计算该值，其他请求该键的调用会在 `worldgen_cache_get` 中等待，直到该值被保存或该调用结束。如果不打算保存某个键的值，就不要请求它。

每个阶段有 500 ms，而填充缓存的区块可能需要更久。请在 [`plugins/capabilities.toml`](capabilities-and-budgets.md) 中为插件调高 `worldgen-budget-ms`：默认情况下，一分钟内有五次调用超时就会禁用插件，而生成器被禁用的世界不会再生成新区块。WASM 构建的预算还限制为每毫秒 200 万条指令，繁重的代码可能会提前好几倍用完。

`features` 还可以读写周围的八个区块。那里的地形和洞穴一定已经完成，但它们自己的地物可能还没有。在其他阶段中，请使用缓存，或重新计算相邻区块的部分。

[`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) 模块提供 Perlin 噪声、单形噪声和细胞噪声，带山脊和圆丘的倍频，扭曲，样条，种子和哈希，以及可通过缓存共享的方形高度网格 `Grid`。在所有平台和 WASM 上结果都相同。

### 随区块保存的数据 {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` 在区块生成期间保存一条 `@save(per: Owner.Chunk)` 记录，从 `terrain` 阶段起可用；之后的阶段用 `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` 读取。区块进入世界后，它就是该区块的已保存记录，从 `chunk_load` 事件起可用 `T.of(ctx, chunk)` 读取。这两个函数都在 `calcite.kit` 中。

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md)（英文）是一个使用了以上全部功能的完整主世界生成器。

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

## 特征类型 {#feature-types}

`"feature"` 提供者是插件自己的特征类型，即原版的 `Feature`。声明的目标是该类型的 ID。之后，插件或某个世界的数据包中的 `worldgen/feature` 文件就可以使用这个 `type`，并加入插件需要的其他内容；放置特征、生物群系和 `/place feature` 会像对待其他类型一样使用它。

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

它需要 `providers` 能力和 `replace: true`。对 `*` 或包装，`provider_claim` 以 `bad_argument` 失败；对原版的类型以 `unsupported` 失败；对同一类型的第二次声明以 `conflict` 失败。两个插件声明的同一类型归优先级最高的插件所有。

输入依次为操作 ID、原点的 X、Y 和 Z、世界的最低 Y 及其高度，都是 4 字节小端序数字，然后是 JSON 形式的特征文件。应答一个字节，特征放置了任何内容时为 1。没有放置时，`/place feature` 会报告失败。

可用的调用是 `worldgen_random_next`、`worldgen_height`、`worldgen_blocks_read` 和 `worldgen_blocks_write`。它们只在这些调用中有效：在区块阶段中以 `wrong_phase` 失败，区块阶段的调用在这里也一样。随机数就是原版会给该特征的随机数，因此在它之后放置的内容取决于它取用了多少。相同的输入要取用相同的数量。多个区块会同时放置特征，各在自己的线程上，因此不要在调用之间保留状态。

预编译的原生库也可以添加特征类型。服务器会同时从多个线程调用它，因此其代码必须能应对这种情况。调用失败时，对应的区块不会生成，与区块阶段相同。拥有特征类型的插件被禁用后，所有维度都不再生成新区块，无论其生物群系是否使用该类型。

重放录制内容时会再次调用插件。

## 调用 {#calls}

只有 `WorldgenCtx` 有这些调用。从其他作用域通过 ABI 调用时，它们以 `wrong_scope` 失败。在不是区块阶段的世界生成调用中，例如 `spawn_position` 操作，区块阶段调用以 `wrong_phase` 失败。

| 调用 | 返回 | 规则和错误 |
| --- | --- | --- |
| `worldgen_stage()` | 一个 `StageInfo`：世界的句柄、维度类型、`chunk_x`、`chunk_z`、世界的 `min_y` 和 `height`，以及 `stage`。 | |
| `worldgen_seed()` | 一个 `u64` 种子，由世界种子、插件 ID、区块和阶段生成，每次生成该区块时都相同。 | |
| `worldgen_raw_seed()` | 原始世界种子（`i64`）。原版各维度共享此种子；动态世界使用 `world_create` 指定的种子。 | |
| `worldgen_config()` | 插件用于当前所生成世界的配置：世界保存的配置，或通过 `worldgen_config_offer` 提供的配置。 | 如果没有则为空。 |
| `worldgen_section_read(section_y)` | 一个 `ChunkSection`：按索引 `(y * 16 + z) * 16 + x` 排列的 4096 个方块状态 ID、64 个生物群系 ID，以及非空气方块数。`section_y` 是区块段的索引，即方块 Y 除以 16。 | 区块段超出世界范围时返回 `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | 无。宿主会重新计算 `non_air`。 | 区块段超出世界范围，或方块状态 ID、生物群系 ID 未知时返回 `bad_argument`。`states` 或 `biomes` 长度错误，或 `reserved` 不为 0 时返回 `bad_layout`。在 `initial_mobs` 中返回 `wrong_phase`。 |
| `worldgen_heightmap_write(heightmap, heights)` | 无。 | 按 `z * 16 + x` 排列的 256 个小端序 `i32` 高度，表示第一个空闲方块，范围为 `min_y` 到 `min_y + height`，含两端。高度图不存在，或高度超出该范围时返回 `bad_argument`。`heights` 不是 1024 字节时返回 `bad_layout`。在 `initial_mobs`, `complete` 中返回 `wrong_phase`。 |
| `worldgen_add_entity(kind, at, nbt)` | 无。 | 坐标必须在区块内。附加 NBT 可以为空，或是一个不含乘客的无名复合标签。宿主设置类型和坐标。坐标不是有限值或超出世界界限、非空 NBT 不是单个复合标签，或 NBT 含有 `Passengers` 时返回 `bad_argument`；坐标在区块外，或在世界上方或下方时返回 `out_of_region`；句柄不是实体类型时返回 `bad_handle`；NBT 格式错误时返回 `bad_layout`。在 `features` 中，使用 `worldgen_generator` 的声明也可以使用周围的八个区块；在 `structure_starts` 和 `biomes` 中则返回 `wrong_phase`。 |
| `worldgen_add_block_entity(pos, nbt)` | 无。 | 携带已知方块实体 `id` 的无名复合标签。宿主使用指定坐标，仅当地形生成后该坐标有匹配方块时才保留结果。NBT 格式错误时返回 `bad_layout`；NBT 不是单个复合标签，或 `id` 缺失、不是标识符、或未指名任何方块实体时返回 `bad_argument`；坐标在区块外，或在世界上方或下方时返回 `out_of_region`；在 `initial_mobs` 中返回 `wrong_phase`。在 `features` 中，使用 `worldgen_generator` 的声明也可以使用周围的八个区块；在 `structure_starts` 和 `biomes` 中则返回 `wrong_phase`。 |
| `worldgen_density(function, x, y, z)` | 某个方块处的密度。 | 在阶段调用中使用 `id_resolve` 从 `REGISTRY_DENSITY_FUNCTION` 解析函数。采样使用正在生成的维度的种子和数据包，不消耗阶段的随机数。句柄不是密度函数注册表条目时返回 `bad_handle`。阶段没有密度源时返回 `wrong_phase`。采样失败时返回 `bad_argument`。 |
| `worldgen_cache_get(key)`、`worldgen_cache_put(key, value)` | 此声明的工作线程在此世界中共享的字节。键最多 64 字节，值最多 16 MiB。 | 键不存在时返回 `not_found`。出生点和查找调用不会等待。 |
| `worldgen_block_get(pos)`、`worldgen_section_read_at(chunk_x, section_y, chunk_z)` | 一个方块的状态，或一个区块段。 | 在区块之外返回 `out_of_region`；在 `features` 中，则是在周围八个区块之外。 |
| `worldgen_block_set(pos, state, flags)` | 无。 | 仅可用于 `features`。 |
| `worldgen_schedule_tick(pos, target, priority)` | 无。区块加载后，方块或流体会执行计划刻。 | |
| `worldgen_place_vanilla(parts)` | 无。原版在阶段结果上放置生物群系的地物、结构部件或进行雕刻。 | 已运行过的部分返回 `conflict`。在 `surface_and_carvers` 之外雕刻，或在 `features` 之外使用其他部分，返回 `wrong_phase`。 |
| `worldgen_place_feature(id, pos, seed)` | 无。 | 仅可用于 `features`。地物不存在时返回 `not_found`。区块的一个阶段已有 256 个地物和模板时返回 `budget_exceeded`。 |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | 无。 | 仅可用于 `features`。模板不存在时会在日志中留下警告。区块的一个阶段已有 256 个地物和模板时返回 `budget_exceeded`。 |
| `worldgen_start_structure(structure, any_biome)` | 无。由原版布置结构。 | 仅可用于 `structure_starts`。 |
| `worldgen_data_write(key, value)`、`worldgen_data_read(chunk_x, chunk_z, key)` | 随区块保存的插件数据，每项最多 64 KiB。 | 没有数据时返回 `not_found`。NBT 超过 508 层时返回 `bad_layout`，在 `structure_starts`、`biomes` 和 `complete` 中返回 `wrong_phase`。 |

以下调用返回该维度原版生成器的结果，适用于世界任意位置，与插件在那里生成的内容无关：`worldgen_height_at`、`worldgen_column_read`、`worldgen_biome_at`、`worldgen_climate` 和 `worldgen_sea_level`。

`features` 中的调用所放置的内容会在调用结束后按请求顺序生效，因此同一次调用无法读回它们。写入整个区块段会丢弃此前在其中设置的方块。

区块的一个阶段所能放置的 256 个地物和模板由所有插件共用。如果包装层在 `provider_call_next` 之前放置了一些，而内层插件放置的数量超过剩余额度，该调用会返回 `budget_exceeded`，内层的结果也会丢失。请先调用，再放置。

`worldgen_sections_read()` 和 `worldgen_sections_write(bytes)` 一次传输整个阶段的区块段。缓冲区包含从下到上排列的恰好 `height / 16` 条小端序 `ChunkSection` 记录。使用 `ChunkSection.decode_all` 和 `ChunkSection.encode_all` 转换。读取包括待提交的写入；批量写入被拒绝时不会替换任何待提交的区块段。`bytes` 不是 `height / 16` 条记录，或某条记录的 `reserved` 不为 0 时返回 `bad_layout`；方块状态 ID 或生物群系 ID 未知时返回 `bad_argument`；在 `initial_mobs` 中返回 `wrong_phase`。

调用成功后才应用区块段、高度图和实体的更改。

在特征类型放置特征时：

| 调用 | 返回 | 规则和错误 |
| --- | --- | --- |
| `worldgen_random_next(bits)` | 特征随机数的后续 `bits` 位，即 `BitRandomSource.next`。 | 位数不在 1 到 32 之间时返回 `bad_argument`。 |
| `worldgen_height(heightmap, x, z)` | 该列中高度图计入的最高方块再往上一格，即 `getHeight`。 | 高度图不存在时返回 `bad_argument`。超出正在装饰的区块周围 3×3 个区块时返回 `out_of_region`。 |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | 一个盒子内的状态，每个为小端序 `u32`，依次按 Y、Z、X 排列。特征不能写入的位置为最大的 `u32`。 | 盒子的两个角颠倒，或每边超过 33 个方块时返回 `bad_argument`。 |
| `worldgen_blocks_write(blocks)` | 无。像矿石那样放下状态：不改变高度图和相邻方块，也不创建方块实体。 | 每个方块一行：X、Y、Z 和状态。字节数不是 16 字节的整数倍时返回 `bad_layout`。某行的方块状态未知时返回 `bad_argument`。特征不能写入的位置返回 `out_of_region`。 |

`world_name` 在世界生成调用中同样可用，针对的是 `StageInfo` 中的世界。[方块的性质](worlds-and-blocks.md#what-a-block-is-like)中的 `block_info` 和 `block_shape` 也可用，但在 `init` 和 `shutdown` 中返回 `wrong_phase`。

参考文档（英文）：[worldgen](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` 和 `"feature"` 提供者](../../../../../docs/plugins/api/providers.md)。
