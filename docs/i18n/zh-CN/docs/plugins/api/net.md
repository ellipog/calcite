---
title: 协议和连接
description: 读取、更改和发送原始数据包，使用自定义载荷通道，并决定谁可以登录。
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

向连接发送由插件构建的数据包。在服务器作用域中，它与同一调用中的消息、标题和菜单按先后顺序发出；在区域或全局实例中，则在下一刻开始时发出。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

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
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | 不绑定协议版本 |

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
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | 不绑定协议版本 |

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

为单条连接或所有连接启用或禁用插件的一项发往客户端的数据包拦截。为所有连接设置时，也适用于以后建立的连接，并清除逐连接设置。默认对所有连接启用。加载时只能设置所有连接，以指定初始状态。在网络调用中，设置对该调用返回后发送的包生效；在服务器作用域中，对该调用顺序中在它之后发送的内容生效；其他上下文中从下一刻开始生效。若订阅不是此插件的出站拦截，或键不是连接句柄，返回 `bad_handle`；连接已失效时返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | 来自 `packet_intercept` 的发往客户端的数据包拦截。 |
| `connection` | `u64` | 连接的句柄，0 表示所有连接。 |
| `on` | `bool` | 是否拦截其数据包。 |

成功时返回 0。

## connection_translate

在握手包调用期间独占接管当前连接的原始帧转换。接管后，status、login、configuration 和 play 中的所有入站帧都会在 Calcite 解码前以 `frame` 调用交给该插件，Calcite 发出的所有出站帧也会在编码后以 `frame` 调用交给该插件（包括仅观察包和状态切换包）。在 `PRIORITY_OBSERVE` 返回 `denied`，握手外返回 `wrong_phase`，协议号非正或标志未知返回 `bad_argument`，已被其他插件接管返回 `conflict`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 当前连接。 |
| `client_protocol` | `i32` | 客户端使用的协议版本号（正整数）。 |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | `TranslateFlag` 位掩码（标准转换传 0）。 |

成功时返回 0。

## frame_replace

同时替换当前 `frame` 调用的数据包 ID 和包体。入站替换会按新 ID 由 Calcite 解码；出站替换直接写入客户端连接，不受仅观察限制或服务端包 ID 表限制。在收发 `frame` 调用外返回 `wrong_phase`，ID 超过 `0x7FFFFFFF` 或包体超过 2 MiB 返回 `bad_argument`，超出 8 MiB 修改上限返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `packet` | `u32` | 替换后的线上包 ID。 |
| `data` | `bytes` | 不含长度与包 ID 的替换包体。 |

成功时返回 0。

## frame_emit

