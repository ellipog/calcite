---
title: 打包原生插件
description: 用 Calx 原生库及其清单创建、检查和安装 .calcite 压缩包。
---

# 打包原生插件

在 `plugins/` 之外新建一个目录，放入已为 Linux x86-64 编译好的 Calx 插件（`libhello.so`）和对应的 UTF-8 清单 `plugin.toml`。下面是示例清单。打包自己的插件时，请保留原有的 ID、版本、API 版本、依赖项和能力声明。

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## 插件目录中的版本号 {#plugin-directory-versions}

要发布到插件目录，请在 `plugin.toml` 中写 `version = "1.2.3"`，不要写 `version = "v1.2.3"`。清单解析器在比较版本时会忽略开头的 `v`，但插件目录的架构要求 `approval.version` 以数字开头。

插件 ID、清单中的版本字符串（包括 `+build` 等后缀）和 `.calcite` 压缩包的 SHA-256 必须与审批通过时的值完全一致。如果清单写的是 `v1.2.3`，请在打包前修改。如果压缩包已经通过审批，请重新打包并再次提交审批。不要只删除目录条目中的 `v`。

## 插件目录中的展示信息 {#directory-listing}

发布到插件目录的版本还需要在 `plugin.toml` 中包含 `[directory]` 表。加载器不读取这个表。插件目录只根据这个表和压缩包中的其余内容生成该版本的公开条目，不使用随上传一起发送的任何其他信息。目录会将你列为创作者，写入你的 GitHub 账号 ID、用户名和商店个人资料中的名称。条目会保留发布时的名称。改名后，只有之后发布的版本才会使用新名称；新的用户名要等你再次登录商店后才会使用。

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary`（必填）：不超过 256 个字符的文本。
- `category`（必填）：`admin`、`chat`、`economy`、`gameplay`、`library`、`minigames`、`protection`、`utility`、`world` 或 `other` 之一。
- `tags`：最多 5 个，每个由 1 到 24 个 `a` 到 `z`、`0` 到 `9` 和 `-` 组成，不能重复。
- `homepage`、`source`、`issues`：不超过 256 字节的 `https://` 链接，指向 `example.org` 这样的域名，路径可选，不能包含端口、用户、查询或片段。
- `license`：该版本的许可证，写成不超过 256 字节的 SPDX 许可证表达式，例如 `MIT` 或 `Apache-2.0 OR MIT`。模组移植版的上游许可证仍写在 `license_or_permission` 中。
- `notes`：该版本的更新内容，不超过 2000 个字符，可以分多行。
- `description_file`：压缩包 `assets/` 目录中的一个 Markdown 文件，例如 `assets/description.md`，用于在插件目录页面介绍插件。它必须是 UTF-8，不超过 20000 个字符，除制表符和换行外，遵循与其他文本相同的字符规则。插件目录在上传时检查它，并在条目旁显示，但它不属于签名的条目。
- `translations_file`：`assets/` 中的可选 UTF-8 JSON 文件，例如 `assets/translations.json`。Studio 可以将其与展示信息表一起导出。使用 `en`、`zh`、`ja`、`es`、`pt`、`nb`、`sv`、`de` 或 `pl` 作为语言键，例如 `{"es":{"summary":"Guarda tus hogares"}}`。每种语言都可以分别覆盖 `name`、`summary` 和 Markdown 描述（`description`）。某种语言未填写的字段，如果默认文本就是读者的语言，会显示默认文本；否则显示 `en` 中的英文，没有 `en` 时显示默认文本。内置翻译功能的浏览器（例如电脑版 Chrome 或 Edge）可以为读者翻译用其他语言写的简介、描述和发布说明。你自己提供的翻译始终优先。插件目录随压缩包一起验证和审核翻译，并将它们独立于签名条目发布。
- `commands`：插件命令的用法，显示在插件目录页面上：最多 16 条，不能重复，每条不超过 128 个字符，并以 `/` 和命令名开头，例如 `/home set <name>`。
- `trailer`：一个指向插件视频页面的 `https://` 链接，必须带路径，规则与 `homepage` 相同。插件目录页面链接到它，但不播放它。与介绍一样，`commands` 和 `trailer` 不属于签名的条目。
- `[[directory.compatibility]]`（至少一行）：该版本支持的 Minecraft 版本和协议，以及它运行所需的 Calcite 版本。如果 `plugin.toml` 设置了 `mc_version` 或 `protocol`，每一行都必须与之一致。`players` 为 `no_client_install`，或者是一个 `[directory.compatibility.players]` 表，写明玩家需要安装的模组：`mod`、`mod_version`、`loader`、`loader_version`，以及可选的 `dependencies` 表（模组名称和版本）。条目中的每一行都会带上 `[dependencies]` 中的硬依赖。

