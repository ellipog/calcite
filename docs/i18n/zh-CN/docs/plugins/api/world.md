---
title: 世界
description: calcite_v1 世界组中的函数。
---

# 世界

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

世界、高度图、声音和粒子，以及在运行时创建的世界。

## world_by_name

按维度 ID 查找已加载的世界。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 51 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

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
| 52 | 1.0 | region, global, worldgen | 无 | `core` | 不绑定协议版本 |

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
| 53 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_create(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* settings_ptr, size_t settings_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 新维度的 ID，位于插件命名空间中。 |
| `settings` | `bytes` | 一个 NBT 复合标签：字符串 `dimension_type` 和 `generator`（原版噪声设置 ID）、长整数 `seed`、可选字符串 `storage`（默认为 `anvil`，也可以是插件的 `storage_claim` 的名称）和可选字符串 `source`（Anvil 模板名称，仅在使用 `anvil` 且目标不存在时使用）。 |

结果： [`handle:world`](README.md#handles). 等待中的世界。

## world_unload

将卸载插件所创建世界的请求排入 tick 屏障队列，并返回 `pending`。再次调用可查询结果。`conflict` 表示世界内有玩家或世界正忙；插件可先将玩家传送到其他世界，再重试。此调用不会移动玩家，只有将数据持久写入存储后才会成功。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 54 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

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
| 55 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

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
| 56 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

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

在原版通常的 32 格范围内显示粒子。位置必须在调用区域内。需要选项的粒子类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 57 | 1.0 | region | 无 | `core` | 不绑定协议版本 |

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
| 170 | 1.0 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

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
| 190 | 1.1 | global | 无 | `core` | 不绑定协议版本 |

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
| 191 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 192 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 193 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 194 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 195 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 196 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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
| 197 | 1.1 | global | `world_write` | `core` | 不绑定协议版本 |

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

持久保存并卸载空的动态 Anvil 世界，在 tick 线程之外替换其唯一的快照。收到 `pending` 后重复调用查询结果。完成后按名称重新打开世界。`rescue-journal` 开启时（默认开启）返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 199 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_snapshot(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## world_rollback

卸载空的动态 Anvil 世界，在 tick 线程之外恢复其快照。收到 `pending` 后重复调用查询结果。完成后按名称重新打开世界。`rescue-journal` 开启时（默认开启）返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 200 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_rollback(uint64_t ctx, uint64_t world);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 插件的动态 Anvil 世界。 |

成功时返回 0。

## world_delete

卸载空的动态 Anvil 世界，在 tick 线程之外删除世界及其快照。收到 `pending` 后重复调用查询结果。模板保持不变。`rescue-journal` 开启时（默认开启）返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 201 | 1.1 | global | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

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
| 225 | 1.5 | region, global | 无 | `core` | 不绑定协议版本 |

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
| 226 | 1.5 | region, global | `world_write` | `core` | 不绑定协议版本 |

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
| 230 | 1.5 | region | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_restore(uint64_t ctx, uint64_t world, const uint8_t* plan_ptr, size_t plan_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 调用区域所在的世界。 |
| `plan` | `bytes` | 以 NBT 复合标签表示的计划。详见世界与方块指南。 |

结果： `i64`. 插件内的请求编号。只有 `world_restore_result` 能说明是否有任何更改。
