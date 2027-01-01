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

- 最初のパラメーターはコンテキストです。`ctx: RegionCtx` の場合、プレイヤーだけが実行でき、そのプレイヤーがいるリージョンで実行されます。`ctx: GlobalCtx` の場合はグローバルインスタンスで実行され、プレイヤーに加えてコンソールと RCON も実行できます。`ctx: ServerCtx` の場合は `whole_world` を持つプラグインでサーバースコープで実行され、プレイヤー、コンソール、RCON のいずれも実行できます。
- 次の省略可能な `src: Source` は、誰が実行したかを表します：`Source.Player(p)`、`Source.Console`、`Source.Rcon`。プレイヤーが実行した場合、`src.player()` でそのプレイヤーが得られます。
- 残りのパラメーターはコマンドの引数で、順番どおりです。型が省略可能（`Player?`）な引数や既定値を持つ引数は省略でき、その後に続く引数もすべて省略可能でなければなりません。
- `requires: "node"` は必要なパーミッションノードを指定し、`aliases: "a, b"` は同じコマンドを別の名前でも登録します。
- 名前や別名には最大 8 語を使えます。`@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` は 3 つのパスを登録します。どのパスでも同じハンドラー、引数、補完、権限が使われます。`/help trip show` が説明を表示するのは、送信者がそのコマンドを実行できる場合だけです。
- ビルド時に `@command` が、コマンドの登録時にホストがヘルプの内容を検査します。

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
| `CommandInput.read(data)` | コマンド呼び出しの入力を読み取ります：`command`（登録時の名前）、`label`（`shop:balance` のような、入力されたままの名前）、`path`（パスのすべての語）、`sender`（`Source`）、名前ごとの `args`、補完要求の引数と入力途中のテキストである `suggest`。 |
| `arg_text(cmd, name)` | `String` の引数、またはプラグイン独自の引数の生のテキスト。 |
| `arg_value<T>(cmd, name)` | `i32`、`BlockPos`、`Greedy` などの `T` として読み取った引数。 |
| `arg_player(cmd, name)` | `Player` の引数。 |
| `arg_parsed<T>(cmd, name)` | `T.parse_arg` で読み取ったプラグイン独自の引数。 |
| `need(value, name)` | 値。必須の引数がない場合は「missing argument」という失敗。 |
| `reply(ctx, text, failure)` | 送信者に `text` を送ります。`failure` が true の場合は赤字です。 |
| `suggest(ctx, options)` | 補完要求に応答します。先頭の 1000 個の候補が送られ、引数全体を置き換えます。`greedy` の引数の後ろの単語を補完するには、`options` と、その単語より前の UTF-16 単位の数 `from` を持つコンパウンドを出力に設定します。そこでは、候補をコンパウンドにすることもできます。中身は `text`、テキストコンポーネントの `tooltip`、並べ替えに使う `number` です。 |
| `command_spec(path, args, optional_from, permission, scope, replace)` | `command_register` が受け取る仕様を組み立てます。`replace` は省略可能で、true にすると下の仕様キーと同様にバニラの `/<name>` を取ります。各引数は `arg_spec` で組み立てます。 |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | `command_register` が受け取る仕様を組み立てます。`replace` は省略可能で、true にすると下の仕様キーと同様にバニラの `/<name>` を取ります。各引数は `arg_spec` で組み立てます。 |

`arg_` で始まるヘルパーは、指定されなかった引数には `none` を返し、その型として読み取れない引数には `Text` で失敗します。

### パーサーの指定 {#choosing-a-parser}

`@command` の `parsers` で、引数名ごとにパーサーを指定できます。`name=parser` の組をカンマで区切ります。各引数の指定は 1 回までで、型は下の表に合わせます。コマンドの別名でも同じパーサーを使います。

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

`/measure 1.25s 2..4 1..2 eyes` を実行すると `25 ticks true true eyes` と返ります。別名で `/sample 0 4 ..1.125` と入力すると、最後の引数には既定値の `feet` が使われます。