模组移植版需要添加 `[directory.port]` 表，包含 `upstream`、`project_page`（带路径的 `https://` 页面，不能是 `.jar` 或 `.zip` 下载）、`authors`、`maintainers` 和 `license_or_permission`，并且每一行都要写明 `players`。

表中的文本和清单中的 `name` 不能包含控制字符、不可见字符或改变文字方向的字符。表中不写发布者、移植状态、提交途径、徽章或媒体：发布者取自上传该版本的账号，其余由插件目录设置。

## 创建并检查压缩包 {#create-and-inspect-the-archive}

在新建的 `package/` 目录中按压缩包内的结构放好文件，然后用 Calcite 程序的 `--pack-plugin` 选项打包。该选项会在目录旁写出 `package.calcite` 后退出。如果 `mkdir` 失败，请停止操作，换用新目录。

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

文件列表应当只有以下两条路径，不能有 `package/` 前缀：

```text
plugin.toml
native/linux-x64.so
```

## 选择目标平台 {#choose-the-target}

Calcite 根据服务器的操作系统和 CPU 精确匹配路径。要在同一个包中支持多个平台，请在打包前将为各平台分别编译的库复制到 `package/native/` 下的对应路径。重命名库文件不会改变其目标平台。

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## 接受的格式和名称 {#accepted-form-and-names}

`--pack-plugin` 会打包 `plugin.toml`、`plugin.wasm`、`pack.mcmeta` 以及 `native/`、`src/`、`data/`、`assets/` 目录，跳过名称以 `.` 开头的条目，例如 `.gitkeep`、`.DS_Store` 或 `.git/`。遇到未跳过的链接或其他特殊文件、`native/` 中直接存放的 `.so`、`.dll` 或 `.dylib` 以外的文件，或者不是 UTF-8 的 `plugin.toml` 时会停止。打包结束前不要修改该目录：期间被替换为链接的文件，可能会以链接指向的文件被打包。

只有当包中的每条路径都符合以下规则时，Calcite 才会加载该插件包：

- 以 `/` 分隔的每一部分只包含 ASCII 字母、数字、`.`、`_` 和 `-`，且不以 `.` 开头或结尾。
- 任何部分都不是 Windows 设备名（`CON`、`PRN`、`AUX`、`NUL`、`COM0` 到 `COM9`、`LPT0` 到 `LPT9`），无论是否带扩展名。
- 每一部分最多 100 字节，整条路径最多 200 字节。
- 不能有仅大小写不同的两条路径或两个目录，也不能有在不区分大小写时与目录同名的文件。

插件目录只接受 `--pack-plugin` 写出的格式的压缩包。用其他 zip 工具制作的压缩包即使内容相同也会被拒绝。此外，在插件目录中，`plugin.toml` 的 `version` 最多 128 字节。插件目录最多接受 8192 个文件，打包后和解压后都不超过 128 MiB（134217728 字节），`plugin.toml` 和 `pack.mcmeta` 各不超过 16 KiB（16384 字节）。`--pack-plugin` 最多打包 65534 个文件，每个文件不超过 128 MiB（134217728 字节），`plugin.toml` 和 `pack.mcmeta` 各不超过 1 MiB（1048576 字节），打包后和解压后都不超过 512 MiB；包每超过一项插件目录的上限，就会显示一条对应的警告。

## 安装并检查信任设置 {#install-and-check-trust}

商店中的插件用 `/plugin install` 安装（见[安装插件](../guide/installing-plugins.md)）。要测试自己的插件包，请停止服务器后，只将 `package.calcite` 复制到服务器目录下的 `plugins/hello.calcite`，不要解压。为免重复发现同一插件，请将相同 ID 的独立库文件、源码目录和旧版插件包放在 `plugins/` 之外。

