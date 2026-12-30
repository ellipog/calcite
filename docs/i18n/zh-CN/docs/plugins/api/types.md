---
title: 类型
description: 插件 API 中的所有枚举和记录布局，包括它们的值、字段和大小。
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
| `map_decoration_type` | 25 | 地图标记的外观，用于 `live_map_mark`。 |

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
| `upside_down` | 4 | 翻转 Y 轴方向，每个能上下颠倒的方块都会翻过来。 |
| `upside_down_left_right` | 5 | 翻转 Y 轴和 Z 轴方向，相当于 `upside_down` 加 `left_right`。 |
| `upside_down_front_back` | 6 | 翻转 Y 轴和 X 轴方向，相当于 `upside_down` 加 `front_back`。 |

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

### BlockPlaceFlag

自定义方块是如何被放置或移除的，用于 `BlockPlaceCall` 的 `moved`。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `piston` | 1 | 由活塞移动。 |
| `skip_side_effects` | 2 | 用于 `remove`：以 `BlockUpdate` 的 `skip_block_entity_sideeffects` 移除，`/setblock`、`/fill`、`/clone` 和活塞都是如此，因此其方块实体所存放的东西不会掉落。 |

### Priority

同一事件或数据包的多个处理器之间的运行顺序。优先级相同时，先运行依赖项，再按 ID 顺序运行插件。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `early` | 0 | 最先运行。可以更改或取消结果。 |
| `normal` | 1 | 默认优先级。可以更改或取消结果。 |
| `late` | 2 | 在 `normal` 之后。可以更改或取消结果。 |
| `observe` | 3 | 最后运行，可查看最终结果，但不能更改。 |

### CommandAnswer

插件的命令调用没有失败时返回的值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `done` | 0 | 已执行。其他零或以上的值含义相同。 |
| `unknown` | 1313820229 | 对输入者来说没有这个命令，服务器会像对待未知命令那样回答。这是一个不会被无意返回的数。 |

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
| `not_op` | 6 | 所有不是管理员的玩家。 |

### DataOwner

存储记录归谁所有，并随谁迁移（D36）。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 插件的全局实例。键为 0。 |
| `player` | 1 | 玩家，以玩家句柄标识，按 UUID 存储。 |
| `entity` | 2 | 实体，以实体句柄标识，按 UUID 存储。玩家的实体视为该玩家。实体被杀死、自然消失或被丢弃时，其已保存的记录会被移除；实体卸载时会保留。 |
| `chunk` | 3 | 以区块句柄标识的区块，随区域的拆分和合并迁移。 |
| `world` | 4 | 世界，以世界句柄标识。 |

### Lifetime

存储记录的保留期限。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `saved` | 0 | 随自动保存和关服一同保存到世界旁，也写入救援日志。 |
| `session` | 1 | 保存在内存中，直到所属玩家离开、所属实体消失或卸载、所属区块或世界卸载，或服务器停止；热重启时会保留。 |

### TaskOwner

计划任务随哪个对象迁移。任务触发时，在其所有者当时所在的区域内运行。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 全局实例。键为 0。 |
| `player` | 1 | 玩家，在其登出时丢弃。 |
| `entity` | 2 | 实体，在其消失或卸载时丢弃。玩家的实体视为该玩家。 |
| `chunk` | 3 | 区块，在其卸载时丢弃。运行时间到来时如果区块没有完全加载，则跳过这一次。 |

### MessageTarget

消息的去向。消息在同步屏障处投递，先按发送方 ID 升序，再按发送顺序（D50）。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `global` | 0 | 插件的全局实例。键为 0。 |
| `player` | 1 | 玩家所在的区域。 |
| `entity` | 2 | 实体所在的区域。如果届时实体已消失或卸载，消息会被丢弃。 |
| `chunk` | 3 | 区块所在的区域。如果届时区块没有加载，消息会被丢弃，除非其标志要求加载该区块。 |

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
| `entries` | 5 | 按名称列出文件夹中的内容，每行一项：以字节为单位的大小（文件夹为 -1）、自 1970 年以来以毫秒计的最后修改时间，以及名称，之间以空格分隔。不包括链接。自 1.22 起。 |

### PackSource

`resource_pack_publish` 用什么制作资源包。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `file` | 0 | `plugins/<id>/files/` 下的成品 zip，原样提供。 |
| `folder` | 1 | `plugins/<id>/files/` 下的文件夹，由 Calcite 打包成 zip。以点开头的名称不会包含在内。 |
| `zip` | 2 | 成品 zip 的字节，原样提供。 |
| `entries` | 3 | 由 Calcite 打包成 zip 的文件：一个无名 NBT 复合标签，从包内的每个路径（例如 `assets/minecraft/lang/en_us.json`）映射到以字节数组表示的内容。 |
| `bundle` | 4 | 插件自身 `assets/` 文件夹中的成品 zip，原样提供：位于其 `.calcite` 文件中，或位于由服务器构建的插件的文件夹中。1.35 之前的服务器返回 `bad_argument`。 |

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
| `callback` | 11 | 自定义方块、物品或实体类型的回调，是其 `callbacks` 列出的一项，在注册该类型的插件上调用。目标是该类型的注册表条目句柄。输入先是回调的位，即 `BlockCallback`、`ItemCallback` 或 `EntityCallback` 之一，以小端序 u32 表示，然后是该回调指定的布局。它在刻线程上、在方块或实体所在的区域内运行，使用刻预算：`use`、`before_break`、`break` 和 `interact` 在玩家操作时调用，实体的 `tick` 及随后的 `physics` 在其回合结束时调用，`hurt` 在战斗链之后调用，方块的 `neighbor`、`place`、`tick` 和 `random_tick` 在引发它们的步骤结束时按引发顺序调用。它可以读取和设置所在区域的方块。回答为空；或者，`use`、`fall_on`、`before_break`、`interact`、`finish` 和 `release` 回答一个字节，1 表示插件已处理，不再运行模板自身逻辑；`drops`、`pick`、`stacked_on` 和 `stacked_on_me` 回答物品堆；`hurt` 回答一个字节，1 表示接受该次攻击；`physics` 回答一个 `Vec3`；`neighbor`、`tick`、`random_tick` 和 `place` 回答小端序 u32 延迟（1 至 72000 刻），若届时该方块仍是该状态，则在其位置安排一次刻。其他任何回答都算失败，失败的调用不再产生任何效果。 |
| `dialog` | 12 | 玩家对虚拟对话框的首次有效回答仅发送给拥有该对话框的插件，并在客户端预算内处理。目标是虚拟对象句柄。输入是一个 NBT 复合标签，包含 `player`（Long 类型的玩家句柄）、`button`（从 0 开始编号的 Int）和 `fields`（按名称列出对话框输入项的复合标签：文本框为不可信的 String，选项为所选 ID 的 String，复选框为 0 或 1 的 Byte，滑块为 Float）。返回值是状态，而不是数据包。 |
| `service_undo` | 13 | 已启用通知的服务调用被撤销。最外层调用结束后，通知会在原调用的作用域内发出，并携带原服务句柄和输入。 |
| `frame` | 14 | 此插件通过 `connection_translate` 接管的连接上的原始协议帧，或其关闭或登录获准通知。`target` 打包了协议状态（`target & 0xFF`）、`FrameDirection`（`(target >> 8) & 0xFF`：0 为发往服务端，1 为发往客户端，2 为关闭，3 为获准）以及线上包 ID（`target >> 16`，`closed` 和 `accepted` 时为 0）。输入（`packet_read` 或 `invocation_input`）为不含长度与包 ID 的包体，`closed` 时为空，`accepted` 时为最终 NBT 档案。可用 `packet_cancel` 丢弃、`packet_replace` 保留原 ID 替换包体、`frame_replace` 同时替换 ID 与包体、`frame_emit` 向任意方向额外发送帧（`accepted` 时仅限 `clientbound`）。`closed` 调用只读。若 `frame` 调用失败，Calcite 按失败即关闭断开客户端。 |
| `live` | 15 | 对插件的 live 实例的一次调用。目标是一个 `LiveCall`，输入由该调用规定。 |

### LiveCall

