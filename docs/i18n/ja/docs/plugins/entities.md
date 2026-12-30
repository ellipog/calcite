---
title: エンティティ
description: エンティティの位置、動き、状態の読み取りと、エンティティのスポーン、移動、ダメージ、変更。
---

# エンティティ

プラグインはエンティティを `Entity` ハンドルで指定し、`EntitySnapshot` として読み取ります。エンティティの呼び出しはリージョンで実行され、そのリージョン内のエンティティに対して使えます。[live インスタンス](live-instance.md#entities)には、サーバー上のどのエンティティにも使える独自の呼び出しがあります。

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

## チャンクへのアクセスとエンティティの検索 {#chunk-access-and-entity-queries}

API 1.154 以降では、`ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` で二つの角で囲まれた範囲の全チャンクを両端も含めて調べます。上下限が逆の場合、1024 チャンクを超える場合、ブロック座標が `i32` の範囲を外れるチャンクがある場合は `bad_argument`、ワールドのハンドルが古い場合は `stale_handle` になります。

リージョンスコープでは、リージョンがすべてのチャンクを所有している場合に限り真になります。このコールバックに一時的に貸し出されたチャンクも対象です。有効な範囲なら、`whole_world` を持つサーバースコープでは真、グローバルスコープとライブスコープでは偽になります。所有者は分かりません。チャンクの読み込み、書き込み権限、次回のアクセスも保証されません。

`calcite.regions` の `owns_chunk`、`owns_block`、`owns_location` は半径 0～15 チャンクの正方形を調べます。既定値は 0 です。`owns_entity` は `out_of_region` なら偽を返し、他のエラーはそのまま返します。

`ctx.entities_in_box_filtered(world, box, filter)` には `BlockBox` と、このプラグインが今回のロード時に登録した `Filter` を渡します。位置の判定、スナップショット、順序は `entities_in_box` と同じで、アクセス範囲は広がりません。

SDK の `entities` と `nearest` ではフィルターを省略できます。`Aabb` の下限を含み上限を含まない範囲で、正確な位置を判定します。`nearest` は `Vec3` の点を受け取り、同じ距離なら最初に一致したエンティティを選びます。各軸の幅は正にし、点の座標には有限の値を使います。

`count_in_block` はリージョン外では `none`、アクセスできるブロックに該当するエンティティがいなければ `some(0)` を返します。

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## 攻撃に使う武器 {#attack-weapons}

リージョン内または `whole_world` がある場合は `AttackWeapon.read(ctx, entity)` を使います。プレイヤーの場合は `ctx.player_entity(player)` の結果を渡します。ライブインスタンスでは `AttackWeapon.live(ctx, entity)`（`live_entity_weapon`） を使います。取得できるのは現在のスタックです。待機中の変更はコミット後に反映されます。

`source` の型は `WeaponSource` です。プレイヤーでは突きに使っている手、回転攻撃、メインハンドの順に優先されます。手にアイテムがあっても回転攻撃は素手の場合があります。モブと防具立てではメインハンドを使います。省略可能な `item` は独立した `ItemEdit` で、編集してもエンティティには影響しません。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

矢と光の矢は発射に使う武器と拾えるアイテムを別々に保持します。`saved_launcher()` は保存された ID で弓とクロスボウを識別し、その他の ID は `SavedLauncher.Other(id)` として保持します。コマンドでスタックを指定でき、命中で武器が壊れることもあります。ID だけでは実際の発射方法はわかりません。トライデント、雪玉、氷玉はそれぞれ自身のスタックを使います。SDK は未知の取得元を `WeaponSource.Other(name)` として保持します。ロケット花火には武器スロットがありません。

## 使用中のアイテム {#active-item-use}

`ActiveUse.read(ctx, entity)` は、プレイヤー、モブ、防具立てが前回の更新時に使っていたアイテムを読み取ります。`ActiveUse.player(ctx, player)` は `player_entity` でエンティティを取得します。どちらも `RegionCtx` または `ServerCtx` で `entity_active_item` を呼び出します。コールバックからローカルの対象エンティティにアクセスできれば、追加の権限は不要です。`LiveCtx` では `ActiveUse.live(ctx, entity)` が `live` 権限で `live_entity_active_item` を呼び出します。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

読み取りは状態を変更せず、保留中のスロット変更も反映しません。アイテムを使っていない場合や使用できるスタックがない場合は、空の無名 NBT 複合タグを `none` として返します。それ以外では `hand` は Int（`HAND_MAIN` = 0、`HAND_OFF` = 1）です。`item` は Compound で、独立した `ItemEdit` として読み取れます。スタックの ID と個数は `item_id()` と `amount()` で取得します。

`duration`、`remaining`、省略可能な `block_delay` は符号付き Int のティック数です。負の値を取れるのは `remaining` だけです。`elapsed()` は `i64` で `duration` から `remaining` を引きます。防御開始までの遅延はプレイヤーだけにあり、既定値、上書き、削除を反映します。遅延の値があり、その時間が経過すると `blocking()` が true になります。命中やダメージの予測はできません。プレイヤーの `duration` は使用を始めたときの長さです。モブの場合は、いま使っているスタックから計算されます。

ハンドルが古い場合、生物以外のエンティティを指定した場合、必要なバインドがない場合、リージョンが違う場合、または応答が 1 MiB を超える場合は読み取りに失敗します。`entity_land` と `mob_item_damage` では、イベントの対象になっているモブ自身は読み取れず、`wrong_phase` になります。

## エンティティの操作入力 {#actor-controls}

`LiveCtx` では、`calcite.actor_controls` の `ActorControls.read(ctx, entity)` が `live` 権限で `live_actor_controls` を呼び出します。`horizontal_collision` と `vertical_collision` は常に取得できます。地形やブロックの情報が足りない場合、`climbing` は `none` です。チャンクは要求しません。

プレイヤーの `source` は 最後に報告された `PlayerKeys` を持つ `ControlSource.Player` です。`input_flags` の各ビットは `forward()`（1）、`backward()`（2）、`left()`（4）、`right()`（8）、`jump()`（16）、`sneak()`（32）、`sprint()`（64）に対応します。`sideways_axis()` は左、`forward_axis()` は前が正です。逆方向のキーは互いに打ち消し合います。プレイヤーのヨー角や上方向の入力は推定しません。

モブと防具立てでは、`ControlSource.Mob` の `MobControls` に `body_yaw`、`sideways`、`upward`、`forward`、`jumping` が入ります。移動量や移動予測は含まれません。ハンドルが古い場合、対象がリモートまたは生物以外のエンティティの場合、応答が 1024 バイトを超える場合は読み取りに失敗します。

## ドロップしたアイテム {#dropped-items}

リージョン内の `minecraft:item` に対して、または `whole_world` を使って `calcite.dropped_items` を呼び出します。省略可能な 2 つの UUID は役割が異なります。`owner` は拾えるプレイヤーを 1 人に限定し、`thrower` は投げた人を記録します。`ready_for` が確認するのは所有者と待ち時間だけです。スタックの紐付け、保護、イベント、インベントリの空きも影響します。ホッパーは所有者も待ち時間も無視し、モブは所有者を無視します。

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` は `world_write` を使って 1 件の変更をキューに入れます。省略したフィールドの値は変わりません。`clear_owner` と `clear_thrower` で UUID を消せます。同じ呼び出しの中で出現させたアイテムはまだ変更できないため、出現時の NBT にフィールドを入れてください。読み取り時にはエンティティの NBT 全体を取得し、変更時にはスタックを読み込み直すため、毎ティックの実行は避けてください。

`health` はドロップしたアイテムの残り体力を 1 から 32767 の範囲で設定します。スタックの耐久値は変わりません。

`age` の範囲は -32768 ～ 32767 です。6000 ティックでアイテムが消えます。`FROZEN_AGE` で経過時間の加算が止まります。`pickup_delay` の範囲は 0 ～ 32767 ティックです。一部のモブもこの待ち時間を確認します。`NEVER_PICKUP` では待ち時間が減りません。どちらの特殊値でもスタックはまとめられません。該当フィールドを 0 にすると、寿命を最初から数え直すか、待ち時間を終了できます。ライブインスタンスでは `live_set_age` と `live_set_pickup_delay` で即座に変更できます。

正確な位置を `Vec3` で指定するには `DropEdit.spawn` を、`BlockPos` が示すブロック内にランダムに出現させるには `DropEdit.scatter` を使います。後者は `random_float` でプラグインの乱数列から値を三つ取り、各軸の中央半分の範囲で位置を選びます。そこからアイテムの高さの半分にあたる 0.125 ブロック分だけ Y 座標を下げます。

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

必要に応じて `owner` や `thrower` を指定します。出現時には `clear_owner` と `clear_thrower` は使えません。拾えるまでの待ち時間は既定で 10 ティックです。

どちらの呼び出しにも `world_write` が必要です。`world_drop_item` は ID を予約する前に、渡したスタックを保存できることと、スタックにもその中身にも紐付けがないことを確認します。`entity_spawn` の保護とキャンセルの規則が適用されるため、返されるハンドルは仮のものです。プレイヤーのアイテムは減らず、受領証も発行されません。`item_drop` と `player_drop_result` は発生しません。

## 範囲効果の雲 {#area-effect-clouds}

リージョン内の既存の `minecraft:area_effect_cloud` を `CloudState.read` で読み取ります。`whole_world` でも利用できます。エンティティの NBT 全体を読む処理です。ここでは所有者の UUID は読み取り専用です。保存された効果の持続時間は倍率を適用する前の値です。`custom_color` には明示的に指定した色だけが入ります。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` は待機終了後のティック数です。`-1` にすると時間経過では消えません。変更しても雲の経過時間はそのままです。半径は 0 以上 32 以下の有限値にします。待機時間と再適用までの時間に負の値は指定できません。組み込みのポーションと効果のみ使用してください。縮小中の雲の半径が `0.5` 未満なら、次のアクティブなティックで消えます。

`put_custom` は既存の種類を既定でスキップします。`replace: true` では最初の一致を置き換え、`remove_custom` は一致するものをすべて削除します。`CloudEdit.apply` は `world_write` によるマージを 1 件キューに入れます。省略したフィールドは変わりません。`custom_effects` はリスト全体を置き換えるため、変更をまとめて適用してください。空のリストで消去できます。後のコールバックで読み直して結果を確認します。

`CloudEdit` で `base` や `custom_color` に `none` を指定すると現在の値が残ります。どちらもこの方法では削除できません。2 つのプラグインが同じ効果リストを読み取って別々に編集すると、両方の呼び出しが成功しても、後のリストが先のリストを置き換えます。

## 村人の噂 {#villager-gossip}

リージョン内または `whole_world` で村人や村人ゾンビのデータを読み取ります。ライブインスタンスでは `VillagerGossip.live(ctx, entity)` を使えます。どちらもエンティティの NBT 複合タグ全体を一度読み取ります。複数の UUID を調べる際は結果を再利用してください。

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` には読み取り済みの保存データの複合タグを渡せます。`Gossips` フィールドがない場合は `none`、空のリストの場合は `by_target` が空のマップになります。不正なレコードは `bad_layout`、1 MiB を超えるデータの読み取りは `budget_exceeded` を返します。SDK が知らない種類の噂は無視されます。

`Reputation` は元の点数を保持します。`weighted()` は `major_negative` を −5 倍、`minor_negative` を −1 倍、`minor_positive` を 1 倍、`major_positive` を 5 倍、`trading` を 1 倍して合計し、`i64` で返します。取引価格は取引の内容やほかの効果にも左右されます。

## モブの変化 {#mob-conversions}

`calcite.conversions` は `live` を許可されたネイティブプラグインで使えます。対象は完全にロードされたチャンクにいる、生きているローカルのバニラモブです。`live_conversion_state` は指定した種類の変化を読み取ります。時間を進めたり乱数を引いたりしません。`live_conversion_edit` はその場で変更を適用し、状態が変わったときだけ `true` を返します。保護設定によって変更が拒否されることがあります。対象が処理中なら `conflict` になります。サーバーが複数のスレッドでエンティティを処理する場合、`LIVE_CALL_ENTITY_TICK` の間はすべての対象が処理中です。その場合は `LIVE_CALL_TICK_END` を使ってください。

この例では治療中の残り時間を最大 100 ティックに短縮し、プレイヤーの UUID を保持します。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

停止中とゾンビ化では `remaining` が `none` になります。SDK に負のティック数は渡せません。残りがゼロなら、次に条件を満たすティックで変化を試みます。通常のスポーン判定も行われます。

`water` は目が水中にある `zombie`、`husk`、`frostbite` が対象です。`powder_snow` は凍結を防ぐ装備がなく、粉雪の中にいる `skeleton`、`zombie`、`husk`、`drowned` が対象です。`none` を渡すと停止し、さらされた時間もリセットします。AI を無効にするとどちらも一時停止します。条件から外れると、次の AI ティックでその種類の進行状況がリセットされます。条件を満たしていないモブで開始した場合も同じです。

`cure` は `zombie_villager` の治療を始めるか、残り時間を変更します。AI が無効でも治療は進みます。弱体化を解除して攻撃力上昇を付けるのは開始時だけです。`quiet` で開始音を抑えられます。攻撃力上昇には独自の持続時間があります。治療中のモブを読み込み直すと開始時の効果が再び適用され、攻撃力上昇の持続時間が延びることがあります。

`credit` で治療中に記録するプレイヤーを変更できます。`cure` と `credit` に `none` を渡すと記録を消します。すべてゼロの UUID でも指定したことになります。`retime_cure` は記録を保持し、治療前ならプレイヤーを指定せずに開始します。`stop_cure` は治療を止め、記録も消します。

`piglin`、`piglin_brute`、`hoglin` には `zombification` で経過ティック数（0 ～ 300）と耐性の片方または両方を設定できます。`running` は足元のバイオーム、AI、耐性で決まります。300 に達すると、次に条件を満たすティックで変化します。安全なバイオームにいるか耐性があれば、次の AI ティックでカウントがリセットされます。

## モブのタイマー {#mob-timers}

`calcite.mob_timers` にはモブの変化と同じ `live` 権限と保護ルールが適用されます。選択したフィールドはその場で一括更新され、変更があったときだけ `true` が返ります。次の例では手動で点火した導火線の火を消し、経過時間をリセットします。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

`ignited` だけを解除するとクリーパーがしぼみ始めます。AI によって再び膨らむこともあります。AI が無効でも導火線の時間は進み、爆発は通常のティックで判定されます。`elapsed` は変更後の `duration`（1 ～ 32767 ティック）以下にしてください。経過時間と膨らむ方向は保存されません。経過時間と `duration` はクライアントに送られないため、変更した導火線と画面上の膨らみ方が合わないことがあります。帯電すると基本半径（0 ～ 64）が倍になります。

`MobTimer.limit_vex` に `none` を渡すとヴェックスの寿命制限がなくなります。`age_endermite` はエンダーマイトの生存ティック数を設定します。加算が止まるのは永続化した場合だけです。2400 に達すると、永続化の有無や AI の設定にかかわらず次のティックで消えます。`cooldown_allay` に -1 を指定するとアレイの複製を停止し、0 で複製できるようになります。`reset_allay` は待ち時間を 6000 ティックに設定します。

ミツバチには `BeeTimers.read` と `BeeEdit` を使います。`nectar` を `true` にすると `without_nectar` がゼロに戻ります。蜜を持つ場合に正の値は指定できません。`anger_ticks` をゼロにすると怒りが収まり、AI が有効なミツバチは次のティックでターゲットを失います。AI によって再び怒ることがあります。`since_sting` は保存されません。AI が無効でも巣に入るまでの待ち時間は減ります。刺してからの時間と蜜を持たない時間の計測は止まります。怒りの持続時間を正の値にする場合、終了時のゲーム時刻も正の値で、`i64` の範囲内である必要があります。

| SDK の型 | 読み取り | 変更 |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## モブの状態 {#mob-states}

API 1.175 から、`calcite.mob_states` でモブが何をしているかを読み取り、変更できます。権限と保護のルールは[モブのタイマー](#mob-timers)と同じです。変更は、モブ自身の AI が行ったかのようにその場で反映されます。AI が有効なら、次のティックで再び変わることがあります。`NoAI` のモブは姿勢を保ちますが、カウントは進みます。次の例では、パンダが座り、約 0.5 秒後にくしゃみをします。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` と `FoxEdit` は、指定したフィールドだけを変更します。表の `LIVE_FIELD_*` は `MobState` に渡します。たとえば `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` でネコが寝そべります。`is_on` はオンかどうかを、`count` は数を読み取ります。

| モブ | 読み取りと変更 | 読み取りのみ |
| --- | --- | --- |
| パンダ | `PandaState`, `PandaEdit` | |
| キツネ | `FoxState`, `FoxEdit` | |
| スニッファー | `SnifferState` | |
| カッパーゴーレム | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| ラマ | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| アレイ | `AllayDance` | |
| コウモリ | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| イルカ | `dolphin_treasure`, `lead_dolphin` | |
| カエル | `frog_tongue`, `aim_frog_tongue` | |
| ネコ | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| オオカミ | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| ウマ、ロバ、ラバ、アンデッドのウマ | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| シロクマ | `LIVE_FIELD_REARING` | |
| ラクダ | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| オウムガイ | `LIVE_FIELD_DASHING` | |
| ウーパールーパー | `LIVE_FIELD_PLAYING_DEAD` | |
| ストライダー | `LIVE_FIELD_SHIVERING` | |
| カメ | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| タラ、サケ、熱帯魚 | | `School` |
| ヒツジ、ムーシュルーム、ボグド、スノウゴーレム | | `LIVE_FIELD_SHEARABLE` |
| サルファーキューブ | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| すべてのモブ | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| エンダーマン | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| ガーディアン | `Laser` | `LIVE_FIELD_MOVING` |
| エヴォーカー | `Spell`, `wololo_target`, `set_wololo_target` | |
| イリュージョナー | `Spell` | |
| ウィッチ | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| ウィッチ、邪悪な村人、ラヴェジャー | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| ピグリン | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| ピリジャー、ヴェックス、ガスト | `LIVE_FIELD_CHARGING` | |
| ウィザー | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| クリーキング | | `LIVE_FIELD_ACTIVE` |

パンダは 32 ティックで転がるのをやめ、座って何かを持っている間だけ食べます。AI が有効で、生きているターゲットがいないキツネは、次のティックで身をかがめるのも首をかしげるのもやめます。AI が有効なウーパールーパーは、200 ティックの間、死んだふりをします。ウマは、`LIVE_FIELD_REARING` をオフにするか、誰かが乗るか、自分から後ろ足で立つまで、立ったままです。`LIVE_FIELD_DASHING` をオンにするとクールダウンが始まりますが、体は押し出されません。押し出すには `live_entity_motion` を使います。`SnifferState.Digging` では 120 ティック後に種が落ちます。`GolemState` はカッパーゴーレムの腕を動かすだけで、アイテムは移動しません。

アレイが踊るには、AI が有効で、10 ブロック未満の距離にジュークボックスが必要です。曲が流れていなくてもかまいません。`AllayDance.start` は、それ以外のブロックには `bad_argument`、AI が無効なアレイやパニック中のアレイには `conflict` を返します。ジュークボックスの曲が止まるか、壊されるか、遠くなりすぎると、アレイは自分で踊りをやめます。

`Caravan.join` はラマを今のキャラバンから外し、別のラマのすぐ後ろにつけます。そこにすでにラマがいれば `conflict`、キャラバンが輪になる場合は `bad_argument` を返します。変更されるラマのどれかが保護されていれば、何も変わりません。加えただけではラマは歩き出しません。すでにキャラバンについて歩いているラマは、先頭のラマがリードにつながれている間、新しい前のラマの後ろを歩き続けます。

コウモリは自分で別のブロックを選ぶことが多いので、誘導するには毎ティック `fly_bat` を呼び出します。`aim_frog_tongue` は舌を向けるだけで、何も食べません。餌をもらったイルカは、出発するときに新しい宝を探します。

ガーディアンの攻撃は -10 から数えます。レーザーは 0 で出て、80 で当たります。エルダーガーディアンでは 60 です。`Laser.set_ticks` は攻撃を進めたり戻したりし、`Laser.turn` はレーザーを表示するか隠すだけです。ターゲットがいないときにティックを設定したりレーザーをオンにしたりすると、`conflict` を返します。ウィッチの `LIVE_FIELD_DRINKING_TICKS` を変えられるのは、飲んでいる間だけです。

`Spell.show` は邪悪な村人の腕を魔法の色で上げるだけで、何も唱えません。`set_wololo_target` には生きているヒツジを指定し、エヴォーカーがその魔法を唱えている間だけ効果があります。ピグリンは、戦う相手を見つけると早めに踊りをやめます。ウィザーの左右の頭は、向けた相手が見えていて 30 ブロック以内にいる間、その相手を撃ちます。中央の頭は次のティックでウィザー自身のターゲットに戻ります。

クリエイティブモードに切り替えたプレイヤーなど、モブがもう攻撃できないターゲットに対しては、`mob_target` は none を返します。ウィザーは `LIVE_FIELD_PORTALS` をオンにするまでポータルを通りません。この設定は保存されないため、ウィザーが反対側に出るとオフに戻ります。

## 釣竿のキャスト {#fishing-casts}

`calcite.fishing` の `Cast` は、釣竿を 1 回投げたキャストのスナップショットです。釣り人の UUID、釣り針の状態、掛かっているエンティティ、魚が来るまで、食いつくまで、または逃げるまでのティック数、水が開けた水域として扱われるか、投げたときの釣竿の幸運と入れ食い、その後の待ち時間を引く範囲が入っています。読み取っても水は調べず、乱数も引かず、チャンクも読み込みません。

`Cast.read(ctx, hook)` はリージョン内、または `whole_world` がある場合に使えます。[`"fishing_hook_state"` と `"fishing_hook_progress"`](events.md#entities) の `hook` に使ってください。前者では釣り針はまだ変わる前の状態ですが、そこで掛かったエンティティはすでに付いています。live インスタンスでは `Cast.live(ctx, hook)` を、プレイヤー自身のキャストには `Cast.of(ctx, player)` を使います。プレイヤーが今いるワールドで糸を垂らしていなければ、`of` は `none` を返します。

水に浮いている釣り針では、一度に 1 つのカウントダウンだけが進みます。`timer` は魚が近づき始めるまでは `Wait`、食いつくまでは `Approach`、その後逃げるまでは `Bite` で、それぞれ残りのティック数を持ちます。`none` の場合は、釣り針が次に水中でティックを迎えたときに、ゲームが次の待ち時間を引きます。水から出ている間、カウントダウンは止まります。待ち時間と接近は雨で速まり、屋根で遅くなることがあるため、時計ではなく通知に合わせてください。

キャストを変更できるのは live インスタンスだけです。次の例では、長い待ち時間を 100 ティックに縮めます。

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` はカウントダウンの残りをそのティック数にし、それで変わったときだけ `true` を返します。待ち時間は 1 以上の任意の数、接近は 1 ～ 80、食いつきは残りのティック数までです。`restart` は接近または食いつきを終わらせ、新しい待ち時間を引きます。どちらもすぐに反映されます。続きは釣り針の次のティックが、いつもの音、パーティクル、通知とともに処理します。`restart` では、食いつきを逃したという通知は出ません。入れ食いがあると結果がゼロ以下になることがあり、その場合は釣り針が次に水中でティックを迎えるまで `timer` が `none` のままになります。

どちらも最初にスナップショットと釣り針を比べます。別のカウントダウンに移っているか、残りのティック数が違っていれば、何も変えずに `conflict` を返します。ティックごとに、また変更のたびにキャストを読み直してください。釣り人はそのキャストで釣りができる状態でなければなりません。生きていて、スペクテイターではなく、どちらかの手に釣竿を持ち、糸の届く範囲にいる必要があります。なくなったキャスト、投げ直されたキャスト、別のワールドに残されたキャストは `stale_handle`、完全にロードされていないチャンクは `not_found`、釣り針か釣り人の場所が保護されている場合は `conflict` になります。釣り針が処理中のときも `conflict` です。サーバーが複数のスレッドでエンティティを処理する場合、`LIVE_CALL_ENTITY_TICK` の間はすべての釣り針が処理中です。その場合は `LIVE_CALL_TICK_END` を使ってください。

`CastEdit` は、キャストがその後の待ち時間と接近をどの範囲から引くかを決めます。投げたのと同じティックで適用すれば、最初の待ち時間にも使われます。次の例では、釣竿や天気にかかわらず、そのキャストのどの魚も水中で 40 ～ 80 ティック経つと近づき始めます。

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | `Cast` では | ゲーム本来の値 | 決める内容 |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 ～ 600 | 魚が近づき始めるまでのティック数。入れ食いで差し引く前の値で、1 以上です。 |
| `approach` | `approach_range` | 20 ～ 80 | 食いつくまでのティック数。1 ～ 80 です。 |
| `angle` | `angle_range` | 0 ～ 360 | 魚が現れる方向。-360 ～ 360 度で、0 は釣り針の南、90 は東です。そこから少しずつそれていきます。 |
| `lure` | `lure_counts` | `true` | 釣竿の入れ食いで待ち時間が短くなるか。 |
| `rain` | `rain_counts` | `true` | 雨で魚が速くなるか。 |
| `sky` | `sky_counts` | `true` | 屋根で魚が遅くなるか。 |

省略したものはそのまま残ります。`apply` は最初に変更全体を確認し、何かが変わったときだけ `true` を返します。上と同じく、そのキャストで釣りができる釣り人が必要ですが、釣り針の状態は問いません。進行中のカウントダウンはそのまま続くので、新しい範囲からすぐに引くには `restart` を呼び出してください。入れ食いが有効な場合、最長の待ち時間は `cast.lure` より大きくなければなりません。そうでなければ魚は決して来ないため、`apply` は `bad_argument` を返します。

この設定はそのキャストのすべての魚に適用され、釣り針が別のワールドに移っても引き継がれます。次のキャストはゲーム本来の値から始まります。誰も変更していないキャストは、プラグインがない場合と同じ乱数を引きます。プラグインが接近や食いつきを始めさせたり、新しい食いつきの長さを選んだり、釣り針にエンティティを付けたりすることはできません。`"projectile_launch"` でこの設定を選ぶこともできません。

ルートテーブルは `open_water` に従います。ゲームが水を調べるのは魚が近づいている間と食いついている間だけで、一度不合格になると、その魚がいなくなるまで変わりません。それ以外のときは、水の状態にかかわらず `true` です。`caught` がないのに `attached` が真なら、そのエンティティは別のリージョンにいるか、もう存在しません。存在しなければ、釣り針が次のティックで気づきます。カウントダウンも設定も保存されません。

| SDK | 関数 |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

live インスタンスは[糸を引いたり巻き取ったりする](live-instance.md#entities)こともできます。

## 呼び出し {#calls}

エンティティを受け取る呼び出しはどれも、なくなったエンティティに対しては `stale_handle` で、エンティティのものでないハンドルに対しては `bad_handle` で失敗することがあります。何かを変更する呼び出しには `world_write` が必要です。呼び出し内でスポーンさせたエンティティは、同じ呼び出しの中でその後に変更できます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `entity_snapshot(entity)` | 上記のとおりエンティティを読み取ります。 | `stale_handle`、`out_of_region`。 |
| `entity_weapon(entity)` | 現在の取得元と任意のスタックを読み取ります。 | `out_of_region`、対象外の種類は `bad_argument`、参照できないときは `unsupported` または `wrong_phase`、1 MiB を超えると `budget_exceeded`。別のスレッドがそのエンティティを処理中の場合は `conflict` を返します。 |
| `entity_fishing_hook(hook)` | [`Cast.read`](#fishing-casts) と同じように釣り針を読み取ります。 | 別のエンティティは `bad_argument`。`out_of_region`。 |
| `entities_in_box(world, box)` | 参加順のプレイヤーに続き、ID 順のその他のエンティティ。 | 範囲のチャンクが 1 つでもリージョンの外にあれば `out_of_region`。最小と最大が逆の範囲、または 1024 チャンクを超える範囲は `bad_argument`。読み込まれていないワールドは `stale_handle`。 |
| `entity_filter(spec)` | `spec` が求めるもののフィルター。`spec` は `types`、`type_tag`、`category` を持つ NBT コンパウンドで、どれも省略できます。同じ `spec` からは常に同じフィルターが返ります。[`@entity_filter`](events.md#entity-filters) がこれを呼び出します。 | 知らないキーやカテゴリー、型の違う値は `bad_argument`。NBT コンパウンドでないバイト列は `bad_layout`。1 つのプラグインで 64 個を超えると `budget_exceeded`。読み込み後、プラグインが作っていないフィルターは `not_found`。 |
| `entity_matches(entity, filter)` | プレイヤーを含むエンティティがフィルターを通るかどうか。 | プラグインのものでないフィルターは `bad_handle` または `stale_handle`。`out_of_region`。 |
| `entity_spawn(world, kind, at, nbt)` | `/summon` と同じように、リージョン内での召喚を予約し、ハンドルを返します。`nbt` は追加データの NBT コンパウンドか、空です。 | 召喚できない種類、または難易度ピースフルでは許可されない種類は `denied`。ワールドの外の位置、`Passengers` を含む `nbt`、またはコンパウンドでないタグは `bad_argument`。1 つの NBT タグでないバイト列は `bad_layout`。`kind` がエンティティタイプでない場合は `bad_handle`。読み込まれていないワールドは `stale_handle`。`out_of_region`。`mob_ai` の呼び出しの中と、エンティティのティック中に起きた死亡の `"player_death"` ハンドラーの中では `wrong_phase`。 |
| `entity_remove(entity)` | プレイヤー以外のエンティティを、倒さずアイテムも落とさずに削除します。 | プレイヤーは `denied`。`out_of_region`。 |
| `entity_teleport(entity, to)` | 同じリージョンのエンティティをテレポートします。リージョンをまたぐプレイヤーの移動はバリアで処理します。 | ワールドの外の位置、または有限でない角度は `bad_argument`。ワールドについては `bad_handle` または `stale_handle`。`"player_teleport"` ハンドラーの中では `denied`。`out_of_region`。 |
| `entity_set_velocity(entity, velocity)` | 速度を設定します。単位は 1 ティックあたりのブロック数です。 | 有限でない軸、または正負どちらかの向きに 10 を超える軸は `bad_argument`。`out_of_region`。 |
| `entity_swing(entity, hand, kind, duration, to_self)` | 攻撃力をリセットせずに腕振りを予約する。メインハンドは 0、オフハンドは 1。動作なしは 0、振り下ろしは 1、突きは 2。時間はティック単位。`to_self` で本人にも送る。前の腕振りの前半や、プレイヤーの手にあるアイテムが腕振りを禁止している場合は、腕を振らずに呼び出しが成功する。腕振りは途中で終了できないため、長い腕振りはその時間の半分の間、ほかの腕振りを隠す。 | 生物以外、未知の手や動作、負の時間は `bad_argument`。`out_of_region`。 |
| `projectile_hit_entity(projectile, target, use_point, at)` | 飛び道具を別のエンティティに当てるよう要求します。`projectile_hit` の前に、両方のエンティティとチャンク、リージョン、保護を再確認します。取り消すとその相手を通り抜けます。飛行中でも当たらない組み合わせでは何も起こりません。アイテムやマーカー、持ち主が傷つけられないプレイヤー、ブロックに刺さった矢、すでにダメージを与えたトライデントなどです。指定した点は着弾のゲームイベントの位置だけを決めます。飛び道具の移動や飛行の進行はありません。 | 飛び道具以外、自分自身への命中、無効な座標には `bad_argument`。ワールドが違う場合や指定点がリージョン外なら `out_of_region`。 |
| `entity_damage(entity, amount, source, attacker)` | `/damage` と同じように、サーバーのルールに従ってダメージを与えます。`source` はダメージタイプで、`attacker` はこのリージョンのモブ、いなければヌルハンドルです。どのプレイヤーの功績にもなりませんが、プレイヤーが直近 100 ティック以内に傷つけたモブは、そのプレイヤーのキルとして数えられます。 | 負または有限でない量、ダメージタイプでない `source`、または攻撃者がプレイヤーか、飼い主のいる手なずけられた動物の場合は `bad_argument`。`out_of_region`。 |
| `entity_damage_with(entity, amount, source, context)` | `DamageSource` で攻撃をキューに入れます。`damage_type` にダメージの種類のハンドル、`direct` に直接の発生源、`attacker` に攻撃者を設定します。位置を指定する場合はフラグ 512 を使います。他のフラグと `reserved` はゼロです。最大 4096 バイトのネットワーク NBT 複合タグを渡します。その時点で `direct` や `attacker` が存在しなくても攻撃は有効です。たとえば、自身の命中後に消えた雪玉です。 API 1.128. | 発生源、量、長さが無効なら `bad_argument`。NBT が無効なら `bad_layout`。`out_of_region`。モブ自身のターンでは使えません。 |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | ダメージやノックバックを与えずに被弾の演出をキューに入れます。表示先は呼び出しごとに 1 人、または `none` で追跡中の全プレイヤーです。プレイヤーは自分自身を追跡しないため、本人にも見せるには `to_self` を有効にします。`yaw` は攻撃が来た方向で、正面を 0 度とする時計回りの角度です。本人の視点の傾きだけに使われ、ほかのプレイヤーにはどの角度でも同じ演出が見えます。 | 対象が生物でないか、角度が有限でなければ `bad_argument`。表示先が退出済みか死亡中なら `stale_handle`。対象または表示先がリージョン外なら `out_of_region`。 |
| `entity_heal(entity, amount)` | 最大体力まで回復します。 | 負または有限でない量は `bad_argument`。`out_of_region`。 |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | ステータス効果を付与します。`duration` の単位はティックで、-1 なら終わりがありません。`flags`：1 環境効果、2 パーティクルを表示、4 アイコンを表示。 | 0 または -1 より小さい持続時間、0 から 255 の範囲外の増幅値、ほかのフラグは `bad_argument`。`out_of_region`。 |
| `entity_remove_effect(entity, effect)` | ステータス効果を取り除きます。 | ステータス効果でないものは `bad_argument`。`out_of_region`。 |
| `entity_nbt_read(entity)` | `/data get entity` で表示されるエンティティの NBT。 | `out_of_region`。1 MiB を超えると `budget_exceeded`。 |
| `entity_nbt_merge(entity, nbt)` | `/data merge entity` と同じように、NBT をエンティティにマージします。 | プレイヤーは `denied`。1 つの NBT タグでないバイト列は `bad_layout`、コンパウンドでないタグは `bad_argument`。`out_of_region`。1 MiB を超えると `budget_exceeded`。 |
| `entity_nbt_remove(entity, name)` | 変更を適用するときにフィールドを 1 つ削除します。たとえば `CustomName` で名前を外せます。ドットも名前の一部です。フィールドがない場合は何もしません。次回の保存時に既定値が書き込まれることがあります。落ちているアイテムの `Item` を削除すると、そのアイテムは消えます。 | プレイヤーまたは `id`、`UUID`、`Pos` には `denied`。名前が空または 65535 バイトを超える場合は `bad_argument`。`out_of_region`。 |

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

## ダメージと回復 {#damage-and-recovery}

`entity_damage` のハンドラーから `explain_hit` を呼び出すと、一回の攻撃を調べられます。イベントの `amount` は盾や防具を適用する前のダメージです。クールダウン中は、前の攻撃のしきい値を超えた分だけになることがあります。

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` は `entity_death` と `player_death` でも使えます。参照可能な `origin` は直接当たったエンティティの位置である場合があります。`explicit_origin()` が返すのは攻撃時に明示した位置だけです。どちらもリージョン外の位置は返しません。

`world_write` で攻撃をキューに入れるには、登録済みの `damage_type` を指定して `HitRequest.queue(ctx, target, amount)` を呼び出します。`attacker` を指定するには `direct` のエンティティも必要です。どちらにもプレイヤーや飼い主のいる動物は指定できません。サーバーがダメージの規則を適用し、攻撃がキャンセルされることもあります。

リージョンやサーバーの呼び出しでは `Recovery.read(ctx, entity)`、ライブ呼び出しでは `Recovery.live(ctx, entity)` を使います。プレイヤー、モブ、防具立ての `last_hurt` は次の攻撃に対するしきい値で、実際に失った体力とは異なる場合があります。

本数だけを変えてもタイマーはそのままです。ライブ呼び出しで本数とタイマーをともにゼロにすると、刺さった矢とハチの針を直ちに取り除けます。`damage_cooldown` と `last_hurt` は変わりません。変更があった場合にだけ true を返します。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

## エンティティのテンプレート {#entity-templates}

`EntityTemplate.parse(ctx, text)` は最大 64 KiB、ネストの深さが 64 以下の SNBT を読み取ります。すでに複合タグがある場合は `EntityTemplate.from_nbt(ctx, tag)` を使います。どちらも文字列 `id` をエンティティの種類として解決します。`id()` は完全な名前を、`nbt()` は新しいコピーを返します。テンプレートは次の呼び出しでも使えます。

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

位置はスポーン時に指定します。テンプレートのルートには `Pos`、`leash`、`RaidId` を指定できません。`UUID`、`UUIDMost`、`UUIDLeast`、`Passengers`、`Riding`、`RootVehicle` はカスタムデータ内も含め、すべての階層で予約されています。所有者、チーム、脳の記憶などのほかの参照は、そのままコピーされます。

`spawn` は名前を再解決し、リージョン内、または `whole_world` を持つサーバーの呼び出しで `entity_spawn` を実行します。`world_write` が必要です。ID だけなら通常のスポーン時の既定値を使います。解析時にはその種類を召喚できるかどうかは確認しません。受理された要求ごとに新しいハンドルが予約されます。呼び出し後にワールド側でスポーンが拒否されることもあります。

## 表示エンティティとインタラクション {#displays-and-interactions}

`calcite.displays` は保存対象のエンティティを編集します。変更はそのエンティティを追跡する全員に反映されます。`RegionCtx` または `whole_world` を持つ `ServerCtx` を使います。生成と編集には `world_write` が必要で、ステップの終了時に反映されます。特定のプレイヤーだけに見せる場合は仮想オブジェクトを使います。

`DisplayState.read` は変換、明るさ、表示内容を返します。表示エンティティの幅と高さは描画を省略するかどうかの判定に使われます。インタラクションでは当たり判定の大きさが変わります。`Interaction.read` では最後の攻撃と使用の記録があれば、それぞれのプレイヤーの UUID とゲーム内のティックも取得できます。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

`DisplayEdit.apply` の最後の引数で、補間を開始するまでの遅延をティック単位で毎回指定します。サーバーはこの値を表示先に送りますが、保存はしません。`teleport_duration` は 0～59 ティックです。`Brightness` にはブロック光と天空光をそれぞれ 0～15 で指定します。`clear_brightness` を使うとこの設定を解除し、ワールドの明るさに戻せます。エディターは負の寸法や継続時間、有限値でない変換、長さがゼロの回転クォータニオンを拒否します。

`DisplayEdit.update` は `entity_display_update` を使い、既存の表示エンティティ 1 体の設定変更をキューに入れます。内容の再読み込みはありません。`world_write` が必要です。この例では、変更前の開始遅延を返し、変換を全軸一律 2 倍の拡大に置き換えます。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

設定を 1 つ以上指定します。`text`、`block`、`style`、`item_display` は指定できません。`matrix` を使うときは 16 個の `f32` 値を行ごとに並べ、`transformation` を省きます。`clear_brightness` でワールドの明るさに戻し、`glow_color_override` に `some(-1)` を指定すると発光色の指定を解除できます。

`interpolation_delay` は `entity_display_delay` を呼び、サーバーが保持する符号付きの開始遅延をティック単位で読み取ります。クライアント側の残り時間はわかりません。`start_interpolation` を省くと、クライアントは開始時刻をそのまま使います。このとき `width`、`height`、`view_range`、`glow_color_override`、`teleport_duration` を変えても、再生中のアニメーションには影響しません。変形、`billboard`、`brightness`、影の設定、`interpolation_duration` を変えると、アニメーションが途中で飛びます。これらを途中で変えるときは、遅延に `some(0)` を渡し、`interpolation_duration` を残りのティック数にしてください。`DisplayEdit.update` は、同じ呼び出しでスポーンさせた表示エンティティや、`entity_spawn` ハンドラーに渡された表示エンティティにも使えます。遅延を明示すると、もう一度ゼロを指定した場合でも補間が最初から始まります。`teleport_duration` を設定したら、追跡情報が 1 回更新されてから表示エンティティを動かしてください。

`entity_display_update` には 4096 バイト以内の無名の NBT コンパウンドを渡します。保存時のフィールド名に加え、必要に応じて int 型の `start_interpolation` を指定できます。`interpolation_duration`、`teleport_duration`、`glow_color_override` は int 型、`billboard` は文字列です。`view_range`、`shadow_radius`、`shadow_strength`、`width`、`height` は 0 以上の有限な float 値です。`brightness` には int 型の `block` と `sky` を含むコンパウンドを渡し、解除するときはバイト値 `0b` を渡します。`transformation` には 16 個の float 値を行順に並べたリストか、4 つの float リストを持つコンパウンドを指定します。`translation` と `scale` は各 3 要素、`left_rotation` と `right_rotation` は各 4 要素です。

`ItemEdit` を使うには `DisplayEdit.spawn` に `DisplayKind.Item(some(stack))` を渡します。後からスタックを保持したまま `item_display` を変更できます。アイテムのコンポーネントをマージしてもスタック全体を確実に置き換えることはできません。ブロックを表示するには解決済みの `BlockData` を渡します。

## モブへの命令 {#mob-orders}

プラグインは、モブの AI を置き換えなくても行動を指示できます。`mob_navigate`、`mob_stop`、`mob_look_at`、`mob_set_target`、`mob_attack` は、イベント、タスク、コマンドから、リージョン内のどのモブにも使えます。`providers` ケイパビリティと 1.45 以降のホストが必要です。次のプラグインは、ほかのプレイヤーを攻撃したプレイヤーにアイアンゴーレムを向かわせます：

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

モブは、次に思考するときに命令へ一度だけ従います。モブ自身のゴールや Brain は動き続け、そのあとで経路やターゲットを変えることがあるため、続けさせるには命令を出し直します。種類ごとに最後の命令だけが有効です。[`"mob_ai"` プロバイダー](providers.md#mob-ai)がその種類を置き換えるかラップしている場合は、`act` の命令が、ここで出した同じ種類の命令より優先されます。

`NoAI` の場合など、モブが次の番で思考しないとき、またはチャンクがエンティティをティックしないとき、命令は破棄されます。`/tick freeze` の間は待機します。モブでないもの、エンダードラゴン、マネキンは `unsupported` を返し、別のリージョンのモブは `out_of_region` を返します。モブが取れるターゲットと `mob_attack` で攻撃できる相手は、[モブの AI](providers.md#mob-ai) と同じです。

### モブの経路 {#mob-routes}

`Route.find` は、モブがあるブロックまで進むときの経路を、そのモブの大きさ、経路コスト、上限に従って返します。何も動かしません。`Route.current` はモブが今たどっている経路を返し、`follow` はモブに経路をたどらせます。次の関数は、最大 24 ブロックの経路で門から 2 ブロック以内に着ける場合だけ、モブを門へ向かわせます：

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

探索はモブの現在位置から始まります。歩くモブは、地面の上か液体の中にいるか、何かに乗っている必要があります。探索は読み込み済みのチャンクだけを読み、モブ自身の探索と同じく、調べるブロックは最大 `most_nodes` 個です。目的地に届かない場合、`arrives` は false になり、経路は探索が最も近づいた所で終わります。経路がないとき、モブが今は探せないとき、目的地がワールドボーダーの外か読み込まれていないチャンクにあるときは `none` になります。エンティティまでの経路には、そのエンティティがいるブロックを渡します。どの探索にもモブ自身の探索と同じだけの負荷がかかるため、毎ティックすべてのモブについて行わないでください。

経路はスナップショットです。ブロックは変わり、モブも動くため、モブは出発するときに経路を探し直し、同じブロックで終わる場合だけ進みます。そうでなければ、それまでの行動を続けます。命令は結果を返さないので、モブが進んだかどうかは後のティックで `Route.current` を読んで確かめてください。`follow` は `mob_navigate` や `mob_stop` と同じ種類の命令です。

`Route.start` は、一度の呼び出しで経路を探してモブを出発させ、進むかどうかを返します。モブは呼び出しが戻るときに経路をたどり始めるので、同じ呼び出しで途中の地形も変えない限り、答えは正しいままです。経路がないとき、目的地がワールドボーダーの外か読み込まれていないチャンクにあるとき、`NoAI` などでモブが今は出発できないときは false です。その後は、ほかの命令と同じように、モブ自身のゴールが経路を変えることがあります。

`RouteRules.read` は、モブの移動方法、上限、経路で許されることを返します。`RouteEdit` は経路で許されることを変更します。`floats` があると、経路は水底ではなく水面を通ります。`opens_doors` があると閉じた木のドアを、`passes_doors` があると開いたドアを通ります。次の関数は、モブの経路がどのドアも通らないようにします：

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

変更は呼び出しが戻るときに適用され、モブが次に探す経路から有効です。閉じたドアを通る経路でも、ドアが開くわけではありません。開けるには、村人のようにドアを開ける AI が必要で、ウシはドアの前で止まります。設定はモブが読み込まれている間だけ続き、保存されません。襲撃中のヴィンディケーターのドアのように、ゲーム自身が設定するものもあり、その場合はプラグインの設定が置き換えられます。

| 関数 | SDK | 使える呼び出し |
| --- | --- | --- |
| `mob_route` | `Route.current` | `region` と `server` の呼び出し |
| `mob_find_route` | `Route.find` | `region` と `server` の呼び出し |
| `mob_navigation` | `RouteRules.read` | `region` と `server` の呼び出し |
| `mob_start_route` | `Route.start` | `region` の呼び出し（`providers` が必要） |
| `mob_follow_route` | `Route.follow` | `region` の呼び出し（`providers` が必要） |
| `mob_set_navigation` | `RouteEdit.apply` | `region` の呼び出し（`providers` が必要） |

これらの関数は API 1.177 で追加されました。`mob_navigate` に従えないものは `unsupported` を返します。モブの種類の[経路をプラグインが探す](providers.md#pathfinding)場合は `mob_find_route` も同じで、そのようなモブは経路をたどることもしません。`mob_ai` などのプロバイダーの呼び出しでは、読み取りと `mob_start_route` は `wrong_phase` を返します。モブが与えるダメージなど、モブの番の途中のイベントでは `conflict` を返すことがあります。その場合は次のティックのタスクから読み取ってください。

### モブのふるまい {#mob-behavior}

`Behavior.read` は、モブが自分で行動するか、ピースフルで消えるか、日光の下にいるか、頭をどう動かすかを返します。`BehaviorEdit` は最初の二つを変更します。次の関数は、モブをその場にとどめ、ピースフルでも残します：

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

行動しないモブはゴールを動かさず、命令に従わず、経路も探しません。押されたとき、攻撃されたとき、落ちるときには動く点が `NoAI` のモブと違い、ゴールが浮かせるはずのモブは水に浮きます。どちらの選択もモブとともに保存され、プラグインが取り消すまで続きます。`Peaceful.ByType` で種類どおりに戻ります。

`in_daylight` は、ゲームがアンデッドを燃やすときの判定です。モブの目の位置が明るく、空の下にあり、濡れておらず、粉雪の中でもないことを調べます。ティックごとの乱数は含まず、燃えないモブでも、その場所にいれば true です。

`mob_look` は、速さを指定できる `mob_look_at` です。`turn` は頭がティックごとに回る角度、`tilt` は上下に動く最大の角度で、どちらも 0 から 180 です。`head_turn` と `head_tilt` は、モブ自身が使う値です。

| 関数 | SDK | 使える呼び出し |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | `region` と `server` の呼び出し |
| `mob_set_behavior` | `BehaviorEdit.apply` | `region` の呼び出し（`providers` が必要） |
| `mob_look` | `ctx.mob_look` | `region` の呼び出し（`providers` が必要） |

これらも API 1.177 で追加されました。モブでないもの、エンダードラゴン、マネキンは `unsupported` を返します。プロバイダーの呼び出しでは `mob_behavior` は `wrong_phase` を返します。

## モブの装備 {#mob-equipment}

`WornEquipment.read` は防具立てやマネキンを含む、プレイヤー以外の生物の装備を読み取ります。ライブインスタンスでは `live` を使います。各アイテムは独立したコピーです。`ItemEquipment.read` はスタックの編集内容を含めます。新品の既定値には `ItemEquipment.defaults(ctx, id)` を使います。指定がなければ `preferred_slot()` は利き手を返します。例では非表示のものも含めて一致する修飾子の数を数えます。防御力の値とは異なります。一覧には効果のない修飾子も含まれます。属性と ID が同じものは後のものが前のものを置き換え、壊れたアイテムの修飾子はどれも適用されません。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

独立した `ItemEdit` の複数の修飾子をまとめて変えるには `ModifierEdits` を使います。この例では古い防御力ボーナスがあれば取り除き、足のスロットで防御力を 1 増やします。属性 `armor` にすでに `trail:boots` があれば失敗します。インベントリを変更するには別途アイテムを書き戻してください。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

属性と修飾子 ID の組で一つの項目を識別します。名前空間を省略した名前と `:` で始まる名前には `minecraft` を使います。異なる属性で同じ ID を使えます。`insert` は指定順に項目を末尾に追加します。`update` は既存の組を指定し、表示と位置を保ったまま量、演算、スロットを変更します。`ItemEdit.modifier` では引き続き一つの項目を追加または更新できます。

`remove` には組を指定します。`remove_slots` は選んだスロットのいずれかに適用される項目を丸ごと削除します。`any` は全スロット、`hand` は両手、`armor` は胴体を含み鞍を除く防具スロットです。他の項目の順序は変わりません。組が重複する場合、スロット指定で削除する項目を同時に更新する場合、保留中の項目やその表示設定に未知のフィールドがある場合は、個別の編集に失敗します。`replace` を単独で使うと、指定順のリストに置き換えて重複を解消したり、`some([])` で修飾子をすべて消したりできます。表示方法は `Default`、`Hidden`、スタイル付きのテキストも指定できる `Override(Tag)` です。

`apply` は適用前に編集後のアイテム全体を検証します。エラー時は保留中の編集をそのまま残します。有効なリストが変わった場合だけ true を返します。編集が空、削除対象がない、またはリストが同等の場合は false を返し、継承値と保留中の編集を維持します。

`MobEquipment.read(ctx, mob)` でモブに保存された装備と基本ドロップ率のスナップショットを取得します。`RegionCtx` または `ServerCtx` を使います。後者には `whole_world` が必要です。エンティティのデータは 1 MiB 以内に収めます。プレイヤー、防具立て、マネキンにはこの抽選がありません。`occupied()` は空でないスロットを両手、足から頭までの防具、胴体用の防具、鞍の順に返します。`item(ctx, slot)` はアイテムの独立したコピーか `none` を返します。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

基本ドロップ率が `0` なら通常の装備ドロップ抽選を行いません。`1` 以下ではプレイヤーによる討伐として扱われる必要があり、アイテムがさらに損傷することがあります。`1` を超えると討伐者を問わず、元の損傷値が保たれます。エンチャントや消滅の呪い、モブ固有の戦利品ルールもドロップに影響します。この確率は、モブがより良いアイテムを拾ったときに元のアイテムをドロップするかどうかにも使われます。`0` では元のアイテムが消滅します。

ドロップ率には有限の非負値を指定します。`set_drop_chance(slot)` は既定値の `0.085` に戻します。同じスロットでは最後の編集が有効です。`apply(ctx)` は編集した確率だけを一度の `world_write` マージとしてキューに入れます。結果は後のコールバックで読み直します。ライブインスタンスでは `MobEquipment.live(ctx, mob)` と `apply_live(ctx)` で即時に変更できます。

どちらの呼び出しもモブの状態を読み直します。編集対象のスロットでアイテムの種類、個数、コンポーネントのいずれかが変わっていれば、編集全体が `STATUS_CONFLICT` で失敗します。リージョンでは、この確認からキュー内のマージが実行されるまでに装備が変わることがあります。

`EquipmentEdit.live(ctx, entity)` は、プレイヤー以外の生物のワールド、UUID、種類、保存済みの装備を記録します。この例では、衛兵にヘルメットと剣を一度に装備させます。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

`set` で 8 つのスロットのどれでも編集できます。空にするには `none` を渡します。`replace_armor` は `ArmorContents` を受け取り、足から頭までの 4 スロットを入れ替えます。`clear_armor()` はその 4 つを、`clear()` は 8 つすべてを空にします。

`apply`（`live_equipment_apply`）はワールド、UUID、種類が変わっていないことを確認します。保存済みのアイテムは編集対象のスロットだけ照合します。競合や未対応のスタックがあるとエラーになります。変更はすべて即座にまとめて反映されるか、まったく反映されません。変更があれば `true`、すでに指定どおりなら `false` を返します。

`quiet` の既定値は `false` です。`true` を渡すと、この編集で新たに発生する装備音だけを抑えます。各スロットに入るアイテムは通常のコマンドと同じ規則で決まります。モブがそのアイテムを使うとは限りません。ドロップ率は変わりません。

## 防具立て {#armor-stands}

`ArmorStand.read(ctx, stand)` は、腕と脚のゼロ以外の既定値を含む6か所の回転と、`small`、`arms`、`base_plate`、`visible`、`marker` の各フラグを返します。`RegionCtx` または `whole_world` を持つ `ServerCtx` を使います。変更には `world_write` が必要です。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

角度は度単位の有限値で指定します。指定した部位では3軸すべての角度が設定され、省略した軸はゼロになります。他の部位と装備は変わりません。新しい防具立てを作るには `edit.spawn(ctx, world, at)` を使い、後の呼び出しで読み取りや編集を行います。1回転分は取り除かれるため、405 は 45 として読み取られます。

`state.locked(slot, lock)` は手または防具のスロットに明示的なロックがあるかを調べます。`Disabled` はアイテムの装備先を選ぶ際にそのスロットを除外します。`Add` は空きスロットへの装備を防ぎ、`RemoveOrReplace` は装備済みのアイテムを保護します。腕の非表示とマーカー設定もプレイヤーの操作に影響します。コマンドでは引き続き装備を変更できます。ディスペンサーが確認するのは `Disabled` だけです。`Disabled` では利き手のアイテムを保護できないため、その場合は `RemoveOrReplace` を使います。ロックの解除には `set_lock` に `false` を渡します。すべてのロックは1つの数値に保存されるため、変更は1回の編集にまとめます。同じコールバック内の2回目の編集は元のロックを基準にするため、1回目のロックの変更を取り消してしまいます。

## カスタムのエンティティタイプ {#custom-entity-types}

プラグインが[登録](registries.md)したエンティティタイプは、`entity_spawn` で、また `summonable` なら `/summon` でスポーンします。そのエンティティは、位置、回転、タグなど、どのエンティティにもあるものを持ち、大きさはその種類のもので、0 × 0 にもできます。種類に [`physics` コールバック](registries.md#callbacks)がなければ、その場にとどまります。あれば、そのコールバックがティックごとに動かします。保存するときは、プラグイン自身のキーなど、サーバーが読まないキーをすべて残します。

[リマップ](raw-packets.md#registry-remapping)でカスタムの種類を知っているクライアントには、その種類を送ります。それ以外には `add_entity` でバニラの `template` を送り、省略時はエンティティを送りません。`modded_clients` がなければ `width`、`height`、`eye_height` はテンプレートと一致する必要があり、一致しないと登録は `bad_argument` を返します。テンプレートの範囲内の `data` スロットには同じインデックスのシリアライザーが必要で、範囲外のスロットはバニラのクライアントに送りません。保存時はカスタムの種類の ID を保持します。

### モブ {#mobs}

定義にキー `mob` がある種類はモブになります。バニラのモブのひとつをもとにし、種類、能力値、ドロップは独自のものです。歩き方、戦い方、繁殖、エフェクト、防具、保存のしかたは、もとのモブと同じです。

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` でも `entity_spawn` でも作れます。`mob` は API 1.48 で追加されました。それより古いサーバーもプラグインを読み込みますが、`mob` を無視し、ただのエンティティを作ります。それで困るプラグインは、読み込み時に `ctx.abi_version()` が `0x10030` (1.48) 以上かどうかを確認してください。

| `mob` のキー | 内容 |
| --- | --- |
| `base` | もとになるモブ：`minecraft:zombie`、`minecraft:skeleton`、`minecraft:spider`、`minecraft:cow`、`minecraft:pig`、API 1.51 以降は `minecraft:sheep`、`minecraft:chicken`、`minecraft:wolf`、`minecraft:creeper`、`minecraft:enderman`、`minecraft:iron_golem` も含むどれか。API 1.55 以降は `minecraft:blaze`、`minecraft:phantom`、`minecraft:ghast`、`minecraft:vex`、`minecraft:squid`、`minecraft:glow_squid`、`minecraft:dolphin`、`minecraft:guardian` も指定できます。 |
| `attributes` | 属性ごとの基本値（既定はもとのモブの値）。モブは体力が満タンの状態で始まります。`minecraft:scale` で大きさが変わり、バニラのクライアントにもその大きさで表示されます。もとのモブにも `goals` のゴールにもない属性や、範囲外の値は拒否されます。 |
| `experience` | プレイヤーが倒したときの経験値。最大 1,000,000（既定はもとのモブの値）。 |
| `name` | クライアントにその種類の翻訳がないときの呼び名。 |
| `goals` | 行動の内容。`'base'`（既定）、`'none'`、または[ゴールのリスト](#goals-of-its-own)。 |
| `sounds` | 音。`ambient`、`hurt`、`death`、`step` にそれぞれ音の ID か `'none'`（既定はもとのモブの音）、`ambient_interval` に環境音のあと静かにしている最短のティック数を指定します。`minecraft:` 以外の ID は、その音をリソースパックに持つプレイヤーに聞こえます。API 1.51 以降。 |
| `spawns` | [自然に現れる](#spawning-by-itself)場所（既定ではどこにも現れません）。API 1.53 以降。 |

`mob` のほかに指定できるのは、`callbacks`（`interact` のみ）、`category`、`summonable`、もとのモブと同じ値の `width`、`height`、`eye_height`、そして [`template` と `data`](#what-its-shown-as) です。ほかのキーがあると（`mob` の中でも）、登録は `bad_argument` を返します。

- **何として扱われるか：** もとのモブです。ゾンビをもとにしたモブはアイアンゴーレムに攻撃され、それに倒された村人は村人ゾンビになることがあります。もとのモブが入っているエンティティタイプのタグにはすべて入り、データパックでさらに追加できます。
- **セレクターと述語**は独自の種類で判断します。`@e[type=zombie]` は、ゾンビをもとにしたモブを選びません。
- **ゴール、経路、AI：** [`goal_add`、`goal_remove`、`goal_move`](providers.md#mob-goals)、[`path_malus_set`](providers.md#path-costs) と、`"mob_ai"`、`"pathfinding"`、`"combat"` の取得には独自の種類の ID を指定できます。`"physics"` の取得には指定できません。先に種類を登録しておく必要があるため、プラグインではその部品をこれらより前に置いてください。もとのモブへの変更は、このモブには影響しません。
- **プレイヤーが使ったとき**は、[`interact` コールバック](registries.md#callbacks)が処理しない限り、もとのモブと同じ動作をします。1 回のクリックで、メインハンド、続いてオフハンドについて呼ばれることがあるため、`hand` を確認してください。
- **ドロップ**は、プラグインかワールドのデータパックにルートテーブル `<namespace>:entities/<path>` があればそれを、なければもとのモブのものを使います。
- **ほかのモブには変わりません。** 水、粉雪、雷で別のモブになることはなく、増援を呼ばず、スポーン時にほかのモブに乗ることもありません。繁殖は同じ種類どうしだけです。
- **モブの上限**では、その `category`（既定はもとのモブのもの）で数えられます。自然に現れるのは [`spawns`](#spawning-by-itself) で指定した場所だけです。
- **クライアント**には、リマップでその種類を知っている場合を除き、[`template`](#what-its-shown-as)（既定はもとのモブ）として表示されます。

この ID を受け取る呼び出しと取得、および `interact` コールバックは API 1.49 で追加されました。

属性はモブごとに保存されるため、定義を変えても影響するのはそのあとに作られたモブだけです。

### 独自のゴール {#goals-of-its-own}

`goals` にはバニラのゴールを並べられます。その場合、モブが持つのはそのゴールだけで、もとのモブのゴールは持ちません。

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

どのゴールにも 0 から 1,000 の `priority`（小さいほど先）と、次のキーを指定できます。

| ゴール | キーと既定値 |
| --- | --- |
| `FloatGoal`、`RandomLookAroundGoal` | なし。`FloatGoal` がないモブは水に沈みます。 |
| `WaterAvoidingRandomStrollGoal` | `speed` 1、`chance` 0.001、陸上に限らない場所へ歩く確率 |
| `LookAtPlayerGoal` | `distance` 8、`chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1、`follow_unseen` false。モブに `minecraft:attack_damage` が付きます。もとのモブにない場合は 2 です。クリーパーの攻撃は効果がないため、クリーパーには使えません。 |
| `AvoidEntityGoal` | `target` `minecraft:player`、`distance` 6、`speed` 1、`near_speed` 1.2、7 ブロック以内での速さ |
| `TemptGoal` | `items`、バニラのモブがついていく物や食べる物のタグ。例：`#minecraft:wolf_food`（もとが動物なら、既定はその食べ物）、`speed` 1.2。モブに `minecraft:tempt_range` が付きます。もとのモブにない場合は 10 です。 |
| `BreedGoal` | `speed` 1。もとがウシ、ブタ、ヒツジ、ニワトリ、オオカミの場合のみ。 |
| `FollowParentGoal` | `speed` 1.1。もとがウシ、ブタ、ヒツジ、ニワトリ、オオカミの場合のみ。 |
| `HurtByTargetGoal` | `alert` false、同じ種類の仲間が加勢するかどうか |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`、`interval` 10、`must_see` true |

`target` は `minecraft:player` かバニラのモブで、自分と同じ種類は対象になりません。速さは移動速度に掛ける倍率で、最大 3 です。これらのゴールはプラグインを呼び出さずに動きます。`goal_add`、`goal_remove`、`goal_move` も、ここにある名前で併用できます。`goals` は API 1.50 で追加されました。

制限：`distance` は 1 から 64、`interval` は 0 から 1,200 ティック、`chance` は 0 から 1 で、1 つのタイプに指定できるゴールは最大 32 個です。どれかを超えたタイプは登録されず、`bad_argument` になります。

ヴェックス、ファントム、ガスト、イカ、ヒカリイカをもとにしたモブは、もとのモブのゴールでしか動かないため、`goals` は `'base'` か `'none'` にします。イルカとガーディアンをもとにしたモブには、歩くモブ向けの `FloatGoal`、`WaterAvoidingRandomStrollGoal`、`PanicGoal` を指定できません。

### クライアントでの見え方 {#what-its-shown-as}

その種類を知らないクライアントには `template` が表示されます。もとのモブか、指定した別のバニラのモブです。

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

サーバーにとってはもとのモブのままで、大きさも同じなので、同じくらいの大きさのモブを選んでください。クライアントには、名前、体力、効果、炎、装備、死亡が表示され、どちらも子どもになれるモブなら子どもであることも表示されます。オオカミの首輪やガーディアンのビームなど、もとのモブだけにあるものは表示されません。エンダードラゴンと、モブではないものは `template` にできません。

`data` を使うと独自の値を持たせられます。値は、その種類を知っているクライアントだけに送られます。書き方は[通常の種類の例](registries.md#callbacks)と同じですが、`index` はもとのモブの最後の値の次から続けます。

| もとのモブ | 最初の `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

値は、モブの NBT の `calcite:data` に名前ごとに保存されます。`{"calcite:data":{"brutes:mood":2}}` を渡して `entity_nbt_merge` を呼ぶと変更できます。値がないか、コーデックに合わない場合は既定値になります。`item` や `text` のように、サーバーのレジストリが必要なコーデックは使えません。

`data` と、もとのモブ以外の `template` は API 1.55 で追加されました。

### 自然なスポーン {#spawning-by-itself}

`spawns` には、バニラのモブのように自然に現れるバイオームを並べます。

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| キー | 内容 |
| --- | --- |
| `biomes` | バイオーム、先頭に `#` を付けたバイオームのタグ、またはそれらのリスト。ワールドにないものは飛ばされます。 |
| `weight` | そこで同じ `category` のモブの中から選ばれる頻度。1 から 10,000 まで。バニラのブタは平原で 10 です。 |
| `min`、`max` | 一度に現れる群れの数。1 から 64 まで（既定は 1、`max` は `min` と同じ）。新しいチャンク以外では、群れはもとのモブの最大数までで、多くは 4 です。 |

- **明るさ、地面、空間**の条件はもとのモブと同じです。ゾンビをもとにしたモブには暗さが、ウシをもとにしたモブには草と明るさが必要です。モブの `scale` は考慮されません。
- **`category`** によって試される頻度が決まります。`monster` は毎ティック現れることがあり、`creature` は新しいチャンクと、その後は 400 ティックごとに現れます。アイアンゴーレムの `misc` では何も自然に現れないため、それをもとにしたタイプには別の `category` が必要です。もとのモブと異なる場合は、残るかどうかも決まります。`creature` は残り、それ以外は近くにプレイヤーがいないと消えます。
- **独自のモブを持つ構造物**、たとえばネザー要塞には、そのモブだけが現れます。

1 つのタイプに指定できるのは 32 項目までです。値が範囲外のタイプや `summonable` でないタイプは登録されず、`bad_argument` になります。`spawns` は API 1.53 で追加されました。

### スポーンエッグとスポナー {#spawn-eggs-and-spawners}

Calcite 1.2 以降、スポーンエッグ、スポナー、トライアルスポナーは、プラグインの `summonable` なタイプの ID をバニラのタイプと同じように受け取ります。`summonable` でないタイプは現れません。

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **モブ**は、もとのモブが現れる場所に現れます。ゾンビをもとにしたモブはスポナーでは暗さが必要で、ピースフルではそのエッグは何もしません。ほかのタイプに必要なのは、その大きさ分の空間だけです。
- **`MaxNearbyEntities`** は、もとのモブではなく、そのタイプ自身のエンティティを数えます。
- **マウスの中ボタン**を使うと、クリエイティブのプレイヤーは、そのモブ自身の ID が入った、もとのモブのエッグを得ます。
- **バニラのクライアント**には、もとのモブか `template` が送られ、どちらもなければ `minecraft:marker` が送られます。そのときエッグの `custom_data` の `"calcite:entity"` にタイプの ID が入ります。これはサーバーのものなので、自分で設定しないでください。
- **プラグインがないとき**、スポナーはタイプを保ったまま待ちます。エッグはタイプを失い、それからは普通のエッグになります。

### プラグインが読み込まれていない間 {#while-the-plugin-isnt-loaded}

理由を問わず、プラグインが読み込まれていない間も、その種類の保存済みエンティティはワールドのセーブデータに残ります。ワールドには存在しないため、プレイヤーには見えず、セレクターでも見つからず、モブの上限にも数えられません。プラグインが戻ると、持っていたものをすべて保ったまま戻ります。

- **乗っているもの:** そのエンティティに乗っていたものは、乗ったまま戻ります。エンティティ自身が別のものに乗っていた場合は、その横に戻ります。
- **種類の変更:** 各エンティティは、その時点でプラグインが同じ ID に登録しているものになります。モブは保存された体力と属性を保ち、ただのエンティティはすべてのキーを保ちます。もう登録していない ID のエンティティは、セーブデータに残ります。

リファレンス（英語）：[エンティティ](../../../../../docs/plugins/api/entity.md)。
