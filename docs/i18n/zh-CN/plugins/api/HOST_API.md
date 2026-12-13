---
title: 宿主 API 草案
description: 原生 Calx 插件与 WASM 扩展共同遵循的统一接口契约。
---

# 宿主 API 草案

状态：v0 草案（`P0.5`）。这是原生插件与 WASM 扩展共同面向的唯一契约。原生 Calx 绑定、WASM 导入以及参考文档都将由此生成，因此这里的每一项设计都必须同时适用于两种插件形式。下文中的调用以 Calx 插件的视角书写，采用[示例扩展](../samples/README.md)中的设想语法。正式定义将在第 7 阶段（`P7.1`）定稿。

## 设计原则 {#rules}

以下原则源自 [`docs/decisions.md`](../../docs/decisions.md)：

- **批量调用。** 单次调用处理一批数据，而不是逐个方块交互。
- **实例模型。** 每个插件按每个区域一个实例外加一个全局实例运行，实例之间通过消息通信（D16）。区域代码自身不保存状态（D42）。
- **视图与句柄。** 活跃对象以视图（view）形式提供，生命周期仅限单次处理器调用。句柄（handle）可以存储和发送（D24、D43）。使用失效句柄会返回必须由插件处理的错误。
- **能力限制。** 除非在服务端配置中标记为受信任，否则原生插件只能访问本 API（D15）。
- **确定性。** 随机数与时间由宿主提供（D44）。插件 I/O 的结果作为外部输入记入输入日志（D21）。
- **语义化版本。** 针对主版本 N 构建的插件可在任意支持同一主版本的 Calcite 上加载（D35）。
- **文档完备。** 每个函数、类型和事件都必须带有文档注释，缺失注释将导致构建失败。参考文档直接由这些注释生成（D41）。

## 优秀的插件开发需要此 API 提供什么 {#what-great-plugin-development-needs-from-this-api}

这些是本草案的衡量标准，每项都应只需几行代码即可完成。

