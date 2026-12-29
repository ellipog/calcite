---
title: 名前空間付き ID
description: ブロックやアイテムなどを minecraft:stone のような名前で検索します。Minecraft の数値 ID が変わってもプラグインは動作し続けます。
---

# 名前空間付き ID

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ロード時に名前空間付き ID を実行時ハンドルに解決します。プラグインのバイナリにバニラの数値 ID を埋め込まないため、Minecraft を更新しても再コンパイルは不要です。

## id_resolve

バニラまたはプラグインのレジストリで名前空間付き ID を解決します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | レジストリ。 |
| `name` | `str` | `minecraft:diamond_sword` などの ID。 |

結果: [`handle:registry_entry`](README.md#handles). レジストリのエントリ。

## id_name

レジストリのエントリの名前空間付き ID を取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | レジストリのエントリ。 |

結果: `str`. 名前空間付き ID。

## id_in_tag

現在のデータパックの定義に従い、レジストリのエントリがタグに含まれるか判定します。ここでタグ表を持たないレジストリ（戦利品テーブルとディメンション）は `unsupported` を返し、レジストリにないタグは `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | レジストリのエントリ。 |
| `tag` | `str` | `minecraft:logs` などのタグ名。`#` は付けません。 |

該当する場合は 1、そうでなければ 0 を返します。

## block_state_resolve

コマンドと同じ書式で記述されたブロック状態を解決します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `str` | `minecraft:chest[facing=north]` などのブロック状態。省略したプロパティには既定値を使います。 |

結果: `u32`. 実行時のブロック状態 ID。今回のサーバー稼働中のみ有効です。

## block_state_name

ブロックとすべてのプロパティを含むブロック状態の文字列表現を取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。 |

結果: `str`. `minecraft:chest[facing=north,type=single,waterlogged=false]` などのブロック状態。

## game_event_info

組み込みのゲームイベントの範囲と振動の周波数を取得します。プラグインのイベントは `unsupported`、不明なエントリや別のレジストリのエントリは `bad_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 468 | 1.80 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_game_event_info(uint64_t ctx, uint64_t event, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `event` | [`handle:registry_entry`](README.md#handles) | ゲームイベントレジストリのエントリ。 |

結果: [`layout:GameEventInfo`](types.md#gameeventinfo). イベントの範囲と周波数。

## effect_info

効果の定義と指定した強さでの属性修飾子を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | 組み込みまたはプラグインが登録した `mob_effect` エントリ。 |
| `amplifier` | `i32` | 0 から 255 までの、0 始まりの増幅値。 |

結果: `bytes`. NBT コンパウンド。パーティクル、音、修飾子のデータがあるのは組み込みの効果だけです。 `id`, `category` (string), `color` (int), `instant` (byte), [`particle` (string), `tinted` (byte)], [`sound` (string)], [`modifier` (compound: `id`, `attribute`, `operation` (string), `amount` (double))].

## potion_recipe

ベースポーションの効果を順に読み取ります。組み込みのレシピがないエントリでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 488 | 1.103 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_potion_recipe(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | `potion` エントリ。 |
| `scale` | `f32` | 有限の非負の持続時間倍率。元の持続時間には 1 を指定します。 |

結果: `bytes`. NBT リスト。水のようなベースでは空になります。 [{`id` (string), `ticks`, `amplifier` (int)}].