在通过 `connection_translate` 接管的连接上发送一条原始协议帧。`clientbound` 帧按调用顺序与 `connection_set_encryption`、`connection_set_compression` 一起直接写入客户端；`serverbound` 帧直接送入 Calcite 入站包处理，不再重入 `frame`。在 `global` 作用域调用会在网络线程上应用。未接管或在 `PRIORITY_OBSERVE` 返回 `denied`，在 `closed`、认证提供程序调用或 `accepted` 下的 `serverbound` 返回 `wrong_phase`，方向无效、包 ID 超过 `0x7FFFFFFF` 或包体超过 2 MiB 返回 `bad_argument`，连接已关闭返回 `stale_handle`，超过 8 MiB 返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 已接管的连接。 |
| `direction` | [`enum:Direction`](types.md#direction) | 向 Calcite 注入服务端包或向客户端发送数据包。 |
| `packet` | `u32` | 线上包 ID。 |
| `data` | `bytes` | 不含长度与包 ID 的包体。 |

成功时返回 0。

## connection_state_read

读取此插件保存在 `connection` 上的私有每连接字节缓冲区；未设置时返回空字节。状态按插件隔离，连接关闭时自动释放。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 目标连接。 |

结果： `bytes`. 已保存的字节，未设置时为空。

## connection_state_write

将此插件的私有每连接字节缓冲区写入 `connection`（最多 256 KiB；传空则清除）。对同一次调用的后续读取立即可见，并在多次调用间持续保存直到连接断开。在 `closed` 或认证提供程序调用返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 目标连接。 |
| `data` | `bytes` | 要保存的字节（最多 256 KiB；为空则清除）。 |

成功时返回 0。

## connection_protocol_set

设置当前连接记录的客户端协议版本号，供 `connection_info` 返回并在正版模式登录时用于 X25519 会话密钥派生。在 `PRIORITY_OBSERVE` 或已被其他插件用 `connection_translate` 接管时返回 `denied`，协议号非正返回 `bad_argument`，在 `closed`、`accepted`、认证提供程序调用、加密启动后或 configuration/play 中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 当前连接。 |
| `protocol` | `i32` | 客户端协议版本号（正整数）。 |

成功时返回 0。

## connection_info

以无名二进制 NBT 复合标签返回 `connection` 的元数据，包含 `handle` (Long)、`protocol` (Int)、`server_protocol` (Int)、`server_version` (String)、`state` (Int, `ProtocolState`)、`online_mode` (Byte)、`velocity_forwarding` (Byte)、`compression_threshold` (Int，服务器配置的阈值，禁用时为 -1)、`encrypted` (Byte)、`compressed` (Byte)、`translated` (Byte)、`host` (String，客户端连接的主机)、`typed_host` (String，玩家输入的主机；SRV 记录将其指向别处时与 `host` 不同。只有 26.4 及以后的客户端会提供，否则与 `host` 相同)、`port` (Int)、`peer_ip` (String)、`peer_port` (Int)，以及自 1.900 起的 `transferred`（Byte，是否由另一台服务器将客户端转移过来）、`brand`（String，客户端的自称，在其告知之前没有）、`channels`（String 的 List，即客户端声明的自定义数据通道）和 `options`（Compound，即客户端自己的选项：`locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system`, `hidden`), `chat_colors` (Byte), `skin_parts` (Int), `main_hand` (String: `left`, `right`), `text_filtering` (Byte), `server_listing` (Byte), `particles` (String: `all`, `decreased`, `minimal`)）；插件给玩家另起名字期间，还有 `display_name`（文本组件）和 `display_end`（String，结尾的 `§` 代码）。插件设置之后，还有玩家列表上方和下方的文本组件 `header` 和 `footer`，以及设置次数 `tab_count` (Int)。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 目标连接。 |

结果： `bytes`. 包含连接与服务端协议元数据的无名二进制 NBT 复合标签。

## connection_disconnect

以 `reason` 正常断开 `connection`，按当前状态发送对应断开包（握手 login/transfer 或 login 发送 `login_disconnect`，configuration/play 发送 `disconnect`，status 或未收到握手时直接关闭）。在 `PRIORITY_OBSERVE` 返回 `denied`，在 `closed`、认证提供程序调用或正在转换断开包时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 要断开的连接。 |
| `reason` | `bytes` | NBT 文本组件格式的断开原因，为空时使用默认消息。 |

成功时返回 0。

## connection_set_encryption

在通过 `connection_translate` 接管的连接上启用 AES-128-CFB8 传输加密，与 `frame_emit` 保持精确调用顺序。26.4 之前的对称加密传 16 字节（`in_key = in_iv = out_key = out_iv = secret`），26.4 及以上的分离密钥加密传 64 字节（`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`）。未接管返回 `denied`，其他长度返回 `bad_argument`，不在 login 或加密已启用返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 已接管的连接。 |
| `keys` | `bytes` | 16 字节（对称密钥）或 64 字节（`in_key`, `in_iv`, `out_key`, `out_iv`）。 |

成功时返回 0。

## connection_set_compression

在通过 `connection_translate` 接管的连接上设置 zlib 压缩，与 `frame_emit` 保持精确调用顺序。非负字节数启用压缩，-1 禁用压缩。未接管返回 `denied`，小于 -1 返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 已接管的连接。 |
| `threshold` | `i32` | 压缩阈值（字节），或 -1 表示禁用。 |

成功时返回 0。

## connection_login_complete

