---
title: 注册表
description: 在插件加载时添加方块、物品、实体类型、配方和其他注册表条目，以及客户端如何看到它们。
---

# 注册表

插件在加载时（世界加载之前）向游戏的注册表添加条目：带有状态的方块、物品、实体类型等。新条目只能追加到注册表末尾。自定义条目的数字 ID 排在其注册表中所有原版条目之后，因此原版 ID 都不会移动；存档按命名空间 ID 记录条目，因此插件更新后即使编号不同，世界也会保留其自定义方块和物品。插件加载完成后，注册表即被冻结，但如果管理员设置了 `plugin-reload-registry-policy=reconfigure`，[热重载](reloading.md)仍可按下文所述添加或更新部分条目。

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
| `@item(id, base:)` | 一个物品，其定义的键就是各字段及其默认值：`max_stack`（`i32`）、`components`（复合标签的 SNBT 文本，`String`，例如 `#"{'minecraft:rarity': 'rare'}"#`）、`block`、`base` 和 `crafting_remainder`（`String`）、`can_fit_inside_container`（`bool`）、`creative`、`swings` 和 `breaks_blocks`（`bool`）、`use_duration`（`i32`）、`callbacks`（字面量组成的 `List<String>`）、`storage`、`reloadable` 和 `retired`（`bool`）。`base` 也可以作为参数而不是字段给出。其他名称或类型的字段，或服务器不接受的值（例如不在 1 到 99 之间的 `max_stack`，或不是 ID 的 `block` 或 `base`），会使构建失败。 |
| `@entity(id)` | 一个实体类型，方式相同，键为 `template` 和 `display`（`String`），`width`、`height` 和 `eye_height`（`f32`），`category`（`String`），`tracking_range` 和 `update_interval`（`i32`），`fire_immune`、`summonable`、`sync_velocity`、`no_gravity`、`no_physics`、`saved`、`solo_rider`、`attached`、`pickable` 和 `ignore_rider_moves`（`bool`），`pick_item`（`String`），`held`（含 3 个数字的列表的 SNBT 文本，`String`），`mob`（复合标签的 SNBT 文本，`String`），`data`（数据槽复合标签列表的 SNBT 文本，`String`）以及 `callbacks`（`List<String>`）。`data` 数据槽的 `codec`，以及其 `default` 是否符合它，由服务器在加载插件时检查。 |
| `@fluid(id)` | 流体的定义键取自结构体字段的默认值：`block`、`bucket`（`String`），`tick_rate`、`spread`、`slope_distance`（`i32`），`source_conversion`（`bool`），`turns_lava`（`List<String>`），`physics`（`String`：`none`、`water` 或 `lava`），`fall_distance`（`f32`）以及 `translation_key`（`String`，客户端用来翻译其名称的键，默认为其方块的键）。`REGISTRY_FLUID` 定义也接受这些键。 |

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

