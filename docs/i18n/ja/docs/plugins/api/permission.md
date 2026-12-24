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
| 84 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `node` | `str` | 権限ノード。 |

該当する場合は 1、そうでなければ 0 を返します。

## permission_register_namespace

ロード後に初めて使われるものも含め、有効な子孫権限ノードの既定値を設定します。明示的なノードが優先され、次に最も具体的な名前空間が使われます。権限プロバイダーによる許可または拒否は引き続き優先されます。プラグインのアンロード時に名前空間が削除されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, ロード時のみ | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `prefix` | `str` | プラグイン自身の ID、またはその配下のドット区切りのノード。例: `homes.warps.spawn` に対する `homes.warps`。接頭辞自体は対象外で、末尾のドットやワイルドカードは付けません。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 子孫ノードの権限を既定で持つ対象。 |

成功時は 0 を返します。

## permission_check_default

プレイヤーが権限ノードを持つかどうかを `permission_check` と同じように答えます。ただし、どのプラグインも登録していないノードには呼び出し側の既定値を使います。Bukkit プラグインのように実行中にノードを作るプラグインは、それぞれに決めた既定値を渡します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `node` | `str` | ノード。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | どのプラグインも登録していないときに持つ人。 |

該当する場合は 1、そうでなければ 0 を返します。

## player_set_permissions

Bukkit のアタッチメントのように、レベル、既定値、権限プロバイダーに関係なく、プレイヤーに権限を与えたり取り上げたりします。渡した権限が、以後そのプレイヤーについてプラグインが示すすべてです。空の compound を渡すと、以前の指定を取り消します。同じ権限を複数のプラグインが指定した場合は、最後に呼び出したものが優先されます。プレイヤーが退出するか、プラグインが無効化または再読み込みされるまで有効です。Minecraft 自身のコマンドにも、Paper と同じ名前のノードで効きます。`minecraft.command.op` を与えられた人は、OP でなくても `/op` を実行でき、自分を OP にすることもできます。`require-trusted-plugins=true` の場合、Minecraft のコマンドを与えるには `session_op` も必要です。取り上げるのには必要ありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.23 | region, global, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `nodes` | `bytes` | 権限ごとに 1 バイトの NBT compound。最大 4096 個。持っていれば 1、持っていなければ 0。 |

成功時は 0 を返します。
