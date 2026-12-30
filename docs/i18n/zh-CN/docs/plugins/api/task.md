---
title: 任务
description: 延迟或定时运行代码，并可取消。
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

## task_current

返回正在运行此回调的任务。其他调用返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 453 | 1.72 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_current(uint64_t ctx, uint64_t* out);
```

结果： [`handle:task`](README.md#handles). 正在运行的任务。

## task_queued

检查本次调用能否看到此插件的任务在队列中。句柄已失效或任务属于其他插件时返回 false。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 454 | 1.72 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_queued(uint64_t ctx, uint64_t task, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `task` | [`handle:task`](README.md#handles) | 要检查的任务。 |

结果： `bool`. 是否仍有待执行的任务。

## task_pending

列出此插件可见的任务，包括本次调用所做的更改。只有回调能获得捕获的数据。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 455 | 1.72 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_pending(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layouts:TaskInfo`](types.md#taskinfo). 每项待执行任务对应一条 `TaskInfo`。

## task_cancel_all

取消此插件可见的待执行任务，不论其所有者是谁，也包括 `@every` 的定时器。当前回调会继续运行。调用失败时会撤销这些取消操作。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 456 | 1.72 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_cancel_all(uint64_t ctx, uint32_t* out);
```

结果： `u32`. 取消的任务数。

## task_schedule_until_leave

安排跟随玩家、实体或区块的单次或重复任务。区域句柄在到达屏障前是临时的。如果所有者在任务待执行时离开，任务会保留原句柄，预定在下一个任务刻全局执行一次 `on_leave`。通常的预算和取消规则仍然适用。指定全局实例为所有者会返回 `bad_argument`。临时实体若在 600 个游戏刻内始终未出现，即视为已离开。单次任务到期时，如果其区块尚未完全加载，任务会继续等待并稍后运行，而 `task_schedule` 会丢弃它。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 556 | 1.159 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_task_schedule_until_leave(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t delay, uint32_t period, uint32_t callback, uint32_t on_leave, const uint8_t* captures_ptr, size_t captures_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:TaskOwner`](types.md#taskowner) | 任务跟随的对象类型。 |
| `key` | `u64` | 所有者的句柄。指定玩家实体时，任务跟随该玩家。 |
| `delay` | `u32` | 首次执行前等待的刻数。 |
| `period` | `u32` | 两次执行之间的刻数，0 表示只执行一次。 |
| `callback` | `u32` | 插件的 `on_call` 收到的回调编号。 |
| `on_leave` | `u32` | 在全局作用域中传给 `on_call` 的回调编号。回调收到原来的捕获数据，无法访问区域。 |
| `captures` | `bytes` | 任务运行所需的数据，由插件编码。 |

结果： [`handle:task`](README.md#handles). 任务。
