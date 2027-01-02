---
title: 调用宿主
description: 每个插件都会用到的调用：日志、调用的输入和输出、游戏时间、随机数、命名空间 ID 和文本。
---

# 调用宿主

每个上下文只有其作用域接受的调用。表中注明了哪些作用域没有某个调用，以及它在所属作用域中何时失败。每个调用都是上下文上的方法，名称与函数相同：`ctx.server_tick()`、`ctx.id_resolve(...)`。

## 示例 {#example}

全局实例每分钟记录一次游戏时间和在线玩家数，然后从插件自己的随机数流中随机选出一名玩家。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` 读取由宿主以确定方式设定种子的随机数流，因此 `--replay` 会选出同一名玩家。凡是会改变游戏的内容，都应使用它，而不是系统的随机数。

## 核心 {#core}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `abi_version` | 宿主的 ABI 版本，`major << 16 \| minor`。 | |
| `has_feature` | 宿主是否提供某项功能，如 `FEATURE_ASYNC_IO`。 | |
| `has_capability` | 插件是否获授予某项能力，如 `CAP_FILES`。 | |
| `plugin_limits` | 插件可以拥有多少内存，以及一次调用可以使用多少栈，均以字节计。原生插件的栈为 0。 | |
| `late_mark` | 让服务器在一次调用用完时间后标记插件内存中的一个数，使插件可以自行结束该次调用。适用于为 Paper 制作且拥有 `hold_tick` 的 WebAssembly 插件。 | 其他插件得到 `unsupported`。 |
| `last_error` | 本处理函数中上一次失败调用的原因（文字），或空字符串。 | |
| `log` | 以某个 `LOG_LEVEL_*` 级别，在插件 ID 下向服务器日志写入一行。 | 单个处理函数中超过 128 行或 64 KiB 时返回 `budget_exceeded`。 |
| `console_send` | 把一条消息原样写到控制台，包括颜色，前面没有插件 ID。日志文件只有其文本。回答命令请用 `command_reply`。 | 与 `log` 相同；不是文本组件时返回 `bad_argument`。 |
| `plugin_id` | `plugin.toml` 中的插件 ID。 | |
| `invocation_input` | 宿主传给本次调用的字节。属性会替你读取。 | |
| `invocation_output` | 设置本次调用的结果，如提供者操作的答复。属性会替你设置。 | |
| `scratch_read` | 插件唯一的临时缓冲区的一部分，即 SDK 在加载时发布的目标表。它是只读的，保留到插件卸载。SDK 会读取它。 | 读取其他任何缓冲区时返回 `bad_handle`。 |
| `scratch_free` | 在处理函数结束前释放临时缓冲区。 | |
| `take_result` | 超出调用所给缓冲区长度的结果。SDK 会调用它并扩大缓冲区。 | 没有保存任何结果时返回 `not_found`。 |

## 时间与随机数 {#time-and-randomness}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `server_tick` | 自世界创建以来的游戏刻数，即原版的游戏时间。 | 在世界生成工作线程上返回 `unsupported`。 |
| `server_now_millis` | 自 Unix 纪元以来的毫秒数，在游戏刻开始时读取一次并录制，因此同一游戏刻内的所有调用方看到相同的时间。世界生成中不可用。 | |
| `server_time_zone` | 服务器所在机器的时区在 tz 数据库中的名称，例如 `Europe/Oslo`。机器未提供时为 `UTC`。 | |
| `server_players` | 游戏刻开始时每名在线玩家的 `PlayerInfo`，顺序固定。世界生成中不可用。 | 在宿主没有玩家目录的地方（如加载期间）返回 `wrong_phase`。 |
| `server_broadcast` | 将系统消息加入发送队列，接收者可以是所有在线玩家，也可以仅限拥有指定权限的玩家。默认会向控制台发送副本。可在 region、global 和 server 作用域中使用。 | 字节不是文本组件、消息超过 1 MiB，或权限不是有效节点时返回 `bad_argument`。调用用尽效果字节时返回 `budget_exceeded`。处理 `plugin_broadcast` 时返回 `denied`，包括处理函数调用的服务。 |
| `server_protocol` | 服务器使用的协议版本。 | |
| `server_game_version` | Minecraft 版本，如 `26.4.1`。 | |
| `server_build` | 读取服务器的发布渠道、版本和可选的构建信息。 | |
| `server_plugins` | 按加载顺序列出已启用的插件，每行一组 `id version`，不含构建元数据。生成世界时不可用。需要 `messaging`。 | 超过 1 MiB 时返回 `budget_exceeded`。 |
| `server_data_version` | 游戏为其存档数据格式指定的编号，每个版本都会增大：26.4.1 为 5141。 | |
| `server_data_packs` | 服务器找到的数据包以及其中哪些已启用，以 NBT 表示。使用 `refresh` 时会先重新查找，只有服务器作用域可以这样做。 | 在其他作用域使用 `refresh` 时返回 `wrong_scope`，服务器尚未就绪时返回 `wrong_phase`。 |
| `plugin_description` | 使用 `messaging` 读取声明的 API 版本、显示名称和依赖项。 | ID 无效时返回 `bad_argument`，插件不存在或未启用时返回 `not_found`。 |
| `random_u64` | 来自插件在本区域、全局实例或本区块阶段中自己的随机数流的 64 位数据。net 作用域中不可用。 | |
| `random_bytes` | 从同一随机数流中取出 `len` 个字节。net 作用域中不可用。 | 超过 65,536 字节时返回 `bad_argument`。 |

`calcite.plugins` 中的 `PluginList` 读取调用时的快照。`entries` 保留顺序，`enabled` 按 ID 精确匹配，插件不存在时 `version` 返回 `none`。在 `on_load` 中，通过 `plugin_id` 得到的自身 ID 还没有对应版本，重新加载时则对应旧版本。若替换失败，旧版本会继续运行。收到 `plugin_enabled` 或 `plugin_disabled` 后请重新读取。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` 只在兼容的插件存在时安排加载顺序。列表中的插件不一定提供服务。用 `plugin_services` 查看版本。需要调用服务时，再用 `service_lookup` 获取句柄。

