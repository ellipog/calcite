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
