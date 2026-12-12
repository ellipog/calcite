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

## 创建并检查压缩包 {#create-and-inspect-the-archive}

使用 Info-ZIP 的 `zip` 和 `unzip` 执行以下命令。每次都要新建 `package/` 目录，因为更新现有 ZIP 可能会留下旧的二进制文件。如果 `mkdir` 失败，请停止操作，换用新目录。

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
(cd package && zip hello.calcite plugin.toml native/linux-x64.so) &&
unzip -t package/hello.calcite &&
unzip -Z1 package/hello.calcite &&
unzip -p package/hello.calcite plugin.toml
```

确认完整性检查通过，且输出的清单与原件一致。文件列表应当只有以下两条路径，不能有 `package/` 前缀：

```text
plugin.toml
native/linux-x64.so
```

## 选择目标平台 {#choose-the-target}

Calcite 根据服务器的操作系统和 CPU 精确匹配路径。要在同一个包中支持多个平台，请将为各平台分别编译的库复制到对应路径，并在 `zip` 命令中逐一列出。重命名库文件不会改变其目标平台。

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## 安装并检查信任设置 {#install-and-check-trust}

停止服务器后，只将 `package/hello.calcite` 复制到服务器目录下的 `plugins/hello.calcite`，不要解压。为免重复发现同一插件，请将相同 ID 的独立库文件、源码目录和旧版插件包放在 `plugins/` 之外。

如果 Calcite 拒绝加载预编译库，请在 [calcite.properties](../guide/configuration.md) 中核对清单里的 ID。启用源码编译后，`trusted-source-plugins` 允许在本地使用 `--safe-only` 编译，但不允许加载预编译库，即使使用 `--dev` 也不例外。

打开库文件时就可能执行原生代码。`trusted-plugins` 会授予插件请求的除 `session_op` 外的全部能力，且信任的是 ID，而非特定文件。只有确认该二进制文件可信时，才将其 ID 加入以逗号分隔的列表（列表为空时写作 `trusted-plugins=hello`）。每次替换文件后，请先验证新文件再重启。查看启动日志，确认 `hello` 使用原生运行时加载。

## 玩家头衔

原生和 WASM 插件可使用 `player_join` 或全局 `tick_start`。成功回调中的更改会在游戏刻开始前依次生效。请使用事件或 `server_players` 提供的玩家句柄。每项临时设置只有最后写入的插件才能清除。

- 申请 `virtual` 后，`player_set_prefix(player, "[Mod] ")` 可为签名聊天中的发送者名称和玩家列表中的名称添加前缀，并在头顶名称上方显示独立标签。签名正文和队伍规则不变。传入 `""` 即可清除。
- 申请 `world_write` 后，用 `team_create("blue")` 和 `team_format("blue", 9, "[B] ", "!")` 创建并设置持久队伍。`player_set_team(player, "blue")` 会替换原队伍，传入 `""` 即可退队。`team_remove("blue")` 会删除队伍。颜色范围为 0 到 15，-1 表示重置。
- 名为 `ranks` 的插件须申请 `session_op`，并在 `plugins/capabilities.toml` 的 `[plugins.ranks]` 下设置 `grant = ["session_op"]`。仅有 `player_admin` 不够。`player_set_op_level(player, 0)` 暂停管理员权限。等级 1 到 4 可授予执行命令的权限，某些命令能造成持久更改。调用 `player_clear_op_level(player)`、断开连接或卸载插件时，会恢复 `ops.json` 中的当前等级。临时等级不会保存。
