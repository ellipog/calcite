---
title: データフォルダー
description: plugins/ 内の 1 つのフォルダーで、ファイルの読み取り、書き込み、一覧表示、名前の変更、削除を行います。
---

# データフォルダー

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

その場で読み書きする `plugins/` 内の 1 つのフォルダー。パスはこのフォルダーからの相対パスで、名前を `/` で区切ります。`plugin.toml` の `data_folder` がリストの場合、パスはフォルダー名で始まります。失敗した呼び出しは、ファイルや途中のフォルダーがなければ `not_found`、フォルダーの外のパスやシステムに拒否されたパスなら `denied`、呼び出し回数かバイト数の上限を超えると `budget_exceeded`、それ以外は `io_error` を返します。その後 `last_error` で理由を文章で取得できます。これらの呼び出しにかかった時間は、プラグインの予算に含まれません。

## data_folder_read

ファイル全体を読み取ります。16 MiB を超えるファイルは `io_error` を返すので、`data_folder_read_part` で分けて読み取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。 |

結果: `bytes`. ファイルの内容。

## data_folder_write

ファイル全体を置き換えるか、新しく作成します。同じ場所に書き出してから名前を変えて置き換えるため、クラッシュしても古いファイルか新しいファイルのどちらかが残ります。置き場所のフォルダーは先に必要です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。 |
| `data` | `bytes` | 書き込む内容。最大 16 MiB。 |

成功時は 0 を返します。

## data_folder_append

ファイルの末尾に追加するか、新しく作成します。置き場所のフォルダーは先に必要です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。 |
| `data` | `bytes` | 追加する内容。最大 16 MiB。 |

成功時は 0 を返します。

## data_folder_stat

パスがファイルかフォルダーか、サイズ、最終更新日時を返します。何もなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | パス。空ならデータフォルダー自体。 |

