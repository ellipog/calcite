---
title: メッセージ
description: プラグインのインスタンス間や、ほかのプラグインにデータを送ります。
---

# メッセージ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

同じプラグインのインスタンス間や別のプラグインに送るメッセージ。バリアで決まった順序で配信します (D16、D50)。

## message_send

同じプラグインのインスタンスにメッセージを送り、バリアで配信します。成功は、メッセージが受け付けられたことを示すもので、届いたことを示すものではありません。それまでに宛先がなくなることもあります。ネット呼び出しからは、その呼び出しが成功して戻ったときに送られるため、ペイロードのハンドラーは自分のプレイヤーがいるリージョンに処理を渡せます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | メッセージの宛先。 |
| `key` | `u64` | 対象のハンドル。0 はグローバルインスタンスを表します。 |
| `channel` | `u32` | 受信側の `on_call` が受け取るチャンネル。 |
| `payload` | `bytes` | プラグインがエンコードしたペイロード。 |
| `flags` | `u32` | フラグビット: 1 はオフラインのプレイヤーが参加するまで保持し、2 は未ロードのチャンク宛てのメッセージを保持して、そのチャンクをロードします。 |

成功時は 0 を返します。

## message_send_plugin

別のプラグインのグローバルインスタンスにメッセージを送り、バリアで配信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | 受信側プラグインの ID。 |
| `channel` | `u32` | チャンネル。 |
| `payload` | `bytes` | ペイロード。 |

成功時は 0 を返します。
