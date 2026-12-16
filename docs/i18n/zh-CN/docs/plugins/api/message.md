---
title: Messages
description: The calcite_v1 functions in the message group.
---

# Messages

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Messages between a plugin's instances and to other plugins, delivered at the barrier in a fixed order (D16, D50).

## message_send

Sends a message to one of the plugin's own instances, delivered at the barrier.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | Where it goes. |
| `key` | `u64` | The target's handle, or 0 for the global instance. |
| `channel` | `u32` | The channel the receiver's `on_call` gets. |
| `payload` | `bytes` | The payload, encoded by the plugin. |
| `flags` | `u32` | Bits: 1 keep it for an offline player until they join, 2 load the target's chunk if it isn't loaded. |

成功时返回 0。

## message_send_plugin

Sends a message to another plugin's global instance, delivered at the barrier.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global | `messaging` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | The receiving plugin's ID. |
| `channel` | `u32` | The channel. |
| `payload` | `bytes` | The payload. |

成功时返回 0。
