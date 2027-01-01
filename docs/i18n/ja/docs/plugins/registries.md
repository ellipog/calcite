---
title: レジストリ
description: プラグインの読み込み時にブロック、アイテム、エンティティの種類、レシピなどのレジストリエントリを追加する方法と、クライアントからの見え方。
---

# レジストリ

プラグインは読み込み中、ワールドが読み込まれる前に、ゲームのレジストリにエントリを追加します：ステート付きのブロック、アイテム、エンティティの種類などです。新しいエントリはレジストリの末尾に追加されます。カスタムエントリの数値 ID はそのレジストリのすべてのバニラのエントリの後に来るため、バニラの ID は動きません。また、セーブはエントリを名前空間付き ID で記録するため、プラグインの更新で番号が変わっても、ワールドはカスタムのブロックやアイテムを失いません。プラグインの読み込みが終わると、レジストリは固定されます。ただし、サーバー管理者が `plugin-reload-registry-policy=reconfigure` を設定していれば、[ライブリロード](reloading.md)で以下に示す一部のエントリを追加または更新できます。

## 例 {#example}

レッドストーンランプと同じように動作し、`lit` プロパティを持つランプのブロックと、それを設置するアイテムです。

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| アトリビュート | 登録するもの |
| --- | --- |
| `@block(id, template:)` | `template`（既定は `minecraft:stone`）と同じように動作するブロック。各フィールドがそのプロパティになります：`bool` の値は `false` と `true`、整数の値はその型に収まり、`i32` 内から始まるなら 2,147,483,647 を超えない `@range(min, max)` から、`String` の値は小文字、数字、`_` で書いた `@values("a", "b")` から取ります。各フィールドの既定値はリテラルで、それらがデフォルトのステートになります。1 つのブロックのステートは最大 65,536 個です。 |
| `@item(id, base:)` | フィールドとその既定値を定義のキーとするアイテム：`max_stack`（`i32`）、`components`（コンパウンドの SNBT を書いた `String`。例：`#"{'minecraft:rarity': 'rare'}"#`）、`block`、`base`、`crafting_remainder`（`String`）、`can_fit_inside_container`（`bool`）、`creative`、`swings`、`breaks_blocks`（`bool`）、`use_duration`（`i32`）、`callbacks`（リテラルの `List<String>`）、`storage`、`reloadable`、`retired`（`bool`）。`base` はフィールドの代わりに引数でも指定できます。ほかの名前や型のフィールド、または 1 から 99 の範囲外の `max_stack` や ID ではない `block` や `base` のようにサーバーが受け付けない値があると、ビルドに失敗します。 |
| `@entity(id)` | 同じようにして作るエンティティの種類。キーは `template`、`display`（`String`）、`width`、`height`、`eye_height`（`f32`）、`category`（`String`）、`tracking_range`、`update_interval`（`i32`）、`fire_immune`、`summonable`、`sync_velocity`、`no_gravity`、`no_physics`、`saved`、`solo_rider`、`attached`、`pickable`、`ignore_rider_moves`（`bool`）、`pick_item`（`String`）、`held`（3 個の数値のリストの SNBT を書いた `String`）、`mob`（コンパウンドの SNBT を書いた `String`）、`data`（スロットのコンパウンドのリストの SNBT を書いた `String`）、`callbacks`（`List<String>`）。`data` のスロットの `codec` と、その `default` が合っているかどうかは、サーバーがプラグインを読み込むときに確かめます。 |
| `@fluid(id)` | フィールドとその既定値を定義のキーとする液体：`block`、`bucket`（`String`）、`tick_rate`、`spread`、`slope_distance`（`i32`）、`source_conversion`（`bool`）、`turns_lava`（`List<String>`）、`physics`（`String`: `none`、`water`、`lava`）、`fall_distance`（`f32`）、`translation_key`（`String`、クライアントが名前の翻訳に使うキー。既定はブロックのもの）。`REGISTRY_FLUID` の定義も同じキーを使います。 |

ブロックの `resistance` や一部のステートでのレッドストーン信号など、フィールドでは指定できないキーは、専用のパーツで `registry_register` と `block_states_register` を使って登録します。同じランプを、石と同じ爆発耐性にし、点灯時に強さ 15 のレッドストーン信号を出すようにしたものです：

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

