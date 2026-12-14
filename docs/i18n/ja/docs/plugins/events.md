---
title: イベント
description: @on でサーバーのイベントを処理する方法、イベントの変更とキャンセル、プラグイン独自のイベントの定義。
---

# イベント

ハンドラーは、`@on` とイベント名を付けた関数です。イベントのスコープ（イベントが発生したリージョン、グローバルインスタンス、または接続のイベントならネットワークスレッド）で実行され、イベントを `Event` として受け取ります。`e.get` と `e.player` はフィールドを読み取り、`ctx.event_set_field` は変更可能なフィールドを変更し、`Event.cancel` はキャンセル可能なイベントをキャンセルします。ホストは有効なプラグインが処理するイベントだけをディスパッチします。使われないイベントのコストはビットテスト 1 回だけです。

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

`@on` は優先度を受け取ります：`Priority.Early`、`Priority.Normal`（既定値）、`Priority.Late`、`Priority.Observe`。ハンドラーはこの順に実行されます。同じ優先度の中では、プラグインは依存関係の順、次に ID の順で実行されます。キャンセルされたイベントも後続のハンドラーに渡され、後続のハンドラーはキャンセルを取り消せます。`Observe` のハンドラーは結果を参照できますが、変更はできません。

ハンドラーが行ったこと（テレポートやインベントリの変更など）は、後続のハンドラーがイベントをキャンセルしても、そのハンドラーが戻った時点で確定します。実際に起きたことに対してだけ動くべきプラグインは、結果を参照できる `Observe` ハンドラーでそれを行います。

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

`"player_move_block"` をキャンセルすると、サーバー自身が移動を拒否するときと同じように移動が拒否されます。プレイヤーは元の位置に戻され、速度は 0 になります。それまでに移動が引き起こしたこと（足音や落下距離のリセットなど）はそのまま残ります。

## 呼び出し {#calls}

これらの呼び出しは属性が行います。SDK を使わないプラグインは自分で呼び出します。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `event_subscribe` | 読み込み時に、ある優先度でイベントを購読します。`@on` がこれを呼び出します。 | 同じ優先度での 2 回目の購読は `conflict`、読み込み後は `wrong_phase`。 |
| `event_cancel` | 現在のイベントをキャンセル、またはキャンセルを取り消します。 | `Observe` ハンドラー内やイベントをキャンセルできない場合は `denied`、イベントハンドラーの外では `wrong_phase`。 |
| `event_cancelled` | 現在のイベントがこの時点でキャンセルされているかどうか。 | イベントハンドラーの外では `wrong_phase`。 |
| `event_set_field` | 現在のイベントの変更可能なフィールドを 1 つ、NBT で変更します。空のバイト列を渡すと、省略可能なフィールドを省きます。 | イベントにないフィールドは `not_found`、変更可能でないフィールドやもう変更できないフィールド、`Observe` ハンドラー内では `denied`、型の違う値は `bad_argument`。 |
| `event_define` | 読み込み時に、`@event` 構造体からプラグイン独自のイベントを定義します。 | |
| `event_fire` | プラグインのイベントを発火し、このスコープでその購読者を実行します。 | |

まだホストにないもの：`event_define`、`event_fire`。実装されるまで、`@event` の部品を持つプラグインは `unsupported` で読み込みに失敗します。

## イベント {#events}

各フィールドは NBT タグです。`player` などのハンドルは long、位置は要素数 3 の int 配列です。星印の付いたフィールドは変更できます。すべてのフィールドは[イベントリファレンス](../../../../../docs/plugins/api/events.md)（英語）にあります。

### 接続 {#connections}

