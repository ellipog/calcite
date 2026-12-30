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
| `spec` | `bytes` | 一个 NBT 复合标签：`path` 为字面词，其中第一个词本身可以以 `/` 开头；`args` 为参数及其 Brigadier 解析器；`optional_from` 为第一个可选参数的索引；`permission` 为权限节点；`scope` 为 `region`（仅限玩家）、`global`（控制台也可运行）或 `live`（两者皆可，由插件的 live 实例运行）。另有 `replace`（布尔值，用于占用原版已有的名称）、`replace_calcite`（对 Calcite 自己的名称作用相同；两者都需要 `whole_world`）和 `namespace`（插件某个数据文件夹的小写名称，代替插件 ID 放在命令名称之前）。 自 1.900 起还有 `joins`（布尔值），用于给原版或其他插件已有的命令添加一部分：路径为 `team` 和 `shop` 时，`/team shop` 属于该插件，`/team` 的其余部分保持不变，可使用的人也不变。它同样需要 `whole_world`。 还可以设置 `help`，即用于 `/help` 的可选纯文本，最多八行，按 UTF-8 编码计算不超过 2048 字节。C0 和 C1 控制字符中只允许换行符 LF。禁止使用制表符、DEL 和用作颜色代码前缀的分节号（`U+00A7`）。`@command` 在构建时检查帮助文本，宿主在注册命令时检查。 |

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

## command_add

在插件加载完成后注册命令，方式与 `command_register` 相同。玩家最迟在下一个 tick 收到的命令列表中即可使用。如果调用出错，则不会注册。一个插件最多可有 4096 条命令。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | 不绑定协议版本 |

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
| 1502 | 1.900 | global, server, live | `commands` | `core` | 不绑定协议版本 |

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
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | 不绑定协议版本 |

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
| 1517 | 1.900 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 由字符串组成的 NBT 列表，不带 `/`。

## command_run_now

以控制台、实体或命令方块的身份运行命令，运行完才返回。本次调用此前所做的一切都会先生效，因此下一次调用就能读到结果。即使调用随后失败，结果也会保留。不会触发 `command_preprocess`。当有命令正在运行时（例如在插件自己的命令中，或在命令引发的事件中），与游戏一样，它会进入该命令的队列：在本次调用以及此前交付的内容结束后运行，`later` 为 `command`，`known` 说明是否为其可用的命令。有 `hears` 时不会为此等待。其他情况下，如果还不能运行，则像 `command_run_console` 一样排队，并由 `later` 说明原因：`heard` 表示有插件监听命令可能引发的事，而服务器在某个插件的调用进行期间不会调用其他插件；`before` 表示此前交付的命令仍在等待；`packets` 表示有插件拦截发给客户端的内容；`busy` 表示服务器正处在某件事中间；`plugin` 表示这是其他插件的命令；`native` 表示调用者是原生插件。无法读取的行不会运行，也不会告知任何人，`fault` 说明问题所在。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `from` | `bytes` | 由谁运行，一个 NBT compound。为空表示控制台。`entity`（句柄）表示一个实体，命令方块矿车会以其自身身份运行。`block`（位置）和 `world`（句柄）表示一个命令方块。`at`（三个 double）、`yaw`、`pitch`、`world` 和 `level`（0 到 4）可更改控制台或实体运行命令的位置和权限。`hears` 为 1 时，命令的输出由 `said` 返回，不会告诉其他任何人。 自 1.900 起，`as_is` 为 1 时，`/function` 行会像游戏自身代码调用那样运行函数：不检查对方能否使用 `/function`，函数中的命令不受其自身权限限制，命令的输出也会告知对方，但其中的 `@` 只有在对方有权使用时才有效。 |
| `line` | `str` | 命令，不含开头的 `/`。 |

结果： `bytes`. 一个 NBT compound。该行无法读取时有 `fault`（游戏自身的英文说明及位置），且 `known` 为 1。排队时有 `later`，若其为 `command` 则还有 `known`。否则有 `known`（是否为其可用的命令）、`success` 和 `result`（结果），有 `hears` 时还有 `said`（文本组件列表）。

## player_run_command_now

以玩家身份、按其权限运行命令，运行完才返回，与控制台的 `command_run_now` 相同。如果还不能运行，则像 `player_run_command` 一样排队，并由 `later` 说明原因。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `line` | `str` | 命令，不含开头的 `/`。 |

结果： `bytes`. 与 `command_run_now` 相同，但没有 `said`。

## argument_look

查看命令中的单个参数，供自行读取命令的插件使用。`read` 给出 Minecraft 的读取器从文本某处能读到哪里、读出了什么，或者哪里出了什么错。`suggest` 给出 Minecraft 在该处的补全，`find` 给出它对询问者来说指的是哪些实体、玩家档案或哪个位置，`test` 给出谓词对某个方块或物品是否成立。它不改变任何东西。能否使用选择器由调用方通过 `by` 中的 `selectors` 决定：服务器不检查权限。可以问什么、会得到什么，见命令指南。问题或类型不存在时返回 `bad_argument`，实体或世界已不存在时返回 `stale_handle`，文本超过 32,767 个 UTF-16 单元或选择器选中超过 65,536 个实体时返回 `budget_exceeded`，服务器正处理到一半、无法查看周围时返回 `wrong_phase`。对 `game_profile` 使用 `find` 可能要等待 Mojang 的回应，因此原生插件会得到 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ask` | `bytes` | 要查看的内容，一个 NBT compound。 |

结果： `bytes`. 结果，一个 NBT compound。

## command_turn

当有命令正在运行时，让其队列在轮到时回调插件，排在此前交付的内容之后：这是一次命令调用，其输入带有编号 `turn` 和空的 `command`。这样，运行自己命令的插件就能保持游戏的顺序。没有命令在运行时返回 false，且不做任何事。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `number` | `i64` | 回调会得到的编号，供插件识别。 |

结果： `bool`. 是否有命令正在运行并已接收。

## command_check

某行能否运行：将要运行它的一方是否有第一个词所指的命令，以及其余部分有何问题，与 `command_run_now` 的判断相同。不会运行任何内容，也不会告知任何人。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `from` | `bytes` | 由谁运行，与 `command_run_now` 相同；玩家则用 `player`（句柄）。 |
| `line` | `str` | 命令，不含开头的 `/`。 |

结果： `bytes`. 一个 NBT compound：`known` 表示是否可用；该行无法读取时有 `fault`，说明问题所在。命令不存在或不完整时，`unknown` 是会告知对方的文本组件。
