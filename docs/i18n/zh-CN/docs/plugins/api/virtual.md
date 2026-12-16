---
title: Virtual objects
description: The calcite_v1 functions in the virtual group.
---

# Virtual objects

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

Packet-only objects shown to chosen players.

## virtual_create

Creates a packet-only object, shown to no one yet.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | What it is. |
| `spec` | `bytes` | Its contents as an NBT compound, in the shape the virtual objects guide gives for its kind. |

结果： [`handle:virtual_object`](README.md#handles). The object.

## virtual_update

Changes a packet-only object, resending it to the players who see it.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `spec` | `bytes` | The changed fields, as an NBT compound. |

成功时返回 0。

## virtual_show

Shows a packet-only object to a player.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

成功时返回 0。

## virtual_hide

Hides a packet-only object from a player.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |
| `player` | [`handle:player`](README.md#handles) | The player, in this region. |

成功时返回 0。

## virtual_destroy

Destroys a packet-only object, removing it from every player who sees it.

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | The object. |

成功时返回 0。
