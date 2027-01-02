---
title: 示例扩展
description: 家园传送、聊天过滤器、传送请求、僵尸之心、空投补给和 Keeper 均可用插件 SDK 构建。
---

# 示例扩展

这六个插件可以用插件 SDK 构建为原生库或 WebAssembly。Calcite 会在测试服务器上测试两种构建。[插件宿主 API](../api/HOST_API.md) 及其指南介绍了它们使用的属性和调用。

| 扩展 | 重点验证 | 文件 |
| --- | --- | --- |
| 家园传送 | 命令、按玩家持久化数据、传送 | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| 聊天过滤 | 可取消或修改结果的事件、字符串处理 | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| 僵尸之心 (自定义生物掉落) | 实体与战利品事件、创建自定义物品 | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| 传送请求 (跨区域传送) | 区域实例间消息传递、跨区域移交玩家 | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| 空投补给 (定时世界事件) | 调度器、全局实例、向所有区域广播 | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper（保护、记录和编辑） | 区域保护、变更日志、世界编辑任务的排队与撤销 | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

默认情况下，插件会获得其清单申请的能力。下文提到示例需要授予时，仅指设为 `require-trusted-plugins=true` 的情况。见[能力与预算](../../docs/plugins/capabilities-and-budgets.md)。

家园传送基于 SDK 构建，清单位于 [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml)，包配置位于 [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml)。

聊天过滤器使用 [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) 和 [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml)。在 `chatfilter/` 中运行 `calx build --plugin chatfilter.calx` 或 `calx build --target wasm32 chatfilter.calx`。将二进制文件与 `chatfilter.toml` 一起安装，然后在 `plugins/chatfilter/config.toml` 中设置 `words`、`action`（`mask`、`block` 或 `strike`）、`strikes_to_mute` 和 `mute_minutes`。词表默认为空。掩码改变接收者看到的内容，不会改变其收到的签名文本。管理员可以使用 `/chatfilter mute <player> [minutes]` 和 `/chatfilter unmute <player>`。

## 传送请求 {#teleport-requests}

`/tpa <player>` 请求传送到另一位玩家身边。接收者可以点击接受或拒绝按钮，也可以使用 `/tpaccept [player]` 和 `/tpdeny [player]`。省略名字时处理最新的待定请求。三个命令都需要 `tpa.use`。请求在 `expire_ticks` 后过期（默认为 1200 个服务器刻，约 60 秒）。传送使用接受消息送达时接收者的最新位置，任一玩家已离线则不传送。

