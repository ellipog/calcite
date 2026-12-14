---
title: 注册表
description: 在插件加载时添加方块、物品、实体类型和其他注册表条目，以及客户端如何看到它们。
---

# 注册表

插件在加载时（世界加载之前）向游戏的注册表添加条目：带有状态的方块、物品、实体类型等。注册表只能追加。自定义条目的数字 ID 排在其注册表中所有原版条目之后，因此原版 ID 都不会移动；存档按命名空间 ID 记录条目，因此插件更新后即使编号不同，世界也会保留其自定义方块和物品。插件加载完成后，注册表即被冻结。

## 示例 {#example}

一个行为与红石灯相同、带有 `lit` 属性的灯方块，以及放置它的物品。

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| 属性 | 注册的内容 |
| --- | --- |
| `@block(id, template:)` | 一个行为与 `template`（默认 `minecraft:stone`）相同的方块。每个字段是它的一个属性：`bool` 的取值是 `false` 和 `true`，整数的取值来自 `@range(min, max)`，且须在其类型范围内，`String` 的取值来自 `@values("a", "b")`，只用小写字母、数字和 `_`。每个字段的默认值都是字面量，这些默认值构成它的默认状态。一个方块最多有 65,536 个状态。 |
| `@item(id)` | 一个物品，其定义的键就是各字段及其默认值：`max_stack`（`i32`）、`components`（复合标签的 SNBT 文本，`String`，例如 `#"{'minecraft:rarity': 'rare'}"#`）和 `block`（`String`）。其他名称或类型的字段，或服务器不接受的值（例如不在 1 到 99 之间的 `max_stack`，或不是 ID 的 `block`），会使构建失败。 |
| `@entity(id)` | 一个实体类型，方式相同，键为 `width`、`height` 和 `eye_height`（`f32`），`category`（`String`），`tracking_range` 和 `update_interval`（`i32`），`fire_immune` 和 `summonable`（`bool`），`data`（数据槽复合标签列表的 SNBT 文本，`String`）以及 `callbacks`（`List<String>`）。`data` 数据槽的 `codec`，以及其 `default` 是否符合它，由服务器在加载插件时检查。 |

字段无法给出的键，例如方块的 `hardness` 或它在某些状态下的光照，要在单独的部件中通过 `registry_register` 和 `block_states_register` 注册。下面是同一盏灯，点亮时发出 12 级光：

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", hardness: 0.3f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, light: 12}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

注册需要 `registries` 能力，该能力只能由管理员授予：

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## 调用 {#calls}

这两个调用都只能在插件加载期间、在全局实例中使用。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | 向某个 `REGISTRY_*` 注册表添加一个条目并返回其句柄。`name` 位于插件的命名空间（即插件 ID）中：`lamp` 和 `lamps:lamp` 相同。`definition` 是由下列键组成的 NBT 复合标签。 | 没有 `registries` 时返回 `missing_capability`。加载之后调用返回 `wrong_phase`。注册表不存在、名称不是 ID 或位于其他命名空间，或定义不是 NBT 复合标签或无法读取时返回 `bad_argument`。名称已被占用时返回 `conflict`。定义对本次调用而言过大时返回 `budget_exceeded`。 |
| `block_states_register(block, properties)` | 为自定义方块指定其状态，并返回第一个状态的 ID。其余状态按混合进制顺序排列，属性按名称排序，最后一个属性变化最快。 | `missing_capability`。加载之后、方块的状态已经指定过，或已注册下一个方块时返回 `wrong_phase`。句柄不是自定义方块时返回 `bad_handle`。方块属于其他插件时返回 `denied`。属性无法读取时返回 `bad_argument`。`budget_exceeded`。 |

`properties` 是一个复合标签，包含：`properties`，每个属性的取值列表；`default`，默认状态的取值；以及 `states`，一个复合标签列表，每项包含 `when`（所匹配的属性值）和这些状态自己的光照、形状和信号等方块键。一个方块最多可以有 65,536 个状态。方块的状态也可以用相同的键写在其定义中。请在注册下一个方块之前指定：没有指定状态的方块只有一个状态。

`id_resolve` 按名称查找自定义条目，与查找原版条目相同。

## 可以注册的内容 {#what-can-be-registered}

| 注册表 | 定义键 |
| --- | --- |
| `REGISTRY_BLOCK` | `template`，提供其行为的原版方块（默认 `minecraft:stone`）；`hardness`、`resistance`、`sound`；`light` 和 `opacity`，0 到 15；`collision` 和 `outline`，以方块的十六分之一为单位的盒子列表 `[x0, y0, z0, x1, y1, z1]`；`weak`、`strong` 和 `conductor`，其红石信号；`replaceable`、`random_ticks`；`block_entity`；`item`；以及其状态。 |
| `REGISTRY_ITEM` | `max_stack`，1 到 99（默认 64）；`components`，每个物品堆叠默认带有的数据组件；`block`，它放置的方块。 |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`、`persistent`、`synced`。 |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`，它可以所在的方块；`ticks`；`sync`，是否将更改发送给该区块的玩家。 |
| `REGISTRY_ENTITY_TYPE` | `width` 和 `height`，均为有限且不小于 0 的值（可以像原版的 `marker` 一样为 0×0），以及 `eye_height`；`category`；以区块为单位的 `tracking_range` 和以游戏刻为单位的 `update_interval`；`fire_immune`、`summonable`；`data`，其自己的同步数据槽。 |
| `REGISTRY_FLUID` | `block`、`bucket`、`tick_rate`、`spread`（1 到 8）、`source_conversion`。 |
| `REGISTRY_MENU` | `slots`、`screen`。 |
| `REGISTRY_PARTICLE_TYPE` | `always_show`、`codec`。 |
| `REGISTRY_SOUND_EVENT` | `range`，能听到它的固定距离。 |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`。 |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`；`fallback`，一个原版参数类型（默认 `brigadier:string`）。 |
| `REGISTRY_MOB_EFFECT` | `category`，`beneficial`、`harmful` 或 `neutral`；`color`，`0xRRGGBB`；`instant`。 |

条目没有的键取默认值，宿主不认识的键会被保留。方块和实体类型还接受 `callbacks`，但宿主目前还不会为它们调用插件。其他所有注册表（如生物群系、魔咒和伤害类型）按原样保存定义，即该条目的数据包内容；宿主不会检查它。

## 客户端 {#clients}

生物群系、维度类型、魔咒和伤害类型是同步注册表：服务器在每个客户端配置时把它们发送给客户端，自定义条目会加入发送的内容中。

其他注册表不会发送。客户端从自己的模组中得知这些注册表的条目，而服务器按数字 ID 发送自定义方块、物品或实体，因此没有添加相同条目的模组的客户端无法显示它们。宿主不会为原版客户端用原版方块、物品或实体代替自定义的方块、物品或实体显示。命令树是例外：它们会用自定义参数类型的 `fallback` 代替该类型。对于模组编号方式不同的模组客户端，服务器会通过针对其连接的重映射发送该客户端自己的 ID，[原始数据包和模组客户端](raw-packets.md)介绍了这一点。

参考文档（英文）：[registry](../../../../../docs/plugins/api/registry.md)。
