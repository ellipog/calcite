---
title: 事件
description: 用 @on 处理服务器事件，修改和取消事件，以及定义插件自己的事件。
---

# 事件

处理函数是带有 `@on` 和事件名称的函数。它在事件的作用域中运行，即事件发生的区域或全局实例，连接的事件则在网络线程上运行；它以 `Event` 的形式接收事件：`e.get` 和 `e.player` 读取其字段，`ctx.event_set_field` 修改可变字段，`Event.cancel` 取消可取消的事件。宿主只分发已启用的插件处理的事件：未使用的事件只需一次位测试。

第一个参数是事件所在作用域的上下文，即 `RegionCtx`、`GlobalCtx` 或 `NetCtx`，也可以是原始的上下文令牌 `u64`。如果使用事件不会运行的作用域的上下文，插件无法构建。有三个事件在两个作用域中运行。`"tick_end"` 或 `"resource_pack_status"` 的处理函数使用某个上下文时，只会收到该作用域中的调用；使用 `u64` 时会收到全部调用。`"command_preprocess"` 的处理函数必须接收 `u64`，这样拦截命令的插件才不会漏掉任何命令。SDK 在构建插件时应用这些规则。在用旧版 SDK 构建的插件中，处理函数无论使用哪种上下文都会收到全部调用，因此使用 `GlobalCtx` 的 `"tick_end"` 处理函数还会在每个活跃区域各运行一次。重新构建插件后，它每刻只运行一次。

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

`@on` 接受一个优先级：`Priority.Early`、`Priority.Normal`（默认）、`Priority.Late` 或 `Priority.Observe`。处理函数按此顺序运行。同一优先级内，插件按依赖顺序运行，然后按 ID 排序。已取消的事件仍会传给后面的处理函数，它们可以撤销取消。`Observe` 处理函数能看到结果，但无法更改。`player_break_check` 或 `block_break_check` 中的否决不可撤销。

处理函数所做的事（例如传送或物品栏更改）会在它返回时提交，即使后面的处理函数取消了该事件。只应针对实际发生之事行动的插件，应在能看到结果的 `Observe` 处理函数中进行。

`ctx.event_flags()` 会在处理函数做任何事之前告诉它能做什么：可以取消事件时有 `EVENT_FLAG_CANCELLABLE`，可以更改某个字段时有 `EVENT_FLAG_WRITABLE`，事件到目前为止已被取消时有 `EVENT_FLAG_CANCELLED`。有些事件并非总能取消，例如 `"block_break"`，因此在执行以取消事件为前提的操作之前请先读取它。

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

取消 `"player_move"` 或 `"player_move_block"` 会像服务器自己拒绝移动那样拒绝这次移动：玩家被放回原处，速度归零。取消 `"player_move"` 还会让玩家转回原来的朝向。两者都只在玩家自己移动时触发，因此 `"player_move_block"` 中的 `cause` 目前始终是 `MOVE_CAUSE_WALK`。移动在此之前已造成的效果（如脚步声或摔落距离重置）会保留。

## 洪泛 {#floods}

客户端可以随意频繁地触发一些事件：连接时的 `"status_ping"`、`"pre_auth"`、`"player_login"`、`"configuration_start"`、`"code_of_conduct"` 和 `"connection_configured"`，以及游戏中的 `"player_move"`、`"player_move_block"`、`"player_client_tick_end"`、`"tab_complete"` 和 `"block_break"`。这些事件的处理函数、玩家执行的插件命令和命令建议，以及客户端数据包触发的原始网络钩子，使用插件的客户端预算运行，与它的 tick 预算分开，因此即使客户端以最快速度发送，处理函数都很快的插件也不会被禁用。`"configuration_click"`、`"cookie_answer"` 和 `"query"` 也使用该预算，其中 `"query"` 计入其来源地址。

- 每次调用都单独获得完整的 tick 预算，只有它自己超出预算时才算故障。每次调用都很慢的处理函数在 `plugin-fault-limit` 次故障后仍会被禁用。
- 在一个 tick 内，原始网络钩子以外的调用共享另一份 tick 预算，每个客户端的调用最多占用其中的四分之一。玩家的连接进入配置阶段后，客户端就是指该玩家，在此之前是指其连接来自的地址，与等待的登录相同。
- 事件处理函数的调用如果会在其客户端的四分之一或共享预算用完之后才开始，就不会运行，也不算故障。ping 得到服务器自己的状态，登录等到之后的 tick，建议保持不变，命令执行失败。如果能取消移动或破坏的处理函数没有运行，该移动或破坏会像被取消一样被拒绝，因此洪泛无法绕过检查：被拒绝的移动会把玩家送回原处。
- 客户端的调用超出其四分之一的部分会从之后几个 tick 的四分之一中扣除，因此一次调用就用掉大部分预算的客户端要等几个 tick 才能运行下一次。即使共享预算已用完，玩家在一个 tick 中的第一次调用仍会运行，除非该玩家仍有这样欠下的时间，因此其他客户端的洪泛无法让玩家在一个 tick 中的第一个事件得不到处理。地址没有这样的调用。
- 原始网络钩子的调用（客户端发送的数据包、配置任务、自定义负载或登录应答）总会运行，因为跳过它会拒绝客户端、让客户端卡住，或让客户端发送的内容不经钩子检查就通过。它的时间计入其客户端的四分之一，因此对钩子发起洪泛的客户端会被跳过自己的事件处理函数调用，但不计入共享预算，因此不会跳过其他客户端的调用。一旦钩子的调用使某个客户端超出其四分之一，服务器在下一个游戏刻之前不再处理该客户端的其他数据包，之后从停下的地方继续：每个数据包仍会按顺序到达钩子，洪泛时会晚几个游戏刻，而游戏刻的耗时保持有界。客户端在此期间发送的内容会在服务器内存中等待，因此如果不受信任的客户端能访问插件的频道，也请在 `server.properties` 中设置 `rate-limit`。

必须看到某个客户端每个事件的处理函数（例如反作弊的移动检查），在一个 tick 内处理该客户端所有事件的时间必须远低于 tick 预算的四分之一：超出后，该客户端的移动会被拒绝，直到之后的 tick。与原版相同，服务器每个 tick 对每个玩家只回应一次命令建议请求。

## 插件自己的事件 {#a-plugins-own-events}

带有 `@event` 和名称的结构体是插件在加载时定义的事件。每个字段都会发给订阅者；带 `@mutable` 的字段订阅者可以修改，其余字段只读。字段不能是可选的。`fire` 在返回之前运行订阅者，顺序和取消规则与上文相同，并返回事件最终是否被取消，以及订阅者留下的字段。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

另一个插件用 `@on` 加上事件所属的插件和事件名来订阅，并依赖该插件，使其先加载。事件不存在时加载失败；带上 `optional: true` 时，则改为不注册该处理函数。对于旧版服务器没有的内置事件也是如此。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

处理函数在触发者的作用域中运行，并且只运行上下文与之相符的：`RegionCtx` 在区域中，`GlobalCtx` 在全局阶段，`u64` 两者皆可。每个处理函数都像服务调用一样运行，使用触发者的调用剩下的时间，连同它们调用的服务在内，最多嵌套 4 层调用。失败的处理函数不会改变任何东西，下一个处理函数照常运行。因时间用尽而停止的处理函数同样不会改变任何东西，并且与服务调用耗尽路由预算时一样，这次触发中不会再运行后面的处理函数；它的下一次调用照常运行。插件不会收到自己的事件。触发事件时，无论是否有订阅者，主机都会检查字段名称和已知的 NBT 类型；修改字段时也会检查已知类型。类型不匹配（包括列表元素）时返回 `bad_argument`。自定义类型的名称不描述其 NBT 结构。没有处理函数设置字段时，触发者拿回的就是它发出的字节。

热重载会保留事件的 ID 和订阅者。新版本可以添加字段，但删除字段、改变字段类型或改变其是否可变的新版本不会被重载。

## 实体过滤器 {#entity-filters}

有些事件与实体有关，而插件往往只关心少数几种类型。在空结构体上使用 `@entity_filter` 指明是哪些，`@on` 用 `filter` 接受该结构体的名称。这样处理函数只针对通过的实体运行，其他实体不会给插件带来开销。

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

实体必须满足给出的每个参数。`types` 是一个或多个实体类型 ID，符合其中任意一个即可。`type_tag` 是实体类型标签，不带 `#`。`category` 是生物类别，例如 `monster` 或 `creature`；`misc` 表示不会自行生成的实体，例如物品、船、村民和玩家。不带命名空间的 ID 属于原版，插件自己的实体类型也可以使用。服务器没有的类型或标签不匹配任何实体，并会记录到日志。`/reload` 之后会重新读取标签。`Livestock.has(ctx, entity)` 可在任何区域调用中查询单个实体。

`filter` 适用于 `"entity_death"`、`"entity_land"`、`"mob_block_contact"`、`"player_attack_entity"`、`"player_spin_contact"`、`"player_interact_entity"`、`"effect_apply"`、`"entity_effect_tick"`、`"sulfur_launch"`、`"projectile_enter_liquid"`、`"projectile_hit"`、`"portal_use"` 和 `"portal_exit"`。对于 `"projectile_hit"` 和 `"projectile_enter_liquid"`，它查看的是弹射物，而不是它击中的东西。在同一插件内，带过滤器的处理函数独占其事件和优先级，因此请为第二个处理函数指定其他优先级。一个插件最多可以创建 64 个过滤器。

## 调用 {#calls}

