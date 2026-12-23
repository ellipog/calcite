---
title: 性能分析
description: 内置性能分析器、/tps、/mspt、/health、回放性能分析、calcitemc.com/profile，以及 Linux perf。
---

# 性能分析

Calcite 自带性能分析器、始终开启的卡顿尖峰记录器、实时性能命令，以及位于 [calcitemc.com/profile](https://calcitemc.com/zh/profile) 的网页查看器。它们可在 Linux、Windows 和 macOS 上使用，不需要额外权限，也不需要 Shell 访问权限。

## 实时命令 {#live-commands}

| 命令 | 等级 | 显示内容 |
| --- | --- | --- |
| `/tps` | 2（游戏管理员） | 滚动 TPS（5 秒、10 秒、1 分钟、5 分钟、15 分钟），10 秒内 MSPT 的中位数、p95 和最大值，进程的 CPU 与内存占用；加载了插件时还有插件的每刻耗时 |
| `/mspt` | 2（游戏管理员） | 10 秒、1 分钟和 5 分钟内的每刻耗时（平均、p50、p95、p99、最大），耗时最多的阶段，插件在每刻中的占比，最慢的三个插件；启用反矿透时还有反矿透的占比 |
| `/health` | 2（游戏管理员） | 完整状态：TPS、MSPT、CPU、内存、已加载和正在运算的区块、实体、方块实体、工作队列、最近的卡顿尖峰，以及插件的加载数、停用数、每刻耗时、故障数和堆；启用反矿透时还有它的层、在主线程内外的每刻耗时和内存占用 |
| `/profile ...` | 3（管理员） | 内置性能分析器和卡顿尖峰查看工具 |

## 内置性能分析器 {#built-in-profiler}

在聊天栏或控制台中开始录制：

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

`start` 可以带一个时长，例如 `30s` 或 `2m`，到时录制会自动停止；还可以带 `--share` 或 `--local`，`stop` 可以覆盖这一选择。不带时长时，录制会一直运行到执行 `/profile stop`。无论 `start` 时如何指定，`/profile stop --private` 都会上传但不分享。

录制期间，Calcite 会按维度测量游戏刻的每个阶段（刻与刻之间、计划任务、数据包函数、方块刻与流体刻、区块运算的各子阶段、方块事件、实体、方块实体、网络和存盘），以及每种参与运算的实体、每种参与运算的方块实体、按区块统计的热点、数据包函数、每个插件各处理器的耗时，以及反矿透各部分的耗时。

Calcite 还会测量填满游戏刻其余时间的步骤，例如轮到各插件运行的时间和与 Mojang 服务的校验，以及各阶段中耗时最长的步骤，例如存盘和发送区块。在 Linux 上，报告还包含每个游戏刻中刻线程运行了多久、等待处理器多久，以及服务器用尽 CPU 配额的次数（如果设有配额）。如果一个缓慢的游戏刻大部分时间都在等待，说明机器的 CPU 不足，或者服务器已用尽配额；如果既没有运行也没有等待，说明它被磁盘或其他线程拖住了，或者虚拟服务器的宿主机占用了这段时间。报告还包含宿主机最多可能从这样的游戏刻中占用多少时间。对于每个缓慢的游戏刻，只要读数足以判断，查看器就会标出原因，并列出该刻中耗时最长的步骤。录制期间，这些测量会让每个游戏刻增加约 0.01 毫秒，设有 CPU 配额时约 0.03 毫秒。

停止后：

- 完整报告保存在本地的 `debug/profiling/calcite-<timestamp>.calcite-profile.json`。
- 除非使用了 `--local`，或在 `calcite.properties` 中设置了 `profile-upload=false`，否则 Calcite 会在后台（绝不阻塞游戏刻）将 gzip 压缩后的副本上传到 `profile-url`（默认 `https://calcitemc.com`），并输出一个可点击的链接。
- 上传的报告默认是**临时**的：在链接有效期间（最长 2 小时），任何知道这个随机 URL 的人都可以查看；最先打开它的浏览器标签页拥有该会话，关闭 15 秒后报告即被删除。无人打开的链接会在 15 分钟后删除。在查看器中点击 **Share for 24h**（或执行 `/profile stop --share`），可以生成一个任何人都能查看、有效期 24 小时的链接。
- 报告绝不包含玩家名称、UUID 或 IP 地址，但会包含繁忙区块的坐标、维度 ID、数据包函数 ID、操作系统、CPU 与内存数量，以及服务端的提交。
- 报告还会说明服务器的运行条件：构建信息（提交、分支以及是否有本地改动）、处理器名称、是否检测到在容器中运行、各线程池的线程数，以及影响速度的设置和游戏规则。含有自由文本、路径、地址或端口的设置绝不会包含在内，世界名称也不会。原版数据包会列出名称，其他数据包只计数量。

`/profile` 的其他子命令：

| 子命令 | 作用 |
| --- | --- |
| `/profile status` | 显示已录制的时长和游戏刻数 |
| `/profile cancel` | 放弃正在进行的录制，不保存也不上传 |
| `/profile spikes` | 列出始终开启的飞行记录器最近自动捕获的卡顿尖峰（耗时达到或超过 `profile-spike-ms` 的游戏刻，默认 50 ms） |
| `/profile entities` | 按类型和维度实时统计实体和活动方块实体的数量 |
| `/profile chunks` | 列出最密集的已加载区块，附可点击的 `/tp` 坐标 |
| `/profile plugins` | 每个插件的每刻耗时、调用次数、平均和最长的一次调用、超出预算次数、故障次数、堆，以及最耗时的处理器；性能分析录制期间则显示自录制开始以来的数据 |
| `/profile xray` | 反矿透各部分的耗时及其运行位置、统计的内容和内存占用；性能分析录制期间自录制开始算起，否则自服务端启动算起 |
| `/profile monitor [ms\|stop]` | 将耗时超过 `ms`（默认 50）的游戏刻持续输出到聊天栏或控制台（每秒最多一次） |

原版的 `/perf start|stop` 使用同一个性能分析器，会在 `debug/profiling/*.zip` 内写入 `server/profiling.txt` 和 `server/profile.json`，其中包含完整的分层耗时明细（该压缩包可直接拖到 `calcitemc.com/profile`）。

## 插件 {#plugins}

无论是否正在录制性能分析，每一次插件调用都会计时。插件的耗时只算它自己的部分：它的处理器调用另一个插件的服务时，服务的耗时记在提供服务的插件名下，而不是调用方。这一点与 `plugin-tick-budget-ms` 不同：预算会把调用方等待服务的时间也算给调用方，因为调用是由它发起的。世界生成等工作线程阶段不在游戏刻内运行，单独统计。

每个插件按处理器（`on_load`、`command`、`task`、各个事件等）分别记录调用次数、耗时、最长的一次调用、超出预算次数和故障次数。每刻耗时是约最近一分钟的移动平均值。

插件的堆（`/health`、`/profile plugins`、性能分析报告和 `calcite:plugins` 都会显示）是它同时占用过的最大内存。原生插件的堆在每次调用返回时清空，因此这是自插件加载以来任意一次调用占用的最大值，世界生成阶段的临时堆也算在内。WASM 插件的内存只增不减，因此它的大小就是同样的量。`/health` 显示的是各插件堆的总和，因此可能大于它们在同一时刻实际占用的内存。

- 如果某个游戏刻中有插件耗时，卡顿峰值记录和 `/profile monitor` 的输出会指出该刻耗时最多的插件及其最慢的处理器。
- 性能分析报告包含 `plugins` 列表，记录录制期间每个插件的数据（包括工作线程阶段的耗时、超出预算次数和故障次数），以及每个游戏刻和每次峰值中插件的耗时。摘要中的 `plugin_ns` 是游戏刻内的插件耗时，`plugin_between_ns` 是游戏刻之间的耗时（例如玩家数据包触发的事件），两者之和等于各插件数据的耗时。
- [热重载](../plugins/reloading.md)会保留插件的数据，其耗时跨两个版本累计；`on_reload` 单独记录为一个处理器。
- 控制台状态栏显示已启用的插件数量及其每刻耗时。
- 启用 `enable-query` 时，完整查询会像 Bukkit 一样列出已启用的插件及其版本；在 `calcite.properties` 中设置 `query-plugins=false` 则与原版一样不列出任何插件。
- 管理服务器支持 `calcite:plugins` 方法，以 JSON 返回每个插件的数据（包括工作线程阶段）及其注册的管理 RPC 方法。`rpc.discover` 不会列出它，因此其文档与原版保持一致。

## 反矿透 {#anti-xray}

反矿透开启时，无论是否在进行性能采样，它的耗时都会一直分成十个部分统计。每个部分运行在三处之一，其中只有一处会拖慢服务器：

| 运行位置 | 部分 | 会拖慢游戏刻吗？ |
| --- | --- | --- |
| 主线程 | `rays`（取回视线检测的结果并告知变化）、`sight`（玩家看到时显示隐藏方块）、`far`（显示远处区段）、`keep`（保留显示数据包）、`block_changes`（向视线检测通知方块变化）、`repair`（发送方块变化露出的隐藏方块，以及结束的假矿） | 会。这部分时间在游戏刻之内，大多在网络和区块阶段 |
| 射线线程 | `watch`（视线检测的射线）、`reach`（远处区段） | 不会，它们与游戏刻并行运行 |
| 区块写入线程 | `writer`（写入区块数据包时隐藏方块）、`decoys`（其中的假矿石） | 不会，它们与游戏刻并行运行，用的是写入所有区块数据包的同一批线程 |

- `/mspt` 显示反矿透在 10 秒、1 分钟和 5 分钟内占主线程工作的比例，以及它在射线线程和区块写入线程上每刻的耗时。
- `/health` 显示开启的层、最近一分钟在各处每刻的耗时，以及当前占用的内存，并附有执行 `/profile xray` 的按钮。
- 当反矿透占某一刻的十分之一或更多时，卡顿记录和 `/profile monitor` 的行会写出反矿透及其最慢的部分。
- 性能分析报告有 `hide_ores` 部分：模式和开启的层；主线程上的总耗时、每刻耗时、占游戏刻工作的比例和最慢一刻；射线线程和区块写入线程上的耗时；每个部分的耗时、刻数和最长一次；采样期间的计数；以及当前内存和服务器启动以来的最高值。摘要中有 `xray_ns`、`xray_share` 和 `xray_off_tick_ns`，每一刻有 `xray_ns`，每次卡顿有 `xray_ns`、`xray_part` 和 `xray_part_ns`。调用树把发送区块时运行的部分放在网络阶段的该步骤 `send_chunks` 下的 `hide_ores` 中。
- 统计的内容：隐藏了方块的区块、以其他方块发送的方块，以及随之发送的假矿石；视线检测的步数、尝试的视线、被时间预算截断的步数，以及远处区段的扫描次数；显示和重新隐藏的方块、整段显示的区段、发送的方块实体及其字节数；晚一刻显示的变化；以及回应客户端询问被隐藏方块的次数和其中被限制的次数。
- 内存：视线检测的监视和远处区段、射线读取的地形、各维度的显示缓存及其保留的区块数据包，以及各自的最高值，还有区块隐藏后玩家又被显示的方块数。
- 反矿透关闭时，以上都不统计也不显示，性能分析报告中也没有 `hide_ores` 部分。
- 没有任何一行写出玩家。计数和耗时都是总计。

## 回放性能分析与 A/B 对比 {#replay-profiling-and-ab-diffs}

Calcite 的确定性回放模式可以配合内置性能分析器运行：

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

将 `before.calcite-profile.json` 拖到 `calcitemc.com/profile`，再点击 **Compare file** 选择 `after.calcite-profile.json`，即可查看相同输入下各阶段和各类实体的精确差异。

## 过载警告说明 {#overload-warnings}

与原版一致，当游戏刻循环落后超过 `1 s + 20 * step`（20 TPS 下为 2 秒），且距上次警告已经过至少 `10 s + 100 * step` 的游戏时间（20 TPS 下为 15 秒，即 300 刻）时，Calcite 会输出过载警告。`logs/latest.log` 与 `console-style=vanilla` 始终保留原版逐字一致的 `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind` 行。

由于存在这 300 刻的节流窗口，持续高负载时报告的是整个窗口内累计的积压时间，而非单次卡顿：例如平均每刻耗时 85 ms 时，300 刻的实际墙钟时间约 25.5 秒，而游戏时间推进了 15 秒，因此大约每 25 秒会报告一次约 10500 ms（约 210 刻）的积压。在 `console-style=calcite` 下，控制台会直接显示统计窗口与平均每刻耗时（例如 `过去 25 秒累计落后 10500 ms（平均 85 ms/刻），跳过 210 个游戏刻`）。可通过 `/mspt` 或 `/profile spikes` 区分持续过载与单次卡顿。

警告还会说明时间花在了哪里：服务端落后期间最耗时的游戏刻部分及其占比、最长的一刻、已加载的区块数以及服务端占用的内存。最耗时的部分和最长的一刻最多取自最近 600 刻。在 `logs/latest.log` 和 `console-style=vanilla` 下，这是紧跟在原版那一行之后的单独一行，例如 `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`。在 `console-style=calcite` 下，它位于同一行的末尾。`The delay came between two ticks` 表示大部分延迟发生在没有游戏刻运行的时候，例如机器被暂停。

## 使用 Linux `perf` 进行原生 CPU 性能分析 {#native-cpu-profiling-with-linux-perf}

Linux 每夜构建默认保留每个函数的帧指针（frame pointer），使 `perf record -g` 能追溯每次采样的完整调用栈；同时未剥离符号表，因此可以直接显示函数名。保留帧指针没有可测量的性能损耗：对同一段录制会话进行六次回放，开启帧指针耗时 8.7 至 10.4 秒，关闭帧指针耗时 9.2 至 10.6 秒。

### 服务端主线程 {#the-server-thread}

游戏刻运行在进程的主线程上，其线程 ID 与进程 ID 相同。以下命令以每秒 499 次的频率对其采样 15 秒：

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

将 `-t` 换为 `-p` 可同时采样所有线程，包括区块生成工作线程与网络线程。采样期间可在控制台运行 `tick query` 或 `tps`。

查看采样结果：

| 命令 | 显示内容 |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | 每个函数及其子调用合计的采样占比 |
| `perf report -i calcite.data --no-children --sort symbol -g none` | 每个函数自身代码的采样占比 |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | 调用到 `NAME` 的完整调用栈 |

函数符号名由所属模块路径与函数名以 `__` 拼接而成，例如 `server_level__Level__structure_starts_at` 对应 `src/server/level.calx` 中的 `Level.structure_starts_at`。

### 不要使用 `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` 每次采样最多仅拷贝 64 KB 栈空间并据此展开调用栈。而每个游戏刻经过的部分函数栈帧超过此大小（如 `Network.tick_level` 占 150 KB），会导致调用栈在采样点上方一两帧处截断。请使用 `-g` 通过帧指针展开调用栈。

### 在 Docker 中分析 {#in-docker}

在容器内运行 perf 需要启动容器时添加 `--cap-add PERFMON`。也可以直接在宿主机上使用 perf，通过宿主机视角看到的进程 ID 对容器内的服务端采样。

### 自行构建 {#your-own-build}

从源码构建时设置 `CALX_PROFILE=1` 即可保留帧指针：

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows 构建不需要此选项：Windows 上的性能分析器会直接使用所有 x64 程序自带的栈展开表。
