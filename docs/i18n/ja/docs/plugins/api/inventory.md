---
title: インベントリとアイテム
description: インベントリを読み取って変更し、アイテムを作成し、ブロックに結び付かないメニューを開きます。
---

# インベントリとアイテム

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ハンドルで扱うインベントリ、仮想コンテナー、NBT 形式のアイテムスタック。

## inventory_size

インベントリのスロット数を取得します。プラグインが API 1.174 以降を宣言している場合、追跡中のメニューの編集で書き込みが一度失敗すると、その編集には `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |

件数を返します。 スロット数。

## inventory_get

スロット内のアイテムスタック。プラグインが API 1.174 以降を宣言している場合、追跡中のメニューの編集で書き込みが一度失敗すると、その編集には `conflict` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |
| `slot` | `u32` | スロット。 |

結果: `bytes`. NBT 形式のアイテムスタック。空スロットなら空です。

## inventory_set

スロットにアイテムスタックを入れます。`inventory_click` のものなど、読み取り専用のスナップショットには `denied`、同じ呼び出し内で `player_drop_slot`、`player_drop_stack`、`player_grant_items` または `player_item_transaction` を使った後のプレイヤーのインベントリには `conflict` を返します。`item_damage`、`item_mend`、`projectile_prepare`、`projectile_launch`、`projectile_fired`、`player_advancement_awarded` でも、対象プレイヤーのインベントリには `conflict` を返します。そこから呼び出したサービスやカスタムイベントも同様です。`follows = "paper"` のあるプラグインが動いている間は、`item_damage` と `item_mend` でも書き込めます。ただし、プレイヤーが飲食を終えるところでは書き込めません。その場合、アイテムが消耗または修理される前にスタックがスロットに入り、そのアイテム自身のスロットに入れたスタックはそのまま変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |
| `slot` | `u32` | スロット。 |
| `item` | `bytes` | NBT 形式のアイテムスタック。空を渡すとスロットを空にします。 |

成功時は 0 を返します。

## inventory_open_virtual

ブロックに結び付かないチェスト、金床、ホッパーの画面を開くようキューに登録します。クリックはアイテムを移動せず、`inventory_click` を発行します。ほかの種類のメニューには `unsupported`、`container_open` または `container_close` ハンドラー内では `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | メニューの種類。 |
| `title` | `bytes` | NBT テキストコンポーネントで表したタイトル。 |

