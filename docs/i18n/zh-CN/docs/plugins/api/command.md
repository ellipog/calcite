---
title: Commands
description: The calcite_v1 functions in the command group.
---

# Commands

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Brigadier command trees registered at load, replies to senders, and console commands.

## command_register

Registers a command tree. The host sends it to clients inside vanilla's tree, filtered by permission, so it completes and checks arguments as vanilla's do.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, 仅加载阶段 | `commands` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `spec` | `bytes` | An NBT compound: the literal path, the arguments with their Brigadier parsers, the permission node, and whether the console may run it. |

结果： [`handle:command`](README.md#handles). The command.

## command_reply

Replies to the sender of the current command.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `bytes` | The reply, as an NBT text component. |
| `failure` | `bool` | Show it as a failure, in red, as vanilla's errors are. |

成功时返回 0。

## command_run_console

Runs a command as the console, at the barrier.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global | `console` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `line` | `str` | The command, without the `/`. |

成功时返回 0。
