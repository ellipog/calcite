---
title: 示例扩展
description: 家园传送、聊天过滤器、传送请求、僵尸之心和空投补给可通过 SDK（API 1.0）构建。
---

# 示例扩展

这五个插件最初以设想中的 Calx 语法编写（`P0.1`）。现在都可以构建为原生库或 WebAssembly，Calcite 会测试两种构建。

| 扩展 | 重点验证 | 文件 |
| --- | --- | --- |
| 家园传送 | 命令、按玩家持久化数据、传送 | [`homes/homes.calx`](homes/homes.calx) |
| 聊天过滤 | 可取消或修改结果的事件、字符串处理 | [`chatfilter/chatfilter.calx`](chatfilter/chatfilter.calx) |
| 僵尸之心 (自定义生物掉落) | 实体与战利品事件、创建自定义物品 | [`zombieheart/zombieheart.calx`](zombieheart/zombieheart.calx) |
| 传送请求 (跨区域传送) | 区域实例间消息传递、跨区域移交玩家 | [`tpa/tpa.calx`](tpa/tpa.calx) |
| 空投补给 (定时世界事件) | 调度器、全局实例、向所有区域广播 | [`supplydrop/supplydrop.calx`](supplydrop/supplydrop.calx) |

家园传送基于 SDK 构建，清单位于 [`homes/homes.toml`](homes/homes.toml)，包配置位于 [`homes/calx.toml`](homes/calx.toml)。

聊天过滤器使用 [`chatfilter/chatfilter.toml`](chatfilter/chatfilter.toml) 和 [`chatfilter/calx.toml`](chatfilter/calx.toml)。在 `chatfilter/` 中运行 `calx build --plugin chatfilter.calx` 或 `calx build --target wasm32 chatfilter.calx`。将二进制文件与 `chatfilter.toml` 一起安装，然后在 `plugins/chatfilter/config.toml` 中设置 `words`、`action`（`mask`、`block` 或 `strike`）、`strikes_to_mute` 和 `mute_minutes`。词表默认为空。掩码改变接收者看到的内容，不会改变其收到的签名文本。管理员可以使用 `/chatfilter mute <player> [minutes]` 和 `/chatfilter unmute <player>`。

## 传送请求 {#teleport-requests}

`/tpa <玩家>` 请求传送到另一位玩家身边。接收者可以点击接受或拒绝按钮，也可以使用 `/tpaccept [玩家]` 和 `/tpdeny [玩家]`。省略名字时处理最新的待定请求。三个命令都需要 `tpa.use`。请求在 `expire_ticks` 后过期（默认为 1200 个服务器刻，约 60 秒）。传送使用接受消息送达时接收者的最新位置，任一玩家已离线则不传送。

[清单](tpa/tpa.toml) · [`calx.toml`](tpa/calx.toml)

僵尸之心会给玩家击杀的僵尸添加一种可食用的掉落物。僵尸死亡时玩家手持武器上的抢夺附魔会提高掉落概率。在 `zombieheart/` 中运行 `calx build --plugin zombieheart.calx` 或 `calx build --target wasm32 zombieheart.calx`。将二进制文件与 `zombieheart.toml` 一同安装，授予 `registries` 和 `world_write`，并在 `plugins/zombieheart/config.toml` 中设置 `chance`、`looting_bonus` 和 `heal`。

空投补给在在线玩家附近放置战利品箱，移除到期仍未打开的箱子。在 `supplydrop/` 中运行 `calx build --plugin supplydrop.calx` 或 `calx build --target wasm32 supplydrop.calx`，然后将二进制文件与改名为 `plugin.toml` 的 `supplydrop.toml` 一起打包。将 `data/` 放入受信任的原生包，或复制到 `plugins/supplydrop/data/` 供两种运行时使用。授予 `persistence` 和 `world_write`。

## Pack links {#pack-links}

Pack links 发布资源包并向玩家提供下载链接。`/pack` 列出资源包，点击即可在浏览器中下载。该命令使用 `packlink.use`。

在 `packlink/` 中使用 `calx build --plugin packlink.calx` 或 `calx build --target wasm32 packlink.calx` 构建 [`packlink.calx`](packlink/packlink.calx)，并将二进制文件放在 [`packlink.toml`](packlink/packlink.toml) 旁边。将已打包好的 zip 或包含 `pack.mcmeta` 的目录放入 `plugins/packlink/files/`，并在 `plugins/packlink/config.toml` 中写明名称，例如 `packs = ["blocks.zip", "sounds"]`。玩家从游戏自身的端口下载。参见[资源包](../../docs/plugins/resource-packs.md)。

