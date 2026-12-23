---
title: レジストリ
description: プラグインの読み込み時にブロック、アイテム、エンティティの種類、レシピなどのレジストリエントリを追加する方法と、クライアントからの見え方。
---

# レジストリ

プラグインは読み込み中、ワールドが読み込まれる前に、ゲームのレジストリにエントリを追加します：ステート付きのブロック、アイテム、エンティティの種類などです。レジストリは追加のみです。カスタムエントリの数値 ID はそのレジストリのすべてのバニラのエントリの後に来るため、バニラの ID は動きません。また、セーブはエントリを名前空間付き ID で記録するため、プラグインの更新で番号が変わっても、ワールドはカスタムのブロックやアイテムを失いません。プラグインの読み込みが終わると、レジストリは固定されます。ただし、サーバー管理者が `plugin-reload-registry-policy=reconfigure` を設定していれば、[ライブリロード](reloading.md)でレシピ以外のエントリを追加できます。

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
| `@item(id, base:)` | フィールドとその既定値を定義のキーとするアイテム：`max_stack`（`i32`）、`components`（コンパウンドの SNBT を書いた `String`。例：`#"{'minecraft:rarity': 'rare'}"#`）、`block` と `base`（`String`）、`creative`（`bool`）。`base` はフィールドの代わりに引数でも指定できます。ほかの名前や型のフィールド、または 1 から 99 の範囲外の `max_stack` や ID ではない `block` や `base` のようにサーバーが受け付けない値があると、ビルドに失敗します。 |
| `@entity(id)` | 同じようにして作るエンティティの種類。キーは `template`、`display`（`String`）、`width`、`height`、`eye_height`（`f32`）、`category`（`String`）、`tracking_range`、`update_interval`（`i32`）、`fire_immune`、`summonable`（`bool`）、`data`（スロットのコンパウンドのリストの SNBT を書いた `String`）、`callbacks`（`List<String>`）。`data` のスロットの `codec` と、その `default` が合っているかどうかは、サーバーがプラグインを読み込むときに確かめます。 |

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

