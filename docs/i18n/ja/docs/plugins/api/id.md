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

範囲と振動の周波数を読み取ります。通知設定のない登録イベントでは `unsupported`、不明なエントリや別のレジストリのエントリでは `bad_handle` を返します。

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

## synced_entry_name

同期対象のデータパックレジストリで名前を 1 件検索します。名前空間を省略した場合や空の場合は `minecraft` になります。プラグインの読み込み中やレジストリの紐付け前は `wrong_phase`、ID の形式が不正または長すぎる場合は `bad_argument`、エントリが見つからない場合や対象外のレジストリでは `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 492 | 1.106 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_synced_entry_name(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | `str` | 同期対象のレジストリ。例は `minecraft:cat_variant`。 |
| `name` | `str` | 検索するエントリ。例は `black`。 |

結果: `str`. 完全な ID。例は `minecraft:black`。

## effect_info

効果の定義と、指定した強さでの属性修飾子を読み取ります。未知のエントリには `bad_handle` を返します。増幅値が 0 から 255 の範囲外なら `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 524 | 1.145 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_effect_info(uint64_t ctx, uint64_t effect, int32_t amplifier, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `effect` | [`handle:registry_entry`](README.md#handles) | 組み込みまたはプラグインが登録した `mob_effect` エントリ。 |
| `amplifier` | `i32` | 0 から 255 までの、0 始まりの増幅値。 |

結果: `bytes`. `id` と `category`（文字列）、`color`（int）、`instant`（byte）、リスト `modifiers` を含む NBT コンパウンドです。各修飾子は `id`、`attribute`、`operation`（文字列）と `amount`（double）を持つコンパウンドです。修飾子がない場合、リストは空です。効果には `particle`（文字列）と `tinted`（byte）の組や `sound`（文字列）が含まれることもあります。今後のバージョンでキーが追加されることがあります。

## potion_effects

ベースポーションの効果を順に読み取ります。未知のエントリには `bad_handle` を返します。登録済みの名前に組み込みの定義がない場合は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 525 | 1.145 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_potion_effects(uint64_t ctx, uint64_t potion, float scale, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `potion` | [`handle:registry_entry`](README.md#handles) | `potion` エントリ。 |
| `scale` | `f32` | 持続時間の倍率です。1 なら元の持続時間のままです。負の値、NaN、無限大を指定すると `bad_argument` を返します。0 を指定すると、正の持続時間はすべて 1 ティックになります。 |

結果: `bytes`. リスト `effects` を含む NBT コンパウンドです。水の場合、リストは空です。各効果には `id` があります。`duration`（ティック単位、-1 は無期限）と `amplifier` がなければ 0、`ambient` がなければ false、`show_particles` がなければ true、`show_icon` がなければ `show_particles` と同じです。`amplifier` は符号なしとして読む 1 バイトで、0 から 255 です。今後のバージョンでキーが追加されることがあります。

## id_translation_key

ブロック、アイテム、エンティティタイプの名前の翻訳キー。`block.minecraft.stone` など。壁に付いた松明、看板、頭、旗のキーは、床に置いたものと同じです。アイテムのキーは `item_name` の既定値から取ります。プラグインのエントリのキーはプラグインの名前空間に入り、リソースパックで翻訳できます。名前が直接書かれているアイテムでは `not_found`、ほかのレジストリでは `unsupported`、何も指さないハンドルでは `bad_handle`、ロード中は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 610 | 1.176 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_id_translation_key(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | ブロック、アイテム、またはエンティティタイプ。 |

結果: `str`. 翻訳キー。
