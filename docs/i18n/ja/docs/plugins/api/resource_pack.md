---
title: リソースパック
description: プラグインからリソースパックを公開し、プレイヤーが各パックをダウンロードするアドレスを取得します。
---

# リソースパック

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

サーバーの稼働中にプラグインが公開するパックと、プレイヤーがそれぞれをダウンロードするアドレス。

## resource_pack_publish

プレイヤーがダウンロードできるリソースパックを、ティック処理の外で公開します。Calcite はパックを読み込むか zip にまとめ、ルートに `pack.mcmeta` がある zip であることを確認し、ハッシュを計算して独自のコピーを保持します。そのため、後でプラグインのファイルを変更しても配信内容は変わりません。コールバックの実行時にはパックは公開済みで、取り下げるか、置き換えるか、プラグインがアンロードされるまで公開が続きます。ライブリロードとホットリスタートでは維持されます。通常の起動後はもう一度公開してください。同じ名前で再び公開すると、新しいパックの準備ができた時点で置き換わり、失敗した場合は以前のパックが残ります。プレイヤーにパックが提示されることはありません。`resource_pack_url` のアドレスを伝えてください。パックは 1 つ 250 MiB（クライアントがダウンロードできる上限）まで、プラグインごとに 128 個、合計 1 GiB までです。フォルダー外のパスや、実行中の操作が 256 件ある場合は `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | なし | `resource_packs` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインがパックに付ける名前。`a` から `z`、`0` から `9`、`_`、`-`、`.` の 1 から 64 文字で、それ以外は `bad_argument` です。 |
| `source` | [`enum:PackSource`](types.md#packsource) | パックを作る元。 |
| `data` | `bytes` | `file` と `folder` では `plugins/<id>/files/` からの相対パス（UTF-8）、`bundle` では `assets/` からの相対パス、`zip` では zip、`entries` では複合タグ。 |
| `file_name` | `str` | ブラウザーがパックを保存するときの名前。空の場合は `<name>.zip` です。ASCII の英数字、空白、`._-()+` 以外の文字は `_` になります。 |
| `callback` | `u32` | 完了時にプラグインの `on_call` が受け取るコールバック番号。その後 `async_result` は名前なし NBT 複合タグを返します。`ok` と `name` に続いて `sha1`（String、小文字の 16 進数）、`size`（Long）、`path`（String、`/<sha1>.zip`）、または `error` です。 |

結果: [`handle:async_op`](README.md#handles). 操作。完了前なら `async_cancel` で中止できます。

## resource_pack_withdraw

このプラグインが公開したパックを 1 つ、またはすべて取り下げます。リージョンスコープではティックの終わりに反映されます。始まっているダウンロードは最後まで続き、新しいリクエストには 404 を返します。すでにパックを読み込んだプレイヤーの側では、パックはそのまま残ります。該当するパックがない名前を渡してもエラーにはなりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | なし | `resource_packs` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | パックの名前。空の場合はこのプラグインのすべてのパック。 |

成功時は 0 を返します。

## resource_pack_list

このプラグインが公開しているパックを名前順に列挙します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | なし | `resource_packs` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 複合タグの名前なし NBT リスト。文字列の `name`、`sha1`（小文字の 16 進数）、`file_name` と、`size`（Long）を含みます。

## resource_pack_url

プレイヤーがこのプラグインのパックをダウンロードするアドレス。運営者が `plugin-resource-pack-url` を設定している場合は、その後に `<sha1>.zip` を付けたものです。それ以外は `http://<host>:<port>/<sha1>.zip` で、そのプレイヤーのクライアントが接続したホストとポートを使い、ゲームのポートが応答します。該当するパックがない名前には `not_found` を返します。設定がなく、アドレスを特定できない場合は `denied` を返します。Velocity 転送を使っている場合や、クライアントが送ったホストが通常の名前でも IP アドレスでもない場合です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | なし | `resource_packs` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | プレイヤーの接続、または現在の接続を表すハンドル。 |
| `name` | `str` | パックの名前。 |

結果: `str`. アドレス。
