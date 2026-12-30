---
title: live インスタンス
description: ネイティブプラグインのメモリを開始からアンロードまで保持し、サーバースレッドでワールド、エンティティ、プレイヤーをその場で変更する方法と、注意すること。
---

# live インスタンス

`live` 権限を持つプラグインには、live インスタンスが 1 つあります。これは、呼び出しと呼び出しの間もメモリに残る、プラグイン自身の値です。サーバーはこれをサーバースレッドで呼び出し、`live_*` 関数で変えたものはその場で変わるので、次の行ではもう新しいブロック、エンティティ、スタックを読み取れます。1 つの変更が同じティックの中で次の変更につながるような、独自の機械、ネットワーク、乗り物を持つ MOD のためのものです。

持てるのは、SDK 1.22 以降でビルドしたネイティブプラグインだけです。`abi.live_call` には SDK のネイティブ部分が必要です。それ以外のプラグインに `live` が許可されていると、サーバーはそのプラグインを読み込みません。

## 使いどころ {#when-to-use-one}

| live インスタンスを使うもの | 通常の API を使うもの |
| --- | --- |
| 状態を構造体として保持し、毎ティック計算するブロックとエンティティ。 | コマンド、チャット、権限、経済、保護など、イベントに反応して終わるプラグイン。 |
| 1 ティックの中でスタックを 5 つのコンテナに通すような、前の変更の結果で決まる変更。 | 呼び出しの終わりまで待てる変更。`block_set` や `blocks_write` を使います。 |
| ブロックが何かをする前の、あらゆるブロックのあらゆる使用のように、イベントにはないきっかけ。 | プレイヤーの行動の取り消しや変更。[イベント](events.md)とその優先度を使います。 |
| 独自のスロットを持つメニューと、独自の MOD を入れたクライアント。 | バニラのクライアントでのチェストメニューとダイアログ。[インベントリ](inventories.md)を使います。 |

次の点でも、通常の API のほうが優れています。

- 失敗したハンドラーは何も変えません。失敗した live 呼び出しがすでに変えたものは、変わったままです。
- ハンドラーにはティックの予算があるので、遅いプラグインは止められます。live 呼び出しは、サーバーを 1 分間待たせることがあります。
- [`@save`](data-and-config.md) で持つレコードは自動で保存されます。live インスタンスがメモリに持つものは、書き出さなければ失われます。
- ハンドラーの実行中は、できるところではティックのほかの処理が進みます。live 呼び出しの間は、ティックの残りが待ちます。
- プラグインを [WebAssembly](wasm.md) としてもビルドできます。