除每个插件都会收到的调用之外，服务器在哪些情况下调用 live 实例。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `start` | 1 | 各世界已打开。这是实例收到的第一个调用，在故障或重载之后会再次到来，早于其他一切调用。若前一次调用发生恐慌，或耗尽时间或内存，则是新的实例，因为旧实例的内存已释放。若前一次调用返回负状态，则是同一个实例，内存保留，但重新开始：`chunk_load`、`entity_load` 和 `player_join` 会为现有的一切再次到来。失败的调用用 `live_*` 函数所做的更改保留，而它对其他函数的请求（包括 `data_write`）会被丢弃。无输入。 |
| `stop` | 2 | 实例的最后一个调用，在 `save` 之后：服务器正在停止，尚未进行最后一次保存，或插件正在重载。若此后新版本被拒绝，则旧版本继续运行，同一实例再次收到 `start`。无输入。 |
| `level_tick` | 3 | 一个世界的方块实体已执行完刻。输入：世界句柄（小端序 `u64`）。 |
| `tick_end` | 4 | 所有世界都已执行完刻。无输入。 |
| `chunk_load` | 5 | 含有插件方块实体的区块已完全加载。输入：世界句柄（小端序 `u64`），区块的 X 和 Z（小端序 `i32`），然后对其中每个方块实体给出 X、Y 和 Z（小端序 `i32`）以及方块状态（小端序 `u32`）。 |
| `save` | 6 | 服务器即将保存全部内容，或接下来是 `stop`：请写入改变的内容。无输入。 |
| `chunk_unload` | 7 | 含有插件方块实体的区块不再是完全加载：请写入其中改变的内容。输入与 `chunk_load` 相同。 |
| `use_block` | 8 | 玩家使用方块，可以是任何方块、手持任何东西，早于方块和手持物品的任何动作。输入为 `BlockUseCall`。已处理则回答字节 1；若玩家潜行且手中有东西时仍要使用方块（通常此时只使用手持物品），回答 2；否则回答 0。 |
| `item_use_on` | 9 | 玩家对未处理该操作的方块使用插件的物品。输入为 `BlockUseCall`。已处理则回答字节 1，否则回答 0。 |
| `item_use` | 10 | 玩家对空气使用手持物品。输入为 `EntityInteractCall`，不含实体。已处理则回答字节 1，否则回答 0。 |
| `use_entity` | 11 | 玩家使用实体，可以是任何实体、手持任何东西，早于实体的任何动作。输入为 `EntityInteractCall`。已处理则回答字节 1，否则回答 0。 |
| `attack_block` | 12 | 玩家开始破坏方块。输入为 `BlockUseCall`。若已处理且方块保留，回答字节 1，否则回答 0。 |
| `attack_entity` | 13 | 玩家攻击实体。输入为 `EntityInteractCall`。若已处理且实体不受伤，回答字节 1，否则回答 0。 |
| `menu_click` | 14 | 玩家在由 `live_menu_open` 打开的菜单中点击。输入为 `LiveMenuCall`。由插件移动物品堆并重新发送菜单。 |
| `menu_button` | 15 | 玩家按下了由 `live_menu_open` 打开的菜单中的按钮。输入为 `LiveMenuCall`。 |
| `menu_close` | 16 | 玩家关闭了由 `live_menu_open` 打开的菜单、离开、死亡，或被打开了另一个菜单。输入为 `LiveMenuCall`。在引发它的调用结束之后到来。 |
| `entity_load` | 17 | 插件类型的实体进入了世界，是新的或随区块而来，或在实例启动时已存在；或者它存在期间数据被写入，写入者为 `/data` 或插件自己的 live 调用以外的任何东西，因此请重新读取保存在它上面的内容。输入为 `LiveEntityCall`，其后是小端序 `u32`：它早已存在且数据被写入时为 1，否则为 0。由 live 调用生成的实体，在该调用之后到来。 |
| `entity_unload` | 18 | 插件类型的实体离开了世界：其区块已保存、它去了另一个世界，或已永久消失。输入为 `LiveEntityCall`，其后在永久消失时为 1，否则为 0（小端序 `u32`）。此时已来不及在它上面保存任何东西：需要保留的内容请在变化时用 `live_entity_keep` 保存。 |
| `living_drops` | 19 | 生物死亡，掉落物尚未出现；若由 live 调用杀死，则在该调用之后。不询问玩家和盔甲架。输入为 `LiveEntityCall`，伤害类型的 ID，前面加上其长度（小端序 `u32`），然后以同样方式给出每个物品堆。不返回内容则掉落物保持不变；否则回答字节 1，然后以同样方式给出每个取而代之的掉落物品堆。 |
| `reload` | 20 | 数据包已重新读取：标签、配方等都可能改变。无输入。 |
| `player_join` | 21 | 玩家已加入并进入世界，或在实例启动时已在其中。输入：玩家句柄（小端序 `u64`）。 |
| `player_leave` | 22 | 玩家即将离开，尚未保存：仍可读取和更改。输入：玩家句柄（小端序 `u64`）。 |
| `payload` | 23 | 玩家的客户端在命名空间为插件 ID 的频道上发送了自定义载荷，无论频道是否已注册。输入：玩家句柄（小端序 `u64`），频道，前面加上其长度（小端序 `u32`），然后是载荷数据。 |
| `block_entity_data` | 24 | 服务器把 NBT 写入了插件的一个方块实体：来自 `/data`、`/setblock`、`/fill` 和 `/clone`、结构，或放置它所用的物品；或者它来到世界时没有经过方块的 `place`，因为 `/setblock`、`/fill`、`/clone` 和 `/place template` 的 `strict` 会省去它，无论是否带有 NBT。若有方块的 `place`，则在它之后、引发它的步骤结束时到来。结构放置的内容含有 `calcite:placed`，一个值为 1 的字节，在生成的区块中也是如此，直到 `live_block_entity_write` 写入其他内容为止。插件自己用 `live_block_entity_write` 写入的内容不会通知；自 1.173 起，其他插件写入的内容会通知。输入：世界句柄（小端序 `u64`），X、Y 和 Z（小端序 `i32`），方块状态（小端序 `u32`），然后是它现在的内容，格式与 `live_block_entity_read` 给出的相同。 |
| `container_read` | 25 | 漏斗、漏斗矿车、投掷器或合成器想把物品堆放入插件的一个定义中带有 `container` 的方块，或从中取出。输入：世界句柄（小端序 `u64`），X、Y 和 Z（小端序 `i32`），方块状态（小端序 `u32`），以及从哪一面访问（小端序 `u32`）。现在没有容器则不返回内容；否则回答字节 1，然后按顺序对该面可及的每个槽位给出其编号和物品堆长度（均为小端序 `u32`）以及物品堆。其他插件的实例用 `live_container` 等函数访问该方块时也会收到此调用，但这需要 `container_shared`；不指定面时，面为 6，表示所有槽位。 |
| `container_may` | 26 | 物品堆能否放入 `container_read` 给出的某个槽位，`canPlaceItem` 和 `canPlaceItemThroughFace`，或能否从中取出，`canTakeItem` 和 `canTakeItemThroughFace`。输入与 `container_read` 相同，其后是槽位和取出时为 1、放入时为 0 的值（均为小端序 `u32`），以及物品堆：放入时为要放入的物品堆，取出时为槽位中的全部。可以则回答字节 1，否则回答 0。回答 `container_fits` 的插件只会在取出物品堆时被问到此项。 |
| `container_set` | 27 | `container_read` 给出的一个槽位现在放着另一个物品堆。输入与 `container_read` 相同，其后是槽位（小端序 `u32`）和物品堆。 |
| `chunk_watch` | 28 | 玩家的客户端即将收到含有插件方块实体的区块：请用 `live_block_entity_write` 写入其间改变的内容，客户端收到的就是这些。输入：玩家句柄（小端序 `u64`），其后与 `chunk_load` 相同。 |
| `block_fit` | 29 | `/setblock` 或 `/fill` 即将放下插件的一个方块，其定义带有 `shape` 回调；或结构刚刚放下了它，`updateFromNeighbourShapes`。输入：世界句柄（小端序 `u64`），X、Y 和 Z（小端序 `i32`），方块状态（小端序 `u32`）。回答它在周围方块之间应有的状态（小端序 `u32`），不返回内容则保持不变。命令中写明的属性保留其值。 |
| `projectile_hit` | 30 | 弹射物击中了方块，可以是任何方块，前提是插件有方块带有 `projectile` 回调。在引发它的步骤结束时到来：投掷物届时已不存在，其效果也已产生，但若方块的定义以 `absorbs` 吸收它，则不会产生效果。输入：世界、弹射物及其所有者的句柄（小端序 `u64`），所有者不是在场玩家时为 0，方块的 X、Y 和 Z（小端序 `i32`），其状态和被击中的面（小端序 `u32`），击中位置（三个小端序 `f64`），弹射物类型，前面加上其长度（小端序 `u32`），最后是投掷物或箭所对应的物品堆（如有）。 |
| `block_entity_read` | 31 | 服务器即将读取插件的一个方块实体：`/data`、`/clone`、`/loot`、`/execute if`，或玩家保存结构方块、连同数据选取该方块、用 F3+I 复制它。请用 `live_block_entity_write` 写入其中改变的内容。自 1.173 起，其他插件调用 `live_block_entity_read` 之前也会触发，可能发生在一个刻的中途。由红石触发保存的结构方块读到的是最后写入的内容。输入与 `block_fit` 相同。无回答。 |
| `block_mined` | 32 | 玩家破坏了方块，紧接在 `mineBlock` 磨损其手持物品之后、方块掉落任何东西之前。输入：玩家和世界的句柄（小端序 `u64`），X、Y 和 Z（小端序 `i32`），方块原来的状态（小端序 `u32`），调用了 `mineBlock` 时为 1、创造模式下为 0（小端序 `u32`），然后是玩家主手中现在的物品堆。无回答。 |
| `entity_hit` | 33 | 玩家的攻击或长矛的突刺击中了活体实体，紧接在武器的 `hurtEnemy` 之前：伤害已造成，武器尚未磨损。其中的手是持武器的手。调用期间无法读取或更改盔甲架。输入为 `EntityInteractCall`。无回答。 |
| `entity_seen` | 40 | 玩家开始看到某个由 `live_entity_spawn_data` 请求了此调用的实体。输入为 `LiveEntityCall`，其后是玩家句柄（小端序 `u64`）。回答玩家随之收到的载荷；若玩家只收到任何实体都有的数据包，则不返回内容。 |
| `entity_dismount` | 41 | 乘客离开了插件类型的实体：自行离开、由插件使其离开，或其中一方被移除。输入为载具的 `LiveEntityCall`，乘客的句柄（小端序 `u64`），以及服务器将其放置的位置（`Vec3`）。不返回内容，或回答一个 `Vec3` 把它放到那里，玩家也可以。若届时载具或乘客已不存在，则不使用回答。由插件自己的 live 调用引发的，可在该调用结束前用 `live_event` 取出，否则在其之后调用。 |
| `entity_save` | 42 | 插件类型的实体即将被保存，随区块、世界、骑乘它的玩家或存入结构，或即将被带到另一个维度；或者其数据即将被读取，例如 `/data`、选择器中的 `nbt=` 等，这种情况每刻最多询问一次。live 调用中不能再进行另一次 live 调用，因此 live 调用读取或运行的命令看到的是最后保留的内容。输入为 `LiveEntityCall`。回答从现在起保存在它上面的内容，格式与 `live_entity_keep` 接受的相同，不返回内容则保持不变。 |
| `entity_tick` | 43 | `live_entity_watch` 所请求类型的实体即将执行刻，无论是否在乘坐。输入为 `LiveEntityCall`。无回答。 |
| `item_come` | 44 | 装有插件物品的物品实体进入了世界，是新的或随区块而来，前提是 `live_entity_watch` 请求了此调用，且尚无客户端收到它：插件可以用 `live_entity_remove` 移除它，并在那里放一个自己的实体。输入为 `LiveEntityCall`。无回答。 |
| `craft` | 45 | 合成网格按插件某个 `recipe_serializer` 的配方能做出什么，该配方序列化器的定义带有 `crafting`，对应 `CustomRecipe` 的 `matches` 和 `assemble`：在工作台、玩家自己的网格或合成器中，早于配方管理器顺序中排在它之后的配方。输入：网格的宽和高（小端序 `u32`），像 `CraftingInput` 一样裁剪到有内容的部分，配方 ID，前面加上其长度（小端序 `u32`），然后以同样方式逐行给出每个槽位的物品堆，数量为 1。回答它做出的物品堆，不匹配则不返回内容。对同一网格，回答会保留到配方重新读取或实例重新开始为止，因此不能依赖其他任何东西。 |
| `map_mark_check` | 46 | 某人手中的地图在插件标记所在处被重新绘制，`checkBanners`：若标记所代表的东西已不在那里，插件可以用 `live_map_mark` 更改它，或用 `live_map_unmark` 取下它。按标记所在的方块列触发，在该列绘制后不久到来，仅限未锁定的地图和没有天花板的维度。输入：世界句柄（小端序 `u64`），地图 ID（小端序 `i32`），标记的键，前面加上其长度（小端序 `u32`），然后是其数据。无回答。 |
| `container_fits` | 60 | 针对要放入的物品堆的 `container_may`，对所有槽位只问一次：按 `canPlaceItem` 和 `canPlaceItemThroughFace`，该物品堆可以放进 `container_read` 给出的哪些槽位。输入与 `container_read` 相同，其后是物品堆。回答字节 1，然后是这些槽位的编号（小端序 `u32`），顺序不限，都放不进则不给编号。现在没有空间容纳它的槽位可以省略，反正也放不进去：漏斗会先问这个，有槽位时才读取容器。若方块在该面不是容器，只回答字节 1。插件若不返回内容或回答 0，此后直到实例重新开始，都会改为对每个槽位询问 `container_may`，因此要么为插件的所有容器回答，要么都不回答。 |
| `storage_read` | 61 | 其他插件的实例通过 `live_storage_read` 读取本插件某个方块的资源存储，该方块的定义带有 `storage`。输入：世界句柄（小端序 `u64`），X、Y 和 Z（小端序 `i32`），方块状态（小端序 `u32`），面（小端序 `u32`，未指定时为 6），以及资源类型（小端序 `u32`，`StorageKind`）。该面没有这种存储时不返回内容，否则返回字节 1，然后依次给出各个视图，每个视图前为其长度（小端序 `u32`）：变体的长度（小端序 `u32`）、变体、数量和容量（小端序 `i64`）。没有资源时变体为空，能量的变体始终为空；否则为资源的运行时 ID（小端序 `u32`），有组件时后接无名的二进制 NBT 复合标签。 |
| `storage_move` | 62 | 其他插件的实例通过 `live_storage_move` 向本插件某个方块放入资源或从中取出资源，该方块的定义带有 `storage`。输入与 `storage_read` 相同，后接最多移动的数量（小端序 `i64`）、取出为 1 或放入为 0（小端序 `u32`）、仅模拟为 1 或实际移动为 0（小端序 `u32`），以及变体。只移动资源和组件都相同的内容。返回已移动或将会移动的数量（小端序 `i64`）。模拟时不得改变任何内容。请先检查、最后写入：此调用失败时，即使资源已经移动，调用方也会得到 `service_failed`。请按 NBT 比较组件，不要按字节比较，因为键的顺序不固定。没有组件时后面不带复合标签，空的复合标签无效。没有移动任何内容时请应答 0：对实际移动不作应答会被视为失败。 |
| `storage_slot_move` | 63 | 其他插件的实例通过 `live_storage_slot_move` 向本插件某个方块的单个槽位或储罐放入资源或从中取出资源，该方块的定义带有 `storage`。输入与 `storage_move` 相同，变体之前多一个槽位（小端序 `u32`）。槽位从 0 开始，按插件在 `storage_read` 中对同一面列出视图的顺序计数，因此空槽位也要列出，槽位的编号必须保持不变。存储不能按槽位访问时只应答字节 0，并且不移动任何资源；否则应答字节 1，以及已移动或将会移动的数量（小端序 `i64`），槽位不存在时为 0。其余与 `storage_move` 相同。 |
| `item_storage_read` | 64 | 其他插件的实例通过 `live_item_storage_read` 读取本插件某个物品所含的内容，该物品的定义带有 `storage`。输入：类型（小端序 `u32`，`StorageKind`），然后是只有一个物品的物品堆，格式与 live 调用相同。应答方式与 `storage_read` 相同：物品不含此类内容时不作应答，否则应答字节 1 和各视图。 |
| `item_storage_move` | 65 | 其他插件的实例通过 `live_item_storage_move` 询问：向本插件某个物品放入资源或从中取出资源后，它会变成什么，该物品的定义带有 `storage`。输入：类型（小端序 `u32`，`StorageKind`）、最多移动的数量（小端序 `i64`）、取出为 1 或放入为 0（小端序 `u32`）、只有一个物品且前面带有长度（小端序 `u32`）的物品堆，以及与 `storage_move` 相同的变体。物品不含此类内容时不作应答；否则应答字节 1、已移动的数量（小端序 `i64`）和变化后的物品堆，为一个物品或空。不得改变其他任何内容：调用方可能丢弃该应答，那样就等于什么都没有发生。 |

### LiveWatch

`live_entity_watch` 请求什么，各位可组合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `come` | 1 | 为它们提供 `entity_load` 和 `entity_unload`，与插件自己的实体相同。 |
| `tick` | 2 | 在其每一刻之前提供 `entity_tick`。 |
| `items` | 4 | 仅用于 `minecraft:item`，且单独使用：为每个装有插件物品的物品实体提供 `item_come`。 |

### StorageKind

存储中存放的内容，用于 `live_storage_read` 和 `live_storage_move`，以及所有者的 `storage_read` 和 `storage_move` 调用。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `item` | 1 | 物品：变体为物品的运行时 ID 和可选的组件，数量为个数。 |
| `fluid` | 2 | 流体：变体为流体的运行时 ID 和可选的组件，数量单位为 droplet，一桶为 81000。 |
| `energy` | 3 | 能量：变体为空，数量和容量为能量单位。 |

### LiveUpdate

`live_block_update` 通知什么。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `neighbors` | 0 | `updateNeighborsAt`：周围的六个方块。 |
| `neighbors_except` | 1 | `updateNeighborsAtExceptFromFacing`：周围除 `side` 面以外的方块。 |
| `comparators` | 2 | `updateNeighbourForOutputSignal`：读取它的比较器。 |
| `one` | 3 | 对方块自身调用 `neighborChanged`。 |
| `clients` | 4 | `sendBlockUpdated`：重新发送方块及其方块实体。 |
| `shapes` | 5 | `updateNeighbourShapes`：周围的方块根据那里的状态 `source` 调整自己。 |
| `indirect` | 6 | `updateIndirectNeighbourShapes`：那里的状态 `source` 所及的较远方块，例如红石粉所及的方块。 |

### LiveSignal

`live_signal` 读取哪种红石信号。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `best` | 0 | `getBestNeighborSignal`：周围方块给它的最强信号。 |
| `from` | 1 | `getSignal`：该位置的方块给予位于 `side` 反面的方块的信号。 |
| `direct_from` | 2 | `getDirectSignal`，方向与 `from` 相同。 |
| `direct_to` | 3 | `getDirectSignalTo`：周围方块给它的最强直接信号。 |
| `analog` | 4 | `getAnalogOutputSignal`：位于 `side` 的比较器从它读到的值。 |

### TranslateFlag

使用 `connection_translate` 接管连接原始帧转换时的选项标志。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `own_login` | 1 | 由插件接管登录阶段的线协议交互，替代 Calcite 的 26.4.1 X25519 登录流程。Calcite 将所有登录入站帧转发到 `frame` 调用，并等待 `connection_login_complete` 或 `connection_disconnect`。 |
| `connection_heap` | 2 | 仅限原生 Calx SDK。`calcite.abi.connection_frame` 在每个连接的独立堆中保存状态（整个服务器最多同时保留 256 个连接堆），使用插件的堆大小上限。连接关闭、调用失败或插件卸载时释放。其他运行时返回 unsupported。 |
| `notify_accepted` | 4 | 需要 `own_login`。在所有准入检查和重复连接等待结束后接收一次 `accepted` 通知。拒绝时不通知。 |
| `legacy_login` | 8 | 由 Calcite 使用各协议的密钥交换流程验证 1.8 至 26.3 正式版客户端。不能与 `own_login` 同时使用。 |
| `resume` | 16 | 热重启后，插件可以在 play 状态下重新接管连接，玩家因此保持在线。新进程会把客户端的握手再次交给插件。使用此选项认领连接的插件会先收到 `play` 状态下发往客户端、用于清除 Boss 栏和玩家列表的帧，然后是 `start_configuration`，随后像新玩家一样收到配置阶段和 `login`。`connection_state_read` 会返回 ID 相同的插件在旧进程中最后保存的内容。没有此选项时，玩家需要重新加入。 |

### EventFlag

`event_flags` 返回的当前事件状态。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `cancellable` | 1 | 处理程序可以取消该事件。没有此位时，`event_cancel` 返回 `denied`。即便如此，`player_break_check` 或 `block_break_check` 中的否决也不可撤销。 |
| `writable` | 2 | 处理程序至少可以修改一个字段。`event_set_field` 仍可能拒绝其他字段，例如已经生成了部分掉落物的 `block_break` 的 `drops`。 |
| `cancelled` | 4 | 该事件目前已被取消，与 `event_cancelled` 一致。 |

### ParticleFlag

`particle_show` 显示粒子的方式。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `force` | 1 | 与 `/particle` 的 `force` 相同：最远 512 格，调低了粒子效果的玩家也能看到。没有此位时，客户端不显示 32 格以外的粒子。 |

