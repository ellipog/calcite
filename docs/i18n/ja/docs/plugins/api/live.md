---
title: live インスタンス
description: ネイティブプラグインから、サーバースレッド上でブロック、エンティティ、ワールドを直ちに変更します。
---

# live インスタンス

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインの live インスタンスが呼び出すもの。各関数は即座に作用し、前の関数がしたことが見えます。位置は、どのワールドのロード済みチャンクでもかまいません。スタックを受け取る、または返す場合、その形式は、アイテムの実行時 ID をリトルエンディアンの `u32` で、個数をリトルエンディアンの `i32` で、続いて、あればコンポーネントの変更を名前なしバイナリ NBT コンパウンドで表したものです。取り除いたものは `!` と ID で書きます。0 バイトは空のスタックです。エンコードできないコンポーネントは返すスタックから省かれ、登録されていないアイテムのスタックは空になります。x か z が 30,000,000 ブロック、y が 20,000,000 ブロックを超える位置と、496 段を超えて入れ子になった NBT は `bad_argument` です。別のプラグインが `world_guards_set` でプラグインから保護しているものは `conflict` を返し、何かが変わったかどうかを返す関数では false を返します。そこにあるこのプラグイン自身のエンティティとブロックは変更できますが、新しく置くことはできません。

## live_event

プラグイン自身の変更で起き、プラグインのブロックを待っているコールバックを 1 つ取り出します。リトルエンディアンの `u64` の対象と、続く入力です。ワールドはその順序で、同じワールドの中では古いものから返します。その時点でブロックは別のものになっていることがあります。待っているものがなければ 0 バイトを返します。取り出さなかったものは呼び出しの終わりに呼ばれ、サーバーが応答を待つ `fall_on` も同じです。`drops` はブロックの `remove` より前に来て、ここでは応答しません。プラグイン自身がスタックをドロップします。プラグインのエンティティから離れた乗り手は最初に来て、対象が 0、その後にリトルエンディアンの `u32` の `LiveCall` `entity_dismount` とその入力が続きます。`live_entity_place` で別の場所に置けます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. コールバック、または空。

## live_block_get

ある位置のブロック状態。チャンクが完全にロードされていなければ `not_found` を、ワールドの上下では空気の状態を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `u32`. 実行時のブロック状態 ID。

## live_blocks_read

