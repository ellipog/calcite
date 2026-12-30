---
title: 实体
description: 生成、移动、伤害、治疗和移除实体，读取实体数据，并指定生物前往何处、攻击什么。
---

# 实体

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

通过句柄操作实体，以及批量读取实体快照。

## entity_snapshot

实体的位置、速度、生命值和标志。玩家在任何上下文均可读取。在 `mob_ai` 中，读取当前行动生物的即时状态，其他生物取本刻开始调用 `sense` 时的状态；在 `combat` 中由 `combat` 提供程序决定。普通区域调用从调用快照中读取本区域的实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 40 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_snapshot(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |

结果： [`layout:EntitySnapshot`](types.md#entitysnapshot). 快照。

## entity_spawn

调用返回后像 `/summon` 一样生成实体。调用中按 `/summon` 的顺序分配 ID 和 UUID；末影龙的部位占用接下来的 ID。由 `/summon` 同时添加的坐骑或乘客（如蜘蛛骑士）在调用的其他生成请求之后取得 ID。普通区域事件、任务和命令可在能预留 ID 时生成实体，否则返回 `wrong_phase`。对其他世界或调用区域外的位置返回 `out_of_region`，在全局命令中返回 `wrong_scope`，不可召唤的类型或在和平难度下被 `/summon` 拒绝的类型返回 `denied`。调用异常终止则不生成任何实体。 `player_death` 处理器可以在实体处理回合之外生成实体。如果死亡发生在实体刻更新期间，或在传递跨区域实体效果时，处理器仍会运行，但 `entity_spawn` 会返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 41 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 可召唤的原版或自定义实体类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 本区域内的生成位置。 |
| `nbt` | `bytes` | 实体的额外 NBT，也可为空。 |

结果： [`handle:entity`](README.md#handles). 新实体。

## entity_remove

移除实体而不是杀死它，不产生掉落物。普通区域调用将此操作加入队列。不能移除玩家（`denied`）。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 42 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_remove(uint64_t ctx, uint64_t entity);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |

成功时返回 0。

## entity_teleport

请求传送实体。若离开区域，在屏障处移交。普通区域调用将此操作加入队列。在 `player_teleport` 处理程序中返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 43 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_teleport(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `to` | [`layout:Location`](types.md#location) | 目的地。 |

成功时返回 0。

## entity_set_velocity

设置实体速度。在 `mob_ai` 的 `act` 及目标的 `start`、`stop`、`tick` 中，仅对当前生物可用，与其他指令一起在它移动前执行。在 `sense`、`can_use` 和 `can_continue` 返回 `wrong_phase`，在 `mob_ai` 调用中对当前生物以外的任何实体返回 `denied`。普通区域调用可作用于区域内的任何实体，并将此操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 44 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_set_velocity(uint64_t ctx, uint64_t entity, const uint8_t* velocity_ptr, size_t velocity_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `velocity` | [`layout:Vec3`](types.md#vec3) | 单位为方块每刻，各分量必须有限且在 -10 至 10 之间。 |

成功时返回 0。

## entity_damage

按原版伤害规则和所有战斗提供程序对实体造成伤害。在 `mob_ai` 的 `act` 中仅可作用于当前生物，返回时按 `/damage` 的方式结算。伤害不归功于玩家，所以攻击者若为玩家、有主人的驯养动物或马则返回 `bad_argument`。若生物最近 100 刻内受过玩家伤害，其死亡仍计为该玩家击杀，与原版 `/damage` 相同。在 `sense` 和 `goal` 返回 `wrong_phase`，在 `mob_ai` 调用中对当前生物以外的任何实体返回 `denied`。普通区域调用可作用于区域内的任何实体，并将此操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 45 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_damage(uint64_t ctx, uint64_t entity, float amount, uint64_t source, uint64_t attacker);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `amount` | `f32` | 护甲减免前的伤害，必须为有限数且不小于 0。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 伤害类型。 |
| `attacker` | [`handle:entity`](README.md#handles) | 本区域内攻击的生物，或空值。不得为玩家、有主人的驯养动物或马。 可以是空句柄。 |

成功时返回 0。

## entity_heal

治疗活体实体，不超过其最大生命值。在 `mob_ai` 的 `act` 中仅对当前生物可用，调用返回时生效。在 `sense` 和 `goal` 返回 `wrong_phase`，在 `mob_ai` 调用中对当前生物以外的任何实体返回 `denied`。普通区域调用可作用于区域内的任何实体，并将此操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 46 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_heal(uint64_t ctx, uint64_t entity, float amount);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `amount` | `f32` | 生命值点数，必须为有限数且不小于 0。 |

成功时返回 0。

## entity_add_effect

给活体实体施加状态效果。在 `mob_ai` 的 `act` 中仅可作用于当前生物，调用返回时按 `/effect give` 的规则生效。在 `sense` 与 `goal` 返回 `wrong_phase`，在 `mob_ai` 调用中对当前生物以外的任何实体返回 `denied`。普通区域调用可作用于区域内的任何实体，并将此操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 47 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_add_effect(uint64_t ctx, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 状态效果。 |
| `duration` | `i32` | 持续刻数，至少为 1，或用 -1 表示无限。 |
| `amplifier` | `i32` | 等级减一，范围 0 至 255。 |
| `flags` | `u32` | 仅允许以下位：1 环境效果，2 显示粒子，4 显示图标。 |

成功时返回 0。

## entity_nbt_read

实体的完整 NBT，与 `/data get entity` 显示的一致。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 48 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_nbt_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |

结果： `bytes`. NBT 复合标签。

## entity_nbt_merge

像 `/data merge entity` 一样把 NBT 合并到实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 49 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_nbt_merge(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `nbt` | `bytes` | 要合并的 NBT 复合标签。 |

成功时返回 0。

## entities_in_box

一次调用返回位置落在方框内的全部实体的快照。在 `mob_ai` 调用中，先列玩家，再按刻更新顺序列生物；快照取自 `sense` 开始、任何实体移动前。在 `combat` 调用中由 `combat` 提供程序决定。普通区域调用按加入顺序列出玩家，再按实体 ID 顺序列出其他实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 50 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entities_in_box(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 本区域内的方框。 |

结果： [`layouts:EntitySnapshot`](types.md#entitysnapshot). 按固定顺序每个实体返回一份快照。

## mob_navigate

让生物像目标的 `moveTo` 一样走向指定点，由导航寻路并移动。在 `mob_ai` 的 `act` 以及目标的 `start`、`stop`、`tick` 中，只能用于当前行动的生物，对其他生物返回 `denied`。在 `sense`、`can_use`、`can_continue` 中返回 `wrong_phase`。1.45 及以后的宿主也允许在其他区域调用中使用，可用于区域内的任何生物；生物下一次思考时执行一次。在这种情况下，不是生物的实体、末影龙和人体模型返回 `unsupported`，不沿路径移动的生物也是如此：史莱姆、岩浆怪、硫磺立方体、恶魂、快乐恶魂、幻翼、恼鬼、蝙蝠、鱿鱼、发光鱿鱼和潜影贝。更早的宿主返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 147 | 1.0 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_navigate(uint64_t ctx, uint64_t entity, const uint8_t* to_ptr, size_t to_len, double speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 目的地坐标须有限，水平绝对值不超过 30,000,000 个方块，Y 在 -4,096 至 4,096 之间。 |
| `speed` | `f64` | 速度倍率，必须有限且在 0 至 10 之间（含端点）。1 为正常步速。 |

成功时返回 0。

## mob_stop

让生物放弃路径。在 `mob_ai` 的 `act` 以及目标的 `start`、`stop`、`tick` 中，只能用于当前行动的生物，对其他生物返回 `denied`。在 `sense`、`can_use`、`can_continue` 中返回 `wrong_phase`。1.45 及以后的宿主也允许在其他区域调用中使用，可用于区域内的任何生物；生物下一次思考时执行一次。在这种情况下，不是生物的实体、末影龙和人体模型返回 `unsupported`。更早的宿主返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 148 | 1.0 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_stop(uint64_t ctx, uint64_t entity);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |

成功时返回 0。

## mob_look_at

让生物以正常速度转头朝向指定点。在 `mob_ai` 的 `act` 以及目标的 `start`、`stop`、`tick` 中，只能用于当前行动的生物，对其他生物返回 `denied`。在 `sense`、`can_use`、`can_continue` 中返回 `wrong_phase`。1.45 及以后的宿主也允许在其他区域调用中使用，可用于区域内的任何生物；生物下一次思考时执行一次。在这种情况下，不是生物的实体、末影龙和人体模型返回 `unsupported`。更早的宿主返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 149 | 1.0 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_look_at(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 点的坐标须有限，水平绝对值不超过 30,000,000 个方块，垂直绝对值不超过 20,000,000 个方块。 |

成功时返回 0。

## mob_set_target

命令生物像攻击目标选择器一样锁定或放弃目标。不可攻击的目标会使生物失去目标，例如死亡实体、创造或旁观模式玩家、恶魂、铁傀儡不会攻击的实体，以及驯养生物的主人。有主人的生物只能选择驯服狼为主人会选择的对象：不会选择主人、苦力怕、恶魂、同一主人的驯服狼、其他驯养动物或驯服的马、主人无法伤害的玩家；主人离线时不选择任何玩家。不能选择的目标仍返回 `ok`，但不留下目标。与原版一样，令苦力怕锁定山羊时会保留原目标。在 `mob_ai` 的 `act` 以及目标的 `start`、`stop`、`tick` 中，只能用于当前行动的生物，对其他生物返回 `denied`。在 `sense`、`can_use`、`can_continue` 中返回 `wrong_phase`。1.45 及以后的宿主也允许在其他区域调用中使用，可用于区域内的任何生物；生物下一次思考时执行一次。在这种情况下，不是生物的实体、末影龙和人体模型返回 `unsupported`。更早的宿主返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 150 | 1.0 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_set_target(uint64_t ctx, uint64_t entity, uint64_t target);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `target` | [`handle:entity`](README.md#handles) | 本区域内除该生物自身外的生物或玩家；空值表示无目标。 可以是空句柄。 |

成功时返回 0。

## mob_attack

让生物像执行近战目标一样攻击实体。生物思考时，若实体在攻击范围且看得见，就挥击并造成伤害。`mob_set_target` 不会选中的实体（如已死亡的实体或创造模式玩家）以及超出攻击范围或视野的实体不会被击中，但仍返回 `ok`。没有自动控制攻击间隔，插件须设置冷却。有主人的生物只能攻击 `mob_set_target` 允许选中的目标；类型被插件声明接管的驯服狼造成伤害不会给其主人记功。原版中有攻击伤害但无近战攻击的生物（如守卫者、唤魔者、幻术师、女巫、凋灵、鹦鹉、兔子）造成其攻击伤害，史莱姆和岩浆怪按体型造成伤害；苦力怕挥击但不造成伤害。没有攻击伤害的类型（如牛和马）及不伤人的极小史莱姆返回 `unsupported`。在 `mob_ai` 的 `act` 以及目标的 `start`、`stop`、`tick` 中，只能用于当前行动的生物，对其他生物返回 `denied`。在 `sense`、`can_use`、`can_continue` 中返回 `wrong_phase`。1.45 及以后的宿主也允许在其他区域调用中使用，可用于区域内的任何生物；生物下一次思考时执行一次。在这种情况下，不是生物的实体、末影龙和人体模型返回 `unsupported`。更早的宿主返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 151 | 1.0 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_attack(uint64_t ctx, uint64_t entity, uint64_t target);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `target` | [`handle:entity`](README.md#handles) | 本区域内除该生物自身外的生物或玩家。 |

成功时返回 0。

## entity_remove_effect

移除活体实体的状态效果。在 `mob_ai` 的 `act` 中仅对当前生物可用，调用返回时生效。在 `sense` 和 `goal` 返回 `wrong_phase`，在 `mob_ai` 调用中对当前生物以外的任何实体返回 `denied`。普通区域调用可作用于区域内的任何实体，并将此操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 152 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_remove_effect(uint64_t ctx, uint64_t entity, uint64_t effect);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 状态效果。 |

成功时返回 0。

## entity_world

实体所在的世界。也可用于玩家的实体。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 280 | 1.20 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_world(uint64_t ctx, uint64_t entity, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |

结果： [`handle:world`](README.md#handles). 世界。

## entity_by_uuid

按 UUID 查找任意世界中已加载的实体。在线玩家的 UUID 会得到该玩家的实体。没有已加载的实体时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 281 | 1.20 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID。 |

结果： [`handle:entity`](README.md#handles). 实体。

## entity_filter

在插件加载时创建实体过滤器，或找到当时用相同 `spec` 创建的过滤器。实体满足给出的每个键才能通过。`types` 是实体类型 ID 的列表，符合其中任意一个即可。`type_tag` 是实体类型标签，不带 `#`。`category` 是生物类别，例如 `monster`、`creature` 或 `misc`。没有键时，所有实体都能通过。不带命名空间的 ID 属于原版。服务器没有的类型或标签不匹配任何实体，并记录一次日志。`/reload` 之后会重新读取标签。未知的键或类别返回 `bad_argument`，一个插件超过 64 个过滤器返回 `budget_exceeded`，加载之后查找插件从未创建过的过滤器返回 `not_found`。其他插件的过滤器返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 438 | 1.43 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_filter(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `spec` | `bytes` | 描述查找内容的 NBT 复合标签：`types`、`type_tag` 和 `category`，均可省略。 |

结果： [`handle:filter`](README.md#handles). 过滤器。相同的 `spec` 总是得到同一个。

## entity_matches

实体（无论是否为玩家）是否通过过滤器。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.43 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_matches(uint64_t ctx, uint64_t entity, uint64_t filter, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 实体，必须在此区域内。 |
| `filter` | [`handle:filter`](README.md#handles) | 过滤器，必须是本插件的。 |

结果： `bool`. 是否通过。

## entity_swing

调用成功后安排生物挥臂，不重置攻击强度。在上一次挥臂的前半段，或玩家手中的物品禁止挥臂时，不会有任何动作。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 461 | 1.74 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 玩家、生物或盔甲架。 |
| `hand` | `u32` | 主手为 0，副手为 1。 |
| `kind` | `u32` | 0 表示无动作，1 表示挥击，2 表示刺击。 |
| `duration` | `i32` | 基础时长，以游戏刻为单位，不能为负。挥臂无法提前结束。 |
| `to_self` | `bool` | 也向挥臂的玩家本人发送动作。 |

成功时返回 0。

## entity_hurt_animation

调用成功后将受伤动画加入队列，不造成伤害或击退。只有正在追踪该实体的玩家能看到动画，也可指定玩家查看自己的动画。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 466 | 1.79 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 显示受伤动画的玩家、生物或盔甲架。 |
| `yaw` | `f32` | 受击方向，以正前方为零度，顺时针计量。必须为有限数值。只影响受击玩家自己的视角。 |
| `viewer` | [`handle:player`](README.md#handles) | 指定一名观看者，可以是玩家自己。省略时，除实体本身外，所有追踪该实体的玩家都能看到。 可以是空句柄。 |
| `to_self` | `bool` | 除观看者或正在追踪的玩家外，也向受击玩家本人显示。对其他实体忽略此参数。 |

成功时返回 0。

## projectile_hit_entity

让弹射物命中实体的请求进入队列。即使请求成功，仍可在 `projectile_hit` 中取消命中。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 475 | 1.86 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_projectile_hit_entity(uint64_t ctx, uint64_t projectile, uint64_t target, uint32_t use_point, const uint8_t* at_ptr, size_t at_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 箭、投掷物、鱼钩、火球或其他飞行中的弹射物。 |
| `target` | [`handle:entity`](README.md#handles) | 同一世界中的另一个实体。 |
| `use_point` | `bool` | 落地游戏事件使用 `at`。否则使用处理命中时弹射物的位置。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 世界范围内的有限坐标。`use_point` 为假时忽略。 |

成功时返回 0。

## entity_nbt_remove

在应用更改时删除一个顶层 NBT 字段。字段不存在时不做任何操作。对于玩家以及 `id`、`UUID` 和 `Pos`，返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 483 | 1.98 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_nbt_remove(uint64_t ctx, uint64_t entity, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 此区域中的实体。 |
| `name` | `str` | 按字面匹配的字段名，长度为 1 到 65535 字节。 |

成功时返回 0。

## entity_damage_with

将带有伤害来源和插件数据的一次命中加入队列。伤害规则由服务器决定。即使届时 `direct` 或 `attacker` 已不存在，命中仍然有效，例如雪球在自身命中之后。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 504 | 1.128 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_damage_with(uint64_t ctx, uint64_t entity, float amount, const uint8_t* source_ptr, size_t source_len, const uint8_t* context_ptr, size_t context_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 受伤的实体。 |
| `amount` | `f32` | 护甲减免前的伤害，必须有限且非负。 |
| `source` | [`layout:DamageSource`](types.md#damagesource) | 只允许表示坐标的标志 512。指定攻击者时还需指定直接来源实体。两者都不能是玩家或有主人的动物。 |
| `context` | `bytes` | 最多 4096 字节的网络 NBT 复合标签。解码配额为 16384 字节。空字节视为空的复合标签。 |

成功时返回 0。

## entity_weapon

读取当前攻击使用的物品堆栈。其他实体类型返回 `bad_argument`。视图受限时可能返回 `unsupported` 或 `wrong_phase`。响应超过 1 MiB 时返回 `budget_exceeded`。若该实体由其他线程处理，则返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 529 | 1.148 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域的实体，或拥有 `whole_world` 时任意已加载的实体。 |

结果： `bytes`. 无名 NBT 复合标签，包含字符串 `source`（`main_hand`、`off_hand`、`spin`、`arrow`、`spectral_arrow`、`trident`、`snowball` 或 `ice_ball`）和可选的物品堆栈 `item`。`AttackWeapon.read` 会校验堆栈。

## entities_in_box_filtered

按与 `entities_in_box` 相同的顺序读取相同的位置，只保留符合已注册过滤器的实体。过滤器直接检查快照。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 539 | 1.154 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entities_in_box_filtered(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint64_t filter, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 方块范围，含两端。 |
| `filter` | [`handle:filter`](README.md#handles) | 本插件注册的过滤器。 |

结果： [`layouts:EntitySnapshot`](types.md#entitysnapshot). 按查询顺序返回匹配的快照。

## entity_active_item

读取上次更新时正在使用的物品。回调必须能访问当前区域内的该实体。尚未生效的槽位改动不影响本次读取。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 559 | 1.161 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 玩家、有生命的生物或盔甲架。 |

结果： `bytes`. 无名 NBT 复合标签，最多 1 MiB。未使用物品或没有可用物品堆时为空。否则包含 `hand`（Int，0 为主手，1 为副手）、`item`（Compound）、`duration` 和 `remaining`（Int），还可能包含 `block_delay`（Int，仅玩家）。时间以有符号的游戏刻数表示。`remaining` 可以为负。

## entity_display_update

更改已有展示实体的设置，无需重新加载其内容。只有显式指定开始延迟时才会重新开始插值。未指定时，更改变换、朝向方式、亮度、阴影设置或插值时长会让正在播放的动画跳变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 571 | 1.166 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_display_update(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |
| `nbt` | `bytes` | 以 NBT 复合标签表示的设置。 |

成功时返回 0。

## entity_display_delay

读取展示实体当前记录的开始延迟。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 572 | 1.166 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_display_delay(uint64_t ctx, uint64_t entity, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 本区域内的实体。 |

结果： `i32`. 以游戏刻为单位的有符号延迟值。

## entity_recovery

读取扎在身上的弹射物和连续受击保护。在受限视图中，无法访问的实体可能返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 622 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 作用域内的玩家、生物或盔甲架。 |

结果： [`layout:LivingRecovery`](types.md#livingrecovery). 当前数量、计时和伤害阈值。

## entity_fishing_hook

读取鱼钩。不抽取随机数，也不查看任何方块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 626 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_fishing_hook(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 此区域中的鱼钩。传入其他实体时返回 `bad_argument`。 |

结果： [`layout:FishingHook`](types.md#fishinghook). 鱼钩当前的状态。在 `fishing_hook_state` 的处理函数中，读到的仍是鱼钩即将离开的状态。

## mob_route

读取生物当前所走的路线。没有路线的生物返回 `not_found`，与 `mob_navigate` 一样，不沿路径移动的实体返回 `unsupported`，正处于自己回合中途的生物返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 636 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_route(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |

结果： `bytes`. 路线，小端序：下一个节点的索引（`u32`），能到达目标时为 1（`u32`），目标的 x、y、z 和到达范围（各为 `i32`），从最后一个节点沿坐标轴到目标还剩的方块数（`f32`），节点数（`u32`），随后是每个节点的 x、y、z（各为 `i32`）。

## mob_find_route

按生物自己的体型、路径代价和上限，寻找它从所在位置出发会走的路线。只读取已加载的区块，不影响生物及其随机数。如果目标无法到达，路线在搜索到达的最近处结束。生物现在无法搜索路线（例如在空中）、没有路线或目标位于世界边界之外或在未加载的区块中时，返回 `not_found`。不沿路径移动的实体，或 `pathfinding` 已被插件认领的类型，返回 `unsupported`。在生物回合中途可能返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 637 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_find_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | 要到达的方块，水平不超过 30,000,000 个方块，上下不超过 4,096。行走的生物以该处的地面为目标。 |
| `reach` | `i32` | 沿坐标轴距目标多少个方块以内算作到达，0 至 256。 |

结果： `bytes`. 路线，格式与 `mob_route` 相同，下一个节点为第一个节点。

## mob_follow_route

让生物沿为它找到的路线走，规则与 `mob_navigate` 相同。它在出发时重新搜索路线，只有路线仍在 `end` 结束时才会走，否则保持原来的行为。此命令取代之前给出的 `mob_navigate` 或 `mob_stop`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 638 | 1.177 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_follow_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, const uint8_t* end_ptr, size_t end_len, double speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | 路线的目标。 |
| `reach` | `i32` | 路线的到达范围，0 至 256。 |
| `end` | [`layout:BlockPos`](types.md#blockpos) | 路线的最后一个节点。 |
| `speed` | `f64` | 速度倍率，必须有限且在 0 至 10 之间（含端点）。 |

成功时返回 0。

## mob_navigation

读取生物寻找和沿走路线的方式。所在区块不运算的生物返回 `not_found`，不沿路径移动的实体返回 `unsupported`，在生物回合中途可能返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_navigation(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |

结果： [`layout:MobNavigation`](types.md#mobnavigation). 它的设置和上限。

## mob_set_navigation

设置生物的路线可以做什么，在它保持加载期间有效。在调用返回时生效，用于生物下一次搜索的路线。受保护的生物保持不变。在目标的调用中返回 `wrong_phase`。有些设置由游戏自己更改，例如袭击中卫道士的门，这会取代你的设置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.177 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_set_navigation(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内，且沿路径移动。 |
| `chosen` | `u32` | 标志位 1 设置是否浮水，2 可以浮水，4 设置是否开门，8 可以开门，16 设置是否穿过打开的门，32 可以穿过。 |

成功时返回 0。

## mob_start_route

让生物沿通往某个方块的路线走，并告诉你它是否会走。搜索方式与 `mob_find_route` 相同，生物在调用返回时、其目标下一次运行之前开始沿路线走。没有路线、目标位于世界边界之外或在未加载的区块中、生物现在无法搜索路线或不自主行动时，结果为 false。同一次调用对世界所做的更改仍可能让它停下。在提供者的调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.177 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_start_route(uint64_t ctx, uint64_t entity, const uint8_t* goal_ptr, size_t goal_len, int32_t reach, double speed, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `goal` | [`layout:BlockPos`](types.md#blockpos) | 要到达的方块，与 `mob_find_route` 相同。 |
| `reach` | `i32` | 沿坐标轴距目标多少个方块以内算作到达，0 至 256。 |
| `speed` | `f64` | 速度倍率，必须有限且在 0 至 10 之间（含端点）。 |

结果： `bool`. 生物是否会走。

## mob_look

让生物以你选择的速度把头转向某个点，规则与 `mob_look_at` 相同，并算作同一类命令。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.177 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_look(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, float turn, float tilt);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 该点。 |
| `turn` | `f32` | 头部每刻转动的度数，0 至 180。 |
| `tilt` | `f32` | 向上或向下看的最大度数，0 至 180。 |

成功时返回 0。

## mob_behavior

读取生物自主行为的方式。不是生物的实体、末影龙和人体模型返回 `unsupported`，在生物回合中途可能返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 643 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_behavior(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |

结果： [`layout:MobBehavior`](types.md#mobbehavior). 它现在的行为方式。

## mob_set_behavior

设置生物自主行为的方式。不行动的生物在被推动、被击中或下落时仍会移动，如果它的目标会让它浮水，它也会浮起，但不执行命令。在调用返回时生效，并随生物保存。受保护的生物保持不变。在目标的调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 644 | 1.177 | region, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_mob_set_behavior(uint64_t ctx, uint64_t entity, uint32_t chosen);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生物，必须在此区域内。 |
| `chosen` | `u32` | 标志位 1 设置是否自主行动，2 自主行动，4 设置在和平难度下怎么做，8 消失，16 留下，两者都不设则按其类型。 |

成功时返回 0。
