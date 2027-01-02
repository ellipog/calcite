---
title: 提供者
description: 插件如何针对某个目标接管一个游戏系统，如权限检查或地形。
---

# 提供者

提供者是插件可以接管的游戏系统：权限检查、地形生成、生物 AI 等。插件通过 `@override` 函数声明接管某个提供者。之后，服务器对该系统执行的每项操作都会调用这个函数，传入操作 ID 和以字节表示的输入，并使用函数返回的字节。

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:, ops:, stages:)` 用于 `fn(ctx, op: u32, input: List<u8>) -> List<u8>`，该函数也可以以 `AbiError` 失败。`op` 是下表中的操作 ID，`input` 是其余的输入。`target` 是声明覆盖的范围，如 `minecraft:overworld`，默认为 `*`，即全部。`replace: true` 表示替换该系统。不带它的声明是包装，包装在该系统之前运行，并用 `provider_call_next` 把每项操作传下去。`"permissions"` 和 `"auth"` 不接受包装，`"worldgen"` 只对 `stages:` 中指定的区块阶段接受包装，见[世界生成](worldgen.md)。不允许的包装会失败，插件因此无法加载。`ops:` 把 `"combat"`、`"block_rules"`、`"fluid_rules"`、`"loot"`、`"pathfinding"`、`"spawning"` 或 `"trades"` 声明限制在部分操作上，见[战斗](#combat)。

声明提供者需要 `providers` 能力。设为 `require-trusted-plugins=true` 时，管理员必须信任该插件或授予该能力：

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## 谁胜出 {#who-wins}

多个插件对同一系统和目标声明时，`priority` 最高者胜出，其次是先加载的插件。对于 `"permissions"`、`"worldgen"`、`"mob_ai"`、`"combat"` 和 `"block_rules"`，管理员可以在 `plugins/overrides.toml` 中指定胜出者：

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

针对某个维度的指定优先于 `*` 的指定。如果指定的插件没有相应声明，会记录日志并忽略该指定。有一种例外。如果 `permissions` 指定的插件 ID 有效，但没有插件接管权限，Calcite 会采用与权限插件被停用时相同的限制。如果启动时出现这种情况，Calcite 会在日志中记录警告。更正指定的插件 ID 后，请重启服务器。如果有其他插件接管权限，仍按优先级选择。Calcite 在启动时检查此设置，重载的插件接管、继续管理或放弃权限管理时也会检查。

已替换过某个世界部分区块的 `"worldgen"` 声明，优先于优先级更高的其他声明。如果 `plugins/overrides.toml` 在那里指定了其他插件，则在清除该世界的生成器列表之前，服务端不会启动。见[世界生成](worldgen.md)。

## 调用 {#calls}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | 声明。`@override` 会在插件加载时替你完成。 | 没有 `providers` 时返回 `missing_capability`。宿主不路由的提供者、没有 `worldgen` 功能时的 `"worldgen"`，没有 `feature_types` 功能时的 `"feature"`，对原版类型的 `"feature"` 声明，对 `*` 或没有 goal 选择器或 Brain 的类型的 `"mob_ai"` 声明，对 `*` 或不是生物的类型的 `"pathfinding"` 或 `"physics"` 声明，目标不是 `*`、`minecraft:player` 或生物类型的 `"combat"` 声明，对 `*` 的 `"block_rules"` 声明，以 `*` 或服务器从不询问的表为目标的 `"loot"` 声明，或目标不在其所在小节列出范围内的 `"spawning"`、`"fluid_rules"`、`"recipes"` 或 `"trades"` 声明，返回 `unsupported`。没有 `auth` 能力时的 `"auth"`，或者管理员没有为其设置 `local:identity` 的插件声明 `local:identity`，返回 `denied`。`"permissions"`、`"auth"`、`"worldgen"` 或 `"feature"` 的包装，目标不是命名空间 ID 的 `"feature"`，目标不是全部的 `"permissions"`，目标既不是全部也不是 `local:identity` 的 `"auth"`，目标既不是 `*` 也不是命名空间 ID 的 `"worldgen"` 或 `"combat"`，或目标不是命名空间 ID 的 `"mob_ai"`、`"pathfinding"`、`"physics"`、`"block_rules"`、`"loot"` 或 `"recipes"`，返回 `bad_argument`。对同一目标的第二个声明，或已有插件声明 `"auth"` 时再次声明它，返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `worldgen_claim(target, mode, priority, stages)` | 声明。包装或替换掩码 `stages` 中的世界生成阶段。`@override` 上的 `stages:` 会替你完成。 | 见[世界生成](worldgen.md#when-it-runs)。 |
| `provider_call_next(provider, input)` | 下一层以 `input` 运行当前操作的输出。`provider` 是本次调用所针对的声明。见[包装](#wraps)。 | 在该声明自己的调用之外调用，在 `"mob_ai"` 的 `goal` 调用中调用，或在同一个操作中第二次调用，返回 `wrong_phase`。在 `"mob_ai"` 和 `"block_rules"` 操作中，`provider_call_next` 和 `provider_call_vanilla` 各可运行一次。在其他提供者的操作中，两者只能运行其中一个，且只能运行一次。在调用中指定的不是它自己的声明，或下一层的插件已被禁用，返回 `stale_handle`。`"permissions"`、`"auth"` 或存储声明返回 `unsupported`。输入不是该操作的完整输入时返回 `bad_layout`。`"loot"`、`"pathfinding"`、`"recipes"`、`"spawning"`、`"trades"` 和 `"worldgen"` 只接受该操作自己的输入，且不得修改。超过深度上限返回 `denied`。按[包装](#wraps)所述返回 `budget_exceeded` 或 `service_failed`，以及下一层自己的错误。 |
| `provider_call_vanilla(provider, input)` | 原版对当前操作的输出，跳过链中其余的层。 | 与 `provider_call_next` 相同，但没有来自下一层的错误。 |
| `provider_claim_ops(provider, ops)` | 无。按[战斗](#combat)所述，把 `"combat"`、`"block_rules"`、`"fluid_rules"`、`"loot"`、`"pathfinding"`、`"recipes"`、`"spawning"`、`"trades"` 或 `"worldgen"` 声明限制在 `ops` 指定的操作上，每个操作为 `1 << op`。`@override` 上的 `ops:` 会替你调用它，只有 `"worldgen"` 需要自行调用。 | 其他提供者的声明返回 `unsupported`。不是声明的句柄返回 `bad_handle`。0 或该提供者没有的操作位返回 `bad_argument`。其他插件的声明返回 `stale_handle`。加载之后调用返回 `wrong_phase`。 |
| `permission_invalidate()` | 无。所有缓存的权限答复失效，在线玩家会收到新的命令树。在玩家的等级变化后调用。 | 除非本插件是正在使用的权限提供者，否则返回 `denied`；在权限检查期间调用也返回 `denied`。 |
| `goal_remove(target, selector, goal, priority)` | 无。按[生物 goal](#mob-goals) 所述，从某种生物的 goal 中移除一个 goal。 | 没有 `providers` 时返回 `missing_capability`。没有任何原版 goal 使用的名字返回 `not_found`。不由 goal 驱动的生物类型（如村民）返回 `unsupported`。0 和 1 以外的选择器、`*` 或不是命名空间 ID 的目标、小于 -1 的优先级，返回 `bad_argument`。已被之前的修改覆盖的 goal 返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `goal_move(target, selector, goal, priority, to)` | 无。把该 goal 的优先级改为 `to`。 | 与 `goal_remove` 相同，另外小于 0 的 `to` 返回 `bad_argument`。 |
| `goal_add(target, selector, priority, flags, every_tick)` | goal 的句柄，即它的 `goal` 调用的目标。`@goal` 会在插件加载时替你完成。 | 与 `goal_remove` 相同但没有 `not_found`，另外小于 0 的优先级或不是 1、2、4、8 之和的 flags 返回 `bad_argument`。 |
| `path_malus_set(target, path_type, malus)` | 无。按[路径代价](#path-costs)所述，设置某种生物对某个路径类型的惩罚值。 | 没有 `providers` 时返回 `missing_capability`。不是生物的类型返回 `unsupported`。`*` 或不是命名空间 ID 的目标、不存在的路径类型、非有限或小于 -1 的惩罚值，返回 `bad_argument`。已被之前的修改设置的惩罚值返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `path_block_type_set(state, path_type)` | 无。给一个方块状态指定路径类型。 | 没有 `providers` 时返回 `missing_capability`。没有任何方块拥有的状态，或方块自身不可能有的路径类型，返回 `bad_argument`。已被之前的修改指定类型的状态返回 `conflict`。加载之后调用返回 `wrong_phase`。 |

## 身份验证 {#authentication}

只有一个具备 `providers` 和 `auth` 权限的插件可以用替换模式声明 `auth`。空目标或 `*` 只处理离线模式的直连登录。在同一台机器上验证玩家身份的桥接程序应使用 `local:identity`。

要启用此功能，请在 `calcite.properties` 中将插件 ID 加入 `trusted-plugins`，并将 `local-identity-provider` 设为同一 ID。留空即禁用。在 `calcite.properties` 中保留 `velocity-forwarding=false`，在 `server.properties` 中设置 `online-mode=true`。将 `server-ip` 留空或设为 `127.0.0.1` 或 `0.0.0.0`。Calcite 必须直接监听端口，不能经过代理或网关，也不能接管已有的监听套接字。提供者已启用且 Java 的 TCP 端口已知时，`server_started` 通过 `game_port` 提供端口号。

只有名称以句点（`.`）开头、来源为 `127.0.0.1` 或其映射到 IPv6 的地址且源端口非零的连接才走这条路径。普通 Java 登录仍由 Mojang 验证。本地登录时，`login` 会增加 `bridge=1`、`bridge_id` 和 `peer_port`。请根据桥接程序已验证的会话核对一次性的 `bridge_id`、名称和源端口。仅凭回环地址无法确认身份。

返回前用 `connection` 调用 [`auth_complete`](api/net.md#auth_complete)，或返回 1，在后续全局回调中使用 `token`。接受登录时，传入包含 `name`、`uuid`（四个整数）和 `properties` 列表的无名 NBT 复合标签。本地档案的名称必须与登录名完全一致，UUID 的高 64 位必须为零，低 64 位必须非零。拒绝时会发送指定的 `reason`。没有决定、出错或超时都会导致这两种登录被拒绝。提供者不可用时，本地登录也会被拒绝。封禁、白名单、人数上限和重复登录检查仍然生效。

`calcite.properties` 中的 `plugin-auth-timeout-ticks` 默认为 100 个刻（20 TPS 时为五秒）。延期不会延长正常的登录期限。

如果已通过验证的本地玩家因白名单限制而无法加入，Calcite 可以向控制台和有权添加玩家的用户提示 `/whitelist add .Guest#0123456789abcdef`。点击提示会填入命令，请核对名称后再发送。常规权限检查和 `command_preprocess` 仍然生效。批准后，请玩家重新连接。

