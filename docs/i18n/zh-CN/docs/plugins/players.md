---
title: 玩家
description: 查找玩家、读取玩家所在的位置，以及向玩家发送消息、传送和更改玩家。
---

# 玩家

插件用 `Player` 句柄指代玩家。处理函数从事件中获取句柄（`e.player("player")`），`server_players`、`player_by_name` 和 `player_by_uuid` 可以查找玩家。一个句柄代表一次会话：玩家离开后，`player_online` 返回否，其他调用以 `stale_handle` 失败。

处于死亡界面的玩家仍然在线。其物品栏、饥饿值、经验和进度可以读取，但在玩家重生之前，更改这些内容或使用玩家实体的调用会以 `stale_handle` 失败。较旧版本的 Calcite 也会拒绝读取。

要查看存活玩家的状态，请导入 `calcite.player_history.{PlayerHistory}`，在区域、服务器或实时处理器中调用 `try PlayerHistory.read(ctx, player)`。结果包括死亡界面显示的分数、睡眠时间、消耗度、已知的上一个游戏模式、是否看过终末之诗后的制作人员名单，以及幽匿尖啸体的警告信息。上次死亡地点和指定的重生点都可能为空。维度 ID 和方块坐标无法保证玩家可以在那里安全重生。

该方法会一次读取整个实体的复合标签，受 `entity_nbt_read` 相同的区域限制和 1 MiB 大小限制。请在本次调用中复用结果。如果已有复合标签，直接使用 `PlayerHistory.from_nbt(tag)`。

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

插件在 `plugin.toml` 中申请 `events`、`player_admin` 和 `world_write` 能力，这些能力在申请后即授予。

更改会排入队列，在处理函数返回时按顺序应用。同一调用中之后的读取已能看到其中大多数更改，因此在 `player_set_game_mode` 之后，`player_game_mode` 立即返回新模式。经验、前缀、后缀和皮肤等例外在下文注明。

## 区域 {#regions}

大多数调用只对调用方区域中的玩家有效，对其他区域的玩家以 `out_of_region` 失败。关于某个玩家的事件，其处理函数在该玩家所在的区域中运行。查找调用（`player_by_name`、`player_by_uuid`、`player_online`、`player_name`、`player_uuid`）在任何区域、全局实例和网络线程上都可用。

## 查找玩家 {#finding-players}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `player_by_uuid(uuid)` | 具有该 UUID 的在线玩家，否则为服务器以前见过的玩家。 | `not_found`。加载期间返回 `wrong_phase`。 |
| `player_by_name(name)` | 同上，按名称查找，不区分大小写。 | `not_found`。加载期间返回 `wrong_phase`。 |
| `player_online(player)` | 玩家在游戏刻开始时是否在线。来自之前会话的句柄视为离线。 | 加载期间返回 `wrong_phase`。 |
| `player_name(player)` | 玩家的名称。 | 服务器不认识的玩家返回 `stale_handle`。 |
| `player_uuid(player)` | 玩家的 UUID。 | `stale_handle`。 |
| `player_locale(player)` | 客户端设置的语言，如 `en_us`。在网络线程上也可用，对任何在线玩家都有效。 | `stale_handle`。在区域或全局实例中，玩家在别的区域时返回 `out_of_region`。 |

对于已离线但服务器以前见过的玩家，其句柄只能用于 `player_name`、`player_uuid` 和 `player_online`。

## 账户档案 {#account-profiles}

从 API 1.160 起，`player_profile_by_name` 和 `player_profile_by_uuid` 只能在 `GlobalCtx` 或 `ServerCtx` 中将查询加入队列。后者需要 `whole_world`。请先申请 `events` 和 `net_http`，再订阅 `"player_profile_result"`。名称长度为 1 到 16 个字符，只能使用 ASCII 字母、数字和下划线。

提供程序、服务处理函数、命令补全处理函数和 live 实例不能将查询加入队列。处理 `server_stopping` 事件和卸载插件期间也不能入队。如果命令返回错误，服务器会丢弃该命令加入队列的查询。

每个获准入队的请求都会返回一个正 `i64` 值，与事件中的 `request` 对应。服务器每个游戏刻最多从队列中取出 4 个请求，并最多向账户服务发送 1 个。在结果送达之前，每个请求都会占用一个名额。每个插件最多 8 个，整个服务器最多 64 个。队列已满时，调用会返回 `budget_exceeded`。

重载或禁用插件会停止投递结果。已发出的服务请求仍会占用名额，直到服务器收取响应。

查询与 `/fetchprofile` 共用容量有限的档案缓存。按名称查询时，可以读取尚未过期的名称与 UUID 映射。查询不会创建离线身份，也不会更改已保存的用户或其最近使用顺序。设置 `cache_only: true` 即可避免网络请求。

使用 `ProfileResult.read(e)` 读取事件。状态为 `ok` 时，`profile` 包含 UUID、名称、属性及可选签名。属性按事件中的顺序排列，可能与服务响应中的顺序不同。命中缓存中的未找到结果时，`cached` 也为真。`not_found` 表示没有匹配的账户，使用 `cache_only` 时表示缓存中没有记录。`io_error` 表示账户服务出错，不能说明账户是否存在。如果服务因请求过多而拒绝，服务器在 60 秒内不再向其发送查询。连续失败三次后则为 30 秒。在此期间，需要该服务的查询会立即得到 `io_error`。事件中的 `budget_exceeded` 表示档案过大，无法发送。

