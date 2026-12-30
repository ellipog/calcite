---
title: 玩家
description: 查找玩家，读取名称和位置，并向玩家发送消息、传送、治疗玩家或更改其状态。
---

# 玩家

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

通过句柄操作玩家：名称、位置、消息、传送、游戏模式和连接。

## player_by_uuid

按 UUID 查找服务器曾见过的玩家，无论是否在线。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID 值。 |

结果： [`handle:player`](README.md#handles). 玩家。

## player_by_name

按名称查找服务器曾见过的玩家，不区分大小写。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 名称。 |

结果： [`handle:player`](README.md#handles). 玩家。

## player_name

玩家的名称。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： `str`. 名称。

## player_uuid

玩家的 UUID。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： [`layout:Uuid`](types.md#uuid). UUID 值。

## player_online

玩家在本刻开始时是否在线。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

是则返回 1，否则返回 0。

## player_send

向玩家发送系统消息，或在快捷栏上方显示一行文字。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `text` | `bytes` | 采用 NBT 文本组件的消息。 |
| `overlay` | `bool` | 是否在快捷栏上方显示，而不是发到聊天栏。 |

成功时返回 0。

## player_location

玩家的位置及朝向。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

结果： [`layout:Location`](types.md#location). 位置与朝向。

## player_teleport

请求传送玩家。在区域内立即传送；跨区域时，目标区块加载后在屏障处移交玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `to` | [`layout:Location`](types.md#location) | 目的地。 |

成功时返回 0。

## player_game_mode

玩家的游戏模式。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

结果： [`enum:GameMode`](types.md#gamemode). 游戏模式。

## player_set_game_mode

像 `/gamemode` 一样更改玩家的游戏模式。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `mode` | [`enum:GameMode`](types.md#gamemode) | 新的游戏模式。 |

成功时返回 0。

## player_kick

像 `/kick` 一样，附带原因断开玩家。断开操作会排队：发出调用的处理器或回调返回后，`player_kick` 会像 `/kick` 一样触发，取消则会让玩家留在这里。调用方可以在自己的 `player_kick` 处理器中看到结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `reason` | `bytes` | 采用 NBT 文本组件的原因。 |

成功时返回 0。

## player_locale

玩家客户端设置的语言。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： `str`. 区域语言设置，例如 `en_us`。

## player_inventory

玩家自己的物品栏，共 41 个槽位：0 至 8 为快捷栏，9 至 35 为其余物品栏，36 至 39 依次为脚、腿、胸和头，40 为副手。更改在调用返回时生效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

结果： [`handle:inventory`](README.md#handles). 物品栏，仅在本次调用中有效。

## player_connection

玩家的连接，用于自定义负载和原始数据包。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |

结果： [`handle:connection`](README.md#handles). 连接。

## player_transfer

像 `/transfer` 一样将玩家转移到另一台服务器。转移请求先入队；发起调用的处理程序或回调返回后，像 `/transfer` 一样触发 `player_transfer`，取消该事件就会丢弃请求。调用方在自己的 `player_transfer` 处理程序中获知结果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `server` | `str` | 服务器主机名或地址。 |
| `port` | `u32` | 服务器端口。 |

成功时返回 0。

## team_create

若持久化的记分板队伍不存在，将创建操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | 队伍名称，由 1 至 16 个 ASCII 字母、数字、点、下划线或连字符组成。 |

成功时返回 0。

## team_remove

若真实队伍存在，将删除该队伍及其成员关系的操作加入队列。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | 队伍名称。 |

成功时返回 0。

## team_format

将真实队伍的格式变更加入队列。忽略不存在的队伍，其他队伍选项不变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `team` | `str` | 队伍名称。 |
| `color` | `i32` | 原版颜色编号 0 至 15，或用 -1 重置。 |
| `prefix` | `str` | 附在每位成员姓名之前的标记文本，最多 256 字节。 |
| `suffix` | `str` | 附在每位成员姓名之后的标记文本，最多 256 字节。 |

成功时返回 0。

## player_set_team

将真实队伍的成员变更加入队列，替换玩家原来的队伍。忽略不存在的队伍。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `team` | `str` | 队伍名称，留空表示退出队伍。 |

成功时返回 0。

## player_set_prefix

将会话前缀加入队列，显示在聊天发送者姓名、Tab 列表以及独立的头顶标签上。不更改队伍或已签名内容。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `prefix` | `str` | 最多 256 字节的标记文本；留空可清除本插件的前缀。 |

成功时返回 0。

## player_set_op_level

将仅在会话中有效的管理员级别加入队列，直到清除、断开连接或卸载为止。不写入 ops.json。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `level` | `i32` | 生效的管理员级别，0 至 4。 |

成功时返回 0。

## player_clear_op_level

将撤销本插件的覆盖设为待处理，以恢复当前持久化的管理员级别。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |

成功时返回 0。

## player_entity

返回本区域玩家的实体，供 `entity_snapshot` 使用。重生、切换世界或断开连接会使句柄失效。其他实体调用也接受该句柄，但 `entity_remove`、`entity_nbt_merge` 和 `entity_nbt_remove` 除外，它们对玩家返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

结果： [`handle:entity`](README.md#handles). 玩家的实体。

## player_abilities

玩家的能力：能否飞行、是否正在飞行、是否无敌，以及飞行和步行速度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |

结果： [`layout:Abilities`](types.md#abilities). 能力。

## player_set_abilities

更改玩家能力，在成功返回时发送给其客户端。读取结果按调用顺序反映能力和游戏模式变更。更换游戏模式会更新标志，但保留两种速度。切到创造模式时，服务器在提交阶段检查玩家是否在地面附近落地。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `abilities` | [`layout:Abilities`](types.md#abilities) | 只有第 0 至 3 位有效。正在飞行必须同时允许飞行。两种速度均须为有限数且在 0 至 1 之间（含端点）。 |

成功时返回 0。

## player_heal

调用成功后为本区域内仍存活的玩家恢复生命值，不超过当前上限。常规玩家刻处理会将生命值变化发送给客户端。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域内的玩家。 |
| `amount` | `f32` | 要增加的生命值，必须为有限且非负的数。不会复活已死亡的玩家。 |

成功时返回 0。

## player_play_sound

仅向调用区域内的这名玩家发送声音，不在服务器端检查距离。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 接收效果的玩家。 |
| `sound` | [`handle:registry_entry`](README.md#handles) | 声音事件。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 玩家所在世界中的位置。 |
| `volume` | `f32` | 音量，1 为正常值。 |
| `pitch` | `f32` | 音高，1 为正常值。 |

成功时返回 0。

## player_particles

仅向调用区域内的这名玩家发送粒子，不在服务器端检查距离。带选项的粒子类型返回 `unsupported`，请改用 `particle_show` 显示。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 接收效果的玩家。 |
| `particle` | [`handle:registry_entry`](README.md#handles) | 粒子类型。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 玩家所在世界中的位置。 |
| `spread` | [`layout:Vec3`](types.md#vec3) | 在各坐标轴上的散布范围。 |
| `count` | `i32` | 粒子数量。 |
| `speed` | `f32` | 粒子速度。 |

成功时返回 0。

## player_prefix

从玩家快照读取生效的插件前缀，临时层位于基础前缀之前。不包含计分板队伍格式，也不读取尚未应用的写入。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |

结果： `bytes`. NBT 文本组件形式的前缀；没有前缀时返回空文本组件。

## player_set_prefix_layer

为调用插件排队设置临时层。最近添加的层排在最前，更新层不会改变其顺序。临时层位于基础前缀之前，在玩家断开连接、插件卸载或成功重载时移除。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `prefix` | `str` | 最多 256 字节的标记文本；留空只移除本插件的层。 |

成功时返回 0。

## connection_player

游戏阶段当前连接上的玩家，例如发送自定义负载的人。其句柄与连接的槽位和代数相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | 当前连接。 |

结果： [`handle:player`](README.md#handles). 玩家。

## player_merchant

玩家打开了交易界面的商人。没有打开时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家，在此区域中。 |

结果： [`layout:Merchant`](types.md#merchant). 商人。

## player_merchant_reset

为玩家打开了交易界面的村民重新生成交易，方式与原版按职业和等级生成村民的首批交易相同，并显示给玩家。在调用返回时应用，前提是界面仍然打开。没有打开时返回 `not_found`，流浪商人的返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家，在此区域中。 |

成功时返回 0。

## player_give_experience

调用成功后为本区域内仍存活的玩家增加经验值，效果与 `/xp add <玩家> <点数> points` 相同：等级、经验条和总量会更新并重新发送给客户端。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域内的玩家。 |
| `points` | `i32` | 要增加的经验值。负数会扣除经验值，最低到 0。 |

成功时返回 0。

## player_send_title

调用成功后，依次向玩家发送显示时长、副标题和标题。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `title` | `bytes` | NBT 文本组件形式的标题；传入空字节序列则保持不变。 |
| `subtitle` | `bytes` | NBT 文本组件形式的副标题；传入空字节序列则保持不变。 |
| `fade_in` | `i32` | 非负的淡入时长，以刻为单位。 |
| `stay` | `i32` | 非负的停留时长，以刻为单位。 |
| `fade_out` | `i32` | 非负的淡出时长，以刻为单位。 |

成功时返回 0。

## player_clear_title

调用成功后清除玩家的标题和副标题。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `reset` | `bool` | 同时将显示时长恢复为客户端默认值。 |

成功时返回 0。

## player_food

读取玩家的饥饿值和饱和度，包括本次调用中已暂存的修改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： [`layout:FoodStatus`](types.md#foodstatus). 饥饿值和饱和度。

## player_set_food

调用成功后设置饥饿值和饱和度，并同步客户端。不修改消耗度。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `food` | `i32` | 饥饿值，范围为 0 到 20。 |
| `saturation` | `f32` | 饱和度，范围为 0 到当前饥饿值。 |

成功时返回 0。

## player_open_book

调用成功后为玩家打开成书，不改变其物品栏。客户端不会报告翻页或关闭操作。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `book` | `bytes` | 包含 written_book_content 的无名 NBT 复合标签，表示成书物品。书页按传入内容发送。 |

成功时返回 0。

## player_selected_slot

玩家当前选中的快捷栏槽位（0 到 8，与 `player_inventory` 的快捷栏槽位一致）。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于当前区域的玩家。 |

结果： `u32`. 当前选中的快捷栏槽位索引，0 到 8。

## player_ban_create

全局命令或计划回调成功后创建玩家封禁，如果玩家在线则断开其连接。如果已有生效的封禁或该玩家还有待处理的更改，则返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家 UUID。 |
| `name` | `str` | 玩家名称。 |
| `expires` | `i64` | 到期时间，以 Unix 毫秒表示；零表示永久封禁。保存的到期时间向上取整到整秒。 |
| `reason` | `str` | 封禁原因；空字符串表示使用默认原因。 |

成功时返回 0。

## player_ban_read

在全局命令或计划回调中读取当前生效的玩家封禁，不包含待处理的更改。没有生效的封禁时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家 UUID。 |

结果： `bytes`. 一个 NBT 复合标签，包含字符串 `entry`、`name`、`source`，以 Unix 毫秒表示的 `created`，以及可选的 `expires`（Unix 毫秒）和 `reason`。`entry` 字符串只在服务器重启前有效。

## player_ban_pardon

全局命令或计划回调成功且同一条封禁记录仍然生效时才解除封禁。没有生效的封禁时返回 `not_found`；记录不同或另有待处理的更改时返回 `conflict`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家 UUID。 |
| `entry` | `str` | `player_ban_read` 返回的 `entry` 字符串。 |

成功时返回 0。

## player_skin

从最近的快照读取在线玩家可见的纹理属性。不包括排队中的更改。使用 `kit.player_head` 生成一个带有此外观的头颅。如果没有该属性，则返回普通头颅。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |

结果： `bytes`. 未命名的 NBT 复合标签，包含字符串 value 和可选字符串 signature。默认外观对应空复合标签。

## player_set_skin

为此插件排队添加临时纹理层。新层优先，更新时保留原位置。其他客户端可能拒绝纹理或签名。不会更改账号，也不会强制本地玩家重生。 玩家自己的客户端会在非旁观模式下正常重生或切换维度时收到更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `skin` | `bytes` | 未命名的 NBT 复合标签，包含 Base64 编码的 value 和可选的 Base64 编码的 signature。请使用包含 Minecraft 纹理网址的标准纹理属性。 |

成功时返回 0。

## player_reset_skin

仅移除此插件的纹理层。断开连接、卸载或成功重载时，纹理层也会失效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |

成功时返回 0。

## player_experience

读取本次回调开始时玩家已提交的经验值，不包括待处理的变更。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： [`layout:ExperienceStatus`](types.md#experiencestatus). 等级、进度和已保存的总经验值。

## player_advancement_done

检查玩家是否已完成某项进度。ID 格式无效时返回 `bad_argument`，进度不存在时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |

结果： `bool`. 已完成时为真，进度存在但尚未完成时为假。

## player_teleport_cost

将传送请求加入队列，仅在移动成功时扣除等级。费用为零时使用 `player_teleport`。费用为正时，如果目标世界改变、目标区块未加载或移动时玩家等级不足，传送会取消且不扣费。允许在指定的目标世界内修改坐标。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `to` | [`layout:Location`](types.md#location) | 目的地。 |
| `levels` | `i32` | 要扣除的等级数。负值会返回 `bad_argument`。 |

成功时返回 0。

## player_equipment_effects

替换本插件针对当前 player_equipment_changed 快照提供的被动加成。同类普通效果优先。多件装备提供同类效果时取最高放大等级。加成不会保存，在更换装备、死亡、断开连接、失去授权或重载插件时失效。排队中的过期更改会被丢弃。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本次装备事件的玩家。 |
| `revision` | `i64` | 当前事件的正数版本号。 |
| `rows` | `bytes` | NBT 复合标签，最多将八个 minecraft 效果 ID 映射到 0 至 255 的 Int 放大等级。传入空复合标签可清除加成。支持的效果（speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling, dolphins_grace）。 |

成功时返回 0。

## player_mining_views

读取当前区域内一名在线玩家最近的最多 32 条采矿观察记录。数据包进入发送队列并不证明玩家已经接收、看见或有特定意图。缺失或不支持的记录保持未知。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 当前区域内的在线玩家。 |
| `after` | `i64` | 从此序号之后开始读取，初次传零。负值无效。 |

结果： `bytes`. 未命名的 NBT 复合标签，包含会话、世界、游标、缺失标记和有序记录。事件指南中介绍了各个字段。

## mining_visibility_settings

读取当前矿石可见性设置，不公开世界种子或诱饵密钥。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 包含设置的未命名 NBT 复合标签。

## mining_visibility_stats

读取矿石可见性的汇总计数，不含玩家身份或位置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `bytes`. 包含计数的未命名 NBT 复合标签。

## player_visibility_profile

读取该区域内玩家的可见性配置及可用限制。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家当前的会话。 |

结果： `bytes`. 未命名 NBT 复合标签，包含世界、修订号、配置、剩余刻数、射线、诱饵和严格模式支持状态。

## player_set_visibility_profile

使用 `player_visibility_profile` 返回的修订号，将临时的更严格配置加入队列。只有拥有该租约的插件可以续期或清除。管理员的世界设置仍是最低限度。请在下一帧重新读取以确认。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家当前的会话。 |
| `revision` | `i64` | 当前世界的修订号。不匹配时返回 conflict。 |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` 会取消你的租约。此服务器没有的取值返回 `bad_argument`，未启用 `hide-ores-raycast` 时 `strict_rays` 返回 `unsupported`。 |
| `ticks` | `i32` | 租约时长，1 至 1200 服务器刻，清除时为 0。 |

成功时返回 0。

## player_set_time

调用成功后，按玩家所在世界的默认时钟，向一名玩家显示其专属的时间。服务器和其他玩家不受影响。持续到再次设置、玩家离开、服务器重启，或插件停止或重新加载。如果两个插件都设置了，以最后一次为准。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `mode` | `i32` | 0 为世界时间，1 将其固定在 `ticks`，2 比世界时间快 `ticks`。 |
| `ticks` | `i32` | 时钟刻，一天为 24,000，仅模式 2 可小于零。模式 0 忽略此值。 |

成功时返回 0。

## player_set_weather

调用成功后，在有天气的世界中向一名玩家显示其专属的天气。服务器和其他玩家不受影响，闪电仍会照常落下。持续时间与 `player_set_time` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `weather` | `i32` | 0 晴天，1 下雨，2 雷暴，-1 为世界天气。 |

成功时返回 0。

## player_teleport_cost_points

以经验值点数计价的 `player_teleport_cost`，点数在任何等级价值都相同。玩家可以花费达到当前等级所需的点数和经验条中的点数，而不是已保存的总量。仅在移动成功时扣除。费用为零时使用 `player_teleport`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `to` | [`layout:Location`](types.md#location) | 目的地。 |
| `points` | `i32` | 要扣除的点数。负值会返回 `bad_argument`。 |

成功时返回 0。

## player_give_levels

调用成功后为本区域内仍存活的玩家增加整数等级，效果与 `/xp add <玩家> <等级> levels` 相同。经验条的填充比例不变。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `levels` | `i32` | 要增加的等级数。负数会扣除等级。扣除超过现有等级时，等级变为 0 且经验条清空。 |

成功时返回 0。

## player_set_experience

调用成功后替换存活玩家的等级、经验条和已保存的总量，并发送给客户端。传入先前由 `player_experience` 读取的值即可原样恢复。不会播放升级音效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | 等级为 0 到 238609311，进度不小于 0 且小于 1，总量不小于 0。 |

成功时返回 0。

## player_show_experience

向玩家显示另一个等级和经验条，例如倒计时，而不改变其经验。显示会保留到下次发送真实经验为止，例如经验变化或玩家重生时。显示 `player_experience` 读取的值即可恢复。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `level` | `i32` | 显示的等级，不小于 0。为 0 时不显示数字。 |
| `progress` | `f32` | 经验条显示的填充比例，从 0 到 1。 |

成功时返回 0。

## player_has_played

玩家以前是否来过此服务器，无论当前是否在线：玩家有已保存的数据，或在加入时已有。离线玩家的 UUID 可通过 `player_by_name` 和 `player_uuid` 获取。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家的 UUID。 |

是则返回 1，否则返回 0。

## player_op_level

玩家的管理员等级，无论是否在线。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 玩家的 UUID。 |

返回数量。 1 到 4，不是管理员的玩家为 0。

## player_sound

向一名玩家播放声音，名称写法与 `/playsound` 相同，因此只存在于资源包中的声音也可以使用。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `sound` | `str` | 声音的 ID，例如 `minecraft:entity.enderman.teleport`。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 播放时使用的滑块。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 在玩家所在世界中的位置。 |
| `volume` | `f32` | 音量，1 为正常。 |
| `pitch` | `f32` | 音高，1 为正常。 |

成功时返回 0。

## player_move_by

让玩家在其所在的世界中移动一段距离，与 `/tp @s ~100 ~ ~` 相同。客户端会把这段距离加到它当时所在的位置上，并照常继续行走和转动视角，而 `player_teleport` 会使其中断。其他方面与 `player_teleport` 相同。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `by` | [`layout:Vec3`](types.md#vec3) | 沿每个轴移动的距离。 |

成功时返回 0。

## player_set_suffix

将显示在玩家名字之后的标记文本加入队列，用于聊天发送者姓名和 Tab 列表，位于队伍添加的内容之后。在头顶标签（名字上方独立的一行）中，它紧跟在前缀之后。队伍和已签名的消息保持不变。同一时间只显示一个插件的后缀：设置后会替换其他插件的后缀。它在插件重新加载后仍然保留，在玩家断开连接或插件被禁用时消失。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |
| `suffix` | `str` | 最多 256 字节、不含控制字符的标记文本；为空则清除你的后缀。其他插件的后缀会保留。 |

成功时返回 0。

## player_suffix

从玩家快照读取插件给玩家设置的后缀。不包含队伍加在名字之后的内容，也不读取尚未应用的写入。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 在线玩家。 |

结果： `bytes`. 以 NBT 文本组件表示的后缀；没有后缀时为空文本组件。

## player_merchant_preview

预留村民未来的交易。如果同一村民的交易界面仍然打开，且客户端已声明该频道，则发送预览。没有交易时载荷为 0，否则为 1 后接原版交易编码。预留的交易会随村民保存，在升级时解锁。 `plugin.toml` 缺少 `protocol` 时返回 `unsupported`。交易按预览时村民所在的位置生成，价格不计声望和村庄英雄效果。原版探险家地图在对应等级解锁前可通过重置重新抽取。解锁时，服务器才会在后台从村民当前位置搜索目标。地图生成后才会显示对应的交易。找不到目标时，服务器会尝试同一交易集中的其他未用交易。仅当探险家地图修饰器后紧跟原版丢弃过滤器时才会推迟搜索。其他格式的数据包仍可能在当前游戏刻内搜索。重置时保留包含已生成地图的批次。载荷过大时跳过发送，不报错。每次重置或升级后需重新请求预览。 未打开交易界面或频道未注册时返回 `not_found`，流浪商人返回 `bad_argument`，插件无权使用频道时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | 绑定协议版本 |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 打开交易界面的玩家。 |
| `channel` | `str` | 此插件注册的游戏阶段频道。 |

成功时返回 0。

## player_enchantment_seed

读取附魔台为玩家生成选项时使用的种子。玩家每次附魔后它都会改变。不包括尚未提交的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： `i32`. 种子。

## player_set_enchantment_seed

调用成功后设置附魔台为玩家生成选项时使用的种子。玩家正打开的附魔台会在下一刻重新生成选项。物品、种子和书架都相同时，选项始终相同。设为玩家已有的种子不会有任何变化。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `seed` | `i32` | 种子。以 0 保存的玩家会在下次加入时得到一个随机种子。 |

成功时返回 0。

## player_post_effects

按顺序列出玩家的后处理效果，包括本次调用中暂存的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域中的玩家。 |

结果： `bytes`. 一份无名的 NBT 字符串列表，包含完整的效果 ID。

## player_set_post_effects

调用成功后替换列表。每个 ID 只保留第一次出现的位置。空列表会清除全部效果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域中的玩家。 |
| `effects` | `bytes` | 一份无名的 NBT 列表，最多包含 1,024 个字符串。输入及补全 ID 后的列表均不得超过 1 MiB。 |

结果： `bool`. 列表是否发生变化。

## player_change_post_effect

将尚未应用的后处理效果追加到末尾，或移除第一个匹配项。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域中的玩家。 |
| `effect` | `str` | 效果 ID。省略命名空间时使用 `minecraft`。 |
| `add` | `bool` | true 表示添加，false 表示移除。 |

结果： `bool`. 列表是否发生变化。

## player_resend_post_effects

调用成功时重新发送当前列表，即使列表没有变化。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域中的玩家。 |

成功时返回 0。

## player_chunk_sent

查询玩家所在世界内一个区块的发送状态，不加载区块。玩家已离开，或死亡后不在任何世界时返回 `stale_handle`；玩家在其他区域时返回 `out_of_region`；客户端正在重新配置或玩家正在切换世界时返回 `wrong_phase`；录制或回放期间隐藏视图时返回 `not_found`；调用无法访问其连接时返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域内的玩家。 |
| `chunk_x` | `i32` | 区块 X。 |
| `chunk_z` | `i32` | 区块 Z。 |

结果： `bool`. 服务器发送该区块后，只要它仍被视为已发送，就返回真。不表示客户端已收到。

## player_sent_chunks

复制服务器已发送给玩家且仍视为已发送的区块。调用时须能访问玩家。玩家已离开，或死亡后不在任何世界时返回 `stale_handle`；玩家在其他区域时返回 `out_of_region`；客户端正在重新配置或玩家正在切换世界时返回 `wrong_phase`；录制或回放期间隐藏视图时返回 `not_found`；调用无法访问其连接时返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域内的玩家。 |

结果： `bytes`. 所有值均为小端序：头部大小为 `u32`（目前为 32），视距为 `i32`，世界句柄为 `u64`，随后中心 X、中心 Z 和宽度各为 `i32`，再加 4 个零字节。头部之后每个区块占一位，从每个字节的最低位开始，并补齐到 8 字节：按 X 分行，行内按 Z 排列，均从中心减去宽度的一半（向下取整）开始。置位表示区块已发送。宽度为 0 表示还没有视图。以后的版本可能加长头部，因此请跳过头部所写的字节数。可用 `SentChunks.read` 读取。

## player_spin_attack

调用成功后让玩家开始或结束旋转攻击。三叉戟的推进、抬升和音效由其他操作处理。玩家是旁观者或正在骑乘时返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 本区域内存活的玩家。 |
| `ticks` | `i32` | 持续的游戏刻数，1 到 1200，或用 0 结束当前的旋转。 |
| `damage` | `f32` | 应用冷却与其他修正前的基础伤害，须为非负有限数。 |
| `item` | `bytes` | 作为独立武器的 NBT 物品堆。空手旋转时传入空字节序列。 |

成功时返回 0。

## player_teleport_request

请求在目标区块就绪后传送玩家。需要订阅 `player_teleport_result`。即使目标在同一区域，也要等到同步点。未订阅或不在自己的调用中时返回 `wrong_phase`，该玩家已有 8 个请求或整个服务器（所有插件合计）已有 256 个请求待处理时返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `to` | [`layout:Location`](types.md#location) | 绝对目标位置。 |

结果： `i64`. 正数请求编号。此时尚未确认到达。

## player_reconfigure

请求让一名正在游戏中的玩家重新进入配置阶段。还需要 `modded_clients`。在下一个服务器刻的同步点，每名玩家只处理第一个请求。注册表同步后，仅执行本插件选定的任务。在该任务的网络回调中调用 `config_task_finish` 以恢复游戏或拒绝客户端。成功仅表示请求已排队。玩家忙碌时返回 `conflict`；客户端经过协议转换或网关以及录制期间返回 `unsupported`；任务属于其他插件时返回 `denied`；玩家已死亡或已在配置中时返回 `wrong_phase`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `task` | [`handle:config_task`](README.md#handles) | 由本插件注册的配置任务。 |

成功时返回 0。

## player_ally_rules

读取本插件为该玩家设置的临时盟友规则，包括本次调用内的更改。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： `bytes`. 网络格式的 NBT 复合标签。每条规则的键对应一个包含 `team` 的复合标签。以后的版本可能会增加字段。

## player_set_ally_rule

为玩家添加或替换一条规则。指定的队伍存在时，盟友判定会包含该队伍的生物和盔甲架。队伍归属和 PvP 不变。所有插件合计添加第五个键时会返回 `budget_exceeded`。以后的版本可能会放宽。玩家断开连接、插件禁用或重载、服务器重启时规则失效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `key` | `str` | 本插件命名空间内的键，最多 128 字节。 |
| `team` | `str` | 队伍名称，最长 128 字节。与 `/team add` 相同，可用 ASCII 字母、数字、点、下划线、连字符和加号。 |

成功时返回 0。

## player_remove_ally_rule

移除本插件为该玩家设置的一条规则。键不存在时无效果。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `key` | `str` | 本插件命名空间内的键，最多 128 字节。 |

成功时返回 0。

## player_change_server

通过玩家现有的连接，将其送往群组服中的另一台服务器。请求会进入队列：发出调用的处理程序或回调返回后，触发 `player_change_server`，取消则放弃此次传送。在另一台服务器有位置之前，玩家继续在此处游戏。若没有位置，玩家会留下，并在聊天中得知原因。若服务器不在群组服中，返回 `not_found`；若为此服务器，返回 `bad_argument`；在 `player_transfer` 或 `player_change_server` 的处理程序中返回 `denied`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `server` | `str` | 服务器在 `network.toml` 中的 ID。 |

成功时返回 0。

## player_menu_view

在可访问物品栏的区域或服务器调用中读取已提交的菜单。在生物回合中、处理点击或配方而暂时移出菜单时、所需实体不可用时，以及从服务、提供程序或 `mob_ai` 调用中读取已跟踪的界面时，返回 `wrong_phase`。未跟踪或属于其他插件的界面返回 `denied`，容器失效或被新增 `LootTable` 时返回 `conflict`，实时实例的界面返回 `unsupported`，超过 1 MiB 返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： `bytes`. 无名 NBT 复合标签。除可选的光标物品 `carried` 外，还包含 `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int)。稀疏复合标签 `contents` 使用十进制索引。其他字段取决于菜单类型。用 `MenuView.read` 解码。 可选字段按以下方式分组 (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)).`menu` 为菜单 ID，坐骑的物品栏用 `mount`，玩家自己的合成栏用 `inventory`。合成器只包含九个输入槽，不含输出槽。后续版本可能会添加字段。

## player_sound_with

在 `player_sound` 的基础上指定播放选项。固定范围随数据包发送。无论距离多远，服务器都会将数据包发送给目标玩家。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 玩家。 |
| `sound` | `str` | 声音的 ID，例如 `minecraft:entity.enderman.teleport`。 |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | 播放时使用的滑块。 |
| `at` | [`layout:Vec3`](types.md#vec3) | 在玩家所在世界中的位置。 |
| `volume` | `f32` | 音量，1 为正常。 |
| `pitch` | `f32` | 音高，1 为正常。 |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | 可选的声音变体、编码和可听距离设置。未使用的字段设为零。 |

成功时返回 0。

## player_sky

读取单个玩家的时间和天气设置，包括本次调用中尚未提交的更改。玩家的个人时间仅影响默认时钟。玩家在其他区域时返回 `out_of_region`。以后的版本可能为 `mode` 和 `weather` 增加新的值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： `bytes`. NBT 复合标签，包含 `player_set_time` 的 `mode` 和 `ticks`、`player_set_weather` 的 `weather`（整数）以及 `has_weather`（字节）。如果存在默认时钟，`clock` 包含服务器准备发送的 `name`、`ticks`、`fraction` 和 `rate`。

## player_profile_by_name

按账号名将档案查询加入队列。请先订阅 `player_profile_result`。提供程序、服务处理函数、命令补全处理函数和 live 实例不能将查询加入队列。处理 `server_stopping` 事件和卸载插件期间也不能入队。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 1 到 16 个 ASCII 字母、数字或下划线。按名称查询时，可以读取尚未过期的名称与 UUID 映射。查询不会创建离线身份，也不会更改已保存的用户或其最近使用顺序。 |
| `cache_only` | `bool` | 仅检查缓存，不发送网络请求。 |

结果： `i64`. 查询返回的正数编号。

## player_profile_by_uuid

按 UUID 将档案查询加入队列。请先订阅 `player_profile_result`。提供程序、服务处理函数、命令补全处理函数和 live 实例不能将查询加入队列。处理 `server_stopping` 事件和卸载插件期间也不能入队。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | 账号的 UUID。 |
| `cache_only` | `bool` | 仅检查缓存，不发送网络请求。 |

结果： `i64`. 查询返回的正数编号。

## player_advancement

读取玩家在一项进度上的当前完成情况。在实时调用中，也包含该调用刚刚授予或撤销的内容。ID 格式无效时返回 `bad_argument`，进度不存在时返回 `not_found`，超过 1 MiB 时返回 `budget_exceeded`，在无法访问玩家连接的调用中返回 `unsupported`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `id` | `str` | 进度 ID。默认命名空间为 `minecraft`。 |

结果： `bytes`. 一个未命名的 NBT 复合标签，包含字符串 `id`、字节标志 `done` 和列表 `criteria`。每项条件是一个复合标签，包含字符串 `name`；如果玩家已满足该条件，还包含长整型 `obtained`，即自 1970 年 UTC 起的毫秒数。游戏只保存整秒，因此完成情况重新加载后毫秒部分会丢失。后续版本可能增加字段。

## player_counters

读取服务器为玩家记录的计数：攻击强度、闲置时间、经验拾取、饥饿消耗度和幽匿尖啸体的警告。更改会在其所在的事件或步骤结束后显示。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： [`layout:PlayerCounters`](types.md#playercounters). 当前的计数。

## player_counters_edit

调用成功后，在事件或步骤结束时更改玩家的所选计数，要么全部生效，要么全不生效。不会向客户端发送任何内容，客户端的攻击指示器使用自己的计数。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | 要做的更改。 |

成功时返回 0。

## player_set_last_death

调用成功后设置或清除玩家上次死亡的地点。客户端会在玩家下次加入、重生或切换世界时得知，此后追溯指针会指向那里。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `world` | [`handle:world`](README.md#handles) | 当前已加载的世界，或用 0 清除该地点。 可以是空句柄。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块位置，Y 为 -2048 到 2047。全部为零则清除该地点。 |

成功时返回 0。

## player_food_rates

读取食物为玩家恢复生命以及饥饿伤害玩家的间隔，包括本次调用和之前的处理函数已设置的值。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： [`layout:FoodRates`](types.md#foodrates). 当前的间隔。

## player_set_food_rates

调用成功后设置食物为玩家恢复生命以及饥饿伤害玩家的间隔，三项同时设置，且只影响该玩家。读取会立即得到新值，间隔在事件或步骤结束时生效，持续到玩家死亡、离开或热重启，不会保存。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | 要设置的间隔。 |

成功时返回 0。

## player_set_view

调用成功后，设置一名玩家的客户端得知的关于另一名玩家或实体的内容。只有该客户端会改变。其他人仍能看到目标，目标照常移动、碰撞、攻击和受到攻击。每个插件对目标都有自己的视图，玩家得到的是显示内容最少的那个，因此没有插件再隐瞒目标时，目标会重新显示。目标被隐藏期间，插件为其显示的任何内容都不会送达，客户端也无法用 ID 对其进行操作。视图持续到插件设置另一个视图、停止或重新加载，任一玩家离开，或者实体消失或被卸载。设置玩家对自己的视图会返回 `bad_argument`。对实体使用 `unlisted` 也是如此。实体必须在此区域中，另一名玩家则可以在任何地方。一个插件最多可以对一名玩家隐瞒 1024 个目标，再多一个会返回 `budget_exceeded`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 拥有该客户端的玩家，须在此区域中。 |
| `target` | `u64` | 玩家或实体的句柄。 |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` 结束此插件的视图。此服务器没有的值会返回 `bad_argument`。 |

成功时返回 0。

## player_view

读取各插件为一名玩家设定的目标视图，包括本次调用所做的设置。它不说明目标是否近到可以看见。因 `tab_list` 对象而不在 Tab 列表中的玩家算作 `unlisted`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 拥有该客户端的玩家，须在此区域中。 |
| `target` | `u64` | 玩家或实体的句柄，与 `player_set_view` 相同。 |

结果： `u32`. 第 0 到 7 位是玩家得到的 `PlayerView`，第 8 到 15 位是此插件自己的。请忽略其他位。

## player_set_list_order

调用成功后，设置玩家在所有人 Tab 列表中的位置。数字越大越靠前，所有人都从 0 开始。持续到再次设置、玩家离开，或插件停止或重新加载。如果两个插件都设置了，以最后一次为准。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |
| `order` | `i32` | 顺序，最小为 0。0 也会结束此插件设置的顺序。 |

成功时返回 0。

## player_list_order

读取玩家在 Tab 列表中的顺序，包括本次调用所做的设置。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 此区域中的玩家。 |

结果： `i32`. 顺序。没有插件设置时为 0。

## player_show_blocks

向玩家一次性显示其他方块来代替真实方块。对服务器和其他人来说没有任何变化。每个方块会一直显示，直到该玩家的客户端下次收到这个方块，例如方块改变、玩家使用了它、所在区块被重新发送，或玩家站在它上面而那里实际上什么都没有。破坏实际上不存在的方块只会让它消失片刻。同一位置的假方块对象仍显示在上面。世界上方或下方的方块，以及客户端没有的区块中的方块会被略过。超过 4096 个方块、字节不是完整的行、状态不存在或位置超出世界坐标范围时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `blocks` | `bytes` | 每个方块一行，每行 16 字节，小端序：先是 `i32` 的 X、Y 和 Z，然后是 `u32` 的方块状态；0xFFFFFFFF 表示没有此调用时玩家在该处会看到的内容。同一位置有两行时，以后一行为准。 |

成功时返回 0。

## player_show_block_entity

向玩家一次性显示方块实体的其他数据，例如告示牌上的文字。如果数据与客户端在该处的方块不匹配，客户端会忽略它，因此请先显示方块。只会发送客户端通常会收到的字段。数据会一直保留，直到客户端在该处收到其他数据或其他方块，或玩家将其破坏。在 `player_show_blocks` 的方块会被略过的位置，以及有假方块对象的位置，不会发送。对于客户端不会收到任何数据的类型（例如箱子）或超出世界坐标范围的位置，返回 `bad_argument`；字节不是单个 NBT 标签时返回 `bad_layout`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块在玩家所在世界中的位置。 |
| `nbt` | `bytes` | NBT 复合标签形式的数据，与 `block_entity_nbt_read` 返回的相同。其中的 `id` 是类型。 |

成功时返回 0。

## player_show_destroy_progress

向玩家一次性显示方块上的裂纹，就像有东西正在破坏它。如果没有再次收到，客户端会在 20 秒后去掉裂纹；对每个破坏者或数字，同一时间只在一个方块上显示。在世界上方或下方，或在客户端没有的区块中，不起作用。进度不在 -1 至 9 之间或位置超出世界坐标范围时返回 `bad_argument`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的玩家。 |
| `breaker` | [`handle:entity`](README.md#handles) | 看起来在破坏方块的实体，位于本区域；为空时使用 `number`。 可以是空句柄。 |
| `number` | `i32` | 未指定破坏者时裂纹属于谁：插件自定的小于 0 的数，或实体的网络 ID。 |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | 方块在玩家所在世界中的位置。 |
| `progress` | `i32` | 0 至 9，-1 为清除。 |

成功时返回 0。

## player_show_equipment

向玩家一次性显示活体实体身上的其他装备。实体原有的装备不变。槽位会保持显示的样子，直到其中的实际内容改变，或玩家的客户端看不到该实体。如果客户端没有该实体，则不起作用。实体不是活体、槽位未知或物品堆无法读取时返回 `bad_argument`；字节不是单个 NBT 标签时返回 `bad_layout`；观看者已离开或死亡时返回 `stale_handle`；实体或观看者在区域之外时返回 `out_of_region`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的观看者。 |
| `entity` | [`handle:entity`](README.md#handles) | 装备所属的实体，位于本区域。可以是观看者自己。 |
| `equipment` | `bytes` | 按槽位列出物品堆的复合标签，物品堆与 `item_make` 返回的相同。槽位有 `mainhand`、`offhand`、`head`、`chest`、`legs`、`feet`、`body` 和 `saddle`。空的复合标签将槽位显示为空，未列出的槽位保持原样。完全不列出槽位时，重新显示实体实际拥有的装备。 |

成功时返回 0。

## player_show_effect

向玩家一次性显示活体实体身上的状态效果，而不真正施加。时间结束后客户端不会自行移除效果，因此用完后请将其显示为已消失。如果客户端没有该实体，则不起作用。实体不是活体或数字超出范围时返回 `bad_argument`；不是状态效果时返回 `bad_handle`；观看者已离开或死亡时返回 `stale_handle`；实体或观看者在区域之外时返回 `out_of_region`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的观看者。 |
| `entity` | [`handle:entity`](README.md#handles) | 看起来拥有该效果的实体，位于本区域。可以是观看者自己。 |
| `effect` | [`handle:registry_entry`](README.md#handles) | 状态效果。 |
| `duration` | `i32` | 持续刻数，至少为 1，-1 表示无限，0 表示显示为已消失。 |
| `amplifier` | `i32` | 等级减一，范围 0 至 255。 |
| `flags` | `u32` | 仅允许以下位：1 环境效果，2 显示粒子，4 显示图标。 |

成功时返回 0。

## player_show_entity_event

向玩家一次性播放实体的事件，例如 35 表示使用图腾。服务器上不会发生任何事。如果客户端没有该实体，则不起作用。数字大于 127，或对守卫者以外的实体使用 21、对嗅探兽以外的实体使用 63 时返回 `bad_argument`，因为后两种会使客户端断开连接；观看者已离开或死亡时返回 `stale_handle`；实体或观看者在区域之外时返回 `out_of_region`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | 位于本区域的观看者。 |
| `entity` | [`handle:entity`](README.md#handles) | 事件所属的实体，位于本区域。可以是观看者自己。 |
| `event` | `u32` | 事件编号，0 至 127。 |

成功时返回 0。
