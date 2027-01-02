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

客户端向服务器列表发出了探测请求。更改字段会更改应答；自 1.193 起，取消会不作应答并关闭连接。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 发出探测请求的连接。 |
| `protocol` | `u32` | 是 | 客户端声明使用的协议版本。 |
| `motd` | `text` | 是 | 服务器的每日消息。 |
| `online` | `i32` | 是 | 显示的玩家人数。 |
| `max_players` | `i32` | 是 | 显示的人数上限。 |
| `version_name` | `str` | 是 | 显示的版本名称。 |
| `sample` | `list:str` | 是 | 客户端在指针悬停于玩家数量时显示的名称。发送前 100 个，每个最多 256 字节。 |
| `hide_players` | `bool` | 是 | 是否省略人数和名称，使客户端显示 `???`。 |
| `icon` | `str` | 是 | 代替服务器自身图标显示的图标：64×64 的 PNG，采用 base64。处理函数给出之前省略；空值表示不显示图标；不是 base64 或超过 64 KiB 时不作更改。 可选。 |
| `contact` | `str` | 是 | 联系服务器管理者的方式，即 `server.properties` 中的 `status-contact-details`。没有则为空，超过 1 KiB 的不会改变任何内容。在 Calcite 1.193 中添加。 |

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
| `to_player` | `bool` | 是 | 从不发送。设为 true 时，消息也会发给加入的玩家本人；否则与原版一样，不发给该玩家。自 1.193 起。 可选。 |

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
| `kicked` | `bool` | 否 | 是否因被踢出而离开。其他情况下省略。自 1.193 起。 可选。 |

## player_kick

玩家正在被踢出。取消会让玩家留在服务器中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `reason` | `text` | 是 | 向玩家显示的原因。 |
| `by_plugin` | `bool` | 否 | 是否由插件通过 `player_kick` 发起，而不是 `/kick`。自 1.193 起。 |
| `leave_message` | `text` | 是 | 该玩家离开时告知其他人的内容。当有遵循 Paper 的插件在运行时，其中的名称没有可点击的内容，与 Paper 一样。省略则不告知任何人。自 1.193 起。 可选。 |
| `cause` | `str` | 否 | 原因：`/kick` 为 `command`，插件为 `plugin`，`/ban` 为 `ban`，`/ban-ip` 为 `ip_ban`，不在强制执行的白名单上为 `whitelist`，长时间无操作为 `idle`，服务器踢出悬浮过久的玩家为 `flying`。除前两种外，仅在加载了带有 `whole_world` 的插件时出现。自 1.193 起。 可选。 |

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
| `gateway` | `block_pos` | 否 | 传送玩家的末地折跃门，位于玩家所在的世界。1.193 起的宿主会发送。 可选。 |
| `yaw` | `f32` | 是 | 玩家将面朝的方向，以度为单位。`/tp` 使用 `facing` 时，玩家到达后才转向，因此这是转向之前的方向。1.193 起的宿主会发送。 可选。 |
| `pitch` | `f32` | 是 | 玩家将抬头或低头的角度，以度为单位。1.193 起的宿主会发送。 可选。 |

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
| `yaw` | `f32` | 是 | 玩家将面朝的方向。自 1.193 起。 |
| `pitch` | `f32` | 是 | 抬头或低头的角度。自 1.193 起。 |
| `kind` | `str` | 否 | 在何处重生：`bed`、`anchor`、由命令或插件指定位置的 `forced`，或 `world`。自 1.193 起。 |
| `missing` | `bool` | 否 | 玩家的床或重生锚是否已不存在。自 1.193 起。 |
| `ends` | `bool` | 否 | 是否来自末地的片尾字幕，而不是死亡。自 1.193 起。 |
| `asked` | `bool` | 否 | 是否由插件让玩家重生，而不是客户端。自 1.193 起。 |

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
| `shown` | `nbt` | 是 | 代替文本显示的内容。原文仍按发送者签名时的样子一并发送。`lines` 是复合标签列表，其中 `to` 为玩家句柄列表，`text` 为文本组件。`whole` 为 1 时，`text` 是整行内容，否则是发送者名字之后的部分。`console` 是发给控制台的文本组件，为空则不记录。未列入任何一行的玩家会收到原消息。自 1.193 起提供。 可选。 |
| `by_plugin` | `bool` | 否 | 是否由插件让玩家说出；玩家自己写的则省略。 可选。 |

## command_preprocess

命令即将执行，由玩家在其区域内发出，或由控制台在同步屏障处发出。修改控制台的 `command` 需要 `console`，没有该能力时返回 `missing_capability`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 发出命令的玩家；由控制台发出时省略。 可选。 |
| `command` | `str` | 是 | 命令，不含玩家输入的开头 `/`。如果改成以 `/` 开头，只有某个插件的命令正好叫这个名称（例如 `//set`）时才会运行，否则会被丢弃。 |
| `rcon` | `bool` | 否 | 是否通过 RCON 发来；否则省略。 可选。 |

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
| `at` | `vec3` | 否 | 点击方块的位置，以世界坐标表示。自 1.193 起。 |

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
| `at` | `vec3` | 否 | 点击实体的位置，以其脚部为原点。自 1.193 起。 |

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
| `drop_data` | `list:nbt` | 是 | 插件赋予掉落的物品实体的数据，与 `drops` 中的每一项一一对应，顺序相同。每个复合标签会在物品生成时合并进去，与 `item_drop` 的 `nbt` 相同，物品也会使用其中的 `UUID`。在插件设置之前不存在。长度与 `drops` 不同的列表不起作用。在 Calcite 1.193 中添加。 可选。 |
| `stays` | `bool` | 否 | 无论事件结果如何，方块是否都会保留，例如没有权限的玩家面对命令方块时。只有为 Paper 制作的插件会得知；其他情况省略。自 1.193 起。 可选。 |
| `told` | `bool` | 否 | 是否只关乎掉落物，因为插件已经知晓此次破坏：该插件用 `break_block` 让玩家破坏了方块，或者事件按 `drops_later` 的要求第二次触发；其他情况省略。自 1.193 起。 可选。 |
| `drops_later` | `i32` | 是 | 当带有 `follows = "paper"` 的插件可以稍后得知掉落物时为 1。其中一个设为 2 后，在方块消失且工具磨损之后，所有这类插件都会再次收到带有 `told` 的事件，此时 `drops` 是即将掉落的物品。设为 0 则不通知任何插件；与 `told` 一起出现时，0 表示不掉落任何物品。其他情况省略。自 1.193 起。 可选。 |
| `data` | `nbt` | 否 | 事件按 `drops_later` 的要求再次触发时，方块实体原来的数据；其他情况省略。自 1.193 起。 可选。 |

## block_place

玩家正在放置方块。此事件在服务器写入方块或消耗物品之前触发，因此取消后世界和手持物品堆都保持不变。带有 `follows = "paper"` 的插件在玩家对方块使用物品而改变该方块时也会收到此事件，例如点燃蜡烛。其他插件此时不会收到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 放置位置。 |
| `state` | `u32` | 是 | 其运行时方块状态 ID。 |
| `against` | `block_pos` | 否 | 放置时所依附的方块。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着方块的那只手。自 1.193 起。 |
| `data` | `nbt` | 是 | 其方块实体将拥有的数据，由物品给出，形式与 `block_entity_nbt_read` 所示相同。没有方块实体的方块没有这一项。处理函数设置的内容会在方块放置后交给它。其中的 `id`、`x`、`y` 和 `z` 不能更改。自 1.193 起。 可选。 |

## item_drop

玩家正在丢出物品。取消会将物品留在原处。创造模式玩家丢出的是新生成的物品，因此取消后其物品栏不会增加任何物品。从手中丢出时，带有 `follows = "paper"` 的插件看到物品已不在栏位中。它放入该栏位的物品会保留，丢出的物品仍会落下，取消时则进入其他栏位。其他插件看到的栏位保持原样。从窗口中丢出时也是如此，但仅限于没有其他插件监听此事件时。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 是 | 丢出的物品堆叠。 |
| `uuid` | `str` | 否 | 物品实体将拥有的 UUID。它尚未进入世界。 可选。 |
| `entity_id` | `i32` | 否 | 客户端将用来识别它的编号。 可选。 |
| `nbt` | `nbt` | 是 | 该实体将保存的内容，与 `entity_nbt_read` 给出的相同，但不含物品堆。更改会在它生成时合并进去。`id`、`UUID` 和 `Pos` 不能更改。 可选。 |
| `spawns` | `bool` | 是 | 设为 false 可让物品堆消失：它离开物品栏，且不会生成任何东西。取消优先于它。 可选。 |

## item_pickup

玩家即将拾取物品实体。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 物品实体。 |
| `item` | `item` | 是 | 其物品堆叠。在此填入另一堆叠，则改为拾取那一堆叠。自 1.193 起可修改。 |
| `remaining` | `i32` | 否 | 按首个处理器运行前的物品栏状态，预计会留在地上的物品数量。自 1.108 起可用。 |
| `show_pickup` | `bool` | 是 | 拾取整堆物品时，是否向追踪该物品的玩家发送拾取动画。初始值为 true。客户端会同时播放拾取音效。自 1.108 起可用。 |

## item_consumed

玩家吃完或喝完了物品。取消会保留物品且不产生效果。带有 `follows = "paper"` 的插件在玩家使用刷子、望远镜、山羊角或收纳袋达到单次可用的最长时间时也会收到此事件。其他插件此时不会收到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 是 | 物品堆。换成另一个则改为吃掉那个，剩下的部分留在手中。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着它的手。 可选。 |
| `replacement` | `item` | 是 | 之后留在那只手中的物品，用于与平常不同的情况。 可选。 |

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
| `menu` | `i64` | 否 | 菜单的编号，即 `menu_info` 给出的编号。 可选。 |
| `accepts` | `bool` | 否 | 栏位是否接受点击要放入的物品：光标上的物品，或交换时另一栏位中的物品。在窗口外时省略。 可选。 |
| `gives` | `bool` | 否 | 玩家是否可以拿走栏位中的物品。 可选。 |
| `most` | `i32` | 否 | 栏位最多能放下多少个点击要放入的物品。 可选。 |
| `clicked` | `item` | 否 | 点击时栏位中的物品，为空时省略。先运行的处理程序此后可能已放入其他物品。在 Calcite 1.193 中添加。 可选。 |
| `info` | `nbt` | 否 | 点击时 `menu_info` 对该菜单给出的内容。先运行的处理程序此后可能已将其关闭。在 Calcite 1.193 中添加。 可选。 |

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
| `info` | `nbt` | 否 | 打开后 `menu_info` 对该菜单给出的内容，虚拟菜单则省略。 可选。 |
| `title` | `text` | 是 | 玩家看到的标题。只有 `api_version` 为 1.193 或更高的插件才能更改它。 可选。 |

## container_close

