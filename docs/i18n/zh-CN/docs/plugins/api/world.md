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

世界的维度 ID。已关闭的世界在它的 `world_unload` 中，以及在不得不离开它的玩家的 `player_change_world` 中，仍能取得该 ID。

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
| `particle` | `bytes` | 一个无名的二进制 NBT compound：`type` 以及该类型的选项，写法与 `/particle` 相同。自 1.193 起还可包含 `speeds`（三个浮点数，分别用于各坐标轴，取代 `speed`）和 `randomization`（`default`、`alternative` 或 `alternative_with_speed`）。 |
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

读取已加载世界中的一条游戏规则。各世界共用规则，但 `pvp` 和 `spawn_mobs` 返回 `world_set_pvp` 和 `world_set_spawning`，或在插件创建的世界中用 `/gamerule` 为该世界设置的值。服务器没有该规则，或其实验性内容未启用时，返回 `not_found`；世界未加载时返回 `stale_handle`，世界仍在打开时返回 `pending`，世界未能打开时返回 `io_error`，句柄不是世界的句柄时返回 `bad_handle`，插件加载期间返回 `wrong_phase`。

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

## world_look

读取已加载世界的一个部分，并计入本次调用和之前的调用对它所做的更改。`time` 包含所依据的时钟 `clock`（如果有）、该时钟的刻数 `time`（没有时钟时为 0）、时钟是否停住 `paused`、运行速度 `rate`、`game_time`、昼夜不变时的 `fixed`、天空亮到无法睡觉时的 `bright`，以及阳光会点燃怪物时的 `burns`。`weather` 包含 `raining`、`thundering`，以及晴天 `clear`、降雨 `rain` 和雷暴 `thunder` 还会持续的刻数。`rules` 包含服务器的游戏规则，开关类规则为 byte。`settings` 包含 `dimension_type`、`seed`、`difficulty`、`hardcore`、`pvp`、`spawning`、`sea_level`、`logical_height`、`scale`、`ambient_light`、`sky_light`、`ceiling`、`flat`、`autosave`、`view_distance`、`simulation_distance`、`structures`（会生成结构时为 1）、`weather`（可以下雨时为 1），以及传给 `world_open` 的 `made` 和 `without`（没有时为 0）。`spawning` 包含 `monsters` 和 `animals`（会自然生成时为 1），以及 `limits` 和 `every`，即每名玩家对应的数量上限和每隔多少刻再生成，依次对应 `monster`、`creature`、`ambient`、`axolotls`、`underground_water_creature`、`water_creature` 和 `water_ambient`。`ticks` 包含服务器的刻速率 `rate`、是否冻结 `frozen` 或冲刺 `sprinting`、剩余的 `steps` 和 `sprint`、最近各刻的用时 `times` 及其平均值 `average`（纳秒）。`raids` 包含 `raids`，每项有编号 `raid`、`started`、`status`（`ongoing`、`victory`、`loss` 或 `stopped`）、`ticks`、`omen`、`waves` 中已出现的波数 `spawned`、`pos`、`heroes` 的 UUID、`raiders` 的句柄及其生命值总和 `health`。在有末影龙战斗的世界中，`battle` 包含 `killed`、`previously_killed`、`dragon` 的 UUID、返回传送门的位置 `portal`、复活阶段 `stage`（0 到 4）、尚未出现的 `gateways` 数量，以及用来复活它的 `crystals` 的 UUID。两者都有 `bar`，即玩家屏幕上的 Boss 栏：`title`，数字 `color` 和 `style`，`flags`，为 1 天空变暗、2 音乐、4 迷雾之和，`visible`，`progress`，以及能看到它的 `players` 的 UUID。`border` 包含超出 `buffer` 后每个方块的 `damage`、`warning_distance`，以及以刻为单位的 `warning_time`。`spawn` 包含 `pos`、`yaw` 和 `pitch`；未给该世界设置时只有 `height`，即其生成器会放置它的 Y。`spawn` 还用 `first` 表示玩家是否最先来到该世界。`generator` 包含 `stem`（世界的 `type` 和 `generator`，格式与数据包中的维度相同）、`seed`、`structures` 和 `server`，服务器自己创建的世界的 `server` 为 1。`chunks` 包含已加载的区块 `loaded` 和保持加载的区块 `forced`，按 `x & 0xFFFFFFFF | z << 32` 打包。对其他部分返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 702 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_look(uint64_t ctx, uint64_t world, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `part` | `str` | 哪个部分。 |

结果： `bytes`. 该部分，为一个 NBT compound。

## world_change

在调用成功后的刻屏障更改已加载世界的某个方面。`world_look` 会立即反映。对不存在的游戏规则返回 `not_found`，对该世界没有的时钟或天气返回 `unsupported`，对其他无法做到的内容返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 703 | 1.193 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_change(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 已加载的世界。 |
| `act` | `bytes` | 一个 NBT compound，其中 `act` 说明做什么。`rule` 把服务器的游戏规则 `rule` 设为 `value`，开关类规则为 1 或 0；若为 `pvp` 或 `spawn_mobs` 且世界由插件创建，则设置该世界自己的规则。`time` 把世界的时钟设为 `time` 刻。`weather` 设置 `raining`、`thundering`，以及晴天 `clear`、降雨 `rain` 和雷暴 `thunder` 还会持续的刻数。`spawn` 用 `pos`、`yaw` 和 `pitch` 设置出生点，玩家只在主世界中出生于此。`first` 为 1 时，玩家此后最先来到该世界。`border` 设置 `damage`、`buffer`、`warning_distance` 和 `warning_time`。`clock` 用 `paused` 停住世界的时钟，或改变其 `rate`。`autosave` 决定世界是否自动保存。`distances` 设置玩家在其中的可视距离 `view` 和围绕玩家运行的距离 `simulation`，为 2 到 32 个区块，-1 表示用服务器自己的。`spawning` 设置 `monsters` 和 `animals` 是否自然生成，以及某一 `category`（如 `minecraft:monster`）的 `limit` 和 `every`，-1 表示用游戏自己的。`ticks` 设置服务器的刻速率 `rate`，用 `frozen` 冻结，并让它在冻结时运行 `steps` 刻，或以 `sprint` 冲刺若干刻，0 表示停止。`raid` 设置编号为 `raid` 的袭击的 `omen` 和 `waves`。`battle` 设置 `previously_killed`；用 `respawn` 让末影龙回来，使用这些 UUID 的 `crystals` 或传送门周围的水晶；把复活推进到某个 `stage`（0 到 4），或用 -1 结束；用 `reset` 恢复塔上的水晶；创建一个 `gateway`，有 `pos` 时就在那里；并创建返回传送门 `portal`，为 1 时是打开的。`bar` 更改编号为 `raid` 的袭击的 Boss 栏，没有编号时更改末影龙战斗的：可以更改该栏所含的任何一项，并用玩家 UUID 列表 `add` 和 `remove` 决定显示给谁。`game_event` 在三个 double `at` 处产生游戏事件 `event`（如 `minecraft:step`），供幽匿方块听到；带有 `by` 时，视为由该句柄的实体产生。`force` 在 `forced` 为 1 时让区块 `x`、`z` 保持加载，为 0 时将其释放。`ticket` 按 `held` 为该插件做同样的事，直到被释放或插件停止。`load` 在之后的刻中加载区块 `x`、`z`，不久后再释放：`chunk_loaded` 会说明它何时就绪。`inhabited` 把玩家在附近停留的刻数设为 `ticks`。`resend` 把它再次发送给拥有它的玩家。`save` 保存各个世界。`weather` 和 `border` 中省略的内容保持不变。 |

成功时返回 0。

## feature_look

某个 feature（例如一棵树）在某处会放置什么，但不实际放置。每次的结果都不同。周围未加载的区块视为空气。无法读取方块时返回值与 `block_get` 相同，对不存在的 feature 返回 `not_found`，方块多到放不下时返回 `budget_exceeded`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 704 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_feature_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* feature_ptr, size_t feature_len, uint32_t is_placed, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 位置。 |
| `feature` | `str` | feature 的 ID。 |
| `is_placed` | `bool` | 是否为已放置 feature 的 ID，它会自行在该位置周围选择地点。 |

结果： `bytes`. 一个 NBT compound：会放置在那里时为 1 的 `placed`，依次列出每个方块的 X、Y、Z 和状态的 `blocks`，方块实体列表 `data`，每个含 `pos` 和 `data`，以及实体数据 `entities`。

## chunk_look

在不加载区块的情况下读取它当前状况的一部分。`state` 有 `loaded`、`generated`、`forced`、玩家在附近停留的刻数 `inhabited`，表示哪些部分会运行游戏刻的 `ticking`（0 为无，1 为方块，2 为实体也运行），以及让它保持加载的插件的 ID `tickets`。超平坦世界中没有放置过任何东西的区块不会保存，因此只有服务器启动后加载过的才算 `generated`。`contents` 有 `block_entities`，依次为每个方块实体的 X、Y 和 Z。`viewers` 有 `players`，即客户端拥有该区块的玩家的句柄。`structures` 有 `structures`，即延伸到其中的结构的列表，每个都有其 `id`、起始区块的 `x` 和 `z`，以及 `pieces`，即每个部件的最低角和最高角，每个六个数。对其他部分返回 `bad_argument`。原生插件查询未加载区块的 `state` 时会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 705 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_look(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |
| `part` | `str` | 哪一部分。 |

结果： `bytes`. 该部分，一个 NBT compound。

## chunk_layer

一次调用返回整个已加载区块的方块、生物群系或光照。区块未加载时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 706 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunk_layer(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t layer, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunk_x` | `i32` | 区块的 X。 |
| `chunk_z` | `i32` | 区块的 Z。 |
| `layer` | [`enum:ChunkLayer`](types.md#chunklayer) | 读取哪一种。 |

结果： `bytes`. 从最低处开始的各个区段。每个区段以一个字节开头：1 表示后面是整个区段共用的一个值，0 表示每个方块各有一个值，索引为 `(y * 16 + z) * 16 + x`。方块是小端 `u32`，即其状态，生物群系也是小端 `u32`，即其注册表编号，光照等级是一个字节。

## world_open

在调用等待期间打开一个世界；没有这个名称的世界时会创建它。在这次调用的剩余时间里就可以使用它。以前打开过的世界保留创建时的设置，不受这次给出的设置影响。这些设置在其 `data/minecraft/world_gen_settings.dat` 中，因此插件在世界关闭期间对它的修改会生效。新世界的出生点与原版为新世界选择的位置相同，除非插件自己生成其中的部分地形。如果同名世界已经打开，返回 `conflict`；无法创建或读取时返回 `io_error`，原因写入日志；正在对世界做其他工作时返回 `wrong_phase`，例如在方块自行变化的事件中。原生插件、录制和回放会得到 `unsupported`，它们用 `world_create` 打开世界。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 708 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_open(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 世界的 ID，可以在任何命名空间中。 |
| `settings` | `bytes` | 一个 NBT 复合标签：字符串 `dimension_type`、字符串 `generator`（噪声设置 ID、`minecraft:flat`，或包含所有方块状态的世界 `minecraft:debug`）、长整数 `seed`、复合标签 `flat`（超平坦世界的设置，格式与 `server.properties` 中的 `generator_settings` 相同）、可选的字符串 `biome`（使用噪声设置的世界中唯一的生物群系），以及可选的字节 `structures`，为 0 时世界中没有结构。可以用字符串 `like` 指定一个已加载的世界，代替 `dimension_type`、`generator`、`seed` 和 `flat`。也可以用复合标签 `stem` 代替 `dimension_type`、`generator` 和 `flat`，但不能与 `like` 同时使用：它包含世界的 `type` 和 `generator`，格式与数据包中的维度相同。字节 `temporary` 为 1 时，世界会在关闭时删除，若服务器崩溃则在下次启动时删除；此时若已有保存过的同名世界，则返回 `io_error`，并且 `world_load` 和 `world_unload` 都不会通知这个世界。整数 `made` 是插件自己生成的部分，用 `1 << stage` 表示 `WorldgenStage` 的 `biomes`、`terrain` 和 `surface_and_carvers` 阶段：有区块等待插件时，会用 `terrain_wanted` 通知。整数 `without` 是原版不生成的部分：1 为噪声，2 为地表，4 为洞穴，8 为地物以及构成结构的方块，16 为区块自带的生物。两者都不随世界保存，打开时不给出它们，世界就由原版生成。复合标签 `rules` 用值为 1 或 0 的字节给出 `pvp`、`spawn_mobs` 或两者，新世界会单独拥有这些值。已存在的世界或从旧世界复制来的世界保留原有的值。字符串 `older` 是插件在 26.1 之前的 Bukkit 服务器上创建的世界的名称，其文件夹位于服务器世界旁边。如果 `name` 还没有文件夹，服务器会按当前的目录结构复制该文件夹，保留其种子、出生点、时间、天气、难度、边界和区块票据，然后打开副本。旧文件夹绝不会被修改。无法复制时返回 `io_error`；有玩家在线而复制超过十秒时也是如此。它需要 `whole_world`，没有时返回 `denied`。 |

结果： [`handle:world`](README.md#handles). 该世界。

## world_close

在调用等待期间关闭一个由插件打开的世界。有 `whole_world` 时，也可以关闭服务器自己的下界或末地，它们会通过 `world_open` 或在下次启动时按原样重新打开。之后它的句柄就不再存在。调用在此之前所做的会先完成：被它送往其他世界的玩家已经离开；使用 `save` 时，它在其中所做的更改也会保存。调用结束后，插件会收到这些玩家的 `player_change_world`。世界里有玩家时返回 `conflict`，主世界，以及没有该权限时的下界和末地返回 `denied`，无法保存时返回 `io_error`，其他情况与 `world_open` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 709 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_close(uint64_t ctx, uint64_t world, uint32_t save);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 该世界。 |
| `save` | `bool` | 是否保存其中的更改。如果不保存，再次打开时它就是上次保存时的样子；服务器每隔几分钟会自动保存世界。 |

成功时返回 0。

## terrain_next

在本插件用 `made` 打开的世界中，下一个等待本插件的区块。区块工作线程会一直等待，直到 `terrain_make` 给出回应。没有区块等待时返回 `not_found`。有区块等待时，事件 `terrain_wanted` 会通知。`chunk_load` 无法等待这样的区块，会返回 0：这时插件先生成正在等待的内容，再重新加载。原生插件会得到 `unsupported`：它们用 `worldgen` 提供者生成地形。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 710 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_next(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 复合标签：长整数 `id`，字符串 `name`（世界的 ID），整数 `x` 和 `z`，整数 `stage`（一个 `WorldgenStage`），整数 `min_y` 和 `height`，字节数组 `biomes`，以及在原版已经生成了部分内容时的字节数组 `blocks`，两者的格式都与 `terrain_make` 接受的相同。

## terrain_make

为 `terrain_next` 给出的区块提供方块和生物群系，并让它继续生成。区块已不再等待时返回 `not_found`；方块或生物群系不符合这个世界的区块时返回 `bad_argument`，区块会继续等待。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 711 | 1.193 | region, global, server, live | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_terrain_make(uint64_t ctx, uint64_t id, const uint8_t* blocks_ptr, size_t blocks_len, const uint8_t* biomes_ptr, size_t biomes_len, uint32_t again);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `u64` | 区块的 `id`。 |
| `blocks` | `bytes` | 区块的方块，从最低的区块段开始依次排列；留空则不更改。每个区块段以一个字节开头：为 1 时后面是整个区块段共用的一个状态，为 0 时后面是每个方块各一个状态，索引为 `(y * 16 + z) * 16 + x`。状态是小端序的 `u32`。 |
| `biomes` | `bytes` | 格式相同的生物群系，每个区块段 64 个，每个方向每 4 个方块一个，索引为 `(y * 4 + z) * 4 + x`；留空则不更改。 |
| `again` | `bool` | 是否还要为世界中的其他区块向插件请求这个阶段。否则它们从此保持原样。 |

成功时返回 0。

## loot_look

用插件自己的随机数从某个战利品表抽取出的内容，但不放到任何地方。对不存在的表返回 `not_found`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 712 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_loot_look(uint64_t ctx, uint64_t world, const uint8_t* roll_ptr, size_t roll_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 抽取所在的世界。 |
| `roll` | `bytes` | 一个 NBT 复合标签，含 `table` 的 ID，以及抽取位置 `pos`，为三个双精度数。没有 `pos` 时只返回该表的 `type`。`random` 是所用随机数的状态，为长整数；`luck` 为浮点数；`this` 是战利品所属实体的句柄，`killer` 是杀死它的玩家的句柄。`filled` 会把内容分散到容器的槽位中：每个槽位一个字节，已有物品处为 1。 |

结果： `bytes`. 一个 NBT 复合标签：该表的 `type`，物品堆 `items`，给出 `filled` 时每个物品堆所在的槽位 `slots`，放不下时为 1 的 `over`，以及随机数之后的状态 `random`。

## template_read

按文件中的样子读取一个结构模板：来自数据包，或来自世界的 `generated` 文件夹。对不存在的模板返回 `not_found`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 713 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_template_read(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 模板的 ID，例如 `minecraft:igloo/top`。 |

结果： `bytes`. 该模板，为一个 NBT 复合标签。

## template_look

某个结构模板在某处会放置什么，但不实际放置。未加载的区块视为空气。对不合理的模板返回 `bad_argument`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 714 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_template_look(uint64_t ctx, uint64_t world, const uint8_t* template_ptr, size_t template_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `template` | `bytes` | 一个 NBT 复合标签，含模板及其放置方式。`size` 是它沿 X、Y、Z 的方块数，每个方向最多 96；`states` 是各方块的状态，先沿 X，再沿 Z，再沿 Y，保持方块不变处为 -1。`data` 列出方块实体，每个含它在 `states` 中的位置 `at` 和 `data`；`entities` 列出实体，每个含三个双精度数的 `pos`、三个整数的 `block` 和 `data`。`pos` 是第一个角的位置，`rotation` 为 `none`、`clockwise_90`、`180` 或 `counterclockwise_90`，`mirror` 为 `none`、`left_right` 或 `front_back`，`integrity` 是保留的方块比例，0 到 1，由长整数 `seed` 选定，`with_entities` 为 0 时不含实体。 |

结果： `bytes`. 一个 NBT 复合标签：`placed`，会放置时为 1；`from` 和 `size`，它占据的范围；`states`，范围内每个方块会变成什么，顺序相同，不变处为 -1；`beside`，周围随之变化的每个方块的 X、Y、Z 和状态；`data`，方块实体列表，每个含 `pos` 和 `data`；`entities`，带有 `Pos` 的实体数据；以及 `random`，用于选定的随机数之后的状态。

## map_look

读取一张地图的一部分。`view` 有中心 `x` 和 `z`，0 到 4 的 `scale`，所属世界的 ID `dimension`，是否显示玩家以及远处玩家的 `tracking` 和 `unlimited`，`locked`，以及由插件绘制时该插件的 ID `drawn`。`picture` 有 `colors`，即 128 乘 128 个像素逐行各一个字节，以及上面的标记 `icons`，每个含 `minecraft:map_decoration_type` 中的 ID `type`，-128 到 127 的 `x` 和 `y`，0 到 15 的 `rotation`，以及可能有的 `name`。对不存在的地图返回 `not_found`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 715 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_map_look(uint64_t ctx, int32_t map, const uint8_t* part_ptr, size_t part_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `map` | `i32` | 地图的编号，即物品在 `minecraft:map_id` 中的值。 |
| `part` | `str` | 哪一部分。 |

结果： `bytes`. 该部分，为一个 NBT 复合标签。

## map_change

立即创建或更改一张地图。对不存在的地图返回 `not_found`。只有 WebAssembly 插件可以这样做：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 716 | 1.193 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_map_change(uint64_t ctx, const uint8_t* act_ptr, size_t act_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `act` | `bytes` | 一个 NBT 复合标签，其 `act` 说明要做什么。`make` 创建一张 `world`（句柄）中以 `x`、`z` 为中心的地图，其 `scale`、`tracking` 和 `unlimited` 与 `map_look` 中的相同。`explore` 创建一张像探险家地图那样显示地形轮廓的地图，以 `world` 的 `x`、`z` 为中心，使用 `scale`。`set` 把给出的 `x`、`z`、`scale`、`world`、`tracking`、`unlimited` 和 `locked` 设给 `map`。`draw` 用 `drawn` 说明是否由插件自己绘制 `map`。服务器不会向任何人发送这样的地图：`map_wanted` 会向插件索取，插件用 `entity_act` 的 `show_map` 来显示它。 |

结果： `bytes`. 一个 NBT 复合标签，含 `map` 的编号。

## structure_look

在某处生成的结构会在一个区块中放置什么，但不实际放置。这是世界种子为该处给出的结构，不受生物群系限制。在同一 tick 内依次查询各区块时，始终是同一个结构，其各部分保持第一个区块所定的高度。未加载的区块视为空气。对不存在的结构返回 `not_found`，对世界之外的位置返回 `bad_argument`，区块中的方块多到放不下时返回 `budget_exceeded`。只有 WebAssembly 插件可以查询：原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 735 | 1.193 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_structure_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* structure_ptr, size_t structure_len, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 位置。结构从该位置所在的区块开始。 |
| `structure` | `str` | 结构的 ID。 |
| `chunk_x` | `i32` | 区块的 X。任何区块的结果都有 `box`，包括结构不在其中的区块。 |
| `chunk_z` | `i32` | 区块的 Z。 |

结果： `bytes`. 一个 NBT compound：结构可以位于那里时为 1 的 `placed`；`box`，整个结构的最低角和最高角；以及它会在该区块中放置的内容：与 `feature_look` 形式相同的 `blocks`、`data` 和 `entities`。

## data_upgrade

把旧版 Minecraft 保存的世界中的一部分转换为当前版本保存的形式。`kind` 为 `block_state`、`block_entity`、`entity`、`chunk`、`player` 或 `structure`，也可以是 `item_name` 或 `biome`，它们的 ID 放在 `id` 中。区块可以在 `__context` 中用 `dimension` 给出所在维度，与 Minecraft 的做法相同。已经是当前版本的数据原样返回。种类不存在，或 Minecraft 无法升级该数据时，返回 `bad_argument`。物品堆请使用 `item_upgrade`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 736 | 1.193 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_upgrade(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* data_ptr, size_t data_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | `str` | 数据的种类。 |
| `data` | `bytes` | 该部分的数据，采用该版本结构的 NBT 复合标签。 |
| `version` | `i32` | 该版本的数据版本，例如 1.20.4 为 3700。 |

结果： `bytes`. 该部分的数据，为 NBT 复合标签。

## chunks_load

像 `chunk_load` 加载一个区块那样，在返回之前加载多个区块，并同时生成其中的新区块。超过 4096 个时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 737 | 1.193 | server | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_chunks_load(uint64_t ctx, uint64_t world, const uint8_t* chunks_ptr, size_t chunks_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 世界。 |
| `chunks` | `bytes` | 每个区块的 X 和 Z，均为小端 `i32`。 |

结果： `u32`. 其中现在已加载的数量。服务器无法等待，或在本刻中已等满允许的时间时，会少于请求的数量。

## world_move_out

在调用等待期间，把一个未打开的世界的文件夹移到插件的数据文件夹中。用于以同一名称创建新世界时保留旧世界的插件。移动一步完成，因此服务器中途停止时，世界只会在其中一处。如果数据文件夹在另一个磁盘上，则先复制再删除，在两者之间停止时两处都会保留。对于不是由服务器创建的文件夹，插件还需要 `whole_world`。该路径已有内容时返回 `conflict`；没有该世界或路径的上级文件夹不存在时返回 `not_found`；其他情况与 `world_remove` 和 `data_folder_make` 相同。原因见 `last_error`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 762 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_move_out(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 世界的 ID，可以是任何命名空间。 |
| `path` | `str` | 文件夹在数据文件夹中的位置，规则与 `data_folder_make` 相同。 |

成功时返回 0。

## world_remove

在调用等待期间删除一个未打开的世界的文件夹。之后该名称可以用于新的世界。它会先一步移到别处，因此服务器中途停止时，世界要么完整保留，要么已被删除。对于不是由服务器创建的文件夹，例如手动复制进来的，插件还需要 `whole_world`。没有该文件夹时返回 `not_found`；没有该权限或是主世界时返回 `denied`；世界已打开或正在打开、由存储提供者保存，或其文件夹中有另一个世界或链接时返回 `conflict`；磁盘出错时返回 `io_error`；其他情况与 `world_open` 相同。原因见 `last_error`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 767 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_remove(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 世界的 ID，可以是任何命名空间。 |

成功时返回 0。

## world_clone

在调用等待期间把一个世界的文件夹复制为新的名称。它的区块、生物、兴趣点和数据以及创建时的设置会一并复制，用 `world_open` 打开副本。已打开的世界会先保存。副本在旁边制作完成后整个移入，因此服务器中途停止时不会留下残缺的副本。对于不是由服务器创建的文件夹，插件还需要 `whole_world`。没有该世界时返回 `not_found`；新名称已被使用或该世界由存储提供者保存时返回 `conflict`；无法保存或磁盘出错时返回 `io_error`；其他情况与 `world_remove` 相同。原因见 `last_error`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 768 | 1.193 | server | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_clone(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `from` | `str` | 要复制的世界的 ID，无论是否打开。 |
| `to` | `str` | 副本的 ID，可以是任何命名空间。 |

成功时返回 0。