这些调用都只能在插件加载期间、在全局实例中使用。`recipe_register` 和 `loot_table_add` 各有单独的一节：[配方](#recipes)和[战利品表](#loot-tables)。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | 向某个 `REGISTRY_*` 注册表添加一个条目并返回其句柄。`name` 位于插件的命名空间（即插件 ID）中：`lamp` 和 `lamps:lamp` 相同。`definition` 是由下列键组成的 NBT 复合标签。 | 没有 `registries` 时返回 `missing_capability`。加载之后调用返回 `wrong_phase`。注册表不存在、名称不是 ID、位于其他命名空间或是保留名称（位于 `minecraft` 或 `calcite` 中，或是原版已有的条目），定义不是 NBT 复合标签或无法读取，没有 `modded_clients` 时物品没有 `base`，方块的 `shown` 不是原版方块状态，或没有 `modded_clients` 时原版客户端对方块的预测与服务器不同，返回 `bad_argument`。`last_error` 会说明定义的问题所在。名称已被占用时返回 `conflict`。定义对本次调用而言过大时返回 `budget_exceeded`。 |
| `block_states_register(block, properties)` | 为自定义方块指定其状态，并返回第一个状态的 ID。其余状态按混合进制顺序排列，属性按名称排序，最后一个属性变化最快。 | `missing_capability`。加载之后、方块的状态已经指定过，或已注册下一个方块时返回 `wrong_phase`。句柄不是自定义方块时返回 `bad_handle`。方块属于其他插件时返回 `denied`。属性无法读取、`shown` 不是原版方块状态，或没有 `modded_clients` 时原版客户端对某个状态的预测与服务器不同，返回 `bad_argument`。`budget_exceeded`。 |

`properties` 是一个复合标签，包含：`properties`，每个属性的取值列表；`default`，默认状态的取值；以及 `states`，一个复合标签列表，每项包含 `when`（所匹配的属性值）和这些状态自己的光照、形状和信号等方块键。属性名和取值只能是 ASCII 字母、数字、`_`、`-`、`.` 和 `+`，即命令不加引号就能读取的字符。一个方块最多可以有 65,536 个状态。从某个 `i32` 起逐一递增的取值（如 `0`、`1`、`2`）构成整数属性，其值为 `i32`，因此从 2,147,483,647 或更小的值开始并超过它的连续取值会以 `bad_argument` 被拒绝。方块的状态也可以用相同的键写在其定义中。请在注册下一个方块之前指定：没有指定状态的方块只有一个状态。

`id_resolve` 按名称查找自定义条目，与查找原版条目相同。

`calcite.registry_sets.RegistrySet` 按添加顺序保存同一注册表中的条目。遇到重复条目时，`add` 和 `add_entry` 返回 false。`names` 返回名称快照，`entries` 在当前调用中解析这些名称。

对于接受单个名称、名称列表或 `#minecraft:logs` 等标签的谓词，请使用 `from_nbt` 和 `to_nbt`。标签会原样保留。`contains` 通过 `id_in_tag` 查询当前数据包。加载期间或标签未知时，查询可能失败。对于标签，`names` 返回 `none`，`entries` 返回 `unsupported`。如果重新加载后其中某个名称不再存在，`entries` 会返回 `not_found`，而 `contains` 对其余名称仍然有效。在[live 实例](live-instance.md)中，`live_tag` 可列出标签的内容。在 `"feature"` 回调中只能检查方块标签，不存在的标签视为空。

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

在原生插件的 live 实例中，`set.snapshot(ctx)` 按数据包顺序展开标签，或按添加顺序检查显式列表。得到的 `RegistrySnapshot` 只保留每个名称第一次出现的位置。空标签可以正常读取，缺少标签时返回 `not_found`，战利品表和维度则返回 `unsupported`。标签快照会跳过已停用的物品，并保留其余条目的顺序。对于显式列表，`set.explicit_snapshot(ctx)` 可在任何作用域中使用，也支持 WebAssembly。

用 `len()` 获取数量，遍历 `names()`，或用 `contains_name` 检查已保存的名称。用 `contains(ctx, entry)` 检查当前句柄，用 `entries(ctx)` 重新解析所有名称。只要有一个名称解析失败，就不会返回部分列表。执行 `/reload` 后，保存在 live 实例中的快照仍保留原来的名称。要查看变化，请重新对原集合取快照。`/plugin reload` 会替换 live 实例并丢弃其中的快照。

`intersection` 和 `difference` 保留左侧的顺序。`union` 按新名称在右侧出现的顺序追加它们。混用不同注册表会返回 `bad_argument`，即使快照为空也是如此。

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## 选择动物变种 {#choosing-animal-variants}

插件加载后，如果条目已生效，`ctx.synced_entry_name("cat_variant", "black")` 会返回 `minecraft:black`。查询使用当前调用绑定的同步注册表。仅在磁盘上存在文件并不会使条目生效。名称不存在或注册表不在此范围内时返回 `not_found`。

在区域内或使用 `whole_world` 时，可通过 `calcite.variants` 为已有的猫、鸡、牛、青蛙、猪、狼或僵尸鹦鹉螺选择[已注册的变种](live-instance.md#animal-variants)。`AnimalVariants.read` 会读取实体的完整 NBT。`VariantEdit` 根据物种检查传入的 `skin` 和 `sound`，再用 `world_write` 将一次合并操作加入队列。青蛙和僵尸鹦鹉螺只能更改外观。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

省略的字段保留原值。调用成功表示修改已加入队列。请在后续回调中再次读取动物以确认结果。同一次调用中刚生成的动物还不能读取或修改，会返回 `stale_handle`。请改为在 `entity_spawn` 的 NBT 中指定 `variant`。

## 游戏事件 {#game-events}

在任何作用域中，都可以用 `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` 获取脚步事件的句柄。将它传给 `ctx.game_event_info`，即可读出范围（`range`）为 16 格，频率（`frequency`）为 1。读取这些值不需要额外权限。实时插件可以调用 `live_game_event` 发送事件。

范围决定服务器搜索哪些区块段。每个监听器还会检查自身与事件的距离。用 `id_in_tag` 查询数据包当前的标签。频率为 0 表示该事件没有振动频率。

从 API 1.122 起，插件可以为自己的事件指定范围和频率。加载时将注册表 `REGISTRY_GAME_EVENT`、名称 `bell` 和以下 NBT 复合标签传给 `registry_register`。

```snbt
{notification:{radius:8,frequency:4}}
```

命名空间为 `camp` 时，ID 是 `camp:bell`。要让幽匿感测体听到铃声，请将该 ID 加入数据包的 `data/minecraft/tags/game_event/vibrations.json`。之后，实时插件可以使用该 ID 调用 `live_game_event`。重新加载数据包后，标签是否包含该 ID 取决于新的数据包。

`radius` 取 16 就足以覆盖游戏中的所有监听者。幽匿感测体最远能听到 8 格外的声音，校频幽匿感测体、监守者和悦灵最远能听到 16 格外的声音。更大的值只会让服务器搜索更多的区块子区块。对于面向旧版 API 的插件，这样的 `notification` 只作为普通数据保留，服务器会记录一条警告。

使用旧版 API 或省略 `notification` 的定义只保留名称。读取设置返回 `unsupported`，发送事件返回 `not_found`。

## 效果和药水 {#effects-and-potions}

可在任意作用域使用 `calcite.status_effects`。`EffectType.read(ctx, speed, 1)` (`effect_info`) 返回速度 II 的颜色和类别。`modifiers` 列表给出移动速度的变化量。`potion_effects(ctx, potion, 0.5f32)` 返回持续时间减半的 `List<ItemEffect>`，时长向下取整，最短为 1 刻。用 `effect(ctx, dose)` 可以读取对应强度下的效果定义。这些调用使用注册表句柄，不会施加效果，也不包括瓶中的自定义效果。

## 标签文件 {#tag-files}

使用 `calcite.tag_files` 在数据包中编写标签。将 `tools_file` 返回的 JSON 保存到它返回的路径 `data/garden/tags/item/tools.json`。填写 `TagEntry.id` 时省略开头的 `#`。要引用同一注册表中的其他标签，请设置 `tag: true`。要在引用的目标不存在时跳过该项，请设置 `required: false`。

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` 和 `TagFile.json` 会保留单个文件中的顺序和重复引用。省略命名空间时使用 `minecraft`。服务器会依次合并数据包，展开嵌套标签，并且只保留每个条目第一次出现的位置。设置 `replace: true` 可丢弃先前数据包提供的条目。使用 `live_tag` 可读取当前成员。

## 对话框列表 {#dialog-lists}

用 `calcite.dialog_lists` 编写数据包菜单。将返回的 JSON 保存在 `data/garden/dialog/guide.json`，并在 `data/garden/tags/dialog/trails.json` 中定义标签。若要让插件接收玩家的回答，请参阅[虚拟对话框](virtual-objects.md#dialogs)。

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` 接受整个列表的标签 ID，无需加 `#`。`Dialogs.Entries` 保留具名对话框和内联对话框的顺序及重复项。`DialogList.read` 也接受空列表或单个目标。只有一个目标时，`json` 会直接写出该目标。名称和标签省略命名空间时使用 `minecraft`。

`columns` 默认为 2，必须为正数。`button_width` 默认为 150，取值范围为 1 到 1024。把 `after_action` 设为 `none` 时，必须将 `pause` 设为 false。`DialogList.live` 按 ID 读取选中的数据包文件。服务器加载数据包时会解析 ID 和标签，并检查富文本、操作、正文元素和输入控件。

`/reload` 会重新读取标签，仍沿用服务器启动时加载的对话框定义。修改对话框文件后，`DialogList.live` 可以读取新版本，但玩家在服务器重启之前收到的仍是旧版本。

要用 [`dialog_show`](virtual-objects.md#pause-screen-dialogs) 显示列表，或从 Esc 界面打开它，请用 `to_bytes(parse_snbt("{json}")!)` 把 JSON 转换为 NBT。`to_bytes` 在 `calcite.kit` 中，`parse_snbt` 在 `std.nbt` 中。这两个调用最多接受 64 层嵌套，数据包文件可以更深。

## 可以注册的内容 {#what-can-be-registered}

| 注册表 | 定义键 |
| --- | --- |
| `REGISTRY_BLOCK` | `template`，提供其行为的原版方块（默认 `minecraft:stone`）；`shown`，原版客户端在其位置看到的原版状态，例如 `minecraft:oak_slab[type=top]`；`hardness`、`resistance`、`sound`；`light` 和 `opacity`，0 到 15；`collision` 和 `outline`，以方块的十六分之一为单位的盒子列表 `[x0, y0, z0, x1, y1, z1]`；`support`，同样是盒子，立在它上面或挂在它下面的东西所依据的形状（默认是它的碰撞形状）；`ignite` 和 `burn`，0 到 255，旁边的火引燃它和烧掉它的可能性（默认同模板）；`weak`、`strong` 和 `conductor`，其红石信号；`analog`，比较器是否读取它（默认同模板）；`loot_table`，它掉落什么（默认是它自己的 ID 的战利品表 `<namespace>:blocks/<path>`，前提是插件或某个世界的数据包中有它，否则是模板的；`minecraft:empty` 表示什么也不掉），以及 `tool`，是否只有用合适的工具才掉落；`push`，活塞对它的作用：`push_pull`、`push`、`popped`、`immoveable` 或 `ignore_entity`；`bounce`，它把下落弹回多少，0 到 1；`replaceable`、`random_ticks`；`solid`，它是否阻挡移动，使雨停在它上面，生物也把它算作一列的顶部（默认取决于它是否有 `collision`）；`suffocates`，头在其中的人是否会窒息，`burns`，熔岩是否会引燃它，以及 `map_color`，它在地图上的颜色编号（各自默认同模板）；`skylight`，天空光是否完整穿过它，`occludes`、`shape_occludes` 和 `occlusion`（它遮住的面，按方向顺序的位），决定它如何遮挡光和相邻方块（默认同模板）；`fluid`，其中的流体，以及 `fluid_level`，0 为源，1 到 7 依次减少，8 为下落的；`air`；`fall_damage`，落在它上面时还剩多少摔落伤害，0 到 1；`landing_particles`，落在它上面的东西是否扬起它的尘土（默认 true）；`friction`，它有多滑；`passes_power`，在它是 `conductor` 时，是否传递周围的信号（默认 true）；`wire`，红石线从哪些侧面与它相连，值为 1 左移从红石线到它的方向（0 下、1 上、2 北、3 南、4 西、5 东），64 表示高一格或低一格的红石线；`pathfindable`，生物的寻路能否穿过它；`picked`，选取它时得到的物品；`absorbs`，击中它就消失且不产生其他效果的投掷物类型，例如 `minecraft:egg`；`no_flow`，它上方的流体不沿其流动的轴，`x` 或 `z`，或用三个 -1 到 1 的步数指向另一个方块，采用那个方块的 `no_flow`；`plain_rail`，它是否是只做所有铁轨都做的事的铁轨，不管它的模板还做什么；`door`，对生物、风弹和梯子来说它是 `wooden` 门、`iron` 门还是 `trapdoor`，它们依据它的 `open`、`half`、`facing` 和 `powered` 判断，并通过它的 `open` 回调让插件打开它；`collision_for`，一个复合标签，给出它对 `player`、`item` 和 `minecart` 不同的碰撞形状；`scaffold`，它的碰撞是否像脚手架那样只对在它上方且不在下降的东西有效，潜行时可以爬下去；`counts_as`，它的方块实体保存数据中的一个键，其中的方块状态（`{id, properties}`）在以下方面代替它：有多滑、多硬、声音和爆炸抗性如何，用什么挖掘，如何缓冲摔落，Boss 能破坏什么，以及它是否增强附魔台；`turned`、`left_right` 和 `front_back`，结构旋转或镜像它时[它的状态会变成什么](#blocks-that-turn)；`own_shape`，插件是否用 `live_block_boxes` 给个别方块设置自己的盒子（默认 false），在 `collision` 为空时这些盒子只是轮廓；`weathers`，它像铜一样随机锈蚀成的方块，`age`，锈蚀程度，0 到 3，以及 `waxed`，用蜜脾涂蜡后变成的方块；`block_entity`，以及 `has_block_entity`，没有方块实体的状态为 false；`container`，漏斗、投掷器和合成器能否向它放入和取出物品堆，由其插件的 live 实例对 `container_read` 的应答决定；`item`，它对应的物品，玩家选取它时得到此物品，它的台阶也用此物品叠成双层（默认是第一个以它为 `block` 的自定义物品；没有则没有物品）；以及其状态。 |
| `REGISTRY_ITEM` | `max_stack`，1 到 99（默认 64）；`components`，每个物品堆叠默认带有的数据组件；`block`，插件自己没有接管使用时它放置的方块，按该方块的 `template` 的规则：台阶叠成双层，楼梯会转向，墙会连接，门会有上半部分；`base`，原版客户端看到的代替它的原版物品；`creative`，创造模式玩家能否制造它（默认 true）；`use_duration`，使用一次持续多少刻，至少为 1（默认由其组件决定）；`crafting_remainder`，在合成、酿造或作为燃料时每个留下的物品；`can_fit_inside_container`，能否放入潜影盒之类的容器物品，其方块为潜影盒时默认为 false，否则为 true；`swings`，为 false 时，拿着它的玩家手臂不挥动；`breaks_blocks`，为 false 时，玩家主手拿着它不会破坏方块；`callbacks`，由 `use_tick`、`finish`、`release`、`stacked_on`、`stacked_on_me` 和 `dispense` 组成的列表。 |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`、`persistent`、`synced`；`predicate`，随它提供的物品谓词，供命令和数据包使用：`id`，它在 `minecraft:data_component_predicate_type` 中的名称，`field`，编解码器记录中与给定值比较的字段，以及 `default`，物品堆没有该组件时此字段的值。 |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`，它可以所在的方块；`ticks`；`sync`，是否将更改发送给该区块的玩家。 |
| `REGISTRY_ENTITY_TYPE` | `mob`，[使其成为生物](entities.md#mobs)； `template`, 向不认识自定义类型的客户端显示的原版类型; `width` 和 `height`，均为有限且不小于 0 的值（可以像原版的 `marker` 一样为 0×0），以及 `eye_height`；`category`；以区块为单位的 `tracking_range` 和以游戏刻为单位的 `update_interval`；`fire_immune`、`summonable`；`sync_velocity`，其运动变化时是否发送（默认 true）；`no_gravity`；`no_physics`，插件移动它时是否穿过方块；`held`，`[x, y, z]`，它骑乘的东西托住它的位置，从它的脚部算起；`saved`，它是否随区块保存，连同骑乘它的东西（默认 true）；`solo_rider`，独自骑乘它的玩家离开时是否像骑马一样把它带走，而不是留在区块里（默认 true）；`attached`，它是否像画一样挂在方块上：活塞、潜影贝或其他移动或推动它的东西会以 `minecraft:generic_kill` 调用它的 `hurt`，而不是移动它，并且不破坏方块的爆炸或来自水中之物的爆炸不会波及它（默认 false）；`pickable`，箭等弹射物、鱼钩和长矛是否会按它的碰撞箱击中它，并在造成伤害时调用它的 `hurt`（默认 false）；`ignore_rider_moves`，是否忽略骑乘它的玩家的客户端所报告的它的位置，用于位置由插件决定、而每个客户端自行移动的载具：不设置时，偏差超过一格的位置会记入日志，并把正确位置发回客户端；设置后，与服务器不同的位置只算作玩家有活动，用于闲置超时的计时（默认 false）；`pick_item`，玩家用鼠标中键选取它时得到的物品；`data`，其自己的同步数据槽。 |
| `REGISTRY_FLUID` | `block`，它的流体方块，其 `level` 属性表示有多少流体，0 为源，1 到 7 依次减少，8 为下落的（没有该属性则不流动）；`bucket`，它的桶，玩家和发射器可以倒空和装满；`tick_rate`，两步之间的刻数（默认 5）；`spread`，它在平地上流多远，1 到 8（默认 4；原版规则没有 4 到 6 这几种距离，因此结果为 3；水为 7）；`slope_distance`，它在多远范围内寻找向下的路，1 到 8（默认 4）；`source_conversion`，两个源是否生成第三个（默认 true）；`turns_lava`，两个方块状态，例如 `minecraft:oak_log[axis=x]`，分别是它旁边的熔岩源和流动熔岩变成的状态；`physics`，其中的东西如何运动：`none`，如同在空气中（默认），`water`，像在水中一样游泳、漂浮和溺水，或 `lava`，像在浅层熔岩中一样减速但不会着火，且物品会下沉；`translation_key`，客户端用来翻译其名称的键（默认为其方块的 `block.<namespace>.<path>`）；以及 `fall_distance`，每次在其中移动后剩余的下落距离比例，0 到 1（`water` 默认 0，`lava` 默认 0.5，`none` 默认 1）。只有当它的方块位于方块标签 `minecraft:washed_away_by_fluids` 中时，其他流体才会流入它的位置，水和熔岩就是如此；该标签由插件的数据包添加。所有插件合计最多 29 种流体。 |
| `REGISTRY_MENU` | `slots`、`screen`。 |
| `REGISTRY_PARTICLE_TYPE` | `always_show`、`codec`。 |
| `REGISTRY_GAME_EVENT` | 可选的 `notification` 仅含两个整数，`radius` 为 0 到 128，`frequency` 为 0 到 15。指定这些设置时，完整 ID 最多为 256 字节。 |
| `REGISTRY_SOUND_EVENT` | `range`，能听到它的固定距离。 |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`。 |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`；`fallback`，一个原版参数类型（默认 `brigadier:string`）。 |
| `REGISTRY_MOB_EFFECT` | `category`，`beneficial`、`harmful` 或 `neutral`；`color`，`0xRRGGBB`；`instant`。`modifiers` 列出效果持续期间的改动，每项的 `attribute` 是原版属性，同一属性只能出现一次，`amount` 是每级的数值，`operation` 为 `add_value`（默认）、`add_multiplied_base` 或 `add_multiplied_total`。其他作用由插件自行实现。玩家和生物保存后仍保留该效果，`/effect` 可按 ID 给予。只有重映射包含它时，客户端才会得知。 |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`，它在客户端 `map_decorations` 图集中的精灵图（默认是它自己的 ID）；`show_on_item_frame`，是否绘制在物品展示框里的地图上（默认 false）；`track_count`，是否计入 256 个标记的上限，超过后地图不再接受旗帜（默认 false）。用 [`live_map_mark`](live-instance.md#marks-on-maps) 把它的标记放到地图上。没有它的客户端不会收到这些标记。 |

条目没有的键取默认值，宿主不认识的键会被保留。方块和实体类型还接受 `callbacks`，即插件为它们处理的方法，见下文。生物群系、维度类型和伤害类型的定义会原样保留，其内容与数据包中的条目相同。请写全原版文件中客户端会读取的所有键，否则客户端无法加入。宿主使用与数据包相同的编解码器检查[魔咒](#enchantments)。

插件的伤害类型排在所选数据包的伤害类型之后。数据包可在 `data/minecraft/tags/damage_type/is_freezing.json` 中加入 `frost:chill`。从第一次命中起，战斗就会使用该标签和已注册的定义。数据包和插件不能同时定义同一种伤害类型。

堆叠物品或检查物品是否精确匹配时，服务器会比较插件数据组件中存储的 NBT 值。例如，插件可以将 `color` 字段中的 `"red"` 和 `"#FF5555"` 视为两个不同的值。在原版的 `minecraft:custom_name` 中，两者仍表示相同的文字颜色。

定义中有 `container` 的方块，也只有当定义中还有 `container_shared: 1b` 时，另一个插件的 live 实例才能访问；没有它，这些调用得到 `not_found`，也不会询问该方块的实例，而漏斗、投掷器和合成器仍能访问。

定义中带有 `storage: 1b` 的方块允许其他插件的实例通过 `live_storage_read` 和 `live_storage_move` 访问其资源存储，并用 `StorageKind` 指定物品、流体或能量。方块的实例应答 `storage_read` 和 `storage_move`；对不支持的类型不返回内容。没有 `storage` 时，这些调用返回 `not_found`，并且不会询问方块的实例。基于槽位的 `container` 接口仍然单独存在，用于漏斗和物品栏。调用方插件可以使用 [`calcite.transfer`](live-instance.md#containers-and-stacks) 中带类型的存储。

物品的定义也可以带有 `storage: 1b`。这样其他插件的实例就能通过 `live_item_storage_read` 和 `live_item_storage_move` 读取并改变它所含的内容。参见 [live 实例](live-instance.md#containers-and-stacks)。

### 生物群系与维度类型 {#biomes-and-dimension-types}

世界对待插件的 `REGISTRY_BIOME` 和 `REGISTRY_DIMENSION_TYPE` 条目与对待原版条目相同。[`world_create`](worlds-and-blocks.md) 接受插件的维度类型。区段写入、编辑、世界生成提供者、`/fillbiome` 和 `/locate biome` 都接受插件的生物群系，它们按名称随区块保存。

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` 和 `height` 必须是 16 的倍数，且世界必须位于 -2032 与 2032 之间，否则世界不会打开。
- 原版生成器不会放置插件的生物群系。由插件自己将其放入世界。
- 没有该插件时，以其生物群系保存的区块在该处为 `minecraft:plains`。
- 不要在数据包的标签中引用它们。标签先于这些条目加载，因此服务器将无法启动。

### 会旋转的方块 {#blocks-that-turn}

通过 `/place`、结构方块、拼图方块或世界生成以旋转或镜像方式放置的结构，以及 `blocks_transform`，都会旋转和镜像原版方块的状态。插件的方块保持原样，除非其定义说明它的每个状态会变成哪一个：

| 键 | 用于 |
| --- | --- |
| `turned` | 顺时针转四分之一圈后。半圈是两次，逆时针四分之一圈是三次。 |
| `left_right` | 左右镜像后：南北互换。 |
| `front_back` | 前后镜像后：东西互换。 |

每个都是整数数组，方块的每个状态对应一个数字，按 `block_states_register` 给出的顺序，第一个为 0。一个依次朝向 `north`、`east`、`south` 或 `west` 的方块：

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

长度不同的列表，或含有不属于该方块状态的数字的列表，会以 `bad_argument` 拒绝：定义中有 `properties` 时由 `registry_register` 拒绝，否则由 `block_states_register` 拒绝。从未获得状态的方块不会旋转。

## 魔咒 {#enchantments}

获得 `registries` 权限后，可在加载时注册 `Enchantment`，也可把数据包字段编码为 NBT 并传给 `registry_register(REGISTRY_ENCHANTMENT, ...)`。服务器会执行 `effects` 中支持的原版效果。要施加自定义状态效果，请使用插件的事件处理器。本例还用 `events` 和 `world_write` 在每次尝试攻击时按魔咒等级每级奖励 1 点经验，即使目标没有受到伤害。

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

手持剑试试 `/enchant @s runes:edge 2`。`level_on` 读取生效的等级，`stored_in` 读取存储的等级，`book` 创建附魔书。`Levels.of` 为 `ItemEdit` 选择对应组件。`Levels.set` 以 0 移除魔咒，以 1 至 255 直接设置等级，忽略通常的上限和冲突。构建物品堆叠前调用 `Levels.put`。

加载完成后，用 `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) 检查物品类型。此函数位于 `calcite.enchantments` 模块中。加上 `primary: true` 可检查物品是否属于首选。按等级选择附魔时，普通书（`minecraft:book`）会跳过这项检查。`conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) 检查双方的排斥关系，相同的附魔也算冲突。用 `levels.conflicts(ctx, id)` 检查生效或存储的等级。即使已发现冲突，遇到不存在的名称仍会报错。

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) 返回独立的 `List`，其中按选取顺序列出花费 20 级、种子为 42 时选中的每一对（完整附魔 ID、等级）。它使用物品堆叠的 `enchantable` 值和 `minecraft:in_enchanting_table`。传入 `tag: ""` 可从所有附魔中选择。标签不存在时会报错。如果没有符合条件的附魔，列表为空。对于普通书，选中的等级是可供存储的候选等级。合并前请另行检查现有等级。预览不会改变物品、物品栏、经验或玩家的种子。预览显示的是附魔台执行最后几步之前的结果。如果为普通书选中了多个附魔，附魔台会随机移除其中一个。如果还有附魔，就会抽取一条提示。

原版客户端在配置时收到条目。要在附魔台提供此魔咒，请用数据包将其 ID 加入 `#minecraft:in_enchanting_table`。重启后请沿用原 ID。如果数据包中的 ID 与之重复，加载就会停止。重载时也不能移除魔咒。

魔咒可以引用插件稍后才会注册的物品、方块、实体类型、声音和状态效果。服务器会从发给原版客户端的副本中略去客户端无法读取的效果。如果数据包加载后仍找不到引用的内容，Calcite 会发出警告并跳过受影响的部分。从 API 1.56 起，若定义无效并返回 `bad_argument`，请查看 `last_error`。旧版插件（包括使用 1.0 的插件）仍可传入零字节数据或任意 NBT 复合标签。Calcite 会保留能读取的字段，其余字段填入默认值，并为每个受影响的定义发出一次警告。

若启动时缺少插件或数据包，已知物品会把有效的自定义魔咒等级保存在物品堆叠根部的 `calcite:inactive_enchantments` 字段中，与 `custom_data` 分开。定义恢复后，服务器读取已保存的物品或收到插件仓库归还的物品堆叠时，会通过常规编解码器恢复这些等级。显式移除组件的操作优先。若未移除组件，当前等级优先于同一 ID 的已保存等级。

从 API 1.56 起，`ItemEdit` 和 `inventory_set` 可以在复制物品堆叠时保留这个字段。新建的堆叠不含该字段。对于使用旧版 API 的插件，Calcite 会在读取物品栏时和事件的物品字段中隐藏它。若插件在同一次调用中读取堆叠并把匹配的修改写回原槽位，Calcite 可以保留等级。复制到其他槽位可能导致等级丢失。移除物品类型或降级服务器前请备份。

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
| 方块的 `remove` | 其他方块占据它的位置时。 | 空。 |
| 方块的 `shape` | 在模板的处理之后，相邻方块改变形状时。 | 空。 |
| 方块的 `inside` | 实体的碰撞箱位于方块的空间内时，每刻一次。 | 空。 |
| 方块的 `land` | 实体站在它上面时，每移动一次。 | 空。 |
| 方块的 `step_on` | 实体在它上面着地的每一刻。 | 空。 |
| 方块的 `fall_on` | 实体从高处落到它上面时，在摔落伤害到实体（矿车则是其乘客）之前。 | 1 表示不造成伤害；或为空，此时由方块的 `fall_damage` 或它的 `counts_as` 所指的方块决定。对下落的方块或爆炸的 TNT 矿车没有影响。 |
| 方块的 `projectile` | 弹射物击中它时。 | 空。 |
| 方块的 `minecart` | 它是铁轨，矿车经过它时。 | 空。 |
| 方块的 `neighbor_changed_entity` | 比较器从旁边方块读到的内容变化时，例如容器中的物品堆。 | 空。 |
| 方块的 `before_break` | 玩家破坏它之前，创造模式下也一样。方块及其方块实体仍在。 | 1 表示保留方块；或为空。 |
| 方块的 `pick` | 玩家选取它时，代替它的 `picked` 物品。 | 选取得到的物品堆，前面是其长度（小端序 `u32`）；为空则没有。 |
| 方块的 `drops` | 代替它的战利品表，在掉落之前。玩家破坏它时，方块及其方块实体仍在。 | 要掉落的物品堆，每个前面是其长度（小端序 `u32`）。 |
| 物品的 `use_tick` | 玩家持续使用它的每一刻。 | 空。 |
| 物品的 `finish` | 使用持续满其全部刻数时。 | 插件已完成其效果时为 1；为空则按其 `minecraft:consumable` 消耗它。 |
| 物品的 `release` | 玩家在那之前松开它时。 | 产生了效果时为 1；或为空。 |
| 物品的 `stacked_on` | 玩家用光标拿着它点击一个槽位时。创造模式玩家在自己物品栏中的点击发生在客户端。 | 依次为槽位和光标改为持有的内容，每个物品堆前面是其长度（小端序 `u32`）；为空则执行点击本身的效果。 |
| 物品的 `stacked_on_me` | 玩家点击它所在的槽位，且光标上的物品堆没有接管点击时。 | 同 `stacked_on`。 |

延迟是 1 到 72000 刻的小端序 `u32`，到时如果方块仍是同一状态，它会再受到一次刻。其他任何应答都会使调用失败，而失败的调用不会改变任何东西。

这些调用在刻线程上、在方块或实体所在的区域内、使用刻预算运行，并可以用 `block_get`、`blocks_read` 和 `world_top_y` 读取该区域的方块，用 `block_set` 和 `blocks_write` 设置方块，并对其中的实体使用[实体调用](entities.md#calls)。它们设置的内容会排在已在等待的调用之后。`use`、`before_break`、`break`、`interact`，以及玩家摔落和挖掘时的 `fall_on` 和 `drops`，在玩家操作时运行。实体在自己的刻中对方块做的事，即 `inside`、`land`、`step_on`、`fall_on` 和 `minecart`，在其世界的实体都执行完刻之后，按它们执行的顺序调用。方块的其他回调会进入其所在维度的队列，在引起它们的步骤（例如一个计划刻或玩家的一个数据包）结束时按到来的顺序调用，它们引起的调用则排在它们之后。超过 512 次调用的连锁会在那里停止，服务器会在日志中记录跳过的内容。

在具有 `live` 能力的插件中，这些调用会进入其 [live 实例](live-instance.md#what-a-change-sets-off)，可以使用 `live_*` 函数，并且不占用刻预算。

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
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

自定义方块通过 `block_entity` 指定方块实体类型。若该类型设置了 `ticks: 1b`，每当该实体可以进行刻更新时，服务器就按方块实体的顺序回调注册它的插件。目标是该类型的条目句柄；输入为 `BLOCK_CALLBACK_TICK`，其后是 `BlockTickCall`，响应必须为空。使用 `block_entity_nbt_read` 和 `block_entity_nbt_merge` 读写其保存数据。启用 `sync: 1b`（默认值）时，变更数据和区块初始数据会发送给具有该类型重映射或原版显示的客户端。

## 硫磺怪原型 {#sulfur-cube-archetypes}

使用 `calcite.sulfur` 描述硫磺怪吞下方块后产生的效果。将 `cube_file` 返回的 JSON 写入同时返回的数据包路径。`Archetype.read` 直接接受 JSON。`Archetype.live` 通过 `live` 从已选数据包中优先级最高的包读取文件，如果找不到文件，则返回 `not_found`。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

传给 `Items.Tag` 的标签名不带开头的 `#`。硫磺怪可以吞下哪些物品由单独的物品标签 `#minecraft:sulfur_cube_swallowable` 决定。同一物品可以匹配多个原型。

`ExplosionSettings.fuse` 表示引信时长，单位为游戏刻，值必须为正整数。`SoundSettings.push_sound_cooldown` 的单位是秒。使用 `DamageAmount` 设置固定的接触伤害，或选择均匀分布、限定上下界的正态分布或梯形分布。`location_based_effects` 保留每种效果及其可选条件的 JSON。服务器会在加载数据包时检查其内容和注册表引用。

## 伤害类型 {#damage-types}

使用 `calcite.damage_types` 制作数据包。将 `frost_file` 返回的 JSON 保存到它返回的路径 `data/bells/damage_type/frost.json`。服务器加载数据包后，即可将 `bells:frost` 传给 `live_entity_hurt`。`message_id` 是死亡消息翻译键的后缀。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` 读取 JSON，`DamageType.live` 读取选中的数据包文件。两者都不会修改注册表。`exhaustion` 必须是 `f32` 可表示的有限数。当 `effects` 和 `death_message_type` 分别取默认值 `hurt` 和 `default` 时，`DamageType.json` 会省略对应的字段。伤害类型标签应单独保存到其他文件中。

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

**兼容的修改。** 启用 `reconfigure` 后，原插件可以在 `on_load` 中重新声明物品并更改 `swings` 和 `breaks_blocks` 标志。还可以添加、更改或移除以下 `minecraft` 默认组件（`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`），以及更改 `use_cooldown` 的时长。冷却组必须保持不变。其余所有字段都必须与原来一致，包括基础物品、堆叠上限、回调和插件数据。

已有物品堆会使用新的默认值，但物品堆自身覆盖或移除的组件除外。例如，更改 `item_model` 会更新玩家手中已有的魔杖，但不会影响自带模型的魔杖。如果默认值无效或工作线程切换失败，旧定义会继续生效。

**替换物品。** 启用 `reconfigure` 后，在新定义中将 `ItemType.reloadable` 设为 `true`，或声明 `reloadable:1b`。必须由原插件使用原名称进行声明，且新旧定义都需要以原版物品为基础。基础物品、堆叠上限、组件和回调都可以修改，数字 ID 保持不变。有耐久度的物品须将 `max_stack` 设为 1。降低上限后，已有的超大物品堆会保留到拆分为止。先声明物品，再声明使用它的配方。

**停用物品。** 重载时省略允许重载的物品，或只声明 `{retired:1b}`。名称和 ID 仍会保留。旧物品堆显示为屏障，物品不再触发回调，也无法通过注册表查到。只要存档中还有该物品，每次启动服务器时都要调用 `calcite.item_types.retire_item(ctx, name)`。要恢复这些物品堆，用原名称和 `reloadable:1b` 重新声明即可。

除非插件拥有 `modded_clients` 权限，服务器会拒绝没有 `base` 的物品，因为只有装有添加该物品的模组的客户端才能显示它。

`components` 中带有 `enchantable` 的物品可以附上其 `base` 能附上的附魔：在附魔台和铁砧中、用 `/enchant` 以及来自战利品时都一样。使用 `base: "minecraft:mace"` 和 `enchantable: {value: 15}` 时，它可以附上 `minecraft:density`，但不能附上 `minecraft:sharpness`。数据包改变基础物品能附上的附魔时，该物品也随之改变。没有 `enchantable` 的物品，例如外观像剑的菜单按钮，不会因基础物品而附上任何附魔。如果附魔的 `supported_items` 列出了某个物品或包含它的标签，则无论其基础物品是什么，都可以附在它上面。只有 `minecraft:mace` 能使出重锤的猛击，因此增强猛击的致密在只是外观像重锤的物品上不起作用。只有带物品标签 `minecraft:swords` 的物品才能横扫，所以横扫之刃也只对这些物品有效。

带有 `max_damage` 且 `max_stack` 为 1 的物品与原版一样，`damage` 从 0 开始，除非其 `components` 给出其他值。因此它会磨损并最终损坏，两个可以在铁砧、砂轮或合成格中合并，耐久和经验修补附魔也对它有效。它因什么而磨损取决于自己的 `components`，而不是基础物品的：带有 `weapon` 时，每次攻击都会磨损。如果它永远不应磨损，请加上 `unbreakable: {}`。

无论发射器如何处理 `base`，它都会把插件的物品掷出，除非其 `components` 给出 `dispense_behavior`。

如果 `bucket` 指定的物品尚未注册或已停用，玩家和发射器都无法用桶取走流体源。恢复该物品后，玩家又能倒出先前装进桶里的流体了。

与原版一样，创造模式下 `custom_data` 由客户端写入，因此创造模式玩家可以给基础物品的堆叠加上标记，制造任意自定义物品的堆叠。服务器会把它变回自定义物品，但不带插件自己的组件，因为这些组件从不发送给客户端。`creative` 为 false（默认 true）的物品不能这样制造。服务器会忽略将放入它的创造模式槽位操作，在创造模式下也不能移动或移除该物品或装有它的堆叠：服务器会把该槽位重新发给客户端。

`custom_data` 中的 `"calcite:item"` 归服务器所有：`registry_register` 拒绝组件中设置了它的物品定义，`item_make` 拒绝设置了它的组件。

## 纹样和画作 {#patterns-and-paintings}

使用 `calcite.artwork` 准备数据包条目。打包前，将 `gallery_file` 返回的 JSON 写入 `data/gallery/painting_variant/dawn.json`。纹理由资源包提供。画作的宽和高都在 1 到 16 个方块之间。标题和作者均可省略。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| 数据包文件夹 | 生成 JSON | 读取 JSON | 通过 `live` 读取 |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

实时调用会从已选数据包中优先级最高的包读取文件。如果找不到文件，则返回 `not_found`。盔甲纹饰的描述、画作标题和作者名会保留文本样式。省略 `decal` 时，其值为 false。

在 `ItemEdit` 中，`ArmorTrim.set` 和 `ArmorTrim.read` 支持按名称引用条目，也支持内联定义。`set_banner_layers` 和 `banner_layers` 同样支持这两种方式。内联纹饰描述使用 `Tag`。使用 `TrimMaterialRef.set` 设置锻造材料。`set_painting` 和 `set_pottery_pattern` 接受注册表键。调用 `build` 可检查引用。

### 已放置的旗帜和饰纹陶罐 {#placed-banners-and-decorated-pots}

可以读取所在区域内已加载的方块，也可以在服务器作用域中使用 `whole_world`。请先读取，再将同一方块的更改加入队列。`PlacedBanner.read` 从方块状态获取底色，保留名称的文本样式和图案层的顺序。`DecoratedPot.read` 无需打开陶罐即可获取快照。两者都可以通过 `decode(ctx, state, bytes)` 读取已保存的数据。

`back`、`left`、`right` 和 `front` 以陶罐的朝向为准。每一面都可以有一个 `ItemEdit` 模板。未指定的面与明确指定砖的面有区别。使用 `pot_decorations(ctx, item)` 可以从物品读取相同的四个面。装饰会保留未激活的附魔。各面的模板和陶罐内的物品堆都会保留 1 到 99 之间的已存数量，即使当前堆叠上限更低。写入前，请用 `build(ctx)` 验证每个物品堆。

`PotContents.Empty`、`PotContents.Item` 和 `PotContents.Loot` 分别表示空罐、已存放的物品堆和待生成战利品的战利品表及其种子。读取器会将 `LootTableSeed` 的数值向下取整，缺省时使用 0。没有 `LootTable` 时会忽略种子。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## 配方 {#recipes}

`recipe_register(name, definition)` 在插件加载时添加一个配方。`definition` 是 JSON 文本，形式与数据包中的配方相同，并带有完整的 `type`。它需要 `registries`。

从 API 1.107 起，有序或无序合成配方的一个槽位可以单独使用 `"#minecraft:planks"` 这样的标签。列表和组件检查仍然使用物品 ID。服务器构建配方表时，会根据所选数据包解析标签。如果标签缺失或为空，服务器会跳过整条配方，并写入日志。标签也可以包含插件的物品。重新加载数据包可能改变可选物品，也可能让已跳过的配方重新生效。

为模组客户端同步配方的插件可以在配方表就绪后调用 `recipe_stream`，并传入客户端声明支持的序列化器 ID。该调用使用原版网络编解码器编码当前启用的配方，包括兼容的插件声明。发送时机和通道由插件决定。 使用原版配方持有者格式时，调用 `recipe_holders_stream`。

注册合成序列化器后，通过 recipe_register 声明自定义配方及 calcite:example 示例。直接从数据包加载的自定义配方仅保留类型，因此示例须通过此 API 声明。

自定义合成序列化器可以在配方 JSON 中添加有限的 展示示例，例如 `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`。外层 `type` 仍指定以 `crafting: 1b` 注册的插件序列化器，服务器继续使用原有的实时匹配逻辑。同步时会验证示例，以原配方 ID 使用标准有序或无序合成序列化器发送。作者必须确保示例与实际合成行为一致。缺少或无效的示例以及带有组件条件的材料会被省略。`player_only` 声明会同步，因为玩家能够合成。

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

使用 `calcite.ingredients` 中的 `GridIngredient` 和 `IngredientPart` 可以构造有序配方中 `key` 的一个值或 `ingredients` 中的一个条目。对 `GridIngredient.Item("flint")` 或 `GridIngredient.Choices(set)` 调用 `.json()`。集合应为非空的物品 `RegistrySet`，或由 `RegistrySet.tag` 得到的物品标签。空气会返回 `bad_argument`。在 API 1.107 之前的服务器上，标签也会如此。

使用 `std.json` 中的 `Json` 时，`try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` 要求使用名为 Notes 的书。还可检查 `ItemName`、`Lore`、`ItemModel`、`CustomModelData`、`PotionContents` 和 `PotionDurationScale`。每项条件最多指定一次。列出的每个组件都按实际生效的值匹配，包括默认值。允许存在其他组件。`recipe_register` 会检查完整配方。

`calcite.recipes` 提供四个可选的配方工具。每个工具的 `.json()` 方法都返回 `Json`。在加载时调用 `.register(ctx)`，通过 `recipe_register` 注册配方。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` 使用 `Cooker` 指定设备（`Furnace`、`BlastFurnace`、`Smoker` 或 `Campfire`）。`ticks` 的范围是 1 到 32767，`experience` 的范围是 0 到 32767。营火配方的经验值必须为零。

`CraftingRecipe` 可配合 `CraftingGrid.Shaped(rows, keys)`、`Shapeless(ingredients)` 或 `Transmute(input, material, count)` 使用。在有序和无序配方中，`GridIngredient` 可以匹配物品标签或检查组件。

切石机使用 `StonecuttingRecipe`。`SmithingRecipe` 接受 `SmithingResult.Transform(RecipeResult)` 或 `SmithingResult.Trim(pattern)`。纹饰配方必须提供 `template`、`base` 和 `addition` 三组输入。烹饪、切石、锻造和转化配方的原料都要用非空的 Minecraft 原版物品名称列表，不能用标签。

`RecipeResult` 包含 `item`、`count` 和可选的 `components`。组件用 `IngredientPart` 值指定。服务器仍会检查注册表条目、归属、堆叠上限、图案和配方大小。`Transmute` 的 `count` 是材料格的数量，范围是 1 到 8。它的产物数量必须为 1，且不能带组件；输入、材料和产物不能有相同的物品。`SmithingResult.Transform` 的产物数量也必须为 1。同一个列表中不能重复写同一个物品。

数据包中的同名配方优先。默认情况下，插件重载时必须声明与之前相同的配方。

设置 `plugin-reload-registry-policy=reconfigure` 后，请在 `on_load` 中声明完整的配方列表。要修改配方，请保留原名。要新增配方，请使用新名称。要删除配方，请省略该配方。重载成功后，插件顺序保持不变，服务器会更新配方书和已打开的合成界面中的结果预览。如果服务器拒绝重载，原有配方会继续生效。

定义无法读取或超过 8192 字节，或者名称超过 256 字节或位于其他命名空间时，返回 `bad_argument`；名称已被使用时返回 `conflict`；插件的配方超过 256 个，或所有插件的配方合计超过 1024 个时，返回 `budget_exceeded`；加载之后调用返回 `wrong_phase`。

## 更改原版配方 {#changing-vanilla-recipes}

插件的[数据包](#in-a-data-pack)无需任何代码就能更改或移除原版配方。要更改配方，请在相同路径放一个文件。例如，`data/minecraft/recipe/torch.json` 会替换火把的配方，玩家解锁它的方式不变。

要移除配方，请在 `data/` 旁边的 `pack.mcmeta` 中加入 `filter`，并把解锁该配方的进度一起隐藏。该进度引用了这个配方，如果有进度引用了不存在的配方，服务器就无法启动。

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` 和 `path` 是正则表达式，可以匹配文本的任意部分，因此要用 `^` 和 `$` 避免隐藏其他文件。过滤器会隐藏在插件数据包之前加载的所有数据包中匹配的文件。使用 `below_world` 时，世界的数据包在它之后加载，因此服主可以用数据包恢复该配方。只有插件带有 `data/` 文件夹时，服务器才会读取 `pack.mcmeta`。

## 战利品表 {#loot-tables}

`loot_table_add(table, definition, flags)` 在插件加载时向战利品表添加随机池。该表可以来自原版、数据包或插件自身。需要 `registries` 和 API 1.157。

`definition` 是只包含 `pools` 的 JSON 文本，写法与数据包的战利品表相同。这些随机池在表自身的随机池之后抽取，顺序为插件的加载顺序。服务器在启动时和每次 `/reload` 加载数据包时添加它们，因此抽取战利品时不会运行插件代码。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

`flags` 为 0 时，由世界的数据包提供的表保持该数据包中的原样。传入 `LOOT_ADD_DATA_PACKS` 则也向这些表添加。

对于无法使用的添加项，服务器会将其略过，并在日志中记录原因和插件名称：表不存在、随机池无法读取，或引用了不存在的内容。如果某个插件的随机池会导致数据包无法加载（例如表包含自身），则略过该插件的所有添加项。

默认情况下，插件重载时必须按相同顺序声明相同的添加项。设置 `plugin-reload-registry-policy=reconfigure` 后，新列表会替换旧列表，战利品表在下一次 `/reload` 时更新。

有添加项的服务器不使用启动缓存，因此启动时间更长。如果一长串表中每个表都多次引用下一个表，加载可能会非常慢。会使表超过 512 层的随机池会被忽略。已停用插件的随机池在下一次 `/reload` 后消失。

如果表不是有效 ID 或超过 256 字节、定义超过 8192 字节或包含非空 `pools` 列表以外的内容，或使用了其他标志，则返回 `bad_argument`。单个插件超过 256 项或所有插件合计超过 1024 项时返回 `budget_exceeded`，加载结束后调用返回 `wrong_phase`。

## 乐器和唱片机曲目 {#instruments-and-jukebox-songs}

用 `calcite.sounds` 构建数据包的 JSON。打包前，将 `song_file()` 的结果保存为 `data/bells/jukebox_song/chime.json`。对于乐器，将 `Instrument<Json>` 传给 `Instrument.json`，并将结果保存为 `data/bells/instrument/chime.json`。时长以秒为单位。具备 `registries` 权限时，可在加载期间用 `register_sound` 注册声音事件。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

具备 `live` 权限时，`JukeboxSong.live` 和 `Instrument.live` 会在包含该文件的已选数据包中，读取优先级最高的那个包里的文件。如果文件不存在，则返回 `not_found`。已有 JSON 可以用 `JukeboxSong.read` 或 `Instrument.read` 读取。在 `ItemEdit` 上，`set_song` 接受曲目键，`song_of` 读取实际生效的键。`InstrumentRef.set` 和 `InstrumentRef.read` 还支持直接在物品中定义的 `Instrument<Tag>`。构建物品时会检查引用。

## 方块音效集 {#block-sound-sets}

`BlockSoundSet` 可分别指定破坏方块、在方块上行走、放置方块、敲击方块和落在方块上时的音效。每个音效均可省略，也可以按名称引用或内联定义 `SoundEvent`。`volume`（0.00001 到 10）与 `pitch`（0.00001 到 2）的默认值均为 1。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

拥有 `live` 权限时，`BlockSoundSet.live` 会读取指定键对应的最高优先级文件。如果文件不存在，则返回 `not_found`。已有的 JSON 可以用 `BlockSoundSet.read` 读取。请将此示例的输出保存到数据包中的 `data/minecraft/block_sound_set/amethyst_block.json`。编辑定义不会改变运行中的世界。按键查找文件无法确定某个方块状态使用的音效集。

## 在数据包中 {#in-a-data-pack}

插件的 `data/` 以及其他任何数据包中的文件，都可以在配方、标签、战利品表、进度、魔咒和方块变换器中，用 ID 引用插件的方块、物品、组件、流体和实体类型。

插件的数据包在世界的数据包之后加载，因此它的文件优先。如果要让世界的数据包能像对待 Fabric 模组那样更改或移除插件自带的内容，请在 `plugins/<id>/` 中或 `.calcite` 插件包的根目录下，在其 `data/` 旁边放一个 `pack.mcmeta`，在 `pack` 旁边写上 `"calcite": {"below_world": true}`。这样该数据包就紧接在原版之后加载。

取决于插件配置的文件可以在插件加载时生成：`data_pack_file(path, contents)` 会在本次启动期间把文件加入插件的数据包，并优先于插件在同一路径自带的文件。请根据 `worldgen_config_offer` 返回的内容生成会改变世界生成的文件。那是世界保留的配置，因此即使之后有人修改设置，新区块也能与旧区块衔接。

世界会保留按名称为某个维度提供的配置，例如 `minecraft:overworld`，但不会保留为 `*` 提供的配置。此后，该插件就算作生成该维度的插件：如果缺少该插件，或者更新后的版本没有在 [`continues`](worldgen.md) 中列出旧版本，服务器就不会使用该世界启动。只有以原生方式运行的插件才能这样添加文件。如果插件自己的数据包中有链接，或者在插件要添加文件的位置有一个文件夹，日志会说明这一点，并忽略整个数据包。这时，保留了这种配置的世界也无法启动。

配方的 `type` 可以是插件注册的 `recipe_serializer`。服务器只检查文件是否为一个带有已知类型的对象。配方书不会显示该配方，但进度和配方标签可以引用它。插件在自己的 [live 实例](live-instance.md#data-packs)中用 `live_resource` 自行读取该文件。

服务器从不在熔炉或切石机中制作这样的配方。如果序列化器的定义中有 `crafting: 1b`，它会在工作台、玩家自己的合成格和合成器中制作，如同 Java 的 `CustomRecipe`。此时由插件的 live 实例在 live 调用 `craft` 中说明一个合成格会产出什么：

- 输入依次为合成格的宽和高（小端序 `u32`，不含内容四周的空行和空列）、配方的 ID，以及逐行排列的每个槽位的物品堆，数量均为 1。ID 和每个物品堆前面都有其长度（小端序 `u32`）。
- 应答是合成格产出的物品堆；不匹配则为空，然后轮到后面的配方。
- 每个槽位留下其物品的 `crafting_remainder`。

服务器会保留每个应答，只有在合成格不同、执行 `/reload` 之后或 live 实例重新启动之后才会再次询问，因此应答只能取决于输入。这些调用不带玩家，插件失败时什么也不产出。对于服务器尚未询问过的合成格，`live_craft` 会跳过这些配方。

在内存中保存状态并每刻运行的方块和实体，见 [live 实例](live-instance.md)。

## 插件自己的数据包 {#a-data-pack-of-its-own}

插件还可以在加载时创建数据包，其中可以包含数据包能有的任何内容：魔咒、伤害类型、标签、配方、战利品表等，命名空间不限。这是插件自带数据包之外的第二个数据包，用 `data_pack_put` 放入文件。原生插件和 WASM 插件都可以使用。而 `data_pack_file` 是把文件加入插件自带的数据包，只能在原生插件中使用。第二个数据包在世界的数据包和插件的 `data` 文件夹之后读取。`/datapack list` 将其显示为 `plugin/<id>/made`。每次加载插件时都会重新创建，因此它可以随插件的设置而变化。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

在标签中，其他数据包的内容会保留，除非文件中有 `"replace": true`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `data_pack_put(path, contents)` | 将文件放入数据包，或替换之前为该路径提供的文件。JSON 必须是有效的 JSON。服务器读取数据包时会检查其内容。 | 没有 `registries` 时返回 `missing_capability`。函数、结构、世界生成、试炼刷怪笼和函数标签可以执行命令，没有 `console` 时返回 `denied`。加载之后返回 `wrong_phase`。数据包不能有的路径、不是 JSON 的文本或过大的数据包返回 `bad_argument`，原因见 `last_error`。 |
| `data_pack_read(folder)` | 给出 `tags/item` 这类文件夹及其子文件夹中的 JSON 文件：一个 NBT 复合标签，每个文件的 ID 对应一个列表，依次为各数据包中的该文件，最低的数据包在前。其中包括 Minecraft 的数据包、世界的数据包，以及在此插件之前加载的插件的数据包。 | 没有 `registries` 时返回 `missing_capability`。加载之后返回 `wrong_phase`。数据包不能有的文件夹返回 `bad_argument`。 |

如果服务器启动时无法读取该数据包，服务器会记录原因，停用该插件，并在没有它的情况下启动。服务器运行期间，只有提供的文件相同时才能重新加载插件，否则需要重启。

参考文档（英文）：[registry](../../../../../docs/plugins/api/registry.md)。
