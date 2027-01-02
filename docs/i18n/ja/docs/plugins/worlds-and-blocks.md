---
title: ワールドとブロック
description: ワールドの検索と作成、境界とルールの変更、ブロックの読み書き、チャンクセクション全体、サウンド、パーティクル。
---

# ワールドとブロック

プラグインはワールドを `World` ハンドルで指定します。ハンドルは読み込まれたディメンションごとに 1 つです。ブロックの呼び出しは、ワールドと、呼び出し元のリージョン内の `BlockPos` を受け取ります。ブロックは[ワールド生成](worldgen.md)と同じく、ランタイムのブロックステート ID です。1 ティックの中で変更が互いに依存する機械には、どのワールドのブロックも即座に変更できる [live インスタンス](live-instance.md)をネイティブプラグインで使えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

ホストはワールドを検索でき、リージョンの呼び出しの中でブロックとハイトマップを読み取り、[モブ AI プロバイダー](providers.md#mob-ai)、[戦闘プロバイダー](providers.md#combat)、[ブロックのルールのプロバイダー](providers.md#block-rules)以外のリージョンの呼び出しの中でブロックを設定できます。[パーミッションチェック](providers.md#permission-checks)ではどちらもできず、これらの呼び出しは `wrong_phase` を返します。

## ワールド {#worlds}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `world_by_name(name)` | `minecraft:the_nether` などのディメンション ID に対応する、読み込まれたワールド。 | `not_found`。ホストにワールドの一覧がない場合は `wrong_phase`。 |
| `world_name(world)` | ワールドのディメンション ID。ワールド生成の呼び出し内でも使えます。 | 読み込まれていないワールドは `stale_handle`。 |
| `world_top_y(world, x, z, heightmap)` | バニラのハイトマップ（`HEIGHTMAP_WORLD_SURFACE` など）のいずれかで見た、列内で最も高いブロックの 1 つ上の Y。`block_get` と同じブロックから読み取ります。 | `HEIGHTMAP_WORLD_SURFACE_WG` と `HEIGHTMAP_OCEAN_FLOOR_WG` には `bad_argument`。この 2 つは生成中のチャンクだけが持ちます。別のワールドや呼び出し元のリージョン外の列には `out_of_region`。列のチャンクが完全に読み込まれていなければ `not_found`。読み込まれていないワールドには `stale_handle`。権限プロバイダーの呼び出しでは `wrong_phase`。 |

## ワールドの作成 {#creating-worlds}

プラグインは、サーバーの実行中にワールドを作成したり、テンプレートから複製したり、保存、リセット、削除したりできます。これらの呼び出しはグローバルインスタンスで実行し、`dynamic_worlds` 権限が必要です。この権限は、マニフェストで要求すれば、サーバー管理者が拒否しない限り付与されます。`require-trusted-plugins=true` では、`grant` を設定するか、プラグインを `trusted-plugins` に入れる必要があります（[権限](capabilities-and-budgets.md#capabilities)を参照）。

どの呼び出しも処理をキューに入れるだけで、処理はティックの外で行われます。`World` ハンドルを保持し、後のティックでもう一度確認してください。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `world_create(name, settings)` | プラグインの名前空間にワールドを作成します。その名前で保存済みのワールドがあれば、それを開きます。返されるハンドルは、最初は保留状態です。 | ほかのプラグインの名前空間は `denied`。255 バイトを超える名前、フォルダー名にできない名前、1 つのコンパウンドでない `settings`、キーが足りないか型の違う `settings`、`dimension_type`・`generator`・`seed` と併用した `like` は `bad_argument`。1 つの NBT タグでない `settings` は `bad_layout`。読み込み済みのワールドを指さない `like` は `not_found`。読み込み済みか準備中のワールドは `conflict`。ほかの `storage` と一緒に指定した `source` は `unsupported`。読み込み中、サービスの呼び出しの中、[live 呼び出し](live-instance.md)中に実行されるイベントハンドラーの中では `wrong_phase`。 |
| `world_open_state(world)` | 直近のティック境界の時点での `WORLD_OPEN_STATE_PENDING`、`WORLD_OPEN_STATE_READY`、`WORLD_OPEN_STATE_FAILED` のいずれか。失敗の理由はサーバーログにあります。準備ができていないワールドは、名前では見つかりません。 | これらのワールドのものでないハンドルと、なくなったワールドは `stale_handle`。 |
| `world_unload(world, save)` | プラグインが作成したワールドを保存してアンロードします。`save` は true でなければなりません。完了するまでは `pending` で失敗するので、後のティックでもう一度呼び出してください。 | プレイヤーがワールドにいる間、またはチャンクの読み込みか保存がまだ続いている間は `conflict`。サーバーはプレイヤーを移動させないので、外にテレポートしてからもう一度呼び出してください。`save` が false なら `bad_argument`。ほかのプラグインのワールドは `denied`。保存できなかったときは `io_error`。 |
| `world_snapshot(world)` | ワールドを保存してアンロードし、そのコピーを前回のものと置き換えて保持します。 | `world_unload` と同じ。下の説明も参照してください。 |
| `world_regenerate(world)` | 無人のワールドのスナップショットを置き換えてから同じ設定で再生成します。`world_snapshot` と同様に確認してください。 | `world_snapshot` と同様です。復旧用ジャーナルがもう一つあると `conflict` になります。新しいスナップショットの保存後にリセットが失敗しても、そのスナップショットは残ります。 |
| `world_rollback(world)` | ワールドをアンロードし、スナップショットに戻します。 | 同上。 |
| `world_delete(world)` | ワールドをアンロードし、ワールドとそのスナップショットを削除します。テンプレートは残ります。 | 同上。 |
| `world_open(name, settings)` | 呼び出しの間に、任意の名前空間のワールドを開きます。なければ作成します。ハンドルはすぐに使えます。 | 開いている、または開く途中のワールドでは `conflict`。`bad_argument` は `world_create` と同じ。作成も読み込みもできなければ `io_error`。ロード中、サービス呼び出しの中、およびひとりでに変化するブロックのイベントのようなワールドに関する別の処理の途中では `wrong_phase`。ネイティブプラグインと、入力の記録中や再生中は `unsupported`。 |
| `world_close(world, save)` | プラグインが開いたワールドを、呼び出しの間に閉じます。`save` がなければ、最後の保存以降の変更は捨てられます。同じ呼び出しで別のワールドへ送ったプレイヤーは、先にそこから出ます。 | ワールドにプレイヤーがいる間は `conflict`。オーバーワールドと、プラグインに `whole_world` がない場合のサーバー自身のネザーとエンドでは `denied`。保存できなければ `io_error`。それ以外は `world_open` と同じ。 |
| `world_remove(name)` | 開いていないワールドのフォルダーを、呼び出しの間に削除します。 | 開いているか開く途中のワールド、フォルダー内に別のワールドかリンクがあるワールドは `conflict`。オーバーワールドと、プラグインに `whole_world` がない場合のサーバーが作っていないフォルダーは `denied`。なければ `not_found`。ディスクの操作に失敗すれば `io_error`。それ以外は `world_open` と同じ。 |
| `world_move_out(name, path)` | 開いていないワールドのフォルダーを、呼び出しの間にプラグインのデータフォルダーへ移します。新しいワールドを作るときに古いものを残しておくプラグイン向けです。 | そのパスにすでに何かあれば `conflict`。ワールドがないか、パスの親フォルダーがなければ `not_found`。それ以外は `world_remove` と `data_folder_make` と同じ。 |
| `world_clone(from, to)` | ワールドをチャンク、モブ、データ、設定ごと、呼び出しの間に新しい名前でコピーします。コピーは `world_open` で開きます。開いているワールドは先に保存されます。 | 新しい名前が使われていれば `conflict`。それ以外は `world_remove` と同じ。 |

`settings` は NBT コンパウンドです：

| キー | 内容 |
| --- | --- |
| `dimension_type` | ディメンションの種類の ID。`minecraft:overworld` や[プラグイン独自のもの](registries.md#biomes-and-dimension-types)など。 |
| `generator` | ノイズ設定の ID（例 `minecraft:overworld`）または `minecraft:flat`。 |
| `seed` | Long。 |
| `like` | API 1.11 以降。上の3つの代わりに、読み込み済みのワールドの名前を指定します。新しいワールドは、シード値をプラグインに知らせずに、そのワールドと同じように生成されます。 |
| `flat` | `minecraft:flat` で必須。例 `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | ノイズ生成でバイオームを固定する場合に指定します。例 `minecraft:desert`。 |
| `structures` | 任意。`0b` で構造物の生成を無効にし、`1b` で有効にします。 |
| `storage` | 任意。既定値の `anvil`、またはプラグインの[ストレージの取得](../../../../../docs/plugins/STORAGE.md)の名前。 |
| `source` | 任意。`anvil` でのみ使えます。ワールドがまだないときにコピーするテンプレートの名前。 |
| `snapshot` | API 1.188 以降で利用できます。古いホストはこの項目を無視します。 同じ名前空間で設定が一致する新しい Anvil ワールドに、プロバイダー指定のないスナップショットをコピーします。 `snapshot:"vault:arena"` |
| `seamless` | 任意。バイト値 1 にすると、両方のワールドのディメンションタイプが同じとき、プレイヤーは読み込み画面なしで出入りできます。クライアントには別のワールドだと知らされず、別のチャンクとエンティティだけが届きます。ワールドには保存されないので、毎回指定してください。まだ対応していないサーバーはこれを無視し、読み込み画面が表示されます。 |

`like` を使う場合は `flat`、`biome`、`structures` を省略します。それ以外の場合は毎回同じ値を指定します。

`world_open` は、Java から変換したプラグインのように、同じ呼び出しの中でワールドが必要なコードのためのもので、その間ティックを止めます。`storage` と `source` は受け取りません。保存済みのワールドは、渡された設定に関係なく元の設定を保ちます。その設定はワールドの `data/minecraft/world_gen_settings.dat` にあり、ワールドを閉じている間にプラグインがそこで変更した内容は反映されます。さらに8つのキーを使えます。`generator` が `minecraft:flat` のとき、コンパウンド `flat` は `server.properties` の `generator_settings` と同じ内容です。`minecraft:debug` なら、すべてのブロック状態が並ぶワールドになります。`biome` は、ノイズ設定を使うワールド全体に使う1つのバイオームの ID です。`stem` は、データパックのディメンションと同じ形でワールドの `type` と `generator` を持つコンパウンドで、`dimension_type`、`generator`、`flat` の代わりに使います。`structures` は byte で、0 なら構造物のないワールドになります。`temporary` は byte で、1 なら閉じたとき、またはクラッシュ後の次回の起動時に削除されるワールドになり、`world_load` と `world_unload` はこのワールドについては発火しません。`made` と `without` は、プラグインが[地形を自分で生成する](worldgen.md#in-the-running-plugin)ワールドのためのものです。`rules` は `pvp` と `spawn_mobs` の一方または両方に 1 か 0 のバイトを持つコンパウンドで、新しいワールドはその値を独自に持ちます。すでにあるワールドや、以前のものからコピーしたワールドは、元の値を保ちます。`older` は、26.1 より前の Bukkit サーバーでプラグインが作り、サーバーのワールドの隣にフォルダーがあるワールドの名前です。`name` のフォルダーがまだなければ、サーバーが先にそのフォルダーをコピーします。元のフォルダーは変更されません。`whole_world` が必要です。新しいワールドのスポーン地点は、プラグインが地形の一部を生成する場合を除き、バニラが新しいワールドに選ぶ場所になり、`world_look` の `spawn` で分かります。

すでに保存されているワールドは、作成時と同じ `dimension_type`、`generator`、`seed`、`storage` でのみ開けます。作成したワールドのプレイヤーと地形は、ほかのワールドと同じように動作します。再起動するとワールドは一覧から消えますが、プラグインがもう一度作成すると、保存済みのチャンクとともに戻ります。

次の `/duel` はテンプレート `duel` のコピーを開き、準備ができるとプラグインが小さな境界を設定します：

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

このプラグインは `commands`、`dynamic_worlds`、`persistence`、`world_write` を要求します。

### テンプレート {#templates}

テンプレートを複製するには、`calcite.properties` の `world-templates` に絶対パスかサーバーのユニバースからの相対パスを指定します。その下のサブフォルダーに未使用の Anvil ワールドを置き、フォルダー名を任意の NBT 文字列 `source` として `world_create` に渡します。名前に使えるのは ASCII の小文字、数字、`_`、`-` です。Calcite は `region`、`entities`、`poi`、`data` をティックスレッドの外でコピーし、ティックの境界でワールドを公開します。保存先が存在する場合は上書きせずに開きます。`level.dat` とプレイヤーファイルはコピーせず、ディメンションとジェネレーターには作成時の設定を使います。

バックアップから復元できるように、所有者は `daily-2026-12-30` のような日付入りのディメンションフォルダーのコピーをここに置けます。API 1.186 以降、`world_template_list` でその名前と日時が分かり、設定の `source_area` で必要な範囲のリージョンファイルだけをコピーできるので、大きなバックアップもすぐに開きます。`like` と `source` でコピーを開き、`copy_area` で範囲を読み、取り消しのできる編集として元のワールドに貼り付け、最後に `world_delete` でコピーを削除します。バックアップにないチャンクは生成されるので、その範囲が当時すでに探索されていたか確かめてください。コピー中のフォルダーも一覧に出るので、別の名前でコピーし、終わってから名前を変えてください。 日時は、`region` フォルダーに最後にファイルが追加または削除された時点です。その場で更新したバックアップの日時は古いままです。すでに存在するワールドを開くと `source` と `source_area` は無視されるので、先に古いコピーを削除するか、新しいコピーを別の名前で開いてください。

### スナップショット、ロールバック、削除 {#snapshots-rollback-and-deletion}

`world_snapshot`、`world_rollback`、`world_delete` は、プラグインのストレージにあるワールドに対しては `unsupported` で失敗します。対象は、サーバーが新規に、またはテンプレートから作ったワールドでなければなりません。以前からあったフォルダーは `conflict` で失敗します。プレイヤーがいるワールド、処理中のワールド、これらの操作のうちの別のものかアンロードが待機中のワールドも `conflict` で失敗します。

どれも完了するまでは `pending` で失敗するので、後のティックで同じ呼び出しをもう一度行ってください。完了後、そのハンドルは使えなくなります。新しいハンドルを得るには、`world_create` で名前を指定してワールドを開き直してください。

`io_error` で失敗しても、失われるものはありません。保存できなかったワールドは開いたままです。ファイルを変更できなかったワールドは元の状態のまま閉じているので、使い続けるには名前を指定して開き直してください。理由はサーバーログにあります。ディスクがいっぱいのときなど、以前に保存した内容をサーバーが書き込めない間は、書き込めるようになるまで、これらの呼び出しは `io_error` で失敗します。[ストレージプラグイン](../../../../../docs/plugins/STORAGE.md)が保存を拒否している間も、受け付けられるまで同じように失敗します。

既定の `rescue-journal=true` のままでも安全に使えます。ワールドを削除またはロールバックする前に、そのワールドの記録はジャーナルから取り除かれます。そのため、後でクラッシュしても、削除したワールドが復活したり、ロールバックしたワールドに、それより新しいチャンクが入り込んだりすることはありません。ワールドのファイルが変更される前にクラッシュした場合、ワールドは閉じたときの状態のまま残ります。サーバーがジャーナルの古いファイルを削除できていない場合、`world_delete` と `world_rollback` は `conflict` で失敗し、ワールドは開いたままになります。次にすべてが保存されるときに、サーバーはそのファイルの削除をもう一度試みます。

このときサーバーは、そのワールドを除いたジャーナルをティックスレッドの外で書き直します。測定に使ったマシンでは、32 MiB のジャーナルで最大 0.25 秒、既定でファイルの統合が始まるサイズである 256 MiB で約 1 秒、ほぼ上限である 500 MiB では 2～3 秒かかりました。CPU とディスクに負荷がかかっているときは、その数倍かかることがあります。書き直しが終わるまでは、別のワールドをアンロードしたり、そのワールドに対してこれらの呼び出しを行ったりすると、ティックが待たされます。複数のワールドを片付ける場合は、1 つが完了してから次を始めてください。

スナップショットには、そのワールドを生成したプラグインも記録され、ロールバック後はそれらのプラグインが生成を続けます。プラグインがなくなっている、または以前のバージョンを引き継がないバージョンになっているなど、合わないものがある場合、`world_rollback` は `conflict` で失敗し、ワールドは開いたままになります。理由はサーバーログにあります。[ワールド生成](worldgen.md#when-it-runs)を参照してください。

プラグイン自身の[保存されるレコード](data-and-config.md)は、ワールドと一緒に削除されることも、ロールバックされることもありません。ワールドとそのチャンクのレコードはワールドの名前で保持されるため、同じ名前の新しいワールドにも引き継がれます。不要なレコードは、ワールドを削除する前か、新しいワールドが開いた後に削除してください。

### ストレージ {#storage}

`rescue-journal=true` の場合、サーバーは動的 Anvil ワールドをジャーナルに記録し、クラッシュ後はプラグインが再び開けるようになる前にそのファイルを復旧します。プラグインのストレージにあるワールドはジャーナルを必要とし、ジャーナルがなければ開きません。入力ログには、オープン、アンロード、ファイル操作のそれぞれの結果が記録されます。リプレイではその結果を使い、ファイルには触れません。

ワールドを自分で保存するプラグインは、読み込み時に名前と 0 より大きい形式のバージョンを指定して `storage_claim(target, format)` を呼び出します。`anvil` と `memory` は使用済みです。`storage` がその名前の `world_create` は、このストレージを使います。サーバーがプラグインのストレージの呼び出しを実行している間、`storage_current_handle` は開いているストアを返し、`storage_file_read`、`storage_file_read_at`、`storage_file_write_at`、`storage_file_replace`、`storage_file_rename`、`storage_file_remove`、`storage_file_size`、`storage_file_sync` はそのフォルダー内のファイルに対してだけ動作します。仕様は[ワールドストレージプロバイダー](../../../../../docs/plugins/STORAGE.md)（英語）にあります。

## 実際のワールド境界 {#real-world-borders}

これらの呼び出しは、読み込まれている任意のワールドに対してグローバルインスタンスで実行し、そのワールドだけを変更します。変更には `world_write` が必要です。変更はその場で検証され、呼び出し成功後のティックバリアで適用されます。呼び出しが失敗した場合は破棄されます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `world_border(world)` | `WorldBorderState`：中心、現在の直径、変化の目標である `target`、`remaining_ticks`。同じ呼び出しの中で先にキューに入れた変更も反映されています。 | 読み込まれていないワールドは `stale_handle`。 |
| `world_set_border_center(world, x, z)` | 中心を移動します。 | どちらの方向でも 29,999,984 を超えると `bad_argument`。 |
| `world_set_border_size(world, diameter, ticks)` | `ticks` をかけて境界の大きさを変えます。0 ならすぐに変わります。`40.0, 600` は 30 秒で 40 ブロックに縮めます。 | 1 から 59,999,968 の範囲外の直径と、負のティック数は `bad_argument`。 |

[仮想境界](virtual-objects.md#camera-and-border)とは異なり、実際の境界はプレイヤーを止め、ダメージを与えます。

## ゲームの機能 {#game-features}

`world_game_features(world)` (API 1.135)

読み込んだワールドで有効なゲームの機能を列挙します。 `minecraft:minecart_improvements` などの実験的な機能は `calcite.worlds.game_features(ctx, world)` で確認します。`has_feature` はホストの機能を確認します。 呼び出せるスコープとエラーは `world_state` と同じです。

## ルール、時刻、天候 {#rules-time-and-weather}

次の呼び出しは、リージョンからもグローバルインスタンスからも、読み込まれている任意のワールドを読み取れます。ケイパビリティは不要で、API 1.23 で加わりました。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `world_state(world)` | `WorldState`。時計の `time`、何日目かを示す `day`、1 日の長さ `day_length`、月相 `moon_phase`、難易度 `difficulty`、そして雨、雷、PvP、モブのスポーンなどの `WORLD_FLAG_` ビットです。 | 読み込まれていないワールドは `stale_handle`、まだ開いている途中のワールドは `pending`、開けなかったワールドは `io_error`。ワールドのものではないハンドルは `bad_handle`。プラグインの読み込み中は `wrong_phase`。 |
| `world_game_rule(world, rule)` | `/gamerule` の表示と同じルールの値。`true`、`false`、または数値です。`pvp`、`spawn_mobs`、`natural_health_regeneration` は、プラグインが設定したワールドや、プラグインが作ったワールドで `/gamerule` により設定した場合は、そのワールド独自の値になります。 | 上と同じものに加え、サーバーにないルールは `not_found`。 |

どちらも、同じ呼び出しの中で下の呼び出しにより変えた内容をすでに反映します。ただし月は、新しい時刻が適用されてから追従します。`WORLD_FLAG_TIME_RUNNING` は `/tick freeze` の間も立ったままです。よくある問いには `calcite.worlds` がこれらを使って答えます：

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

これらが変わると、[`"world_state_change"` と `"game_rule_change"`](events.md#world) がプラグインに知らせます。

これらを変更する呼び出しは、読み込まれている任意のワールドに対してグローバルインスタンスで実行します。`world_write` が必要で、呼び出し成功後のティックバリアで適用されます：

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | そのワールドでプレイヤー同士がダメージを与えられるかどうか。 | `stale_handle`。 |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | 自然回復を変更します。空文字列で継承に戻ります。 | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | 警告距離、警告時間、安全距離、ブロックごとのダメージを設定します。 | `bad_argument` |
| `world_set_spawning(world, enabled)` | そのワールドでモブがスポーンするかどうか。 | `stale_handle`。 |
| `world_set_difficulty(world, difficulty)` | 0 はピースフル、1 はイージー、2 はノーマル、3 はハード。 | ほかの数値は `bad_argument`。 |
| `world_set_time(world, ticks)` | ワールドの既定の時計を設定します。以後そのワールドは独自の時刻を持ち、そこで実行した `/time` もその時刻を動かします。 | 負のティック数は `bad_argument`。時計のないワールドは `unsupported`。 |
| `world_set_weather(world, weather, ticks)` | 0 は晴れ、1 は雨、2 は雷雨で、指定した時間だけ続きます。`"weather_change"` を発火します。 | ほかの数値と、1 未満の時間は `bad_argument`。天候のないワールドは `unsupported`。 |
| `world_set_biome_remap(world, pairs)` | API 1.178 以降、保存されたチャンクを変更せずに、プレイヤーに別のバイオームを見せます。`pairs` はリトルエンディアンの `u32` のペア（バイオームのIDと、代わりに見せるID）で、最大 65,536 バイトです。新しい表は、別のプラグインのものも含めてワールドの前の表を置き換えます。`world_write` ではなく `virtual` が必要です。 | 長さが正しくない場合、バイト数が多すぎる場合、IDが範囲外の場合は `bad_argument`。 |
| `world_clear_biome_remap(world)` | API 1.178 以降、このプラグインが表を設定していた場合に本来のバイオームへ戻します。`world_write` ではなく `virtual` が必要です。 | |

### 奈落のダメージ {#void-damage}

API 1.148 では `world_void_damage(world)` で読み取り、`world_set_void_damage(world, enabled, amount, offset)` で変更します。変更には `world_write` を持つグローバルまたはワールド全体のインスタンスが必要です。ティック境界で適用され、ワールドのアンロードまで有効です。

建築できる最低高度に `offset` を加えた高さがダメージの境界です。負の値を指定すると最低高度より下になります。既定値は `-64` です。生物が境界を下回ると、既定では 4 ダメージを受けます。正のダメージを受けた防具立ては従来どおり壊れます。高度の差とダメージには有限の値を使い、ダメージは 0 以上にします。無効にしても他の値は残ります。アイテムや飛び道具が消える条件は変わりません。

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### 時計とタイムライン {#clocks-and-timelines}

`calcite.clocks` でデータパックのファイルを作れます。最初の JSON 値を `data/market/world_clock/bell.json` に、もう一つを `data/market/timeline/day.json` に保存します。時計のファイルは空のオブジェクトです。経過時間はサーバーが管理します。`add_marker` の最後の引数で `market:open` がコマンドの候補に表示されます。

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` と `Timeline.live` は選択中のパックのファイルを読み込みます。手元の JSON には `Timeline.read` を使います。マーカーのキーは時計ごとに一意にします。マーカーは周期の終点より前に置きますが、トラックの最後のキーフレームは終点にも置けます。繰り返さない場合は `period_ticks` を `none` にします。`occurs_at` と `resolve_to` には対応する時計のティック数を渡します。`WorldState.time` はワールドの既定の時計にのみ使用します。繰り返しマーカーの時刻にいる場合、`resolve_to` は 1 周期先の時刻を返します。

データパックを読み込んだら、`market_day()` が返す二つ目の JSON 値を `file` に渡します。`Timeline.sample` は別の時計が既定でも、このワールドの `market:bell` を読み取ります。時計が 100 ティックを指すとき、次の開店時刻を表す絶対ティック数 1300 が返ります。一時停止や速度の変更によって、開店までの実時間は変わります。

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

`RegionCtx`、`ServerCtx`、`GlobalCtx`、`LiveCtx` で `default_clock(ctx, world)`（ABI `world_clock`） を呼ぶと、既定の時計がないワールドでは `none` が返ります。指定した名前の時計がない場合、`WorldClock.state` と `Timeline.sample` は `not_found` エラーを返します。`ClockState` には名前 `name`、ティック数の整数部 `ticks` と小数部 `fraction` が入ります。`is_default` は既定の時計かどうか、`own_clocks` はワールド独自の時計セットを使うかどうかを示します。`rate` は設定上の速度です。`paused` が真または `advance_time` が偽なら、`shown_rate()` はゼロを返します。

`PlayerSky.read(ctx, player)`（ABI `player_sky`） は `RegionCtx` では同じリージョンのプレイヤーに使用でき、`ServerCtx` と `LiveCtx` でも呼び出せます。確定済みの個別設定と、このコールバックで既にキューに入れた変更が反映されます。`mode` と `ticks` による時刻の固定や補正は既定の時計にのみ適用されます。`clock` はサーバーが送信する値で、既定の時計がなければ `none` です。描画はクライアントが行います。`weather` は個別の天候設定（`-1` でワールドに従う）、`has_weather` はワールドが天候に対応しているかどうかを示します。

## テレポートの前に場所を調べる {#looking-at-a-place-before-a-teleport}

`block_get` が読めるのは呼び出し元のリージョンだけです。次の呼び出しは、リージョンからもグローバルインスタンスからも、読み込まれている任意のワールドを調べられます。そのため、プラグインは誰かをテレポートさせる前に安全な場所を探せます：

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `terrain_request(world, x, z)` | 呼び出しが成功した後、ブロック `x`、`z` のあるチャンクの読み込みをサーバーに要求します。誰も移動しません。同じチャンクをもう一度要求しても、追加の負担はありません。`world_write` が必要です。 | プラグイン全体で `plugin-terrain-tickets` 個（既定値 16）のチャンクを保持していると `budget_exceeded`。読み込み中とサービスの呼び出しの中では `wrong_phase`。 |
| `terrain_request_batch(world, chunks)` | 重複を含めて 1～16 個のチャンクをまとめて要求します。サーバーは全件を受け付けるか、全件を拒否します。読み込み時に地形を生成することがあります。 | 個数や座標が不正なら `bad_argument`。新しいチケットやバッチが上限を超えると `budget_exceeded`。 |
| `terrain_top_y(world, x, z, heightmap)` | 列内で最も高いブロックの 1 つ上の Y。 | チャンクが完全に読み込まれるまでは `pending`。生成中のチャンクだけが持つ 2 つのハイトマップは `bad_argument`。 |
| `terrain_block_get(world, pos)` | その位置のブロックステート。 | チャンクが完全に読み込まれるまでは `pending`。ワールドの上下は `bad_argument`。 |

あるティックで要求し、後のティックで読み取ってください。呼び出しの中で待ってはいけません。サーバーは、チャンクの読み込みから `plugin-terrain-ready-ticks` ティック（既定値 100）後にチャンクを手放します。どちらの設定も `calcite.properties` にあります。X と Z の範囲は -30,000,000 以上 30,000,000 未満です。

API 1.154 以降では、`world_write` と `events` を宣言し、先に [`"terrain_result"`](events.md#world) を購読してください。ティック中にリージョン、グローバル、サーバーのいずれかのスコープから要求します。両軸とも `-1875000` 以上 `1874999` 以下の**チャンク座標**を使います。`calcite.terrain` の `request` には座標の組を表す `TerrainChunk` のリストを渡します。`request_area` は両端のチャンクを含み、各行を X の昇順にたどってから Z を 1 つ進めます。次の例では原点を中心に 9 個のチャンクを要求します。

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

返された正の要求番号を保存してください。チケットの上限は `terrain_request` と共通です。新しいチケットでは、サーバーが最大 101 回地形を確認します。ワールドの一時停止中は、続けて確認してもティック番号が同じことがあります。通常、再要求では残り時間だけを使います。`request` または `request_area` に `renew: true` を渡すと、準備済みのチャンクの `plugin-terrain-ready-ticks` がリセットされます。読み込み期限は変わりません。チケット数が上限を超えている間は更新しません。古いサーバーはこのオプションに `bad_argument` を返します。結果の配信待ちにできるバッチはプラグインごとに 8 件、サーバー全体で 256 件までです。ワールドを開いている間は `pending`、開けなかった場合は `io_error` が返ります。チケットの上限はサーバー全体のものなので、1 つのプラグインが使い切ることもあります。一度に要求するチャンクは少なめにし、`budget_exceeded` が返ったら後でもう一度試してください。準備ができたチャンクは、結果が届くまでと、通常はその後 20 ティックの間、読み込まれたままです。結果が届く前にプラグインを再読み込みすると結果は届かないので、もう一度要求してください。

未購読の場合、読み込み中や終了処理中、ライブ、プロバイダー、サービス、入力候補の呼び出しでは `wrong_phase` が返ります。要求番号を受け取った後でも、コマンドが失敗を報告するとバッチは破棄されます。

## ブロック {#blocks}

書き込みは、バニラの `setBlock` と同じく [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate) フラグを受け取ります。通常の値は `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS` です。書き込みには `world_write` が必要です。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `block_get(world, pos)` | 位置にあるブロックステート。呼び出しが実行されている間のワールドから読み取ります。`mob_ai` の `sense` ではこのティックでどのエンティティも動く前の状態、`act` ではモブの番が始まった時点の状態で、それまでの番による変更を含みます。`combat` の呼び出しでは攻撃の時点の状態です。ワールドの上下は `minecraft:void_air` です。 | 別のワールドや呼び出し元のリージョン外の位置には `out_of_region`。チャンクが完全に読み込まれていなければ `not_found`。読み込まれていないワールドには `stale_handle`。権限プロバイダーの呼び出しでは `wrong_phase`。 |
| `block_set(world, pos, state, flags)` | 呼び出しが成功した後、バニラの `setBlock` が `flags` で行うのと同じように、位置のブロックステートを設定します。[ブロックが設定されるタイミング](#when-blocks-are-set)を参照してください。 | ワールドの上下の位置、存在しないステート、不明なフラグには `bad_argument`。別のワールドや呼び出し元のリージョン外の位置には `out_of_region`。チャンクが完全に読み込まれていなければ `not_found`。1 回の呼び出しで、そのサービスの分も含めて 32,768 ブロックを超えると `budget_exceeded`（`server` スコープでは 262,144 ブロック）。読み込まれていないワールドには `stale_handle`。`mob_ai`、`combat`、`block_rules` の呼び出し、権限プロバイダーの呼び出しでは `wrong_phase`。 |
| `block_conditions(world, pos)` | この位置のブロック状態、バイオーム、気温、降水量、窒息判定。 | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | 距離 7 の永続化されていない葉に自然なティックを予約します。検査、上限、順序は `block_set` と同じです。成功は予約のみを示します。実行時に状態が変わっていた場合、他のブロック、支えのある葉、永続化された葉、保護された位置は対象外です。通常のティックとドロップの規則に従います。チャンクのランダムティック中に要求した場合は、それが終わった後に実行されます。 | `block_set` と同じです。 |
| `blocks_read(world, box)` | `BlockBox` 内（両端の角を含む）のすべてのステート。Y、次に Z、次に X の順に並んだリトルエンディアンの `u32`。X が最も速く変わります。最大 4,096 ブロックで、たとえば 16×16×16 の立方体です。各ブロックを `block_get` と同じように読み取ります。 | 4,096 ブロックを超える場合や、辺の向きが逆の場合は `bad_argument`。別のワールドや、呼び出し元のリージョン外のチャンクにかかるボックスには `out_of_region`。ボックス内のチャンクが完全に読み込まれていなければ、何も読まずに `not_found`。読み込まれていないワールドには `stale_handle`。権限プロバイダーの呼び出しでは `wrong_phase`。 |
| `blocks_write(world, box, states, flags)` | 同じ順序で、ボックス内のすべてのステートを設定します。各ブロックは `block_set` と同じように設定されます。最大 4,096 ブロックです。 | 4,096 ブロックを超える場合、辺の向きが逆の場合、ステートが 1 ブロックあたり 4 バイトでない場合は `bad_argument`。いずれかのブロックに `block_set` が返すはずの拒否があれば、ボックス全体が拒否され、何も設定されません。 |
| `block_entity_nbt_read(world, pos)` | `/data get block` で表示されるブロックエンティティの NBT。 | `out_of_region`、`not_found`。 |
| `block_entity_nbt_merge(world, pos, nbt)` | `/data merge block` と同じように NBT をブロックエンティティにマージし、クライアントに送信します。 | `out_of_region`。ブロックエンティティがなければ `not_found`。1 つの NBT タグでないバイト列は `bad_layout`、コンパウンドでないタグは `bad_argument`。バニラがオペレーターにだけデータの設定を許すブロック（コマンドブロック、書見台、看板、吊り看板、スポナー、トライアルスポナー）は、`console` がなければ `denied`。1 MiB を超えると `budget_exceeded`。 |
| `container_set_loot_table(world, pos, table, seed)` | `/data merge block` と同様に、このリージョンに読み込まれたコンテナブロックの未生成の戦利品テーブルとシードを設定する。`world_write` が必要。同じ呼び出しの `block_set` の後で使うと、設置したばかりのコンテナに設定できる。シードが 0 なら通常の乱数を使う。 | 無効な ID、または戦利品テーブルを持てないブロックでは `bad_argument`。 |

### ブロックのバイオーム、気候、窒息判定 {#biome-climate-and-suffocation-at-a-block}

API 1.144 以降では、`RegionCtx` と `ServerCtx` から読み込み済みのチャンクの [`BlockConditions`](api/types.md#blockconditions) を取得できます。`ChunkView.biome` は各軸で 4 ブロックおきに値を取得します。`block_conditions` は指定した座標で確定したバイオームを読み取り、`fillbiome` による変更も反映します。リージョン側の呼び出しでは、保留中の書き込みが反映されるまで現在のブロックが見えます。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` はこのワールドの海面を基準にします。取得に成功しても `downfall` は 0 の場合があります。気候データがない場合は `not_found` です。`suffocating` はシュルカーボックスのふたの開閉を含め、現在のブロックの窒息判定に従います。実際にダメージを受けるかはエンティティの位置や耐性にもよります。書き込み後にサーバー側の呼び出しが `conflict` を返したら、変更の反映後にもう一度読み取ってください。

### 設置済みの旗 {#placed-banners}

`placed_banner_layers` は地面や壁に設置した旗の `BannerLayer` のリストを順番に読み取ります。無地の旗では空のリストを返します。`set_placed_banner_layers` には `world_write` が必要で、模様だけを置き換えます。`[]` を渡すと模様を消せます。名前、地の色、向きは変わりません。

リストが空でなければ、SDK は `block_entity_nbt_merge` をキューに入れる前に、アイテムのコーデックでリスト全体を検証します。データパック内の名前付き模様も検証の対象です。インベントリは変わりません。変更後の旗のデータ全体が読み取り上限の 1 MiB に収まる必要があります。リージョン呼び出しが正常に終了するまでは、同じ呼び出し内で読み取れるのは変更前の模様です。後から別の置き換えで上書きされることがあります。`block_set` で置いた旗に模様を付けられるのは、次の呼び出しからです。その位置にブロックエンティティがなければ `not_found`、別の種類なら `bad_argument` になります。書き込みの前に別の旗に置き換わると、その旗に模様が付きます。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## ブロックのデータと面 {#block-data-and-faces}

`BlockFace.relative` はブロック単位で位置をずらし、座標が範囲を超えると `none` を返します。`axis()` と `id()` に値があるのはブロックの 6 面だけです。この例では、指定したブロックの真上にあるオークの階段を、形や向きを保ったまま水没させます。

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

`BlockData.parse` ではサーバーが既定値を補います。`matches` はパターンに明記したプロパティだけを調べます。`merge` は同じ種類のブロックの文字列から読み取ったパターンを受け取り、明記したプロパティだけを反映します。`text(true)` は省略した既定値を出力しません。ワールドから読み取ったブロックや、編集、`merge`、変換をしたブロックはパターンとして扱われません。完全に同じ状態にだけ一致し、`merge` には渡せません。`transform` は 1 つの状態に `blocks_transform` を適用します。ワールドを書き換えるのは `place` だけで、`block_set` と同じく `world_write` が必要です。

## ビーコン {#beacons}

`Beacon.read` は現在のリージョンで状態を 1 回読み取ります。サーバーからは `whole_world` が必要です。メニューや支払いには影響しません。`tier` は最後に測定した土台の段数で、0 から 4 までです。読み込み直後は 0 です。光線を遮ると以前の段数が残ることがあります。土台の段数が減っても、`primary` と `secondary` は選択した `BeaconPower` を保持します。ブロックエンティティがなければ `not_found`、別の種類なら `bad_argument` を返します。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` はパルスが発生した場合の効果を示します。光線が通っているか、誰が効果を受けたかは分かりません。段数が 0 の場合や主効果がない場合は空のリストを返します。2 つ目の選択が有効なのは 4 段のときだけです。主効果を重ねて選ぶと `amplifier` が 0 から 1 になります。別の副効果があれば主効果の後に続きます。各効果の持続時間は `ticks` ゲームティックです。`Beacon.decode(bytes)` は保存済みの `minecraft:beacon` 複合タグ 1 個を最大 1 MiB まで読み取ります。指定がない効果や未対応の効果は `none` です。`Levels` がなければ 0 とし、段数が不正な場合は `bad_layout` を返します。

## 保存された機械の状態 {#saved-machine-state}

`Machine.read` は現在のリージョンで、または `whole_world` を使ってサーバー上で、保存されたブロックエンティティを 1 回読み取ります。メニューやインベントリは変更しません。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` はかまど、溶鉱炉、燻製器に対応します。`progress` には燃料の残り時間、調理の経過時間とそれぞれの合計時間がティック単位で入ります。`fuel_speed` は現在の燃料の値です。`recipes_used` は結果を取り出すまでレシピ ID ごとの使用回数を保持します。保存された 0 とキーの欠落は区別できます。
- `HopperState.cooldown` が正の間はアイテムの移動が遅れます。新しいホッパーでは −1 の場合があります。`Crafter` はアニメーションの残りティック数、作動フラグ、行順に並べた 9 スロットの無効化状態を返します。`triggered` は値が 1 の場合だけ有効です。`disabled_slots` の重複や範囲外の番号は無視され、アイテムがあるスロットは有効なままです。
- `Jukebox` にはレコード ID とプレイリストの位置（未保存なら −1）が入ります。`elapsed` は保存された経過ティック数です。0 は曲の開始時点を示します。再生を停止するとレコードが残っていてもタイマーがない場合があります。レコードがなければ `ticks_since_song_started` は無視されます。
- `Hive` には養蜂箱やミツバチの巣に保存された全個体のエンティティ ID と滞在時間、および保存されていれば花の位置が入ります。最低滞在時間だけではハチが出る時刻は決まりません。`flower_pos` には数値のリストまたは配列を指定できます。

`Machine.decode(bytes)` は 1 MiB 以下の保存済み NBT コンパウンドを 1 つ読み取ります。未対応のブロックエンティティは `bad_argument`、不正なフィールドは `bad_layout`、サイズ超過は `budget_exceeded` になります。今後のバージョンで `Machine` の種類が増える場合があります。

## ブロックの性質 {#what-a-block-is-like}

次の呼び出しは、置かれた場所に関係なく、ブロックステートがどのようなものかを返します。バニラのブロックにもプラグイン独自のブロックにも使えます。API 1.39 で加わりました。ワールドもケイパビリティも不要で、プラグインのロードが終わればどのスコープでも使えます。ストレージ呼び出し、ワールド生成プロバイダーの `init` と `shutdown`、[操作記録のイベント](events.md#blocks-items-and-inventories)のハンドラーでだけ `wrong_phase` になります。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `block_info(state)` | [`BlockInfo`](api/types.md#blockinfo)。ブロック、硬さと爆発耐性、発する光と遮る光、液体とブロックエンティティ、燃えやすさ、しっかりした面、ピストンの影響、設置するアイテム、滑りやすさ、地図での色、そして固体、置き換え可能、落下する、道具が必要などの `BLOCK_FLAG_` ビットです。 | ステートでない数値には `bad_argument`。ロード中は `wrong_phase`。 |
| `block_shape(state, kind)` | `BLOCK_SHAPE_KIND_COLLISION` なら当たり判定、`BLOCK_SHAPE_KIND_OUTLINE` ならプレイヤーが狙う輪郭のボックス。1 つ 48 バイトで、形が空なら何も返しません。 | 同上。ほかの種類には `bad_argument`。 |
| `block_traits(state)` | API 1.176 以降。ブロックがピストンに求める動作、音、ランタンやレールを支えられる面。 | `block_info` と同じ。データパックの読み込み前も `wrong_phase`。 |

`calcite.blocks` を使うと答えを簡単に読めます。`breakable`、`burns`、`waterlogged`、`pushable`、`has(info, flags)`、`sturdy(info, face)` は `BlockInfo` を受け取ります。`collision(ctx, state)` と `outline(ctx, state)` は `ShapeBox` のリストを返し、`top(boxes)` はその高さを返します。

火と溶岩は別々に調べます。`catches_fire(info)` は火がブロックに燃え移るか、`burns_away(info)` は火がブロックを焼失させるかを返します。水没したブロックではどちらも起こりません。`lit_by_lava(info)` は近くの溶岩で火がつくかを返します。チェストは溶岩で火がつきますが、火は燃え移りません。干草の俵は燃えますが、溶岩では火がつきません。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` は `block_info` と `block_traits` をまとめて読み取ります。`reaction` はブロックがピストンに求める動作、`info.push` はピストンが実際に行う動作です。チェストは特別な動作を求めませんが、ブロックエンティティがあるため動きません。`supports(face, support)` は、面がレバー、ランタン、レールを支えられるかを返します。`sounds` は、読み込まれたデータパックによるブロックの音です。

形はブロックそのもののもので、周囲の影響は含みません。ワールドでは、花、竹、鍾乳石などは中心から少しずれて立ち、シュルカーボックス、移動中のピストン、足場、粉雪は、中身や調べる相手によって形が変わります。置かれた場所での形については、[置かれているブロック](#a-block-where-it-stands)を参照してください。

これらの呼び出しが最初に行われたとき、サーバーは全ステートの情報を一度だけ計算します。その時間はプラグインの tick 予算に数えません。

### ブロックの名前 {#block-names}

`calcite.item_names` の `block_name(ctx, state)` は、プレイヤーが目にするブロックの名前をテキストで返します。各クライアントは自分の言語で表示します。API 1.176 が必要です。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

翻訳キーをブロックの ID から組み立てないでください。壁に付いた松明、看板、頭、旗には、床に置いたものと同じ名前が使われます。壁の旗については、クライアントに対応するテキストがありません。[`id_translation_key`](api/id.md#id_translation_key) は、ブロック、アイテム、エンティティタイプの正しいキーを返します。

プラグインのブロックのキーはプラグインの名前空間に入ります。`smith:deco/lamp` なら `block.smith.deco.lamp` で、リソースパックで翻訳できます。翻訳がなければ、プレイヤーには単語の先頭を大文字にしたパス `Deco Lamp` が表示されます。

### 関心地点 {#points-of-interest}

API 1.120 以降、`calcite.blocks` の `point_of_interest(ctx, state)` は `PointOfInterest` または `none` を返します。赤色のベッドの頭側では `kind` が `minecraft:home` になります。足側やわらのベッドには関心地点がありません。プラグインのブロックには、テンプレートに関心地点があっても今のところ関心地点がありません。今後のバージョンで持てるようになる可能性があります。

鐘の場合、`kind` は `minecraft:meeting`、`max_tickets` は 32、`valid_range` は 6 ブロックです。Mob がチケットを取得しても定員は変わりません。養蜂箱は定員が 0 の関心地点です。この関数は `block_poi(state)` の `not_found` を `none` に変換し、それ以外のエラーはそのまま返します。`block_info` と同様にワールドや権限は不要です。

### 流体の高さ {#fluid-height}

`FluidState.of(info)` はサーバーを呼び出さずに `BlockInfo` を読み取ります。流体のないブロックでは `entry` は `none`、`amount` は 0 です。流体源（`source`）も落下中の流体も量は 8 です。落下中かどうかは `is_falling()` で確認できます。

`own_height()` は流体の量を 1 ブロックの 9 分の 1 単位で高さに換算します。`height(above)` は真上のブロックに同じ流体があれば 1 を、それ以外ではそのブロック自体の流体の高さを返します。流体源とそこから流れる流体は同じレジストリエントリを使います。水没したブロック内の水も水として扱います。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### 流体の流れ {#fluid-current}

API 1.119 以降、`block_fluid_current(world, pos, state)` は、ある場所で流体が流れる向き、つまりそこにいるエンティティを押す向きを返します。長さ 1 のベクトルで、流体がない場合や流れがない場合はゼロベクトルです。押す強さは分かりません。現在の流れには `block_get` の結果を渡し、試したいときは別の状態を渡します。段差があると横へ流れ、落下中の水は壁に沿って下へ流れることがあります。

隣のブロックは反映済みの状態だけを使います。サーバースコープでは、その呼び出しで置いたばかりのブロックが `block_get` で見えますが、流れはまだ置く前のものです。

状態や高さが無効なら `bad_argument`、リージョンの境界を越えると `out_of_region`、隣のチャンクが読み込まれていないかアンロード中なら `not_found`、プロバイダーの呼び出しや権限の確認の中では `wrong_phase` を返します。

### 置かれているブロック {#a-block-where-it-stands}

API 1.176 以降、これらの呼び出しはリージョンやサーバースコープから、ある位置のブロックを読み取ります。チャンクを読み込むことはなく、読み込まれていないチャンクを空気とみなすこともありません。権限の確認や `mob_ai` の呼び出しの中では `wrong_phase` を返します。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | `state` がそこで持つボックス。形式は `block_shape` と同じです。花は中心からずれ、シュルカーボックスはそこにあるものと同じだけ開きます。 | 存在しない状態、種類、高さには `bad_argument`。チャンクが完全に読み込まれていないかアンロード中なら `not_found`。呼び出し元のリージョン外では `out_of_region`。 |
| `block_ray(world, pos, from, to, blocks, fluids)` | 線がこのブロックとその流体のどこに、どの面から当たるか。近い順です。途中のブロックには遮られません。 | 同上。このサーバー呼び出しで置いたばかりのブロックには `conflict`。 |
| `block_signals(world, pos)` | 六つの面のレッドストーン信号。[`BlockSignals`](api/types.md#blocksignals) で返します。 | 3 ブロック以内のどのチャンクについても `not_found` か `out_of_region`。プラグインの `block_rules` が近くの信号を決める場合は `conflict`。 |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck) のビット。`state` がそこに存在できるか、誰かを窒息させるか。 | 1 ブロック以内のどのチャンクについても `not_found` か `out_of_region`。 |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` は当たり判定、`bounding_box` は輪郭を使います。開いたフェンスゲートにはボックスがありますが、誰も止めません。`collision_at` と `outline_at` は、すべてのボックスをワールド座標で返します。

`Signals` は面ごとに、そこのブロックがこのブロックに与える信号（`received`）、直接与える動力（`direct`）、このブロックがその面に与える信号（`given`）、そこのダストの強さ（`dust`）を持ちます。`power()` は信号を与えるダストのうち最も強いものの強さで、ダスト以外だけが信号を与える場合は 15 です。同じ呼び出しで先に置いたブロックは、`block_check` でもまだ数えません。

`Ray.on_block` は一つのブロックを調べます。`Ray.first_loaded` は最大 `limit` ブロック（既定値は 256）をたどり、読み取れないブロックに着いた時点で失敗します。そのため、読み取れない場所の向こう側にある交点を返すことはありません。線が `limit` を超える数のブロックを通る場合は、ブロックを読む前に `bad_argument` で失敗します。live インスタンスでは代わりに `Ray.first_block` と `Signals.live` を使います。サーバースコープでは、この呼び出しで取り除いたブロックを光線が通り抜けます。空気以外に設定したブロックに当たると、変更が反映されるまでは `conflict` で探索が止まります。

## 看板を読み取る {#reading-signs}

`Sign.read(ctx, world, pos)` は現在のリージョンに読み込まれた看板や吊り看板を読み取ります。サーバースコープで使うには `whole_world` が必要です。`Sign.decode(ctx, bytes)` は任意の `Ctx` で保存済みの複合タグを 1 つ、最大 1 MiB まで読み取ります。スナップショットには `hanging`、`waxed`、`allow_op_features` が含まれます。表面 `front` と裏面 `back` ごとに、染料の色 `color`、発光状態 `glowing`、4 行の `messages`、任意の `filtered_messages` があり、各行は元のコンポーネント `component` とプレーンテキスト `plain` を保持します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

`player_sign_command` で `SignView.for_command` を呼ぶと、各コマンドの実行前にクリックされた面を読み直します。先に実行されたコマンドで看板が変わっている場合があります。看板が取り除かれていると `none` が返りますが、残りのコマンドは引き続き実行できます。このイベントにプレイヤーのフィルター設定は含まれません。保存済みのフラグで権限は付与されず、コマンドの変更には引き続き `console` が必要です。

`Sign.filtered_side(front)` でスナップショットからも同じ表示内容を取得できます。`filtered_lines` は常に 4 行です。`has_filtered_copy` が真になるのは、対象の面に有効な `filtered_messages` リストがある場合だけです。リストがない場合や形式が正しくない場合は、同じ面の `messages` から 4 行すべてを取得します。

## 焚き火 {#campfires}

`Campfire.read` は現在のリージョン内の焚き火または魂の焚き火を 1 回読み取ります。サーバーからは `whole_world` が必要です。各スタックはアイテムのコーデックで検証されます。4 か所をまとめて見るには `slots` を使います。`slot(index)` は添字が 0 から 3 の範囲にあるかを確認します。空の場所では `item == none` ですが、`elapsed` と `total` のティック数が残る場合があります。スナップショット内の `ItemEdit` を編集してもブロックは変化しません。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` は保存済みの `minecraft:campfire` の複合タグ 1 個を最大 1 MiB まで受け取ります。`Items` は省略でき、空きがあっても構いません。各スタックには 0 から 3 の重複しないバイト値 `Slot` が必要です。`CookingTimes` と `CookingTotalTimes` の欠けた値は 0 とし、各配列の先頭 4 個の整数だけを使います。別の種類のブロックエンティティは `bad_argument`、位置や時間の形式が不正な場合は `bad_layout` になります。ブロックやアイテムのエラーはそのまま返します。

## 醸造台 {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` は現在のリージョン、または `whole_world` を持つサーバーコンテキストでメニューの 4 つの値を一度に読み取ります。下の例の最初の組は残り時間と合計時間をティック単位で示します。次の組は燃料の残り使用回数と前回の補給で得た合計回数です。燃料スロットに未使用のアイテムが残っている場合もあります。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

`brew_start` ではすでに燃料を 1 回分消費しています。提案された時間の変更はハンドラーの終了後に反映されます。`brew` では残り 1 ティックで、そのティックの燃料補給や材料の消費はまだ行われていません。

`BrewingStand.decode(bytes)` は保存済みの `minecraft:brewing_stand` の複合タグを 1 つ、最大 1 MiB まで受け取ります。`ticks_left` (`BrewTime`)、`total_ticks` (`total_brew_time`)、`fuel` (`Fuel`)、`total_fuel` に対応する値がない場合、既定値は順に 0、400、0、20 です。新しい醸造台は、最初の醸造と最初の燃料補給まで両方の合計を 0 として保存するため、割り算の前に確認してください。数値以外のカウンターには `bad_layout`、別のブロックエンティティには `bad_argument` を返します。

## ブロックが設定されるタイミング {#when-blocks-are-set}

呼び出しの書き込みは、呼び出しの実行中には設定されません。ホストは呼び出しが書き込みを行うたびにそれを検査し、呼び出しと一緒に保持します。ブロックを設定するのは成功した呼び出しだけです。エラーを返した呼び出し、障害を起こした呼び出し、時間切れになった呼び出しは何も設定しませんが、同じステップでそれより前の呼び出しは自分のブロックを設定します。

ブロックは、呼び出しを行ったステップの終わりに設定されます。ステップとは、コマンド、パケットとそれが引き起こすイベント、候補の返答、プレイヤーの退出、または 1 つのブロックやエンティティのティックのことです。プレイヤーの参加は、プレイを始めるときにそれだけで 1 つのステップです。ティックはプレイヤーのためのコールバックを次の順に 3 つのステップで実行します。まず完了した I/O、ティックの開始時に届くメッセージ、まだコールバックされていない参加、`tick_start`。次にグローバルティックとそのグローバルなメッセージとタスク。最後にそのティックに期限を迎えるその他のメッセージとタスクです。後のステップは前のステップが設定したブロックを見ますが、タスクは同じステップで期限を迎えた別のタスクが設定したブロックを見ません。ブロックは呼び出しが書き込んだ順に、ステップがそれより前にキューに入れたものの後で設定されます。設定によって引き起こされること（隣接ブロックの更新、ブロックのコールバック、それらが行う書き込み）は、その後にラウンドごとに続きます。512 ラウンドより深い連鎖はそこで止まり、サーバーはスキップしたブロックの数をログに記録します。ブロックの設定とそれが引き起こすコールバックはそれぞれ 1 ラウンドを使うため、自分を再び呼び出すブロックを設定するコールバックは約 256 回繰り返されます。

ワールドと接続の処理後に、`tick_end` のハンドラは独立したステップとして実行されます。キューに入った書き込みはグローバルハンドラの終了後にまとめて反映されます。

ブロックに関するイベントのハンドラがブロックに加えた変更は、サーバーがそのイベントの処理を続ける前に反映されます。対象は `block_break`、`explosion_blocks`、`sign_change`、`player_interact_block`、`player_hit_block`、`bucket_use`、`block_harvest` です。`block_break` のハンドラが壊されるブロックの代わりに別のブロックを置くと、そのブロックが壊れてドロップします。空気を置いた場合は何もドロップしません。

そのため、呼び出し自身も、同じステップでその後に動くハンドラーも、その書き込みを読み取れません。`block_set` の直後の `block_get` は古いステートを返します。`setBlock` が残す結果は要求したステートと異なる場合があるため、ホストは書き込みを設定前に見せることができません。空中に設定した砂は落ち、下に何もない松明は外れ、ブロックの `onPlace` がブロックを変えることもあります。また、呼び出しが成功した後にだけブロックを設定するので、途中で失敗した呼び出しはワールドを元のままにします。

## トライアルスポナーと宝物庫 {#trial-spawners-and-vaults}

`TrialSpawner.read` と `Vault.read` は、それぞれ現在のリージョンで読み込み済みのブロックと保存されたブロックエンティティを読み取ります。サーバーからは `whole_world` が必要です。`phase` と `ominous` はブロックから取得します。スナップショットに含まれるのはこの 2 つと時間、範囲だけです。プレイヤー一覧や報酬は返しません。

`cooldown_ends_at`、`next_mob_spawns_at`、宝物庫の `state_updating_resumes_at` はゲーム開始から数えた絶対ティックです。0 は未設定です。各時刻の `ticks_until` に同じ `server_tick()` の値を渡してください。すでに過ぎた時刻には 0 を返します。時刻だけではスポーンや報酬の払い出しを予測できません。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

スポナーの `target_cooldown_length` の既定値は 36,000 ティック、`required_player_range` は 14 ブロック（1～128）です。宝物庫の `activation_range` と `deactivation_range` の既定値は 4 ブロックと 4.5 ブロックです。`decode(state, bytes)` には同じティックの対応する `BlockData` と保存された完全なタグ（最大 1 MiB）を渡します。種類が合わない場合は `bad_argument`、時間や範囲が不正な場合は `bad_layout` を返します。

### スポナーの設定 {#spawner-settings}

`calcite.spawners` でスナップショットを編集できます。`SpawnerSettings.read` は通常のスポナーを読み取ります。`decode(bytes)` には ID が `minecraft:mob_spawner` の完全な保存タグを渡します。遅延が `-1` なら再抽選します。プレイヤーの検出範囲が `0` なら起動せず、負の値なら距離を確認しません。

`TrialSettings.read` は `normal` と `ominous` を個別に保持します。`TrialConfig.Named` はレジストリのキーを、`TrialConfig.Inline` はスポーン条件と重み付き報酬を保持します。`targets(additional_players)` は 2 人目以降の人数を反映してから小数点以下を切り捨てます。この例ではインラインの不吉な設定だけに変更を用意します。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

読み取り時には各フィールドの型を確認するので、通常の範囲を外れた保存値も修正できます。`patch()` は最初に読み取った値と異なるフィールドだけを検証して返します。変更がなければ空の複合タグを返します。リストを編集するとリスト全体が置き換わりますが、引き継いだ項目の追加フィールドは保持されます。

同じコールバック内で、読み取ったブロックに対して `block_entity_nbt_merge` を呼ぶと、変更がキューに入ります。`world_write` と `console` の両方が必要です。サーバーがブロックを確認し、保存規則を適用します。マージするたびに、次の編集の前にブロックを読み直してください。

どちらのスポナーでも、`potentials` を変更しても選択済みの Mob は変わりません。マージではキーを削除できません。通常のスポナーで `next_spawn` を置き換えるとルールや装備などのデータが失われる場合、`patch()` は `bad_argument` を返します。代わりに `potentials` を置き換えて `delay = -1` にすると、起動時に再抽選します。`SpawnPotential.of` は ID の書式だけを確認し、Mob が存在するかは調べません。トライアルスポナーのクールダウンとプレイヤーの検出範囲は読み取り専用です。

## 変更の復元 {#restoring-changes}

API 1.5 で `world_restore(world, plan)` が加わりました。壊されたチェスト、そこからこぼれたアイテム、プレイヤーがその中から拾ったものなど、関連する一連の変更を元に戻します。ブロック、アイテム、スロットがプランの想定どおりのときだけ変更します。そうでなければ競合を報告し、何も変更しません。

[状態を照合して復旧する](inventories.md#inventory-recovery)には、`Recovery.world` と `Recovery.set_block`、`Recovery.held` と `Recovery.set_held`、または `Recovery.entity` と `Recovery.invert_entity` を組み合わせます。スナップショット全体を渡します。対象が未読み込みの場合や安全に元に戻せない場合は、サーバーが拒否することがあります。ブロックごとの処理記録で `status` と `durability` を確認してください。異なるワールドの行は個別に確定します。

この呼び出しには、`world_write` と `action_audit`、そして結果が届く唯一の場所である `"world_restore_result"` ハンドラーが必要です。`require-trusted-plugins=true` では、`action_audit` にサーバー管理者による[付与](events.md#events-that-need-another-capability)が必要です。コマンドやタスクなど、リージョンの呼び出しから行ってください。[操作記録のイベント](events.md#blocks-items-and-inventories)のハンドラーからは呼べないので、その記録を `data_write` で保存し、あとでそこからプランを組み立ててください。

プランは NBT コンパウンドです。

| キー | 内容 |
| --- | --- |
| `key` | 任意の Long。結果でそのまま返されます。 |
| `flags` | ブロックに使う任意の `BlockUpdate` フラグで、Int です。`BLOCK_UPDATE_SUPPRESS_DROPS` と `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` を必ず含めるので、プランが置き換えるコンテナは何もこぼしません。既定値はこれに `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS` を加えたものです。 |
| `blocks` | 設定するブロック。各項目は `pos`（整数 3 つ）、`expect`（そこになければならないステート。破壊記録の `after` と同じ書き方）、`state`（設定するステート。その `before` と同じ書き方）、任意の `expect_entity`（そこになければならないブロックエンティティ。省略するとブロックエンティティなし）、任意の `entity`（新しいブロックエンティティのデータ。元のデータを置き換えるので、コンテナには指定した `Items` だけが入ります。ただし、これに `server_data` がなければ、`minecraft:vault` は自分の `server_data` を保ちます）を持ちます。`entity` がなければ、ブロックエンティティはブロックを設定したときのままです。 |
| `items` | 回収するドロップアイテム。各項目は `uuid`（アイテムエンティティの UUID 文字列。`spills` や拾得記録が示すもの）、`expect`（個数を含め、持っていなければならないスタック）、任意の `take`（回収する数。1 からスタックの個数まで。既定はすべて）を持ちます。 |
| `slots` | 設定するプレイヤーのスロット。各項目は `player`（UUID 文字列）、`slot`（9 から 45 のメニュースロット。拾得記録と同じ番号）、任意の `expect`（そこになければならないスタック。空のスロットなら省略）、任意の `set`（置くスタック。省略すると空にする）を持ちます。 |

プランの項目は最大 4,096 個で、同じ項目を 2 回含めることはできません。ホストは呼び出しの時点でプランを確認します。

- 空または不正な形のプラン、解析できないステート、スタックとして正しくないもの、範囲外の `take`、`set` が `expect` と同じスロット、`BLOCK_UPDATE_SUPPRESS_DROPS` と `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` を含まない `flags` には `bad_argument`。`Items` の各項目が、専用の `Slot` を持ち個数が 1 以上のスタックになっていない `entity` や、自分で中身を満たす `entity`（`LootTable` か `ejecting_loot_table` を持つもの、または `minecraft:` の有無にかかわらず `container` か `container_loot` コンポーネントを持つもの）にも `bad_argument`。
- 見つけた量より多くのアイテムを残すことになるプランには `conflict`。アイテムの種類（ID とコンポーネント）ごとに、プランの `entity` タグが `expect_entity` を上回る分と、`set` のスタックが `expect` を上回る分の合計は、`items` が回収する分を超えてはいけません。`entity` が持つスタックは `Items`、`Book`、`RecordItem`、`item` と、`minecraft:vault` の `server_data.items_to_eject` にあるもので、`entity` のないブロックは数えません。`entity` に `server_data` がなければ、`minecraft:vault` はそれを保つので、`expect_entity` の `server_data` も数えません。ブロックそのものは数えず、飾り壺の `sherds` のようなブロックを形作るものも、シュルカーボックスの中身のようなアイテム内のアイテムも数えません。そのため、壊れたコンテナの中身だけでなく、コンテナ自体のドロップも回収してください。この確認は取り消しでアイテムが複製されるのを防ぐもので、それ以外に `world_write` で作れるものを制限するものではありません。
- 呼び出し元のリージョン外のブロックには `out_of_region`。`block_set` が返す場面では `wrong_phase`、`stale_handle` も返します。アイテムはワールド内のどこにあってもよく、スロットはオンラインのどのプレイヤーのものでも構いません。プラグインが `"world_restore_result"` を購読していない場合や、復元を行えない呼び出しからの場合も `wrong_phase` です。
- 4,096 項目または 1 MiB を超えるプラン、またはすでに 256 個の復元が待機している場合は `budget_exceeded`。

プランは次のティックの開始時に実行されます。1 ティックに最大 16 個を作られた順に実行し、待機できるのは、そのティックに実行されるものとまだ届いていない結果も含めて、すべてのプラグインを合わせて最大 256 個です。そのときサーバーは各項目をワールドと比べます。

- チャンクが完全に読み込まれていない（`unloaded`）、ステートやブロックエンティティがプランの想定と違う（`changed`）、`entity` を持つのにその `state` にデータを受け取るブロックエンティティがない（`no_block_entity`）、またはほかのプラグインの範囲が拒否する（`guarded`）ブロックは競合します。
- その UUID のドロップアイテムがそのワールドにない（`missing`）、スタックが `expect` でない（`changed`）、またはほかのプラグインの範囲が拒否する（`guarded`）アイテムは競合します。ほかのアイテムと結合した、ホッパーに入った、デスポーンしたアイテムは見つからない扱いです。
- プレイヤーがオンラインでない（`offline`）、またはスロットに `expect` がない（`changed`）スロットは競合します。プレイヤーの UUID が重複している場合は `ambiguous` です。

競合があれば、サーバーは何も変更しません。競合がなければ、アイテムを回収し、スロットを設定し、それからブロックを順に、それぞれの `entity` とともに設定します。`flags` に `BLOCK_UPDATE_NEIGHBORS` があれば、すべてを設定し終えてから、同じ順で各ブロックの隣に知らせます。そのため、ヘッドの後のピストン本体のように、あるブロックがなくなってもプランが設定する別のブロックは壊れません。形状の更新は各ブロックを設定するたびに行われるので、ブロックとその上に立つものを両方取り除くプランでは、上のものを先に並べてください。どちらの場合も、プラグインの各 `"world_restore_result"` ハンドラーは次の内容の `record` を 1 回受け取ります（プラグインの予算に時間が残っていなかったハンドラーは 1 ティック後）。

| キー | 内容 |
| --- | --- |
| `schema` | Int 1。 |
| `key` | プランに `key` があればその値。 |
| `tick`, `time` | サーバーのティックと、ミリ秒単位の Unix 時刻。 |
| `world` | ディメンション ID。ワールドが読み込まれていなければ省略されます。 |
| `outcome` | `"applied"` または `"conflict"`。 |
| `status` | 1.192 以降では `applied`、`partial`、`failed`、`conflict` のいずれか。従来の `outcome` は、失敗した行があっても `applied` になることがあります。 |
| `entries`, `failed_count`, `complete` | 全項目数と成功しなかった項目数。どちらも Int です。すべて成功した場合に限り `complete` が Byte 1 になります。 |
| `conflicts` | 競合ごとに 1 つのコンパウンド。`kind`（`"block"`、`"item"`、`"slot"`、`"world"`）、`index`（プランのリスト内での位置）、`reason`（`"unloaded"`、`"changed"`、`"missing"`、`"offline"`、`"ambiguous"`、`"no_block_entity"`、`"guarded"`）を持ち、`changed` のときは `found` も持ちます。`found` はテキストのステート、または見つかったブロックエンティティ、スタック、スロットで、何もなければ空のコンパウンドです。適用されたときは空です。 |
| `op` | 適用されたとき、記録の `op` と同じカウンターから取ったセッション内の操作番号。 |
| `failed` | 適用されたとき、反映されなかった項目ごとに 1 つのコンパウンド。`kind`、`index`、値が `"failed"` または `"not_applied"` の `reason` を持ちます。個数を設定できなかったアイテムや、すべてを設定し終えたときに `state` になっていなかったブロック（置いたときに着火した TNT など）、`entity` を読み込めなかった、または指定したスタックを失った（コンテナにないスロットに置いた場合など）ブロックです。すべての項目が反映されたときは省略されます。アイテムの回収に失敗して処理を飛ばした行の理由は `not_applied` です。 |
| `trimmed` | 記録が 1 MiB のイベント上限を超えるときは Byte 1 で、各競合の `found` は省略されます。 |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## ワールドの保護・記録・編集 {#protect-log-and-edit-a-world}

API 1.11 には、範囲の保護、変更の記録、大規模な編集のための専用の呼び出しがあります。`calcite.world_tools` が型付きで提供します。変更を読むには `action_audit`、それ以外には `world_write` を要求してください。元の呼び出しは `world_changes_watch`、`world_changes_read`、`world_guards_set`、`world_guards_read`、`world_edit`、`world_edit_read`、`world_edit_end`、`world_feature_preview`、`world_copy` です。

`set_guards` は、このプラグインがワールドで保護する範囲を置き換えます。サーバーはプラグインを呼ばずに、爆発、火、液体、ピストン、モブ、成長など [`world_guards_set`](api/world.md#world_guards_set) の原因に自ら適用します。`deny_from_outside` を使うと、内側のものには影響せず、水やピストンを境界で止められます。範囲が重なる場合は、その原因に触れている最も優先度の高いものが有効です。範囲はリロードや、プラグインを無効にするエラーの後も残るので、変わったときだけ設定し直してください。ワールドとともに保存されるので、再起動後も最初のティックから有効です。いないプラグインの範囲は、戻るまで待ちます。保存先のファイル（ディメンションのフォルダーにある `data/calcite/guards.dat`）が壊れていると、プラグインが設定し直すまで何も保護されません。その場合はサーバーのログにワールド名が出て、ファイルは `guards.dat_old` として残ります。

同じ範囲で、プレイヤーの破壊、建築、コンテナの使用、ドアの使用、動物への攻撃など、`ACT_BREAK` から `ACT_WARP` までの行動も防げます。よく使うものは `all_player_acts` にまとまっています。`members` は `set_guards` に渡したリストのうちどれに許可するかを選び、`exempt` はどの範囲にも拒否されないプレイヤー、`message` は拒否されたプレイヤーに見せる文（最大 65,535 バイト）、`corners` は範囲を多角形に切り抜く角です。

範囲では、入ること（`ACT_ENTER`）と出ること（`ACT_LEAVE`）、アイテムを落とすことと拾うこと、エンダーパールとコーラスフルーツも拒否でき、`all_commanded` を使うとコマンドやほかのプラグインによる変更も拒否できます。プラグイン自身の範囲がそのプラグインを止めることはなく、メンバーのためのコマンドや編集は許可されます。これには `/summon` や `/kill` のように、エンティティを追加、変更、削除することも含まれます。`ACT_ARRIVE` は、コマンドによるテレポート、参加、リスポーンで来ることを拒否し、そこに参加またはリスポーンするはずだったプレイヤーはワールドのスポーン地点へ移ります。`ACT_HEAL` と `ACT_HUNGER` は、自然回復と空腹をメンバーも含めて止めます。`mobs` を指定すると、その範囲の出現に関する設定はそのエンティティタイプだけに適用されます。範囲に `tag` を付けると、どんな方法で出入りしても `"player_boxes_changed"` がこのプラグインに知らせます。成長を拒否する範囲の中では、誰も骨粉を使えません。個々の行動を自分で判断するには `"block_break"`、`"block_place"`、`"player_interact_block"`、`"player_interact_entity"`、[`"player_attack_entity"`](events.md) をキャンセルします。

API 1.40 以降、範囲の対象を特定のものに絞れます。`types` には、ブロック、エンティティタイプ、アイテム、または `#` に続けてそれらのタグ (プラグイン自身のタグも可) を指定します。範囲の設定はすべてそれらだけに、`all_but` を付けるとそれら以外のすべてに適用されます。残りは優先度の低い範囲が決めます。たとえば建築を拒否する区画でも、`Guard.about` が最初の範囲から作る 2 つ目の範囲を重ねれば、誰でも松明を置けます。モブや爆発がすることは、その元になったエンティティで判断します。ワールドがすることは、成長、拡散、崩壊、融解するブロックか、その場所が変わった後のもので判断します。プレイヤーが建築に使うもの、置くもの、変更するものは、アイテムと、ブロックまたはエンティティで判断し、どれか 1 つが `types` にあれば十分です。リピーターの調節、額縁の中身の回転、クッションに座ることのようにアイテムが関わらない行動は、ブロックまたはエンティティだけで判断します。破壊、攻撃、開くこと、使用も同じです。空のリストは何も対象にしません。このような範囲に指定できる原因は `all_typed` にあり、それ以外を指定すると `set_guards` は `bad_argument` で失敗します。サーバーにない名前は何も対象にせず、タグは `/reload` に従います。

プラグイン独自のモブをプレイヤーの攻撃から守るには `types` を指定します。1.0 と同様に、`types` のない範囲でも `ACT_BREAK` と `ACT_PLACED_HURT` により、`pickable` なオブジェクトを直接攻撃や飛び道具から守れます。タグや `:bat` のような名前が一致するのは `types` だけです。従来の `mobs` リストでは、これまでどおりスポーン時だけエンティティタイプの ID を照合します。1 回の呼び出しにつき名前は合計 65,536 個までで、`types` が使うリストだけを数えます。共有するリストは 1 回だけ数えます。

領域プラグインによくあるフラグの一部を、範囲で表したものです：

| フラグ | 原因 | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

範囲で判断するのは、プレイヤーが壊すか置くブロックとその残り半分で、それに伴って起こることではありません。看板、松明、レールを守る範囲でも、それらが付いているブロックは掘ることができ、掘るとそれらはドロップします。背の低い草、雪、水を守る範囲でも、そこにブロックを置けます。下にあるものも指定するか、`"block_break"` と `"block_place"` をキャンセルしてください。ほかのプラグインが `"block_place"` でブロックを別のものに変えても、改めて判断はしません。クリーパーへの着火は、クリーパーに対する `ACT_USE_ENTITY` なので、`lighter` では止められません。ゴーレムとウィザーは例外です。パターンのブロックのどれか 1 つの変更、または銅ゴーレムが残すチェストを範囲が拒否すると、何も作られず、すべてのブロックが残ります。

額縁にアイテムを入れることと、そこで回転させることは同じ行動で、モブに乗ることと餌をやることも同じ行動です。`#minecraft:logs` の成長を拒否する範囲では幹のない木ができるので、木全体を止めるには苗木を指定してください。ベッドとリスポーンアンカーは、元になるエンティティなしで爆発するので、`all_but` を付けた範囲か `types` のない範囲でしか止められません。

`joined` は、`deny_from_outside` について、同じ番号の範囲を 1 つの場所として扱います。水、溶岩、ピストンはその間を行き来できますが、ほかの場所からは入れないままです。複数の範囲でできた土地のためのものです。別のプラグインの範囲は、同じ番号でも別のものとして扱われます。

`message` はプレーンテキストです。色、翻訳、ホバー表示を使うには、代わりに `try Text.parse("<red>This plot is taken").component(ctx)` のようなコンポーネントを `text` に渡します。`fallback` 付きの `translate` は、リソースパックに訳があれば、各プレイヤーにその言語で表示します。拒否されたクリックのたびに送られるので、短くしてください。`text` が 64 KiB を超えると `set_guards` は `bad_argument` で失敗します。

`read_guards` は、このプラグインの範囲を `set_guards` が受け取る形のまま、優先度の高い順に返します。再起動後にワールドに何が残っているかを確かめる場合や、自分では何も保存しないプラグインに使えます。返すのは今有効なもので、同じ呼び出しで設定したばかりのものは含みません。毎回すべての範囲を読み取るので、毎ティック呼び出さないでください。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

範囲はダメージの種類を区別しません。[`"entity_damage"`](events.md) は区別するので、代わりにそのイベントを取り消してください。次の例は、2 つの範囲と 2 つの例外で区画を作ります。

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` は、それ以降のワールドのブロックの変更をすべて保存し、`data` が false でなければコンテナのスロットとブロックエンティティのデータの変更も保存します。各変更には原因と、サーバーが把握していればプレイヤーまたはエンティティ、プラグイン、発生元のブロックが付きます。コマンドによる変更には、実行したプレイヤーが付きます。ワールド生成は記録しません。`items` を指定すると、落ちているアイテムそれぞれの経過（落とされた、取られた、別のアイテムに合流した、失われた）も、`ItemIds.of` で読める UUID とともに保存します。プレイヤーが投げたアイテムも、掘ったブロックや近接攻撃で倒したモブから出たアイテムも、原因はそのプレイヤーになります。`ItemIds` の `thrower` が付くのは投げられたアイテムだけで、投げたプレイヤーまたはモブを示します。原因のプレイヤーが `thrower` と違う場合は、アレイやカッパーゴーレムのように、そのプレイヤーをきっかけにモブが投げたものです。ポータルを通ったアイテムは、片方のワールドで失われ、もう片方で現れた扱いになります。原因はどちらも `CAUSE_PORTAL` で、`thrower` はそのまま残ります。コマンドやプラグインが別のワールドへ移したアイテムは、そのコマンドやプラグインが原因になります。`entities` を指定すると、額縁、絵画、防具立て、ボート、トロッコ、エンドクリスタルの設置と消失も、元に戻すためのデータとともに保存します。

API 1.42 以降、`held` を指定すると、額縁、防具立て、チェスト付きのボート、チェストまたはホッパー付きのトロッコ、プレイヤーのエンダーチェストで変わった各スロットも保存します。`HeldChange.of` はそのような変更から、エンティティの UUID またはエンダーチェストの持ち主、スロット、前後のスタック、額縁のアイテムの回転を読み取ります。`entities` も有効になります。アイテムが入ったまま設置されたり失われたりしたものは、中身をすべてデータに含む 1 つの変更になるためです。チャンクのロードとアンロードは何も変更しません。スタックがエンティティと、ブロックまたは落ちているアイテムの間を移るときは、エンティティの変更がもう一方より後になることがあります。エンダーチェストの変更の位置は、持ち主がいるワールドでの持ち主の位置です。チェストを付けたロバなどの動物と、モブが身に着けているものは保存しません。古いサーバーは `held` を `bad_argument` で拒否します。

このようなスタックを元に戻すには、先に、変更で残ったものがまだスロットにあるかを確かめてください。次のどの呼び出しも確かめないためです。

- 額縁：`Item` と `ItemRotation` を指定した `entity_nbt_merge`。`Item` を `minecraft:air` にすると空になります。
- チェスト付きのボートやトロッコ：`Items` を指定した `entity_nbt_merge`。リスト全体を置き換えるので、`entity_nbt_read` でリストを取得し、その中のスロットを変更してください。
- すでにないもの：入っていたものをすべて含む `CHANGE_ENTITY_GONE` のデータを渡した `Edit.add_entity`。
- 持ち主がオンラインの間のエンダーチェスト：`command_run_console` で実行する `item replace entity <name> enderchest.<slot> with <item>`。

`read_changes` でページを読み、それぞれを保存してから `next` の続きを読みます。続きを読むと、サーバーはそれより前を破棄できます。`missed` が 0 でなければ、読むのが遅すぎてその数の変更が失われています。`MISSED_UNKNOWN` は件数ではなく、以前の記録の番号を渡したことを表します。

変更の記録はワールドごとに別々で、番号もそれぞれ独立しています。ディスクには保存されません。新しい記録が始まるのは、サーバーの起動時（ホットリスタートを含む）、ワールドが読み込み直されたとき、そしてどのプラグインも監視していなかったワールドの監視が始まったときです。以前の記録の `next` を渡すと、保存中で最も古い変更からのページが返り、すべて読み終えていた場合でも `missed` は `MISSED_UNKNOWN` になります。プラグインをリロードしても、新しい記録は始まりません。`"server_stopping"` ではまだ記録を読めるので、そこで最後まで読んでください。`on_unload` では読めません。何も失いたくない場合は、`"tick_end"` で最後まで読み、各ページと一緒に `waiting` が 0 だったかどうかを保存してください。再起動後、それを見ればプラグインの読み取りが遅れていたかどうかがわかります。最後に読んだ後、プレイヤーが退出してサーバーが停止するまでの変更は、どのプラグインにも残りません。

`Edit` にブロックを集めて `queue` に渡すと、複数のティックに分けて変更し、必要なチャンクも読み込みます。大きな編集は分割されて並行に進むので、各ブロックは一度だけ設定してください。`read_edit` は進み具合と、終了後は取り消し用の行を返します。`queue_rows` はその行を適用し、その後に変わったブロックは残します。編集が同じブロックを 2 回設定し、取り消しが 1 ページに収まらない場合は、前のページの編集が終わってから次のページをキューに入れてください。そうしないと、そのブロックの一部が元に戻りません。編集はサーバーの停止後には続きません。ほかのプラグインの範囲で保護されたブロックは競合として数えます。API 1.31 以降、`stream: true` のときだけこの競合を `refused` にも数え、それ以外は 0 のままです。`set_line` と `fill` は東へ並ぶ1列ごとに1ブロック分の容量しか使いません。`set_biome` はバイオームを設定し、`add_entity` と `remove_entity` はエンティティを追加・削除します。どれも取り消しで元に戻ります。ただし、複数のバイオームが混在するセルには、X、Y、Z がすべて最小の角のバイオームだけが戻ります。取り消し用の行を残す編集でブロックエンティティの NBT を書き込めない場合、ブロックをそのまま残し、`failed` に数えます。`stream: true` の場合に限り、取り消し用の行と 64 バイトのページヘッダーの合計が 1 MiB を超えるブロックやエンティティも飛ばし、失敗に数えます。取り除いた壁に付いていた松明や、ドアの残り半分など、編集に伴って壊れたものは、取り消しに含まれません。`flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE` を渡すと、それらはそのまま残ります。

`copy_area` は、近くても遠くても最大 268,435,456 ブロックの範囲を、ブロックエンティティのデータと、指定があればバイオームやエンティティも含めてコピーします。終わったら `read_edit` で行を読み、各ページを `paste` で好きなだけずらして貼り付けます。先に回転や選別をするなら `rows_in` を使います。編集やコピーが進んでいる間、そのワールドの絵画と額縁は壁がなくても落ちないので、壁より先に貼り付けられます。1つのプラグインのコピー、編集、取り消し用の行は、1つのワールドで合計 64 MiB までで、空きがなくなったものは `EDIT_STOPPED` でそこで止まります。`stream: true` では、行が読まれるのを待ちます。`stream: true` の場合、64 バイトのページヘッダーと合わせて 1 MiB を超える行の手前でコピーが止まります。範囲の確認は数がいくら多くても1マイクロ秒を大きく下回り、監視はブロックの変更ごとに少し時間がかかります。どのプラグインも監視していないワールドでは何も記録しません。

API 1.186 以降の `preview_feature` は、`minecraft:oak` などの feature を、ワールドを変えずに指定の位置で試します。データパックやプラグインの feature も使えます。続けて `read_edit` で読む行が、設置されるはずのブロックです。`queue_rows` で設置するか、`paste` で移動や回転をして設置します。ほかの編集と同じく、ほかのプラグインの保護範囲を守り、取り消しもできます。その場所のワールドが変わらない限り、同じシードは同じ行になります。`failed` は feature が追加するはずのエンティティの数です。エンティティ、ブロックティック、隣接ブロックの更新は行に含まれません。`EDIT_STOPPED` で終わったとき、`failed` が -1 ならその feature は存在せず、-2 なら途中で失敗しています。0 以上なら空きが足りず、行は途中までです。1 つのワールドで待てるプレビューは、プラグインごとに 64 件です。

`rows_in` が返す各行は、`edit.row(row)` で残すか、読み飛ばせます。`ROW_ADD_ENTITY` を飛ばすと、コピーしたエンティティは配置されません。5 ブロック以上の列で `edit.row(try row.block_span(3, 2))` を使うと、回転前に東へ数えて 4 番目と 5 番目のブロックを残せます。4 番目を置き換えるには `edit.row(try row.block_span(3, 1, some(stone)))` を使います。単一のブロックのオフセットは 0 です。結果には `expect` が残り、状態が変わったときだけブロックエンティティのデータが取り除かれます。チェストの向きを変えて中身を残すには、`data: row.data.copy()` でデータを戻してください。

`calcite.world_tools` の `tree_rows(bytes, origin)` は、空気を含む `live_tree` の既存の結果を順に読み取ります。`origin` に苗木の位置を指定するとワールド座標が、省略すると相対位置が得られます。`live_tree` を呼ぶとワールドの乱数生成器が進みますが、行を読み取るだけでは進みません。行に含まれるのはブロックの状態だけなので、ミツバチの巣は空になります。

ある範囲を生成されたときの状態に戻すには、上の設定の `like` を使う `world_like` で一時的なワールドを開き、同じ範囲に `copy_area` を使います。行を動かさずに元のワールドへ貼り付け、`world_delete` で一時的なワールドを削除します。`dynamic_worlds` の権限が必要です。

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

次の例は、チェスト付きのボート、トロッコ、額縁、防具立て、エンダーチェストから誰が何を取ったかを知らせます：

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### コンテナにアイテムを戻す {#put-items-back-into-a-container}

API 1.33 以降の `Edit.set_slot` は、近くても遠くても、コンテナのスロットを 1 つ設定し、残りには触れません。その時点でスロットにあるはずのものを `expect` に渡すと (何でもよければ `none`)、その後に誰かが使ったスロットはそのまま残り、競合として数えます。`undo_slot` は、`read_changes` が返した変更についてこれを行います。置き換えたものがまだあれば、スロットにあったもの、看板の文字、ジュークボックスのレコードを元に戻します。

- スタックは、記録された変更と同じくスロットのない NBT で、何もなければ空です。
- スロットはブロックエンティティ自身のものなので、ラージチェストは半分ごとに 0 から 26 です。
- サーバーは、スロットが 1 つでも、コンテナの中身をすべて読み書きします。そのため各行は `rate` に、スロットごとに 1 ブロック、さらにコンテナのデータ 8 バイトごとに 1 ブロックとして数えます。データを持つブロック全体やエンティティを取り除く場合や設定する場合も同じです。中身の詰まったシュルカーボックスでいっぱいのチェストは、10,000 ブロックを超えることがあります。
- ブロック自体は変わりません。ただし、模様入りの本棚、ジュークボックス、書見台は、何か入っているかどうかがステートに表れます。
- 戦利品がまだ決まっていないコンテナは、すべてを競合として拒否します。サーバーが読み取れないアイテム、コンテナにないスロット、戦利品テーブルは `failed` に数え、元の中身はそのままです。そのため、戦利品が決まったチェストをもう一度空にはできますが、決まる前には戻せません。
- 開いているメニューには、同じティックに新しいスタックが表示されます。先にスタックを取ったプレイヤーはそれを保持し、編集では競合になるので、何も増えません。
- このような編集の取り消し用の行も、ほかと同じように読み取り、キューに入れます。

取り消しをキューに入れる前に内容を確認するには、`rows_in` が返す各行で `row.slots()` を呼び出します。各 `SlotEdit` にはスロット番号、元に戻すスタック、現在入っているはずの内容が含まれます。スロット `-1` にはブロックエンティティのその他のデータが入ります。`stack` が空ならスロットを空にします。`expect` が `none` なら現在の内容を問わず、`some([])` なら空のスロットだけが対象です。ほかの種類の行では空のリストが返ります。

分割して届く取り消し用の行は、任意のブロックエンティティの照合情報も含めてそのまま保存します。`rows_in` は照合情報を `EditRow.data` と分けます。両方を保持するには行を `Edit.row` に渡してください。

`/guard_chests` は記録を始め、`/give_back` はその後に動かされたものを元に戻します。大きな編集の各部分は並行して進むので、何度も変わったスロットは 1 回だけ設定します：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

`action_audit`、`commands`、`permissions`、`world_write` を要求します。

### コピーを反転・回転して貼り付ける {#paste-a-copy-mirrored-or-turned}

API 1.34 以降、`paste` に `turn` を渡すと、サーバーが行を配置します。反転してから、ブロック `about` を中心に回転し、`by` だけ移動します。プラグインは、内容にかかわらず、読み取ったページをそのまま渡します。

- `mirror` と `rotation` は [`blocks_transform`](#mirror-and-rotate-a-selection) と同じもので、`BLOCK_MIRROR_UPSIDE_DOWN` も使え、ブロックの向きも同じように変わります。チェストのアイテムと看板の文字は残ります。
- 額縁と絵画は壁と一緒に、ほかのエンティティは乗っているものと一緒に回転します。上下を逆にしても、後者は立ったままで、ブロックの中での高さも変わりません。
- ハチの `hive_pos` やエンドゲートウェイの `exit_portal` のように、データ内で別の場所を指す座標は元のままです。
- `Turn {}` は行を移動するだけです。プラグインで各行を処理する、`turn` なしの `paste` より速くなります。
- `Turn.place` はブロックの行き先を返します。貼り付ける範囲の角を求めるのに使えます。
- バイオームは 1 辺 4 ブロックのセル単位です。回転したセルの角が別のセルの角に重なればぴったり合い、そうでなければ角が入るセルに移ります。
- `Edit.turn` は、その後に `Edit` に加える行に同じことをします。行が想定するステートは、回転せず、渡したままの形で比較します。
- ブロックがワールドの上や下に出る編集は、全体が `bad_argument` で拒否されます。

`/copy_house` は範囲をコピーし、`/paste_house` は 90 度回転して、指定した場所に角を合わせて置きます：

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

`commands`、`permissions`、`persistence`、`world_write` を要求します。

### 広い範囲のブロックを置き換えて混ぜる {#replace-and-mix-blocks-in-a-large-area}

API 1.32 以降の `Edit.fill_box` は、大きさにかかわらず編集の 1 行なので、10 ブロックでも 1,000 万ブロックでもプラグインの作業は同じです。`states` は置き換えてよいブロック、`mix` は代わりに置くブロックで、サーバーがブロックごとに選びます。

- `states` にはステート ID の範囲を渡します。`states_of` は、向きにかかわらずブロックのステートを返します。`except: true` を付けると、それら以外のすべてのステートになります。
- 対象から外れたブロックはそのままで、競合にはなりません。ワールド内のすべての編集が 1 ティックに変えるのは合わせて最大 65,536 ブロックです。編集が変えずに残したブロックは、この上限でも `rate` でも 8 個で 1 個と数えます。100 × 100 × 100 ブロックのボックスは、すべてが変わるなら少なくとも 16 ティック、何も変わらないなら 2 ティックかかります。
- `mix` には、ステートとそれぞれの重みを渡します。同じ混合とシードなら同じ場所はいつも同じブロックになるので、範囲を分けて行うことも、やり直すこともできます。
- `states` と `mix` が返すものは、呼び出した `Edit` の中で、その後に加えるブロック、線、ボックスにだけ使えます。1 つの編集で使えるのは、それぞれ最大 64 個です。
- 1 行のボックスは最大 268,435,456 ブロックで、それより大きいものは `fill_box` が分割します。
- 混合の取り消しには 1 ブロックあたり約 24 バイト必要なので、280 万ブロックを超えると 64 MiB に達します。`stream: true` でキューに入れて、下に示すように実行中に行を読み取るか、`undo: false` を使ってください。

`/weather_walls` は、範囲内の石を古びて見える混合に変え、ほかはすべてそのままにします：

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

`commands`、`permissions`、`world_write` を要求します。

### クラッシュ後も編集の取り消しを残す {#keep-an-edits-undo-through-a-crash}

編集が終わってから行を読む場合、その前にサーバーが停止またはクラッシュすると行は失われ、変更済みのブロックは残ります。API 1.31 以降、`stream: true` で編集をキューに入れると、`read_edit` は実行中に行を返します。毎ティック読み取り、同じ呼び出しの中で各ページを `save_rows` で保存してください。ブロックは `@every` と `tick_start` の実行より前に変わり、レスキュージャーナルは 1 ティックのブロックとレコードをまとめて保存するので、強制終了されたサーバーは、両方があるか、どちらもない状態で戻ります。通常の停止でも両方を保存します。

- `stream` の行は、ブロックが変わった順に届きます。取り消すときは最後のページから始め、各ページを `last_first` で逆順にし、前のページの編集が終わってからキューに入れます。
- `next` から続きを読むと、それより前の行を受け取ったことがサーバーに伝わり、サーバーはそれを破棄します。64 MiB のうちその分が空くので、取り消し用の行はどれだけ多くても収まります。キューに入れた行は、処理が済むまで引き続き数えます。まだ残っている行より前から読もうとすると行は返らず、`next` は残っている最初の行になります。
- プラグインが保存していない行は、クラッシュで失われます。最後のティックの呼び出しが失敗した場合や、[時間切れ](capabilities-and-budgets.md)で飛ばされたり止められたりした場合は、そのティックの行も同じです。停止の前には、`"server_stopping"` で最後の行を読んで保存できます。
- プラグインの読み取りが遅れて 64 MiB がいっぱいになると、編集は続きが読まれるのを待ち、空きのないまま 1,200 ティックたつと止まります。プラグインに読んでいないストリームの行が残っていなければすぐに止まり、プラグインが無効になったときも止まります。あるワールドでプラグインのストリームの編集やコピーが進んでいる間、後からキューに入れたものは、空きが 32 MiB を下回ると待ちます。そのため、1 つずつ順に読めます。
- ページの読み取りと保存にはプラグインの時間を使います。サーバーの所有者が増やさない限り、1 ティックに 10 ミリ秒です。1 分間に 5 回超えたプラグインは無効になり、`stream` の編集はそこで止まります。隣と違うブロックは 1 つずつ別の行になるので、そのような編集の `rate` は 8,192 以下にしてください。
- 誰もいなくてサーバーが一時停止している間は、どのプラグインも動かないので、`stream` の編集は待機します。
- 2 つの保存の順序は、既定で有効なレスキュージャーナルによって守られます。`rescue-journal=false` では、クラッシュ後にブロックだけが残り、行が失われることがあります。
- ワールドのレコードはすべて 1 つのファイルで、どれかが変わるたびに書き直されます。行が数 MiB を超える場合は、各ページを 1 つずつ[ファイル](async-io.md)にも書き込み、`@io` が書き込みの完了を知らせてから `forget_rows` を使ってください。その前には使わないでください。

編集の番号は、サーバーが停止するまでしか使えません。番号は `@session` のレコードに、取り消しに必要なものは保存されるレコードに入れてください。

`/pave` は床を敷いて元のブロックを残し、`/unpave` は元に戻します。`/pave` の途中でクラッシュした後でも使えます：

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

`commands`、`permissions`、`persistence`、`world_write` を要求します。

## チャンク {#chunks}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | セクション全体のステートとバイオーム。`ChunkSection` として返します。 | チャンク座標が -134217728 から 134217727 の範囲外の場合、またはセクションがワールドの上や下にある場合は `bad_argument`。`out_of_region`、`not_found`。 |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | セクション全体を置き換え、ライティングを再計算してクライアントに送信します。`world_write` が必要です。 | チャンク座標が -134217728 から 134217727 の範囲外の場合、セクションがワールドの上や下にある場合、または存在しないブロックステートやバイオームの番号がある場合は `bad_argument`。`states` や `biomes` の長さが誤っている場合、または `reserved` が 0 でない場合は `bad_layout`。`out_of_region`、`not_found`。 |
| `chunk_at(world, chunk_x, chunk_z)` | チャンク座標にあるチャンク。その NBT、[レコード](data-and-config.md#owners-and-lifetimes)、タスクに使います。 | チャンク座標が -134217728 から 134217727 の範囲外なら `bad_argument`。`out_of_region`、`not_found`。サーバーのチャンクハンドルが足りないときは `budget_exceeded`。 |
| `chunk_nbt_read(chunk)` | Anvil が保存する形式のチャンクの NBT。`scratch_read` で読むスクラッチバッファに入ります。 | `out_of_region`、`not_found`。無効になったチャンクハンドルは `stale_handle`。スクラッチバッファが多すぎると `budget_exceeded`。 |
| `chunk_structure_starts(chunk)` | このチャンクを起点とするインデックス内の構造物。 | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` は 65536 バイトを超えた場合。 |

`ChunkStarts` を `calcite.structure_starts` からインポートします。`chunk_at` または現在の `"chunk_load"` イベントで取得したハンドルを `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))` に渡します。スナップショットにはチャンクの座標 `chunk_x` と `chunk_z`、保存順に並んだ `starts` が入ります。各開始データには構造物 ID の `structure`、参照数の `references`、境界を含む `bounds`、ピースの一覧 `pieces`（`List<StartPiece>`）があります。各ピースの `kind` は種類の指定がなければ空です。`bounds` は両端を含む `BlockBox` です。ボックスのない開始データは省き、チャンクの読み込みや参照先の検索は行いません。ピースが別のチャンクに及ぶこともあります。インデックスだけでは実際に配置されたブロックは分かりません。

`ChunkSection` を書き込むと、各ブロックに `states` の対応する値が使われます。`biomes` の 64 項目には、各 4×4×4 セルで X、Y、Z がすべて最小のブロックのバイオームが入ります。`/fillbiome` で 1 ブロックだけ変えると、セル内に複数のバイオームが混在することがあります。セクションの書き込みやキューに入れたバイオーム編集では、この角の値が変わるとセル全体を塗り替えます。値が変わらないセルや保護されたセルでは各ブロックのバイオームが残ります。キュー経由の編集を取り消す行には角の元の値しか残らず、混在していた配置は復元できません。

ブロックエンティティとチャンクデータの操作には、通常のリージョン呼び出しと、そのリージョン内の完全に読み込まれたチャンクが必要です。書き込みは成功後に反映され、読み取りには確定済みのデータが返ります。`chunk_at` が返すハンドルは呼び出しをまたいで保持できます。チャンクイベントのハンドルはコールバック中のみ有効です。読み取りのたびに、呼び出し元のリージョンにチャンクが完全に読み込まれているか確認します。非圧縮の Anvil NBT は `scratch_read` で読み取り、`scratch_free` で解放します。

リージョンまたは `whole_world` の呼び出しでは、`calcite.chunk_view.ChunkView` で読み込み済みチャンクのコピーを保持できます。1 セクションだけなら `sy = y >> 4` として `ChunkView.section(ctx, world, cx, sy, cz)` を使います。`ChunkView.capture(ctx, world, cx, cz)` は全セクションを順に読み取ります。どちらも地形をロードしません。途中で読み取りに失敗すると取得全体が失敗します。

`state(x, y, z)` と `biome(x, y, z)` は 0 から 15 のローカル X、Z 座標とワールドの Y 座標を取ります。コピーの範囲外なら `none` を返します。`section_non_air(sy)` はセクション内の空気以外のブロック数を返します。`contains_state` と `contains_biome` はコピーを検索します。これらの操作でワールドを再度読み取ることはありません。

列の高さが必要なら `capture` の最後の引数に `some(HEIGHTMAP_WORLD_SURFACE)` を渡します。読み取りが 256 回増えます。`top_y(x, z)` は条件に合う最も高いブロックの 1 つ上の Y 座標を返します。高さマップがない場合やチャンクの範囲外では `none` を返します。

## ブロック、チャンク、ワールドのその他の呼び出し {#more-about-blocks-chunks-and-worlds}

API 1.193 以降で使えます。引数、返すもの、失敗のしかたは、それぞれのリファレンスにあります。

| 呼び出し | 動作 |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | すべてのブロックとその状態とプロパティ。 |
| [`block_facts()`](api/id.md#block_facts) | 置かれた場所に関係なく、それぞれのブロック状態がどのようなものか。 |
| [`block_look(world, pos, state)`](api/block.md#block_look) | ブロックのバイオーム、明るさ、レッドストーン信号、気候と、ある状態がそこに置けるかどうか。 |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | 見ているプレイヤーに見える、ブロック状態の輪郭。 |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | ブロックを壊さずに、壊したら何を落とすかを調べます。 |
| [`block_act(world, pos, act)`](api/block.md#block_act) | ゲームと同じやり方でブロックに何かをします。 |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | すでにあるブロックを設定したときに起こることを、設定せずに行います。隣のブロックやクライアントに知らせます。 |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | 木などの feature がある場所に置くはずのブロックを、置かずに調べます。 |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | ある場所に作った構造物が 1 つのチャンクに置くはずのものを、置かずに調べます。 |
| [`loot_look(world, roll)`](api/world.md#loot_look) | ルートテーブルから出るものを、どこにも入れずに、プラグイン自身の乱数で引きます。 |
| [`template_read(name)`](api/world.md#template_read) | 構造物テンプレートをファイルにあるとおりに読みます。 |
| [`template_look(world, template)`](api/world.md#template_look) | 構造物テンプレートがある場所に置くはずのものを、置かずに調べます。 |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | 古いワールドの一部（ブロックの状態やエンティティなど）を、このバージョンが保存する形にします。 |
| [`map_look(map, part)`](api/world.md#map_look) | 地図の一部を読みます。 |
| [`map_change(act)`](api/world.md#map_change) | 地図を作るか、変更します。 |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | チャンクをロードせずに、今の様子の一部を読み取ります。 |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | ロード済みチャンク全体のブロック、バイオーム、または光を、1 回の呼び出しで返します。 |
| [`world_look(world, part)`](api/world.md#world_look) | ロード済みワールドの一部分を読み取ります。 |
| [`world_change(world, act)`](api/world.md#world_change) | 呼び出しが成功したあと、ティックバリアでロード済みワールドの何かを変更します。 |

## 選択範囲の反転と回転 {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` は、`blocks_read` がボックスについて返したバイト列を受け取り、反転してから回転し、`blocks_write` に渡すバイト列を返します。階段やドアなどは、バニラの構造物と同じように、ボックスと一緒に向きが変わります。ブロックは変更しません。ブロックエンティティとエンティティはバイト列に含まれないので、チェストは空になります。

- `mirror` は `BLOCK_MIRROR_NONE`、`BLOCK_MIRROR_LEFT_RIGHT`、`BLOCK_MIRROR_FRONT_BACK` のいずれか、`rotation` は `BLOCK_ROTATION_NONE`、`BLOCK_ROTATION_CLOCKWISE_90`、`BLOCK_ROTATION_CLOCKWISE_180`、`BLOCK_ROTATION_COUNTERCLOCKWISE_90` のいずれかです。
- `BLOCK_MIRROR_UPSIDE_DOWN` はボックスの上下を逆にし、`BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` と `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` はさらに横方向にも反転します。ハーフブロック、階段、トラップドア、ドア、背の高い植物、鍾乳石、鐘、ランタン、自動作業台、ジグソーブロック、ボタン、レバー、砥石、上か下を向くものは一緒に上下が変わり、キノコブロック、コーラスプラント、ヒカリゴケなどの上下の面も変わります。レール、ツタ、松明、ホッパーのようにそのようなステートのないブロックは元のままで、行き先にとどまれないブロックは、ブロック更新ありで書き込むと通常どおり壊れます。この 3 つは API 1.34 以降のものです。古いサーバーは `bad_argument` を返します。
- `box` は大きさだけが使われ、最大 4,096 ブロックです。90 度回転すると X と Z の大きさが入れ替わるので、書き込むボックスでも入れ替えてください。
- ボックス、バイト数、ステート、反転、回転のいずれかが正しくなければ `bad_argument`、リージョンの外では `wrong_phase` で失敗します。

次の `/turned` は、プレイヤーの周りの 5×5×5 ブロックを、90 度回転して 8 ブロック東にコピーします：

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## サウンドとパーティクル {#sounds-and-particles}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | そのサウンドのバニラでの範囲内にいるプレイヤーに、サウンドイベントを再生します。音量とピッチは 1 が通常の値です。 | 負か有限でない音量とピッチ、ワールドの外の位置は `bad_argument`。サウンドイベントでないものは `bad_handle`。`out_of_region`。 |
| `world_particles(world, particle, at, spread, count, speed)` | 32 ブロック以内のプレイヤーにパーティクルを表示します。 | 負の数か速度、ワールドの外の位置は `bad_argument`。パーティクルの種類でないものは `bad_handle`。`out_of_region`。オプションの必要なパーティクルは `unsupported`。 |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | オプション付きのパーティクルを、32 ブロック以内のプレイヤーか、1 人の `player` に表示します。`flags` に `PARTICLE_FLAG_FORCE` を入れると、`/particle` の `force` と同じく 512 ブロック先まで、パーティクルを減らす設定のプレイヤーにも表示します。入れない場合、クライアントは 32 ブロックより遠いものを表示しません。 | バニラが読み取れない種類かオプション、送信できないアイテム、1 MiB を超えるパーティクル、未知のフラグ、負の数か速度、ワールドの外の位置、`player` のいるワールドではない `world` は `bad_argument`。壊れた NBT は `bad_layout`。`out_of_region`。別のリージョンか別のワールドにいる `player` も同じです。退出したか死亡した `player` は `stale_handle`。プラグインが登録したパーティクルの種類は `unsupported`。 |

`player_play_sound(player, sound, at, volume, pitch)` と `player_particles(player, particle, at, spread, count, speed)` は、その地点がどれだけ離れていても 1 人のプレイヤーに送信し、同じように失敗します。位置はプレイヤーのいるワールドのものです。

オプションのあるパーティクルは、`block`、`block_marker`、`falling_dust`、`dust_pillar`、`block_crumble`、`dust`、`dust_color_transition`、`effect`、`instant_effect`、`entity_effect`、`tinted_leaves`、`flash`、`item`、`vibration`、`trail`、`shriek`、`sculk_charge`、`dragon_breath`、`current_down`、`bubble_column_up`、そして 4 つの `geyser` 系です。表示できるのは `particle_show` だけです。`particle` は `type` とそのオプションを `/particle` と同じ名前で入れた NBT コンパウンドで、`calcite.kit.Particle` で作れます。

| メソッド | パーティクル |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | 色が `0xRRGGBB` の粉。大きさは 0.01 から 4 です。 |
| `Particle.dust_transition(from, to, scale: 1.0)` | ある色から別の色へ変わる粉。 |
| `Particle.block(state, name: "minecraft:block")` | ブロックの破片。状態は `block_state_name` が返す形で書きます。`name` で、ブロックを使うほかのパーティクルを選べます。 |
| `Particle.item(stack)` | `item_make` が返すアイテムの破片。 |
| `Particle.of(name)` | 任意の種類。`set(option, value)` でオプションを付けます。 |

プレイヤーの周りにオレンジ色の粉を出し、近くの全員に見せる例です。

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` は API 1.18 で追加されました。それより古いサーバーも、ネイティブと WASM のどちらのプラグインも読み込みますが、この呼び出しは `unsupported` を返し、何も表示しません。プラグイン独自のパーティクルの種類でも `unsupported` になるので、先に `ctx.abi_version()` が `0x10012` (1.18) 以上かどうかを確かめてください。

リファレンス（英語）：[ワールド](../../../../../docs/plugins/api/world.md)、[ブロック](../../../../../docs/plugins/api/block.md)。
