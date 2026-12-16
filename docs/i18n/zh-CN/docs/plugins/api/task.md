---
title: Tasks
description: The calcite_v1 functions in the task group.
---

# Tasks

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Delayed and repeating tasks that follow their owner across regions.

## task_schedule

Schedules a task after a delay, once or repeating. Its captures travel with it, so it survives its owner moving to another region. A regional handle is provisional until the barrier. If regions compete for the last slots, lower region IDs win, then submission order. The host logs each rejected handle, which becomes stale.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | What it follows. |
| `key` | `u64` | The owner's handle, or 0 for the global instance. |
| `delay` | `u32` | Ticks before it first runs. |
| `period` | `u32` | Ticks between runs, or 0 to run once. |
| `callback` | `u32` | The callback number the plugin's `on_call` gets. |
| `captures` | `bytes` | What the task needs when it runs, encoded by the plugin. |

结果： [`handle:task`](README.md#handles). The task.

## task_cancel

Cancels a task.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | The task. |

成功时返回 0。
