---
title: カスタムレジストリ
description: ワールドが読み込まれる前に、プラグイン独自のブロック、アイテム、レシピなどのエントリを追加します。
---

# カスタムレジストリ

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインは読み込み時に項目を登録します。同期レジストリの新しい ID は既存の ID の後に続きます。再読み込みの規則は `registry_register` と `recipe_register` を参照してください。

## registry_register

プラグインの読み込み時にエントリを登録します。ワールドには名前空間付き ID が保存されます。`reconfigure` を有効にすると、同じプラグインがアイテムを再宣言し、ハンドルを維持したまま、互換性の範囲内でデフォルト値、`swings`、`breaks_blocks` を変更できます。バニラのアイテムをベースにした場合は、`reloadable:1b` で定義を置き換え、`{retired:1b}` で保存済みのスタック用に ID を確保できます。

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

## recipe_register

読み込み時にレシピを登録します。`crafting_shaped`、`crafting_shapeless`、`crafting_transmute`、`smelting`、`blasting`、`smoking`、`campfire_cooking`、`brewing`、`stonecutting`、`smithing_transform`、`smithing_trim` のいずれかに接頭辞 `minecraft:` を付けて指定します。データパックが優先されます。既定では変更に再起動が必要です。`plugin-reload-registry-policy=reconfigure` の場合、リロードに成功すると、このプラグインのレシピ一覧が丸ごと置き換わります。省略したレシピは削除されます。上限はプラグインごとに256件、全体で1024件です。 定形、不定形、変換レシピでは、`player_only` を true にすると自動クラフトと染料の混合の対象外になります。プレイヤーの権限は `craft_item` で確認してください。既定値は false です。装飾では `result` の代わりに `pattern` に模様の ID を指定します。模様が存在しないレシピは無視されます。 クラフトシリアライザーの登録後、独自レシピと calcite:example の表示例を recipe_register で宣言します。データパックから直接読み込む独自レシピは種類のみ保持されるため、表示例はこの API で宣言してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 233 | 1.6 | global, ロード時のみ | `registries` | `custom_registries` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_recipe_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | プラグインの名前空間内のレシピID。最大256バイト。 |
| `definition` | `str` | データパック形式のJSONで、上限は8192バイトです。完成品とクラフト枠の素材には、バニラのアイテムのほか、このプラグインがバニラのアイテムを基に登録したアイテムも使えます。1.107以降は、クラフト枠の1マスに `#minecraft:planks` のようなアイテムタグを1つ指定することもできます。クラフト枠の `{item, components}` は、アイテムの既定値も含めて、指定した各コンポーネントの値が完全に一致する場合に限り適合します。このレシピはレシピ本に表示されません。完成品とクラフト枠の条件には、名前、説明文、アイテムモデル、カスタムモデルデータ、`minecraft:potion_contents`、`minecraft:potion_duration_scale`（浮動小数点数で0～64）を指定できます。バニラのポーションに最大32個のカスタム効果（持続時間1～1000000ティック、増幅値0～255）を組み合わせられます。各設備の素材にはバニラのIDか空でないIDリストを使います。加熱と石切りでは `ingredient` を1つ指定します。加熱には `cookingtime`（1～32767ティック）が必要です。任意の `experience` は0～32767で、焚き火では0に限ります。醸造の `input` と `reagent` は `item` を含むオブジェクトで、`potion_contents.potions` でベースのポーションを絞り込めます。条件に合う瓶1本につき `output` は1個です。鍛冶では `base` が必須で、`template` と `addition` は省略できます。`result` は1個です。変換では `input` と `material` に重複のないバニラの ID またはそのリストを指定します。入力のコンポーネントの変更を上書きせずに別のバニラの `result` 1 個に引き継ぎます。`material_count` は 1 ～ 8 スロットの固定値で、既定は 1 です。醸造では `potion_contents.effects` を `contains`、`count`、`size` で絞り込めます。各テストでは効果 ID ごとに `duration` と `amplifier` の範囲、`ambient` と `visible` の真偽値を指定できます。各リストとテストは 1～32 項目です。`potions` と `effects` を両方指定すると両方を照合します。 |

成功時は 0 を返します。

## recipe_stream

