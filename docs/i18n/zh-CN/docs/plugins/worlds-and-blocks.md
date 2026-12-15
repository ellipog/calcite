---
title: 世界和方块
description: 查找世界，读取和设置方块与方块实体、整个区块段、声音和粒子。
---

# 世界和方块

插件用 `World` 句柄指代世界，每个已加载的维度对应一个。方块调用接受一个世界和调用方区域中的一个 `BlockPos`，方块以运行时方块状态 ID 表示，与[世界生成](worldgen.md)中相同。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

宿主可以查找世界，并能在[生物 AI 提供者](providers.md#mob-ai)和[战斗提供者](providers.md#combat)的调用中以及[自定义方块和实体的回调](registries.md#callbacks)中读取方块和高度图。它还不能更改方块，其他所有方块、区块、声音和粒子调用都返回 `unsupported`。

## 世界 {#worlds}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `world_by_name(name)` | 某个维度 ID（如 `minecraft:the_nether`）对应的已加载世界。 | `not_found`。在宿主没有世界列表的地方返回 `wrong_phase`。 |
| `world_name(world)` | 世界的维度 ID。在世界生成调用中同样可用。 | 世界未加载时返回 `stale_handle`。 |
| `world_top_y(world, x, z, heightmap)` | 按原版的某个高度图（`HEIGHTMAP_WORLD_SURFACE` 等），某一列中最高方块上方的 Y。在 `mob_ai` 和 `combat` 调用以及自定义方块和实体的回调中可用，读取的方块与 `block_get` 相同。 | 对 `HEIGHTMAP_WORLD_SURFACE_WG` 和 `HEIGHTMAP_OCEAN_FLOOR_WG` 返回 `bad_argument`，只有正在生成的区块才保留这两种高度图。其他世界或调用区域之外的列返回 `out_of_region`。该列的区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在这些调用之外返回 `unsupported`。 |
| `world_play_sound(world, sound, at, volume, pitch)` | 向范围内的玩家播放一个声音事件。音量和音调为 1 表示正常。 | `unsupported`。 |
| `world_particles(world, particle, at, spread, count, speed)` | 向范围内的玩家显示粒子，与 `/particle` 相同。 | `unsupported`。 |
| `world_create(name, settings)` | 在插件的命名空间中创建或加载一个世界，从下一个游戏刻起可用。`settings` 是一个 NBT 复合标签：`dimension_type`、`generator`、`storage` 和 `seed`。仅限全局实例。需要 `dynamic_worlds` 功能和能力。 | `unsupported`。 |
| `world_unload(world, save)` | 卸载插件创建的世界，先将其中的玩家移到主世界的出生点。需要 `dynamic_worlds`。 | `unsupported`。 |

未受信任的插件只有在管理员于 `plugins/capabilities.toml` 中授予时，才能获得 `dynamic_worlds` 能力。受信任的插件在请求时即可获得。无论哪种情况，宿主都尚未提供该功能。

## 方块 {#blocks}

写入接受 `BLOCK_UPDATE_*` 标志，与原版的 `setBlock` 相同。常用值为 `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`。写入需要 `world_write`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `block_get(world, pos)` | 某个位置的方块状态，在 `mob_ai` 和 `combat` 调用中可用：在 `sense` 中是本游戏刻任何实体移动之前的状态，在 `act` 中是该生物回合开始时的状态，包含之前的回合所做的更改；在 `combat` 中是攻击时的状态。在自定义方块和实体的回调中也可用，是回调运行时的状态。世界上方和下方是 `minecraft:void_air`。 | 其他世界或调用区域之外的位置返回 `out_of_region`。所在区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在这些调用之外返回 `unsupported`。 |
| `block_set(world, pos, state, flags)` | 设置某个位置的方块状态。 | `unsupported`。 |
| `blocks_read(world, box)` | 某个 `BlockBox` 内的所有方块状态（包括两个角），以小端序 `u32` 按先 Y、再 Z、再 X 的顺序排列，X 变化最快。最多 4,096 个方块，例如 16×16×16 的立方体。在 `mob_ai` 和 `combat` 调用以及自定义方块和实体的回调中可用，每个方块与 `block_get` 读取的相同。 | 超过 4,096 个方块或某条边方向颠倒时返回 `bad_argument`。其他世界或框延伸到调用区域之外的区块时返回 `out_of_region`。框内某个区块未完全加载时返回 `not_found`，不读取任何内容。未加载的世界返回 `stale_handle`。在这些调用之外返回 `unsupported`。 |
| `blocks_write(world, box, states, flags)` | 按相同顺序设置框内的所有方块状态。 | `unsupported`。 |
| `block_entity_nbt_read(world, pos)` | 方块实体的 NBT，与 `/data get block` 显示的相同。 | `unsupported`。 |
| `block_entity_nbt_merge(world, pos, nbt)` | 将 NBT 合并到方块实体中，与 `/data merge block` 相同，并发送给客户端。 | `unsupported`。 |

## 区块 {#chunks}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | 整个区块段的方块状态和生物群系，以 `ChunkSection` 形式返回。 | `unsupported`。 |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | 替换整个区块段，重新计算其光照并发送给客户端。需要 `world_write`。 | `unsupported`。 |
| `chunk_at(world, chunk_x, chunk_z)` | 某个区块坐标处的区块，用于读取其 NBT。 | `unsupported`。 |
| `chunk_nbt_read(chunk)` | 区块按 Anvil 格式保存的 NBT，放在临时缓冲区中，供 `scratch_read` 读取。 | `unsupported`。 |

宿主尚未实现：`world_play_sound`、`world_particles`、`world_create`、`world_unload`、`block_set`、`blocks_write`、`block_entity_nbt_read`、`block_entity_nbt_merge`、`chunk_section_read`、`chunk_section_write`、`chunk_at`、`chunk_nbt_read`。它们返回 `unsupported`。

参考文档（英文）：[world](../../../../../docs/plugins/api/world.md)、[block](../../../../../docs/plugins/api/block.md)。