これらの呼び出しは、プラグインの読み込み中にグローバルインスタンスでのみ使えます。`recipe_register` は[専用の節](#recipes)で説明しています。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | `REGISTRY_*` のレジストリにエントリを追加し、そのハンドルを返します。`name` はプラグインの名前空間（プラグインの ID）に入ります：`lamp` と `lamps:lamp` は同じです。`definition` は下のキーからなる NBT コンパウンドです。 | `registries` がなければ `missing_capability`。読み込み後は `wrong_phase`。レジストリでないレジストリ、ID でない名前、別の名前空間にある名前、予約された名前（`minecraft` か `calcite` にあるもの、またはバニラにあるエントリ）、NBT コンパウンドでないか読み取れない定義、`modded_clients` がないときの `base` のないアイテム、`shown` がバニラのブロックステートでないブロック、または `modded_clients` がないときに、バニラのクライアントがサーバーの持つものと違うように予測するブロックは `bad_argument`。使用済みの名前は `conflict`。呼び出しに対して大きすぎる定義は `budget_exceeded`。 |
| `block_states_register(block, properties)` | カスタムブロックにステートを与え、最初のステートの ID を返します。残りのステートは混合基数の順で続きます。プロパティは名前順で、最後のプロパティが最も速く変わります。 | `missing_capability`。読み込み後、ステートがすでに与えられたブロック、または次のブロックが登録された後は `wrong_phase`。カスタムブロックでないハンドルは `bad_handle`。ほかのプラグインのブロックは `denied`。読み取れないプロパティ、バニラのブロックステートでない `shown`、または `modded_clients` がないときに、バニラのクライアントがサーバーの持つものと違うように予測するステートは `bad_argument`。`budget_exceeded`。 |

`properties` は次の要素からなるコンパウンドです：各プロパティの値のリストである `properties`、既定のステートの値である `default`、コンパウンドのリストである `states`。`states` の各コンパウンドは、一致するプロパティの値である `when` と、それらのステートが独自に持つ明るさ、形状、信号のブロックキーを持ちます。プロパティの名前と値は、コマンドが引用符なしで読める ASCII 英字、数字、`_`、`-`、`.`、`+` です。ブロックは 65,536 個までステートを持てます。`0`、`1`、`2` のように `i32` から 1 ずつ増える値は整数プロパティになり、`i32` に収まる必要があるため、2,147,483,647 以下から始まってそれを超える値は `bad_argument` で拒否されます。ブロックのステートは、同じキーで定義の中に書くこともできます。次のブロックが登録される前に与えてください：何も与えられなかったブロックのステートは 1 つです。

`id_resolve` は、バニラのエントリと同じようにカスタムエントリを名前で検索します。

## 登録できるもの {#what-can-be-registered}

| レジストリ | 定義のキー |
| --- | --- |
| `REGISTRY_BLOCK` | `template`（動作を受け継ぐバニラのブロック、既定値 `minecraft:stone`）、`shown`（バニラのクライアントに代わりに表示するバニラのステート、例えば `minecraft:oak_slab[type=top]`）、`hardness`、`resistance`、`sound`、`light` と `opacity`（0 から 15）、`collision` と `outline`（ブロックの 16 分の 1 単位の箱 `[x0, y0, z0, x1, y1, z1]` のリスト）、`weak`、`strong`、`conductor`（レッドストーン信号）、`replaceable`、`random_ticks`、`block_entity`、`item`、およびステート。 |
| `REGISTRY_ITEM` | `max_stack`（1 から 99、既定値 64）、`components`（スタックが別の指定をしない限りすべてのスタックが持つデータコンポーネント）、`block`（設置するブロック）、`base`（バニラのクライアントに代わりに見せるバニラのアイテム）、`creative`（クリエイティブのプレイヤーが作れるかどうか、既定値 true）。 |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`、`persistent`、`synced`。 |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`（置かれうるブロック）、`ticks`、`sync`（変更をチャンクのプレイヤーに送るかどうか）。 |
| `REGISTRY_ENTITY_TYPE` | `template`, カスタムの種類を知らないクライアントに表示するバニラの種類; `width` と `height`（どちらも有限で 0 以上。バニラの `marker` のように 0×0 も可）、`eye_height`、`category`、`tracking_range`（チャンク単位）と `update_interval`（ティック単位）、`fire_immune`、`summonable`、`data`（独自の同期データスロット）。 |
| `REGISTRY_FLUID` | `block`、`bucket`、`tick_rate`、`spread`（1 から 8）、`source_conversion`。 |
| `REGISTRY_MENU` | `slots`、`screen`。 |
| `REGISTRY_PARTICLE_TYPE` | `always_show`、`codec`。 |
| `REGISTRY_SOUND_EVENT` | `range`（聞こえる固定の距離）。 |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`。 |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`、`fallback`（バニラの引数の種類、既定値 `brigadier:string`）。 |
| `REGISTRY_MOB_EFFECT` | `category`（`beneficial`、`harmful`、`neutral` のいずれか）、`color`（`0xRRGGBB`）、`instant`。 |

エントリにないキーは既定値になり、ホストが知らないキーは保持されます。ブロックとエンティティの種類は `callbacks` も受け取ります。これはプラグインが代わりに処理するメソッドで、下で説明します。バイオーム、エンチャント、ダメージの種類など、ほかのすべてのレジストリは、定義を渡されたとおりに保持します。これはエントリのデータパックの内容で、ホストは確認しません。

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

遅延は 1 から 72000 ティックのリトルエンディアンの `u32` で、その時間が経ったときにブロックが同じステートのままなら、ブロックはもう一度ティックを受けます。それ以外の応答は呼び出しの失敗になり、失敗した呼び出しは何も変えません。

呼び出しはティックスレッドで、ブロックやエンティティのリージョンの中で、ティックの予算で実行され、`block_get`、`blocks_read`、`world_top_y` でそのリージョンのブロックを読み、`block_set` と `blocks_write` で設定し、そこにいるエンティティに[エンティティの呼び出し](entities.md#calls)を使えます。設定した内容は、すでに待っている呼び出しの後ろでキューに入ります。`use`、`break`、`interact` はプレイヤーの操作のときに実行されます。ブロックのほかのコールバックはそのレベルのキューに入り、それを引き起こしたステップ（予約されたティックやプレイヤーのパケットなど）が終わるときに、来た順に呼び出されます。それらが引き起こす呼び出しは、その後ろでキューに入ります。512 回を超えて続く呼び出しの連鎖はそこで止まり、サーバーは飛ばしたものをログに記録します。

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
    pub width: f32 = 1.0f32
    pub height: f32 = 1.0f32
    pub eye_height: f32 = 0.85f32
    pub summonable: bool = true
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

カスタムブロックは `block_entity` でブロックエンティティの種類を指定します。その種類を `ticks: 1b` にすると、登録したプラグインは、対象がティック可能な各ティックで、ブロックエンティティの順序どおりに呼び出されます。ターゲットは種類のエントリーハンドル、入力は `BLOCK_CALLBACK_TICK` に続く `BlockTickCall` で、応答は空にします。保存データには `block_entity_nbt_read` と `block_entity_nbt_merge` を使用します。既定の `sync: 1b` では、その種類のリマップかバニラ表示を持つクライアントに、変更データとチャンクの初期データが送信されます。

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

サーバーは、プラグインが `modded_clients` 権限を持たない限り `base` のないアイテムを拒否します。そのアイテムを追加する Mod を持つクライアントしか表示できないからです。

`components` で `enchantable` になっているアイテムには、`base` に付けられるエンチャントを付けられます。エンチャントテーブルと金床、`/enchant`、戦利品のどれでも同じです。`base: "minecraft:mace"` と `enchantable: {value: 15}` なら、`minecraft:density` は付けられますが `minecraft:sharpness` は付けられません。ベースに付けられるものをデータパックが変えると、アイテムでも同じように変わります。剣の見た目をしたメニューのボタンのように `enchantable` のないアイテムには、ベースを理由に付けられるものはありません。`supported_items` がアイテムやそのアイテムを含むタグを挙げているエンチャントは、ベースが何であっても付けられます。メイスのスマッシュ攻撃ができるのは `minecraft:mace` だけなので、それを強化する重撃は、メイスの見た目をしているだけのアイテムでは効果がありません。なぎ払い攻撃ができるのはアイテムタグ `minecraft:swords` に含まれるアイテムだけなので、範囲ダメージ増加もそうしたアイテムでしか効きません。

`max_damage` があり `max_stack` が 1 のアイテムは、`components` で別の値を指定しない限り、バニラと同じく `damage` が 0 で始まります。そのため耐久値が減って最後には壊れ、金床、砥石、クラフトグリッドで 2 つを合わせられ、耐久力と修繕も効きます。何で減るかはベースではなくアイテム自身の `components` で決まり、`weapon` があれば攻撃のたびに減ります。減らないようにするには `unbreakable: {}` を指定します。

ディスペンサーは、`base` をどう扱うかに関係なくプラグインのアイテムをドロップします。変えるには `components` で `dispense_behavior` を指定します。

クリエイティブモードでは、バニラと同じく `custom_data` はクライアントが書けるものです。そのためクリエイティブのプレイヤーは、ベースのスタックにマーカーを付けて任意のカスタムアイテムのスタックを作れます。サーバーはそれをカスタムアイテムに戻しますが、クライアントに送られないプラグイン自身のコンポーネントは付きません。`creative` が false（既定値 true）のアイテムはこの方法では作れません。サーバーはそれが入るクリエイティブのスロット操作を無視し、クリエイティブではそのアイテムやそれを含むスタックを動かすことも消すこともできません：クライアントにはそのスロットが送り直されます。

`custom_data` の `"calcite:item"` はサーバーのものです：`registry_register` はコンポーネントでこれを設定するアイテムの定義を拒否し、`item_make` はこれを設定するコンポーネントを拒否します。

## レシピ {#recipes}

`recipe_register(name, definition)` は、プラグインの読み込み中にレシピを追加します。`definition` はデータパックのレシピと同じ形式の JSON テキストで、`type` は省略せずに書きます。`registries` が必要です。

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

同じ名前のデータパックのレシピがあれば、そちらが優先されます。レシピの変更や追加にはサーバーの再起動が必要で、ライブリロードは拒否されます。

読み取れない定義、8192 バイトを超える定義、256 バイトを超える名前、別の名前空間の名前は `bad_argument`、使用済みの名前は `conflict`、プラグインのレシピが 256 個、または全プラグインの合計が 1024 個を超えると `budget_exceeded`、読み込み後は `wrong_phase` で失敗します。

リファレンス（英語）：[レジストリ](../../../../../docs/plugins/api/registry.md)。
