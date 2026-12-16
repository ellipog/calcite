---
title: 権限
description: calcite_v1 の権限グループの関数。
---

# 権限

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

オペレーターレベルに応じた既定値を持つ権限ノードと、その確認。

## permission_register

権限ノードとその既定の付与先を登録します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, ロード時のみ | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `node` | `str` | 権限ノード。例: `homes.use`。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 既定で権限を持つ対象。 |

成功時は 0 を返します。

## permission_check

プレイヤーが権限ノードを持つかを確認します。権限プロバイダーが登録されていれば、そちらに問い合わせます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `node` | `str` | 権限ノード。 |

該当する場合は 1、そうでなければ 0 を返します。
