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

## アイテムとコンテナ {#items-and-containers}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `item_make(item, count, components)` | アイテムのレジストリエントリ `item` から、個数 `count` のスタックを `components` 付きで作ります。`components` はデータコンポーネントのパッチの複合タグで、スタックの `components` と同じ形です。ID の前の `!` はそのコンポーネントを取り除きます。パッチがなければ空のバイト列を渡します。スタックを `inventory_set` が受け取る NBT で返します。スタックはバニラがコマンドのアイテム引数から作るスタックと同じように検証されます：各コンポーネントをコーデックで、個数を 1 からアイテムの最大スタック数までで。 | アイテムでないエントリは `bad_handle`。空気、1 から最大スタック数の外の個数、存在しないコンポーネントの種類、コーデックが受け付けない値、送信だけで保存されないプラグインのコンポーネント、`"calcite:item"` を設定する `custom_data`、NBT で 2 MiB を超えるスタック、複合タグでない `components` は `bad_argument`。`components` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前（`on_load` の中など）は `wrong_phase`。 |
| `item_component(stack, component)` | コンポーネントの種類のレジストリエントリから、スタックのデータコンポーネントの 1 つを NBT で返します。スタック自身の値、なければアイテムの既定値です。どちらにもない場合と空のスタックでは空のバイト列。 | コンポーネントの種類でないエントリは `bad_handle`。スタックとして読めないスタックは `bad_argument`。`stack` が NBT でなければ `bad_layout`。ワールドのレジストリが揃う前は `wrong_phase`。 |
| `inventory_open_virtual(player, menu, title)` | 背後にブロックのないコンテナ画面を開き、そのインベントリを返します。[プラグインメニュー](#plugin-menus)を参照してください。`virtual` 機能と権限が必要です。 | メニューの種類ではないエントリには `bad_handle`。開けないメニューの種類や、テキストコンポーネントではないタイトルには `bad_argument`。タイトルが NBT でなければ `bad_layout`。`out_of_region`、`stale_handle`。 |
| `inventory_close(inventory)` | 呼び出しが戻ったときに、プラグインメニューをプレイヤーが閉じたのと同じように閉じます。`virtual` 機能と権限が必要です。 | 閉じたメニューや別のプラグインのメニューには `stale_handle`。`out_of_region`。 |

## プラグインメニュー {#plugin-menus}

`inventory_open_virtual` は、背後にブロックのないコンテナ画面を開きます。1〜6 列のチェスト（`minecraft:generic_9x1` から `minecraft:generic_9x6`）、ディスペンサー（`minecraft:generic_3x3`）、ホッパー（`minecraft:hopper`）の画面です。ショップや墓の一覧のように、クリックするアイテムのメニューをプラグインが作るときに使います。呼び出しが戻ったときに開き、プレイヤーが開いていた画面を閉じます。タイトルは NBT テキストコンポーネントで渡します。

メニューのスロットは空の状態で始まり、プラグインのものです。返されたハンドルはメニューが開いている間ずっと有効なので、プラグインはそれを保持し、プレイヤーのリージョンでの後の呼び出しからメニューを変更できます。`inventory_size` でスロット数、`inventory_get` でスロットの中身を読み、`inventory_set` でスロットを変更すると、呼び出しが戻ったときにプレイヤーへ送られます。ハンドルを使えるのは、メニューを開いたプラグインだけです。

メニュー内のクリックごとに、メニューのハンドルを `inventory` とした `inventory_click` が発火します。`slot` はメニューのスロットを先に数え、その後にプレイヤーの 36 スロットが続きます。キャンセルされなかったクリックはチェストと同じようにアイテムを動かし、プラグインはその結果をスロットで確認できます。キャンセルすると、プレイヤーにはメニューとカーソルが元の状態で送られます。ボタンを作るプラグインは、すべてのクリックをキャンセルし、クリックされたスロットに応じて処理します。プラグインが無効になったりアンロードされたりすると、そのメニューは閉じます。

`container_close` は、理由を問わずメニューが閉じるときに発火します。プレイヤーが閉じた、`inventory_close`、別の画面が開いた、死亡、退出などです。ハンドラーはまだスロットを読めますが、スロットへの変更は破棄されます。メニューに残ったアイテムはどこにも行きません。プレイヤーにアイテムを入れさせたプラグインは、ここで回収します。カーソルに持っていたアイテムは、どのコンテナでも同じようにプレイヤーのインベントリに戻ります。

```calx
import calcite.{AbiError, Inventory, Player, REGISTRY_ITEM, REGISTRY_MENU, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Source, Text}
import std.nbt.{Tag}

@plugin(id: "pickaxe_shop", name: "Pickaxe shop", version: "0.1.0")
pub struct PickaxeShop {
    shop: Shop
    clicked: Clicked
}

// `/shop` opens one row with a pickaxe to take for free.
@command("shop")
pub fn shop(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.parse(String("<red>Only players can shop."))
    if let err(_) = open(ctx, player) { fail Text.parse(String("<red>The shop is closed.")) }
}

fn open(ctx: RegionCtx, player: Player) ! AbiError {
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let menu = try ctx.inventory_open_virtual(player, row, try Text.parse(String("Shop")).component(ctx))
    let pickaxe = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:iron_pickaxe"))
    try ctx.inventory_set(menu, 4, try ctx.item_make(pickaxe, 1, []))
}

// Every click is cancelled; the pickaxe's gives the player one and closes the shop.
@on("inventory_click")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.Long(raw) = e.fields["inventory"] else return
    let menu = Inventory { raw: u64.wrap(raw) }
    let ok(size) = ctx.inventory_size(menu) else return
    if size != 9 { return }
    try Event.cancel(ctx, true)
    let Tag.Int(slot) = e.fields["slot"] else return
    if slot != 4 { return }
    let bag = try ctx.player_inventory(player)
    for free in 0u32..36 {
        if (try ctx.inventory_get(bag, free)).is_empty() {
            try ctx.inventory_set(bag, free, try ctx.inventory_get(menu, 4))
            break
        }
    }
    try ctx.inventory_close(menu)
}
```

このプラグインは `commands`、`events`、`virtual`、`world_write` を要求します。

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

リファレンス（英語）：[インベントリ](../../../../../docs/plugins/api/inventory.md)。
