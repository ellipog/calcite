---
title: 玩家
description: 查找玩家、读取玩家所在的位置，以及向玩家发送消息、传送和更改玩家。
---

# 玩家

插件用 `Player` 句柄指代玩家。处理函数从事件中获取句柄（`e.player("player")`），`server_players`、`player_by_name` 和 `player_by_uuid` 可以查找玩家。一个句柄代表一次会话：玩家离开后，`player_online` 返回否，其他调用以 `stale_handle` 失败。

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

更改会排入队列，在处理函数返回时按顺序应用。同一调用中之后的读取已能看到这些更改，因此在 `player_set_game_mode` 之后，`player_game_mode` 立即返回新模式。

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

## 读取玩家 {#reading-a-player}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `player_location(player)` | 一个 `Location`：世界句柄、`x`、`y`、`z`、`yaw` 和 `pitch`。 | `out_of_region`、`stale_handle`。 |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`、`GAME_MODE_CREATIVE`、`GAME_MODE_ADVENTURE` 或 `GAME_MODE_SPECTATOR`。 | `out_of_region`、`stale_handle`。 |
| `player_abilities(player)` | 一个 `Abilities`：`flags`（1 无敌，2 正在飞行，4 可以飞行，8 创造模式：瞬间破坏方块，不消耗物品）、`fly_speed` 和 `walk_speed`。 | `out_of_region`、`stale_handle`。 |
| `player_experience(player)` | 返回回调开始时已确认的 `ExperienceStatus`，包含等级 `level`、经验条比例 `progress` 和已保存的总值 `total`（`XpTotal`）。不包括 `player_give_experience` 尚未提交的更改。 | 无法获取快照时返回 `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_advancement_done(player, id)` | 玩家是否已完成 `minecraft:story/root` 等进度。仅当进度存在但尚未完成时返回 `false`。 | ID 格式无效时返回 `bad_argument`，进度不存在时返回 `not_found`。无法获取快照时返回 `wrong_phase`。`out_of_region`、`stale_handle`。 |
| `player_entity(player)` | 玩家的 `Entity`，用于 `entity_snapshot`。重生、切换世界或离开会使其失效。 | 玩家的实体存在之前返回 `unsupported`。`out_of_region`、`stale_handle`。 |
| `player_inventory(player)` | 玩家的物品栏，在本次调用内有效。见[物品栏](inventories.md)。 | `out_of_region`、`stale_handle`。 |
| `player_selected_slot(player)` | 玩家当前选中的快捷栏槽位索引，范围为 `0` 到 `8`（与 `player_inventory` 的快捷栏槽位一致）。 | `out_of_region`、`stale_handle`。 |
| `player_merchant(player)` | 玩家打开的交易界面对应的 `Merchant`：商人的 `entity`、村民的交易经验 `xp` 和等级 `level`，以及 `flags`（1 表示是村民而不是流浪商人；2 表示有工作站点）。流浪商人的 `xp` 和 `level` 为 0。 | 没有打开交易界面时返回 `not_found`。`out_of_region`、`stale_handle`。 |

## 更改玩家 {#changing-a-player}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `player_send(player, text, overlay)` | 发送一条系统消息，`overlay` 为 true 时改为在快捷栏上方显示一行。`text` 是 NBT 文本组件，可由 `Text.component` 生成。`tell` 对其进行了封装。 | `text` 不是 NBT 时返回 `bad_layout`，不是文本组件或超过 1 MiB 时返回 `bad_argument`。玩家正在离开时返回 `stale_handle`。 |
| `player_teleport(player, to)` | 将玩家移动到某个 `Location`。在本区域内会立即完成。否则在目标处的区块加载后，将玩家移交给目标所在的区域。需要 `world_write`。 | 坐标、yaw 或 pitch 不是有限值，或 X、Z 不在 -30,000,000（含）到 30,000,000（不含）之间，或 Y 不在 -20,000,000（含）到 20,000,000（不含）之间时，返回 `bad_argument`。`to.world` 不是世界时返回 `bad_handle`。世界未加载时返回 `stale_handle`。 |
| `player_teleport_cost(player, to, levels)` | 将消耗 `levels` 级经验的传送请求加入队列。需要 `world_write`。费用为零时与 `player_teleport` 相同。付费传送会再次检查等级并且只在到达时扣费。允许在指定世界内更改坐标。传送取消、目标世界改变、目标区块未加载或移动时等级不足均不扣费。 | 除 `player_teleport` 的错误外，费用为负时返回 `bad_argument`，请求时等级不足返回 `denied`，无法获取经验快照时返回 `wrong_phase`。 |
| `player_set_game_mode(player, mode)` | 更改游戏模式，与 `/gamemode` 相同。需要 `player_admin`。 | 模式未知时返回 `bad_argument`。 |
| `player_heal(player, amount)` | 调用成功后为本区域内仍存活的玩家恢复生命值，不超过当前上限。需要 `world_write`。变化通过普通生命值数据包发送。可以从 `item_consumed` 调用。 | 负数或非有限数值返回 `bad_argument`。不会复活已死亡的玩家。 |
| `player_give_experience(player, points)` | 调用成功后为本区域内仍存活的玩家增加经验值，与 `/xp add <玩家> <点数> points` 相同：等级、经验条和总量会更新并重新发送给客户端。负数 `points` 会扣除经验值，最低到 0。需要 `world_write`。 | 玩家不在此处或没有实体时返回 `stale_handle` 或 `not_found`。 |
| `player_merchant_reset(player)` | 为玩家打开了交易界面的村民重新生成交易，方式与原版按职业和等级生成村民的首批交易相同，并连同价格显示给玩家。在调用返回时应用，前提是界面仍然打开。需要 `world_write`。哪些村民可以重置由插件决定：先读取 `player_merchant`。 | 没有打开交易界面时返回 `not_found`。流浪商人的返回 `bad_argument`。 |
| `player_set_abilities(player, abilities)` | 更改玩家能力并发送给客户端。需要 `player_admin`。 | flags 大于 15、不可飞行却在飞行，或速度不在 0 到 1 之间时返回 `bad_argument`。 |
| `player_kick(player, reason)` | 以某个原因断开玩家的连接。 | `unsupported`。 |
| `player_transfer(player, server, port)` | 将玩家发送到另一台服务器，与 `/transfer` 相同。发送会排队：发起调用的处理器或回调返回后，`"player_transfer"` 会像 `/transfer` 时一样触发，被取消则不发送。调用方在自己的 `"player_transfer"` 处理器中看到结果。需要 `player_admin`。 | `server` 为空或超过 32767 字节，或端口不在 1 到 65535 之间时返回 `bad_argument`。在 `"player_transfer"` 处理器中返回 `denied`。正在离开的玩家返回 `stale_handle`。 |
| `player_connection(player)` | 玩家的连接，用于[自定义负载和原始数据包](raw-packets.md)。在 `player_login` 和 `configuration_start` 处理器中，也适用于事件所涉及的、尚未在线的玩家。 | 玩家不在线或正在离开时返回 `stale_handle`。 |

