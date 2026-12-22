---
title: 调用宿主
description: 每个插件都会用到的调用：日志、调用的输入和输出、游戏时间、随机数、命名空间 ID 和文本。
---

# 调用宿主

每个上下文只有其作用域接受的调用。表中注明了哪些作用域没有某个调用，以及它在所属作用域中何时失败。每个调用都是上下文上的方法，名称与函数相同：`ctx.server_tick()`、`ctx.id_resolve(...)`。

## 示例 {#example}

全局实例每分钟记录一次游戏时间和在线玩家数，然后从插件自己的随机数流中随机选出一名玩家。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` 读取由宿主以确定方式设定种子的随机数流，因此 `--replay` 会选出同一名玩家。凡是会改变游戏的内容，都应使用它，而不是系统的随机数。

## 核心 {#core}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `abi_version` | 宿主的 ABI 版本，`major << 16 \| minor`。 | |
| `has_feature` | 宿主是否提供某项功能，如 `FEATURE_ASYNC_IO`。 | |
| `has_capability` | 插件是否获授予某项能力，如 `CAP_FILES`。 | |
| `last_error` | 本处理函数中上一次失败调用的原因（文字），或空字符串。 | |
| `log` | 以某个 `LOG_LEVEL_*` 级别，在插件 ID 下向服务器日志写入一行。 | 单个处理函数中超过 128 行或 64 KiB 时返回 `budget_exceeded`。 |
| `plugin_id` | `plugin.toml` 中的插件 ID。 | |
| `invocation_input` | 宿主传给本次调用的字节。属性会替你读取。 | |
| `invocation_output` | 设置本次调用的结果，如提供者操作的答复。属性会替你设置。 | |
| `scratch_read` | 插件唯一的临时缓冲区的一部分，即 SDK 在加载时发布的目标表。它是只读的，保留到插件卸载。SDK 会读取它。 | 读取其他任何缓冲区时返回 `bad_handle`。 |
| `scratch_free` | 在处理函数结束前释放临时缓冲区。 | |
| `take_result` | 超出调用所给缓冲区长度的结果。SDK 会调用它并扩大缓冲区。 | 没有保存任何结果时返回 `not_found`。 |

## 时间与随机数 {#time-and-randomness}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `server_tick` | 自世界创建以来的游戏刻数，即原版的游戏时间。 | 在世界生成工作线程上返回 `unsupported`。 |
| `server_now_millis` | 自 Unix 纪元以来的毫秒数，在游戏刻开始时读取一次并录制，因此同一游戏刻内的所有调用方看到相同的时间。世界生成中不可用。 | |
| `server_players` | 游戏刻开始时每名在线玩家的 `PlayerInfo`，顺序固定。世界生成中不可用。 | 在宿主没有玩家目录的地方（如加载期间）返回 `wrong_phase`。 |
| `server_broadcast` | 向控制台和所有在线玩家发送系统消息，也可只向拥有指定权限的玩家发送。仅在 region 和 global 作用域中可用。 | 字节不是文本组件，或权限不是有效节点时返回 `bad_argument`。 |
| `server_protocol` | 服务器使用的协议版本。 | |
| `server_game_version` | Minecraft 版本，如 `26.4.1`。 | |
| `random_u64` | 来自插件在本区域、全局实例或本区块阶段中自己的随机数流的 64 位数据。net 作用域中不可用。 | |
| `random_bytes` | 从同一随机数流中取出 `len` 个字节。net 作用域中不可用。 | 超过 65,536 字节时返回 `bad_argument`。 |

## ID 与文本 {#ids-and-text}

注册表由 `REGISTRY_*` 常量指定。`id_resolve` 返回的句柄在服务器运行期间一直有效。请在加载时解析名称并保留句柄。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `id_resolve` | 注册表中某个命名空间 ID（如 `minecraft:stone`）的句柄。 | `not_found` |
| `id_name` | 句柄对应的命名空间 ID。 | `bad_handle` |
| `id_in_tag` | 某个条目是否属于某个标签（以数据包当前的定义为准）。 | `unsupported`，但 [`"feature"` 提供者](worldgen.md#feature-types)调用中的方块除外。 |
| `block_state_resolve` | 以命令写法表示的方块状态（如 `minecraft:oak_stairs[facing=east]`）的运行时 ID。省略的属性取默认值。 | 方块不存在时返回 `not_found`。文本无法读取时返回 `bad_argument`。加载期间，状态尚未给出的自定义方块返回 `wrong_phase`。 |
| `block_state_name` | 写出所有属性的方块状态（如 `minecraft:chest[facing=north,type=single,waterlogged=false]`）。 | 超出最后一个状态时返回 `bad_argument`。 |
| `text_parse` | 由标记（如 `<green>Hi <bold>{name}`）生成的文本组件，格式为 NBT。`kit.Text.parse` 对其进行了封装。 | 在世界生成工作线程上返回 `unsupported`。 |
| `text_plain` | 组件的纯文本，其中的翻译使用英文，与服务器日志中的写法相同。对于原版没有的键，返回组件的后备文本，没有后备文本则返回键本身。服务器启动加载插件时尚未读取原版的文本，因此翻译总是返回其后备文本或键。 | 字节不是文本组件时返回 `bad_argument`。在世界生成工作线程上返回 `unsupported`。 |

宿主尚未实现：`server_protocol`、`server_game_version`。它们返回 `unsupported`。

签名、作用域和数据布局见参考文档（英文）：[核心](../../../../../docs/plugins/api/core.md)、[服务器、时间与随机数](../../../../../docs/plugins/api/server.md)、[命名空间 ID](../../../../../docs/plugins/api/id.md) 和[文本](../../../../../docs/plugins/api/text.md)。
