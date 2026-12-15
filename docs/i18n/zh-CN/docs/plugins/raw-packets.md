---
title: 原始数据包和模组客户端
description: 拦截客户端发送的数据包、自定义负载通道、配置任务，以及为模组客户端重映射注册表。
---

# 原始数据包和模组客户端

这些调用在游戏刻之前和之外作用于客户端的连接：客户端发送的数据包、自定义负载、玩家进入之前运行的配置任务，以及发送给客户端的 ID。客户端模组的服务端移植版用它们检测模组、检查其版本并同步其注册表。原始数据包调用按数据包在某一协议版本中的编号指定数据包，因此使用它们的插件会绑定到该版本。没有任何注册时，网络的行为与原版完全相同。

## 示例 {#example}

某个模组公布通道 `hello_mod:version`。拥有该模组的客户端在配置期间会收到服务器端的模组版本。

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, Connection, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "hello_mod", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    // Each connection runs the task once in configuration, after the registries are synced.
    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK {
            return none
        }
        let ctx = NetCtx { token: token }
        let current = Connection { raw: 0x0900000000000000 }
        if announced(data, "hello_mod:version") {
            if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                return some(e.code)
            }
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, true, []) {
            return some(e.code)
        }
        return some(0)
    }
}

// The task's input is the channels the client announced, joined by NUL bytes.
fn announced(data: List<u8>, channel: str) -> bool {
    let text = String.from_utf8(data.copy()) ?? String()
    for c in text.split("\u{0}") {
        if c == channel {
            return true
        }
    }
    return false
}
```

插件在 `plugin.toml` 中申请 `modded_clients`，由管理员在 `plugins/capabilities.toml` 中授予。拥有该模组的客户端会收到一个字节，即服务器端的模组版本，所有客户端随后都会继续进入游戏。SDK 目前还没有用于 net 调用的属性，因此该组件手动实现 `Part`。

## net 作用域 {#the-net-scope}

数据包、配置任务和自定义负载调用在 net 作用域中运行，使用 `NetCtx`，在网络线程处理连接时运行。它们位于所有区域之外：参考文档中未列出 net 作用域的调用（如任何世界、实体或物品栏调用）会以 `wrong_scope` 失败。玩家查找可用，针对的是游戏刻开始时在线的玩家。

在 net 调用中，句柄 `Connection { raw: 0x0900000000000000 }` 指代本次调用所针对的连接。该连接自己的有效句柄也可以使用。其他任何连接都会以 `stale_handle` 失败。

替换、发送、完成的任务和重映射在调用期间收集，在调用返回时应用到连接上。如果调用返回负数状态或出错，这些都不会应用，配置任务对应的客户端会被拒绝。

客户端发送的每个数据包都会触发 net 调用。它使用插件的客户端预算而不是游戏刻预算，只有它自己超出游戏刻预算时才算出错。它的时间计入该客户端在这个游戏刻中可用的时间，一旦该客户端的调用超出这部分，它的其他数据包会按顺序等到之后的游戏刻：见[洪泛](events.md#floods)。

## 能力和功能 {#capabilities-and-features}

| 调用 | 能力 | 功能 |
| --- | --- | --- |
| `packet_intercept`、`packet_read`、`packet_replace`、`packet_cancel`、`packet_send`、`handshake_read`、`handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`、`custom_payload_send`、`config_task_register`、`config_task_finish`、`registry_remap` | `modded_clients` | `modded_clients` |

这两种能力都不会在申请后授予。缺少相应能力的调用以 `missing_capability` 失败。宿主只向在 `plugin.toml` 中列出其所针对协议的插件提供 `raw_packets` 功能，因此没有该列表时，原始数据包调用会以 `unsupported` 失败。

## 数据包 ID 和协议版本 {#packet-ids-and-protocol-versions}

数据包 ID 是该数据包在其协议状态的数据包列表中的编号，而这些编号会随 Minecraft 版本变化：同一个 ID 在另一个版本中指代不同的数据包。Calcite 使用协议 778，即 Minecraft 26.4。读取、替换或构建数据包的插件要列出它所处理的协议：

```toml
protocol = [778]
```

宿主在加载时检查该列表：列表中不含 778 的插件会被拒绝，不会加载。没有该列表的插件可以加载，但不会获得 `raw_packets` 功能。通道、配置任务和注册表重映射按命名空间 ID 指定内容，因此不需要 `protocol` 列表，并能跨版本继续工作。

## 拦截数据包 {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` 在加载时订阅客户端在某个协议状态中发送的一种数据包：握手（`PROTOCOL_STATE_HANDSHAKE` 和数据包 0，其 ID 在每个版本中都相同），或状态（status）、配置、游戏状态中发往服务器的数据包，按其在此协议版本中的 ID 指定。登录（登录验证的数据包在其中）和发往客户端的数据包会以 `unsupported` 失败。有些数据包仍由 Calcite 处理：

