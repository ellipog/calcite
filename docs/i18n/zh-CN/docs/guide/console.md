---
title: 控制台
description: Calcite 控制台的两种样式、状态栏仪表盘、支持的命令与日志文件。
---

# 控制台

Calcite 的控制台行为与原版兼容，因此依赖原版日志输出的托管面板和封装脚本都可以直接适配 Calcite。在交互式终端中，它还可以切换为 Calcite 专属样式。

## 两种样式 {#two-styles}

通过 `calcite.properties` 中的 `console-style` 选择样式：

- **`auto`**（默认）：在终端中使用 Calcite 专属外观；在文件、管道或托管面板（如通过 `P_SERVER_UUID` 识别的 Pterodactyl 或 Pelican）中输出与原版完全一致的日志行。Pterodactyl、Pelican、AMP、Crafty 等托管面板和封装程序都会读取 `Done (...)! For help` 这类日志行。
- **`calcite`** 或 **`vanilla`**：始终强制使用对应样式。

`logs/latest.log` 始终以原版格式记录日志。

`Done (...)! For help` 会在玩家可以加入时输出。如果安装了插件，则在插件完成准备之后输出。其中的时间从 `Preparing level` 开始计算，因此包含插件的准备时间。

Calcite 样式在服务端就绪时会显示启动信息卡片，取代原版从 `Starting minecraft server version` 到 `Done` 的一长串启动日志。此后的每条日志均由时间戳、事件符号与正文组成：`→` 表示玩家进入，`←` 表示玩家离开或被拒绝，`▲` 表示警告，`×` 表示错误。对运维没有新信息的日志（如 `Loading properties`）会被省略。设置环境变量 `NO_COLOR` 可关闭颜色输出同时保留排版。

## 状态栏仪表盘 {#the-dashboard}

设置 `console-dashboard=bottom` 或 `top` 可在终端底部或顶部固定一条每秒刷新一次的状态栏，日志则在其余区域正常滚动：

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** 为最近 100 个游戏刻的每秒刻数，**MSPT** 为平均每刻耗时（毫秒）。TPS 低于 19.5 时变为琥珀色、低于 15 时变红；MSPT 高于 40 时变为琥珀色、高于 50 时变红。
- **CPU** 为该进程在过去一秒内占全部处理器的比例，**RAM** 为当前内存占用及可用上限（物理机内存或容器内存限额）。
- **Players** 为当前在线人数，**chunks** 为玩家视距内加载的区块数，**up** 为已运行时长。
- 启用了插件时，还会显示插件数量及其每刻耗时（毫秒），达到 20 时变为琥珀色，达到 40 时变红。`pregen` 运行时，还会显示完成进度和每秒生成的区块数。

CPU 达到 80% 时变为琥珀色，达到 95% 时变红；RAM 达到可用上限的 80% 时变为琥珀色，达到 90% 时变红。终端太窄、一行放不下时，状态栏会占两行。

命令直接输入在状态栏旁的 `›` 后，支持常规 Shell 编辑快捷键：方向键、Home 与 End、Ctrl+左右按词移动，上下键翻阅历史命令，Ctrl+A、E、U、K 和 W 也与 Shell 中一样。按一次 Ctrl+C 优雅停止服务端，再按一次立即终止进程。

仅当终端提供窗口尺寸并支持原始输入模式时才会绘制状态栏；重定向至文件、管道或托管面板时不会启用，而是输出纯文本日志。

## 命令 {#commands}

控制台在游戏刻间隙处理命令，与原版一致，因此托管面板发出的 `stop` 可正常工作。原版独立服务端的所有命令均可用：命令树直接取自原版，参数解析、错误提示、执行反馈与返回值均与原版一致，并同时支持控制台以及按权限等级区分的玩家执行。未知命令返回原版提示。

Calcite 与原版存在差异的命令：

- **`locate`**：在拥有目标的维度内全局查找距离最近的结构、生物群系或兴趣点（POI），而原版会在找到第一个结果时即停止（见 [locate structure](../../../../../rig/differences/locate-nearest.md)、[locate biome](../../../../../rig/differences/locate-biome-nearest.md)、[locate poi](../../../../../rig/differences/locate-poi-anywhere.md)）。耗时较长的搜索会在完成后返回结果，不会卡住游戏刻。
- **`jfr`**：由于 Calcite 不运行在 JVM 上，表现与未启用 Flight Recorder 的 JVM 一致，执行会报错（见 [jfr](../../../../../rig/differences/no-flight-recorder.md)）。`perf` 与 `debug` 会记录 Calcite 自身支持的数据。
- **`test`**：支持运行函数测试和基于方块的测试，即原版的两种测试。其他类型的测试会按 Calcite 尚不支持的测试类型返回失败。
- **`version`**：最后多一行 Calcite 的构建信息：发布版本或标明为开发构建、提交和平台。

