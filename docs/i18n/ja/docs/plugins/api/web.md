---
title: ウェブページ
description: サーバー自身のポートでウェブページを公開し、プレイヤーのブラウザーから開けるアドレスを取得します。
---

# ウェブページ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

リクエストを同じマシンのプログラムに渡すサーバー自身のポート上のパスと、プレイヤーのブラウザーがそれを開くアドレス。

## web_route

これ以降、`path` 以下へのウェブリクエストを、ティックの外で `address` のプログラムに渡します。複数のパスが当てはまる場合は最も長いものが使われます。ルートは、手放すか、プラグインが無効化またはアンロードされるまで、このプラグインのものです。ホットリロード後の新しいバージョンは自分で設定し直します。サーバーを起動するたびにも設定が必要です。Calcite はクライアントが名乗る接続元の情報を取り除き、自身の `X-Forwarded-For`、`X-Forwarded-Host`、`X-Forwarded-Proto`、`X-Real-IP`、`Forwarded` を加えるので、プログラムは外部からのリクエストとプラグイン自身のものを見分けられます。`address` が応答しない間、訪問者には 503 が返ります。同じパスをもう一度設定するとアドレスが変わります。他のプラグインがそのパスを持っている場合は `conflict`、使えないパスやアドレスには `bad_argument`、ルートが 32 個を超えると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | `/` や `/map/` のように `/` で始まり `/` で終わるパス。最大 256 バイトで、`%`、`?`、`#`、`//` や、`.` または `..` だけの部分は使えません。 |
| `address` | `str` | `127.0.0.1:<port>` または `[::1]:<port>`。空にするとパスを手放します。 |

成功時は 0 を返します。

## web_url

プレイヤーのブラウザーがこのプラグインのページを開くアドレス。運営者が `plugin-web-url` を設定している場合は、その後に `path` を付けたものです。それ以外は `http://<host>:<port><path>` で、そのプレイヤーのクライアントが接続したホストと、ページを公開しているポートを使います。このプラグインのどのルートにも当てはまらないパスには `not_found` を返します。設定がなく、アドレスを特定できない場合は `denied` を返します。Velocity 転送を使っている場合、クライアントが送ったホストが通常の名前でも IP アドレスでもない場合、`plugin-web-bind` が同じマシンからしか届かないアドレスの場合です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | プレイヤーの接続、または現在の接続を表すハンドル。 |
| `path` | `str` | ページのパス。`/at/1/2#key=abc` のように、クエリやフラグメントを付けられます。 |

結果: `str`. アドレス。
