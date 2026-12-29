---
title: 权限
description: 注册权限节点，为每个管理员级别设置默认值，并检查玩家是否拥有某项权限。
---

# 权限

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

按管理员级别设置权限节点的默认值，以及检查权限。

## permission_register

注册权限节点及其默认授权。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, 仅加载阶段 | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `node` | `str` | 权限节点，例如 `homes.use`。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 默认获得该权限的对象。 |

成功时返回 0。

## permission_check

检查玩家是否拥有某个权限节点；若有权限提供程序接管，则向它查询。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `node` | `str` | 权限节点。 |

是则返回 1，否则返回 0。

## permission_register_namespace

为有效的后代权限节点设置默认值，也适用于加载后首次使用的节点。显式注册的节点优先，其次是最具体的命名空间。权限提供者的允许或拒绝仍优先于默认值。插件卸载时会移除该命名空间。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, 仅加载阶段 | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `prefix` | `str` | 插件自身的 ID，或该 ID 下以点分隔的节点，例如用 `homes.warps` 匹配 `homes.warps.spawn`。不匹配前缀本身，且不能包含尾随点或通配符。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 默认获得后代节点权限的对象。 |

成功时返回 0。

## permission_check_default

玩家是否拥有某个权限节点，回答方式与 `permission_check` 相同，但对没有任何插件注册的节点使用调用者自己的默认值。像 Bukkit 插件那样在运行时创建节点的插件，会传入它为每个节点设定的默认值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `node` | `str` | 节点。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 没有任何插件注册它时谁拥有它。 |

是则返回 1，否则返回 0。

## permission_list

列出插件注册的权限，包括尚未查询过的权限。先列出显式注册的节点，再列出命名空间，两组分别按名称排序。同一名称如果既注册为节点又注册为命名空间，就会出现两次。请在同一次回调中读完所有页。此函数不会检查玩家权限，也不会查询权限提供程序。插件加载期间，列表只包含到目前为止已注册的内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `in_namespaces` | `bool` | 首次传入 false。读取下一页时，传入上一页的最后一行是否为命名空间。 |
| `after` | `str` | 首次传入空字符串。读取下一页时，传入上次返回的最后一个名称，从该名称之后开始读取。非空名称必须是有效的权限节点。 |
| `limit` | `u32` | 最多返回的行数，取值范围为 1 到 128。上限或名称无效时返回 `bad_argument`。 |

结果： `bytes`. 开头的两个小端 `u32` 值分别表示两类条目的总数和本页的行数。每行以一个小端 `u16` 开头，表示该行其余部分的字节数。之后先用一个字节表示类型（0 为节点，1 为命名空间），再用一个字节表示声明的 `PermissionDefault` 值。接下来的两个小端 `u16` 值分别表示名称和注册该名称的插件 ID 的字节长度，随后是按相同顺序排列的两个 UTF-8 字符串。请跳过一行中在此之后的内容以及其他类型的行，后续版本可能会增加这两者。空页表示列表结束。