live インスタンスを持つプラグインでも、通常の API の大部分を使えます。[通常の API](#the-ordinary-api) を参照してください。

## 例 {#example}

クリスタルを使うと、1 回の呼び出しで、その上に最大 8 ブロックの高さのガラスの柱が伸びます。インスタンスは、開始してから伸ばしたブロックの数を覚えています。

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

[live showcase サンプル](../../../../../plugins/samples/live_showcase/live_showcase.calx)はさらに進んだ例です。毎ティック動き、数値を保存し、隣のブロックに渡し、コンパレーターに見せる、ブロックエンティティ付きのブロックです。

## 権限とマニフェスト {#capability-and-manifest}

`plugins/<id>.toml`、またはバンドルの `plugin.toml` で `live` を要求します。

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` は、すべての `live_*` 関数を対象とします。ほかの関数には、いつもどおりそれぞれの権限が必要です。ブロックとアイテムの登録には `registries`、独自の MOD を入れたクライアントだけが知るブロックやメニューと、そのクライアントへのペイロードには `modded_clients`、`async_file` には `files` が必要です。

`require-trusted-plugins=true` のときは、運営者がプラグインを `trusted-plugins` に載せるか、`live` を許可する必要があります（[権限](capabilities-and-budgets.md#capabilities)）。権限がなくてもプラグインは読み込まれますが、サーバーは live インスタンスを呼び出しません。運営者に知らせるには、`part_load` で `has_capability(CAP_LIVE)` を確認します。`has_feature(FEATURE_LIVE)` は、サーバーが live インスタンスに対応しているかどうかを返します。これは ABI 1.22 で加わりました。

`calx.toml` では、`LiveInstance` と `live_call` を含む `calcite.abi` モジュールの使用をパッケージに許可します。

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## 受け取る呼び出し {#the-calls-it-gets}

`abi.live_call` は呼び出しをインスタンスに渡し、最初の呼び出しのときに `create` でインスタンスを作ります。live 呼び出し用の属性はないので、どの種別の呼び出しを渡すかはパートの `part_call` が選びます。それ以外には `none` を返すと、プラグインのほかのパートに届きます。

| 種別 | 届くとき | `live_*` 関数 |
| --- | --- | --- |
| `CALL_KIND_LIVE` | サーバーがすべての live インスタンスに知らせること。ターゲットは `LIVE_CALL_*` の番号です。 | 使えます |
| `CALL_KIND_CALLBACK` | プラグインのブロック、アイテム、エンティティの種類の[コールバック](registries.md#callbacks)。ターゲットはその種類のレジストリエントリです。入力はコールバックのビット（リトルエンディアンの `u32`）と、それに続くレイアウトです。 | 使えます |
| `CALL_KIND_COMMAND` | スコープ `live` で登録したコマンド。 | 使えます |
| `CALL_KIND_EVENT`、`CALL_KIND_TASK`、`CALL_KIND_MESSAGE`、`CALL_KIND_ASYNC` とそのほか | ほかのプラグインと同じです。インスタンスのメモリは使えますが、呼び出しはリージョンかグローバルのスコープです。 | 使えません、`wrong_scope` |

ワールド生成の呼び出しと生のパケットのフレーム（`CALL_KIND_FRAME`）は別の場所で実行され、インスタンスを使えません。渡さないでください。

コマンドは、[`command_spec`](commands-and-permissions.md) のスコープを `"live"` にすると live インスタンスに届きます：`command_spec([String("crystals")], [], -1, "", "live")`。コンソールとプレイヤーが実行できます。`@command` ではできません。

### live 呼び出し {#live-calls}

| 呼び出し | いつ | 応答 |
| --- | --- | --- |
| `LIVE_CALL_START` | ワールドが開いた後、またはインスタンスが開始し直すとき。常に最初の呼び出しです。 | |
| `LIVE_CALL_RELOAD` | データパックが読み込み直されました。タグとレシピを読み直してください。 | |
| `LIVE_CALL_LEVEL_TICK` | ワールドのブロックエンティティがティックを終えました。 | |
| `LIVE_CALL_TICK_END` | すべてのワールドがティックを終えました。 | |
| `LIVE_CALL_CHUNK_LOAD`、`LIVE_CALL_CHUNK_UNLOAD` | プラグインのブロックエンティティがあるチャンクが完全に読み込まれたとき、またはそうでなくなったとき。 | |
| `LIVE_CALL_CHUNK_WATCH` | そのようなチャンクがプレイヤーのクライアントに送られる直前。 | |
| `LIVE_CALL_SAVE`、`LIVE_CALL_STOP` | サーバーがすべてを保存する直前。サーバーが止まるときやプラグインがリロードされるときは、その後に `stop` が来ます。 | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | サーバーがプラグインのブロックエンティティに NBT を入れました。 | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | サーバーがブロックエンティティを読み取る直前。 | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`、`/fill`、構造物が、`shape` コールバックを持つブロックを置くとき。 | その場所でのステート。 |
| `LIVE_CALL_USE_BLOCK`、`LIVE_CALL_ITEM_USE_ON`、`LIVE_CALL_ITEM_USE`、`LIVE_CALL_USE_ENTITY`、`LIVE_CALL_ATTACK_BLOCK`、`LIVE_CALL_ATTACK_ENTITY` | プレイヤーのクリック。何かが起きる前です。`use_block`、`item_use`、`use_entity` と攻撃は、どのブロック、アイテム、エンティティでも届きます。`item_use_on` はプラグイン自身のアイテムで届きます。 | 処理したなら 1 のバイト。`use_block` は 2 も受け付けます。リファレンスを参照してください。 |
| `LIVE_CALL_BLOCK_MINED`、`LIVE_CALL_ENTITY_HIT` | プレイヤーがブロックを壊したとき、または生きているエンティティを攻撃したとき。 | |
| `LIVE_CALL_PROJECTILE_HIT` | 飛び道具がブロックに当たったとき。プラグインのブロックに `projectile` コールバックを持つものがある場合だけです。 | |
| `LIVE_CALL_MENU_CLICK`、`LIVE_CALL_MENU_BUTTON`、`LIVE_CALL_MENU_CLOSE` | プレイヤーがプラグインのメニューを使ったとき。 | |
| `LIVE_CALL_PLAYER_JOIN`、`LIVE_CALL_PLAYER_LEAVE` | プレイヤーがワールドに入ったとき、または退出する直前。 | |
| `LIVE_CALL_PAYLOAD` | クライアントが、プラグインの名前空間のチャンネルでペイロードを送ったとき。 | |
| `LIVE_CALL_ENTITY_LOAD`、`LIVE_CALL_ENTITY_UNLOAD`、`LIVE_CALL_ENTITY_SAVE`、`LIVE_CALL_ENTITY_SEEN`、`LIVE_CALL_ENTITY_DISMOUNT` | プラグインの種類のエンティティが現れたとき、いなくなったとき、保存される直前、プレイヤーの視界に入ったとき、乗り手が降りたとき。 | 後ろの 3 つは[エンティティ](#entities)を参照してください。 |
| `LIVE_CALL_ENTITY_TICK`、`LIVE_CALL_ITEM_COME` | `live_entity_watch` で求めたもの。 | |
| `LIVE_CALL_LIVING_DROPS` | モブが死んだとき。 | 1 のバイト、続いて本来のドロップの代わりに落とすスタック。 |
| `LIVE_CALL_CONTAINER_READ`、`LIVE_CALL_CONTAINER_MAY`、`LIVE_CALL_CONTAINER_FITS`、`LIVE_CALL_CONTAINER_SET` | ホッパー、ドロッパー、クラフターがプラグインのブロックを使うとき。 | [コンテナ](#containers-and-stacks)を参照してください。 |
| `LIVE_CALL_MAP_MARK_CHECK` | プラグインの印がある場所で地図が描き直されたとき。 | [地図の印](#marks-on-maps)を参照してください。 |
| `LIVE_CALL_CRAFT` | クラフトのグリッドを、プラグインのレシピの種類と照合するとき。 | [データパック](registries.md#in-a-data-pack)を参照してください。 |

各呼び出しの入力は[リファレンス](../../../../../docs/plugins/api/types.md#livecall)にあります。`BlockUseCall` や `LiveMenuCall` のように SDK にレコードがある入力は、その `read(input, at)` で読み取ります。ほかは `std.bytes` の `u32_le` と `u64_le` で読み取ります。プラグインが何も応答しなければ、サーバーはプラグインがないものとして進むので、応答があるときだけ `invocation_output` を呼び出してください。応答がプラグインが処理したかどうかで始まるものでは、それは 1 バイトです。

チャンクの入力は、ワールドとチャンクの 16 バイトと、それに続くブロックエンティティごとの 16 バイトです。

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## インスタンスの一生 {#the-life-of-an-instance}

1. **読み込み。** `part_load` は、どのワールドも開いていないうちに、通常のヒープで実行されます。ブロック、アイテム、コマンド、チャンネルはここで登録します。ここでメモリに持ったものは、インスタンスには届きません。
2. **開始。** ワールドが開くとインスタンスが作られ、`start` を受け取ります。続いて、プラグインのブロックエンティティがある読み込み済みチャンクごとに `chunk_load`、プラグインの種類のエンティティごとに `entity_load`、プレイヤーごとに `player_join` が届きます。
3. **実行。** ティック、コールバックなど。
4. **停止。** プラグインが開いているメニューは閉じられ、各メニューに `menu_close` が届くので、カーソルが持っているものはプレイヤーに戻せます。その後に `save`、続いて `stop` が、最後の保存の前に届きます。メモリはサーバーとともに解放されます。

事前に準備された `/restart` は、ワールドを新しいプロセスに引き渡します。古いインスタンスはその前に `save` を受け取りますが、`stop` は受け取りません。新しいプロセスは自分のインスタンスを開始します。再起動に失敗した場合、古いインスタンスはメモリ上の内容をすべて保ったまま続行します。プレイヤーはゲームに残り、プラグインの MOD を入れているプレイヤーのチャンネルと ID もそのまま使われます。プラグインが登録する内容や `pack_registry_send` が送った内容が変わった場合は、全員が再設定され、短いロード画面が表示されます。

`/plugin reload` はインスタンスを置き換えます。古いインスタンスは、サーバーが止まるときと同じように、開いているメニューの `menu_close`、エンティティの `entity_save`、`save`、`stop` を受け取ります。その後、`on_unload` がインスタンスなしで、通常のヒープで実行されます。新しいインスタンスは、パートが渡せばグローバルスコープで種別 `CALL_KIND_RELOAD` の呼び出しを受け取り、続いて `start` と、再起動の後と同じように、すでにあるものすべての `chunk_load`、`entity_load`、`player_join` を受け取ります。古いバージョンが止まった後で新しいバージョンが断られると、古いインスタンスのメモリはまだ残っていて、もう一度 `start` などを受け取ります。ですから、`start` ですべてを空にしてください。ブロックを登録するプラグインは、[リロードの規則](reloading.md#when-its-refused)が許す場合だけリロードできます。

### ティック {#ticks}

`level_tick` は、ブロックエンティティのティックのすぐ後に、ワールドごとに順に届きます。`/tick freeze` でティックが止まっている間と、300 ティックの間だれもおらず、チャンクを強制的に読み込むものもないワールドでは届きません。`tick_end` は、止まっていてもいなくても、毎ティック 1 回届きます。機械は `level_tick` で動かします。変わったものの送信と、ファイルの読み取り結果の受け取りは `tick_end` で行います。

読み込まれたチャンクがすべてティックするわけではありません。`live_chunk_state` はビットを返します。1 は完全に読み込み済み、2 はブロックがティックする、4 はエンティティがティックするという意味です。バニラと同じように、ブロックエンティティが動く前に 2 を確認してください。

`live_chunk_pause` はチャンクを止めます。待機中のアリーナや、だれもいない保護区画などに使えます。プレイヤーは引き続きチャンクを見たり、歩いたり、変更したりでき、止まっている乗り物から降りることもできます。エンティティ、ブロックエンティティ、予約ティック、ランダムティックは止まります。モブは自然にも、襲撃部隊のパトロール、ファントム、ネコ、ゾンビの包囲、行商人としてもスポーンしません。すでにいるモブはデスポーンしませんが、モブの上限には引き続き数えられます。ワールドの次のティックから有効になり、その間 `live_chunk_state` は、どのプラグインが止めたかにかかわらず 8 のビットを含みます。このビットは読み込まれていないチャンクでも立つことがあるので、読み込み済みかどうかは結果が 0 かどうかではなく 1 のビットで確認してください。中のものを一度もティックさせたくないときは、読み込まれる前に止めてください。

止まっているチャンクの中のものは、プレイヤーを除き、ぶつかってきたものにも爆発にも押されません。モブはダメージのクールダウンを保つため、一度攻撃を受けると、同じ強さの攻撃はチャンクが再開するまで効きません。そこに落としたアイテムは、チャンクが再開するまで拾えません。落下中のアイテムや矢はクライアントが独自に動かし続けるので、プレイヤーには飛び続けて見えることがあります。1 つのプラグインが止められるのは、読み込まれていないものも含めてワールドごとに 65,536 チャンクまでです。それを超えると `live_chunk_pause` は `budget_exceeded` を返します。

チャンクが再び動き出すと、予約ティックとホッパーは止まったときの残り時間から続くので、レッドストーンの順序と間隔は変わりません。トライアルスポナーや宝物庫のクールダウンのように、ゲーム時刻で保存されているものは、その間も進みます。ほかのプラグインの保護は停止を妨げません。呼び出しが失敗してインスタンスが作り直されても、リロードしても停止は続くので、新しいバージョンが止めておきたくないかもしれないものは `stop` で再開してください。保存はされないので、`start` でもう一度設定してください。

### チャンク {#chunks}

`chunk_load` と `chunk_unload` は、プラグインのブロックエンティティがあるチャンクでだけ届きます。`chunk_load` では、それぞれを `live_block_entity_read` で読み取ります。保存されないもの、つまり `live_signal_set` の信号と `live_block_boxes` の箱を設定し直してください。`chunk_unload` では、変わったものを書き出し、ブロックエンティティを忘れます。呼び出しの間、ブロックエンティティはまだ読み書きできますが、チャンクのブロックはすでに `not_found` を返します。

チャンクより長い構造物や機械は、一部だけが読み込まれていることがあります。`live_block_get` と `live_blocks_read` は、完全には読み込まれていないチャンクに `not_found` を返します。それは空気ではありません。チャンクが読み込まれてから、もう一度確認してください。

### 保存 {#saving}

メモリは保存されません。保存されるのは次のものです。

| 何 | どこ |
| --- | --- |
| ブロックの状態 | そのブロックエンティティ。`live_block_entity_write` を使います |
| エンティティの状態 | エンティティ。`live_entity_keep` を使います |
| 地図の印 | 地図。`live_map_mark` を使います |
| プラグイン自身のもの | `data_write` のレコード、または `async_file` のファイル |

ブロックエンティティを毎ティック書き込むと遅くなります。変わったと印を付けておき、求められたとき、つまり `save`、`stop`、`chunk_unload`、`chunk_watch`、`block_entity_read` で書き込んでください。最後のものによって、`/data get block` と `/clone` が今の状態を見られます。

`data_write` は、それを含む呼び出しが失敗しなかったときだけ有効です。サーバーは止まるときに、まだ進行中のファイル操作を取り消すので、ファイルの書き込みを `stop` まで残さないでください。

### 障害 {#faults}

パニックを起こした呼び出しや予算を使い切った呼び出しは止められ、インスタンスのメモリは解放されます。`live_*` 関数でワールドに加えた変更は残ります。通常の API に求めたものは破棄されます。開いていたメニューは閉じられます。次の呼び出しで新しいインスタンスが作られ、上のとおりに開始します。たいていは同じティックの中、予算を使い切った呼び出しの後なら次のティックです。イベントとタスクもインスタンス内で実行されるため、それらのどれかが失敗した場合も同じようにインスタンスが終了し、保持していたものは `save` なしで失われます。

負のステータスを返した呼び出しも障害ですが、メモリは解放されません。同じインスタンスが、もう一度 `start`、`chunk_load` などを受け取ります。ですから、`start` ですべてを空にしてください。そうしないと、ブロックエンティティがそれぞれ 2 つずつになります。それよりも、負のステータスを返さないでください。例のように、エラーをログに記録して 0 を返します。

60 秒間に 5 回障害が起きると、プラグインはサーバーが再起動するまで[無効](capabilities-and-budgets.md#faults)になります。そのとき、呼び出しはもう実行されないので、インスタンスは `save` も `stop` も受け取りません。ブロックエンティティ、エンティティ、レコードに書き込んでいなかったものは失われます。ブロックは残りますが、何もしません。エンティティも残りますが、`live_entity_spawn_data` を使った種類のものは、クライアントがすでに持っている場合と、エンティティが読み込まれてから `when_seen` なしでペイロードが渡されていた場合を除き、その MOD を入れたクライアントにはもう送られません。

## 変更が引き起こすこと {#what-a-change-sets-off}

サーバーは、プラグインのブロックのコールバックをキューに入れ、それを引き起こしたステップ（プレイヤーのパケット、コマンド、予約されたティック）が終わるときに順に呼び出します。関数では、コマンドの 1 つ 1 つがステップです。live 呼び出しの中で別の live 呼び出しはできないので、プラグイン自身の変更が引き起こしたものも待ちます。受け取る方法は 2 つあります。

- 変更のすぐ後に、呼び出しの中で `live_event` を使って取り出します。待っているもののうち最初の 1 つを返します。8 バイトのターゲットと、コールバックが受け取るはずの入力で、残りがなければ空です。ワールドはその順番で、同じワールドの中では古いものから来ます。ターゲットが 0 なら、プラグインのエンティティから乗り手が降りたこと、つまり `LIVE_CALL_ENTITY_DISMOUNT` で、その入力が続きます。
- そのままにします。取り出さなかったものは、呼び出しが終わってから、それぞれ別の呼び出しとして届きます。ダメージを受ける落下の `fall_on` は、サーバーが応答を待つので、いつもこの形で届きます。

`drops` はブロックの `remove` より前に届くので、サーバー自身のブロックエンティティはもうなくても、インスタンスにはそれについて持っていたものが残っています。`live_event` で取り出したときは応答しません。`live_item_spawn` で自分でスタックを落としてください。別の呼び出しとして届いたときは、スタックで応答します。

取り出すと、バニラの順序が保たれます。バニラでは、`setBlock` の後には、隣のブロックはもう知らされています。

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

どちらの場合も、そのときにはブロックが別のものになっていたり、なくなっていたりすることがあるので、何かする前に確かめてください。コールバックが示すエンティティも、同じティックの中でいなくなっていることがあり、そのときは読み取れません。

互いに引き起こし合うコールバックの連鎖は、1 つのワールドで 512 回に達すると、ログに警告を残して止まります。

届くのは、ブロックの定義の `callbacks` に並べたコールバックだけです。そこに `neighbor` がないブロックには、隣のブロックのことは知らされません。

次のものも、引き起こした呼び出しの後に届きます。その呼び出しが加えたり取り除いたりしたエンティティの `entity_load` と `entity_unload`、ほかの原因で閉じたメニューの `menu_close`、倒したモブの `living_drops` です。`live_menu_close` と、`live_block_entity_write` が書き込んだものは、プラグインには知らされません。

## ブロック {#blocks}

位置は、ワールドのハンドルに続く 3 つの `i32` です。ワールドは、ほとんどの呼び出しに付いてきます。`live_worlds` は一覧を返し、`world_by_name("minecraft:overworld")` は 1 つを見つけます。

| 関数 | すること |
| --- | --- |
| `live_block_get`、`live_blocks_read` | 1 つのステート、または最大 4,096 ブロックの箱を読み取ります。 |
| `live_block_set` | バニラの `setBlock` のように、`BLOCK_UPDATE_*` フラグ付きでステートを設定します。何も変わらなければ false を返します。 |
| `live_block_break` | パーティクルと音を出し、求めればドロップも出して、ブロックを壊します。 |
| `live_block_update` | ブロックが変わったことを、`LIVE_UPDATE_*` に応じて、隣のブロック、コンパレーター、クライアントに知らせます。 |
| `live_block_shape`、`live_survives` | あるステートが別のステートの隣で何になるか、その場所に存在できるか。 |
| `live_block_boxes` | 定義に `own_shape` があるブロックに、個別の衝突判定と輪郭の箱を与えます。ステートの `collision` が空なら輪郭だけになり、ものはそのまま通り抜けます。 |
| `live_signal`、`live_signal_set` | レッドストーン信号を読み取り、プラグインのブロックが出す信号を設定します。 |
| `live_tick_schedule`、`live_fluid_tick` | その場所のブロックや液体のティックを予約します。ブロックは最大 72,000 ティック先までです。 |
| `live_block_entity_read`、`live_block_entity_write`、`live_block_entity_client` | ブロックエンティティの保存データと、クライアントが受け取るもの。 |
| `live_sign_editor`、`live_sign_editor_set` | 読み込み済みの看板の編集予約を確認、設定、解除します。予約しても画面は開かず、予約はメモリ内にのみ保持されます。送信されたテキストには引き続きサーバーのチェックが適用されます。編集画面は、プレイヤーが看板をクリックするか、プラグインが `raw_packets` でパケットを送ると開きます。 |
| `live_chunk_state`、`live_chunk_watchers` | チャンクがどこまで読み込まれているか、だれに見えているか。 |
| `live_chunk_pause` | チャンクを止める、または再開する。 |
| `live_drops`、`live_tree` | ブロックが何を落とすか、苗木が何に育つか。 |
| `live_block_projectile` | バニラのブロックを飛び道具に反応させます。 |
| `live_block_placed` | ベッドのもう半分のように、ブロックが置かれた後にすることをします。`live_block_set` の後に呼び出してください。 |

すでにあるステートで `live_block_set` を呼び出しても、何も起きません。同じブロックの別のステートにすると、ブロックエンティティは残り、`remove` は呼ばれませんが、バニラの `onPlace` と同じく `place` は届きます。`place` では、そのブロックをもう知っているかどうかを確かめるか、`BLOCK_UPDATE_SKIP_ON_PLACE` を渡してください。

`remove` の呼び出しの `moved` に `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` があるときは、ブロックエンティティが持っていたものを何も落とさないでください。`/setblock`、`/fill`、`/clone`、ピストンは、`destroy` のときを除き、このようにブロックを取り除きます。`BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` を付けた `live_block_set` も同じです。

`live_signal_set` の信号は、ブロックのステートの信号に置き換わります。`weak` と `strong` は面ごとに 4 ビットで、面 0（下）が最下位です。`analog` はコンパレーターが読み取る値で、0 から 15、なしなら -1 です。コンパレーターがブロックを見るには、定義に `analog: 1b` が必要です。この関数はどこにも知らせないので、後で `LIVE_UPDATE_NEIGHBORS` か `LIVE_UPDATE_COMPARATORS` を付けて `live_block_update` を呼び出してください。

### ブロックエンティティ {#block-entities}

ブロックは `block_entity` でブロックエンティティの種類を指定し、種類は `blocks` でブロックを指定します。ブロックエンティティは、サーバーがブロックと一緒に作り、取り除くので、自分で作るものはありません。インスタンスは、ワールドと位置ごとに自分の構造体を持ちます。

`live_block_entity_write` は、保存データとクライアントが受け取るデータを、それぞれ名前のないバイナリ NBT のコンパウンドで受け取ります。空のバイト列なら、その部分はそのままです。書き込みのたびにコンパウンド全体が置き換わるので、すべてを書き込んでください。`send` を付けると、そのチャンクが見えている全員に、クライアントの部分がすぐに送られます。

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

コマンド、構造物、アイテムは、確認なしにブロックエンティティに NBT を入れます。`block_entity_data` がそれを知らせ、ワールド、位置、ステートの 24 バイトの後にデータが続きます。これは `place` の後に届きますが、`strict` 付きの `/setblock` と `/fill` は `place` を省くので、知らないブロックエンティティはここでも受け入れてください。API 1.173 からは、別のプラグインの `live_block_entity_write` も同じように知らされ、その `live_block_entity_read` は先に `block_entity_read` で尋ねます。そのため、ブロックを動かすプラグインは、メモリに保持している内容も一緒に運べます。

### スポナー {#spawners}

API 1.158 から、読み込み済みのモンスタースポナーは `LiveSpawner.read`（`live_spawner`）、スポナー付きトロッコは `read_cart`（`live_cart_spawner`）で読み取れます。`player_in_range` は条件を満たすプレイヤーがいるかを調べます。ゲームルールの値は `spawner_blocks_work` で別に確認できます。この例では残り時間が 200 ティック未満なら 200 ティックまで延ばします。リセット待ちの状態は変えません。

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

同じ対象に `edit`（`live_spawner_edit`）または `edit_cart`（`live_cart_spawner_edit`）を使います。どちらも変更した数値だけを送り、変更がなければ false を返します。`next_spawn` または `potentials` を変更していると、`edit` は `bad_argument` で失敗します。

`LiveSpawner.reset`（`live_spawner_reset`）と `reset_cart`（`live_cart_spawner_reset`）は待ち時間をすぐに設定します。重みが正の候補があれば次のスポーンを抽選します。リセットはイベント 1 を送り、スポーンは試みません。保護によって編集やリセットが拒否されると `conflict` を返します。別のリージョンが処理しているトロッコも、読み取りだけの場合を含めて `conflict` を返します。対象が読み込まれていないか、スポナーでなければ `not_found` を返します。

`LiveTrialSpawner.read`（`live_trial_spawner`）はトライアルスポナーの読み取り専用です。`normal` と `ominous` はそれぞれ有効なルール `rules`、その取得元 `source`、保存されていればキー `key` を返します。`TrialSource.Missing` は、ブロックが読み込まれている間にリロードで項目がなくなったことを示し、代替のルールが適用されます。ブロックの読み込み時に存在しなかった名前は `Default` になります。今後のバージョンで増えた取得元は `Other` になります。`can_spawn` は難易度とゲームルールだけを調べます。3 つの読み取りはいずれも、データが 1 MiB を超えると `budget_exceeded` を返します。

## エンティティ {#entities}

| 関数 | すること |
| --- | --- |
| `live_entities`、`live_entity` | 箱の中のエンティティを `LIVE_ENTITIES_*` の種別で、または 1 体を、`LiveEntity` として返します。 |
| `live_entity_by_uuid`、`live_entity_numbered` | UUID で、またはクライアントのパケットが示すネットワーク ID で 1 体を見つけます。 |
| `live_player_hook`, `live_hook_pull` | プレイヤーの釣り針を探し、糸を巻き取らずに引きます。何も掛かっていない場合は false を返します。 |
| `live_hook_retrieve` | 手 0 または 1 の釣竿で今回の針を回収します。釣果を処理し、耐久値の消費量を返します。必要なら自分で耐久値を減らしてください。新たに針を投げることはありません。音は鳴りません。 |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | キャストを読み取る、魚が来るまで、食いつくまで、または逃げるまでの時間を変える、魚を待つところからやり直す、またはその後の待ち時間を引く範囲を選びます。[釣竿のキャスト](entities.md#fishing-casts)を参照してください。 |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | 飛び道具を読み取る、矢を直接変更する、または対象候補を調べます。 |
| `live_entity_spawn`、`live_item_spawn`、`live_entity_remove` | エンティティを加える、スタックを落とす、エンティティを取り除く。 |
| `live_entity_place`、`live_entity_move`、`live_entity_motion`、`live_entity_level` | ある場所に置く、ブロックが許すところまで動かす、速度を設定する、別のワールドに移す。 |
| `live_entity_set` | `LIVE_FIELD_*` の数値を 1 つ設定します。ハート半分単位の体力、ティック単位の炎、ブロック単位の落下距離など。 |
| `live_entity_get` | 釣り針の `LIVE_FIELD_FISHING_MAX_DISTANCE`、以下の運動フィールドのいずれか、または[モブが何をしているか](entities.md#mob-states)を読み取ります。その他の値は `live_entity` と `live_entity_read` を参照してください。 |
| `live_mob_link`、`live_mob_link_set` | モブが結び付いている、または狙っているエンティティです。カエルの舌が狙う相手、キャラバンで前後にいるラマ、群れがついていく魚、モブのターゲット、ウィザーのそれぞれの頭が狙う相手などがあります。 |
| `live_mob_spot`、`live_mob_spot_set` | モブが覚えているブロックです。アレイのジュークボックス、コウモリの行き先、イルカの宝などがあります。対応する型は[モブの状態](entities.md#mob-states)にあります。 |
| `live_entity_read`、`live_entity_write` | 保存データを、`/data` と同じように読み取り、マージします。ほかの関数より遅くなります。 |
| `live_entity_kept`、`live_entity_keep` | どのエンティティにも持たせられる、プラグイン自身のデータ。エンティティと一緒に保存されます。 |
| `live_entity_hurt`、`live_entity_attacked`、`live_entity_effect`、`live_entity_event`、`live_entity_swing` | ダメージを与える、攻撃の後に起きることをする、効果を与える・取り除く、イベントをクライアントに送る、腕を振らせる。 |
| `live_entity_sounds` | `calcite.sounds` の `EntitySounds.read(ctx, who)` は無音のエンティティでも設定された音を読み取ります。最後の引数にダメージの種類を渡すと被ダメージ音を調べられます。`fall(5)` は大きな落下音を選びます。 |
| `live_entity_hurt_animation` | ダメージを与えずに被弾の演出をすぐに表示します。引数は `entity_hurt_animation` と同じです。 |
| `live_entity_ride`、`live_entity_riders`、`live_entity_seat`、`live_entity_held` | 乗ること、乗っているもの、乗り手が座る位置。 |
| `live_raider`、`live_raider_join`、`live_raider_leave` | 襲撃 ID を使う前に `raid_status` を確認してください。別の襲撃に参加するには先に離脱してください。近くの襲撃に再び参加させないようにするには、`live_raider_leave` に false を渡します。襲撃者の位置か襲撃の中心の保護ルールで変更が拒否されることがあります。 |
| `live_raids`、`live_raid_heroes`、`live_raid_set` | ワールドの襲撃、そこで戦った人、襲撃の予感のレベルやウェーブの数を扱います。`calcite.raids` の `Raids` は ID や場所で襲撃を探します。襲撃の中心の保護ルールが変更を拒否することがあります。 |
| `live_entity_stack`、`live_entity_stack_set` | 手に持つもの、身に着けているもの、またはそれ自体のスタック。`LIVE_SLOT_*` で指定します。 `LIVE_SLOT_ITEM` はコンポーネントを含むスタック全体を読み取るか置き換えます。額縁と大小の火の玉は 1 個だけ受け取ります。空にすると、火の玉はファイヤーチャージに、矢やトライデントを拾うときのスタックは既定値に戻ります。アイテムディスプレイの他の設定は変わりません。このスロットから乗り物のインベントリを開くことはできません。1.93 より前は、ドロップしたアイテムとプラグインの型だけが対象でした。それ以外は、他の投げたアイテムも含めて `bad_argument` を返します。飛んでいるトライデントの忠誠と輝きは、投げたときのままです。 |
| `live_entity_slot`、`live_entity_client`、`live_entity_spawn_data`、`live_entity_extra` | クライアントに伝えること：同期される値、見え始めたときのデータ、MOD 独自のスポーンパケット、プラグインのものではないエンティティの同期値。 |
| `live_entity_box`、`live_entity_through`、`live_entity_block_effects` | 当たり判定、通り抜けるブロック、中にいるブロックがそのエンティティにすること。 |
| `live_entity_watch` | ある種類のバニラのエンティティの `entity_load`、`entity_unload`、`entity_tick`、または `item_come` を求めます。 |
| `live_watchers` | それが見えているプレイヤー。 |
| `live_collide`、`live_clip`、`live_clip_hits` | 箱がどこまで動けるか、線が何に当たるか。 |

`live_clip` は従来どおり `LiveHit` を 1 件返します。`live_clip_hits` は交点ごとに `LiveRayHit` を返し、`fluid` はブロックなら 0、液体なら 1 です。同じマスで両方に当たると近い順に返し、距離が完全に等しいときはブロックを先に返します。液体を対象外にしたときのブロックの交点は従来と同じです。両端点は動かさず、読み取れないマスは飛ばします。

`Ray.directed` には始点、ゼロでない方向、ブロック単位の有限の射程を渡します。`Ray.first_block` はブロックや液体との各交点を `LiveRayHit` として判定関数に渡し、最初に条件を満たす交点を `LiveRayHit?` で返します。例の `first_water` は壁を含むすべてのブロックを無視します。

`Ray.first` は指定したマスクで `live_entities` が返す当たり判定も調べます。両方のリストを読み取ってから条件を評価します。始点がエンティティの箱の中なら、始点が交点で面はありません。長さ 0 の線分に対象はありません。`padding` を 0 から 4096 に設定するとエンティティの箱だけを広げられます。

結果は `RayTarget.Block(LiveRayHit)`、`RayTarget.Fluid(LiveRayHit)`、`RayTarget.Entity` のいずれかです。エンティティが優先されるのは、条件を満たすブロックや液体の交点より近く、距離の差が `1e-7` ブロックを超える場合だけです。プレイヤーの目からレイを飛ばすときは、`aim` のように本人を除外してください。

元の線分の始点から長さの 1000 分の 1 だけ進んだ点が形状の中にあると `inside` は 1 です。返される交点はそのままです。`Ray.first` は距離を比較するときに限り、始点がそのマス内にあればこの交点までの距離を 0 とします。マスの各座標の下限は含み、上限は含みません。

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` はどの `SoundSource` の音量設定を使うかを示します。ゾンビには固有の足音 `step` があります。`step` がない場合は `step_from_block` を確認してください。プレイヤーなら `true` で、足元のブロックで足音が決まります。ミツバチなら `false` で、通常の足音はありません。`volume` と `ambient_interval` は Mob のみが持ち、間隔の単位はティックです。マネキンにはどちらのフィールドもありません。

`ambient` はエンティティの現在の状態によって変わります。水中のドラウンドでは `minecraft:entity.drowned.ambient_water` です。再生時にランダムに選ぶ場合は通常の鳴き声を返します。読み取りで状態は変わらず、乱数も消費しません。スケルトンホースは `swim` に `minecraft:entity.skeleton_horse.swim` を返します。ドラゴンの有効な部位には通常の泳ぐ音と水しぶきの音があり、ドラゴン自身の鳴き声は含まれません。

API 1.130 以降では `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` で空中で維持される垂直速度の割合を取得できます。`LIVE_FIELD_DEFAULT_GRAVITY` の単位はブロック毎ティック毎ティックで、現在の属性修飾子を含みます。トロッコは 0.04、水中では 0.005 で、イカは常に 0.08 です。`LIVE_FIELD_GRAVITY` は同じ値ですが、重力が無効な間は 0 です。これらは低速落下などの効果を適用する前の読み取り専用の値で、これだけでは次の速度は分かりません。

3 つのフィールドはモブ、防具立て、ドロップしたアイテム、経験値オーブ、着火済みの TNT、落下中のブロック、ボート、トロッコ、矢、トライデント、ラマの唾を含む通常の投てき物で使えます。プレイヤー、火の玉、ロケット花火、釣り針、独自の種類など、その他のエンティティでは `unsupported` を返します。削除後は `stale_handle` を確認してください。

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` は `entity_swing` と同じ引数で即座に腕を振る。前の動作の前半は次の動作を開始できない。プレイヤーの手に持ったアイテムが腕振りを禁止している場合も同様。`live_entity_swing` は引き続き 6 ティックの振り下ろしを使う。

プラグインのエンティティの種類は、読み込み時に[登録](registries.md#what-can-be-registered)します。状態の持ち方はブロックエンティティと同じで、メモリの構造体と、残したいもののための `live_entity_keep` です。`entity_unload` では、もう何も残せません。変わるたびに残すか、エンティティが保存や読み取りをされる直前に届く `entity_save` に、残す NBT で応答してください。

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

ハンドルは、エンティティがそのワールドにいる間は有効です。別のワールドに移ると、そこでは別のハンドルを持つ別のエンティティになり、そのハンドルは `live_entity_level` が返します。プレイヤーのハンドルは変わりません。エンティティがいなくなると、`live_entity` は `not_found` を、`live_entity_get` は `stale_handle` を返します。これはエラーではなく、毎回確かめるべきことです。

`entity_dismount` では、乗り手を降ろす場所をプラグインが決められます。`Vec3` で応答するか、何も応答せずサーバーの場所に任せます。`entity_seen` は、`live_entity_spawn_data` で `when_seen` を付けて求めたエンティティでだけ届き、そのプレイヤーに送るペイロードで応答します。プラグインの種類のエンティティは、`entity_load` の後にはじめてクライアントに送られるので、そこで設定したものは、`/summon` で加えられたエンティティでも間に合います。

### 飛び道具 {#projectiles}

`live` 権限を持つネイティブインスタンスで `calcite.projectiles` を使います。`ProjectileState.read` は種類、所有者の UUID（任意）、飛行フラグを返します。後のサーバーで追加された種類は、番号付きの `Other` になります。所有者の UUID は全桁がゼロの場合もあります。該当しないフィールドは `none` です。符号付きのカウンターは格納値を保ちます。矢とトライデントの `grounded_ticks` は消滅判定用のカウンターで、リセットされることがあります。

この例では、現在の対象に命中できる場合に光の矢の発光時間を 120 ティックまで延ばします。別の対象に当たっても変更は矢に残ります。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` は所有者、乗り物、チーム、接触履歴、ドラゴンの部位を調べます。命中やイベントは発生せず、権限も付与しません。距離、保護、ダメージは別に判定します。`projectile_hit_entity` は従来どおり命中の要求をキューに入れます。

通常の矢と光の矢には `ArrowEdit` を使います。フィールドを一つ以上設定します。`pickup` は 0（禁止）、1（許可）、2（クリエイティブのみ）です。`critical` は真偽値、`pierce` は 0 から 127、`base_damage` は 0 以上 2147483647 以下の有限値です。`glow_ticks` に 0 以上の値を指定できるのは光の矢だけです。

`apply` はすべての変更を検証し、運動状態と接触履歴を保ちます。変更があれば true、同じ値なら false を返します。その後にプラグインが失敗しても変更は残ります。無効なハンドルは `bad_handle`、消滅したエンティティは `stale_handle`、リモートまたは別ワールドのエンティティは `out_of_region`、種類や変更内容の誤りは `bad_argument`、接触処理の中断中は `conflict` になります。

## プレイヤー {#players}

| 関数 | すること |
| --- | --- |
| `live_player` | 位置、届く距離、ゲームモード、選択中のスロット、満腹度、レベル、フラグを `LivePlayer` として返します。 |
| `live_player_stack`、`live_player_stacks`、`live_player_stack_set`、`live_player_give` | インベントリ。スロットは 0 から 40 です。 |
| `live_player_cooldown`、`live_player_using` | アイテムのクールダウンと、使用ボタンを押し続けること。 |
| `live_player_stack_cooldown` | スタックの `use_cooldown` のグループを使い、グループがなければアイテム ID を使います。 |
| `live_player_grant`、`live_player_stat_add`、`live_player_stat_value` | 進捗の条件を与える、統計に加える、統計を読み取る。 |
| `live_player_revoke` | 進捗の達成基準を 1 つ、またはすべて取り消す。[`calcite.advancements`](players.md#advancements) で時刻とともに読み取れます。 |
| `live_player_stat_edit` | スコアを変えずに統計値を修正します。 |
| `live_may_build`、`live_may_build_as`、`live_may_use` | スポーン地点の保護、ワールドボーダー、ほかのプラグインの保護が、そのプレイヤーやオンラインでない人にブロックの変更を許すかどうかと、ゲームモードが許すかどうか。 |
| `live_guarded` | ある位置にあるものをプラグイン自身が変えることを、ほかのプラグインの保護が許すかどうか。 |

プレイヤーにはハンドルが 2 つあります。`live_player` が受け取る自分のハンドルと、エンティティの関数が受け取る、そのエンティティのハンドル `LivePlayer.entity` です。バニラがまだ確認していないところでプレイヤーのためにブロックを変える前に、`live_may_build` と `live_may_use` を呼び出してください。`live_block_set` では、サーバーはどちらも確認しません。ただし、ほかのプラグインが `world_guards_set` でプラグインから保護しているものは変わりません。そこでブロック、エンティティ、コンテナを変えようとすると `conflict` になり、`live_block_set` と `live_block_break` は false を返し、`live_act` は何もしません。そこにあるプラグイン自身のエンティティとブロックエンティティは変えられますが、加えることはできません。

何かを移すプラグインは、ある呼び出しで取り出し、別の呼び出しで渡します。このとき、最初の呼び出しだけが拒否されることがあります。保護された場所の端にある機械は、そこのチェストを中身ごと複製したり、そこに落ちているアイテムを毎 tick 複製したりしてしまいます。そのため、取り出したり渡したりする前に、それぞれの位置を `live_guarded` で確認し、保護されているものはないものとして扱ってください。プラグインが何も変えられない位置では 2、保護されているのがほかの位置だけなら 1、ワールドに保護されているものが何もなければ 0 を返し、0 なら確認は 1 回で足ります。

ほかのプラグインのイベントのうち、live 呼び出し中に発火するのは `"entity_damage"` と `"entity_heal"` です。そのハンドラーは、呼び出しがプレイヤーやモブに与えるダメージや回復を変更したり、キャンセルしたりできます。攻撃がキャンセルされると `live_entity_hurt` は false を返し、押し出しも `entity_hit` もドロップもありません。先に確認されるのは保護です。保護で拒否された攻撃では、どのハンドラーも呼ばれません。プラグイン自身のこの 2 つのハンドラーは、自分の live 呼び出し中には実行されません。その呼び出しから使われているサービスのプラグインや、その呼び出しが発火したイベントを処理しているプラグインのハンドラーも同じです。プラグインの型のエンティティでは発火せず、いつもどおり `hurt` コールバックが呼ばれます。ハンドラーによる変更は live 呼び出しの後に適用されますが、攻撃を受けているプレイヤーに渡したものだけはすぐに使われます。このときハンドラーはチャンクの読み込みもワールドの作成もできず、かかった時間は live 呼び出しの時間に数えられます。`live_explode_with_source` と `live_explode_at` は live 呼び出し中に `"explosion"` を発火します。呼び出し元のプラグイン自身のハンドラーは実行されず、他のハンドラーの実行時間は live 呼び出しの時間に含まれます。

クリックの呼び出しは、サーバーがクリックに対して何かをする前に届きます。1 で応答すると、処理は済んだことになり、ブロックは使われず、アイテムは置かれず、ほかのプラグインの live インスタンスにも尋ねません。自分に関わるクリックにだけ、そう応答してください。

### プレイヤーの統計 {#player-statistics}

`StatisticKind.Mined` はブロックを数えます。`Crafted`、`Used`、`Broken`、`PickedUp`、`Dropped` はアイテムを、`Killed` と `KilledBy` はエンティティの種類を数えます。ブロックとアイテムの名前が同じ場合も `from_entry` はレジストリを確認します。

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` には短い ID または名前空間付きの ID を渡します。組み込みカウンターは `StatisticKind.Custom.named("jump")` のように名前でのみ指定できます。サーバーは読み取りや加算のたびに名前を確認します。未知の名前には `not_found` を返します。既知の統計の初期値はゼロです。

`award` は既定で 1 を加算します。ゼロまたは負の値を指定すると `bad_argument` を返します。サーバーはカウントの上限を `2147483647` とし、対応するスコアボードの目標を通常どおり更新します。

`set_count`、`increase`、`decrease` はカウントを修正して新しい値を返します。任意の期待値には、このティックですでに獲得した分も含めます。一致しない場合は `conflict` を返します。加減する量には正の数を指定します。結果が 0 から 2147483647 の範囲を外れると `bad_argument` を返します。どちらのエラーでも値は変わりません。

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` は組み込みの統計に対応するスコアボードの目標を作ります。既定のタイトルを使うには `none` を渡します。すでに目標があればそのまま残し、`false` を返します。獲得やリセットはスコアに反映されますが、値を修正してもスコアは変わりません。すでにある目標は別の統計を数えている場合があります。作った目標はプラグインを外しても残るため、名前にプラグインの ID を入れてください。

## コンテナとスタック {#containers-and-stacks}

スタックは、アイテムの実行時 ID（リトルエンディアンの `u32`）、個数（リトルエンディアンの `i32`）、コンポーネントがあればその名前のない NBT の順です。0 バイトは空のスタックです。アイテムの実行時 ID は、`id_resolve(REGISTRY_ITEM, ...)` が返すハンドルの下位 32 ビットです。

| 関数 | すること |
| --- | --- |
| `live_container`、`live_container_read`、`live_container_set` | ある位置のチェスト、かまど、そのほかのコンテナ：スロットの数、中身、スロットの設定。 |
| `live_container_side`、`live_container_may` | ある面から届くスロットと、スタックを出し入れできるかどうか。 |
| `live_storage_read`、`live_storage_move` | ほかのプラグインのリソースストレージを、面を通して Fabric の Transfer API の `Storage<T>` と同じ形で扱う：アイテム、液体、エネルギーのビュー、指定した量までの出し入れ、または移動する量の確認だけ。 |
| `live_stack_encode`、`live_stack_decode`、`live_stack_json` | パケットの形で書いたスタック、パケットから読み取ったスタック、レシピの JSON から読み取ったスタック。 |
| `live_item`、`live_item_info`、`live_burn_time` | アイテムの既定のコンポーネント、設置するブロックとコンテナアイテムに入るかどうか、燃える時間。 |
| `live_fluid_info` | あるワールドでの液体の性質。`calcite.fluids.FluidInfo` として、翻訳キー、ブロック、バケツ、流れ方、物理を返します。 |
| `live_craft` | クラフトのグリッドから何ができるか。 |
| `live_craft_preview` | live スタックを行順に並べて `calcite.crafting.preview(ctx, world, width, height, grid)` に渡すと、`recipe`、`result`、1 回のクラフト後の `matrix`、元のマスに収まらない `overflow` (それぞれ `slot` 付き) が得られます。アイテムを移動したりプレイヤーイベントを発生させたりしません。プレイヤーのクラフト欄や作業台でのクラフトを調べます。クラフターはレシピが返すアイテムをすべて排出し、`player_only` の付いたレシピは作りません。 |
| `live_station_preview` | `calcite.stations` で調理を試すには、 `cooking` に `Cooker`（`calcite.recipes` で定義）を渡します。瓶と醸造材料を試すには `brewing`、メニュー順にすべての候補を得るには `stonecutting`、鍛冶型、ベース、追加素材を試すには `smithing` を使います。スタックは Live 形式のバイト列で渡します。鍛冶型や追加素材がない場合は `[]` を使います。調理、醸造、鍛冶ではレシピが一致しない場合に `none` が返ります。一致しても `result` を確認してください。同じ防具装飾を 2 回施すと、レシピは一致しても完成品はありません。 |
| `live_act`、`live_dispense` | プレイヤーなしで、プレイヤーと同じようにスタックを使う、またはディスペンサーと同じように使う。 |

ホッパー、ドロッパー、クラフターがプラグイン自身のブロックを使えるようにするには、定義に `container: 1b` を入れ、インスタンスで 3 つの呼び出しに対応します。`container_read` には 1 のバイトとその面から届くスロットで、`container_may` にはスタックを出し入れできるかどうかで応答し、`container_set` ではスロットの新しいスタックを受け取ります。`container_fits` にも、1 のバイトと、スタックを入れられて空きもあるすべてのスロットで応答してください。スロットごとの `container_may` の代わりに全スロットで 1 回の呼び出しになり、満杯のコンテナの上のホッパーはこれしか呼び出しません。別のプラグインのライブインスタンスも到達するには、定義に `container_shared: 1b` も必要です。このキーがなければその呼び出しは `not_found` になり、インスタンスにも問い合わせず、ホッパーはそのまま使えます。

ほかのプラグインのライブインスタンスも、`live_container` の関数でこのブロックを使えます。呼び出しはホッパーのときと同じで、どの面も通さない場合は面が 6 になります。応答の途中で 3 つ目のプラグインのコンテナを調べることはできず、`not_found` になります。プラグイン自身のコンテナも同じです。`budget_exceeded` は、ほかのプラグインに使えるティック内の時間を使い切っていてオーナーに問い合わせなかったことを示すので、後のティックで再試行してください。`service_failed` は、問い合わせたもののオーナーが失敗したことを示します。`api_version` が 1.138 より前のプラグインには、どちらも `not_found` が返ります。オーナーは先に確認し、最後に書き込んでください。`live_container_set` が `service_failed` になっても、スタックは入っている場合があります。ティック内の時間を使い切った後でも入れられるのはストレージだけで、コンテナは対象外です。別のプラグインのコンテナに到達できるのはプラグイン API 1.64 からです。古いサーバーではそこで `not_found` になるため、古いサーバーに対応する呼び出し側は、先に `ctx.abi_version()` が少なくとも `0x10040`（1.64）であることを確認してください。

ほかのプラグインのライブインスタンスがこのプラグインのリソースストレージを使えるようにするには、ブロックの定義に `storage: 1b` を書き、インスタンスが `storage_read` と `storage_move` の 2 つの呼び出しに応答します。Fabric の Transfer API が `Storage<T>` を読み、出し入れするのと同じ形です。種類は `StorageKind` で、アイテム、液体、エネルギーのいずれかです。バリアントはリソースがないときは空で、エネルギーでは常に空です。それ以外はリソースのランタイム ID（リトルエンディアンの `u32`）で、コンポーネントがあれば名前のないバイナリ NBT の compound が続きます。ビューは、バリアントの長さ（リトルエンディアンの `u32`）、バリアント、量と容量（リトルエンディアンの `i64`）です。量はアイテムの個数、液体の droplet 数（バケツ 1 杯は 81000）、またはエネルギー単位です。`storage_read` は、その面にその種類のストレージがなければ何も返さず、あればバイト 1 に続けて、その面から届く各ビューを、前に長さ（リトルエンディアンの `u32`）を付けて返します。`storage_move` は種類、移動する量の上限、`take`、`simulate`、バリアントを受け取り、移動した量、または移動するはずの量をリトルエンディアンの `i64` で返します。`simulate` のときは何も変更しません。`storage` のないブロックは `not_found` になり、呼び出されません。キーの順序は決まっていないため、コンポーネントはバイト列ではなく NBT として比べてください。コンポーネントがなければ compound は付かず、空の compound は無効です。

ほかのプラグインのライブインスタンスは、`live_storage_read` と `live_storage_move` でこのストレージを使います。面を指定しない場合は 6 とし、`StorageKind` を渡します。保護されたブロックで実際に移動しようとすると（`simulate` が false）、オーナーを呼び出す前に `conflict` を返します。読み取りとシミュレーションでは返しません。応答の途中で 3 つ目のプラグインのストレージを調べることはできず、`not_found` になります。プラグイン自身のストレージも同じです。`budget_exceeded` は、ほかのプラグインに使えるティック内の時間を使い切っていてオーナーに問い合わせなかったことを示すので、後のティックで再試行してください。`service_failed` は、問い合わせたもののオーナーが失敗したことを示します。オーナーは先に確認し、最後に書き込んでください。`live_storage_move` で実際に移動しようとして `service_failed` になっても、リソースは移動している場合があり、取り消すトランザクションはありません。別のプラグインのストレージに到達できるのはプラグイン API 1.69 からです。古いサーバーに対応する呼び出し側は、先に `abi_version()` が少なくとも `0x10045`（1.69）であることを確認してください。

ほかのプラグインのストレージを使うプラグインは、バイト列の代わりに `calcite.transfer` を使えます。`ItemStorage`、`FluidStorage`、`EnergyStorage` はブロックと面を指定し、`views`、`insert`、`extract` は型のある値を扱います。コンポーネントの順序は決まっていないので、バリアントは `same` で比べてください。あるストレージから別のストレージへ移すには `move_to` を使います。先に両側で試し、相手が受け取らなかった分は元に戻します。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` は届いた量です。`unconfirmed` は、どちらの側も確認していない量です。移動先のプラグインが失敗した場合、すでにリソースを入れている可能性があり、戻すと二重になりかねないため、元には戻しません。取り出しだけでハングウォッチドッグの残り時間をほぼ使い切ると、どちらの側にももう問い合わせられず、リソースは失われます。`start` の中や、`crash-hang-seconds` が小さいときに起こりやすくなります。どちらかをほかのプラグインが保護していれば、何も移動しないうちに `conflict` を返します。シミュレーションだけでは保護を確認しないので、`extract` と `insert` を直接使う場合は `guarded` を呼んでください。エネルギーでは、`calcite.energy` が Team Reborn Energy の形で同じことをします。

`slot(n)` は、ストレージを 1 つのスロットまたはタンクに絞ります。`views` が並べる順に 0 から数え、`tank.slot(1).move_to(...)` のように使います。`calcite.transfer` を使わない場合は `live_storage_slot_move` です。そのためにオーナーは `storage_slot_move` にも応答します。個別に届くスロットがないストレージならバイト 0 を返し、結果は `unsupported` になります。シミュレートでオーナーがまったく応答しない場合も同じです。移動先が結局受け取らなかった分は同じスロットに戻るので、何も入れられないスロットでは `unconfirmed` に残ります。

タンクやバッテリーのように、アイテムも何かを入れておけます。その場合は定義に `storage: 1b` を入れ、インスタンスが `item_storage_read` と `item_storage_move` に応答します。ほかのプラグインは、`calcite.transfer` の `HeldItems`、`HeldFluids`、`HeldEnergy` を 1 個だけのスタックで使います。`fill_from(ctx, tank, ...)` はブロックのストレージからアイテムに入れ、`empty_into(ctx, tank, ...)` はアイテムからそこへ移します。呼び出しから戻った時点でブロックはすでに変わっていますが、アイテムの変化は `stack` にしかありません。プラグインが変更してよいアイテムにだけ使い、直後に `stack` をスロットへ戻してください。戻さないと、移動した分が二重になるか失われます。そのときの `stack` は別のアイテムや空になっていることもあるので、何が返ってきても置ける場所を用意してください。複数個のスタックは 1 個ずつ処理します。プラグイン API 1.172 から使えます。

## メニュー {#menus}

`live_menu_open(player, menu, title)` はメニューを開き、そのウィンドウ番号を返します。`menu` にはどのメニューの種類も使えます。`REGISTRY_MENU` の `generic_9x1` のようなバニラのものは、すべてのクライアントで使えます。プラグイン独自の種類には MOD を入れたクライアントが必要で、ほかのクライアントでは `unsupported` です。タイトルが空なら、サーバーは何も送りません。独自のペイロードで画面を開くプラグインのためです。

サーバーは伝えられたものを表示するだけで、スロットは保持しません。

| 関数 | すること |
| --- | --- |
| `live_menu_slots` | プレイヤー自身の 36 スロットを含むすべてのスロットと、カーソルの中身を伝えます。クライアントには違うものだけが送られます。 |
| `live_menu_slot` | 1 つのスロットを送ります。 |
| `live_menu_number` | プログレスバーのような、メニューの数値を 1 つ送ります。 |
| `live_menu_close` | メニューを閉じます。`menu_close` は届きません。 |

クリックはすべて、`LiveMenuCall` 付きの `menu_click` として届きます。スロット、ボタン、クリックの種別（`LIVE_MENU_INPUT_*`）が入っています。プラグインはスタックを動かし、プレイヤーのスタックを `live_player_stack_set` でインベントリに入れて、もう一度 `live_menu_slots` を送ります。そのメニューがプレイヤーの開いているものであること、プレイヤーが生きていてスペクテイターではないことは、サーバーが確認済みです。スロットが存在すること、ボタンが合っていること、プレイヤーがまだ近くにいること、ブロックがまだあることは、自分で確認してください。クライアントは自分の側でスタックを動かしているので、断ったクリックの後にも `live_menu_slots` を送ってください。

## MOD を入れたクライアント {#clients-with-the-mod}

クライアントは、知っているチャンネルを伝えます。プラグイン `crystals` の `crystals:grow` のように、プラグインの名前空間のチャンネルで送られたものは、チャンネルを登録しなくても `LIVE_CALL_PAYLOAD` として届きます。中身はプレイヤーのハンドル、前に長さの付いたチャンネル、データの順です。バイト列はクライアントから来るので、その中の長さと数値をすべて確認し、求められたことをプレイヤーがしてよいかどうかも確認してください。

送るには、読み込み時に `channel_register` でチャンネルを登録してから、次のようにします。

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

どちらにも `modded_clients` が必要です。呼び出しが終わってから送られます。送ったあとに同じ呼び出しでエンティティを取り除くと、クライアントにまだそのエンティティがあるうちに届くよう、取り除く前に送られます。ブロックやエンティティが見えている全員に送るには、`live_chunk_watchers` と `live_watchers` を使います。MOD を入れたクライアントに必要なレジストリ ID と、バニラのクライアントに代わりに表示されるものは、[生のパケットと MOD クライアント](raw-packets.md)にあります。

## 周りのワールド {#the-world-around}

| 関数 | すること |
| --- | --- |
| `live_worlds`、`live_world` | 開いているワールドと、その時刻、天気、高さ、難易度、フラグ。 |
| `live_light`、`live_biome` | ある位置の明るさとバイオーム。 |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. ディメンションのルールだけを読むか、ブロックのバイオームも反映できます。ベッドは頭側を指定します。眠れる条件とリスポーン地点を設定できる条件は別です。乱数の消費やチャンクの読み込みはありません。 |
| `live_sound`、`live_particles`、`live_level_event`、`live_destroy_progress` | 近くのプレイヤーへの音、パーティクル、レベルイベント、ひび。 |
| `live_game_event`、`live_explode` | スカルクセンサーに知らせる、爆発を起こす。 |
| `live_minecart_explode` | TNT 付きトロッコを爆発させます。ダメージは `igniter` に帰属し、`none` の場合はトロッコに点火した者に帰属します。`speed` は 1 ティックあたりのブロック数で、`-1.0` を渡すとトロッコ自身の水平速度を使います。`tnt_explodes` が無効なら false を返し、点火済みのトロッコだけを削除します。ダメージのハンドラーは実行できますが、入れ子の `explosion` イベントは発生しません。 |
| `live_explode_with_source` | 発生元のエンティティを必ず指定します。中心のチャンクは読み込み済みである必要があります。`flags` に `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` を入れると発生元もダメージとノックバックの対象になります。どちらの設定でも、他のプラグインは `explosion` で威力を変えたり、ブロックを破壊対象から外したり、爆発をキャンセルしたりできます。イベントの `entities` には、爆発が当たりうる場合に発生元が入りますが、ほかのプレイヤーは入りません。爆発が起きなかった場合（たいていはキャンセルされたとき）は false を返します。`live_explode` は発生元を対象から外し、呼び出し中に `explosion` を発火しません。 |
| `live_explode_at` | 発生元のエンティティを指定せずに爆発を起こします。中心のチャンクは読み込み済みである必要があります。`explosion` の `source` は空文字列で、`actor` はありません。他のプラグインは威力を変えたり、ブロックを破壊対象から外したり、爆発をキャンセルしたりできます。キャンセル時は `false`、爆発が起きれば何にも当たらなくても `true` を返します。 |
| `live_loot` | ルートテーブルを引きます。 |
| `live_portal_exit` | ネザーポータルの行き先。 |
| `live_scores`、`live_score_set`、`live_objective_add` | スコアボードの目的。 |
| `live_score_triggerable`、`live_score_set_triggerable` | `/trigger` を 1 回使えるか確認したり、使用を許可したりします。ロックを解除すると、スコアがなければ 0 で作成します。既存の値、表示名、数値の書式は変わりません。コマンドが成功すると再びロックされます。 |
| `live_team`、`live_team_of`、`live_team_entry` | 名前やエントリーからチームを調べたり、エンティティのエントリーを取得したりします。 |
| `live_team_members`、`live_team_edit`、`live_team_move` | メンバーの一覧の取得、設定の変更、エントリーの一括移動を行います。 |
| `live_objective`、`live_objective_edit` | メインのスコアボード上の目的を一つ読み取り、編集します。 |
| `live_score`、`live_score_edit`、`live_score_reset` | 一つのエントリーのスコアを読み取り、編集、削除します。 |
| `live_text_resolve` | テキストの中のスコア、セレクター、NBT を埋めます。 |
| `live_map`、`live_map_mark`、`live_map_unmark`、`live_map_mark_data` | 地図の場所と縮尺、そこにあるプラグインの印。 |

live 呼び出しでは、`calcite.explosions.explode(ctx, at, power, blocks)` に `Location`、0 から 128 までの威力（`f32`）、`u32` の `LIVE_EXPLOSION_*` モードを渡します。戻り値は爆発が起きたかどうかです。残りの引数の既定値は順に `fire = false, source = none, include_source = false, damage = ""` です。`source` に `some(entity)` を渡すと `live_explode_with_source` を呼び出します。`include_source` が `true` のときに発生元を省くと `bad_argument` になります。

発生元が着火済みの TNT、矢、投てき物、火の玉の場合は、`explode` の最後の引数に `require_owner: true` を渡せます。現在の所有者は同じワールドに読み込まれ、生存しているプレイヤー、モブ、防具立てのいずれかである必要があります。ダメージは所有者に帰属し、直接の発生元は変わりません。エンティティの種類やワールドが違う場合は `bad_argument`、所有者が見つからない場合は `not_found` を返します。どちらの場合も別のエンティティで代用せず、爆発させません。発生元も爆発の影響を受けるかどうかは `include_source` で別に指定します。

`explosion` のリージョンハンドラーでは、`calcite.explosions.spare_blocks(ctx, mut event, spared)` に `List<BlockPos>` を渡します。現在の `blocks` から一致する位置を取り除き、その数を `usize` で返します。`power` を変えると、爆発が届くブロックを計算し直し、リストへの変更を破棄します。ほかのプラグインがハンドラーの前後に変えることもあるため、返された数だけブロックが残るとは限りません。必ず守りたい場所には [`world_guards_set`](api/world.md#world_guards_set) を使ってください。

API 1.97 以降、`live_particles` の振動パーティクルは移動中のエンティティを追跡できます。`destination` に対象の UUID を使った `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` を、`arrival_in_ticks` に正の整数を指定します。既定では対象の足元に向かいます。送信先の `y_offset` で足元からの高さを指定できます。立っているプレイヤーの目の高さなら 1.62 です。対象は同じワールドにいる必要があります。`far` や `only` を使っても、対象を追跡中のプレイヤーと対象のプレイヤー本人にしか見えません。

`live_portal_exit` はチャンクを読み込む必要がある場合がありますが、呼び出しの間には読み込めません。最初は `conflict` を返し、そのティックの終わりから 100 ティックの間、同じ呼び出しが答えを返します。求めたことを覚えておき、次のティックでもう一度呼び出してください。

### スコアボードのチーム {#scoreboard-teams}

ライブ呼び出しでは既存のチームを扱い、変更をすぐに読み取れます。チームの作成、削除、書式設定やプレイヤーの割り当てを行う通常の呼び出しは引き続きキューに入ります。

`LiveTeam.named` はチーム名の完全一致で検索します。所属先がない場合、`LiveTeam.of` は `none` を返し、`live_team_of` を直接呼ぶと 0 バイトが返ります。チームの `key` は名前と正のシリアル番号の組です。サーバーを再起動したりチームを作り直したりした後はキーを取り直してください。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` はメンバー全員を読み取ります。`key.edit` は省略した設定を維持し、値が変わったときだけ true を返します。

`move_members` は重複のない 1 から 256 件のエントリーをすべて確認してから移動します。所属先がない場合は移動元に、チームから外す場合は移動先に `none` を渡します。所属先やシリアル番号が異なると `conflict` を返します。

API 1.171 では `LiveTeam.names(ctx)` ですべてのチーム名を取得できます。`LiveTeam.all(ctx)` は、名前が空ではなく `live_team` の上限（UTF-8 で 128 バイト）に収まるチームを読み取ります。`key.add(ctx, holders)` は任意の数のエントリーをチームに入れ、それまでのチームから外します。上限より長い名前のチームにいるエントリーが 1 つでもあると、何も移動せず `budget_exceeded` を返します。`key.take_off(ctx, holders)` はそのチームにいるエントリーだけを外し、ほかはそのままにします。どちらも移動したエントリーの数を返します。一度に移動するのは最大 256 件なので、エラー時には一部がすでに移動していることがあります。`key.all_members(ctx)` は、`members` の上限を超えるチームでもすべて読み取ります。

チーム名は UTF-8 で 128 バイト、各エントリーは 1,024 バイトまでです。スナップショットと変更データはそれぞれ 256 KiB までです。メンバー一覧は最大 4,096 件で、各リストは 1 MiB が上限です。上限を超えると `budget_exceeded` を返します。それより大きいチームも設定の変更はでき、名前、設定、メンバーの合計が 1 MiB 以内ならメンバーを追加できます。

### ブロックの演出 {#block-effects}

`BlockCue` は `live_level_event` を使い、ワールドを変更せずに演出を表示します。`BlockData` には `pos` にあるブロックと異なる状態も指定できます。

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

この例では、同じワールド内で距離が 64 ブロック未満のプレイヤーのうち、`player` 以外にブロック破壊時のパーティクルを表示します。`silent` を省略すると音も鳴ります。`some(player)` を省略すると付近の全員が対象になります。`BlockCue.brush_complete(state)` と `BlockCue.bone_meal()` も同じ方法で送れます。どちらも音が鳴ります。骨粉のパーティクルは、クライアント側で `pos` にあるブロックによって決まり、水か骨粉を使えるブロックでなければ表示されません。パケットで表現できる `pos.y` の範囲は -2048 から 2047 までです。

### 目的とスコア {#objectives-and-scores}

永続化されるメインのスコアボードには、`live` 権限のあるネイティブの `LiveCtx` から `calcite.live_scores` でアクセスします。`LiveObjective.named` はスナップショットを返し、その `key` で目的とスコアを読み書きします。`score` は一つのエントリーだけを読み取り、スコアがなければ `none` を返します。変更後は読み直してください。正の整数 `serial` は今回のサーバー起動中だけ有効です。目的がなければ `not_found`、同名の別の目的に置き換わっていれば `conflict` を返します。

この例は書き込み可能な目的 `points` の数値を非表示にします。`edit_score` は先に数値を比較し、`create_score` はスコアが存在しないことを条件に新規作成します。すでに空欄なら false を返します。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` は `ObjectiveEdit` を、`edit_score` と `create_score` は `ScoreEdit` を受け取ります。どちらも先に編集内容全体を検証し、変更があった場合だけ true を返します。変更は直ちに反映され、同じコールバックの後続処理でエラーが起きても残ります。省略したフィールドの値は変わりません。追跡中の目的やスコアの編集では、更新通知は 1 回につき最大 1 件です。`reset` はスコアを一つ削除し、なければ false を返します。`expected` と比較するのは数値だけです。値が一致しない場合や、読み取り専用の値を書き換える場合は `conflict` を返します。読み取り専用のスコアも `/scoreboard players reset` と同じように削除できます。新しいスコアには、指定しない限りラベルがありません。`auto_update` が有効な目的では、コマンド、トリガー、基準によってスコアが変わると、ラベルが対象の表示名になります。既存のスコアのラベルと数値形式は編集できます。新しいスコアはロックされています。表示を編集しても `/trigger` のロック状態は変わりません。

低レベルの呼び出しでは無名の NBT 複合タグを使います。スコアがなければ 0 バイトを返します。`serial`、`value`、`expected` は `Int` です。`criterion` は文字列です。`slots` は表示スロット名を ID 順に並べたリストです。`hearts`、`auto_update`、`read_only`、`locked` は 0 または 1 の `Byte` フラグです。`title` と `label` は保存形式のテキストコンポーネントです。`format` の `type` は `minecraft:blank`、`value` にコンポーネントを持つ `minecraft:fixed`、またはスタイルのフィールドを持つ `minecraft:styled` です。後のバージョンでフィールド、スロット、形式が増えることがあります。SDK が知らない形式は `other_format` で受け取れます。

`clear_label` または `clear_format` に `Byte` の 1 を指定し、対応する設定フィールドは省略します。空の編集、未知または重複したキー、矛盾するフィールド、型の誤りは `bad_argument` になります。目的とエントリーの名前はそれぞれ空にできず、UTF-16 で 32,767 符号単位、修正 UTF-8 で 65,535 バイトまでです。NBT の応答や編集が 256 KiB を超えるか、64 階層より深くなると `budget_exceeded` になります。

API 1.171 では、スコアボードの内容を一覧し、表示スロットの内容を変更し、目的を削除できます。次の例は、ポイントをプレイヤーリストだけに表示し、サイドバーを空にして、前のラウンドの目的を削除します。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` と `LiveObjective.all` は、すべての目的、または `Statistic.criterion()` が返すような 1 つの基準を持つ目的だけを対象にします。`shown_in` はスロットにある目的を探します。`show` はスロットにあったものの代わりに目的を表示し、`show_only` はさらにほかのスロットから外します。`DisplaySlot.TeamSidebar(color)` は、その色のチームにいるプレイヤーのサイドバーです。これらの呼び出しは、変更がなければ false を返します。`remove` は目的のスコアも削除します。ゲームでは名前が空の目的も作れますが、ほかの呼び出しでは読み取れないため、`names` だけに含まれます。

`score_entries` はすべてのエントリーを一覧し、`scores_of` は 1 つのエントリーのスコアをすべて読み取り、`reset_scores` はエントリーをすべてのスコアごと削除します。最後の目的が削除されたエントリーは、リセットされるまで一覧に残ります。元になる呼び出しは、1 ページ最大 4,096 件の `live_scoreboard_names` と `live_team_page`、`live_display_slot`、`live_objective_remove`、`live_entry_reset` です。

### 地図の印 {#marks-on-maps}

`live_map_mark` は、地図の ID（スタックの `minecraft:map_id`）とプラグインのキーを指定して、地図に印を付けます。同じキーをもう一度使うと、その印が変わります。見た目は `minecraft:map_decoration_type` で、バニラのものでも、プラグインが[登録](registries.md#what-can-be-registered)したものでもかまいません。地図の中心から 63 ピクセル以内なら表示され、関数は表示されるかどうかを返します。`data` のバイト列は、印が表すブロックの場所など、プラグイン自身のものです。プラグインが登録した種類の印は、プラグインが `REGISTRY_MAP_DECORATION_TYPE` に `registry_remap` を呼び出した後にだけ、プラグインの MOD を入れたクライアントに送られます。

印は地図と一緒に保存されます。プラグインが読み込まれていない間は、保持されますが表示されません。ほかのプラグインの印が同じキーを持つこともあり、互いの印は見えず、変えられません。固定した地図のコピーにも印は残ります。

バニラでは、地図がその場所で描き直されたときに旗がなくなっていると、旗は地図から外れます。印では `map_mark_check` が同じ役目をします。印を付けた場所のブロックの列が描かれると、地図の ID、キー、`data` とともに届きます。ワールドのブロックを調べ、元のままでなければ `live_map_unmark` か `live_map_mark` を呼び出してください。入力は次のとおりです。

| バイト | |
| --- | --- |
| 0 から 7 | ワールドのハンドル、`u64` |
| 8 から 11 | 地図の ID、`i32` |
| 12 から 15 | キーのバイト数、`u32` |
| 16 から | キー、続いて `data` |

旗のように、地図でのクリックで印を付けたり外したりするには、`minecraft:filled_map` の `use_block` に応答します。`live_map_mark_data` が、その印が持つはずのものと同じものを返せば `live_map_unmark`、そうでなければ `live_map_mark` を呼び出します。ただし、`live_map` の `counted` が 256 を超えるときは付けません。

## データパック {#data-packs}

プラグインの `data/` フォルダーは、レシピ、タグ、ルートテーブル、進捗を持つ[データパック](registries.md#in-a-data-pack)です。隣に `below_world` を書いた `pack.mcmeta` を置くと、ワールド自身のパックがそれらを変えられます。

| 関数 | 返すもの |
| --- | --- |
| `live_resources` | `recipe` や `recipe/crafting` のような、すべてのパックのフォルダーにあるファイル：それぞれの ID、例えば `create:recipe/crafting/shaft.json`。 |
| `live_resource` | 1 つのファイル。それを持つ最も上のパックから取ります。 |
| `live_tag` | タグの中身。実行時 ID で返します。 |
| `live_data_fix` | 古いバージョンのゲームの構造物、テキスト、ブロックステート、スタックを、このバージョンのものにします。 |

必要なものは `start` で読み取り、`reload` で読み直してください。毎ティック読み取らないでください。最初の 2 つは、独自の機械のレシピのように、バニラが使わないプラグイン自身のファイルも読み取れます。存在しない名前は `not_found` になります。それをログに残すだけで見ないままにしやすいので、コードが使うタグ、音、進捗をすべて調べるテストを用意してください。

`calcite.pack_entries` の `pack_files(ctx, "recipe")` は、サブフォルダーも含め、選択されたファイルを ID 順に 1 回ずつ列挙します。`probe:recipe/turning/cog.json` のような完全な ID を `ctx.live_resource` に渡すと、優先順位が最も高いファイルを読み取れます。

`pack_keys(ctx, "recipe")` はファイルの内容を読み込まず、有効な JSON エントリーのキーを同じ順序で列挙します。先ほどの例では `probe:turning/cog` です。`pack_keys(ctx, "recipe/turning")` なら `probe:cog` になるため、`pack_value(ctx, "recipe/turning", "probe:cog")` で読み取れます。拡張子は末尾の `.json` だけを取り除きます。空のフォルダーでは空のリストが返ります。

### 動物のバリエーション {#animal-variants}

`calcite.variants` はネコ、ニワトリ、ウシ、カエル、ブタ、オオカミ、ゾンビオウムガイに対応します。カエルとゾンビオウムガイは外見のみ設定できます。オオカミには `Assets.Wolf` を使い、野生、手懐けた状態、敵対時のテクスチャを指定します。次の 2 つの JSON 値を順に `Animal.Pig.skin_path("farm:reed")` と `Animal.Pig.sound_path("farm:reed")` が返すパスに保存します。テクスチャはリソースパックに含めます。

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

自然スポーンの条件は `spawn_conditions` に `SpawnRule` として追加します。条件のないルールはすべての場所に適用されます。生成時に必須の子ども用セットを省略すると、大人用の値がコピーされます。子ども用のサウンドセットを明示的に空にすると空のままです。ウシは全年齢で同じサウンドセットを使います。JSON の読み取りには `SkinVariant.read` と `SoundVariant.read` を使います。それぞれの `live` メソッドは選択中のパックのうち、ファイルを含む最優先のパックから読み込みます。形式上 2 つのセットが必要な場合、読み込み時に両方が必要です。

## 通常の API {#the-ordinary-api}

live 呼び出しの中では、リージョンとグローバルのスコープの関数のうち、リージョンに依存しないものも使えます。`log`、`id_resolve`、`player_send`、`data_read` と `data_write`、`task_schedule`、`message_send`、`async_file`、`custom_payload_send` などです。どこにいるプレイヤーにも使え、必要な権限はほかの場所と同じです。変更は呼び出しが終わってから行われ、呼び出しが失敗すると何も起きません。

次の通常の関数は live コールバックでは使えません。

| 代わりに使わないもの | 返すもの | 代替手段 |
| --- | --- | --- |
| `block_get`、`block_set`、`blocks_read`、`blocks_write` | `out_of_region` | `live_block_get`、`live_block_set`、`live_blocks_read` |
| `block_conditions` | `out_of_region` | リージョンまたはサーバーのスコープで呼び出します。 |
| `entity_spawn` など、リージョンのエンティティへの呼び出し | `wrong_phase` または `unsupported` | `live_entity_spawn` など |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

`command_run_console` が実行するコマンドも呼び出しの後に来るので、その効果を同じ呼び出しの中では読み取れません。

`registry_register`、`command_register`、`event_subscribe` のように読み込み時に登録するものには、`LiveCtx` のメソッドはありません。

プラグインは [`whole_world`](calling-the-host.md#the-whole-world) も一緒に持てます。その場合、イベント、コマンド、タスクは通常の関数でワールド全体に届き、インスタンスのメモリも使えます。live 呼び出しは変わらず、その中では `chunk_load` と `player_has_played` は `wrong_scope` を返します。別のプラグインの `chunk_load` でチャンクが読み込まれたりアンロードされたりしたときは、そのプラグインの呼び出しが終わってからインスタンスに知らされます。

## 後で実行する {#later}

- **ブロックなら**：`live_tick_schedule`。そのブロックの `tick` コールバックを呼び出します。
- **インスタンスの中のものなら**：構造体に持つティック数を、`level_tick` か `tick_end` で減らしていきます。これが普通の方法です。
- **`task_schedule` なら**：タスクの呼び出しではインスタンスのメモリは使えますが、live スコープではないので、メモを残すことしかできません。イベント、メッセージ、`async_file` と `async_http` の結果も同じです。

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

このためには `part_call` が `CALL_KIND_ASYNC` を渡す必要があり、`@io` や `kit.file` も使うプラグインは、自分の操作とそれらの操作を見分ける必要があります。

## 上限 {#limits}

| 上限 | |
| --- | --- |
| 時間 | 1 回の呼び出しにつき 5 秒、または `crash-hang-seconds` や `max-tick-time` の 5 分の 1（短い方）。プラグインのティックの予算とは別です。`start` はその 2 倍です。`plugins/capabilities.toml` の `tick-budget-ms` がそれより大きい場合は、そちらが優先されます。これは固まった呼び出しを止めるだけです。1 ティックは全体で 50 ミリ秒なので、数ミリ秒を目安にしてください。イベントやタスクも含め、インスタンスのメモリを使うすべての呼び出しに当てはまります。ただし、サービスとほかのプラグインのイベントのハンドラーは別で、呼び出しごとに[ティック予算](capabilities-and-budgets.md#budgets)になります。`hold_tick` があっても変わらず、live 呼び出しの時間は `hold_tick` を持つプラグインの分には数えられません。 |
| メモリ | `plugin-heap-mb`、既定値 256 MiB。または `plugins/capabilities.toml` にあるプラグイン自身の `heap-mb` で、最大 1024 です。実行している間にインスタンスが持つすべてのものが入ります。 |
| ログ | 1 回の呼び出しで 128 行または 64 KiB。 |
| `live_blocks_read` | 4,096 ブロック。 |
| `live_clip`、`live_clip_hits` | 各軸 4,096 ブロック。 |
| `live_collide`、`live_entity_move`、`live_entity_box` | 箱とその経路が通る 33,554,432 ブロックと、各軸 1,000 の経路。 |
| `live_tick_schedule` | 72,000 ティック。 |
| 位置 | 中心から x と z で 30,000,000 ブロック、y で 20,000,000 ブロック。 |
| NBT | 496 段の入れ子。 |

最後の 6 つのどれかを超えると `bad_argument` になります。

`calx build --plugin --release` でビルドしてください。Create プラグインでは、デバッグビルドの約 5 倍の速さで動きます。

## スレッド {#threads}

インスタンスが受け取るものはすべて、サーバースレッドで 1 つずつ実行され、サーバーの残りは待ちます。ロックは必要ありません。このスレッドの外で動くのは次のものです。

- ワールド生成のステージ。インスタンスのメモリのないワーカーで実行されます。
- 生のパケットのフレーム。独自のメモリを持ちます。
- ファイル、HTTP、SQL、ソケットの処理。結果は呼び出しとして戻ってきます。

ほかのプラグインの live 呼び出しが途中に入ることもありません。live インスタンスを持つ 2 つのプラグインは、読み込み順に交代で動きます。

## よくある失敗 {#pitfalls}

ほとんどは、Create MOD をプラグインにする中で出てきたものです。

- **来ないコールバック。** 名前が定義の `callbacks` にありません。それを知らせるものはありません。
- **再起動の後に消えたレッドストーン信号や箱。** `live_signal_set` と `live_block_boxes` は、ブロックかそのチャンクがなくなるまでしか続きません。`chunk_load` で設定し直してください。
- **障害の後に何もかもが 2 つずつになる。** `start` が、あったものを空にしていません。[障害](#faults)を参照してください。
- **ループの途中で変わるリスト。** ブロックを設定すると、ブロックエンティティを加えたり取り除いたりするコールバックが来ることがあります。コピーでループし、それぞれがまだあるかどうかを確かめてください。
- **2 つ目の `live_event` を取り出す前に最初のものを処理する。** そこですることがさらに多くを引き起こし、順序が失われます。すべて取り出してから処理してください。
- **読み込まれていないチャンクで半分に切れた機械。** もう一方の端は `not_found` になります。そのままにしておき、そのチャンクの `chunk_load` で直してください。
- **データの送りすぎ。** クライアントはブロックエンティティのデータをチャンクと一緒に受け取り、`chunk_watch` はその直前に届きます。角度のようにひとりでに進むものはそこで書き込み、`send` はクライアントが自分で計算できない変更にだけ使ってください。
- **クライアントがプラグインに覚えさせられるもの。** ペイロードには、どんな位置、プレイヤー、数値でも書けます。プレイヤーごとに保持する量を制限し、`player_leave` で捨ててください。
- **古いハンドル。** 別のワールドにいるエンティティのハンドルは別のものです。長く残すものには UUID を持ち、`live_entity_by_uuid` で探してください。
- **グリッド以外のものにも左右される `craft` の応答。** サーバーは応答をすべて保持します。
- **`craft` ハンドラーを使うレシピ。** どちらの呼び出しもサーバーに保存済みの回答を使います。`live_craft` は未回答のレシピを飛ばします。`live_craft_preview` は最初の未回答レシピで停止して `pending` を返します。通常のクラフトで回答が得られるため、誰かがその並びを試すまで `pending` が続くことがあります。live 呼び出しの中で別の live 呼び出しはできません。同じ理由で、`entity_save` は呼び出しの間には届きません。`live_entity_read` は最後に残されたものを返します。
- **デバッグビルドをそのまま使う。** [上限](#limits)を参照してください。

## テスト {#testing}

live インスタンスにはワールドのあるサーバーが必要なので、[ホストだけのテスト](testing.md#test-the-host-alone)では足りません。大切なワールドではなく、専用のワールドフォルダーでテストサーバーを起動し、`/setblock`、`/data get block`、`/execute if block`、`/tick step`、`/forceload` といったコマンドで確認してください。`data get block` が表示するのは保存される内容なので、`block_entity_read` のテストにもなります。

ブロックエンティティごとに用意したいテスト：

1. 置いて使い、`/data get block` を期待する結果と比べます。
2. チャンクをアンロードして、もう一度読み込みます。`/forceload remove` がチャンクをアンロードするのは、3 チャンク以内に強制読み込みのチャンクがなく、近くにだれもいないときだけです。
3. サーバーを止めて起動し、もう一度確認します。
4. NBT 付きの `/setblock`、`strict` 付きの `/setblock`、`/clone`。
5. わざとパニックを起こし、その後もすべてが動き続けること。

Calcite のリポジトリでは、`src/test/plugin_live*.calx` が、小さなプラグインとサーバーを 1 つのプロセスで動かして live 関数をテストし、`src/test/support/live_probe.calx` がその準備をします。`src/test/plugin_live_showcase.calx` はサンプルを実行します。

リファレンス（英語）：[live](../../../../../docs/plugins/api/live.md)、[レイアウトと定数](../../../../../docs/plugins/api/types.md)。
