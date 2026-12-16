---
title: Permissions
description: The calcite_v1 functions in the permission group.
---

# Permissions

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Permission nodes with defaults by op level, and checking them.

## permission_register

Registers a permission node with its default.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, 仅加载阶段 | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `node` | `str` | The node, such as `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Who has it by default. |

成功时返回 0。

## permission_check

Whether a player has a permission node, asking the permission provider if one is claimed.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `node` | `str` | The node. |

是则返回 1，否则返回 0。
