---
title: 命名空间 ID
description: 按名称（例如 minecraft:stone）查找方块、物品等内容，使插件在 Minecraft 的数字 ID 变化后仍能正常工作。
---

# 命名空间 ID

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

在加载时将命名空间 ID 解析为运行时句柄。这样，编译后的插件不会写死原版数字 ID，更新 Minecraft 后也不需要重新编译。

## id_resolve

在原版或插件的注册表中解析命名空间 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | 注册表。 |
| `name` | `str` | ID，例如 `minecraft:diamond_sword`。 |

结果： [`handle:registry_entry`](README.md#handles). 注册表条目。

## id_name

获取注册表条目的命名空间 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | 注册表条目。 |

结果： `str`. 命名空间 ID。

## id_in_tag

根据当前数据包的定义，判断注册表条目是否属于指定标签。此处没有标签表的注册表（战利品表和维度）返回 `unsupported`；注册表没有该标签时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | 注册表条目。 |
| `tag` | `str` | 标签，例如 `minecraft:logs`，不带 `#`。 |

是则返回 1，否则返回 0。

## block_state_resolve

解析以命令语法书写的方块状态。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `str` | 方块状态，例如 `minecraft:chest[facing=north]`。省略的属性取默认值。 |

结果： `u32`. 运行时方块状态 ID，仅在本次服务器运行期间有效。

## block_state_name

将方块状态写成包含方块及其所有属性的字符串。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |

结果： `str`. 方块状态，例如 `minecraft:chest[facing=north,type=single,waterlogged=false]`。

## game_event_info

读取范围和振动频率。已注册但没有通知设置的事件返回 `unsupported`。条目未知或来自其他注册表时返回 `bad_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | 游戏事件注册表中的条目。 |

结果： [`layout:GameEventInfo`](types.md#gameeventinfo). 事件的范围和频率。

## synced_entry_name

在同步的数据包注册表中查询一个名称。命名空间省略或为空时使用 `minecraft`。在插件加载期间或注册表绑定前返回 `wrong_phase`，ID 格式错误或过长时返回 `bad_argument`，条目不存在或注册表不在此范围内时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | `str` | 同步的注册表，例如 `minecraft:cat_variant`。 |
| `name` | `str` | 要查找的条目，例如 `black`。 |

结果： `str`. 完整的 ID，例如 `minecraft:black`。

## effect_info

读取效果定义及指定强度下的属性修饰符。未知条目返回 `bad_handle`。增幅等级超出 0 到 255 的范围时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | 内置或插件注册的 `mob_effect` 条目。 |
| `amplifier` | `i32` | 从零开始的增幅等级，范围为 0 到 255。 |

结果： `bytes`. NBT 复合标签，包含 `id` 和 `category`（字符串）、`color`（int）、`instant`（byte）以及 `modifiers` 列表。每个修饰符都是复合标签，包含 `id`、`attribute`、`operation`（字符串）和 `amount`（double）。没有修饰符时列表为空。效果还可能包含成对出现的 `particle`（字符串）和 `tinted`（byte），以及 `sound`（字符串）。后续版本可能会增加新键。

## potion_effects

按顺序读取基础药水的效果。未知条目返回 `bad_handle`。已注册的名称没有内置定义时返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | `potion` 条目。 |
| `scale` | `f32` | 持续时间倍率。设为 1 时保持原时长。负数、NaN 或无穷大将返回 `bad_argument`。设为 0 时，所有大于 0 的持续时间都会变为 1 刻。 |

结果： `bytes`. 包含 `effects` 列表的 NBT 复合标签。水的效果列表为空。每个效果都有 `id`。`duration`（单位为刻，-1 表示永久）或 `amplifier` 缺失时为 0，`ambient` 缺失时为 false，`show_particles` 缺失时为 true，`show_icon` 缺失时与 `show_particles` 相同。`amplifier` 是一个字节，应按无符号数读取，范围为 0 到 255。后续版本可能会增加新键。

## id_translation_key

方块、物品或实体类型名称的翻译键，例如 `block.minecraft.stone`。墙上的火把、告示牌、头颅和旗帜与立着的那种方块使用相同的键。物品的键取自 `item_name` 的默认值。插件条目的键位于插件的命名空间中，可由资源包翻译。物品名称为直接写出的文本时返回 `not_found`。其他注册表返回 `unsupported`。句柄未指向任何条目时返回 `bad_handle`。加载期间返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | 方块、物品或实体类型。 |

结果： `str`. 翻译键。

## registry_names

注册表中的 ID，包括数据包和插件添加的条目；也可以是其标签的 ID，以数据包当前的定义为准。服务器没有该注册表时返回 `not_found`。配方请使用 `recipe_names`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | `str` | 注册表，例如 `minecraft:enchantment` 或 `minecraft:worldgen/biome`。 |
| `tags` | `bool` | 是否改为返回其标签，不带 `#`。 |

结果： `bytes`. 一个 NBT 字符串列表，按注册表的顺序排列。

## tag_entries

标签中的条目，以数据包当前的定义为准。没有该注册表或标签时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | `str` | 该标签所属的注册表，例如 `minecraft:item`。 |
| `tag` | `str` | 标签，例如 `minecraft:logs`，不带 `#`。 |

结果： `bytes`. 一个 NBT 列表，按标签的顺序列出每个条目的 ID。

## registry_read

由数据包定义的注册表中的一个条目，例如魔咒、曲目或画。在服务器重启之前不会改变。没有该注册表或条目时返回 `not_found`；服务器只有其 ID 时返回 `unsupported`，例如游戏在代码中定义的物品，以及少数文件内容不是对象的条目，例如只是一个数字的密度函数。状态效果可以读取：其 `category`、`color` 和 `instant`，以及第一级时的 `attribute_modifiers`，格式与物品的相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | `str` | 注册表，例如 `minecraft:enchantment`。 |
| `name` | `str` | 条目的 ID，例如 `minecraft:sharpness`。 |

结果： `bytes`. 一个 NBT 复合标签，字段与数据包中该条目的文件相同。

## block_table

所有方块及其状态和属性，只需读取一次：有了它，插件就能自己处理状态编号。状态的编号等于方块的第一个编号，加上每个属性的取值位置乘以其后各属性所产生的状态数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 复合标签。按 ID 顺序，每个方块：`blocks` 是名称，整数数组 `first` 和 `default` 是第一个状态和默认状态，`class` 是原版中对应 Java 类在 `classes` 里的位置，多一项的 `starts` 是其属性在整数数组 `of` 中的起始位置。`of` 里是 `properties` 中的位置，`properties` 是带有 `name` 和 `values` 的复合标签列表。`states` 是状态总数。

## block_facts

每个方块状态的特性，与所在位置无关，只需读取一次。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 复合标签。每个状态：字节数组 `light`、`map_color` 和 `sound`（在 `sounds` 中的位置），整数数组 `shape`（在 `shapes` 中的位置），以及整数数组 `flags`。每个方块：`hardness`、`resistance`、`push_reaction`（0 正常，1 被破坏，2 阻挡，3 忽略，4 只能推）、`redstone`（1 发出信号，2 可被比较器读取，3 两者皆是）、`reacts`（1 相邻方块变化时会有动作，2 放置时会有动作，3 两者皆是）和 `item`。形状是一个列表，列出每个箱子的最低角和最高角，每个箱子六个数。标志依次为：1 固体，2 可替换，4 没有碰撞，8 碰撞为完整方块，16 液体，32 会被熔岩点燃，64 传导红石，128 随机刻，256 能遮住相邻的面，512 含有流体，1024 有方块实体，2048 没有正确的工具就不掉落，4096 自行决定是否造成窒息，8192 会造成窒息。从第 14 位起每组六位：下、上、北、南、西、东各面，分别表示能支撑完整的东西、中央的东西和刚性的东西。

## entity_type_flags

某个类型的所有实体共有的特性，原版类型和插件类型都可以查询。没有该类型时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | `str` | 类型的 ID，例如 `minecraft:pig`。 |

结果： `u32`. `EntityTypeFlag` 的位。以后可能增加更多位，请忽略不认识的位。
