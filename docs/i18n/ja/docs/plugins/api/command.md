---
title: コマンド
description: 引数付きのコマンドを追加し、入力した相手に返信し、コンソールコマンドを実行します。
---

# コマンド

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ロード時の Brigadier コマンドツリー登録、送信者への返信、コンソールコマンドの実行。

## command_register

コマンドツリーを登録します。ホストは権限で絞り込んだツリーをバニラのツリーに組み込んでクライアントに送るため、引数補完と検証はバニラのコマンドと同じように動きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, ロード時のみ | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `spec` | `bytes` | NBT コンパウンド: リテラルの語 `path`（最初の語は、それ自体を `/` で始められます）、Brigadier パーサー付きの引数 `args`、最初の省略可能な引数のインデックス `optional_from`、ノード `permission`、そして `scope`（プレイヤー用なら `region`、コンソールでも使うなら `global`、両方で使えてプラグインの live インスタンスが実行するなら `live`）。ほかに `replace`（バニラが持つ名前を引き継ぐ bool。`whole_world` が必要）。 任意で `help`、つまり `/help` に表示するプレーンテキストも指定できます。最大 8 行、UTF-8 で 2048 バイトまでです。C0 と C1 の制御文字のうち、使えるのは改行文字 LF だけです。タブ、DEL、色コードの先頭に使うセクション記号（`U+00A7`）は使えません。ビルド時に `@command` が、コマンドの登録時にホストがヘルプの内容を検査します。 |

結果: [`handle:command`](README.md#handles). コマンド。

## command_reply

現在のコマンドの送信者に返信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `bytes` | 返信内容を表す NBT テキストコンポーネント。 |
| `failure` | `bool` | バニラのエラーと同様に、失敗として赤色で表示します。 |

成功時は 0 を返します。

## command_run_console

バリアでコンソールとしてコマンドを実行します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `line` | `str` | 先頭の `/` を除いたコマンド。 |

成功時は 0 を返します。
