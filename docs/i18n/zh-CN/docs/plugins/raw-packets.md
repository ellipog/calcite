---
title: 原始数据包和模组客户端
description: 拦截客户端发送和接收的数据包、自定义负载通道、配置任务，以及为模组客户端重映射注册表。
---

# 原始数据包和模组客户端

这些调用在游戏刻之前和之外作用于客户端的连接：客户端发送的数据包和发送给它的数据包、自定义负载、玩家进入之前运行的配置任务，以及发送给客户端的 ID。客户端模组的服务端移植版用它们检测模组、检查其版本并同步其注册表。原始数据包调用按数据包在某一协议版本中的编号指定数据包，因此使用它们的插件会绑定到该版本。没有任何注册时，网络的行为与原版完全相同。

## 示例 {#example}

声明了 `hello_mod:version` 的客户端必须在同一频道发回服务器的版本字节。其他客户端可以直接加入。

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

插件在 `plugin.toml` 中申请 `modded_clients`。设为 `require-trusted-plugins=true` 时，还需要管理员在 `plugins/capabilities.toml` 中授予。

将 `Part.part_call` 收到的原始字节传入 `NetPayload.from_input(ctx, data)`，或用 `NetPayload.read(ctx)` 从宿主读取。同一串字节可能表示频道列表，也可能表示回复。仅在网络调用期间使用 `current_connection()`。

## net 作用域 {#the-net-scope}

数据包、配置任务和自定义负载调用在 net 作用域中运行，使用 `NetCtx`，在网络线程处理连接时运行。它们位于所有区域之外：参考文档中未列出 net 作用域的调用（如任何方块或物品栏调用）会以 `wrong_scope` 失败。玩家查找可用，针对的是游戏刻开始时在线的玩家。

获得 `whole_world` 的插件，其数据包调用还可以读取所有世界的实体：`entity_by_uuid`、`entity_snapshot`、`entity_world`、`entity_body`、`entity_attribute`、`entity_nbt_read`、`player_entity`、`world_entities`，以及使用 `get_data`、`get_state` 或 `get_synced` 的 `entity_act`。对其他任何插件，这些调用会以 `wrong_scope` 失败。调用读到的是它运行时实体的状态，但玩家的快照来自游戏刻开始时；调用不能更改任何内容。为了让此时每个实体都在原位，如果这样的插件拦截了服务器在 play 状态下发送的数据包，该数据包会等到服务器在同一游戏刻内下一次刷新连接时才发出，之后发往该连接的所有内容也都排在它后面等待。自数据包创建以来，实体可能已经改变，或已不存在。

在 net 调用中，句柄 `Connection { raw: 0x0900000000000000 }` 指代本次调用所针对的连接。该连接自己的有效句柄也可以使用。其他任何连接都会以 `stale_handle` 失败。

替换、发送、完成的任务和重映射在调用期间收集，在调用返回时应用到连接上。如果调用返回负数状态或出错，这些都不会应用，配置任务对应的客户端会被拒绝。

