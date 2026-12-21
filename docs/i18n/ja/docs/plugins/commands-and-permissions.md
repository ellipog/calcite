---
title: コマンドとパーミッション
description: @command によるコマンドの登録、引数の読み取り、応答、パーミッションノードによる制限。
---

# コマンドとパーミッション

プラグインは読み込み中にコマンドを登録します。ホストはそれをバニラの Brigadier ツリーに統合するため、クライアントはバニラのコマンドと同じように引数を補完し、確認します。コマンドはパーミッションノードを要求できます：ノードを持たないプレイヤーにはそのコマンドが送られず、実行もできません。プラグインはノードも読み込み時に登録し、それぞれに既定で誰が持つかを指定します。

## 例 {#example}

`/ping` はプレイヤーのレイテンシを表示します。誰でも自分のレイテンシを確認でき、レベル 2 以上の OP は誰のものでも確認できます。コンソールと RCON もプレイヤーを指定して実行できます。

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

プラグインは `plugin.toml` で `commands` 権限を要求します。この権限は要求すれば付与されます。

## @command によるコマンド {#commands-with-command}

`@command("name")` は関数に付け、プラグインの読み込み時にその関数を `/name` として登録します。パラメーターで実行のされ方が決まります：

- 最初のパラメーターはコンテキストです。`ctx: RegionCtx` の場合、プレイヤーだけが実行でき、そのプレイヤーがいるリージョンで実行されます。`ctx: GlobalCtx` の場合はグローバルインスタンスで実行され、プレイヤーに加えてコンソールと RCON も実行できます。
- 次の省略可能な `src: Source` は、誰が実行したかを表します：`Source.Player(p)`、`Source.Console`、`Source.Rcon`。プレイヤーが実行した場合、`src.player()` でそのプレイヤーが得られます。
- 残りのパラメーターはコマンドの引数で、順番どおりです。型が省略可能（`Player?`）な引数や既定値を持つ引数は省略でき、その後に続く引数もすべて省略可能でなければなりません。
- `requires: "node"` は必要なパーミッションノードを指定し、`aliases: "a, b"` は同じコマンドを別の名前でも登録します。

関数は何も返さないか、`Text` を返します。`Text` は送信者に応答として表示されます。関数は `Text` で失敗でき、送信者にはそれが赤字で表示されます。関数内でホストの呼び出しが失敗し、`try` でそのまま返された場合は、ステータス名とともに「the server refused it」と表示されます。

各コマンドは `/<plugin>:<name>` で使えます。バニラにも Calcite にもその名前がなく、プラグイン ID 順で先のプラグインがその名前を取っていなければ、`/<name>` でも使えます。

## 引数 {#arguments}

各パラメーターの型によって Brigadier のパーサーが決まるため、クライアントは引数を送る前に確認します：

| 型 | パーサー | 読み取るもの |
| --- | --- | --- |
| `bool` | `bool` | `true` または `false` |
| `i32`、`i64` | `integer`、`long` | 整数 |
| `f32`、`f64` | `float`、`double` | 数値 |
| `String` | `word` | 1 語 |
| `Phrase` | `quoted_string` | 1 語、または引用符で囲んだフレーズ |
| `Greedy` | `greedy_string` | 行の残り全体 |
| `Player` | `entity`、プレイヤー 1 人 | プレイヤー名またはセレクター。プラグインにはプレイヤーのハンドルとして渡されます。どのプレイヤーにも一致しない場合は、バニラのコマンドと同じように失敗します |
| `BlockPos`、`Vec3` | `block_pos`、`vec3` | 座標。相対座標は送信者を基準に解決されます |
| `Uuid` | `uuid` | UUID |
| `Argument` を実装した型 | `word`、`quoted_string`、`greedy_string` のいずれか | プラグインが解析するテキスト。候補はプラグインが提示します |

プラグイン独自の型は `Argument` を実装します：`READS`（`"word"`、`"phrase"`、`"greedy"` のいずれか）、値を返すか、テキストが値にならない理由を返す `parse_arg(raw)`、プレイヤーがここまで入力した内容に対する補完候補を返す `suggest_arg(partial)` です。クライアントはプレイヤーの入力に合わせてサーバーに補完候補を問い合わせ、そのときプラグインのコマンドは実行されずに、その問い合わせとともに呼び出されます。

引数を読み取るコードは `@command` が生成します。Homes サンプルのように、各プレイヤー自身のホームを候補に出すためにコマンドを自分で登録するプラグインは、次の SDK ヘルパーで引数を読み取ります：

| ヘルパー | 動作 |
| --- | --- |
| `CommandInput.read(data)` | コマンド呼び出しの入力を読み取ります：`command`（登録時の名前）、`sender`（`Source`）、名前ごとの `args`、補完要求の引数と入力途中のテキストである `suggest`。 |
| `arg_text(cmd, name)` | `String` の引数、またはプラグイン独自の引数の生のテキスト。 |
| `arg_value<T>(cmd, name)` | `i32`、`BlockPos`、`Greedy` などの `T` として読み取った引数。 |
| `arg_player(cmd, name)` | `Player` の引数。 |
| `arg_parsed<T>(cmd, name)` | `T.parse_arg` で読み取ったプラグイン独自の引数。 |
| `need(value, name)` | 値。必須の引数がない場合は「missing argument」という失敗。 |
| `reply(ctx, text, failure)` | 送信者に `text` を送ります。`failure` が true の場合は赤字です。 |
| `suggest(ctx, options)` | 補完要求に応答します。先頭の 256 個の候補が送られます。 |
| `command_spec(path, args, optional_from, permission, scope)` | `command_register` が受け取る仕様を組み立てます。各引数は `arg_spec` で組み立てます。 |

