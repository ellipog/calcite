---
title: コマンド
description: calcite_v1 のコマンドグループの関数。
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
| `spec` | `bytes` | NBT コンパウンド: リテラルの語 `path`（最初の語は、それ自体を `/` で始められます）、Brigadier パーサー付きの引数 `args`、最初の省略可能な引数のインデックス `optional_from`、ノード `permission`、そして `scope`（プレイヤー用なら `region`、コンソールでも使うなら `global`）。ほかに `replace`（バニラが持つ名前を引き継ぐ bool。`whole_world` が必要）と `namespace`（プラグイン ID の代わりに名前の前に付く、プラグインのデータフォルダーの小文字の名前）。 |

結果: [`handle:command`](README.md#handles). コマンド。

## command_reply

現在のコマンドの送信者に返信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server | なし | `core` | プロトコルバージョンに非依存 |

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
| 82 | 1.0 | global, server | `console` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `line` | `str` | 先頭の `/` を除いたコマンド。 |

成功時は 0 を返します。

## command_add

プラグインの読み込み後に、`command_register` と同じようにコマンドを登録します。プレイヤーには、遅くとも次のティックまでに送られるコマンドの一覧から使えるようになります。呼び出しが失敗した場合は登録されません。1 つのプラグインが持てるコマンドは 4096 個までです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.21 | global, server | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `spec` | `bytes` | `command_register` が受け取るのと同じコマンドの仕様。 |

結果: [`handle:command`](README.md#handles). コマンド。

## command_remove

プラグインが登録したコマンドを取り消します。持っていないコマンドなら `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.21 | global, server | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | コマンド。 |

成功時は 0 を返します。

## player_run_command

プレイヤーとして、そのプレイヤーの権限で、バリアでコマンドを実行します。本人が入力したのと同じですが、`command_preprocess` は発生しません。`/msg` のようにメッセージに署名するコマンドは、署名を必須とするサーバーでは実行されません。プレイヤーは、求めた時点で `player_set_permissions` とオペレーターのリストが与えていたものを持ちます。同じ呼び出しで取り消した場合も同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.21 | region, global, server | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `line` | `str` | コマンド。先頭の `/` は含みません。 |

成功時は 0 を返します。

## command_names

サーバー自身のものとプラグインのもの、すべてのコマンドの名前。プラグインのコマンドは、`shop:balance` のように名前空間を付けた形でも含まれます。この呼び出しで追加したコマンドも含まれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.21 | region, global, net, server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 文字列の NBT リスト。`/` は付きません。

## argument_look

コマンドの引数を 1 つだけ調べます。コマンドを自分で読み取るプラグイン用です。`read` は、テキストのある位置から Minecraft の読み取りがどこまで進み、何と解釈するか、または何がどこで間違っているかを返します。`suggest` はそこで Minecraft が出す補完、`find` は尋ねる側から見てどのエンティティ、プロフィール、場所を指すか、`test` は述語がブロックやアイテムに当てはまるかを返します。何も変更しません。セレクターを使えるかどうかは、`by` の `selectors` で呼び出し側が決めます。サーバーは権限を確認しません。尋ね方と返る内容はコマンドのガイドにあります。存在しない質問や型には `bad_argument`、もういないエンティティやないワールドには `stale_handle`、UTF-16 で 32,767 単位を超えるテキストや 65,536 を超えるエンティティを選ぶセレクターには `budget_exceeded`、サーバーが処理の途中で周りを見られないときは `wrong_phase` を返します。`game_profile` の `find` は Mojang の応答を待つことがあるため、ネイティブプラグインは `unsupported` を受け取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.21 | server | `whole_world` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `ask` | `bytes` | 調べる内容。NBT compound。 |

結果: `bytes`. 調べた結果。NBT compound。