### BlockCallback

自定义方块的回调，每种回调各占一位，由定义中的 `callbacks` 指定：它们决定该插件为该方块处理哪些原版方块方法。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `neighbor` | 1 | `neighborChanged`：旁边的方块变了。在模板自身逻辑之后，且方块仍是该状态时调用。输入为 `BlockNeighborCall`；对 live 实例，其后还有变化处的 `BlockPos`。 |
| `tick` | 2 | `tick`：该位置上计划的刻更新已运行。在模板自身逻辑之后运行。输入为 `BlockTickCall`。 |
| `random_tick` | 4 | `randomTick`：方块收到了随机刻更新。它的各个状态均可收到随机刻更新。在模板自身逻辑之后运行。输入为 `BlockTickCall`。 |
| `use` | 8 | `useWithoutItem` 和 `useItemOn`：玩家使用了方块。在模板自身逻辑之前运行。输入为 `BlockUseCall`。 |
| `break` | 16 | `playerDestroy`：玩家破坏了方块。在模板自身逻辑之后运行。输入为 `BlockBreakCall`。 |
| `place` | 32 | `onPlace`：方块被放置。在模板自身逻辑之后运行。输入为 `BlockPlaceCall`。 |
| `remove` | 64 | 它被另一种方块取代。输入为 `BlockPlaceCall`，其中 `state` 是它原来的状态，`old` 是现在那里的状态。当 `moved` 含有 `skip_side_effects` 时，它不掉落所存放的任何东西。 |
| `shape` | 128 | `updateShape`：旁边的方块改变了形状。在模板自身逻辑之后。输入为 `BlockNeighborCall`，其中 `source` 是那里的方块，`orientation` 是它所在的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `inside` | 256 | `entityInside`：实体的碰撞箱在一刻内的移动中进入了该方块的空间，与方块形状无关。每个方块每刻一次，在该世界的实体都执行完刻之后；玩家则在自己的刻之后。输入为 `BlockEntityCall`。 |
| `land` | 512 | 实体移动了，而这是它所在的方块，`getOnPosLegacy`，无论它是否摔落：它站在上面时自己的每次移动都会触发。在与 `inside` 相同的刻之后。输入为 `BlockEntityCall`。 |
| `step_on` | 1024 | `stepOn`：方块对实体起作用时，实体正站在它上面，每刻一次。在与 `inside` 相同的刻之后。输入为 `BlockEntityCall`。 |
| `fall_on` | 2048 | `fallOn`：实体摔落到该方块上。输入为 `BlockEntityCall`，其中 `amount` 是摔落高度。在摔落造成伤害之前询问；对玩家以外的实体，在与 `inside` 相同的刻之后询问。回答 1 可阻止伤害，对矿车则是阻止乘客受伤。否则由方块的 `fall_damage`，或它在 `counts_as` 中所算作的方块，决定剩余的摔落伤害。对下落的方块或会爆炸的 TNT 矿车，回答不改变任何东西。 |
| `projectile` | 4096 | `onProjectileHit`：弹射物击中了它。输入为 `BlockEntityCall`，其中 `side` 和 `at` 表示位置，`by` 是射出它的玩家。此时弹射物可能已不存在。 |
| `minecart` | 8192 | 矿车驶过该方块，前提是它是铁轨：每刻一次；启用 `minecart_improvements` 时在一刻中经过的第一根铁轨上触发。在与 `inside` 相同的刻之后。输入为 `BlockEntityCall`。 |
| `neighbor_changed_entity` | 16384 | 比较器从旁边（北、南、西或东）的方块读到的值变了，例如容器中的物品堆变化时。输入为 `BlockNeighborCall`，其中 `source` 是那里的方块；对 live 实例，其后还有它的 `BlockPos`。 |
| `before_break` | 32768 | `playerWillDestroy`：玩家正在破坏该方块，方块和它的方块实体都还在。输入为 `BlockBreakCall`。回答 1 时，方块保持插件留下的样子，不掉落任何东西，与 `removeBlock` 没有改变任何东西时相同。 |
| `drops` | 65536 | `getDrops`：方块即将掉落物品，用它代替战利品表，前提是 `block_drops` 已开启。输入为 `BlockEntityCall`，其中 `entity` 是破坏者或 0，`amount` 是破坏它的爆炸的半径或 0，其后是工具，即 live 函数所用格式的物品堆，或者没有内容。玩家破坏时，方块和它的方块实体都还在；其他情况下在该步骤结束时询问，早于方块自己的 `remove`。回答每个要掉落的物品堆，前面各加上其长度（小端序 `u32`）。调用失败时按战利品表掉落。用 `live_event` 取出时不需要回答：由插件自己掉落物品堆。 |
| `pick` | 131072 | `getCloneItemStack`：玩家选取该方块。输入为 `BlockEntityCall`，其中 `entity` 是该玩家，`amount` 在方块数据也要写入物品堆时为 1，否则为 0。回答物品堆，前面加上其长度（小端序 `u32`）；没有则不返回内容。调用失败时选取该状态的 `picked` 物品，没有则选取方块自己的物品。 |
| `open` | 262144 | `DoorBlock.setOpen`：生物或风弹打开或关闭它，适用于定义中有 `door` 的方块。输入为 `BlockEntityCall`，其中 `entity` 是该生物或 0，`amount` 为 1 表示打开，为 0 表示关闭。由插件设置方块、播放声音并触发游戏事件。没有此回调时只改变它的 `open`。 |

### EntityCallback

自定义实体类型的回调，每种回调各占一位，由定义中的 `callbacks` 指定。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `tick` | 1 | 实体的刻更新，在模板自身的刻更新后运行。输入为 `EntityTickCall`。 |
| `physics` | 2 | 实体的移动和物理计算。输入为 `EntityPhysicsCall`。在 `tick` 后运行；返回 `Vec3` 以进行带碰撞检测的移动，无返回值则保持原位。 |
| `collide` | 4 | 它与其他实体的碰撞，包括乘坐它的实体。输入为 `EntityCollideCall`。只报告重叠，不产生推力。 |
| `interact` | 8 | 玩家与它交互，在模板自身的处理之前。输入为 `EntityInteractCall`。 |
| `hurt` | 16 | 实体受伤。输入为 `EntityHurtCall`。在战斗链之后运行；1 表示接受，0 或无返回值表示忽略。 |

### ItemCallback

自定义物品的回调，每个占一位，对应其定义中 `callbacks` 的名称。各回调在玩家操作时调用，`dispense` 在发射器的刻结束时调用，使用刻预算。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `use_tick` | 1 | `onUseTick`：玩家继续使用了它一刻，在从剩余时间中扣除这一刻之前调用。消耗品的粒子和声音在此之前产生；带有 `minecraft:kinetic_weapon` 的物品堆不会收到此调用。输入为 `ItemUseCall`。 |
| `finish` | 2 | `finishUsingItem`：使用持续到了最后一刻。输入为 `ItemUseCall`。若插件已完成该物品的效果，则回答 1，调用后手中的东西就留在手中；否则按其 `minecraft:consumable` 消耗。两种情况下，随后都会处理冷却和 `minecraft:use_remainder`。 |
| `release` | 4 | `releaseUsing`：玩家在使用结束前松开了它，手中仍是同一物品。输入为 `ItemUseCall`。若它起了作用则回答 1，随后处理冷却和 `minecraft:use_remainder`。 |
| `stacked_on` | 8 | `overrideStackedOnOther`：玩家用光标上的它点击了一个槽位。输入为 `ItemClickCall`。不返回内容表示按点击的原有效果处理；否则依次回答槽位和光标改为持有的内容，各为一个物品堆，前面加上其长度（小端序 `u32`）。槽位不允许的更改不会执行，该次点击不起作用。 |
| `stacked_on_me` | 16 | `overrideOtherStackedOnMe`：玩家点击了它所在的槽位，光标上是另一个物品堆或为空，且那个物品堆没有接管该次点击。输入和回答与 `stacked_on` 相同。 |
| `dispense` | 32 | `DispenseBehavior.execute`：发射器选中它准备发射。输入为 `ItemDispenseCall`。若用掉了物品堆中的一个，则回答 1，并伴有发射器的声音和烟雾；否则按其 `minecraft:dispense_behavior` 处理。 |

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

玩家移动的原因。`player_move_block` 目前只报告 `walk`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `walk` | 0 | 玩家自身的移动。 |
| `teleport` | 1 | 传送。 |
| `vehicle` | 2 | 玩家乘坐的载具。 |
| `pushed` | 3 | 受实体、活塞或水推动。 |

### TeleportRelative

事件开始时传送中采用相对值的部分。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `x` | 1 | 以玩家当前的 X 坐标为基准移动。 |
| `y` | 2 | 以玩家当前的 Y 坐标为基准移动。 |
| `z` | 4 | 以玩家当前的 Z 坐标为基准移动。 |
| `yaw` | 8 | 相对于玩家当前的偏航角旋转。 |
| `pitch` | 16 | 相对于玩家当前的俯仰角旋转。 |
| `velocity_x` | 32 | 保留 X 轴上的速度分量。 |
| `velocity_y` | 64 | 保留 Y 轴上的速度分量。 |
| `velocity_z` | 128 | 保留 Z 轴上的速度分量。 |
| `rotate_velocity` | 256 | 先按偏航角和俯仰角的变化旋转速度向量，再保留相应的分量。 |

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

### LootAction

玩家打开容器时，预留该容器的插件请求执行的操作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 拒绝打开容器或撤回先前的请求。 |
| `resume` | 1 | 恢复已保存的视图，不重新抽取战利品。 |
| `roll` | 2 | 为该玩家从战利品表中抽取物品。 |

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
| `natural` | 0 | 自然生成，包括灾厄巡逻队、幻翼、僵尸围城、猫和流浪商人。 |
| `spawner` | 1 | 刷怪笼或试炼刷怪笼。 |
| `spawn_egg` | 2 | 刷怪蛋。 |
| `breeding` | 3 | 繁殖、孵化，或潜影贝、悦灵的复制。 |
| `command` | 4 | 命令。 |
| `plugin` | 5 | 插件。 |
| `chunk_generation` | 6 | 区块生成，包括其中的结构。 |
| `structure` | 7 | 放置到世界中的结构，例如通过 `/place`。 |
| `conversion` | 8 | 其他实体转化而来，例如僵尸村民被治愈。 |
| `other` | 9 | 其他情况，例如掉落物、弹射物、下落的方块、搭建的傀儡或袭击。 |

### OrbSource

产生经验球的奖励来源。以后的版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `bottle` | 0 | 附魔之瓶破碎。 |
| `trade` | 1 | 商人发放交易奖励。 |
| `breeding` | 2 | 动物繁殖。 |
| `fishing` | 3 | 玩家钓到物品并收竿。 |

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
| `complete` | 9 | 从空气开始生成包含生物群系和地物的独立区块。Calcite 负责计算高度图。工具会跳过原版的初始生物生成，并比较生成器提供的实体。仅限生成器工具。 |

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

### VisibilityProfile

`hide-ores-raycast` 向某个玩家显示多少内容，用于 `player_set_visibility_profile`。配置只会比管理员的设置显示得更少，绝不会更多。以后的版本可能会增加新的取值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `ordinary` | 0 | 使用管理员的设置。 |
| `strict_rays` | 1 | 视线从玩家眼睛当前所在的位置发出，而不是从即将到达的位置发出。 |

### WorldFlag

世界中成立的情况，即 `WorldState.flags` 的各个位。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `raining` | 1 | 正在下雨，与 `weather_change` 的值一致。玩家会看到雨势在大约五秒内逐渐变大。 |
| `thundering` | 2 | 雷暴已开启，与 `weather_change` 的值一致。只有同时下雨时才会表现出来。 |
| `has_weather` | 4 | 该世界可以有天气。没有此位时既不下雨也不打雷。 |
| `has_clock` | 8 | 该世界有一个决定其时间的时钟。 |
| `fixed_time` | 16 | 该世界的类型使天空固定在某一时间，如下界和末地。末地的时钟仍会走动。 |
| `time_running` | 32 | 时钟在走动：未暂停，且游戏规则 `advance_time` 已开启。`/tick freeze` 不影响此位，尽管那时时钟是停着的。 |
| `hardcore` | 64 | 服务器的世界为极限模式。 |
| `pvp` | 128 | 玩家可以互相伤害。 |
| `spawning` | 256 | 生物会自行生成。 |

### WorldStateField

`world_state_change` 事件所涉及的内容，也就是其 `before` 和 `after` 的含义。以后的版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `time` | 0 | `WorldState.time`，因时间流逝以外的原因改变。 |
| `weather` | 1 | `WorldFlag` 的 `raining` 和 `thundering` 位：0 晴天，1 下雨，3 雷暴，2 为没有下雨的雷暴，玩家看到的是晴天。 |
| `difficulty` | 2 | `WorldState.difficulty`。 |
| `pvp` | 3 | 玩家是否可以互相伤害，0 或 1。 |
| `spawning` | 4 | 生物是否会自行生成，0 或 1。 |
| `time_running` | 5 | 时钟是否走动，0 或 1，`/tick freeze` 不会改变它。 |

### StateCause

改变世界状态或游戏规则的原因。以后的版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `command` | 0 | 命令，无论由谁执行。 |
| `sleep` | 1 | 玩家睡过了夜晚。 |
| `cycle` | 2 | 天气自身的周期。 |
| `plugin` | 3 | 插件的 `world_set_*` 调用。 |
| `client` | 4 | 管理员在其游戏菜单中操作。 |
| `management` | 5 | 管理服务器。 |
| `test` | 6 | 游戏测试的环境。 |

### BlockFlag

方块状态具有的特性，即 `BlockInfo.flags` 的各个位。只检查需要的位，后续版本可能会设置更多位。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `air` | 1 | 空气、洞穴空气或虚空空气。 |
| `solid` | 2 | 按游戏自身规则判定为实心，主要取决于碰撞箱的大小：台阶是，地毯不是。 |
| `replaceable` | 4 | 在该处放置方块会取代它，例如矮草丛和水。 |
| `liquid` | 8 | 水、熔岩或气泡柱。含水方块虽有 `fluid`，但不算。 |
| `fluid_source` | 16 | 其中的流体是源头。 |
| `full_cube` | 32 | 碰撞形状的六个面都与单位方块的对应面重合。 |
| `opaque` | 64 | 会遮住后方的完整立方体，例如石头，而玻璃不是。 |
| `conductor` | 128 | 红石能量可以穿过它。 |
| `needs_tool` | 256 | 不用正确的工具破坏就没有掉落物。 |
| `lava_burns` | 512 | 附近的熔岩可能将它点燃。 |
| `random_ticks` | 1024 | 会接收随机刻，例如农作物。 |
| `collides` | 2048 | 会与其他东西碰撞：碰撞箱不为空。 |
| `falls` | 4096 | 失去支撑时会下落，例如沙子、铁砧、脚手架和倒挂的滴水石锥。 |
| `held_by_block_entity` | 8192 | 仅因其方块实体而无法被活塞推动，因此 `BlockInfo.push` 为 `blocked`，但方块本身可以移动，例如箱子。连同数据移动方块的机制可以带走它；黑曜石或声明为 `immoveable` 的方块则不行。 |

