---
title: 任务和消息
description: 延迟或定时运行代码，以及在插件的各个实例之间和向其他插件发送数据。
---

# 任务和消息

任务在一段延迟之后运行插件的回调，可以只运行一次，也可以重复运行；到期时，它在所跟随的对象当时所在的位置运行。消息把字节从插件的一个实例带到另一个实例，或带到另一个插件，并在之后的某个阶段到达，从不在发送它的调用期间到达。任务或消息所需的内容都以字节形式随其传递。

失败的处理函数不会安排任务，也不会发送消息：它安排的任务和发送的消息会与它的其他更改一起被丢弃。

## 示例 {#example}

全局实例每五分钟向每名在线玩家发送一条提示。消息到达时，由当时拥有该玩家的区域处理。

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` 在插件加载时为全局实例安排一个重复任务。任务以及插件自身实例之间的消息都不需要能力。

## 任务 {#tasks}

`task_schedule` 安排的任务会跟随用 `TaskOn` 指定的所有者。`TaskOn.Global` 表示全局实例，`TaskOn.Player(p)` 表示玩家。全局任务在全局阶段运行，使用 `GlobalCtx`。玩家的任务在世界阶段运行，在当时拥有该玩家的区域中运行，使用 `RegionCtx`，玩家离开时任务随之消失。区块的任务用 `TaskOn.Chunk(c)` 安排，句柄来自 [`chunk_at`](worlds-and-blocks.md#chunks)，在同一阶段于区块所在的区域中运行。运行时间到来时如果区块没有完全加载，这一次会被跳过，因此只运行一次的任务就此丢失。区块卸载时任务随之消失。实体的任务用 `TaskOn.Entity(e)` 安排，在同一阶段于实体所在的区域中运行，实体消失或卸载时任务随之消失。玩家的实体视为该玩家。

`delay` 和 `period` 以游戏刻为单位。在第 T 刻安排的任务首次在第 T + `delay` 刻运行，`delay` 为 0 时按 1 计算，因此任务从不在安排它的那一刻运行。`period` 大于 0 时，此后每隔 `period` 刻再运行一次，直到被取消或其所有者消失；为 0 时只运行一次。如果某一刻已没有时间运行只运行一次的任务，该任务会改在下一刻运行。因为该刻已结束而被服务器[中途停止](#messages)的任务也是如此。重复任务则跳过这一次，等待下一次。

回调是插件自选的一个数字，宿主会把它连同捕获数据（安排任务时给出的字节）一起交回。`@task` 用于 `fn(ctx: RegionCtx, captures: List<u8>)`，或使用 `GlobalCtx` 的同样形式，它会选定这个数字，并生成该组件的 `after(ctx, on, delay, period, captures)` 来安排任务。跟随玩家、实体或区块的任务使用 `RegionCtx`，全局任务使用 `GlobalCtx`。`fn(ctx: GlobalCtx)` 上的 `@every(ticks:, delay:)` 是一个没有捕获数据的全局定时器。捕获数据最多 64 KiB。在其中放入任务重新找到目标所需的内容，如玩家的 UUID，就像 [Homes 示例](../../../../../plugins/samples/homes/homes.calx)的预热那样。

一个插件最多可以有 65,536 个任务。在区域中安排的任务在游戏刻结束时的同步屏障处提交。如果多个区域在同一游戏刻内占用了插件最后的空闲名额，区域 ID 较小者优先，其次按任务的安排顺序；宿主会为每个被拒绝的任务记录日志，其句柄随之失效。

从 API `1.159` 起，可用 `calcite.kit.schedule_until_leave` 在玩家退出、实体消失或卸载、区块卸载时收到回调。假设有两个 `@task` 组件，`schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` 会安排 `Ready` 在 20 个游戏刻后用 `RegionCtx` 运行。也可以在 `on_call` 中自行按回调编号分派。

任务提交后，如果所有者在单次任务运行前或等待下一次重复运行时离开，同一句柄就会指向一个全局单次任务。清理期间不会执行插件代码。`on_leave`（这里是 `Left`）预定在下一个任务刻运行，收到原来的 `captures` 和无法访问区域的 `GlobalCtx`。通常的每刻预算仍然适用，此时仍可取消任务。此时玩家的会话数据已经清除，之前保存的玩家句柄会返回 `stale_handle`，同一玩家也可能已经回来。请把所需内容全部放进 `captures`，并为每次预留加上单独的标记，不要只存 UUID。

新关联的所有者有 600 个游戏刻的等待期。若临时实体始终未出现，等待期结束时，已提交的任务会视其为已离开。跨区域移动、暂时没有所属区域或因客户端配置而暂停都不算离开。安排任务失败、单次任务正常完成、取消任务、回滚、任务在同步屏障处被拒绝、插件卸载或替换都不会触发 `on_leave`。服务器停止时两个回调都不会运行，因此请在 `on_unload` 或下次加载时清理已保存的数据。热重启会保留任务。

单次任务到期时，如果其区块尚未完全加载，任务会继续等待并稍后运行。使用 `task_schedule` 时任务会丢失。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | 安排一个任务并返回其句柄。`owner` 是一个 `TASK_OWNER_*`，`key` 是其句柄，全局实例为 0。`schedule(ctx, on, delay, period, callback, captures)` 和 `@task` 的 `after` 对其进行了封装。区域或全局实例。 | 所有者未知、捕获数据超过 64 KiB，或插件已有 65,536 个任务时返回 `bad_argument`。键不是该所有者类型的句柄时返回 `bad_handle`。玩家在游戏刻开始时不在线、实体不在，或区块句柄已失效时返回 `stale_handle`。 |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | 返回跟随玩家、实体或区块的任务句柄。区域内申请的句柄在到达同步屏障前是临时的。可以在 `RegionCtx`、`GlobalCtx` 或 `ServerCtx` 中调用。 | 适用 `task_schedule` 的错误规则。选择 `TaskOn.Global` 也会返回 `bad_argument`。 |
| `task_cancel(task)` | 取消一个任务，包括本游戏刻到期但尚未运行的任务。`cancel_task(ctx, task)` 对其进行了封装。区域或全局实例。 | 句柄不是任务时返回 `bad_handle`。任务已不在等待执行，或属于其他插件时返回 `stale_handle`。 |

在任务内用 `task_current` 获取其句柄。此时单次任务已经出队。对重复任务，`task_queued` 仍能看到下一次执行，直到任务被取消。`task_pending` 和 `task_cancel_all` 与 `task_cancel` 看到的任务相同，包括本次调用的更改和区域的临时句柄。在同一会话内，玩家可以把任务带到另一个区域。其他区域的更改在同步屏障处生效。批量取消后新安排的任务会保留。`task_cancel_all` 会取消插件在所有玩家和区域中能看到的全部任务，包括 `@every` 的定时器。如果只想取消其中一部分，请查看 `task_pending` 每一行的所有者，再用 `task_cancel` 取消。服务调用所安排或取消的任务，要等最外层的调用结束后才能看到。热重启后，用 `task_schedule` 安排且已到期的单次任务仍会运行，但无法再查看或取消。用 `task_schedule_until_leave` 安排且已到期的任务在交接期间仍留在队列中，可查看和取消，直到任务运行或新宿主确认所有者已离开。

## 消息 {#messages}

消息发往一个 `To`：`To.Global` 表示插件的全局实例，`To.Player(p)`、`To.Entity(e)` 和 `To.Chunk(c)` 表示消息到达时拥有该玩家、实体或区块的区域。如果届时实体已消失或卸载，发往它的消息会被丢弃；如果区块没有加载，发往它的消息也会被丢弃。发送成功表示消息已被接受，而不是已送达：目标仍可能在消息到达之前消失。

接收方按通道区分消息，通道是一个数字。带有 `@message(channel:, region:, global:)` 的结构体用其 `send(ctx, to, how)` 发送，该方法将其编码为 NBT，并在该通道上被读回，通道默认是根据结构体名称生成的数字。`region` 和 `global` 指定在消息到达处处理它的函数，即 `fn(ctx: RegionCtx, m: Self) ! AbiError` 以及使用 `GlobalCtx` 的同样形式。到达处没有处理函数的消息会被丢弃。处理函数不会得知消息的发送者，也不会得知消息发给了哪名玩家，因此请把这些信息放进消息中。

`Delivery` 决定当消息送达时目标玩家已离开该如何处理。默认丢弃。使用 `Delivery { offline_keep: true }` 时，消息会保留到玩家再次进入，服务器上最多保留 1,024 条、共 8 MiB；超出时丢弃。使用 `Delivery { load: true }` 时，发往未加载区块的消息会在同样的上限内保留，同时由服务器加载该区块。该区块占用所有插件共享的 [`plugin-terrain-tickets`](../guide/configuration.md) 中的一个名额，因此名额用完时消息会等待。消息送达后，区块可以再次卸载。

消息也可能在某个已没有时间留给该插件的游戏刻送达。此时它会等到下一刻，并排在较新的消息之前。插件在某一刻收到过一条消息后，若其每刻预算剩余不足十分之一，该刻的其余消息也会这样等待，因此大量小消息不会累积成一次故障。服务器上最多有 1,024 条、共 8 MiB 的消息可以这样等待；超出时丢弃，并写入日志。当其中一半已被占用时，仍有消息在等待的插件会一直收到消息，直到预算用完，此时超出预算又会算作故障。

在跟不上进度的服务器上，处理函数还在运行时，游戏刻就可能结束。服务器随后会停止该调用，[它加入队列的任何内容都不会发生](capabilities-and-budgets.md#budgets)。这条消息会在下一刻从头再处理一次，并排在较新的消息之前，这一次只有插件的 tick 预算能停止它。它写入[数据文件夹](data-and-config.md#the-data-folder)的文件会保留，因此写文件的处理函数必须能够重复写入。只运行一次的任务也是如此。

宿主在每个游戏刻结束时的同步屏障处路由消息，并在全局阶段和世界阶段开始时再次路由。每条消息按固定顺序送往下一个运行其目标的阶段：先是保留的消息，然后是全局实例的消息，然后按区域 ID 升序是各区域的消息，每个发送者的消息按其发送顺序排列。来自全局实例的消息在同一游戏刻的世界阶段到达玩家所在的区域。从区域发往全局实例的消息在下一个全局阶段到达；如果是在数据包阶段发送的，则在同一游戏刻稍后到达。从区域发往玩家的消息在下一个游戏刻的数据包阶段到达。服务器目前将整个世界作为一个区域运行。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | 在某个通道上向插件自己的某个实例发送负载。`target` 是一个 `MESSAGE_TARGET_*`，`key` 是其句柄，全局实例为 0。`flags` 即 `Delivery` 的标志：1 表示为离线玩家保留，2 表示加载区块。`send(ctx, to, channel, payload, how)` 和 `@message` 结构体的 `send` 对其进行了封装。区域、全局实例或网络调用。从网络调用中发送时，只有在调用成功返回后才会发出。 | 目标未知、`flags` 大于 3 或负载超过 1 MiB 时返回 `bad_argument`。`bad_handle` 和 `stale_handle` 与 `task_schedule` 相同。在网络调用中以实体为目标时返回 `unsupported`。 |
| `message_send_plugin(plugin, channel, payload)` | 按插件 ID，在某个通道上向另一个插件的全局实例发送负载。需要 `messaging`，该能力在申请后即授予。`send_plugin(ctx, plugin, channel, payload)` 对其进行了封装。区域或全局实例。 | 没有 `messaging` 时返回 `missing_capability`。插件未加载时返回 `not_found`。负载超过 1 MiB 时返回 `bad_argument`。 |

接收方插件在其全局实例中、在该通道上收到负载，与收到自己的消息相同。接收方中带有显式 `channel:` 和 `global` 处理函数的 `@message` 结构体会读取它，因此发送方传入该通道，以及一个字段相同的结构体的 NBT：`send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`。

插件卸载时，其任务以及发往它和来自它的消息都会被丢弃。

在带有 [live 实例](live-instance.md#later)的插件中，任务和消息能看到它的内存，但不能使用 `live_*` 函数。

参考文档（英文）：[task](../../../../../docs/plugins/api/task.md)、[message](../../../../../docs/plugins/api/message.md)。
