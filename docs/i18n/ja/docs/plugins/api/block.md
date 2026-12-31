---
title: ブロックとチャンク
description: ブロックを 1 つずつ、またはまとめて読み書きし、チェストなどのブロックエンティティを変更し、プレイヤーと同じようにブロックを壊します。
---

# ブロックとチャンク

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

単体、ボックス一括、チャンクセクション単位で扱うブロック状態と、ブロックエンティティの NBT。

## block_get

呼び出し時点のワールドから指定位置のブロック状態を取得します。`mob_ai` の `sense` ではそのティックでどのエンティティも移動する前、`act` では先行ターンの変更を含む Mob のターン開始時、`goal` では Mob のターンのその時点、`combat` ではヒット時の状態です。`block_set` と `blocks_write` の変更は、呼び出したステップの終了まで反映されません。ワールドの上下の範囲外はバニラと同じく `minecraft:void_air` です。他ワールドやリージョン外の位置は `out_of_region`、チャンクが完全にロードされていなければ `not_found`、権限プロバイダーの呼び出し中は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 58 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |

結果: `u32`. 実行時のブロック状態 ID。

## block_set

バニラの `setBlock` と同様に `flags` を使って位置のブロック状態を設定します。呼び出したステップの終わりに、呼び出しが成功した場合だけ反映されます。エラー、障害、時間切れでは何も設定しません。同じステップでは呼び出し順に書き込むため、呼び出し元も後続のハンドラーも変更を読み出せません。他ワールドやリージョン外は `out_of_region`、ワールドの上下範囲外や不正な状態、未知のフラグは `bad_argument`、完全にロードされていないチャンクは `not_found`。サービスを含む一度の呼び出しで 32,768 ブロックを超えると `budget_exceeded`（`server` スコープでは 262,144 ブロック）、`mob_ai`、`combat`、`block_rules`、権限プロバイダーの呼び出し中は `wrong_phase` です。ほかのプラグインの範囲（`world_guards_set`）が変更を拒否する場所では、ブロックはそのままです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 59 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_set(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `state` | `u32` | 実行時のブロック状態 ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 適用方法。 |

成功時は 0 を返します。

## blocks_read

ボックス内の全ブロック状態を一度に読みます。各ブロックの読み取りは `block_get` と同じです。上限は 4,096 ブロックで、例えば 16 × 16 × 16 の立方体です。超過または辺の端点が逆順なら `bad_argument`。他ワールドまたはボックスがリージョン外のチャンクにかかるなら `out_of_region`、完全にロードされていないチャンクがあれば何も読まずに `not_found`、権限プロバイダーの呼び出し中は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 60 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | このリージョン内のボックス。 |

結果: `bytes`. ブロックごとにリトルエンディアンの `u32` 状態が一つ。順序は Y、Z、X。

## blocks_write

一度の呼び出しでボックス内の全ブロック状態を Y、Z、X の順に設定します。各設定は `block_set` と同じです。`blocks_read` と同じく上限は 4,096 ブロックです。超過、辺が逆順、状態データが 1 ブロックにつき 4 バイトでない場合は `bad_argument`。`block_set` が拒否するブロックがあれば、ボックス全体を拒否して何も設定しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 61 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_blocks_write(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | このリージョン内のボックス。 |
| `states` | `bytes` | ブロックごとにリトルエンディアンの `u32` 状態が一つ。順序は Y、Z、X。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 適用方法。 |

成功時は 0 を返します。

## block_entity_nbt_read

ブロックエンティティの NBT。`/data get block` の表示と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 62 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_entity_nbt_read(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |

結果: `bytes`. NBT コンパウンド。

## block_entity_nbt_merge

`/data merge block` と同様にブロックエンティティに NBT をマージし、クライアントに同期します。`console` がない場合、コマンドブロック、書見台、看板、吊り看板、スポナー、トライアルスポナーには `denied` を返します。これらのデータは、バニラではオペレーターしか設定できません。1 MiB を超えると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 63 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_entity_nbt_merge(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `nbt` | `bytes` | マージする NBT コンパウンド。 |

成功時は 0 を返します。

## chunk_section_read

チャンクのセクション全体のブロック状態とバイオーム。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 64 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_section_read(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | このリージョン内のチャンク X 座標。 |
| `section_y` | `i32` | セクションの Y インデックス。 |
| `chunk_z` | `i32` | このリージョン内のチャンク Z 座標。 |

結果: [`layout:ChunkSection`](types.md#chunksection). セクション。

## chunk_section_write

チャンクのセクション全体のブロック状態とバイオームを置き換え、光を再計算してクライアントに再送します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 65 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_section_write(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t section_y, int32_t chunk_z, const uint8_t* section_ptr, size_t section_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | このリージョン内のチャンク X 座標。 |
| `section_y` | `i32` | セクションの Y インデックス。 |
| `chunk_z` | `i32` | このリージョン内のチャンク Z 座標。 |
| `section` | [`layout:ChunkSection`](types.md#chunksection) | 新しい内容。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 適用方法。 |

成功時は 0 を返します。

## chunk_at

チャンク座標からチャンクを取得します。チャンクデータやチャンクタスクで使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 66 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_at(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | このリージョン内のチャンク X 座標。 |
| `chunk_z` | `i32` | このリージョン内のチャンク Z 座標。 |

結果: [`handle:chunk`](README.md#handles). チャンク。

## chunk_nbt_read

非圧縮の Anvil ファイル形式のチャンク NBT を一時バッファーで返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 67 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_nbt_read(uint64_t ctx, uint64_t chunk, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | このリージョン内のチャンク。 |

結果: [`handle:scratch`](README.md#handles). NBT コンパウンドを保持するバッファー。

## container_set_loot_table

このリージョンに読み込まれたコンテナブロックに、未抽選の戦利品テーブルとシードを設定します。呼び出しに成功すると、ブロックの書き込み順にブロックエンティティのデータを更新し、保存済みのアイテムを置き換えます。戦利品は初回アクセス時に通常どおり抽選されます。同じ呼び出し内で先に `block_set` でコンテナを設置することもできます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 165 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_container_set_loot_table(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* table_ptr, size_t table_len, int64_t seed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | このリージョンが属するワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 戦利品を生成できるコンテナブロックの座標。 |
| `table` | `str` | 戦利品テーブルのリソース ID。名前空間を省略すると `minecraft` になります。 |
| `seed` | `i64` | シード。0 の場合は通常の乱数源を使います。 |

成功時は 0 を返します。

## try_break_as_player

ブロック 1 個を後続のティックで処理するキューに入れます。先に `player_mined` と `player_break_result` を購読してください。サバイバルでプレイヤーが最後に直接採掘に成功してから最大 200 ティックの間、要求を送れます。採掘前にサーバーがプレイヤーの現在の状態、ワールド、リージョン、リーチ、ブロック、道具を再確認します。拒否された要求でブロックを採掘することはありません。`mine_from_origin` があれば、通常のリーチ外でも最初に採掘したブロックからの三次元距離が 16 ブロック以内、または管理者がそのプラグインに設定した距離以内なら対象にできます。追加の採掘で中心や期限は変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 205 | 1.2 | region, server, live | `mine_as_player` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_try_break_as_player(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t expected, int64_t origin, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 元のブロックを採掘したプレイヤー。 |
| `world` | [`handle:world`](README.md#handles) | そのプレイヤーのワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の対象位置。 |
| `expected` | `u32` | 対象位置で期待する正確な実行時のブロック状態。 |
| `origin` | `i64` | 直接の採掘による `player_mined` イベントの元の操作番号。 |

結果: `i64`. プラグイン内の要求番号。ブロックが実際に採掘されたかどうかは `player_break_result` でのみ確認できます。

## terrain_block_get

公開済みのワールドで、完全に読み込まれたチャンクのブロックを1つ読み取ります。呼び出し元リージョン外も対象です。未準備なら `pending` を返し、地形は読み込みません。X と Z はワールドの範囲内、Y は建築可能な高さの範囲内でなければなりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 224 | 1.5 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_terrain_block_get(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 移動先のワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | ブロックの座標。 |

結果: `u32`. ブロック状態のランタイム ID。

## blocks_transform

直方体の範囲のブロック状態を反転してから回転します。位置と状態にはバニラの構造物配置と同じ規則を使いますが、バニラに上下逆はありません。ひっくり返すと、上と下、床と天井、上向きと下向きの両方があるブロックの状態は入れ替わり、ほかはそのままです。プラグインのブロックは定義のとおりに回転するか、そのままです。ワールドのブロックの読み書きは行いません。バッファにはブロックエンティティのデータもエンティティも含まれません。リージョンの有効なレジストリを利用できない場合は `wrong_phase`、範囲、バッファ長、状態 ID、反転または回転が不正な場合は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 239 | 1.6 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_blocks_transform(uint64_t ctx, const uint8_t* box_ptr, size_t box_len, const uint8_t* states_ptr, size_t states_len, uint32_t mirror, uint32_t rotation, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 両端を含めた各辺の長さだけを使います。最大 4,096 ブロックです。 |
| `states` | `bytes` | `blocks_read` のバイト列。Y、Z、X の順にブロックごとにリトルエンディアンの `u32` を 1 つ格納します。 |
| `mirror` | [`enum:BlockMirror`](types.md#blockmirror) | 最初に適用する反転。 |
| `rotation` | [`enum:BlockRotation`](types.md#blockrotation) | 反転後に適用する回転。 |

結果: `bytes`. 変換後の各座標が最小の角を起点とする `blocks_write` と同じ形式です。90° 回すと X と Z の長さが入れ替わります。Y の長さは変わりません。

## break_blocks_as_player

サバイバルでプレイヤーが直接採掘した後、異なるブロックを 1～1024 個、指定順にキューに入れます。`player_mined` を購読してください。サーバーは受理前にリスト全体を検証し、実行時に各ブロックを再確認します。親の採掘に失敗すると、その子孫も処理しません。`player_break_result` を待たずに `break_batch_result` を確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 244 | 1.6 | region, server, live | `mine_as_player` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_break_blocks_as_player(uint64_t ctx, uint64_t player, uint64_t world, int64_t origin, const uint8_t* targets_ptr, size_t targets_len, int32_t reserve, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 元のブロックを採掘したプレイヤー。 |
| `world` | [`handle:world`](README.md#handles) | そのプレイヤーのワールド。 |
| `origin` | `i64` | 直接の採掘による `player_mined` イベントの元の操作番号。 |
| `targets` | `bytes` | `x:i32`、`y:i32`、`z:i32`、`expected:u32`（実行時の正確な状態）、`parent:u32` の順に並べたリトルエンディアンの 20 バイトのレコードを連結します。独立した対象なら 0、依存する場合は面、辺、頂点のいずれかで接する先行ブロックの番号（1 始まり）を指定します。 |
| `reserve` | `i32` | ツールに残す耐久値の下限です。0 なら通常どおり消耗します。負の値は無効です。 |

結果: `i64`. このプラグインインスタンス用のチケットです。キューへの登録だけでは採掘成功を意味しません。

## break_batch_result

次のティックから、確定済みの結果を順に最大 64 件取得できます。合計 `count` に達するまで、取得した件数だけ進めます。チケットは完了後 200 ティック有効です。未知、期限切れ、他のインスタンスのもの、再読み込み前のものは `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 245 | 1.6 | region, global, server, live | `mine_as_player` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_break_batch_result(uint64_t ctx, int64_t ticket, int32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `ticket` | `i64` | `break_blocks_as_player` が返したチケットです。 |
| `offset` | `i32` | 0 始まりの開始位置です。負の値または `count` を超える値は `bad_argument` を返します。確定済みの件数以上の有効な位置を指定すると空のページになります。 |

結果: `bytes`. `origin:Long`、`count:Int`、`offset:Int`、`results:List<Compound>` を含む無名の NBT コンパウンドです。各項目には `pos:IntArray`、`op:Long`、`reason:String` が入ります。`player_break_result` の理由に加え、親の失敗は `blocked`、耐久値の下限による中止は `tool_reserve` です。

## block_decay_leaves

距離 7 の永続化されていない葉に自然なティックを予約します。検査、上限、順序は `block_set` と同じです。成功は予約のみを示します。実行時に状態が変わっていた場合、他のブロック、支えのある葉、永続化された葉、保護された位置は対象外です。通常のティックとドロップの規則に従います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 277 | 1.19 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_decay_leaves(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `state` | `u32` | 実行時のブロック状態 ID。 |

成功時は 0 を返します。

## block_info

バニラまたはプラグインのブロック状態がどのようなものかを取得します。ブロック、硬さ、光、液体、燃えやすさなどです。ワールドは不要で、同じ状態への答えはサーバーの稼働中ずっと同じです。状態でない数値には `bad_argument`、カスタムブロックがまだそろっていないロード中と、ストレージ呼び出しおよびワールド生成プロバイダーの `init` と `shutdown` では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 435 | 1.39 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_info(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。 |

結果: [`layout:BlockInfo`](types.md#blockinfo). その状態の情報。

## block_shape

ブロック状態の形を構成するボックスを取得します。特定のエンティティは想定せず、位置によるずれも加える前の形です。ワールドでは異なることがあります。花、竹、鍾乳石などは中心から少しずれ、足場と粉雪は調べる相手によって、開いたシュルカーボックスと移動中のピストンはブロックエンティティによって変わります。状態や `BlockShapeKind` でない数値には `bad_argument`、`block_info` が `wrong_phase` を返す場面では同じく `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 436 | 1.39 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_shape(uint64_t ctx, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。 |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | どの形か。 |

結果: `bytes`. ボックスごとに 48 バイト。最小の角の X、Y、Z、続いて最大の角の X、Y、Z を、ブロックの最小の角からのブロック単位で、リトルエンディアンの `f64` で表します。形が空なら何も返しません。フェンスの当たり判定のように、ボックスがブロックの外に出ることもあります。

## block_fluid_current

隣接する 4 列の反映済みのブロックから、ある状態の流体がその場所でどちらへ流れるかを計算します。同じ呼び出しで先に置いたブロックは含みません。結果は向きだけで、押す強さは分かりません。状態や高さが無効なら `bad_argument`、リージョンの境界を越えると `out_of_region`、隣のチャンクが読み込まれていないかアンロード中なら `not_found`、プロバイダーの呼び出しや権限の確認の中では `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 497 | 1.119 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_fluid_current(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 中心と東西南北の 4 ブロックは、このリージョンの読み込み済みチャンク内にある必要があります。 |
| `state` | `u32` | 中心で試す実行時の状態 ID。 |

結果: [`layout:Vec3`](types.md#vec3). 単位ベクトル。流体がない場合や流れがない場合はゼロベクトル。

## block_poi

このブロック状態に対応する関心地点を返します。利用条件は `block_info` と同じで、チャンクは読み込みません。有効な状態に関心地点がなければ `not_found`、無効な状態なら `bad_argument`、読み込み中やレジストリがない場合は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 498 | 1.120 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_poi(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。 |

結果: `bytes`. `type`（名前空間付き文字列）、`max_tickets`（Int、種類ごとの定員）、`valid_range`（Int、モブが到達したとみなす距離、単位はブロック）を持つ無名の NBT コンパウンド。今後のバージョンでキーや未知の種類が増えることがあります。

## chunk_structure_starts

完全に読み込まれたチャンク自身のインデックスにある構造物の開始データを保存順にコピーします。ピースの境界ボックスがない開始データは省きます。参照先をたどらず、チャンクを読み込みません。チャンクが完全な状態でなくなると `not_found` を、65536 バイトを超えると `budget_exceeded` を返し、部分的な結果は返しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 516 | 1.141 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_chunk_structure_starts(uint64_t ctx, uint64_t chunk, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `chunk` | [`handle:chunk`](README.md#handles) | `chunk_at` または現在の `chunk_load` イベントで取得した、このリージョンのチャンク。 |

結果: `bytes`. チャンクの X と Z をリトルエンディアンの `i32` で格納し、その後に末尾まで開始データが続きます。各開始データと各ピースの先頭には、長さフィールド自体を除いたペイロードの長さが `u32` で入ります。開始データは UTF-8 の ID の長さ（`u32`）、参照数（`i32`）、ピース数（`u32`）、ID、保存順に並んだピースで構成されます。各ピースには UTF-8 の種類名の長さ（`u32`）、両端を含む `BlockBox`、種類名が入ります。種類が不明な場合、種類名は空です。各レコードの末尾に残ったバイトは読み飛ばしてください。

## block_conditions

地形の読み込みや生成を行わず、読み込みが完了したチャンクを参照する。建築可能な高さの範囲外では `bad_argument`、ブロック、バイオーム、気候のデータが欠けている場合は `not_found`、呼び出し元のリージョン外では `out_of_region`、サーバー側の呼び出しから未反映のブロック変更が見える場合は `conflict` を返す。権限の判定中や `mob_ai` の呼び出しでは `wrong_phase`、ワールドにアクセスできない呼び出しでは `unsupported` を返す。ワールドのハンドルが無効な場合は `stale_handle` を返す。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 522 | 1.144 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_conditions(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 参照するワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | そのワールド内のブロックの位置。 |

結果: [`layout:BlockConditions`](types.md#blockconditions). このブロックの状態と環境。

## block_traits

`block_info` にはないブロック状態の情報。音、各面がほかに支えられるもの、ブロックがピストンに求める動作です。ワールドは読みません。音はサーバー起動時に読み込んだパックで決まります。状態ではない数値には `bad_argument`、`block_info` が使えない場面やデータパックの読み込み前には `wrong_phase` を返します。各面の支持判定は形状だけを見ます。`unstable_bottom_center` などの設置条件も別途適用されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 604 | 1.176 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_traits(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。 |

結果: `bytes`. 名前のない NBT compound。`push` はブロックがピストンに求める動作で、`push_pull`、`push`、`popped`、`immoveable`、`ignore_entity` のいずれか。`BlockInfo.push` はピストンが実際に行う動作です。`occludes`（Byte）は、隣のブロックの面を隠せるなら 1。`center` と `rigid`（Int）は、それぞれランタンとレールを支えられる面のビットで、番号は `BlockInfo.sturdy` と同じです。`sounds` は音のセットで、データパックと同じ形式です。`sound_set` はそのセットのキーで、ゲームの無音のセットでは省かれます。後のバージョンでは、キーや未知の反応が増えることがあります。

## block_shape_at

ある位置での、状態の形を構成するボックス。特定のエンティティは想定しません。花や竹は中心からずれ、シュルカーボックスはそこにあるものと同じだけ開き、移動中のピストンはブロックエンティティが示す場所にあります。そこに何があっても、どの状態でも試せます。チャンクは読み込みません。存在しない状態、種類、高さには `bad_argument`、チャンクが完全に読み込まれていないかアンロード中なら `not_found`、呼び出し元のリージョン外では `out_of_region`、権限の確認や `mob_ai` の呼び出しでは `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 605 | 1.176 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_shape_at(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | そのワールド内の位置。 |
| `state` | `u32` | 実行時のブロック状態 ID。`block_get` の結果など。 |
| `kind` | [`enum:BlockShapeKind`](types.md#blockshapekind) | どの形か。 |

結果: `bytes`. `block_shape` と同じ形式のボックス。ブロックの最小の角からのブロック単位で表します。形が空なら何も返しません。

## block_ray

線がある位置のブロックのどこに当たるか。線がほかにどこを通っていても構いません。途中のブロックには遮られません。ブロックとその液体の両方に当たると、両方を近い順に返します。距離が等しい場合はブロックが先です。チャンクは読み込みません。ワールドの外の点や高さには `bad_argument`、このサーバー呼び出しによるブロックの変更がそこでまだ反映されていなければ `conflict` を返します。それ以外のエラーは `block_shape_at` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 606 | 1.176 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_ray(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 調べるブロック。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 線の始点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 線の終点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | ブロックのどの形を使うか。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | どの液体を対象にするか。 |

結果: [`layouts:LiveRayHit`](types.md#liverayhit). 交点ごとに `LiveRayHit` を一つ返します。当たらない場合や、線に長さがない場合は空のリストです。

## block_signals

ある位置のレッドストーン信号。ダストの向きは周りのブロックで決まるため、3 ブロック以内のすべてのチャンクが完全に読み込まれていて、アンロード中でない必要があります。リージョンの呼び出しでは、そのリージョンに属していることも必要です。そうでなければ、推測せずに `not_found` か `out_of_region` を返します。同じ呼び出しによる未反映の変更はまだ含みません。プラグインの `block_rules` がこのブロックか 2 ブロック以内のブロックの信号を決めるなら `conflict`、サーバーが信号を知らないブロックには `unsupported`、ワールドの外の高さには `bad_argument`、権限の確認や `mob_ai` の呼び出しでは `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 607 | 1.176 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_signals(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | そのワールド内の位置。 |

結果: [`layout:BlockSignals`](types.md#blocksignals). 六つの面の信号。

## block_check

ブロック状態がある位置に存在できるか、そこで誰かを窒息させるか。何も置きません。1 ブロック以内のすべてのチャンクが完全に読み込まれている必要があります。リージョンの呼び出しでは、そのリージョンに属していることも必要です。同じ呼び出しによる未反映の変更はまだ含みません。サーバーが条件を知らないブロックには `unsupported` を返します。それ以外のエラーは `block_shape_at` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 608 | 1.176 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_check(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | そのワールド内の位置。 |
| `state` | `u32` | 試すブロック状態の実行時 ID。 |

結果: `u32`. `BlockCheck` のビット。

## block_look

ブロックのバイオーム、明るさ、レッドストーン信号、気候と、ある状態がそこに置けるかどうか。呼び出し中のワールドの様子なので、その呼び出し自身がブロックに加えた変更は含みません。ブロックを読めないときは `block_get` と同じ値を返し、ワールドの上下の範囲外でも同様です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1582 | 1.900 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_look(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `state` | `u32` | `stands` の対象となる状態。 |

結果: [`layout:BlockLook`](types.md#blocklook). ブロックの様子。

## block_act

ゲームと同じやり方でブロックに何かをします。呼び出したステップが終わるときに、その呼び出しが置くブロックと順番どおりに行われます。`block_set` と同じ値を返し、ここにないものには `bad_argument` を返します。`console` がない場合、`data` は `block_entity_nbt_merge` と同じブロックに対して `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1583 | 1.900 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_act(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* act_ptr, size_t act_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `act` | `bytes` | `act` で内容を示す NBT compound。`break` はアイテム `tool`（省略可）でブロックを壊し、含んでいた液体を残します。`drop` が 1 ならその道具でのドロップ、`effect` が 1 ならパーティクルと音、`experience` が 1 なら経験値が出ます。`drops` と `contents`（省略可）は、本来のドロップと中身の代わりに落ちるアイテムのリストで、自分のハンドラーにすでに知らせたプラグインのためのものです。`drop_data` と `contents_data` は、`block_break` の `drop_data` と同じく、それぞれに与えるデータです。壊れる時点でブロックが別のものになっているか、中身が変わっていれば、4 つとも無視されます。`meal` は面 `face` に骨粉を使います。0 は下、1 は上、2 は北、3 は南、4 は西、5 は東です。`tick`、`random_tick`、`fluid_tick` はティックを行います。`data` はブロックエンティティのデータをすべて `data` に置き換えます。`event` はその場所でレベルイベント `event` を `data`、または音楽ディスク `record` の曲とともに表示します。`biome` はそのブロックを、レジストリのエントリが `biome` のバイオームにします。`work` は `what` に応じて、そのブロックの本来の動作をさせます。`ring` は鐘を側面 `face` から鳴らし、`play` と `stop` はジュークボックスのレコードを再生、停止し、`eject` はそれを取り出します。`bloom` はスカルクカタリストに、x、y、z の int 配列 `at` の場所から `charge`（最大 32000）のスカルクを広げさせます。`shriek` はスカルクシュリーカーにプレイヤー `by` へ警告させ、`wobble` は飾り壺を物が入ったときのように、`face` が 1 なら入らなかったときのように揺らします。`by` はエンティティのハンドルで、鐘では省略できます。`lid` は `open` が 1 なら、もう 1 人のプレイヤーが開いているかのようにチェスト、樽、シュルカーボックスのふたを開けたままにし、0 なら離します。`neighbor` は、状態 `state` だった隣のブロックが変わったことをそのブロックに知らせます。`place` は、状態 `state` の代わりに置かれたときの動作をさせます。`placed` は、アイテム `item` (省略可) から設置された後の動作をさせます。ベッドやドアのもう半分を置いたり、リピーターに入力を調べさせたりします。 |

成功時は 0 を返します。

## block_drops

ブロックを壊さずに、壊したら何を落とすかを調べます。偶然で決まるものは毎回引き直します。ブロックを読めないときは `block_get` と同じ値、入りきらないときは `budget_exceeded`、存在しない状態には `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1584 | 1.900 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_drops(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t state, const uint8_t* how_ptr, size_t how_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `state` | `u32` | ブロックの状態。 |
| `how` | `bytes` | NBT compound。`tool` は壊すアイテム、`entity` は壊す者のハンドル、`data` はブロックエンティティのデータ、`contents` は 1 なら中身も返します。どれも省略でき、そのブロックがそこにあれば、データはそこにあるものになります。 |

結果: `bytes`. `items` にアイテムが入った NBT compound。求めた場合、`contents` は、そこの入れ物が壊れるときにこぼすアイテムで、落ちる順番と分かれ方のとおりに並びます。それ以外のブロック、まだ抽選されていない戦利品、プレイヤーに紐付いたアイテムが入っている場合は省かれます。

## block_outline

見ているプレイヤーに見える、ブロック状態の輪郭。ぶつかる部分は `block_facts` にあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1590 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_outline(uint64_t ctx, uint32_t state, int32_t x, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 状態。 |
| `x` | `i32` | ブロックの X。植物によっては位置がずれます。 |
| `z` | `i32` | ブロックの Z。 |

結果: `bytes`. ブロック内のそれぞれの箱の、最も低い角と最も高い角。箱ごとにリトルエンディアンの `f64` が 6 つです。

## block_update

そこにあるブロックを `flags` で設定したときに起こることを、設定せずに行います。呼び出したステップが終わるときに行われ、隣のブロックは変更を知らされ、チャンクを持つプレイヤーにはブロックが送られ、`known_shape` がなければ周りのブロックは形を合わせ直します。`block_set` がそのブロックを設定した直後なら、代わりにその設定がフラグを引き継ぎ、すべてのフラグで一度だけ設定されます。ただし、置き換えられたブロックがなくなるときの動作は行われません。`block_set` と同じ値を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1623 | 1.900 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_block_update(uint64_t ctx, uint64_t world, const uint8_t* pos_ptr, size_t pos_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | このリージョン内の位置。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 何を行うか。 |

成功時は 0 を返します。
