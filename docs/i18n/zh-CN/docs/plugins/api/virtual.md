---
title: 虚拟对象
description: 向指定玩家显示全息文字、假方块和其他对象，而不改变世界。
---

# 虚拟对象

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

只通过数据包向指定玩家显示的对象。

## virtual_create

创建仅通过数据包呈现的对象，暂不向任何玩家显示。服务器没有该世界时返回 `not_found`，在 `mob_ai` 调用中返回 `wrong_phase`，超过本插件的 4096 个对象或所有插件的对象共用的 128 MiB 时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | 对象的类型。 |
| `spec` | `bytes` | 对象的内容，采用 NBT 复合标签，格式见虚拟对象指南中相应类型的说明。 |

结果： [`handle:virtual_object`](README.md#handles). 对象。

## virtual_update

修改仅通过数据包呈现的对象，并向能看到它的玩家重新发送。省略的字段保持不变，但对话框除外，其整个规格会被替换。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | 对象。 |
| `spec` | `bytes` | 变更的字段，以 NBT 复合标签表示。 |

成功时返回 0。

## virtual_show

向某位玩家显示仅通过数据包呈现的对象。重复显示不起作用。超过一名玩家可见的上限，或另一名玩家正在查看该对话框时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | 对象。 |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

成功时返回 0。

## virtual_hide

对某位玩家隐藏仅通过数据包呈现的对象。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | 对象。 |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

成功时返回 0。

## virtual_destroy

销毁仅通过数据包呈现的对象，并从所有能看到它的玩家那里移除。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | 对象。 |

成功时返回 0。

## pause_dialog_set

设置此插件在暂停界面中为此后加入的玩家显示的对话框，或将其移除。客户端会自行打开它：点击以对话框的 `external_title` 命名的按钮，或按快捷操作键。如果那里还有数据包或其他插件的对话框，则由一个按钮通往全部对话框。请在 `server_started` 中设置，此时还没有人能加入；实时重载会将其移除，之后需重新设置。对于原版无法读取的对话框返回 `bad_argument`；在服务器启动期间、世界尚无注册表时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `dialog` | `bytes` | 对话框，为未命名的 NBT 复合标签，字段与数据包中的对话框相同；留空表示没有。 |

成功时返回 0。

## dialog_show

按原版的形式向玩家显示一个对话框，取代已打开的对话框。插件不会得知玩家点击了什么：按钮执行对话框中写明的操作，例如以玩家身份运行命令。若需要回答，请使用 `virtual_create` 的 `dialog`。对于原版无法读取的对话框返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `dialog` | `bytes` | 对话框，为未命名的 NBT 复合标签，字段与数据包中的对话框相同。 |

成功时返回 0。