| 数据包 | 拦截它们 |
| --- | --- |
| 配置状态的 `finish_configuration` 和游戏状态的 `configuration_acknowledged` | 以 `denied` 失败。它们让客户端进入另一个状态，这会改变其之后发送内容的读取方式。 |
| 配置和游戏状态的 `keep_alive` 与 `pong`，以及状态（status）和游戏状态的 `ping_request` | 仅在 `PRIORITY_OBSERVE` 可用，其他优先级以 `denied` 失败。服务器靠它们为连接计时。 |

每个数据包都会以 net 作用域中的 `CALL_KIND_PACKET` 调用交给该类型的每个拦截，调用的目标是该订阅。这些调用在网络线程上运行，按客户端发送数据包的顺序、在 Calcite 读取数据包之前运行，并且无论服务器运行多少个区域工作线程，顺序都相同。它们按优先级运行，其次按插件加载顺序，每个拦截看到的都是前一个拦截留下的数据包。取消会丢弃数据包：Calcite 不会读取它，之后的拦截也看不到它。`PRIORITY_OBSERVE` 的拦截能看到数据包，但不能更改它。调用发送的内容在调用返回后发出，早于 Calcite 对该数据包的回应。

替换必须能按 Calcite 的读取方式恰好读作一个该类型的数据包。不能这样读取的替换会被忽略，数据包保持原样，每个拦截第一次这样做时服务器日志会记录一次。Calcite 尚未读取的游戏状态数据包接受任何正文。

对于握手，Calcite 随后在 NUL 字节处拆分主机名，Forge 和 NeoForge 客户端会在那里添加 `FML3` 等标记。Velocity 的现代转发在之后的登录阶段进行，这些调用不会触及它。

