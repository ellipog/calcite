---
title: Messages
description: The calcite_v1 functions in the message group.
---

# Messages

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Messages between a plugin's instances and to other plugins, delivered at the barrier in a fixed order (D16, D50).

## message_send

Sends a message to one of the plugin's own instances, delivered at the barrier.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Where it goes. |
| `key` | `u64` | The target's handle, or 0 for the global instance. |
| `channel` | `u32` | The channel the receiver's `on_call` gets. |
| `payload` | `bytes` | The payload, encoded by the plugin. |
| `flags` | `u32` | Bits: 1 keep it for an offline player until they join, 2 load the target's chunk if it isn't loaded. |

成功時は 0 を返します。

## message_send_plugin

Sends a message to another plugin's global instance, delivered at the barrier.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global | `messaging` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `plugin` | `str` | The receiving plugin's ID. |
| `channel` | `u32` | The channel. |
| `payload` | `bytes` | The payload. |

成功時は 0 を返します。
