---
title: インベントリ
description: プレイヤーのインベントリの読み取りと変更、アイテムスタックの作成、ブロックのないコンテナを開く方法。
---

# インベントリ

プラグインは `player_inventory` でプレイヤーのインベントリを取得し、1 スロットずつ読み書きします。アイテムスタックは、バニラが保存する形式と同じ NBT で ABI を受け渡されます：`id`、`count`、省略可能な `components` を持つコンパウンドです。空のスロットは空のバイト列です。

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

## プレイヤーのインベントリ {#player-inventories}

プレイヤーのインベントリには 41 個のスロットがあります：0 から 8 がホットバー、9 から 35 がそれ以外、36 から 39 が足、脚、胴、頭、40 がオフハンドです。`player_inventory` から得たハンドルは、その呼び出しの終わりまで有効です。書き込みはキューに入り、ハンドラーが戻ったときに順番に適用され、同じ呼び出し内の後続の読み取りにはすでに反映されています。

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `player_inventory(player)` | プレイヤーのインベントリ。 | `out_of_region`、`stale_handle`。 |
| `inventory_size(inventory)` | スロット数（41）。 | ほかの呼び出しのハンドル、または退出したプレイヤーのハンドルは `stale_handle`。`out_of_region`。 |
| `inventory_get(inventory, slot)` | スロットのスタックの NBT。空のスロットでは空のバイト列。 | 40 を超えるスロットは `bad_argument`。`stale_handle`、`out_of_region`。 |
| `inventory_set(inventory, slot, item)` | スロットにスタックを入れます。空のバイト列ではスロットを空にします。`world_write` が必要です。 | 40 を超えるスロット、文字列の `id` がないスタック、コーデックに合わないコンポーネントは `bad_argument`。`item` が NBT でなければ `bad_layout`。`stale_handle`、`out_of_region`。 |

## カスタムアイテム

読み込み時に `registries` 権限で型を登録します。ネイティブ版と Wasm 版のプラグインで同じ SDK を使えます。サーバーは `smith:charm` として保存します。リソースパックのモデルがない場合、バニラクライアントにはエメラルドとして表示されます。サーバーだけが配布するアイテムには `creative: false` を指定します。

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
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
```

`player_item_lore` はプレイヤーごとにプラグインの説明文を置き換えます。`ViewerLore.put` にローカルパスを指定し、プレイヤーのリージョンで `send` を使って表全体を送ります。変更時に再送し、空の表で解除します。既定のキーは登録済み ID です。`viewer_key` は任意のスタックの `custom_data` に表示専用の `calcite:lore` を設定します。クリエイティブでは保存済みの説明が表示されます。切断またはプラグインの再読み込みで表を破棄します。

同じリージョンコールバックの中で `inventory_get` から現在のスロットの内容を取得し、`spend` に渡します。`some` が返ったときだけ `inventory_set` を呼びます。`build` はインベントリを変更せずにスタック全体を検証します。前の呼び出しで得た値を書き戻さないでください。

`change` は変更内容、`component` は実際の値を返します。`unset` は既定値を無効化し、`reset` は既定値に戻し、`copy_component` は解決済みの値を一つコピーします。`set` にはコーデックが受け付ける永続コンポーネントを指定できます。`Tool` のルールは速度とドロップを個別に順番に判定します。`modifier` は属性と ID の組を一つ置き換え、`on_consume` は効果を追加します。

`put_data` と `put_tag` はクライアントから見える名前空間付きの `custom_data` を保存します。残り回数や所有者の判定には使わないでください。非公開コンポーネントはサーバー内に留まり、他のサーバープラグインからも読み取れます。

## アイテムとコンテナ {#items-and-containers}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `item_make(item, count, components)` | アイテムのレジストリエントリ `item` から、個数 `count` のスタックを `components` 付きで作ります。`components` はデータコンポーネントのパッチの複合タグで、スタックの `components` と同じ形です。ID の前の `!` はそのコンポーネントを取り除きます。パッチがなければ空のバイト列を渡します。スタックを `inventory_set` が受け取る NBT で返します。スタックはバニラがコマンドのアイテム引数から作るスタックと同じように検証されます：各コンポーネントをコーデックで、個数を 1 からアイテムの最大スタック数までで。 | アイテムでないエントリは `bad_handle`。空気、1 から最大スタック数の外の個数、存在しないコンポーネントの種類、コーデックが受け付けない値、送信だけで保存されないプラグインのコンポーネント、`"calcite:item"` を設定する `custom_data`、NBT で 2 MiB を超えるスタック、複合タグでない `components` は `bad_argument`。`components` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前（`on_load` の中など）は `wrong_phase`。 |
| `item_component(stack, component)` | コンポーネントの種類のレジストリエントリから、スタックのデータコンポーネントの 1 つを NBT で返します。スタック自身の値、なければアイテムの既定値です。どちらにもない場合と空のスタックでは空のバイト列。 | コンポーネントの種類でないエントリは `bad_handle`。スタックとして読めないスタックは `bad_argument`。`stack` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前は `wrong_phase`。 |
| `inventory_open_virtual(player, menu, title)` | 背後にブロックのないコンテナ画面を開き、そのインベントリを返します。`virtual` の機能と権限が必要です。 | `unsupported`, `bad_handle`, `bad_layout`, `bad_argument`, `denied`. |

チェスト（`minecraft:generic_9x1` から `minecraft:generic_9x6`）、`minecraft:anvil`、`minecraft:hopper` を開けます。返されたハンドルで、開く呼び出し中にスロットを設定できます。`inventory_click` は読み取り専用のスナップショットを渡します。クリックしてもメニューやプレイヤーのアイテムは移動せず、閉じるとカーソルが復元されます。

仮想メニューでは、ウィンドウとメニューの状態が現在のものと一致する場合にのみ `inventory_click` が発生します。2 回目のクリックが 1 回目のクリック前の状態で届くと、Calcite はハンドラーを再度呼び出さず、メニューの内容とカーソル上のアイテムを再送します。

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

## チェストを開き直さずにタイトルを変更する

追跡中の仮想チェストでページを切り替えるには、同じコールバック内で `inventory_edit_virtual` が返した編集ハンドルを `inventory_set_virtual_title` に渡します。スロットも同じハンドルで更新します。書き込みに失敗すると編集全体が破棄されます。

## キットをまとめて配布する

プレイヤーのリージョンでキットを配布するコマンドでは、`player_grant_sequence` を読み、次の番号を `player_grant_items` に渡します。全量が入らない場合は何も配布されません。後のコマンドで番号を再確認してから受け取り済みとして記録します。

リファレンス（英語）：[インベントリ](../../../../../docs/plugins/api/inventory.md)。