最大 4,096 ブロックの直方体にあるすべてのブロック状態。完全にロードされていないチャンクが含まれる場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:BlockBox`](types.md#blockbox) | 直方体。 |

結果: `bytes`. ブロックごとにリトルエンディアンの `u32` 状態が一つ。順序は Y、Z、X。

## live_block_set

バニラの `setBlock` と同じように、`flags` を付けてある位置のブロック状態を設定します。プラグイン自身のブロックに起きたコールバックは `live_event` で待ちます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `state` | `u32` | 実行時のブロック状態 ID。 |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | 適用方法。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_block_break

バニラの `destroyBlock` と同じように、パーティクルと音を伴ってその位置のブロックを壊します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `drop` | `bool` | ツールなしで壊したときのドロップを落とすかどうか。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_block_update

ある位置が変わったことを、周囲のブロックまたはクライアントに知らせます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | 知らせる相手。 |
| `side` | `u32` | `what` が指す面。0 下、1 上、2 北、3 南、4 西、5 東。 |
| `source` | `u32` | 変わったブロックのブロック状態。 |

成功時は 0 を返します。

## live_signal

ある位置のレッドストーン信号。0 から 15。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | どの信号か。 |
| `side` | `u32` | `what` が指す面。0 下、1 上、2 北、3 南、4 西、5 東。 |

件数を返します。 信号。

## live_signal_set

プラグインのブロックが、状態のものの代わりに今後出すレッドストーン信号を、ブロックがなくなるまでの間設定します。それ以外のブロックには `bad_argument` を返します。その後、周囲のブロックを更新してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `weak` | `u32` | 各面の `getSignal`。4 ビットずつで、面 0 が最下位。 |
| `strong` | `u32` | 各面の `getDirectSignal`。同じ形式です。 |
| `analog` | `i32` | 比較器が読み取る値。0 から 15。なければ -1。 |

成功時は 0 を返します。

## live_tick_schedule

ある位置のブロックのティックを予約します。`scheduleTick` と同じです。そのブロックのものがすでに待っていれば、そのままにします。別のプラグインが保護している場合は `conflict` です。ただし、プラグイン自身のブロックなら予約できます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `delay` | `u32` | 何ティック後か。最大 72,000。 |
| `priority` | `i32` | 優先度。-3 から 3 で、低いものが先。0 が通常です。 |

成功時は 0 を返します。

## live_block_entity_read

ある位置のブロックエンティティの保存データ。なければ `not_found` を返します。1.173 からは、別のプラグインのものなら先に `block_entity_read` で尋ねるため、メモリにだけ保持していた内容も含まれます。呼び出しの途中のプラグインや、インスタンスが動いていないプラグインには尋ねません。このプラグイン自身が別のプラグインから尋ねられている間も、どこにも尋ねず、最後に書き込まれた内容を返します。ほかのプラグインが 1 ティックでウォッチドッグの許す時間を使い切ると `budget_exceeded` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. 名前なしバイナリ NBT コンパウンド。

## live_block_entity_write

ある位置のブロックエンティティのデータを設定します。タイプと位置は変わりません。プラグインのブロックエンティティでは、`client` が今とチャンク送信時にクライアントが受け取る内容です。それ以外ではバニラが決めます。1.173 からは、別のプラグインのブロックエンティティなら、ブロックの `place` の後に `block_entity_data` でそのプラグインに知らされます。それまでは、そのブロックへのコンテナとストレージの呼び出しは `conflict` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `saved` | `bytes` | 保存する名前なしバイナリ NBT コンパウンド。そのままにするには空。 |
| `client` | `bytes` | クライアントが受け取る名前なしバイナリ NBT コンパウンド。そのままにするには空。 |
| `send` | `bool` | チャンクを見ているプレイヤーに今送るかどうか。 |

成功時は 0 を返します。

## live_chunk_state

チャンクがどこまでロードされているか。ビット: 1 完全にロード済み、2 ブロックがティックを行う、4 エンティティがティックを行う。8 は `live_chunk_pause` でいずれかのプラグインが一時停止したことを示します（1.63 以降）。ロードされていないチャンクでも立つことがあるため、ロード済みかどうかは結果が 0 かどうかではなくビット 1 で確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X 座標。 |
| `chunk_z` | `i32` | チャンクの Z 座標。 |

件数を返します。 ビット。

## live_worlds

開いているすべてのワールド。オーバーワールドが先頭です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. そのハンドル。それぞれリトルエンディアンの `u64`。

## live_world

ワールドの時刻、天候、高さ。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |

結果: [`layout:LiveWorld`](types.md#liveworld). ワールドの現在の様子。

## live_clip

線が最初に当たるブロックまたは液体。`Level.clip` と同じです。線の長さは各軸で最大 4,096 ブロックです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 始点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 終点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | 各ブロックのどの形を数えるか。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | どの液体を数えるか。 |

結果: [`layout:LiveHit`](types.md#livehit). 当たったもの。

## live_collide

直方体がどれだけ動けるかを、`Entity.collideBoundingBox` に従って返します。ブロック、ワールドボーダー、固いエンティティに対して調べ、段差は上りません。各軸で最大 1,000 ブロック動き、直方体とその経路は合わせて最大 33,554,432 ブロックに及びます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:Aabb`](types.md#aabb) | 直方体。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 動かす距離。 |
| `entity` | [`handle:entity`](README.md#handles) | 動くエンティティ。直方体を止めない。なければ 0。 ヌルハンドルを指定できます。 |

結果: [`layout:Vec3`](types.md#vec3). 実際に動く距離。

## live_level_event

ある位置の近くのプレイヤーにレベルイベントを送ります。`levelEvent`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `event` | `i32` | イベントの番号。 |
| `data` | `i32` | そのデータ。 |
| `except` | [`handle:player`](README.md#handles) | 送らないプレイヤー、または 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_destroy_progress

ブロックがどこまで壊れているかを表示します。`destroyBlockProgress`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `breaker` | `i32` | 誰の進み具合か。エンティティのネットワーク ID、または 0 未満のプラグイン独自の数。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `progress` | `i32` | 0 から 9。消すには -1。 |

成功時は 0 を返します。

## live_sound

ある位置で、近くのプレイヤーに音を鳴らします。`Level.playSound` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | サウンドイベント。 |
| `source` | [`enum:SoundSource`](types.md#soundsource) | どの音量設定に従うか。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 再生位置。 |
| `volume` | `f32` | 音量。1 が標準です。 |
| `pitch` | `f32` | ピッチ。1 が標準です。 |
| `except` | [`handle:player`](README.md#handles) | 送らないプレイヤー、または 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_particles

パーティクルを表示します。`ServerLevel.sendParticles` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `particle` | `bytes` | パーティクルの名前なしバイナリ NBT コンパウンド。`type` とオプションで、`/particle` が読むものと同じです。API 1.97 以降、振動の `destination` にはエンティティも指定できます。古いサーバーは `bad_argument` で拒否します。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 各軸方向の広がり。 |
| `speed` | `f32` | パーティクルの速さ。 |
| `count` | `i32` | 個数。`spread` に沿って動く 1 個なら 0。 |
| `far` | `bool` | 32 ブロックではなく、512 ブロックまでのプレイヤーに見せるかどうか。 |
| `only` | [`handle:player`](README.md#handles) | 見せる 1 人のプレイヤー。近くの全員なら 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_game_event

スカルクセンサーなどのリスナーに、ゲームまたはプラグインのゲームイベントを知らせます。サーバーが知らないイベントや通知の設定がないイベントには `not_found`、ワールドのブロックデータの準備ができる前は `wrong_phase` を返します。チャンクが読み込まれていない場所では成功しますが、誰にも届きません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `event` | `str` | ゲームイベントの ID。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 再生位置。 |
| `entity` | [`handle:entity`](README.md#handles) | 起こした者、または 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_explode

爆発を起こします。`Level.explode` と同じです。読み込まれていないチャンクは空気として扱います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 威力。TNT は 4。 |
| `fire` | `bool` | 火を残すかどうか。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | ブロックに与える影響。 |
| `source` | [`handle:entity`](README.md#handles) | 起こした者、または 0。 ヌルハンドルを指定できます。 |
| `damage` | `str` | ダメージタイプの ID。空なら爆発自身のもの。 |

成功時は 0 を返します。

## live_drops

ブロックを壊さずに、ドロップするものを返します。`Block.getDrops`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `state` | `u32` | そこで壊すブロック状態の実行時 ID。 |
| `tool` | `bytes` | 壊すのに使うスタック、または空。 |
| `entity` | [`handle:entity`](README.md#handles) | 壊す者、または 0。 ヌルハンドルを指定できます。 |

結果: `bytes`. スタック。それぞれ長さをリトルエンディアンの `u32` で前に付けます。

## live_loot

戦利品テーブルを抽選します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `table` | `str` | 戦利品テーブルの ID。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 再生位置。 |
| `tool` | `bytes` | 抽選に使うツールのスタック、または空。 |
| `entity` | [`handle:entity`](README.md#handles) | 抽選に使うエンティティ、または 0。 ヌルハンドルを指定できます。 |

結果: `bytes`. スタック。それぞれ長さをリトルエンディアンの `u32` で前に付けます。

## live_light

ある位置の明るさ。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `kind` | [`enum:LiveLight`](types.md#livelight) | どの明るさか。 |

件数を返します。 明るさ。0 から 15。

## live_biome

ある位置のバイオーム。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. バイオームの ID。

## live_survives

ブロック状態がある位置に存在できるかどうか。`canSurvive`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `state` | `u32` | 実行時のブロック状態 ID。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_entities

当たり判定がある直方体に触れるエンティティ。`Level.getEntities` が見つけるものと同じで、スペクテイターは含みません。エンダードラゴンの部位は残りの後に、`others` として並びます。`live_entity`、`live_entity_hurt`、`live_entity_attacked`、`live_explode` はこれを受け取りますが、ほかのすべての関数ではもう存在しないものとして扱います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `box` | [`layout:Aabb`](types.md#aabb) | 直方体。 |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | どの種類か。1 つ以上のビット。 |

結果: [`layouts:LiveEntity`](types.md#liveentity). エンティティ。

## live_entity

エンティティの現在の様子。もういなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |

結果: [`layout:LiveEntity`](types.md#liveentity). エンティティ。

## live_entity_by_uuid

ある UUID のエンティティ。プレイヤーのものも含みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID の値。 |

結果: [`handle:entity`](README.md#handles). エンティティ。

## live_entity_spawn

エンティティをワールドに即座に追加します。`addFreshEntity` と同じです。プラグインのエンティティタイプには NBT は不要です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | エンティティの種類。 |
| `at` | [`layout:Location`](types.md#location) | 移動先。その `world` は読み取りません。 |
| `nbt` | `bytes` | `/summon` が受け取る内容の名前なしバイナリ NBT コンパウンド、または空。 |

結果: [`handle:entity`](README.md#handles). エンティティ。

## live_item_spawn

スタックをアイテムエンティティとして落とします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 再生位置。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | その速度。 |
| `stack` | `bytes` | アイテムスタック。 |
| `delay` | `i32` | 何ティック拾えないか。永久に拾えないようにするには 32767。 |

結果: [`handle:entity`](README.md#handles). アイテムエンティティ。

## live_entity_remove

エンティティをワールドから取り除きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものは指定できません。 |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | 消え方。 |

成功時は 0 を返します。

## live_entity_place

間に何があるかを見ずに、エンティティをある位置へ動かします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `at` | [`layout:Location`](types.md#location) | 移動先と向き。その `world` は、エンティティがいるワールドか 0 にします。 |
| `how` | [`enum:LivePlace`](types.md#liveplace) | 移動の方法。 |

成功時は 0 を返します。

## live_entity_move

エンティティをある距離だけ動かします。`Entity.move` と同じで、当たったものに止められ、ブロックと落下の効果も働きます。各軸で最大 1,000 ブロック動き、当たり判定とその経路は合わせて最大 33,554,432 ブロックに及びます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものは指定できません。 |
| `mover` | [`enum:LiveMover`](types.md#livemover) | 動かすもの。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 距離。 |

結果: [`layout:Vec3`](types.md#vec3). 動いた距離。

## live_entity_motion

エンティティの速度を設定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `motion` | [`layout:Vec3`](types.md#vec3) | 速度。1 ティックあたりのブロック数。 |
| `sync` | `bool` | クライアントに今送るかどうか。`hurtMarked`。 |

成功時は 0 を返します。

## live_entity_set

エンティティの書き込み可能な数値を設定します。読み取り専用フィールドに書き込むと `unsupported` を返します。`interested` 以降のフィールドには 0 か 1、または範囲内の整数を設定できます。モブ自身の AI が行うのと同じように働くため、次のティックで AI が再び変えることがあります。エラーは `live_entity_get` と同じです。ほかのプラグインがモブを保護している場合や、飲むなど、モブが先に何かをしている必要がある場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `what` | [`enum:LiveField`](types.md#livefield) | どの数値か。 |
| `value` | `f64` | 設定する値。真偽を表すものでは 0 か 1。 |

成功時は 0 を返します。

## live_entity_read

エンティティの保存データ。`/data get entity` が示すものと同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |

結果: `bytes`. 名前なしバイナリ NBT コンパウンド。

## live_entity_write

エンティティのデータにデータを統合します。`/data merge entity` と同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものは指定できません。 |
| `nbt` | `bytes` | 名前なしバイナリ NBT コンパウンド。 |

成功時は 0 を返します。

## live_entity_kept

プラグインがエンティティに保存しているもの。自身のタイプのエンティティでは NBT の最上位にあるもので、`/summon`、構造物、保存済みチャンクから来たものも含みます。ただし、どのエンティティも保存するものと、同期データの値は除きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |

結果: `bytes`. `live_entity_keep` が設定した名前なしバイナリ NBT コンパウンド、または空。

## live_entity_keep

プラグイン独自のデータをエンティティに保存します。エンティティとともに保存され、プラグイン自身のタイプのものなら NBT の最上位に、それ以外ではカスタムデータ `data` の、`calcite:` とプラグインの ID を合わせたキーの下に入ります。自身のエンティティでは、どのエンティティも保存するキーも `data` の下に入り、同期データと同じ名前のキーは、`live_entity_slot` が設定するため省かれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `nbt` | `bytes` | 名前なしバイナリ NBT コンパウンド。何も保存しない場合は空。 |

成功時は 0 を返します。

## live_entity_client

今後、クライアントがプラグインのタイプのエンティティを見始めたときに、エンティティ自身のパケットの後に受け取るもの。保存されません。新しいエンティティの近くのプレイヤーは、`live_entity_spawn` が追加した時点で見ています。それらのプレイヤー（`live_watchers`）にはペイロードを自分で送ってください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `channel` | `str` | 送信に使うカスタムペイロードのチャンネル。 |
| `payload` | `bytes` | ペイロード。 |

成功時は 0 を返します。

## live_entity_slot

プラグインのタイプのエンティティの同期データスロットを設定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `slot` | `u32` | エンティティタイプの `data` でのスロットの位置。0 から。 |
| `value` | `bytes` | 値。スロットのコーデックがネットワークに書き込む形。 |

成功時は 0 を返します。

## live_entity_hurt

エンティティにダメージを与えます。`hurtServer` と同じです。ほかのプラグインの保護が先に拒まなければ、その `entity_damage` ハンドラーが変更または取り消しできます。プラグインの種類のエンティティでは、代わりにその `hurt` コールバックが呼ばれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `damage` | `str` | ダメージタイプの ID。 |
| `amount` | `f32` | ダメージの量。 |
| `source` | [`handle:entity`](README.md#handles) | その背後にいる者、または 0。 ヌルハンドルを指定できます。 |
| `direct` | [`handle:entity`](README.md#handles) | 当たったもの、または 0。 ヌルハンドルを指定できます。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_entity_ride

エンティティを別のエンティティに乗せます。`startRiding` と同じです。乗らなかった場合は false で、どちらかをほかのプラグインが保護している場合も同じです。降りることはそこでもできます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `vehicle` | [`handle:entity`](README.md#handles) | 乗る対象。降りるには 0。 ヌルハンドルを指定できます。 |
| `force` | `bool` | 自力では乗れない場合でも乗せるかどうか。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_entity_riders

あるエンティティに乗っているエンティティを、その順序で返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |

結果: `bytes`. そのハンドル。それぞれリトルエンディアンの `u64`。

## live_entity_stack

エンティティが持つ、身に着ける、または表示するスタックか、エンティティ自身であるスタック。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | どこにあるか。 |

結果: `bytes`. スタック、または空。

## live_entity_stack_set

エンティティが持つ、身に着ける、または表示するスタックか、エンティティ自身であるスタックを設定します。見ているプレイヤーはすぐに受け取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | どこにあるか。 |
| `stack` | `bytes` | スタック、または空。 |

成功時は 0 を返します。

## live_watchers

エンティティを見ているプレイヤー。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーは自分自身も見ています。 |

結果: `bytes`. そのハンドル。それぞれリトルエンディアンの `u64`。

## live_chunk_watchers

チャンクを見ているプレイヤー。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X 座標。 |
| `chunk_z` | `i32` | チャンクの Z 座標。 |

結果: `bytes`. そのハンドル。それぞれリトルエンディアンの `u64`。

## live_player

プレイヤーの現在の様子。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: [`layout:LivePlayer`](types.md#liveplayer). プレイヤー。

## live_player_stack

プレイヤーのインベントリのスタック。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `slot` | `u32` | スロット。0 から 35 はホットバーを先頭とするインベントリ、36 から 39 は足、脚、胴、頭、40 はオフハンド。 |

結果: `bytes`. スタック、または空。

## live_player_stack_set

プレイヤーのインベントリのスタックを設定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `slot` | `u32` | スロット。`live_player_stack` と同じです。 |
| `stack` | `bytes` | スタック、または空。 |

成功時は 0 を返します。

## live_player_give

スタックをプレイヤーのインベントリに入れます。`Inventory.add`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `stack` | `bytes` | アイテムスタック。 |
| `drop` | `bool` | 入らない分を足元に落とすかどうか。 |

結果: `bytes`. 入らず、落とされもしなかった分のスタック、または空。

## live_player_cooldown

プレイヤーがあるアイテムを使えない時間を読み取り、設定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `item` | `u32` | アイテムの実行時 ID。 |
| `ticks` | `i32` | 今から何ティックか。そのままにするには -1。終了時点が時計の範囲を超える場合は `bad_argument`。 |

件数を返します。 呼び出し前に残っていたティック数。

## live_player_grant

プレイヤーに進捗の達成基準を与えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `advancement` | `str` | 進捗の ID。 |
| `criterion` | `str` | 達成基準。空ならすべて。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_player_stat_add

プレイヤーの統計に加算します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `kind` | `str` | 統計のタイプ。`minecraft:used` など。 |
| `name` | `str` | 数えるもの。`minecraft:stick` など。 |
| `amount` | `i32` | 加える量。 |

成功時は 0 を返します。

## live_player_using

プレイヤーに、手に持つものの使用を開始または停止させます。アイテムの使用時間だけ続き、アイテムに固有の時間がなければ、プラグインが止めるまで続きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `hand` | `u32` | 0 はメインハンド、1 はオフハンド。 |
| `on` | `bool` | 開始するかどうか。 |

成功時は 0 を返します。

## live_menu_open

プレイヤーが開いているメニューを閉じて、プラグインのメニューを開きます。タイトルを渡していて、クライアントがメニュータイプを知らなければ `unsupported`。その中でのプレイヤーの操作は、live 呼び出しの `menu_click`、`menu_button`、`menu_close` として来ます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | メニューの種類。 |
| `title` | `bytes` | タイトルの名前なしバイナリ NBT テキストコンポーネント。自分でパケットを送るプラグインでは、空にすると何も送りません。 |

件数を返します。 ウィンドウの番号。

## live_menu_slots

プレイヤーが開いているプラグインのメニューの中身をすべて伝えます。クライアントには、まだ持っていないものだけを送ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `stacks` | `bytes` | 各スロットのスタック。長さをリトルエンディアンの `u32` で前に付けます。 |
| `carried` | `bytes` | カーソルのスタック、または空。 |

成功時は 0 を返します。

## live_menu_slot

プレイヤーが開いているプラグインのメニューのスタックを 1 つ送ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `slot` | `i32` | スロット。カーソルなら -1。 |
| `stack` | `bytes` | スタック、または空。 |

成功時は 0 を返します。

## live_menu_number

プレイヤーが開いているプラグインのメニューの数値を 1 つ送ります。`ContainerData`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `index` | `u32` | どの数値か。 |
| `value` | `i32` | 数値。-32768 から 32767。 |

成功時は 0 を返します。

## live_menu_close

プレイヤーが開いているプラグインのメニューを閉じます。live 呼び出し `menu_close` は来ません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

成功時は 0 を返します。

## live_container

ある位置のブロックのコンテナ。チェストなどで、ラージチェストでは両方を含みます。なければ `not_found` を返します。定義に `container` と `container_shared` があるほかのプラグインのブロックにも使え、ホッパーのときと同じようにそのプラグインのライブインスタンスが応答します。スロットの数を返します。プラグイン自身のコンテナの場合と、このプラグイン自身がそうした呼び出しに応答している間のほかのプラグインのコンテナの場合は、`not_found` を返します。別のプラグインのコンテナに到達できるのはプラグイン API 1.64 からです。古いサーバーに対応する呼び出し側は、先に `abi_version()` が少なくとも `0x10040`（1.64）であることを確認してください。この呼び出しとほかのコンテナの呼び出しは、ほかのプラグインに使えるティック内の時間を使い切っていて相手のプラグインに問い合わせなかった場合は `budget_exceeded` を、問い合わせたものの失敗した場合は `service_failed` を返します。`api_version` が 1.138 より前のプラグインには、どちらも `not_found` が返ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

件数を返します。 スロット数。

## live_container_read

コンテナのスロットの中身。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. スタックがあるスロットごとに、番号とスタックの長さをリトルエンディアンの `u32` で、続いてスタックを並べたもの。

## live_container_set

コンテナのスロットを設定し、それを見ているものに知らせます。ほかのプラグインがそれを、またはラージチェストのどちらかの半分を保護していれば `conflict`。コンテナの持ち主のプラグインがスタックを受け取れなかった場合は `service_failed` を返しますが、失敗する前にすでにスタックを入れている場合があります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `slot` | `u32` | スロット。 |
| `stack` | `bytes` | スタック、または空。 |

成功時は 0 を返します。

## live_container_side

ある面から届くコンテナのスロット。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `side` | `u32` | 面。0 下、1 上、2 北、3 南、4 西、5 東。 |

結果: `bytes`. 各スロットの番号。リトルエンディアンの `u32`。

## live_container_may

スタックをコンテナのスロットに入れられるか、またはそこから取り出せるか。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `slot` | `u32` | スロット。 |
| `stack` | `bytes` | アイテムスタック。 |
| `side` | `u32` | 通る面。面を通らない場合は 6。 |
| `take` | `bool` | 取り出すかどうか。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_tag

タグの中身。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `registry` | `str` | レジストリ。`minecraft:item` など。 |
| `tag` | `str` | `#` を付けないタグの ID。 |

結果: `bytes`. 各エントリの実行時 ID。リトルエンディアンの `u32` で、タグの順序に並びます。

## live_resources

フォルダーとその下にあるデータパックのファイル。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `folder` | `str` | 各名前空間の中のフォルダー。`recipe` や `recipe/crafting` など。 |

結果: `bytes`. `create:recipe/crafting/shaft.json` のように、フォルダーと拡張子を含む各ファイルの ID。それぞれゼロバイトで終わり、並べ替え済みです。

## live_resource

データパックのファイル。それを持つ最も優先度の高いパックのものを返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `id` | `str` | ファイル。`live_resources` が返す名前で指定します。 |

結果: `bytes`. その中身。

## live_item

アイテムの既定のコンポーネント。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | `u32` | アイテムの実行時 ID。 |

結果: `bytes`. 各コンポーネントを ID ごとに収めた名前なしバイナリ NBT コンパウンド。データパックで書く形と同じです。

## live_burn_time

かまどの燃料としてアイテムが燃える時間。燃えなければ 0。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | アイテムスタック。 |

件数を返します。 ティック数。

## live_act

プレイヤーなしで、プレイヤーがスタックを手に持って行うことをします。スタックを使う、ブロックを壊す、エンティティを攻撃する、のいずれかです。ほかのプラグインのうち、尋ねるのは `entity_damage` と `entity_heal` のハンドラーだけです。ほかのプラグインの保護がプラグインに許さないものは変わらず、そのときは 0 と元のままのスタックを返します。統計も進捗も付かず、倒しても経験値は出ず、置くブロックの邪魔にもなりません。使ったり壊したりしたプラグインのブロックに、`use`、`before_break`、`break` は呼ばれません。食べる、弓を引くなど時間のかかる使用は始まるだけで、1 と元のままのスタックを返します。壊したブロックや倒したモブのドロップはワールドに残ります。`living_drops` は呼び出しの後に来ます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `act` | [`layout:LiveAct`](types.md#liveact) | 何を、どこで、誰が行うか。 |
| `stack` | `bytes` | メインハンドのスタック、または空。 |

結果: `bytes`. 結果。何かをした場合は 1、そうでなければ 0 をリトルエンディアンの `u32` で、続いて手に残ったスタックを長さを前に付けて、同じ形式で、プレイヤーのインベントリに入るはずだった各スタックを並べます。

## live_stack_encode

スタックを、それを含むペイロードのために、ゲームのパケットが書き込む形で返します。`ItemStack.OPTIONAL_STREAM_CODEC`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | アイテムスタック。 |

結果: `bytes`. パケットでのスタックのバイト列。

## live_stack_decode

ゲームのパケットが書き込む形のスタックを読み取ります。バイト列がスタックで始まらなければ `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `data` | `bytes` | バイト列。スタックの後に続きがあってもかまいません。 |

結果: `bytes`. スタックが占めたバイト数をリトルエンディアンの `u32` で、続いてスタック。

## live_stack_json

レシピの結果など、データパックで書く形の JSON からスタックを読み取ります。`id`、`count`、`components` です。読めなければ `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `json` | `str` | JSON。 |

結果: `bytes`. アイテムスタック。

## live_may_build

プレイヤーが、自分のいるワールドのある位置のブロックを変更できるかどうか。`mayInteract`。スポーン地点の保護の外にあるかオペレーターであること、ワールドボーダーの内側にあること、どのプラグインの `world_guards_set` もそこでの建築や破壊を禁じていないことが条件です。ゲームモードは考慮しません。それには `live_may_use` を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_craft

クラフトグリッドから何ができるかを調べます。花火、染色、修理などの特別なレシピも含みます。何もできなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。地図のレシピはこのワールドの地図を読みます。 |
| `width` | `u32` | グリッドの幅。1 から 16。 |
| `height` | `u32` | 高さ。1 から 16。 |
| `grid` | `bytes` | 行ごとに並べたスタック。それぞれ長さをリトルエンディアンの `u32` で前に付けます。 |

結果: `bytes`. レシピの ID を長さをリトルエンディアンの `u32` で前に付けて、続いて同じ形式で、できるもの、そして 1 回のクラフトがグリッドの各スロットに取ったアイテムの代わりに残すものを並べます。単に消費される場合は空です。

## live_player_stacks

プレイヤーのインベントリのすべてのスタック。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: `bytes`. `live_player_stack` の番号でスロット 0 から 40 のスタック。それぞれ長さをリトルエンディアンの `u32` で前に付けます。

## live_block_shape

ある面の隣のブロックの形が変わったとき、ある位置のブロック状態が何になるかを返します。`updateShape`。何も設定しませんが、実際と同じように、その状態がそこにティックを予約することがあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `state` | `u32` | ブロック状態。 |
| `side` | `u32` | 隣のブロックがある面。0 下、1 上、2 北、3 南、4 西、5 東。 |

件数を返します。 変化後のブロック状態。

## live_block_entity_client

任意のブロックエンティティについてクライアントに送られる内容を、`id` を付けて返します。`getUpdateTag`。なければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. 名前なし NBT コンパウンド。

## live_portal_exit

ネザーポータルのブロックが、そこから入るものをどこへ導くか。サーバーはそのためにチャンクをロードし、向こう側にポータルがなければ作りますが、呼び出し中にはできません。最初の呼び出しは `conflict` を返し、ティックの終わりに、`tick_end` より前に調べられます。その後 100 ティックの間は、同じ呼び出しが答えを返します。どこにも通じなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ポータルがあるワールド。 |
| `x` | `i32` | ポータルのブロックの X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |
| `side` | `u32` | 入るものの向き。2 北、3 南、4 西、5 東。 |

結果: [`layout:LivePortalExit`](types.md#liveportalexit). 出てくる場所。

## live_entity_effect

生きているエンティティに効果を即座に与えます。プレイヤーでもかまいません。`addEffect`。または 1 つかすべてを取り除きます。`removeEffect` と `removeAllEffects`。それで効果が変わったかどうかを返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `effect` | `str` | 効果の ID。`ticks` が 0 のとき、空ならすべての効果。 |
| `ticks` | `i32` | 続く時間。-1 で永久、0 で取り除きます。 |
| `amplifier` | `i32` | レベルから 1 を引いた値。0 から 255。 |
| `flags` | `u32` | ビット: 1 ビーコンのような周囲の効果、2 パーティクル、4 アイコン。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_fluid_tick

ある位置の液体のティックを予約するか、そこで待っている液体のティックを取り消します。ティックを行う液体がなければ何も起きません。別のプラグインが保護している場合は `conflict` です。ただし、そこがプラグイン自身のブロックなら変更できます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `delay` | `i32` | 何ティック後か。待っているものを取り消すには -1。 |

成功時は 0 を返します。

## live_scores

スコアボードの目的のスコア。その目的がなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |

結果: `bytes`. タイトルの名前なし NBT テキストコンポーネントを、長さをリトルエンディアンの `u32` で前に付けて、続いてスコアごとに、プレイヤーの名前かエンティティの UUID である持ち主を同じ形式で長さを前に付けて、スコアをリトルエンディアンの `i32` で並べます。

## live_objective_add

スコアボードの目的を追加します。その名前のものがすでにあれば false を返し、それはそのまま残ります。基準が不明なら `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | その名前。 |
| `criterion` | `str` | 数えるもの。手動で設定するだけのものには `dummy`。 |
| `title` | `bytes` | タイトルの名前なし NBT テキストコンポーネント。空なら名前を使います。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_score_set

スコアを設定します。その目的がなければ `not_found`、`health` のようにゲームが自分で数える基準のものでは `conflict`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `holder` | `str` | 誰のスコアか。プレイヤーの名前、または任意の文字列。 |
| `value` | `i32` | スコア。 |

成功時は 0 を返します。

## live_player_stat_value

プレイヤーの統計を読み取ります。一度も数えていなければ 0。不明な統計では `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `kind` | `str` | 統計のタイプ。たとえば `minecraft:custom` や `minecraft:used`。 |
| `name` | `str` | 数えるもの。 |

件数を返します。 数えた値。

## live_text_resolve

テキストコンポーネントのスコア、セレクター、NBT を、それが表すものに置き換えます。`ComponentUtils.resolve`。ある位置のコマンドブロックが行うのと同じです。読めないものがあれば `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `text` | `bytes` | テキストの名前なし NBT テキストコンポーネント。 |
| `x` | `i32` | 対象のブロックの X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |

結果: `bytes`. テキストの名前なし NBT テキストコンポーネント。

## live_entity_level

エンティティを別のワールドの位置へ移します。`teleportTo`。プレイヤーでもかまいません。乗っているものから降ろし、乗っているものすべてを連れていきます。その後しばらくはポータルを使えません。`setPortalCooldown`。そこのチャンクが完全にロードされていなければ `not_found`、プラグインがプレイヤーのテレポートを拒否した場合やエンティティがすでにそのワールドにいる場合は `conflict`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `world` | [`handle:world`](README.md#handles) | 別のワールド。 |
| `at` | [`layout:Location`](types.md#location) | 移動先。その `world` は読み取りません。 |

結果: [`handle:entity`](README.md#handles). 移動先でのエンティティ。以前のハンドルはもう使わないでください。プレイヤーのもの以外は無効になります。

## live_entity_box

プラグインのタイプのエンティティの当たり判定を設定します。`setBoundingBox`。もう一度設定するまで、位置に対して同じままエンティティとともに動きます。直方体の中のエンティティを探すものは、バニラと同じく、その直方体が触れる 16 ブロックのセクションから 2 ブロック以内に位置がある場合だけ、このエンティティを見つけます。保存されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `box` | [`layout:Aabb`](types.md#aabb) | ワールド座標での直方体。最大 33,554,432 ブロック。 |

成功時は 0 を返します。

## live_entity_seat

プラグインのタイプのエンティティの上で、座席の代わりに乗り手の足を置く場所を設定します。すでに乗っているものはすぐにそこへ移り、もう一度設定するか乗り手が降りるまで、毎ティックそこにいます。これから乗るものには、`live_entity_ride` の前に設定してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | 乗っているもの、またはこれから乗るもの。 |
| `rider` | [`handle:entity`](README.md#handles) | 乗り手。プレイヤーのものでもかまいません。 |
| `offset` | [`layout:Vec3`](types.md#vec3) | 乗り物の位置から乗り手の足まで。乗り物とともに回転せず、乗り手の支えられ方による分も引きません。 |

成功時は 0 を返します。

## live_entity_held

乗っているものがエンティティを足からどれだけ上で支えているか。`getVehicleAttachmentPoint`。今の向きに回転しています。座席からこれを引くと足の位置になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | 乗り手。プレイヤーのものでもかまいません。 |
| `vehicle` | [`handle:entity`](README.md#handles) | 乗っているもの、または乗る予定のもの。 |

結果: [`layout:Vec3`](types.md#vec3). 距離。

## live_entity_spawn_data

タイプを知っているクライアントが、プラグインのタイプのエンティティを見始めたときに `add_entity` の代わりに受け取るもの。本体が `add_entity` のもので、先頭がエンティティの ID、その後にここで渡すペイロードが続くカスタムペイロードです。保存されません。`live_entity_spawn` が追加するエンティティの近くのプレイヤーは、live 呼び出しの終わりに、その呼び出しが送るどのペイロードよりも先にエンティティのパケットを受け取るため、追加した直後に設定してください。すでに見ているプレイヤーには何も送りません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `channel` | `str` | カスタムペイロードのチャンネル。空なら `add_entity` に戻します。 |
| `payload` | `bytes` | `add_entity` の本体の後に続くもの。 |
| `when_seen` | `bool` | プレイヤーが見始めるたびに、live 呼び出し `entity_seen` でペイロードを尋ねるかどうか。その場合、ここで渡すものは、この live 呼び出しが終わる前に見始めるプレイヤーだけに使われ、空でもかまいません。 |

成功時は 0 を返します。

## live_entity_numbered

ワールド内で、あるネットワーク ID を持つエンティティ。プレイヤーのものも含みます。`Level.getEntity`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `id` | `i32` | ネットワーク ID。 |

結果: [`handle:entity`](README.md#handles). エンティティ。

## live_entity_extra

プラグインのものでないエンティティに、MOD 独自の `defineId` のように、バニラのクラスが持つものより後の同期値を与えるか、再び設定します。値が変わった場合、ティックの終わりに専用のパケットで、エンティティを見ているプレイヤー（それが表すプレイヤーも含む）と、後から見始めるプレイヤーに送られます。受け取るのは、プラグインのエンティティタイプ、アイテム、またはブロックを持つクライアントだけです。保存されず、別のワールドへ行ったエンティティは別のエンティティになります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `place` | `u32` | どれか。0 は、バニラのクラスが持つ最後のものの次です。 |
| `serializer` | `u32` | シリアライザーのネットワーク ID。クライアントの番号付けによります。 |
| `value` | `bytes` | シリアライザーが書き込む形の値。空ならもう送りません。受け取ったクライアントはそれを保ちます。 |

成功時は 0 を返します。

## live_entity_watch

バニラのあるタイプのエンティティについて、live 呼び出しを増やすよう求めます。モブ、トロッコ、ボートのタイプ、またはアイテムです。インスタンスが終わるまで有効です。すでにいるものについても、この呼び出しが終わった後に `entity_load` が来ます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | エンティティタイプ。バニラのものに限ります。 |
| `what` | `u32` | `LiveWatch` のビット。何も求めないなら 0。 |

成功時は 0 を返します。

## live_block_projectile

鐘が鳴る、コーラスフラワーが壊れるなど、バニラのブロックが飛び道具を受けたときにすることを行います。`onProjectileHit`。飛び道具に反応するブロックかどうかを返します。飛び道具からは、速さ、燃えているかどうか、タイプを読み取ります。`projectile_hit` でもコールバックでも、プラグインには知らせません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | ブロックの X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |
| `side` | `u32` | 当たった面。0 下、1 上、2 北、3 南、4 西、5 東。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 当たった場所。 |
| `projectile` | [`handle:entity`](README.md#handles) | そのワールドの飛び道具。 |
| `owner` | [`handle:entity`](README.md#handles) | 持ち主。`getOwner`。なければ 0。 ヌルハンドルを指定できます。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_entity_attacked

生きているエンティティが別のエンティティにダメージを与えた後の、ダメージ以外の処理を行います。攻撃者は最後に傷つけた者になり（`setLastHurtMob`）、飼いならしたオオカミが相手に向かいます。被害者が身に着けているものと攻撃者が持つもののエンチャントも、棘の鎧の反撃のように働きます（`EnchantmentHelper.doPostAttackEffects`）。`live_entity_hurt` が 1 を返した後に呼び出してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | ダメージを受けたもの。 |
| `attacker` | [`handle:entity`](README.md#handles) | その背後にいる者、または 0。 ヌルハンドルを指定できます。 |
| `direct` | [`handle:entity`](README.md#handles) | 飛び道具など、ダメージを直接与えたもの。被害者のワールドにいるもの。攻撃者自身なら 0。 ヌルハンドルを指定できます。 |
| `damage` | `str` | ダメージタイプの ID。 |

成功時は 0 を返します。

## live_entity_event

エンティティのイベントを、見ているプレイヤーに送ります。それが表すプレイヤーにも送ります。`broadcastEntityEvent`。たとえば 46 はテレポートのパーティクルです。反応するのはクライアントだけです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `event` | `u32` | イベントの番号。0 から 127。 |

成功時は 0 を返します。

## live_tree

苗木がそこで何に育つかを、育てずに調べます。木は専用のワールドで育てます。苗木の下は一面、苗木の下のブロック（`#minecraft:dirt` のものはすべて土）で、周囲の 8 か所のうち同じ種類の苗木も隣にあり、ほかは空気です。ワールドの乱数を使い、その後の乱数は実際に育ったのと同じように続きます。ポドゾルはどこにも置きません。ワールドでの最初の呼び出しは、木を育てるものを作るため時間がかかります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | 苗木の X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |
| `state` | `u32` | そのブロック状態の実行時 ID。 |

結果: `bytes`. 木が設定した各ブロックの最終的な状態。苗木からの X、Y、Z をそれぞれリトルエンディアンの `i32` で、状態をリトルエンディアンの `u32` で表します。育つ元の苗木があった場所は空気です。育たなければ空です。

## live_entity_through

エンティティに 1 つのブロックを通り抜けさせ、そのブロックとは衝突しなくします。一度に 1 ブロックだけで、保存されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものでもかまいません。 |
| `x` | `i32` | ブロックの X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |
| `on` | `bool` | false なら、前のブロックがどこであっても、ブロックなしにします。 |

成功時は 0 を返します。

## live_dispense

ディスペンサーなしで、そこにあるディスペンサーと同じように、アイテムの `minecraft:dispense_behavior` に従ってスタックの 1 個を放ちます。音と煙も出ます。周囲のチャンクがロードされていなければ `not_found`、前の場所をほかのプラグインが保護していれば `conflict`。プラグイン自身のアイテムには尋ねません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | ディスペンサーの X。 |
| `y` | `i32` | その Y。 |
| `z` | `i32` | その Z。 |
| `state` | `u32` | ブロック状態の実行時 ID。`facing` が向きを決めます。 |
| `stack` | `bytes` | アイテムスタック。 |

結果: `bytes`. 残ったスタック。1 個減ったもの、消耗したもの、変化したもの、または何も起きなければ元のまま。複数のうち 1 個から残る空のバケツのように、ほかに残ったものは前に投げ出されます。

## live_entity_block_effects

プラグイン自身のエンティティにブロックを作用させます。`applyEffectsFromBlocks`。前のティックの開始時の位置から今の位置までの、ポータル、クモの巣、気泡柱、粉雪、ハチミツ、感圧板、トリップワイヤー、火、水、そしてプラグインの `inside` と `step_on` が対象です。プラグインが動かすものでは、毎ティック、移動の後に 1 回呼び出してください。ポータルは次のティックで通過させます。物理演算のないものには何も作用しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `alive` | `bool` | 生きているエンティティとして数えるかどうか。石の感圧板、スイートベリーの低木、焚き火、マグマブロックが作用します。 |

結果: `bytes`. ダメージを与えるはずのもの。順番に、それぞれダメージタイプの実行時 ID（リトルエンディアンの `u32`）と量（リトルエンディアンの `f32`）。実際にはダメージを受けず、`fire_ticks` は設定され消されますが、減っていきません。どちらもプラグインが行います。

## live_may_build_as

サーバーにいなくてもよい相手について、UUID で `live_may_build` と同じことを調べます。オペレーターであるか、位置がスポーン地点の保護の外にあり、かつワールドボーダーとワールドの高さの内側で、どのプラグインの `world_guards_set` も建築や破壊を禁じていないかどうかです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `uuid` | [`layout:Uuid`](types.md#uuid) | その UUID。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_block_boxes

プラグインのブロックに、その場所で専用の直方体を与え、状態の `collision` と `outline` の代わりにします。動くものはこれに止められ、飛び道具は当たり、`live_clip` を含む輪郭で調べる線も当たります。状態の `collision` が空の場合は `outline` としてだけ働き、飛び道具を含め、動くものは止められません。定義に `own_shape` があるブロックだけが対象で、なければ `unsupported` です。ブロック、ブロックエンティティ、チャンクのいずれかがなくなると消え、保存もクライアントへの送信もされません。ブロックエンティティのロード時と、形を決めるものが変わったときに設定してください。ブロックの上に立つものや下がるものは、引き続き `support` に従います。チャンクがロードされていなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `boxes` | `bytes` | 最大 64 個の直方体。それぞれ `x0`、`y0`、`z0`、`x1`、`y1`、`z1` をリトルエンディアンの `f32` で、ブロックの 16 分の 1 単位、-16 から 32 の範囲で表します。何も当たらないブロックでは 0 個です。 |
| `set` | `bool` | false なら、直方体なしで状態の形に戻します。 |

成功時は 0 を返します。

## live_may_use

プレイヤーのゲームモードで、スタックをブロックに使えるか、またはそのスタックでブロックを壊せるか。`mayUseItemAt` と `blockActionRestricted`。建築できるなら常に可能で、そうでなければ、アドベンチャーモードで、スタックの `can_place_on` か `can_break` にそのブロックがある場合に可能です。スペクテイターは何も壊せません。スポーン地点の保護とワールドボーダーは `live_may_build` が扱います。チャンクがロードされていなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `x` | `i32` | 隣の場所ではなく、ブロック自身の X。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `stack` | `bytes` | スタック。素手なら空。 |
| `breaks` | `bool` | ブロックを壊すかどうか。そうでなければスタックをブロックに使います。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_entity_swing

プレイヤー、モブ、または防具立ての腕を、見ているプレイヤーに対して振ります。`SwingAnimation.DEFAULT` での `swing` です。バニラと同じく、前の振りが前半の間は何も送らず、その手のアイテムの `swings` が false のプレイヤーでも何も送りません。プレイヤーの攻撃の強さは変わりません。生きていないものには `bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 誰の腕か。 |
| `hand` | `u32` | 手。0 メイン、1 オフハンド。 |
| `to_self` | `bool` | プレイヤー自身のクライアントにも知らせるかどうか。クライアントが自分で始めたのではない振りに使います。ほかのものでは読み取りません。 |

成功時は 0 を返します。

## live_map

地図の内容。データがない地図では `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `map` | `i32` | その ID。スタックの `minecraft:map_id`。 |

結果: [`layout:LiveMap`](types.md#livemap). 地図。

## live_map_mark

地図に印を付けるか、そのキーを持つプラグインの印を変えます。表示されるかどうかを返し、地図の中心から 63 ピクセル以内なら表示されます。それより遠いものも保持します。プラグインがない間も地図とともに保存され、プラグインがロードされている間は表示されます。製図台がロックした複製にも付きますが、縮小したものには付きません。プラグインのタイプのエントリを持たないクライアントには送りません。データがない地図では `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `map` | `i32` | 地図の ID。 |
| `key` | `str` | 印のキー。1 から 256 バイト。ほかのプラグインのキーとは別に扱います。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 見た目。プラグインまたはバニラの `map_decoration_type` のエントリ。 |
| `x` | `f64` | ワールドの X。 |
| `z` | `f64` | ワールドの Z。 |
| `label` | `bytes` | その下の名前の名前なし NBT テキストコンポーネント、または空。 |
| `data` | `bytes` | プラグイン独自の最大 32,768 バイト。`map_mark_check` と `live_map_mark_data` が返します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_map_unmark

プラグインの印を 1 つ地図から外します。そのキーの印があったかどうかを返します。データがない地図では `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `map` | `i32` | 地図の ID。 |
| `key` | `str` | 印のキー。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_map_mark_data

プラグインの印の 1 つが持つ独自のバイト列。地図にその印がないか、データがなければ `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `map` | `i32` | 地図の ID。 |
| `key` | `str` | 印のキー。 |

結果: `bytes`. `live_map_mark` に最後に渡したもの。

## live_data_fix

サーバーが自身のセーブデータに行うのと同じように、古いバージョンのゲームの値 1 つをこのバージョンのものに更新します。`kind` は、構造物テンプレート全体なら `structure`（`DataFixTypes.STRUCTURE`）、テキスト 1 つなら `text_component`、`Name` と `Properties` からなるブロック状態 1 つなら `block_state`、中身を含むスタック 1 つなら `item_stack` です。このバージョンと同じ新しさの値はそのまま返り、MOD だけが知っているものもそのまま返ります。ほかの種類なら `not_found`、バイト列が NBT でなければ `bad_layout`、値をその種類として読めなければ `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | `str` | `structure`、`text_component`、`block_state`、`item_stack` のいずれか。 |
| `nbt` | `bytes` | 値。名前なし NBT。 |
| `version` | `i32` | 保存されたときのデータバージョン。`DataVersion`。 |

結果: `bytes`. このバージョンでの値。名前なし NBT。

## live_block_placed

ある位置のブロックが置かれた後にすることを行います。置いた者のない `Block.setPlacedBy` です。ベッドやドアのもう半分、完成した形からのウィザー、トリップワイヤーの線、コマンドブロックの動力などです。`live_block_set` の後に呼び出してください。その後にすることがないブロックでは何も起きません。その位置をほかのプラグインが保護していれば `conflict`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `stack` | `bytes` | 置くのに使うスタック、または空。 |

成功時は 0 を返します。

## live_guarded

ほかのプラグインが `world_guards_set` で保護しているものによって、このプラグインがある位置を変えられないかどうか。対象はブロック、その中身、そこにいるエンティティで、そこでは `live_block_set`、`live_container_set`、`live_entity_remove` などが拒否されます。何かを 2 回の呼び出しで移すプラグインは、先に確認してください。確認しないと、取り出せなかったものをそのまま渡してしまいます。ラージチェストは、どちらかの半分が保護されていれば両方とも保護されているとみなされます。プラグイン自身の保護は数えません。自分のエンティティと自分のブロックの中身は、これが 2 を返す場所でも変えられます。チャンクがロードされている必要はありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `u32`. このワールドでプラグインの変更を妨げる保護がまったくなければ 0。その場合、次の呼び出しまでほかの位置を確認する必要はありません。どこかにはあるがここにはなければ 1、ここにあれば 2。

## live_chunk_pause

ワールドの次のティックの開始時から、チャンクを一時停止または再開します。一時停止中のチャンクは読み込まれたままで、プレイヤーは引き続き見たり、歩いたり、変更したりできます。ただし、エンティティ、ブロックエンティティ、予約ティック、ランダムティックはシミュレーション距離の外と同じように止まります。中のものは、プレイヤーを除き、ぶつかってきたものにも爆発にも押されません。何かに乗っているものは、乗せているものと一緒に動くか止まりますが、プレイヤーは常に動き、降りることもできます。モブは自然にも、襲撃部隊のパトロール、ファントム、ネコ、ゾンビの包囲、行商人としてもスポーンしません。すでにいるモブはデスポーンしませんが、モブの上限には引き続き数えられます。再開すると、予約ティックとホッパーのクールダウンは、間に保存やアンロードがあっても、止まったときの残り時間から続きます。停止中に予約されたティックは、再開してから遅延をすべて待ちます。まだ読み込まれていないチャンクにも使えます。1 つのプラグインが一時停止できるのは、読み込まれていないものも含めてワールドごとに 65,536 チャンクまでで、それを超えると `budget_exceeded` を返します。どのプラグインも一時停止していない状態になると、チャンクは再び動きます。`world_guards_set` の保護は一時停止を妨げません。一時停止は保存されません。プラグインの呼び出しが失敗しても、リロードしても続くので、新しいバージョンが止めておきたくないかもしれないものは `stop` で再開してください。プラグインが無効化または削除されると終わります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `chunk_x` | `i32` | チャンクの X 座標。 |
| `chunk_z` | `i32` | チャンクの Z 座標。 |
| `on` | `bool` | `true` で一時停止、`false` で再開します。 |

成功時は 0 を返します。

## live_storage_read

ある位置にあるほかのプラグインのリソースストレージを、面を通して読み取ります。Fabric の Transfer API が `Storage<T>` を読むのと同じ形です。定義に `storage: 1b` があるブロックだけに届き、そのライブインスタンスが `storage_read` に応答します。その種類のストレージがない、または 3 つ目のプラグインのストレージに届いてしまう場合は `not_found`、ほかのプラグインに使えるティック内の時間を使い切っていてブロックのインスタンスに問い合わせなかった場合は `budget_exceeded`、問い合わせたものの失敗したか、ありえない応答をした場合は `service_failed` を返します。プラグイン自身のストレージとバニラのブロックも `not_found` です。プラグイン API 1.69 から使えます。古いサーバーに対応する呼び出し側は、先に `abi_version()` が少なくとも `0x10045` であることを確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面。0 は下、1 は上、2 は北、3 は南、4 は西、5 は東、6 は指定なし。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | ストレージに入っているもの。 |

結果: `bytes`. その面から届く各ビューを順に並べたもの。ビューの長さ（リトルエンディアンの `u32`）、バリアントの長さ（リトルエンディアンの `u32`）、バリアント、量と容量（リトルエンディアンの `i64`）です。

## live_storage_move

ある位置にあるほかのプラグインのストレージにリソースを入れるか、そこから取り出します。Fabric の Transfer API の `Storage.insert` と `Storage.extract` と同じです。定義に `storage: 1b` があるブロックだけに届き、そのライブインスタンスが `storage_move` に応答します。リソースとコンポーネントが同じものだけが移動します。`simulate` が true なら何も変更せず、移動するはずの量だけを返します。量が負、面が 6 より大きい、種類やリソースが不明、バリアントの形式が不正、またはアイテムや液体のバリアントが空の場合は `bad_argument`、実際の移動でブロックがほかのプラグインに保護されている場合は `conflict`、そのストレージがない、または 3 つ目のプラグインのストレージに届いてしまう場合は `not_found`、ほかのプラグインに使えるティック内の時間を使い切っていて何も移動しなかった場合は `budget_exceeded`、ブロックのインスタンスに問い合わせたものの失敗した場合は `service_failed` を返します。失敗する前にリソースを移動していることがあり、それを取り消すトランザクションはありません。何かを取り出した呼び出しの後は、別の場所に入れたり元に戻したりできるように、続く 2 回の入れる呼び出しはティック内の時間を理由に拒否されません。プラグイン自身のストレージとバニラのブロックは `not_found` です。プラグイン API 1.69 から使えます。古いサーバーに対応する呼び出し側は、先に `abi_version()` が少なくとも `0x10045` であることを確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面。0 は下、1 は上、2 は北、3 は南、4 は西、5 は東、6 は指定なし。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | ストレージに入っているもの。 |
| `variant` | `bytes` | リソースのバリアント。エネルギーでは空で、アイテムと液体ではランタイム ID（リトルエンディアンの `u32`）に、コンポーネントがあれば名前のないバイナリ NBT の compound が続きます。 |
| `amount` | `i64` | 移動する量の上限。アイテムの個数、液体の droplet 数、またはエネルギー単位。 |
| `take` | `bool` | 取り出すかどうか。そうでなければ入れます。 |
| `simulate` | `bool` | 移動するはずの量だけを返すかどうか。 |

結果: `i64`. 移動した量。`simulate` のときは移動するはずの量。アイテムの個数、液体の droplet 数、またはエネルギー単位。

## live_entity_swing_animation

生物の腕をすぐに振る。`live_entity_swing` と同じ規則で、動作と基本時間を指定できる。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | プレイヤー、モブ、防具立てのいずれか。 |
| `hand` | `u32` | メインハンドは 0、オフハンドは 1。 |
| `kind` | `u32` | 動作なしは 0、振り下ろしは 1、突きは 2。 |
| `duration` | `i32` | 基本時間。0 以上のティック数。 |
| `to_self` | `bool` | 腕を振るプレイヤー本人にも動作を送る。 |

成功時は 0 を返します。

## live_entity_get

`fishing_max_distance`、`air_drag`、`default_gravity`、`gravity` を読み取ります。1.175 からは `sitting` と、モブが何をしているかを表す `interested` 以降のフィールドも読み取れます。その他のフィールド、取得できない運動値、座れないものの `sitting` には `unsupported`、未知のフィールドやその種類のエンティティにないフィールドには `bad_argument`、存在しないエンティティには `stale_handle` を返します。モブが何をしているかの読み取りでは、チャンクが完全に読み込まれていない場合に `not_found`、リージョンが処理中の場合に `conflict` か `out_of_region` を返すこともあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。 |
| `what` | [`enum:LiveField`](types.md#livefield) | どの数値か。 |

結果: `f64`. その数値。真偽を表すものでは 0 か 1。

## live_entity_hurt_animation

被ダメージのアニメーションをすぐに表示します。表示先と方向の指定は `entity_hurt_animation` と同じです。ダメージもノックバックも発生しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 攻撃を受けたように見せるプレイヤー、モブ、または防具立て。 |
| `yaw` | `f32` | 攻撃が来た方向です。正面を 0 度として時計回りに、有限の値で指定します。本人の視点にだけ影響します。 |
| `viewer` | [`handle:player`](README.md#handles) | 表示先のプレイヤー 1 人。本人も指定できます。省略すると、本人を除き、対象を追跡中の全員に表示します。 ヌルハンドルを指定できます。 |
| `to_self` | `bool` | 表示先または追跡中のプレイヤーに加えて、攻撃を受けた本人にも表示します。ほかのエンティティでは無視されます。 |

成功時は 0 を返します。

## live_minecart_explode

TNT 付きトロッコを直ちに爆発させます。爆発すると true を返します。威力はトロッコが決めます。点火済みのトロッコはレールやその下のブロックを壊しません。`tnt_explodes` が無効なら爆発せず、点火済みのトロッコだけを削除します。保護ルールが拒否した場合、トロッコがすでに爆発中の場合、このティックで別のリージョンに属している場合、トロッコ自身の動きや威力が有限でない場合は `conflict` になります。完全に読み込まれていないチャンクでは `not_found` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | TNT 付きトロッコ。 |
| `igniter` | [`handle:entity`](README.md#handles) | ダメージの帰属先。0 の場合はトロッコに点火した者です。 ヌルハンドルを指定できます。 |
| `speed` | `f64` | 1 ティックあたりのブロック数で表した速度。5 までは、速いほど爆発が強くなります。-1 を渡すとトロッコ自身の水平速度を使います。そのほかの負の値や有限でない値は `bad_argument` になります。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_raider

読み込み済みの襲撃者が参加している襲撃を読み取ります。変更が処理中の場合は `conflict` になることがあります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ウィッチ、邪悪な村人、またはラヴェジャー。 |

結果: [`layout:LiveRaider`](types.md#liveraider). 襲撃者のワールドと参加状況。

## live_raider_join

ゲームが襲撃者を加えるときと同じように、襲撃の最後のウェーブに参加させます。ウェーブの隊長にはなりません。すでにその襲撃の参加者なら false を返します。襲撃が見つからない場合や、襲撃者または襲撃の中心のチャンクが完全に読み込まれていない場合は `not_found` になります。保護ルールが拒否した場合、別の襲撃に参加中の場合、襲撃が終了しているか、アクティブでないか、96 ブロック以内で最も近い襲撃でない場合、`raids` ルールが無効な場合、襲撃者が別のワールドにいるか、参加できない設定か、2,400 ティックを超えて待機している場合、リージョンが処理中の場合は `conflict` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生存している襲撃者。 |
| `world` | [`handle:world`](README.md#handles) | 襲撃者と襲撃の両方が属するワールド。 |
| `raid` | `i32` | 襲撃 ID。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_raider_leave

襲撃者を襲撃から離脱させます。誰の功績にもなりません。どの襲撃にも参加していなければ false を返します。チャンクが完全に読み込まれていない場合は `not_found`、襲撃者の位置か襲撃の中心の保護ルールが拒否した場合や、リージョンが処理中の場合は `conflict` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 生存している襲撃者。 |
| `may_rejoin` | `bool` | 再び襲撃に参加できるかどうか。true の場合、近くの襲撃が 1 秒以内に再び参加させることがあります。襲撃に参加していない襲撃者にも適用されます。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_player_hook

このワールドでプレイヤーが投げている釣り針を探します。糸を垂らしていない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 釣りをしているプレイヤー。 |

結果: [`handle:entity`](README.md#handles). 今回投げた釣り針。

## live_hook_pull

糸を巻き取らずに、針に掛かったものをプレイヤーの方へ引きます。何も掛かっていないときは false を返します。糸が最大の長さを超えている場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | プレイヤーとつながっている釣り針。保護されている場合や対象にアクセスできない場合は `conflict` を返します。釣り針がもうない場合は `stale_handle`、別のエンティティには `bad_argument` を返します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_hook_retrieve

針を回収し、消費するはずの耐久値を返します。釣竿の耐久値は変わりません。釣竿がない場合は `conflict` を返します。糸が最大の長さを超えている場合は、釣果なしで終わり 0 を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | プレイヤーとつながっている釣り針。保護されている場合や対象にアクセスできない場合は `conflict` を返します。釣り針がもうない場合は `stale_handle`、別のエンティティには `bad_argument` を返します。 |
| `hand` | `u32` | 釣竿を持っている手。メインハンドが 0、オフハンドが 1 です。 |

件数を返します。 消費する耐久値のポイント数。

## live_craft_preview

インベントリを変更せず、レシピの順に 1 回分のクラフト結果を調べます。結果がない場合は `not_found`、先に調べたレシピが所有プラグインの回答待ちなら `pending` を返します。コールバックは実行しません。クラフターではなく、プレイヤーのクラフト欄や作業台でのクラフトです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。地図のレシピはこのワールドの地図を読みます。 |
| `width` | `u32` | グリッドの幅。1 から 16。 |
| `height` | `u32` | 高さ。1 から 16。 |
| `grid` | `bytes` | 行ごとに並べたスタック。それぞれ長さをリトルエンディアンの `u32` で前に付けます。 |

結果: `bytes`. UTF-8 のレシピ ID、完成品のスタック、クラフト後の元の各マスのスタックが順に並びます。続いて、マスに収まらなかったものの数がリトルエンディアンの `u32` で、そのそれぞれのスロットがリトルエンディアンの `u32` で、続けてそのスタックがスロット順に並びます。ID と各スタックの先頭にはバイト長をリトルエンディアンの `u32` で付けます。今後のバージョンで末尾に追加される可能性があるため、それ以降は無視してください。

## live_item_info

アイテムの既定のコンポーネントが示さない情報を、バニラのアイテムでもプラグインのアイテムでも読みます。設置するブロックと、コンテナアイテムに入るかどうかです。シュルカーボックスは入りません。プラグインのアイテムも、定義の `can_fit_inside_container` でそう指定した場合や、ブロックの `template` がシュルカーボックスの場合は入りません。クラフトの後に残るアイテムは `item_crafting_remainder` で分かります。空気には `bad_argument`、不明または廃止されたアイテムには `not_found`、サーバーの準備ができていない間は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | `u32` | アイテムの実行時 ID。 |

結果: `bytes`. 名前のないバイナリ NBT のコンパウンド。`block`（Long）は設置するブロックの `registry_entry` ハンドルで、設置しないアイテムにはありません。`can_fit_inside_container`（Byte、0 か 1）は、シュルカーボックスやバンドルに入るかどうかです。後のバージョンでキーが増えることがあります。

## live_fluid_info

液体の性質を読みます。水、溶岩、プラグインの液体に使えます。`world` を渡すと、そのワールドでの流れ方を返します。ネザーのように溶岩が速く流れるディメンションでは、溶岩はより速く、より遠くまで流れます。2 つの水源や溶岩源が 3 つ目を作るかどうかはゲームルールで決まります。0 を渡すと、オーバーワールドでルールが既定値の場合の値を返します。プラグインの液体はどのワールドでも同じです。`minecraft:empty` には `bad_argument`、不明または廃止された液体には `not_found`、読み込まれていないワールドには `stale_handle`、サーバーの準備ができていない間は `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 液体が流れるワールド。0 なら既定値です。 ヌルハンドルを指定できます。 |
| `fluid` | `u32` | 液体の実行時 ID。 |

結果: `bytes`. 名前のないバイナリ NBT のコンパウンド。`translation_key`（String）はクライアントが名前の翻訳に使うキー、`block` と `bucket`（Long）はブロックとバケツのアイテムの `registry_entry` ハンドルで、なければ省かれます。`tick_rate`（Int）は 1 段ごとのティック数、`spread`（Int）は平地で流れるブロック数、`slope_distance`（Int）は下り口を探す距離、`source_conversion`（Byte、0 か 1）は 2 つの水源が 3 つ目を作るかどうか、`physics`（String）は `none`、`water`、`lava` のいずれか、`fall_distance`（Float）は中で動くたびに残る落下距離の割合です。後のバージョンでキーや `physics` の種類が増えることがあります。

## live_sign_editor

読み込み済みの看板の編集権を持つプレイヤーです。送信されたテキストには引き続きサーバーのチェックが適用されます。編集者がいない場合と看板が読み込まれていない場合は `not_found` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 看板のあるワールド。 |
| `x` | `i32` | ブロックの X 座標。 |
| `y` | `i32` | ブロックの Y 座標。 |
| `z` | `i32` | ブロックの Z 座標。 |

結果: [`layout:Uuid`](types.md#uuid). 編集者の UUID。

## live_sign_editor_set

建築できる近くのプレイヤーのために看板を予約するか、予約を解除します。予約には両面が編集可能で、ハニカムで固定されていないことが必要です。保護や他の編集者との競合は `conflict`、拒否は `denied` です。0 を渡すと、だれの予約でも解除されます。先に `live_sign_editor` で自分のプレイヤーの予約か確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 看板のあるワールド。 |
| `x` | `i32` | ブロックの X 座標。 |
| `y` | `i32` | ブロックの Y 座標。 |
| `z` | `i32` | ブロックの Z 座標。 |
| `player` | [`handle:player`](README.md#handles) | このワールドでオンラインのプレイヤー。解除するには 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_explode_with_source

発生元を指定して爆発を起こします。他のプラグインは爆発をキャンセルしたり、威力を変えたり、ブロックを破壊対象から外したりできます。中心のチャンクは読み込み済みである必要があります。爆発した場合は true、爆発しなかった場合（たいていはキャンセルされたとき）は false を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 0 から 128 までの威力。TNT は 4 です。 |
| `fire` | `bool` | 火を残すかどうか。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | ブロックに与える影響。 |
| `source` | [`handle:entity`](README.md#handles) | 爆発を起こしたエンティティ。 |
| `damage` | `str` | ダメージタイプの ID。空なら爆発自身のもの。 |
| `flags` | `u32` | `LiveExplodeFlag` のビット。ほかのビットは `bad_argument` になります。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_score_triggerable

スコアの保持者が `/trigger` を使えるか確認します。スコアがない場合、ロック中の場合、基準が異なる場合は false を返します。目的がなければ `not_found`、保持者名が空か、送信または保存できない長さなら `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `holder` | `str` | プレイヤー名またはその他のスコア保持者の名前。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_score_set_triggerable

保持者が `/trigger` を使えるかどうかが変わった場合に true を返します。スコアがなければ、解除では 0 で作成し、ロックでは何もしません。基準が `trigger` 以外なら `conflict`、目的がなければ `not_found`、保持者名が空か、送信または保存できない長さなら `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `holder` | `str` | プレイヤー名またはその他のスコア保持者の名前。 |
| `triggerable` | `bool` | true で `/trigger` を 1 回許可し、false でスコアをロックします。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_player_stack_cooldown

スタックが使うグループのクールダウンをプレイヤーごとに読み取るか変更します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `stack` | `bytes` | 空でないライブスタック。空または無効な場合は `bad_argument`。 |
| `ticks` | `i32` | 今からのティック数。0 で解除し、-1 で読み取ります。終了時点が時計の範囲を超える場合は `bad_argument`。 |

件数を返します。 呼び出し前に残っていたティック数。

## live_environment

現在の時刻と天候で、バイオームの上書き前のディメンションのルールを読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |

結果: `bytes`. NBT コンパウンド。フラグはバイト、確率は浮動小数点数です。`infiniburn` はブロックタグ名で、省略される場合があります。2 種類のベッドのルールは睡眠、リスポーン地点の設定、破壊の条件を示します。フラグ: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`。確率: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`。ベッドのルール: `bed_rule`, `straw_bed_rule`。それぞれ、文字列 `can_sleep`, `can_set_spawn`（`always`, `when_dark`, `never`）とバイト `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave` を持つコンパウンドです。今後のバージョンでキーや条件が追加されることがあるため、知らないものは読み飛ばしてください。

## live_environment_at

このブロックのバイオームも反映します。完全なチャンクがなければ `not_found` を返します。チャンクは読み込みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ロード済みワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. `live_environment` が返すものと同じキーを持つコンパウンド。

## live_entity_sounds

無音のエンティティでも音を取得できます。音の再生、状態の変更、乱数の消費はありません。`ambient` は現在の状態に応じた鳴き声を返し、ランダムに選ぶ場合は通常の鳴き声を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ライブのエンティティ。 |
| `damage` | `str` | プレイヤーの被ダメージ音の選択とオオカミの鎧の判定に使うダメージの種類。未知の種類では `not_found` を返します。 |

結果: `bytes`. NBT 複合タグには必ず `source`（Int、`SoundSource` の値）、`step_from_block`（Byte、0 または 1）、音の ID `swim`、`splash`、`fast_splash`（String）が入ります。任意の String 型の ID は `small_fall`、`big_fall`、`hurt`、`death`、`step`、`ambient`、`celebrate`、`bucket` です。利用できない音や無効な音は省略します。`step` がない場合、1 なら足元のブロックで足音が決まり、0 なら通常の足音はありません。`volume`（Float）と `ambient_interval`（Int、ティック単位）は Mob のみにあり、マネキンにはどちらもありません。後から追加された未知のキーは無視してください。

## live_clip_hits

元の両端点を使い、各軸で最大 4096 ブロックまで `live_clip` と同じ順序でマスをたどります。同じマスでブロックと液体の両方に当たると、両方の交点を近い順に返します。距離が完全に等しい場合はブロックが先です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `from` | [`layout:Vec3`](types.md#vec3) | 始点。 |
| `to` | [`layout:Vec3`](types.md#vec3) | 終点。 |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | 各ブロックのどの形を数えるか。 |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | どの液体を数えるか。 |

結果: [`layouts:LiveRayHit`](types.md#liverayhit). 交点ごとに `LiveRayHit` を 1 件返します。液体を対象外にするとブロックの交点だけになります。交点がない場合や長さ 0 の線分では空のリストを返します。

## live_entity_weapon

ライブ呼び出しの時点で攻撃に使うスタックを読み取ります。それまでのライブ変更も反映されます。別のスレッドがそのエンティティを処理中の場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 読み込み済みのいずれかのワールドにいるエンティティ。 |

結果: `bytes`. 複合タグとサイズ制限は `entity_weapon` と同じです。`AttackWeapon.live` で読み取ります。

## live_player_stat_edit

得点の加算や目標のリセットをせずに統計値を即座に変更する。保留中の変更を含めて値を比較する。不一致や曖昧なキーには `conflict`、不明な統計には `not_found`、不正な変更や結果が 0 から 2147483647 の範囲外になる場合には `bad_argument` を返す。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `kind` | `str` | 統計のタイプ。たとえば `minecraft:custom` や `minecraft:used`。 |
| `name` | `str` | 数えるもの。 |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | 適用する変更の種類。 |
| `amount` | `i32` | 新しい値、または加算もしくは減算する量。 |
| `expected` | `i32` | 一致を確認する値。比較を省略する場合は -1。 |

件数を返します。 変更後の値。

## live_team

スコアボードの既存のチームを読み取ります。チームが見つからない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 空でない正確なチーム名。UTF-8 で 128 バイトを超えると `budget_exceeded` を返します。 |

結果: `bytes`. 最大 256 KiB の無名の NBT 複合タグ。`name` は文字列、`serial` は正の整数、`count` はメンバー数を示す整数です。`title`、`prefix`、`suffix` はテキストコンポーネントです。整数 `color` は 0 から 15 で、-1 は色なしを表します。`friendly_fire` と `see_friendly_invisibles` は 0 または 1 のバイトです。文字列 `name_tag_visibility` と `death_message_visibility` は `always`、`never`、`hideForOtherTeams`、`hideForOwnTeam` のいずれか、`collision_rule` は `always`、`never`、`pushOtherTeams`、`pushOwnTeam` のいずれかです。今後のバージョンで色やルールが増えることがあります。

## live_team_of

スコアボードのエントリーが所属するチームを調べます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `holder` | `str` | 空でない正確なエントリー。UTF-8 で 1,024 バイトを超えると `budget_exceeded` を返します。 |

結果: `bytes`. `live_team` と同じスナップショット。チームに所属していない場合は 0 バイトを返します。

## live_team_entry

エンティティのスコアボード上のエントリーを取得します。無効になったハンドルには `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 対象のエンティティ。プレイヤーも指定できます。 |

結果: `str`. プレイヤーの名前、または他のエンティティの UUID を表す文字列。エンダードラゴンの部位にはドラゴンの UUID を返します。

## live_team_members

全メンバーをゲーム内の順序で読み取ります。チームが見つからない場合は `not_found`、シリアル番号が異なる場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 空でない正確なチーム名。UTF-8 で 128 バイトを超えると `budget_exceeded` を返します。 |
| `serial` | `i32` | スナップショットに含まれる正のシリアル番号。サーバーの次回起動時には使えません。 |

結果: `bytes`. 無名の NBT 文字列リスト。最大 4,096 件、合計 1 MiB までです。上限を超えると `budget_exceeded` を返します。

## live_team_edit

既存のチームを直ちに変更します。省略した設定の値は維持されます。値が変わったときだけ true を返します。チームが見つからない場合は `not_found`、シリアル番号が異なる場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 空でない正確なチーム名。UTF-8 で 128 バイトを超えると `budget_exceeded` を返します。 |
| `serial` | `i32` | スナップショットに含まれる正のシリアル番号。サーバーの次回起動時には使えません。 |
| `changes` | `bytes` | 空でない無名の NBT 複合タグ。最大 256 KiB です。`live_team` の設定を指定します。`name`、`serial`、`count` は読み取り専用です。未知のフィールドや不正な形式のデータには `bad_argument` を返します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_team_move

移動元と移動先が同じでも、移動前に両チームと全エントリーを確認します。チームが見つからない場合は `not_found`、シリアル番号または所属先が異なる場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `source` | `str` | 移動元の正確なチーム名。空文字列を指定すると、どのチームにも所属しないエントリーだけを受け付けます。 |
| `source_serial` | `i32` | チームの正のシリアル番号。チーム名が空なら 0 です。 |
| `destination` | `str` | 移動先の正確なチーム名。チームから外す場合は空文字列を指定します。 |
| `destination_serial` | `i32` | チームの正のシリアル番号。チーム名が空なら 0 です。 |
| `entries` | `bytes` | 重複のない空でない文字列を 1 から 256 件含む無名の NBT リスト。各文字列は UTF-8 で最大 1,024 バイト、合計 1 MiB までです。無効なデータには `bad_argument`、上限を超えた場合は `budget_exceeded` を返します。移動後に移動先チームの名前、設定、メンバーの合計が 1 MiB を超える場合も同様です。 |

件数を返します。 所属先が変わったエントリーの数。

## live_spawner

通常のモンスタースポナーの現在値を読みます。チャンクが読み込まれていないか、そこに該当するスポナーがなければ `not_found` を返します。1 MiB を超える応答は `budget_exceeded` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. 最大 1 MiB の名前のない NBT コンパウンド。7 つのカウンターは int です。存在する場合は `SpawnData` と `SpawnPotentials` を含み、さらにバイト値 `player_in_range` と `spawner_blocks_work` を含みます。読み取りでは乱数を消費しません。

## live_cart_spawner

スポナー付きトロッコの現在値を読みます。読み込み済みのスポナー付きトロッコでなければ `not_found`、別のリージョンが処理している間は `conflict` を返します。1 MiB を超える応答は `budget_exceeded` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | スポナー付きトロッコ。 |

結果: `bytes`. 最大 1 MiB の名前のない NBT コンパウンド。7 つのカウンターは int です。存在する場合は `SpawnData` と `SpawnPotentials` を含み、さらにバイト値 `player_in_range` と `spawner_blocks_work` を含みます。読み取りでは乱数を消費しません。

## live_spawner_edit

通常のモンスタースポナーを編集します。変更時には true を返します。拒否された場合、すべてのフィールドは元のままです。保護により変更できない場合は `conflict` を返します。`Delay` は -1 まで、`RequiredPlayerRange` は負の値も指定でき、ほかは 0 以上です。それ以外の値や、最小遅延が最大遅延を超える場合は `bad_argument` を返します。512 バイトを超えると `budget_exceeded` を返します。チャンクが読み込まれていないか、そこに該当するスポナーがなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |
| `changes` | `bytes` | 最大 512 バイトの名前のない NBT コンパウンド。`Delay`、`MinSpawnDelay`、`MaxSpawnDelay`、`SpawnCount`、`MaxNearbyEntities`、`RequiredPlayerRange`、`SpawnRange` のうち 1 つ以上を short で指定します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_cart_spawner_edit

スポナー付きトロッコを編集します。変更時には true を返します。拒否された場合、すべてのフィールドは元のままです。保護により変更できない場合は `conflict` を返します。`Delay` は -1 まで、`RequiredPlayerRange` は負の値も指定でき、ほかは 0 以上です。それ以外の値や、最小遅延が最大遅延を超える場合は `bad_argument` を返します。512 バイトを超えると `budget_exceeded` を返します。読み込み済みのスポナー付きトロッコでなければ `not_found`、別のリージョンが処理している間は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | スポナー付きトロッコ。 |
| `changes` | `bytes` | 最大 512 バイトの名前のない NBT コンパウンド。`Delay`、`MinSpawnDelay`、`MaxSpawnDelay`、`SpawnCount`、`MaxNearbyEntities`、`RequiredPlayerRange`、`SpawnRange` のうち 1 つ以上を short で指定します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_spawner_reset

通常のモンスタースポナーをすぐにリセットします。遅延を設定し、候補があれば次のスポーンを抽選してイベント 1 を送ります。スポーンは試みません。保護により変更できない場合は `conflict` を返します。遅延や重みが大きすぎて抽選できない場合は `bad_argument` を返します。チャンクが読み込まれていないか、そこに該当するスポナーがなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

成功時は 0 を返します。

## live_cart_spawner_reset

スポナー付きトロッコをすぐにリセットします。遅延を設定し、候補があれば次のスポーンを抽選してイベント 1 を送ります。スポーンは試みません。保護により変更できない場合は `conflict` を返します。遅延や重みが大きすぎて抽選できない場合は `bad_argument` を返します。読み込み済みのスポナー付きトロッコでなければ `not_found`、別のリージョンが処理している間は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | スポナー付きトロッコ。 |

成功時は 0 を返します。

## live_trial_spawner

このワールドの現在のデータパックに基づいてトライアルスポナーの両方のルールを読みます。チャンクが読み込まれていないか、そこに該当するスポナーがなければ `not_found` を返します。1 MiB を超える応答は `budget_exceeded` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X 座標。 |
| `y` | `i32` | Y 座標。 |
| `z` | `i32` | Z 座標。 |

結果: `bytes`. 最大 1 MiB の名前のない NBT コンパウンド。各モードの有効な設定、出所、保存されたキーがあればその値を返します。`target_cooldown_length`、`required_player_range`、`can_spawn` も含みます。出所は `named`、`inline`、`default`、`missing` のいずれかで、今後のバージョンで増えることがあります。

## live_entity_active_item

ライブインスタンスで前回の更新時に使用中だったアイテムを読み取ります。保留中のスロット変更は反映されません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | プレイヤー、生きている Mob、または防具立て。 |

結果: `bytes`. 最大 1 MiB の無名の NBT 複合タグです。使用中でない場合や使えるスタックがない場合は空です。それ以外は `hand`（Int、0 はメインハンド、1 はオフハンド）、`item`（Compound）、`duration` と `remaining`（Int）を含みます。プレイヤーのみ `block_delay`（Int）が入ることがあります。時間は符号付きのティック数で、`remaining` は負になることもあります。

## live_actor_controls

`live` 権限で現在の操作入力と衝突フラグを読み取ります。情報が足りない場合は `climbing` を省略します。チャンクは要求しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | プレイヤー、生きている Mob、または防具立て。 |

結果: `bytes`. 最大 1024 バイトの無名の NBT 複合タグです。`horizontal_collision`、`vertical_collision`、任意の `climbing` は Byte（0 または 1）です。プレイヤーには `input_flags`（Int、0–127）があります。モブと防具立てには `body_yaw`、`sideways`、`upward`、`forward`（Float）と `jumping`（Byte、0 または 1）があります。

## live_projectile_state

ライブインスタンスの飛び道具を読み取ります。命中やイベントは発生しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | ローカルの飛び道具です。 |

結果: [`layout:LiveProjectile`](types.md#liveprojectile). 種類、所有者、フラグ、該当する各フィールドのスナップショットです。

## live_arrow_edit

すべての変更を検証してから矢を直接更新します。変更があれば true、同じ値なら false を返します。その後にプラグインが失敗しても変更は残ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | ローカルの通常の矢または光の矢です。 |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | 変更するフィールドです。接触処理の中断中は `conflict` を返します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_projectile_can_hit

所有者、乗り物、チーム、接触履歴、ドラゴンの部位を考慮して、現在の飛行中に命中できるか確認します。命中も権限の付与も行いません。距離、保護、ダメージは別に判定します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | ローカルの飛び道具です。 |
| `target` | [`handle:entity`](README.md#handles) | 同じワールドにいる対象候補のエンティティです。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_objective

メインのスコアボードから目的を一つ読み取ります。スコアは列挙しません。目的がなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |

結果: `bytes`. `serial`、`criterion`、`title`、`hearts`、`auto_update`、`read_only`、`slots` と任意の `format` を含む無名の NBT 複合タグ。型と上限はライブインスタンスのガイドにあります。後のバージョンでフィールド、スロット、形式が増えることがあります。

## live_objective_edit

目的のタイトル、表示方法、自動更新設定、数値形式を編集します。変更があれば true を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `serial` | `i32` | 今回のサーバー起動後に `live_objective` が返したシリアル番号。目的が置き換わっていれば `conflict` を返します。 |
| `changes` | `bytes` | `title`、`hearts`、`auto_update`、`format`、`clear_format` のうち変更する項目を含む無名の NBT 複合タグ。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_score

一つのエントリーのスコアを読み取ります。スコアがなくても作成しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `serial` | `i32` | `live_objective` が返したシリアル番号。 |
| `holder` | `str` | スコアを持つエントリーの正確な名前。 |

結果: `bytes`. スコアがなければ 0 バイト。あれば `value`、`locked` と任意の `label`、`format` を含む無名の NBT 複合タグ。

## live_score_edit

値が引き続き一致する場合にスコアを編集します。変更があれば true を返します。値が異なる場合や読み取り専用の値に書き込む場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `serial` | `i32` | `live_objective` が返したシリアル番号。 |
| `holder` | `str` | スコアを持つエントリーの正確な名前。 |
| `changes` | `bytes` | 現在の値を示す `expected` と、`value`、`label`、`clear_label`、`format`、`clear_format` のうち変更する項目を含む無名の NBT 複合タグ。スコアがない場合に作成するには、`expected` を省略して `value` を指定します。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_score_reset

値が引き続き一致する場合に、読み取り専用のものも含めてスコアを一つ削除します。スコアがなければ false、値が異なれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `serial` | `i32` | `live_objective` が返したシリアル番号。 |
| `holder` | `str` | スコアを持つエントリーの正確な名前。 |
| `expected` | `i32` | 照合するスコアの値。ロック状態、ラベル、数値形式は比較しません。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_equipment_apply

モブや防具立ての装備を一度に変更します。ワールド、UUID、種類、対象の全スロットが一致している必要があります。スロットが変わっている場合、保護ルールが拒否した場合、リージョンがそのエンティティを処理中の場合は `conflict` になります。エンティティがもういないか指定と異なる場合は `stale_handle`、チャンクが完全に読み込まれていない場合は `not_found`、プレイヤーや生物ではないエンティティ、スロットに合わないアイテムの場合は `bad_argument` になります。変更があったかどうかを返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | エンティティ。プレイヤーのものは指定できません。 |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | エンティティの種類。 |
| `changes` | `bytes` | 1 個から 8 個の複合タグを含む NBT リスト。送信時もメモリ上でも 1 MiB 以内、入れ子は 64 段までです。超えると `budget_exceeded` になります。各タグは重複しない `slot`（`LiveSlot` の整数値）と、保存形式のスタック `before` と `after` を持ちます。空のスロットには空の複合タグを使います。 |
| `quiet` | `bool` | この変更の音を鳴らしません。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_conversion_state

ローカルのモブについて、指定した種類の変化の状態を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのモブです。 |
| `track` | `u32` | 1 は水、2 は粉雪、3 は村人ゾンビの治療、4 はゾンビ化です。 |

結果: [`layout:LiveConversion`](types.md#liveconversion). 現在のタイマー、環境にさらされた時間とフラグです。

## live_conversion_edit

ローカルのモブの変化の状態をその場で更新し、変更があったかを返します。実際に変化するかどうかは通常のティックで決まります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのモブです。 |
| `track` | `u32` | 1 は水、2 は粉雪、3 は村人ゾンビの治療、4 はゾンビ化です。 |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | 指定した種類に適用する、検証済みの変更です。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_mob_timer

ローカルのモブのタイマーを一つ読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラモブです。 |
| `timer` | `u32` | 1 はヴェックスの寿命制限、2 はエンダーマイトの生存時間、3 はアレイの複製のクールダウンです。 |

結果: [`layout:LiveMobTimer`](types.md#livemobtimer). タイマーとモブのフラグです。

## live_mob_timer_set

ローカルのモブのタイマーを一つ設定し、値が変わったかどうかを返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラモブです。 |
| `timer` | `u32` | 1 はヴェックスの寿命制限、2 はエンダーマイトの生存時間、3 はアレイの複製のクールダウンです。 |
| `ticks` | `i32` | ゼロ以上のティック数です。エンダーマイトは最大 2400 です。-1 でヴェックスの寿命制限を解除するか、アレイのクールダウンを止めます。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_creeper_fuse

ローカルのクリーパーの導火線を読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのクリーパーです。 |

結果: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). 現在の導火線の状態とフラグです。

## live_creeper_fuse_edit

クリーパーの導火線を変更し、値が変わったかどうかを返します。カウントダウンと爆発の判定は次のティックで行います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのクリーパーです。 |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | 導火線に対して一括で検証する変更です。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_bee_timers

ローカルのミツバチのタイマーを読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのミツバチです。 |

結果: [`layout:LiveBeeTimers`](types.md#livebeetimers). ミツバチの現在のカウンターとフラグです。

## live_bee_timers_edit

ミツバチのタイマーをその場で変更し、何か変わったかどうかを返します。蜜を与えると、蜜を持たずに過ごした時間がリセットされます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているバニラのミツバチです。 |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | ミツバチに対して一括で検証する変更です。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_explode_at

発生元のエンティティを指定せずに爆発を起こします。他のプラグインは爆発をキャンセルしたり、威力を変えたり、ブロックを破壊対象から外したりできます。中心のチャンクは読み込み済みである必要があります。爆発が起きれば、何にも当たらなくても true を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 中心位置。 |
| `power` | `f32` | 0 から 128 までの威力。TNT は 4 です。 |
| `fire` | `bool` | 火を残すかどうか。 |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | ブロックに与える影響。 |
| `damage` | `str` | ダメージタイプの ID。空なら爆発自身のもの。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_storage_slot_move

ある位置にあるほかのプラグインのストレージの、1 つのスロットまたはタンクだけにリソースを入れるか、そこから取り出します。Fabric の `SlottedStorage.getSlot` や、NeoForge と Forge のアイテムと液体のハンドラーと同じです。スロットは、`live_storage_read` が同じ面のビューを並べる順に 0 から数えます。それ以外は返す値も含めて `live_storage_move` と同じです。スロットごとに届かないストレージでは `unsupported`、存在しないスロットでは `0` を返します。`simulate` では、ストレージのプラグインが `storage_slot_move` に応答しない場合も `unsupported` です。その面にその種類のストレージがない場合も含まれ、それは `live_storage_read` でわかります。実際の移動に応答がなければ、移動が済んでいる可能性があるため `service_failed` を返します。先にシミュレートしてください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | 面。0 は下、1 は上、2 は北、3 は南、4 は西、5 は東、6 は指定なし。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | ストレージに入っているもの。 |
| `slot` | `u32` | スロットまたはタンク。この面について `live_storage_read` が並べる順に 0 から数えます。 |
| `variant` | `bytes` | リソースのバリアント。エネルギーでは空で、アイテムと液体ではランタイム ID（リトルエンディアンの `u32`）に、コンポーネントがあれば名前のないバイナリ NBT の compound が続きます。 |
| `amount` | `i64` | 移動する量の上限。アイテムの個数、液体の droplet 数、またはエネルギー単位。 |
| `take` | `bool` | 取り出すかどうか。そうでなければ入れます。 |
| `simulate` | `bool` | 移動するはずの量だけを返すかどうか。 |

結果: `i64`. 移動した量。`simulate` のときは移動するはずの量。アイテムの個数、液体の droplet 数、またはエネルギー単位。

## live_player_revoke

プレイヤーから進捗の達成基準を取り消します。プレイヤーがそれを満たしていたかどうかを返します。進捗で得たものはそのまま残ります。ID の形式が正しくない場合は `bad_argument`、進捗または達成基準が存在しない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `advancement` | `str` | 進捗の ID。 |
| `criterion` | `str` | 達成基準。空ならすべて。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_scoreboard_names

メインのスコアボードの名前をゲームの順序で一覧します。すべてのページを 1 回の呼び出しで読み取ってください。不明な種類は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `kind` | `u32` | 1 は目的、2 はチーム、3 はスコアボードがスコアを保持しているエントリー。 |
| `offset` | `u32` | 読み飛ばす名前の数。0 から始め、各ページの長さを足します。 |

結果: `bytes`. 無名の NBT 文字列リスト。最大 4,096 件、合計 1 MiB までです。終わりでは 0 バイトです。

## live_display_slot

表示スロットに目的を表示するか、スロットを空にします。スロットが変わった場合は true を返します。不明なスロットは `bad_argument`、目的がなければ `not_found`、置き換えられていれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `slot` | `str` | `list`、`sidebar`、`below_name`、または `sidebar.team.` にチームの色を付けたもの。`sidebar.team.red` などです。 |
| `objective` | `str` | 目的の名前。スロットを空にするには空文字列。 |
| `serial` | `i32` | `live_objective` が返したシリアル番号。名前が空なら 0。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_objective_remove

目的をスコアごと削除し、すべての表示スロットから外します。目的がなければ `not_found`、置き換えられていれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `objective` | `str` | 目的の名前。 |
| `serial` | `i32` | `live_objective` が返したシリアル番号。 |

成功時は 0 を返します。

## live_team_page

チームのメンバーを 1 ページ分読み取ります。`live_team_members` の上限を超えるチームにも使えます。チームがなければ `not_found`、シリアル番号が異なれば `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 空でない正確なチーム名。UTF-8 で 128 バイトを超えると `budget_exceeded` を返します。 |
| `serial` | `i32` | スナップショットに含まれる正のシリアル番号。サーバーの次回起動時には使えません。 |
| `offset` | `u32` | 読み飛ばす名前の数。0 から始め、各ページの長さを足します。 |

結果: `bytes`. 無名の NBT 文字列リスト。最大 4,096 件、合計 1 MiB までです。終わりでは 0 バイトです。

## live_entry_reset

メインのスコアボードからエントリーを、読み取り専用のものも含めてすべてのスコアごと削除します。スコアボードにそのエントリーがあった場合は true を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `holder` | `str` | スコアを持つエントリーの正確な名前。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_item_storage_read

持ち運べるタンクやバッテリーなど、ほかのプラグインのアイテムの中身です。Fabric の `ItemStorage.ITEM` などや、NeoForge と Forge のアイテムのケイパビリティが読むものと同じです。アイテムの定義に `storage: 1b` があり、そのプラグインのライブインスタンスが `item_storage_read` に応答します。応答と失敗は `live_storage_read` と同じです。バニラのアイテム、プラグイン自身のアイテム、その種類のストレージがないアイテムは `not_found`、ちょうど 1 個ではないスタックは `bad_argument` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | 1 個だけのスタック。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | ストレージに入っているもの。 |

結果: `bytes`. `live_storage_read` が返すのと同じ形のビュー。

## live_item_storage_move

ほかのプラグインのアイテムが、リソースを入れたり取り出したりするとどうなるかを返します。**この呼び出し自体は何も変更しません**。移動する量とその後のスタックを返すので、プラグインがそれを元のスタックと置き換えます。捨てれば何も起きなかったことになります。そのため `simulate` はありません。アイテムの定義に `storage: 1b` があり、そのプラグインのライブインスタンスが `item_storage_move` に応答します。失敗は `live_storage_move` と同じですが `conflict` にはならず、そのプラグインが何も返さなければ `not_found`、ちょうど 1 個ではないスタックは `bad_argument` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | 1 個だけのスタック。 |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | ストレージに入っているもの。 |
| `variant` | `bytes` | リソースのバリアント。エネルギーでは空で、アイテムと液体ではランタイム ID（リトルエンディアンの `u32`）に、コンポーネントがあれば名前のないバイナリ NBT の compound が続きます。 |
| `amount` | `i64` | 移動する量の上限。アイテムの個数、液体の droplet 数、またはエネルギー単位。 |
| `take` | `bool` | 取り出すかどうか。そうでなければ入れます。 |

結果: `bytes`. 量（リトルエンディアンの `i64`）と、その後のスタック。空なら何も続きません。

## live_mob_link

モブが結び付いているエンティティを読み取ります。相手がいないか、すでに消えている場合は `not_found`、そのような結び付きを持たないモブには `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているモブ。 |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | どの結び付きか。 |

結果: [`handle:entity`](README.md#handles). 相手のエンティティ。

## live_mob_link_set

モブが結び付くエンティティを変えます。カエルの舌の相手には、同じワールドにいる別のエンティティならどれでも指定できます。ラマは今のキャラバンを離れ、まだ誰もついていない別のラマの後ろにつきます。すでに誰かがついている場合や、変更されるラマをほかのプラグインが保護している場合は `conflict`、すでにこのラマの後ろにいるラマには `bad_argument` を返します。エヴォーカーの魔法には生きているヒツジ、ウィザーの頭には生きているモブかプレイヤーを指定します。読み取り専用の結び付きには `unsupported` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているモブ。 |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | どの結び付きか。 |
| `other` | [`handle:entity`](README.md#handles) | 相手のエンティティ。なしにするなら 0。 ヌルハンドルを指定できます。 |

成功時は 0 を返します。

## live_mob_spot

モブが覚えているブロックを読み取ります。覚えていなければ `not_found`、そもそも覚えることのないモブには `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているモブ。 |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | どのブロックか。 |

結果: [`layout:BlockPos`](types.md#blockpos). ブロックの位置。

## live_mob_spot_set

モブが覚えているブロックを変えます。アレイは、10 ブロック未満の距離にあるジュークボックスに合わせて踊り始めます。それ以外のブロックには `bad_argument`、AI が無効なアレイやパニック中のアレイには `conflict` を返します。ジュークボックスを消すと踊りをやめます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | ロード済みのチャンクにいる、生きているモブ。 |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | どのブロックか。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | モブのいるワールドのブロック。 |
| `present` | `bool` | true なら `pos` を使い、false なら消します。 |

成功時は 0 を返します。

## live_raids

ワールドの襲撃を読み取ります。今まさに自身のティックを処理中の襲撃は含まれません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | ワールド。 |

結果: [`layouts:LiveRaid`](types.md#liveraid). 襲撃。

## live_raid_heroes

襲撃で戦い、プレイヤーが勝てば英雄になる人を読み取ります。`live_raids` が返さない襲撃には `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 襲撃のあるワールド。 |
| `raid` | `i32` | 襲撃 ID。 |

結果: [`layouts:Uuid`](types.md#uuid). プレイヤー。

## live_raid_set

襲撃の予感のレベル、またはウェーブの数を変えます。`live_raids` が返さない襲撃には `not_found`、取りえない数には `bad_argument` を返します。終わった襲撃、ボーナスウェーブが来た後の 2 未満の予感のレベル、ほかのプラグインが中心を保護している場合は `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 襲撃のあるワールド。 |
| `raid` | `i32` | 襲撃 ID。 |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | どちらか。 |
| `value` | `i32` | 新しい値。 |

成功時は 0 を返します。

## live_player_mining

プレイヤーのワールドにあるブロックに対して、選択中のアイテムを試します。チャンクの読み込みが完了していない場合は `not_found` を返します。採掘は開始しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤーです。 |
| `x` | `i32` | ブロックの X 座標です。 |
| `y` | `i32` | ブロックの Y 座標です。 |
| `z` | `i32` | ブロックの Z 座標です。 |

結果: [`layout:MiningPreview`](types.md#miningpreview). 道具のルールと、プレイヤーの現在の属性と効果を反映した採掘速度です。

## live_station_preview

渡されたスタックを現在のレシピと照合します。メニューを開いたり、アイテムを変更したり、経験値を与えたり、プラグインを呼び出したりしません。一致するレシピがない場合は空のリストを返します。同じ防具装飾を 2 回施す場合など、レシピが一致しても完成品がないことがあります。リクエストと応答はそれぞれ 1 MiB まで、一致するレシピは 256 件までです。上限を超えると `budget_exceeded` を返し、リストの一部だけを返すことはありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 読み込み済みのワールド。 |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | レシピを試す作業ブロック。 |
| `inputs` | `bytes` | 調理または石切りでは Live 形式のスタックを 1 つ渡します。醸造では瓶、醸造材料の順に渡します。鍛冶では鍛冶型、ベース、追加素材の順に渡します。空にできるのは鍛冶型と追加素材だけです。各スタックの先頭にバイト長をリトルエンディアンの `u32` で付けます。 |

結果: `bytes`. 最初に一致件数があり、続いて一致したレシピごとに UTF-8 のレシピ ID、名前のない NBT 複合タグ、完成品の Live 形式のスタック（完成品がなければ空）が並びます。各フィールドの前にはそのバイト長が付きます。長さと件数はすべてリトルエンディアンの `u32` です。複合タグには `type`、宣言された `ingredient` または鍛冶の入力のうち存在する `template`、`base`、`addition`、そして `result` または `pattern` が入ります。醸造では鍛冶や調理の専用フィールドに代わり、`input`、`reagent`、`output` が入ります。調理の場合はさらにティック単位の `cookingtime` と浮動小数点数の `experience` が入ります。リストの後に続くフィールドは無視してください。

## live_entity_recovery

刺さっている飛び道具と連続ダメージに対する保護を直ちに読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 読み込み済みのプレイヤー、モブ、防具立てのいずれかです。 |

結果: [`layout:LivingRecovery`](types.md#livingrecovery). 現在の本数、タイマー、ダメージのしきい値です。

## live_entity_recovery_edit

攻撃を当てたり、毒を与えたり、飛び道具を出現させたりせず、回復状態を直ちに更新します。変更があれば true を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 読み込み済みのプレイヤー、モブ、防具立てのいずれかです。 |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | 変更するフィールドです。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_hook_state

live インスタンスで釣り針を読み取ります。それまでの live での変更も反映されます。乱数は引かず、ブロックも調べません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | ローカルの釣り針。もう存在しないものは `stale_handle`、別のリージョンが処理しているものは `out_of_region`、別のエンティティは `bad_argument` になります。 |

結果: [`layout:FishingHook`](types.md#fishinghook). 現在の釣り針。

## live_hook_timer_set

浮いている釣り針の進行中のカウントダウンを、プラグインが読み取ったときのままであれば変更します。すでにそのティック数なら false を返します。釣り針自身のティックはそこから続きます。乱数は引かず、進行の通知も出しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | まだそれで釣りができる釣り人の現在のキャスト。ロード済みのチャンクにある必要があります。なくなったキャストや、もうその釣り人のものではないキャストは `stale_handle`、別のリージョンが処理しているものは `out_of_region`、ロードされていないチャンクは `not_found`、別のエンティティは `bad_argument` になります。保護されている場合、釣竿がない場合、糸が最大の長さを超えている場合、釣り針がティックの途中の場合は `conflict` になります。 |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | 進行中のカウントダウン。`none` は `bad_argument` になります。 |
| `expected` | `i32` | 残りのティック数。別のカウントダウンが進んでいるか、残りが違う場合は `conflict` になります。 |
| `ticks` | `i32` | 残すティック数。`wait` は 1 以上、`approach` は 1 ～ 80、`bite` は 1 ～ `expected` です。 |

該当する場合は 1、そうでなければ 0 を返します。

## live_hook_restart

浮いている釣り針の進行中のカウントダウンを、接近や食いつきも含めて終わらせ、釣り針自身の乱数でキャストの範囲から新しい待ち時間を引きます。釣竿の `lure` が有効なら、その分を差し引きます。ゼロ以下になるとカウントダウンは進まず、釣り針が次に水中でティックを迎えたときに引き直します。食いつきを逃したという通知は出ません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 現在のキャスト。条件は `live_hook_timer_set` と同じです。 |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | 進行中のカウントダウン、または `none`。 |
| `expected` | `i32` | 残りのティック数。`none` では 0 です。変わっていた場合は `conflict` になります。 |

成功時は 0 を返します。

## live_hook_edit

糸が出ている間、キャストがその後の待ち時間と接近を引く範囲を選びます。何かを変える前に変更全体を確認します。何も変わらなければ false を返します。進行中のカウントダウンはそのまま続き、乱数は引きません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 現在のキャスト。条件は `live_hook_timer_set` と同じです。釣り針は飛んでいても、エンティティに引っかかっていてもかまいません。 |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | 変更する設定。範囲外の値は `bad_argument` になります。 |

該当する場合は 1、そうでなければ 0 を返します。
