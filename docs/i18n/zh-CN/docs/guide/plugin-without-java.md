---
title: 如何不用 Java 制作 Minecraft 插件
description: 不写 Java 也能为 Minecraft 服务器添加功能的四种办法：数据包、Skript、Kotlin 和 Calcite，并制作第一个带命令和加入消息的插件。
---

# 如何不用 Java 制作 Minecraft 插件

| 办法 | 适用于 | 你要写什么 |
| --- | --- | --- |
| [数据包](#data-packs) | 任何 Java 版服务器 | Minecraft 命令和 JSON |
| [Skript](#skript) | Paper | 英语句子 |
| [Calcite 插件](#a-plugin-for-calcite) | Calcite | Calx，或其他能生成 WebAssembly 的语言 |
| Kotlin | Paper | Kotlin，使用与 Java 插件相同的 API |

如果 Minecraft 自带的命令就能做到，请使用数据包。它在任何服务器上都能用，也不需要其他程序。

## Calcite 插件 {#a-plugin-for-calcite}

这个插件会更改有人加入时的消息，并添加一个掷骰子的命令。服务器会在启动时为你构建它。它在 Linux 上的 Calcite 1.0.0 中试用过。

### 准备 {#get-ready}

1. [安装 Calcite](start.md) 并启动一次。
2. 在同一台机器上[安装 Calx](https://calxlang.com/guide/install/)，也就是编写 Calcite 所用的语言。安装后打开一个新的终端。
3. 在服务器的文件夹中，获取构建插件所需的文件。请把两处 `1.0.0` 都换成你的 Calcite 版本：

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. 在 `calcite.properties` 中设置这两项：

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### 编写 {#write-it}

创建文件夹 `plugins/greeter`，放入下面三个文件。

`plugin.toml` 说明插件是什么，以及它可以做什么：

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` 说明用什么来构建它：

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` 是插件本身：

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### 运行 {#run-it}

在控制台输入 `restart`。日志会显示：

```text
Loaded plugin greeter 0.1.0 (native)
```

在控制台输入 `roll`，或在游戏中输入 `/roll`：

```text
You rolled 3
```

### 修改 {#change-it}

把 `You rolled {n}` 改成别的内容并保存文件。然后输入：

```text
plugin reload greeter
```

大约一秒后新版本就会生效，玩家保持在线。如果构建失败，旧版本会继续运行，日志会说明哪里出了问题。

### 接下来 {#go-on-from-here}

- [插件能做什么](../../plugins/api/HOST_API.md)，每个部分都有指南：[命令](../plugins/commands-and-permissions.md)、[事件](../plugins/events.md)、[保存数据](../plugins/data-and-config.md)、[菜单](../plugins/inventories.md)。
- [示例插件](../../plugins/samples/README.md)：家、传送请求、聊天过滤器和空投补给。
- 为其他服务器和[插件商店](https://calcitemc.com/zh/plugins)[打包插件](../plugins/packaging.md)。

### 其他语言 {#other-languages}

Calcite 插件也可以是 [WebAssembly 模块](../plugins/wasm.md)，任何能生成这种模块并调用 C 函数的语言都可以。[Ridgeline](https://github.com/nyxiereal/Ridgeline) 就是用 C 编写的。这些函数在 `plugins/sdk/include/calcite_v1.h` 中。

## 数据包 {#data-packs}

数据包是放在世界的 `datapacks` 文件夹中的一个文件夹，里面是文本文件。它可以添加配方、战利品、进度和函数，函数是在某件事发生时运行的一组命令。Minecraft Wiki 有一篇[指南](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack)。数据包在 Calcite 上同样可用。

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) 是一个 Paper 插件，用来运行以句子写成的脚本，例如 `send "Hello" to player`。把脚本放入 `plugins/Skript/scripts`，然后输入 `skript reload all`。截至 2026 年 12 月 27 日，它的最新版本适用于 Minecraft 26.3。
