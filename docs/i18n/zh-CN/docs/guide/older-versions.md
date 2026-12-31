---
title: 如何让旧版本的 Minecraft 加入你的服务器
description: 让 Minecraft 1.8 及更高版本的玩家加入同一台服务器：在 Calcite 上使用 Refract，在 Paper、Velocity 和 Fabric 上使用 ViaVersion、ViaBackwards 和 ViaRewind。
---

# 如何让旧版本的 Minecraft 加入你的服务器

Minecraft 服务器只接受与自己版本相同的玩家。装上能在不同版本之间转换的插件后，其他版本也能加入，玩家不需要安装任何东西：

| 服务器 | 需要安装 | 谁可以加入 |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 到 26.4.1 |
| [Paper 和 Velocity](#paper-and-velocity) | ViaVersion 和 ViaBackwards，最旧的版本还需要 ViaRewind | 1.7 及更高版本 |
| [Fabric](#fabric) | ViaFabric、ViaBackwards 和 ViaRewind | 1.7 及更高版本 |

## Calcite {#calcite}

[Refract](https://calcitemc.com/zh/plugins/refract) 可以在 Linux 和 Windows x64 上运行，没有 macOS 版本。

1. 在控制台输入：

   ```text
   plugin install refract
   ```

2. 输入 `restart`。日志会显示 `已加载插件 refract`。

玩家用平时的地址加入，不需要代理或额外的端口。

### 1.19.2 及更早版本的聊天 {#chat-for-1192-and-older}

在 `online-mode=true` 下，1.19.2 及更早版本的玩家可以加入和游玩，但不能聊天，因为他们的游戏无法按 26.4 要求的方式为消息签名。要让他们聊天，请在 `calcite.properties` 中设置下面这一项并重启：

```properties
unsigned-chat-for-older-versions=true
```

其他玩家的消息仍会签名。旧版本玩家的消息没有签名，因此无法向 Mojang 举报，也不能在游戏的社交界面中隐藏。任何人都可以用旧版本加入，因此开启后，是否签名由玩家自己决定。详见[未签名的聊天](configuration.md#unsigned-chat)。

### 旧版本玩家看到什么 {#what-players-on-older-versions-see}

旧版本游戏里没有的内容，会显示成其中最接近的内容。Refract 会向玩家提供一个小型资源包（只询问一次），让较新的方块、物品和声音呈现应有的外观和音效。拒绝的玩家仍然可以游玩。

| 版本 | 使用资源包时 |
| --- | --- |
| 1.17 到 26.3 | 几乎所有内容都显示正常 |
| 1.9 到 1.16.5 | 大多数方块和物品显示正常。世界高度共 384 格，玩家能看到其中 256 格 |
| 1.8 | 大多数较新的方块、物品和生物会显示成某种较旧的样子，而且没有副手。玩家需要自己开启资源包 |

Refract 的页面列出了[所有版本](https://github.com/TrygveDev/refract#compatibility)，以及每个版本能显示 26.4.1 的多少内容。

### 注意事项 {#good-to-know}

- 旧版本玩家多时会占用刻时间。Refract 自己在一台小型机器上的测试中，20 名不同版本的玩家在每刻中占用 10 到 11 ms，50 名占用 53 ms。一刻有 50 ms。
- 在 1.8 到 1.13.2 上，弩的装填速度过快，这会影响 PvP。
- 在 Linux 上，使用 `restart` 时旧版本玩家保持连接。在 Windows 上，所有人都必须重新加入。

## Paper 和 Velocity {#paper-and-velocity}

| 插件 | 让谁加入 |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | 比服务器新的版本 |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | 比服务器旧的版本。需要 ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 和 1.8。需要另外两个 |

1. 下载你需要的插件。截至 2026 年 12 月 27 日，适用于 26.4.1 的都是测试版（beta）构建。该项目推荐使用最新的 beta 构建，并且三个插件使用同一类构建。
2. 把它们放入 `plugins`，然后重启服务器。

使用 ViaBackwards 时，1.17 之前版本的玩家看不到也无法使用 y 0 以下或 y 255 以上的方块。

## Fabric {#fabric}

把 [ViaFabric](https://modrinth.com/mod/viafabric)、[ViaBackwards](https://modrinth.com/mod/viabackwards)，以及 1.7 和 1.8 所需的 [ViaRewind](https://modrinth.com/mod/viarewind)，连同 [Fabric API](https://modrinth.com/mod/fabric-api) 一起放入服务器的 `mods` 文件夹。截至 2026 年 12 月 27 日，适用于 26.4.1 的 ViaFabric 是 alpha 构建。

只有当你的其他模组不添加方块或物品时，这样做才有用。如果会添加，玩家就需要安装那些模组，并使用那些模组所适用的 Minecraft 版本。
