<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.nb.md">Norsk</a> · <a href="README.sv.md">Svenska</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

一个使用 [Calx](https://calxlang.com) 从零编写的 Minecraft Java 版 26.4.1 服务端。

## 开发进度

**阶段 7：正在开发插件支持。** 原生 Calx 插件和在沙盒中运行的 WebAssembly 插件共用 `calcite_v1` API。插件已经可以保存数据、调度任务、发送消息和修改玩家物品栏。游戏事件、插件热重载和插件目录仍在开发中。

**阶段 0 至 6 均已通过验收。** 玩家可以使用原版客户端加入开启在线验证的服务器并使用签名聊天。[对照测试平台](../../rig/README.md)通过录制的会话，将生物 AI、红石、流体、战斗、物品和命令的行为与原版进行对比。

**并行处理。** 世界生成、光照计算、区块读写、数据包编码、压缩和存盘都在 tick 线程之外执行。目前服务端仍将整个世界作为一个区域进行模拟。多区域并行模拟仍在开发中。

## 基准测试

以下[测试数据](../../bench/README.md)来自搭载 i9-13900K 的 Linux 机器。原版地形世界生成（Calcite 与 Pumpkin）和光照基准测试基于 Minecraft 26.4.1；Terralith + Terratonic 对比和 Java 服务端基线基于 26.3。

- **世界生成与原版一致。** 主世界、下界和末地均通过对照测试平台种子网格上的世界生成套件。在启用 Terralith 和 Terratonic 时，抽样的 264 个区块中每一个都包含原版应有的内容；仅有的差异方块取决于区块装饰的先后顺序，而这一点在原版中本身也不固定。
- **世界可双向互通。** 存档可在原版与 Calcite 之间无损来回迁移，且世界生成、光照与区块 I/O 在同一输入日志下于单线程与多线程产生完全相同的结果。
- **区块生成速度：** 在 Linux 下 3 轮轮换中位数的[世界生成基准测试](../../bench/README.md#worldgen-benchmark)中，不加载数据包（Minecraft 26.4.1）时，Calcite 通过完整服务端预生成区块的速度在单线程下为 599.2 区块/秒，8 线程下为 3,720.7，32 线程下为 5,538.9（同为 26.4.1 的 Pumpkin 为 128.8、518.9 和 1,346.2；26.3 的 Java 基线中 C2ME 为 82.8、664.6 和 1,265.4，Paper 为 90.1、668.2 和 796.9，原版为 63.1、229.6 和 253.0）。在 26.3 下启用 Terralith 和 Terratonic（按 C2ME 基准配置搭建）时，Calcite 为 239.5、1,398.0 和 1,771.6（对比 C2ME 57.2、442.8 和 848.7，Paper 60.9、369.3 和 398.7，原版 40.4、86.5 和 90.2）。
- **真实客户端表现：** Mojang 官方客户端在视距 32 下加入新世界时，全部 3,725 个区块在 3.2 秒内加载完毕。以原版 25 倍速度（每秒 269 格）飞行时，视野内区块完整率平均为 98.4%，最低不低于 93.6%。
- **内存占用：** 服务端空闲时占用 176 MiB，一名静止的 32 视距玩家在线时为 791 MiB，该玩家以 25× 速度飞行时峰值不超过 1,365 MiB。
- **光照引擎**在对照测试平台的地形负载上比原版快 2.4 到 3.7 倍，且光照值精确到半字节（nibble）一致。

文档和提交中的 CAL-163（Calcite）、CLX-580（Calx）等任务编号仅供内部使用。问题和需求请提交到 [GitHub Issues](https://github.com/ellipog/calcite/issues)。各阶段验收门控见[构建计划](../PLAN.md)。

## 下载

目前尚未发布正式版本。每晚都会为测试通过的最新提交构建 Windows、Linux 和 macOS（x86-64 与 ARM64）版本：[calcitemc.com/download](https://calcitemc.com/download) 或 [GitHub Releases](https://github.com/ellipog/calcite/releases)。这些属于开发构建，用它们打开存档前请先备份世界。在 Linux 上，服务端需要 glibc 和带 CA 证书的 libcurl，精简容器镜像默认通常不包含这些依赖（[安装说明](../guide/start.md#download-a-nightly)）。[快速开始](../guide/start.md)介绍了如何启动服务端或自行从源码构建。

## 文档

- [运行 Calcite](../guide/README.md)：构建和启动服务端、配置项、代理、控制台、录制以及迁移世界
- [Docker 与托管面板](zh-CN/docs/guide/docker.md)：Docker 镜像、Docker Compose，以及 Pterodactyl 和 Pelican 的 egg
- [构建计划](../PLAN.md)：各阶段、任务与验收门控
- [决策日志](../decisions.md)：已确定的所有设计决策及原因
- [预生成区块](../pregen.md)：内置类似 Chunky 的 `/pregen` 命令
- [编写第一个 Calx 插件](zh-CN/docs/plugins/first-plugin.md) · [打包插件](zh-CN/docs/plugins/packaging.md) · [API 参考](../plugins/api/README.md)
- [源代码](../../src/README.md)：Calcite 的各 Calx 模块及其测试
- [对照测试平台](../../rig/README.md)：Calcite 如何逐比特与原版进行一致性校验
- [基准测试](../../bench/README.md)：每次提交的 100 玩家服务端计时；加载与不加载 Terralith、Terratonic 时与 Pumpkin、原版、Paper、C2ME 的世界生成对比；Mojang 官方客户端加入与飞行时的加载及内存数据；以及与原版的光照引擎对比
- [数据生成器与数据表](../../oracle/datagen/README.md)：从原版 JAR 生成、供 Calcite 代码生成器读取的数据表
- [网站](../../site/README.md)：基于上述文件构建的官方网站与品牌规范

## 许可证

Calcite 基于 [MIT 许可证](../../LICENSE)开源。

插件 API 和示例插件同样采用 MIT 许可，因此插件可自由选择任意许可证。编写 Calcite 所用的语言 Calx 也采用 MIT 许可。[NOTICE](../../NOTICE) 列出了采用其他许可证的全部内容，[CONTRIBUTING](../../CONTRIBUTING.md) 说明了贡献方式。

Calcite 不包含任何 Mojang 代码或资源文件。它从 Mojang 官方客户端 JAR 中读取原版数据：如果本机已安装游戏则直接读取现有副本，否则会在首次启动时仅下载 JAR 中包含数据表的部分。