結果: [`handle:inventory`](README.md#handles). 現在の呼び出し中に書き込めるコンテナーのインベントリ。

## item_make

アイテムスタックを作成し、データコンポーネントを対応するコーデックで検証します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | アイテム。 |
| `count` | `i32` | スタック内の個数。 |
| `components` | `bytes` | データコンポーネントの変更を含む NBT コンパウンド。空でもかまいません。 |

結果: `bytes`. NBT 形式のアイテムスタック。

## item_component

アイテムスタックのデータコンポーネントを取得します。スタックが上書きしていなければアイテムの既定値を使います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 形式のアイテムスタック。 |
| `component` | [`handle:registry_entry`](README.md#handles) | データコンポーネントの型。 |

結果: `bytes`. NBT 形式のコンポーネント値。スタックにそのコンポーネントがなければ空です。

## inventory_track_virtual

仮想メニューを開く呼び出しの中で、開く前に一度だけ追跡を開始します。`virtual_menu` の通知は所有者だけに届きます。ビューを編集したり閉じたりする前に `opened` を待ってください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | `inventory_open_virtual` が返したインベントリ。 |
| `key` | `i64` | プラグインが指定する 0 以上の番号。 |

結果: `i64`. このプレイヤーの正のビュー番号。サーバーを再起動すると無効になります。

## inventory_edit_virtual

自分のプラグインが開いたメニューの表示用スロットのコピーを編集します。呼び出しが成功し、同じビューがまだ開いていれば、変更がまとめて反映されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンでメニューを表示中のプレイヤー。 |
| `view` | `i64` | `inventory_track_virtual` が返したビュー番号。 |

結果: [`handle:inventory`](README.md#handles). この呼び出しの間だけ有効な編集可能なコピーです。`inventory_set` による書き込みには `world_write` が必要です。

## inventory_close_virtual

自分のプラグインが開いたメニューの終了を予約します。呼び出しが成功し、同じビューがまだ開いている場合にのみ閉じます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンでメニューを表示中のプレイヤー。 |
| `view` | `i64` | `inventory_track_virtual` が返したビュー番号。 |

成功時は 0 を返します。

## inventory_set_virtual_title

追跡中の仮想チェストの編集に新しいタイトルを設定します。画面を閉じずにタイトルとスロットを同時に反映します。書き込みに失敗すると編集全体が破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | この呼び出しで `inventory_edit_virtual` が返した編集用のインベントリ。 |
| `title` | `bytes` | NBT テキストコンポーネントで表したタイトル。 |

成功時は 0 を返します。

## player_grant_sequence

リージョンコマンドの送信者について、このプラグインが最後に確定した付与番号を読みます。予約だけでは確定しないため、後続のコマンドで確認します。番号は現在のセッションとサーバープロセス内でのみ有効です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このコマンドを送信したプレイヤー。 |

結果: `i64`. 最初の付与前はゼロ、その後は最後に確定した番号。

## player_grant_items

送信者のホットバーとインベントリの計36スロットに、全量を一括で追加する予約を行います。空き不足はクリエイティブでも denied、重複、欠番、スロット変更との競合は conflict です。ドロップや装備の変更はありません。コマンドが成功し、他の変更の適用後もセッション、位置、選択スロット、所持品が同じ場合のみ確定します。失敗の応答で破棄されます。後で player_grant_sequence を確認します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このコマンドを送信したプレイヤー。 |
| `sequence` | `i64` | 1から始まる次の番号。同じセッションで再試行するときは同じ番号を使用します。 |
| `items` | `bytes` | 有効なアイテムスタック1〜36個の無名NBTリスト。上限は262144バイトで、各スタックは個別の上限以内にします。 |

成功時は 0 を返します。

## player_item_lore

このプラグインによるアイテム説明文をプレイヤーの所持品と開いているコンテナに置き換えます。custom_data 内の calcite:lore の値、または未設定時は登録済みアイテム ID で照合し、呼び出し元プラグイン自身の名前空間のキーのみ受け付けます。保存内容は変えず、クリエイティブでは元の説明を表示します。再読み込みや切断で解除されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `rows` | `bytes` | NBT 複合タグ。最大 32 ID、各 16 行、1 行は UTF-8 で 256 バイト、全体は 8192 バイトまで。空のリストで非表示、ゼロバイトで全解除。 |

成功時は 0 を返します。

## inventory_set_virtual_interactive

メニューを開く呼び出しの中で、追跡中の仮想メニューのアイテムをプレイヤーが動かせるようにします。`put` と `take` にはスロットごとに 1 ビットがあり、最下位がスロット 0 です。スロットごとに、入れられる、取り出せる、その両方、またはボタンとしてロックされたままのいずれかになり、チェストが受け付けるどのクリックにも当てはまります。ビットが 1 つもなければ、この呼び出しをしないときと同じボタンのメニューです。クリックの前には引き続き `inventory_click` が届き、キャンセルできます。アイテムが動いた後、`virtual_menu` が `click` を送り、何も動かさなかったクリックでも送ります。閉じたときは、スロットにあったものとともに `closed` を送ります。それらのアイテムはプラグインのものなので、クリックのたびに保存してください。メニューを閉じて戻るのはカーソルが持っているものだけです。追跡していないメニューは `conflict`、金床は `unsupported`、最後のスロットより先のビットは `bad_argument`、ほかのプラグインのメニューやすでに開いているメニューは `denied` になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | `inventory_open_virtual` が返したインベントリ。 |
| `put` | `u64` | プレイヤーがアイテムを入れられるスロット。 |
| `take` | `u64` | プレイヤーがアイテムを取り出せるスロット。 |

成功時は 0 を返します。

## crafting_transfer

プレイ中のカスタムペイロードハンドラーから呼び出し、開いている作業台へのアイテム移動を予約します。9 個の入力枠とメインインベントリの 36 枠だけを使い、完全な配置ができる場合だけ両方を更新して結果を再計算します。プラグインの応答チャンネルを指定すると、応答の末尾に成功なら 1、失敗なら 0 を付けます。先に `recipe_book_place` が届き、それをキャンセルすると転送は拒否されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `moves` | `bytes` | 1〜45 組の 3 バイト。移動元 (1〜45)、入力枠 (1〜9)、1 組あたりの正の個数。 |
| `use_max` | `bool` | 配置できる完全な組を最大数まで配置します。 |
| `reply` | `str` | 任意のプレイ用応答チャンネル。 |
| `reply_prefix` | `bytes` | 結果の前に付ける最大 128 バイト。応答チャンネルがなければ空。 |

成功時は 0 を返します。

## player_item_sequence

このプラグインでプレイヤーの最後に確定したアイテム取引の番号を読みます。後の呼び出しで確認してください。番号はインベントリと一緒に保存されます。記録が壊れていると bad_layout、すでに 1024 個のプラグイン ID が記録されている場合は新しい ID に budget_exceeded を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | この呼び出しからインベントリにアクセスできるプレイヤー。 |

結果: `i64`. 最初の取引の前はゼロ、それ以降は最後に確定した番号です。

## player_item_transaction

送信者のリージョンコマンド、または player_use_item で最初に handled を true にしたハンドラーで、置換と報酬をまとめて予約します。それ以外の呼び出しは wrong_phase です。使用したスロットが指定されていない場合や内容が変わらない場合、不正なリクエストの場合は bad_argument を返します。空き不足の場合だけ denied を返します。古いスタック、番号の不一致、スロットの重複、after_use など競合する書き込みは conflict です。NBT の形式や取引記録が壊れていると bad_layout、記録数や効果の上限を超えると budget_exceeded です。予約後もコマンドの失敗、使用のキャンセル、他のインベントリ書き込みで通知なく破棄されることがあります。後で player_item_sequence を確認してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | コマンドの送信者、またはアイテムを使うプレイヤー。 |
| `sequence` | `i64` | 1 から始まる次の番号です。再試行には同じ番号を使います。 |
| `request` | `bytes` | before と after の両方を含めて最大 262144 バイトの無名の NBT コンパウンドです。changes リストには 1～41 個の異なるスロットを指定します。各行に Int の slot が必要で、before と after のスタックは省略できます。省略したスタックは空を表します。任意の give リストは置換後に 1～36 スタックを追加します。コマンドは give だけでも送れます。 |

成功時は 0 を返します。

## item_crafting_remainder

材料を 1 個使うと通常クラフト欄に残るアイテムを返します。残るのは 1 個で、コンポーネントは既定のままです。 何も残らない場合や残るアイテムが利用できない場合は `not_found`、エントリが無効、廃止済み、または別のレジストリに属する場合は `bad_handle`、ロード中やアイテムレジストリの準備が整う前は `wrong_phase`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | 材料のアイテムレジストリエントリ。 |

結果: [`handle:registry_entry`](README.md#handles). 残るアイテムのレジストリエントリ。

## item_potion

スタックのポーションの内容、適用前の基本効果と表示色を読み取ります。効果は付与しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 形式のスタック。 |

結果: `bytes`. 保存された `contents`、リスト `base_effects`、32 ビット整数 `color` を含む NBT コンパウンド。各効果には `id` があります。`duration`（ティック単位、-1 は無期限）と `amplifier` がなければ 0、`ambient` がなければ false、`show_particles` がなければ true、`show_icon` がなければ `show_particles` と同じです。`amplifier` は符号なしとして読む 1 バイトで、0 から 255 です。コンポーネントがない場合やスタックが空の場合は 0 バイトです。

## trade_price

取引画面と同じ規則で最初の支払い個数を計算します。取引、在庫、プレイヤーは変更しません。読み込み中やアイテムレジストリの準備前は `wrong_phase`、取引や顧客の指定が不正な場合は `bad_argument` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `offer` | `bytes` | 取引プロバイダーの無名 NBT リスト。取引は 1 件のみで、上限は 1 MiB です。 |
| `villager` | `bool` | 村人が顧客に提示する特別価格を計算し直します。false の場合は保存値を使います。 |
| `reputation` | `i32` | この村人からの評判。保存価格を使う場合は 0 です。 |
| `hero` | `i32` | 村の英雄の増幅度は 0 から 255、効果がなければ -1 です。保存価格の場合は -1 を指定します。 |

結果: `i32`. 最初の支払い個数。1 からスタック上限までです。

## enchantment_conflicts

同じエンチャントか、一方が他方を排除するかを調べます。ロード中は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | 1 つ目のエンチャント。 |
| `second` | [`handle:registry_entry`](README.md#handles) | 2 つ目のエンチャント。 |

該当する場合は 1、そうでなければ 0 を返します。

## enchantment_supports

現在のルールでこの種類のアイテムに付与できるかを調べます。ロード中は `wrong_phase` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | 調べるエンチャント。 |
| `item` | [`handle:registry_entry`](README.md#handles) | アイテムの種類。 |
| `primary` | `bool` | レベルに応じた抽選で優先対象になるアイテムであることも求めます。 |

該当する場合は 1、そうでなければ 0 を返します。

## item_enchantment_preview

エンチャントを抽選します。結果は適用せず、プレイヤーのシードも使いません。既存のレベルは無視します。ロード中は `wrong_phase`、タグが存在しない場合は `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | `enchantable` の変更を含む、空でないアイテムスタックの NBT。 |
| `cost` | `i32` | ランダムな調整を加える前のコスト。1 ～ 238609311 レベルです。 |
| `seed` | `i64` | 新しい従来方式の乱数生成器に渡すシード。 |
| `tag` | `str` | `#` を除いたエンチャントタグ。空文字列ならすべてのエンチャントが対象です。 |

結果: `bytes`. 選択順に並んだ NBT リスト。各コンパウンドには文字列の `id` と Int 型の `level` が入ります。該当するものがなければリストは空です。

## item_defaults

スタックによる上書きや削除を適用する前の、アイテムの種類ごとに登録された既定値。エラー `wrong_phase` は、プラグインの再ロード時も含め、`on_load` 内で呼び出すと返されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | アイテムの種類。 |

結果: `bytes`. 完全なコンポーネント ID をキーとするバイナリ NBT の複合タグ。

## player_drop_slot

コマンドの送信者のインベントリからアイテムを投げる操作を一度だけ予約します。空のスロットには `not_found` を返します。同じ呼び出しで二度目の予約、アイテムの付与、アイテム取引、または送信者のインベントリへの書き込みを行うと、順序にかかわらず `conflict` を返します。コマンドの送信者以外のプレイヤーと紐付いたアイテムには `denied`、コマンドが別のドロップやインベントリの変更の途中で実行されている場合は `wrong_phase`、退出中のプレイヤーには `stale_handle`、呼び出しには大きすぎるスタックには `budget_exceeded` を返します。コマンドが成功しても、`item_drop` と `entity_spawn` の両方で許可されるまでアイテムは投げられません。呼び出しの後に送信者が移動したり、ワールド、ゲームモード、選択中のスロットを変えたり、メニューを開閉したりすると、コマンド自身による変更でも `changed` として拒否されます。`player_drop_result` を参照してください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このコマンドを実行しているプレイヤー。 |
| `request` | `i64` | 結果と照合するためにプラグインが選ぶ正の数。同じ番号を再利用しても、再びアイテムを投げることは防げません。 |
| `slot` | `u32` | 防具とオフハンドを含む、0 から 40 までのインベントリのスロット番号。 |
| `amount` | `i32` | 取り出す個数。一つ以上を指定してください。スロットにある個数が上限です。投げるアイテムを編集しても、取り出す個数は変わりません。 |
| `scatter` | `bool` | true ならランダムな方向に、false ならプレイヤーが見ている方向にアイテムを投げます。 |

成功時は 0 を返します。

## player_drop_stack

コマンドの送信者が新しいスタックを投げる操作を予約します。インベントリからは取り出しません。回数制限は `player_drop_slot` と共通で、同じチェックを受けます。呼び出しが成功しても、リクエストがキューに入っただけです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このコマンドを実行しているプレイヤー。 |
| `request` | `i64` | 結果と照合するためにプラグインが選ぶ正の数。同じ番号を再利用しても、再びアイテムを投げることは防げません。 |
| `stack` | `bytes` | 名前のないアイテムの複合タグ一つ。最大 262144 バイト。個数はそのアイテムのスタック上限以内に収めてください。 |
| `scatter` | `bool` | true ならランダムな方向に、false ならプレイヤーが見ている方向にアイテムを投げます。 |

成功時は 0 を返します。

## item_compost_chance

スタック内のアイテムひとつがコンポスターに層を加える確率。範囲は 0 から 1 です。スタックの `compostable` コンポーネントと、読み込まれているデータパックに従います。7 層以上のコンポスターは何も受け取らないため、確率は 0 です。空のスタックやコンポスターが受け取らないアイテムでは `not_found`、データパックが確率をコンポスターのブロック状態以外にも依存させている場合は `unsupported`、スタックや状態が無効な場合は `bad_argument`、ロード中は `wrong_phase` を返します。NBT の形式が不正な場合や末尾に余分なバイトがある場合は `bad_layout` を返します。コンポスターの状態だけが有効です。算術演算やプロバイダーの処理が 256 ステップを超えるルールでも `unsupported` を返します。名前付きの述語、範囲や試行回数がそれ自体抽選で決まる `uniform` や `binomial`、`p` が単純な数値でない `binomial` も同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 形式のアイテムスタック。 |
| `state` | `u32` | コンポスターのブロック状態。バニラでは、空のコンポスターには必ず最初の層ができます。 |

結果: `f64`. 確率。コンポスターが受け取っても層が増えないアイテムも 0 です。

## item_parse

コマンドと同じ書き方のアイテムを読み取ります。例: `minecraft:stick[max_stack_size=5]`。その後ろは読みません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `str` | テキスト。 |

結果: `bytes`. NBT compound。1 個のスタックの `item` と、テキストのうち何 UTF-16 単位を占めるかの `read`。読めない場合は、コマンドと同じ英語の説明の `error`。

## menu_info

プレイヤーが開いているメニュー。この呼び出しで変えた分も含みます。自分のインベントリも番号0のメニューです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

結果: `bytes`. NBTコンパウンド: 開くたびに変わる`number`、パケットが使うコンテナーIDの`id`（自分のものは0）、プレイヤーのメニューが最後に使ったIDの`last_id`（1から100までで、次のメニューはその次）、メニュータイプのIDの`menu`（自分のものは`inventory`、動物のものは`mount`）、自分のスロットより上の数の`size`、全スロット数の`slots`、`title`。あるものだけ: プラグイン自身の`container`、ブロックの`world`と`pos`、`entity`、ブロックまたはエンティティタイプのIDの`of`、金床に入力された`name`、商人が売るものの`offers`。`keeps` は、閉じるときに中身がプレイヤーに戻らずメニューに残る場合に 1。

## inventory_find

インベントリを持つものすべてのインベントリ。入れたものは呼び出しが終わると反映されます。なければ`not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `holder` | `bytes` | 次のどれか1つのハンドルを持つNBTコンパウンド: `player`、プレイヤーの`ender_chest`、プレイヤーの`menu`（開いているものの全スロットと最後にカーソル）、同じスロットで、置いたものから作業台が何も作らない`quiet_menu`、`entity`、エンティティの`equipment`（利き手から鞍までの8スロット）、同じスロットで装備しても音が鳴らない`quiet_equipment`。または、だれかが開いているこのプラグイン自身のものの番号の`container`、または位置の`block`とその`world`。 |

結果: [`handle:inventory`](README.md#handles). この呼び出しの間使えるインベントリ。

## inventory_read

インベントリの全スロットを一度に読みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |

結果: `bytes`. スロットごとにアイテムスタックを持つNBTリスト。空のスロットは空のコンパウンドです。

## menu_open

呼び出しが終わるとプレイヤーにメニューを開きます。`container_open`のハンドラーがキャンセルした場合は開きません。クリックするとほかのメニューと同じようにアイテムが動きます。同じコンテナを開いたプレイヤーはそれを共有し、最後の1人が閉じるとなくなります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `menu` | `str` | メニュータイプのID。空ならブロックまたはエンティティに合わせます。 |
| `title` | `bytes` | NBTテキストコンポーネントのタイトル。空なら元のタイトルです。 |
| `over` | `bytes` | 表示するもの。`inventory_find`と同じ`player`、`ender_chest`、`entity`、`block`、`container`で、新しいものにはプラグインが好きな番号を付けます。金床のようにそれだけで動くメニューなら空にします。プレイヤーのワールドの位置の`station`なら、そのブロックで同じメニューを開き、`stay`が1でなければ離れると閉じます。`keep`が1なら、そのメニュー自身のスロットにあるものはプラグインのもののままで、閉じてもプレイヤーには戻りません。1から100までの`id`は、次の番号の代わりに使うコンテナーIDです。`menu_set_offers`が受け取るのと同じリストの`offers`なら、それを売る商人のメニューです。 |
| `items` | `bytes` | 新しいコンテナ、またはそれだけで動くメニューに最初から入っているもの。`inventory_read`が返す形です。空なら何も入りません。 |

結果: `i64`. メニューの番号。開いたあと`menu_info`が返すものです。

## menu_close

呼び出しが終わると、プレイヤーが開いているメニューを閉じます。何も開いていなければ、画面に出ている自分のインベントリを閉じます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

成功時は 0 を返します。

## menu_set_title

プレイヤーが開いているメニューのタイトルを変えて、もう一度送ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `title` | `bytes` | NBTテキストコンポーネントのタイトル。 |

成功時は 0 を返します。

## menu_refresh

インベントリと開いているメニューの中身をすべて、もう一度プレイヤーに送ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

成功時は 0 を返します。

## menu_property

かまどの矢印の進み具合など、アイテムのほかにメニューが表示する数値の1つ。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `property` | `i32` | プロトコルと同じ位置。金床にはさらに3つあります。1は修理で使うアイテムの数、2は高すぎるとされる最小のコスト、3はエンチャントが最大レベルを超えられるかどうかです。 |

結果: `i32`. 数値。メニューのその位置に何もなければ0。

## menu_set_property

その数値の1つを変えます。金床のコスト、書見台のページ、ビーコンの効果、クラフターのスロットのように、メニューが保持するものは実際に使われます。ほかはプレイヤーに見えるだけで、サーバーが次に自分の値を送るまで続きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `property` | `i32` | `menu_property`と同じ位置。 |
| `value` | `i32` | 数値。 |

成功時は 0 を返します。

## container_revision

このプラグインのコンテナが変わったかを、中身を読まずに調べます。だれも開いていなければ`not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `container` | `i64` | その番号。 |

結果: `i64`. 変わるたびに大きくなる数。

## item_upgrade

古いバージョンのMinecraftが保存したアイテムスタックを、このバージョンの形にします。読めないものは`bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | `bytes` | そのバージョンの形のNBTのアイテムスタック。 |
| `version` | `i32` | そのバージョンのデータバージョン。1.20.4なら3700。 |

結果: `bytes`. NBTのアイテムスタック。

## menu_set_offers

プラグインが`offers`で開いた商人のメニューで売るものを変えます。ほかのメニューでは`unsupported`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `offers` | `bytes` | 取引のNBTリスト。それぞれ村人のものが保存される形です。 |
| `show` | `bool` | プレイヤーにすぐ見せるかどうか。支払いはどちらの場合もこれと照合されます。 |

成功時は 0 を返します。

## item_to_packet

クライアントへのパケットの中での形にしたアイテムスタック。プラグインが自分で書くパケットのためのものです。個数、それが0でなければアイテムの番号とそのほかに持つものが続きます。読めないものは`bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `item` | `bytes` | NBTのアイテムスタック。何もなければ0バイト。 |

結果: `bytes`. パケットの中でのバイト列。

## item_from_packet

クライアントへのパケットのある位置にあるアイテムスタック。そこになければ`bad_argument`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `data` | `bytes` | アイテムスタックから先のパケットのバイト列。後ろに続きがあってもかまいません。 |

結果: `bytes`. NBTのコンパウンド。`item`はNBTのアイテムスタックで、何もなければ省かれます。`size`はそれが使ったバイト数。

## menu_leave

呼び出しが終わると、プレイヤーが開いているメニューをクライアントに知らせずに閉じます。クライアントは、代わりに別のメニューが開くまで、または`menu_close`まで、そのメニューを表示し続けます。マウスポインターの位置も変わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |

成功時は 0 を返します。
