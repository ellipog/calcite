---
title: サンプルアドオン
description: ホーム、チャットフィルター、テレポートリクエスト、ゾンビの心臓、救援物資、Keeper はプラグイン SDK でビルドできます。
---

# サンプルアドオン

これらの 6 つのプラグインは、プラグイン SDK を使ってネイティブライブラリまたは WebAssembly としてビルドできます。Calcite は両方のビルドをテストサーバーでテストします。使われている属性と呼び出しは、[プラグインのホスト API](../api/HOST_API.md) とそのガイドで説明しています。

| アドオン | 検証する要素 | ファイル |
| --- | --- | --- |
| ホーム | コマンド、プレイヤーごとの永続データ、テレポート | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| チャットフィルタ | キャンセルや内容変更が可能なイベント、文字列処理 | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| ゾンビの心臓 (カスタムモブドロップ) | エンティティとドロップのイベント、カスタムアイテムの作成 | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| テレポートリクエスト (リージョン間テレポート) | リージョンインスタンス間のメッセージ送信、プレイヤーの別リージョンへの引き渡し | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| 救援物資 (時間経過のワールドイベント) | スケジューラ、グローバルインスタンス、全リージョンへのブロードキャスト | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper（保護、記録、編集） | 保護範囲、変更履歴、ワールド編集のキューと取り消し | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

デフォルトでは、プラグインはマニフェストで要求した権限を得ます。以下のサンプルで権限の付与が必要と書かれているのは、`require-trusted-plugins=true` の場合だけです。[権限と予算](../../docs/plugins/capabilities-and-budgets.md)を参照してください。

ホームは SDK に対してビルドでき、マニフェストは [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml)、パッケージ設定は [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml) にあります。

チャットフィルターは [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) と [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml) を使います。`chatfilter/` で `calx build --plugin chatfilter.calx` または `calx build --target wasm32 chatfilter.calx` を実行します。バイナリを `chatfilter.toml` と同じ場所に置き、`plugins/chatfilter/config.toml` で `words`、`action`（`mask`、`block`、`strike`）、`strikes_to_mute`、`mute_minutes` を設定します。単語リストは既定で空です。マスクは受信者の表示を変えますが、受信する署名付きテキストは変えません。オペレーターは `/chatfilter mute <player> [minutes]` と `/chatfilter unmute <player>` を使えます。

## テレポートリクエスト {#teleport-requests}

`/tpa <プレイヤー>` で別のプレイヤーへのテレポートを申請します。受信者は承認・拒否ボタン、または `/tpaccept [プレイヤー]` と `/tpdeny [プレイヤー]` を使えます。名前を省略すると最新の保留中のリクエストを処理します。3 つのコマンドには `tpa.use` が必要です。リクエストは `expire_ticks`（既定値は 1200 サーバーティック、約 60 秒）で期限切れになります。承認が届いたときの受信者の最新位置へ移動し、どちらかがログアウトしていれば移動しません。

