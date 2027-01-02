---
title: イベント
description: @on でサーバーのイベントを処理する方法、イベントの変更とキャンセル、プラグイン独自のイベントの定義。
---

# イベント

ハンドラーは、`@on` とイベント名を付けた関数です。イベントのスコープ（イベントが発生したリージョン、グローバルインスタンス、または接続のイベントならネットワークスレッド）で実行され、イベントを `Event` として受け取ります。`e.get` と `e.player` はフィールドを読み取り、`ctx.event_set_field` は変更可能なフィールドを変更し、`Event.cancel` はキャンセル可能なイベントをキャンセルします。ホストは有効なプラグインが処理するイベントだけをディスパッチします。使われないイベントのコストはビットテスト 1 回だけです。

最初の引数は、イベントが実行されるスコープのコンテキスト（`RegionCtx`、`GlobalCtx`、`NetCtx`）か、生のコンテキストトークンの `u64` です。イベントが実行されないスコープのコンテキストでは、プラグインをビルドできません。3 つのイベントは 2 つのスコープで実行されます。`"tick_end"` と `"resource_pack_status"` のハンドラーは、コンテキストを受け取るなら自分のスコープの呼び出しだけを受け、`u64` を受け取るならすべてを受けます。`"command_preprocess"` のハンドラーは `u64` を受け取る必要があります。コマンドをブロックするプラグインが取りこぼさないようにするためです。SDK はこれらの規則をプラグインのビルド時に適用します。古い SDK でビルドしたプラグインでは、ハンドラーはコンテキストに関係なくすべての呼び出しを受けるため、`GlobalCtx` の `"tick_end"` ハンドラーはアクティブなリージョンごとにも 1 回実行されます。プラグインをビルドし直すと、1 ティックに 1 回だけ実行されます。

## 例 {#example}

名前が `A` で始まるプレイヤーは、メッセージなしで参加、退出します。それ以外のプレイヤーには、プラグイン独自のメッセージが表示されます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

プラグインは `plugin.toml` で `events` 権限を要求します。この権限は要求すれば付与されます。

## 順序とキャンセル {#order-and-cancelling}

`@on` は優先度を受け取ります：`Priority.Early`、`Priority.Normal`（既定値）、`Priority.Late`、`Priority.Observe`。ハンドラーはこの順に実行されます。同じ優先度の中では、プラグインは依存関係の順、次に ID の順で実行されます。キャンセルされたイベントも後続のハンドラーに渡され、後続のハンドラーはキャンセルを取り消せます。`Observe` のハンドラーは結果を参照できますが、変更はできません。`player_break_check` または `block_break_check` の拒否は取り消せません。

ハンドラーが行ったこと（テレポートやインベントリの変更など）は、後続のハンドラーがイベントをキャンセルしても、そのハンドラーが戻った時点で確定します。実際に起きたことに対してだけ動くべきプラグインは、結果を参照できる `Observe` ハンドラーでそれを行います。

`ctx.event_flags()` は、ハンドラーが何かを行う前に、できることを教えます。イベントをキャンセルできる場合は `EVENT_FLAG_CANCELLABLE`、フィールドを変更できる場合は `EVENT_FLAG_WRITABLE`、この時点でキャンセルされている場合は `EVENT_FLAG_CANCELLED` です。`"block_break"` のように、常にキャンセルできるとは限らないイベントがあるため、キャンセルを前提とする処理の前に読み取ってください。

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

`"player_move"` または `"player_move_block"` をキャンセルすると、サーバー自身が移動を拒否するときと同じように移動が拒否されます。プレイヤーは元の位置に戻され、速度は 0 になります。`"player_move"` をキャンセルした場合は、向きも元に戻ります。どちらもプレイヤー自身の移動でだけ発火するため、現在 `"player_move_block"` の `cause` は常に `MOVE_CAUSE_WALK` です。それまでに移動が引き起こしたこと（足音や落下距離のリセットなど）はそのまま残ります。

## フラッド {#floods}

クライアントは一部のイベントを好きなだけ頻繁に発生させられます。接続時の `"status_ping"`、`"pre_auth"`、`"player_login"`、`"configuration_start"`、`"code_of_conduct"`、`"connection_configured"` と、プレイ中の `"player_move"`、`"player_move_block"`、`"player_client_tick_end"`、`"tab_complete"`、`"block_break"` です。これらのハンドラー、プレイヤーが実行するプラグインコマンドとその候補、クライアントのパケットが届く生のネットワークフックは、tick 予算とは別の、プラグインのクライアント用予算で実行されます。そのため、クライアントが全速で送り続けても、ハンドラーがどれも速いプラグインが無効になることはありません。`"configuration_click"`、`"cookie_answer"`、`"query"` も同じ予算で実行されます。`"query"` は送信元のアドレスの分になります。

- 各呼び出しは tick 予算をまるごと単独で受け取り、それ自体が予算を超えた場合にだけ障害になります。毎回遅いハンドラーは、`plugin-fault-limit` 回の障害の後でやはり無効になります。
- 1 tick の中で、生のネットワークフック以外の呼び出しはもう 1 つの tick 予算を共有し、1 つのクライアントの呼び出しが使えるのはその 4 分の 1 までです。クライアントとは、接続がコンフィグレーションに入った後はプレイヤー、それより前は接続元のアドレスで、待機するログインと同じです。
- イベントハンドラーの呼び出しのうち、クライアントの 4 分の 1、または共有予算を使い切った後に始まることになるものは実行されず、障害にもなりません。ping にはサーバー自身のステータスが返され、ログインは後の tick まで待ち、候補は変わらず、コマンドは失敗します。移動や破壊は、それをキャンセルできるハンドラーが実行されなかった場合、キャンセルされたものとして拒否されるので、フラッドでチェックをすり抜けることはできません。拒否された移動ではプレイヤーが元の位置に戻されます。
- クライアントの呼び出しが 4 分の 1 を超えた分は後の tick の 4 分の 1 から差し引かれるため、1 回の呼び出しで予算の大半を使うクライアントは、次の呼び出しまで数 tick 待ちます。共有予算を使い切っていても、こうして差し引かれる時間が残っていない限り、プレイヤーの 1 tick 内の最初の呼び出しは実行されるので、他のクライアントのフラッドでプレイヤーの 1 tick 内の最初のイベントが処理されなくなることはありません。アドレスにはこの呼び出しはありません。
- 生のネットワークフックの呼び出し（クライアントが送るパケット、コンフィグレーションタスク、カスタムペイロード、ログイン応答）は常に実行されます。スキップすると、クライアントを拒否したり、止めてしまったり、送られた内容をフックのチェックなしに通したりするためです。その時間はクライアントの 4 分の 1 に計上されるので、フックをフラッドするクライアントは自分のイベントハンドラーの呼び出しがスキップされますが、共有予算には計上されないので、他のクライアントの呼び出しはスキップされません。フックの呼び出しでクライアントが 4 分の 1 を超えると、サーバーは次のティックまでそのクライアントの残りのパケットを処理せず、その後止めたところから続けます。すべてのパケットは順番どおりにフックへ届き、フラッド中は数ティック遅れますが、ティックの時間は抑えられます。その間にクライアントが送った内容はサーバーのメモリで待つので、信頼できないクライアントがプラグインのチャンネルに届く場合は、`server.properties` で `rate-limit` も設定してください。

クライアントのすべてのイベントを見る必要があるハンドラー（アンチチートの移動チェックなど）は、1 tick 内のそのクライアントのイベント全体で、tick 予算の 4 分の 1 を十分に下回る時間で済ませる必要があります。超えると、そのクライアントの移動は後の tick まで拒否されます。サーバーが候補の要求に応えるのは、バニラと同じくプレイヤーごとに 1 tick に 1 回です。

## プラグイン独自のイベント {#a-plugins-own-events}

`@event` と名前を付けた構造体は、プラグインが読み込み時に定義するイベントです。各フィールドは購読者に送られます。`@mutable` を付けたフィールドは購読者が変更でき、それ以外は読み取り専用です。フィールドを省略可能にはできません。`fire` は戻る前に購読者を実行し、順序とキャンセルは上記のとおりです。イベントが最終的にキャンセルされたかどうかと、購読者が残したフィールドを返します。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

別のプラグインは `@on` にイベントのプラグインと名前を指定して購読し、そのプラグインに依存して先に読み込まれるようにします。イベントがなければ読み込みは失敗します。`optional: true` を付けると、代わりにそのハンドラーが外されます。古いサーバーにない組み込みイベントでも同じです。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

ハンドラーは発火した側のスコープで実行され、コンテキストが合うものだけが実行されます：`RegionCtx` はリージョン、`GlobalCtx` はグローバルフェーズ、`u64` はどちらでも実行されます。各ハンドラーはサービス呼び出しと同じように、発火した側の呼び出しの残り時間で実行され、呼び出すサービスと合わせて最大 4 段の呼び出しまでです。失敗したハンドラーは何も変更せず、次のハンドラーが実行されます。時間切れで止められたハンドラーも何も変更せず、サービス呼び出しがルーティングの予算を使い切ったときと同じように、その発火では後のハンドラーは実行されません。そのハンドラーの次の呼び出しはこれまでどおり実行されます。プラグインは自分のイベントを受け取りません。ホストは発火時に購読者の有無にかかわらずフィールド名と既知の NBT 型を確認し、フィールドの変更時にも既知の型を確認します。リストの要素を含め、型が一致しなければ `bad_argument` を返します。カスタム型の名前は NBT の構造を表しません。どのハンドラーもフィールドを設定しなければ、発火した側は送ったバイト列をそのまま受け取ります。

ライブリロードはイベントの ID と購読者を保ちます。新しいバージョンはフィールドを追加できますが、フィールドを削除したり、型や変更可能かどうかを変えたりするバージョンはリロードされません。

## エンティティフィルター {#entity-filters}

エンティティに関するイベントでは、プラグインに必要なのが一部のタイプだけということがよくあります。空の構造体に付けた `@entity_filter` で対象を指定し、`@on` の `filter` にその構造体の名前を渡します。ハンドラーは通ったエンティティについてだけ実行され、それ以外ではプラグインに負担がかかりません。

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

エンティティは、指定したすべての引数を満たす必要があります。`types` は 1 つ以上のエンティティタイプの ID で、どれか一つに当てはまれば十分です。`type_tag` はエンティティタイプのタグで、`#` は付けません。`category` は `monster` や `creature` などのモブのカテゴリーです。`misc` は、アイテム、ボート、村人、プレイヤーなど、自然にスポーンしないものです。名前空間のない ID はバニラのもので、プラグイン独自のエンティティタイプも使えます。サーバーにないタイプやタグは何にも一致せず、ログに記録されます。タグは `/reload` の後に読み直されます。`Livestock.has(ctx, entity)` を使うと、どのリージョン呼び出しでも一つのエンティティについて調べられます。

`filter` は `"entity_death"`、`"entity_land"`、`"mob_block_contact"`、`"player_attack_entity"`、`"player_spin_contact"`、`"player_interact_entity"`、`"effect_apply"`、`"entity_effect_tick"`、`"sulfur_launch"`、`"projectile_enter_liquid"`、`"projectile_hit"`、`"portal_use"`、`"portal_exit"` で使えます。`"projectile_hit"` と `"projectile_enter_liquid"` では、当たった相手ではなく飛翔体を見ます。一つのプラグインの中では、フィルター付きのハンドラーがそのイベントと優先度を占有するため、2 つ目には別の優先度を指定してください。1 つのプラグインが作れるフィルターは 64 個までです。

## 呼び出し {#calls}

