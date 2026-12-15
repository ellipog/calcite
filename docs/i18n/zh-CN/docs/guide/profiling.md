---
title: 性能分析
description: 在 Linux 上使用 perf 分析 Calcite 服务端性能，以及构建保留帧指针的二进制文件。
---

# 性能分析

Linux 每夜构建默认保留每个函数的帧指针（frame pointer），使 `perf record -g` 能追溯每次采样的完整调用栈；同时未剥离符号表，因此可以直接显示函数名。保留帧指针几乎没有可测量的性能损耗：对同一段录制会话进行六次回放，开启帧指针耗时 8.7 至 10.4 秒，关闭帧指针耗时 9.2 至 10.6 秒。

## 服务端主线程 {#the-server-thread}

游戏刻运行在进程的主线程上，其线程 ID 与进程 ID 相同。以下命令以每秒 499 次的频率对其采样 15 秒：

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

将 `-t` 换为 `-p` 可同时采样所有线程，包括区块生成工作线程与网络线程。采样期间可在控制台运行 `tick query` 以查看当时的每刻耗时（毫秒）。

查看采样结果：

| 命令 | 显示内容 |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | 每个函数及其子调用合计的采样占比 |
| `perf report -i calcite.data --no-children --sort symbol -g none` | 每个函数自身代码的采样占比 |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | 调用到 `NAME` 的完整调用栈 |

函数符号名由所属模块路径与函数名以 `__` 拼接而成，例如 `server_level__Level__structure_starts_at` 对应 `src/server/level.calx` 中的 `Level.structure_starts_at`。

## 不要使用 `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` 每次采样最多仅拷贝 64 KB 栈空间并据此展开调用栈。而每个游戏刻经过的部分函数栈帧超过此大小（如 `Network.tick_level` 占 150 KB），会导致调用栈在采样点上方一两帧处截断。请使用 `-g` 通过帧指针展开调用栈。

## 在 Docker 中分析 {#in-docker}

在容器内运行 perf 需要启动容器时添加 `--cap-add PERFMON`。也可以直接在宿主机上使用 perf，通过宿主机视角看到的进程 ID 对容器内的服务端采样。

## 自行构建 {#your-own-build}

从源码构建时设置 `CALX_PROFILE=1` 即可保留帧指针：

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows 构建不需要此选项：Windows 上的性能分析器会直接使用所有 x64 程序自带的栈展开表。

## 插件 {#plugins}

无论是否正在录制性能分析，每一次插件调用都会计时。插件的耗时只算它自己的部分：它的处理器调用另一个插件的服务时，服务的耗时记在提供服务的插件名下，而不是调用方。这一点与 `plugin-tick-budget-ms` 不同：预算会把调用方等待服务的时间也算给调用方。世界生成等工作线程阶段不在游戏刻内运行，单独统计。

每个插件按处理器（`on_load`、`command`、`task`、各个事件等）分别记录调用次数、耗时、最长的一次调用、超出预算次数和故障次数。每刻耗时是约最近一分钟的移动平均值。

插件的堆（`/health`、`/profile plugins`、性能分析报告和 `calcite:plugins` 都会显示）是它同时占用过的最大内存。原生插件的堆在每次调用返回时清空，因此这是自插件加载以来任意一次调用占用的最大值，世界生成阶段的临时堆也算在内。WASM 插件的内存只增不减，因此它的大小就是同样的量。`/health` 显示的是各插件堆的总和，因此可能大于它们在同一时刻实际占用的内存。

- 加载了插件时，`/tps`、`/mspt` 和 `/health` 会显示插件的每刻耗时；`/profile plugins` 列出每个插件的数据以及最耗时的处理器，性能分析录制期间则显示自录制开始以来的数据。
- 如果某个游戏刻中有插件耗时，卡顿峰值记录和 `/profile monitor` 的输出会指出该刻耗时最多的插件及其最慢的处理器。
- 性能分析报告包含 `plugins` 列表，记录录制期间每个插件的数据（包括工作线程阶段的耗时、超出预算次数和故障次数），以及每个游戏刻和每次峰值中插件的耗时。摘要中的 `plugin_ns` 是游戏刻内的插件耗时，`plugin_between_ns` 是游戏刻之间的耗时（例如玩家数据包触发的事件），两者之和等于各插件数据的耗时。
- [热重载](../plugins/reloading.md)会保留插件的数据，其耗时跨两个版本累计；`on_reload` 单独记录为一个处理器。
- 控制台状态栏显示已启用的插件数量及其每刻耗时。
- 启用 `enable-query` 时，完整查询会像 Bukkit 一样列出已启用的插件及其版本；在 `calcite.properties` 中设置 `query-plugins=false` 则与原版一样不列出任何插件。
- 管理服务器支持 `calcite:plugins` 方法，以 JSON 返回每个插件的数据（包括工作线程阶段）及其注册的管理 RPC 方法。`rpc.discover` 不会列出它，因此其文档与原版保持一致。

## 过载警告说明 {#overload-warnings}

与原版一致，当游戏刻循环落后超过 `1 s + 20 * step`（20 TPS 下为 2 秒），且距上次警告已经过至少 `10 s + 100 * step` 的游戏时间（20 TPS 下为 15 秒，即 300 刻）时，Calcite 会输出过载警告。`logs/latest.log` 与 `console-style=vanilla` 始终保留原版逐字一致的 `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind` 行。

由于存在这 300 刻的节流窗口，持续高负载时报告的是整个窗口内累计的积压时间，而非单次卡顿：例如平均每刻耗时 85 ms 时，300 刻的实际墙钟时间约 25.5 秒，而游戏时间推进了 15 秒，因此大约每 25 秒会报告一次约 10500 ms（约 210 刻）的积压。在 `console-style=calcite` 下，控制台会直接显示统计窗口与平均每刻耗时（例如 `过去 25 秒累计落后 10500 ms（平均 85 ms/刻），跳过 210 个游戏刻`）。可通过 `/mspt` 或 `/profile spikes` 区分持续过载与单次卡顿。