[マニフェスト](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

ゾンビの心臓は、プレイヤーが倒したゾンビのドロップに食べられるアイテムを追加します。ゾンビが死んだ時点でプレイヤーが持っていた武器のドロップ増加で確率が上がります。`zombieheart/` で `calx build --plugin zombieheart.calx` または `calx build --target wasm32 zombieheart.calx` を実行します。バイナリを [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml) と同じ場所に置きます。`registries` の付与が必要です。`plugins/zombieheart/config.toml` で `chance`、`looting_bonus`、`heal` を設定できます。

救援物資はオンラインのプレイヤーの近くに戦利品入りのチェストを置き、開けられずに期限切れになったチェストを撤去します。`supplydrop/` で `calx build --plugin supplydrop.calx` または `calx build --target wasm32 supplydrop.calx` を実行します。[`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) を `plugin.toml` として[ビルドをパッケージ化](../../docs/plugins/packaging.md)します。付属の `data/` ディレクトリはネイティブバンドルに含めるか、どちらの実行方式でも使える `plugins/supplydrop/data/` にコピーします。`require-trusted-plugins=true` では、バンドル自身の `data/` は、プラグインが `trusted-plugins` にある場合にだけ読み込まれます。`plugins/supplydrop/config.toml` で、`every` と `lifetime`（ティック単位）、`min_players`、`radius`（ブロック単位）、`loot` を設定します。選ばれた列が使えない場合は、プレイヤーのいる列を試します。期限切れのチェストは、それを編集できるリージョンにプレイヤーが入るまで待ってから撤去されます。

## Keeper {#keeper}

Keeper は `world_guards_set` で設定した直方体の範囲を 1 つ保護します。`world_changes_watch` と `world_changes_read` を使い、そのワールドのブロックの変更をすべて、コンテナやブロックエンティティの内容も含めてサーバーログに記録します。`world_edit` で 1 ブロックの編集をキューに入れ、`/keeper undo` で取り消し用の記録を使って元に戻します。`keeper/` で `calx build --plugin keeper.calx` または `calx build --target wasm32 keeper.calx` を実行し、バイナリを [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) と同じ場所にインストールして、`plugins/keeper/config.toml` で範囲を指定します。`require-trusted-plugins=true` の場合は、`plugins/capabilities.toml` の `[plugins.keeper]` で `action_audit` と `world_write` を許可します。コマンドは `keeper.admin` を使用します。保護範囲、ログの書式、保護によって拒否される操作と許可される操作については [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) を参照してください。

## Pack links {#pack-links}

Pack links はリソースパックを公開し、プレイヤーにリンクを渡します。`/pack` でパックが一覧表示され、クリックするとブラウザーでダウンロードできます。コマンドには `packlink.use` を使います。

`packlink/` で [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) を `calx build --plugin packlink.calx` または `calx build --target wasm32 packlink.calx` でビルドし、バイナリを [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml) と同じ場所に置きます。完成済みの zip、または `pack.mcmeta` を含むフォルダーを `plugins/packlink/files/` に入れ、その名前を `plugins/packlink/config.toml` に書きます（例: `packs = ["blocks.zip", "sounds"]`）。プレイヤーはゲームのポートからダウンロードします。[リソースパック](../../docs/plugins/resource-packs.md)を参照してください。

## Web link {#web-link}

Web link は、このマシンのプログラムのページをプレイヤーが参加に使うアドレスで公開し、プレイヤーにリンクを渡します。`/web` でリンクが表示され、クリックするとブラウザーで開きます。コマンドには `weblink.use` を使います。

`weblink/` で [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) を `calx build --plugin weblink.calx` または `calx build --target wasm32 weblink.calx` でビルドし、バイナリを [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml) と同じ場所に置きます。`plugins/weblink/config.toml` で `path`（例: `"/"`）とプログラムの `address`（例: `"127.0.0.1:8000"`）を設定します。`require-trusted-plugins=true` の場合は `web` の許可が必要です。[ウェブページ](../../docs/plugins/web-pages.md)を参照してください。

## Servers {#servers}

Servers は、[ネットワーク](../../docs/guide/network.md)内のサーバーの間でプレイヤーを移動させます。Esc の画面に、ほかのサーバーの一覧を開くボタンが付きます。`/server` でも同じ一覧が表示され、`/server <id>` で直接移動できます。コマンドには `servers.use` を使います。

`servers/` で [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) を `calx build --plugin servers.calx` または `calx build --target wasm32 servers.calx` でビルドします。バイナリと [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) を、`network.toml` と同じ場所にあるネットワークの `plugins/` に置くと、すべてのサーバーに行き渡ります。`plugins/servers/config.toml` では、`button`、`title`、`icon` で文字とその横のアイコンを、`icons` で各サーバーのアイコン（例: `["survival=iron_sword"]`）を、`hidden` で一覧に出さないサーバーを指定します。`require-trusted-plugins=true` の場合は `player_admin` と `virtual` の許可が必要です。

## MOD クライアントの実例 {#modded-client-showcase}

`modded_showcase/` で `calx build --plugin modded_showcase.calx` または `calx build --target wasm32 modded_showcase.calx` を実行し、[`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) をビルドします。バイナリを [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml) と同じ場所に置きます。`plugins/capabilities.toml` の `[plugins.modded_showcase]` で、`registries` と `modded_clients` を付与する必要があります。

テスト用サーバーで使ってください。Select Known Packs に応答する前に `minecraft:register` で `modded_showcase:version` を通知しないクライアントは参加できません。サーバーはダメージタイプ `modded_showcase:resonance` を同期し、`modded_showcase:version` で 1 バイトのバージョン照会（`1`）を送ります。クライアントはレジストリの項目を確認し、対応バージョンを 1 バイトで同じチャンネルに返信します。バージョン `1` の場合のみ設定が完了します。TCP テストはこのクライアントを模擬します。Fabric や NeoForge 用のクライアント MOD は同梱していません。

## live インスタンスの実例 {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) は、[live インスタンス](../../docs/plugins/live-instance.md)で動く計器を追加します。1 つを使うと、それとつながっているすべての計器が 1 増え、15 まで進むと 0 に戻ります。計器は光り、毎秒 1 ずつ減り、比較器で読み取れます。表示している値はブロックエンティティに保存されます。`/give @s live_showcase:gauge` で入手できます。

`live_showcase/` で `calx build --plugin --release live_showcase.calx` を実行してビルドします。ネイティブ専用です。ライブラリを [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) と同じ場所に置き、戦利品テーブルのために `data/` を `plugins/live_showcase/data/` にコピーします。`require-trusted-plugins=true` では、`live` と `registries` を付与する必要があります。

## ワールド生成と Mob AI・戦闘の実例 {#world-generation-and-mob-aicombat-showcases}

- [ワールド生成](../../../../../plugins/samples/worldgen_showcase/README.md)：オーバーワールドの地形を、花崗岩の尾根とシードで決まる閃緑岩の筋に置き換えます。
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md)：侵食された山、洞窟、バイオーム、村のあるオーバーワールド全体を生成します。
- [Mob AI・戦闘](../../../../../plugins/samples/mob_ai_showcase/README.md)：ゾンビがブタを狩るようにし、ゾンビが受けるダメージを半分にします。

