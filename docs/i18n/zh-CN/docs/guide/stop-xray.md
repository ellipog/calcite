---
title: 如何在 Minecraft 服务器上防止矿透
description: 在 Calcite、Paper、Fabric 和 NeoForge 上对矿透（X-ray）客户端和资源包隐藏矿石，并防止玩家用世界种子找到钻石。
---

# 如何在 Minecraft 服务器上防止矿透

服务器会把玩家周围的每个方块都发送给他们，包括埋着的矿石。矿透（X-ray）客户端或资源包会去掉石头，只显示矿石。要防止矿透，服务器就不能再发送谁都看不到的矿石：

| 服务器 | 靠什么隐藏矿石 | 设置 |
| --- | --- | --- |
| [Calcite](#calcite) | 内置，默认关闭 | 一项设置 |
| [Paper](#paper) | 内置，默认关闭 | 一个模式，以及每个维度的方块列表 |
| [Fabric 和 NeoForge](#fabric-and-neoforge) | AntiXray 模组 | 与 Paper 相同的模式 |
| 原版 | 无 | |

无论用哪一种，玩家都不需要安装任何东西，正常游玩的人也不会察觉。

## Calcite {#calcite}

1. 打开服务器旁边的 `calcite.properties`，设置：

   ```properties
   hide-ores=true
   ```

2. 在控制台输入 `restart`。日志随后会显示 `反矿透：已开启；额外方块：无`。

现在，六面都被完整的不透明方块围住的矿石、箱子和刷怪笼，会以周围的石头发送。有人破坏它旁边的方块时，它会在同一刻以原样发送。

### 隐藏更多 {#hide-more}

下面这些都需要 `hide-ores=true`：

| 设置 | 增加什么 | 开销 |
| --- | --- | --- |
| `hide-ores-decoys=veins` | 在深处的岩石里加入小股假矿脉，让矿透分不清哪些是真的 | 少量带宽 |
| `hide-ores-decoys=full` | 把足够深的岩石全部以矿石发送，矿透只能看到一堵矿墙 | 地下的带宽约为两倍 |
| `hide-ores-raycast=true` | 黑暗洞穴墙上的矿石和箱子也隐藏，直到玩家能看到 | 这几项中占用处理器时间最多，在单独的线程上运行 |
| `hide-ores-extra-blocks=vault,trial_spawner` | 按 ID 隐藏更多方块 | 几乎没有 |

使用 `hide-ores-raycast` 时，黑暗洞穴里的矿石可能会晚一点才出现。使用任意一种假矿石时，`restart` 会把区块重新发送给玩家。

输入 `mspt` 可以查看反矿透在每刻中占用多少时间。全部细节见[反矿透](configuration.md#anti-xray)。

### 哪些仍然看得到 {#what-still-shows}

- 不使用 `hide-ores-raycast` 时，洞穴墙上的矿石。
- [Distant Horizons](distant-horizons.md) 和 Voxy 通过另外的途径获取地形。如果你使用 Ridgeline，请在玩家连接之前，在 `plugins/ridgeline/config.toml` 中设置 `anti_xray = 1`，然后 `restart`。

## 防止种子泄露矿石位置 {#keep-the-seed-from-giving-ores-away}

知道世界种子的人不用矿透，也能查出钻石和要塞在哪里。有些客户端模组会根据看到的内容推算出种子。

在 Calcite 上，请在创建世界之前，在 `calcite.properties` 中设置：

```properties
seed-protection=true
```

这样，矿石、结构和战利品就由一把密钥而不是种子来放置。地形和生物群系保持不变。在已有的世界里，只有新区块按这种方式放置。请把 `data/calcite/worldgen_secret.dat` 和世界一起备份，分享世界时不要包含它。请参阅[种子破解](configuration.md#seed-cracking)。

在 Paper 上，请设置世界配置中的 `feature-seeds`，以及 `spigot.yml` 中的结构种子。Paper 表示这不是完整的解决方案。

## Paper {#paper}

1. 打开 `config/paper-world-defaults.yml`，在 `anticheat` 的 `anti-xray` 下设置：

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. 从 [Paper 的指南](https://docs.papermc.io/paper/anti-xray/)中复制主世界、下界和末地的方块列表。
3. 重启服务器。`/reload` 不会让它生效。

| 模式 | 矿透看到什么 |
| --- | --- |
| `1` | 每一面都被遮住的矿石显示为石头。对玩家电脑的负担最小 |
| `2` | 到处都是随机矿石 |
| `3` | 随机矿石，区块的每一层只有一种。占用的带宽比 `2` 少 |

高于 `max-block-height` 的矿石不会隐藏。与空气相邻的矿石在每种模式下都看得到，除非在模式 2 或 3 中把 `air` 加入 `hidden-blocks`。Paper 提醒，加入 `air` 可能会降低玩家的 FPS。

## Fabric 和 NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) 是 Paper 反矿透的移植版，有同样的三种模式，并提供适用于 Minecraft 26.4.1 的版本。把它放入服务器的 `mods` 文件夹。它的页面说明了各项设置，并推荐模式 3。

## 找出仍在矿透的玩家 {#find-players-who-still-do-it}

统计每位玩家挖掘的深层钻石矿石。这在任何 Java 版服务器上都可以用：

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

数字显示在玩家列表中每个名字的旁边，从添加时的 0 开始计数。如果有人在同样的时间里找到的远比其他所有人多，就值得留意。进入旁观模式，看看他们的隧道是不是直通矿石。
