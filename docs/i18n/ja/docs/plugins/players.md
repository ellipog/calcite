---
title: プレイヤー
description: プレイヤーの検索、プレイヤーの位置の読み取り、メッセージの送信、テレポート、プレイヤーの変更。
---

# プレイヤー

プラグインはプレイヤーを `Player` ハンドルで指定します。ハンドラーはイベントからハンドルを取得し（`e.player("player")`）、`server_players`、`player_by_name`、`player_by_uuid` でプレイヤーを検索できます。ハンドルは 1 つのセッションを表します。プレイヤーが退出すると、`player_online` はオンラインでないと返し、ほかの呼び出しは `stale_handle` で失敗します。

死亡画面のプレイヤーはまだオンラインです。インベントリ、満腹度、経験値、進捗は読み取れますが、それらを変更する呼び出しやプレイヤーのエンティティを使う呼び出しは、リスポーンするまで `stale_handle` で失敗します。古いバージョンの Calcite では読み取りも失敗します。

生きているプレイヤーの状態を取得するには、`calcite.player_history.{PlayerHistory}` をインポートし、リージョン、サーバー、またはライブのハンドラーで `try PlayerHistory.read(ctx, player)` を呼びます。死亡画面のスコア、睡眠時間、消耗度、既知の場合は前のゲームモード、エンドロールを見たかどうか、スカルクシュリーカーの警告情報を取得できます。最後に死亡した場所と指定したリスポーン地点はそれぞれ存在しないことがあります。ディメンション ID とブロックの位置だけでは、安全にリスポーンできるかどうかは分かりません。

エンティティの複合タグ全体を一度読み取ります。`entity_nbt_read` と同じリージョンの制限と 1 MiB の上限があります。呼び出し中は結果を再利用してください。複合タグが手元にある場合は `PlayerHistory.from_nbt(tag)` を使います。

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

プラグインは `plugin.toml` で `events`、`player_admin`、`world_write` を要求します。これらの権限は要求すれば付与されます。

変更はキューに入り、ハンドラーが戻ったときに順番に適用されます。同じ呼び出し内の後続の読み取りにはほとんどの変更がすでに反映されているため、`player_set_game_mode` の直後に `player_game_mode` を呼ぶと新しいモードが返ります。経験値、プレフィックス、サフィックス、スキンなどの例外は、以下のそれぞれの箇所に書いてあります。

## リージョン {#regions}

ほとんどの呼び出しは呼び出し元のリージョンにいるプレイヤーに対してのみ使え、ほかのリージョンにいるプレイヤーに対しては `out_of_region` で失敗します。プレイヤーに関するイベントのハンドラーは、そのプレイヤーのリージョンで実行されます。検索の呼び出し（`player_by_name`、`player_by_uuid`、`player_online`、`player_name`、`player_uuid`）は、どのリージョンでも、グローバルインスタンスでも、ネットワークスレッドでも使えます。

## プレイヤーの検索 {#finding-players}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `player_by_uuid(uuid)` | その UUID を持つオンラインのプレイヤー。いなければ、サーバーが以前に見たことのあるプレイヤー。 | `not_found`。読み込み中は `wrong_phase`。 |
| `player_by_name(name)` | 名前で検索した同じもの。大文字と小文字は区別しません。 | `not_found`。読み込み中は `wrong_phase`。 |
| `player_online(player)` | ティック開始時点でプレイヤーがオンラインかどうか。以前のセッションのハンドルはオフラインです。 | 読み込み中は `wrong_phase`。 |
| `player_name(player)` | プレイヤーの名前。 | サーバーが知らないプレイヤーは `stale_handle`。 |
| `player_uuid(player)` | プレイヤーの UUID。 | `stale_handle`。 |
| `player_locale(player)` | クライアントで設定されている言語（`en_us` など）。ネットワークスレッドでも、オンラインのどのプレイヤーに対しても使えます。 | `stale_handle`。リージョンやグローバルインスタンスでは、ほかのリージョンにいるプレイヤーに対して `out_of_region`。 |

オフラインでも以前に見たことのあるプレイヤーのハンドルは、`player_name`、`player_uuid`、`player_online` でのみ使えます。

## アカウントのプロフィール {#account-profiles}

API 1.160 以降、`player_profile_by_name` と `player_profile_by_uuid` で照会をキューに入れられるのは、`GlobalCtx` または `ServerCtx` からだけです。後者には `whole_world` が必要です。先に `events` と `net_http` を要求し、`"player_profile_result"` を購読してください。名前には ASCII の英数字とアンダースコアを 1～16 文字使えます。

プロバイダー、サービスハンドラー、コマンドの入力候補を返す処理、ライブインスタンス、`server_stopping` の処理、プラグインのアンロード中は照会をキューに入れられません。コマンドがエラーを返すと、そのコマンドがキューに入れた照会は破棄されます。

受け付けた照会ごとに正の `i64` が返り、イベントの `request` と一致します。サーバーは 1 ティックに最大 4 件をキューから取り出し、アカウントサービスには最大 1 件を送ります。照会は結果の配信が終わるまで、プラグインごとに 8 件、サーバー全体で 64 件の上限に数えられます。キューが満杯の場合は `budget_exceeded` が返ります。

プラグインを再読み込みまたは無効化すると、結果の配信が止まります。開始済みのサービス呼び出しは、サーバーが応答を回収するまで枠を使います。

照会では `/fetchprofile` と同じ容量制限付きのプロフィールキャッシュを使います。名前による照会では、有効期限内の UUID との対応を読み取れます。オフライン用のユーザーは作成せず、保存済みのユーザーや最終使用順も変更しません。`cache_only: true` を指定するとネットワークへの問い合わせは発生しません。

イベントは `ProfileResult.read(e)` で読み取ります。`ok` の場合、`profile` には UUID、名前、プロパティと、提供された署名が入ります。プロパティはイベント内の順序で並び、サービスからの応答順と異なる場合があります。該当なしの結果がキャッシュにある場合も `cached` は真です。`not_found` は一致するアカウントがないこと、`cache_only` の場合はキャッシュにないことを示します。`io_error` はアカウントサービスの失敗を示し、アカウントの有無はわかりません。要求が多すぎるとしてサービスに拒否されると、サーバーは 60 秒間、3 回続けて失敗した場合は 30 秒間、照会を送りません。その間、サービスが必要な照会にはすぐに `io_error` が返ります。イベントの `budget_exceeded` はプロフィールが大きすぎて送信できなかったことを示します。

