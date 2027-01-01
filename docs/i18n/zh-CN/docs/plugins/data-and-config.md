---
title: 数据和配置
description: 用 @save 和 @session 按玩家、实体、区块、世界或插件保存记录，以及用 @config 读取插件的 config.toml。
---

# 数据和配置

宿主替插件保管数据：属于某个玩家、实体、区块、世界或插件全局实例的 NBT 记录。记录随其所有者在区域之间移动，已保存的记录随世界的存档一起写在世界旁边。除了在 [live 实例](live-instance.md)中，原生插件在调用之间不保留自己的状态，因此需要记住的内容都应放在这里。插件的设置放在 `plugins/<id>/config.toml` 中，由宿主读取，插件负责写入默认值。

## 示例 {#example}

每名玩家进入时都会收到问候，并显示其进入的次数。问候语来自配置。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

插件在 `plugin.toml` 中申请 `events` 和 `persistence` 能力，这些能力在申请后即授予。首次运行时，宿主会写入带有默认值的 `plugins/visits/config.toml`：

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## 所有者和生命周期 {#owners-and-lifetimes}

记录由其所有者、生命周期和名称确定。所有者是一个 `DataOwner` 加一个键：

| 所有者 | 键 | 保存依据 |
| --- | --- | --- |
| `global` | 0 | 插件。 |
| `player` | 玩家句柄 | 玩家的 UUID，因此玩家重新进入时记录仍在。 |
| `entity` | 实体句柄 | 实体的 UUID。 |
| `chunk` | 区块句柄 | 区块所在的世界和位置。区域拆分和合并时，记录随区块移动。 |
| `world` | 世界句柄 | 世界的名称。 |

