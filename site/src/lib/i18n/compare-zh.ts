import type { CompareDict } from './compare';

export const COMPARE_ZH: CompareDict = {
	title: 'Minecraft 服务端',
	full: 'Minecraft 服务端对比：Paper、Fabric、Calcite 等',
	description: '如何选择 Minecraft 服务端：Vanilla、Paper、Purpur、Folia、Fabric、NeoForge、Pumpkin、Basalt 和 Calcite 有什么区别，各自能运行哪些插件和模组。',
	lead: '选哪个取决于你想运行什么：插件、模组，还是纯原版。这里对比了九个 Minecraft Java 版服务端，其中 Calcite 由我们开发。',
	checked: '核对日期：{date}',
	nav: '服务端对比',
	picks: {
		title: '该选哪一个',
		items: [
			{
				want: '想玩原版生存，而且重启时不踢出任何人',
				pick: '[Calcite](/)',
				text: 'Calcite 的目标是玩起来与原版完全一致，我们会[拿它与 Mojang 的服务端对比](/docs/vanilla)来验证。在 Linux 和 macOS 上，[重启、更新或崩溃时](/docs/hosting)玩家都会保持连接。它还很新：1.0 于 2026 年 12 月 26 日发布。',
			},
			{
				want: '想用 Paper、Spigot 或 Bukkit 现有的插件',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: '大多数 Minecraft 插件都是为这三者开发的，Paper 可以运行它们。Paper 力求比原版更快，也改变了原版的部分行为。它的文档说明，[在 Paper 上无法做到完全原版](https://docs.papermc.io/paper/vanilla/)。',
			},
			{
				want: '想自己写插件，或者想要能改变游戏本身的插件',
				pick: '[Calcite](/plugins)',
				text: 'Calcite 的插件可以添加方块、物品和世界，还能[替换地形、生物 AI、战斗或红石](/docs/providers)。插件用 Calx 编写，可以[在玩家游戏时重新加载](/docs/reloading)，为 1.0 制作的插件在所有 1.x 版本中都能用。数量比 Paper 少得多。我们正在开发 Paper 插件转换工具，但尚未发布。',
			},
			{
				want: '想玩模组',
				pick: '[Fabric](https://fabricmc.net/use/server/)、[NeoForge](https://neoforged.net/) 或 [Calcite](/plugins/create)',
				text: '玩整合包就选 Fabric 或 NeoForge，看其中的模组是为哪个制作的。Calcite 不加载模组，但模组可以移植成它的插件。第一个大型移植是 [Create Onward](/plugins/create)，即机械动力（Create）的非官方移植版，包含列车和动态结构。玩家需要安装[它的 Fabric 模组](https://github.com/ellipog/create-onward/releases/latest)。',
			},
			{
				want: '玩家很多，而且彼此相距很远',
				pick: '[Calcite](/) 或 [Folia](https://papermc.io/software/folia)',
				text: '两者都使用多个线程。Calcite 在专门的线程上生成区块；[有三个或更多处理器时](/docs/configuration#multithreading)，生物生成、作物生长和天气也会分到多个线程，而生物的行动仍在单个线程上处理。Folia 基于 Paper，把每片区域的一切（包括生物）放在各自的线程上运行。它的文档[建议至少 16 个核心，并列出了被禁用的命令](https://docs.papermc.io/folia/faq/)，例如 `/scoreboard` 和 `/function`，而且它只加载标明支持 Folia 的插件。我们没有测过哪一个能容纳更多玩家。',
			},
			{
				want: '想让 Java 版和基岩版玩家在同一个服务器里玩',
				pick: '[Paper](https://papermc.io/software/paper) 或 [Calcite](/plugins/bedrock)',
				text: '两者都需要插件。Paper 用 [Geyser](https://geysermc.org/)。Calcite 用 [Bedrock Bridge](/plugins/bedrock)，它在服务端内部运行 Geyser。它目前是预览版，需要 Java 21，并且必须关闭能让玩家保持连接的重启功能。[Basalt](https://basaltmc.org/docs/server/compatibility)原生支持基岩版，但不验证基岩版玩家的身份。`/ban`、`/whitelist` 和 `max-players` 都无法阻止基岩版玩家加入。',
			},
			{
				want: '想要设置项更多的 Paper',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur 基于 Paper，能运行同样的插件，并增加了许多调整游戏行为的设置。如果一项都不改，[它的表现与 Paper 相同](https://purpurmc.org/docs/purpur/faq/)。',
			},
			{
				want: '想用 Mojang 官方的服务端',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: '它总是最先支持新的 Minecraft 版本。可以使用数据包，但不支持插件和模组。',
			},
		],
	},
	table: {
		title: '对比表',
		columns: ['服务端', '插件', '模组', '与原版一致', 'Minecraft 26.4.1', '需要 Java', '许可证'],
		rows: [
			['Vanilla', '不支持', '不支持', '是', '支持', 'Java 25', 'Mojang EULA'],
			['Paper', 'Paper、Spigot 和 Bukkit', '不支持', '大体一致', '测试版', 'Java 25', 'GPL-3.0'],
			['Purpur', '与 Paper 相同', '不支持', '大体一致', '实验版', 'Java 25', 'MIT，Paper 部分为 GPL-3.0'],
			['Folia', '仅限标明支持 Folia 的', '不支持', '大体一致', '不支持，仅到 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', '不支持', 'Fabric', '是，除非模组改变了行为', '支持', 'Java 25', 'Apache-2.0'],
			['NeoForge', '不支持', 'NeoForge', '取决于模组', '测试版', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', '自有插件和部分 Paper 插件', '不支持', '尚未完成', '支持', '不需要', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, 通过 Shim 支持部分 Bukkit、Spigot 和 Paper 插件', 'Fabric, NeoForge, Forge (服务端模组)', '尚未完成', '支持', '不需要', 'GPL-3.0'],
			['Calcite', '自有插件，原生或 Wasm', '移植版，例如机械动力', '是', '支持', '不需要', 'MIT'],
		],
	},
	speed: {
		title: '世界生成速度',
		text: '在原版世界中每秒生成的新区块数，测试机为 {cpu}，系统为 {os}，取 3 次运行的中位数，数值越大越快。Calcite 运行 Minecraft 26.4.1，Pumpkin 运行 26.4，其余运行 26.3。测试由我们自己完成，方法见[基准测试页面](/benchmarks)。我们没有对比每个 tick 的耗时，因此这不能说明哪个服务端能容纳最多玩家。',
		server: '服务端',
		threads: (n) => `${n} 线程`,
		c2me: 'Fabric + C2ME',
	},
	questions: {
		title: '常见问题',
		items: [
			{
				q: 'Calcite 能运行 Paper 插件吗？',
				a: '目前还不能。我们正在开发转换工具，用来转换 Paper、Spigot 和 Bukkit 的插件，但尚未发布。如果你的服务器现在就需要这些插件，请使用 Paper。Calcite 有[自己的插件](/plugins)，用 `/plugin install` 安装。',
			},
			{
				q: 'Calcite 的插件与 Paper 的插件有什么不同？',
				a: 'Calcite 的插件可以添加自己的方块、物品和生物，除了地形和生物 AI，还能[替换原版的战斗、生物生成、战利品和交易](/docs/providers)。这些功能都在插件 API 中，为 1.0 编写的插件在所有 1.x 版本中都能使用。如果 Paper 的 API 不够用，Paper 插件就要使用 Minecraft 的内部代码，而[Paper 的文档](https://docs.papermc.io/paper/dev/internals/)说明，这样的插件可能会在新的 Minecraft 版本中失效。Calcite 可以[在玩家游戏时换上插件的新版本](/docs/reloading)，[Paper 的文档](https://docs.papermc.io/paper/reference/commands/)则建议重启服务器。Paper 可选的插件要多得多。',
			},
			{
				q: 'Minecraft 服务器能在不踢出玩家的情况下重启吗？',
				a: 'Calcite 在 Linux 和 macOS 上可以。新进程会接管连接，玩家留在世界里，只会感到短暂停顿。在一个小世界里有两名玩家时，[耗时 0.14 秒](/docs/hosting#how-long-it-takes)；需要保存的内容越多，耗时越长。[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3)也能在重启时保持玩家连接。还可以通过 [Velocity](https://papermc.io/software/velocity) 之类的代理，在一个服务器重启期间把玩家转移到另一个服务器。指南里有[各种办法的步骤](/docs/restart-without-kicking)。',
			},
			{
				q: '一个服务器能同时运行机械动力（Create）和插件吗？',
				a: '在 Calcite 上，机械动力作为插件与其他插件一起运行，即非官方移植版 [Create Onward](/plugins/create)。玩家需要安装[它的 Fabric 模组](https://github.com/ellipog/create-onward/releases/latest)。机械动力本身是 NeoForge 模组，而 NeoForge 不加载 Paper 插件。指南里有[搭建步骤和另外两种办法](/docs/create-server)。',
			},
			{
				q: '能把世界从原版或 Paper 迁移到 Calcite 吗？',
				a: '可以，也能再迁回去。先停止服务器并做好备份，然后按照[迁移世界的步骤](/docs/vanilla#moving-a-world)操作。Paper 的插件及其数据不会一起迁移。',
			},
			{
				q: '哪些 Minecraft 服务端不需要 Java？',
				a: '用 Calx 编写的 Calcite、用 Rust 编写的 Pumpkin 和用 C++ 编写的 Basalt。本页其他六个在 Minecraft 26.1 及更高版本上都需要 Java 25。',
			},
			{
				q: '一个服务器能同时运行 Paper 插件和模组吗？',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3)可以同时加载部分 Paper 插件和 Fabric、NeoForge、Forge 服务端模组。切换前请逐一测试插件和模组。Paper 不加载模组，Fabric 和 NeoForge 也不加载 Paper 插件。[Arclight](https://github.com/IzzelAliz/Arclight) 是一个独立项目，为模组加载器增加了 Bukkit 插件支持。使用前请确认它支持你的 Minecraft 版本。',
			},
			{
				q: '基岩版玩家能加入吗？',
				a: '装上插件就可以：Paper 用 [Geyser](https://geysermc.org/)，Calcite 用 [Bedrock Bridge](/plugins/bedrock)。Bedrock Bridge 需要 Java 21，并且必须关闭能让玩家保持连接的重启功能。[Pumpkin](https://pumpkinmc.org/) 无需插件就能让他们加入，但其官网说明它尚未完成。[Basalt](https://basaltmc.org/docs/server/compatibility)原生支持基岩版，但不验证基岩版玩家的身份。`/ban`、`/whitelist` 和 `max-players` 都无法阻止基岩版玩家加入。',
			},
		],
	},
};
