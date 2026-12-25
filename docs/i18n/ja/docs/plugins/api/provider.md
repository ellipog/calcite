---
title: プロバイダー関数
description: Mob の AI、権限の確認、チャンクの保存先など、ゲームシステムを置き換えるかラップします。
---

# プロバイダー関数

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ゲームシステムをラップまたは置き換えるクレームと、次のプロバイダーやバニラ実装の呼び出し。

## provider_claim

指定した対象のゲームシステムをラップまたは置き換えるクレームを登録します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 99 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_provider_claim(uint64_t ctx, uint32_t provider, const uint8_t* target_ptr, size_t target_len, uint32_t mode, int32_t priority, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `provider` | `provider` | プロバイダーの ID。 |
| `target` | `str` | 対象範囲。例: `minecraft:overworld`、`minecraft:zombie`。空ならすべて。`auth` で空欄にすると、オフラインモードでの直接ログインのみが対象です。 |
| `mode` | [`enum:ProviderMode`](types.md#providermode) | ラップか置き換えか。 |
| `priority` | `i32` | 値が大きいほど、ラッパー間では先に実行され、置き換え間では優先されます。 |

結果: [`handle:provider`](README.md#handles). クレーム。

## provider_call_next

現在の操作でチェーンの次のプロバイダーを実行します。他のプラグインのラッパー、置き換え、またはバニラの実装です。操作につき一度まで。`mob_ai` と `block_rules` 以外では `provider_call_vanilla` の実行前に限ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 100 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_provider_call_next(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | 現在の呼び出しに対応するクレーム。 |
| `input` | `bytes` | 操作への入力。受け取った値のままでも、変更してもかまいません。 |

結果: `bytes`. 操作の出力。

## provider_call_vanilla

チェーンの残りを飛ばし、現在の操作のバニラ実装を実行します。操作につき一度まで。`mob_ai` と `block_rules` 以外では `provider_call_next` の実行前に限ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 101 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_provider_call_vanilla(uint64_t ctx, uint64_t provider, const uint8_t* input_ptr, size_t input_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | 現在の呼び出しに対応するクレーム。 |
| `input` | `bytes` | 操作の入力。 |

結果: `bytes`. 操作の出力。

## permission_invalidate

プレイヤーやグループの変更後、権限確認中ではないときに有効な権限プロバイダーが呼び出します。コールバックが成功すると、このティック分を含むすべてのコマンド判定が失効し、オンラインのプレイヤーには新しいツリーが送られます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 136 | 1.0 | global, region, net, server, live | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_permission_invalidate(uint64_t ctx);
```

成功時は 0 を返します。

## goal_remove

ゴール駆動型 Mob のゴールまたはターゲットゴールをバニラのクラス名で取り除きます。これから作られる同型の個体と、次のティック以降のロード済み個体に適用します。登録順は維持しますが新たに開始せず、実行中なら次の完全なゴール更新で自身の `stop` により終了します。バニラに存在しない名前は `not_found`。そのタイプが追加しない名前や、ドアを壊せるゾンビだけの `BreakDoorGoal` のように条件付きの名前も受理し、武器や難易度の変更後も含め、タイプが追加するたびに適用します。このプラグインまたは別の有効なプラグインが同じ優先度で編集済みか、いずれかの優先度指定が -1 なら `conflict`。無効化すると次のティックでゴールが戻ります。村人など Brain 駆動のタイプや Mob 以外は `unsupported`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 153 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_goal_remove(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | Mob のタイプ。例: `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | ゴール一覧またはターゲットゴール一覧。 |
| `goal` | `str` | パッケージ名を除いたゴールのクラス名。例: `RandomStrollGoal`。スケルトンの近接ゴールは `MeleeAttackGoal` です。 |
| `priority` | `i32` | タイプが追加する際の優先度。全優先度なら -1。 |

成功時は 0 を返します。

## goal_move

ゴール駆動型 Mob のゴールまたはターゲットゴールの優先度をバニラのクラス名で変更します。`goal_remove` と同様に同型の全個体に適用します。セレクターへの登録順は変わらないため、他と同じ優先度にすると元の追加順で前後が決まります。バニラと同様、実行中で優先度番号がより大きいゴールからのみ制御を奪い、同じ優先度同士では置き換えません。名前、競合、無効化時の挙動は `goal_remove` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 154 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_goal_move(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, const uint8_t* goal_ptr, size_t goal_len, int32_t priority, int32_t to);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | Mob のタイプ。例: `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | ゴール一覧またはターゲットゴール一覧。 |
| `goal` | `str` | パッケージ名を除いたゴールのクラス名。例: `RandomStrollGoal`。 |
| `priority` | `i32` | タイプが追加する際の優先度。全優先度なら -1。 |
| `to` | `i32` | 新しい優先度。0 以上です。 |

成功時は 0 を返します。

## goal_add

ゴール駆動型の Mob のゴール一覧またはターゲットゴール一覧に、タイプ既定のゴールの後でプラグイン独自のゴールを追加します。`goal_remove` と同様、同じタイプの全個体に適用されます。セレクターは `mob_ai` の `goal` 操作で実行し、返されたハンドルをターゲットに使います。`mob_ai` のクレームは不要です。複数のプラグインのゴールはロード順に追加します。プラグインのゴールを持つタイプはワーカースレッドではなくサーバースレッドでのみティック処理され、多数いると負荷が増します。削除や優先度の変更では増えません。プラグインを無効にすると次のティックで `stop` を呼ばずにゴールを取り除き、そのゴールが経路やターゲットを制御していた個体はそれらを破棄します。村人など Brain 駆動のタイプと Mob 以外のタイプは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 155 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_goal_add(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t selector, int32_t priority, uint32_t flags, uint32_t every_tick, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | Mob のタイプ。例: `minecraft:zombie`。 |
| `selector` | [`enum:GoalSelector`](types.md#goalselector) | ゴール一覧またはターゲットゴール一覧。 |
| `priority` | `i32` | 優先度は 0 以上。小さい値が先に実行され、より大きな値で実行中のゴールから制御を奪います。 |
| `flags` | `u32` | 制御ビット: 1 移動、2 視線、4 ジャンプ、8 ターゲット。それ以外は `bad_argument`。 |
| `every_tick` | `bool` | 毎ティック更新するか (`requiresUpdateEveryTick`)。偽ならバニラの多くのゴールと同様に 1 ティックおきに更新します。 |

結果: [`handle:provider`](README.md#handles). ゴール。対応する `goal` 呼び出しのターゲットです。

## path_malus_set

Mob のタイプと経路タイプに対するペナルティを設定します。バニラの `setPathfindingMalus` に相当します。新しい全個体と、次のティック以降のロード済み個体に適用します。タイプの既定値や、飼い主を追うオオカミの水ペナルティなどゴールやナビゲーションが後から設定する値に優先します。-1 はそのタイプを通行不可にし、0 は追加コストなし、正の値は入るたびに加算します。バニラと同じく立てる位置は最初 `blocked` で、Mob のボックスにある同等以上のペナルティのタイプで置き換わります。`blocked` が正なら、より低コストの位置は `blocked` のままです。既存の経路は再探索まで維持します。探索時にプラグインを呼ばないため、ワーカースレッドで実行できます。同じ Mob タイプと経路タイプに対するこのプラグインまたは他の有効なプラグインの二重設定は `conflict`。無効化の次のティックに元の値に戻ります。Mob 以外や、経路探索で移動しないマネキンとエンダードラゴンは `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 158 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_path_malus_set(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t path_type, float malus);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | Mob のタイプ。例: `minecraft:zombie`。 |
| `path_type` | [`enum:PathType`](types.md#pathtype) | 経路タイプ。 |
| `malus` | `f32` | ペナルティ。有限で -1 以上。 |

成功時は 0 を返します。

## path_block_type_set

カスタムブロックを含むブロック状態について、ブロック自体とワールドの `pathfinding` ブロックタグで決まる経路タイプを上書きします。次のティックからすべての Mob に適用します。既存の経路は再探索まで保持されます。周囲のブロックはバニラと同じ規則で影響を受けるため、`damaging` を割り当てた状態に隣接する開けたブロックは `damaging_in_neighbor` になります。ブロック自身が持てるタイプだけを受理します: `blocked`、`open`、`drop_down`、`powder_snow`、`fence`、`lava`、`water`、`rail`、`fire`、`damaging`、`door_open`、`door_wood_closed`、`door_iron_closed`、`leaves`、`sticky`、`avoid_in_air`、`damage_cautious`。それ以外のタイプや存在しない状態は `bad_argument`。このプラグインまたは他の有効なプラグインが同じ状態に設定済みなら `conflict`。無効化すると次のティックで元に戻ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 159 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_path_block_type_set(uint64_t ctx, uint32_t state, uint32_t path_type);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `state` | `u32` | 実行時のブロック状態 ID。例: `block_states_register` が返す値。 |
| `path_type` | [`enum:PathType`](types.md#pathtype) | 経路タイプ。 |

成功時は 0 を返します。

## provider_claim_ops

対応するクレームを指定の操作に限定します。他の操作はチェーンの残りに進みます。worldgen のチャンククレームは既定で `stage` のみです。`init` には `stage` を、`shutdown` には `init` を含めてください。スポーンと構造物検索はステージマスクで選択します。他の対応クレームは既定ですべての操作を対象にします。未対応のプロバイダーは `unsupported`、他のプラグインのクレームは `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 161 | 1.0 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_provider_claim_ops(uint64_t ctx, uint64_t provider, uint32_t ops);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `provider` | [`handle:provider`](README.md#handles) | クレーム。 |
| `ops` | `u32` | 対象操作。各ビットは `1 << op`。0 またはプロバイダーにない操作を含む場合は `bad_argument`。 |

成功時は 0 を返します。

## storage_claim

名前付きの対象にネゴシエーション可能なストレージを提供します。ホストは空の対象名と予約名 `anvil`、`memory` を拒否します。旧式の `chunk_storage` の申請では、プロバイダーに固定されたワールドは開けません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 169 | 1.0 | global, ロード時のみ | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_claim(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, uint32_t format, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | ワールドが明示的に選択できる名前。 |
| `format` | `u32` | 固定情報に記録される、ゼロ以外のストレージ形式バージョン。 |

結果: [`handle:provider`](README.md#handles). ストレージインスタンスを開くときに使う申請。

## storage_file_read

現在のストア内の通常ファイルを読み取ります。ファイルがなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 180 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_read(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |

結果: `bytes`. ファイルの内容。

## storage_file_replace

現在のストア内の通常ファイルをアトミックに置き換えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 181 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_replace(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |
| `data` | `bytes` | 置き換え後の内容。 |

成功時は 0 を返します。

## storage_file_rename

現在のストア内で通常ファイルをアトミックに移動します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 182 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_rename(uint64_t ctx, uint64_t store, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `from` | `str` | 移動元の名前。 |
| `to` | `str` | 移動先の名前。 |

成功時は 0 を返します。

## storage_file_remove

現在のストア内の通常ファイルを削除します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 183 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_remove(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |

成功時は 0 を返します。

## storage_file_sync

ストアのファイルまたはディレクトリを永続化します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 184 | 1.0 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_sync(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。空の場合はストアのディレクトリを同期します。 |

成功時は 0 を返します。

## storage_file_read_at

ストア内の通常ファイルの `offset` から最大 `len` バイトを読み取ります。ファイルがなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_read_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |
| `offset` | `u64` | 読み取りを開始するバイト位置。 |
| `len` | `u32` | 読み取る最大バイト数。上限は 16 MiB です。 |

結果: `bytes`. 読み取ったバイト列。ファイル末尾以降では空になります。

## storage_file_write_at

ファイルを切り詰めずに `offset` から書き込みます。ファイルがなければ作成し、隙間をゼロで埋めます。書き込みはアトミックではなく、同期も行いません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_write_at(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t offset, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |
| `offset` | `u64` | 書き込みを開始するバイト位置。 |
| `data` | `bytes` | 書き込むバイト列。上限は 16 MiB です。 |

成功時は 0 を返します。

## storage_file_size

ストア内の通常ファイルのサイズを返します。ファイルがなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.3 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_file_size(uint64_t ctx, uint64_t store, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `store` | `u64` | オープン時に取得した有効なストアハンドル。 |
| `name` | `str` | 相対ファイル名。 |

結果: `u64`. バイト単位のサイズ。

## brain_sensor_edit

Brain で動くモブの種類について、名前で指定した既存のセンサーを削除または並べ替えます。編集は登録順に適用されます。対象が見つからない場合や移動先が範囲外の場合、その Brain は変更されません。ゴールで動く種類には対応しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 228 | 1.5 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_brain_sensor_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* sensor_ptr, size_t sensor_len, int32_t order);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | モブの種類。例: `minecraft:villager`。 |
| `sensor` | `str` | 既存のセンサー名。例: `nearest_living_entities`。 |
| `order` | `i32` | センサー一覧での移動先 (0 始まり)。削除する場合は -1。 |

成功時は 0 を返します。

## brain_behavior_edit

Brain で動くモブの種類について、指定したアクティビティ内の既存の行動を名前で削除または並べ替えます。編集は登録順に適用されます。対象が見つからない場合や移動先が範囲外の場合、その Brain は変更されません。ゴールで動く種類には対応しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 229 | 1.5 | global, ロード時のみ | `providers` | `providers` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_brain_behavior_edit(uint64_t ctx, const uint8_t* target_ptr, size_t target_len, const uint8_t* activity_ptr, size_t activity_len, const uint8_t* behavior_ptr, size_t behavior_len, uint32_t occurrence, int32_t order);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `target` | `str` | モブの種類。例: `minecraft:villager`。 |
| `activity` | `str` | 既存のアクティビティ名。例: `core`。 |
| `behavior` | `str` | 既存の行動名。例: `move_to_target`。 |
| `occurrence` | `u32` | アクティビティ内で同名の行動が現れる順番 (0 始まり)。 |
| `order` | `i32` | アクティビティ内での移動先 (0 始まり)。削除する場合は -1。 |

成功時は 0 を返します。

## storage_current_handle

このストレージ呼び出しで有効なストアハンドルを返します。`open` が受け取ったものと同じです。プロバイダーは呼び出し間でハンドルを保持する代わりにこれを使えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 248 | 1.7 | storage | `dynamic_worlds` | `dynamic_worlds` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_storage_current_handle(uint64_t ctx, uint64_t* out);
```

結果: `u64`. 有効なストアハンドル。