Calcite 额外提供的专用命令如下，列在原版命令之后。`gmc` 及同类简写、`flyspeed`、`dimension`、`language`、`tps`、`mspt` 和 `health` 需要 2 级权限，`profile` 需要 3 级，`diag`、`pregen`、`restart`、`update`、`upgrade`、`quarantine`、`agents`、`moment` 和 `plugin` 需要 4 级：

| 命令 | 说明 |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | `gamemode creative`、`survival`、`adventure`、`spectator` 的简写 |
| `tps` | 实时 TPS（5 秒、10 秒、1 分钟、5 分钟、15 分钟）、10 秒内的 MSPT、CPU 与内存占用 |
| `mspt` | 10 秒、1 分钟和 5 分钟内的每刻耗时（平均、p50、p95、p99、最大），以及耗时最多的阶段 |
| `health` | 服务端状态快照：TPS、MSPT、CPU、内存、各维度的数量统计、工作队列和卡顿尖峰 |
| `profile ...` | 内置性能分析器：`start`、`stop`、`status`、`cancel`、`spikes`、`entities`、`chunks`、`plugins`、`xray`、`monitor`（见[分析服务器卡顿](profiling.md)） |
| `diag [full]` | 将排查问题所需的信息写入一个文件：版本、机器、设置、游戏刻、最近的崩溃报告、日志末尾和一份性能分析（见[用于排查的文件](profiling.md#a-file-to-hand-over)） |
| `pregen ...` | 提前预生成指定区域的区块（见[如何预生成区块](../pregen.md)） |
| `restart`, `restart transfer`, `restart into <path>` | 重启服务端，并尽可能保持玩家连接。`restart into` 仅限控制台使用，设置了 `restart-into-from-rcon=true` 时 RCON 也可使用（见[热重启](../hosting.md#hot-restarts)） |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | 安装同一 Minecraft 版本的最新构建、检查是否有新构建，或退回上一个构建（见[更新与跨版本升级](configuration.md#updates-and-upgrades)） |
| `update channel [release\|nightly]` | 显示服务端跟随每夜构建还是稳定版，或进行切换 |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | 升级到更新的 Minecraft 版本，或列出有哪些更新的版本（见[更新与跨版本升级](configuration.md#updates-and-upgrades)） |
| `quarantine list`, `quarantine release <id>` | 列出导致过服务端崩溃、被隔离在世界之外的对象，或释放其中一项（见[崩溃报告与隔离机制](../hosting.md#the-crash-report-and-the-quarantine)） |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | 列出可以使用服务端的 AI 智能体，为智能体生成密钥，或撤销密钥（见 [AI 智能体](configuration.md#ai-agents)） |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | 列出、保存、返回或删除服务器的存档点（见[存档点](configuration.md#moments)） |
| `plugin ...` | 查找、安装、更新、删除和重载插件（见[安装插件](installing-plugins.md)） |
| `flyspeed [<speed>]` | 按原版飞行速度的倍数设置玩家飞行速度（最高 1,000 倍），用于测试。飞行时服务端对移动过快的判定阈值会同步放宽，避免高速飞行被拉回 |
| `dimension <dimension> [<player>]` | 将玩家传送至指定维度，用于测试 |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | 查看或切换 Calcite 命令与游戏内提示的语言（在控制台执行时同时切换控制台界面与 Calcite 服务端日志语言） |

为 Paper 制作的插件可以像在 Paper 上那样占用其中某个命令的名称，例如 `/health`。插件启动时日志会提示一次。此时 Calcite 自己的命令为 `/calcite:health`。该名称始终可用，因此请在脚本中使用它。

## 聊天栏中的显示 {#in-chat}

玩家执行 Calcite 的命令时，回复旁边会有一条彩色边线，便于看清回复从哪里开始、到哪里结束。颜色表示结果：

| 边线 | 含义 | 示例 |
| --- | --- | --- |
| 蓝色 | 回复、你更改的设置，或刚开始的操作 | `tps`、`flyspeed` 或插件商店的一页 |
| 绿色 | 已完成，或已没有需要做的事 | 备份已保存，或你已在使用最新构建 |
| 黄色 | 等待你操作，或结果与你要求的不同 | 等待重启的新构建或插件 |
| 红色 | 未能完成，并说明原因 | 下载失败 |

服务器正在检查或下载时，会在快捷栏上方提示。开始下载新构建或创建备份时，也会在聊天中提示。将鼠标指向插件名称或被截短的文字可查看其余内容，点击方括号中的文字（如 `[安装]`）可继续操作。控制台、RCON 和命令方块会以纯文本收到同样的回复。

## 日志 {#logs}

每条日志会同时输出到控制台和 `logs/latest.log`，格式遵循 Mojang 规范 `[12:04:31] [Server thread/INFO]: ...`。日志轮转策略与原版一致：每次启动以及每日首条日志产生时轮转为 `logs/<day>-<N>.log.gz`，每天最多保留七份。日志的写入、轮转与压缩均在服务端主线程之外执行，磁盘缓慢不会拖慢游戏刻。