| 型 | パーサー | 入力と結果 |
| --- | --- | --- |
| `i32` | `time` | `t` または単位なしでティック、`s` で秒（20 ティック）、`d` で日（24000 ティック）を指定します。 |
| `IntRange` | `int_range` | 両端を含む整数の範囲です。各端点の型は `i32?` です。 |
| `DoubleRange` | `float_range` | 両端を含む小数の範囲です。各端点の型は `f64?` です。 |
| `String` | `entity_anchor` | `feet`、`eyes` |
| `String` | `heightmap` | `world_surface`、`ocean_floor`、`motion_blocking`、`motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`、`left_right`、`front_back` |
| `String` | `template_rotation` | `none`、`clockwise_90`、`180`、`counterclockwise_90` |
| `String` | `objective_criteria` | `dummy` などの判定基準や `minecraft.mined:minecraft.stone` などの有効な統計項目を指定します。 |
| `i32` | `team_color` | 色名を ID 0 から 15 の順に示します（`black`、`dark_blue`、`dark_green`、`dark_aqua`、`dark_red`、`dark_purple`、`gold`、`gray`、`dark_gray`、`blue`、`green`、`aqua`、`red`、`light_purple`、`yellow`、`white`） |
| `i32` | `scoreboard_slot` | `list` は 0、`sidebar` は 1、`below_name` は 2 です。`sidebar.team.<color>` では色の ID に 3 を足します。`sidebar.team.gold` は 9 です。 |

`CommandInput.args` では `i32` と `String` はそれぞれ `Tag.Int` と `Tag.String` です。範囲は `Tag.Compound` で、`min` と `max` の型は整数なら `Tag.Int`、小数なら `Tag.Double` です。値を 1 つだけ指定すると両端がその値になります。`2..` は上限、`..4` は下限を省略します。省略した端点は `none` になります。両端を省略した範囲や上下限が逆の範囲は使えません。

### 仕様 {#the-spec}

数値の範囲など、引数の条件を細かく指定するには NBT コンパウンドを使います。