客户端发送的每个数据包都会触发 net 调用。它使用插件的客户端预算而不是游戏刻预算，只有它自己超出游戏刻预算时才算出错。它的时间计入该客户端在这个游戏刻中可用的时间，一旦该客户端的调用超出这部分，它的其他数据包会按顺序等到之后的游戏刻：见[洪泛](events.md#floods)。针对服务器发送的数据包的调用有自己的[预算](#budget)。

## 能力和功能 {#capabilities-and-features}

| 调用 | 能力 | 功能 |
| --- | --- | --- |
| `packet_intercept`、`packet_intercept_for`、`packet_read`、`packet_replace`、`packet_cancel`、`packet_send`、`handshake_read`、`handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`、`custom_payload_channel`、`custom_payload_send`、`config_task_register`、`config_task_finish`、`registry_remap`、`pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`、`custom_payload_channel`、`net_payload_kind`、`custom_payload_send`、`config_task_register`、`config_task_finish`、`registry_remap`、`pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` 不需要任何能力。协议转换插件所用的各个连接调用和帧调用需要的能力，见[参考文档](../../../../../docs/plugins/api/net.md)（英文）。

设为 `require-trusted-plugins=true` 时，这两种能力都不会在申请后授予。缺少相应能力的调用以 `missing_capability` 失败。宿主只向在 `plugin.toml` 中列出其所针对协议的插件提供 `raw_packets` 功能，因此没有该列表时，原始数据包调用会以 `unsupported` 失败。

## 数据包 ID 和协议版本 {#packet-ids-and-protocol-versions}

数据包 ID 是该数据包在其协议状态的数据包列表中的编号，而这些编号会随 Minecraft 版本变化：同一个 ID 在另一个版本中指代不同的数据包。Calcite 使用协议 779，即 Minecraft 26.4.1。读取、替换或构建数据包的插件要列出它所处理的协议：

```toml
protocol = [779]
```

宿主在加载时检查该列表：列表中不含 779 的插件会被拒绝，不会加载。没有该列表的插件可以加载，但不会获得 `raw_packets` 功能。通道、配置任务和注册表重映射按命名空间 ID 指定内容，因此不需要 `protocol` 列表，并能跨版本继续工作。

## 拦截数据包 {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` 在加载时订阅某个协议状态中的一种数据包：握手（`PROTOCOL_STATE_HANDSHAKE` 和数据包 0，其 ID 在每个版本中都相同），或状态（status）、配置、游戏状态中客户端发送或接收的数据包，按其在此协议版本中的 ID 指定。登录（登录验证的数据包在其中）会以 `unsupported` 失败。服务器发送的数据包见[服务器发送的数据包](#packets-the-server-sends)。客户端发送的有些数据包仍由 Calcite 处理：

| 数据包 | 拦截它们 |
| --- | --- |
| 配置状态的 `finish_configuration` 和游戏状态的 `configuration_acknowledged` | 以 `denied` 失败。它们让客户端进入另一个状态，这会改变其之后发送内容的读取方式。 |
| 配置和游戏状态的 `keep_alive` 与 `pong`，以及状态（status）和游戏状态的 `ping_request` | 仅在 `PRIORITY_OBSERVE` 可用，其他优先级以 `denied` 失败。服务器靠它们为连接计时。 |

客户端发送的每个数据包都会以 net 作用域中的 `CALL_KIND_PACKET` 调用交给该类型的每个拦截，调用的目标是该订阅。这些调用在网络线程上运行，按客户端发送数据包的顺序、在 Calcite 读取数据包之前运行，并且无论服务器运行多少个区域工作线程，顺序都相同。它们按优先级运行，其次按插件加载顺序，每个拦截看到的都是前一个拦截留下的数据包。取消会丢弃数据包：Calcite 不会读取它，之后的拦截也看不到它。`PRIORITY_OBSERVE` 的拦截能看到数据包，但不能更改它。调用发送的内容在调用返回后发出，早于 Calcite 对该数据包的回应。

对客户端发送的数据包的替换必须能按 Calcite 的读取方式恰好读作一个该类型的数据包。不能这样读取的替换会被忽略，数据包保持原样，每个拦截第一次这样做时服务器日志会记录一次。Calcite 尚未读取的游戏状态数据包接受任何正文。

替换游戏状态数据包时，还必须通过该数据包的常规编解码检查，包括容器点击和创造模式物品堆叠检查。后续拦截会收到最后一个接受的正文。

对于握手，Calcite 随后在 NUL 字节处拆分主机名，Forge 和 NeoForge 客户端会在那里添加 `FML3` 等标记；同时去掉 26.4 及以后的客户端在 `?` 之后附加的连接属性。`connection_info` 将剩余部分作为 `host` 返回，将玩家输入的主机作为 `typed_host` 返回。`packet_read` 返回客户端原样发送的主机名。客户端可以发送任意名称，因此不要据此决定谁可以加入。Velocity 的现代转发在之后的登录阶段进行，这些调用不会触及它。

对客户端发送内容的拦截与所有针对客户端的 net 调用一样使用插件的客户端预算。它们的时间计入其客户端在这个游戏刻中可用的时间，因此缓慢的拦截会让该客户端之后的数据包等到之后的游戏刻，仍按其发送顺序处理，而其他客户端的数据包不受影响。

如果有插件拦截握手，Calcite 每个游戏刻最多对 16 个握手运行拦截链，所有客户端共用此上限。达到上限后，其余握手及其后续数据包将等待。之后的游戏刻会按连接被接受的顺序处理等待中的握手。没有握手拦截时，不受此上限限制。

要选择虚拟主机，请锁定对应的协议版本，并在拥有 `raw_packets` 权限的握手拦截回调中使用 `calcite.handshake`。`server_hostname(ctx)` 读取查询字符串或首个标记之前的主机名。`set_server_hostname(ctx, name)` 只修改该名称，保留查询字符串、标记、协议、端口和连接意图。客户端地址、身份和会话均保持不变。观察者不能更改主机名。

`server_hostname` 返回客户端所连接的地址。如果域名有 SRV 记录，该地址就是记录的目标，而玩家输入的名称是 `connection_info` 中的 `typed_host`。修改主机名不会改变 `typed_host`。名称的大小写和末尾的点保持客户端发送时的样子，比较时请忽略这两者。`set_server_hostname` 以该调用收到的握手为基础，并会取代同一调用中较早的 `handshake_replace`。

名称不能为空，只能包含 Unicode 字母、数字以及 `.`、`-` 或 `_`。整个字段连同原有后缀最多可占 1024 个 UTF-16 代码单元。新名称无效时返回 `bad_argument`，握手格式有误时返回 `bad_layout`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | 在加载时订阅一种数据包。返回该订阅。 | 在登录中返回 `unsupported`。不存在的状态或方向、超出该状态在该方向上的数据包范围的 ID，或超出 `PRIORITY_OBSERVE` 的优先级返回 `bad_argument`。上面列出的数据包，以及[仍由 Calcite 处理](#what-an-interception-may-change)的服务器发送的数据包返回 `denied`。加载之后调用返回 `wrong_phase`。 |
| `packet_intercept_for(subscription, connection, on)` | 为一个连接开启或关闭对某种服务器发送的数据包的拦截；`connection` 为 0 时为所有连接开启或关闭，这也会清除为单个连接所做的设置。加载时只能针对所有连接。 | 订阅不是该插件对服务器发送的数据包的拦截，或键不是连接句柄时返回 `bad_handle`。加载时针对单个连接、在 net 调用中针对其他连接，以及在区域或全局实例中针对不属于在线玩家的连接时返回 `stale_handle`。在生物 AI 提供者的调用中返回 `wrong_phase`。 |
| `handshake_read()` | 握手的正文，不含长度和 ID：协议版本、主机名、端口和意图，为客户端写入的内容或上一个拦截留下的内容。 | 在握手的数据包调用之外返回 `wrong_phase`。 |
| `handshake_replace(data)` | 替换握手的正文，与代理的转发相同。无法恰好读作一次握手的正文会被忽略，在 `PRIORITY_OBSERVE` 中的任何替换也会被忽略。 | 在握手的数据包调用之外返回 `wrong_phase`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |
| `packet_read()` | 被拦截数据包的正文，不含长度和 ID，为客户端写入或 Calcite 构建的内容，或上一个拦截留下的内容。 | 在数据包调用之外返回 `wrong_phase`。 |
| `packet_replace(data)` | 替换被拦截数据包的正文。对于客户端发送的数据包，无法恰好读作一个该类型数据包的正文会被忽略。在 `PRIORITY_OBSERVE` 中的任何替换都会被忽略。 | 在数据包调用之外返回 `wrong_phase`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。对于服务器发送的数据包，正文超过 1 MiB 时返回 `bad_argument`，在[不接受替换](#what-an-interception-may-change)的地方返回 `denied`。 |
| `packet_cancel()` | 丢弃被拦截的数据包。在 `PRIORITY_OBSERVE` 中会被忽略。 | 在数据包调用之外返回 `wrong_phase`。对握手，以及[不能丢弃](#what-an-interception-may-change)的服务器发送的数据包返回 `denied`。 |
| `packet_send(connection, state, packet, data)` | 发送插件构建的数据包：见[发送数据包](#sending-packets)。 | 见下文。 |

## 服务器发送的数据包 {#packets-the-server-sends}

对服务器发送的数据包的拦截，会看到 Calcite 在状态（status）、配置或游戏状态中发送给连接的每个该类型数据包：回应、世界及其区块、实体、假方块，以及某样东西被隐藏或显示时 Calcite 重新发送的内容。只有插件自己用 `packet_send` 或 `custom_payload_send` 发送的内容会跳过拦截。

每个数据包都会以该连接的 net 作用域中的 `CALL_KIND_PACKET` 调用，交给该类型中对该连接开启的每个拦截，调用的目标是该订阅。这些调用在数据包发送时于网络线程上运行，按 Calcite 向该连接发送数据包的顺序进行，并且无论服务器运行多少个区域工作线程，顺序都相同。它们按优先级运行，其次按插件加载顺序，每个拦截看到的都是前一个拦截留下的数据包。取消会丢弃数据包，之后的拦截也看不到它。`PRIORITY_OBSERVE` 的拦截能看到数据包，但不能更改它。调用发送的内容紧跟在该数据包之后发出；如果调用丢弃了该数据包，则代替它发出。如果发送数据包时某个插件的调用正在进行，该数据包会等到那次调用结束，之后发往该连接的所有内容也都排在它后面等待。

插件的假方块先叠加到数据包上，然后运行拦截，再由连接的[注册表重映射](#registry-remapping)填入客户端的 ID，因此拦截读写的是服务器的 ID。替换按给出的内容原样发出，最多 1 MiB。Calcite 不读取它，所以客户端读不了的正文会让该客户端断开连接，与 `packet_send` 相同。在有注册表重映射的连接上，重映射无法读取的替换不会发出，而是发出替换之前的数据包，每个拦截第一次这样做时服务器日志会记录一次。

有三个例外在拦截运行时已经使用客户端 ID：`explode` 中的粒子和声音、下落方块的 `add_entity` 中的方块状态，以及 `container_set_data` 中的附魔和信标效果 ID。替换这些字段时请使用客户端的 ID。

对服务器发送的数据包的每个拦截一开始都对所有连接开启。`packet_intercept_for` 为所有连接或某一个连接关闭或开启它，因此插件可以只拦截它需要的连接。在 net 调用中，更改作用于调用返回后发送的数据包；在[服务器作用域](calling-the-host.md)中，作用于该调用顺序中在它之后发送的内容；在区域或全局实例中，则从下一个游戏刻开始时生效。重载会按新版本加载时的设置，为所有连接重新开始每个拦截。

Calcite 会提前在其他线程上准备区块，但开启了 `level_chunk_with_light` 拦截的连接，其区块会在发送时于网络线程上准备，因此发送成本更高。

### 拦截可以更改什么 {#what-an-interception-may-change}

服务器发送的一些数据包仍由 Calcite 处理，或保留 Calcite 和客户端都依赖的字段：

| 数据包 | 拦截 |
| --- | --- |
| 游戏状态的 `bundle_delimiter`、`start_configuration`、`chunk_batch_start` 和 `chunk_batch_finished`，以及配置状态的 `finish_configuration` | `packet_intercept` 以 `denied` 失败。它们为前后的数据包划定边界，或让客户端进入另一个状态。 |
| 状态（status）的 `pong_response`。配置状态的 `keep_alive`、`ping`、`registry_data`、`update_tags` 和 `update_enabled_features`。游戏状态的 `keep_alive`、`ping`、`pong_response`、`respawn`、`player_position`、`set_chunk_cache_center`、`set_chunk_cache_radius`、`forget_level_chunk`、`block_changed_ack`、`set_held_slot`、`player_abilities`、`set_camera`、`commands`、`update_tags`、`game_event`、`mount_screen_open`、`container_close`、`open_sign_editor`、`set_passengers` 和 `move_vehicle` | 仅在 `PRIORITY_OBSERVE` 可用。在其他优先级中 `packet_intercept` 以 `denied` 失败。服务器靠它们为连接计时、等待客户端回应它们，或保留它们告诉客户端的内容的副本，取消或更改会让两者不一致：世界和维度、玩家的位置、视野、选中的槽位、能力和视角、方块确认、命令树、Calcite 自己的界面以及载具。注册表、标签和功能决定客户端如何读取之后发送的每个注册表 ID。 |
| 配置状态的 `select_known_packs` 和 `code_of_conduct`。游戏状态的 `set_cursor_item`、`player_info_update`、`set_time`、`map_item_data`、`set_health`、`set_experience`、`container_set_data`、`player_rotation` 和 `player_look_at` | `packet_cancel` 以 `denied` 失败。服务器等待客户端回应它们，或保留它们告诉客户端的内容。 |
| 游戏状态的 `login` | 不能取消，替换会保留玩家的实体 ID、世界列表（顺序不限）、玩家所在世界的类型和 ID，以及当前和之前的游戏模式。 |
| 游戏状态的 `player_chat` | 被取消的消息视为从未发送给该客户端。替换会保留被签名和计数的内容：消息的位置、发送者、签名、文本、时间、盐值和最后看到的签名。代替文本显示的内容、过滤掩码和聊天类型可以更改。 |
| 游戏状态的 `level_chunk_with_light` | 不能取消，替换会保留区块坐标，服务器会将该坐标的区块记为已发送。 |
| 配置状态的 `resource_pack_push` | 不能取消，替换会保留资源包的 UUID，客户端用它来回应。 |
| 游戏状态的 `open_screen` 和 `container_set_content` | 不能取消，替换会保留前两个字段：容器 ID，然后是菜单类型或状态 ID。客户端每次点击时都会把它们发回。 |
| 游戏状态的 `container_set_slot` | 不能取消，替换会保留容器 ID、状态 ID 和槽位。 |
| 游戏状态的 `set_player_inventory` 和 `player_combat_kill` | 不能取消，替换会保留槽位，或玩家的实体 ID。 |
| 游戏状态的 `boss_event` | 不能取消，替换会保留 Boss 栏的 UUID 和操作。 |
| 游戏状态的 `set_player_team` 和 `set_objective` | 不能取消，替换会保留名称和方法。 |
| 游戏状态的 `add_entity` | 替换会保留实体 ID、其 UUID 和其类型。 |
| 游戏状态的 `merchant_offers`、`update_recipes`、`recipe_book_add` 和 `recipe_book_remove` | `packet_replace` 以 `denied` 失败。客户端用在它们列表中的位置来回应，服务器按自己的列表读取这些位置。 |

更改了必须保留的字段的替换会被忽略，数据包保持原样，每个拦截第一次这样做时服务器日志会记录一次。

### 预算 {#budget}

插件针对服务器发送的数据包的调用，在每个游戏刻中共享一份自己的预算，长度与其游戏刻预算（`plugin-tick-budget-ms`）相同，并与其他调用分开，因此它们不会用尽其游戏刻处理函数的时间。它计量 CPU 时间，并与所有预算一样有实际时间上限（[预算计量的是什么](capabilities-and-budgets.md#what-a-budget-measures)）。超出该预算的调用算作出错，该插件的拦截在本游戏刻余下的时间里会被跳过，其数据包按原样发出。服务器日志会在第一次时记录。无论一个游戏刻发送多少数据包，一个插件的拦截最多为该游戏刻增加其游戏刻预算（或实际时间上限）加一次调用的时间，足够多次出错（`plugin-fault-limit`，默认为 60 秒内 5 次）会禁用该插件，从而结束其拦截。把时间花在宿主调用中的原生调用，要到返回时才会被发现超出了预算（[调用如何被停止](capabilities-and-budgets.md#how-a-call-is-stopped)）。

## 发送数据包 {#sending-packets}

`packet_send(connection, state, packet, data)` 向客户端发送插件构建的数据包。`packet` 是它在本协议版本的 `state` 中的 ID，`data` 是它的正文，不含长度和 ID。Calcite 不读取正文，所以客户端读不了的正文会让该客户端断开连接，与任何错误的数据包一样。它与 Calcite 自己的数据包以相同方式发出，与它们一起压缩和加密，连接的注册表重映射也同样作用于它。有三处按原样到达客户端：`explode` 中的粒子和声音、掉落方块的 `add_entity` 中的方块状态，以及 `container_set_data` 的值。

在 net 调用中，它发往调用自己的连接，使用连接的当前状态，在调用返回后发出，与调用的自定义负载保持先后顺序。在区域或全局实例中，它发往处于游戏状态的连接，通过 `player_connection` 给出的有效句柄。成功表示它已排入队列：网络会在下一个游戏刻开始时发送它；如果到那时连接已断开或已离开游戏状态，则会丢弃它。在[服务器作用域](calling-the-host.md)中，它不会等到下一个游戏刻。这样的调用发给玩家的消息、标题、菜单、数据包和负载，会在调用结束时按请求的先后顺序发出。

| 失败情况 | 何时 |
| --- | --- |
| `unsupported` | `state` 是登录。 |
| `bad_argument` | `state` 中没有该 ID 的客户端数据包（这里握手和状态都没有），或正文超过 1 MiB。 |
| `denied` | 数据包是游戏状态的 `bundle_delimiter` 或 `start_configuration`，或配置状态的 `finish_configuration`。它们会改变客户端读取后续内容的方式，所以只由 Calcite 发送。 |
| `wrong_phase` | 在 net 调用中，`state` 不是连接的状态。在区域或全局实例中，`state` 不是游戏状态。在生物 AI 提供者的调用中。 |
| `stale_handle` | 在 net 调用中，其他连接。在区域或全局实例中，当前连接句柄，或已离开或正在离开的玩家。 |
| `bad_handle` | `connection` 不是连接句柄。 |
| `budget_exceeded` | 调用排队的更改超过 8 MiB。 |

### 在地图上绘制 {#drawing-on-a-map}

用 `calcite.maps` 向指定连接发送一块矩形像素区域。发送需要 `raw_packets` 和协议 779。`Patch.send` 始终保留标记，已保存的地图数据保持不变。后续服务器更新可能覆盖绘制内容。`filled_map(id)` 用现有 ID 创建物品，`map_id(ctx, item)` 读取其 ID。通过实时实例中的 `live_map` 获取缩放级别和锁定状态。

用 `send_markers` 单独发送标记。要在一次更新中同时发送像素和标记，请向 `Patch.send_with_markers` 传入 `markers: list`。两种方式都会替换该玩家在这张地图上看到的全部标记，包括服务器标记。空列表会清除所有标记。后续地图更新仍可替换它们。要保存标记，请用 `live_map_mark`。

`MarkerKind.named` 接受 `marker_names()` 以 `List<String>` 形式返回的 40 个原版键。`Marker` 的 `x` 和 `y` 以地图中心为原点，以半个像素为单位，范围为 -128 到 127。`x` 轴正方向向右，`y` 轴正方向向下。两条轴上，画布的像素坐标 `p` 对应的标记坐标都是 `2 * p - 128`。`rotation` 为 0 到 15，每级旋转一圈的十六分之一。可选的 `label` 是纯文本。SDK 最多接受 256 个标记，所有标签按修改版 UTF-8 编码后合计不得超过 65,535 字节。输入无效时会返回 `bad_argument`，整次更新都不会发送。

为不同的视图分别保留一个 `Canvas`。`Canvas.new()` 初始为透明。`Canvas.new(base)` 接受按行排列的 16,384 个字节。给 `put` 或 `fill` 传入 `none` 可以显示底图。字节 0–3 绘制透明色，248–255 无效。`draw` 会先校验全部输入，再裁剪到 0–127 的坐标范围。`packed` 将方块的 `map_color` 和 0–3 的明暗级别组合起来。请按字节 4–247 的顺序向 `Palette.from_rgb` 传入自己的 244 种颜色。`nearest` 最多检查 244 种颜色，透明度通道小于 128 时返回 0。

如果你有每种基色的高亮度色值，请按基色 1 到 61 的顺序向 `Palette.from_bases` 传入 61 个 `0xRRGGBB` 格式的值，即可得到各基色的四种明暗级别。对于 `0xAARRGGBB` 格式的像素，`nearest_argb`、`pack_argb` 和 `draw_argb` 默认使用与 `nearest` 相同的固定 RGB 权重（`ColorMatch.Fixed`）。选用 `ColorMatch.RedMean` 可以根据每对颜色的红色通道均值调整红色和蓝色的权重。距离相同时选择较小的字节值。

即使使用缓存，转换一幅包含许多不同颜色、细节丰富的 128 × 128 像素图像也可能超出插件在单个游戏刻内的预算。如果可以保留转换结果，请在 `on_load` 中转换图像。也可以将图像分成条带，在多个游戏刻内分批转换。

两种批量操作最多接受 16,384 个像素。绘制时宽高必须为正，并按行顺序为每个位置提供一个像素，包括画布外的位置。透明度通道值小于 128 时，字节 0 会遮住底图。`Palette.argb` 和 `Patch.argb` 将字节 0–3 导出为零，将不透明颜色的透明度通道值设为 255。下面的预览将一个 8 × 8 的图标放在整张地图的中央。

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` 返回完整视图。即使画布有底图，也请先发送它。`changes()` 返回一个矩形，其中也包含改动之间的像素。画布不知道已保存地图的像素，因此没有底图时这些像素是透明的。该矩形的所有预定发送都已入队后，再调用 `acknowledge(patch)`。`changes()` 之后改动的像素仍待发送。

画布只有在实时实例或 Wasm 插件的 `Global` 中才会留在内存里。普通原生插件的内存在每次调用后都会清空。在那里请重新构建画布并发送 `snapshot()`。

## 自定义负载通道 {#custom-payload-channels}

`channel_register(channel, states)` 在加载时注册一个通道，在 `states` 指定的协议状态中开放，每个状态一位：`1u32 << PROTOCOL_STATE_LOGIN`、`PROTOCOL_STATE_CONFIGURATION` 或 `PROTOCOL_STATE_PLAY`。客户端进入配置和游戏状态时，Calcite 会在 `minecraft:register` 中向其公布在这些状态中开放的通道，并记录每个客户端公布的通道（最多 256 个，每个最多 128 字节）。

客户端在插件的通道上、在该通道开放的状态中发送的负载，会以 net 作用域中的 `CALL_KIND_MESSAGE` 调用到达，负载作为其输入。插件自己的配置任务运行期间，负载改为交给该任务（见下文）。没有任何插件注册的通道上的负载会被丢弃，与原版相同。

登录时，服务器将载荷作为查询发出。客户端拒绝时得到 `NetPayload.LoginDeclined`，答复时即使回复为零字节也得到 `NetPayload.LoginReply`。两者都包含频道名。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `channel_register(channel, states)` | 在加载时注册一个通道。没有命名空间的名称会加上 `minecraft:`。以相同的状态再次注册同一通道不起作用。 | 名称不是命名空间 ID、没有状态，或状态不是登录、配置和游戏之一时返回 `bad_argument`。通道属于其他插件、同一通道使用了其他状态，或为 `minecraft:register`、`minecraft:unregister`、`minecraft:brand` 和 `velocity:player_info` 时返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `custom_payload_channel()` | 读取当前收到的消息的完整频道名称。数字目标和字节内容保持不变。 | 在此插件自身频道的网络消息之外调用时返回 `wrong_phase`。 |
| `net_payload_kind()` | 在不改变输入的情况下，区分任务开始、任务回复、登录查询结果以及配置或游戏阶段的消息。 | `wrong_phase` 在本插件的任务或消息回调之外调用。 |
| `custom_payload_send(connection, channel, payload)` | 在插件的某个通道上发送负载。在 net 调用中，负载在调用返回后发出。 | 超过 1 MiB 时返回 `bad_argument`。没有任何插件注册该通道时返回 `not_found`。通道属于其他插件时返回 `denied`。在 net 调用中，通道在连接当前状态中未开放时返回 `wrong_phase`，其他连接返回 `stale_handle`。 |
| `connection_player(connection)` | 返回游戏阶段当前连接上的玩家，例如发送负载的人。 | 不在游戏阶段时返回 `wrong_phase`。其他连接返回 `stale_handle`。 |
| `channel_open(channel)` | 随时打开一个游戏阶段的通道，与 Bukkit 的插件消息相同。任意数量的插件都可以打开同一个通道。客户端会得知，它们发送的内容会在玩家所在区域触发 `"client_payload"`。插件被禁用或重新加载时会释放其通道。 | 名称不是 ID 时返回 `bad_argument`。对于某个插件在加载时注册的通道、`minecraft:register`、`minecraft:unregister` 和 `velocity:player_info`，返回 `conflict`。 |
| `channel_close(channel)` | 释放插件打开的通道。不再有插件打开它时会通知客户端。用 `channel_open_quietly` 打开的通道关闭时不通知任何人。 | 与 `channel_open` 相同。 |
| `channel_open_quietly(channel, at_join)` | 与 `channel_open` 一样打开通道，但只按 Paper 的方式通知客户端，供遵循 Paper 的插件使用。打开或关闭时不通知任何人。使用 `at_join` 时，每个客户端在加入时会得知该通道：配置阶段紧跟在品牌之后发送一个 `minecraft:register`，游戏阶段紧跟在登录之后再发送一个，每个 ID 后面都有一个 NUL 字节。不使用时不通知任何客户端。 | 与 `channel_open` 相同。 |
| `player_send_payload(player, channel, payload)` | 在调用结束后，通过插件打开的通道向玩家发送数据。如果客户端未声明该通道，则会丢弃。 | 超过 1 MiB 返回 `bad_argument`。玩家已离开时返回 `stale_handle`。 |

在区域或全局实例中，成功表示负载已排入队列。网络会在调用之后发送它；如果连接已断开、连接状态不是该通道开放的状态，或者在游戏状态中客户端尚未公布该通道，则会丢弃它。这些调用需要连接的有效句柄，`player_connection` 会为在线玩家给出它。当前连接句柄在那里会以 `stale_handle` 失败。

网络调用不能操作世界。要根据负载在游戏中做事，处理器先用 `connection_player` 取得发送者，再用 `message_send` 向该玩家所在的区域发送消息（参见[任务与消息](tasks-and-messages.md)）。只有调用成功时消息才会发出，区域会在下一个屏障处收到它。`@message` 结构体的 NBT 和通道可以直接作为负载：`ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`。

### 读写字段 {#reading-and-writing-fields}

`calcite.payloads` 按照 Minecraft 的 `FriendlyByteBuf`（Yarn 名称为 `PacketByteBuf`）的方式读写负载的字段，因此插件可以与模组的客户端部分通信。请按模组编解码器中的顺序使用这些字段。

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

字段缺失或格式错误时以 `bad_layout` 失败，文本不是 UTF-8 时以 `bad_utf8` 失败。客户端可以发送任何内容，因此请在处理函数中捕获这些错误，丢弃该负载并返回 0。返回负状态会计为一次故障，故障过多时插件会被停用。`count` 会拒绝剩余字节装不下的列表；请传入每个元素最少占用的字节数，例如 long 用 `count(8)`。如果还有剩余字节，`finish` 会失败。配置任务后续调用的原始输入以通道名开头，可用 `text` 读取。`NetPayload.TaskReply` 已经把通道和内容分开。这里没有物品堆、文本组件和注册表条目的读取方法。

用 `try r.nbt()` 读取无名 NBT 标签，用 `try w.nbt(value)` 写入。值的类型为 `std.nbt.Tag?`，`none` 对应单个零。在模组中，`FriendlyByteBuf.readNbt()` 只接受复合标签或 `none`，`ByteBufCodecs.TAG` 接受任何标签，但不接受 `none`。每个字段最多允许 65536 字节、4096 个标签和 32 层嵌套容器，混合列表的包装结构也计入限制。标签格式错误或超出这些限制时，`r.nbt()` 以 `bad_layout` 失败，读取位置不变。标签无法写入时，`w.nbt` 以 `bad_argument` 失败，不追加任何内容。

## 配置任务 {#configuration-tasks}

`config_task_register(name)` 在加载时注册任务。登录时，连接会在注册表同步后按注册顺序执行所有任务，并等待每个任务完成。

要让已在游戏中的玩家重新执行某个任务，请在该玩家的区域作用域或服务器作用域中调用 `player_reconfigure(player, task)`。需要同时拥有 `player_admin` 和 `modded_clients`。任务必须由本插件注册。调用成功表示请求已排队，任务自身的调用则说明请求已执行。玩家忙碌时返回 `conflict`：正在睡觉、打开菜单、光标上或合成格中有物品，或刚加入或传送后尚未就绪。请稍后再试。由插件转换协议或经过网关的客户端返回 `unsupported`，服务器录制或回放期间的请求也是如此。如果玩家在同一刻变得忙碌、其他插件先提出了请求，或服务器正在停服、重启或切换注册表，刻的同步点仍可能丢弃请求。

玩家会留在世界中，其他客户端仍可加入。客户端确认切换并同步注册表后，只执行所选任务。可用 `connection_state_write` 和 `connection_state_read` 记录该连接是否已执行过任务。在任务回调中用 `config_task_finish` 作答。接受后开始最终的客户端握手。拒绝、任务失败、所属插件被禁用或替换、整个过程超过 30 秒都会断开该玩家的连接。客户端确认仍受原有时限约束。在此期间玩家无法操作，但仍会受到伤害，请选择安全的时机。

任务以 net 作用域中的 `CALL_KIND_CONFIG_TASK` 调用开始，调用的目标是任务的句柄，输入是客户端目前已公布的通道，以 NUL 字节连接。任务可以在该调用中完成，也可以等待客户端：等待期间，客户端在插件某个通道上发送的每个负载都会作为另一次调用交给该任务，其输入是以协议字符串表示的通道名称（先是 VarInt 形式的长度，然后是 UTF-8），后面是负载。

任务在 30 秒内未完成，或其插件在等待期间被禁用时，客户端会以原版的客户端不兼容消息断开连接。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `config_task_register(name)` | 在加载时注册一个任务，并返回其句柄。没有命名空间的名称以插件 ID 作为命名空间。 | 名称位于其他命名空间或不是 ID 时返回 `bad_argument`。名称已被占用时返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `config_task_finish(connection, task, accept, reason)` | 为该连接完成任务。`accept` 让配置继续进行下一个任务。否则客户端会断开连接，原因为 `reason`（一个 NBT 文本组件），`reason` 为空时使用原版的客户端不兼容消息。 | `connection` 或 `task` 不是相应类型的句柄时返回 `bad_handle`。在该任务自己的调用之外、针对本次调用所属任务以外的任何任务，或在同一调用中第二次完成时返回 `wrong_phase`。其他连接返回 `stale_handle`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |

## 注册表重映射 {#registry-remapping}

模组添加了注册表条目的客户端，其编号可能与服务器不同。`registry_remap(connection, registry, mapping)` 告诉 Calcite 该连接的客户端如何为某个注册表编号，此后服务器发送给该客户端的 ID 都会被转换。`mapping` 是小端序的 `u32` 对，先是服务器的 ID，然后是客户端的 ID。未列出的 ID 原样发出。空映射会移除该连接对该注册表的重映射。如果配置任务重映射了带有标签的注册表，客户端会在各任务结束时再次收到标签，其中包含它现在认识的插件自有方块。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | 为一个连接重映射某个注册表的网络 ID。可在除数据包调用外的任何 net 调用中使用。 | 注册表未知、长度不是 8 的倍数、某个服务器 ID 出现两次、两个服务器 ID 映射到同一个客户端 ID、客户端 ID 超出范围，或数据驱动注册表的映射对不是在彼此之间交换 ID 时返回 `bad_argument`。对于方块，ID 不是方块、空气以外的方块映射到空气（0），或方块映射到状态数量不同的方块时，也返回 `bad_argument`，除非这些方块在一个循环中交换 ID。在数据包调用中返回 `wrong_phase`。其他连接返回 `stale_handle`。 |
| `registry_remap_fallback(connection, registry, mapping)` | 为一个连接设置多对一的出站回退映射（例如将较新的方块状态映射到石头）。需要 `raw_packets`。对于 `block`，每对为 `(server_block_state_id, client_block_state_id)`；其他注册表为 `(server_id, client_id)`。传入空映射会清除。 | 注册表未知、长度不能被 8 整除、服务器 ID 重复或客户端 ID 超出范围时返回 `bad_argument`。其他连接返回 `stale_handle`。 |

## 数据包注册表 {#data-pack-registries}

模组可以添加自己的数据包注册表，由服务器发送给每个客户端，就像原版发送生物群系和附魔那样：在 Fabric 和 NeoForge 上，就是由模组同步的注册表。这样的客户端期望任何服务器都会发送该注册表，如果从未收到，在其中查找第一个 ID 时就会出错。`pack_registry_send(connection, registry, folder)` 用已启用的数据包发送它，其中包括插件自己的 [`data` 文件夹](packaging.md)。请在配置任务中调用它，对象是通道表明其装有该模组的客户端。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | 在调用返回后发送注册表 `registry`，例如 `mymod:gem_type`，并与该调用的自定义负载保持顺序。其条目是 `data/<namespace>/<folder>/` 及其子文件夹中的 `.json` 文件。在同一次配置中对同一注册表再次调用不起作用。 | 注册表或文件夹不能作为名称时为 `bad_argument`。服务器自己会发送的注册表为 `denied`。不在配置阶段时为 `wrong_phase`。其他连接为 `stale_handle`。调用排队的更改超过 8 MiB 时为 `budget_exceeded`。 |

条目的 ID 是 `<namespace>:<path>`，不含该文件夹和 `.json`。如果多个数据包都有同一个文件，以最后一个数据包的为准。条目按 ID 排序，客户端也按这个顺序为它们编号。每个条目都是文件的 JSON 转成的 NBT：整数使用能容纳它的最小类型，`true` 和 `false` 为字节，值为 null 的字段被省略。模组的编解码器读取它的方式与读取文件相同。不是 JSON、列表中含有 null 或超过 1 MiB 的文件会被省略，服务器日志会说明原因。没有文件的注册表会以空注册表发送。

服务器在第一个客户端需要时读取这些文件，并在每次 `/reload` 时重新读取。已连接的客户端保留收到的内容，直到再次进入配置阶段。

## 协议转换与连接状态 {#protocol-translation-and-connection-state}

协议转换插件可在握手数据包调用中使用 `connection_translate(connection, client_protocol, flags)` 接管连接（需要 `raw_packets`）。接管后：

- status、login、configuration 和 play 中的每一帧入站数据都会在 Calcite 解码前作为 `CALL_KIND_FRAME` 传入，Calcite 发送的每一帧出站数据也会在编码后作为 `CALL_KIND_FRAME` 传入（包括仅观察数据包和状态转换数据包）。
- `target` 打包了 `state = target & 0xFF`、`direction = (target >> 8) & 0xFF`（`FrameDirection`：0 为服务端方向、1 为客户端方向、2 为关闭、3 为获准；`closed` 调用只读）以及 `packet_id = target >> 16`。若 `CALL_KIND_FRAME` 调用失败，Calcite 会按失败即关闭处理并断开客户端。
- `packet_read()` 读取数据包正文；`packet_cancel()` 丢弃该帧；`packet_replace(data)` 在保持 ID 不变的情况下替换正文；`frame_replace(packet, data)` 同时替换 ID 与正文；`frame_emit(connection, direction, packet, data)` 可沿任一方向发送额外帧（也可从全局作用域调用）。
- 使用 `TRANSLATE_FLAG_BATCH_FRAMES` 认领连接的协议转换插件会一并收到 play 状态下发给客户端的数据包（次版本 181）：在 tick 结束时，或在有内容必须排在它们之后时提前交付，例如来自客户端的数据包。一次调用可以处理许多数据包。`frame_next()` 转到下一个数据包并返回其目标，调用在此之前所做的操作仍是对前一个数据包的答复。没有剩余数据包时，或已用去一次调用时间的十分之一时，它返回 0，其余的会在单独的调用中到达。Calx 插件通过 `calcite.abi.connection_frames` 分发，它会为 `ConnectionFrames` 处理器完成这些步骤。调用在答复之外所做的操作比没有此选项时更晚生效。`registry_remap` 和 `packet_intercept_for` 对已在等待的数据包不起作用，`packet_send` 发送的内容排在它们之后，其他调用要等它们交付后才能读到 `connection_state_write` 保存的内容。较旧的服务器会对此选项返回 `bad_argument`，因此设置前请检查 `abi_version()`。
- 在线模式的 X25519 会话密钥派生使用客户端原始握手协议号（或通过 `connection_translate` / `connection_protocol_set` 设置的值），因此重写握手后的 26.4 (778) 客户端也能以在线模式加入。
- 在登录阶段的 `CALL_KIND_FRAME` 调用（不含 `closed` 和 `accepted`）中，协议转换插件可以发起 `async_http` 和 `async_sql` 操作。传入 `TRANSLATE_FLAG_OWN_LOGIN` 会把整个登录交互交给插件：Calcite 将登录帧转发给 `CALL_KIND_FRAME`，并由插件控制 `connection_set_encryption`、`connection_set_compression`（按与 `frame_emit` 的准确调用顺序生效）以及 `connection_login_complete`。
- 同时指定 `TRANSLATE_FLAG_OWN_LOGIN` 和 `TRANSLATE_FLAG_NOTIFY_ACCEPTED` 可以推迟登录成功回复。调用 `connection_login_complete` 后，待准入检查通过且旧会话退出，插件在登录阶段收到一次包 ID 为零的 `FRAME_DIRECTION_ACCEPTED` 通知。用 `packet_read()` 读取最终档案（无名 NBT，含 `name`、四个整数表示的 `uuid` 和可选的 `properties`）。进入配置或等待确认前用 `clientbound` 方向的 `frame_emit` 回复。该通知没有对应的数据包（`serverbound` 方向的 `frame_emit`、`packet_cancel`、`packet_replace` 和 `frame_replace` 返回 `wrong_phase`）。拒绝登录或中途断开时不发送通知。
- 对于 1.8 至 26.3 的正式版，协议转换插件可以在登录握手时指定 `TRANSLATE_FLAG_LEGACY_LOGIN`。协议号必须与客户端最初发送的握手一致。在线模式下，Calcite 负责密钥交换、加密和会话验证。请原样传递双向的 `key` 数据包。对于 1.19 至 1.19.2，Calcite 会在转换 `hello` 前读取凭据，并验证质询签名和证书。插件仍需处理压缩切换和登录成功响应的格式转换。此选项不能与 `own_login` 同时使用。设置 `velocity-forwarding=true` 时不进行密钥交换，Calcite 会像对待原生客户端一样，通过 `velocity:player_info` 上的 `custom_query` 向代理询问玩家信息，请原样传递该数据包及其应答。1.13 之前的客户端没有这种数据包，会在握手阶段被拒绝。
- 使用 `TRANSLATE_FLAG_RESUME` 时，玩家在热重启期间保持连接（次版本 21）。旧进程中的插件会继续转换，直到新进程接管，包括在它的 `on_unload` 之后。随后新进程把客户端最初的握手交给自己的插件，由使用此选项认领连接的插件接管。它最先收到的是 `play` 状态下发往客户端的帧，用于清除客户端的 Boss 栏（`boss_event`）和玩家列表（`player_info_remove`），然后是 `start_configuration`。对于此前的情况，它只知道 ID 相同的插件在旧进程中最后一次用 `connection_state_write` 保存的内容：从 `handshake` 调用起即可用 `connection_state_read` 读取。这些内容可能来自该插件的另一个版本。之后像玩家加入时一样，依次是配置阶段、`login` 和世界数据。对于没有配置阶段的 1.20.2 之前的客户端，插件需要自行应答 `start_configuration` 及后续数据包，并让客户端在收到新的 `login` 时从头开始。如果没有插件认领，连接会被关闭。没有此选项时，玩家会在服务端冻结时被要求重新加入。无论有没有此选项，服务端崩溃时已认领的连接都会关闭，玩家可以重新加入。
- `connection_state_read` 与 `connection_state_write` 可跨调用为每个连接保存最多 256 KiB 的插件私有状态（断开连接时释放）；`connection_info` 返回连接与服务器协议元数据（含连接的实时句柄）；`connection_mods` 返回客户端声称安装的模组；`connection_disconnect` 发送与当前状态匹配的断开数据包（包括握手阶段的自定义拒绝）；`config_read` 可在 net 作用域使用；`status_ping` 可修改其 `protocol` 字段。
- 一些旧版客户端（例如 1.8）由服务器移动其所骑乘的对象，而当前客户端会自行移动并发送 `move_vehicle`。`connection_server_steers(connection, true)` 让 Calcite 为已接管的连接完成移动：玩家驾驭的马、骆驼、猪、炽足兽、鹦鹉螺、快乐恶魂、船或竹筏会按其最近一次 `player_input` 的按键、视线和骑乘跳跃（`player_command`）移动，与当前客户端移动它的方式相同。该玩家会像其他能看到它的人一样收到这些移动，其针对它的 `move_vehicle` 会被忽略。请在 play 状态下调用，例如在 clientbound `login` 的帧中。默认关闭，设置后一直保持，直到再次设置或连接关闭。其他连接不受影响。
- `connection_clicks_by_item(connection, true)` 用于物品组件无法像服务器那样描述的已接管客户端。`container_click` 会说明客户端在其更改的每个槽位中有什么，Calcite 会重新发送每个不同的槽位。启用后，点击中没有组件（既未设置也未移除）的物品堆仅按物品和数量比较，因此附魔或已命名的物品堆不会在每次点击后重新发送。组件哈希正确时请照常传递，无法正确时请全部省略：带有任何组件的物品堆仍会完整比较。无论哪种情况，服务器移动的都是自己的物品堆，状态 ID 过期的点击仍会收到整个菜单。请在 play 状态下调用。默认关闭，设置后一直保持，直到再次设置或连接关闭。
- `connection_use_once(connection, true)` 用于看到替代方块或替代物品（而非其不认识的那一种）的已接管客户端。一次点击最多包含四次使用：主手对方块或实体、主手单独使用，然后副手依次同样进行。与服务器版本相同的客户端会在第一次被接受的使用处停止。较旧的客户端以为什么都没有发生，会继续下去，因此把一颗末影珍珠放进饰纹陶罐后又会扔出一颗，用蜜脾给铜块涂蜡后又会放下另一只手中的火把。启用后，排在被接受的使用之后的使用不起任何作用，客户端会重新收到其物品栏和被点击的方块。菜单打开时，副手的槽位以 `set_player_inventory` 发送。如果没有任何使用被接受，则轮到下一次使用。请按客户端发送的原样转发所有内容，包括移动和刻结束：除挥手或对服务器的应答之外的任何内容都会结束这次点击，超过一刻也会结束；如果插件是为 API 1.179 或更高版本构建的，并且在对方块或实体的使用之后连挥手都没有，则超过 10 刻才会结束。唯一的例外是紧接在 `use_item` 之前、只重复当前位置（骑乘时可为任意位置）的移动，1.17 到 1.20.6 的客户端会发送它。如果你省略了挥手，请在原处改发 `client_tick_end`，因为正是挥手表明客户端自己的游戏接受了这次点击。请在 play 状态下调用。默认关闭，设置后一直保持，直到再次设置或连接关闭。
- `connection_loads_pack(connection, on)` 用于正在加载资源包的已接管客户端，且该资源包不是由 Calcite 自己提供的。1.12.2 及更早版本的游戏在加载资源包时会停住，不回应 keep-alive。客户端表示接受资源包时打开，表示已下载完时再打开一次，之后它可以在 `resource-pack-load-seconds` 规定的时间内不作任何回应。它一重新回应就应关闭。对于由 Calcite 提供给这类游戏的资源包则不需要调用。
- `connection_resend(connection)` 用于从现在起要以不同方式看到同样方块和物品的已接管客户端，例如在游戏中接受了资源包之后。Calcite 会将其已有的区块再发送一次，由近到远，以其接收的速度发送，并排在尚未收到的区块之后。每个区块都像其他包一样作为帧到达，因此请按现在的方式转译。在此期间客户端保留其区块，其中的变化和移动照常发送，所以在某个区块到达之前，客户端可能会在其中看到以两种方式转译的方块。其物品栏以及打开的菜单中的物品会立即发送。实体不会重新发送。请在 play 状态下调用，每次变化只调用一次，因为在尚有区块未发送时再次调用会重新开始。
- `connection_resend_chunk(connection, chunk_x, chunk_z)` 用于收到整个区块比收到其中变化列表更合适的已接管客户端。1.13.2 及更早的游戏会自行为 `section_blocks_update` 中的每个方块计算光照，因此远高于地面的大片地板会让它卡住数秒，而区块自带光照。请取消该变化，调用此函数，并在区块到达时进行转译。它会等待调用之前变化的光照，多数情况下在几刻之内到达，并包含截至发送时的所有变化。
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` 用于以其他方块代替其不认识的方块来显示的已接管客户端。客户端会自行计算发生变化的方块周围的光照，因此显示为不发光方块的灯会一直是暗的，直到区块再次到达。转译这样的变化时，请对光照所及的每个区块（包括相邻区块）用光照所及的区段调用此函数，服务器的光照一经算出，多数情况下在下一刻，客户端就会收到带有该光照的 `light_update`。无需取消任何内容。
- 传入 `TRANSLATE_FLAG_CONNECTION_HEAP`（仅限原生 Calx SDK 插件；其他运行时和未导出 `calcite_sdk_frame_root` 的 C 插件会收到 `unsupported`）会在每个已接管连接的独立持久堆中运行 `CALL_KIND_FRAME` 调用，堆大小受插件的 `heap-mb` 预算限制。通过 `calcite.abi.connection_frame` 和 `ConnectionFrames` 处理器分发帧：SDK 会在首帧创建处理器并在后续帧中复用，在连接关闭、调用失败或插件卸载或禁用时释放该连接的堆。从未运行过帧的连接在关闭时不会分配连接堆。整个服务器同时活跃的持久连接堆数量与游戏端口允许的连接数相同，即 `max-players` + 256 个，但最多 768 个，以便为世界生成和其他插件留出一部分；超出上限的连接会按失败即关闭处理并记录警告日志，不会计为插件故障，也不会禁用插件。第一个连接会立即记录，其后一分钟内的连接会合并为一行并注明数量。

带有自己的方块、菜单和负载的模组，其服务器端通常需要 [live 实例](live-instance.md#clients-with-the-mod)，它还会收到客户端在插件命名空间下任何频道上发送的内容。

参考文档（英文）：[net](../../../../../docs/plugins/api/net.md)。
