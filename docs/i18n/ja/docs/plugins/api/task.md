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
