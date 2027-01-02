---
title: インベントリ
description: プレイヤーのインベントリの読み取りと変更、カスタムアイテムとその動作の作成、ブロックのないコンテナを開く方法。
---

# インベントリ

プラグインは `player_inventory` でプレイヤーのインベントリを取得し、1 スロットずつ読み書きします。アイテムスタックは、バニラが保存する形式と同じ NBT で ABI を受け渡されます：`id`、`count`、省略可能な `components` を持つコンパウンドです。空のスロットは空のバイト列です。[live インスタンス](live-instance.md#menus)は、自分でスロットを管理するメニューを開けます。Mod 入りのクライアントにも使えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

プラグインは `plugin.toml` で `events` と `world_write` を要求します。これらの権限は要求すれば付与されます。

プレイ中のカスタムペイロードハンドラーは `crafting_transfer` で、開いている原版の作業台に材料一式を配置できます。サーバーは所持品を使い、インベントリとグリッドをまとめて更新し、移動の成否を応答できます。

## プレイヤーのインベントリ {#player-inventories}

プレイヤーのインベントリには 41 個のスロットがあります：0 から 8 がホットバー、9 から 35 がそれ以外、36 から 39 が足、脚、胴、頭、40 がオフハンドです。`player_inventory` から得たハンドルは、その呼び出しの終わりまで有効です。書き込みはキューに入り、ハンドラーが戻ったときに順番に適用され、同じ呼び出し内の後続の読み取りにはすでに反映されています。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `player_inventory(player)` | プレイヤーのインベントリ。 | `out_of_region`、`stale_handle`。 |
| `inventory_size(inventory)` | スロット数（41）。 | ほかの呼び出しのハンドル、または退出したプレイヤーのハンドルは `stale_handle`。`out_of_region`。[破棄されたメニューの編集](#virtual-containers)は `conflict`。 |
| `inventory_get(inventory, slot)` | スロットのスタックの NBT。空のスロットでは空のバイト列。 | 40 を超えるスロットは `bad_argument`。`stale_handle`、`out_of_region`。`conflict` は `inventory_size` と同じ。 |
| `inventory_set(inventory, slot, item)` | スロットにスタックを入れます。空のバイト列ではスロットを空にします。`world_write` が必要です。 | 40 を超えるスロット、文字列の `id` がないスタック、コーデックに合わないコンポーネントは `bad_argument`。`item` が NBT でなければ `bad_layout`。同じ呼び出しで `player_drop_slot`、`player_drop_stack`、`player_grant_items` または `player_item_transaction` を呼んだ後は `conflict`。`stale_handle`、`out_of_region`。 |

これらの呼び出しは、ほかのインベントリにも使えます：`"container_open"` のハンドラーが受け取る変更可能なインベントリ、`"inventory_click"`、`"virtual_menu"`、`"container_close"` が渡す読み取り専用のインベントリ（`inventory_set` は `denied`）、そして[仮想コンテナ](#virtual-containers)（それを開いた呼び出しの実行中）です。サイズはそれぞれ異なるので、`inventory_size` で調べてください。 `reserved_loot` のスナップショットは読み取り専用です。

## インベントリの復旧 {#inventory-recovery}

API 1.192 では、これらの呼び出しすべてに `recovery_read` の[明示的な許可](capabilities-and-budgets.md#capabilities)が必要です。`calcite.recovery` の `available(ctx)` で利用可否を確認します。上限と権限は `Recovery.capabilities()` を送信して調べます。`recovery_query` または `recovery_apply` が返すチケットはこのプラグイン専用です。後のティックで `recovery_result` を呼び出します。SDK は内容が変わらない応答を 1 ページ最大 1 MiB ずつ読み取ります。`none` ならまだ処理中です。

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

プレイヤーの UUID を指定して `inspect` を呼び出します。`select_slot` はスタッフの承認と `ok` の応答を得てから呼び出してください。比較のために元のスナップショットを保持します。これには 41 スロット、エンダーチェストの 27 スロット、選択位置、正確な経験値が含まれます。空きスロットは空の複合タグです。先にメニューを閉じ、カーソルとクラフト欄を空にします。競合、再接続、リスポーン、ワールド移動の後は再取得してください。スナップショットは最大 4 MiB、プレイヤーのトランザクションは最大 256 KiB です。

書き込みには `recovery_write`、`world_write`、`action_audit` も必要です。補償には `compensation` と `recovery_compensate` の両方が必要です。前回より大きい新しい操作番号とともに、要求をそのまま保存します。チケットは受付の確認にすぎません。応答を失ったら、再試行の前に `Recovery.receipt(Target.Player(uuid), operation)` で照会してください。結果が不明なら未解決として扱います。`Recovery.undo` には新しい番号と確定時の結果をそのまま使います。`busy`、`prior_save`、`backpressure` の付いた `unavailable` では何も変わっていないため、少し後に同じリクエストをもう一度送ってください。サーバーはすべての番号を保持し続けますが、空きが必要になると古い結果の詳細を破棄します。`expired` は、その要求がすでに終わっており、二度と実行されないことを示します。必要な結果は保存しておいてください。

オフラインのプレイヤーへの補償要求はプラグイン側で永続化します。`Recovery.grant_on_join` には未処理の変更がない最後の確定済みオンラインスナップショットと、途切れのない記録が必要です。キューはメモリ上にあります。`queued` または `pending` の場合、プレイヤーのログイン後に処理結果を照会してください。プレイヤーの参加時にサーバーが保存中の場合、付与は次の参加まで待ちます。

各プラグインは直近に確認した2048人のプレイヤーについて、それぞれ最新の有効なスナップショットを使えます。履歴の欠落や保持枠からの削除の後に `unavailable` と `checkpoint` が返されたら、対象プレイヤーがオンラインのときに再取得してください。

### インベントリ履歴を読む {#reading-inventory-history}

`begin_history` を 1 回呼び出します。`recovery_watch` と `Recovery.history()` には、どちらも `recovery_read`、`recovery_history`、`action_audit` が必要です。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

後のティックで、追跡対象の認証済みプレイヤーごとに、未処理の変更がないスナップショットとその `cursor` を保存します。`read_history(ctx, none)` を呼び出し、チケットの結果をポーリングします。`ok` と `gap` の応答は `reply.history()` で読み取ります。

プレイヤーごとに、そのカーソルより後の行を再生します。`inventory_change` の `changes` には、経験値を含む確定済みの変更の前後の値が `before` と `after` に入ります。同じティックで同じスロットに複数回書き込まれた場合も、別々に記録します。対応が判明している移動は `transaction` で関連付けます。

`counterparts` は移動に関わった他のスロットを示します。コンテナだけが変わった場合、`inventory_peer` ではプレイヤーのリビジョンは変わらず、`changes` は空です。`transaction` が一致する `inventory_drop` からドロップしたアイテムの `item_uuid` を取得できます。`editors` 内の `editor` は確定した操作を変更したプラグインを指し、`actor` はプレイヤーのままです。

- `inventory_gap` があるか `row.needs_baseline` が真なら、その UUID の再生を止め、自分のプラグインで新しいスナップショットを保存します。以降の行の `history_epoch` と `gap_id` がその値と一致することを確認します。
- `page.missed` がゼロ以外の場合や `page.epoch` が変わった場合は、ページが空でも追跡対象全員のスナップショットを取り直します。欠落した行はスナップショットから復元できません。

開始位置にゼロを指定すると、このプラグインが最後に受領を通知した位置から再開します。`row.id` で重複を除きます。ページ全体と必要なスナップショットを保存してから、次の呼び出しで `some(page.through)` を渡します。

死亡記録だけでは、何が失われたままかは確定できません。プレイヤーデータの変更が確定したことを示すのは `committed` だけです。`uncertain` の場合は元の操作の処理結果を照会し、再付与は控えてください。

対象のワールドと死亡記録について、`Recovery.lineage` の全ページを読み取ります。リスポーン後、破壊されたドロップの損失を確認できるのは、`save-all flush` による完全な保存が成功した後だけです。自動保存や通常の `save-all` では確認できません。追跡が途切れていなければ、元のスロットごとに一度だけ、同じコンポーネントと `eligible` に示された正の個数をそのまま指定して `Recovery.claim` を呼び出します。記録が欠けている場合やエポックが変わった場合は処理を中止してください。 プラグインのアイテム、コンテナ、他のアイテムを格納できるスタックは履歴に残ります。消失しただけでは復元できません。 サーバーが各ワールドで記憶する死亡の数には限りがあるため、早めに請求してください。古い死亡は `gap` を返し、`forgotten` の行は、その死亡についてこれ以上何も補填できないことを示します。

モブの死亡直後のドロップについては、同じエポック内の `entity_death.event_id` と `entity_death_result.death_event` を照合します。記録された追加、拒否、経験値オーブの結合を確認できるのは `recorded` の場合だけです。結果がない場合や `unknown` の場合は確認できません。これらの行を根拠にアイテムを付与しないでください。

## カスタムアイテム {#custom-items}

読み込み時に `registries` 権限で型を登録します。ネイティブ版と Wasm 版のプラグインで同じ SDK を使えます。サーバーは `smith:charm` として保存します。リソースパックのモデルがない場合、バニラクライアントにはエメラルドとして表示されます。サーバーだけが配布するアイテムには `creative: false` を指定します。

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

同じリージョンコールバックの中で `inventory_get` から現在のスロットの内容を取得し、`spend` に渡します。`some` が返ったときだけ `inventory_set` を呼びます。`build` はインベントリを変更せずにスタック全体を検証します。前の呼び出しで得た値を書き戻さないでください。

`change` は変更内容、`component` は実際の値を返します。`unset` は既定値を無効化し、`reset` は既定値に戻し、`copy_component` は解決済みの値を一つコピーします。`set` にはコーデックが受け付ける永続コンポーネントを指定できます。`Tool` のルールは速度とドロップを個別に順番に判定します。`modifier` は属性と ID の組を一つ置き換え、`on_consume` は効果を追加します。

API 1.142 以降では `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) で継承した既定値を含むすべての有効な値を取得できます。`item_defaults` はロードのコールバック内で呼び出すと `wrong_phase` を返します。初回ロード時もプラグインの再ロード時も `on_load` では同じです。`changed_keys()` は削除を含む編集済みの ID だけを列挙します。`overridden` は既定値との差を調べます。

`with_changes` は選択した変更を新しいスタックにコピーし、結果全体を検証します。フィルターは完全な ID を受け取ります。`minecraft:enchantments` または `minecraft:stored_enchantments` を選ぶと、そのコンポーネントに対応する無効なエンチャントもコピーされます。`matches_without` は指定したコンポーネントを無視し、最後の引数が `true` なら個数も無視します。除外リストに未知のコンポーネントがある場合、`matches_without` は `not_found` を返します。アイテムの種類と無効なエンチャントは常に比較します。

`parry` は通常の最大リーチを 4 ブロックに設定し、ガード中に条件を満たす攻撃のダメージを半減させます。`attack_range` のないアイテムはプレイヤーの `entity_interaction_range` を使います。`parry` のあとはコンポーネントの値に切り替わり、当たり判定の余白は 0.3、クリエイティブのリーチは 5 になります。`read` は継承した値も読み取り、コンポーネントがなければ `none` を返します。`set` が置き換えるのはそのコンポーネントだけです。`damage_reductions` では一致するすべてのルールが順番に適用されます。空のリストではダメージを軽減しません。`types` と `bypassed_by` には `REGISTRY_DAMAGE_TYPE` の `RegistrySet`、アイテムの消耗には `BlockingWear`、効果音には `SoundEvent` を使います。

`put_data` と `put_tag` はクライアントから見える名前空間付きの `custom_data` を保存します。残り回数や所有者の判定には使わないでください。非公開コンポーネントはサーバー内に留まり、他のサーバープラグインからも読み取れます。

`edit.bind_to(ctx, owner)` で個別のスタックをプレイヤーの UUID に紐付けます。`edit.bound_to(ctx)` で確認し、`edit.unbind(ctx)` で解除できます。編集したスタックを保存してください。UUID は `minecraft:custom_data` の `calcite:soulbound` に表示されます。未対応の古いサーバーでは通常のデータとして扱われます。

所有者はアイテムを移動したり装備したりできますが、捨てたりチェストに預けたりはできません。バインドしたブロックは設置できません。ボート、トロッコ、防具立て、絵画はバインドしていても設置でき、壊すと普通のアイテムになります。消滅の呪いがあっても死亡時に保持されます。中に入れたバンドルや箱にも制限がかかり、ホッパーでも移動できません。消費や耐久値の減少は防ぎません。管理者や書き込み権限のあるプラグインは交換や削除が可能です。

### ツールチップとモデルデータ {#tooltips-and-model-data}

この例ではツールチップのエンチャント表示を隠し、`strings` を `reward` だけのリストに置き換えます。アイテムの見た目を変えるには、リソースパック側でこの値を使う必要があります。`mark_reward` は別のスタックを返し、インベントリは変更しません。

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

`item.current_tooltip(ctx)` の戻り値で `.hides(name)` を呼ぶと、指定したコンポーネントが非表示の一覧にあるかを `hide_tooltip` の設定に関係なく確認できます。`enchantments` と `minecraft:enchantments` のように表記を変えても、同じコンポーネントを `hide` と `show` の両方には指定できません。

`hide_groups` と `show_groups` には `TooltipGroup` の値を指定します。名前と同じ編集で一緒に使えます。`TooltipGroup.Details` はアイテムの中身を表し、`potion_contents`、`banner_patterns`、`map_id`、`written_book_content` など 17 個のコンポーネントを含みます。`jukebox_playable`、`ominous_bottle_amplifier`、`suspicious_stew_effects` は含まれませんが、名前を指定すれば隠せます。ほかのグループはどれもコンポーネント 1 個で、`components()` で ID を取得できます。隠したグループのうち 1 行だけを再び表示するには、あとの編集でその名前を `show` に指定します。`hides_group(group)` と `hidden_groups()` は、全体が隠れているグループだけを数えます。

未知のコンポーネントを指定した場合や、同じものを隠しながら表示しようとした場合、アイテムは元のままです。アイテムが既定で隠しているものを表示すると、その変更はスタックに保存されます。`item.reset("tooltip_display")` で既定値に戻ります。隠した行が消えるのはツールチップからだけです。コンポーネントはクライアントに送られるので、秘密のデータは非公開コンポーネントに入れてください。

`item.current_model_data(ctx)` は実際に適用されるモデルデータを読み取ります。指定したリストだけが置き換わります。`[]` を渡すとそのチャンネルが空になり、ほかのチャンネルの値と順序は変わりません。新しい色は 24 ビット RGB で指定します。値が変わらなければ、コンポーネントが未指定、削除済み、継承のいずれであっても、その状態を保ちます。

### 名前、レア度、説明文 {#names-rarity-and-lore}

`calcite.item_names` は、プレイヤーに見える名前を返します。この例では、スタックの名前を角括弧で囲んで送ります。カーソルを合わせるとツールチップが表示されます。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` はカスタム名を返します。なければ署名済みの本の題名、それもなければアイテム自体の名前です。ポーション、効果付きの矢、プレイヤーの頭、`lodestone_tracker` を持つコンパス、染色した盾の名前は、スタックの内容によって変わります。プラグインのアイテムの名前は `item_name`、なければ ID から決まります。`base` がこれらのアイテムの場合、クライアントはスタックの内容から名前を決めるため、別の名前が表示されることがあります。

`styled()` はレア度の色を付け、カスタム名を斜体にします。`hover` はツールチップだけで、独自のテキストに使えます。プラグインのコンポーネントと無効なエンチャントは、アイテムの中にあるスタックのものも含めて除かれます。`custom_data` はアイテムと一緒にクライアントへ送られるものなので、そのまま残ります。

翻訳される名前は、各クライアントの言語で表示されます。`translation_key()` はアイテム自体の名前の翻訳キーを返します。ログなどで英語のテキストが必要なら、`ctx.text_plain(to_bytes(name.text()))` を呼びます。`components` と同じく、`ItemName.read` には API 1.142 が必要で、`on_load` では `wrong_phase` を返します。

`Rarity.read(ctx, item)` は保存されているレア度を返し、`Rarity.Epic.set(mut item)` で変更できます。`name.rarity` は名前の色と同じくエンチャントも考慮しますが、無効なエンチャントは考慮しません。

カスタム名と説明文は、テキスト側で指定しないかぎり斜体になります。`upright(ctx, text)` は `Text` を斜体にならないタグに変換します。`item.set("custom_name", tag)` や `item.lore_line` に使えます。`shown_lore(ctx, item)` は、ツールチップと同じ色と斜体の付いた説明文を返します。

### コンポスト、スポーンエッグ、革 {#composting-spawn-eggs-and-leather}

`calcite.item_info` は、ゲームがアイテムについて持っている情報を返します。次の例は、スタックがどのくらい堆肥になりやすいかを示します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` は、アイテムひとつが `level` 層のコンポスターに層を加える確率を 0 から 1 で返します。`none` はコンポスターがそのアイテムを受け取らないこと、0 は受け取っても層が増えないことを表します。`level` を省略すると、層がひとつあるコンポスターについて調べます。バニラでは、空のコンポスターには必ず最初の層ができるためです。7 層以上では確率は 0 です。

確率は、スタックの `compostable` コンポーネントと、読み込まれているデータパックに従います。`/reload` の後も同じです。データパックがスコアなど、コンポスター以外のものにも確率を依存させている場合、呼び出しは `unsupported` で失敗します。API 1.176 が必要です。任意のブロック状態を渡すには [`item_compost_chance`](api/inventory.md#item_compost_chance) を呼びます。

`spawn_egg(ctx, "minecraft:pig")` はモブのスポーンエッグの ID を返し、なければ `none` を返します。プラグインのエッグは、`brutes:brute` なら `brutes:brute_spawn_egg` のように ID で探します。既定でそのモブを出すエッグでなければなりません。`spawned_type(ctx, item)` は、スタックが何を出すかを読み取ります。

`shown_color(ctx, item)` は、染色されたアイテムの色を RGB で返します。染色していないバニラの革の防具では `LEATHER_COLOR`、それ以外の染色していないアイテムでは `none` です。

### プレイヤーごとの説明文 {#lore-per-viewer}

`player_item_lore(player, rows)` は、アイテムを変更せずに、1 人のプレイヤーにだけ別の説明文を表示します。SDK では、`put(ctx, key, lines)` で `ViewerLore` に内容を入れ、プレイヤーのリージョンから `send` で送ります。送るたびに、そのプラグインがそのプレイヤーに表示していたものがすべて置き換わり、空のものを送るとすべて消えます。プレイヤーが切断するか、プラグインがリロードされるまで有効です。

`key` は、`charm` のような、プラグインのカスタムアイテムのパスです。それ以外のスタックに説明文を付けるには、`viewer_key` でスタックにキーを付けます。このキーはほかのクライアントからも見えるので、表示にだけ使ってください。行のないキーは、アイテムの説明文を隠します。クリエイティブモードのプレイヤーには、保存済みの説明文が表示されます。

別の名前空間のキーは `denied`、キー 32 個、1 キーあたり 16 行、1 行あたり 256 バイト、合計 8192 バイトのいずれかを超えると `bad_argument` で失敗します。

### アイテムのテキスト表現 {#items-as-text}

`calcite.item_text` は、コマンドと同じ書き方でアイテムをテキストにします。設定ファイルに保存したり、管理者に内容を見せたりするときに使えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

テキストには完全な ID とスタック独自の変更が入り、個数とアイテムの既定値は入りません。`hover` とは違い、非公開のものも含めてプラグインのコンポーネントが入るので、見せてはいけないプレイヤーには表示しないでください。

`parse_item` は `iron_sword[damage=5,!tool]` のような `/give` と同じ書き方を読み取り、できあがったスタックを検証します。未知のアイテムには `not_found`、そのほかの読み取れないものには `bad_argument` を返します。テキストから同じスタックに戻せない場合、`format_item` は `unsupported` を返します。無効なエンチャントがある場合、データに NaN がある場合、変更が 64 KiB を超える場合です。

### 食べ物、飲み物、装備 {#food-drinks-and-equipment}

`calcite.consumables` では、アイテムを消費したときの動作を設定します。`tonic` は 0.5 秒で飲める飲み物を作ります。毒を治したあと、2 回に 1 回の割合で移動速度を上げ、10 秒のクールダウンを始めます。

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

`Consumable` のないアイテムは、食べることも飲むこともできません。`Food` は回復する満腹度を決めます。`can_always_eat` がない場合、空腹でないプレイヤーが使えるのはクリエイティブモードのときだけです。`effects` は使い終えたときに順番に実行されます。`Apply` は 1 回の抽選で、すべての効果を付けるか、まったく付けないかを決めます。ほかに `Remove`、`ClearAll`、`Teleport`、`PlaySound` があります。`sound` がなければ、使っても音は鳴りません。

`calcite.equipment` の `Equippable` は `equippable` コンポーネント全体を表します。スロット、効果音、`asset_id`、着用できる相手、ディスペンサーやハサミが使えるかどうかを設定できます。

`read` と `set` の使い方は `AttackRange` と同じです。よく使う項目だけなら `item.food`、`item.cooldown`、`item.equip` で手短に設定できます。カスタムアイテムの既定値にするには、`as_tag()` を `components` に入れます。`hidden_effect` を持つ効果は保持できないため、`Consumable.read` は `unsupported` を返します。そのようなスタックは `item.component` で読み取ってください。

### アイテムのアビリティ {#item-abilities}

`calcite.item_abilities` は、アイテムを使ったクリックを 1 つのアクションに変えます。アビリティのきっかけになるイベントを `@on` で購読します：`"player_use_item"`（右クリック）、`"player_interact_block"`、`"player_interact_entity"`、`"player_swing"` です。`ability_input(ctx, e)` はイベントを読み取り、手が空の場合や、ほかのハンドラーがすでに処理したクリックの場合は `none` を返します。`claim(ctx, rule)` はアイテム、手、スニークを確かめ、スロットをもう一度調べてから、クリックを処理済みにします。そのため、何かをする前に呼び出してください。

`player_interact_block` では `calcite.item_abilities` の `BlockClick.read(e)` でクリックを読み取ります。`set_block(ctx, false)` を呼ぶとブロックの操作を飛ばし、樽に接する位置にブロックを置くなど、アイテムの使用を試みます。`set_item(ctx, false)` を呼ぶと、樽を開くなどのメインハンドの通常操作は残しつつ、ブロックへのアイテムの受け渡しと設置を防ぎます。

アイテムを無効にした場合、元のスタックで通常 `TRY_WITH_EMPTY_HAND` が返るときだけ、ブロックのメインハンドの既定動作に進みます。花が入った植木鉢を別の花でクリックしてもそのままです。オフハンドにグロウストーンを持っていれば、棒でチャージ済みのリスポーンアンカーをクリックしても爆発しません。ケーキにろうそくを置ける場合は、設置も食べる動作も行いません。

ブロックを無効にしてもライブインスタンスはクリックを受け取り、独自のメニューを開けます。古いサーバーで `BlockClick.read` は省略された各設定を `true` として扱います。

両方の初期値は手ごとに `true` で、後続のハンドラーが個別に変更できます。スニーク、権限、クールダウンは通常どおり判定します。キャンセルすると両方の操作が止まります。別の `player_use_item` リクエストは個別に判定します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- `cooldown_ticks`（0 から 72000）は、アイテムにバニラのクールダウンを表示します。使えるのは `"player_use_item"` だけです。腕振りを取得してもアニメーションは残ります。他のプレイヤーから隠すには `Event.cancel` を使います。攻撃は別に処理されます。
- クールダウンの開始と同時に残りの使用回数を 1 回減らすには、`player_use_item` で `claim` に渡す `Ability` の `after_use: some(try item.build(ctx))` を指定します。この時点では変更の予約だけです。イベントが終わるまでスロットは変更しないでください。手を空にするには `after_use: some([])` を指定します。アイテムを残すにはこの引数を省略します。
- ブロックへのクリックでは、使用のイベントも送られることがあります。プレイヤーごとに `AbilityGate` を持たせると、1 つのアビリティの実行は 1 ティックに 1 回までになります。
- 判定にはアイテムの ID か非公開コンポーネントを使い、名前や説明文は使わないでください。名前や説明文はプレイヤーが真似できます。

残りの処理には、ほかのモジュールが使えます：

| モジュール | 用途 |
| --- | --- |
| `calcite.item_cooldowns` | プラグインが管理するクールダウンとチャージ。`group` により、複数のアイテムやトリガーで共有できます。`Cooldowns.claim(tick, rule)` はチャージを 1 つ消費し、チャージがあったかどうかを返します。`read` は残りの数を返します。プレイヤーごとに 1 つの表を持ち、それぞれ 64 グループまでです。保存されず、クライアントにも表示されません。 |
| `calcite.item_triggers` | `first_trigger(ctx, e, rules)` は、アイテム、手、ブロック、ワールド、パーミッションなどを基に、イベントに一致する最初のルールのインデックスを返します。何かを実行することはありません。 |
| `calcite.item_instances` | 一点物のアイテム。それぞれが、非公開コンポーネントと保存されるレコードにシリアル番号とリビジョンを持ち、古いリビジョンのコピーは拒否されます。グローバルインスタンスからのみ呼び出してください。アイテムを安全に渡す方法は、モジュールの冒頭のコメントで説明しています。 |
| `calcite.item_models` | ビルドツール向け：リソースパックのアイテム定義、モデル、テクスチャ、装備のファイルを作ります（`ModelPack`）。これらはパッケージ化する前にプラグインのフォルダーに入れます。 |

### パックを作る前に画像を確認する {#check-image-files-before-packing}

`TextureAsset.new` は ID と PNG を対応付けます。`identifier()` は ID、`texture_path()` はリソースキー、`file()` はプラグインのルートからの相対パスを返します。`TextureAsset.from_file` は通常のパスから ID を推定します。第 2 引数で指定するキーはクライアントが画像を探す場所を表し、参照先は変更できません。

パスを指定する場合は `smith:textures/entity/ash.png` のように `textures/` 配下の PNG を指定します。動物のスキンや着用中の装備のアニメーションには `none` を渡します。アニメーションのメタデータは、ブロックやアイテムのテクスチャなど、アトラス内のスプライトに適用されます。

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` は成体の画像から順に重複を除いて列挙します。`EquipmentLayers.textures()` は描画順を保ちます。同じ ID でも部位によってファイルが異なることがあります。`missing_textures` はこの名前空間で不足するファイルを 1 回ずつ列挙します。`include_external` を `true` にすると他の名前空間も含めます。確認できるのはこのビルドに追加したファイルだけです。

### 装備セットとステータス {#equipment-sets-and-stats}

`calcite.equipment` は、`"player_equipment_changed"` のハンドラーでプレイヤーが身に着けているものを読み取ります。`set_count(e, pieces)` はセットの装備をいくつ身に着けているかを数え、`Bonuses` は最大 8 個の効果を集めて [`player_equipment_effects`](players.md#gear-bonuses) で送ります。`calcite.item_stats` は、クリティカル率のようなプラグイン独自の数値を、プレイヤーが身に着けているものについて合計します。その数値が何をするかはプラグインが決めます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### 花火の星とロケット花火 {#firework-stars-and-rockets}

`copy_star` は花火の星の効果をロケット花火の効果リストの末尾に追加します。どちらのスロットも変更しません。いずれかのコンポーネントが存在しないか、無効にされている場合は `none` を返します。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

花火の星は `FireworkExplosion` と `FireworkShape` で作ります。`colors` と `fade_colors` は符号付き整数の値、重複、順序を保持します。`has_trail` と `has_twinkle` は個別に設定できます。ロケット花火には最大 256 個の効果を設定できます。`flight_duration` の設定範囲は 0 から 255 です。通常のロケット花火は 1 を継承します。空の `Fireworks` コンポーネントでは 0 になります。

## コンテナのスロットを保存する {#saving-container-slots}

1 つのブロックエンティティの `Items` リストを `ItemSlots.read_items` に渡します。コーデックはスロット番号の数値を整数に変換します。`Slot` を省略すると 0 になります。下位 8 ビットだけを使うため、`-1b` はスロット 255 を表します。`minecraft:container` を `ItemSlots.read_container` で読み取るには、数値の `slot` と入れ子の `item` が必要です。末尾の空きスロットを残すには、毎回容量（0～256）を指定します。どちらも不正な行、スロットの重複、範囲外の番号を拒否します。リスト全体がアイテム NBT の 2 MiB 制限に収まる必要があります。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

`ItemSlots.empty(size)` か保存済みのリストから始めます。`get(slot)` はコピーまたは `none` を返します。どちらの方法でも、保存済みの数量が 1～99 個なら、そのアイテムの現在のスタック上限を超えていてもそのまま読み取ります。書き込む前に `build(ctx)` でスタックを検証してください。`set(ctx, slot, stack)` は置き換える前にスタックを検証します。空にするには `none` を渡します。`items(ctx)` と `container(ctx)` は各スタックを検証してから、中身のあるスロットだけを番号順に出力します。インベントリには書き込みません。

`edit.with_type(ctx, "iron_pickaxe")` は個数、明示した値、削除指定を保った検証済みのコピーを作ります。他のコンポーネントは新しい種類の既定値を継承します。個数が新しい上限を超えて失敗しても、元のスタックは変わりません。

### 自分のデータにアイテムを保存する {#items-in-your-own-data}

`calcite.item_records` は、スタックを保存レコードやファイル用のバイト列に変換し、元に戻します。`save_items(ctx, items)` は 256 スロットまで受け取り、空きスロットは `none` で表します。`load_items(ctx, bytes)` は、順序、長さ、空きスロットもそのままの同じリストを返します。1 つのスタックには `save_item` と `load_item` を使います。非公開のものを含むすべてのコンポーネント、コンテナの中身、1～99 個の数量を保持します。アイテムの上限を超える数量も残りますが、`build(ctx)` はそれを拒否するため、スロットに入れる前に分けてください。

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

どの呼び出しも、すべてのスタックを処理できなければ失敗するため、リストの一部だけが返ることはありません。スタックが無効な場合や、レコードが 2 MiB または 64 段の入れ子を超える場合、保存は `bad_argument` で失敗します。`data_write` が受け取るレコードは 1 MiB までです。読み込みは、バイト列が 1 つの NBT タグでなければ `bad_layout`、見つからないプラグインのものなど、未登録のアイテムがあれば `not_found`、レコードにそのほかの問題があれば `bad_argument` で失敗します。読み込みに失敗したときは、レコードを残しておいてください。ワールドのレジストリが揃う前（`on_load` の中など）は、保存も読み込みも `wrong_phase` で失敗します。

レコードには保存したゲームのバージョンが記録され、別のバージョンで読み込むと `unsupported` で失敗します。アップデート後にそれでも試すには、`any_version: true` を渡します。変換は行われないため、形式が変わったスタックは失敗したり、異なる内容になったりすることがあります。新しいバージョンの SDK で追加されたフィールドを含むレコードは、常に `unsupported` で失敗します。レコードを置き換える前に結果を確認してください。

## SDK を使わずにスタックを作る {#building-stacks-without-the-sdk}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `item_make(item, count, components)` | アイテムのレジストリエントリ `item` から、個数 `count` のスタックを `components` 付きで作ります。`components` はデータコンポーネントのパッチの複合タグで、スタックの `components` と同じ形です。ID の前の `!` はそのコンポーネントを取り除きます。パッチがなければ空のバイト列を渡します。スタックを `inventory_set` が受け取る NBT で返します。スタックはバニラがコマンドのアイテム引数から作るスタックと同じように検証されます：各コンポーネントをコーデックで、個数を 1 からアイテムの最大スタック数までで。 | アイテムでないエントリは `bad_handle`。空気、1 から最大スタック数の外の個数、存在しないコンポーネントの種類、コーデックが受け付けない値、送信だけで保存されないプラグインのコンポーネント、`"calcite:item"` を設定する `custom_data`、NBT で 2 MiB を超えるスタック、複合タグでない `components` は `bad_argument`。`components` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前（`on_load` の中など）は `wrong_phase`。 |
| `item_component(stack, component)` | コンポーネントの種類のレジストリエントリから、スタックのデータコンポーネントの 1 つを NBT で返します。スタック自身の値、なければアイテムの既定値です。どちらにもない場合と空のスタックでは空のバイト列。 | コンポーネントの種類でないエントリは `bad_handle`。スタックとして読めないスタックは `bad_argument`。`stack` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前は `wrong_phase`。 |
| `item_potion(stack)` | スタックのポーションの内容、適用前の基本効果と表示色を読み取ります。効果は付与しません。 保存された `contents`、リスト `base_effects`、32 ビット整数 `color` を含む NBT コンパウンド。コンポーネントがない場合やスタックが空の場合は 0 バイトです。 | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | 材料を 1 個使うと通常クラフト欄に残るアイテムを返します。残るのは 1 個で、コンポーネントは既定のままです。 | 何も残らない場合や残るアイテムが利用できない場合は `not_found`、エントリが無効、廃止済み、または別のレジストリに属する場合は `bad_handle`、ロード中やアイテムレジストリの準備が整う前は `wrong_phase`。 |

水入りバケツを使うと空のバケツが残ります。カスタムアイテムの場合は、登録前に `ItemType.crafting_remainder` に `some(String("minecraft:bowl"))` などの値を設定します。本の複製のように、何が残るかをレシピ側で決める場合もあります。`minecraft:use_remainder` コンポーネントはアイテムを使用したときに適用されます。
| `item_parse(text)` | `minecraft:stick[max_stack_size=5]` のようにコマンドと同じ書き方のアイテムを読み、NBT コンパウンドで返します。`item` は 1 個のスタック、`read` はテキストのうちアイテムが占める UTF-16 単位の数です。アイテムより後ろは読みません。アイテムでないテキストでは `error` だけがあり、何が間違っているかを英語で示します。 | 長すぎるテキストは `bad_argument`。ワールドのレジストリが揃う前は `wrong_phase`。 |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

ポーションや効果付きの矢を編集するときは基本効果を分けておきます。カスタム効果のリストに加えると二重に適用されます。`effects()` は持続時間を調整する前の両方の効果を順番に返します。

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## 現在のメニュー {#the-current-menu}

インベントリを参照できるリージョンまたはサーバーの呼び出しでは、`current_menu` で確定済みの上部スロット `slots` とカーソルのスタック `carried` を読み取れます。空きスロットの位置も保たれます。コンテナを開いていない場合、`inventory` の 0 はクラフト結果、1 から 4 は材料です。`item` で独立したコピーを編集できます。保留中の変更は確定後に反映されます。SDK はスナップショットごとに `player_menu_view` を一度だけ呼び出します。

`menu` にはメニュー ID が入ります。騎乗できる動物のインベントリでは `mount`、プレイヤー自身のクラフト欄では `inventory` です。自動作業台の `slots` は 9 個の入力欄のみで、出力欄は含みません。

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` は石切台のレシピや機織り機の模様をボタン順に並べます。該当する行がなければ `choice` は `none` を返します。取引では `hint` が要求した行、`active` が支払いに合う取引で、該当しなければ -1 です。`Furnace` は残りの燃焼時間と経過した調理時間、`Brewing` は残り時間と燃料を示します。割合を求める前に合計値を確認してください。

`MenuDetails.Plain` には追加情報がありません。エンチャントテーブルや金床のコスト、書見台のページ、ビーコンの設定、自動作業台の無効なスロットも取得できません。今後のバージョンで種類が増える場合があります。`Brewing` は `ticks_left`、`total_ticks`、`fuel`、`total_fuel` を返します。取引は応答が 1 MiB に収まる範囲で最大 4096 件です。取引プロバイダーのコスト、使用回数、経験値に関する厳しい制限はここでは適用されません。

クライアントは `window` を再利用し、`state` は一周します。`same_opening` は同じサーバー起動中に使います。メニューが入れ替わると `refresh` は `conflict` で失敗します。`Tracked` のビュー ID と編集リビジョンを取得できるのは所有元のプラグインインスタンスだけです。未追跡の画面とライブインスタンスの画面は対象外です。

`wrong_phase` が返ったら、後のリージョン呼び出しで再度試してください。モブのターン中、クリックやレシピの処理中、またはメニューに必要なエンティティを参照できない場合に発生します。サービス、プロバイダー、`mob_ai` の呼び出しでは、自分で所有する画面でも追跡中の画面は読み取れません。開いているコンテナに `LootTable` が追加されると `conflict` が返ります。

## 仮想コンテナ {#virtual-containers}

プラグインは、ボタンのメニューなどのために、背後にブロックのないコンテナ画面を開けます。中のアイテムは表示されるだけです：プラグインがアイテムの移動を許可しない限り、クリックしてもメニューやプレイヤーのインベントリのものは動かず、画面を閉じるとカーソルは元に戻ります。これらの呼び出しには `virtual` と、呼び出し元のリージョンにいるプレイヤーが必要です。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | 呼び出しが成功した後に画面を開き、そのインベントリを返します。中身は同じ呼び出しの中で `inventory_set` を使って入れます。`menu` は `minecraft:generic_9x1` から `minecraft:generic_9x6`（9 から 54 スロット）、`minecraft:anvil`（3）、`minecraft:hopper`（5）のいずれかです。`title` はテキストコンポーネントです。 | ほかのメニューは `unsupported`。メニューでないものは `bad_handle`。`"container_open"`、`"container_closing"`、`"container_close"` のハンドラーの中では `denied`。タイトルについては `bad_layout` か `bad_argument`。 |
| `inventory_track_virtual(inventory, key)` | 同じ呼び出しの中で、この画面についての `"virtual_menu"` イベントを要求し、そのビュー番号を返します。`key` は、プラグインが自分のメニューを区別するために決める数値です。 | 負の `key` は `bad_argument`。すでに追跡しているときは `conflict`。ほかのプラグインの画面は `denied`。 |
| `inventory_set_virtual_interactive(inventory, put, take)` | 同じ呼び出しの中で、画面の追跡を始めた後に、プレイヤーがアイテムを入れられるスロットと取り出せるスロットを決めます。`put` と `take` にはスロットごとに 1 ビットがあり、最下位がスロット 0 です。 | 追跡していないときは `conflict`。金床は `unsupported`。最後のスロットより先のビットは `bad_argument`。ほかのプラグインの画面と、すでに開いている画面は `denied`。 |
| `inventory_edit_virtual(player, view)` | 開いている画面のスロットのコピー。`inventory_set` で変更します。変更は、呼び出しが成功した後にすべて同時に反映されます。 | その画面がもう開いていなければ `stale_handle`。ほかのプラグインの画面は `denied`。編集か閉じる操作が待機中のときは `conflict`。 |
| `inventory_set_virtual_title(inventory, title)` | その編集を使って、画面を閉じずにタイトルを変更します。 | 金床とホッパーは `unsupported`。編集でないインベントリは `denied`。 |
| `inventory_close_virtual(player, view)` | その画面がまだ開いていれば閉じます。 | `inventory_edit_virtual` と同じ。 |

編集への書き込みが 1 つでも失敗すると、編集全体が破棄されます。API 1.174 以降を宣言するプラグインでは、その後 `inventory_size` と `inventory_get` がその編集に `conflict` を返します。ページのあるメニューでは、スロットとタイトルを同じ編集で変更してください。

`"virtual_menu"` は、画面が開いたとき、プレイヤーがクリックしたとき、画面が閉じたときを知らせます。次の `/menu` は、中央にエメラルドのある 1 行の画面を開き、エメラルドをクリックするとメニューが閉じます：

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

このプラグインは `commands`、`events`、`persistence`、`virtual`、`world_write` を要求します。フェーズの詳細と、`"inventory_click"` で先にクリックを止める方法は、[イベント](events.md#blocks-items-and-inventories)で説明しています。1 回目のクリックの結果がクライアントに届く前に送られた 2 回目のクリックは、プラグインに渡されません：サーバーは代わりに画面を再送します。 取り出し専用の予約済みメニューでは、同じティックで受信した連続の Shift クリックも、まだ変更されていない別々のスロットが対象なら処理できます。`reserved_loot_deposits = true` を設定すると、預け入れもできる予約済みメニューでの取り出しにもこの例外が適用されます。預け入れには適用されません。クリックごとに承認が必要です。

このような画面にプレイヤーがアイテムを入れられるようにするには、`inventory_track_virtual` の後に `inventory_set_virtual_interactive` を呼び出します。チェストの上 2 行なら `put` も `take` も `(1u64 << 18) - 1` で、ほかのスロットはボタンのままです。アイテムはチェストと同じように動き、クリックのたびに、その結果のスロットとともに `"virtual_menu"` が届きます。これらのスロットのアイテムはプラグインのものなので、クリックのたびに保存してください。画面を閉じたときプレイヤーに戻るのはカーソル上のものだけで、`closed` にはもう一度スロットの内容が入ります。

## アイテムを消費して報酬を渡す {#spending-items-and-giving-rewards}

`world_write` があれば、送信者のリージョンコマンドでインベントリのスロット変更と報酬の付与をまとめて行えます。報酬だけなら `replace` を使わずに `reward` を呼びます。`player_use_item` では、最初に `handled` を true にしたハンドラーだけが取引を予約できます。取引では使用したスロットの内容を変更する必要があります。`handled` を設定するだけなら、アイテムは手元に残ります。

この例には `events` と `world_write` が必要です。スニークしながらアメジストの欠片を使うと、欠片 1 個をリンゴ 1 個と交換できます。空きがないのは通常起こり得ることです。ハンドラーが `denied` を返すとプラグインの障害として数えられるため、使用をキャンセルしてプレイヤーに知らせます。キャンセルするとクールダウンも始まりません。

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` は個数と非公開コンポーネントを含むスタック全体を比較します。空のバイト列は空のスロットを表します。各スロットは 1 回だけ指定してください。リクエストの 262144 バイトの上限には `before` と `after` の両方が含まれるため、大きなスタック 1 個だけでも上限を超えることがあります。クリエイティブモードでも、報酬は置換後にスロット 0～35 に入ります。

呼び出しが成功しても、取引はまだ予約段階です。その後のコマンドの失敗、使用のキャンセル、プレイヤーのインベントリへの別の書き込みによって、通知なく破棄されることがあります。テレポートだけで破棄されることはありません。使用が成功すると元のアイテムにクールダウンがかかります。

`player_item_sequence(player)` に 1 を足した番号から始めます。プラグインとプレイヤーの組み合わせごとに未確定のリクエストは 1 件だけにしてください。後の呼び出しで番号を確認し、同じリクエストを再試行するときは同じ番号を使います。サーバーは取引記録をインベントリと一緒に保存します。保存前のクラッシュやバックアップの復元で両方が元に戻ることがあります。バニラは保存時に取引記録を破棄します。プラグインのデータ、コマンド、外部決済は別扱いです。

### プレイヤーの装備 {#player-equipment}

`PlayerEquipment.read` は選択中のホットバーのスロット、オフハンド、防具の4スロットを読み取ります。1か所を変更するか、`ArmorContents` を `replace_armor` に渡します。省略した部位は空になります。`clear_armor` は両手のアイテムを残します。`clear_hands_and_armor` は6個のスタックをすべて削除します。他の所持品は変わりません。交換前にその部位に装備できるかを確認してください。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

同じコールバック内で `world_write` を使い、正の通し番号を指定して `stage` を呼びます。この例は本人が実行するコマンドで使います。アイテムの使用を引き受ける場合は、`handled` を true にし、`stage` を呼ぶ前に同じトランザクション内で使用した手のアイテムも変更します。例では空きスロット2か所を同時に埋めます。変更がなければ `false` を返します。受理されたら後の呼び出しで `player_item_sequence` を確認し、取引が確定したかを調べます。

### 一部だけ移す計画を立てる {#planning-a-partial-transfer}

同じプレイヤーの `inventory_get` の結果をそのまま `StoragePlan.of` に渡します。0 から 35 のスロットから使う順に重複なく選び、予約したスロットは除きます。次の例では 3 スロットだけにリンゴを 80 個入れようとします。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` は一致するスタックを先に埋めてから空きスロットを使います。アイテムの `max_stack_size` と任意のスロット上限（1 から 99、既定値 99）の小さい方が上限です。`remove` は指定した順に一致するアイテムを取り出します。どちらも見本の個数は無視し、指定した個数のうち移せた数を返します。非公開データ、入れ子のアイテムの個数、無効なエンチャントも一致する必要があります。`stack(slot)` で計画後の状態を読めます。

計画を立てても所持品は変わりません。変更がなければ `transaction()` は `none` を返します。変更があればリクエストを組み立て、同じプレイヤーについて `player_item_transaction` に渡します。変更のあるスロットだけがスナップショットと照合されます。各スナップショットの上限は 262144 バイトです。リクエスト全体にも前述の上限が適用されます。

### 取引の確認 {#checking-a-trade}

現在の計画を `stock` で調べます。条件に合うエメラルドが 5 個、2 個、5 個の 3 スタックなら、`slots` には選択順にスロット番号と個数が並びます。見本が 5 個なら、`exact` に入るのは 1 番目と 3 番目のスロット番号です。`units` は 12 です。

この取引ではエメラルド 7 個とリンゴ 1 個を支払います。`quote` は最大 36 件の支払いを順番に試してから、最大 36 件の報酬が入るか調べます。各組で数量を指定し、0 の項目は飛ばします。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` は支払い順に不足数を返し、報酬の確認を省きます。`StorageQuote.Overflow` は報酬順に入らない個数を返します。どちらも 0 を残します。`StorageQuote.Fits` には計画済みの変更も含まれ、差し引きで変更がなければ `none` になります。

見積もりは計画を変えず、アイテムや空き枠も確保しません。`build` でリクエストのサイズを確認します。同じプレイヤーに対して送信し、後で `player_item_sequence` を確認してください。スロットの中身が変わった場合や報酬が別の人に紐付いている場合は、取引が失敗することがあります。

### インベントリ全体を編集する {#editing-a-whole-inventory}

`calcite.storage_plan` の `InventoryEdit` は、1 つのインベントリの全スロットに対する変更を計画し、`apply` が同じ呼び出しの中で書き込みます。プレイヤーの 41 スロットには `of_player` を、その呼び出しで書き込めるほかのハンドルには `read` を使います。`"container_open"` のハンドルや仮想コンテナのハンドルなどです。`world_write` が必要ですが、コマンドやアイテムの使用は必要ありません。API 1.56 以降を宣言してください。それより古いバージョンでは無効なエンチャントがプラグインに見えず、編集で失われることがあります。追跡中のメニューを編集するには、API 1.174 以降を宣言してください。

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| メソッド | 動作 |
| --- | --- |
| `add(ctx, item, n)` | 一致するスタックに先に入れ、次に空きスロットに入れます。入った個数を返します。 |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | 一致するアイテムをスロット順に取り出します。取り出した個数を返します。防具とオフハンドも調べるのは `take_anywhere` だけです。 |
| `clear_type(id)`, `clear_exact(ctx, item)` | データに関係なくそのアイテムのスロットを空にするか、個数も含めてスタック全体が等しいスロットだけを空にします。 |
| `clear()`, `clear_storage()` | 全スロット、または収納スロットをすべて空にします。 |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | 1 つのスロット、全スロット、または収納スロットだけを置き換えます。リストが短ければ残りを空にし、長ければ `bad_argument` で失敗します。 |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | 計画した変更を含むインベントリを読み取ります。 |

収納スロットとは、プレイヤーの 0 から 35 のスロットと、ほかのインベントリの全スロットです。`add`、`take`、`clear_type`、`clear_exact`、`stock` は収納スロットだけを扱います。一致とスタックの規則は `StoragePlan` と同じです。アイテムの上限を超えるスタックは、そこから取り出すまでそのまま残ります。`of_player` は末尾の 5 スロットを装備用に確保します。`transaction()` が使えるのは `of_player` で作った計画だけです。`read` は既定ですべてのスロットを収納として扱います。開いたホッパーの 41 スロットも同様です。先頭の何スロットを収納とするかは `storage` で、`add` が作るスタックの上限は `maximum` で指定します。

`apply` は変更したスロットをすべて書き込むか、まったく書き込みません。読み取り後に同じ呼び出しでそのスロットが変更されていれば `conflict`、読み取り専用のインベントリには `denied`、そこに入れられない所有者付きアイテムには `bad_argument` で失敗します。以前の呼び出しの編集は `stale_handle` で失敗します。プレイヤーのインベントリへの書き込みを 1 つ受け付けたあとで、サーバーが次の書き込みを拒否した場合は、`apply` がパニックします。ハンドラーは停止し、その変更はすべて破棄され、プラグインの[障害](capabilities-and-budgets.md#faults)として数えられます。所有者付きアイテムは、その所有者のインベントリにだけ計画してください。受領記録が必要なら、代わりに `transaction()` を `player_item_transaction` に渡します。

追跡中のメニューへの書き込みに失敗すると、サーバーはその編集を破棄します。プラグインが API 1.174 以降を宣言していれば、そのハンドルに対して `inventory_size` と `inventory_get` は `conflict` を返します。それより古いプラグインは、破棄されたスタックをそのまま読み取ります。次の呼び出しで新たに編集を始めてください。

`"container_open"` の中でプレイヤーとコンテナの間でアイテムを移さないでください。コンテナが開かなければその変更は破棄されますが、プレイヤーの変更は残ります。画面が先に閉じた仮想コンテナでも同じです。誰も開こうとしていないコンテナには [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container) を使います。スロットごとに確認して設定するため、変更の一部だけが反映されることがあります。

## コマンドでアイテムを投げる {#dropping-items-from-a-command}

`world_write` があれば、通常のプレイヤーコマンドで実行者本人に限り一度だけドロップを予約できます。`drop_selected` は `player_drop_slot` を使い、ホットバーで選択中のスロット（0 から 8）からアイテムを投げます。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

ほかのスロットには `drop_slot` または `drop_equipment` を使います。9 から 35 はインベントリの残り、36 から 39 は順に足、脚、胴、頭、40 はオフハンドです。`drop_stack` は `player_drop_stack` を使い、インベントリから何も取り出さずにプラグインが渡したスタックを投げます。プレイヤーに紐付いたアイテムや、それが入った箱は投げられません。

呼び出しが成功しても、予約が済んだだけです。コマンドが失敗した場合、失敗を示す応答を返した場合、または不明なコマンドだった場合、予約は破棄されます。`item_drop` と `entity_spawn` の両方で許可される必要があります。どちらかが拒否したり、取り出し元のスロットが変わったりすると、アイテムは取り出されません。呼び出しの後に実行者が移動したり、ワールド、ゲームモード、選択中のスロットを変えたり、メニューを開閉したりした場合も、同じコマンドによる変更を含めて同様です。ドロップが拒否されると、実行者にはコマンドの失敗だけが表示され、コマンドの返信は表示されませんが、ほかの変更はそのまま残ります。投げる個数を編集しても、変わるのはワールドに出現する個数だけです。

リージョンで `player_drop_result` を購読するには `events` と `world_write` が必要です。`DropResult.read(e)` で `.reason`、`.slot`、`.removed`、`.emitted`、`.entity` を確認します。理由は `Dropped`、`Denied`、`Changed` のいずれかです。`item_drop` のハンドラーが `spawns` を false にした場合は `Other("vanished")` で、スタックはインベントリから消え、アイテムは出現しません。結果との照合には `request` に正の数を指定します。プラグインの再読み込みやプレイヤーのセッション終了で結果が届かないことがあります。イベントの実行予算を使い切ると、サーバーが結果通知を省略することもあります。同じ番号で再試行すると、アイテムを二度投げるおそれがあります。

## 何にでも開けるメニュー {#menus-over-anything}

[サーバースコープ](calling-the-host.md)の呼び出しでは、スロットを持つものなら何の上にでもメニューを開けます。プレイヤーのインベントリやエンダーチェスト、ワールドのチェスト、プラグインが作ったスロットなどです。普通のメニューなので、クリックするとアイテムが動き、同じものを開いたプレイヤーは中身を共有し、`"container_open"` のハンドラーで止められます。`/bin` は、だれでも物を入れられるチェストを開きます。

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

このプラグインは `commands`、`world_write`、`whole_world` を要求します。 中身は、最後のプレイヤーが閉じると消えます。残しておくプラグインのために、`"container_close"` にはスロットが入っています。

| 呼び出し | 内容 |
| --- | --- |
| `menu_open`、`menu_close` | 呼び出しが終わるとメニューを開きます。また、プレイヤーが開いているものを閉じます。金床や作業台のようにそれだけで動くメニューには、開く対象は要りません。商人のメニューには `offers` を渡します。 |
| `menu_leave` | クライアントに知らせずにメニューを閉じます。次のメニューが開くまで表示されたままで、マウスポインターの位置も変わりません。 |
| `menu_info` | プレイヤーが開いているメニュー。 |
| `menu_set_title`、`menu_refresh` | タイトルを変えます。また、中身をすべてプレイヤーに送り直します。 |
| `menu_property`、`menu_set_property` | 金床のコストなど、メニューが表示する数値。 |
| `menu_set_offers` | プラグインが開いた商人のメニューで売るもの。 |
| `inventory_find`、`inventory_read` | インベントリを持つものすべてのインベントリと、その全スロットを1回で読む呼び出し。同じ呼び出しで置いたコンテナーにもアイテムを入れられます。 |
| `container_revision` | プラグインのコンテナが前に見たときから変わったかどうか。 |
| `player_select_slot` | プレイヤーにホットバーの別のスロットを持たせます。 |
| `player_cooldown`、`player_set_cooldown` | プレイヤーがアイテムをまた使えるようになるまでの時間。 |
| `item_upgrade` | 古いバージョンのゲームが保存したアイテムを、このバージョンの形にしたもの。 |
| `item_to_packet`、`item_from_packet` | クライアントへのパケットの中での形のアイテム。自分でパケットを読み書きするプラグインのためのもの。 |
| `tag_entries` | すべての原木など、タグの中身。 |

次のイベントは、メニューやアイテムに何かが起こる前に届き、ハンドラーで止めたり変えたりできます。

| イベント | いつ |
| --- | --- |
| `"menu_drag"`、`"creative_slot"`、`"trade_select"` | プレイヤーがスロットの上をドラッグするとき、クリエイティブモードでスロットにアイテムを置くとき、商人の取引を選ぶとき。 |
| `"menu_result"` | クラフトのマス、金床、砥石、鍛冶台が何かを作ったとき。 |
| `"container_closing"` | メニューが中身をすべて残したまま閉じる直前。ハンドラーが取り出したものはプラグインのものになる。 |
| `"inventory_close"`、`"swap_hands"` | プレイヤーが自分のインベントリを閉じるとき、両手の持ち物を入れ替えるとき。 |
| `"item_damage"`、`"item_break"`、`"item_mend"` | アイテムが傷むとき、壊れるとき、経験値で修理されるとき。 |
| `"item_move"`、`"hopper_pickup"` | ホッパー、ドロッパー、クラフターがアイテムを動かすとき、ホッパーが地面から拾うとき。 |
| `"furnace_burn"`、`"furnace_start"`、`"furnace_smelt"`、`"furnace_extract"` | かまどが燃料に火をつけるとき、アイテムを焼き始めるとき、焼き終わるとき、プレイヤーができたものを取るとき。 |
| `"brew_fuel"` | 醸造台がブレイズパウダーを使うとき。 |
| `"enchant_offers"`、`"enchant_item"` | エンチャントテーブルが選択肢を示すとき、プレイヤーがその1つを選ぶとき。 |

## サーバーの動作中のレシピ {#recipes-while-the-server-runs}

[レジストリ](registries.md)では、プラグインの読み込み時にレシピを追加します。サーバースコープの呼び出しなら後からも変えられ、各プレイヤーのレシピブックにも反映されます。変更は、サーバーが止まるかデータパックが再読み込みされるまで続きます。

| 呼び出し | 内容 |
| --- | --- |
| `recipe_add`、`recipe_remove` | データパックと同じ形で書いたレシピを追加します。また、どのレシピでも取り除けます。 |
| `recipe_reset` | データパックのレシピに戻します。 |
| `brew_mix_add`、`brew_mix_remove`、`brew_mix_reset` | 醸造台の調合を追加する、1つを取り除く、またはすべて取り除きます。調合は`brew_mix`イベントでスタックごとにプラグインへ尋ねることもできます。 |
| `recipe_names`、`recipe_read` | すべてのレシピのIDと、そのうちの1つ。 |
| `recipe_match` | 並べたアイテムからできるもの。 |
| `recipe_book_read`、`recipe_book_change` | プレイヤーが知っているレシピ。 |

## キットをまとめて渡す {#giving-a-whole-kit}

`player_grant_items(player, sequence, items)` は、プレイヤーに複数のスタックを渡します。全部が入りきらない場合は、何も渡しません。プレイヤーが自分のリージョンで実行したコマンドの中でのみ動作し（それ以外では `denied`）、`world_write` が必要です。

- `items` は 1 から 36 個のスタックの NBT リストで、最大 262,144 バイトです。ホットバーとその上の 27 スロットに入り、地面には何も落ちません。入りきらないときは、クリエイティブでも `denied` で失敗します。
- `sequence` は、`player_grant_sequence(player)` が返す番号（0 から始まります）に 1 を足したものです。ほかの番号は `conflict` で失敗するので、コマンドを再試行してもキットが 2 回渡されることはありません。すでにインベントリを変更した呼び出しの中での付与も `conflict` で失敗します。
- アイテムはコマンドが成功した後に届きます。届くのは、プレイヤーのインベントリ、場所、選択中のスロットが元のままの場合だけです。そのため、キットを受け取り済みとして記録する前に、後のコマンドで番号が増えたことを確かめてください。
- 番号はプラグインごと、プレイヤーごとのもので、プレイヤーが再接続するかサーバーが再起動すると最初に戻ります。

リファレンス（英語）：[インベントリ](../../../../../docs/plugins/api/inventory.md)。
