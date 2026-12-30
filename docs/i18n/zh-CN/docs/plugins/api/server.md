---
title: 服务器、时间和随机数
description: 读取游戏时间和在线玩家，向所有人发送消息，并获取重放时保持一致的随机数。
---

# 服务器、时间和随机数

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

游戏时间、每刻的系统时间、玩家目录、广播，以及插件自己的确定性随机流（D44）。

## server_tick

自世界创建以来的刻数，即原版的游戏时间。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_tick(uint64_t ctx, int64_t* out);
```

结果： `i64`. 游戏时间。

## server_now_millis

在本刻开始时读取一次并记入输入日志的系统时间。因此同一刻内各调用方看到的时间相同，`--replay` 也能重现该时间（D44）。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_now_millis(uint64_t ctx, int64_t* out);
```

结果： `i64`. 自 Unix 纪元以来的毫秒数。

## server_players

本刻开始时的玩家目录，按固定顺序排列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 12 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_players(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layouts:PlayerInfo`](types.md#playerinfo). 每位在线玩家对应一条记录。

## server_broadcast

向所有在线玩家或拥有指定权限的在线玩家发送系统消息。消息在同一刻的屏障处分发。处理 `plugin_broadcast` 时返回 `denied`，包括处理器调用的服务。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 13 | 1.0 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_broadcast(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, const uint8_t* permission_ptr, size_t permission_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `bytes` | 采用 NBT 文本组件的消息。 |
| `permission` | `str` | 玩家所需的权限节点；留空则发送给所有玩家。 |

成功时返回 0。

## server_protocol

服务器使用的协议版本。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 14 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_protocol(uint64_t ctx, uint32_t* out);
```

结果： `u32`. 协议版本号。

## server_game_version

服务器运行的 Minecraft 版本，例如 `26.4`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 15 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_game_version(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 版本名称。

## random_u64

插件在本区域、全局实例或本区块阶段的随机流中的下一个值。种子以确定性方式设定（D44）。对于带有 `follows = "paper"` 的插件，该值改为来自系统的一个无人能推算出的秘密。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 16 | 1.0 | region, global, worldgen, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_random_u64(uint64_t ctx, uint64_t* out);
```

结果： `u64`. 64 个随机位。

## random_bytes

取自与 `random_u64` 相同的随机流的字节。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 17 | 1.0 | region, global, worldgen, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_random_bytes(uint64_t ctx, uint32_t len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `len` | `u32` | 字节数。 |

结果： `bytes`. `len` 个随机字节。

## server_worlds

所有已加载的世界及其建筑高度，主世界排在最前。世界的名称用 `world_name` 获取。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 278 | 1.20 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： [`layouts:WorldInfo`](types.md#worldinfo). 每个世界一条记录。

## server_online_mode

服务器是否向 Mojang 验证玩家账号，即 `online-mode`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 292 | 1.20 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_online_mode(uint64_t ctx);
```

是则返回 1，否则返回 0。

## server_max_players

服务器最多容纳多少玩家，即 `max-players`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 293 | 1.20 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_max_players(uint64_t ctx);
```

返回数量。 玩家数上限。

## server_level_name

世界文件夹的名称，即 `level-name`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 294 | 1.20 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_level_name(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 名称，例如 `world`。

## server_plugins

按加载顺序列出已启用的插件。新版本接管后才会出现在列表中。列表超过 1 MiB 时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 487 | 1.103 | region, global, net, server, live | `messaging` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_plugins(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 每行一组 `id version`，不含构建元数据。请跳过一行中在此之后的内容，后续版本可能会增加。没有启用的插件时为空。

## server_ticking_worlds

本次调用是否发生在服务器执行某个世界的世界刻的过程中，不论是哪个世界。冻结的刻也算在内。嵌套调用看到的阶段相同。`tick_start` 和 `tick_end` 都在此阶段之外执行。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 499 | 1.121 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_ticking_worlds(uint64_t ctx);
```

是则返回 1，否则返回 0。

## server_pause_hold

设置本插件是否阻止空服自动暂停。仅可在 `on_load`、全局命令或全局任务中调用，否则返回 `wrong_phase`。在 `live` 插件的命令中也会返回该值，这类插件可以改为安排一个全局任务。仅成功调用中的最后一次请求生效。命令未知或报告失败时不会改变状态。插件停用或被替换时会撤销请求。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 500 | 1.123 | global, server, live | `pause_hold` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_pause_hold(uint64_t ctx, uint32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ticks` | `u32` | 保持运行的服务器刻数，或 `PauseHold` 中的值。它会替换本插件上一个请求的剩余部分，不影响其他插件的请求。 |

成功时返回 0。

## server_paused

返回服务器最近一次判断是否因无人在线而暂停的结果。读取该值不会改变倒计时。保持运行的请求从下一次判断起生效。该值与 `/tick freeze` 无关。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 501 | 1.123 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_paused(uint64_t ctx);
```

是则返回 1，否则返回 0。

## network_servers

此服务器所在群组服的各台服务器，包括其自身，按 `network.toml` 中的顺序排列。不属于群组服的服务器返回空列表。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 510 | 1.136 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_network_servers(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个无名 NBT 列表，每台服务器对应一个复合标签：字符串 `id` 和 `name`，以及字节 `entry` 和 `here`，新玩家进入的服务器和此服务器分别为 1。

## plugin_description

读取已启用插件的说明，并根据当前启用的版本检查依赖项。重载时，旧说明会一直保留到新版本接管为止。 ID 无效时返回 `bad_argument`，插件不存在或未启用时返回 `not_found`。 最多支持 128 个依赖项和 512 次版本比较。检查的文本和结果各有 64 KiB 的上限。超出限制时返回 `budget_exceeded`，`server_plugins` 仍然可用。插件在 `on_load` 中还不能读取自己的新说明。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 540 | 1.155 | region, global, net, server, live | `messaging` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_plugin_description(uint64_t ctx, const uint8_t* plugin_ptr, size_t plugin_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `plugin` | `str` | 插件的精确 ID。 |

结果： `bytes`. 单个未命名的 NBT 复合标签。字符串 `id`, `name`, `version`。两个长整型值 `api_major`, `api_minor`。可选字符串 `mc_version`。字节标志 `reloadable`。按 ID 排序的复合标签列表 `dependencies` (`id`, `soft`, `state`)。`state` (取值为以下之一 `absent`, `mismatch`, `matched`)。以后的版本可能增加新的状态。

## server_build

读取当前服务器的游戏、协议和 API 版本，以及编译时写入的公开发布信息。本地构建可能没有这些信息。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 541 | 1.155 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_build(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个未命名的 NBT 复合标签。字符串 `channel` 和 `game_version`，int 值 `protocol`，long 值 `api_major` 和 `api_minor`，以及可选字符串 `tag`、`commit`、`commit_time` 和 `base_time`。`channel` 为 `release`、`nightly`、`maintenance`、`custom` 或 `dev`，以后的版本可能增加新的值。`tag` 是 `v1.1.0` 这样的发布标签，`commit` 是完整的提交哈希，时间为 UTC，例如 `2026-12-25T03:27:28Z`。

## scoreboard_read

世界记分板的当前状态，不含本次调用请求的更改：即游戏保存它所用的 NBT 复合标签，包含 `Objectives`、`PlayerScores`、`DisplaySlots` 和 `Teams`，为空的会省略。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1508 | 1.900 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scoreboard_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 记分板。

## scoreboard_change

在调用结束后按给定顺序更改世界的记分板，与 `/scoreboard` 和 `/team` 相同，但不通知任何人。无法进行的更改（例如不存在的目标的分数）会被跳过。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1509 | 1.900 | global, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_scoreboard_change(uint64_t ctx, const uint8_t* changes_ptr, size_t changes_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `changes` | `bytes` | 由复合标签组成的 NBT 列表，每个都有 `op`，形式见玩家指南。 |

成功时返回 0。

## access_read

决定谁可以加入以及可以做什么的列表之一，不含本次调用请求的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1510 | 1.900 | region, global, net, server, live | `moderation` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_access_read(uint64_t ctx, uint32_t list, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | 列表。 |

结果： `bytes`. 由复合标签组成的 NBT 列表。管理员有 `uuid`、`name`、`level` 和 `bypass`；白名单中的玩家有 `uuid` 和 `name`；封禁有 `uuid` 和 `name`，或者 `ip`，以及 `created` 和 `source`，如有还包括 `expires` 和 `reason`。时间为自 1970 年起的毫秒数。

## access_change

在调用结束后更改其中一个列表并保存。不会通知任何人，也不会断开在线玩家：那由 `player_kick` 完成。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1511 | 1.900 | global, server, live | `moderation` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_access_change(uint64_t ctx, uint32_t list, const uint8_t* entry_ptr, size_t entry_len, uint32_t add);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `list` | [`enum:AccessList`](types.md#accesslist) | 列表。 |
| `entry` | `bytes` | 与 `access_read` 给出的形式相同的 NBT 复合标签。`uuid` 或 `ip` 表示属于谁，其余可以省略。 |
| `add` | `bool` | 是添加（覆盖已有的），还是移除。 |

成功时返回 0。

## server_settings

服务器当前使用的设置，以 `server.properties` 中的名称表示。服务器启动后，命令或管理 API 可能已更改其中某项。包含原版的所有设置，但不包括密码、密钥等内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1512 | 1.900 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 一个 NBT 复合标签：开关类设置为 byte，数值为 int，其余为字符串。在服务器开始监听之前，`server-port` 为 0。

## server_set_setting

在调用结束后更改一项设置及其效果，并像管理 API 一样写入 `server.properties`。对于服务器运行时无法更改的设置返回 `not_found`，对于不允许的值返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1513 | 1.900 | global, server, live | `console` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_set_setting(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 它在 `server.properties` 中的名称，例如 `max-players` 或 `white-list`。 |
| `value` | `bytes` | 值，形式与 `server_settings` 给出的相同。 |

成功时返回 0。

## server_data_version

游戏为其存档数据格式所用的编号，随版本递增：26.4.1 为 5141。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1515 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_data_version(uint64_t ctx, int32_t* out);
```

结果： `i32`. 编号。

## server_data_packs

服务器找到的数据包，以及其中哪些已启用，与 `/datapack list` 所列相同。一个含两个列表的 NBT compound。`packs` 按 ID 顺序为每个包提供一个 compound：`id`，作为文本组件的 `title` 和 `description`，该命令显示它时用的文本 `shown`，`source`（`built_in`、`feature`、`world` 或 `plugin`），`compatibility`（`compatible`、`too_old`、`too_new` 或 `unknown`），以及它需要的功能标志 `features`。`enabled` 按加载顺序列出已启用的包的 ID。要启用或禁用某个包，请用 `command_run_console` 运行 `datapack`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1641 | 1.900 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_data_packs(uint64_t ctx, uint32_t refresh, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `refresh` | `bool` | 是否先像 `/datapack list` 那样重新查找数据包。只有服务器作用域可以这样做，其他作用域返回 `wrong_scope`。已不存在的包随之变为禁用，其余在下次重新加载之前不变。 |

结果： `bytes`. 数据包，一个 NBT compound。

## server_time_zone

服务器所在机器的时区在 tz 数据库中的名称，例如 `Europe/Oslo`。供显示时刻或等待某一时刻的插件使用。时区与 UTC 的差值在一年中会变化，因此请按所需的时间点查询。机器未提供时为 `UTC`。它在服务器启动时读取并记入输入日志，因此 `--replay` 得到相同的名称。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 1670 | 1.900 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_server_time_zone(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. 名称，例如 `Europe/Oslo`。
