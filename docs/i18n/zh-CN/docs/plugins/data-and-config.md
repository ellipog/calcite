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

插件数据与世界区块的存放位置相互独立。插件也可以存储用 `world_create` 创建的世界的区块：见[创建世界](worlds-and-blocks.md#storage)和[世界存储提供者约定](../../../../../docs/plugins/STORAGE.md)。

参考文档（英文）：[data](../../../../../docs/plugins/api/data.md)、[config](../../../../../docs/plugins/api/config.md)。