### PushReaction

活塞对方块的作用，用于 `BlockInfo.push`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `moves` | 0 | 可推也可拉。 |
| `pushes` | 1 | 可推但不可拉，例如带釉陶瓦。 |
| `breaks` | 2 | 将其破坏。 |
| `blocked` | 3 | 无法移动，例如黑曜石、基岩、伸出的活塞和大多数带有方块实体的方块。 |

### BlockShapeKind

`block_shape` 返回方块的哪种形状。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `collision` | 0 | 实体会碰撞的部分。水和熔岩没有。 |
| `outline` | 1 | 玩家指向的部分，绘制在所看方块的周围。 |

### SoundSource

声音遵循哪个音量设置。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `master` | 0 | 主音量。 |
| `music` | 1 | 音乐。 |
| `records` | 2 | 唱片机和音符盒。 |
| `weather` | 3 | 天气。 |
| `blocks` | 4 | 方块。 |
| `hostile` | 5 | 敌对生物。 |
| `neutral` | 6 | 友好生物。 |
| `players` | 7 | 玩家。 |
| `ambient` | 8 | 环境。 |
| `voice` | 9 | 语音。 |
| `ui` | 10 | 界面。 |

### LiveClip

射线与方块的哪种形状相交，`ClipContext.Block`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `collider` | 0 | 其碰撞形状。 |
| `outline` | 1 | 其轮廓。 |
| `visual` | 2 | 其视觉形状。 |
| `fall_damage` | 3 | 其碰撞形状；若方块会重置摔落，则为整个方块。 |

### LiveClipFluid

射线与哪些流体相交，`ClipContext.Fluid`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 无。 |
| `source` | 1 | 源头。 |
| `any` | 2 | 全部。 |
| `water` | 3 | 水。 |

### LiveExplosion

爆炸对方块的作用，`Level.ExplosionInteraction`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 无。 |
| `block` | 1 | 像床爆炸那样破坏方块。 |
| `mob` | 2 | 在允许生物破坏的地方破坏方块。 |
| `tnt` | 3 | 像 TNT 那样破坏方块。 |
| `trigger` | 4 | 像风弹那样触发方块。 |

### LiveLight

`live_light` 读取哪种光照。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `sky` | 0 | 天空光，夜间不减弱。 |
| `block` | 1 | 方块发出的光。 |
| `both` | 2 | `getMaxLocalRawBrightness`：两者中较亮的，其中天空光按现在的昏暗程度计算。 |

### LiveEntities

`live_entities` 给出哪些实体。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `players` | 1 | 玩家。 |
| `items` | 2 | 物品实体。 |
| `living` | 4 | 其他活体实体。 |
| `own` | 8 | 插件类型的实体。 |
| `others` | 16 | 其余的。 |

### LiveRemove

`live_entity_remove` 如何移除实体。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `discard` | 0 | 直接消失，如同 `discard`。 |
| `kill` | 1 | 死亡，如同 `kill`，并掉落其掉落物。 |

### LivePlace

`live_entity_place` 如何移动实体。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `set` | 0 | `setPos` 及其旋转：客户端会看到它移动过去。对玩家只改变服务器端。 |
| `teleport` | 1 | `teleportTo`：客户端立即看到它在那里。 |

### LiveMover

使实体移动的是什么，`MoverType`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `self` | 0 | 它自己。 |
| `player` | 1 | 玩家。 |
| `piston` | 2 | 活塞。 |
| `shulker_box` | 3 | 潜影盒。 |
| `shulker` | 4 | 潜影贝。 |

### LiveField

实体的数值字段。标志值为 0 或 1。距离以方块为单位。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `on_ground` | 0 | 它是否在地面上。 |
| `fall_distance` | 1 | 它已摔落的距离，以方块为单位。 |
| `fire_ticks` | 2 | 它还会燃烧多少刻。 |
| `no_gravity` | 3 | 它是否不受重力影响。 |
| `air` | 4 | 其空气值，以刻为单位。 |
| `invulnerable` | 5 | 它是否不会受伤。 |
| `silent` | 6 | 它是否不发出声音。 |
| `glowing` | 7 | 它是否发光。 |
| `invisible` | 8 | 它是否隐形。 |
| `head_yaw` | 9 | 其头部的偏航角，以度为单位。插件自己的实体从首次设置起才有此值，并像活体实体的那样发送。不会保存。 |
| `body_yaw` | 10 | 其身体的偏航角，以度为单位。不会发送，因为客户端会自行计算；对插件自己的实体不起作用。 |
| `health` | 11 | 其生命值，以半颗心为单位。 |
| `item_age` | 12 | 物品实体的年龄，以刻为单位。 |
| `pickup_delay` | 13 | 物品实体还有多少刻不能被捡起。 |
| `portal_cooldown` | 14 | 它还有多少刻不能使用传送门。 |
| `exhaustion` | 15 | 加到玩家消耗度上的值，每 4 点消耗一点饱和度或饥饿值。 |
| `no_physics` | 16 | 它是否能穿过方块。 |
| `sneaking` | 17 | 它是否潜行。 |
| `fire_immune` | 18 | 火是否不伤害物品实体、玩家或插件自己的实体。玩家和插件自己实体的此项不会保存。 |
| `gliding` | 64 | 活体实体是否在滑翔，无论有没有鞘翅。不能滑翔的玩家会在下一刻被服务器中止。 |
| `closed` | 65 | 是否除带 `force` 的 `live_entity_ride` 或 `/ride` 外，任何东西都不能乘坐它。插件自己的实体始终如此。不会保存。 |
| `shaken` | 66 | 船或矿车像被击打一样摇晃，累积伤害为此值，每刻减 1：下一次击打使其超过 40 时会损坏。 |
| `sitting` | 67 | 狼、猫、鹦鹉或鹦鹉螺是否处于坐姿。自 1.175 起，也表示狐狸或熊猫是否坐着。 |
| `float_ticks` | 68 | 玩家凭自身或其驾驭之物在空中悬浮了多少刻：悬浮超过 80 刻会被服务器踢出。对被托住的玩家请每刻设为 0。 |
| `furnace_fuel` | 69 | 动力矿车的燃料，以刻为单位。 |
| `step_height` | 70 | 活体实体步高属性的基础值，以方块为单位。会保存。 |
| `xxa` | 71 | 生物自行向其左侧行走的程度，`xxa`，小于 0 为向右，直到它决定下一步动作。 |
| `zza` | 72 | 生物自行向前行走的程度，`zza`，小于 0 为向后，直到它决定下一步动作。 |
| `no_action_time` | 73 | 活体实体已有多少刻无所事事：超过 100 的生物不会闲逛，对其他实体没有影响。 |
| `breathes` | 74 | 玩家如何呼吸：0 与原版相同，1 在水下也能呼吸，如同水下呼吸效果，2 完全不能呼吸，无论身在何处都如同眼睛在水下。不会保存。 |
| `unseen` | 75 | 生物是否最远只能在 2 格外看到玩家，`getVisibilityPercent` 为 0；正在追逐他或对他愤怒的生物，会在其每第 16 刻放弃。不会保存。 |
| `box_width` | 76 | 玩家碰撞箱的宽度，以方块为单位，代替其姿势的宽度；0 恢复原值。不会保存。 |
| `box_height` | 77 | 玩家碰撞箱的高度，以方块为单位，代替其姿势的高度；0 恢复原值。不会保存。 |
| `box_eyes` | 78 | 玩家眼睛距脚部的高度，以方块为单位，代替其姿势的高度；0 恢复原值。不会保存。 |
| `heavy` | 79 | 水下的玩家是否算作不在水下，`isUnderWater`，从而在水底行走而不开始游泳。呼吸和挖掘速度不受此影响。不会保存。 |
| `damage_cooldown` | 80 | 活体实体还有多少刻只承受超出上次伤害的部分，`damageCooldownTime`：大于 10 时有效。 |
| `needs_sync` | 81 | 是否在下次更新时发送其位置和运动，`needsSync`，即使尚未轮到它。 |
| `fishing_max_distance` | 82 | 该鱼钩最远可以离垂钓者多少格，大于 0 且不超过 512，初始值为 32。下一游戏刻或收竿时会检查新上限。 |
| `air_drag` | 83 | 只读。在空气中保留的竖直速度比例。生物的数值包含当前的空气阻力修正。 |
| `default_gravity` | 84 | 只读。重力加速度，单位为方块每刻平方，重力关闭时也返回此值。包含当前的属性修饰符，以及矿车在水中的较小重力。 |
| `gravity` | 85 | 只读。同一个数，重力关闭时为 0。不包含缓降等效果。 |
| `interested` | 86 | 狐狸或狼是否歪着头。启用 AI 且没有存活目标的狐狸会在下一刻停止。 |
| `crouching` | 87 | 狐狸是否伏低身子。启用 AI 且没有存活目标时，会在下一刻停止。 |
| `sleeping` | 88 | 狐狸是否在睡觉。启用 AI 时，水、雷暴或目标会使它醒来。 |
| `pouncing` | 89 | 狐狸是否正在扑向猎物。只改变姿势，不会让它跳起。 |
| `faceplanted` | 90 | 狐狸的头是否插在雪里。启用 AI 时，约 2 秒后会脱身。 |
| `defending` | 91 | 狐狸是否在保护它信任的对象。失去目标后结束。 |
| `rolling` | 92 | 熊猫是否在打滚。持续 32 刻后结束。 |
| `on_back` | 93 | 熊猫是否仰躺着。 |
| `sneezing` | 94 | 熊猫是否快要打喷嚏。写入 0 会中止，并把 `sneeze_ticks` 设为 0。 |
| `sneeze_ticks` | 95 | 熊猫快要打喷嚏的状态已持续多少刻，0 到 20。`sneezing` 开启时，它会在 20 之后的那一刻打喷嚏。 |
| `eating_ticks` | 96 | 熊猫已经吃了多少刻，0 到 32767；没有在吃时为 0。如果它没有坐着或没有拿着东西，下一刻就会停止。 |
| `unhappy_ticks` | 97 | 熊猫还会摇头多少刻，0 到 32767。 |
| `lying` | 98 | 猫是否躺着。 |
| `head_up` | 99 | 猫是否抬着头放松，就像它即将躺到床上之前那样。 |
| `rearing` | 100 | 马、驴、骡、亡灵马或北极熊是否用后腿站立。马会一直站立，直到写入 0、有人骑上它或它自行扬起前蹄。 |
| `dashing` | 101 | 骆驼或鹦鹉螺是否在冲刺。写入 1 会开始冲刺冷却，但不会推动它。 |
| `dancing` | 102 | 悦灵或猪灵是否在跳舞。写入 0 会让它停下。写入 1 会让猪灵一直跳舞，直到你让它停下。用 `live_mob_spot_set` 指定唱片机可让悦灵开始。 |
| `playing_dead` | 103 | 美西螈是否在装死。启用 AI 时，写入 1 会持续 200 刻，与受到攻击后相同。 |
| `shivering` | 104 | 炽足兽是否在发抖并减速。启用 AI 时，它每一刻都会重新检查自己站在什么里面。 |
| `resting` | 105 | 蝙蝠是否倒挂着休息。启用 AI 时，如果上方没有实心方块，它会起飞。 |
| `sniffer_state` | 106 | 嗅探兽在做什么：0 无，1 愉悦，2 嗅闻，3 嗅探，4 搜寻，5 挖掘，6 站起。变为 1、2、3 或 6 时会发出声音。开始挖掘 120 刻后会掉落种子。 |
| `golem_state` | 107 | 铜傀儡在箱子旁做什么：0 无，1 取出物品，2 没有可取的物品，3 放入物品，4 没有空位可放。 |
| `wet` | 108 | 只读。狼是否湿着，直到它把身上的水甩干。 |
| `max_temper` | 109 | 只读。该种马、骆驼或羊驼的温顺度上限。温顺度越接近上限，就越容易被驯服。 |
| `going_home` | 110 | 只读。海龟是否正在返回它的出生海滩。 |
| `laying_egg` | 111 | 只读。海龟是否正在挖沙产卵。 |
| `school_size` | 112 | 只读。这条鳕鱼、鲑鱼或热带鱼所带领的鱼群有多少条鱼，包括它自己；没有带领鱼群时为 1。 |
| `max_school_size` | 113 | 只读。该种鱼的鱼群最多可以有多少条鱼。 |
| `shearable` | 114 | 只读。现在对绵羊、哞菇、沼骸、雪傀儡、硫方怪或铜傀儡使用剪刀是否会有效果。 |
| `can_explode` | 115 | 只读。硫方怪是否持有会爆炸的方块且尚未被点燃。 |
| `aggressive` | 116 | 生物是否处于攻击状态，就像攻击时那样：僵尸会抬起双臂，骷髅会瞄准。启用 AI 时，它的攻击会再次改变此值。 |
| `screaming` | 117 | 末影人是否张开嘴并发出尖叫，而不是平常的声音。启用 AI 时，找到或失去目标都会改变它。 |
| `stared_at` | 118 | 末影人是否察觉到玩家的注视。启用 AI 时，失去目标后结束。 |
| `charging` | 119 | 恼鬼是否在冲锋，恶魂是否即将射击，或者猪灵或掠夺者是否在给弩上弦。开启它只会改变生物的外观，不会发起攻击。 |
| `spell` | 120 | 唤魔者或幻术师显示的法术：0 无，1 召唤恼鬼，2 尖牙，3 把绵羊变红，4 隐身，5 致盲。不会真正施法。启用 AI 时，下一个法术结束后会变为 0。 |
| `celebrating` | 121 | 女巫、灾厄村民或劫掠兽是否在庆祝，就像村庄陷落时袭击者所做的那样。 |
| `laser` | 122 | 守卫者的激光是否开启。写入 1 会让它对准守卫者的目标，没有目标时返回 `conflict`。 |
| `portals` | 123 | 凋灵能否穿过传送门。除非你开启它，否则不能；此设置不会保存。 |
| `drinking_ticks` | 124 | 女巫还会喝多少刻药水，0 到 32767；没有在喝时为 0。女巫没有在喝时写入会返回 `conflict`。 |
| `laser_ticks` | 125 | 守卫者的攻击已进行多少刻，从 -10 开始；没有攻击时为 -10。激光在 0 时开启，在 80 时命中，远古守卫者为 60。没有攻击时写入会返回 `conflict`。 |
| `dance_ticks` | 126 | 猪灵还会跳多少刻舞。写入 0 会停止，写入 2147483647 会持续到你让它停下。 |
| `ticks_outside_raid` | 127 | 袭击者脱离袭击的计数，0 到 32767。袭击者在村庄外闲置时，袭击会增加此计数，达到 30 时让它离开。 |
| `gone_in_peaceful` | 128 | 只读。和平难度是否会移除这种生物。 |
| `moving` | 129 | 只读。守卫者是否正在游向某处。 |
| `active` | 130 | 只读。嘎枝是否处于活跃状态。附近的玩家看过它之后，它就会活跃起来。 |
| `drinking` | 131 | 只读。女巫是否正在喝药水，包括计数已归零的最后一刻。 |