`arg_` で始まるヘルパーは、指定されなかった引数には `none` を返し、その型として読み取れない引数には `Text` で失敗します。

## パーミッションノード {#permission-nodes}

`@permission("node")` は空の構造体に付け、読み込み時にノードを登録します。構造体には `node()` と、`permission_check` を呼び出す `check(ctx, player)` が追加されます。ノードは 1 から 128 バイトの小文字の英字、数字、`_`、`-` からなり、`homes.use` や `homes.admin.reload` のようにドットで区切った部分で構成されます。

既定で誰がノードを持つかは `PermissionDefault` で決まります：

| `@permission` | `PermissionDefault` | 持つ人 |
| --- | --- | --- |
| `default: Access.Everyone`（既定値） | `everyone` | すべてのプレイヤー。 |
| `default: Access.Op, level: n` | `op_level_1` から `op_level_4` | レベル `n` 以上の OP。`level` は指定しなければ 1 です。 |
| `default: Access.Nobody` | `nobody` | パーミッションプロバイダーが付与するまで、誰も持ちません。 |

パーミッションプロバイダーを取得したプラグインは、どのプレイヤーにもどのノードでも許可または拒否できます。判断がない場合は既定値が適用されます。[プロバイダー](providers.md)を参照してください。どのプラグインも登録していないノードは、レベル 4 の OP だけが持ちます。

`requires` を持つコマンドは、ノードを持たない各プレイヤーに送るツリーから除かれ、そのプレイヤーは実行できません。プレイヤーが使えるものが変わったとき（ノードが登録された、プラグインが読み込まれたかアンロードされた、パーミッションプロバイダーが `permission_invalidate` でそう伝えた、またはプレイヤーの OP レベルが変わったとき）、サーバーはそのプレイヤーに新しいツリーを送ります。コンソールと RCON は、ノードに関係なくすべてのグローバルコマンドを実行でき、リージョンのコマンドは実行できません。

応答はそのティックの残りの間、各リージョンでキャッシュされるため、同じプレイヤーについて同じノードを再度確認するのは軽い処理です。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `command_register(spec)` | NBT の仕様からコマンドを登録します：リテラルのパス、パーサー付きの引数、最初の省略可能な引数、パーミッションノード、スコープ。コマンドのハンドルを返します。`@command` がこれを呼び出します。グローバルインスタンスで、読み込みフェーズのみ。`commands` が必要です。 | 読み取れない仕様は `bad_layout` で、理由はサーバーログに出ます：9 語以上のパス、1 から 64 文字の小文字の英字、数字、`_`、`-`、`.` でない語、17 個以上の引数、同じ名前の 2 つの引数、プラグインのコマンドが使えないパーサー。プラグインがすでに登録したパス、または同じ位置にある同じ名前のリテラルと引数は `conflict`。`.` を含むプラグイン ID は、コマンドの接頭辞にできないため `bad_argument`。読み込み後は `wrong_phase`。 |
| `command_reply(text, failure)` | 現在のコマンドを実行した相手に応答します。`failure` が true の場合は赤字です。`text` は NBT のテキストコンポーネントです。応答は呼び出しが戻ったときに順番に送られ、呼び出しが失敗した場合は破棄されます。リージョンまたはグローバルインスタンス。 | `text` がテキストコンポーネントでないか 1 MiB を超える場合は `bad_argument`。呼び出しのキューに入った変更が 8 MiB を超えると `budget_exceeded`。 |
| `command_run_console(line)` | `/` なしのコマンドをキューに入れ、バリアでコンソールとして実行します。失敗した呼び出しのコマンドは破棄されます。グローバルインスタンス。サーバー管理者だけが付与する `console` が必要です。 | 空行または改行を含む場合は `bad_argument`。呼び出しの効果予算を使い切った場合は `budget_exceeded`。 |
| `permission_register(node, granted_to)` | ノードをその `PermissionDefault` とともに登録します。再度登録すると既定値が変わります。`@permission` がこれを呼び出します。グローバルインスタンスで、読み込みフェーズのみ。 | 無効なノード、または 5 を超える既定値は `bad_argument`。ほかのプラグインが登録したノードは `conflict`。読み込み後は `wrong_phase`。 |
| `permission_check(player, node)` | プレイヤーがノードを持つかどうか：持つなら 1、持たないなら 0。パーミッションプロバイダーが取得されていればそれに問い合わせ、なければ既定値とプレイヤーの OP レベルで判断します。リージョン、グローバルインスタンス、net。 | プレイヤーのものでないハンドルは `bad_handle`。サーバーが知らないプレイヤーは `stale_handle`。パーミッションプロバイダー自身のチェック内では `denied`。 |

読み込み時に `permission_register_namespace("homes.warp", granted_to)` を呼ぶと、後で作る `homes.warp.spawn` などのワープ用ノードに既定値を設定できます。接頭辞には自分のプラグイン ID またはその配下のドット区切りのノードを使います。接頭辞そのものは付与されません。プロバイダーの明示的な回答、完全一致の登録、最長一致の名前空間の順に優先されます。

リファレンス（英語）：[コマンド](../../../../../docs/plugins/api/command.md)、[パーミッション](../../../../../docs/plugins/api/permission.md)。
