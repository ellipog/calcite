---
title: データフォルダー内のデータベース
description: プラグインのデータフォルダー内の SQLite データベースを開き、中身を読み取ったり変更したりします。
---

# データフォルダー内のデータベース

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインのデータフォルダーにある SQLite データベース。SQLite 自身のインターフェースと同じく、1 回の呼び出しで 1 つの操作をします。Java から変換したプラグインのように、独自のデータベースドライバーを持つコードのためのものです。`async_sql` のほうが簡単で、ティックを待たせません。SQL はフォルダーの外のファイルに届きません。`database_run` に単独で渡した `ATTACH` はフォルダー内のパスを受け付け、それ以外の `ATTACH` と `VACUUM INTO` が受け付けるのはメモリー内のデータベースだけです。どの呼び出しも応答を返し、応答はリトルエンディアンの 33 バイトで始まります。SQLite の結果コード (`i32`)、フラグ (`u8`。1 はトランザクションが開いていること、2 は、SQLite ならロックを待つところで呼び出しが失敗したこと。そのロックはプラグインの別の接続が持っている場合があります。4 は呼び出しがティックの外で続いていること)、`changes()`、`total_changes()`、最後に挿入した行の ID (各 `i64`)、エラーについての SQLite の文の長さ (`u32`) です。その文は応答の末尾にあります。SQLite のエラーもこの応答で返ります。失敗した呼び出しは、存在しないデータベースや文なら `bad_handle`、フォルダーの外のパスなら `denied`、データフォルダーの上限を超えると `budget_exceeded` を返します。これらの呼び出しにかかった時間は、プラグインの予算に含まれません。

## database_open

データベースを開くか、新しく作成します。置き場所のフォルダーは先に必要です。1 つのプラグインが開けるのは 64 個までで、プラグインと一緒に閉じます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。メモリー内のデータベースなら空にします。 |
| `flags` | `u32` | SQLite のフラグ。1 は読み取りのみ、2 は読み書き、4 は 2 と合わせてファイルがなければ作成します。0 は 6 と同じです。 |

結果: `bytes`. ほかの呼び出しで使うデータベースの番号 (`u32`) を含む応答。

## database_close

データベースを閉じ、その文を破棄します。開いたままのトランザクションはロールバックします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `database` | `u32` | データベース。 |

結果: `bytes`. 応答。

## database_run

テキスト内のすべての文を実行します。行は返しません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `database` | `u32` | データベース。 |
| `sql` | `bytes` | UTF-8 の文。 |
| `later` | `bool` | ディスクを待つコミットのように時間がかかるとき、ティックの外で続けてよいかどうか。その場合の応答にはフラグ 4 と `database_result` に渡す番号 (`u32`) があり、このデータベースへのほかの呼び出しは終わるまで待ちます。ネイティブプラグインの呼び出しがティックの外で続くことはありません。 |

結果: `bytes`. テキストのうち処理が済んだバイト数 (`u32`) を含む応答。失敗した文があれば、その文の手前までです。

## database_prepare

テキスト内の最初の文をコンパイルします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `database` | `u32` | データベース。 |
| `sql` | `bytes` | UTF-8 の文。 |

結果: `bytes`. 文の番号 (`u32`。テキストに文がなければ 0)、パラメーターの数 (`u32`)、読み取りだけかどうか (`u8`)、行の列数 (`u32`)、各列の名前を含む応答。名前の前にはその長さ (`u32`) があります。

## database_step

文が終わるか、十分な行を返すまで実行します。続きがあるかもしれなければ応答のコードは SQLite の 100、終わりなら 101 です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `statement` | `u32` | 文。 |
| `start` | `bool` | `values` の値で最初から始めるかどうか。そうでなければ、止まったところから続けます。 |
| `values` | `bytes` | 各パラメーターの値。種類を示す 1 バイトの後に値が続きます。0 は null、1 は整数 (`i64`)、2 は小数 (`f64`)、3 はテキスト、4 は blob で、3 と 4 は長さ (`u32`) が先に来ます。 |
| `most` | `u32` | 行の合計がこのバイト数を超えた行の後で止まります。0 なら 1 行です。 |
| `later` | `bool` | ディスクを待つコミットのように時間がかかるとき、ティックの外で続けてよいかどうか。その場合の応答にはフラグ 4 と `database_result` に渡す番号 (`u32`) があり、このデータベースへのほかの呼び出しは終わるまで待ちます。ネイティブプラグインの呼び出しがティックの外で続くことはありません。 |

結果: `bytes`. 行の列数と行数 (各 `u32`)、続いて各行の値を `values` と同じ形で含む応答。小数の後には、SQLite がその数に使うテキストが長さ (`u32`) に続いて入ります。

## database_reset

文を最初に戻してロックを手放させるか、破棄します。応答のコードは最後のステップの失敗を表し、なければ 0 です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `statement` | `u32` | 文。 |
| `drop` | `bool` | 破棄するかどうか。 |

結果: `bytes`. 応答。

## database_set

データベース接続の設定を変えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `database` | `u32` | データベース。 |
| `setting` | `u32` | 0 はほかのプログラムのロックを待つミリ秒数、1 は実行中の文の停止、16 以上は SQLite の制限で、SQLite での番号に 16 を足したものです。 |
| `value` | `i64` | 新しい値。負の値なら何も変わりません。 |

結果: `bytes`. 変更前の値 (`i64`) を含む応答。

## database_columns

文の行の各列がどこから来るかを返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `statement` | `u32` | 文。 |

結果: `bytes`. 列の数 (`u32`) と、列ごとにフラグ (`u8`。1 は null にできないこと、2 は主キー、4 は自動で増えること)、作成時の型、テーブルを含む応答。型とテーブルの前には長さ (`u32`) があります。テーブルから直接来ない列では空です。

## database_copy

SQLite のバックアップと同じように、データベースをデータフォルダー内のファイルへ、またはそのようなファイルをデータベースへコピーします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `database` | `u32` | データベース。 |
| `name` | `str` | 接続内のどのデータベースか。`main` など。 |
| `path` | `str` | ファイル。 |
| `restore` | `bool` | ファイルからデータベースへコピーするかどうか。 |

結果: `bytes`. コピーしたページ数 (`u32`) を含む応答。

## database_result

ティックの外で続いた呼び出しの応答を 1 回だけ返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `call` | `u32` | 呼び出しの番号。 |
| `wait` | `bool` | 終わるまで待つかどうか。待つとティックも待ちます。 |

結果: `bytes`. 呼び出しの応答。実行中なら、またフラグ 4 の応答です。