`PluginDescription.lookup` 返回快照。`reloadable` 是清单中的设置。依赖项可能缺失、版本不匹配或匹配。匹配不会提供服务句柄。插件有变动时请重新读取说明。在 `on_load` 中，插件看到的仍是自己的旧说明，首次加载时则没有说明。以后的版本可能增加新的依赖状态，读取时为 `DependencyState.Other`。

`ServerBuild.read` 无需授权。`commit_time` 和 `base_time` 分别是构建所用提交的时间和其中最新的主分支提交时间。`pins_match` 检查声明的 API 主版本和指定的 Minecraft 版本（如有）。请单独检查权限和对各项调用的支持。`channel` 为 `release`、`nightly`、`maintenance`、`custom` 或 `dev`，以后的版本可能增加新的值。从源代码构建的服务器为 `dev`，没有标签、提交和日期。

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

最多支持 128 个依赖项和 512 次版本比较。检查的文本和结果各有 64 KiB 的上限。超出限制时返回 `budget_exceeded`，`server_plugins` 仍然可用。

## ID 与文本 {#ids-and-text}

注册表由 `REGISTRY_*` 常量指定；能访问服务器所有注册表的调用则使用注册表自己的名称，如 `minecraft:enchantment`。`id_resolve` 返回的句柄在服务器运行期间一直有效。请在加载时解析名称并保留句柄。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `id_resolve` | 注册表中某个命名空间 ID（如 `minecraft:stone`）的句柄。 | `not_found` |
| `id_name` | 句柄对应的命名空间 ID。 | `bad_handle` |
| `id_in_tag` | 某个条目是否属于某个标签（以数据包当前的定义为准）。在 [`"feature"` 回调](worldgen.md#feature-types)中，仅使用放置位置的注册表快照查询方块。标签不存在时返回 `0`。 | 条目无效时返回 `bad_handle`，加载期间返回 `wrong_phase`。回调中查询非方块条目会返回 `unsupported`。在回调之外，`loot_table` 和 `dimension` 返回 `unsupported`，标签 ID 无效时返回 `bad_argument`，标签不存在时返回 `not_found`。 |
| `entity_type_flags` | 某个类型的实体能否用 `/summon` 生成、是否免疫火焰、能否在远离玩家处生成，以及能否存在于和平难度的世界中。 | `not_found` |
| `registry_names` | 任意注册表中的 ID，或其标签的 ID。 | `not_found` |
| `registry_read` | 数据包文件对某个条目（如附魔）的定义，以 NBT 表示。既有数据包自己的条目，也有 Minecraft 的条目。 | `not_found`。对游戏在代码中定义的内容（如物品）为 `unsupported`。 |
| `tag_entries` | 任意注册表的某个标签中的 ID（以数据包当前的定义为准）。 | `not_found` |
| `block_state_resolve` | 以命令写法表示的方块状态（如 `minecraft:oak_stairs[facing=east]`）的运行时 ID。省略的属性取默认值。 | 方块不存在时返回 `not_found`。文本无法读取时返回 `bad_argument`。加载期间，状态尚未给出的自定义方块返回 `wrong_phase`。 |
| `block_state_name` | 写出所有属性的方块状态（如 `minecraft:chest[facing=north,type=single,waterlogged=false]`）。 | 超出最后一个状态时返回 `bad_argument`。 |
| `text_parse` | 由标记（如 `<green>Hi <bold>{name}`）生成的文本组件，格式为 NBT。`kit.Text.parse` 对其进行了封装。 | 在世界生成工作线程上返回 `unsupported`。 |
| `text_plain` | 组件的纯文本，其中的翻译使用英文，与服务器日志中的写法相同。对于原版没有的键，返回组件的后备文本，没有后备文本则返回键本身。服务器启动加载插件时尚未读取原版的文本，因此翻译总是返回其后备文本或键。 | 字节不是文本组件时返回 `bad_argument`。在世界生成工作线程上返回 `unsupported`。 |

## 向量和包围盒 {#vectors-and-boxes}

使用 `calcite.geometry` 可以直接对 `Vec3`、`Location` 和 `Aabb` 进行计算，无需调用服务器。`rotate` 的角度单位是弧度。`direction` 以度为单位读取偏航角和俯仰角。两个位置位于不同世界时，`location_distance` 返回 `none`。

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` 包含各轴坐标最小的面，不包含坐标最大的面。`ray_trace` 返回射程内最先命中的面。如果射线从包围盒内部出发，则返回射线离开时穿过的面。射线未命中或方向为零向量时返回 `none`。此函数只检测指定的包围盒，沿途的方块不会阻挡射线。`player_location` 是玩家脚部的位置，瞄准前请将 `y` 提高到眼睛的高度，站立的玩家为 1.62 格。

`block_path(start, end, limit)` 按完整方块遍历线段，包含两个端点所在的方块。坐标无效或方块总数超过 `limit` 时返回 `none`。可用 `for` 遍历，也可调用 `next()` 逐个取得位置。`remaining()` 返回剩余数量。若同时穿过多个面，则按 Z、Y、X 的顺序前进。位于面上的点属于坐标较大一侧的方块。因此，如果终点是 `live_clip` 命中的东面、南面或顶面上的点，路径不包含被命中的方块。遍历不读取方块，也不加载区块。

## 整个世界 {#the-whole-world}

插件的调用在一个区域中运行，或在没有区域的全局作用域中运行，并通过[消息](tasks-and-messages.md#messages)访问服务器的其余部分。为单线程服务器编写的代码（例如转换而来的 Bukkit 插件）需要从任何调用中访问任意玩家、方块或实体。这时可在 `plugin.toml` 中请求 `whole_world`：

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

这样，它的事件、命令、任务、消息、异步结果、对话框、回调和 RPC 方法都在服务器作用域中运行，并接收 `ServerCtx`，其中包含 `RegionCtx` 和 `GlobalCtx` 两者的调用。参考文档中写着"本区域内"的地方，任何区域和世界都可以。加载、卸载、提供者和服务仍使用各自原有的作用域。这些调用在没有区域执行刻处理时于服务器线程上运行，在它们之间，各区域仍然并行执行刻处理。

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

一次调用能立即看到自己所做的更改：被它移动的玩家和实体的位置、它放置的方块、它生成或移除的实体，以及它设置的物品、游戏模式、能力、饥饿值和经验。伤害、治疗、状态效果、方块实体数据和高度图要在之后的调用中才能看到。但在 `whole_world` 调用中，高度查询会计入此前放置的方块。调用成功返回后，宿主才会应用这些更改，并在加载好目的地区块后，于该刻结束时移动玩家。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `server_worlds` | 每个已加载世界的 `WorldInfo`：句柄、最低 Y 和高度。在区域和全局作用域中也可用。 | 加载期间返回 `wrong_phase`。 |
| `chunk_loaded` | 任意世界中的某个区块是否已加载。在区域和全局作用域中也可用。未加载的区块可用 [`terrain_request`](worlds-and-blocks.md) 请求，几刻之后到达。 | 区块坐标超出 -134217728 到 134217727 时返回 `bad_argument`。世界未加载时返回 `stale_handle`。 |
| `chunk_entities_loaded` | 区块是否已完全加载且实体已就绪。暂停的区块或空区块也可以就绪。此查询不会加载区块，也不会发起读取。可用于任意世界，在区域和全局作用域中也可用。如果区块保存的实体无法读取，则始终为 false。区块保持加载时，其实体也可能离开并重新读取，因此请在同一次调用中检查并搜索。 | 区块坐标超出 -134217728 到 134217727 时返回 `bad_argument`。世界未加载时返回 `stale_handle`。 |
| `entity_world` | 实体所在的世界。在区域作用域中也可用。 | `stale_handle` |
| `entity_by_uuid` | 按 UUID 查找已加载的实体或在线玩家的实体。仅限服务器作用域。 | `not_found` |
| `player_has_played` | 玩家以前是否来过此服务器。在 net 作用域中也可用。 | |
| `players_known` | 在服务器上有存档数据的所有人，以及最后一次保存的时间。它会读取文件名，因此不要每个 tick 都调用。仅限服务器作用域。 | |
| `chunk_load` | 在返回之前加载一个区块，没有就生成。服务器会等待它，且不计入插件的预算。无法等待时返回 0，例如在实体刻的中途，或本 tick 已为插件的[文件](data-and-config.md)和区块等待了 15 秒。该区块可能在之后的 tick 中加载好。需要 `world_write`。仅限服务器作用域。 | 世界未加载时返回 `stale_handle`。超出世界边缘时返回 `bad_argument`。 在原生插件中，区块未加载时返回 `unsupported`。 |
| `chunks_load` | 像 `chunk_load` 加载一个区块那样加载最多 4096 个区块，并同时生成其中的新区块。返回此时已加载的数量。 | 与 `chunk_load` 相同，但在原生插件中始终返回 `unsupported`。超过上限时返回 `budget_exceeded`。 |
| `world_uuid` | 世界自己的 UUID，重启后不变。世界文件夹中有 Bukkit 的 `uid.dat` 时取自该文件。在区域和全局作用域中也可用。 | 加载期间返回 `wrong_phase`。`stale_handle` |
| `player_op_level` | 按 UUID 查询管理员等级，无论是否在线，其他人为 0。在区域、全局和 net 作用域中也可用。 | 加载期间返回 `wrong_phase`。 |
| `player_sound`、`world_sound` | 播放声音，名称写法与 `/playsound` 相同，使用某个 `SOUND_CATEGORY_*` 滑块。在区域作用域中也可用。 | 名称不是 ID 或滑块未知时返回 `bad_argument`。 |
| `player_sound_with`、`world_sound_with` | 在对应的声音调用末尾加上 `SoundOptions`。可在 `RegionCtx`、`ServerCtx` 和 `LiveCtx` 中使用。 | 标志、范围或未使用字段的值无效时返回 `bad_argument`。 |
| `permission_check_default` | 与 `permission_check` 相同，但对没有插件注册的节点使用调用者的默认值。在区域、全局和 net 作用域中也可用。 | 句柄不是玩家的句柄时返回 `bad_handle`。服务器不认识该玩家时返回 `stale_handle`。默认值大于 6 时返回 `bad_argument`。在权限提供者自己的检查中调用时返回 `denied`。 |
| `server_online_mode`、`server_max_players`、`server_level_name` | `online-mode`、`max-players` 和 `level-name`。在区域、全局和 net 作用域中也可用。 | 加载期间返回 `wrong_phase`。 |
| `network_servers` | 此服务器所在[群组服](../guide/network.md)的各台服务器（包括其自身），以 NBT 列表给出。SDK 的 `servers(ctx)` 可读取它。不属于群组服的服务器返回空列表。在区域和全局作用域中也可用。 | 加载期间返回 `wrong_phase`。 |

## 指定位置的声音 {#positional-sounds}

在 `RegionCtx` 或 `ServerCtx` 中使用 `calcite.sounds.SoundEvent`。`play_to` 只向指定玩家发送试听声音，服务器不检查距离。位置 `at` 属于该玩家所在的世界。`play_at` 向 `world` 中距离声源小于 24 格的玩家发送钟声。范围决定向谁发送声音。随后客户端会在 `16 × max(1, volume)` 格的距离内逐渐减弱声音，除非资源包指定了其他 `attenuation_distance`。因此钟声的音量设为 1.5，这样在该距离内都能听到。

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

`SoundEvent.Named` 和未指定固定范围的内联声音使用的半径均为 `16 × max(1, volume)` 格。插件注册声音时指定了范围的，使用该范围。`SoundEvent.Inline` 也可以为内置声音指定固定半径。音量和音高均默认为 1。显式指定 `i64` 种子（包括零）时，客户端可以重复选择同一变体，服务器无需消耗世界的随机数。省略种子时，服务器为每次播放取一个随机数。

直接调用时，在 `SoundOptions.flags`（`u32`）中组合 `SoundFlag` 的标志位。用 `1` 指定 `seed`，用 `2` 内联定义声音，用 `4` 固定以格为单位的 `range`（有限的非负 `f32` 值）。设置 `4` 时必须同时设置 `2`。未使用的字段和标志位保持为零。

签名、作用域和数据布局见参考文档（英文）：[核心](../../../../../docs/plugins/api/core.md)、[服务器、时间与随机数](../../../../../docs/plugins/api/server.md)、[命名空间 ID](../../../../../docs/plugins/api/id.md) 和[文本](../../../../../docs/plugins/api/text.md)。
