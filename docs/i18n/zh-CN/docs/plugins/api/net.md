---
title: 协议和连接
description: calcite_v1 网络组中的函数。
---

# 协议和连接

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

原始数据包、握手、自定义负载通道、配置任务、注册表重映射和登录判定。原始数据包函数与特定协议版本绑定。

## packet_intercept

拦截客户端发送或接收的一类数据包。数据包在网络上下文中以 `packet` 调用送达。登录状态返回 `unsupported`；Calcite 保留的数据包返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, 仅加载阶段 | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | 连接状态。 |
| `direction` | [`enum:Direction`](types.md#direction) | 传输方向。 |
| `packet` | `u32` | 此协议版本的数据包 ID。 |
| `priority` | [`enum:Priority`](types.md#priority) | 处理程序运行的时机。 |

结果： [`handle:subscription`](README.md#handles). 订阅。

## packet_read

被拦截数据包的主体，不含长度和 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 主体。

## packet_replace

替换被拦截数据包的主体。对于服务器发送且客户端按服务器列表中的位置来应答的包，返回 `denied`；主体超过 1 MiB 时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | 新主体。 |

成功时返回 0。

## packet_cancel

丢弃被拦截的数据包。对于握手包，以及服务器发送的、内容由 Calcite 为此连接保留或需要客户端回应的数据包，返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

成功时返回 0。

## packet_send

向连接发送由插件构建的数据包。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | 数据包对应的状态，必须与连接状态一致。 |
| `packet` | `u32` | 数据包 ID。 |
| `data` | `bytes` | 主体。 |

成功时返回 0。

## handshake_read

当前连接的握手，与客户端发送的一致。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 握手数据包的主体。

## handshake_replace

在 Calcite 读取之前替换当前连接的握手，与代理转发类似。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | 新主体。 |

成功时返回 0。

## channel_register

注册自定义负载通道，通过 `minecraft:register` 公告。该通道的负载作为调用输入送达。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, 仅加载阶段 | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `channel` | `str` | 通道 ID。 |
| `states` | `u32` | 通道开放的状态，每个 `ProtocolState` 值对应一位。 |

成功时返回 0。

## custom_payload_send

通过已注册通道发送自定义负载。在区域和全局调用中，成功表示已排队，不表示送达。调用成功后，若连接已失效、协议状态已变为通道不支持的状态，或客户端未在游戏状态公告该通道，网络层会丢弃负载。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `channel` | `str` | 通道 ID。 |
| `payload` | `bytes` | 负载。 |

成功时返回 0。

## config_task_register

注册配置任务。每条连接在配置结束前都会运行它，可用于检测模组、限制版本或同步注册表。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, 仅加载阶段 | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 插件命名空间中的任务名称。 |

结果： [`handle:config_task`](README.md#handles). 任务。

## config_task_finish

结束连接的配置任务。配置可继续进行，也可断开客户端连接。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `task` | [`handle:config_task`](README.md#handles) | 任务。 |
| `accept` | `bool` | 是否允许客户端继续。 |
| `reason` | `bytes` | 用 NBT 文本组件表示的拒绝原因，也可为空。 |

成功时返回 0。

## registry_remap

为单条连接重映射注册表的网络 ID，以支持模组使用不同编号的客户端。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `registry` | [`enum:Registry`](types.md#registry) | 注册表。 |
| `mapping` | `bytes` | 小端序 `u32` 数值对：先是服务器 ID，再是客户端 ID。 |

成功时返回 0。

## auth_complete

决定是否允许认证提供程序处理的登录。在提供程序调用中使用连接句柄。在后续全局回调中使用该调用提供的登录令牌。仅在回调成功时应用决定。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global | `auth` | `providers` | 不绑定协议版本 |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | net 作用域中的当前连接，或 global 作用域中的延迟登录令牌。 |
| `accept` | `bool` | 是否允许登录。 |
| `profile` | `bytes` | 无名 NBT 复合标签：`uuid`（四个整数的数组）、`name`（字符串）和 `properties`（复合标签列表，含字符串 `name`、`value` 和可选的 `signature`）；拒绝时在 `reason` 中提供文本组件。 |

成功时返回 0。

## packet_intercept_for

为单条连接或所有连接启用或禁用插件的一项发往客户端的数据包拦截。为所有连接设置时，也适用于以后建立的连接，并清除逐连接设置。默认对所有连接启用。加载时只能设置所有连接，以指定初始状态。在网络调用中，设置对该调用返回后发送的包生效；其他上下文中从下一刻开始生效。若订阅不是此插件的出站拦截，或键不是连接句柄，返回 `bad_handle`；连接已失效时返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | 来自 `packet_intercept` 的发往客户端的数据包拦截。 |
| `connection` | `u64` | 连接的句柄，0 表示所有连接。 |
| `on` | `bool` | 是否拦截其数据包。 |

成功时返回 0。