拦截与所有 net 调用一样使用插件的客户端预算。它们的时间计入其客户端在这个游戏刻中可用的时间，因此缓慢的拦截会让该客户端之后的数据包等到之后的游戏刻，仍按其发送顺序处理，而其他客户端的数据包不受影响。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | 在加载时订阅一种数据包。返回该订阅。 | 登录和发往客户端的数据包返回 `unsupported`。不存在的状态或方向、超出该状态发往服务器数据包范围的 ID，或超出 `PRIORITY_OBSERVE` 的优先级返回 `bad_argument`。上面列出的数据包返回 `denied`。加载之后调用返回 `wrong_phase`。 |
| `handshake_read()` | 握手的正文，不含长度和 ID：协议版本、主机名、端口和意图，为客户端写入的内容或上一个拦截留下的内容。 | 在握手的数据包调用之外返回 `wrong_phase`。 |
| `handshake_replace(data)` | 替换握手的正文，与代理的转发相同。无法恰好读作一次握手的正文会被忽略，在 `PRIORITY_OBSERVE` 中的任何替换也会被忽略。 | 在握手的数据包调用之外返回 `wrong_phase`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |
| `packet_read()` | 被拦截数据包的正文，不含长度和 ID，为客户端写入的内容或上一个拦截留下的内容。 | 在数据包调用之外返回 `wrong_phase`。 |
| `packet_replace(data)` | 替换被拦截数据包的正文。无法恰好读作一个该类型数据包的正文会被忽略，在 `PRIORITY_OBSERVE` 中的任何替换也会被忽略。 | 在数据包调用之外返回 `wrong_phase`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |
| `packet_cancel()` | 丢弃被拦截的数据包。在 `PRIORITY_OBSERVE` 中会被忽略。 | 在数据包调用之外返回 `wrong_phase`。对握手返回 `denied`。 |
| `packet_send(connection, state, packet, data)` | 发送插件构建的数据包：见[发送数据包](#sending-packets)。 | 见下文。 |

## 发送数据包 {#sending-packets}

`packet_send(connection, state, packet, data)` 向客户端发送插件构建的数据包。`packet` 是它在本协议版本的 `state` 中的 ID，`data` 是它的正文，不含长度和 ID。Calcite 不读取正文，所以客户端读不了的正文会让该客户端断开连接，与任何错误的数据包一样。它与 Calcite 自己的数据包以相同方式发出，与它们一起压缩和加密，连接的注册表重映射也同样作用于它。有三处按原样到达客户端：`explode` 中的粒子和声音、掉落方块的 `add_entity` 中的方块状态，以及 `container_set_data` 的值。

在 net 调用中，它发往调用自己的连接，使用连接的当前状态，在调用返回后发出，与调用的自定义负载保持先后顺序。在区域或全局实例中，它发往处于游戏状态的连接，通过 `player_connection` 给出的有效句柄。成功表示它已排入队列：网络会在下一个游戏刻开始时发送它；如果到那时连接已断开或已离开游戏状态，则会丢弃它。

| 失败情况 | 何时 |
| --- | --- |
| `unsupported` | `state` 是登录。 |
| `bad_argument` | `state` 中没有该 ID 的客户端数据包（这里握手和状态都没有），或正文超过 1 MiB。 |
| `denied` | 数据包是游戏状态的 `bundle_delimiter` 或 `start_configuration`，或配置状态的 `finish_configuration`。它们会改变客户端读取后续内容的方式，所以只由 Calcite 发送。 |
| `wrong_phase` | 在 net 调用中，`state` 不是连接的状态。在区域或全局实例中，`state` 不是游戏状态。在生物 AI 提供者的调用中。 |
| `stale_handle` | 在 net 调用中，其他连接。在区域或全局实例中，当前连接句柄，或已离开或正在离开的玩家。 |
| `bad_handle` | `connection` 不是连接句柄。 |
| `budget_exceeded` | 调用排队的更改超过 8 MiB。 |

## 自定义负载通道 {#custom-payload-channels}

`channel_register(channel, states)` 在加载时注册一个通道，在 `states` 指定的协议状态中开放，每个状态一位：`1u32 << PROTOCOL_STATE_LOGIN`、`PROTOCOL_STATE_CONFIGURATION` 或 `PROTOCOL_STATE_PLAY`。客户端进入配置和游戏状态时，Calcite 会在 `minecraft:register` 中向其公布在这些状态中开放的通道，并记录每个客户端公布的通道（最多 256 个，每个最多 128 字节）。

客户端在插件的通道上、在该通道开放的状态中发送的负载，会以 net 作用域中的 `CALL_KIND_MESSAGE` 调用到达，负载作为其输入。插件自己的配置任务运行期间，负载改为交给该任务（见下文）。没有任何插件注册的通道上的负载会被丢弃，与原版相同。

在登录阶段，插件发送的负载以登录查询的形式发出。客户端的答复以同一通道上的消息调用到达；客户端无法理解该查询时，输入为空。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `channel_register(channel, states)` | 在加载时注册一个通道。没有命名空间的名称会加上 `minecraft:`。以相同的状态再次注册同一通道不起作用。 | 名称不是命名空间 ID、没有状态，或状态不是登录、配置和游戏之一时返回 `bad_argument`。通道属于其他插件、同一通道使用了其他状态，或为 `minecraft:register`、`minecraft:unregister`、`minecraft:brand` 和 `velocity:player_info` 时返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `custom_payload_send(connection, channel, payload)` | 在插件的某个通道上发送负载。在 net 调用中，负载在调用返回后发出。 | 超过 1 MiB 时返回 `bad_argument`。没有任何插件注册该通道时返回 `not_found`。通道属于其他插件时返回 `denied`。在 net 调用中，通道在连接当前状态中未开放时返回 `wrong_phase`，其他连接返回 `stale_handle`。 |

在区域或全局实例中，成功表示负载已排入队列。网络会在调用之后发送它；如果连接已断开、连接状态不是该通道开放的状态，或者在游戏状态中客户端尚未公布该通道，则会丢弃它。这些调用需要连接的有效句柄，`player_connection` 会为在线玩家给出它。当前连接句柄在那里会以 `stale_handle` 失败。

## 配置任务 {#configuration-tasks}

`config_task_register(name)` 在加载时注册一个任务。每个连接在进入配置阶段时将插件的任务排入队列，在服务器的注册表与客户端同步之后按注册顺序运行它们，在每个任务完成之前不会结束配置。

任务以 net 作用域中的 `CALL_KIND_CONFIG_TASK` 调用开始，调用的目标是任务的句柄，输入是客户端目前已公布的通道，以 NUL 字节连接。任务可以在该调用中完成，也可以等待客户端：等待期间，客户端在插件某个通道上发送的每个负载都会作为另一次调用交给该任务，其输入是以协议字符串表示的通道名称（先是 VarInt 形式的长度，然后是 UTF-8），后面是负载。

任务在 30 秒内未完成，或其插件在等待期间被禁用时，客户端会以原版的客户端不兼容消息断开连接。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `config_task_register(name)` | 在加载时注册一个任务，并返回其句柄。没有命名空间的名称以插件 ID 作为命名空间。 | 名称位于其他命名空间或不是 ID 时返回 `bad_argument`。名称已被占用时返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `config_task_finish(connection, task, accept, reason)` | 为该连接完成任务。`accept` 让配置继续进行下一个任务。否则客户端会断开连接，原因为 `reason`（一个 NBT 文本组件），`reason` 为空时使用原版的客户端不兼容消息。 | `connection` 或 `task` 不是相应类型的句柄时返回 `bad_handle`。在该任务自己的调用之外、针对本次调用所属任务以外的任何任务，或在同一调用中第二次完成时返回 `wrong_phase`。其他连接返回 `stale_handle`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |

## 注册表重映射 {#registry-remapping}

模组添加了注册表条目的客户端，其编号可能与服务器不同。`registry_remap(connection, registry, mapping)` 告诉 Calcite 该连接的客户端如何为某个注册表编号，此后服务器发送给该客户端的 ID 都会被转换。`mapping` 是小端序的 `u32` 对，先是服务器的 ID，然后是客户端的 ID。未列出的 ID 原样发出。空映射会移除该连接对该注册表的重映射。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | 为一个连接重映射某个注册表的网络 ID。可在除数据包调用外的任何 net 调用中使用。 | 注册表未知、长度不是 8 的倍数、某个服务器 ID 出现两次、两个服务器 ID 映射到同一个客户端 ID、客户端 ID 超出范围，或数据驱动注册表的映射对不是在彼此之间交换 ID 时返回 `bad_argument`。对于方块，ID 不是方块、空气以外的方块映射到空气（0），或方块映射到状态数量不同的方块时，也返回 `bad_argument`，除非这些方块在一个循环中交换 ID。在数据包调用中返回 `wrong_phase`。其他连接返回 `stale_handle`。 |

参考文档（英文）：[net](../../../../../docs/plugins/api/net.md)。
