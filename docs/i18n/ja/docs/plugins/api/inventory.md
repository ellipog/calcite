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

呼び出しが戻ったときに、ブロックと結び付かないコンテナー画面を開き、プレイヤーが開いていた画面を閉じます。スロットは空の状態で始まり、プラグインのものです。開いている間は、どの呼び出しからでも `inventory_get`、`inventory_set`、`inventory_size` で扱えます。クリックはこのハンドル付きで `inventory_click` に届き、キャンセルされなければチェストと同じようにアイテムが動きます。閉じるときに `container_close` が発火します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | このリージョンのプレイヤー。 |
| `menu` | [`handle:registry_entry`](README.md#handles) | メニューの種類：`minecraft:generic_9x1` から `minecraft:generic_9x6`、`minecraft:generic_3x3`、`minecraft:hopper`。 |
| `title` | `bytes` | NBT テキストコンポーネントで表したタイトル。 |

結果: [`handle:inventory`](README.md#handles). メニューのインベントリ。閉じるまで有効です。

## item_make

アイテムスタックを作成し、データコンポーネントを対応するコーデックで検証します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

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
| 73 | 1.0 | region, global, worldgen, net | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `stack` | `bytes` | NBT 形式のアイテムスタック。 |
| `component` | [`handle:registry_entry`](README.md#handles) | データコンポーネントの型。 |

結果: `bytes`. NBT 形式のコンポーネント値。スタックにそのコンポーネントがなければ空です。

## inventory_close

`inventory_open_virtual` で開いたメニューを、呼び出しが戻ったときに、プレイヤーが閉じたのと同じように閉じます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region | `virtual` | `virtual` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_inventory_close(uint64_t ctx, uint64_t inventory);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | メニューのインベントリ。 |

成功時は 0 を返します。
