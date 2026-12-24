---
title: 任务
description: calcite_v1 任务组中的函数。
---

# 任务

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

跟随所有者跨区域移动的延迟任务和重复任务。

## task_schedule

安排延迟执行的任务，可执行一次或重复执行。捕获的数据随任务移动，因此所有者移到其他区域后任务仍然有效。区域句柄在到达屏障前是临时的。如果多个区域争用最后的名额，先按区域 ID 从小到大分配，再按提交顺序分配。宿主会记录所有被拒绝的句柄，这些句柄随即失效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 90 | 1.0 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_schedule(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | 任务跟随的对象类型。 |
| `key` | `u64` | 所有者的句柄，0 表示全局实例。 |
| `delay` | `u32` | 首次执行前等待的刻数。 |
| `period` | `u32` | 两次执行之间的刻数，0 表示只执行一次。 |
| `callback` | `u32` | 插件的 `on_call` 收到的回调编号。 |
| `captures` | `bytes` | 任务运行所需的数据，由插件编码。 |

结果： [`handle:task`](README.md#handles). 任务。

## task_cancel

取消任务。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 91 | 1.0 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_cancel(uint64_t ctx, uint64_t task);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | 任务。 |

成功时返回 0。