`entity` 键是任意世界中某个实体的句柄，也可以是同一次调用刚生成的实体的句柄。玩家的实体视为该玩家，末影龙的部位视为末影龙。实体彻底消失（被杀死、自然消失或被丢弃）时，无论插件当时是否已加载，其已保存的记录都会被移除。如果世界拒绝了某次调用生成的实体，其已保存的记录会在 30 秒后被移除。实体随区块卸载或切换维度时，记录会保留。落在玩家肩上的鹦鹉属于被丢弃，因此其记录会被移除。区块键是来自 [`chunk_at`](worlds-and-blocks.md#chunks) 或区块事件的句柄。

生命周期是一个 `Lifetime`：

| 生命周期 | 持续时间 |
| --- | --- |
| `saved` | 直到被移除。每次自动保存和关闭服务器时随世界一起写入，并经由救援日志写入，因此崩溃不会使其与世界不同步。 |
| `session` | 保存在内存中，直到其所有者消失（玩家退出、实体消失或卸载，或者区块或世界卸载）或服务器停止。热重启时会保留。如果实体或区块当时没有加载，且 30 秒后仍未加载，其记录会被移除。 |

已保存的记录位于世界文件夹旁边的 `plugins-data/<id>/` 中，从不放在世界文件夹内，因此世界自己的文件与原版写入的保持一致。

## 写入何时可见 {#when-writes-are-seen}

一次调用中的读取会立即看到本次调用的写入。在区域中，该区域之后的调用在本游戏刻剩余时间内都能看到这些写入。只有两种情况下，其他区域会在同步屏障之前看到它们：在针对某个玩家的调用中写入的该玩家的会话记录跟随玩家的句柄，而玩家的已保存记录会从该玩家的一条命令跟随到下一条命令。游戏刻结束时的同步屏障按区域编号升序应用各区域的写入，之后所有区域和全局实例都能看到它们。服务器目前将整个世界作为一个区域运行。来自全局实例的写入在其调用返回时应用。失败的调用会丢弃其写入。

## 用 @save 和 @session 定义记录 {#records-with-save-and-session}

`@save(per: Owner.Player)` 用于结构体，使其成为已保存的记录，每个所有者一条。`@session` 使其成为会话记录。`per` 为 `Owner.Global`、`Owner.Player`、`Owner.Entity`、`Owner.Chunk` 或 `Owner.World`。每个字段都需要默认值，因为尚不存在的记录会被读作一条空白记录。

该结构体会获得三个方法。对于 `Owner.Global`，省略所有者参数：

| 方法 | 作用 |
| --- | --- |
| `of(ctx, owner)` | 该记录；没有记录时为一条空白记录。 |
| `put(ctx, owner)` | 保存该记录。 |
| `clear(ctx, owner)` | 移除该记录。 |

它们封装了 SDK 的 `load`、`save` 和 `forget`，这些函数接受任何实现了 `Stored` 的类型和一个 `Per`，如 `load<RegionCtx, Tally>(ctx, Per.Player(player))`。记录的名称就是其类型的名称，因此重命名结构体会开始一条新记录。

字段变化时，提高 `version`：`@save(per: Owner.Player, version: 2, migrator: "upgrade")`。以旧版本保存的记录在读取之前会传给 `@migrate` 函数 `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String`。重命名的字段可以用 `@was("old")` 继续读取旧名称。以比插件更新的版本保存的记录不会被读取：`of` 会在日志中记录原因，并以 `bad_layout` 失败。

## 按键存取持久化数据 {#persistent-data-by-key}

如果键会在运行时变化，可以使用 `calcite.persistent_data`。`PersistentData.new()` 创建一个空容器。`load(ctx, per)` 和 `save(ctx, per)` 为每个插件和所有者的组合单独保存一条记录，与 `@save` 分开。请传入 `calcite.kit` 中的 `Per`。这些操作需要 `persistence` 权限，每条记录上限为 1 MiB。在全局实例中，`load_player` 和 `save_player` 接受 UUID，也能访问离线玩家的数据。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

路径可以写成 `craft/rank`，只允许使用 ASCII 小写字母、数字、`_`、`-`、`.` 和 `/`。对于物品，`write_item` 会替换 `custom_data` 中属于本插件命名空间的有效路径，保留其他键。本插件在 `from_item` 之后写到物品上的键，包括用 `put_data` 写入的，都会被移除。写入槽位前，先构建[编辑后的物品](inventories.md)。客户端可以看到这些数据，请将用于判定的权威值保存在服务端。

`set` 和 `get<T>` 使用 `Nbt`，支持列表和嵌套容器。字符串使用 `set_string` 和 `get_string`，数组和其他原始标签使用 `set_tag` 和 `tag`。`keys()` 返回当前键的快照。`has` 检查路径是否存在，`has_type` 检查存储的 `DataKind`。路径不存在时，返回 `none` 或传给 `get_or` 的默认值。类型不匹配时会返回 `bad_layout`，即使只是整数位宽不同。在 `@nbt` 记录内部，较小的整数会像其他地方一样被扩展。

`copy_to(mut target, false)` 会保留已有值。传入 `true` 可覆盖同名键的值。`bytes()` 将数据编码为一个使用相对路径的无名 NBT 复合标签。`read_bytes(bytes)` 替换原有内容，`read_bytes(bytes, false)` 则合并数据，遇到同名键时采用读入的值。容器最多嵌套 64 层，编码后的大小和计入的内存用量各不得超过 2 MiB。导入失败时原有内容保持不变。

### 自定义方块实体的数据 {#data-on-a-custom-block-entity}

将 `BlockIdentity` 用于插件自己注册的类型。放置方块时，用一个新的正整数序列号调用 `initialize`。在后续的区域回调中，`load_data(ctx, serial)` 会检查类型、世界、位置和序列号。如果尚无记录，则返回空的 `PersistentData`。

`save_data` 需要 `world_write` 权限，会在调用成功后替换整条记录。在此之前，`load_data` 返回的仍是旧记录，因此请只读取一次，修改后再保存。同一次调用中以最后一次保存为准。用 `remove` 或 `clear` 删除键。整个方块实体的大小不能超过 1 MiB，否则保存会以 `budget_exceeded` 失败。取代该方块的新方块从空记录开始。无法读取的记录会以 `bad_layout` 失败，保存一个空的 `PersistentData` 即可重置。

同步默认开启。注册类型时指定 `sync:0b`，即可让常规客户端更新不包含该记录。命令和备份都可以复制数据。请单独保存机密信息并独立验证所有权。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## 数据调用 {#data-calls}

这些调用在区域和全局实例中可用，需要 `persistence`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | 以 NBT 复合标签表示的记录；没有记录时为空字节。 | 所有者未知，或 `global` 的键不为 0 时返回 `bad_argument`。键不是该所有者类型的句柄时返回 `bad_handle`。服务器不认识该玩家、实体、区块或世界时返回 `stale_handle`。 |
| `data_write(owner, key, lifetime, name, nbt)` | 保存该记录。 | 同 `data_read`；此外，名称为空或超过 256 字节、记录超过 1 MiB 或生命周期未知时返回 `bad_argument`。`nbt` 不是单个 NBT 复合标签、重新写出后某个键或字符串超过 65535 字节或记录超过 1 MiB，或已保存的记录嵌套过深无法保存时返回 `bad_layout`。所有者的保存文件存在但无法读取时返回 `io_error`。 |
| `data_remove(owner, key, lifetime, name)` | 移除该记录。 | 同 `data_read`；此外，生命周期未知时返回 `bad_argument`。`io_error` 同 `data_write`。在全局实例中，没有记录时返回 `not_found`。在区域中，移除不存在的记录会成功。 |

`player_data_read(uuid, name)` 和 `player_data_write(uuid, name, nbt)` 按 UUID 访问玩家的已保存记录，即使玩家离线也可以，但只能在全局实例中使用。这些记录与 `Owner.Player` 加 `saved` 得到的是同一批，失败情况与 `data_read` 和 `data_write` 相同。读取不存在的记录会返回空字节。为从未加入过的玩家写入记录不会创建档案或会话。会话记录需要玩家在线。

## 配置 {#config}

`@config` 用于结构体，其字段是插件的设置，每个字段都有默认值。字段的 `///` 注释会写在其键的上方。字段可以是 `bool`、整数、`f32`、`f64`、`String`、`List<String>` 和 `List<i64>`。标记为 `@derived` 的字段不在文件中，由结构体自己的 `derive(mut self)` 在其余字段读取后设置。

加载时，该结构体会调用 `write_default_config`：第一次将默认值写入 `plugins/<id>/config.toml`，之后补上文件缺少的键，保留管理员设置的值和注释。`Config.get(ctx)` 返回本游戏刻的配置。文件缺少的键取默认值。如果文件中某个值的类型错误，`get` 会在日志中记录原因，并返回全部默认值。实现了 `Configured` 的结构体也可以用 SDK 的 `config<C, T>(ctx)` 读取。

宿主在插件加载时读取该文件，[热重载](reloading.md)加载插件的新版本时也会再次读取。宿主可以只安排重新加载这个文件，在同步屏障处生效，使所有区域和全局实例在整个游戏刻内看到相同的配置，但服务器中目前还没有任何东西会发起这种重新加载：除此之外，对文件的修改在服务器重启后生效。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `config_read()` | 本游戏刻 `config.toml` 的文本。区域或全局实例。 | |
| `config_write_default(toml)` | 如果还没有文件，将 `toml` 写为配置；否则补上文件缺少的键。文件在加载成功时写入。`@config` 会调用它。仅限全局实例的加载阶段。 | `toml` 不是 TOML 时返回 `bad_argument`。现有文件无法读取时返回 `io_error`。无法写入文件时会记录日志。加载之后调用返回 `wrong_phase`。 |

## 配置分节 {#config-sections}

对于嵌套配置或运行时才能确定的键，可以使用 `calcite.configuration`。路径遵循 TOML 的引号规则。`quote` 可将任意名称变成路径中的一个部分，即使名称中含有点或引号。只有缺少该设置时才会使用备用值 3。路径无效、类型错误或值超出范围时都会报错。

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` 列出分节中的名称，`paths()` 列出所有层级中每个键的路径。`set_defaults` 和 `add_default` 设置备用值。`is_set` 会忽略这些值，`has` 则会将其计入。`section` 返回独立的副本。`set` 和 `remove` 只修改内存中的副本。`encode()` 生成经过验证的 TOML，不包含注释和备用值。在加载阶段，`write_defaults` 会将分节中的值（包括备用值）补充到 `config.toml` 中缺少它们的位置。

重新加载时可以保留 `SectionPath`，再将最新设置传给 `read` 或 `defaults`。可以从 `SectionPath.root()` 开始，也可以解析 TOML 路径。`child` 把整个字符串作为一个键添加，所以示例中的 `north.east` 是一个组名。用 `parent` 返回上一级，或用 `relative_to` 获取相对于上级分节的路径。`install` 在该路径放入一个表，内容是显式设置的值的副本，并替换那里已有的任何本地值，即使它不是表。它会保留目标位置的默认值，也不会更改文件。

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

`SectionPath` 也可以直接操作你的设置。`section(settings, path)` 查找其下的分节，找不到时返回 `none`。`create` 用另一个分节的值的副本创建分节，传入 `Section.new()` 则创建空分节。`set` 和 `remove` 更改其中的设置，`at` 返回该设置的完整路径，供 `settings` 的其他方法使用，例如 `get_int`、`set_typed` 或 `add_default`。上级分节和所有其他路径会立即看到更改。如果路径不再指向分节，这些调用都会失败。`create` 替换分节后，旧路径指向新的分节。

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

对于使用其他分隔符的路径，例如命令中的 `groups/north.east`，`SectionPath.split(text, '/')` 按原样读取每个名称。`join('/')` 将它们重新连接，如果名称中含有 `/` 则失败。

`get_bools` 读取布尔值数组，`get_numbers` 读取整数或浮点数数组。只要有一个值类型错误，读取就会失败。`fill_defaults` 补齐现有默认值中缺少的项，包括表内的项，并完整保留已有数组。要叠加多层默认值，请先用优先的一层调用 `set_defaults`，再用下一层调用 `fill_defaults`。`get_defaults()` 返回默认值的独立副本，其中也包括被当前设置覆盖的值。

一个错误的值不必影响其他设置。先设置默认值，再调用 `drop_mistyped()`。它会移除类型与默认值不同的每个设置，使默认值生效，并为每个设置返回一条消息。默认值为浮点数时，也可以使用整数。数组元素的类型必须与默认数组相同。`set_vector` 和 `set_location` 写入浮点数，因此它们的默认值要带小数点，例如 `y = 64.0`。[带类型的设置](#typed-settings)不受检查。没有默认值的设置会保留，文件也不会更改。有些值类型正确但仍会报错，例如超出范围的数字。这时用 `remove` 移除它，再重新读取，即可得到默认值。

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

读取混合数组时，`array(path)` 优先选取文件中的整个数组，空数组也一样。键缺失或值的类型不符时，选取默认数组。没有默认数组则返回 `none`。`array_or(path, fallback)` 使用传入的列表代替配置中的默认值，省略时使用 `[]`。`is_array(path)` 检查文件中的值，只有键缺失时才检查默认值。路径无效或穿过标量时仍会报错。

以下示例只保留每波数量在 1 到 64 之间的值。若配置为 `waves.sizes = [4, "8", false, 0, 4]`，则返回 `[4, 8, 4]`。

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

`ConfigArray` 的方法跳过不兼容的元素，保留顺序和重复项，不会再次尝试默认值。`strings()` 接受字符串、数字和布尔值。`bools()` 接受布尔值和大小写完全匹配的字符串 `"true"`、`"false"`。`sections()` 只选取表。

`i8s()`、`i16s()`、`i32s()` 和 `i64s()` 会检查十进制文本的取值范围，也接受基本多文种平面（BMP）中的十进制数字。整数缩窄时保留低位。`i8s()` 会把 128 转为 −128，跳过 `"128"`。浮点数向零截断，越界时取相应边界值，NaN 转为零。转为 8 位或 16 位整数时，先把浮点数转为 `i32`，再取低位。`f32s()` 和 `f64s()` 接受数字文本、NaN 和无穷大。需要有限值时请自行检查。

`utf16_units()` 接受恰好占一个 UTF-16 码元的字符串，也取数字转为 `i32` 后的低 16 位。结果为 `u16` 值。修改独立的 `items` 列表后，用 `settings.set(path, Toml.Array(values.items))` 写回快照。

用 `get_rgb` 读取 24 位整数颜色。对于含有 `x`、`y` 和 `z` 的表，`get_block_pos` 要求值为 32 位有符号整数，`get_vector` 则接受有限数值。`get_location` 还要求 `world` 字段提供世界名称。角度 `yaw` 和 `pitch` 以度为单位，默认为零。默认值可以补全各个字段。整个设置缺失时返回 `none`。字段不全或类型错误时会报错。

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

在 `world` 中保存完整的维度 ID。查找时名称必须完全匹配。主世界应写作 `minecraft:overworld`，简写 `overworld` 无法解析。用 `NamedLocation.capture(ctx, at)` 记录它，需要位置时用 `resolve(ctx)` 查找已加载的世界。查找操作不会加载世界。对同一份快照调用 `set_rgb`、`set_block_pos`、`set_vector` 和 `set_location` 时，每次都会替换内存中的整个对应设置。

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` 读取不透明度在前的颜色，因此 `0x80ff0000` 是半透明的红色。`get_uuid` 读取带或不带连字符的 UUID。`get_timestamp` 读取带有 UTC 偏移量的日期和时间，例如 `2027-01-05T18:00:00Z`，并像 `calcite.kit` 中的 `now_millis` 一样返回自 1970 年以来的毫秒数。缺少偏移量时会报错。写入时使用 `set_argb`、`set_uuid` 和 `set_timestamp`。

物品注册表可用后，`settings.get_item(ctx, "reward")` 从一个 SNBT 字符串中读取完整的物品堆。`settings.set_item(ctx, "reward", item)` 会先确认写出并重新读取后物品堆仍保持原样，再修改快照。两者均使用宿主的物品检查，SNBT 文本上限为 2 MiB，且不会更改物品栏。

物品设置缺失时返回 `none`。发生错误时，`String` 类型的错误信息会指出设置路径以及解析或校验失败的原因。容器最多可嵌套 64 层，计数包括整个物品堆的根标签和组件。

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` 从一个 SNBT 字符串中读取文本组件，写法与 `/tellraw` 相同。`set_text` 保存组件的全部内容，包括点击和悬停操作。两者都会由宿主检查内容是否为文本组件，上限与物品堆相同。结果是 NBT，可传给 `player_send` 等调用。纯文本需要自带引号，如 `goodbye` 所示。对于 `<gold>Hello` 这样的[标记](calling-the-host.md#ids-and-text)，请读取字符串并传给 `Text.parse`。

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` 和 `get_texts` 读取由这类字符串组成的数组，`set_items` 和 `set_texts` 写入这样的数组。只要有一个元素无效，整个调用就会失败。错误信息会指出是哪一个，例如第二个元素为 `starter[1]`。`sections(path)` 将表数组中的每个表作为一个分节返回，`set_sections` 则将它们写回，不包含各自的默认值。

`copy_to(mut target, replace)` 将一个分节的值逐表合并到另一个分节。传入 `false` 时保留目标已有的值，传入 `true` 时以复制的值为准。带类型的设置总是整体保留或替换。默认值不会被复制。要将默认值变为显式值，请复制 `get_defaults()` 返回的分节。

对于已保存的记录或消息，`snapshot()` 返回一个包含已设置值的 `SectionSnapshot`。如果某个值无法保留在 TOML 中，例如 2 月 30 日，它会失败，记录保持不变。`section()` 返回这些值以供读取和编辑，不包含默认值。在下面的示例中，每名玩家自己的选择优先于文件中的设置。

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## 带类型的设置 {#typed-settings}

如果一个设置可能存放不同种类的值，就把类型一起保存。`set_typed` 写入一个带有类型名称的表，`typed` 只按该类型读取值。如果文件中是其他类型或没有值，则在默认值的类型相符时返回默认值，否则返回 `none`。`typed_or(path, fallback)` 使用传入的值代替配置中的默认值。值总是作为整体使用，默认值不会补全其中的单个字段。但 `write_defaults` 会补全，因为它会添加文件中缺少的每个键。`type` 正确但字段无效时会报错。

| 类型 | 文件中的 `type` | 字段 |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`、`y` 和 `z`，需要时还有 `world`、`yaw` 和 `pitch` |
| `Direction` | `direction` | `yaw` 和 `pitch` |
| `Vec3` | `vector` | `x`、`y` 和 `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` 创建 `SavedLocation`、`PlayerRef` 或 `SavedItem`，`resolve(ctx)` 则找回原来的对象：已加载的世界、服务器见过的玩家或注册表中的物品。找不到时 `resolve` 会失败。`Direction.toward(vector)` 和 `vector()` 在向量与方向之间转换。空的 `world` 表示没有世界，因此上面的位置解析后世界为 0。请保留这一行，因为缺少 `world` 时 `write_defaults` 会用默认值补上。下面的示例将它放到竞技场所在的世界。

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

要保存自己的类型，请实现 `Setting`，名称以插件 ID 开头。`std.toml` 的 `@toml` 会生成转换代码。`set_typed` 会重新读取该表，如有内容丢失则失败。

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## 服务器的矿石隐藏设置 {#server-ore-settings}

在 `plugin.toml` (`api_version = "1.68"`) 中申请 `commands` 和 `ore_settings`，并请服主[显式授权](../guide/configuration.md#anti-xray)。请将命令限制为仅管理员可用。在区域、全局或服务器作用域的命令处理器中调用 `try ctx.ore_setting("hide-ores", "true")`。每条命令对每个键最多设置一次。

`hide-ores` 和 `hide-ores-raycast` 接受 `true` 或 `false`。`hide-ores-decoys` 接受 `false`、`veins`、`true`（等同于 `veins`）或 `full`。`hide-ores-extra-blocks` 接受最多 64 个已注册的方块 ID，用逗号分隔，例如 `vault,trial_spawner`。空字符串会清空列表。含命名空间在内，列表最多 4096 字节。

调用成功表示更改已排队。若命令处理器成功结束且未回复失败，Calcite 会在游戏刻线程之外一次写入所有更改，下次启动时生效。请查看日志中的新旧值或写入错误。

重复设置同一个键或上次写入尚未结束都会返回 `conflict`。键或值无效时返回 `bad_argument`，方块未知时返回 `not_found`，在命令处理器之外（包括命令补全）调用时返回 `wrong_phase`。录制、回放、关服或禁止写入期间返回 `denied`。受环境变量控制的设置和文件中有歧义的条目会被拒绝。

## 数据文件夹 {#the-data-folder}

原本是 Java 插件的插件，文件位于 `plugins/<Name>/`，并在代码执行过程中直接读写。在 Calcite 上也可以照旧。`plugin.toml` 中的 `data_folder` 指定 `plugins/` 中的一个文件夹，下面的调用在其中工作并即时返回结果，`on_load` 中也一样：

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

专为 Calcite 编写的插件更适合使用上文的记录和配置，或使用不会拖住 tick 的 [`async_file`](async-io.md)。

名称为 1 到 64 个字母、数字、`_`、`-` 和 `.`，写法与文件夹一致。如果该文件夹属于另一个插件，或是某个插件的源代码文件夹，则无论大小写如何，插件都不会加载。如果两个插件指定同一个文件夹，两者都不会加载：请移除其中一个，或在 `plugins/capabilities.toml` 中把 `data_folder` 加入其中一个的 `deny`。设为 `require-trusted-plugins=true` 时，需要管理员授予该能力或信任该插件。Calcite 会在该文件夹中放入名为 `.calcite-owner` 的文件，其中写有插件的 ID，插件无法看到或更改它。控制台会提示一次插件得到了哪个文件夹。

如果 `plugins/<id>/` 中有另一个插件的 `.calcite-owner`，插件也不会加载，否则它会把那个插件的文件当作自己的配置和数据包。请移走或删除该文件夹。若要把这些文件留给新插件，只需删除 `.calcite-owner`。

`data_folder` 也可以是列表，例如 `["Vault", "Shop"]`，用于原本是多个 Java 插件的插件。每个名称都遵循同样的规则，此时路径以文件夹名称开头：`Vault/config.yml`。`data_folder_rename` 可以把文件从一个文件夹移到另一个。以 `[Vault] ` 开头的日志行会显示该名称，而不是插件 ID；命令前也可以使用文件夹名称：参见[命令](commands-and-permissions.md)。

| 调用 | 作用 |
| --- | --- |
| `data_folder_read(path)` | 读取整个文件，最多 16 MiB。 |
| `data_folder_read_part(path, from, length)` | 自 1.900 起，从指定字节开始读取文件，最多 16 MiB。到末尾时字节较少或没有。用于超过 16 MiB 的文件。 |
| `data_folder_write(path, data)` | 替换或新建文件，最多 16 MiB。内容先写在文件旁边，再重命名覆盖，因此服务器崩溃后留下的要么是旧文件，要么是新文件。 |
| `data_folder_append(path, data)` | 在文件末尾追加内容，或新建文件。 |
| `data_folder_stat(path)` | 一个 `DataFolderStat`：是文件还是文件夹、大小以及最后修改时间。 |
| `data_folder_list(path)` | 文件夹中的名称，已排序，以零字节分隔。 |
| `data_folder_make(path)` | 创建文件夹以及途经的缺失文件夹。新建返回 1，已存在返回 0。 |
| `data_folder_remove(path)` | 删除文件或空文件夹。 |
| `data_folder_rename(from, to)` | 移动文件或文件夹。文件会替换目标处的文件。 |
| `data_folder_space(path)` | 一个 `DataFolderSpace`：磁盘的大小、空闲空间，以及服务器可以使用的空间。 |
| `data_folder_set_modified(path, modified)` | 设置文件或文件夹的最后修改时间，自 1970 年起的毫秒数。 |

这些调用可在区域、全局实例和 `NetCtx` 中使用。路径相对于该文件夹，名称之间用 `/` 分隔，最长 512 字节。对 `stat`、`list`、`make` 和 `space` 来说，空路径表示文件夹本身。`write`、`append` 和 `rename` 不会创建文件所在的文件夹。调用失败时，`last_error` 会说明原因，例如 `plugins/SetHome/homes.yml: not found`：

| 状态 | 情形 |
| --- | --- |
| `not_found` | 文件或途经的文件夹不存在。 |
| `denied` | 路径越出文件夹或经过链接、被系统拒绝、文件为只读，或是直接位于文件夹中的 `plugin.toml`。 |
| `io_error` | 其他情况：磁盘已满、应为文件处是文件夹、文件夹非空，或整个读取超过 16 MiB 的文件。 |
| `budget_exceeded` | 插件在本 tick 内已调用 4,096 次或读写了 64 MiB，或本 tick 已为所有插件的文件和[区块](calling-the-host.md)总共等待了 15 秒。`crash-hang-seconds` 或 `max-tick-time` 低于 25 秒时会更短。在 `on_load` 和 `on_unload` 中，以及拥有 [`hold_tick`](capabilities-and-budgets.md) 的插件的每个 tick 中，为 65,536 次和 1 GiB。服务器启动和停止期间，加载和卸载没有时间限制。 |

从 1.900 起，`world_folder_stat(path)` 和 `world_folder_list(path)` 对服务器的世界文件夹提供同样的信息，供在其中查找世界的插件使用：`dimensions/minecraft/the_nether` 是下界的文件夹。已打开的世界即使尚未保存任何内容，也有 `region`、`entities`、`poi` 和 `data` 文件夹。它们只提供名称、大小和时间，不提供文件的内容；在 `dimensions` 之外，只提供直接位于世界文件夹中的内容。

有了 `world_files` 能力，插件（例如做备份的插件）可以看到并读取整个世界文件夹：`world_file_open(path)` 返回一个编号，`world_file_read(file, from, length, wait)` 返回文件的一部分，`world_file_close(file)` 释放该文件。它读取的是服务器制作的副本，所以无论插件读多久、期间保存了什么，区域文件都是完整的（[D3000](../../../../decisions/D3000.md)）。副本就绪之前，读取返回 `pending`；带 `wait` 时则等待副本，期间会占住这个 tick。每个文件各自是完整的。如果备份中的所有文件都要来自同一时刻，请在之前使用 `save-off` 和 `save-all flush`，之后使用 `save-on`。一个插件最多同时打开 16 个文件。所有副本合计最多 1 GiB（只打开一个文件时除外），并始终在磁盘上留出 1 GiB 空闲空间。用于 `seed-protection` 的世界密钥 `worldgen_secret.dat` 不会显示：拥有它的人可以算出矿石的位置。请自己把它的副本与备份一起保存。录制只保存读取的字节数及其校验和，不保存内容，因此回放到读取处之后就不再相同。

服务器会像 Paper 一样等待磁盘，因此磁盘慢时 tick 也会变慢。这段时间不算在插件头上：不计入其[预算](capabilities-and-budgets.md#what-a-budget-measures)，也不会使调用出错。

调用写入的内容会保留，即使该调用随后失败。在[重载](reloading.md)加载新版本期间，或热重启的新进程处于试运行期间，更改保存在内存中，插件自己的调用可以看到，待其接管后再写入磁盘。录制会保留每次调用的结果，包括文件内容（世界的文件除外）；回放则完全不读写磁盘。

如果文件夹名称与插件自身的 ID 相同（不区分大小写），则不会从 `plugins/<id>/data/` 读取数据包。

自 1.900 起，同一权限还允许插件在数据文件夹中使用 SQLite 数据库，例如它在 Paper 上的 `homes.db`，方法是[数据库调用](api/database.md)。这些调用供自带数据库驱动的代码使用；为 Calcite 编写的插件更适合用 [`async_sql`](async-io.md)。它们遵守数据文件夹的路径规则以及字节数和时间上限，但不计入调用次数。当前 tick 的时间用完时仍在执行的语句，会以 SQLite 的 `interrupted` 结束；服务器启动或停止时，在 `on_load` 或 `on_unload` 中每次调用有 10 分钟。带 `later` 的调用最多占用 tick 5 毫秒（由所有插件共享），之后在 tick 之外继续。文件由 SQLite 自己写入，因此新版本在加载或试运行期间的更改不会留在内存中，而是立即写入文件，即使该版本最终没有接管也会保留。新版本接管后，旧版本的数据库会关闭。

| 调用 | 作用 |
| --- | --- |
| `database_open(path, flags)` | 打开一个文件；路径为空时打开内存中的数据库。 |
| `database_run(database, sql, later)` | 执行文本中的所有语句，不返回结果行。 |
| `database_prepare(database, sql)` | 编译一条语句，并说明它有哪些参数和列。 |
| `database_step(statement, start, values, most, later)` | 继续执行一条语句，并返回接下来的行。 |
| `database_result(call, wait)` | 返回在 tick 之外继续的调用的回复。 |
| `database_columns(statement)` | 说明每一列所属的表和类型。 |
| `database_reset(statement, drop)` | 让语句重新开始，或丢弃它。 |
| `database_set(database, setting, value)` | 设置等待锁的时间或 SQLite 的某个上限，或停止正在执行的内容。 |
| `database_copy(database, name, path, restore)` | 把数据库复制到文件，或用文件覆盖数据库。 |
| `database_close(database)` | 关闭数据库。 |

插件数据与世界区块的存放位置相互独立。插件也可以存储用 `world_create` 创建的世界的区块：见[创建世界](worlds-and-blocks.md#storage)和[世界存储提供者约定](../../../../../docs/plugins/STORAGE.md)。

参考文档（英文）：[data](../../../../../docs/plugins/api/data.md)、[config](../../../../../docs/plugins/api/config.md)、[数据文件夹](../../../../../docs/plugins/api/data_folder.md)。
