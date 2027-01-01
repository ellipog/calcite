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

## 呼び出し {#calls}

エンティティを受け取る呼び出しはどれも、なくなったエンティティに対しては `stale_handle` で、エンティティのものでないハンドルに対しては `bad_handle` で失敗することがあります。何かを変更する呼び出しには `world_write` が必要です。呼び出し内でスポーンさせたエンティティは、同じ呼び出しの中でその後に変更できます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `entity_snapshot(entity)` | 上記のとおりエンティティを読み取ります。 | `stale_handle`、`out_of_region`。 |
| `entity_weapon(entity)` | 現在の取得元と任意のスタックを読み取ります。 | `out_of_region`、対象外の種類は `bad_argument`、参照できないときは `unsupported` または `wrong_phase`、1 MiB を超えると `budget_exceeded`。別のスレッドがそのエンティティを処理中の場合は `conflict` を返します。 |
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

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.900")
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

アクションは、その呼び出しが先にエンティティについてキューに入れたものの後、すぐに行われます。そのため、呼び出しが次に読む内容には結果が含まれます。あとで呼び出しが失敗しても取り消されず、プラグインにイベントは届きません。ただし、スポーンさせたものについては、呼び出しが終わったあとに `"entity_coming"` が発火します。別のプラグインが `"entity_damage"` を扱っている場合は、それを止められるように、`hurt` も呼び出しが終わるまで待ちます。別のプラグインが `"block_break"` を扱っている場合の `break_block` も同じです。コンパウンドに `after` を入れると、呼び出しが終わってから行われ、プラグインにイベントが届きます。

イベントのハンドラーの中では、サーバーはステップの途中です。そこではアクションはステップの終わりに行われ、答えは `{later:1b}` になります。`"server_started"`、`"server_stopping"`、`"restart_handoff"`、`"player_join"` は例外で、アクションはすぐに行われます。まだキャンセルできる `"block_break"` の中の `break_block` も、ほかのプラグインが破壊を待ち受けていなければすぐに行われ、そのブロックが先に壊れます。ネイティブプラグインのアクションは、いつも呼び出しが終わるまで待ちます。

どのエンティティにも使えるもの：

