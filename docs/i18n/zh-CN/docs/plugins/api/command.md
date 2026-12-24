---
title: 命令
description: calcite_v1 命令组中的函数。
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
| `spec` | `bytes` | 一个 NBT 复合标签：`path` 为字面词，其中第一个词本身可以以 `/` 开头；`args` 为参数及其 Brigadier 解析器；`optional_from` 为第一个可选参数的索引；`permission` 为权限节点；`scope` 为 `region`（仅限玩家）或 `global`（控制台也可运行）。另有 `replace`（布尔值，用于占用原版已有的名称，需要 `whole_world`）和 `namespace`（插件某个数据文件夹的小写名称，代替插件 ID 放在命令名称之前）。 |

结果： [`handle:command`](README.md#handles). 命令。

## command_reply

回复当前命令的发送者。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server | 无 | `core` | 不绑定协议版本 |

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
| 82 | 1.0 | global, server | `console` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `line` | `str` | 命令，不含 `/`。 |

成功时返回 0。

## command_add

在插件加载完成后注册命令，方式与 `command_register` 相同。玩家最迟在下一个 tick 收到的命令列表中即可使用。如果调用出错，则不会注册。一个插件最多可有 4096 条命令。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.21 | global, server | `commands` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `spec` | `bytes` | 命令的规格，与 `command_register` 接受的相同。 |

结果： [`handle:command`](README.md#handles). 命令。

## command_remove

撤回插件注册的命令。如果插件没有该命令，返回 `stale_handle`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.21 | global, server | `commands` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | 命令。 |

成功时返回 0。

## player_run_command

在屏障处以玩家身份、按其权限执行命令。效果如同玩家亲自输入，但不会触发 `command_preprocess`。对消息签名的命令（例如 `/msg`）在强制签名的服务器上不会执行。玩家拥有请求时 `player_set_permissions` 和管理员名单所给予的权限，即使同一次调用随后将其收回。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.21 | region, global, server | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `line` | `str` | 命令，不含开头的 `/`。 |

成功时返回 0。

## command_names

现有全部命令的名称，包括服务器自带的和插件的。插件的命令还会以带命名空间的形式出现，例如 `shop:balance`。本次调用添加的命令也在其中。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.21 | region, global, net, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 由字符串组成的 NBT 列表，不带 `/`。

## argument_look

查看命令中的单个参数，供自行读取命令的插件使用。`read` 给出 Minecraft 的读取器从文本某处能读到哪里、读出了什么，或者哪里出了什么错。`suggest` 给出 Minecraft 在该处的补全，`find` 给出它对询问者来说指的是哪些实体、玩家档案或哪个位置，`test` 给出谓词对某个方块或物品是否成立。它不改变任何东西。能否使用选择器由调用方通过 `by` 中的 `selectors` 决定：服务器不检查权限。可以问什么、会得到什么，见命令指南。问题或类型不存在时返回 `bad_argument`，实体或世界已不存在时返回 `stale_handle`，文本超过 32,767 个 UTF-16 单元或选择器选中超过 65,536 个实体时返回 `budget_exceeded`，服务器正处理到一半、无法查看周围时返回 `wrong_phase`。对 `game_profile` 使用 `find` 可能要等待 Mojang 的回应，因此原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.21 | server | `whole_world` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ask` | `bytes` | 要查看的内容，一个 NBT compound。 |

结果： `bytes`. 结果，一个 NBT compound。
