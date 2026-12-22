---
title: 世界和方块
description: 查找世界，读取和设置方块与方块实体、整个区块段、声音和粒子。
---

# 世界和方块

插件用 `World` 句柄指代世界，每个已加载的维度对应一个。方块调用接受一个世界和调用方区域中的一个 `BlockPos`，方块以运行时方块状态 ID 表示，与[世界生成](worldgen.md)中相同。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

宿主可以查找世界，在区域调用中读取方块和高度图，并在[生物 AI 提供者](providers.md#mob-ai)、[战斗提供者](providers.md#combat)和[方块规则提供者](providers.md#block-rules)之外的区域调用中设置方块。[权限检查](providers.md#permission-checks)两者都不能做，这些调用在其中返回 `wrong_phase`。

## 世界 {#worlds}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `world_by_name(name)` | 某个维度 ID（如 `minecraft:the_nether`）对应的已加载世界。 | `not_found`。在宿主没有世界列表的地方返回 `wrong_phase`。 |
| `world_name(world)` | 世界的维度 ID。在世界生成调用中同样可用。 | 世界未加载时返回 `stale_handle`。 |
| `world_top_y(world, x, z, heightmap)` | 按原版的某个高度图（`HEIGHTMAP_WORLD_SURFACE` 等），某一列中最高方块上方的 Y。读取的方块与 `block_get` 相同。 | 对 `HEIGHTMAP_WORLD_SURFACE_WG` 和 `HEIGHTMAP_OCEAN_FLOOR_WG` 返回 `bad_argument`，只有正在生成的区块才保留这两种高度图。其他世界或调用区域之外的列返回 `out_of_region`。该列的区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |
| `world_play_sound(world, sound, at, volume, pitch)` | 向范围内的玩家播放一个声音事件。音量和音调为 1 表示正常。 | |
| `world_particles(world, particle, at, spread, count, speed)` | 向范围内的玩家显示粒子，与 `/particle` 相同。 | |
| `world_create(name, settings)` | 在插件的命名空间中创建或加载一个世界，从下一个游戏刻起可用。`settings` 是一个 NBT 复合标签：`dimension_type`、`generator`、`storage` 和 `seed`。仅限全局实例。需要 `dynamic_worlds` 功能和能力。 用 `world_name` 查询返回的句柄：结果为 `pending`、已就绪的世界名称或 `io_error`。 | 同名世界已加载或正在等待打开时返回 `conflict`。 |
| `world_open_state(world)` | 返回 `pending`、`ready` 或 `failed`。世界在成功打开后的第一个游戏刻边界发布；发布前无法按名称查找。如果打开操作仍在准备，句柄在下一个游戏刻后可能仍处于等待状态。 | `stale_handle` |
| `world_unload(world, save)` | 卸载插件创建的世界。如果世界内有任何玩家，则拒绝卸载，不会移动玩家。请将玩家传送到其他世界后重试。只有在写入持久化之后才报告成功。需要 `dynamic_worlds`。 请将 `save` 设为 `true`，收到 `pending` 后再次调用以查询结果。 | 有玩家或待处理工作时返回 `conflict`。 |

未受信任的插件只有在管理员于 `plugins/capabilities.toml` 中授予时，才能获得 `dynamic_worlds` 能力。受信任的插件在请求时即可获得。输入日志记录打开和卸载世界的结果。回放使用这些结果，无需打开存储或将更改写入磁盘。 启用 `rescue-journal=true`（默认值）时，服务器会为动态 Anvil 世界写入救援日志，并在插件重新打开世界前恢复其存储。

`storage_claim(target, format)` 在加载时注册命名的存储选项，格式版本必须非零。`anvil` 和 `memory` 是保留名称。协商选择存储提供方的功能仍未启用，注册不会打开存储。

在固定存储提供方的回调中，`storage_file_read`、`storage_file_replace`、`storage_file_rename`、`storage_file_remove` 和 `storage_file_sync` 使用打开请求中的不透明句柄。只有存储工作线程持有该实例的有效句柄时才能调用这些函数。名称相对于存储目录，并遵循插件文件沙箱规则。

要克隆模板，请在 `calcite.properties` 中将 `world-templates` 设为绝对目录或相对于服务器存档目录的路径。将离线 Anvil 世界放在子目录中，并将子目录名称作为可选 NBT 字符串 `source` 传给 `world_create`。名称只能含 ASCII 小写字母、数字、`_` 和 `-`。Calcite 在 tick 线程之外复制 `region`、`entities`、`poi` 和 `data`，并在 tick 屏障发布世界。目标已存在时直接重新打开，不会覆盖。不会复制 `level.dat` 或玩家文件；维度和生成器仍由创建设置决定。

`world_snapshot(world)` 保存并卸载空世界，然后替换其唯一的快照。`world_rollback(world)` 卸载世界并恢复快照。`world_delete(world)` 卸载并删除实例和快照，不改变模板。这些操作需要动态 Anvil 世界和 `rescue-journal=false`，仅适用于服务器新建或从模板克隆的世界。收到 `pending` 后重复调用查询结果。已有文件夹没有服务器的所有权标记时会返回 `conflict`。世界中有玩家或仍在处理任务时也会返回 `conflict`，不会移动玩家。关闭后，用 `world_create` 按名称重新打开以获取新句柄。回放使用已记录的结果，不执行文件操作。

## 真实世界边界 {#real-world-borders}

在全局上下文中调用 `world_border(world)` 可读取真实边界的中心、当前和目标直径以及过渡剩余刻数。有 `world_write` 权限时，可调用 `world_set_border_center(world, x, z)` 和 `world_set_border_size(world, diameter, ticks)`。要在 30 秒内缩至直径 40 方块，请传入 `40.0, 600`；传入零刻则立即调整。两种调用都不需要 `console` 权限。设置函数会验证并将更改入队，调用成功后在刻屏障处应用，调用失败则丢弃。更改仅影响指定世界。与虚拟边界不同，真实边界会影响游戏玩法。

有 `world_write` 权限时，全局插件还可修改指定世界的 PvP（`world_set_pvp`）、生物生成规则（`world_set_spawning`）、难度（`world_set_difficulty`）、默认时钟（`world_set_time`）和天气（`world_set_weather`）。这些更改也会在调用成功后的刻屏障处应用。

`terrain_block_get` 和 `terrain_top_y` 可查询调用区域以外的目标。区块尚不完整时返回 `pending`，且不会加载区块。具有 `world_write` 时，`terrain_request` 可在不移动玩家的情况下排入临时加载票据。请在之后的刻重新查询。

## 方块 {#blocks}

写入接受 [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate) 标志，与原版的 `setBlock` 相同。常用值为 `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`。写入需要 `world_write`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `block_get(world, pos)` | 某个位置的方块状态，取自调用运行时的世界。在 `mob_ai` 的 `sense` 中是本游戏刻任何实体移动之前的状态，在 `act` 中是该生物回合开始时的状态，包含之前的回合所做的更改；在 `combat` 调用中是攻击时的状态。世界上方和下方是 `minecraft:void_air`。 | 其他世界或调用区域之外的位置返回 `out_of_region`。所在区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |
| `block_set(world, pos, state, flags)` | 在调用成功之后设置某个位置的方块状态，与原版的 `setBlock` 使用 `flags` 时相同。参见[方块何时被设置](#when-blocks-are-set)。 | 位置在世界上方或下方、状态不存在或标志未知时返回 `bad_argument`。其他世界或调用区域之外的位置返回 `out_of_region`。所在区块未完全加载时返回 `not_found`。一次调用（包括其服务）超过 32,768 个方块时返回 `budget_exceeded`。未加载的世界返回 `stale_handle`。在 `mob_ai`、`combat` 或 `block_rules` 调用或权限提供者的调用中返回 `wrong_phase`。 |
| `blocks_read(world, box)` | 某个 `BlockBox` 内的所有方块状态（包括两个角），以小端序 `u32` 按先 Y、再 Z、再 X 的顺序排列，X 变化最快。最多 4,096 个方块，例如 16×16×16 的立方体。每个方块与 `block_get` 读取的相同。 | 超过 4,096 个方块或某条边方向颠倒时返回 `bad_argument`。其他世界或框延伸到调用区域之外的区块时返回 `out_of_region`。框内某个区块未完全加载时返回 `not_found`，不读取任何内容。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |
| `blocks_write(world, box, states, flags)` | 按相同顺序设置框内的所有方块状态，每个方块的设置方式与 `block_set` 相同。最多 4,096 个方块。 | 超过 4,096 个方块、某条边方向颠倒或状态不是每个方块 4 字节时返回 `bad_argument`。`block_set` 对其中任一方块会给出的拒绝都会拒绝整个框，什么都不会设置。 |
| `block_entity_nbt_read(world, pos)` | 方块实体的 NBT，与 `/data get block` 显示的相同。 | `out_of_region`、`not_found`。 |
| `block_entity_nbt_merge(world, pos, nbt)` | 将 NBT 合并到方块实体中，与 `/data merge block` 相同，并发送给客户端。 | `out_of_region`、`not_found`。 |
| `container_set_loot_table(world, pos, table, seed)` | 像 `/data merge block` 一样，为本区域内已加载的容器方块设置尚未生成的战利品表和种子。需要 `world_write`。可以在同一次调用中先用 `block_set` 放置容器，再调用此函数。种子为零时使用常规随机源。 | 战利品表 ID 无效或方块不支持战利品表时返回 `bad_argument`。 |

## 方块何时被设置 {#when-blocks-are-set}

调用的写入不会在调用运行时设置。宿主在调用发出每个写入时检查它，并把它与调用一起保留。只有成功的调用才会设置它的方块：返回错误、发生故障或超时的调用一个也不设置，而同一步骤中在它之前的调用仍会设置自己的方块。

方块在发起调用的步骤结束时设置。一个步骤是一条命令、一个数据包及其引发的事件、一次补全建议的回复、一名玩家离开，或一个方块或实体的一次刻。玩家进入游戏时，其加入单独是一个步骤。一刻分三个步骤为玩家运行回调，顺序如下：已完成的 I/O、刻开始时送达的消息、尚未回调的加入以及 `tick_start`；全局刻及其全局消息和任务；然后是该刻到期的其他消息和任务。后面的步骤能看到前面步骤设置的方块，但一个任务看不到同一步骤中到期的另一个任务设置的方块。方块按调用发出写入的顺序设置，排在该步骤此前已排队的内容之后。设置方块所引发的内容随后逐轮进行：邻居更新、方块回调，以及它们发出的写入。超过 512 轮的链在那里停止，服务器会记录跳过了多少个方块。设置方块和它引发的回调各占一轮，所以如果回调设置的方块会再次引发该回调，它大约重复 256 次。

世界和连接处理完毕后，`tick_end` 的处理函数构成单独的步骤。全局处理函数结束后，排队的写入会一起生效。

因此，调用本身和同一步骤中在它之后运行的处理函数都读不到它的写入：紧接在 `block_set` 之后的 `block_get` 返回旧状态。宿主无法在写入设置之前展示它，因为 `setBlock` 留下的结果可能与请求的状态不同。在空中设置的沙子会落下，下方没有东西的火把会掉落，方块的 `onPlace` 也可能改变它。只在调用成功之后才设置方块，也意味着中途失败的调用会让世界保持原样。

## 恢复更改 {#restoring-changes}

API 1.5 新增 `world_restore(world, plan)`，用于撤销一组相关的更改，例如被破坏的箱子、它散落的物品以及玩家从中捡起的物品。只有当方块、物品和槽位仍然是计划所预期的内容时，它才会更改它们。否则它会报告冲突，什么都不更改。

该调用需要 `world_write` 和 `action_audit`（由运营者在 `plugins/capabilities.toml` 中授予），还需要一个 `"world_restore_result"` 处理函数，结果只会送到那里。请从区域调用中发起它，例如命令或任务。[操作记录事件](events.md#blocks-items-and-inventories)的处理函数无法发起它，因此请用 `data_write` 保存它们的记录，之后再据此构建计划。

计划是一个 NBT 复合标签：

| 键 | 内容 |
| --- | --- |
| `key` | 可选的 Long，会在结果中返回。 |
| `flags` | 可选的方块 `BlockUpdate` 标志，为 Int。必须包含 `BLOCK_UPDATE_SUPPRESS_DROPS` 和 `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`，因此计划替换的容器不会散落任何东西。默认值另加 `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`。 |
| `blocks` | 要设置的方块。每项包含 `pos`（三个整数）、`expect`（那里必须存在的状态，写法与破坏记录的 `after` 相同）、`state`（要设置的状态，写法与其 `before` 相同）、可选的 `expect_entity`（那里必须存在的方块实体，省略表示没有方块实体）和可选的 `entity`（新方块实体的数据，取代它原有的数据，因此容器只装有它给出的 `Items`；它没有 `server_data` 时，`minecraft:vault` 保留自己的 `server_data`）。没有 `entity` 时，方块实体保持设置方块后的样子。 |
| `items` | 要收回的掉落物。每项包含 `uuid`（物品实体的 UUID 字符串，与 `spills` 和拾取记录给出的相同）、`expect`（它必须持有的物品堆，包括数量）和可选的 `take`（收回多少，从 1 到该物品堆的数量；默认全部收回）。 |
| `slots` | 要设置的玩家槽位。每项包含 `player`（UUID 字符串）、`slot`（9 到 45 的菜单槽位，编号方式与拾取记录相同）、可选的 `expect`（那里必须存在的物品堆；槽位为空时省略）和可选的 `set`（要放入的物品堆；省略则清空槽位）。 |

一个计划最多包含 4,096 项，且同一项不能出现两次。宿主在调用时检查计划：

* 计划为空或格式错误、状态无法解析、物品堆无效、`take` 超出范围、槽位的 `set` 与其 `expect` 相同，或 `flags` 不含 `BLOCK_UPDATE_SUPPRESS_DROPS` 和 `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` 时返回 `bad_argument`。`entity` 的 `Items` 不全是各有独立 `Slot` 且数量至少为 1 的物品堆，或 `entity` 会自行填充（带有 `LootTable` 或 `ejecting_loot_table`，或带有 `container` 或 `container_loot` 组件，不论是否带 `minecraft:`）时，也返回 `bad_argument`。
* 计划会使某种物品比找到的更多时返回 `conflict`。对每种物品（按其 ID 和组件区分），计划的 `entity` 标签超出 `expect_entity` 的数量，加上 `set` 物品堆超出 `expect` 的数量，不能超过 `items` 收回的数量。`entity` 所含的物品堆是其 `Items`、`Book`、`RecordItem` 和 `item` 中的物品堆，以及 `minecraft:vault` 的 `server_data.items_to_eject` 中的物品堆；没有 `entity` 的方块不计入；`entity` 没有 `server_data` 时，`expect_entity` 的 `server_data` 也不计入，因为 `minecraft:vault` 会保留它。方块本身不计入，构成方块的东西（例如饰纹陶罐的 `sherds`）也不计入，物品内部的物品（例如潜影盒的内容物）也不计入。因此，除了容器的内容物，也要收回被破坏容器自身的掉落物。这项检查防止撤销复制物品，并不限制 `world_write` 在其他情况下能创建的东西。
* 方块在调用区域之外时返回 `out_of_region`。在 `block_set` 会返回 `wrong_phase` 和 `stale_handle` 的情况下，也返回这些状态。物品可以在世界中的任何位置，槽位可以属于任何在线玩家。插件没有订阅 `"world_restore_result"`，或调用不能发起恢复时，也返回 `wrong_phase`。
* 计划超过 4,096 项或 1 MiB，或已有 256 个恢复在等待时，返回 `budget_exceeded`。

计划在下一个游戏刻开始时运行，每个游戏刻最多 16 个，按发起顺序执行，所有插件合计最多 256 个等待，本游戏刻要运行的计划和尚未送达的结果也计入。然后服务器将每一项与世界进行比较：

* 方块所在区块未完全加载（`unloaded`），其状态或方块实体不是计划所预期的（`changed`），它带有 `entity` 但其 `state` 没有可接收数据的方块实体（`no_block_entity`），或者被其他插件的区域框拒绝（`guarded`）时，该方块冲突。
* 该世界中没有该 UUID 的掉落物（`missing`），或其物品堆不是 `expect`（`changed`）时，该物品冲突。已合并到其他物品中、进入漏斗或已消失的物品视为缺失。
* 玩家不在线（`offline`），或槽位中不是 `expect`（`changed`）时，该槽位冲突。

如果有冲突，服务器什么都不更改。否则它会收回物品、设置槽位，然后按顺序设置方块，每个方块都带上其 `entity`。所有方块都设置完毕后，若 `flags` 含 `BLOCK_UPDATE_NEIGHBORS`，才按同样的顺序通知它们的相邻方块，因此一个方块的消失不会破坏计划要设置的另一个方块，例如活塞头之后的活塞底座。形状更新仍在每个方块设置时进行，因此计划同时移除一个方块和立在它上面的东西时，应先列出上面的东西。无论哪种情况，插件的每个 `"world_restore_result"` 处理函数都会收到一次 `record`（插件的预算已没有剩余时间的处理函数晚一个游戏刻收到），包含：

| 键 | 内容 |
| --- | --- |
| `schema` | Int 1。 |
| `key` | 计划的 `key`（如果有）。 |
| `tick`、`time` | 服务器游戏刻和以毫秒为单位的 Unix 时间。 |
| `world` | 维度 ID。世界已卸载时省略。 |
| `outcome` | `"applied"` 或 `"conflict"`。 |
| `conflicts` | 每个冲突一个复合标签：`kind`（`"block"`、`"item"`、`"slot"` 或 `"world"`）、`index`（它在计划列表中的位置）、`reason`（`"unloaded"`、`"changed"`、`"missing"`、`"offline"` 或 `"no_block_entity"`），对于 `changed` 还有 `found`：以文本表示的状态，或找到的方块实体、物品堆或槽位，没有时为空复合标签。成功应用时为空。 |
| `op` | 成功应用时为会话内的操作编号，与记录的 `op` 来自同一个计数器。 |
| `failed` | 成功应用时，每个未生效的条目一个复合标签，包含 `kind`、`index` 和值为 `"failed"` 的 `reason`：无法设置数量的物品，或所有方块设置完毕时不是其 `state` 的方块（例如放置时就被点燃的 TNT），或 `entity` 未能载入、或丢失了它给出的物品堆（例如放在容器没有的槽位中）的方块。所有条目都生效时省略。 |
| `trimmed` | 记录会超过 1 MiB 的事件上限时为 Byte 1，此时每个冲突的 `found` 都被省略。 |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## 保护、记录和编辑世界 {#protect-log-and-edit}

API 1.8 为区域保护、更改记录和大规模编辑提供了专门的调用。`calcite.world_tools` 为它们提供了类型封装。读取更改需申请 `action_audit`，其余需申请 `world_write`。原始调用为 `world_changes_watch`、`world_changes_read`、`world_guards_set`、`world_edit`、`world_edit_read`、`world_edit_end`、`world_copy`。

`set_guards` 替换本插件在某个世界中保护的区域框。服务器会自行将它们应用于爆炸、火、流体、活塞、生物、生长以及 [`world_guards_set`](api/world.md#world_guards_set) 中的其他原因，不调用插件。使用 `deny_from_outside` 可在边界处阻止水或活塞，而不影响框内的。区域框重叠时，以涉及该原因且优先级最高的为准。重新加载或插件因错误被停用后，区域框仍然保留，因此只需在变化时重新设置。它们随世界一起保存，因此重启后从第一刻起就生效；插件不在时，其区域框会等它回来。

同样的区域框也能阻止玩家破坏、建造、打开容器、使用门、伤害动物等行为，即 `ACT_BREAK` 到 `ACT_WARP`；`all_player_acts` 汇集了常用的几项。`members` 指定传给 `set_guards` 的哪个名单可以做这些事，`exempt` 列出任何区域框都不拒绝的玩家，`message` 会显示给被拒绝的玩家，`corners` 将区域框裁剪为多边形。

区域框还可以拒绝进入（`ACT_ENTER`）和离开（`ACT_LEAVE`）、丢弃和拾取物品、末影珍珠和紫颂果；使用 `all_commanded` 还可拒绝命令和其他插件所做的更改。插件自己的区域框从不阻止它自己，为成员执行的命令或编辑也会放行。命令传送、加入服务器和重生始终可以让玩家进入，`/summon` 和 `/kill` 不会被拒绝。设置 `mobs` 后，区域框关于生成的规则只针对这些实体类型。给区域框设置 `tag` 后，无论玩家以何种方式进出，`"player_boxes_changed"` 都会告知本插件。要自行决定某个行为，请取消 `"block_break"`、`"block_place"`、`"player_interact_block"`、`"player_interact_entity"` 或 [`"player_attack_entity"`](events.md)。

`watch_changes` 保存此后世界中的每个方块更改；除非 `data` 为 false，还会保存容器槽位和方块实体数据的更改。每个更改都注明原因，并在服务器知道时注明玩家或实体、插件以及来源方块。世界生成不会被记录。设置 `items` 后，还会保存每个掉落物的去向：掉落、被取走、并入另一个或丢失，其 UUID 可由 `ItemIds.of` 读取。穿过传送门的掉落物会记为在一个世界中丢失，在另一个世界中出现。设置 `entities` 后，还会保存物品展示框、画、盔甲架、船、矿车和末影水晶的放置与消失，并附上可将其放回的数据。

用 `read_changes` 分页读取，并在从其 `next` 继续之前先存好每一页，因为继续读取会让服务器丢弃之前的更改。如果 `missed` 不为 0，说明插件读取太慢，已丢失相应数量的更改。

`Edit` 收集方块并交给 `queue`，由它分摊到多个刻中，并加载所需区块。大型编辑的各部分并行进行，因此每个方块只设置一次。`read_edit` 返回进度，并在结束后返回撤销所需的行。`queue_rows` 应用这些行，并保留之后又变动的方块。编辑不会在服务器停止后继续。其他插件的区域框可能阻止编辑中的方块，这些方块计为冲突。`set_line` 和 `fill` 中每一行向东的方块只占一个方块的空间，`set_biome` 设置生物群系，`add_entity` 和 `remove_entity` 添加和移除实体；撤销时这些都会恢复。

`copy_area` 可复制最多 268,435,456 个方块的框，无论远近，包括方块实体数据，并可按要求包括生物群系和实体。完成后用 `read_edit` 读取各行，再用 `paste` 将每一页移动任意距离后粘贴，或先通过 `rows_in` 旋转或筛选。一个插件的复制、编辑和撤销行在一个世界中最多占用 64 MiB。无论有多少区域框，查询一次都远不到一微秒；监视会让每次方块更改多花一点时间；没有插件监视的世界不会记录任何内容。

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

## 区块 {#chunks}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | 整个区块段的方块状态和生物群系，以 `ChunkSection` 形式返回。 | `out_of_region`、`not_found`。 |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | 替换整个区块段，重新计算其光照并发送给客户端。需要 `world_write`。 | `out_of_region`、`not_found`。 |
| `chunk_at(world, chunk_x, chunk_z)` | 某个区块坐标处的区块，用于读取其 NBT。 | `out_of_region`、`not_found`。 |
| `chunk_nbt_read(chunk)` | 区块按 Anvil 格式保存的 NBT，放在临时缓冲区中，供 `scratch_read` 读取。 | `out_of_region`、`not_found`。 |

`player_play_sound` 和 `player_particles` 只向指定玩家发送，不在服务端检查距离。两个粒子函数都只接受不需要选项的类型。

方块实体和区块数据调用需要在普通区域调用中操作该区域内已完整加载的区块。写入仅在调用成功后生效；读取只能看到已提交的数据。`chunk_at` 返回的句柄可以跨调用保留。区块事件提供的句柄仅在回调期间有效。每次读取都会检查区块是否仍在调用方区域内完整加载。用 `scratch_read` 读取未压缩的 Anvil NBT，用 `scratch_free` 释放缓冲区。

## 镜像和旋转选区

用 `blocks_transform` 对长方体区域中的方块状态先做镜像变换，再做旋转。检查返回的缓冲区后再写入世界。方块实体数据需要单独处理。

参考文档（英文）：[world](../../../../../docs/plugins/api/world.md)、[block](../../../../../docs/plugins/api/block.md)。
