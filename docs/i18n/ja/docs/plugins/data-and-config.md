---
title: データと設定
description: @save と @session によるプレイヤー、エンティティ、チャンク、ワールド、プラグインごとのレコードの保持と、@config によるプラグインの config.toml の読み取り。
---

# データと設定

ホストはプラグインのデータを代わりに保持します：プレイヤー、エンティティ、チャンク、ワールド、またはプラグインのグローバルインスタンスに属する NBT のレコードです。レコードは所有者とともにリージョンからリージョンへ移動し、保存されるレコードはワールドのセーブと一緒にワールドの横に書き込まれます。ネイティブプラグインは、[live インスタンス](live-instance.md)を除き、呼び出しの間に独自の状態を保持しないため、覚えておく必要があるものはすべてここに置きます。設定は `plugins/<id>/config.toml` に置きます。ホストがこのファイルを読み取り、プラグインが既定値で埋めます。

## 例 {#example}

各プレイヤーに、参加した回数を添えて挨拶します。挨拶の文言は設定から読み取ります。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

プラグインは `plugin.toml` で `events` と `persistence` を要求します。これらの権限は要求すれば付与されます。初回の実行時、ホストは既定値で `plugins/visits/config.toml` を書き込みます：

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## 所有者と保持期間 {#owners-and-lifetimes}

レコードは所有者、保持期間、名前で特定されます。所有者は `DataOwner` とキーです：

| 所有者 | キー | 保持の基準 |
| --- | --- | --- |
| `global` | 0 | プラグイン。 |
| `player` | プレイヤーのハンドル | プレイヤーの UUID。そのため、再参加したときにもレコードがあります。 |
| `entity` | エンティティのハンドル | エンティティの UUID。 |
| `chunk` | チャンクのハンドル | チャンクのワールドと位置。リージョンが分割や統合されると、チャンクとともに移動します。 |
| `world` | ワールドのハンドル | ワールドの名前。 |

