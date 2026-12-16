---
title: Permissions
description: The calcite_v1 functions in the permission group.
---

# Permissions

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Permission nodes with defaults by op level, and checking them.

## permission_register

Registers a permission node with its default.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, ロード時のみ | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `node` | `str` | The node, such as `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Who has it by default. |

成功時は 0 を返します。

## permission_check

Whether a player has a permission node, asking the permission provider if one is claimed.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `node` | `str` | The node. |

該当する場合は 1、そうでなければ 0 を返します。
