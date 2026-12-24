---
title: エンティティ
description: エンティティの位置、動き、状態の読み取りと、エンティティのスポーン、移動、ダメージ、変更。
---

# エンティティ

プラグインはエンティティを `Entity` ハンドルで指定し、`EntitySnapshot` として読み取ります。エンティティの呼び出しはリージョンで実行され、そのリージョン内のエンティティに対して使えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

通常のリージョンイベント、プレイヤーに追従するタスク、リージョンコマンドでは、同じリージョンのエンティティを読み取り、`world_write` で変更を予約できます。読み取りに予約済みの変更は反映されません。変更はステップの終了時に順に適用され、呼び出しが失敗した場合は破棄されます。[モブ AI](providers.md#mob-ai)と[戦闘](providers.md#combat)のルールは変わりません。

## スナップショット {#snapshots}

`entity_snapshot(entity)` は `EntitySnapshot` を返します。

| フィールド | 内容 |
| --- | --- |
| `entity` | エンティティのハンドル。 |
| `kind` | エンティティタイプのレジストリエントリ。`id_name` に使います。 |
| `uuid_most`, `uuid_least` | UUID。 |
| `x`, `y`, `z` | 位置。 |
| `vx`, `vy`, `vz` | 動き。単位は 1 ティックあたりのブロック数です。 |
| `yaw`, `pitch` | 向き。 |
| `health` | 体力。生物でないエンティティでは 0。 |
| `flags` | 1 接地、2 スニーク中、4 ダッシュ中、8 炎上中、16 透明、32 発光、64 生物、128 プレイヤー。 |

見つからないエンティティに対しては `stale_handle`、ほかのリージョンのエンティティに対しては `out_of_region` で失敗します。

## 呼び出し {#calls}

エンティティを受け取る呼び出しはどれも、なくなったエンティティに対しては `stale_handle` で、エンティティのものでないハンドルに対しては `bad_handle` で失敗することがあります。何かを変更する呼び出しには `world_write` が必要です。呼び出し内でスポーンさせたエンティティは、同じ呼び出しの中でその後に変更できます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `entity_snapshot(entity)` | 上記のとおりエンティティを読み取ります。 | `stale_handle`、`out_of_region`。 |
| `entities_in_box(world, box)` | 参加順のプレイヤーに続き、ID 順のその他のエンティティ。 | 範囲のチャンクが 1 つでもリージョンの外にあれば `out_of_region`。最小と最大が逆の範囲、または 1024 チャンクを超える範囲は `bad_argument`。 |
| `entity_spawn(world, kind, at, nbt)` | `/summon` と同じように、リージョン内での召喚を予約し、ハンドルを返します。`nbt` は追加データの NBT コンパウンドか、空です。 | 召喚できない種類、または難易度ピースフルでは許可されない種類は `denied`。ワールドの外の位置、または `Passengers` を含む `nbt` は `bad_argument`。`out_of_region`。`mob_ai` の呼び出しの中と、エンティティのティック中に起きた死亡の `"player_death"` ハンドラーの中では `wrong_phase`。 |
| `entity_remove(entity)` | プレイヤー以外のエンティティを、倒さずアイテムも落とさずに削除します。 | プレイヤーは `denied`。`out_of_region`。 |
| `entity_teleport(entity, to)` | 同じリージョンのエンティティをテレポートします。リージョンをまたぐプレイヤーの移動はバリアで処理します。 | ワールドの外の位置、または有限でない角度は `bad_argument`。ワールドについては `bad_handle` または `stale_handle`。`"player_teleport"` ハンドラーの中では `denied`。`out_of_region`。 |
| `entity_set_velocity(entity, velocity)` | 速度を設定します。単位は 1 ティックあたりのブロック数です。 | 有限でない軸、または正負どちらかの向きに 10 を超える軸は `bad_argument`。`out_of_region`。 |
| `entity_damage(entity, amount, source, attacker)` | `/damage` と同じように、サーバーのルールに従ってダメージを与えます。`source` はダメージタイプで、`attacker` はこのリージョンのモブ、いなければヌルハンドルです。どのプレイヤーの功績にもなりませんが、プレイヤーが直近 100 ティック以内に傷つけたモブは、そのプレイヤーのキルとして数えられます。 | 負または有限でない量、ダメージタイプでない `source`、または攻撃者がプレイヤーか、飼い主のいる手なずけられた動物の場合は `bad_argument`。`out_of_region`。 |
| `entity_heal(entity, amount)` | 最大体力まで回復します。 | 負または有限でない量は `bad_argument`。`out_of_region`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | ステータス効果を付与します。`duration` の単位はティックで、-1 なら終わりがありません。`flags`：1 環境効果、2 パーティクルを表示、4 アイコンを表示。 | 0 または -1 より小さい持続時間、0 から 255 の範囲外の増幅値、ほかのフラグは `bad_argument`。`out_of_region`。 |
| `entity_remove_effect(entity, effect)` | ステータス効果を取り除きます。 | ステータス効果でないものは `bad_argument`。`out_of_region`。 |
| `entity_nbt_read(entity)` | `/data get entity` で表示されるエンティティの NBT。 | `out_of_region`。1 MiB を超えると `budget_exceeded`。 |
| `entity_nbt_merge(entity, nbt)` | `/data merge entity` と同じように、NBT をエンティティにマージします。 | プレイヤーは `denied`。1 つの NBT タグでないバイト列は `bad_layout`、コンパウンドでないタグは `bad_argument`。`out_of_region`。1 MiB を超えると `budget_exceeded`。 |

変更の呼び出しは、パーミッションチェックなど、エンティティを変更できない呼び出しの中では `wrong_phase` も返します。`"mob_ai"` の呼び出しの中では、すでに存在するエンティティを変更する呼び出しは、行動しているモブに対してだけ使えます（[モブの AI](providers.md#mob-ai)）。

読み取りにはプレイヤーの NBT とカスタムエンティティが保持するキーも含まれます。マージはエンティティの UUID を保持し、コマンドと同様にプレイヤーは変更できません。セレクターでは `@e[type=my_plugin:wisp]` のように登録済みの種類を指定できます。 保持されたキーの名前がカスタムデータスロットと同じで、値がそのコーデックに適合する場合、その値がスロットに使われます。

次のプラグインは、プレイヤーがクリックした鐘から 8 ブロック以内にいるすべてのモブを発光させます：

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

`events` と `world_write` が必要です。リージョンの端の近くでは範囲がリージョンの外に出ることがあり、その場合 `entities_in_box` は `out_of_region` で失敗します。

## サーバー全体に対して {#for-the-whole-server}

[`whole_world`](calling-the-host.md#the-whole-world) を与えられたプラグインは、サーバースコープの呼び出しでさらに多くのことができます。エンティティの状態を詳しく読み、ゲームがエンティティに対して行うことのほとんどを行えます。これらの呼び出しは、どのワールドのエンティティも、プレイヤーも受け取り、サーバーのその時点の状態を読みます。それ以外の場所では `wrong_phase` を返します。

| 呼び出し | 内容 | 失敗 |
| --- | --- | --- |
| `entity_body(entity)` | 保存データにはないエンティティの状態。NBT のコンパウンドで、内容は下のとおりです。 | `stale_handle`。 |
| `entity_attribute(entity, attribute)` | 属性を NBT のコンパウンドで返します。`base`、すべての修飾子を含む `value`、そして `modifiers`。修飾子にはそれぞれ `id`、`amount`、`operation` があります。 | エンティティが持たない属性は `not_found`。 |
| `world_entities(world)` | ワールドに読み込まれているすべてのエンティティの `EntitySnapshot`。プレイヤーが参加順に並び、続いてほかのエンティティがエンティティ ID 順に並びます。 | 読み込まれていないワールドは `stale_handle`。 |
| `entity_act(entity, act, with)` | エンティティに対して、下の[アクション](#acts)の 1 つを行います。 | 存在しないアクションは `bad_argument`。`set_guards` で保護されているエンティティは `denied`。 |
| `world_act(world, act, with)` | ワールドに対するアクションを行います。 | `bad_argument`。 |

`entity_act` と `world_act` には `world_write` が必要です。次のコマンドは、プレイヤーが何を身に着けていてもハート 2 つ分を奪います。コマンドを実行した人が攻撃者になります：

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.21")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### エンティティの状態 {#what-an-entity-is}

`entity_body` には次のキーがあります。そのエンティティに関係のないものは含まれません：

| キー | 内容 |
| --- | --- |
| `number` | パケットで使われる ID。 |
| `box` | 当たり判定の箱。最も低い角の `x`、`y`、`z`、続いて最も高い角の値です。 |
| `eyes` | 足元から目までの高さ。 |
| `pose` | 姿勢。`standing` など。 |
| `ticks` | 存在している時間。単位はティックです。 |
| `vehicle`、`passengers` | 乗っている相手と、乗せている相手の UUID。 |
| `target` | モブが狙っている相手の UUID。 |
| `killer` | 最後に傷つけ、倒したときに功績を得るプレイヤーの UUID。 |
| `camera` | スペクテイターが視点を借りている相手の UUID。 |
| `item`、`hand`、`using`、`used` | 使っているアイテム、手（0 がメインハンド、1 がオフハンド）、残りのティック数、そしてプレイヤーなら経過したティック数。 |
| `last_damage`、`no_damage_ticks` | 最後に受けたダメージの大きさと、それを超えない攻撃があと何ティック効かないか。 |
| `attack_ticks` | プレイヤーが最後に攻撃してからのティック数。少ないと次の攻撃が弱くなります。 |
| `arrows`、`stingers` | 刺さっている矢と針の数。 |
| `flags` | 当てはまるもののリスト。`water`、`lava`、`rain`、`snow`、`bubbles`、`climbing`、`gliding`、`swimming`、`sneaking`、`sprinting`、`jumping`、`blocking`、`glowing`、`invisible`。 |

### アクション {#acts}

アクションは、1 つの語と、必要なものを入れた NBT のコンパウンドです。とくに断りがなければ、キーは省略できます。コンパウンドの中では、エンティティはハンドルを long で、`at` と `to` は 3 つの double のリストで、`pos` は 3 つの int の配列で、テキストはコンポーネントの NBT で表します。

アクションは、その呼び出しが先にエンティティについてキューに入れたものの後、すぐに行われます。そのため、呼び出しが次に読む内容には結果が含まれます。あとで呼び出しが失敗しても取り消されず、プラグインにイベントは届きません。コンパウンドに `after` を入れると、呼び出しが終わってから行われ、プラグインにイベントが届きます。

イベントのハンドラーの中では、サーバーはステップの途中です。そこではアクションはステップの終わりに行われ、答えは `{later:1b}` になります。`"server_started"`、`"server_stopping"`、`"restart_handoff"`、`"player_join"` は例外で、アクションはすぐに行われます。ネイティブプラグインのアクションは、いつも呼び出しが終わるまで待ちます。

どのエンティティにも使えるもの：

| アクション | 内容 | 受け取るもの |
| --- | --- | --- |
| `set` | 保存データを変更します。 | マージするコンパウンド `patch` と、取り除くキーのリスト `remove`。プレイヤーの場合は、`Health`、`Fire`、`Air`、`Tags`、`data` など、アイテム、場所、能力以外にゲームが保存するものだけです。 |
| `attribute` | 属性を変更します。 | `attribute` と、double の `base`、`reset`、修飾子の ID である `add`（`amount` と `operation` を添えます）、修飾子の ID である `remove` のどれか。`keep` を 0 にして追加した修飾子は保存されません。 |
| `hurt` | ダメージを与えます。答えは `hurt` と `dead`。 | `amount`、ダメージタイプの `type`、攻撃者の `by`、矢のように当たったものを示す `direct`、どこから来たかを示す `at`。`final` は、どんな防御があっても最終的に減る量です。 |
| `kill` | 倒します。 | `type`。 |
| `effect`、`remove_effect` | ステータス効果を付与または取り除きます。答えは `changed`。 | `id`、ティック単位の `duration`、`amplifier`、`flags`。`entity_add_effect` と同じです。`id` のない `remove_effect` はすべて取り除きます。 |
| `ride` | 何かに乗せるか、降ろします。できないときは `conflict` を返します。 | `on`。降ろすときは何も入れません。 |
| `state` | していることを変更します。 | 0 か 1 の `sneaking`、`sprinting`、`gliding`、`swimming`、`jumping`、`glowing`、`invisible`、雷の `visual_only`。ブロックを通り抜けさせる `no_physics` (プレイヤーでは次のティックまで)。そして `no_damage_ticks`、`last_damage`、`attack_ticks`、`arrows`、`stingers`。 |
| `swing` | 手を振ります。 | `hand`。 |
| `event`、`animate`、`hurt_look` | 見ている人に、エンティティイベント、アニメーション、またはダメージを受けたときの赤い揺れを見せます。 | `event`、`action`、または `yaw`。 |
| `by_default` | どのプラグインも表示や非表示を決めていないプレイヤーに見えるかどうか。 | 0 か 1 の `on`。 |
| `target`、`attack` | モブに何かを狙わせるか、1 回攻撃させます。 | `to`。`target` で省略すると、狙うのをやめます。 |
| `walk` | モブをどこかへ歩かせます。 | `to` と `speed`。`to` がなければ止まります。 |
| `look` | モブにどこかを見させます。 | `at`。 |

プレイヤー用のもの：

| アクション | 内容 | 受け取るもの |
| --- | --- | --- |
| `kick` | 切断します。 | `reason`。 |
| `say` | 本人が入力したようにチャットで発言します。プラグインにも届きます。 | 256 文字までの `text`。 |
| `respawn` | 死んでいればリスポーンさせます。 | |
| `respawn_point` | リスポーンする場所を設定するか、忘れさせます。 | `pos`、`dimension`、`yaw`、`pitch`、`forced`。 |
| `sleep`、`wake` | ベッドに寝かせるか、起こします。`sleep` の答えは `slept`。 | `pos`。時刻に関係なく眠らせるなら `forced`。 |
| `sleep_ignored` | 本人が眠らなくても夜が明けるようにします。 | `on`。 |
| `camera` | スペクテイターの視点を何かに移します。 | `to`。自分の視点に戻すときは何も入れません。 |
| `stat` | 統計を設定します。 | `kind`、`value`、`count`。 |
| `cooldown` | アイテムを使えない時間を設定します。 | `group` と `ticks`。 |
| `mend` | 身に着けているものを経験値で修理します。答えは残りの量 `left`。 | `amount`。 |
| `active` | `player-idle-timeout` に対して、何か操作したものとして数えます。 | |
| `save` | 今すぐ保存します。 | |
| `commands` | コマンドの一覧を送り直します。 | |
| `hide` | プレイヤーやエンティティを本人から隠すか、見せます。 | `uuid` と `on`。 |
| `list` | プレイヤーを本人のプレイヤーリストから外すか、載せます。 | `uuid` と `on`。 |
| `tab_name`、`tab_order` | プレイヤーリストでの名前、または順番を設定します。 | `name` または `order`。 |
| `tab_text` | プレイヤーリストの上と下のテキストを設定します。 | `header` と `footer`。 |
| `transfer` | 別のサーバーへ移します。 | `host` と `port`。 |
| `store_cookie` | クライアントにバイト列を預けます。 | `key` と、5120 バイトまでの `value`。 |
| `completions` | チャットの補完候補を変更します。 | `action`（0 追加、1 削除、2 設定）と `words`。 |
| `add_pack`、`remove_pack` | リソースパックを勧めるか、取り除きます。 | `id`、`url`、`hash`、`required`、`prompt`。`id` がなければすべて取り除きます。 |

次のものはプレイヤーのクライアントの表示だけを変えます。サーバーが次に本来の内容を送るまで続きます：

| アクション | 見せるもの | 受け取るもの |
| --- | --- | --- |
| `show_block`、`show_blocks` | 別のブロック。 | `pos` と `state`、または、それぞれの `x`、`y`、`z`、状態を並べた int の配列 `blocks`。 |
| `show_tile` | ブロックエンティティの別のデータ。 | `pos`、`type`、`data`。 |
| `show_crack` | 壊れかけのブロック。 | `pos`、見せるブロックごとの番号 `id`、0 から 9 の `stage`。 |
| `show_level_event` | レベルイベント。 | `pos`、`event`、`data`。曲を取るイベントでは、`data` の代わりにそのレコードのアイテム `record`。 |
| `show_experience` | 別の経験値バー。 | `progress`、`level`、`total`。 |
| `show_health` | 別のハートと満腹度、または本来のもの。 | `health`、`food`、`saturation`。 |
| `health_scale` | 満タンの体力をこのポイント数で見せます。2 ポイントでハート 1 つ分です。退出するまで続きます。 | `scale` と `on`。 |
| `compass` | コンパスが指す別の場所。 | `pos`、`dimension`、`yaw`。 |
| `show_effect` | 効果。`gone` を入れると効果なし。 | `entity`、`id`、`amplifier`、`duration`、`flags`。 |
| `show_event`、`show_hurt` | エンティティイベント、またはダメージを受けたときの揺れ。 | `entity` と、`event` または `yaw`。 |
| `show_equipment` | エンティティが持っているものと身に着けているもの。 | `entity` と、アイテムのコンパウンド `slots`。 |
| `stop_sound` | 音を止めます。 | `sound` と `category`。 |
| `game_event` | 雨などのゲームイベント。 | `event` と `param`。 |

`world_act` で何かを行うものは `explode` だけです。`at`、128 までの `power`、`fire`、0 ならブロックを壊さない `breaks`、`source` を受け取ります。

### 参照 {#looks}

名前が `get_` で始まるアクションは見るだけで、見つけた内容を答えます。イベントのハンドラーの中でも同じです。ネイティブプラグインには `wrong_phase` を返します。

| 参照 | 答え | 受け取るもの |
| --- | --- | --- |
| `get_data` | エンティティの保存データ。 | 一部だけ必要なら、リスト `keys`。 |
| `get_synced` | クライアントが持つ値ごとのバイト配列 `values`。順に、値の ID、既定値と違えば 1、同じなら 0、続いて `set_entity_data` と同じ形のシリアライザーの ID と値。 | |
| `get_viewers` | クライアントがそれを持っているプレイヤーの UUID `viewers` と、`by_default`。 | |
| `get_guards` | あるダメージを各種の防御がどれだけ減らすかを示す `guards`。 | `type` と `amount`。 |
| `get_sees` | 1。プラグインがプレイヤーから隠しているものは 0。 | `uuid`。 |
| `get_client` | `brand`、`address`、`input`、`idle_ms` など、プレイヤーのクライアントについてサーバーが知っていること。 | |
| `get_respawn` | プレイヤーのベッドやアンカーでリスポーンする場所。`dimension`、`at`、`yaw`、`pitch`。 | |
| `get_stat`、`get_cooldown` | `count` または `ticks`。 | `kind` と `value`、または `group`。 |

ワールドについては `world_act` を使います：

| 参照 | 答え | 受け取るもの |
| --- | --- | --- |
| `get_ray` | 線が最初に当たるブロック。`at`、`block`、`face`。 | `from`、`to`、1 なら移動を妨げるものだけの `solid`、1 なら水源など源だけ、2 ならすべての液体の `fluids`。 |
| `get_near` | 箱の中にあるもののハンドル `entities` と、それぞれ 6 つの double の `boxes`。 | 6 つの double の `box`。 |
| `get_loot` | ルートテーブルの `type` と、`roll` が 1 ならそこから出る `items`。どこにも置かれません。コンテナの各スロットに 1 バイトずつ、埋まっていれば 1 の `filled` を渡すと、アイテムが入る `slots` も返ります。 | `table`。引くときは 3 つの double の `at` と、テーブルが必要とする `luck`、`tool`、ダメージタイプの `damage`、ブロックの状態の `block`、`block_data`、`explosion_radius`、ハンドルの `this`、`attacker`、`direct`、`player`、`interacting`、`target`。`random` は使う `java.util.Random` の状態で、引いたあとの状態で返ります。 |
| `get_burn` | アイテムが燃料として燃える `ticks`。燃えないものは 0。溶鉱炉や燻製器ではもっと早く燃え尽きます。 | アイテムの `item`。 |
| `get_saved` | プレイヤーの保存された `data`、統計の `count`、または最初に来た時刻、最後にログインした時刻、最後に見られた時刻。オンラインでなくてもかまいません。 | `uuid` と、`kind` と `value`、または `times`。 |

## カスタムのエンティティタイプ {#custom-entity-types}

プラグインが[登録](registries.md)したエンティティタイプは、`entity_spawn` で、また `summonable` なら `/summon` でスポーンします。そのエンティティは、位置、回転、タグなど、どのエンティティにもあるものを持ち、大きさはその種類のもので、0 × 0 にもできます。種類に [`physics` コールバック](registries.md#callbacks)がなければ、その場にとどまります。あれば、そのコールバックがティックごとに動かします。保存するときは、プラグイン自身のキーなど、サーバーが読まないキーをすべて残します。保存されたエンティティは、そのプラグインが読み込まれていなければ、チャンクの読み込み時に破棄されます。バニラが知らない種類のエンティティを破棄するのと同じです。

[リマップ](raw-packets.md#registry-remapping)でカスタムの種類を知っているクライアントには、その種類を送ります。それ以外には `add_entity` でバニラの `template` を送り、省略時はエンティティを送りません。`modded_clients` がなければ `width`、`height`、`eye_height` はテンプレートと一致する必要があり、一致しないと登録は `bad_argument` を返します。テンプレートの範囲内の `data` スロットには同じインデックスのシリアライザーが必要で、範囲外のスロットはバニラのクライアントに送りません。保存時はカスタムの種類の ID を保持します。

リファレンス（英語）：[エンティティ](../../../../../docs/plugins/api/entity.md)。
