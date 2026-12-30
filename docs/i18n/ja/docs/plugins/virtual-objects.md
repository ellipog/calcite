---
title: 仮想オブジェクト
description: ホログラム、ボスバー、偽のブロックなど、パケットの中だけに存在し、プラグインが選んだプレイヤーに表示されるオブジェクト。
---

# 仮想オブジェクト

仮想オブジェクトは、一部のプレイヤーに送られるパケットの中だけに存在します：本物の代わりに表示されるブロック、エンティティ、浮かぶテキスト、ボスバーなどです。サーバーはそのためのブロックやエンティティを保持せず、表示されたプレイヤーだけがそれを見ます。

偽のブロック、偽のエンティティ、ホログラム、ボスバー、サイドバー、チーム、タブリストの項目、ダイアログ、カメラ、プレイヤーごとのボーダーを利用できます。詳しくは[種類](#kinds)の表を参照してください。どれかを使う前に `has_feature(FEATURE_VIRTUAL)` で確認してください。

## 呼び出し {#calls}

オブジェクトは非表示の状態で作成され、プレイヤーに 1 人ずつ表示し、全員に対して一度に破棄します。呼び出しには `virtual` 権限が必要です。この権限は要求すれば付与されます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `virtual_create(kind, spec)` | NBT コンパウンドから `VIRTUAL_KIND_*` の種類のオブジェクトを作成します。まだ誰にも表示されません。リージョンまたはグローバルインスタンス。 | 作られていない種類なら `unsupported`、`spec` をデコードできなければ `bad_layout`、種類の規則に反すれば `bad_argument`、プラグインのオブジェクトが 4096 個を超えるか、すべてのプラグインのオブジェクトが共有する 128 MiB を超えると `denied`、サーバーにないワールドなら `not_found`、`mob_ai` の呼び出しの中では `wrong_phase`。 |
| `virtual_update(object, spec)` | `spec` にあるフィールドを変更し、オブジェクトを見ているプレイヤーに再送信します。リージョンまたはグローバルインスタンス。 | `bad_layout`、`bad_argument`、サーバーにないワールドなら `not_found`、プレイヤーの上限か、すべてのプラグインのオブジェクトが共有する 128 MiB を超えると `denied`。 |
| `virtual_show(object, player)` | 呼び出し元のリージョンにいるプレイヤーにオブジェクトを表示します。もう一度表示しても何も起きません。 | プレイヤーが退出していれば `stale_handle`、別の場所にいるプレイヤーなら `out_of_region`、その上限か、すべてのプラグインのオブジェクトが共有する 128 MiB を超えるか、ほかのプレイヤーが見ているダイアログなら `denied`。 |
| `virtual_hide(object, player)` | 呼び出し元のリージョンにいるプレイヤーからオブジェクトを隠します。もう一度隠しても何も起きません。 | プレイヤーが退出していれば `stale_handle`、別の場所にいるプレイヤーなら `out_of_region`。 |
| `virtual_destroy(object)` | オブジェクトを見ているすべてのプレイヤーからオブジェクトを取り除きます。リージョンまたはグローバルインスタンス。 | |

どの呼び出しも、そのプラグインのオブジェクトではないハンドルには `bad_handle`、すでに破棄されたものには `stale_handle` で失敗します。

1 回のプラグイン呼び出し（ハンドラー、タスク、コマンド）でオブジェクトに加えられる変更は最大 16384 個で、変更が関わる偽のブロックは合計で最大 1048576 個です。spec のブロックは 1 回数え、オブジェクトの表示、非表示、変更、破棄でプレイヤーに送るたびにもう 1 回数えます。どちらかを超える変更は `denied` で失敗します。ただし、1 回の呼び出しの最初の変更は関わるブロック数にかかわらず実行されるので、多くのプレイヤーに表示されたオブジェクトもいつでも変更や破棄ができます。

すべてのプラグインのオブジェクトは合計 128 MiB を共有するため、あるプラグインのオブジェクトがほかのプラグインの分を使い切ることがあります。オブジェクトはホットリスタートが引き継ぐ分で数えます。偽のブロックは 1 個 16 バイト、偽のエンティティとホログラムはそのフィールド（256 KiB の上限で数えるのと同じバイト）、ボスバー、スコアボード、タブリストの項目、ダイアログもそのフィールド、ボーダーは 64 バイト、表示しているプレイヤー 1 人につき 16 バイト、それにワールド名とプラグイン ID と 32 バイトです。作成、表示、オブジェクトを大きくする更新のうち、合計を超えるものは `denied` で失敗し、サーバーはそのプラグインの名前を挙げた警告を、プラグインごとに 1 分に 1 回まで記録します。破棄、非表示、オブジェクトを小さくする更新をすると、その分が空きます。

呼び出しの変更はその呼び出しが戻った時点で有効になり、プレイヤーにはその tick の終わりに送られます。同じ呼び出しの中の後続の呼び出しはすでにその変更を見るので、1 つのコマンドの中でオブジェクトを作成し、表示し、破棄できます。呼び出しがフォールトした場合、その変更はどれも残りません。

## 種類 {#kinds}

| 種類 | 内容 |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | 本物の代わりに表示される[ブロック](#fake-blocks)。 |
| `VIRTUAL_KIND_FAKE_ENTITY` | [エンティティ](#fake-entities-and-holograms)。ディスプレイエンティティと[偽のプレイヤー](#fake-players)を含みます。 |
| `VIRTUAL_KIND_HOLOGRAM` | ある位置に浮かぶ[数行のテキスト](#fake-entities-and-holograms)。 |
| `VIRTUAL_KIND_BOSS_BAR` | [ボスバー](#virtual-hud)。 |
| `VIRTUAL_KIND_SCOREBOARD` | [サイドバー、チーム](#virtual-hud)、またはタブリストか名前の下に表示される[スコア](#virtual-hud)。 |
| `VIRTUAL_KIND_TAB_LIST` | [タブリスト](#virtual-hud)の項目、ヘッダーとフッター、または非表示にするプレイヤー。 |
| `VIRTUAL_KIND_DIALOG` | [ダイアログ](#dialogs)画面。 |
| `VIRTUAL_KIND_CAMERA` | プレイヤーの視点になる[カメラ](#camera-and-border)の位置。 |
| `VIRTUAL_KIND_WORLD_BORDER` | そのプレイヤーだけが見る[ワールドボーダー](#camera-and-border)。 |

## ダイアログ {#dialogs}

`calcite.kit.Dialog.notice`、`Dialog.confirmation`、またはボタンを最大 8 個持つ `Dialog` を使います。`dialog.spec()` を `virtual_create(VIRTUAL_KIND_DIALOG, ...)` に渡し、`virtual_show` で 1 人のプレイヤーに表示します。同じオブジェクトを別のプレイヤーに表示する前に `virtual_hide` を呼びます。更新は仕様全体を置き換えます。

タイトルと各ラベルは 1 から 1024 バイトのプレーンテキストです。`kind` は `notice`（ボタン 1 個）、`confirmation`（2 個）、`multi_action` のいずれかです。

ダイアログには入力欄を最大 16 個置けます。追加した順に表示されます。

| メソッド | 入力欄 | 回答での値 |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | テキスト入力。 | そのテキスト。`fields` に入ります。 |
| `checkbox(name, label, initial: false)` | チェックボックス。 | チェックされているかどうか。`flags` に入ります。 |
| `choice(name, label, options, initial: "")` | 最大 64 個の選択肢を切り替えるボタン。`options` は各選択肢の ID をラベルに対応づけます。`initial`、または最初の選択肢から始まります。 | 選ばれた ID。`fields` に入ります。 |
| `number(name, label, start, end, step: 0.0, initial: none)` | `start` から `end` までのスライダー。`initial`、または `start` から始まり、`step` があるとそこから `step` ごとの位置にだけ止まります。 | その数値。`numbers` に入ります。 |

名前と選択肢の ID は小文字、数字、`_` で 1 から 32 文字です。2 つの入力欄に同じ名前は使えません。テキスト入力は最大 64 行で、1 つのダイアログのテキスト入力は合計 8192 文字までです。複数行の入力欄では、折り返した行も 1 行と数えます (1 行は約 32 文字)。`initial` のテキストが行数に収まらない場合、入力欄は空で表示されます。`fields` を使うと、32 文字のテキスト入力を最大 8 個まで短く書けます。各名前をラベルに対応づけ、ほかの入力欄より前に表示されます。

スライダーの `start` は `end` より小さく、`initial` はその間、`step` はその差以下にします。`end` で止まるのは、`end` までがちょうど整数ステップになる場合だけです。

`paragraph(text)` と `item(stack, description: "", tooltip: true, decorations: true)` は、メッセージの下にテキストとアイテムを合わせて最大 16 個追加します。`stack` は `item_make` が返す値、`description` はその横に表示されるテキスト、`decorations` は個数と耐久値バーです。

仕様の NBT を自分で書くプラグインは `inputs` を使います。これは `kind`（`text`、`checkbox`、`choice`、`number`）、`name`、`label` と、上の引数を同じ名前で持つコンパウンドのリストで、`options` は `{id, label}` のリストです。`body` は `{text}` と `{item, description, tooltip, decorations}` のリストです。`max_length` と `lines` は int、スライダーの値は float、オンかオフかは byte です。`inputs` と `body` が追加される前のサーバーは、どちらかを含む仕様に `bad_argument` を返します。`abi_version` が 1.18 以降のサーバーは、すべて両方に対応しています。

`@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` を定義し、そのパートを `@plugin` に含めます。回答にはオブジェクト、プレイヤー、0 始まりのボタン番号、入力欄の名前ごとの値が含まれます。値はクライアントから届くため、テキストの中身は信頼しないでください。`§` のように、入力欄では打てない文字が含まれることもあります。存在しない選択肢や長すぎるテキストなど、そのダイアログではありえない回答はプラグインに届きません。新しいダイアログは前のものを置き換え、1 回の表示につき回答は最大 1 回です。リロードは古い表示を無効にし、ホット再起動でダイアログは引き継がれません。

次の `/nick` はニックネームを尋ね、プレイヤーの名前の前に表示します：

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

次のフォームは色と数を尋ねます：

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### ポーズ画面のダイアログ {#pause-screen-dialogs}

`pause_dialog_set(dialog)` は、プラグインのダイアログを開くボタンをプレイヤーの Esc の画面に付けます。`dialog_show(player, dialog)` は、ダイアログをその場でプレイヤーに表示します。どちらもデータパックと同じ形のダイアログを NBT で受け取り、`virtual` が必要です。プレイヤーとしてコマンドを実行するなど、ボタンの動作はクライアントが自分で行うため、`@on_dialog` ハンドラーは呼ばれません。

- `pause_dialog_set` は、それ以降に参加するプレイヤーに効きます。誰も参加できないうちに `"server_started"` で呼び出し、ライブリロードで取り消されるため `@on_reload` でも呼び出してください。空を渡しても取り消されます。
- ボタンの文字はダイアログの `external_title` です。`title` はダイアログの上に表示されます。
- バニラが読めないダイアログには、どちらも `bad_argument` を返します。サーバーの起動中は、`pause_dialog_set` は `wrong_phase` を返します。

[Servers サンプル](../../plugins/samples/README.md#servers)は両方を使っています。

## カメラとボーダー {#camera-and-border}

カメラには `world`、`pos`（double 3 個）、任意の `rotation`（ヨーとピッチ、float 2 個）を指定します。同じワールドの送信済みチャンクで、範囲内の場合に有効です。ボーダーには `center`（double 2 個）、`size`（double）、`warning_blocks`、`warning_time`（非負整数、時間は秒）を指定でき、省略時はバニラの既定値を使います。ハンドルが最大のものが優先され、非表示にすると次の表示かゲーム本来の表示に戻ります。実際のボーダーは変わりません。

## 仮想 HUD {#virtual-hud}

ボスバー、サイドバー、チーム、タブリストの項目は、どのディメンションにいても、表示対象のプレイヤーにだけ送信されます。退出するとそのプレイヤーの表示が消え、再読み込みでプラグインのオブジェクトが削除されます。サイドバーやチームメンバーの表示が重なる場合は最大のハンドルが優先され、削除すると次の表示かワールドのスコアボードに戻ります。

テキストは文字列またはテキストコンポーネントです。更新時に変更しないフィールドは省略できますが、スコアボードのモードは変更できません。

- `VIRTUAL_KIND_BOSS_BAR`: `title` は必須です。`progress` は 0 から 1 の浮動小数点数（既定値 1）です。整数の `color`、`overlay`、`flags` は既定値 0 で、範囲はそれぞれ 0～6、0～4、0～7 です。
- `VIRTUAL_KIND_SCOREBOARD`: 既定の `mode: sidebar` は `title` と最大 15 行の `lines` を受け取ります。`mode: team` は `title`、省略可能な `prefix` と `suffix`、整数の `color`（色なしは -1、または 0～15）、および `members` に最大 64 個の重複しない名前（各 40 バイトまで）を受け取ります。 `mode: list` と `mode: below_name` は `title` と、最大 64 個の名前（各 40 バイトまで）を NBT 整数に対応づける複合タグ `scores` を受け取ります。表示枠ごとに最大のハンドルが優先されます。削除すると次のオーバーレイか現在のワールドの目標に戻ります。
- `VIRTUAL_KIND_TAB_LIST` で項目（`mode: entry`）を作成するときは `label` が必須です。`latency`（ミリ秒）と `order` は既定値 0 の非負整数です。 `order` が大きい項目ほど先に並びます。`mode: header_footer` は `header` と `footer` を受け取ります。最大のハンドルが優先され、削除すると次のオーバーレイに戻るか両方が消えます。

`mode: sidebar` では `lines` の代わりに最大15個の `entries` を指定できます。各コンパウンドにはテキストの `label`、NBT int の `score`（負の値も可）、省略可能な `number_format` を指定します。`{mode:"blank"}` は数値を隠し、`{mode:"styled",style:{bold:1b}}` は数値にスタイルを適用し、`{mode:"fixed",text:"Points"}` は数値をテキストに置き換えます。書式を省略すると整数をそのまま表示します。更新で `entries` を指定すると既存の `lines` が置き換わり、逆も同様です。

`mode: team` には `name_tag_visibility`（`always`、`never`、`hideForOtherTeams`、`hideForOwnTeam`）、`collision_rule`（`always`、`never`、`pushOtherTeams`、`pushOwnTeam`）、NBT byte の真偽値 `friendly_fire` と `see_friendly_invisibles`（`0b` または `1b`）も指定できます。既定値は両ルールが `always`、両フラグが `0b` です。設定はその閲覧者だけに送られ、サーバー上の衝突や戦闘には影響しません。

`virtual` 権限があれば、`calcite.boss_bars` で指定したプレイヤーにボスバーを表示できます。タイトルは `BossBar.named` で指定するか、`title` にテキストコンポーネントを設定します。既定ではピンク色で満タンのバーが表示され、目盛りはなく、すべての効果がオフです。

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

更新時に省略したフィールドは元の値を保ちます。`progress` には 0 以上 1 以下の有限値を指定してください。`flags` を指定すると `darken_screen`、`play_music`、`create_fog` がまとめて置き換わります。3 つともオフにするには `some(BarFlags {})` を使います。`virtual_hide` は特定のプレイヤーに対してバーを非表示にし、`virtual_destroy` は全員のバーを削除します。

`calcite.scoreboards` でスコアボードを作成できます。単純な行には `Sidebar.plain`、行ごとにスコアと数値の書式を指定する場合は `SidebarRows.Entries` を使います。プレイヤー名のそばにスコアを表示するには `ScoreView` で `ScoreSlot.PlayerList` または `ScoreSlot.BelowName` を指定します。

チームを作成するには、`var team = TeamView.named("Blue")` でチームを定義し、`team.members = some(["Alex"])` でメンバーを設定します。`VIRTUAL_KIND_SCOREBOARD` と `try team.spec()` を `virtual_create` に渡します。`virtual_show` でプレイヤーにチームを表示します。ネームタグを非表示にするには、`let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` を定義し、ハンドルと `try patch.spec()` を `virtual_update` に渡します。`members` を省略すると Alex はチームに残ります。`members: some(List<String>())` を指定すると仮想チームのメンバーが全員外れます。

`virtual` 権限があれば、`calcite.tab_list` で閲覧者ごとにプレイヤー一覧を設定できます。`VIRTUAL_KIND_TAB_LIST` と `.spec()` を使い、モードごとに別のオブジェクトを作成します。一覧の項目には `TabEntry`、ヘッダーとフッターには `TabHeader`、非表示にするプレイヤーの指定には `HiddenPlayers` を使います。更新時にモードは変更できません。

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

`clear_tab_footer` には `TabHeader` オブジェクトのハンドルを渡します。`header` を省略するとヘッダーは変わりません。消したいフィールドには `some(Tag.String(""))` を指定します。`set_hidden_players` には `HiddenPlayers` オブジェクトのハンドルと、重複のない `calcite.Uuid` 値（`most` と `least`）を最大 64 個渡します。更新のたびにリスト全体が置き換わります。空のリストを渡すと、このオブジェクトだけが非表示にしていたプレイヤーが再び表示されます。 `hidden.spec()` は各 UUID を文字列に変換します。

`mode: hidden_players` の `players` は、重複しないプレイヤー UUID 文字列を最大64個含むリストです。表示中のいずれかのオブジェクトが UUID を非表示にしている間は、対象プレイヤーが再接続しても、その閲覧者の一覧には表示されません。プロフィール、エンティティ、スキンには影響しません。最後の該当オブジェクトを非表示または破棄するか、プラグインを再読み込みすると一覧に戻ります。ホットリスタート後も読み込まれたプラグインによる非表示は維持され、読み込まれなかったプラグインだけが隠していた項目は一覧に戻ります。

## 偽のブロック {#fake-blocks}

偽のブロックのオブジェクトは、1 つのワールドにあるブロック状態の集まりです：

| フィールド | 型 | 内容 |
| --- | --- | --- |
| `world` | String | ワールド。`"overworld"` や `"minecraft:the_nether"` など。作成時に必須。 |
| `blocks` | コンパウンドのリスト | それぞれ `pos`（x、y、z の `IntArray`）と `state`（`Int` のブロック状態 ID）。 |

更新ではどちらかのフィールドだけを渡せ、渡さなかったほうはそのまま残ります。ほかのフィールドは使えず、同じ位置は 1 回しか書けず、状態はサーバーにあるものでなければなりません。1 つのオブジェクトは最大 4096 ブロック、spec は最大 256 KiB で、各プレイヤーはすべてのプラグインのオブジェクトを合わせて最大 65536 個の偽のブロックを見ます。

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

あるプレイヤーに表示された 2 つのオブジェクトが同じ位置を覆う場合、最後に作成されたものが優先されます。それを隠すか破棄すると、もう一方が再び表示され、何も残っていなければ本物のブロックが表示されます。

偽のブロックを見るのはクライアントだけです。サーバーは判断のすべてに本物のブロックを使い続けます：

- 光は本物のブロックから来ます。クライアントは偽のブロックを、送られてきたほかのブロックと同じように照らします。
- クライアントは偽のブロックと衝突しますが、サーバーは衝突しません。空中の偽の床に立つプレイヤーはサーバーから見ると浮いていて、クライアントにしかないブロックの上に立つプレイヤーと同じく、80 tick 後に飛行としてキックされます。クライアントが地面にいると言うのに足元に何もないとき、サーバーはプレイヤーの足元のブロックを送り直し、それには偽の床が表示されます。
- 偽のブロックは本物のブロックのブロックエンティティを隠します：偽のブロックが表示されている間はそのデータが送られず、隠すと再び送られます。偽のチェストや看板にはブロックエンティティがないので、空や白紙で表示されます。

## 偽のエンティティとホログラム {#fake-entities-and-holograms}

偽のエンティティのオブジェクトは、クライアントに送れる種類のエンティティ 1 体です。エンダードラゴンは除きます。ホログラムは、見ている人のほうを向くテキストディスプレイで、そのテキストは行から作られます。

| フィールド | 型 | 内容 |
| --- | --- | --- |
| `world` | String | ワールド。作成時に必須。 |
| `pos` | 3 つの double のリスト | 位置：x、y、z。作成時に必須。 |
| `rotation` | 2 つの float のリスト | ヨーとピッチ（度）。省略時は 0 と 0。 |
| `range` | Int | プレイヤーが水平に何ブロック離れたところから見えるか。1 からその種類自身の範囲までで、既定値もその範囲です。 |
| `type` | String | 偽のエンティティのみ。エンティティの種類。`"zombie"` や `"minecraft:block_display"` など。作成時に必須。 |
| `data` | Int | 偽のエンティティのみ。スポーンパケットのデータ。落下するブロックの状態 ID など。本物の落下するブロックと同じく、各クライアントにはそのクライアントでのその状態の番号で送られます。省略時は 0。 |
| `invisible` | Byte | 偽のエンティティのみ。透明なら 1、そうでなければ 0。 |
| `pose` | String | 偽のエンティティのみ。姿勢を小文字の名前で。`"crouching"` や `"sleeping"` など。 |
| `name` | String | [偽のプレイヤー](#fake-players)のみ。名前で、1～16 文字。偽のプレイヤーには必須。 |
| `skin` | コンパウンド | [偽のプレイヤー](#fake-players)のみ。`player_skin` が返す形のスキン。空のコンパウンドは既定のスキンで、省略時も同じです。 |
| `equipment` | コンパウンド | 偽のエンティティのうち、生き物の種類のみ。手に持つものと身に着けるもの。`item_make` が返す形のスタックをスロットごとに渡します。スロットは`mainhand`、`offhand`、`head`、`chest`、`legs`、`feet`、`body`、`saddle` です。空のコンパウンドはそのスロットを空にします。API 1.65 が必要です。 |
| `look_range` | Int | 偽のエンティティのうち、生き物の種類のみ。何ブロック以内のプレイヤーを見るか。0 から 64 までです。どのプレイヤーからも自分を見ているように見え、それより遠いプレイヤーには `rotation` の向きで見えます。渡さなければ 0 で、誰も見ません。API 1.65 が必要です。 |
| `lines` | リスト | ホログラムのみ。各行は文字列かテキストコンポーネントで、最大 256 行。 |
| `nbt` | コンパウンド | エンティティのセーブデータにある形の値。下の一覧から。 |

`nbt` では、どの種類でも `CustomName`、`CustomNameVisible`、`Silent`、`NoGravity`、`Glowing`、`TicksFrozen` を渡せます。ブロック、アイテム、テキストのディスプレイは、さらにディスプレイのフィールド（`transformation`、`billboard`、`brightness`、`view_range`、`shadow_radius`、`shadow_strength`、`width`、`height`、`glow_color_override`、`interpolation_duration`、`start_interpolation`、`teleport_duration`）と、それぞれ自身のもの（`block_state`、`item` と `item_display`、または `text`、`line_width`、`text_opacity`、`background`、`shadow`、`see_through`、`default_background`、`alignment`）を渡せます。インタラクションは `width`、`height`、`response` を渡せます。値はエンティティ自身の読み込みと同じように読まれるので、読めない値は既定値のままになります。ホログラムのテキストは `nbt` ではなく `lines` から作られます。

更新ではこれらのどのフィールドも渡せ、残りはそのまま保たれます。`nbt` の値は以前に渡したものに追加されます。新しい `type` は、`range` を渡さない限りその種類の範囲を取り、`nbt` の値はどの種類でも持てるものだけを残します。偽のプレイヤーの `name` と `skin`、そして `equipment` と `look_range` も消えます。更新の `equipment` は、渡したスロットだけを変えます。各プレイヤーはすべてのプラグインのオブジェクトを合わせて最大 4096 体の偽のエンティティを見ます。オブジェクトのフィールドは、行とすべての更新の `nbt` の値を含めて最大 256 KiB で、文字列はそれぞれ Modified UTF-8 で最大 65535 バイト、リストと複合タグはホットリスタートが引き継ぐ形で最大 512 階層です。その形では行は 4 階層、`nbt` の値は 2 階層の内側にあります。また、呼び出しの 1048576 個の偽のブロックに対して 1 個と、16 バイトごとにさらに 1 個として数えられます。`pos` と `rotation` の一方または両方だけを渡す更新は 1 個と、表示しているプレイヤー 1 人ごとにさらに 1 個として数えられるので、エンティティを動かすときは他のフィールドを省いてください。1 つのプラグインの偽のエンティティとホログラムは合わせて最大 32 MiB で、それを超える作成や更新は `denied` になります。

更新では `animation` も渡せます。生き物の種類の偽のエンティティが一度だけ行う動作で、`swing_main_hand`、`swing_off_hand`、`hurt` のいずれかです。手の振り方は持っているアイテムのものになり、`hurt` では音は鳴りません。その時点でエンティティが範囲内にあるプレイヤーだけに見え、何も保存されません。単独か、`pos` と `rotation` と一緒に渡します。一緒に渡しても、移動だけの更新と同じ数として数えられます。API 1.65 が必要です。

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

表示されたプレイヤーには、偽のエンティティがそのクライアントの持つチャンクの中にあり、水平距離がその範囲と視界距離の小さいほう以内になったときに送られます。本物のエンティティと同じです。その外に出ると取り除かれ、戻ってくると再び送られます。移動や値の変更はそのまま送られ、種類、ワールド、名前、スキンが変わると取り除かれてから再び送られます。

偽のエンティティを見るのはクライアントだけです。ひとりでに動いたり、落ちたり、音を立てたりはしません。そのネットワーク ID は負の値なので、本物のエンティティの ID を取ったり共有したりすることはありません。プラグインの生のパケットが、あるクライアントで偽のエンティティの ID を持つ本物のエンティティをスポーンさせた場合、そのクライアントでは偽のほうが別の ID に移されます。

`virtual_interact` を購読すると、自分のプラグインがプレイヤーに表示した偽のエンティティへの攻撃や使用を受け取れます。イベントにはプレイヤー、仮想オブジェクトのハンドル、アクションが含まれます。使用の場合は、使った手、エンティティからの相対的なヒット位置、スニークキーを押していたかどうかも含まれます。この3つの値はクライアントから送られます。バニラの処理は行われず、プラグインの再読み込みで取り除かれた偽のエンティティへのクリックは無視されます。

## 偽のプレイヤー {#fake-players}

種類が `player` の偽のエンティティは、店主などに使える偽のプレイヤーです。API 1.65 が必要です。古いサーバーでは `bad_argument` になります。

`calcite.kit.FakeEntity` で指定を組み立てられます。更新では空のものから始め、変えるものだけを渡します。

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

クリックも含めて、ほかの偽のエンティティと同じように動作します。タブリストには表示されず、サーバーはプレイヤーとして数えません。ただし、チャットの入力候補には名前が出ます。

頭の上のテキストは `CustomName` ではなく `name` です。色を付けたり、隠したり、前後に文字を足したりするには、その名前を `members` に入れた[チーム](#virtual-hud)を作成し、同じプレイヤーに表示します。本物のプレイヤーと同じ名前の偽のプレイヤーは同じチームに入るので、一方に付けた接頭辞や色はもう一方にも表示されます。

クライアントは Mojang が署名したスキンしか表示しないので、`signature` も渡してください。ないと既定のスキンが表示されます。

## 一度だけ表示する {#showing-something-once}

次の呼び出しは、特定のプレイヤーに見えるものだけを変えます。後で隠したり破棄したりするものは残りません。ワールドもエンティティも、ほかのプレイヤーの見え方もそのままです。これらにも `virtual` 権限が必要です。

| 呼び出し | 表示するもの | 残る期間 |
| --- | --- | --- |
| `player_show_blocks` | 最大 4096 個の別のブロック。 | クライアントにそのブロックが再び送られるまで。 |
| `player_show_block_entity` | 看板の文字など、ブロックエンティティの別のデータ。 | その位置に別のデータや別のブロックが送られるか、プレイヤーがそれを壊すまで。 |
| `player_show_destroy_progress` | ブロックのひび。 | 消すか、20 秒が過ぎるまで。 |
| `player_show_equipment` | プレイヤー、Mob、防具立ての別の装備。 | スロットの実際の中身が変わるか、クライアントがエンティティを見失うまで。 |
| `player_show_effect` | 生物エンティティのステータス効果。 | 消えた状態を表示するまで。 |
| `player_show_entity_event` | トーテムの使用など、エンティティのイベント。 | 再生が終わるまで。 |

サーバーは表示したものを記録しません。ブロックが送り直されるのは、それが変わったとき、チャンクが送り直されたとき、プレイヤーが使ったときです。実際には何もないのにプレイヤーがその上に立ったときも送り直されるので、こうして表示した床は足元から消えます。実際には何もない場所に表示したブロックは、壊してもクライアントが元に戻すので消えません。残しておきたいものには、[偽のブロック](#fake-blocks)か[偽のエンティティ](#fake-entities-and-holograms)を使います。

`calcite.illusions` は呼び出しに渡すデータを組み立て、表示を元に戻します。次の例では、`viewer` だけに見えるブロックでボスの武器が壊れ、`mend` を呼ぶと実際の状態に戻ります。

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

クライアントが持っていないものは、エラーにならずに省かれます。送られていないチャンクのブロックや、遠すぎるエンティティ、[隠されている](players.md#hiding-players-and-entities)エンティティがそうです。ほかにも次の点に注意してください。

- プレイヤー自身に付いているように表示した効果は、本人のクライアントで働きます。浮遊なら体が浮き、サーバーは飛行としてキックします。
- クライアントが自分から効果を終わらせることはありません。`hide_effect` は消えた状態を、`restore_effect` はプレイヤーに実際に付いている効果を表示します。
- ひびは、それを付けたエンティティのものとして、一度にひとつのブロックにだけ表示されます。誰も付けていないひびには、エンティティの代わりに 0 未満の数を渡します。その数はすべてのプラグインで共有されます。
- live インスタンスが使えるのは最初の三つの呼び出しで、ひびには数を渡します。残りはリージョン内のエンティティを探すため、そこでは `unsupported` で失敗します。

## リロードと再起動 {#reloads-and-restarts}

リロードでは、新しいバージョンの読み込みが終わると古いバージョンのオブジェクトがすべてのプレイヤーから取り除かれ、古いハンドルはそれ以降無効になります。リロードが失敗した場合、古いバージョンは自分のオブジェクトを持ち続けます。プラグインをアンロードするか、フォールトの後に無効にすると、そのオブジェクトは取り除かれます。

ホットリスタートは、ダイアログ以外のすべてのオブジェクトとそのハンドル、それを見ているプレイヤーを引き継ぎます。プレイ中のまま残ったプレイヤーは見ていたものを見続け、構成をもう一度通ったプレイヤーには偽のブロックが入ったチャンクが送られます。偽のエンティティは、プレイヤーが引き継がれるときに取り除かれてから再び送られます。新しいプロセスでプラグインが読み込まれなかった場合、そのオブジェクトは取り除かれ、本物のブロックが送り直されます。引き継ぐものが 128 MiB の合計などの上限を超える場合は、収まらないオブジェクトが作られた順に同じように取り除かれます。

退出したプレイヤーは、再参加したときに何も見えません。オブジェクトをもう一度表示してください。

背後にブロックのないコンテナ画面は、[インベントリ](inventories.md)の `inventory_open_virtual` です。[プレイヤー](players.md)の `player_set_prefix` と `player_set_suffix` も `virtual` 権限を使います。

リファレンス（英語）：[仮想オブジェクト](../../../../../docs/plugins/api/virtual.md)。
