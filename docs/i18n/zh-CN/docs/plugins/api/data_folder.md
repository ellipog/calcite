---
title: 数据文件夹
description: 在 plugins/ 中的一个文件夹里读取、写入、列出、重命名和删除文件。
---

# 数据文件夹

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

`plugins/` 中可即时读写的一个文件夹。路径相对于该文件夹，名称之间用 `/` 分隔。如果 `plugin.toml` 中的 `data_folder` 是列表，路径以文件夹名称开头。调用失败时，文件或途经的文件夹不存在返回 `not_found`；路径在文件夹之外或被系统拒绝返回 `denied`；超出调用次数或字节数上限返回 `budget_exceeded`；其他情况返回 `io_error`。随后可用 `last_error` 获取文字说明。这些调用花费的时间不计入插件的预算。

## data_folder_read

读取整个文件。超过 16 MiB 的文件返回 `io_error`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件。 |

结果： `bytes`. 文件内容。

## data_folder_write

替换整个文件，或新建文件。内容先写在文件旁边，再重命名覆盖原文件，因此崩溃后留下的要么是旧文件，要么是新文件。文件所在的文件夹必须已存在。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件。 |
| `data` | `bytes` | 要写入的内容，最多 16 MiB。 |

成功时返回 0。

## data_folder_append

在文件末尾追加内容，或新建文件。文件所在的文件夹必须已存在。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件。 |
| `data` | `bytes` | 要追加的内容，最多 16 MiB。 |

成功时返回 0。

## data_folder_stat

返回路径是文件还是文件夹、其大小以及最后修改时间。路径不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 路径；留空表示数据文件夹本身。 |

结果： [`layout:DataFolderStat`](types.md#datafolderstat). 该路径的信息。

## data_folder_list

列出文件夹中的名称，按字节排序。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件夹；留空表示数据文件夹本身。 |

结果： `str`. 以零字节分隔的名称；空文件夹返回空内容。

## data_folder_make

创建文件夹以及途经的所有缺失文件夹。新建成功返回 1，已存在返回 0。途中有文件阻挡时返回 `io_error`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件夹；留空表示数据文件夹本身。 |

是则返回 1，否则返回 0。

## data_folder_remove

删除文件或空文件夹。非空文件夹返回 `io_error`，数据文件夹本身返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件或文件夹。 |

成功时返回 0。

## data_folder_rename

在数据文件夹内移动文件或文件夹。文件会替换新路径上的文件。文件夹只能移到空闲路径，否则返回 `io_error`。目标所在的文件夹必须已存在。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `from` | `str` | 要移动的内容。 |
| `to` | `str` | 新路径。 |

成功时返回 0。

## data_folder_space

返回文件或文件夹所在磁盘的大小和空闲空间。数据文件夹本身在创建之前就有结果；其他路径上什么都没有时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 路径；为空表示数据文件夹本身。 |

结果： [`layout:DataFolderSpace`](types.md#datafolderspace). 磁盘空间。

## data_folder_set_modified

设置文件或文件夹的最后修改时间，不改变其内容。可用的路径与 `data_folder_write` 相同。什么都没有时返回 `not_found`，文件为只读时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件或文件夹。 |
| `modified` | `i64` | 时间，自 1970 年起的毫秒数。 |

成功时返回 0。

## world_folder_stat

返回服务器世界文件夹中的路径是文件还是文件夹、其大小以及最后修改时间。供像 Bukkit 插件那样查找世界的插件使用：`dimensions/minecraft/the_nether` 是下界的文件夹。已打开的世界即使尚未保存任何内容，也有 `region`、`entities`、`poi` 和 `data` 文件夹；由插件创建且已关闭的世界也是如此。在 `dimensions` 之外，只返回直接位于该文件夹中的内容。不提供文件的内容。路径不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 680 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 路径；留空表示世界文件夹本身。 |

结果： [`layout:DataFolderStat`](types.md#datafolderstat). 该路径的信息。

## world_folder_list

列出服务器世界文件夹内某个文件夹中的名称，按字节排序，规则与 `world_folder_stat` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 681 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件夹；留空表示世界文件夹本身。 |

结果： `str`. 以零字节分隔的名称；空文件夹返回空内容。
