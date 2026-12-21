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

### BlockMirror

旋转前对所选方块进行镜像的方向。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 不进行镜像。 |
| `left_right` | 1 | 反转 Z 轴，交换南北方向。 |
| `front_back` | 2 | 反转 X 轴，交换东西方向。 |

### BlockRotation

从上方看，绕 Y 轴旋转的方向和角度。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 不旋转。 |
| `clockwise_90` | 1 | 顺时针旋转 90°，从北转向东。 |
| `clockwise_180` | 2 | 旋转 180°。 |
| `counterclockwise_90` | 3 | 逆时针旋转 90°，从北转向西。 |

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

### WorldOpenState

动态世界在最近一次 tick 屏障处的打开状态。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `pending` | 0 | 尚未发布。 |
| `ready` | 1 | 已发布，可使用。 |
| `failed` | 2 | 世界未能打开。 |

### VirtualKind

仅存在于数据包中的对象类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `fake_block` | 0 | 代替实际方块显示的方块。 |
| `fake_entity` | 1 | 仅存在于数据包中的实体，包括展示实体。 |
| `hologram` | 2 | 悬浮于指定位置的多行文本。 |
| `boss_bar` | 3 | Boss 血条。 |
| `scoreboard` | 4 | 在不更改世界计分板的情况下显示的计分项或队伍：侧栏可指定分数，计分项也可显示在列表中或名称下方，队伍可为观看者设置规则。 |
| `tab_list` | 5 | 观看者的 Tab 列表中的虚拟条目、页眉和页脚，或要对该观看者隐藏的玩家列表。 |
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

### FrameDirection

`CallKind.frame` 调用中打包在 `(target >> 8) & 0xFF` 的方向值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `serverbound` | 0 | 从客户端发往服务端。 |
| `clientbound` | 1 | 从服务端发往客户端。 |
| `closed` | 2 | 连接已关闭。该调用只读，修改类 net 调用返回 `wrong_phase`。 |
| `accepted` | 3 | 登录已获准，尚未进入配置阶段或等待确认。包 ID 为零。输入是含 `name`、`uuid`（IntArray）和可选 `properties` 的最终 NBT 档案。用 `clientbound` 方向的 `frame_emit` 发送登录回复；`serverbound` 方向的 `frame_emit`、`packet_cancel`、`packet_replace`、`frame_replace`、`connection_protocol_set`、`registry_remap_fallback`、`async_http` 和 `async_sql` 返回 `wrong_phase`。 |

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
| `dialog` | 12 | 玩家对虚拟对话框的首次有效回答仅发送给拥有该对话框的插件，并在客户端预算内处理。目标是虚拟对象句柄。输入是一个 NBT 复合标签，包含 `player`（Long 类型的玩家句柄）、`button`（从 0 开始编号的 Int）和 `fields`（由不可信 String 组成的复合标签）。返回值是状态，而不是数据包。 |
| `service_undo` | 13 | 已启用通知的服务调用被撤销。最外层调用结束后，通知会在原调用的作用域内发出，并携带原服务句柄和输入。 |
| `frame` | 14 | 此插件通过 `connection_translate` 接管的连接上的原始协议帧，或其关闭或登录获准通知。`target` 打包了协议状态（`target & 0xFF`）、`FrameDirection`（`(target >> 8) & 0xFF`：0 为发往服务端，1 为发往客户端，2 为关闭，3 为获准）以及线上包 ID（`target >> 16`，`closed` 和 `accepted` 时为 0）。输入（`packet_read` 或 `invocation_input`）为不含长度与包 ID 的包体，`closed` 时为空，`accepted` 时为最终 NBT 档案。可用 `packet_cancel` 丢弃、`packet_replace` 保留原 ID 替换包体、`frame_replace` 同时替换 ID 与包体、`frame_emit` 向任意方向额外发送帧（`accepted` 时仅限 `clientbound`）。`closed` 调用只读。若 `frame` 调用失败，Calcite 按失败即关闭断开客户端。 |