属性会发起这些调用。不使用 SDK 的插件需要自己调用。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `event_subscribe` | 在加载时以某个优先级订阅事件。`@on` 会调用它。 | 事件[需要某项能力](#events-that-need-another-capability)而插件没有该能力时返回 `missing_capability`，在同一优先级第二次订阅时返回 `conflict`，订阅插件自己的事件返回 `denied`，没有任何插件定义过的插件事件返回 `not_found`，此服务器没有的内置事件或优先级超过 `Observe` 返回 `bad_argument`，加载之后调用返回 `wrong_phase`。 |
| `event_subscribe_filtered` | 在加载时订阅事件，但只针对[过滤器](#entity-filters)接受的实体。带有 `filter` 时 `@on` 会调用它。 | 与 `event_subscribe` 相同；此外，事件不支持过滤器时返回 `bad_argument`，过滤器不属于本插件时返回 `bad_handle` 或 `stale_handle`。 |
| `event_cancel` | 取消或撤销取消当前事件。 | 在 `Observe` 处理函数中、对无法取消的事件调用，或试图撤回对 `"player_break_check"` 或 `"block_break_check"` 的否决时返回 `denied`，在事件处理函数之外返回 `wrong_phase`。 |
| `event_levels` | 随时指定插件在六个级别中的哪些级别接收它订阅的内置事件。 | 级别不存在或事件是插件自定义的，返回 `bad_argument`。插件未订阅的事件返回 `not_found`。 |
| `event_cancelled` | 当前事件到目前为止是否已被取消。 | 在事件处理函数之外返回 `wrong_phase`。 |
| `event_flags` | 处理函数可以对当前事件做什么，以 `EVENT_FLAG_` 位表示：能否取消它或更改某个字段，以及它到目前为止是否已被取消。 | 在事件处理函数之外返回 `wrong_phase`。 |
| `event_set_field` | 以 NBT 形式修改当前事件的一个可变字段。传入空字节会省略可选字段。 | 事件没有该字段时返回 `not_found`，字段不可变或已无法更改，或在 `Observe` 处理函数中返回 `denied`，值的类型错误或超出范围，或者物品无效或无法保存（例如未知物品）时返回 `bad_argument`，没有 `console` 能力却修改控制台 `"command_preprocess"` 或 `"player_sign_command"` 的命令时返回 `missing_capability`。没有 `world_write` 时，设置或清除 `portal_exit` 的 `velocity` 会返回 `missing_capability`。 |
| `event_define` | 在加载时根据 `@event` 结构体定义插件自己的事件，并返回其 ID。 | 名称或结构无效时返回 `bad_argument`，同一次加载中重复定义同一名称返回 `conflict`，超过 256 个事件返回 `budget_exceeded`。 |
| `event_lookup` | 在加载时按插件 ID 和事件名查找另一个插件的事件。`@on` 会调用它。 | 该插件未加载或没有该事件时返回 `not_found`。 |
| `event_fire` | 触发插件自己的某个事件，在当前作用域中运行其订阅者，并返回它最终是否被取消以及它的字段。 | 其他插件的事件，以及在 `on_unload`、权限提供者的调用或 `mob_ai` 调用中，返回 `denied`，未知事件返回 `not_found`，载荷的字段与事件的字段不完全一致、某个值的类型错误、某个字段名出现两次或以超长形式编码、字符串中含有原始零字节、或载荷超过 1 MiB 时返回 `bad_argument`，无论是否有订阅者，加载时调用返回 `wrong_phase`。 |

## 需要其他能力的事件 {#events-that-need-another-capability}

每个处理函数都需要 `events`。以下事件还需要另一项能力，没有它就订阅会返回 `missing_capability`：

| 事件 | 还需要 |
| --- | --- |
| `"block_break_check"`、`"block_break_committed"`、`"item_pickup_committed"`、`"world_restore_result"` | `action_audit`，即使只是观察 |
| `"player_break_check"`，`Observe` 优先级除外 | `protect_mining` |
| `"player_mined"`、`"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

默认情况下，只要管理员没有拒绝，服务器就会授予插件为这些事件申请的能力。设为 `require-trusted-plugins=true` 时，`action_audit`、`protect_mining`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`mine_as_player` 和 `mine_from_origin` 各自都需要在 `plugins/capabilities.toml` 中用 `grant` 授予，`trusted-plugins` 中的插件也不例外。见[能力](capabilities-and-budgets.md#capabilities)。

导入 `calcite.broadcasts.{Broadcast}`，在全局 `plugin_broadcast` 处理函数中使用 `var notice = try Broadcast.read(event)` 读取公告。服务器先检查权限，只有 `notice.players` 中的玩家可以收到消息。只读字段 `notice.plugin` 标明发送插件的 ID。插件也会收到自己发送的公告。

用 `Broadcast.replace` 修改消息，用 `Broadcast.to_console` 控制是否向控制台发送副本。`try notice.exclude(ctx, players)` 会在先前过滤器的排除名单中追加玩家。用 `event_set_field` 直接写入 `excluded_recipients` 会替换整个名单。后续过滤器可以撤销取消操作。服务器会记录哪个插件做了哪些更改，这条日志不含消息正文或接收者名单。

如果过滤器出错或超时，服务器会丢弃该过滤器的更改并继续处理。如果消息和接收者名单合计超出事件限制，服务器会记录警告，并向控制台和有权限的玩家发送原始消息。处理事件期间，即使通过服务调用 `server_broadcast` 也会返回 `denied`。定时任务或已排队的控制台命令仍可稍后发送公告。签名聊天、私信、`/say`、`/tellraw` 以及加入、离开、死亡和达成进度的通知都不经过此事件。

## 事件 {#events}

每个字段都是一个 NBT 标签：句柄（如 `player`）是长整型，位置是包含 3 个元素的整型数组。标有 `*` 的字段可以修改。标有 `?` 的字段可能不存在，因此读取时要准备默认值。所有字段见[事件参考](../../../../../docs/plugins/api/events.md)（英文）。

### 连接 {#connections}

这些事件在 net 作用域中运行，使用 `NetCtx`，游戏中的 `"resource_pack_status"` 除外。

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"status_ping"` | 是 | `connection`、`protocol`*、`motd`*、`online`*、`max_players`*、`version_name`*、`sample`*、`hide_players`*、`icon`*?、`contact`* |
| `"pre_auth"` | 是 | `connection`、`name`、`address`、`reason`* |
| `"configuration_start"` | 否 | `connection`、`player` |
| `"login_profile"` | 是 | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | 是 | `connection`、`player`、`address`、`transferred`、`reason`* |
| `"player_entering"` | 是 | `connection`、`player`、`address`、`transferred`、`reason`*、`waived`? |
| `"resource_pack_status"` | 否 | `connection`?、`player`?、`pack`、`action` |
| `"code_of_conduct"` | 否 | `connection`、`player`、`text`*? |
| `"connection_configured"` | 否 | `connection`、`player`、`hold`* |
| `"configuration_click"` | 否 | `connection`、`player`、`id`、`payload`? |
| `"cookie_answer"` | 否 | `connection`、`player`、`key`、`value`? |

在 `"status_ping"` 中，`protocol` 的初始值是客户端声明自己使用的版本。修改它会改变应答中的版本号，客户端根据这个号码决定是否把服务器显示为兼容。只有 `api_version` 为 1.193 或更高版本的插件，或由 Java 插件转换而来的插件，才能取消它。其他插件会得到 `denied`。

`"resource_pack_status"` 报告客户端声称对资源包做了什么：`pack` 是资源包的 UUID，`action` 是状态。玩家处于配置阶段时，它带有 `connection`，在 net 作用域中运行。在游戏中，它带有 `player`，在玩家所在的区域运行。使用 `NetCtx` 的处理函数只会收到前一种情况，使用 `RegionCtx` 的只会收到后一种。使用 `u64` 的两种都会收到，再看存在的是哪个字段。它不会改变服务器对必需资源包的处理。

`"connection_configured"` 在服务器不再需要向处于配置阶段的客户端询问任何内容、只剩准备玩家在世界中的位置时触发。设置了 `hold` 的处理函数会让客户端停在那里，例如用 `connection_act` 向其显示对话框并等待 `"configuration_click"`，直到插件调用 `connection_go_on`。插件只能放行自己保持的连接，没有插件保持时客户端才继续。被禁用或重新加载的插件会放行它保持的所有连接。被保持的客户端仍须应答保活包，不算在线，也不计入 `max-players`；该限制在登录时检查，并在玩家加入时再次检查。5 分钟后，日志会提示一次谁被哪些插件保持。热重启会让被保持的客户端重新加入，与对待其他处于配置阶段的客户端一样；有客户端被保持时，更改同步注册表的重新加载会被拒绝。如果因客户端预算用尽而有处理函数未运行，一刻之后会再次询问所有处理函数。

`"player_login"` 在服务器检查完玩家的封禁、白名单以及是否还有空位之后触发。服务器拒绝登录时，事件一开始就是已取消状态，并带有服务器给出的原因；撤销取消会让玩家通过拒绝他们的那一项检查，但服务器的其他检查仍然有效。取消一个服务器已允许的登录，会以 `reason` 拒绝它。此时玩家尚未在线，但处理函数可以用 `player_op_level` 和 `permission_check_default` 查询该玩家。服务器会为此事件停下，因此可以让服务器等待的插件能在这里查询数据库或网络，并用 [`async_wait`](async-io.md#the-calls) 等待结果。

`"player_entering"` 是拒绝玩家的最后机会。它在玩家的配置阶段完成之后、加入之前触发，作用与 `"player_login"` 相同：如果服务器此时拒绝该玩家（登录之后被封禁，或名额已被占用），事件一开始就是已取消状态。如果插件在 `"player_login"` 中让玩家通过了服务器的某项检查，该检查不会再次拒绝他们，`waived` 中是它本来会给出的原因。此事件在资源包和其他配置任务之后触发，因此等待这些任务的插件可以在这里作出决定。

`"login_profile"` 在此之前触发，此时客户端的身份已经确定，但其他内容尚未检查。处理器可以更改 `name`、`uuid` 和 `properties`，之后的一切都以最后一个处理器留下的内容为准：`"player_login"`、封禁、白名单、管理员列表、已在线的玩家以及玩家文件。任何插件都可以更改包含皮肤的 `properties`。更改 `name` 或 `uuid` 需要 `auth`，日志会记录哪个插件让谁以谁的身份加入。如果最终留下任何玩家都不能使用的名称或 UUID，或者处理器失败，客户端会被拒绝。如果服务器有身份验证提供器，则由它先作出答复。由本地身份提供器担保的客户端会保留其名称和 UUID。玩家的 UUID 与其客户端自身的不同时，聊天没有签名，因为客户端的密钥对应的是它自己的 UUID。需要等待数据库等内容的处理函数可设置 `hold`。在插件调用 `connection_go_on` 之前，只有这次登录会等待，之后同一处理函数会带着它留下的内容再次收到该事件，其后的处理函数随后执行。一次登录最多 30 秒，超时后，或保持它的插件被禁用或重新加载时，客户端会被拒绝。如果客户端在登录被保留期间离开，处理器仍会收到该事件直到结束，此时 `left` 为 true，它们留下的内容不会产生任何作用。这最迟在登录开始一分钟后结束。

每个 tick 最多触发 16 个 `"player_login"` 事件。超出的登录，或处理函数没有运行的登录，会像下文 `"pre_auth"` 那样等到之后的 tick，同一地址一次只等一个登录。

每个 tick 最多触发 16 个 `"status_ping"` 事件和 16 个 `"pre_auth"` 事件，因此不断打开新连接的对端无法让每个连接都调用处理函数。服务器提前运行的 tick（例如追赶进度时）只有在距上次重新计数至少半个 tick 的时间后才会重新计数，因此一个 tick 的时间内最多触发两倍的数量。超出的 ping 得到服务器自己的状态，与没有插件时相同。超出的登录会等到之后的 tick，按连接到来的顺序，届时再询问。某个处理函数没有运行的登录（例如插件的客户端预算或其地址在其中的份额已用完）也会等待，之后所有处理函数都会重新询问，因此 `"pre_auth"` 处理函数可能多次看到同一个登录。同一地址同时只能有一个登录在等待：IPv4 地址，或 IPv6 地址的前 48 位；在 Velocity 后面则是代理转发的地址。已有登录在等待时，来自该地址的其他登录会被视为尝试过快而拒绝，不会询问处理函数。拥有大量地址的对端仍然可以这样拖慢登录：前面每有 16 个登录，一个登录就要多等一个 tick，而登录在 30 秒后超时。在每个已启用插件的处理函数都运行之前，任何登录都不会继续。已禁用插件的处理函数不再运行，因此插件一旦因故障被禁用（例如一个每次调用都超出预算的 `"status_ping"` 处理函数），它的 `"pre_auth"` 处理函数也就不再检查登录。无论 ping 有多少，单靠 ping 都不会禁用处理函数很快的插件：见[洪泛](#floods)。

### 玩家 {#players}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"player_join_place"` | 否 | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | 否 | `player` |
| `"player_join"` | 否 | `player`、`message`*?、`to_player`*? |
| `"hot_restart_adopt"` | 否 | `player`、`how`、`connection`、`address`、`transferred` |
| `"player_quit"` | 否 | `player`、`message`*?、`cause`、`kicked`? |
| `"player_kick"` | 是 | `player`、`reason`*、`by_plugin`、`leave_message`*?、`cause`? |
| `"player_transfer"` | 是 | `player`、`host`*、`port`* |
| `"player_change_server"` | 是 | `player`、`server`* |
| `"player_move"` | 是 | `player`、`from`、`to`、`from_yaw`、`from_pitch`、`to_yaw`、`to_pitch` |
| `"player_move_block"` | 是 | `player`、`from`、`to`、`cause` |
| `"tab_complete"` | 否 | `player`、`command`、`suggestions`*、`from`*、`length`*、`tooltips`* |
| `"player_teleport"` | 是 | `player`、`from`、`to`*、`to_world`*、`cause`、`relatives`、`gateway`?、`yaw`*?、`pitch`*? |
| `"player_change_world"` | 否 | `player`、`from`、`to` |
| `"player_respawn"` | 否 | `player`、`world`*、`at`*、`reason`、`yaw`*、`pitch`*、`kind`、`missing`、`ends`、`asked` |
| `"player_death"` | 是 | `player`、`pos`、`drops`*、`xp`*、`source`?、`attacker`?、`direct`?、`killer`?、`weapon`?、`message`*?、`screen_message`*?、`show_messages`*?、`keep_inventory`*?、`keep_level`*?、`keep_items`*?、`respawn_xp`*?、`respawn_level`*?、`respawn_total_xp`*?、`revive`*?、`sound`*?、`sound_category`*?、`sound_volume`*?、`sound_pitch`*?、`by`?、`dealt_by`?、`gone`? |
| `"player_chat"` | 是 | `player`、`message`、`filter_mask`*?、`excluded_recipients`*?、`shown`*?、`by_plugin`? |
| `"command_preprocess"` | 是 | `player`?、`command`*、`rcon`? |
| `"block_command"` | 是 | `world`、`pos`?、`minecart`?、`name`、`command`* |
| `"unknown_command"` | 否 | `player`?、`command`、`message`*?、`rcon`?、`world`?、`pos`?、`minecart`?、`name`? |
| `"commands_sent"` | 否 | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | 是 | `player`、`pos`、`face`、`hand`、`at`、`item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | 是 | `player`、`entity`、`hand`、`drop_leads`*、`at` |
| `"player_sign_command"` | 是 | `player`、`world`、`pos`、`front`、`command`* |
| `"player_sign_change"` | 是 | `player`、`world`、`pos`、`front`、`lines`* |
| `"player_book_edit"` | 是 | `player`、`slot`、`pages`*、`title`*? |
| `"player_custom_click"` | 否 | `player`、`action`、`payload`? |
| `"player_game_mode_change"` | 是 | `player`、`old`、`new`、`cause` |
| `"player_bed_enter"` | 是 | `player`、`world`、`pos` |
| `"player_bed_leave"` | 否 | `player`、`world`、`pos` |
| `"player_attack_block"` | 是 | `player`、`world`、`pos`、`face`、`state`、`item`? |
| `"player_attack_entity"` | 是 | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | 是 | `player`、`world`、`pos`、`state` |
| `"player_spin_contact"` | 是 | `player`、`entity` |
| `"player_boxes_changed"` | 否 | `player`、`world`、`change` |
| `"player_experience_gain"` | 是 | `player`、`amount`*、`reason`、`entity`? |
| `"player_level_change"` | 否 | `player`、`old_level`、`new_level` |
| `"player_advancement_criterion"` | 是 | `player`、`advancement`、`criterion` |
| `"player_advancement_awarded"` | 否 | `player`、`advancement`、`criterion` |
| `"player_use_item"` | 是 | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | 是 | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | 是 | `player`、`hand`、`item`?、`sneaking`、`block`?、`face`?、`entity`? |
| `"player_hit_block"` | 是 | `player`、`pos`、`face`、`item`?、`instant`*、`stays`? |
| `"player_dig_abort"` | 否 | `player`, `pos`, `item`? |
| `"player_release_item"` | 否 | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | 是 | `player`、`group`、`item`?、`ticks`* |
| `"map_fill"` | 否 | `player`、`item`、`map`* |
| `"item_pick"` | 是 | `player`、`pos`?、`entity`?、`item`、`data`、`to`*、`from`* |
| `"equipment_swap"` | 是 | `player`、`item`、`slot`、`worn`? |
| `"player_step"` | 是 | `player`, `pos` |
| `"lectern_take"` | 是 | `player`、`pos`、`item` |
| `"lectern_page"` | 是 | `player`、`pos`、`item`、`from`、`to`*、`jump` |
| `"lectern_insert"` | 是 | `player`、`pos`、`item`* |
| `"book_edit"` | 是 | `player`、`slot`、`before`、`after`*、`signing` |
| `"player_game_mode"` | 是 | `player`、`from`、`to`、`cause`、`message`*? |
| `"player_jump"` | 是 | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | 是 | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | 否 | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | 是 | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | 是 | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | 是 | `player` |
| `"flower_pot"` | 是 | `player`, `pos`, `item`, `places` |
| `"move_failed"` | 否 | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | 是 | `player`, `velocity`*, `before`? |
| `"player_riptide"` | 是 | `player`, `item`, `velocity` |
| `"advancement_criterion"` | 是 | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | 否 | `player`, `advancement`, `message`*? |
| `"block_harvest"` | 是 | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | 是 | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | 是 | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | 否 | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | 否 | `player`, `uuid`, `hidden` |
| `"player_bed"` | 是 | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | 是 | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | 是 | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | 是 | `player`, `why`, `amount`* |
| `"player_lunge"` | 是 | `player`, `power`* |
| `"player_statistic"` | 是 | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | 是 | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | 是 | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | 否 | `player`, `input` |
| `"player_use_unknown"` | 否 | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | 是 | `player`, `what`, `on` |
| `"client_payload"` | 否 | `player`、`channel`、`payload` |
| `"client_channels"` | 否 | `player`、`channels`、`added` |
| `"client_options"` | 否 | `player`, `options`, `before` |
| `"player_op_change"` | 否 | `player`, `old_level`, `new_level` |
| `"player_loaded"` | 否 | `player`, `timeout` |
| `"custom_click"` | 否 | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | 否 | `player` |
| `"player_slot_change"` | 是 | `player`、`old_slot`、`new_slot` |
| `"virtual_interact"` | 否 | `player`、`object`、`action`、`hand`?、`hit`?、`secondary`? |
| `"player_respawned"` | 否 | `player` |

热重启接管过来的玩家会收到 `"hot_restart_adopt"` 而不是 `"player_join"`，两者不会同时出现。`how` 表示他们是留在游戏中、重新经过配置，还是经由转移离开后又回来。不会通知任何人他们加入了，因此没有消息。

`"player_join"`、`"player_kick"`、`"player_quit"`、`"player_transfer"`、`"player_change_server"` 和 `"hot_restart_adopt"` 的每个处理程序都有完整的单 tick 预算。耗时只计入该玩家的份额，即使玩家的份额用完也不会跳过处理程序。处理程序超过自身上限时，仍可能记为插件故障。

在 `"player_quit"` 中，仍可用 `entity_act` 和物品栏更改正在离开的玩家，更改会随玩家一起保存。在此被杀死的玩家回来时仍是死亡状态，携带的物品会掉落。传送、`entity_damage`、`entity_add_effect` 以及其他等待回调结束的 `entity_` 函数不再对其生效。

`"player_kick"` 在断开连接前为 `/kick` 选中的每位在线玩家触发一次；对于插件的 `player_kick`，则在调用结束后触发，且 `by_plugin` 为真。取消事件会让该玩家保持在线，命令结果也不会计入该玩家。修改后的 `reason` 会同时显示在断开连接界面和命令反馈中。封禁、协议错误、通过管理 API 断开连接和连接丢失都不会触发此事件。

自 1.99 起，只读字段 `cause` 的值类型为 `QuitCause`。可用 `let cause: u32? = e.get("cause")` 读取。对端关闭连接或原因未知时为 `disconnected`，踢出或封禁时为 `kicked`，超时为 `timed_out`，数据包处理失败为 `fault`，服务器因其他原因结束会话时为 `server`。只有网关放行玩家时才会得到 `transferred`。仅请求转服、取消踢出或开始重新配置都不会触发退出事件。修改或省略 `message` 不会改变 `cause`。

玩家长时间无操作时为 `idle`，同一账号再次登录时为 `replaced`。插件调用 `connection_disconnect` 视为踢出。执行 `/transfer` 或 `player_transfer` 后，由客户端自行关闭连接，因此为 `disconnected`。在较旧的服务器上，`e.get` 返回 `none`。以后的版本可能会增加新的原因，遇到未知的值请按 `server` 处理。

`"player_transfer"` 在 `/transfer` 或插件的 `player_transfer` 调用把玩家送往另一台服务器之前触发。取消它会让玩家留在这里，`/transfer` 也不会把他们计入。处理函数可以修改 `host` 和 `port`；空的主机名，或不在 1 到 65535 之间的端口，会保留原来的值。热重启自身的转移不会触发它。

`"player_change_server"` 在插件的 `player_change_server` 调用把玩家送往[群组服](../guide/network.md)中的另一台服务器之前触发。取消它会让玩家留在这里。处理函数可以修改 `server`；若该 ID 不是群组服中的另一台服务器，则保留原来的值。群组服把玩家送回入口服务器时（例如被踢出后）不会触发。它的处理函数不能调用 `player_change_server`、`player_transfer` 或 `player_kick`。

在 `net` 作用域中，`player_kick` 会将请求加入队列。回调结束且连接回到原槽位后，服务器才会触发事件。踢出事件的处理函数可以取消踢出并调用 `player_transfer` 将玩家转移到其他服务器。两种处理函数都拒绝 `player_kick`，只有转移事件的处理函数拒绝 `player_transfer`。

`"player_move"` 在每个改变玩家位置或朝向的移动数据包被服务器接受后触发，先于 `"player_move_block"`；若它被取消，`"player_move_block"` 就不会触发。`to_yaw` 和 `to_pitch` 是服务器保存的值，偏航角在 -180 到 180 之间，俯仰角在 -90 到 90 之间。骑乘或睡觉时的移动，以及服务器等待传送回应期间的移动，不会触发它。

从 API 1.96 起，在 `"player_teleport"` 中可用 `e.get<u32>("relatives")` 读取初始的 `TeleportRelative` 标志。例如，`TELEPORT_RELATIVE_X` 表示客户端会在当前 X 坐标上加上偏移量。`player_move_by` 会设置全部九个标志。末影珍珠会设置 `yaw` 和 `pitch`。下界传送门、末地折跃门和紫颂果还会设置四个速度标志。进入末地时设置的标志与之相同，但不含 `yaw`。离开末地、用 `/tp` 传送到实体以及其他插件传送都不设置标志。用 `/tp` 前往其他世界时不会设置位置标志，带 `facing` 的 `/tp` 会在移动之后再转动玩家。读写 `to` 时始终使用绝对坐标。如果所有处理函数运行完毕后 `to_world` 与请求中的目标世界不同，服务器会清除发出数据包中的三个位置标志。所有处理函数仍然看到初始标志。

`"tab_complete"` 在玩家请求命令补全建议时触发。处理函数可以添加、删除或重新排序 `suggestions`。原有的建议保留其提示文字，新加的没有。服务器随后发送前 1000 条，每条都替换命令中的同一部分。设置了 `tooltips` 的处理函数决定全部提示文字，`from` 和 `length` 可以改变建议替换命令中的哪一部分。

`"player_chat"` 在服务器完成文本过滤后、广播普通玩家聊天前触发，使用该客户端的预算。取消后不会向任何人发送。插件设置的遮蔽会应用于发送者以外的所有接收者，不受文本过滤设置影响。若插件未设置有效的遮蔽，原版遮蔽仍按原有设置生效。签名文本不会改变。`shown` 可在其旁附上其他文字，也可为每位玩家分别设置，客户端会显示这些文字来代替原文（D3009）。

可选字段 `filter_mask` 是一个复合标签，其 `type` 可为 `pass_through`、`fully_filtered` 或 `partially_filtered`。部分遮蔽的 `mask` 是一个长整型数组，按最低有效位优先标记 UTF-16 代码单元。服务器会忽略无效的遮蔽。

要对部分玩家隐藏一条消息，将 `excluded_recipients` 设为玩家句柄的列表，例如所有屏蔽了发送者的玩家。发送者也可以在其中。处理函数设置的列表会取代之前的列表，因此请先读取，再往里添加。已失效、重复或不属于玩家的句柄不起作用。

`"command_preprocess"` 在玩家的命令执行之前，在玩家所在的区域运行。它也会在全局实例中针对控制台命令运行，此时没有 `player`。它的处理函数接收 `u64`，两种情况都会收到。用这个令牌创建调用所需的上下文：有 `player` 时用 `RegionCtx { token: token }`，没有时用 `GlobalCtx { token: token }`。取消会跳过该命令。修改控制台的 `command` 需要 `console` 能力。填写时不要带玩家输入的那个 `/`。如果把 `command` 改成以 `/` 开头，只有某个插件的命令正好叫这个名称（例如 `//set`）时才会运行，否则会被跳过。

玩家点击告示牌时，所点一面上的每个 `run_command` 操作都会在执行前在玩家所在区域触发 `"player_sign_command"`。点击正面时 `front` 为真。告示牌必须允许使用管理员功能。命令以游戏管理员权限从告示牌中心执行。只有具备 `console` 权限的插件才能修改 `command`。斜杠规则与 `"command_preprocess"` 相同。取消会阻止当前行及本次点击的后续操作。如果处理函数失败、耗尽预算，或留下服务器拒绝的命令，结果也一样。后续处理函数无法撤销取消，尝试撤销会返回 `denied`。之前的行以及已应用的染色或涂蜡仍然生效。处理期间写入该玩家的物品栏会返回 `conflict`。

`"block_command"` 在命令方块或命令方块矿车运行命令之前，于全局实例中触发。`pos` 或 `minecart` 说明是哪一个。整行命令只触发一次，`execute` 所运行的部分不会再次触发。取消后命令不会运行，方块的成功次数为 0。更改 `command` 需要 `console`，与控制台自己的命令相同。方块每次运行都会触发，可能每个 tick 一次，因此处理函数应当简短。

当没有其他原因阻止玩家入睡时，会触发 `"player_bed_enter"`。取消它可让玩家保持清醒。游戏不会告诉玩家原因，因此请给其发送一条消息。`"player_game_mode_change"` 在游戏模式改变之前触发，`cause` 说明改变的来源。若处理函数想换成另一种模式，应取消事件并设置该模式。此事件的处理函数用 `player_set_game_mode` 设置的模式不会再询问任何插件。

`"player_sign_change"` 和 `"player_book_edit"` 在保存玩家所写内容之前触发。更改 `lines`、`pages` 或 `title` 可保存其他内容。你设置的文本不经过服务器的文本过滤。这两个事件和 `"player_bed_enter"` 使用客户端的预算；若处理函数因此被跳过，则什么也不会发生。`cause` 为 `client` 时的 `"player_game_mode_change"` 也是如此。

`"player_custom_click"` 让文本或对话框按钮能够调用你的插件。为其设置一个 `custom` 点击事件，ID 使用插件的命名空间。客户端可以随时发送任意 ID 和内容，因此在处理之前，请先检查该玩家是否有权这样做。

方块、物品和实体交互使用客户端预算。取消方块或实体交互会跳过原本的操作。在 `"player_interact_entity"` 处理函数中，`entity_snapshot` 可以读取被点击的实体。

从 API 1.110 起，每次 `"player_interact_entity"` 事件开始时，`drop_leads` 均为 `true`。调用 `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` 即可解开连接而不掉落拴绳。剪断同一个栅栏结上的多条拴绳仍然只会消耗剪刀 1 点耐久度。设置为 `true` 时遵循原有规则，因此在创造模式下解开自己牵着的拴绳仍不会掉落物品。这一设置不影响发射器剪断的拴绳，也不影响因距离过远而断开的拴绳。击打栅栏结属于攻击，不会触发此事件，因此拴绳仍会掉落。玩家滑翔时使用烟花火箭而松开的拴绳也是如此。

`"player_attack_block"` 是对方块的左键点击，发生在方块出现任何变化之前：在音符盒发声、红石矿石发亮或出现第一道裂纹之前。玩家每次开始挖掘一个方块时触发一次，而不是挖掘的每一刻都触发；在创造模式下，每破坏一个方块触发一次。可以用它制作标记或查看方块的工具，或阻止音符盒发声。要阻止方块被破坏，请取消 `"player_break_check"` 或使用[区域框](worlds-and-blocks.md#protect-log-and-edit-a-world)，因为被修改过的客户端可以完成一次从未开始的挖掘。在创造模式下，手持剑时也会触发，而剑在那里不会破坏任何东西。取消会结束挖掘。玩家会重新收到该方块及其内容，其他人都看不到裂纹。只要按住按键，玩家自己的客户端就会一直绘制裂纹，服务器无法阻止；当客户端认为方块已被破坏时，它会重新开始，因此事件会再次触发。旁观者，或工具无法破坏该方块的冒险模式玩家，只会发送 `"player_swing"`。

在同一世界中将玩家移到够不到方块的位置会阻止这次攻击。传送到另一个世界要等到点击处理完毕后才会生效。若要阻止这次攻击，还需取消事件。

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

客户端可以用任一只手发送 `"player_use_item"`，即使刚才与方块或实体的交互没有生效，因此不一定是对空气使用。检查 `hand`、`item` 和 `sneaking`。要替换原行为，将 `handled` 设为 true。无论是否设置 `handled`，都可以设 `cooldown_ticks`（0 到 72000），为物品的原冷却组开始冷却。冷却从使用开始时计算，并取代物品自身的冷却。取消优先，且不开始冷却。空手、旁观模式或冷却中不会触发此事件。SDK 的[物品技能](inventories.md#item-abilities)会做这些检查。

从 1.57 开始，拥有 `world_write` 权限的处理函数可在接管使用行为时通过 `after_use` 消耗一次充能。物品 ID 和 `use_cooldown` 必须保持不变，数量不得增加。空复合标签会清空手中的物品，空字节序列会撤回提议。提出修改的处理函数返回时，`handled` 必须为 true。`Observe` 看到的是服务器检查手中物品之前的提议。若使用被取消或手中物品发生变化，修改和冷却都不会生效。处理函数传送玩家时仍会消耗充能。
只设置 `handled` 时，物品会留在玩家手中。要同时消耗物品并发放奖励，请参阅[物品事务](inventories.md#spending-items-and-giving-rewards)。

服务器处理 `client_tick_end` 数据包时，会在清除玩家的移动标记之前，在玩家所在区域触发 `"player_client_tick_end"`。客户端在一个服务器刻内可以发送多个此类数据包，也可以一个都不发。如果客户端预算耗尽，处理函数可能会错过通知。要监听服务器世界阶段的结束，请使用 `"tick_end"`。

`"player_swing"` 在服务器处理前报告客户端的挥手请求，给出主手、手中物品（如果有）和服务器记录的潜行状态。自 API 1.113 起可以取消，其他玩家将看不到挥手动画。攻击强度仍会重置。如果预算用尽而跳过了处理函数，挥手动画照常显示。长矛的刺击以及使用物品或方块时的挥手不会触发此事件。`"player_slot_change"` 可以拒绝切换快捷栏槽位，服务器会重发原槽位，且不会中断正在使用的物品。槽位为 0 到 8。

`"virtual_interact"` 通知生成某个[纯数据包实体](virtual-objects.md)的插件，有玩家攻击或使用了它。`object` 是虚拟对象的句柄。攻击时没有 `hand`、`hit`（相对于实体的位置）和 `secondary`（是否潜行），而且这三个字段都只是客户端的说法，因此重要的内容都要检查。

`"player_respawn"` 在服务器发送重生数据包之前触发，也适用于末地通关字幕之后的重生。处理函数可以修改本次重生的 `world` 和 `at`，不会改变已保存的重生点。`"player_change_world"` 在玩家进入另一个世界后触发，也包括因重生进入另一个世界。

`"player_bed"` 在玩家离开床时，以及即将躺到床上时触发。床不能用时也会触发，此时 `result` 说明原因。把 `allows` 设为 true 可以让玩家照样躺下，设为 false 则让玩家保持起身状态。在下界，除非处理程序把 `explodes` 设为 false，否则床会爆炸。`message` 是告诉玩家的内容。取消后，玩家保持起身状态，既没有消息，也没有爆炸。

`"player_death"` 在玩家即将死亡时，于其所在的区域触发，此时尚未通知任何人，也尚未掉落任何东西。`source` 是伤害类型。`attacker` 是造成致命伤害的在线玩家，`killer` 是服务器记为击杀者的玩家，两者可能不同：被击退到熔岩里的玩家有击杀者，但没有攻击者。`weapon` 是击杀者当时所用武器的快照。`direct` 表示造成伤害的一方是否也亲自打出了这次伤害，因此箭矢造成的伤害为 false。这五个字段都可能不存在。

取消此事件后，玩家会以 `revive` 的生命值存活（缺少该字段时为最大生命值），死亡的其他后果都不会发生。否则，`message` 会告知所有人，并显示在死亡界面上，除非设置了 `screen_message`。`keep_inventory` 和 `keep_level` 的初始值由游戏规则 `keepInventory` 决定，它们不会改变 `drops` 和 `xp`。因此，要让玩家保留一切，请将两者都开启，清空 `drops`，并将 `xp` 设为 0。要让玩家保留部分物品，请将它们从 `drops` 移到 `keep_items`。其他人会听到 `sound`；取消事件或去掉该字段后则什么也听不到。玩家光标上或合成格中的物品不在 `drops` 里：它们会在玩家重生或离开时掉落，`"item_spill"` 会逐组询问，对您添加到 `drops` 的物品组也是如此。处理函数运行时，玩家的物品栏里已经没有会掉落的物品，您放进去的物品会在其重生时消失。由 Java 插件转换而来的插件仍能看到全部物品。只有 `api_version` 为 1.193 或更高版本的插件，或由 Java 插件转换而来的插件，才能取消它。其他插件会得到 `denied`。

它在带有消失诅咒的物品消失之后、任何东西掉落之前触发。`drops` 是即将掉落的背包和装备物品堆，按槽位顺序排列；`xp` 是即将掉落的经验。开启 `keepInventory`（或处于旁观模式）时，`drops` 为空且 `xp` 为 0。替换 `drops` 会改变落到地上的东西：空列表表示什么都不掉，墓地插件可以在保存物品后这样做。来自其他战利品表的物品不在 `drops` 中。死亡无法取消。服务器自己的死亡消息可能在此事件之前或之后发送，因此不要依赖这一顺序。

### 方块、物品和物品栏 {#blocks-items-and-inventories}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"player_break_check"` | 是 | `player`、`world`、`pos`、`state`、`op`、`origin`、`secondary`、`input_flags`? |
| `"block_break"` | 是 | `player`、`pos`、`state`、`drops`*、`xp`*、`input_flags`?、`drop_data`*?、`stays`?、`told`?、`drops_later`*?、`data`? |
| `"player_mined"` | 否 | `player`、`world`、`pos`、`state`、`op`、`origin`、`secondary`、`xp`、`instant_xp`*、`input_flags`? |
| `"block_place"` | 是 | `player`、`pos`、`state`*、`against`、`hand`、`data`*? |
| `"item_drop"` | 是 | `player`、`item`*、`uuid`?、`entity_id`?、`nbt`*?、`spawns`*? |
| `"player_drop_result"` | 否 | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | 是 | `player`、`entity`、`item`*、`remaining`、`show_pickup`* |
| `"arrow_pickup"` | 是 | `player`, `entity`, `item`* |
| `"orb_pickup"` | 是 | `player`, `entity` |
| `"block_break_check"` | 是 | `player`、`record` |
| `"block_break_committed"` | 否 | `player`、`record` |
| `"item_pickup_committed"` | 否 | `player`、`record` |
| `"world_restore_result"` | 否 | `request`、`world`、`record` |
| `"item_consumed"` | 是 | `player`、`item`*、`hand`?、`replacement`*? |
| `"inventory_click"` | 是 | `player`、`inventory`、`slot`、`button`、`action`、`carried`?、`reserved_view`?、`reserved_by`?、`loot_prepare`?、`loot_approve`*?、`menu`?、`accepts`?、`gives`?、`most`?、`clicked`?、`info`? |
| `"player_teleport_result"` | 否 | `request`、`reason`、`world`?、`position`?、`yaw`?、`pitch`? |
| `"player_profile_result"` | 否 | `request`、`cached`、`status`、`profile`? |
| `"recipe_book_place"` | 是 | `player`、`inventory`、`recipe`、`all` |
| `"virtual_menu"` | 否 | `uuid`、`view`、`key`、`phase`、`size`、`player`?、`slot`?、`button`?、`action`?、`carried`?、`inventory`? |
| `"container_open"` | 是 | `player`、`pos`?、`inventory`、`reserved_by`?、`loot_action`*?、`loot_result`?、`info`?、`title`*? |
| `"container_closing"` | 否 | `player`、`info`、`reason` |
| `"container_close"` | 否 | `player`、`inventory`、`info`?、`reason`? |
| `"craft_item"` | 是 | `player`、`recipe`、`result`*、`grid`、`width`、`batch`、`action`、`button` |
| `"player_crafted"` | 否 | `player`、`recipe`、`result`、`grid`、`width`、`batch`、`batches`、`action`、`button` |
| `"player_trade"` | 是 | `player`、`entity`、`offer`、`cost`、`second_cost`?、`result`、`batch`、`action`、`button` |
| `"player_station_take"` | 是 | `player`、`pos`?、`station`、`recipe`?、`inputs`、`result`、`batch`、`action`、`button` |
| `"item_damage"` | 是 | `player`、`item`、`slot`、`amount`*、`asked`、`entity`、`world`、`equipment`、`left`、`max`、`can_break` |
| `"mob_item_damage"` | 是 | `entity`、`world`、`equipment`、`item`、`amount`*、`asked`、`left`、`max` |
| `"item_mend"` | 是 | `player`、`item`、`slot`、`orb`?、`points`、`amount`*、`world`、`equipment`、`target`*、`worth`、`left`*? |
| `"anvil_prepare"` | 是 | `player`、`pos`?、`first`、`second`?、`name`、`result`*?、`cost`*、`materials`*、`limit`*、`uncapped`?、`uncapped_cost`? |
| `"grindstone_prepare"` | 是 | `player`、`pos`?、`first`?、`second`?、`result`*?、`xp_min`*、`xp_max`* |
| `"smithing_prepare"` | 是 | `player`、`pos`?、`recipe`?、`template`?、`base`、`addition`?、`result`*?、`template_cost`*、`addition_cost`* |
| `"jukebox_playlist_advance"` | 是 | `world`、`pos`、`playlist`、`inventory`、`slot`、`next_disc`、`current_disc`? |
| `"sulfur_cube_swallow"` | 是 | `player`、`entity`、`hand`、`old`?、`item`* |
| `"sulfur_launch"` | 否 | `entity`、`world`、`pos`、`source`、`velocity`、`motion` |
| `"enchanting_prepare"` | 是 | `player`、`pos`?、`item`、`enchantable`、`shelves`、`lapis`、`seed`、`offers`* |
| `"enchanting_apply"` | 是 | `player`、`pos`?、`button`、`item`*、`enchantments`*、`clue`?、`clue_level`?、`required_level`、`levels`*、`lapis`* |
| `"player_item_wear"` | 否 | `player`、`changes` |
| `"menu_drag"` | 是 | `player`、`menu`、`kind`、`slots`、`carried`?、`left`*? |
| `"creative_slot"` | 是 | `player`、`slot`、`item`*? |
| `"inventory_close"` | 否 | `player` |
| `"swap_hands"` | 是 | `player`、`main`*?、`off`*? |
| `"item_break"` | 否 | `player`、`item`、`slot` |
| `"menu_result"` | 否 | `player`、`info`、`slot`、`result`*?、`recipe`? |
| `"enchant_offers"` | 是 | `player`、`info`、`item`、`offers`*、`shelves`、`allowed`*? |
| `"enchant_item"` | 是 | `player`、`info`、`item`、`cost`*、`button`、`enchantments`*、`hint`?、`hint_level`? |
| `"trade_select"` | 是 | `player`、`info`、`index` |
| `"trade_result"` | 否 | `player`、`info`、`index`、`result`? |
| `"bundle_select"` | 否 | `player`、`info`、`slot`、`item`、`from`、`to` |
| `"loom_select"` | 是 | `player`、`info`、`pattern`* |
| `"stonecutter_select"` | 是 | `player`、`info`、`recipe`* |
| `"recipe_place"` | 是 | `player`、`info`、`recipe`*、`all`* |
| `"recipe_book_settings"` | 否 | `player`、`book`、`open`、`filtering` |
| `"item_spill"` | 是 | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) 硫磺怪即将吞下玩家手中的方块。取消后，两组物品均留在原处。更改拟吞下的物品需要 `world_write`，更改后玩家的物品堆保持不变。硫磺怪体内没有方块时，事件中没有 `old`。`item` 表示一个方块。若保持不变，除创造模式外会照常消耗一个。替换方块必须未绑定、符合装备槽限制、属于 `#minecraft:sulfur_cube_swallowable` 且与 `old` 类型不同。检查失败或有权取消的处理器执行失败时，两组物品都留在原处。调用期间玩家的物品栏被保留。地面拾取和发射器另行处理。

`"sulfur_launch"` (1.133) 强效硫磺的喷泉给实体增加了向上的速度。每次实际施加推力时都会通知，包括对玩家施加的推力。过滤器选择被喷起的实体。`pos` 是方块位置，`source` 是水面上方的出口。`velocity` 为增加的速度，`motion` 为施加推力后的速度，单位都是格/刻。只有下落距离改变时不会发出通知。如果插件在该刻已没有剩余时间，则跳过此次调用。

`"jukebox_playlist_advance"` (1.73) 唱片机即将与上方的容器交换唱片。取消后两个物品堆都留在原处，游标停在所选槽位。如果原本应重播旧唱片，就会继续重播。空唱片机可以在下一刻重试。物品栏是本次处理器调用期间的只读快照。具有取消权限的处理器执行失败也会阻止交换。观察者不能取消。处理器对容器或唱片机所做的更改会在交换之后生效，因此如果想自己移动唱片，请先取消，并为 `Edit.set_slot` 提供 `expect`。无法判断时请取消，而不要返回失败：不断失败的插件会被停用，之后交换会照常进行。空唱片机每秒最多询问 20 次。对于大箱子，`inventory` 和 `slot` 只包含唱片机上方的那一半。如果唱片的数据太大，放不进事件（超过 1 MiB），那么只要有可以取消的处理器在监听，唱片就会留在原处，而且不会调用该处理器。

客户端报告过移动输入时，`"player_break_check"`、`"block_break"` 和 `"player_mined"` 会带有 `input_flags`。它是客户端最后一次报告的输入，在方块破坏的那一刻读取（包括次级破坏）：前进 1，后退 2，左移 4，右移 8，跳跃 16，潜行 32，疾跑 64。未定义的高位会清零。

`"item_damage"` 在玩家的物品即将损失耐久度时触发，生物则触发 `"mob_item_damage"`。`asked` 是原始消耗量，`amount` 是附魔生效后的消耗量。创造模式、无法破坏的物品或消耗降至零时均不会触发。取消事件或将 `amount` 设为零即可避免损耗，原动作仍会执行。多重射击会为每个弹射物分别计算消耗。即使插件提高消耗，掷出的三叉戟也会保留至少一点耐久度。

发射器和弹射物自带的武器副本不会触发这些事件。在插件的实时调用期间，两个耐久度损耗事件和 `item_mend` 都不会触发。处理这三个事件时，即使拥有 `whole_world` 权限也不能加载尚未加载的区块。

`slot` 使用 `inventory_get` 的编号（0–40），光标上的物品和其他物品栏外的物品均为 -1。`equipment` 是装备槽位名。在 `item_damage` 和 `item_mend` 期间对该玩家的物品栏调用 `inventory_set` 目前会返回 `STATUS_CONFLICT`。请使用事件字段。只有在带有 `follows = "paper"` 的插件运行时，调用才会成功：物品堆会在物品磨损或修复之前到位，放进该物品自身槽位的物品堆会保持你放入时的样子。即使如此，玩家即将吃完或喝完东西时仍会返回 `STATUS_CONFLICT`。下例会为 `minecraft:custom_data` 中 `heirloom:keep` 值为整数 1 的物品堆叠保留最后一点耐久度。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` 在每次用经验修补物品时触发。采矿经验没有 `orb` 字段。取消事件会将剩余的 `points` 交给玩家。将 `target` 设为其他物品栏槽位可以修补另一件受损物品。如果槽位为空或物品完好，玩家会获得全部经验。服务器会将 `amount` 限制在目标缺失的耐久度以内。将 `left` 设为零到 `points` 之间的值可以覆盖通常的消耗量。剩余经验可以继续修补其他物品。如果插件将本次修补改为免费，或已触发第 64 次事件，修补就会结束。

`send_to` 更改修补目标后，`Mend.amount()` 仍返回原物品的修补量，直到你主动设置修补量。服务器默认对新物品使用全部 `worth`，上限为该物品缺失的耐久度。显式设置 `amount` 可使修补量超过经验能支付的数值。经验消耗向下取整，因此不足一点时免费修补。

在 `item_mend` 中，`Mend.proposal(ctx)` 调用 `event_mend_plan`，读取截至目前所有修改生效后的目标 `target`、受损伤值限制的修补量 `amount`、消耗的经验 `spent`、剩余经验 `left` 和取消状态 `cancelled`。如果 `points` 为 7 且 `worth` 为 21，修补 11 点耐久度会消耗 3 点经验，剩余 4 点。目标有效时，指定的剩余经验优先。取消修补或目标无效会保留全部经验。后续处理器仍可修改方案。

对于已完成的 `mending` 操作，`MendSettlement.read(e)` 从 `player_action` 读取 `mend_slot`、`xp_spent`、`xp_left` 和 `xp_source`。槽位为修补时的物品栏索引，物品栏外为 -1。经验来源是 `orb` 或 `mining`。剩余经验在下次修补或 `player_experience_gain` 之前记录。仅在实际恢复耐久度时发出通知。旧版主机或其他操作返回 `none`。

当堆叠中 `tinker:discount` 的值为整数 1 时，此插件会返还一半的消耗量，向下取整。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

如果有插件监听这三个事件中的某一个，该事件的完整内容（含物品堆叠和其余全部字段）不得超过 1 MiB（1,048,576 字节）。NBT 解码器的内存分配上限为 2 MiB。如果服务器无法编码或重新读取该事件，监听器不会收到任何内容，耐久度变更视为已取消。原动作仍会执行，物品保持原状，剩余经验归玩家所有。如果该事件没有监听器，游戏会按通常方式消耗耐久度或经验。

`"player_item_wear"` 告诉插件玩家的哪些物品在一个游戏刻内损失了耐久。它在玩家的下一个游戏刻触发，此时附魔和同刻修复（如经验修补）已经生效，没有净损失的槽位会被省略。`changes` 是一个列表，每个槽位对应一个复合标签：`slot`（玩家自己的菜单中为 0 到 45，光标为 46）、`item`（该物品在本刻首次耐久变化前的物品堆）、`max` 和 `left`（剩余耐久，损坏时为 0）。下面的插件在工具快要用尽时发出提醒：

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

玩家能从物品栏合成格或工作台取出产物时，`"inventory_click"` 之后会触发 `"craft_item"`。预览和无法取出物品的点击不会触发事件。按住 Shift 点击或按 Ctrl+Q 时，每批按顺序触发一次。`recipe` 是配方 ID。修改 `result` 会改变玩家收到的物品，不改变材料和剩余物品。主动丢弃时，随后还会触发 `"item_drop"`。如果取消任何一批合成或丢弃、更换菜单或写入玩家物品栏，整次点击的待处理操作都会作废。处理函数自己写入的数据仍然保留。 按住 Shift 点击时，若背包已放不下显示的物品，服务器会检查是否还能放下上次批准的替代产物。每批仍需单独批准。

统计成功合成次数时请使用 `"player_crafted"`。整个点击操作提交后（包括丢弃物品的检查），按顺序逐批通知。如果第二批被取消，第一批也不会通知。所有字段均为只读。`batch` 从 1 开始，`batches` 为本次点击的总批数。`result` 包含 `"craft_item"` 的修改，表示处理地图和修改丢弃物品前的产物，不保证物品已进入背包。

`"player_trade"` 和 `"player_station_take"` 在 `"inventory_click"` 之后触发，此时玩家即将与村民或流浪商人完成交易，或即将取出切石机、织布机或制图台的产物。每次取出触发一次，此时尚未消耗任何物品。如果 Shift 点击、Ctrl+Q 或双击会取出多次，`batch` 从 1 开始计数。物品栏已满、光标放不下产物或交易已售罄时不会触发。所有字段都不能修改。取消会让点击就此停止：之前取出的保留，服务器会重新向玩家发送菜单。如果处理函数改变了商人的交易、方块菜单中的选择，或玩家的物品栏、光标、选中的快捷栏格子、菜单、世界、游戏模式或位置，结果相同，处理函数自己所做的更改仍然保留。杀死玩家、移除商人或方块要等整次点击完成后才会生效，因此这样做的处理函数还应取消事件。丢出的产物随后还会经过 `"item_drop"`。两个事件都使用客户端的预算；若处理函数因此被跳过，则拒绝这次取出。`inventory_open_virtual` 打开的菜单不会触发这两个事件。

玩家至少能拾取一件物品时会触发 `"item_pickup"`。`item` 包含整堆物品。自 1.193 起，处理器可在此填入另一堆叠，则改为拾取那一堆叠。取消后物品仍在地上，下次还可以拾取。物品栏的修改会在转移前生效，因此即使允许拾取，实际拾取数量也可能减少或为零。如果处理器已请求移除物品实体，也应取消本次拾取。

从 API 1.108 开始，`remaining` 根据首个处理器运行前的状态，估算会留在地上的物品数量。修改物品栏可能会改变结果。实际放入物品栏的数量见 `"item_pickup_committed"`。将 `show_pickup` 设为 `false`，可对追踪该物品的所有玩家隐藏拾取动画，包括拾取者本人。每次尝试拾取时，初始值都是 `true`。通常只有整堆物品都被拾取时才会发送动画。即使隐藏动画，已拾取的物品实体仍会被移除。隐藏动画也会去掉拾取音效，因为客户端会同时播放两者。

API 1.4 新增三个带操作记录的事件：`"block_break_check"`、`"block_break_committed"` 和 `"item_pickup_committed"`。它们需要 `events` 和 `action_audit`。记录可能包含容器内容和私人物品栏数据，因此管理员如果不放心让某个插件看到这些内容，应拒绝授予它 `action_audit`。

`"player_break_check"` 通过后、模拟开始前会触发 `"block_break_check"`。它适用于直接挖掘和插件请求的挖掘。否决或检查失败都会阻止移除，否决不可撤销。若保护插件因故障被停用，服务器仍会阻止挖掘，直到你修复或移除插件并重启。请在启动时确认插件已加载。没有处理器就没有保护。

三个事件均包含 `player` 和不可修改的 NBT 复合标签 `record`。处理器可读取调用元数据、`event_flags`、`event_cancelled`、玩家名称和 UUID、配置和自身数据，也可写入日志。检查事件可取消。对于已确认的事件，`event_cancel` 返回 `denied`。只有已确认的事件才能通过 `persistence` 写入插件数据。其他调用返回 `STATUS_WRONG_PHASE`。

- 每条记录包含 `schema`（Int 1）、当前会话的 `op`（Long）、`actor`（UUID 字符串）、`name`、`world`（维度 ID）、`tick` 和 `time`（Unix 毫秒）。只有已确认的操作才带有 `sequence`，它是会话内方块移除与拾取共用的序号。跳过或过大的通知可能造成缺号。仅凭序号无法证明历史完整。
- 方块破坏记录与普通检查共用 `op`、`origin` 和 `secondary`，包含 `pos`（三个整数）、`before`（方块状态）和可选的 `before_entity`。检查先于战利品生成。`"block_break_committed"` 以 `after` 和可选的 `after_entity` 描述移除时的状态。`spills` 将容器的 `slot` 与生成物品的 `uuid` 和 `stack` 关联。`complete` 只针对生成时已追踪的容器内容，不包括方块自身的掉落物、相邻方块或之后发生的合并。
- 只有物品栏中物品数量增加时才触发 `"item_pickup_committed"`。字段包括 `uuid`、原物品堆 `stack`、实际拾取数量 `gained`、地上剩余数量 `remaining` 和变化的槽位 `slots`。每项都包含玩家菜单中的 `slot`、可选的 `before` 和 `after`。创造模式下，即使物品栏没有增加物品，掉落物也可能消失。

API 1.5 新增 `"world_restore_result"`，即 `world_restore` 调用的结果。它只在发起调用的插件的全局实例中触发，带有该调用的 `request` 编号、`world` 句柄和 NBT 复合标签 `record`。订阅它需要 `action_audit`。[恢复更改](worlds-and-blocks.md#restoring-changes)介绍了计划和记录。

若要获知传送结果，请使用 `player_teleport_request`。用返回的编号匹配 `"player_teleport_result"` 中的 `request`。出现错误或命令失败时不会传送。服务器在常规交接后每刻最多处理 16 个请求。它通过地形队列请求缺少的区块，最多重试 100 次。重定向时区块必须已经就绪。结果通过后续的全局调用送达。重载或禁用插件后，旧实例将不再收到结果。即使传送到原地，`moved` 也表示服务器已设置位置，无需等待客户端确认。等待的请求超过 16 个时，每个请求的尝试频率会低于每刻一次。地形队列已满时的尝试不计入次数，最多 1200 次。请求可能会等待数秒，因此可能会把玩家从较新的传送目的地带走。每名玩家最多有 8 个请求等待，整个服务器最多 256 个，所有插件合计。玩家死亡或正在重生时也会返回 `unavailable`。服务器停止时，等待中的请求会直接结束，不会有结果。以后的版本可能会增加原因，因此请将未知的原因视为未传送。

服务器会在稍后的全局调用中发送 `"player_profile_result"`，只有发起[档案查询](players.md#account-profiles)的插件实例能收到，即使命中缓存也是如此。将 `request` 与调用返回的正 `i64` 值对应起来。停用或重新加载插件后，该实例便不再接收结果。

要在移除前保护方块，请使用 `"player_break_check"`。它也适用于插件请求的破坏。最初的敲击可能已经触发了方块效果。处理器可以查询、记录日志或取消。后续处理器不能撤销已有的否决。

观察者只需 `events`。能否决破坏的处理器还需要 `protect_mining`。处理器出错时服务器会阻止此次破坏。如果插件因多次出错而被停用，挖掘将一直被阻止，直到管理员修复或移除插件并重启服务器。

从 API 1.47 起，不承担保护作用的插件可以使用 `required: false`，让挖掘在插件被停用后无需其处理器也能继续：

```calx
@on("player_break_check", required: false)
```

插件运行期间，某次调用失败仍会阻止那一次破坏。默认值为 `true`，保护方块的插件应保留默认值。如果插件在同一优先级有两个处理器，两者都需要 `required: false`。在早于 API 1.47 的服务端上，没有该处理器时挖掘仍会停止。不使用 SDK 属性时，请在加载期间调用 `event_set_required`。

检查时请使用玩家的 UUID 和本地规则。可以读取插件数据或配置，但不能在此调用 `permission_check`、物品栏函数或其他服务。

要请求挖掘其他方块，请在 API 1.2 清单中声明 `events` 和 `mine_as_player`。在区域实例中订阅 `"player_mined"`，在全局实例中订阅 `"player_break_result"`。

从 API 1.4 起，在每次 `player_mined` 回调中设置 `instant_xp` 可直接领取队列中的 `xp`。每个经验球的数值会先用于经验修补。其他经验球留在世界中。如果未做选择、工具已更换或队列不可用，经验球仍按正常方式掉落。修补手中同一把工具不会改变原请求的有效期。

等待生存模式下 `secondary = false` 的成功采集事件。在区域内调用 `try_break_as_player(player, world, pos, expected, origin)`，传入目标方块的确切状态和原始操作编号。只有最近一次直接采集才能授权请求，有效期最多为 200 个游戏刻。插件负责选择目标并控制节奏。服务器会在之后的游戏刻重新检查玩家、世界、区域、触及距离、方块和工具。

玩家移动后仍可使用正常触及范围。如需继续开采该范围外的一组方块，请在 API 1.6 清单中申请 `events`、`mine_as_player` 和 `mine_from_origin`。这样服务器也接受与最初方块中心的三维距离不超过 16 格的目标，距离按方块中心计算。管理员可在 `plugins/capabilities.toml` 的 `[plugins.<id>]` 下用 `mining-origin-radius`（1 到 64）为单个插件更改此距离，例如 `mining-origin-radius = 32`。此设置不会授予任何能力。其他值会记入日志，并使用 16。后续采掘不会改变中心或延长 200 刻的期限。传送会中断这一系列操作。加载状态、区域、工具和保护检查仍然有效。

在 API 1.6 中，`player_break_result` 同时包含 `reason = "denied"` 和 `check_failed = true` 时，表示必需的 `player_break_check` 或 `block_break_check` 处理程序失败或无法运行。仅主动拒绝不会添加该字段。跳过观察者也不会设置它。该字段不指明具体的预算。

请从直接挖掘事件、区域命令或为该玩家安排的任务中发送请求。如果工具损坏、起始操作过期或目标方块发生变化，调用可能立即返回 `STATUS_CONFLICT`。若目标在入队后发生变化，结果为 `stale`。服务器最多允许 256 个请求排队，每刻最多处理 16 个。

请保留返回的请求编号。只有提出请求的插件会收到结果。仅当 `reason` 为 `mined` 时才计为成功。请求触发的破坏有自己的 `op`，并沿用原来的 `origin`。开始新一轮请求时，请忽略 `secondary = true` 的事件。重新加载或禁用插件时，请清除尚未收到结果的请求编号。回调预算耗尽时可能收不到结果。没有收到结果并不代表方块还在原处。

**采矿观察（API 1.9）。** 在清单中请求 `mining_observer`。在 `require-trusted-plugins=true` 下，即使是受信任的插件，管理员也必须明确授权；否则除非 `deny` 中列出，都会授予。此权限仅允许读取。只有在拥有此权限的插件运行时，服务器才会保存历史，没有这样的插件时就会清除。在玩家所在区域调用 `player_mining_views(player, after)`，首次传零，之后传入同一会话和世界的 `next`。每页 NBT 最多返回最近 128 条记录中的 32 条。遇到空页即停止。记录缺失、失效或会话、世界变更时，请丢弃之前的判断。

每条记录表示采矿操作或附近已排队发送的显示更新，即距玩家上次挖掘位置每个轴不超过 6 格、且在其后 3 刻之内的更新。被插件转换、拦截或叠加了假方块的数据包不会被读取，而会产生一条 `invalidated` 记录。数据包无法证明玩家已收到、看见或有何意图。未知数据应保持未知。假矿石可能覆盖真实矿石。只有稀疏矿脉才有本地分组编号。请忽略全覆盖模式、分组不明确的情况以及原因不明的更正。可在全局或区域中读取 `mining_visibility_settings()` 和 `mining_visibility_stats()`。样本每 20 刻更新一次。录制或回放时无法获取统计数据。启用反矿透时，`player_mining_views` 和两个配置调用此时也返回 `not_found`，因为玩家看到了什么取决于录制不会保存的时序。更改设置需要重启。

记录的字段有 `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`，只有服务器知道的才会出现。`prior` 和 `current` 把显示内容描述为 `real`, `concealed`, `fake`或 `unknown`。`cause` 是 `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown` 之一。诱饵被撤回后，`prior` 会给出诱饵的 `state`、所属矿脉的 `group`、下方没有贵重方块时的 `underlay = "ground_only"`，以及区块进入发送队列的 `tick`。`kit.read_mining_views` 可解码一页。`type` 是 `start`, `stop`, `abort`, `mined`, `update`, `invalidated` 之一。记录还包含 `seq`、`gamemode`、`secondary`、`origin` 和 `restored`，其中 `restored` 为 1 表示原本隐藏的内容已按真实样子显示。显示内容还有 `packet`、`tick` 和 `source`（`single`、`section`、`chunk` 或 `chunk_repair`），如果记录了所在区块的数据包，还有 `chunk_packet`。假的显示内容有 `mode`（`veins` 或 `full`）和 `underlay`，后者不是 `ground_only` 时为 `mixed_or_unknown`。失效之后，`kind` 和该记录的 `cause` 都为 `invalidated`。

**严格射线配置（API 1.9）。** 获得单独的 `visibility_control` 能力（授予方式相同）后，可以在玩家区域内调用 `player_visibility_profile(player)` 和 `player_set_visibility_profile(player, revision, profile, ticks)`。使用刚读取的修订号。`strict_supported` 有效时，`strict_rays` 可禁用预测 1 到 1200 刻。下一次计算后再次读取确认。所有者可用 `ordinary` 和 0 刻清除。玩家切换世界或进入旁观模式、插件被禁用或失去该能力，以及插件重新加载时，此配置也会结束。共享诱饵编码不变。变更重叠或证据不完整时，`cause` 为未知。请勿根据时间推测操作者。

**有序批量挖掘（API 1.6）。** 声明 `events` 和 `mine_as_player`。在区域内订阅 `player_mined`。批量挖掘不会发送 `player_break_result`。玩家直接挖掘成功后，调用 `queue_breaks(ctx, player, world, origin, targets, reserve)`（来自 `calcite.kit`），或直接调用 `break_blocks_as_player`。请保存返回的票据。

提交 1 至 1024 个位置各异的 `BreakTarget`，指定位置 `pos` 和精确的运行时状态 `expected`。独立目标的 `parent` 填零，否则填写列表中此前与目标共面、共边或共顶点的方块序号，从 1 开始。若该方块挖掘失败，子方块的结果为 `blocked`。用 `reserve` 指定工具须保留的最低耐久度。零表示正常损耗。为保留最低耐久度而拒绝挖掘时，结果为 `tool_reserve`。

全服批量队列总共可容纳 4096 个目标。列表无效时会整批拒绝。有效列表也可能需要多个游戏刻才能完成，而且可能只有部分目标成功。每个目标仍要检查原有的 200 刻时限、区块加载状态、区域、触及距离、工具及保护规则。

所有插件共享队列。每位玩家最多有 2048 个目标排队。服务器按玩家轮流处理，每次一个方块，并保持各自的提交顺序。拆成多批不会增加轮次。如果队列已满，请稍候再提交更短的列表。请求被拒时返回 `budget_exceeded`，不发放票据。等待不会延长原有时限。玩家正在挖掘其他方块时，其批次也会等待；玩家亲自破坏方块后，批次即告结束。单个请求不会等待。

服务器每刻最多处理所有玩家合计 32 个破坏请求，其中单次请求最多 16 个。大型任务可拆成多批。父索引只在同一批内有效。跨批继续某个分支前，先确认父目标的结果为 `mined`。追加请求不会重置 200 刻的时限。插件自行选择包含哪些相邻方块。

从下一刻起，在区域或全局作用域内调用 `poll_breaks(ctx, ticket, offset)`，或直接读取 `break_batch_result`。`offset` 从零开始。每页的 `results` 按提交顺序包含最多 64 条已确定的结果。只有 `mined` 表示成功，但每次都要按 `results.len()` 前进，包括失败项。若页面为空，保持当前偏移量并等到下一刻。当 `complete()` 为真时停止，这表示当前页的末尾已达到提交的目标总数 `count`。票据属于当前插件实例，完成后保留 200 刻。重载或票据过期后，查询可能返回 `not_found`。不要仅因缺少结果就重试挖掘。

`"inventory_click"` 使用客户端预算。取消它后，所有物品都留在原处。客户端已经先移动了物品，因此服务器会把客户端声称改动过的每个槽位和光标物品重新发送一遍；如果点击的状态 ID 已过时，则重新发送整个菜单。其物品栏是按菜单槽位排列的只读快照，仅在该处理函数内有效。点击窗口外时 `slot` 为 -999。`carried` 是光标上的物品堆，光标上没有物品时该字段不存在。

`"recipe_book_place"` 在配方书将玩家的物品移入其打开的合成栏或熔炉之前运行，`"inventory_click"` 不会得知这次移动。取消后不会移动任何物品。即使玩家物品不足、配方书只显示缺少的部分，也会触发此事件。Shift 点击要求放入尽可能多的物品，此时 `all` 为 true。与 `"inventory_click"` 一样，`inventory` 包含所打开菜单的槽位。需要固定玩家物品的插件应同时处理这两个事件。插件的 `crafting_transfer` 移动物品之前也会触发此事件，并给出这些物品所组成的配方。

`"player_attack_entity"` 在玩家亲手攻击触及范围内的任何实体之前触发，包括其他玩家、物品展示框、盔甲架和载具。弹射物不会触发它。

`"player_block_contact"` 玩家接触到事件指南中列出的某种内置方块，例如火或蜘蛛网。后续版本可能会增加更多方块。取消只会跳过该方块对本次接触的反应。同一方块可能在下一刻再次触发此事件。 适用于火、点燃的营火、仙人掌、有内容物的炼药锅、蜘蛛网、细雪、蜂蜜块、气泡柱、甜浆果丛和凋灵玫瑰。列表只包含内置方块，不包含插件自己的方块，后续版本可能会扩充。如果预算使你的处理函数被跳过，方块仍然生效。处理函数对玩家所做的更改（例如传送）会在这一步的所有方块都生效之后进行。服务器在合并效果之前按移动顺序询问。流体接触、标签决定的摔落规则以及进度所需的进入方块判定仍然有效。客户端可能会在本地预测移动。
`"player_spin_contact"` 在旋转中的玩家即将击中其他玩家、生物或盔甲架时触发。取消会跳过这个目标，旋转仍可在同一刻击中下一个目标。允许击中则照常结束旋转并使玩家反向移动。客户端仍可能预测回弹。只要被跳过的目标仍在范围内，每一刻都会再次为它触发此事件。如果预算使你的处理函数被跳过，则目标会被跳过。用 `player_spin_attack` 开始的旋转也会触发它。旋转本身的击中不会触发 `"player_attack_entity"`，因此保护实体的插件需要同时处理这两个事件。

当玩家以任何方式进入或离开本插件在 `set_guards` 中设置了标签的区域框时，`"player_boxes_changed"` 会在移动之后触发，每刻最多一次。`calcite.world_tools` 中的 `BoxesChanged.of(e)` 可读取标签。标签相同的区域框视为同一个地方。它不能取消：若要阻止，请在区域框中拒绝 `ACT_ENTER` 或 `ACT_LEAVE`。

`"player_experience_gain"` 在玩家拾取经验球（`reason` 为 `orb`）或通过 `instant_xp` 获得采掘经验（`mining`）时触发，此时经验修补已取走其份额。可将 `amount` 改为不小于 0 的整数，例如用于经验加成的双倍值。取消后玩家得不到经验，但经验球仍会消耗。处理函数请求的更改在当前步骤之后生效。命令、进度和插件给予的经验不会触发，因此处理函数给予经验时不会再次被调用。

`"player_level_change"` 在玩家等级因任何原因改变后，于下一次插件屏障处触发。期间的多次变化合并为从 `old_level` 到 `new_level` 的一次变化，因此可能跳过若干等级。死亡失去等级时，在重生时触发。加入服务器不会触发。

只要第一个槽位中有物品，铁砧中的任一物品堆或正在输入的名称改变时，就会触发 `"anvil_prepare"`。输入名称时，每按一次键触发一次。`result` 是原版的产物，没有产物时缺失。`cost` 是所需的经验等级，`materials` 是使用第二个物品堆中的多少个，`limit` 是达到即过于昂贵的花费。处理函数可以修改这四项，也可以在原版没有产物时设置 `result`。无论玩家以何种方式取出，最后一个处理函数留下的内容就是菜单显示的内容、取出产物得到的物品和它的花费。`cost` 为 0 时免费。第一个物品堆总是全部用掉。原版没有产物时，`materials` 的初始值为整个第二个物品堆。取消后没有产物可取。

若原版限制了魔咒等级，`uncapped` 和 `uncapped_cost` 会给出解除限制后的物品及其花费。`uncapped_cost` 可能超过 32767。调用 `calcite.enchanting` 中 `AnvilWork` 的 `lift_caps` 方法可采用该物品，并将 `cost` 限制在 32767 以内。本例将花费加倍，并将可支付的上限设为 60 级。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

从 40 级起，除创造模式外，无论 `limit` 是多少，客户端都会显示“过于昂贵！”而不是花费。插件无法更改这段文字。等级足够的玩家仍然可以取出产物，因此花费达到 40 的产物只要还在菜单中，其提示末尾就会有一行灰色文字显示花费。如果不能接受这段文字，请让花费低于 40。

只要砂轮中至少有一个物品堆，其中任一物品堆改变时就会触发 `"grindstone_prepare"`。`xp_min` 和 `xp_max` 是掉落经验的最小值和最大值，取出产物时在两者之间抽取。把两者设为同一个数可得到确切的数量，设为 0 则不掉落经验。两个物品堆总是全部用掉。`calcite.enchanting` 中的 `GrindstoneWork` 读取此事件。两个输入槽仍然只接受原版允许放入的物品，即会损耗耐久度或带有魔咒的物品。

客户端会预测原版产物。在收到更改后的产物之前发出的点击无法取出物品。按住 Shift 单击时，若物品栏只能容纳堆叠中的一部分，只有插件修改了产物本身或数量时，玩家才会丢出剩余部分。只修改价格时沿用原版行为。处理函数失败时，其修改会被丢弃。若没有时间启动处理函数，菜单会等到之后的游戏刻再提供产物。重新加载或停用插件会刷新已打开的菜单。虚拟菜单不会触发这些事件。

目前只有锻造配方匹配并产生物品时才会触发 `"smithing_prepare"`。`recipe` 和 `result` 都是可选字段。可通过 `calcite.enchanting` 中的 `SmithingWork` 替换产物，也可调用 `clear_result(ctx)` 清空产物。`template_cost` 和 `addition_cost` 的取值范围都是零到对应槽内的数量。每次取出都消耗一个基础物品和指定数量的材料。存在监听器时，按住 Shift 单击只取出一次产物，下一个产物需要重新确认。客户端没有显示自定义材料消耗的标签。

铁砧、砂轮和锻造台的准备事件可能会多次包含同一份数据量较大的物品堆叠。这三个事件为副本预留了额外空间。如果事件仍然过大，服务器会跳过处理函数、记录警告并使用原版产物和花费。服务器对每种事件只记录一次此警告。

只要附魔台中有物品，物品或青金石改变时就会触发 `"enchanting_prepare"`。`offers` 包含全部三个选项。每个选项都有所需等级（`required_level`）、它给出的全部魔咒（`enchantments`），以及向玩家显示的那一个魔咒（`clue` 和 `clue_level`）。最后一个处理函数留下的内容就是附魔台显示的内容和每个按钮给出的魔咒。原版不能附魔的物品的 `enchantable` 为 false，也没有选项，但处理函数可以为它生成选项。取消后没有选项。客户端发送的是按钮编号。如果点击消息在传输途中选项发生了变化，服务器将使用该按钮对应的新选项。

提示始终是该选项会给出的魔咒。如果处理函数更改了 `enchantments` 而没有更改提示，服务器会移动提示。处理函数仍可以有意显示另一个魔咒，或把 `clue` 设为空字符串来不显示魔咒。此时客户端不会为该选项显示任何提示框。客户端也会自行检查玩家是否有 1、2 或 3 级经验以及同样数量的青金石，因此不足时无法点击选项。

玩家选择自己付得起的选项时会触发 `"enchanting_apply"`。`required_level` 表示选择该选项所需的等级。若有显示的魔咒，可读取 `clue` 和 `clue_level`。处理函数可更改物品、赋予的 `enchantments`、实际扣除的等级 `levels` 和消耗的青金石数量 `lapis`。扣费前服务器会重新检查玩家、打开的菜单和支付条件。若事件被取消或检查失败，则不会附魔。`calcite.enchanting` 中的 `TableOffers` 和 `TableEnchant` 可读取这两个事件。本例在至少有 30 个书架能影响附魔台时，为最后一个选项添加经验修补，并让该选项消耗 5 级。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

选项由一个种子生成，玩家每次附魔后种子都会改变。`player_enchantment_seed` 读取它，`player_set_enchantment_seed` 设置它，并让打开的附魔台重新生成选项。如果由 `"enchanting_apply"` 的处理函数设置，则保留该种子，不再换新的。处理函数失败时，它的修改会丢失。如果该玩家在本刻的份额不足以运行某个处理函数，则在之后的游戏刻运行它之前附魔台没有选项，点击选项也不会有任何效果。重新加载插件或服务器停用插件时，会为每个打开的附魔台重新触发。

服务器会在记录新条件之前触发 `"player_advancement_criterion"`，但插件的实时调用期间不会触发。取消事件只会跳过当前条件。玩家会保留已有进度，以后仍可达成该条件。授予整项进度时，`/advancement` 会尝试授予所有尚未达成的条件。只要成功授予一个或多个条件，该进度就计为一项。

`"player_advancement_awarded"` 在玩家满足某个条件并完成进度时触发，早于奖励发放和公告。奖励和公告可能会延迟。`advancement` 是进度的注册表 ID，`criterion` 是最后满足的条件名。撤销进度后再次完成会再次触发事件。重复授予同一条件，或在 `live_player_grant` 等插件实时调用期间完成进度，都不会触发此事件。

此事件受常规客户端时间预算限制。预算耗尽时，处理程序可能收不到通知。事件处理期间，对事件中玩家的物品栏调用 `inventory_set` 会返回 `STATUS_CONFLICT`。请将物品栏修改安排在操作完成后执行。

从 API 1.4 开始，更新按钮无需重新打开界面。使用 `events` 和 `virtual` 订阅 `"virtual_menu"`。在调用 `inventory_open_virtual` 的同一回调中调用一次 `inventory_track_virtual(inventory, key)`。将返回的 `view` 与玩家 UUID 一起保存。不同玩家可以使用相同的 `key`。

等待 `opened`。`click` 提供的快照仍为只读。在同一玩家的区域回调中，使用 `inventory_edit_virtual(player, view)` 和 `inventory_set`，凭 `world_write` 权限只修改上方的 `size` 个槽位。服务器一次性应用全部更改，保留窗口和光标上的物品堆。写入或回调失败时会丢弃这次编辑。取消 `inventory_click` 后，菜单所属插件不会收到点击通知。在通过 `inventory_set_virtual_interactive` 允许玩家移动物品的菜单中，`click` 在物品移动后触发，`closed` 也带有 `inventory`，内容是菜单槽位中的物品。同一视图一次只能有一个待处理的编辑或关闭请求。在服务器执行请求前，后续处理程序会收到 `STATUS_CONFLICT`。如果处理程序失败或编辑被丢弃，下一个处理程序可以重试。

使用 `inventory_close_virtual(player, view)` 关闭菜单。收到 `closed`、`rejected` 或重新加载时，丢弃该视图。玩家断开后可能只有 `uuid` 可用。不要跨回调保存物品栏句柄。玩家断开连接或收到 `"hot_restart_adopt"` 时，请丢弃已保存的视图 ID。视图 ID 仅在本次服务器运行期间有效。

如果 `"block_break"` 引发的进度奖励执行了服务器无法撤销的操作，例如插件命令或对其他玩家的更改，它就无法被取消：此时方块已经消失，奖励也已运行，因此 `Event.cancel` 返回 `denied`。如果破坏方块会更新某个插件用 `"block_rules"` 声明的方块，它也无法被取消，因为服务器无法在破坏之前询问该插件。它的 `drops` 和 `xp` 仍可更改，但已有一部分生成的那一类除外，例如箱子里的物品或熔炉的经验。`ctx.event_flags()` 会提前告诉处理函数。为 Paper 制作的插件还会得知不会被破坏的方块：创造模式玩家手持的物品（例如剑）无法破坏它时，事件一开始就已取消；只有游戏管理员才能破坏时，则带有 `stays`。如果其中某个插件撤回了取消，前一种方块就会真的被破坏，这时其他所有插件会照常得知。对于没有被破坏的方块，不会告知其他任何插件。

`"block_place"` 在交互和放置检查后、写入方块或消耗物品前触发。`pos` 是放置位置，`against` 是玩家点击的方块，或在水上瞄准的方块。取消后，放置操作不会改变世界或手持物品。有效的替换 `state` 会取代物品的方块状态；无效状态和对床、门等多方块放置的修改会被忽略。对于带方块实体的方块，`data` 是其方块实体将拥有的数据，由物品给出。处理函数可以更改它，方块放置后会得到更改后的数据。

`"item_drop"` 在玩家从手中、收纳袋、光标或菜单槽位丢弃物品堆之前触发，创造模式也适用。对于点击操作，只有 `"inventory_click"` 放行后才会触发。取消会保留原处的物品并重新发送菜单。创造模式下新生成的丢弃物被取消时，物品栏不会增加物品。修改 `item` 会改变落到地上的物品堆，原处仍扣除最初要丢弃的数量。死亡掉落和关闭菜单时返还的物品另行处理。如果处理程序重写了来源槽位，即使写入的物品完全相同，服务器也会拒绝本次丢弃操作。点击菜单时，检查范围包括此次点击会写回的所有玩家槽位。

对于普通容器，`"container_open"` 在战利品表生成物品后、菜单打开前触发。容器不是方块时（例如运输矿车）没有 `pos`。`inventory` 句柄仅在当前处理函数中有效，可用 `inventory_size` 和 `inventory_get` 读取。对于方块容器、末影箱和带物品栏的载具，如果玩家不是旁观者，非观察型处理函数也可以使用 `inventory_set`。后续处理函数可以看到暂存的写入，但只有菜单成功打开时才会应用这些写入。取消会阻止菜单打开并重新同步玩家的物品栏，但不会撤销战利品生成。

**预留战利品（API 1.62）。** 在 `plugin.toml` 顶层申请 `reserved_loot` 能力并列出 1 至 32 条规则。每条规则将方块实体 ID 与以 `/` 结尾的战利品表目录配对。

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

预留仅适用于符合规则且未存放物品的箱子和木桶。漏斗和漏斗矿车无法向其中放入或从中取出物品。大箱子的两半都已加载时，如果仅有一半符合规则，仍按普通共享箱子处理。如果两个插件为同类方块预留的战利品表目录有重叠，或预留容器的插件没有注册能批准打开操作的 `"container_open"` 处理函数，Calcite 会在加载时发出警告。优先级为 `Observe` 的处理函数只能观察，无法批准操作。这两种情况下，受影响的容器都无法打开。

**请保护好方块。** 预留的箱子或木桶被挖掉或炸毁时，不会掉落任何战利品，该方块的战利品表也会随之消失，所有玩家都无法再从中获取战利品。请在允许取消时取消 `"block_break"`。如需在方块被移除前阻止破坏，请申请 `protect_mining` 权限并使用 `"player_break_check"`。处理 `"explosion"` 时，在不更改 `power` 的情况下从 `blocks` 中移除该方块。

从 API 1.62 起，对于预留的方块，`"container_open"` 提供 `pos`，并在 `reserved_by` 中标明预留容器的插件 ID。所有处理函数看到的都是空的只读物品栏。只有预留容器的插件可以设置 `loot_action`。要恢复已保存的视图，请指定 `LOOT_ACTION_RESUME`（1）。要为当前玩家抽取战利品，请指定 `LOOT_ACTION_ROLL`（2）。改回 `LOOT_ACTION_NONE`（0）即可撤回请求。

只有预留容器的插件会收到第二次调用。`loot_action` 和 `loot_result` 都使用 `LootAction` 枚举。第二次调用通过 `loot_result` 告知已批准的操作。恢复视图时，只读物品栏为空。抽取战利品时，其中装有新抽取的物品。方块保留原有的战利品表。请在玩家任务中打开受跟踪的虚拟菜单。预留容器的插件不会收到自己打开的预留菜单的 `"container_open"` 事件。要确认菜单已打开，请等待 `phase` 为 `opened` 的 `"virtual_menu"` 事件。其他插件仍可通过 `"container_open"` 否决打开虚拟菜单。此次调用没有 `pos`，也无需设置 `loot_action`。

默认情况下，该插件跟踪的所有只能取出物品的虚拟菜单（`take` 非零，`put` 为零）都会执行这项检查。要将检查范围限定为传给 `inventory_track_virtual` 的特定键，请在 `plugin.toml` 顶层设置 `reserved_loot_view = 7` 或 `reserved_loot_view = [7, 9]`。可指定 1 至 32 个非负整数键。

要在同一菜单中保护存入和取出物品的操作，请在 `plugin.toml` 顶层设置 `reserved_loot_deposits = true`，并在 `reserved_loot_view` 中明确指定键。对于使用指定键的受跟踪菜单，只要 `put` 和 `take` 掩码均不为零，就会执行相同的检查。此设置默认为 `false`。此键需要 `api_version = "1.70"`。更旧的服务器仍会加载插件，但会忽略此键，不经询问就允许存入。为避免这种情况，请在 `ctx.abi_version()` 小于 `0x10046`（即 1.70）时让插件加载失败。

对于可存取物品的菜单，在仅发给所有者的 `loot_prepare` 调用中，`inventory` 是本次点击生效后上方物品槽的只读预览。如果无法保存这些物品槽，请拒绝此次点击。预览并不表示物品已转移。

从 API 1.62 起，请在这些菜单的 `"inventory_click"` 中检查 `reserved_by` 和 `reserved_view`。只有预留容器的插件可以设置 `loot_approve = true`，且两次调用都必须设置。其他检查通过后，只有该插件会收到带有 `loot_prepare = true` 的第二次调用。批准第二次调用前，先记录待处理的物品转移操作。两次调用中均可在返回前设置 `loot_approve = false` 撤回批准。收到相应的 `"virtual_menu"` 通知后，请先保存实际槽位内容，再允许下一次物品转移。如果没有收到该通知（例如玩家被传送走），下一次点击的首次 `"inventory_click"` 调用会在 `inventory` 中提供当前槽位内容。`closed` 阶段提供最终内容。

无论是打开预留容器还是点击菜单，只要有插件否决、缺少批准或任一有否决权的处理函数出错，操作就会中止。

当某个游戏刻负载较高时，Calcite 可能会延后打开已预留容器的操作、相关菜单中的点击操作，以及预留该容器的插件为玩家安排的一次性任务。每个连接的排队操作仍按原顺序执行。如果按住 Shift 点击时所依据的菜单状态已过期，Calcite 会拒绝从玩家物品栏存入物品，也会拒绝从内容已变动的菜单槽位中取出物品。

只有当 `container_open`、`inventory_click` 和 `virtual_menu` 处理函数在玩家列表中只看到操作者也能正常工作时，才在 `plugin.toml` 中设置 `inventory_events_actor_only = true`。广播时，只有监听该事件的已启用插件需要开启此选项。

关闭已打开的菜单或切换到其他菜单时，`"container_close"` 触发一次，虚拟菜单也一样。玩家断开连接时，它在 `"player_quit"` 之前触发。只读快照 `inventory` 仅包含关闭时的容器槽位，处理函数返回后即失效。该处理函数不能取消关闭操作，也不能打开虚拟菜单。打开请求遭拒或玩家关闭自己的物品栏时，不会触发此事件。

`"container_closing"` 在此之前触发，此时菜单仍然打开，槽位中和光标上的物品都还在。`menu_info` 和 `inventory_find` 给出它当时的样子，`inventory_set` 可以修改它。处理函数取走的物品不会还给玩家，玩家正在离开服务器时也一样。关闭操作不能取消，处理函数打开的菜单会在关闭之后打开。

### 实体 {#entities}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"player_natural_spawning"` | 是 | `player`、`world`、`radius`* |
| `"entity_construct"` | 是 | `entity`、`world`、`blocks`、`states` |
| `"entity_spawn"` | 是 | `entity`、`reason`、`parent`?、`orb_source`? |
| `"entity_coming"` | 是 | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | 否 | `entity`, `world` |
| `"player_shear"` | 是 | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | 是 | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | 是 | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | 是 | `player`、`world`、`pos`、`index`、`count`、`abort_group`* |
| `"entity_tame"` | 是 | `entity`、`player` |
| `"entity_breed"` | 是 | `entity`、`partner`、`player`?、`kind`、`egg` |
| `"entity_shear"` | 是 | `entity`、`player`?、`pos`?、`tool`、`equipment`? |
| `"entity_convert"` | 是 | `entity`、`kind`、`cause`、`player`? |
| `"entity_remove"` | 否 | `entity`、`reason` |
| `"entity_left"` | 否 | `entity`、`reason`、`why`?、`body`?、`world`?、`at`? |
| `"entity_damage"` | 是 | `entity`、`source`、`attacker`?、`direct`?、`amount`*、`knockback`*, `gone`?, `guards`?, `final`*?, `critical`?、`sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | 是 | `entity`、`killer`?、`weapon`?、`drops`*、`xp`*、`source`?、`attacker`?、`direct`?、`revive`*?、`sound`*?、`sound_category`*?、`sound_volume`*?、`sound_pitch`*?、`by`?、`dealt_by`?、`gone`? |
| `"entity_heal"` | 是 | `entity`、`amount`*、`reason`、`source`? |
| `"entity_land"` | 是 | `entity`、`world`、`pos`、`state`、`distance`* |
| `"mob_block_contact"` | 是 | `entity`、`world`、`pos`、`state` |
| `"entity_effect_tick"` | 是 | `entity`、`effect`、`duration`、`amplifier`、`flags`、`player`? |
| `"effect_apply"` | 是 | `entity`、`effect`、`duration`*、`amplifier`*、`cause`、`instant`、`player`?、`potion`?、`source_uuid`?、`flags`*、`current_duration`?、`current_amplifier`?、`current_flags`?、`cloud_uuid`? |
| `"player_effect_removed"` | 否 | `player`, `effect`, `active_again` |
| `"player_action"` | 否 | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | 否 | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | 否 | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | 否 | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | 否 | `entity`、`world`、`pos`、`state`、`dropped` |
| `"projectile_fired"` | 否 | `player`、`hand`、`item`、`ammo`?、`projectile`、`shot`、`index` |
| `"projectile_hit"` | 是 | `projectile`、`entity`?、`pos`?、`face`? |
| `"projectile_launch"` | 是 | `player`、`projectile`、`shooter`、`item`?、`pos`、`velocity`*、`fishing_max_distance`*? |
| `"projectile_enter_liquid"` | 否 | `projectile`、`world`、`pos`、`fluid`、`shooter`? |
| `"fishing_hook_state"` | 否 | `hook`、`world`、`before`、`after`、`player`? |
| `"fishing_hook_progress"` | 否 | `hook`、`world`、`phase`、`ticks`、`player`? |
| `"thrown_egg_hatch"` | 是 | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | 是 | `world`、`entity`、`source`、`cause`、`radius`、`wait_ticks`、`duration`、`targets`?、`more`? |
| `"projectile_prepare"` | 是 | `player`、`hand`、`item`、`ammo`?、`phase`、`power`? |
| `"explosion"` | 是 | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | 是 | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | 是 | `entity`、`target`*? |
| `"entity_combust"` | 是 | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | 是 | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | 是 | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | 是 | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | 否 | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | 是 | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | 是 | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | 是 | `entity`, `owner` |
| `"creeper_charge"` | 是 | `entity`, `bolt`? |
| `"entity_knockback"` | 是 | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | 是 | `entity`, `at` |
| `"item_merge"` | 是 | `entity`, `target` |
| `"potion_splash"` | 是 | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | 是 | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | 否 | `player`, `hand`?, `saves`* |
| `"slime_split"` | 是 | `body`, `world`, `count`* |
| `"stand_swap"` | 是 | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | 是 | `entity`, `had`, `air`* |
| `"merchant_offer"` | 是 | `entity`, `offer`* |
| `"xp_bottle"` | 否 | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | 是 | `entity`, `targets`* |
| `"entity_moved"` | 是 | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | 是 | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | 否 | `entity`, `hand`?, `saves`* |
| `"object_damage"` | 是 | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | 是 | `body`, `world`, `pieces` |
| `"armor_stand_death"` | 是 | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | 是 | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | 否 | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | 是 | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | 是 | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | 是 | `entity`、`from`、`to`*、`entry`、`kind`?、`at`*?、`search_radius`*?、`creates`*?、`creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | 否 | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | 是 | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | 是 | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | 是 | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | 是 | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | 是 | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | 是 | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | 是 | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | 是 | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | 是 | `entity`、`target`*?、`was`?、`why`? |
| `"vehicle_tick"` | 否 | `entity`, `world` |
| `"entity_track"` | 是 | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | 否 | `entity`, `world`, `changes` |

`"entity_add"`、`"entity_left"`、`"vehicle_move"` 和 `"portal_touch"` 在刻结束时触发，针对这一刻里发生的事。`"entity_left"` 的实体此时已经不在，请读取 `body`。与 `"entity_coming"` 不同，随区块加载或来自其他维度的实体也会触发 `"entity_add"`。

在下一个插件屏障处，`"entity_target"` 会比较生物在本回合首次更换目标前的目标与当前目标。两者相同则不触发事件。取消事件会恢复仍然有效的原目标，否则会清除目标。已经发起的攻击无法撤销。

事件提到造成伤害的东西时，它可能已经不在了：击中目标的雪球、碎掉的药水、已爆炸的 TNT。这时用它的句柄调用什么也找不到，请在 `gone` 中读取它原来是什么。

`"player_lunge"` 在玩家的长矛即将推动其前进时触发，在突刺本身的效果之后，在长矛损耗、玩家变得更饿或发出声音之前。没有推动任何人的突刺（例如饥饿值太低时）不会触发它，生物的突刺也不会。

`"entity_air"`、`"vehicle_move"`、`"portal_touch"` 和 `"player_exhaustion"` 可能每刻都会为每个相关实体触发。请让这些处理程序尽快完成。

`"entity_go"`、`"mob_move"`、`"vehicle_meet"` 和 `"vehicle_tick"` 可能每刻都会为每个生物或载具触发，因此只在需要时订阅。除第一个以外，它们都在刻结束时触发，`"entity_track"`、`"equipment_change"` 和 `"player_statistic"` 也是如此。取消其中一个会撤销已经发生的事，或者从下一刻起生效。

`"entity_act"` 涵盖生物、玩家和其他实体所做的、没有专门事件的事情。`act` 说明它们在做什么，其他字段的含义由它决定。本表中带 `*` 的字段可以修改。

| `act` | 发生了什么 | 字段 |
| --- | --- | --- |
| `fall_in_love` | 玩家喂了动物，它可以繁殖了。 | `other`：玩家。`amount`*：持续多少刻。 |
| `fertilize_egg` | 海龟、青蛙或嗅探兽完成交配，将会产卵。 | `other`：它的伴侣。`amount`*：给予的经验。`data`：`breeder`，喂它的玩家的 UUID。 |
| `go_home` | 海龟动身前往产卵的沙滩。 | |
| `dig` | 海龟开始挖巢。 | `at`：位置。 |
| `lay_eggs` | 海龟产卵。 | `at`：位置。`amount`*：数量。 |
| `regrow_wool` | 吃了草的绵羊重新长出羊毛。 | |
| `dye` | 玩家给绵羊或宠物的项圈染色。 | `other`：玩家。`word`*：颜色。 |
| `sit_down`、`stand_up` | 宠物、狐狸或熊猫坐下或站起。 | |
| `tell_death` | 宠物死了，即将告诉它的主人。 | `other`：主人。`data`*：`message`，告诉主人的内容。 |
| `enter_block` | 蜜蜂进入蜂巢。 | `at`：蜂巢。 |
| `change_career` | 村民获得或失去职业。 | `word`*：职业，失去时为 `minecraft:none`。 |
| `restock_trade` | 村民补充一项交易。 | `data`：交易。 |
| `get_angry` | 僵尸猪灵被激怒。 | `other`：对谁发怒。`amount`*：持续多少刻。 |
| `fall_asleep`、`wake_up` | 蝙蝠睡着或醒来。 | |
| `shiver`、`warm_up` | 炽足兽变冷或变暖。 | |
| `ready_potion`、`drink_potion` | 女巫拿出药水，或已经喝下药水。 | `data`*：药水。 |
| `throw_potion` | 女巫投掷药水。 | `other`：投向谁。`data`*：药水。 |
| `notice_stare` | 末影人检查玩家是否在盯着它。 | `other`：玩家。`amount`*：介意时为 1，否则为 0。 |
| `escape` | 末影人自行传送了。 | `at`：原来的位置。`word`：原因，为 `runaway`、`stare`、`indirect` 或 `critical_hit`。 |
| `cast_spell` | 唤魔者或幻术师施放法术。 | `word`：法术。 |
| `ignite` | 玩家点燃苦力怕。 | `other`：玩家。`amount`*：多少刻后爆炸。 |
| `puff` | 河豚膨胀或缩小。 | `amount`：膨胀程度，0 到 2。`was`：之前的程度。 |
| `choose_container` | 铜傀儡选择要前往的容器。 | `at`：容器。 |
| `judge_item` | 铜傀儡检查它的物品能否放进容器。 | `at`：容器。`data`：物品。`word`*：`yes` 或 `no`。 |
| `suspect` | 监守者对某个目标的怒气发生变化。 | `other`：对谁。`amount`*：怒气值。`was`：之前的怒气值。 |
| `appear` | 远古守卫者出现在玩家的屏幕上。 | `other`：玩家。 |
| `spring_trap` | 骷髅马陷阱被触发。 | |
| `phase` | 末影龙进入另一个阶段。 | `amount`*：阶段编号。`was`：之前的编号。 |
| `load_crossbow` | 生物或玩家给弩装填完毕。 | `word`：`mainhand` 或 `offhand`。`amount`*：设为 0 则不消耗弹药。`data`：弩。 |
| `pose` | 生物或玩家改变了姿势，不能取消。 | `word`：姿势。`amount`：它的编号。`was`：之前的编号。 |
| `stick_arrows` | 插在生物或玩家身上的箭的数量发生变化。 | `amount`*：数量。`was`：之前的数量。 |
| `damage_item` | 生物穿戴的物品受到磨损。 | `word`：槽位。`amount`*：磨损量。`data`：物品。 |
| `ride_jump` | 马或骆驼载着骑手跳跃。 | `other`：骑手。`amount`：力度。 |
| `merge_orb` | 经验球吸收另一个经验球。 | `other`：另一个经验球。 |
| `explode` | 烟花火箭爆炸。 | `at`：位置。 |
| `name` | 玩家用命名牌给实体命名。 | `other`：实体。`data`*：`name`。`amount`*：设为 0 则它仍会自然消失。 |
| `lock_age` | 玩家让幼年动物停止长大，或让它重新长大。 | `other`：动物。`amount`：1 或 0。`word`：手。`data`：物品。 |
| `change_frame` | 玩家往物品展示框里放东西、旋转它或把它取出。 | `other`：展示框。`word`：`place`、`rotate` 或 `remove`。`data`*：物品。 |
| `smash` | 玩家下落后用重锤击中实体。 | `other`：实体。`amount`*：算作猛击时为 1，否则为 0。`data`：重锤。 |
| `lower_shield` | 一次攻击使玩家的盾牌失效。 | `other`：攻击者。`amount`*：持续多少刻。 |
| `ready_arrow` | 弓或弩选用玩家携带的一支箭。 | `data`：箭。取消则换下一支。 |
| `reset_cooldown` | 玩家攻击后，攻击重新开始蓄力。 | `other`：被攻击者。`amount`：当时的蓄力程度，0 到 1。 |
| `wait_for_xp` | 玩家要等一会儿才能拾取下一个经验球。 | `amount`*：多少刻。 |
| `spectate`、`stop_spectating` | 旁观者开始或停止以实体的视角观看。 | `other`：实体。 |

`"entity_go"` 同理，针对生物如何移动。`act` 为 `find_path`（`at` 是目的地，`other` 是它追赶的目标）、`jump`，或史莱姆的 `wander`、`swim`、`chase`（`other` 是目标）和 `turn`（`amount`* 是方向，单位为度）。

其中有些事情生物会反复询问，例如凝视、法术或史莱姆的行进方式。这时答案从它们的下一刻起生效。

`"entity_coming"` 在实体进入世界时触发，此时还没有玩家看到它，可以通过句柄修改它。取消后，实体不会进入世界。这时，本来要变成另一种生物的生物保持原样，用来放置或投掷实体的物品也不会消耗。把 `spends` 设为 false，玩家就会保留投出的物品。随区块保存或生成的实体，以及来自其他维度的实体，不会触发它。插件的调用当场生成的实体会在调用结束时触发它。这时实体已在世界中，取消会把它移除。

`"mob_target"`、`"mob_pickup"`、`"entity_combust"`、`"entity_interact"`、`"creeper_charge"`、`"vehicle_damage"` 和 `"hanging_break"` 在事情发生之前触发，因此取消后一切保持原样。同样的事情可能马上再次发生：站在火中的生物每刻都会燃烧得更久，不能选定目标的生物会再次寻找目标。玩家在火中停留一秒后才会燃烧，`"entity_combust"` 从那时起才会触发。请让这些处理函数尽快结束。

`"entity_mount"` 和 `"entity_leash"` 在开始和结束时都会触发。阻止骑乘者离开时，它也不会被传送。死亡的玩家会在重生时离开。死亡的生物、坐骑已消失的骑乘者和拉得过长的拴绳总会脱离，与处理函数的结果无关。

`"entity_knockback"` 在攻击或爆炸推动生物或玩家之前触发。一次攻击可能推动两次，一次来自攻击本身，一次来自疾跑或魔咒，每次都会触发。设置 `push` 可以改变加到其运动上的量。

`"entity_damage"` 在玩家或生物即将受到伤害时触发。此时它对这次攻击没有免疫，盾牌、护甲和伤害冷却都还没有起作用。取消后就像这次攻击从未发生：没有伤害、推开、声音和冷却。`amount` 是这次攻击在盾牌和护甲减免前的伤害。`knockback` 是伤害自带的推开力度，为 0.4 或 0，不含疾跑、附魔或爆炸的额外推开。两者都须为不小于 0 的有限值。`guards` 是它的盾牌、护甲、状态效果和魔咒将从 `amount` 中减去的部分。设置 `final` 则改为正好扣除这么多。被冷却忽略的攻击不会触发，因此站在熔岩中不会每刻都触发。冷却期间更强的攻击，其 `amount` 只是超出上次攻击的部分。无论处理函数如何更改，之后的攻击都与这次攻击原本的伤害比较。插件用 `entity_damage` 造成的伤害也会触发，[live 实例](live-instance.md)造成的伤害同样会触发，但不会在该实例自己的插件中触发。`/kill` 和虚空也会触发，因此取消所有攻击的处理函数也会挡下它们。`attacker` 是造成这次攻击的实体，例如射出箭矢的射手，处理函数可以读取它。没有人射出的箭矢，`attacker` 就是它自己。没有实体造成攻击，或造成攻击的实体已不存在时，没有此字段。如果有插件声明了 `invulnerability`，由于声明稍后才决定，玩家在冷却期间受到的攻击也会触发。盔甲架、船、矿车、悬挂实体、末影水晶、物品和自定义实体不会触发。自定义实体有自己的 [`hurt` 回调](registries.md)。要改变护甲、盾牌或冷却，请声明 [`"combat"` 提供者](providers.md#combat)。

通过 `entity_damage_with` 造成的命中还包含服务器填写的插件 ID `context_owner` 和插件提供的 NBT 复合标签 `context`。所有监听器均可读取，两者都不可修改，也不会传给其他命中。

`"entity_death"` 在生物即将死亡时触发。`killer` 是最近 100 个游戏刻内伤害过它的玩家，`weapon` 是它死亡时该玩家手持的物品。`source`、`attacker` 和 `direct` 的含义与 `"player_death"` 中相同。修改 `drops` 和 `xp` 会改变掉落的内容。服务器自己的死亡消息（例如宠物主人收到的那条）可能在此事件之前或之后发送，因此不要依赖这一顺序。玩家死亡触发的是 `"player_death"`，而不是此事件。取消此事件后，生物会以 `revive` 的生命值存活，且不掉落任何东西，但击杀者已获得击杀归属，袭击者也已离开袭击。`sound` 是死亡时听到的声音，取消后什么也听不到。死亡之前，`"player_totem"` 或 `"mob_totem"` 会询问不死图腾是否救下它们。将 `saves` 设为 true，即使没有图腾也能救下它们。只有 `api_version` 为 1.193 或更高版本的插件，或由 Java 插件转换而来的插件，才能取消它。其他插件会得到 `denied`。

有两组事件会告知实体的到来与离开：

- `"entity_spawn"`：新的实体即将到来，此时还不在世界中。用它来阻止实体出现。
- `"entity_coming"`：同一时刻，但可以像使用其他实体一样使用它，还能得知是谁放置、投掷或掉落的。需要这些时使用它。
- `"entity_remove"`：实体已彻底消失。用它来清理与该实体有关的数据。
- `"entity_left"`：实体以任何方式离开了世界，包括被卸载或前往其他世界，并附带其保存的数据。如果你为每个已加载的实体保存内容，请使用它。

在自然生成之前，服务器为每名非旁观者玩家每个游戏刻最多在 `RegionCtx` 中触发一次 `"player_natural_spawning"`，且仅在有某类生物未达到数量上限时触发。请将 `radius` 设为 0 到 8 的整数（默认为 8）。如果符合条件的区块中心与至少一名参与玩家的水平距离小于 `16 * radius` 个方块，生物群就可以从该区块开始生成。取消事件或设为零只会在当前刻排除该玩家提供的范围。生物群可以跨越边界。生物数量上限、与玩家的最小距离、区块居住时间、特殊生成机制和刷怪笼均保持不变。请读取 `radius`，不要假定它是 8，因为以后的版本可能会使用其他初始值。如果处理函数失败，或因插件已用完时间而被服务器跳过，半径会保持之前的处理函数所设的值。正在断开连接的玩家不会触发该事件，并按默认半径计算。

保护规则允许改变图案后，雪傀儡、铁傀儡、铜傀儡和凋灵的构建会触发 `"entity_construct"`。用 `entity_snapshot` 读取 `entity`。`blocks` 中每个位置都对应 `states` 中同一索引处的运行时状态 ID。列表按匹配图案逐列向下排列，包括必须为空气的位置。跨区域的位置不会授予额外访问权。取消会保留方块并跳过 `"entity_spawn"`。否则，后者仍可在清除任何方块前拒绝同一实体。在事件期间，只能用 `entity_snapshot` 读取这个新实体。更改它、读取其 NBT 或在区域内查找它的调用返回 `unsupported`。由 live 实例的调用补全的结构不会触发此事件。

`"entity_spawn"` 在实体进入世界之前触发，不论由什么引起：生物、掉落物、箭、船、下落的方块或闪电。`reason` 是 [`SpawnReason`](api/types.md#spawnreason)。此时实体还不在世界中：只有此事件的处理函数能用 `entity_snapshot` 读取它，`entities_in_box` 找不到它。处理函数可以像更改其他实体一样更改它，更改会在它进入之后执行。对于下落的方块、TNT、傀儡或凋灵，`entities_in_box` 返回 `unsupported`。坐骑和骑乘者各触发一次。玩家、随已保存的区块或玩家一起回来的实体，以及穿过传送门的实体都不会触发。在 [live 实例](live-instance.md)的调用期间，以及插件调用所加载的区块，也不会触发。

自 1.114 起，可用 `let source: u32? = e.get("orb_source")` 读取可选字段 `orb_source`。其只读值 [`OrbSource`](api/types.md#orbsource) 表示新经验球来自附魔之瓶（`bottle`）、交易（`trade`）、动物繁殖（`breeding`）或钓鱼收获（`fishing`）。`reason` 保持不变。其他生成情况会省略该字段，包括召唤的经验球和来源未知的奖励。取消事件只会阻止这个经验球生成。奖励直接并入已有经验球时不会触发生成事件。以后的版本可能会增加来源，并为更多经验球设置此字段，例如死亡或挖掘方块产生的经验球。请把缺失或不认识的值视为来源未知。

取消后实体就不会出现。引起它的东西不会退还：刷怪蛋、船或箭已被消耗，亲代已完成繁殖，刷怪笼照常等待，掉落物或经验会丢失。要更改掉落，请使用 `"item_drop"` 以及 `"block_break"` 和 `"entity_death"` 的 `drops`。实体原本由之而来的东西会保留：即将转化为其他生物的生物保持原样并重新开始等待，下落的方块、TNT、傀儡或凋灵的方块留在原处。`/summon` 会失败。玩家破坏的 `unstable` TNT 无论如何都会消失，猪灵仍会掉落携带的物品，被拒绝的袭击者算作已被击败。

从 1.91 起，潜影贝复制自身时，`"entity_spawn"` 会包含 `parent`。以后的版本可能会为其他生成设置它，因此请检查实体的类型。新潜影贝的生成原因仍是 `breeding`。取消事件后，原来的潜影贝留在传送目的地。读取其数据仍需拥有它所在区域的访问权限。

`"entity_tame"`、`"entity_breed"`、`"entity_shear"` 和 `"entity_convert"`（1.184）分别在生物被驯服、繁殖、被剪刀取下东西或变成另一种生物之前询问。此时原版已作出决定，但还没有执行任何操作。所有字段都不能修改。取消后的结果如下：

- `"entity_tame"`：按失败的尝试处理。食物照样消耗，被骑的马会把玩家甩下来。
- `"entity_breed"`：没有幼崽、卵、经验或进度。动物不再处于求爱状态，可以马上再次喂食。村民的表现与没有空床时相同。
- `"entity_shear"`：生物和剪刀保持原样。发射器会像失败时一样发出咔哒声。
- `"entity_convert"`：生物保持原样。已结束的等待（例如水下的僵尸）会从头开始。被僵尸杀死的村民会死亡，闪电会伤害猪或村民。

如果处理函数移除或移动了该生物或另一方亲本，或改变了其装备，该操作同样作废。玩家喂食或修剪时，改变其手中的物品、选中的快捷栏格子、菜单、世界、游戏模式或位置也是如此，此时食物会保留。这两种情况使用客户端的预算，如果处理函数因此被跳过，则视为拒绝。幼崽或新生物随后会经过 `"entity_spawn"`。如果只取消那一个，双亲的状态仍与生下幼崽时相同。哞菇会先触发 `"entity_shear"`，再触发 `"entity_convert"`，之后才会掉落东西。插件自身的操作不会触发其中任何一个。

`"phantom_spawn"` (1.91) 会在生成失眠引来的整群幻翼之前逐只询问。`player` 指明长时间没有睡觉的玩家。整群共用同一个 `pos`。`index` 从零开始，`count` 始终为原定的群体大小。取消事件可跳过一只幻翼，同时将 `abort_group` 设为 `true` 还会跳过这一群中余下的幻翼。其他玩家的生成尝试不受影响。每只实际生成的幻翼仍会触发原因是 `natural` 的 `"entity_spawn"`。如果有 `spawning` 提供者为 `minecraft:phantom` 作答，它会自行生成整群幻翼，此时不会触发 `"phantom_spawn"`。

处理函数生成的实体也会触发此事件。任何事件的处理函数因该实体而请求的操作都会等到下一刻，每个世界每刻最多执行 256 次这样的生成，因此每次生成都再生成一些东西的处理函数不会拖住一刻。连续 16 次之后，或已有 4096 个在等待时，其余的会被跳过并记入日志。之后某一刻自行发生的事会重新计数，例如沙子下落；`"entity_remove"` 的处理函数生成的东西也一样，请自行限制。

`"entity_remove"` 在实体永久消失时触发。被杀死（包括 `/kill`）时 `reason` 为 `killed`，其他情况均为 `discarded`，例如自然消失的生物、被捡起的物品或转化为其他生物的生物。它在该刻所有生物的回合结束后触发，只有它的处理函数还能读取该实体消失时的状态。玩家、随区块或玩家一起卸载的实体，以及穿过传送门的实体都不会触发。

`"explosion"` 在爆炸破坏方块、伤害实体之前触发。从 `blocks` 中移除的方块不会被破坏；添加的会被忽略。更改 `power` 会重新计算方块，此时忽略 `blocks`。取消会阻止整个爆炸，包括声音。如果爆炸破坏的方块太多，事件超出 1 MiB 或 NBT 解码器的 2 MiB 上限，那么只要有插件监听，爆炸就不会发生。`cause` 的编号与 [`world_guards_set`](api/world.md#world_guards_set) 相同，后者无需调用插件即可让某处免受爆炸影响。

`"falling_block_land"` 在下落的方块落定时触发，或在它变成物品时触发，此时 `dropped` 为 true。`state` 是下落的方块。在处理函数中仍可读取下落方块实体。推迟到之后游戏刻的落地，以及下落时间过长的方块，不会触发它。

在下一个玩家同步点，`player_action` 按顺序报告已完成的操作，每名玩家最多64次。要阻止操作，请取消原交互。目标 ID 仅在该世界内临时有效。重载、死亡、传送、断线和执行预算限制可能导致漏报。避免重复发放奖励。用 `item_triggers.Filter.Action` 筛选操作键。每个投射物和每组钓鱼战利品分别计数。

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

通过 `block_placed` 确认成功放置的主方块。最终状态可能与物品不同。`piston_committed` 在移动开始时提供一一对应的源位置、目标位置和状态数组。使用 `block_instances.Blocks` 同步移动记录，检查目标后再确认。移除、卸载、移交或漏报时应使记录失效。同状态替换后，缓存无法证明所有权。

使用 `BlockIdentity` 在自己的自定义方块实体上保存序列号。建议关闭该类型的同步。在 `initialize` 后的另一次回调中用 `read` 确认。普通替换不会保留序列号，但备份或命令可以恢复它，因此应单独验证所有权。

为 `progression.Track` 设置固定键和递增的累计阈值以保存玩家进度。将 `read` 的版本传给 `change`。重复版本或透支会被拒绝。`unlocked` 只报告首次解锁的等级。重试时应避免重复发放外部奖励。

`"entity_heal"` 在受伤的玩家或生物即将恢复生命值时触发。`reason` 的取值：饥饿值、饱和度以及玩家喂给生物的东西（例如给铁傀儡的铁锭）为 `eating`，和平难度为 `peaceful`，生命恢复以及凋灵、悦灵、马、快乐恶魂等自行恢复的生物为 `regen`，瞬间治疗为 `magic`，其发射的凋灵之首杀死目标时为 `wither`。`amount` 须为不小于 0 的有限生命值点数，恢复后仍不会超过上限。取消只会阻止恢复：饮品或食物照样消耗，自然恢复仍会消耗饱和度或饥饿值。处理函数请求的更改会在当前步骤结束后应用。插件自己调用 `entity_heal` 以及玩家和生物满生命值时不会触发。盔甲架和由水晶治疗的末影龙也不会触发。操作 `heal` 则会为其他插件触发它，插件未给出 `reason` 时为 `plugin`。

从 1.111 开始，可用 `e.get<u32>("source")` 获取只读的 `HealSource`。当 `reason` 为 `regen` 时，可以区分生命恢复效果（`regeneration`）、生物自行恢复（`passive`）和凋灵生成（`wither_spawn`）。当原因为 `eating` 时，`food` 表示玩家自身恢复生命值，`interaction` 表示玩家喂养或修复生物。旧版宿主不提供 `source`。以后的版本可能会增加新的来源，遇到不认识的值时请以 `reason` 为准。

当摔落距离大于零时，`"entity_land"` 在方块反应前触发一次，自定义方块也一样。修改 `distance` 可调整计算摔落伤害和方块反应所用的距离。设为零时方块仍可反应。取消事件会跳过反应和伤害。着地、移动、尘土和地面振动照常发生。仅分担伤害的乘客不会再次触发事件。处理函数请求的其他更改在着地之后才生效，因此要阻止反应请取消事件。处理函数无法读取生物的 NBT：`entity_nbt_read` 会返回 `unsupported`。没有实体过滤器时，它会收到所有活体类型。只要它监听任何生物类型，生物就会留在服务器主线程上处理，因此请只列出需要的类型。只包含玩家的过滤器不会给生物带来任何开销。

原版方块即将对生物产生影响时会触发 `"mob_block_contact"`，即使生物免疫也会触发。适用范围包括火、点燃的营火、仙人掌、装有东西的炼药锅、蜘蛛网、细雪、蜂蜜块、气泡柱、甜浆果丛、凋灵玫瑰和眼眸花。后续版本可能会在列表中加入更多方块。

服务器会逐个方块触发事件。如果生物被第一株仙人掌杀死，服务器就不会为下一株仙人掌触发事件。取消只会跳过这次检查中该方块的效果。猪同时接触两处火焰时，取消其中一处，另一处仍会烧伤它。活塞可能让它在同一游戏刻再次经过该方块。

如果服务器因插件的执行预算耗尽而跳过某个处理函数，方块仍会生效，除非其他处理函数取消了该事件。流体、摔落距离重置、着地、信号和传送门仍按各自的规则处理。

`filter` 按生物筛选。只有匹配的生物类型才需要为此事件在服务器主线程上处理。只要有一个订阅未设置筛选条件，服务器就会在主线程上处理所有生物。用 `entity_snapshot` 读取生物快照。在生物的回合内，`entity_nbt_read` 返回 `unsupported`，其他更改会等到回合结束才生效。

`"projectile_hit"` 在箭、三叉戟、投掷物、火球、风弹、潜影弹、羊驼唾沫、浮漂或烟花火箭碰到实体或方块时触发，此时命中尚未产生任何效果。`entity` 是被碰到的实体，可能是玩家；对于末影龙，无论碰到哪个部位，都是末影龙本身。否则 `pos` 是被碰到的方块。取消对实体的命中后，弹射物会继续飞行，并且不会再命中该实体。取消对方块的命中后，方块保持原样：投掷物、火球、潜影弹和唾沫会消失而不产生效果，箭、三叉戟和浮漂仍会停在那里，烟花火箭则继续飞行。如果是由为 Paper 编写的插件（例如转换而来的插件）取消，则只有方块保持原样，弹射物仍会产生其通常的效果。一支箭碰到多个实体时，每个实体触发一次。停在方块上的浮漂或顶着方块的烟花火箭每刻都会触发。世界边界不会触发。处理函数对世界所做的更改在命中之后生效。为 Paper 编写的插件在此对实体和玩家所做的更改会在命中之前生效，因此被它移除的实体不会受到伤害。它对弹射物所做的更改则在命中之后生效。

`"dragon_cloud"` (1.133) 末影龙的龙息或末影龙火球即将生成效果云。取消可阻止效果云生成，若为火球，还会阻止溅射特效。之后的 `entity_spawn` 仍可拒绝生成效果云。在效果云所在区域内，用 `entity_snapshot` 读取 `entity` 的中心坐标。`cause` 为 `breath` 时，`source` 是停栖的末影龙。为 `fireball` 时，可将 `source` 与 `"projectile_hit"` 中的 `projectile` 匹配。命中已经发生，火球可能已消失。取消生成效果云不会撤销命中，也不会保留火球。

只有火球会提供 `targets`，按搜索顺序列出最多 1024 个用于确定中心的候选实体，可能为空。即使 `more` 表示列表已截断，仍以整个搜索中第一个距离小于四格的实体为中心。这些句柄不授予跨区域访问权。效果云稍后才会施加效果。

`"projectile_enter_liquid"` 在 `"projectile_hit"` 所涵盖的弹射物进入水或熔岩时触发。将 `projectile` 与 `"projectile_fired"` 中的句柄匹配，即可确定所用的物品。它在同一段移动末尾的命中之前触发，但浮漂和羊驼唾沫会先命中。漂浮的浮漂不会再次触发，只是跟随其附着对象的弹射物也不会触发。已经消失的弹射物不会触发，例如在同一刻爆炸的烟花火箭。处理函数对世界所做的更改在命中之后生效。如果该刻内插件已没有剩余时间，则会跳过此调用。

`"fishing_hook_state"` 在鱼钩状态改变前于鱼钩所在的区域触发。可将 `hook` 与 `"projectile_fired"` 中的 `projectile` 对应起来。请将 `before` 和 `after` 读取为 `FishingHookState`。飞行中（`flying`）的鱼钩钩住实体时会变成 `hooked`，到达水面时会变成 `bobbing`。脱离实体后，鱼钩恢复飞行状态。只有钓鱼的玩家仍在同一世界时才提供 `player`。抛竿、收竿和持续漂浮都不会触发通知。所有字段均为只读，且无法取消状态变化。如果该刻内插件已没有剩余时间，则会跳过此调用，之后也不会再次通知这次变化。

`"fishing_hook_progress"` 报告 `hook` 在水中浮动时发生的变化。将 `phase` 读作 `FishingHookProgress`。`lured` 表示鱼开始靠近，`bite` 表示鱼已咬钩，可以收竿，`missed` 表示鱼已脱钩。`ticks` 是新计时器的值，`lured` 时为 20 至 80，`bite` 时为 20 至 40，`missed` 时为零。降雨和上方的遮挡会影响鱼靠近的速度。鱼钩离开水时计时暂停。每次变化都会向鱼钩所在区域发送一条只读通知，只有钓鱼的玩家仍在该世界时才包含 `player`。收竿或移除鱼钩不会触发 `missed`。以后的版本可能会增加新的阶段，请忽略不认识的值。

投出的鸡蛋命中后会触发一次 `"thrown_egg_hatch"`（API 1.127），包括发射器射出的鸡蛋和随机数量为零的情况。如果命中被取消或方块吸收了鸡蛋，则不会触发。海龟蛋、嗅探兽蛋等以方块形式孵化的蛋不在此列。对 `projectile` 调用 `entity_snapshot` 可读取鸡蛋命中时的状态。`shooter` 可能不存在。`rolled` 是鸡蛋随机得到的鸡的数量，范围为 0 到 4。拥有 `world_write` 时，即使随机数量为零，也可以将 `count` 设为 0 到 4，并将 `kind` 设为可在此处召唤的生物类型。有年龄的生物类型会以幼年形态出生。取消会阻止全部孵化。每个生物仍需足够空间，并会触发 `reason` 为 `SPAWN_REASON_OTHER` 的 `"entity_spawn"`。

取消 `"projectile_prepare"` 可在消耗弹药或耐久度之前阻止整轮齐射。服务器跳过已订阅的检查时也会拒绝本次使用。弩取用弹药前的 `phase` 为 `load`，发射前为 `launch`。其他投射物只使用 `launch`。取消 `launch` 会保留弩的装填状态。只有弓会提供 `power`，表示 0.1 到 1 之间的拉弓力度。末影之眼在搜索要塞前询问，即使最后没有找到要塞也会触发。收竿和使用激流不会触发此事件。

`"projectile_fired"` 在生成时的附魔效果生效前，逐一报告世界接纳的投射物。可在 `"projectile_hit"` 中匹配 `projectile`。这两个事件只针对玩家的使用操作，也涵盖掷出的三叉戟、手动使用的烟花火箭和末影之眼。

同一轮齐射的所有投射物共享一个正整数编号 `shot`，只在玩家当前连接内有效。`index` 从 0 开始，单发时也为 0。被取消或拒绝的投射物会导致跳号。玩家的预算用尽或事件过大时，服务器可能跳过通知。请勿据此统计弹药。

这两个事件都提供所用的手 `hand` 和使用前手中的完整物品堆叠 `item`，包含自定义数据和弩中所有已装填的投射物。投掷时，后者就是手中的物品。可选的 `ammo` 在取用前表示选中的弹药堆叠，在用弩发射前表示第一枚已装填的投射物，在发射后表示实际射出的箭或烟花火箭。用 `Filter.Weapon` 匹配手中的物品，用 `Filter.Stack` 匹配单独的弹药。在这两个回调中，对该玩家调用 `inventory_set` 都会返回 `STATUS_CONFLICT`。两个处理器调用的服务和自定义事件也受此限制。

`"projectile_launch"` 在玩家射箭、用弩发射烟花火箭、投掷药水、末影珍珠、雪球、冰球、鸡蛋、附魔之瓶或风弹，或抛出浮漂之前触发。每一发都可以单独取消。取消后，投射物不会生成，生成时的附魔效果也不会生效。物品仍算作已使用，物品消耗和武器磨损照常计算。使用弓或弩时，`"entity_shoot"` 会先触发。取消它后，投射物不会飞出，武器也不会磨损，随后也不会触发 `"projectile_launch"` 和 `"projectile_fired"`。

抛竿时，`fishing_max_distance` 表示鱼钩最远可以离持有者多少格，初始值为 32。处理器只能在抛竿时修改它，取值须大于 0 且不超过 512，不能清空。距离正好达到上限时，鱼钩仍与鱼线相连。下一游戏刻或收竿时会再次检查距离。客户端只显示距玩家约 64 格以内的鱼钩，鱼钩所在区块卸载后鱼线即断开。若要使用更长的鱼线，请保持该区块加载。

`shooter` 是玩家的实体句柄。实体进入世界之前，`projectile` 句柄没有快照。浮漂没有 `item` 字段。可以修改 `velocity`，单位为格每刻，每个分量在 -10 到 10 之间；从 API 1.78 起也可以修改 `fishing_max_distance`。投掷三叉戟或末影之眼、生物发射投射物、发射器发射、手持使用烟花火箭，以及召唤、转移或加载实体都不会触发此事件。

此事件受常规客户端时间预算限制。如果预算耗尽，导致能取消发射的处理程序被跳过，服务器可能会阻止发射。此时物品仍算作已使用。事件处理期间，对事件中玩家的物品栏调用 `inventory_set` 会返回 `STATUS_CONFLICT`。请将物品栏修改安排在操作完成后执行。

`"portal_use"` 在玩家或其他实体即将穿过下界传送门、末地传送门或末地折跃门，或玩家以旁观者身份点击它们时触发一次。此时出口尚未建造，因此取消后不会留下新的传送门、末地平台或折跃门出口。走进传送门而被取消的玩家须先离开传送门并等待 10 刻，才能再次尝试。其他实体须离开传送门 300 刻，船、矿车和玩家骑乘的生物为 10 刻，弹射物为 2 刻。骑乘在实体上的一切会随之传送，不会单独触发事件，玩家也不例外。要把玩家送往别处，请取消事件并调用 `player_teleport`，这会结束本次传送。对于其他实体，请取消事件并调用 `entity_teleport`。需要确切出口时，请使用原因为 `portal` 的 `"player_teleport"`。终末之诗和被游戏规则 `allow_entering_nether_using_portals` 阻止的传送不会触发。

玩家或其他实体通过下界传送门时，以及玩家通过末地传送门时，处理器还可以更改 `to` 和 `at`。下界传送门会在那里寻找出口，末地传送门则把玩家送到该确切位置。其他情况下，更改会返回 `denied`。非玩家实体不能在所在的世界内被带往别处，会留在原地。

自 API 1.115 起，`entry`（`BlockPos`）是在 `from` 中触发传送的传送门方块。对旁观者来说，这是他们点击的方块。

自 API 1.125 起，经过末地折跃门的行程多了三个字段。`gateway_exact` 表示折跃门是否直接通往已保存的出口方块，`gateway_link` 就是该方块（如有）。`gateway_exact` 为 false 时，落点可能在其附近。拥有 `world_write` 时，可以把 `gateway_destination` 设为同一世界中本次行程终点的精确坐标。服务器随后会跳过出口的搜索和建造，并保留原有链接。该位置必须与行程在同一区域，否则调用返回 `out_of_region`；所在区块还必须连同实体一起加载，否则返回 `not_found`。要去更远的地方，请取消行程并调用 `player_teleport` 或 `entity_teleport`。清除此字段即可使用常规落点。取消仍然优先，玩家随后照常触发 `player_teleport`。

自 API 1.164 起，实体穿过下界传送门、末地传送门或末地折跃门时，`"portal_exit"` 对发起传送的实体触发一次。此时 `"portal_use"` 已结束，`"player_teleport"` 的修改已处理，服务器已确定落点和速度，尚未应用它们。传送仍可能失败。乘客、跟随者和正在旁观该实体的玩家不会单独触发此事件。命令传送和末影珍珠所有者随后发生的传送也不会触发它。

`entity` 是 `from` 世界中要传送的实体，过滤器筛选该实体。除玩家外，请用 `entity_snapshot` 读取。此时无法读取它的 NBT；前往其他世界时，其余调用会返回 `stale_handle`。要读取或修改实体本身，请使用 `portal_use`。骑乘它的实体此时仍在 `from` 中。`portal` 保留最初的传送途径（`nether`、`end` 或 `gateway`）。`to` 和 `destination` 给出最终世界和落点坐标。`before` 是计算所用的运动向量。服务器使用最后获知的玩家移动量，载具也可能使用驾驶者的移动量。该值可能与存储的速度不同。`proposed` 是正常转向或重置后的绝对速度，可能超出 `velocity` 允许的范围。

拥有 `world_write` 时，可以设置本次传送的 `velocity`，单位为格每刻。每个分量都必须是 -10 到 10 之间的有限数，含两端。此字段起初不存在。即使设为 `proposed`，也会使用绝对速度。清除此字段后，服务器和客户端会沿用原有的运动规则，包括相对标志。此事件无法取消。要在建造出口前阻止传送，请取消 `portal_use`。速度只在传送瞬间生效。必须静止的实体仍会保持静止，之后的物理模拟可能改变速度。

命中、伤害、恢复和实体传送的事件在服务器线程上逐个触发。同一区域内按实体的刻顺序触发。不要依赖区域之间的顺序。

`"entity_damage"` 和 `"entity_heal"` 的处理函数在刻的中途运行，因此缓慢的处理函数会让刻变长。在生物的回合中，处理函数读到的玩家是本刻开始时的状态，但玩家的物品栏和 NBT 以及同一世界的其他实体是当前状态。此时的 NBT 不包含玩家的坐骑和末影珍珠。能读取 NBT 的生物只有该生物自己。处理函数的更改在回合结束后应用。在此之前，其他处理函数能在玩家的物品栏中看到更改，但在 NBT 中看不到。处理函数给予受击玩家的物品，在这次攻击的后续处理中就会生效，因此放到手中的图腾能救下该玩家。

生效中的状态效果即将对玩家、生物或盔甲架起作用时，会触发 `"entity_effect_tick"`，即使这次作用不会改变任何东西，例如满血时的治疗。`regeneration`、`poison` 和 `wither` 按各自的间隔起作用。`hunger`、`absorption`、`bad_omen` 和 `freezing` 每刻都起作用，`raid_omen` 只在剩余 1 刻时起作用一次。`instant_health`、`instant_damage` 和 `saturation` 在生效期间每刻都起作用。其他效果从不触发此事件，药水立即生效的那一次也不会触发。取消事件可阻止这次作用。计时照常进行，效果仍可到期，之前被覆盖的较弱效果也可恢复。阻止作用后，`absorption` 在额外的心耗尽后仍会保留，`bad_omen` 不会变为 `raid_omen`，`raid_omen` 结束时也不会引发袭击。`duration` 是本次作用前的剩余刻数，-1 表示无限。仅当目标是玩家时才有 `player`。处理函数请求的其他更改在作用之后才生效。在生物的回合中，处理函数读取到的玩家是刻开始时的状态。处理函数无法读取盔甲架的 NBT：`entity_nbt_read` 会返回 `unsupported`。请让处理函数尽快返回。没有实体过滤器时，它会收到所有活体类型。只要它监听任何生物类型，生物就会留在服务器主线程上处理，因此请只列出需要的类型。只包含玩家的过滤器不会给生物带来任何开销。

消耗物品、喷溅药水命中、区域效果云（包括滞留药水形成的云）施加效果或药箭射中玩家或生物时，`"effect_apply"` 对每个目标的每种效果触发一次。`cause` 为 `drink`、`consume`、`splash`、`cloud` 或 `arrow`。`minecraft:swiftness`、`minecraft:long_swiftness` 和 `minecraft:strong_swiftness` 都会提供速度效果，可以通过 `potion` 区分。仅含自定义效果的药水可能没有基础药水。对于 `cloud` 类型的效果，`cloud_uuid` 标识效果云，`source_uuid` 标识已知的所有者。若每朵云只应提供一次加成，请将云、目标和效果一起记录。不同的云可能属于同一位玩家。

`"player_effect_removed"` 在玩家的效果结束时触发：最后一层到期、被命令清除或被物品移除。它在下一次插件屏障处按数据包顺序送达，不能取消。隐藏效果接替当前效果、死亡时静默重置和断开连接都不会触发通知。停止计时器前请检查 `active_again`。

`"player_effect_end"` 通知同样的事，并给出效果的剩余时间和消失原因，也包括随玩家死亡而消失的效果。

要让玩家免受信标、命令或生物的效果影响，请使用 `"player_effect_give"`。信标和潮涌核心会反复给予范围内的所有人效果，海龟壳则每刻给予一次，因此处理程序应尽量简短。`"player_effect_expire"` 可以保留已到时间的效果。对于生物和盔甲架，`"mob_effect_give"` 在命令给予效果之前触发，`"mob_effect_end"` 在效果到时间或被命令移除之前，以及它们带着效果死亡时触发。

收到 `"player_equipment_changed"` 时，根据 `after` 重新计算加成，`initial` 为真时也一样。省略的槽位为空。如果 `unavailable` 为真，请丢弃缓存的加成并等待全新快照。获得 `world_write` 授权后，在同一回调中调用 `ctx.player_equipment_effects(player, revision, rows)`。如果 `head` 中的头盔符合条件，将 `{"minecraft:night_vision":0}` 编码为 NBT 复合标签。一次发送完整的效果集合，最多八个受支持的效果。发送空复合标签可清除加成。同类普通效果优先。

`calcite.item_stats` 可为每项数值汇总最多 64 个来源的加成。每个槽位和套装加成应使用独立的键。插件负责应用结果，不会创建新的原版属性。对于其他操作，`calcite.item_triggers.first_trigger` 返回单个事件中首条匹配规则的索引。它不会执行操作或合并多个事件。

用 `calcite.equipment.set_count` 统计不同槽位中的套装件数，通过 `Bonuses.offer` 合并效果，再调用一次 `apply`。跳过回调后可能再次收到初始快照，此时只重建状态，不发放奖励。这里使用玩家和装备数据，其他生物的查询需另行调度。在玩家所属区域为每名玩家保留一份 `calcite.item_cooldowns.Cooldowns`，可容纳 64 个正在恢复充能的组。退出或时钟重置时丢弃该表。

`drink` 表示效果来自 `minecraft:potion_contents`。`consume` 表示效果来自 `minecraft:consumable.on_consume_effects` 中的 `minecraft:apply_effects`，仅在该组通过概率判定后触发。一个物品可同时触发两者。取消一个效果不会影响同组的其他效果。图腾效果单独处理。`consume` 也适用于迷之炖菜和不祥之瓶。取消某个效果仍会消耗物品。

`flags` 的标志位与 `entity_add_effect` 相同：环境效果为 1，粒子为 2，图标为 4。瞬间效果的标志位不能修改。

延长持续时间前，可读取 `current_duration`、`current_amplifier` 和 `current_flags`。这三个只读字段描述当前生效的同类效果，不含隐藏层。目标没有该效果时三个字段均省略。持续时间 -1 表示无限。同一支药箭施加的各项效果都读取命中时的初始状态。

`duration` 表示游戏缩放后的正整数游戏刻数，`-1` 表示无限。`instant` 为真时只能修改 `amplifier`。取消仅跳过本次效果，药瓶、效果云和其他目标仍按原有规则处理。若要阻止饮用，须先取消 `"item_consumed"`。原有效果合并和免疫规则仍然适用。取消药水效果不会改变箭造成的伤害和击退。命令和光灵箭不会触发此事件。

### 世界 {#world}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"chunk_load"` | 否 | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | 否 | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | 否 | `request`、`world`、`chunks` |
| `"structure_placed"` | 否 | `world`、`structure`、`pos`、`min`、`max`、`piece_count` |
| `"brew_start"` | 否 | `world`、`pos`、`ingredient`、`bottles`、`recipes`、`ticks`* |
| `"brew"` | 是 | `world`、`pos`、`ingredient`、`bottles`、`recipes`、`results`*、`ticks`、`fuel` |
| `"item_move"` | 是 | `world`、`from`、`to`、`item`*、`pushes` |
| `"hopper_transfer"` | 否 | `world`、`pos`、`from`、`to`、`pushes`、`blocked`* |
| `"hopper_search"` | 否 | `world`、`pos`、`pushes`、`search`、`found`* |
| `"hopper_pickup"` | 是 | `world`、`pos`、`minecart`?、`entity`、`item` |
| `"furnace_burn"` | 是 | `world`、`pos`、`item`、`burn_time`*、`consume`* |
| `"furnace_start"` | 否 | `world`、`pos`、`item`、`recipe`、`ticks`* |
| `"furnace_smelt"` | 是 | `world`、`pos`、`item`、`result`*、`recipe` |
| `"furnace_extract"` | 否 | `player`、`world`、`pos`、`recipe`、`item`、`amount`、`xp`* |
| `"brew_fuel"` | 是 | `world`、`pos`、`item`、`power`*、`consume`* |
| `"brew_mix"` | 否 | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | 是 | `world`、`pos`、`item`、`player`?、`levels`* |
| `"block_form"` | 是 | `world`、`pos`、`state`、`result`* |
| `"block_physics"` | 是 | `world`、`pos`、`state`、`source` |
| `"block_ignite"` | 是 | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | 是 | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | 是 | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | 是 | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | 是 | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | 是 | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | 是 | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | 是 | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | 是 | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | 是 | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | 是 | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | 是 | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | 是 | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | 是 | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | 否 | `world`、`pos`、`old_power`、`new_power`* |
| `"redstone_switch"` | 否 | `world`、`pos`、`old_power`、`new_power`* |
| `"piston_move"` | 是 | `world`、`pos`、`extending`、`blocks`、`destroyed`、`affected` |
| `"weather_change"` | 是 | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | 否 | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | 是 | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | 是 | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | 是 | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | 是 | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | 是 | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | 是 | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | 否 | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | 否 | `world`, `name`, `plugin` |
| `"world_unload"` | 否 | `world`, `name`, `plugin` |
| `"terrain_wanted"` | 否 | `plugin` |
| `"chunk_entities"` | 否 | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | 是 | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | 否 | `map` |
| `"map_wanted"` | 否 | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | 是 | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | 是 | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | 是 | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | 是 | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | 是 | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | 是 | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | 是 | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | 是 | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | 是 | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | 是 | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | 否 | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | 否 | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | 是 | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | 否 | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | 是 | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | 否 | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | 否 | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | 否 | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | 是 | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | 是 | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | 是 | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | 是 | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | 否 | `world`、`what`、`cause`、`before`、`after` |
| `"game_rule_change"` | 否 | `rule`、`cause`、`before`、`after`、`world`? |

只有调用 [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) 的插件实例会在之后的全局调用中收到 `"terrain_result"`。使用 `calcite.terrain` 中的 `TerrainResult.read(e)` 读取结果，用 `request` 匹配保存的编号。`world` 句柄可能已经失效。`chunks` 中的每条 `TerrainReport` 都包含 `x`、`z`、检查时的服务器游戏刻 `tick` 和 `status`。各行按请求顺序排列，保留重复项。`tick` 与 `ctx.server_tick()` 是同一时间。

`ready`（`TerrainStatus.Ready`）表示地形在检查时可用，`expired`（`TerrainStatus.Expired`）表示等待超时，`closed`（`TerrainStatus.Closed`）表示世界已关闭。即使每行都是 `ready`，各区块也可能在不同的时刻就绪。使用前请再次检查。收到报告不会让区块保持加载，也不保证区块归当前区域所有或实体已经就绪。以后的版本可能增加新的状态，读取时为 `TerrainStatus.Other`。

`"structure_placed"` 在 `pos` 所属的区域触发一次，时机是 `/place structure` 完成所有区块的放置之后。使用 `calcite.structure_starts.StructurePlacement` 的 `StructurePlacement.read(e)` 读取结果。从 `min` 到 `max` 的范围包含边界，覆盖放置后的所有部件。范围内可能有空隙，部件外改动的方块也可能落在范围外。失败或未完成的放置、其他命令以及自然生成都不会触发此事件。该命令不会保存结构起点。

`"brew_start"` 在酿造台消耗燃料开始新一批酿造时触发一次。`ticks` 的初始值考虑了燃料速度。设置 1 到 32767 的整数可同时更新酿造时间和进度条。载入已保存的进度后会继续酿造，无需重新开始。在 `"brew"` 触发前，酿造台会再次检查配方。

`"brew"` 在酿造即将完成时，在酿造台所在区域触发一次。通过同一个槽位查询 `bottles`、`recipes` 和 `results`。一次调用应设置整个 `results` 复合标签。不能向空槽或没有酿造结果的瓶子添加输出。修改被拒绝后，最近一次有效的结果保持不变。

取消时会保留所有瓶子和原料，不产生剩余物品。开始酿造时消耗的燃料不会退还。只有瓶子或原料改变、配方或酿造台重新加载，或最后一个监听器被移除后，酿造台才会恢复酿造和补充燃料。仅更换燃料不会重新开始。

对于已启用的原生或 Wasm 插件 `kettle`，请在服务器启动前将以下文件放在 `plugins/kettle/data/kettle/recipe/infusion.json`。该配方使用任意一瓶 `minecraft:potion` 和一个紫水晶碎片。如果槽位 0 的瓶子符合配方，`recipes["0"]` 的值就是 `kettle:infusion`。

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

修改文件后运行 `/reload`。重载成功后，正在酿造的批次保留剩余时间，并在完成时检查当前配方。暂停的酿造台如果仍有燃料且原料仍符合配方，就可以开始新一批酿造。重载不会改写已完成的药水。

`"block_form"` 在方块即将自行形成时，于该方块所在的区域内使用 tick 预算运行：由熔岩形成的圆石、黑曜石、玄武岩和石头，因寒冷形成的脆冰、冰和雪层，以及由粉末凝固成的混凝土。将 `result` 设为另一个方块状态的 ID，即可改变形成的方块，例如让刷石机产出矿石。可以设为任何状态，但液体的状态，以及混凝土粉末凝固时另一种混凝土粉末的状态除外，这些值会以 `bad_argument` 失败。取消后方块保持原样，也没有嘶嘶声，下次方块更新时服务器可能再次询问。受保护区域的拒绝优先判定，不会触发事件。玩家、生物、命令或插件放置的方块不会触发此事件，因此冰霜行者、雪傀儡以及直接放入水中的粉末也不会触发。服务器在加载区块时补完的方块同样不会触发。对于被活塞推动的粉末，服务器会在放下它之前询问，因此 `block_get` 在该位置得到的仍是移动中的活塞。

`"block_physics"` 在响应方方块所在的区域内使用 tick 预算，先于其邻居变化处理器运行。即使通知经过转发，`source` 仍是发出通知的位置。取消只会跳过这次响应，不会撤销来源方块的变化，也不会阻止单独的形状更新。

`"block_ignite"`、`"block_burn"`、`"block_spread"`、`"block_formed"`、`"block_fade"`、`"block_grow"` 和 `"fluid_flow"` 在方块自行变化之前触发，在该方块所在的区域内使用 tick 预算。取消后方块保持原样，也不会掉落物品。修改 `state` 会使其变为该状态。`cause` 的编号与 [`world_guards_set`](api/world.md#world_guards_set) 相同。蔓延的火会先触发 `"block_ignite"`，再触发 `"block_spread"`。插件或命令造成的变化不会触发这些事件，由相邻变化引起的后续变化也不会。只要有插件监听其中任何一个，随机刻就在单个线程上运行。

`"structure_grow"`、`"portal_create"` 和 `"sponge_absorb"` 在方块所在区域内使用刻预算运行，此时 `states` 中的方块都尚未变化。处理函数可以去掉方块、更改其状态或添加更多方块，最终变化的是剩下的部分。`"block_dispense"`、`"cauldron_change"`、`"tnt_prime"` 和 `"sign_change"` 也在该处运行，时间在方块或物品变化之前。只要有插件监听前三个事件之一，随机刻就在单个线程上运行。

取消 `"tnt_prime"` 会保留方块，因此受保护区域内的 TNT 不会被旁边的火或爆炸摧毁。火会再次尝试，每次都会再次触发该事件。玩家破坏的 TNT 仍会消失。在这种情况下，取消只会阻止它被点燃。

`"redstone_change"` 使用红石粉所在区域的刻预算，在任一求值器写入新的信号强度之前触发。修改后的 `new_power` 会限制在 0 到 15，并影响下游红石粉。红石切换的其他一切都会在改变之前，在该方块所在区域触发 `"redstone_switch"`。只有开和关的方块，除非 `new_power` 仍是原定的值，否则保持不变；压力板、标靶、阳光探测器和幽匿感测体采用设置的值。陷阱箱仍给出打开它的人数。发射器、投掷器、漏斗、活塞、合成器和唱片机不会触发此事件。

拥有 `whole_world` 的插件在这两个事件中都能访问所有世界的方块和实体，以及玩家的 NBT 和物品栏。如果实体不是通过压力板或绊线，而是以其他方式引发事件，例如箭射中木质按钮或绵羊吃草，则可能只能读取玩家这一种实体。此时 `entities_in_box` 返回 `wrong_phase`，按句柄读取实体返回 `stale_handle`，玩家的 NBT 也不包含其坐骑和末影珍珠。

`"weather_change"` 在天气周期、命令、插件世界设置或睡眠改变降雨或雷暴之前触发，使用全局实例和服务器的刻预算。取消会保留原有标志；自然天气周期仍会推进计时器并消耗相同的随机数。可以修改 `raining` 和 `thundering`。仅修改计时器不会触发该事件。

`"rule_change"` 和 `"time_skip"` 在规则或时钟变化之前触发，使用全局实例和服务器的刻预算。插件自己所做的更改在该刻结束后触发。`"game_event"` 和 `"fluid_change"` 在方块所在区域内使用刻预算运行。几乎每一次脚步和每一次方块变化都会触发 `"game_event"`，因此请先检查 `event`。`"chunk_view"` 在刻末为该刻中区块有变化的每位玩家触发。`"chunk_entities"` 在区块已保存的实体进入世界后触发，并在它们被保存并离开世界之前再次触发。

`"raid_change"`、`"border_change"`、`"structure_locate"` 和 `"difficulty_change"` 使用全局实例和服务器的刻预算运行。袭击只能在 `trigger` 时阻止，边界只能在 `size` 和 `center` 时阻止。插件自己更改边界或难度时，事件在调用结束后触发，因此紧接着读取的边界仍是它设置的值。`"structure_locate"` 针对命令、海豚和末影之眼，插件自己的寻找不会触发。寻找会让服务器停下等待，而 `found` 可以不经寻找直接给出答案。

`"loot_generate"`、`"crafter_craft"`、`"block_cook"`、`"block_destroy"` 和 `"block_ring"` 在事情发生之前触发，在方块所在区域内使用刻预算运行。`"block_destroy"` 用于自行损坏或被命令破坏的方块；玩家挖掘方块时触发 `"block_break"`。`"map_ready"` 和 `"map_wanted"` 在刻末于全局实例中运行。只有插件用 `map_change` 声明由自己绘制的地图才会触发 `"map_wanted"`。

`"beacon_effect"`、`"beacon_change"`、`"anvil_damage"`、`"target_hit"`、`"vault_change"`、`"block_loot"`、`"block_hears"`、`"lock_check"`、`"egg_form"`、`"block_break_block"`、`"dispenser_shear"`、`"block_uncover"` 和 `"block_shear"` 在方块所在的区域使用刻预算运行，在任何结果发生之前触发。`"block_hears"` 在感测体附近每刻可能触发很多次，因此请尽量少做处理。它一开始就带有该方块是否会听到事件，`hears` 可以双向更改，但羊毛墙仍会阻挡。`"beacon_effect"` 对范围内的每个玩家和每个效果各触发一次。插件打开的方块不会触发 `"lock_check"`。

`"block_act"` 和 `"block_crack"` 在方块所在区域中运行，计入刻预算。每当有人尝试放置方块时，`"block_can_build"` 都会在 `"block_place"` 之前触发，处理函数可以用 `allowed` 让方块放在服务器认为放不下的地方，或者反过来。挖掘一个方块时 `"block_crack"` 会触发多次，因此其中应尽量少做事。`"spawn_change"` 在出生点移动之后于全局实例中运行。

`"world_load"` 和 `"world_unload"` 在打开或关闭世界的调用结束后，使用全局实例和服务器的刻预算运行，执行操作的插件自己也会收到。它们针对插件在服务器运行期间打开和关闭的世界触发，服务器启动和停止时处理自己的世界不会触发。如果世界在 `"world_load"` 触发之前又被关闭，两者都不会触发。触发 `"world_unload"` 时世界已不存在，因此请以 `name` 为准：对 `world` 只有 `world_name` 仍会给出结果。

`/weather` 修改共享天气，事件中的世界为主世界。取消后命令失败，不发送成功消息，且 `execute store success` 存储 `0`。如果处理器将定时晴天改为降雨或雷暴，新天气沿用请求的持续时间。

API 1.23 新增了 `"world_state_change"` 和 `"game_rule_change"`，它们告诉插件什么已经改变，而不是事先征求意见。无论原因为何，当世界的时间被改动，时钟开始或停止，或其天气、难度、PvP 或生物生成改变时，就会触发 `"world_state_change"`。`what` 是 `WORLD_STATE_FIELD_` 常量，说明如何解读 `before` 和 `after`。`cause` 是 `STATE_CAUSE_` 常量：命令、睡眠、天气周期、插件、管理员的菜单、管理服务器或游戏测试。影响多个世界的命令会为每个世界产生一个事件。

两者都在下一个插件屏障处于全局实例中运行，并按更改发生的顺序送达。已用完 tick 预算的插件会在之后的游戏刻收到。期间对同一内容的多次更改合并为一个事件，最终恢复原状则没有事件。时间流逝、将规则设为其已有的值，以及世界的加载或卸载都不会触发它们。`/gamerule pvp false` 会为该规则触发 `"game_rule_change"`，并为每个没有自己 PvP 设置的世界触发 `"world_state_change"`。处理函数可以把值改回去，这会在下一个游戏刻作为另一个事件送达。插件创建的世界有自己的 `pvp` 和 `spawn_mobs`，在该世界中用 `/gamerule` 设置。从 API 1.193 起，此时事件的 `world` 为该世界。若为服务器的规则，则省略该字段。不读取 `world` 的插件会把这种更改当作服务器规则的更改，但其他世界的值并未改变：`world_game_rule` 会给出每个世界的值。

`"piston_move"` 事件在活塞伸出或收回前于活塞所在区域触发。`blocks` 列出活塞将要推动或拉动的方块的原始位置，不包括会被破坏的方块。API 1.5 新增 `destroyed`，即这次移动会破坏的方块，以及 `affected`，即这次移动会改变的每个位置：活塞本身、活塞头、每个被移动方块的起点和终点，以及每个被破坏的方块，每个位置只列一次。粘性活塞收回时，如果前方第二格的方块仍在沿同一方向被推出（不论是被它还是被其他活塞推动），`affected` 还包含该位置，即该方块停下的位置。如果活塞要拉动的东西在事件和移动之间发生变化，使移动会改变 `affected` 未列出的位置，则只有活塞头缩回。移动之后由方块更新改变的方块（例如失去支撑的火把）不会列出。保护插件检查 `affected`，这样领地外的活塞就无法把方块推进领地。取消事件会阻止活塞移动。

### 服务器 {#server}

| 事件 | 可取消 | 字段 |
| --- | --- | --- |
| `"player_initial_spawn"` | 是 | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | 是 | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | 否 | `tick` |
| `"tick_end"` | 否 | `tick`、`took`、`left` |
| `"experience_orb_rules"` | 否 | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | 否 | `request`、`origin`、`op`、`pos`、`reason`、`check_failed`? |
| `"datapack_reload"` | 否 | |
| `"server_started"` | 否 | `game_port`? |
| `"server_stopping"` | 否 | |
| `"restart_handoff"` | 否 | |
| `"autosave"` | 否 | `world`? |
| `"whitelist_toggled"` | 否 | `on` |
| `"whitelist_change"` | 是 | `name`、`uuid`、`add` |
| `"query"` | 否 | `address`、`full`、`motd`*、`game_version`*、`map`*、`online`*、`max_players`*、`port`*、`host`*、`server_version`*、`players`*、`plugins`* |
| `"log_lines"` | 否 | `lines` |
| `"plugin_enabled"` | 否 | `plugin` |
| `"plugin_broadcast"` | 是 | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | 否 | `plugin`、`reason` |
| `"service_change"` | 否 | `plugin`、`name`、`version`、`reason` |

两个事件都在玩家上线前由全局实例处理。`player` 仅用于检查权限。在 `"player_initial_spawn"` 中，用 `world` 和 `at` 指定安全位置，随后服务器会加载周围的区块。服务器会检查新目的地的进入限制，但不会检查脚下是否安全。到 `"player_admission"` 时目的地已确定。此时可再次查询 `server_players`，确认最后一个名额是否已被占用。取消任一事件都会断开玩家的连接并显示 `reason`。

这些事件在全局实例中运行。`"tick_end"` 也会在每个区域中运行：使用 `GlobalCtx` 的处理函数每刻收到一次调用，使用 `RegionCtx` 的在每个活跃区域各收到一次，使用 `u64` 的则全部收到。

世界阶段结束后、进入屏障前，`"tick_end"` 先按维度顺序，再按区域 ID 顺序，在每个活跃区域执行一次，最后在全局实例执行一次。即使没有玩家，模拟区块票也能让区域保持活跃。没有活跃区域时只执行全局调用。冻结模拟时，游戏时间可能连续多刻保持不变。准备世界期间以及服务器因无人在线而暂停时不会触发此事件。所有调用共享本刻剩余的预算。处理函数不能修改 `tick`、取消此事件或递归触发它。`took` 和 `left` 在本刻的第一次调用之前读取一次。

从 API 1.121 起，服务器正在执行某个世界的世界刻时，`ctx.server_ticking_worlds()` 返回 `true`，在此期间调用的服务也会得到相同的结果。这个世界不一定是本次调用所涉及的世界。冻结的刻和没有玩家的世界也算在内。`tick_start` 和 `tick_end` 中的返回值均为 `false`，空服务器暂停期间也始终为 `false`。即使是同一事件，结果也可能不同，因此请在每次调用中查询。生物的 `entity_effect_tick` 在世界刻内执行，而玩家的该事件在稍后处理连接时执行。涉及其他区域的操作也在稍后执行，得到的是 `false`。这项查询无需授权，也不会改变对区域的访问权限。

`"experience_orb_rules"` 每刻在全局实例中触发一次，先于 `"tick_start"`，适用于所有世界。四个可写字段在每刻开始时均取原版的值。超出范围的值会返回 `bad_argument`，并且不会更改任何内容。`merge_distance` 是经验球从碰撞箱各面向外寻找可合并对象的距离，以格为单位（0 到 8，默认 0.5）。经验球每 20 刻寻找一次，也会穿过墙壁。启用 `combine_values` 后，任意面值的经验球都会合并为一个面值等于总和的经验球，最多 32,767 点经验。此时，经验修补和 `"player_experience_gain"` 会将总和视为一个经验球。如果总和更高，则仍按原版规则合并。`pickup_limit` 是玩家一次能从接触到的经验球中拾取的数量（1 到 1,024，默认 1）。一叠中的每个经验球单独计数，并单独经过经验修补。`pickup_delay` 是下次拾取前等待的刻数（0 到 20，默认 2）。设为 0 时，玩家可以从多叠中拾取，直到达到上限。等待时间更长时，只能从第一叠中拾取。

`"server_started"` 在启动完成时触发一次。正常停服或通过转移玩家停服时，`"server_stopping"` 会在卸载插件和最终保存之前触发。热重启改为触发 `"restart_handoff"`，时机是服务器停止运行刻之后、保存之前，因此处理函数对世界和物品栏的更改会被保存并带到新进程。如果重启随后失败，服务器会继续运行，获得 `whole_world` 的插件会以自己的版本号被调用 `@on_reload` 函数。这两个事件的处理函数按从最后加载的插件到最先加载的插件的顺序运行。服务器停止时仍在线的玩家不会触发 `"player_quit"`，无论是否转移玩家，因此也要在 `"server_stopping"` 或 `on_unload` 中保存你为他们保留的数据。在 `"server_stopping"` 中，插件可以读取方块、其编辑的最后几行以及所监视的最后更改，但在那里加入队列的编辑永远不会开始。三个事件均在全局实例中运行，每个处理函数与 `on_load` 一样有 5 秒时间。`game_port` 是 Java 版客户端连接的端口，只有服务器使用本地身份提供者并且知道该端口时才存在。

`"chunk_load"` 在有归属区域的区块首次达到完整状态时触发。新生成的地形中 `generated` 为真，从磁盘读取的区块中为假。`"chunk_unload"` 在运行期间丢弃曾达到完整状态的区块前触发，仅失去完整状态或服务器关闭时不触发。两个处理器都接收 `world` 和 `chunk`，可以在回调期间读取区块，并使用所属区域的 tick 预算。无归属区域（`GLOBAL`）的区块不会触发这两个事件。没有订阅者时处理流程不变；回放保留回调顺序。两个处理器中都可以查找玩家，但对玩家的大多数其他调用会以 `out_of_region` 失败，即使该玩家就在区块所属的区域中。

首次划分区域归属前加载的区块（包括存档中的强制加载区块）不会触发 `chunk_load`。事件提供的 `chunk` 句柄仅在本次回调内有效；`chunk_at` 返回的句柄可跨调用保留。`chunk_unload` 期间可读取即将卸载的区块，但写入会返回 `not_found`。

`"autosave"` 在定时保存前以及服务器因无人在线而暂停时触发。手动保存和关服不会触发此事件。带有 `follows = "paper"` 的插件在 `/save-all` 时也会收到它；另一个此类插件只保存某个世界时，会附带 `world` 收到它。使用 `persistence` 权限写入的持久记录会纳入本次保存。`"datapack_reload"` 在 `/reload` 或更改数据包选择成功后触发。两者都是全局通知，允许查询世界和玩家，共享当前刻的预算，且不能取消。

`"whitelist_toggled"` 和 `"whitelist_change"` 只在确有变化时触发：对已在白名单中的玩家不触发，重复开启时也不触发。

`"log_lines"` 把服务器日志的内容告诉拥有 `server_log` 能力的插件，例如把控制台显示到游戏外聊天中的插件就需要它。`lines` 包含服务器主循环一轮中写入的所有行，因此会比行中所说的事情稍晚一点。`plugin` 表明一行来自哪个插件，插件也会收到自己的行。因本事件而产生的行不会再次送达，无论是写入它的插件还是其他插件。日志可能包含隐私内容，例如玩家的地址和命令中的密码，因此只在需要时才申请这项能力。

插件会在其他插件比它晚加载完成时收到 `"plugin_enabled"`。全局处理函数通过 `plugin` 获取对方的 ID。之前的通知不会重发。请在清单中声明必需的依赖项。如果依赖插件导出了服务，可在加载时使用 `messaging` 权限调用 [`service_lookup`](services.md) 检查所需版本。

重新加载成功后，先发送 `reason` 为 `reload` 的 `"plugin_disabled"`，再发送 `"plugin_enabled"`。加载或替换被拒绝时，不会发送启用或重新加载通知。插件因故障停用时，超时或燃料耗尽对应 `budget`，发生 panic 或返回错误状态对应 `faults`。通知会在失败的调用返回后，于下一刻或重新加载、关服之前送达。监听器引发的故障通知会等到当前通知结束。最终关服时按加载的逆序卸载插件，只向仍在运行的监听器发送 `unload`。可撤销的交接不会发送卸载通知。

具有 `events` 和 `messaging` 的插件会在相应的插件通知后，按导出顺序为每项服务收到一次 `"service_change"`。只报告订阅后其他插件的变更。`export` 表示注册，其余原因表示注销。重新加载成功后，先以 `reload` 报告旧版本的导出，再以 `export` 报告新版本的导出，即使句柄不变也是如此。替换失败时不发送通知。如果监听器用完了本刻的时间，服务器会在下一刻先重试该监听器错过的优先级，再发送后续变更。服务器关闭时，监听器收到 `unload` 通知时服务就已经不可用了。

当前已触发：`"advancement_criterion"`、`"advancement_done"`、`"anvil_damage"`、`"anvil_prepare"`、`"armor_stand_death"`、`"arrow_pickup"`、`"autosave"`、`"beacon_change"`、`"beacon_effect"`、`"block_act"`、`"block_break"`、`"block_break_block"`、`"block_break_check"`、`"block_break_committed"`、`"block_burn"`、`"block_can_build"`、`"block_command"`、`"block_cook"`、`"block_crack"`、`"block_destroy"`、`"block_dispense"`、`"block_fade"`、`"block_fall"`、`"block_form"`、`"block_formed"`、`"block_grow"`、`"block_harvest"`、`"block_hears"`、`"block_ignite"`、`"block_loot"`、`"block_physics"`、`"block_place"`、`"block_placed"`、`"block_ring"`、`"block_shear"`、`"block_spread"`、`"block_uncover"`、`"book_edit"`、`"border_change"`、`"brew"`、`"brew_fuel"`、`"brew_mix"`、`"brew_start"`、`"bucket_entity"`、`"bucket_use"`、`"bundle_select"`、`"cauldron_change"`、`"chunk_entities"`、`"chunk_load"`、`"chunk_unload"`、`"chunk_view"`、`"client_channels"`、`"client_options"`、`"client_payload"`、`"cloud_apply"`、`"code_of_conduct"`、`"command_preprocess"`、`"commands_sent"`、`"compost"`、`"configuration_click"`、`"configuration_start"`、`"connection_configured"`、`"container_close"`、`"container_closing"`、`"container_open"`、`"cookie_answer"`、`"craft_item"`、`"crafter_craft"`、`"creative_slot"`、`"creeper_charge"`、`"custom_click"`、`"datapack_reload"`、`"deep_sleep"`、`"difficulty_change"`、`"dispenser_shear"`、`"dragon_cloud"`、`"effect_apply"`、`"egg_form"`、`"egg_throw"`、`"elytra_boost"`、`"enchant_item"`、`"enchant_offers"`、`"enchanting_apply"`、`"enchanting_prepare"`、`"entity_act"`、`"entity_add"`、`"entity_air"`、`"entity_birth"`、`"entity_breed"`、`"entity_change_block"`、`"entity_combust"`、`"entity_coming"`、`"entity_construct"`、`"entity_convert"`、`"entity_damage"`、`"entity_death"`、`"entity_effect_tick"`、`"entity_go"`、`"entity_heal"`、`"entity_interact"`、`"entity_knockback"`、`"entity_land"`、`"entity_leash"`、`"entity_left"`、`"entity_mount"`、`"entity_moved"`、`"entity_remove"`、`"entity_shear"`、`"entity_shoot"`、`"entity_spawn"`、`"entity_tame"`、`"entity_tamed"`、`"entity_target"`、`"entity_track"`、`"equipment_change"`、`"equipment_swap"`、`"experience_orb_rules"`、`"explosion"`、`"explosion_blocks"`、`"falling_block_land"`、`"fishing_hook_progress"`、`"fishing_hook_state"`、`"flower_pot"`、`"fluid_change"`、`"fluid_flow"`、`"furnace_burn"`、`"furnace_extract"`、`"furnace_smelt"`、`"furnace_start"`、`"game_event"`、`"game_rule_change"`、`"grindstone_prepare"`、`"hanging_break"`、`"hopper_pickup"`、`"hopper_search"`、`"hopper_transfer"`、`"hot_restart_adopt"`、`"inventory_click"`、`"inventory_close"`、`"inventory_slot_change"`、`"item_break"`、`"item_consumed"`、`"item_cooldown"`、`"item_damage"`、`"item_despawn"`、`"item_drop"`、`"item_mend"`、`"item_merge"`、`"item_move"`、`"item_pick"`、`"item_pickup"`、`"item_pickup_committed"`、`"item_spill"`、`"jukebox_playlist_advance"`、`"lectern_insert"`、`"lectern_page"`、`"lectern_take"`、`"lock_check"`、`"log_lines"`、`"login_profile"`、`"loom_select"`、`"loot_generate"`、`"map_fill"`、`"map_ready"`、`"map_wanted"`、`"menu_drag"`、`"menu_result"`、`"merchant_offer"`、`"merchant_trade"`、`"mob_block_contact"`、`"mob_effect_end"`、`"mob_effect_give"`、`"mob_item_damage"`、`"mob_move"`、`"mob_pickup"`、`"mob_target"`、`"mob_totem"`、`"move_failed"`、`"object_damage"`、`"orb_pickup"`、`"phantom_spawn"`、`"piglin_barter"`、`"piston_committed"`、`"piston_move"`、`"player_action"`、`"player_admission"`、`"player_advancement_awarded"`、`"player_advancement_criterion"`、`"player_arriving"`、`"player_attack_block"`、`"player_attack_entity"`、`"player_bed"`、`"player_bed_enter"`、`"player_bed_leave"`、`"player_block_contact"`、`"player_book_edit"`、`"player_boxes_changed"`、`"player_break_check"`、`"player_break_result"`、`"player_change_server"`、`"player_change_world"`、`"player_chat"`、`"player_client_tick_end"`、`"player_crafted"`、`"player_custom_click"`、`"player_death"`、`"player_dig_abort"`、`"player_drop_result"`、`"player_effect_end"`、`"player_effect_expire"`、`"player_effect_give"`、`"player_effect_removed"`、`"player_entering"`、`"player_equipment_changed"`、`"player_exhaustion"`、`"player_experience_gain"`、`"player_fish"`、`"player_food"`、`"player_game_mode"`、`"player_game_mode_change"`、`"player_hide"`、`"player_hit_block"`、`"player_input"`、`"player_interact_block"`、`"player_interact_entity"`、`"player_item_wear"`、`"player_initial_spawn"`、`"player_join"`、`"player_join_place"`、`"player_jump"`、`"player_kick"`、`"player_level_change"`、`"player_loaded"`、`"player_login"`、`"player_lunge"`、`"player_mined"`、`"player_move"`、`"player_move_block"`、`"player_natural_spawning"`、`"player_op_change"`、`"player_profile_result"`、`"player_quit"`、`"player_release_item"`、`"player_respawn"`、`"player_respawned"`、`"player_riptide"`、`"player_shear"`、`"player_sign_change"`、`"player_sign_command"`、`"player_slot_change"`、`"player_spawn_set"`、`"player_spin_contact"`、`"player_station_take"`、`"player_statistic"`、`"player_step"`、`"player_swing"`、`"player_teleport"`、`"player_teleport_result"`、`"player_toggle"`、`"player_totem"`、`"player_trade"`、`"player_transfer"`、`"player_use_item"`、`"player_use_unknown"`、`"player_velocity"`、`"plugin_broadcast"`、`"plugin_disabled"`、`"plugin_enabled"`、`"portal_create"`、`"portal_exit"`、`"portal_touch"`、`"portal_use"`、`"potion_splash"`、`"pre_auth"`、`"projectile_enter_liquid"`、`"projectile_fired"`、`"projectile_hit"`、`"projectile_launch"`、`"projectile_prepare"`、`"query"`、`"raid_change"`、`"recipe_book_place"`、`"recipe_book_settings"`、`"recipe_discover"`、`"recipe_place"`、`"redstone_change"`、`"redstone_switch"`、`"resource_pack_status"`、`"restart_handoff"`、`"rule_change"`、`"server_started"`、`"server_stopping"`、`"service_change"`、`"sign_change"`、`"sign_open"`、`"sign_written"`、`"slime_pieces"`、`"slime_split"`、`"smithing_prepare"`、`"spawn_change"`、`"sponge_absorb"`、`"stand_swap"`、`"status_ping"`、`"stonecutter_select"`、`"structure_grow"`、`"structure_locate"`、`"structure_placed"`、`"sulfur_cube_swallow"`、`"sulfur_launch"`、`"swap_hands"`、`"tab_complete"`、`"target_hit"`、`"terrain_result"`、`"terrain_wanted"`、`"thrown_egg_hatch"`、`"tick_end"`、`"tick_start"`、`"time_skip"`、`"tnt_prime"`、`"trade_result"`、`"trade_select"`、`"unknown_command"`、`"vault_change"`、`"vehicle_damage"`、`"vehicle_meet"`、`"vehicle_move"`、`"vehicle_tick"`、`"virtual_interact"`、`"virtual_menu"`、`"weather_change"`、`"whitelist_change"`、`"whitelist_toggled"`、`"world_load"`、`"world_restore_result"`、`"world_state_change"`、`"world_unload"`、`"xp_bottle"`。服务器尚未触发其他事件。
