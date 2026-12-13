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

声明方式与[提供者](providers.md)中相同：需要 `providers` 能力和 `replace: true`，目标是维度 ID（如 `minecraft:overworld`），或表示所有维度的 `*`。优先级最高者赢得某个维度，管理员可以在 `plugins/overrides.toml` 中指定。

## 何时运行 {#when-it-runs}

满足以下所有条件时，插件获得 `worldgen` 功能，其声明才有效：

- 它是 Calcite 依据 SDK 从源码编译的原生插件，SDK 导出宿主调用它所用的工作线程表。
- 它列在 `trusted-source-plugins` 中，且不在 `trusted-plugins` 中。`trusted-plugins` 中的插件即使从源码编译也不会获得该功能，预编译库和 WASM 插件同样不会。
- 服务器没有在录制输入，也没有在回放录制。

没有该功能时，`provider_claim` 以 `unsupported` 失败，插件无法加载。无论有没有该功能，`@override` 都会在插件加载时声明，因此可选的提供者需要自己注册。一种做法是把提供者放进单独的插件。另一种做法保留一个插件：手写一个 `Part`，让它的 `part_target` 只在 `has_feature(FEATURE_WORLDGEN)` 为真时调用生成的提供者的 `part_target`，并把 `part_call` 转发给它。

提供者替换原版的 `terrain` 阶段，该阶段负责填充方块状态。原版仍会运行其他阶段：之前的生物群系，以及之后的地表规则、雕刻器、地物和生物。宿主目前不会在这些阶段调用提供者。

调用会同时在多个工作线程上运行，因此提供者不能在调用之间保留状态。区块所需的一切都来自阶段、种子和区块自身的区块段。失败或出错的调用会计入插件的故障上限。插件被禁用后，后续区块由下一个声明者或原版生成。

## 调用 {#calls}

只有 `WorldgenCtx` 有这些调用。从其他作用域通过 ABI 调用时，它们以 `wrong_scope` 失败。在不是区块阶段的世界生成调用中，例如宿主日后调用的 `spawn_position` 操作或区块存储操作，`worldgen_stage`、`worldgen_seed` 和两个区块段调用以 `wrong_phase` 失败。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `worldgen_stage()` | 一个 `StageInfo`：世界的句柄、维度类型、`chunk_x`、`chunk_z`、世界的 `min_y` 和 `height`，以及 `stage`。 | |
| `worldgen_seed()` | 一个 `u64` 种子，由世界种子、插件 ID、区块和阶段生成，每次生成该区块时都相同。 | |
| `worldgen_section_read(section_y)` | 一个 `ChunkSection`：按索引 `(y * 16 + z) * 16 + x` 排列的 4096 个方块状态 ID、64 个生物群系 ID，以及非空气方块数。`section_y` 是区块段的索引，即方块 Y 除以 16。 | 区块段超出世界范围时返回 `bad_argument`。 |
| `worldgen_section_write(section_y, section)` | 无。宿主会重新计算 `non_air`。 | 区块段超出世界范围，或方块状态 ID、生物群系 ID 未知时返回 `bad_argument`。`states` 或 `biomes` 长度错误，或 `reserved` 不为 0 时返回 `bad_layout`。 |
| `worldgen_heightmap_write(heightmap, heights)` | 无。 | `unsupported`。 |
| `worldgen_add_entity(kind, at, nbt)` | 无。 | `unsupported`。 |
| `worldgen_add_block_entity(pos, nbt)` | 无。 | `unsupported`。 |
| `worldgen_density(function, x, y, z)` | 某个方块处的密度。 | `unsupported`。 |

宿主尚未实现：`worldgen_heightmap_write`、`worldgen_add_entity`、`worldgen_add_block_entity`、`worldgen_density`。它们返回 `unsupported`。

`world_name` 在世界生成调用中同样可用，针对的是 `StageInfo` 中的世界。

参考文档（英文）：[worldgen](../../../../../docs/plugins/api/worldgen.md)、[`"worldgen"` 提供者](../../../../../docs/plugins/api/providers.md)。
