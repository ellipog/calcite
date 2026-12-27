---
title: 网页
description: 在服务器自己的端口上提供网页，并获取玩家的浏览器可访问的地址。
---

# 网页

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

服务器自身端口上的路径，其请求会转交给本机上的程序，以及玩家的浏览器打开这些网页的地址。

## web_route

从此刻起，`path` 下的网页请求会在刻之外转交给位于 `address` 的程序。有多个路径匹配时，以最长的为准。该路由归本插件所有，直到插件放弃它、被禁用或卸载。热重载后的新版本需要自行设置，每次启动后也一样。Calcite 会去掉客户端声称的来源信息，并加上自己的 `X-Forwarded-For`、`X-Forwarded-Host`、`X-Forwarded-Proto`、`X-Real-IP` 和 `Forwarded`，这样程序就能区分外部请求和插件自己的请求。`address` 没有响应时，访客会收到 503。再次设置同一路径会更改其地址。路径已被其他插件占用时返回 `conflict`，路径或地址无效时返回 `bad_argument`，超过 32 条路由时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | 不绑定协议版本 |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 以 `/` 开头和结尾，例如 `/` 或 `/map/`。最多 256 字节，不能含有 `%`、`?`、`#`、`//`，也不能有 `.` 或 `..` 部分。 |
| `address` | `str` | `127.0.0.1:<port>` 或 `[::1]:<port>`。留空则放弃该路径。 |

成功时返回 0。

## web_url

玩家的浏览器打开本插件某个网页的地址。运营者设置了 `plugin-web-url` 时，为该地址后接 `path`。否则为 `http://<host>:<port><path>`，使用该玩家的客户端所连接的主机和网页所在的端口。路径不在本插件的任何路由之下时返回 `not_found`。未设置该选项且无法得知地址时返回 `denied`：位于 Velocity 转发之后，客户端发送的主机既不是普通名称也不是 IP 地址，或 `plugin-web-bind` 是只有本机才能访问的地址。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | 不绑定协议版本 |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 玩家的连接，或表示当前连接的句柄。 |
| `path` | `str` | 网页的路径，末尾可以带查询和片段，例如 `/at/1/2#key=abc`。 |

结果： `str`. 地址。
