---
title: バニラや Paper からの移行
description: Minecraft のワールドをバニラや Paper のサーバーから移す方法と元に戻す方法、Paper のプラグインの代わりに使えるもの、Calcite をバニラと照合する方法を説明します。
---

# バニラや Paper からの移行

Calcite は、リージョンファイル、`level.dat`、プレイヤーデータなど、バニラのワールド形式を読み書きします。そのため、ワールドはバニラや Paper のサーバーから Calcite へ移すことも、元に戻すこともできます。

## ワールドの移行 {#moving-a-world}

### Calcite へ移す {#to-calcite}

1. 元のサーバーを停止し、そのフォルダ全体を安全な場所にコピーします。
2. 新しいフォルダに [Calcite をインストール](start.md)し、一度起動してから停止します。
3. Calcite のフォルダにできた新しいワールド `world` を削除し、同じ場所に元のワールドをコピーします。フォルダ名が違う場合は、`server.properties` の `level-name` をその名前にします。
4. 設定とプレイヤーリストも引き継ぐには、`server.properties`、`ops.json`、`whitelist.json`、`banned-players.json`、`banned-ips.json` もコピーします。
5. Calcite を起動します。

Linux で root としてインストールした場合や Docker を使う場合、コピーしたファイルの所有者はサーバーを動かすユーザーでなければなりません。インストーラーでは `calcite`、[Docker イメージ](docker.md#data)では uid 1000 です。

Paper から移す場合:

- Bukkit、Spigot、Paper のプラグインは Calcite では動きません。そのデータや Paper 独自の設定も読み込みません。[代わりに使えるもの](#plugins-to-use-instead-of-papers)をご覧ください。
- プラグインがプレイヤー、モブなどのエンティティ、チャンク、チェストや看板などのブロックに残したデータ（Paper の `BukkitValues`、`ChunkBukkitValues`、`PublicBukkitValues`）は、そのまま一緒に保存されます。[Java から変換したプラグイン](configuration.md#plugins-converted-from-java)はこれを読み込みます。変更した内容は `plugins-data/bukkit/` に、ブロックの場合はワールドに保存されます。ワールドを Paper に戻すと、Paper のプラグインには Paper が最後に保存した内容が見えます。
- Paper 26.4.1 のワールドもそのまま開けます。Paper はシード値、ゲームルール、天候、時刻、行商人、予約された関数をディメンションごとのフォルダに保存しており、Calcite はオーバーワールドのものをワールド全体に使います。Paper のファイルは変更しません。
- [Java から変換したプラグイン](configuration.md#plugins-converted-from-java)は、ホームなど、ワールドごとに保存したデータを引き続き見つけられます。各ワールドの UUID は、ディメンションのフォルダーにある Paper の `data/paper/metadata.dat` から取得されるため、このファイルも一緒にコピーしてください。
- 26.1 より前の Paper は、ネザーとエンドをワールドのフォルダの外に置いています。Calcite がそのワールドを初めて開く前に、`world_nether/DIM-1` と `world_the_end/DIM1` をワールドのフォルダの中に `DIM-1` と `DIM1` としてコピーしてください。ない場合、Calcite は新しいネザーとエンドを作ります。
- Calcite がすでにそのワールドを開いていて、新しいネザーとエンドにまだ誰も入っていない場合は、サーバーを停止し、`region`、`entities`、`poi` のうちあるフォルダを、`world_nether/DIM-1` から `world/dimensions/minecraft/the_nether` へ、`world_the_end/DIM1` から `world/dimensions/minecraft/the_end` へコピーしてください。この方法では、強制読み込みチャンクとワールドボーダーは引き継がれません。

### バニラや Paper に戻す {#back-to-vanilla-or-paper}

1. `stop` で Calcite を停止します。クラッシュした場合は、もう一度起動してから停止してください。クラッシュ直前の内容は、起動時にワールドへ書き戻されます。
2. フォルダ全体を安全な場所にコピーします。
3. ワールドのフォルダを、戻す先のサーバーのワールドと置き換えます。そのサーバーの Minecraft は、Calcite と同じバージョンか、それより新しいバージョンでなければなりません。

Calcite のプラグインが追加したブロックは、そこではなくなります。

もともと Paper 26.4.1 のものだったワールドを Paper に戻すと、ゲームルール、時刻、天候、スケジュール済みの関数は、Paper が最後に保存した状態から続きます。Calcite で変えた分は引き継がれません。

### 古いワールド {#older-worlds}

古いバージョンのワールドは、バニラの 1.9 以降の修正処理を使い、バニラと同様に Calcite がアップグレードします。それより古いものは、バニラと同じく 1.9 のデータとして読み込みます。1.2 より前の McRegion 形式のままのワールドは開きません。アップグレードしたワールドは、元の古いバージョンでは開けなくなります。

## Paper のプラグインの代わりに使えるもの {#plugins-to-use-instead-of-papers}

Bukkit、Spigot、Paper のプラグインは Calcite では動きません。表のプラグインは、同じこと、またはその一部を行います。`/plugin install` に表の名前を付けてインストールし、`/restart` を実行してください（[プラグインのインストール](installing-plugins.md)）。

| Paper | Calcite | できること |
| --- | --- | --- |
| Chunky | 内蔵: [`/pregen`](../pregen.md) | プレイヤーが着く前にチャンクを生成します。サブコマンドは Chunky と同じです |
| spark | 内蔵: [`/profile`](profiling.md) | サーバーにラグがあるとき、何に時間がかかっているかを表示します |
| Paper のアンチ X-ray、Orebfuscator | 内蔵: [`hide-ores`](configuration.md#anti-xray) | 鉱石やチェストを、プレイヤーから見えるようになるまで隠します |
| EssentialsX | [`calcentials`](https://calcitemc.com/ja/plugins/calcentials) | ホーム、ワープ、スポーン、`/back`、テレポート申請、メール、お金、キット、牢屋、ミュート、AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/ja/plugins/luxperms) | ランク、権限、接頭辞、接尾辞をゲーム内または Web エディターで管理します。LuckPerms のエクスポートを取り込めます。Calcite 1.2 が必要です |
| WorldEdit | [`caledit`](https://calcitemc.com/ja/plugins/caledit) | 選択、設置、置換、コピー、貼り付け、取り消し。ブラシがあり、WorldEdit の `.schem` ファイルも使えます。コマンドのスラッシュは 1 つで、`//set` ではなく `/set` です |
| ViaVersion、ViaBackwards | [`refract`](https://calcitemc.com/ja/plugins/refract) | Java Edition 1.8 以降のプレイヤーが参加できるようにします |
| Geyser、Floodgate | [`bedrock`](https://calcitemc.com/ja/plugins/bedrock)、[`bedrock_identity`](https://calcitemc.com/ja/plugins/bedrock_identity) | 統合版（Bedrock）のプレイヤーが参加できるようにします。サーバーには Java 21 と、x86-64 プロセッサーの Windows または Linux が必要です。プレビュー版で、`calcite.properties` に `hot-restart=false` の設定が必要です |
| dynmap、BlueMap、squaremap | [`atlas`](https://calcitemc.com/ja/plugins/atlas) | プレイヤーの位置を示すワールドの地図を、サーバーを動かしているパソコンのブラウザーに表示します |
| dynmap、BlueMap、squaremap | [`sunstone`](https://calcitemc.com/ja/plugins/sunstone) | プレイヤーが参加するアドレスで開ける、ブラウザーの 3D 地図です。Calcite 1.2 が必要です |
| AuctionHouse、QuickShop | [`mercato`](https://calcitemc.com/ja/plugins/mercato) | オークション、チェストショップ、プレイヤー同士の取引 |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/ja/plugins/placeholderapi) | Calcite のプラグインで `%player_name%` などのプレースホルダーを使えるようにします。Paper 用の拡張は動きません |
| SkinsRestorer | [`calskins`](https://calcitemc.com/ja/plugins/calskins) | プレイヤーのスキンを変更します |
| 死んだプレイヤーのアイテムを墓に入れるプラグイン | [`universal_graves`](https://calcitemc.com/ja/plugins/universal_graves) | プレイヤーが死んだ場所の墓にアイテムと経験値を残します |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/ja/plugins/chunkclaim) | プレイヤーがチャンクを保護し、ほかの人が建築できないようにします。Windows のみ |
| DecentHolograms、FancyHolograms | [`fancyholograms`](https://calcitemc.com/ja/plugins/fancyholograms) | 宙に浮くテキスト、アイテム、ブロック。Windows のみ |
| Citizens、FancyNpcs | [`fancynpcs`](https://calcitemc.com/ja/plugins/fancynpcs) | ワールドに立ち、クリックされるとコマンドを実行するキャラクター。Windows のみ |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/ja/plugins/invseeplusplus) | ほかのプレイヤーのインベントリとエンダーチェストを開きます。Windows のみ |
| TAB、MiniMOTD | [`tabmotd`](https://calcitemc.com/ja/plugins/tabmotd) | プレイヤーリストの上下のテキストと、サーバーリストに出るサーバーのテキスト。Windows のみ |

保護領域（WorldGuard など）、元に戻せるブロック変更の記録（CoreProtect）、複数のワールド（Multiverse）のためのプラグインは、ストアにありません。

[Minecraft サーバーソフト](https://calcitemc.com/ja/minecraft-server-software)では、Calcite を Paper やほかのサーバーと比較しています。

## 検証方法 {#how-its-checked}

Calcite はプレイヤー、トラップ（ファーム）、データパックが違いを判別できるあらゆる箇所で、ビット単位までの完全なバニラ互換性を備えています。例外は下記の[意図的な違い](#deliberate-differences)（バニラのバグやエクスプロイトの修正など）のみで、修正箇所はすべて一覧化しています。

オラクルリグがバニラサーバーと Calcite の両方に同じ入力を与え、結果をビット単位で比較します。浮動小数点数も生のビット列として比較するため、わずかな誤差も不一致として検出されます。バニラの結果はあらかじめ記録してハッシュをコミットしており、変更のたびに Calcite をそれと照合しています。リグの主な検証対象は以下のとおりです。

- **ワールド生成**：オーバーワールド、ネザー、エンドについて、シード値のグリッド上でワールド生成スイートをブロック単位で一致検証しています。Terralith と Terratonic を使った 264 個のサンプルチャンクでも、バニラと一致すべき箇所はすべて一致しています（差異があるブロックはチャンクの装飾順序に依存する箇所のみで、バニラ自身でも一定になりません）。
- **ライティング**：すべてのワークロードで、あらゆるブロックがバニラと同じ 0〜15 の明るさレベルになります。
- **シミュレーションとゲームプレイ**：1,000 を超えるプロトコルボットのセッションで、サバイバル、レッドストーン、流体、モブと AI、戦闘、クラフト、取引、エンチャント、襲撃、ボス、進捗、コマンド、データパックをバニラと Calcite の両方で実行し、すべてのパケット、エンティティの軌跡、乱数呼び出しを比較しています。
- **プロトコル**：ログイン、設定、プレイの各フェーズがバニラとパケット単位で一致し、Mojang 公式クライアントでの参加・移動・チャット・ディメンション間の移動も検証しています。
- **セーブデータ**：バニラで作成したワールドを Calcite で読み込んで保存しても、バニラで問題なく読み戻せます。
- **ロックステップ**：マルチスレッドで録画したセッションをシングルスレッドでリプレイし、同一のパケットとログ行が出力されることを確認しています。

リグの仕組みと実行方法は[リグの README](../../../../../rig/README.md)を参照してください。

## データパック {#data-packs}

ワールドの `datapacks` フォルダに置かれたデータパックは、オーバーレイやフィルタを含めてバニラと同様に読み込まれ、Terralith や Terratonic などのワールド生成パックもバニラと同じように生成します。バニラ自身のデータは Mojang のクライアント jar（インストール済みのゲームから読み込むか、初回起動時にダウンロード）から取得しており、Calcite 自体は Mojang のコードやアセットを一切含みません。

## 意図的な違い {#deliberate-differences}

Calcite は完全なバニラ互換性を備えています。意図的に変えている箇所は、下の一覧にあります。その多くはセキュリティ、クラッシュ、セーブ、ログ、サーバーが動くシステムに関するもので、レッドストーン、戦闘、モブの AI を変えるものはありません。一覧にない違いはバグなので、[報告してください](https://github.com/ellipog/calcite/issues/new?template=parity.yml)。

### ゲーム内で変わること {#what-changes-in-the-game}

次のものは、ゲームそのものに影響することがあります。

| 内容 | 初期設定 | バニラと同じにする方法 |
| --- | --- | --- |
| プレイヤー同士が離れているとき、モブの自然スポーン、作物の成長などのランダムティック、雨、雪は複数のスレッドで処理されます。ルールはバニラと同じですが、乱数の結果は異なります。また、1 ティックの間は区域ごとにモブの上限を数えるため、上限を超えることがあります。[スポーン](../../../../../rig/differences/split-natural-spawning.md)、[ランダムティック](../../../../../rig/differences/split-random-ticks.md)、[混雑した区域](../../../../../rig/differences/split-hot-regions.md)を参照してください | プロセッサーが 3 個以上ならオン | `parallel-regions=false` |
| チャンクの[読み込みと送信が速い](../../../../../rig/differences/chunk-sending.md)ため、チャンクが動き始めるのが早まったり遅れたりすることがあります | オン | `player-chunk-loads=4`、`chunk-send-cap=64`、`chunk-send-boost=1`、`chunk-send-batches=1` |
| `/locate` は、距離に関係なく、ほかのディメンションも含めて、最も近い[構造物](../../../../../rig/differences/locate-nearest.md)、[バイオーム](../../../../../rig/differences/locate-biome-nearest.md)、[POI](../../../../../rig/differences/locate-poi-anywhere.md) を見つけます。エンダーアイとイルカの探し方はバニラと同じです | オン | 設定なし |
| チェストを開いているプレイヤーがテレポートで離れても、ふたの[開閉がずれたままになりません](../../../../../rig/differences/container-viewers.md) | オン | 設定なし |
| 激流などで速く動くプレイヤーの移動が、遅延のあとにまとめて届いても、[元の位置に戻されません](../../../../../rig/differences/moves-after-hitch.md)。速すぎる移動についてのログも少なくなります | オン | `late-move-ticks=0` でバニラと同じように確認します |
| プラグインが参加させた 1.12.2 以前のプレイヤーは、リソースパックを読み込む間、切断されるまでの[応答の猶予が長くなります](../../../../../rig/differences/resource-pack-load-seconds.md) | オン | `resource-pack-load-seconds=0` |
| 大量の TNT が同時に爆発するとき、[複数のティックに分けられます](../../../../../rig/differences/tnt-max-tick-time.md) | オフ | 初期値の `tnt-max-tick-time=0` |
| トロッコやボートが積み重なったとき、[押し合う数を減らせます](../../../../../rig/differences/vehicle-crowd-limit.md) | オフ | 初期値の `vehicle-crowd-limit=0` |
| 大量のブロックが同時に落下するとき、[順番に待たせられます](../../../../../rig/differences/falling-block-limit.md) | オフ | 初期値の `falling-block-limit=0` |
| セキュアチャットが必須でも、プラグインで参加した 1.19.2 以前のプレイヤーが[署名なしでチャットできます](../../../../../rig/differences/unsigned-chat-for-older-versions.md) | オフ | 初期値の `unsigned-chat-for-older-versions=false` |

設定は `calcite.properties` にあります。変更したらサーバーを再起動してください。隣り合うチャンクの木、鉱石、構造物が重なる場所では、ブロックが[異なることもあります](../../../../../rig/differences/chunk-generation-pipeline.md)。これは、同じシードのバニラサーバー同士でも起こります。

### すべての違い {#the-whole-list}

Calcite が意図的にバニラと異なる挙動をする箇所は、対応するリグのテストケースとともにすべて記録されています。これにより、修正が不整合を隠したり、不整合が修正として見過ごされたりするのを防いでいます。各項目は、バニラのバグ修正（`bug`）、エクスプロイト対策（`exploit`）、Calcite がバニラより多くのことをする箇所（`feature`）、Calcite 自身を示す表示（`identity`）、プレイヤーには気づけないがリグには分かる処理の簡略化（`performance`）、またはバニラが JVM や OS に依存する箇所（`platform`）に分類されます。

<!-- differences -->

すべての違いと該当ケースの一覧は [`rig/differences/`](../../../../../rig/differences/README.md) にあります。
