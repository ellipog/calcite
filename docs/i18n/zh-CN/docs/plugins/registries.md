---
title: 注册表
description: 在插件加载时添加方块、物品、实体类型、配方和其他注册表条目，以及客户端如何看到它们。
---

# 注册表

插件在加载时（世界加载之前）向游戏的注册表添加条目：带有状态的方块、物品、实体类型等。注册表只能追加。自定义条目的数字 ID 排在其注册表中所有原版条目之后，因此原版 ID 都不会移动；存档按命名空间 ID 记录条目，因此插件更新后即使编号不同，世界也会保留其自定义方块和物品。插件加载完成后，注册表即被冻结，但如果管理员设置了 `plugin-reload-registry-policy=reconfigure`，[热重载](reloading.md)仍可添加配方以外的条目。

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

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| 属性 | 注册的内容 |
| --- | --- |
| `@block(id, template:)` | 一个行为与 `template`（默认 `minecraft:stone`）相同的方块。每个字段是它的一个属性：`bool` 的取值是 `false` 和 `true`，整数的取值来自 `@range(min, max)`，且须在其类型范围内，从 `i32` 范围内开始时不得超过 2,147,483,647，`String` 的取值来自 `@values("a", "b")`，只用小写字母、数字和 `_`。每个字段的默认值都是字面量，这些默认值构成它的默认状态。一个方块最多有 65,536 个状态。 |
| `@item(id, base:)` | 一个物品，其定义的键就是各字段及其默认值：`max_stack`（`i32`）、`components`（复合标签的 SNBT 文本，`String`，例如 `#"{'minecraft:rarity': 'rare'}"#`）、`block` 和 `base`（`String`）以及 `creative`（`bool`）。`base` 也可以作为参数而不是字段给出。其他名称或类型的字段，或服务器不接受的值（例如不在 1 到 99 之间的 `max_stack`，或不是 ID 的 `block` 或 `base`），会使构建失败。 |
| `@entity(id)` | 一个实体类型，方式相同，键为 `template` 和 `display`（`String`），`width`、`height` 和 `eye_height`（`f32`），`category`（`String`），`tracking_range` 和 `update_interval`（`i32`），`fire_immune` 和 `summonable`（`bool`），`data`（数据槽复合标签列表的 SNBT 文本，`String`）以及 `callbacks`（`List<String>`）。`data` 数据槽的 `codec`，以及其 `default` 是否符合它，由服务器在加载插件时检查。 |

字段无法给出的键，例如方块的 `resistance` 或它在某些状态下的红石信号，要在单独的部件中通过 `registry_register` 和 `block_states_register` 注册。下面是同一盏灯，抗爆性与石头相同，点亮时发出强度 15 的红石信号：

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
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

