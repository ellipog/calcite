---
title: live 实例
description: 让原生插件的内存从启动保留到卸载，在服务器线程上立即更改世界、实体和玩家，以及需要注意的事项。
---

# live 实例

拥有 `live` 能力的插件有一个 live 实例：插件自己的一个值，在各次调用之间一直留在内存中。服务器在服务器线程上调用它，它用 `live_*` 函数更改的内容立即生效，因此下一行代码读到的就是新的方块、实体或物品堆。它适合拥有自己的机器、网络或载具的模组，在这类模组中，一处更改会在同一刻内引出另一处更改。

只有用 1.22 或更高版本 SDK 构建的原生插件才能拥有它：`abi.live_call` 需要 SDK 的原生部分。其他插件如果被授予 `live`，服务器不会加载它们。

## 何时使用 {#when-to-use-one}

| 用 live 实例做 | 用普通 API 做 |
| --- | --- |
| 状态以结构体保存、每刻都要计算的方块和实体。 | 命令、聊天、权限、经济、领地保护，以及其他对事件作出反应后就结束的插件。 |
| 取决于前一处更改结果的更改，例如在一刻内让一个物品堆经过五个容器。 | 可以等到调用结束时才生效的更改，使用 `block_set` 或 `blocks_write`。 |
| 事件没有提供的切入点，例如在方块作出任何反应之前，对任意方块的任何使用。 | 取消或更改玩家的操作，使用[事件](events.md)及其优先级。 |
| 有自己槽位的菜单，以及装有你的模组的客户端。 | 原版客户端上的箱子菜单和对话框，使用[物品栏](inventories.md)。 |

以下方面普通 API 也做得更好：

- 失败的处理函数不会更改任何东西。失败的 live 调用已经更改的内容则保持更改。
- 处理函数有刻预算，因此慢的插件会被停止。live 调用可能让服务器停顿一分钟。
- 用 [`@save`](data-and-config.md) 保存的记录会自动保存。live 实例内存中的内容如果没有写出，就会丢失。
- 处理函数运行时，该刻的其他工作会尽可能继续进行。live 调用期间，该刻的其余部分都在等待。
- 插件还可以构建为 [WebAssembly](wasm.md)。

