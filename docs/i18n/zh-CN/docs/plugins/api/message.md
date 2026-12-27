---
title: 消息
description: 在插件的各个实例之间以及向其他插件发送数据。
---

# 消息

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

在同一插件的实例之间或向其他插件发送的消息，在屏障处按固定顺序投递（D16、D50）。

## message_send

向同一插件的某个实例发送消息，在屏障处投递。调用成功表示消息已被接受，而不是已到达：目标仍可能在此之前消失。从网络调用中发送时，消息会在调用成功返回后发出，因此负载处理器可以把工作交给其玩家所在的区域。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 92 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_message_send(uint64_t ctx, uint32_t target, uint64_t key, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `target` | [`enum:MessageTarget`](types.md#messagetarget) | 投递目的地。 |
| `key` | `u64` | 目标的句柄，0 表示全局实例。 |
| `channel` | `u32` | 接收方的 `on_call` 收到的通道。 |
| `payload` | `bytes` | 由插件编码的消息内容。 |
| `flags` | `u32` | 标志位：1 为离线玩家保留消息直到上线；2 为未加载的区块保留消息，并加载该区块。 |

成功时返回 0。

## message_send_plugin

向另一个插件的全局实例发送消息，在屏障处投递。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 93 | 1.0 | region, global, server, live | `messaging` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_message_send_plugin(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint32_t channel, const uint8_t* payload_ptr, size_t payload_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | 接收方插件的 ID。 |
| `channel` | `u32` | 通道。 |
| `payload` | `bytes` | 消息内容。 |

成功时返回 0。
