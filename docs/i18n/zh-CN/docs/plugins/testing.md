---
title: 测试插件
description: 在有玩家的真实服务器上，或仅用宿主，在两种运行时和回放中测试插件。
---

# 测试插件

Calcite 仓库中的 `plugins/test` 是用于测试的包，`plugins/samples/template` 是使用它的小插件。一条命令就能构建插件的原生版和 WASM 版，然后为每个测试启动单独的服务器和世界，并让玩家加入。

## 在真实服务器上测试 {#test-on-a-real-server}

你需要：

- Calcite 仓库的本地副本和 Calx。
- 晚于 2026 年 12 月 29 日的 Calcite 每夜构建版，或 Calcite 1.2 及更高版本，并解压其中的所有文件。压缩包里的 Wasmtime 与服务器放在一起。
- 构建 WASM 版所需的 `wasm-ld`，并放在 `PATH` 中。在 Linux 和 Homebrew 上它随 `lld` 提供，在 Windows 上随 LLVM 提供。

运行模板的测试：

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

使用 `--accept-eula` 表示你同意 [Minecraft 的 EULA](https://aka.ms/MinecraftEULA)。每台电脑只需要一次。

| 参数 | 作用 |
| --- | --- |
| `gift` | 只运行名称中包含此文本的测试 |
| `--native` | 只测试原生版 |
| `--wasm` | 只测试 WASM 版 |
| `--server` | 要使用的 Calcite 服务器。如果省略，则使用变量 `CALCITE` 指定的服务器，或 `PATH` 中的 `calcite` |
| `--limit` | 测试最多可运行的秒数，超时则终止并视为失败，默认为 600 |

只要有测试失败，命令就以状态 1 结束，因此可以直接用于 CI。

### 编写测试 {#write-a-test}

复制 `plugins/samples/template` 来开始编写自己的插件。在 `calx.toml` 中让 `calcite` 指向本地副本的 `plugins/sdk`，在 `tests/calx.toml` 中让 `calcite_test` 指向 `plugins/test`。

测试是一个接收 `Game` 的函数：

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

世界是平坦的，草方块位于 y -61，因此玩家站在 y -60。时间始终是正午，天气始终晴朗。除非测试改变设置，否则不会生成生物，火不会蔓延，作物也不会生长。玩家处于生存模式，不是管理员。在命令中，`bob` 的名字是 `AI-bob`。一个服务器最多有 8 名玩家。

| 目的 | 使用 |
| --- | --- |
| 执行命令 | `g.command`、`g.command_fails`、`g.answers` |
| 让时间流逝 | `g.runs(200)` 以最快速度运行 200 刻 |
| 检查世界 | `g.has_block`、`g.has_entities`、`g.logs` |
| 以玩家身份聊天和使用命令 | `bob.says`、`bob.hears`、`bob.doesnt_hear` |
| 使用菜单 | `bob.sees_menu`、`bob.clicks`、`bob.closes_menu`、`bob.sees_no_menu` |
| 检查玩家 | `bob.has`、`bob.has_health`、`bob.is_at` |
| 移动和建造 | `bob.goes_to`、`bob.breaks`、`bob.holds`、`bob.uses` |
| 使用物品和战斗 | `bob.uses_item`、`bob.uses_on`、`bob.attacks` |
| 检查其他内容 | `g.until("the shop is open", \|game\| ...)` |

检查会一直等到条件成立，最多等待 100 刻。可以用 `ticks` 指定其他数值，例如 `bob.hears("Time's up", ticks: 600)`。`plugins/test/calcite_test.calx` 中有每个函数的说明。

### 文件和重启 {#files-and-restarts}

- `tests/server/` 中的文件会在启动前复制到每个服务器，例如 `tests/server/plugins/welcome/config.toml`。
- `g.writes` 在服务器运行时写入文件。插件在加载时读取配置，因此之后要调用 `g.restarts()`。玩家随后需要用 `bob.joins()` 重新加入。
- `g.restarts()` 会保留世界和已保存的数据，可以用它测试插件记住的内容。
- `g.logs` 只能找到服务器自上次启动以来输出的内容。
- 插件包自带的 `data/` 只在原生版中加载。要在两种版本中测试数据包，请把它的命名空间放在 `tests/server/plugins/<id>/data/` 中，例如 `data/welcome/function/`。

### 测试失败时 {#when-a-test-fails}

输出会显示测试中的行、预期内容和实际内容、前一个步骤，以及插件的日志。服务器文件夹会连同世界和日志一起保留，最后一行会给出它的位置。

如果插件发生 panic 或超出时间限制，即使所有检查都通过，测试也会失败。

## 仅测试宿主 {#test-the-host-alone}

本页其余部分介绍如何在程序中测试插件，不使用服务器。这适用于开发 Calcite 本身，以及服务器无法展示的内容，例如回放。

先完成[编写第一个原生 Calx 插件](first-plugin.md)。使用该指南中的临时目录和 `src/try_hello.calx`，不要在正在运行的服务器的 `plugins` 目录里测试。

世界生成器还可以不写测试程序，直接[绘制和检查](../guide/maps.md#check-a-generator)。

## 检查通知和日志 {#check-notices-and-logs}

用测试插件的配置调用 `PluginHost.start`。启动后和每次被测调用后都取出通知。如果收到 `Notice.Refused` 或 `Notice.Faulted`，就让测试失败。检查 `Notice.Loaded` 中的插件和版本是否正确，再检查 `Notice.Log` 中的插件 ID 和消息。对 `hello`，预期版本是 `0.1.0`，消息是 `Hello from Calx!`。比较这些字段，不要比较格式化后的控制台行或时间戳。最后关闭宿主。

[live 实例](live-instance.md#testing)需要有世界的服务器，因此请在测试服务器上通过命令测试它。

## 录制和回放 {#record-and-replay}

测试回放时，用 `PluginHost.before_packs_with_inputs` 和用于录制的 `Link` 启动宿主。用录制结果创建用于回放的 `Link`，再启动一个新宿主，提供相同的输入。重新检查结果和通知，并断言回放已读完记录的判定。如果行为取决于超时，注入测试时钟，不要等机器变慢。

## 在两种运行时中执行同一个测试 {#run-the-same-test-in-both-runtimes}

在 Calcite 仓库根目录运行时钟回放测试。测试运行器分别构建原生和 WASM 测试插件，每种运行时使用单独的子进程，因此 Windows 可以在清理文件前释放原生库。

先下载锁定版本的原版服务器 JAR。

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

将 `wasm-ld` 加入 `PATH`，并按[构建 WASM 插件](wasm.md)的说明准备 Wasmtime。确认测试实际运行了两种运行时：应看到 `native ok` 和 `wasm ok`，且没有跳过 Wasmtime 的提示。`src/test/plugin_clock_replay.calx` 演示了如何检查加载的插件、触发调用，并比较录制与回放中的判定。
