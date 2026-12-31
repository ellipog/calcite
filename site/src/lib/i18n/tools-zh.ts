import type { ToolsDict } from './tools';

export const TOOLS_ZH: ToolsDict = {
	save: '下载 {file}',
	withCalcite: '下载带有这些设置的 Calcite',
	motd: {
		title: 'Minecraft MOTD 编辑器',
		full: 'Minecraft MOTD 编辑器：颜色、格式与服务器图标',
		description: '为 Minecraft 服务器编写带颜色和格式的 MOTD，预览它在服务器列表中的样子，并制作 64 × 64 的服务器图标。适用于任何 Java 版服务器。',
		use: '用这一行替换 server.properties 中的 motd 行，如果制作了图标，就把 server-icon.png 放进同一文件夹，然后重启服务器。',
	},
	properties: {
		title: 'server.properties 生成器',
		full: 'server.properties 生成器：适用于 Minecraft Java 版服务器',
		description: '为任何 Minecraft Java 版服务器生成 server.properties：游戏模式、难度、世界、白名单、视距和 MOTD，还能生成 ops.json。',
	},
	pregen: {
		title: '预生成计算器',
		full: 'Minecraft 预生成计算器：区块数、耗时与磁盘空间',
		description: '计算某个半径或世界边界内有多少区块、预生成需要多长时间，以及每个维度占用多少磁盘空间。',
		area: '范围',
		radius: '半径',
		border: '世界边界',
		radiusBlocks: '半径（方块）',
		borderBlocks: '世界边界的边长（方块）',
		threads: '生成线程',
		own: '你自己的每秒区块数',
		yours: '你的',
		chunks: '区块数',
		time: '耗时',
		timeNote: '速度是在搭载 {cpu} 的 {os} 机器上于主世界测得的。处理器、磁盘和在线玩家都会影响速度。',
		disk: '磁盘空间',
		diskNote: '在 Calcite {version} 生成的新世界中测得。玩家建造和探索时会继续增长。',
		overworld: '主世界',
		nether: '下界',
		end: '末地',
		commands: '命令',
	},
};