| キー | 内容 |
| --- | --- |
| `path` | コマンドのリテラルの語のリスト。1 から 8 個。最初の語は `/` で始めることができ、その場合は `//set` のようなコマンドになります。 |
| `args` | 引数のリスト。最大 16 個。 |
| `optional_from` | 省略できる最初の引数のインデックス。省略できる引数がなければ引数の数。 |
| `permission` | 必要なノード、または空の文字列。 |
| `scope` | プレイヤーだけがそのリージョンで実行するなら `"region"`、グローバルインスタンスで実行し、コンソールと RCON も実行できるようにするなら `"global"`、同じことをプラグインの [live インスタンス](live-instance.md#the-calls-it-gets)で行うなら `"live"`。 |
| `replace` | `whole_world` を持つプラグイン用の bool。Bukkit プラグインのコマンドと同じく、バニラにその名前があっても `/<name>` を使います。そのときバニラのコマンドは `/minecraft:<name>` になり、関数からは以前のまま使えます。|
| `replace_calcite` | `/health` のような Calcite 自身の名前に対する同じ設定。そのとき Calcite のコマンドは `/calcite:<name>` になり、ログに一度だけ記録されます。 |
| `blocks` | bool。コマンドブロックとコマンドブロック付きトロッコもこのコマンドを実行できます。スコープは `"global"` である必要があります。どれが実行したかは `CommandInput.block` でわかり、`sender` は `Source.Console` です。ゲームのコマンドと同じ名前の場合、コマンドブロックもその名前でプラグインのコマンドを実行し、ゲームのものは `minecraft:` を付けて実行します。`blocks` がなければ、そこでの名前はゲームのもののままです。`block.name` は表示される名前です。付けられた名前、なければ `@`、`execute as` で実行された場合はそのエンティティの名前になります。 |
| `alias` | bool。この名前はコマンドの別名です。ほかのプラグインにその名前のコマンドがあれば、順番に関係なく `/<name>` はそちらのものになります。 |
| `qualified_only` | bool。コマンドは `/<plugin>:<name>` だけになります。`/<name>` は同じ名前のほかのコマンドのままで、なければ不明なコマンドになります。`replace` も指定すると、同じ名前のバニラのコマンドは `/minecraft:<name>` だけになります。 |
| `namespace` | `shop` のような、プラグインの[データフォルダー](data-and-config.md)の名前（小文字）。コマンドは `/<plugin>:<name>` の代わりに `/shop:<name>` になります。`path` が同じでも `namespace` が違えば別のコマンドで、最初のものが短い名前を使います。`data_folder` の権限が必要です。 `whole_world` があれば、ほかの単語も使えます。ただし `minecraft`、`calcite`、ほかのプラグインの ID やフォルダー名は使えません。 |
| `help` | `/help` に表示する任意のプレーンテキスト。最大 8 行、UTF-8 で 2048 バイトまでです。C0 と C1 の制御文字のうち、使えるのは改行文字 LF だけです。タブ、DEL、色コードの先頭に使うセクション記号（`U+00A7`）は使えません。 |

コマンドの呼び出しが `COMMAND_ANSWER_UNKNOWN` を返すと、送信者にはそのコマンドがないことになり、未知のコマンドに対するサーバー自身の返答が届きます。

各引数には `name` と `parser`、省略可能な `props` があり、`suggest: "ask_server"` を付けるとプラグインが補完候補を提示します。パーサーはバニラのものです：`angle`、`block_pos`、`block_state`、`bool`、`column_pos`、`component`、`dimension`、`double`、`entity`、`entity_anchor`、`float`、`float_range`、`game_profile`、`gamemode`、`greedy_string`、`heightmap`、`hex_color`、`int_range`、`integer`、`item_stack`、`long`、`message`、`nbt_compound_tag`、`nbt_tag`、`objective`、`objective_criteria`、`pattern`、`quoted_string`、`resource`、`resource_location`、`rotation`、`scoreboard_slot`、`swizzle`、`team`、`team_color`、`template_mirror`、`template_rotation`、`time`、`uuid`、`vec2`、`vec3`、`word`。

`props` はパーサーによって異なります：

- `integer`、`long`、`float`、`double` は、パーサー自身の型の `min` と `max` を受け取ります。どちらも有限で、`min` は `max` 以下でなければなりません。範囲外の数値は、送信前にクライアントが拒否します。
- `time` はティックに換算して最も近い整数に丸め、ちょうど中間なら大きい方を選びます。その後、`props` の符号付き `i32` の下限 `min` と上限 `max` を両端を含めてチェックします。どちらも `-2147483648..2147483647` に収めます。既定の範囲は `0..2147483647` です。−20 から 200 ティックまで受け付けるには、`calcite.kit` から `time_arg` をインポートし、`[time_arg("delay", -20, some(200))]` を `command_spec` の `args` に渡します。
- `entity` は、バイトの `single`（一致は 1 つだけ）と `players`（プレイヤーのみ）を受け取ります。
- `resource` は、ID が属していなければならないレジストリ `registry` を受け取ります。
- `pattern` はクライアントとサーバーで `props.pattern` を検証します。省略可能な `props.error` には UTF-8 で最大 256 バイトのマークアップ付きテキストを指定できます。SDK の `pattern_arg(name, pattern, error, ask_server)` は `Text` または `none` を受け取り、既定では補完候補を要求しません。クライアントとサーバーが `props.error` を表示するのは、引数の先頭で何も一致しないときです。`vault:main!` のように最初の部分だけが一致した場合は、空白がないことを示す Minecraft 自体のメッセージを表示します。一致した文字列は `arg_text` で読み取り、`arg_parsed<T>` で変換できます。入力途中の文字列を解析する前に、補完要求に応答してください。

  パターンと一致する最長の文字列はそれぞれ ASCII 128 文字までです。英字、数字、`_`、`-`、`:`、`/`、`#` を使えます。文字クラス `[...]` 内では `.` と、`a-z`、`A-Z`、`0-9` のいずれかに収まる昇順の範囲も使えます。ハイフン自体を指定するときはクラスの末尾に置きます。文字やクラスの繰り返しは `{n}` または `{min,max}` で指定します。回数は先頭にゼロのない正の十進整数で、`min` は `max` 以下です。回数が可変の場合、直後の文字やクラスと一致する文字が重なってはいけません。たとえば `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` は `vault:main/blue-2.0` に一致します。

次の部品は、個数が 1 から 64 の `/kit give <player> <count>` を登録します：

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

その後、Homes サンプルと同じように、部品の `part_call` が呼び出しを処理します。`CommandInput.read` の `path` にはパスのすべての語が入るので、最初の語が同じコマンドも区別できます。`command` は最初の語だけです。古いサーバーは最初の語しか送らないため、`path` も 1 語になります。その場合は、呼び出しの `target` を `command_register` が返したハンドルと比べてください。

パス `["/set"]` または `@command("/set")` で登録したコマンドは、チャットでは `//set`、プラグイン ID を付けると `/<plugin>:/set` になります。コンソールと RCON は行の先頭の `/` を 1 つ取り除くので、そこでも `//set` と入力します。関数ファイルの行は `/` で始められないので、`<plugin>:/set` と書いてください。`command_run_console` は渡された行をそのまま使うので、そこでは `/set` と書きます。古いサーバーはこのような名前を `bad_layout` で拒否します。

### 引数を 1 つだけ調べる {#one-argument-by-itself}

`whole_world` を持ち、コマンドを自分のコードで読むプラグインは、引数 1 つをサーバーに調べさせることができます。コマンドを `greedy_string` で登録し、行の各部分を `argument_look` に尋ねます。サーバーは自身のコマンドの読み取りと補完で答えるので、セレクター、ブロック、アイテムはバニラと同じように読まれ、エラーも同じです。次のコードは、セレクターが指すプレイヤーを見つけます：

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

質問は NBT コンパウンドです：

| キー | 内容 |
| --- | --- |
| `do` | `read`、`suggest`、`find`、`test` のいずれか。 |
| `type` | 引数の種類。`entity` や `block_predicate` など、`score_holder` を除くバニラのすべての種類。Brigadier の文字列は `word`、`quoted_string`、`greedy_string` です。 |
| `props` | 種類ごとの設定。仕様と同じです。`vec3` と `vec2` は byte の `center` も受け取り、0 にすると整数をそのまま使い、ブロックの中央に移しません。`time` は `min` を受け取ります。 |
| `text` | 行。最大 32,767 UTF-16 単位。 |
| `at` | `text` の中で引数が始まる位置。省略すると 0。 |
| `by` | 尋ねる人のコンパウンド：エンティティのハンドル `entity`、その場所でない場合の `world`、`pos`、`turn`（ヨーとピッチ）、`@a` などのセレクターを使えるなら 1 にする byte の `selectors`。サーバーはそのパーミッションを確認しないので、先に確認してください。`by` がなければ、セレクターを使えないコンソールになります。 |
| `world`、`pos` | `block_predicate` で調べるブロック。 |
| `item` | `item_predicate` で調べるスタック。 |
| `about` | `component` のスコアの `*` が指すエンティティのハンドル。 |

答えもコンパウンドです：

| `do` | 答え |
| --- | --- |
| `read` | `text` の中で引数が終わる位置 `end` と、その内容 `value`。後で探すものを指す引数には `value` がありません。 |
| `suggest` | `options`。それぞれに `text` があり、説明があれば `tooltip`、数値なら `number` も付きます。`start` と `end` は、候補が置き換える `text` の範囲です。最初の 16,384 個を返し、それより多いときは `total` が総数を示します。 |
| `find` | `found`：セレクターが選ぶエンティティのハンドル、`game_profile` の各プレイヤーの `uuid` と `name`、座標が指す場所、`rotation` のヨーとピッチ、`angle` の数値、`function` の名前（タグの場合はその中のすべて）、セレクターが選ぶ名前を入れた `message` のテキスト、またはセレクター、スコア、NBT をその内容に置き換えた `component`。 |
| `test` | `passed`：1 か 0。ロードされていないチャンクのブロックでは -1。 |

引数が読めない場合や、指すはずの 1 体のエンティティがいない場合、答えには `error`（バニラのメッセージのテキストコンポーネント）と `cursor`（`text` の中の位置、なければ -1）だけが入ります。位置は Brigadier と同じく UTF-16 単位で数えます。

### プレイヤーに見せるもの {#what-a-player-is-shown}

クライアントは、サーバーから送られたコマンドのツリーを使ってコマンドを補完し、確認します。`greedy_string` を受け取って行を自分で読むプラグインも、コマンドの本当の引数をクライアントに見せることができます。プレイヤーのクライアントにコマンドが送られる直前に、毎回 `"commands_sent"` が `trees` 付きで発生します。`trees` は最初は空のリストです。別の形で見せたいコマンドごとにコンパウンドを 1 つ追加し、ほかのプラグインが追加したものは残してください：

| キー | 内容 |
| --- | --- |
| `commands` | `command_register` が返したコマンドのハンドルのリスト。ノードに `names` があるツリーには不要です。 |
| `nodes` | ツリーのノードのリスト。最初はコマンド自身です。空にすると、そのコマンドはプレイヤーに表示されません。 |

ノードはコンパウンドです：

| キー | 内容 |
| --- | --- |
| `name` | 単語、または引数の名前。 |
| `parser`、`props` | 引数の種類とその設定。`argument_look` と同じです。`pattern`、`score_holder`、およびルート、スロットソース、数値プロバイダーの種類は表示できません。`parser` のないノードは単語です。 |
| `suggest` | 仕様と同じく、`ask_server` にするとプラグインが引数を補完します。 |
| `runs` | コマンドがここで終わってよいなら byte の 1。 |
| `restricted` | 使えないプレイヤーがいるなら byte の 1。チャットのクリックで実行する前に、クライアントが確認します。 |
| `children` | 後に続けられるノードの、`nodes` でのインデックス。 |
| `redirect` | このノードの後に続く子を持つノードのインデックス。-1 なら、`execute run` の後のようにすべてのコマンドが続きます。 |
| `names` | 単語をどのコマンドとして表示するか。イベントの `commands` にある名前で指定します。どのコマンドの名前でもかまいません。誰も登録していない名前も表示されますが、実行はできません。 |
| `adds` | ノードの `children` を、コマンドがすでに持つものと置き換えず、その横に加えるなら byte の 1。 |

サーバーは引き続き、登録されたとおりにコマンドを読みます。そのため、誰が実行できるかはこれでは決まりません。循環しているツリーや、存在しないパーサーを持つツリーなど、クライアントが使えないものは除外され、ログに警告が出ます。その場合、プレイヤーには登録時の引数が表示されます。1 人のプレイヤーに送るツリーは、合わせて 8,192 ノードまでです。

## パーミッションノード {#permission-nodes}

`@permission("node")` は空の構造体に付け、読み込み時にノードを登録します。構造体には `node()` と、`permission_check` を呼び出す `check(ctx, player)` が追加されます。ノードは 1 から 128 バイトの小文字の英字、数字、`_`、`-` からなり、`homes.use` や `homes.admin.reload` のようにドットで区切った部分で構成されます。

既定で誰がノードを持つかは `PermissionDefault` で決まります：

| `@permission` | `PermissionDefault` | 持つ人 |
| --- | --- | --- |
| `default: Access.Everyone`（既定値） | `everyone` | すべてのプレイヤー。 |
| `default: Access.Op, level: n` | `op_level_1` から `op_level_4` | レベル `n` 以上の OP。`level` は指定しなければ 1 です。 |
| `default: Access.Nobody` | `nobody` | パーミッションプロバイダーが付与するまで、誰も持ちません。 |
| `permission_register` のみ | `not_op` | オペレーターではないすべてのプレイヤー。 |

パーミッションプロバイダーを取得したプラグインは、どのプレイヤーにもどのノードでも許可または拒否できます。`require-trusted-plugins=true` の場合、パーミッションプロバイダーによる Minecraft のコマンドの許可は、プラグインに `session_op` もあるときだけ有効です。拒否は常に有効です。判断がない場合は既定値が適用されます。[プロバイダー](providers.md)を参照してください。どのプラグインも登録していないノードは、レベル 4 の OP だけが持ちます。Minecraft のコマンドを許可するプロバイダーは、`plugin.toml` で `session_op` を要求してください。

`requires` を持つコマンドは、ノードを持たない各プレイヤーに送るツリーから除かれ、そのプレイヤーは実行できません。プレイヤーが使えるものが変わったとき（ノードが登録された、プラグインが読み込まれたかアンロードされた、パーミッションプロバイダーが `permission_invalidate` でそう伝えた、またはプレイヤーの OP レベルが変わったとき）、サーバーはそのプレイヤーに新しいツリーを送ります。プレイヤーの場所や時刻で答えが変わるプロバイダーは、答えが変わったときにもこれを呼び出します。呼び出さなければ、ツリーが作り直されるのは 30 秒後です。コマンドの実行時と補完時には、必ずプロバイダーに改めて確認します。コンソールと RCON は、ノードに関係なくすべてのグローバルコマンドを実行でき、リージョンのコマンドは実行できません。

応答はそのティックの残りの間、各リージョンでキャッシュされるため、同じプレイヤーについて同じノードを再度確認するのは軽い処理です。

### Minecraft のコマンド {#minecrafts-commands}

`player_admin` を持つプラグインは、`player_set_permissions` で Minecraft 自身のコマンドをプレイヤーに与えることも、全員が使えるコマンドを取り上げることもできます。ノードの名前は Paper と同じで、`minecraft.command.time` のように `minecraft.command.` の後にコマンド名が続きます。`minecraft.command.op` も含まれます。これを与えられた人は `/op` を実行でき、自分を OP にすることもできます。`player_admin` は、そこまで任せられるプラグインにだけ与えてください。デフォルトでは、Paper と同じく `player_admin` だけですべてのコマンドに足ります。`require-trusted-plugins=true` の場合、Minecraft のコマンドのノードや `minecraft.commandblock` を true にしても、有効なのは `session_op` もあるプラグインが設定したときだけです。コマンドを取り上げるのは、その場合も `player_admin` だけでできます。付与が必要なプラグインは、ログに一度だけ出ます。

- OP レベルが必要なコマンドは、そのレベルかノードのどちらかを持つプレイヤーが使えます。ノードを取り上げても、OP は何も失いません。
- `/me`、`/msg`、`/teammsg`、`/random`、`/trigger`、`/help`、`/list` にレベルは必要ありません。プラグインがそのノードについて何か指定すると、OP に対してもノードだけで決まります。`/tell` と `/w` は `minecraft.command.msg`、`/help` は `bukkit.command.help` に従います。
- `execute run` の後のコマンドには、そのコマンド自身のノードが必要です。`@a` などのセレクターには `minecraft.command.selector` が必要です。
- ほかにも、レベルのないプレイヤーに対して働くノードがいくつかあります。`minecraft.commandblock` はクリエイティブモードでのコマンドブロックの変更と破壊、`minecraft.debugstick` は同じモードでのデバッグ棒、`minecraft.debugstick.always` はすべてのモードでのデバッグ棒、`minecraft.nbt.place` はデータ付きのスポナーの設置に使います。`minecraft.nbt.copy` はブロックをデータごとピックするためのもので、取り上げられるまでは全員ができます。`minecraft.admin.command_feedback` は、ほかの人が実行したコマンドを誰に知らせるかを単独で決めます。

どのプラグインも何も指定していないプレイヤーは、OP レベルに応じたコマンドを使えます。プラグインの指定は、次に入力されたコマンドから有効です。クライアントにコマンドの一覧が送り直されることはありません。送り直すには、[アクション](entities.md#acts) `commands` を使います。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `command_register(spec)` | NBT の仕様からコマンドを登録します：リテラルのパス、パーサー付きの引数、最初の省略可能な引数、パーミッションノード、スコープ。コマンドのハンドルを返します。`@command` がこれを呼び出します。グローバルインスタンスで、読み込みフェーズのみ。`commands` が必要です。 | 読み取れない仕様は `bad_layout` で、理由はサーバーログに出ます：9 語以上のパス、1 から 64 バイトでない語、または空白、制御文字、`:`、`A` から `Z` の文字を含む語、17 個以上の引数、同じ名前の 2 つの引数、名前が 16 文字を超える `message` 引数、パーサーに合わない範囲、プラグインのコマンドが使えないパーサー。プラグインがすでに登録したパス、または同じ位置にある同じ名前のリテラルと引数は `conflict`。`.` を含むプラグイン ID は、コマンドの接頭辞にできないため `bad_argument`。`replace` が true で、プラグインに `whole_world` がない場合は `missing_capability`。読み込み後は `wrong_phase`。 |
| `command_reply(text, failure)` | 現在のコマンドを実行した相手に応答します。`failure` が true の場合は赤字です。`text` は NBT のテキストコンポーネントです。応答は呼び出しが戻ったときに順番に送られ、呼び出しが失敗した場合は破棄されます。リージョン、グローバルインスタンス、server、live。 | `text` がテキストコンポーネントでないか 1 MiB を超える場合は `bad_argument`。呼び出しのキューに入った変更が 8 MiB を超えると `budget_exceeded`。 |
| `command_run_console(line)` | `/` なしのコマンドをキューに入れ、バリアでコンソールとして実行します。失敗した呼び出しのコマンドは破棄されます。`"player_quit"` の中で求めたコマンドは、プレイヤーがまだいる間に実行され、プレイヤーへの変更は保存されます。グローバルインスタンス、server、live。`console` が必要です。この権限はあらゆるコマンドを実行できるため、`require-trusted-plugins=true` の場合は、サーバー管理者が[付与する](capabilities-and-budgets.md#capabilities)か、プラグインを信頼する必要があります。 | 空行または改行を含む場合は `bad_argument`。呼び出しの効果予算を使い切った場合は `budget_exceeded`。 |
| `command_add(spec)` | プラグインの読み込み後に、`command_register` と同じ仕様でコマンドを登録します。プレイヤーは遅くとも次のティックから使えます。失敗した呼び出しでは登録されません。グローバルインスタンス。 | `command_register` と同じ。コマンドが 4096 個を超えると `budget_exceeded`。 |
| `command_remove(command)` | プラグインが登録したコマンドを取り消します。グローバルインスタンス。 | 持っていないコマンドなら `stale_handle`。 |
| `argument_look(ask)` | サーバー自身のコマンドと同じように、[引数を 1 つだけ](#one-argument-by-itself)読み、補完し、探し、または判定します。何も変更しません。サーバースコープ専用です。 | 存在しない質問や種類、テキストの外の `at` には `bad_argument`。なくなったエンティティやワールドには `stale_handle`。32,767 UTF-16 単位を超えるテキストや、65,536 を超えるエンティティを選ぶセレクターには `budget_exceeded`。サーバーが何かの途中で周りを調べられないときは `wrong_phase`。ネイティブプラグインが `game_profile` の `find` を求めた場合は、Mojang への問い合わせが必要になりうるため `unsupported`。 |
| `command_names()` | サーバー自身のものとプラグインのもの、すべてのコマンドの名前を文字列の NBT リストで返します。プラグインのコマンドは `<名前空間>:<名前>` の形でも含まれます。リージョン、グローバルインスタンス、net。 | ロード中は `wrong_phase`。 |
| `player_run_command(player, line)` | `/` なしのコマンドをキューに入れ、バリアでプレイヤーとして実行します。本人が入力したのと同じですが、`"command_preprocess"` は発生しません。同じ呼び出しで取り消しても、求めた時点の権限で実行されます。リージョンまたはグローバルインスタンス。`player_admin` が必要です。 | 空の行や改行を含む行は `bad_argument`。いなくなったプレイヤーは `stale_handle`。 |
| `command_run_now(from, line)` | コンソール、エンティティ、またはコマンドブロックとしてコマンドを実行し、終わってから結果を返します。`@command` のハンドラーや、コマンドが起こしたイベントのハンドラーの中など、コマンドの実行中は、ゲームと同じくそのコマンドのキューに入り、呼び出しが終わってから実行されます。そのとき答えの `later` は `command` です。コマンドが起こすことをプラグインが待ち受けているときなど、できない場合は上と同じようにキューに入り、答えの `later` に理由が入ります。読み取れない行は実行されず、答えの `fault` にどこがおかしいかが入ります。サーバースコープでのみ使えます。 | `command_run_console` と同じ。実行者がもういない場合は `stale_handle`。 |
| `player_run_command_now(player, line)` | プレイヤーとして同じことをします。 | `player_run_command` と同じ。 |
| `command_turn(number)` | コマンドの実行中に、順番が来たらプラグインを呼び返すよう、そのキューに頼みます。`CommandInput.turn` がその番号のコマンド呼び出しです。実行中のコマンドがなければ false。サーバースコープでのみ使えます。 | |
| `command_check(from, line)` | 行の最初のコマンドを `from` の人が使えるかどうかを `known` で、行を読み取れない場合はどこがおかしいかを `fault` で返します。`from` は `command_run_now` と同じか、`player` を含みます。サーバースコープでのみ使えます。 | その人がもういない場合は `stale_handle`。 |
| `permission_register(node, granted_to)` | ノードをその `PermissionDefault` とともに登録します。再度登録すると既定値が変わります。`@permission` がこれを呼び出します。グローバルインスタンスで、読み込みフェーズのみ。 | 無効なノード、または 6 を超える既定値は `bad_argument`。ほかのプラグインが登録したノードは `conflict`。読み込み後は `wrong_phase`。 |
| `permission_set_default(node, granted_to)` | プラグインの読み込み後に同じことをします。プレイヤーに見えるコマンドも含めてすぐに反映され、呼び出しが失敗すると元に戻ります。リージョン、グローバルインスタンス、ネット。 | `permission_register` と同じですが、`wrong_phase` にはなりません。サーバーのノードが 65536 個に達すると `budget_exceeded`。 |
| `permission_register_namespace(prefix, granted_to)` | `prefix` の配下にあるすべてのノードの既定値を設定します。`homes.warp` の配下の `homes.warp.spawn` のように、後で初めて使われるノードも含みます。接頭辞そのものは対象になりません。プラグインがアンロードされるまで有効です。グローバルインスタンスで、読み込みフェーズのみ。 | プラグイン ID でもその配下でもない接頭辞、126 バイトを超える接頭辞、または 6 を超える既定値は `bad_argument`。読み込み後は `wrong_phase`。 |
| `permission_list(in_namespaces, after, limit)` | 登録済みのノード、名前空間の順に、それぞれの登録元プラグインの ID と宣言された既定値を添えて列挙します。SDK の `calcite.permissions.registrations` をグローバル、サーバー、ライブのいずれかの呼び出しで使うと、1 回につき最大 128 行を読み取れます。最初は `false` と空の名前を指定し、以降は空のページが返るまで、最後の行の `is_namespace` と `name` を渡します。プラグインの読み込み中は、その時点までに登録されたものだけが含まれます。 | 上限が 1～128 の範囲外の場合、または空でない名前が無効な場合は `bad_argument`。 |
| `permission_check(player, node)` | プレイヤーがノードを持つかどうか：持つなら 1、持たないなら 0。パーミッションプロバイダーが取得されていればそれに問い合わせ、なければ既定値とプレイヤーの OP レベルで判断します。リージョン、グローバルインスタンス、net、server、live。 | プレイヤーのものでないハンドルは `bad_handle`。サーバーが知らないプレイヤーは `stale_handle`。パーミッションプロバイダー自身のチェック内では `denied`。 |
| `player_set_permissions(player, nodes)` | ほかの設定に関係なく、プレイヤーにノードを与えるか取り上げます。`nodes` はノードごとに 1 か 0 の byte を持つ NBT compound です。プラグインがそのプレイヤーについて前に指定したものをすべて置き換えるため、空の compound で取り消せます。プラグイン同士で食い違う場合は、最後の呼び出しが優先されます。プレイヤーが退出するか、プラグインが再読み込みされるまで有効です。リージョンまたはグローバルインスタンス。`player_admin` が必要です。 | 無効なノードは `bad_argument`。4096 個を超えると `budget_exceeded`。すでにいないプレイヤーは `stale_handle`。 |
| `permission_answers(on)` | `player_set_permissions` で何も指定していないノードについて、サーバーがプラグインに問い合わせるようにします。やめさせることもできます。以後、global または server スコープでの他のプラグインの `permission_check` は回答を待ちます。プラグインは、ターゲットが 0 の `provider` 種別の呼び出しで、パーミッションプロバイダーと同じ形で回答します。リージョンでのチェックは待ちません。回答は、プラグインがそのプレイヤーについて次に何かを指定するまで保持されます。複数のプラグインが呼び出した場合は、最後のものに問い合わせます。リージョンまたはグローバルインスタンス。`player_admin` が必要です。 | |
| `permission_nodes(seen)` | プラグインが登録したノードと、そのコマンドが必要とするノード。それぞれの `PermissionDefault` と、`version` が付きます。次にこれを `seen` として渡すと、変化がなければノードは省かれます。リージョン、グローバルインスタンス、net。 | |

複数が当てはまる場合は、`player_set_permissions` がそのプレイヤーについて指定した内容、`permission_answers` を呼び出したプラグインの回答、パーミッションプロバイダーの回答、ノード自身の登録、最も長い接頭辞の順に優先されます。

`homes.edit` の宣言を調べるには、`calcite.permissions` から `PermissionLookup` をインポートし、`var lookup = try PermissionLookup.new("homes.edit")` で検索を始めます。大文字を含む名前など、無効な名前では `bad_argument` になります。同じコールバック内で登録情報の各ページに対して `lookup.add(page)` を呼びます。最後のページまで処理すると、`lookup.found()` は該当する登録情報を返し、見つからなければ `none` を返します。名前空間は、接頭辞の直後にドットがある名前にだけ適用されます。宣言された既定値とプレイヤーの実際の権限は異なる場合があります。アクセスの判定には `permission_check` を使ってください。

リファレンス（英語）：[コマンド](../../../../../docs/plugins/api/command.md)、[パーミッション](../../../../../docs/plugins/api/permission.md)。