| 需求 | 对应章节 |
| --- | --- |
| **类型化事件** 支持优先级与取消，在事件发生的区域中运行 | [事件](#events) |
| **命令** 声明为 Brigadier 风格命令树并同步给客户端，使插件命令拥有与原版一致的 Tab 补全和参数校验 | [命令](#commands) |
| **持久化数据** 按玩家、实体、区块和世界存储，保存在世界目录旁的 Calcite 专用文件中（D36）。需随物品或实体迁移的数据则使用原版 `custom_data` 组件 | [数据](#persistent-and-session-data) |
| **文本** 基于文本组件构建，支持简短的颜色与样式标记语法 | [文本](#text) |
| **调度** 按游戏刻计时，可在区域或全局实例中调度 | [调度](#scheduling) |
| **消息传递** 在同一插件的不同实例之间通信，包括跨区域移交玩家 | [消息](#messages) |
| **插件间 API**: 插件可以向其他插件导出带类型的函数与消息 | [插件导出与扩展](#plugins-expose) |
| **权限**: 支持按管理员等级设定默认值的权限节点 | [权限](#permissions) |
| **无需客户端模组的自定义内容**: 数据组件、物品模型、对话框与数据包注册表 | [物品](#items-and-custom-content) |
| **性能分析**: 始终开启的按插件与按处理器粒度的刻耗时统计 | [限制与性能分析](#limits-panics-and-profiling) |

## 两层架构 {#two-layers}

该 API 分为两层，只有底层属于稳定契约：

1. **ABI 层。** 扁平化的函数接口，仅接受基础参数：整数、浮点数、64 位句柄、字节缓冲区以及以指针加长度表示的 UTF-8 字符串。原生插件以函数指针表的形式获取它；WASM 扩展则从 `calcite_v1` 模块将其作为导入函数获取。ABI 按 API 主版本划分，次版本仅允许新增函数。语义化版本承诺（D35）即覆盖这一层。
2. **`calcite` 语言库层。** 插件代码实际编写时使用的上层接口：视图、属性、`t"..."` 文本字面量、类型化事件、从函数签名推导的命令树等。它直接编译进插件内部并调用底层 ABI，可以随版本演进而不破坏已编译的旧插件。面向其他语言的 WASM SDK（`P9.6`）也是在同一 ABI 之上构建各自的语言库。

### 语言库如何对接 ABI {#how-the-library-meets-the-abi}

- **每次调用都携带上下文**：即当前所处的处理器调用上下文。宿主借此识别所属区域、校验视图是否在合法作用域中使用、将耗时计入对应插件并执行预算限制。由于不能假定 WASM 插件会自觉遵守视图的二等引用约束，宿主会在运行期复核 Calx 编译器在编译期已做过的检查。
- **视图即句柄加当前上下文。** 处理器中的 `Player` 实质上是玩家句柄，仅在本次调用及所在区域内有效。
- **持久化数据、会话数据与消息均编码为字节流。** 语言库将其编码为以字段名为键的 NBT 复合标签——既可用常规 NBT 工具查看，新增字段时能自动回退默认值，又能让存盘、暂存待发和跨区域传输共用同一格式。字节数据由宿主持有，因此数据可以随玩家跨区域迁移并在插件热重载期间保留。语言库在处理器首次访问数据时解码，若发生修改则在处理器结束时写回。
- **文本以 NBT 文本组件跨界传输**，与 1.20.3 起游戏协议使用的编码完全一致，宿主无需转换即可校验并直接发送。
- **区域实例可互换。** 由于区域代码不持有内部状态（D42），宿主无需真的为每个区域维护独立实例，只需按工作线程保留一个实例并随时调度任意区域的任务。区域分裂或合并对插件而言零成本。

## 代码运行位置 {#where-code-runs}

| 位置 | 运行的内容 | 可使用的能力 |
| --- | --- | --- |
| `region { }` | 事件、玩家命令、发往玩家或坐标的消息、绑定到玩家的任务 | 当前区域内任意对象的视图，以及所有“任意位置”可用的接口 |
| `global { }` | `@every` 定时器、发往 `global` 的消息、`@load` 与 `@unload` | 自身的 `@save` 字段、玩家目录，以及所有“任意位置”可用的接口。不可使用视图：全局阶段只能通过消息与区域交互 |
| 顶层（Top level） | 类型定义、配置、权限、自定义物品以及控制台也可执行的命令 | 仅限两端通用的能力：`config`、`server`、`send` 与命令发送者 |

玩家执行的命令在数据包阶段运行于玩家所在区域；控制台命令则在同步屏障（barrier）处执行（D50）。因此同时面向玩家与控制台的命令只能使用两处都可用的接口。

## 清单（Manifest） {#the-manifest}

编译器会将代码中的属性汇总为嵌入插件二进制的清单，宿主在加载插件时、运行任何插件代码前先行读取：

- `@plugin`：ID、名称、版本、API 主版本、依赖列表
- 所有 `@command`：命令路径、参数类型、所需权限及运行上下文
- 所有 `@on`：监听的事件与优先级。宿主仅向订阅了对应事件的插件派发，未订阅的事件零开销
- 所有 `@permission`、`@item`、`@config`、`@save`、`@session` 与 `@message` 类型及其结构模式（schema）
- 所有 `@export` 导出项与插件自定义的 `@event`

## 服务端与时间 {#server-and-time}

| 调用 | 位置 | 说明 |
| --- | --- | --- |
| `server.tick() -> Tick` | 任意位置 | 世界创建以来的累计刻数（原版游戏时间） |
| `server.now() -> Instant` | 任意位置 | 当前刻开始时读取一次并记入输入日志的墙钟时间（D44） |
| `server.players() -> List<PlayerInfo>` | 任意位置 | 当前刻开始时的玩家目录快照，顺序固定。`PlayerInfo` 包含 `ref`、`name()`、`uuid`、`world`、`location`、`block_position()` |
| `server.broadcast(text, permission: Permission? = none)` | 任意位置 | 向所有在线玩家（或拥有指定权限的玩家）广播，在同步屏障处同一刻内扇出 |
| `server.broadcast_sound(sound, volume: f32 = 1.0, pitch: f32 = 1.0)` | 任意位置 | 在每位在线玩家各自的位置播放音效 |
| `Tick`, `Ticks`, `Instant`, `Duration` | 类型 | 游戏时间与真实时间区分不同类型，防止混用。`Ticks.seconds(n)` 等于 `20 * n` 刻 |

## 玩家与句柄 {#players-and-handles}

| 调用 | 位置 | 说明 |
| --- | --- | --- |
| `p.ref() -> PlayerRef` | 区域 | 获取该玩家可存储、可发送的句柄 |
| `p.name() -> String`, `p.uuid() -> Uuid` | 区域 | |
| `p.send(text)` | 区域 | 发送一条系统聊天消息 |
| `p.location() -> Location`, `p.block_position() -> BlockPos`, `p.eye_position() -> Vec3` | 区域 | `Location` 包含世界、坐标与朝向，为普通值类型 |
| `p.has(permission) -> bool` | 区域 | |
| `p.heal(amount: f32)` | 区域 | 恢复生命值，不超过最大生命值 |
| `p.teleport(to: Location)` | 区域 | 发起传送请求。同区域内立即完成；跨区域则在目标区块加载后于同步屏障处移交玩家 |
| `p.teleport_to(target: PlayerRef, on_fail: \|Player, TeleportError\|)` | 区域 | 在同步屏障处解析 `target` 的当前位置，使玩家落到目标当时的位置 |
| `p.after(ticks: Ticks, \|Player\| { }) -> Task` | 区域 | 见[调度](#scheduling) |
| `p.data(T) -> view of T` | 区域 | 见[数据](#persistent-and-session-data) |
| `ref.name() -> String`, `ref.online() -> bool` | 任意位置 | 读取玩家目录，对服务端曾见过的离线玩家同样有效 |
| `ref == other` | 任意位置 | 按玩家身份比较句柄相等性 |

实体采用相同的设计形态：`Entity` 视图提供 `kind`、`ref() -> EntityRef`、坐标、`data(T)`，以及对具备对应能力的生物提供活体实体调用（`heal`、状态效果、属性等）。

## 世界与方块 {#world-and-blocks}

| 调用 | 位置 | 说明 |
| --- | --- | --- |
| `region.world -> World` | 区域 | 当前区域所属的世界视图 |
| `world.block(pos) -> BlockState` | 区域 | 通过 `state.is(Block.chest)` 判断方块类型 |
| `world.set_block(pos, state, drops: bool = false)` | 区域 | 按原版 `setBlock` 默认标志更新相邻方块并通知客户端 |
| `world.blocks(box) -> BlockBuffer`, `world.set_blocks(buffer)` | 区域 | 批量接口：单次调用读写整个立方体区域内的方块状态 |
| `world.top_y(x, z, Heightmap) -> i32` | 区域 | 按指定原版高度图获取最高方块 Y 坐标 |
| `world.block_entity(pos, T) -> T?` | 区域 | 获取带类型的方块实体句柄（如 `Chest`），不匹配时返回 `none` |
| `chest.set_loot_table(key, seed: i64)` | 区域 | 设置首次打开时生成的战利品表（如地牢箱子） |
| `world.chunk_at(pos) -> Chunk` | 区域 | 获取对应区块的视图，用于访问 `data(T)` |
| `world.play_sound(sound, at: Vec3, volume, pitch)`, `world.particles(particle, at, count, spread)` | 区域 | 按原版规则向范围内玩家发送音效与粒子 |
| `region.random() -> Random` | 区域 | 当前插件在该区域内的独立随机流（D44） |
| `global.random() -> Random` | 全局 | 当前插件在全局实例中的独立随机流 |

访问超出当前区域所辖区块范围的坐标会返回错误。在 D47 设计下，只有在试图跨越未加载空间时才会触发此错误，此时应改用消息机制。

## 持久化数据与会话数据 {#persistent-and-session-data}

| 声明 | 绑定对象 | 持久化位置 | 随谁迁移 |
| --- | --- | --- | --- |
| `@save(per: Player) struct T` | 玩家（按 UUID 索引） | 世界目录旁（D36） | 玩家 |
| `@save(per: Entity) struct T` | 实体（按 UUID 索引） | 世界目录旁 | 实体 |
| `@save(per: Chunk) struct T` | 区块 | 世界目录旁，随区块存储 | 区块（跨区域分裂与合并） |
| `@session(per: Player) struct T` | 在线玩家 | 不持久化 | 玩家，直至登出 |
| `global { }` 中的 `@save var x` | 全局实例 | 世界目录旁 | 无（全局唯一） |

- `x.data(T)` 返回对应数据的视图，首次访问时按字段默认值初始化。
- 需要随物品流转，或在实体迁回原版服务端时保留的数据，应改用原版的 `custom_data` 组件。
- 新增字段天然兼容。在字段上标注 `@was("old_name")` 可读取旧字段名保存的数据；字段类型变更时可通过类型上的 `@migrate fn` 迁移旧版本插件的数据。
- 数据随世界自动保存及停机存盘一并写入磁盘。

## 配置 {#config}

- `@config struct Config` 从 `plugins/<id>/config.toml` 加载。缺失的键回退为字段默认值，首次运行时由宿主写出完整配置文件。
- 同一个游戏刻内，各处读取到的 `config` 完全一致。重载配置（`/calcite reload <plugin>`）在同步屏障处生效。
- `@derived` 字段在每次加载配置后重新计算，并以只读方式共享。
- 配置文件有误时重载失败并输出错误详情，原配置保持不变。

## 文本 {#text}

- `t"<green>Hello <white>{name}"` 在编译期构建文本组件。标签风格类似 MiniMessage（颜色、样式、`<click:...>` 与 `<hover:...>`），由编译器做静态校验。插值字符串会自动转义，插值 `Text` 则直接作为子组件嵌入。
- `text.on_click(run: String)`、`on_click(suggest: String)`、`on_click(open_url: String)`、`text.on_hover(Text)`。
- 使用 `a + b` 与 `Text.join(separator, list)` 拼接文本。
- `Text.translatable(key, args)` 使用客户端语言翻译。

## 命令 {#commands}

- 在函数上使用 `@command(path, permission:)`。路径中的词语构成字面量节点（如 `"chatfilter mute"`），发送者之后的参数按顺序成为命令参数，带默认值的参数为可选参数。
- 第一个参数决定允许的发送者类型：`Player`（仅限玩家，在其所在区域执行），或 `Sender`（玩家与控制台皆可，因此该函数必须声明在顶层）。
- 参数类型可直接使用原版解析器（带范围约束的 `i32`、`f64`、`bool`、作为单词/引号串/贪婪剩余文本的 `String`、`BlockPos`、`Vec3`、`Duration`，以及物品、方块与实体参数），也可由插件类型实现 `Argument` 接口：

```calx
interface Argument {
    const parser: Brigadier       // what the client checks as you type
    fn parse(raw: String) -> Self ! Text
    fn suggest(s: Suggest, sender: Player)
}
```

- `PlayerRef` 参数会像 `/ban` 一样，从服务端曾见过的全部在线与离线玩家中补全。
- 返回 `Text` 错误时会像原版命令错误一样以红色显示给发送者。
- 宿主将插件命令编入原版命令树并按权限过滤后发送给客户端，玩家只会看到自己有权执行的命令。

## 事件 {#events}

- 在 `region { }` 中的函数上使用 `@on(Event, priority: early | normal | late | observe)`。
- 处理器在事件发生的区域中同步执行，介入点位于原版代码实际执行后果之前。
- 同一优先级内，插件按固定顺序执行：依赖项优先，其余按插件 ID 排序，不依赖加载时机。
- `early`、`normal` 与 `late` 可修改事件结果；`observe` 最后执行，查看最终结果且不可修改。
- 已被取消的事件除非后续处理器显式恢复，否则保持取消状态。
- 事件无法取消时，`event_cancel` 返回 `denied`。若方块破坏触发的进度奖励执行了服务器无法撤销的内容（例如插件命令或对其他玩家的修改），该 `block_break` 便无法取消：此时方块已被破坏，奖励函数也已执行。其 `drops` 与 `xp` 仍可修改。
- 事件对同区域对象携带视图，对可能位于其他区域的对象携带快照。

五个示例插件所需的事件如下：

| 事件 | 字段 | 可修改内容 |
| --- | --- | --- |
| `PlayerMoveBlock` | `player`, `from`, `to: BlockPos`, `cause: MoveCause`（`Walk`、`Teleport`、`Vehicle`、`Pushed`） | 取消（将玩家退回原位置） |
| `PlayerChat` | `player`, `message: String` | `cancel()`, `mask(range)`（D45） |
| `EntityDeath` | `entity`, `player_kill: PlayerRef?`（最近 100 刻内曾伤害该实体的玩家）, `weapon: ItemStack?`（快照）, `drops: List<ItemStack>`, `xp: i32` | `drops`, `xp` |
| `ItemConsumed` | `player`, `item: ItemStack` | 取消（保留物品、不恢复饥饿度） |
| `ContainerOpen` | `player`, `block_position: BlockPos?`, `container` | 取消 |

第 7 阶段的首批完整事件集还将涵盖玩家加入与离开、方块破坏与放置、与方块及实体交互、伤害、背包点击、物品丢弃与拾取、重生、切换世界、爆炸与传送门。

## 调度 {#scheduling}

| 调用 | 位置 | 说明 |
| --- | --- | --- |
| `p.after(ticks: n) \|p\| { }` | 区域 | 触发时在玩家当时所在的区域运行；玩家登出则丢弃。返回 `Task` |
| `e.after(ticks: n) \|e\| { }`, `chunk.after(...)` | 区域 | 实体与区块的同类延迟任务 |
| `task.cancel()` | 任意位置 | `Task` 是句柄，可存入会话或持久化数据 |
| `@every(ticks: n)` | 全局 | 全局阶段的周期定时器。每次运行后重新读取 `n` |

延迟任务的闭包只能捕获可发送的值（D43）。语言库会对捕获值编码，因此即便玩家移动到其他区域，任务也能继续正常触发。

## 消息 {#messages}

| 调用 | 位置 | 说明 |
| --- | --- | --- |
| `send player_ref Msg { }` | 任意位置 | 发往玩家所在区域；玩家离线则丢弃 |
| `send player_ref Msg { }, offline: keep` | 任意位置 | 若离线则随玩家数据暂存，待其下次上线时投递 |
| `send global Msg { }` | 区域 | 发往本插件的全局实例 |
| `send region_at(world, pos, load: true) Msg { }` | 任意位置 | 发往投递时拥有该区块的区域；若未加载则先加载区块 |
| `send region_at(world, pos, load: false) Msg { }` | 任意位置 | 随区块暂存，待该区块下次加载时投递（D46） |
| `@receive fn f(p: Player, m: Msg)` | 区域 | 接收发往玩家的消息 |
| `@receive fn f(m: Msg)` | 区域或全局 | 接收发往指定坐标或发往 `global` 的消息 |

- 消息在目标下一次运行时处理（D50）。
- 投递顺序按发送方区域及发送次序确定性排序（D20）。
- `@message` 类型只能包含可发送的值：纯数据与句柄。

## 权限 {#permissions}

- `@permission("node", default: everyone | op | op(level))` 声明一个权限节点。
- `p.has(node)` 校验权限。
- 拥有 `providers` 权限的原生和 WASM 插件可在加载时调用 `provider_claim(PROVIDER_PERMISSIONS, "", PROVIDER_MODE_REPLACE, priority)`。优先级最高的插件生效，优先级相同时先加载的插件生效。要按 ID 指定已声明的插件，请在 `plugins/overrides.toml` 顶层设置 `permissions = "ranks"`。Calcite 会在日志和管理员聊天中报告冲突。
- `CALL_KIND_PROVIDER` 的目标是该声明句柄。`invocation_input` 依次为小端 `u32` 操作码（检查为 0）、小端 `u64` 玩家句柄和 UTF-8 节点名。区域回调中可调用 `player_uuid`、`player_location` 和 `world_name`。通过 `invocation_output` 写入一个字节：1 允许，0 拒绝，2 继承父节点。
- 原版节点以 `minecraft.command.<command>` 开头，每个连续的字面量增加一段。`gamemode` 的四种模式也有节点，`minecraft.command.gamemode.creative` 包括 `gmc`。`tell` 和 `w` 使用 `minecraft.command.msg`。子节点优先。没有决定或提供者时沿用原版要求。授权不会改变管理员等级或授予选择器权限。`execute run` 单独检查嵌套命令。
- 判定结果每刻失效。等级或组变更后，当前的权限提供方可以在网络、全局或区域回调中调用 `permission_invalidate()`，但不能在权限检查期间调用。回调成功返回后，判定结果立即失效。Calcite 轮流检查在线玩家的命令树，树有变化时就发送更新，无需重连。命令使用当前的判定结果，而不是上次发送的命令树。如果插件没有足够的时间完成必要的检查，命令就不会执行。

## 物品与自定义内容 {#items-and-custom-content}

- `@item("id") const X = CustomItem { base: Item.x, components: [...] }` 基于原版物品与数据组件声明自定义物品，客户端无需安装模组或资源包。
- 宿主会在每个物品堆叠的 `custom_data` 中写入 `{"calcite:item": "<plugin>:<id>"}`。使用 `stack.is(X)` 判定类型，使用 `X.stack(count:)` 创建堆叠。
- `Component.*` 覆盖原版全部数据组件（名称、描述、稀有度、附魔光效、最大堆叠数、可食用、食物属性、物品模型等），直接从原版注册表生成。
- 后续（`P9.7`）：对话框、来自插件自带资源包的物品模型，以及数据包注册表条目（附魔、战利品表、伤害类型）。
- 插件可在 `plugins/<id>/data/` 中随附数据包，随世界数据包一同加载。空投补给示例的战利品表即采用此方式。

## 注册表 {#registries}

原版注册表中的全部条目均以类型化常量形式提供，由原版数据（第 2 阶段）自动生成：包括 `Block`、`Item`、`EntityKind`、`Enchantment`、`Sound`、`Particle`、`Heightmap`、`MobEffect`，以及 `LootTableKey`、`WorldKey` 等键类型。命名沿用原版 ID（如 `Item.red_dye`）。编译期未知的数据包条目则在加载时按键查找。

## 插件 I/O {#plugin-io}

`async_file` 现在以 `plugins/<id>/files/` 而非 `plugins/<id>/` 为根目录解析路径。仍然传入 `tiles/spawn.json`，不要改成 `files/tiles/spawn.json`。这样，`maps` 插件读取的就是 `plugins/maps/files/tiles/spawn.json`。

请在[升级说明](../../docs/guide/configuration.md#migrating-plugin-files)中列出插件使用的相对路径。只迁移通过文件 API 访问的数据。清单、二进制文件、配置和 SQLite 数据库都保留在原处。如果目标文件已存在，请比较两个文件，不要覆盖。

HTTP 请求、文件操作和数据库操作遵循以下规则：

- `http.get(url) then |response| { }` 等调用会在游戏刻线程之外执行 I/O。
- 结果在后续某个游戏刻作为输入返回并记入输入日志，确保回放时直接复用记录的结果而不再发起真实 I/O（D21）。
- WASM 扩展只能通过这些接口执行 I/O，且受服务端配置授予的能力权限约束。受信任的原生插件还可直接调用 C 接口（D15）。

## 插件导出与扩展 {#plugins-expose}

- **生命周期：** 在 `global { }` 中声明 `@load` 与 `@unload` 函数。
- **热重载：** 在同步屏障处，宿主停止向旧版本派发调用，保留插件的全部数据（字节归宿主所有），替换插件代码，然后重新执行 `@load`。区域代码无内部状态，无需额外迁移；全局实例的 `@save` 字段沿用同一编码无缝衔接，结构变化通过 `@was` 与 `@migrate` 处理。
- **导出 API：** `@export fn` 与 `@export interface` 将函数公开给其他插件调用，仅允许可发送的参数。在区域代码中调用时，会在同一区域与同一处理器上下文中同步执行目标插件的区域代码。清单中会列出所有导出项，调用方插件需声明其依赖关系。
- **插件自定义事件：** `@event struct E` 声明可供其他插件 `@on` 监听的事件，`fire E { }` 在当前区域按相同优先级规则派发。

## 限制、Panic 与性能分析 {#limits-panics-and-profiling}

- 处理器内发生 panic 只会终止该插件实例，所在区域继续正常推进游戏刻；反复 panic 的插件会被自动禁用（D25）。
- 刻耗时预算：原生插件由编译器在循环回边插入预算检查（`P7.3`），WASM 则使用运行时的中断机制。超出预算的处理器会像 panic 一样被中止。
- 除非标记为受信任，否则原生插件只能访问本 API（D15）；WASM 扩展在任何情况下都只能访问本 API。
- 宿主会为每次派发计时，按插件和按处理器粒度的刻耗时统计始终可用（`P7.6`）。

## 版本控制 {#versioning}

- 插件清单会注明所依赖的 API 主版本。插件可在任何支持该主版本的 Calcite 上加载（D35）。
- 次版本仅新增函数。插件可在运行期通过 `host.has(feature)` 检测新特性，从而按需启用新调用。
- 移除或变更已有调用必须提升主版本并经过弃用周期；加载时会针对已弃用调用发出警告。

## 对五个示例插件的覆盖情况（G0.3） {#coverage-of-the-samples-g03}

五个示例插件用到的所有调用及其在本草案中的对应章节：

| 示例 | 使用的调用 | 对应章节 |
| --- | --- | --- |
| 家园传送 | `@config`, `@permission`, `@save`, `@session`, `Argument`, `Suggest.add`, `@command`, `p.data`, `p.has`, `p.location`, `p.send`, `p.teleport`, `p.after`, `Task.cancel`, `@on(PlayerMoveBlock)`, `MoveCause`, `on_click`, `on_hover`, `Text.join` | 配置、权限、数据、命令、玩家、调度、事件、文本 |
| 聊天过滤 | `@derived`, `@on(PlayerChat)`, `e.cancel`, `e.mask`, `server.broadcast(permission:)`, `server.now`, `Instant`, `Duration`, `Sender`, `PlayerRef` 参数, `send ..., offline: keep`, `@receive` | 配置、事件、服务端、命令、消息 |
| 僵尸之心 | `@item`, `CustomItem`, `Component.*`, `@on(EntityDeath)`, `e.player_kill`, `e.weapon`, `enchantment_level`, `e.drops`, `HEART.stack`, `region.random`, `@on(ItemConsumed)`, `e.item.is`, `p.heal`, `p.eye_position`, `world.particles`, `EntityKind`, `Item`, `Enchantment`, `Particle` | 物品、事件、世界、玩家、注册表 |
| 传送请求 | `@message`, `send player_ref`, 带玩家参数的 `@receive`, `p.ref`, `p.name`, `ref.name`, `ref.online`, `p.teleport_to`, `TeleportError`, `p.after`, `LinkedMap`（标准库） | 消息、玩家、调度 |
| 空投补给 | `global { }`, `@save var`, `@every`, `server.players`, `PlayerInfo`, `global.random`, `send region_at(load:)`, `send global`, `server.broadcast`, `server.broadcast_sound`, `server.tick`, `world.top_y`, `Heightmap`, `world.set_block(drops:)`, `world.block`, `world.block_entity(_, Chest)`, `set_loot_table`, `@save(per: Chunk)`, `world.chunk_at`, `world.play_sound`, `@on(ContainerOpen)`, 插件数据包 | 服务端、消息、数据、世界、事件、物品 |

## 待定问题 {#open-questions}

- **跨游戏刻的异步代码。** 如果支持跨刻 `await`，像传送请求这类多步骤流程就能自上而下顺序书写（见示例 README）。
- **区域缓存。** 如果真实插件确有每区域缓存的需求，可提供一种允许宿主在任意区域分裂或合并时随时丢弃的缓存（D42）。
- **无法投递的消息。** 是否允许插件监听被丢弃的消息。
- **跨区域的插件间调用。** 目前草案仅包含同区域调用，跨区域交互统一通过消息完成。
