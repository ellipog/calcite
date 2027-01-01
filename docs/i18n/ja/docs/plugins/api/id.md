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

## registry_names

レジストリにあるID。データパックやプラグインのものも含みます。または、データパックが今定義しているタグのID。サーバーにそのレジストリがなければ`not_found`。レシピには`recipe_names`があります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1524 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_registry_names(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, uint32_t tags, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | `str` | `minecraft:enchantment`や`minecraft:worldgen/biome`のようなレジストリ。 |
| `tags` | `bool` | 代わりにタグを返すかどうか。`#`は付きません。 |

結果: `bytes`. レジストリの順に並んだ文字列のNBTリスト。

## tag_entries

タグの項目。データパックが今定義しているとおりです。そのレジストリやタグがなければ`not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1539 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | `str` | `minecraft:item`のような、そのタグのレジストリ。 |
| `tag` | `str` | `minecraft:logs`のようなタグ。`#`は付けません。 |

結果: `bytes`. タグの順に並んだ、それぞれのIDのNBTリスト。

## registry_read

エンチャント、曲、絵画など、データパックが定義するレジストリの項目。サーバーを再起動するまで変わりません。そのレジストリや項目がなければ`not_found`。アイテムのようにゲームがコードで定義するものや、数値だけの密度関数のようにファイルがオブジェクトでないわずかなもののように、サーバーがIDしか持たないものは`unsupported`。ステータス効果は読めます。`category`、`color`、`instant`と、最初のレベルでの`attribute_modifiers`（アイテムと同じ形）です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1549 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_registry_read(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | `str` | `minecraft:enchantment`のようなレジストリ。 |
| `name` | `str` | `minecraft:sharpness`のような項目のID。 |

結果: `bytes`. データパックのファイルと同じフィールドを持つNBT複合タグ。

## block_table

すべてのブロックとその状態とプロパティ。一度だけ読めば、プラグインは状態の番号を自分で扱えます。状態の番号は、ブロックの最初の番号に、プロパティごとに、値の位置とその後のプロパティが作る状態の数の積を足したものです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1580 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_table(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. NBTコンパウンド。ブロックごとにID順で、`blocks`は名前、整数配列`first`と`default`は最初の状態とデフォルトの状態、`class`はバニラでのJavaクラスの`classes`内の位置、1つ多い`starts`は整数配列`of`の中でプロパティが始まる位置です。`of`には`properties`内の位置が入り、`properties`は`name`と`values`を持つコンパウンドのリストです。`states`は状態の総数です。

## block_facts

置かれた場所に関係なく、それぞれのブロック状態がどのようなものか。一度だけ読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1581 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_facts(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. NBTコンパウンド。状態ごとに、バイト配列`light`、`map_color`、`sound`(`sounds`内の位置)、整数配列`shape`(`shapes`内の位置)、整数配列`flags`。ブロックごとに、`hardness`、`resistance`、`push_reaction`(0 通常、1 壊れる、2 動かない、3 無視、4 押すだけ)、`redstone`(1 信号を出す、2 コンパレーターが読む、3 両方)、`reacts`(1 隣のブロックが変わると何かをする、2 置かれたときに何かをする、3 両方)、`item`。形は箱ごとの最小と最大の角のリストで、箱1つにつき数字6つです。フラグは、1 固体、2 置き換え可能、4 当たり判定なし、8 立方体全体の当たり判定、16 液体、32 溶岩で燃える、64 レッドストーンを伝える、128 ランダムティック、256 隣の面を隠せる、512 液体を含む、1024 ブロックエンティティを持つ、2048 正しい道具でないと何も落とさない、4096 窒息させるかを自分で決める、8192 窒息させる。ビット14からは6ビットずつ、下、上、北、南、西、東の面が、全体を支えるもの、中央を支えるもの、硬いものを支えるものの順です。

## entity_type_flags

ある種類のエンティティすべてに当てはまる性質。バニラの種類でもプラグインの種類でも調べられます。その種類がなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1664 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_entity_type_flags(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | `str` | 種類の ID（`minecraft:pig` など）。 |

結果: `u32`. `EntityTypeFlag` のビット。今後増えることがあるので、知らないビットは無視してください。