### LiveSlot

实体在何处持有物品堆。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `main_hand` | 0 | 其主手。 |
| `off_hand` | 1 | 其副手。 |
| `feet` | 2 | 其脚部。 |
| `legs` | 3 | 其腿部。 |
| `chest` | 4 | 其胸部。 |
| `head` | 5 | 其头部。 |
| `body` | 6 | 其身体，例如马铠。 |
| `saddle` | 7 | 其鞍。 |
| `item` | 8 | 掉落物、物品展示实体或物品展示框里的物品、拾取箭或三叉戟时获得的物品堆、小火球或大火球的物品堆，或插件类型的第一个 `item` 字段。1.93 之前仅支持掉落物和插件类型，其他返回 `bad_argument`。 |

### LiveActKind

`live_act` 执行的动作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `use_item_on` | 0 | 先使用该位置的方块，再对它使用物品堆，如同右键点击。 |
| `use_item` | 1 | 对空气使用物品堆。 |
| `use_entity` | 2 | 先使用实体，再对它使用物品堆。 |
| `attack_entity` | 3 | 攻击实体。 |
| `hit_block` | 4 | 开始破坏方块，如同左键点击，但不会破坏它。 |
| `break_block` | 5 | 用物品堆破坏方块，`ServerPlayerGameMode.destroyBlock`。 |
| `place_only` | 6 | 对方块使用物品堆，不先使用方块。 |
| `use_block` | 7 | 用物品堆使用方块，先 `useItemOn` 再 `useWithoutItem`，之后不再做任何事，无论是否潜行。 |
| `eat` | 8 | 让玩家 `entity` 立即吃下或喝下物品堆中的一个，`finishUsingItem`。玩家不能吃的食物，或既不能吃也不能喝的物品堆，不起作用。只读取 `entity` 和动作种类；剩余物若放不进该物品堆，则归玩家所有。 |

### LiveMenuInput

玩家在插件菜单中的操作，`ContainerInput`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `pickup` | 0 | 点击槽位。 |
| `quick_move` | 1 | 按住 Shift 点击槽位。 |
| `swap` | 2 | 在槽位上按数字键或副手键。 |
| `clone` | 3 | 用中键点击槽位。 |
| `throw` | 4 | 在槽位上按丢弃键。 |
| `quick_craft` | 5 | 在槽位上拖动。 |
| `pickup_all` | 6 | 双击槽位。 |

### DataFolderKind

插件数据文件夹中某个路径的类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `file` | 0 | 文件。 |
| `folder` | 1 | 文件夹。 |

### SoundCategory

客户端播放声音时使用的音量滑块。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `master` | 0 | 仅主音量。 |
| `music` | 1 | 音乐。 |
| `record` | 2 | 唱片机和音符盒。 |
| `weather` | 3 | 天气。 |
| `block` | 4 | 方块。 |
| `hostile` | 5 | 敌对生物。 |
| `neutral` | 6 | 友好生物。 |
| `player` | 7 | 玩家。 |
| `ambient` | 8 | 环境。 |
| `voice` | 9 | 声音和语音。 |
| `ui` | 10 | 界面。 |

### ProjectilePhase

玩家即将用物品执行的操作。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `load` | 0 | 给弩装填弹药。 |
| `launch` | 1 | 齐射或发射单枚投射物。 |

### FishingHookState

鱼钩的状态。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `flying` | 0 | 鱼钩正在飞行。 |
| `hooked` | 1 | 鱼钩钩住了实体。 |
| `bobbing` | 2 | 浮漂正在水面上漂浮。 |

### LiveRaidStatus

袭击者所属袭击的状态。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 未参与袭击。 |
| `ongoing` | 1 | 仍在进行。 |
| `victory` | 2 | 玩家获胜。 |
| `loss` | 3 | 袭击者获胜。 |
| `stopped` | 4 | 已中止。 |

### QuitCause

玩家离开的原因。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `disconnected` | 0 | 对端关闭了连接，或具体原因未知。 |
| `kicked` | 1 | 玩家被踢出、被封禁或被移出允许列表，导致会话结束。 |
| `timed_out` | 2 | 读取数据或等待保活响应超时。 |
| `fault` | 3 | 读取、处理或编码数据包失败。 |
| `server` | 4 | 服务器因其他原因（例如发送消息过多）结束了会话。 |
| `transferred` | 5 | 网关已放行玩家前往另一台服务器。 |
| `replaced` | 6 | 同一账号在本服务器或网络中的其他服务器上再次登录。 |
| `idle` | 7 | 玩家无操作的时间超过了服务器的限制。 |

### FishingHookProgress

鱼钩在水中浮动时发生的变化。以后的版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `lured` | 0 | 鱼开始靠近鱼钩。 |
| `bite` | 1 | 鱼咬钩了，玩家可以收竿。 |
| `missed` | 2 | 玩家收竿前，鱼已脱钩。 |

### HealSource

`entity_heal` 中恢复生命值的具体原因。以后的版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `regeneration` | 0 | 生命恢复效果使实体恢复生命值。 |
| `passive` | 1 | 生物自行恢复生命值。 |
| `wither_spawn` | 2 | 凋灵在生成时恢复生命值。 |
| `instant_effect` | 3 | 瞬间效果使实体恢复生命值。 |
| `peaceful` | 4 | 玩家因难度为和平而恢复生命值。 |
| `food` | 5 | 玩家通过饥饿值或饱和度恢复生命值。 |
| `interaction` | 6 | 玩家喂养或修复生物。 |
| `wither_skull` | 7 | 凋灵之首杀死实体，使发射者恢复生命值。 |

### LiveExplodeFlag

`live_explode_with_source` 的 `flags` 由哪些位组成。后续版本可能会增加更多。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `include_source` | 1 | 爆炸也能伤害和击退来源实体。常规保护规则仍然生效。 |
| `require_owner` | 2 | 将点燃的 TNT 或弹射物造成的伤害归于同一世界中已加载的所有者。找不到所有者时拒绝引爆。 |

### PauseHold

`server_pause_hold` 的 `ticks` 可用的两个特殊值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `release` | 0 | 撤销本插件的请求。 |
| `until_released` | 4294967295 | 一直有效，直到插件撤销。 |

### NetPayloadKind

触发网络回调的原因。后续版本可能增加更多类型，但目前已有类型的输入不会改变类型。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `task_start` | 1 | 配置任务开始。输入为客户端声明的频道列表，频道之间以 NUL 字节分隔。 |
| `task_reply` | 2 | 配置任务收到回复。输入为协议字符串格式的频道名，随后是载荷。 |
| `login_declined` | 3 | 客户端拒绝登录查询。输入为空。 |
| `login_reply` | 4 | 客户端已回答登录查询。载荷可以为空。 |
| `config_payload` | 5 | 频道在配置阶段收到载荷，未交给所属插件正在运行的任务。 |
| `play_payload` | 6 | 频道在游戏阶段收到载荷。 |

### SoundFlag

`SoundOptions` 的 `flags` 由这些标志位组成。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `seed` | 1 | 使用 `seed`，包括零。 |
| `inline` | 2 | 发送完整定义，即使客户端已通过 ID 知道该声音。 |
| `range` | 4 | 使用 `range`。需要同时设置 `inline`。 |

### StatisticEdit

直接更改玩家的统计值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `set` | 1 | 将计数替换为非负值。 |
| `increase` | 2 | 增加一个正数。 |
| `decrease` | 3 | 减去一个正数。 |

### LootAdd

`loot_table_add` 的 `flags` 由哪些标志组成。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `data_packs` | 1 | 对由世界的数据包提供的表也添加随机池。 |

### LiveMobLink

与生物相关联或被它追击的另一个实体，用于 `live_mob_link`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `tongue_target` | 0 | 青蛙舌头的目标。 |
| `caravan_head` | 1 | 这只羊驼跟随的羊驼。 |
| `caravan_tail` | 2 | 只读。跟随这只羊驼的羊驼。 |
| `school_leader` | 3 | 只读。这条鳕鱼、鲑鱼或热带鱼跟随的鱼。 |
| `target` | 4 | 只读。生物正在追击谁。 |
| `wololo_target` | 5 | 唤魔者用法术变红的绵羊。 |
| `head_target` | 6 | 凋灵中间的头颅在追击谁。启用 AI 时，下一刻会恢复为凋灵自己的目标。 |
| `left_head_target` | 7 | 凋灵左侧的头颅在追击谁。启用 AI 时，只要目标在 30 格内且可见，头颅就会向其射击，否则会放弃。 |
| `right_head_target` | 8 | 凋灵右侧的头颅同理。 |

### LiveMobSpot

生物记住的方块，用于 `live_mob_spot`。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `jukebox` | 0 | 悦灵随之起舞的唱片机。 |
| `flight` | 1 | 蝙蝠飞往的方块。它经常自行另选一个。 |
| `treasure` | 2 | 海豚带路前往的宝藏。被喂食并出发时，它会寻找新的宝藏。 |

### LiveRaidCount

`live_raid_set` 更改袭击的哪一项。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `omen` | 0 | 袭击之兆等级，0 到 5。高于 1 时有额外的一波；这一波出现后，等级会一直高于 1。 |
| `waves` | 1 | 额外一波之前共有多少波，1 到 32767，且不少于已经出现的波数。第七波之后的每一波只有少量袭击者或没有袭击者，其后的额外一波也一样。 |

### BlockCheck

方块状态放在某位置时的情况，即 `block_check` 返回的位。只检查需要的位，因为以后的版本可能会增加其他位。 位集合。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `survives` | 1 | 它能留在那里，例如石头上的火把。该处是否被其他东西占据不算在内。 |
| `suffocates` | 2 | 头部在其中的实体会窒息。潜影盒必须是关闭的。 |

### RecipeStation

`live_station_preview` 要尝试匹配的配方种类。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `furnace` | 0 | 在熔炉中烧炼。 |
| `blast_furnace` | 1 | 在高炉中冶炼。 |
| `smoker` | 2 | 在烟熏炉中烟熏。 |
| `campfire` | 3 | 在营火上烹饪。 |
| `stonecutter` | 4 | 按菜单顺序列出所有匹配的切石配方。 |
| `smithing` | 5 | 首个匹配的锻造转换或盔甲纹饰配方。 |
| `brewing` | 6 | 首个与瓶子和酿造原料匹配的酿造配方。 |

### FishingHookTimer

浮在水中的鱼钩的倒计时。同一时间只有一个在进行，且只在鱼钩位于水中时进行。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `none` | 0 | 没有倒计时在进行。浮在水中的鱼钩会在下一次处于水中的刻获得下一次等待时间。 |
| `wait` | 1 | 直到鱼开始靠近。 |
| `approach` | 2 | 直到靠近的鱼咬钩。 |
| `bite` | 3 | 直到鱼脱钩。在此期间玩家可以收竿。 |

### PlayerView

玩家的客户端得知的关于另一名玩家或实体的内容，用于 `player_set_view`。以后的版本可能增加更多值。

| 值 | 数字 | 含义 |
| --- | --- | --- |
| `shown` | 0 | 与没有此插件时相同。 |
| `unlisted` | 1 | 不在 Tab 列表中，但在世界中仍可看到的玩家。 |
| `hidden` | 2 | 完全不显示。玩家也不会出现在 Tab 列表和定位栏中。 |
| `hidden_unlisted` | 3 | 已隐藏，同时单独从 Tab 列表中移除。仅适用于玩家。 |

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

### BlockEntityCall

实体对自定义方块所做的事，位于 4 字节的回调位之后。 80 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | X 坐标。 |
| `y` | `i32` | 12 | Y 坐标。 |
| `z` | `i32` | 16 | Z 坐标。 |
| `state` | `u32` | 20 | 方块状态的运行时 ID。 |
| `entity` | `u64` | 24 | 实体的句柄，也可以是玩家的实体。 |
| `by` | `u64` | 32 | 实体本身所属玩家或其幕后玩家的句柄，或 0。 |
| `side` | `u32` | 40 | 相接触的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `reserved` | `u32` | 44 | 零。 |
| `amount` | `f64` | 48 | 程度，含义由回调规定。 |
| `at_x` | `f64` | 56 | 实体所在或击中的位置，X。 |
| `at_y` | `f64` | 64 | 实体所在或击中的位置，Y。 |
| `at_z` | `f64` | 72 | 实体所在或击中的位置，Z。 |

### ItemUseCall

自定义物品的使用，位于 4 字节的回调位之后。其后是使用中的物品堆，格式与 live 函数所用的相同。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `player` | `u64` | 8 | 玩家的句柄。 |
| `hand` | `u32` | 16 | 主手为 0，副手为 1。 |
| `remaining` | `i32` | 20 | 使用还剩多少刻。 |
| `duration` | `i32` | 24 | 使用持续多少刻。 |
| `reserved` | `u32` | 28 | 零。 |

### ItemClickCall

菜单中的一次点击，就此询问自定义物品，位于 4 字节的回调位之后。其后依次是槽位中的内容和光标上的内容，各为一个物品堆，前面加上其长度（小端序 `u32`）。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `player` | `u64` | 8 | 玩家的句柄。 |
| `slot` | `u32` | 16 | 被点击的菜单槽位。 |
| `button` | `u32` | 20 | 0 为主键，1 为次键。 |
| `changeable` | `u32` | 24 | 玩家能否取出槽位中的内容并放回，`allowModification`，能为 1，否则为 0。 |
| `reserved` | `u32` | 28 | 零。 |

### ItemDispenseCall

即将射出自定义物品的发射器，位于 4 字节的回调位之后。其后是其槽位中的整个物品堆。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `i32` | 8 | 发射器的 X。 |
| `y` | `i32` | 12 | 发射器的 Y。 |
| `z` | `i32` | 16 | 发射器的 Z。 |
| `side` | `u32` | 20 | 它朝向的面，按 `Direction` 的顺序。 |
| `slot` | `u32` | 24 | 发射器的槽位。 |
| `reserved` | `u32` | 28 | 零。 |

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
| `moved` | `u32` | 28 | 如何出现或消失，以位表示：`BlockPlaceFlag`。 |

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

自定义实体的 `hurt` 回调，位于表示回调位的 4 字节之后。在战斗链之后运行；1 表示接受，0 或无返回值表示忽略。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `damage_type` | `u64` | 16 | 伤害类型的 `registry_entry` 句柄。 |
| `attacker` | `u64` | 24 | 攻击者的句柄，无攻击者时为 0。 |
| `amount` | `f32` | 32 | 伤害量。 |
| `reserved` | `u32` | 36 | 零。 |
| `direct` | `u64` | 40 | 直接造成伤害的实体的句柄，`getDirectEntity`，例如攻击者的箭，没有则为 0。 |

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