Mod クライアント向けに、現在有効なレシピ一覧のレシピをエンコードします。読み込み済みデータパックのレシピと、対応するバニラのストリームコーデックが表現できるプラグイン宣言のレシピを含みます。独自のクラフトシリアライザーは `calcite:example` に検証済みの shaped または shapeless の表示例を指定できます。プレイヤー専用のレシピも含まれます。材料にコンポーネント条件があるレシピと表示例のない独自 matcher は除外されます。レシピの準備ができる前は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 431 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_recipe_stream(uint64_t ctx, const uint8_t* serializers_ptr, size_t serializers_len, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `serializers` | `str` | クライアントが対応するシリアライザーの名前空間付き ID を空白で区切ったもの。上限は 32 KiB。 |
| `offset` | `u64` | 読み出す先頭バイトの位置。各呼び出しは最大 1 MiB を返します。他の引数を固定し、空になるまで受信バイト数だけ進めます。レシピは途中で変わることがあるため、1 回のコールバック内ですべて読み出してください。 |

結果: `bytes`. グループ数の VarInt。各グループにはシリアライザーの識別子、レシピ数の VarInt、各レシピの識別子とバニラの通信コーデック本体が続きます。

## recipe_holders_stream

有効なレシピを、含まれているレシピ型とともにバニラのレシピホルダーとしてエンコードします。独自のクラフトシリアライザーは `calcite:example` に検証済みの shaped または shapeless の表示例を指定できます。プレイヤー専用のレシピも含まれます。材料にコンポーネント条件があるレシピと表示例のない独自 matcher は除外されます。レシピの準備ができる前は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 433 | 1.37 | global, region, net, server, live | `modded_clients` | `raw_packets` | プロトコルバージョンに依存 |

```c
int32_t calcite_v1_recipe_holders_stream(uint64_t ctx, uint64_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `offset` | `u64` | 読み出す先頭バイトの位置。各呼び出しは最大 1 MiB を返します。他の引数を固定し、空になるまで受信バイト数だけ進めます。レシピは途中で変わることがあるため、1 回のコールバック内ですべて読み出してください。 |

結果: `bytes`. 種類数と種類のレジストリ ID を VarInt で書き、レシピ数の VarInt が続きます。各レシピには識別子、シリアライザーのレジストリ ID の VarInt、バニラの通信コーデック本体が含まれます。

## data_pack_file

このプラグイン自身のデータパック `plugin/<id>` に、プラグインが同梱したものと同じようにファイルを追加します。プラグインの設定によって内容が変わるファイルに使います。同じパスに同梱されたファイルより優先され、同じパスへの2回目の呼び出しは1回目を置き換えます。ファイルは今回の起動だけのものなので、プラグインを読み込むたびに追加してください。バンドルの `data/` と同じく、ネイティブで実行されるプラグインだけが使えます。WASM プラグインには `unsupported` を返します。`require-trusted-plugins=true` の場合、信頼されていないプラグインのファイルは除かれます。ファイルを追加するプラグインは、サーバーの稼働中に再読み込みできません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 506 | 1.134 | global, ロード時のみ | `registries` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_pack_file(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* contents_ptr, size_t contents_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | パック内のファイルのパスです。`data/<namespace>/` で始まり、200 バイトまでです。例: `data/kettle/recipe/infusion.json`。各部分に使えるのは小文字、数字、`_`、`-`、`.` だけで、100 文字までです。`.` で始まる名前や終わる名前、`con` のように Windows がデバイスとして開く名前は使えません。それ以外は `bad_argument` になります。追加した別のファイルがフォルダーを必要とする場所のファイルも同じです。 |
| `contents` | `bytes` | ファイルのバイト列です。 |

成功時は 0 を返します。

## loot_table_add

読み込み時にルートテーブルへプールを追加します。テーブル自身のプールの後に、プラグインの読み込み順で抽選され、データパックを読み込むたびに追加し直されます。抽選時にプラグインのコードは実行されません。使えない追加はログに記録され、テーブルはそれを除いて読み込まれます。既定では変更に再起動が必要です。`plugin-reload-registry-policy=reconfigure` の場合、リロードするとこのプラグインの一覧が丸ごと置き換わり、テーブルは次の `/reload` で変わります。上限はプラグインごとに256件、全体で1024件です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 548 | 1.157 | global, ロード時のみ | `registries` | `custom_registries` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_loot_table_add(uint64_t ctx, const uint8_t* table_ptr, size_t table_len, const uint8_t* definition_ptr, size_t definition_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `table` | `str` | テーブルの ID。`minecraft:chests/simple_dungeon` や `minecraft:blocks/stone` など、最大 256 バイト。 |
| `definition` | `str` | 最大 8192 バイトのデータパックの JSON。`pools`（空でないルートプールのリスト）だけを含むオブジェクト。 |
| `flags` | `u32` | `LootAdd` のフラグ。0 ではワールドのデータパックが提供するテーブルをそのままにし、`data_packs` ではそこにも追加します。 |

成功時は 0 を返します。

## advancement_list

すべてのデータパックを適用した後にサーバーが読み込んでいる進捗を一覧します。再読み込みで一覧が変わることがあるため、すべてのページを 1 回の呼び出しで読み取ってください。`after` の形式が正しくない場合は `bad_argument`、もう読み込まれていない場合は `not_found`、サーバーのデータに届かない呼び出しでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 586 | 1.171 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_advancement_list(uint64_t ctx, const uint8_t* after_ptr, size_t after_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `after` | `str` | 最初は空文字列を指定します。次のページを取得するときは、最後に返された ID を渡します。その ID の次から読み取ります。 |

結果: `str`. サーバーの順序に従った完全な ID。1 行に 1 つ、最大 1,024 個かつ 1 MiB。一覧の終わりでは空です。

## advancement_info

すべてのデータパックを適用した後の、読み込まれている進捗を 1 つ読み取ります。ファイルは読みません。ID の形式が正しくない場合は `bad_argument`、進捗が存在しない場合は `not_found`、1 MiB を超える場合は `budget_exceeded`、サーバーのデータに届かない呼び出しでは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 587 | 1.171 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_advancement_info(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | 進捗の ID。名前空間の既定値は `minecraft` です。 |

結果: `bytes`. 名前のない NBT 複合タグ。`id`、`parent`、`root` は文字列、`children` と `criteria` は文字列のリスト、`requirements` はそのようなリストのリストで、それぞれから達成基準を 1 つ満たせば十分です。`name` はチャットに表示されるテキストコンポーネントです。`display` は `title`、`description`、`icon`、`frame`（`task`、`goal`、`challenge`）、`background` と、バイトのフラグ `show_toast`、`announce_to_chat`、`hidden` を持つ複合タグです。`parent` はルートの場合と親が読み込まれていない場合、`root` は祖先が読み込まれていない場合、`display` は進捗が表示されない場合、`background` は背景がない場合に省かれます。今後のバージョンでフィールドが追加されることがあります。
