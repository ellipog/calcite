---
title: サービス
description: あるプラグインが名前とバージョンを付けてエクスポートし、ほかのプラグインが呼び出す関数と、管理サーバーに追加するメソッド。
---

# サービス

サービスは、あるプラグインがほかのプラグインから呼び出せるようにエクスポートする関数の集まりで、各プラグインがネイティブでも WebAssembly でもかまいません。プラグインは読み込み中に名前とセマンティックバージョンを付けてサービスをエクスポートし、ほかのプラグインはエクスポートしたプラグインの ID、名前、バージョンの要件でそれを検索し、インデックスで関数を呼び出します。各呼び出しはバイト列を受け取ってバイト列を返し、SDK の型付きサービスはそのバイト列を引数の構造体と応答に変えます。

呼び出しには `services` 機能と `messaging` 権限が必要です。この権限は要求すれば付与されます。

## 型付きサービス {#typed-services}

型付きサービスの関数は、それぞれ引数の構造体として一度だけ宣言し、エクスポートするプラグインと呼び出し元はそれぞれ使う宣言のコピーを持ちます。引数と応答がバイト列としてどう渡るか、呼び出しがどの関数に届くかは SDK が書きます：

- `@service_fn(service:, version:, index:, answer:)` は関数の引数の構造体に付けます。`service` はサービスの名前、`version` は宣言がどのバージョンのサービスのものか、`index` はサービス内での関数の番号、`answer` は応答する型の名前です：`String`、数値型、`bool`、または `@nbt` 構造体。リスト、マップ、オプショナルの応答は `@nbt` 構造体に入れます。何も応答しない関数は `answer` を省きます。構造体には `lookup(ctx, plugin)` と `call(ctx, service)` が付きます。`lookup` はその ID のプラグインで、宣言と同じメジャーバージョンのどのバージョンのサービスでも見つけ、`call` は構造体のフィールドを引数として関数を呼び出し、その応答を返します。
- `@export_fn` は関数を実装する関数に付けます：`fn(ctx, args: T) -> A`、または呼び出し元プラグインの ID を受け取る `fn(ctx, caller: String, args: T) -> A` で、`T` は `@service_fn` 構造体、`A` はその応答です。何も応答しない場合は結果を持ちません。コンテキストは呼び出し元が呼び出すコンテキスト（`RegionCtx`、`GlobalCtx`、`NetCtx`）で、関数は `AbiError` で失敗してもかまいません。結果が `T` の宣言する応答でなければビルドは失敗します。
- `@export_service(name:, version:)` は、サービスの関数をフィールドとして並べる構造体に付けます。各フィールドは `@export_fn` のパート、つまり関数名を UpperCamelCase にした名前の構造体です（`serve_deposit` なら `ServeDeposit`）。`@plugin` 構造体には関数ではなく `@export_service` 構造体を入れます。プラグインがほかの場所でそのパートの名前を使っていない限り、どの `@export_service` 構造体にも入っていない `@export_fn` があると、ビルドは失敗します。呼び出しはフィールドの順序にかかわらず、そのインデックスの関数に届きます。

サービスに同じインデックスの関数が 2 つあるプラグインや、`@service_fn` が別のサービスや別のメジャーバージョンのものである関数を持つプラグインは読み込まれず、どれが原因かをログに記録します。

次の銀行は 2 つの関数からなるサービスをエクスポートします：ショップ専用の `deposit` と `balance` です。

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

ショップは呼び出す宣言をコピーし、プレイヤーが `/sell` を実行するとコインを 5 枚預けます：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### バージョン {#versions}

型付きサービスのバージョンは、`@service_fn` でも `@export_service` でも、`1.2.0` のような 3 つの数字からなるリリースバージョンです。メジャーバージョンによる検索はプレリリースを見つけないためです。`lookup` は宣言のメジャーバージョンを要求するので、あるサービスのマイナーバージョンに対してビルドした呼び出し元は、同じメジャーのどのマイナーバージョンのエクスポート側でも呼び出せます。メジャーバージョン内では、各変更はどちらの向きでも動き続けます：

- エクスポート側は知らないフィールドを無視するので、新しい呼び出し元が追加したフィールドは、古いエクスポート側には送られなかったかのように届きます。
- 欠けているフィールドは既定値を取り、オプショナルなら `none` になるので、新しいエクスポート側は古い呼び出し元の呼び出しを、追加したフィールドを既定値にして読みます。どちらも持たないフィールドは必須で、なければ呼び出しは `bad_argument` を受け取ります。
- したがって、マイナーバージョンで追加するフィールドは既定値を持つかオプショナルにします。
- マイナーバージョンで追加する関数は新しいインデックスを使います。古いエクスポート側はその関数への呼び出しに `not_found` で応答します。