注册需要 `registries` 能力。只要 `plugin.toml` 申请了该能力，服务器就会授予，除非管理员拒绝。设为 `require-trusted-plugins=true` 时，管理员必须将插件加入 `trusted-plugins`，或授予该能力（见[能力](capabilities-and-budgets.md#capabilities)）：

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## 调用 {#calls}

这些调用都只能在插件加载期间、在全局实例中使用。`recipe_register` 有[单独的一节](#recipes)。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | 向某个 `REGISTRY_*` 注册表添加一个条目并返回其句柄。`name` 位于插件的命名空间（即插件 ID）中：`lamp` 和 `lamps:lamp` 相同。`definition` 是由下列键组成的 NBT 复合标签。 | 没有 `registries` 时返回 `missing_capability`。加载之后调用返回 `wrong_phase`。注册表不存在、名称不是 ID、位于其他命名空间或是保留名称（位于 `minecraft` 或 `calcite` 中，或是原版已有的条目），定义不是 NBT 复合标签或无法读取，没有 `modded_clients` 时物品没有 `base`，方块的 `shown` 不是原版方块状态，或没有 `modded_clients` 时原版客户端对方块的预测与服务器不同，返回 `bad_argument`。名称已被占用时返回 `conflict`。定义对本次调用而言过大时返回 `budget_exceeded`。 |
| `block_states_register(block, properties)` | 为自定义方块指定其状态，并返回第一个状态的 ID。其余状态按混合进制顺序排列，属性按名称排序，最后一个属性变化最快。 | `missing_capability`。加载之后、方块的状态已经指定过，或已注册下一个方块时返回 `wrong_phase`。句柄不是自定义方块时返回 `bad_handle`。方块属于其他插件时返回 `denied`。属性无法读取、`shown` 不是原版方块状态，或没有 `modded_clients` 时原版客户端对某个状态的预测与服务器不同，返回 `bad_argument`。`budget_exceeded`。 |

`properties` 是一个复合标签，包含：`properties`，每个属性的取值列表；`default`，默认状态的取值；以及 `states`，一个复合标签列表，每项包含 `when`（所匹配的属性值）和这些状态自己的光照、形状和信号等方块键。属性名和取值只能是 ASCII 字母、数字、`_`、`-`、`.` 和 `+`，即命令不加引号就能读取的字符。一个方块最多可以有 65,536 个状态。从某个 `i32` 起逐一递增的取值（如 `0`、`1`、`2`）构成整数属性，其值为 `i32`，因此从 2,147,483,647 或更小的值开始并超过它的连续取值会以 `bad_argument` 被拒绝。方块的状态也可以用相同的键写在其定义中。请在注册下一个方块之前指定：没有指定状态的方块只有一个状态。

`id_resolve` 按名称查找自定义条目，与查找原版条目相同。

## 可以注册的内容 {#what-can-be-registered}

| 注册表 | 定义键 |
| --- | --- |
| `REGISTRY_BLOCK` | `template`，提供其行为的原版方块（默认 `minecraft:stone`）；`shown`，原版客户端在其位置看到的原版状态，例如 `minecraft:oak_slab[type=top]`；`hardness`、`resistance`、`sound`；`light` 和 `opacity`，0 到 15；`collision` 和 `outline`，以方块的十六分之一为单位的盒子列表 `[x0, y0, z0, x1, y1, z1]`；`weak`、`strong` 和 `conductor`，其红石信号；`replaceable`、`random_ticks`；`block_entity`；`item`；以及其状态。 |
| `REGISTRY_ITEM` | `max_stack`，1 到 99（默认 64）；`components`，每个物品堆叠默认带有的数据组件；`block`，它放置的方块；`base`，原版客户端看到的代替它的原版物品；`creative`，创造模式玩家能否制造它（默认 true）。 |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`、`persistent`、`synced`。 |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`，它可以所在的方块；`ticks`；`sync`，是否将更改发送给该区块的玩家。 |
| `REGISTRY_ENTITY_TYPE` | `template`, 向不认识自定义类型的客户端显示的原版类型; `width` 和 `height`，均为有限且不小于 0 的值（可以像原版的 `marker` 一样为 0×0），以及 `eye_height`；`category`；以区块为单位的 `tracking_range` 和以游戏刻为单位的 `update_interval`；`fire_immune`、`summonable`；`data`，其自己的同步数据槽。 |
| `REGISTRY_FLUID` | `block`、`bucket`、`tick_rate`、`spread`（1 到 8）、`source_conversion`。 |
| `REGISTRY_MENU` | `slots`、`screen`。 |
| `REGISTRY_PARTICLE_TYPE` | `always_show`、`codec`。 |
| `REGISTRY_SOUND_EVENT` | `range`，能听到它的固定距离。 |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`。 |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`；`fallback`，一个原版参数类型（默认 `brigadier:string`）。 |
| `REGISTRY_MOB_EFFECT` | `category`，`beneficial`、`harmful` 或 `neutral`；`color`，`0xRRGGBB`；`instant`。 |

条目没有的键取默认值，宿主不认识的键会被保留。方块和实体类型还接受 `callbacks`，即插件为它们处理的方法，见下文。其他所有注册表（如生物群系、魔咒和伤害类型）按原样保存定义，即该条目的数据包内容；宿主不会检查它。

## 回调 {#callbacks}

对于自定义方块或实体类型的 `callbacks` 列出的每个回调，宿主都会以调用种类 `callback` 调用注册它的插件。目标是该类型的注册表条目句柄，输入是回调的位（小端序 `u32`），后接该回调的布局。

| 回调 | 调用时机 | 应答 |
| --- | --- | --- |
| 方块的 `neighbor` | 在模板的处理之后，相邻方块变化时。 | 一个延迟，或为空。 |
| 方块的 `tick` | 在模板的处理之后，为它计划的刻到来时。 | 一个延迟，或为空。 |
| 方块的 `random_tick` | 在模板的处理之后，受到随机刻时。除非某个状态另有指定，它的状态都会受到随机刻。 | 一个延迟，或为空。 |
| 方块的 `place` | 在模板的处理之后，被放置时。 | 一个延迟，或为空。 |
| 方块的 `use` | 在模板的处理之前，玩家使用它时。 | 插件已处理时为 1，此时模板的使用不会运行；或为空。 |
| 方块的 `break` | 在模板的处理之后，玩家在创造模式以外用能采集它的东西破坏它时（即原版的 `playerDestroy` 运行时）。 | 空。 |
| 实体的 `tick` | 在它自己的刻之后，回合结束时。 | 空。 |
| 实体的 `physics` | 在 `tick` 之后，附带实体的位置和运动情况。 | 一个 `Vec3`，即让它移动的位移，每个轴都须为有限值且不超过 10 格。服务器会让它在碰到方块时停下。返回空则让它保持不动。 |
| 实体的 `interact` | 在默认处理之前，玩家使用它时。 | 插件已处理时为 1，此时默认处理不会运行；或为空。 |
| 实体的 `collide` | 其他实体与它重叠时。两者都不会被推开。 | 空。 |
| 实体的 `hurt` | 它被击中时，在所有战斗提供者之后，附带伤害类型、攻击者和伤害量。 | 1 表示承受这次攻击。0 或为空则忽略，因此没有此回调的类型不会受到伤害。 |

延迟是 1 到 72000 刻的小端序 `u32`，到时如果方块仍是同一状态，它会再受到一次刻。其他任何应答都会使调用失败，而失败的调用不会改变任何东西。

这些调用在刻线程上、在方块或实体所在的区域内、使用刻预算运行，并可以用 `block_get`、`blocks_read` 和 `world_top_y` 读取该区域的方块，用 `block_set` 和 `blocks_write` 设置方块，并对其中的实体使用[实体调用](entities.md#calls)。它们设置的内容会排在已在等待的调用之后。`use`、`break` 和 `interact` 在玩家操作时运行。方块的其他回调会进入其所在维度的队列，在引起它们的步骤（例如一个计划刻或玩家的一个数据包）结束时按到来的顺序调用，它们引起的调用则排在它们之后。超过 512 次调用的连锁会在那里停止，服务器会在日志中记录跳过的内容。

使用 SDK 时，`@block` 和 `@entity` 为每个回调接受一个 `on_` 参数，指定它调用的函数名，并把该回调加入 `callbacks`：

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

方块的 `on_neighbor`、`on_tick`、`on_random_tick` 和 `on_place` 函数返回一个延迟，没有则返回 0；`on_use` 和实体的 `on_interact` 返回是否处理了这次使用；`on_break` 以及实体的 `on_tick` 和 `on_collide` 不返回任何值。实体的 `on_physics` 返回 `Vec3?`，`on_hurt` 返回它是否承受这次攻击。

一个每刻向上飘 0.02 格、除魔法外不受任何伤害的小精灵：

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 1.0f32
    pub height: f32 = 1.0f32
    pub eye_height: f32 = 0.85f32
    pub summonable: bool = true
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

自定义方块通过 `block_entity` 指定方块实体类型。若该类型设置了 `ticks: 1b`，每当该实体可以进行刻更新时，服务器就按方块实体的顺序回调注册它的插件。目标是该类型的条目句柄；输入为 `BLOCK_CALLBACK_TICK`，其后是 `BlockTickCall`，响应必须为空。使用 `block_entity_nbt_read` 和 `block_entity_nbt_merge` 读写其保存数据。启用 `sync: 1b`（默认值）时，变更数据和区块初始数据会发送给具有该类型重映射或原版显示的客户端。

## 客户端 {#clients}

生物群系、维度类型、魔咒和伤害类型是同步注册表：服务器在每个客户端配置时把它们发送给客户端，自定义条目会加入发送的内容中。

其他注册表不会在配置阶段发送。方块、带有 `base` 的物品和带有 `template` 的实体都有原版视图。命令树使用自定义参数类型的 `fallback`。模组客户端可以通过连接的[重映射](raw-packets.md#registry-remapping)使用自己的 ID。

### 原版客户端上的方块 {#blocks-on-vanilla-clients}

自定义方块的每个状态都作为一个原版状态发送：即其 `shown` 指定的状态，或者默认情况下，其模板中在两者共有的属性上取值相同的状态。`shown` 省略的属性，在所显示的方块具有该属性时，取自定义状态的值。自定义类型的方块实体，如果其方块都显示为同一个方块，则作为该方块的原版类型发送，否则不发送。

与模板某个属性同名的属性，会让每个状态具有模板中对应状态的行为：以 `minecraft:redstone_lamp` 为模板并带有 `lit` 属性的方块在点亮时光照为 15，以 `minecraft:oak_door` 为模板并带有门的属性的方块在每个状态下都具有门的形状。模板属性中没有的值取模板的默认值。定义中给出的键优先于模板的。

原版客户端会预测方块的部分行为：碰撞箱和轮廓的形状、光照和不透明度、流体、是否可替换、硬度，以及使用它时的效果。如果方块的状态在其中任何一项上与所显示的状态不同，除非插件拥有 `modded_clients`，服务器会拒绝它，因为原版客户端与它碰撞、照亮、挖掘或使用它的方式会与服务器不同。带有 `use` 回调的方块不能显示为客户端会预测其使用效果的方块，例如箱子或门。保留模板使用效果的方块需要模板的所有属性，且值与模板相同、顺序一致。显示为客户端会按所在位置或其上的东西移动形状的方块（例如花、竹子、脚手架或细雪）也会被拒绝，因为服务器不会移动自定义方块的形状。声音、红石信号、抗爆性和随机刻不会被预测，可以不同。不是原版方块状态的 `shown` 无论有无 `modded_clients` 都会被拒绝。

发送给原版客户端的方块标签和统计信息不包含自定义方块。拥有自己的方块重映射的连接，以及在插件为服务器重映射方块期间的所有连接，会改为收到重映射后的 ID。世界按 ID 保存自定义方块，没有该插件的服务器会把它们读作空气。

可将方块或实体定义中的 `display` 设为物品模型 ID，例如 `lamps:lamp`。在 `@block` 中使用 `display: "lamps:lamp"`；在 `@entity` 中使用 `display` 字段并指定 `template`。在该插件的资源包中包含 `assets/lamps/items/lamp.json`。只有成功加载资源包的原版客户端才会看到额外的展示，它位于方块中央或随实体移动。碰撞和命中箱仍由模板决定。展示不会保存，也无法与之交互。

### 原版客户端上的物品 {#items-on-vanilla-clients}

物品的 `base` 是除空气以外的原版物品，每个客户端收到的该物品的堆叠都是其基础物品的堆叠：物品自己的组件叠加在基础物品的组件之上，并在 `custom_data` 中把 `"calcite:item"` 设为物品的 ID。因此堆叠带有该物品的名称、最大堆叠数量和其他组件，外观则是基础物品的外观。没有自己 `item_name` 的物品以翻译键 `item.<namespace>.<path>` 命名，资源包可以提供该翻译；否则使用各单词首字母大写的路径：`lamps:lamp` 显示为 `Lamp`。配方、配方书以及列出物品的组件（如 `repairable`）在本应给出该物品的地方给出基础物品。物品标签不包含该物品，其统计信息也不会发送。

除非插件拥有 `modded_clients` 权限，服务器会拒绝没有 `base` 的物品，因为只有装有添加该物品的模组的客户端才能显示它。

`components` 中带有 `enchantable` 的物品可以附上其 `base` 能附上的附魔：在附魔台和铁砧中、用 `/enchant` 以及来自战利品时都一样。使用 `base: "minecraft:mace"` 和 `enchantable: {value: 15}` 时，它可以附上 `minecraft:density`，但不能附上 `minecraft:sharpness`。数据包改变基础物品能附上的附魔时，该物品也随之改变。没有 `enchantable` 的物品，例如外观像剑的菜单按钮，不会因基础物品而附上任何附魔。如果附魔的 `supported_items` 列出了某个物品或包含它的标签，则无论其基础物品是什么，都可以附在它上面。只有 `minecraft:mace` 能使出重锤的猛击，因此增强猛击的致密在只是外观像重锤的物品上不起作用。只有带物品标签 `minecraft:swords` 的物品才能横扫，所以横扫之刃也只对这些物品有效。

带有 `max_damage` 且 `max_stack` 为 1 的物品与原版一样，`damage` 从 0 开始，除非其 `components` 给出其他值。因此它会磨损并最终损坏，两个可以在铁砧、砂轮或合成格中合并，耐久和经验修补附魔也对它有效。它因什么而磨损取决于自己的 `components`，而不是基础物品的：带有 `weapon` 时，每次攻击都会磨损。如果它永远不应磨损，请加上 `unbreakable: {}`。

无论发射器如何处理 `base`，它都会把插件的物品掷出，除非其 `components` 给出 `dispense_behavior`。

与原版一样，创造模式下 `custom_data` 由客户端写入，因此创造模式玩家可以给基础物品的堆叠加上标记，制造任意自定义物品的堆叠。服务器会把它变回自定义物品，但不带插件自己的组件，因为这些组件从不发送给客户端。`creative` 为 false（默认 true）的物品不能这样制造。服务器会忽略将放入它的创造模式槽位操作，在创造模式下也不能移动或移除该物品或装有它的堆叠：服务器会把该槽位重新发给客户端。

`custom_data` 中的 `"calcite:item"` 归服务器所有：`registry_register` 拒绝组件中设置了它的物品定义，`item_make` 拒绝设置了它的组件。

## 配方 {#recipes}

`recipe_register(name, definition)` 在插件加载时添加一个配方。`definition` 是 JSON 文本，形式与数据包中的配方相同，并带有完整的 `type`。它需要 `registries`。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| 类型 | 说明 |
| --- | --- |
| `crafting_shaped`、`crafting_shapeless` | 材料可以写成 `{"item": ..., "components": {...}}`，此时列出的每个组件都必须完全匹配。这类配方不会出现在配方书中。 |
| `crafting_transmute` | 将 `input` 物品的组件复制到唯一的 `result` 上。`material_count` 为 1 到 8。 |
| `smelting`、`blasting`、`smoking`、`campfire_cooking` | 一个 `ingredient`，以及 1 到 32767 刻的 `cookingtime`。 |
| `brewing` | `input`、`reagent`，以及每个瓶子的一个 `output`。[`"brew"`](events.md#world) 中有示例。 |
| `stonecutting` | 一个 `ingredient`。 |
| `smithing_transform` | `base`，以及可选的 `template` 和 `addition`。 |
| `smithing_trim` | 用 `pattern` 代替 `result`。如果服务器没有该纹饰图案，则跳过该配方。 |

每个类型都以 `minecraft:` 开头。在合成类型中，`"player_only": true` 表示该配方只供玩家使用：合成器会跳过它。要让配方取决于由谁合成，请在 [`"craft_item"`](events.md#blocks-items-and-inventories) 中检查。合成网格以外的材料须为原版物品。产物可以是插件自己的物品，前提是它已经注册并带有 `base`。

数据包中的同名配方优先。更改或新增配方需要重启服务器：热重载会被拒绝。

定义无法读取或超过 8192 字节，或者名称超过 256 字节或位于其他命名空间时，返回 `bad_argument`；名称已被使用时返回 `conflict`；插件的配方超过 256 个，或所有插件的配方合计超过 1024 个时，返回 `budget_exceeded`；加载之后调用返回 `wrong_phase`。

参考文档（英文）：[registry](../../../../../docs/plugins/api/registry.md)。
