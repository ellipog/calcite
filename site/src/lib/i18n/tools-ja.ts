import type { ToolsDict } from './tools';

export const TOOLS_JA: ToolsDict = {
	save: '{file} をダウンロード',
	withCalcite: 'この設定で Calcite をダウンロード',
	motd: {
		title: 'Minecraft MOTD エディター',
		full: 'Minecraft MOTD エディター：色、装飾、サーバーアイコン',
		description: 'Minecraft サーバーの MOTD に色や装飾を付け、サーバーリストでの表示を確認し、64 × 64 のサーバーアイコンを作れます。Java Edition のどのサーバーでも使えます。',
		use: 'server.properties の motd の行をこの行に置き換え、アイコンを作った場合は server-icon.png を同じフォルダーに入れて、サーバーを再起動してください。',
	},
	properties: {
		title: 'server.properties ジェネレーター',
		full: 'server.properties ジェネレーター：Minecraft: Java Edition サーバー用',
		description: 'Minecraft: Java Edition のどのサーバーでも使える server.properties を作れます。ゲームモード、難易度、ワールド、ホワイトリスト、MOTD を設定でき、ops.json も作れます。',
	},
	pregen: {
		title: '事前生成の計算ツール',
		full: 'Minecraft 事前生成の計算ツール：チャンク数、時間、ディスク容量',
		description: '半径またはワールドボーダー内のチャンク数、事前生成にかかる時間、各ディメンションで必要なディスク容量を計算します。',
		area: '範囲',
		radius: '半径',
		border: 'ワールドボーダー',
		radiusBlocks: '半径（ブロック）',
		borderBlocks: 'ワールドボーダーの一辺（ブロック）',
		threads: '生成スレッド',
		own: '自分のサーバーの毎秒チャンク数',
		yours: '自分',
		chunks: 'チャンク数',
		time: '時間',
		timeNote: '速度は {os} の {cpu} で、オーバーワールドで測定したものです。プロセッサ、ディスク、接続中のプレイヤーによって変わります。',
		disk: 'ディスク容量',
		diskNote: 'Calcite {version} が作った新しいワールドで測定しました。プレイヤーが建築や探索をすると増えます。',
		overworld: 'オーバーワールド',
		nether: 'ネザー',
		end: 'エンド',
		commands: 'コマンド',
	},
};