申请使用的名称必须以 `.` 开头，后接 1 至 15 个 ASCII 字母、数字、下划线或连字符。内存中最多保留 64 个申请，每个申请有效期为五分钟。后缀标识单次申请。`/whitelist add .Guest` 也可以指定唯一匹配的有效申请或已连接且通过验证的访客。仅有缓存的名称无法获批。`/whitelist remove .Guest` 匹配白名单中的完整名称，忽略大小写，按字面匹配标点符号。匹配到多个名称时命令会失败。

只有已通过验证且没有 Java 聊天会话的本地桥接程序才能通过 `calcite:local_chat_v1` 发送非空白的 UTF-8 纯文本（1–256 个 UTF-16 代码单元）。它不能指定命令、发送者或签名。消息仍会经过常规的聊天拒绝检查、过滤、`player_chat` 和反垃圾消息检查。转发的聊天默认带有 `[桥接]` 标记（在 `calcite.properties` 中设置 `local-identity-chat-tag=false` 可隐藏），不附带 Java 玩家签名。

## 权限检查 {#permission-checks}

`"permissions"` 提供者负责答复每一次 `permission_check`，无论来自插件还是原版命令。操作 0（`check`）先收到以小端序 `u64` 表示的玩家句柄，然后是 UTF-8 编码的节点。它返回一个字节：1 表示授予，0 表示拒绝，2 表示无意见，此时使用该节点的默认值。

检查期间，提供者只能读取被检查的玩家：`player_location` 和 `player_game_mode` 只对该玩家作答，其他玩家的句柄为 `stale_handle`。检查结果会在该区域中缓存到本游戏刻结束。如果提供者已用掉本游戏刻预算的 90%，或检查失败，则拒绝该节点，而不使用其默认值。如果权限提供者被停用，或指定的插件 ID 有效但没有插件接管权限，则在服务器重启或其他插件接管之前，只有 4 级管理员保留原本开放的节点。在 `calcite.properties` 中设置 `plugin-permission-fallback=true` 可改用各节点的默认值。默认值为 `nobody` 的节点仍不授予任何人。

## 生物 AI {#mob-ai}

