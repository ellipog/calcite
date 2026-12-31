---
title: Pterodactyl 与 Pelican 的 egg
description: 在 Pterodactyl 或 Pelican 面板上用 Calcite 搭建 Minecraft 服务器。导入 egg、创建服务器、选择版本并更新。
---

# Pterodactyl 与 Pelican 的 egg

有了 Calcite 的 egg，Pterodactyl 或 Pelican 面板就能安装服务器、启动和停止它，并显示它的控制台。你需要一个有可用节点的面板，以及面板的管理员账号。如果面板由托管公司运营，请让他们导入 egg。

以下步骤已在 Pterodactyl 1.15.3 和 2.0.0 以及 Pelican 1.0.1 上试过。

## 1. 导入 egg {#1-import-the-egg}

| 面板 | Egg | 在管理区中的位置 |
| --- | --- | --- |
| Pterodactyl 2 | [Pterodactyl egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs，然后 Import egg |
| Pterodactyl 1 | [Pterodactyl egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests，然后 Import Egg。选择一个 nest，例如 Minecraft |
| Pelican | [Pelican egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs，然后 Import，再选 URL |

在 Pterodactyl 中，把 egg 保存为文件并选择该文件。在 Pelican 中，粘贴 egg 的地址。

## 2. 创建服务器 {#2-create-the-server}

1. 在管理区创建服务器。选择所有者、节点和端口，面板把端口称为 allocation。
2. 选择 Calcite 这个 egg。
3. 在 **Calcite build** 中填写 `release` 使用最新稳定版，或保留 `latest` 使用最新每夜构建。两者的区别见[每夜构建与稳定版](start.md#nightlies-and-stable-releases)。
4. 设置内存、磁盘和 CPU 的限制。100% CPU 是一个线程，在 Pterodactyl 中 0 表示不限制。
5. 创建服务器。面板随后会下载并安装 Calcite。

## 3. 启动 {#3-start-it}

1. 打开服务器，点击 Start。
2. 第一次启动时，面板会显示 Minecraft 的 EULA。如果同意，请点击 I Accept，服务器就会启动。
3. 控制台显示 `Done` 后，在 Minecraft 中用节点的地址和服务器的端口加入，例如 `203.0.113.5:25565`。
4. 要在游戏中使用命令，请在面板的控制台中输入 `op` 和你的玩家名。

Stop 按钮会保存世界并停止服务器。在控制台中输入 `restart` 会重启服务器，同时[玩家保持连接](../hosting.md#hot-restarts)。

## 更新 {#update-it}

1. 备份服务器并停止它。
2. 要换到其他构建，请在 Startup 中设置 **Calcite build**。
3. 在 Settings 中重新安装服务器。
4. 启动它。

重新安装会替换程序，并保留世界、设置和插件。

## 更改设置 {#change-the-settings}

在 Files 中修改 `server.properties` 和 `calcite.properties`，然后重启服务器。各项设置见[配置](configuration.md)。端口由面板决定：egg 每次启动时都会把它写入 `server.properties`。

[Docker](docker.md#pterodactyl-and-pelican) 列出 egg 的所有变量，并说明如何热重启到新构建以及自动更新。
