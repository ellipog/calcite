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

普通区域事件、跟随玩家的任务和区域命令可以查询本区域中的实体，并用 `world_write` 将修改加入队列。读取不会看到尚未应用的修改。修改在步骤结束时按顺序应用；调用失败则丢弃该次调用的修改。[生物 AI](providers.md#mob-ai)和[战斗](providers.md#combat)仍遵循各自的规则。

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
| `entities_in_box(world, box)` | 玩家按加入顺序排列，其余实体按 ID 排列。 | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | 将本区域内的召唤加入队列并返回句柄。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | 移除非玩家实体，不杀死实体，也不掉落物品。 | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | 传送本区域内的实体。玩家跨区域传送在屏障处交接。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | 设置速度。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | 按服务器规则造成伤害。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | 恢复生命值，不超过上限。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | 施加状态效果。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | 移除状态效果。 | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | 实体的 NBT，与 `/data get entity` 显示的相同。 | `stale_handle`, `out_of_region`。 |
| `entity_nbt_merge(entity, nbt)` | 将 NBT 合并到实体中，与 `/data merge entity` 相同。需要 `world_write`。 | `stale_handle`, `out_of_region`, `denied`。 |

读取包含玩家的 NBT 和自定义实体保留的键。合并会保留实体的 UUID，与命令一样不能修改玩家。选择器接受已注册的类型，例如 `@e[type=my_plugin:wisp]`。如果保留键与自定义数据槽同名，且其值符合该槽的编解码器，就用该值填充数据槽。

## 自定义实体类型 {#custom-entity-types}

插件[注册](registries.md)的实体类型由 `entity_spawn` 生成；如果它是 `summonable`，也可以由 `/summon` 生成。它的实体有位置、朝向、标签以及每个实体都有的其他内容，大小是该类型的大小，可以是 0 × 0。它目前还不会自己移动。保存时，它会保留服务器不读取的每个键，比如插件自己的键。如果已保存实体的插件没有加载，它会在所在区块加载时被丢弃，就像原版丢弃它不认识类型的实体一样。

通过[重映射](raw-packets.md#registry-remapping)认识自定义类型的客户端会收到该类型。其他客户端在 `add_entity` 中收到原版 `template`，省略时则不会收到该实体。没有 `modded_clients` 时，`width`、`height` 和 `eye_height` 必须与模板一致，否则注册返回 `bad_argument`。模板范围内的 `data` 槽必须使用同索引的序列化器；超出模板的槽不会发送给原版客户端。存档保留自定义类型的 ID。

参考文档（英文）：[entity](../../../../../docs/plugins/api/entity.md)。
