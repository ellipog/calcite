---
title: 运行 Calcite
description: 用 Calcite 运行 Minecraft 服务器的指南。包括安装、好友联机、从原版或 Paper 迁移、Docker、Pterodactyl、卡顿、插件和设置。
---

# 运行 Calcite

## 目前支持的功能 {#what-works-today}

Calcite 已通过其[开发计划](../../../../PLAN.md)中第 0 至第 6 阶段的验收门槛。第 7 阶段（插件）还有两项未通过：插件目录收录服务端模组移植，以及由插件自行存储世界。Minecraft: Java Edition 客户端目前可以：

- 在服务器列表中发现并加入服务器，支持连接 Mojang 账号服务的正版验证模式与离线模式，支持直连或经由 Velocity 代理连接；
- 进行聊天，且按原版规则校验签名聊天；
- 探索与原版生成结果一致的主世界、下界与末地，支持 Terralith 等数据包，服务端按原版格式保存和加载世界；
- 按原版规则进行生存游玩：破坏、放置与使用方块和物品，背包与容器、合成、烧炼、酿造、附魔与交易；生物 AI、繁殖与自然生成；红石、流体与方块刻；战斗、状态效果、战利品与进度；袭击、末影龙与凋灵。

测试框架会逐数据包地将上述每项行为与原版服务端进行比对；Calcite 刻意保留的[行为差异](../../../../../rig/differences/README.md)均有记录。原版命令均可使用，包括 `ban`、`whitelist` 与 `op`，并支持数据包的函数、谓词、物品修饰器、配方以及 `/reload` 与 `/datapack`。遇到 Calcite 尚未实现的特性时，控制台会在触发处输出 `… isn't in Calcite yet`。[插件](installing-plugins.md)可以用 `/plugin` 安装。

在 Linux 和 macOS 上，服务端重启切换至新构建时玩家不会断线，遇到崩溃时也能保持连接且最多仅损失约四分之一秒的游戏进度：详见[重启、崩溃与托管](../hosting.md)。

## 页面目录 {#pages}

1. [快速开始](start.md)
2. [开 Minecraft 服务器与好友联机](friends.md)
3. [从原版或 Paper 迁移](vanilla.md)
4. [配置](configuration.md)
5. [Minecraft 服务器需要多少内存？](server-ram.md)
6. [重启、崩溃与托管](../hosting.md)
7. [如何在不踢出玩家的情况下重启 Minecraft 服务器](restart-without-kicking.md)
8. [用 Docker 运行 Minecraft 服务器](docker.md)
9. [Pterodactyl 与 Pelican 的 egg](pterodactyl.md)
10. [如何解决服务器卡顿](lag.md)
11. [分析服务器卡顿](profiling.md)
12. [如何预生成区块](../pregen.md)
13. [在代理后运行](proxies.md)
14. [用一个端口开多个服务器](network.md)
15. [如何让旧版本的 Minecraft 加入你的服务器](older-versions.md)
16. [如何在 Minecraft 服务器上防止矿透](stop-xray.md)
17. [控制台](console.md)
18. [安装插件](installing-plugins.md)
19. [如何搭建带插件的机械动力（Create）服务器](create-server.md)
20. [如何在服务器上使用 Distant Horizons](distant-horizons.md)
21. [录制与回放](recording.md)
22. [世界与生成器的地图](maps.md)
23. [如何不用 Java 制作 Minecraft 插件](plugin-without-java.md)
24. [编写第一个原生 Calx 插件](../plugins/first-plugin.md)
