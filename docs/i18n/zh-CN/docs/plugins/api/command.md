---
title: 命令
description: 添加带参数的命令，回复输入命令的人，并运行控制台命令。
---

# 命令

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

加载时注册 Brigadier 命令树、回复发送者以及运行控制台命令。

## command_register

注册命令树。宿主按权限过滤后，将它放入原版命令树发给客户端，因此参数补全和验证与原版命令相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, 仅加载阶段 | `commands` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `spec` | `bytes` | 一个 NBT 复合标签：`path` 为字面词，其中第一个词本身可以以 `/` 开头；`args` 为参数及其 Brigadier 解析器；`optional_from` 为第一个可选参数的索引；`permission` 为权限节点；`scope` 为 `region`（仅限玩家）、`global`（控制台也可运行）或 `live`（两者皆可，由插件的 live 实例运行）。另有 `replace`（布尔值，用于占用原版已有的名称，需要 `whole_world`）。 还可以设置 `help`，即用于 `/help` 的可选纯文本，最多八行，按 UTF-8 编码计算不超过 2048 字节。C0 和 C1 控制字符中只允许换行符 LF。禁止使用制表符、DEL 和用作颜色代码前缀的分节号（`U+00A7`）。`@command` 在构建时检查帮助文本，宿主在注册命令时检查。 |

结果： [`handle:command`](README.md#handles). 命令。

## command_reply

回复当前命令的发送者。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `bytes` | 回复内容，使用 NBT 文本组件。 |
| `failure` | `bool` | 将回复显示为失败，与原版错误一样使用红色。 |

成功时返回 0。

## command_run_console

在屏障处以控制台身份运行命令。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `line` | `str` | 命令，不含 `/`。 |

成功时返回 0。