## 模组客户端示例 {#modded-client-showcase}

在 `modded_showcase/` 目录用 `calx build --plugin modded_showcase.calx` 或 `calx build --target wasm32 modded_showcase.calx` 构建 [`modded_showcase.calx`](modded_showcase/modded_showcase.calx)。将二进制文件放在 [`modded_showcase.toml`](modded_showcase/modded_showcase.toml) 旁，并在 `plugins/capabilities.toml` 中为 `[plugins.modded_showcase]` 授予 `registries` 和 `modded_clients` 权限。

请在测试服务器上使用：客户端必须在回复 Select Known Packs 前通过 `minecraft:register` 声明 `modded_showcase:version`，否则无法加入。服务器同步 `modded_showcase:resonance` 伤害类型，并通过 `modded_showcase:version` 发送一个字节（`1`）作为版本挑战。客户端检查注册表条目，再通过同一频道用一个字节回复它支持的版本。只有版本 `1` 能完成配置。TCP 测试模拟这个客户端，不包含 Fabric 或 NeoForge 客户端模组。

## 世界生成、生物 AI 与战斗示例 {#world-generation-and-mob-aicombat-showcases}

- [世界生成](../../../../../plugins/samples/worldgen_showcase/README.md)：用花岗岩山脊和由种子决定的闪长岩条带替换主世界地形。
- [生物 AI 与战斗](../../../../../plugins/samples/mob_ai_showcase/README.md)：让僵尸猎捕猪，并将其所受伤害减半。

## 插件代码结构 {#how-a-plugin-is-laid-out}

一个插件即一个带有 `@plugin(...)` 声明的模块，代码分布在三类区域中：

- **`region { ... }`** 存放运行在区域内的处理器：事件、玩家命令以及发往玩家或坐标的消息。每个区域对应一份实例（D16），但本身不含状态字段；在块内，`region` 指代当前区域。
- **`global { ... }`** 存放全局实例：定时器、全服状态以及发往 `global` 的消息。全局实例有且仅有一个；在块内，`global` 指代该实例自身。
- **顶层（Top level）** 存放类型定义、配置、权限、物品以及任意位置通用的函数。控制台可执行的命令也定义于此——因为玩家命令运行在其所在区域，而控制台命令运行在全局实例，所以其函数体只能使用两处共有的能力。

三个名称在任意位置均可用：`config`（插件配置，同一游戏刻内各区域看到的值完全一致）、`server`（玩家目录、广播与时间）以及插件自身的顶层声明。

## 草案中使用的语法 {#syntax-used-in-the-drafts}

| 语法 | 含义 |
| --- | --- |
| `let x = ...`, `var x = ...` | 不可变或可变绑定 |
| `T?`, `none`, `if let x = opt { }` | 可选值，没有 `null`（D23） |
| `let x = opt else <return, fail or similar>` | 解包可选值，否则提前离开函数 |
| `a ?? b` | `a` 有值时取 `a`，否则取 `b` |
| `fn f() -> T ! E`, `fail e` | 可能以错误 `E` 失败而非返回 `T` 的函数 |
| `t"<green>Hi {name}"` | 文本组件字面量。标签在编译期检查，插值字符串自动转义以防玩家名注入格式；插值 `Text` 作为组件直接插入 |
| `\|p\| { ... }`, `p.after(ticks: n) \|p\| { ... }` | 闭包，以及作为最后一个参数传入的尾随闭包 |
| `@attribute(args)` | 由宿主 API 赋予语义的属性，如 `@command` 或 `@save` |
| `send target Msg { ... }` | 向玩家、`global` 或 `region_at(world, pos)` 发送消息 |
| `struct Name(String)`, `name.0` | 单字段包装结构体 |
| `Item.red_dye`, `EntityKind.zombie` | 由原版数据生成的常量，沿用原版 ID 命名；手写枚举（如 `MoveCause.Walk`）使用首字母大写 |

### 宿主 API 定义的属性 {#attributes-the-host-api-defines}