これらはネットワークスコープで、`NetCtx` を受け取って実行されます。

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"status_ping"` | いいえ | `connection`, `protocol`, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | はい | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | いいえ | `connection`, `player` |

1 tick に発生する `"status_ping"` イベントと `"pre_auth"` イベントはそれぞれ最大 16 件です。そのため、接続を次々に開く相手が、接続ごとにハンドラーを呼び出させることはできません。サーバーが前倒しで実行する tick（遅れを取り戻すときなど）は、前回数え直してから半 tick 分以上の時間が経っている場合にだけ数え直すので、1 tick 分の時間に発生するのは最大でその 2 倍です。それを超えた ping には、プラグインがない場合と同じくサーバー自身のステータスが返されます。それを超えたログインは後の tick まで待ち、接続が来た順にそのとき問い合わせられます。プラグインの tick 予算が尽きてハンドラーが実行されなかったログインも待ち、すべてのハンドラーにもう一度問い合わせるため、`"pre_auth"` ハンドラーは同じログインを複数回見ることがあります。1 つのアドレスから待てるログインは一度に 1 つだけです。アドレスは IPv4 アドレス、または IPv6 アドレスの先頭 48 ビットで、Velocity の背後ではプロキシが転送するアドレスです。そのアドレスからのログインが待っている間に来た別のログインは、試行が早すぎるとして、ハンドラーに問い合わせずに拒否されます。多数のアドレスを持つ相手は、それでもこの方法でログインを遅らせることができます。ログインは前にあるログイン 16 件ごとに 1 tick 待ち、30 秒でタイムアウトします。有効なすべてのプラグインのハンドラーが実行されるまで、ログインが先に進むことはありません。無効になったプラグインのハンドラーは実行されないため、障害でプラグインが無効になると（たとえば遅い `"status_ping"` ハンドラーが予算を超えた場合）、その `"pre_auth"` ハンドラーもログインを確認しなくなります。

### プレイヤー {#players}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"player_join"` | いいえ | `player`, `message`* |
| `"player_quit"` | いいえ | `player`, `message`* |
| `"player_kick"` | はい | `player`, `reason`* |
| `"player_move_block"` | はい | `player`, `from`, `to`, `cause` |
| `"player_teleport"` | はい | `player`, `from`, `to`*, `to_world`* |
| `"player_change_world"` | いいえ | `player`, `from`, `to` |
| `"player_respawn"` | いいえ | `player`, `world`*, `at`* |
| `"player_chat"` | はい | `player`, `message`, `filter_mask`* |
| `"command_preprocess"` | はい | `player`, `command`* |
| `"player_interact_block"` | はい | `player`, `pos`, `face`, `hand`, `item` |
| `"player_interact_entity"` | はい | `player`, `entity`, `hand` |

チャットメッセージはキャンセルやマスクはできますが、変更はできません。そのため署名は有効なままです。`"command_preprocess"` は、コンソールコマンドに対してグローバルインスタンスでも実行されます。

### ブロック、アイテム、インベントリ {#blocks-items-and-inventories}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"block_break"` | はい | `player`, `pos`, `state`, `drops`*, `xp`* |
| `"block_place"` | はい | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | はい | `player`, `item`* |
| `"item_pickup"` | はい | `player`, `entity`, `item` |
| `"item_consumed"` | はい | `player`, `item` |
| `"inventory_click"` | はい | `player`, `inventory`, `slot`, `button`, `action` |
| `"container_open"` | はい | `player`, `pos`, `inventory` |
| `"container_close"` | いいえ | `player`, `inventory` |
| `"craft_item"` | はい | `player`, `recipe`, `result`* |

`"block_break"` は、それが引き起こした進捗の報酬が、プラグインのコマンドや別のプレイヤーへの変更など、サーバーが取り消せないことを実行した場合はキャンセルできません。その時点でブロックはすでになく、報酬も実行済みなので、`Event.cancel` は `denied` を返します。`drops` と `xp` はまだ変更できますが、チェストの中身やかまどの経験値のように、その種類のものがすでに一部出現している場合は変更できません。

### エンティティ {#entities}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"entity_spawn"` | はい | `entity`, `reason` |
| `"entity_remove"` | いいえ | `entity`, `reason` |
| `"entity_damage"` | はい | `entity`, `source`, `attacker`, `amount`*, `knockback`* |
| `"entity_death"` | いいえ | `entity`, `killer`, `weapon`, `drops`*, `xp`* |
| `"entity_heal"` | はい | `entity`, `amount`*, `reason` |
| `"effect_apply"` | はい | `entity`, `effect`, `duration`*, `amplifier`* |
| `"projectile_hit"` | はい | `projectile`, `entity`, `pos` |
| `"explosion"` | はい | `world`, `center`, `power`*, `blocks`*, `entities` |
| `"entity_target"` | はい | `entity`, `target`* |
| `"portal_use"` | はい | `entity`, `from`, `to`* |

### ワールド {#world}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"chunk_load"` | いいえ | `world`, `chunk`, `generated` |
| `"chunk_unload"` | いいえ | `world`, `chunk` |
| `"block_physics"` | はい | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | いいえ | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | はい | `world`, `pos`, `extending`, `blocks` |
| `"weather_change"` | はい | `world`, `raining`*, `thundering`* |

`"weather_change"` はグローバルインスタンスで実行されます。

### サーバー {#server}

| イベント | キャンセル可能 | フィールド |
| --- | --- | --- |
| `"tick_start"` | いいえ | `tick` |
| `"tick_end"` | いいえ | `tick` |
| `"datapack_reload"` | いいえ | |
| `"server_started"` | いいえ | |
| `"server_stopping"` | いいえ | |
| `"autosave"` | いいえ | |
| `"plugin_enabled"` | いいえ | `plugin` |
| `"plugin_disabled"` | いいえ | `plugin`, `reason` |

`"tick_start"` と `"tick_end"` は、各リージョンとグローバルインスタンスに対して定義されています。それ以外はグローバルインスタンスで実行されます。

現在発火するもの：`"block_break"`、`"configuration_start"`、`"player_join"`、`"player_move_block"`、`"player_quit"`、`"pre_auth"`、`"status_ping"`、`"tick_start"`。サーバーはほかのイベントをまだ発火せず、`"tick_start"` もグローバルインスタンスでしか発火しません。
