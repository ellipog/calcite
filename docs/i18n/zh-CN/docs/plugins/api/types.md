---
title: 类型
description: calcite_v1 的枚举及批量记录布局。
---

# 类型

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

## 枚举 {#enums}

枚举以 `u32` 跨越 ABI。标志枚举是由其值构成的位集合。

### LogLevel

日志行的严重程度。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `trace` | 0 | 追踪问题的细节。 |
| `debug` | 1 | 调试细节。 |
| `info` | 2 | 正常运行。 |
| `warn` | 3 | 需要管理员关注。 |
| `error` | 4 | 有操作失败。 |

### GameMode

玩家的游戏模式。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `survival` | 0 | 生存模式。 |
| `creative` | 1 | 创造模式。 |
| `adventure` | 2 | 冒险模式。 |
| `spectator` | 3 | 旁观模式。 |

### Registry

解析或注册命名空间标识符的注册表。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `block` | 0 | 方块。 |
| `item` | 1 | 物品。 |
| `entity_type` | 2 | 实体类型。 |
| `block_entity_type` | 3 | 方块实体类型。 |
| `fluid` | 4 | 流体。 |
| `biome` | 5 | 生物群系。 |
| `dimension_type` | 6 | 维度类型。 |
| `sound_event` | 7 | 声音事件。 |
| `particle_type` | 8 | 粒子类型。 |
| `mob_effect` | 9 | 生物状态效果。 |
| `enchantment` | 10 | 魔咒。 |
| `data_component_type` | 11 | 数据组件类型，以及各自的网络和 NBT 编解码器。 |
| `menu` | 12 | 菜单（界面）类型。 |
| `recipe_type` | 13 | 配方类型。 |
| `recipe_serializer` | 14 | 配方序列化器。 |
| `command_argument_type` | 15 | 命令参数类型。 |
| `damage_type` | 16 | 伤害类型。 |
| `potion` | 17 | 药水。 |
| `attribute` | 18 | 实体属性。 |
| `game_event` | 19 | 游戏事件，例如幽匿振动。 |
| `density_function` | 20 | 世界生成用的密度函数。 |
| `structure` | 21 | 世界生成用的结构。 |
| `loot_table` | 22 | 战利品表。 |
| `dimension` | 23 | 维度（level stem）。 |
| `villager_profession` | 24 | 村民职业。 |

### Heightmap

原版的高度图类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `world_surface_wg` | 0 | 生成过程中最高的非空气方块。 |
| `world_surface` | 1 | 最高的非空气方块。 |
| `ocean_floor_wg` | 2 | 生成过程中阻挡移动的最高方块。 |
| `ocean_floor` | 3 | 阻挡移动的最高方块。 |
| `motion_blocking` | 4 | 阻挡移动或含有流体的最高方块。 |
| `motion_blocking_no_leaves` | 5 | 与 `motion_blocking` 相同，但不计树叶。 |

### BlockUpdate

以原版 `setBlock` 标志表示如何应用方块变更。通常同时使用 `neighbors` 和 `clients`。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `neighbors` | 1 | 更新相邻方块。 |
| `clients` | 2 | 向客户端发送变更。 |
| `invisible` | 4 | 不在客户端重新渲染。 |
| `immediate` | 8 | 立即在客户端重新渲染。 |
| `known_shape` | 16 | 跳过相邻方块的形状更新。 |
| `suppress_drops` | 32 | 被替换的方块不产生掉落物。 |
| `move_by_piston` | 64 | 方块正由活塞移动。 |
| `skip_shape_update_on_wire` | 128 | 跳过该方块周围的红石线形状更新。 |
| `skip_block_entity_sideeffects` | 256 | 移除方块实体时不执行其移除逻辑，例如容器不会掉落其中的物品。 |
| `skip_on_place` | 512 | 不运行新方块的 `onPlace`。 |

### Priority

同一事件或数据包的多个处理器之间的运行顺序。优先级相同时，先运行依赖项，再按 ID 顺序运行插件。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `early` | 0 | 最先运行。可以更改或取消结果。 |
| `normal` | 1 | 默认优先级。可以更改或取消结果。 |
| `late` | 2 | 在 `normal` 之后。可以更改或取消结果。 |
| `observe` | 3 | 最后运行，可查看最终结果，但不能更改。 |