`entity` のキーは、いずれかのワールドにいるエンティティ、または同じ呼び出しで今スポーンさせたエンティティのハンドルです。プレイヤーのエンティティはプレイヤーとして、エンダードラゴンの部位はドラゴンとして扱われます。エンティティの保存されるレコードは、そのエンティティが完全にいなくなると（倒される、デスポーンする、破棄される）削除されます。チャンクとともにアンロードされたときや、ディメンションを移動したときは残ります。プレイヤーの肩に止まったオウムは破棄されるため、そのレコードも削除されます。チャンクのキーは、[`chunk_at`](worlds-and-blocks.md#chunks) またはチャンクのイベントから得たハンドルです。

保持期間は `Lifetime` です：

| 保持期間 | 続く期間 |
| --- | --- |
| `saved` | 削除されるまで。自動保存のたびとシャットダウン時にワールドの横に書き込まれ、救済ジャーナルも通るため、クラッシュしてもワールドとずれることはありません。 |
| `session` | 所有者がいなくなる（プレイヤーがログアウトする、エンティティがいなくなるかアンロードされる、またはチャンクやワールドがアンロードされる）か、サーバーが停止するまでメモリ上に。ホットリスタートでは引き継がれます。その時点で読み込まれていないエンティティやチャンクのレコードは、30 秒たっても読み込まれなければ削除されます。 |

保存されるレコードはワールドのフォルダーの横の `plugins-data/<id>/` に置かれ、フォルダーの中には置かれないため、ワールド自体のファイルはバニラが書き込んだままです。

## 書き込みが見えるタイミング {#when-writes-are-seen}

呼び出し自身の読み取りには、その書き込みがすぐに反映されます。リージョンでは、そのティックの残りの間、同じリージョン内の後続の呼び出しにも反映されます。バリアより前に別のリージョンに反映されるのは 2 つの場合だけです：そのプレイヤーについての呼び出しで書き込まれたプレイヤーのセッションのレコードはプレイヤーのハンドルに付いていき、プレイヤーの保存されるレコードはそのプレイヤーのコマンドから次のコマンドへ付いていきます。ティックの終わりのバリアで各リージョンの書き込みがリージョンの昇順に適用され、その後はすべてのリージョンとグローバルインスタンスに反映されます。現在、サーバーはワールドを 1 つのリージョンとして実行しています。グローバルインスタンスからの書き込みは、その呼び出しが戻ったときに適用されます。失敗した呼び出しの書き込みは破棄されます。

## @save と @session によるレコード {#records-with-save-and-session}

`@save(per: Owner.Player)` は構造体に付け、それを所有者ごとに 1 つの保存されるレコードにします。`@session` はセッションのレコードにします。`per` は `Owner.Global`、`Owner.Player`、`Owner.Entity`、`Owner.Chunk`、`Owner.World` のいずれかです。まだ存在しないレコードは空のレコードとして読み取られるため、すべてのフィールドに既定値が必要です。

構造体には 3 つのメソッドが追加されます。`Owner.Global` では所有者のパラメーターは省かれます：

| メソッド | 動作 |
| --- | --- |
| `of(ctx, owner)` | レコード。なければ空のレコード。 |
| `put(ctx, owner)` | レコードを保存します。 |
| `clear(ctx, owner)` | レコードを削除します。 |

これらは SDK の `load`、`save`、`forget` のラッパーです。これらは `Stored` を実装した任意の型と `Per` を受け取ります。たとえば `load<RegionCtx, Tally>(ctx, Per.Player(player))` です。レコードの名前は型の名前なので、構造体の名前を変えると新しいレコードになります。

フィールドを変えたら `version` を上げます：`@save(per: Owner.Player, version: 2, migrator: "upgrade")`。古いバージョンで保存されたレコードは、読み取られる前に `@migrate` 関数 `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String` に渡されます。名前を変えたフィールドは、`@was("old")` で古い名前を読み続けられます。プラグインより新しいバージョンで保存されたレコードは読み取られません：`of` は理由をログに出力し、`bad_layout` で失敗します。

## データの呼び出し {#data-calls}

これらはリージョンとグローバルインスタンスで使え、`persistence` が必要です。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | NBT コンパウンドとしてのレコード。なければ空のバイト列。 | 不明な所有者、または 0 以外の `global` のキーは `bad_argument`。所有者の種類のハンドルでないキーは `bad_handle`。サーバーが知らないプレイヤー、エンティティ、チャンク、ワールドは `stale_handle`。 |
| `data_write(owner, key, lifetime, name, nbt)` | レコードを保存します。 | `data_read` と同じものに加え、空か 256 バイトを超える名前、1 MiB を超えるレコード、不明な保持期間は `bad_argument`。`nbt` が 1 つの NBT コンパウンドでない場合、もう一度書き出すとキーか文字列が 65535 バイトを、またはレコードが 1 MiB を超える場合、または保存されるレコードの入れ子が深すぎて保存できない場合は `bad_layout`。所有者の保存ファイルがあるのに読み取れない場合は `io_error`。 |
| `data_remove(owner, key, lifetime, name)` | レコードを削除します。 | `data_read` と同じものに加え、不明な保持期間は `bad_argument`。`io_error` は `data_write` と同じ。グローバルインスタンスからは、レコードがなければ `not_found`。リージョンでは、存在しないレコードの削除は成功します。 |

`player_data_read(uuid, name)` と `player_data_write(uuid, name, nbt)` では、プレイヤーがオフラインでも、UUID を指定してそのプレイヤーの保存されるレコードにアクセスできます。使えるのはグローバルインスタンスだけです。`Owner.Player` と `saved` で得られるものと同じレコードで、失敗のしかたは `data_read` や `data_write` と同じです。レコードがなければ読み取りは空のバイト列を返します。一度も参加したことがないプレイヤーに書き込んでも、プロフィールやセッションは作成されません。セッションのレコードには、プレイヤーがオンラインである必要があります。

## 設定 {#config}

`@config` は、フィールドがプラグインの設定になる構造体に付けます。各フィールドには既定値を付けます。フィールドの `///` コメントはキーの上に書き込まれます。フィールドには `bool`、整数、`f32`、`f64`、`String`、`List<String>`、`List<i64>` が使えます。`@derived` を付けたフィールドはファイルに含まれず、ほかのフィールドを読み取った後に構造体自身の `derive(mut self)` が設定します。

読み込み時、構造体は `write_default_config` を呼び出します：初回は `plugins/<id>/config.toml` に既定値を書き込み、それ以降はファイルにないキーを追加し、サーバー管理者の値とコメントは残します。`Config.get(ctx)` はこのティック時点の設定を返します。ファイルにないキーは既定値です。ファイルに型の違う値がある場合、`get` は理由をログに出力し、すべて既定値で返します。`Configured` を実装した構造体は、代わりに SDK の `config<C, T>(ctx)` で読み取れます。

ホストはプラグインの読み込み時にファイルを読み取り、[ライブリロード](reloading.md)が新しいバージョンを読み込むときにも読み直します。ホストはファイルだけのリロードを準備でき、リロードはバリアで反映されるため、すべてのリージョンとグローバルインスタンスが 1 ティックの間ずっと同じ設定を見ます。ただし、サーバーにはまだそのリロードを始めるものがありません：それ以外では、ファイルの編集はサーバーの再起動時に反映されます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `config_read()` | このティック時点の `config.toml` のテキスト。リージョンまたはグローバルインスタンス。 | |
| `config_write_default(toml)` | ファイルがまだなければ `toml` を設定として書き込み、あればファイルにないキーを追加します。ファイルは読み込みが成功したときに書き込まれます。`@config` がこれを呼び出します。グローバルインスタンスで、読み込みフェーズのみ。 | `toml` が TOML でなければ `bad_argument`。既存のファイルが読み取れなければ `io_error`。書き込めないファイルはログに記録されます。読み込み後は `wrong_phase`。 |

プラグインのデータは、ワールドのチャンクの保存先とは別です。プラグインは、`world_create` で作ったワールドのチャンクも保存できます：[ワールドの作成](worlds-and-blocks.md#storage)と[ワールドストレージプロバイダーの契約](../../../../../docs/plugins/STORAGE.md)を参照してください。

リファレンス（英語）：[データ](../../../../../docs/plugins/api/data.md)、[設定](../../../../../docs/plugins/api/config.md)。
