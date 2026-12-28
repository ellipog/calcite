---
title: 如何在服务器上使用 Distant Horizons
description: 向使用 Distant Horizons 或 Voxy 的玩家发送远处地形：在 Calcite 上用 Ridgeline，在 Paper 上用插件，在 Fabric 和 NeoForge 上用模组本身。
---

# 如何在服务器上使用 Distant Horizons

Distant Horizons 在任何服务器上都能用，但单靠它自己只能显示玩家去过的地方。有了服务器的配合，它还能显示玩家没去过的地形：

| 服务器 | 服务器上需要安装 | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric 和 NeoForge](#fabric-and-neoforge) | Distant Horizons 本身 | 它支持的所有版本，包括 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | 截至 2026 年 12 月 27 日，最高 26.2 |

没有安装模组的玩家也可以加入这三种服务器。

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/zh/plugins/ridgeline) 会把地形发送给 Distant Horizons 3.4.1 和 3.5.0，以及 [Voxy](#voxy)。

1. 在控制台输入：

   ```text
   plugin install ridgeline
   ```

2. 输入 `restart`。日志会显示 `Loaded plugin ridgeline`。
3. 如果你[对矿透隐藏矿石](stop-xray.md)，请在玩家连接之前，在 `plugins/ridgeline/config.toml` 中设置 `anti_xray = 1`，然后再次 `restart`。Ridgeline 按原样发送地形，所以 `hide-ores` 对它不起作用。

### 玩家要做什么 {#what-players-do}

1. 在 Fabric 或 NeoForge 上安装适用于 Minecraft 26.4.1 的 [Distant Horizons](https://modrinth.com/mod/distanthorizons)。
2. 在它的设置中开启远处地形生成（distant generation）。
3. 加入服务器。地形会从中心开始逐渐填满。

### 设置 {#settings}

设置位于 `plugins/ridgeline/config.toml`。更改后请重启。

| 名称 | 默认值 | 作用 |
| --- | --- | --- |
| `radius` | 64 | 发送多远，以区块为单位，最大 512。64 个区块是 1,024 格 |
| `generation` | 1 | 生成没有人去过的地形。设为 `0` 时，只发送已加载或已缓存的地形 |
| `generation_radius` | 0 | 只在距中心这么多区块以内生成新地形。`0` 表示所有地方 |
| `anti_xray` | 0 | 设为 `1` 时，只发送地表，不包含洞穴和埋着的矿石 |
| `requests_per_second` | 2 | 每位玩家每秒的区域数，每个区域为 4 × 4 个区块 |
| `slices_per_tick` | 24 | Ridgeline 每刻读取多少地形 |

为看得远的玩家生成地形时，**世界占用的磁盘空间会增加**。要加以限制，请先[预生成](../pregen.md)一片区域，再把 `generation_radius` 设为该区域以区块为单位的半径。一个区块宽 16 个方块。

### 加快加载 {#load-it-faster}

默认情况下，Distant Horizons 每秒从服务器接收 500 KB。玩家可以在它的设置中调高 `playerBandwidthLimit`。在服务器上，请相应调高 `requests_per_second` 和 `slices_per_tick`。如果 `mspt` 显示刻变慢，再把这两项调低。

### Voxy {#voxy}

玩家需要 [Voxy](https://modrinth.com/mod/voxy) 和 [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 或更高版本。截至 2026 年 12 月 27 日，Voxy 的正式发布版只到 Minecraft 26.3，所以在 26.4.1 上需要使用开发构建。

## Fabric 和 NeoForge {#fabric-and-neoforge}

1. 把 [Distant Horizons](https://modrinth.com/mod/distanthorizons) 放入服务器的 `mods` 文件夹，版本要与玩家的相同。
2. 在服务器的 Distant Horizons 设置中，让远处地形生成保持开启。关闭后，服务器什么都不会发送。
3. 玩家也要安装它，并开启远处地形生成。

## Paper {#paper}

1. 把 [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) 放入 `plugins` 文件夹并重启。
2. 如果你的世界名称不是 `world`、`world_nether` 和 `world_the_end`，请在插件的设置中添加它们的名称。
3. 输入 `dhs pregen`，提前生成远处地形。

如果不希望世界变大，请设置 `generate_new_chunks: false`。