### PermissionDefault

没有权限提供方另作规定时，谁拥有某个权限节点。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `everyone` | 0 | 所有玩家。 |
| `op_level_1` | 1 | 等级 1 及以上的管理员。 |
| `op_level_2` | 2 | 等级 2 及以上的管理员。 |
| `op_level_3` | 3 | 等级 3 及以上的管理员。 |
| `op_level_4` | 4 | 等级 4 的管理员。 |
| `nobody` | 5 | 在授予前无人拥有权限。 |

### DataOwner

存储记录归谁所有，并随谁迁移（D36）。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 插件的全局实例。键为 0。 |
| `player` | 1 | 玩家，以玩家句柄标识，按 UUID 存储。 |
| `entity` | 2 | 实体，以实体句柄标识，按 UUID 存储。 |
| `chunk` | 3 | 以区块句柄标识的区块，随区域的拆分和合并迁移。 |
| `world` | 4 | 世界，以世界句柄标识。 |

### Lifetime

存储记录的保留期限。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `saved` | 0 | 随自动保存和关服一同保存到世界旁，也写入救援日志。 |
| `session` | 1 | 保存在内存中，直到所有者离开或服务器停止；热重启时会保留。 |

### TaskOwner

计划任务随哪个对象迁移。任务触发时，在其所有者当时所在的区域内运行。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 全局实例。键为 0。 |
| `player` | 1 | 玩家，在其登出时丢弃。 |
| `entity` | 2 | 实体，在移除时丢弃。 |
| `chunk` | 3 | 区块，在卸载时丢弃。 |

### MessageTarget

消息的去向。消息在同步屏障处投递，先按发送方 ID 升序，再按发送顺序（D50）。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 插件的全局实例。键为 0。 |
| `player` | 1 | 玩家所在的区域。 |
| `entity` | 2 | 实体所在的区域。 |
| `chunk` | 3 | 区块所在的区域。 |

### ProviderMode

提供方如何接管游戏系统。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `wrap` | 0 | 包裹下一个提供方，可用 `provider_call_next` 调用它。多层包裹按优先级顺序组合。 |
| `replace` | 1 | 完全替换目标所用的系统。每个目标只有一个胜出的插件；发生冲突时记录日志，并通过聊天通知管理员。 |

### VirtualKind

仅存在于数据包中的对象类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `fake_block` | 0 | 代替实际方块显示的方块。 |
| `fake_entity` | 1 | 仅存在于数据包中的实体，包括展示实体。 |
| `hologram` | 2 | 悬浮于指定位置的多行文本。 |
| `boss_bar` | 3 | Boss 血条。 |
| `scoreboard` | 4 | 在不更改世界计分板的情况下显示的侧栏计分项或队伍。 |
| `tab_list` | 5 | 玩家的 Tab 列表中的一条虚拟条目。 |
| `dialog` | 6 | 对话框界面。 |
| `camera` | 7 | 玩家观察场景时所处的摄像机位置。 |
| `world_border` | 8 | 仅向该玩家显示的世界边界。 |

### FileOp

异步文件操作在插件自己的目录中执行的动作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `read` | 0 | 读取整个文件。 |
| `write` | 1 | 以原子操作替换文件。 |
| `append` | 2 | 追加到文件末尾。 |
| `delete` | 3 | 删除文件。 |
| `list` | 4 | 列出目录中的名称，每行一个。 |

### SocketKind

异步套接字的类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `tcp` | 0 | TCP 连接。 |
| `udp` | 1 | UDP 套接字。 |
| `websocket` | 2 | WebSocket 连接。 |

### ProtocolState

协议的连接状态。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `handshake` | 0 | 握手阶段。 |
| `status` | 1 | 状态查询。 |
| `login` | 2 | 登录阶段。 |
| `configuration` | 3 | 配置阶段。 |
| `play` | 4 | 游戏阶段。 |

### Direction

数据包传输的方向。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `serverbound` | 0 | 从客户端发往服务器。 |
| `clientbound` | 1 | 从服务器发往客户端。 |

### CallKind

