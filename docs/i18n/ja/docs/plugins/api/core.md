---
title: コア
description: プラグイン API のバージョンと機能を確認し、呼び出しの入力を読み取り、出力を返し、サーバーのログに書き込みます。
---

# コア

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ABI バージョン、機能、ケイパビリティ、エラー、ログ、現在の呼び出しの入出力。

## abi_version

ホストの ABI バージョン。より新しいマイナーバージョン向けにビルドされたプラグインは、後から追加された関数を使う前に機能を確認します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

結果: `u32`. `major << 16 | minor` で表したバージョン。

## has_feature

このホストが機能を提供しているか (`host.has(feature)`)。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `feature` | `u32` | 機能のビット。 |

該当する場合は 1、そうでなければ 0 を返します。

## has_capability

このプラグインにケイパビリティが付与されているか。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `capability` | `u32` | ケイパビリティのビット。 |

該当する場合は 1、そうでなければ 0 を返します。

## last_error

この呼び出し内で最後の呼び出しが失敗した理由を示す文言。ログやメッセージ用です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. メッセージ。失敗した呼び出しがなければ空です。

## log

プラグイン名でサーバーログに 1 行書き込みます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | ログ行の深刻度。 |
| `message` | `str` | ログの行。 |

成功時は 0 を返します。

## plugin_id

`plugin.toml` に記載されたプラグイン ID。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. ID の値。

## invocation_input

現在のホストからの呼び出しの入力。内容は `CallKind` に従います。入力はプラグイン側が取得するので、ホストが無断でプラグインのメモリに書き込むことはありません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 入力。

## invocation_output

現在のホストからの呼び出しの出力を設定します。プロバイダー操作やサービス呼び出しの結果、またはコマンドの候補です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `data` | `bytes` | 出力。以前の値は上書きされます。 |

成功時は 0 を返します。

## scratch_read

一時バッファーの `offset` から最大 `len` バイトを読み、大きな結果を分割取得します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | バッファー。 |
| `offset` | `u64` | 読み取りを始めるバイト。 |
| `len` | `u32` | 読み取る最大バイト数。 |

結果: `bytes`. `offset` から最大 `len` バイト。`offset` が末尾以降なら空です。

## scratch_free

呼び出し終了時に解放される一時バッファーを先に解放します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | バッファー。 |

成功時は 0 を返します。

## take_result

この呼び出し内で、`str`、`bytes`、レイアウトの結果がバッファーに収まらずホストが保持した直近の結果を丸ごと返します。元の呼び出しはやり直しません。保持結果がなければ `not_found` です。保持されたバイト列はこの呼び出しに属し、バッファーに収まれば消去され、小さければ引き続き保持され、呼び出し終了時に破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 保持された結果のバイト列。

## plugin_limits

このプラグインがここで使えるメモリとスタックの量を返します。サーバーの運営者は `heap-mb` で変更できます。Java から変換したプラグインのように独自のメモリ管理を持つものは、ロード時にこれを調べ、サーバーに停止される前に自分のやり方で不足を知らせます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layout:PluginLimits`](types.md#pluginlimits). 上限。

## console_send

コンソールにメッセージを送ります。サーバー自身のログと同じく、プラグイン名の付かない 1 行です。色を表示できるコンソールではメッセージの色が付き、ログファイルにはテキストだけが残ります。翻訳可能な部分はサーバーの言語になります。1 回の呼び出しが 1 行になり、メッセージの改行はそのまま残ります。`log` と同じく、1 回の呼び出しで書けるログの量に数えられます。コマンドへの返答には、RCON にも届く `command_reply` を使ってください。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `message` | `bytes` | メッセージを表す NBT テキストコンポーネント。 |

成功時は 0 を返します。

## part_running

この呼び出しで、ここからプラグインのどの部分が動くかを伝えます。変換したプラグインをまとめたバンドルのように、複数の部分からなるプラグイン用です。呼び出しが失敗するか、時間、燃料、メモリのために止められると、ログとレポートには動いていた部分の名前が載り、呼び出しの時間を最も使った部分が別にあればその名前も載ります。空の名前で終わり、どの呼び出しも名前なしで始まります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 部分の名前。最大 256 バイト。1 回の呼び出しで 256 個まで指定できます。 |

成功時は 0 を返します。

## guards_logins

プレイヤーにパスワードを求めるプラグインのように、参加できるプレイヤーをこのプラグインが確認すること、またはもう確認しないことを伝えます。そう伝えたプラグインが、障害で、または自分でそう伝えて停止すると、ログインが確認されていないこと、または引き続き確認しているほかのプラグインが、ログとオペレーターに知らされます。新しいバージョンは、読み込まれるときにもう一度伝えます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `name` | `str` | 複数のプラグインから成るプラグインで、その行に使う名前。最大 256 バイト。空ならプラグインの ID。 |
| `on` | `bool` | 確認するかどうか。 |

成功時は 0 を返します。

## late_mark

プラグインが遅い呼び出しを自分で終わらせられるようにします。Java から変換したプラグインは、その呼び出しだけに見えるエラーで終わらせます。呼び出しが時間を使い切ると、サーバーはプラグインのメモリの `at` にある 32 ビットの数に `step` を足し、呼び出しが続く間はときどき繰り返します。プラグインのコードはその数を見て処理を終えます。プラグインがそれ以上ティックを止められなくなるまで続いた呼び出しは、これまでどおり完全に止められます。プラグインのロード時に 1 回だけ頼みます。`hold_tick` を持つ、Paper 用に作られた WebAssembly プラグイン用です。ほかのプラグインでは `unsupported` です。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `at` | `u64` | プラグインのメモリでのその数のアドレス。 |
| `step` | `u32` | 毎回足す値。 |

成功時は 0 を返します。
