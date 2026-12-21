---
title: タスクとメッセージ
description: コードを後で、またはタイマーで実行する方法と、プラグインのインスタンス間やほかのプラグインへデータを送る方法。
---

# タスクとメッセージ

タスクは、一定の遅延の後にプラグインのコールバックを 1 回または繰り返し実行します。実行される場所は、その時点でタスクが追従する対象がある場所です。メッセージは、プラグインのあるインスタンスから別のインスタンス、またはほかのプラグインへバイト列を運び、後のフェーズで届きます。送信した呼び出しの中で届くことはありません。タスクやメッセージが必要とするものは、バイト列としてそれと一緒に運ばれます。

失敗したハンドラーはタスクを予約せず、メッセージも送りません：予約したものと送ったものは、ほかの変更と一緒に破棄されます。

## 例 {#example}

5 分ごとに、グローバルインスタンスがオンラインの各プレイヤーにヒントを送ります。メッセージは、届いた時点でプレイヤーがいるリージョンで処理されます。

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` は、プラグインの読み込み時にグローバルインスタンスで繰り返しのタスクを予約します。タスクにも、プラグイン自身のインスタンス間のメッセージにも、権限は必要ありません。

## タスク {#tasks}

タスクは所有者である `TaskOn` に追従します：グローバルインスタンスを表す `TaskOn.Global`、またはプレイヤーを表す `TaskOn.Player(p)` です。グローバルのタスクはグローバルフェーズで `GlobalCtx` を使って実行されます。プレイヤーのタスクはワールドフェーズで、その時点でプレイヤーがいるリージョンにおいて `RegionCtx` を使って実行され、プレイヤーが退出すると消えます。`TaskOn.Entity` と `TaskOn.Chunk` は API にありますが、エンティティとチャンクはまだタスクとメッセージのサービスに渡されないため、これらに予約すると `stale_handle` で失敗します。

`delay` と `period` の単位はティックです。ティック T に予約したタスクはティック T + `delay` で初めて実行され、`delay` が 0 なら 1 として扱われるため、タスクが予約したティックの中で実行されることはありません。`period` が 0 より大きい場合は、その後 `period` ティックごとに、キャンセルされるか所有者がいなくなるまで再び実行されます。0 の場合は 1 回だけ実行されます。1 回だけ実行されるタスクのための時間がティックに残っていない場合、そのタスクは次のティックで実行されます。繰り返すタスクはその回を飛ばし、次の回を待ちます。

コールバックはプラグインが選ぶ番号で、ホストはそれをキャプチャ（タスクの予約時に渡したバイト列）と一緒に返します。`fn(ctx: RegionCtx, captures: List<u8>)`（または `GlobalCtx` を使う同じ形）に付けた `@task` は番号を選び、タスクを予約する部品の `after(ctx, on, delay, period, captures)` を生成します。プレイヤーに追従するタスクには `RegionCtx` を、グローバルのタスクには `GlobalCtx` を使います。`fn(ctx: GlobalCtx)` に付けた `@every(ticks:, delay:)` は、キャプチャのないグローバルのタイマーです。キャプチャは 64 KiB までです。[Homes サンプル](../../../../../plugins/samples/homes/homes.calx)のウォームアップのように、プレイヤーの UUID など、タスクが対象を再び見つけるのに必要なものを入れてください。

プラグインは 65,536 個までタスクを持てます。リージョンで予約したタスクは、ティックの終わりのバリアで確定します。1 つのティックで複数のリージョンがプラグインの最後の空きを取り合った場合、リージョン ID の小さいほうが優先され、次にタスクを予約した順になります。ホストは拒否した各タスクをログに記録し、そのハンドルは失効します。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | タスクを予約し、そのハンドルを返します。`owner` は `TASK_OWNER_*` で、`key` はそのハンドル、グローバルインスタンスなら 0 です。`schedule(ctx, on, delay, period, callback, captures)` と `@task` の `after` がこれをラップしています。リージョンまたはグローバルインスタンス。 | 不明な所有者、64 KiB を超えるキャプチャ、またはタスクを 65,536 個持つプラグインは `bad_argument`。所有者の種類のハンドルでないキーは `bad_handle`。ティック開始時点でオンラインでないプレイヤー、およびすべてのエンティティとチャンクは `stale_handle`。 |
| `task_cancel(task)` | タスクをキャンセルします。このティックに実行予定でまだ実行されていないタスクも含みます。`cancel_task(ctx, task)` がこれをラップしています。リージョンまたはグローバルインスタンス。 | タスクでないハンドルは `bad_handle`。1 回実行された、キャンセルされた、所有者を失った、またはほかのプラグインのタスクは `stale_handle`。 |

## メッセージ {#messages}

メッセージは `To` に送ります：プラグインのグローバルインスタンスを表す `To.Global`、またはメッセージが届いた時点でプレイヤーがいるリージョンを表す `To.Player(p)` です。`To.Entity` と `To.Chunk` は、タスクと同じく今のところ `stale_handle` で失敗します。

受信側は、番号であるチャンネルでメッセージを区別します。`@message(channel:, region:, global:)` を付けた構造体は、それを NBT にエンコードする `send(ctx, to, how)` で送られ、チャンネルで読み戻されます。チャンネルの既定値は構造体の名前から作った番号です。`region` と `global` は、届いた場所でメッセージを処理する関数（`fn(ctx: RegionCtx, m: Self) ! AbiError` と、`GlobalCtx` を使う同じ形）を指定します。届いた場所にハンドラーがないメッセージは破棄されます。ハンドラーには、誰がメッセージを送ったかも、どのプレイヤー宛てだったかも伝えられないため、それらはメッセージに入れてください。

`Delivery` は、配送時までにプレイヤーが退出していた場合にメッセージをどうするかを指定します。既定では破棄されます。`Delivery { offline_keep: true }` の場合は、プレイヤーが再び参加するまで保持されます。保持できるのはサーバー全体で 1,024 件、合計 8 MiB までで、それを超えると破棄されます。`load: true` は、チャンク宛てのメッセージのチャンクを読み込むようホストに求めますが、チャンク宛てが動作するまでは何もしません。

プラグインのための時間が残っていないティックにメッセージが届くこともあります。その場合、メッセージは次のティックまで待ち、新しいメッセージより先に配送されます。こうして待てるのはサーバー全体で 1,024 件、合計 8 MiB までで、それを超えると破棄され、ログに記録されます。

ホストは各ティックの終わりのバリアと、グローバルフェーズとワールドフェーズの開始時にメッセージをルーティングします。各メッセージは、決まった順序で、宛先を実行する次のフェーズに届きます：まず保持メッセージ、次にグローバルインスタンスのもの、次に各リージョンのものをリージョン ID の昇順で、各送信者のものは送った順です。グローバルインスタンスからのメッセージは、同じティックのワールドフェーズでプレイヤーのリージョンに届きます。リージョンからグローバルインスタンスへのメッセージは次のグローバルフェーズで届き、パケットフェーズで送った場合は同じティックの後半になります。リージョンからプレイヤーへのメッセージは、次のティックのパケットフェーズで届きます。現在、サーバーはワールドを 1 つのリージョンとして実行しています。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | プラグイン自身のインスタンスの 1 つに、チャンネルでペイロードを送ります。`target` は `MESSAGE_TARGET_*` で、`key` はそのハンドル、グローバルインスタンスなら 0 です。`flags` は `Delivery` のもので、1 はオフラインのプレイヤー向けに保持、2 はチャンクの読み込みです。`send(ctx, to, channel, payload, how)` と `@message` 構造体の `send` がこれをラップしています。リージョン、グローバルインスタンス、またはネット呼び出し。ネット呼び出しからは、呼び出しが成功して戻ったときにだけ送られます。 | 不明な宛先、3 を超える `flags`、1 MiB を超えるペイロードは `bad_argument`。`bad_handle` と `stale_handle` は `task_schedule` と同じ。 |
| `message_send_plugin(plugin, channel, payload)` | ほかのプラグインのグローバルインスタンスに、その ID を指定してチャンネルでペイロードを送ります。要求すれば付与される `messaging` が必要です。`send_plugin(ctx, plugin, channel, payload)` がこれをラップしています。リージョンまたはグローバルインスタンス。 | `messaging` がなければ `missing_capability`。読み込まれていないプラグインは `not_found`。1 MiB を超えるペイロードは `bad_argument`。 |

受信するプラグインは、自身のメッセージと同じように、グローバルインスタンスでそのチャンネルのペイロードを受け取ります。そこで明示的な `channel:` と `global` ハンドラーを持つ `@message` 構造体がそれを読み取るため、送信側はそのチャンネルと、同じフィールドを持つ構造体の NBT を渡します：`send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`。

プラグインがアンロードされると、そのタスクと、そのプラグインとの間のメッセージは破棄されます。

リファレンス（英語）：[タスク](../../../../../docs/plugins/api/task.md)、[メッセージ](../../../../../docs/plugins/api/message.md)。