この例では `commands` も必要です。コマンドを実行した人に照会番号を返し、プロパティの数または結果のステータスをサーバーのログに記録します。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## プレイヤーの読み取り {#reading-a-player}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `player_location(player)` | `Location`：ワールドのハンドル、`x`、`y`、`z`、`yaw`、`pitch`。 | `out_of_region`、`stale_handle`。 |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`、`GAME_MODE_CREATIVE`、`GAME_MODE_ADVENTURE`、`GAME_MODE_SPECTATOR` のいずれか。 | `out_of_region`、`stale_handle`。 |
| `player_abilities(player)` | `Abilities`：`flags`（1 無敵、2 飛行中、4 飛行可能、8 クリエイティブ：ブロックを即座に壊し、アイテムを消費しない）、`fly_speed`、`walk_speed`。 | `out_of_region`、`stale_handle`。 |
| `player_experience(player)` | コールバック開始時に確定していたレベル `level`、経験値バーの割合 `progress`、保存済みの合計値 `total`（`XpTotal`）を含む `ExperienceStatus`。`player_give_experience` による保留中の変更は含みません。 | スナップショットがない場合は `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_enchantment_seed(player)` | エンチャントテーブルがこのプレイヤーへの候補を作るときに使うシード。コールバック開始時の値です。 | スナップショットがない場合は `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_advancement_done(player, id)` | `minecraft:story/root` などの進捗をプレイヤーが達成したかどうか。存在する進捗が未達成の場合のみ `false` を返します。 | ID の形式が不正なら `bad_argument`、進捗が存在しない場合は `not_found`。スナップショットがない場合は `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_advancement(player, id)` | 1 つの進捗についてのプレイヤーの達成状況と、各達成基準を満たした時刻。`AdvancementProgress.read` で読み取れます。[進捗](#advancements)を参照してください。 | `bad_argument`、`not_found`、`budget_exceeded`、`unsupported`、`out_of_region`、`stale_handle`。 |
| `player_entity(player)` | プレイヤーの `Entity`。`entity_snapshot` に使います。リスポーン、ワールドの移動、退出で失効します。 | プレイヤーのエンティティが存在する前は `unsupported`。`out_of_region`、`stale_handle`。 |
| `player_inventory(player)` | この呼び出しで使うプレイヤーのインベントリ。[インベントリ](inventories.md)を参照してください。 | `out_of_region`、`stale_handle`。 |
| `player_selected_slot(player)` | プレイヤーが現在選択しているホットバーのスロット番号（`0`〜`8`、`player_inventory` のホットバーと同じ番号）。 | `out_of_region`、`stale_handle`。 |
| `player_merchant(player)` | プレイヤーが開いている取引メニューの `Merchant`：商人の `entity`、村人の取引経験値 `xp` とレベル `level`、`flags`（1 は行商人ではなく村人、2 は職業ブロックがある）。行商人の `xp` と `level` は 0 です。 | 取引メニューが開いていなければ `not_found`。`out_of_region`、`stale_handle`。 |

1 チャンクなら `player_chunk_sent(player, chunk_x, chunk_z)` を使います。複数なら `player_sent_chunks(player)` を一度呼び、`contains(x, z)`、`contains_key(key)`、`next()` を使います。初回の送信を待つチャンクは、サーバーが既にエンティティを追跡していても含まれません。どちらもチャンクを読み込まず、クライアントの応答も待ちません。取得したスナップショットは変化しません。送り直しが必要なチャンクは、待っている間は送信済みになりません。ライブインスタンスの `chunk_watch` では、これから送るチャンクはまだ含まれません。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

`next()` の結果にはワールドと X、Z があります。`key()` は下位 32 ビットに X、上位 32 ビットに Z を格納します。`rewind()` で先頭に戻ります。退出したプレイヤーや、死亡してどのワールドにもいないプレイヤーには `stale_handle`、別のリージョンのプレイヤーには `out_of_region`、クライアントの再設定中やワールドの移動中は `wrong_phase`、記録や再生中に表示が非公開の間は `not_found`、接続を参照できない呼び出しでは `unsupported` を返します。

## レシピブック {#recipe-book}

プレイヤーのエンティティを読み取れるリージョン、サーバー、ライブの各呼び出しで `RecipeBook.read(ctx, player)` を使えます。複合タグ全体を一度に読み取るので、`entity_nbt_read` の上限である 1 MiB が適用されます。すでにタグがある場合は `RecipeBook.from_nbt(tag)` を使います。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

`recipeBook` がなければ `none` が返ります。空のブックには空の集合が 2 つあります。`known` は習得済みのレシピ、`highlighted` はまだ表示対象としてマークされているレシピです。どちらも名前空間付き ID の保存順を保持します。リロードで削除されたレシピの ID がどちらの集合にも残ることがあります。習得済みでもその場でクラフトできるとは限りません。

`crafting`、`furnace`、`blast_furnace`、`smoker` の `open` は各タブが開いているか、`filtering` はプレイヤーがクラフト可能なレシピだけを表示するフィルターを選んだかを示します。

## 進捗 {#advancements}

`calcite.advancements` は、すべてのデータパックを適用した後にサーバーが読み込んでいる進捗と、その 1 つについてのプレイヤーの達成状況を読み取ります。API 1.171 で、リージョン、サーバー、ライブの各呼び出しから使えます。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` は、レシピのものも含め、読み込まれているすべての進捗の ID を一覧します。`Advancement.read` は、チャットに表示される形の `name`、`criteria`、そして `parent`、`root`、直接の `children` によるツリー内の位置を返します。`requirements` は達成基準のグループで、プレイヤーは各グループから 1 つを満たす必要があります。表示されない進捗の `display` は `none` です。祖先が読み込まれていない場合、`root` は `none` です。

`AdvancementProgress.read` の `done` は、プレイヤーが達成したかどうかを示します。`awarded()` と `remaining()` は達成基準を分け、`obtained(criterion)` は満たした時刻を 1970 年 UTC からのミリ秒で返します。ゲームは秒単位で保存するため、プレイヤーが入り直すかデータパックが再読み込みされるとミリ秒は失われます。どちらの結果もコピーです。変更後はもう一度読み取ってください。

存在しない進捗には `not_found`、形式が正しくない ID には `bad_argument` を返します。1 MiB を超える結果には `budget_exceeded`、サーバーのデータやプレイヤーの接続に届かない呼び出しには `unsupported` を返します。内部では `advancement_list`、`advancement_info`、`player_advancement` を呼び出します。

ネイティブプラグインは、自身の [live インスタンス](live-instance.md#players)で達成状況を変更することもできます。そこでは `progress.award(ctx, criterion)` がプレイヤーに達成基準を与え、`progress.revoke(ctx, criterion)` が取り消します。どちらも変更があったかどうかを返します。取り消しても報酬は残ります。

## プレイヤーの変更 {#changing-a-player}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `player_send(player, text, overlay)` | システムメッセージを送信します。`overlay` が true の場合はホットバーの上に 1 行表示します。`text` は NBT のテキストコンポーネントで、`Text.component` で作れます。`tell` がこれをラップしています。 | `text` が NBT でなければ `bad_layout`、テキストコンポーネントでないか 1 MiB を超える場合は `bad_argument`。退出中のプレイヤーは `stale_handle`。 |
| `player_teleport(player, to)` | プレイヤーを `Location` に移動します。リージョン内ならすぐに移動します。それ以外の場合は、移動先のチャンクが読み込まれた後、移動先のリージョンにプレイヤーを引き渡します。`world_write` が必要です。 | 座標、yaw、pitch のいずれかが有限でない場合、X か Z が -30,000,000 以上 30,000,000 未満でない場合、または Y が -20,000,000 以上 20,000,000 未満でない場合は `bad_argument`。`to.world` がワールドでなければ `bad_handle`。読み込まれていないワールド、または死亡中、リスポーン中、退出中のプレイヤーは `stale_handle`。`"player_teleport"` ハンドラーの中では `denied` で、代わりにイベント自身の `to` を変更します。 |
| `player_teleport_request(player, to)` | 目的地のチャンクが用意できたらプレイヤーをテレポートするよう依頼します。`player_teleport_result` の購読が必要です。同じリージョン内でも同期点まで待ちます。自身の呼び出し以外や未購読の場合は `wrong_phase`、このプレイヤーの保留中の依頼が 8 件、またはサーバー全体 (全プラグインの合計) で 256 件ある場合は `budget_exceeded` を返します。 | プレイヤーと目的地の検査は `player_teleport` と同じです。`world_write` が必要です。 |
| `player_move_by(player, by)` | `/tp @s ~100 ~ ~` と同じように、プレイヤーを今いるワールドの中で一定の距離だけ移動します。クライアントはその時点の自分の位置に距離を足すので、`player_teleport` と違って、歩行や視点の動きが途切れません。見た目が同じ 2 つの場所の間で使います。`world_write` が必要です。 | `player_teleport` と同じエラー。距離のいずれかの成分が有限でない場合、または移動先が上記の範囲の外になる場合は `bad_argument`。 |
| `player_teleport_cost(player, to, levels)` | 経験値レベルを `levels` 消費するテレポートをキューに入れます。`world_write` が必要です。ゼロなら `player_teleport` と同じです。有料の場合はレベルを再確認し、到着時のみ消費します。指定したワールド内では座標を変更できます。中止、移動先ワールドの変更、移動先チャンクの未読み込み、移動時のレベル不足では消費しません。 | `player_teleport` のエラーに加え、消費量が負なら `bad_argument`、要求時にレベルが不足していれば `denied`、経験値のスナップショットがなければ `wrong_phase`。 |
| `player_teleport_cost_points(player, to, points)` | 経験値を `points` ポイント消費するテレポートをキューに入れます。ポイントの価値はどのレベルでも同じです。`total` ではなく、現在のレベルまでのポイントとバーの分を数えます。その他は `player_teleport_cost` と同じで、到着時のみ消費し、`world_write` が必要です。 | `player_teleport_cost` のエラー。要求時にポイントが不足していれば `denied`。 |
| `player_set_game_mode(player, mode)` | `/gamemode` と同じようにゲームモードを変更します。`player_admin` が必要です。 | 不明なモードは `bad_argument`。 |
| `player_heal(player, amount)` | 呼び出しに成功すると、このリージョンの生存中のプレイヤーを現在の最大体力まで回復する。`world_write` が必要。変更は通常の体力パケットで通知される。`item_consumed` から呼び出せる。 | 負の値や有限でない値は `bad_argument`。死亡したプレイヤーは復活しない。 |
| `player_spin_attack(player, ticks, damage, item)` | 呼び出しに成功すると、生存中のプレイヤーの回転攻撃を 1 から 1200 ティックの間開始します。新しい回転は、トライデントによるものも含めて前の回転を置き換え、0 ティックを指定すると回転を終了します。0 以上の有限な基本ダメージを指定します。NBT スタックを渡し、素手の場合は空のバイト列を渡します。コピーを使うので両手のアイテムの耐久値は減りません。このように渡した斧は盾を無効化しません。素手の回転でも、メインハンドの剣による範囲攻撃は起こることがあります。この呼び出しだけでは加速、浮き上がり、効果音は発生しません。衝突、時間切れ、または観戦者への変更で回転が終了します。`world_write` が必要です。 | 観戦者または乗り物に乗っているプレイヤーの場合は、0 ティックを除き `denied` です。値が不正な場合は `bad_argument`、NBT ではないバイト列の場合は `bad_layout` です。死亡または退出中のプレイヤーは `stale_handle`、ここにいないプレイヤーは `out_of_region`、エンティティがない場合は `unsupported` です。サーバーがまだスタックを読み取れない場合は `wrong_phase` です。呼び出しの失敗、リスポーン、ワールド移動で要求は破棄されます。 |
| `player_give_experience(player, points)` | 呼び出しに成功すると、このリージョンの生存中のプレイヤーに経験値を与えます。`/xp add <player> <points> points` と同じく、レベル、経験値バー、合計が更新され、クライアントに再送されます。負の `points` は 0 を下限として減らします。`world_write` が必要です。 | ここにいないかエンティティを持たないプレイヤーには `stale_handle` または `out_of_region`。 |
| `player_give_levels(player, levels)` | 呼び出しに成功すると、`/xp add <player> <levels> levels` と同じくレベルを与えます。バーの割合は変わりません。負の `levels` はレベルを減らし、下限はレベル 0 と空のバーです。`world_write` が必要です。 | ここにいないかエンティティを持たないプレイヤーには `stale_handle` または `out_of_region`。 |
| `player_set_experience(player, experience)` | レベル、バー、保存済みの合計値を置き換えます。以前に読んだ `ExperienceStatus` を渡すと、ミニゲームの後などにそのまま元へ戻せます。レベルアップの音は鳴りません。`world_write` が必要です。 | レベルが 0 から 238609311 の範囲外、進行度が 0 以上 1 未満でない、または合計が負なら `bad_argument`。 |
| `player_show_experience(player, level, progress)` | カウントダウンなど、別のレベルとバーをそのプレイヤーのクライアントだけに表示します。経験値は変わりません。実際の経験値が次に送られるまで残ります。元に戻すには `player_experience` で読んだ値を表示します。 | レベルが負、または進行度が 0 から 1 の範囲外なら `bad_argument`。 |
| `player_set_enchantment_seed(player, seed)` | 呼び出しに成功すると、そのシードを設定します。開いているテーブルは、次のティックで候補を作り直します。アイテム、シード、本棚が同じなら候補は常に同じです。`world_write` が必要です。 | ここにいないかエンティティを持たないプレイヤーには `stale_handle` または `out_of_region`。 |
| `player_merchant_reset(player)` | プレイヤーが取引メニューを開いている村人の取引を新しく引き直します。バニラが職業とレベルに応じて村人の最初の取引を決めるのと同じ方法で引き、価格付きでプレイヤーに表示します。呼び出しが戻ったときに、メニューがまだ開いていれば適用されます。`world_write` が必要です。どの村人をリセットしてよいかはプラグインが決めます。先に `player_merchant` を読んでください。 | 取引メニューが開いていなければ `not_found`。行商人のものなら `bad_argument`。 |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. 村人の将来の取引を確保し、同じ村人のメニューが開いていてクライアントがチャンネルを通知済みならプレビューを送ります。取引がなければ 0、あれば 1 の後にバニラ形式の取引データが続きます。確保した取引は保存され、レベルアップで解放されます。 `plugin.toml` に `protocol` がないと `unsupported` を返します。取引はプレビュー時の村人の位置で生成され、価格には評判や村の英雄の効果が反映されません。バニラの探検家の地図は取引レベルが解放されるまでリセットで再抽選できます。解放時に村人の現在地からバックグラウンドで目的地を探し、地図が完成すると取引が表示されます。目的地が見つからない場合は同じ取引セットから未使用の候補を試します。検索を遅らせるのはバニラと同じく探検家の地図の変更処理に破棄フィルターが続く場合だけです。別の形式のデータパックではティック中に検索することがあります。作成済みの地図を含む組はリセットしても変わりません。大きすぎるペイロードはエラーなしで省略されます。リセット後やレベルアップ後は再度要求してください。 | 取引画面が閉じているかチャンネルが未登録なら `not_found`、行商人なら `bad_argument`、チャンネルを使用できなければ `denied`。 |
| `player_set_abilities(player, abilities)` | 能力を変更し、クライアントに送信します。`player_admin` が必要です。 | 15 を超えるフラグ、飛行可能でない飛行、0 から 1 の範囲外の速度は `bad_argument`。 |
| `player_kick(player, reason)` | 理由付きでプレイヤーを切断します（`/kick` と同様）。切断はキューに入れられます。呼び出しを行ったハンドラまたはコールバックが戻ると、`player_kick` が `/kick` のときのように発火し、キャンセルされるとプレイヤーはここに残ります。呼び出し元は、自身の `player_kick` ハンドラで結果を確認できます。`player_admin` が必要です。 | 理由が NBT テキストコンポーネントでない場合は `bad_argument` または `bad_layout`。`player_kick` または `player_transfer` ハンドラ内では `denied`。プレイヤーが退出中の場合は `stale_handle`。 |
| `player_transfer(player, server, port)` | `/transfer` と同じようにプレイヤーを別のサーバーに送ります。送信はキューに入ります。呼び出したハンドラーやコールバックが戻ると `/transfer` と同じように `"player_transfer"` が発火し、キャンセルされると送信は取りやめになります。呼び出した側は結果を自分の `"player_transfer"` ハンドラーで確認します。`player_admin` が必要です。 | `server` が空か 32767 バイトを超える場合、またはポートが 1 から 65535 の範囲外の場合は `bad_argument`。`"player_transfer"` ハンドラーの中では `denied`。退出中のプレイヤーには `stale_handle`。 |
| `player_change_server(player, server)` | プレイヤーを今の接続のまま、[ネットワーク](../guide/network.md)内の別のサーバーに、`network.toml` での ID で送ります。移動はキューに入ります。呼び出したハンドラーやコールバックが戻ると `"player_change_server"` が発火し、キャンセルされると移動は取りやめになります。移動先に空きができるまで、プレイヤーはここで遊び続けます。空きがなければここに残り、理由がチャットで伝えられます。`player_admin` が必要です。 | ネットワークにないサーバーには `not_found`。このサーバー自身には `bad_argument`。`"player_change_server"` または `"player_transfer"` ハンドラーの中では `denied`。退出中のプレイヤーには `stale_handle`。 |
| `player_connection(player)` | [カスタムペイロードと生のパケット](raw-packets.md)に使う、プレイヤーの接続。`player_login` と `configuration_start` のハンドラーでは、まだオンラインでない、イベントの対象のプレイヤーにも使えます。 | オンラインでない、または離れようとしているプレイヤーは `stale_handle`。 |
| `connection_player(connection)` | ネットワークスレッドで使う、逆の呼び出し：カスタムペイロードを送ったプレイヤーなど、現在の呼び出しの対象になっている接続のプレイヤー。 | net の呼び出しの外、または接続がプレイ中になる前は `wrong_phase`。 |

計算には `calcite.experience` を使えます。`spendable(xp)` はプレイヤーが使えるポイント、`to_reach(level)` はそのレベルに達するまでのポイント、`needed(level)` は次のレベルまでのポイント、`from_points(points)` はそのポイントに当たる `ExperienceStatus` を返します。`spend(ctx, player, points)` は足りるときだけポイントを消費し、消費したかどうかを返します。保留中の変更は見えないため、一回の呼び出しでプレイヤーごとに一度だけ使ってください。`drop_points(ctx, world, at, points)` はその分のオーブを落とします。

テレポートは `"player_teleport"` を発火し、`cause` にはその原因（コマンド、エンダーパール、コーラスフルーツ、ポータル、プラグイン）が入ります。

## カウンターと最後の死亡場所 {#counters-and-last-death}

`player_counters(player)` は、サーバーがプレイヤーについて数えている値をまとめて読み取ります。`calcite.player_counters` の `CounterEdit` で変更できます。どちらも API 1.177 が必要です。

| フィールド | 数えているもの | 変更できる値 |
| --- | --- | --- |
| `idle_ms` | プレイヤーが最後に何かをしてからのミリ秒数。`player-idle-timeout` と同じ数え方です。 | `mark_active` で 0。 |
| `attack_ticks`、`attack_period` | 攻撃の強さが最後に数え直されてからのティック数と、現在の攻撃速度で完全な攻撃になるまでのティック数。`attack_strength(counters)` は次の攻撃の割合を 0 から 1 で返します。 | `restart_attack` で 0 ティック。 |
| `experience_cooldown` | 次の経験値オーブを取れるようになるまでのティック数。 | 負の値にすると、変更するまで経験値オーブを拾えません。リスポーン（エンドのクレジット後も含む）、参加、ホットリスタートで 0 に戻ります。 |
| `exhaustion` | 空腹の消耗度。4 を超えると次のティックで 4 減り、隠し満腹度を 1、それがなければ満腹度を 1 消費します。 | 0 から 40。 |
| `food_timer` | 次に食料で回復するか空腹でダメージを受けるまでに数えたティック数。 | 読み取り専用。 |
| `warning_level`、`since_warning`、`warning_cooldown` | スカルクシュリーカーの警告レベル、最後の警告からのティック数、次の警告が有効になるまでのティック数。警告のないまま 12,000 ティックたつとレベルが 1 下がります。 | レベルは 0 から 4、ティック数は 0 以上。`warn` はシュリーカーと同じように警告を加えます。 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

`parried` は、攻撃の前に発火する `"player_attack_entity"` から呼び出してください。`"entity_damage"` の時点では、その攻撃によって攻撃の強さがすでに数え直されているため、`parried` は `false` を返します。変更も攻撃の前に反映されるため、`restart_attack` はその攻撃も弱めます。

変更には `world_write` が必要です。呼び出しが成功すると、サーバーはイベントまたは[ステップ](worlds-and-blocks.md#when-blocks-are-set)が終わったときにすべてまとめて変更します。それまでは、同じ呼び出しも後続のハンドラーも古い値を読み取ります。そのため、そのうち二つが同じカウンターに加算しても、残るのは最後の変更だけです。変更が何もない場合や値が範囲外の場合は `bad_argument` で失敗します。別のリージョンのプレイヤーには `out_of_region`、退出したプレイヤーや、死亡してどのワールドにもいないプレイヤーには `stale_handle` を返します。クライアントには伝わらず、攻撃力の表示はクライアントが自分で数えます。SDK を使わない場合、`player_counters_edit` が同じ変更を、それぞれにビットを割り当てたレコードで受け取ります。

`player_food_rates(player)` は、プレイヤーが食料で回復する間隔と空腹でダメージを受ける間隔を読み取ります。`player_set_food_rates(player, rates)` は、そのプレイヤーの間隔だけを変更します。

| フィールド | 間隔のティック数 | 通常の値 |
| --- | --- | --- |
| `saturated_heal_period` | 満腹度が 20 で隠し満腹度が残っているときの回復。 | 10 |
| `heal_period` | それ以外の回復。満腹度が 18 以上必要です。 | 80 |
| `starve_period` | 満腹度が 0 のときのダメージ。 | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

変更には `world_write` が必要です。呼び出しが成功すると、イベントまたはステップが終わったときに三つともまとめて変更されます。同じ呼び出しと後続のハンドラーは、すぐに新しい値を読み取ります。一つだけを変えて残りを保つには、先に今の値を読み取ってください。1 未満の値は `bad_argument` で失敗し、何も変更しません。`food_timer` が数えた分は残るため、短くした間隔が次のティックで終わることもあります。`starve_period` をどれだけ短くしても、空腹でダメージを受けるのは多くて 10 ティックごとです。ピースフル独自の回復とゲームルール `natural_health_regeneration` はこれまでどおり働きます。

プレイヤーがワールドを移動したとき、エンドを離れたとき、設定フェーズに戻ったとき、プラグインが無効になったときも、間隔はそのままです。死亡した後、参加したとき、ホットリスタートの後は、`normal_food_rates()` が返す通常の値に戻ります。保存されることはありません。

間隔や負の `experience_cooldown` を設定し直すには、`"player_join"` と `"hot_restart_adopt"` を使います。`"player_respawn"` は新しいプレイヤーができる前に発火するため、そこで設定しても `stale_handle` で失敗するか、値が失われます。代わりに、そこで `delay` を 1 にして[プレイヤーのタスク](tasks-and-messages.md#tasks)を予約してください。

`player_set_last_death(player, world, pos)` は、`PlayerHistory` にあるプレイヤーが最後に死亡した場所を変更します。`none` と `BlockPos {}` を渡すと消去します。クライアントには次に参加、リスポーン、またはワールドを移動したときに伝わり、それ以降リカバリーコンパスがそこを指します。ワールドは読み込み済みで、Y は -2048 から 2047 でなければなりません。`world_write` が必要です。

## プレイヤーの BAN {#player-bans}

これらには `moderation` が必要で、グローバルインスタンスのコマンドとスケジュール済みコールバックでだけ実行できます（それ以外では `wrong_phase`）。`/ban` や `/pardon` と同じ BAN を UUID で読み取り、変更するので、プレイヤーがオフラインでも使えます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | 呼び出しが戻った時点でプレイヤーを BAN します。`expires` は Unix ミリ秒で、秒単位に切り上げられます。0 なら無期限です。`reason` が空なら、サーバー自身の理由を使います。 | プレイヤー名でない名前、4096 バイトを超える理由、すでに過ぎたか 9999 年より後の `expires` は `bad_argument`。プレイヤーがすでに BAN されているか、その BAN に対する別の変更が待機していれば `conflict`。 |
| `player_ban_read(uuid)` | NBT コンパウンドとしての有効な BAN：`entry`、`name`、`source`、`created` と、あれば `expires` と `reason`。この呼び出し内で行った変更は含みません。 | BAN されていなければ `not_found`。 |
| `player_ban_pardon(uuid, entry)` | `player_ban_read` が返した `entry` トークンの BAN を解除します。そのため、プラグインは読み取っていない BAN を解除できません。トークンはサーバーが再起動するまで有効です。 | BAN されていなければ `not_found`。別のエントリの場合、または別の変更が待機していれば `conflict`。 |

一時 BAN が終わった後の最初のログインは、ホワイトリストなど、ほかのチェックに進みます。

`/tempban` は、指定した分数だけプレイヤーを BAN します：

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

オンラインのプレイヤーは、バニラの BAN メッセージとともに切断されます。

## チーム、プレフィックス、OP レベル {#teams-prefixes-and-operator-levels}

これらはリージョンまたはグローバルインスタンスで、オンラインのどのプレイヤーに対しても使えます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `team_create(team)` | スコアボードのチームがなければ作成します。チームはワールドと一緒に保存されます。`world_write` が必要です。 | 名前が 1 から 16 文字の ASCII 英字、数字、ドット、アンダースコア、ハイフンでなければ `bad_argument`。 |
| `team_remove(team)` | チームとその所属を削除します。`world_write` が必要です。 | 無効な名前は `bad_argument`。 |
| `team_format(team, color, prefix, suffix)` | チームの色（0 から 15、リセットは -1）と、メンバーの名前の前後に付けるマークアップを設定します。ほかのチームオプションは変わりません。存在しないチームは無視されます。`world_write` が必要です。 | 無効な名前、範囲外の色、または 256 バイトを超えるプレフィックスやサフィックスは `bad_argument`。 |
| `player_set_team(player, team)` | プレイヤーをチームに移動します。`""` の場合はチームから外します。存在しないチームは無視されます。`world_write` が必要です。 | 無効な名前は `bad_argument`。オンラインでないプレイヤーは `stale_handle`。 |
| `player_set_prefix(player, prefix)` | `""` で解除するまで、チャット、タブリスト、頭上のラベルでプレイヤーの名前の前にマークアップを表示します。チームも署名付きチャットも変更しません。`virtual` が必要です。 | 256 バイトを超えると `bad_argument`。`stale_handle`。 |
| `player_set_prefix_layer(player, prefix)` | `[AFK]` のような一時的なプレフィックスについて同じことをします。基本のプレフィックスとは別に保持されます。新しいレイヤーほど先に表示され、基本のプレフィックスが最後になります。レイヤーを更新しても順番は変わらず、`""` ではこのプラグインのレイヤーだけを解除します。レイヤーは、プレイヤーの切断時、またはプラグインのアンロード時かリロード時に消えます。`virtual` が必要です。 | 256 バイトを超えると `bad_argument`。`stale_handle`。 |
| `player_prefix(player)` | プラグインがプレイヤーに付けているプレフィックス（レイヤーを含む）を NBT テキストコンポーネントで返します。チームやキュー内の変更は含みません。 | `stale_handle`。 |
| `player_set_suffix(player, suffix)` | チャットとタブ一覧で、プレイヤーの名前の後ろにマークアップを表示します。チームが付け加えるものより後ろに付きます。頭上のラベルは名前の上の独立した行なので、そこではプレフィックスの後に続きます。チームも署名付きチャットも変更しません。表示されるサフィックスは一度に 1 つのプラグインのものだけで、最後に設定したものがほかのプラグインのものと入れ替わり、`""` で消えるのはこのプラグインのものだけです。`virtual` が必要です。 | 256 バイトを超えるか、改行などの制御文字があると `bad_argument`。`stale_handle`。 |
| `player_suffix(player)` | プラグインがプレイヤーに付けたサフィックス。NBT テキストコンポーネントです。チームのものと、まだキューにある変更は含みません。 | `stale_handle`。 |
| `player_set_op_level(player, level)` | 解除されるか、プレイヤーが切断するか、プラグインがアンロードされるまで、プレイヤーに 0 から 4 の OP レベルを与えます。`ops.json` は変更されません。`session_op` が必要です。 | 0 から 4 の範囲外は `bad_argument`。`stale_handle`。 |
| `player_clear_op_level(player)` | プラグインが与えた OP レベルを取り除き、プレイヤーの保存されたレベルに戻します。`session_op` が必要です。 | `stale_handle`。 |

`session_op` は、サーバー管理者が拒否しない限り、マニフェストで要求すれば付与されます。`require-trusted-plugins=true` の場合は、`trusted-plugins` にあるプラグインでも `plugins/capabilities.toml` の `grant` が必要です。[権限](capabilities-and-budgets.md#capabilities)を参照してください。

プレフィックスとサフィックスは、消去するか、プレイヤーが退出するか、プラグインが無効になるまで続き、プラグインをリロードしても残ります。ホットリスタートでも消え、その後に `"player_join"` は発火しません。そのため、プレイヤーの参加時、`"hot_restart_adopt"`、ランクが変わるたびに、両方を設定してください。すでにあるものを設定しても、何も送られません。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## 一時的な同盟 {#temporary-allies}

API 1.112 以降、`world_write` を持つプラグインは、同じリージョンにいるプレイヤーとスコアボードのチームを一時的に同盟関係にできます。たとえば `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` を呼ぶと、警備のモブが訪問者を通します。標的の選択や範囲攻撃などで味方を判定するとき、そのチームのモブと防具立ては味方として扱われます。すでにプレイヤーを追っているモブも、ほとんどが追跡をやめます。プレイヤーに攻撃されても反撃しません。プレイヤーのペットは休戦の対象になりません。プレイヤーの所属チーム、PvP、直接ダメージのルールは変わりません。チームが存在しない場合は、その名前のチームができるまで一致しません。

キーは自分のプラグインの名前空間で 128 バイト以内にします。同じキーはルールを置き換えます。ルールは全プラグイン合わせてプレイヤーごとに 4 個までで、5 個目は `budget_exceeded` になります。今後のバージョンで増えることがあります。`player_ally_rules(player)` は、この呼び出しで保留中の変更を含む自分のルールを、`{"camp:visit": {team: "keepers"}}` のようなネットワーク形式の NBT コンパウンドで返します。今後のバージョンでフィールドが増えることがあります。`player_remove_ally_rule(player, key)` で 1 件削除できます。呼び出しに失敗すると変更は破棄されます。切断、プラグインの停止や再読み込み、サーバーの再起動でルールは失効します。

## プレイヤーとエンティティを隠す {#hiding-players-and-entities}

API 1.177 以降、プラグインは、1 人のプレイヤーのクライアントにほかのプレイヤーやエンティティをどう見せるかを設定できます。ほかには何も変わりません。隠されたプレイヤーも動き、ぶつかり、攻撃し、攻撃を受けます。コマンドとセレクターでも見つかります。

| 呼び出し | 効果 | 失敗時の戻り値 |
| --- | --- | --- |
| `player_set_view(player, target, view)` | プレイヤーまたはエンティティのハンドルに `PlayerView` を設定します。`hidden` では何も表示せず、プレイヤーは Tab リストとロケーターバーからも消えます。`unlisted` はプレイヤーを Tab リストから外すだけです。`shown` でこのプラグインのビューが終わります。`virtual` が必要です。 | プレイヤー自身、またはエンティティへの `unlisted` では `bad_argument`。プレイヤーかエンティティがこのリージョンにいなければ `out_of_region`。対象が 1024 個を超えると `budget_exceeded`。 |
| `player_view(player, target)` | プレイヤーに適用されるビューをビット 0 から 7、このプラグイン自身のものをビット 8 から 15 で返します。`virtual` が必要です。 | `out_of_region`。`stale_handle`。 |
| `player_set_list_order(player, order)` | 全員の Tab リストでのプレイヤーの位置を設定します。数が大きいほど先に並び、最初は全員 0 です。`virtual` が必要です。 | 0 未満では `bad_argument`。`out_of_region`。 |
| `player_list_order(player)` | その位置を読みます。 | `out_of_region`。`stale_handle`。 |

`calcite.visibility` はこれらの呼び出しをまとめています。次の関数は誰かを隠すか再び表示し、閲覧者に今見えるかどうかを返します。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

`calcite.visibility` の `hide_player` と `show_player` はワールド内の表示を切り替えます。`unlist_player` と `list_player` はタブリストへの表示を別に切り替えます。両方を非表示にすると `ours` は `HiddenUnlisted`、クライアント側は `Hidden` です。ワールドで再び表示しても、タブリストには戻りません。

プラグインごとにビューがあり、プレイヤーには最も見せないものが適用されます。自分のビューを終わらせても、ほかのプラグインが隠している間は見えません。`HiddenPlayers` オブジェクトも対象で、ビューに関係なくプレイヤーを Tab リストから外します。読み取りには同じ呼び出しで設定したものも含まれます。

隠すことは[一度だけの表示](virtual-objects.md#showing-something-once)より優先されます。プレイヤーやエンティティが隠れている間は、どのプラグインがその装備、エフェクト、イベント、ひびを表示しても閲覧者には届かず、閲覧者のクライアントが ID を使って操作することもできません。再び表示されると、閲覧者にはその時点の状態で届きます。

閲覧者は呼び出し元のリージョンにいる必要があり、エンティティも同じです。ほかのプレイヤーはどこにいてもかまいません。誰かを全員から隠すには、それぞれの閲覧者がいるリージョンから設定します。

ビューは、プラグインが停止または再読み込みされるか、どちらかのプレイヤーが退出するか、エンティティがいなくなるかアンロードされると終わります。ホットリスタートの後も全員が再び表示されます。参加したプレイヤーはプラグインが隠すまで見えるため、`"player_join"` でもう一度隠してください。閲覧者が乗っているものは、降りるまで見えたままです。

隠されたプレイヤーのチャットは届きますが、署名付きのプロフィールは付きません。音、パーティクル、飛び道具、ブロックの変化、共有している地図の印には気付かれることがあります。秘密を守るのに、隠すことだけに頼らないでください。

## タイトル、満腹度、本 {#titles-food-and-books}

これらには API 1.1 のマニフェストが必要で、呼び出し元のリージョンにいるプレイヤーに対して使えます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | 表示時間（ティック）、サブタイトル、タイトルの順に送信します。各行は NBT テキストコンポーネントです。空のバイト列を渡した行は変更しません。 | 負の表示時間、合計が 2,147,483,647 を超える表示時間、テキストコンポーネントでない行は `bad_argument`。 |
| `player_clear_title(player, reset)` | 両方の行を消します。`reset` が true の場合は、表示時間もクライアント自身の値に戻します。 | `out_of_region`、`stale_handle`。 |
| `player_set_time(player, mode, ticks)` | このプレイヤーだけの時刻を見せます。1 は `ticks` で固定し、2 はワールドの時刻より `ticks` 進め、0 はワールドの時刻に戻します。プレイヤーが退出するか、サーバーが再起動するか、プラグインが再読み込みされるまで続きます。 | ほかのモード、またはモード 1 で `ticks` が 0 未満の場合は `bad_argument`。`out_of_region`、`stale_handle`。 |
| `player_set_weather(player, weather)` | このプレイヤーだけの天気を見せます。0 は晴れ、1 は雨、2 は雷雨、-1 はワールドの天気です。続く期間は同じです。 | それ以外は `bad_argument`。`out_of_region`、`stale_handle`。 |
| `player_food(player)` | `FoodStatus`：満腹度 `food`（0 から 20）と隠し満腹度 `saturation`（0 から `food`）。この呼び出しでそれまでに行った変更も反映します。 | `out_of_region`、`stale_handle`。 |
| `player_set_food(player, food, saturation)` | 両方を設定し、クライアントに知らせます。疲労度は変わりません。`world_write` が必要です。 | これらの範囲の外は `bad_argument`。 |
| `player_open_book(player, book)` | 署名済みの本を、プレイヤーに渡さずに画面に開きます。`book` は NBT のアイテムスタックです。ページをめくったことや本を閉じたことはクライアントから通知されないので、何かを確認するには[ダイアログ](virtual-objects.md)を使います。`virtual` が必要です。 | スタックが `written_book_content` を持つ `minecraft:written_book` でない場合、または 1 MiB を超える場合は `bad_argument`。 |

`calcite.books` の `WritableBook` と `WrittenBook` では、独立したコピーを編集できます。この例では `.signed` で署名済みのコピーを作ります。下書きは 1 ページのままで、プレイヤーには 2 ページの本が開きます。本を開くには `virtual` が必要です。ページをめくってもクライアントからの通知はありません。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

どちらの型も `.read(ctx, item)` で `ItemEdit` から本のデータをコピーします。`.write(ctx, mut item)` は本を検証してからエディターを更新します。`.build(ctx)` は本のアイテムスタックを新しく作ります。プレイヤーが持つ本と羽根ペンに署名するときは、`WrittenBook` の `.sign(ctx, mut item)` を呼びます。アイテムは記入済みの本になり、名前、説明文、その他のデータは残ります。本と羽根ペンに `.write` を使うと `bad_argument` が返ります。`.set_page` のページ番号は 1 から始まります。

`BookText` は元の文字列 `raw` と省略可能なフィルター済みの文字列 `filtered` を持ちます。`BookPage` ではどちらも NBT テキストコンポーネントです。署名前の本は最大 100 ページで、各ページは UTF-16 で 1024 コード単位までです。署名済みの本のタイトルは 32 コード単位まで、`generation` は 0～3 です。書式付きのページは署名済みの本を扱う際にサーバーが検証します。

`player_post_effects` はクライアントがワールドに適用するシェーダーを順に読み取る。`player_set_post_effects` には ID のリストを、`player_change_post_effect` には ID とフラグを渡す。どちらもリストが変わったかを返す。空のリストで全解除できる。通常、変更はティックの最後にクライアントへ届く。`player_resend_post_effects` は呼び出し成功時に再送を要求する。変更と再送には `world_write` が必要。

無名の NBT 文字列リストを使う。ID は 1,024 個まで、名前空間の補完前後で各 1 MiB まで。完全な ID は最大 32,767 ASCII バイト。不正な NBT は `bad_layout`、無効な ID や上限を超えたリストは `bad_argument` になる。保存済みのリストが上限を超えると、読み取り、1 件の変更、再送は `budget_exceeded` になる。リスト全体の置換と消去はできる。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## 1 人のプレイヤーだけへのサウンドとパーティクル {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` と `player_particles(player, particle, at, spread, count, speed)` は、プレイヤーがいるワールドの 1 点に、どれだけ離れていても、そのプレイヤーだけに向けて送ります。[ワールドとブロック](worlds-and-blocks.md#sounds-and-particles)の `world_play_sound` と `world_particles` は、ある点の近くにいる全員に送ります。失敗するステータスもそこに載っています。色付きの粉のようなオプションのあるパーティクルは、`particle_show` にプレイヤーを渡して送ります。

## 装備ボーナス {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` は、プレイヤーが身に着けているものに応じて効果を与えます。`"player_equipment_changed"` ハンドラーの中でだけ使え、`world_write` が必要です。`rows` は効果の ID と 0 から 255 の増幅値の NBT コンパウンドで、プラグインが以前に与えたものを置き換えます。空のコンパウンドを渡すとボーナスがなくなります。

- 効果は最大 8 個で、`speed`、`haste`、`strength`、`jump_boost`、`resistance`、`fire_resistance`、`water_breathing`、`night_vision`、`slow_falling`、`dolphins_grace` から選びます。それぞれ先頭に `minecraft:` を付けます。
- 装備が変わったとき、死亡または切断したとき、プラグインがリロードしたときに終わります。保存されることはありません。
- ほかのハンドラーでは `wrong_phase`、イベントのプレイヤーでないプレイヤーは `denied`、古い `revision` の場合やイベントに `unavailable` がある場合は `conflict`、ほかの効果や増幅値は `bad_argument`。

SDK の[装備ヘルパー](inventories.md#equipment-sets-and-stats)は、セットボーナスから `rows` を組み立てます。

## 一時的なスキン {#temporary-skins}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `player_skin(player)` | ほかのプレイヤーに見えているスキン。文字列の `value` と、場合によっては `signature` を持つ NBT コンパウンドです。既定のスキンなら空のコンパウンドです。キュー内の変更は含みません。 | `stale_handle`。 |
| `player_set_skin(player, skin)` | 同じ形式で渡した別のスキンを表示します。レイヤーはプラグインごとに 1 つで、最も新しいものが一番上になります。`virtual` が必要です。 | 8192 バイトを超える `value`、1024 バイトを超える `signature`、`SKIN` を持つ base64 の textures プロパティでないもの、`textures.minecraft.net` にないテクスチャは `bad_argument`。 |
| `player_reset_skin(player)` | このプラグインのレイヤーだけを外します。`virtual` が必要です。 | `stale_handle`。 |

アカウントは変わりません。レイヤーは、プレイヤーの切断時、またはプラグインのアンロード時かリロード時に消えます。サーバーはスキンを再送する頻度を制限しているため、ほかのプレイヤーには新しいスキンが少し遅れて見えます。本人に見えるのは、リスポーンするかディメンションを移動した後です。署名を検証できないテクスチャは、クライアントが拒否することがあります。

`kit.player_head(ctx, player)` は、ほかのプレイヤーに見えているスキンのプレイヤーの頭を、アイテムスタックの NBT で返します。

[live インスタンス](live-instance.md#players)では、これらの呼び出しがすべてのプレイヤーに使え、`live_player` などは即座に作用します。

## テクスチャと頭 {#textures-and-heads}

`calcite.profiles` の `ProfileTextures` は、`PlayerProfile` などのプロフィールのプロパティ一覧から、スキン、マント、エリトラを読み取ります。フィールドを変更し、`write` で書き戻してください。ほかのプロパティは変わりません。テクスチャの形式が正しくなければ、`read` は `bad_layout` で失敗します。

`Texture` は、ゲームのテクスチャサーバーでの名前となるハッシュで、小文字の 16 進数 40～64 桁です。`Texture.at` はアドレス全体を受け取り、ほかのサーバーは拒否します。何も取得しないため、テクスチャのないハッシュでも気付きません。

署名は、一緒に届いたテクスチャだけに有効です。変更すると、`write` は署名も時刻もないプロパティを作ります。その場合、クライアントはプレイヤーにデフォルトのスキンを表示しますが、頭に署名は必要ありません。同じテクスチャなら、プロパティは元のままです。サーバーは署名を確認せずに渡すため、署名があっても何の証明にもなりません。

`HeadProfile` はプレイヤーの頭のプロフィールです。`of_item` はスタックから読み取り、`put_on` は設定します。リソースパックが加える内容も保たれます。名前か ID だけなら、ゲームがプレイヤーを検索します。ハッシュから頭を作る例です。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` はテキストの行に入れる頭を、`item_hover(ctx, item)` はスタックを表示する `hover_event` を返します。`visible_skin(ctx, player)` はほかのプレイヤーに見えるスキンをプロパティとして読み取り、`skin()` はプロパティを `player_set_skin` 用のバイト列に変換します。

リファレンス（英語）：[プレイヤー](../../../../../docs/plugins/api/player.md)。