此示例还需要 `commands`。执行命令的人会收到请求编号。服务器会记录属性数量或结果状态。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## 读取玩家 {#reading-a-player}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `player_location(player)` | 一个 `Location`：世界句柄、`x`、`y`、`z`、`yaw` 和 `pitch`。 | `out_of_region`、`stale_handle`。 |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`、`GAME_MODE_CREATIVE`、`GAME_MODE_ADVENTURE` 或 `GAME_MODE_SPECTATOR`。 | `out_of_region`、`stale_handle`。 |
| `player_abilities(player)` | 一个 `Abilities`：`flags`（1 无敌，2 正在飞行，4 可以飞行，8 创造模式：瞬间破坏方块，不消耗物品）、`fly_speed` 和 `walk_speed`。 | `out_of_region`、`stale_handle`。 |
| `player_experience(player)` | 返回回调开始时已确认的 `ExperienceStatus`，包含等级 `level`、经验条比例 `progress` 和已保存的总值 `total`（`XpTotal`）。不包括 `player_give_experience` 尚未提交的更改。 | 无法获取快照时返回 `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_enchantment_seed(player)` | 返回附魔台为该玩家生成选项时使用的种子，为回调开始时的值。 | 无法获取快照时返回 `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_advancement_done(player, id)` | 玩家是否已完成 `minecraft:story/root` 等进度。仅当进度存在但尚未完成时返回 `false`。 | ID 格式无效时返回 `bad_argument`，进度不存在时返回 `not_found`。无法获取快照时返回 `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_advancement(player, id)` | 玩家在一项进度上的完成情况，以及满足每项条件的时间。由 `AdvancementProgress.read` 解析，参见[进度](#advancements)。 | `bad_argument`、`not_found`、`budget_exceeded`、`unsupported`、`out_of_region`、`stale_handle`。 |
| `advancement_ids()`、`advancement_read(id)` | 所有进度的 ID，以及其中一项的内容：名称、条件和达成要求、在进度树中的位置以及显示方式。需在服务器作用域中使用，并拥有 `whole_world`。在区域中，`advancement_list` 和 `advancement_info` 提供相同内容，参见[进度](#advancements)。 | 进度不存在时返回 `not_found`，在其他作用域中返回 `wrong_phase`。 |
| `advancement_load(id, json, keep)`、`advancement_remove(id)` | 在服务器运行时添加一项进度，以及把它从世界保留的内容中移除。添加后立即可用，因此一次调用就能添加、授予并移除它，玩家会看到提示。除非用 `keep` 让世界保留，否则它会在 `/reload` 或重启后消失。需在服务器作用域中使用，并拥有 `whole_world` 和 `world_write`。 | ID 已被使用时返回 `conflict`，不是进度时返回 `bad_argument`，在其他作用域中返回 `wrong_phase`。 |
| `player_advancement_read(player, id)`、`player_advancement_change(player, id, criterion, grant)` | 玩家在某项进度上的完成情况及达成每个条件的时间，以及给予或撤销一个条件。需在服务器作用域中使用，并拥有 `whole_world`。 | 进度不存在时返回 `not_found`。`stale_handle`。在其他作用域中返回 `wrong_phase`。 |
| `player_entity(player)` | 玩家的 `Entity`，用于 `entity_snapshot`。重生、切换世界或离开会使其失效。 | 玩家的实体存在之前返回 `unsupported`。`out_of_region`、`stale_handle`。 |
| `player_inventory(player)` | 玩家的物品栏，在本次调用内有效。见[物品栏](inventories.md)。 | `out_of_region`、`stale_handle`。 |
| `player_selected_slot(player)` | 玩家当前选中的快捷栏槽位索引，范围为 `0` 到 `8`（与 `player_inventory` 的快捷栏槽位一致）。 | `out_of_region`、`stale_handle`。 |
| `player_merchant(player)` | 玩家打开的交易界面对应的 `Merchant`：商人的 `entity`、村民的交易经验 `xp` 和等级 `level`，以及 `flags`（1 表示是村民而不是流浪商人；2 表示有工作站点）。流浪商人的 `xp` 和 `level` 为 0。 | 没有打开交易界面时返回 `not_found`。`out_of_region`、`stale_handle`。 |

单个区块用 `player_chunk_sent(player, chunk_x, chunk_z)`。多个区块只需调用一次 `player_sent_chunks(player)`，再用 `contains(x, z)`、`contains_key(key)` 或 `next()`。即使服务器已开始跟踪其中的实体，仍在等待首次发送的区块也不会计入。这些调用不会加载区块或等待客户端。快照一经取得就不再变化。需要重新发送的区块在等待期间不算已发送。在 live 实例的 `chunk_watch` 中，即将发出的区块还不计入。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

`next()` 的每个结果含世界、X 和 Z。`key()` 把 X 放在低 32 位，Z 放在高 32 位。用 `rewind()` 从头开始。玩家已离开，或死亡后不在任何世界时返回 `stale_handle`；玩家在其他区域时返回 `out_of_region`；客户端正在重新配置或玩家正在切换世界时返回 `wrong_phase`；录制或回放期间隐藏视图时返回 `not_found`；调用无法访问其连接时返回 `unsupported`。

## 配方书 {#recipe-book}

在能够读取玩家实体的区域、服务器或实时调用中，使用 `RecipeBook.read(ctx, player)`。此方法一次读取整个复合标签，受 `entity_nbt_read` 的 1 MiB 限制。如果已有该标签，可以直接使用 `RecipeBook.from_nbt(tag)`。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

缺少 `recipeBook` 时返回 `none`。空配方书包含两个空集合。`known` 包含玩家已学会的配方，`highlighted` 包含仍标记为待显示的配方。两个集合分别保留带命名空间的 ID 的保存顺序。重新加载后，两个集合都可能保留已移除配方的 ID。学会配方并不表示玩家当前可以合成对应的物品。

对于 `crafting`、`furnace`、`blast_furnace` 和 `smoker`，`open` 表示对应标签页是否打开，`filtering` 表示玩家是否选择了仅显示可合成配方的筛选选项。

## 进度 {#advancements}

`calcite.advancements` 读取服务器在应用所有数据包后加载的进度，以及玩家在其中一项上的完成情况。请在区域、服务器或实时调用中使用，需要 API 1.171。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` 列出所有已加载进度的 ID，包括配方的进度。`Advancement.read` 返回进度在聊天栏中显示的 `name`、它的 `criteria`，以及它在进度树中的位置：`parent`、`root` 和直接的 `children`。`requirements` 包含若干组条件，玩家需要满足每组中的一项。进度从不显示时，`display` 为 `none`。有祖先未加载时，`root` 为 `none`。

`AdvancementProgress.read` 的 `done` 表示玩家是否已完成。`awarded()` 和 `remaining()` 将条件分为两部分，`obtained(criterion)` 返回满足条件的时间，即自 1970 年 UTC 起的毫秒数。游戏只保存整秒，因此玩家重新加入或数据包重新加载后，毫秒部分会丢失。两个结果都是副本。更改之后请重新读取。

进度不存在时返回 `not_found`，ID 格式无效时返回 `bad_argument`。结果超过 1 MiB 时返回 `budget_exceeded`，在无法访问服务器数据或玩家连接的调用中返回 `unsupported`。背后的调用是 `advancement_list`、`advancement_info` 和 `player_advancement`。

原生插件还可以在自己的 [live 实例](live-instance.md#players)中更改完成情况。在其中，`progress.award(ctx, criterion)` 授予玩家一项条件，`progress.revoke(ctx, criterion)` 将其撤销。两者都返回是否有变化。撤销条件不会收回奖励。

## 更改玩家 {#changing-a-player}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `player_send(player, text, overlay)` | 发送一条系统消息，`overlay` 为 true 时改为在快捷栏上方显示一行。`text` 是 NBT 文本组件，可由 `Text.component` 生成。`tell` 对其进行了封装。 | `text` 不是 NBT 时返回 `bad_layout`，不是文本组件或超过 1 MiB 时返回 `bad_argument`。玩家正在离开时返回 `stale_handle`。 |
| `player_send_to(uuid, text, overlay)` | 玩家是否在线。自 API 1.186 起，可从任何区域或全局实例按 UUID 发送相同内容。`kit.tell_uuid` 对其进行了封装。 | 玩家不在线或正在离开时返回 0，而不是错误。`bad_layout` 和 `bad_argument` 与 `player_send` 相同。 |
| `player_teleport(player, to)` | 将玩家移动到某个 `Location`。在本区域内会立即完成。否则在目标处的区块加载后，将玩家移交给目标所在的区域。需要 `world_write`。 | 坐标、yaw 或 pitch 不是有限值，或 X、Z 不在 -30,000,000（含）到 30,000,000（不含）之间，或 Y 不在 -20,000,000（含）到 20,000,000（不含）之间时，返回 `bad_argument`。`to.world` 不是世界时返回 `bad_handle`。世界未加载，或玩家已死亡、正在重生或正在离开时返回 `stale_handle`。在 `"player_teleport"` 处理函数中返回 `denied`，此时应改为修改事件自己的 `to`。 |
| `player_teleport_request(player, to)` | 请求在目标区块就绪后传送玩家。需要订阅 `player_teleport_result`。即使目标在同一区域，也要等到同步点。未订阅或不在自己的调用中时返回 `wrong_phase`，该玩家已有 8 个请求或整个服务器（所有插件合计）已有 256 个请求待处理时返回 `budget_exceeded`。 | 对玩家和目标的检查与 `player_teleport` 相同。需要 `world_write`。 |
| `player_move_by(player, by)` | 将玩家在其所在世界中移动一段距离，与 `/tp @s ~100 ~ ~` 相同。客户端会把这段距离加到自己当时的位置上，因此玩家可以继续行走和转动视角，而 `player_teleport` 会打断这些动作。适合在两个看起来一样的地点之间使用。需要 `world_write`。 | 与 `player_teleport` 的错误相同；距离的任一分量不是有限值，或目的地超出上述范围时，返回 `bad_argument`。 |
| `player_teleport_cost(player, to, levels)` | 将消耗 `levels` 级经验的传送请求加入队列。需要 `world_write`。费用为零时与 `player_teleport` 相同。付费传送会再次检查等级并且只在到达时扣费。允许在指定世界内更改坐标。传送取消、目标世界改变、目标区块未加载或移动时等级不足均不扣费。 | 除 `player_teleport` 的错误外，费用为负时返回 `bad_argument`，请求时等级不足返回 `denied`，无法获取经验快照时返回 `wrong_phase`。 |
| `player_teleport_cost_points(player, to, points)` | 将花费 `points` 点经验值的传送请求加入队列，点数在任何等级价值都相同。计算的是达到玩家当前等级所需的点数加上经验条中的点数，而不是 `total`。其他方面与 `player_teleport_cost` 相同：只在到达时扣费，需要 `world_write`。 | `player_teleport_cost` 的错误，请求时点数不足返回 `denied`。 |
| `player_set_game_mode(player, mode)` | 更改游戏模式，与 `/gamemode` 相同。需要 `player_admin`。 | 模式未知时返回 `bad_argument`。 |
| `player_heal(player, amount)` | 调用成功后为本区域内仍存活的玩家恢复生命值，不超过当前上限。需要 `world_write`。变化通过普通生命值数据包发送。可以从 `item_consumed` 调用。 | 负数或非有限数值返回 `bad_argument`。不会复活已死亡的玩家。 |
| `player_spin_attack(player, ticks, damage, item)` | 调用成功后让存活的玩家开始旋转攻击，持续 1 到 1200 游戏刻。新的旋转会替换之前的旋转，包括三叉戟引起的旋转，传入 0 则结束旋转。基础伤害须为非负有限数。传入 NBT 物品堆，空手攻击时传入空字节序列。副本不会损耗玩家双手的物品。以这种方式传入的斧不会使盾牌失效，空手旋转时主手中的剑仍可能触发横扫攻击。此调用不会产生推进、抬升或音效。撞击、时间耗尽或玩家变为旁观者时结束旋转。需要 `world_write`。 | 玩家是旁观者或正在骑乘时返回 `denied`，传入 0 游戏刻时除外。参数无效时返回 `bad_argument`，字节不是 NBT 时返回 `bad_layout`。玩家已死亡或正在离开时返回 `stale_handle`，不在此处时返回 `out_of_region`，没有实体时返回 `unsupported`。服务器尚不能读取物品堆时返回 `wrong_phase`。调用失败、玩家重生或切换世界时会丢弃请求。 |
| `player_give_experience(player, points)` | 调用成功后为本区域内仍存活的玩家增加经验值，与 `/xp add <player> <points> points` 相同：等级、经验条和总量会更新并重新发送给客户端。负数 `points` 会扣除经验值，最低到 0。需要 `world_write`。 | 玩家不在此处或没有实体时返回 `stale_handle` 或 `out_of_region`。 |
| `player_give_levels(player, levels)` | 调用成功后增加整数等级，与 `/xp add <player> <levels> levels` 相同。经验条的填充比例不变。负数 `levels` 会扣除等级，最低到 0 级且经验条清空。需要 `world_write`。 | 玩家不在此处或没有实体时返回 `stale_handle` 或 `out_of_region`。 |
| `player_set_experience(player, experience)` | 替换等级、经验条和已保存的总量。传入先前读取的 `ExperienceStatus` 即可原样恢复，例如在小游戏结束后。不会播放升级音效。需要 `world_write`。 | 等级不在 0 到 238609311 之间、进度小于 0 或不小于 1、总量为负时返回 `bad_argument`。 |
| `player_show_experience(player, level, progress)` | 仅在该玩家的客户端显示另一个等级和经验条，例如倒计时。其经验不变。显示会保留到下次发送真实经验为止。显示 `player_experience` 读取的值即可恢复。 | 等级为负或进度不在 0 到 1 之间时返回 `bad_argument`。 |
| `player_set_enchantment_seed(player, seed)` | 调用成功后设置该种子。玩家正打开的附魔台会在下一刻重新生成选项。物品、种子和书架都相同时，选项始终相同。需要 `world_write`。 | 玩家不在此处或没有实体时返回 `stale_handle` 或 `out_of_region`。 |
| `player_merchant_reset(player)` | 为玩家打开了交易界面的村民重新生成交易，方式与原版按职业和等级生成村民的首批交易相同，并连同价格显示给玩家。在调用返回时应用，前提是界面仍然打开。需要 `world_write`。哪些村民可以重置由插件决定：先读取 `player_merchant`。 | 没有打开交易界面时返回 `not_found`。流浪商人的返回 `bad_argument`。 |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. 预留村民未来的交易。如果同一村民的交易界面仍然打开，且客户端已声明该频道，则发送预览。没有交易时载荷为 0，否则为 1 后接原版交易编码。预留的交易会随村民保存，在升级时解锁。 `plugin.toml` 缺少 `protocol` 时返回 `unsupported`。交易按预览时村民所在的位置生成，价格不计声望和村庄英雄效果。原版探险家地图在对应等级解锁前可通过重置重新抽取。解锁时，服务器才会在后台从村民当前位置搜索目标。地图生成后才会显示对应的交易。找不到目标时，服务器会尝试同一交易集中的其他未用交易。仅当探险家地图修饰器后紧跟原版丢弃过滤器时才会推迟搜索。其他格式的数据包仍可能在当前游戏刻内搜索。重置时保留包含已生成地图的批次。载荷过大时跳过发送，不报错。每次重置或升级后需重新请求预览。 | 未打开交易界面或频道未注册时返回 `not_found`，流浪商人返回 `bad_argument`，插件无权使用频道时返回 `denied`。 |
| `player_set_abilities(player, abilities)` | 更改玩家能力并发送给客户端。需要 `player_admin`。 | flags 大于 15、不可飞行却在飞行，或速度不在 0 到 1 之间时返回 `bad_argument`。 |
| `player_kick(player, reason)` | 像 `/kick` 一样，附带原因断开玩家。断开操作会排队：发出调用的处理器或回调返回后，`player_kick` 会像 `/kick` 一样触发，取消则会让玩家留在这里。调用方可以在自己的 `player_kick` 处理器中看到结果。需要 `player_admin`。 | 如果原因不是 NBT 文本组件，则为 `bad_argument` 或 `bad_layout`；在 `"player_kick"` 或 `"player_transfer"` 处理器中为 `denied`；玩家正在离开时为 `stale_handle`。 |
| `player_transfer(player, server, port)` | 将玩家发送到另一台服务器，与 `/transfer` 相同。发送会排队：发起调用的处理器或回调返回后，`"player_transfer"` 会像 `/transfer` 时一样触发，被取消则不发送。调用方在自己的 `"player_transfer"` 处理器中看到结果。需要 `player_admin`。 | `server` 为空或超过 32767 字节，或端口不在 1 到 65535 之间时返回 `bad_argument`。在 `"player_transfer"` 处理器中返回 `denied`。正在离开的玩家返回 `stale_handle`。 |
| `player_change_server(player, server)` | 按 `network.toml` 中的 ID，通过玩家现有的连接将其送往[群组服](../guide/network.md)中的另一台服务器。发送会排队：发起调用的处理器或回调返回后，会触发 `"player_change_server"`，被取消则不发送。在另一台服务器有位置之前，玩家继续在这里游戏。若没有位置，玩家会留下，并在聊天中得知原因。需要 `player_admin`。 | 服务器不在群组服中时返回 `not_found`。指定此服务器自身时返回 `bad_argument`。在 `"player_change_server"` 或 `"player_transfer"` 处理器中返回 `denied`。正在离开的玩家返回 `stale_handle`。 |
| `player_connection(player)` | 玩家的连接，用于[自定义负载和原始数据包](raw-packets.md)。在 `player_login` 和 `configuration_start` 处理器中，也适用于事件所涉及的、尚未在线的玩家。 | 玩家不在线或正在离开时返回 `stale_handle`。 |
| `connection_player(connection)` | 反向查找，在网络线程上使用：返回当前调用所针对的连接上的玩家，例如自定义负载的发送者。 | 在网络调用之外，或连接进入游戏之前返回 `wrong_phase`。 |

`calcite.experience` 负责换算。`spendable(xp)` 返回玩家可花费的点数，`to_reach(level)` 返回达到某等级所需的点数，`needed(level)` 返回从某等级到下一级所需的点数，`from_points(points)` 返回这些点数对应的 `ExperienceStatus`。`spend(ctx, player, points)` 仅在玩家付得起时扣除点数，并返回是否已扣除。它看不到尚未提交的更改，因此每次调用中对每位玩家只使用一次。`drop_points(ctx, world, at, points)` 会掉落等值的经验球。

传送会触发 `"player_teleport"`，并带有其 `cause`：命令、末影珍珠、紫颂果、传送门或插件。

## 没有客户端的玩家 {#players-without-a-client}

`player_add(world, uuid, name, with)` 创建一个无人操作的玩家，插件需要 `whole_world` 和 `world_write`。`with` 是一个 NBT compound：`at` 是以三个 double 表示的位置，还可以有 `yaw`、`pitch`、皮肤的 `textures` 和 `signature`、`options`（一个 compound，内容与同名操作所接受的相同），以及 `address` 和 `port`，之后 `get_client` 会说玩家来自那里。

这样的玩家与其他玩家一样：在列表和世界中，会成为生物的目标，计入睡眠人数和 `max-players`，但服务器满员时仍能加入。其周围的区块保持加载。由于没有登录，不会检查封禁或白名单。玩家每次都从头开始，除统计信息和进度外，不读取任何已保存的内容。真实玩家可以使用相同的名字，此时 `player_by_name` 和命令会找到先来的那一位。

所有人都会看到玩家加入。`"player_join"` 在调用结束后到来。要将其与其他玩家区分开，请查看[查询](entities.md#looks) `get_client` 的结果中是否有 `made`。

由你的插件给出其 tick，每个 tick 至多一次，否则玩家会静止不动，在空中也是如此：

```calx
@every(1)
pub fn tick_them(ctx: ServerCtx) ! AbiError {
    for player in try ctx.server_players() {
        let entity = try ctx.player_entity(Player { raw: player.player })
        let ok(Tag.Compound(client)) = from_bytes(try ctx.entity_act(entity, "get_client", [])) else continue
        if client.contains("made") { _ = try ctx.entity_act(entity, "tick", []) }
    }
}
```

玩家在该 tick 中下落、游泳和被推动。带有 `forward` 时会行走。`click` 让玩家使用、攻击和挖掘，`options` 设置客户端会自行说明的内容，例如视距，`leave` 让玩家离开。[实体指南](entities.md#acts)列出了每个操作接受的内容。除非你的插件造成摔落伤害，否则玩家不会受到这种伤害，也从不触发 `"player_move"` 或 `"player_slot_change"`，因为它们来自客户端。

当你的插件被关闭或重新加载时，以及热重启之前，这些玩家会离开。同时最多可以有 1,000 个。

## 玩家封禁 {#player-bans}

这些调用需要 `moderation`，并且只能在全局实例的命令和定时回调中运行（在其他地方返回 `wrong_phase`）。它们读取和更改的封禁与 `/ban` 和 `/pardon` 的相同，按 UUID 识别，因此玩家可以离线。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | 在调用返回后封禁玩家。`expires` 以 Unix 毫秒表示，向上取整到整秒，0 表示永久。`reason` 为空时使用服务器自己的原因。 | 名称不是玩家名称、原因超过 4096 字节，或 `expires` 已过去或晚于 9999 年时返回 `bad_argument`。玩家已被封禁，或对其封禁的另一项更改正在等待时返回 `conflict`。 |
| `player_ban_read(uuid)` | 当前生效的封禁，以 NBT 复合标签表示：`entry`、`name`、`source`、`created`，以及有值时的 `expires` 和 `reason`。不包含本次调用中所做的更改。 | 玩家未被封禁时返回 `not_found`。 |
| `player_ban_pardon(uuid, entry)` | 解除 `player_ban_read` 所给 `entry` 令牌对应的封禁，因此插件无法解除它没有见过的封禁。令牌在服务器重启之前有效。 | 玩家未被封禁时返回 `not_found`。令牌属于另一条封禁，或另一项更改正在等待时返回 `conflict`。 |

临时封禁结束后的首次登录会继续进行其他检查，例如白名单。

`/tempban` 将某人封禁若干分钟：

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

在线的玩家会被断开连接，并看到原版的封禁消息。

## 队伍、前缀和管理员等级 {#teams-prefixes-and-operator-levels}

这些调用在区域或全局实例中可用，适用于任何在线玩家。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `team_create(team)` | 如果计分板队伍不存在，则创建一个，随世界保存。需要 `world_write`。 | 名称不是 1 到 16 个 ASCII 字母、数字、点、下划线或连字符时返回 `bad_argument`。 |
| `team_remove(team)` | 移除队伍及其成员关系。需要 `world_write`。 | 名称无效时返回 `bad_argument`。 |
| `team_format(team, color, prefix, suffix)` | 设置队伍的颜色（0 到 15，或 -1 表示重置），以及成员名称前后的标记。其他队伍选项保持不变。队伍不存在时忽略。需要 `world_write`。 | 名称无效、颜色超出范围，或前缀、后缀超过 256 字节时返回 `bad_argument`。 |
| `player_set_team(player, team)` | 将玩家移入某个队伍，传入 `""` 时将其移出所在队伍。队伍不存在时忽略。需要 `world_write`。 | 名称无效时返回 `bad_argument`。玩家不在线时返回 `stale_handle`。 |
| `player_set_prefix(player, prefix)` | 在聊天、玩家列表和玩家头顶的标签中，于玩家名称前显示标记，直到用 `""` 清除。它既不改变队伍，也不改变签名聊天。需要 `virtual`。 | 超过 256 字节时返回 `bad_argument`。`stale_handle`。 |
| `player_set_prefix_layer(player, prefix)` | 作用相同，用于 `[AFK]` 等临时前缀，与基础前缀分开保存。最新的层放在旧层和基础前缀之前。更新某一层时保留其位置，传入 `""` 只清除本插件的层。玩家断开连接，或插件卸载或重载时，层会消失。需要 `virtual`。 | 超过 256 字节时返回 `bad_argument`。`stale_handle`。 |
| `player_prefix(player)` | 插件给玩家设置的前缀（包括各层），以 NBT 文本组件表示。不包括队伍和仍在排队的更改。 | `stale_handle`。 |
| `player_set_suffix(player, suffix)` | 在聊天和玩家列表中，将标记文本显示在玩家名字之后，位于其队伍添加的内容之后。头顶标签是名字上方独立的一行，因此在那里它紧跟在前缀之后。它既不更改队伍，也不更改已签名的聊天。同一时间只显示一个插件的后缀：最后设置的会替换其他插件的，而 `""` 只清除本插件的后缀。需要 `virtual`。 | 超过 256 字节，或含有换行符等控制字符时返回 `bad_argument`。`stale_handle`。 |
| `player_suffix(player)` | 插件给玩家设置的后缀，为 NBT 文本组件。不包含队伍的内容和仍在队列中的更改。 | `stale_handle`。 |
| `player_set_op_level(player, level)` | 授予玩家 0 到 4 的管理员等级，直到该等级被清除、玩家断开连接或插件卸载。不修改 `ops.json`。需要 `session_op`。 | 不在 0 到 4 之间时返回 `bad_argument`。`stale_handle`。 |
| `player_clear_op_level(player)` | 移除插件设置的管理员等级，恢复为玩家保存的等级。需要 `session_op`。 | `stale_handle`。 |

`session_op` 在清单申请后即授予，除非管理员拒绝。设为 `require-trusted-plugins=true` 时，它需要在 `plugins/capabilities.toml` 中用 `grant` 授予，`trusted-plugins` 中的插件也不例外。见[能力](capabilities-and-budgets.md#capabilities)。

前缀和后缀会一直保留，直到被清除、玩家离开或插件被禁用，插件重新加载后仍然保留。热重启也会使它们消失，而且之后不会触发 `"player_join"`。因此，请在玩家加入时、在 `"hot_restart_adopt"` 中以及每次玩家等级变化时设置这两项。设置与现有内容相同的值不会发送任何东西。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## 临时盟友 {#temporary-allies}

从 API 1.112 起，拥有 `world_write` 的插件可让所在区域的玩家与记分板上的队伍暂时结盟。例如，`ctx.player_set_ally_rule(player, "camp:visit", "keepers")` 可以让守卫放行访客。游戏在选择目标、横扫攻击等需要判断盟友的场合，会把该队伍的生物和盔甲架视为盟友。大多数正在追击该玩家的生物会放弃追击。玩家攻击它们时，它们不会还手。玩家的宠物不享有停战。玩家的队伍、PvP 和直接伤害规则不变。若队伍不存在，规则要等到出现同名队伍后才生效。

键必须位于插件的命名空间内，最长 128 字节。复用键会替换规则。每名玩家同时最多有四条规则，由所有插件共享，添加第五条会返回 `budget_exceeded`。以后的版本可能会放宽。`player_ally_rules(player)` 以网络格式的 NBT 复合标签返回本插件的规则，例如 `{"camp:visit": {team: "keepers"}}`，也包括本次调用中待提交的更改。以后的版本可能会增加字段。`player_remove_ally_rule(player, key)` 移除一条规则。调用失败时会丢弃本次更改。玩家断开连接、插件停止或重载、服务器重启时规则失效。

## 记分板、名单与设置 {#the-scoreboard-the-lists-and-the-settings}

这些调用需要 API 1.193 的清单。更改在调用结束后生效，在此之前读取不到。更改只能在全局实例中进行，`access_read` 和 `server_settings` 也可以在区域中使用。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `scoreboard_read()` | 以游戏保存的 NBT 返回世界的记分板：`Objectives`、`PlayerScores`、`DisplaySlots` 和 `Teams`。仅限拥有 `whole_world` 的插件。 | 其他插件返回 `wrong_phase`。 |
| `scoreboard_change(changes)` | 按顺序执行一组更改，不在聊天中提示。每一项是带有下表中某个 `op` 的 compound。需要 `world_write`。 | 不是 compound 列表时返回 `bad_layout`。 |
| `access_read(list)` | 按 `AccessList` 返回管理员、白名单、玩家封禁或 IP 封禁。需要 `moderation`。 | 其他名单返回 `bad_argument`。 |
| `access_change(list, entry, add)` | 添加一项（已有则替换）或将其移除，并保存名单。`uuid` 或 `ip` 说明是谁的。不会通知或断开任何人。需要 `moderation`。 | 没有有效的 `uuid` 或 `ip` 时返回 `bad_argument`。 |
| `server_settings()` | 服务器当前使用的设置，按 `server.properties` 中的名称。 | |
| `server_set_setting(name, value)` | 更改一项设置并写入 `server.properties`。需要 `console`。 | 需要重启才能更改时返回 `not_found`。值不允许时返回 `bad_argument`。 |

更改中没有写的内容保持不变，不存在的记分项或队伍会被创建。空 compound 会去掉 `format` 或分数的 `display_name`。

| `op` | 字段 |
| --- | --- |
| `objective` | `name`、新建时的 `criteria`、`display_name`、`hearts`、`auto_update`、`format` |
| `remove_objective` | `name` |
| `display` | `slot`，例如 `sidebar`，以及 `objective`，为空则不显示 |
| `score` | `holder`、`objective`、`value`、`display_name`、`format`，以及用 `locked` 0 解锁 trigger |
| `reset` | `holder` 和 `objective`，为空则为全部 |
| `team` | `name`、`display_name`、`prefix`、`suffix`、`color`（0 到 15，-1 表示无）、`friendly_fire`、`see_friendly_invisibles`，以及按游戏编号的 `name_tags`、`death_messages` 和 `collision`（0 为始终，1 为从不） |
| `remove_team` | `name` |
| `join` | `holder` 和队伍的 `name` |
| `leave` | `holder` |

## 标题、饥饿值与成书 {#titles-food-and-books}

这些调用需要 API 1.1 清单，作用于调用方区域中的玩家。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | 依次发送显示时长（以刻为单位）、副标题和标题。各行是 NBT 文本组件。空字节使该行保持原样。 | 时长为负、各时长之和超过 2,147,483,647，或某一行不是文本组件时返回 `bad_argument`。 |
| `player_clear_title(player, reset)` | 清除两行；`reset` 为 true 时，还会将时长恢复为客户端自己的值。 | `out_of_region`、`stale_handle`。 |
| `player_set_time(player, mode, ticks)` | 向该玩家显示其专属的时间：1 将其固定在 `ticks`，2 使其比世界时间快 `ticks`，0 恢复为世界时间。持续到玩家离开、服务器重启或插件重新加载。 | 其他模式，或模式 1 中 `ticks` 小于 0 时返回 `bad_argument`。`out_of_region`、`stale_handle`。 |
| `player_set_weather(player, weather)` | 向该玩家显示其专属的天气：0 晴天，1 下雨，2 雷暴，-1 为世界天气。持续时间相同。 | 其他值返回 `bad_argument`。`out_of_region`、`stale_handle`。 |
| `player_food(player)` | 一个 `FoodStatus`：`food`（0 到 20）和 `saturation`（0 到 `food`），包含本次调用中此前所做的更改。 | `out_of_region`、`stale_handle`。 |
| `player_set_food(player, food, saturation)` | 设置这两个值并通知客户端。消耗度保持不变。需要 `world_write`。 | 超出上述范围时返回 `bad_argument`。 |
| `player_open_book(player, book)` | 在玩家的屏幕上打开一本成书，但不把书交给玩家。`book` 是一个 NBT 物品堆。客户端不会告知翻页或关闭书本，因此需要玩家确认时请使用[对话框](virtual-objects.md)。需要 `virtual`。 | 物品堆不是带有 `written_book_content` 的 `minecraft:written_book`，或超过 1 MiB 时返回 `bad_argument`。 |

用 `calcite.books` 中的 `WritableBook` 和 `WrittenBook` 编辑独立的副本。这个例子用 `.signed` 生成一份签名副本。草稿仍只有一页，玩家看到的成书有两页。打开书需要 `virtual`。客户端不会通知服务器玩家何时翻页。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

两种类型都用 `.read(ctx, item)` 从 `ItemEdit` 复制书本数据。`.write(ctx, mut item)` 先验证书本，再修改编辑器。`.build(ctx)` 创建新的书本物品堆。要为玩家自己的书与笔签名，请对 `WrittenBook` 调用 `.sign(ctx, mut item)`。物品会变成成书，并保留名称、描述和其他数据。对书与笔调用 `.write` 会返回 `bad_argument`。`.set_page` 的页码从 1 开始。

`BookText` 包含原始字符串 `raw` 和可选的过滤后字符串 `filtered`。`BookPage` 的这两个字段都使用 NBT 文本组件。未签名的书最多有 100 页，每页最多 1024 个 UTF-16 代码单元。成书标题最多 32 个代码单元，`generation` 的范围是 0 到 3。服务器会验证成书中带格式的书页。

`player_post_effects` 按顺序读取客户端对世界应用的着色器列表。`player_set_post_effects` 接受一组 ID，`player_change_post_effect` 接受一个 ID 和一个标记。两者均返回列表是否改变。传入空列表可清除所有效果。客户端通常在刻末收到更改。`player_resend_post_effects` 会在调用成功后请求重新发包。更改或重发需要 `world_write`。

使用无名的 NBT 字符串列表，最多 1,024 个 ID，补全命名空间前后均不得超过 1 MiB。每个完整 ID 最长 32,767 个 ASCII 字节。NBT 格式错误返回 `bad_layout`，无效的 ID 或超限的列表返回 `bad_argument`。如果保存的列表已超限，读取、修改单项或重发时返回 `budget_exceeded`。仍可替换或清空整个列表。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## 只发给一名玩家的声音和粒子 {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` 和 `player_particles(player, particle, at, spread, count, speed)` 只发送给该玩家，位置是其所在世界中的一个点，无论距离多远。[世界和方块](worlds-and-blocks.md#sounds-and-particles)中的 `world_play_sound` 和 `world_particles` 发送给某个点附近的所有人，错误也列在那里。要显示带选项的粒子，例如彩色粉尘，请将该玩家传给 `particle_show`。

## 装备加成 {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` 根据玩家的穿戴给予效果。它只能在 `"player_equipment_changed"` 处理函数中使用，需要 `world_write`。`rows` 是一个 NBT 复合标签，由效果 ID 和 0 到 255 的放大等级组成，会取代插件之前给予的内容。空复合标签会移除加成。

- 最多八个效果，可选 `speed`、`haste`、`strength`、`jump_boost`、`resistance`、`fire_resistance`、`water_breathing`、`night_vision`、`slow_falling` 和 `dolphins_grace`，每个前面都要加上 `minecraft:`。
- 装备变化、玩家死亡或断开连接，以及插件重载时，这些效果会结束。它们从不保存。
- 在其他处理函数中返回 `wrong_phase`，玩家不是事件中的玩家时返回 `denied`，`revision` 过旧或事件带有 `unavailable` 时返回 `conflict`，使用其他效果或放大等级时返回 `bad_argument`。

SDK 的[装备辅助函数](inventories.md#equipment-sets-and-stats)根据套装加成构建 `rows`。

## 临时皮肤 {#temporary-skins}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `player_skin(player)` | 其他人看到的皮肤，以 NBT 复合标签表示，带有字符串 `value`，可能还有 `signature`；默认皮肤为空复合标签。不包含仍在排队的更改。 | `stale_handle`。 |
| `player_set_skin(player, skin)` | 显示另一套皮肤，格式相同。每个插件有一层，最新的在最上面。需要 `virtual`。 | `value` 超过 8192 字节、`signature` 超过 1024 字节、`value` 不是带有 `SKIN` 的 base64 纹理属性，或纹理不在 `textures.minecraft.net` 上时返回 `bad_argument`。 |
| `player_reset_skin(player)` | 只移除本插件的层。需要 `virtual`。 | `stale_handle`。 |

账号不会改变；玩家断开连接，或插件卸载或重载时，层会消失。其他人要稍后才能看到新皮肤，因为服务器限制重新发送皮肤的频率。玩家本人在重生或切换维度后看到它。如果纹理的签名未通过验证，客户端可以拒绝该纹理。

`kit.player_head(ctx, player)` 以物品堆的 NBT 形式返回一个玩家头颅，带有其他人看到的皮肤。

在 [live 实例](live-instance.md#players)中，这些调用对所有玩家都有效，`live_player` 等函数则立即生效。

参考文档（英文）：[player](../../../../../docs/plugins/api/player.md)。
