---
title: 如何解决服务器卡顿
description: 用 /tps 和 /profile 找出 Minecraft 服务器卡顿的原因并解决，无论是生物、农场、插件、新地形还是机器本身。
---

# 如何解决服务器卡顿

Minecraft 服务器每秒运行 20 刻（TPS），所以每刻有 50 毫秒。刻耗时更长时，所有人的生物、作物和红石都会变慢。`/profile` 会录制这些刻，并显示时间花在哪里。

本页的命令可以在聊天栏中使用，去掉 `/` 后也可以在服务器控制台中使用。在聊天栏中，`/tps` 需要权限等级 2，`/profile` 需要等级 3。用 `op` 设为管理员的玩家是等级 4。

## 1. 确认是服务器的问题 {#1-check-that-its-the-server}

在卡顿时运行 `/tps`：

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT 是一刻所用的毫秒数。

| 显示的内容 | 含义 |
| --- | --- |
| TPS 为 20，最高 MSPT 低于 50 | 服务器跟得上。如果某个玩家仍然卡，请检查该玩家的网络或电脑。 |
| TPS 为 20 或接近 20，最高 MSPT 远高于 50 | 少数刻很慢，玩家会感到短暂停顿。 |
| TPS 低于 20 | 服务器跟不上。 |

## 2. 录制性能分析 {#2-record-a-profile}

1. 在卡顿时运行 `/profile start 60s`。
2. 一分钟后它会自动停止，并给你一个链接。
3. 打开链接，查看靠近顶部的**分析结果**。那里列出最重要的原因，以及它们占每刻多少时间。

如果卡顿时有时无，请运行 `/profile spikes`。它会列出最近的缓慢刻，以及每一刻的时间花在哪里。服务器始终在记录它们。`/profile monitor` 会在缓慢刻发生时显示，直到你运行 `/profile monitor stop`。

报告会上传到 calcitemc.com，并在你关闭后删除。要给别人看，请点击**分享 24 小时**。如果不想上传任何内容，请使用 `/profile start 60s --local`，再把它给出的文件拖到 [calcitemc.com/profile](https://calcitemc.com/zh/profile)。报告的内容见[内置性能分析器](profiling.md#built-in-profiler)。

## 3. 解决找到的问题 {#3-fix-what-it-found}

### 生物或掉落物太多 {#too-many-mobs-or-items}

分析结果会显示类似“实体：占刻处理时间的 98%”或“villager 每刻耗时 464.81 ms”的内容。“区块 (1, 0) 耗时较多”会指出位置，并给出带你前往那里的命令。

- `/profile entities` 统计每种生物和物品的数量。
- `/profile chunks` 列出内容最多的区块。点击坐标即可传送过去。

不要在一处养太多动物和村民。`/kill @e[type=minecraft:item]` 会移除已加载区块中的所有掉落物。对 `minecraft:villager` 之类的生物也可以这样做，但有名字的也会被移除，而且无法撤销。

上面的数字来自一次测试，当时一个围栏里有 2500 个村民。移除它们之后，服务器恢复到 20 TPS。

### 漏斗和其他机器 {#hoppers-and-other-machines}

分析结果会给出某种方块，例如 `hopper`。`/profile entities` 也会在“Top Block Entities”下统计它们。请拆掉不需要的。

如果矿车、船或下落的沙子较为突出，可用[两项设置加以限制](configuration.md#lag-machines)。

### 同时运行的世界范围太大 {#much-of-the-world-running-at-once}

生物、作物和红石会在每个玩家周围 `simulation-distance` 范围内的区块中运行。如果玩家很分散，又没有哪种生物或哪个区块特别突出，请在 `server.properties` 中调低它，例如从 10 改为 5，然后运行 `/restart`。只有一个玩家时，测试服务器正在运算的区块因此从 441 个降到 121 个。`/health` 将这个数字显示为“ticking”。超出这一距离的农场会停下来，直到有人靠近。

### 玩家前往新的地方 {#players-going-to-new-places}

生成新地形要花很多处理器时间。请在玩家到达之前用 [`/pregen`](../pregen.md) 生成：

```text
pregen radius 5000
pregen start
```

### 插件 {#plugins}

`/profile plugins` 列出每个插件每刻的耗时。用 `/plugin update <id>` 更新缓慢的插件，或用 `/plugin remove <id>` 移除它，然后运行 `/restart`。

### 处理器时间不足 {#too-little-processor-time}

分析结果会显示“CPU 不足的缓慢刻”或“受 CPU 配额限制的缓慢刻”。这些刻已经可以运行，但机器正忙，或者托管套餐的 CPU 限额已用完。请停止机器上的其他程序、提高限额，或调低 `simulation-distance`。只有服务器在 Linux 上运行时，报告才包含这项内容。

### 磁盘太慢 {#a-slow-disk}

分析结果会显示“等待磁盘或其他线程的缓慢刻”。请看看当时是否有备份或其他程序在使用磁盘，并把世界放在 SSD 上。

## 4. 确认已经解决 {#4-check-that-it-worked}

10 秒后再次运行 `/tps`。前两个 TPS 数字和 MSPT 来自最近几秒，其余数字仍然包含卡顿的那段时间。

## 需要帮助时 {#if-you-need-help}

`/diag` 会分析服务器 10 秒，并在 `debug/diag/` 中写入一个可以交给别人的文本文件。它需要权限等级 4。分享之前请先看一遍文件。文件的内容见[用于排查的文件](profiling.md#a-file-to-hand-over)。