| 属性 | 标注对象 | 含义 |
| --- | --- | --- |
| `@plugin(id:, name:, version:, api:)` | 模块 | 插件元数据，`api` 为宿主 API 主版本（D35） |
| `@config` | 结构体 | 从 `plugins/<id>/config.toml` 加载，缺失项用默认值填充，重载在同步屏障生效 |
| `@derived` | 配置字段 | 每次加载配置时由其他字段计算得出，随后只读共享 |
| `@permission(node, default:)` | `const` | 声明权限节点，默认权限为 `everyone` 或 `op` |
| `@save(per: Player \| Chunk \| Entity)` | 结构体 | 附加在对应对象上的持久化数据，存于世界目录旁的 Calcite 文件中（D36） |
| `@session(per: Player)` | 结构体 | 附加在在线玩家上的会话数据，永不存盘 |
| `@save var` | 全局字段 | 持久化的全局状态 |
| `@message` | 结构体 | 可在实例间发送的消息类型 |
| `@item(id)` | `const` | 基于原版物品与数据组件的自定义物品 |
| `@command(path, permission:)` | 函数 | 命令定义，路径与参数自动生成 Brigadier 命令树 |
| `@on(Event, priority:)` | 函数 | 事件处理器 |
| `@receive` | 函数 | 消息处理器，按消息类型分发 |
| `@every(ticks:)` | 全局函数 | 全局阶段的周期定时器 |

## 草案验证的结论 {#what-the-drafts-found}

以下是通过编写示例得出的设计结论，已定案的部分记录在 [`../../docs/decisions.md`](../../docs/decisions.md) 中。

1. **区域不保存插件状态（D42）。** 区域会动态分裂与合并（D22），若按区域保存状态，插件代码就不得不自行处理状态的拆分与合并。五个示例里没有一个需要区域状态：状态只需附着在玩家、区块和实体上（并随它们迁移）、存放在全局实例中，或作为配置的派生值只读共享。
2. **视图与句柄分离（D43）。** `Player`、`Region`、区块数据等活跃对象都是*视图*——不可存储、不可被闭包捕获、也不可发送的引用，仅在获得它的处理器调用期间有效，借此在编译期强制约束区域作用域。`PlayerRef` 等句柄（D24）则可自由存储与发送，但只能在目标所在的区域解析为视图。插件代码无需手动标注任何生命周期。
3. **延后执行的闭包只能捕获可发送的值。** 延迟任务或回调触发时，玩家可能已迁移至其他区域，因此回调会以全新视图重新传入玩家（`p.after(...) |p| { ... }`），而非捕获旧视图。编译器负责校验捕获列表。
4. **随机数与时间由宿主掌控（D44）。** 每个插件在每个区域及全局实例中各拥有独立的随机流，绝不触碰原版随机流，确保安装插件不会改变原版后续的随机结果。`server.now()` 在每刻开始时捕获一次墙钟时间并写入输入日志，确保回放结果一致（D21）。
5. **聊天过滤采用掩码机制（D45）。** 直接篡改签名聊天正文会破坏签名。过滤器使用原版自带的过滤掩码遮盖指定区间，客户端会将其显示为 `####`。宿主负责将 UTF-8 字节范围转换为协议所需的 UTF-16 偏移。
6. **消息具备明确的投递规则（D46、D50）。** 消息在目标下一次运行时处理：区域在数据包阶段发往 `global` 的消息会在同一刻稍后处理；全局实例发往区域的消息会在同一刻该区域的世界阶段处理；区域之间的消息则在下一刻处理。发往玩家的消息会自动追踪其所在区域，离线时默认丢弃，指定 `offline: keep` 则暂存至其下次上线。发往坐标的消息投递给投递时刻拥有该区块的区域；若区块未加载，发送方可选择 `load: true`（先加载再投递）或 `load: false`（待下次加载时投递）。
7. **事件对跨区域事实携带快照。** 僵尸可能死于来自另一区域的箭矢，因此 `EntityDeath` 携带的是击杀者的 `PlayerRef` 以及武器的快照副本，而非让处理器跨区域读取。
8. **传送是在同步屏障处结算的请求。** `p.teleport(location)` 与 `p.teleport_to(player_ref)` 会在需要时先加载目标区块再将玩家移交至目标区域或维度。`teleport_to` 取目标在同步屏障时刻的位置；失败结果通过玩家所在区域的回调通知。
9. **所有区域均可读取玩家目录。** 每刻开始时按固定顺序快照所有玩家的名称、句柄、所在世界与坐标。命令借此解析玩家参数，全局实例借此筛选玩家。
10. **粗粒度事件降低处理器开销。** `PlayerMoveBlock` 仅在玩家跨入新方块时触发。移动事件处理器在其他服务端中往往是插件卡顿的首要元凶。
11. **属性需要 Calx 提供代码生成机制。** 宿主 API 的几乎所有特性都依托属性（`@command`、`@save`、`@message` 等）。Calx 需要允许语言库定义在编译期生成代码的属性——与数据包代码生成（`P4.1`）所需机制相同——从而避免把宿主 API 硬编码进编译器。
12. **面向全局系统清单（`P0.4`）的原版一致性需求。** 实体选择器（`@a[distance=..10]`、`@p`）与玩家名参数必须能跨所有区域看到玩家，广播也必须在同一游戏刻内触达所有区域。

