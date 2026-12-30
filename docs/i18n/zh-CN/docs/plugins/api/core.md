---
title: 核心
description: 检查插件 API 的版本和特性，读取调用的输入，返回输出，并写入服务器日志。
---

# 核心

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

ABI 版本、特性、能力、错误、日志以及本次调用的输入和输出。

## abi_version

宿主的 ABI 版本。面向更高次版本构建的插件，应先检查特性，再使用该版本之后添加的函数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

结果： `u32`. 用 `major << 16 | minor` 表示的版本。

## has_feature

此宿主是否提供某项特性（`host.has(feature)`）。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `feature` | `u32` | 该特性对应的位。 |

是则返回 1，否则返回 0。

## has_capability

此插件是否获授某项能力。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `capability` | `u32` | 该能力对应的位。 |

是则返回 1，否则返回 0。

## last_error

说明本次调用过程中最近一次调用失败的原因，供日志和消息使用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 消息；没有失败的调用时为空。

## log

以插件名义向服务器日志写入一行。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | 日志行的严重级别。 |
| `message` | `str` | 日志行。 |

成功时返回 0。

## plugin_id

来自 `plugin.toml` 的插件 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. ID 值。

## invocation_input

当前宿主调用的输入，由其 `CallKind` 描述。输入由插件主动读取，因此宿主不会擅自写入插件内存。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 输入。

## invocation_output

设置宿主发起的当前调用的输出：提供程序操作或服务调用的结果，或命令的建议。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | 输出，覆盖先前设置的值。 |

成功时返回 0。

## scratch_read

从临时缓冲区的 `offset` 起读取最多 `len` 字节，用于分段读取大型结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | 缓冲区。 |
| `offset` | `u64` | 从哪个字节开始读。 |
| `len` | `u32` | 最多可读取的字节数。 |

结果： `bytes`. 从 `offset` 起最多 `len` 字节；若 `offset` 到达或超出末尾，则为空。

## scratch_free

在本次调用结束前释放临时缓冲区。即使不调用，也会在结束时释放。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | 缓冲区。 |

成功时返回 0。

## take_result

返回本次调用中最近一次因缓冲区太小而由宿主保留的完整结果（`str`、`bytes` 或布局），调用方无需重跑原调用。没有保留结果时返回 `not_found`。保留的字节属于本次调用；缓冲区足够时读取并清除，不足时继续保留，调用结束时丢弃。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 保留的结果字节。

## plugin_limits

此插件在这里可以使用多少内存和栈，运营者可以用 `heap-mb` 更改。自行管理内存的插件（例如从 Java 转换来的插件）会在加载时查询，并在被服务器停止之前以自己的方式报告资源耗尽。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 300 | 1.20 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_plugin_limits(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layout:PluginLimits`](types.md#pluginlimits). 上限。

## console_send

向控制台发送一条消息：写入服务器日志的一行，前面没有插件名，与服务器自己的日志相同。能显示颜色的控制台会显示消息的颜色，日志文件只有文本，可翻译的部分使用服务器的语言。每次调用写一行，并保留消息中的换行。它与 `log` 一样计入一次调用可写的日志量。对命令的回答请用 `command_reply`，这样 RCON 也会收到。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1651 | 1.900 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_console_send(uint64_t ctx, const uint8_t* message_ptr, size_t message_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `message` | `bytes` | 消息，使用 NBT 文本组件。 |

成功时返回 0。

## part_running

说明本次调用从这里起运行的是插件的哪一部分，用于由多个部分组成的插件，例如由多个转换后的插件组成的包。如果调用失败，或因时间、燃料或内存而被停止，日志和报告会写出当时运行的部分；如果占用本次调用时间最多的是另一部分，也会写出它。空名称表示结束，每次调用开始时都没有名称。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1653 | 1.900 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_part_running(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 该部分的名称，最多 256 字节。一次调用最多可以命名 256 个部分。 |

成功时返回 0。

## guards_logins

说明本插件会检查谁可以进入游戏（例如要求玩家输入密码的插件），或者不再检查。声明过这一点的插件因故障或自己声明而停止时，日志和管理员会得知登录不再受检查，或者还有哪个插件仍在检查。新版本在加载时会再次声明。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1655 | 1.900 | global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_guards_logins(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t on);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 由多个插件组成的插件在这些行中使用的名称，最多 256 字节。留空则使用插件的 ID。 |
| `on` | `bool` | 是否检查。 |

成功时返回 0。

## late_mark

让插件自行结束自己的缓慢调用，就像从 Java 转换来的插件用只有该次调用能看到的错误来结束那样。当一次调用用完时间后，服务器会把 `step` 加到插件内存中 `at` 处的 32 位数上，并在调用继续期间不时重复。插件的代码查看这个数并结束正在做的事。如果调用一直持续到插件不能再拖住该刻，它仍会被彻底终止。在插件加载时请求一次。适用于为 Paper 制作且拥有 `hold_tick` 的 WebAssembly 插件，其他插件得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1707 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_late_mark(uint64_t ctx, uint64_t at, uint32_t step);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `at` | `u64` | 该数在插件内存中的地址。 |
| `step` | `u32` | 每次加上的值。 |

成功时返回 0。
