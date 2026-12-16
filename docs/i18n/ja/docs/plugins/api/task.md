---
title: Tasks
description: The calcite_v1 functions in the task group.
---

# Tasks

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

Delayed and repeating tasks that follow their owner across regions.

## task_schedule

Schedules a task after a delay, once or repeating. Its captures travel with it, so it survives its owner moving to another region. A regional handle is provisional until the barrier. If regions compete for the last slots, lower region IDs win, then submission order. The host logs each rejected handle, which becomes stale.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | What it follows. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `delay` | `u32` | Ticks before it first runs. |
| `period` | `u32` | Ticks between runs, or 0 to run once. |
| `callback` | `u32` | The callback number the plugin's `on_call` gets. |
| `captures` | `bytes` | What the task needs when it runs, encoded by the plugin. |

結果: [`handle:task`](README.md#handles). The task.

## task_cancel

Cancels a task.

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | The task. |

成功時は 0 を返します。
