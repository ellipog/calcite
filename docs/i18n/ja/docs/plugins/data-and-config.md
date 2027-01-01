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

`entity` のキーは、いずれかのワールドにいるエンティティ、または同じ呼び出しで今スポーンさせたエンティティのハンドルです。プレイヤーのエンティティはプレイヤーとして、エンダードラゴンの部位はドラゴンとして扱われます。エンティティの保存されるレコードは、そのエンティティが完全にいなくなると（倒される、デスポーンする、破棄される）、その時点でプラグインが読み込まれていなくても削除されます。呼び出しでスポーンさせたエンティティをワールドが拒否した場合、保存されるレコードは 30 秒後に削除されます。チャンクとともにアンロードされたときや、ディメンションを移動したときは残ります。プレイヤーの肩に止まったオウムは破棄されるため、そのレコードも削除されます。チャンクのキーは、[`chunk_at`](worlds-and-blocks.md#chunks) またはチャンクのイベントから得たハンドルです。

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

## キーごとの永続データ {#persistent-data-by-key}

実行時にキーが変わる場合は `calcite.persistent_data` を使います。`PersistentData.new()` は空のコンテナを作ります。`load(ctx, per)` と `save(ctx, per)` は、プラグインと所有者の組み合わせごとに `@save` とは別のレコードを 1 件使います。`calcite.kit` の `Per` を渡してください。`persistence` 権限が必要で、レコードの上限は 1 MiB です。グローバルインスタンスでは `load_player` と `save_player` に UUID を渡せば、オフラインのプレイヤーのデータも扱えます。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

パスには `craft/rank` のように ASCII の英小文字、数字、`_`、`-`、`.`、`/` を使います。アイテムに対して `write_item` を呼ぶと、`custom_data` の自分のプラグインの名前空間にある有効なパスを置き換えます。他のキーはそのまま残ります。`from_item` の後に自分のプラグインがアイテムに付けたキーは、`put_data` によるものも含めて削除されます。スロットに書き込む前に[編集したアイテム](inventories.md)をビルドしてください。クライアントからも見えるデータなので、判定の基準になる値はサーバーに保存してください。

`set` と `get<T>` は `Nbt` を使い、リストや入れ子のコンテナも扱えます。文字列には `set_string` と `get_string`、配列やその他の生のタグには `set_tag` と `tag` を使います。`keys()` はその時点のキーの一覧を返します。`has` はパスの有無を、`has_type` は格納された `DataKind` を調べます。パスがなければ `none` または `get_or` に渡した既定値を返します。整数のビット幅だけが違う場合も、型が合わなければ `bad_layout` になります。`@nbt` レコードの中では、ほかの場所と同じく、小さい整数は広げて読み込まれます。

`copy_to(mut target, false)` は既存の値を保持します。同じキーの値を上書きするには `true` を渡します。`bytes()` は相対パスを持つ無名の NBT 複合タグを 1 つエンコードします。`read_bytes(bytes)` は内容を置き換え、`read_bytes(bytes, false)` は同じキーの場合に読み込んだ値を優先してマージします。コンテナの入れ子は 64 段までで、エンコード後のサイズと計上されるメモリの上限はそれぞれ 2 MiB です。読み込みに失敗しても内容は変わりません。

### 独自のブロックエンティティのデータ {#data-on-a-custom-block-entity}

プラグインが登録した型に `BlockIdentity` を使います。設置時に、新しい正のシリアル番号を渡して `initialize` を呼び出します。次回以降のリージョンコールバックで `load_data(ctx, serial)` が型、ワールド、位置、シリアル番号を確認します。まだレコードがなければ空の `PersistentData` を返します。

`save_data` には `world_write` が必要で、呼び出しが成功した後にレコード全体を置き換えます。それまで `load_data` は古いレコードを返すため、一度だけ読み込み、変更してから保存してください。1 回の呼び出しで複数回保存した場合は、最後のものが有効です。キーの削除には `remove` または `clear` を使います。ブロックエンティティ全体の上限は 1 MiB で、超えると保存は `budget_exceeded` で失敗します。同じ位置に置き換わったブロックは空のレコードから始まります。読み取れないレコードは `bad_layout` で失敗し、空の `PersistentData` を保存するとリセットできます。

同期は既定で有効です。通常のクライアント更新にレコードを含めない場合は、型の登録時に `sync:0b` を指定します。コマンドやバックアップでデータをコピーできます。機密情報は別に保管し、所有権は個別に確認してください。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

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

## 設定のセクション {#config-sections}

設定が入れ子になっている場合や、実行時にキーが決まる場合は `calcite.configuration` を使います。パスの引用符は TOML と同じ規則に従います。`quote` を使うと、ドットや引用符を含む名前でもパスの 1 つの要素になります。設定がない場合に限り 3 を使います。パスや型が不正な場合や、値が範囲外の場合はエラーになります。

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` はセクション内の名前を、`paths()` はすべての階層のキーのパスを列挙します。`set_defaults` と `add_default` で指定した補完値は、`is_set` の判定には含まれず、`has` の判定には含まれます。`section` は独立したコピーを返します。`set` と `remove` はメモリ上のコピーを編集します。`encode()` はコメントと補完値を除いた検証済みの TOML を生成します。読み込み時に `write_defaults` を呼び出すと、セクションの値のうち `config.toml` にないものが、補完値も含めて追加されます。

再読み込み後も `SectionPath` を保持し、最新の設定を `read` または `defaults` に渡せます。`SectionPath.root()` から始めるか、TOML のパスを解析してください。`child` は文字列全体を 1 個のキーとして追加するため、この例では `north.east` が 1 つのグループ名になります。`parent` で 1 階層上に移動し、`relative_to` で上位セクションからの相対パスを取得できます。`install` は明示的に設定した値のコピーを持つテーブルをそのパスに置きます。そこにあるローカルの値は、テーブルでない場合も置き換えます。置き換え先の既定値とファイルは変更しません。

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

`SectionPath` は設定そのものにも使えます。`section(settings, path)` はその下のセクションを探し、なければ `none` を返します。`create` は別のセクションの値をコピーしたセクションを作り、`Section.new()` を渡すと空のセクションを作ります。`set` と `remove` はその中の設定を変更します。`at` は設定の完全なパスを返し、これは `get_int`、`set_typed`、`add_default` など `settings` のほかのメソッドに渡せます。変更は上位のセクションやほかのパスからもすぐに見えます。パスの先にセクションがなくなっていると、どの呼び出しも失敗します。`create` で置き換えた後は、以前のパスも新しいセクションを指します。

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

コマンドで受け取る `groups/north.east` のように別の区切り文字を使うパスには、`SectionPath.split(text, '/')` を使います。名前は書かれたまま扱われます。`join('/')` は名前を元どおりにつなぎ、名前に `/` が含まれていると失敗します。

`get_bools` は真偽値の配列を、`get_numbers` は整数や浮動小数点数の配列を読み取ります。型が異なる値が一つでもあると読み取りに失敗します。`fill_defaults` はテーブル内を含め、既定値の足りない項目だけを補います。既存の配列はそのまま残ります。既定値を重ねるには、優先する値で `set_defaults` を呼び出してから、次の値で `fill_defaults` を呼び出します。`get_defaults()` は設定で上書きされた値も含め、既定値の独立したコピーを返します。

誤った値が 1 つあっても、ほかの設定はそのまま使えます。既定値を設定してから `drop_mistyped()` を呼び出してください。型が既定値と異なる設定を取り除いて既定値が使われるようにし、それぞれについてメッセージを返します。既定値が浮動小数点数なら、整数も受け付けます。配列の要素は既定の配列と同じ型でなければなりません。`set_vector` と `set_location` は浮動小数点数を書き込むため、既定値には `y = 64.0` のように小数点を付けてください。[型付きの設定](#typed-settings)は確認しません。既定値のない設定はそのまま残り、ファイルも変更しません。範囲外の数値のように、型が正しくてもエラーになる値もあります。その場合は `remove` で取り除いてから読み直すと、既定値が得られます。

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

混在する配列には `array(path)` を使います。ファイルの配列を空でも丸ごと選びます。キーがない場合や値の型が違う場合は既定の配列を選び、それもなければ `none` を返します。`array_or(path, fallback)` は設定の既定値の代わりに指定したリストを使い、省略時は `[]` を使います。`is_array(path)` が既定値を調べるのはファイルにキーがない場合だけです。不正なパスやスカラーを経由するパスは引き続きエラーになります。

次の例では各ウェーブの個体数を 1 から 64 の範囲に絞ります。`waves.sizes = [4, "8", false, 0, 4]` なら `[4, 8, 4]` を返します。

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

`ConfigArray` の各メソッドは変換できない要素を飛ばし、順序と重複を保ちます。既定値で再試行しません。`strings()` は文字列、数値、真偽値を受け付けます。`bools()` は真偽値と、完全に一致する文字列 `"true"`、`"false"` を受け付けます。`sections()` はテーブルだけを選びます。

`i8s()`、`i16s()`、`i32s()`、`i64s()` は、基本多言語面（BMP）の数字を含む 10 進文字列の範囲を確認します。整数の幅を狭めると下位ビットが残ります。`i8s()` では 128 は −128 になり、`"128"` は飛ばされます。浮動小数点数はゼロに向けて切り捨て、範囲外なら上限か下限、NaN ならゼロになります。8 ビットや 16 ビットに変換するときは、浮動小数点数をいったん `i32` にして下位ビットを取ります。`f32s()` と `f64s()` は数値文字列、NaN、無限大を受け付けます。有限値が必要なら確認してください。

`utf16_units()` は UTF-16 の符号単位が一つだけの文字列と、数値を `i32` に変換した後の下位 16 ビットを `u16` として返します。独立した `items` リストを編集し、`settings.set(path, Toml.Array(values.items))` でスナップショットに書き戻します。

24 ビットの整数の色は `get_rgb` で読みます。`x`、`y`、`z` を持つテーブルでは、`get_block_pos` は符号付き 32 ビット整数を要求し、`get_vector` は有限の数値を受け付けます。`get_location` には `world` にワールド名も必要です。角度 `yaw` と `pitch` の単位は度で、既定値はゼロです。個々のフィールドには既定値を適用できます。設定自体がなければ `none` が返ります。フィールドが不足していたり型が違ったりするとエラーになります。

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

`world` には完全なディメンション ID を保存します。検索には名前の完全一致が必要です。オーバーワールドには `minecraft:overworld` を使います。`overworld` だけでは解決できません。`NamedLocation.capture(ctx, at)` で記録し、位置が必要なときに `resolve(ctx)` で読み込み済みのワールドを探します。検索時にワールドを読み込むことはありません。同じスナップショットで `set_rgb`、`set_block_pos`、`set_vector`、`set_location` を使うと、それぞれメモリ上の設定全体を置き換えます。

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` は不透明度を先頭に置いた色を読み取ります。`0x80ff0000` なら半透明の赤です。`get_uuid` はハイフンの有無にかかわらず UUID を読み取ります。`get_timestamp` は `2027-01-05T18:00:00Z` のように UTC からのオフセットが付いた日時を読み取り、`calcite.kit` の `now_millis` と同じく 1970 年からのミリ秒を返します。オフセットがなければエラーになります。書き込みには `set_argb`、`set_uuid`、`set_timestamp` を使います。

アイテムのレジストリが使えるようになると、`settings.get_item(ctx, "reward")` で 1 つの SNBT 文字列からスタック全体を読み取れます。`settings.set_item(ctx, "reward", item)` は書き出して読み直したスタックが同じことを確認してからスナップショットを変更します。どちらもホストのアイテム検証を使い、SNBT テキストは最大 2 MiB です。インベントリは変更しません。

アイテムの設定がなければ `none` を返します。`String` 型のエラーにはパスと解析または検証に失敗した理由が含まれます。コンテナの入れ子はスタック全体で 64 階層までで、ルートとコンポーネントも数えます。

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` は、`/tellraw` と同じ書き方の SNBT 文字列 1 つからテキストコンポーネントを読み取ります。`set_text` は、クリックやホバーの動作も含めてコンポーネント全体を保存します。どちらの場合も、コンポーネントとして正しいかをホストが確認し、上限はスタックと同じです。結果は `player_send` などの呼び出しに渡せる NBT です。プレーンテキストには、`goodbye` のように SNBT 用の引用符も必要です。`<gold>Hello` のような[マークアップ](calling-the-host.md#ids-and-text)の場合は、文字列として読み取って `Text.parse` に渡します。

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` と `get_texts` はこのような文字列の配列を読み取り、`set_items` と `set_texts` は書き込みます。不正な要素が 1 つでもあると、呼び出し全体が失敗します。エラーはその要素を示し、2 番目なら `starter[1]` となります。`sections(path)` はテーブルの配列に含まれる各テーブルをセクションとして返し、`set_sections` はそれらを既定値なしで書き戻します。

`copy_to(mut target, replace)` はセクションの値を別のセクションにテーブルごとに統合します。`false` なら対象の値を残し、`true` ならコピーした値を優先します。型付きの設定は、常に全体を残すか置き換えます。既定値はコピーされません。明示的な値にするには、`get_defaults()` が返すセクションをコピーします。

保存されるレコードやメッセージには、`snapshot()` で設定済みの値の `SectionSnapshot` を作ります。2 月 30 日のように TOML に残せない値があると失敗し、レコードは元のままです。`section()` は値を読み取りや編集のために返しますが、既定値は含みません。次の例では、各プレイヤーが選んだ値がファイルの設定より優先されます。

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## 型付きの設定 {#typed-settings}

1 つの設定にさまざまな種類の値が入る場合は、型も一緒に保存します。`set_typed` は型の名前を付けたテーブルを書き込み、`typed` はその型の値だけを読み取ります。ファイルの値が別の型だったり、値がなかったりする場合、既定値の型が合っていればそれを返し、合わなければ `none` を返します。`typed_or(path, fallback)` は設定の既定値の代わりに指定した値を使います。値は必ず丸ごと扱われるため、既定値が個々のフィールドを補うことはありません。ただし `write_defaults` はファイルにないキーをすべて追加するため、フィールドも補います。`type` が正しくてもフィールドが不正ならエラーになります。

| 型 | ファイルの `type` | フィールド |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`、`y`、`z`。必要に応じて `world`、`yaw`、`pitch` |
| `Direction` | `direction` | `yaw`、`pitch` |
| `Vec3` | `vector` | `x`、`y`、`z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` は `SavedLocation`、`PlayerRef`、`SavedItem` を作り、`resolve(ctx)` は元のものを探します。対象は、読み込み済みのワールド、サーバーが見たことのあるプレイヤー、レジストリにあるアイテムです。見つからなければ `resolve` は失敗します。`Direction.toward(vector)` と `vector()` はベクトルと向きを相互に変換します。空の `world` はワールドなしを表すため、上の位置のワールドは 0 として解決されます。`write_defaults` は `world` がないと既定値から補うため、この行は残してください。次の例では、アリーナのあるワールドを補います。

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

独自の型には `Setting` を実装し、プラグイン ID で始まる名前を付けます。変換は `std.toml` の `@toml` が生成します。`set_typed` はテーブルを読み直し、失われたものがあれば失敗します。

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## サーバーの鉱石の非表示設定 {#server-ore-settings}

`plugin.toml` (`api_version = "1.68"`) で `commands` と `ore_settings` を要求し、所有者に[明示的な付与](../guide/configuration.md#anti-xray)を依頼してください。コマンドは管理者だけが実行できるようにします。リージョン、グローバル、サーバーの各スコープのコマンドハンドラーで `try ctx.ore_setting("hide-ores", "true")` を呼び出します。キーごとに 1 コマンドにつき 1 回まで設定できます。

`hide-ores` と `hide-ores-raycast` は `true` または `false` を受け付けます。`hide-ores-decoys` は `false`、`veins`、`true`（`veins` と同じ）、`full` を受け付けます。`hide-ores-extra-blocks` には `vault,trial_spawner` のように、登録済みのブロック ID をカンマ区切りで 64 個まで指定します。空文字列でリストを消去します。名前空間を含めて 4096 バイト以内にしてください。

呼び出しが成功すると変更がキューに入ります。ハンドラーが失敗の応答を返さずに正常終了すると、Calcite がティックスレッドの外で変更をまとめて書き込み、次回起動時に反映します。変更前後の値や書き込みエラーはログで確認します。

キーの重複時や前の書き込みが未完了の場合は `conflict` が返ります。キーや値が不正なら `bad_argument`、未知のブロックなら `not_found`、コマンド処理以外（入力候補の生成時など）では `wrong_phase` が返ります。記録中、再生中、サーバーの停止処理中、書き込み禁止時には `denied` が返ります。環境変数で上書きされる設定やファイル内で解釈が曖昧な項目への書き込みは拒否されます。

## データフォルダー {#the-data-folder}

もともと Java プラグインだったプラグインのファイルは `plugins/<Name>/` にあり、コードの途中でそのファイルを読み書きします。Calcite でも同じことができます。`plugin.toml` の `data_folder` で `plugins/` 内のフォルダーを 1 つ指定すると、以下の呼び出しがその中で動き、`on_load` でもその場で結果を返します。

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

Calcite 用に書くプラグインには、上のレコードと設定か、ティックを止めない [`async_file`](async-io.md) のほうが向いています。

名前は英字、数字、`_`、`-`、`.` の 1～64 文字で、実際のフォルダーと同じ綴りにします。大文字と小文字の違いにかかわらず、ほかのプラグインのフォルダーやプラグインのソースのフォルダーを指定したプラグインは読み込まれません。2 つのプラグインが同じフォルダーを指定した場合は、どちらも読み込まれません。片方を削除するか、`plugins/capabilities.toml` で片方の `deny` に `data_folder` を入れてください。`require-trusted-plugins=true` では、管理者が権限を付与するか、プラグインを信頼する必要があります。Calcite はフォルダーに `.calcite-owner` というファイルを置き、プラグインの ID を書き込みます。プラグインからは見えず、変更もできません。プラグインがどのフォルダーを使うかは、コンソールに一度だけ表示されます。

`plugins/<id>/` に別のプラグインの `.calcite-owner` がある場合も、プラグインは読み込まれません。そのプラグインのファイルを自分の設定やデータパックとして読んでしまうためです。フォルダーを移動するか削除してください。ファイルを新しいプラグインで使うには、代わりに `.calcite-owner` を削除します。

`data_folder` には `["Vault", "Shop"]` のようなリストも指定できます。もともと複数の Java プラグインだったプラグイン用です。どの名前にも同じ規則が当てはまり、パスは `Vault/config.yml` のようにフォルダー名で始めます。`data_folder_rename` でファイルを別のフォルダーへ移せます。`[Vault] ` で始まるログの行は、プラグイン ID の代わりにその名前で表示されます。コマンドの前にフォルダー名を付けることもできます。[コマンド](commands-and-permissions.md)を参照してください。

| 呼び出し | 動作 |
| --- | --- |
| `data_folder_read(path)` | ファイル全体を読み取ります。最大 16 MiB。 |
| `data_folder_read_part(path, from, length)` | 指定したバイト位置から最大 16 MiB を読み取ります（1.900 以降）。末尾では少なくなるか、何も返りません。16 MiB を超えるファイル用です。 |
| `data_folder_write(path, data)` | ファイルを置き換えるか作成します。最大 16 MiB。隣に書き出してから名前を変えて置き換えるため、サーバーがクラッシュしても古いファイルか新しいファイルのどちらかが残ります。 |
| `data_folder_append(path, data)` | ファイルの末尾に追加するか、作成します。 |
| `data_folder_stat(path)` | `DataFolderStat`：ファイルかフォルダーか、サイズ、最終更新日時。 |
| `data_folder_list(path)` | フォルダー内の名前。並べ替え済みで、間はゼロバイトです。 |
| `data_folder_make(path)` | フォルダーと途中の足りないフォルダーを作成します。作成したら 1、すでにあれば 0。 |
| `data_folder_remove(path)` | ファイルか空のフォルダーを削除します。 |
| `data_folder_rename(from, to)` | ファイルかフォルダーを移動します。ファイルは移動先のファイルを置き換えます。 |
| `data_folder_space(path)` | `DataFolderSpace`: ディスクの容量、空き容量、サーバーが使える空き容量。 |
| `data_folder_set_modified(path, modified)` | ファイルやフォルダーの最終更新日時を設定します。1970 年からのミリ秒数です。 |

リージョン、グローバルインスタンス、`NetCtx` で使えます。パスはフォルダーからの相対パスで、名前を `/` で区切り、最大 512 バイトです。`stat`、`list`、`make`、`space` では、空のパスがフォルダー自体を表します。`write`、`append`、`rename` は、ファイルの置き場所のフォルダーを作成しません。呼び出しが失敗すると、`plugins/SetHome/homes.yml: not found` のような理由を `last_error` で取得できます。

| ステータス | 条件 |
| --- | --- |
| `not_found` | ファイル、または途中のフォルダーがない。 |
| `denied` | パスがフォルダーの外に出る、リンクを通る、システムに拒否された、ファイルが読み取り専用、またはフォルダー直下の `plugin.toml`。 |
| `io_error` | それ以外：ディスクの空き不足、ファイルが必要な場所にフォルダーがある、フォルダーが空でない、16 MiB を超えるファイルを丸ごと読もうとしたなど。 |
| `budget_exceeded` | このティックで 4,096 回呼び出したか 64 MiB を読み書きした、またはこのティックがプラグインのファイルと[チャンク](calling-the-host.md)を全プラグイン合計で 15 秒待った。`crash-hang-seconds` か `max-tick-time` が 25 秒に満たなければ、これより短くなる。`on_load` と `on_unload`、および [`hold_tick`](capabilities-and-budgets.md) を持つプラグインの各ティックでは 65,536 回と 1 GiB。サーバーの起動中と停止中の読み込みと終了には時間の制限がない。 |

1.900 以降、`world_folder_stat(path)` と `world_folder_list(path)` は、サーバーのワールドフォルダーについて同じことを返します。そこでワールドを探すプラグインのためのものです。`dimensions/minecraft/the_nether` はネザーのフォルダーです。開いているワールドには、何も保存されていなくても `region`、`entities`、`poi`、`data` フォルダーがあります。返すのは名前、サイズ、日時で、ファイルの中身は返しません。`dimensions` の外では、ワールドフォルダー直下にあるものだけです。

権限 `world_files` があると、バックアップを作るようなプラグインはワールドフォルダー全体を見て読むことができます。`world_file_open(path)` は番号を返し、`world_file_read(file, from, length, wait)` はファイルの一部を返し、`world_file_close(file)` はファイルを手放します。読むのはサーバーが作ったコピーなので、プラグインがどれだけ時間をかけても、その間に何が保存されても、リージョンファイルは完全なままです（[D3000](../../../../decisions/D3000.md)）。コピーができるまで、読み取りは `pending` を返します。`wait` を付けるとコピーを待ち、その間ティックは止まります。ファイルは 1 つずつ完全です。すべてのファイルが同じ時点のものであるバックアップには、前に `save-off` と `save-all flush` を、後に `save-on` を使ってください。プラグインが同時に開けるファイルは 16 個までです。コピーの合計は、1 つだけ開いている場合を除いて 1 GiB までで、ディスクには常に 1 GiB の空きを残します。`seed-protection` のためのワールドの秘密 `worldgen_secret.dat` は見えません。これがあると鉱石の場所を計算できるためです。バックアップと一緒に、自分でコピーを保管してください。記録には読んだバイト数とそのチェックサムだけが残り、中身は残りません。そのため、再生は読み取りに来たところから先は同じになりません。

サーバーは Paper と同じようにディスクを待つため、ディスクが遅ければティックも遅くなります。この時間はプラグインの負担になりません。[予算](capabilities-and-budgets.md#what-a-budget-measures)に含まれず、呼び出しが失敗扱いになることもありません。

呼び出しが書き込んだ内容は、その後に呼び出しが失敗しても残ります。[再読み込み](reloading.md)で新しいバージョンを読み込んでいる間や、ホットリスタートの新しいプロセスが試用中の間は、変更はメモリに置かれます。そのプラグイン自身の呼び出しからは見え、引き継ぎが済むとディスクに書き込まれます。記録には（ワールドのファイルを除き）ファイルの内容も含めてすべての呼び出しの結果が残り、再生ではディスクを一切読み書きしません。

フォルダー名が大文字と小文字の違いを除いてプラグイン自身の ID と同じ場合、`plugins/<id>/data/` のデータパックは読み込まれません。

1.900 からは、同じ権限で、Paper で使っていた `homes.db` のような SQLite データベースをデータフォルダーに置けます。[データベースの呼び出し](api/database.md)を使います。これは独自のデータベースドライバーを持つコードのためのもので、Calcite 向けに書くプラグインには [`async_sql`](async-io.md) のほうが向いています。パスの規則と、バイト数と時間の上限はフォルダーと同じですが、呼び出し回数には数えません。ティックの時間を使い切ってもまだ実行中の文は、SQLite の `interrupted` で終わります。サーバーの起動時や停止時の `on_load` と `on_unload` では、1 回につき 10 分まで使えます。`later` を付けた呼び出しがティックを止めるのは、全プラグイン合わせて最大 5 ミリ秒までで、その後はティックの外で続きます。ファイルは SQLite 自身が書き込むため、読み込み中や試用中の新しいバージョンによる変更はメモリに置かれず、すぐにファイルに入ります。そのバージョンが引き継がなくても残ります。新しいバージョンが引き継ぐと、古いバージョンのデータベースは閉じられます。

| 呼び出し | 動作 |
| --- | --- |
| `database_open(path, flags)` | ファイルを開きます。パスが空ならメモリ上のデータベースを開きます。 |
| `database_run(database, sql, later)` | テキスト内のすべての文を実行します。行は返しません。 |
| `database_prepare(database, sql)` | 文をコンパイルし、パラメーターと列を返します。 |
| `database_step(statement, start, values, most, later)` | 文を進め、次の行を返します。 |
| `database_result(call, wait)` | ティックの外で続いた呼び出しの応答を返します。 |
| `database_columns(statement)` | 各列の表と型を返します。 |
| `database_reset(statement, drop)` | 文を最初からやり直せるようにするか、破棄します。 |
| `database_set(database, setting, value)` | ロックを待つ時間や SQLite の上限を設定するか、実行中のものを止めます。 |
| `database_copy(database, name, path, restore)` | データベースをファイルにコピーするか、ファイルでデータベースを置き換えます。 |
| `database_close(database)` | データベースを閉じます。 |

プラグインのデータは、ワールドのチャンクの保存先とは別です。プラグインは、`world_create` で作ったワールドのチャンクも保存できます：[ワールドの作成](worlds-and-blocks.md#storage)と[ワールドストレージプロバイダーの契約](../../../../../docs/plugins/STORAGE.md)を参照してください。

リファレンス（英語）：[データ](../../../../../docs/plugins/api/data.md)、[設定](../../../../../docs/plugins/api/config.md)、[データフォルダー](../../../../../docs/plugins/api/data_folder.md)。