## Calx 语言需要具备的特性（面向 `CALX_SPEC.md` v0） {#what-calx-needs-for-calxspecmd-v0}

- 模块与导入、自由函数、命名参数与默认参数值
- 带字段默认值的结构体、单字段包装结构体、枚举，以及支持枚举与可选值模式的 `match`
- 为纯数据类型自动推导相等性、哈希与排序，使 `HomeName` 这类类型可直接作为映射键
- 允许类型为自身定义文本格式化方式，以便直接插值 `{config.mute_for}`
- 支持关联常量的接口（如 `Argument` 的 `parser`）与泛型容器（`List<T>`、`Map<K, V>`、`SortedMap`、`LinkedMap`）
- 可选值及 `if let`、`let ... else`、`??`、`map`/`or`，以及 `T?` 与 `T` 的直接比较
- 错误类型（`! E`、`fail`），便于命令直接携带提示消息失败返回
- 闭包、尾随闭包语法，以及针对延迟执行闭包的捕获检查
- 作为二等引用的视图类型，使插件代码无需书写生命周期标注
- 由编译器自动推导的“可发送”属性：纯数据与句柄可发送，视图与闭包不可发送
- 作为区域 Actor 模型的内置 `send` 语法，投递目标由语言库定义
- 由语言库定义的属性与编译期代码生成，以及支持编译期校验的自定义字符串前缀（如 `t"..."`）
- `let`/`var`、`+=`、`and`/`or`/`not`、`for ... in`，以及类似 `f64(x)` 的显式数值转换

## 宿主 API 需要具备的特性（面向 `HOST_API.md`） {#what-the-host-api-needs-for-hostapimd}

- **插件与配置：** 元数据、带默认值的 TOML 配置、同步屏障处重载、派生配置值
- **权限：** 权限节点、`everyone`/`op` 默认值、`has` 校验
- **数据：** 按玩家、区块与实体持久化的数据、按玩家会话数据、持久化全局状态，以及新增字段时不破坏旧存档
- **命令：** 字面量路径、带默认值的类型化参数、`Argument` 接口（客户端解析器、服务端解析、补全建议）、玩家与控制台发送者、错误提示消息、支持在线与离线玩家的 `PlayerRef` 参数
- **文本：** 标签字面量、点击与悬停事件、拼接与连接
- **玩家：** `send`、`name`、`ref`、`location`、`block_position`、`eye_position`、`has`、`heal`、`teleport`、`teleport_to`、`after`、`data`
- **任务：** 随玩家迁移且可取消的延迟任务，以及全局定时器
- **事件：** 带移动原因的 `PlayerMoveBlock`、`PlayerChat`（取消、掩码）、`EntityDeath`（类型、玩家击杀、武器快照、掉落物）、`ItemConsumed`、`ContainerOpen`，均支持优先级
- **物品：** 基于原版物品与数据组件的自定义物品、`is`、`stack`
- **世界：** 按高度图查询 `top_y`、`block`、`set_block`（可选是否掉落）、类型化 `block_entity`、`chunk_at`、`play_sound`、`particles`
- **战利品：** 容器的战利品表与种子设置，以及插件自带数据包
- **消息：** 发往玩家（离线丢弃或暂存）、发往 `global`、发往坐标（立即加载或等待加载）、`@receive` 处理器
- **服务端：** 玩家目录、`broadcast`（可按权限过滤）、`broadcast_sound`、`now`、`tick`
- **随机数：** `region.random()`、`global.random()`
- **注册表：** 由原版数据（第 2 阶段）生成的实体类型、物品、方块、附魔、音效、粒子与高度图的类型化常量

## 待定问题 {#open-questions}

- **跨游戏刻等待。** 传送请求流程目前分散在五个处理器中。如果支持跨刻 `await`，便能自上而下顺序书写；待第 7 阶段观察真实插件的使用频率后再决定。
- **区域缓存。** 如果真实插件确需按区域保存缓存，可增加一种允许宿主在区域分裂或合并时随时丢弃的缓存机制。五个示例均未用到。
- **无法投递的消息。** 发往已离线玩家的消息目前会静默丢弃，插件有时可能希望获知这一情况。
- **暂存消息与插件更新。** 为未加载区块或离线玩家暂存的消息可能会跨插件版本存活，因此消息类型需要与持久化数据相同的新增字段兼容规则。
- **重命名已保存字段。** 新增字段天然安全，但重命名字段需要一种机制指明其旧名称。
