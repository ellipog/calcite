---
title: 权限
description: calcite_v1 权限组中的函数。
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
| 84 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `node` | `str` | 权限节点。 |

是则返回 1，否则返回 0。
