---
title: 如何搭建带插件的机械动力（Create）服务器
description: 在同一台 Minecraft 服务器上使用机械动力（Create）和插件：26.4.1 用 Calcite 加 Create Onward，1.21.1 用 Arclight 或 NeoForge。
---

# 如何搭建带插件的机械动力（Create）服务器

机械动力（Create）是 NeoForge 模组，而 NeoForge 不加载 Paper、Spigot 和 Bukkit 插件。有三种办法可以两者兼得：

| 办法 | Minecraft | 插件 | 玩家需要安装 |
| --- | --- | --- | --- |
| [Calcite 加 Create Onward](#calcite-with-create-onward) | 26.4.1 | Calcite 自己的插件 | Fabric 和 Create Onward |
| [Arclight 加机械动力](#arclight-with-create) | 1.21.1 | Bukkit 和 Spigot | NeoForge 和机械动力 |
| [NeoForge 加机械动力，用模组代替插件](#mods-in-place-of-plugins) | 1.21.1 | 无 | NeoForge 和机械动力 |

如果你已经有机械动力的世界，或想使用它的附属模组，请继续使用 NeoForge。附属模组也是模组，Calcite 不会加载。

## Calcite 加 Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/zh/plugins/create) 是机械动力 6.0.9 的非官方移植版。在 Calcite 上它是一个插件，与其他插件一起运行。它包含机械动力的旋转机械、传送带、流体、动态结构、列车、包裹、蓝图和红石元件。机械动力团队不参与它的开发，也不提供支持，请把问题[反馈给 Create Onward](https://github.com/ellipog/create-onward-calcite/issues)。

### 搭建服务器 {#set-up-the-server}

1. 在 Linux、Windows 或搭载 Apple 芯片的 Mac 上[安装 Calcite](start.md) 并启动。
2. 在它的控制台输入：

   ```text
   plugin install create
   ```

3. 安装你想要的其他插件。`plugin browse` 会列出[插件商店](https://calcitemc.com/zh/plugins)中的插件：

   ```text
   plugin install calcentials
   ```

4. 输入 `restart`，然后输入 `plugin list` 确认它们正在运行。

### 玩家需要安装什么 {#what-players-install}

1. 适用于 Minecraft 26.4.1 的 [Fabric Loader](https://fabricmc.net/use/)。
2. 模组：从[最新发布版](https://github.com/ellipog/create-onward/releases/latest)下载 `create-onward-26.4.1-6.0.9-3.jar`，放入 `mods` 文件夹。不需要 Fabric API。
3. 启动游戏。首次启动时，模组会从 GitHub 下载机械动力的纹理、模型和声音，约 35 MB，因为这些内容不能随模组文件一起分发。

没有安装模组的玩家无法加入，并会看到需要哪个模组的提示。

### 可以搭配的插件 {#plugins-to-go-with-it}

下面三个插件在 Calcite 1.0.0 上与 Create Onward 1.0.1 一起成功加载：

| 插件 | 提供的功能 | 安装命令 |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/zh/plugins/calcentials) | 家、传送点、出生点、传送请求、礼包和经济系统 | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/zh/plugins/caledit) | WorldEdit 的基本功能：wand、set、replace、copy、paste、undo 和原理图（schematic） | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/zh/plugins/universal_graves) | 死亡后保存物品和经验的坟墓 | `plugin install universal_graves` |

为 Paper、Spigot 或 Bukkit 制作的插件无法在 Calcite 上加载。

### 注意事项 {#good-to-know}

- 设置位于 `plugins/create/config.toml`，与模组的 `config/create/server.json` 中的设置相同。
- 不要打开用 NeoForge 版机械动力创建的世界，机械里的内容可能会丢失。
- 在已有的世界里，只有安装 Create Onward 之后生成的区块才有锌矿石。
- 机械和动态结构不会改动受其他插件保护的地方，例如领地。
- 在 Linux 和 macOS 上，使用 `restart` 时玩家保持连接，坐在列车上的玩家也会留在座位上。请参阅[如何在不踢出玩家的情况下重启 Minecraft 服务器](restart-without-kicking.md)。
- 移除插件之前请备份世界。移除插件后，机械动力的方块和物品就会消失。

## Arclight 加机械动力 {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) 是一个独立项目，为 NeoForge、Forge 和 Fabric 服务器加入 Bukkit 插件支持。它面向 Minecraft 1.21.1 的最新稳定版是 1.0.1，而[机械动力](https://modrinth.com/mod/create)有适用于 1.21.1 的 NeoForge 版本。

1. 从 [Arclight 的发布页](https://github.com/IzzelAliz/Arclight/releases)下载 1.21.1 的 NeoForge 文件，并启动一次。
2. 把机械动力放入 `mods`，把插件放入 `plugins`，然后重启服务器。

我们没有在它上面测试过机械动力。插件在制作时并没有考虑机械动力的方块，请先在世界的副本上试用。

## 用模组代替插件 {#mods-in-place-of-plugins}

很多插件都有功能相同的模组。下面这些有适用于 NeoForge 1.21.1 的版本，玩家不需要安装：

| 用途 | 模组 |
| --- | --- |
| 权限 | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| 编辑世界 | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| 领地保护 | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

如果要在 Fabric 上使用 Minecraft 26.4.1，Create Onward 的[最新发布版](https://github.com/ellipog/create-onward/releases/latest)中也有服务器用的文件 `create-onward-26.4.1-6.0.9-3-server.jar`。
