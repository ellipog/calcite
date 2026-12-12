<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

一个使用 [Calx](https://calxlang.com) 从零编写的 Minecraft Java 版服务端。

目标：

- **插件开发。** 全速运行的原生 Calx 插件与沙盒化的 WASM 扩展，均基于同一套有完整文档的宿主 API 构建。
- **性能。** 世界生成、光照、区块 I/O、数据包编码、压缩与存盘在 tick 线程之外跨核心并行运行，且单线程与 32 线程产出完全一致。模拟 tick 本身仍在单线程运行，锁步并行区域 tick 仍在规划中。
- **原版一致性。** 世界生成逐方块对齐，游戏行为逐比特通过对照测试平台（oracle rig）与原版校验。原版缺陷与漏洞会被修复并记录。

当前进度：阶段 0 至阶段 5 已通过里程碑验收，阶段 6（模拟系统）正在推进中，包括生物与 AI、红石、流体、战斗、物品使用、全局系统以及原版命令，每一项都在对照测试会话中与原版直接比对。阶段 5 之前已完成架构设计、对照测试平台、从原版 JAR 生成的数据表、Calx 编译器核心以及网络协议：Mojang 官方客户端可以以在线模式加入、移动并进行签名聊天，登录与配置测试集与原版逐包一致，录制的会话可精确回放。在阶段 3 的 tick 循环基准测试中，Calx 的耗时约为其 Rust 参考实现的 0.7×（[测试结果](https://github.com/ellipog/calx#performance)）。

阶段 5 完成了世界系统：区块、存储、区域与世界生成。在[基准测试](../../bench/README.md)的参考机器（i9-13900K）上：

- **世界生成与原版一致。** 主世界、下界和末地均通过对照测试平台种子网格上的世界生成套件。在启用 Terralith 和 Terratonic 时，抽样的 264 个区块中每一个都包含原版应有的内容；仅有的差异方块取决于区块装饰的先后顺序，而这一点在原版中本身也不固定。
- **世界可双向互通。** 存档可在原版与 Calcite 之间无损来回迁移，且世界生成、光照与区块 I/O 在同一输入日志下于单线程与多线程产生完全相同的结果。
- **区块生成速度：** 在按 C2ME 基准配置搭建的[世界生成基准测试](../../bench/README.md#worldgen-benchmark)中（Minecraft 26.3，Linux 下 3 轮轮换中位数，启用 Terralith 和 Terratonic），Calcite 通过完整服务端预生成区块的速度在单线程下为 239.5 区块/秒，8 线程下为 1,398.0，32 线程下为 1,771.6。在同一台机器上，C2ME 为 57.2、442.8 和 848.7，Paper 为 60.9、369.3 和 398.7，原版为 40.4、86.5 和 90.2。在不加载数据包时，Calcite 单线程可达 484.9 区块/秒，32 线程可达 3,824.4 区块/秒（对比 C2ME 82.8 与 1,265.4、Paper 90.1 与 796.9、原版 63.1 与 253.0）。
- **真实客户端表现：** Mojang 官方客户端在视距 32 下加入新世界时，全部 3,725 个区块在 3.2 秒内加载完毕。以原版 25 倍速度（每秒 269 格）飞行时，视野内区块完整率平均为 98.4%，最低不低于 93.6%。
- **内存占用：** 服务端空闲时占用 176 MiB，一名静止的 32 视距玩家在线时为 791 MiB，该玩家以 25× 速度飞行时峰值不超过 1,365 MiB。
- **光照引擎**在对照测试平台的地形负载上比原版快 1.4 到 1.6 倍，且光照值精确到半字节（nibble）一致。

Acta 看板：aaen-studios/calcite（[打开](https://acta.aaenz.no/aaen-studios/calcite)）。Calx 有独立看板 aaen-studios/clx（[打开](https://acta.aaenz.no/aaen-studios/clx)）。各阶段验收门控均在此追踪。

## 下载

目前尚未发布正式版本。每晚都会为测试通过的最新提交构建 Windows、Linux 和 macOS（x86-64 与 ARM64）版本：[calcitemc.com/download](https://calcitemc.com/download) 或 [GitHub Releases](https://github.com/ellipog/calcite/releases)。这些属于开发构建，用它们打开存档前请先备份世界。在 Linux 上，服务端需要 glibc 和带 CA 证书的 libcurl，精简容器镜像默认通常不包含这些依赖（[安装说明](../guide/start.md#download-a-nightly)）。[快速开始](../guide/start.md)介绍了如何启动服务端或自行从源码构建。

## 文档

- [运行 Calcite](../guide/README.md)：构建和启动服务端、配置项、代理、控制台、录制以及迁移世界
- [构建计划](../PLAN.md)：各阶段、任务与验收门控
- [决策日志](../decisions.md)：已确定的所有设计决策及原因
- [预生成区块](../pregen.md)：内置类似 Chunky 的 `/pregen` 命令
- [宿主 API 草案](../../plugins/api/HOST_API.md)：插件接口约定
- [源代码](../../src/README.md)：Calcite 的各 Calx 模块及其测试
- [对照测试平台](../../rig/README.md)：Calcite 如何逐比特与原版进行一致性校验
- [基准测试](../../bench/README.md)：每次提交的 100 玩家服务端计时；加载与不加载 Terralith、Terratonic 时与原版、Paper、C2ME 的世界生成对比；Mojang 官方客户端加入与飞行时的加载及内存数据；以及与原版的光照引擎对比
- [数据生成器与数据表](../../oracle/datagen/README.md)：从原版 JAR 生成、供 Calcite 代码生成器读取的数据表
- [网站](../../site/README.md)：基于上述文件构建的官方网站与品牌规范

## 许可证

Calcite 基于 [MIT 许可证](../../LICENSE)开源。

插件 API 和示例插件同样采用 MIT 许可，因此插件可自由选择任意许可证。编写 Calcite 所用的语言 Calx 也采用 MIT 许可。[NOTICE](../../NOTICE) 列出了采用其他许可证的全部内容，[CONTRIBUTING](../../CONTRIBUTING.md) 说明了贡献方式。

Calcite 不包含任何 Mojang 代码或资源文件。它从 Mojang 官方客户端 JAR 中读取原版数据：如果本机已安装游戏则直接读取现有副本，否则会在首次启动时仅下载 JAR 中包含数据表的部分。
