---
title: 从原版或 Paper 迁移
description: 把 Minecraft 世界从原版或 Paper 服务器迁移过来，也可以迁回去。查看用什么代替 Paper 的插件，以及 Calcite 如何与原版对照检查。
---

# 从原版或 Paper 迁移

Calcite 读写原版的世界格式，包括区域文件、`level.dat`、玩家数据及其他文件。因此世界可以从原版或 Paper 服务器迁移到 Calcite，也可以再迁回去。

## 迁移世界 {#moving-a-world}

### 迁移到 Calcite {#to-calcite}

1. 停止旧服务端，把它的整个文件夹复制到安全的地方。
2. 在新文件夹中[安装 Calcite](start.md)，启动一次，然后停止。
3. 删除 Calcite 文件夹中新生成的世界 `world`，把旧世界复制到原处。如果旧世界的文件夹是其他名称，请在 `server.properties` 中把 `level-name` 设为该名称。
4. 如需保留设置和玩家名单，请同时复制 `server.properties`、`ops.json`、`whitelist.json`、`banned-players.json` 和 `banned-ips.json`。
5. 启动 Calcite。

如果你在 Linux 上以 root 身份安装，或使用 Docker，复制进去的文件必须属于运行服务端的用户：安装程序使用 `calcite`，[Docker 镜像](docker.md#data)使用 uid 1000。

从 Paper 迁移时：

- Bukkit、Spigot 和 Paper 的插件不能在 Calcite 上运行，Calcite 也不读取它们的数据或 Paper 自己的设置。请看[可以用什么代替](#plugins-to-use-instead-of-papers)。
- 插件保存在玩家、生物等实体、区块以及箱子和告示牌等方块上的数据，仍会随它们一起保存，也就是 Paper 的 `BukkitValues`、`ChunkBukkitValues` 和 `PublicBukkitValues`。[从 Java 转换来的插件](configuration.md#plugins-converted-from-java)会读取这些数据。它们的更改保存在 `plugins-data/bukkit/` 中，方块的更改则保存在世界中。世界迁回 Paper 后，那里的插件看到的是 Paper 最后保存的内容。
- Paper 26.4.1 的世界可以直接打开。Paper 将种子、游戏规则、天气、时间、流浪商人和计划函数保存在每个维度各自的文件夹中，Calcite 对整个世界使用主世界的那一份。Paper 的文件保持原样。
- [从 Java 转换来的插件](configuration.md#plugins-converted-from-java)仍能找到它为每个世界保存的数据，例如家的位置。每个世界的 UUID 取自维度文件夹中 Paper 的 `data/paper/metadata.dat`，所以请把这个文件也一起复制。
- 26.1 之前的 Paper 把下界和末地存放在世界文件夹之外。请在 Calcite 首次打开该世界之前，把 `world_nether/DIM-1` 和 `world_the_end/DIM1` 复制到世界文件夹中，名称仍为 `DIM-1` 和 `DIM1`。没有它们，Calcite 会生成新的下界和末地。
- 如果 Calcite 已经打开过这样的世界，而且还没有人进过它新生成的下界和末地，请先停止服务器，再把 `region`、`entities` 和 `poi` 文件夹（有哪些就复制哪些）从 `world_nether/DIM-1` 复制到 `world/dimensions/minecraft/the_nether`，从 `world_the_end/DIM1` 复制到 `world/dimensions/minecraft/the_end`。这种方式不会带上强制加载的区块和世界边界。

### 迁回原版或 Paper {#back-to-vanilla-or-paper}

1. 用 `stop` 停止 Calcite。如果它崩溃过，请先重新启动再停止，因为崩溃前最后片刻的内容会在启动时写回世界。
2. 把它的整个文件夹复制到安全的地方。
3. 把世界文件夹复制到另一个服务端，替换那里的世界。该服务端的 Minecraft 版本必须与 Calcite 相同或更新。

由 Calcite 插件添加的方块在那里会消失。

原本来自 Paper 26.4.1 的世界回到 Paper 后，会沿用 Paper 上次保存的游戏规则、时间、天气和计划执行的函数。在 Calcite 中对这些内容的更改不会带过去。

### 旧版本的世界 {#older-worlds}

Calcite 会像原版一样升级旧版本的世界，使用原版自 1.9 起的各项数据修复；与原版一样，更早的世界按 1.9 的世界读取。仍为 McRegion 格式（1.2 之前）的世界无法打开。世界升级后，就不能再用旧版本打开。

## 代替 Paper 插件的插件 {#plugins-to-use-instead-of-papers}

Bukkit、Spigot 和 Paper 的插件不能在 Calcite 上运行。表中的插件可以完成同样的工作，或其中一部分。用 `/plugin install` 加上表中的名称安装，然后运行 `/restart`（[安装插件](installing-plugins.md)）。

| Paper 上 | Calcite 上 | 作用 |
| --- | --- | --- |
| Chunky | 内置：[`/pregen`](../pregen.md) | 在玩家到达之前生成区块，子命令与 Chunky 相同 |
| spark | 内置：[`/profile`](profiling.md) | 显示服务器卡顿时时间花在哪里 |
| Paper 的反矿透、Orebfuscator | 内置：[`hide-ores`](configuration.md#anti-xray) | 在玩家能看到之前，对其隐藏矿石和箱子 |
| EssentialsX | [`calcentials`](https://calcitemc.com/zh/plugins/calcentials) | 家、传送点、出生点、`/back`、传送请求、邮件、货币、礼包、监狱、禁言和 AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/zh/plugins/luxperms) | 在游戏内或网页编辑器中管理等级、权限、前缀和后缀。可导入 LuckPerms 的导出文件。需要 Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/zh/plugins/caledit) | 选区、放置、替换、复制、粘贴和撤销，带有笔刷，并支持 WorldEdit 的 `.schem` 文件。命令只有一个斜杠：`/set`，而不是 `//set` |
| ViaVersion、ViaBackwards | [`refract`](https://calcitemc.com/zh/plugins/refract) | 让使用 Java 版 1.8 及更新版本的玩家加入 |
| Geyser、Floodgate | [`bedrock`](https://calcitemc.com/zh/plugins/bedrock)、[`bedrock_identity`](https://calcitemc.com/zh/plugins/bedrock_identity) | 让基岩版玩家加入。服务器需要 Java 21，并运行在 x86-64 处理器的 Windows 或 Linux 上。它还是预览版，并且需要在 `calcite.properties` 中设置 `hot-restart=false` |
| dynmap、BlueMap、squaremap | [`atlas`](https://calcitemc.com/zh/plugins/atlas) | 显示玩家位置的世界地图，在服务器所在电脑的浏览器中打开 |
| dynmap、BlueMap、squaremap | [`sunstone`](https://calcitemc.com/zh/plugins/sunstone) | 浏览器中的 3D 地图，地址与玩家加入服务器的地址相同。需要 Calcite 1.2 |
| AuctionHouse、QuickShop | [`mercato`](https://calcitemc.com/zh/plugins/mercato) | 拍卖、箱子商店和玩家之间的交易 |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/zh/plugins/placeholderapi) | 为 Calcite 的插件提供 `%player_name%` 之类的占位符。为 Paper 制作的扩展不能使用 |
| SkinsRestorer | [`calskins`](https://calcitemc.com/zh/plugins/calskins) | 更改玩家的皮肤 |
| 把死亡玩家的物品放进坟墓的插件 | [`universal_graves`](https://calcitemc.com/zh/plugins/universal_graves) | 在玩家死亡处用坟墓保存物品和经验 |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/zh/plugins/chunkclaim) | 让玩家认领区块，使其他人不能在那里建造。仅限 Windows |
| DecentHolograms、FancyHolograms | [`fancyholograms`](https://calcitemc.com/zh/plugins/fancyholograms) | 悬浮的文字、物品和方块。仅限 Windows |
| Citizens、FancyNpcs | [`fancynpcs`](https://calcitemc.com/zh/plugins/fancynpcs) | 站在世界中的角色，被点击时执行命令。仅限 Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/zh/plugins/invseeplusplus) | 打开其他玩家的物品栏和末影箱。仅限 Windows |
| TAB、MiniMOTD | [`tabmotd`](https://calcitemc.com/zh/plugins/tabmotd) | 玩家列表上方和下方的文字，以及服务器列表中的服务器文字。仅限 Windows |

商店中没有用于受保护区域（如 WorldGuard）、可回滚的方块变更记录（CoreProtect）或更多世界（Multiverse）的插件。

[Minecraft 服务端](https://calcitemc.com/zh/minecraft-server-software)比较了 Calcite 与 Paper 及其他服务端。

## 验证方式 {#how-its-checked}

凡是玩家、刷怪场/农场或数据包能感知之处，Calcite 都实现了与原版服务端逐位一致的完整原版一致性。唯一的例外是下文的[刻意保留的差异](#deliberate-differences)，例如原版自身的漏洞与可被利用的缺陷，Calcite 会将其修复并登记在案。

对照测试框架（oracle rig）会将相同的输入分别送入原版服务端代码与 Calcite，并对结果进行逐位比对：浮点数按原始比特位比较，丝毫误差即判失败。原版结果经一次录制后将其哈希值提交入库，此后每次代码改动都会与这些基准比对。测试框架覆盖的范围包括：

- **世界生成。** 主世界、下界与末地在测试种子网格上全部通过世界生成测试套件，逐方块一致。加载 Terralith 与 Terratonic 时，抽样的 264 个区块中每一个都符合原版应有结果；存在差异的方块仅源于区块装饰顺序的不确定性，这在原版自身也是不固定的。
- **光照。** 在所有测试场景下，每个方块的光照等级（0 至 15）均与原版一致。
- **模拟与玩法。** 超过一千场协议机器人会话在原版服务端与 Calcite 上同步运行生存玩法、红石、流体、生物与 AI、战斗、合成、交易、附魔、袭击、Boss、进度、命令和数据包，逐一比对每一个数据包、实体轨迹和随机数抽取。
- **网络协议。** 登录、配置与游玩阶段均与原版逐数据包一致，Mojang 官方客户端可正常加入、行走、聊天并在维度间穿梭。
- **存档。** 由原版创建、经 Calcite 加载并保存的世界，可重新被原版正常读取。
- **确定性回放。** 多线程下录制的会话在单线程下回放，产出完全一致的数据包与日志行。

测试框架的原理与运行方法见 [rig README](../../../../../rig/README.md)。

## 数据包 {#data-packs}

世界目录 `datapacks` 中的数据包会按原版规则加载（含 overlays 与 filters），Terralith、Terratonic 等世界生成数据包的效果与原版一致。原版自身的数据取自 Mojang 客户端 jar（从本机已安装的游戏读取，或首次启动时自动下载）；Calcite 本身不包含任何 Mojang 代码或资源。

## 刻意保留的差异 {#deliberate-differences}

Calcite 实现了完整的原版一致性。有意保留的差异都列在下面的清单里。其中大多与安全、崩溃、存档、日志和服务端所在的系统有关，没有一项会改变红石、战斗或生物 AI。清单之外的任何差异都是缺陷，欢迎[反馈](https://github.com/ellipog/calcite/issues/new?template=parity.yml)。

### 会影响游戏内容的差异 {#what-changes-in-the-game}

下面这些可能会改变游戏本身：

| 差异 | 默认 | 恢复原版行为 |
| --- | --- | --- |
| 玩家相距较远时，生物自然生成、随机刻（例如作物生长）、降雨和降雪会在多个线程上运行。规则与原版相同，但随机结果不同，而且每个区域在一刻内各自计算生物上限，因此生物数量可能超出上限。参见[生物生成](../../../../../rig/differences/split-natural-spawning.md)、[随机刻](../../../../../rig/differences/split-random-ticks.md)和[拥挤区域](../../../../../rig/differences/split-hot-regions.md) | 有 3 个或更多处理器时开启 | `parallel-regions=false` |
| 区块[加载和发送得更快](../../../../../rig/differences/chunk-sending.md)，因此某个区块可能更早或更晚开始运算 | 开启 | `player-chunk-loads=4`、`chunk-send-cap=64`、`chunk-send-boost=1` 和 `chunk-send-batches=1` |
| `/locate` 能在任意距离以及其他维度找到最近的[结构](../../../../../rig/differences/locate-nearest.md)、[生物群系](../../../../../rig/differences/locate-biome-nearest.md)或[兴趣点](../../../../../rig/differences/locate-poi-anywhere.md)。末影之眼和海豚的搜索方式与原版相同 | 开启 | 无对应设置 |
| 打开着箱子的玩家被传送走后，箱盖[不会停在错误的状态](../../../../../rig/differences/container-viewers.md) | 开启 | 无对应设置 |
| 高速移动的玩家（例如使用激流）在卡顿后一次性送达多个移动时，[不会被拉回](../../../../../rig/differences/moves-after-hitch.md)，日志中关于移动过快的记录也更少 | 开启 | `late-move-ticks=0` 按原版方式检查移动 |
| 由插件放行的 1.12.2 及更早版本的玩家，在加载资源包时，被断开之前[有更长的响应时间](../../../../../rig/differences/resource-pack-load-seconds.md) | 开启 | `resource-pack-load-seconds=0` |
| 大量 TNT 同时爆炸时，[可以分散到多个刻中处理](../../../../../rig/differences/tnt-max-tick-time.md) | 关闭 | 默认值 `tnt-max-tick-time=0` |
| 矿车和船成堆时，[可以减少相互推挤的数量](../../../../../rig/differences/vehicle-crowd-limit.md) | 关闭 | 默认值 `vehicle-crowd-limit=0` |
| 大量方块同时下落时，[可以依次等待](../../../../../rig/differences/falling-block-limit.md) | 关闭 | 默认值 `falling-block-limit=0` |
| 强制安全聊天时，通过插件加入的 1.19.2 及更早版本玩家[可以不签名就聊天](../../../../../rig/differences/unsigned-chat-for-older-versions.md) | 关闭 | 默认值 `unsigned-chat-for-older-versions=false` |

这些设置位于 `calcite.properties`，修改后请重启服务器。相邻区块的树木、矿石或结构重叠时，方块[也可能不同](../../../../../rig/differences/chunk-generation-pipeline.md)，种子相同的两个原版服务器之间也会有类似差异。

### 完整清单 {#the-whole-list}

Calcite 每一处有意偏离原版的行为都会连同其对应的测试用例一起登记在案，确保修复不会掩盖真正的回归问题，也不会把缺陷误当成修复。每条差异均按类型归类：修复原版漏洞（`bug`）、封堵可利用缺陷（`exploit`）、Calcite 比原版多做的事（`feature`）、Calcite 表明自身身份（`identity`）、玩家察觉不到但测试框架能察觉的捷径（`performance`），或原版依赖 JVM/系统环境的行为（`platform`）。

<!-- differences -->

完整差异清单及各自对应的测试用例见 [`rig/differences/`](../../../../../rig/differences/README.md)。
