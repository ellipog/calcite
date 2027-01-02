---
title: 世界
description: 创建、复制、保存和恢复世界，设置时间、天气、边界和难度，并播放声音和粒子。
---

# 世界

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

世界、高度图、声音和粒子，以及在运行时创建的世界。

## world_by_name

按维度 ID 查找已加载的世界。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 维度，例如 `minecraft:the_nether`。 |

结果： [`handle:world`](README.md#handles). 世界。

## world_name

世界的维度 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 52 | 1.0 | region, global, worldgen, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_name(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |

结果： `str`. ID 值。

## world_create

在运行时创建或加载世界。返回的句柄初始状态为等待中，可用 `world_open_state` 查询。打开成功后，世界在下一次 tick 屏障处发布。如果打开操作仍在准备，世界可能在下一个 tick 后仍处于等待状态。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 53 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 新维度的 ID，位于插件命名空间中。 |
| `settings` | `bytes` | 一个 NBT 复合标签：字符串 `dimension_type` 和 `generator`（原版噪声设置 ID 或 `minecraft:flat`）、长整数 `seed`、可选字符串 `storage`（默认为 `anvil`，也可以是插件的 `storage_claim` 的名称）和可选字符串 `source`（Anvil 模板名称，仅在使用 `anvil` 且目标不存在时使用）。自 API 1.11 起，可以用字符串 `like` 指定一个已加载的世界，代替 `dimension_type`、`generator` 和 `seed`。新世界会按它的方式生成，但不会把种子告诉插件。自 API 1.186 起，`source_area` 是一个整数数组，依次为方块坐标的最小 x、最小 z、最大 x、最大 z，只复制模板中包含该区域方块的区域文件，其余部分会重新生成，模板的强制加载区块不会复制。世界已存在时，它与 `source` 一样会被忽略。自 API 1.188 起，可选字符串 `snapshot` 会将快照复制到同一命名空间下、设置一致且无提供方固定的新 Anvil 世界中（例如 `vault:arena`）；旧版宿主会忽略该字段。使用 `minecraft:flat` 时，必须提供含 `biome` 和 `layers` 的 `flat`。使用噪声生成时，可以用 `biome` 固定生物群系。两者都支持 `structures`（`0b` 或 `1b`）。使用 `like` 时请省略这些选项，重新打开世界时请保持原设置。 |

结果： [`handle:world`](README.md#handles). 等待中的世界。

## world_unload

将卸载插件所创建世界的请求排入 tick 屏障队列，并返回 `pending`。再次调用可查询结果。`conflict` 表示世界内有玩家或世界正忙；插件可先将玩家传送到其他世界，再重试。此调用不会移动玩家，只有将数据持久写入存储后才会成功。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_unload(uint64_t ctx, uint64_t world, uint32_t save);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `save` | `bool` | 必须为 `true`；不支持不保存就卸载。 |

成功时返回 0。

## world_top_y

按一种原版高度图获取方块列的顶部，像 `block_get` 一样读取调用执行时的世界。区块保留四种高度图，仅生成中的区块才有 `world_surface_wg` 和 `ocean_floor_wg`，所以请求它们返回 `bad_argument`。其他世界或调用区域之外的列返回 `out_of_region`，区块未完全加载时返回 `not_found`，在权限提供程序的调用中返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 55 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `x` | `i32` | 本区域内方块的 X 坐标。 |
| `z` | `i32` | 本区域内方块的 Z 坐标。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 高度图。 |

结果： `i32`. 最高匹配方块上方的 Y 坐标。

## world_play_sound

在调用区域所在的世界中，向原版声音范围内的玩家播放声音。位置必须在调用区域内。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 56 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_play_sound(uint64_t ctx, uint64_t world, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | 声音事件。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 播放位置。 |
| `volume` | `f32` | 音量，1 为正常值。 |
| `pitch` | `f32` | 音高，1 为正常值。 |

成功时返回 0。

## world_particles

在原版通常的 32 格范围内显示粒子。位置必须在调用区域内。带选项的粒子类型返回 `unsupported`，请改用 `particle_show` 显示。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_particles(uint64_t ctx, uint64_t world, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `particle` | [`handle:registry_entry`](README.md#handles) | 粒子类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 在各坐标轴上的散布范围。 |
| `count` | `i32` | 粒子数量。 |
| `speed` | `f32` | 粒子速度。 |

成功时返回 0。

## world_open_state

报告请求的世界正在等待、已发布，还是打开失败。等待中或打开失败的世界无法按名称查找。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 170 | 1.0 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_open_state(uint64_t ctx, uint64_t world, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | `world_create` 返回的句柄。 |

结果： [`enum:WorldOpenState`](types.md#worldopenstate). 最近一次 tick 屏障处的结果。

## world_border

读取已加载世界的真实边界，包括本次调用中已入队的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 190 | 1.1 | global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_border(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

结果： [`layout:WorldBorderState`](types.md#worldborderstate). 边界状态。

## world_set_border_size

将真实边界的直径更改加入队列，在调用成功后于刻屏障处应用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 191 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_border_size(uint64_t ctx, uint64_t world, double diameter, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `diameter` | `f64` | 目标直径，单位为方块，范围为 1 至 59999968。 |
| `ticks` | `i32` | 持续刻数，零表示立即更改。 |

成功时返回 0。

## world_set_border_center

将真实边界的中心更改加入队列，在调用成功后于刻屏障处应用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 192 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_border_center(uint64_t ctx, uint64_t world, double x, double z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `x` | `f64` | 中心 X 坐标，范围为 -29999984 至 29999984。 |
| `z` | `f64` | 中心 Z 坐标，范围为 -29999984 至 29999984。 |

成功时返回 0。

## world_set_pvp

将指定世界的玩家间战斗设置加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 193 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_pvp(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `enabled` | `bool` | 是否启用。 |

成功时返回 0。

## world_set_spawning

将指定世界的生物生成设置加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 194 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_spawning(uint64_t ctx, uint64_t world, uint32_t enabled);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `enabled` | `bool` | 是否启用。 |

成功时返回 0。

## world_set_difficulty

设置指定世界的难度。 在刻屏障应用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 195 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_difficulty(uint64_t ctx, uint64_t world, int32_t difficulty);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `difficulty` | `i32` | 0 和平、1 简单、2 普通、3 困难。 |

成功时返回 0。

## world_set_time

设置指定世界的默认时钟。 在刻屏障应用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 196 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_time(uint64_t ctx, uint64_t world, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `ticks` | `i32` | 非负的已过时钟刻数。 |

成功时返回 0。

## world_set_weather

设置指定世界的天气。 在刻屏障应用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 197 | 1.1 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_weather(uint64_t ctx, uint64_t world, int32_t weather, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `weather` | `i32` | 0 晴天、1 下雨、2 雷暴。 |
| `ticks` | `i32` | 以刻为单位的正数时长。 |

成功时返回 0。

## world_snapshot

持久保存并卸载空的动态 Anvil 世界，在 tick 线程之外替换其唯一的快照。收到 `pending` 后重复调用查询结果。完成后按名称重新打开世界。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## world_rollback

卸载空的动态 Anvil 世界，在 tick 线程之外恢复其快照。收到 `pending` 后重复调用查询结果。完成后按名称重新打开世界。返回 `io_error` 后，世界的文件保持原样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## world_delete

卸载空的动态 Anvil 世界，在 tick 线程之外删除世界及其快照。收到 `pending` 后重复调用查询结果。模板保持不变。返回 `io_error` 后，世界的文件保持原样。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_delete(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## terrain_top_y

读取已发布世界中完整区块的一列高度图，即使目标不在调用者的区域内。区块尚不完整时返回 `pending`。不会加载地形，也不接受生成用高度图。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 225 | 1.5 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_top_y(uint64_t ctx, uint64_t world, int32_t x, int32_t z, uint32_t heightmap, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `x` | `i32` | 世界边界内的方块 X 坐标。 |
| `z` | `i32` | 世界边界内的方块 Z 坐标。 |
| `heightmap` | [`enum:Heightmap`](types.md#heightmap) | 当前的高度图。 |

结果： `i32`. 最高匹配方块上方的 Y 坐标。

## terrain_request

调用成功后，为一个目标区块排入临时加载票据。票据在之后的刻生效，不会移动玩家。用 `terrain_top_y` 或 `terrain_block_get` 查询区块是否就绪。当服务器上待处理和生效中的票据总数达到 `plugin-terrain-tickets` 设置的上限时，返回 `budget_exceeded`。默认上限为 16 张。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 226 | 1.5 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_request(uint64_t ctx, uint64_t world, int32_t x, int32_t z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `x` | `i32` | 世界边界内的方块 X 坐标。 |
| `z` | `i32` | 世界边界内的方块 Z 坐标。 |

成功时返回 0。

## world_restore

将一组相关方块、掉落物和玩家物品栏槽位的有条件恢复加入队列。还需要 `action_audit` 并订阅 `world_restore_result`。下一个游戏刻开始时，服务器会把计划预期的每个方块、物品和槽位与世界逐一比较，然后要么全部更改，要么都不更改。计划会使某种物品比找到的更多时返回 `conflict`；计划格式错误或标志会让容器散落物品时返回 `bad_argument`；方块位于调用区域之外返回 `out_of_region`；单次调用超过 4,096 条或 1 MiB，或已有 256 个恢复在等待时返回 `budget_exceeded`；在 `block_set` 会返回 `wrong_phase` 的情况下同样返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 230 | 1.5 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 调用区域所在的世界。 |
| `plan` | `bytes` | 以 NBT 复合标签表示的计划。详见世界与方块指南。 |

结果： `i64`. 插件内的请求编号。只有 `world_restore_result` 能说明是否有任何更改。

## world_changes_watch

设置本插件监视世界的哪些更改。只要有插件在监视，服务器就会按发生顺序保存每个方块更改，并可按要求保存容器和其他方块实体内容的更改以及每个掉落物的去向，无论由什么引起。从下一刻开始生效，替换本插件此前在该世界的设置，重新加载后保留，在插件卸载或停用时结束。用 `world_changes_read` 读取更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 258 | 1.11 | region, global, server, live | `action_audit` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_changes_watch(uint64_t ctx, uint64_t world, uint32_t kinds);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `kinds` | `u32` | 1 为方块；加 2 还包括容器槽位和方块实体数据，加 4 还包括掉落物，加 8 还包括物品展示框、画、盔甲架、船、矿车和末影水晶；0 为停止。自 API 1.42 起，再加 16 可包括物品展示框、盔甲架、运输船、运输矿车和漏斗矿车以及末影箱中存放物品的每个槽位，这同时也会包括 8。较旧的服务器会以 `bad_argument` 拒绝 16。 |

成功时返回 0。

## world_changes_read

按从旧到新读取受监视世界中保存的一页更改，不会为其他插件消耗它们。从某个编号开始请求，表示本插件已处理完之前的更改；所有监视该世界的插件都处理完后，服务器才会丢弃它们。最多保存 262,144 个更改或 32 MiB 数据，超出时丢弃最旧的，并在页中计为遗漏。服务器启动、世界重新加载，以及某个插件开始监视一个此前没有插件监视的世界时，会开始新的记录。使用旧记录中的编号，会得到从保存的最旧更改开始的一页，遗漏数为 9,223,372,036,854,775,807，因为其间的更改没有计数。本插件尚未监视该世界时返回 `not_found`，在无法读取世界的调用中返回 `wrong_phase`。一页中也会包含只有其他插件请求的更改种类，今后的服务器还可能增加种类，因此请跳过你不认识的种类。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 259 | 1.11 | region, global, server, live | `action_audit` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_changes_read(uint64_t ctx, uint64_t world, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `from` | `i64` | 要读取的第一个更改的编号，取自上一页；0 表示保存的最旧更改，且不计任何遗漏。 |
| `most` | `i32` | 最多读取的更改数，1 到 16,384。一页最多 1 MiB，更大的单个更改会单独成页。 |

结果： `bytes`. 小端序：下次读取的编号 `i64`、本页第一个更改的编号 `i64`、遗漏数 `i64`、仍在等待的数量 `i64`，以及更改数和原因数（均为 `i32`）。每个更改 56 字节：游戏时间 `i64`，x、y、z `i32`，新旧方块状态 `u32`（先旧后新），槽位 `i32` 或 -1，种类 `i32`（0 为方块，1 为方块实体数据，2 为槽位，3 为物品掉落到世界中，4 为被玩家、生物或漏斗取走，5 为并入另一个掉落物，6 为丢失，7 放置了物品展示框、画、盔甲架、船、矿车或末影水晶，8 其中之一消失，9 实体或末影箱中存放物品的槽位），原因的索引 `i32`，更改前后数据的长度 `i32`，以及 8 个零字节。每个原因包括原因 `i32`，标志 `i32`（1 表示有执行者，2 表示有位置），执行者 UUID 的两个 `i64`，来源的 x、y、z `i32`，然后是实体类型和插件 ID，各为长度 `i32` 加 UTF-8。最后依次是每个更改前后的数据，格式为 NBT。对于掉落物，更改前的数据改为两个 UUID，各为两个 `i64`，更改后的数据为物品堆。第一个是它自己的 UUID；第二个在种类 3 中是扔出它的玩家或生物的 UUID，在种类 5 中是所并入的掉落物的 UUID，没有则为零。原因除 `world_guards_set` 中的以外，还有 0 其他、1 玩家、2 插件、3 命令（执行它的玩家为行为者）、19 漏斗、28 红石、29 传送门和 30 掉落物存在过久。类别 7 和 8 的更改前数据是实体的 UUID，格式与掉落物相同，更改后数据是该实体的数据。种类 9 的更改前数据为持有者的 UUID（两个 `i64`）、其实体类型（长度 `i32` 加 UTF-8），然后是 NBT 格式的物品堆，没有则为空；更改后数据为物品堆。末影箱的持有者是其玩家，位置为玩家所在处，类型为 `minecraft:player`。物品展示框为槽位 0，其方块状态是物品更改前后的旋转角度，0 到 7。盔甲架的槽位为 0 主手、1 副手、2 脚部、3 腿部、4 胸部、5 头部。请求 16 时，实体被破坏时所存放的物品包含在其种类 8 的数据中，没有单独的更改。

## world_guards_set

替换本插件在某个世界中保护的区域框。服务器会自行拒绝区域框禁止的内容，不调用插件，在处理该世界的每个线程上都有效；插件因错误或超出预算被停用后仍继续生效。区域框从下一刻起有效，直到被替换或插件卸载。重新加载和重启都会保留它们：它们随世界一起保存，在世界的第一刻之前就生效。插件不在时，其区域框会等它回来。同一插件的区域框中，由涉及该原因且优先级最高的决定，同级时拒绝优先；任何插件都不能允许其他插件拒绝的内容。可用的原因为：2 其他插件所做的更改，3 命令所做的更改，4 TNT，5 苦力怕，6 火球，7 凋灵，8 其他爆炸，9 火势蔓延，10 火烧毁方块，11 熔岩点火，12 闪电，13 水，14 熔岩，15 熔岩或水变成石头或冰，16 活塞，17 下落的方块，18 发射器，20 生物，21 生长（包括骨粉催生），22 草、蘑菇和幽匿蔓延，23 树叶、珊瑚、草和菌岩枯死，24 雪和冰形成，25 雪和冰融化，26 耕地干涸，27 铜氧化，29 用火激活下界传送门。只要框架内部有一格禁止激活，整个传送门就不会开启。判断来源是否在区域外时，以火所在的位置为准。另有四项不是方块更改：32 任意一方在框内时玩家伤害另一玩家，33 生物自然生成或由刷怪笼生成，34 玩家受到的任何伤害，35 物品展示框、画、盔甲架、载具和末影水晶受到弹射物、生物或爆炸的伤害。其余为玩家的行为，区域框会对成员以外的所有人拒绝：36 破坏方块、悬挂物、盔甲架和载具，37 放置或改动它们，38 使用门、按钮、拉杆、床和工作方块，39 打开存放物品的方块或实体（讲台上的书仍可阅读），40 使用生物和载具，41 伤害动物，42 伤害怪物，43 踩坏耕地、海龟蛋和冰，44 压力板、绊线和大型垂滴叶，45 进入区域框，46 离开区域框（步行、骑乘、经传送门或被其他插件移动），47 丢弃物品，48 拾取物品，49 从该处或向该处使用末影珍珠或紫颂果。53 是通过命令传送、加入服务器或重生到达框内。本应在该处加入或重生的玩家会改为前往世界出生点，即使那里也有区域框拒绝。玩家射向方块的弹射物算作该玩家的行为，即使其已离开；其坐骑或载具经过 44 所列方块也一样。发射器或生物射出的弹射物以及掉落的物品不算任何人的行为。成员同样不受 2 和 3 限制，任何区域框都不会阻止设置它的插件。最后几项为：50 玩家因摔落受伤，51 玩家被生物伤害，52 仅怪物的生成，54 靠食物或在和平难度下恢复生命，55 饥饿；后两项对成员同样有效。2 和 3 都包括添加、移动、伤害和移除玩家以外的实体，以及更改其数据和物品。被区域框拒绝的爆炸也不会损坏框内的物品展示框、画、盔甲架、载具和掉落物。带有类型列表的区域框，其全部规则只针对这些类型，或针对除此之外的所有类型，其余交给优先级较低的区域框。它可以使用的原因及其针对的对象为：4 到 8，爆炸的实体（床和重生锚没有）；20，该生物；21、22、23 和 25，生长、蔓延、枯死或融化的方块，或其位置变成的东西；24，形成的东西；33 和 52，该生物；35 以及 40 到 42，该实体；36，被破坏的方块或实体；37，被放置或改动的方块、被放置或改动的实体，或在物品参与其中时所使用的物品（调整中继器、采摘浆果或转动物品展示框中的物品时，物品不参与）；38、39、43 和 44，该方块，或被打开的实体；49，该物品。名称在每个包含它的注册表中都有效，任何注册表都没有的名称不针对任何东西，标签始终代表其当前内容，`/reload` 之后也是如此。对于来自外部的事物，编号相同的区域框是同一个地方。区域框格式错误、消息过长而无法显示、列表超出允许的长度、使用其他原因，或在带有类型列表的区域框中使用不针对任何类型的原因时，返回 `bad_argument`。文本组件形式的消息与 `player_send` 的失败方式相同：字节不是 NBT 时返回 `bad_layout`，不是文本组件时返回 `bad_argument`，服务器还无法读取组件时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 260 | 1.11 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_guards_set(uint64_t ctx, uint64_t world, const uint8_t* boxes_ptr, size_t boxes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `boxes` | `bytes` | 小端序，最多 65,536 个区域框、8 MiB；不保护任何内容时为空。首先是区域框、组、顶点和消息的数量（各为 `u32`），任何区域框都不拒绝的组 `u32`，以及列表的数量 `u32`。然后每个区域框 80 字节：最小 x、y、z `i32`，最大 x、y、z `i32`（两端都在框内），优先级 `i32`，成员所在的组 `u32`，将其裁剪成的多边形的第一个顶点的索引 `u32` 和顶点数 `u32`（3 到 1,024，0 表示整个框），向被拒绝的玩家显示的消息 `u32`，由 `player_boxes_changed` 告知的标签 `u32`（没有则为 0），然后是三个 `u64` 掩码，每个原因一位，即 `1 << cause`：依次为禁止的、允许的，以及仅当来自框外时禁止的（不能是 2、3 或 36 及以上），再后是其 33 和 52 所针对的生物列表 `u32`（0 表示所有生物）、其全部规则所针对的类型列表 `u16`（前 4,096 个列表之一，加 32,768 表示针对除此之外的所有类型，0 表示一切），以及与之视为同一个地方的区域框的编号 `u16`（没有则为 0）。后两项在 1.40 之前为 4 个零字节。接着是每个组：数量 `u32`、4 个零字节和玩家的 UUID（各为两个 `i64`）；每个顶点：x、z `i32`；每条消息：长度 `u32` 和 UTF-8，按 Modified UTF-8 最多 65,535 字节，或自 1.40 起，将长度的最高位置 1，后接 `player_send` 所接受格式的文本组件 NBT，最多 64 KiB；以及每个列表：数量 `u32` 和以与消息相同的格式写入的 ID，生物列表中为实体类型，类型列表中为方块、实体类型和物品，或在 `#` 之后写它们的标签。要保护插件自定义的生物免受玩家攻击，请设置 `types`。与 1.0 一样，未设置 `types` 的区域框仍可通过 `ACT_BREAK` 和 `ACT_PLACED_HURT` 保护启用了 `pickable` 的物体免受直接攻击和弹射物伤害。标签和 `:bat` 这样的名称只在 `types` 中匹配。原有的 `mobs` 列表仍然只在生物生成时匹配实体类型 ID。每次调用最多允许 65,536 个名称，只统计 `types` 引用的列表，共用的列表只计一次。组、消息和列表从 1 开始编号，0 表示没有。 |

成功时返回 0。

## world_edit

将一次编辑加入队列，可更改世界任意位置任意数量的方块、生物群系和实体。编辑从下一刻开始，按给定顺序更改方块，每刻最多 `rate` 个，到达时加载所需区块，即使插件卸载也会继续。被替换的方块无论装有什么都不会掉落物品。与预期不符的方块，以及被其他插件的区域框拒绝的方块，保持原样，并计为冲突。用 `world_edit_read` 查看进度并取得撤销所需的行。服务器记录的更改会把插件和 `actor` 作为原因。服务器停止时仍在进行的编辑之后不会继续。在 `flags` 中设置第 30 位，即可撤销这两种情况下已完成的部分。带有该位的编辑在其插件被禁用时也会停止。如果放不下它的行，它会等待插件继续读取，最多一分钟。如果编辑保留撤销行，但无法写入方块实体的 NBT，就会保留该方块并计为失败。仅在设置第 30 位后，如果撤销行加上 64 字节的页头超过 1 MiB，编辑也会跳过该方块或实体并计为失败。本插件在该世界中的编辑和撤销行已占用 64 MiB 时返回 `budget_exceeded`；行格式错误、方块状态未知或高度超出世界时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 261 | 1.11 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_edit(uint64_t ctx, uint64_t world, uint32_t flags, int32_t rate, int64_t actor_most, int64_t actor_least, const uint8_t* rows_ptr, size_t rows_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `flags` | `u32` | 每个方块的 `BLOCK_UPDATE_*` 标志，与 `block_set` 相同。第 31 位表示不保留撤销行。第 30 位自 API 1.31 起可用，让 `world_edit_read` 在编辑进行期间就给出撤销行，不能与第 31 位同时使用。较旧的服务器会以 `bad_argument` 拒绝。 |
| `rate` | `i32` | 每刻最多更改的方块数，1 到 65,536。同一世界的编辑共用 65,536。每八个保持原样的方块算作一个。 |
| `actor_most` | `i64` | 编辑所属玩家 UUID 的高位一半，或 0。 |
| `actor_least` | `i64` | 低位的一半，或 0。 |
| `rows` | `bytes` | 方块数据，小端序：x、y、z `i32`，该处预期的状态 `u32`（0xFFFFFFFF 表示任意），要设置的状态 `u32`，然后是方块实体数据的长度 `i32` 和 NBT 复合标签形式的数据。长度为负表示其他种类的行：-1 设置一行方块，其后为向东的数量 `i32`；-2 设置生物群系，状态为其注册表 ID，其后的 `i32` 为向上的 4×4×4 单元数量；-3 添加实体，其后为其 NBT 的长度 `i32` 和 NBT；-4 移除实体以及骑乘它的一切（玩家除外），其后为其 UUID 的两个 `i64`。 -6 设置一个长方体：12，然后是向东、向上和向南的三个大小 `i32`，总计最多 268,435,456 个方块。它逐区块进行，在每个区块内依次向东、向南，再向上。-7 为本次调用中其后的行命名一个状态集合，-8 命名一个状态混合：x 为 0 到 63 的编号，y 和 z 为 0，其余部分的长度 `i32`，然后是 1 到 4,096 对 `u32`。集合的每一对是一个范围的第一个和最后一个状态，其预期状态为 0 表示这些状态，为 1 表示除此之外的所有状态，要设置的状态为 0。混合的每一对是一个状态及其权重，权重至少为 1，总计最多 2,147,483,647，其预期状态和要设置的状态分别是种子的低半部分和高半部分。之后，方块、竖列或长方体可以用 0xC0000000 加集合的编号作为预期状态，或加混合的编号作为要设置的状态，但不能与方块实体数据同时使用。集合未包含的方块会直接经过，不算冲突。混合只根据方块的位置和种子来选择，在任何版本中结果都相同。每次命名按其对数计入 `rate`，一对算一个方块。自 API 1.33 起，-9 设置该处容器的槽位，其他槽位和方块保持不变，不过雕纹书架、唱片机和讲台会随之在方块状态中反映其内容：要设置的状态为 0，其余部分的长度 `i32`，然后是 1 到 256 个不重复的槽位，每个包括编号 `i32`、预期其中物品堆的长度 `i32`（-1 表示任意）、要放入的物品堆的长度 `i32`，以及这两个物品堆，格式为不含槽位的 NBT 复合标签，与 `world_changes_read` 给出的相同，没有则为空。槽位 -1 是方块实体中物品以外的内容，例如告示牌的文字或唱片机的唱片。每个槽位计为一个方块。槽位 -1 中的战利品表会失败，因为战利品会取代容器中的全部物品。内容与预期不符的槽位算作冲突；那里没有方块实体或战利品尚未生成时，所有槽位都算冲突；无法保留该物品堆的槽位会失败。物品堆不算物品的创建或丢失，因此不会触发任何事件。 -5 放置其后直到下一个 -5 的行：长度为 0，预期状态为一个 `BlockMirror`，要设置的状态为一个 `BlockRotation`。这些行先镜像，再绕 0, 0, 0 处的方块旋转，最后按其 x、y 和 z 移动。这也适用于方块状态和实体；上下颠倒的实体仍保持直立，物品展示框和画除外。生物群系会落在其角点所在的单元中。预期状态按给出的内容比较，-4 不会改变。可以在 1 MiB 之外再加一个这样的行。较旧的服务器会以 `bad_argument` 拒绝含有上述任何一项的编辑。 |

结果： `i64`. 编辑的编号。

## world_edit_read

返回本插件某次编辑的进度；结束后还返回撤销它的行，最后更改的方块在最前。将这些行交给 `world_edit` 即可撤销；每一行都预期编辑留下的方块，因此之后又变动的内容会保留。在 `flags` 中设置第 30 位后加入队列的编辑，或 `kinds` 中含 4 的复制，在进行期间也会按产生的顺序给出其行，因此撤销它时要从最后一行到第一行依次进行。行一旦可以读取就不会再变，某一刻的行从该刻的数据包阶段起即可读取。从大于 0 的编号读取这样的编辑，表示本插件已拥有之前的行；如果调用成功，服务器会丢弃这些行，它们也不再计入 64 MiB。从仍保留的第一行之前读取时，不会给出任何行，只给出继续读取的编号。服务器因没有玩家而暂停时，这样的编辑会等待，因为不会调用任何插件。已结束的编辑保留 12,000 刻。其他编辑以及加入队列的当刻返回 `not_found`。对于 `world_copy` 的复制，返回所复制的内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 262 | 1.11 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_edit_read(uint64_t ctx, uint64_t world, int64_t edit, int64_t from, int32_t most, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `edit` | `i64` | 编辑的编号。 |
| `from` | `i64` | 要跳过的行数，取自上一页，或 0。 |
| `most` | `i32` | 最多读取的撤销行数，0 到 65,536。一页最多 1 MiB。只有未开启流式读取的编辑和复制才可能单独返回更大的一行。 |

结果： `bytes`. 小端序：状态 `i32`（0 等待，1 进行中，2 完成，3 已停止），被其他插件的区域框拒绝的冲突数 `u32`（达到最大值后不再增加，只有编辑设置了第 30 位时才计数（API 1.31 起），否则偏移量 4 至 7 的字节均为 0），然后以 `i64` 依次为已处理的方块数、方块总数、已更改数、冲突数、失败数、下次要跳过的行数和行总数，总数包括已丢弃的行。之后是 `world_edit` 可直接接受的撤销行。

## world_edit_end

在下一刻开始时停止本插件的一次编辑，并保留撤销已完成部分的行；若编辑已结束，则将其丢弃。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 263 | 1.11 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_edit_end(uint64_t ctx, uint64_t world, int64_t edit);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `edit` | `i64` | 编辑的编号。 |

成功时返回 0。

## world_copy

将世界任意位置的一个框复制为 `world_edit` 可接受的行，并加入队列。它从下一刻开始，每刻最多读取 `rate` 个方块，并在到达时依次加载所需的区块。用 `world_edit_read` 跟踪进度，完成后可从最先复制的内容开始读取各行，再用 `world_edit_end` 将其丢弃。复制过程中，已读过的位置之后发生的更改不会包含在内。要粘贴到别处，请给每一行的位置加上相同的偏移量，或自 API 1.34 起在它们前面放一个 -5 行，它还可以镜像和旋转这些行。如果复制内容与本插件的编辑合计将超过 64 MiB，则在该处停止，因此较大的内容请在 `kinds` 中加 4，在进行期间读取。在 `kinds` 中加 4 后，如果某一行加上 64 字节的页头超过 1 MiB，复制会在该行之前停止。超过 268,435,456 个方块或没有剩余空间时返回 `budget_exceeded`；框的两角颠倒或超出世界时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 264 | 1.11 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_copy(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t kinds, int32_t rate, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 要复制的框，两角都在框内。 |
| `kinds` | `u32` | 除方块和方块实体数据外还要复制的内容：1 为生物群系，2 为玩家以外的实体。自 API 1.31 起，加 4 可在进行期间读取行，见 `world_edit_read`。较旧的服务器会以 `bad_argument` 拒绝。 |
| `rate` | `i32` | 每刻最多读取的方块数，1 到 65,536。一个世界的编辑和复制共用 65,536。 |

结果： `i64`. 复制的编号，用法与编辑的编号相同。

## particle_show

显示任意原版类型的粒子，并可使用 `/particle` 接受的选项，例如 `minecraft:dust` 的颜色或 `minecraft:block` 的方块。除非指定了 `player`，否则位置必须在调用区域内。原版无法读取的类型或选项以及无法发送的物品返回 `bad_argument`，插件注册的粒子类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 276 | 1.18 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_particle_show(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed, uint32_t flags, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `particle` | `bytes` | 一个无名的二进制 NBT compound：`type` 以及该类型的选项，写法与 `/particle` 相同。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 在各坐标轴上的散布范围。 |
| `count` | `i32` | 粒子数量。为 0 时显示一个粒子，它以 `speed` 的速度沿 `spread` 方向移动。 |
| `speed` | `f32` | 粒子速度。 |
| `flags` | [`enum:ParticleFlag`](types.md#particleflag) | `ParticleFlag` 的位，或 0。其他位返回 `bad_argument`。 |
| `player` | [`handle:player`](README.md#handles) | 唯一接收粒子的玩家，必须在本区域和 `world` 中。为空时发送给 32 格内的所有玩家，使用 `force` 时为 512 格内。 可以是空句柄。 |

成功时返回 0。

## chunk_loaded

某个已加载世界中的区块是否已加载，即能否读取其中的方块。它不会加载任何区块：请用 `terrain_request` 请求区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 279 | 1.20 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |

是则返回 1，否则返回 0。

## chunk_load

在返回之前加载一个区块，没有就生成，以便读取其中的方块。服务器会等待它，与 Paper 一样，这段时间不计入插件的预算。服务器无法等待时返回 0，例如实体刻进行到一半时或区块加载、卸载期间的事件，或某一刻已为插件的文件和区块等待了 15 秒（`crash-hang-seconds` 或 `max-tick-time` 低于 25 秒时更短）；该区块可能在之后的刻中加载好。区块不会被保留，几刻之后可能再次卸载。只有 WebAssembly 插件能够等待：原生插件请求未加载的区块时会得到 `unsupported`，应改用 `terrain_request` 请求。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 291 | 1.20 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_load(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |

是则返回 1，否则返回 0。

## world_uuid

世界自己的 UUID，重启后不变：Bukkit 在世界文件夹的 `uid.dat` 中留下的那个，或由世界种子和维度生成的一个。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 295 | 1.20 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_uuid(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |

结果： [`layout:Uuid`](types.md#uuid). UUID。

## world_sound

向所有近到能听见的玩家播放声音，名称写法与 `player_sound` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 298 | 1.20 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_sound(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界，即此区域所在的世界。 |
| `sound` | `str` | 声音的 ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 播放时使用的滑块。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 位置。 |
| `volume` | `f32` | 音量，1 为正常。大于 1 时传得更远。 |
| `pitch` | `f32` | 音高，1 为正常。 |

成功时返回 0。

## world_state

读取已加载世界的时间、天气、难度和设置，并计入本次调用通过 `world_set_*` 设置的内容。月相在本次调用设置的时间应用之后才会随之变化。所有世界共用的游戏时间由 `server_tick` 给出。世界未加载时返回 `stale_handle`，世界仍在打开时返回 `pending`，世界未能打开时返回 `io_error`，句柄不是世界的句柄时返回 `bad_handle`，插件加载期间返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 422 | 1.23 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_state(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

结果： [`layout:WorldState`](types.md#worldstate). 世界的状态。

## world_game_rule

读取已加载世界中的一条游戏规则。如果插件为该世界设置了 `pvp`、`spawn_mobs` 或 `natural_health_regeneration`，则返回该世界对应的值。服务器没有该规则，或其实验性内容未启用时，返回 `not_found`；世界未加载时返回 `stale_handle`，世界仍在打开时返回 `pending`，世界未能打开时返回 `io_error`，句柄不是世界的句柄时返回 `bad_handle`，插件加载期间返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 423 | 1.23 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `rule` | `str` | 规则的 ID，例如 `minecraft:keep_inventory`。可以省略 `minecraft:`。 |

结果： `str`. `true`、`false` 或整数，与 `/gamerule` 显示的一致。

## world_guards_read

本插件在某个世界中保护的区域框，例如重启后在那里找到的那些。给出的是当前生效的内容，因此不包括同一次调用中设置的内容，也绝不包括其他插件的区域框。把各页拼接起来，就能原样交给 `world_guards_set`。区域框按优先级从高到低排列，同级时按给出的顺序；每个组的成员按 UUID 排列；名称带有命名空间。在那里没有区域框的插件会读到一个不含区域框的集合。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 437 | 1.40 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_guards_read(uint64_t ctx, uint64_t world, int64_t from, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `from` | `i64` | 要跳过的字节数：先为 0，之后为已读取的字节数。请在一次调用中读完所有页，因为每一页都来自当时生效的区域框。 |

结果： `bytes`. 小端序：总字节数 `i64`，然后是从 `from` 开始的最多 1 MiB，格式与 `world_guards_set` 接受的一致；超过末尾则没有内容。

## chunk_entities_loaded

区块是否已完全加载且实体已就绪。暂停的区块或空区块也可以就绪。此查询不会加载区块，也不会发起读取。如果区块保存的实体无法读取，则始终为 false。区块保持加载时，其实体也可能离开并重新读取，因此请在同一次调用中检查并搜索。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 482 | 1.94 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_entities_loaded(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |

是则返回 1，否则返回 0。

## world_game_features

列出已加载世界中启用的游戏特性。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.135 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_game_features(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

结果： `bytes`. NBT 列表，每个特性 ID 是一个字符串。顺序可能变化。

## world_void_damage

读取规则，包括本次调用已排队的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 527 | 1.148 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_void_damage(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

结果： [`layout:WorldVoid`](types.md#worldvoid). 已加载世界中生物受到的虚空伤害。

## world_set_void_damage

在刻边界应用规则，直到世界卸载。伤害为负数或数值非有限时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 528 | 1.148 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_void_damage(uint64_t ctx, uint64_t world, uint32_t enabled, float amount, double offset);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `enabled` | `bool` | 是否造成虚空伤害。 |
| `amount` | `f32` | 应用常规伤害规则之前的单次伤害。设为零时跳过攻击。 |
| `offset` | `f64` | 相对于世界最低建筑高度的偏移量。负值表示伤害阈值位于最低建筑高度下方。默认值为 -64。只有低于阈值才会受伤。 |

成功时返回 0。

## world_sound_with

在 `world_sound` 的基础上指定播放选项。固定范围或插件注册该声音时指定的范围，会取代根据音量计算的半径。只有距离小于该半径的玩家才会收到声音，客户端仍会按音量逐渐减弱声音。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 533 | 1.151 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_sound_with(uint64_t ctx, uint64_t world, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界，即此区域所在的世界。 |
| `sound` | `str` | 声音的 ID。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 播放时使用的滑块。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 位置。 |
| `volume` | `f32` | 音量，1 为正常。大于 1 时传得更远。 |
| `pitch` | `f32` | 音高，1 为正常。 |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | 可选的声音变体、编码和可听距离设置。未使用的字段设为零。 |

成功时返回 0。

## world_clock

读取此世界中正在运行或暂停的时钟，包括本次调用中已排队的时间更改。键格式错误时返回 `bad_argument`，键不存在时返回 `not_found`。`paused` 表示时钟自身的暂停。`/tick freeze` 使时钟停住时，它仍为假。世界已移除时返回 `stale_handle`，世界仍在打开时返回 `pending`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 535 | 1.153 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_clock(uint64_t ctx, uint64_t world, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `name` | `str` | `world_clock` 的键。空字符串表示默认时钟。 |

结果： `bytes`. NBT 复合标签，包含 `name`（字符串）、`ticks`（长整数）、`fraction` 和设置的 `rate`（浮点数），以及字节标志 `paused`、`advance_time`、`is_default` 和 `own_clocks`。未指定时钟且世界没有默认时钟时，返回空复合标签。

## terrain_request_batch

为所有区块一起申请临时加载票。申请失败时不会保留部分请求。加载时可能生成地形。请先订阅 `terrain_result`。加载票上限与 `terrain_request` 共用。该上限由整个服务器共用。已就绪的区块会保持加载，直到结果送达。插件重新加载后不会再收到结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 537 | 1.154 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_request_batch(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t flags, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `chunks` | `bytes` | 1 至 16 对区块坐标。每对先写 X，再写 Z，均为小端序 `i32`，取值范围为 -1875000 至 1874999（含两端）。 |
| `flags` | `u32` | 第 0 位在服务器限额内为已就绪的区块票续期。其他位返回 `bad_argument`。 |

结果： `i64`. 此请求的正数编号，对应的 `terrain_result` 中也有该编号。

## region_owns_chunks

检查当前调用是否拥有矩形范围内的全部区块，包含两个端点。最小坐标不得大于最大坐标，方块坐标必须在 32 位有符号整数范围内，最多可检查 1,024 个区块。此操作不会加载或预留区块。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 538 | 1.154 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_region_owns_chunks(uint64_t ctx, uint64_t world, int32_t min_x, int32_t min_z, int32_t max_x, int32_t max_z, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 目标世界。 |
| `min_x` | `i32` | 区块 X 坐标下限。 |
| `min_z` | `i32` | 区块 Z 坐标下限。 |
| `max_x` | `i32` | 区块 X 坐标上限。 |
| `max_z` | `i32` | 区块 Z 坐标上限。 |

结果： `bool`. 在服务器作用域内，或区域拥有所有区块（包括临时借用的区块）时为真。全局调用和实时调用均返回假。

## world_drop_item

将提供的物品堆作为掉落物加入生成队列，不改动物品栏。预留 ID 前会检查物品堆及其内容的绑定，并确认物品堆可以保存。作用域、保护和取消规则与 `entity_spawn` 相同。不会触发玩家丢弃物品的事件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 584 | 1.169 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_drop_item(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* stack_ptr, size_t stack_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 所在世界。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 调用方所在区域内的位置。 |
| `stack` | `bytes` | 非空物品堆的 NBT，最多 262144 字节。 |
| `settings` | `bytes` | 可选的 NBT 复合标签，最多 1024 字节。`Health`、`Age` 和 `PickupDelay` 使用短整型，`Owner` 和 `Thrower` 使用 UUID。默认拾取延迟为十刻。 |

结果： [`handle:entity`](README.md#handles). 预留的实体。如果生成请求随后被拒绝，此句柄可能会失效。

## world_set_biome_remap

只在数据包中替换群系 ID，让玩家在所选世界看到别的群系。该表在刻屏障处生效，并通过 `chunks_biomes` 发送给拥有该世界区块的玩家。所有映射对同时生效，因此可以互换两个群系；同一个 `from_id` 出现多次时，以最后一个为准。每个世界只有一张表：新表会取代旧表，包括其他插件的表，对方不会收到通知，其表也不会恢复。保存的区块不会改变，所属插件卸载或禁用时该表自动清除。传入空缓冲区或不改变任何群系的缓冲区，会清除本插件的表。每次更改都会向该世界的每名玩家发送其所有区块的群系，因此不要每刻都更改。距离玩家超过 33 个区块的区块可能保留发送时的群系，直到再次发送。当 `pairs` 超过 65,536 字节、长度不是 8 字节的倍数或包含越界的群系 ID 时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.178 | global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_biome_remap(uint64_t ctx, uint64_t world, const uint8_t* pairs_ptr, size_t pairs_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `pairs` | `bytes` | 打包的小端 `[u32 from_id, u32 to_id]` 运行时群系 ID 对，最多 8,192 对。ID 是 `id_resolve` 所返回句柄的低 32 位。 |

成功时返回 0。

## world_clear_biome_remap

在刻屏障处清除本插件用 `world_set_biome_remap` 为所选世界设置的群系表，并向拥有该世界区块的玩家重新发送真实群系。其他插件的表保持不变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.178 | global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_clear_biome_remap(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |

成功时返回 0。

## world_feature_preview

将在世界任意位置试放一个地物（feature，例如 `minecraft:oak`）的请求加入队列，不会改变世界。它会加载该位置周围的九个区块，每个世界每刻只试放一个地物。用 `world_edit_read` 跟踪进度，可将它本应放置的方块和方块实体数据读取为 `world_edit` 可接受的行，再用 `world_edit_end` 将其丢弃。每一行都预期原来的方块，因此交给 `world_edit` 后会遵守其他插件的保护框，可以撤销，也不会改动此后已变化的位置。数据包的地物和插件的地物类型同样可用。世界未变时，相同的种子会得到相同的行。这些行并不包含 `/place feature` 的全部效果：不含实体（计为失败），也不含方块刻和相邻方块更新。未知的地物会以停止状态结束，`failed` 为 -1；中途失败的地物则为 -2，两者都没有行。若停止时 `failed` 为 0 或更大，则是空间不足，行并不完整。找不到放置空间的地物会以完成状态结束，通常没有行。ID 没有命名空间或位置在世界之外时返回 `bad_argument`，没有剩余空间，或该插件在该世界已有 64 个预览在等待时，返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 615 | 1.186 | region, global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_feature_preview(uint64_t ctx, uint64_t world, const uint8_t* feature_ptr, size_t feature_len, const uint8_t* pos_ptr, size_t pos_len, int64_t seed, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `feature` | `str` | 地物的 ID，与 `/place feature` 接受的相同。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 试放的位置。 |
| `seed` | `i64` | 其随机选择所用的种子。 |

结果： `i64`. 预览的编号，用法与编辑的编号相同。

## world_template_list

服务器所有者放在 `world-templates` 中的世界模板，可作为 `world_create` 的 `source`。每行一个，依次为名称、一个空格和其 `region` 文件夹最后更改的时间（Unix 毫秒），最新的在前。以后的版本可能会在行尾再加空格和更多内容，因此时间只读到下一个空格为止。该时间是此文件夹中最后一次添加或移除文件的时间，因此就地更新的备份仍保留旧时间。所有者可以把备份放在那里，供插件从中恢复。每次调用都会读取磁盘，因此不要每刻调用。最多列出 4,096 个，超出时不一定是最新的，不包括没有 `region` 文件夹或名称不被 `source` 接受的文件夹。所有者未设置文件夹时返回 `unsupported`，无法读取时返回 `io_error`，插件在本刻等待文件过久时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.186 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_template_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 各行内容，没有模板时为空。

## world_regenerate

先替换快照，再用相同设置重新生成无人的世界。按 `world_snapshot` 的方式轮询。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.188 | global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_regenerate(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## world_set_game_rule

在刻结束时保存仅适用于此维度的规则。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 619 | 1.189 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_game_rule(uint64_t ctx, uint64_t world, const uint8_t* rule_ptr, size_t rule_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `rule` | `str` | 目前仅支持 `minecraft:natural_health_regeneration`。 |
| `value` | `str` | `true`、`false` 或空字符串表示继承。 |

成功时返回 0。

## world_set_border_effects

一起设置边界警告和伤害。所有值必须为有限非负数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 620 | 1.189 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_set_border_effects(uint64_t ctx, uint64_t world, int32_t distance, int32_t ticks, double buffer, double damage);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `distance` | `i32` | 警告距离（格）。 |
| `ticks` | `i32` | 警告时间（刻）。 |
| `buffer` | `f64` | 边界外的安全距离（格）。 |
| `damage` | `f64` | 超出安全距离后每格的伤害。 |

成功时返回 0。

## recovery_watch

开始或停止为此插件记录恢复历史。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 639 | 1.192 | region, global, server, live | `recovery_history` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recovery_watch(uint64_t ctx, uint32_t enabled);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `enabled` | `bool` | 设为 true 开始监视，设为 false 停止。 |

成功时返回 0。

## recovery_query

将恢复查询加入队列。使用 `recovery_result` 读取回复。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 640 | 1.192 | region, global, server, live | `recovery_read` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recovery_query(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `request` | `bytes` | 包含查询的 `kind` 和 `body` 的未命名 NBT 复合标签。 |

结果： `i64`. 此插件专用的请求编号。

## recovery_apply

将需要核对当前状态的恢复请求加入队列。还需要 `world_write` 和 `action_audit`。发放补偿另需 `recovery_compensate`。使用 `recovery_result` 查看结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 641 | 1.192 | region, global, server, live | `recovery_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recovery_apply(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `request` | `bytes` | 包含操作的 `kind` 和 `body` 的未命名 NBT 复合标签。 |

结果： `i64`. 此插件专用的请求编号。仅凭请求已受理还不能确认是否发生了更改。

## recovery_result

按字节范围读取内容固定的 NBT 回复。回复尚未就绪时返回 `not_found`。请求编号已过期或属于其他插件时返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 642 | 1.192 | region, global, server, live | `recovery_read` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_recovery_result(uint64_t ctx, int64_t ticket, int32_t offset, int32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ticket` | `i64` | 此插件从 `recovery_query` 或 `recovery_apply` 获得的请求编号。 |
| `offset` | `i32` | 要读取的第一个字节的位置，从零开始计数。 |
| `limit` | `i32` | 要读取的字节数，范围为 1 到 1,048,576。 |

结果： `bytes`. 返回请求的字节，最多读到回复末尾。如果返回的页短于请求的长度，表示已到末尾，零字节的页也算在内。