それ以外の変更は呼び出し元を壊すので、新しいメジャーバージョンが必要です：フィールドの削除、名前の変更、型の変更、既定値のないフィールドの追加、オプショナルなフィールドを必須にすること、関数のインデックスや応答の型の変更、関数の削除です。プラグインは各サービス名を 1 つのバージョンでしかエクスポートしないので、新しいメジャーをエクスポートした時点で、古いメジャーに対してビルドした呼び出し元は `lookup` から `not_found` を受け取ります。

### 応答とエラー {#answers-and-errors}

引数はフィールドごとにフィールド名をキーとする 1 つの NBT コンパウンドとして、応答は 1 つの NBT タグとして渡ります。どちらも ABI が NBT を渡す形式で、タグの種類、続いてその値で、名前はありません。各値はその型に対応するタグとして渡ります（`i32` なら int、`bool` なら byte、`List` ならリスト、`@nbt` 構造体ならコンパウンドなど）。読み取りはそのタグから行い、何も失われない場合はより狭いタグからも読み取ります：`i16`、`i32`、`i64` は byte などのより狭い整数から、`f64` は float から読み取ります。それ以外のタグは別の型です。何も応答しない関数はバイトを送りません。ほかの言語のプラグインは、同じバイト列を `service_call` と自分の `service` 呼び出しでやり取りして、型付きサービスを呼び出したり提供したりできます。