完成通过 `connection_translate` 与 `TRANSLATE_FLAG_OWN_LOGIN` 接管的连接登录。不发送 26.4.1 登录包，直接执行 Calcite 的常规准入检查（`pre_auth`、封禁、白名单、人数上限、`player_login` 事件与重复登录处理），然后默认立即进入 configuration，或在 `enter_configuration` 为 0 时在 `ProtocolSwitching` 中等待 `login_acknowledged`。未以 `own_login` 接管或在 `PRIORITY_OBSERVE` 返回 `denied`，不在 login、在 `closed` 或已开始完成流程返回 `wrong_phase`，资料复合标签无效返回 `bad_argument`（超过 1 MiB、用户名无效、超过 16 个属性，或属性的 `name`/`value`/`signature` 分别超过 64/32767/1024 个 UTF-16 代码单元）。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 已接管的连接。 |
| `profile` | `bytes` | 无名二进制 NBT 复合标签，包含必填 `name` (String)、可选 `uuid`（带或不带连字符的 String 或长度为 4 的 IntArray）、可选 `properties`（最多 16 个 `{name, value, signature?}` 列表）和可选 `enter_configuration`（Byte 或 Int，默认 1）。 |

成功时返回 0。

## registry_remap_fallback

为当前连接的某个注册表设置多对一出站回退映射，允许多个服务端 ID 映射到同一个客户端 ID（例如将新方块映射为石头）。会替换该注册表上已有的双射或回退映射。`block` 使用 `(server_block_state_id, client_block_state_id)` 对，其余注册表使用 `(server_id, client_id)` 对。空映射仅清除回退而不影响双射 `registry_remap`。在 `PRIORITY_OBSERVE` 返回 `denied`，在非握手数据包钩子、`closed`、`accepted` 或认证提供程序调用返回 `wrong_phase`，未知注册表、长度不能被 8 整除、服务端 ID 重复或客户端 ID 超出范围返回 `bad_argument`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 当前连接。 |
| `registry` | [`enum:Registry`](types.md#registry) | 目标注册表。 |
| `mapping` | `bytes` | 小端 `u32` 成对列表：服务端 ID（`block` 为方块状态 ID），后接客户端回退 ID。 |

成功时返回 0。

## custom_payload_channel

标识当前自定义载荷的频道。数字目标和载荷的字节保持不变。只有在此插件所属频道的网络 `message` 回调中才能调用此函数，其他情况下（包括配置任务期间）返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 包含命名空间的完整频道 ID。

## connection_server_steers

设置是否由服务器移动 `connection` 上的玩家所驾驭的坐骑或载具，用于客户端尚不自行移动它们的旧版本的转译客户端。启用期间，玩家驾驭的马、骆驼、猪、炽足兽、鹦鹉螺、快乐恶魂、船或竹筏会按其最近一次 `player_input` 的按键、视线和骑乘跳跃移动，与当前客户端移动它的方式相同。移动会像发送给其他能看到它的人一样发送给该玩家，并忽略其针对它的 `move_vehicle`。默认关闭，设置后一直保持，直到再次设置或连接关闭。在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `on` | `bool` | 是否由服务器移动其驾驭的对象。 |

成功时返回 0。

## connection_clicks_by_item

设置当 `connection` 上的 `container_click` 未给出某个物品堆的组件时，是否仅按物品和数量比较该物品堆，用于无法像服务器那样描述组件的转译客户端。Calcite 会将点击所述的客户端内容与服务器的内容比较，并发送不同之处。启用期间，`没有组件` 表示 `未知` 而非 `无`，因此附魔或已命名的物品堆不会在每次点击后重新发送。给出了任何组件（设置或移除）的物品堆仍会完整比较。无论哪种情况，点击移动的都是服务器自己的物品堆，过期的状态 ID 仍会导致发送全部内容。默认关闭，设置后一直保持，直到再次设置或连接关闭。在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `on` | `bool` | 是否仅按物品和数量比较没有组件的物品堆。 |

成功时返回 0。

## connection_use_once

设置转译客户端的一次点击是否只使用一样东西。一次点击最多包含四次使用，顺序如下：主手对方块或实体、主手单独使用、副手对其使用、副手单独使用。与服务器版本相同的客户端会在第一次被接受或对方块失败的使用处停止。较旧的客户端看到的是替代方块或替代物品，会判断错误并继续下去。启用期间，已结束的点击中靠后的使用不起任何作用：其序列号会得到确认，物品栏和被点击的方块会重新发送。如果某次使用没有任何效果，则轮到下一次。只有在同一刻或下一刻，且中间除了挥手、对保活和 ping 的应答、区块批次回执，以及 `use_item` 之前一个指向玩家当前位置（骑乘时可为任意位置）的 `move_player_pos_rot` 及其 `client_tick_end` 之外没有其他内容时，才算同一次点击。在对方块或实体的使用之后，如果中间连挥手都没有，则在 10 刻内都算同一次点击，因为线路上丢失的数据包会稍后重发。这只适用于为 API 1.179 或更高版本构建的插件，与其 `plugin.toml` 中声明的版本无关。如果你省略了挥手，请在原处改发 `client_tick_end`，因为正是挥手表明客户端自己的游戏接受了这次点击。被插件取消的使用不算被接受。默认关闭，设置后一直保持，直到再次设置或连接关闭。在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `on` | `bool` | 在点击结束之前，是否略去排在被接受的使用之后的使用。 |

成功时返回 0。

## connection_resend

将转译客户端已有的区块和物品再发送一次，用于从现在起要以不同方式看到它们的客户端，例如接受资源包之后。调用成功后，区块按由近到远的顺序、以客户端接收区块的速度发送，只占用尚未收到的区块留下的空位。其物品栏以及当前打开的菜单中的物品会立即发送。每个区块都是一个 `level_chunk_with_light`，内容为发送时区块中的内容，并像其他包一样作为帧到达插件。在此期间客户端保留其区块，因此其中的变化和移动照常发送。在任一轴上距玩家超过 33 的区块不会重新发送。在尚有区块未发送时再次调用会重新开始。在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |

成功时返回 0。

## pack_registry_send

向处于配置阶段的客户端发送其模组的数据包注册表，客户端期望任何服务器都会发送它：即模组添加到 `RegistryDataLoader.SYNCHRONIZED_REGISTRIES` 的注册表。其条目是已启用数据包的 `data/<namespace>/<folder>/` 及其子文件夹中的 `.json` 文件。文件的 ID 是不含 `.json` 的 `<namespace>:<path>`。每个 ID 以最后一个数据包的文件为准，客户端收到的条目按 ID 排序，内容是转成 NBT 的 JSON。值为 null 的字段被省略。无法发送的文件会记入日志并省略：不是 JSON、列表中含有 null 或超过 1 MiB 的文件。没有文件时，客户端收到空注册表。它在调用结束后发送，与该调用的自定义负载保持顺序；无论调用多少次，每次配置只发送一次。名称或文件夹无效时为 `bad_argument`，不在配置阶段时为 `wrong_phase`，服务器自己会发送的注册表为 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `registry` | `str` | 注册表的名称，例如 `mymod:gem_type`。 |
| `folder` | `str` | 每个命名空间中的文件夹，例如 `mymod/gem_type`。 |

成功时返回 0。

## connection_resend_chunk

将转译客户端已有的单个区块再发送一次，用于收到整个区块比收到其中的变化更合适的客户端。例如，1.13.2 及更早的游戏会自行为 `section_blocks_update` 中的每个方块计算光照，遇到远高于地面的大片地板时会卡住不动。调用成功后，该区块会排在 `connection_resend` 加入队列的区块之前，占用尚未收到的区块留下的空位，在光照处理完调用之前的变化后立即发送，多数情况下在几刻之内。它是一个 `level_chunk_with_light`，内容为发送时区块中的内容，并像其他包一样作为帧到达插件。在此期间客户端保留该区块，因此其中的变化和移动照常发送。在等待期间再次请求的区块最多发送两次，最后一次包含最后一次调用之前的所有变化。已有 1,024 个区块在等待时，再请求一个会像 `connection_resend` 那样发送客户端拥有的所有区块。对于客户端没有的区块，或在任一轴上距玩家超过 33 的区块，不会发送任何内容。对于世界之外的区块返回 `bad_argument`。在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `chunk_x` | `i32` | 区块的 X 坐标，即方块 X 除以 16 并向下取整。 |
| `chunk_z` | `i32` | 区块的 Z 坐标。 |

成功时返回 0。

## connection_resend_light

将转译客户端已有区块中部分区段的光照再发送一次，用于以其他方块代替其不认识的方块来显示的客户端。客户端会根据所显示的方块自行计算发生变化的方块周围的光照，因此显示为不发光方块的灯会一直是暗的。调用成功后，一旦光照引擎处理完调用之前的所有变化，多数情况下在下一刻，客户端就会收到一个 `light_update`，其中包含这些区段的天空光照和方块光照。它像其他包一样作为帧到达插件。在此之前对同一区块的多次调用会合并为一次发送，包含所请求的最低区段到最高区段之间的所有区段。光照已开始处理第一次请求之后再请求的内容，会在其后再发送一次。对于客户端没有的区块，或在任一轴上距玩家超过 33 的区块，不会发送任何内容。已有 1,024 个区块在等待光照时，再请求一个会像 `connection_resend` 那样发送客户端拥有的所有区块。对于世界之外的区块，或 `highest_section` 低于 `lowest_section` 时返回 `bad_argument`，在 `PRIORITY_OBSERVE` 中或本插件未用 `connection_translate` 接管该连接时返回 `denied`，在 play 之外以及 `closed`、`accepted` 和身份验证提供者调用中返回 `wrong_phase`，其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `chunk_x` | `i32` | 区块的 X 坐标，即方块 X 除以 16 并向下取整。 |
| `chunk_z` | `i32` | 区块的 Z 坐标。 |
| `lowest_section` | `i32` | 最低区段的 Y 坐标，即方块 Y 除以 16 并向下取整。世界正下方的区段也有光照，更低的部分会被略去。 |
| `highest_section` | `i32` | 最高区段的 Y 坐标。世界正上方的区段也有光照，更高的部分会被略去。 |

成功时返回 0。

## net_payload_kind

标识当前 `config_task` 或 `message` 回调的输入类型。目标和输入字节保持不变。在本插件自己的载荷或任务回调之外返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

结果： [`enum:NetPayloadKind`](types.md#netpayloadkind). 本次调用的输入类型。

## frame_next

在同一次 `frame` 调用中转到下一个等待翻译器的数据包。Calcite 会留存发给以 `batch_frames` 认领的客户端的游戏数据包，最迟在刻结束时一并交出，因此一次调用可以答复其中许多个。调用对前一个数据包所做的一切即为对它的答复。此后 `packet_read`、`packet_replace`、`packet_cancel`、`frame_replace` 和 `frame_emit` 针对下一个数据包，它重新拥有完整的 8 MiB 更改上限。本次调用中没有可取的数据包时给出 0：仍在等待的会在另外的调用中到来。状态值为数据包主体的长度。SDK 的 `connection_frames` 会自行调用它。在 serverbound 或 clientbound 的 `frame` 调用之外返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

结果： `u64`. 数据包的目标，打包方式与 `frame` 调用自身的相同；没有则为 0。

## connection_loads_pack

说明一个转译客户端开始加载资源包；`on` 为关时，说明它又开始回应。适用于所有不是由 Calcite 自己提供的资源包，无论是由本插件提供，还是由其他插件用 `packet_send` 提供。1.12.2 及更早版本的游戏在加载资源包时会停住：不读取任何内容，也不回应 keep-alive，因此较慢的电脑会因此被断开。打开后，从调用时起，客户端可以在 `calcite.properties` 中 `resource-pack-load-seconds` 规定的秒数内（默认 120）不作任何回应。客户端表示接受资源包时打开，表示已下载完时再打开一次，旧游戏正是在这时开始加载。如果自上次以来没有从客户端读到任何内容，再次打开不起作用。客户端一重新回应就应关闭，否则此后离开的客户端会一直占用位置，直到时间结束。关闭会结束它正在加载的所有资源包的时间。对于由 Calcite 提供给 1.12.2 及更早版本游戏的资源包，Calcite 会自行读取客户端的回应。在 `PRIORITY_OBSERVE` 中，或本插件没有用 `connection_translate` 接管该连接时返回 `denied`；在配置和游玩状态之外，以及在 `closed`、`accepted` 和认证提供者调用中返回 `wrong_phase`；对其他连接返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 由本插件接管的当前连接。 |
| `on` | `bool` | 客户端是开始加载资源包，还是又开始回应。 |

成功时返回 0。

## channel_open

随时打开一个游戏阶段的自定义数据通道，在调用结束后生效。与 `channel_register` 的通道不同，任意数量的插件都可以打开它。当前在游戏中的客户端和之后加入的客户端都会通过 `minecraft:register` 得知，它们在该通道上发送的内容会触发 `client_payload`。插件被禁用或重新加载时会释放其通道。对于某个插件在加载时注册的通道、`minecraft:register`、`minecraft:unregister` 以及 Velocity 的通道，返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `channel` | `str` | 通道的 ID。 |

成功时返回 0。

## channel_close

释放插件用 `channel_open` 打开的通道。没有插件再打开它时会通知客户端，除非有插件用 `channel_open_quietly` 和 `at_join` 打开着它。它也会释放用 `channel_open_quietly` 打开的通道，此时不会通知任何客户端。对于未打开的通道，不作任何更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `channel` | `str` | 通道的 ID。 |

成功时返回 0。

## player_send_payload

在调用结束后，通过插件用 `channel_open` 打开的通道向玩家发送自定义数据。如果客户端未声明该通道（见 `connection_info`），或届时插件未打开它，则会丢弃。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `channel` | `str` | 通道的 ID。 |
| `payload` | `bytes` | 数据，最大 1 MiB。 |

成功时返回 0。

## connection_go_on

在下一刻开始时，放行此插件自 `connection_configured` 或 `login_profile` 起保持的连接。没有其他插件保持它时，客户端继续；在 `login_profile` 之后，保持它的处理器会再次收到该事件。对此插件未保持的连接不做任何事。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |

成功时返回 0。

## connection_act

在下一刻开始时，按调用顺序对处于配置阶段或游戏阶段的连接执行某个操作。`show_dialog` 接受 `dialog`，即服务器已有对话框的 ID 或完整的对话框；不给出时关闭已打开的对话框。`store_cookie` 接受 `key` 和 `value`，后者是最多 5120 字节的字节数组。`ask_cookie` 接受 `key`，应答以 `cookie_answer` 传来。`show_links` 接受 `links`，每个包含 0 到 9 的 `type` 或 `name`，以及 `url`。`report_details` 接受 `details`，即按标题给出的最多 32 段文本，用于客户端的崩溃报告。`transfer` 接受 `host` 和 `port`，不触发 `player_transfer`。`disconnect` 接受文本组件 `reason`，不触发 `player_kick`。`payload` 接受插件用 `channel_open` 打开的 `channel` 和字节数组 `payload`，客户端未声明该通道时丢弃。`reset_chat` 让处于配置阶段的客户端忘记其签名聊天。`add_pack` 接受资源包的 `id`（用四个整数表示的 UUID）、`url`，以及可选的 `hash`、`required` 和 `prompt`，客户端如何处理它会以 `resource_pack_status` 传来。`remove_pack` 接受 `id`，不给出时移除所有资源包。`transfer` 和 `disconnect` 还需要 `player_admin`，`payload` 需要 `modded_clients`。最终无法完成的操作，例如使用服务器没有的对话框，会记入日志。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |
| `act` | `str` | 要做什么。其他词返回 `bad_argument`。 |
| `with` | `bytes` | 该操作接受的内容，一个 NBT compound。 |

成功时返回 0。

## connection_mods

返回 `connection` 的客户端声称安装的模组，格式为无名二进制 NBT 列表，每项是含 `id` (String) 和 `properties`（Compound，按 ID 给出的 String）的 compound。26.4 起的客户端在配置开始时发送。客户端没有发送时列表为空，但这不代表它没有模组。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 连接。 |

结果： `bytes`. 由 compound 组成的无名二进制 NBT 列表。

## channel_open_quietly

与 `channel_open` 一样打开通道，但只按 Paper 的方式通知客户端。打开或关闭时不通知任何人。使用 `at_join` 时，每个客户端在加入时会得知该通道：配置阶段紧跟在品牌之后发送一个 `minecraft:register`，游戏阶段紧跟在登录之后再发送一个。Paper 对其插件监听的通道就是这样做的。不使用时不通知任何客户端，与插件只用来发送的通道一样。对插件已用任一函数打开的通道调用时，会更改通知客户端的方式。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `channel` | `str` | 通道的 ID。 |
| `at_join` | `bool` | 客户端加入时是否得知该通道。 |

成功时返回 0。
