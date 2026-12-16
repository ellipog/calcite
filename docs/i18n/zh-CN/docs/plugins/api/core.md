---
title: Core
description: The calcite_v1 functions in the core group.
---

# Core

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

The ABI version, features, capabilities, errors, logging, and the input and output of the current invocation.

## abi_version

The host's ABI version. A plugin built against a later minor version checks features before using functions added since.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 0 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_abi_version(uint64_t ctx, uint32_t* out);
```

结果： `u32`. The version as `major << 16 | minor`.

## has_feature

Whether this host provides a feature (`host.has(feature)`).

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_has_feature(uint64_t ctx, uint32_t feature);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `feature` | `u32` | The feature's bit. |

是则返回 1，否则返回 0。

## has_capability

Whether this plugin was granted a capability.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 2 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_has_capability(uint64_t ctx, uint32_t capability);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `capability` | `u32` | The capability's bit. |

是则返回 1，否则返回 0。

## last_error

Why the last call in this invocation failed, in words, for logs and messages.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 3 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_last_error(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. The message, empty if no call has failed.

## log

Writes a line to the server log under the plugin's name.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 4 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_log(uint64_t ctx, uint32_t level, const uint8_t* message_ptr, size_t message_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `level` | [`enum:LogLevel`](types.md#loglevel) | How severe the line is. |
| `message` | `str` | The line. |

成功时返回 0。

## plugin_id

The plugin's ID, from its `plugin.toml`.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 5 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_plugin_id(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. The ID.

## invocation_input

The input of the current call from the host, as its `CallKind` describes. Inputs are pulled, so the host never writes into plugin memory uninvited.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 6 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_invocation_input(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. The input.

## invocation_output

Sets the output of the current call from the host: a provider operation's or service call's result, or a command's suggestions.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 7 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_invocation_output(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `bytes` | The output, replacing any set before. |

成功时返回 0。

## scratch_read

Reads up to `len` bytes of a scratch buffer starting at `offset`, for large results read in parts.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 8 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scratch_read(uint64_t ctx, uint64_t buffer, uint64_t offset, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | The buffer. |
| `offset` | `u64` | The first byte to read. |
| `len` | `u32` | Maximum number of bytes to read. |

结果： `bytes`. At most `len` bytes from `offset`, or empty when `offset` is at or past the end.

## scratch_free

Frees a scratch buffer before the invocation ends, which would free it anyway.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 9 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scratch_free(uint64_t ctx, uint64_t buffer);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `buffer` | [`handle:scratch`](README.md#handles) | The buffer. |

成功时返回 0。

## take_result

The whole result of this invocation's last call whose `str`, `bytes` or layout result was longer than its buffer, which the host kept, so the caller reads it without running the call again. Gives `not_found` when nothing is kept. Kept bytes belong to the invocation, are cleared once a call fits them, stay kept if this call's buffer is too small, and are dropped when the invocation ends.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 135 | 1.0 | region, global, worldgen, net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_take_result(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. The kept result bytes.
