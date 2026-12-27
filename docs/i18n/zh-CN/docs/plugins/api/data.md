---
title: 持久数据和会话数据
description: 在玩家、实体、区块、世界或整个服务器上保存数据，并在重启后读回。
---

# 持久数据和会话数据

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

由宿主存储、按玩家、实体、区块、世界或全局实例划分的 NBT 记录，随世界保存并记入救援日志（D36）。

## data_read

读取存储记录。字节由宿主持有，随所有者跨区域移动，重载后仍保留。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | 记录归属的对象类型。 |
| `key` | `u64` | 所有者的句柄，0 表示全局实例。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 持久数据或会话数据。 |
| `name` | `str` | 记录名称，例如保存它的类型。 |

结果： `bytes`. 作为 NBT 复合标签返回的记录；尚无记录时为空。

## data_write

写入记录。记录随世界自动保存，并写入救援日志。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | 记录归属的对象类型。 |
| `key` | `u64` | 所有者的句柄，0 表示全局实例。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 持久数据或会话数据。 |
| `name` | `str` | 记录名称。 |
| `nbt` | `bytes` | 采用 NBT 复合标签的记录。 |

成功时返回 0。

## data_remove

删除存储的记录。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | 记录归属的对象类型。 |
| `key` | `u64` | 所有者的句柄，0 表示全局实例。 |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | 持久数据或会话数据。 |
| `name` | `str` | 记录名称。 |

成功时返回 0。

## player_data_read

无需玩家在线即可读取调用插件自己的玩家持久化记录。不读取会话数据。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家的 UUID。 |
| `name` | `str` | 记录名称。 |

结果： `bytes`. NBT 复合标签形式的记录，不存在时为空。

## player_data_write

写入调用插件自己的玩家持久化记录，即使该 UUID 从未加入过服务器。不会创建玩家档案或会话。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家的 UUID。 |
| `name` | `str` | 记录名称。 |
| `nbt` | `bytes` | NBT 复合标签形式的记录。 |

成功时返回 0。
