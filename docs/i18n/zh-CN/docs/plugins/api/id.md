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