[清单](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

僵尸之心会给玩家击杀的僵尸添加一种可食用的红色染料物品作为掉落物。僵尸死亡时玩家手持武器上的抢夺附魔会提高掉落概率。在 `zombieheart/` 中运行 `calx build --plugin zombieheart.calx` 或 `calx build --target wasm32 zombieheart.calx`，然后将二进制文件安装在 [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml) 旁。它需要授予 `registries`。在 `plugins/zombieheart/config.toml` 中设置 `chance`、`looting_bonus` 和 `heal`。

空投补给在在线玩家附近放置战利品箱，移除到期仍未打开的箱子。在 `supplydrop/` 中运行 `calx build --plugin supplydrop.calx` 或 `calx build --target wasm32 supplydrop.calx`。将 [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) 作为 `plugin.toml`，与[构建结果一起打包](../../docs/plugins/packaging.md)。将附带的 `data/` 目录放入原生包，或复制到 `plugins/supplydrop/data/` 供任一运行时使用。设为 `require-trusted-plugins=true` 时，只有插件列在 `trusted-plugins` 中，才会加载包自带的 `data/`。在 `plugins/supplydrop/config.toml` 中设置以刻为单位的 `every` 和 `lifetime`、`min_players`、以方块为单位的 `radius`，以及 `loot`。如果选定的列不可用，空投会改用玩家所在的列。过期的箱子会等到有玩家位于可以编辑它的区域时再移除。

## Keeper {#keeper}

Keeper 使用 `world_guards_set` 保护一个预先配置的长方体区域，并通过 `world_changes_watch` 和 `world_changes_read` 将该世界的每次方块变更写入服务器日志，包括容器和方块实体的内容。它使用 `world_edit` 将单个方块的编辑操作加入队列，`/keeper undo` 则根据撤销记录还原该方块。在 `keeper/` 下运行 `calx build --plugin keeper.calx` 或 `calx build --target wasm32 keeper.calx`，将二进制文件安装到 [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) 所在的目录，然后在 `plugins/keeper/config.toml` 中设置保护区域。启用 `require-trusted-plugins=true` 时，需要在 `plugins/capabilities.toml` 的 `[plugins.keeper]` 下授予 `action_audit` 和 `world_write`。命令使用 `keeper.admin` 权限。有关保护区域、日志行以及保护规则允许和拒绝的操作，请参阅 [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md)。

## Pack links {#pack-links}

Pack links 发布资源包并向玩家提供下载链接。`/pack` 列出资源包，点击即可在浏览器中下载。该命令使用 `packlink.use`。

在 `packlink/` 中使用 `calx build --plugin packlink.calx` 或 `calx build --target wasm32 packlink.calx` 构建 [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx)，并将二进制文件放在 [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml) 旁边。将已打包好的 zip 或包含 `pack.mcmeta` 的目录放入 `plugins/packlink/files/`，并在 `plugins/packlink/config.toml` 中写明名称，例如 `packs = ["blocks.zip", "sounds"]`。玩家从游戏自身的端口下载。参见[资源包](../../docs/plugins/resource-packs.md)。

## Web link {#web-link}

Web link 把本机上某个程序的网页放到玩家加入服务器所用的地址上，并向玩家提供链接。`/web` 显示该链接，点击即可在浏览器中打开。该命令使用 `weblink.use`。

在 `weblink/` 中使用 `calx build --plugin weblink.calx` 或 `calx build --target wasm32 weblink.calx` 构建 [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx)，并将二进制文件放在 [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml) 旁边。在 `plugins/weblink/config.toml` 中设置 `path`（例如 `"/"`）和程序的 `address`（例如 `"127.0.0.1:8000"`）。设为 `require-trusted-plugins=true` 时，需要授予它 `web`。参见[网页](../../docs/plugins/web-pages.md)。

## Servers {#servers}

Servers 让玩家在[群组服](../../docs/guide/network.md)的服务器之间切换。Esc 界面上会多出一个列出其他服务器的按钮，`/server` 显示同一个列表，`/server <id>` 直接前往某个服务器。这些命令使用 `servers.use`。

在 `servers/` 中使用 `calx build --plugin servers.calx` 或 `calx build --target wasm32 servers.calx` 构建 [`servers.calx`](../../../../../plugins/samples/servers/servers.calx)。将二进制文件和 [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) 放入 `network.toml` 旁边的群组服 `plugins/`：所有服务器都会从那里获得它们。在 `plugins/servers/config.toml` 中，`button`、`title` 和 `icon` 设置文字及其旁边的图标，`icons` 为服务器指定图标，例如 `["survival=iron_sword"]`，`hidden` 指定不在列表中显示的服务器。设为 `require-trusted-plugins=true` 时，需要授予它 `player_admin` 和 `virtual`。

## 模组客户端示例 {#modded-client-showcase}

在 `modded_showcase/` 目录用 `calx build --plugin modded_showcase.calx` 或 `calx build --target wasm32 modded_showcase.calx` 构建 [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx)。将二进制文件放在 [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml) 旁。它需要在 `plugins/capabilities.toml` 的 `[plugins.modded_showcase]` 下授予 `registries` 和 `modded_clients`。

请在测试服务器上使用：客户端必须在回复 Select Known Packs 前通过 `minecraft:register` 声明 `modded_showcase:version`，否则无法加入。服务器同步 `modded_showcase:resonance` 伤害类型，并通过 `modded_showcase:version` 发送一个字节（`1`）作为版本挑战。客户端检查注册表条目，再通过同一频道用一个字节回复它支持的版本。只有版本 `1` 能完成配置。TCP 测试模拟这个客户端，不包含 Fabric 或 NeoForge 客户端模组。

## live 实例示例 {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) 添加了一种由 [live 实例](../../docs/plugins/live-instance.md)驱动的仪表。使用其中一个会使它以及与它相连的所有仪表加一，最高为 15，然后回到 0。它们会发光，每秒减一，比较器可以读取它们。显示的数值保存在其方块实体中。用 `/give @s live_showcase:gauge` 获取一个。

在 `live_showcase/` 中用 `calx build --plugin --release live_showcase.calx` 构建。它仅支持原生。将库文件放在 [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) 旁边，并把 `data/` 复制到 `plugins/live_showcase/data/`，以提供其战利品表。设置 `require-trusted-plugins=true` 时，需要授予 `live` 和 `registries`。

## 世界生成、生物 AI 与战斗示例 {#world-generation-and-mob-aicombat-showcases}

- [世界生成](../../../../../plugins/samples/worldgen_showcase/README.md)：用花岗岩山脊和由种子决定的闪长岩条带替换主世界地形。
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md)：生成整个主世界，包括受侵蚀的山脉、洞穴、生物群系和村庄。
- [生物 AI 与战斗](../../../../../plugins/samples/mob_ai_showcase/README.md)：让僵尸猎捕猪，并将其所受伤害减半。