启动服务端。默认情况下，未列入信任列表的包如果带有 `plugin.wasm` 就运行它，否则运行原生库。启用 `require-trusted-plugins=true` 时，若要允许运行原生库，请将清单中的 ID 加入 `trusted-plugins`，或通过 `wasm-plugins` 选择 WASM 构建。`trusted-source-plugins` 只允许在本地以 `--safe-only` 从源码构建。见 [calcite.properties](../guide/configuration.md#plugins)。

原生代码没有沙箱隔离，打开库文件时就可能开始执行。默认情况下，插件会获得它申请的能力，但 `ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` 和 `plugins/capabilities.toml` 中 `deny` 列出的能力除外。设为 `require-trusted-plugins=true` 时，`trusted-plugins` 会授予插件申请的除 `session_op`、`action_audit`、`udp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate`、`mine_as_player` 和 `protect_mining` 外的全部能力。它信任的是 ID，而非特定文件。安装任何原生二进制文件之前都要先验证，替换文件时也一样。

## 玩家头衔 {#player-ranks}

原生和 WASM 插件可使用 `player_join` 或全局 `tick_start`。成功回调中的更改会在游戏刻开始前依次生效。请使用事件或 `server_players` 提供的玩家句柄。每项临时设置只有最后写入的插件才能清除。

- 申请 `virtual` 后，`player_set_prefix(player, "[Mod] ")` 可为签名聊天中的发送者名称和玩家列表中的名称添加前缀，并在头顶名称上方显示独立标签。签名正文和队伍规则不变。传入 `""` 即可清除。`player_set_suffix(player, " *")` 在名称之后做同样的事，在标签中则紧跟在前缀之后。
- 申请 `world_write` 后，用 `team_create("blue")` 和 `team_format("blue", 9, "[B] ", "!")` 创建并设置持久队伍。`player_set_team(player, "blue")` 会替换原队伍，传入 `""` 即可退队。`team_remove("blue")` 会删除队伍。颜色范围为 0 到 15，-1 表示重置。
- 使用 `player_set_op_level` 须申请 `session_op`。仅有 `player_admin` 不够。设为 `require-trusted-plugins=true` 时，名为 `ranks` 的插件还需要在 `plugins/capabilities.toml` 的 `[plugins.ranks]` 下设置 `grant = ["session_op"]`。`player_set_op_level(player, 0)` 暂停管理员权限。等级 1 到 4 可授予执行命令的权限，某些命令能造成持久更改。调用 `player_clear_op_level(player)`、断开连接或卸载插件时，会恢复 `ops.json` 中的当前等级。临时等级不会保存。

## 通过 MCP 发布 {#publish-through-mcp}

连接智能体、从 GitHub Actions 发布以及读取商店的方法见[插件商店 API](store-api.md)。

登录目录账号后签发创作者密钥。HTTP 客户端向 `POST /mcp` 发送 Bearer 令牌。若使用 stdio，运行 `calx build src/directory/agent.calx -o build/directory-agent`。提供完整的 MCP URL、密钥文件的绝对路径和专用可信包目录的绝对路径。除本机环回外，请使用 HTTPS。

用 `create_project` 创建私有草稿，编辑或上传前用 `get_project` 读取当前修订号。用 `upload_release` 发送 Base64 归档，或用 stdio 的 `upload_file` 指定 `.calcite` 文件名。通过 MCP 发送的归档最大为 50 MiB（52428800 字节），更大的归档请在 Creator Studio 上传。草稿不会保留插件 ID，也不会更改签名后的目录条目。

用 `update_project` 修改条目名称、摘要、Markdown 描述、分类、标签、链接和各语言译文（`en`、`zh`、`ja`、`es`、`pt`、`nb`、`sv`、`de`、`pl`）。在有版本获批之前，还可以把 `kind` 在 `plugin` 和 `port` 之间更改。`delete_project` 会删除你的草稿，并撤回该项目审核中的提交；有版本获批后，它只删除草稿。`withdraw_release` 按 `sha256` 撤回一个审核中的提交，之后可以再次提交同一个归档。如果你没有草稿，也没有版本获批，它的条目会保留为草稿。在 Creator Studio 中，用版本旁的**撤回**完成同样的操作，在有版本获批之前也可以用**移除项目**。`take_out_of_store` 按 `sha256` 将一个已发布的版本移出商店；不提供 `sha256` 时，会移出整个插件，并撤回你为它提交的审核中的内容。除非把 `confirm` 设为 `true`，否则它不做任何更改，只说明会移出哪些版本、哪些插件需要它们，以及之后商店提供哪个版本。在 Creator Studio 中，使用版本旁或项目顶部的**移出商店**。已安装的服务器可以继续使用。此操作无法撤销，该版本号也不能再用于其他归档，但之后可以发布更高的版本。版本的类型和分类来自归档，因此更改后请提交包含新 `plugin.toml` 的归档。用 `list_releases`、`get_release` 和 `list_events` 查看审核状态与反馈。只有商店管理员可以批准或发布版本。

首个版本获批后，用 `list_media` 查看媒体的摘要值和审核状态。用 `upload_media` 提交 `icon` 图标、`gallery` 图片或 `trailer` 视频，提供一个可直接访问、不重定向的公开 HTTPS `url`，或提供 `base64` 字符串。图片需要 `alt` 文本。媒体仍须审核，除非商店管理员已认证你的账号：已认证账号上传的版本和媒体会直接获批并发布。以 PNG 提交的像素画会按整数倍放大，保持清晰。新图标或视频获批后会替换旧文件。更换图库图片时先上传新图，再用 `delete_media` 删除旧图；图库已满时先删除一张。用 `order_media` 按摘要值调整图片顺序，用 `focus_media` 设置横幅裁剪位置。
