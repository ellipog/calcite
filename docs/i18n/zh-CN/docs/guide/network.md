---
title: 用一个端口开多个服务器
description: 用 network.toml 让一个 Calcite 同时运行大厅和其他 Minecraft 服务器：模板、无人时自动停止的服务器、服务器菜单、控制台，以及出错时怎么办。
---

# 用一个端口开多个服务器

一个 Calcite 可以用同一个端口运行多个服务器，例如一个大厅和一个生存服。把它们的名字写进 `network.toml` 文件，一条命令就能全部启动。玩家在服务器之间切换时不会断开连接，也不需要模组或代理。

支持 Linux 和 macOS。

## 搭建群组服 {#make-a-network}

1. 把 `calcite` 程序放进一个新的空文件夹。
2. 在它旁边新建一个名为 `network.toml` 的文件：

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. 用 `./calcite nogui` 启动。第一次启动时它会停下来，要求你同意 Minecraft 的 EULA：阅读之后，在 `eula.txt` 中设置 `eula=true`，然后再次启动。
4. 用这台电脑的地址加入游戏，你会来到 `lobby`。输入 `/server survival`，或按 Esc 并选择**服务器**。

每个服务器都有自己的文件夹，里面是它的世界、玩家和设置：

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

如果你已经有一个服务器，请把它的文件移到 `servers/survival/`，文件夹也可以换成你起的其他名字。

## 文件的结构 {#how-the-file-works}

| 部分 | 用途 |
| --- | --- |
| 文件开头 | 群组服本身：端口、由哪个服务器接收新玩家、服务器列表显示什么 |
| `[menu]` | 服务器菜单的外观，玩家按 Esc 后可以打开它 |
| `[defaults]` | 所有服务器的设置 |
| `[profiles.NAME]` | 模板，供指定使用它的服务器共用的设置。名称由你定，一个模板可以给任意多个服务器用 |
| `[servers.ID]` | 一个服务器。ID 是它的文件夹名，也是玩家在 `/server` 后面输入的名字 |

服务器自己的设置优先于模板，模板优先于 `[defaults]`。每项设置单独判断，所以服务器可以只改模板中的一项，其余照旧。

ID 的长度为 1 到 32 个字符，只能使用 `a-z`、`0-9`、`_` 和 `-`，并且不能是 `network`。

## 示例 {#an-example}

