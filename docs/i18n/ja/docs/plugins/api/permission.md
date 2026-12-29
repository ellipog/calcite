---
title: 権限
description: オペレーターレベルごとの既定値を持つ権限ノードを登録し、プレイヤーが権限を持っているか確認します。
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

## permission_list

プラグインが登録した権限を、一度も確認されていないものも含めて列挙します。明示的に登録されたノード、名前空間の順に、それぞれ名前順で返します。同じ名前が両方に登録されている場合は 2 回現れます。すべてのページを同じコールバック内で読み取ってください。プレイヤーの権限の確認やプロバイダーへの問い合わせは行いません。プラグインの読み込み中は、その時点までに登録されたものだけが含まれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `in_namespaces` | `bool` | 最初は false を指定します。次のページを取得するときは、最後の行が名前空間だったかどうかを指定します。 |
| `after` | `str` | 最初は空文字列を指定します。次のページを取得するときは、最後に返された名前を渡します。その名前の次から読み取ります。空文字列以外を指定する場合は、有効な権限ノードでなければなりません。 |
| `limit` | `u32` | 返す行数の上限を 1～128 の範囲で指定します。上限または名前が無効な場合は `bad_argument` を返します。 |

結果: `bytes`. 先頭の 2 つのリトルエンディアンの `u32` は、両方の種類を合わせた総件数と、このページの行数を表します。各行は、その行の残りのバイト数を表すリトルエンディアンの `u16` で始まります。続いて、種類を示す 1 バイト（0 はノード、1 は名前空間）、宣言された `PermissionDefault` を示す 1 バイトに続き、名前と登録元プラグインの ID のバイト長がそれぞれリトルエンディアンの `u16` で格納されます。その後に 2 つの UTF-8 文字列が同じ順序で続きます。行のそれより後ろにあるデータと、ほかの種類の行は読み飛ばしてください。今後のバージョンで追加される可能性があります。空のページはリストの終わりを示します。

## player_set_permissions

Bukkit のアタッチメントのように、レベル、既定値、権限プロバイダーに関係なく、プレイヤーに権限を与えたり取り上げたりします。渡した権限が、以後そのプレイヤーについてプラグインが示すすべてです。空の compound を渡すと、以前の指定を取り消します。同じ権限を複数のプラグインが指定した場合は、最後に呼び出したものが優先されます。プレイヤーが退出するか、プラグインが無効化または再読み込みされるまで有効です。Minecraft 自身のコマンドにも、Paper と同じ名前のノードで効きます。`minecraft.command.op` を与えられた人は、OP でなくても `/op` を実行でき、自分を OP にすることもできます。`require-trusted-plugins=true` の場合、Minecraft のコマンドを与えるには `session_op` も必要です。取り上げるのには必要ありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `nodes` | `bytes` | 権限ごとに 1 バイトの NBT compound。最大 4096 個。持っていれば 1、持っていなければ 0。 |

成功時は 0 を返します。

## permission_answers

`player_set_permissions` で何も指定していない権限ノードについて、プレイヤーがそれを持つかをサーバーがプラグインに問い合わせるようにします。やめさせることもできます。問い合わせはターゲットが空の `provider` 種別の呼び出しです。入力は操作を表す `u32` の 0、プレイヤーのハンドルを表す `u64`、ノードの順で、出力は 1 バイトです。持っていれば 1、持っていなければ 0、意見がなければ 2 です。回答を待つのは global または server スコープでの他のプラグインのチェックだけで、リージョンでのチェックは待ちません。回答は、プラグインがそのプレイヤーについて `player_set_permissions` を呼び出すか、この関数を呼び出すまで保持されます。複数のプラグインが回答する場合は、最後にこれを呼び出したものに問い合わせます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `on` | `bool` | このプラグインに問い合わせるかどうか。 |

成功時は 0 を返します。

## permission_nodes

プラグインが登録した権限ノードと、そのコマンドが必要とするノード。誰がそれを持つかを決めるプラグインのためのものです。NBT compound で、`version` はノードが増えるか減ると変わる long です。それが `seen` と違うときは `nodes` も入ります。これはノードごとに 1 バイトの compound で、値はその `PermissionDefault` です。どのプラグインも登録していないノードは `op_level_4` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `seen` | `u64` | プラグインがすでに持っているバージョン。なければ 0。 |

結果: `bytes`. ノードを表す NBT compound。

## permission_set_default

プラグインの読み込み後に権限ノードを登録するか、登録済みのノードの既定の付与先を変更します。プレイヤーに見えるコマンドも含めてすぐに反映され、呼び出しが失敗すると元に戻ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `node` | `str` | 権限ノード。例: `homes.use`。 |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | 既定で権限を持つ対象。 |

成功時は 0 を返します。