### Aabb

两个角之间的箱体。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `min_x` | `f64` | 0 | X 的最小值。 |
| `min_y` | `f64` | 8 | Y 的最小值。 |
| `min_z` | `f64` | 16 | Z 的最小值。 |
| `max_x` | `f64` | 24 | X 的最大值。 |
| `max_y` | `f64` | 32 | Y 的最大值。 |
| `max_z` | `f64` | 40 | Z 的最大值。 |

### LiveWorld

世界的时间、天气和高度。 64 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `game_time` | `i64` | 0 | 它已运行多少刻，`getGameTime`。 |
| `day_time` | `i64` | 8 | 其时钟的时间，在主世界为 `getOverworldClockTime`，以刻为单位。 |
| `seed` | `i64` | 16 | 其种子。 |
| `rain` | `f32` | 24 | 雨的强度，0 至 1。 |
| `thunder` | `f32` | 28 | 雷暴的强度，0 至 1。 |
| `min_y` | `i32` | 32 | 其最低的方块。 |
| `height` | `i32` | 36 | 其高度，以方块为单位。 |
| `sea_level` | `i32` | 40 | 其海平面。 |
| `sky_darken` | `i32` | 44 | 其天空比正午暗多少，`getSkyDarken`。 |
| `difficulty` | `u32` | 48 | 其难度：0 和平、1 简单、2 普通、3 困难。 |
| `flags` | `u32` | 52 | 各位：1 下雨，2 雷暴，4 有天空，8 有天花板，16 水会蒸发，32 时间流逝，64 服务器的刻已冻结，以及游戏规则 128 `block_drops`、256 `water_source_conversion`、512 `lava_source_conversion`、1024 `entity_drops` 和 2048 `mob_griefing`，还有 4096 实验性功能 `minecart_improvements`，`useExperimentalMovement`。 |
| `tick_rate` | `f32` | 56 | 每秒刻数，正常为 20。 |
| `max_entity_cramming` | `i32` | 60 | 游戏规则 `max_entity_cramming`。 |

### LiveMap

地图的内容。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 其所属世界的句柄，世界未打开时为 0。 |
| `center_x` | `i32` | 8 | 其中心的 X。 |
| `center_z` | `i32` | 12 | 其中心的 Z。 |
| `scale` | `u32` | 16 | 其比例，0 至 4：每个像素的边长为 1 左移该位数，以方块为单位。 |
| `counted` | `i32` | 20 | 其装饰中有多少计入上限，`trackCount`。超过 256 后原版不再添加旗帜，`isTrackedCountOverLimit`。 |
| `flags` | `u32` | 24 | 各位：1 已锁定，2 显示携带者及其展示框，4 无论多远都显示它们。 |
| `reserved` | `u32` | 28 | 零。 |

### LivePortalExit

传送门通向何处。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `x` | `f64` | 8 | X 坐标。 |
| `y` | `f64` | 16 | Y 坐标。 |
| `z` | `f64` | 24 | Z 坐标。 |
| `yaw` | `f32` | 32 | 旋转多少，以度为单位。 |
| `reserved` | `u32` | 36 | 零。 |

### LiveHit

射线与方块相遇之处。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | 相遇的位置，X，或射线的终点。 |
| `y` | `f64` | 8 | 相遇的位置，Y，或射线的终点。 |
| `z` | `f64` | 16 | 相遇的位置，Z，或射线的终点。 |
| `block_x` | `i32` | 24 | 方块的 X。 |
| `block_y` | `i32` | 28 | 方块的 Y。 |
| `block_z` | `i32` | 32 | 方块的 Z。 |
| `side` | `u32` | 36 | 相接触的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `hit` | `u32` | 40 | 遇到了方块为 1，否则为 0。 |
| `inside` | `u32` | 44 | 射线从方块内部开始为 1，否则为 0。 |

### LiveEntity

实体的当前情况。 248 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `kind` | `u64` | 8 | 实体类型的 `registry_entry` 句柄。 |
| `uuid_most` | `u64` | 16 | 实体 UUID 的高位半部。 |
| `uuid_least` | `u64` | 24 | 实体 UUID 的低位半部。 |
| `world` | `u64` | 32 | 它所在的世界。 |
| `vehicle` | `u64` | 40 | 它乘坐的东西，或部位所属的末影龙，或 0。 |
| `x` | `f64` | 48 | X 坐标。 |
| `y` | `f64` | 56 | Y，以脚部计。 |
| `z` | `f64` | 64 | Z 坐标。 |
| `vx` | `f64` | 72 | 沿 X 的速度，以格每刻为单位。玩家的为其最近一次移动的距离。 |
| `vy` | `f64` | 80 | 沿 Y 轴的速度，单位为方块每刻。 |
| `vz` | `f64` | 88 | 沿 Z 轴的速度，单位为方块每刻。 |
| `min_x` | `f64` | 96 | 其碰撞箱的最小 X。 |
| `min_y` | `f64` | 104 | 其碰撞箱的最小 Y。 |
| `min_z` | `f64` | 112 | 其碰撞箱的最小 Z。 |
| `max_x` | `f64` | 120 | 其碰撞箱的最大 X。 |
| `max_y` | `f64` | 128 | 其碰撞箱的最大 Y。 |
| `max_z` | `f64` | 136 | 其碰撞箱的最大 Z。 |
| `fall_distance` | `f64` | 144 | 它已摔落的距离，以方块为单位。 |
| `yaw` | `f32` | 152 | 偏航角，单位为度。 |
| `pitch` | `f32` | 156 | 俯仰角，单位为度。 |
| `head_yaw` | `f32` | 160 | 其头部的偏航角，以度为单位。 |
| `eye_height` | `f32` | 164 | 其眼睛距脚部的高度。 |
| `health` | `f32` | 168 | 生命值，非活体实体为 0。 |
| `step_height` | `f32` | 172 | 它能迈上多高，`maxUpStep`。 |
| `age` | `i32` | 176 | 它已存在多少刻，或物品实体的年龄。 |
| `id` | `i32` | 180 | 其网络 ID。 |
| `flags` | `u32` | 184 | 各位：1 在地面上，2 潜行，4 疾跑，8 着火，16 隐形，32 发光，64 活体，128 玩家，256 已死亡或消失，512 物品实体，1024 在水中，2048 幼体，4096 无重力，8192 有乘客，16384 其他实体会与它碰撞，32768 其他实体会推动它，65536 旁观者，131072 火不伤害它，262144 活塞忽略它（`PushReaction.IGNORE_ENTITY`；其他的都会被推动），524288 能穿过方块（`noPhysics`），1048576 滑翔，2097152 眼睛在水中，4194304 在熔岩中，8388608 末影龙的一个部位。潜行的实体也不会弹起。 |
| `item` | `u32` | 188 | 物品实体的物品，即其运行时 ID，否则为 0。 |
| `xo` | `f64` | 192 | 其上一刻开始时的 X。 |
| `yo` | `f64` | 200 | 其上一刻开始时的 Y。 |
| `zo` | `f64` | 208 | 其上一刻开始时的 Z。 |
| `leash_holder` | `u64` | 216 | 牵着其拴绳的实体，或 0。 |
| `xxa` | `f32` | 224 | 它自行向左侧行走的程度，`xxa`：不自行行走的实体为 0，玩家也为 0，因为玩家由其客户端移动。 |
| `zza` | `f32` | 228 | 它自行向前行走的程度，`zza`，与 `xxa` 类似。 |
| `step_base` | `f32` | 232 | 其步高属性的基础值，由 `live_entity_set` 设置；没有属性的实体为 `step_height`。 |
| `air` | `i32` | 236 | 其空气值，以刻为单位。 |
| `no_action_time` | `i32` | 240 | 生物已有多少刻无所事事，`getNoActionTime`。 |
| `category` | `u32` | 244 | 其类型的生物类别：0 怪物、1 动物、2 环境生物、3 美西螈、4 地下水生生物、5 水生生物、6 水生环境生物、7 其他。除第一类外都是友好的。 |

### LivePlayer

玩家的当前情况。 112 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | 玩家的句柄。 |
| `entity` | `u64` | 8 | 其实体的句柄。 |
| `connection` | `u64` | 16 | 其连接的句柄。 |
| `world` | `u64` | 24 | 玩家所在的世界。 |
| `x` | `f64` | 32 | X 坐标。 |
| `y` | `f64` | 40 | Y，以脚部计。 |
| `z` | `f64` | 48 | Z 坐标。 |
| `eye_y` | `f64` | 56 | Y，以眼睛计。 |
| `block_reach` | `f64` | 64 | 能触及方块的距离。 |
| `entity_reach` | `f64` | 72 | 能触及实体的距离。 |
| `yaw` | `f32` | 80 | 偏航角，单位为度。 |
| `pitch` | `f32` | 84 | 俯仰角，单位为度。 |
| `game_mode` | `u32` | 88 | 玩家的 `GameMode`。 |
| `selected` | `u32` | 92 | 手持的快捷栏槽位，0 至 8。 |
| `flags` | `u32` | 96 | 各位：1 潜行，2 疾跑，4 在地面上，8 飞行，16 可以建造，32 放置时不消耗，64 不会受伤，128 游泳，256 左撇子，512 已死亡，1024 正在使用物品，2048 在水中。 |
| `food` | `i32` | 100 | 饥饿值，0 至 20。 |
| `levels` | `i32` | 104 | 经验等级。 |
| `using_ticks` | `i32` | 108 | 还会使用手持物品多少刻。 |

### LiveAct

`live_act` 做什么、在哪里以及由谁来做。 104 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | 为其执行的玩家的 UUID 的高位一半，或 0。 |
| `owner_least` | `u64` | 8 | 其低位的一半。 |
| `entity` | `u64` | 16 | 被使用或攻击的实体，或 0。 |
| `x` | `f64` | 24 | 执行者所站的位置，X。 |
| `y` | `f64` | 32 | 执行者所站的位置，Y，以脚部计。 |
| `z` | `f64` | 40 | 执行者所站的位置，Z。 |
| `hit_x` | `f64` | 48 | 点击击中的位置，X。 |
| `hit_y` | `f64` | 56 | 点击击中的位置，Y。 |
| `hit_z` | `f64` | 64 | 点击击中的位置，Z。 |
| `yaw` | `f32` | 72 | 朝向，以度为单位。 |
| `pitch` | `f32` | 76 | 俯视的角度，以度为单位。 |
| `block_x` | `i32` | 80 | 方块的 X。 |
| `block_y` | `i32` | 84 | 方块的 Y。 |
| `block_z` | `i32` | 88 | 方块的 Z。 |
| `kind` | `u32` | 92 | 一个 `LiveActKind`。 |
| `side` | `u32` | 96 | 方块的面：0 下、1 上、2 北、3 南、4 西、5 东。 |
| `flags` | `u32` | 100 | 各位：1 潜行，2 如同创造模式。 |

### LiveMenuCall