有 live 实例的插件仍可使用普通 API 的大部分内容：见[普通 API](#the-ordinary-api)。

## 示例 {#example}

使用水晶会在它上面长出一列玻璃，最高 8 个方块，在一次调用中完成。实例会记住自启动以来长出了多少方块。

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

[live showcase 示例](../../../../../plugins/samples/live_showcase/live_showcase.calx)更进一步：一个带方块实体的方块，它每刻运行、保存自己的数字、把数字传给相邻方块，并展示给比较器。

## 能力和清单 {#capability-and-manifest}

`plugins/<id>.toml`，或插件包中的 `plugin.toml`，请求 `live`：

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` 涵盖所有 `live_*` 函数。其他函数照常需要各自的能力：注册方块和物品需要 `registries`；只有装了你的模组的客户端才认识的方块和菜单，以及发给它的负载，需要 `modded_clients`；`async_file` 需要 `files`。

设置了 `require-trusted-plugins=true` 时，管理员必须把插件列入 `trusted-plugins` 或授予 `live`（见[能力](capabilities-and-budgets.md#capabilities)）。没有该能力时插件仍会加载，但服务器永远不会调用 live 实例。要告知管理员，请在 `part_load` 中查询 `has_capability(CAP_LIVE)`。`has_feature(FEATURE_LIVE)` 说明服务器是否支持 live 实例，这是随 ABI 1.22 加入的。

`calx.toml` 允许该包使用 `calcite.abi` 模块，其中有 `LiveInstance` 和 `live_call`：

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## 它收到的调用 {#the-calls-it-gets}

`abi.live_call` 把调用转给实例，并在第一次调用时用 `create` 创建实例。live 调用没有对应的属性，因此由部件的 `part_call` 决定哪些种类的调用转到那里。其余的返回 `none`，它们随后会到达插件的其他部件。

| 种类 | 何时到来 | `live_*` 函数 |
| --- | --- | --- |
| `CALL_KIND_LIVE` | 服务器告知每个 live 实例的事情，目标是一个 `LIVE_CALL_*` 编号。 | 可用 |
| `CALL_KIND_CALLBACK` | 插件的方块、物品和实体类型的[回调](registries.md#callbacks)，目标是该类型的注册表条目。输入是回调的位（小端序 `u32`），后接其布局。 | 可用 |
| `CALL_KIND_COMMAND` | 以 `live` 作用域注册的命令。 | 可用 |
| `CALL_KIND_EVENT`、`CALL_KIND_TASK`、`CALL_KIND_MESSAGE`、`CALL_KIND_ASYNC` 以及其他种类 | 与任何插件相同。实例的内存可以访问，但调用处于区域或全局作用域。 | 不可用，`wrong_scope` |

世界生成调用和原始数据包帧（`CALL_KIND_FRAME`）在别处运行，无法访问实例。不要转交它们。

在 [`command_spec`](commands-and-permissions.md) 中使用作用域 `"live"`，命令就会进入 live 实例：`command_spec([String("crystals")], [], -1, "", "live")`。控制台和玩家都可以执行它。`@command` 做不到这一点。

### live 调用 {#live-calls}

| 调用 | 时机 | 应答 |
| --- | --- | --- |
| `LIVE_CALL_START` | 世界已打开，或实例重新启动。始终是第一个调用。 | |
| `LIVE_CALL_RELOAD` | 数据包已重新读取。请重新读取标签和配方。 | |
| `LIVE_CALL_LEVEL_TICK` | 一个世界的方块实体已执行完本刻。 | |
| `LIVE_CALL_TICK_END` | 所有世界都已执行完本刻。 | |
| `LIVE_CALL_CHUNK_LOAD`、`LIVE_CALL_CHUNK_UNLOAD` | 含有插件方块实体的区块已完全加载，或不再加载。 | |
| `LIVE_CALL_CHUNK_WATCH` | 玩家的客户端即将收到这样的区块。 | |
| `LIVE_CALL_SAVE`、`LIVE_CALL_STOP` | 服务器即将保存所有内容。服务器停止或插件重新加载时，随后是 `stop`。 | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | 服务器把 NBT 写入了插件的一个方块实体。 | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | 服务器即将读取一个方块实体。 | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`、`/fill` 或结构放下一个带有 `shape` 回调的方块。 | 它在该处的状态。 |
| `LIVE_CALL_USE_BLOCK`、`LIVE_CALL_ITEM_USE_ON`、`LIVE_CALL_ITEM_USE`、`LIVE_CALL_USE_ENTITY`、`LIVE_CALL_ATTACK_BLOCK`、`LIVE_CALL_ATTACK_ENTITY` | 玩家的点击，在产生任何效果之前。`use_block`、`item_use`、`use_entity` 和攻击对任何方块、物品和实体都会到来。`item_use_on` 只对插件自己的物品到来。 | 已处理时为字节 1。`use_block` 还接受 2，见参考文档。 |
| `LIVE_CALL_BLOCK_MINED`、`LIVE_CALL_ENTITY_HIT` | 玩家破坏了方块，或击中了生物实体。 | |
| `LIVE_CALL_PROJECTILE_HIT` | 弹射物击中了方块。仅当插件的某个方块有 `projectile` 回调时才有。 | |
| `LIVE_CALL_MENU_CLICK`、`LIVE_CALL_MENU_BUTTON`、`LIVE_CALL_MENU_CLOSE` | 玩家使用了插件的菜单。 | |
| `LIVE_CALL_PLAYER_JOIN`、`LIVE_CALL_PLAYER_LEAVE` | 玩家已进入世界，或即将离开。 | |
| `LIVE_CALL_PAYLOAD` | 客户端在插件命名空间的通道上发来了负载。 | |
| `LIVE_CALL_ENTITY_LOAD`、`LIVE_CALL_ENTITY_UNLOAD`、`LIVE_CALL_ENTITY_SAVE`、`LIVE_CALL_ENTITY_SEEN`、`LIVE_CALL_ENTITY_DISMOUNT` | 插件某个类型的实体到来、离开、即将保存、进入玩家的视野，或失去了一个骑乘者。 | 后三个见[实体](#entities)。 |
| `LIVE_CALL_ENTITY_TICK`、`LIVE_CALL_ITEM_COME` | `live_entity_watch` 所请求的内容。 | |
| `LIVE_CALL_LIVING_DROPS` | 一个生物死亡。 | 字节 1，然后是代替它自身掉落物的物品堆。 |
| `LIVE_CALL_CONTAINER_READ`、`LIVE_CALL_CONTAINER_MAY`、`LIVE_CALL_CONTAINER_FITS`、`LIVE_CALL_CONTAINER_SET` | 漏斗、投掷器或合成器访问插件的方块。 | 见[容器](#containers-and-stacks)。 |
| `LIVE_CALL_MAP_MARK_CHECK` | 地图上有插件标记的位置被重新绘制。 | 见[地图上的标记](#marks-on-maps)。 |
| `LIVE_CALL_CRAFT` | 用插件的配方类型尝试匹配一个合成格。 | 见[数据包](registries.md#in-a-data-pack)。 |

每个调用的输入见[参考文档](../../../../../docs/plugins/api/types.md#livecall)。在 SDK 中有记录类型的输入，例如 `BlockUseCall` 或 `LiveMenuCall`，用其 `read(input, at)` 读取。其他的用 `std.bytes` 中的 `u32_le` 和 `u64_le` 读取。插件不应答时，服务器会当它不存在一样继续，因此只在有应答时才调用 `invocation_output`。如果应答以插件是否处理了调用开头，那就是一个字节。

区块的输入有 16 字节的世界和区块信息，然后每个方块实体 16 字节：

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## 实例的生命周期 {#the-life-of-an-instance}

1. **加载。** `part_load` 在普通堆中运行，此时还没有打开任何世界。在这里注册方块、物品、命令和通道。它保存在内存中的任何内容都不会到达实例。
2. **启动。** 世界打开后创建实例，并收到 `start`。然后，每个含有插件方块实体的已加载区块对应一个 `chunk_load`，每个属于其类型的实体对应一个 `entity_load`，每个玩家对应一个 `player_join`。
3. **运行。** 刻、回调和其他内容。
4. **停止。** 插件打开的菜单会被关闭，每个菜单都会收到 `menu_close`，这样光标上的物品可以回到玩家手中。之后收到 `save`，再收到 `stop`，这些都在最后一次保存之前发生。内存随服务器一起释放。

预热的 `/restart` 会把世界交给新进程。旧实例在此之前收到 `save`，但不会收到 `stop`，新进程会启动自己的实例。如果重启失败，旧实例会带着内存中的全部内容继续运行。玩家会留在游戏中，装有该插件模组的玩家会保留其频道和 ID。如果插件注册的内容或 `pack_registry_send` 发送的内容有变化，所有玩家都会重新配置，期间会短暂显示加载画面。

`/plugin reload` 会替换实例。旧实例会像服务器停止时一样，先为其打开的菜单收到 `menu_close`，为其实体收到 `entity_save`，再收到 `save` 和 `stop`。然后 `on_unload` 在普通堆中运行，没有实例。如果部件转交，新实例会在全局作用域收到种类为 `CALL_KIND_RELOAD` 的调用，接着是 `start`，再为现有的一切收到 `chunk_load`、`entity_load` 和 `player_join`，与重启后相同。如果新版本在旧版本停止之后被拒绝，旧版本的内存仍在，它会再次收到 `start` 和其余调用。因此请在 `start` 时清空一切。注册了方块的插件只有在[重新加载的规则](reloading.md#when-its-refused)允许时才能重新加载。

### 刻 {#ticks}

`level_tick` 依次为每个世界到来，紧接在其方块实体执行完刻之后。用 `/tick freeze` 冻结刻时不会到来；世界中连续 300 刻没有任何人且没有强制加载区块时也不会到来。`tick_end` 每刻到来一次，无论是否冻结。机器应放在 `level_tick` 中。发送更改的内容和取回文件读取的结果应放在 `tick_end` 中。

并非每个已加载的区块都会运行。`live_chunk_state` 给出位：1 完全加载，2 其方块会运行，4 其实体会运行。在方块实体工作之前检查 2，原版也是这样做的。

`live_chunk_pause` 让一个区块停住，例如等待中的竞技场，或没有人在的领地。玩家仍能看到它、在其中行走并修改它，也能从停住的坐骑或载具上下来。其中的实体、方块实体、计划刻和随机刻都会停止。其中不会自然生成生物，也不会出现灾厄巡逻队、幻翼、猫、僵尸围城或流浪商人。已有的生物不会消失，但仍计入生物数量上限。它从该世界的下一个游戏刻起生效，期间 `live_chunk_state` 包含位 8，无论是哪个插件暂停的。未加载的区块也可能有这个位，所以要判断区块是否已加载，请检查位 1，而不要看结果是否为 0。若要让区块中的任何东西都不运行，请在区块加载之前就暂停它。

暂停的区块中，除玩家外，任何东西都不会被撞上它的东西或爆炸推动。生物会保留受伤冷却，所以受到一次攻击后，同样强度的后续攻击在区块继续运行之前都没有效果。在那里掉落的物品，要等区块继续运行后才能捡起。客户端会自行继续移动下落的物品和箭，所以玩家可能看到它们仍在飞。一个插件在每个世界中最多可暂停 65,536 个区块，未加载的也计算在内。再多一个，`live_chunk_pause` 就返回 `budget_exceeded`。

区块继续运行时，其中的计划刻和漏斗仍剩下暂停时的时间，所以红石的顺序和间隔保持不变。以游戏时间保存的内容在此期间会继续推进，例如试炼刷怪笼和宝库的冷却。其他插件的保护不会阻止暂停。某次调用失败、实例重新启动时，以及重新加载时，暂停仍然有效，所以请在 `stop` 时恢复新版本可能不想暂停的区块。它不会保存，所以要在 `start` 时重新设置。

### 区块 {#chunks}

`chunk_load` 和 `chunk_unload` 只对含有插件方块实体的区块到来。在 `chunk_load` 时，用 `live_block_entity_read` 读取每一个。重新设置不会保存的内容：`live_signal_set` 的信号和 `live_block_boxes` 的盒子。在 `chunk_unload` 时，写出更改过的内容并丢弃这些方块实体。调用期间仍可读写这些方块实体，但该区块的方块已经返回 `not_found`。

比一个区块更长的结构或机器可能只加载了一部分。对于没有完全加载的区块，`live_block_get` 和 `live_blocks_read` 返回 `not_found`。那不是空气：等区块加载后再查询。

### 保存 {#saving}

内存不会保存。以下内容会保存：

| 内容 | 位置 |
| --- | --- |
| 方块的状态 | 它的方块实体，使用 `live_block_entity_write` |
| 实体的状态 | 实体上，使用 `live_entity_keep` |
| 地图上的标记 | 地图上，使用 `live_map_mark` |
| 插件自己的内容 | 用 `data_write` 写入记录，或用 `async_file` 写入文件 |

每刻都写方块实体很慢。把它标记为已更改，在需要时再写：在 `save`、`stop`、`chunk_unload`、`chunk_watch` 和 `block_entity_read` 时。正是最后一个让 `/data get block` 和 `/clone` 看到当前的状态。

`data_write` 只有在其所在的调用没有失败时才有效。服务器停止时会取消仍在进行的文件操作，所以不要把文件留到 `stop` 时再写。

### 故障 {#faults}

发生 panic 或耗尽预算的调用会被停止，实例的内存会被释放。它用 `live_*` 函数在世界中更改的内容会保留。它向普通 API 提出的请求会被丢弃。它打开的菜单会被关闭。下一个调用会创建新实例并按上文启动它，通常就在同一刻内；如果调用是因超出预算而停止的，则在下一刻。事件和任务也在实例中运行，因此其中任何一个失败也同样会结束实例，它持有的内容会在没有收到 `save` 的情况下丢失。

返回负状态的调用也是故障，但内存不会释放：同一个实例会再次收到 `start`、`chunk_load` 和其余调用。因此请在 `start` 时清空一切，否则每个方块实体都会出现两份。更好的做法是永远不要返回负状态。像示例那样记录错误并返回 0。

60 秒内发生 5 次故障后，插件会被[禁用](capabilities-and-budgets.md#faults)，直到服务器重启。此时其实例不会收到 `save` 或 `stop`，因为它的调用不再运行：没有写入方块实体、实体或记录的内容都会丢失。它的方块会保留，但什么也不做。它的实体也会保留，但用过 `live_entity_spawn_data` 的类型的实体不再发送给装有其模组的客户端，除非客户端已经有这些实体，或其载荷是在实体加载之后、没有 `when_seen` 的情况下给出的。

## 更改引发的后果 {#what-a-change-sets-off}

服务器把插件方块的回调放入队列，在引起它们的步骤（玩家的数据包、命令、计划刻）结束时按顺序调用。函数中的每条命令都是一个步骤。live 调用不能在另一个 live 调用中进行，因此插件自己的更改所引发的回调也要等待。有两种方式得到它们：

- 在调用期间，紧接着更改之后用 `live_event` 取出。它给出等待中的第一个：8 字节的目标，然后是回调本来会收到的输入；没有剩余时为空。各世界按其顺序，同一世界内最早的在前。目标为 0 时，表示有骑乘者离开了插件的一个实体，即 `LIVE_CALL_ENTITY_DISMOUNT`，后接其输入。
- 放着不管。没有取出的会在调用结束后作为单独的调用到来。会造成伤害的摔落的 `fall_on` 总是这样到来，因为服务器在等待它的应答。

`drops` 在方块的 `remove` 之前到来，因此实例仍保有它为该方块实体保存的内容，虽然服务器自己的那份已经没有了。用 `live_event` 取出时不需要应答：请用 `live_item_spawn` 自己掉落物品堆。作为单独的调用到来时，用这些物品堆应答。

取出它们可以保持原版的顺序：在原版中，`setBlock` 之后相邻方块已经得到通知。

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

无论哪种方式，方块到那时都可能已经变成别的或已消失，所以在处理之前先查看它。回调中提到的实体可能在同一刻已经离开，此时无法读取。

相互引发的回调链在一个世界中达到 512 个后停止，并在日志中给出警告。

只有方块定义的 `callbacks` 中列出的回调才会到来。其中没有 `neighbor` 的方块永远不会得知相邻方块的变化。

以下调用也在引起它们的调用之后到来：它添加或移除的实体的 `entity_load` 和 `entity_unload`，由其他原因关闭的菜单的 `menu_close`，以及被它杀死的生物的 `living_drops`。`live_menu_close` 和 `live_block_entity_write` 写入的内容不会再告知插件。

## 方块 {#blocks}

位置是世界句柄之后的三个 `i32`。大多数调用都带有世界。`live_worlds` 列出世界，`world_by_name("minecraft:overworld")` 查找一个世界。

| 函数 | 作用 |
| --- | --- |
| `live_block_get`、`live_blocks_read` | 读取一个状态，或一个最多 4,096 个方块的盒子。 |
| `live_block_set` | 像原版的 `setBlock` 一样设置状态，带有 `BLOCK_UPDATE_*` 标志。没有任何变化时返回 false。 |
| `live_block_break` | 破坏方块，带有粒子、声音，并可按要求产生掉落物。 |
| `live_block_update` | 按 `LIVE_UPDATE_*` 告知相邻方块、比较器或客户端某个方块已更改。 |
| `live_block_shape`、`live_survives` | 某个状态在另一个状态旁边会变成什么，以及它能否存在于某处。 |
| `live_block_boxes` | 给单个方块设置自己的碰撞箱和轮廓箱，前提是其定义有 `own_shape`。当其状态的 `collision` 为空时，这些盒子只是轮廓，物体仍能穿过它。 |
| `live_signal`、`live_signal_set` | 读取红石信号，以及设置插件的方块发出的信号。 |
| `live_tick_schedule`、`live_fluid_tick` | 为某处的方块或流体安排一个刻，方块最多提前 72,000 刻。 |
| `live_block_entity_read`、`live_block_entity_write`、`live_block_entity_client` | 方块实体的保存数据，以及客户端收到的内容。 |
| `live_sign_editor`、`live_sign_editor_set` | 查询、设置或解除已加载告示牌的编辑预留。预留不会打开界面，只保存在内存中。服务器仍会检查提交的文本。玩家点击告示牌，或插件用 `raw_packets` 发送数据包时，会打开编辑界面。 |
| `live_chunk_state`、`live_chunk_watchers` | 区块加载到什么程度，以及谁能看到它。 |
| `live_chunk_pause` | 让一个区块停住，或继续运行。 |
| `live_drops`、`live_tree` | 方块会掉落什么，以及树苗会长成什么。 |
| `live_block_projectile` | 让原版方块对弹射物作出反应。 |
| `live_block_placed` | 执行方块放置之后的动作，例如床的另一半。在 `live_block_set` 之后调用。 |

用已经在那里的状态调用 `live_block_set` 什么也不做。同一方块的另一个状态会保留方块实体，不会调用 `remove`，但会有 `place`，与原版的 `onPlace` 相同。因此请在 `place` 中检查是否已经知道该方块，或传入 `BLOCK_UPDATE_SKIP_ON_PLACE`。

当 `remove` 到来且其调用的 `moved` 中有 `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` 时，不要掉落方块实体中的任何内容。`/setblock`、`/fill`、`/clone` 和活塞就是这样移除方块的（带 `destroy` 时除外），带有 `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` 的 `live_block_set` 也是如此。

`live_signal_set` 的信号会取代方块状态的信号。`weak` 和 `strong` 每个侧面占 4 位，侧面 0（下）在最低位；`analog` 是比较器读取的值，0 到 15，或用 -1 表示没有。要让比较器读取该方块，其定义需要有 `analog: 1b`。该函数不会通知任何方块：之后请用 `LIVE_UPDATE_NEIGHBORS` 或 `LIVE_UPDATE_COMPARATORS` 调用 `live_block_update`。

### 方块实体 {#block-entities}

方块在 `block_entity` 中指定其方块实体类型，该类型在 `blocks` 中列出方块。服务器随方块一起创建和移除方块实体，因此不需要创建任何东西。实例按世界和位置为每个方块实体保存自己的结构体。

`live_block_entity_write` 接收保存数据和发给客户端的数据，各为一个无名的二进制 NBT 复合标签。空字节表示该部分保持不变。每次写入都会替换整个复合标签，因此请写入全部内容。使用 `send` 时，所有能看到该区块的人会立即收到客户端部分。

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

命令、结构和物品会不经询问就把 NBT 写入方块实体。`block_entity_data` 会告知这一点，数据位于 24 字节的世界、位置和状态之后。它在 `place` 之后到来，但带 `strict` 的 `/setblock` 和 `/fill` 会省去 `place`，因此在这里也要接纳你不认识的方块实体。自 API 1.173 起，其他插件的 `live_block_entity_write` 也会这样通知，而它的 `live_block_entity_read` 会先用 `block_entity_read` 询问。因此，移动方块的插件也能带走你保存在内存中的内容。

### 刷怪笼 {#spawners}

从 API 1.158 起，用 `LiveSpawner.read`（`live_spawner`）读取已加载的刷怪笼，用 `read_cart`（`live_cart_spawner`）读取已加载的刷怪笼矿车。`player_in_range` 检查是否有符合条件的玩家。`spawner_blocks_work` 单独给出游戏规则的值。下面的例子把不足 200 刻的倒计时延长到 200 刻，保留待执行的重置。

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

对同一个目标调用 `edit`（`live_spawner_edit`）或 `edit_cart`（`live_cart_spawner_edit`）。两者都只发送改过的数值。没有变化时返回 false。如果改动了 `next_spawn` 或 `potentials`，`edit` 会以 `bad_argument` 失败。

`LiveSpawner.reset`（`live_spawner_reset`）和 `reset_cart`（`live_cart_spawner_reset`）会立即设置延迟。只要有候选项的权重大于零，重置时就会抽取下次生成的内容。重置会发送事件 1，不会尝试生成生物。如果保护规则拒绝修改或重置，调用会返回 `conflict`。由其他区域处理的矿车也会返回 `conflict`，只读取时也一样。目标未加载或不是刷怪笼时返回 `not_found`。

`LiveTrialSpawner.read`（`live_trial_spawner`）只读取试炼刷怪笼。`normal` 和 `ominous` 分别给出当前生效的规则 `rules`、来源 `source` 和已保存的键 `key`（如有）。`TrialSource.Missing` 表示方块已加载时，重新加载移除了该条目，因此采用后备规则。方块加载时不存在的名称显示为 `Default`。后续版本可能增加来源，读取为 `Other`。`can_spawn` 只检查难度和游戏规则。三种读取在数据超过 1 MiB 时都返回 `budget_exceeded`。

## 实体 {#entities}

| 函数 | 作用 |
| --- | --- |
| `live_entities`、`live_entity` | 以 `LiveEntity` 给出盒子中的实体（按 `LIVE_ENTITIES_*` 种类）或单个实体。 |
| `live_entity_by_uuid`、`live_entity_numbered` | 用 UUID 或客户端数据包中的网络 ID 查找实体。 |
| `live_player_hook`, `live_hook_pull` | 查找玩家的浮漂并拉动钓线，但不收竿。未钩住实体时返回 false。 |
| `live_hook_retrieve` | 用手 0 或 1 中的钓鱼竿收回本次抛出的浮漂。调用会处理渔获并返回耐久度消耗值。如需磨损，请自行扣除耐久度。此调用不会再次抛竿。此调用不会播放声音。 |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | 读取一次抛竿，修改距离鱼出现、咬钩或脱钩的时间，让它重新等待鱼，或选择之后的等待时间从什么范围抽取。参见[抛竿](entities.md#fishing-casts)。 |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | 读取弹射物，直接修改箭，或检查候选目标。 |
| `live_entity_spawn`、`live_item_spawn`、`live_entity_remove` | 添加实体、掉落物品堆、移除实体。 |
| `live_entity_place`、`live_entity_move`、`live_entity_motion`、`live_entity_level` | 把它放到某处、在方块允许的范围内移动它、设置它的速度、把它带到另一个世界。 |
| `live_entity_set` | 按 `LIVE_FIELD_*` 设置它的一个数值：以半颗心计的生命值、以刻计的着火时间、以方块计的下落距离等。 |
| `live_entity_get` | 读取鱼钩的 `LIVE_FIELD_FISHING_MAX_DISTANCE`、下列运动字段之一，或[生物正在做什么](entities.md#mob-states)。其他数值见 `live_entity` 和 `live_entity_read`。 |
| `live_mob_link`、`live_mob_link_set` | 与生物相关联或被它追击的实体：青蛙舌头的目标、商队中前后的羊驼、鱼群跟随的鱼、生物的目标、凋灵每个头颅追击的对象。 |
| `live_mob_spot`、`live_mob_spot_set` | 生物记住的方块：悦灵的唱片机、蝙蝠的飞行目标、海豚的宝藏。对应的类型见[生物状态](entities.md#mob-states)。 |
| `live_entity_read`、`live_entity_write` | 它的保存数据，像 `/data` 那样读取和合并。比其他函数慢。 |
| `live_entity_kept`、`live_entity_keep` | 插件保存在任意实体上的自己的数据，随实体一起保存。 |
| `live_entity_hurt`、`live_entity_attacked`、`live_entity_effect`、`live_entity_event`、`live_entity_swing` | 伤害它、执行攻击之后的动作、给予或移除效果、向客户端发送它的事件、挥动它的手臂。 |
| `live_entity_sounds` | `calcite.sounds` 中的 `EntitySounds.read(ctx, who)` 也能读取静音实体的音效配置。最后一个参数可指定伤害类型以查询受伤音效。`fall(5)` 选择较重的摔落音效。 |
| `live_entity_hurt_animation` | 立即显示受击动画，不造成伤害。参数与 `entity_hurt_animation` 相同。 |
| `live_entity_ride`、`live_entity_riders`、`live_entity_seat`、`live_entity_held` | 骑乘、谁在骑乘、骑乘者坐在哪里。 |
| `live_raider`、`live_raider_join`、`live_raider_leave` | 使用袭击 ID 前先检查 `raid_status`。加入另一场袭击前需先退出当前袭击。向 `live_raider_leave` 传入 false 可防止附近的袭击重新招募该袭击者。袭击者所在位置或袭击中心的保护规则可拒绝更改。 |
| `live_raids`、`live_raid_heroes`、`live_raid_set` | 某个世界中的袭击、谁在其中战斗过，以及其袭击之兆等级或波数。`calcite.raids` 中的 `Raids` 可按 ID 或位置查找袭击。袭击中心的保护规则可能会拒绝更改。 |
| `live_entity_stack`、`live_entity_stack_set` | 按 `LIVE_SLOT_*` 给出它手持、穿戴或本身所是的物品堆。 `LIVE_SLOT_ITEM` 读取或替换整个物品堆，包括其组件。物品展示框和大小火球只取一个物品。清空后，火球恢复为火焰弹，箭和三叉戟恢复默认的拾取物品。物品展示实体保留其他设置。这个槽位不会打开载具的物品栏。1.93 之前只支持掉落物和插件类型。其他实体返回 `bad_argument`，其他投掷物也是如此。飞行中的三叉戟保留投出时的忠诚和光效。 |
| `live_entity_slot`、`live_entity_client`、`live_entity_spawn_data`、`live_entity_extra` | 告知客户端的内容：同步值、开始看到它时的数据、模组自己的生成数据包、不属于插件的实体上的同步值。 |
| `live_entity_box`、`live_entity_through`、`live_entity_block_effects` | 它的碰撞箱、它穿过的方块，以及它所在的方块对它的影响。 |
| `live_entity_watch` | 请求某个类型的原版实体的 `entity_load`、`entity_unload` 和 `entity_tick`，或请求 `item_come`。 |
| `live_watchers` | 能看到它的玩家。 |
| `live_collide`、`live_clip`、`live_clip_hits` | 盒子能移动多远，以及一条线会碰到什么。 |

`live_clip` 仍只返回一个 `LiveHit`。`live_clip_hits` 为每次命中返回一个 `LiveRayHit`，其中 `fluid` 为 0 表示方块，为 1 表示流体。同一格内可以返回两次命中，较近的在前。距离完全相等时方块在前。禁用流体后，方块命中与原来相同。线段端点保持不变，无法读取的格子会被跳过。

`Ray.directed` 接受起点、非零方向和以方块为单位的有限距离。`Ray.first_block` 将每次方块或流体命中以 `LiveRayHit` 传给筛选函数，返回类型为 `LiveRayHit?`，取第一个符合条件的命中。示例 `first_water` 忽略所有方块，包括墙壁。

`Ray.first` 还会检查 `live_entities` 按指定掩码返回的包围盒。两份列表都读完后才执行筛选。若起点位于实体包围盒内，命中点就是起点，没有命中面。零长度线段没有目标。将 `padding` 设为 0 到 4096，只扩大实体的包围盒。

结果可以是 `RayTarget.Block(LiveRayHit)`、`RayTarget.Fluid(LiveRayHit)` 或 `RayTarget.Entity`。只有实体比已接受的方块或流体命中点更近，且距离差大于 `1e-7` 格时，才优先选择实体。若从玩家眼睛发射射线，请像 `aim` 那样排除该玩家本人。

若从原线段起点前进全长的千分之一后落在形状内部，`inside` 为 1。返回的命中点保持不变。仅在比较距离时，如果起点位于命中的格内，`Ray.first` 才将这种命中的距离视为零。各轴的范围包含下限，不包含上限。

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` 指明使用 `SoundSource` 中的哪个音量控制项。僵尸在 `step` 中有自己的脚步声。若没有 `step`，请检查 `step_from_block`。玩家的值为 `true`，脚步声由脚下的方块决定。蜜蜂的值为 `false`，没有常规脚步声。仅生物有 `volume` 和 `ambient_interval`，间隔以游戏刻为单位。假人没有这两个字段。

`ambient` 反映实体的当前状态。水中的溺尸返回 `minecraft:entity.drowned.ambient_water`。如果播放时需要随机选择，查询会返回通常使用的音效。查询不会改变状态或消耗随机数。骷髅马的 `swim` 为 `minecraft:entity.skeleton_horse.swim`。有效的末影龙部位只有基本的游泳声和溅水声，不含末影龙本身的叫声。

从 API 1.130 起，`ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` 返回在空气中保留的竖直速度比例。`LIVE_FIELD_DEFAULT_GRAVITY` 的单位为方块每刻平方，包含当前的属性修饰符。矿车为 0.04，在水中为 0.005，鱿鱼始终为 0.08。`LIVE_FIELD_GRAVITY` 是同一个数，重力关闭时为 0。这些只读值均在缓降等效果生效前取得，仅凭这些值无法预测下一刻的速度。

这三个字段适用于生物、盔甲架、掉落物、经验球、点燃的 TNT、下落的方块、船、矿车、箭、三叉戟和普通投掷物，包括羊驼的唾沫。其他实体（包括玩家、火球、烟花火箭、鱼钩和自定义类型）返回 `unsupported`。移除实体后请检查是否返回 `stale_handle`。

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` 接受与 `entity_swing` 相同的参数并立即生效。一次挥臂的前半段不能开始下一次挥臂。玩家手中的物品也可能禁止挥臂。`live_entity_swing` 仍使用持续 6 游戏刻的挥击。

插件的实体类型在加载时[注册](registries.md#what-can-be-registered)。它的状态与方块实体的一样保存：内存中的结构体，以及用 `live_entity_keep` 保存需要长久保留的内容。到 `entity_unload` 时再保存就太晚了。要么在更改时保存，要么在 `entity_save` 中用要保存的 NBT 应答，该调用在实体即将保存或读取之前到来。

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

实体在其世界中时，句柄一直有效。前往另一个世界的实体在那里是另一个实体，有另一个句柄，由 `live_entity_level` 给出。玩家的句柄不变。实体移除后，`live_entity` 返回 `not_found`，`live_entity_get` 返回 `stale_handle`。这不是错误，只是每次都要检查的情况。

`entity_dismount` 让插件决定把骑乘者放在哪里：用 `Vec3` 应答，或不应答而使用服务器的位置。`entity_seen` 只对其 `live_entity_spawn_data` 用 `when_seen` 请求过的实体到来，用发给该玩家的负载应答。插件类型的实体只在其 `entity_load` 之后才发送给客户端，因此在那里设置的内容能及时到达客户端，用 `/summon` 添加的实体也是如此。

### 弹射物 {#projectiles}

在拥有 `live` 权限的原生实例中使用 `calcite.projectiles`。`ProjectileState.read` 返回类别、可选的所有者 UUID 和飞行标志。以后的服务器新增的类别会以带编号的 `Other` 返回。所有者 UUID 可以全为零。不适用的字段为 `none`。有符号计数器保留原值。箭和三叉戟的 `grounded_ticks` 用于计算何时消失，可以重置。

如果当前可以命中目标，这个示例会将光灵箭的发光时长提高到 120 游戏刻。即使最终命中其他目标，修改依然有效。

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` 会检查所有者、载具、队伍、接触记录和龙的身体部位。它不会造成命中、触发事件或授予权限。距离、保护和伤害另行判断。`projectile_hit_entity` 仍会将命中请求加入队列。

`ArrowEdit` 适用于普通箭和光灵箭。至少设置一个字段。`pickup` 可取 0（禁止）、1（允许）或 2（仅创造模式）。`critical` 为布尔值，`pierce` 为 0 到 127，`base_damage` 必须为 0 到 2147483647 之间的有限数，包含两端。只有光灵箭可以设置 `glow_ticks`，最小值为 0。

`apply` 会先验证全部修改，保留运动状态和接触记录。发生变化时返回 true，值相同时返回 false。插件随后出错也不会撤销修改。句柄无效时返回 `bad_handle`，实体已不存在时返回 `stale_handle`，实体在远端或其他世界时返回 `out_of_region`，类型错误或修改无效时返回 `bad_argument`，接触处理暂停时返回 `conflict`。

## 玩家 {#players}

| 函数 | 作用 |
| --- | --- |
| `live_player` | 以 `LivePlayer` 给出位置、触及距离、游戏模式、选中的槽位、饱食度、等级和标志。 |
| `live_player_stack`、`live_player_stacks`、`live_player_stack_set`、`live_player_give` | 其物品栏，槽位 0 到 40。 |
| `live_player_cooldown`、`live_player_using` | 物品的冷却，以及按住使用。 |
| `live_player_stack_cooldown` | 使用物品堆的 `use_cooldown` 组。没有组时使用物品 ID。 |
| `live_player_grant`、`live_player_stat_add`、`live_player_stat_value` | 授予进度的一个条件、增加统计数据、读取统计数据。 |
| `live_player_revoke` | 撤销进度的一项或全部条件。[`calcite.advancements`](players.md#advancements) 可读取这些条件及其时间。 |
| `live_player_stat_edit` | 修正统计值，不改变分数。 |
| `live_may_build`、`live_may_build_as`、`live_may_use` | 出生点保护、世界边界和其他插件的防护是否允许该玩家（或不在线的某人）更改方块，以及其游戏模式是否允许。 |
| `live_guarded` | 其他插件的防护是否允许插件自己更改某位置的内容。 |

玩家有两个句柄：自己的句柄，供 `live_player` 使用；以及其实体的句柄 `LivePlayer.entity`，供实体函数使用。插件要替玩家更改方块，而原版此前没有检查过时，请先调用 `live_may_build` 和 `live_may_use`。服务器不会为 `live_block_set` 检查这两者。不过，其他插件用 `world_guards_set` 对插件设防的内容会保持不变：在那里更改方块、实体或容器会返回 `conflict`，`live_block_set` 和 `live_block_break` 则返回 false，`live_act` 则什么也不做。插件自己在那里的实体和方块实体仍可更改，但不能新增。

移动东西的插件在一次调用中取走，在另一次调用中给出，而被拒绝的可能只有前一次：位于受保护区域边缘的机器会把那里的箱子连同其中的全部物品复制一份，或每个 tick 都复制一次掉落在那里的物品。因此，在取走或给出任何东西之前，请先用 `live_guarded` 询问每个位置，并把受保护的内容当作不存在。插件无法更改任何内容的位置返回 2，只有其他位置受保护时返回 1，世界中没有任何内容受保护时返回 0，此时询问一次就够了。

在 live 调用期间，其他插件会收到 `"entity_damage"` 和 `"entity_heal"` 事件，其处理函数可以更改或取消这次调用对玩家或生物造成的伤害或治疗。攻击被取消时，`live_entity_hurt` 返回 false，也不会有推开、`entity_hit` 和掉落物。保护先于事件：被保护拒绝的攻击不会询问任何处理函数。插件自己的这两种处理函数不会在自己的 live 调用期间运行；这次调用正在使用其服务的插件，或正在处理这次调用所触发事件的插件，其处理函数也不会运行。插件类型的实体从不触发这两个事件，而是照常调用其 `hurt` 回调。处理函数的更改在 live 调用结束后应用，但给予受击玩家的物品除外。此时处理函数无法加载区块，也无法创建世界，其用时计入 live 调用。`live_explode_with_source` 和 `live_explode_at` 会在 live 调用期间触发 `"explosion"`。发起调用的插件自身的处理函数不会运行，其他处理函数的用时计入这次 live 调用。

点击调用在服务器处理点击之前到来。应答 1 表示已经处理：不会使用方块，不会放置物品，也不会询问其他插件的 live 实例。只对属于你的点击这样应答。

### 玩家统计 {#player-statistics}

`StatisticKind.Mined` 统计方块。`Crafted`、`Used`、`Broken`、`PickedUp` 和 `Dropped` 统计物品。`Killed` 和 `KilledBy` 统计实体类型。即使方块和物品同名，`from_entry` 也会检查注册表。

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` 接受简短 ID 或带命名空间的 ID。内置计数器只能按名称选择，例如 `StatisticKind.Custom.named("jump")`。每次读取或增加数值时，服务器都会检查名称。未知名称会返回 `not_found`。已知统计项的初始值为零。

`award` 默认加一。如果增量为零或负数，则返回 `bad_argument`。服务器将统计值限制在 `2147483647` 以内，并照常更新对应的记分板目标。

使用 `set_count`、`increase` 或 `decrease` 修正计数。每次调用都返回新值。可选的预期值包括本刻已经获得的增量。值不符时返回 `conflict`。加减的数量必须为正。结果超出 0 到 2147483647 的范围时返回 `bad_argument`。两种错误都不会改变计数。

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` 为内置统计数据创建记分板目标。传入 `none` 可使用默认标题。如果目标已存在，调用将保留原目标并返回 `false`。奖励和重置会影响分数，修正计数时分数保持不变。已有的目标可能统计的是另一项数据。新建的目标在插件移除后仍会保留，因此请在名称中加入插件的 ID。

## 容器和物品堆 {#containers-and-stacks}

物品堆依次为：物品的运行时 ID（小端序 `u32`）、数量（小端序 `i32`），以及组件（如果有）的无名 NBT。没有字节表示空物品堆。物品的运行时 ID 是 `id_resolve(REGISTRY_ITEM, ...)` 所给句柄的低 32 位。

| 函数 | 作用 |
| --- | --- |
| `live_container`、`live_container_read`、`live_container_set` | 某位置的箱子、熔炉或其他容器：有多少槽位、其中有什么、设置一个槽位。 |
| `live_container_side`、`live_container_may` | 某个侧面能访问的槽位，以及物品堆能否放入或取出。 |
| `live_storage_read`、`live_storage_move` | 从某个面访问其他插件的资源存储，读取方式与 Fabric 的 Transfer API 的 `Storage<T>` 相同：物品、流体或能量的视图，放入或取出不超过指定数量的资源，或只查明会移动多少。 |
| `live_stack_encode`、`live_stack_decode`、`live_stack_json` | 按数据包的写法写出物品堆，从数据包读取，或从配方的 JSON 读取。 |
| `live_item`、`live_item_info`、`live_burn_time` | 物品的默认组件，它放置的方块和能否放入容器物品，以及它能燃烧多久。 |
| `live_fluid_info` | 流体在某个世界中的特性，类型为 `calcite.fluids.FluidInfo`：翻译键、方块、桶、流动方式和物理行为。 |
| `live_craft` | 合成格会产出什么。 |
| `live_craft_preview` | 向 `calcite.crafting.preview(ctx, world, width, height, grid)` 传入按行排列的 live 物品堆，可获取 `recipe`、`result`、合成一次后的 `matrix` 和放不回原格的 `overflow`（每项带有其 `slot`）。不会移动物品或触发玩家事件。它模拟的是在玩家合成栏或工作台中的合成：合成器会弹出配方返还的所有物品，也从不制作标记为 `player_only` 的配方。 |
| `live_station_preview` | 在 `calcite.stations` 中，调用 `cooking` 时传入 `Cooker`（在 `calcite.recipes` 中定义），调用 `brewing` 时传入瓶子和酿造原料，调用 `stonecutting` 可按菜单顺序获取所有选项，调用 `smithing` 时传入模板、基础物品和附加材料。请传入 Live 格式的物品堆字节。缺少模板或附加材料时用 `[]`。烹饪、酿造和锻造没有匹配的配方时返回 `none`。匹配成功后也要检查 `result`。重复应用同一种盔甲纹饰时，配方匹配却不会产出物品。 |
| `live_act`、`live_dispense` | 在没有玩家的情况下像玩家一样使用物品堆，或像发射器一样使用。 |

要让漏斗、投掷器和合成器访问插件自己的方块，其定义要有 `container: 1b`，并且实例要应答三个调用：`container_read` 用字节 1 和该侧面能访问的槽位应答，`container_may` 说明物品堆能否放入或取出，`container_set` 接收该槽位的新物品堆。也请应答 `container_fits`，用字节 1 和所有能放入该物品堆且有空间的槽位：这样所有槽位只需一次调用，而不是每个槽位一次 `container_may`，满容器上方的漏斗也只会发出这一次调用。另一个插件的 live 实例要访问它，定义还必须有 `container_shared: 1b`；没有这个键时，它的调用得到 `not_found` 且不会询问该实例，漏斗则照常工作。

其他插件的实例也能通过 `live_container` 系列函数访问该方块，它们的调用与漏斗的调用相同，不经过任何侧面时侧面为 6。应答这些调用时不能再查看第三个插件的容器：那样会得到 `not_found`，查看插件自己的容器也一样。`budget_exceeded` 表示本刻中用于其他插件的时间已用完，没有询问所有者，请在之后的刻重试。`service_failed` 表示询问了所有者但它失败了。`api_version` 低于 1.138 的插件在这两种情况下都得到 `not_found`。所有者应先检查、最后写入：`live_container_set` 返回 `service_failed` 时，物品堆仍可能已经存入。本刻时间用完后仍可放入的规则只适用于存储，不适用于容器。访问其他插件的容器从插件 API 1.64 开始提供；较旧的服务器在这里会返回 `not_found`，因此需要兼容旧服务器的调用方应先检查 `ctx.abi_version()` 至少为 `0x10040`（即 1.64）。

要让其他插件的实例访问本插件的资源存储，方块的定义需要带有 `storage: 1b`，并由实例应答 `storage_read` 和 `storage_move` 两个调用，与 Fabric 的 Transfer API 读取 `Storage<T>` 以及放入、取出的方式相同。类型为 `StorageKind`：物品、流体或能量。没有资源时变体为空，能量的变体始终为空；否则为资源的运行时 ID（小端序 `u32`），有组件时后接无名的二进制 NBT 复合标签。视图由变体的长度（小端序 `u32`）、变体、数量和容量（小端序 `i64`）组成。数量为物品个数、流体 droplet 数（一桶为 81000）或能量单位。该面没有这种存储时，`storage_read` 不返回内容，否则返回字节 1，然后给出该面可访问的各个视图，每个视图前为其长度（小端序 `u32`）。`storage_move` 接收类型、最多移动的数量、`take`、`simulate` 和变体，返回已移动或将会移动的数量（小端序 `i64`）；带有 `simulate` 时不改变任何内容。没有 `storage` 的方块返回 `not_found`，并且不会被询问。请按 NBT 比较组件，不要按字节比较，因为键的顺序不固定。没有组件时后面不带复合标签，空的复合标签无效。

其他插件的实例通过 `live_storage_read` 和 `live_storage_move` 访问该存储，不指定面时面为 6，并给出 `StorageKind`。对受保护的方块进行实际移动（`simulate` 为假）时，会在询问所有者之前返回 `conflict`；读取和模拟则不会。应答时不能再查看第三个插件的存储：那样会得到 `not_found`，查看插件自己的存储也一样。`budget_exceeded` 表示本刻中用于其他插件的时间已用完，没有询问所有者，请在之后的刻重试。`service_failed` 表示询问了所有者但它失败了。所有者应先检查、最后写入：用 `live_storage_move` 实际移动得到 `service_failed` 时，资源仍可能已经移动，没有事务可以撤销。访问其他插件的存储从插件 API 1.69 开始提供；需要兼容旧服务器的调用方应先检查 `abi_version()` 至少为 `0x10045`（即 1.69）。

访问其他插件存储的插件可以用 `calcite.transfer` 代替字节数据。`ItemStorage`、`FluidStorage` 和 `EnergyStorage` 指定方块和面，`views`、`insert` 和 `extract` 使用带类型的值。组件的顺序不固定，因此请用 `same` 比较变体。要把内容从一个存储移到另一个存储，`move_to` 会先在两端试算，并把另一端没有接收的部分放回：

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` 是已到达的量。`unconfirmed` 是两端都没有确认的量：目标的插件失败时，它可能已经存入了资源，因此不会放回，否则资源可能翻倍。如果取出资源几乎用完了卡死看门狗留下的时间，资源就会丢失，因为这时两端都无法再被询问。这最可能发生在 `start` 中，或 `crash-hang-seconds` 较低时。任一端受其他插件保护时，会在移动任何内容之前返回 `conflict`。仅模拟不会检查保护，因此自行使用 `extract` 和 `insert` 时请先调用 `guarded`。`calcite.energy` 以 Team Reborn Energy 的形式为能量提供同样的功能。

`slot(n)` 把存储限定为其中一个槽位或储罐，从 0 开始按 `views` 列出的顺序计数：`tank.slot(1).move_to(...)`。不使用 `calcite.transfer` 时，对应的是 `live_storage_slot_move`。为此，所有者还要应答 `storage_slot_move`；如果其存储没有可单独访问的槽位，则应答字节 0，结果就是 `unsupported`。模拟时所有者完全不应答，结果也是 `unsupported`。目标最终没有收下的部分会放回同一个槽位，因此如果该槽位不能放入资源，这部分就计入 `unconfirmed`。

物品也可以装有内容，例如储罐或电池。这时其定义带有 `storage: 1b`，实例应答 `item_storage_read` 和 `item_storage_move`。其他插件对只有一个物品的物品堆使用 `calcite.transfer` 中的 `HeldItems`、`HeldFluids` 或 `HeldEnergy`：`fill_from(ctx, tank, ...)` 从方块的存储向其装入，`empty_into(ctx, tank, ...)` 把其内容倒入方块的存储。它们返回时，方块已经改变，而物品的变化只在 `stack` 中。因此只对插件有权更改的物品使用，并在之后立即把 `stack` 放回槽位，否则移动的内容会翻倍或丢失。这时的 `stack` 可能是另一种物品，也可能为空，因此要确保无论得到什么都有地方放。较大的物品堆要逐个物品处理。从插件 API 1.172 开始提供。

## 菜单 {#menus}

`live_menu_open(player, menu, title)` 打开菜单并返回其窗口编号。`menu` 可以是任何菜单类型：原版的类型，例如 `REGISTRY_MENU` 中的 `generic_9x1`，对所有客户端都有效。插件自己的类型需要装有该模组的客户端，对其他客户端返回 `unsupported`。标题为空时服务器什么也不发送，供用自己的负载打开界面的插件使用。

服务器只显示收到的内容，自己不保存任何槽位：

| 函数 | 作用 |
| --- | --- |
| `live_menu_slots` | 说明每个槽位（包括玩家自己的 36 个）和光标上有什么。客户端会收到有差异的部分。 |
| `live_menu_slot` | 发送一个槽位。 |
| `live_menu_number` | 发送菜单的一个数字，例如进度条的数字。 |
| `live_menu_close` | 关闭菜单，不会有 `menu_close`。 |

每次点击都作为 `menu_click` 到来，带有 `LiveMenuCall`：槽位、按钮和点击种类（一个 `LIVE_MENU_INPUT_*`）。插件移动物品堆，用 `live_player_stack_set` 把玩家的物品堆放入其物品栏，然后再次发送 `live_menu_slots`。服务器已检查该菜单就是玩家打开的菜单，且玩家活着并且不是旁观者。其余的请自行检查：槽位存在，按钮合适，玩家仍在附近，方块仍在那里。拒绝点击之后也要发送 `live_menu_slots`，因为客户端已经在自己那边移动了物品堆。

## 装有模组的客户端 {#clients-with-the-mod}

客户端会说明它认识哪些通道。它在插件命名空间的通道上发送的内容，例如插件 `crystals` 的 `crystals:grow`，无需注册通道就会作为 `LIVE_CALL_PAYLOAD` 到来：玩家的句柄、前面带有长度的通道，然后是数据。这些字节来自客户端，因此请检查其中的每个长度和数字，以及玩家是否可以做它们所要求的事。

要发送负载，请在加载时用 `channel_register` 注册通道，然后：

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

两者都需要 `modded_clients`。它在调用结束后发出。如果该调用在发送之后移除了某个实体，它会在移除之前发出，这样客户端仍拥有该实体。要发给所有能看到某个方块或实体的人，请使用 `live_chunk_watchers` 和 `live_watchers`。装有模组的客户端需要的注册表 ID，以及原版客户端看到的替代内容，见[原始数据包和模组客户端](raw-packets.md)。

## 周围的世界 {#the-world-around}

| 函数 | 作用 |
| --- | --- |
| `live_worlds`、`live_world` | 已打开的世界，以及某个世界的时间、天气、高度、难度和标志。 |
| `live_light`、`live_biome` | 某位置的光照和生物群系。 |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. 读取维度规则，也可以计入方块所在生物群系的影响。床应取床头位置。睡眠和设置重生点的条件可能不同。读取不会进行随机判定或加载区块。 |
| `live_sound`、`live_particles`、`live_level_event`、`live_destroy_progress` | 发给附近玩家的声音、粒子、世界事件和裂纹。 |
| `live_game_event`、`live_explode` | 通知幽匿感测体、引发爆炸。 |
| `live_minecart_explode` | 引爆 TNT 矿车。伤害归于 `igniter`，传入 `none` 则归于点燃矿车者。`speed` 以格每刻为单位，传入 `-1.0` 可使用矿车自身的水平速度。关闭 `tnt_explodes` 时调用返回 false，且只移除已点燃的矿车。伤害处理程序仍可运行，但不会触发嵌套的 `explosion` 事件。 |
| `live_explode_with_source` | 必须指定来源实体，且爆心所在的区块必须已加载。在 `flags` 中设置 `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` 后，爆炸也能伤害和击退来源实体。无论该参数取何值，其他插件都可以在 `explosion` 事件中调整威力、保留部分方块或取消爆炸。如果爆炸能击中来源实体，事件的 `entities` 会列出它，但不会列出其他玩家。爆炸没有发生时返回 false，通常是因为被取消。`live_explode` 会排除来源实体，且在调用期间不会触发 `explosion`。 |
| `live_explode_at` | 引发一次没有来源实体的爆炸。爆心所在的区块必须已加载。`explosion` 事件的 `source` 为空字符串，且没有 `actor` 字段。其他插件可以调整威力、保留部分方块或取消爆炸。取消时返回 `false`。只要发生了爆炸，即使没有波及任何方块或实体，也返回 `true`。 |
| `live_loot` | 抽取战利品表。 |
| `live_portal_exit` | 下界传送门通向哪里。 |
| `live_scores`、`live_score_set`、`live_objective_add` | 记分板目标。 |
| `live_score_triggerable`、`live_score_set_triggerable` | 检查或授予一次使用 `/trigger` 的权限。解锁时，如果分数不存在，就会创建一条值为 0 的记录。已有分数的值、显示名称和数字格式保持不变。命令执行成功后会再次锁定。 |
| `live_team`、`live_team_of`、`live_team_entry` | 按队名或条目查找队伍，或获取实体的记分板条目。 |
| `live_team_members`、`live_team_edit`、`live_team_move` | 列出成员、修改设置或批量移动条目。 |
| `live_objective`、`live_objective_edit` | 读取或修改主记分板上的一个目标。 |
| `live_score`、`live_score_edit`、`live_score_reset` | 读取、修改或移除一个条目的分数。 |
| `live_text_resolve` | 填入文本中的分数、选择器和 NBT。 |
| `live_map`、`live_map_mark`、`live_map_unmark`、`live_map_mark_data` | 地图的位置和比例，以及插件在上面的标记。 |

在 live 调用中，`calcite.explosions.explode(ctx, at, power, blocks)` 接受一个 `Location`、0 到 128 之间的威力（`f32`）和 `u32` 类型的 `LIVE_EXPLOSION_*` 模式，返回爆炸是否发生。其余参数的默认值依次为 `fire = false, source = none, include_source = false, damage = ""`。把 `source` 设为 `some(entity)` 可调用 `live_explode_with_source`。如果 `include_source` 为 `true`，却没有指定来源实体，就会得到 `bad_argument`。

如果来源是点燃的 TNT、箭、投掷物或火球，可将 `require_owner: true` 作为最后一个参数传给 `explode`。当前所有者必须是同一世界中已加载且仍存活的玩家、生物或盔甲架。伤害归于所有者，直接来源不变。实体类型或世界不符时返回 `bad_argument`，找不到所有者时返回 `not_found`。两种情况下都不会引爆，也不会改用其他实体。`include_source` 单独控制爆炸能否波及来源实体。

在 `explosion` 的区域处理函数中，向 `calcite.explosions.spare_blocks(ctx, mut event, spared)` 传入 `List<BlockPos>`。它从当前的 `blocks` 列表中移除匹配的位置，并以 `usize` 返回移除的数量。更改 `power` 会重新计算受影响的方块，并丢弃对列表的修改。其他插件可能在你的处理函数之前或之后这样做，因此返回的数量不保证这些方块会保留。必须保持完好的地方请使用 [`world_guards_set`](api/world.md#world_guards_set)。

从 API 1.97 起，使用 `live_particles` 可以让振动粒子跟随移动的实体。将 `destination` 设为 `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}`，代入实体的 UUID，并将 `arrival_in_ticks` 设为正整数。粒子默认飞向目标的脚底。可在 `destination` 中用 `y_offset` 指定从脚底算起的高度，例如站立玩家的眼睛高度为 1.62。目标必须位于当前世界。即使设置了 `far` 或 `only`，也只有正在跟踪目标的玩家和作为目标的玩家本人能看到粒子。

`live_portal_exit` 可能需要加载区块，而这不能在调用期间进行。第一次会返回 `conflict`，从该刻结束起的 100 刻内，同样的调用会给出答案。因此请记住该请求，在下一刻再次查询。

### 记分板队伍 {#scoreboard-teams}

实时调用只能操作已有的队伍。修改后可以立即读到结果。创建、删除队伍、设置队伍格式或为玩家分配队伍的常规调用仍然排队执行。

`LiveTeam.named` 按准确的队名查找。条目没有队伍时，`LiveTeam.of` 返回 `none`，底层调用 `live_team_of` 返回零字节。队伍的 `key` 由队名和正整数序列号组成。服务器重启或队伍重新创建后，要重新获取键。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` 读取完整成员列表。`key.edit` 保留未指定的设置，仅在值发生变化时返回 true。

`move_members` 在移动前检查全部条目。每次提供 1 到 256 个不同的条目。传入 `none` 作为源队伍时，条目必须未加入任何队伍。将其作为目标队伍时，条目会退出原队伍。所属队伍或序列号不符时返回 `conflict`。

使用 API 1.171 时，`LiveTeam.names(ctx)` 列出所有队伍的名称。`LiveTeam.all(ctx)` 读取名称非空且符合 `live_team` 上限（UTF-8 编码下 128 字节）的队伍。`key.add(ctx, holders)` 将任意数量的条目加入该队伍，并使其离开原队伍。如果其中某个条目所在队伍的名称超出上限，则不移动任何条目，并返回 `budget_exceeded`。`key.take_off(ctx, holders)` 移除属于该队伍的条目，其余不受影响。两者都返回移动的条目数。每次最多移动 256 个，因此出错时可能已有部分条目移动。`key.all_members(ctx)` 可读取任意大小的队伍，不受 `members` 的限制。

按 UTF-8 编码计算，队名最多 128 字节，每个条目最多 1,024 字节。快照和修改数据各限 256 KiB。成员列表最多 4,096 项。每个列表最多 1 MiB。超出限制时返回 `budget_exceeded`。成员更多的队伍仍可修改设置，只要名称、设置和成员合计不超过 1 MiB，也能继续加入成员。

### 方块效果 {#block-effects}

`BlockCue` 通过 `live_level_event` 显示效果，不会改变世界。指定的 `BlockData` 可以与 `pos` 处的方块状态不同。

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

同一世界内距离小于 64 格的玩家都能看到方块破坏粒子，`player` 除外。省略 `silent` 可同时播放声音。省略 `some(player)` 可让附近所有玩家看到效果。`BlockCue.brush_complete(state)` 和 `BlockCue.bone_meal()` 的发送方式相同。两者也会播放声音。骨粉的粒子取决于客户端在 `pos` 处的方块：必须是水或可以使用骨粉的方块。数据包中 `pos.y` 的取值范围是 -2048 到 2047。

### 目标和分数 {#objectives-and-scores}

在已获得 `live` 能力的原生 `LiveCtx` 中，用 `calcite.live_scores` 访问持久保存的主记分板。`LiveObjective.named` 返回快照，可用其中的 `key` 读取和修改目标及其分数。`score` 只读取一个条目，没有分数时返回 `none`。修改后请重新读取。正整数 `serial` 只在本次服务器运行期间有效。找不到目标时返回 `not_found`，目标被同名目标替换时返回 `conflict`。

下面的示例隐藏可写目标 `points` 上的分数数字。`edit_score` 会先比较分数值，`create_score` 要求分数尚不存在。如果数字已留空，示例返回 false。

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` 接受 `ObjectiveEdit`，`edit_score` 和 `create_score` 接受 `ScoreEdit`。它们都先验证所有修改，仅在发生变化时返回 true。修改立即生效，即使同一次回调稍后出错也会保留。省略的字段保留原值。每次修改正在跟踪的目标或分数最多发送一次更新。`reset` 移除一个分数，分数不存在时返回 false。`expected` 只与分数值比较。值不符或写入只读值时返回 `conflict`。只读分数可以移除，与 `/scoreboard players reset` 相同。新分数在你没有指定时没有标签。对于启用 `auto_update` 的目标，命令、触发器或准则改变分数时，标签会变为持有者的显示名称。已有分数的标签和数字格式仍可编辑。新分数初始为锁定状态。修改显示方式不会改变 `/trigger` 的锁定状态。

底层调用使用未命名的 NBT 复合标签。分数不存在时返回零字节。`serial`、`value` 和 `expected` 的类型为 `Int`。`criterion` 是字符串。`slots` 按 ID 顺序列出显示槽名称。`hearts`、`auto_update`、`read_only` 和 `locked` 是值为 0 或 1 的 `Byte` 标志。`title` 和 `label` 使用存档中的文本组件格式。`format` 的 `type` 可为 `minecraft:blank`、在 `value` 中带有组件的 `minecraft:fixed`，或带有样式字段的 `minecraft:styled`。以后的版本可能新增字段、显示槽和格式。SDK 不认识的格式会放在 `other_format` 中。

将 `clear_label` 或 `clear_format` 设为 `Byte` 1，并省略对应的设置字段。修改内容为空、键未知或重复、字段冲突或类型错误时返回 `bad_argument`。目标和条目名称均不能为空，每个名称最多包含 32,767 个 UTF-16 码元，且以修改版 UTF-8 编码时不得超过 65,535 字节。单次 NBT 回复或修改超过 256 KiB 或嵌套超过 64 层时返回 `budget_exceeded`。

API 1.171 可以列出记分板内容、更改显示位置的内容并移除目标。以下示例只在玩家列表中显示点数、清空侧边栏并移除上一轮的目标：

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` 和 `LiveObjective.all` 涵盖所有目标，或仅涵盖使用某一准则的目标，例如 `Statistic.criterion()` 给出的准则。`shown_in` 查找某个位置上的目标。`show` 用目标替换该位置原有的内容，`show_only` 还会将它从其他位置移除。`DisplaySlot.TeamSidebar(color)` 是该颜色队伍的玩家看到的侧边栏。没有变化时，这些调用返回 false。`remove` 会一并移除目标的分数。游戏允许目标的名称为空，但其他调用无法读取这样的目标，因此只有 `names` 会包含它。

`score_entries` 列出所有条目，`scores_of` 读取一个条目的所有分数，`reset_scores` 将该条目连同所有分数一并移除。最后一个目标被移除后，条目仍会留在列表中，直到被重置。底层调用为 `live_scoreboard_names` 和 `live_team_page`（每页最多 4,096 个名称）、`live_display_slot`、`live_objective_remove` 和 `live_entry_reset`。

### 地图上的标记 {#marks-on-maps}

`live_map_mark` 用地图的 ID（即其物品堆的 `minecraft:map_id`）和插件自己的键在地图上放置标记。再次使用同一个键会更改该标记。它的外观是一个 `minecraft:map_decoration_type`，可以是原版的，也可以是插件[注册](registries.md#what-can-be-registered)的。它在距地图中心 63 像素以内时显示，函数会返回它是否显示。`data` 中的字节由插件自行决定，例如标记所代表的方块在哪里。对于插件注册的类型的标记，只有在插件为 `REGISTRY_MAP_DECORATION_TYPE` 调用过 `registry_remap` 之后，才会发送给装有该插件模组的客户端。

标记随地图一起保存。插件没有加载时，标记会保留但不显示。其他插件的标记可以有相同的键，两个插件都看不到也不能更改对方的标记。地图的锁定副本也有这些标记。

在原版中，当地图在某处重新绘制而那里的旗帜已消失时，旗帜会从地图上移除。`map_mark_check` 对标记起同样的作用：当放置标记的那一列方块绘制完成后，它带着地图的 ID、键和 `data` 到来。请查看世界中的方块，如果它不再是原来的样子，就调用 `live_map_unmark` 或 `live_map_mark`。输入：

| 字节 | |
| --- | --- |
| 0 到 7 | 世界的句柄，`u64` |
| 8 到 11 | 地图的 ID，`i32` |
| 12 到 15 | 键的字节数，`u32` |
| 从 16 起 | 键，然后是 `data` |

要像旗帜那样用地图点击来放置或移除标记，请对 `minecraft:filled_map` 应答 `use_block`：如果 `live_map_mark_data` 给出的内容与该标记会有的相同，就调用 `live_map_unmark`，否则调用 `live_map_mark`，除非 `live_map` 的 `counted` 超过 256。

## 数据包 {#data-packs}

插件的 `data/` 文件夹是一个[数据包](registries.md#in-a-data-pack)，包含其配方、标签、战利品表和进度。旁边带有 `below_world` 的 `pack.mcmeta` 允许世界自己的数据包更改它们。

| 函数 | 给出 |
| --- | --- |
| `live_resources` | 所有数据包中某个文件夹里的文件，例如 `recipe` 或 `recipe/crafting`：每个文件的 ID，例如 `create:recipe/crafting/shaft.json`。 |
| `live_resource` | 一个文件，取自拥有它的最高层数据包。 |
| `live_tag` | 标签中的内容，以运行时 ID 表示。 |
| `live_data_fix` | 把旧版本游戏的结构、文本、方块状态或物品堆更新到当前版本。 |

在 `start` 时读取需要的内容，在 `reload` 时再读一次，不要每刻都读。前两个函数可以读取插件自己的、原版用不到的文件，例如自己机器的配方。不存在的名称会返回 `not_found`，而人们很容易只把它记入日志却从不查看，因此请写一个测试，查找代码中提到的每个标签、声音和进度。

在 `calcite.pack_entries` 中，`pack_files(ctx, "recipe")` 按文件 ID 顺序列出所选文件，包括子目录中的文件。每个 ID 只出现一次。将 `probe:recipe/turning/cog.json` 这样的完整 ID 传给 `ctx.live_resource`，即可读取优先级最高的数据包提供的文件。

`pack_keys(ctx, "recipe")` 按相同顺序列出有效的 JSON 条目键，不读取文件内容。上例得到 `probe:turning/cog`。改用 `pack_keys(ctx, "recipe/turning")` 会得到 `probe:cog`，可用 `pack_value(ctx, "recipe/turning", "probe:cog")` 读取。只去掉末尾的 `.json`。空目录返回空列表。

### 动物变种 {#animal-variants}

`calcite.variants` 支持猫、鸡、牛、青蛙、猪、狼和僵尸鹦鹉螺。青蛙和僵尸鹦鹉螺只有外观变种。狼使用 `Assets.Wolf` 指定野生、驯服和愤怒状态的纹理。将下面返回的两个 JSON 值分别保存到 `Animal.Pig.skin_path("farm:reed")` 和 `Animal.Pig.sound_path("farm:reed")` 指定的路径。请将纹理放入资源包。

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

在 `spawn_conditions` 中添加 `SpawnRule` 来设置自然生成规则。没有条件的规则适用于所有地点。生成 JSON 时，如果省略了必需的幼年组，就会复制成年组的值。显式指定为空的幼年声音组会保持为空。牛的两个年龄段共用一个声音组。`SkinVariant.read` 和 `SoundVariant.read` 用于读取 JSON。它们的 `live` 方法从包含该文件的已选数据包中读取优先级最高的版本。如果格式要求提供两组数据，读取时必须同时包含这两组。

## 普通 API {#the-ordinary-api}

在 live 调用中，区域和全局作用域中不依赖区域的函数也可以使用：`log`、`id_resolve`、`player_send`、`data_read` 和 `data_write`、`task_schedule`、`message_send`、`async_file`、`custom_payload_send` 等。它们对任何位置的任何玩家都有效，所需能力与在别处相同。它们的更改在调用结束后发生，调用失败则完全不会发生。

在 live 回调中无法使用下列常规函数。

| 代替 | 它返回 | 替代方式 |
| --- | --- | --- |
| `block_get`、`block_set`、`blocks_read`、`blocks_write` | `out_of_region` | `live_block_get`、`live_block_set`、`live_blocks_read` |
| `block_conditions` | `out_of_region` | 在区域或服务器作用域中调用。 |
| `entity_spawn` 以及对区域内实体的其他调用 | `wrong_phase` 或 `unsupported` | `live_entity_spawn` 及其他函数 |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

`command_run_console` 执行的命令也在调用之后运行，因此不能在同一次调用中读取其效果。

加载时注册的内容，例如 `registry_register`、`command_register` 和 `event_subscribe`，在 `LiveCtx` 上没有对应的方法。

插件也可以同时拥有 [`whole_world`](calling-the-host.md#the-whole-world)。这时它的事件、命令和任务可以用普通函数访问整个世界，并能使用实例的内存。它的 live 调用保持不变，在其中 `chunk_load` 和 `player_has_played` 返回 `wrong_scope`。当另一个插件的 `chunk_load` 使区块加载或卸载时，实例会在该插件的调用结束后收到通知。

## 稍后执行 {#later}

- **对于方块**：`live_tick_schedule`，它会调用该方块的 `tick` 回调。
- **对于实例中的任何内容**：在结构体中保存一个刻数，在 `level_tick` 或 `tick_end` 中递减。这是通常的做法。
- **使用 `task_schedule`**：任务的调用可以访问实例的内存，但没有 live 作用域，因此只能留下记录。事件、消息以及 `async_file` 和 `async_http` 的结果也是如此。

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

为此，`part_call` 必须转交 `CALL_KIND_ASYNC`；如果插件还使用 `@io` 或 `kit.file`，就需要把自己的操作与它们区分开。

## 限制 {#limits}

| 限制 | |
| --- | --- |
| 时间 | 每次调用 5 秒，或 `crash-hang-seconds` 或 `max-tick-time` 的五分之一（取较短者），与插件的刻预算分开计算。`start` 有双倍时间。如果 `plugins/capabilities.toml` 中的 `tick-budget-ms` 高于该值，则以它为准。这只用来停止卡住的调用。一刻总共只有 50 毫秒，因此请以几毫秒为目标。这适用于所有能访问实例内存的调用，包括事件和任务，但不包括它的服务和它对其他插件的事件的处理函数，这些调用每次使用[刻预算](capabilities-and-budgets.md#budgets)。`hold_tick` 不会改变这一点，live 调用的时间也不计入拥有它的插件。 |
| 内存 | `plugin-heap-mb`，默认 256 MiB，或 `plugins/capabilities.toml` 中该插件自己的 `heap-mb`，最高 1024。实例运行期间保存的所有内容都在其中。 |
| 日志 | 一次调用 128 行或 64 KiB。 |
| `live_blocks_read` | 4,096 个方块。 |
| `live_clip`、`live_clip_hits` | 每个轴 4,096 个方块。 |
| `live_collide`、`live_entity_move`、`live_entity_box` | 盒子及其路径覆盖 33,554,432 个方块，且路径在每个轴上为 1,000。 |
| `live_tick_schedule` | 72,000 刻。 |
| 位置 | x 和 z 距中心 30,000,000 个方块，y 为 20,000,000。 |
| NBT | 嵌套 496 层。 |

超过后六项中的任何一项都会返回 `bad_argument`。

使用 `calx build --plugin --release` 构建。Create 插件这样构建后的运行速度大约是调试构建的五倍。

## 线程 {#threads}

实例收到的一切都在服务器线程上运行，一次一个调用，服务器的其余部分等待。它不需要锁。不在该线程上的有：

- 世界生成阶段，在没有实例内存的工作线程上运行，
- 原始数据包帧，它们有自己的内存，
- 文件、HTTP、SQL 和套接字工作，其结果以调用的形式返回。

其他插件的 live 调用也不会插到中间。两个有 live 实例的插件按加载顺序轮流运行。

## 常见问题 {#pitfalls}

其中大多数是在把 Create 模组做成插件时遇到的。

- **从不到来的回调。** 它的名称不在定义的 `callbacks` 中。不会有任何提示。
- **重启后红石信号或盒子消失。** `live_signal_set` 和 `live_block_boxes` 只持续到方块或其区块消失为止。请在 `chunk_load` 时重新设置。
- **故障后一切都出现两份。** `start` 没有清空已有的内容。见[故障](#faults)。
- **在循环中变化的列表。** 设置方块可能带来添加和移除方块实体的回调。请遍历副本，并检查每一个是否仍在。
- **在取出第二个 `live_event` 之前就处理第一个。** 你此时的操作会引发更多回调，顺序就丢失了。先全部取出，再处理。
- **被未加载的区块切成两半的机器。** 它的另一端读到的是 `not_found`。让它保持原样，在那个区块的 `chunk_load` 时再修正。
- **数据发送得过于频繁。** 客户端随区块收到方块实体的数据，`chunk_watch` 就在此之前到来。在那里写入会自行变化的内容，例如角度，只对客户端无法推算的更改使用 `send`。
- **客户端能让插件记住的内容。** 负载可以提到任何位置、玩家或数字。限制为每个玩家保存的数量，并在 `player_leave` 时丢弃。
- **旧句柄。** 位于另一个世界的实体有另一个句柄。对需要长久保留的内容保存 UUID，并用 `live_entity_by_uuid` 查找。
- **`craft` 的应答取决于合成格以外的内容。** 服务器会保留每个应答。
- **使用 `craft` 处理函数的配方。** 两个调用都会使用服务器已保存的答复。`live_craft` 会跳过尚无答复的配方，`live_craft_preview` 遇到第一个这样的配方就会返回 `pending`。正常合成会取得答复，因此在有人尝试该合成格之前，可能一直返回 `pending`。live 调用不能嵌套。出于同样的原因，`entity_save` 不会在调用期间到来：`live_entity_read` 给出的是最后保存的内容。
- **正式使用调试构建。** 见[限制](#limits)。

## 测试 {#testing}

live 实例需要带有世界的服务器，因此[只测试宿主](testing.md#test-the-host-alone)是不够的。请在单独的世界文件夹上启动测试服务器，绝不要用你在意的世界，并通过命令检查：`/setblock`、`/data get block`、`/execute if block`、`/tick step` 和 `/forceload`。`data get block` 显示的就是保存的内容，因此它也测试了 `block_entity_read`。

每个方块实体都值得进行的测试：

1. 放置它，使用它，并将 `/data get block` 与预期比较。
2. 卸载其区块再重新加载。只有当三个区块以内没有强制加载的区块且附近没有人时，`/forceload remove` 才会卸载区块。
3. 停止服务器，再启动，然后再次查看。
4. 带 NBT 的 `/setblock`、带 `strict` 的 `/setblock`，以及 `/clone`。
5. 故意触发 panic，并确认之后一切照常运行。

在 Calcite 的代码仓库中，`src/test/plugin_live*.calx` 在一个进程中用一个小插件和一个服务器测试 live 函数，由 `src/test/support/live_probe.calx` 进行设置。`src/test/plugin_live_showcase.calx` 运行该示例。

参考文档（英文）：[live](../../../../../docs/plugins/api/live.md)、[布局和常量](../../../../../docs/plugins/api/types.md)。