宿主尚未实现：`player_kick`。它返回 `unsupported`。

## 玩家封禁 {#player-bans}

在全局命令和定时回调中，拥有 `moderation` 权限的插件可用 `player_ban_create` 按 UUID 封禁玩家。临时封禁到期后的首次登录会继续进行其余的访问检查。用 `player_ban_read` 读取当前生效的封禁，再将其条目令牌传给 `player_ban_pardon`，仅在该条封禁仍然生效时解除。

## 队伍、前缀和管理员等级 {#teams-prefixes-and-operator-levels}

这些调用在区域或全局实例中可用，适用于任何在线玩家。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `team_create(team)` | 如果计分板队伍不存在，则创建一个，随世界保存。需要 `world_write`。 | 名称不是 1 到 16 个 ASCII 字母、数字、点、下划线或连字符时返回 `bad_argument`。 |
| `team_remove(team)` | 移除队伍及其成员关系。需要 `world_write`。 | 名称无效时返回 `bad_argument`。 |
| `team_format(team, color, prefix, suffix)` | 设置队伍的颜色（0 到 15，或 -1 表示重置），以及成员名称前后的标记。其他队伍选项保持不变。队伍不存在时忽略。需要 `world_write`。 | 名称无效、颜色超出范围，或前缀、后缀超过 256 字节时返回 `bad_argument`。 |
| `player_set_team(player, team)` | 将玩家移入某个队伍，传入 `""` 时将其移出所在队伍。队伍不存在时忽略。需要 `world_write`。 | 名称无效时返回 `bad_argument`。玩家不在线时返回 `stale_handle`。 |
| `player_set_prefix(player, prefix)` | 在聊天、玩家列表和玩家头顶的标签中，于玩家名称前显示标记，直到用 `""` 清除。它既不改变队伍，也不改变签名聊天。需要 `virtual`。 | 超过 256 字节时返回 `bad_argument`。`stale_handle`。 |

用 `player_prefix(player)` 可从玩家快照中读取当前生效的插件前缀，返回 NBT 文本组件。不包括计分板队伍格式或仍在排队的改动。需要 `[AFK]` 等临时前缀时，请用 `virtual` 能力调用 `player_set_prefix_layer(player, prefix)`。新加的层放在旧层和基础前缀之前。更新时保留位置，传入 `""` 只清除自己的层。玩家断线、插件卸载或成功重载时会移除临时层。
| `player_set_op_level(player, level)` | 授予玩家 0 到 4 的管理员等级，直到该等级被清除、玩家断开连接或插件卸载。不修改 `ops.json`。需要 `session_op`。 | 不在 0 到 4 之间时返回 `bad_argument`。`stale_handle`。 |
| `player_clear_op_level(player)` | 移除插件设置的管理员等级，恢复为玩家保存的等级。需要 `session_op`。 | `stale_handle`。 |

`session_op` 从不在申请后授予，即使是受信任的插件也不例外。由管理员在 `plugins/capabilities.toml` 中授予。

## 标题、饥饿值与成书

ABI 1.1 中，`player_send_title` 依次发送显示时长（以刻为单位）、副标题和标题。文本使用 NBT 文本组件；传入空字节序列将保留该行。`player_clear_title` 清除两行，也可恢复默认时长。

`player_food` 返回饥饿值（0 到 20）和饱和度（0 到当前饥饿值），包括本次调用中的修改。`player_set_food` 需要 `world_write`，会同步客户端，但不会修改消耗度。

具备 `virtual` 能力时，`player_open_book` 可打开以 NBT 物品形式提供的成书，不改变玩家物品栏。客户端不会发送翻页或关闭通知。若需要玩家确认操作，请使用[对话框](virtual-objects.md)。

## 临时皮肤

用 `player_skin` 读取上次快照中可见的皮肤纹理，用 `player_set_skin` 临时更换外观。玩家本人可能要等到重生或切换维度后才能看到变化。`player_reset_skin` 只会移除当前插件设置的纹理层。

参考文档（英文）：[player](../../../../../docs/plugins/api/player.md)。