### TranslateFlag

使用 `connection_translate` 接管连接原始帧转换时的选项标志。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `own_login` | 1 | 由插件接管登录阶段的线协议交互，替代 Calcite 的 26.4.1 X25519 登录流程。Calcite 将所有登录入站帧转发到 `frame` 调用，并等待 `connection_login_complete` 或 `connection_disconnect`。 |
| `connection_heap` | 2 | 仅限原生 Calx SDK。`calcite.abi.connection_frame` 在每个连接的独立堆中保存状态（整个服务器最多同时保留 256 个连接堆），使用插件的堆大小上限。连接关闭、调用失败或插件卸载时释放。其他运行时返回 unsupported。 |
| `notify_accepted` | 4 | 需要 `own_login`。在所有准入检查和重复连接等待结束后接收一次 `accepted` 通知。拒绝时不通知。 |
| `legacy_login` | 8 | 由 Calcite 使用各协议的密钥交换流程验证 1.8 至 26.3 正式版客户端。不能与 `own_login` 同时使用。 |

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
| `physics` | 2 | 实体的移动和物理计算。输入为 `EntityPhysicsCall`。在 `tick` 后运行；返回 `Vec3` 以进行带碰撞检测的移动，无返回值则保持原位。 |
| `collide` | 4 | 与其他实体碰撞。输入为 `EntityCollideCall`。仅报告重叠，不推挤。 |
| `interact` | 8 | 玩家与它交互，在模板自身的处理之前。输入为 `EntityInteractCall`。 |
| `hurt` | 16 | 实体受伤。输入为 `EntityHurtCall`。在战斗链之后运行；1 表示接受，0 或无返回值表示忽略。 |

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

### TeleportCause

玩家在重生之外被传送的原因。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `command` | 0 | 服务器命令。 |
| `plugin` | 1 | 插件的玩家传送调用。 |
| `portal` | 2 | 通过传送门移动。 |
| `ender_pearl` | 3 | 末影珍珠落地。 |
| `chorus_fruit` | 4 | 食用紫颂果。 |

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

### ResourcePackAction

客户端报告的资源包状态。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `successfully_loaded` | 0 | 资源包已加载。 |
| `declined` | 1 | 客户端拒绝了资源包。 |
| `failed_download` | 2 | 下载失败。 |
| `accepted` | 3 | 客户端接受了资源包。 |
| `downloaded` | 4 | 下载已完成。 |
| `invalid_url` | 5 | URL 无效。 |
| `failed_reload` | 6 | 加载已下载的资源包失败。 |
| `discarded` | 7 | 客户端丢弃了资源包。 |

### VirtualInteractAction

玩家尝试对假实体执行的操作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `attack` | 0 | 攻击。 |
| `interact` | 1 | 使用任意一只手进行交互。 |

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
| `surface_and_carvers` | 3 | 应用合并后的地表规则并雕刻洞穴和峡谷。值 4 不再代表单独的阶段。 |
| `features` | 5 | 放置地物和结构部件。 |
| `initial_mobs` | 6 | 生成区块中的首批生物。包装器可以保留或禁止原版生成，也可以添加实体，但不能查看或改写原版生成的生物。 |
| `carvers` | 11 | TODO |

### VanillaPart

TODO 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `structures` | 1 | TODO |
| `features` | 2 | TODO |
| `carvers` | 4 | TODO |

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

### VirtualMenuPhase

正在跟踪的虚拟菜单上发生的事件。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `opened` | 0 | 菜单已打开。 |
| `click` | 1 | 当前菜单收到了一次未被取消的点击。 |
| `closed` | 2 | 视图已关闭且不再有效。 |
| `rejected` | 3 | 请求的菜单未能打开。 |

## 布局 {#layouts}

布局为固定的小端序记录，在 C、Calx 和 WASM 中相同。偏移量和大小以字节为单位。

### Uuid

UUID 的两个半部，与 Java 的 `UUID` 存储方式相同。 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `most` | `u64` | 0 | 高 64 位。 |
| `least` | `u64` | 8 | 低 64 位。 |

