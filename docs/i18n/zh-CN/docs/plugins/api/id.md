---
title: 命名空间 ID
description: calcite_v1 的 ID 相关函数。
---

# 命名空间 ID

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

在加载时将命名空间 ID 解析为运行时句柄。这样，编译后的插件不会写死原版数字 ID，更新 Minecraft 后也不需要重新编译。

## id_resolve

在原版或插件的注册表中解析命名空间 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 18 | 1.0 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_resolve(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | 注册表。 |
| `name` | `str` | ID，例如 `minecraft:diamond_sword`。 |

结果： [`handle:registry_entry`](README.md#handles). 注册表条目。

## id_name

获取注册表条目的命名空间 ID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 19 | 1.0 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_name(uint64_t ctx, uint64_t entry, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | 注册表条目。 |

结果： `str`. 命名空间 ID。

## id_in_tag

注册表条目是否在某个标签中，以数据包当前的定义为准。不存在的标签中没有任何条目。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 20 | 1.0 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_id_in_tag(uint64_t ctx, uint64_t entry, const uint8_t* tag_ptr, size_t tag_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `entry` | [`handle:registry_entry`](README.md#handles) | 注册表条目。 |
| `tag` | `str` | 标签，例如 `minecraft:logs`，不带 `#`。 |

是则返回 1，否则返回 0。

## block_state_resolve

解析以命令语法书写的方块状态。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 21 | 1.0 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_state_resolve(uint64_t ctx, const uint8_t* state_ptr, size_t state_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `str` | 方块状态，例如 `minecraft:chest[facing=north]`。省略的属性取默认值。 |

结果： `u32`. 运行时方块状态 ID，仅在本次服务器运行期间有效。

## block_state_name

将方块状态写成包含方块及其所有属性的字符串。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 22 | 1.0 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_block_state_name(uint64_t ctx, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `state` | `u32` | 运行时方块状态 ID。 |

结果： `str`. 方块状态，例如 `minecraft:chest[facing=north,type=single,waterlogged=false]`。

## tag_entries

标签中的条目，以数据包当前的定义为准。没有该标签时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.21 | region, global, worldgen, net, storage, server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_tag_entries(uint64_t ctx, uint32_t registry, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | 该标签所属的注册表。 |
| `tag` | `str` | 标签，例如 `minecraft:logs`，不带 `#`。 |

结果： `bytes`. 一个 NBT 列表，按标签的顺序列出每个条目的 ID。