これらの呼び出しは属性が行います。SDK を使わないプラグインは自分で呼び出します。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `event_subscribe` | 読み込み時に、ある優先度でイベントを購読します。`@on` がこれを呼び出します。 | [別の権限も必要なイベント](#events-that-need-another-capability)で、プラグインにその権限がなければ `missing_capability`、同じ優先度での 2 回目の購読は `conflict`、プラグイン自身のイベントは `denied`、誰も定義していないプラグインのイベントは `not_found`、このサーバーにない組み込みイベントと `Observe` を超える優先度は `bad_argument`、読み込み後は `wrong_phase`。 |
| `event_subscribe_filtered` | 読み込み時に、[フィルター](#entity-filters)を通るエンティティについてだけイベントを購読します。`filter` があると `@on` がこれを呼び出します。 | `event_subscribe` と同じ。加えて、フィルターを使えないイベントは `bad_argument`、プラグインのものでないフィルターは `bad_handle` または `stale_handle`。 |
| `event_cancel` | 現在のイベントをキャンセル、またはキャンセルを取り消します。 | `Observe` ハンドラー内、キャンセルできないイベントの場合、`"player_break_check"` や `"block_break_check"` の拒否を取り消そうとした場合は `denied`、イベントハンドラーの外では `wrong_phase`。 |
| `event_levels` | 購読している組み込みイベントを 6 つの段階のどれで受け取るかを、いつでも指定できます。 | 存在しない段階やプラグイン独自のイベントには `bad_argument`。購読していないイベントには `not_found`。 |
| `event_cancelled` | 現在のイベントがこの時点でキャンセルされているかどうか。 | イベントハンドラーの外では `wrong_phase`。 |
| `event_flags` | ハンドラーが現在のイベントに対してできることを `EVENT_FLAG_` のビットで返す。キャンセルできるか、フィールドを変更できるか、この時点でキャンセルされているか。 | イベントハンドラーの外では `wrong_phase`。 |
| `event_set_field` | 現在のイベントの変更可能なフィールドを 1 つ、NBT で変更します。空のバイト列を渡すと、省略可能なフィールドを省きます。 | イベントにないフィールドは `not_found`、変更可能でないフィールドやもう変更できないフィールド、`Observe` ハンドラー内では `denied`、型の違う値や範囲外の値、未知のアイテムなど無効なアイテムや保存できないアイテムは `bad_argument`、`console` なしでコンソールの `"command_preprocess"` または `"player_sign_command"` のコマンドを変更しようとした場合は `missing_capability`。`world_write` なしで `portal_exit` の `velocity` を設定または削除すると `missing_capability` が返ります。 |
| `event_define` | 読み込み時に、`@event` 構造体からプラグイン独自のイベントを定義し、その ID を返します。 | 不正な名前やスキーマは `bad_argument`、1 回の読み込みで同じ名前を 2 回定義すると `conflict`、256 個を超えると `budget_exceeded`。 |
| `event_lookup` | 読み込み時に、プラグイン ID とイベント名で別のプラグインのイベントを探します。`@on` がこれを呼び出します。 | そのプラグインが読み込まれていないか、そのイベントがない場合は `not_found`。 |
| `event_fire` | プラグインのイベントを発火し、このスコープでその購読者を実行して、最終的にキャンセルされたかどうかとフィールドを返します。 | 別のプラグインのイベント、および `on_unload`、パーミッションプロバイダーの呼び出し、`mob_ai` 呼び出しの中では `denied`、不明なイベントは `not_found`、イベントのフィールドとちょうど一致しないペイロード、型の違う値を含むペイロード、同じフィールド名が 2 回あるか非最短形式で書かれたフィールド名のあるペイロード、文字列に生のゼロバイトを含むペイロード、1 MiB を超えるペイロードは、購読者がいてもいなくても `bad_argument`、読み込み時は `wrong_phase`。 |

## 別の権限も必要なイベント {#events-that-need-another-capability}

どのハンドラーにも `events` が必要です。次のイベントにはもう 1 つ権限が必要で、それなしで購読すると `missing_capability` が返ります。

| イベント | 追加で必要な権限 |
| --- | --- |
| `"block_break_check"`、`"block_break_committed"`、`"item_pickup_committed"`、`"world_restore_result"` | `action_audit`（監視だけでも必要） |
| `"player_break_check"`（`Observe` の場合を除く） | `protect_mining` |
| `"player_mined"`、`"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

デフォルトでは、管理者が拒否しない限り、これらのイベントに必要な権限は要求すると付与されます。`require-trusted-plugins=true` の場合、`action_audit`、`protect_mining`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`mine_as_player`、`mine_from_origin` は、`trusted-plugins` にあるプラグインでも、それぞれ `plugins/capabilities.toml` の `grant` が必要です。[権限](capabilities-and-budgets.md#capabilities)を参照してください。

グローバルな `plugin_broadcast` ハンドラーでは `calcite.broadcasts.{Broadcast}` をインポートし、`var notice = try Broadcast.read(event)` で通知を読み取ります。サーバーは先に権限を確認します。メッセージを受け取れるのは `notice.players` に含まれるプレイヤーだけです。読み取り専用の `notice.plugin` は送信元の ID です。プラグイン自身が送信したお知らせも届きます。

`Broadcast.replace` で本文を変更し、`Broadcast.to_console` でコンソールへの送信を切り替えます。`try notice.exclude(ctx, players)` は前のフィルターが除外したプレイヤーに新たな対象を追加します。`event_set_field` で `excluded_recipients` を直接書き込むとリスト全体が置き換わります。後続のフィルターはキャンセルを取り消せます。サーバーはどのプラグインが何を変更したかを記録します。この記録に本文や宛先は含まれません。

フィルターが失敗したり制限時間を超えたりすると、その変更を破棄して処理を続けます。本文と宛先の合計がイベントの上限を超えると、サーバーは警告を記録し、コンソールと権限のあるプレイヤーに元のメッセージを送ります。イベントの処理中はサービス経由でも `server_broadcast` が `denied` を返します。予約したタスクやキューに入れたコンソールコマンドからは後で送信できます。署名付きチャット、個別メッセージ、`/say`、`/tellraw`、参加・退出・死亡・進捗の通知はこのイベントの対象外です。

## イベント {#events}

各フィールドは NBT タグです。`player` などのハンドルは long、位置は要素数 3 の int 配列です。`*` の付いたフィールドは変更できます。`?` の付いたフィールドはないことがあるので、ない場合に使う値を用意して読み取ります。すべてのフィールドは[イベントリファレンス](../../../../../docs/plugins/api/events.md)（英語）にあります。

### 接続 {#connections}

これらは、プレイ中の `"resource_pack_status"` を除き、ネットワークスコープで、`NetCtx` を受け取って実行されます。

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"status_ping"` | はい | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | はい | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | いいえ | `connection`, `player` |
| `"login_profile"` | はい | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | はい | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | はい | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | いいえ | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | いいえ | `connection`, `player`, `text`*? |
| `"connection_configured"` | いいえ | `connection`, `player`, `hold`* |
| `"configuration_click"` | いいえ | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | いいえ | `connection`, `player`, `key`, `value`? |

`"status_ping"` の `protocol` の初期値は、クライアントが自分のものとして伝えてきたバージョンです。変更すると応答に入る番号が変わります。クライアントがサーバーを互換性ありと表示するかどうかは、この番号で決まります。キャンセルできるのは、`api_version` が 1.193 以降のプラグインと、Java プラグインから作られたプラグインだけです。ほかのプラグインには `denied` が返ります。

`"resource_pack_status"` は、クライアントがリソースパックをどうしたと報告しているかを通知します。`pack` はパックの UUID、`action` はその状態です。プレイヤーのコンフィグレーション中は `connection` があり、ネットワークスコープで実行されます。プレイ中は `player` があり、プレイヤーのリージョンで実行されます。`NetCtx` のハンドラーは前者だけ、`RegionCtx` のハンドラーは後者だけを受けます。`u64` のハンドラーは両方を受け、どちらのフィールドがあるかを確認します。必須のパックについてのサーバーの動作は変わりません。

`"connection_configured"` は、設定中のクライアントにサーバーから尋ねることがなくなり、ワールド内のプレイヤーの位置を準備するだけになったときに発火します。`hold` を設定したハンドラーは、プラグインが `connection_go_on` を呼ぶまでクライアントをそこで待たせます。たとえば `connection_act` でダイアログを表示し、`"configuration_click"` を待てます。プラグインが解放できるのは自分が待たせている分だけで、待たせているプラグインがなくなるとクライアントは先へ進みます。無効化または再読み込みされたプラグインは、待たせていたものをすべて解放します。待っているクライアントもキープアライブに応答する必要があります。オンラインではなく、`max-players` にも数えられません。これはログイン時と、プレイヤーが参加するときにもう一度確認されます。5 分たつと、だれがどのプラグインに待たされているかがログに一度だけ記録されます。ホットリスタートは、設定中のほかのクライアントと同じく、待っているクライアントに参加し直すよう伝えます。待っているクライアントがいる間、同期されるレジストリを変えるリロードは拒否されます。クライアント用の予算が尽きて実行されなかったハンドラーがあれば、1 ティック後に全員がもう一度呼ばれます。

`"player_login"` は、サーバーがプレイヤーの BAN、ホワイトリスト、空きがあるかを確認したあとに発火します。サーバーがログインを拒否する場合、イベントは最初からキャンセルされた状態で、サーバーの理由を持っています。キャンセルを取り消すと、プレイヤーは拒否の原因になったチェックを通れますが、サーバーのほかのチェックはそのまま適用されます。サーバーが通したログインをキャンセルすると、`reason` で拒否されます。プレイヤーはまだオンラインではありませんが、ハンドラーは `player_op_level` と `permission_check_default` でそのプレイヤーについて問い合わせられます。このイベントの間はサーバーが止まるため、サーバーを待たせられるプラグインは、ここでデータベースやウェブに問い合わせ、[`async_wait`](async-io.md#the-calls) で応答を待てます。

`"player_entering"` はプレイヤーを拒否できる最後の機会です。設定が終わったあと、参加する直前に発火し、`"player_login"` と同じように働きます。ログイン後に BAN されたり空きが埋まったりして、サーバーが今そのプレイヤーを拒否する場合は、キャンセルされた状態で始まります。プラグインが `"player_login"` でサーバーのチェックを通していた場合、そのチェックが再び拒否することはなく、本来の拒否理由が `waived` に入ります。このイベントはリソースパックやほかの設定タスクのあとに発生するので、それらを待つプラグインはここで判断できます。

`"login_profile"` はその前、クライアントが誰であるかが決まり、ほかはまだ何も確認されていない時点で発生します。ハンドラーは `name`、`uuid`、`properties` を変更でき、その後の処理はすべて最後のハンドラーが残した内容に従います。対象は `"player_login"`、BAN、ホワイトリスト、オペレーターの一覧、すでにオンラインのプレイヤー、プレイヤーのファイルです。スキンが入っている `properties` はどのプラグインでも変更できます。`name` または `uuid` の変更には `auth` が必要で、どのプラグインが誰を誰として参加させたかがログに記録されます。プレイヤーには使えない名前や UUID が残った場合や、ハンドラーが失敗した場合、クライアントは拒否されます。サーバーに認証プロバイダーがある場合は、そちらが先に応答します。ローカル ID プロバイダーが保証したクライアントの名前と UUID は変わりません。クライアント自身のものと異なる UUID を持つプレイヤーのチャットは署名されません。クライアントの鍵は自身の UUID 用だからです。データベースなどを待つ必要があるハンドラーは `hold` を設定します。プラグインが `connection_go_on` を呼ぶまで待つのはこのログインだけで、その後、同じハンドラーが残した内容でもう一度イベントを受け取り、後のハンドラーが続きます。ログインは最長 30 秒で、それを過ぎた場合や、待たせているプラグインが無効化または再読み込みされた場合、クライアントは拒否されます。ログインを待たせている間にクライアントがいなくなっても、ハンドラーは `left` が設定された状態でイベントを最後まで受け取りますが、残した内容は何にも影響しません。これは遅くともログイン開始から 1 分で終わります。

1 tick に発火する `"player_login"` は最大 16 件です。それを超えたログインや、ハンドラーが実行されなかったログインは、下の `"pre_auth"` と同じように後の tick まで待ちます。1 つのアドレスから待てるログインは一度に 1 件です。

1 tick に発生する `"status_ping"` イベントと `"pre_auth"` イベントはそれぞれ最大 16 件です。そのため、接続を次々に開く相手が、接続ごとにハンドラーを呼び出させることはできません。サーバーが前倒しで実行する tick（遅れを取り戻すときなど）は、前回数え直してから半 tick 分以上の時間が経っている場合にだけ数え直すので、1 tick 分の時間に発生するのは最大でその 2 倍です。それを超えた ping には、プラグインがない場合と同じくサーバー自身のステータスが返されます。それを超えたログインは後の tick まで待ち、接続が来た順にそのとき問い合わせられます。ハンドラーが実行されなかったログイン（プラグインのクライアント用予算、またはそのうちそのアドレスが使える分を使い切った場合など）も待ち、すべてのハンドラーにもう一度問い合わせるため、`"pre_auth"` ハンドラーは同じログインを複数回見ることがあります。1 つのアドレスから待てるログインは一度に 1 つだけです。アドレスは IPv4 アドレス、または IPv6 アドレスの先頭 48 ビットで、Velocity の背後ではプロキシが転送するアドレスです。そのアドレスからのログインが待っている間に来た別のログインは、試行が早すぎるとして、ハンドラーに問い合わせずに拒否されます。多数のアドレスを持つ相手は、それでもこの方法でログインを遅らせることができます。ログインは前にあるログイン 16 件ごとに 1 tick 待ち、30 秒でタイムアウトします。有効なすべてのプラグインのハンドラーが実行されるまで、ログインが先に進むことはありません。無効になったプラグインのハンドラーは実行されないため、障害でプラグインが無効になると（たとえば `"status_ping"` ハンドラーが毎回予算を超えた場合）、その `"pre_auth"` ハンドラーもログインを確認しなくなります。ping がいくら来ても、それだけでハンドラーの速いプラグインが無効になることはありません。[フラッド](#floods)を参照してください。

### プレイヤー {#players}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"player_join_place"` | いいえ | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | いいえ | `player` |
| `"player_join"` | いいえ | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | いいえ | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | いいえ | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | はい | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | はい | `player`, `host`*, `port`* |
| `"player_change_server"` | はい | `player`, `server`* |
| `"player_move"` | はい | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | はい | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | いいえ | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | はい | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | いいえ | `player`, `from`, `to` |
| `"player_respawn"` | いいえ | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | はい | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | はい | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | はい | `player`?, `command`*, `rcon`? |
| `"block_command"` | はい | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | いいえ | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | いいえ | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | はい | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | はい | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | はい | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | はい | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | はい | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | いいえ | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | はい | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | はい | `player`, `world`, `pos` |
| `"player_bed_leave"` | いいえ | `player`, `world`, `pos` |
| `"player_attack_block"` | はい | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | はい | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | はい | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | はい | `player`, `entity` |
| `"player_boxes_changed"` | いいえ | `player`, `world`, `change` |
| `"player_experience_gain"` | はい | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | いいえ | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | はい | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | いいえ | `player`, `advancement`, `criterion` |
| `"player_use_item"` | はい | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | はい | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | はい | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | はい | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | いいえ | `player`, `pos`, `item`? |
| `"player_release_item"` | いいえ | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | はい | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | いいえ | `player`, `item`, `map`* |
| `"item_pick"` | はい | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | はい | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | はい | `player`, `pos` |
| `"lectern_take"` | はい | `player`, `pos`, `item` |
| `"lectern_page"` | はい | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | はい | `player`, `pos`, `item`* |
| `"book_edit"` | はい | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | はい | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | はい | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | はい | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | いいえ | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | はい | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | はい | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | はい | `player` |
| `"flower_pot"` | はい | `player`, `pos`, `item`, `places` |
| `"move_failed"` | いいえ | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | はい | `player`, `velocity`*, `before`? |
| `"player_riptide"` | はい | `player`, `item`, `velocity` |
| `"advancement_criterion"` | はい | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | いいえ | `player`, `advancement`, `message`*? |
| `"block_harvest"` | はい | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | はい | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | はい | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | いいえ | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | いいえ | `player`, `uuid`, `hidden` |
| `"player_bed"` | はい | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | はい | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | はい | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | はい | `player`, `why`, `amount`* |
| `"player_lunge"` | はい | `player`, `power`* |
| `"player_statistic"` | はい | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | はい | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | はい | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | いいえ | `player`, `input` |
| `"player_use_unknown"` | いいえ | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | はい | `player`, `what`, `on` |
| `"client_payload"` | いいえ | `player`, `channel`, `payload` |
| `"client_channels"` | いいえ | `player`, `channels`, `added` |
| `"client_options"` | いいえ | `player`, `options`, `before` |
| `"player_op_change"` | いいえ | `player`, `old_level`, `new_level` |
| `"player_loaded"` | いいえ | `player`, `timeout` |
| `"custom_click"` | いいえ | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | いいえ | `player` |
| `"player_slot_change"` | はい | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | いいえ | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | いいえ | `player` |

ホットリスタートで引き継がれたプレイヤーには、`"player_join"` の代わりに `"hot_restart_adopt"` が発火し、両方が発火することはありません。`how` は、プレイしたまま引き継がれたのか、もう一度コンフィギュレーションを通ったのか、トランスファーで一度離れて戻ってきたのかを示します。参加したことは誰にも知らされないので、メッセージはありません。

`"player_join"`、`"player_kick"`、`"player_quit"`、`"player_transfer"`、`"player_change_server"`、`"hot_restart_adopt"` の各ハンドラーには、ティックの予算が丸ごと割り当てられます。消費時間はそのプレイヤーの分にだけ計上され、プレイヤーの割り当てを使い切ってもハンドラーは省略されません。ハンドラーが自身の上限を超えた場合は、プラグインの障害として扱われます。

`"player_quit"` の中では、退出するプレイヤーを `entity_act` とインベントリからまだ変更でき、その内容はプレイヤーとともに保存されます。そこで倒されたプレイヤーは、戻ってきたときも死亡したままで、持っていたものはその場に落ちます。テレポート、`entity_damage`、`entity_add_effect` など、呼び出しの終了を待つ `entity_` 関数は届きません。

`"player_kick"` は `/kick` の対象になったオンラインのプレイヤーごとに、切断前に 1 回発火します。プラグインの `player_kick` では呼び出しが終わったあとに、`by_plugin` が真で発火します。キャンセルするとそのプレイヤーは接続したままになり、コマンドの結果には含まれません。変更した `reason` は切断画面とコマンドの応答の両方に表示されます。BAN、プロトコルエラー、管理 API による切断、接続の喪失では発火しません。

1.99 以降、読み取り専用の `cause` は `QuitCause` の値です。`let cause: u32? = e.get("cause")` で読み取れます。相手側が接続を閉じた場合や理由が不明な場合は `disconnected`、キックやアクセス禁止は `kicked`、タイムアウトは `timed_out`、パケットの処理失敗は `fault`、そのほかのサーバー側の判断は `server` です。ゲートがプレイヤーを解放したときだけ `transferred` になります。転送の要求、キックのキャンセル、再設定の開始だけでは退出イベントは発生しません。`message` を変更または省略しても `cause` は変わりません。

無操作が長く続いた場合は `idle`、同じアカウントが再びログインした場合は `replaced` です。プラグインの `connection_disconnect` はキックとして扱います。`/transfer` や `player_transfer` のあとはクライアントが自分で接続を閉じるため、`disconnected` になります。古いサーバーでは `e.get` は `none` を返します。今後のバージョンで理由が増えることがあるため、知らない値は `server` として扱ってください。

`"player_transfer"` は、`/transfer` やプラグインの `player_transfer` 呼び出しがプレイヤーを別のサーバーに送る前に発火します。キャンセルするとプレイヤーはここに残り、`/transfer` はその人を数えません。ハンドラーは `host` と `port` を変更できます。空のホスト名や、1 から 65535 の範囲外のポートを設定すると、元の値のままになります。ホットリスタート自身のトランスファーでは発火しません。

`"player_change_server"` は、プラグインの `player_change_server` 呼び出しがプレイヤーを[ネットワーク](../guide/network.md)内の別のサーバーに送る前に発火します。キャンセルするとプレイヤーはここに残ります。ハンドラーは `server` を変更できます。ネットワーク内の別のサーバーではない ID を設定すると、元の値のままになります。キックの後など、ネットワークがプレイヤーを入口のサーバーに戻すときには発火しません。このハンドラーからは `player_change_server`、`player_transfer`、`player_kick` を呼び出せません。

`net` スコープでは `player_kick` が要求をキューに入れます。コールバックが終了し、接続が元のスロットに戻るとイベントが発火します。キックのハンドラーはキックをキャンセルし、`player_transfer` でプレイヤーを別のサーバーに転送できます。どちらのハンドラーも `player_kick` を拒否しますが、`player_transfer` を拒否するのは転送のハンドラーだけです。

`"player_move"` は、プレイヤーの位置か向きを変える移動パケットをサーバーが受け入れるたびに、`"player_move_block"` より先に発火します。これがキャンセルされると `"player_move_block"` は発火しません。`to_yaw` と `to_pitch` はサーバーが保持する値で、ヨーは -180 から 180、ピッチは -90 から 90 です。乗っているときや寝ているとき、サーバーがテレポートの応答を待っている間の移動では発火しません。

API 1.96 から、`"player_teleport"` では `e.get<u32>("relatives")` で元の `TeleportRelative` フラグを取得できます。たとえば `TELEPORT_RELATIVE_X` が立っていると、クライアントは現在の X 座標に移動量を加えます。`player_move_by` は 9 個のフラグをすべて立てます。エンダーパールは `yaw` と `pitch` を立てます。ネザーポータル、エンドゲートウェイ、コーラスフルーツは、さらに速度の 4 個のフラグも立てます。エンドに入るときは、そこから `yaw` を除いたものになります。エンドから出るとき、エンティティへの `/tp`、その他のプラグインによるテレポートではフラグが立ちません。別のワールドへの `/tp` では位置フラグが立たず、`facing` を付けた `/tp` は移動の後にプレイヤーの向きを変えます。`to` は常に絶対座標で読み書きします。すべてのハンドラーの実行後に `to_world` が当初の移動先のワールドと異なる場合、サーバーは送信するパケットの位置フラグを 3 個とも解除します。どのハンドラーにも元のフラグが見えます。

`"tab_complete"` は、プレイヤーがコマンドの補完候補を求めたときに発火します。ハンドラーは `suggestions` を追加、削除、並べ替えできます。もとからある候補はツールチップを保ち、新しい候補にはツールチップがありません。そのあとサーバーは先頭の 1000 件を送り、どれもコマンドの同じ部分を置き換えます。`tooltips` を設定したハンドラーがすべてのツールチップを決めます。`from` と `length` で、候補が置き換えるコマンドの部分を変えられます。

`"player_chat"` は通常のプレイヤーチャットをサーバーがテキストフィルターに通した後、配信する前に、クライアントの予算で実行されます。キャンセルすると誰にも配信されません。プラグインのマスクはテキストフィルターの設定に関わらず、送信者以外の全員に適用されます。有効なマスクが設定されなければ、バニラのマスクは従来どおり設定に従います。署名された本文は変更されません。`shown` は本文に別の文言を添えます。プレイヤーごとに変えることもでき、クライアントは本文の代わりにそれを表示します（D3009）。

省略可能な `filter_mask` は複合タグで、`type` は `pass_through`、`fully_filtered`、`partially_filtered` のいずれかです。部分マスクの `mask` は long 型配列で、最下位ビットから順に UTF-16 コード単位を示します。無効なマスクはサーバーに無視されます。

一部のプレイヤーにメッセージを見せないようにするには、送信者を無視している全員など、プレイヤーハンドルのリストを `excluded_recipients` に設定します。送信者を入れることもできます。ハンドラーがリストを設定すると前のリストは置き換えられるので、先に読み取ってから追加してください。失効したハンドル、重複したハンドル、プレイヤーのものでないハンドルには効果がありません。

`"command_preprocess"` は、プレイヤーのコマンドの前に、そのプレイヤーのリージョンで実行されます。コンソールコマンドに対してはグローバルインスタンスでも実行され、その場合 `player` はありません。ハンドラーは `u64` を受け取り、両方を受けます。呼び出しに使うコンテキストはそのトークンから作ります。`player` がある場合は `RegionCtx { token: token }`、ない場合は `GlobalCtx { token: token }` です。キャンセルするとコマンドは実行されません。コンソールの `command` を変更するには `console` 権限が必要です。変更後の内容には、プレイヤーが入力する `/` を付けません。`/` で始まるように変更した `command` は、`//set` のようにその名前のコマンドがプラグインにある場合だけ実行され、なければ実行されません。

`"player_sign_command"` は、プレイヤーがクリックした看板の面で `run_command` アクションを実行するたびに、その直前にプレイヤーのリージョンで発火します。表面の場合、`front` は真です。看板でオペレーター機能が有効な場合に限ります。コマンドは看板の中心からゲームマスターの権限で実行されます。`command` を変更できるのは `console` を持つプラグインだけです。スラッシュの扱いは `"command_preprocess"` と同じです。キャンセルすると、その行と今回のクリックの残りのアクションが止まります。ハンドラーが失敗した場合、予算を使い切った場合、サーバーが受け付けないコマンドを残した場合も同じです。後続のハンドラーはキャンセルを取り消せず、取り消そうとすると `denied` が返ります。すでに実行された行や適用済みの染色、ハニカムの効果は残ります。処理中にこのプレイヤーのインベントリに書き込むと `conflict` が返ります。

`"block_command"` は、コマンドブロックまたはコマンドブロック付きトロッコがコマンドを実行する前に、グローバルインスタンスで実行されます。どれかは `pos` か `minecart` でわかります。1 行全体につき 1 回発火し、`execute` が実行する部分で再び発火することはありません。キャンセルするとコマンドは実行されず、ブロックの成功回数は 0 になります。`command` を変更するには、コンソールのコマンドと同じく `console` が必要です。ブロックが動くたびに発火し、毎 tick になることもあるため、ハンドラーは短くしてください。

`"player_bed_enter"` は、プレイヤーが眠るのを妨げるものがほかになくなった時点で発火します。起きたままにするにはキャンセルします。ゲームは理由を伝えないため、メッセージを送ってください。`"player_game_mode_change"` はゲームモードが変わる前に発火し、何が変えるのかは `cause` でわかります。別のモードにしたいハンドラーは、イベントをキャンセルしてそのモードを設定します。このイベントのハンドラーが `player_set_game_mode` で設定したモードについては、どのプラグインにも確認しません。

`"player_sign_change"` と `"player_book_edit"` は、プレイヤーが書いた内容が保存される前に発火します。別の内容を保存するには `lines`、`pages`、`title` を変更します。設定したテキストはサーバーのテキストフィルターを通りません。この 2 つと `"player_bed_enter"` はクライアントの予算で動き、そのためにハンドラーが飛ばされた場合は何も起こりません。 `cause` が `client` のときの `"player_game_mode_change"` も同じです。

`"player_custom_click"` を使うと、テキストやダイアログのボタンからプラグインを呼び出せます。プラグインの名前空間の ID を持つ `custom` クリックイベントを付けてください。クライアントはいつでも任意の ID と内容を送れるため、処理する前にそのプレイヤーに許されていることを確認してください。

ブロック、アイテム、エンティティの操作はクライアントの予算で実行されます。ブロックやエンティティの操作をキャンセルすると通常の処理を行いません。`"player_interact_entity"` ハンドラーでは、クリックされたエンティティを `entity_snapshot` で読み取れます。

API 1.110 以降、`"player_interact_entity"` ごとに `drop_leads` は `true` で始まります。`try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` で、リードを落とさずに接続を解除できます。フェンスの同じ結び目から複数のリードを切っても、ハサミの耐久値は従来どおり 1 だけ減ります。`true` なら通常のルールが適用され、クリエイティブモードで自分のリードを外しても何も落ちません。ディスペンサーや距離によるリードの切断には影響しません。結び目を殴るのは攻撃であり、このイベントではないため、リードは落ちます。滑空中にロケット花火を使ったプレイヤーのリードも同じです。

`"player_attack_block"` はブロックへの左クリックで、ブロックに何かが起こる前、つまり音符ブロックが鳴る、レッドストーン鉱石が光る、最初のひびが見えるより前に発火します。プレイヤーがブロックを掘り始めるたびに 1 回で、掘っているティックごとではありません。クリエイティブモードでは壊すブロックごとに届きます。ブロックに印を付けたり調べたりする道具や、音符ブロックを鳴らさないために使えます。ブロックを壊させないためには、`"player_break_check"` をキャンセルするか[範囲](worlds-and-blocks.md#protect-log-and-edit-a-world)を使ってください。改造されたクライアントは、始めていない採掘を終わらせることができるためです。クリエイティブモードでは、何も壊さない剣を手に持っているときにも届きます。キャンセルすると採掘は終わります。プレイヤーにはブロックとその中身がもう一度送られ、ほかの誰にもひびは見えません。本人のクライアントはボタンを押している間ひびを描き、サーバーはこれを止められません。ブロックが壊れたとクライアントが判断するとまた掘り始めるので、イベントも再び届きます。スペクテイターと、道具でそのブロックを壊せないアドベンチャーモードのプレイヤーは、`"player_swing"` しか送りません。

同じワールド内でプレイヤーをブロックに手が届かない場所へ移動させると、攻撃は止まります。別のワールドへの移動はクリックの処理後に行われます。攻撃を止めるには、イベントもキャンセルしてください。

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

クライアントはどちらの手でも `"player_use_item"` を送信できます。ブロックやエンティティへの操作が処理されなかった後にも届くため、空中を狙ったとは限りません。`hand`、`item`、`sneaking` を確認します。独自の動作には `handled` を true にします。`cooldown_ticks`（0～72000）を設定すると、`handled` の有無にかかわらず、アイテムの通常のグループでクールダウンが始まります。使用と同時に始まり、アイテム自身のクールダウンの代わりになります。キャンセルが優先され、その場合はクールダウンが始まりません。素手、観戦中、クールダウン中は発生しません。SDK の[アイテムのアビリティ](inventories.md#item-abilities)はこれらの確認を行います。

1.57 以降、使用を処理するハンドラーに `world_write` があれば、`after_use` で残りの使用回数を減らせます。アイテム ID と `use_cooldown` は変えず、個数も増やせません。空のコンパウンドで手を空にし、長さ 0 のバイト列で提案を取り下げます。提案したハンドラーが終了する時点で `handled` が true である必要があります。`Observe` にはサーバーが手の状態を確認する前の提案が届きます。使用がキャンセルされた場合や手に持つ物が変わった場合は編集とクールダウンの両方が破棄されます。ハンドラーがプレイヤーをテレポートさせた場合も残りの使用回数は減ります。
`handled` を設定するだけなら、アイテムはプレイヤーの手に残ります。アイテムを消費すると同時に報酬を渡す方法は[アイテム取引](inventories.md#spending-items-and-giving-rewards)を参照してください。

`"player_client_tick_end"` は、サーバーが `client_tick_end` パケットを処理するとき、プレイヤーの移動フラグをクリアする前に、そのプレイヤーのリージョンで発火します。サーバーの 1 ティックの間に、クライアントがこのパケットを複数回送ることも、一度も送らないこともあります。クライアントの予算を使い切ると、ハンドラーに通知が届かないことがあります。サーバーのワールドフェーズの終了を知るには `"tick_end"` を使います。

`"player_swing"` はサーバーが処理する前のスイング要求を通知します。メインハンド、空でなければそのアイテム、サーバー上のスニーク状態を示します。API 1.113 以降はキャンセルでき、他のプレイヤーには腕振りが見えなくなります。攻撃の強さはリセットされます。予算切れでハンドラーが飛ばされた場合、腕振りは表示されます。槍の突きと、アイテムやブロックを使うときの腕振りでは発火しません。`"player_slot_change"` で変更を拒否すると、アイテム使用を中断せずに元のスロットを再送します。スロットは 0～8 です。

`"virtual_interact"` は、プレイヤーが[パケットだけのエンティティ](virtual-objects.md)を攻撃または使用したことを、それをスポーンしたプラグインに通知します。`object` は仮想オブジェクトのハンドルです。攻撃の場合、`hand`、`hit`（エンティティからの相対位置）、`secondary`（スニーク中かどうか）はありません。3 つともクライアントがそう主張している値なので、重要なことは確認してください。

`"player_respawn"` は、エンドのクレジット後も含め、サーバーがリスポーンパケットを送る前に発火します。ハンドラーは保存されたスポーン地点を変えずに、今回のリスポーンの `world` と `at` を変更できます。`"player_change_world"` は、リスポーン時も含め、プレイヤーが別のワールドに入った後に発火します。

`"player_bed"` は、プレイヤーがベッドから出るときと、ベッドに横になる直前に発火します。使えないベッドでも発火し、その理由は `result` に入ります。`allows` を true にすると、それでも横になれます。false にすると起きたままです。ネザーのベッドは、ハンドラーが `explodes` を false にしない限り爆発します。`message` はプレイヤーに伝える内容です。キャンセルすると、メッセージも爆発もなく、起きたままです。

`"player_death"` は、プレイヤーが死亡しようとするときに、誰かに知らされる前、何かがドロップする前に、プレイヤーがいるリージョンで発火します。`source` はダメージタイプです。`attacker` は致命的なダメージを引き起こした接続中のプレイヤーで、`killer` はサーバーがキルを認めるプレイヤーです。この 2 つは別の人のことがあり、溶岩に突き落とされたプレイヤーには `killer` はいますが `attacker` はいません。`weapon` はその時点での `killer` の武器のスナップショットです。`direct` は、ダメージを引き起こした者がそのダメージを直接与えたかどうかを示すので、矢の場合は偽です。この 5 つのフィールドは、どれもないことがあります。

キャンセルすると、プレイヤーは `revive` の体力（ない場合は最大体力）で生き残り、死亡に伴うことは何も起こりません。キャンセルしなければ、`message` が全員に知らされ、`screen_message` を設定しない限り死亡画面にも表示されます。`keep_inventory` と `keep_level` の初期値はゲームルール `keepInventory` に従い、`drops` と `xp` は変えません。すべてを保持させるには、両方を有効にして `drops` を空にし、`xp` を 0 にします。一部のアイテムだけを保持させるには、それらを `drops` から `keep_items` に移します。他のプレイヤーには `sound` が聞こえます。イベントをキャンセルするか、このフィールドを外すと何も聞こえません。カーソルやクラフトグリッドにあったものは `drops` に入っていません。リスポーンまたは退出のときに落ち、`"item_spill"` がスタックごとに尋ねます。`drops` に追加したスタックについても同じです。ハンドラーが動く時点で、落ちるものはプレイヤーのインベントリからすでになくなっていて、そこに入れたものはリスポーンすると消えます。Java プラグインから作られたプラグインからは、まだすべて見えます。キャンセルできるのは、`api_version` が 1.193 以降のプラグインと、Java プラグインから作られたプラグインだけです。ほかのプラグインには `denied` が返ります。

このイベントは、消滅の呪いのアイテムが消えた後、何もドロップする前に発火します。`drops` はこれから落ちるインベントリと装備のスタックをスロット順に並べたもので、`xp` はこれからドロップする経験値です。`keepInventory` が有効（またはスペクテイター）のときは `drops` は空、`xp` は 0 です。`drops` を置き換えると地面に落ちるものが変わり、空のリストにすると何も落ちません。墓のプラグインはアイテムを保存したあとにこれを使えます。別のルートテーブルから出るアイテムは `drops` に含まれません。死亡はキャンセルできません。サーバー自身の死亡メッセージは、このイベントの前に送られることも後に送られることもあるので、順序を当てにしないでください。

### ブロック、アイテム、インベントリ {#blocks-items-and-inventories}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"player_break_check"` | はい | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | はい | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | いいえ | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | はい | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | はい | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | いいえ | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | はい | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | はい | `player`, `entity`, `item`* |
| `"orb_pickup"` | はい | `player`, `entity` |
| `"block_break_check"` | はい | `player`, `record` |
| `"block_break_committed"` | いいえ | `player`, `record` |
| `"item_pickup_committed"` | いいえ | `player`, `record` |
| `"world_restore_result"` | いいえ | `request`, `world`, `record` |
| `"item_consumed"` | はい | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | はい | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | いいえ | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | いいえ | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | はい | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | いいえ | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | はい | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | いいえ | `player`, `info`, `reason` |
| `"container_close"` | いいえ | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | はい | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | いいえ | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | はい | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | はい | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | はい | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | はい | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | はい | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | はい | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | はい | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | はい | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | はい | `world`、`pos`、`playlist`、`inventory`、`slot`、`next_disc`、`current_disc`? |
| `"sulfur_cube_swallow"` | はい | `player`、`entity`、`hand`、`old`?、`item`* |
| `"sulfur_launch"` | いいえ | `entity`、`world`、`pos`、`source`、`velocity`、`motion` |
| `"enchanting_prepare"` | はい | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | はい | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | いいえ | `player`, `changes` |
| `"menu_drag"` | はい | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | はい | `player`, `slot`, `item`*? |
| `"inventory_close"` | いいえ | `player` |
| `"swap_hands"` | はい | `player`, `main`*?, `off`*? |
| `"item_break"` | いいえ | `player`, `item`, `slot` |
| `"menu_result"` | いいえ | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | はい | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | はい | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | はい | `player`, `info`, `index` |
| `"trade_result"` | いいえ | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | いいえ | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | はい | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | はい | `player`, `info`, `recipe`* |
| `"recipe_place"` | はい | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | いいえ | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | はい | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) 硫黄キューブがプレイヤーの手からブロックを受け取ろうとしています。キャンセルすると両方のスタックがそのまま残ります。候補のアイテムを変更するには `world_write` が必要です。変更した場合、プレイヤーのスタックは減りません。キューブが空なら `old` はありません。`item` はブロック 1 個です。変更しなければ、クリエイティブモードを除き通常どおり 1 個消費します。代わりのブロックは所有者に紐付いておらず、装備スロットに収まり、`#minecraft:sulfur_cube_swallowable` に属し、`old` と異なる種類である必要があります。検査またはキャンセル権限のあるハンドラーが失敗すると、両方のスタックがそのまま残ります。呼び出し中はプレイヤーのインベントリが予約されます。地面からの拾得やディスペンサーは別処理です。

`"sulfur_launch"` (1.133) 強力な硫黄の間欠泉がエンティティに上向きの速度を加えました。プレイヤーを含め、実際に加速するたびに通知します。フィルターは打ち上げられたエンティティに適用されます。`pos` はブロックの位置、`source` は水面上の噴出口です。`velocity` は加わった速度、`motion` は加速後の速度で、単位はどちらもブロック/ティックです。落下距離の変化だけでは通知されません。そのティックでプラグインの時間が残っていない場合、呼び出しは省略されます。

`"jukebox_playlist_advance"` (1.73) ジュークボックスが真上のコンテナとレコードを交換する直前に発火します。キャンセルすると両方のスタックはそのまま残り、カーソルは選んだスロットにとどまります。前のレコードをもう一度再生する予定だった場合は、再生します。空の場合は次のティックで再試行できます。インベントリはこのハンドラー用の読み取り専用スナップショットです。交換をキャンセルできるハンドラーが失敗した場合も、交換は止まります。監視者はキャンセルできません。ハンドラーがコンテナやジュークボックスに加えた変更は、交換の後に反映されます。自分でレコードを動かしたい場合は先にキャンセルし、`Edit.set_slot` に `expect` を渡してください。判断できないときは、失敗させずにキャンセルしてください。失敗を繰り返すプラグインは無効になり、その後は交換がそのまま行われます。空のジュークボックスは 1 秒間に最大 20 回問い合わせます。ラージチェストでは、`inventory` と `slot` はジュークボックスの真上にある半分だけを表します。イベントに収まらないほどデータが大きいレコード（1 MiB 超）は、キャンセルできるハンドラーが登録されている間は動かず、そのハンドラーも呼ばれません。

`"player_break_check"`、`"block_break"`、`"player_mined"` には、クライアントが移動入力を報告している場合に `input_flags` が含まれます。ブロックが壊れるティック（二次破壊を含む）に読み取った、最後に報告された入力です: 前進 1、後退 2、左 4、右 8、ジャンプ 16、スニーク 32、ダッシュ 64。未定義の上位ビットは 0 になります。

`"item_damage"` はプレイヤーのアイテムの耐久値が減る直前に発火します。モブでは `"mob_item_damage"` が発火します。`asked` は元の消費量、`amount` はエンチャント適用後の消費量です。クリエイティブモード、壊れないアイテム、消費量がゼロになった場合には発火しません。キャンセルするか `amount` をゼロにすると、行動はそのまま続き、耐久値の減少を防げます。拡散では飛び道具ごとに耐久値を消費します。投げたトライデントはプラグインが消費量を増やしても耐久値が 1 以上残ります。

ディスペンサーや飛び道具が保持する武器のコピーでは発火しません。プラグインのライブ呼び出し中は、どちらの耐久値減少イベントも `item_mend` も発火しません。この 3 つのイベントの処理中は、`whole_world` があっても未読み込みのチャンクを読み込めません。

`slot` は `inventory_get` と同じ番号（0～40）で、カーソル上のアイテムなどインベントリ外では -1 です。`equipment` は装備スロット名です。`item_damage` と `item_mend` の処理中に対象プレイヤーのインベントリに `inventory_set` を使うと、現在は `STATUS_CONFLICT` が返ります。イベントのフィールドを使ってください。書き込めるのは、`follows = "paper"` のあるプラグインが動いている間だけです。その場合、スタックはアイテムが消耗または修理される前に入り、そのアイテム自身のスロットに入れたスタックは入れたときのまま残ります。それでも、プレイヤーが飲食を終えるところでは `STATUS_CONFLICT` が返ります。次の例では `minecraft:custom_data` の `heirloom:keep` が整数の 1 であるスタックの耐久値を最後の 1 だけ残します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` は経験値で修繕するたびに発火します。採掘で得た経験値では `orb` が省略されます。キャンセルするとプレイヤーが残りの `points` を受け取ります。`target` に別のインベントリスロットを指定すると、そこにある損傷したアイテムを修繕します。空のスロットか損傷がないアイテムの場合、全ポイントをプレイヤーが受け取ります。サーバーは `amount` を対象の損傷量までに制限します。通常の消費量を変更するには `left` をゼロから `points` の範囲で指定します。余った経験値は次のアイテムの修繕に使えます。変更により消費が無料になった時点、または 64 回目のイベントで処理を終えます。

`send_to` で対象を変えても、修繕量を指定するまで `Mend.amount()` は元のアイテムの修繕量を返します。通常、サーバーは新しい対象の損傷量を上限に `worth` の全量を使います。`amount` を指定すれば、経験値で賄える量を超えて修繕できます。消費量の端数は切り捨てるので、1 ポイント未満なら経験値を消費しません。

`item_mend` の処理中に `Mend.proposal(ctx)` が `event_mend_plan` を呼び出し、それまでの変更を反映した対象 `target`、損傷量を上限とした修繕量 `amount`、消費経験値 `spent`、残りの経験値 `left`、キャンセル状態 `cancelled` を取得します。`points` が 7、`worth` が 21 なら、11 の修繕に 3 を使い 4 が残ります。有効な対象では明示した残量が優先されます。キャンセル時や対象が無効な場合は全量が残ります。後続のハンドラーがこの案を変更できます。

確定した `mending` アクションでは、`MendSettlement.read(e)` が `player_action` から `mend_slot`、`xp_spent`、`xp_left`、`xp_source` を取得します。スロットは修繕時のインベントリ番号で、インベントリ外では -1 です。入手元は `orb` または `mining` です。残量は次の修繕や `player_experience_gain` より前に記録されます。耐久値が実際に回復した場合にのみ通知されます。古いホストや別のアクションでは `none` を返します。

このプラグインはスタックの `tinker:discount` が整数の 1 のとき、消費量の半分を小数点以下切り捨てで返します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

この 3 種類のイベントのいずれかにリスナーがある場合、対象のイベントはスタックとすべてのフィールドを含めて 1 MiB（1,048,576 バイト）以内に収める必要があります。NBT のデコード時のメモリ上限は 2 MiB です。サーバーがイベントを書き込めない場合や読み戻せない場合、リスナーには何も届かず、変更はキャンセル扱いになります。行動は続き、アイテムは変化せず、プレイヤーが残りの経験値を受け取ります。そのイベントにリスナーがない場合は通常どおり消費します。

`"player_item_wear"` は、プレイヤーのどのアイテムの耐久値が 1 ティックの間に減ったかをプラグインに通知します。エンチャントや修繕などの同ティック内の回復を反映した後、プレイヤーの次のプレイティックで発火し、正味の減少がないスロットは省かれます。`changes` はスロットごとに 1 つのコンパウンドが入るリストです。各コンパウンドには `slot`（プレイヤー自身のメニューの 0～45、カーソルは 46）、`item`（そのティックで最初に変化する前のスタック）、`max`、`left`（残りの耐久値、壊れた場合は 0）があります。次のプラグインは、道具が壊れそうなときに警告します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` は `"inventory_click"` の後、プレイヤーがインベントリのクラフト枠または作業台から完成品を取り出せるときに発生します。プレビューや何も取れないクリックでは発生しません。Shift クリックや Ctrl+Q では 1 回分ずつ順に通知されます。`recipe` はレシピ ID です。`result` を編集すると受け取る品が変わりますが、材料や残るアイテムは変わりません。明示的に捨てる場合は続いて `"item_drop"` が発生します。途中で 1 回でもクラフトや投棄をキャンセルするか、メニューを差し替えるか、プレイヤーのインベントリに書き込むと、クリック全体が破棄されます。ハンドラー自身の書き込みは残ります。 Shift クリック中に表示されたアイテムが入らなくなると、直前に承認された結果がまだ入るかを確認します。各回の承認は別々に必要です。

クラフトの成功回数を数えるには `"player_crafted"` を使います。アイテムの投棄の確認も含め、クリック全体が確定してから各回を順番に通知します。2 回目が取り消されると 1 回目も通知されません。各フィールドは読み取り専用です。`batch` は 1 から始まり、`batches` はこのクリックでの合計回数です。`result` は `"craft_item"` の変更を反映し、地図の処理や投げたアイテムの変更より前の出力です。インベントリに入ったことは保証しません。

`"player_trade"` と `"player_station_take"` は `"inventory_click"` の後、プレイヤーが村人や行商人との取引を成立させる前、または石切台、機織り機、製図台の完成品を取り出す前に発生します。取り出し 1 回ごとに、何も消費しないうちに発火します。Shift クリック、Ctrl+Q、ダブルクリックで複数回になる場合、`batch` が 1 から数えます。インベントリが満杯のとき、カーソルに完成品が収まらないとき、取引が在庫切れのときは発火しません。変更できるフィールドはありません。キャンセルするとクリックはそこで止まります。それまでに取り出した分は残り、プレイヤーにはメニューが再送されます。ハンドラーが商人の取引内容、ブロックのメニューでの選択、またはプレイヤーのインベントリ、カーソル、選択中のホットバースロット、メニュー、ワールド、ゲームモード、位置を変えた場合も同じで、ハンドラーが行った変更は残ります。プレイヤーを倒す処理や、商人またはブロックを取り除く処理は、クリック全体が終わってから行われます。その場合はイベントもキャンセルしてください。投げ捨てる完成品は、続いて `"item_drop"` を通ります。どちらもクライアントの予算で動き、そのためにハンドラーが飛ばされた場合、取り出しは拒否されます。`inventory_open_virtual` のメニューではどちらも発火しません。

プレイヤーが少なくとも 1 個拾えるときに `"item_pickup"` が発火します。`item` は提示されたスタック全体です。1.193 以降は、ハンドラーがここに別のスタックを入れると、代わりにそれが拾われます。キャンセルすると地面に残り、もう一度拾えます。受け渡しの前にインベントリの変更が適用されるため、許可されても実際に拾う数が減ったりゼロになったりします。エンティティの削除を予約する場合は拾得もキャンセルしてください。

API 1.108 以降、`remaining` は最初のハンドラーが動く前の状態から、地面に残る個数を予測します。インベントリを変更すると結果も変わることがあります。実際に入った個数は `"item_pickup_committed"` で確認できます。`show_pickup` を `false` にすると、拾った本人を含め、このアイテムを追跡する全員に回収アニメーションを送りません。初期値は毎回 `true` です。通常はスタックをすべて拾ったときだけアニメーションが送られます。非表示でも回収済みのエンティティは削除されます。クライアントは回収音をアニメーションと一緒に再生するため、非表示にすると音も鳴りません。

API 1.4 では、操作の記録が必要なプラグイン向けに `"block_break_check"`、`"block_break_committed"`、`"item_pickup_committed"` の 3 つのイベントが加わります。`events` と `action_audit` が必要です。記録からコンテナの中身や非公開のインベントリ情報が分かることがあるため、これらの情報を任せられないプラグインには、サーバー管理者が `action_audit` を拒否してください。

`"player_break_check"` を通過した後、シミュレーションの前に `"block_break_check"` が発火します。プレイヤーが直接行う採掘とプラグインからの要求が対象です。拒否や判定の失敗があれば取り除きません。拒否は取り消せません。保護プラグインが無効化されても、修正または削除して再起動するまで採掘は止まります。起動時に読み込みを確認してください。ハンドラーがなければ保護されません。

3 つのイベントには `player` と変更できない NBT コンパウンド `record` があります。呼び出し情報、`event_flags`、`event_cancelled`、プレイヤー名と UUID、設定、自分のデータの参照とログ出力ができます。事前判定ではキャンセルできます。確定後のイベントでは `event_cancel` は `denied` を返します。確定後のイベントだけが `persistence` でプラグインのデータを書き込めます。それ以外は `STATUS_WRONG_PHASE` になります。

- 共通の項目は `schema`（Int 1）、セッション内の `op`（Long）、`actor`（UUID 文字列）、`name`、`world`（ディメンション ID）、`tick`、`time`（Unix ミリ秒）です。確定後に限り、破壊と拾得に共通のセッション内連番 `sequence` が付きます。省略やサイズ超過による欠番があり得ます。連番だけでは履歴の完全性は保証されません。
- 破壊の `op`、`origin`、`secondary` は通常の判定と共通です。`pos`（整数 3 個）、`before`（ブロック状態）、存在すれば `before_entity` を含みます。事前判定は戦利品生成前です。`"block_break_committed"` には取り除いた時点の `after` と任意の `after_entity` が加わります。`spills` はコンテナの `slot` と生成したアイテムの `uuid`、`stack` を結び付けます。`complete` の対象は生成時に追跡した中身だけです。ブロック自体のドロップ、隣のブロック、その後の結合は含みません。
- `"item_pickup_committed"` はインベントリの個数が増えたときだけ発火します。`uuid`、元の `stack`、実際の取得数 `gained`、地面の残数 `remaining`、変更された `slots` を通知します。各行はプレイヤーメニューの `slot`、任意の `before`、`after` です。クリエイティブでは増えずに地面から消えることがあります。

API 1.5 で `"world_restore_result"` が加わりました。`world_restore` 呼び出しの結果です。呼び出したプラグインのグローバルインスタンスでだけ発火し、呼び出しの `request` 番号、`world` ハンドル、NBT コンパウンドの `record` を持ちます。購読には `action_audit` が必要です。プランと記録については[変更の復元](worlds-and-blocks.md#restoring-changes)を参照してください。

移動結果を知るには `player_teleport_request` を使います。返された番号を `"player_teleport_result"` の `request` と照合してください。エラーやコマンドの失敗があれば移動は破棄されます。サーバーは通常の引き渡しの後に 1 ティックあたり最大 16 件の依頼を処理します。不足するチャンクを地形キューに依頼し、最大 100 回再試行します。転送先を変更する場合は、その場でチャンクが利用できる必要があります。結果は後のグローバル呼び出しで届きます。再読み込みや無効化で古いインスタンスへの通知は終了します。`moved` は同じ場所への移動でもサーバーが位置を設定したことを表します。クライアントの応答は待ちません。保留中の依頼が 16 件を超えると、各依頼の試行は 1 ティックに 1 回より少なくなります。地形キューに空きがないときの試行は、1,200 回までは回数に数えません。依頼は数秒待つことがあるため、より新しいテレポートの移動先からプレイヤーを連れ去る場合があります。保留できる依頼は 1 人につき 8 件、サーバー全体で 256 件で、全プラグインの合計です。プレイヤーが死亡中またはリスポーン待ちの場合も `unavailable` になります。サーバーが停止すると、保留中の依頼は結果なしで終わります。今後のバージョンで理由が追加される可能性があるため、知らない理由は移動しなかったものとして扱ってください。

サーバーは `"player_profile_result"` を後のグローバル呼び出しで、[プロフィールを照会](players.md#account-profiles)したプラグインのインスタンスだけに送ります。キャッシュに結果がある場合も同じです。`request` を呼び出しが返した正の `i64` と照合してください。プラグインを無効化または再ロードすると、そのインスタンスへの配信は終了します。

ブロックを取り除く前に保護するには `"player_break_check"` を使います。プラグインが要求した破壊も対象です。最初の打撃ですでにブロックの効果が発動していることがあります。ハンドラーは照会、ログ出力、キャンセルができます。後続のハンドラーは先の拒否を取り消せません。

監視のみなら `events` だけで十分です。破壊を拒否できるハンドラーには `protect_mining` も必要です。ハンドラーが失敗すると、その破壊は拒否されます。不具合が続いてプラグインが無効になると、プラグインを修正または削除してサーバーを再起動するまで採掘できません。

API 1.47 以降、保護を目的としないプラグインは、`required: false` を指定すると、無効になった後もハンドラーなしで採掘を続けられるようにできます。

```calx
@on("player_break_check", required: false)
```

プラグインの実行中に呼び出しが失敗した場合は、これまでどおりその破壊が拒否されます。既定値は `true` で、ブロックを保護するプラグインはそのままにしてください。同じ優先度のハンドラーが二つある場合は、両方に `required: false` が必要です。API 1.47 より古いサーバーでは、ハンドラーがないと採掘は止まったままです。SDK の属性を使わない場合は、読み込み中に `event_set_required` を呼び出します。

判定にはプレイヤーの UUID とローカルのルールを使います。プラグインのデータや設定は読めますが、ここでは `permission_check`、インベントリ関数、他のサービスは呼び出せません。

追加の採掘を要求するには、API 1.2 のマニフェストに `events` と `mine_as_player` を指定します。リージョンで `"player_mined"`、グローバルで `"player_break_result"` を購読します。

API 1.4 以降では、`player_mined` ごとに `instant_xp` を有効にすると、キュー内の `xp` を直接受け取れます。各オーブの値ごとに修繕が先に適用されます。他のオーブはワールドに残ります。指定がない場合や道具が変わった場合、キューが利用できない場合は、通常どおりドロップします。手に持っている同じ道具の修繕では、元のリクエスト期限は変わりません。

サバイバルで採掘に成功し、`secondary = false` となるのを待ちます。リージョンで `try_break_as_player(player, world, pos, expected, origin)` を呼び、対象の正確なブロック状態と元の操作番号を渡します。最後にプレイヤーが直接採掘に成功してから最大 200 ティックだけ要求できます。対象とペースはプラグイン側で決めます。後続のティックでサーバーがプレイヤー、ワールド、リージョン、リーチ、ブロック、道具を再確認します。

プレイヤーが移動しても通常のリーチは有効です。リーチ外のブロックも続けて採掘するには、API 1.6 のマニフェストで `events` に加えて `mine_as_player` と `mine_from_origin` を要求します。これで、最初のブロックの中心から三次元で 16 ブロック以内に中心がある対象も採掘できます。管理者は `plugins/capabilities.toml` の `[plugins.<id>]` に `mining-origin-radius` (1～64) を書いて、プラグインごとに距離を変えられます。例: `mining-origin-radius = 32`。この設定で権限は付与されません。それ以外の値はログに記録され、16 が使われます。追加で採掘しても中心や 200 ティックの期限は変わりません。テレポートすると中断します。読み込み、リージョン、道具、保護のチェックも引き続き行われます。

API 1.6 の `player_break_result` で `reason = "denied"` かつ `check_failed = true` の場合、`player_break_check` または `block_break_check` の必須ハンドラーが失敗したか実行できませんでした。拒否だけではこのフィールドは付きません。オブザーバーのスキップでは設定されません。どの予算が原因かは示しません。

直接の採掘イベント、リージョンコマンド、またはそのプレイヤーに対して予約したタスクから要求します。道具の破損、起点の期限切れ、対象ブロックの変化により、直ちに `STATUS_CONFLICT` が返ることがあります。キューに入った後で対象が変わると結果は `stale` です。サーバーは最大 256 件をキューに保持し、1 ティックに最大 16 件処理します。

返された要求番号を記録します。結果は要求元のプラグインだけに届きます。`reason` が `mined` の場合だけ成功として数えます。追加の破壊には固有の `op` と元と同じ `origin` があります。新しい一連の要求を始めるときは `secondary = true` のイベントを無視してください。再読み込み時や無効化時には未処理の番号を破棄します。コールバックの実行予算を使い切ると結果が届かないことがあります。結果がなくてもブロックが残っているとは限りません。

**採掘の観測（API 1.9）。** マニフェストで `mining_observer` を要求します。`require-trusted-plugins=true` では、信頼済みプラグインでも管理者の明示的な許可が必要です。それ以外では、`deny` に書かれていない限り付与されます。読み取り専用です。履歴が保存されるのは、この権限を持つプラグインが動いている間だけで、なくなると破棄されます。プレイヤーのリージョンで `player_mining_views(player, after)` を呼び出し、初回はゼロ、以降は同じセッションとワールドの `next` を渡します。NBT の各ページには直近 128 件のうち最大 32 件が入ります。空のページで終了します。欠落や無効化、セッションやワールドの変更があれば、それまでの判断を破棄します。

各行は採掘操作か、送信キューに入った近くの表示更新です。近くとは、プレイヤーが最後に掘った位置から各軸 6 ブロック以内、その 3 ティック後までです。プラグインが変換や横取りをしたパケットや、偽のブロックを重ねたパケットは読み取られず、`invalidated` の行になります。受信や視認、意図の証拠にはなりません。不明なデータは不明として扱います。偽の鉱石が本物を覆う場合があります。ローカルのグループ ID が付くのはまばらな鉱脈だけです。全面モード、曖昧なグループ、原因不明の修正は除外します。`mining_visibility_settings()` と `mining_visibility_stats()` はグローバルまたはリージョンで読み取れます。20 ティックごとに更新されます。記録・再生時は統計を取得できません。アンチ X-ray がオンの場合は、`player_mining_views` と設定の 2 つの呼び出しも `not_found` を返します。プレイヤーに何が表示されたかは、記録に残らないタイミングに左右されるためです。設定の変更には再起動が必要です。

各行のフィールドは `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos` で、サーバーが把握しているものだけが入ります。`prior` と `current` は表示内容を `real`, `concealed`, `fake` 、`unknown` のいずれかで示します。`cause` は `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown` のいずれかです。おとりが取り除かれると、`prior` にはその `state`、鉱脈の `group`、下に貴重なブロックがなければ `underlay = "ground_only"`、チャンクが送信キューに入った `tick` が入ります。`kit.read_mining_views` でページをデコードできます。`type` は `start`, `stop`, `abort`, `mined`, `update`, `invalidated` のいずれかです。各行には `seq`、`gamemode`、`secondary`、`origin`、`restored` も入ります。`restored` は、隠されていたものが本来の姿で表示されたとき 1 です。表示内容には `packet`、`tick`、`source`（`single`、`section`、`chunk`、`chunk_repair` のいずれか）もあり、そのチャンクのパケットが記録されていれば `chunk_packet` も入ります。`fake` の場合は `mode`（`veins` か `full`）と `underlay` もあり、`ground_only` でなければ `mixed_or_unknown` です。無効化の後は `kind` と行の `cause` が `invalidated` になります。

**厳格な光線設定（API 1.9）。** 別の権限 `visibility_control`（付与の条件は同じ）があると、プレイヤーの地域で `player_visibility_profile(player)` と `player_set_visibility_profile(player, revision, profile, ticks)` を利用できます。読み取った直後のリビジョンを使います。`strict_supported` が有効な場合、`strict_rays` は 1〜1200 ティックの間予測を無効にします。次の計算後に確認してください。所有者は `ordinary` と 0 ティックで解除できます。プレイヤーがワールドを移動するかスペクテイターになったとき、プラグインが無効になるか権限を失ったとき、プラグインが再読み込みされたときにも終了します。共有のおとりの符号化は変わりません。変更の重複や記録不足では `cause` は不明です。時刻から行為者を推定しないでください。

**順序付きの一括処理（API 1.6）。** `events` と `mine_as_player` を宣言します。リージョンで `player_mined` を購読します。一括処理では `player_break_result` は届きません。プレイヤーが直接採掘した後、`queue_breaks(ctx, player, world, origin, targets, reserve)` を `calcite.kit` から呼び出すか、`break_blocks_as_player` を直接呼び出します。返されたチケットを保存してください。

重複のない 1～1024 個の `BreakTarget` に、位置 `pos` と実行時の正確な状態 `expected` を指定します。`parent` は独立した対象なら 0、依存する場合は面、辺、頂点のいずれかで接する先行ブロックの番号（1 始まり）です。そのブロックの採掘に失敗すると、子の結果は `blocked` になります。`reserve` はツールに残す耐久値の下限です。0 なら通常どおり消耗します。下限を保つために採掘が拒否されると `tool_reserve` になります。

サーバー全体で一括処理の対象を 4096 個までキューに入れられます。不正なリストは全体が拒否されます。有効なリストでも完了までに数ティックかかることがあり、一部だけ成功する場合もあります。元の 200 ティックの期限、チャンクの読み込み状態、リージョン、リーチ、ツール、保護の確認は各対象に引き続き適用されます。

キューは全プラグインで共有し、プレイヤーごとに最大 2048 個の対象を待機させられます。サーバーはプレイヤーを 1 ブロックずつ順番に処理し、各プレイヤーのチケットの順序を保ちます。チケットを分けても順番は増えません。キューが満杯の場合は、しばらく待ってから対象を減らして送信してください。拒否された要求はチケットなしで `budget_exceeded` を返します。待機しても元の期限は延長されません。プレイヤーが別のブロックを掘っている間も、そのプレイヤーのチケットは待機し、プレイヤーが自分でブロックを壊すと終了します。単独の要求は待機しません。

サーバーは全プレイヤーの破壊要求を 1 ティックあたり最大 32 件処理します。このうち単発の要求は最大 16 件です。大きな処理は複数のチケットに分けてください。親のインデックスは同じチケット内でのみ有効です。別のチケットで同じ枝を続ける場合は、親の結果が `mined` であることを先に確認してください。要求を追加しても 200 ティックの期限は延長されません。どの隣接ブロックを含めるかはプラグインが決めます。

次のティックからリージョンまたはグローバルで `poll_breaks(ctx, ticket, offset)` を呼び出すか、`break_batch_result` を直接読み取ります。`offset` は 0 から始めます。各ページの `results` には確定済みの結果が送信順に最大 64 件入ります。成功は `mined` のみですが、失敗も含めて `results.len()` 件分だけ進めます。空のページでは位置を変えず、次のティックまで待ちます。`complete()` が真になったら終了します。これはページの末尾が送信した対象の総数 `count` に達したことを示します。チケットはプラグインインスタンスごとに管理され、完了後 200 ティックで失効します。再読み込み後や期限切れの場合は `not_found` が返ることがあります。結果が見つからないという理由だけで再試行しないでください。

`"inventory_click"` はクライアントの予算で実行されます。キャンセルすると、すべて元の場所に残ります。クライアントはすでにアイテムを動かしているため、サーバーはクライアントが変更したと伝えた各スロットとカーソルのアイテムを送り直します。クリックの状態 ID が古い場合は、メニュー全体を送り直します。インベントリはメニューのスロット順の読み取り専用スナップショットで、ハンドラ内でのみ有効です。ウィンドウの外のクリックでは `slot` は -999 です。`carried` はカーソル上のスタックで、何もなければこのフィールドはありません。

`"recipe_book_place"` は、レシピ本がプレイヤーのアイテムを開いているクラフトグリッドまたはかまどに移す前に実行されます。この移動は `"inventory_click"` には届きません。キャンセルすると何も移りません。アイテムが足りない場合は不足分が表示されるだけですが、そのときも届きます。`all` は、入るだけ全部を求めるシフトクリックのとき true です。`inventory` には、`"inventory_click"` と同じく、開いているメニューのスロットが入ります。プレイヤーのアイテムをその場に固定するプラグインには、両方のイベントが必要です。プラグインの `crafting_transfer` が何かを移す前にも、そのアイテムで作られるレシピとともに実行されます。

`"player_attack_entity"` は、プレイヤーが届く範囲のエンティティを自分の手で攻撃する前に発火します。ほかのプレイヤー、額縁、防具立て、乗り物も含みます。飛び道具では発火しません。

`"player_block_contact"` 火やクモの巣など、イベントガイドに挙げた組み込みブロックにプレイヤーが触れたときに発生します。今後のバージョンで増えることがあります。キャンセルすると、その接触に対するそのブロックの反応だけを省きます。次のティックに同じブロックで再び発生することがあります。 火、火のついた焚き火、サボテン、中身のある大釜、クモの巣、粉雪、ハチミツブロック、気泡柱、スイートベリーの低木、ウィザーローズが対象です。対象は組み込みブロックだけで、プラグイン独自のブロックは含みません。今後のバージョンで増えることがあります。予算のためにハンドラーが省かれた場合も、ブロックは作用します。テレポートなど、ハンドラーがプレイヤーに行う変更は、その移動で触れたすべてのブロックが作用した後に反映されます。サーバーは効果をまとめる前に移動順に問い合わせます。液体との接触、タグによる落下の規則、進捗のためのブロックへの侵入判定はそのままです。クライアントは移動をローカルで予測することがあります。
`"player_spin_contact"` 回転中のプレイヤーが他のプレイヤー、Mob、防具立てを攻撃する直前に発生します。キャンセルするとその対象を飛ばし、同じティックで次の対象に当たることがあります。攻撃を許可すると通常どおり回転が終わり、移動方向が反転します。クライアント側では跳ね返りを予測することがあります。飛ばした対象が届く範囲にいる間は、ティックごとに再び発生します。予算のためにハンドラーが省かれた場合、その対象は飛ばされます。`player_spin_attack` で始めた回転でも発生します。回転そのものの攻撃では `"player_attack_entity"` は発生しないため、エンティティを保護するプラグインには両方のイベントが必要です。

`"player_boxes_changed"` は、このプラグインが `set_guards` でタグを付けた範囲にプレイヤーが出入りすると、方法を問わず、移動の後に1ティック最大1回発火します。タグは `calcite.world_tools` の `BoxesChanged.of(e)` で読めます。同じタグの範囲は1つの場所として扱います。キャンセルはできないので、止めるには範囲で `ACT_ENTER` か `ACT_LEAVE` を拒否します。

`"player_experience_gain"` は、プレイヤーがオーブを拾ったとき（`reason` は `orb`）と、`instant_xp` で採掘の経験値を受け取るとき（`mining`）に、修繕の分を差し引いてから発火します。`amount` は 0 以上の整数に変更でき、経験値ブーストなら 2 倍にします。キャンセルすると何も得られませんが、オーブは消費されます。ハンドラーが求めた変更は現在の処理の後に適用されます。コマンド、進捗、プラグインによる経験値では発火しないため、ハンドラーが経験値を与えても再び呼ばれません。

`"player_level_change"` は、原因を問わずプレイヤーのレベルが変わると、次のプラグインのバリアで発火します。その間の複数の変化は `old_level` から `new_level` への一つの変化として届くため、レベルが飛ぶことがあります。死亡してレベルを失った場合はリスポーン時に発火します。参加時には発火しません。

`"anvil_prepare"` は、1 番目のスロットに何かが入っている間、金床のどちらかのスタックか入力中の名前が変わると発火します。名前を入力すると、キーを押すたびに発火します。`result` はバニラで作られるもので、何も作られないときはありません。`cost` は必要なレベル、`materials` は 2 番目のスタックから使う個数、`limit` は高すぎるとみなすコストです。ハンドラーは 4 つすべてを変更でき、バニラでは何もできない場合にも `result` を設定できます。最後のハンドラーが残した内容が、プレイヤーがどのように取っても、メニューの表示、完成品を取って得られるもの、そのコストになります。`cost` を 0 にすると無料です。1 番目のスタックは必ずすべて使われます。バニラが何も作らない場合、`materials` の初期値は 2 番目のスタック全部です。キャンセルすると取れるものはなくなります。

バニラがエンチャントのレベルを上限に抑えた場合、`uncapped` は制限を外したアイテム、`uncapped_cost` はそのコストです。`uncapped_cost` は 32767 を超えることがあります。`calcite.enchanting` の `AnvilWork` で `lift_caps` を呼ぶと、そのアイテムを採用し、`cost` を 32767 以下に抑えます。この例では価格を 2 倍にし、支払い可能な上限を 60 レベルにします。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

40 レベル以上になると、クリエイティブを除き、`limit` にかかわらずクライアントはコストの代わりに「コストが高すぎます！」と表示します。プラグインはこの文字を変更できません。レベルが足りるプレイヤーは完成品を取れるので、コストが 40 以上の完成品には、メニューにある間だけツールチップの最後にコストを示す灰色の行が付きます。この表示で困る場合は、コストを 40 未満にしてください。

`"grindstone_prepare"` は、どちらかのスロットに何かが入っている間、砥石のスタックが変わると発火します。`xp_min` と `xp_max` は落とす経験値の最小値と最大値で、完成品を取るときにその間で抽選します。両方を同じ数にすると正確な量になり、0 にすると何も落としません。両方のスタックは必ずすべて使われます。このイベントは `calcite.enchanting` の `GrindstoneWork` で読み取ります。どちらの入力スロットにも、バニラと同じく耐久値が減るアイテムかエンチャントの付いたアイテムしか入れられません。

クライアントはバニラの完成品を予測します。変更後の完成品が届く前にクリックしても何も取れません。Shift クリックでスタックの一部だけが入る場合、残りを落とすのはプラグインが完成品の種類や内容、個数を変えたときだけです。価格だけの変更ではバニラと同じ動作になります。ハンドラーが失敗するとその変更は破棄されます。開始する時間がない場合は、後のティックで処理を開始できるまで完成品は出ません。プラグインの再読み込みや無効化で、開いているメニューも更新されます。仮想メニューではこれらのイベントは発火しません。

現在の `"smithing_prepare"` は、鍛冶のレシピが一致して完成品ができたときにだけ発火します。`recipe` と `result` は省略可能です。`calcite.enchanting` の `SmithingWork` で完成品を差し替えるか、`clear_result(ctx)` で空にできます。`template_cost` と `addition_cost` は 0 から各スロットに入っている個数まで指定できます。受け取るたびにベースを 1 個、他の材料を指定数消費します。リスナーがある場合、Shift クリックで 1 回分を受け取り、次の完成品は再判定します。変更した消費数を表示する欄はクライアントにありません。

金床、砥石、鍛冶台の準備イベントには、同じ大きなスタックが複数回含まれる場合があります。この 3 つのイベントにはコピーの分だけ余裕を持たせています。それでもサイズの上限を超えた場合、サーバーはハンドラーを呼ばず、警告を記録してバニラの完成品とコストを使います。警告はイベントの種類ごとに 1 回だけ記録されます。

`"enchanting_prepare"` は、エンチャントテーブルにアイテムがある間、アイテムかラピスラズリが変わると発火します。`offers` には 3 つの候補がすべて入ります。それぞれに、必要なレベル（`required_level`）、得られるすべてのエンチャント（`enchantments`）、プレイヤーに見せる 1 つのエンチャント（`clue` と `clue_level`）があります。最後のハンドラーが残した内容が、テーブルの表示と各ボタンで得られるものになります。バニラがエンチャントしないアイテムでは `enchantable` が false で候補もありませんが、ハンドラーは候補を作れます。キャンセルすると候補はなくなります。クライアントはボタン番号を送信します。押してからサーバーに届くまでに候補が変わると、そのボタンの新しい候補が適用されます。

ヒントは必ずその候補で得られるものです。ハンドラーが `enchantments` を変えてヒントをそのままにすると、サーバーがヒントを移します。意図的に別のエンチャントを見せることも、`clue` を空文字列にして何も見せないこともできます。何も見せない場合、クライアントはその候補のツールチップを表示しません。クライアント自身も、プレイヤーが 1、2、3 レベルと同じ数のラピスラズリを持っているかを確認するため、足りなければ候補を押せません。

`"enchanting_apply"` は、プレイヤーが支払える候補を選んだときに発火します。`required_level` は選択に必要なレベルです。表示するエンチャントがある場合は `clue` と `clue_level` で確認できます。ハンドラーはアイテム、付与する `enchantments`、実際に消費するレベル数 `levels` とラピスラズリの個数 `lapis` を変更できます。消費前にサーバーがプレイヤー、開いているメニュー、支払い条件を再確認します。キャンセルされた場合や確認に失敗した場合はエンチャントしません。両イベントは `calcite.enchanting` の `TableOffers` と `TableEnchant` で読み取ります。次の例では、30 個以上の本棚がテーブルに届くときに最後の候補へ修繕を加え、その候補で 5 レベルを消費します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

候補は、プレイヤーがエンチャントするたびに変わるシードから作られます。`player_enchantment_seed` で読み取り、`player_set_enchantment_seed` で設定すると、開いているテーブルは候補を作り直します。`"enchanting_apply"` のハンドラーが設定した場合は、新しいシードの代わりにそのシードが残ります。失敗したハンドラーの変更は失われます。プレイヤーに割り当てられたティックの時間が足りずハンドラーを実行できない場合、後のティックで実行されるまでテーブルに候補はなく、押しても何も起こりません。プラグインを再読み込みしたときや、サーバーがプラグインを無効にしたときは、開いているすべてのテーブルで再び発火します。

`"player_advancement_criterion"` は、ライブプラグインの呼び出し中を除き、サーバーが新しい達成条件を記録する前に発生します。キャンセルすると、その条件だけがスキップされます。プレイヤーはこれまでの進捗を維持したまま、後でその条件を達成できます。進捗全体を付与するとき、`/advancement` は未達成の条件をすべて試し、一つでも付与できればその進捗を1件と数えます。

`"player_advancement_awarded"` は、ある条件を満たして進捗を達成したときに発火します。報酬の付与と告知はその後で、遅れる場合があります。`advancement` は進捗のレジストリ ID、`criterion` は最後に満たした条件の名前です。進捗を取り消して再び達成すると、もう一度発火します。達成済みの条件を再度付与した場合や、`live_player_grant` などのプラグインのライブ呼び出し中に進捗を達成した場合は発火しません。

通常のクライアント用の時間予算が適用されます。予算を使い切ると、ハンドラーに通知が届かないことがあります。このイベント中に対象プレイヤーのインベントリに対して `inventory_set` を呼び出すと、`STATUS_CONFLICT` が返ります。インベントリの変更はアクションの完了後に実行するように予約してください。

API 1.4 では画面を開き直さずにボタンを更新できます。`events` と `virtual` で `"virtual_menu"` を購読します。`inventory_open_virtual` を呼んだコールバック内で `inventory_track_virtual(inventory, key)` を一度だけ呼び、返された `view` をプレイヤーの UUID と一緒に保存します。別のプレイヤーが同じ `key` を使っても構いません。

`opened` を待ちます。`click` のスナップショットは読み取り専用です。同じプレイヤーのリージョンコールバックで `inventory_edit_virtual(player, view)` と `inventory_set` を使い、`world_write` 権限で上部の `size` スロットだけを変更します。サーバーはウィンドウとカーソル上のスタックを保ったまま変更を一括で適用します。書き込みやコールバックの失敗時には編集を破棄します。`inventory_click` をキャンセルすると所有者にクリックは通知されません。`inventory_set_virtual_interactive` でプレイヤーがアイテムを動かせるメニューでは、`click` はアイテムが動いた後に届き、`closed` にもメニューのスロットの内容を持つ `inventory` があります。一つのビューで保留できるのは編集か終了のどちらか一件です。サーバーが処理するまで、後続のハンドラーには `STATUS_CONFLICT` が返ります。ハンドラーが失敗したり編集が破棄されたりした場合は、次のハンドラーが再試行できます。

`inventory_close_virtual(player, view)` でメニューを閉じます。`closed`、`rejected` または再読み込み時にビューを破棄します。切断後は `uuid` しかない場合があります。インベントリのハンドルを次のコールバックに持ち越さないでください。プレイヤーの切断時や `"hot_restart_adopt"` を受け取ったときは、保存したビュー ID を破棄してください。サーバーの再起動後は使えません。

`"block_break"` は、それが引き起こした進捗の報酬が、プラグインのコマンドや別のプレイヤーへの変更など、サーバーが取り消せないことを実行した場合はキャンセルできません。その時点でブロックはすでになく、報酬も実行済みなので、`Event.cancel` は `denied` を返します。ブロックの破壊が、プラグインが `"block_rules"` で取得したブロックを更新する場合も、サーバーは破壊の前にそのプラグインに問い合わせられないため、キャンセルできません。`drops` と `xp` はまだ変更できますが、チェストの中身やかまどの経験値のように、その種類のものがすでに一部出現している場合は変更できません。`ctx.event_flags()` で事前に確認できます。Paper 向けに作られたプラグインには、壊れないブロックについても届きます。剣のように、クリエイティブのプレイヤーが持っているものでは壊せない場合は最初からキャンセルされた状態で、ゲームマスターにしか壊せない場合は `stays` 付きで届きます。前者は、いずれかのプラグインがキャンセルを取り消すと実際に壊れ、その時点でほかのすべてのプラグインにも通常どおり届きます。壊れないものは、ほかのプラグインには届きません。

`"block_place"` は操作と設置の判定後、ブロックを書き込んだりアイテムを消費したりする前に発生します。`pos` は設置先、`against` はクリックしたブロック、または水上で狙ったブロックです。キャンセルすると、設置によるワールドや手持ちのアイテムの変更はありません。有効な `state` はアイテムの状態を置き換えます。無効な状態や、ベッドやドアのような複数ブロックの設置に対する変更は無視されます。ブロックエンティティを持つブロックでは、アイテムが与えるそのデータが `data` に入ります。ハンドラーはこれを変更でき、ブロックは設置されたあとに受け取ります。

`"item_drop"` は、プレイヤーが手、バンドル、カーソル、メニューのスロットからスタックを捨てる前に発火します。クリエイティブも対象です。クリックの場合は `"inventory_click"` で許可された後に発火します。キャンセルすると元のアイテムを残し、メニューを再送します。クリエイティブで新しく作るアイテムをキャンセルしても、インベントリには何も追加しません。`item` を編集すると地面に落ちるスタックが変わります。元の場所からは当初の個数を取り出します。死亡時のドロップとメニューを閉じたときの返却は別の処理です。ハンドラーが元のスロットに同じアイテムを書き戻した場合も、サーバーは保留中のドロップを取り消します。メニューのクリックでは、処理結果を書き戻すプレイヤーの全スロットが対象です。

通常のコンテナでは、`"container_open"` はルートテーブルからアイテムが生成された後、メニューを開く前に発火します。チェスト付きトロッコなど、ブロックでないコンテナでは `pos` はありません。`inventory` ハンドルはそのハンドラー内だけで有効です。`inventory_size` と `inventory_get` で読み取れます。ブロックのコンテナ、エンダーチェスト、インベントリ付きの乗り物では、プレイヤーがスペクテイターでなければ観測専用でないハンドラーは `inventory_set` も使えます。後続のハンドラーは保留中の変更を参照できますが、変更はメニューが開いた場合にだけ適用されます。キャンセルするとメニューは開かず、プレイヤーのインベントリが再同期され、生成済みのアイテムはそのまま残ります。

**戦利品の予約（API 1.62）。** `plugin.toml` のトップレベルで `reserved_loot` 権限を要求し、ルールを 1～32 件指定します。各ルールにはブロックエンティティ ID と、末尾が `/` のルートテーブルのディレクトリを指定します。

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

ルールに一致し、まだアイテムが入っていないチェストと樽が予約の対象です。ホッパーやホッパー付きトロッコではアイテムを出し入れできません。ラージチェストの両側が読み込まれていて片側だけが一致する場合は、通常どおり共有されます。同じ種類のブロックで複数のプラグインが予約するルートテーブルのディレクトリが重なる場合や、予約したプラグインに開く操作を承認できる `"container_open"` のハンドラーがない場合、Calcite は読み込み時に警告を出します。優先度が `Observe` のハンドラーでは承認できません。どちらの場合も、該当するコンテナは開けません。

**ブロックを保護してください。** 採掘や爆発で予約済みのチェストや樽が壊れると、戦利品は一切ドロップせず、そのブロックのルートテーブルが消え、どのプレイヤーも戦利品を入手できなくなります。`"block_break"` がキャンセル可能な場合はキャンセルします。破壊を事前に拒否するには、`protect_mining` 権限で `"player_break_check"` を使います。`"explosion"` では `power` を変更せず、`blocks` から対象のブロックを除外します。

API 1.62 以降、予約済みのブロックの `"container_open"` には `pos` が含まれ、`reserved_by` に予約したプラグインの ID が入ります。すべてのハンドラーに空の読み取り専用インベントリが渡されます。`loot_action` を設定できるのは予約したプラグインだけです。保存済みのビューを再開するには `LOOT_ACTION_RESUME`（1）、このプレイヤーの戦利品を抽選するには `LOOT_ACTION_ROLL`（2）を指定します。要求を取り下げるには `LOOT_ACTION_NONE`（0）に戻します。

2 回目の呼び出しは予約したプラグインだけに届きます。`loot_action` と `loot_result` はいずれも列挙型 `LootAction` です。2 回目は `loot_result` に承認された操作が入ります。読み取り専用インベントリはビューを再開する場合は空で、抽選した場合は新しい戦利品が入っています。ブロックのルートテーブルは残ります。プレイヤータスクで追跡対象の仮想メニューを開いてください。予約したプラグインには、自分の予約メニューの `"container_open"` は届きません。メニューが開いたことを確認するには、`phase` が `opened` の `"virtual_menu"` を待ってください。ほかのプラグインは仮想メニューを開く操作も `"container_open"` で拒否できます。この呼び出しには `pos` が含まれず、`loot_action` の設定も不要です。

既定では、予約したプラグインが追跡する取り出し専用の仮想メニュー（`take` が 0 以外で `put` が 0）のすべてがチェックの対象です。`inventory_track_virtual` に渡すキーで対象を絞るには、`plugin.toml` のトップレベルで `reserved_loot_view = 7` や `reserved_loot_view = [7, 9]` のように指定します。指定できるキーは 0 以上の整数で、1～32 個です。

同じメニューでアイテムを預ける操作と取り出す操作の両方を保護するには、`plugin.toml` のトップレベルに `reserved_loot_deposits = true` を設定し、`reserved_loot_view` にキーを明示します。これで、指定したキーを持つ追跡対象のメニューのうち、`put` と `take` のマスクがどちらも 0 以外のものにも同じチェックが適用されます。既定値は `false` です。このキーには `api_version = "1.70"` が必要です。それより古いサーバーもプラグインを読み込みますが、このキーを無視し、確認なしで預け入れを許可します。これを防ぐには、`ctx.abi_version()` が `0x10046` (1.70) 未満の場合に、プラグインの読み込みを失敗させてください。

双方向メニューの所有者だけに届く `loot_prepare` 呼び出しでは、`inventory` でクリック後の上段スロットの状態を読み取り専用で確認できます。保存できない場合はクリックを拒否してください。このプレビューは移動の確定を意味しません。

API 1.62 以降、これらのメニューの `"inventory_click"` では `reserved_by` と `reserved_view` を確認します。`loot_approve = true` を設定できるのは予約したプラグインだけで、両方の呼び出しで設定する必要があります。ほかのチェックを通過すると、そのプラグインだけに `loot_prepare = true` を含む 2 回目の呼び出しが届きます。承認する前にアイテムの移動が保留中であることを記録します。どちらの呼び出しでも、処理を戻す前に `loot_approve = false` にすれば承認を取り消せます。対応する `"virtual_menu"` 通知で実際のスロットの内容を保存してから次のアイテムの移動を許可します。プレイヤーがテレポートした場合など、この通知が届かないときは、次のクリックの最初の `"inventory_click"` 呼び出しで `inventory` に現在のスロットが入っています。`closed` フェーズには最終的なスロットが入っています。

予約済みのコンテナを開く際もクリックする際も、拒否された場合、承認がない場合、または拒否権を持ついずれかのハンドラーでエラーが発生した場合は、操作が中止されます。

処理が集中するティックでは、予約済みのコンテナを開く操作やそのメニューでのクリック、予約したプラグインがプレイヤー向けに一度だけ実行するタスクを、Calcite が後のティックに回すことがあります。待機中の操作の順序は接続ごとに保たれます。古い状態に基づく Shift クリックで、プレイヤーのインベントリからアイテムを預けたり、すでに内容が変わったメニューのスロットから取り出したりしようとすると、Calcite はその操作を拒否します。

`container_open`、`inventory_click`、`virtual_menu` の処理でプレイヤー一覧に操作した本人しかいなくてもよい場合に限り、`plugin.toml` に `inventory_events_actor_only = true` を設定します。一斉配信時にこの設定が必要なのは、そのイベントを購読する有効なプラグインだけです。

`"container_close"` は、仮想メニューを含む開いたメニューを閉じるときや別のメニューに切り替えるときに 1 回発火します。切断時は `"player_quit"` より先に発火します。読み取り専用の `inventory` には閉じる時点のコンテナのスロットだけが含まれ、ハンドラーが終了すると無効になります。このハンドラーでは閉じる操作をキャンセルしたり、仮想メニューを開いたりできません。メニューを開く操作が拒否された場合や、プレイヤー自身のインベントリを閉じた場合は発火しません。

`"container_closing"` はその前に発火します。メニューはまだ開いていて、スロットとカーソルのものはすべてそこにあります。`menu_info` と `inventory_find` でそのままの状態を読み、`inventory_set` で変更できます。ハンドラーが取り出したものは、プレイヤーがサーバーから抜けるときも、プレイヤーには戻りません。閉じる操作はキャンセルできず、ハンドラーが開いたメニューはその後に開きます。

### エンティティ {#entities}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"player_natural_spawning"` | はい | `player`, `world`, `radius`* |
| `"entity_construct"` | はい | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | はい | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | はい | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | いいえ | `entity`, `world` |
| `"player_shear"` | はい | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | はい | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | はい | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | はい | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | はい | `entity`, `player` |
| `"entity_breed"` | はい | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | はい | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | はい | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | いいえ | `entity`, `reason` |
| `"entity_left"` | いいえ | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | はい | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | はい | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | はい | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | はい | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | はい | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | はい | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | はい | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | いいえ | `player`, `effect`, `active_again` |
| `"player_action"` | いいえ | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | いいえ | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | いいえ | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | いいえ | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | いいえ | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | いいえ | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | はい | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | はい | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | いいえ | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | いいえ | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | いいえ | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | はい | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | はい | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | はい | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | はい | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | はい | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | はい | `entity`, `target`*? |
| `"entity_combust"` | はい | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | はい | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | はい | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | はい | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | いいえ | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | はい | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | はい | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | はい | `entity`, `owner` |
| `"creeper_charge"` | はい | `entity`, `bolt`? |
| `"entity_knockback"` | はい | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | はい | `entity`, `at` |
| `"item_merge"` | はい | `entity`, `target` |
| `"potion_splash"` | はい | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | はい | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | いいえ | `player`, `hand`?, `saves`* |
| `"slime_split"` | はい | `body`, `world`, `count`* |
| `"stand_swap"` | はい | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | はい | `entity`, `had`, `air`* |
| `"merchant_offer"` | はい | `entity`, `offer`* |
| `"xp_bottle"` | いいえ | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | はい | `entity`, `targets`* |
| `"entity_moved"` | はい | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | はい | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | いいえ | `entity`, `hand`?, `saves`* |
| `"object_damage"` | はい | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | はい | `body`, `world`, `pieces` |
| `"armor_stand_death"` | はい | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | はい | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | いいえ | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | はい | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | はい | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | はい | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | いいえ | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | はい | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | はい | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | はい | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | はい | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | はい | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | はい | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | はい | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | はい | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | はい | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | いいえ | `entity`, `world` |
| `"entity_track"` | はい | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | いいえ | `entity`, `world`, `changes` |

`"entity_add"`、`"entity_left"`、`"vehicle_move"`、`"portal_touch"` は、ティックの終わりに、そのティックで起きたことについて発火します。`"entity_left"` のエンティティはそのときもういないため、`body` を読んでください。`"entity_coming"` と違い、`"entity_add"` はチャンクと一緒に読み込まれたものや、ほかのディメンションから来たものでも発火します。

次のプラグインバリアで `"entity_target"` はモブのターン中の最初の変更前のターゲットと現在のターゲットを比較します。同じなら発火しません。キャンセルすると以前のターゲットがまだ有効なら復元し、無効ならターゲットを解除します。すでに行った攻撃は取り消せません。

ダメージの原因は、イベントがそれを指すときにはもういないことがあります。当たった雪玉、割れたポーション、爆発した TNT などです。そのハンドルで呼び出しても何も見つからないため、何だったかは `gone` を読んでください。

`"player_lunge"` は、プレイヤーの槍が持ち主を押し出す直前に発火します。突きそのものの結果が出た後で、槍の耐久値が減ったり、空腹が進んだり、音が鳴ったりする前です。満腹度が足りないときなど、押し出さない突きでは発火しません。モブの突きでも発火しません。

`"entity_air"`、`"vehicle_move"`、`"portal_touch"`、`"player_exhaustion"` は、対象のエンティティごとに毎ティック発火することがあります。これらのハンドラーは短時間で終わるようにしてください。

`"entity_go"`、`"mob_move"`、`"vehicle_meet"`、`"vehicle_tick"` は、存在するモブや乗り物ごとに毎ティック発火することがあります。必要なときだけ登録してください。最初のもの以外はティックの終わりに発火し、`"entity_track"`、`"equipment_change"`、`"player_statistic"` も同じです。これらをキャンセルすると、起きたことが元に戻るか、次のティックから反映されます。

`"entity_act"` は、モブ、プレイヤー、そのほかのエンティティがすることのうち、専用のイベントがないものを扱います。何をするかは `act` に入り、ほかのフィールドの意味はそれによって変わります。この表で `*` が付いたフィールドは変更できます。

| `act` | 起きること | フィールド |
| --- | --- | --- |
| `fall_in_love` | プレイヤーが動物に餌をやり、繁殖できるようになります。 | `other`：プレイヤー。`amount`*：何ティック続くか。 |
| `fertilize_egg` | カメ、カエル、スニッファーが交配し、卵を産むようになります。 | `other`：相手。`amount`*：もらえる経験値。`data`：`breeder`、餌をやったプレイヤーの UUID。 |
| `go_home` | カメが、卵を産む砂浜へ向かいます。 | |
| `dig` | カメが巣を掘り始めます。 | `at`：場所。 |
| `lay_eggs` | カメが卵を産みます。 | `at`：場所。`amount`*：個数。 |
| `regrow_wool` | 草を食べたヒツジの毛が元に戻ります。 | |
| `dye` | プレイヤーがヒツジやペットの首輪を染めます。 | `other`：プレイヤー。`word`*：色。 |
| `sit_down`、`stand_up` | ペット、キツネ、パンダが座るか、立ち上がります。 | |
| `tell_death` | ペットが死に、飼い主に伝わる直前です。 | `other`：飼い主。`data`*：`message`、伝える内容。 |
| `enter_block` | ミツバチが巣に入ります。 | `at`：巣。 |
| `change_career` | 村人が職業に就くか、職業を失います。 | `word`*：職業。失うときは `minecraft:none`。 |
| `restock_trade` | 村人が取引を補充します。 | `data`：取引。 |
| `get_angry` | ゾンビピグリンが怒ります。 | `other`：怒る相手。`amount`*：何ティック続くか。 |
| `fall_asleep`、`wake_up` | コウモリが眠るか、目を覚まします。 | |
| `shiver`、`warm_up` | ストライダーが冷えるか、温まります。 | |
| `ready_potion`、`drink_potion` | ウィッチがポーションを取り出すか、飲み終えました。 | `data`*：ポーション。 |
| `throw_potion` | ウィッチがポーションを投げます。 | `other`：投げる相手。`data`*：ポーション。 |
| `notice_stare` | エンダーマンが、プレイヤーに見つめられているか確かめます。 | `other`：プレイヤー。`amount`*：気にするなら 1、そうでなければ 0。 |
| `escape` | エンダーマンが自分でテレポートしました。 | `at`：元の場所。`word`：理由。`runaway`、`stare`、`indirect`、`critical_hit` のどれか。 |
| `cast_spell` | エヴォーカーかイリュージョナーが呪文を唱えます。 | `word`：呪文。 |
| `ignite` | プレイヤーがクリーパーに着火します。 | `other`：プレイヤー。`amount`*：爆発までのティック数。 |
| `puff` | フグが膨らむか、縮みます。 | `amount`：膨らみ具合、0 から 2。`was`：前の膨らみ具合。 |
| `choose_container` | カッパーゴーレムが、向かう容器を選びます。 | `at`：容器。 |
| `judge_item` | カッパーゴーレムが、持っているアイテムを容器に入れるか確かめます。 | `at`：容器。`data`：アイテム。`word`*：`yes` か `no`。 |
| `suspect` | ウォーデンの誰かへの怒りが変わります。 | `other`：怒る相手。`amount`*：怒りの大きさ。`was`：前の大きさ。 |
| `appear` | エルダーガーディアンがプレイヤーの画面に現れます。 | `other`：プレイヤー。 |
| `spring_trap` | スケルトンホースの罠が作動します。 | |
| `phase` | エンダードラゴンが別のフェーズに移ります。 | `amount`*：フェーズの番号。`was`：前の番号。 |
| `load_crossbow` | モブかプレイヤーがクロスボウに装填しました。 | `word`：`mainhand` か `offhand`。`amount`*：0 にすると弾が減りません。`data`：クロスボウ。 |
| `pose` | モブかプレイヤーの姿勢が変わりました。キャンセルはできません。 | `word`：姿勢。`amount`：その番号。`was`：前の番号。 |
| `stick_arrows` | モブかプレイヤーに刺さっている矢の数が変わります。 | `amount`*：本数。`was`：前の本数。 |
| `damage_item` | モブが身に着けているものの耐久値が減ります。 | `word`：スロット。`amount`*：減る量。`data`：アイテム。 |
| `ride_jump` | ウマかラクダが、人を乗せてジャンプします。 | `other`：乗っている人。`amount`：強さ。 |
| `merge_orb` | 経験値オーブが別のオーブを取り込みます。 | `other`：取り込まれるオーブ。 |
| `explode` | ロケット花火が爆発します。 | `at`：場所。 |
| `name` | プレイヤーが名札でエンティティに名前を付けます。 | `other`：エンティティ。`data`*：`name`。`amount`*：0 にすると、それでも自然に消えることがあります。 |
| `lock_age` | プレイヤーが子どもの動物の成長を止めるか、また成長するようにします。 | `other`：動物。`amount`：1 か 0。`word`：手。`data`：アイテム。 |
| `change_frame` | プレイヤーが額縁に何かを入れるか、回すか、取り出します。 | `other`：額縁。`word`：`place`、`rotate`、`remove` のどれか。`data`*：アイテム。 |
| `smash` | プレイヤーが落下してからメイスでエンティティを攻撃します。 | `other`：エンティティ。`amount`*：強打になるなら 1、そうでなければ 0。`data`：メイス。 |
| `lower_shield` | 攻撃でプレイヤーの盾が使えなくなります。 | `other`：攻撃した側。`amount`*：何ティック続くか。 |
| `ready_arrow` | 弓かクロスボウが、プレイヤーの持つ矢を選びます。 | `data`：矢。キャンセルすると次の矢になります。 |
| `reset_cooldown` | 攻撃のあと、プレイヤーの攻撃がまた溜まり始めます。 | `other`：攻撃した相手。`amount`：どれだけ溜まっていたか、0 から 1。 |
| `wait_for_xp` | プレイヤーが次のオーブを拾うまで待ちます。 | `amount`*：ティック数。 |
| `spectate`、`stop_spectating` | スペクテイターが、エンティティの視点で見始めるか、見るのをやめます。 | `other`：エンティティ。 |

`"entity_go"` は、モブの移動について同じことをします。`act` は `find_path`（`at` は行き先、`other` は追っている相手）、`jump`、またはスライムがする `wander`、`swim`、`chase`（`other` は相手）、`turn`（`amount`* は向き、度）です。

見つめられたとき、呪文、スライムの進み方のように、モブが何度も確かめるものがあります。その場合、答えはそのモブの次のティックから反映されます。

`"entity_coming"` は、エンティティがワールドに入るときに発火します。どのプレイヤーにもまだ見えておらず、ハンドルを使って変更できます。キャンセルすると、エンティティはワールドに入りません。その場合、別のモブに変わるはずだったモブは元のまま残り、エンティティを置いたり投げたりするために使ったアイテムは減りません。`spends` を false にすると、投げたアイテムが減りません。チャンクと一緒に保存または生成されたものと、ほかのディメンションから来たものでは発火しません。プラグインの呼び出しがその場でスポーンさせたものでは、呼び出しが終わったときに発火します。そのときにはすでにワールドにいて、キャンセルすると取り除かれます。

`"mob_target"`、`"mob_pickup"`、`"entity_combust"`、`"entity_interact"`、`"creeper_charge"`、`"vehicle_damage"`、`"hanging_break"` は、実際に起きる前に発火するため、キャンセルするとすべて元のままです。同じことがすぐにまた起きる場合があります。火の中に立つモブは毎ティック燃える時間が延び、ターゲットを持てなかったモブはまた探します。プレイヤーは火に入って1秒後に燃え始め、`"entity_combust"` はその時点から発火します。これらのハンドラーは短時間で終わるようにしてください。

`"entity_mount"` と `"entity_leash"` は、始まるときと終わるときの両方で発火します。乗り手が降りるのを止めると、テレポートもされません。死んだプレイヤーは、戻ってくるときに降ります。死んだモブ、乗り物がなくなった乗り手、伸びすぎたリードは、ハンドラーの結果にかかわらず外れます。

`"entity_knockback"` は、攻撃や爆発がモブやプレイヤーを押す前に発火します。1回の攻撃で、攻撃そのものと、ダッシュやエンチャントとで2回押すことがあり、そのたびに発火します。動きに加わる量を変えるには `push` を設定します。

`"entity_damage"` は、プレイヤーかモブがダメージを受ける直前に発火します。その攻撃に対する無敵はなく、盾、防具、ダメージクールダウンはまだ何も処理していません。キャンセルすると攻撃はなかったことになり、ダメージ、押し出し、音、クールダウンのどれも生じません。`amount` は、盾と防具で軽減される前のダメージです。`knockback` はダメージに伴う押し出しで、0.4 か 0 です。ダッシュ、エンチャント、爆発による追加の押し出しは含みません。どちらにも 0 以上の有限の値を設定します。`guards` は、盾、防具、効果、エンチャントがこれから `amount` から引く分です。`final` を設定すると、ちょうどその量が減ります。クールダウンが無視する攻撃では発火しないので、溶岩の中にいてもティックごとには発火しません。クールダウン中のより強い攻撃では、`amount` は前回の攻撃を超えた分だけです。その後の攻撃は、ハンドラーが何を変えても、届いたときの攻撃と比べられます。プラグインが `entity_damage` で与えるダメージでも、[live インスタンス](live-instance.md)が与えるダメージでも発火します。ただし後者は、そのインスタンスのプラグイン自身では発火しません。`/kill` と奈落でも発火するので、すべての攻撃をキャンセルするハンドラーはこれらも止めます。`attacker` は攻撃を引き起こしたエンティティ（矢なら射手など）で、ハンドラーから読み取れます。誰も射ていない矢では、矢自身が `attacker` です。攻撃を引き起こしたものがないか、すでに存在しない場合、このフィールドはありません。プラグインが `invulnerability` を取得していると、判断がその後になるため、プレイヤーへの攻撃ではクールダウン中にも発火します。防具立て、ボート、トロッコ、掛けるエンティティ、エンドクリスタル、アイテム、カスタムエンティティでは発火しません。カスタムエンティティには専用の [`hurt` コールバック](registries.md)があります。防具、盾、クールダウンを変更するには、[`"combat"` プロバイダー](providers.md#combat)を取得します。

`entity_damage_with` の攻撃にはサーバーが設定するプラグイン ID `context_owner` と、プラグインが渡した NBT 複合タグ `context` も含まれます。すべてのリスナーが読めます。どちらも変更できず、別の攻撃には引き継がれません。

`"entity_death"` はモブが死亡しようとするときに発火します。`killer` は直近 100 ティックの間にそのモブを傷つけたプレイヤー、`weapon` はモブが死亡した時点でそのプレイヤーが持っていたものです。`source`、`attacker`、`direct` の意味は `"player_death"` と同じです。`drops` と `xp` を変更すると、落ちるものが変わります。ペットの飼い主に届くものなど、サーバー自身の死亡メッセージは、このイベントの前に送られることも後に送られることもあるので、順序を当てにしないでください。プレイヤーの死亡では代わりに `"player_death"` が発火します。キャンセルするとモブは `revive` の体力で生き残り、何もドロップしませんが、倒した者の討伐記録はすでに付き、襲撃者は襲撃から外れています。`sound` は死亡時に聞こえる音で、キャンセルすると何も聞こえません。死亡の前には、不死のトーテムで助かるかどうかを `"player_totem"` または `"mob_totem"` が尋ねます。`saves` を true にすると、トーテムがなくても助けられます。キャンセルできるのは、`api_version` が 1.193 以降のプラグインと、Java プラグインから作られたプラグインだけです。ほかのプラグインには `denied` が返ります。

現れるものと去るものを知らせるイベントは 2 組あります。

- `"entity_spawn"`：新しいものがこれから現れます。まだそこにはいません。出現を防ぎたいときに使います。
- `"entity_coming"`：同じ瞬間ですが、エンティティをほかのものと同じように扱え、誰が置いたか、投げたか、落としたかもわかります。それが必要なときに使います。
- `"entity_remove"`：完全にいなくなりました。エンティティの後始末に使います。
- `"entity_left"`：アンロードや別のワールドへの移動も含め、どんな形でもワールドを離れたものを、保存データとともに知らせます。読み込まれているエンティティごとに何かを保持するときに使います。

`"player_natural_spawning"` は自然スポーンの前に、観戦者以外のプレイヤーごとに 1 ティックにつき最大 1 回 `RegionCtx` で実行されます。上限に達していない種類のモブがあるときだけ実行されます。`radius` には 0～8 の整数を指定します（初期値は 8）。少なくとも 1 人の参加者から中心までの水平距離が `16 * radius` ブロック未満で、ほかの条件も満たすチャンクから群れのスポーンを開始できます。キャンセルするか 0 を指定すると、そのティックではこのプレイヤーの範囲だけを除外します。群れは範囲の外まで広がることがあります。モブの上限、プレイヤーとの最低距離、居住時間、特殊なスポナー、スポナーブロックは変わりません。今後のバージョンでは初期値が変わる可能性があるため、8 と決めつけずに `radius` を読み取ってください。ハンドラーが失敗した場合や、プラグインが時間を使い切ってサーバーがハンドラーを省いた場合、半径はそれより前のハンドラーが設定した値のままです。切断中のプレイヤーについては実行されず、既定の半径で数えられます。

保護ルールで配置の変更が許可されると、スノウゴーレム、アイアンゴーレム、銅ゴーレム、ウィザーの作成時に `"entity_construct"` が発生します。`entity_snapshot` で `entity` を読み取ります。`blocks` の各位置に対応するランタイム状態 ID は `states` の同じ添字にあります。一致した配置の列ごとに上から下へ並び、空気である必要のある位置も含まれます。別のリージョンの位置があってもアクセス権は増えません。キャンセルするとブロックが残り、`"entity_spawn"` は発生しません。そうでなければ、ブロックが消去される前にそのイベントで同じエンティティの出現を拒否できます。イベント中、新しいエンティティは `entity_snapshot` でのみ読み取れます。変更する呼び出し、NBT を読む呼び出し、範囲内を探す呼び出しは `unsupported` を返します。ライブインスタンスの呼び出しでパターンが完成した場合、このイベントは発生しません。

`"entity_spawn"` は、モブ、ドロップ、矢、ボート、落下するブロック、雷など、原因を問わずエンティティがワールドに現れる前に発火します。`reason` は [`SpawnReason`](api/types.md#spawnreason) です。エンティティはまだワールドにいません。読み取れるのはこのイベントのハンドラーだけで、`entity_snapshot` を使います。`entities_in_box` では見つかりません。ほかのエンティティと同じように変更でき、変更は現れた後に行われます。落下するブロック、TNT、ゴーレム、ウィザーの場合、`entities_in_box` は `unsupported` を返します。乗り物と乗り手は、それぞれ発火します。プレイヤー、保存済みのチャンクやプレイヤーと一緒に戻るもの、ポータルを通るものでは発火しません。[live インスタンス](live-instance.md)の呼び出し中や、プラグインの呼び出しで読み込まれるチャンクでも発火しません。

1.114 以降、任意フィールド `orb_source` は `let source: u32? = e.get("orb_source")` で読み取れます。読み取り専用の [`OrbSource`](api/types.md#orbsource) は、新しい経験値オーブがエンチャントの瓶（`bottle`）、取引（`trade`）、動物の繁殖（`breeding`）、釣りの獲物（`fishing`）のどれに由来するかを示します。`reason` は変わりません。召喚したオーブや発生元が不明な報酬など、それ以外の場合はこのフィールドがありません。キャンセルするとそのオーブだけが出現しません。報酬が既存のオーブに直接加算される場合、スポーンイベントは発生しません。今後のバージョンで種類が増えたり、死亡や採掘などほかのオーブにもこのフィールドが付いたりすることがあります。フィールドがない場合や知らない値は、不明として扱ってください。

キャンセルすると、エンティティは現れません。元になったものは戻りません。スポーンエッグ、ボート、矢は消費され、親は繁殖を終え、スポナーはいつもの時間だけ待ち、ドロップや経験値は失われます。ドロップを変えるには、`"item_drop"` と、`"block_break"` や `"entity_death"` の `drops` を使います。エンティティに変わるはずだったものは残ります。別のモブに変わる直前だったモブはそのままで、待ち時間を最初からやり直します。落下するブロック、TNT、ゴーレム、ウィザーのブロックはその場に残ります。`/summon` は失敗します。プレイヤーが壊した `unstable` の TNT はどちらにしても消え、ピグリンは持ち物をそのまま落とし、拒否された襲撃者は倒されたものとして数えられます。

1.91 以降、シュルカーが分裂するとき `"entity_spawn"` に `parent` が含まれます。今後のバージョンで他の出現にも設定される可能性があるため、エンティティの種類を確認してください。新しい個体の出現理由は引き続き `breeding` です。キャンセルしても元の個体はテレポート先に残ります。元の個体の情報を読むには、そのリージョンへのアクセス権が必要です。

`"entity_tame"`、`"entity_breed"`、`"entity_shear"`、`"entity_convert"`（1.184）は、モブに飼い主ができる前、子どもができる前、ハサミで何かを取られる前、別の種類に変わる前に問い合わせます。バニラの判定は済んでいますが、まだ何も行われていません。変更できるフィールドはありません。キャンセルすると次のようになります。

- `"entity_tame"`: 失敗した試みになります。餌は消費され、乗られている馬はプレイヤーを振り落とします。
- `"entity_breed"`: 子ども、卵、経験値、進捗は生じません。動物は求愛をやめ、すぐにまた餌を与えられます。村人は空いているベッドがないときと同じ動きをします。
- `"entity_shear"`: モブとハサミはそのままです。ディスペンサーは失敗したときの音を出します。
- `"entity_convert"`: モブはそのままです。水中のゾンビなどの終わった待ち時間は、最初からやり直しになります。ゾンビに倒された村人は死に、雷はブタや村人にダメージを与えます。

ハンドラーがモブやもう一方の親を取り除く、移動させる、装備を変えると、その動作も行われません。プレイヤーが餌を与えるときや毛を刈るときは、手持ちアイテム、選択中のホットバースロット、メニュー、ワールド、ゲームモード、位置を変えた場合も同じで、餌は減りません。この 2 つはクライアントの予算で実行され、そのためにハンドラーが飛ばされると拒否されたものとして扱われます。子どもや新しいモブは、その後 `"entity_spawn"` を通ります。そちらだけをキャンセルすると、親は子どもができたときと同じ状態になります。ムーシュルームは、何かが落ちる前に `"entity_shear"`、続いて `"entity_convert"` を発火します。プラグイン自身の操作では、どれも発火しません。

`"phantom_spawn"` (1.91) は不眠による群れを生成する前に、各個体について一度ずつ問い合わせます。`player` は長く眠っていないプレイヤーを指します。`pos` は群れ全体で共通です。`index` は 0 から始まり、`count` は元の群れの大きさのままです。キャンセルすると 1 体を飛ばします。さらに `abort_group` を `true` にすると、この群れの残りも飛ばします。他のプレイヤーの順番には影響しません。生成された各個体には通常どおり、理由が `natural` の `"entity_spawn"` が発生します。`spawning` プロバイダーが `minecraft:phantom` に応答すると、群れはそのプロバイダーが生成するため、`"phantom_spawn"` は発生しません。

ハンドラーがスポーンさせたエンティティでも発火します。それがきっかけで、どのイベントのハンドラーが頼んだことも次のティックまで待ち、1 ティックに行われるそのようなスポーンは各ワールドで最大 256 体です。そのため、スポーンのたびに何かをスポーンさせるハンドラーがあっても、ティックは止まりません。16 回続いた後や、4096 件が待っているときは、残りは省かれ、ログに記録されます。落下する砂のように後のティックで自然に起こることは、あらためて数えられます。`"entity_remove"` のハンドラーがスポーンさせるものも同じなので、自分で制限してください。

`"entity_remove"` は、エンティティが完全にいなくなったときに発火します。`reason` は、`/kill` を含めて倒された場合は `killed`、それ以外は `discarded` です。たとえば、デスポーンしたモブ、拾われたアイテム、別のモブに変わったモブです。そのティックのモブの処理がすべて終わってから発火し、いなくなった時点の状態を読み取れるのはこのイベントのハンドラーだけです。プレイヤー、チャンクやプレイヤーと一緒にアンロードされるもの、ポータルを通るものでは発火しません。

`"explosion"` は、爆発がブロックを壊し、エンティティを傷つける前に発火します。`blocks` から取り除いたブロックは壊れません。追加したものは無視されます。`power` を変えるとブロックが計算し直され、`blocks` は無視されます。キャンセルすると、音も含めてすべて止まります。壊れるブロックが多すぎてイベントが 1 MiB、または NBT デコーダーの 2 MiB の上限に収まらない爆発は、受け取るプラグインがある間は起こりません。`cause` の番号は [`world_guards_set`](api/world.md#world_guards_set) と同じです。`world_guards_set` を使えば、プラグインを呼ばずに場所を爆発から守れます。

`"falling_block_land"` は、落下ブロックが着地して定着するとき、または `dropped` が真の場合はアイテムになるときに発火します。`state` は落下したブロックです。ハンドラーの中では、落下していたエンティティをまだ読み取れます。着地が後のティックに延期された場合や、ブロックが長く落下しすぎた場合は発火しません。

次のプレイヤーバリアで `player_action` は確定した行動をプレイヤーごとに最大64件、順番に通知します。防ぐには元の操作をキャンセルしてください。対象 ID はそのワールドで一時的にのみ有効です。再読み込み、死亡、移動、切断、実行時間制限により通知が失われる場合があります。報酬の二重付与を避けてください。キーの絞り込みには `item_triggers.Filter.Action` を使います。発射体と釣りの戦利品スタックは個別に通知されます。

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

設置に成功した主ブロックは `block_placed` で確認します。状態はアイテムと異なる場合があります。`piston_committed` は移動開始時に移動元、移動先、状態の対応する配列を通知します。`block_instances.Blocks` で記録をまとめて移し、移動先の確認後に確定してください。撤去、アンロード、管理の引き継ぎ、通知欠落時は破棄します。同じ状態で置換された場合、キャッシュで所有権は証明できません。

独自のブロックエンティティにシリアル番号を保存するには `BlockIdentity` を使います。同期を無効にした型を推奨します。`initialize` 後、次回以降のコールバックで `read` を確認します。通常の置換で番号は消えますが、バックアップやコマンドで復元できるため所有権は別に確認してください。

プレイヤーの進行状況を保存するには `progression.Track` に固定キーと昇順の累積しきい値を設定します。`read` のリビジョンを `change` に渡します。重複するリビジョンや残高を超える支出は拒否されます。`unlocked` は初回到達のみを示します。再試行で報酬が重複しないようにします。

`"entity_heal"` は、負傷したプレイヤーかモブが回復する直前に発火します。`reason` は、満腹度、隠し満腹度、およびアイアンゴーレムへの鉄インゴットのようにプレイヤーがモブに与えたものなら `eating`、難易度ピースフルなら `peaceful`、再生能力と、ウィザー、アレイ、ウマ、ハッピーガストのように自然に回復するモブなら `regen`、即時回復なら `magic`、自分が撃ったウィザースカルが何かを倒したときは `wither` です。`amount` には 0 以上の有限の体力ポイントを設定します。体力は最大値を超えません。キャンセルで止まるのは回復だけです。飲んだものや食べたものは消費され、自然回復は隠し満腹度や満腹度を消費します。ハンドラーが求めた変更は、実行中の処理が終わってから適用されます。プラグイン自身の `entity_heal` 呼び出しと、体力が満タンのプレイヤーやモブでは発火しません。防具立てと、クリスタルで回復するエンダードラゴンでも発火しません。アクション `heal` では、ほかのプラグインに対して発火します。プラグインが `reason` を渡さなければ `plugin` になります。

1.111 から、`e.get<u32>("source")` で読み取り専用の `HealSource` を取得できます。`reason` が `regen` の場合は、再生能力の効果（`regeneration`）、モブ自身の回復（`passive`）、ウィザーの出現（`wither_spawn`）を区別できます。`eating` の場合、`food` はプレイヤー自身の回復、`interaction` はプレイヤーによるモブへの餌やりや修理を表します。以前のホストには `source` がありません。今後のバージョンで種類が増えることがあるため、知らない値は `reason` に従って扱ってください。

`"entity_land"` は落下距離が正の場合に、ブロックが反応する前に一度だけ発生します。カスタムブロックも対象です。`distance` を変えると、落下ダメージとブロックの反応に使う距離を調整できます。0 でもブロックは反応できます。キャンセルすると反応とダメージを省きます。着地、移動、砂ぼこり、地面の振動はそのままです。ダメージを分け合うだけの同乗者には再発しません。ハンドラーが求めるほかの変更は着地の後に適用されるため、反応を止めるにはキャンセルしてください。ハンドラーはモブの NBT を読めません。`entity_nbt_read` は `unsupported` を返します。エンティティフィルターがないと、すべての生物の種類で呼ばれます。モブの種類が 1 つでも対象になると、モブはサーバーのメインスレッドで処理されるため、必要な種類だけを指定してください。プレイヤーだけのフィルターなら、モブの処理に負担はかかりません。

`"mob_block_contact"` はバニラのブロックがモブに作用する直前に発生し、モブに耐性があっても呼ばれます。対象は炎、火のついた焚き火、サボテン、中身のある大釜、クモの巣、粉雪、ハチミツブロック、気泡柱、スイートベリーの低木、ウィザーローズ、ヒトミソウです。今後のバージョンで対象のブロックが増えることがあります。

サーバーはブロックごとにイベントを発生させます。最初のサボテンでモブが死ぬと、次のサボテンではイベントが発生しません。キャンセルすると今回だけそのブロックの効果を無視します。ブタが 2 つの炎に触れたとき、片方をキャンセルしてももう片方でダメージを受けます。ピストンの動きで同じティックに同じブロックに再度触れることもあります。

プラグインが実行予算を使い切ってサーバーがハンドラーをスキップした場合も、別のハンドラーがイベントをキャンセルしない限り、ブロックの効果は適用されます。流体、落下距離のリセット、着地、信号、ポータルはそれぞれの規則に従います。

`filter` はモブを選びます。このイベントのためにサーバーのメインスレッドで処理するのは一致する種類だけです。フィルターなしの購読が 1 つでもあると、すべてのモブがサーバーのメインスレッドで処理されます。`entity_snapshot` でスナップショットを取得できます。モブのターン中は `entity_nbt_read` が `unsupported` を返し、他の変更はターン終了まで保留されます。

`"projectile_hit"` は、矢、トライデント、投げたアイテム、火の玉、ウィンドチャージ、シュルカーの弾、ラマの唾、釣りの浮き、ロケット花火がエンティティかブロックに当たり、その結果が起こる前に発火します。`entity` は当たった相手で、プレイヤーのこともあります。エンダードラゴンでは、どの部位に当たってもドラゴン自身です。それ以外では `pos` が当たったブロックです。エンティティへの命中をキャンセルすると、飛翔体はそのまま飛び続け、同じエンティティには二度と当たりません。ブロックへの命中をキャンセルすると、ブロックは元のままです。投げたアイテム、火の玉、弾、唾は効果を出さずに消えます。矢、トライデント、浮きはキャンセルしてもそこで止まり、ロケット花火は飛び続けます。変換したものなど Paper 用に作られたプラグインがキャンセルした場合は、ブロックだけが元のままで、飛翔体はいつもどおりの効果を出します。複数のエンティティに当たる矢は、相手ごとに発火します。ブロックの上にある浮きや、ブロックに押し付けられたロケット花火は毎ティック発火します。ワールドボーダーでは発火しません。ハンドラーがワールドに加えた変更は、命中の後に反映されます。Paper 用に作られたプラグインがそこでエンティティやプレイヤーに行ったことは、命中より先に反映されます。そのため、取り除かれたエンティティはダメージを受けません。飛翔体に行ったことは後に反映されます。

`"dragon_cloud"` (1.133) エンダードラゴンのブレスかドラゴンの火の玉が効果の雲を生成する直前です。キャンセルすると雲は生成されず、火の玉の着弾エフェクトも出ません。その後の `entity_spawn` でも雲の生成を拒否できます。雲ができるリージョンで `entity_snapshot` を使い、`entity` の中心座標を取得できます。`cause` が `breath` のとき、`source` は着地しているドラゴンです。`fireball` のときは `source` を `"projectile_hit"` の `projectile` と照合できます。すでに着弾しているため、火の玉は消えている場合があります。雲をキャンセルしても着弾は取り消されず、火の玉も残りません。

`targets` は火の玉の場合のみで、中心の候補を探索順に最大 1024 体まで示します。空の場合もあります。`more` がリストの省略を示していても、探索で最初に見つかった距離 4 ブロック未満の候補が中心になります。これらのハンドルで他のリージョンにアクセスすることはできません。雲が効果を与えるのは後のことです。

`"projectile_enter_liquid"` は、`"projectile_hit"` の対象となる飛翔体が水や溶岩に入ったときに発火します。`projectile` を `"projectile_fired"` と照合すると、使ったアイテムがわかります。同じ移動の最後に命中する場合は、その命中より先に発火します。ただし、釣りの浮きとラマの唾は命中が先です。浮いている浮きや、くっついた相手に付いていくだけの飛翔体では、もう一度発火することはありません。同じティックで破裂したロケット花火など、すでに消えた飛翔体については通知しません。ハンドラーがワールドに加えた変更は、命中の後に反映されます。そのティックにプラグインの時間が残っていなければ、呼び出しは省かれます。

`"fishing_hook_state"` は釣り針の状態が変わる直前に、釣り針があるリージョンで実行されます。`hook` を `"projectile_fired"` の `projectile` と照合できます。`before` と `after` は `FishingHookState` として読み取ります。飛んでいる釣り針（`flying`）はエンティティに引っかかると `hooked` に、水に着くと `bobbing` になります。エンティティから外れると再び飛んでいる状態に戻ります。`player` があるのは釣り人が同じワールドにいる場合だけです。投げたとき、巻き取ったとき、浮いたままのときには通知されません。全フィールドが読み取り専用で、変更はキャンセルできません。そのティックにプラグインの時間が残っていなければ呼び出しは省かれ、その変化が後から通知されることもありません。

`"fishing_hook_progress"` は `hook` が水に浮いている間の変化を伝えます。`phase` は `FishingHookProgress` として読み取ります。`lured` で魚が近づき始め、`bite` で釣り上げられるようになり、`missed` で逃げたことが分かります。`ticks` は新しいカウンターの値で、`lured` では 20 ～ 80、`bite` では 20 ～ 40、`missed` では 0 です。魚の近づく速さは雨や空を遮るブロックによって変わります。釣り針が水から出ている間、カウンターは止まります。釣り針のあるリージョンには変化ごとに 1 回、読み取り専用の通知が届きます。釣り人が同じワールドにいる場合だけ `player` が含まれます。釣り糸を巻き取ったり釣り針を取り除いたりしても `missed` は発生しません。今後のバージョンで段階が増えることがあるため、知らない値は無視してください。

`"thrown_egg_hatch"` (API 1.127) は、投げられた卵が着弾した後に 1 回発生します。ディスペンサーから発射された卵や、抽選結果が 0 の卵も対象です。命中がキャンセルされた場合や、ブロックが卵を吸収した場合は発生しません。カメやスニッファーの卵のように、ブロックとしてふ化するものは含まれません。`projectile` に `entity_snapshot` を使うと、着弾時の卵の状態を取得できます。`shooter` がない場合もあります。`rolled` は抽選で決まったニワトリの数で、0 から 4 です。`world_write` があれば、抽選結果が 0 でも `count` を 0 から 4 に設定でき、`kind` をその場で召喚できるモブの種類に変更できます。年齢がある種類のモブは子どもとして生まれます。キャンセルするとふ化はすべて中止されます。モブごとに空間が必要で、`reason` が `SPAWN_REASON_OTHER` の `"entity_spawn"` も発生します。

`"projectile_prepare"` をキャンセルすると、弾薬や耐久値を消費する前に一斉射撃全体を止められます。登録済みの確認処理が省略された場合も使用は拒否されます。クロスボウの `phase` は弾薬を取り出す前が `load`、発射前が `launch` です。他の発射物では `launch` だけです。`launch` をキャンセルすると装填状態が保たれます。弓だけが引きの強さを 0.1 から 1 の値で `power` に渡します。エンダーアイは要塞を探す前に確認するため、要塞が見つからない場合も対象です。釣り糸の巻き取りや激流では発火しません。

`"projectile_fired"` は、ワールドが受け入れた発射物を 1 つずつ、スポーン時のエンチャントが働く前に通知します。`"projectile_hit"` で `projectile` を照合してください。両イベントの対象はプレイヤーによる使用だけで、投げたトライデント、手で使ったロケット花火、エンダーアイも含みます。

同じ一斉射撃の発射物は、プレイヤーの現在の接続内で共通の正の番号 `shot` を持ちます。`index` は 0 から始まり、単発でも 0 です。キャンセルや拒否があると欠番が生じます。プレイヤーの実行予算が尽きたり、イベントが大きすぎたりすると通知が省略されるので、弾薬の集計には使わないでください。

両イベントで、`hand` は使用した手、`item` は使用前のスタック全体です。カスタムデータやクロスボウの装填内容をすべて含みます。投げる場合は手に持っていたアイテムです。省略可能な `ammo` は、取り出す前に選んだ弾薬のスタック、クロスボウの発射前なら最初の装填済み発射物、発射後なら実際に飛んだ矢またはロケット花火です。手に持ったアイテムには `Filter.Weapon`、別の弾薬には `Filter.Stack` を使います。どちらのコールバックでも対象プレイヤーへの `inventory_set` は `STATUS_CONFLICT` を返します。これはどちらのハンドラーから呼び出したサービスやカスタムイベントにも適用されます。

`"projectile_launch"` は、プレイヤーが矢やクロスボウのロケット花火を発射する前、ポーション、エンダーパール、雪玉、氷玉、卵、エンチャントの瓶、ウィンドチャージを投げる前、または釣りの浮きを投げる前に発火します。1 発ずつキャンセルできます。キャンセルすると発射物はスポーンせず、スポーン時のエンチャント効果も発動しません。アイテムの使用はカウントされ、アイテムの消費や武器の耐久値の減少も通常どおりです。弓とクロスボウでは `"entity_shoot"` が先に発火します。そちらをキャンセルすると発射物は飛ばず、武器の耐久値も減りません。その後の `"projectile_launch"` と `"projectile_fired"` も発火しません。

釣り竿を投げたときの `fishing_max_distance` は、釣り針が持ち主から離れられる最大距離をブロック単位で表します。初期値は 32 です。ハンドラーは釣り竿を投げたときだけ、0 より大きく 512 以下の値に変更できます。削除はできません。上限ちょうどなら釣り針は外れません。次のティックまたは巻き取り時に距離を再確認します。クライアントに釣り針が見えるのはプレイヤーから約 64 ブロックまでで、釣り針のあるチャンクがアンロードされると糸は切れます。長い糸を使う場合は、そのチャンクを読み込んだままにしてください。

`shooter` はプレイヤーのエンティティハンドルです。`projectile` ハンドルには、エンティティがワールドに入るまでスナップショットがありません。釣りの浮きには `item` がありません。変更できるのは `velocity` で、単位は 1 ティックあたりのブロック数、各成分は -10 から 10 までです。API 1.78 以降は `fishing_max_distance` も変更できます。トライデントの投擲、エンダーアイ、モブによる発射、ディスペンサー、手で使ったロケット花火、エンティティの召喚、転送、読み込みでは発火しません。

通常のクライアント用の時間予算が適用されます。予算を使い切り、発射をキャンセルできるハンドラーがスキップされると、サーバーが発射を止めることがあります。その場合もアイテムの使用はカウントされます。このイベント中に対象プレイヤーのインベントリに対して `inventory_set` を呼び出すと、`STATUS_CONFLICT` が返ります。インベントリの変更はアクションの完了後に実行するように予約してください。

`"portal_use"` は、プレイヤーやその他のエンティティがネザーポータル、エンドポータル、エンドゲートウェイを通る直前、またはプレイヤーがスペクテイターとしてクリックしたときに 1 回発火します。出口が作られる前なので、キャンセルすれば新しいポータル、エンドの足場、ゲートウェイの出口は残りません。歩いて入ってキャンセルされたプレイヤーがもう一度試すには、ポータルから出て 10 ティック待つ必要があります。その他のエンティティは 300 ティック、ボート、トロッコ、プレイヤーが乗っているモブは 10 ティック、飛翔体は 2 ティック、ポータルの外にいる必要があります。エンティティに乗っているものは、プレイヤーも含め、個別のイベントなしで一緒に移動します。プレイヤーを別の場所へ送るには、キャンセルして `player_teleport` を呼びます。これで移動は終わります。その他のエンティティでは、キャンセルして `entity_teleport` を呼びます。正確な出口が必要なら、原因が `portal` の `"player_teleport"` を使ってください。エンドクレジットと、ゲームルール `allow_entering_nether_using_portals` が止める移動では発火しません。

プレイヤーやほかのエンティティがネザーポータルを通る場合と、プレイヤーがエンドポータルを通る場合、ハンドラーは `to` と `at` も変更できます。ネザーポータルはそこで出口を探し、エンドポータルはちょうどその位置にプレイヤーを移動させます。それ以外では、変更すると `denied` が返ります。プレイヤー以外のエンティティは、今いるワールドの中では移動させられず、その場に残ります。

API 1.115 以降の `entry` (`BlockPos`) は、移動のきっかけになった `from` のポータルブロックです。スペクテイターの場合はクリックしたブロックです。

API 1.125 以降、エンドゲートウェイを通る移動にはフィールドが 3 つ増えます。`gateway_exact` は保存された出口のブロックへ直接つながるかどうか、`gateway_link` はそのブロックです (ある場合)。`gateway_exact` が false の場合は、その近くに着地することがあります。`world_write` があれば、今回の移動が終わる同じワールド内の正確な座標を `gateway_destination` に設定できます。サーバーは出口の探索と生成を省き、リンクは変更しません。場所は移動と同じリージョンにある必要があり、そうでなければ `out_of_region` を返します。また、エンティティも含めて読み込み済みのチャンクでなければ `not_found` を返します。もっと遠い場所へは、キャンセルしてから `player_teleport` または `entity_teleport` を呼び出してください。フィールドを消すと通常の着地点を使います。キャンセルは引き続き優先され、プレイヤーの場合は通常どおり `player_teleport` が続きます。

API 1.164 以降、ネザーポータル、エンドポータル、エンドゲートウェイを通る主体のエンティティに対して `"portal_exit"` が一度だけ発生します。`"portal_use"` と `"player_teleport"` での変更を終え、着地点と速度が決まってから適用するまでの間です。移動はまだ失敗することがあります。同乗者、後を追うエンティティ、観戦中のプレイヤーには個別に発生しません。コマンドによる移動や、後からエンダーパールの持ち主がテレポートするときにも発生しません。

`entity` は `from` にいる移動主体で、フィルターはこれを選びます。プレイヤー以外は `entity_snapshot` で読みます。ここでは NBT を読めず、別のワールドへ移動するときは、ほかの呼び出しが `stale_handle` を返します。エンティティ自体を読んだり変更したりするには `portal_use` を使います。乗っているものはまだ `from` にいます。`portal` は元の経路（`nether`、`end`、`gateway`）を保ちます。`to` と `destination` は最終的なワールドと着地点の座標です。`before` は計算に使う移動量です。プレイヤーではサーバーが最後に把握した移動量を使い、乗り物では操縦者の移動量を使う場合があります。保存された速度と異なることがあります。`proposed` は通常の向きの変更やリセットを経た後の絶対速度です。`velocity` に設定できる範囲を超えることがあります。

`world_write` があれば今回の `velocity` を設定できます。各成分は 1 ティックあたり -10 から 10 ブロックまでの有限値で、両端を含みます。最初はこのフィールドがありません。`proposed` と同じ値でも、設定すれば絶対速度になります。フィールドを削除すると、サーバーとクライアントは相対フラグを含む通常の動きを保ちます。このイベントはキャンセルできません。出口を作る前に移動を止めるには `portal_use` をキャンセルします。速度の指定が効くのは移動の瞬間だけです。静止する必要のあるエンティティは静止したままで、その後は物理演算で速度が変わることがあります。

命中、ダメージ、回復、エンティティの移動のイベントは、サーバーのスレッドで 1 つずつ発火します。同じリージョンの中では、エンティティのティック順に発火します。リージョン間の順序には依存しないでください。

`"entity_damage"` と `"entity_heal"` のハンドラーはティックの途中で実行されるため、遅いハンドラーがあるとティックが長くなります。モブの番の中では、ハンドラーはプレイヤーをティック開始時の状態で読み取りますが、プレイヤーのインベントリと NBT、同じワールドの他のエンティティは現在の状態で読み取ります。この NBT には、プレイヤーが乗っているものとエンダーパールは含まれません。NBT を読み取れるモブは、そのモブだけです。ハンドラーによる変更は、その番の後に適用されます。それまでの間、他のハンドラーからはプレイヤーのインベントリの変更は見えますが、NBT には反映されていません。攻撃を受けているプレイヤーにハンドラーが渡したアイテムは、その攻撃の残りの処理で使われるので、手に持たせたトーテムで命が助かります。

`"entity_effect_tick"` は、有効なステータス効果がプレイヤー、モブ、防具立てに作用する直前に発生します。体力が満タンのときの回復のように、作用しても何も変わらない場合も発生します。`regeneration`、`poison`、`wither` はそれぞれの間隔で作用します。`hunger`、`absorption`、`bad_omen`、`freezing` は毎ティック作用し、`raid_omen` は残り 1 ティックのときに一度だけ作用します。`instant_health`、`instant_damage`、`saturation` は、有効な間は毎ティック作用します。ほかの効果や、ポーションを使った瞬間の作用では発生しません。作用を止めるにはキャンセルしてください。残り時間は減るので、効果が切れたり、隠れていた弱い効果が戻ったりします。作用を止めると、`absorption` はハートを使い切っても残り、`bad_omen` は `raid_omen` に変わらず、`raid_omen` は襲撃を起こさずに終わります。`duration` は作用直前の残りティック数で、無限の場合は -1 です。`player` は対象がプレイヤーの場合にのみ存在します。ハンドラーが求めるほかの変更は、作用の後に適用されます。モブの番の中では、ハンドラーはプレイヤーをティック開始時の状態で読み取ります。ハンドラーは防具立ての NBT を読めません。`entity_nbt_read` は `unsupported` を返します。ハンドラーの処理は短くしてください。エンティティフィルターがないと、すべての生物の種類で呼ばれます。モブの種類が 1 つでも対象になると、モブはサーバーのメインスレッドで処理されるため、必要な種類だけを指定してください。プレイヤーだけのフィルターなら、モブの処理に負担はかかりません。

`"effect_apply"` は消費アイテム、スプラッシュポーション、効果の雲（残留ポーションを含む）、プレイヤーやモブに命中した効果付きの矢について、対象ごとに効果 1 つにつき 1 回発火します。`cause` は `drink`、`consume`、`splash`、`cloud`、`arrow` のいずれかです。`minecraft:swiftness`、`minecraft:long_swiftness`、`minecraft:strong_swiftness` は `potion` で区別できます。カスタム効果だけの場合は元のポーションがないこともあります。`cloud` の場合、`cloud_uuid` は雲を示し、所有者が分かる場合は `source_uuid` が所有者を示します。同じ雲によるボーナスを 1 回に限るなら、雲、対象、効果を組にして記録してください。複数の雲が同じ所有者を持つことがあります。

`"player_effect_removed"` は、プレイヤーの効果が終わったときに発火します。最後のレイヤーが切れた、コマンドで消された、アイテムで取り除かれた、のいずれかです。次のプラグインのバリアでパケットの順に届き、キャンセルはできません。隠れていたレイヤーに切り替わった場合、効果は有効なままです。死亡時の無通知のリセットや切断では、効果が消えたことは通知されません。同じ種類の効果がもう一度付与された可能性がある場合は、タイマーを止める前に `active_again` を確認してください。

`"player_effect_end"` は同じことを、効果の残りとなくなった理由とともに知らせます。プレイヤーの死亡でなくなる効果も知らせます。

ビーコン、コマンド、モブの効果からプレイヤーを守るには `"player_effect_give"` を使います。ビーコンとコンジットは届く範囲の全員に何度も効果を与え、カメの甲羅は毎ティック与えるため、ハンドラーは短くしてください。`"player_effect_expire"` では、時間が切れた効果を残せます。モブと防具立てについては、コマンドが効果を与える前に `"mob_effect_give"` が、効果の時間が切れる前、コマンドが取り除く前、そして効果を持ったまま死んだときに `"mob_effect_end"` が届きます。

`"player_equipment_changed"` では、`initial` の場合も `after` からボーナスを計算し直します。省略されたスロットは空です。`unavailable` が true ならキャッシュしたボーナスを破棄し、新しいスナップショットを待ちます。`world_write` 権限で、同じコールバック内から `ctx.player_equipment_effects(player, revision, rows)` を呼びます。`head` に条件を満たすヘルメットがある場合は `{"minecraft:night_vision":0}` を NBT 複合タグにエンコードします。対応する効果を最大 8 個まとめて送り、解除するには空の複合タグを送ります。同じ種類の通常の効果が優先されます。

`calcite.item_stats` では各ステータスに最大 64 個の補正元を集計できます。各スロットとセットボーナスに個別のキーを付けます。バニラの属性は増えず、結果の適用はプラグインが行います。他のアクションには `calcite.item_triggers.first_trigger` でイベントごとに最初に一致するルールのインデックスを取得できます。アクションの実行や複数イベントの統合は行いません。

装備セットは異なるスロットを指定して `calcite.equipment.set_count` で数えます。`Bonuses.offer` で集約し、`apply` を一度呼びます。コールバックが省略されると初期状態が再送される場合があります。初期状態では報酬を付与せず、状態だけを再構築してください。ここではプレイヤーと装備の情報を使い、他のモブの検索は別途予約します。共有チャージにはプレイヤーのリージョンで各自に `calcite.item_cooldowns.Cooldowns` を用意します。回復中のグループは最大64個です。ログアウトや時計のリセット時に破棄してください。

`drink` は `minecraft:potion_contents` の効果です。`consume` は `minecraft:consumable.on_consume_effects` 内の `minecraft:apply_effects` から、グループの確率判定に成功したときに発火します。1 個のアイテムで両方が発火することもあります。1 つをキャンセルしても他の効果には影響しません。トーテムの効果は別に処理されます。`consume` は怪しげなシチューと不吉な瓶にも適用されます。効果を取り消してもアイテムは消費されます。

`flags` のビットは `entity_add_effect` と同じで、環境効果は 1、パーティクルは 2、アイコンは 4 です。即時効果の場合は変更できません。

持続時間を延ばす前に `current_duration`、`current_amplifier`、`current_flags` を確認してください。これらは読み取り専用で、現在有効な同じ種類の効果を示し、隠れた効果は含みません。対象にその効果がなければ 3 つとも省略されます。持続時間 -1 は無限です。1 本の効能付きの矢が与える各効果はすべて命中時点の状態を参照します。

`duration` にはゲームの補正後の正のティック数を指定します。`-1` は無限です。`instant` が真の場合は `amplifier` だけを変更できます。キャンセルは今回の効果に限られ、瓶や雲、他の対象は通常どおり処理されます。飲むこと自体を止めるには、先に `"item_consumed"` をキャンセルします。既存効果との統合や耐性のルールは変わりません。キャンセルしても矢のダメージやノックバックは変わりません。コマンドや光の矢では発火しません。

### ワールド {#world}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"chunk_load"` | いいえ | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | いいえ | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | いいえ | `request`, `world`, `chunks` |
| `"structure_placed"` | いいえ | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | いいえ | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | はい | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | はい | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | いいえ | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | いいえ | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | はい | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | はい | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | いいえ | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | はい | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | いいえ | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | はい | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | いいえ | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | はい | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | はい | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | はい | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | はい | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | はい | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | はい | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | はい | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | はい | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | はい | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | はい | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | はい | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | はい | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | はい | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | はい | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | はい | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | はい | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | はい | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | いいえ | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | いいえ | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | はい | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | はい | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | いいえ | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | はい | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | はい | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | はい | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | はい | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | はい | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | はい | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | いいえ | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | いいえ | `world`, `name`, `plugin` |
| `"world_unload"` | いいえ | `world`, `name`, `plugin` |
| `"terrain_wanted"` | いいえ | `plugin` |
| `"chunk_entities"` | いいえ | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | はい | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | いいえ | `map` |
| `"map_wanted"` | いいえ | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | はい | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | はい | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | はい | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | はい | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | はい | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | はい | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | はい | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | はい | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | はい | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | はい | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | いいえ | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | いいえ | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | はい | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | いいえ | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | はい | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | いいえ | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | いいえ | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | いいえ | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | はい | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | はい | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | はい | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | はい | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | いいえ | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | いいえ | `rule`, `cause`, `before`, `after`, `world`? |

[`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) を呼び出したプラグインインスタンスだけが、後のグローバル呼び出しで `"terrain_result"` を受け取ります。`calcite.terrain` の `TerrainResult.read(e)` で読み取り、`request` を保存した番号と照合してください。`world` ハンドルはすでに失効していることがあります。`chunks` の各 `TerrainReport` には `x`、`z`、確認時のサーバーティック `tick`、`status` が入ります。重複も含めて要求順に並びます。`tick` は `ctx.server_tick()` と同じ時刻です。

`ready`（`TerrainStatus.Ready`）はそのティックで地形が利用できたこと、`expired`（`TerrainStatus.Expired`）は待ち時間が切れたこと、`closed`（`TerrainStatus.Closed`）はワールドが閉じたことを示します。全行が `ready` でも、チャンクごとに準備ができた時刻は異なる場合があります。使う前にもう一度確認してください。結果を受け取ってもチャンクの読み込みは維持されず、呼び出し元のリージョンがチャンクを所有していることや、エンティティの準備ができていることも保証されません。今後のバージョンで状態が増えることがあり、その場合は `TerrainStatus.Other` として届きます。

`"structure_placed"` は `pos` のリージョンで、`/place structure` がすべてのチャンクへの配置を終えると一度だけ発生します。`calcite.structure_starts.StructurePlacement` を `StructurePlacement.read(e)` で読み取ります。`min` から `max` までの両端を含む範囲が配置後のピース全体を囲みます。隙間を含むことがあり、ピースの外側で変更されたブロックは範囲外になることもあります。失敗した配置、不完全な配置、他のコマンド、自然生成では発生しません。このコマンドは開始データを保存しません。

`"brew_start"` は醸造台が新しい醸造に燃料を使うと一度発火します。`ticks` の初期値には燃料による速度が反映されています。1 から 32767 の整数を指定すると、醸造時間と進捗バーを一緒に更新できます。保存済みの醸造を再開する際は発火しません。`"brew"` の直前にレシピを再確認します。

`"brew"` は醸造が完了すると醸造台のリージョンで一度呼ばれます。`bottles`、`recipes`、`results` で同じスロットを参照します。`results` の複合タグ全体を一度に設定してください。空のスロットや結果のない瓶に出力を追加することはできません。編集が拒否されても直前の有効な結果は変わりません。

キャンセルすると瓶と材料はそのまま残り、残余アイテムは出ません。開始時に使った燃料は戻りません。瓶か材料の変更、レシピか醸造台の再読み込み、または最後のリスナーの解除まで、再開と燃料の補充を停止します。燃料だけ変えても再開しません。

有効なプラグイン `kettle` がネイティブ版でも Wasm 版でも、サーバーの起動前に `plugins/kettle/data/kettle/recipe/infusion.json` に次のファイルを置きます。このレシピには任意の `minecraft:potion` とアメジストの欠片 1 個を使います。スロット 0 の瓶がレシピに一致すると、`recipes["0"]` に ID `kettle:infusion` が入ります。

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

ファイルを編集したら `/reload` を実行します。再読み込みが成功すると、醸造中の台は残り時間を維持し、完了時に現在のレシピを確認します。一時停止中の台は、材料が引き続き一致して燃料があれば、新しい醸造を開始できます。再読み込みで完成済みの瓶が書き換わることはありません。

`"block_form"` は、ブロックが自然に生成される直前に、そのブロックのリージョンで tick 予算を使って実行されます。対象は、溶岩からできる丸石、黒曜石、玄武岩、石、寒さでできる脆い氷、氷、積雪、そしてコンクリートパウダーから固まるコンクリートです。`result` に別のブロック状態の ID を設定すると、生成されるものを変えられます。たとえば丸石製造機で鉱石を出せます。任意の状態を指定できますが、液体の状態と、コンクリートパウダーが固まる場合のコンクリートパウダーの状態は `bad_argument` で失敗します。キャンセルすると、蒸発音もなくブロックはそのまま残り、次にブロックが更新されるときにサーバーが再び尋ねることがあります。保護エリアの拒否が先に判定され、その場合は発火しません。プレイヤー、モブ、コマンド、プラグインが置いたブロックでは発火しないため、氷渡り、スノウゴーレム、水中に直接置いたパウダーも対象外です。サーバーがチャンクの読み込み時に仕上げるブロックでも発火しません。ピストンが押したパウダーについては設置される前に尋ねるため、`block_get` ではその位置にまだ移動中のピストンが見つかります。

`"block_physics"` は、反応するブロックのリージョンで、隣接ブロックの変更ハンドラーより先に tick 予算で実行されます。`source` は通知が中継された場合も通知元の座標です。キャンセルするとこの反応だけが省かれ、通知元の変更や別個の形状更新には影響しません。

`"block_ignite"`、`"block_burn"`、`"block_spread"`、`"block_formed"`、`"block_fade"`、`"block_grow"`、`"fluid_flow"` は、ブロックがひとりでに変わる前に、そのブロックのリージョンで tick 予算を使って実行されます。キャンセルするとブロックはそのままで、何もドロップしません。`state` を変えると、その状態になります。`cause` の番号は [`world_guards_set`](api/world.md#world_guards_set) と同じです。燃え広がる火では `"block_ignite"`、続いて `"block_spread"` が発火します。プラグインやコマンドによる変更と、隣の変更に伴う変化では、どれも発火しません。いずれかを購読するプラグインがある間、ランダムティックは1つのスレッドで実行されます。

`"structure_grow"`、`"portal_create"`、`"sponge_absorb"` は、`states` のどのブロックも変わる前に、ブロックのリージョンでティックの予算を使って実行されます。ハンドラーはブロックを取り除いたり、状態を変えたり、追加したりでき、残ったものだけが変わります。`"block_dispense"`、`"cauldron_change"`、`"tnt_prime"`、`"sign_change"` も、ブロックやアイテムが変わる前に同じ場所で実行されます。プラグインが最初の3つのどれかを購読している間、ランダムティックは1つのスレッドで実行されます。

`"tnt_prime"` をキャンセルするとブロックは残るため、保護された土地の TNT は隣で火が燃えたり爆発が起きたりしても失われません。火は再び着火を試み、そのたびにイベントが発火します。プレイヤーが壊す TNT はいずれにせよなくなります。その場合、キャンセルで防げるのは着火だけです。

`"redstone_change"` は、通常と実験的な評価器のどちらでも、レッドストーンダストの信号強度が変わる前に、そのダストのリージョンでティック予算を使って実行されます。変更後の `new_power` は 0～15 に収められ、下流のダストにも反映されます。レッドストーンが切り替えるほかのブロックでは、変わる前にそのブロックのリージョンで `"redstone_switch"` が発火します。オンかオフだけのブロックは、`new_power` が予定の値のままでなければ元のままです。感圧板、的、日照センサー、スカルクセンサーは設定した値になります。トラップチェストは、それでも開いている人数になります。ディスペンサー、ドロッパー、ホッパー、ピストン、クラフター、ジュークボックスでは発火しません。

`whole_world` を持つプラグインは、どちらのイベントでも、すべてのワールドのブロックとエンティティ、プレイヤーの NBT とインベントリを扱えます。木のボタンに当たった矢や草を食べるヒツジのように、感圧板とトリップワイヤー以外の方法でエンティティがイベントを発生させた場合は、読み取れるエンティティがプレイヤーだけになることがあります。このとき `entities_in_box` は `wrong_phase` を、ハンドルでの読み取りは `stale_handle` を返し、プレイヤーの NBT には、乗っているものとエンダーパールは含まれません。

`"weather_change"` は、天候サイクル、コマンド、プラグインによるワールド設定、または睡眠で雨や雷が変わる前に、グローバルインスタンスでサーバーのティック予算を使って実行されます。キャンセルすると以前のフラグが保持されますが、自然の天候サイクルではタイマーと乱数の消費は変わりません。`raining` と `thundering` は編集でき、タイマーだけの変更では発火しません。

`"rule_change"` と `"time_skip"` は、ルールや時計が変わる前に、グローバルインスタンスでサーバーのティック予算を使って実行されます。プラグイン自身による変更では、ティックの終了後に発火します。`"game_event"` と `"fluid_change"` は、ブロックのリージョンでティックの予算を使って実行されます。`"game_event"` はほぼすべての足音とブロックの変化で発火するため、最初に `event` を確認してください。`"chunk_view"` は、そのティックでチャンクが変わったプレイヤーごとに、ティックの最後に発火します。`"chunk_entities"` は、保存されていたチャンクのエンティティがワールドに入ったときと、保存されて出る前に発火します。

`"raid_change"`、`"border_change"`、`"structure_locate"`、`"difficulty_change"` は、グローバルインスタンスでサーバーのティック予算を使って実行されます。襲撃を止められるのは `trigger` のときだけ、境界は `size` と `center` のときだけです。境界や難易度をプラグイン自身が変えた場合は、その呼び出しが終わった後に発火するため、直後に読む境界はまだ設定した値のままです。`"structure_locate"` はコマンド、イルカ、エンダーアイのためのもので、プラグイン自身の検索では発火しません。検索の間サーバーは止まりますが、`found` を返せば検索せずに答えられます。

`"loot_generate"`、`"crafter_craft"`、`"block_cook"`、`"block_destroy"`、`"block_ring"` は、何かが起こる前に、ブロックのリージョンでティックの予算を使って実行されます。`"block_destroy"` はひとりでに、またはコマンドで壊れるブロックのもので、プレイヤーが掘ったときは `"block_break"` が発火します。`"map_ready"` と `"map_wanted"` はティックの最後にグローバルインスタンスで実行されます。`"map_wanted"` は、プラグインが `map_change` で自分で描くと伝えた地図についてだけ発火します。

`"beacon_effect"`、`"beacon_change"`、`"anvil_damage"`、`"target_hit"`、`"vault_change"`、`"block_loot"`、`"block_hears"`、`"lock_check"`、`"egg_form"`、`"block_break_block"`、`"dispenser_shear"`、`"block_uncover"`、`"block_shear"` は、ブロックのリージョンでティック予算を使い、何かが起こる前に実行されます。`"block_hears"` はセンサーの近くで1ティックに何度も来ることがあるため、処理は小さくしてください。最初はブロックに聞こえるはずかどうかが入っていて、`hears` でどちらにも変えられますが、羊毛の壁はそれでもさえぎります。`"beacon_effect"` は届く範囲のプレイヤーと効果ごとに発火します。`"lock_check"` はプラグインが開くものでは発火しません。

`"block_act"`、`"block_crack"` はブロックのリージョンでティックの予算を使って実行されます。`"block_can_build"` は誰かがブロックを置こうとするたびに `"block_place"` より前に発火し、ハンドラは `allowed` で、サーバーが置けないとする場所に置かせたり、その逆にしたりできます。`"block_crack"` は1つのブロックを掘る間に何度も届くので、処理は軽くしてください。`"spawn_change"` は地点が動いたあとにグローバルインスタンスで実行されます。

`"world_load"` と `"world_unload"` は、ワールドを開いた、または閉じた呼び出しが終わった後に、グローバルインスタンスでサーバーのティック予算を使って実行されます。それを行ったプラグイン自身にも発火します。対象はサーバーの稼働中にプラグインが開閉するワールドで、サーバーの起動時や停止時のサーバー自身のワールドでは発火しません。`"world_load"` が発火する前に閉じられたワールドでは、どちらも発火しません。`"world_unload"` の時点でワールドはもうないため、`name` で判断してください。`world` に対しては `world_name` だけがまだ答えます。

`/weather` は共有の天候を変更し、イベントにはオーバーワールドが渡されます。キャンセルすると成功メッセージなしでコマンドが失敗し、`execute store success` は `0` を保存します。時間指定の晴れを雨や雷に変更すると、その天候に指定された時間が使われます。

API 1.23 では `"world_state_change"` と `"game_rule_change"` が加わりました。事前に確認を求めるのではなく、変わったことをプラグインに知らせるイベントです。`"world_state_change"` は、ワールドの時刻が動いたとき、時計が動き出したか止まったとき、または天候、難易度、PvP、モブのスポーンが変わったときに、原因を問わず発火します。`what` は `WORLD_STATE_FIELD_` 定数で、`before` と `after` の読み方を示します。`cause` は `STATE_CAUSE_` 定数で、コマンド、睡眠、天候サイクル、プラグイン、オペレーターのメニュー、管理サーバー、ゲームテストのいずれかです。複数のワールドに及ぶコマンドでは、ワールドごとに 1 件届きます。

どちらも次のプラグインバリアで、変わった順に、グローバルインスタンスで実行されます。tick 予算を使い切ったプラグインには、後の tick で届きます。その間に同じものが何度か変わっても 1 件にまとめられ、結局元に戻った場合は届きません。時間の経過、すでに同じ値のルールの設定、ワールドの読み込みやアンロードでは発火しません。`/gamerule pvp false` は、ルールについて `"game_rule_change"` を、PvP を独自に設定していないワールドごとに `"world_state_change"` を発火します。ハンドラーは値を元に戻せます。その変更は 1 tick 後に別のイベントとして届きます。プラグインが作ったワールドは独自の `pvp` と `spawn_mobs` を持ち、そのワールドで `/gamerule` を使って設定します。API 1.193 以降、その場合のイベントは `world` にそのワールドを持ちます。サーバーのルールではこのフィールドは省かれます。`world` を読まないプラグインには、サーバーのルールが変わったように見えますが、ほかのワールドの値は変わりません。各ワールドの値は `world_game_rule` でわかります。

`"piston_move"` イベントは、ピストンが伸びたり縮んだりする前にそのピストンのリージョンで実行されます。`blocks` には、ピストンが押したり引いたりするブロックの移動前の座標が入り、壊すブロックは含まれません。API 1.5 で `destroyed` と `affected` が加わりました。`destroyed` は動作で壊れるブロック、`affected` は動作で変わるすべての座標です。ピストン本体、ヘッド、動く各ブロックの移動前と移動後の座標、壊れる各ブロックが、それぞれ 1 回ずつ入ります。粘着ピストンが縮むとき、2 つ前方のブロックが同じ向きにまだ押し出されている途中なら（そのピストンによるものか別のピストンによるものかを問わず）、`affected` にはそのブロックが止まるその座標も入ります。イベントから動作までの間に引くものが変わり、`affected` にない座標を変えることになる場合は、ヘッドだけが戻ります。動作の後にブロック更新で変わるブロック（支えを失った松明など）は入りません。保護プラグインは `affected` を確認すれば、保護区域の外のピストンが区域内へブロックを押し込むのを防げます。キャンセルすると動作を中止します。

### サーバー {#server}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"player_initial_spawn"` | はい | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | はい | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | いいえ | `tick` |
| `"tick_end"` | いいえ | `tick`, `took`, `left` |
| `"experience_orb_rules"` | いいえ | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | いいえ | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | いいえ | |
| `"server_started"` | いいえ | `game_port`? |
| `"server_stopping"` | いいえ | |
| `"restart_handoff"` | いいえ | |
| `"autosave"` | いいえ | `world`? |
| `"whitelist_toggled"` | いいえ | `on` |
| `"whitelist_change"` | はい | `name`, `uuid`, `add` |
| `"query"` | いいえ | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | いいえ | `lines` |
| `"plugin_enabled"` | いいえ | `plugin` |
| `"plugin_broadcast"` | はい | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | いいえ | `plugin`, `reason` |
| `"service_change"` | いいえ | `plugin`, `name`, `version`, `reason` |

どちらのイベントもプレイヤーがオンラインになる前にグローバルインスタンスで実行されます。`player` は権限の確認にのみ使います。`"player_initial_spawn"` では、チャンクの読み込み前に `world` と `at` で安全な場所を指定します。サーバーは変更先の立ち入り制限を確認しますが、足場は確認しません。`"player_admission"` では行き先が確定しているので、`server_players` で空きがあるか再確認できます。いずれかをキャンセルすると `reason` を表示して切断します。

これらはグローバルインスタンスで実行されます。`"tick_end"` は各リージョンでも実行されます。`GlobalCtx` のハンドラーは 1 ティックに 1 回、`RegionCtx` のハンドラーはアクティブなリージョンごとに 1 回呼び出され、`u64` のハンドラーはそのすべてを受けます。

ワールドの処理が終わってからバリアに入るまでに、`"tick_end"` はディメンション順、次にリージョン ID 順で、アクティブなリージョンごとに 1 回ずつ実行されます。最後にグローバルインスタンスで 1 回実行されます。プレイヤーがいなくても、ティック用チケットでリージョンがアクティブなままになることがあります。リージョンがなければグローバルの呼び出しだけです。ティックを凍結すると、ゲーム時刻が同じまま繰り返されることがあります。ワールドの準備中や、プレイヤーがいないためにサーバーが一時停止している間は発火しません。各呼び出しはそのティックの残りの予算を共有します。ハンドラは `tick` の変更、キャンセル、再帰的な発火を行えません。`took` と `left` は、そのティックの最初の呼び出しの前に一度だけ読み取られます。

API 1.121 以降、`ctx.server_ticking_worlds()` は、サーバーがいずれかのワールドのティックを処理している間、その処理から呼び出したサービスでも `true` を返します。呼び出しの対象とは別のワールドの場合もあります。停止中（`/tick freeze`）のティックや、プレイヤーのいないワールドも含みます。`tick_start` と `tick_end` ではどちらも `false` を返し、無人のサーバーが一時停止している間も常に `false` です。同じイベントでも結果が異なることがあるため、呼び出しのたびに確認してください。モブの `entity_effect_tick` はワールドのティック処理中に実行され、プレイヤーの場合はその後、サーバーが接続を処理するときに実行されます。別のリージョンに及ぶものも後で実行され、`false` になります。この照会には権限が不要で、リージョンへのアクセス権も変わりません。

`"experience_orb_rules"` はグローバルインスタンスで毎ティック 1 回、`"tick_start"` の前に発火し、すべてのワールドに適用されます。変更可能な 4 つのフィールドは毎ティック、バニラの値から始まります。範囲外の値は `bad_argument` になり、何も変わりません。`merge_distance` は、オーブが当たり判定の各面から何ブロック先まで結合相手を探すかを表します（0～8、既定値 0.5）。オーブは 20 ティックごとに、壁越しでも探します。`combine_values` を有効にすると、値の異なるオーブも合計値を持つ 1 個のオーブに結合します（最大 32,767 経験値）。この場合、修繕と `"player_experience_gain"` は合計を 1 個のオーブとして扱います。合計がこれを超えるときは、バニラの結合ルールが適用されます。`pickup_limit` は、プレイヤーが触れているオーブのうち一度に拾える個数です（1～1,024、既定値 1）。スタック内のオーブは 1 個ずつ数え、修繕も 1 個ずつ処理します。`pickup_delay` は次に拾えるまでのティック数です（0～20、既定値 2）。0 なら、上限まで複数のスタックから拾えます。それより長い場合は、最初のスタックからしか拾えません。

`"server_started"` は起動完了時に一度だけ発火します。`"server_stopping"` は、通常の停止やプレイヤー転送を伴う停止で、プラグインのアンロードや最終保存より前に発火します。ホットリスタートでは代わりに `"restart_handoff"` が、サーバーがティックを止めた後、保存する前に発火するため、ハンドラーがワールドやインベントリに加えた変更は保存され、新しいプロセスに引き継がれます。その後リスタートに失敗した場合、サーバーはそのまま動き続け、`whole_world` を許可されたプラグインの `@on_reload` 関数が自身のバージョンを渡されて呼ばれます。この 2 つのイベントのハンドラーは、最後に読み込まれたプラグインから順に実行されます。サーバーの停止時に接続しているプレイヤーには、転送の有無にかかわらず `"player_quit"` は発火しないため、プレイヤーごとに保持しているデータは `"server_stopping"` または `on_unload` でも保存してください。`"server_stopping"` では、ブロック、編集の最後の行、監視している最後の変更を読めますが、そこでキューに入れた編集は始まりません。3 つのイベントはいずれもグローバルインスタンスで実行され、各ハンドラーは `on_load` と同じ 5 秒を使えます。`game_port` は Java 版クライアントの接続先のポートで、サーバーが自身のローカル認証プロバイダーを使い、ポートが分かっている場合にだけあります。

`"chunk_load"` は、リージョンが所有するチャンクが初めて完全になったときに発火します。`generated` は新規生成なら真、ディスクから読んだ場合は偽です。`"chunk_unload"` は、稼働中に完全になったことのあるチャンクを破棄する直前に発火し、完全状態を失うだけの場合やサーバー停止時には発火しません。どちらも `world` と `chunk` を受け取り、呼び出し中にチャンクを参照でき、所有リージョンの tick 予算を使います。所有者のいない (`GLOBAL`) チャンクではどちらも発火しません。購読者がいなければ従来どおり処理し、リプレイでは呼び出し順序を再現します。どちらでもプレイヤーの検索は使えますが、プレイヤーに対するほかのほとんどの呼び出しは、そのプレイヤーがチャンクのリージョンにいても `out_of_region` で失敗します。

保存された強制読み込みなど、最初のリージョン割り当てより前に読み込まれたチャンクでは `chunk_load` は発火しません。イベントの `chunk` ハンドルはコールバック中のみ有効です。`chunk_at` のハンドルは呼び出し後も有効です。`chunk_unload` では対象チャンクを参照できますが、書き込みは `not_found` を返します。

`"autosave"` は定期保存の直前と、プレイヤーがいないためサーバーが一時停止するときに発火します。手動保存や終了時には発火しません。`follows = "paper"` のプラグインは `/save-all` でも受け取り、同種の別のプラグインが 1 つのワールドだけを保存したときは `world` 付きで受け取ります。`persistence` 権限で書き込んだ永続レコードはその保存に含まれます。`"datapack_reload"` は `/reload` またはパックの選択変更に成功した後に発火します。どちらもグローバル通知で、ワールドとプレイヤーを検索できます。現在のティックの予算を共有し、キャンセルはできません。

`"whitelist_toggled"` と `"whitelist_change"` は、何かが変わるときだけ発火します。すでにホワイトリストにいるプレイヤーや、2 回続けて有効にした場合には発火しません。

`"log_lines"` は、`server_log` 権限を持つプラグインに、サーバーのログの内容を伝えます。コンソールをゲーム外のチャットに表示するプラグインなどに必要です。`lines` にはサーバーのループ 1 周分の行がまとめて入るため、行が伝える出来事より少し遅れて届きます。`plugin` でどのプラグインの行かがわかり、プラグインには自分の行も届きます。このイベントがもとで生じた行は、書いたプラグインにも、ほかのプラグインにも、あらためて届きません。ログには、プレイヤーのアドレスやコマンド内のパスワードなど、個人的な情報が入ることがあります。この権限は必要な場合にだけ求めてください。

プラグインは、自身の後に読み込みを終えた他のプラグインについて`"plugin_enabled"`を受け取ります。グローバルハンドラーには `plugin` で ID が渡されます。過去の通知は再送されません。必須の依存関係はマニフェストに宣言します。依存先がサービスを公開している場合は、読み込み時に `messaging` 権限で [`service_lookup`](services.md) を使い、必要なバージョンを確認します。

再読み込みが確定すると、`reason` が `reload` の`"plugin_disabled"`、続いて`"plugin_enabled"`が届きます。読み込みや置き換えが拒否された場合、有効化や再読み込みの通知は届きません。障害で無効になった場合、時間または燃料の上限超過は `budget`、パニックやエラーの戻り値は `faults` です。通知は失敗した呼び出しを抜けた後、次のティック、または再読み込みや停止の前に届きます。リスナーの障害による通知は現在の通知が終わるまで待ちます。最終停止は逆順で行い、まだ動作しているリスナーだけに `unload` を通知します。取り消し可能な引き継ぎではアンロードを通知しません。

`events` と `messaging` を持つプラグインは、対応するプラグインの通知の後に、公開順でサービスごとに 1 回 `"service_change"` を受け取ります。購読後に他のプラグインで発生した変更だけが対象です。`export` は登録、それ以外の理由は登録解除を意味します。再読み込みが完了すると、ハンドルが変わらない場合でも、旧版の公開分を `reload` で通知してから新版の公開分を `export` で通知します。入れ替えに失敗した場合は通知しません。リスナーの持ち時間が尽きると、次のティックで新しい変更を通知する前に、実行できなかった優先度だけを再試行します。サーバーの停止時に `unload` の通知が届いた時点では、サービスはすでに利用できません。

現在発火するもの：`"advancement_criterion"`、`"advancement_done"`、`"anvil_damage"`、`"anvil_prepare"`、`"armor_stand_death"`、`"arrow_pickup"`、`"autosave"`、`"beacon_change"`、`"beacon_effect"`、`"block_act"`、`"block_break"`、`"block_break_block"`、`"block_break_check"`、`"block_break_committed"`、`"block_burn"`、`"block_can_build"`、`"block_command"`、`"block_cook"`、`"block_crack"`、`"block_destroy"`、`"block_dispense"`、`"block_fade"`、`"block_fall"`、`"block_form"`、`"block_formed"`、`"block_grow"`、`"block_harvest"`、`"block_hears"`、`"block_ignite"`、`"block_loot"`、`"block_physics"`、`"block_place"`、`"block_placed"`、`"block_ring"`、`"block_shear"`、`"block_spread"`、`"block_uncover"`、`"book_edit"`、`"border_change"`、`"brew"`、`"brew_fuel"`、`"brew_mix"`、`"brew_start"`、`"bucket_entity"`、`"bucket_use"`、`"bundle_select"`、`"cauldron_change"`、`"chunk_entities"`、`"chunk_load"`、`"chunk_unload"`、`"chunk_view"`、`"client_channels"`、`"client_options"`、`"client_payload"`、`"cloud_apply"`、`"code_of_conduct"`、`"command_preprocess"`、`"commands_sent"`、`"compost"`、`"configuration_click"`、`"configuration_start"`、`"connection_configured"`、`"container_close"`、`"container_closing"`、`"container_open"`、`"cookie_answer"`、`"craft_item"`、`"crafter_craft"`、`"creative_slot"`、`"creeper_charge"`、`"custom_click"`、`"datapack_reload"`、`"deep_sleep"`、`"difficulty_change"`、`"dispenser_shear"`、`"dragon_cloud"`、`"effect_apply"`、`"egg_form"`、`"egg_throw"`、`"elytra_boost"`、`"enchant_item"`、`"enchant_offers"`、`"enchanting_apply"`、`"enchanting_prepare"`、`"entity_act"`、`"entity_add"`、`"entity_air"`、`"entity_birth"`、`"entity_breed"`、`"entity_change_block"`、`"entity_combust"`、`"entity_coming"`、`"entity_construct"`、`"entity_convert"`、`"entity_damage"`、`"entity_death"`、`"entity_effect_tick"`、`"entity_go"`、`"entity_heal"`、`"entity_interact"`、`"entity_knockback"`、`"entity_land"`、`"entity_leash"`、`"entity_left"`、`"entity_mount"`、`"entity_moved"`、`"entity_remove"`、`"entity_shear"`、`"entity_shoot"`、`"entity_spawn"`、`"entity_tame"`、`"entity_tamed"`、`"entity_target"`、`"entity_track"`、`"equipment_change"`、`"equipment_swap"`、`"experience_orb_rules"`、`"explosion"`、`"explosion_blocks"`、`"falling_block_land"`、`"fishing_hook_progress"`、`"fishing_hook_state"`、`"flower_pot"`、`"fluid_change"`、`"fluid_flow"`、`"furnace_burn"`、`"furnace_extract"`、`"furnace_smelt"`、`"furnace_start"`、`"game_event"`、`"game_rule_change"`、`"grindstone_prepare"`、`"hanging_break"`、`"hopper_pickup"`、`"hopper_search"`、`"hopper_transfer"`、`"hot_restart_adopt"`、`"inventory_click"`、`"inventory_close"`、`"inventory_slot_change"`、`"item_break"`、`"item_consumed"`、`"item_cooldown"`、`"item_damage"`、`"item_despawn"`、`"item_drop"`、`"item_mend"`、`"item_merge"`、`"item_move"`、`"item_pick"`、`"item_pickup"`、`"item_pickup_committed"`、`"item_spill"`、`"jukebox_playlist_advance"`、`"lectern_insert"`、`"lectern_page"`、`"lectern_take"`、`"lock_check"`、`"log_lines"`、`"login_profile"`、`"loom_select"`、`"loot_generate"`、`"map_fill"`、`"map_ready"`、`"map_wanted"`、`"menu_drag"`、`"menu_result"`、`"merchant_offer"`、`"merchant_trade"`、`"mob_block_contact"`、`"mob_effect_end"`、`"mob_effect_give"`、`"mob_item_damage"`、`"mob_move"`、`"mob_pickup"`、`"mob_target"`、`"mob_totem"`、`"move_failed"`、`"object_damage"`、`"orb_pickup"`、`"phantom_spawn"`、`"piglin_barter"`、`"piston_committed"`、`"piston_move"`、`"player_action"`、`"player_admission"`、`"player_advancement_awarded"`、`"player_advancement_criterion"`、`"player_arriving"`、`"player_attack_block"`、`"player_attack_entity"`、`"player_bed"`、`"player_bed_enter"`、`"player_bed_leave"`、`"player_block_contact"`、`"player_book_edit"`、`"player_boxes_changed"`、`"player_break_check"`、`"player_break_result"`、`"player_change_server"`、`"player_change_world"`、`"player_chat"`、`"player_client_tick_end"`、`"player_crafted"`、`"player_custom_click"`、`"player_death"`、`"player_dig_abort"`、`"player_drop_result"`、`"player_effect_end"`、`"player_effect_expire"`、`"player_effect_give"`、`"player_effect_removed"`、`"player_entering"`、`"player_equipment_changed"`、`"player_exhaustion"`、`"player_experience_gain"`、`"player_fish"`、`"player_food"`、`"player_game_mode"`、`"player_game_mode_change"`、`"player_hide"`、`"player_hit_block"`、`"player_input"`、`"player_interact_block"`、`"player_interact_entity"`、`"player_item_wear"`、`"player_initial_spawn"`、`"player_join"`、`"player_join_place"`、`"player_jump"`、`"player_kick"`、`"player_level_change"`、`"player_loaded"`、`"player_login"`、`"player_lunge"`、`"player_mined"`、`"player_move"`、`"player_move_block"`、`"player_natural_spawning"`、`"player_op_change"`、`"player_profile_result"`、`"player_quit"`、`"player_release_item"`、`"player_respawn"`、`"player_respawned"`、`"player_riptide"`、`"player_shear"`、`"player_sign_change"`、`"player_sign_command"`、`"player_slot_change"`、`"player_spawn_set"`、`"player_spin_contact"`、`"player_station_take"`、`"player_statistic"`、`"player_step"`、`"player_swing"`、`"player_teleport"`、`"player_teleport_result"`、`"player_toggle"`、`"player_totem"`、`"player_trade"`、`"player_transfer"`、`"player_use_item"`、`"player_use_unknown"`、`"player_velocity"`、`"plugin_broadcast"`、`"plugin_disabled"`、`"plugin_enabled"`、`"portal_create"`、`"portal_exit"`、`"portal_touch"`、`"portal_use"`、`"potion_splash"`、`"pre_auth"`、`"projectile_enter_liquid"`、`"projectile_fired"`、`"projectile_hit"`、`"projectile_launch"`、`"projectile_prepare"`、`"query"`、`"raid_change"`、`"recipe_book_place"`、`"recipe_book_settings"`、`"recipe_discover"`、`"recipe_place"`、`"redstone_change"`、`"redstone_switch"`、`"resource_pack_status"`、`"restart_handoff"`、`"rule_change"`、`"server_started"`、`"server_stopping"`、`"service_change"`、`"sign_change"`、`"sign_open"`、`"sign_written"`、`"slime_pieces"`、`"slime_split"`、`"smithing_prepare"`、`"spawn_change"`、`"sponge_absorb"`、`"stand_swap"`、`"status_ping"`、`"stonecutter_select"`、`"structure_grow"`、`"structure_locate"`、`"structure_placed"`、`"sulfur_cube_swallow"`、`"sulfur_launch"`、`"swap_hands"`、`"tab_complete"`、`"target_hit"`、`"terrain_result"`、`"terrain_wanted"`、`"thrown_egg_hatch"`、`"tick_end"`、`"tick_start"`、`"time_skip"`、`"tnt_prime"`、`"trade_result"`、`"trade_select"`、`"unknown_command"`、`"vault_change"`、`"vehicle_damage"`、`"vehicle_meet"`、`"vehicle_move"`、`"vehicle_tick"`、`"virtual_interact"`、`"virtual_menu"`、`"weather_change"`、`"whitelist_change"`、`"whitelist_toggled"`、`"world_load"`、`"world_restore_result"`、`"world_state_change"`、`"world_unload"`、`"xp_bottle"`。サーバーはほかのイベントをまだ発火しません。
