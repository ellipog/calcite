---
title: 管理 RPC
description: サーバーの管理 API に、ほかのプログラムが呼び出せるメソッドを追加します。
---

# 管理 RPC

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインが管理サーバーの JSON-RPC API に追加し、管理クライアントが呼び出すメソッド。

## rpc_register

管理サーバーの JSON-RPC API に `plugin:<id>/<name>` という名前でメソッドを登録します。`<id>` はこのプラグインの ID です。呼び出しはグローバルスコープの `rpc` 呼び出しとして届き、プレイヤーのコマンドと同じくサーバースレッドでクライアント用の予算内で実行されます。リクエストも含めて `--replay` 用に記録されます。`rpc.discover` には表示されません。`calcite:plugins` はプラグインごとにメソッドと説明を一覧表示します。プラグインが無効化またはアンロードされるとメソッドは消え、稼働中の再ロードでは新バージョンが独自のメソッドを登録します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, ロード時のみ | `management_rpc` | `management_rpc` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | メソッド名は 1～64 文字で、使えるのは `a` から `z`、`0` から `9`、`_`、`-`、`.`、`/` です。先頭または末尾に `/` は使えません。違反すると `bad_argument`、このプラグインが登録済みなら `conflict` を返します。 |
| `description` | `str` | `calcite:plugins` に表示する処理の説明。最大 256 バイトで、超えると `bad_argument`。 |

結果: [`handle:rpc_method`](README.md#handles). メソッド。対応する `rpc` 呼び出しのターゲットになります。