結果: [`layout:DataFolderStat`](types.md#datafolderstat). そこにあるものの情報。

## data_folder_list

フォルダー内の名前をバイト順で一覧にします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | フォルダー。空ならデータフォルダー自体。 |

結果: `str`. ゼロバイトで区切った名前。空のフォルダーでは空。

## data_folder_make

フォルダーと、途中の足りないフォルダーを作成します。作成したら 1、すでにあれば 0 を返します。途中にファイルがあれば `io_error` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | フォルダー。空ならデータフォルダー自体。 |

該当する場合は 1、そうでなければ 0 を返します。

## data_folder_remove

ファイルか空のフォルダーを削除します。中身のあるフォルダーは `io_error`、データフォルダー自体は `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイルかフォルダー。 |

成功時は 0 を返します。

## data_folder_rename

データフォルダー内でファイルやフォルダーを移動します。ファイルは移動先のファイルを置き換えます。フォルダーは空いているパスにしか移動できず、そうでなければ `io_error` を返します。移動先の親フォルダーは先に必要です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `from` | `str` | 移動するもの。 |
| `to` | `str` | 新しいパス。 |

成功時は 0 を返します。

## data_folder_space

ファイルやフォルダーがあるディスクの容量と空き容量を返します。データフォルダー自体は、まだなくても答えが返ります。それ以外のパスに何もなければ `not_found` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1611 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | パス。空ならデータフォルダー自体。 |

結果: [`layout:DataFolderSpace`](types.md#datafolderspace). ディスクの容量。

## data_folder_set_modified

ファイルやフォルダーの最終更新日時を、内容を変えずに設定します。使えるパスは `data_folder_write` と同じです。何もなければ `not_found`、読み取り専用のファイルなら `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1612 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイルまたはフォルダー。 |
| `modified` | `i64` | 日時。1970 年からのミリ秒数。 |

成功時は 0 を返します。

## world_file_open

サーバーのワールドフォルダーにあるファイルを読み取り用に開き、その番号 (0 より大きい値) を返します。読み取るのは現時点のファイルのコピーで、サーバーがそのファイルへの書き込みに回した内容をすべて含みます。そのため、プラグインがどれだけ時間をかけても、その間にサーバーが何を保存しても、リージョンファイルは壊れません。複数のファイルの整合性はプラグインの役目です。`save-off`、`save-all flush`、ファイルの読み取り、`save-on` の順に行います。コピーはティックの外で作るため、この呼び出しは待ちません。同時に開けるのは 16 ファイルまでで、コピーの上限やディスクの空き容量の制限を超えると `budget_exceeded` を返します。ファイルがなければ `not_found`、ワールド自身の秘密 `worldgen_secret.dat` には `denied` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1658 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_file_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。`world_folder_list` が示すとおりに指定します。 |

結果: `u32`. ファイルの番号。

## world_file_read

開いているファイルから読み取ります。要求より少ないバイト数を返すのはファイルの末尾だけで、末尾より後では何も返しません。コピーができるまでは `pending`、作れなければ `io_error` を返します。記録に残るのは読み取ったバイト数とチェックサムだけで、内容は残りません。そのため、再生が読み取りに達すると、そこから先は同じになりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1659 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_file_read(uint64_t ctx, uint32_t file, uint64_t from, uint32_t length, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `file` | `u32` | `world_file_open` が返した番号。 |
| `from` | `u64` | ファイル内での最初のバイトの位置。 |
| `length` | `u32` | バイト数。最大 16 MiB。 |
| `wait` | `bool` | ティックがまだ待てる間、コピーを待つかどうか。その間サーバーは止まるため、プラグイン自身のスレッドでは待たずに呼び直してください。 |

結果: `bytes`. そこにある内容。

## world_file_close

開いているファイルを手放します。プラグインが終了するか、新しいバージョンに引き継がれると、そのプラグインのファイルはすべて手放されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1662 | 1.900 | region, global, net, server, live | `world_files` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_file_close(uint64_t ctx, uint32_t file);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `file` | `u32` | `world_file_open` が返した番号。 |

成功時は 0 を返します。

## world_folder_stat

サーバーのワールドフォルダー内のパスがファイルかフォルダーか、サイズ、最終更新日時を返します。Bukkit のプラグインのようにワールドを探すプラグインのためのものです。`dimensions/minecraft/the_nether` はネザーのフォルダーです。開いているワールドには、まだ何も保存されていなくても `region`、`entities`、`poi`、`data` フォルダーがあります。プラグインが作って閉じたワールドも同じです。`dimensions` の外では、フォルダー直下にあるものだけが分かります。ファイルの中身は返しません。何もなければ `not_found` を返します。`world_files` を持つプラグインには、フォルダー内のすべてを知らせます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1680 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | パス。空ならワールドフォルダー自体。 |

結果: [`layout:DataFolderStat`](types.md#datafolderstat). そこにあるものの情報。

## world_folder_list

サーバーのワールドフォルダー内にあるフォルダーの名前を、バイト順で一覧にします。`world_folder_stat` と同じ規則に従います。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1681 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | フォルダー。空ならワールドフォルダー自体。 |

結果: `str`. ゼロバイトで区切った名前。空のフォルダーでは空。

## data_folder_read_part

ファイルの一部を読み取ります。`data_folder_read` では大きすぎるファイル用です。要求より少ないバイト数になるのはファイルの末尾だけで、末尾より後では何も返りません。呼び出しのたびにファイルを開き直すため、2 回の呼び出しの間に内容が変わると、両方の版の部分が混ざることがあります。一度に 16 MiB を超えると `bad_argument` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1706 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_data_folder_read_part(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint64_t from, uint64_t length, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `path` | `str` | ファイル。 |
| `from` | `u64` | 最初のバイトのファイル内での位置。 |
| `length` | `u64` | バイト数。最大 16 MiB。 |

結果: `bytes`. そこにある内容。