## 草案验证的结论 {#what-the-drafts-found}

这五个示例最初以设想中的 Calx 语法起草（`P0.1`），当时编译器和宿主都还不存在。以下是得出的设计结论，其中的名称和语法属于草案，而不是 SDK。已成为决策的部分记录在 [`../../docs/decisions.md`](../../../../decisions.md) 中。

1. **区域不保存插件状态（D42）。** 区域会动态分裂与合并（D22），若按区域保存状态，插件代码就不得不自行处理状态的拆分与合并。五个示例里没有一个需要区域状态：状态只需附着在玩家、区块和实体上（并随它们迁移）、存放在全局实例中，或作为配置的派生值只读共享。
2. **视图与句柄分离（D43）。** `Player`、`Region`、区块数据等活跃对象都是*视图*：不可存储、不可被闭包捕获、也不可发送的引用，仅在获得它的处理器调用期间有效，借此在编译期强制约束区域作用域。`PlayerRef` 等句柄（D24）则可自由存储与发送，但只能在目标所在的区域解析为视图。插件代码无需手动标注任何生命周期。
3. **延后执行的闭包只能捕获可发送的值。** 延迟任务或回调触发时，玩家可能已迁移至其他区域，因此回调会以全新视图重新传入玩家（`p.after(...) |p| { ... }`），而非捕获旧视图。编译器负责校验捕获列表。
4. **随机数与时间由宿主掌控（D44）。** 每个插件在每个区域及全局实例中各拥有独立的随机流，绝不触碰原版随机流，确保安装插件不会改变原版后续的随机结果。`server.now()` 在每刻开始时捕获一次墙钟时间并写入输入日志，确保回放结果一致（D21）。
5. **聊天过滤采用掩码机制（D45）。** 直接篡改签名聊天正文会破坏签名。过滤器使用原版自带的过滤掩码遮盖指定区间，客户端会将其显示为 `####`。宿主负责将 UTF-8 字节范围转换为协议所需的 UTF-16 偏移。
6. **消息具备明确的投递规则（D46、D50）。** 消息在目标下一次运行时处理：区域在数据包阶段发往 `global` 的消息会在同一刻稍后处理；全局实例发往区域的消息会在同一刻该区域的世界阶段处理；区域之间的消息则在下一刻处理。发往玩家的消息会自动追踪其所在区域，离线时默认丢弃，指定 `offline: keep` 则暂存至其下次上线。发往坐标的消息投递给投递时刻拥有该区块的区域；若区块未加载，发送方可选择 `load: true`（先加载再投递）或 `load: false`（待下次加载时投递）。
7. **事件对跨区域事实携带快照。** 僵尸可能死于来自另一区域的箭矢，因此 `EntityDeath` 携带的是击杀者的 `PlayerRef` 以及武器的快照副本，而非让处理器跨区域读取。
8. **传送是在同步屏障处结算的请求。** `p.teleport(location)` 与 `p.teleport_to(player_ref)` 会在需要时先加载目标区块再将玩家移交至目标区域或维度。`teleport_to` 取目标在同步屏障时刻的位置；失败结果通过玩家所在区域的回调通知。
9. **所有区域均可读取玩家目录。** 每刻开始时按固定顺序快照所有玩家的名称、句柄、所在世界与坐标。命令借此解析玩家参数，全局实例借此筛选玩家。
10. **粗粒度事件降低处理器开销。** `PlayerMoveBlock` 仅在玩家跨入新方块时触发。移动事件处理器在其他服务端中往往是插件卡顿的首要元凶。
11. **属性需要 Calx 提供代码生成机制。** 宿主 API 的几乎所有特性都依托属性（`@command`、`@save`、`@message` 等）。Calx 需要让库能够定义在编译期生成代码的属性，从而避免把宿主 API 硬编码进编译器。现在 Calx 已有这种机制，SDK 的属性就是用它编写的。
12. **面向全局系统清单（`P0.4`）的原版一致性需求。** 实体选择器（`@a[distance=..10]`、`@p`）与玩家名参数必须能跨所有区域看到玩家，广播也必须在同一游戏刻内触达所有区域。