### BlockPos

方块位置。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `i32` | 0 | X 坐标。 |
| `y` | `i32` | 4 | Y 坐标。 |
| `z` | `i32` | 8 | Z 坐标。 |

### Vec3

位置或向量。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X 坐标。 |
| `y` | `f64` | 8 | Y 坐标。 |
| `z` | `f64` | 16 | Z 坐标。 |

### Location

世界、位置和旋转。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `f64` | 8 | X 坐标。 |
| `y` | `f64` | 16 | Y 坐标。 |
| `z` | `f64` | 24 | Z 坐标。 |
| `yaw` | `f32` | 32 | 偏航角，单位为度。 |
| `pitch` | `f32` | 36 | 俯仰角，单位为度。 |

### BlockBox

一个方块长方体，包含两个角点。批量方块缓冲区按 Y、Z、X 的顺序为每个方块存放一个 `u32` 状态。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `min_x` | `i32` | 0 | X 的最小值。 |
| `min_y` | `i32` | 4 | Y 的最小值。 |
| `min_z` | `i32` | 8 | Z 的最小值。 |
| `max_x` | `i32` | 12 | X 的最大值。 |
| `max_y` | `i32` | 16 | Y 的最大值。 |
| `max_z` | `i32` | 20 | Z 的最大值。 |

### EntitySnapshot

发起调用时的实体状态。 96 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `kind` | `u64` | 8 | 实体类型的 `registry_entry` 句柄。 |
| `uuid_most` | `u64` | 16 | 实体 UUID 的高位半部。 |
| `uuid_least` | `u64` | 24 | 实体 UUID 的低位半部。 |
| `x` | `f64` | 32 | X 坐标。 |
| `y` | `f64` | 40 | Y 坐标。 |
| `z` | `f64` | 48 | Z 坐标。 |
| `vx` | `f64` | 56 | 沿 X 轴的速度，单位为方块每刻。 |
| `vy` | `f64` | 64 | 沿 Y 轴的速度，单位为方块每刻。 |
| `vz` | `f64` | 72 | 沿 Z 轴的速度，单位为方块每刻。 |
| `yaw` | `f32` | 80 | 偏航角，单位为度。 |
| `pitch` | `f32` | 84 | 俯仰角，单位为度。 |
| `health` | `f32` | 88 | 生命值，非活体实体为 0。 |
| `flags` | `u32` | 92 | 位标志：1 在地面上，2 潜行，4 疾跑，8 着火，16 隐身，32 发光，64 为活体实体，128 为玩家。 |

### PlayerInfo

刻开始时目录中的玩家。 88 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | 玩家的句柄。 |
| `world` | `u64` | 8 | 玩家所在的世界。 |
| `uuid_most` | `u64` | 16 | 玩家 UUID 的高位半部。 |
| `uuid_least` | `u64` | 24 | 玩家 UUID 的低位半部。 |
| `x` | `f64` | 32 | X 坐标。 |
| `y` | `f64` | 40 | Y 坐标。 |
| `z` | `f64` | 48 | Z 坐标。 |
| `game_mode` | `u32` | 56 | 玩家的 `GameMode`。 |
| `ping_ms` | `u32` | 60 | 玩家的延迟，以毫秒为单位。 |
| `name_len` | `u32` | 64 | `name` 中使用的字节数。 |
| `name` | `u8[16]` | 68 | 如果名称不能用不超过 16 个 ASCII 字节表示，则为空。用 `player_name` 获取完整名称。 |
| `reserved` | `u32` | 84 | 零。 |

### ChunkSection

批量传输的 16×16×16 区块段：方块状态运行时 ID 和生物群系索引，每个区块段跨 ABI 传输一次。 16648 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `states` | `u32[4096]` | 0 | 方块状态 ID，索引为 `(y * 16 + z) * 16 + x`。 |
| `biomes` | `u32[64]` | 16384 | 每个 4×4×4 单元格的生物群系运行时 ID，索引为 `(y * 4 + z) * 4 + x`。 |
| `non_air` | `u32` | 16640 | 非空气状态的数量。宿主在写入时重新计数。 |
| `reserved` | `u32` | 16644 | 零。 |

