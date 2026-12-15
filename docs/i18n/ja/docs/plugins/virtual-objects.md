---
title: 仮想オブジェクト
description: ホログラム、ボスバー、偽のブロックなど、パケットの中だけに存在し、プラグインが選んだプレイヤーに表示されるオブジェクト。
---

# 仮想オブジェクト

仮想オブジェクトは、一部のプレイヤーに送られるパケットの中だけに存在します：本物の代わりに表示されるブロック、エンティティ、浮かぶテキスト、ボスバーなどです。サーバーはそのためのブロックやエンティティを保持せず、表示されたプレイヤーだけがそれを見ます。

偽のブロックは動作します。ほかの種類はまだ作られておらず、`virtual_create` はそれらに `unsupported` を返します。どれが動作するかは[種類](#kinds)の表にあります。どれかを使う前に `has_feature(FEATURE_VIRTUAL)` で確認してください。

## 呼び出し {#calls}

オブジェクトは非表示の状態で作成され、プレイヤーに 1 人ずつ表示し、全員に対して一度に破棄します。呼び出しには `virtual` 権限が必要です。この権限は要求すれば付与されます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `virtual_create(kind, spec)` | NBT コンパウンドから `VIRTUAL_KIND_*` の種類のオブジェクトを作成します。まだ誰にも表示されません。リージョンまたはグローバルインスタンス。 | 作られていない種類なら `unsupported`、`spec` をデコードできなければ `bad_layout`、種類の規則に反すれば `bad_argument`、プラグインのオブジェクトが 4096 個を超えると `denied`。 |
| `virtual_update(object, spec)` | `spec` にあるフィールドを変更し、オブジェクトを見ているプレイヤーに再送信します。リージョンまたはグローバルインスタンス。 | `bad_layout`、`bad_argument`、プレイヤーの上限を超えると `denied`。 |
| `virtual_show(object, player)` | 呼び出し元のリージョンにいるプレイヤーにオブジェクトを表示します。もう一度表示しても何も起きません。 | プレイヤーが退出していれば `stale_handle`、その上限を超えると `denied`。 |
| `virtual_hide(object, player)` | 呼び出し元のリージョンにいるプレイヤーからオブジェクトを隠します。もう一度隠しても何も起きません。 | プレイヤーが退出していれば `stale_handle`。 |
| `virtual_destroy(object)` | オブジェクトを見ているすべてのプレイヤーからオブジェクトを取り除きます。リージョンまたはグローバルインスタンス。 | |

どの呼び出しも、そのプラグインのオブジェクトではないハンドルには `bad_handle`、すでに破棄されたものには `stale_handle` で失敗します。

1 回のプラグイン呼び出し（ハンドラー、タスク、コマンド）でオブジェクトに加えられる変更は最大 16384 個で、変更が関わる偽のブロックは合計で最大 1048576 個です。spec のブロックは 1 回数え、オブジェクトの表示、非表示、変更、破棄でプレイヤーに送るたびにもう 1 回数えます。どちらかを超える変更は `denied` で失敗します。ただし、1 回の呼び出しの最初の変更は関わるブロック数にかかわらず実行されるので、多くのプレイヤーに表示されたオブジェクトもいつでも変更や破棄ができます。

まだホストにないもの：`inventory_open_virtual`。これは `unsupported` を返します。

呼び出しの変更はその呼び出しが戻った時点で有効になり、プレイヤーにはその tick の終わりに送られます。同じ呼び出しの中の後続の呼び出しはすでにその変更を見るので、1 つのコマンドの中でオブジェクトを作成し、表示し、破棄できます。呼び出しがフォールトした場合、その変更はどれも残りません。

## 種類 {#kinds}

| 種類 | 内容 | 動作 |
| --- | --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | 本物の代わりに表示されるブロック。 | はい |
| `VIRTUAL_KIND_FAKE_ENTITY` | エンティティ。ディスプレイエンティティを含みます。 | いいえ |
| `VIRTUAL_KIND_HOLOGRAM` | ある位置に浮かぶ数行のテキスト。 | いいえ |
| `VIRTUAL_KIND_BOSS_BAR` | ボスバー。 | いいえ |
| `VIRTUAL_KIND_SCOREBOARD` | サイドバー、名前の下、またはリストの目的。 | いいえ |
| `VIRTUAL_KIND_TAB_LIST` | タブリストのヘッダー、フッター、項目。 | いいえ |
| `VIRTUAL_KIND_DIALOG` | ダイアログ画面。 | いいえ |
| `VIRTUAL_KIND_CAMERA` | プレイヤーが見るカメラの位置。 | いいえ |
| `VIRTUAL_KIND_WORLD_BORDER` | そのプレイヤーだけが見るワールドボーダー。 | いいえ |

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

## リロードと再起動 {#reloads-and-restarts}

リロードでは、新しいバージョンの読み込みが終わると古いバージョンのオブジェクトがすべてのプレイヤーから取り除かれ、古いハンドルはそれ以降無効になります。リロードが失敗した場合、古いバージョンは自分のオブジェクトを持ち続けます。プラグインをアンロードするか、フォールトの後に無効にすると、そのオブジェクトは取り除かれます。

ホットリスタートは、すべてのオブジェクトとそのハンドル、それを見ているプレイヤーを引き継ぎます。プレイ中のまま残ったプレイヤーは見ていたものを見続け、構成をもう一度通ったプレイヤーには偽のブロックが入ったチャンクが送られます。新しいプロセスでプラグインが読み込まれなかった場合、そのオブジェクトは取り除かれ、本物のブロックが送り直されます。

退出したプレイヤーは、再参加したときに何も見えません。オブジェクトをもう一度表示してください。

背後にブロックのないコンテナ画面は、[インベントリ](inventories.md)の `inventory_open_virtual` です。[プレイヤー](players.md)の `player_set_prefix` も `virtual` 権限を使います。

リファレンス（英語）：[仮想オブジェクト](../../../../../docs/plugins/api/virtual.md)。