## ドラフトから分かったこと {#what-the-drafts-found}

5 つのサンプルは、コンパイラとホストがまだ存在しない段階で、構想上の Calx 構文を使って最初に書かれました（`P0.1`）。以下はそこから得られた設計上の知見です。出てくる名前と構文はドラフトのもので、SDK のものではありません。意思決定として確定したものは [`../../docs/decisions.md`](../../../../decisions.md) に記録されています。

1. **リージョンはプラグインの状態を持たない（D42）。** リージョンは分割と結合を行うため（D22）、リージョンごとに状態を持つとプラグイン側で分割・結合処理を書く必要が生じます。5 つのサンプルはいずれもリージョン固有の状態を必要としませんでした。状態はプレイヤー・チャンク・エンティティ（これらと共に移動する）、グローバルインスタンス、または派生値が読み取り専用で共有される設定に置きます。
2. **ビューとハンドル（D43）。** `Player`、`Region`、チャンクデータなどの生きたオブジェクトは*ビュー*（保存・クロージャによるキャプチャ・送信ができない参照）です。受け取ったハンドラ内でのみ有効であり、これによりリージョンスコープの制約をコンパイル時に検証できます。`PlayerRef` などのハンドル（D24）は保存・送信が可能で、解決してビューを得られるのは対象が存在するリージョン内だけです。プラグインコードにライフタイム注釈を書く必要はありません。
3. **後から実行されるクロージャは送信可能な値のみをキャプチャする。** タスクやコールバックはプレイヤーが別リージョンへ移動した後に発火する可能性があるため、古いビューをキャプチャせず新しいビューを受け取ります（`p.after(...) |p| { ... }`）。キャプチャの妥当性はコンパイラが検証します。
4. **乱数と時刻はホストから提供する（D44）。** 各プラグインにはリージョンごとおよびグローバルインスタンスに専用の乱数ストリームが用意され、バニラの乱数ストリームは使わないため、プラグイン導入によってバニラの乱数結果が変わることがありません。`server.now()` はティック開始時に一度だけ取得されて入力ログに記録される壁時計時刻であり、リプレイでも一致します（D21）。
5. **チャットフィルタはマスキングで行う（D45）。** 署名付きチャットメッセージの本文を書き換えると署名が壊れます。フィルタはバニラ自身のフィルタマスクで範囲を伏せ字にし、クライアント上では `####` と表示されます。UTF-8 のバイト範囲からプロトコルが使う UTF-16 位置への変換はホストが行います。
6. **メッセージには明確な配送ルールがある（D46, D50）。** メッセージは宛先が次に実行されるタイミングで処理されます。パケット処理中にリージョンから `global` へ送ったメッセージは同じティックの後半で処理され、グローバルインスタンスからリージョンへ送ったメッセージは同じティックのワールドフェーズで処理され、リージョン間のメッセージは次のティックで処理されます。プレイヤー宛てのメッセージはそのプレイヤーがいる場所へ届き、オフラインなら破棄されます（`offline: keep` を指定すれば次回参加まで保持されます）。座標宛てのメッセージは配送時にそのチャンクを所有するリージョンへ届き、チャンクが未ロードの場合は送信側が `load: true`（ロードしてから配送）か `load: false`（次回ロード時に配送）を選びます。
7. **イベントは他リージョンの事実をスナップショットとして運ぶ。** ゾンビが別リージョンから撃たれた矢で倒されることもあるため、`EntityDeath` はハンドラが他リージョンへアクセスする代わりに、倒したプレイヤーを `PlayerRef` で、武器をコピー（スナップショット）で渡します。
8. **テレポートはティックバリアで解決されるリクエストである。** `p.teleport(location)` と `p.teleport_to(player_ref)` は必要に応じて先にチャンクをロードした上で、プレイヤーを別のリージョンやディメンションへ引き渡します。`teleport_to` はバリア時点での相手の座標を使います。失敗時は元のプレイヤーのリージョンでコールバックが呼ばれます。
9. **すべてのリージョンがプレイヤーディレクトリを参照できる。** 名前、ハンドル、ワールド、座標が各ティック開始時に一定順序でスナップショット化されます。コマンドはプレイヤー引数の解決に、グローバルインスタンスは対象プレイヤーの選択にこれを使います。
10. **粒度の粗いイベントでハンドラを軽く保つ。** `PlayerMoveBlock` はプレイヤーが新しいブロックへ移動したときにのみ発火します。移動ハンドラは他のサーバー実装でプラグイン起因のラグを生む最大の要因です。
11. **属性には Calx のコード生成機構が必要である。** ここにあるホスト API 機能のほぼすべてが属性（`@command`、`@save`、`@message` など）で表現されています。ホスト API をコンパイラにハードコードしないよう、Calx には、コンパイル時にコードを生成する属性をライブラリが定義できる仕組みが必要でした。現在はその仕組みがあり、SDK の属性はそれを使って書かれています。
12. **グローバルシステムの棚卸し（`P0.4`）に関わるバニラ互換課題。** エンティティセレクタ（`@a[distance=..10]`、`@p`）やプレイヤー名引数は全リージョンのプレイヤーを参照できる必要があり、ブロードキャストは同じティック内に全リージョンへ届く必要があります。
