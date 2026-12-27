---
title: 永続データとセッションデータ
description: プレイヤー、エンティティ、チャンク、ワールド、またはサーバー全体にデータを保存し、再起動後に読み戻します。
---

# 永続データとセッションデータ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プレイヤー、エンティティ、チャンク、ワールド、グローバルインスタンスごとにホストが管理する NBT レコード。ワールドに付随して保存し、復旧ジャーナルにも記録します (D36)。

## data_read

保存されたレコードを読みます。バイト列はホストが管理し、所有者とともにリージョンを移動し、再ロード後も残ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | レコードの所属先。 |
| `key` | `u64` | 所有者のハンドル。0 はグローバルインスタンス。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 永続データまたはセッションデータ。 |
| `name` | `str` | レコード名。例: レコードを保持する型。 |

結果: `bytes`. NBT コンパウンドとして返すレコード。まだなければ空です。

## data_write

レコードを書き込みます。ワールドの自動保存とともに保存され、復旧ジャーナルに記録されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | レコードの所属先。 |
| `key` | `u64` | 所有者のハンドル。0 はグローバルインスタンス。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 永続データまたはセッションデータ。 |
| `name` | `str` | レコード名。 |
| `nbt` | `bytes` | NBT コンパウンドで表したレコード。 |

成功時は 0 を返します。

## data_remove

保存されたレコードを削除します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | レコードの所属先。 |
| `key` | `u64` | 所有者のハンドル。0 はグローバルインスタンス。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 永続データまたはセッションデータ。 |
| `name` | `str` | レコード名。 |

成功時は 0 を返します。

## player_data_read

オンラインでなくても、呼び出し元プラグイン自身のプレイヤー永続レコードを読み取ります。セッションデータは読み取りません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |
| `name` | `str` | レコード名。 |

結果: `bytes`. NBT コンパウンド形式のレコード。存在しなければ空です。

## player_data_write

一度も参加したことのない UUID でも、呼び出し元プラグイン自身のプレイヤー永続レコードを書き込みます。プロファイルやセッションは作成しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | プレイヤーの UUID。 |
| `name` | `str` | レコード名。 |
| `nbt` | `bytes` | NBT コンパウンド形式のレコード。 |

成功時は 0 を返します。
