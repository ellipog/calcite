import type { CompareDict } from './compare';

export const COMPARE_JA: CompareDict = {
	title: 'Minecraft サーバーソフト',
	full: 'Minecraft サーバーソフトの比較：Paper、Fabric、Calcite など',
	description: 'Minecraft サーバーソフトの選び方。Vanilla、Paper、Purpur、Folia、Fabric、NeoForge、Pumpkin、Basalt、Calcite の違いと、それぞれで動くプラグインや MOD をまとめました。',
	lead: 'どれが合うかは、プラグイン、MOD、純粋なバニラのどれを動かしたいかで決まります。ここでは Minecraft: Java Edition 用の 9 つのサーバーを比べます。そのうち Calcite は私たちが作っています。',
	checked: '{date}に確認',
	nav: 'サーバーソフト',
	picks: {
		title: 'どれを選ぶか',
		items: [
			{
				want: 'バニラのサバイバルを遊びたい。再起動で誰も切断されないようにしたい',
				pick: '[Calcite](/)',
				text: 'Calcite はバニラとまったく同じように遊べることを目指していて、[Mojang のサーバーと比較して](/docs/vanilla)確かめています。Linux と macOS では、[再起動、更新、クラッシュのとき](/docs/hosting)もプレイヤーの接続が保たれます。まだ新しく、1.0 は 2026 年 12 月 26 日に公開しました。',
			},
			{
				want: 'Paper、Spigot、Bukkit 用の既存のプラグインを使いたい',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'Minecraft のプラグインのほとんどはこの 3 つ向けに作られていて、Paper で動きます。Paper はバニラより速く動くように作られていますが、バニラの挙動の一部が変わります。公式ドキュメントも、[完全なバニラにはできない](https://docs.papermc.io/paper/vanilla/)と説明しています。',
			},
			{
				want: 'プラグインを作りたい。またはゲームそのものを変えるプラグインを使いたい',
				pick: '[Calcite](/plugins)',
				text: 'Calcite のプラグインは、ブロック、アイテム、ワールドを追加したり、[地形、モブの AI、戦闘、レッドストーンを置き換えたり](/docs/providers)できます。Calx で書き、[プレイ中でも再読み込み](/docs/reloading)でき、1.0 用に作ったものは 1.x のどのバージョンでも動きます。数は Paper よりずっと少なめです。Paper のプラグインを変換するツールを開発中ですが、まだ公開していません。',
			},
			{
				want: 'MOD を使いたい',
				pick: '[Fabric](https://fabricmc.net/use/server/)、[NeoForge](https://neoforged.net/)、[Calcite](/plugins/create)',
				text: 'MOD パックなら、収録された MOD の対応に合わせて Fabric か NeoForge を選びます。Calcite は MOD を読み込みませんが、MOD をプラグインとして移植できます。最初の大型移植は [Create Onward](/plugins/create) で、列車や動く機械も含む Create の非公式移植版です。プレイヤーには [Fabric 用の専用 MOD](https://github.com/ellipog/create-onward/releases/latest) が必要です。',
			},
			{
				want: '大勢のプレイヤーが離れた場所で遊ぶ',
				pick: '[Calcite](/) または [Folia](https://papermc.io/software/folia)',
				text: 'どちらも複数のスレッドを使います。Calcite はチャンクを専用のスレッドで生成し、[プロセッサが 3 つ以上あれば](/docs/configuration#multithreading)、モブのスポーン、作物の成長、天候も複数のスレッドに分けます。モブの移動は今も 1 つのスレッドで処理します。Paper をもとにした Folia は、モブも含めたすべての処理を、エリアごとに別のスレッドで行います。公式ドキュメントは [16 コア以上を推奨し、使えなくなるコマンドも挙げています](https://docs.papermc.io/folia/faq/)（`/scoreboard` や `/function` など）。読み込めるのは Folia 対応と明記されたプラグインだけです。どちらがより多くのプレイヤーに耐えられるかは計測していません。',
			},
			{
				want: 'Java 版と統合版のプレイヤーを同じサーバーで遊ばせたい',
				pick: '[Paper](https://papermc.io/software/paper) または [Calcite](/plugins/bedrock)',
				text: 'どちらもプラグインが必要です。Paper には [Geyser](https://geysermc.org/) があります。Calcite には、サーバーの中で Geyser を動かす [Bedrock Bridge](/plugins/bedrock) があります。Bedrock Bridge はプレビュー版で、Java 21 が必要です。また、プレイヤーの接続を保つ再起動はオフにしなければなりません。[Basalt](https://basaltmc.org/docs/server/compatibility) は Bedrock 版に標準で対応していますが、Bedrock 版のプレイヤーの本人確認は行いません。`/ban`、`/whitelist`、`max-players` では参加を制限できません。',
			},
			{
				want: '設定項目の多い Paper がほしい',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur は Paper をもとにしていて、同じプラグインが動きます。ゲームの挙動を変える設定が数多く加わっています。何も変えなければ、[Paper と同じ動作](https://purpurmc.org/docs/purpur/faq/)です。',
			},
			{
				want: 'Mojang 公式のサーバーがいい',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Minecraft の新しいバージョンに最初に対応します。データパックは使えますが、プラグインと MOD は使えません。',
			},
		],
	},
	table: {
		title: '比較表',
		columns: ['サーバー', 'プラグイン', 'MOD', 'バニラと同じ挙動', 'Minecraft 26.4.1', 'Java', 'ライセンス'],
		rows: [
			['Vanilla', '非対応', '非対応', 'はい', '対応', 'Java 25', 'Mojang の EULA'],
			['Paper', 'Paper、Spigot、Bukkit', '非対応', 'おおむね', 'ベータ版', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Paper と同じ', '非対応', 'おおむね', '実験版', 'Java 25', 'MIT（Paper の部分は GPL-3.0）'],
			['Folia', 'Folia 対応のものだけ', '非対応', 'おおむね', '未対応（26.3 まで）', 'Java 25', 'GPL-3.0'],
			['Fabric', '非対応', 'Fabric', 'MOD が変えない限り、はい', '対応', 'Java 25', 'Apache-2.0'],
			['NeoForge', '非対応', 'NeoForge', 'MOD による', 'ベータ版', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', '独自のものと、一部の Paper 用', '非対応', '未完成', '対応', '不要', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, Shim 経由で一部の Bukkit・Spigot・Paper プラグイン', 'Fabric, NeoForge, Forge (サーバー用 MOD)', '未完成', '対応', '不要', 'GPL-3.0'],
			['Calcite', '独自（ネイティブまたは Wasm）', '移植版（Create など）', 'はい', '対応', '不要', 'MIT'],
		],
	},
	speed: {
		title: 'ワールド生成の速さ',
		text: 'バニラのワールドで 1 秒間に新しく生成したチャンク数です。{cpu}、{os} で 3 回計測した中央値で、大きいほど高速です。Minecraft のバージョンは Calcite が 26.4.1、Pumpkin が 26.4、その他が 26.3 です。計測は私たちが行い、方法は[ベンチマークのページ](/benchmarks)で説明しています。1 tick にかかる時間は比べていないので、どのサーバーが最も多くのプレイヤーに耐えられるかは、この結果からはわかりません。',
		server: 'サーバー',
		threads: (n) => `${n} スレッド`,
		c2me: 'Fabric + C2ME',
	},
	questions: {
		title: 'よくある質問',
		items: [
			{
				q: 'Calcite で Paper のプラグインは動きますか？',
				a: 'まだ動きません。Paper、Spigot、Bukkit 用のプラグインを変換するツールを開発中ですが、公開はまだです。今すぐ必要なら Paper を使ってください。Calcite には[独自のプラグイン](/plugins)があり、`/plugin install` でインストールできます。',
			},
			{
				q: 'Calcite のプラグインは Paper のものとどう違いますか？',
				a: 'Calcite のプラグインは独自のブロック、アイテム、モブを追加でき、地形やモブの AI のほか、[バニラの戦闘、スポーン、戦利品、取引も置き換えられます](/docs/providers)。これらはすべてプラグイン API に含まれ、1.0 向けのプラグインはどの 1.x でも動きます。Paper の API では足りないプラグインは Minecraft の内部コードを使いますが、[Paper のドキュメント](https://docs.papermc.io/paper/dev/internals/)によると、新しい Minecraft のバージョンで動かなくなることがあります。Calcite では[プレイ中にプラグインを新しいバージョンへ入れ替えられます](/docs/reloading)。[Paper のドキュメント](https://docs.papermc.io/paper/reference/commands/)は、代わりにサーバーの再起動を勧めています。プラグインの数は Paper のほうがはるかに多くあります。',
			},
			{
				q: 'プレイヤーを切断せずに Minecraft サーバーを再起動できますか？',
				a: 'Calcite なら、Linux と macOS でできます。新しいプロセスが接続を引き継ぐので、プレイヤーはワールドに残ったままで、短い停止を感じるだけです。小さなワールドにプレイヤー 2 人の場合で [0.14 秒](/docs/hosting#how-long-it-takes)でした。保存するデータが多いほど長くかかります。[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) でも再起動中に接続を維持できます。[Velocity](https://papermc.io/software/velocity) のようなプロキシを使い、再起動の間だけプレイヤーを別のサーバーに移す方法があります。[それぞれの手順](/docs/restart-without-kicking)はガイドにあります。',
			},
			{
				q: 'Create とプラグインを同じサーバーで使えますか？',
				a: 'Calcite では、Create はプラグインとして、ほかのプラグインと並んで動きます。それが非公式移植版の [Create Onward](/plugins/create) です。プレイヤーには [Fabric 用の専用 MOD](https://github.com/ellipog/create-onward/releases/latest) が必要です。本家の Create は NeoForge 用の MOD で、NeoForge では Paper のプラグインを読み込めません。[手順と、ほかの 2 つの方法](/docs/create-server)はガイドにあります。',
			},
			{
				q: 'バニラや Paper のワールドを Calcite に移せますか？',
				a: 'はい。元に戻すこともできます。先にサーバーを止めてバックアップを取り、[ワールドの移行手順](/docs/vanilla#moving-a-world)に従ってください。Paper のプラグインとそのデータは引き継がれません。',
			},
			{
				q: 'Java なしで動く Minecraft サーバーはどれですか？',
				a: 'Calcite（Calx）、Pumpkin（Rust）、Basalt（C++）です。このページのほかの 6 つは、Minecraft 26.1 以降で Java 25 が必要です。',
			},
			{
				q: '1 つのサーバーで Paper のプラグインと MOD を両方使えますか？',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) では一部の Paper プラグインと Fabric・NeoForge・Forge のサーバー用 MOD を併用できます。移行前にそれぞれの動作を確認してください。Paper は MOD を読み込まず、Fabric と NeoForge は Paper のプラグインを読み込みません。[Arclight](https://github.com/IzzelAliz/Arclight) は、MOD ローダーで Bukkit プラグインを使えるようにする別のプロジェクトです。お使いの Minecraft のバージョンに対応しているか確認してください。',
			},
			{
				q: '統合版のプレイヤーは参加できますか？',
				a: 'プラグインを入れれば参加できます。Paper では [Geyser](https://geysermc.org/)、Calcite では [Bedrock Bridge](/plugins/bedrock) を使います。Bedrock Bridge には Java 21 が必要で、プレイヤーの接続を保つ再起動はオフにしなければなりません。[Pumpkin](https://pumpkinmc.org/) はプラグインなしで参加できますが、公式サイトによるとまだ完成していません。[Basalt](https://basaltmc.org/docs/server/compatibility) は Bedrock 版に標準で対応していますが、Bedrock 版のプレイヤーの本人確認は行いません。`/ban`、`/whitelist`、`max-players` では参加を制限できません。',
			},
		],
	},
};
