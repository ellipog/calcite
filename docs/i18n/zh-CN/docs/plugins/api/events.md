---
title: 事件
description: 插件可以处理的所有事件，例如玩家加入或方块被破坏，以及各事件的字段和是否可以取消。
---

# 事件

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

使用 `event_subscribe` 按事件和优先级订阅，每个组合只订阅一次。对于 `CallKind.event`，回调目标为事件 ID。如果插件以多个优先级订阅此事件，低 32 位仍为事件 ID，高 32 位为优先级加一。同一优先级内，插件先按依赖顺序执行，再按 ID 执行。SDK 按插件字段顺序调用匹配的处理器。

处理器使用 `invocation_input` 读取字段，得到以字段名为键的 NBT 复合标签；使用 `event_set_field` 更改可变字段，使用 `event_cancel` 取消可取消的事件。取消不会停止分发。后续处理器可以撤销取消，直到只读的 `observe` 阶段。

字段类型映射到 NBT 标签：整数、浮点数和布尔值使用各自的标签（布尔值用字节），句柄用长整数，`str` 用字符串，`text` 用文本组件，`item` 用物品堆叠复合标签，`nbt` 用复合标签，`block_pos` 用长度为 3 的整数数组，`vec3` 用包含 3 个双精度浮点数的列表，`list:` 用列表。可选字段没有值时会省略。

## status_ping

客户端向服务器列表发出了探测请求。更改字段会更改应答。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 发出探测请求的连接。 |
| `protocol` | `u32` | 是 | 客户端声明使用的协议版本。 |
| `motd` | `text` | 是 | 服务器的每日消息。 |
| `online` | `i32` | 是 | 显示的玩家人数。 |
| `max_players` | `i32` | 是 | 显示的人数上限。 |
| `version_name` | `str` | 是 | 显示的版本名称。 |

## pre_auth

客户端开始登录，尚未进行身份验证。取消会拒绝登录并告知原因。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `name` | `str` | 否 | 客户端提供的名称。 |
| `address` | `str` | 否 | 客户端地址；使用代理时为转发的地址。 |
| `reason` | `text` | 是 | 取消时拒绝登录的原因。 |

## configuration_start

连接已进入配置状态，可能是在登录后首次进入，也可能是被送回该状态。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## player_join

玩家已加入并进入世界。通过热重启交接的玩家会改为触发 `hot_restart_adopt`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `message` | `text` | 是 | 加入消息；省略则不发送。 可选。 |

## player_quit

玩家已离开。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `message` | `text` | 是 | 离开消息；省略则不发送。 可选。 |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | 否 | 本次会话结束的原因。自 1.99 起可用。 |

## player_kick

玩家正在被踢出。取消会让玩家留在服务器中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `reason` | `text` | 是 | 向玩家显示的原因。 |

## player_move_block

