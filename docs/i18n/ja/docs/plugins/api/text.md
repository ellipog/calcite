---
title: テキスト
description: 色、スタイル、クリック操作を含むマークアップを Minecraft のテキストに変換し、テキストから文字だけを取り出します。
---

# テキスト

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

テキストコンポーネントは、プロトコルと同じ NBT 形式で ABI を通じて受け渡しされます。

## text_parse

MiniMessage 形式のマークアップを、色、スタイル、クリックやホバーのアクション、翻訳キーを含むテキストコンポーネントに変換します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `markup` | `str` | `<green>Home <white>set` などのマークアップ。 |

結果: `bytes`. NBT 形式のテキストコンポーネント。

## text_plain

テキストコンポーネントのプレーンテキストを取得します。翻訳可能な部分は英語になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `bytes` | NBT 形式のテキストコンポーネント。 |

結果: `str`. プレーンテキスト。
