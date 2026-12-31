---
title: 资源包
description: 从插件发布资源包，并获取玩家下载每个资源包的地址。
---

# 资源包

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件在服务器运行时发布的资源包，以及玩家下载每个资源包的地址。

## resource_pack_publish

在刻主流程之外发布一个供玩家下载的资源包。Calcite 会读取或打包它，检查它是根目录含有 `pack.mcmeta` 的 zip，计算哈希并保留自己的副本，因此之后修改插件的文件不会改变所提供的内容。回调运行时资源包已经可以下载，并一直保留到被撤回、被替换或插件被卸载。热重载和热重启都会保留它；普通启动后请重新发布。再次发布同一名称时，新包准备好后才会替换旧包，失败则保留旧包。不会向任何玩家推送资源包：请把 `resource_pack_url` 给出的地址交给玩家。单个资源包最大 250 MiB（客户端下载的上限），每个插件最多 128 个资源包，合计 1 GiB。路径越出该文件夹，或已有 256 个操作在进行时，返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | 无 | `resource_packs` | 不绑定协议版本 |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 插件给资源包起的名称：1 至 64 个字符，只能是 `a` 至 `z`、`0` 至 `9`、`_`、`-` 和 `.`，否则返回 `bad_argument`。 |
| `source` | [`enum:PackSource`](types.md#packsource) | 用什么制作。 |
| `data` | `bytes` | `file` 和 `folder` 为相对于 `plugins/<id>/files/` 的 UTF-8 路径，`bundle` 为相对于 `assets/` 的路径，`zip` 为 zip 本身，`entries` 为复合标签。 |
| `file_name` | `str` | 浏览器保存资源包时使用的名称，留空则为 `<name>.zip`。除 ASCII 字母、数字、空格和 `._-()+` 以外的字符会变成 `_`。 |
| `callback` | `u32` | 完成时传给插件 `on_call` 的回调编号。此时 `async_result` 给出一个无名 NBT 复合标签：`ok` 和 `name`，然后是 `sha1`（String，小写十六进制）、`size`（Long）和 `path`（String，`/<sha1>.zip`），或者 `error`。 |

结果： [`handle:async_op`](README.md#handles). 操作。完成之前可用 `async_cancel` 停止。

## resource_pack_withdraw

撤回本插件发布的一个或全部资源包。在区域作用域中，于本刻结束时生效。已经开始的下载会继续完成，新的请求得到 404。已加载资源包的玩家会保留它。名称没有对应的资源包不算错误。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | 无 | `resource_packs` | 不绑定协议版本 |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 资源包的名称，留空表示本插件的全部资源包。 |

成功时返回 0。

## resource_pack_list

按名称列出本插件已发布的资源包。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | 无 | `resource_packs` | 不绑定协议版本 |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个由复合标签组成的无名 NBT 列表：字符串 `name`、`sha1`（小写十六进制）和 `file_name`，以及 `size`（Long）。

## resource_pack_url

玩家下载本插件某个资源包的地址。运营者设置了 `plugin-resource-pack-url` 时，为该地址后接 `<sha1>.zip`。否则为 `http://<host>:<port>/<sha1>.zip`，使用该玩家的客户端所连接的主机和端口，由游戏端口响应。名称没有对应的资源包时返回 `not_found`。未设置该选项且无法得知地址时返回 `denied`：例如位于 Velocity 转发之后，或客户端发送的主机既不是普通名称也不是 IP 地址。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | 无 | `resource_packs` | 不绑定协议版本 |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 玩家的连接，或表示当前连接的句柄。 |
| `name` | `str` | 资源包的名称。 |

结果： `str`. 地址。
