---
title: 异步 I/O
description: 发送 HTTP 请求、读写文件、查询 SQLite 和打开套接字，而不拖慢 tick。
---

# 异步 I/O

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

在刻主流程之外执行的 I/O。完成结果作为已记录的输入进入刻，因此 `--replay` 无需外部环境就能重现（D21）。

## async_http

在 tick 之外发起 HTTP 或 HTTPS 请求。在 net 作用域中，只有认证提供程序的登录回调以及协议转换插件的登录 `frame` 调用（不含 `closed` 和 `accepted`）可以发起请求。`player_login` 的处理器也可以。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 115 | 1.0 | region, global, net, server, live | `net_http` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_http(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `request` | `bytes` | 一个 NBT 复合标签：`method`、`url`、`headers` 和 `body`。 |
| `callback` | `u32` | 完成时插件 `on_call` 收到的回调编号。 |

结果： [`handle:async_op`](README.md#handles). 操作。

## async_file

在刻主流程之外启动 `plugins/<id>/files/` 下的文件操作。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 116 | 1.0 | region, global, server, live | `files` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_file(uint64_t ctx, uint32_t op, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`enum:FileOp`](types.md#fileop) | 操作类型。 |
| `path` | `str` | 相对于 `plugins/<id>/files/` 的路径，不得越出该目录。 |
| `data` | `bytes` | 要写入或追加的内容，也可为空。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 操作。

## async_sql

在 tick 之外对插件自己的 SQLite 数据库执行语句。在 net 作用域中，只有认证提供程序的登录回调以及协议转换插件的登录 `frame` 调用（不含 `closed` 和 `accepted`）可以发起操作。`player_login` 的处理器也可以。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 117 | 1.0 | region, global, net, server, live | `sqlite` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_sql(uint64_t ctx, const uint8_t* sql_ptr, size_t sql_len, const uint8_t* params_ptr, size_t params_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `sql` | `str` | 带有 `?` 参数占位符的语句。 |
| `params` | `bytes` | 参数的 NBT 列表。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 操作。

## async_socket

在刻主流程之外打开套接字。每收到一条消息，就再次完成该操作。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, net, server, live | `sockets` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | 协议：TCP、UDP、WebSocket 或 TLS。 |
| `address` | `str` | `host:port`、`ws://` 或 `wss://` URL。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 套接字。

## async_send

通过已打开的套接字发送字节。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, net, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 套接字。 |
| `data` | `bytes` | 要发送的字节。 |

成功时返回 0。

## async_result

已完成操作的结果，以输入日志中的记录为准。完成前返回 `pending`。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, net, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 操作。 |

结果： `bytes`. 一个 NBT 复合标签：先是 `ok`，随后是 HTTP 的 `status`、`headers` 和 `body`，文件与套接字的 `data`，SQL 的 `rows`，或 `error`。

## async_cancel

取消操作或关闭套接字。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, net, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_cancel(uint64_t ctx, uint64_t op);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 操作。 |

成功时返回 0。

## async_udp_listen

在游戏刻之外监听。首次成功表示绑定完成。后续回调将批量传递数据报，使用 kit.udp_messages 读取。录制或回放时不可用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 232 | 1.6 | global, server, live | `udp_listen` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_udp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `address` | `str` | 本地 IP 地址或 localhost，以及 1024 至 65535 范围内的端口号。换行后写上 `from`，每个数据报就会附带其来源地址（自 1.900 起），用 kit.udp_messages_from 读取。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 监听套接字。使用 kit.udp_reply 回复，使用 async_cancel 关闭。

## async_wait

让服务器停下等待，直到插件的某个操作有了结果、某个套接字收到消息，或 `timeout_ms` 已过。为 Paper 编写的代码在主线程上访问网络或数据库时就是这样做的。之后 `async_result` 给出结果，并且不会为它调用回调。下一次调用给出下一个结果。这段时间不计入插件的预算。在一刻中，插件能等待的时间与 `hold_tick` 允许它在一刻中花费的时间相同，即 5 秒；所有插件连同它们的文件和区块合计 15 秒，`crash-hang-seconds` 或 `max-tick-time` 低于 25 秒时更短。服务器启动期间、第一刻之前，每个插件有一分钟。原生插件会得到 `unsupported`。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1610 | 1.900 | global, net, server, live | `hold_tick` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_wait(uint64_t ctx, uint32_t timeout_ms, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `timeout_ms` | `u32` | 最长等待时间，以毫秒计。 |

结果： [`layout:AsyncWait`](types.md#asyncwait). 到来的是什么，以及用了多久。

## async_tcp_listen

监听 TCP 连接。第一个结果说明端口已打开，并给出其 `address` 和 `port`，或说明未能打开的原因。每个到来的连接都是一个带有 `connection` 的结果，它是使用同一回调的独立操作，并附有来源的 `address` 和 `port`。连接发来的数据和它的结束都是该操作的结果，与 TCP 套接字相同。取消监听会关闭端口，但其连接保持打开。运营者的 `listen` 不允许的地址，以及录制或回放时，返回 `denied`。插件打开的每个端口都会写入服务器日志。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1614 | 1.900 | global, server, live | `tcp_listen` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_tcp_listen(uint64_t ctx, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `address` | `str` | `host:port`，主机为本机的某个 IP 地址、`localhost`，或表示所有地址的 `*`。端口 0 由系统选择。低于 1024 的端口需要运营者的 `listen`。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 监听操作。`async_cancel` 会关闭端口。

## between_ask

请求在服务器两刻之间一有空闲时进行一次 `between` 调用。在它到来之前再次请求不会有任何变化。对 `plugin.toml` 中没有 `between_ticks = true` 的插件返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1630 | 1.900 | global, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_between_ask(uint64_t ctx);
```

成功时返回 0。

## between_left

`between` 调用还能持续多久，与输入日志中的记录一致。工作做不完的插件在各步骤之间查看它，然后请求下一次调用。超出的时间会从它之后的调用中扣除。在游戏刻中，它给出插件还能用多久来做本可以等到两刻之间再做的工作：所有插件每刻共有 5 ms。第一刻之前，以及插件加载、重新加载或关闭期间，则最多为 10 秒。如果一刻已经持续了一秒，则为 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1631 | 1.900 | global, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_between_left(uint64_t ctx);
```

返回数量。 剩余时间，单位为微秒。

## async_hash

在 tick 之外计算密码的哈希，因为存储和检查密码本来就应当耗时：使用 Argon2、BCrypt 或 PBKDF2。同时只运行少数几个哈希，总共使用 256 MiB 内存，其余的排队等待。无法读取的请求，或超出单个哈希允许开销的请求，返回 `bad_argument`。在 net 作用域中，只有认证提供程序的登录回调以及协议转换插件的登录 `frame` 调用（不含 `closed` 和 `accepted`）可以发起操作。`player_login` 的处理器也可以。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1654 | 1.900 | region, global, net, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_hash(uint64_t ctx, const uint8_t* request_ptr, size_t request_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `request` | `bytes` | NBT 复合标签：`algorithm` 为 `argon2d`, `argon2i`, `argon2id`, `bcrypt`, `pbkdf2_sha1`, `pbkdf2_sha256`, `pbkdf2_sha384`、`pbkdf2_sha512` 之一，`password` 和 `salt` 为字节数组，`rounds` 为次数，`length` 为要返回的字节数，省略时为 32。Argon2 还有以 KiB 为单位的 `memory`（省略时为 65536）、`lanes`（省略时为 1），以及字节数组 `secret` 和 `data`。 |
| `callback` | `u32` | 完成时插件的 `on_call` 收到的回调编号。此时 `async_result` 的 `data` 中是哈希的字节。 |

结果： [`handle:async_op`](README.md#handles). 操作。

## async_start_tls

在已打开的 TCP 套接字上转入 TLS，用于先以明文开始、随后切换的协议。请在插件读完服务器对切换的答复之后调用。套接字的句柄保持不变。它的下一个结果说明已重新打开，并像 `tls` 类型的套接字那样附上协商的内容，或说明未能打开的原因；若未能打开，套接字随即关闭，绝不会退回明文。在该结果到来之前，`async_send` 返回 `pending`，且不发送任何内容。之前发送的内容会先发出。服务器发来的内容尚有未交给插件的部分时返回 `conflict`，套接字打开之前返回 `pending`，不是由插件打开的 TCP 连接时返回 `bad_handle`，主机无效时返回 `bad_argument`。如果服务器在握手之前又发来内容，由于它未经加密，将被拒绝，并关闭套接字。在 net 作用域中，只有 `player_login` 的处理器可以调用它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1705 | 1.900 | region, global, net, server, live | `sockets` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_start_tls(uint64_t ctx, uint64_t op, const uint8_t* server_ptr, size_t server_len, uint32_t own_check);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 套接字。 |
| `server` | `str` | 服务器证书必须对应的主机：插件所连接的名称，不含端口。换行之后的 PEM 证书会代替系统的证书受到信任。 |
| `own_check` | `bool` | 插件是否不需要 Calcite 检查该证书，因为它自行检查或接受任何证书。只有当套接字实际连接到本机或私有地址上的服务器时才有效。此时结果中的 `checked` 为 0，并在 `address` 中给出 IP 地址。连接到其他任何地方时，证书照常检查。 |

成功时返回 0。