`"mob_ai"` 提供者替换一种生物的 AI，或按[包装](#wraps)所述包装它。目标是该类型的 ID，如 `minecraft:zombie`。对于由 goal 驱动的生物，这个 AI 就是它的 goal；对于村民或猪灵等 Brain 生物，则是它的 Brain 刻。本页提到生物的 goal 运行时，对 Brain 生物而言就是它的 Brain 运行。原版仍负责移动该生物、操控它的载具，并运行由 goal 驱动的生物的感知。末影龙不能声明。

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

每个游戏刻，提供者会为它声明的每个生物收到两次调用：

- `sense`，op 0，在任何实体移动之前调用，传入该生物的 `EntitySnapshot`。它只读取：它看到的生物是本游戏刻的 `sense` 调用开始时的状态，任何会改变内容的函数都返回 `wrong_phase`。它返回的数据（最多 4 KiB）会交给 `act`。在 Wasmtime 上，或在沙箱中从源码构建时，`sense` 可能在工作线程上运行，所用的是按加载时的注册新建的独立实例或堆，而不是插件正在使用的内存，因此 `act` 需要从它得到的一切都必须放在它的返回值中，它的随机数也必须来自 `random_u64`，而不是语言自带的随机数。
- `act`，op 1，在该生物自己的回合开始时调用，传入它此刻的快照，后接 `sense` 返回的数据。下面的命令只在调用成功时生效，并且每种命令只有最后一次生效，所以在一次 `act` 中先调用 `mob_stop` 再调用 `mob_navigate`，算作 `mob_navigate`。

`sense` 失败、被跳过、返回超过 4 KiB，或在那之后死亡的生物，在该游戏刻不会收到 `act`。在两种调用中，`entity_snapshot` 和 `entities_in_box` 都能读取生物，`random_u64` 从插件自己的随机流取值，与原版的随机数分开，因此录制会以相同方式重放。`plugins/overrides.toml` 中的 `[mob_ai]` 可把一种类型指定给某个插件，如 `"minecraft:zombie" = "homing"`。声明只在游戏刻之间变化：当前使用的插件被禁用时，它的生物在下一个游戏刻之前仍归它声明，但没有命令；之后由下一个声明接管该类型，否则这些生物回到它们原本的 goal。

两种调用都可以用 `block_get`、`blocks_read` 和 `world_top_y` 读取方块，范围是该生物所在世界的调用区域。在 `sense` 中，方块是任何实体移动之前的样子；在 `act` 中，是该生物回合开始时的样子，包含之前的回合所做的更改。`blocks_read` 最多读取 4,096 个方块，例如 16×16×16 的立方体。在区域之外，这些调用返回 `out_of_region`；区块未完全加载时返回 `not_found`。见[世界与方块](worlds-and-blocks.md#blocks)。

这些命令都作用于该生物自身：

| 命令 | 作用 | 生效时机 |
| --- | --- | --- |
| `mob_navigate` 或 `mob_stop` | 走到某个点，或放弃路径。 | 它的 goal 原本运行的时机。 |
| `mob_look_at` | 把头转向某个点。 | 它的 goal 原本运行的时机。 |
| `entity_set_velocity` | 设置它的运动。 | 它的 goal 原本运行的时机。 |
| `mob_set_target` | 选定一个目标，或放弃目标。它无法攻击的目标会让它没有目标：已死亡的实体、创造或旁观模式的玩家、恶魂、铁傀儡不会攻击的对象，或被驯服生物的主人。有主人的生物只会选定被驯服的狼会替主人选定的目标：不会是它的主人、苦力怕、恶魂、同一主人的被驯服的狼、其他任何被驯服的动物或马，或它的主人无法伤害的玩家；主人不在线时也不会是任何玩家。它不能选定的目标仍返回 `ok`，并让它没有目标。被命令选定山羊的苦力怕会像原版一样保留原来的目标。 | 它的 goal 原本运行的时机。 |
| `mob_attack` | 像近战 goal 那样攻击一个它可以选为目标、在攻击范围内且看得见的实体。它不能选定的实体，或不在攻击范围内、看不见的实体，仍返回 `ok`，但不会被攻击。主机不会在两次攻击之间加冷却。所属类型没有攻击伤害的生物（例如牛或马）会得到 `unsupported`，不造成任何伤害的最小史莱姆也是如此。有攻击伤害、但在原版中没有近战攻击的生物，例如守卫者、唤魔者、幻术师、女巫、凋灵、鹦鹉或兔子，按该伤害攻击，史莱姆或岩浆怪按自身大小攻击；苦力怕会挥动，但不造成伤害。按命令攻击的岩浆怪造成的伤害等于自身大小，不含接触时额外加的 2。 | 它的 goal 原本运行的时机。 |
| `entity_damage` | 像 `/damage` 那样伤害它，给出攻击的生物时算作该生物造成。 | 调用返回时。 |
| `entity_heal` | 治疗它。 | 调用返回时。 |
| `entity_add_effect` 或 `entity_remove_effect` | 像 `/effect give` 那样给它一个效果，或移除一个效果。每种效果各算一种命令。 | 调用返回时。 |

在调用返回时生效的命令，按它们各自最后一次调用的顺序生效；一旦某条命令杀死了该生物，它的其他命令都不再生效。目标或攻击者是本区域中的生物或玩家：在其他区域的返回 `out_of_region`，已经不在的返回 `stale_handle`，把生物自身作为目标返回 `bad_argument`。插件造成的伤害和它命令的攻击都不会记在任何玩家名下：攻击者是玩家，或是有主人的被驯服动物或马时，返回 `bad_argument`；类型被插件替换的被驯服的狼造成的伤害，也不会记在它主人名下。仅有包装时，只有给它的命令所造成的攻击不会记在它主人名下。被某个玩家在最近 100 刻内伤害过的生物，死亡时仍算作该玩家的击杀，与原版中的 `/damage` 相同。

事件、任务和命令也可以对生物使用 `mob_navigate`、`mob_stop`、`mob_look_at`、`mob_set_target` 和 `mob_attack`，即使插件替换了该生物的 AI 也可以。若双方发出同类命令，则以提供者的命令为准。参见[给生物的命令](entities.md#mob-orders)。

当不再有插件替换某种类型，或由另一个插件接管时，这些生物会在下一个游戏刻开始时放弃插件给它们的目标；在此之前，在游戏刻中途被禁用的插件仍保有声明，但没有命令。只是某种类型的包装发生变化时，什么也不会放弃，因为它的 goal 仍在运行。插件给予的效果会保留，与 `/effect give` 相同。

`sense` 可以调用[只读查询服务](services.md)。`act` 还可以调用列在 `act_services` 中的服务，记录和生物指令暂存到 `act` 成功为止。

### 包装 {#wraps}

不带 `replace: true` 的 `"mob_ai"` 声明会包装该类型的 AI，而不是替换它。每个游戏刻，一种类型的声明作为一条链运行：先是它的包装，`priority` 最高者在前，其次是先加载的插件，然后是按[谁胜出](#who-wins)所述胜出的替换，最后是原版 AI。`[mob_ai]` 指定只选择替换，不影响包装。宿主调用第一层，每一层的 `sense` 和 `act` 都可以把调用传下去：

- `provider_call_next(claim, input)` 以 `input` 运行下一层的同一个 op，并返回它的输出。`claim` 是本次调用所针对的声明，`input` 是完整的输入，op 在最前面，可以是该层收到的原样，也可以是修改过的。
- `provider_call_vanilla(claim, input)` 跳过链中其余的层，运行原版的实现。
- 原版的 `sense` 不返回任何内容，原版的 `act` 运行该生物的 goal。

宿主按原样传递输入和输出。这两个函数在一个 op 中各运行一次：第二次调用返回 `wrong_phase`。两个都不调用的层会在那里结束这条链。

使用 `@override` 时，声明的部件把这两者作为函数提供，它们接受 op 和输入的其余部分，与该函数收到的相同：

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

goal 在各层的命令之间、链到达原版的位置运行。在此之前给出的命令在 goal 运行前生效，在此之后给出的命令在 goal 运行后生效：在 `provider_call_next` 之前的 `mob_set_target` 就是原版近战 goal 接着使用的目标，在它之后的 `mob_look_at` 会胜过 `LookAtPlayerGoal`。两侧各自只有每种命令的最后一次生效。伤害、治疗和效果无论来自哪里，都在第一层的 `act` 返回时生效。链没有到达原版时，该游戏刻不运行任何 goal，正在运行的 goal 保持原样，既不执行 tick 也不停止。插件用 `goal_add` 添加的 goal 与该类型的 goal 一起运行。

层的调用与服务的调用一样占用调用方的时间，规则见[服务](services.md#time)：只有调用方剩余的时间多于它 1 ms 的预留时才会开始，上限是它自己的预算与调用方剩余时间减去该预留两者中较小的一个，被停止或超时结束的调用会以 `budget_exceeded` 或 `service_failed` 撤销。不同之处在于，层的时间是它自己的，出自它自己的游戏刻预算，不计入调用方。只有超时的那一层算出错：在自己时间内结束的内层，不会因为之后外层超时而被追责。

调用失败、出错或超时的层，会把该状态交给调用它的层，它的命令会被丢弃。调用它的层可以继续，例如调用 `provider_call_vanilla`。调用链最多 4 层，与服务相同：在超过 5 层的链中，第五层向下的调用返回 `denied`。

当某一层的插件在游戏刻中途被禁用时，到达它的调用返回 `stale_handle`。从下一个游戏刻起，链在没有它的情况下运行，与替换相同。

权限提供者也可以是一层。它此时无法答复的检查，因为它正在链的上游运行，或者它就是在自己的 `act` 内部发起询问的插件，会得到该节点的默认值，并像任何答复一样在本游戏刻内缓存。需要在那里使用自己答复的提供者，应把答复保存在自己的状态中，而不是询问宿主。

## Brain 调度 {#brain-schedules}

在加载时使用 `brain_sensor_edit` 和 `brain_behavior_edit` 删除村民等 Brain 生物的原生条目，或调整其顺序。不必声明其 AI。行为的位置是其活动内的位置。

## 生物 goal {#mob-goals}

插件可以在不接管其 AI 的情况下修改由 goal 驱动的生物类型的 goal：用 `goal_remove` 移除一个原版 goal，用 `goal_move` 给某个 goal 换一个优先级，或用 `goal_add` 添加插件自己的 goal，`@goal` 会替你调用它。这些调用需要 `providers` 权限，并且只在插件加载时有效。每项修改都作用于该类型的所有生物：此后创建的生物立即生效，已加载的生物从下一个游戏刻起生效。

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

goal 用去掉包名的原版类名来指定，如 `RandomStrollGoal`，位于该类型的 goal（`GOAL_SELECTOR_GOALS`，0）或目标 goal（`GOAL_SELECTOR_TARGETS`，1）中，按该类型添加它时的优先级指定，-1 表示所有优先级。

- 没有任何原版 goal 使用的名字返回 `not_found`，因为那是拼写错误。
- 该类型不添加的名字，或只在某些状态下才添加的名字，会被接受，例如 `BreakDoorGoal`，只有能破门的僵尸才会添加它。修改会作用于该类型添加这个 goal 的所有地方，包括之后在武器或难度变化、生物重新添加该 goal 时。
- 修改一个已被之前的修改（本插件或其他插件的）覆盖的 goal，且优先级相同或其中之一为 -1 时，返回 `conflict`，因此先加载的插件保有这个 goal。对同一个 goal 的两项修改绝不会叠加。
- 移到另一个 goal 已占用的优先级上的 goal，会保持它在该类型添加 goal 的顺序中的位置，这也是选择器询问它们的顺序：优先级相同的两个 goal 中，类型先添加的那个先被询问。与原版相同，一个 goal 只有在自己的优先级数字更小时才能夺取正在运行的 goal 的控制，所以优先级相同的 goal 不会互相替换。

被移除的 goal 仍留在列表中，但永远不会开始，也不会消耗随机数，所以其余 goal 的运行与它不存在时相同。修改生效时正在运行的 goal 会在该生物的下一个完整 goal 刻通过它自己的 `stop` 停止。

`@goal(target, priority:, flags:, targets:, every_tick:)` 用在 `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool` 上，该函数也可以以 `AbiError` 失败。它把 goal 添加在该类型自己的 goal 之后，优先级为 `priority`，0 或更大。`flags` 是它占用的控制之和：1 移动，2 视线，4 跳跃，8 目标。`targets: true` 把它添加到目标 goal 中。`every_tick: true` 让它每个游戏刻运行，而大多数原版 goal 每两个游戏刻运行一次。多个插件为同一类型添加的 goal 按加载顺序排列。

goal 的选择器通过 `"mob_ai"` 的 op 2 `goal` 调用该函数，以 goal 的句柄为目标。不需要声明 `"mob_ai"`。`phase` 是下列之一，`me` 是调用时的生物：

| 阶段 | 值 | 何时询问 | 答复 |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | 未运行时，每个完整 goal 刻（每两个游戏刻）询问一次，前提是它的每个控制都空闲，或由数字更大的正在运行的 goal 占用。 | 是否开始。 |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | 运行时，每个完整 goal 刻询问一次。 | 是否继续。 |
| `GOAL_PHASE_START` | 2 | 开始时。 | 不读取。 |
| `GOAL_PHASE_STOP` | 3 | 停止时：它答了否、另一个 goal 夺取了它的控制，或它的控制被禁用，如生物骑乘时。 | 不读取。 |
| `GOAL_PHASE_TICK` | 4 | 运行时，每两个游戏刻一次，有 `every_tick` 时每个游戏刻一次。 | 不读取。 |

这些调用在服务器线程上、生物回合的中途运行，能做什么取决于阶段：

- `can_use` 和 `can_continue` 与 `sense` 一样只读取。`block_get`、`blocks_read`、`world_top_y`、`entities_in_box`、`entity_snapshot` 和 `random_u64` 可用。任何会改变内容的函数都返回 `wrong_phase`。
- `start`、`stop` 和 `tick` 还可以用 `mob_navigate`、`mob_stop`、`mob_look_at`、`entity_set_velocity`、`mob_set_target` 和 `mob_attack` 操控生物。它们与 `act` 的命令一样，在调用返回时生效，每种只有最后一次生效。`entity_damage`、`entity_heal`、`entity_add_effect` 和 `entity_remove_effect` 返回 `wrong_phase`。
- `mob_set_target` 和 `mob_attack` 可以指定生物跟随范围内的任意生物。除该生物的目标、伤害它的生物以及它的类型所猎杀的生物之外，其他生物与 `entities_in_box` 一样，按本游戏刻任何实体移动之前的状态读取。指定范围外的生物时，`mob_set_target` 会让它没有目标，`mob_attack` 什么也不做。
- 在所有阶段，方块按调用时的状态读取，包含本游戏刻之前回合所做的修改；而 `entities_in_box` 和其他生物的句柄看到的是本游戏刻任何实体移动之前的生物。`goal_remove`、`goal_move` 和 `goal_add` 返回 `wrong_scope`，修改玩家或发送载荷的函数返回 `wrong_phase`，`service_call` 返回 `denied`。

出错、超时或返回错误的调用，在 `can_use` 和 `can_continue` 中答否，在其他阶段什么也不做。插件无法应答的 `stop`，在 goal 占用移动控制时丢弃生物的路径，在占用目标控制时丢弃它的目标。在游戏刻中途被禁用的插件不再被询问任何内容，直到下一个游戏刻都按答否处理。到那时它的修改会被撤销：被移除的 goal 恢复，被移动的 goal 回到原来的优先级，它自己的 goal 被移除且不调用 `stop`，正在运行其中某个 goal 的生物会像上面那样丢弃路径和目标。有 `"mob_ai"` 声明的类型，只有在它的声明链到达原版时才运行它的 goal，包括插件的 goal，见[包装](#wraps)，因此在不调用原版的替换之下从不运行。

拥有插件 goal 的类型只在服务器线程上运行，从不在工作线程上运行，因为它的 goal 会在每个生物的回合中途调用插件。插件 goal 会花费游戏刻时间：给 200 只僵尸加上一个立即回答的 goal，旁边另有 400 个生物，在一个区域中每个游戏刻多用 3.7 ms，分在四个区域时多用 1.9 ms。只移除或移动 goal 不会让类型离开工作线程。

## 路径代价 {#path-costs}

插件可以在不接管寻路的情况下修改生物路径的代价。`path_malus_set` 设置某种生物对某个[路径类型](../../../../../docs/plugins/api/types.md#pathtype)的惩罚值，即原版的 `setPathfindingMalus`；`path_block_type_set` 指定寻路给某个方块状态的路径类型。这些调用需要 `providers` 权限，并且只在插件加载时有效。

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

注册方块还需要 `registries` 权限。

- 惩罚值作用于该类型的所有生物：此后创建的生物立即生效，已加载的生物从下一个游戏刻起生效。它优先于该类型自己的惩罚值，也优先于生物的 goal 或导航之后对它做的任何修改，例如狼跟随主人时的水惩罚值。-1 让路径不经过该路径类型的方块，0 不增加任何代价，更大的值则在每走进一个这样的方块时增加相应的代价。
- 方块状态的路径类型从下一个游戏刻起作用于所有生物。周围的开放方块与原版一样从它得到类型：`damaging` 状态旁边的方块是 `damaging_in_neighbor`，除非惩罚值修改，否则代价为 8。只能给状态指定方块自身可能有的类型：`blocked`、`open`、`drop_down`、`powder_snow`、`fence`、`lava`、`water`、`rail`、`fire`、`damaging`、`door_open`、`door_wood_closed`、`door_iron_closed`、`leaves`、`sticky`、`avoid_in_air` 或 `damage_cautious`。
- 原版状态的 ID 由 `block_state_resolve` 得到（如 `minecraft:short_grass`），插件自己的方块的状态 ID 由 `block_states_register` 得到。
- 对同一生物类型和路径类型的第二个惩罚值，或对同一状态的第二个路径类型，无论来自本插件还是其他插件，都返回 `conflict`，因此先加载的插件保留它的设置。
- 寻路搜索不会调用插件，所以生物仍在工作线程上搜索，录制也会以相同方式重放。
- 生物会沿用已找到的路径，直到它寻找新的路径，因此修改及其撤销只影响此后生物找到的路径。

插件被禁用，或重新加载为不再做某项修改的版本时，该修改会在下一个游戏刻撤销：生物恢复为其类型的惩罚值（包括其 goal 所做的修改），状态恢复为自己的路径类型。

## 战斗 {#combat}

`"combat"` 提供者计算一次攻击的数值：护甲、抗性提升、附魔和女巫自身的抗性让它的伤害剩下多少、它在受击者的伤害冷却面前如何处理，以及它如何推开受击者。目标是被击中实体的类型，如 `minecraft:zombie` 或 `minecraft:player`，或用 `*` 表示所有类型。插件对某个类型的声明，会在该类型上取代它自己的 `*` 声明。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

一次攻击会询问三个操作：

- `invulnerability`，操作 2，在攻击遇到受击者的伤害冷却时调用。它用 `CooldownOut` 回答：攻击被忽略、只按超出上次攻击的伤害计算，或者完整计算并开始新的冷却。
- `damage`，操作 0，在攻击生效后调用。它用小端序 `f32` 回答留给伤害吸收和生命值的伤害。
- `knockback`，操作 3，在攻击每次推开受击者时调用：受伤本身的推开、攻击的额外推开、横扫攻击的推开、弹射物因其武器造成的推开，以及攻击被玩家的盾牌挡下一部分时玩家受到的推开。爆炸也会为它推开的每个活着的实体询问这个操作。输入中的 `KnockbackIn` 说明这是哪种推开、力度多大、受击者能抵抗多少以及推开的方向；原版随机抽取的方向已经抽好。它用 `Vec3` 回答受击者的新速度。

操作 1 `attack_strength` 在玩家和生物近战时调用，时机在目标进入受伤流程之前。它按攻击者的类型匹配调用链，而不是按受击者的类型。`damage` 替换计算好的基础伤害，单独计算的附魔伤害仍遵循原版。玩家的 `sweep` 和 `critical` 覆盖横扫和暴击判定，横扫使用替换后的基础伤害。生物没有这些判定，所以这两个字段在输入中均为零，响应中的值会被忽略。[提供者参考](../../../../../docs/plugins/api/providers.md#combat)给出了每个操作的输入和输出字节。

`sweep`（操作 5）按原版顺序，为每个符合条件的次要目标运行攻击者的链。它可以跳过某个目标，或替换附魔与攻击强度缩放前的横扫基础伤害，但不能添加目标、绕过 PvP 或队伍规则，也不能更改击退。盔甲架只使用是否命中的决定。

操作 4 `shield` 在格挡资格检查后、物品磨损前使用防御方玩家的链。它可以更改格挡伤害和禁用的基础时长。磨损、攻击方反应、推力、冷却和声音仍由服务器处理。

每个操作运行被击中类型的链：先是它的包装，包括类型上的和 `*` 上的，`priority` 最高者在前，其次是先加载的插件；然后是一个替换：有覆盖该操作的、对该类型本身的声明时从中选出，没有则从 `*` 的声明中选出，按[谁胜出](#who-wins)所述；最后是原版。`plugins/overrides.toml` 中的 `[combat]` 为某个类型或 `*` 指定替换，如 `"minecraft:zombie" = "tough"`。没有插件声明该类型本身时，对该类型的指定从 `*` 的声明中选择；`*` 的指定不适用于其插件另行声明的类型。一层只把操作传下去一次，用它的部件的 `call_next` 或 `call_vanilla` 二者之一，并传入该操作的完整输入，无论是否修改过。第二次调用返回 `wrong_phase`。原版的回答只根据这份输入算出，因此包装可以通过改变传下去的内容来改变一次攻击。`@override` 上的 `ops:` 或 `provider_claim_ops` 会把声明限制在部分操作上，每个操作为 `1 << op`。对于其他操作，链的运行就像该声明不存在一样。

操作在攻击中途于服务器线程上运行，并且只读取：会改变内容的函数返回 `wrong_phase`，`service_call` 和 `event_fire` 返回 `denied`。输入中受击者的 `EntitySnapshot` 和 `DamageSource` 是这次攻击自己的实时值。其他实体读取都不是实时的。`entity_snapshot`、`entities_in_box` 和玩家读取看到的是受击者所在世界在游戏刻开始时、处理其数据包之前的样子；如果攻击发生在游戏刻之间的任务中，例如 RCON 命令，则是该任务开始时的样子；如果攻击由插件在游戏刻之间、任务之外所做的更改引起，则是这些更改被应用时的样子。在本游戏刻早些时候移动过的攻击者按它当时的位置读取，弹射物则找不到。此后重生、切换维度或加入的攻击者在 `DamageSource` 中以其现在的句柄出现，而 `entity_snapshot` 还不认识这个句柄，因此返回 `stale_handle`。本游戏刻中发生重载之后，实体按重载结束时的样子读取。方块读取是攻击时的实时值，与[生物 goal](#mob-goals) 中相同。`random_u64` 从插件自己的随机流取值，与原版的随机数分开，因此录制会以相同方式重放。

调用出错、超时、返回错误或回答超出范围时，这次攻击使用原版的回答；操作第一层的插件在本游戏刻中被禁用时，该操作也是如此。如果是后面的层失败，把操作传给它的那一层收不到回答，而是收到一个状态：它出错、回答超出范围或超出自己的时间时为 `service_failed`，传出操作的那一层的时间用完时为 `budget_exceeded`，它的插件在本游戏刻中被禁用时为 `stale_handle`，否则为它返回的错误。然后传出操作的那一层自己回答或失败。超出范围指：`damage` 的回答不是 4 字节，或为负数、NaN 或无穷大；或者 `invulnerability` 的回答不是 `CooldownOut`、结果未知、为 `full` 但冷却不在 0 到 1200 个游戏刻之间，或为 `excess` 但伤害不大于 `last_hurt`；或者 `knockback` 的回答不是 `Vec3`，或有分量为 NaN、无穷大或在任一方向上超过 10。

如果某个声明为 `damage`、`invulnerability` 或 `knockback` 覆盖了某种生物的类型，这种生物只在服务器线程上运行，从不在工作线程上运行，因为它受到伤害时会在它的回合中途调用插件。因此，覆盖这些操作的 `*` 声明会让所有活着的生物都留在服务器线程上，但其插件单独声明且不含其中任何操作的类型除外，服务器会在加载时为每个这样声明的插件记录一行日志。请改为声明你要改变的类型，或用 `ops:` 把 `*` 声明限制在不会让生物留在那里的操作上。`minecraft:player` 声明不会让任何生物留在那里。

把生物移到服务器线程上，可能会让它们的效果（例如掉落物的 ID 和种子）相对于其他区域的生物以不同的顺序发生，因此即使每一层都原样传递每个操作、每次攻击都得到原版的回答，数据包也可能与没有插件时不同。无论一个还是多个工作线程，以及重放时，它们都相同。`mob_ai` 声明也以同样方式移动生物。

## 方块规则 {#block-rules}

`"block_rules"` 提供者接管一个方块的行为，原版方块和自定义方块都可以。目标是方块的 ID，如 `minecraft:redstone_lamp`，或某个自定义方块的 ID。`*` 会以 `unsupported` 失败，因为对所有方块的声明会让每次邻居更新都变成一次插件调用。插件可以声明另一个插件添加的自定义方块，即使那个插件在它之后加载。所有插件加载完毕后仍不指向任何方块的目标，什么也不声明。

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`，操作 0，在原版的 `neighborChanged` 会运行的地方运行：被声明方块旁边的方块改变时，各种邻居更新都会调用它，原版快速路径会跳过的方块（如石头）也一样。它的输入是 `BlockNeighborCall`，它用 `BlockRuleAnswer` 回答：

- `vanilla`：方块自己的代码运行，与没有声明时相同。对于自定义方块，就是先运行它的模板的代码，再运行它的 `neighbor` 回调。
- `keep`：什么都不运行，方块保持原样。自定义方块的 `neighbor` 回调也不运行。
- `set`：方块变成回答中的状态，与 `setBlock` 使用标志 3 时相同，其他任何东西都不运行，包括回调。

`random_tick`（操作 1）接收 `BlockTickCall`，返回相同的 `BlockRuleAnswer`。只有原本就会收到随机刻的状态才会触发此操作。对于自定义方块，只有 `vanilla` 会执行模板逻辑，再执行 `random_tick` 回调。流体仍会根据随机刻命中时的状态单独执行自己的随机刻。

`redstone_power`（操作 2）在世界读取被声明方块的弱信号或直接信号时运行。输入为 `BlockPowerCall`，其中 `face` 是从读取方指向方块的原版方向，`direct` 为 0 表示弱信号、1 表示直接信号。返回一个 0 到 15 的小端 `i32`。声明不会改变方块是否是信号源或导体，也不会在世界生成时运行。只声明此操作时，传入 `ops: 4`，或在加载时用掩码 4 调用 `provider_claim_ops`。

[提供者参考](../../../../../docs/plugins/api/providers.md#block_rules)给出了每个操作的输入和输出字节。

每个操作运行该方块的链：先是它的包装，`priority` 最高者在前，其次是先加载的插件；然后是一个替换，按[谁胜出](#who-wins)所述选出；最后是原版。`plugins/overrides.toml` 中的 `[block_rules]` 为某个方块指定替换，如 `"minecraft:redstone_lamp" = "steady"`。一层最多可以调用它的部件的 `call_next` 和 `call_vanilla` 各一次。邻居操作的原版回答是 `vanilla`，方块的代码在链返回后运行。信号操作的原版回答读取方块当前的原版信号，不会再次进入链。把每个操作都传下去的链不会改变任何东西。一个游戏刻运行的是在它开始时已启用的插件的声明。

操作在更新中途于服务器线程上运行，并且只读取：会改变内容的函数返回 `wrong_phase`，`service_call` 和 `event_fire` 返回 `denied`。方块读取是实时的，即更新发生时世界的样子。`random_u64` 从插件自己的随机流取值，与原版的随机数分开，因此录制会以相同方式重放。

调用出错、超时、返回错误或回答超出范围时，这次更新或信号读取使用原版的回答。对于邻居操作，超出范围指：`BlockRuleAnswer` 格式错误、动作未知，或为 `set` 但状态是服务器没有的。对于信号操作，除一个 0 到 15 的 `i32` 以外的任何回答都超出范围。如果插件用完了游戏刻预算，电路可能在游戏刻中途回退到原版信号。

## 流体规则 {#fluid-rules}

声明 `minecraft:water` 或 `minecraft:lava`，含水方块里的水也在范围内。掩码 `1` 对应 `scheduled_tick`，`2` 对应 `spread`，`3` 对应两者。可以包装或替换这些操作。调用可以读取当前世界，但不能修改它。

只有当前位置的流体仍与计划刻匹配时，才执行 `scheduled_tick`。可以使用原版行为、在本刻保持该位置不变，或覆盖每格流量衰减、坡度搜索距离、基础延迟和源头转换。`spread` 在向每个选定位置放置流体之前执行。否决只跳过该位置，不会重新搜索。

委托给原版只返回标记，不会修改世界。服务端仅应用一次最终结果，调用失败或结果无效时使用原版行为。区块后处理、气泡柱、熔岩随机刻和推动实体的水流不会调用此提供者。

## 路径搜索 {#pathfinding}

以替换或包装模式为一种生物声明 `pathfinding`。用 `provider_claim_ops` 选择 `find_path`、`node_cost` 或两者。`find_path` 接收连续的一条或多条 `BlockPos` 目标记录，不含数量字段；单目标的布局不变。替换路径采用与最后一个路径点曼哈顿距离最近的目标，距离相同时选择输入中靠前的目标。`node_cost` 仍只适用于单目标搜索。

`find_path` 返回按顺序排列的 `BlockPos` 路径点；没有路径时返回空结果。要交给下一项声明处理，请传入原始输入调用 `provider_call_next`。调用 `provider_call_vanilla`，或在最后一项声明中调用 `provider_call_next`，会返回单个零字节作为原版标记，而不是路径。插件可以转发或替换该标记，但不能查看或修改原版路径。调用链返回后，如果最终结果是该标记、调用发生故障或结果无效，服务端才执行一次不应用自定义代价的原版搜索。有效的替换结果不会触发搜索。`node_cost` 只为未被 `find_path` 拦截的搜索定价。它替换候选节点的原版惩罚值；负值会阻止经过该节点。

## 提供者 {#providers}

每个提供者都注明了所需的功能。插件可以在依赖某项功能之前用 `has_feature` 检查。

| 提供者 | 功能 | 操作 | 覆盖范围 |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`、1 `spawn_position`、2 `locate_structure`、3 `init`、4 `shutdown`、5 `locate_biome`、6 `base_height` | 某个维度的区块生成，可整体接管或按阶段接管。见[世界生成](worldgen.md)。 |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`、1 `save`、2 `flush` | 旧的整区块存储操作，不能声明。插件应改用 `storage_claim` 提供世界的存储。其存储文件支持 `storage_file_read_at`、`storage_file_write_at` 和 `storage_file_size`。`storage_current_handle` 可在任何存储调用中返回存储句柄。见[区块存储](../../../../../docs/plugins/STORAGE.md)。 |
| `"mob_ai"` | `providers` | 0 `sense`、1 `act`、2 `goal` | 某种生物的 AI，分为只读阶段和修改阶段，以及插件添加的 goal。 |
| `"pathfinding"` | `providers` | 0 `find_path`、1 `node_cost` | 生物的路径搜索和节点代价。 |
| `"spawning"` | `providers` | 0 `natural`、1 `special`、2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | 自然生成器和特殊生成器。 |
| `"combat"` | `providers` | 0 `damage`、1 `attack_strength`、2 `invulnerability`、3 `knockback`、4 `shield`、5 `sweep` | 伤害、护甲、附魔、击退、横扫攻击、盾牌和伤害冷却。见[战斗](#combat)。 |
| `"physics"` | `providers` | 0 `move` | 由服务器控制且已被提供器声明的生物在碰撞前的移动。 |
| `"block_rules"` | `providers` | 0 `neighbor_changed`、1 `random_tick`、2 `redstone_power` | 方块行为，适用于自定义方块和原版方块。见[方块规则](#block-rules)。 |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | 水和熔岩的计划扩散。见[流体规则](#fluid-rules)。 |
| `"loot"` | `providers` | 0 `roll` | 战利品表抽取。见[战利品](#loot)。 |
| `"recipes"` | `providers` | 0 `match` | 配方匹配和结果。见[配方](#recipes)。 |
| `"trades"` | `providers` | 0 `offers` | 村民和流浪商人的交易。 |
| `"auth"` | `providers`, `auth` | 0 `login` | [离线模式直连登录和受信任的本地身份](#authentication)。 |
| `"permissions"` | `providers` | 0 `check` | 权限检查。 |
| `"view"` | `providers` | 0 `chunk`、1 `entity` | 发送给每名玩家的内容，用于按玩家区分的方块和伪装。 |
| `"feature"` | `feature_types` | 0 `place` | 插件的一种特征类型，供数据包的特征使用。参见[特征类型](worldgen.md#feature-types)。 |

[提供者参考](../../../../../docs/plugins/api/providers.md)给出了每个操作的输入和输出字节。

当前已路由：`"auth"`、`"block_rules"`、`"combat"`、`"feature"`、`"fluid_rules"`、`"loot"`、`"mob_ai"`、`"pathfinding"`、`"permissions"`、`"physics"`、`"recipes"`、`"spawning"`、`"trades"`、`"worldgen"`。声明其他任何提供者都会以 `unsupported` 失败，因此带有对应 `@override` 的插件无法加载。这些提供者的每个操作都会被调用。不带 `stages:` 的 `"worldgen"` 声明只覆盖 `terrain` 阶段。

为 `natural` 声明 `minecraft:monster` 等生物类别，或为 `special` 声明 `minecraft:phantom`、`minecraft:patrol`、`minecraft:cat`、`minecraft:zombie_siege` 或 `minecraft:wandering_trader`。两种操作均可返回二进制 NBT 列表（空列表阻止生成），或返回字节 `0` 交给原版。用 `provider_claim_ops` 启用 `caps`，即可覆盖类别的全局、区域或本地上限。声明 `minecraft:spawner` 或 `minecraft:trial_spawner` 后，可在周期或尝试到期时委托、跳过或替换 SpawnData。区块生成时的刷怪不在此范围内。

请为 `spawner_minecart`（操作 6，API 1.126）单独声明 `minecraft:spawner_minecart`。每当刷怪周期到来时，服务器会在 `SpawnCount` 次尝试开始前调用一次。即使两辆矿车位于同一方块内，也可在此次调用中通过 `cart` 区分它们。该句柄不授予实体访问权限，请勿缓存。`world` 表示维度，`pos` 是矿车所在的方块坐标。返回字节 `0` 使用 `spawn_data`，返回字节 `1` 跳过所有尝试且不重置延迟，也可返回只在本周期有效的替代 SpawnData 复合标签。回复格式错误、实体类型未知或类型为玩家时，服务器会沿用原始数据。

为 `raid_wave` 认领 `minecraft:raid`。服务器选定方块后、抽取组成前调用一次。委托返回原版标记，而不是抽取的生物。跳过计作一波，下一波仍按正常倒计时。服务器按类型、难度、波次和额外波次状态的上限验证整个列表，包含服务器添加并安排骑乘的骑手。位置位于选定方块内，高度与原版一致。袭击状态、首领栏、征兆、队长、袭击者追踪和波次计数仍由服务器管理。

替换巡逻队时，首个通过检查的掠夺者担任队长，服务器按原版方式初始化这些掠夺者。替换行商时，服务器为每个通过检查的行商设置家园、为它牵引的两只羊驼寻找生成位置，并重置行商生成概率。

`"physics"` 在已声明类型的、由服务器控制的生物自行移动时，于碰撞检测前调用 `move`。请声明具体的原版生物类型。包装层按优先级和加载顺序运行，之后运行选中的替代实现。只读调用接收生物的实时快照和预期位移。返回每轴最多 10 格的有限向量，或在不改变原位移的情况下委托。无效结果回退到原版行为。碰撞、坠落伤害、方块效果以及玩家、载具和弹射物的移动不变。

## 战利品 {#loot}

服务器抽取完插件声明的战利品表后，会调用提供者 8 的操作 0 (`roll`)。请用完整 ID 声明一张表，例如 `minecraft:gameplay/piglin_bartering` 或 `minecraft:entities/blaze`。包装层按优先级从高到低运行，同优先级按加载顺序，最后调用选中的替换层。

服务器先抽取再询问，因此声明不会改变原版的随机抽取。只能用原始输入委托一次。`provider_call_next` 调用下一层或返回原版结果，`provider_call_vanilla` 返回已经抽取的物品。

添加 `import calcite.loot_roll.{LootRoll}` 后，在 `@override` 处理函数中使用 `try LootRoll.read(op, input)`，读取 `invocation_input` 的完整缓冲区时使用 `try LootRoll.from_input(input)`。快照中的已保存工具 `tool` 和各角色对应的实体都是可选的。例如，`attacking_player` 可能不存在，即使存在也可能没有 `player` 资料。读取时会忽略未知字段。操作 ID 错误、字段格式不正确或末尾有多余字节时会返回 `bad_layout`。委托时请原样传递输入字节。

输入为小端 `u32` 操作 ID，后跟不含名称字段的 NBT 复合标签。本次抽取没有的字段会省略。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `table` | 字符串 | 表的 ID。 |
| `seed` | 长整数 | 本次抽取自己的种子。如果使用该表的随机序列或世界的随机源，则为 0。 |
| `world` | 长整数 | 世界句柄。 |
| `luck` | 单精度浮点数 | 本次抽取使用的幸运值。 |
| `origin` | 三个双精度浮点数的列表 | 抽取发生的位置。 |
| `tool` | 复合标签 | 工具，采用存档的物品堆叠格式。 |
| `state` | 整数 | 方块状态的 ID，与 `block_get` 给出的相同。 |
| `damage_type` | 字符串 | 杀死实体的伤害类型，例如 `minecraft:player_attack`。 |
| `this`、`attacker`、`direct_attacker`、`attacking_player`、`interacting_entity`、`target_entity` | 复合标签 | 相关实体，名称与原版一致。 |

每个实体都有字符串 `type`，已知时还有 `pos`（三个双精度浮点数）和 `entity`（长整数句柄）。玩家另有 `player`（长整数句柄）以及字符串 `uuid` 和 `name`。生物死亡时，`this` 是该生物，`attacking_player` 是获得击杀的玩家。

返回不含名称字段的 NBT 列表，每项为存档格式的物品堆叠（`id`、`count`、`components`）。空列表表示什么都不掉落。如果调用失败、某个堆叠无法读取或超过该物品的堆叠上限，或列表超过 1024 个堆叠，服务器会使用原版物品。调用不能改变世界，关于本次抽取能读取的信息都在输入中。句柄可用来与事件中的实体和玩家对应，或留到以后的调用中使用。`random_u64` 从插件自己的随机流中抽取。

服务器会在以下情况询问：生物、玩家和盔甲架死亡，猪灵以物易物，钓鱼，剪毛，用刷子刷取，采摘浆果，雕刻南瓜，用锄耕地，生物的赠礼和留下的物品，生物装备，试炼刷怪笼，宝库，进度奖励，以及使用具名表的 `/loot`。

以下抽取不会询问：

- 方块掉落，包括 `/loot mine`。请通过 `block_break` 事件的 `drops` 修改。
- 箱子、其他容器和运输类载具。
- 发射器对方块使用物品所得的物品，例如剪蜂巢。
- 嵌套在另一张表中的表。请声明外层的表。
- 内联写出的表，以及宝库展示的物品。
- [live 实例](live-instance.md)在自己的调用中进行的抽取，以及它在其中杀死的生物的掉落。

要向战利品表（包括上述各表）添加随机池，请使用 [`loot_table_add`](registries.md#loot-tables)。

声明 `blocks/`、`chests/`、`barrels/`、`dispensers/` 或 `pots/` 下的原版表会以 `unsupported` 失败，但宝库奖励 `minecraft:chests/trial_chambers/reward` 和 `minecraft:chests/trial_chambers/reward_ominous` 除外。服务器无法得知数据包在哪里抽取自己的表，因此即使从不询问，对这类表的声明也能加载。

## 配方 {#recipes}

服务器查找与物品相符的配方时，会调用提供者 9 的操作 0 (`match`)。请声明一种配方类型：`minecraft:crafting`、`minecraft:smithing`、`minecraft:smelting`、`minecraft:blasting`、`minecraft:smoking` 或 `minecraft:campfire_cooking`。其他类型会以 `unsupported` 失败。包装层按优先级从高到低运行，同优先级按加载顺序，最后调用选中的替换层。

服务器先找到原版的匹配结果再询问。只能用原始输入委托一次。`provider_call_next` 调用下一层或返回原版结果，`provider_call_vanilla` 返回已经找到的结果。

输入为小端 `u32` 操作 ID，后跟不含名称字段的 NBT 复合标签。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `type` | 字符串 | 配方类型。 |
| `world` | 字符串 | 所在世界的 ID，例如 `minecraft:the_nether`。 |
| `inputs` | 复合标签列表 | 每个位置一个存档格式的物品堆叠，数量始终为 1；空位为空复合标签。锻造依次为模板、基底和附加材料。烧炼和烹饪只有一个物品。 |
| `width`、`height` | int | 仅限合成：网格的大小，不含边缘的空行和空列。 |
| `crafter` | byte | 仅限合成：由合成器询问时为 1。 |

没有相符的配方时，不返回任何字节。否则返回不含名称字段的 NBT 复合标签。

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `recipe` | 字符串 | 一个存在且属于该类型的配方的 ID。 |
| `result` | 复合标签 | 可选。制成的物品堆叠，可带任意组件。省略时为配方本身用这些物品制成的结果。 |
| `remaining` | 复合标签列表 | 可选，仅限合成：按 `inputs` 的顺序列出每个位置剩下的物品，什么都不剩则为空复合标签。省略时，每个物品剩下的与原版相同。 |

只根据输入作答。在配方或声明改变之前，服务器会按世界保留答案，并且不会说明是谁在制作。熔炉和营火会在 20 刻后再次询问。

用 `recipe_add` 添加且 `calcite:by_claim` 为真的配方，只有在声明给出它时才相符。

如果调用崩溃、超时、返回错误或答案无法读取，日志会记录下来，并使用原版的匹配结果。此时带 `calcite:by_claim` 的配方不相符。物品下次变动时会再次询问。

`recipe_match` 和会烧炼物品的战利品表不会询问。

## 交易 {#trades}

仅在生成新交易报价时调用提供者 10 的操作 0 (`offers`)。可声明 `minecraft:villager` 或 `minecraft:wandering_trader`。包装层按优先级从高到低运行，同优先级按加载顺序，最后调用选中的替换层。只能用原始输入委托一次：`provider_call_next` 调用下一层或返回原版报价，`provider_call_vanilla` 直接返回同一批原版报价，不会重新抽取。

小端 `u32` 操作 ID 后跟一个不含名称字段的 NBT 复合标签，其中 `trader` 和 `profession` 为字符串，`level` 为整数。流浪商人的职业为 `minecraft:none`，等级为 1。返回不含名称字段的 NBT 列表，每项为存档格式的报价（`buy`、`sell`、可选的 `buyB` 以及价格、库存和经验字段）。空列表取消本批报价；调用失败或列表无效时使用原版报价。补货、定价、付款和经验仍由服务器处理。

在 `@override` 中，将 `op` 和 `input` 传给 `TradeDraw.read`。直接读取原始调用数据时，保留操作 ID 并使用 `TradeDraw.from_input`。下面的函数接收 `call_next` 的回复，在 2 级图书管理员的交易列表末尾添加一本书。

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` 按抽取顺序返回独立的副本。每个 `TradeItem` 的数量为 1 到 99。用于支付的物品必须与指定的组件值完全匹配。只有交易结果支持删除组件，方法是在以 `!` 开头的键下放置一个空的复合标签。`write_offers` 会检查保存的数值，并将编码后的大小和解码时计入的内存用量分别限制在 1 MiB 以内。服务器会验证物品和组件的名称，并为每位顾客计算价格。

这笔交易用四颗绿宝石换一个带有自定义名称和附魔光效的指南针。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

支付物品必须匹配每个显式设置的组件值，即使该值与物品的默认值相同。用 `reset` 可将该组件从支付条件中去掉。用 `item.edit(ctx)` 可将支付物品或交易结果转回 `ItemEdit`。支付物品的数量超过堆叠上限时会失败。支付物品不能移除组件。调用 `remove_data` 后，还要调用 `reset("custom_data")`。转换时不接受根标签中的 `calcite:inactive_enchantments` 或额外的存档字段。

`TradeCosts.new()` 创建空列表。要从已有交易的费用开始，用 `offer.costs()`。`add` 追加一项费用，`replace` 替换整个列表。`items()` 返回保留原顺序的列表副本。`remove(0)` 移除并返回第一项。`costs.offer(sell)` 和 `offer.with_costs(costs)` 都需要一项或两项费用。

`offer.adjust_item(ctx, item)` 复制一个有效的物品堆，按交易中保存的条件和该物品堆自身的堆叠上限调整数量。只改副本的数量，库存和顾客数据保持不变。它会调用 API 1.140 起提供的 `trade_price`。

使用 `offer.adjusted_buy(ctx)` 按保存的调整值计算第一项费用。若顾客声望为 10 且拥有村庄英雄 I 效果，使用 `offer.villager_buy(ctx, 10, some(0))`。无效果时省略最后一个参数。两者都返回已考虑需求和堆叠上限的副本，不改变第二项费用，不检查库存，也不打开交易菜单。这两个方法都将一项交易传给 `trade_price`。

将 `offer.keep_special_price = true` 后，更换顾客或补货时会保留 `special_price`，忽略声望和村庄英雄带来的折扣与加价。需求仍会影响价格。将倍率设为零即可同时忽略需求。

使用 `keep_special_price` 或 `trade_price` 前，请检查 `ctx.abi_version()` 的返回值是否至少为 `0x1008c`（API `1.140`）。旧版服务器接受主版本号相同的 `api_version`，但在抽取交易时就会丢弃该标志，因此换到下一位顾客时，特殊价格可能会在没有任何提示的情况下发生变化。原版游戏也会忽略该标志。

在区域内查询价格时，将 `weighted()` 返回的 `i64` 值直接传给 `villager_buy`。此例假设顾客没有村庄英雄效果。如果没有流言或找不到该顾客的记录，声望按零计算。读取错误仍会传给调用方。

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

参考文档（英文）：[provider](../../../../../docs/plugins/api/provider.md)、[providers](../../../../../docs/plugins/api/providers.md)。
