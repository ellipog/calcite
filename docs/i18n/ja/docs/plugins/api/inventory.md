---
title: インベントリとアイテム
description: calcite_v1 のインベントリグループの関数。
---

# インベントリとアイテム

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ハンドルで扱うインベントリ、仮想コンテナー、NBT 形式のアイテムスタック。

## inventory_size

インベントリのスロット数を取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |

件数を返します。 スロット数。

## inventory_get

スロット内のアイテムスタック。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | インベントリ。 |
| `slot` | `u32` | スロット。 |

結果: `bytes`. NBT 形式のアイテムスタック。空スロットなら空です。

## inventory_set

スロットにアイテムスタックを入れます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | プロトコルバージョンに非依存 |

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

ブロックに結び付かないチェスト、金床、ホッパーの画面を開くようキューに登録します。クリックはアイテムを移動せず、`inventory_click` を発行します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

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
| 72 | 1.0 | region, global, worldgen, net, storage | なし | `core` | プロトコルバージョンに非依存 |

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
| 73 | 1.0 | region, global, worldgen, net, storage | なし | `core` | プロトコルバージョンに非依存 |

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
| 218 | 1.4 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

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
| 219 | 1.4 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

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
| 220 | 1.4 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンでメニューを表示中のプレイヤー。 |
| `view` | `i64` | `inventory_track_virtual` が返したビュー番号。 |

成功時は 0 を返します。