### ClimatePoint

TODO 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `temperature` | `f64` | 0 | TODO |
| `humidity` | `f64` | 8 | TODO |
| `continentalness` | `f64` | 16 | TODO |
| `erosion` | `f64` | 24 | TODO |
| `depth` | `f64` | 32 | TODO |
| `weirdness` | `f64` | 40 | TODO |

### StageInfo

世界生成调用所处理的区块阶段。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `dimension` | `u64` | 8 | 维度类型的 `registry_entry` 句柄。 |
| `chunk_x` | `i32` | 16 | 区块的 X 坐标。 |
| `chunk_z` | `i32` | 20 | 区块的 Z 坐标。 |
| `min_y` | `i32` | 24 | 世界中方块的最低 Y 坐标。 |
| `height` | `i32` | 28 | 世界的高度，以方块为单位。 |
| `stage` | `u32` | 32 | `WorldgenStage` 值。 |
| `reserved` | `u32` | 36 | 零。 |

### Abilities

玩家的能力，格式与原版保存并在玩家能力数据包中发送的格式相同。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | 位标志：1 无敌，2 正在飞行，4 可以飞行，8 即时建造（创造模式）。 |
| `fly_speed` | `f32` | 4 | 飞行速度，原版默认为 0.05。 |
| `walk_speed` | `f32` | 8 | 行走速度，原版默认为 0.1。 |

### BlockTickCall

自定义方块的 `tick` 或 `random_tick` 回调数据，位于 4 字节回调位之后；也可作为提供者 `random_tick` 操作的输入，位于操作 ID 之后。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |

### BlockNeighborCall

自定义方块的 `neighbor` 回调，位于表示回调位的 4 字节之后。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |
| `source` | `u64` | 24 | 发生变更的方块的 `registry_entry` 句柄，与原版 `neighborChanged` 收到的一致。 |
| `moved` | `u32` | 32 | 由活塞移动时为 1，否则为 0。 |
| `orientation` | `u32` | 36 | 如果世界启用了 `redstone_experiments`，则为更新所带的原版 `Orientation` 的 `getIndex`，范围为 0 到 47；否则为 4294967295，即 `u32` 最大值。 |

### BlockUseCall

自定义方块的 `use` 回调，位于表示回调位的 4 字节之后。 72 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |
| `player` | `u64` | 24 | 玩家的句柄。 |
| `hand` | `u32` | 32 | 主手为 0，副手为 1。 |
| `face` | `u32` | 36 | 被点击的面：0 下，1 上，2 北，3 南，4 西，5 东。 |
| `flags` | `u32` | 40 | 位标志：1 潜行，2 该手持有物品。 |
| `reserved` | `u32` | 44 | 零。 |
| `hit_x` | `f64` | 48 | 点击命中点的 X 坐标。 |
| `hit_y` | `f64` | 56 | 点击命中点的 Y 坐标。 |
| `hit_z` | `f64` | 64 | 点击命中点的 Z 坐标。 |

### BlockBreakCall

自定义方块的 `break` 回调，位于表示回调位的 4 字节之后。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 它原先的运行时方块状态 ID。 |
| `player` | `u64` | 24 | 玩家的句柄。 |

### BlockPlaceCall

自定义方块的 `place` 回调，位于表示回调位的 4 字节之后。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |
| `old` | `u32` | 24 | 它替换的运行时方块状态 ID。 |
| `moved` | `u32` | 28 | 由活塞移动时为 1，否则为 0。 |

### EntityTickCall

