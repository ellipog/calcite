---
title: 如何在不踢出玩家的情况下重启 Minecraft 服务器
description: 重启或更新 Minecraft 服务器时让所有人保持连接：使用 Calcite 的 restart 命令，或在 Paper、Fabric 和原版上使用代理或 /transfer。
---

# 如何在不踢出玩家的情况下重启 Minecraft 服务器

原版、Paper、Fabric 和 NeoForge 服务器停止时会断开所有人的连接。有三种办法可以避免：

| 办法 | 适用于 | 玩家看到什么 |
| --- | --- | --- |
| [Calcite 的重启](#restart-calcite) | Linux 和 macOS 上的 Calcite | 短暂停顿，人留在世界里 |
| [代理加第二台服务器](#use-a-proxy-and-a-second-server) | Paper 和 Calcite，以及装有相应模组的 Fabric 或 Forge | 被转移到第二台服务器，之后再回来 |
| [`/transfer` 加第二台服务器](#use-transfer-and-a-second-server) | Minecraft 1.20.5 起的任何 Java 版服务器 | 连接到第二台服务器，之后再连回来 |

## 重启 Calcite {#restart-calcite}

在服务器控制台输入下面的命令，或以权限等级 4 的管理员身份在游戏中输入 `/restart`：

```text
restart
```

新的服务器进程会在旧进程仍在运行时启动。新进程准备好之后，旧进程会保存世界，并把玩家的连接交给新进程。没有人会断开连接，也不会看到加载界面。在一个小世界里有两名玩家时，停顿[耗时 0.14 秒](../hosting.md#how-long-it-takes)。需要保存的内容越多，耗时越长。

玩家可能会注意到：

- 打开着的箱子或其他界面会关闭；
- 正在吃东西或拉弓的动作需要重新开始。

如果新进程无法启动，旧进程会继续运行，所有人保持连接，控制台会说明原因。

### 更新时不踢出任何人 {#update-without-kicking-anyone}

`update` 会安装最新的 Calcite 构建，并以同样的方式重启到新构建：

```text
update
```

升级 Minecraft 版本则不同。`upgrade` 会把服务器换到新版本，玩家也需要使用该版本，所以必须重新加入。

### 定时重启 {#restart-at-a-set-time}

如果 Calcite 是[在 Linux 上作为服务安装的](start.md#install-it-with-one-command)，请运行 `crontab -e` 并添加这一行，让它每天早上 5 点重启：

```text
0 5 * * * ~/calcite/manage console restart
```

如果服务器是以 root 身份安装的，请使用 `sudo crontab -e` 和 `/usr/local/bin/calcite console restart`。在 Docker 中，假设容器名为 `calcite`：

```text
0 5 * * * docker kill --signal USR2 calcite
```

在 Pterodactyl 或 Pelican 上，创建一个发送 `restart` 命令的计划任务。

下面这些方式会先停止服务器，因此会断开所有人的连接：`~/calcite/manage restart`、`systemctl restart`、`docker restart`，以及面板上的重启按钮。

### 通知玩家 {#tell-players-about-it}

默认不会告诉玩家服务器重启了。需要提示时，请在 `calcite.properties` 中设置：

```properties
restart-messages=true
```

这样玩家会在快捷栏上方看到“正在重启…马上回来”，之后看到“已恢复！（重启耗时 312 ms）”。[两段文字都可以修改](../hosting.md#hot-restart-settings)。

### 哪些情况下玩家仍需重新加入 {#when-players-still-have-to-join-again}

- 在 Windows 上，`restart` 会先停止服务器，再重新启动。
- 重启时仍在登录的玩家需要再试一次。
- 少数设置和插件要求先停止服务器，例如 `record-inputs`，或负责存储世界的插件。请参阅[先停止再启动的重启](../hosting.md#restarts-that-stop-first)。

添加了带有新方块或新物品的插件，或添加了会修改生物群系的数据包之后，玩家会短暂看到加载界面，但不会断开连接。

## 使用代理和第二台服务器 {#use-a-proxy-and-a-second-server}

玩家连接到代理，由代理在服务器之间转移玩家。你需要第二台服务器，在第一台重启期间保持运行。一个空世界就够了。

1. 在你的服务器前面架设 [Velocity](https://docs.papermc.io/velocity/getting-started/)。它的文档说明了[支持哪些服务器](https://docs.papermc.io/velocity/server-compatibility/)，以及 Fabric 和 Forge 需要哪些模组。使用 Calcite 时，请参阅[在代理后运行](proxies.md)。
2. 在 `velocity.toml` 中列出两台服务器。当有人加入或被某台服务器踢出时，Velocity 会按顺序尝试 `try` 中的服务器：

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. 重启之前，在 Velocity 的控制台输入 `send all lobby`。服务器停止时仍在 `survival` 上的玩家也会被转移到 `lobby`。
4. 重启服务器。等它重新运行后，输入 `send all survival`。

## 使用 `/transfer` 和第二台服务器 {#use-transfer-and-a-second-server}

没有代理时，可以用 `/transfer` 把玩家送到另一台服务器。玩家必须能够访问两台服务器的地址。

1. 在两台服务器的 `server.properties` 中都设置 `accepts-transfers=true`，并各重启一次。
2. 重启之前，在第一台服务器的控制台输入下面的命令，填上第二台服务器的地址和端口：

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. 重启第一台服务器。等它重新运行后，在第二台服务器的控制台把所有人送回来：

   ```text
   transfer play.example.com 25565 @a
   ```

## 不需要重启的更改 {#changes-that-dont-need-a-restart}

| 更改了什么 | 改为输入 |
| --- | --- |
| 数据包中的配方、战利品表、函数或进度 | `reload`，在 Paper 上为 `minecraft:reload` |
| `whitelist.json` | `whitelist reload` |
| Calcite 插件 | `plugin update <id>` 或 [`plugin reload <id>`](../plugins/reloading.md)。如果仍然需要重启，服务器会告诉你 |