```toml
entry = "lobby"
motd = "我们的群组服"
icon = "icon.png"

[menu]
icon = "compass"
button = "切换服务器"
title = "想去哪儿？"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
menu-icon = "nether_star"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "大厅"
profile = "hub"

[servers.lobby2]
name = "二号大厅"
profile = "hub"
max-players = 50
menu = false

[servers.survival]
name = "生存服"
difficulty = "hard"
menu-icon = "iron_sword"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## 群组服的设置 {#the-networks-settings}

这些设置写在文件开头，要放在第一个带 `[方括号]` 的行之前。

| 配置项 | 说明 |
| --- | --- |
| `entry` | 入口服务器：接收新玩家，以及从其他服务器被送走的玩家。必须填写 |
| `port` | 玩家加入时使用的端口。默认 25565 |
| `ip` | 监听的地址。默认监听所有地址 |
| `online-mode` | 通过 Mojang 验证玩家账号，对所有服务器生效。默认开启 |
| `motd` | 服务器列表中的文字。默认使用入口服务器自己的 `motd` |
| `icon` | 服务器列表中的图片，须为 64 × 64 像素的 PNG，填写相对于 `network.toml` 的路径。默认使用入口服务器自己的 `server-icon.png` |

## 服务器的设置 {#a-servers-settings}

下面这些可以写在 `[defaults]`、模板或服务器里：

| 配置项 | 说明 |
| --- | --- |
| `server.properties` 中的任意一项 | 例如 `gamemode`、`difficulty`、`max-players` 或 `level-seed`，名称不变。见[配置项列表](configuration.md#serverproperties) |
| `calcite.properties` 中的任意一项 | 例如 `heartbeat` 或 `hide-ores`，名称不变。见[该文件的说明](configuration.md#calciteproperties) |
| `rules` | 游戏规则，例如 `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | 设为 `true` 时世界静止，与 `/tick freeze` 一样：生物、生长、时间和天气都会停住。玩家仍然可以移动、聊天和使用命令 |
| `tick-rate` | 服务器每秒运行多少刻，从 1 到 10000。默认 20 |
| `menu` | 设为 `false` 时，菜单中不显示这个服务器。用 `/server` 仍然可以过去 |
| `menu-icon` | 菜单中服务器名称前面的[图标](#icons)。默认没有 |

下面这些只能写在单个服务器里：

| 配置项 | 说明 |
| --- | --- |
| `name` | 玩家看到的名称。默认为 ID |
| `profile` | 使用的模板 |

`server-port`、`server-ip` 和 `online-mode` 由群组服统一决定，服务器不能有自己的值。服务器也不能设置 `velocity-forwarding`、`velocity-secret`、`crash-guard`、`crash-keep-players` 或 `record-inputs`。

## 菜单 {#the-menu}

玩家按 Esc 后可以打开菜单。除了玩家当前所在的服务器，每个服务器都有一个按钮。这些设置写在 `[menu]` 下面，都可以省略：

| 配置项 | 说明 |
| --- | --- |
| `button` | Esc 界面上按钮的文字 |
| `title` | 菜单顶部的文字 |
| `icon` | 这两处文字前面的[图标](#icons) |

没有设置 `button` 或 `title` 时，玩家看到的是用自己的语言显示的**服务器**。你自己写的文字则对所有人都一样。

如果数据包或 `bug-report-link` 在 Esc 界面上也添加了这类按钮，游戏会只显示一个按钮，点开后列出全部。

### 图标 {#icons}

图标和旁边的文字一样高。它用的是游戏自带的图片，所以玩家不需要下载任何东西。`[menu]` 下的 `icon` 和 `menu-icon` 都可以这样写：

| 你写的 | 玩家看到的 |
| --- | --- |
| `"iron_sword"` | 一种物品，写它在 `/give` 等命令中的名称 |
| `"block/grass_block_side"` | 方块的一个面，写那张图片的名称 |
| `"player:Notch"` | 某个玩家的头像 |
| `""` | 没有图标，用于模板已经设置了图标的服务器 |

- **大多数方块没有平面图片**，只有物品栏里的那种 3D 图。Calcite 启动时会提示，你可以改用方块的一个面。
- **`block/` 或 `item/` 后面的名称不会检查**，因为只有游戏才有这些图片。如果看到紫黑相间的方块，说明名称写错了。

文件开头的 `icon` 是另一回事：那是服务器列表中你自己的图片。

## 常见配置 {#common-setups}

### 低开销的大厅 {#a-lobby-that-costs-little}

`idle` 让世界静止，调低 `tick-rate` 和 `simulation-distance` 可以进一步减少服务器要做的事：

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### 无人时停止的服务器 {#servers-that-stop-while-empty}

开启 `deep-sleep` 后，服务器无人在线一段时间就会存盘并停止，释放占用的内存：

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

有玩家要过去时，它会重新启动。玩家会收到正在启动的提示，并在原来的服务器上继续玩，直到它准备好。入口服务器始终随群组服一起启动。RCON、Query 和管理服务器会让服务器保持运行。请参阅[深度休眠](../hosting.md#deep-sleep)。

### 使用自己的世界 {#your-own-world}

停止群组服，把世界放进 `servers/ID/world/`，其中的 `level.dat` 要直接位于 `world` 里。如果没有 `level.dat`，Calcite 会在那里生成新世界。关于来自其他服务端的世界，[从原版或 Paper 迁移](vanilla.md)中有更多说明。

### 在多个服务器上使用 RCON {#rcon-on-more-than-one-server}

每个服务器都需要自己的端口：

```toml
[defaults]
enable-rcon = true
rcon.password = "换成一个长密码"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## 玩家看到什么 {#what-players-see}

- **切换服务器。** 玩家输入 `/server survival`，或按 Esc 打开菜单。只输入 `/server` 会显示自己在哪个服务器，以及有哪些服务器。
- **被送回入口。** 玩家被某个服务器踢出或封禁，或者所在的服务器停止或崩溃时，会来到入口服务器，并看到原因。被入口服务器踢出的玩家会断开连接。
- **服务器列表。** 显示所有服务器上的玩家，人数上限是各服务器 `max-players` 之和。
- **每个账号只能登录一处。** 用同一账号再次加入时，无论之前在哪个服务器，先前的连接都会被关闭。

除此之外，服务器之间不共享任何内容：物品栏、管理员、封禁和白名单都是各服务器自己的。

## 控制台 {#the-console}

每行开头都会标明来自哪个服务器，例如 `[survival]`。在你选择服务器之前，输入的内容会发给群组服。

| 命令 | 说明 |
| --- | --- |
| `servers` | 列出所有服务器及各自的状态 |
| `use survival` | 之后输入的内容都发给 `survival` |
| `use network` | 切回群组服 |
| `start survival`, `stop survival` | 启动或停止一个服务器。你停止的服务器会一直停着，直到你再次启动它 |
| `restart survival`, `restart` | 重启一个服务器，或依次重启所有服务器。玩家会留在服务器上 |
| `stop` | 全部停止 |

要让自己成为 `survival` 的管理员，请先输入 `use survival`，再输入 `op <你的玩家名>`。

`update` 和 `upgrade` 会替换所有服务器共用的程序，但只重启你输入命令的那个服务器。之后请输入 `stop` 并重新启动群组服，让所有服务器都用上新程序。

## 修改文件 {#changing-the-file}

Calcite 在群组服启动时读取 `network.toml`，所以修改后请输入 `stop`，然后重新启动。`restart` 不会读取它。

- **从文件中删掉一项设置**并不会撤销它：服务器会保留上一次的值。请改为写上你想要的值。
- **从文件中删掉一个服务器**绝不会删除它的文件夹。

## 无法启动时 {#when-it-doesnt-start}

Calcite 会先检查整个文件。只要有错误，它就不会更改或启动任何东西，而是列出每一处错误及其位置：

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| 提示 | 怎么办 |
| --- | --- |
| `there's no such setting here` | 检查拼写。这一行后面会列出可用的设置 |
| `it's a game rule. Put it in rules` | 写成 `rules = { pvp = false }` |
| `it's the network's` | 移到文件开头，并使用提示中给出的名称 |
| `there's no [servers.lobby]` | `entry` 指定的服务器不在文件中 |
| `port 25575 is lobby's rcon.port already` | 给每个服务器设置自己的端口 |
| `icon.png has to be a PNG of 64 by 64 pixels` | 调整图片大小，或另存为 PNG |
| `stone is a block, which has no flat picture` | 使用它的一个面，例如 `block/stone`，或改用物品 |