玩家移动到了另一个方块。监听器只会收到服务器接受的移动。取消会让服务器按正常流程拒绝移动：将玩家纠正回原位并将速度清零。拒绝前已产生的结果（重发支撑方块、脚步声、游戏事件、跳跃、重置下落状态、为检查移动而加载的区块）不撤销，与其他被拒绝的移动相同。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | `block_pos` | 否 | 离开的方块。 |
| `to` | `block_pos` | 否 | 进入的方块。 |
| `cause` | [`enum:MoveCause`](types.md#movecause) | 否 | 玩家移动的原因。 |

## player_teleport

玩家即将传送。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | `vec3` | 否 | 玩家当前的位置。 |
| `to` | `vec3` | 是 | 玩家要前往的位置。 |
| `to_world` | [`handle:world`](README.md#handles) | 是 | 玩家即将前往的世界。 |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | 否 | 被传送的原因。 |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | 否 | 初始的相对标志。`to` 中始终使用绝对坐标。 |

## player_change_world

玩家已到达另一个世界。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | [`handle:world`](README.md#handles) | 否 | 玩家离开的世界。 |
| `to` | [`handle:world`](README.md#handles) | 否 | 玩家当前所在的世界。 |

## player_respawn

玩家正在重生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 是 | 玩家重生的世界。 |
| `at` | `vec3` | 是 | 玩家的重生位置。 |
| `reason` | `str` | 否 | 最初的原因 (`bed`, `anchor`, `forced`, `default`, `end`). |

## player_chat

玩家发送了一条已签名的聊天消息。可以取消消息或使用原版过滤掩码遮盖内容，但不能修改原文，以保留签名有效性（D45）。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `message` | `str` | 否 | 消息。 |
| `filter_mask` | `nbt` | 是 | 原版过滤掩码：`type`；部分遮盖时还包含长整数数组 `mask`。 可选。 |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | 是 | 不应收到此消息的玩家句柄。缺省或空列表不会排除任何玩家。替换列表会覆盖先前的排除项。可以排除发送者。重复、失效或非玩家句柄不会产生影响。 可选。 |

## command_preprocess

命令即将执行，由玩家在其区域内发出，或由控制台在同步屏障处发出。修改控制台的 `command` 需要 `console`，没有该能力时返回 `missing_capability`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 发出命令的玩家；由控制台发出时省略。 可选。 |
| `command` | `str` | 是 | 命令，不含玩家输入的开头 `/`。如果改成以 `/` 开头，只有某个插件的命令正好叫这个名称（例如 `//set`）时才会运行，否则会被丢弃。 |

## player_interact_block

玩家对方块使用了物品，或空手点击了方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 被点击的方块面。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。 |
| `item` | `item` | 否 | 该手持有的物品；空手时省略。 可选。 |
| `use_block` | `bool` | 是 | 允许被点击的方块响应，例如打开菜单。默认为 `true`。如果点击继续，实时实例仍可处理它并打开自己的菜单。 |
| `use_item` | `bool` | 是 | 允许方块使用手中的物品，也允许物品生效或被放置。默认为 `true`。 |

## player_interact_entity

玩家对实体使用了物品，或空手点击了实体。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。 |
| `drop_leads` | `bool` | 是 | 本次点击解开的拴绳是否会作为物品掉落。默认为 `true`。设为 `false` 可阻止掉落，同时保留点击操作。自 1.110 起可用。 |

## block_break

玩家破坏了方块。取消会保留方块。如果破坏会更新某个插件用 `block_rules` 声明的方块，则无法取消。如果破坏触发的进度奖励执行了服务器无法撤销的操作（例如插件命令或更改另一名玩家或其他实体），也无法取消：此时方块已消失，奖励函数也已运行，`event_cancel` 会返回 `denied`。仍可更改 `drops` 和 `xp`，但已生成过的类别（例如箱子内的物品或熔炉的经验）除外；对该类别调用 `event_set_field` 会返回 `denied`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 其运行时方块状态 ID。 |
| `drops` | `list:item` | 是 | 掉落的物品。 |
| `xp` | `i32` | 是 | 掉落的经验值。 |
| `input_flags` | `i32` | 否 | 方块破坏执行刻客户端最后报告的移动输入（包括次级破坏）：前进 1，后退 2，左移 4，右移 8，跳跃 16，潜行 32，疾跑 64。未定义的高位会清零。这些值不是物理键码，也不代表实际移动。 可选。 |

## block_place

玩家正在放置方块。此事件在服务器写入方块或消耗物品之前触发，因此取消后世界和手持物品堆都保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 放置位置。 |
| `state` | `u32` | 是 | 其运行时方块状态 ID。 |
| `against` | `block_pos` | 否 | 放置时所依附的方块。 |

## item_drop

玩家正在丢出物品。取消会将物品留在原处。创造模式玩家丢出的是新生成的物品，因此取消后其物品栏不会增加任何物品。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 是 | 丢出的物品堆叠。 |

## item_pickup

玩家即将拾取物品实体。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 物品实体。 |
| `item` | `item` | 否 | 其物品堆叠。 |
| `remaining` | `i32` | 否 | 按首个处理器运行前的物品栏状态，预计会留在地上的物品数量。自 1.108 起可用。 |
| `show_pickup` | `bool` | 是 | 拾取整堆物品时，是否向追踪该物品的玩家发送拾取动画。初始值为 true。客户端会同时播放拾取音效。自 1.108 起可用。 |

## item_consumed

玩家吃完或喝完了物品。取消会保留物品且不产生效果。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 物品堆叠。 |

## inventory_click

玩家点击了打开的容器或自己的物品栏，包括虚拟容器。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 打开的物品栏。 |
| `slot` | `i32` | 否 | 槽位；点击窗口外时为 -999。 |
| `button` | `i32` | 否 | 鼠标按键或快捷栏按键。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击执行的操作。 |
| `carried` | `item` | 否 | 光标上的物品堆，为空时省略。 可选。 |
| `reserved_view` | `i64` | 否 | 预留菜单的视图编号。自 1.62 版起提供。 可选。 |
| `reserved_by` | `str` | 否 | 拥有此预留视图的插件。自 1.62 版起提供。 可选。 |
| `loot_prepare` | `bool` | 否 | 在第二次调用时为 `true`。其他检查均通过后，只有预留插件会收到此次调用。自 1.62 版起提供。 可选。 |
| `loot_approve` | `bool` | 是 | 只有预留插件可以批准点击。两次调用都必须设为 `true`，改回 `false` 即可撤回批准。自 1.62 版起提供。 可选。 |

## container_open

玩家正在打开容器。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 容器所在的方块。如果容器没有对应方块（例如实体的容器），则省略。 可选。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 容器的物品栏。 |
| `reserved_by` | `str` | 否 | 预留了这个尚未开启的容器的插件。自 1.62 版起提供。 可选。 |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | 是 | 只有预留插件可以请求 `roll`（抽取战利品）或 `resume`（恢复已保存的视图）。将值改回 `none` 即可撤回请求。自 1.62 版起提供。 可选。 |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | 否 | 只有预留插件会收到结果。值为 `resume` 时物品栏为空，值为 `roll` 时物品栏中有新抽取的战利品。自 1.62 版起提供。 可选。 |

## container_close

玩家关闭了容器。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 容器的物品栏。 |

## craft_item

玩家正在取出合成结果。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `recipe` | `str` | 否 | 配方 ID。 |
| `result` | `item` | 是 | 结果。 |
| `grid` | `nbt` | 否 | 本次合成开始时的原料堆。按行排列，以从零开始的格子编号为键，省略空格。 |
| `width` | `i32` | 否 | 合成栏宽度。背包为 2，工作台为 3。 |
| `batch` | `i32` | 否 | 这次点击中的合成序号，从 1 开始。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击操作。 |
| `button` | `i32` | 否 | 鼠标按钮或快捷栏按键。 |

## entity_spawn

实体即将进入世界，不论由什么引起。取消后它就不会出现。此时它还不在世界中：只有此事件的处理器能读取它，处理器请求的操作会在它进入之后执行。随已保存的区块或玩家一起回来的实体、穿过传送门的实体以及玩家本身都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | 否 | 实体生成的原因。 |
| `parent` | [`handle:entity`](README.md#handles) | 否 | 潜影贝复制自身时设置，指向已经传送的原潜影贝。取消后不会生成新的潜影贝，原来的潜影贝仍在传送目的地。以后的版本可能会为其他生成设置它，因此请检查实体的类型。 可选。 |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | 否 | 若已知，表示这个新经验球来自何种奖励。自 1.114 起可用。以后的版本可能会为其他经验球设置它，因此缺失时请视为来源未知。 可选。 |

## entity_remove

实体已永久消失：被杀死、被丢弃或自然消失。此事件在该刻所有生物的回合结束后触发，只有它的处理器还能读取该实体消失时的状态。随区块或玩家一起卸载的实体、穿过传送门的实体以及玩家都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `reason` | `str` | 否 | 原版移除原因：被杀死（包括 `/kill`）为 `killed`，其他情况均为 `discarded`。 |

## entity_damage

玩家或生物即将受到伤害。取消后就像这次攻击从未发生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 伤害类型。 |
| `attacker` | [`handle:entity`](README.md#handles) | 否 | 攻击实体（如有）。 可选。 |
| `amount` | `f32` | 是 | 盾牌和护甲减免前的伤害。在伤害冷却期间，只是超出上次攻击的部分。须为不小于 0 的有限值。 |
| `knockback` | `f64` | 是 | 伤害自带的推开力度。须为不小于 0 的有限值。 |
| `context_owner` | `str` | 否 | 提供上下文的插件 ID。 可选。 |
| `context` | `nbt` | 否 | 该插件为此次命中提供的复合标签。 可选。 |

## entity_death

一个生物死亡。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `killer` | [`handle:player`](README.md#handles) | 否 | 最近 100 刻内伤害过该实体的玩家（如有）。 可选。 |
| `weapon` | `item` | 否 | 击杀者在该生物死亡时所用武器的快照。 可选。 |
| `drops` | `list:item` | 是 | 掉落的物品。 |
| `xp` | `i32` | 是 | 掉落的经验值。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 导致受害者死亡的伤害类型（如已知）。 可选。 |
| `attacker` | [`handle:player`](README.md#handles) | 否 | 造成致命伤害的在线玩家（如已知）。获得击杀归属的玩家可能不同。 可选。 |
| `direct` | `bool` | 否 | 已知两个实体时，表示伤害是否由致因实体直接造成。 可选。 |

## entity_heal

玩家或生物即将恢复生命值。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `amount` | `f32` | 是 | 生命值点数，须为不小于 0 的有限值。 |
| `reason` | `str` | 否 | 恢复原因：`eating`、`peaceful`、`regen`、`magic` 或 `wither`。 |
| `source` | [`enum:HealSource`](types.md#healsource) | 否 | 使生命值恢复的具体原因。自 1.111 起提供。旧版宿主仅通过 `reason` 表明原因。 可选。 |

## effect_apply

在对单个目标施加药水或消耗品效果前触发。取消仅跳过本次效果。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 状态效果。 |
| `duration` | `i32` | 是 | 经游戏缩放后的持续时间。可设为正整数游戏刻或代表无限的 -1。当 `instant` 为 true 时只读。 |
| `amplifier` | `i32` | 是 | 等级减一，范围为 0 到 255。 |
| `cause` | `str` | 否 | 效果的施加方式，取值为 `drink`、`consume`、`splash`、`cloud` 或 `arrow`。 |
| `instant` | `bool` | 否 | 本次剂量是否立即生效而非作为持续效果加入列表。为 true 时，`duration` 和 `flags` 为只读。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 接受效果的玩家。目标为生物时省略。 可选。 |
| `potion` | `str` | 否 | 基础药水的命名空间 ID，保留 `long_` 或 `strong_` 前缀。没有基础药水时省略。 可选。 |
| `source_uuid` | `str` | 否 | 使用者、投掷者、区域效果云所有者或射手的 UUID。未知时省略。 可选。 |
| `flags` | `u32` | 是 | 与 entity_add_effect 的标志位相同。环境效果为 1，粒子为 2，图标为 4，可相加。当 `instant` 为 true 时只读。 |
| `current_duration` | `i32` | 否 | 发送事件时同类生效效果的剩余刻数。-1 表示无限。目标没有该效果时省略。 可选。 |
| `current_amplifier` | `i32` | 否 | 该生效效果的放大倍数，不含隐藏效果。 可选。 |
| `current_flags` | `u32` | 否 | 该生效效果的显示标记，与 flags 使用相同的位。 可选。 |
| `cloud_uuid` | `str` | 否 | 区域效果云的 UUID。同一朵云多次施加效果时该值不变。仅在效果来自云时提供。 可选。 |

## projectile_hit

弹射物即将命中实体或方块。取消对实体的命中会让它越过该实体继续飞行。取消对方块的命中会让方块保持原样，弹射物也不会在那里产生效果。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 弹射物。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被击中的实体（如有）。 可选。 |
| `pos` | `block_pos` | 否 | 被击中的方块（如有）。 可选。 |

## explosion

爆炸即将破坏方块并对实体造成伤害。取消会阻止整个爆炸，包括声音。处理函数可以从 `blocks` 中移除方块；添加的会被忽略。更改 `power` 会重新计算方块，此时忽略 `blocks`。若要让某处免受爆炸影响，`world_guards_set` 无需调用插件即可做到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `center` | `vec3` | 否 | 中心位置。 |
| `power` | `f32` | 是 | 爆炸威力。 |
| `blocks` | `list:block_pos` | 是 | 爆炸破坏的方块。 |
| `entities` | [`list:handle:entity`](README.md#handles) | 否 | 爆炸波及的实体。 |
| `cause` | `i32` | 否 | 爆炸的种类，使用 `world_guards_set` 的原因编号：4 为 TNT，5 为苦力怕，6 为火球，7 为凋灵，8 为其他。1.11 起的宿主会发送。 可选。 |
| `source` | `str` | 否 | 爆炸实体的类型，例如 `minecraft:tnt`；没有实体时为空，例如床。1.11 起的宿主会发送。 可选。 |
| `actor` | `nbt` | 否 | 引发爆炸者。服务器知道时，为一个复合标签，其中 `uuid` 为四个整数。1.11 起的宿主会发送。 可选。 |

## entity_target

生物正在选择新目标。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `target` | [`handle:entity`](README.md#handles) | 是 | 新目标；没有目标时省略。 可选。 |

## portal_use

玩家或其他实体即将穿过传送门，此时出口尚未建造。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `from` | [`handle:world`](README.md#handles) | 否 | 实体离开的世界。 |
| `to` | [`handle:world`](README.md#handles) | 否 | 实体前往的世界。 |
| `entry` | `block_pos` | 否 | 在 `from` 中触发传送的传送门方块。对旁观者来说，这是他们点击的方块。自 1.115 起可用。 |
| `gateway_exact` | `bool` | 否 | 仅末地折跃门提供。表示是否直接使用链接指定的方块。 可选。 |
| `gateway_link` | `block_pos` | 否 | 已保存的出口方块（如有）。实际搜索到的落点可能不同。 可选。 |
| `gateway_destination` | `vec3` | 是 | 仅本次行程使用的同一世界内的精确落点。需要 `world_write`。 可选。 |

## chunk_load

区块已加载到区域中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `chunk` | [`handle:chunk`](README.md#handles) | 否 | 区块。 |
| `generated` | `bool` | 否 | 是否刚刚生成。 |

## chunk_unload

区块即将卸载。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `chunk` | [`handle:chunk`](README.md#handles) | 否 | 区块。 |

## block_physics

方块即将响应相邻方块的变化。取消会跳过此次更新。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 更新的方块。 |
| `state` | `u32` | 否 | 其运行时方块状态 ID。 |
| `source` | `block_pos` | 否 | 发生变化的相邻方块。 |

## redstone_change

红石粉的信号强度正在变化。其他元件不会触发此事件。修改后的 `new_power` 会限制在 0 到 15。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 红石元件。 |
| `old_power` | `i32` | 否 | 变化前的信号强度。 |
| `new_power` | `i32` | 是 | 变化后的信号强度。 |

## piston_move

活塞即将伸出或缩回。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 活塞。 |
| `extending` | `bool` | 否 | 活塞是否伸出。 |
| `blocks` | `list:block_pos` | 否 | 活塞移动的方块。 |
| `destroyed` | `list:block_pos` | 否 | 活塞破坏的方块。自 1.5 起。 |
| `affected` | `list:block_pos` | 否 | 此次移动会改变的每个位置，各列一次：活塞、活塞头、被移动方块的原位置和新位置、被破坏的方块，以及粘性活塞收回时让仍在移动的方块停下的位置。自 1.5 起。 |

## weather_change

世界的天气正在变化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `raining` | `bool` | 是 | 是否下雨。 |
| `thundering` | `bool` | 是 | 是否打雷。 |

## tick_start

一个游戏刻即将开始。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `tick` | `i64` | 否 | 游戏时间。 |

## tick_end

游戏刻的世界处理阶段已完成，在各区域及全局阶段触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `tick` | `i64` | 否 | 游戏时间。 |

## datapack_reload

数据包已重载，原因是执行了 `/reload` 或更改了所选的数据包。标签解析结果可能已变化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | 否 | `core` |

## server_started

服务器已完成启动，正在监听玩家连接。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `game_port` | `i32` | 否 | 启动时的 Java 版 TCP 端口。只有端口已确定且配置的本地身份验证提供程序已启用时才会提供此字段。 可选。 |

## server_stopping

服务器即将停止，尚未执行保存。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | 否 | `core` |

## autosave

自动保存即将开始。插件数据会一并保存。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | 否 | `core` |

## plugin_enabled

另一个插件已完成加载。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `plugin` | `str` | 否 | 其 ID。 |

## plugin_disabled

另一个插件已被禁用或卸载。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `plugin` | `str` | 否 | 其 ID。 |
| `reason` | `str` | 否 | 原因：`unload`、`reload`、`faults` 或 `budget`。 |

## player_login

客户端已登录，服务器已检查封禁、白名单和空余名额。如果服务器拒绝登录，事件初始为已取消，并附带服务器给出的原因。取消会拒绝登录并告知原因。撤销取消可通过拒绝登录的那项检查，但其他检查仍然有效。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `address` | `str` | 否 | 客户端地址；使用代理时为转发的地址。 |
| `transferred` | `bool` | 否 | 连接是否来自服务器转移。 |
| `reason` | `text` | 是 | 取消时拒绝登录的原因。 |

## player_transfer

玩家即将被 `/transfer` 或 `player_transfer` 送往另一台服务器。取消会让玩家留在此处。热重启自身的转移不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `host` | `str` | 是 | 服务器的主机名或地址。为空时保留原值。 |
| `port` | `i32` | 是 | 服务器端口。超出 1 至 65535 时保留原值。 |

## hot_restart_adopt

热重启将玩家交接到了当前进程。此事件代替 `player_join`，不发送加入消息。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `how` | [`enum:Adoption`](types.md#adoption) | 否 | 交接方式。 |

## player_move

玩家自行移动或转身，在 `player_move_block` 之前触发。取消会让玩家返回原位并恢复原先朝向。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | `vec3` | 否 | 玩家之前的位置。 |
| `to` | `vec3` | 否 | 玩家要前往的位置。 |
| `from_yaw` | `f32` | 否 | 变化前的偏航角。 |
| `from_pitch` | `f32` | 否 | 变化前的俯仰角。 |
| `to_yaw` | `f32` | 否 | 变化后的偏航角。 |
| `to_pitch` | `f32` | 否 | 变化后的俯仰角。 |

## tab_complete

玩家请求了命令补全建议。处理器执行完毕后，宿主发送剩余建议中的前 1000 条。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `command` | `str` | 否 | 玩家输入的内容，不含开头的斜杠。 |
| `suggestions` | `list:str` | 是 | 命令补全建议，每条都替换命令中的同一段。 |

## virtual_interact

玩家攻击或使用了已显示的假实体。只有拥有该实体的插件会收到此事件，并计入客户端预算。不会执行原版实体操作。`hand`、`hit` 和 `secondary` 字段由客户端提供。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `object` | [`handle:virtual_object`](README.md#handles) | 否 | 当前假实体的虚拟对象，而非其网络 ID。 |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | 否 | 攻击或交互。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。攻击时省略。 可选。 |
| `hit` | `vec3` | 否 | 命中点相对于实体的位置。攻击时省略。 可选。 |
| `secondary` | `bool` | 否 | 玩家是否按住潜行键。攻击时省略。 可选。 |

## player_death

玩家死亡，此时带有消失诅咒的物品已经消失，尚未掉落任何东西。开启 `keepInventory`（或处于旁观模式）时，`drops` 为空且 `xp` 为 0。其他战利品表不在 `drops` 中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 死亡位置。 |
| `drops` | `list:item` | 是 | 掉落的背包和装备物品堆，按槽位顺序排列。 |
| `xp` | `i32` | 是 | 掉落的经验。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 导致受害者死亡的伤害类型（如已知）。 可选。 |
| `attacker` | [`handle:player`](README.md#handles) | 否 | 造成致命伤害的在线玩家（如已知）。获得击杀归属的玩家可能不同。 可选。 |
| `direct` | `bool` | 否 | 已知两个实体时，表示伤害是否由致因实体直接造成。 可选。 |
| `killer` | [`handle:player`](README.md#handles) | 否 | 获得击杀归属的在线玩家（如有）。 可选。 |
| `weapon` | `item` | 否 | 受害者死亡时获得击杀归属的玩家的武器快照。 可选。 |

## player_swing

客户端请求挥动主手。取消后，其他玩家看不到挥手动画。攻击强度仍会重置。自 1.113 起可取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 主手。 |
| `item` | `item` | 否 | 主手中的物品堆，空手时省略。 可选。 |
| `sneaking` | `bool` | 否 | 服务器是否认为玩家正在潜行。 |

## player_slot_change

客户端请求切换快捷栏槽位。取消时保留并重发原槽位，不中断物品使用。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `old_slot` | `i32` | 否 | 当前槽位，范围为 0 到 8。 |
| `new_slot` | `i32` | 否 | 请求的槽位，范围为 0 到 8。 |

## falling_block_land

下落方块已落地放置，或将改为掉落物品。落地推迟或实体超时时不触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 下落方块实体，在事件期间可读取。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 落地所在的世界。 |
| `pos` | `block_pos` | 否 | 落地的方块位置。 |
| `state` | `u32` | 否 | 落地或下落的方块状态。 |
| `dropped` | `bool` | 否 | 是否掉落物品而非放置方块。 |

## resource_pack_status

客户端报告资源包状态。配置阶段使用网络作用域，游戏阶段使用区域作用域。不改变必需资源包的处理。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 配置阶段的连接。 可选。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 游戏阶段的玩家。 可选。 |
| `pack` | `str` | 否 | 带连字符的资源包 UUID。 |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | 否 | 客户端报告的状态。 |

## player_break_check

玩家即将挖掉一个方块。取消此事件可在方块被移除、工具受损、掉落物生成或发放进度奖励之前阻止破坏。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 挖掘前方块状态的运行时 ID。 |
| `op` | `i64` | 否 | 本次服务器会话中的操作编号。 |
| `origin` | `i64` | 否 | 直接破坏方块的操作编号。直接破坏时等于 `op`。 |
| `secondary` | `bool` | 否 | 此次破坏是否由插件请求。 |
| `input_flags` | `i32` | 否 | 方块破坏执行刻客户端最后报告的移动输入（包括次级破坏）：前进 1，后退 2，左移 4，右移 8，跳跃 16，潜行 32，疾跑 64。未定义的高位会清零。这些值不是物理键码，也不代表实际移动。 可选。 |

## player_mined

生存模式下的玩家成功采集了一个方块。只有玩家的直接破坏才能发起新一轮请求。需要 `mine_as_player`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 挖掘前方块状态的运行时 ID。 |
| `op` | `i64` | 否 | 本次服务器会话中的操作编号。 |
| `origin` | `i64` | 否 | 直接破坏方块的操作编号。直接破坏时等于 `op`。 |
| `secondary` | `bool` | 否 | 此次破坏是否由插件请求。 |
| `xp` | `i32` | 否 | 掉落物调整后，本次采掘仍在队列中的直接经验值。无法取得时为零。 |
| `instant_xp` | `bool` | 是 | 设为 true 可请求立即拾取本次经验，默认为 false。服务器先修复符合条件的装备，再将剩余经验交给采掘者。 |
| `input_flags` | `i32` | 否 | 方块破坏执行刻客户端最后报告的移动输入（包括次级破坏）：前进 1，后退 2，左移 4，右移 8，跳跃 16，潜行 32，疾跑 64。未定义的高位会清零。这些值不是物理键码，也不代表实际移动。 可选。 |

## player_break_result

`try_break_as_player` 的结果。仅发送给提出请求且仍启用的插件。需要 `mine_as_player`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `request` | `i64` | 否 | 请求编号。 |
| `origin` | `i64` | 否 | 最初直接破坏方块的操作编号。 |
| `op` | `i64` | 否 | 此次破坏尝试的操作编号。若在破坏检查前被拒绝，则为零。 |
| `pos` | `block_pos` | 否 | 请求挖掘的方块。 |
| `reason` | `str` | 否 | 成功时为 `mined`。否则为 `denied`、`offline`、`interrupted`、`wrong_world`、`wrong_region`、`out_of_reach`、`unloaded`、`stale`、`tool_changed` 或 `not_harvestable`。 |
| `check_failed` | `bool` | 否 | 仅当必需的采掘检查失败或无法运行时为真。原因仍为 `denied`。仅主动拒绝不会设置此字段。 可选。 |

## virtual_menu

仅发送给被跟踪菜单所有者的只读通知。常规的 `container_open` 和 `inventory_click` 处理器仍可取消操作。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | 否 | `virtual` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `uuid` | `str` | 否 | 玩家的 UUID，采用小写字母并带连字符，断开连接后仍会提供。 |
| `view` | `i64` | 否 | `inventory_track_virtual` 返回的视图编号。 |
| `key` | `i64` | 否 | 插件开始跟踪菜单时提供的编号。 |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | 否 | 此视图上发生的事件。 |
| `size` | `i32` | 否 | 玩家物品栏上方的显示槽位数量。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家，仅在连接期间提供。 可选。 |
| `slot` | `i32` | 否 | 槽位；点击窗口外时为 -999。 可选。 |
| `button` | `i32` | 否 | 鼠标按键或快捷栏按键。 可选。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击执行的操作。 可选。 |
| `carried` | `item` | 否 | 光标上的物品堆，为空时省略。 可选。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 按菜单槽位顺序排列的只读快照，仅在本次回调中有效。`click` 时先是菜单的槽位，然后是玩家的槽位。`closed` 时只有菜单自己的槽位，且仅当玩家可以在菜单中移动物品时才有。 可选。 |

## block_break_check

在模拟玩家破坏方块前触发，包含目标方块的方块实体数据。需要 `action_audit`。否决不可撤销。只允许读取、写入日志和取消操作。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `record` | `nbt` | 否 | 不可修改的操作记录。字段说明见事件指南。 |

## block_break_committed

玩家移除方块后触发。需要 `action_audit`。记录包含目标方块和可追溯到其容器的掉落物，不涵盖整个游戏刻。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `record` | `nbt` | 否 | 不可修改的操作记录。字段说明见事件指南。 |

## item_pickup_committed

拾取掉落物导致玩家物品栏发生变化后触发，包括部分拾取。需要 `action_audit`。仅凭 UUID 相同无法排除物品堆曾经合并的可能。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `record` | `nbt` | 否 | 不可修改的操作记录。字段说明见事件指南。 |

## world_restore_result

`world_restore` 的结果。仅发送给提出请求且仍启用的插件。需要 `action_audit`。发生冲突时不做任何更改。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `request` | `i64` | 否 | 请求编号。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `record` | `nbt` | 否 | 结果、计划中的 `key` 以及所有冲突。字段说明见世界与方块指南。 |

## brew

在有效酿造的最后一刻、消耗原料前触发。取消时保留输入并暂停本批酿造。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 酿造台所在的世界。 |
| `pos` | `block_pos` | 否 | 酿造台的位置。 |
| `ingredient` | `item` | 否 | 酿造台消耗一个原料前的物品堆。 |
| `bottles` | `nbt` | 否 | 以有瓶子的槽位（`0`、`1`、`2`）为键的输入物品堆。 |
| `recipes` | `nbt` | 否 | 以瓶子槽位为键的匹配配方 ID。 |
| `results` | `nbt` | 是 | 以瓶子槽位为键的输出物品堆。一次性替换整个复合标签，保留原有键，每个改动的槽位只能放一个物品。 |
| `ticks` | `i32` | 否 | 本批酿造的总游戏刻数。 |

## brew_start

酿造台消耗一份燃料开始新一批酿造后触发。载入已保存的酿造进度时不会再次触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 酿造台所在的世界。 |
| `pos` | `block_pos` | 否 | 酿造台的位置。 |
| `ingredient` | `item` | 否 | 酿造台消耗一个原料前的物品堆。 |
| `bottles` | `nbt` | 否 | 以有瓶子的槽位（`0`、`1`、`2`）为键的输入物品堆。 |
| `recipes` | `nbt` | 否 | 以瓶子槽位为键的匹配配方 ID。 |
| `ticks` | `i32` | 是 | 计算出的酿造时间。设为 1 到 32767 游戏刻可同时更改剩余时间和总时间。 |

## player_use_item

玩家使用手中物品之前，不针对方块或实体。客户端也可能在交互未被处理后发送此请求。取消时，正常使用和替代冷却都不会发生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。 |
| `item` | `item` | 否 | 物品堆叠。 |
| `sneaking` | `bool` | 否 | 服务器是否认为玩家正在潜行。 |
| `handled` | `bool` | 是 | 设为 true 可替代正常使用。请求的冷却时间应用于原物品。除非 `after_use` 或事务改变物品，否则物品会留在手中。 |
| `cooldown_ticks` | `i32` | 是 | 1 到 72000 表示为物品的原冷却组开始相应游戏刻数的冷却，无论是否替代使用。冷却从使用开始时计算，并取代物品自身的冷却。0 表示不开始冷却，正常使用仍保留物品自身的冷却。 |
| `after_use` | `item` | 是 | 提议留在手中的物品堆。需要 `world_write`。空复合标签会清空手中的物品，空字节序列会撤回提议。物品堆无效、无法保存、数量增加、物品 ID 或实际生效的 `use_cooldown` 改变时，都会返回 `bad_argument`。同一次使用中已暂存事务时返回 `conflict`。处理函数返回时，若 `handled` 为 false，则丢弃提议。`Observe` 看到的是生效前的提议。若使用被取消或手中物品发生变化，修改和冷却都不会生效。 可选。 |

## player_crafted

整个点击操作提交后，按顺序逐批通知合成结果。被拒绝的点击不会触发通知。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `recipe` | `str` | 否 | 配方 ID。 |
| `result` | `item` | 否 | 已批准的配方产物，尚未进行地图处理或丢弃物品的修改。 |
| `grid` | `nbt` | 否 | 本次合成开始时的原料堆。按行排列，以从零开始的格子编号为键，省略空格。 |
| `width` | `i32` | 否 | 合成栏宽度。背包为 2，工作台为 3。 |
| `batch` | `i32` | 否 | 这次点击中的合成序号，从 1 开始。 |
| `batches` | `i32` | 否 | 本次点击实际提交的总批数。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击操作。 |
| `button` | `i32` | 否 | 鼠标按钮或快捷栏按键。 |

## player_effect_removed

在线玩家的一个效果已移除。下次插件同步时按移除顺序通知。隐藏效果生效属于更新。死亡时静默重置或断开连接不会触发本事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 被移除的状态效果。 |
| `active_again` | `bool` | 否 | 发送通知时，同类效果是否已再次生效。 |

## player_item_wear

在下一游戏刻按玩家汇总附魔和同刻修复（如经验修补）后的净耐久损失，每个磨损槽位保留一条记录。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `changes` | `nbt` | 否 | 复合标签列表，包含 slot（玩家菜单索引 0-45，或 46 表示打开菜单的光标）、item（该物品在本刻首次耐久变化前的物品堆）、max（最大耐久值）和 left（剩余耐久值，损坏时为 0）。 |

## player_equipment_changed

插件同步时玩家最终的装备状态。首次观察、重生和插件重载时发送全新快照。之后合并数量和组件等变化，省略空槽位。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 穿戴或手持这些物品的玩家。 |
| `revision` | `i64` | 否 | 本次连接中的正数观察序号。新版本会完整替换上一份快照。 |
| `initial` | `bool` | 否 | 全新快照为 true，即使所有槽位都为空。 |
| `before` | `nbt` | 否 | 按槽位记录的上一套装备。全新快照中为空复合标签。 |
| `after` | `nbt` | 否 | 使用以下槽位名记录当前物品堆（mainhand, offhand, feet, legs, chest, head, body, saddle）。 |
| `unavailable` | `bool` | 否 | 当前装备超出事件容量时为 true，两个复合标签都为空。请丢弃之前的加成并等待全新快照。 可选。 |

## player_action

玩家已完成的操作，无法取消。可选字段仅描述本次操作。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行操作的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 操作所在的世界。 |
| `action` | `str` | 否 | 操作键，详见事件指南。 |
| `tick` | `i64` | 否 | 操作发生时的服务器刻。 |
| `x` | `f64` | 否 | 玩家的 x 坐标。 |
| `y` | `f64` | 否 | 玩家的 y 坐标。 |
| `z` | `f64` | 否 | 玩家的 z 坐标。 |
| `target` | `i32` | 否 | 该世界内临时的实体 ID，不能用作持久句柄。 可选。 |
| `item` | `str` | 否 | 相关物品的注册键。 可选。 |
| `weapon` | `str` | 否 | 射出投射物的弓或弩的注册键（如有）。 可选。 |
| `slot` | `str` | 否 | 修复物品所在的装备栏位。 可选。 |
| `amount` | `i32` | 否 | 本次修复恢复的耐久点数。 可选。 |
| `block` | `block_pos` | 否 | 目标方块（如有）。 可选。 |
| `mend_slot` | `i32` | 否 | 修补时物品所在的物品栏索引，若在物品栏之外则为 -1。仅用于 `mending`。 可选。 |
| `xp_spent` | `i32` | 否 | 本次 `mending` 消耗的经验。免费修补时为零。 可选。 |
| `xp_left` | `i32` | 否 | 本次 `mending` 完成后、下次修补或获得经验事件之前剩余的经验。 可选。 |
| `xp_source` | `str` | 否 | 用于 `mending` 的经验来源，为 `orb` 或 `mining`。 可选。 |

## block_placed

主方块已放置并完成更新。如需在放置前取消，请使用 block_place。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行操作的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 操作所在的世界。 |
| `pos` | `block_pos` | 否 | 主方块的位置。 |
| `state` | `u32` | 否 | 放置后的运行时状态 ID。 |
| `against` | `block_pos` | 否 | 点击的方块。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。 |
| `item` | `str` | 否 | 原物品的注册键。 |
| `tick` | `i64` | 否 | 操作发生时的服务器刻。 |

## piston_committed

活塞开始移动。在激活装置前，请检查目标位置的最终状态。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 操作所在的世界。 |
| `pos` | `block_pos` | 否 | 活塞位置。 |
| `extending` | `bool` | 否 | 是否伸出。 |
| `blocks` | `list:block_pos` | 否 | 按移动顺序排列的源位置。 |
| `destinations` | `list:block_pos` | 否 | 各源位置对应的目标位置。 |
| `states` | `nbt` | 否 | 按相同顺序存放源状态 ID 的整数数组。 |
| `destroyed` | `list:block_pos` | 否 | 被破坏的位置。 |

## player_attack_entity

玩家即将亲手攻击触及范围内的实体：生物、其他玩家、物品展示框、画、盔甲架、载具或其他可被攻击的实体。横扫和突刺会对命中的每个实体各询问一次。取消后实体保持原样，不受伤害、击退或点燃。弹射物不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体，也可能是玩家。 |

## player_boxes_changed

玩家所在的、由本插件 `world_guards_set` 设置了标签的区域框与上一刻不同：玩家步行、骑乘、被传送、更换世界或加入服务器，或者区域框本身发生了变化。只告知拥有这些区域框的插件，每刻最多一次，在移动之后。玩家离开服务器时不会告知其离开区域框，而是由 `player_quit` 告知。要阻止进出，请在区域框中拒绝 45 或 46。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 玩家现在所在的世界，进入的区域框就在其中。 |
| `change` | `nbt` | 否 | 包含两个标签整数数组的复合标签：`entered` 为进入的，`left` 为离开的。离开的区域框可能属于之前所在的世界。 |

## player_experience_gain

玩家即将从经验球或通过 `instant_xp` 收取的采掘中获得经验，此时经验修补已取走其份额。取消后玩家得不到经验，但经验球仍会消耗。命令、进度和插件给予的经验不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `amount` | `i32` | 是 | 经验值点数，不小于 0。 |
| `reason` | `str` | 否 | 来源：`orb` 或 `mining`。 |

## player_level_change

玩家的等级与插件上次得知的不同，无论原因是经验、附魔、铁砧、命令、插件还是重生时失去等级。在下一次插件屏障处送达，期间的多次变化合并为一次。加入服务器不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `old_level` | `i32` | 否 | 之前的等级。 |
| `new_level` | `i32` | 否 | 现在的等级。 |

## world_state_change

世界的时间被改动，时钟开始或停止，或其天气、难度、PvP 或生物生成与之前不同，无论原因为何。时间流逝不会触发。在下一个插件屏障处按更改发生的顺序送达，每个世界的每个字段一个事件，期间的多次更改合并为一个。`weather_change` 可以事先拒绝天气变化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | 否 | 改变的内容。 |
| `cause` | [`enum:StateCause`](types.md#statecause) | 否 | 改变它的原因，有多个时为最后一个。 |
| `before` | `i64` | 否 | 之前的值，含义由 `what` 决定。 |
| `after` | `i64` | 否 | 改变后的值。走动中的时钟此后可能已继续前进。 |

## game_rule_change

某条游戏规则有了新值。在下一个插件屏障处送达，与 `world_state_change` 一起按顺序排列，期间的多次更改合并为一个。将规则设为其已有的值不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `rule` | `str` | 否 | 规则的 ID，例如 `minecraft:keep_inventory`。 |
| `cause` | [`enum:StateCause`](types.md#statecause) | 否 | 改变它的原因，有多个时为最后一个。 |
| `before` | `str` | 否 | 之前的值：`true`、`false` 或整数。 |
| `after` | `str` | 否 | 现在的值。 |

## player_advancement_awarded

此事件会告知是哪项条件使玩家完成了进度。事件在发放奖励和发布公告之前触发，奖励和公告都可能延迟。撤销进度后再次完成会再次收到通知。重复授予同一条件没有效果。在插件实时调用期间完成进度不会触发此事件，包括通过 `live_player_grant` 授予条件的情况。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 完成进度的玩家。 |
| `advancement` | `str` | 否 | 进度的注册表 ID，例如 `minecraft:story/root`。 |
| `criterion` | `str` | 否 | 授予后使玩家完成该进度的条件。 |

## projectile_launch

玩家发射箭、用弩发射烟花火箭、投掷药水、末影珍珠、雪球、冰球、鸡蛋、附魔之瓶或风弹，或抛出鱼钩前会触发此事件。每一发都可以单独取消。取消后，弹射物不会生成，生成时的附魔效果也不会触发。物品仍算作已使用，物品消耗和武器磨损照常结算。只有 `velocity` 可以修改。实体进入世界之前，`projectile` 句柄没有对应的快照。鱼钩没有 `item` 字段。投掷三叉戟不会触发此事件，物品栏和弹射物的行为照常。生物或发射器发射弹射物、手持使用烟花火箭、召唤实体、转移或加载实体也不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 发射弹射物的玩家。 |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 即将发射的弹射物。它的句柄在进入世界前就已分配。 |
| `shooter` | [`handle:entity`](README.md#handles) | 否 | 发射弹射物的玩家的实体句柄。 |
| `item` | `str` | 否 | 弹射物所用物品或其来源物品堆的注册表 ID，例如 `minecraft:arrow`。鱼钩没有此字段。 可选。 |
| `pos` | `vec3` | 否 | 发射位置，以方块为单位。 |
| `velocity` | `vec3` | 是 | 初速度，以方块每刻为单位。 修改后的每个分量都必须是有限值，范围为 -10 到 10（含两端）。 |
| `fishing_max_distance` | `f64` | 是 | 仅在抛竿时提供。鱼钩最远可以离持有者多少格，初始值为 32。处理器可将其设为大于 0 且不超过 512 的值，不能清除。 可选。 |

## recipe_book_place

玩家在配方书中选择了一个配方，服务器即将把其物品移入打开的合成栏或熔炉。即使物品不足、只会显示缺少的部分，也会触发此事件。取消后不会移动任何物品。此操作不会触发 `inventory_click`。当玩家拥有所需物品且它们能组成配方时，`crafting_transfer` 也会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 打开的物品栏。 |
| `recipe` | `str` | 否 | 配方的 ID。 |
| `all` | `bool` | 否 | 是否通过 Shift 点击要求放入尽可能多的物品。 |

## player_attack_block

玩家用左键点击了方块：开始挖掘它，或在创造模式下或一击即碎时立即将其破坏。询问发生在方块出现任何变化之前，即音符盒发声、红石矿石发亮或工具的攻击效果运行之前，也在 `player_break_check` 之前。取消后方块保持原样，挖掘也随之结束，因此按住按键也不会将其破坏。方块及其内容（例如告示牌的文字）会重新发送给玩家。以下情况不会询问：触及不到的方块、位于出生点保护范围内或世界边界之外的方块、保护区域框不允许玩家破坏的方块、对玩家隐藏的方块，以及冒险模式不允许玩家破坏的方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 玩家所在的世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 被点击的方块面。 |
| `state` | `u32` | 否 | 其运行时方块状态 ID。 |
| `item` | `item` | 否 | 主手中的物品；为空时省略。 可选。 |

## projectile_prepare

在玩家给弩装填、齐射、投掷物品、抛竿、掷出末影之眼或使用烟花火箭之前触发一次。取消可保留弹药、已装填的投射物和耐久度。装填和发射是两次独立的使用操作。收竿和使用激流不会触发此事件。跳过询问时也会拒绝本次使用。末影之眼在搜索要塞前询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 使用物品的玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 所用的手。 |
| `item` | `item` | 否 | 使用前手中完整的物品堆叠，包含所有已装填的投射物。 |
| `ammo` | `item` | 否 | 取用前选中的弹药堆叠，或用弩发射时已装填的第一枚投射物。不需要单独弹药时省略。 可选。 |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | 否 | 玩家是在装填还是发射。 |
| `power` | `f32` | 否 | 拉弓力度，取值为 0.1 到 1。其他物品没有此字段。 可选。 |

## projectile_fired

玩家发射的每枚投射物被世界接纳后触发一次，包括掷出的三叉戟、手动使用的烟花火箭和末影之眼。取消发射或拒绝生成时不会触发。此事件先于生成时的附魔效果执行。玩家的预算用尽或事件过大时可能跳过通知。请勿据此统计弹药。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 使用物品的玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 所用的手。 |
| `item` | `item` | 否 | 使用前手中完整的物品堆叠，包含所有已装填的投射物。 |
| `ammo` | `item` | 否 | 武器实际发射的箭或烟花火箭。不需要单独弹药时省略。 可选。 |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 世界已接纳的投射物。在 `projectile_hit` 中用此句柄匹配。 |
| `shot` | `i64` | 否 | 玩家当前连接内的正整数发射编号。同一轮齐射的所有投射物共享此编号。 |
| `index` | `i32` | 否 | 投射物在本轮齐射中从 0 开始的位置，单发时为 0。被取消、拒绝或跳过的投射物会导致跳号。 |

## item_damage

玩家使用或穿戴的物品即将损失耐久度。取消事件可以避免损耗，原动作仍会执行。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 更改前的物品堆叠。 |
| `slot` | `i32` | 否 | 原物品栏槽位。光标上的物品和其他物品栏外的物品为 -1。 |
| `amount` | `i32` | 是 | 附魔生效后的耐久度损耗。设为零可避免损耗。 |
| `asked` | `i32` | 否 | 附魔生效前的耐久度消耗。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 使用或穿戴该物品的实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 实体所在的世界。 |
| `equipment` | `str` | 否 | 装备槽位，例如 mainhand 或 chest。 |
| `left` | `i32` | 否 | 更改前剩余的耐久度。 |
| `max` | `i32` | 否 | 最大耐久度。 |
| `can_break` | `bool` | 否 | 本次使用是否可能损坏物品。 |

## mob_item_damage

生物的装备即将损失耐久度。取消事件可以避免损耗。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 使用或穿戴该物品的实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 实体所在的世界。 |
| `equipment` | `str` | 否 | 装备槽位，例如 mainhand 或 chest。 |
| `item` | `item` | 否 | 更改前的物品堆叠。 |
| `amount` | `i32` | 是 | 附魔生效后的耐久度损耗。设为零可避免损耗。 |
| `asked` | `i32` | 否 | 附魔生效前的耐久度消耗。 |
| `left` | `i32` | 否 | 更改前剩余的耐久度。 |
| `max` | `i32` | 否 | 最大耐久度。 |

## item_mend

即将使用经验修补物品。取消事件会让物品保持原状，剩余经验归玩家所有。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 更改前的物品堆叠。 |
| `slot` | `i32` | 否 | 原物品栏槽位。光标上的物品和其他物品栏外的物品为 -1。 |
| `orb` | [`handle:entity`](README.md#handles) | 否 | 经验球。采矿经验没有此字段。 可选。 |
| `points` | `i32` | 否 | 剩余的可用经验。 |
| `amount` | `i32` | 是 | 要恢复的耐久度。可以超过 worth，但不能超过目标缺失的耐久度。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 实体所在的世界。 |
| `equipment` | `str` | 否 | 装备槽位，例如 mainhand 或 chest。 |
| `target` | `i32` | 是 | 要修补的槽位。可设为 0 到 40 的物品栏索引。 |
| `worth` | `i32` | 否 | 可用经验能恢复的耐久度。 |
| `left` | `i32` | 是 | 保留的经验，范围为零到 points。默认消耗向下取整，可以为零。 可选。 |

## anvil_prepare

铁砧中的任一物品堆或名称改变后，铁砧计算产物时触发。第一个槽位为空时不会触发。处理函数最后留下的内容就是菜单显示的内容、取出产物得到的物品和它的花费。取消后没有产物可取。取出产物会清空第一个槽位，消耗第二个槽位中的 `materials` 个物品和 `cost` 级经验，并可能损坏铁砧。创造模式的玩家无需付出任何代价，也不受 `limit` 限制。如果事件容纳不下这些物品堆，服务器会记录警告并使用原版产物。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 铁砧的位置；不通过方块打开时省略。 可选。 |
| `first` | `item` | 否 | 第一个槽位中的物品堆。 |
| `second` | `item` | 否 | 第二个槽位中的物品堆；为空时省略。 可选。 |
| `name` | `str` | 否 | 输入的名称，最多 50 个字符，没有时为空。客户端每按一次键就发送一次。 |
| `result` | `item` | 是 | 产物；没有产物时省略。即使因过于昂贵而不提供，这里也会给出。设置它可以做出原版做不出的物品。 可选。 |
| `cost` | `i32` | 是 | 花费的经验等级，0 到 32767。为 0 时免费。 |
| `materials` | `i32` | 是 | 使用第二个物品堆中的多少个，最多为现有数量。 |
| `limit` | `i32` | 是 | 达到此花费即过于昂贵，原版为 40，最小为 1。仅改名永远不会过于昂贵。无论此值是多少，客户端都从 40 起显示“过于昂贵！”，但产物仍可取出。 |
| `uncapped` | `item` | 否 | 不把任何魔咒限制在最高等级时的产物；没有区别时省略。 可选。 |
| `uncapped_cost` | `i32` | 否 | `uncapped` 的花费，可能超过 32767。处理函数最多可将 `cost` 设为 32767。 可选。 |

## grindstone_prepare

砂轮中的任一物品堆改变后，砂轮计算产物时触发。两个槽位都为空时不会触发。处理函数最后留下的内容就是菜单显示的内容和取出产物得到的物品。取消后没有产物可取。取出产物会清空两个槽位。两个输入槽仍然只接受原版允许放入的物品，即会损耗耐久度或带有魔咒的物品。如果事件容纳不下这些物品堆，服务器会记录警告并使用原版产物。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 砂轮的位置；不通过方块打开时省略。 可选。 |
| `first` | `item` | 否 | 上方槽位中的物品堆；为空时省略。 可选。 |
| `second` | `item` | 否 | 下方槽位中的物品堆；为空时省略。 可选。 |
| `result` | `item` | 是 | 产物；没有产物时省略。设置它可以做出原版做不出的物品。 可选。 |
| `xp_min` | `i32` | 是 | 掉落经验的最小值，0 到 1000000。 |
| `xp_max` | `i32` | 是 | 掉落经验的最大值，0 到 1000000。取出产物时在两者之间抽取。小于 `xp_min` 时按 `xp_min` 计算。 |

## enchanting_prepare

附魔台中的物品或青金石改变后，附魔台计算三个选项时触发。任何物品都会触发，没有物品时不会触发。处理函数最后留下的内容就是菜单显示的内容和每个按钮给出的魔咒。取消后没有选项。种子保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 附魔台的位置；不通过方块打开时省略。 可选。 |
| `item` | `item` | 否 | 物品。 |
| `enchantable` | `bool` | 否 | 原版是否能在附魔台上为该物品附魔。原版不会为不能附魔的物品生成选项，但处理函数可以。 |
| `shelves` | `i32` | 否 | 能影响附魔台的书架数量，0 到 32。原版最多计算 15 个。 |
| `lapis` | `i32` | 否 | 附魔台中的青金石数量。 |
| `seed` | `i32` | 否 | 生成选项所用的种子。 |
| `offers` | `list:nbt` | 是 | 从上到下的三个选项，每个都是一个复合标签：`required_level` 是所需等级，0 到 32767，0 表示没有选项；`enchantments` 是它给出的全部魔咒，以 ID 对应 1 到 255 的等级；`clue` 和 `clue_level` 是向玩家显示的那一个。缺少 `clue` 时由服务器从该选项给出的魔咒中选取，为空字符串时不显示。第一个消耗 1 级经验和 1 个青金石，第二个消耗 2，第三个消耗 3。更改选项给出的魔咒时，提示会移到它仍会给出的魔咒上，除非同时更改了提示。 |

## enchanting_apply

玩家即将在附魔台上为物品附魔时触发。除创造模式外，玩家拥有该选项所需的等级和青金石。取消后不消耗任何东西，选项和种子保持原样。不给出任何魔咒的选项不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 附魔台的位置；不通过方块打开时省略。 可选。 |
| `button` | `i32` | 否 | 选项，从上到下为 0 到 2。 |
| `item` | `item` | 是 | 附魔前的物品。设置它可以改为给另一个物品附魔。书随后会变成附魔书。 |
| `enchantments` | `nbt` | 是 | 即将获得的魔咒，以 ID 对应 1 到 255 的等级。物品已有更高等级的同一魔咒时保持原等级。空的复合标签不添加魔咒，但其余步骤照常进行。 |
| `clue` | `str` | 否 | 向玩家显示的魔咒；没有时省略。 可选。 |
| `clue_level` | `i32` | 否 | `clue` 的等级。 可选。 |
| `required_level` | `i32` | 否 | 该选项所需的等级。 |
| `levels` | `i32` | 是 | 消耗的等级，原版为 1 到 3，最小为 0。创造模式的玩家也会消耗。其他玩家的等级不足时什么都不会发生。 |
| `lapis` | `i32` | 是 | 消耗的青金石数量，原版为 1 到 3，最小为 0。创造模式的玩家不消耗。附魔台中的数量不足时什么都不会发生。 |

## smithing_prepare

锻造台已根据当前输入匹配到产物。处理器可修改产物、模板和附加材料的消耗数量。每次取出必定消耗一个基础物品。取消时没有可取的产物。即使输入为堆叠物品，每个新产物也需重新确认。如果事件容纳不下这些物品堆，服务器会记录警告并使用原版产物。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 锻造台的位置，未通过方块打开时省略。 可选。 |
| `recipe` | `str` | 否 | 匹配到的配方 ID，可省略。目前只在配方匹配时触发此事件。 可选。 |
| `template` | `item` | 否 | 模板物品堆，为空时省略。 可选。 |
| `base` | `item` | 否 | 基础物品堆。 |
| `addition` | `item` | 否 | 附加材料物品堆，为空时省略。 可选。 |
| `result` | `item` | 是 | 玩家将得到的产物，没有时省略。设为空字节序列可清空产物。 可选。 |
| `template_cost` | `i32` | 是 | 消耗的模板数量，从零到该槽位内的数量。 |
| `addition_cost` | `i32` | 是 | 消耗的附加材料数量，从零到该槽位内的数量。 |

## projectile_enter_liquid

弹射物在移动途中每次进入水或熔岩时都会触发，包括进入含水方块。起点在液体中或一直停留在液体中均不算进入。服务器对每段移动路径最多检查 256 格。此事件无法取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 弹射物。与 `projectile_fired` 中的弹射物匹配，即可查到发射所用的物品。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 弹射物所在的世界。 |
| `pos` | `block_pos` | 否 | 弹射物进入这段连续液体时经过的第一个方块。 |
| `fluid` | `str` | 否 | `minecraft:water` 或 `minecraft:lava`。 |
| `shooter` | [`handle:entity`](README.md#handles) | 否 | 拥有该弹射物的生物实体，仅在当前世界中可获取时提供。 可选。 |

## jukebox_playlist_advance

唱片机即将与上方的容器交换唱片。取消后两个物品堆都留在原处，游标停在所选槽位。如果原本应重播旧唱片，就会继续重播。空唱片机可以在下一刻重试。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 唱片机。 |
| `playlist` | `block_pos` | 否 | 上方的容器。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 播放列表的只读快照，仅在当前处理器中有效。对于大箱子，只包含唱片机上方的那一半。 |
| `slot` | `i32` | 否 | 所选槽位，从零开始计数。 |
| `next_disc` | `item` | 否 | 该槽位中的唱片。 |
| `current_disc` | `item` | 否 | 唱片机中的唱片，空时省略。 可选。 |

## experience_orb_rules

设置所有世界在本游戏刻内合并和拾取经验球的规则。每个游戏刻开始时都会恢复原版默认值。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | 是 | 经验球从碰撞箱各面向外寻找可合并对象的距离，以格为单位，范围为 0 到 8，默认为 0.5。 |
| `combine_values` | `bool` | 是 | 是否将任意面值的经验球合并为一个面值等于总和的经验球，最多 32,767 点经验。默认为 false，只合并原版会合并的经验球。 |
| `pickup_limit` | `i32` | 是 | 玩家一次拾取的经验球数量，范围为 1 到 1,024，默认为 1。等待时间为 0 时可以来自多叠，否则只能来自第一叠。 |
| `pickup_delay` | `i32` | 是 | 再次拾取前等待的游戏刻数，范围为 0 到 20，默认为 2。 |

## player_client_tick_end

服务器正在处理 `client_tick_end` 数据包，尚未清除玩家的移动标记。客户端在一个服务器刻内可以发送多个此类数据包，也可以一个都不发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## player_sign_command

玩家点击允许执行命令的告示牌时，在处理该面上的每条命令前触发。取消会阻止当前命令及本次点击的后续操作。只有具备 `console` 权限的插件才能修改命令。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 点击告示牌的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 告示牌所在的世界。 |
| `pos` | `block_pos` | 否 | 告示牌的方块位置。 |
| `front` | `bool` | 否 | 正面为真，背面为假。 |
| `command` | `str` | 是 | 命令文本。若以 `/` 开头，则移除第一个 `/`。 |

## player_natural_spawning

在自然生成之前，为每名非旁观者玩家每个游戏刻最多调用一次，且仅在有某类生物未达到数量上限时调用。正在断开连接的玩家不会触发调用，并按默认半径计算。取消事件会在当前刻排除该玩家提供的范围。其他玩家仍可允许同一区块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家，包括创造模式的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 玩家所在的世界。 |
| `radius` | `i32` | 是 | 以区块为单位的半径，初始值为 8。接受 0 到 8 的整数。值为 0 时不提供任何区块。生物群只能从符合条件且中心与玩家的水平距离严格小于半径乘以 16 个方块的区块开始生成。 |

## fishing_hook_state

鱼钩即将改变状态。此变化无法取消。抛出或移除鱼钩时不会触发此通知。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 否 | 鱼钩。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 鱼钩所在的世界。 |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | 否 | 当前状态。 |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | 否 | 下一个状态。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 如果钓鱼的玩家仍在这个世界中，则为该玩家。 可选。 |

## entity_land

玩家或生物落在方块上。取消可跳过方块的摔落反应和伤害。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 着地的实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 所在世界。 |
| `pos` | `block_pos` | 否 | 实体脚下的方块。 |
| `state` | `u32` | 否 | 方块状态的运行时 ID。 |
| `distance` | `f64` | 是 | 以方块为单位的摔落距离，必须是非负有限值。 |

## player_teleport_result

只有发出 `player_teleport_request` 请求的插件实例能收到结果。需要 `world_write`。仅在传送成功时包含目标位置。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `request` | `i64` | 否 | 调用返回的编号。 |
| `reason` | `str` | 否 | `moved` 表示传送成功，`unavailable` 表示玩家已离开、死亡或正在重生，或世界已不可用，`unloaded` 表示区块未就绪，`denied` 表示传送被拒绝。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 传送后的世界。 可选。 |
| `position` | `vec3` | 否 | 重定向后玩家双脚的位置。 可选。 |
| `yaw` | `f32` | 否 | 最终偏航角，单位为度。 可选。 |
| `pitch` | `f32` | 否 | 最终俯仰角，单位为度。 可选。 |

## phantom_spawn

服务器已为玩家失眠引来的幻翼群找到位置。在生成整群幻翼前，服务器会逐只询问。取消可跳过其中一只。每只实际生成的幻翼仍会触发 entity_spawn。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 因长时间没有休息而引来这群幻翼的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 所在世界。 |
| `pos` | `block_pos` | 否 | 整群幻翼共用的预定生成方块。 |
| `index` | `i32` | 否 | 这只幻翼在原始群体中的序号，从零开始。 |
| `count` | `i32` | 否 | 取消任何一次尝试之前随机选出的幻翼数量。 |
| `abort_group` | `bool` | 是 | 设为 true 并取消事件可跳过这名玩家这群幻翼的其余成员。默认为 false。其他玩家仍会轮到各自的生成尝试。 |

## entity_effect_tick

一个生效中的状态效果即将起作用。取消只会跳过本次作用，计时仍会继续。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 受影响的玩家、生物或盔甲架。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 当前生效的状态效果。 |
| `duration` | `i32` | 否 | 本次作用前的剩余刻数，-1 表示无限。 |
| `amplifier` | `i32` | 否 | 效果等级减一。 |
| `flags` | `u32` | 否 | 环境效果为 1，粒子为 2，图标为 4。把适用的值相加。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 仅在受影响的实体是玩家时提供。 可选。 |

## fishing_hook_progress

鱼开始靠近、咬钩或脱钩。此通知无法取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | 否 | 鱼钩。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 鱼钩所在的世界。 |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | 否 | 鱼钩处刚刚发生的变化。 |
| `ticks` | `i32` | 否 | 鱼靠近或咬钩时的计时器初值。鱼脱钩时为零。降雨和上方的遮挡会影响鱼靠近的速度。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 如果钓鱼的玩家仍在这个世界中，则为该玩家。 可选。 |

## player_block_contact

玩家接触到事件指南中列出的某种内置方块，例如火或蜘蛛网。后续版本可能会增加更多方块。取消只会跳过该方块对本次接触的反应。同一方块可能在下一刻再次触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 所在世界。 |
| `pos` | `block_pos` | 否 | 玩家接触的方块。 |
| `state` | `u32` | 否 | 方块状态的运行时 ID。 |

## player_spin_contact

在旋转中的玩家即将击中其他玩家、生物或盔甲架时触发。取消会跳过这个目标，旋转仍可在同一刻击中下一个目标。允许击中则照常结束旋转并使玩家反向移动。客户端仍可能预测回弹。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体，也可能是玩家。 |

## thrown_egg_hatch

投出的鸡蛋已命中。取消后此蛋不会孵出任何生物。海龟蛋等以方块形式孵化的蛋不在此列。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 命中时的鸡蛋。可在本次调用中读取其快照。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 鸡蛋命中时所在的世界。 |
| `item` | `item` | 否 | 鸡蛋携带的物品堆。 |
| `shooter` | [`handle:entity`](README.md#handles) | 否 | 若投掷者是此世界中仍可访问的生物，则提供该实体。 可选。 |
| `rolled` | `i32` | 否 | 鸡蛋随机得到的鸡的数量，范围为 0 到 4。更改 `count` 不会影响它。 |
| `count` | `i32` | 是 | 尝试孵出的生物数量，范围为 0 到 4。修改需要 `world_write`。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 是 | 可召唤的生物类型，初始为 `minecraft:chicken`。修改需要 `world_write`。 |

## entity_construct

完整的方块图案即将变为傀儡或凋灵。取消后图案会保留。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 即将生成的实体。可在本次调用中读取其快照。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 图案所在的世界。 |
| `blocks` | `list:block_pos` | 否 | 按清除顺序排列的匹配位置，包括必须为空气的位置。 |
| `states` | `nbt` | 否 | 方块状态运行时 ID 的整型数组，顺序与 `blocks` 相同。 |

## sulfur_cube_swallow

硫磺怪即将吞下玩家手中的方块。取消后，两组物品均留在原处。更改拟吞下的物品需要 `world_write`，更改后玩家的物品堆保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 硫磺怪。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用的手。 |
| `old` | `item` | 否 | 硫磺怪将吐出的方块，若没有则省略。 可选。 |
| `item` | `item` | 是 | 要吞下的一个方块。最终的方块必须可吞下，且类型与之前的方块不同。 |

## sulfur_launch

强效硫磺的喷泉给实体增加了向上的速度。每次实际施加推力时都会通知，包括对玩家施加的推力。过滤器选择被喷起的实体。如果插件在该刻已没有剩余时间，则跳过此次调用。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 强效硫磺方块。 |
| `source` | `block_pos` | 否 | 喷泉在水面上方的出口。 |
| `velocity` | `vec3` | 否 | 此次喷发增加的速度，单位为格/刻。 |
| `motion` | `vec3` | 否 | 施加推力后瞬间的速度，单位为格/刻。 |

## dragon_cloud

末影龙的龙息或末影龙火球即将生成效果云。取消可阻止效果云生成，若为火球，还会阻止溅射特效。之后的 `entity_spawn` 仍可拒绝生成效果云。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 尚未生成的效果云。用 `entity_snapshot` 读取中心位置。 |
| `source` | [`handle:entity`](README.md#handles) | 否 | 末影龙或火球。即使火球已经消失，也可以用此值匹配 `projectile_hit` 中的 `projectile`。 |
| `cause` | `str` | 否 | `breath` 表示停栖的末影龙喷吐龙息，`fireball` 表示火球命中。 |
| `radius` | `f32` | 否 | 初始半径，单位为格。 |
| `wait_ticks` | `i32` | 否 | 效果云开始施加效果前等待的游戏刻数。 |
| `duration` | `i32` | 否 | 等待结束后的有效游戏刻数。效果云可能提前消失。 |
| `targets` | [`list:handle:entity`](README.md#handles) | 否 | 仅火球提供。按搜索顺序列出最多 1024 个用于确定中心的候选实体。列表可以为空，列出的实体也不一定会受到影响。 可选。 |
| `more` | `bool` | 否 | 仅火球提供。若有候选实体未列出，则为真。 可选。 |

## player_change_server

玩家即将被 `player_change_server` 送往群组服中的另一台服务器。取消会让玩家留在此处。群组服将玩家送回入口服务器时（例如被踢出后）不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `server` | `str` | 是 | 另一台服务器的 ID。若不是群组服中的另一台服务器，则保留原值。 |

## mob_block_contact

生物接触了可能对其产生影响的方块。取消可在这次检查中跳过该方块的效果。其他方块和流体仍然生效。过滤器按生物筛选。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 接触方块的生物。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 所在世界。 |
| `pos` | `block_pos` | 否 | 生物接触的方块。 |
| `state` | `u32` | 否 | 接触时方块状态的运行时 ID。 |

## structure_placed

`/place structure` 命令在所有区块中成功完成放置后，在指定位置所属的区域触发一次。不包括自然生成和其他放置命令。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 执行命令的世界。 |
| `structure` | `str` | 否 | 带命名空间的结构 ID。 |
| `pos` | `block_pos` | 否 | 指定的方块位置。 |
| `min` | `block_pos` | 否 | 放置后所有部件的最小坐标，包含边界。 |
| `max` | `block_pos` | 否 | 放置后所有部件的最大坐标，包含边界。 |
| `piece_count` | `i32` | 否 | 最终结构起点中的部件数。 |

## plugin_broadcast

插件的系统消息即将在屏障处发送。需要 `broadcast_filter`。取消后，玩家和控制台都不会收到消息。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `plugin` | `str` | 否 | 发送公告的插件 ID。插件也会收到自己发送的公告。 |
| `message` | `text` | 是 | 要发送的文本组件。 |
| `permission` | `str` | 否 | 原始权限节点，空字符串表示所有人。 |
| `players` | [`list:handle:player`](README.md#handles) | 否 | 按加入顺序排列的有权接收消息的在线玩家。处理器不能添加玩家。 |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | 是 | 跳过这些玩家。新列表会替换此前的排除列表。未知或重复的句柄无效。 可选。 |
| `console` | `bool` | 是 | 是否向控制台发送副本。初始值为 true。 |

## service_change

另一个插件开始或停止导出某项服务。需要 `events` 和 `messaging`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | 否 | `services` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `plugin` | `str` | 否 | 导出服务的插件 ID。 |
| `name` | `str` | 否 | 服务的公开名称，不含 `live:` 前缀。 |
| `version` | `str` | 否 | 导出的版本号，不含构建元数据。 |
| `reason` | `str` | 否 | `export` 表示注册服务。`reload`、`unload`、`faults` 或 `budget` 表示注销服务。 |

## terrain_result

只向发出请求的插件实例发送结果。每一行记录的是检查时的状态，使用区块前请再次检查。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `request` | `i64` | 否 | `terrain_request_batch` 返回的正数编号。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 请求的世界。其句柄可能已失效。 |
| `chunks` | `nbt` | 否 | 按请求顺序排列，保留重复项。每个复合标签包含区块坐标 `x` 和 `z`、服务器 `tick` 和 `status`。状态值为 `ready`、`expired` 或 `closed`。`tick` 是检查的时刻，与 `server_tick` 的值一致。以后的版本可能增加新的状态。 |

## player_profile_result

仅向发起查询的插件实例发送结果。需要 `net_http`。重载或禁用插件会停止投递结果。已发出的服务请求仍会占用名额，直到服务器收取响应。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `request` | `i64` | 否 | 查询返回的正数编号。如果命令返回错误，服务器会丢弃该命令加入队列的查询。 |
| `cached` | `bool` | 否 | 表示在容量有限的共享档案缓存中命中结果。已缓存的未找到结果也算命中。 |
| `status` | `i32` | 否 | 找到档案时为 `ok`，没有匹配的账户或仅查缓存而未找到时为 `not_found`，账户服务出错或因出错而暂停查询时为 `io_error`，档案过大时为 `budget_exceeded`。 |
| `profile` | `nbt` | 否 | UUID、名称、属性以及可选的签名。服务器组装事件时可能会按名称对属性分组。 可选。 |

## portal_exit

服务器确定落点和速度后，即将穿过传送门的主体实体会触发一次此事件。此时 `portal_use` 已结束，`player_teleport` 的修改也已生效。过滤器筛选该实体。传送仍可能失败。设置或清除 `velocity` 需要 `world_write`。此事件无法取消。要阻止传送，请取消 `portal_use`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 出发世界中要传送的实体。除玩家外，请用 `entity_snapshot` 读取。此时无法读取它的 NBT；前往其他世界时，其余调用会返回 `stale_handle`。 |
| `from` | [`handle:world`](README.md#handles) | 否 | 实体离开的世界。 |
| `to` | [`handle:world`](README.md#handles) | 否 | 修改后的目标世界。 |
| `portal` | `str` | 否 | 最初的传送途径，取值为 `nether`、`end` 或 `gateway`。 |
| `destination` | `vec3` | 否 | 在 `to` 中的最终落点坐标。 |
| `before` | `vec3` | 否 | 计算出口速度时使用的运动向量。对玩家使用服务器最后获知的移动量，载具也可能使用驾驶者的移动量。该值可能与存储的速度不同。 |
| `proposed` | `vec3` | 否 | 经过传送门正常的转向或重置后得到的绝对速度，单位为格每刻。它可能超出 `velocity` 允许的范围。 |
| `velocity` | `vec3` | 是 | 本次传送的绝对速度，初始时没有此字段。每个分量都必须是 -10 到 10 之间的有限数，含两端，单位为格每刻。即使设为 `proposed`，也会使用绝对速度。清除此字段可保留原有的相对标志。 可选。 |

## player_drop_result

暂存的丢出请求的结果。需要 `world_write`。只有发出请求的插件实例能收到结果，且该实例和玩家会话都必须仍然有效。命令失败时丢弃请求。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行了该命令的玩家。 |
| `request` | `i64` | 否 | 调用时传入的编号。 |
| `slot` | `i32` | 否 | 来源槽位。若物品堆由插件提供，则为 -1。 |
| `removed` | `i32` | 否 | 从物品栏取出的数量。请求被拒绝或物品堆由插件提供时为零。 |
| `emitted` | `i32` | 否 | 经过修改后实际出现在世界中的数量。请求被拒绝时为零。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 新生成的物品实体，仅在成功时提供。 可选。 |
| `reason` | `str` | 否 | 成功时为 `dropped`，丢出请求被拒绝时为 `denied`，前提条件不再满足时为 `changed`。 |

## player_bed_enter

所有检查均已通过，玩家即将在床上入睡。其重生点此时已经设置。取消会让玩家保持清醒，且不显示任何消息。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 床所在的世界。 |
| `pos` | `block_pos` | 否 | 床头的方块位置。 |

## player_bed_leave

玩家因天亮、点击按钮、受到攻击或被传送而起床。若玩家在睡眠中离开服务器，只会触发 `player_quit`。若玩家被插件的实时调用唤醒，则不会触发任何事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 床所在的世界。 |
| `pos` | `block_pos` | 否 | 床头的方块位置。草床此时已经消失。 |

## player_game_mode_change

玩家的游戏模式即将变为另一种。取消会保留当前模式。此事件的处理函数所做的更改不会再次触发它。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `old` | [`enum:GameMode`](types.md#gamemode) | 否 | 当前的模式。 |
| `new` | [`enum:GameMode`](types.md#gamemode) | 否 | 即将变为的模式。 |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | 否 | 改变的原因。后续版本可能会增加更多原因。 |

## player_sign_change

玩家写完了一块可编辑的告示牌。取消会让告示牌保持原样，玩家需要重新打开才能书写。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 告示牌所在的世界。 |
| `pos` | `block_pos` | 否 | 告示牌的方块位置。 |
| `front` | `bool` | 否 | 正面为真，背面为假。 |
| `lines` | `list:str` | 是 | 四行纯文本，尚未经过文本过滤。在此设置的列表必须有四行，每行最多 384 个 UTF-16 单元，且不能含控制字符或 `§`。更改过的行不会被过滤。 |

## player_book_edit

玩家保存或签署手中的书与笔。取消会让书保持原样，玩家看到的内容也会恢复。处理函数对其物品栏的更改在书保存之后生效。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `slot` | `i32` | 否 | 书所在的物品栏槽位，0 到 8，副手为 40。 |
| `pages` | `list:str` | 是 | 各页的纯文本，尚未经过文本过滤。最多 100 页，每页最多 1024 个 UTF-16 单元。更改过的页不会被过滤。 |
| `title` | `str` | 是 | 书名，仅在签署时存在。可以改为另一个 1 到 32 个 UTF-16 单元的书名，但不能添加或去掉。 可选。 |

## player_custom_click

玩家的客户端发送了自定义点击动作，来自文本中的 `custom` 点击事件或对话框按钮。客户端可以随时发送任意 ID 和内容，因此两者都要检查。`virtual_create` 的 `dialog` 的按钮不会触发此事件，其回答由它自己的处理函数接收。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `action` | `str` | 否 | 动作的 ID，例如 `shop:buy`。 |
| `payload` | `nbt` | 否 | 随动作发送的内容。可以是任意 NBT 标签，不限于 compound。 可选。 |

## player_trade

玩家即将与村民或流浪商人完成一次交易。每次交易触发一次，此时尚未付款，并且只有交易确实能完成时才会触发。Shift 点击和 Ctrl+Q 会逐次交易。取消其中一次会中止这次点击，之前的交易保留。所有字段都不能修改。如果处理函数改变了商人的交易，或玩家的物品栏、光标、选中的快捷栏格子、菜单、世界、游戏模式或位置，这次交易也会作废。杀死玩家或移除商人要等整次点击完成后才会生效，因此还应取消事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 村民或流浪商人。 |
| `offer` | `i32` | 否 | 该交易在商人列表中的位置，从 0 开始。 |
| `cost` | `item` | 否 | 这次交易收取的第一种物品，数量已计入折扣。 |
| `second_cost` | `item` | 否 | 收取的第二种物品，仅在需要时提供。 可选。 |
| `result` | `item` | 否 | 交易给出的物品。 |
| `batch` | `i32` | 否 | 这次点击中的交易序号，从 1 开始。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击操作。 |
| `button` | `i32` | 否 | 鼠标按钮或快捷栏按键。 |

## player_station_take

玩家即将取出切石机、织布机或制图台的产物。每次取出触发一次，此时尚未消耗原料，并且只有确实能取出时才会触发。Shift 点击、Ctrl+Q 和双击会逐次取出。取消其中一次会中止这次点击，之前取出的保留。所有字段都不能修改。如果处理函数改变了菜单中的选择，或玩家的物品栏、光标、选中的快捷栏格子、菜单、世界、游戏模式或位置，这次取出也会作废。杀死玩家或移除方块要等整次点击完成后才会生效，因此还应取消事件。`inventory_open_virtual` 打开的菜单不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块在玩家所在世界中的位置。菜单未通过方块打开时省略。 可选。 |
| `station` | [`enum:Station`](types.md#station) | 否 | 是哪种方块。后续版本可能增加更多种类。 |
| `recipe` | `str` | 否 | 配方 ID，仅切石机提供。 可选。 |
| `inputs` | `nbt` | 否 | 这次取出前的完整输入物品堆，以格子编号为键。切石机只有 `0`。织布机的 `0` 是旗帜，`1` 是染料，`2` 是图案物品（如有）。制图台的 `0` 是地图，`1` 是添加的物品。空格子会省略。 |
| `result` | `item` | 否 | 菜单中显示的产物。放大或锁定的地图会在事件之后获得新 ID。 |
| `batch` | `i32` | 否 | 这次点击中的取出序号，从 1 开始。 |
| `action` | [`enum:ClickAction`](types.md#clickaction) | 否 | 点击操作。 |
| `button` | `i32` | 否 | 鼠标按钮或快捷栏按键。 |

## entity_tame

生物即将认玩家为主人，原因是玩家喂了它，或玩家骑的马被驯服。事件在这一切发生之前触发，尝试失败时不会触发。取消后按失败的尝试处理：食物照样消耗，被骑的马会把玩家甩下来。所有字段都不能修改。喂食时，如果处理函数移除或移动了生物、改变了它的装备，或改变了玩家手中的物品、选中的快捷栏格子、菜单、世界、游戏模式或位置，则什么都不会发生，食物也会保留。骑马时，移动玩家或马、移除马或改变它的装备都视为取消。狐狸或豹猫开始信任玩家、生来就被驯服的幼崽、命令以及插件的操作都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 将成为主人的玩家。 |

## entity_breed

两只生物即将繁殖。事件在幼崽出现之前、双亲发生变化之前触发，找到空床的村民以及产卵的海龟、青蛙和嗅探兽也包括在内。取消后不会有幼崽、卵、经验或进度。动物随即不再处于求爱状态，可以马上再次喂食。村民的表现与没找到床时相同，已经吃掉的食物不会退回。移除或移动任何一方，或改变其装备，都视为取消。所有字段都不能修改。随后会为幼崽触发原因为 `breeding` 的 `entity_spawn`。如果只取消那一个，双亲的状态仍与生下幼崽时相同。对生物使用刷怪蛋、卵孵化，以及悦灵或潜影贝的复制都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 正在行动的一方。 |
| `partner` | [`handle:entity`](README.md#handles) | 否 | 另一方。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 喂过 `entity` 的玩家，没有时为喂过 `partner` 的玩家。两人都不在线时以及村民繁殖时没有此字段。 可选。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 否 | 幼崽的实体类型，或卵中孵出的实体类型。 |
| `egg` | `bool` | 否 | 是否改为产卵。 |

## entity_shear

剪刀即将从生物身上取下东西：羊毛、蘑菇、南瓜、铜傀儡的花、硫磺怪体内的方块，或者鞍、地毯、挽具或狼铠。玩家和发射器都会触发，此时尚未掉落任何东西，剪刀也尚未磨损。取消后，生物和剪刀保持原样，发射器会像失败时一样发出咔哒声。所有字段都不能修改。如果处理函数移除或移动了生物、改变了它的装备，或改变了玩家手中的物品、选中的快捷栏格子、菜单、世界、游戏模式或位置，结果也一样。对于哞菇，随后会在掉落任何东西之前触发 `entity_convert`。剪断拴绳、蜂箱以及插件的操作都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 使用剪刀的玩家。 可选。 |
| `pos` | `block_pos` | 否 | 发射器，与生物在同一世界。 可选。 |
| `tool` | `item` | 否 | 剪刀。 |
| `equipment` | `item` | 否 | 生物穿戴或拿着、将被剪下的物品。羊毛、蘑菇和南瓜没有此字段。 可选。 |

## entity_convert

生物即将变成另一种生物。新生物此时还完全不存在。取消后它保持原样，已结束的等待会从头开始，因此水中的僵尸要再等满一次才会再次触发事件。僵尸村民需要重新治疗，蝌蚪从头开始成长。被僵尸杀死的村民像受到其他攻击一样死亡，闪电对猪或村民造成的伤害与对其他生物相同，哞菇不会被剪。移除或移动该生物，或改变其装备，都视为取消。处理函数对该生物的其他操作，例如伤害或效果，可能在转变之后才执行而丢失，因此如果必须生效，请同时取消。所有字段都不能修改。随后会为新生物触发原因为 `conversion` 的 `entity_spawn`。史莱姆分裂、铜傀儡变成雕像、正在加载的区块中的生物以及插件的操作都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 变化之前的生物。 |
| `kind` | [`handle:registry_entry`](README.md#handles) | 否 | 将变成的实体类型。 |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | 否 | 原因。后续版本可能增加更多。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 剪哞菇的玩家。其他情况下没有此字段。 可选。 |

## block_form

方块即将自行形成：熔岩接触其他方块时形成的圆石、黑曜石、玄武岩或石头，由水变成的脆冰或冰，一层雪，或由混凝土粉末凝固成的混凝土。事件在方块改变之前触发，受保护区域拒绝的变化不会触发。取消后方块保持原样，下次方块更新时服务器可能再次询问。玩家、生物、命令或插件放置的方块不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `result` | `u32` | 是 | 将变成的运行时方块状态 ID。可以改为任何方块，但液体除外；当 `state` 是混凝土粉末时，混凝土粉末也除外。 |

## player_initial_spawn

在加载玩家加入时的目标区块之前触发。请同时修改世界和位置，选择安全的落脚点。服务器不会检查脚下是否安全。取消将断开连接。热重启接管和重生时不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 尚未上线的玩家，仅用于权限检查。 |
| `uuid` | `str` | 否 | 带连字符的小写 UUID。 |
| `name` | `str` | 否 | 档案名称。 |
| `first_join` | `bool` | 否 | 没有玩家存档且没有访问记录。 |
| `world` | [`handle:world`](README.md#handles) | 是 | 已加载的目标世界。 |
| `at` | `vec3` | 是 | 目标位置。 |
| `reason` | `text` | 是 | 取消时的断开连接消息。 |

## player_admission

客户端配置完成后、加入前触发。目的地已确定，取消即可拒绝加入。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 尚未上线的玩家，仅用于权限检查。 |
| `uuid` | `str` | 否 | 带连字符的小写 UUID。 |
| `name` | `str` | 否 | 档案名称。 |
| `first_join` | `bool` | 否 | 没有玩家存档且没有访问记录。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 已加载的目标世界。 |
| `at` | `vec3` | 否 | 目标位置。 |
| `reason` | `text` | 是 | 取消时的断开连接消息。 |

## player_advancement_criterion

在实时调用之外授予新条件之前触发。取消时进度不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `advancement` | `str` | 否 | 进度 ID。 |
| `criterion` | `str` | 否 | 条件名称。 |

## entity_leash

玩家即将把实体拴到新的对象上：对生物或船使用拴绳，把牵着的实体拴到栅栏或另一个实体上，或从栅栏上牵回。每个实体触发一次，此时拴绳尚未消耗，绳结尚未出现，实体已有的拴绳也尚未解开。取消后该实体保持原样，如果没有其他可拴的实体，这次使用就此结束。所有字段都不能修改。如果处理函数移除或移动了其中一个实体或牵着它的对象、改变了它们的装备，或改变了玩家手中的物品、选中的快捷栏格子、菜单、世界、游戏模式或位置，则什么都不会拴上。流浪商人的羊驼、变成另一种生物并保留拴绳的生物、随区块加载的拴绳、命令以及插件的操作都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被拴的生物或船。 |
| `holder` | [`handle:entity`](README.md#handles) | 否 | 将要牵着它的对象：玩家、生物、船或栅栏上的绳结。栅栏上还没有绳结时没有此字段。 可选。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行操作的玩家。 |
| `pos` | `block_pos` | 否 | 栅栏，与实体在同一世界。不是拴到栅栏上时没有此字段。 可选。 |

## entity_unleash

实体即将脱离拴绳并恢复自由。每个实体触发一次，此时拴绳尚未掉落，剪刀也尚未磨损。取消后它仍被拴着，但原因为 `holder_gone` 时已没有对象能牵着它，取消不起作用。原因为 `distance` 时，它随后会被拉回，并且只有回到范围内之后才会再次触发。原因为 `boarding` 时，事件在该生物的下一刻触发，此时它已经在乘坐，取消后它会带着拴绳继续乘坐。如果所有拴绳都保留，剪刀不会磨损，发射器会像失败时一样发出咔哒声，但烟花火箭照常使用。所有字段都不能修改。由玩家或发射器引起时，如果处理函数移除或移动了其中一个实体、改变了它的装备，或改变了玩家手中的物品、选中的快捷栏格子、菜单、世界、游戏模式或位置，则什么都不会解开。换到新对象上的实体（触发的是 `entity_leash`），死亡、被移除、进入桶或蜂箱、切换世界或变成另一种生物的实体，命令以及插件的操作都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被拴着的生物或船。 |
| `holder` | [`handle:entity`](README.md#handles) | 否 | 牵着它的对象：玩家、生物、船或栅栏上的绳结。原因为 `holder_gone` 时没有此字段。 可选。 |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | 否 | 原因。后续版本可能会增加更多。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行操作的玩家。不是玩家引起时没有此字段。 可选。 |
| `pos` | `block_pos` | 否 | 剪断拴绳的发射器，与实体在同一世界。 可选。 |

## entity_equip

生物即将穿戴新物品或把它拿在手中：从地上捡起的、玩家给予的，或来自发射器的。事件在物品转移之前触发。同一物品但损耗不同，也算新物品。取消后生物保持原样。地上的物品留在原处，该生物在 30 秒内不再理会它。玩家会保留物品，发射器会像失败时一样发出咔哒声。所有字段都不能修改。如果处理函数移除或移动了生物、改变了它的装备、移除了地上的物品，或改变了玩家手中的物品、物品栏、选中的快捷栏格子、菜单、世界、游戏模式或位置，结果也一样。生物生成或加载时自带的物品、同一物品的数量变化、被取下的物品，以及生物自己制作、移动或消耗的物品都不会触发此事件。进入村民或悦灵物品栏的物品，玩家、盔甲架和人体模型，命令以及插件的操作也不会触发。玩家喂给硫磺怪的方块会改为触发 `sulfur_cube_swallow`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 该生物。 |
| `slot` | `str` | 否 | 装备栏位，例如 mainhand 或 chest。 |
| `old` | `item` | 否 | 栏位中现有的物品。为空时没有此字段。 可选。 |
| `item` | `item` | 否 | 将放入栏位的物品。 |
| `source` | [`enum:EquipSource`](types.md#equipsource) | 否 | 生物获得它的方式。后续版本可能会增加更多。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 给予物品的玩家。不是玩家引起时没有此字段。 可选。 |
| `pos` | `block_pos` | 否 | 发射器，与生物在同一世界。 可选。 |
