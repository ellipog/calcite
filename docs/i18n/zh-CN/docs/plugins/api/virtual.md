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