型付きの呼び出しは、[下](#calls)の `service_call` と同じステータスに加えて、次のステータスで失敗します：

| ステータス | いつ |
| --- | --- |
| `not_found` | `lookup` から：プラグインが読み込まれていないか、宣言のメジャーバージョンでその名前のサービスをエクスポートしていない。`call` から：エクスポート側にそのインデックスの関数がない（後のマイナーバージョンで追加された関数など）。 |
| `bad_argument` | エクスポート側が宣言どおりに引数を読めなかった：後ろに何もない 1 つのコンパウンドではない、既定値のないフィールドが欠けている、またはフィールドの型が違う。関数は実行されていません。 |
| `bad_layout` | 応答が、呼び出し元の宣言が示す型の 1 つのタグではない、または宣言が応答を示さないのに空ではない。関数は実行されたので、呼び出し元自身の呼び出しが失敗しない限り、関数がしたことは残ります。 |
| 関数のステータス | 関数が `AbiError` で失敗し、呼び出し元はそのステータスをそのまま受け取ります。関数がしたことは何も残りません。 |

## エクスポート {#exporting}

`@export_fn` と `@export_service` のどちらでも、`RegionCtx`、`GlobalCtx`、`NetCtx` を宣言したハンドラーは、同じスコープからだけ呼び出してください。サービスの作者は、どのスコープから呼び出すかを利用者に伝えてください。SDK は実行前にスコープの不一致を拒否しませんが、ホストは各操作を呼び出し元の実際のスコープに照らして確認します。

`@export_service(name:, version:)` は、バイト列を受け取ってバイト列を返す関数 `fn(ctx, caller: String, input: List<u8>) -> List<u8>` にも付けられます。この関数は `AbiError` で失敗してもかまいません。プラグインの読み込み時にサービスをエクスポートし、呼び出しのたびに、呼び出し元のスコープで、呼び出し元プラグインの ID を `caller`、引数を `input` として関数を実行します。関数が返したものが呼び出し元の結果になります。`version` の既定値は `1.0.0` です。呼び出し元を必要としないサービスは `caller` を省けます：`fn(ctx, input: List<u8>) -> List<u8>`。

読み込まれたプラグインならどれでもサービスを検索して呼び出せます。`caller` はホストが設定するので、プラグインがほかのプラグインになりすまして呼び出すことはできません。呼び出し元のために動作するサービスや、渡された内容を信用するサービスは、まず `caller` を確認し、知らないプラグインを拒否します。

記録されない入力が必要なサービスは `@export_service("live:bank", version: "1.2.0")` を使うか、`service_export` に `live:bank` を渡します。`live:` を付けるのはエクスポート時だけです。`@service_fn` と `service_lookup` では `bank` を使います。同じプラグインで `bank` と `live:bank` を両方エクスポートすると `conflict` が返ります。`live:bank` を検索すると `bad_argument` が返ります。`record-inputs` が有効な場合やリプレイ中は、このエクスポートが拒否されます。

1 つのプラグインがエクスポートできるサービスは 256 個までです。公開名は `live:` を除いて 1～128 バイトです。小文字の `a-z`、`0-9`、`_`、`-` からなる空でない各要素をピリオドでつなぎます。エクスポートするバージョンは 128 バイト、検索時のバージョン要件は 256 バイトまでです。

次の銀行はコインの合計を保持し、ショップ専用に、合計に加算して新しい合計をテキストで返す預け入れサービスをエクスポートします：

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

エクスポートしたサービスへの呼び出しは `service` 呼び出しとして届きます：ターゲットはサービスのハンドルで、入力は 4 バイトのリトルエンディアンの関数のインデックス、続いて呼び出し元の ID（1 バイトの長さとその長さのバイト列）、そして引数です。`calcite.kit` の `service_input` はこれを `function`、`caller`、`args` に分けます。関数に付けた `@export_service` は、そのサービスにその関数 1 つだけをインデックス 0 で与え、ほかのインデックスへの呼び出しには `not_found` で応答します。`service` 呼び出しを自分で処理するプラグインは、構造体に付けた `@export_service` と同じように、1 つのサービスに複数の関数を持たせられます。

## サービスの呼び出し {#calling}

プラグインの読み込み時にサービスを検索します。以降の変更は `@on("service_change")` と `GlobalCtx` で受け取れます。`events` と `messaging` が必要です。`plugin` と `name` の両方を照合してください。通知には登録情報が含まれ、ハンドルは含まれません。現在のサービスを取得するには `service_lookup` にバージョン条件を渡します。

`calcite.services` の `ServiceChange.read(e)` で提供元、名前、バージョン、理由を取得します。`lookup` を呼ぶ前に `matches` で確認します。再読み込みで古い登録の削除が通知された時点でも、`lookup` は新しい登録を検索します。同じ名前のサービスがなくなった場合やバージョンが条件に合わない場合は `not_found` が返ります。サーバーが障害として数えないように、この場合を処理してください。

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

`service_lookup` がサービスを見つけ、`service_call` がその関数の 1 つを呼び出します。型付きの呼び出しも内部ではこれを使います。次のショップは、プレイヤーが `/sell` を実行すると上の銀行にコインを 5 枚預けます：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

サービスは呼び出し元の呼び出しの中で、呼び出し元のスコープで実行され、サービスが行ったことはその呼び出しの一部になります。最も外側の呼び出しが成功すると、そこから届いたすべてのサービスが行ったことも一緒に残ります。その呼び出しが失敗するか障害を起こすと、サービスのデータの書き込み、メッセージ、タスク、プレイヤーへの変更を含め、すべてが取り消されます。1 つの外側の呼び出しの中では、サービスはそれ以前の自分への呼び出しが書き込んだものを読めます。呼び出しとそのサービスが送るメッセージは送った順に届きます：メッセージを 1 つ送ってから、別のメッセージを送るサービスを呼び出した呼び出し元では、自分のメッセージが先に届きます。

呼び出しの取り消しが及ぶのはホストに頼んだことで、サービスのプラグインそのものではありません：そのメモリ、記録したログの行、自分の乱数ストリームから引いた値、メトリクスは残ります。メモリに状態を持つサービスは、呼び出しを数えるのではなく保存したデータから状態を導くようにすれば、取り消された呼び出しの後も正しいままです。

`plugin.toml` の `service_undo = ["bank"]` に公開名を列挙すると、取り消された呼び出しごとに一度 `CALL_KIND_SERVICE_UNDO` が届きます。最外層の呼び出しが終わった後、同じスコープで元のハンドルと入力が渡されます。通知から別のサービスは呼び出せません。

失敗したり障害を起こしたりしたサービスは、自分の作業と自分が呼び出したものを取り消し、呼び出し元はステータスを受け取って処理を続けます。障害は起こしたサービスの側に数えられ、呼び出し元には数えられません。障害が重なると、ほかのプラグインと同じようにサービスのプラグインは無効になります。trap した WebAssembly のサービスは、次の呼び出しで[新しいインスタンス](capabilities-and-budgets.md#faults)を使います。プラグインが `hold_tick` を要求する場合は、代わりにプラグインが起動し直されます。そのプラグインが無効になった後の呼び出しは `stale_handle` を受け取ります。

サービスがプレイヤーに行った変更（接頭辞など）は、呼び出し元ではなくサービスのプラグインのものです：そのプラグインが取り消すことができ、そのプラグインが無効になると消えます。

プラグインは自分のサービスも、呼び出しの連鎖の中ですでに実行中のプラグイン（呼び出し元の呼び出し元を含む）も呼び出せません。呼び出しの連鎖は最大 4 段までです。

サービスのプラグインを[ライブリロード](reloading.md#services)しても、新しいバージョンがすべての呼び出し元の検索の要件を満たすバージョンでサービスをエクスポートし直せば、ハンドルはそのまま使えます。呼び出し元は新しいバージョンを呼び出し続けます。そうでなければ、ハンドルは古くなります。

プロセスの終了までリソースを保持するプラグインでは、`plugin.toml` のトップレベルに `reloadable = false` を指定します。既定値は `true` です。新旧どちらかが `false` を指定していると、プラグインの置き換えに再起動が必要です。使用中の[ローカル認証プロバイダー](providers.md#authentication)の置き換えには必ず再起動が必要です。

`plugin.toml` の `query_services = ["lookup"]` に公開名を列挙すると、`mob_ai` の `sense` と `act` から呼び出せます。問い合わせは読み取りと応答のみ可能です。ホストの変更、乱数の取得、入れ子の呼び出し、mob への命令は `wrong_phase` を返します。WASM では既存のメモリではなく、ロード時の登録情報を持つ使い捨てのインスタンスを使います。信頼されたネイティブコードはホスト ABI の外で永続状態を変更してはいけません。リプレイはサービスを実行せず、予算不足や時間超過を含む記録済みのステータスとバイト列を返します。

`act_services = ["write"]` に列挙した公開サービスは、`mob_ai` の `act` から呼び出せますが、`sense` からは呼び出せません。問い合わせ用 API の読み取り、自プラグインのレコードの書き込みと削除、行動中のモブへの指示の登録が可能です。ワールドの直接変更、他サービスの呼び出し、乱数の取得、外部 I/O はできません。レコードと指示は `act` が成功した場合だけ確定し、障害や予算切れでは取り消されます。リプレイはサービスを実行せず、記録済みのステータスとバイト列を返し、記録した効果を適用します。ゲストのグローバル変数やヒープはトランザクションに含まれません。

## 時間 {#time}

サービスへの各呼び出しには、サービス自身のティック予算として `tick_ms` 全体が与えられ、そのティックでサービスのプラグインが自分の呼び出しに使う時間とは別に数えられます。それを超えて実行したサービスは、予算を超えたほかの呼び出しと同じように障害を起こします。

呼び出しは呼び出し元の時間でも動きます。その上限は、サービス自身の予算と、呼び出し元の残りから 1 ms を引いたもののうち小さいほうで、時間にも燃料にも適用されます。この 1 ms は呼び出し元の予備で、呼び出しが戻った後の処理に使います。WebAssembly の呼び出し元の燃料は、その呼び出し自身に残っている燃料です。予備を超える残りがなければ、呼び出しは始まりません。

サービスは上限で止められます。ネイティブのサービスは燃料が尽きたとき、WebAssembly のサービスは燃料か時間が尽きたときで、その場合は次の呼び出しに新しいインスタンスが使われます。上限で止められた呼び出しや上限を過ぎて終わった呼び出しは取り消され、呼び出し元はステータスとして `budget_exceeded` を受け取ります。呼び出し元にもっと残っていて上限がサービス自身の予算だった場合、そこで止められたサービスや上限を 2 ms より多く過ぎて終わったサービスは、自分の予算を使い切ったサービスと同じく `service_failed` を受け取ります。呼び出し元は、サービスの予算が尽きたのか自分の予算が尽きたのかを区別できます。WebAssembly の呼び出し元が trap することはなく、呼び出しがルーティングの予算を使い切った後は、同じ一番外側の呼び出しの中のそれ以降のサービス呼び出しも、深さに関係なく始まらずに `budget_exceeded` を返します。

呼び出し元が払うのは上限までの時間だけで、それ以上は払いません。そのため、止められた呼び出しや遅れた呼び出しの後でも予備は残ります。その後で自分の予算を超えて処理を続けた呼び出し元は、通常どおり障害を起こします。上限で止められた呼び出しや、上限を過ぎて 2 ms 以内 (Windows の WebAssembly のサービスでは 18 ms 以内) に終わった呼び出しは、誰の障害にもなりません。それより遅く終わったサービスは、自分の予算内であっても、呼び出し元ではなくサービスの障害になります。たとえばスリープするネイティブのサービスは燃料では止まりません。サービスが障害を起こした呼び出しは、レポートも含めてサービスの時間で、呼び出し元には数えられません。 経過時間と CPU 時間の両方が、呼び出し元の負担から除かれます。

サービスが呼び出すサービスの分も同じように払います。その時間は呼び出したサービス自身のものになるため、連鎖の各段階が受け取る時間は少なくなり、それぞれが自分の 1 ms を残します。ただしティックはサービスが止まるまで待ち、それは上限を過ぎてからのこともあります。燃料が数えるのは時間ではなくループの周回と呼び出しなので、ネイティブのサービスは燃料に対してコードの実行が遅いほど遅れて止まり、スリープするサービスのように待っているものは戻るまで止まりません。WebAssembly のサービスは時間でも止められ、上限を過ぎておよそ 1 ms 以内、システムのタイマーが 15.6 ms 刻みで進む Windows ではおよそ 16 ms 以内に止まります。

記録には各呼び出しについて時計が決めたことが残り、再生では自身のタイミングに関係なく、各呼び出しが同じように決まります。再生されるサービスは自身の時計ではなく記録された燃料で動き、呼び出し元にはその時間のうち記録で課された分までしか課されません。

## 管理 RPC メソッド {#management-rpc-methods}

プラグインは、管理サーバーの JSON-RPC API にメソッドを追加することもできます。管理サーバーのクライアントは、管理用シークレットを使ってそれを呼び出します。各メソッドにはプラグインの ID の下で `plugin:<id>/<name>` という名前が付くので、ほかのプラグインやバニラの名前を奪うことはありません。登録には `management_rpc` 機能と権限が必要です。`require-trusted-plugins=true` では、この権限は要求しても付与されません：運用者が `trusted-plugins` でプラグインを信頼するか、`plugins/capabilities.toml` で付与します：

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` は `fn(ctx: GlobalCtx, params: String) -> String` に付けます。この関数は `String` か `AbiError` で失敗してもかまいません。プラグインの読み込み時にメソッドを登録するので、この権限を付与されていないプラグインは読み込まれません。呼び出しのたびに、サーバースレッドのグローバルスコープで、プレイヤーのコマンドと同じくプラグインのクライアント向け予算で関数を実行します。各呼び出しはプラグイン自身の呼び出しとは別にティック予算をまるごと使えますが、クライアント向けの呼び出しがそのティックの分を使い切ると、そのティックの残りの呼び出しはスキップされます。`params` はリクエストの `params` の JSON テキストで、ないときは空です。関数が返したものが JSON テキストの結果で、空なら `null` になります。`String` で失敗するとエラー -32603 を返し、そのテキストを文字の境目で最大 1 KiB に切り詰めてエラーの `data` にします。`AbiError` で失敗すると、同じエラーを `data` なしで返します。どちらも障害には数えられません。

この時計は `plugin:clock/tick` にサーバーのティックで答えます：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

クライアントが `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` を送ると、`{"jsonrpc":"2.0","id":1,"result":1234}` が返ります。

panic、予算による停止、スキップされた呼び出し、JSON でない結果には、-32603 を `data` なしで返し、詳細はログに残ります。panic と予算による停止はクラッシュレポートも書き、どの呼び出しでもそうであるように障害に数えられます。そのため、メソッドは不正な `params` には panic せず `String` で失敗するべきです。panic するリクエストをクライアントが送り続けると、プラグインは無効になります。プラグインのメソッドは、バニラのメソッドと同じく、サーバーが起動してからしか答えません。メソッドはプラグインが無効になるかアンロードされるとなくなり、その後の呼び出しには -32601（メソッドが見つからない）が返ります。ライブリロードは古いバージョンのメソッドを外し、新しいバージョンが自分のメソッドを登録します。リロードに失敗したときは、古いバージョンがメソッドを持ち続けます。

`calcite:plugins` は各プラグインのメソッドを説明とともに一覧にします。`rpc.discover` には載らないため、そのドキュメントはバニラのままです。プラグインのメソッド呼び出しには、そのタイミングに専用の行 `rpc` があります。記録はリクエストをサーバーへのほかの入力と一緒に残すので、再生では各メソッドがもう一度実行されます。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `service_export(name, version)` | サービスをエクスポートし、そのハンドルを返します。グローバルインスタンスで、プラグインの読み込み中。 | 名前やバージョンが無効なら `bad_argument`、プラグインがその名前をすでにエクスポートしていれば `conflict`。記録中やリプレイ中のライブサービスのエクスポートは `denied`、サービス数またはハンドル数の上限に達すると `budget_exceeded`。 |
| `plugin_services(plugin)` | 有効なプラグインのサービスをエクスポート順に列挙します。参照してもハンドルの取得やバージョン要件の登録は行いません。再読み込み中は、新しいバージョンに切り替わるまで以前のサービスを表示します。1 行に 1 組の `name version`。ビルドメタデータは省略します。サービスがなければ空です。`calcite.plugins` の `ServiceList` で読み取ります。リージョン、グローバルインスタンス、ネットワークスレッド。 | ID が不正なら `bad_argument`、プラグインが有効でなければ `not_found`。 |
| `service_lookup(plugin, name, version)` | バージョンが `^1.2` などの要件を満たす、ほかのプラグインのサービスを検索し、そのハンドルを返します。リージョン、グローバルインスタンス、ネットワークスレッド。 | プラグインが読み込まれていないかそのサービスをエクスポートしていなければ `not_found`、ID、名前、要件の形式が誤っていれば `bad_argument`。 |
| `service_call(service, function, input)` | サービスの関数をインデックスで、呼び出し元のスコープで呼び出し、その結果を返します。`input` と結果の内容はサービスが定めます。リージョン、グローバルインスタンス、ネットワークスレッド。 | 下のステータス。 |
| `rpc_register(name, description)` | 管理 RPC メソッド `plugin:<id>/<name>` を登録し、そのハンドルを返します。グローバルインスタンスで、プラグインの読み込み中。 | 名前が `a-z`、`0-9`、`_`、`-`、`.`、`/` からなる 1 から 64 文字でない、`/` で始まるか終わる、または説明が 256 バイトを超えるなら `bad_argument`、プラグインがその名前をすでに登録していれば `conflict`、`management_rpc` がなければ `missing_capability`。 |

`service_call` が失敗するステータス：

| ステータス | いつ |
| --- | --- |
| `stale_handle` | 検索の後で、サービスのプラグインが無効になったか読み込み解除された。または、すべての検索が受け入れるバージョンでサービスをエクスポートしないバージョンにライブリロードされた。 |
| `denied` | サービスが呼び出し元自身のものか、そのプラグインがこの呼び出しの連鎖の中ですでに実行中か、ネイティブでも WebAssembly でもないランタイムで動いているか、連鎖が 4 段の深さに達しているか、`"mob_ai"` の呼び出し元がこのサービスを呼び出せない。 |
| `service_failed` | サービスが panic した、trap した、1 MiB を超える結果を返した、または自分の予算が尽きた。自分の予算が尽きるとは、呼び出し元にもっと残っていて、サービスが自分の予算で止められたか、それを 2 ms より多く過ぎて終わったことです (Windows の WebAssembly のサービスでは 18 ms)。サービスが行ったことは何も残りません。どの場合もサービスの障害が 1 つ数えられますが、1 MiB を超える結果だけは数えられません。 |
| `budget_exceeded` | 呼び出しが始まったときに呼び出し元の時間か燃料に 1 ms の予備を超える残りがなかった、同じ一番外側の呼び出しの中で前の呼び出しがルーティングの予算を使い切った、サービスが呼び出し元の時間か燃料で決まる上限で止められたか上限を過ぎて終わった、自分の予算で動くサービスがそれを 2 ms 以内で過ぎて終わった、またはサービスが変更したもので呼び出し元のキューにある変更が上限を超える。サービスが行ったことは何も残りません。サービスの障害になるのは、上限を 2 ms (Windows の WebAssembly のサービスでは 18 ms) より多く過ぎて終わったときだけです。 |
| `bad_argument` | `input` が 1 MiB を超えている。 |
| サービス自身のステータス | サービスが負のステータスで失敗し、呼び出し元はそれをそのまま受け取る。サービスが行ったことは何も残りません。 |

リファレンス（英語）：[サービス](../../../../../docs/plugins/api/service.md)、[rpc](../../../../../docs/plugins/api/rpc.md)。
