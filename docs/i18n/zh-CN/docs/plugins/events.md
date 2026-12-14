---
title: 事件
description: 用 @on 处理服务器事件，修改和取消事件，以及定义插件自己的事件。
---

# 事件

处理函数是带有 `@on` 和事件名称的函数。它在事件的作用域中运行，即事件发生的区域或全局实例，连接的事件则在网络线程上运行；它以 `Event` 的形式接收事件：`e.get` 和 `e.player` 读取其字段，`ctx.event_set_field` 修改可变字段，`Event.cancel` 取消可取消的事件。宿主只分发已启用的插件处理的事件：未使用的事件只需一次位测试。

## 示例 {#example}

名称以 `A` 开头的玩家加入和离开时不显示消息。其他玩家则显示插件自己的消息。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

插件在 `plugin.toml` 中申请 `events` 能力，该能力在申请后即授予。

## 顺序与取消 {#order-and-cancelling}

`@on` 接受一个优先级：`Priority.Early`、`Priority.Normal`（默认）、`Priority.Late` 或 `Priority.Observe`。处理函数按此顺序运行。同一优先级内，插件按依赖顺序运行，然后按 ID 排序。已取消的事件仍会传给后面的处理函数，它们可以撤销取消。`Observe` 处理函数能看到结果，但无法更改。

处理函数所做的事（例如传送或物品栏更改）会在它返回时提交，即使后面的处理函数取消了该事件。只应针对实际发生之事行动的插件，应在能看到结果的 `Observe` 处理函数中进行。

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

取消 `"player_move_block"` 会像服务器自己拒绝移动那样拒绝这次移动：玩家被放回原处，速度归零。移动在此之前已造成的效果（如脚步声或摔落距离重置）会保留。

## 调用 {#calls}

属性会发起这些调用。不使用 SDK 的插件需要自己调用。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `event_subscribe` | 在加载时以某个优先级订阅事件。`@on` 会调用它。 | 在同一优先级第二次订阅时返回 `conflict`，加载之后调用返回 `wrong_phase`。 |
| `event_cancel` | 取消或撤销取消当前事件。 | 在 `Observe` 处理函数中或事件无法取消时返回 `denied`，在事件处理函数之外返回 `wrong_phase`。 |
| `event_cancelled` | 当前事件到目前为止是否已被取消。 | 在事件处理函数之外返回 `wrong_phase`。 |
| `event_set_field` | 以 NBT 形式修改当前事件的一个可变字段。传入空字节会省略可选字段。 | 事件没有该字段时返回 `not_found`，字段不可变或已无法更改，或在 `Observe` 处理函数中返回 `denied`，值的类型错误时返回 `bad_argument`。 |
| `event_define` | 在加载时根据 `@event` 结构体定义插件自己的事件。 | |
| `event_fire` | 触发插件自己的某个事件，在当前作用域中运行其订阅者。 | |

宿主尚未实现：`event_define`、`event_fire`。在实现之前，带有 `@event` 组件的插件会以 `unsupported` 加载失败。

## 事件 {#events}

每个字段都是一个 NBT 标签：句柄（如 `player`）是长整型，位置是包含 3 个元素的整型数组。带星号的字段可以修改。所有字段见[事件参考](../../../../../docs/plugins/api/events.md)（英文）。

### 连接 {#connections}

这些事件在 net 作用域中运行，使用 `NetCtx`。

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"status_ping"` | 否 | `connection`、`protocol`、`motd`*、`online`*、`max_players`*、`version_name`* |
| `"pre_auth"` | 是 | `connection`、`name`、`address`、`reason`* |
| `"configuration_start"` | 否 | `connection`、`player` |

每个 tick 最多触发 16 个 `"status_ping"` 事件和 16 个 `"pre_auth"` 事件，因此不断打开新连接的对端无法让每个连接都调用处理函数。服务器提前运行的 tick（例如追赶进度时）只有在距上次重新计数至少半个 tick 的时间后才会重新计数，因此一个 tick 的时间内最多触发两倍的数量。超出的 ping 得到服务器自己的状态，与没有插件时相同。超出的登录会等到之后的 tick，按连接到来的顺序，届时再询问。某个处理函数因其插件的 tick 预算用完而没有运行的登录也会等待，之后所有处理函数都会重新询问，因此 `"pre_auth"` 处理函数可能多次看到同一个登录。同一地址同时只能有一个登录在等待：IPv4 地址，或 IPv6 地址的前 48 位；在 Velocity 后面则是代理转发的地址。已有登录在等待时，来自该地址的其他登录会被视为尝试过快而拒绝，不会询问处理函数。拥有大量地址的对端仍然可以这样拖慢登录：前面每有 16 个登录，一个登录就要多等一个 tick，而登录在 30 秒后超时。在每个已启用插件的处理函数都运行之前，任何登录都不会继续。已禁用插件的处理函数不再运行，因此插件一旦因故障被禁用（例如一个缓慢的 `"status_ping"` 处理函数超出预算），它的 `"pre_auth"` 处理函数也就不再检查登录。

### 玩家 {#players}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"player_join"` | 否 | `player`、`message`* |
| `"player_quit"` | 否 | `player`、`message`* |
| `"player_kick"` | 是 | `player`、`reason`* |
| `"player_move_block"` | 是 | `player`、`from`、`to`、`cause` |
| `"player_teleport"` | 是 | `player`、`from`、`to`*、`to_world`* |
| `"player_change_world"` | 否 | `player`、`from`、`to` |
| `"player_respawn"` | 否 | `player`、`world`*、`at`* |
| `"player_chat"` | 是 | `player`、`message`、`filter_mask`* |
| `"command_preprocess"` | 是 | `player`、`command`* |
| `"player_interact_block"` | 是 | `player`、`pos`、`face`、`hand`、`item` |
| `"player_interact_entity"` | 是 | `player`、`entity`、`hand` |