宿主调用插件的 `calcite_v1_on_call` 的原因。如果有输入，用 `invocation_input` 读取。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `event` | 0 | 事件。目标是事件 ID。仅当同一插件以多个优先级订阅同一事件时，高 32 位存储优先级加一。输入是包含事件字段的 NBT 复合标签。 |
| `command` | 1 | 命令。目标是命令句柄，输入是存为 NBT 复合标签的命令参数。 |
| `task` | 2 | 任务触发。目标是传给 `task_schedule` 的回调编号，输入是捕获的数据。 |
| `message` | 3 | 收到消息。目标是频道，输入是消息的负载。 |
| `provider` | 4 | 提供方操作。目标是提供方句柄；对于 `mob_ai` 的 `goal` 操作，目标改为 `goal_add` 返回的句柄。操作和输入由该提供方的操作定义。 |
| `service` | 5 | 其他插件调用了导出的服务。目标是服务句柄。输入依次为小端 u32 函数索引、调用插件 ID 的单字节长度和对应字节，最后是调用方提供的输入。服务在为调用方执行操作前会检查其 ID。 |
| `async` | 6 | 异步操作完成。目标是回调编号；用 `async_result` 读取结果。 |
| `packet` | 7 | 被拦截的数据包。目标是订阅句柄；用 `packet_read` 读取数据包。 |
| `config_task` | 8 | 配置任务的一步。目标是任务句柄。开始时，输入是客户端的频道列表，以 NUL 分隔，列表可以为空。回复时，输入是以协议字符串编码的频道，后接负载。 |
| `reload` | 9 | 插件已热重载：新版的 `calcite_v1_on_load` 成功运行，且新版已经接管。目标为 0，输入是用 UTF-8 编码的旧版本号。 |
| `rpc` | 10 | 管理服务器客户端调用了通过 `rpc_register` 注册的方法。目标是方法句柄，输入是请求的 `params` JSON 文本，没有参数时为空。用 `invocation_output` 设置的结果是 JSON 文本，未设置时回复 `null`。负状态码返回错误 -32603，将最多 1 KiB 的输出文本作为 `data`，与服务失败一样不算故障。发生 panic 或因预算耗尽而停止时，返回同一错误但不带 `data`。 |
| `callback` | 11 | 由 `callbacks` 指定的自定义方块或实体类型回调，在注册该类型的插件中调用。目标是该类型的注册表条目句柄。输入先是以小端 u32 编码的 `BlockCallback` 或 `EntityCallback` 位，然后是该回调指定的布局。它在刻线程上、方块或实体所在的区域内运行，计入刻预算。玩家行动时运行 `use`、`break` 和 `interact`；实体回合结束时运行其 `tick`；触发步骤结束时，按触发顺序运行方块的 `neighbor`、`place`、`tick` 和 `random_tick`。可用 `block_get`、`blocks_read` 和 `world_top_y` 读取该区域内的方块。返回值可以为空；对于 `use` 和 `interact`，可以返回一个字节，值为 1 时表示插件已处理，不再运行模板自身的逻辑；对于 `neighbor`、`tick`、`random_tick` 和 `place`，可以返回小端 u32，表示延迟 1 到 72000 刻，在该位置仍为同一方块状态时安排一次刻更新。其他返回值均视为失败，失败后不再执行任何操作。 |

### BlockCallback