玩家关闭了容器。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `inventory` | [`handle:inventory`](README.md#handles) | 否 | 容器的物品栏。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单给出过的内容。 可选。 |
| `reason` | `str` | 否 | 关闭的原因：`player`、因打开另一个菜单的 `open_new`、`plugin`、`cant_use`、`death`、`teleport`、`disconnect` 或 `unknown`。 可选。 |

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
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。1.193 起的宿主会发送。 可选。 |
| `guards` | `nbt` | 否 | 保护它的东西，每项都是 double，不起作用时省略。还要从 `amount` 中扣除的，依次为：`shield`，举起的盾牌挡下的比例；`armor` 和 `toughness`，护甲值与韧性；`resistance` 和 `enchantments`，各自减去的比例；`absorption`，伤害吸收的点数。`amount` 中已经算入的：`last`，上次攻击覆盖的部分；`cold`，寒冷对它多造成的倍数；`hat`，头盔减去的比例。在 Calcite 1.193 中添加。 可选。 |
| `final` | `f32` | 是 | 从不发送。设置后，无论有何防护，都正好扣除这么多，但伤害吸收仍会先抵掉它的部分。须为不小于 0 的有限值。在 Calcite 1.193 中添加。 可选。 |
| `critical` | `bool` | 否 | 是否为玩家的暴击。在 Calcite 1.193 中添加。 可选。 |
| `sweep` | `bool` | 否 | 是否为玩家横扫攻击波及到的、位于被击中者旁边的实体。在 Calcite 1.193 中添加。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `attacker` 不同时提供，例如箭。1.193 起的宿主会发送。 可选。 |

## entity_death

一个生物即将死亡。取消后它会以 `revive` 的生命值存活，且不掉落任何东西（在 Calcite 1.193 中添加）。此时击杀者已获得击杀归属，袭击者也已离开袭击。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | 是 | `core` |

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
| `revive` | `f32` | 是 | 取消死亡后剩余的生命值，大于 0 且不超过其最大生命值。省略时为最大生命值。在 Calcite 1.193 中添加。 可选。 |
| `sound` | `str` | 是 | 它死亡时播放的声音 ID，例如 `minecraft:entity.zombie.death`。省略时听不到声音。在 Calcite 1.193 中添加。 可选。 |
| `sound_category` | `str` | 是 | 该声音的类别，使用 `/playsound` 中的名称，例如 `hostile`。在 Calcite 1.193 中添加。 可选。 |
| `sound_volume` | `f32` | 是 | 音量，1 为正常。在 Calcite 1.193 中添加。 可选。 |
| `sound_pitch` | `f32` | 是 | 音高，1 为正常。在 Calcite 1.193 中添加。 可选。 |
| `by` | [`handle:entity`](README.md#handles) | 否 | 造成致命伤害的实体（如已知），不一定是玩家。在 Calcite 1.193 中添加。 可选。 |
| `dealt_by` | [`handle:entity`](README.md#handles) | 否 | 直接造成伤害的东西（如已知），例如箭或 TNT。若由致因实体亲自造成，则与 `by` 相同。在 Calcite 1.193 中添加。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。1.193 起的宿主会发送。 可选。 |

## entity_heal

玩家或生物即将恢复生命值。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `amount` | `f32` | 是 | 生命值点数，须为不小于 0 的有限值。 |
| `reason` | `str` | 否 | 恢复原因：`eating`、`peaceful`、`regen`、`magic`、`wither` 或 `plugin`。 |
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
| `cause` | `str` | 否 | 效果的施加方式，取值为 `drink`、`consume`、`splash`、`cloud`、`arrow` 或 `plugin`。`plugin` 表示插件通过带 `told` 的 `entity_act` 给予生物的效果。 |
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
| `face` | [`enum:Face`](types.md#face) | 否 | 该方块的面。在 Calcite 1.193 中添加。 可选。 |

## explosion

爆炸即将破坏方块并对实体造成伤害。取消会阻止整个爆炸，包括声音。爆炸被取消的苦力怕会留下，并恢复为未点燃的状态。处理函数可以从 `blocks` 中移除方块；添加的会被忽略。更改 `power` 会重新计算方块，此时忽略 `blocks`。若要让某处免受爆炸影响，`world_guards_set` 无需调用插件即可做到。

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
| `entity` | [`handle:entity`](README.md#handles) | 否 | 爆炸的实体，前提是它还在世界中。点燃的 TNT 和末地水晶此时已经消失。1.193 起的宿主会发送。 可选。 |
| `uuid` | `str` | 否 | 爆炸实体的 UUID，无论它是否还在，只要服务器知道。1.193 起的宿主会发送。 可选。 |
| `fire` | `bool` | 是 | 是否在破坏方块的地方留下火。1.193 起的宿主会发送。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。1.193 起的宿主会发送。 可选。 |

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
| `to` | [`handle:world`](README.md#handles) | 是 | 实体前往的世界。下界传送门可以修改，玩家通过末地传送门时也可以；其他情况会返回 `denied`。只有玩家能在所在的世界内被带往别处：其他实体会留在原地。 |
| `entry` | `block_pos` | 否 | 在 `from` 中触发传送的传送门方块。对旁观者来说，这是他们点击的方块。自 1.115 起可用。 |
| `gateway_exact` | `bool` | 否 | 仅末地折跃门提供。表示是否直接使用链接指定的方块。 可选。 |
| `gateway_link` | `block_pos` | 否 | 已保存的出口方块（如有）。实际搜索到的落点可能不同。 可选。 |
| `gateway_destination` | `vec3` | 是 | 仅本次行程使用的同一世界内的精确落点。需要 `world_write`。 可选。 |
| `kind` | `str` | 否 | 类型：`nether`、`end` 或 `gateway`。1.193 起的宿主会发送。 可选。 |
| `at` | `vec3` | 是 | 在那里寻找出口之前的目的地。下界传送门可以修改；玩家通过末地传送门时也可以，此时玩家会被送到该确切位置。1.193 起的宿主会发送。 可选。 |
| `search_radius` | `i32` | 是 | 在那里寻找传送门的范围，以方块计，最大 256。仅用于下界传送门，自 1.193 起。 可选。 |
| `creates` | `bool` | 是 | 找不到传送门时是否建造一个。不建造则玩家哪里也不去。仅用于下界传送门，自 1.193 起。 可选。 |
| `creation_radius` | `i32` | 是 | 寻找建造位置的范围，最大 64。仅用于下界传送门，自 1.193 起。 可选。 |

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
| `x` | `i32` | 否 | 区块的 X 坐标，以区块为单位。1.193 起的宿主会发送。 可选。 |
| `z` | `i32` | 否 | 区块的 Z 坐标，以区块为单位。1.193 起的宿主会发送。 可选。 |

## chunk_unload

区块即将卸载。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `chunk` | [`handle:chunk`](README.md#handles) | 否 | 区块。 |
| `x` | `i32` | 否 | 区块的 X 坐标，以区块为单位。1.193 起的宿主会发送。 可选。 |
| `z` | `i32` | 否 | 区块的 Z 坐标，以区块为单位。1.193 起的宿主会发送。 可选。 |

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
| `was_raining` | `bool` | 否 | 之前是否下雨。1.193 起的宿主会发送。 可选。 |
| `was_thundering` | `bool` | 否 | 之前是否打雷。1.193 起的宿主会发送。 可选。 |
| `cause` | `i32` | 否 | 改变天气的原因：0 为天气自身，1 为睡过一夜，2 为插件，3 为命令。1.193 起的宿主会发送。 可选。 |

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
| `took` | `i64` | 否 | 本刻到目前为止所用的时间，单位为纳秒。在 Calcite 1.193 中添加。 |
| `left` | `i64` | 否 | 距离下一刻应开始的时间，单位为纳秒。已延迟时小于 0。在 Calcite 1.193 中添加。 |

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

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 为 Paper 制作的插件只保存了这一个世界时，即为该世界。只有其他带有 `follows = "paper"` 的插件会收到通知。保存所有世界时省略。 可选。 |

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

客户端已登录，服务器已检查封禁、白名单和空余名额。如果服务器拒绝登录，事件初始为已取消，并附带服务器给出的原因。取消会拒绝登录并告知原因。撤销取消可通过拒绝登录的那项检查，但其他检查仍然有效。处理器运行期间服务器会停下，因此它们可以查询数据库或网络，并用 `async_wait` 等待结果。登录过程中的其他事件都不允许这样做。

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
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `address` | `str` | 否 | 客户端地址；使用代理时为转发的地址。 |
| `transferred` | `bool` | 否 | 连接是否来自服务器转移。 |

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
| `from` | `i32` | 是 | 该部分在 `command` 中的起始位置，以 UTF-16 单元计。会被限制在命令范围内。在 Calcite 1.193 中添加。 |
| `length` | `i32` | 是 | 该部分的长度，以 UTF-16 单元计。在 Calcite 1.193 中添加。 |
| `tooltips` | `list:nbt` | 是 | 客户端在指针悬停于某条建议时显示的内容：一个 compound 列表，每个包含作为 `text` 的建议和作为 `tooltip` 的文本组件。没有提示文字的建议不在其中。在 Calcite 1.193 中添加。 |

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

玩家即将死亡，此时尚未通知任何人，也尚未掉落任何东西。取消后玩家会以 `revive` 的生命值存活，死亡的其他后果都不会发生（在 Calcite 1.193 中添加）。开启 `keepInventory`（或处于旁观模式）时，`drops` 为空且 `xp` 为 0。带有消失诅咒的物品和其他战利品表不在 `drops` 中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | 是 | `core` |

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
| `message` | `text` | 是 | 告知所有人并显示在死亡界面上的内容。省略时不通知任何人，界面也不显示原因。在 Calcite 1.193 中添加。 可选。 |
| `screen_message` | `text` | 是 | 死亡界面显示的内容，代替 `message`。在 Calcite 1.193 中添加。 可选。 |
| `show_messages` | `bool` | 是 | 是否显示 `message`。除非处理程序更改，否则以 `showDeathMessages` 为准。在 Calcite 1.193 中添加。 可选。 |
| `keep_inventory` | `bool` | 是 | 是否保留携带的物品。除非处理程序更改，否则以 `keepInventory` 为准。`drops` 无论如何都会掉落。在 Calcite 1.193 中添加。 可选。 |
| `keep_level` | `bool` | 是 | 是否保留经验。除非处理程序更改，否则以 `keepInventory` 为准。`xp` 无论如何都会掉落。在 Calcite 1.193 中添加。 可选。 |
| `keep_items` | `list:item` | 是 | 失去其他物品时仍保留的物品。请将它们从 `drops` 中移除，否则每件会变成两件。在 Calcite 1.193 中添加。 可选。 |
| `respawn_xp` | `i32` | 是 | 重生时获得的经验点数，除非 `keep_level` 已开启。在 Calcite 1.193 中添加。 可选。 |
| `respawn_level` | `i32` | 是 | 重生时的等级（加上 `respawn_xp` 之前），除非 `keep_level` 已开启。在 Calcite 1.193 中添加。 可选。 |
| `respawn_total_xp` | `i32` | 是 | 重生时的总经验（加上 `respawn_xp` 之前），除非 `keep_level` 已开启。在 Calcite 1.193 中添加。 可选。 |
| `revive` | `f32` | 是 | 取消死亡后剩余的生命值，大于 0 且不超过其最大生命值。省略时为最大生命值。在 Calcite 1.193 中添加。 可选。 |
| `sound` | `str` | 是 | 玩家死亡时其他人听到的声音 ID，例如 `minecraft:entity.player.death`。省略时听不到声音。在 Calcite 1.193 中添加。 可选。 |
| `sound_category` | `str` | 是 | 该声音的类别，使用 `/playsound` 中的名称，例如 `player`。在 Calcite 1.193 中添加。 可选。 |
| `sound_volume` | `f32` | 是 | 音量，1 为正常。在 Calcite 1.193 中添加。 可选。 |
| `sound_pitch` | `f32` | 是 | 音高，1 为正常。在 Calcite 1.193 中添加。 可选。 |
| `by` | [`handle:entity`](README.md#handles) | 否 | 造成致命伤害的实体（如已知），不一定是玩家。在 Calcite 1.193 中添加。 可选。 |
| `dealt_by` | [`handle:entity`](README.md#handles) | 否 | 直接造成伤害的东西（如已知），例如箭或 TNT。若由致因实体亲自造成，则与 `by` 相同。在 Calcite 1.193 中添加。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。1.193 起的宿主会发送。 可选。 |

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
| `block` | `block_pos` | 否 | 玩家看着的方块（在触及范围内且前面没有实体时）。自 1.193 起。 可选。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 玩家看着的那个方块的面。自 1.193 起。 可选。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 玩家看着的实体，前提是在其触及范围内且前面没有方块。自 1.193 起。 可选。 |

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
| `fuel` | `i32` | 否 | 燃料还够酿造多少批。 |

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
| `block` | `block_pos` | 否 | 玩家触及范围内所看的方块，忽略其前面的实体。自 1.193 起。 可选。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 所看的那一面。自 1.193 起。 可选。 |
| `at` | `vec3` | 否 | 所看的位置，以世界坐标表示。自 1.193 起。 可选。 |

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
| `aimed` | `bool` | 否 | 是否是攻击本身，而不是也波及该实体的横扫。长矛的突刺会对击中的每个实体各触发一次，就在其受伤之前。在 Calcite 1.193 中添加。 可选。 |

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
| `entity` | [`handle:entity`](README.md#handles) | 否 | 经验来自经验球时，即为该经验球。在 Calcite 1.193 中添加。 可选。 |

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
| `world` | [`handle:world`](README.md#handles) | 否 | 独自拥有该规则的世界，由插件创建。若为其他世界共用的服务器规则则省略。1.193 起的宿主会发送。 可选。 |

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
| `reason` | `str` | 否 | 成功时为 `dropped`，丢出请求被拒绝时为 `denied`，前提条件不再满足时为 `changed`。如果 `item_drop` 的处理程序将 `spawns` 设为 false，则为 `vanished`：物品堆已从物品栏中消失，且没有物品出现。 |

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

## entity_change_block

实体即将改变方块：末影人拿起或放下方块，下落的方块落定，绵羊吃草，僵尸破门，生物或玩家踩坏耕地，玩家吃蛋糕、在蛋糕上插蜡烛、填充堆肥桶、用锄、锹或斧加工方块、给铜打蜡、把末影之眼放入框架、把水倒在泥土上、刷扫可疑的沙子或沙砾、采摘发光浆果、使红石矿石发光、融化细雪或使大型垂滴叶倾斜，燃烧的箭点燃 TNT，投掷的水瓶扑灭火，劫掠兽或凋灵破坏挡路的方块，或者船撞坏睡莲。取消会让方块保持原样。被拒绝的下落方块会消失，且不掉落任何东西。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `from` | `u32` | 否 | 它现在的状态。 |
| `state` | `u32` | 否 | 它将变成的状态。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## entity_shoot

玩家或生物即将用弓或弩射击。在所射之物的 `entity_coming` 之前触发。取消后弹射物不会进入世界，但弹药仍会消耗。如果插件在此移除了弹射物，就不会再触发它的 `entity_coming`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 射击者。 |
| `projectile` | [`handle:entity`](README.md#handles) | 否 | 射出之物，可以像其他实体一样读取和更改。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `weapon` | `item` | 否 | 弓或弩。 |
| `ammo` | `item` | 否 | 使用的弹药。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 持武器的手。 |
| `force` | `f32` | 否 | 弓拉开的程度，从 0 到 1；弩或生物射击时，为射速的三分之一。 |

## player_toggle

玩家即将开始或停止潜行、疾跑、飞行、滑翔或游泳，依据其客户端或移动而定。取消会让玩家保持原样，并告知其客户端。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `what` | `str` | 否 | `sneak`、`sprint`、`fly`、`glide` 或 `swim`。 |
| `on` | `bool` | 否 | 是否为开始。 |

## player_food

玩家的饥饿值即将因进食、饥饿或饱和效果而改变。取消会让饥饿值和饱和度保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `food` | `i32` | 是 | 改变后的饥饿值。更改后的值会限制在 0 到 20 之间。 |
| `item` | `item` | 否 | 玩家吃的东西。 可选。 |
| `why` | `str` | 否 | `eat`、`hunger` 或 `effect`。 |
| `whole` | `i32` | 否 | 若不受 20 的上限限制，`food` 会是多少。 |

## entity_combust

生物、玩家、掉落的物品或经验球刚被点燃，还没开始燃烧。取消会恢复到之前的着火状态，通常是没有着火。在装有为 Paper 制作的插件的服务器上，船、矿车、盔甲架、弹射物和火球每次被火点燃时也会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 着火者。 |
| `seconds` | `f32` | 是 | 燃烧的秒数，尚未因盔甲缩短。 |
| `by` | [`handle:entity`](README.md#handles) | 否 | 点燃它的实体，例如着火的僵尸、箭或闪电。 可选。 |
| `why` | `str` | 否 | `entity`、`fire`、`lava` 或 `sun`。`other` 是火球自身的火，或被伤害点燃的盔甲架。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## player_fish

玩家抛出或收回钓鱼竿，或有鱼靠近、咬钩或逃走。取消抛竿后浮漂不会进入世界；取消咬钩会让鱼在任何人看到或听到之前离开；取消其他情况会让浮漂留在原处。鱼靠近和逃走无法取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `hook` | [`handle:entity`](README.md#handles) | 否 | 浮漂。 |
| `state` | `str` | 否 | 抛竿时为 `fishing`，其他为 `caught_fish`、`caught_entity`、`in_ground` 或 `reel_in`，鱼咬钩时为 `bite`，鱼靠近时为 `lured`，鱼逃走时为 `failed_attempt`。 |
| `caught` | [`handle:entity`](README.md#handles) | 否 | 玩家拉过来的实体，或钓到的物品；物品尚未进入世界，可以更改。 可选。 |
| `xp` | `i32` | 是 | 钓获给予的经验。不小于 0。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 持钓鱼竿的手。 |

## player_shear

玩家即将对生物使用剪刀，会掉落什么已经确定。取消会让生物和剪刀保持原样。`entity_shear` 在此之前询问，并且先触发。鞍和生物穿戴的其他物品也由它负责。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `item` | `item` | 否 | 剪刀。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 持剪刀的手。 |
| `items` | `list:item` | 是 | 剪下来的物品。 |

## player_bed

玩家即将躺到床上，想躺到一张不能用的床上，或正离开床。取消会让玩家保持起身状态，对于不能用的床，还会取消消息和爆炸。离开床不能取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 床。 |
| `what` | `str` | 否 | `enter` 或 `leave`。 |
| `result` | `str` | 否 | 是否能入睡：`ok`、`not_possible_now`、`not_possible_here`、`not_safe`、`too_far_away`、`obstructed` 或 `explosion`。 |
| `allows` | `bool` | 是 | 玩家是否躺下。`ok` 时为 true，其他为 false，除非处理程序修改它。 |
| `explodes` | `bool` | 是 | 床是否爆炸，或草床是否损坏。不会这样时缺少此字段。 可选。 |
| `message` | `text` | 是 | 床不能用时告诉玩家的内容。 可选。 |
| `may_sleep` | `bool` | 否 | `what` 为 `enter` 时，表示此刻在那里的这种床上能否睡觉，不考虑其他阻碍。白天床也可能太远。 可选。 |
| `sets_spawn` | `str` | 否 | `what` 为 `enter` 时，表示床此刻能否在那里设置重生点：`yes`；需要天黑时为 `too_light`；或 `never`。 可选。 |

## player_hide

插件对某位玩家隐藏了一位玩家或一个实体，或重新将其显示。会在该刻结束时通知。只要有插件监听此事件，新加入的玩家就不会显示给任何人，任何人也不会显示给他们，直到插件收到 `player_join` 为止，因此在那里被隐藏的玩家从未被看到过。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 看不到它的玩家。 |
| `uuid` | `str` | 否 | 被隐藏者的 UUID，小写并带连字符。 |
| `hidden` | `bool` | 否 | 该玩家是否不再能看到它。 |

## entity_interact

玩家以外的实体站在方块上、处于方块中或在方块旁边，即将触发该方块。取消会让方块保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `how` | `str` | 否 | 所做的事：踩压力板（`plate`）、按木按钮（`button`）、触动绊线（`tripwire`）、压弯垂滴叶（`dripleaf`）、让矿石发光（`ore`）、开门（`door`）、踩坏耕地（`trample`）或踩到蛋（`egg`）。 |

## entity_mount

实体或玩家骑上另一个实体，或从上面下来。`asked` 为真时，取消可以阻止。否则它照样会发生，或已经发生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 骑乘者。 |
| `vehicle` | [`handle:entity`](README.md#handles) | 否 | 被骑乘的实体。 |
| `on` | `bool` | 否 | 是否为骑上。 |
| `asked` | `bool` | 否 | 取消是否能够阻止。 |
| `gone` | `nbt` | 否 | 所骑乘的对象已经不在时的信息，例如被移除的矿车。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## vehicle_damage

船或矿车即将因攻击、弹射物或爆炸受到伤害。如果会因此损坏，事件会带着 `breaks` 再来一次，取消那一次可以让它保持完好。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 船或矿车。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 伤害类型。 |
| `attacker` | [`handle:entity`](README.md#handles) | 否 | 造成伤害者。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `attacker` 不同时提供，例如箭。 可选。 |
| `amount` | `f32` | 是 | 伤害。`breaks` 为真时更改它没有作用。 |
| `breaks` | `bool` | 否 | 是否即将损坏。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## hanging_break

画、物品展示框、拴绳结或坐垫即将损坏，或者展示框中的物品即将被打落。取消会让它保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 挂在那里的实体。 |
| `cause` | `str` | 否 | 失去支撑时为 `physics`，位置被占时为 `obstruction`，此外有 `entity`、`explosion` 和 `default`。 |
| `by` | [`handle:entity`](README.md#handles) | 否 | 使它损坏的实体。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `by` 不同时提供，例如箭。 可选。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 受到伤害时的伤害类型。 可选。 |
| `item` | `bool` | 否 | 是否只打落展示框中的物品，展示框本身留下。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## entity_air

玩家或生物的空气值即将改变：在水下减少，离开水后增加，或由插件用 `air` 操作设置。取消会让它保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 玩家或生物。 |
| `had` | `i32` | 否 | 现在的值，以刻为单位。 |
| `air` | `i32` | 是 | 即将变成的值。到 -20 时会受到伤害，并回到 0。 |

## entity_leash

实体的拴绳即将系到某处，或者脱落。由玩家操作时，取消可以阻止。否则它已经发生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被拴住的实体。 |
| `holder` | [`handle:entity`](README.md#handles) | 否 | 拴绳所系的对象：玩家或栅栏上的绳结。拴绳脱落时省略。 可选。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 执行操作的玩家。 可选。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 玩家使用的手。 可选。 |
| `why` | `str` | 否 | `tie`；脱落时为 `player`、`distance` 或 `holder_gone`。 |

## entity_tamed

玩家即将驯服生物。处理函数得知时，它仍处于野生状态。取消会让它保持野生，就像尝试失败一样。`entity_tame` 会先询问，若被取消则不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `owner` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## creeper_charge

闪电即将使苦力怕充能。取消会让它保持原样，但它仍会受到伤害。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 苦力怕。 |
| `bolt` | [`handle:entity`](README.md#handles) | 否 | 闪电。 可选。 |

## entity_knockback

攻击或爆炸即将击退生物或玩家。取消会让其运动保持原样。没有产生变化的击退（例如被抵抗）以及盔甲架的击退不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被击退者。 |
| `by` | [`handle:entity`](README.md#handles) | 否 | 造成者：攻击者，或射出命中物的实体。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `by` 不同时提供，例如箭。 可选。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 所属攻击的伤害类型。 可选。 |
| `why` | `str` | 否 | 任何攻击都有的击退为 `hurt`，疾跑或魔咒附加的为 `attack`，此外有 `sweep`、`shield`，箭自身的为 `projectile`，以及 `explosion`。 |
| `strength` | `f64` | 否 | 强度，尚未计入抗性。 |
| `push` | `vec3` | 是 | 对其运动的增量，单位为每 tick 方块数。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## client_payload

处于游戏阶段的客户端在插件用 `channel_open` 或 `channel_open_quietly` 打开的通道上发送了自定义数据。无论由谁打开，所有插件都会收到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `channel` | `str` | 否 | 通道的 ID。 |
| `payload` | `nbt` | 否 | 数据，一个字节数组。 |

## client_channels

处于游戏阶段的客户端声明了之前没有的自定义数据通道，或撤回了一些。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `channels` | `list:str` | 否 | 通道的 ID，按客户端列出的顺序。 |
| `added` | `bool` | 否 | 客户端现在是否拥有它们。 |

## unknown_command

玩家、控制台、RCON、命令方块或命令方块矿车输入了无人认识的命令，或只输入了命令的开头，即将收到提示。更改消息会以它代替服务器自己的消息，省略则什么都不显示。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家，其他情况省略。 可选。 |
| `command` | `str` | 否 | 命令，不含 `/`。 |
| `message` | `text` | 是 | 显示的消息。 可选。 |
| `rcon` | `bool` | 否 | 是否来自 RCON。否则省略。 可选。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 命令方块或矿车所在的世界。其他情况省略。 可选。 |
| `pos` | `block_pos` | 否 | 命令方块。 可选。 |
| `minecart` | [`handle:entity`](README.md#handles) | 否 | 命令方块矿车。 可选。 |
| `name` | `str` | 否 | 它显示的名称：自定义名称，或 `@`。 可选。 |

## commands_sent

即将向玩家的客户端发送它要显示和补全的命令。从列表中去掉的名称不会显示，但有权限的玩家输入后仍可运行。不会添加原本没有的名称。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `commands` | `list:str` | 是 | 命令的名称，不含 `/`。 |
| `trees` | `list:nbt` | 是 | 客户端为你的命令显示的参数，用来代替注册时的参数：一个最初为空的列表，可向其中添加包含 `commands`（命令的句柄）和 `nodes` 的复合标签。如果没有节点，客户端就不显示这些命令。带有 `names` 的节点会显示为这些名称的命令，无论命令属于谁、是否存在。服务器仍按注册时的方式读取命令。 |

## client_options

游戏中的玩家更改了客户端的选项。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `options` | `nbt` | 否 | 选项，形式与 `connection_info` 给出的相同。 |
| `before` | `nbt` | 否 | 更改前的选项。 |

## bucket_use

玩家即将从方块装满桶，或倒空桶。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 被取空的方块，或倒出的位置。 |
| `clicked` | `block_pos` | 否 | 点击的方块。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 点击的面。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着它的手。 |
| `fills` | `bool` | 否 | 是装满而不是倒空。 |
| `item` | `item` | 否 | 桶。 |
| `result` | `item` | 是 | 玩家由此得到的物品。创造模式的玩家会保留倒空的桶。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 被挤奶的牛、哞菇或山羊。仅在这种情况下出现，且只发生在装有为 Paper 制作的插件的服务器上。此时 `pos` 和 `clicked` 是它所站的位置。 可选。 |

## player_hit_block

玩家点击方块准备挖掘。每次点击触发一次，在方块得知之前，也在 `player_break_check` 之前。取消后方块保留。玩家不能挖掘的方块（例如出生点保护范围内的）不会通知。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 点击的面。 |
| `item` | `item` | 否 | 主手中的物品；空手时省略。 可选。 |
| `instant` | `bool` | 是 | 方块是否立即破坏，例如草，以及创造模式下的所有方块。设为 true 可立即破坏原本不会立即破坏的方块。设为 false 无效。 |
| `stays` | `bool` | 否 | 玩家是否无法挖掘它，例如冒险模式下，此时只是一次点击。只有为 Paper 制作的插件会得知；其他情况省略。 可选。 |

## player_dig_abort

玩家在触及范围内的方块被破坏之前停止了挖掘，包括不允许其挖掘的方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `item` | `item` | 否 | 主手中的物品，空手时省略。 可选。 |

## player_release_item

玩家松开了正在使用的物品（例如弓或盾牌），发生在该物品生效之前。像食物那样用完的物品不算松开。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 所在的手。 |
| `item` | `item` | 否 | 物品。 |
| `ticks` | `i32` | 否 | 使用了多少 tick。 |

## player_step

玩家的脚步即将踩下压力板、踩坏耕地、踩碎海龟蛋、使大型垂滴叶倾斜或踩在红石矿石上。取消后方块保持原样；如果玩家仍站在压力板上，每个 tick 都会再次询问。踩到绊线不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |

## restart_handoff

热重启即将保存世界，并把玩家交给新进程。最后一个插件的处理函数结束后才会调用 `on_unload`。处理函数所做的更改会被保存并带到新进程。处理函数从最后加载的插件开始依次运行。如果重启失败，本进程会继续运行，获准使用 `whole_world` 的插件会以自己的版本收到 `on_reload`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | 否 | `core` |

## item_despawn

物品已经在那里躺了五分钟，即将消失。取消会让它再留同样长的时间。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 物品。 |
| `at` | `vec3` | 否 | 它所在的位置。 |

## potion_splash

投掷出的药水碎了，还没有对任何对象起作用。取消会让效果和水都不起作用，滞留药水也不会留下云雾。命中位置的火已经熄灭。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 药水。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `at` | `vec3` | 否 | 它所在的位置。 |
| `hit` | [`handle:entity`](README.md#handles) | 否 | 命中的实体。 可选。 |
| `pos` | `block_pos` | 否 | 命中的方块。 可选。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 该方块的面。 可选。 |
| `lingering` | `bool` | 否 | 是否为滞留药水。 |
| `targets` | [`list:handle:entity`](README.md#handles) | 是 | 如果药水有效果，则为受到效果的对象：附近的生物和玩家。处理程序可以加入同一世界的其他对象。滞留药水时为空。 |
| `strengths` | `list:f64` | 是 | 小数列表，与 `targets` 一一对应：效果到达的强度，最大为 1。为 0 的对象不受影响。 |
| `hurt` | [`list:handle:entity`](README.md#handles) | 是 | 被它的水伤害的对象。处理程序可以去掉一些，也可以加入其他生物。 可选。 |
| `put_out` | [`list:handle:entity`](README.md#handles) | 是 | 身上着火、会被它的水扑灭的对象。 可选。 |
| `refreshed` | [`list:handle:entity`](README.md#handles) | 是 | 因它的水获得空气的美西螈。 可选。 |
| `cloud` | [`handle:entity`](README.md#handles) | 否 | 滞留药水留下的云雾。它还不在世界里，处理程序可以更改它。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## entity_birth

两只动物或两个村民即将生下幼崽，幼崽已经生成，并带有从双亲继承的一切。取消会让它不出生。`entity_breed` 在幼崽存在之前询问，并且先触发。`entity_coming` 随后触发。产卵的海龟、青蛙和嗅探兽不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 幼崽。它还不在世界里，处理程序可以更改它。 |
| `mother` | [`handle:entity`](README.md#handles) | 否 | 生下它的一方。 |
| `father` | [`handle:entity`](README.md#handles) | 否 | 另一方。 |
| `breeder` | [`handle:player`](README.md#handles) | 否 | 喂食它们的玩家。 可选。 |
| `xp` | `i32` | 是 | 获得的经验，没有则为 0。 |

## player_totem

玩家即将死亡，除非不死图腾救下他们。无论是否拿着图腾都会触发，但图腾救不了的情况除外，例如虚空和 `/kill`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着图腾的手，两只手都没有时省略。 可选。 |
| `saves` | `bool` | 是 | 玩家是否活下来，活下来会消耗图腾。没有图腾时，处理程序也可以救下玩家。 |

## slime_split

史莱姆、岩浆怪或硫磺立方体死亡，即将分裂成更小的个体。取消则什么都不留下。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `body` | `nbt` | 否 | 它原来的样子，形式与 `entity_body` 相同，但不含它穿戴的和正在做的一切。它已经不在了。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `count` | `i32` | 是 | 分裂出的数量，最多 1024。 |

## stand_swap

玩家即将给盔甲架放上东西、从上面拿走东西，或两者都做。取消会让双方保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 盔甲架。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 玩家使用的手。 |
| `slot` | `str` | 否 | 盔甲架上的位置：`mainhand`、`offhand`、`feet`、`legs`、`chest` 或 `head`。 |
| `held` | `item` | 否 | 玩家手持的东西。 可选。 |
| `has` | `item` | 否 | 盔甲架在该位置上的东西。 可选。 |

## vehicle_move

船或矿车移动或转向了。在刻结束时触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 船或矿车。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `from` | `vec3` | 否 | 它原来的位置。 |
| `to` | `vec3` | 否 | 它现在的位置。 |
| `from_yaw` | `f32` | 否 | 原来面朝的方向。 |
| `from_pitch` | `f32` | 否 | 原来向上或向下的角度。 |
| `yaw` | `f32` | 否 | 面朝的方向。 |
| `pitch` | `f32` | 否 | 向上或向下的角度。 |

## menu_drag

玩家在菜单的栏位上拖动一堆物品后松开，物品尚未放入。只有一个栏位也算。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `menu` | `i64` | 否 | 菜单的编号，即 `menu_info` 给出的编号。 |
| `kind` | `i32` | 否 | 0 为平均分配，1 为每个栏位一个，2 为创造模式下每个栏位一整堆。 |
| `slots` | `nbt` | 否 | 每个栏位将拥有的物品，以菜单中的编号为键。 |
| `carried` | `item` | 否 | 光标上的物品堆。 可选。 |
| `left` | `item` | 是 | 留在光标上的物品，没有则省略。 可选。 |

## creative_slot

创造模式的玩家从创造菜单把一堆物品放入物品栏，或丢出一堆。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `slot` | `i32` | 否 | 其物品栏菜单中的栏位，丢出时为 -1。 |
| `item` | `item` | 是 | 物品堆，清空栏位时省略。 可选。 |

## inventory_close

玩家关闭了自己的物品栏，合成格中的物品尚未放回。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## swap_hands

玩家正在交换手持物品与副手物品。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `main` | `item` | 是 | 将在主手的物品，没有则省略。 可选。 |
| `off` | `item` | 是 | 将在副手的物品，没有则省略。 可选。 |

## item_break

玩家使用或穿戴的物品已耗尽，即将损坏。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 物品堆。 |
| `slot` | `i32` | 否 | 它在玩家物品栏中的栏位，光标为 -1。 |

## menu_result

合成网格、铁砧、锻造台、砂轮、制图台、织布机或切石机中的物品发生了变化，或铁砧中的名称发生了变化，因此重新计算其结果。一次点击合成多个时，会在每个之前触发。`menu_info` 和菜单的槽位显示其当前状态。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `slot` | `i32` | 否 | 结果在菜单中的槽位。 |
| `result` | `item` | 是 | 做出的物品，什么也做不出时省略。 可选。 |
| `recipe` | `str` | 否 | 配方的 ID，适用于能做出东西的合成网格或锻造台。 可选。 |

## item_move

漏斗、漏斗矿车、投掷器或合成器即将把一个物品从一个容器移到另一个容器。取消后物品留在原处，漏斗会等待一段时间再重试。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `from` | `nbt` | 否 | 物品离开的容器：方块用 `pos`（大箱子用其前半部分），或者是一个 `entity`。 |
| `to` | `nbt` | 否 | 物品进入的容器，格式相同。 |
| `item` | `item` | 是 | 移动的物品。在这里放入别的物品时，进入的就是它，而原容器中的物品保持不变。在装有为 Paper 制作的插件的服务器上，漏斗自己的物品仍会被消耗，与 Paper 一致。 |
| `pushes` | `bool` | 否 | 是否由物品离开的容器来移动，而不是由接收的容器。 |

## hopper_pickup

漏斗或漏斗矿车即将吸入落在它上面或上方的物品。取消后物品留在原处，漏斗下次尝试时会再次询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 漏斗，或者矿车所在的方块。 |
| `minecart` | [`handle:entity`](README.md#handles) | 否 | 不是方块时的漏斗矿车。 可选。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 物品实体。 |
| `item` | `item` | 否 | 它的物品堆。 |

## furnace_burn

熔炉、高炉或烟熏炉即将烧掉燃料。取消后燃料保留，熔炉会在下一刻再次询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 熔炉。 |
| `item` | `item` | 否 | 取用一个之前的燃料。 |
| `burn_time` | `i32` | 是 | 燃烧多少刻。 |
| `consume` | `bool` | 是 | 是否消耗一个燃料。 |

## furnace_start

熔炉、高炉或烟熏炉开始烧炼一个物品。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 熔炉。 |
| `item` | `item` | 否 | 正在烧炼的物品。 |
| `recipe` | `str` | 否 | 配方的 ID。 |
| `ticks` | `i32` | 是 | 需要多少刻。 |

## furnace_smelt

熔炉、高炉或烟熏炉烧炼完一个物品。取消后物品保留，熔炉会重新开始烧炼它。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 熔炉。 |
| `item` | `item` | 否 | 取用一个之前的被烧炼物品。 |
| `result` | `item` | 是 | 得到的物品。如果它与熔炉中已有的物品放不到一起，就什么也得不到。 |
| `recipe` | `str` | 否 | 配方的 ID。 |

## furnace_extract

玩家取走了熔炉做出的物品，并获得相应经验。每个用过的配方触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 熔炉。 |
| `recipe` | `str` | 否 | 配方的 ID。 |
| `item` | `item` | 否 | 取走的全部物品。 |
| `amount` | `i32` | 否 | 取走了多少个。 |
| `xp` | `i32` | 是 | 经验。 |

## brew_fuel

酿造台即将取用燃料。取消后燃料保留，酿造台会在下一刻再次询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 酿造台。 |
| `item` | `item` | 否 | 取用一个之前的燃料。 |
| `power` | `i32` | 是 | 够酿造多少次。 |
| `consume` | `bool` | 是 | 是否消耗一个燃料。 |

## enchant_offers

附魔台即将向玩家展示它能对物品做什么。取消后不展示任何选项。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `item` | `item` | 否 | 附魔台中的物品。 |
| `offers` | `nbt` | 是 | `offers` 是由三个复合标签组成的列表，每个带有 `enchantment`（ID）、`level` 和 `cost`（需要的经验等级）。空复合标签表示没有选项。 |
| `shelves` | `i32` | 否 | 附魔台有多少个书架。 |
| `allowed` | `bool` | 是 | 附魔台是否为该物品提供选项。仅在装有为 Paper 制作的插件的服务器上，且物品不被附魔台接受（例如已经附魔过）时才有。此时为 false：`offers` 是附魔台本会给出的选项，在处理函数将其设为 true 之前，一个都不会显示。 可选。 |

## enchant_item

玩家正在附魔台为物品附魔。取消后物品、等级和青金石都保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `item` | `item` | 否 | 物品。 |
| `cost` | `i32` | 是 | 需要的经验等级。实际消耗的更少。 |
| `button` | `i32` | 否 | 选择的选项，0 到 2。 |
| `enchantments` | `nbt` | 是 | 获得的每个附魔的等级，以 ID 为键。 |
| `hint` | `str` | 否 | 选项显示的附魔。 可选。 |
| `hint_level` | `i32` | 否 | 选项显示的等级。 可选。 |

## trade_select

玩家正在商人菜单中选择一项交易，付款会从物品栏移入。取消则留在原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `index` | `i32` | 否 | 交易的位置，从 0 开始。可能是不存在的交易。 |

## entity_add

实体进入了世界：生成、随区块加载，或来自另一个世界。在刻结束时触发，只针对仍在的实体。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |

## merchant_offer

村民或流浪商人即将多出一项交易。取消会去掉这一项。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 村民或流浪商人。 |
| `offer` | `nbt` | 是 | 游戏保存的交易内容：`buy`、`buyB`、`sell` 等。 |

## xp_bottle

附魔之瓶碎了，即将给出经验。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 附魔之瓶。 |
| `hit` | [`handle:entity`](README.md#handles) | 否 | 它击中的实体。 可选。 |
| `pos` | `block_pos` | 否 | 它击中的方块。 可选。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 该方块的面。 可选。 |
| `xp` | `i32` | 是 | 经验值，0 表示没有。 |
| `shows` | `bool` | 是 | 是否能看到和听到飞溅。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## item_merge

地上的物品即将与另一个同类物品合并。取消会让它们保持分开，只要两者仍靠近，就会再次询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 并入另一个的物品。 |
| `target` | [`handle:entity`](README.md#handles) | 否 | 另一个物品。 |

## cloud_apply

效果云（例如滞留药水留下的）即将把效果给予其中的对象。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 效果云。 |
| `targets` | [`list:handle:entity`](README.md#handles) | 是 | 受到效果的对象。处理程序可以去掉一部分，也可以加入同一世界的其他对象。云中没有对象受到效果时为空。 |

## entity_moved

玩家以外的实体即将瞬间移动到别处：由 `/teleport` 引起，或末影人、潜影贝、宠物自行传送。传送门和插件的传送不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `from` | `vec3` | 否 | 它现在的位置。 |
| `to_world` | [`handle:world`](README.md#handles) | 是 | 它要去的世界。 |
| `to` | `vec3` | 是 | 在该世界中的位置。 |

## portal_touch

玩家或其他实体在传送门中。只要还在里面，每刻结束时都会触发，并给出其中一个方块。取消会让这段时间不计入穿过传送门所需的时间。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 玩家或实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `pos` | `block_pos` | 否 | 传送门的方块。 |
| `kind` | `str` | 否 | `nether`、`end` 或 `gateway`。 |

## arrow_pickup

玩家即将捡起箭或三叉戟。取消会让它留在原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 箭或三叉戟。 |
| `item` | `item` | 是 | 玩家得到的物品。 |

## player_exhaustion

玩家做的事或发生在玩家身上的事即将让其更饿。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `why` | `str` | 否 | `mined`、`hunger`、`hurt`、`attack`、`jump`、`sprint_jump`、`swim`、`under_water`、`on_water`、`sprint`、`sneak`、`walk`、`healing`、`enchantment` 或 `unknown`。 |
| `amount` | `f32` | 是 | 增加多少。达到 4 时会失去一点饱和度或饥饿值。 |

## orb_pickup

玩家即将拾取经验球。取消会让它留在原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 经验球。 |

## block_ignite

原本没有火的地方即将着火，或者玩家即将点燃蜡烛或营火。插件或命令放置的火不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |
| `item` | `str` | 否 | 玩家用来点燃它的物品，例如 `minecraft:flint_and_steel`。 可选。 |

## block_burn

火即将烧毁一个方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## block_spread

方块即将蔓延到另一处，例如火、草和蘑菇。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## block_formed

方块即将形成：寒冷中的雪和冰、熔岩与水相遇形成的石头、混凝土、氧化的铜，以及雪傀儡或冰霜行者留下的方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## block_fade

方块即将融化、枯死、变干或熄灭：冰和雪、草、珊瑚、耕地、树叶和火。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## block_grow

植物即将生长一个阶段或一格。树木等一次生长多格的植物不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## fluid_flow

水或熔岩即将从一个方块流到下一个方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发生变化的方块。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 变化来自的方块（如果有）。 可选。 |

## structure_grow

某物即将一次长出许多方块：树、巨型蘑菇或巨型菌，或骨粉催生的任何东西。这些方块都尚未出现。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 生长的方块。 |
| `feature` | `str` | 否 | 所属的 feature，例如 `minecraft:fancy_oak`；没有时为空。 |
| `meal` | `bool` | 否 | 是否由骨粉引起。 |
| `states` | `nbt` | 是 | `blocks`，每个发生变化的方块对应四个整数：x、y、z 和变化后的运行时方块状态 ID。处理函数去掉的方块保持原样。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## block_dispense

发射器或投掷器即将对一个物品做些什么。取消后物品留在其中。投掷器移入容器的物品改为触发 `item_move`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该发射器或投掷器。 |
| `item` | `item` | 是 | 所抽中物品的一个。换成作用相同的其他物品时改用该物品，并消耗一个所抽中的物品。换成作用不同的物品时则单独发射它：事件会为它再次触发，且不消耗任何物品。 |
| `slot` | `i32` | 否 | 所在的槽位，0 到 8。 |
| `count` | `i32` | 否 | 该槽位中的数量。 |
| `behavior` | `str` | 否 | 对它的处理方式，例如 `minecraft:shoot_projectile` 或 `minecraft:drop_item`。 |
| `to` | `block_pos` | 否 | 其前方的方块。 |
| `dropper` | `bool` | 否 | 是否为投掷器。 |
| `velocity` | `vec3` | 是 | 物品飞出的速度，仅在掉落时有。 可选。 |
| `wearer` | `nbt` | 否 | 将穿上它的实体（仅在有时），为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## sign_change

玩家即将在告示牌上书写。取消后保留原有文字。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该告示牌。 |
| `front` | `bool` | 否 | 是否为告示牌的正面。 |
| `lines` | `nbt` | 是 | `lines`，自上而下的四行，每行为一个 NBT 形式的文本组件。 |

## portal_create

传送门即将形成：在框架中点燃、在另一传送门通往之处建造，或末地的平台。若未建造，本应穿过它的人留在原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 下界传送门内部最低的角，或平台的中心。 |
| `reason` | `str` | 否 | `fire`、`nether_pair` 或 `end_platform`。 |
| `states` | `nbt` | 是 | `blocks`，每个发生变化的方块对应四个整数：x、y、z 和变化后的运行时方块状态 ID。处理函数去掉的方块保持原样。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## sponge_absorb

海绵即将吸收周围的水。取消后水保留，海绵保持干燥。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该海绵。 |
| `states` | `nbt` | 是 | `blocks`，每个发生变化的方块对应四个整数：x、y、z 和变化后的运行时方块状态 ID。处理函数去掉的方块保持原样。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## cauldron_change

炼药锅即将装满或清空。取消后炼药锅和对其使用的物品都保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该炼药锅。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `reason` | `str` | 否 | `bucket_fill`、`bucket_empty`、`bottle_fill`、`bottle_empty`、`banner_wash`、`armor_wash`、`shulker_wash`、身上着火者在其中熄灭的 `extinguish`，或 `natural_fill`。装满或清空的是桶或瓶，而不是炼药锅。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## tnt_prime

一块 TNT 即将被点燃。取消后方块保留，即使它原本会被火或爆炸摧毁。火会再次尝试，每次都会再次触发此事件。若玩家正在破坏该方块，方块仍会消失，只是 TNT 不会被点燃。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该 TNT。 |
| `reason` | `str` | 否 | `fire`、`redstone`、`player`、`explosion`、`projectile`、`block_break` 或 `dispenser`。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `from` | `block_pos` | 否 | 点燃它的发射器或火（如果有）。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 直接点燃它的实体，例如箭或其他已爆炸的 TNT。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## chunk_view

向玩家发送了区块，或者玩家离开了一些区块，其客户端会忘掉它们。该事件在刻末触发，因此插件此时自行发送的内容会在这些区块之后到达。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 区块所在的世界。 |
| `sent` | `bool` | 否 | 是否为发送；否则为离开。 |
| `chunks` | `nbt` | 否 | `chunks`，每个区块两个整数：以区块为单位的 X 和 Z。 |

## game_event

发生了幽匿感测体、监守者和悦灵能听到的事情，例如脚步或放置方块。取消后它们都不会听到，而已发生的事情保持不变。该事件触发非常频繁，请尽量少做处理。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 所在的方块。 |
| `at` | `vec3` | 否 | 确切位置。 |
| `event` | `str` | 否 | 游戏事件，例如 `minecraft:step`。 |
| `radius` | `i32` | 是 | 可被听到的距离，以方块为单位，最大为 128。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## rule_change

命令、玩家或插件即将更改一条游戏规则。取消后规则保持不变。插件所做的更改在该刻结束后触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 更改者所在的世界。规则在所有世界中都会改变，但若该世界由插件创建，`pvp` 和 `spawn_mobs` 只在该世界中改变。 |
| `rule` | `str` | 否 | 规则，例如 `keep_inventory`。 |
| `was` | `i32` | 否 | 当前值。开关类规则为 1 或 0。 |
| `value` | `i32` | 是 | 将变为的值。规则不允许的值会变为最接近的允许值。 |
| `reason` | `str` | 否 | `command`、来自客户端规则界面的 `screen`，或 `plugin`。 |
| `actor` | `nbt` | 否 | 更改它的玩家或实体，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## time_skip

世界的时钟即将跳变，原因是命令、插件或所有人都睡过了夜晚。取消后时钟保持不变。插件所做的更改在该刻结束后触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 玩家睡觉的世界、插件更改的世界，或命令执行者所在的世界。 |
| `clock` | `str` | 否 | 时钟，例如 `minecraft:overworld`。 |
| `reason` | `str` | 否 | `command`、`sleep` 或 `plugin`。 |
| `time` | `i64` | 否 | 时钟当前的刻数。 |
| `amount` | `i64` | 是 | 跳变的刻数，小于 0 时为倒退。 |

## chunk_entities

某个区块的实体进入了世界，或者即将被保存并随区块离开世界。它们可能在 `chunk_load` 之后若干刻才到达；没有实体的区块也会触发该事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `x` | `i32` | 否 | 区块的 X 坐标，以区块为单位。 |
| `z` | `i32` | 否 | 区块的 Z 坐标，以区块为单位。 |
| `loaded` | `bool` | 否 | 是否为进入；否则为离开。 |
| `entities` | [`list:handle:entity`](README.md#handles) | 否 | 其中的实体。 |

## fluid_change

不再有来源的水或熔岩即将降低或干涸。取消后其高度保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该流体。 |
| `was` | `u32` | 否 | 其运行时方块状态 ID。 |
| `state` | `u32` | 是 | 变化后的运行时方块状态 ID。 |
| `cause` | `i32` | 否 | 造成变化的原因，使用 `world_guards_set` 的原因编号。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## world_load

服务器运行期间打开了一个世界。打开它的调用结束后触发，打开它的插件也会收到。如果此时世界已经关闭，此事件和 `world_unload` 都不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 该世界。 |
| `name` | `str` | 否 | 它的 ID。 |
| `plugin` | `str` | 否 | 打开它的插件的 ID。 |

## world_unload

服务器运行期间关闭了一个世界，它已不再存在。关闭它的调用结束后触发，关闭它的插件也会收到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 它原来的句柄。 |
| `name` | `str` | 否 | 它的 ID。 |
| `plugin` | `str` | 否 | 关闭它的插件的 ID。 |

## terrain_wanted

插件用 `made` 打开的世界中有区块在等待该插件。插件用 `terrain_next` 取出它们，并用 `terrain_make` 逐一回应。该事件在两刻之间触发；服务器没有该区块就无法继续时，也会在一刻中途触发。如果插件让区块一直等待，一秒后会再次请求。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `plugin` | `str` | 否 | 区块所等待的插件的 ID。 |

## map_ready

一张地图被创建，或在服务器启动后第一次被读取。在该刻结束时触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `map` | `i32` | 否 | 地图的编号。 |

## map_wanted

某个玩家的物品栏中或附近的物品展示框中有一张由插件绘制的地图。每刻结束时为每一张触发，展示框中的每十刻触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `map` | `i32` | 否 | 地图的编号。 |
| `whole` | `bool` | 否 | 是否从未向该玩家发送过它。 |
| `due` | `bool` | 否 | 是否轮到向该玩家发送地图上的内容，每五次一次。 |

## loot_generate

有人打开箱子、其他容器或运输载具，或有东西查看其内容，它的战利品已从战利品表中抽出，即将放入。取消后它是空的。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该容器，或载具所在的方块。 |
| `at` | `vec3` | 否 | 战利品所对应的位置：容器的中心，或载具所在之处。 |
| `table` | `str` | 否 | 战利品表，例如 `minecraft:chests/simple_dungeon`。 |
| `items` | `list:item` | 是 | 抽出的内容，尚未拆分并分散到各槽位。 |
| `luck` | `f32` | 否 | 抽取时的幸运值。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 若是载具，则为该载具。 可选。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## crafter_craft

合成器即将合成。取消后其中的物品保留。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该合成器。 |
| `recipe` | `str` | 否 | 配方。 |
| `result` | `item` | 是 | 它合成的物品。 |

## block_cook

食物开始在营火上烹饪或已经烤好，或者酿造台开始酿造。取消后，烤好的食物留在营火上，下一刻会再次询问；对刚开始的不起作用。熔炉使用 `furnace_start` 和 `furnace_smelt`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该营火或酿造台。 |
| `what` | `str` | 否 | `campfire_start`，烤好的食物为 `campfire`，或 `brewing_start`。 |
| `item` | `item` | 否 | 食物，或酿造所用的材料。 |
| `result` | `item` | 是 | 烤好的食物会变成什么。 可选。 |
| `recipe` | `str` | 否 | 配方；酿造台时为空。 |
| `slot` | `i32` | 否 | 它在营火或酿造台中的槽位。 |
| `ticks` | `i32` | 是 | 对刚开始的，从现在起需要多少刻。 |
| `total` | `i32` | 是 | 酿造台的箭头把多少刻当作全部时间。 |
| `source` | `str` | 否 | 把食物放上营火的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 放上食物者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## block_destroy

一个方块即将在没有人挖掘的情况下损坏，例如失去依附墙面的火把、被水冲到的植物，或被命令破坏的方块。取消后它保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该方块。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `state` | `u32` | 否 | 它留下的运行时方块状态 ID：空气，或它所在的水。 |
| `effect` | `u32` | 是 | 播放哪个方块的粒子和声音，为运行时方块状态 ID。空气则不播放。 |
| `drops` | `bool` | 是 | 是否掉落物品。 |
| `source` | `str` | 否 | 造成变化的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 造成变化者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## block_ring

音符盒即将演奏，或钟即将敲响，或敲响后的钟显示附近的袭击者。取消后前两者不会发声。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该方块。 |
| `what` | `str` | 否 | `note`、`bell`，或表示袭击者的 `resonate`。 |
| `instrument` | `str` | 是 | 音符盒的乐器，与方块状态中的名称相同，例如 `harp`。 可选。 |
| `note` | `i32` | 是 | 它的音高，0 到 24。 可选。 |
| `side` | [`enum:Face`](types.md#face) | 否 | 钟被敲击的一面。 可选。 |
| `entities` | [`list:handle:entity`](README.md#handles) | 是 | 将会发光的袭击者。只能保留原本就在其中的。 可选。 |
| `source` | `str` | 否 | 敲钟的实体的类型，例如 `minecraft:player`；没有实体时为空。 |
| `actor` | `nbt` | 否 | 敲钟者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## lectern_take

玩家正要从讲台上取走书。取消后书会留在原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 讲台。 |
| `item` | `item` | 否 | 书。 |

## book_edit

玩家在书中写了内容或署了名，服务器即将保存。取消后书会保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `slot` | `i32` | 否 | 书所在的快捷栏槽位，从 0 开始，副手为 40。 |
| `before` | `item` | 否 | 书现在的样子。 |
| `after` | `item` | 是 | 书将变成的样子。 |
| `signing` | `bool` | 否 | 是否署名。署名后会变成成书。 |

## player_game_mode

玩家的游戏模式即将改变。取消后玩家会保持当前模式。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | [`enum:GameMode`](types.md#gamemode) | 否 | 玩家当前的游戏模式。 |
| `to` | [`enum:GameMode`](types.md#gamemode) | 否 | 玩家即将进入的游戏模式。 |
| `cause` | `str` | 否 | 原因：`command`、客户端自带菜单为 `switcher`、服务器为所有人设置的模式为 `default`、极限模式中死亡为 `hardcore`，或 `plugin`。 |
| `message` | `text` | 是 | 取消时告知命令执行者的内容。没有则不告知。 可选。 |

## player_jump

玩家跳了起来，在同一次移动的 `player_move` 之前触发。取消后玩家会被送回原处，朝向也恢复原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | `vec3` | 否 | 玩家之前的位置。 |
| `to` | `vec3` | 否 | 玩家要前往的位置。 |
| `from_yaw` | `f32` | 否 | 变化前的偏航角。 |
| `from_pitch` | `f32` | 否 | 变化前的俯仰角。 |
| `to_yaw` | `f32` | 否 | 变化后的偏航角。 |
| `to_pitch` | `f32` | 否 | 变化后的俯仰角。 |

## elytra_boost

正在滑翔的玩家即将使用烟花火箭加速。取消后玩家保持原状，火箭仍留在手中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 火箭所在的物品堆。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着它的那只手。 |
| `uuid` | `str` | 否 | 火箭作为实体将拥有的 UUID。它尚未出现在世界中。 |
| `entity_id` | `i32` | 否 | 客户端将用来识别它的编号。 |
| `nbt` | `nbt` | 否 | 火箭将保存的内容。 |
| `spends` | `bool` | 是 | 是否从物品堆中消耗这枚火箭。 |

## egg_throw

玩家扔出的蛋击中了某物，无论是否会孵化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 扔出它的玩家。 |
| `uuid` | `str` | 否 | 蛋作为实体的 UUID。 |
| `entity_id` | `i32` | 否 | 客户端曾用来识别它的编号。 |
| `nbt` | `nbt` | 否 | 蛋保存的内容。 |
| `hatches` | `bool` | 是 | 是否会孵化出东西。 |
| `count` | `i32` | 是 | 孵化出的数量，最多 127。 |

## sign_open

玩家即将编辑告示牌，其客户端即将打开编辑界面。取消后不会打开。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 告示牌。 |
| `front` | `bool` | 否 | 书写的是否为正面。 |
| `cause` | `str` | 否 | 原因：刚放置的告示牌为 `place`，点击已有的告示牌为 `use`，由插件打开的为 `plugin`。 |

## deep_sleep

玩家已睡得足够久，可计入跳过夜晚所需的人数。取消后，玩家需起床并重新上床才会计入。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## flower_pot

玩家即将把植物放入花盆或取出。取消后，花盆和玩家手中的物品保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 花盆。 |
| `item` | `item` | 否 | 植物。 |
| `places` | `bool` | 否 | 是否为放入，而不是取出。 |

## move_failed

服务器即将拒绝玩家的移动，并将其送回原处。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `from` | `vec3` | 否 | 玩家之前的位置。 |
| `to` | `vec3` | 否 | 玩家要前往的位置。 |
| `from_yaw` | `f32` | 否 | 变化前的偏航角。 |
| `from_pitch` | `f32` | 否 | 变化前的俯仰角。 |
| `to_yaw` | `f32` | 否 | 变化后的偏航角。 |
| `to_pitch` | `f32` | 否 | 变化后的俯仰角。 |
| `reason` | `str` | 否 | 原因：`too_quickly`、服务器得出的位置与客户端不同时为 `wrongly`，或 `into_block`。 |
| `allowed` | `bool` | 是 | 设为 true 则仍然接受这次移动。 |
| `logged` | `bool` | 是 | 服务器是否记录警告。`into_block` 没有警告。 |

## player_velocity

服务器即将告知玩家的客户端其运动状态，例如在受击、爆炸或被插件推动之后。取消后客户端不会收到通知，会保持原来的运动。服务器会保留该运动，并在每个 tick 以剩余的运动再次触发，直到不再取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `velocity` | `vec3` | 是 | 玩家的运动，单位为每 tick 方块数。 |
| `before` | `vec3` | 否 | 此次受击之前的运动。其他情况省略。 可选。 |

## player_riptide

玩家松开了带有激流附魔的三叉戟，即将被抛出。其客户端已经自行开始，因此取消只会阻止服务器端的动作。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 三叉戟。 |
| `velocity` | `vec3` | 否 | 加到其运动上的量，单位为每 tick 方块数。 |

## advancement_done

玩家已完成一项进度，接下来会获得奖励，然后通知所有人。只给予配方的进度也会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `advancement` | `str` | 否 | 进度 ID。 |
| `message` | `text` | 是 | 通知所有人的内容。不公布该进度时省略。游戏规则 `show_advancement_messages` 关闭时也会提供，但不会通知任何人。 可选。 |

## advancement_criterion

玩家达成了某项进度的一个条件，或该条件被撤销。取消会使其复原，且发生在该条件所完成的进度完成之前。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `advancement` | `str` | 否 | 进度 ID。 |
| `criterion` | `str` | 否 | 条件的名称。 |
| `granted` | `bool` | 否 | 是否为达成。被撤销时为假。 |

## block_harvest

玩家即将采摘甜浆果丛或洞穴藤蔓上的浆果，植物本身会保留。取消后浆果仍留在上面。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 浆果丛或藤蔓的位置。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 所用的手。 |
| `items` | `list:item` | 是 | 采摘下来的物品。 |

## bucket_entity

玩家即将用桶装起鱼、美西螈、蝌蚪或硫磺立方体。取消后生物留在原处，桶也保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `item` | `item` | 否 | 玩家手中的桶。 |
| `result` | `item` | 否 | 装有生物的桶。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 持桶的手。 |

## recipe_discover

玩家即将在配方书中获得一个此前没有的配方。取消后不会加入。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `recipe` | `str` | 否 | 配方 ID。 |
| `notify` | `bool` | 是 | 客户端是否向玩家显示提示。 |

## inventory_slot_change

玩家物品栏某个槽位的内容发生了变化，无论原因为何。服务器在更新玩家客户端时才会发现，因此在此之前变化两次的槽位只触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `slot` | `i32` | 否 | 槽位，编号与物品栏调用相同。 |
| `raw_slot` | `i32` | 否 | 在玩家打开的菜单中的槽位，或在其自身物品栏菜单中的槽位。 |
| `old` | `item` | 否 | 变化前的内容。原本为空时省略。 可选。 |
| `item` | `item` | 否 | 现在的内容。为空时省略。 可选。 |
| `triggers` | `bool` | 是 | 检查物品栏的进度是否得知此变化。 |

## container_closing

玩家打开的菜单即将关闭，槽位中和光标上的物品都还在。处理函数从中取走的物品不会还给玩家。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单给出的内容。 |
| `reason` | `str` | 否 | 关闭的原因，与 `container_close` 相同。 |

## player_op_change

在线玩家的管理员等级变了，无论原因是什么。服务器已忘记此前得到的关于该玩家权限的回答，处理程序用 `player_set_permissions` 给出的内容会用于现在发送给玩家的命令列表，以及玩家是否收到引起变化的命令的通知。如果该命令由插件的调用执行，则在调用结束后送达。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `old_level` | `i32` | 否 | 之前的等级，没有则为 0。 |
| `new_level` | `i32` | 否 | 现在的等级，没有则为 0。 |

## player_arriving

即将向正在加入的玩家发送其第一份命令列表。玩家此时已经在线，但其他人还不知道，`player_join` 在此之后触发。处理程序用 `player_set_permissions` 所作的设置对这份列表有效，该列表只发送一次。热重启保留下来的玩家也会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## entity_act

生物、玩家或其他实体即将做某事，或刚刚开始。`act` 说明是什么，事件指南列出了全部内容以及其他字段的含义。取消则不会发生。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `act` | `str` | 否 | 它在做什么，例如 `fall_in_love` 或 `cast_spell`。 |
| `other` | [`handle:entity`](README.md#handles) | 否 | 涉及的另一个实体，例如喂它的玩家。 可选。 |
| `at` | `vec3` | 否 | 位置，仅在有位置时提供。 可选。 |
| `word` | `str` | 是 | 相关的词，例如村民的新职业。没有时为空。 |
| `amount` | `f64` | 是 | 相关的数值，例如持续多少刻。没有时为 0。 |
| `was` | `f64` | 否 | 数值发生变化时，之前的数值，例如监守者的怒气。 可选。 |
| `data` | `nbt` | 是 | 涉及的物品、交易或文本，采用保存时的格式。 可选。 |

## entity_go

生物即将移动。`act` 说明方式：`find_path`、`jump`，或史莱姆的 `wander`、`swim`、`chase` 或 `turn`。取消会阻止它。生物一直在这样做，因此只在需要时监听。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `act` | `str` | 否 | 它在做什么。 |
| `other` | [`handle:entity`](README.md#handles) | 否 | 路径或史莱姆追赶的目标。 可选。 |
| `at` | `vec3` | 否 | 路径的目的地。 可选。 |
| `amount` | `f64` | 是 | 史莱姆转向的方向，单位为度。其他情况为 0。 |

## player_statistic

玩家的一项统计信息在上一刻增加了。一直在增加的时间和距离不会触发它。取消会撤销。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `kind` | `str` | 否 | 统计信息的种类，例如 `minecraft:mined` 或 `minecraft:custom`。 |
| `value` | `str` | 否 | 统计的对象，例如 `minecraft:stone` 或 `minecraft:jump`。 |
| `was` | `i32` | 否 | 之前的数量。 |
| `now` | `i32` | 否 | 现在的数量。 |

## piglin_barter

猪灵即将抛出以物易物所给的东西。取消后它什么也不给，收到的物品也没了。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 猪灵。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `item` | `item` | 否 | 它收到的物品。 |
| `items` | `list:item` | 是 | 它给出的物品。 |

## merchant_trade

玩家即将在商人的菜单中取走交易所得。按住 Shift 点击时，每交易一次触发一次。取消后，交易和支付的物品保持原样。与 `player_trade` 不同，它也会为插件创建的商人触发，并且处理程序可以更改交易。它先触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `merchant` | [`handle:entity`](README.md#handles) | 否 | 村民或流浪商人。插件创建的商人没有此字段。 可选。 |
| `offer` | `nbt` | 是 | 交易，采用村民保存的格式。修改它会改变支付的物品，不会改变给出的物品。 |
| `gives_xp` | `bool` | 是 | 是否给予经验，包括给商人的经验。 |
| `counts` | `bool` | 是 | 交易是否计为已使用。 |

## player_spawn_set

玩家的重生点即将由床、重生锚、`/spawnpoint` 或其他插件设置。取消后，重生点保持原来的位置。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `why` | `str` | 否 | 由什么设置：`bed`、`anchor`、`command` 或 `plugin`。 |
| `world` | [`handle:world`](README.md#handles) | 是 | 重生点所在的世界。 |
| `to` | `vec3` | 是 | 方块。 |
| `yaw` | `f32` | 是 | 玩家重生时的 yaw。 |
| `pitch` | `f32` | 是 | 玩家重生时的 pitch。 |
| `forced` | `bool` | 是 | 没有床或重生锚时，玩家是否也在此重生。 |
| `tells` | `bool` | 是 | 是否告诉玩家。 |
| `message` | `text` | 是 | 告诉玩家的内容。 |

## vehicle_meet

船或矿车在上一刻撞到了实体或方块，或有实体撞到了它。只要它们相互接触，每刻都会触发。取消后，两者在下一刻不会互相推动，生物也不会坐进矿车。这不会让载具穿过方块。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 船或矿车。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `other` | [`handle:entity`](README.md#handles) | 否 | 另一个实体，也可能是玩家。 可选。 |
| `pos` | `block_pos` | 否 | 方块，仅在撞到方块时提供。 可选。 |
| `motion` | `vec3` | 否 | 撞到方块时的运动。 可选。 |
| `boards` | `bool` | 否 | 另一个实体是否会乘上去。 |

## mob_move

生物或盔甲架在上一刻移动或转向了。取消会把它放回原来的位置。它每刻都会为每个移动的生物触发，因此只在需要时监听。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物或盔甲架。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `from` | `vec3` | 否 | 原来的位置。 |
| `to` | `vec3` | 是 | 现在的位置。 |
| `from_yaw` | `f32` | 否 | 之前的 yaw。 |
| `from_pitch` | `f32` | 否 | 之前的 pitch。 |
| `yaw` | `f32` | 是 | 现在的 yaw。 |
| `pitch` | `f32` | 是 | 现在的 pitch。 |

## vehicle_tick

船或矿车完成了它的刻，不论是否移动。它每刻都会为每一个触发，因此只在需要时监听。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 船或矿车。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |

## entity_track

实体来到玩家能看见的距离内，或离开了玩家的视野。在每刻结束时触发，玩家即将看见的实体也在此时显示。取消前者会对玩家隐藏它，直到玩家离开过它的可见范围。后者不能取消。被这样隐藏的实体以及已从世界中消失的实体也会触发，但玩家自己离开游戏时不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体，也可能是玩家。 |
| `on` | `bool` | 否 | 玩家即将看见它时为 true，不再看见时为 false。 |
| `gone` | `nbt` | 否 | 若该实体已从世界中消失，说明它原本是什么：只含一个 compound 的列表，包含 `entity`、`world` 和保存的数据 `body`。 可选。 |

## equipment_change

生物、盔甲架或玩家手持或穿戴的物品在上一刻发生了变化，或它带着物品进入了世界。物品的磨损也算变化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 所属的实体，也可能是玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `changes` | `nbt` | 否 | 变化的列表。每一项都有 `slot`（例如 `mainhand` 或 `chest`）、原来的物品 `from` 和现在的物品 `to`。槽位原来或现在为空时，缺少对应的物品。 |

## player_input

玩家按下或松开了移动键。`player_state` 给出的仍是之前按下的键。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `input` | `i32` | 否 | 玩家现在按下的键，每个占一位：1 前进，2 后退，4 向左，8 向右，16 跳跃，32 潜行，64 疾跑。 |

## player_use_unknown

玩家点击了服务器上不存在的实体，例如插件只通过数据包发送的实体。虚拟对象会改为触发 `virtual_interact`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `entity_id` | `i32` | 否 | 玩家的客户端用来识别它的编号。 |
| `attack` | `bool` | 否 | 玩家是否攻击了它，而不是使用它。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 使用时的手。攻击时缺少此字段。 可选。 |
| `at` | `vec3` | 否 | 点击的位置，相对于实体。攻击时缺少此字段。 可选。 |

## mob_totem

一个生物即将死亡，除非不死图腾救下它。无论它是否持有图腾都会触发，但图腾本来就救不了的情况除外，例如虚空和 `/kill`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 该生物。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 持有图腾的手。两只手都没有时省略。 可选。 |
| `saves` | `bool` | 是 | 它是否存活，存活会消耗图腾。即使没有图腾，处理程序也可以救下它。 |

## object_damage

没有生命的实体即将受到伤害，例如掉落的物品、经验球、末地水晶、潜影弹或盔甲架。船和矿车触发 `vehicle_damage`，悬挂的东西触发 `hanging_break`，生物和玩家触发 `entity_damage`。对盔甲架不起作用的伤害也会触发它，但 `/kill` 和虚空不会。取消则它不受伤害。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 受到伤害的实体。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 伤害类型。 |
| `attacker` | [`handle:entity`](README.md#handles) | 否 | 造成伤害者。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `attacker` 不同时提供，例如箭。 可选。 |
| `amount` | `f32` | 是 | 伤害。末地水晶和潜影弹无论伤害多少都会消失。对盔甲架来说只看是否为 0，为 0 时它不会发生任何变化。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## slime_pieces

史莱姆、岩浆怪或硫磺立方体分裂出的更小个体已经生成，即将进入世界，在 `slime_split` 之后触发。处理器对它们的更改会随它们一起出现。取消则什么都不留下。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `body` | `nbt` | 否 | 分裂者原来的样子，形式与 `entity_body` 相同，但不含它穿戴的和正在做的一切。它已经不在了。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `pieces` | [`list:handle:entity`](README.md#handles) | 否 | 更小的个体。 |

## item_spill

死亡的玩家即将掉落一个并非由其丢出的物品：玩家被移出世界时光标上或合成格中的物品，或处理器加入 `player_death` 的 `drops` 的物品堆。取消会把它还给玩家。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 是 | 物品堆。 |
| `uuid` | `str` | 否 | 物品实体将拥有的 UUID。它尚未进入世界。 可选。 |
| `entity_id` | `i32` | 否 | 客户端将用来识别它的编号。 可选。 |
| `nbt` | `nbt` | 是 | 该实体将保存的内容，与 `item_drop` 中的相同。 可选。 |
| `spawns` | `bool` | 是 | 设为 false 可让物品堆消失。取消优先于它。 可选。 |

## armor_stand_death

盔甲架即将损坏或被杀死。它仍穿戴着身上的东西。取消则它保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 该盔甲架。 |
| `source` | [`handle:registry_entry`](README.md#handles) | 否 | 伤害类型。 |
| `attacker` | [`handle:entity`](README.md#handles) | 否 | 造成伤害者。 可选。 |
| `direct` | [`handle:entity`](README.md#handles) | 否 | 命中的实体，仅在与 `attacker` 不同时提供，例如箭。 可选。 |
| `drops` | `list:item` | 是 | 掉落的东西：被玩家或箭打坏时先是盔甲架本身，然后是它穿戴的东西。被杀死或被创造模式的玩家打坏时为空。其战利品表的内容另外掉落。 |
| `xp` | `i32` | 是 | 它留下的经验值，处理函数不设置时为 0。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## block_fall

方块即将下落：沙子、沙砾、铁砧、脚手架、钟乳石等。由它产生的下落的方块尚不存在，`entity_coming` 会告知它。取消会让方块保持原样，直到它旁边有东西改变。`entity_change_block` 会告知它落地。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 下落的运行时方块状态 ID。 |
| `left` | `u32` | 否 | 它留下的运行时方块状态 ID，空气或水。 |

## player_respawned

玩家已重生，并已在其目的地。在极限模式的世界中，玩家随后立即进入旁观模式。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |

## player_join_place

正在加入的玩家进入游戏的位置，在那里的区块加载之前触发。玩家此时还不在线，但可以通过句柄获得其名称和 UUID。热重启保留下来的玩家不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 该玩家的连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 是 | 玩家进入的世界。 |
| `at` | `vec3` | 是 | 在该世界中的位置。超出世界范围的位置不会有任何效果。 |
| `yaw` | `f32` | 是 | 玩家将面朝的方向。 |
| `pitch` | `f32` | 是 | 向上或向下的角度。 |
| `first` | `bool` | 否 | 玩家在此是否没有存档数据，因此位置在世界出生点。 |

## login_profile

客户端的身份已经确定（由会话服务器、身份验证提供器、代理确定，离线模式下则由其自身名称确定），其他内容尚未检查。取消后会以给定原因拒绝该客户端。可以更改档案，之后的封禁、白名单、空位、管理员列表、玩家文件和 `player_login` 都以新档案为准。如果处理器失败，或留下任何玩家都不能使用的名称或 UUID，客户端也会被拒绝。需要等待数据库等内容的处理器可设置 `hold`：在插件调用 `connection_go_on` 之前，只有这次登录会等待。之后同一处理器会带着它第一次留下的内容再次收到该事件，其后的处理器随后执行。它可以再次保持。一次登录最多 30 秒，超时后，或保持它的插件被禁用或重新加载时，客户端会被拒绝。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。通过句柄可获得其来时的名称和 UUID。 |
| `address` | `str` | 否 | 客户端的地址；位于代理之后时为代理转发的地址。 |
| `transferred` | `bool` | 否 | 是否通过转移而来。 |
| `name` | `str` | 是 | 名称，1 到 16 个不含空格的可打印 ASCII 字符。只有拥有 `auth` 的插件才能更改。 |
| `uuid` | `str` | 是 | 文本形式的 UUID。只有拥有 `auth` 的插件才能更改。 |
| `properties` | `list:nbt` | 是 | 会话服务器提供的玩家信息，是由含 `name`、`value` 以及（已签名时）`signature` 的复合标签组成的列表。皮肤位于名为 `textures` 的一项中。 |
| `reason` | `text` | 是 | 取消时的拒绝原因。 |
| `hold` | `bool` | 是 | 此插件是否保持该登录。每次调用都从 false 开始。 |
| `left` | `bool` | 否 | 客户端是否在插件保留其登录期间离开。处理器仍会收到该事件直到结束，最长到登录开始后一分钟，它们留下的内容不会产生任何作用。 |

## sign_written

客户端发来了玩家在告示牌编辑界面中写下的内容。此事件在任何检查之前触发，因此那里可能没有告示牌，例如只向客户端显示的告示牌。取消后不再处理这些文字，也不会触发 `sign_change`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 玩家所在的世界。 |
| `pos` | `block_pos` | 否 | 客户端所说的告示牌位置。 |
| `front` | `bool` | 否 | 是否为告示牌的正面。 |
| `lines` | `nbt` | 否 | `lines`，自上而下的四行，每行为一个 NBT 形式的文本组件。 |

## player_entering

玩家的配置阶段已完成，即将加入。如果服务器此时拒绝该玩家（登录之后被封禁，或名额已被占用），事件初始为已取消，并附带服务器给出的原因。取消会以该原因拒绝玩家；撤销取消可让其通过拒绝他们的那项检查，但服务器的其他检查仍然有效。如果有处理函数未能运行，玩家也会被拒绝。热重启保留下来的玩家不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `address` | `str` | 否 | 客户端地址；使用代理时为转发的地址。 |
| `transferred` | `bool` | 否 | 连接是否来自服务器转移。 |
| `reason` | `text` | 是 | 取消时拒绝玩家的原因。 |
| `waived` | `text` | 否 | 如果插件没有在 `player_login` 中让玩家通过那项检查，服务器拒绝他们的原因。 可选。 |

## block_command

命令方块或命令方块矿车即将运行其命令。取消后命令不会运行，成功次数为 0。更改 `command` 需要 `console`，否则返回 `missing_capability`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 |
| `pos` | `block_pos` | 否 | 命令方块。 可选。 |
| `minecart` | [`handle:entity`](README.md#handles) | 否 | 命令方块矿车。 可选。 |
| `name` | `str` | 否 | 它显示的名称：自定义名称，或 `@`。 |
| `command` | `str` | 是 | 写入的原始命令，开头可能有 `/`，也可能没有。 |

## player_lunge

玩家即将用长矛突进，在突刺本身的效果之后触发。取消会让其留在原地，也不会有突进带来的损耗、消耗和声音。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `power` | `i32` | 是 | 突进的强度：长矛上魔咒的等级。推力和消耗随之增大。任何数字都可以：0 不会推动玩家，小于 0 则把玩家向后推。 |

## player_effect_end

玩家不再拥有某个效果。因死亡失去时，在玩家被移出世界时送达，早于光标和合成格中物品的掉落；其他情况在下一次插件屏障处送达。穿戴物品带来的加成不算在内。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 该效果。 |
| `duration` | `i32` | 否 | 剩余的游戏刻，无限为 -1。 |
| `amplifier` | `i32` | 否 | 效果的倍率，一级为 0。 |
| `flags` | `i32` | 否 | 环境效果为 1，粒子为 2，图标为 4，相加而得。 |
| `cause` | `str` | 否 | 消失的原因：`expired`、`death`、`totem`、`consume`、`command`、`plugin` 或 `other`。 |
| `all` | `bool` | 否 | 是否所有效果同时消失，例如喝牛奶。 |

## player_effect_give

服务器即将给玩家一个效果，来自命令、信标、潮涌核心、不死图腾或生物。取消后，玩家的效果保持不变。药水、食物、效果云和药箭改用 `effect_apply`，插件给予的效果只有在其 `entity_act` 带有 `told` 时才触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 该效果。 |
| `duration` | `i32` | 否 | 持续的刻数，无限为 -1。 |
| `amplifier` | `i32` | 否 | 倍率，第一级为 0。 |
| `flags` | `i32` | 否 | 环境效果为 1，粒子为 2，图标为 4，相加而成。 |
| `cause` | `str` | 否 | 效果的来源：`command`、`beacon`、`conduit`、`totem`、`attack`、`arrow`（光灵箭）、`axolotl`、`dolphin`、`illusioner`、`nautilus`、`turtle_helmet`、`warden`、`wither_rose`、`plugin` 或 `other`。 |
| `replaces` | `bool` | 否 | 是否会改变玩家已有的效果。已有的同类效果更强或更久时为 false。 |
| `source` | [`handle:entity`](README.md#handles) | 否 | 效果来自的实体，如果有的话。 可选。 |
| `current_duration` | `i32` | 否 | 已有的同类效果剩余的刻数。 可选。 |
| `current_amplifier` | `i32` | 否 | 已有的同类效果的倍率。 可选。 |
| `current_flags` | `i32` | 否 | 已有的同类效果的标志。 可选。 |

## player_effect_expire

玩家的效果已到时间，即将消失。取消后，它以 0 刻保留且不起作用，此事件会在下一刻再次触发，直到允许其消失。如果它隐藏着同类的更长效果，则由后者接替，不触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 该玩家。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 该效果。 |
| `duration` | `i32` | 否 | 剩余的刻数：为 0；提前结束时会更多，例如伤害吸收耗尽时。 |
| `amplifier` | `i32` | 否 | 倍率，第一级为 0。 |
| `flags` | `i32` | 否 | 环境效果为 1，粒子为 2，图标为 4，相加而成。 |

## block_shear

玩家即将对方块使用剪刀：雕刻南瓜、从蜂巢取下蜜脾，或阻止植物生长。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `item` | `item` | 否 | 剪刀。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着它的手。 |
| `items` | `list:item` | 是 | 掉落的物品。 |

## structure_locate

服务器即将为命令、海豚或末影之眼寻找最近的结构。取消则什么都找不到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `from` | `block_pos` | 否 | 从哪里开始寻找。 |
| `structures` | `list:str` | 是 | 要寻找的结构，为 ID 列表。 |
| `radius` | `i32` | 是 | 向外寻找的距离，以结构放置的单元格计，每格宽度为其 `spacing`。如果不更改，命令会继续寻找更远处。 |
| `found` | `nbt` | 是 | 不经寻找直接采用的答案：`structure`，以及为三个整数的 `pos`。 可选。 |

## difficulty_change

难度已更改。每个世界各触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `difficulty` | `i32` | 否 | 难度：0 和平，1 简单，2 普通，3 困难。 |
| `reason` | `str` | 否 | `command`、管理员自己菜单的 `player`，或 `plugin`。 |
| `actor` | `nbt` | 否 | 更改者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## beacon_change

玩家即将为信标给出的效果付费。取消会让信标和付费物品保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 信标。 |
| `primary` | `str` | 是 | 第一个效果，例如 `minecraft:speed`，没有则为空。 |
| `secondary` | `str` | 是 | 第二个效果，没有则为空。 |
| `consume` | `bool` | 是 | 是否消耗付费物品。 |

## raid_change

袭击即将开始或加剧、派出了一波，或已结束。取消只对第一种情况有效，并且玩家会失去袭击之兆。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `what` | `str` | 否 | `trigger` 表示由玩家的袭击之兆触发，`wave` 表示一波，`finish` 表示已胜利或失败，`stop` 表示已结束并消失。 |
| `raid` | `nbt` | 否 | 该袭击，格式与 `world_look` 的 `raids` 相同。 |
| `reason` | `str` | 否 | 结束的原因：`peace`、`timeout`、`finished`、`unspawnable`、`not_in_village`，或因游戏规则的 `rule`。其他情况为空。 |
| `actor` | `nbt` | 否 | 带有该预兆的玩家，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `raiders` | [`list:handle:entity`](README.md#handles) | 否 | 这一波的袭击者。 可选。 |
| `leader` | [`handle:entity`](README.md#handles) | 否 | 其中举着旗帜的那一个。 可选。 |
| `winners` | `nbt` | 否 | 获胜的玩家，为 UUID 列表，每个为四个整数。失败的袭击为空。 可选。 |

## border_change

命令或插件即将更改世界的边界，或边界已完成扩大或缩小。取消前两种会让它保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `what` | `str` | 否 | `size`、`center`，或完成时的 `finish`。 |
| `was` | `f64` | 否 | 当前的宽度，或移动之前的宽度。 |
| `size` | `f64` | 是 | 将变成的宽度，限制在 1 到 59999968 之间。 |
| `ticks` | `i64` | 是 | 用多少刻完成，立即完成则为 0。 |
| `from` | `vec3` | 否 | 当前的中心，`y` 为 0。 |
| `to` | `vec3` | 是 | 将变成的中心。 |

## beacon_effect

信标即将给予玩家一个效果，每四秒一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 信标。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `effect` | `nbt` | 是 | 效果，格式与实体的保存数据相同：`id`、`amplifier`、`duration`、`ambient`、`show_particles` 和 `show_icon`。 |
| `primary` | `bool` | 否 | 是否为信标的第一个效果，而非第二个。 |

## anvil_damage

铁砧即将因玩家的操作而磨损。取消会让它保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 铁砧。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `state` | `u32` | 是 | 将变成的运行时方块状态 ID。损坏时为空气。 |

## target_hit

投掷或射出的物体击中了标靶，标靶即将发出信号。取消则不发出信号。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 标靶。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 击中它的物体。 |
| `side` | [`enum:Face`](types.md#face) | 否 | 被击中的面。 |
| `signal` | `i32` | 是 | 信号强度，0 到 15。 |

## vault_change

宝库即将改变状态或展示另一个物品。取消会让它保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 宝库。 |
| `what` | `str` | 否 | `state` 或 `display`。 |
| `was` | `str` | 否 | 当前状态，例如 `inactive`。 |
| `state` | `str` | 否 | 将变成的状态。 |
| `item` | `item` | 是 | 即将展示的物品。 可选。 |
| `actor` | `nbt` | 否 | 放入钥匙的玩家，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## block_loot

宝库或试炼刷怪笼给出的战利品已抽取，即将出现。取消则什么都不会出现。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `table` | `str` | 否 | 战利品表，例如 `minecraft:chests/trial_chambers/reward`。 |
| `items` | `list:item` | 是 | 抽取的结果。 |
| `actor` | `nbt` | 否 | 打开宝库的玩家，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## block_hears

游戏事件到达了幽匿感测体、幽匿尖啸体、监守者或悦灵，且它们没有在处理其他事件。在检查中间是否有墙之前触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 感测体或尖啸体，或监守者、悦灵眼睛所在的方块。 |
| `event` | `str` | 否 | 游戏事件，例如 `minecraft:step`。 |
| `hears` | `bool` | 是 | 是否听到。 |
| `actor` | `nbt` | 否 | 引发者，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |

## lock_check

玩家即将打开可以上锁的方块，例如箱子、熔炉或信标。在检查锁和玩家手持物品之前触发，大箱子的每一半各触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 容器。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 是 | 有锁时，作为钥匙尝试的物品。 可选。 |
| `result` | `i32` | 是 | 是否打开：0 由锁和钥匙决定，1 无论如何都打开，2 完全不打开。 |
| `message` | `text` | 是 | 未打开时玩家收到的文本，可以没有。 可选。 |
| `sound` | `str` | 是 | 此时玩家听到的声音，没有则为空。 |

## egg_form

第一条末影龙死亡时，龙蛋即将出现。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 位置。 |
| `was` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `state` | `u32` | 是 | 将变成的运行时方块状态 ID。 |

## block_break_block

流入的水或活塞破坏了一个方块，它的掉落物即将出现。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 被破坏的方块。 |
| `state` | `u32` | 否 | 它的运行时方块状态 ID。 |
| `from` | `block_pos` | 否 | 破坏它的水或活塞。 |
| `items` | `list:item` | 是 | 它的掉落物。 |

## block_act

方块自行做了其他事件都不会告知的事。只有 `bloom` 可以取消。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该方块；对于 `bloom`，则是能量开始的位置。 |
| `what` | `str` | 否 | 信标开始和停止工作时为 `beacon_on` 和 `beacon_off`，发射器或投掷器为空时为 `dispense_fail`，幽匿催发体吸收能量时为 `bloom`。 |
| `effect` | `bool` | 是 | 是否能听到 `dispense_fail` 的咔嗒声。 可选。 |
| `from` | `block_pos` | 否 | `bloom` 的催发体。 可选。 |
| `charge` | `i32` | 是 | `bloom` 的能量，最多 1000。 可选。 |

## block_can_build

玩家正尝试放置方块，服务器已判断能否放下。它在 `block_place` 之前触发，放不下时也会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 放置的位置。 |
| `state` | `u32` | 否 | 运行时的方块状态 ID。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | 拿着方块的那只手。 |
| `allowed` | `bool` | 是 | 能否放在那里。 |

## block_crack

正在挖掘的方块或僵尸正在破坏的门上的裂纹发生变化。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该方块。 |
| `stage` | `i32` | 否 | 进度，从 0 到 10；裂纹消失时为 -1。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 正在挖掘的玩家。 可选。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 正在破坏它的生物。 可选。 |

## spawn_change

世界的出生点发生了移动，或者插件将其设置在了原来的位置。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 出生点现在所在的世界。 |
| `was_world` | [`handle:world`](README.md#handles) | 否 | 出生点之前所在的世界。 |
| `was` | `block_pos` | 否 | 之前的位置。 |
| `was_yaw` | `f32` | 否 | 之前的朝向。 |
| `was_pitch` | `f32` | 否 | 之前向上或向下的角度。 |

## brew_mix

针对 `brew_mix_add` 以 `calcite:asks` 接收的混合方式，询问酿造台中的一个物品堆叠。对于该酿造台中的同类堆叠，回答在一秒内有效。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 该酿造台。 |
| `mix` | `str` | 否 | 混合方式的 ID。不要处理其他插件的混合方式。 |
| `ingredient` | `bool` | 否 | 是否位于原料槽位，而不是瓶子槽位。 |
| `item` | `item` | 否 | 该物品堆叠。对于没有瓶子的位置则省略；若混合方式接受，酿造完成时也会填满该位置。 可选。 |
| `takes` | `bool` | 是 | 该混合方式是否接受它。初始为 false。 |

## custom_click

处于游戏阶段的客户端点击了文本或对话框按钮，其点击类型为 `custom`。ID 和数据都由客户端自行发送，因此都不能证明玩家看到了什么。虚拟对话框中的点击不会通知；客户端在玩家加入之前的配置阶段发送的点击也不会通知。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `id` | `str` | 否 | 点击的 ID。 |
| `payload` | `nbt` | 否 | 点击携带的数据，可以是任意类型的标签。对话框的输入以复合标签的形式传来。 可选。 |

## whitelist_toggled

白名单即将被开启或关闭，可能通过 `/whitelist`、管理服务器或插件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `on` | `bool` | 否 | 之后是否开启。 |

## whitelist_change

玩家即将被加入或移出白名单，可能通过 `/whitelist`、管理服务器或插件。取消则白名单保持不变。重新读取文件和清空整个列表时不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `name` | `str` | 否 | 其名称，未知时为空。 |
| `uuid` | `str` | 否 | 其 UUID，小写并带连字符。 |
| `add` | `bool` | 否 | 加入时为 true，移出时为 false。 |

## query

某程序通过 GameSpy4 查询（用 `enable-query` 开启）请求服务器状态。修改字段会改变应答。每刻最多触发 16 次，超出的请求得到服务器自己的应答。完整状态与 Minecraft 一样保留 5 秒，期间直接重发而不再询问。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `address` | `str` | 否 | 请求来自的地址。 |
| `full` | `bool` | 否 | 是否请求完整状态。基本状态不含 `game_version`、`server_version`、`players` 和 `plugins`。 |
| `motd` | `str` | 是 | 每日消息。 |
| `game_version` | `str` | 是 | Minecraft 的版本。 |
| `map` | `str` | 是 | 世界的名称。 |
| `online` | `i32` | 是 | 玩家数量。 |
| `max_players` | `i32` | 是 | 最多可容纳的玩家数。 |
| `port` | `i32` | 是 | 服务器的端口。 |
| `host` | `str` | 是 | 服务器的地址。 |
| `server_version` | `str` | 是 | 服务端软件及其版本。`query-plugins` 关闭或没有插件时为空。 |
| `players` | `list:str` | 是 | 玩家的名称。 |
| `plugins` | `list:str` | 是 | 插件，每个为名称、一个空格和版本。 |

## connection_configured

客户端已完成配置，只剩接下来准备的玩家在世界中的位置。设置了 `hold` 的插件会让客户端停在这里，直到它调用 `connection_go_on`。如果有多个插件保持连接，则全部放行后才继续。被禁用或重新加载的插件会放行它保持的所有连接。服务器仍会发送保活包，并断开不应答的客户端。被保持的客户端不算在线，也不计入 `max-players`；该限制在登录时检查，并在玩家加入时再次检查。如果客户端被保持 5 分钟，日志会提示一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 处于配置阶段的连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 正在登录的玩家。尚未在线。 |
| `hold` | `bool` | 是 | 此插件是否保持连接。每个插件最初得到的都是 false。 |

## configuration_click

处于配置阶段的客户端点击了对话框按钮，其点击类型为 `custom`。在游戏阶段则为 `custom_click`。ID 和数据都由客户端自行发送，因此都不能证明玩家看到了什么。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 处于配置阶段的连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 正在登录的玩家。尚未在线。 |
| `id` | `str` | 否 | 点击的 ID。 |
| `payload` | `nbt` | 否 | 点击携带的数据，可以是任意类型的标签。对话框的输入以复合标签的形式传来。 可选。 |

## cookie_answer

客户端应答了此插件用 `connection_act` 请求的 cookie。其他插件不会收到。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 处于配置阶段或游戏阶段的连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 该连接的玩家。在配置阶段尚未在线。 |
| `key` | `str` | 否 | cookie 的键。 |
| `value` | `nbt` | 否 | cookie 的内容，一个字节数组。客户端没有该 cookie 时缺失。 可选。 |

## code_of_conduct

处于配置阶段的客户端即将收到行为准则，玩家必须接受才能加入。服务器没有行为准则时也会触发，以便处理函数提供一份。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 否 | 处于配置阶段的连接。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 正在登录的玩家。尚未在线。 |
| `text` | `str` | 是 | 文本，服务器有客户端语言的版本时使用该版本。服务器没有时缺失。空文本表示不作要求，超过 32767 个字符的不会改变任何内容。 可选。 |

## player_loaded

玩家的客户端表示已加载玩家周围的世界，或者在玩家加入或重生后的 60 刻内没有表示。在此之前，服务器不理会玩家的移动和操作。玩家前往另一个世界、客户端加载完该世界时也会触发，但服务器不会为此等待。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `timeout` | `bool` | 否 | 是否过了 60 刻而客户端仍未表示。 |

## bundle_select

玩家在打开的菜单或物品栏中，切换到了收纳袋里的另一个物品。该物品会最先取出。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `slot` | `i32` | 否 | 收纳袋在菜单中的槽位。 |
| `item` | `item` | 否 | 收纳袋。 |
| `from` | `i32` | 否 | 之前选中的物品的位置，从 0 开始，没有则为 -1。 |
| `to` | `i32` | 否 | 现在选中的物品的位置，格式相同。 |

## trade_result

由于支付物品或所选交易发生变化，重新计算了商人针对菜单中支付物品所给出的东西。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 正在交易的玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `index` | `i32` | 否 | 支付物品所能购买的交易的位置，从 0 开始，没有则为 -1。 |
| `result` | `item` | 否 | 所给出的物品。支付物品买不到东西时省略。 可选。 |

## hopper_transfer

漏斗或漏斗矿车即将在一个容器中寻找要移动的物品。它在 `item_move` 之前触发，对容器的所有槽位只触发一次。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 漏斗，或矿车所在的方块。 |
| `from` | `nbt` | 否 | 所搜索的容器，格式与 `item_move` 相同。 |
| `to` | `nbt` | 否 | 物品将进入的容器，格式相同。 |
| `pushes` | `bool` | 否 | 是否由第一个容器来移动，而不是第二个。 |
| `blocked` | `list:i32` | 是 | 第一个容器中不允许取出物品的槽位。初始为空。 |

## hopper_search

漏斗或漏斗矿车正在寻找可以取出或放入的容器。每次尝试都会触发，因此请尽量少做处理。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 漏斗，或矿车所在的方块。 |
| `pushes` | `bool` | 否 | 是否在寻找可放入的容器，而不是可取出的容器。 |
| `search` | `block_pos` | 否 | 所寻找的位置。 |
| `found` | `nbt` | 是 | 那里的容器，格式与 `item_move` 相同，没有则为空的复合标签。在此填入本世界的一个方块，则改用该方块。 |

## item_cooldown

玩家的某类物品即将进入冷却。取消后它们仍可使用。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `group` | `str` | 否 | 进入冷却的物品组：物品所指定的 ID，或物品自身的 ID。 |
| `item` | `str` | 否 | 所使用的物品。仅指定物品组时省略。 可选。 |
| `ticks` | `i32` | 是 | 持续多少刻。 |

## loom_select

玩家正在织布机中选择图案。取消后保留之前所选的图案。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `pattern` | `str` | 是 | 图案的 ID。在此填入另一个图案，则改用它。 |

## stonecutter_select

玩家正在切石机中选择配方。取消后保留之前所选的配方。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `recipe` | `str` | 是 | 配方的 ID。在此填入适用于同一原料的另一个配方，则改选它。 |

## lectern_page

玩家正在翻动讲台上一本书的书页。取消后页码不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 讲台。 |
| `item` | `item` | 否 | 书。 |
| `from` | `i32` | 否 | 当前打开的页，从 0 开始。 |
| `to` | `i32` | 是 | 将要打开的页。 |
| `jump` | `bool` | 否 | 玩家是否直接选择了页码，而不是翻到下一页或上一页。 |

## lectern_insert

玩家正要把一本书放到讲台上。取消后书留在手中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 讲台。 |
| `item` | `item` | 是 | 书。在此填入另一本，则改为放上那一本。 |

## map_fill

玩家使用了空地图，并为其生成了一张新地图。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 使用前的空地图。 |
| `map` | `item` | 是 | 新地图。在此填入另一个物品，则改为给予玩家该物品。 |

## item_pick

玩家正用鼠标中键选取一个方块或实体，以取得其物品。取消后物品栏保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 可选。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 可选。 |
| `item` | `item` | 否 | 所选取的物品。 |
| `data` | `bool` | 否 | 玩家是否同时要求取得方块所保存的内容。 |
| `to` | `i32` | 是 | 所放入的快捷栏槽位，从 0 到 8。 |
| `from` | `i32` | 是 | 物品所在的物品栏槽位，玩家没有该物品时为 -1。 |

## equipment_swap

玩家正通过使用手中的物品来穿戴它。取消后物品留在手中。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `item` | `item` | 否 | 手中的物品。 |
| `slot` | `str` | 否 | 穿戴的位置：`head`、`chest`、`legs`、`feet`、`body`、`saddle` 或 `offhand`。 |
| `worn` | `item` | 否 | 该位置当前穿戴的物品。 可选。 |

## recipe_place

玩家点击了配方书中的一个配方，这会把原料放入网格。取消后网格保持不变。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `info` | `nbt` | 否 | `menu_info` 对该菜单的描述。 |
| `recipe` | `str` | 是 | 配方的 ID。在此填入另一个配方，则改用它。 |
| `all` | `bool` | 是 | 是否放入尽可能多的原料，而不是每种再放一个。 |

## recipe_book_settings

玩家打开或关闭了配方书，或更改了是否只显示可合成的配方。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `book` | `str` | 否 | 哪一本：`crafting`、`furnace`、`blast_furnace` 或 `smoker`。 |
| `open` | `bool` | 否 | 是否打开。 |
| `filtering` | `bool` | 否 | 是否只显示可合成的配方。 |

## compost

一个来自玩家或漏斗的物品即将进入堆肥桶。取消后物品和堆肥桶都保持不变。来自漏斗的物品无法取消，因为它那时已经离开漏斗。农民放入的物品不会通知。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 堆肥桶。 |
| `item` | `item` | 否 | 物品。 |
| `player` | [`handle:player`](README.md#handles) | 否 | 放入物品的玩家。 可选。 |
| `levels` | `i32` | 是 | 会增加多少层。为 0 时物品消失，堆肥桶保持不变。 |

## dispenser_shear

发射器即将对面前的生物使用剪刀。取消会让生物和剪刀保持原样。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 发射器。 |
| `item` | `item` | 否 | 剪刀。 |
| `items` | `list:item` | 是 | 剪下来的物品。 |

## entity_coming

实体即将进入它的世界。取消会将它挡在外面，移除它也一样。处理函数可以像对其他实体一样，通过句柄读取和更改它；在所有处理函数运行完之前，谁也看不到它。随区块或玩家保存或生成的实体、来自其他维度的实体，以及插件在自己的调用途中生成的实体，都不会触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。 |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | 否 | 实体生成的原因。 |
| `why` | `str` | 否 | 生成的原因，比 `reason` 更详细：例如 `natural`、`spawner`、`trial_spawner`、`spawner_egg`、`breeding`、`raid`、`slime_split`、`reinforcements`、`build_wither`、`lightning`、`command`，插件生成的为 `custom`，都不是时为 `default`。以后可能增加。 可选。 |
| `kind` | `str` | 否 | 它的类型，例如 `minecraft:zombie`。 可选。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它所在的世界。 可选。 |
| `at` | `vec3` | 否 | 它出现的位置。 可选。 |
| `placer` | [`handle:player`](README.md#handles) | 否 | 放置它的玩家，适用于由物品放置的实体：画、物品展示框、拴绳结、船、矿车、盔甲架、末地水晶或坐垫。 可选。 |
| `on` | `block_pos` | 否 | `placer` 放置时所对的方块。 可选。 |
| `face` | [`enum:Face`](types.md#face) | 否 | 该方块的面。 可选。 |
| `hand` | [`enum:Hand`](types.md#hand) | 否 | `placer` 使用的手。 可选。 |
| `stack` | `item` | 否 | `placer` 手持的物品。 可选。 |
| `made_of` | [`handle:entity`](README.md#handles) | 否 | 转变为它的原实体。`why` 说明转变方式：`infection`、`cured`、`drowned`、`frozen`、`piglin_zombified`、`lightning`、`metamorphosis` 或 `sheared`。原实体此时仍在，取消后会留下来。 可选。 |
| `old_goes` | `bool` | 是 | 取消后 `made_of` 是否仍会消失，即两者都不再存在。初始为 false，仅在有 `made_of` 时出现。 可选。 |
| `dropper` | [`handle:entity`](README.md#handles) | 否 | 如果是物品，则为掉落它的实体。 可选。 |
| `bolt` | [`handle:entity`](README.md#handles) | 否 | 使 `made_of` 转变为它的闪电。 可选。 |
| `spawner` | `block_pos` | 否 | 如果来自方块，则为生成它的刷怪笼或试炼刷怪笼。 可选。 |
| `thrower` | [`handle:player`](README.md#handles) | 否 | 投掷它的玩家，适用于由物品投出的实体：雪球、鸡蛋、末影珍珠、药水、附魔之瓶、风弹、三叉戟或烟花火箭。此时 `hand` 和 `stack` 是该玩家的。 可选。 |
| `spends` | `bool` | 是 | 投掷是否消耗一个 `stack`。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## entity_left

实体离开了世界：被杀死、被丢弃、自然消失、被卸载或去了另一个世界。在刻结束时触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 实体。它已经不在了，只有 `body` 说明它原来是什么。 |
| `reason` | `str` | 否 | 原版的移除原因：`killed`、`discarded`、`unloaded_to_chunk` 或 `changed_dimension`。 |
| `why` | `str` | 否 | 离开的原因，比 `reason` 更详细：`death`、`despawn`、`drop`、`explode`、`hit`、`merge`、`out_of_world`、`pickup`、`plugin`、`transformation`、`unload`、`world` 或 `discard`。 可选。 |
| `body` | `nbt` | 否 | 它原来是什么：带有 `id` 和 `UUID` 的保存数据。 可选。 |
| `world` | [`handle:world`](README.md#handles) | 否 | 它原来所在的世界。 可选。 |
| `at` | `vec3` | 否 | 它原来的位置。 可选。 |

## mob_target

生物即将选定目标，或放弃现有目标。取消会让它保持原样，处理函数也可以给它换一个目标。猪灵、村民等依靠记忆行动的生物不会触发。生物跟随玩家手中的食物之前也会触发，每次寻找时一次，即每两刻一次，依靠记忆行动的生物则每二十刻一次；经验球飞向玩家之前以及失去玩家时也会触发。取消时，已在跟随的生物中依靠记忆行动的会继续，其他的会停下。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 生物或经验球。 |
| `target` | [`handle:entity`](README.md#handles) | 是 | 新目标；没有目标时省略。 可选。 |
| `was` | [`handle:entity`](README.md#handles) | 否 | 现有目标；没有时省略。 可选。 |
| `why` | `str` | 否 | 原因：`closest_player`、`closest_entity`、`target_attacked_entity`、`target_attacked_nearby_entity`、`target_attacked_owner`、`owner_attacked_target`、`defend_village`、`collision`、`reinforcement_target` 或 `tempt`（食物）；放弃目标时为 `forgot_target` 或 `target_died`。 可选。 |

## explosion_blocks

爆炸已经伤害并推开了波及的实体，即将破坏方块。取消会保留方块，爆炸也不会被看到或听到。若要阻止整个爆炸，请取消 `explosion`，它在任何实体受伤之前触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `center` | `vec3` | 否 | 中心位置。 |
| `power` | `f32` | 否 | 威力。 |
| `blocks` | `list:block_pos` | 是 | 它破坏的方块，不含空气。处理函数可以移除一些，也可以加入其他方块。 |
| `effect` | `str` | 否 | 对方块的作用：`destroy`、`destroy_with_decay`（部分掉落物会损失），或 `trigger`（例如风弹打开门）。 |
| `yield` | `f32` | 是 | 方块掉落物保留的比例，0 为全部损失，1 为全部保留。`destroy_with_decay` 时为 1 除以威力。须为不小于 0 的有限值。 |
| `source` | `str` | 否 | 爆炸实体的类型；没有实体时为空。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 爆炸的实体，前提是它还在世界中。 可选。 |
| `uuid` | `str` | 否 | 爆炸实体的 UUID，无论它是否还在，只要服务器知道。 可选。 |
| `actor` | `nbt` | 否 | 引发爆炸者。服务器知道时，为一个复合标签，其中 `uuid` 为四个整数。 可选。 |
| `gone` | `nbt` | 否 | 事件提到的、已经不在的东西，例如击中目标的雪球或已爆炸的 TNT。由 compound 组成的列表：句柄 `entity` 和 `world`，以及 `body`，即带有 `id` 和 `UUID` 的保存数据。 可选。 |

## log_lines

服务器写入了日志：包括服务器自己的行，例如谁加入了游戏、聊天内容和警告，以及插件的行。需要 `server_log` 能力。服务器主循环每运行完一轮，就一次性送达这一轮写入的所有行，因此会比行中所说的事情稍晚一点。因本事件而产生的行，例如处理函数写入的行，不会再次送达。没有插件监听时，不产生任何开销。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | 否 | 日志行，从旧到新。每行是一个 compound，包含 `level`（`LogLevel` 的数值）、`text`、`thread`（线程名）和 `time`（自 1970 年起的毫秒数）。插件的行还有 `plugin`（插件的 ID）和 `name`（日志中正文前方括号里的内容）。插件也会收到自己的行。玩家执行的每条命令也是一行，例如 `Alex issued server command: /home`，但日志本身没有这一行。超过 32,000 字节的正文会被截断。 |

## redstone_switch

红石即将切换一个方块，或给它另一个信号强度。红石粉则使用 `redstone_change`。拉杆、按钮、压力板、绊线钩、中继器、比较器、侦测器、红石灯、红石火把、铁轨、命令方块、标靶、阳光探测器、钟、门、活板门、栅栏门、音符盒、铜灯、架子、龙首、陷阱箱、避雷针、讲台和幽匿感测体会触发此事件。发射器、投掷器、漏斗、活塞、合成器和唱片机不会触发。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | 否 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | 否 | 世界。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `old_power` | `i32` | 否 | 它现在的信号强度。对于只有开和关的方块为 0 或 15。 |
| `new_power` | `i32` | 是 | 它将得到的信号强度，0 到 15。压力板、标靶、阳光探测器和幽匿感测体采用在这里设置的值。其他方块在此值不再是原定的信号强度时保持不变。陷阱箱无论设置什么，都给出打开它的人数。 |

## block_uncover

玩家的刷子即将刷出可疑的沙子或可疑的沙砾中的物品，之后方块变成普通的沙子或沙砾。里面没有物品的方块不会触发。取消后物品不会掉落，并且会丢失。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 否 | 玩家。 |
| `pos` | `block_pos` | 否 | 方块。 |
| `state` | `u32` | 否 | 当前的运行时方块状态 ID。 |
| `item` | `item` | 是 | 掉落的物品。为空物品堆时什么也不掉落。 |
| `item_data` | `nbt` | 是 | 插件赋予掉落的物品实体的数据。它会在物品生成时合并进去，与 `item_drop` 的 `nbt` 相同，物品也会使用其中的 `UUID`。在插件设置之前不存在。 可选。 |

## mob_pickup

生物即将捡起一个物品实体。此时生物仍保持原有的物品，物品也完整地留在地上。取消后物品留在原处，只要仍在范围内，生物会在下一刻再次尝试，每次都会触发此事件。游戏规则 `mob_griefing` 关闭时不会触发，因为生物此时不捡任何东西。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | 否 | 该生物。 |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 物品实体。 |
| `item` | `item` | 否 | 其物品堆。 |
| `remaining` | `i32` | 否 | 其中留在地上的数量。 |
| `takes` | `bool` | 是 | 生物是否会自行捡起。对于它会留下的东西为 false，例如比自己的更差的剑，或熊猫不吃的东西。这些情况下事件同样每刻触发，设为 true 后生物会捡起该物品。 |

## mob_effect_end

生物或盔甲架的效果即将消失：效果已到时间、被命令移除，或随死亡消失。取消后，效果会保留。已到时间的效果以 0 刻保留且不起作用，此事件会在下一刻再次触发，直到允许其消失。因死亡失去时，此事件在尸体被移出世界时送达，取消不起作用。如果它隐藏着同类的更长效果，则由后者接替，不触发此事件。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 该生物或盔甲架。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 该效果。 |
| `duration` | `i32` | 否 | 剩余的刻数，已到时间时为 0，无限为 -1。 |
| `amplifier` | `i32` | 否 | 倍率，第一级为 0。 |
| `flags` | `i32` | 否 | 环境效果为 1，粒子为 2，图标为 4，相加而成。 |
| `cause` | `str` | 否 | 消失的原因：`expired`、`command` 或 `death`。 |
| `all` | `bool` | 否 | 是否所有效果同时消失，例如死亡时。 |
| `gone` | `nbt` | 否 | 如果死亡已将它移出世界，则为它原来的样子：只含一个 compound 的列表，带有 `entity`、`world` 和保存数据 `body`。 可选。 |

## mob_effect_give

命令即将给生物或盔甲架一个效果。取消后，其效果保持不变。药水、效果云和药箭改用 `effect_apply`。

| ID | 引入版本 | 作用域 | 可取消 | 特性 |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | 是 | `core` |

| 字段 | 类型 | 可更改 | 说明 |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | 否 | 该生物或盔甲架。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 否 | 该效果。 |
| `duration` | `i32` | 否 | 持续的刻数，无限为 -1。 |
| `amplifier` | `i32` | 否 | 倍率，第一级为 0。 |
| `flags` | `i32` | 否 | 环境效果为 1，粒子为 2，图标为 4，相加而成。 |
| `cause` | `str` | 否 | 效果的来源。目前始终为 `command`。 |
| `replaces` | `bool` | 否 | 是否会改变该实体已有的效果。已有的同类效果更强或更久时为 false。 |
| `current_duration` | `i32` | 否 | 已有的同类效果剩余的刻数。 可选。 |
| `current_amplifier` | `i32` | 否 | 已有的同类效果的倍率。 可选。 |
| `current_flags` | `i32` | 否 | 已有的同类效果的标志。 可选。 |
