---
title: 世界和方块
description: 查找和创建世界，更改世界的边界和规则，读取和设置方块，以及整个区块段、声音和粒子。
---

# 世界和方块

插件用 `World` 句柄指代世界，每个已加载的维度对应一个。方块调用接受一个世界和调用方区域中的一个 `BlockPos`，方块以运行时方块状态 ID 表示，与[世界生成](worldgen.md)中相同。对于在一刻之内各项更改相互依赖的机器，原生插件可以使用 [live 实例](live-instance.md)，它能立即更改任何世界中的方块。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

宿主可以查找世界，在区域调用中读取方块和高度图，并在[生物 AI 提供者](providers.md#mob-ai)、[战斗提供者](providers.md#combat)和[方块规则提供者](providers.md#block-rules)之外的区域调用中设置方块。[权限检查](providers.md#permission-checks)两者都不能做，这些调用在其中返回 `wrong_phase`。

## 世界 {#worlds}

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `world_by_name(name)` | 某个维度 ID（如 `minecraft:the_nether`）对应的已加载世界。 | `not_found`。在宿主没有世界列表的地方返回 `wrong_phase`。 |
| `world_name(world)` | 世界的维度 ID。在世界生成调用中同样可用。 | 世界未加载时返回 `stale_handle`。 |
| `world_top_y(world, x, z, heightmap)` | 按原版的某个高度图（`HEIGHTMAP_WORLD_SURFACE` 等），某一列中最高方块上方的 Y。读取的方块与 `block_get` 相同。 | 对 `HEIGHTMAP_WORLD_SURFACE_WG` 和 `HEIGHTMAP_OCEAN_FLOOR_WG` 返回 `bad_argument`，只有正在生成的区块才保留这两种高度图。其他世界或调用区域之外的列返回 `out_of_region`。该列的区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |

## 创建世界 {#creating-worlds}

插件可以在服务器运行时创建世界、从模板克隆世界，以及保存、重置或删除世界。这些调用在全局实例中运行，需要 `dynamic_worlds` 能力。只要清单申请了该能力，服务器就会授予，除非管理员拒绝。设为 `require-trusted-plugins=true` 时，需要用 `grant` 授予，或将插件加入 `trusted-plugins`（见[能力](capabilities-and-budgets.md#capabilities)）。

每个调用只把工作加入队列，实际工作在游戏刻之外进行。请保留 `World` 句柄，并在之后的游戏刻再次查询。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `world_create(name, settings)` | 在插件的命名空间中创建一个世界，如果该名称下已有保存的世界，则打开它。返回的句柄起初处于等待状态。 | 命名空间属于其他插件时返回 `denied`。名称超过 255 字节或不能用作文件夹名、设置不是一个 NBT 复合标签、设置缺少某个键或类型错误，或者 `like` 与 `dimension_type`、`generator` 或 `seed` 同时给出时返回 `bad_argument`。设置不是单个 NBT 标签时返回 `bad_layout`。`like` 指名的世界未加载时返回 `not_found`。世界已加载或正在打开时返回 `conflict`。`source` 与其他 `storage` 一起使用时返回 `unsupported`。在加载期间、服务调用中，或在 [live 调用](live-instance.md)期间运行的事件处理函数中返回 `wrong_phase`。 |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`、`WORLD_OPEN_STATE_READY` 或 `WORLD_OPEN_STATE_FAILED`，以上一个游戏刻边界时的状态为准。失败原因记录在服务器日志中。尚未就绪的世界无法按名称查找。 | 句柄不是这类句柄，或世界已不存在时返回 `stale_handle`。 |
| `world_unload(world, save)` | 保存并卸载插件创建的世界。`save` 必须为 true。完成之前返回 `pending`：请在之后的游戏刻再次调用。 | 世界中有玩家，或仍在加载或保存区块时返回 `conflict`。不会移动任何人，因此请先将玩家传送出去，再重新调用。`save` 为 false 时返回 `bad_argument`。世界属于其他插件时返回 `denied`。无法保存时返回 `io_error`。 |
| `world_snapshot(world)` | 保存并卸载世界，然后保留它的一份副本，取代上一份。 | 与 `world_unload` 相同，另见下文。 |
| `world_regenerate(world)` | 先替换快照，再用相同设置重新生成无人的世界。按 `world_snapshot` 的方式轮询。 | 与 `world_snapshot` 相同。如果存在另一份救援日志，则返回 `conflict`。如果保存新快照后重置失败，新快照仍会保留。 |
| `world_rollback(world)` | 卸载世界并恢复快照。 | 同上。 |
| `world_delete(world)` | 卸载世界，并删除它及其快照。模板会保留。 | 同上。 |
| `world_open(name, settings)` | 在调用等待期间打开任意命名空间中的世界，不存在时会创建它。句柄立即可用。 | 世界已经打开或正在打开时为 `conflict`。`bad_argument` 与 `world_create` 相同。无法创建或读取时为 `io_error`。在加载期间、服务调用中，以及正在对世界做其他工作时（例如方块自行变化的事件中）为 `wrong_phase`。在原生插件中，以及录制或回放输入时为 `unsupported`。 |
| `world_close(world, save)` | 在调用等待期间关闭一个由插件打开的世界。没有 `save` 时，上次保存之后的更改会被丢弃。同一调用送往其他世界的玩家会先离开它。 | 世界里有玩家时为 `conflict`。主世界，以及插件没有 `whole_world` 时服务器自己的下界和末地，为 `denied`。无法保存时为 `io_error`。其他情况与 `world_open` 相同。 |
| `world_remove(name)` | 在调用等待期间删除一个未打开的世界的文件夹。 | 世界已打开或正在打开，或其文件夹中有另一个世界或链接时为 `conflict`。主世界，以及插件没有 `whole_world` 时不是由服务器创建的文件夹，为 `denied`。不存在时为 `not_found`。磁盘出错时为 `io_error`。其他情况与 `world_open` 相同。 |
| `world_move_out(name, path)` | 在调用等待期间，把一个未打开的世界的文件夹移到插件的数据文件夹中，用于创建新世界时保留旧世界的插件。 | 该路径已有内容时为 `conflict`。没有该世界或路径的上级文件夹不存在时为 `not_found`。其他情况与 `world_remove` 和 `data_folder_make` 相同。 |
| `world_clone(from, to)` | 在调用等待期间把一个世界连同区块、生物、数据和设置复制为新的名称。用 `world_open` 打开副本。已打开的世界会先保存。 | 新名称已被使用时为 `conflict`。其他情况与 `world_remove` 相同。 |

`settings` 是一个 NBT 复合标签：

| 键 | 内容 |
| --- | --- |
| `dimension_type` | 维度类型的 ID，例如 `minecraft:overworld` 或[插件自己的类型](registries.md#biomes-and-dimension-types)。 |
| `generator` | 噪声设置的 ID（例如 `minecraft:overworld`）或 `minecraft:flat`。 |
| `seed` | 一个 long。 |
| `like` | 自 API 1.11 起，可代替上面三项。一个已加载世界的名称。新世界会按它的方式生成，但不会把种子告诉插件。 |
| `flat` | `minecraft:flat` 必填，例如 `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | 噪声生成时可选的固定生物群系，例如 `minecraft:desert`。 |
| `structures` | 可选。`0b` 禁用结构生成，`1b` 启用结构生成。 |
| `storage` | 可选。默认的 `anvil`，或某个插件的[存储声明](../../../../../docs/plugins/STORAGE.md)的名称。 |
| `source` | 可选，仅适用于 `anvil`。世界尚不存在时要复制的模板名称。 |
| `snapshot` | 需要 API 1.188。旧版主机会忽略此字段。 将没有绑定提供程序的快照复制到同一命名空间中设置相同的新 Anvil 世界。 `snapshot:"vault:arena"` |
| `seamless` | 可选。设为字节 1 时，只要两个世界的维度类型相同，玩家进出就不会出现加载画面：客户端不会得知这是另一个世界，只会收到不同的区块和实体。它不会随世界保存，因此每次都要给出。尚不支持它的服务器会忽略它，玩家会看到加载画面。 |

使用 `like` 时请省略 `flat`、`biome` 和 `structures`。否则，每次打开世界时请使用相同的值。

`world_open` 适合需要在同一次调用中使用世界的代码，例如由 Java 转换来的插件，期间会占住当前刻。它不接受 `storage` 和 `source`；已保存的世界保留原来的设置，不受给出的设置影响。这些设置保存在该世界的 `data/minecraft/world_gen_settings.dat` 中，因此插件在世界关闭期间对它的修改会生效。它还支持另外八个键。当 `generator` 为 `minecraft:flat` 时，复合标签 `flat` 的内容与 `server.properties` 中的 `generator_settings` 相同；`minecraft:debug` 会生成包含所有方块状态的世界。`biome` 是使用噪声设置的世界中唯一生物群系的 ID。复合标签 `stem` 包含世界的 `type` 和 `generator`，格式与数据包中的维度相同，用来代替 `dimension_type`、`generator` 和 `flat`。`structures` 是一个字节，为 0 时世界中没有结构。`temporary` 是一个字节，为 1 时世界会在关闭时删除，若服务器崩溃则在下次启动时删除，并且 `world_load` 和 `world_unload` 都不会通知它。`made` 和 `without` 用于由插件[自己生成地形](worldgen.md#in-the-running-plugin)的世界。复合标签 `rules` 用值为 1 或 0 的字节给出 `pvp`、`spawn_mobs` 或两者，新世界会单独拥有这些值。已存在的世界或从旧世界复制来的世界保留原有的值。`older` 是插件在 26.1 之前的 Bukkit 服务器上创建的世界的名称，其文件夹位于服务器世界旁边。如果 `name` 还没有文件夹，服务器会先复制该文件夹，并且绝不修改它。这需要 `whole_world`。新世界的出生点与原版为新世界选择的位置相同，除非插件自己生成其中的部分地形；`world_look` 用 `spawn` 给出它。

已经保存过的世界只能用创建时的 `dimension_type`、`generator`、`seed` 和 `storage` 打开。所创建世界中的玩家和地形与其他世界中的一样。重启后它会从列表中消失，直到插件再次创建它，届时已保存的区块仍在。

`/duel` 打开模板 `duel` 的一份副本，就绪后插件为它设置一个较小的边界：

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

它申请 `commands`、`dynamic_worlds`、`persistence` 和 `world_write`。

### 模板 {#templates}

要克隆模板，请在 `calcite.properties` 中将 `world-templates` 设为绝对目录或相对于服务器存档目录的路径。将离线 Anvil 世界放在子目录中，并将子目录名称作为可选 NBT 字符串 `source` 传给 `world_create`。名称只能含 ASCII 小写字母、数字、`_` 和 `-`。Calcite 在 tick 线程之外复制 `region`、`entities`、`poi` 和 `data`，并在 tick 屏障发布世界。目标已存在时直接重新打开，不会覆盖。不会复制 `level.dat` 或玩家文件；维度和生成器仍由创建设置决定。

要从备份恢复，所有者可以在那里存放带日期的维度文件夹副本，例如 `daily-2026-12-30`。自 API 1.186 起，`world_template_list` 会给出它们的名称和时间，设置中的 `source_area` 只复制所需区域的区域文件，因此很大的备份也能很快打开。用 `like` 和 `source` 打开副本，用 `copy_area` 读取该区域，作为可撤销的编辑粘贴到真实世界，再用 `world_delete` 删除副本。备份中没有的区块会重新生成，因此请先确认该区域当时已被探索。仍在复制中的文件夹也会被列出，所以请先用其他名称复制，完成后再改名。该时间是 `region` 文件夹中最后一次添加或移除文件的时间，因此就地更新的备份仍保留旧时间。如果世界已存在，`source` 和 `source_area` 会被忽略，因此请先删除旧副本，或用其他名称打开新副本。

### 快照、回滚和删除 {#snapshots-rollback-and-deletion}

对于保存在插件存储中的世界，`world_snapshot`、`world_rollback` 和 `world_delete` 返回 `unsupported`。世界必须由服务器创建，无论是全新创建还是来自模板：之前就已存在的文件夹会返回 `conflict`。世界中有玩家或正忙，或者已有另一个此类操作或卸载在等待时，也返回 `conflict`。

每个操作在完成之前都返回 `pending`，因此请在之后的游戏刻再次调用同一个函数。完成后句柄即失效。请用 `world_create` 按名称重新打开世界，以获取新句柄。

返回 `io_error` 时不会丢失任何数据。未能保存的世界仍然处于打开状态。文件未能更改的世界保持原样，但已经关闭，请按名称重新打开后继续使用。原因记录在服务器日志中。如果服务器无法写入之前保存的内容（例如磁盘已满），这些调用都返回 `io_error`，直到能够写入为止。当[存储插件](../../../../../docs/plugins/STORAGE.md)拒绝保存时也是如此，直到它接受为止。

在默认的 `rescue-journal=true` 下，它们可以安全使用。删除或回滚世界之前，救援日志会先清除其中该世界的数据，因此之后即使崩溃，也不会让该世界重新出现，或将较新的区块写入其中。如果在世界的文件更改之前崩溃，世界会保持关闭时的状态。如果服务器未能移除救援日志的某个旧文件，`world_delete` 和 `world_rollback` 会返回 `conflict`，世界保持打开。下次完整保存时会再次尝试移除该文件。

为此，服务器会在 tick 线程之外重写救援日志，去掉该世界的数据。在测量所用的机器上，32 MiB 的救援日志最多需要 0.25 秒，256 MiB（默认情况下超过该大小就会合并其文件）约需 1 秒，500 MiB（大致是它的上限）需要 2 到 3 秒。CPU 和磁盘繁忙时，耗时可能是平时的数倍。完成之前，卸载另一个世界，或对它进行上述任一调用，都会让游戏刻等待。要清理多个世界时，请等一个完成后再开始下一个。

快照还会记录由哪些插件生成了该世界，回滚后由它们继续生成。如果其中某个插件不再适用，例如已不存在，或其版本不能继续旧版本，`world_rollback` 会返回 `conflict`，世界保持打开。原因记录在服务器日志中。参见[世界生成](worldgen.md#when-it-runs)。

插件自己的[已保存记录](data-and-config.md)不会随世界一起删除或回滚。世界及其区块的记录按世界名称保留，因此同名的新世界会带有这些记录。请在删除世界之前，或在新世界打开之后，移除不需要的记录。

### 存储 {#storage}

启用 `rescue-journal=true` 时，服务器会为动态 Anvil 世界写入日志，并在崩溃后先恢复其文件，插件才能再次打开它们。保存在插件存储中的世界需要该日志，没有它就无法打开。输入日志记录每次打开、卸载和文件操作的结果，回放使用这些结果，不会访问文件。

自行存储世界的插件在加载时调用 `storage_claim(target, format)`，传入一个名称和一个大于 0 的格式版本。`anvil` 和 `memory` 已被占用。`storage` 为该名称的 `world_create` 会使用它。当服务器运行该插件的某个存储调用时，`storage_current_handle` 返回已打开的存储，`storage_file_read`、`storage_file_read_at`、`storage_file_write_at`、`storage_file_replace`、`storage_file_rename`、`storage_file_remove`、`storage_file_size` 和 `storage_file_sync` 只能操作其文件夹中的文件，不能操作其他位置的文件。具体约定见[世界存储提供者](../../../../../docs/plugins/STORAGE.md)。

## 真实世界边界 {#real-world-borders}

这些调用在全局实例中运行，适用于任何已加载的世界，且只更改该世界。更改需要 `world_write`。更改会立即检查，在调用成功后的刻屏障处应用，调用失败则丢弃。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `world_border(world)` | 一个 `WorldBorderState`：中心、当前直径、正在变化到的 `target` 和 `remaining_ticks`。同一调用中先前排队的更改也包含在内。 | 世界未加载时返回 `stale_handle`。 |
| `world_set_border_center(world, x, z)` | 移动中心。 | 任一方向超过 29,999,984 时返回 `bad_argument`。 |
| `world_set_border_size(world, diameter, ticks)` | 在 `ticks` 刻内调整边界大小，为 0 时立即调整。`40.0, 600` 会在 30 秒内将其缩小到 40 格。 | 直径不在 1 到 59,999,968 之间，或刻数为负时返回 `bad_argument`。 |

与[虚拟边界](virtual-objects.md#camera-and-border)不同，真实边界会阻挡玩家并对其造成伤害。

## 游戏特性 {#game-features}

`world_game_features(world)` (API 1.135)

列出已加载世界中启用的游戏特性。 用 `calcite.worlds.game_features(ctx, world)` 检查 `minecraft:minecart_improvements` 等实验性特性。`has_feature` 检查宿主的功能。 其调用范围和错误与 `world_state` 相同。

## 规则、时间和天气 {#rules-time-and-weather}

以下调用可从区域或全局实例读取任何已加载的世界，不需要任何能力。它们随 API 1.23 加入。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `world_state(world)` | 一个 `WorldState`：时钟的 `time`、所处的天数 `day`、一天的长度 `day_length`、月相 `moon_phase`、难度 `difficulty`，以及表示下雨、打雷、PvP、生物生成等的 `WORLD_FLAG_` 位。 | 世界未加载时返回 `stale_handle`，仍在打开时返回 `pending`，未能打开时返回 `io_error`。句柄不是世界的句柄时返回 `bad_handle`。插件加载期间返回 `wrong_phase`。 |
| `world_game_rule(world, rule)` | 规则的值，与 `/gamerule` 显示的一致：`true`、`false` 或数字。插件为该世界设置过 `pvp`、`spawn_mobs` 或 `natural_health_regeneration`，或在插件创建的世界中用 `/gamerule` 设置过时，返回该世界自己的值。 | 同上，服务器没有该规则时还会返回 `not_found`。 |

两者都已反映同一次调用中通过下面的调用所做的更改，但月相要在新时间应用之后才会变化。`WORLD_FLAG_TIME_RUNNING` 在 `/tick freeze` 期间保持不变。`calcite.worlds` 用它们回答常见的问题：

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

其中任何一项改变时，[`"world_state_change"` 和 `"game_rule_change"`](events.md#world) 会通知插件。

更改它们的调用在全局实例中运行，适用于任何已加载的世界，需要 `world_write`，并在调用成功后的刻屏障处应用：

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | 玩家在该世界中能否互相伤害。 | `stale_handle`。 |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | 覆盖自然回血规则，空字符串恢复继承。 | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | 设置警告距离、警告时间、安全距离和每格伤害。 | `bad_argument` |
| `world_set_spawning(world, enabled)` | 生物是否在该世界中生成。 | `stale_handle`。 |
| `world_set_difficulty(world, difficulty)` | 0 为和平，1 为简单，2 为普通，3 为困难。 | 其他数字返回 `bad_argument`。 |
| `world_set_time(world, ticks)` | 设置该世界的默认时钟。此后该世界有自己的时间，在其中运行的 `/time` 也会改变它。 | 刻数为负时返回 `bad_argument`。世界没有时钟时返回 `unsupported`。 |
| `world_set_weather(world, weather, ticks)` | 0 为晴天，1 为下雨，2 为雷暴，持续指定的时长。会触发 `"weather_change"`。 | 其他数字，或时长小于 1 时返回 `bad_argument`。世界没有天气时返回 `unsupported`。 |
| `world_set_biome_remap(world, pairs)` | 自 API 1.178 起，让玩家看到其他群系，而不修改保存的区块。`pairs` 是小端 `u32` 对：群系 ID 和要显示的 ID，最多 65,536 字节。新表会取代该世界的旧表，包括其他插件的表。需要 `virtual`，不需要 `world_write`。 | 长度不对、字节过多或 ID 越界时返回 `bad_argument`。 |
| `world_clear_biome_remap(world)` | 自 API 1.178 起，如果表是由本插件设置的，则恢复真实群系。需要 `virtual`，不需要 `world_write`。 | |

### 虚空伤害 {#void-damage}

从 API 1.148 开始，可通过 `world_void_damage(world)` 读取规则，并通过 `world_set_void_damage(world, enabled, amount, offset)` 修改。只有持有 `world_write` 的全局实例或全世界实例才能修改。更改在刻边界生效，直到世界卸载。

伤害阈值等于世界最低建筑高度加上 `offset`。负值表示阈值位于最低建筑高度下方，默认值为 `-64`。生物低于该阈值时，默认受到 4 点伤害。正伤害仍会摧毁盔甲架。偏移量和伤害必须为有限值，伤害不能为负数。关闭伤害时会保留其他值。该规则不影响物品或投射物的消失时机。

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### 时钟和时间轴 {#clocks-and-timelines}

用 `calcite.clocks` 准备数据包文件。将下面的第一个 JSON 值保存为 `data/market/world_clock/bell.json`，第二个保存为 `data/market/timeline/day.json`。时钟文件包含一个空对象，运行时间由服务器管理。`add_marker` 的最后一个参数让 `market:open` 出现在命令建议中。

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` 和 `Timeline.live` 读取已选数据包中的文件。已有 JSON 可用 `Timeline.read` 读取。同一时钟下的标记键必须唯一。标记必须位于周期结束之前，轨道的最后一个关键帧则可以恰好位于周期终点。如需一次性标记，将 `period_ticks` 设为 `none`。向 `occurs_at` 和 `resolve_to` 传入驱动该时间轴的时钟刻数。`WorldState.time` 只适用于世界的默认时钟。若当前时刻正好位于重复标记处，`resolve_to` 会向前推算一个完整周期。

加载数据包后，将 `market_day()` 返回的第二个 JSON 值作为 `file` 传入。即使这个世界使用其他默认时钟，`Timeline.sample` 也会读取 `market:bell`。当时钟走到第 100 刻时，示例返回 1300，即下次开市的绝对刻数。暂停和变速会影响到达该时刻所需的实际时间。

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

在 `RegionCtx`、`ServerCtx`、`GlobalCtx` 或 `LiveCtx` 中调用 `default_clock(ctx, world)`（ABI `world_clock`） 时，如果世界没有默认时钟，就会返回 `none`。若指定名称的时钟不存在，`WorldClock.state` 和 `Timeline.sample` 会报告 `not_found`。`ClockState` 包含时钟名称 `name`、整刻数 `ticks` 和不足一刻的小数部分 `fraction`。`is_default` 表示该时钟是否为默认时钟，`own_clocks` 表示世界是否有独立的一组时钟。`rate` 是配置的速率。`paused` 为真或 `advance_time` 为假时，`shown_rate()` 返回零。

可以在 `RegionCtx` 中对本区域的玩家调用 `PlayerSky.read(ctx, player)`（ABI `player_sky`），也可以在 `ServerCtx` 或 `LiveCtx` 中调用。结果包含已生效的个人设置和本次回调已加入队列的修改。`mode` 和 `ticks` 只能固定或偏移默认时钟的时间。`clock` 给出服务器将发送的值，没有默认时钟时为 `none`。实际显示由客户端决定。`weather` 是玩家的天气设置（`-1` 表示跟随世界），`has_weather` 表示世界是否支持天气。

## 在传送前查看某个地点 {#looking-at-a-place-before-a-teleport}

`block_get` 只能看到调用区域。以下调用可以从区域或全局实例查看任何已加载的世界，因此插件可以先找到安全的位置，再传送玩家：

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `terrain_request(world, x, z)` | 请求服务器在调用成功后加载方块 `x`、`z` 所在的区块。不会移动任何人。再次请求同一区块没有额外开销。需要 `world_write`。 | 所有插件合计持有的区块达到 `plugin-terrain-tickets`（默认 16）个后返回 `budget_exceeded`。在加载期间或服务调用中返回 `wrong_phase`。 |
| `terrain_request_batch(world, chunks)` | 一次请求 1 到 16 个区块，重复项也计入总数。服务器要么接受整批请求，要么全部拒绝。加载时可能会生成地形。 | 数量或坐标无效时返回 `bad_argument`。新增区块票或批次会超出上限时返回 `budget_exceeded`。 |
| `terrain_top_y(world, x, z, heightmap)` | 该列中最高方块上方的 Y。 | 区块完全加载之前返回 `pending`。对于只有正在生成的区块才有的两种高度图，返回 `bad_argument`。 |
| `terrain_block_get(world, pos)` | 该位置的方块状态。 | 区块完全加载之前返回 `pending`。位置在世界上方或下方时返回 `bad_argument`。 |

请在一个游戏刻请求，在之后的游戏刻读取。切勿在调用中等待。区块加载完成 `plugin-terrain-ready-ticks` 刻（默认 100）后，服务器会释放它。这两项设置都在 `calcite.properties` 中。X 和 Z 的范围从 -30,000,000 到 30,000,000，不包括 30,000,000。

从 API 1.154 起，请声明 `world_write` 和 `events`，并先订阅 [`"terrain_result"`](events.md#world)。在游戏刻内，通过区域、全局或服务器调用发出请求。两个轴都使用**区块坐标**，范围为 `-1875000` 到 `1874999`，含两端。`calcite.terrain` 中的 `request` 接受由 `TerrainChunk` 坐标对组成的列表。`request_area` 包含两个角所在的区块，逐行按 X 递增的顺序遍历，每行结束后再递增 Z。下面的示例请求以原点为中心的 9 个区块。

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

保存返回的正数请求编号。区块票与 `terrain_request` 共用额度。对于新票，服务器最多检查地形 101 次。世界暂停时，连续检查可能具有相同的刻数。默认情况下，重复请求使用原有票的剩余时间。向 `request` 或 `request_area` 传入 `renew: true`，可为已就绪的区块重新计算 `plugin-terrain-ready-ticks`。加载期限不变。票数超过上限时暂停续期。旧版服务器会对此选项返回 `bad_argument`。等待投递结果的批次每个插件最多 8 个，整个服务器最多 256 个。世界正在打开时返回 `pending`，打开失败时返回 `io_error`。区块票上限由整个服务器共用，一个插件就可能用完。每次请求少量区块，返回 `budget_exceeded` 后稍后再试。已就绪的区块会保持加载，直到结果送达，之后通常再保留 20 个游戏刻。如果插件在此之前重新加载，就不会收到结果，需要重新请求。

未订阅、加载或关闭期间，以及在实时调用、提供者调用、服务调用或补全建议调用中请求时，都会返回 `wrong_phase`。如果命令报告失败，即使请求已经返回编号，服务器也会丢弃整批请求。

## 方块 {#blocks}

写入接受 [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate) 标志，与原版的 `setBlock` 相同。常用值为 `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`。写入需要 `world_write`。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `block_get(world, pos)` | 某个位置的方块状态，取自调用运行时的世界。在 `mob_ai` 的 `sense` 中是本游戏刻任何实体移动之前的状态，在 `act` 中是该生物回合开始时的状态，包含之前的回合所做的更改；在 `combat` 调用中是攻击时的状态。世界上方和下方是 `minecraft:void_air`。 | 其他世界或调用区域之外的位置返回 `out_of_region`。所在区块未完全加载时返回 `not_found`。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |
| `block_set(world, pos, state, flags)` | 在调用成功之后设置某个位置的方块状态，与原版的 `setBlock` 使用 `flags` 时相同。参见[方块何时被设置](#when-blocks-are-set)。 | 位置在世界上方或下方、状态不存在或标志未知时返回 `bad_argument`。其他世界或调用区域之外的位置返回 `out_of_region`。所在区块未完全加载时返回 `not_found`。一次调用（包括其服务）超过 32,768 个方块时（在 `server` 作用域中为 262,144 个）返回 `budget_exceeded`。未加载的世界返回 `stale_handle`。在 `mob_ai`、`combat` 或 `block_rules` 调用或权限提供者的调用中返回 `wrong_phase`。 |
| `block_conditions(world, pos)` | 此位置的方块状态、生物群系、温度、降水量和窒息判定。 | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | 为距离为 7 的非持久树叶安排一次自然刻。检查、预算和顺序与 `block_set` 相同。成功仅表示请求入队。执行时跳过状态已变的位置、其他方块、有支撑或持久的树叶以及受保护的位置。遵循正常的刻和掉落规则。如果在区块进行随机刻期间请求，则在其结束后执行。 | 与 `block_set` 相同。 |
| `blocks_read(world, box)` | 某个 `BlockBox` 内的所有方块状态（包括两个角），以小端序 `u32` 按先 Y、再 Z、再 X 的顺序排列，X 变化最快。最多 4,096 个方块，例如 16×16×16 的立方体。每个方块与 `block_get` 读取的相同。 | 超过 4,096 个方块或某条边方向颠倒时返回 `bad_argument`。其他世界或框延伸到调用区域之外的区块时返回 `out_of_region`。框内某个区块未完全加载时返回 `not_found`，不读取任何内容。未加载的世界返回 `stale_handle`。在权限提供者的调用中返回 `wrong_phase`。 |
| `blocks_write(world, box, states, flags)` | 按相同顺序设置框内的所有方块状态，每个方块的设置方式与 `block_set` 相同。最多 4,096 个方块。 | 超过 4,096 个方块、某条边方向颠倒或状态不是每个方块 4 字节时返回 `bad_argument`。`block_set` 对其中任一方块会给出的拒绝都会拒绝整个框，什么都不会设置。 |
| `block_entity_nbt_read(world, pos)` | 方块实体的 NBT，与 `/data get block` 显示的相同。 | `out_of_region`、`not_found`。 |
| `block_entity_nbt_merge(world, pos, nbt)` | 将 NBT 合并到方块实体中，与 `/data merge block` 相同，并发送给客户端。 | `out_of_region`。该位置没有方块实体时返回 `not_found`。字节不是单个 NBT 标签时返回 `bad_layout`，标签不是复合标签时返回 `bad_argument`。对于原版只允许管理员设置数据的方块（命令方块、讲台、告示牌、悬挂式告示牌、刷怪笼和试炼刷怪笼），没有 `console` 时返回 `denied`。超过 1 MiB 时返回 `budget_exceeded`。 |
| `container_set_loot_table(world, pos, table, seed)` | 像 `/data merge block` 一样，为本区域内已加载的容器方块设置尚未生成的战利品表和种子。需要 `world_write`。可以在同一次调用中先用 `block_set` 放置容器，再调用此函数。种子为零时使用常规随机源。 | 战利品表 ID 无效或方块不支持战利品表时返回 `bad_argument`。 |

### 方块所在位置的生物群系、气候与窒息判定 {#biome-climate-and-suffocation-at-a-block}

从 API 1.144 起，`RegionCtx` 和 `ServerCtx` 可以从已完整加载的区块中读取 [`BlockConditions`](api/types.md#blockconditions)。`ChunkView.biome` 沿每个轴每隔 4 个方块取样一次。`block_conditions` 读取精确坐标处已确定的生物群系，包括 `fillbiome` 所做的更改。在待处理的写入生效前，区域调用读取的是当前方块。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` 会考虑此世界的海平面。读取成功时，`downfall` 也可能为零。缺少气候数据会返回 `not_found`。`suffocating` 依据方块当前的窒息规则进行判定，包括潜影盒盖子的开合状态。实体是否受伤还取决于自身的位置和免疫能力。如果服务器调用在写入后收到 `conflict`，请在更改生效后重新读取。

### 已放置的旗帜 {#placed-banners}

`placed_banner_layers` 按顺序读取立在地上或挂在墙上的旗帜的 `BannerLayer` 列表。没有图案的旗帜会返回空列表。`set_placed_banner_layers` 需要 `world_write` 权限，只替换图案。传入 `[]` 即可清除所有图案。名称、底色和朝向保持不变。

如果列表非空，SDK 会在将 `block_entity_nbt_merge` 加入队列前使用物品编解码器检查整个列表，包括数据包中的命名图案。物品栏不会发生变化。修改后的旗帜数据总量不能超过 1 MiB 的读取上限。在区域调用成功结束前，同一次调用中读到的仍是原来的图层。后续替换可能覆盖这次修改。用 `block_set` 放置的旗帜要到下一次调用才能设置图案。该位置没有方块实体时返回 `not_found`，是其他类型的方块实体时返回 `bad_argument`。如果在写入前换成了另一面旗帜，图案会写到那面旗帜上。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## 方块数据和方块面 {#block-data-and-faces}

`BlockFace.relative` 按方块网格计算步数，坐标溢出时返回 `none`。只有方块的六个面才有对应的轴（`axis()`）和编号（`id()`）。本例将指定方块上方的橡木楼梯变为含水状态，同时保留其形状和朝向。

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

使用 `BlockData.parse` 时，服务器会补全默认值。`matches` 只检查模式中明确写出的属性。`merge` 要求使用从文本解析出的同种方块的模式，并且只应用明确写出的属性。`text(true)` 会省略未指定的默认值。从世界读取、编辑、合并或变换后的方块不再是模式：它只匹配完全相同的状态，`merge` 也会拒绝它。`transform` 对单个状态调用 `blocks_transform`。只有 `place` 会更改世界，它和 `block_set` 一样需要 `world_write` 权限。

## 信标 {#beacons}

`Beacon.read` 在当前区域内读取一次状态快照。通过服务器上下文读取时需要 `whole_world`。读取不会改变菜单或支付物品。`tier` 是上次测得的金字塔层数，取值为 0 到 4。刚加载时层数为 0。光束被遮挡后，原来的层数可能保留。即使金字塔后来变矮，`primary` 和 `secondary` 仍保留所选的 `BeaconPower` 值。缺少方块实体时返回 `not_found`，类型不符时返回 `bad_argument`。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` 显示信标发出脉冲时会提供的效果。它无法判断光束是否畅通，也无法确定谁获得了效果。层数为零或未选择主效果时返回空列表。只有四层时才会使用第二个选择。重复选择主效果会使 `amplifier` 从 0 升至 1。不同的次要效果排在主效果之后。每种效果持续 `ticks` 个游戏刻。`Beacon.decode(bytes)` 读取单个已保存的 `minecraft:beacon` 复合标签，大小上限为 1 MiB。缺少或不受支持的能力对应 `none`。缺少 `Levels` 时按零处理，层数无效时返回 `bad_layout`。

## 已保存的机器状态 {#saved-machine-state}

`Machine.read` 在当前区域中读取一次已保存的方块实体，也可以在服务器上通过 `whole_world` 读取。菜单和物品栏保持不变。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` 适用于熔炉、高炉和烟熏炉。`progress` 包含剩余燃烧时间、已用烧炼时间和两者的总时间，单位为游戏刻。`fuel_speed` 取决于当前燃料。`recipes_used` 按配方 ID 保存使用次数，直到取出产物。值为零和缺少键是两种情况。
- `HopperState.cooldown` 为正时会延迟物品传输。新漏斗的值可能是 −1。`Crafter` 提供动画剩余的游戏刻数、触发标志和按行排列的九个槽位的禁用状态。只有值为 1 时 `triggered` 才为真。`disabled_slots` 中重复或越界的索引会被忽略。已有物品的槽位保持启用。
- `Jukebox` 保存唱片 ID 和播放列表中的位置（缺失时为 −1）。`elapsed` 是已保存的游戏刻数。零表示歌曲刚开始播放。停止播放后，唱片可以留在唱片机中而没有计时记录。没有唱片时会忽略 `ticks_since_song_started`。
- `Hive` 包含蜂箱或蜂巢中所有已保存的住客、各自的实体 ID 和计时数据，以及可选的花朵位置。仅凭最短停留时间无法确定蜜蜂何时飞出。`flower_pos` 可以是数值列表或数组。

`Machine.decode(bytes)` 读取一个大小不超过 1 MiB 的已保存 NBT 复合标签。不支持的方块实体会返回 `bad_argument`，字段格式错误会返回 `bad_layout`，数据过大会返回 `budget_exceeded`。后续版本可能会增加更多 `Machine` 类型。

## 方块的性质 {#what-a-block-is-like}

以下调用返回某个方块状态本身的性质，与放置位置无关，原版方块和插件自己的方块都适用。它们随 API 1.39 加入，不需要世界，也不需要任何能力，插件加载完成后可在所有作用域中使用。只有存储调用、世界生成提供者的 `init` 和 `shutdown`，以及[操作记录事件](events.md#blocks-items-and-inventories)的处理函数会返回 `wrong_phase`。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `block_info(state)` | 一个 [`BlockInfo`](api/types.md#blockinfo)：方块、硬度和爆炸抗性、发出和阻挡的光、流体和方块实体、燃烧特性、稳固的面、活塞对它的作用、放置它的物品、滑度、在地图上的颜色，以及表示实心、可替换、会下落、需要工具等的 `BLOCK_FLAG_` 位。 | 数字不是方块状态时返回 `bad_argument`。加载期间返回 `wrong_phase`。 |
| `block_shape(state, kind)` | `BLOCK_SHAPE_KIND_COLLISION` 返回碰撞箱，`BLOCK_SHAPE_KIND_OUTLINE` 返回玩家指向的轮廓。每个框 48 字节，形状为空时不返回任何框。 | 同上，其他种类返回 `bad_argument`。 |
| `block_traits(state)` | 从 API 1.176 起，返回方块对活塞的要求、它的声音，以及哪些面能支撑灯笼或铁轨。 | 与 `block_info` 相同，数据包读取之前也返回 `wrong_phase`。 |

`calcite.blocks` 可替你读取这些结果。`breakable`、`burns`、`waterlogged`、`pushable`、`has(info, flags)` 和 `sturdy(info, face)` 接受一个 `BlockInfo`。`collision(ctx, state)` 和 `outline(ctx, state)` 返回 `ShapeBox` 列表，`top(boxes)` 返回它们的最高处。

火和熔岩要分开判断。`catches_fire(info)` 表示火能否蔓延到方块，`burns_away(info)` 表示火能否将其烧毁。含水方块两者都不会发生。`lit_by_lava(info)` 表示附近的熔岩能否将其点燃。熔岩能点燃箱子，但火不会蔓延到箱子；干草捆会燃烧，但熔岩不会点燃它。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` 同时读取 `block_info` 和 `block_traits`。`reaction` 是方块对活塞的要求，`info.push` 是活塞对它的实际作用。箱子没有特别要求，但由于有方块实体，仍然不会移动。`supports(face, support)` 说明某个面能否支撑拉杆、灯笼或铁轨。`sounds` 是已加载的数据包为该方块设定的声音。

返回的是方块自身的形状，不考虑周围的情况。在世界中，花、竹子、滴水石锥等少数方块会稍微偏离中心，潜影盒、移动中的活塞、脚手架和细雪的形状会随其内容或查询者而变化。方块在世界中某处的形状，请参阅[放置在世界中的方块](#a-block-where-it-stands)。

首次使用这些调用时，服务器会计算所有状态，且只计算一次。这段时间不计入插件的 tick 预算。

### 方块名称 {#block-names}

`calcite.item_names` 中的 `block_name(ctx, state)` 以文本形式返回玩家所见的方块名称，每个客户端都用自己的语言显示。需要 API 1.176。

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

不要用方块 ID 拼出翻译键。墙上的火把、告示牌、头颅和旗帜使用立着的那种方块的名称，而客户端根本没有墙上旗帜的文本。[`id_translation_key`](api/id.md#id_translation_key) 返回方块、物品或实体类型的正确键。

插件方块的键位于插件的命名空间中，例如 `smith:deco/lamp` 对应 `block.smith.deco.lamp`，可由资源包翻译。没有翻译时，玩家看到的是各单词首字母大写的路径 `Deco Lamp`。

### 兴趣点 {#points-of-interest}

从 API 1.120 起，`calcite.blocks` 中的 `point_of_interest(ctx, state)` 返回 `PointOfInterest` 或 `none`。红色床的床头对应的 `kind` 为 `minecraft:home`。床尾和稻草床没有兴趣点。无论模板有没有兴趣点，插件的方块目前都没有。以后的版本可能会允许它拥有兴趣点。

钟的 `kind` 为 `minecraft:meeting`，`max_tickets` 为 32，`valid_range` 为 6 格。生物占用名额后，上限保持不变。蜂箱是上限为零的兴趣点。此函数将 `block_poi(state)` 返回的 `not_found` 转为 `none`，其他错误照常传递。与 `block_info` 一样，它无需指定世界或申请权限。

### 流体高度 {#fluid-height}

`FluidState.of(info)` 直接读取 `BlockInfo`，无需调用服务器。在不含流体的方块中，`entry` 为 `none`，`amount` 为 0。流体源（`source`）和下落中的流体的量都是 8。可以用 `is_falling()` 判断流体是否正在下落。

`own_height()` 将流体的量换算为高度，每单位相当于方块高度的九分之一。如果正上方的方块中有相同的流体，`height(above)` 返回 1，否则返回当前方块中流体自身的高度。流体源及其流动状态共用同一个注册表条目。含水方块中的水也算作水。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### 流体的流向 {#fluid-current}

从 API 1.119 起，`block_fluid_current(world, pos, state)` 给出流体在某处的流动方向，也就是它在那里推动实体的方向。结果是长度为 1 的向量，方块没有流体或流体静止时为零向量。它不表示推力的大小。传入 `block_get` 的结果可获取该处当前的流向，也可以传入其他状态来试算。落差会使水流偏向一侧，墙壁会使下落的水沿墙向下流动。

相邻方块只计入已生效的变化。在服务器作用域中，`block_get` 能看到本次调用刚放置的方块，但流向仍是放置之前的。

状态或高度无效时返回 `bad_argument`，跨越区域边界时返回 `out_of_region`，相邻区块未加载或正在卸载时返回 `not_found`，在提供者的调用或权限检查中返回 `wrong_phase`。

### 放置在世界中的方块 {#a-block-where-it-stands}

从 API 1.176 起，这些调用可以在区域或服务器作用域中读取某个位置上的方块。它们从不加载区块，也不会把缺失的区块当作空气。在权限检查或 `mob_ai` 调用中，它们返回 `wrong_phase`。

| 调用 | 返回 | 失败情况 |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | `state` 在该处会有的框，格式与 `block_shape` 相同。花会偏离中心，潜影盒的开启程度与该处的潜影盒相同。 | 状态、种类或高度不存在时返回 `bad_argument`。区块未完全加载或正在卸载时返回 `not_found`。在调用区域之外返回 `out_of_region`。 |
| `block_ray(world, pos, from, to, blocks, fluids)` | 线段在何处、从哪一面命中这一个方块及其流体，较近的在前。中间的方块不会阻挡它。 | 同上，对本次服务器调用刚放置的方块返回 `conflict`。 |
| `block_signals(world, pos)` | 它六个面上的红石信号，以 [`BlockSignals`](api/types.md#blocksignals) 返回。 | 3 格内的任何区块都可能导致 `not_found` 或 `out_of_region`。插件的 `block_rules` 决定附近的能量时返回 `conflict`。 |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck) 位：`state` 能否留在该处，以及是否会使人窒息。 | 1 格内的任何区块都可能导致 `not_found` 或 `out_of_region`。 |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` 依据碰撞箱，`bounding_box` 依据轮廓。打开的栅栏门有框，但不会挡住任何人。`collision_at` 和 `outline_at` 以世界坐标给出所有框。

对于每个面，`Signals` 给出那里的方块给予此方块的信号（`received`）、对它的直接充能（`direct`）、此方块给予该面的信号（`given`）以及那里红石粉的强度（`dust`）。`power()` 是给予它信号的红石粉中最强的强度；如果只有其他来源给予信号，则为 15。同一次调用中先前放置的方块还不算在内，`block_check` 也是如此。

`Ray.on_block` 检查一个方块。`Ray.first_loaded` 最多经过 `limit` 个方块，默认 256 个，并在第一个无法读取的方块处失败，因此命中点绝不会在空缺之后。如果线段经过的方块超过 `limit` 个，则在读取任何方块之前就以 `bad_argument` 失败。live 实例改用 `Ray.first_block` 和 `Signals.live`。在服务器作用域内，射线会穿过本次调用移除的方块。遇到本次调用设为非空气状态的方块时，在改动生效前，搜索会停止并返回 `conflict`。

## 读取告示牌 {#reading-signs}

`Sign.read(ctx, world, pos)` 可读取当前区域内已加载的告示牌或悬挂式告示牌。在服务器作用域中需要 `whole_world`。`Sign.decode(ctx, bytes)` 可在任何 `Ctx` 中读取单个已保存的复合标签，大小上限为 1 MiB。快照包含 `hanging`、`waxed` 和 `allow_op_features`。正面 `front` 和背面 `back` 分别提供染料颜色 `color`、发光状态 `glowing`、四行 `messages` 以及可选的 `filtered_messages`。每行都保留原始组件 `component` 和纯文本 `plain`。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

在 `player_sign_command` 中，`SignView.for_command` 会在执行每条命令前重新读取玩家点击的一面。先前的命令可能已更改告示牌。如果告示牌已被移除，调用会返回 `none`，其余命令仍可继续执行。事件不包含玩家的文本过滤偏好。保存的标志不会授予权限，修改命令仍需 `console`。

`Sign.filtered_side(front)` 可从快照中取得同样的视图。`filtered_lines` 始终包含四行。`has_filtered_copy` 仅在这一面存在有效的 `filtered_messages` 列表时为真。如果列表缺失或格式有误，四行文本都取自这一面的 `messages`。

## 营火 {#campfires}

`Campfire.read` 在当前区域内一次读取普通营火或灵魂营火的数据。通过服务器上下文读取时需要 `whole_world`。物品编解码器会检查每个物品堆。用 `slots` 查看全部四个位置，或用 `slot(index)` 检查索引是否在 0 到 3 之间。空位的 `item == none`，但 `elapsed` 和 `total` 仍可能保留游戏刻数。编辑快照中的 `ItemEdit` 不会改变方块。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` 接受单个已保存的 `minecraft:campfire` 复合标签，大小上限为 1 MiB。`Items` 可以省略，也可以只列出有物品的位置。每个物品堆的 `Slot` 必须是 0 到 3 之间互不重复的字节值。`CookingTimes` 和 `CookingTotalTimes` 中缺失的值按零计算，每个数组只取前四个整数。其他类型的方块实体会返回 `bad_argument`，位置或时间格式错误会返回 `bad_layout`。方块和物品的错误会原样返回。

## 酿造台 {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` 在当前区域内或具有 `whole_world` 权限的服务器上下文中一次读取菜单的四个计数器。下例中的第一组数值表示剩余时间和总时长，单位为游戏刻。第二组表示剩余燃料次数和上次补充燃料时获得的总次数。燃料槽中可能还有尚未使用的物品。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

触发 `brew_start` 时，酿造台已消耗一次燃料。对预计时长的修改会在各处理函数返回后生效。触发 `brew` 时还剩一个游戏刻，此刻可能发生的燃料补充和原料消耗都尚未执行。

`BrewingStand.decode(bytes)` 接受一个已保存的 `minecraft:brewing_stand` 复合标签，大小上限为 1 MiB。`ticks_left` (`BrewTime`)、`total_ticks` (`total_brew_time`)、`fuel` (`Fuel`) 和 `total_fuel` 对应的值缺失时，默认值依次为 0、400、0 和 20。新放置的酿造台在首次酿造和首次添加燃料之前，两个总量都保存为 0，因此做除法前请先检查。非数值计数器返回 `bad_layout`，其他方块实体返回 `bad_argument`。

## 方块何时被设置 {#when-blocks-are-set}

调用的写入不会在调用运行时设置。宿主在调用发出每个写入时检查它，并把它与调用一起保留。只有成功的调用才会设置它的方块：返回错误、发生故障或超时的调用一个也不设置，而同一步骤中在它之前的调用仍会设置自己的方块。

方块在发起调用的步骤结束时设置。一个步骤是一条命令、一个数据包及其引发的事件、一次补全建议的回复、一名玩家离开，或一个方块或实体的一次刻。玩家进入游戏时，其加入单独是一个步骤。一刻分三个步骤为玩家运行回调，顺序如下：已完成的 I/O、刻开始时送达的消息、尚未回调的加入以及 `tick_start`；全局刻及其全局消息和任务；然后是该刻到期的其他消息和任务。后面的步骤能看到前面步骤设置的方块，但一个任务看不到同一步骤中到期的另一个任务设置的方块。方块按调用发出写入的顺序设置，排在该步骤此前已排队的内容之后。设置方块所引发的内容随后逐轮进行：邻居更新、方块回调，以及它们发出的写入。超过 512 轮的链在那里停止，服务器会记录跳过了多少个方块。设置方块和它引发的回调各占一轮，所以如果回调设置的方块会再次引发该回调，它大约重复 256 次。

世界和连接处理完毕后，`tick_end` 的处理函数构成单独的步骤。全局处理函数结束后，排队的写入会一起生效。

对于与方块有关的事件，处理函数对方块所做的更改会在服务器继续处理该事件之前生效。这些事件是 `block_break`、`explosion_blocks`、`sign_change`、`player_interact_block`、`player_hit_block`、`bucket_use` 和 `block_harvest`。如果 `block_break` 的处理函数在被破坏的方块处放置了另一个方块，被破坏并掉落物品的就是这个新方块。如果放置的是空气，则不会掉落任何物品。

因此，调用本身和同一步骤中在它之后运行的处理函数都读不到它的写入：紧接在 `block_set` 之后的 `block_get` 返回旧状态。宿主无法在写入设置之前展示它，因为 `setBlock` 留下的结果可能与请求的状态不同。在空中设置的沙子会落下，下方没有东西的火把会掉落，方块的 `onPlace` 也可能改变它。只在调用成功之后才设置方块，也意味着中途失败的调用会让世界保持原样。

## 试炼刷怪笼和宝库 {#trial-spawners-and-vaults}

`TrialSpawner.read` 和 `Vault.read` 各自读取当前区域中已加载的方块及其保存的方块实体。在服务器上下文中读取需要 `whole_world`。`phase` 和 `ominous` 来自方块。快照只包含这两项、时间和范围，不会返回玩家列表或奖励。

`cooldown_ends_at`、`next_mob_spawns_at` 和宝库的 `state_updating_resumes_at` 都是以游戏刻为单位的绝对时间。零表示未设置。计算各个截止时间时，请向 `ticks_until` 传入同一个 `server_tick()` 值。时间已过时返回零。仅凭时间无法预测生物生成或奖励发放。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

刷怪笼的 `target_cooldown_length` 默认为 36,000 游戏刻，`required_player_range` 默认为 14 格（1–128）。宝库的 `activation_range` 和 `deactivation_range` 分别默认为 4 格和 4.5 格。使用 `decode(state, bytes)` 时，传入同一游戏刻中相互匹配的 `BlockData` 和完整的存档标签，标签上限为 1 MiB。类型不匹配时返回 `bad_argument`，时间或范围无效时返回 `bad_layout`。

### 刷怪笼设置 {#spawner-settings}

使用 `calcite.spawners` 编辑快照。`SpawnerSettings.read` 读取普通刷怪笼。`decode(bytes)` 需要完整的存档标签，其 ID 为 `minecraft:mob_spawner`。延迟为 `-1` 时会重新抽取。玩家范围为 `0` 时不会激活，负数表示不检查距离。

`TrialSettings.read` 分别保留 `normal` 和 `ominous` 设置。`TrialConfig.Named` 保留注册表键。`TrialConfig.Inline` 包含生成规则和带权重的奖励。`targets(additional_players)` 计入首位玩家以外的玩家后再向下取整。本例只为内嵌的不祥配置准备更改。

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

读取时会检查字段类型，因此你可以修复存档中的异常值。`patch()` 只校验并返回与初次读取时不同的字段。没有改动时返回空复合标签。修改列表会替换整个列表，保留下来的条目仍带有原来的额外字段。

在同一次回调中，对刚读取的方块调用 `block_entity_nbt_merge`，将更改加入队列。需要同时拥有 `world_write` 和 `console` 权限。服务器会检查方块并应用自身的保存规则。每次合并完成后，先重新读取方块，再进行下一次编辑。

对于两种刷怪笼，更改 `potentials` 都不会改变已经选中的生物。合并无法删除键。如果替换普通刷怪笼的 `next_spawn` 会丢失规则、装备或其他数据，`patch()` 会返回 `bad_argument`。此时可以替换 `potentials` 并设置 `delay = -1`，让刷怪笼在激活时重新抽取。`SpawnPotential.of` 只检查 ID 的格式，不会查找对应的生物。试炼刷怪笼的冷却时间和玩家检测范围为只读。

## 恢复更改 {#restoring-changes}

API 1.5 新增 `world_restore(world, plan)`，用于撤销一组相关的更改，例如被破坏的箱子、它散落的物品以及玩家从中捡起的物品。只有当方块、物品和槽位仍然是计划所预期的内容时，它才会更改它们。否则它会报告冲突，什么都不更改。

要[核对状态后恢复](inventories.md#inventory-recovery)，请配对使用 `Recovery.world` 和 `Recovery.set_block`、`Recovery.held` 和 `Recovery.set_held`，或 `Recovery.entity` 和 `Recovery.invert_entity`。请传入完整快照。如果目标尚未加载或无法安全执行逆操作，服务端可以拒绝请求。检查每个方块回执中的 `status` 和 `durability`。不同世界的记录独立提交。

该调用需要 `world_write` 和 `action_audit`（设为 `require-trusted-plugins=true` 时，后者需要管理员[授予](events.md#events-that-need-another-capability)），还需要一个 `"world_restore_result"` 处理函数，结果只会送到那里。请从区域调用中发起它，例如命令或任务。[操作记录事件](events.md#blocks-items-and-inventories)的处理函数无法发起它，因此请用 `data_write` 保存它们的记录，之后再据此构建计划。

计划是一个 NBT 复合标签：

| 键 | 内容 |
| --- | --- |
| `key` | 可选的 Long，会在结果中返回。 |
| `flags` | 可选的方块 `BlockUpdate` 标志，为 Int。必须包含 `BLOCK_UPDATE_SUPPRESS_DROPS` 和 `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`，因此计划替换的容器不会散落任何东西。默认值另加 `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`。 |
| `blocks` | 要设置的方块。每项包含 `pos`（三个整数）、`expect`（那里必须存在的状态，写法与破坏记录的 `after` 相同）、`state`（要设置的状态，写法与其 `before` 相同）、可选的 `expect_entity`（那里必须存在的方块实体，省略表示没有方块实体）和可选的 `entity`（新方块实体的数据，取代它原有的数据，因此容器只装有它给出的 `Items`；它没有 `server_data` 时，`minecraft:vault` 保留自己的 `server_data`）。没有 `entity` 时，方块实体保持设置方块后的样子。 |
| `items` | 要收回的掉落物。每项包含 `uuid`（物品实体的 UUID 字符串，与 `spills` 和拾取记录给出的相同）、`expect`（它必须持有的物品堆，包括数量）和可选的 `take`（收回多少，从 1 到该物品堆的数量；默认全部收回）。 |
| `slots` | 要设置的玩家槽位。每项包含 `player`（UUID 字符串）、`slot`（9 到 45 的菜单槽位，编号方式与拾取记录相同）、可选的 `expect`（那里必须存在的物品堆；槽位为空时省略）和可选的 `set`（要放入的物品堆；省略则清空槽位）。 |

一个计划最多包含 4,096 项，且同一项不能出现两次。宿主在调用时检查计划：

- 计划为空或格式错误、状态无法解析、物品堆无效、`take` 超出范围、槽位的 `set` 与其 `expect` 相同，或 `flags` 不含 `BLOCK_UPDATE_SUPPRESS_DROPS` 和 `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS` 时返回 `bad_argument`。`entity` 的 `Items` 不全是各有独立 `Slot` 且数量至少为 1 的物品堆，或 `entity` 会自行填充（带有 `LootTable` 或 `ejecting_loot_table`，或带有 `container` 或 `container_loot` 组件，不论是否带 `minecraft:`）时，也返回 `bad_argument`。
- 计划会使某种物品比找到的更多时返回 `conflict`。对每种物品（按其 ID 和组件区分），计划的 `entity` 标签超出 `expect_entity` 的数量，加上 `set` 物品堆超出 `expect` 的数量，不能超过 `items` 收回的数量。`entity` 所含的物品堆是其 `Items`、`Book`、`RecordItem` 和 `item` 中的物品堆，以及 `minecraft:vault` 的 `server_data.items_to_eject` 中的物品堆；没有 `entity` 的方块不计入；`entity` 没有 `server_data` 时，`expect_entity` 的 `server_data` 也不计入，因为 `minecraft:vault` 会保留它。方块本身不计入，构成方块的东西（例如饰纹陶罐的 `sherds`）也不计入，物品内部的物品（例如潜影盒的内容物）也不计入。因此，除了容器的内容物，也要收回被破坏容器自身的掉落物。这项检查防止撤销复制物品，并不限制 `world_write` 在其他情况下能创建的东西。
- 方块在调用区域之外时返回 `out_of_region`。在 `block_set` 会返回 `wrong_phase` 和 `stale_handle` 的情况下，也返回这些状态。物品可以在世界中的任何位置，槽位可以属于任何在线玩家。插件没有订阅 `"world_restore_result"`，或调用不能发起恢复时，也返回 `wrong_phase`。
- 计划超过 4,096 项或 1 MiB，或已有 256 个恢复在等待时，返回 `budget_exceeded`。

计划在下一个游戏刻开始时运行，每个游戏刻最多 16 个，按发起顺序执行，所有插件合计最多 256 个等待，本游戏刻要运行的计划和尚未送达的结果也计入。然后服务器将每一项与世界进行比较：

- 方块所在区块未完全加载（`unloaded`），其状态或方块实体不是计划所预期的（`changed`），它带有 `entity` 但其 `state` 没有可接收数据的方块实体（`no_block_entity`），或者被其他插件的区域框拒绝（`guarded`）时，该方块冲突。
- 该世界中没有该 UUID 的掉落物（`missing`），其物品堆不是 `expect`（`changed`），或者被其他插件的区域框拒绝（`guarded`）时，该物品冲突。已合并到其他物品中、进入漏斗或已消失的物品视为缺失。
- 玩家不在线（`offline`），或槽位中不是 `expect`（`changed`）时，该槽位冲突。玩家 UUID 重复时返回 `ambiguous`。

如果有冲突，服务器什么都不更改。否则它会收回物品、设置槽位，然后按顺序设置方块，每个方块都带上其 `entity`。所有方块都设置完毕后，若 `flags` 含 `BLOCK_UPDATE_NEIGHBORS`，才按同样的顺序通知它们的相邻方块，因此一个方块的消失不会破坏计划要设置的另一个方块，例如活塞头之后的活塞底座。形状更新仍在每个方块设置时进行，因此计划同时移除一个方块和立在它上面的东西时，应先列出上面的东西。无论哪种情况，插件的每个 `"world_restore_result"` 处理函数都会收到一次 `record`（插件的预算已没有剩余时间的处理函数晚一个游戏刻收到），包含：

| 键 | 内容 |
| --- | --- |
| `schema` | Int 1。 |
| `key` | 计划的 `key`（如果有）。 |
| `tick`、`time` | 服务器游戏刻和以毫秒为单位的 Unix 时间。 |
| `world` | 维度 ID。世界已卸载时省略。 |
| `outcome` | `"applied"` 或 `"conflict"`。 |
| `status` | 从 1.192 起，取值为 `applied`、`partial`、`failed` 或 `conflict`。即使有些行执行失败，旧字段 `outcome` 仍可能为 `applied`。 |
| `entries`, `failed_count`, `complete` | 条目总数和未成功的条目数，均为 Int。仅在全部成功时，`complete` 才为 Byte 1。 |
| `conflicts` | 每个冲突一个复合标签：`kind`（`"block"`、`"item"`、`"slot"` 或 `"world"`）、`index`（它在计划列表中的位置）、`reason`（`"unloaded"`、`"changed"`、`"missing"`、`"offline"`、`"ambiguous"`、`"no_block_entity"` 或 `"guarded"`），对于 `changed` 还有 `found`：以文本表示的状态，或找到的方块实体、物品堆或槽位，没有时为空复合标签。成功应用时为空。 |
| `op` | 成功应用时为会话内的操作编号，与记录的 `op` 来自同一个计数器。 |
| `failed` | 成功应用时，每个未生效的条目一个复合标签，包含 `kind`、`index` 和值为 `"failed"` 或 `"not_applied"` 的 `reason`：无法设置数量的物品，或所有方块设置完毕时不是其 `state` 的方块（例如放置时就被点燃的 TNT），或 `entity` 未能载入、或丢失了它给出的物品堆（例如放在容器没有的槽位中）的方块。所有条目都生效时省略。如果扣除物品失败，跳过的行会标明原因 `not_applied`。 |
| `trimmed` | 记录会超过 1 MiB 的事件上限时为 Byte 1，此时每个冲突的 `found` 都被省略。 |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## 保护、记录和编辑世界 {#protect-log-and-edit-a-world}

API 1.11 为区域保护、更改记录和大规模编辑提供了专门的调用。`calcite.world_tools` 为它们提供了类型封装。读取更改需申请 `action_audit`，其余需申请 `world_write`。原始调用为 `world_changes_watch`、`world_changes_read`、`world_guards_set`、`world_guards_read`、`world_edit`、`world_edit_read`、`world_edit_end`、`world_feature_preview`、`world_copy`。

`set_guards` 替换本插件在某个世界中保护的区域框。服务器会自行将它们应用于爆炸、火、流体、活塞、生物、生长以及 [`world_guards_set`](api/world.md#world_guards_set) 中的其他原因，不调用插件。使用 `deny_from_outside` 可在边界处阻止水或活塞，而不影响框内的。区域框重叠时，以涉及该原因且优先级最高的为准。重新加载或插件因错误被停用后，区域框仍然保留，因此只需在变化时重新设置。它们随世界一起保存，因此重启后从第一刻起就生效；插件不在时，其区域框会等它回来。如果保存它们的文件（维度文件夹中的 `data/calcite/guards.dat`）损坏，在插件重新设置之前，它们不起保护作用。此时服务器日志会指出是哪个世界，该文件则保留为 `guards.dat_old`。

同样的区域框也能阻止玩家破坏、建造、打开容器、使用门、伤害动物等行为，即 `ACT_BREAK` 到 `ACT_WARP`；`all_player_acts` 汇集了常用的几项。`members` 指定传给 `set_guards` 的哪个名单可以做这些事，`exempt` 列出任何区域框都不拒绝的玩家，`message`（最多 65,535 字节）会显示给被拒绝的玩家，`corners` 将区域框裁剪为多边形。

区域框还可以拒绝进入（`ACT_ENTER`）和离开（`ACT_LEAVE`）、丢弃和拾取物品、末影珍珠和紫颂果；使用 `all_commanded` 还可拒绝命令和其他插件所做的更改。插件自己的区域框从不阻止它自己，为成员执行的命令或编辑也会放行。这包括它们添加、更改或移除的实体，例如 `/summon` 和 `/kill`。`ACT_ARRIVE` 拒绝通过命令传送、加入服务器或重生到达，本应在该处加入或重生的玩家会前往世界出生点。`ACT_HEAL` 和 `ACT_HUNGER` 会停止自然恢复和饥饿，对成员同样有效。设置 `mobs` 后，区域框关于生成的规则只针对这些实体类型。给区域框设置 `tag` 后，无论玩家以何种方式进出，`"player_boxes_changed"` 都会告知本插件。拒绝生长的框内，任何人都不能使用骨粉。要自行决定某个行为，请取消 `"block_break"`、`"block_place"`、`"player_interact_block"`、`"player_interact_entity"` 或 [`"player_attack_entity"`](events.md)。

从 API 1.40 起，区域框可以只针对某些事物。`types` 列出方块、实体类型和物品，或在 `#` 之后列出它们的标签，包括插件自己的标签；此时区域框的所有规则只针对这些，使用 `all_but` 则针对除此之外的一切。优先级较低的区域框决定其余部分。因此，一块拒绝建造的地皮仍可让任何人放置火把，只需在其上再加一个由 `Guard.about` 根据第一个创建的区域框。生物或爆炸的行为按其背后的实体判断。世界的行为按生长、蔓延、腐烂或融化的方块，或其位置变成的东西判断。玩家用来建造、放下或更改的东西，按物品以及方块或实体判断，只要其中之一在 `types` 中即可。在物品不参与的情况下，例如调整中继器、转动展示框中的东西或坐上坐垫，只按方块或实体判断，破坏、攻击、打开和使用也是如此。空列表不针对任何东西。`all_typed` 包含这种区域框可以列出的原因，对于其他原因 `set_guards` 会以 `bad_argument` 失败。服务器没有的名称不针对任何东西，标签会随 `/reload` 更新。

要保护插件自定义的生物免受玩家攻击，请设置 `types`。与 1.0 一样，未设置 `types` 的区域框仍可通过 `ACT_BREAK` 和 `ACT_PLACED_HURT` 保护启用了 `pickable` 的物体免受直接攻击和弹射物伤害。标签和 `:bat` 这样的名称只在 `types` 中匹配。原有的 `mobs` 列表仍然只在生物生成时匹配实体类型 ID。每次调用最多允许 65,536 个名称，只统计 `types` 引用的列表，共用的列表只计一次。

区域插件通常具有的一些标志，以区域框表示：

| 标志 | 原因 | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

区域框判断的是玩家破坏或放下的方块及其另一半，而不是随之变化的东西。保护告示牌、火把或铁轨的区域框，仍允许挖掉它们所附着的方块，从而使它们掉落；保护矮草丛、雪或水的区域框，仍允许在其中建造。请把它们所依附的方块也列出来，或取消 `"block_break"` 和 `"block_place"`。其他插件在 `"block_place"` 中把方块改成的东西不会再次判断。点燃苦力怕是针对苦力怕的 `ACT_USE_ENTITY`，因此 `lighter` 无法阻止。傀儡和凋灵是例外：如果区域框拒绝更改结构中的任一方块，或拒绝铜傀儡留下的箱子，则不会生成任何东西，所有方块保持原样。

把物品放入展示框和在其中转动它是同一种行为，骑乘生物和喂食它也是如此。阻止 `#minecraft:logs` 生长的区域框会留下没有树干的树，因此请列出树苗以阻止整棵树。床和重生锚爆炸时背后没有实体，因此只有使用 `all_but` 或没有 `types` 的区域框才能阻止它们。

`joined` 使编号相同的区域框在 `deny_from_outside` 方面成为同一个地方：水、熔岩和活塞可以在它们之间通行，但仍不能从其他地方进入。它用于由多个区域框组成的领地。其他插件中具有该编号的区域框与你的互不相干。

`message` 是纯文本。如需颜色、翻译或悬停提示，请改为给 `text` 一个组件，例如 `try Text.parse("<red>This plot is taken").component(ctx)`。带有 `fallback` 的 `translate` 会在资源包提供译文时，向每个玩家显示其自己的语言。每次点击被拒绝时都会重新发送，因此请保持简短。`text` 超过 64 KiB 时，`set_guards` 以 `bad_argument` 失败。

`read_guards` 按 `set_guards` 接受的形式返回此插件的区域框，优先级最高的在前。它用于检查重启后世界中还保留着什么，或用于自身不保存任何内容的插件。它返回的是当前生效的内容，因此不包括同一次调用刚刚设置的内容；它每次都会读取所有区域框，因此不要每刻都调用。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

区域框不区分伤害的种类。[`"entity_damage"`](events.md) 会区分，因此请改为取消该事件。这个例子用两个区域框和两个例外布置一块地：

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` 保存此后世界中的每个方块更改；除非 `data` 为 false，还会保存容器槽位和方块实体数据的更改。每个更改都注明原因，并在服务器知道时注明玩家或实体、插件以及来源方块。命令造成的更改会注明执行它的玩家。世界生成不会被记录。设置 `items` 后，还会保存每个掉落物的去向：掉落、被取走、并入另一个或丢失，其 UUID 可由 `ItemIds.of` 读取。玩家扔出的物品以该玩家为原因，玩家挖掉的方块和近战杀死的生物掉落的物品也一样。只有被扔出的物品，其 `ItemIds` 才有 `thrower`，即扔出它的玩家或生物。若原因是玩家，但不是 `thrower`，则是某个生物因该玩家而扔出的，例如悦灵或铜傀儡。穿过传送门的掉落物会记为在一个世界中丢失，在另一个世界中出现，原因都是 `CAUSE_PORTAL`，并保留其 `thrower`。由命令或插件带过去的掉落物，原因则是该命令或插件。设置 `entities` 后，还会保存物品展示框、画、盔甲架、船、矿车和末影水晶的放置与消失，并附上可将其放回的数据。

从 API 1.42 起，设置 `held` 后，还会保存物品展示框、盔甲架、运输船、运输矿车、漏斗矿车和玩家末影箱中每个发生变化的槽位。`HeldChange.of` 读取这样的更改：实体的 UUID 或末影箱的主人、槽位、更改前后的物品堆，以及展示框中物品的转动程度。它也会开启 `entities`，因为带着物品放置或消失的实体只产生一个更改，其数据中包含它装有的一切。区块加载或卸载不会更改任何东西。当物品堆在实体与方块或掉落物之间转移时，实体的更改可能晚于另一方的更改。末影箱的更改位于其主人所在世界中主人的位置。驴等带箱子的动物，以及生物穿戴的东西，不会保存。较旧的服务器会以 `bad_argument` 拒绝 `held`。

要放回这样的物品堆，请先查看槽位中是否仍是该更改留下的内容，因为以下调用都不会检查。

- 物品展示框：使用带 `Item` 和 `ItemRotation` 的 `entity_nbt_merge`。`Item` 为 `minecraft:air` 时会将其清空。
- 运输船或矿车：使用带 `Items` 的 `entity_nbt_merge`，它会替换整个列表。请从 `entity_nbt_read` 取得列表，并更改其中的槽位。
- 已经消失的实体：使用 `Edit.add_entity`，并传入其 `CHANGE_ENTITY_GONE` 的数据，其中包含它装有的一切。
- 主人在线时的末影箱：用 `command_run_console` 运行 `item replace entity <name> enderchest.<slot> with <item>`。

用 `read_changes` 分页读取，并在从其 `next` 继续之前先存好每一页，因为继续读取会让服务器丢弃之前的更改。如果 `missed` 不为 0，说明插件读取太慢，已丢失相应数量的更改。`MISSED_UNKNOWN` 不是数量，而是表示所用编号来自旧记录。

每个世界都有自己的更改记录，编号各自独立，且不会存盘。以下情况会开始新的记录：服务器启动（包括热重启）、世界重新加载，以及某个插件开始监视一个此前没有插件监视的世界。使用旧记录中的 `next` 会得到从保存的最旧更改开始的一页，`missed` 为 `MISSED_UNKNOWN`，即使插件之前已经全部读完。重新加载插件不会开始新的记录。`"server_stopping"` 仍可读取记录，因此请在那里读到末尾；如果崩溃时也不能有任何丢失，也要在 `"tick_end"` 中读到末尾。`on_unload` 不能读取。请随每一页保存其 `waiting` 是否为 0。重启后即可据此判断插件当时是否落后。插件最后一次读取之后、玩家离开和服务器停止期间发生的更改，不会为任何插件保留。

`Edit` 收集方块并交给 `queue`，由它分摊到多个刻中，并加载所需区块。大型编辑的各部分并行进行，因此每个方块只设置一次。`read_edit` 返回进度，并在结束后返回撤销所需的行。`queue_rows` 应用这些行，并保留之后又变动的方块。如果一次编辑对某些方块设置了两次，且其撤销超过一页，请在上一页的编辑完成后再将下一页加入队列，否则其中一些方块会保持原样。编辑不会在服务器停止后继续。受其他插件的区域框保护的方块计为冲突。从 API 1.31 起，仅在 `stream: true` 时才将这些冲突计入 `refused`，否则该值保持为零。`set_line` 和 `fill` 中每一行向东的方块只占一个方块的空间，`set_biome` 设置生物群系，`add_entity` 和 `remove_entity` 添加和移除实体；撤销时这些都会恢复。含有多种生物群系的单元只会恢复 X、Y、Z 都最小的角上的那一种。如果编辑保留撤销行，但无法写入方块实体的 NBT，就会保留该方块并计入 `failed`。仅在使用 `stream: true` 时，如果撤销行加上 64 字节的页头超过 1 MiB，编辑也会跳过该方块或实体并计为失败。编辑旁边被连带破坏的东西不包含在撤销中，例如被它移除的墙上的火把，或门的另一半。传入 `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE`，它们就会保持原样。

`copy_area` 可复制最多 268,435,456 个方块的框，无论远近，包括方块实体数据，并可按要求包括生物群系和实体。完成后用 `read_edit` 读取各行，再用 `paste` 将每一页移动任意距离后粘贴，或先通过 `rows_in` 旋转或筛选。世界中有编辑或复制正在进行时，其中的画和物品展示框缺少墙面也不会掉落，因此可以先于墙面粘贴。一个插件的复制、编辑和撤销行在一个世界中最多占用 64 MiB，空间用尽的会以 `EDIT_STOPPED` 停在那里；使用 `stream: true` 时则会等待其行被读取。使用 `stream: true` 时，如果某一行加上 64 字节的页头超过 1 MiB，复制会在该行之前停止。无论有多少区域框，查询一次都远不到一微秒；监视会让每次方块更改多花一点时间；没有插件监视的世界不会记录任何内容。

自 API 1.186 起，`preview_feature` 可在指定位置试放一个地物（例如 `minecraft:oak`）而不改变世界，数据包和插件的地物也可以。随后用 `read_edit` 读取，其中的行就是它会放置的方块，再用 `queue_rows` 放置，或用 `paste` 移动或旋转后放置。它们与其他编辑一样遵守其他插件的保护框，也可以撤销；只要该处世界未变，相同的种子就会得到相同的行。`failed` 是该地物会添加的实体数量，这些实体不在行中，方块刻和相邻方块更新也不在其中。如果预览以 `EDIT_STOPPED` 结束，`failed` 为 -1 表示没有这个地物，-2 表示它中途失败。为 0 或更大则是空间不足，行并不完整。每个插件在一个世界中最多可有 64 个预览在等待。

对于 `rows_in` 返回的每一行，可以用 `edit.row(row)` 保留，也可以跳过。跳过 `ROW_ADD_ENTITY` 就不会放置所复制的实体。如果一行至少有五个方块，`edit.row(try row.block_span(3, 2))` 会在旋转前从西向东保留第四和第五个方块。用 `edit.row(try row.block_span(3, 1, some(stone)))` 替换第四个方块。单个方块的偏移量为 0。结果会保留 `expect`，只有状态改变时才会丢弃方块实体数据。要转动箱子并保留其中的物品，请用 `data: row.data.copy()` 放回数据。

`calcite.world_tools` 中的 `tree_rows(bytes, origin)` 按顺序读取已有的 `live_tree` 结果，包括空气。将树苗的位置作为 `origin` 传入可得到世界坐标，省略则得到相对偏移。调用 `live_tree` 会推进世界的随机数生成器。读取这些行不会改变它的状态。这些行只包含方块状态，因此蜂巢会是空的。

要将某个区域恢复为最初生成时的样子，请用 `world_like` 打开一个临时世界（它会在上面的设置中使用 `like`），并对其中相同的框使用 `copy_area`。将各行原位粘贴到真实世界，然后用 `world_delete` 删除临时世界。这需要 `dynamic_worlds` 能力。

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

这个插件会说明谁从运输船、矿车、展示框、盔甲架和末影箱中取走了什么：

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### 将物品放回容器 {#put-items-back-into-a-container}

从 API 1.33 起，`Edit.set_slot` 设置容器的一个槽位，无论远近，其余部分保持不变。用 `expect` 给出届时槽位中应有的内容，或用 `none` 表示任何内容均可；此后被人动过的槽位会保持原样，并计为冲突。`undo_slot` 对 `read_changes` 给出的更改执行此操作：如果替换它的内容仍在，就放回槽位中原有的东西，或告示牌的文字和唱片机中的唱片。

- 物品堆是不带槽位的 NBT，与记录中的更改形式相同，为空表示没有东西。
- 槽位是方块实体自己的，因此大箱子的每一半都有 0 到 26。
- 即使只涉及一个槽位，服务器也会读写容器中的全部内容。因此每一行计入 `rate` 时，每个槽位算一个方块，容器数据每 8 字节再算一个。移除或设置整个带数据的方块或实体时也是如此。装满了满的潜影盒的箱子可能算作超过 10,000 个方块。
- 方块本身保持不变，但雕纹书架、唱片机和讲台除外，它们的状态会显示其中是否有东西。
- 战利品尚未生成的容器会将所有操作作为冲突拒绝。服务器无法读取的物品、容器没有的槽位或战利品表会计入 `failed`，原有的内容保持不变。因此，已生成战利品的箱子可以再次清空，但无法回到生成之前。
- 打开的菜单会在同一刻显示新的物品堆。先取走物品堆的玩家会保留它，编辑随后会发现冲突，因此不会有东西被复制。
- 这种编辑的撤销与其他编辑一样读取和加入队列。

要在撤销操作入队前查看具体改动，请对 `rows_in` 返回的每一行调用 `row.slots()`。每个 `SlotEdit` 都给出槽位、要恢复的物品堆和预期的当前内容。槽位 `-1` 保存方块实体的其他数据。`stack` 为空时会清空槽位。`expect` 为 `none` 时接受任何内容，为 `some([])` 时要求槽位为空。其他类型的行返回空列表。

逐页读取撤销数据时，应完整保留每一行，包括可选的方块实体校验信息。`rows_in` 会把校验信息与 `EditRow.data` 分开。将整行传给 `Edit.row` 即可保留两者。

`/guard_chests` 开始记录，`/give_back` 撤销此后被移动的内容。大型编辑的各部分并行进行，因此多次变化的槽位只设置一次：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

它请求 `action_audit`、`commands`、`permissions` 和 `world_write`。

### 镜像或旋转后粘贴副本 {#paste-a-copy-mirrored-or-turned}

从 API 1.34 起，给 `paste` 一个 `turn`，服务器就会放置各行：先镜像，再围绕方块 `about` 旋转，然后移动 `by`。无论页中包含什么，插件都按读取时的样子传递每一页。

- `mirror` 和 `rotation` 与 [`blocks_transform`](#mirror-and-rotate-a-selection) 的相同，包括 `BLOCK_MIRROR_UPSIDE_DOWN`，方块也以同样的方式转动。箱子保留其物品，告示牌保留其文字。
- 物品展示框和画随所在的墙转动，其他实体随骑乘在它们上面的东西一起转动。上下颠倒时，后者仍保持直立，在其方块中的高度不变。
- 数据中指向其他位置的坐标会保持原值，例如蜜蜂的 `hive_pos` 和末地折跃门的 `exit_portal`。
- `Turn {}` 只移动各行。这比不带它的 `paste` 更快，后者会在插件中逐行处理。
- `Turn.place` 说明方块会到哪里，用于找出粘贴将覆盖的区域的各个角。
- 生物群系以每边 4 个方块的单元为单位。旋转后单元的角正好落在另一单元的角上时，它们会对齐，否则归入该角所落入的单元。
- `Edit.turn` 对之后添加到 `Edit` 的各行执行同样的操作。它们所预期的状态按你给出的样子比较，不会旋转。
- 会把方块放到世界上方或下方之外的编辑会被整体拒绝，并返回 `bad_argument`。

`/copy_house` 复制一个区域，`/paste_house` 将其旋转四分之一圈后放下，角位于你指定的位置：

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

它请求 `commands`、`permissions`、`persistence` 和 `world_write`。

### 在大范围内替换和混合方块 {#replace-and-mix-blocks-in-a-large-area}

从 API 1.32 起，`Edit.fill_box` 无论大小都只占编辑的一行，因此插件处理十个方块与一千万个方块的工作量相同。`states` 指定可以替换的方块，`mix` 指定要放在那里的方块，由服务器为每个方块做出选择。

- `states` 接受状态 ID 的范围。`states_of` 给出一个方块的全部状态，无论其朝向如何。使用 `except: true` 时，表示除此之外的所有状态。
- 集合未包含的方块保持不变，也不算冲突。一个世界中所有编辑合计每刻最多更改 65,536 个方块，编辑保持原样的方块每八个算作其中一个，计入 `rate` 时也是如此。100 × 100 × 100 个方块的框如果全部更改，至少需要 16 刻；如果什么都不更改，则需要 2 刻。
- `mix` 接受各个状态及其权重。同样的混合和种子每次都会让同一位置得到相同的方块，因此可以分块完成一个区域，也可以重做。
- `states` 和 `mix` 给出的内容只在调用它们的那个 `Edit` 中有效，用于之后添加的方块、线和框。一次编辑中两者各最多 64 个。
- 一行中的框最多包含 268,435,456 个方块，更大的框由 `fill_box` 拆分。
- 撤销混合时每个方块约需 24 字节，因此超过 280 万个方块的混合会达到 64 MiB。请用 `stream: true` 将其加入队列，并如下文所示在运行时读取各行，或使用 `undo: false`。

`/weather_walls` 把一个区域中的石头变成看起来陈旧的混合，其他一切保持不变：

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

它请求 `commands`、`permissions` 和 `world_write`。

### 崩溃后仍保留编辑的撤销 {#keep-an-edits-undo-through-a-crash}

如果在编辑结束后才读取各行，服务器在此之前停止或崩溃就会丢失它们，而已更改的方块仍会保留。从 API 1.31 起，用 `stream: true` 将编辑加入队列，`read_edit` 就会在其运行时给出各行。请每刻读取它们，并在同一次调用中用 `save_rows` 保存每一页。方块在 `@every` 和 `tick_start` 运行之前更改，救援日志将一刻中的方块和记录一起保存，因此被强制终止的服务器恢复后要么两者都有，要么都没有。正常停止时也会同时保存两者。

- 流式传输的各行按方块更改的顺序到来。撤销时从最后一页开始，用 `last_first` 反转每一页，并在前一次编辑完成后再加入队列。
- 从 `next` 继续读取会告诉服务器你已拥有之前的各行，服务器随后会丢弃它们。这会释放它们在 64 MiB 中占用的部分，因此编辑的撤销可以是任何大小。加入队列时的行在处理完之前仍会计入。如果从服务器仍保留的行之前开始读取，则不会得到任何行，此时 `next` 是它现有的第一行。
- 插件未保存的行会在服务器崩溃时丢失。如果插件在最后一刻的调用失败，或因[时间用尽](capabilities-and-budgets.md)而被跳过或停止，那一刻的行也会丢失。服务器停止之前，可以在 `"server_stopping"` 中读取并保存最后的行。
- 如果插件落后且 64 MiB 已满，编辑会等待它继续读取，连续 1,200 刻没有空间后停止。如果插件没有剩余的流式行可读，编辑会立即停止；插件被停用时也会停止。当插件的一个流式编辑或复制在某个世界中进行时，它之后加入队列的那些只要剩余空间少于 32 MiB 就会等待，这样插件可以逐个读取。
- 读取和保存一页会占用插件的时间，除非服务器所有者给得更多，否则每刻为 10 毫秒。一分钟内超出五次的插件会被停用，其流式编辑停在当前位置。与相邻方块不同的方块各占一行，因此请将这类编辑的 `rate` 保持在 8,192 或以下。
- 服务器因无人在线而暂停时，流式编辑会等待，因为此时没有插件运行。
- 两次保存的顺序由默认开启的救援日志保证。设置 `rescue-journal=false` 时，崩溃可能留下没有对应行的方块。
- 一个世界的所有记录是一个文件，任何一条发生变化时都会重新写入。如果各行超过几 MiB，请将每一页也写入[文件](async-io.md)，一次一页，并在 `@io` 告知已写入之后再使用 `forget_rows`，切勿提前。

编辑的编号只在服务器停止之前有效。请将它保存在 `@session` 记录中，并将撤销所需的内容保存在持久保存的记录中。

`/pave` 铺设地板并保留原有的内容，`/unpave` 将其放回，即使在 `/pave` 中途崩溃之后也可以：

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

它请求 `commands`、`permissions`、`persistence` 和 `world_write`。

## 区块 {#chunks}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | 整个区块段的方块状态和生物群系，以 `ChunkSection` 形式返回。 | 区块坐标超出 -134217728 到 134217727，或区块段位于世界上方或下方时返回 `bad_argument`。`out_of_region`、`not_found`。 |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | 替换整个区块段，重新计算其光照并发送给客户端。需要 `world_write`。 | 区块坐标超出 -134217728 到 134217727、区块段位于世界上方或下方，或方块状态或生物群系编号不存在时返回 `bad_argument`。`states` 或 `biomes` 长度错误，或 `reserved` 不为 0 时返回 `bad_layout`。`out_of_region`、`not_found`。 |
| `chunk_at(world, chunk_x, chunk_z)` | 某个区块坐标处的区块，用于访问其 NBT、[记录](data-and-config.md#owners-and-lifetimes)和任务。 | 区块坐标超出 -134217728 到 134217727 时返回 `bad_argument`。`out_of_region`、`not_found`。服务器的区块句柄用尽时返回 `budget_exceeded`。 |
| `chunk_nbt_read(chunk)` | 区块按 Anvil 格式保存的 NBT，放在临时缓冲区中，供 `scratch_read` 读取。 | `out_of_region`、`not_found`。区块句柄已失效时返回 `stale_handle`。临时缓冲区过多时返回 `budget_exceeded`。 |
| `chunk_structure_starts(chunk)` | 索引中以此区块为起点的结构。 | `out_of_region`、`not_found`、`stale_handle`、`budget_exceeded` 表示超过 65536 字节。 |

`ChunkStarts` 从 `calcite.structure_starts` 导入。将 `chunk_at` 或当前 `"chunk_load"` 事件提供的句柄传给 `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`。快照包含区块坐标 `chunk_x` 和 `chunk_z`，以及按保存顺序排列的 `starts`。每个起点都有结构 ID `structure`、引用计数 `references`、包含边界的 `bounds` 和部件列表 `pieces`（类型为 `List<StartPiece>`）。每个部件的 `kind` 在未指定类型时为空。`bounds` 是包含边界的 `BlockBox`。此调用跳过没有包围盒的起点，不加载区块，也不沿引用查找。部件可能延伸到其他区块。仅凭索引无法确定实际放置的方块。

写入 `ChunkSection` 时，每个方块用 `states` 中对应的状态。`biomes` 的 64 项分别取每个 4×4×4 单元中 X、Y、Z 都最小的方块的生物群系。`/fillbiome` 可以只改一个方块，让同一单元内出现多种生物群系。写入区块段或执行队列中的生物群系编辑时，只有采样值变化的单元才会整体填充。采样值不变或受保护的单元内，每个方块都保留原来的生物群系。队列中编辑的撤销行只保存原采样值，无法还原单元内多种生物群系的分布。

方块实体和区块数据调用需要在普通区域调用中操作该区域内已完整加载的区块。写入仅在调用成功后生效；读取只能看到已提交的数据。`chunk_at` 返回的句柄可以跨调用保留。区块事件提供的句柄仅在回调期间有效。每次读取都会检查区块是否仍在调用方区域内完整加载。用 `scratch_read` 读取未压缩的 Anvil NBT，用 `scratch_free` 释放缓冲区。

在区域调用或 `whole_world` 调用中，可用 `calcite.chunk_view.ChunkView` 保存已加载区块的副本。用 `ChunkView.section(ctx, world, cx, sy, cz)` 读取单个区段，其中 `sy = y >> 4`。`ChunkView.capture(ctx, world, cx, cz)` 依次读取所有区段。两者都不会加载地形。任何一次读取失败都会中止整个操作。

`state(x, y, z)` 和 `biome(x, y, z)` 使用 0 到 15 的局部 X、Z 坐标和世界 Y 坐标。超出副本范围时返回 `none`。`section_non_air(sy)` 统计区段内的非空气方块。`contains_state` 和 `contains_biome` 在副本中查找。这些查询都不会再次读取世界。

如需各列的高度，可将 `some(HEIGHTMAP_WORLD_SURFACE)` 作为 `capture` 的最后一个参数。这会多读取 256 次。`top_y(x, z)` 返回符合条件的最高方块上方一格的 Y 坐标。没有高度图或坐标超出区块时返回 `none`。

## 更多方块、区块和世界调用 {#more-about-blocks-chunks-and-worlds}

自 API 1.193 起可用。每个调用的参考页列出它的参数、返回内容和失败情况。

| 调用 | 作用 |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | 所有方块及其状态和属性，只需读取一次：有了它，插件就能自己处理状态编号。 |
| [`block_facts()`](api/id.md#block_facts) | 每个方块状态的特性，与所在位置无关，只需读取一次。 |
| [`block_look(world, pos, state)`](api/block.md#block_look) | 方块的生物群系、光照、红石信号和气候，以及某个状态能否留在那里。 |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | 方块状态的轮廓，即注视它的玩家所看到的样子。 |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | 方块被破坏时会掉落什么，但不破坏它。 |
| [`block_act(world, pos, act)`](api/block.md#block_act) | 像游戏那样对方块做某件事，在发起调用的步骤结束时执行，与该调用设置的方块按顺序进行。 |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | 执行设置原处方块所引起的一切，但不设置它：告知相邻方块、客户端或两者。 |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | 某个 feature（例如一棵树）在某处会放置什么，但不实际放置。 |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | 在某处生成的结构会在一个区块中放置什么，但不实际放置。 |
| [`loot_look(world, roll)`](api/world.md#loot_look) | 用插件自己的随机数从某个战利品表抽取出的内容，但不放到任何地方。 |
| [`template_read(name)`](api/world.md#template_read) | 按文件中的样子读取一个结构模板：来自数据包，或来自世界的 `generated` 文件夹。 |
| [`template_look(world, template)`](api/world.md#template_look) | 某个结构模板在某处会放置什么，但不实际放置。 |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | 把旧世界中的一部分（如方块状态或实体）转换为当前版本保存的形式。 |
| [`map_look(map, part)`](api/world.md#map_look) | 读取一张地图的一部分。 |
| [`map_change(act)`](api/world.md#map_change) | 立即创建或更改一张地图。 |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | 在不加载区块的情况下读取它当前状况的一部分。 |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | 一次调用返回整个已加载区块的方块、生物群系或光照。 |
| [`world_look(world, part)`](api/world.md#world_look) | 读取已加载世界的一个部分，并计入本次调用和之前的调用对它所做的更改。 |
| [`world_change(world, act)`](api/world.md#world_change) | 在调用成功后的刻屏障更改已加载世界的某个方面。 |

## 镜像和旋转选区 {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` 接受 `blocks_read` 为某个框返回的字节，先镜像，再旋转，然后返回可供 `blocks_write` 使用的字节。楼梯、门等方块会随框一起转动，与原版的结构相同。它不更改任何方块。这些字节不包含方块实体和实体，因此箱子会变成空的。

- `mirror` 为 `BLOCK_MIRROR_NONE`、`BLOCK_MIRROR_LEFT_RIGHT` 或 `BLOCK_MIRROR_FRONT_BACK`，`rotation` 为 `BLOCK_ROTATION_NONE`、`BLOCK_ROTATION_CLOCKWISE_90`、`BLOCK_ROTATION_CLOCKWISE_180` 或 `BLOCK_ROTATION_COUNTERCLOCKWISE_90`。
- `BLOCK_MIRROR_UPSIDE_DOWN` 将框上下颠倒，`BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` 和 `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` 还会将其横向镜像。台阶、楼梯、活板门、门和高大植物、滴水石锥、钟、灯笼、合成器、拼图方块、按钮、拉杆和砂轮，以及朝上或朝下的方块会随之翻转，蘑菇方块、紫颂植株和发光地衣等的上下两面也会翻转。没有这种状态的方块，例如铁轨、藤蔓、火把或漏斗，保持自己的状态；无法留在最终位置的方块，如果写入时带有方块更新，会照常被破坏。这三个值来自 API 1.34。较旧的服务器会为它们返回 `bad_argument`。
- 只有 `box` 的大小起作用，最多 4,096 个方块。旋转四分之一圈会交换其 X 和 Z 方向的大小，因此写入时使用的框也必须交换这两个大小。
- 框、字节数、状态、镜像或旋转不正确时返回 `bad_argument`，在区域之外返回 `wrong_phase`。

`/turned` 将玩家周围 5×5×5 的方块旋转四分之一圈，复制到向东 8 格的位置：

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## 声音和粒子 {#sounds-and-particles}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | 向处于原版可听范围内的玩家播放一个声音事件。音量和音调为 1 表示正常。 | 音量或音调为负数或非有限值，或者位置在世界之外时返回 `bad_argument`。不是声音事件时返回 `bad_handle`。`out_of_region`。 |
| `world_particles(world, particle, at, spread, count, speed)` | 向 32 格以内的玩家显示粒子。 | 数量或速度为负，或者位置在世界之外时返回 `bad_argument`。不是粒子类型时返回 `bad_handle`。`out_of_region`。粒子需要选项时返回 `unsupported`。 |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | 向 32 格以内的玩家或某一名 `player` 显示带选项的粒子。`flags` 中包含 `PARTICLE_FLAG_FORCE` 时，与 `/particle` 的 `force` 相同：最远 512 格都能看到，调低了粒子效果的玩家也能看到。不包含时，客户端不显示 32 格以外的粒子。 | 原版无法读取的类型或选项、无法发送的物品、超过 1 MiB 的粒子、未知的标志、数量或速度为负、位置在世界之外，或者 `world` 不是 `player` 所在的世界时返回 `bad_argument`。NBT 损坏时返回 `bad_layout`。`out_of_region`，`player` 在其他区域或世界时也是如此。`player` 已离开或已死亡时返回 `stale_handle`。插件注册的粒子类型返回 `unsupported`。 |

`player_play_sound(player, sound, at, volume, pitch)` 和 `player_particles(player, particle, at, spread, count, speed)` 只向一名玩家发送，无论该位置有多远，失败情况也相同。位置位于该玩家所在的世界中。

带选项的粒子是 `block`、`block_marker`、`falling_dust`、`dust_pillar`、`block_crumble`、`dust`、`dust_color_transition`、`effect`、`instant_effect`、`entity_effect`、`tinted_leaves`、`flash`、`item`、`vibration`、`trail`、`shriek`、`sculk_charge`、`dragon_breath`、`current_down`、`bubble_column_up` 和四种 `geyser` 粒子。只有 `particle_show` 能显示它们。`particle` 是一个 NBT 复合标签，包含 `type` 及其选项，名称与 `/particle` 相同，可用 `calcite.kit.Particle` 生成：

| 方法 | 粒子 |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | 颜色为 `0xRRGGBB` 的粉尘，大小为 0.01 到 4。 |
| `Particle.dust_transition(from, to, scale: 1.0)` | 从一种颜色渐变为另一种颜色的粉尘。 |
| `Particle.block(state, name: "minecraft:block")` | 方块的碎屑，状态的写法与 `block_state_name` 返回的相同。`name` 用于选择其他由方块构成的粒子。 |
| `Particle.item(stack)` | 物品的碎屑，物品为 `item_make` 返回的内容。 |
| `Particle.of(name)` | 任意类型。`set(option, value)` 为它设置一个选项。 |

下面的命令在玩家周围显示橙色粉尘，附近的所有人都能看到：

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` 从 API 1.18 开始提供。更旧的服务器仍会加载插件，无论是原生插件还是 WASM 插件，但在那里该调用返回 `unsupported`，不显示任何粒子。插件自己注册的粒子类型也返回 `unsupported`，因此请先确认 `ctx.abi_version()` 不小于 `0x10012`，即 1.18。

参考文档（英文）：[world](../../../../../docs/plugins/api/world.md)、[block](../../../../../docs/plugins/api/block.md)。