自定义实体的 `tick` 回调，位于表示回调位的 4 字节之后。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `x` | `f64` | 16 | X 坐标。 |
| `y` | `f64` | 24 | Y 坐标。 |
| `z` | `f64` | 32 | Z 坐标。 |
| `ticks` | `u32` | 40 | 实体已存在的刻数，包含当前刻。 |
| `reserved` | `u32` | 44 | 零。 |

### EntityInteractCall

自定义实体的 `interact` 回调，位于表示回调位的 4 字节之后。 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `player` | `u64` | 16 | 玩家的句柄。 |
| `hand` | `u32` | 24 | 主手为 0，副手为 1。 |
| `flags` | `u32` | 28 | 位标志：1 已设置下方的点，2 潜行。 |
| `x` | `f64` | 32 | 玩家点击点相对实体位置的 X 坐标。 |
| `y` | `f64` | 40 | 玩家点击点相对实体位置的 Y 坐标。 |
| `z` | `f64` | 48 | 玩家点击点相对实体位置的 Z 坐标。 |

### EntityPhysicsCall

自定义实体的 `physics` 回调，位于表示回调位的 4 字节之后。在 `tick` 后运行；返回 `Vec3` 以进行带碰撞检测的移动，无返回值则保持原位。 72 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `x` | `f64` | 16 | X 坐标。 |
| `y` | `f64` | 24 | Y 坐标。 |
| `z` | `f64` | 32 | Z 坐标。 |
| `vx` | `f64` | 40 | 沿 X 轴的运动量，单位为方块每刻。 |
| `vy` | `f64` | 48 | 沿 Y 轴的运动量，单位为方块每刻。 |
| `vz` | `f64` | 56 | 沿 Z 轴的运动量，单位为方块每刻。 |
| `flags` | `u32` | 64 | 位标志：1 在地面上。 |
| `reserved` | `u32` | 68 | 零。 |

### EntityCollideCall

自定义实体的 `collide` 回调，位于表示回调位的 4 字节之后。仅报告重叠，不推挤。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `other` | `u64` | 16 | 另一个实体的句柄。 |
| `other_kind` | `u64` | 24 | 另一个实体的类型，以其 `registry_entry` 句柄表示。 |

### EntityHurtCall

自定义实体的 `hurt` 回调，位于表示回调位的 4 字节之后。在战斗链之后运行；1 表示接受，0 或无返回值表示忽略。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `damage_type` | `u64` | 16 | 伤害类型的 `registry_entry` 句柄。 |
| `attacker` | `u64` | 24 | 攻击者的句柄，无攻击者时为 0。 |
| `amount` | `f32` | 32 | 伤害量。 |
| `reserved` | `u32` | 36 | 零。 |

### WorldBorderState

已加载世界的真实边界。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `center_x` | `f64` | 0 | 中心 X 坐标，单位为方块。 |
| `center_z` | `f64` | 8 | 中心 Z 坐标，单位为方块。 |
| `diameter` | `f64` | 16 | 当前直径，单位为方块。 |
| `target` | `f64` | 24 | 目标直径，单位为方块。 |
| `remaining_ticks` | `i64` | 32 | 过渡剩余刻数，未过渡时为零。 |

### DamageSource

`combat` 操作收到的命中伤害来源。 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `damage_type` | `u64` | 0 | 伤害类型的 `registry_entry` 句柄。 |
| `attacker` | `u64` | 8 | 伤害归属的实体，即 `getEntity`，以实体句柄表示；没有时为 0。 |
| `direct` | `u64` | 16 | 直接造成伤害的实体，即 `getDirectEntity`，例如箭，以实体句柄表示；没有时为 0。 |
| `x` | `f64` | 24 | 当 `flags` 的位 512 已设置时，为来源位置 `getSourcePosition` 的 X 坐标。 |
| `y` | `f64` | 32 | 来源位置的 Y 坐标。 |
| `z` | `f64` | 40 | 来源位置的 Z 坐标。 |
| `flags` | `u32` | 48 | 根据伤害类型标签设置的位：1 绕过盔甲，2 绕过状态效果，4 绕过抗性，8 绕过魔咒，16 绕过伤害冷却，32 为弹射物，64 为爆炸，128 无击退，256 随难度缩放；512 表示有来源位置。 |
| `reserved` | `u32` | 52 | 零。 |

