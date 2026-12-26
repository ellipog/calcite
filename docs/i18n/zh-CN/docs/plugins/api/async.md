---
title: 异步 I/O
description: 发送 HTTP 请求、读写文件、查询 SQLite 和打开套接字，而不拖慢 tick。
---

# 异步 I/O

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

在刻主流程之外执行的 I/O。完成结果作为已记录的输入进入刻，因此 `--replay` 无需外部环境就能重现（D21）。

## async_http

在 tick 之外发起 HTTP 或 HTTPS 请求。在 net 作用域中，只有认证提供程序的登录回调以及协议转换插件的登录 `frame` 调用（不含 `closed` 和 `accepted`）可以发起请求。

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

在 tick 之外对插件自己的 SQLite 数据库执行语句。在 net 作用域中，只有认证提供程序的登录回调以及协议转换插件的登录 `frame` 调用（不含 `closed` 和 `accepted`）可以发起操作。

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

在刻主流程之外打开套接字。每收到一条消息，就再次完成该操作。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 118 | 1.0 | region, global, server, live | `sockets` | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_socket(uint64_t ctx, uint32_t kind, const uint8_t* address_ptr, size_t address_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`enum:SocketKind`](types.md#socketkind) | 协议：TCP、UDP 或 WebSocket。 |
| `address` | `str` | `host:port`、`ws://` 或 `wss://` URL。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 套接字。

## async_send

通过已打开的套接字发送字节。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 119 | 1.0 | region, global, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_send(uint64_t ctx, uint64_t op, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 套接字。 |
| `data` | `bytes` | 要发送的字节。 |

成功时返回 0。

## async_result

已完成操作的结果，以输入日志中的记录为准。完成前返回 `pending`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 120 | 1.0 | region, global, server, live | 无 | `async_io` | 不绑定协议版本 |

```c
int32_t calcite_v1_async_result(uint64_t ctx, uint64_t op, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | [`handle:async_op`](README.md#handles) | 操作。 |

结果： `bytes`. 一个 NBT 复合标签：先是 `ok`，随后是 HTTP 的 `status`、`headers` 和 `body`，文件与套接字的 `data`，SQL 的 `rows`，或 `error`。

## async_cancel

取消操作或关闭套接字。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 121 | 1.0 | region, global, server, live | 无 | `async_io` | 不绑定协议版本 |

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
| `address` | `str` | 本地 IP 地址或 localhost，以及 1024 至 65535 范围内的端口号。 |
| `callback` | `u32` | 回调编号。 |

结果： [`handle:async_op`](README.md#handles). 监听套接字。使用 kit.udp_reply 回复，使用 async_cancel 关闭。
