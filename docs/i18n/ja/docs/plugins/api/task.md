---
title: タスク
description: コードを後で、または一定間隔で実行し、取り消します。
---

# タスク

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

所有者に追従してリージョン間を移動する遅延タスクと繰り返しタスク。

## task_schedule

遅延後に一度だけ、または繰り返し実行するタスクを予約します。キャプチャはタスクとともに移るため、所有者が別リージョンに移動してもタスクは有効です。リージョンのハンドルはバリアまで暫定です。残り枠を複数のリージョンが取り合う場合は、リージョン ID の昇順、次いで提出順に割り当てます。ホストは拒否されたハンドルを記録し、それらは無効になります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | タスクが追従する対象。 |
| `key` | `u64` | 所有者のハンドル。0 はグローバルインスタンスを表します。 |
| `delay` | `u32` | 初回実行まで待つティック数。 |
| `period` | `u32` | 実行間隔のティック数。0 の場合は一度だけ実行します。 |
| `callback` | `u32` | プラグインの `on_call` が受け取るコールバック番号。 |
| `captures` | `bytes` | タスクの実行に必要なデータ。プラグインがエンコードします。 |

結果: [`handle:task`](README.md#handles). タスク。

## task_cancel

タスクをキャンセルします。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | タスク。 |

成功時は 0 を返します。

## task_current

このコールバックを実行中のタスクを返す。他の呼び出しでは `not_found`。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

結果: [`handle:task`](README.md#handles). 実行中のタスク。

## task_queued

この呼び出しから見て、このプラグインのタスクが待機中か調べる。無効になったタスクや他のプラグインのタスクには false を返す。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | 調べるタスク。 |

結果: `bool`. 実行予定があるかどうか。

## task_pending

このプラグインから見えるタスクを、今回の変更を含めて一覧にする。キャプチャしたデータはコールバックだけが受け取る。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: [`layouts:TaskInfo`](types.md#taskinfo). 待機中のタスクごとに 1 件の `TaskInfo`。

## task_cancel_all

このプラグインから見える待機中のタスクを、所有者にかかわらず、`@every` のタイマーも含めてキャンセルします。現在のコールバックは続行します。呼び出しが失敗した場合、キャンセルは破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

結果: `u32`. 取り消したタスクの数。

## task_schedule_until_leave

プレイヤー、エンティティ、チャンクに追従する単発または繰り返しのタスクを予約します。リージョンのハンドルはバリアまで暫定です。実行待ちの間に所有者がいなくなると、同じハンドルで次のタスクティックに `on_leave` をグローバルで 1 回実行するよう予約します。通常の予算とキャンセルの規則が適用されます。グローバルインスタンスを所有者にすると `bad_argument` を返します。仮のエンティティが 600 ティック以内に一度も現れなければ、所有者がいなくなったとみなします。1 回限りのタスクは、実行時にチャンクが完全に読み込まれていなければ保留され、後で実行されます。`task_schedule` では破棄されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | タスクが追従する対象。 |
| `key` | `u64` | 所有者のハンドル。プレイヤーのエンティティを指定すると、そのプレイヤーに追従します。 |
| `delay` | `u32` | 初回実行まで待つティック数。 |
| `period` | `u32` | 実行間隔のティック数。0 の場合は一度だけ実行します。 |
| `callback` | `u32` | プラグインの `on_call` が受け取るコールバック番号。 |
| `on_leave` | `u32` | グローバルスコープで元のキャプチャとともに `on_call` に渡すコールバック番号です。リージョンにはアクセスできません。 |
| `captures` | `bytes` | タスクの実行に必要なデータ。プラグインがエンコードします。 |

結果: [`handle:task`](README.md#handles). タスク。
