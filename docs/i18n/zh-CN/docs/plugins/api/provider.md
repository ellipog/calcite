---
title: 提供程序函数
description: 接管或包装某个游戏系统，例如生物 AI、权限检查或区块的保存位置。
---

# 提供程序函数

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

声明对游戏系统的包装或替换，并调用下一个提供程序或原版实现。

## provider_claim

声明对某个目标的游戏系统进行包装或替换。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `provider` | `provider` | 提供程序的 ID。 |
| `target` | `str` | 适用目标，例如 `minecraft:overworld` 或 `minecraft:zombie`；留空表示全部。`auth` 的目标留空时仅处理直接离线登录。 |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | 包装或替换。 |
| `priority` | `i32` | 值越大，包装时越先运行，替换时优先获选。 |

结果： [`handle:provider`](README.md#handles). 声明。

## provider_call_next

运行当前操作的下一个提供程序：另一个插件的包装或替换实现，或原版实现。每个操作只可调用一次；在 `mob_ai` 和 `block_rules` 之外，仅当尚未调用 `provider_call_vanilla` 时可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | 当前调用对应的声明。 |
| `input` | `bytes` | 操作的输入，可原样传递或修改。 |

结果： `bytes`. 操作的输出。

## provider_call_vanilla

运行当前操作的原版实现，跳过链中剩余的提供程序。每个操作只可调用一次；在 `mob_ai` 和 `block_rules` 之外，仅当尚未调用 `provider_call_next` 时可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | 当前调用对应的声明。 |
| `input` | `bytes` | 操作的输入。 |

结果： `bytes`. 操作的输出。

## permission_invalidate

玩家或组发生变化后，由当前权限提供程序在权限检查之外调用。回调成功返回时，所有命令权限判定均失效，包括本刻的判定；在线玩家会收到新命令树。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

成功时返回 0。

## goal_remove

按原版类名移除目标驱动型生物的普通目标或攻击目标。对今后生成的所有同类生物生效，已加载的同类生物从下一刻起生效。目标保持原来的顺位，但不再启动；已运行的目标在生物下一次完整目标更新时调用自己的 `stop` 停止。若原版没有此目标名称，返回 `not_found`。若该类型不添加它，或仅在某些状态下添加（例如僵尸能破门时才添加的 `BreakDoorGoal`），仍接受变更，并在该类型添加它时生效，包括以后因武器或难度变化而添加的情况。如果此插件或另一个启用的插件已修改同一目标且优先级相同或任一方为 -1，返回 `conflict`。禁用插件后，下一刻恢复目标。村民等大脑驱动类型和非生物类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | 目标列表或攻击目标列表。 |
| `goal` | `str` | 不含包名的目标类名，例如 `RandomStrollGoal`。骷髅的近战目标是 `MeleeAttackGoal`。 |
| `priority` | `i32` | 该类型添加它时使用的优先级；-1 表示所有优先级。 |

成功时返回 0。

## goal_move

按原版类名调整目标驱动型生物的普通目标或攻击目标的优先级。适用范围与 `goal_remove` 相同，覆盖该类型的所有生物。目标保留该类型添加它时的顺序，选择器也按这个顺序询问，所以调到相同优先级时，前后仍由添加顺序决定。与原版一样，目标只会接管优先级数字更大的运行中目标；同优先级不会相互替换。名称、冲突和禁用效果同 `goal_remove`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | 目标列表或攻击目标列表。 |
| `goal` | `str` | 不含包名的目标类名，例如 `RandomStrollGoal`。 |
| `priority` | `i32` | 该类型添加它时使用的优先级；-1 表示所有优先级。 |
| `to` | `i32` | 新优先级，至少为 0。 |

成功时返回 0。

## goal_add

将插件自己的目标加到目标驱动型生物的目标列表或攻击目标列表中，排在类型自带目标之后。适用范围与 `goal_remove` 相同，覆盖该类型的所有生物。选择器通过 `mob_ai` 的 `goal` 操作运行它，以返回的句柄为目标，无需声明 `mob_ai`。多个插件的目标按加载顺序添加。有插件目标的生物类型只在服务器线程更新，不在工作线程更新；此类生物较多时会增加刻耗时。移除目标或调整优先级不会导致这种开销。禁用插件后，下一个刻移除目标而不调用 `stop`；正在执行它的生物会放弃该目标所控制的路径和攻击目标。村民等大脑驱动类型和非生物类型返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | 目标列表或攻击目标列表。 |
| `priority` | `i32` | 优先级，至少为 0。数字较小的先运行，并接管较大数字的运行中目标的控制。 |
| `flags` | `u32` | 占用的控制：1 移动、2 观察、4 跳跃、8 攻击目标。其他位返回 `bad_argument`。 |
| `every_tick` | `bool` | 是否每刻更新（`requiresUpdateEveryTick`）；否则像大多数原版目标一样隔刻更新。 |

结果： [`handle:provider`](README.md#handles). 目标，用作其 `goal` 调用的对象。

## path_malus_set

为某类生物设置指定寻路类型的惩罚值，对应原版 `setPathfindingMalus`。对今后生成的所有同类生物生效，已加载的个体从下一刻开始生效。此值优先于类型自身以及其目标或导航以后设定的值，例如狼跟随主人时的水惩罚值。-1 禁止路径经过该类型，0 不增加代价，正值会增加每次进入这类方块的代价。与原版一样，生物可站的位置初始为 `blocked`，再用其碰撞箱中惩罚值至少同样大的类型替换；所以若 `blocked` 的惩罚值大于 0，惩罚值更低的位置仍是 `blocked`。已找到的路径保留到重新寻路。寻路不会调用插件，仍在工作线程运行。此插件或其他启用的插件已为同一生物类型和寻路类型设值时，返回 `conflict`。禁用插件后，下一刻恢复该类型默认值。非生物类型返回 `unsupported`，不由寻路驱动的假人和末影龙也是如此。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:zombie`。 |
| `path_type` | [`enum:PathType`](types.md#pathtype) | 寻路类型。 |
| `malus` | `f32` | 惩罚值：有限数且不小于 -1。 |

成功时返回 0。

## path_block_type_set

为某个方块状态（包括自定义方块）覆盖寻路类型，取代由原方块和世界的 `pathfinding` 方块标签确定的类型。自下一刻起对所有生物生效。生物保留已找到的路径，直到重新寻路。相邻方块按原版规则继承影响，例如被设为 `damaging` 的状态旁边的空方块是 `damaging_in_neighbor`。只接受方块自身可具备的类型：`blocked`、`open`、`drop_down`、`powder_snow`、`fence`、`lava`、`water`、`rail`、`fire`、`damaging`、`door_open`、`door_wood_closed`、`door_iron_closed`、`leaves`、`sticky`、`avoid_in_air` 和 `damage_cautious`。其他类型或不存在的方块状态返回 `bad_argument`。此插件或其他启用的插件已为该状态设置类型时，返回 `conflict`。禁用插件后，方块状态在下一刻恢复原类型。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID，例如 `block_states_register` 给出的 ID。 |
| `path_type` | [`enum:PathType`](types.md#pathtype) | 寻路类型。 |

成功时返回 0。

## provider_claim_ops

将受支持的声明限制为指定操作。未声明的操作继续执行调用链。worldgen 区块声明默认仅覆盖 `stage`；启用 `init` 时必须包含 `stage`，启用 `shutdown` 时必须包含 `init`。出生点和结构定位通过阶段掩码选择。其他受支持的声明默认覆盖全部操作。不支持的提供程序返回 `unsupported`，不属于此插件的声明返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | 声明。 |
| `ops` | `u32` | 涵盖的操作，每项用 `1 << op` 表示。值为零或包含提供程序不支持的操作位时返回 `bad_argument`。 |

成功时返回 0。

## storage_claim

为命名目标提供可协商的存储。主机会拒绝空目标和保留名称 `anvil`、`memory`。旧版 `chunk_storage` 声明无法打开绑定了提供者的世界。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, 仅加载阶段 | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 世界可以显式选择的名称。 |
| `format` | `u32` | 绑定记录中使用的非零存储格式版本。 |

结果： [`handle:provider`](README.md#handles). 打开存储实例时使用的声明。

## storage_file_read

读取当前存储中的普通文件。文件不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |

结果： `bytes`. 文件内容。

## storage_file_replace

原子替换当前存储中的普通文件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |
| `data` | `bytes` | 替换内容。 |

成功时返回 0。

## storage_file_rename

在当前存储内原子移动普通文件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `from` | `str` | 源文件名。 |
| `to` | `str` | 目标文件名。 |

成功时返回 0。

## storage_file_remove

删除当前存储中的普通文件。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |

成功时返回 0。

## storage_file_sync

将存储文件或目录持久化。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名，留空则同步存储目录。 |

成功时返回 0。

## storage_file_read_at

从存储中普通文件的 `offset` 处读取最多 `len` 个字节。文件不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |
| `offset` | `u64` | 开始读取的字节位置。 |
| `len` | `u32` | 最多读取的字节数，上限为 16 MiB。 |

结果： `bytes`. 读取到的字节。到达或超过文件末尾时返回空结果。

## storage_file_write_at

从 `offset` 处写入，不截断文件。文件不存在时会创建文件，空隙用零填充。写入不是原子的，也不会同步。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |
| `offset` | `u64` | 开始写入的字节位置。 |
| `data` | `bytes` | 要写入的字节，上限为 16 MiB。 |

成功时返回 0。

## storage_file_size

返回存储中普通文件的大小。文件不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `store` | `u64` | 打开时获得的有效存储句柄。 |
| `name` | `str` | 相对文件名。 |

结果： `u64`. 以字节为单位的文件大小。

## brain_sensor_edit

按名称移除或调整使用 Brain 的生物类型的原生传感器。按注册顺序应用编辑。没有匹配项或目标位置越界时，不修改该 Brain。不支持目标驱动的类型。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:villager`。 |
| `sensor` | `str` | 原生传感器名称，例如 `nearest_living_entities`。 |
| `order` | `i32` | 传感器列表中从 0 开始的目标位置，或用 -1 移除。 |

成功时返回 0。

## brain_behavior_edit

按名称移除或调整使用 Brain 的生物类型的某个活动中的原生行为。按注册顺序应用编辑。没有匹配项或目标位置越界时，不修改该 Brain。不支持目标驱动的类型。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, 仅加载阶段 | `providers` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | `str` | 生物类型，例如 `minecraft:villager`。 |
| `activity` | `str` | 原生活动名称，例如 `core`。 |
| `behavior` | `str` | 原生行为名称，例如 `move_to_target`。 |
| `occurrence` | `u32` | 该名称在活动中的出现序号，从 0 开始。 |
| `order` | `i32` | 活动中从 0 开始的目标位置，或用 -1 移除。 |

成功时返回 0。

## storage_current_handle

返回本次存储调用的有效存储句柄，与 `open` 收到的相同。提供者可以使用它，而不必在调用之间保存句柄。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | 不绑定协议版本 |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

结果： `u64`. 有效的存储句柄。
