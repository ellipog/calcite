<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite 是一个具备完整原版一致性的 Minecraft: Java Edition 26.4.1 服务端，使用 [Calx](https://calxlang.com) 从零编写。玩家用普通的游戏客户端就能加入，游玩体验与 Mojang 官方服务端一致，同时读写相同的世界、数据包和 `server.properties`。

[下载](https://calcitemc.com/zh/download) · [文档](https://calcitemc.com/zh/docs) · [插件](https://calcitemc.com/zh/plugins) · [统计](https://calcitemc.com/zh/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · 简体中文 · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## 功能

- **生存：** 生物、战斗、红石、种植、交易、附魔、袭击、下界、末地和 Boss，都与原版一样。
- **世界：** 相同的种子生成与原版相同的地形。世界可以[从原版迁移到 Calcite，也可以再迁回去](https://calcitemc.com/zh/docs/vanilla#moving-a-world)。迁移前请先备份。
- **命令和数据包：** 支持原版命令，以及包含函数、配方、战利品表和世界生成的数据包。
- **账号和聊天：** 支持使用 Mojang 账号的在线模式、签名聊天和 Velocity 代理。
- **重启：** 在 Linux 和 macOS 上，服务端重启或切换到新版本时，玩家不会断开连接。
- **崩溃：** 在 Linux 和 macOS 上，服务端会自动重新启动，玩家[约一秒后](https://calcitemc.com/zh/docs/hosting#what-a-crash-costs-a-player)就能回到世界中，无需重新加入。
- **插件：** 通过 Calcite 自己的 API 支持原生插件，以及在沙盒中运行的 WebAssembly 插件。插件可以添加方块、物品和世界，也可以[替换地形、生物 AI、战斗等](zh-CN/docs/plugins/providers.md)。服务端运行时可以重新加载插件，为 Calcite 1.0 编写的插件在所有 1.x 版本中都能继续使用。
- **托管：** 提供 Windows、Linux 和 macOS 版本、Docker 镜像、Pterodactyl 和 Pelican 的 egg、区块预生成和性能分析器。

## 限制

- **所有实体的 tick 由一个线程执行**，与原版相同。区块的生成、光照计算、加载和保存，以及数据包的编码和压缩，都在其他线程上进行。有三个或更多处理器时，如果玩家相距较远，自然生成、随机刻以及雨雪也在其他线程上进行。设置 [`parallel-regions=false`](https://calcitemc.com/zh/docs/configuration#multithreading) 后，这几项也只用一个线程。
- **为其他服务端编写的插件和模组无法直接在 Calcite 上运行。** 这包括 Bukkit、Spigot 和 Paper 插件，以及 Fabric、Forge 和 NeoForge 模组。针对 Bukkit 和 Paper 插件的[转换工具](../../tools/jar2calcite.calx)正在开发中。目前能用的插件还很少，加上 `--inspect` 可以查看某个插件还缺少什么。
- **在 Windows 上**，重启后所有玩家都需要重新连接；服务端崩溃后会保持停止状态，直到你重新启动它。

## 运行服务端

一条命令即可下载最新的每夜构建、完成校验，并通过几个问题（英文，包括 Minecraft 的 EULA）完成设置。

在 Windows 的 PowerShell 中：

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

在 Linux 上：

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

除非你选择稳定版，否则安装程序会使用每夜构建。每夜构建每晚根据最新的改动生成。如果比起最新功能，你更想要一个一段时间以来只做过修复的版本，请选择稳定版。在 Windows 上使用下面的第一条命令，在 Linux 上使用第二条：

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

之后也可以[在两者之间切换](https://calcitemc.com/zh/docs/start#nightlies-and-stable-releases)。

其他人如何加入见[开 Minecraft 服务器与好友联机](zh-CN/docs/guide/friends.md)。以下是手动操作的步骤。

以下命令中的 `eula=true` 表示你同意 [Minecraft 的 EULA](https://aka.ms/MinecraftEULA)。

**Linux 和 macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

ARM64 Linux 对应的文件是 `calcite-linux-arm64.tar.gz`，搭载 Apple 芯片的 Mac 对应 `calcite-macos-arm64.tar.gz`。精简的 Linux 系统可能需要先安装 [libcurl 和 CA 证书](https://calcitemc.com/zh/docs/start#download-a-nightly)。

**Windows**（PowerShell）

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

以上命令获取的是最新的每夜构建。要获取最新的稳定版，请把下载地址中的 `https://calcitemc.com/download/archive/` 换成 `https://calcitemc.com/download/archive/release/`，或使用 Docker 镜像 `ghcr.io/ellipog/calcite:latest`。

首次启动时，服务端会从 Mojang 下载几 MB 的游戏数据，并创建一个新世界。准备就绪后会显示以下内容，此时可以通过 `localhost` 加入：

```text
   calcite   Minecraft 26.4.1 · 就绪耗时 1567.1 ms

  ›  监听地址   localhost:25565
  ›  账号验证   通过 Mojang 正版验证
  ›  世界       Default，视距 10 区块，模拟距离 10 区块
  ›  玩家       最多 20 人
```

[下载页面](https://calcitemc.com/zh/download)提供所有版本，包括适用于不支持 AVX2 的处理器的版本，还可以把你的设置、白名单和管理员一起放进压缩包。[快速开始](zh-CN/docs/guide/start.md)说明了每个步骤，以及如何从源码构建 Calcite。

服务端每小时会告诉 calcitemc.com 一次它正在运行，发送的内容[只有一个随机 ID](https://calcitemc.com/zh/docs/configuration#heartbeat)。在 `calcite.properties` 中设置 `heartbeat=false` 即可关闭。

## 基准测试

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="32 线程下每秒生成的原版地形区块数的条形图。数据见下表。" src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

不同线程数下每秒生成的原版地形区块数：

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| 服务端 | 1 线程 | 8 线程 | 32 线程 |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3,721** | **5,539** |
| Pumpkin | 129 | 519 | 1,346 |
| C2ME | 83 | 665 | 1,265 |
| Paper | 90 | 668 | 797 |
| 原版 | 63 | 230 | 253 |

<!-- /worldgen -->

在搭载 i9-13900K 的 Linux 机器上测得，取 3 轮的中位数。Calcite 使用 Minecraft 26.4.1，Pumpkin 使用 26.4，其他服务端使用 26.3。在 1 线程和 8 线程的测试中，Pumpkin 的整个进程都限制在相应的线程数内，而其他服务端只限制了用于生成的线程。

同一台机器上的其他测试：

| 测试内容 | 结果 |
| --- | --- |
| Mojang 客户端以 32 视距加入新世界（Minecraft 26.4） | 3.2 秒后收到全部 3,725 个区块 |
| 该客户端以每秒 269 格的速度飞行，是正常速度的 25 倍 | 平均拥有视野内 98.4% 的区块，最低不低于 93.6% |
| 服务端内存占用：无人在线时、该玩家静止时、该玩家飞行时的最大值 | 176 MiB、791 MiB 和 1,365 MiB |
| 地形光照计算，与原版光照引擎对比（Minecraft 26.4.1） | 速度为原版的 4.6 倍，光照结果相同 |

目前还没有与其他服务端对比过每个 tick 的耗时。[基准测试页面](../../bench/README.md)提供完整结果和每项测试的运行方法。

## 插件

插件使用 Calx 编写，同一份源码既可以构建为原生库，也可以构建为在沙盒中运行的 WebAssembly 模块。下面这个插件会修改玩家加入时的消息：

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

可以从[编写第一个插件](zh-CN/docs/plugins/first-plugin.md)开始，也可以阅读[示例插件](zh-CN/plugins/samples/README.md)。

## 如何与原版对照

[对照测试平台](../../rig/README.md)在一千多场游戏会话与探测套件中向原版和 Calcite 提供相同的输入，并逐比特比较输出：地形、光照、网络包、生物、红石、流体、战斗、物品、数据包和命令。每个 Pull Request 都会运行可能受其影响的部分。

凡是玩家、农场或数据包能察觉到差异的地方，Calcite 都实现了完整的原版一致性。刻意保留的差异中没有任何一项会改变红石、战斗或生物 AI；每一处有意与原版不同的地方（例如修复的错误和可被利用的漏洞）都记录在[差异列表](../../rig/differences/README.md)中，除此之外的任何差异都是缺陷。

## 文档

**运行服务端：** [快速开始](zh-CN/docs/guide/start.md) · [开 Minecraft 服务器与好友联机](zh-CN/docs/guide/friends.md) · [从原版或 Paper 迁移](zh-CN/docs/guide/vanilla.md) · [配置](zh-CN/docs/guide/configuration.md) · [用 Docker 运行 Minecraft 服务器](zh-CN/docs/guide/docker.md) · [Pterodactyl 与 Pelican 的 egg](zh-CN/docs/guide/pterodactyl.md) · [重启、崩溃与托管](zh-CN/docs/hosting.md) · [如何解决服务器卡顿](zh-CN/docs/guide/lag.md) · [分析服务器卡顿](zh-CN/docs/guide/profiling.md) · [如何预生成区块](zh-CN/docs/pregen.md) · [在代理后运行](zh-CN/docs/guide/proxies.md) · [控制台](zh-CN/docs/guide/console.md) · [录制与回放](zh-CN/docs/guide/recording.md) · [世界与生成器的地图](zh-CN/docs/guide/maps.md)

**编写插件：** [编写第一个插件](zh-CN/docs/plugins/first-plugin.md) · [插件 API（含全部指南）](zh-CN/plugins/api/HOST_API.md) · [API 参考](zh-CN/docs/plugins/api/README.md) · [打包](zh-CN/docs/plugins/packaging.md) · [WebAssembly](zh-CN/docs/plugins/wasm.md) · [测试](zh-CN/docs/plugins/testing.md) · [示例](zh-CN/plugins/samples/README.md)

**参与开发（英文）：** [贡献指南](../../CONTRIBUTING.md) · [源代码](../../src/README.md) · [对照测试平台](../../rig/README.md) · [基准测试](../../bench/README.md) · [数据生成器](../../oracle/datagen/README.md) · [网站](../../site/README.md) · [构建计划](../PLAN.md) · [决策日志](../decisions.md)

## 帮助与贡献

请在 [GitHub Issues](https://github.com/ellipog/calcite/issues) 报告问题和提出功能建议，有疑问可以在 [Discord](https://calcitemc.com/discord) 提问。[CONTRIBUTING](../../CONTRIBUTING.md) 说明了如何提交更改。文档和提交中的 CAL-163、CLX-580 等编号是内部任务编号。

## 许可证

Calcite 是基于 [MIT 许可证](../../LICENSE)的开源软件，[NOTICE](../../NOTICE) 列出了采用其他许可证的内容。插件可以采用任何许可证。

Calcite 不包含任何 Mojang 的代码或资源。它从 Mojang 的客户端 JAR 中读取原版数据：如果已安装游戏，就使用现有的副本，否则只下载 JAR 中的这一部分。

非官方 Minecraft 产品。未经 Mojang 或 Microsoft 批准或与其关联。
