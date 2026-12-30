---
title: 自定义注册表
description: 在世界加载之前添加插件自己的方块、物品、配方和其他条目。
---

# 自定义注册表

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件在加载时注册条目。同步注册表中的新 ID 排在已有 ID 之后。重载规则见 `registry_register` 和 `recipe_register`。

## registry_register

在插件加载时注册条目。世界会保存其命名空间 ID。启用 `reconfigure` 后，同一插件可重新声明物品，对默认值、`swings` 或 `breaks_blocks` 进行兼容的修改，并保留原句柄。对于以原版物品为基础的物品，用 `reloadable:1b` 替换定义，或用 `{retired:1b}` 为已保存的物品堆保留 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | 注册表。 |
| `name` | `str` | 条目的 ID，位于插件的命名空间中。 |
| `definition` | `bytes` | 条目，采用 NBT 复合标签，结构遵循该注册表的数据包格式或参考文档。 方块或实体的 `display` 可以指定其插件所提供资源包中的物品模型 ID。实体还需要指定 `template`。 |

结果： [`handle:registry_entry`](README.md#handles). 条目。

## block_states_register

为自定义方块设置属性。属性组合对应连续的方块状态 ID，每种状态都有自己的形状、光照和声音。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | 自定义方块。 |
| `properties` | `bytes` | 包含属性和各状态设置的 NBT 复合标签。 |

结果： `u32`. 方块的第一个状态 ID。其余 ID 按混合进制顺序排列。

## recipe_register

在加载时注册配方。请给 `crafting_shaped`、`crafting_shapeless`、`crafting_transmute`、`smelting`、`blasting`、`smoking`、`campfire_cooking`、`brewing`、`stonecutting`、`smithing_transform` 或 `smithing_trim` 加上 `minecraft:` 前缀。数据包优先。默认情况下，更改配方需要重启服务器。设置 `plugin-reload-registry-policy=reconfigure` 后，重载成功时会替换此插件的整个配方列表，并移除本次未声明的配方。每个插件最多注册 256 个配方，总共最多 1024 个。 有序、无序和转化配方可设置 `player_only` 为 true，以排除自动合成和染料混合。玩家权限仍需在 `craft_item` 中检查。默认为 false。纹饰配方需用 `pattern` 指定纹饰图案 ID，无需提供 `result`。服务器会跳过找不到图案的配方。 注册合成序列化器后，通过 recipe_register 声明自定义配方及 calcite:example 示例。直接从数据包加载的自定义配方仅保留类型，因此示例须通过此 API 声明。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 此插件命名空间内的配方 ID，最多 256 字节。 |
| `definition` | `str` | 使用数据包格式的 JSON，最多 8192 字节。产物和合成栏原料可以使用原版物品，也可以使用本插件已注册的、以原版物品为基础的物品。从 1.107 起，合成栏的一个槽位也可以是单个物品标签，例如 `#minecraft:planks`。合成栏中的 `{item, components}` 要求所列各组件的值完全匹配，匹配时会考虑物品的默认值。这类配方不会显示在配方书中。产物和合成栏条件支持名称、物品描述、物品模型、自定义模型数据、`minecraft:potion_contents` 和 `minecraft:potion_duration_scale`（0 至 64 的浮点数）。药水可以同时指定原版基础药水和最多 32 个自定义效果（持续 1 至 1000000 游戏刻，增幅值为 0 至 255）。加工设备的原料使用原版 ID 或非空 ID 列表。加热和切石都使用一个 `ingredient`。加热必须指定 `cookingtime`（1 至 32767 游戏刻）。可选的 `experience` 取值为 0 至 32767，营火配方只能用 0。酿造的 `input` 和 `reagent` 均为含 `item` 的对象，可用 `potion_contents.potions` 筛选基础药水。每瓶符合条件的药水产出一个 `output` 物品。锻造必须指定 `base`，`template` 和 `addition` 可省略，`result` 只产出一个物品。转化配方的 `input` 和 `material` 使用互不重叠的原版物品 ID 或列表。将输入物品的组件更改原样复制到一个不同的原版 `result`，不允许覆盖组件。`material_count` 为 1 至 8 的固定槽位数，默认为 1。酿造还可用 `contains`、`count` 和 `size` 筛选 `potion_contents.effects`。每个测试按效果 ID 指定可选的 `duration` 和 `amplifier` 范围及 `ambient` 和 `visible` 布尔值。每个列表和测试可含 1 至 32 项。同时指定 `potions` 和 `effects` 时须满足两者。 |

成功时返回 0。

## recipe_stream

为模组客户端编码当前配方表中的配方。包括已加载数据包中的配方，以及受支持的原版流编解码器能够表示的插件声明。自定义合成序列化器可通过 `calcite:example` 提供经过验证的有序或无序合成示例。仅玩家的配方也会包含。带有组件约束的原料和没有示例的自定义匹配器会被省略。配方尚未就绪时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `serializers` | `str` | 客户端支持的序列化器 ID，带命名空间，以空格分隔，最多 32 KiB。 |
| `offset` | `u64` | 起始字节位置。每次调用最多返回 1 MiB。保持其他参数不变，按返回的字节数前进，直到结果为空。请在同一次回调中读完，因为配方可能在两次回调之间改变。 |

结果： `bytes`. 以 VarInt 表示的组数。每组包含序列化器 ID 和一个表示配方数的 VarInt，随后是每条配方的 ID 及其原版网络编解码器数据。

## recipe_holders_stream

将当前配方编码为原版配方持有者，并包含其中出现的配方类型。自定义合成序列化器可通过 `calcite:example` 提供经过验证的有序或无序合成示例。仅玩家的配方也会包含。带有组件约束的原料和没有示例的自定义匹配器会被省略。配方尚未就绪时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `offset` | `u64` | 起始字节位置。每次调用最多返回 1 MiB。保持其他参数不变，按返回的字节数前进，直到结果为空。请在同一次回调中读完，因为配方可能在两次回调之间改变。 |

结果： `bytes`. 先写入 VarInt 类型数量和各类型的 VarInt 注册表 ID，再写入 VarInt 配方数量。每条配方包含标识符、VarInt 序列化器注册表 ID 和原版网络编解码器数据。

## data_pack_file

把一个文件加入此插件自己的数据包 `plugin/<id>`，效果与插件自带该文件相同。用于取决于插件配置的文件。它优先于插件在同一路径自带的文件，对同一路径再次调用会替换前一次的内容。这些文件只在本次启动期间有效，因此每次加载插件时都要添加。与包中的 `data/` 一样，仅限以原生方式运行的插件。WASM 插件会得到 `unsupported`。当 `require-trusted-plugins=true` 时，除非插件受信任，否则这些文件会被忽略。添加了文件的插件不能在服务器运行时重新加载。`data_pack_put` 则会创建第二个数据包，WASM 插件也可以使用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, 仅加载阶段 | `registries` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件在数据包中的路径，以 `data/<namespace>/` 开头，例如 `data/kettle/recipe/infusion.json`，最多 200 字节。每一部分只能包含小写字母、数字、`_`、`-` 和 `.`，最多 100 个字符，不能以 `.` 开头或结尾，也不能是 Windows 会当作设备打开的名称，例如 `con`。其他任何路径都返回 `bad_argument`；如果另一个已添加的文件需要在该位置有一个文件夹，也是如此。 |
| `contents` | `bytes` | 文件的字节内容。 |

成功时返回 0。

## loot_table_add

在加载时向战利品表添加随机池。它们在表自身的随机池之后抽取，顺序为插件的加载顺序，并在每次加载数据包时重新添加。抽取时不会运行插件代码。服务器会在日志中记录无法使用的添加项，并在略过它后加载该表。默认情况下，更改需要重启服务器。设置 `plugin-reload-registry-policy=reconfigure` 后，重载会替换此插件的整个列表，战利品表在下一次 `/reload` 时更新。每个插件最多 256 项，总共最多 1024 项。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, 仅加载阶段 | `registries` | `custom_registries` | 不绑定协议版本 |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `table` | `str` | 战利品表的 ID，例如 `minecraft:chests/simple_dungeon` 或 `minecraft:blocks/stone`，最多 256 字节。 |
| `definition` | `str` | 最多 8192 字节的数据包 JSON：只包含 `pools` 的对象，其值为非空的随机池列表。 |
| `flags` | `u32` | `LootAdd` 标志。0 表示不改动由世界的数据包提供的表，`data_packs` 表示也向这些表添加。 |

成功时返回 0。

## advancement_list

列出服务器在应用所有数据包后加载的进度。请在一次调用中读完所有页，因为重新加载可能改变列表。`after` 格式无效时返回 `bad_argument`，它已不再加载时返回 `not_found`，在无法访问服务器数据的调用中返回 `unsupported`。拥有 `whole_world` 时，可在服务器作用域中用 `advancement_ids` 一次取得全部 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `after` | `str` | 首次传入空字符串。读取下一页时，传入上次返回的最后一个 ID，从该 ID 之后开始读取。 |

结果： `str`. 按服务器顺序排列的完整 ID，每行一个，最多 1,024 个且不超过 1 MiB。到达列表末尾时为空。

## advancement_info

读取应用所有数据包后加载的一项进度。从不读取文件。ID 格式无效时返回 `bad_argument`，进度不存在时返回 `not_found`，超过 1 MiB 时返回 `budget_exceeded`，在无法访问服务器数据的调用中返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |

结果： `bytes`. 一个未命名的 NBT 复合标签。`id`、`parent` 和 `root` 是字符串，`children` 和 `criteria` 是字符串列表，`requirements` 是由这类列表组成的列表，每个列表满足一项条件即可。`name` 是聊天栏显示的文本组件。`display` 是一个复合标签，包含 `title`、`description`、`icon`、`frame`（`task`、`goal` 或 `challenge`）、`background`，以及字节标志 `show_toast`、`announce_to_chat` 和 `hidden`。根进度或父进度未加载时没有 `parent`，有祖先未加载时没有 `root`，进度从不显示时没有 `display`，没有背景时没有 `background`。后续版本可能增加字段。

## advancement_ids

以一个列表返回现有的所有进度，包括只给予配方的进度。`advancement_list` 以文本形式逐页提供相同的 ID，在区域调用中也可使用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1518 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_ids(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 列表，包含每项进度的 ID，按服务器中的顺序排列。

## advancement_read

某项进度的内容：显示方式、在进度树中的位置以及所需条件。没有此 ID 的进度时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1519 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_read(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |

结果： `bytes`. 一个 NBT 复合标签：`id`、在聊天中显示的 `name`、条件名称列表 `criteria`、由条件列表组成的列表 `requirements`（每个列表满足其一即可）、有父进度时的 `parent`、`root` 和 `children`（均为 ID）。会显示的进度还有 `display`，包含 `title`、`description`、`icon`、`frame`（`task`、`goal` 或 `challenge`）、有背景时的 `background`、`toast`、`announce`、`hidden`、`x` 和 `y`。

## recipe_add

在服务器运行时添加一个配方。它会一直保留，直到 `/reload`、重启或 `recipe_remove`。已有相同 ID 的配方时返回 `conflict`，不是配方时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1540 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* recipe_ptr, size_t recipe_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 配方的 ID，可以在任意命名空间中。 |
| `recipe` | `bytes` | 一个 NBT 复合标签，字段与数据包中的配方相同。结果是一个完整的物品堆，可以带任意组件。原料可以是带有 `calcite:exact`（物品堆列表）的复合标签，表示只接受这些物品堆。锻造配方的结果也会带有基底物品的组件，除非 `calcite:copies` 为 false。合成、锻造或烹饪配方若 `calcite:by_claim` 为 true，则只有在 `recipes` 的声明给出它时才相符。 |

成功时返回 0。

## recipe_remove

移除一个配方，直到 `/reload` 或重启，数据包中的配方也可以移除。没有该配方时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1541 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 配方的 ID。 |

成功时返回 0。

## recipe_reset

将配方恢复为数据包中的样子，或移除所有配方。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1542 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_reset(uint64_t ctx, uint32_t empty);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `empty` | `bool` | 是否移除所有配方。 |

成功时返回 0。

## recipe_names

每个配方的 ID，按服务器匹配的顺序排列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1543 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 字符串列表。

## recipe_read

一个配方，格式与 `recipe_add` 接受的相同。没有该配方时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1544 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 配方的 ID。 |

结果： `bytes`. 一个 NBT 复合标签，包含配方的字段。

## recipe_match

合成网格会做出什么，但不实际合成。使用调用开始时的配方。做不出任何东西时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1545 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recipe_match(uint64_t ctx, int32_t width, int32_t height, const uint8_t* items_ptr, size_t items_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `width` | `i32` | 网格的宽度，1 到 3。 |
| `height` | `i32` | 网格的高度，1 到 3。 |
| `items` | `bytes` | 一个 NBT 复合标签，按槽位列出物品堆，从 0 开始逐行计数。空槽位省略。 |

结果： `bytes`. 一个 NBT 复合标签：`recipe` 是配方的 ID，`result` 是做出的物品堆，`remaining` 按槽位列出留在网格中的物品堆，例如空桶。

## advancement_load

在服务器运行时添加一项进度。同一次调用中就能读取并授予它，客户端在该刻结束时得知，如果届时已授予，还会弹出提示。`keep` 表示是否由世界保留，与 Paper 一样存放在数据包 `bukkit` 中。不保留的进度到 `/reload` 或重启为止。已有相同 ID 的进度时返回 `conflict`，不是进度，或使用 `keep` 而其 ID 不能作为文件名时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1645 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_load(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, const uint8_t* json_ptr, size_t json_len, uint32_t keep);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |
| `json` | `str` | 进度，与数据包文件中的 JSON 相同。 |
| `keep` | `bool` | 是否由世界保留。 |

成功时返回 0。

## advancement_remove

从世界为 `advancement_load` 保留的内容中移除一项进度。与 Paper 一样，它在 `/reload` 或重启之前仍然存在，因此还能授予玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1646 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_advancement_remove(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |

结果： `bool`. 世界是否保留过它。

## brew_mix_add

在服务器运行时为酿造台添加一种混合方式。它会消耗一个原料，并把它接受的每个瓶子变成结果。混合方式先于配方检查，最后添加的最先检查。它们不在配方列表中，但 `recipe_read` 和 `recipe_remove` 接受它们的 ID。它会一直保留到重启、`brew_mix_remove` 或插件重新加载。已有相同 ID 的混合方式或配方时返回 `conflict`，不是混合方式时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1700 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_brew_mix_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* mix_ptr, size_t mix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 混合方式的 ID，可使用任意命名空间。 |
| `mix` | `bytes` | 一个 NBT 复合标签，包含放入瓶子槽位的 `input`、`ingredient`，以及可带任意组件的完整物品堆叠 `result`。前两项是 `recipe_add` 所接受的原料，或者是 `calcite:asks`，此时会通过 `brew_mix` 事件逐个询问物品堆叠。槽位按物品而不是按堆叠决定能否放入，因此使用 `calcite:asks` 时，请在 `input_items` 和 `ingredient_items` 中写明是哪些物品，两者也都是原料。缺少第二项时，除非有其他配方接受该原料的物品，否则这种混合方式永远不会酿造。 |

成功时返回 0。

## brew_mix_remove

移除一种混合方式。不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1701 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_brew_mix_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 混合方式的 ID。 |

成功时返回 0。

## brew_mix_reset

移除插件添加的所有混合方式。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1702 | 1.900 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_brew_mix_reset(uint64_t ctx);
```

成功时返回 0。

## data_pack_put

将文件放入插件的第二个数据包 `plugin/<id>/made`。原生插件和 WASM 插件都可以使用它，而 `data_pack_file` 是把文件加入插件自带的数据包。该数据包在世界的数据包和插件的 `data` 文件夹之后加载。它可以向任意命名空间的任意注册表和标签添加内容，也可以更改游戏已有的内容。每次加载插件时都会重新创建数据包，因此每次都要提供所有文件。服务器运行期间，只有提供的文件相同时才能重新加载插件。如果路径或 JSON 有误，则返回 `bad_argument`，原因见 `last_error`。对于可以执行命令的内容（`function`、`structure`、`worldgen`、`trial_spawner` 和函数标签），没有 `console` 权限时返回 `denied`。如果服务器启动时无法读取该数据包，服务器会停用该插件，并在没有它的情况下启动。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1703 | 1.900 | global, 仅加载阶段 | `registries` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_pack_put(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件在数据包中的路径，例如 `data/my_plugin/enchantment/zap.json`。`data` 之前可以有覆盖层文件夹，`pack.mcmeta` 也可以作为文件。 |
| `contents` | `bytes` | 文件的内容，最大 16 MiB。 |

成功时返回 0。

## data_pack_read

在世界加载之前，读取要加载的数据包中某个文件夹里的 JSON 文件：包括 Minecraft 自己的数据包、世界的数据包，以及在此插件之前加载的插件的数据包。此插件提供的文件尚不在其中。如果不是数据包可以拥有的文件夹，则返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1704 | 1.900 | global, 仅加载阶段 | `registries` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_pack_read(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `folder` | `str` | 每个命名空间中的文件夹，例如 `tags/item` 或 `enchantment`。其中的子文件夹也计算在内。 |

结果： `bytes`. 一个 NBT 复合标签，每个文件的 ID 对应一个列表：各数据包中该文件的内容，以字节数组表示，最低的数据包在前。
