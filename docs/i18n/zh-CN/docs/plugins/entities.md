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

宿主通过 `player_entity` 找到玩家的实体，而生物只能在[生物 AI 提供者](providers.md#mob-ai)的调用中找到。在这些调用中，除了 `entity_snapshot`，还能用 `entities_in_box`；`act` 还能对自己的生物用 `entity_set_velocity`、`entity_damage`、`entity_heal`、`entity_add_effect` 和 `entity_remove_effect`。其余实体调用都返回 `unsupported`。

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

找不到实体时，它以 `stale_handle` 失败；实体位于其他区域时，以 `out_of_region` 失败。在生物 AI 调用之外传入生物的句柄会返回 `unsupported`。

## 调用 {#calls}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `entity_snapshot(entity)` | 读取实体，如上所述。 | `stale_handle`、`out_of_region`。 |
| `entities_in_box(world, box)` | 位置在某个 `BlockBox` 内的每个实体的快照，顺序固定：先是玩家，再是本游戏刻 `sense` 调用开始时的生物。只在生物 AI 调用中可用。 | 其他情况下返回 `unsupported`。 |
| `entity_spawn(world, kind, at, nbt)` | 生成一个实体，与 `/summon` 相同，并返回该实体。`nbt` 是额外的实体 NBT，或为空。需要 `world_write`。 | `unsupported`。 |
| `entity_remove(entity)` | 移除实体但不杀死它，因此它不会掉落任何东西。需要 `world_write`。 | `unsupported`。 |
| `entity_teleport(entity, to)` | 将实体移动到某个 `Location`，如果目标位于另一个区域，则将实体移交给该区域。需要 `world_write`。 | `unsupported`。 |
| `entity_set_velocity(entity, velocity)` | 设置运动，单位为格每游戏刻。需要 `world_write`。只能在生物 AI 提供者的 `act` 中对正在行动的生物使用，与它的其他命令一起生效。 | 在 `sense` 中返回 `wrong_phase`，对其他实体返回 `denied`，在生物 AI 调用之外返回 `unsupported`。 |
| `entity_damage(entity, amount, source, attacker)` | 按原版规则和任何战斗提供者对实体造成伤害，与 `/damage` 相同。`source` 是伤害类型，`attacker` 是生物或无。需要 `world_write`。只能在生物 AI 提供者的 `act` 中对正在行动的生物使用，在调用返回时生效，`attacker` 须是它所在区域的生物，或该生物自身。 | 数量小于 0 或不是有限数、`source` 不是伤害类型，或攻击者是玩家或有主人的被驯服动物或马时，返回 `bad_argument`；攻击者返回 `stale_handle` 或 `out_of_region`；在 `sense` 中返回 `wrong_phase`，对其他实体返回 `denied`，在生物 AI 调用之外返回 `unsupported`。 |
| `entity_heal(entity, amount)` | 治疗生物实体，最多恢复到其最大生命值。需要 `world_write`。只能在生物 AI 提供者的 `act` 中对正在行动的生物使用，在调用返回时生效。 | 数量小于 0 或不是有限数时返回 `bad_argument`；在 `sense` 中返回 `wrong_phase`，对其他实体返回 `denied`，在生物 AI 调用之外返回 `unsupported`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | 给生物实体添加一个状态效果，持续 `duration` 游戏刻（-1 表示永久），与 `/effect give` 相同。`flags`：1 环境效果，2 显示粒子，4 显示图标。需要 `world_write`。只能在生物 AI 提供者的 `act` 中对正在行动的生物使用，在调用返回时生效。 | `effect` 不是状态效果、`duration` 为 0 或小于 -1、`amplifier` 不在 0 到 255 之间或 `flags` 含其他位时返回 `bad_argument`；在 `sense` 中返回 `wrong_phase`，对其他实体返回 `denied`，在生物 AI 调用之外返回 `unsupported`。 |
| `entity_remove_effect(entity, effect)` | 移除生物实体的一个状态效果。需要 `world_write`。只能在生物 AI 提供者的 `act` 中对正在行动的生物使用，在调用返回时生效。 | `effect` 不是状态效果时返回 `bad_argument`；在 `sense` 中返回 `wrong_phase`，对其他实体返回 `denied`，在生物 AI 调用之外返回 `unsupported`。 |
| `entity_nbt_read(entity)` | 实体的 NBT，与 `/data get entity` 显示的相同。 | `unsupported`。 |
| `entity_nbt_merge(entity, nbt)` | 将 NBT 合并到实体中，与 `/data merge entity` 相同。需要 `world_write`。 | `unsupported`。 |

宿主尚未实现：`entity_spawn`、`entity_remove`、`entity_teleport`、`entity_nbt_read`、`entity_nbt_merge`。它们返回 `unsupported`。

参考文档（英文）：[entity](../../../../../docs/plugins/api/entity.md)。