自定义方块的回调，每种回调各占一位，由定义中的 `callbacks` 指定：它们决定该插件为该方块处理哪些原版方块方法。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`：相邻方块发生变化。在模板自身逻辑之后，且方块仍为原状态时运行。输入为 `BlockNeighborCall`。 |
| `tick` | 2 | `tick`：该位置上计划的刻更新已运行。在模板自身逻辑之后运行。输入为 `BlockTickCall`。 |
| `random_tick` | 4 | `randomTick`：方块收到了随机刻更新。它的各个状态均可收到随机刻更新。在模板自身逻辑之后运行。输入为 `BlockTickCall`。 |
| `use` | 8 | `useWithoutItem` 和 `useItemOn`：玩家使用了方块。在模板自身逻辑之前运行。输入为 `BlockUseCall`。 |
| `break` | 16 | `playerDestroy`：玩家破坏了方块。在模板自身逻辑之后运行。输入为 `BlockBreakCall`。 |
| `place` | 32 | `onPlace`：方块被放置。在模板自身逻辑之后运行。输入为 `BlockPlaceCall`。 |

### EntityCallback

自定义实体类型的回调，每种回调各占一位，由定义中的 `callbacks` 指定。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `tick` | 1 | 实体的刻更新，在模板自身的刻更新后运行。输入为 `EntityTickCall`。 |
| `physics` | 2 | 实体的移动和物理计算。输入为 `EntityPhysicsCall`。尚未调用。 |
| `collide` | 4 | 与其他实体碰撞。输入为 `EntityCollideCall`。尚未调用。 |
| `interact` | 8 | 玩家与它交互，在模板自身的处理之前。输入为 `EntityInteractCall`。 |
| `hurt` | 16 | 实体受伤。输入为 `EntityHurtCall`。尚未调用。 |

### GoalSelector

目标编辑针对生物的哪个目标选择器。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `goals` | 0 | 其行为目标，即 `goalSelector`。 |
| `targets` | 1 | 其目标选择行为，即 `targetSelector`。 |

### GoalPhase

在 `mob_ai` 的 `goal` 操作中，生物的目标选择器向插件目标请求的操作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `can_use` | 0 | 是否可以启动，即 `canUse`。 |
| `can_continue` | 1 | 是否可以继续运行，即 `canContinueToUse`。 |
| `start` | 2 | 开始，即 `start`。 |
| `stop` | 3 | 停止，即 `stop`。 |
| `tick` | 4 | 在本刻运行，即 `tick`。 |

### MoveCause

玩家移动的原因。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `walk` | 0 | 玩家自身的移动。 |
| `teleport` | 1 | 传送。 |
| `vehicle` | 2 | 玩家乘坐的载具。 |
| `pushed` | 3 | 受实体、活塞或水推动。 |

### Adoption

热重启如何接续玩家。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `kept` | 0 | 在同一连接上保持游戏阶段。 |
| `reconfigured` | 1 | 保留同一连接，重新进入配置阶段。 |
| `transferred` | 2 | 通过转移离开，再经新连接返回。 |

### Hand

交互使用哪只手。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `main` | 0 | 主手。 |
| `off` | 1 | 副手。 |

### Face

方块的一个面。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `down` | 0 | -Y。 |
| `up` | 1 | +Y。 |
| `north` | 2 | -Z。 |
| `south` | 3 | +Z。 |
| `west` | 4 | -X。 |
| `east` | 5 | +X。 |

### ClickAction

物品栏点击执行的动作，对应原版的点击类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `pickup` | 0 | 拿起或放下。 |
| `quick_move` | 1 | 按住 Shift 点击。 |
| `swap` | 2 | 与快捷栏槽位或副手交换。 |
| `clone` | 3 | 创造模式下用中键复制。 |
| `throw` | 4 | 丢弃。 |
| `quick_craft` | 5 | 拖过多个槽位。 |
| `pickup_all` | 6 | 双击收集。 |

### SpawnReason

实体生成的原因。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `natural` | 0 | 自然生成。 |
| `spawner` | 1 | 刷怪笼或试炼刷怪笼。 |
| `spawn_egg` | 2 | 刷怪蛋。 |
| `breeding` | 3 | 繁殖。 |
| `command` | 4 | 命令。 |
| `plugin` | 5 | 插件。 |
| `chunk_generation` | 6 | 区块生成。 |
| `structure` | 7 | 结构。 |
| `conversion` | 8 | 其他实体转化而来，例如僵尸村民被治愈。 |
| `other` | 9 | 其他情况。 |

### WorldgenStage

世界生成提供方可以替换或包裹的区块生成阶段。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `structure_starts` | 0 | 放置结构起点。 |
| `biomes` | 1 | 填充生物群系缓冲区。 |
| `terrain` | 2 | 用基础地形填充方块状态缓冲区。 |
| `surface` | 3 | 应用地表规则。 |
| `carvers` | 4 | 雕刻洞穴和峡谷。 |
| `features` | 5 | 放置地物和结构部件。 |
| `initial_mobs` | 6 | 生成区块中的首批生物。 |

### PathType

寻路时如何看待方块，按原版 `PathType` 的顺序列出。括号内是各值的默认惩罚。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `blocked` | 0 | `BLOCKED`，生物无法通过的方块（-1）。 |
| `open` | 1 | `OPEN`，空气或生物可通过的方块（0）。 |
| `walkable` | 2 | `WALKABLE`，实心方块上方可供生物站立的空旷方块（0）。 |
| `walkable_door` | 3 | `WALKABLE_DOOR`（0）。 |
| `drop_down` | 4 | `DROP_DOWN`，活板门、睡莲或大型垂滴叶（0）。 |
| `powder_snow` | 5 | `POWDER_SNOW`（-1）。 |
| `on_top_of_powder_snow` | 6 | `ON_TOP_OF_POWDER_SNOW`，细雪上方的空旷方块（0）。 |
| `fence` | 7 | `FENCE`，栅栏、墙或关闭的栅栏门（-1）。 |
| `lava` | 8 | `LAVA`（-1）。 |
| `water` | 9 | `WATER`（8）。 |
| `water_border` | 10 | `WATER_BORDER`，紧邻水的空旷方块（8）。 |
| `rail` | 11 | `RAIL`（0）。 |
| `unpassable_rail` | 12 | `UNPASSABLE_RAIL`（-1）。 |
| `fire_in_neighbor` | 13 | `FIRE_IN_NEIGHBOR`，紧邻火或熔岩的空旷方块（8）。 |
| `fire` | 14 | `FIRE`，火、熔岩、岩浆块、装有熔岩的炼药锅或点燃的营火（16）。 |
| `damaging_in_neighbor` | 15 | `DAMAGING_IN_NEIGHBOR`，紧邻伤害方块的空旷方块（8）。 |
| `damaging` | 16 | `DAMAGING`，仙人掌或甜浆果丛（-1）。 |
| `door_open` | 17 | `DOOR_OPEN`（0）。 |
| `door_wood_closed` | 18 | `DOOR_WOOD_CLOSED`，可用手打开的关门（-1）。 |
| `door_iron_closed` | 19 | `DOOR_IRON_CLOSED`，无法用手打开的关门（-1）。 |
| `breach` | 20 | `BREACH`，海豚可以跃过的水面上方空气（4）。 |
| `leaves` | 21 | `LEAVES`（-1）。 |
| `sticky` | 22 | `STICKY`，蜂蜜块（8）。 |
| `avoid_in_air` | 23 | `AVOID_IN_AIR`，可可果（0）。 |
| `damage_cautious` | 24 | `DAMAGE_CAUTIOUS`，凋灵玫瑰或滴水石锥（0）。 |
| `on_top_of_drop_down` | 25 | `ON_TOP_OF_DROP_DOWN`，可下落方块上方的空旷方块（0）。 |
| `big_mobs_close_to_danger` | 26 | `BIG_MOBS_CLOSE_TO_DANGER`（4）。 |

### HitCooldown

命中如何处理受击者的伤害冷却，即 `combat` 的 `invulnerability` 操作的返回值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `ignore` | 0 | 无效果：忽略此次命中。 |
| `excess` | 1 | 只应用超过启动冷却的那次命中的伤害部分，不产生击退、受伤动画或新的冷却。 |
| `full` | 2 | 承受全部伤害，产生击退和受伤动画，并启动新的冷却。 |

### KnockbackKind

在 `combat` 的 `knockback` 操作中，推动受击者的来源。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `hurt` | 0 | 受伤本身产生的击退，从伤害来源向后或沿弹射物方向击退 0.4，长矛刺击也会产生同样的击退。 |
| `attack` | 1 | 近战攻击额外产生的击退，来自攻击者的 `attack_knockback`、武器或疾跑，也包括山羊撞击或鹦鹉螺冲锋。 |
| `sweep` | 2 | 横扫攻击对扫到的每个实体施加的推力。 |
| `shield` | 3 | 玩家用盾牌挡住部分命中时受到的推力。 |
| `projectile` | 4 | 弓箭或三叉戟由武器产生的击退。 |
| `explosion` | 5 | 爆炸产生的推力。 |

### BlockRuleAction

方块用来替代自身逻辑的行为，由 `BlockRuleAnswer` 的 `action` 指定。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `vanilla` | 0 | 运行系统自身的代码，就像没有提供方接管一样。 |
| `keep` | 1 | 不运行任何逻辑，方块保持原样。 |
| `set` | 2 | 方块变为答案指定的状态，不运行其他逻辑。 |

## 布局 {#layouts}

布局为固定的小端序记录，在 C、Calx 和 WASM 中相同。偏移量和大小以字节为单位。

### Uuid

A UUID as its two halves, as Java's `UUID` holds it. 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | The most significant 64 bits. |
| `least` | `u64` | 8 | The least significant 64 bits. |

### BlockPos

A block position. 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X. |
| `y` | `i32` | 4 | Y. |
| `z` | `i32` | 8 | Z. |

### Vec3

A position or vector. 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X. |
| `y` | `f64` | 8 | Y. |
| `z` | `f64` | 16 | Z. |

### Location

A world, a position and a rotation. 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `f64` | 8 | X. |
| `y` | `f64` | 16 | Y. |
| `z` | `f64` | 24 | Z. |
| `yaw` | `f32` | 32 | Yaw, in degrees. |
| `pitch` | `f32` | 36 | Pitch, in degrees. |

### BlockBox

A box of blocks, both corners inclusive. Bulk block buffers hold one `u32` state per block, in Y, then Z, then X order. 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | The lowest X. |
| `min_y` | `i32` | 4 | The lowest Y. |
| `min_z` | `i32` | 8 | The lowest Z. |
| `max_x` | `i32` | 12 | The highest X. |
| `max_y` | `i32` | 16 | The highest Y. |
| `max_z` | `i32` | 20 | The highest Z. |

### EntitySnapshot

An entity as it was when the call was made. 96 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `kind` | `u64` | 8 | The entity type's `registry_entry` handle. |
| `uuid_most` | `u64` | 16 | The most significant half of its UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of its UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `vx` | `f64` | 56 | Velocity along X, in blocks per tick. |
| `vy` | `f64` | 64 | Velocity along Y, in blocks per tick. |
| `vz` | `f64` | 72 | Velocity along Z, in blocks per tick. |
| `yaw` | `f32` | 80 | Yaw, in degrees. |
| `pitch` | `f32` | 84 | Pitch, in degrees. |
| `health` | `f32` | 88 | Health, or 0 for an entity that isn't living. |
| `flags` | `u32` | 92 | Bits: 1 on ground, 2 sneaking, 4 sprinting, 8 on fire, 16 invisible, 32 glowing, 64 living, 128 a player. |

### PlayerInfo

A player in the directory, as of the start of the tick. 88 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | The player's handle. |
| `world` | `u64` | 8 | The world they're in. |
| `uuid_most` | `u64` | 16 | The most significant half of their UUID. |
| `uuid_least` | `u64` | 24 | The least significant half of their UUID. |
| `x` | `f64` | 32 | X. |
| `y` | `f64` | 40 | Y. |
| `z` | `f64` | 48 | Z. |
| `game_mode` | `u32` | 56 | Their `GameMode`. |
| `ping_ms` | `u32` | 60 | Their latency, in milliseconds. |
| `name_len` | `u32` | 64 | How many bytes of `name` are used. |
| `name` | `u8[16]` | 68 | Empty if the name does not fit in 16 ASCII bytes. Use `player_name` for the full name. |
| `reserved` | `u32` | 84 | Zero. |

### ChunkSection

A 16x16x16 chunk section in bulk: runtime block-state IDs and biome indexes, as they cross the ABI once per section. 16648 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | Block-state IDs, at index `(y * 16 + z) * 16 + x`. |
| `biomes` | `u32[64]` | 16384 | Biome runtime IDs per 4x4x4 cell, at index `(y * 4 + z) * 4 + x`. |
| `non_air` | `u32` | 16640 | How many states aren't air. The host recounts it on write. |
| `reserved` | `u32` | 16644 | Zero. |

### StageInfo

The chunk stage a worldgen invocation works on. 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `dimension` | `u64` | 8 | The dimension type's `registry_entry` handle. |
| `chunk_x` | `i32` | 16 | The chunk's X. |
| `chunk_z` | `i32` | 20 | The chunk's Z. |
| `min_y` | `i32` | 24 | The world's lowest block Y. |
| `height` | `i32` | 28 | The world's height in blocks. |
| `stage` | `u32` | 32 | The `WorldgenStage`. |
| `reserved` | `u32` | 36 | Zero. |

### Abilities

A player's abilities, as vanilla keeps them and sends them in its player abilities packet. 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | Bits: 1 invulnerable, 2 flying, 4 may fly, 8 builds instantly (creative). |
| `fly_speed` | `f32` | 4 | Flying speed; vanilla's default is 0.05. |
| `walk_speed` | `f32` | 8 | Walking speed; vanilla's default is 0.1. |

### BlockTickCall

A custom block's `tick` or `random_tick` callback, after the 4-byte callback bit. 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |

### BlockNeighborCall

A custom block's `neighbor` callback, after the 4-byte callback bit. 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `source` | `u64` | 24 | The `registry_entry` handle of the block whose change this is, as vanilla's `neighborChanged` gets it. |
| `moved` | `u32` | 32 | 1 where a piston moved it, else 0. |
| `orientation` | `u32` | 36 | The index of the vanilla `Orientation` the update came with, `getIndex`, from 0 to 47, where the world has `redstone_experiments`; else 4294967295, `u32` max. |

### BlockUseCall

A custom block's `use` callback, after the 4-byte callback bit. 72 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `player` | `u64` | 24 | The player's handle. |
| `hand` | `u32` | 32 | 0 for the main hand, 1 for the off hand. |
| `face` | `u32` | 36 | The face clicked: 0 down, 1 up, 2 north, 3 south, 4 west, 5 east. |
| `flags` | `u32` | 40 | Bits: 1 sneaking, 2 an item in that hand. |
| `reserved` | `u32` | 44 | Zero. |
| `hit_x` | `f64` | 48 | Where the click hit, X. |
| `hit_y` | `f64` | 56 | Where the click hit, Y. |
| `hit_z` | `f64` | 64 | Where the click hit, Z. |

### BlockBreakCall

A custom block's `break` callback, after the 4-byte callback bit. 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The runtime block-state ID it had. |
| `player` | `u64` | 24 | The player's handle. |

### BlockPlaceCall

A custom block's `place` callback, after the 4-byte callback bit. 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | The world's handle. |
| `x` | `i32` | 8 | X. |
| `y` | `i32` | 12 | Y. |
| `z` | `i32` | 16 | Z. |
| `state` | `u32` | 20 | The block's runtime block-state ID. |
| `old` | `u32` | 24 | The runtime block-state ID it replaced. |
| `moved` | `u32` | 28 | 1 where a piston moved it, else 0. |

### EntityTickCall

A custom entity's `tick` callback, after the 4-byte callback bit. 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `ticks` | `u32` | 40 | How many ticks it has lived, this one included. |
| `reserved` | `u32` | 44 | Zero. |

### EntityInteractCall

A custom entity's `interact` callback, after the 4-byte callback bit. 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `player` | `u64` | 16 | The player's handle. |
| `hand` | `u32` | 24 | 0 for the main hand, 1 for the off hand. |
| `flags` | `u32` | 28 | Bits: 1 the point below is set, 2 sneaking. |
| `x` | `f64` | 32 | Where the player clicked on it, from its position, X. |
| `y` | `f64` | 40 | Where the player clicked on it, from its position, Y. |
| `z` | `f64` | 48 | Where the player clicked on it, from its position, Z. |

### EntityPhysicsCall

A custom entity's `physics` callback, after the 4-byte callback bit. Not called yet. 72 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `x` | `f64` | 16 | X. |
| `y` | `f64` | 24 | Y. |
| `z` | `f64` | 32 | Z. |
| `vx` | `f64` | 40 | Motion along X, in blocks per tick. |
| `vy` | `f64` | 48 | Motion along Y, in blocks per tick. |
| `vz` | `f64` | 56 | Motion along Z, in blocks per tick. |
| `flags` | `u32` | 64 | Bits: 1 on ground. |
| `reserved` | `u32` | 68 | Zero. |

### EntityCollideCall

A custom entity's `collide` callback, after the 4-byte callback bit. Not called yet. 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `other` | `u64` | 16 | The other entity's handle. |
| `other_kind` | `u64` | 24 | The other entity's type, its `registry_entry` handle. |

### EntityHurtCall

A custom entity's `hurt` callback, after the 4-byte callback bit. Not called yet. 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | The entity's handle. |
| `world` | `u64` | 8 | The world's handle. |
| `damage_type` | `u64` | 16 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 24 | The attacker's handle, or 0 for none. |
| `amount` | `f32` | 32 | The damage. |
| `reserved` | `u32` | 36 | Zero. |

### DamageSource

What a hit's damage came from, as `combat` ops get it. 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | The damage type's `registry_entry` handle. |
| `attacker` | `u64` | 8 | The entity it's credited to, `getEntity`, as an entity handle; 0 for none. |
| `direct` | `u64` | 16 | The entity that dealt it, `getDirectEntity`, such as an arrow, as an entity handle; 0 for none. |
| `x` | `f64` | 24 | X of where it came from, `getSourcePosition`, where `flags` has 512. |
| `y` | `f64` | 32 | Y of where it came from. |
| `z` | `f64` | 40 | Z of where it came from. |
| `flags` | `u32` | 48 | Bits, from its damage type's tags: 1 bypasses armor, 2 bypasses effects, 4 bypasses resistance, 8 bypasses enchantments, 16 bypasses the damage cooldown, 32 a projectile, 64 an explosion, 128 no knockback, 256 scales with difficulty; and 512 it has a source position. |
| `reserved` | `u32` | 52 | Zero. |

### DamageIn

What `combat`'s `damage` op works from: vanilla's inputs to its armor, Resistance, protection and witch reductions, with what vanilla draws for them already drawn. 28 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The damage reaching armor, after the hurt's own changes and the damage cooldown. |
| `armor` | `f32` | 4 | The victim's armor after the hit's wear, its `armor` attribute rounded down, also where the damage bypasses armor. |
| `toughness` | `f32` | 8 | Its `armor_toughness` attribute after the hit's wear. |
| `armor_share` | `f32` | 12 | Where `flags` has 1, the share of the damage armor takes after the weapon's `armor_effectiveness` effects, from 0 to 1, as drawn; vanilla's armor formula applies otherwise. |
| `protection` | `f32` | 16 | The protection its enchanted equipment gives against the damage, as drawn; 0 where vanilla draws none, as where Resistance took all of it. |
| `resistance` | `i32` | 20 | The amplifier of its Resistance effect, -1 for none. |
| `flags` | `u32` | 24 | Bits: 1 `armor_share` holds the weapon's armor effectiveness, 2 the victim is a witch, 4 it hurt itself, 8 the damage type is in `#witch_resistant_to`. |