| アクション | 内容 | 受け取るもの |
| --- | --- | --- |
| `set` | 保存データを変更します。 | マージするコンパウンド `patch` と、先に取り除くキーのリスト `remove`。両方にあるキーは置き換えられます。プレイヤーの場合は、`Health`、`Fire`、`Air`、`Tags`、`data` など、アイテム、場所、能力以外にゲームが保存するものだけです。`lasts` を 1 にすると、`set` で変えたプレイヤーの値と、歩行速度、飛行速度、ポータルのクールダウンがリスポーン後も残ります。 |
| `attribute` | 属性を変更します。 | `attribute` と、double の `base`、`reset`、修飾子の ID である `add`（`amount` と `operation` を添えます）、修飾子の ID である `remove` のどれか。`keep` を 0 にして追加した修飾子は保存されません。`register` は、その種類のエンティティが持たない属性を、属性自体の既定値で与えます。すでに持っている属性は初期状態に戻ります。`resend_health` を 1 にすると、何も変わっていなくても、プレイヤーのクライアントにそのティックで体力、満腹度、経験値がもう一度だけ送られます。 |
| `hurt` | ダメージを与えます。答えは `hurt` と `dead`。 | `amount`、ダメージタイプの `type`、攻撃者の `by`、矢のように当たったものを示す `direct`、どこから来たかを示す `at`。`final` は、どんな防御があっても最終的に減る量です。`told` を付けると、そのプラグイン自身の `"entity_damage"` ハンドラーは実行されません。 |
| `kill` | 倒します。`quiet` があれば先にダメージを受けないので、プラグインには死亡だけが知らされ、ダメージは知らされません。 | `type` と、0 か 1 の `quiet`。 |
| `heal` | 体力を回復させます。先に `"entity_heal"` でほかのプラグインに尋ね、変えることも止めることもできます。 | `amount`、体力の上限 `most`、モブでもプレイヤーでもないときの今の体力 `health`、`reason`（なければ `plugin`）。 |
| `teleport` | プレイヤー以外のものを移動させます。先に `"entity_moved"` でほかのプラグインに尋ね、行き先を変えることも止めることもできます。`entity_teleport` は尋ねずに移動させます。 | 3 つの数の `to`、`world`、`yaw`、`pitch`。 |
| `effect`、`remove_effect` | ステータス効果を付与または取り除きます。答えは `changed`。 | `id`、ティック単位の `duration`、`amplifier`、`flags`。`entity_add_effect` と同じです。`id` のない `remove_effect` はすべて取り除きます。 `told` を付けると、先にほかのプラグインに尋ね、止めることもできます。プレイヤーには `"player_effect_give"`、モブには `"effect_apply"` です。 |
| `air` | 空気の残量を設定します。先に `"entity_air"` でほかのプラグインに尋ね、変えることも止めることもできます。 | ティック単位の `air`。 |
| `ride` | 何かに乗せるか、降ろします。できないときは `conflict` を返します。 | `on`。降ろすときは何も入れません。`told` を付けると、先にほかのプラグインに `"entity_mount"` でたずねます。直後に乗るものを `next` で示すと、それについてもたずねます。プレイヤーが降りるときは `leaves` も付けます。`leaves` が乗っているもののハンドルで、同じ呼び出しがそれを取り除く場合、ほかのプラグインに伝わってから消えます。`quiet` を付けると、どのプラグインにも知らされません。`free` を付けると、何にも乗っていないときだけ乗ります。`goes` は、降りた直後にテレポートするプレイヤーに使います。 |
| `state` | していることを変更します。 | 0 か 1 の `sneaking`、`sprinting`、`gliding`、`swimming`、`jumping`、`glowing`、`invisible`、雷の `visual_only`。ブロックを通り抜けさせる `no_physics` (プレイヤーでは次のティックまで)。`no_damage_ticks`、`last_damage`、`attack_ticks`、`arrows`、`stingers`。3 つの数のリストで表した動きの `velocity` (攻撃のイベントの中で設定すると、攻撃による押し出しがそれに加わります)。そして[状態の語](#states)にある語。 |
| `swing` | 手を振ります。 | `hand`。`kind` と `duration` は `entity_swing` と同じです。 |
| `raid` | 襲撃者に襲撃の印を付けるか、印を外します。どのウェーブにも加わらないため、襲撃のバーと襲撃者の一覧は変わりません。ウェーブにいる襲撃者は、先にそこから離脱します。今離脱できない場合は `conflict` を返します。 | `raid`（襲撃の番号）。なければ印を外します。 |
| `sight_range` | その距離から見えるようにします。プレイヤーの視界を超えることはなく、チャンクがアンロードされるまで続きます。`blocks` がなければ種類ごとの距離に戻ります。 | `blocks`。 |
| `event`、`animate`、`hurt_look` | 見ている人に、エンティティイベント、アニメーション、またはダメージを受けたときの赤い揺れを見せます。 | `event`、`action`、または `yaw`。 |
| `by_default` | どのプラグインも表示や非表示を決めていないプレイヤーに見えるかどうか。エンティティと一緒に保存されます。見え方が変わったプレイヤーの UUID を、参加した順に `changed` で返します。 | 0 か 1 の `on`。 |
| `target`、`attack` | モブに何かを狙わせるか、1 回攻撃させます。`attack` ではプレイヤーにも攻撃させます。本人がクリックしたときの規則に従いますが、距離は問いません。 | `to`。`target` で省略すると、狙うのをやめます。 |
| `shoot` | 撃ったり投げたりするモブに、次の番で誰かへ撃たせます。 | `entity` と、弓を引く強さの `power`。省くと 1。 |
| `blink` | エンダーマンをテレポートさせます。`moved` を返します。 | 誰かの近くへ行かせる `entity`。省くと 32 ブロック以内のどこか。 |
| `burst` | 投げられたポーションやウィンドチャージを、その場ではじけさせます。その後それは消えます。 | |
| `arrows` | モブやプレイヤーに刺さっている矢の数を変えます。`told` があれば、先にほかのプラグインに `"entity_act"` でたずねます。なければ、どのプラグインにも知らされません。 | `count` と、0 か 1 の `told`。 |
| `hit` | 矢、投げられたもの、火の玉、釣り針を、飛んで当たったときと同じようにエンティティへ当てます。 | `entity` と、当たる位置の `at`（3 つの数）。省くと飛び道具のある位置。 |
| `pull` | 釣り針に掛かったものを、投げた人の方へ引き寄せます。何も掛かっていなければ拒否されます。 | |
| `retrieve` | 釣り針を投げた人に、それを引き上げさせます。釣り竿がどれだけ傷むはずかを `wear` で返しますが、竿は傷みません。 | 釣り竿を持つ手の `hand`。0 が利き手、1 が反対の手で、省くと 0。 |
| `explode` | TNT 付きトロッコをすぐに爆発させます。 | 爆発の強さの `power`。省くと 4。または 1 ティックあたりのブロック数の `speed`。その速さで何かにぶつかったときにトロッコ自身が起こす爆発になります。 |
| `sleep`, `wake` | 村人をベッドに寝かせるか、起こします。`slept` か `woken` を返します。 | `pos`、ベッドのブロック。 |
| `drink` | ウィッチにポーションを飲ませます。 | `item`。 |
| `swallow`, `ignite_cube` | 硫黄キューブにアイテムを飲み込ませるか、持っているブロックに火をつけます。`did` を返します。 | `item`、または `soon`。1 なら導火線が短くなります。 |
| `disturb` | 誰にも怒っていないウォーデンに、ブロックを調べに行かせます。 | `pos`。 |
| `rouse` | クリーキングをプレイヤーに向けて動き出させるか、また止まらせます。 | `entity`、または何もなし。 |
| `school` | タラ、サケ、熱帯魚に別の魚を追わせるか、やめさせます。 | `entity`、または何もなし。 |
| `walk` | モブをどこかへ歩かせます。 | `to` と `speed`。`to` がなければ止まります。道があるかどうかを `goes` で返します。 |
| `look` | モブにどこかを見させます。 | `at`。`turn` は 1 ティックに回る最大の角度、`tilt` は頭を傾ける最大の角度です。 |
| `use` | 手に持っているものを使わせます。 | `start`、`stop`、`finish` のいずれかの `do`、`hand`、残り時間の `ticks`。 |
| `wear` | 持っているものや着ているものを、使ったときと同じように消耗させます。 | `amount` と `slot`（0 利き手、1 もう一方の手、2 から 5 足から頭、6 胴体、7 鞍）。 |
| `pickup` | アイテムを拾う様子を見せます。アイテムはその場に残ります。 | アイテムを示す `entity` と `amount`。 |
| `shear` | モブの毛などを刈り、出るはずのものを落とさせます。 | |
| `zombify` | 村人を村人ゾンビにします。その `uuid` を返します。 | |
| `trades` | 村人が売るものを変えます。増えた取引の数 `added` を返します。 | `do` は `restock`、価格だけを計算し直す `demand`、`add`、`levels` のいずれか。`amount` はそのレベルの取引の数か、上げるレベルの数。`make` は、まだ誰にも聞かれていない村人か行商人に、売るものを今作らせます。`added` はその取引の数です。 |
| `memory` | 脳を持つモブに何かを覚えさせるか、忘れさせます。 | `minecraft:home` のような `name` と、保存データと同じ形の `value`。忘れさせるときは `value` を省きます。`ticks` は覚えている長さで、省くとずっと覚えています。 |
| `combat` | プレイヤーやモブが今の戦いで受けたダメージの記録を変えます。死亡メッセージはこの記録から作られます。 | `reset` を 1 にするとすべて忘れます。`entries` は代わりに残す記録、`add` は追加する 1 件で、どれも `get_combat` と同じ形です。 |
| `goals_out` | 読み込まれている間、モブからゴールを取り除きます。`name` のもの、`controls` のどれかを使うもの、またはすべてです。 | `get_goals` と同じ `name` と、`controls`（1 移動、2 視線、4 ジャンプ、8 標的の合計）。`priority` を付けると、その優先度のものだけです。 |
| `goal` | プラグイン自身が動かすゴールのために、モブのゴールの中に場所を取ります。`wants` で操作を持っている間、`priority` の数がより大きいゴールはその操作を得られません。 | プラグインが選ぶ番号 `id`、`priority`、`controls`、`wants`。`gone` で場所を手放します。`firm` は、動いている間ほかのゴールに操作を取らせません。`name` を付けると、`PanicGoal` のような Minecraft 自身のゴールになり、サーバーが動かします。`speed`、`interval`、`chance`、`distance`、`up`、`within`、`start`、`stop`、`area`、`radius`、`of` と、はい・いいえの `level`、`checks_idle`、`follows_unseen`、`alerts`、`must_see` から作られます。`of` は探す種類のリストで、`mobs` はすべてです。 |
| `move` | 途中のブロックが許すところまで、モブをすぐに動かします。 | 3 つの double の `by`。 |
| `travel` | モブを自身の tick と同じように、`speed` に従って水中や空中で、段差も上りながら動かします。 | 3 つの double の `by`。横、上、前の順です。 |
| `jump` | モブを、どこにいてもその種類のやり方で地面から跳ばせます。 | |
| `run` | モブの番の一部を今すぐ実行します。`NoAI` で AI を切り、自分で動かすプラグイン向けで、あとに `travel` を使います。 | `part`: `navigation`、`moves`、`look`、`jump`、`body` のいずれか。`as` を付けると、その種類のやり方の代わりに、`moves` は `walking`、`flying`（`tilt` と `hovers`）、`swimming`（`tilt`、`turn`、`in_water`、`out_of_water`、`held_up`）として、`look` は `walking` か `swimming`（`turn`）として動きます。 |
| `gets_about` | 読み込み直されるまで、モブにその種類とは別のやり方で道を探させます。今の経路は捨てます。 | `way`: `ground`、`flying`、`swimming`、`amphibious`、`climbing` のいずれか。`costs` は道を探すときの経路の種類ごとのコストで、たとえば `{walkable: 0.0f}` です。 `way` を `own` にすると、その種類本来の動き方に戻ります。 |
| `path_costs` | 読み込み直されるまで、経路の種類ごとのモブにとってのコストを変えます。 | `costs`: `water_border` などの経路の種類と float の compound。0 未満ならそこを避けます。 |

プレイヤー用のもの：

| アクション | 内容 | 受け取るもの |
| --- | --- | --- |
| `kick` | 切断します。 | `reason`。 |
| `say` | 本人の名前でチャットに発言します。プラグインにも `by_plugin` 付きで届きます。クライアントには送信者のないメッセージとして届き、スパムには数えません。`told` があれば、そのプラグイン自身の `"player_chat"` ハンドラーには尋ねません。ほかに待ち受けているプラグインがなければ、呼び出しが先へ進む前に発言します。 | 16,384 文字までの `text`、0 か 1 の `told`、それと一緒に使う、イベントと同じ形の `shown` と `excluded_recipients`。 |
| `unknown_command` | 入力させた行のコマンドが存在しない、または途中までしかないことを本人に伝えます。`told` があれば、そのプラグイン自身の `"unknown_command"` ハンドラーには尋ねず、ほかのプラグインに先に尋ねます。 | `/` を含まない `line`、0 か 1 の `told`、`command_check` が `unknown` で返すテキストコンポーネントの `message`。なければ何も伝えません。 |
| `respawn` | 死んでいれば、呼び出しが終わったあとにリスポーンさせます。呼び出しの途中で行うには、まず `ask` を使います。場所を探し、`player_respawn` と同じ `world`、`at`、`yaw`、`pitch`、`kind`、`missing` を返します。呼び出しが終わるまで待つ必要があれば `later` を返します。次に `go` でそこに現れます。この方法では自分の `player_respawn` ハンドラーには尋ねず、ほかのプラグインのものだけに尋ねます。 | `ask` または `go`。`go` では、別の場所にするための `world`、`at`、`yaw`、`pitch` も。 |
| `respawn_point` | リスポーンする場所を設定するか、忘れさせます。`told` があれば、先にほかのプラグインに `"player_spawn_set"` でたずねます。 | `pos`、`dimension`、`yaw`、`pitch`、`forced`、`told`。 |
| `sleep`、`wake` | ベッドに寝かせるか、起こします。`sleep` の答えは `slept`。 | `pos`。時刻に関係なく眠らせるなら `forced`。 |
| `sleep_ignored` | 本人が眠らなくても夜が明けるようにします。 | `on`。 |
| `open_sign` | 呼び出しが終わったあとに、プレイヤーのワールドにある看板の編集画面を開きます。 | `pos`。裏面なら `front` を 0 に。 |
| `camera` | スペクテイターの視点を何かに移します。 | `to`。自分の視点に戻すときは何も入れません。 |
| `stat` | 統計を設定します。 | `kind`、`value`、`count`。 |
| `cooldown` | アイテムを使えない時間を設定します。 | `group` と `ticks`。 |
| `mend` | 身に着けているものを経験値で修理します。答えは残りの量 `left`。 | `amount`。 |
| `active` | `player-idle-timeout` に対して、何か操作したものとして数えます。 | |
| `break_block` | 手に持っているもので、採掘したのと同じようにブロックを壊します。`broke` を返します。`told` があれば、そのプラグイン自身の `"block_break"` ハンドラーには尋ねません。ほかのプラグインが待ち受けているときは、呼び出しが終わるときに壊れ、答えは返りません。 `holds` があれば、ドロップするものは呼び出しの間だけ保留されます。答えには番号 `held` とアイテム `drops` が入り、`drop_held` か呼び出しの終わりまで落ちません。ブロックが呼び出しの後で壊れる場合は、そのときイベントの `told` 付きで、ドロップについてだけプラグインのハンドラーに尋ねます。 `wears`（0 か 1）があれば、道具の消耗も保留されます。答えにはエンチャント適用前の値が `wear` として入り、`wear_held` まで反映されません。 | `pos`、0 か 1 の `told`、0 か 1 の `holds`、および `freed`。`get_break` が `refused` を返すブロックを、持っているものに関係なく壊すには 1 にします。 `drops` と `xp` は、プラグイン自身のハンドラーが決めた結果で、ブロック本来のものの代わりになります。 |
| `drop_held` | `break_block` が保留したものを落とします。呼び出しが終わるときにまだ残っているものは、経験値も含めて元のまま落ちます。 | 番号の `held`。別のものにするときは、`"block_break"` と同じ形の `drops` と `drop_data`。 |
| `wear_held` | `break_block` が `wears` 付きで壊したブロックの分だけ、プラグイン自身のハンドラーに尋ねた後で道具を消耗させます。消耗を待ち受けるほかのプラグインには呼び出しが終わるときに尋ね、そのときに消耗します。呼び出しの終わりにまだ残っている分は、その後に反映されます。 | 番号の `held` と、残った消耗の `amount`。0 なら消耗しません。 |
| `view_distance` | 何チャンク先まで送るかを、サーバーが送る範囲内で設定します。 | `chunks`。0 ならサーバーと同じ。 |
| `simulation_distance` | プレイヤーから何チャンク先までワールドの tick を進めるかを、サーバー自身の距離に関係なく設定します。 | `chunks`。2 から 32 まで。0 ならサーバーと同じ。 |
| `save` | 今すぐ保存します。 | |
| `commands` | コマンドの一覧を送り直します。 | |
| `show_slots` | インベントリのスロットの中身をすぐにクライアントへ伝えます。プラグインがスロットを設定したときの Paper と同じです。実際に変わったものは、呼び出しの後にもう一度送られます。Paper に従わないプラグインでは何も起こりません。 | `slots`（int 配列）：0 から 40、体は 41、鞍は 42、カーソルは -1。`open` があれば開いているメニューとして伝え、もう一度は送りません。 |
| `hide` | プレイヤーやエンティティを本人から隠すか、見せます。プラグインがなくなるか、隠されている側が退出またはアンロードされるまで続きます。`by` に名前を入れると、その名前のプラグインがしたものとして数えられ、あなたのプラグインがなくなっても残ります。見え方が変わったかどうかを `changed` で返します。 | `uuid`、`on`、必要なら `by`。 |
| `list` | プレイヤーを本人のプレイヤーリストから外すか、載せます。 | `uuid` と `on`。 |
| `tab_name`、`tab_order` | プレイヤーリストでの名前、または順番を設定します。 | `name` または `order`。 |
| `display_name` | チャットやほかのプラグインに表示される名前を、退出するまで設定します。`name` がなければ本来の名前に戻します。 | `name` と `end`（文字列の末尾にある `§` コード）。 |
| `tab_text` | プレイヤーリストの上と下のテキストを、退出するまで設定します。すべてのプラグインで共通です。どちらかを省くとそのテキストは消え、`keep` が 1 なら残ります。空の compound を渡すと消えます。`again` を渡すと、設定された回数がその値と同じ場合に、もう一度送るだけになります。設定された回数を `count` で返します。 | `header` と `footer`、`keep`、`again`。 |
| `transfer` | 別のサーバーへ移します。 | `host` と `port`。 |
| `store_cookie` | クライアントにバイト列を預けます。 | `key` と、5120 バイトまでの `value`。 |
| `completions` | チャットの補完候補を変更します。 | `action`（0 追加、1 削除、2 設定）と `words`。 |
| `add_pack`、`remove_pack` | リソースパックを勧めるか、取り除きます。 | `id`、`url`、`hash`、`required`、`prompt`。`id` がなければすべて取り除きます。 |

次のものは、プラグインが `player_add` で作った、[クライアントのない](players.md#players-without-a-client)プレイヤーのためのものです。ほかのプレイヤーには `bad_argument` を返します。`leave` 以外は呼び出しが終わるときに、その呼び出しがプレイヤーに求めたほかのことと同じ順番で行われるので、その結果のイベントがプラグインに届きます。

| アクション | 動作 | 受け取るもの |
| --- | --- | --- |
| `tick` | プレイヤーの 1 ティック。ほかのプレイヤーにはクライアントの接続が与えるもので、動き、息をし、食べ、ダメージを受けます。いるチャンクが読み込まれていない間は待ちます。 | 押しているキー：`forward` と `sideways`（-1 から 1 の float、左は 0 より上）、`jump`（0 または 1）。 |
| `place` | プレイヤーはワールド内の別の場所に移るか、別の方を向き、それまでの動きを続けます。イベントはありません。 | `at`（3 つの double）、`yaw`、`pitch`。省いたものは変わりません。 |
| `options` | クライアントが自分について伝える内容。読み込んだままにするチャンクは `view_distance`（設定するまで 2）とサーバーの値で決まります。変わると `"client_options"` が発火します。 | `locale`、`view_distance`、`chat_visibility`（`full`、`system`、`hidden`）、`chat_colors`、`skin_parts`（部位ごとに 1 ビット）、`main_hand`（`left` または `right`）、`text_filtering`、`server_listing`、`particles`（`all`、`decreased`、`minimal`）。省いたものは変わりません。 |
| `click` | プレイヤーのクライアントから来たのと同じクリックやキー。規則もイベントも同じです。クライアントは指しているものに両手を順に試し、次に対象なしで試し、どれかが何かをするまで続けます。すべてをその順番で求めてください。最初に何かをしたものより後のものは省かれます。 | `do`：`use_block`、`use_item`、`use_entity`、`attack`、それに伴う腕の振りの `punch`、ブロックを掘り始める `dig`、`stop_digging`、掘り終えたときの `dug`、弓など使用中のアイテムを放す `release`、`stop_using`、`swap_hands`、`drop`、`drop_all`、`stab`、または `loaded`。最初の 3 秒間は `loaded` がないとほかのものは効きません。ブロックには `pos` と `face`、クリックした点の `cursor`（ブロックの角またはエンティティの足元から）、`entity`、もう一方の手なら 1 の `hand`。 |
| `leave` | プレイヤーは退出し、保存されます。チャットには何も出ませんが、`"player_quit"` にはメッセージがあります。その呼び出しからはもう見つからず、イベントは次のティックに届きます。 | |

次のものはプレイヤーのクライアントの表示だけを変えます。サーバーが次に本来の内容を送るまで続きます：

| アクション | 見せるもの | 受け取るもの |
| --- | --- | --- |
| `show_block`、`show_blocks` | 別のブロック。 | `pos` と `state`、または、それぞれの `x`、`y`、`z`、状態を並べた int の配列 `blocks`。 |
| `show_tile` | ブロックエンティティの別のデータ。 | `pos`、`type`、`data`。 |
| `show_sign` | 実際にはなくてもよい看板の編集画面。書いた内容は `"sign_written"` として届きます。 | `pos`。裏面なら `front` を 0 に。 |
| `show_crack` | 壊れかけのブロック。 | `pos`、見せるブロックごとの番号 `id`、0 から 9 の `stage`。 |
| `show_level_event` | レベルイベント。 | `pos`、`event`、`data`。曲を取るイベントでは、`data` の代わりにそのレコードのアイテム `record`。 |
| `show_map` | 地図の内容。 | `map`、`scale`、`locked`、それぞれ `type`、`x`、`y`、`rotation` と任意の `name` を持つ `icons`、画像の変わる部分を示す `x`、`y`、`width`、`height`、`colors`。 |
| `show_experience` | 別の経験値バー。 | `progress`、`level`、`total`。 |
| `show_health` | 別のハートと満腹度、または本来のもの。 | `health`、`food`、`saturation`。 |
| `health_scale` | 満タンの体力をこのポイント数で見せます。2 ポイントでハート 1 つ分です。退出するまで続きます。 | `scale` と `on`。 |
| `compass` | コンパスが指す別の場所。 | `pos`、`dimension`、`yaw`。 |
| `show_effect` | 効果。`gone` を入れると効果なし。 | `entity`、`id`、`amplifier`、`duration`、`flags`。 |
| `show_event`、`show_hurt` | エンティティイベント、またはダメージを受けたときの揺れ。 | `entity` と、`event` または `yaw`。 |
| `show_sound` | エンティティについていくサウンド。 | `entity`、ID の `sound`、任意で `category`（番号は `player_sound` と同じ）、`volume`、`pitch`、`seed`。3つの数の `at` があれば、代わりにその場所で鳴ります。 |
| `show_equipment` | エンティティが持っているものと身に着けているもの。 | `entity` と、アイテムのコンパウンド `slots`。 |
| `stop_sound` | 音を止めます。 | `sound` と `category`。 |
| `game_event` | 雨などのゲームイベント。 | `event` と `param`。 |

`world_act` で何かを行うものは `explode` と `save` の2つです。`explode` は `at`、128 までの `power`、`fire`、0 ならブロックを壊さない `breaks`、`source` を受け取ります。`source` がなければ、壊れたブロックはすべてドロップします。あれば、TNT またはモブのゲームルールで決まり、`hurts_source` が 1 でない限り `source` は爆発のダメージを受けません。もう1つの `save` は `save-all flush` と同じくすべてのワールドを保存し、呼び出しが終わった時点でファイルは書き終わっています。 `forget_uuid` は、開いていないワールドの `name` を受け取り、Paper がそのフォルダーに保存した UUID を削除します。これには `whole_world` も必要です。 `put_player` は、UUID の `player` と、`get_saved` が返すものすべてである `data` を受け取り、オンラインでないプレイヤーのデータとして保存します。退出時の保存がまだ残っていれば、その後に書き込まれます。まだ返していないアイテムなど、サーバーが自身のためにそのファイルに保存しているものは、ファイルの内容のまま残ります。オンラインまたは参加中のプレイヤーなら `conflict`、一度も来たことがなければ `not_found`、データが別のプレイヤーのものか、ログイン時に読み込めないものなら `bad_argument` で失敗します。これには `player_admin` も必要です。

### 参照 {#looks}

名前が `get_` で始まるアクションは見るだけで、見つけた内容を答えます。イベントのハンドラーの中でも同じです。ネイティブプラグインには `wrong_phase` を返します。

| 参照 | 答え | 受け取るもの |
| --- | --- | --- |
| `get_data` | エンティティの保存データ。 | 一部だけ必要なら、リスト `keys`。 |
| `get_state` | [状態の語](#states)のうち、それが持つもの。 | 語のリスト `of`。 |
| `get_synced` | クライアントが持つ値ごとのバイト配列 `values`。順に、値の ID、既定値と違えば 1、同じなら 0、続いて `set_entity_data` と同じ形のシリアライザーの ID と値。 | |
| `get_sight_range` | どれだけ離れて見えるか（ブロック単位）。`blocks` はそれ自体の距離、`reach` は乗っているものも含めた距離です。まだ追跡されていなければ空です。 | |
| `get_path` | モブがたどっている経路、または見つけるはずの経路。各点の `x`、`y`、`z` を並べた整数配列 `nodes`、次に向かう点 `next`、そこまで届くかの `reached`。なければ空です。 | `to` と、何ブロック手前でよいかの `reach`。 |
| `get_goals` | `goals`。モブのゴールごとの compound で、`name`、またはプラグイン自身のものなら `id`、そして `priority`、`controls`、`running`。`targets` は、モブが狙う相手を選ぶゴールかどうかです。これらと並ぶ `chooses` は、次の tick でゴールが始まったり止まったりするかどうかで、1 tick おきにそうなります。 | |
| `get_dig` | スニッファーについて。`can` は今いる場所で掘れるかどうか、`at` は掘れそうなブロックで、毎回変わり、見つからなければ省かれます。 | `at` には `finds` を 1。 |
| `get_memory` | `value`。モブの脳がその名前で覚えているもので、何もなければ省かれます。 | `name`。 |
| `get_combat` | プレイヤーやモブの今の戦い。`entries` は受けたダメージで、古いものが先です。`type` はダメージタイプ、`cause` と `direct` は与えた相手と実際に当たったものの UUID、`amount` は量、`distance` は落ちていた距離、`fall` は何から落ちたかで、`generic`、`ladder`、`vines`、`weeping_vines`、`twisting_vines`、`scaffolding`、`other_climbable`、`water` のどれかです。`significant` はその中で最もひどい落下の位置、`hurting` は戦いが続いているか、`fighting` は相手がいるか、`duration` は続いているティック数、`last` は最後のダメージを受けたときの年齢、`falling` は今落ちるとしたら何から落ちるかです。 | `message` を付けると、今死んだ場合の `message` も返ります。 |
| `get_reward` | `experience`。モブが今落とす経験値です。一部は毎回ランダムに決まります。 | |
| `get_hangs` | 1。これを変えると絵画や額縁が落ちるなら 0。 | 額縁なら `Facing`、絵画なら `facing` か `variant`。それぞれの保存データと同じ形です。 |
| `get_viewers` | クライアントがそれを持っているプレイヤーの UUID `viewers` と、`by_default`。 | |
| `get_guards` | あるダメージを各種の防御がどれだけ減らすかを示す `guards`。 | `type` と `amount`。 |
| `get_sees` | 1。プラグインがプレイヤーから隠しているものは 0。 | `uuid`。 |
| `get_client` | `brand`、`address`、`input`、`idle_ms` など、プレイヤーのクライアントについてサーバーが知っていること。周りのワールドが届くと `loaded` が 1 になります。プラグインが作った、クライアントのないプレイヤーには `made` が 1 として入ります。プラグインが別の名前を付けている間は `display_name` と `display_end` も入ります。`only` を `display_name` にすると、この 2 つだけを返します。`header` と `footer` はプレイヤーリストのテキスト、`tab_count` はそれが設定された回数で、`only` を `tab_text` にするとこれらだけを返します。 | `only`. |
| `get_respawn` | プレイヤーのベッドやアンカーでリスポーンする場所。`dimension`、`at`、`yaw`、`pitch`。 | |
| `get_break` | プレイヤーがブロックを壊せない理由。当てはまるものだけが 1 で含まれます。`refused` は剣のように、クリエイティブモードで持っているものでは壊せないこと、`stays` はゲームマスターだけが壊せること、`barred` は現在のゲームモードのためです。 `xp` があれば、ブロックが出す経験値 `xp` も返します。壊すのを妨げるものがなく、経験値を出しうるブロックで、サーバーの処理が途中でないときに、試しに壊して求めます。 `drops` があれば、`"block_break"` の中でほかのブロックを壊して道具が壊れたときのように、手に持つものが変わっていた場合、イベントのブロックが今落とすもの `drops` も返します。 | `pos` と、0 か 1 の `xp` と `drops`。 |
| `get_stat`、`get_cooldown` | `count` または `ticks`。 | `kind` と `value`、または `group`。 |

ワールドについては `world_act` を使います：

| 参照 | 答え | 受け取るもの |
| --- | --- | --- |
| `get_ray` | 線が最初に当たるブロック。`at`、`block`、`face`。 | `from`、`to`、1 なら移動を妨げるものだけの `solid`、1 なら水源など源だけ、2 ならすべての液体の `fluids`。 |
| `get_near` | 箱の中にあるもののハンドル `entities` と、それぞれ 6 つの double の `boxes`。 | 6 つの double の `box`。 |
| `get_structure` | 最も近い構造物の ID `found` とその場所 `at`、またはなし。 | `pos`、構造物の ID のリスト `of`、配置の区画をいくつ先まで探すかの `radius`（省略時は 100）、まだ探検家の地図が示していないものだけなら 1 の `unexplored`。 |
| `get_biome` | 最も近いバイオームの ID `found` とその場所 `at`、またはなし。 | `pos`、バイオームの ID のリスト `of`、ブロック単位の `radius`、探す間隔の `across` と `up`（省略時は 32 と 64）。 |
| `get_biome` と `natural` | チャンクの中身に関係なく、ワールド自身のジェネレーターが示すもの。`biome` ではその場所のバイオームの ID、`all` では作れるすべてのバイオームのリストである `found`、または、その場所の温度、湿度、大陸度、侵食度、深さ、奇妙さを 1 万分の 1 単位で示す `climate`。 `block` では、チャンクを読み込まずに分かるブロックの様子で、バイオームの `found`、そのバイオームを持つ 4 ブロック単位のセルの始点 `at`、`temperature` と `downfall`、空の明るさ `light`。 | `biome`、`all`、`climate`、`block` のどれかの `natural` と、場所の `pos`。`block` では、そのバイオームでの気候を得るために、バイオームの ID を 1 つ入れたリスト `of` も使えます。 |
| `get_poi` | 周りの目標地点の種類 `found` と、それぞれの場所 `at`。 | `pos`、種類の ID のリスト `of`、ブロック単位で最大 4096 の `radius`、空きのあるものなら 0、だれかが使っているものなら 1 の `taken`。 |
| `get_attributes` | ある種類のエンティティが最初に持つ属性の `attributes`。それぞれの基本値つき。 | 種類の ID の `of`。 |
| `get_burn` | アイテムが燃料として燃える `ticks`。燃えないものは 0。溶鉱炉や燻製器ではもっと早く燃え尽きます。 | アイテムの `item`。 |
| `get_left` | ワールドから消えたときのエンティティの状態。保存されていた `data`、`box`、目の高さ `eyes`、存在していた `ticks`。残っていないものは空です。サーバーが残すのは、プラグインが問い合わせたもののうち最近の数千件で、Paper に従うプラグインが動いている間だけです。 | 持っていたハンドルの `entity`。 |
| `get_synced_type` | ある種類のモブが作られた時点でクライアントが持つ値 `values`。形は `get_synced` と同じです。 | 種類の ID の `of`。 |
| `get_path_type` | 歩くモブにとってその場所が何かを表す `type`。`walkable` のような、Minecraft での名前の小文字です。 | `pos`。 |
| `get_saved` | プレイヤーの保存された `data`、統計の `count`、または最初に来た時刻、前回退出した時刻、最後にログインした時刻、最後に見られた時刻。オンラインでなくてもかまいません。`stored` が 1 なら、`data` はオンラインのプレイヤーについても現在の状態ではなくファイルの内容で、まだ書き込み中の保存も含みます。 | `uuid` と、`kind` と `value`、または `times`。 |
| `get_player_entity` | プレイヤーの `entity`。`player_entity` と違い、死亡してまだリスポーンしていないプレイヤーについても答え、その属性とデータを読み取れます。 | `player`。 |

### 状態の語 {#states}

アクション `state` はこれらの語を変更し、参照 `get_state` は読み取ります。次の語を除いて、保存はされません: `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`。これらは一度変更されると、エンティティとともに、`Bukkit.Aware` のような Paper での名前で保存されます。エンティティが持たない語は無視され、参照では省かれます。リスポーンしたプレイヤーは次の語を保ちます: `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`。

はいといいえは 1 と 0 です。別のエンティティは、アクションではハンドル、なしなら 0、参照では UUID で、いなければその語は省かれます。

| 対象 | 語 |
| --- | --- |
| プレイヤー | `ticks` はここにいる時間。`exp_ticks` は再び経験値を拾えるまでの時間。`affects_spawning` を 0 にすると、その人のためには何もスポーンしません。`flying_fall_damage` を 1 にすると、飛べる人も落下でダメージを受けます（プラグインが設定するまでは -1）。`floating_ticks` は空中に浮いている時間で、長いと切断されます。`full_regen_every` は満腹の人が回復する間隔のティック数で、通常は 10。`regen_every` は満腹に少し足りない人の間隔で、通常は 80。`starve_every` は空腹で次にダメージを受けるまでの間隔で、通常は 80。`hurt_yaw` は最後に受けた攻撃の来た向きで、向いていた方向からの角度です。読み取り専用は、`view_distance` で設定した値の `view_chunks` と、`simulation_distance` で設定した値の `simulation_chunks`。 同じく読み取り専用の `sent_chunks` は、クライアントが持っているチャンクで、それぞれ `z << 32 \| (x & 0xffffffff)` です。 |
| プレイヤー、モブ、防具立て | `most_air` は息を止めていられるティック数。`collides` を 0 にすると他のものに押されず、飛び道具も通り抜けます。`most_no_damage_ticks` は攻撃を受けた後の `no_damage_ticks` の開始値で、通常は 20。`pose_locked` と `freeze_locked` を 1 にすると、姿勢や凍り具合がそのまま保たれます。`stays_invisible` を 1 にすると、`invisible` で透明にした後、エフェクトやゲームモードに関係なく透明のままになります。変更専用は、姿勢の番号の `stance`。`exempt` は `collides` が逆になる相手の UUID のリスト。読み取り専用は、いま使える装備スロットを足し合わせた `slots`: メインハンド 1、オフハンド 2、足 4、脚 8、胴 16、頭 32、体 64、鞍 128。 |
| プレイヤー以外のすべて | `ticks` は存在している時間。`saved` を 0 にするとワールドの保存に含まれません。`no_physics` を 1 にするとブロックを通り抜けます。`incendiary` は爆発が火を残すかどうかで、プラグインが設定するまで省かれます。`blast_power` は火の玉やウィザーの頭蓋骨の爆発の強さで、プラグインが設定するまで省かれます。`shot_from` は撃ち出したディスペンサーの位置で、3 つの値の int array です。 `size` は幅と高さの 2 つの float で、大きさを決める何かが変わるまで有効です。空のリストで通常の大きさに戻ります。読み取り専用: `controller` は操縦している相手、`can_be_shot` は飛び道具が当たるかどうか、`lets_through` はそれでも火の玉が通り抜けるかどうか。`ticks_itself` を 0 にするとサーバーは tick せず、プラグインが変えるまでそのままです。`step_height` は上れる段差の高さで、生き物では代わりに属性が決めます。 `friction` を 0 にすると空気や地面で減速せず、1 にすると必ず減速し、-1 で種類ごとの動きになります。アイテムは水平方向の速さだけを保ち、トロッコには効きません。 `needs_sync`は1にすると、このティックのうちに動きをクライアントへ伝えます。参照のみ：`was_at`は最後のティックが始まったときにいた場所（double 3つ）、`collided`はそのときぶつかったものの合計で、壁が1、上か下にあるものが2、地面が4です。これも参照のみ：`depths`は水と溶岩にどれだけ深く入っているか（double 2つ）、`was_in_snow`は前のティックに粉雪の中にいたかどうかです。 |
| モブ | 読み取り専用: `seats` は向きを変える前の乗り手の位置で、1 人につき 3 つの double のリストです。`moves_to` はまっすぐ向かう先と速さで、4 つの double です。空のリストで止まります。`operation` は 0 なら待機、1 なら移動中、2 なら横歩き、3 ならブロックへのジャンプ中です。`behaviors` は頭脳にすることがあるかどうかで、0 ですべて取り除きます。変更専用: `behaving` は 0 で頭脳がしていることを終わらせ、次に考えるときにまた始めます。`path_next` は今の道で次に向かうノードです。`strafes` は前と横に動く量で 2 つの float、`jumps` は 1 でジャンプさせます。読み取り専用: `moves` と `looks` はまっすぐ向かっているか、どこかを見ているか、`looks_to` は見ている先です。 |
| モブ、防具立て | `arrow_ticks` と `stinger_ticks` は次の 1 本が抜け落ちるまでの時間。`body_yaw` と `head_yaw` は体と頭の向き。`uses_portals` を 0 にするとポータルに入りません。`riptiding` は激流のように回転しているかどうかで、プレイヤーにもあります。`forwards`、`sideways`、`upwards` は進もうとする向きで、`speed` はその速さです。`travels` を 0 にすると、向きは決めても自分では動きません。`travel` で動かすプラグインのためのものです。`hurt_ticks` はあとどれだけ傷ついて見えるか。`steps_heard` を 0 にすると足音が消えます。変更専用は、足音にする音の `step_sound`。読み取り専用は、音のない歩数の `steps`。 `fire_immune` と `fall_immune` は火と落下が効かないかどうかです。 `jumps_itself` を 0 にすると、跳ぶはずのときも地面を離れません。`jump` で跳ばせるプラグインのためのもので、読み取り専用の `jumps_tried` が跳ぶはずだった回数です。`eyes_in_water` と `dismounts_underwater` は目が水中にあるとみなすかどうかと、乗り手が水中で降りなければならないかどうかで、1、0、または通常どおりの -1。変更専用は、それ以降に見始めるプレイヤーに見せる種類の `shown_as`。空の文字列で本来の種類に戻ります。 データに `CalciteShownAs` を入れて出現させると、最初からそうなります。参照のみ：`swims_from`は歩かずに泳ぐようになる液体の深さ（double）、モブの`head_turn`は頭が体からどこまで回るか（度）です。 |
| モブ | `aware` を 0 にすると自分からは何もしませんが、落下はし、押されもします。`turns_body`、`moves_itself`、`looks_itself` を 0 にすると、体の向き、動き方、見る方向をプラグインに任せます。プラグインは `run` で行います。`aggressive` は攻撃の構えかどうか。`idle_ticks` は近くにプレイヤーがいない時間で、長くなるとデスポーンできます。`burns_in_day` は日光で燃えるかどうか。`raid_ticks_outside` は襲撃から離れている時間。読み取り専用は `stays_in_peaceful`、`sunlight` は燃える種類だとしたら 1 tick で日光に焼かれる確率です。`eye_light` も読み取り専用で、目の位置の明るさを 0 から 1 で表し、一部の種類では常に 1 です。`floats`、`opens_doors`、`passes_doors` は、経路が水、閉じたドア、開いたドアを通るかどうか。`path_reach` は経路を少なくともどこまで探すか（ブロック数）で、追跡範囲より大きいときに効きます。変更専用は `ambient_sound`、`hurt_sound`、`death_sound` で、元の音の代わりにする音の ID です。空の文字列なら無音です。 `goes_in_peaceful` はピースフルで世界から消えるかどうかで、-1 なら種類のとおりです。 変更専用の `synced` は `get_synced` と同じ形の値のリストで、その種類が持つ 8 番以降の値に使えます。体力と、バリアントやアイテムのようにほかのものを指す値は除きます。 |
| ウマの仲間 | `rearing`。`most_temper` は気性の上限で、100、ラマは 30。 |
| ラマ | ついて行く相手 `caravan_head` と、ついて来る相手 `caravan_tail`。 |
| ブタ、ストライダー | `boost_ticks` は加速が続く時間、`boosted_ticks` はそのうち過ぎた分。ストライダーには `shivering` もあります。 |
| オオカミ | `interested` は首をかしげているかどうか。読み取り専用は `wet`。 |
| キツネ | `interested`、`pouncing`、`faceplanted`、`defending`。 |
| ネコ | `lying` と `head_up`。 |
| ラクダ、ラクダのハスク | `sitting`。1 ですぐに座り、0 ですぐに立ちます。 |
| オオカミ、ネコ、オウム、オウムガイ | 飼い主が誰でも `tame`。飼い主がいないと保存されません。 |
| パンダ | `sitting`、`on_back`、`rolling`、`sneezing`。ティック数の `unhappy`、`sneeze`、`eating`。読み取り専用は、嵐におびえているかどうかの `thunder`。 |
| 村人、行商人 | `unhappy` は首を振るティック数。 |
| アレイ | `dancing` と `can_duplicate`。`keeps_dancing` を 1 にすると、ジュークボックスがなくても踊り続けます。`jukebox` は、合わせて踊っているジュークボックスの場所で、3 つの int の配列。 |
| 刈り取れるモブ | 読み取り専用は、いま刈り取れるものがあるかどうかの `shearable`。 |
| スライム、マグマキューブ、硫黄キューブ | `wanders` を 0 にすると、誰も狙っていない間はその場にとどまります。 |
| 行商人 | `drinks_potions` と `drinks_milk` を 0 にすると、それを飲みません。 |
| アルマジロ | `pose`: 0 通常、1 丸まる途中、2 おびえている、3 戻る途中。 |
| スニッファー | `pose`: 0 通常、1 ごきげん、2 においを感じる、3 においをかぐ、4 探す、5 掘る、6 起き上がる。 |
| 銅のゴーレム | `pose`: 0 通常、1 アイテムを取る、2 見つからない、3 アイテムを置く、4 置けない。 |
| ウーパールーパー | `playing_dead`。 |
| コウモリ | 3 つの int の配列 `flies_to`。 |
| ミツバチ | `rolling` と、刺してからの時間 `sting_ticks`。 `keeps_rolling` は、1 で回らせ、0 で回らせず、-1 でハチに任せます。 |
| 硫黄キューブ | 見るだけ: `can_explode`、爆発するものを持っていて、まだ火がついていないか。 |
| ファントム | 見るだけ: `came_for`、自分から狙って来たプレイヤーの UUID。 |
| タラ、サケ、熱帯魚 | 見るだけ: `school_size` と `school_most`、群れの数とその上限。`school_leader`、誰を追って泳ぐか。 |
| ラクダ | `dashing`。 |
| イルカ | 3 つの int の配列 `treasure`。 |
| カエル | 舌で狙う相手 `tongue_target`。 |
| オウム | 読み取り専用は、肩から離れている時間 `ride_ticks`。 |
| シロクマ | `standing`。 |
| カメ | `laying`。読み取り専用は `going_home`。 |
| クリーキング | `active`。 |
| クリーパー | `swell` は爆発までの進み具合で、0 が始まる前、30 が爆発。`igniter` は火をつけた相手の UUID で、保存される形。 |
| エンダーマン | `screaming` と `stared_at`。 |
| ガスト、ヴェックス | `charging`。 |
| ガーディアン | `moving` と、ビームの相手 `beam_target`。 `beam_ticks` はビームがダメージを与えるまでの進み具合で、-10 から 80、エルダーガーディアンでは 60 までです。 |
| ピグリン | `charging_crossbow` と `dancing`。`barter_items` と `loved_items` は、ゲーム本来のものに加えて物々交換に応じるアイテムと欲しがるアイテムの ID のリストで、一緒に保存されます。変更専用は、今から踊る長さの `dance_ticks`。 |
| ゾンビ | `drowning` は、ドラウンドになる途中で震えているかどうか。 |
| 襲撃者 | `celebrating`。 |
| エヴォーカー、イリュージョナー | `spell`: 0 なし、1 ヴェックス、2 牙、3 wololo、4 姿を消す、5 盲目。エヴォーカーには、赤くしようとするヒツジ `wololo` もあります。 |
| ウィッチ | `drinking` と、ポーションを飲み終えるまでの時間 `using_ticks`。 |
| ウィザー | それぞれの頭が狙う相手 `head_0`、`head_1`、`head_2`。最初が中央の頭です。`boss_bar` はボスバーのコンパウンドで、ワールドの `raids` のものと同じ形です。`add` と `remove` も使えます。 読み取り専用: `head_turns` は左右の頭の向き、続いて下向きの角度で、4 つの float です。 |
| エンダードラゴン | `podium` は周りを飛び、降り立つブロックで、3 つの値の int array です。プラグインが変えていなければ 0, 0, 0。読み取り専用は `parts` で、体の各部分の `id`、`uuid`、`pos`、`width`、`height` と `gone` のリストです。 |
| 防具立て | `moves` を 0 にするとその場にとどまります。`ticks_itself` を 0 にすると何も起こりません。 |
| アイテム | `mob_pickup` を 0 にするとモブに拾われません。 |
| 落下中のブロック | `expires` を 0 にすると、時間の制限なく落ち続けます。 |
| ブロック、アイテム、テキストのディスプレイ | `start_interpolation` は動き始めるまでの tick 数で、保存されません。読み取り専用です。変えるにはデータの `start_interpolation` を使います。 |
| トロッコ | `damage` は壊れるまでの進み具合。`max_speed` は 1 ティックあたりのブロック数。`slows_empty` は誰も乗っていないときに減速するかどうか。`in_air` と `derailed` は、空中とレールの外で毎ティック速度に掛けられる 3 つの double。 |
| ボート | 読み取り専用は `status`: 0 水上、1 水中、2 流れる水の中、3 陸上、4 空中。 |
| 釣り針 | `hooked` は掛かった相手。`wait_ticks` は魚が来るまで、`bite_ticks` は食いつくまでの時間。`least_wait`、`most_wait`、`least_bite`、`most_bite` はそれらを決める範囲。`least_angle` と `most_angle` は魚が来る方向。`lures`、`sky`、`rain` を 0 にすると、入れ食い、空が覆われていること、雨が待ち時間に影響しません。読み取り専用は、0 飛行中、1 掛かった、2 浮いているの `hook_state` と、`bites`、`open_water`、投げた人の UUID の `angler`。 `most_distance` は投げた人から何ブロックまで離れられるかで、通常は 32。 |
| ロケット花火 | 引っ張る相手 `attached`。 |
| 雷 | `visual_only`。`flashes` は残りの回数、`bolt_ticks` は今回が続く時間、`cause` は呼び寄せたプレイヤー。 |
| エンダーアイ | `eye_ticks` は飛んでいる時間。`drops_item` はアイテムとして落ちるかどうか。`target_at` は飛ぶ先を表す 3 つの double。 |
| トライデント | `loyalty` と `glint`。 |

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