live 调用 `menu_click`、`menu_button` 和 `menu_close` 的输入。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player` | `u64` | 0 | 玩家的句柄。 |
| `window` | `u32` | 8 | 窗口编号，来自 `live_menu_open`。 |
| `slot` | `i32` | 12 | 被点击的槽位，-999 为窗口外。对 `menu_button` 则为按钮。 |
| `button` | `i32` | 16 | 鼠标按键、快捷栏槽位或拖动的阶段，与客户端发送的相同。 |
| `input` | `u32` | 20 | 一个 `LiveMenuInput`。 |

### LiveEntityCall

关于某个实体的 live 调用的输入的开头。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `entity` | `u64` | 0 | 实体的句柄。 |
| `world` | `u64` | 8 | 世界的句柄。 |
| `kind` | `u64` | 16 | 实体类型的 `registry_entry` 句柄。 |
| `source` | `u64` | 24 | 幕后的实体，用于 `living_drops`，或 0。 |

### ExperienceStatus

回调开始时玩家的经验值。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `level` | `i32` | 0 | 当前等级。 |
| `progress` | `f32` | 4 | 升到下一级的经验条已填充的比例。 |
| `total` | `i32` | 8 | 已保存的 `XpTotal` 计数器，独立于等级和进度。 |

### WorldInfo

一个已加载的世界及其建筑高度。 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 世界的句柄。 |
| `min_y` | `i32` | 8 | 方块的最低 Y。 |
| `height` | `i32` | 12 | 以方块计的高度：方块的最高 Y 为 `min_y + height - 1`。 |

### PluginLimits

插件的代码在此服务器上可以使用的资源。 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `memory_bytes` | `u64` | 0 | 它最多可以使用的内存，以字节计。需要更多内存的插件会被停止。 |
| `stack_bytes` | `u64` | 8 | 一次调用可以使用的栈，以字节计。原生插件的调用使用服务器自己的栈，因此为 0。调用得更深时会被停止。 |

### WorldState

已加载世界的时间、天气和设置。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `time` | `i64` | 0 | 其时钟已走过的刻数，没有时钟时为 0。 |
| `day` | `i64` | 8 | `time` 所含的天数，`day_length` 为 0 时为 0。 |
| `dimension_type` | `u64` | 16 | 其维度类型的 `registry_entry` 句柄。 |
| `day_length` | `u32` | 24 | 其时钟一天的刻数，原版主世界时钟为 24000，没有天数概念的时钟为 0。 |
| `moon_phase` | `u32` | 28 | 0 满月，1 亏凸月，2 下弦月，3 残月，4 新月，5 蛾眉月，6 上弦月，7 盈凸月。 |
| `difficulty` | `u32` | 32 | 0 和平，1 简单，2 普通，3 困难。 |
| `flags` | `u32` | 36 | `WorldFlag` 位。 |
| `reserved` | `u32[2]` | 40 | 零。 |

### BlockInfo

方块状态的性质，无论放在哪里都相同。 96 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `block` | `u64` | 0 | 方块的 `registry_entry` 句柄。 |
| `block_entity` | `u64` | 8 | 其方块实体类型的 `registry_entry` 句柄，没有方块实体时为 0。 |
| `fluid` | `u64` | 16 | 其中流体的 `registry_entry` 句柄，例如含水方块中的水，没有时为 0。 |
| `state` | `u32` | 24 | 所查询的运行时方块状态 ID。 |
| `default_state` | `u32` | 28 | 方块的默认状态。 |
| `flags` | `u32` | 32 | `BlockFlag` 位。 |
| `push` | `u32` | 36 | `PushReaction` 的值。 |
| `hardness` | `f32` | 40 | 破坏的难度：石头为 1.5，立即破坏的方块为 0，无法破坏的方块为 -1。 |
| `blast_resistance` | `f32` | 44 | 抵抗爆炸的能力，石头为 6。 |
| `light` | `u32` | 48 | 发出的光，0 到 15。 |
| `opacity` | `u32` | 52 | 光穿过时被减弱的量，0 到 15。 |
| `fluid_amount` | `u32` | 56 | 其中流体的量：没有时为 0，源头或下落的流体为 8。 |
| `ignite_odds` | `u32` | 60 | 旁边的火蔓延到它的容易程度，0 表示不会。木板为 5，矮草丛为 60。 |
| `burn_odds` | `u32` | 64 | 旁边的火将它烧毁的容易程度，0 表示不会。木板为 20。 |
| `sturdy` | `u32` | 68 | 能支撑需要完整面的方块（如拉杆、梯子或墙上的火把）的面，每面一位：1 下、2 上、4 北、8 南、16 西、32 东。立着的火把或灯笼只需要面的中心，因此也能放在没有任何此类面的栅栏上。 |
| `item` | `u64` | 72 | 放置它的物品的 `registry_entry` 句柄，例如墙上的火把对应火把，小麦对应小麦种子；没有时为 0，例如火和水。 |
| `slipperiness` | `f32` | 80 | 物体在其上滑动的程度：大多数方块为 0.6，冰为 0.98，蓝冰为 0.989。 |
| `map_color` | `u32` | 84 | 地图显示它所用的基色，没有时为 0，草为 1，水为 12。地图存储的是此值乘以 4 再加上 0 到 3 的明暗。 |
| `reserved` | `u32[2]` | 88 | 零。 |

### TaskInfo

调用插件的一项待执行任务。 56 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `task` | `u64` | 0 | 任务句柄。 |
| `delay` | `u32` | 8 | 距离执行时间的刻数，已到期时为 0。 |
| `period` | `u32` | 12 | 两次执行之间的刻数，单次任务为 0。 |
| `callback` | `u32` | 16 | 回调编号。 |
| `owner` | `u32` | 20 | 所有者类型，用 `TaskOwner` 表示。 |
| `uuid_most` | `u64` | 24 | 玩家或实体 UUID 的高位半部，其他所有者为 0。 |
| `uuid_least` | `u64` | 32 | 玩家或实体 UUID 的低位半部，其他所有者为 0。 |
| `world` | `u64` | 40 | 区块所在世界的句柄，其他所有者或世界未加载时为 0。 |
| `chunk_x` | `i32` | 48 | 区块的 X 坐标，其他所有者为 0。 |
| `chunk_z` | `i32` | 52 | 区块的 Z 坐标，其他所有者为 0。 |

### DataFolderStat

`data_folder_stat` 的查询结果。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `size` | `u64` | 0 | 文件大小，以字节为单位；文件夹为 0。 |
| `modified` | `i64` | 8 | 最后修改时间，自 1970 年起的毫秒数。 |
| `kind` | `u32` | 16 | 一个 `DataFolderKind`。 |
| `reserved` | `u32` | 20 | 零。 |

### GameEventInfo

服务器如何将游戏事件通知监听器。 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `range` | `i32` | 0 | 查找含有监听器的区段时使用的半径，单位为格。每个监听器还会检查自身的接收范围。 |
| `frequency` | `i32` | 4 | 振动频率，取值为 1 至 15。没有振动频率的事件为 0。 |

### LiveRaider

袭击者在所属世界中参与袭击的情况。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `world` | `u64` | 0 | 袭击 ID 所属世界的句柄。 |
| `raid` | `i32` | 8 | 袭击 ID。零也可能是有效 ID，请先检查 `raid_status`。 |
| `wave` | `i32` | 12 | 袭击者加入时的波次，未参与袭击时为零。 |
| `raid_status` | `u32` | 16 | `LiveRaidStatus` 值。没有袭击将该袭击者计入队伍时为 `none`。 |
| `leader` | `u32` | 20 | 率领该波袭击时为 1。巡逻队长不一定率领某一波袭击。 |
| `active` | `u32` | 24 | 所属袭击正在运行时为 1。袭击结束后的一段时间内仍为 1，袭击中心未加载时为 0。 |
| `can_join` | `u32` | 28 | 允许该生物加入袭击时为 1。生命值、闲置时间和位置仍会影响结果。 |

### BlockConditions

单个已加载方块的状态、生物群系和气候。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `biome` | `u64` | 0 | 在此方块的精确位置确定的生物群系所对应的注册表条目句柄。 |
| `temperature` | `f32` | 8 | 应用生物群系温度修正，并根据此世界的海平面进行高度调整后的温度。 |
| `downfall` | `f32` | 12 | 同一生物群系的降水量，与当前天气无关。 |
| `state` | `u32` | 16 | 方块状态的运行时 ID。 |
| `suffocating` | `u32` | 20 | 此处方块会导致窒息时为 1，否则为 0。潜影盒只有在盖子关闭时才会导致窒息。 |

### LiveRayHit

线段与方块或流体的一次相交。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | 命中点的 X 坐标。 |
| `y` | `f64` | 8 | 命中点的 Y 坐标。 |
| `z` | `f64` | 16 | 命中点的 Z 坐标。 |
| `block_x` | `i32` | 24 | 命中格的 X 坐标。 |
| `block_y` | `i32` | 28 | 命中格的 Y 坐标。 |
| `block_z` | `i32` | 32 | 命中格的 Z 坐标。 |
| `side` | `u32` | 36 | 相接触的面（0 下、1 上、2 北、3 南、4 西、5 东）。 |
| `fluid` | `u32` | 40 | 流体为 1，方块为 0。 |
| `inside` | `u32` | 44 | 若从原线段起点前进全长的千分之一后落在形状内部，则为 1，否则为 0。值为 1 时，返回的命中点就是该点。 |

### WorldVoid

已加载世界中生物受到的虚空伤害。 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `offset` | `f64` | 0 | 相对于世界最低建筑高度的偏移量。负值表示伤害阈值位于最低建筑高度下方。默认值为 -64。只有低于阈值才会受伤。 |
| `amount` | `f32` | 8 | 应用常规伤害规则之前的单次伤害。设为零时跳过攻击。 |
| `enabled` | `u32` | 12 | 启用时为 1，禁用时为 0。 |

### SoundOptions

可选的声音变体、编码和可听距离设置。未使用的字段设为零。 16 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `seed` | `i64` | 0 | 设置标志 1 时，使用此种子而不消耗世界的随机数。种子可以是零。 |
| `range` | `f32` | 8 | 设置标志 4 时，以方块为单位指定有限的非负半径。需要标志 2。 |
| `flags` | `u32` | 12 | `SoundFlag` 的标志位，可以组合。1 表示指定种子，2 表示即使 ID 已知也发送完整定义，4 表示固定范围。其他位无效。 |

### LiveProjectile

弹射物的当前状态。未使用的字段为零。有符号值按原样返回，包括异常的计数值。 48 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | 所有者 UUID 的高 64 位。`flags & 1` 表示有所有者，即使 UUID 全为零也是如此。 |
| `owner_least` | `u64` | 8 | 所有者 UUID 的低 64 位。 |
| `base_damage` | `f64` | 16 | 普通箭和光灵箭的基础伤害。 |
| `grounded_ticks` | `i32` | 24 | 箭和三叉戟落地后的消失计数器。它可以重置，无法表示存活时间。 |
| `glow_ticks` | `i32` | 28 | 光灵箭的发光时长，单位为游戏刻。 |
| `family` | `u32` | 32 | 1 普通箭，2 光灵箭，3 三叉戟，4 投掷物（含鱼钩和烟花火箭），5 火球（含潜影弹）。以后的版本可能新增类别。 |
| `flags` | `u32` | 36 | 1 有所有者，2 已离开所有者，4 已发射，8 已着地（箭和三叉戟），16 暴击（仅箭）。 |
| `pickup` | `i32` | 40 | 箭和三叉戟的拾取规则。0 禁止，1 允许，2 仅创造模式。 |
| `pierce` | `i32` | 44 | 普通箭和光灵箭的穿透等级。 |

### LiveArrowEdit

对普通箭或光灵箭的选定修改。忽略未选中的值。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `base_damage` | `f64` | 0 | 有限数，范围为 0 到 2147483647，包含两端。 |
| `fields` | `u32` | 8 | 可组合 1 拾取、2 暴击、4 穿透、8 基础伤害和 16 发光时长。至少选一项，不能设置其他位。 |
| `pickup` | `i32` | 12 | 0 禁止，1 允许，2 仅创造模式。 |
| `critical` | `u32` | 16 | 0 关闭，1 开启。 |
| `pierce` | `i32` | 20 | 穿透等级为 0 到 127。 |
| `glow_ticks` | `i32` | 24 | 非负的发光时长，单位为游戏刻，仅限光灵箭。 |
| `reserved` | `u32` | 28 | 必须为零，即使忽略其他字段也是如此。 |

### LiveConversion

活着的生物的一种转化状态。倒计时仍在进行时，剩余刻数也可以为零。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | 治疗该生物的玩家 UUID 的高半部分，无玩家时为零。 |
| `player_least` | `u64` | 8 | 治疗该生物的玩家 UUID 的低半部分，无玩家时为零。 |
| `elapsed` | `i32` | 16 | 在水中、细雪中或触发僵尸化的环境中已暴露的刻数。治疗时为零。暴露清除后可为 -1。 |
| `remaining` | `i32` | 20 | 倒计时的剩余刻数。未开始倒计时或为僵尸化时为 -1。 |
| `flags` | `u32` | 24 | 标志位 1 表示进行中，2 表示免疫僵尸化，4 表示禁用 AI，8 表示已记录治疗玩家，16 表示当前处于暴露状态。对僵尸化而言，进行中表示生物在此处满足当前条件。 |
| `reserved` | `u32` | 28 | 零。 |

### LiveConversionEdit

修改一种转化的指定字段。未选中的字段必须为零。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `player_most` | `u64` | 0 | 治疗玩家 UUID 的高半部分。 |
| `player_least` | `u64` | 8 | 治疗玩家 UUID 的低半部分。 |
| `ticks` | `i32` | 16 | 倒计时刻数。填 -1 可停止倒计时并清除暴露记录。僵尸化则填已经过的刻数，范围为 0 到 300。 |
| `fields` | `u32` | 20 | 标志位 1 设置刻数，2 设置或清除治疗玩家，4 表示有治疗玩家，8 设置免疫状态，16 表示免疫，32 表示静默开始治疗。只有治疗倒计时在进行时才能保留玩家记录。 |

### LiveMobTimer

生物的一项计时。刻数的含义取决于计时类型。 8 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `ticks` | `i32` | 0 | 恼鬼剩余的生存时间、末影螨已存活的时间或悦灵的复制冷却时间，单位为刻。 |
| `flags` | `u32` | 4 | 标志位 1 有计时，2 要求持久保留，4 悦灵可以复制，8 已禁用 AI。没有生存时限的恼鬼返回零刻，位 1 为零。 |

### LiveCreeperFuse

苦力怕在下一刻之前的引信状态。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | 已经膨胀的刻数。引信较短时，摔落可能使此值变为负数。 |
| `duration` | `i32` | 4 | 苦力怕爆炸所需的刻数。 |
| `radius` | `i32` | 8 | 基础爆炸半径。高压状态会使半径翻倍。 |
| `direction` | `i32` | 12 | 当前膨胀方向。 |
| `flags` | `u32` | 16 | 标志位 1 已点燃，2 高压，4 已禁用 AI。 |
| `reserved` | `u32` | 20 | 零。 |

### LiveCreeperEdit

直接修改苦力怕的引信。未选中的字段必须为零。 16 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `elapsed` | `i32` | 0 | 已经过的刻数，从零到修改后的引信时长，含两端。 |
| `duration` | `i32` | 4 | 引信时长，1 到 32767 刻。 |
| `radius` | `i32` | 8 | 基础半径，0 到 64。 |
| `fields` | `u32` | 12 | 标志位 1 设置已过刻数，2 设置时长，4 设置半径，8 设置点燃状态，16 已点燃，32 设置高压状态，64 高压。取消点燃还会使苦力怕开始收缩。 |

### LiveBeeTimers

蜜蜂在下一刻之前的计数器和标志。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | 自上次授粉以来没有花蜜的刻数。 |
| `hive_delay` | `i32` | 4 | 蜜蜂还需等待多少刻才能进入蜂巢。 |
| `crops` | `i32` | 8 | 自上次授粉以来促进生长的作物数量。 |
| `since_sting` | `i32` | 12 | 蜜蜂蜇过目标后经过的刻数。 |
| `anger_ticks` | `i32` | 16 | 剩余愤怒时间，最多 2147483647 刻。 |
| `flags` | `u32` | 20 | 标志位 1 携带花蜜，2 已蜇过目标，4 正在翻滚，8 正在授粉，16 已禁用 AI。 |

### LiveBeeEdit

同时修改蜜蜂的计数器和标志。未选中的字段必须为零。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `without_nectar` | `i32` | 0 | 没有花蜜的刻数，不能为负。若修改后蜜蜂带有花蜜，请填零。 |
| `hive_delay` | `i32` | 4 | 进入蜂巢前的等待时间，不能为负。 |
| `crops` | `i32` | 8 | 作物数量，不能为负。 |
| `since_sting` | `i32` | 12 | 蜇过目标后经过的刻数，0 到 1200。 |
| `anger_ticks` | `i32` | 16 | 愤怒的刻数，不能为负。零会结束愤怒，启用 AI 的蜜蜂会在下一刻放弃目标。 |
| `fields` | `u32` | 20 | 标志位 1 设置无花蜜刻数，2 设置进巢等待时间，4 设置作物数量，8 设置蜇刺后刻数，16 设置愤怒时间，32 设置花蜜状态，64 携带花蜜，128 设置蜇刺状态，256 已蜇过目标。 |

### LiveRaid

某个世界中的一场袭击。 64 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `ticks` | `i64` | 0 | 已进行多少刻。 |
| `id` | `i32` | 8 | 在其世界中的 ID。可以为零。 |
| `raid_status` | `u32` | 12 | `LiveRaidStatus` 值。 |
| `x` | `i32` | 16 | 中心的 x。 |
| `y` | `i32` | 20 | 中心的 y。 |
| `z` | `i32` | 24 | 中心的 z。 |
| `omen` | `i32` | 28 | 袭击之兆等级，0 到 5。 |
| `waves` | `i32` | 32 | 额外一波之前共有多少波。 |
| `spawned` | `i32` | 36 | 已经出现多少波，包括额外的一波。 |
| `raiders` | `i32` | 40 | 有多少袭击者参与。 |
| `heroes` | `i32` | 44 | `live_raid_heroes` 会给出多少名玩家。 |
| `health` | `f32` | 48 | 已加载的袭击者的生命值总和。 |
| `started` | `u32` | 52 | 开始生成袭击波次后为 1。 |
| `active` | `u32` | 56 | 中心已加载时为 1。 |
| `bonus` | `u32` | 60 | 有额外一波时为 1。 |

### BlockSignals

方块处的红石信号。每个字段每面 4 位，取值 0 至 15：最低的 4 位是下，随后依次是上、北、南、西、东。 16 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `received` | `u32` | 0 | 各面的方块给予此方块的信号。 |
| `direct` | `u32` | 4 | 各面的方块对此方块的直接充能，例如中继器对其前方方块的充能。 |
| `given` | `u32` | 8 | 此方块给予各面方块的信号。 |
| `dust` | `u32` | 12 | 各面红石粉的强度，其他方块为 0。 |

### ServerPlaySettings

服务器的游戏设置。开关启用时为 1，关闭时为 0。 88 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `view_distance` | `i32` | 0 | 配置的视距，以区块为单位。 |
| `active_view_distance` | `i32` | 4 | 服务器实际使用的视距，包含强制指定的半径。 |
| `simulation_distance` | `i32` | 8 | 模拟距离，以区块为单位。 |
| `idle_minutes` | `i32` | 12 | 空闲超时时间，以分钟为单位。 |
| `pause_seconds` | `i32` | 16 | 服务器无人在线后到暂停的秒数。 |
| `spawn_radius` | `i32` | 20 | 出生点保护半径，以方块为单位。 |
| `max_world_size` | `i32` | 24 | 世界边界的绝对上限，以方块为单位。 |
| `max_chained_updates` | `i32` | 28 | 相邻方块连锁更新次数的上限。 |
| `entity_range_percent` | `i32` | 32 | 实体广播范围的百分比。 |
| `game_mode` | `i32` | 36 | 当前默认的 `GameMode`。 |
| `difficulty` | `i32` | 40 | 难度从 0（和平）到 3（困难）。 |
| `allow_flight` | `u32` | 44 | 允许飞行。 |
| `force_game_mode` | `u32` | 48 | 玩家加入时强制使用默认游戏模式。 |
| `hardcore` | `u32` | 52 | 极限模式。 |
| `generate_structures` | `u32` | 56 | 生成结构。 |
| `hide_online_players` | `u32` | 60 | 在状态响应中隐藏在线玩家。 |
| `accept_transfers` | `u32` | 64 | 接受转服。 |
| `use_allowlist` | `u32` | 68 | 使用白名单。 |
| `enforce_allowlist` | `u32` | 72 | 白名单发生变化时重新检查玩家。 |
| `secure_profiles` | `u32` | 76 | `enforce-secure-profile` 的配置值。 |
| `status_replies` | `u32` | 80 | 响应状态请求。 |
| `log_ips` | `u32` | 84 | 记录网络地址。 |

### LoadedChunkCounts

按世界统计已完全加载的区块。 20 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `chunks` | `u32` | 0 | 已完全加载的区块数。 |
| `block_entities` | `u32` | 4 | 方块实体的位置数，按位置去重，包括尚待加载的方块实体。 |
| `pending` | `u32` | 8 | 其中尚待加载的位置数。 |
| `tickers` | `u32` | 12 | 其中已绑定每刻更新函数的位置数。 |
| `eligible` | `u32` | 16 | 已绑定的每刻更新函数中，通过区块、世界边界和隔离检查的数量。通过检查的函数仍可能处于休眠状态。 |

### MiningPreview

手持物品开采方块时的表现。不检查权限、触及距离或战利品。 32 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `state` | `u32` | 0 | 计算时使用的方块状态。 |
| `base_speed` | `f32` | 4 | 应用玩家的修饰符前，由工具规则决定的速度。 |
| `speed` | `f32` | 8 | 计入属性、效果以及玩家是否在水中、是否着地后的速度。 |
| `progress` | `f32` | 12 | 生存模式下每刻的方块破坏进度，范围从零到一。无法破坏的方块为零。 |
| `damage_per_block` | `i32` | 16 | 工具组件指定的耐久度消耗。没有该组件时为 -1。 |
| `needs_tool` | `u32` | 20 | 如果方块需要合适的工具才会掉落物品，则为一。 |
| `correct_for_drops` | `u32` | 24 | 如果第一条匹配且指定了工具是否合适的规则允许掉落物品，则为一。 |
| `creative` | `u32` | 28 | 如果工具组件允许在创造模式下破坏方块，则为一。 |

### LivingRecovery

生物实体身上的箭、蜂刺和连续受击保护。计时按该实体的游戏刻倒数。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `arrows` | `i32` | 0 | 扎在身上的箭的数量。 |
| `arrow_ticks` | `i32` | 4 | 距离一支箭脱落的刻数。身上有箭时，零表示开始新的倒计时。 |
| `stingers` | `i32` | 8 | 扎在身上的蜂刺数量。 |
| `stinger_ticks` | `i32` | 12 | 距离一根蜂刺脱落的刻数。身上有蜂刺时，零表示开始新的倒计时。 |
| `damage_cooldown` | `i32` | 16 | 伤害冷却的剩余刻数。 |
| `last_hurt` | `f32` | 20 | 再次受击时的伤害阈值，可能与实际损失的生命值不同。 |

### RecoveryPatch

一次性应用对生物实体恢复状态的所有修改。未选中的值应为零。 28 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `fields` | `u32` | 0 | 用位掩码选择要修改的字段。1 表示箭数，2 表示箭的计时，4 表示蜂刺数，8 表示蜂刺计时，16 表示伤害冷却，32 表示再次受击的伤害阈值。至少选择一个字段。 |
| `arrows` | `i32` | 4 | 新的箭数，范围为 0 到 30。只改数量会保留原有计时。 |
| `arrow_ticks` | `i32` | 8 | 新的箭脱落倒计时，以刻为单位，不能为负。 |
| `stingers` | `i32` | 12 | 新的蜂刺数，范围为 0 到 30。只改数量会保留原有计时。 |
| `stinger_ticks` | `i32` | 16 | 新的蜂刺脱落倒计时，以刻为单位，不能为负。 |
| `damage_cooldown` | `i32` | 20 | 新的伤害冷却时间，以刻为单位，不能为负。 |
| `last_hurt` | `f32` | 24 | 新的伤害阈值，必须是非负有限数。 |

### HitSource

触发本事件的这次命中的伤害来源规则和位置。 32 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `x` | `f64` | 0 | X 坐标。来源位置不可见时为零。 |
| `y` | `f64` | 8 | Y 坐标。来源位置不可见时为零。 |
| `z` | `f64` | 16 | Z 坐标。来源位置不可见时为零。 |
| `flags` | `u32` | 24 | 低十位与 `DamageSource` 一致。1024 表示明确指定了位置。2048 表示直接命中的实体与造成伤害的实体不同。 |
| `exhaustion` | `f32` | 28 | 应用玩家规则前，该伤害类型对应的饥饿消耗值。 |

### FishingHook

鱼钩当前的状态。计时器以刻为单位，按鱼钩自身的原值给出，因此未在进行的计时器可能为零或负数。 88 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `owner_most` | `u64` | 0 | 钓鱼玩家 UUID 的高 64 位，玩家离开后仍会保留。`flags & 1` 表示 UUID 存在，即使它全为零。 |
| `owner_least` | `u64` | 8 | 钓鱼玩家 UUID 的低 64 位。 |
| `caught` | `u64` | 16 | 钩住的实体的句柄，或 0。`flags & 2` 已设置而值为 0 时，表示该实体在另一个区域或已不存在。对于已不存在的实体，鱼钩会在下一刻松开。 |
| `state` | `u32` | 24 | 鱼钩的状态，为 `FishingHookState`。 |
| `timer` | `u32` | 28 | 正在进行的倒计时，为 `FishingHookTimer`。 |
| `wait` | `i32` | 32 | 距离鱼开始靠近的刻数。 |
| `approach` | `i32` | 36 | 距离靠近的鱼咬钩的刻数。 |
| `bite` | `i32` | 40 | 距离鱼脱钩的刻数。 |
| `out_of_water` | `i32` | 44 | 浮动的鱼钩最近离开水的刻数，最多为 10。回到水中后每刻减一。 |
| `luck` | `i32` | 48 | 抛竿时钓鱼竿的幸运加成。 |
| `lure` | `i32` | 52 | 钓鱼竿为每次等待时间扣除的刻数，以抛竿时为准。 |
| `fish_angle` | `f32` | 56 | 正在靠近的鱼所在的角度，单位为度，正负两个方向都可能超过 360。它距离鱼钩 `approach / 10` 个方块，沿 X 乘以正弦，沿 Z 乘以余弦。 |
| `flags` | `u32` | 60 | 标志位 1 有钓鱼玩家的 UUID，2 钩住了实体，4 客户端看到的咬钩，8 开阔水域，16 饵钓缩短等待时间，32 降雨使鱼加快，64 上方的遮挡使鱼变慢。游戏只在鱼靠近或咬钩时检测水域。一旦不合格，标志位 8 会保持关闭，直到这条鱼离开。 |
| `wait_min` | `i32` | 64 | 下一次等待时间可能的最小值，为扣除 `lure` 前的刻数。游戏自身的值为 100。 |
| `wait_max` | `i32` | 68 | 下一次等待时间可能的最大值。游戏自身的值为 600。 |
| `approach_min` | `i32` | 72 | 下一次靠近时间可能的最小值，单位为刻。游戏自身的值为 20。 |
| `approach_max` | `i32` | 76 | 下一次靠近时间可能的最大值。游戏自身的值为 80。 |
| `angle_min` | `f32` | 80 | 下一条鱼可能出现的第一个角度，单位为度，与 `fish_angle` 相同。游戏自身的值为 0。 |
| `angle_max` | `f32` | 84 | 下一条鱼可能出现的最后一个角度。游戏自身的值为 360。 |

### LiveHookEdit

选择一次抛竿之后的等待时间和靠近时间从什么范围抽取。未选中的字段必须为零。 28 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `wait_min` | `i32` | 0 | 最短等待时间，为扣除饵钓前的刻数，至少为 1。 |
| `wait_max` | `i32` | 4 | 最长等待时间，不小于 `wait_min`。如果饵钓缩短等待时间，则必须大于钓鱼竿的 `lure`。 |
| `approach_min` | `i32` | 8 | 最短靠近时间，单位为刻，至少为 1。 |
| `approach_max` | `i32` | 12 | 最长靠近时间，从 `approach_min` 到 80。 |
| `angle_min` | `f32` | 16 | 鱼可能出现的第一个角度，单位为度，至少为 -360。0 为南，90 为东。 |
| `angle_max` | `f32` | 20 | 鱼可能出现的最后一个角度，从 `angle_min` 到 360。 |
| `fields` | `u32` | 24 | 标志位 1 设置等待时间，2 设置靠近时间，4 设置角度，8 设置饵钓，16 饵钓缩短等待时间，32 设置降雨，64 降雨使鱼加快，128 设置天空，256 上方的遮挡使鱼变慢。 |

### PlayerCounters

服务器为玩家记录的计数。 40 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `idle_ms` | `i64` | 0 | 玩家上次操作后经过的毫秒数，与 `player-idle-timeout` 的计时相同。 |
| `attack_ticks` | `i32` | 8 | 攻击强度上次重新开始后经过的刻数。 |
| `attack_period` | `f32` | 12 | 按当前攻击速度达到完整攻击所需的刻数。速度为 0 时为无穷大。 |
| `experience_cooldown` | `i32` | 16 | 距离能够拾取下一个经验球的刻数。设为负数后，玩家无法拾取经验球，直到该值被更改。重生、加入和热重启会使其变回 0。 |
| `exhaustion` | `f32` | 20 | 饥饿消耗度。超过 4 时，下一刻会减去 4，并扣除 1 点饱和度，饱和度耗尽后则扣除 1 点饥饿值。 |
| `food_timer` | `i32` | 24 | 距离下一次因食物恢复生命或因饥饿受伤已累计的刻数。只读。 |
| `warning_level` | `i32` | 28 | 幽匿尖啸体的警告等级，0 到 4。 |
| `since_warning` | `i32` | 32 | 上次警告后经过的刻数。达到 12000 时等级降低 1，并重新计数。 |
| `warning_cooldown` | `i32` | 36 | 距离尖啸体能够再次警告该玩家的刻数。 |

### PlayerCountersEdit

同时更改玩家的多个计数。未选择的字段必须为零。 24 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `experience_cooldown` | `i32` | 0 | 距离能够拾取下一个经验球的刻数。设为负数后，玩家无法拾取经验球，直到该值被更改。重生、加入和热重启会使其变回 0。 |
| `exhaustion` | `f32` | 4 | 饥饿消耗度，0 到 40。 |
| `warning_level` | `i32` | 8 | 尖啸体的警告等级，0 到 4。 |
| `since_warning` | `i32` | 12 | 上次警告后经过的刻数，不小于 0。 |
| `warning_cooldown` | `i32` | 16 | 距离尖啸体能够再次警告该玩家的刻数，不小于 0。 |
| `fields` | `u32` | 20 | 位 1 重新开始攻击，2 视为刚刚活动过，4 设置经验冷却，8 设置消耗度，16 设置警告等级，32 设置上次警告后的刻数，64 设置警告冷却，128 随后像尖啸体一样发出警告，冷却期间除外。 |

### FoodRates

食物为玩家恢复生命以及饥饿伤害玩家的间隔，以刻为单位。 12 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `saturated_heal_period` | `i32` | 0 | 饥饿值为 20 且仍有饱和度时，两次恢复之间的刻数。至少为 1，通常为 10。 |
| `heal_period` | `i32` | 4 | 其他恢复之间的刻数，需要饥饿值达到 18 或更高。至少为 1，通常为 80。 |
| `starve_period` | `i32` | 8 | 饥饿值为 0 时，两次伤害之间的刻数。至少为 1，通常为 80。距上次伤害不足 10 刻的伤害不起作用。 |

### MobNavigation

生物寻找和沿走路线的方式。 24 字节，按 8 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | 位标志：1 可以浮在水上，2 可以开门，4 可以穿过打开的门，8 正在沿路线走。 |
| `way` | `u32` | 4 | 移动方式：0 行走，1 行走和攀爬，2 行走和游泳，3 飞行，4 游泳。 |
| `most_nodes` | `i32` | 8 | 一次搜索最多访问的节点数。 |
| `length` | `f32` | 12 | 路线最远能到多远，以方块计。 |
| `speed` | `f64` | 16 | 上次沿路线走时的速度倍率。1 为正常步速。 |

### MobBehavior

生物自主行为的方式。 16 字节，按 4 字节对齐。

| 字段 | 类型 | 偏移量 | 含义 |
| --- | --- | --- | --- |
| `flags` | `u32` | 0 | 位标志：1 自主行动（带有 `NoAI` 时除外），2 处在会让可燃生物着火的日光下，4 在和平难度下消失。 |
| `peaceful` | `u32` | 4 | 插件为它在和平难度下所做的选择：0 没有选择，由其类型决定，1 消失，2 留下。 |
| `head_turn` | `f32` | 8 | 看向某物时头部每刻转动的度数。 |
| `head_tilt` | `f32` | 12 | 向上或向下看的最大度数。 |