### DamageIn

`combat` 的 `damage` 操作的输入：原版用于计算盔甲、抗性、保护和女巫减伤的输入，其中原版需要随机抽取的值已抽取。 28 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | 经过受伤本身的调整和伤害冷却后，交由盔甲处理的伤害。 |
| `armor` | `f32` | 4 | 此次命中造成损耗后的受击者盔甲值，即向下取整的 `armor` 属性。伤害绕过盔甲时也提供此值。 |
| `toughness` | `f32` | 8 | 此次命中造成损耗后的 `armor_toughness` 属性。 |
| `armor_share` | `f32` | 12 | 当 `flags` 的位 1 已设置时，为应用武器的 `armor_effectiveness` 效果后，已算出的盔甲承担的伤害比例，范围为 0 到 1。否则应用原版的盔甲公式。 |
| `protection` | `f32` | 16 | 已计算的附魔装备对该伤害的保护值。如果原版不计算保护值，例如伤害已被抗性完全抵消，此值为 0。 |
| `resistance` | `i32` | 20 | 抗性提升效果的放大等级，没有效果时为 -1。 |
| `flags` | `u32` | 24 | 位标志：1 表示 `armor_share` 包含武器对盔甲效果的修正，2 表示受击者是女巫，4 表示受击者伤到了自己，8 表示伤害类型属于 `#witch_resistant_to`。 |

### CooldownIn

`combat` 的 `invulnerability` 操作的输入：一次命中和受击者的伤害冷却。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `amount` | `f32` | 0 | 经过受伤本身调整后的命中伤害。 |
| `last_hurt` | `f32` | 4 | 启动冷却的那次命中的伤害，即 `lastHurt`。 |
| `cooldown` | `i32` | 8 | 剩余冷却刻数，即 `invulnerableTime`。 |

### CooldownOut

`combat` 的 `invulnerability` 操作的返回值。 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `outcome` | `u32` | 0 | `HitCooldown` 值。 |
| `cooldown` | `i32` | 4 | 选择 `full` 时要启动的冷却，范围为 0 到 1200 刻；原版为 20。其他情况忽略此字段。 |

### KnockbackIn

`combat` 的 `knockback` 操作的输入：原版计算推力使用的数据，其中需要随机抽取的方向已抽取。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `strength` | `f64` | 0 | 原版在应用受击者抗性前的推力强度：`hurt` 和 `sweep` 为 0.4，`attack` 取攻击本身的值，`shield` 为 0.5，`projectile` 为武器击退的 0.6 倍；`explosion` 为受击者离爆炸中心的接近程度乘以其可见比例，再乘以爆炸的击退倍率，例如风弹设置的倍率。 |
| `resistance` | `f64` | 8 | 受击者对推力的抗性，即其 `knockback_resistance` 属性；对于 `explosion`，则是爆炸伤害结算后的 `explosion_knockback_resistance`。 |
| `x` | `f64` | 16 | 方向的 X 分量。对于 `hurt`、`attack`、`sweep` 和 `shield`，是原版 `knockback` 接收的水平方向，指向推力来源，不是单位向量。对于 `projectile`，是箭的水平运动方向；对于 `explosion`，是从中心向外的单位向量，或为零。 |
| `y` | `f64` | 24 | 方向的 Y 分量：用于 `explosion`，否则为 0。 |
| `z` | `f64` | 32 | 方向的 Z 分量。 |
| `kind` | `u32` | 40 | `KnockbackKind` 值。 |
| `flags` | `u32` | 44 | 位标志：1 表示原版使用受击者的随机数生成器抽取方向。当给定方向的 `x * x + z * z` 小于 1.0E-5 且抗性计算后仍有推力时，原版会这样做。 |

### BlockPowerCall

