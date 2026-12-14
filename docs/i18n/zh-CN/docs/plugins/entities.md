---
title: 实体
description: 读取实体的位置、运动和状态，以及生成、移动、伤害和更改实体。
---

# 实体

插件用 `Entity` 句柄指代实体，并以 `EntitySnapshot` 的形式读取实体。实体调用在区域中运行，作用于该区域中的实体。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

宿主目前只能通过 `player_entity` 找到玩家的实体，除此之外只实现了 `entity_snapshot` 这一个实体调用。其余实体调用都返回 `unsupported`。

## 快照 {#snapshots}

`entity_snapshot(entity)` 返回一个 `EntitySnapshot`：

| 字段 | 内容 |
| --- | --- |
| `entity` | 实体的句柄。 |
| `kind` | 实体类型的注册表条目，用于 `id_name`。 |
| `uuid_most`、`uuid_least` | UUID。 |
| `x`、`y`、`z` | 位置。 |
| `vx`、`vy`、`vz` | 运动，单位为格每游戏刻。 |
| `yaw`、`pitch` | 朝向。 |
| `health` | 生命值，非生物实体为 0。 |
| `flags` | 1 在地面上，2 潜行，4 疾跑，8 着火，16 隐身，32 发光，64 生物，128 玩家。 |

找不到实体时，它以 `stale_handle` 失败；实体位于其他区域时，以 `out_of_region` 失败。

## 调用 {#calls}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `entity_snapshot(entity)` | 读取实体，如上所述。 | `stale_handle`、`out_of_region`。 |
| `entities_in_box(world, box)` | 位置在某个 `BlockBox` 内的每个实体的快照，顺序固定。 | `unsupported`。 |
| `entity_spawn(world, kind, at, nbt)` | 生成一个实体，与 `/summon` 相同，并返回该实体。`nbt` 是额外的实体 NBT，或为空。需要 `world_write`。 | `unsupported`。 |
| `entity_remove(entity)` | 移除实体但不杀死它，因此它不会掉落任何东西。需要 `world_write`。 | `unsupported`。 |
| `entity_teleport(entity, to)` | 将实体移动到某个 `Location`，如果目标位于另一个区域，则将实体移交给该区域。需要 `world_write`。 | `unsupported`。 |
| `entity_set_velocity(entity, velocity)` | 设置运动，单位为格每游戏刻。需要 `world_write`。 | `unsupported`。 |
| `entity_damage(entity, amount, source, attacker)` | 按原版规则和任何战斗提供者对实体造成伤害。`source` 是伤害类型，`attacker` 是实体或无。需要 `world_write`。 | `unsupported`。 |
| `entity_heal(entity, amount)` | 治疗生物实体，最多恢复到其最大生命值。需要 `world_write`。 | `unsupported`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | 给生物实体添加一个状态效果，持续 `duration` 游戏刻（-1 表示永久）。`flags`：1 环境效果，2 显示粒子，4 显示图标。需要 `world_write`。 | `unsupported`。 |
| `entity_nbt_read(entity)` | 实体的 NBT，与 `/data get entity` 显示的相同。 | `unsupported`。 |
| `entity_nbt_merge(entity, nbt)` | 将 NBT 合并到实体中，与 `/data merge entity` 相同。需要 `world_write`。 | `unsupported`。 |

宿主尚未实现：`entities_in_box`、`entity_spawn`、`entity_remove`、`entity_teleport`、`entity_set_velocity`、`entity_damage`、`entity_heal`、`entity_add_effect`、`entity_nbt_read`、`entity_nbt_merge`。它们返回 `unsupported`。

参考文档（英文）：[entity](../../../../../docs/plugins/api/entity.md)。