登録には `registries` 権限が必要です。`plugin.toml` で要求すれば、サーバー管理者が拒否しない限りサーバーが付与します。`require-trusted-plugins=true` では、サーバー管理者がプラグインを `trusted-plugins` に追加するか、権限を付与する必要があります（[権限](capabilities-and-budgets.md#capabilities)を参照）：

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## 呼び出し {#calls}

これらの呼び出しは、プラグインの読み込み中にグローバルインスタンスでのみ使えます。`recipe_register` と `loot_table_add` は、それぞれ専用の節で説明しています：[レシピ](#recipes)、[ルートテーブル](#loot-tables)。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | `REGISTRY_*` のレジストリにエントリを追加し、そのハンドルを返します。`name` はプラグインの名前空間（プラグインの ID）に入ります：`lamp` と `lamps:lamp` は同じです。`definition` は下のキーからなる NBT コンパウンドです。 | `registries` がなければ `missing_capability`。読み込み後は `wrong_phase`。レジストリでないレジストリ、ID でない名前、別の名前空間にある名前、予約された名前（`minecraft` か `calcite` にあるもの、またはバニラにあるエントリ）、NBT コンパウンドでないか読み取れない定義、`modded_clients` がないときの `base` のないアイテム、`shown` がバニラのブロックステートでないブロック、または `modded_clients` がないときに、バニラのクライアントがサーバーの持つものと違うように予測するブロックは `bad_argument`。定義のどこが誤りかは `last_error` でわかります。使用済みの名前は `conflict`。呼び出しに対して大きすぎる定義は `budget_exceeded`。 |
| `block_states_register(block, properties)` | カスタムブロックにステートを与え、最初のステートの ID を返します。残りのステートは混合基数の順で続きます。プロパティは名前順で、最後のプロパティが最も速く変わります。 | `missing_capability`。読み込み後、ステートがすでに与えられたブロック、または次のブロックが登録された後は `wrong_phase`。カスタムブロックでないハンドルは `bad_handle`。ほかのプラグインのブロックは `denied`。読み取れないプロパティ、バニラのブロックステートでない `shown`、または `modded_clients` がないときに、バニラのクライアントがサーバーの持つものと違うように予測するステートは `bad_argument`。`budget_exceeded`。 |

`properties` は次の要素からなるコンパウンドです：各プロパティの値のリストである `properties`、既定のステートの値である `default`、コンパウンドのリストである `states`。`states` の各コンパウンドは、一致するプロパティの値である `when` と、それらのステートが独自に持つ明るさ、形状、信号のブロックキーを持ちます。プロパティの名前と値は、コマンドが引用符なしで読める ASCII 英字、数字、`_`、`-`、`.`、`+` です。ブロックは 65,536 個までステートを持てます。`0`、`1`、`2` のように `i32` から 1 ずつ増える値は整数プロパティになり、`i32` に収まる必要があるため、2,147,483,647 以下から始まってそれを超える値は `bad_argument` で拒否されます。ブロックのステートは、同じキーで定義の中に書くこともできます。次のブロックが登録される前に与えてください：何も与えられなかったブロックのステートは 1 つです。

`id_resolve` は、バニラのエントリと同じようにカスタムエントリを名前で検索します。

`calcite.registry_sets.RegistrySet` は一つのレジストリのエントリを追加順に保持します。重複すると `add` と `add_entry` は false を返します。`names` はその時点の名前の一覧を返し、`entries` は現在の呼び出しで名前を解決します。

名前、名前のリスト、または `#minecraft:logs` のようなタグを受け取る述語には `from_nbt` と `to_nbt` を使います。タグはそのまま保持されます。`contains` は `id_in_tag` で現在のパックを調べます。ロード中やタグが不明な場合は失敗することがあります。タグの場合、`names` は `none`、`entries` は `unsupported` を返します。リロードで名前の一つがなくなると、`entries` は `not_found` を返します。`contains` は残りの名前に対して引き続き使えます。[live インスタンス](live-instance.md)では、`live_tag` でタグの内容を一覧できます。`"feature"` コールバックで調べられるのはブロックのタグだけで、存在しないタグは空として扱われます。

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

ネイティブプラグインのライブインスタンスでは、`set.snapshot(ctx)` がタグをパックの順序で展開し、明示的なリストは追加順に検証します。得られた `RegistrySnapshot` には各名前が一度だけ入ります。空のタグは読み取れます。存在しないタグは `not_found`、ルートテーブルとディメンションは `unsupported` を返します。タグのスナップショットでは無効化されたアイテムを飛ばし、残りのエントリの順序を保ちます。明示的なリストには WebAssembly を含むすべてのスコープで `set.explicit_snapshot(ctx)` を使えます。

`len()` で件数を取得し、`names()` で名前を順にたどれます。保存した名前は `contains_name`、現在のハンドルは `contains(ctx, entry)` で確認します。`entries(ctx)` はすべての名前を解決し直します。一つでも失敗すると途中までのリストは返しません。ライブインスタンスに保存したスナップショットの名前は `/reload` 後も変わりません。変更を確認するには元の集合のスナップショットを取り直してください。`/plugin reload` はライブインスタンスを置き換え、保存していたスナップショットを破棄します。

`intersection` と `difference` は左側の順序を保ちます。`union` は右側で初めて現れる名前をその順に追加します。異なるレジストリを組み合わせると、空のスナップショットでも `bad_argument` になります。

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## 動物のバリエーションを選ぶ {#choosing-animal-variants}

プラグインの読み込み後、エントリが有効なら `ctx.synced_entry_name("cat_variant", "black")` は `minecraft:black` を返します。検索には呼び出しに紐付いた同期対象のレジストリを使います。ディスクにファイルがあるだけではエントリは有効になりません。名前が見つからない場合や、対象外のレジストリを指定した場合は `not_found` になります。

リージョン内または `whole_world` で `calcite.variants` を使うと、既存のネコ、ニワトリ、ウシ、カエル、ブタ、オオカミ、ゾンビオウムガイに[登録済みのバリエーション](live-instance.md#animal-variants)を選択できます。`AnimalVariants.read` はエンティティの NBT 全体を読み取ります。`VariantEdit` は指定された `skin` と `sound` がその種に使えるかを確認してから、`world_write` で 1 件の変更をキューに入れます。カエルとゾンビオウムガイに指定できるのは見た目だけです。

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

省略したフィールドは元の値を保ちます。呼び出しが成功した時点では、変更はキューに入った段階です。後のコールバックで動物を再び読み取り、結果を確認してください。同じ呼び出しの中でスポーンさせた動物は、まだ読み取りも変更もできず、`stale_handle` になります。その場合は `entity_spawn` の NBT で `variant` を指定してください。

## ゲームイベント {#game-events}

どのスコープでも `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` で足音のハンドルを取得できます。これを `ctx.game_event_info` に渡すと、範囲（`range`）は 16 ブロック、周波数（`frequency`）は 1 と分かります。読み取りに追加の権限は不要です。ライブプラグインは `live_game_event` でイベントを送信できます。

範囲はサーバーが探すチャンクセクションを決めます。各リスナーも自身との距離を確認します。現在のデータパックのタグは `id_in_tag` で確認できます。周波数 0 は、そのイベントに振動の周波数がないことを示します。

API 1.122 から、プラグイン独自のイベントに範囲と周波数を指定できます。ロード時に `registry_register` にレジストリ `REGISTRY_GAME_EVENT`、名前 `bell`、次の NBT コンパウンドを渡します。

```snbt
{notification:{radius:8,frequency:4}}
```

名前空間が `camp` なら ID は `camp:bell` です。スカルクセンサーがベルを感知できるよう、データパックの `data/minecraft/tags/game_event/vibrations.json` にこの ID を追加します。ライブプラグインはこの ID で `live_game_event` を呼び出せます。パックを再読み込みすると、新しいパックに含まれるタグが使われます。

ゲーム内のどのリスナーにも `radius` は 16 で足ります。スカルクセンサーは 8 ブロック先まで、調律されたスカルクセンサー、ウォーデン、アレイは 16 ブロック先まで感知します。これより大きくしても、サーバーが調べるチャンクセクションが増えるだけです。古い API 用のプラグインでは、このような `notification` はただのデータとして保持され、サーバーが警告をログに出します。

以前の API や `notification` のない定義は名前だけを保持します。設定を読むと `unsupported`、送信すると `not_found` を返します。

## 効果とポーション {#effects-and-potions}

`calcite.status_effects` はどのスコープでも使えます。`EffectType.read(ctx, speed, 1)` (`effect_info`) で移動速度上昇 II の色と分類が得られます。`modifiers` のリストで移動速度の変化量を確認できます。`potion_effects(ctx, potion, 0.5f32)` は持続時間を半分にした `List<ItemEffect>` を返します。端数は切り捨て、最短は 1 ティックです。`effect(ctx, dose)` でその強さに応じた効果の定義を読み取れます。どちらもレジストリのハンドルを使い、効果を付与せず、瓶に追加された独自の効果を含みません。

## タグファイル {#tag-files}

`calcite.tag_files` を使ってデータパックにタグを書き込めます。`tools_file` が返す JSON を、戻り値のパス `data/garden/tags/item/tools.json` に保存します。`TagEntry.id` の先頭には `#` を付けません。同じレジストリの別のタグを含めるには `tag: true` を、参照先が存在しない場合にその項目を飛ばすには `required: false` を指定します。

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` と `TagFile.json` は、ファイル内の順序と重複した参照を保持します。名前空間を省略すると `minecraft` になります。サーバーはパックを順に結合し、入れ子のタグを展開して、各項目の最初の出現だけを残します。先に読み込んだパックの内容を破棄するには `replace: true` を指定します。現在のメンバーは `live_tag` で取得できます。

## ダイアログの一覧 {#dialog-lists}

`calcite.dialog_lists` でデータパックのメニューを作れます。返された JSON を `data/garden/dialog/guide.json` に保存し、タグを `data/garden/tags/dialog/trails.json` に定義します。回答をプラグインで受け取るには[仮想ダイアログ](virtual-objects.md#dialogs)を参照してください。

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` には一覧全体を表すタグ ID を `#` なしで渡します。`Dialogs.Entries` は名前で参照したダイアログとインラインのダイアログの順序や重複を保ちます。`DialogList.read` は空の一覧や単独の項目も受け付けます。項目が一つだけなら `json` はその項目を直接書き出します。名前とタグで名前空間を省略すると `minecraft` になります。

`columns` の既定値は 2 で、正の値が必要です。`button_width` の既定値は 150 で、範囲は 1～1024 です。`after_action` を `none` にするには `pause` を false にします。`DialogList.live` は ID で選択されたパックのファイルを読みます。サーバーはパックの読み込み時に ID とタグを解決し、リッチテキスト、アクション、本文の要素、入力欄を検証します。

`/reload` はタグを読み直しますが、ダイアログには起動時に読み込んだ定義を使い続けます。ダイアログファイルを編集すると `DialogList.live` で新版を読めても、サーバーを再起動するまでプレイヤーには旧版が送られます。

一覧を [`dialog_show`](virtual-objects.md#pause-screen-dialogs) で表示する場合や Esc 画面から開く場合は、`to_bytes(parse_snbt("{json}")!)` で JSON を NBT に変換します。`to_bytes` は `calcite.kit`、`parse_snbt` は `std.nbt` にあります。どちらの呼び出しも入れ子は 64 段までです。データパックのファイルではさらに深くできます。

## 登録できるもの {#what-can-be-registered}

| レジストリ | 定義のキー |
| --- | --- |
| `REGISTRY_BLOCK` | `template`（動作を受け継ぐバニラのブロック、既定値 `minecraft:stone`）、`shown`（バニラのクライアントに代わりに表示するバニラのステート、例えば `minecraft:oak_slab[type=top]`）、`hardness`、`resistance`、`sound`、`light` と `opacity`（0 から 15）、`collision` と `outline`（ブロックの 16 分の 1 単位の箱 `[x0, y0, z0, x1, y1, z1]` のリスト）、`support`（これも箱で、上に立つものやぶら下がるものが基準にする形、既定値は衝突判定の形）、`ignite` と `burn`（0 から 255、隣の火が燃え移る確率と燃え尽きる確率、既定値はテンプレートのもの）、`weak`、`strong`、`conductor`（レッドストーン信号）、`analog`（コンパレーターが読み取るかどうか、既定値はテンプレートのもの）、`loot_table`（ドロップするもの。既定値は、プラグインかワールドのデータパックにあれば自分の ID の `<namespace>:blocks/<path>`、なければテンプレートのもの。何も落とさないなら `minecraft:empty`）と `tool`（正しい道具でだけドロップするかどうか）、`push`（ピストンの作用：`push_pull`、`push`、`popped`、`immoveable`、`ignore_entity`）、`bounce`（落下をどれだけ跳ね返すか、0 から 1）、`replaceable`、`random_ticks`、`solid`（移動を妨げるかどうか。雨がそこで止まり、モブが列の一番上として数えます。既定値は `collision` があるかどうか）、`suffocates`（頭が中にあると窒息するかどうか）、`burns`（溶岩で火がつくかどうか）、`map_color`（地図での色の番号）（どれも既定値はテンプレートのもの）、`skylight`（空の光がそのまま通り抜けるかどうか）、`occludes`、`shape_occludes`、`occlusion`（覆う面を方向の順のビットで表したもの）（光や隣のブロックの隠し方で、既定値はテンプレートのもの）、`fluid`（中の液体）と `fluid_level`（水源は 0、1 から 7 は順に少なく、8 は落下中）、`air`、`fall_damage`（上に落ちたときに残る落下ダメージの割合、0 から 1）、`landing_particles`（落ちてきたものがほこりを立てるかどうか、既定値 true）、`friction`（滑りやすさ）、`passes_power`（`conductor` のとき、周りの信号を伝えるかどうか、既定値 true）、`wire`（レッドストーンダストがつながる面。ダストから見たこのブロックの方向（0 下、1 上、2 北、3 南、4 西、5 東）だけ 1 をシフトした値で、64 は 1 ブロック上か下のダスト）、`pathfindable`（モブの経路が通れるかどうか）、`picked`（ピックしたときのアイテム）、`absorbs`（当たるとそのまま消え、ほかに何も起きない投てき物の種類。例：`minecraft:egg`）、`no_flow`（上にある液体が流れない軸の `x` か `z`、または `no_flow` を借りるブロックまでの -1 から 1 の 3 つの歩数）、`plain_rail`（テンプレートがほかに何をしても、すべてのレールがすることだけをするレールかどうか）、`door`（モブ、ウィンドチャージ、はしごにとって `wooden` のドアか、`iron` のドアか、`trapdoor` か。これらは `open`、`half`、`facing`、`powered` を見て、`open` コールバックでプラグインに開けさせます）、`collision_for`（`player`、`item`、`minecart` で違う場合の衝突判定のコンパウンド）、`scaffold`（足場のように、上にいて降りようとしていないものにだけ衝突するかどうか。スニークすると降ります）、`counts_as`（ブロックエンティティの保存データの中で、代わりに数えるブロックステート（`{id, properties}`）のキー。滑りやすさ、硬さ、音、爆発耐性、何で掘れるか、落下の和らげ方、ボスが何を壊すか、エンチャントテーブルを強化するかに使います）、`turned`、`left_right`、`front_back`（構造物が回転や反転をするとき[ステートが何になるか](#blocks-that-turn)）、`own_shape`（プラグインが `live_block_boxes` で個々のブロックに独自の箱を与えるかどうか、既定値 false。`collision` が空なら、箱は輪郭だけになります）、`weathers`（銅のようにランダムに風化して変わる先のブロック）、`age`（風化の度合い、0 から 3）、`waxed`（ハニカムで変わる先のブロック）、`block_entity` と `has_block_entity`（ブロックエンティティのないステートでは false）、`container`（ホッパー、ドロッパー、クラフターがスタックを出し入れするかどうか。プラグインの live インスタンスが `container_read` に答えます）、`item`（このブロックのアイテム。ピックしたプレイヤーが受け取り、ハーフブロックを 2 段にします。既定値は、このブロックを `block` とする最初のカスタムアイテムで、なければアイテムはありません）、およびステート。 |
| `REGISTRY_ITEM` | `max_stack`（1 から 99、既定値 64）、`components`（スタックが別の指定をしない限りすべてのスタックが持つデータコンポーネント）、`block`（プラグインが使用を引き受けないときに設置するブロック。そのブロックの `template` の規則に従い、ハーフブロックは 2 段になり、階段は向きを変え、塀はつながり、ドアには上半分が付きます）、`base`（バニラのクライアントに代わりに見せるバニラのアイテム）、`creative`（クリエイティブのプレイヤーが作れるかどうか、既定値 true）、`use_duration`（1 回の使用が続くティック数、1 以上、既定値はコンポーネントのもの）、`crafting_remainder`（クラフト、醸造、燃料で 1 個ごとに残るアイテム）、`can_fit_inside_container`（シュルカーボックスのようなコンテナアイテムに入れられるかどうか。そのブロックがシュルカー ボックスなら既定で false、それ以外は true）、`swings`（false なら、持っているプレイヤーの腕は動きません）、`breaks_blocks`（false なら、プレイヤーがメインハンドに持っていてもブロックを壊しません）、`callbacks`（`use_tick`、`finish`、`release`、`stacked_on`、`stacked_on_me`、`dispense` のリスト）。 |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`、`persistent`、`synced`、`predicate`（コマンドやパックのために付属するアイテム述語。`id` は `minecraft:data_component_predicate_type` での名前、`field` は渡された値と比べるコーデックのレコードのフィールド、`default` はこのコンポーネントのないスタックでのそのフィールドの値）。 |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`（置かれうるブロック）、`ticks`、`sync`（変更をチャンクのプレイヤーに送るかどうか）。 |
| `REGISTRY_ENTITY_TYPE` | `mob`、[モブにするキー](entities.md#mobs)； `template`, カスタムの種類を知らないクライアントに表示するバニラの種類; `width` と `height`（どちらも有限で 0 以上。バニラの `marker` のように 0×0 も可）、`eye_height`、`category`、`tracking_range`（チャンク単位）と `update_interval`（ティック単位）、`fire_immune`、`summonable`、`sync_velocity`（動きが変わるたびに送るかどうか、既定値 true）、`no_gravity`、`no_physics`（プラグインが動かすときブロックを通り抜けるかどうか）、`held`（`[x, y, z]`、乗っている相手がこのエンティティを支える位置を足元から測ったもの）、`saved`（乗っているものも含めてチャンクと一緒に保存するかどうか、既定値 true）、`solo_rider`（一人で乗っているプレイヤーが退出するとき、チャンクに残さずウマのように連れていくかどうか、既定値 true）、`attached`（絵画のようにブロックに掛かっているかどうか。ピストン、シュルカーなど、動かしたり押したりするものは、動かす代わりに `minecraft:generic_kill` で `hurt` を呼び出します。ブロックを壊さない爆発や、水中のものによる爆発は届きません。既定値 false）、`pickable`（矢などの飛び道具、釣り針、槍がボックスに当たり、ダメージを与えるときに `hurt` を呼び出すかどうか。既定値 false）、`ignore_rider_moves`（乗っているプレイヤーのクライアントが伝えてくるこのエンティティの位置を無視するかどうか。位置はプラグインが決め、動きは各クライアントが自分で計算する乗り物のためのものです。指定しないと、1 ブロックを超えてずれた位置はログに記録され、正しい位置が送り返されます。指定すると、サーバー側と違う位置は、放置によるキックの判定でプレイヤーが何かをしたとみなされるだけです。既定値 false）、`pick_item`（マウスの中ボタンでピックしたプレイヤーが受け取るアイテム）、`data`（独自の同期データスロット）。 |
| `REGISTRY_FLUID` | `block`（液体ブロック。その `level` プロパティが量を表し、水源は 0、1 から 7 は順に少なく、8 は落下中です。このプロパティがなければ流れません）、`bucket`（バケツのアイテム。プレイヤーとディスペンサーが空にしたり満たしたりします）、`tick_rate`（1 段ごとのティック数、既定値 5）、`spread`（平地で流れる距離、1 から 8、既定値 4。バニラの規則には 4 から 6 の距離がないので、3 になります。水は 7）、`slope_distance`（下り口を探す距離、1 から 8、既定値 4）、`source_conversion`（2 つの水源が 3 つ目を作るかどうか、既定値 true）、`turns_lava`（隣の溶岩源と流れる溶岩がそれぞれ変わる 2 つのブロックステート。例：`minecraft:oak_log[axis=x]`）、`physics`（中にいるものの動き方。`none` は空気中と同じ（既定値）、`water` は水中のように泳ぎ、浮き、溺れます。`lava` は浅い溶岩のように遅くなりますが燃えず、アイテムは沈みます）、`translation_key`（クライアントが名前の翻訳に使うキー、既定値はブロックの `block.<namespace>.<path>`）、`fall_distance`（中で動くたびに残る落下距離の割合、0 から 1。既定値は `water` で 0、`lava` で 0.5、`none` で 1）。ほかの液体がこの液体の場所に流れ込むのは、水や溶岩と同じく、そのブロックがブロックタグ `minecraft:washed_away_by_fluids` に入っているときだけです。タグにはプラグインのデータパックが追加します。液体は、全プラグイン合わせて 29 種類まで登録できます。 |
| `REGISTRY_MENU` | `slots`、`screen`。 |
| `REGISTRY_PARTICLE_TYPE` | `always_show`、`codec`。 |
| `REGISTRY_GAME_EVENT` | 省略可能な `notification` には、0 から 128 の `radius` と 0 から 15 の `frequency` の 2 つの整数だけを指定します。設定がある場合、名前空間を含む ID は最大 256 バイトです。 |
| `REGISTRY_SOUND_EVENT` | `range`（聞こえる固定の距離）。 |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`。 |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`、`fallback`（バニラの引数の種類、既定値 `brigadier:string`）。 |
| `REGISTRY_MOB_EFFECT` | `category`（`beneficial`、`harmful`、`neutral` のいずれか）、`color`（`0xRRGGBB`）、`instant`。`modifiers` は効果が続く間の変更のリストです。各項目の `attribute` はバニラの属性で、同じものは一度しか指定できません。`amount` はレベルごとの量、`operation` は `add_value`（既定）、`add_multiplied_base`、`add_multiplied_total` のいずれかです。それ以外の働きはプラグインが行います。プレイヤーとモブは保存後も効果を保ち、`/effect` では ID で付与できます。クライアントには、再マッピングに含まれる場合だけ伝えられます。 |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`（クライアントの `map_decorations` アトラスにあるスプライト、既定値は自分の ID）、`show_on_item_frame`（額縁の中の地図にも描くかどうか、既定値 false）、`track_count`（256 個の装飾の上限に数えるかどうか。超えると地図は旗を受け付けません。既定値 false）。この種類の印は [`live_map_mark`](live-instance.md#marks-on-maps) で地図に付けます。この種類を持たないクライアントには送られません。 |

エントリにないキーは既定値になり、ホストが知らないキーは保持されます。ブロックとエンティティの種類は `callbacks` も受け取ります。これはプラグインが代わりに処理するメソッドで、下で説明します。バイオーム、ディメンションの種類、ダメージの種類の定義はそのまま保持されます。内容はデータパックのエントリと同じです。クライアントが読むバニラのファイルのキーはすべて指定してください。足りないとクライアントが参加できません。[エンチャント](#enchantments)はデータパックと同じコーデックで検証されます。

プラグインのダメージタイプは選択したデータパックのものに続きます。データパックでは `data/minecraft/tags/damage_type/is_freezing.json` に `frost:chill` を含められます。最初の攻撃からタグと登録済みの定義が使われます。データパックとプラグインで同じタイプを重複して定義することはできません。

アイテムをスタックするときや完全一致を判定するとき、サーバーはプラグインのデータコンポーネントに保存された NBT 値を比較します。たとえば、プラグインは `color` というフィールドで `"red"` と `"#FF5555"` を別の値として扱えます。バニラの `minecraft:custom_name` では、引き続き同じ文字色として扱われます。

定義に `container` があるブロックも、定義に `container_shared: 1b` がある場合だけ別のプラグインのライブインスタンスから到達できます。なければその呼び出しは `not_found` になり、ブロックのインスタンスには問い合わせず、ホッパー、ドロッパー、クラフターは引き続き到達します。

定義に `storage: 1b` があるブロックは、ほかのプラグインのライブインスタンスが `live_storage_read` と `live_storage_move` でリソースストレージを使えるようにします。`StorageKind` でアイテム、液体、エネルギーを指定します。ブロックのライブインスタンスが `storage_read` と `storage_move` に応答し、対応しない種類には何も返しません。`storage` がなければ、こうした呼び出しは `not_found` になり、ブロックのインスタンスは呼び出されません。スロットを使う `container` のインターフェースは、ホッパーとインベントリのために別に残ります。呼び出す側のプラグインは、[`calcite.transfer`](live-instance.md#containers-and-stacks) の型付きストレージを使えます。

アイテムの定義にも `storage: 1b` を入れられます。ほかのプラグインのライブインスタンスは、`live_item_storage_read` と `live_item_storage_move` でその中身を読み取り、変更できます。[ライブインスタンス](live-instance.md#containers-and-stacks)を参照してください。

### バイオームとディメンションの種類 {#biomes-and-dimension-types}

ワールドは、プラグインの `REGISTRY_BIOME` と `REGISTRY_DIMENSION_TYPE` のエントリをバニラのものと同じように扱います。[`world_create`](worlds-and-blocks.md) にはプラグインのディメンションの種類を渡せます。セクションの書き込み、編集、ワールド生成のプロバイダー、`/fillbiome`、`/locate biome` ではプラグインのバイオームを使え、チャンクには名前で保存されます。

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` と `height` は 16 の倍数で、ワールドは -2032 から 2032 の間に収まる必要があります。そうでないとワールドは開きません。
- バニラのジェネレーターはプラグインのバイオームを配置しません。ワールドに置くのはプラグイン自身です。
- プラグインがない場合、そのバイオームで保存されたチャンクの該当部分は `minecraft:plains` になります。
- データパックのタグには含めないでください。タグはこれらのエントリより先に読み込まれるため、サーバーが起動しなくなります。

### 回転するブロック {#blocks-that-turn}

`/place`、ストラクチャーブロック、ジグソーブロック、ワールド生成が回転や反転をして置く構造物と `blocks_transform` は、バニラのブロックのステートを回転し、反転します。プラグインのブロックは、それぞれのステートがどのステートになるかを定義で指定しない限り、そのままです。

| キー | 使われるとき |
| --- | --- |
| `turned` | 時計回りに 4 分の 1 回転した後。半回転はその 2 回分、反時計回りの 4 分の 1 回転は 3 回分です。 |
| `left_right` | 左右に反転した後。北と南が入れ替わります。 |
| `front_back` | 前後に反転した後。東と西が入れ替わります。 |

どれも整数の配列で、ブロックのステートごとに 1 つの数値を、`block_states_register` が返す順に並べます。最初のステートは 0 です。順に `north`、`east`、`south`、`west` を向くブロックの例です。

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

長さの違うリストや、ブロックのステートにない数値を含むリストは `bad_argument` で拒否されます。定義に `properties` があれば `registry_register` が、なければ `block_states_register` が拒否します。ステートを与えられないブロックは回転しません。

## エンチャント {#enchantments}

`registries` 権限で、読み込み時に `Enchantment` を登録するか、データパックのフィールドを NBT にして `registry_register(REGISTRY_ENCHANTMENT, ...)` に渡します。サーバーは `effects` のうち対応するバニラの効果を実行します。独自のステータス効果を付与するには、プラグインのハンドラーを使います。この例ではさらに `events` と `world_write` を使い、相手にダメージが入らなくても攻撃を試みるたびにレベルごとに経験値を 1 ポイント与えます。

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

剣を持って `/enchant @s runes:edge 2` を試してください。`level_on` は有効なレベルを、`stored_in` は保存されたレベルを読み、`book` はエンチャントの本を作ります。`Levels.of` は `ItemEdit` に合うコンポーネントを選びます。`Levels.set` の 0 は削除、1～255 は通常の上限や競合を無視したレベル指定です。スタックを作る前に `Levels.put` を呼びます。

ロード後は `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) でアイテムの種類を確認できます。この関数は `calcite.enchantments` にあります。`primary: true` を付けると、アイテムが優先対象かどうかを確認できます。レベルに応じた抽選では、通常の本（`minecraft:book`）に対してこの確認を省略します。`conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) は双方の排他条件を調べ、同じエンチャントも競合と判定します。有効なレベルや保存されたレベルには `levels.conflicts(ctx, id)` を使います。競合がすでにあっても、存在しない名前があればエラーになります。

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) はコスト 20、シード 42 で選んだ組（エンチャントの完全な ID、レベル）を抽選順に並べた独立した `List` を返します。スタックの `enchantable` の値と `minecraft:in_enchanting_table` を使います。`tag: ""` を指定するとすべてのエンチャントが対象です。存在しないタグはエラーになります。該当するものがなければリストは空です。通常の本では、選ばれたレベルが保存の候補になります。組み合わせる前に既存のレベルを別途確認してください。プレビューはアイテム、インベントリ、経験値、プレイヤーのシードを変更しません。プレビューはエンチャントテーブルの最後の処理の前までを示します。通常の本に複数のエンチャントが選ばれた場合、テーブルはその中から無作為に 1 つを取り除きます。候補が残っていればヒントを抽選します。

バニラクライアントには設定時に項目が届きます。エンチャントテーブルに出すにはデータパックで ID を `#minecraft:in_enchanting_table` に追加します。再起動後も同じ ID を使ってください。パック内の ID と重複すると読み込みが止まります。再読み込み時にエンチャントを削除することもできません。

エンチャントは、プラグインが後から登録するアイテム、ブロック、エンティティの種類、サウンド、ステータス効果を参照できます。サーバーはバニラクライアントに送るコピーから、そのクライアントが読み取れない効果を除きます。パックを読み込んでも参照先が見つからない場合、Calcite は警告を出し、該当部分をスキップします。API 1.56 以降で定義に誤りがあり `bad_argument` が返ったら、`last_error` を確認してください。1.0 を含む以前のバージョン向けのプラグインでは、引き続き 0 バイトのデータや任意のコンパウンドを渡せます。Calcite は読み取れるフィールドを残し、残りには既定値を使い、該当する定義ごとに 1 回警告します。

起動時にプラグインやパックがない場合、既知のアイテムは有効なカスタムレベルをスタックのルートの `calcite:inactive_enchantments` に `custom_data` とは別に保持します。定義の復帰後に、保存済みアイテムを読み込むかプラグインの保管庫からスタックを戻すと、通常のコーデックがレベルを復元します。コンポーネントの明示的な削除が最優先です。それ以外では、同じ ID の保存済みレベルより現在のレベルが優先されます。

API 1.56 以降では `ItemEdit` と `inventory_set` でスタックをコピーするときにこのフィールドを引き継げます。新しいスタックには含まれません。古い API のプラグインには、インベントリの読み取り時やイベントのアイテムフィールドでこの情報が表示されません。同じ呼び出しの中でスタックを読み、対応する編集結果を同じスロットに書き戻す場合、Calcite はレベルを保持できることがあります。別のスロットにコピーすると失われる場合があります。アイテムの種類を削除したり古いサーバーに戻したりする前にバックアップしてください。

## コールバック {#callbacks}

ホストは、カスタムブロックやカスタムエンティティの種類の `callbacks` に並ぶコールバックごとに、それを登録したプラグインを呼び出し種別 `callback` で呼び出します。ターゲットはその種類のレジストリエントリのハンドルで、入力はコールバックのビット（リトルエンディアンの `u32`）と、それに続くそのコールバックのレイアウトです。

| コールバック | 呼ばれるとき | 応答 |
| --- | --- | --- |
| ブロックの `neighbor` | テンプレートの処理の後、隣のブロックが変わったとき。 | 遅延、または空。 |
| ブロックの `tick` | テンプレートの処理の後、予約されたティックが来たとき。 | 遅延、または空。 |
| ブロックの `random_tick` | テンプレートの処理の後、ランダムティックを受けたとき。ステートが別に指定しない限り、そのブロックのステートはランダムティックを受けます。 | 遅延、または空。 |
| ブロックの `place` | テンプレートの処理の後、置かれたとき。 | 遅延、または空。 |
| ブロックの `use` | テンプレートの処理の前、プレイヤーが使ったとき。 | プラグインが処理したときは 1 で、テンプレートの使用は実行されません。または空。 |
| ブロックの `break` | テンプレートの処理の後、プレイヤーがクリエイティブモード以外で、それを回収できるもので壊したとき（バニラの `playerDestroy` が実行されるとき）。 | 空。 |
| エンティティの `tick` | 自分のティックの後、ターンの終わり。 | 空。 |
| エンティティの `physics` | `tick` の後。エンティティの位置と動きが渡されます。 | エンティティを動かす移動量の `Vec3`。各軸は有限で、最大 10 ブロックです。ブロックに当たるとサーバーが止めます。何も返さなければ動きません。 |
| エンティティの `interact` | 既定の処理の前、プレイヤーが使ったとき。 | プラグインが処理したときは 1 で、既定の処理は実行されません。または空。 |
| エンティティの `collide` | ほかのエンティティが重なったとき。どちらも押し出されません。 | 空。 |
| エンティティの `hurt` | 攻撃を受けたとき。戦闘プロバイダーの処理の後で、ダメージの種類、攻撃者、ダメージ量が渡されます。 | ダメージを受けるなら 1。0 か空なら無視されるので、このコールバックのない種類はダメージを受けません。 |
| ブロックの `remove` | ほかのブロックがその場所に置き換わるとき。 | 空。 |
| ブロックの `shape` | テンプレートの処理の後、隣のブロックの形が変わったとき。 | 空。 |
| ブロックの `inside` | エンティティの当たり判定がブロックの空間に入っているとき、1 ティックに 1 回。 | 空。 |
| ブロックの `land` | エンティティが上に立っている間の移動ごと。 | 空。 |
| ブロックの `step_on` | エンティティがその上で地面に着いている各ティック。 | 空。 |
| ブロックの `fall_on` | エンティティが上に落ちたとき。落下ダメージをエンティティが、トロッコならその乗り手が受ける前です。 | ダメージを受けないなら 1、または空。空なら、ブロックの `fall_damage` か、`counts_as` が指すブロックに従います。落下するブロックや、爆発する TNT 付きトロッコには影響しません。 |
| ブロックの `projectile` | 飛び道具が当たったとき。 | 空。 |
| ブロックの `minecart` | レールの場合、トロッコが上を通るとき。 | 空。 |
| ブロックの `neighbor_changed_entity` | コンテナのスタックなど、コンパレーターが隣のブロックから読み取る内容が変わったとき。 | 空。 |
| ブロックの `before_break` | プレイヤーが壊す前。クリエイティブモードでも呼ばれます。ブロックもブロックエンティティもまだあります。 | ブロックを残すなら 1、または空。 |
| ブロックの `pick` | プレイヤーがピックしたとき、`picked` のアイテムの代わりに。 | ピックで得るスタック。前にその長さをリトルエンディアンの `u32` で付けます。何も得ないなら空。 |
| ブロックの `drops` | ルートテーブルの代わりに、ドロップの前。プレイヤーが壊すときは、ブロックもブロックエンティティもまだあります。 | ドロップするスタック。それぞれの前にその長さをリトルエンディアンの `u32` で付けます。 |
| アイテムの `use_tick` | プレイヤーが使い続けている各ティック。 | 空。 |
| アイテムの `finish` | 使用がすべてのティックを終えたとき。 | プラグインがその動作をしたときは 1。空なら `minecraft:consumable` に従って消費します。 |
| アイテムの `release` | その前にプレイヤーが使うのをやめたとき。 | 何かが起きたときは 1、または空。 |
| アイテムの `stacked_on` | プレイヤーがこのアイテムをカーソルに持ってスロットをクリックしたとき。クリエイティブのプレイヤーが自分のインベントリでするクリックは、クライアントで処理されます。 | スロット、カーソルの順に、代わりに入るスタック。それぞれの前にその長さをリトルエンディアンの `u32` で付けます。空ならクリック本来の動作をします。 |
| アイテムの `stacked_on_me` | プレイヤーがこのアイテムのあるスロットをクリックし、カーソルのスタックがクリックを引き受けなかったとき。 | `stacked_on` と同じ。 |

遅延は 1 から 72000 ティックのリトルエンディアンの `u32` で、その時間が経ったときにブロックが同じステートのままなら、ブロックはもう一度ティックを受けます。それ以外の応答は呼び出しの失敗になり、失敗した呼び出しは何も変えません。

呼び出しはティックスレッドで、ブロックやエンティティのリージョンの中で、ティックの予算で実行され、`block_get`、`blocks_read`、`world_top_y` でそのリージョンのブロックを読み、`block_set` と `blocks_write` で設定し、そこにいるエンティティに[エンティティの呼び出し](entities.md#calls)を使えます。設定した内容は、すでに待っている呼び出しの後ろでキューに入ります。`use`、`before_break`、`break`、`interact` と、プレイヤーが落ちたり掘ったりしたときの `fall_on` と `drops` は、プレイヤーの操作のときに実行されます。エンティティが自分のティックでブロックにすること（`inside`、`land`、`step_on`、`fall_on`、`minecart`）は、そのワールドのエンティティのティックがすべて終わった後に、ティックした順に呼び出されます。ブロックのほかのコールバックはそのレベルのキューに入り、それを引き起こしたステップ（予約されたティックやプレイヤーのパケットなど）が終わるときに、来た順に呼び出されます。それらが引き起こす呼び出しは、その後ろでキューに入ります。512 回を超えて続く呼び出しの連鎖はそこで止まり、サーバーは飛ばしたものをログに記録します。

`live` 権限を持つプラグインでは、これらの呼び出しは [live インスタンス](live-instance.md#what-a-change-sets-off)に届き、`live_*` 関数を使え、ティックの予算には数えられません。

SDK では、`@block` と `@entity` はコールバックごとに `on_` 引数を受け取ります。引数は呼び出す関数の名前で、そのコールバックは `callbacks` に加えられます：

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

ブロックの `on_neighbor`、`on_tick`、`on_random_tick`、`on_place` の関数は遅延を返し、なければ 0 を返します。`on_use` とエンティティの `on_interact` は使用を処理したかどうかを返し、`on_break` とエンティティの `on_tick`、`on_collide` は何も返しません。エンティティの `on_physics` は `Vec3?` を返し、`on_hurt` はダメージを受けるかどうかを返します。

1 ティックに 0.02 ブロックずつ浮かび上がり、魔法以外のダメージを受けないウィスプです：

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

カスタムブロックは `block_entity` でブロックエンティティの種類を指定します。その種類を `ticks: 1b` にすると、登録したプラグインは、対象がティック可能な各ティックで、ブロックエンティティの順序どおりに呼び出されます。ターゲットは種類のエントリーハンドル、入力は `BLOCK_CALLBACK_TICK` に続く `BlockTickCall` で、応答は空にします。保存データには `block_entity_nbt_read` と `block_entity_nbt_merge` を使用します。既定の `sync: 1b` では、その種類のリマップかバニラ表示を持つクライアントに、変更データとチャンクの初期データが送信されます。

## 硫黄キューブのアーキタイプ {#sulfur-cube-archetypes}

`calcite.sulfur` を使って、硫黄キューブがブロックを飲み込んだときの効果を定義します。`cube_file` が返す JSON を、同時に返されるデータパック内のパスに保存してください。`Archetype.read` は JSON を直接受け取ります。`Archetype.live` は `live` で選択されたパックのうち最も優先度の高いものからファイルを読み取り、見つからなければ `not_found` を返します。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` には先頭の `#` を除いたタグ名を渡します。キューブが飲み込めるアイテムは、別のアイテムタグ `#minecraft:sulfur_cube_swallowable` で決まります。1 つのアイテムに複数のアーキタイプが一致することもあります。

`ExplosionSettings.fuse` は正のティック数です。`SoundSettings.push_sound_cooldown` の単位は秒です。接触ダメージには `DamageAmount` で固定値、一様分布、上下限を設けた正規分布、台形分布のいずれかを指定します。`location_based_effects` は各効果と任意の条件の JSON を保持します。パックの読み込み時にサーバーが内容とレジストリ参照を検証します。

## ダメージタイプ {#damage-types}

`calcite.damage_types` でデータパックを作成できます。`frost_file` が返す JSON を、戻り値のパス `data/bells/damage_type/frost.json` に保存します。サーバーがパックを読み込んだら、`live_entity_hurt` に `bells:frost` を渡せます。`message_id` は死亡メッセージの翻訳キーの末尾に付く文字列です。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` は JSON を、`DamageType.live` は選択されたパックのファイルを読み込みます。どちらもレジストリを変更しません。`exhaustion` には `f32` で表せる有限の値を指定します。`DamageType.json` は `effects` と `death_message_type` がそれぞれ既定値の `hurt` と `default` なら、その項目を省略します。ダメージタイプのタグは別ファイルに記述します。

## クライアント {#clients}

バイオーム、ディメンションの種類、エンチャント、ダメージの種類は同期されるレジストリです：サーバーは各クライアントのコンフィグレーション中にそれらを送り、カスタムエントリは送る内容に追加されます。

その他のレジストリは設定時に送信されません。ブロック、`base` を持つアイテム、`template` を持つエンティティにはバニラ向けの表示があります。コマンドツリーではカスタムの引数の種類の代わりに `fallback` を指定します。Mod 入りクライアントは接続の[リマップ](raw-packets.md#registry-remapping)で独自の ID を使えます。

### バニラのクライアントでのブロック {#blocks-on-vanilla-clients}

カスタムブロックの各ステートは、バニラのステートとして送られます。`shown` が指定するステート、または既定では、両方が持つプロパティについて同じ値を持つテンプレートのステートです。`shown` が省いたプロパティは、表示されるブロックがそのプロパティを持つ場合、カスタムのステートの値になります。カスタムの種類のブロックエンティティは、そのブロックがすべて同じブロックとして表示される場合はそのブロックのバニラの種類として送られ、そうでなければ送られません。

テンプレートのプロパティと同じ名前のプロパティは、各ステートにテンプレートの対応するステートの動作を与えます。`minecraft:redstone_lamp` をテンプレートとし `lit` プロパティを持つブロックは点灯時に明るさ 15 になり、`minecraft:oak_door` をテンプレートとしドアのプロパティを持つブロックは各ステートでドアの形になります。テンプレートのプロパティにない値は、テンプレートの既定値になります。定義で指定したキーはテンプレートのものより優先されます。

バニラのクライアントはブロックの動作の一部を予測します。衝突判定とアウトラインの形、明るさと不透明度、流体、置き換え可能かどうか、硬さ、そして使ったときの動作です。これらのどれかでステートが表示されるステートと異なるブロックは、プラグインが `modded_clients` を持たない限りサーバーが拒否します。バニラのクライアントがサーバーとは違うように衝突し、照らし、採掘し、使ってしまうからです。`use` コールバックを持つブロックは、チェストやドアのように、クライアントが使ったときの動作を予測するブロックとして表示することはできません。テンプレートの使ったときの動作をそのまま使うブロックには、テンプレートのすべてのプロパティが、テンプレートと同じ値で同じ順に必要です。花、竹、足場、粉雪のように、置かれた場所や上に乗っているものによってクライアントが形を動かすブロックとして表示するブロックも拒否されます。サーバーはカスタムブロックの形を動かさないからです。音、レッドストーン信号、爆発耐性、ランダムティックは予測されないので、異なっていてもかまいません。バニラのブロックステートでない `shown` は、`modded_clients` の有無にかかわらず拒否されます。

バニラのクライアントに送られるブロックのタグと統計には、カスタムブロックは含まれません。ブロックの独自のリマップを持つ接続と、プラグインがサーバーのためにブロックをリマップしている間のすべての接続には、代わりにリマップされた ID が送られます。ワールドはカスタムブロックを ID で保存し、プラグインのないサーバーはそれを空気として読み込みます。

ブロックやエンティティの定義の `display` に `lamps:lamp` などのアイテムモデル ID を指定できます。`@block` では `display: "lamps:lamp"` を指定し、`@entity` では `display` フィールドと `template` を指定します。プラグインのリソースパックに `assets/lamps/items/lamp.json` を含めてください。パックの読み込みに成功したバニラクライアントにだけ、ブロックの中央やエンティティに追従する追加の表示が見えます。衝突や当たり判定には引き続きテンプレートが使われます。表示は保存されず、操作もできません。

### バニラのクライアントでのアイテム {#items-on-vanilla-clients}

アイテムの `base` は空気以外のバニラのアイテムで、すべてのクライアントにはそのアイテムのスタックがベースのスタックとして送られます：ベースのコンポーネントの上にアイテム自身のコンポーネントを重ね、`custom_data` の `"calcite:item"` にアイテムの ID を入れたものです。そのためスタックはアイテムの名前、スタック数、その他のコンポーネントを持ち、見た目はベースのものになります。自身の `item_name` を持たないアイテムの名前は翻訳キー `item.<namespace>.<path>` で、リソースパックがこれを与えられます。与えられなければ、各単語の先頭を大文字にしたパスになります：`lamps:lamp` は `Lamp` です。レシピ、レシピ本、`repairable` のようにアイテムを並べるコンポーネントでは、アイテムを示すところでベースを示します。アイテムタグにはそのアイテムは含まれず、統計も送られません。

**互換性を保った変更。** `reconfigure` を有効にすると、登録したプラグインは `on_load` でアイテムを再宣言し、`swings` と `breaks_blocks` のフラグを変更できます。また、次の `minecraft` のデフォルトコンポーネント（`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`）を追加、変更、削除したり、`use_cooldown` の時間を変更したりできます。クールダウングループは固定です。ベース、スタックの上限、コールバック、プラグインデータなど、ほかのすべてのフィールドは元のままにします。

既存のスタックには新しいデフォルト値が適用されます。ただし、スタック自体で上書きまたは削除したコンポーネントはそのままです。たとえば `item_model` を変えると、プレイヤーが手にしている杖のモデルも変わりますが、独自のモデルを持つ杖には影響しません。デフォルト値が無効な場合やワーカーの切り替えが失敗した場合は、以前の定義が引き続き使われます。

**アイテムの置き換え。** `reconfigure` を有効にし、新しい定義で `ItemType.reloadable` を `true` にするか、`reloadable:1b` を指定します。元のプラグインから同じ名前で宣言します。新旧の定義はどちらもバニラのアイテムをベースにする必要があります。数値 ID を変えずにベース、スタック上限、コンポーネント、コールバックを変更できます。耐久値のあるアイテムでは `max_stack` を 1 にしてください。上限を下げても以前の大きなスタックは分割するまで維持されます。アイテムはレシピより先に宣言してください。

**アイテムの無効化。** リロード時に再定義可能なアイテムの宣言を省くか、`{retired:1b}` だけを指定します。名前と ID は引き続き予約されます。既存のスタックはバリアとして表示され、コールバックやレジストリでの検索は無効になります。セーブデータにアイテムが残っている間は、サーバーの起動時に毎回 `calcite.item_types.retire_item(ctx, name)` を呼び出してください。元の名前で `reloadable:1b` を指定して再宣言すると、スタックが元に戻ります。

サーバーは、プラグインが `modded_clients` 権限を持たない限り `base` のないアイテムを拒否します。そのアイテムを追加する Mod を持つクライアントしか表示できないからです。

`components` で `enchantable` になっているアイテムには、`base` に付けられるエンチャントを付けられます。エンチャントテーブルと金床、`/enchant`、戦利品のどれでも同じです。`base: "minecraft:mace"` と `enchantable: {value: 15}` なら、`minecraft:density` は付けられますが `minecraft:sharpness` は付けられません。ベースに付けられるものをデータパックが変えると、アイテムでも同じように変わります。剣の見た目をしたメニューのボタンのように `enchantable` のないアイテムには、ベースを理由に付けられるものはありません。`supported_items` がアイテムやそのアイテムを含むタグを挙げているエンチャントは、ベースが何であっても付けられます。メイスのスマッシュ攻撃ができるのは `minecraft:mace` だけなので、それを強化する重撃は、メイスの見た目をしているだけのアイテムでは効果がありません。なぎ払い攻撃ができるのはアイテムタグ `minecraft:swords` に含まれるアイテムだけなので、範囲ダメージ増加もそうしたアイテムでしか効きません。

`max_damage` があり `max_stack` が 1 のアイテムは、`components` で別の値を指定しない限り、バニラと同じく `damage` が 0 で始まります。そのため耐久値が減って最後には壊れ、金床、砥石、クラフトグリッドで 2 つを合わせられ、耐久力と修繕も効きます。何で減るかはベースではなくアイテム自身の `components` で決まり、`weapon` があれば攻撃のたびに減ります。減らないようにするには `unbreakable: {}` を指定します。

ディスペンサーは、`base` をどう扱うかに関係なくプラグインのアイテムをドロップします。変えるには `components` で `dispense_behavior` を指定します。

液体の `bucket` に指定したアイテムが未登録または無効な場合、プレイヤーやディスペンサーがバケツでくもうとしても液体の源はそのまま残ります。アイテムを復元すると、プレイヤーは保存済みのバケツから再び液体を流せます。

クリエイティブモードでは、バニラと同じく `custom_data` はクライアントが書けるものです。そのためクリエイティブのプレイヤーは、ベースのスタックにマーカーを付けて任意のカスタムアイテムのスタックを作れます。サーバーはそれをカスタムアイテムに戻しますが、クライアントに送られないプラグイン自身のコンポーネントは付きません。`creative` が false（既定値 true）のアイテムはこの方法では作れません。サーバーはそれが入るクリエイティブのスロット操作を無視し、クリエイティブではそのアイテムやそれを含むスタックを動かすことも消すこともできません：クライアントにはそのスロットが送り直されます。

`custom_data` の `"calcite:item"` はサーバーのものです：`registry_register` はコンポーネントでこれを設定するアイテムの定義を拒否し、`item_make` はこれを設定するコンポーネントを拒否します。

## 模様と絵画 {#patterns-and-paintings}

`calcite.artwork` でデータパックのエントリを作成できます。パッケージ化する前に、`gallery_file` が返す JSON を `data/gallery/painting_variant/dawn.json` に保存してください。テクスチャはリソースパックで提供します。絵画の幅と高さはそれぞれ 1～16 ブロックです。タイトルと作者はどちらも省略できます。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| データパックのフォルダー | JSON の作成 | JSON の読み取り | `live` での読み取り |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

ライブ呼び出しは、選択したパックのうち最も優先度の高いものからファイルを読み取ります。ファイルが見つからない場合は `not_found` を返します。防具の装飾の説明、絵画のタイトルと作者にはテキストの書式が保持されます。`decal` を省略すると false になります。

`ItemEdit` の `ArmorTrim.set` と `ArmorTrim.read` は、名前による参照とインライン定義の両方に対応しています。`set_banner_layers` と `banner_layers` も同様です。インラインの装飾の説明には `Tag` を使います。鍛冶の材料には `TrimMaterialRef.set` を使ってください。`set_painting` と `set_pottery_pattern` はレジストリキーを受け取ります。`build` を呼び出すと参照を検証できます。

### 設置した旗と飾り壺 {#placed-banners-and-decorated-pots}

自分のリージョン内で読み込み済みのブロックを参照できます。サーバースコープでは `whole_world` を使います。同じブロックの変更をキューに入れる前に読み取ってください。`PlacedBanner.read` はブロック状態から地色を取得し、名前の書式と模様の重なり順を保持します。`DecoratedPot.read` は壺を開かずにスナップショットを取得します。どちらも `decode(ctx, state, bytes)` で保存済みデータを読み取れます。

`back`、`left`、`right`、`front` は壺の向きを基準にします。各面には省略可能な `ItemEdit` テンプレートがあり、未指定の面とレンガを指定した面は区別されます。アイテムから同じ四面を読み取るには `pot_decorations(ctx, item)` を使います。装飾には無効になっているエンチャントも残ります。各面のテンプレートと壺の中のスタックは、現在のスタック上限が低くても、保存済みの数量が 1～99 個ならそのまま保持します。書き込む前に `build(ctx)` で各スタックを検証してください。

`PotContents.Empty` は空の壺、`PotContents.Item` は中のスタック、`PotContents.Loot` は抽選前のルートテーブルとそのシードを表します。`LootTableSeed` の数値は小数点以下を切り下げ、省略時は 0 とします。`LootTable` がなければシードは無視されます。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## レシピ {#recipes}

`recipe_register(name, definition)` は、プラグインの読み込み中にレシピを追加します。`definition` はデータパックのレシピと同じ形式の JSON テキストで、`type` は省略せずに書きます。`registries` が必要です。

API 1.107 以降、定形・不定形レシピの各マスには `"#minecraft:planks"` などのタグを単独で指定できます。リストとコンポーネントの判定には引き続きアイテム ID を使います。サーバーはレシピ表を作るときに、選択したパックを使ってタグを解決します。タグが存在しない場合や空の場合は、レシピ全体を除外してログに記録します。タグにはプラグインのアイテムも含められます。パックの再読み込みで候補が変わったり、除外されたレシピが復活したりします。

Mod 入りクライアントとレシピを同期するプラグインは、レシピ一覧の準備ができたら `recipe_stream` を呼び出します。クライアントが通知したシリアライザー ID を渡すと、有効なレシピと互換性のあるプラグイン宣言がバニラの通信コーデックでエンコードされます。送信のタイミングとチャンネルはプラグインが決めます。 バニラのレシピホルダー形式には `recipe_holders_stream` を使います。

クラフトシリアライザーの登録後、独自レシピと calcite:example の表示例を recipe_register で宣言します。データパックから直接読み込む独自レシピは種類のみ保持されるため、表示例はこの API で宣言してください。

独自のクラフトシリアライザーは、レシピ JSON に `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}` のような有限の 表示例を追加できます。外側の `type` は `crafting: 1b` で登録したプラグインのシリアライザーを指定します。サーバー側は引き続き live matcher で判定します。同期時に表示例を検証し、元のレシピ ID のまま標準の shaped または shapeless 形式で送ります。作者は実際のクラフト結果と表示例を一致させてください。表示例がない場合や不正な場合、および材料のコンポーネント条件は送信対象から除外します。`player_only` の宣言はプレイヤーが作成できるため送信します。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| 種類 | 備考 |
| --- | --- |
| `crafting_shaped`、`crafting_shapeless` | 材料は `{"item": ..., "components": {...}}` の形でも書けます。この場合、挙げた各コンポーネントが完全に一致する必要があります。このようなレシピはレシピ本に載りません。 |
| `crafting_transmute` | `input` のアイテムのコンポーネントを 1 つの `result` にコピーします。`material_count` は 1 から 8 です。 |
| `smelting`、`blasting`、`smoking`、`campfire_cooking` | `ingredient` が 1 つと、1 から 32767 ティックの `cookingtime`。 |
| `brewing` | `input`、`reagent` と、瓶ごとに 1 つの `output`。例は [`"brew"`](events.md#world) にあります。 |
| `stonecutting` | `ingredient` が 1 つ。 |
| `smithing_transform` | `base` と、省略可能な `template` と `addition`。 |
| `smithing_trim` | `result` の代わりに `pattern` を指定します。サーバーにその模様がなければスキップされます。 |

どの種類も `minecraft:` で始まります。クラフトの種類では、`"player_only": true` を指定するとプレイヤー専用のレシピになり、クラフターはそのレシピを使いません。誰がクラフトするかによってレシピを変えるには、[`"craft_item"`](events.md#blocks-items-and-inventories) で確認します。クラフトグリッド以外の材料はバニラのアイテムです。完成品には、すでに登録済みで `base` を持つ、プラグイン自身のアイテムも使えます。

定形レシピの `key` の値や `ingredients` の各要素には、`calcite.ingredients` の `GridIngredient` と `IngredientPart` を使えます。`GridIngredient.Item("flint")` または `GridIngredient.Choices(set)` に対して `.json()` を呼び出します。集合には空でないアイテムの `RegistrySet` か、`RegistrySet.tag` で作ったアイテムタグを渡します。空気を指定すると `bad_argument` になります。API 1.107 より前のサーバーではタグも同様です。

`std.json` の `Json` を使った `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` は、Notes という名前の本を要求します。ほかに `ItemName`、`Lore`、`ItemModel`、`CustomModelData`、`PotionContents`、`PotionDurationScale` を指定できます。各条件は一度だけ指定してください。指定した各コンポーネントは既定値を含む実効値が一致する必要があります。ほかのコンポーネントが付いていても構いません。`recipe_register` はレシピ全体を検証します。

`calcite.recipes` には必要に応じて使えるヘルパーが 4 種類あります。いずれも `.json()` で `Json` を返します。ロード時に `.register(ctx)` を呼ぶと `recipe_register` でレシピを登録します。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` の `Cooker` には `Furnace`、`BlastFurnace`、`Smoker`、`Campfire` のいずれかを指定します。`ticks` は 1～32767、`experience` は 0～32767 です。焚き火では経験値を 0 にします。

`CraftingRecipe` には `CraftingGrid.Shaped(rows, keys)`、`Shapeless(ingredients)`、`Transmute(input, material, count)` のいずれかを使います。定形と不定形のレシピでは `GridIngredient` でアイテムタグやコンポーネントを照合できます。

石切台には `StonecuttingRecipe` を使います。`SmithingRecipe` には `SmithingResult.Transform(RecipeResult)` または `SmithingResult.Trim(pattern)` を指定します。装飾には `template`、`base`、`addition` の 3 組の入力がすべて必要です。調理、石切り、鍛冶、変換の材料には、Minecraft 標準のアイテム名を 1 つ以上含むリストを使います。タグは使えません。

`RecipeResult` には `item`、`count` と、省略可能な `components` を指定します。コンポーネントには `IngredientPart` の値を使います。サーバーは引き続きレジストリの項目、所有権、スタック上限、模様、レシピのサイズを確認します。`Transmute` の `count` は素材スロットの数で、1～8 です。完成品は個数を 1 にし、コンポーネントは付けられません。入力、素材、完成品に同じアイテムは使えません。`SmithingResult.Transform` の完成品も個数は 1 です。1 つのリストに同じアイテムを 2 回書くことはできません。

同じ名前のデータパックのレシピがあれば、そちらが優先されます。既定では、プラグインのリロード時に同じレシピを宣言する必要があります。

`plugin-reload-registry-policy=reconfigure` の場合は、`on_load` ですべてのレシピを宣言します。変更するレシピには同じ名前を使い、追加するレシピには新しい名前を付けます。削除するレシピは宣言から外します。リロードに成功すると、プラグインの順序は変わらず、レシピ本と開いているクラフト画面の出力プレビューが更新されます。サーバーがリロードを拒否した場合は、元のレシピが引き続き使われます。

読み取れない定義、8192 バイトを超える定義、256 バイトを超える名前、別の名前空間の名前は `bad_argument`、使用済みの名前は `conflict`、プラグインのレシピが 256 個、または全プラグインの合計が 1024 個を超えると `budget_exceeded`、読み込み後は `wrong_phase` で失敗します。

## バニラのレシピを変える {#changing-vanilla-recipes}

プラグインの[データパック](#in-a-data-pack)では、コードを書かずにバニラのレシピを変えたり削除したりできます。変えるには、同じパスのファイルを含めます。たとえば `data/minecraft/recipe/torch.json` は松明のレシピを置き換えます。プレイヤーがレシピを解除する方法は変わりません。

削除するには、`data/` の隣の `pack.mcmeta` に `filter` を加えます。レシピを解除する進捗も一緒に隠してください。その進捗はレシピを ID で指定していて、存在しないレシピを進捗が指定しているとサーバーは起動しません。

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` と `path` は正規表現で、文字列のどの部分にも一致します。ほかのファイルまで隠さないように `^` と `$` を付けます。フィルターは、プラグインのパックより前に読み込まれるすべてのパックで、一致するファイルを隠します。`below_world` を付けると、ワールドのパックが後から読み込まれるので、サーバーの管理者はデータパックでレシピを元に戻せます。サーバーが `pack.mcmeta` を読むのは、プラグインに `data/` フォルダーがあるときだけです。

## ルートテーブル {#loot-tables}

`loot_table_add(table, definition, flags)` は、プラグインの読み込み中にルートテーブルへプールを追加します。対象はバニラ、データパック、プラグイン自身のどのテーブルでもかまいません。`registries` と API 1.157 が必要です。

`definition` は `pools` だけを含む JSON テキストで、データパックのテーブルと同じ書き方をします。追加したプールは、テーブル自身のプールの後に、プラグインの読み込み順で抽選されます。サーバーは起動時と `/reload` のたびに、データパックを読み込むときに追加します。そのため、抽選時にプラグインのコードは実行されません。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

`flags` が 0 の場合、ワールドのデータパックが提供するテーブルはそのまま残ります。そこにも追加するには `LOOT_ADD_DATA_PACKS` を渡します。

使えない追加は除外され、理由がプラグイン名とともにログに記録されます。テーブルが存在しない場合、プールを読み取れない場合、存在しないものを参照している場合です。自分自身を含むテーブルのように、プラグインのプールが原因でデータパックを読み込めなくなる場合は、そのプラグインの追加がすべて除外されます。

既定では、プラグインのリロード時に同じ追加を同じ順序で宣言する必要があります。`plugin-reload-registry-policy=reconfigure` の場合は、新しい一覧が古い一覧を置き換え、テーブルは次の `/reload` で変わります。

追加があるサーバーは起動キャッシュを使わないため、起動に時間がかかります。各テーブルが次のテーブルを何度も参照する長い連鎖があると、読み込みが非常に遅くなることがあります。テーブルが 512 階層を超えるプールは除外されます。無効になったプラグインのプールは、次の `/reload` でなくなります。

テーブルが ID でないか 256 バイトを超える場合、定義が 8192 バイトを超えるか空でない `pools` のリスト以外を含む場合、その他のフラグを渡した場合は `bad_argument` で失敗します。プラグインの追加が 256 個、または全プラグインの合計が 1024 個を超えると `budget_exceeded`、読み込み後は `wrong_phase` で失敗します。

## 楽器とジュークボックスの曲 {#instruments-and-jukebox-songs}

`calcite.sounds` でデータパック用の JSON を作れます。パッケージ化する前に `song_file()` の結果を `data/bells/jukebox_song/chime.json` に保存します。楽器の場合は `Instrument<Json>` を `Instrument.json` に渡し、`data/bells/instrument/chime.json` に保存します。時間の単位は秒です。`registries` があれば、読み込み時に `register_sound` でサウンドイベントを登録できます。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

`live` があれば、`JukeboxSong.live` と `Instrument.live` は選択中のパックのうち、そのファイルを含む最優先のパックから読み込みます。ファイルがなければ `not_found` を返します。手元の JSON は `JukeboxSong.read` または `Instrument.read` で読み取ります。`ItemEdit` では `set_song` で曲のキーを指定し、`song_of` で有効なキーを取得します。`InstrumentRef.set` と `InstrumentRef.read` はアイテムに直接定義した `Instrument<Tag>` にも対応します。参照先はアイテムの作成時に検証されます。

## ブロックのサウンドセット {#block-sound-sets}

`BlockSoundSet` では、ブロックの破壊、歩行、設置、打撃、着地の音を個別に指定できます。いずれも省略可能で、`SoundEvent` を名前で参照するか、その場で定義します。`volume`（0.00001～10）と `pitch`（0.00001～2）の既定値はどちらも 1 です。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

`live` 権限があると、`BlockSoundSet.live` は指定したキーに対して最も優先度の高いファイルを読みます。ファイルがなければ `not_found` を返します。手元の JSON には `BlockSoundSet.read` を使います。この例の出力はデータパックの `data/minecraft/block_sound_set/amethyst_block.json` に保存します。定義を編集しても実行中のワールドは変わりません。キーでファイルを取得するだけでは、ブロックの状態がどのセットを使用するかは分かりません。

## データパックの中 {#in-a-data-pack}

プラグインの `data/` やほかのデータパックのファイルは、レシピ、タグ、ルートテーブル、進捗、エンチャント、ブロック変換で、プラグインのブロック、アイテム、コンポーネント、液体、エンティティの種類を ID で指定できます。

プラグインのデータパックはワールドのパックより後に読み込まれるので、プラグインのファイルが優先されます。Fabric の MOD のように、プラグインに含まれるものをワールドのパックが変えたり外したりできるようにするには、`plugins/<id>/` か `.calcite` バンドルのルートで、`data/` の隣に、`pack` と並べて `"calcite": {"below_world": true}` を書いた `pack.mcmeta` を置きます。すると、パックはバニラのすぐ後に読み込まれます。

プラグインの設定によって内容が変わるファイルは、プラグインの読み込み中に作れます。`data_pack_file(path, contents)` は、今回の起動の間だけ、ファイルをプラグインのデータパックに追加します。同じパスにプラグインが同梱するファイルがあれば、追加したファイルが優先されます。ワールド生成を変えるファイルは、`worldgen_config_offer` が返す設定から作ってください。これはワールドが保持している設定なので、後で誰かが設定を変えても、新しいチャンクが古いチャンクとつながります。

ワールドは、`minecraft:overworld` のようにディメンションの名前で提示された設定を保持しますが、`*` で提示された設定は保持しません。そのプラグインは、そのディメンションを生成するものとして扱われます。プラグインがない場合や、更新版が古いバージョンを [`continues`](worldgen.md) に挙げていない場合、サーバーはそのワールドで起動しません。この方法でファイルを追加できるのはネイティブで実行されるプラグインだけです。プラグイン自身のパックにリンクがある場合や、ファイルを追加する場所にフォルダーがある場合は、ログに記録され、パック全体が除かれます。その場合、このような設定を保持しているワールドも起動しません。

レシピの `type` には、プラグインが登録した `recipe_serializer` を指定できます。サーバーが確認するのは、ファイルが知っている種類を持つオブジェクトであることだけです。このレシピはレシピブックには出ませんが、進捗やレシピタグでは指定できます。ファイルは、プラグインが自分の [live インスタンス](live-instance.md#data-packs)から `live_resource` で読み取ります。

サーバーは、このようなレシピをかまどや石切台で作ることはありません。シリアライザーの定義に `crafting: 1b` があれば、Java の `CustomRecipe` と同じように、作業台、プレイヤー自身のグリッド、クラフターで作ります。そのとき、グリッドから何ができるかは、プラグインの live インスタンスが live 呼び出し `craft` で答えます。

- 入力は、中身の周りの空の行と列を除いたグリッドの幅と高さ（リトルエンディアンの `u32`）、レシピの ID、行ごとに並んだ各スロットのスタック（個数はすべて 1）です。ID と各スタックの前には、その長さがリトルエンディアンの `u32` で付きます。
- 応答は、グリッドからできるスタックです。合わなければ空で、次のレシピの番になります。
- 各スロットには、アイテムの `crafting_remainder` が残ります。

サーバーは応答を保持し、別のグリッドのとき、`/reload` の後、live インスタンスが新しく始まった後にだけもう一度尋ねます。そのため、応答は入力だけで決まらなければなりません。呼び出しにプレイヤーは付かず、プラグインが失敗すると何もできません。サーバーがまだ尋ねていないグリッドでは、`live_craft` はこれらのレシピを飛ばします。

状態をメモリに保持して毎ティック動くブロックとエンティティについては、[live インスタンス](live-instance.md)を参照してください。

## 独自のデータパック {#a-data-pack-of-its-own}

プラグインは、読み込み中にデータパックを作ることもできます。エンチャント、ダメージの種類、タグ、レシピ、ルートテーブルなど、データパックが持てるものなら何でも、どの名前空間にも入れられます。これは同梱のパックとは別の2つ目のパックで、`data_pack_put` でファイルを入れます。ネイティブと WASM のどちらのプラグインでも使えます。一方、`data_pack_file` は同梱のパックに追加するもので、ネイティブのプラグインでしか使えません。2つ目のパックは、ワールドのパックとプラグインの `data` フォルダーの後に読み込まれます。`/datapack list` では `plugin/<id>/made` と表示されます。プラグインを読み込むたびに作り直されるので、プラグインの設定に合わせられます。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

タグでは、ファイルに `"replace": true` がない限り、ほかのパックの内容が残ります。

| 呼び出し | 動作 | 失敗 |
| --- | --- | --- |
| `data_pack_put(path, contents)` | パックにファイルを入れるか、同じパスに渡したファイルを置き換えます。JSON は正しい JSON でなければなりません。内容はサーバーがパックを読み込むときに検証されます。 | `registries` がなければ `missing_capability`。コマンドを実行できる関数、構造物、ワールド生成、トライアルスポナー、関数のタグは、`console` がなければ `denied`。読み込み後は `wrong_phase`。パックが持てないパス、JSON でないテキスト、大きすぎるパックは `bad_argument` で、理由は `last_error` で分かります。 |
| `data_pack_read(folder)` | `tags/item` のようなフォルダーと、その中のフォルダーにある JSON ファイルを返します。ファイルの ID ごとにリストを持つ NBT コンパウンドで、各パックにあるファイルが最も下のパックから順に並びます。Minecraft のパック、ワールドのパック、このプラグインより前に読み込まれたプラグインのパックが対象です。 | `registries` がなければ `missing_capability`。読み込み後は `wrong_phase`。パックが持てないフォルダーは `bad_argument`。 |

サーバーの起動時にパックを読み込めない場合、サーバーは理由をログに記録し、プラグインを無効にして、プラグインなしで起動します。サーバーの実行中は、同じファイルを渡す場合にだけプラグインを再読み込みできます。そうでなければ再起動が必要です。

リファレンス（英語）：[レジストリ](../../../../../docs/plugins/api/registry.md)。