方块的 `redstone_power` 输入，位于 4 字节操作 ID 之后。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X。 |
| `y` | `i32` | 12 | Y。 |
| `z` | `i32` | 16 | Z。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |
| `face` | `u32` | 24 | 原版的方向索引，从读取方指向方块，依次为下、上、北、南、西、东。 |
| `direct` | `u32` | 28 | 0 表示弱信号（`getSignal`），1 表示直接信号（`getDirectSignal`）。 |

### BlockRuleAnswer

`block_rules` 的 `neighbor_changed` 和 `random_tick` 操作的返回值。 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | `BlockRuleAction` 值。 |
| `state` | `u32` | 4 | 选择 `set` 时，方块将变为此运行时方块状态 ID。其他情况忽略此字段。 |

### FluidTickCall

与当前流体匹配的计划流体刻。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界句柄。 |
| `x` | `i32` | 8 | 方块的 X 坐标。 |
| `y` | `i32` | 12 | 方块的 Y 坐标。 |
| `z` | `i32` | 16 | 方块的 Z 坐标。 |
| `state` | `u32` | 20 | 运行时方块状态 ID。 |
| `fluid` | `u32` | 24 | 流体注册表 ID。 |
| `amount` | `i32` | 28 | 流体量，1 至 8。 |
| `flags` | `u32` | 32 | 第 0 位为源头。非源头且量为 8 表示下落。 |
| `reserved` | `u32` | 36 | 零。 |

### FluidSpreadCall

计划流体刻中选中的扩散目标。 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界句柄。 |
| `x` | `i32` | 8 | 起点的 X 坐标。 |
| `y` | `i32` | 12 | 起点的 Y 坐标。 |
| `z` | `i32` | 16 | 起点的 Z 坐标。 |
| `to_x` | `i32` | 20 | 目标的 X 坐标。 |
| `to_y` | `i32` | 24 | 目标的 Y 坐标。 |
| `to_z` | `i32` | 28 | 目标的 Z 坐标。 |
| `state` | `u32` | 32 | 起点方块状态 ID。 |
| `to_state` | `u32` | 36 | 目标方块状态 ID。 |
| `fluid` | `u32` | 40 | 待放置的流体 ID。 |
| `amount` | `i32` | 44 | 待放置的流体量。 |
| `flags` | `u32` | 48 | 第 0 位表示待放置的流体是源头。 |
| `direction` | `u32` | 52 | 0 下、2 北、3 南、4 西、5 东。 |

### FluidTickAnswer

计划流体刻的决策。 20 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `action` | `u32` | 0 | 0 原版、1 保持、2 修改。仅 2 使用其余字段。 |
| `drop_off` | `i32` | 4 | 每格损失的流体量，1 至 8。 |
| `slope` | `i32` | 8 | 最大坡度搜索距离，1 至 4。 |
| `delay` | `i32` | 12 | 基础延迟，1 至 1200 刻。仍应用熔岩延迟倍率。 |
| `converts` | `u32` | 16 | 0 或 1，表示两个相邻源头是否能生成一个源头。 |

### Merchant

玩家打开了交易界面的商人，取调用时的状态。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 商人的实体句柄。 |
| `xp` | `i32` | 8 | 村民的交易经验，流浪商人为 0。 |
| `level` | `i32` | 12 | 村民的等级，1 到 5，流浪商人为 0。 |
| `flags` | `u32` | 16 | 位：1 表示是村民而不是流浪商人；2 表示有工作站点。 |
| `reserved` | `u32` | 20 | 零。 |

### FoodStatus

玩家的饥饿值和饱和度。 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `food` | `i32` | 0 | 饥饿值，范围为 0 到 20。 |
| `saturation` | `f32` | 4 | 饱和度，范围为 0 到当前饥饿值。 |

### ExperienceStatus

回调开始时玩家的经验值。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | 当前等级。 |
| `progress` | `f32` | 4 | 升到下一级的经验条已填充的比例。 |
| `total` | `i32` | 8 | 已保存的 `XpTotal` 计数器，独立于等级和进度。 |
