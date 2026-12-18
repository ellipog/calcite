---
title: カスタムレジストリ
description: calcite_v1 のレジストリグループの関数。
---

# カスタムレジストリ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインのロード時、ワールドのロード前に登録する追記専用のカスタムレジストリエントリー。

## registry_register

ワールドのロード前にレジストリにエントリーを追加します。エントリーは追記専用で名前空間付き ID で保存されるため、プラグインの更新後もワールドに残ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, ロード時のみ | `registries` | `custom_registries` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | レジストリ。 |
| `name` | `str` | プラグインの名前空間内にあるエントリーの ID。 |
| `definition` | `bytes` | エントリーを表す NBT コンパウンド。構造はレジストリのデータパック形式またはリファレンスに従います。 ブロックやエンティティの `display` には、プラグインが配信するリソースパックのアイテムモデル ID を指定できます。エンティティには `template` も必要です。 |

結果: [`handle:registry_entry`](README.md#handles). エントリー。

## block_states_register

カスタムブロックのプロパティを設定します。組み合わせごとに連続するブロック状態 ID が割り当てられ、状態ごとに形状、光、音を指定できます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, ロード時のみ | `registries` | `custom_registries` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | カスタムブロック。 |
| `properties` | `bytes` | プロパティと状態ごとの設定を含む NBT コンパウンド。 |

結果: `u32`. ブロックの最初の状態 ID。残りは混合基数の順に続きます。
