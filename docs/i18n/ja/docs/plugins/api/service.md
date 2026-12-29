---
title: サービス
description: 名前とバージョンを付けてほかのプラグインに関数を提供し、ほかのプラグインが提供する関数を呼び出します。
---

# サービス

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

あるプラグインがエクスポートし、他のプラグインが呼び出す型付きサービス。ネイティブでも WASM でも使えます。

## service_export

サービスを他のプラグイン向けにエクスポートします。呼び出しは `service` 呼び出しとして届きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 94 | 1.0 | global, ロード時のみ | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_export(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | サービス名。 |
| `version` | `str` | サービスのセマンティックバージョン。例: `1.2.0`。 |

結果: [`handle:service`](README.md#handles). サービス。

## service_lookup

バージョン要件を指定して、別のプラグインのサービスを探します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 95 | 1.0 | region, global, net, server, live | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_lookup(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* version_ptr, size_t version_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | サービスをエクスポートするプラグインの ID。 |
| `name` | `str` | サービス名。 |
| `version` | `str` | バージョン要件。例: `^1.2`。 |

結果: [`handle:service`](README.md#handles). サービス。

## service_call

呼び出し元のスコープで別のプラグインのサービス関数を呼び出します。サービスの処理は呼び出し元自身の呼び出しが成功した場合にのみ確定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 96 | 1.0 | region, global, net, server, live | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_service_call(uint64_t ctx, uint64_t service, uint32_t function, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `service` | [`handle:service`](README.md#handles) | サービス。 |
| `function` | `u32` | サービス内での関数のインデックス。 |
| `input` | `bytes` | サービスが定義する引数。 |

結果: `bytes`. サービスが定義する結果。

## plugin_services

有効なプラグインのサービスをエクスポート順に列挙します。参照してもハンドルの取得やバージョン要件の登録は行いません。再読み込み中は、新しいバージョンに切り替わるまで以前のサービスを表示します。ID が不正なら `bad_argument`、プラグインが有効でなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, net, server, live | `messaging` | `services` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_plugin_services(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | サービスを公開するプラグインの ID。 |

結果: `str`. 1 行に 1 組の `name version`。行のそれより後ろにあるデータは読み飛ばしてください。今後のバージョンで追加される可能性があります。ビルドメタデータは省略します。サービスがなければ空です。
