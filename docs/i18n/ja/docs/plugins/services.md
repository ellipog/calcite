---
title: サービス
description: あるプラグインが名前とバージョンを付けてエクスポートし、ほかのプラグインが呼び出す関数。
---

# サービス

サービスは、あるプラグインがほかのプラグインから呼び出せるようにエクスポートする関数の集まりで、各プラグインがネイティブでも WebAssembly でも、バイト列を受け取ってバイト列を返します。プラグインは読み込み中に名前とセマンティックバージョンを付けてサービスをエクスポートし、ほかのプラグインはエクスポートしたプラグインの ID、名前、バージョンの要件でそれを検索し、インデックスで関数を呼び出します。

呼び出しには `services` 機能と `messaging` 権限が必要です。この権限は要求すれば付与されます。

## エクスポート {#exporting}

`@export_service(name:, version:)` は `fn(ctx, input: List<u8>) -> List<u8>` に付けます。この関数は `AbiError` で失敗してもかまいません。プラグインの読み込み時にサービスをエクスポートし、呼び出しのたびに、呼び出し元のスコープで、引数を `input` として関数を実行します。関数が返したものが呼び出し元の結果になります。`version` の既定値は `1.0.0` です。

次の銀行はコインの合計を保持し、合計に加算して新しい合計をテキストで返す預け入れサービスをエクスポートします：

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT}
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
pub fn deposit(ctx: GlobalCtx, input: List<u8>) -> List<u8> ! AbiError {
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

エクスポートしたサービスへの呼び出しは `service` 呼び出しとして届きます：ターゲットはサービスのハンドルで、入力は 4 バイトの関数のインデックスで始まり、引数が続きます。`@export_service` は各サービスに関数を 1 つ与え、インデックスは無視します。`service` 呼び出しを自分で処理するプラグインは、1 つのサービスに複数の関数を持たせられます。

## サービスの呼び出し {#calling}

`service_lookup` がサービスを見つけ、`service_call` がその関数の 1 つを呼び出します。次のショップは、プレイヤーが `/sell` を実行すると上の銀行にコインを 5 枚預けます：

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

サービスは呼び出し元の呼び出しの中で、呼び出し元のスコープで実行され、サービスが行ったことはその呼び出しの一部になります。最も外側の呼び出しが成功すると、そこから届いたすべてのサービスが行ったことも一緒に残ります。その呼び出しが失敗するか障害を起こすと、サービスのデータの書き込み、メッセージ、タスク、プレイヤーへの変更を含め、すべてが取り消されます。1 つの外側の呼び出しの中では、サービスはそれ以前の自分への呼び出しが書き込んだものを読めます。

失敗したり障害を起こしたりしたサービスは、自分の作業と自分が呼び出したものを取り消し、呼び出し元はステータスを受け取って処理を続けます。障害は起こしたサービスの側に数えられ、呼び出し元には数えられません。障害が重なると、ほかのプラグインと同じようにサービスのプラグインは無効になります。

プラグインは自分のサービスも、呼び出しの連鎖の中ですでに実行中のプラグイン（呼び出し元の呼び出し元を含む）も呼び出せません。

## 呼び出し {#calls}

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `service_export(name, version)` | サービスをエクスポートし、そのハンドルを返します。グローバルインスタンスで、プラグインの読み込み中。 | 名前やバージョンが無効なら `bad_argument`、プラグインがその名前をすでにエクスポートしていれば `conflict`。 |
| `service_lookup(plugin, name, version)` | バージョンが `^1.2` などの要件を満たす、ほかのプラグインのサービスを検索し、そのハンドルを返します。リージョン、グローバルインスタンス、ネットワークスレッド。 | プラグインが読み込まれていないかそのサービスをエクスポートしていなければ `not_found`、ID、名前、要件の形式が誤っていれば `bad_argument`。 |
| `service_call(service, function, input)` | サービスの関数をインデックスで、呼び出し元のスコープで呼び出し、その結果を返します。`input` と結果の内容はサービスが定めます。リージョン、グローバルインスタンス、ネットワークスレッド。 | 下のステータス。 |

`service_call` が失敗するステータス：

| ステータス | いつ |
| --- | --- |
| `stale_handle` | 検索の後で、サービスのプラグインが無効になったか読み込み解除された。 |
| `denied` | サービスが呼び出し元自身のものか、そのプラグインがこの呼び出しの連鎖の中ですでに実行中か、連鎖が 8 段の深さに達している。 |
| `service_failed` | サービスが panic した、trap した、自分の燃料や時間を超えた、または 1 MiB を超える結果を返した。サービスが行ったことは何も残りません。 |
| `budget_exceeded` | サービスが行ったことで、呼び出し元が自分の予算を超える。 |
| `bad_argument` | `input` が 1 MiB を超えている。 |
| サービス自身のステータス | サービスが負のステータスで失敗し、呼び出し元はそれをそのまま受け取る。サービスが行ったことは何も残りません。 |

リファレンス（英語）：[サービス](../../../../../docs/plugins/api/service.md)。
