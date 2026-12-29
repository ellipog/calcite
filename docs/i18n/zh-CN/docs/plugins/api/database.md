---
title: 数据文件夹中的数据库
description: 打开插件数据文件夹中的 SQLite 数据库，读取和更改其中的内容。
---

# 数据文件夹中的数据库

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件数据文件夹中的 SQLite 数据库，与 SQLite 自身的接口一样，每次调用完成一个操作。它供自带数据库驱动的代码使用，例如从 Java 转换来的插件。`async_sql` 更简单，也不会拖慢 tick。SQL 无法访问该文件夹之外的文件：单独传给 `database_run` 的 `ATTACH` 接受文件夹内的路径，其他 `ATTACH` 与 `VACUUM INTO` 一样，只接受内存中的数据库。每次调用都返回一个回复，开头是 33 个小端字节：SQLite 的结果代码（`i32`）、标志（`u8`：1 表示有未结束的事务，2 表示调用失败是因为 SQLite 本应等待一个锁，该锁可能由插件的另一个连接持有，4 表示调用在 tick 之外继续）、`changes()`、`total_changes()` 和最后插入行的 ID（各为 `i64`），以及 SQLite 错误说明的长度（`u32`），说明位于回复末尾。SQLite 的错误也以这种回复返回。调用失败时，数据库或语句不存在返回 `bad_handle`；路径在文件夹之外返回 `denied`；超出数据文件夹的上限返回 `budget_exceeded`。这些调用花费的时间不计入插件的预算。

## database_open

打开数据库，或新建数据库。它所在的文件夹必须已存在。一个插件最多可以打开 64 个，它们随插件一起关闭。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `path` | `str` | 文件；留空表示内存中的数据库。 |
| `flags` | `u32` | SQLite 的标志：1 表示只读，2 表示读写，4 与 2 一起使用时会新建缺少的文件。0 等同于 6。 |

结果： `bytes`. 包含数据库编号（`u32`）的回复，供其他调用使用。

## database_close

关闭数据库并丢弃它的语句。未结束的事务会回滚。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `database` | `u32` | 数据库。 |

结果： `bytes`. 回复。

## database_run

执行一段文本中的所有语句，不返回它们的行。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `database` | `u32` | 数据库。 |
| `sql` | `bytes` | UTF-8 编码的语句。 |
| `later` | `bool` | 耗时较长时（例如等待磁盘的提交）是否可以在 tick 之外继续。这时回复带有标志 4 和供 `database_result` 使用的编号（`u32`），对该数据库的其他调用会等它完成。原生插件的调用从不这样做。 |

结果： `bytes`. 包含文本中已处理字节数（`u32`）的回复；如果有语句失败，则到该语句之前为止。

## database_prepare

编译一段文本中的第一条语句。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `database` | `u32` | 数据库。 |
| `sql` | `bytes` | UTF-8 编码的语句。 |

结果： `bytes`. 回复，包含语句的编号（`u32`，文本中没有语句时为 0），然后是参数个数（`u32`）、是否只读（`u8`）、行的列数（`u32`）和每列的名称，名称前是其长度（`u32`）。

## database_step

执行语句，直到结束或已给出足够的行。可能还有更多行时，回复的代码为 SQLite 的 100，结束时为 101。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `statement` | `u32` | 语句。 |
| `start` | `bool` | 是否使用 `values` 中的值重新开始。否则从停下的地方继续。 |
| `values` | `bytes` | 每个参数一个值：先用一个字节说明类型，然后是值。0 是 null，1 是整数（`i64`），2 是小数（`f64`），3 是文本，4 是 blob，后两者先写长度（`u32`）。 |
| `most` | `u32` | 行的总字节数超过此值后，在该行之后停下，因此 0 表示一行。 |
| `later` | `bool` | 耗时较长时（例如等待磁盘的提交）是否可以在 tick 之外继续。这时回复带有标志 4 和供 `database_result` 使用的编号（`u32`），对该数据库的其他调用会等它完成。原生插件的调用从不这样做。 |

结果： `bytes`. 回复，包含行的列数和行数（各为 `u32`），然后是每行的值，格式与 `values` 相同。小数后面是 SQLite 对它的文本表示，前面有其长度（`u32`）。

## database_reset

让语句回到开头并放开锁，或丢弃语句。回复的代码是其上一步失败的原因，没有失败则为 0。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `statement` | `u32` | 语句。 |
| `drop` | `bool` | 是否丢弃它。 |

结果： `bytes`. 回复。

## database_set

更改数据库连接的一项设置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `database` | `u32` | 数据库。 |
| `setting` | `u32` | 0 表示等待其他程序的锁的毫秒数，1 表示停止正在执行的语句，16 及以上表示 SQLite 的限制，即它在 SQLite 中的编号加 16。 |
| `value` | `i64` | 新的值。负值不做任何更改。 |

结果： `bytes`. 包含原来的值（`i64`）的回复。

## database_columns

说明语句各行的列来自哪里。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `statement` | `u32` | 语句。 |

结果： `bytes`. 回复，包含列数（`u32`），以及每列的标志（`u8`：1 表示不能为 null，2 表示主键，4 表示自动递增）、创建时的类型和所属的表，后两者前面有长度（`u32`）。不是直接来自表的列，这些内容为空。

## database_copy

像 SQLite 的备份那样，把数据库复制到数据文件夹中的文件，或把这样的文件复制到数据库。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `database` | `u32` | 数据库。 |
| `name` | `str` | 连接中的哪个数据库，例如 `main`。 |
| `path` | `str` | 文件。 |
| `restore` | `bool` | 是否从文件复制到数据库。 |

结果： `bytes`. 包含已复制页数（`u32`）的回复。

## database_result

返回在 tick 之外继续的调用的回复，仅一次。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | 不绑定协议版本 |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `call` | `u32` | 调用的编号。 |
| `wait` | `bool` | 是否等它完成，这会拖慢 tick。 |

结果： `bytes`. 调用的回复；仍在进行时，再次返回带标志 4 的回复。