### CooldownIn

What `combat`'s `invulnerability` op works from: a hit and its victim's damage cooldown. 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | The hit's damage, after the hurt's own changes. |
| `last_hurt` | `f32` | 4 | The damage of the hit that began the cooldown, `lastHurt`. |
| `cooldown` | `i32` | 8 | The ticks of cooldown left, `invulnerableTime`. |

### CooldownOut

What `combat`'s `invulnerability` op answers. 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | The `HitCooldown`. |
| `cooldown` | `i32` | 4 | For `full`, the cooldown to start, from 0 to 1200 ticks; vanilla's is 20. Ignored otherwise. |

### KnockbackIn

What `combat`'s `knockback` op works from: vanilla's inputs to its push, with the way vanilla draws for it already drawn. 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | How hard vanilla pushes before the victim's resistance: 0.4 for `hurt` and `sweep`, the attack's for `attack`, 0.5 for `shield`, six tenths of the weapon's knockback for `projectile`, and for `explosion`, how near its middle the victim is, times how much of the victim it sees, times its knockback multiplier, as a wind charge sets it. |
| `resistance` | `f64` | 8 | What the victim resists of it: its `knockback_resistance` attribute, or for `explosion` its `explosion_knockback_resistance` as the explosion's hurt left it. |
| `x` | `f64` | 16 | X of the way. For `hurt`, `attack`, `sweep` and `shield`, the way across it's pushed back from, as vanilla's `knockback` takes it, not a unit long; for `projectile`, the arrow's motion across; for `explosion`, a unit long away from the middle, or zero. |
| `y` | `f64` | 24 | Y of the way: for `explosion`, else 0. |
| `z` | `f64` | 32 | Z of the way. |
| `kind` | `u32` | 40 | The `KnockbackKind`. |
| `flags` | `u32` | 44 | Bits: 1 vanilla drew the way from the victim's random, as it does where the way it was given has `x * x + z * z` under 1.0E-5 and resistance leaves a push. |

### BlockRuleAnswer

What `block_rules`' `neighbor_changed` op answers. 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | The `BlockRuleAction`. |
| `state` | `u32` | 4 | For `set`, the runtime block-state ID the block becomes. Ignored otherwise. |