聊天消息可以被取消或遮蔽，但不能被修改，因此其签名始终有效。`"command_preprocess"` 也会在全局实例中针对控制台命令运行。

### 方块、物品和物品栏 {#blocks-items-and-inventories}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"block_break"` | 是 | `player`、`pos`、`state`、`drops`*、`xp`* |
| `"block_place"` | 是 | `player`、`pos`、`state`*、`against` |
| `"item_drop"` | 是 | `player`、`item`* |
| `"item_pickup"` | 是 | `player`、`entity`、`item` |
| `"item_consumed"` | 是 | `player`、`item` |
| `"inventory_click"` | 是 | `player`、`inventory`、`slot`、`button`、`action` |
| `"container_open"` | 是 | `player`、`pos`、`inventory` |
| `"container_close"` | 否 | `player`、`inventory` |
| `"craft_item"` | 是 | `player`、`recipe`、`result`* |

如果 `"block_break"` 引发的进度奖励执行了服务器无法撤销的操作，例如插件命令或对其他玩家的更改，它就无法被取消：此时方块已经消失，奖励也已运行，因此 `Event.cancel` 返回 `denied`。它的 `drops` 和 `xp` 仍可更改，但已有一部分生成的那一类除外，例如箱子里的物品或熔炉的经验。

### 实体 {#entities}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"entity_spawn"` | 是 | `entity`、`reason` |
| `"entity_remove"` | 否 | `entity`、`reason` |
| `"entity_damage"` | 是 | `entity`、`source`、`attacker`、`amount`*、`knockback`* |
| `"entity_death"` | 否 | `entity`、`killer`、`weapon`、`drops`*、`xp`* |
| `"entity_heal"` | 是 | `entity`、`amount`*、`reason` |
| `"effect_apply"` | 是 | `entity`、`effect`、`duration`*、`amplifier`* |
| `"projectile_hit"` | 是 | `projectile`、`entity`、`pos` |
| `"explosion"` | 是 | `world`、`center`、`power`*、`blocks`*、`entities` |
| `"entity_target"` | 是 | `entity`、`target`* |
| `"portal_use"` | 是 | `entity`、`from`、`to`* |

### 世界 {#world}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"chunk_load"` | 否 | `world`、`chunk`、`generated` |
| `"chunk_unload"` | 否 | `world`、`chunk` |
| `"block_physics"` | 是 | `world`、`pos`、`state`、`source` |
| `"redstone_change"` | 否 | `world`、`pos`、`old_power`、`new_power`* |
| `"piston_move"` | 是 | `world`、`pos`、`extending`、`blocks` |
| `"weather_change"` | 是 | `world`、`raining`*、`thundering`* |

`"weather_change"` 在全局实例中运行。

### 服务器 {#server}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"tick_start"` | 否 | `tick` |
| `"tick_end"` | 否 | `tick` |
| `"datapack_reload"` | 否 | |
| `"server_started"` | 否 | |
| `"server_stopping"` | 否 | |
| `"autosave"` | 否 | |
| `"plugin_enabled"` | 否 | `plugin` |
| `"plugin_disabled"` | 否 | `plugin`、`reason` |

`"tick_start"` 和 `"tick_end"` 为每个区域和全局实例分别定义。其余事件在全局实例中运行。

当前已触发：`"block_break"`、`"configuration_start"`、`"player_join"`、`"player_move_block"`、`"player_quit"`、`"pre_auth"`、`"status_ping"`、`"tick_start"`。服务器尚未触发其他事件，并且 `"tick_start"` 只在全局实例中触发。
