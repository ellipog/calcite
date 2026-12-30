---
title: 虚拟对象
description: 只存在于数据包中的对象，如全息图、Boss 栏和假方块，显示给插件选定的玩家。
---

# 虚拟对象

虚拟对象只存在于发送给部分玩家的数据包中：代替真实方块显示的方块、实体、浮动文字、Boss 栏等。服务器不为其保留任何方块或实体，只有向其显示的玩家才能看到它。

假方块、假实体、全息图、Boss 栏、侧边栏、队伍、玩家列表条目、对话框、相机和单人边界已经可用。详见[类型](#kinds)表。依赖其中任何功能之前，请先检查 `has_feature(FEATURE_VIRTUAL)`。

## 调用 {#calls}

对象创建时处于隐藏状态，逐个向玩家显示，并一次性对所有人销毁。这些调用需要 `virtual` 能力，该能力在申请后即授予。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `virtual_create(kind, spec)` | 根据一个 NBT 复合标签创建一个 `VIRTUAL_KIND_*` 类型的对象，此时尚不向任何人显示。区域或全局实例。 | 类型尚未实现时为 `unsupported`，`spec` 无法解码时为 `bad_layout`，违反该类型的规则时为 `bad_argument`，超过插件的 4096 个对象或所有插件对象共用的 128 MiB 时为 `denied`，服务器没有该世界时为 `not_found`，在 `mob_ai` 调用中为 `wrong_phase`。 |
| `virtual_update(object, spec)` | 更改 `spec` 给出的字段，并重新发送给能看到它的玩家。区域或全局实例。 | `bad_layout`、`bad_argument`，服务器没有该世界时为 `not_found`，超过玩家的上限或所有插件对象共用的 128 MiB 时为 `denied`。 |
| `virtual_show(object, player)` | 向调用方区域中的一名玩家显示对象。再次显示不会有任何效果。 | 玩家已离开时为 `stale_handle`，玩家在其他区域时为 `out_of_region`，超过其上限或所有插件对象共用的 128 MiB，或者对话框正由另一名玩家查看时为 `denied`。 |
| `virtual_hide(object, player)` | 对调用方区域中的一名玩家隐藏对象。再次隐藏不会有任何效果。 | 玩家已离开时为 `stale_handle`，玩家在其他区域时为 `out_of_region`。 |
| `virtual_destroy(object)` | 对所有能看到对象的玩家移除该对象。区域或全局实例。 | |

对于不属于该插件对象的句柄，每个调用都会以 `bad_handle` 失败；对于已销毁的对象，则以 `stale_handle` 失败。

一次插件调用（一个处理器、任务或命令）最多可以对其对象做 16384 次更改，这些更改总共最多涉及 1048576 个假方块：spec 中的方块计一次，对象被显示、隐藏、更改或销毁时，每发送给一个玩家再计一次。超过任一限制的更改以 `denied` 失败，但一次调用的第一个更改无论涉及多少方块都会执行，因此显示给许多玩家的对象总能被更改或销毁。

所有插件的对象共用一个 128 MiB 的总量，因此一个插件的对象可能让其他插件没有空间。对象按热重启携带它的内容计算：每个假方块 16 字节，假实体或全息图的字段（与其 256 KiB 上限计的字节相同），Boss 栏、记分板、玩家列表条目或对话框的字段，边界 64 字节，每个能看到它的玩家 16 字节，再加 32 字节以及它的世界名和插件 ID。创建、显示，或让对象占用更多的更新，若超过总量都以 `denied` 失败，服务器会记录一条点名该插件的警告，每个插件每分钟最多一条。销毁、隐藏，或让对象占用更少的更新，会归还空间。

调用返回时其更改生效，并在本 tick 结束时发送给玩家。同一次调用中后续的调用已经能看到这些更改，因此可以在一条命令中创建、显示并销毁一个对象。如果这次调用出错，它的所有更改都不会保留。

## 类型 {#kinds}

| 类型 | 说明 |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | 代替真实方块显示的[方块](#fake-blocks)。 |
| `VIRTUAL_KIND_FAKE_ENTITY` | 一个[实体](#fake-entities-and-holograms)，包括展示实体和[假玩家](#fake-players)。 |
| `VIRTUAL_KIND_HOLOGRAM` | 浮在某个位置的[几行文字](#fake-entities-and-holograms)。 |
| `VIRTUAL_KIND_BOSS_BAR` | 一个 [Boss 栏](#virtual-hud)。 |
| `VIRTUAL_KIND_SCOREBOARD` | [侧边栏、队伍，或分数](#virtual-hud)，分数显示在玩家列表中或名称下方。 |
| `VIRTUAL_KIND_TAB_LIST` | [玩家列表](#virtual-hud)的条目、页眉和页脚，或隐藏的玩家。 |
| `VIRTUAL_KIND_DIALOG` | 一个[对话框](#dialogs)界面。 |
| `VIRTUAL_KIND_CAMERA` | 玩家观看所用的[相机](#camera-and-border)位置。 |
| `VIRTUAL_KIND_WORLD_BORDER` | 只有该玩家能看到的[世界边界](#camera-and-border)。 |

## 对话框 {#dialogs}

用 `calcite.kit.Dialog.notice`、`Dialog.confirmation` 或带有最多八个按钮的 `Dialog` 构建对话框。将 `dialog.spec()` 传给 `virtual_create(VIRTUAL_KIND_DIALOG, ...)`，然后调用 `virtual_show` 向一名玩家显示。要向其他玩家显示同一对象，先调用 `virtual_hide`。更新会替换整个规格。

标题和每个标签都是 1 到 1024 字节的纯文本。`kind` 为 `notice`（一个按钮）、`confirmation`（两个按钮）或 `multi_action`。

一个对话框最多有 16 个输入项，按添加的顺序显示：

| 方法 | 输入项 | 应答中的值 |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | 文本框。 | 其文本，在 `fields` 中。 |
| `checkbox(name, label, initial: false)` | 复选框。 | 是否勾选，在 `flags` 中。 |
| `choice(name, label, options, initial: "")` | 在最多 64 个选项之间切换的按钮。`options` 将每个选项的 ID 映射到其标签。从 `initial` 开始，否则从第一个选项开始。 | 所选的 ID，在 `fields` 中。 |
| `number(name, label, start, end, step: 0.0, initial: none)` | 从 `start` 到 `end` 的滑块。从 `initial` 开始，否则从 `start` 开始；有 `step` 时，只会停在从那里算起的整步上。 | 其数值，在 `numbers` 中。 |

名称和选项 ID 为 1 到 32 个小写字母、数字和 `_`，两个输入项不能同名。文本框最多 64 行，同一对话框的所有文本框合计最多 8192 个字符。在多行文本框中，自动换行产生的行也计入行数，每行约 32 个字符。如果 `initial` 文本需要的行数超过文本框的行数，文本框会显示为空。`fields` 是添加最多八个 32 字符文本框的简便写法：它将每个名称映射到其标签，这些文本框排在其他输入项之前。

滑块的 `start` 小于 `end`，`initial` 介于两者之间，`step` 不大于两者之差。只有当到 `end` 的距离是整数个步长时，滑块才会停在 `end`。

`paragraph(text)` 和 `item(stack, description: "", tooltip: true, decorations: true)` 在消息下方添加最多 16 个文本和物品。`stack` 是 `item_make` 返回的内容，`description` 显示在物品旁边，`decorations` 是数量和耐久条。

自行编写规格 NBT 的插件使用 `inputs`：一个复合标签列表，每个包含 `kind`（`text`、`checkbox`、`choice` 或 `number`）、`name`、`label` 以及上述同名参数，其中 `options` 是 `{id, label}` 的列表。`body` 是 `{text}` 和 `{item, description, tooltip, decorations}` 的列表。`max_length` 和 `lines` 为 int，滑块的值为 float，开关值为 byte。在加入 `inputs` 和 `body` 之前的服务器会对包含其中任一项的规格返回 `bad_argument`。`abi_version` 为 1.18 或更高的服务器都支持这两项。

定义 `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` 并将对应组件加入 `@plugin`。应答包含对象、玩家、从零开始的按钮索引以及按输入项名称排列的值。这些值来自客户端，因此不要信任其中的文本：它可能包含在文本框中无法输入的字符，例如 `§`。对话框不可能给出的应答，例如包含不存在的选项或过长的文本，不会到达插件。新对话框替换旧对话框，每次显示只接受一次应答。重载会使旧显示失效，热重启不会保留对话框。

`/nick` 询问昵称，并将其显示在玩家名称之前：

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

这个表单询问颜色和数量：

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### 暂停界面中的对话框 {#pause-screen-dialogs}

`pause_dialog_set(dialog)` 在玩家的 Esc 界面上放置一个按钮，用于打开你的插件的对话框；`dialog_show(player, dialog)` 立即向一名玩家显示对话框。两者都接受与数据包中形式相同的对话框（NBT），并需要 `virtual`。按钮所写的操作由客户端自行执行，例如以玩家身份运行命令，因此不会调用 `@on_dialog` 处理函数。

- `pause_dialog_set` 对此后加入的玩家生效。请在 `"server_started"` 中调用，此时还没有人能加入；实时重载会移除对话框，因此还要在 `@on_reload` 中调用。传入空值也会将其移除。
- 按钮的文字是对话框的 `external_title`。它的 `title` 显示在对话框上方。
- 对于原版无法读取的对话框，两者都返回 `bad_argument`。服务器启动期间，`pause_dialog_set` 返回 `wrong_phase`。

[Servers 示例](../../plugins/samples/README.md#servers)同时使用了两者。

## 相机和边界 {#camera-and-border}

相机接受 `world`、`pos`（三个 double）和可选的 `rotation`（偏航和俯仰，两个 float）。它必须和玩家处于同一世界，位于玩家已加载的区块且在范围内。边界接受 `center`（两个 double）、`size`（double）、`warning_blocks` 和 `warning_time`（非负整数，时间以秒计），未指定时使用原版默认值。使用句柄最大的对象；隐藏后恢复下一层视图或游戏原有视图。真实边界不变。

## 虚拟界面 {#virtual-hud}

视图仅发送给选定玩家。玩家退出时清除其视图，重载插件时移除其对象。侧边栏或队员的视图重叠时，较大的对象句柄优先。移除后会显示下一层视图或世界记分板。

文本字段接受字符串或文本组件。更新可省略未更改的字段，但不能更改记分板模式。

- `VIRTUAL_KIND_BOSS_BAR`: `title` 为必填项；`progress` 是 0 到 1 的浮点数（默认 1）。整数 `color`、`overlay`、`flags` 默认为 0，范围分别为 0 到 6、0 到 4、0 到 7。
- `VIRTUAL_KIND_SCOREBOARD`: `mode: sidebar`（默认）接受 `title` 和最多 15 行 `lines`。`mode: team` 接受 `title`、可选的 `prefix`、`suffix`、整数 `color`（-1 表示无颜色，或 0 到 15）及 `members` 中最多 64 个不重复的名称（每个最多 40 字节）。 `mode: list` 和 `mode: below_name` 接受 `title` 以及 `scores` 复合标签，其中最多包含 64 个名称（每个最多 40 字节）及其对应的 NBT 整数分数。每个显示位置单独选择最大句柄。移除后恢复下一个叠加层或当前世界的计分项。
- 用 `VIRTUAL_KIND_TAB_LIST` 创建条目（`mode: entry`）时，`label` 为必填项。整数 `latency`（毫秒）和 `order` 均为非负数，默认为 0。 `order` 较大的条目排在前面。`mode: header_footer` 接受 `header` 和 `footer`。最大句柄优先，移除后恢复下一个叠加层或清空两项。

`mode: sidebar` 也可用最多 15 个 `entries` 代替 `lines`。每个复合标签包含文本 `label`、NBT 整数 `score`（可以为负数）和可选的 `number_format`：`{mode:"blank"}` 隐藏数字，`{mode:"styled",style:{bold:1b}}` 为数字设置样式，`{mode:"fixed",text:"Points"}` 则用文本替代数字。省略格式时直接显示整数。更新时设置 `entries` 会替换 `lines`，反之亦然。

`mode: team` 也接受 `name_tag_visibility`（`always`、`never`、`hideForOtherTeams`、`hideForOwnTeam`）、`collision_rule`（`always`、`never`、`pushOtherTeams`、`pushOwnTeam`），以及 NBT 字节布尔值 `friendly_fire` 和 `see_friendly_invisibles`（`0b` 或 `1b`）。两项规则默认为 `always`，两个标志默认为 `0b`。这些设置只发送给观看者，不改变服务器上的碰撞或战斗规则。

获得 `virtual` 权限后，可以用 `calcite.boss_bars` 向指定玩家显示 Boss 栏。用 `BossBar.named` 指定标题，或将 `title` 设为文本组件。默认的 Boss 栏为粉色，进度全满，没有分段，所有效果均已关闭。

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

更新时，省略的字段会保留原值。`progress` 必须是 0 到 1 之间的有限数，包含两端。指定 `flags` 会同时替换 `darken_screen`、`play_music` 和 `create_fog`。要关闭全部三种效果，请使用 `some(BarFlags {})`。`virtual_hide` 对一名玩家隐藏 Boss 栏，`virtual_destroy` 则为所有玩家移除该 Boss 栏。

使用 `calcite.scoreboards` 构建记分板。显示简单文本行时使用 `Sidebar.plain`，需要逐行指定分数和数字格式时使用 `SidebarRows.Entries`。要在玩家名称旁显示分数，请在 `ScoreView` 中选择 `ScoreSlot.PlayerList` 或 `ScoreSlot.BelowName`。

创建队伍时，先用 `var team = TeamView.named("Blue")` 定义队伍，再用 `team.members = some(["Alex"])` 设置成员。将 `VIRTUAL_KIND_SCOREBOARD` 和 `try team.spec()` 传给 `virtual_create`。使用 `virtual_show` 向玩家显示队伍。要隐藏名称标签，请定义 `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }`，然后将句柄和 `try patch.spec()` 传给 `virtual_update`。省略 `members` 时，Alex 会留在队伍中。设置 `members: some(List<String>())` 会移除虚拟队伍的所有成员。

获得 `virtual` 权限后，可用 `calcite.tab_list` 自定义某位玩家看到的玩家列表。使用 `VIRTUAL_KIND_TAB_LIST` 和 `.spec()` 为每种模式分别创建对象。用 `TabEntry` 添加条目，用 `TabHeader` 设置页眉和页脚，用 `HiddenPlayers` 指定要隐藏的玩家。更新对象时不能更改模式。

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

向 `clear_tab_footer` 传入 `TabHeader` 对象的句柄。省略 `header` 会保留原有页眉。要清空某个字段，将其设为 `some(Tag.String(""))`。向 `set_hidden_players` 传入 `HiddenPlayers` 对象的句柄和最多 64 个互不重复的 `calcite.Uuid` 值（`most` 和 `least`）。每次更新都会替换整个列表。传入空列表后，仅被此对象隐藏的玩家会重新显示。 `hidden.spec()` 会将每个 UUID 编码为字符串。

`mode: hidden_players` 的 `players` 是一个列表，最多包含 64 个不重复的玩家 UUID 字符串。只要还有一个显示中的对象隐藏某个 UUID，该玩家就不会出现在此观看者的列表中，即使重新加入也一样。这不会移除玩家资料，也不会影响实体或皮肤。隐藏或销毁最后一个相关对象，或重载其插件后，条目会恢复。热重启会保留已加载插件的隐藏设置，并恢复仅由未加载插件隐藏的条目。

## 假方块 {#fake-blocks}

一个假方块对象是同一世界中的一组方块状态：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `world` | String | 世界，如 `"overworld"` 或 `"minecraft:the_nether"`。创建时必须提供。 |
| `blocks` | 复合标签列表 | 每项包含 `pos`（x、y、z 组成的 `IntArray`）和 `state`（`Int` 类型的方块状态 ID）。 |

更新时可以只给出其中一个字段，未给出的字段保持不变。不允许其他字段，每个位置只能出现一次，状态必须是服务器拥有的。一个对象最多包含 4096 个方块，一个 spec 最多 256 KiB，每个玩家在所有插件的对象中最多看到 65536 个假方块。

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

当显示给某个玩家的两个对象覆盖同一位置时，最后创建的那个优先。隐藏或销毁它后，会重新显示另一个；如果没有其他对象，则显示真实方块。

只有客户端能看到假方块。服务器做出的所有判断仍然使用真实方块：

- 光照来自真实方块。客户端会像对待收到的任何方块一样为假方块计算光照。
- 客户端会与假方块发生碰撞，服务器则不会。站在悬空假地板上的玩家在服务器看来是在漂浮，服务器会在 80 tick 后以飞行为由将其踢出，就像对待站在只有其客户端才有的方块上的玩家一样。当客户端声称自己站在地面上而脚下什么都没有时，服务器会重新发送玩家脚下的方块，而这些方块会显示假地板。
- 假方块会隐藏真实方块的方块实体：假方块显示期间不发送其数据，隐藏后会重新发送。假箱子或假告示牌没有方块实体，因此显示为空的箱子或空白的告示牌。

## 假实体和全息图 {#fake-entities-and-holograms}

假实体对象是一个实体，可以是能发送给客户端的任何类型，末影龙除外。全息图是一个朝向观看者的文本展示实体，其文字由若干行组成。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `world` | String | 世界。创建时必须提供。 |
| `pos` | 3 个 double 的列表 | 位置：x、y 和 z。创建时必须提供。 |
| `rotation` | 2 个 float 的列表 | 偏航角和俯仰角，单位为度。未给出时为 0 和 0。 |
| `range` | Int | 玩家在水平方向上多少格以内能看到它，从 1 到其类型自身的范围，默认值也是该范围。 |
| `type` | String | 仅限假实体。实体类型，如 `"zombie"` 或 `"minecraft:block_display"`。创建时必须提供。 |
| `data` | Int | 仅限假实体。生成数据包中的数据，如下落方块的状态 ID，和真实的下落方块一样，按每个客户端对该状态的编号发送给它。未给出时为 0。 |
| `invisible` | Byte | 仅限假实体。1 表示隐形，否则为 0。 |
| `pose` | String | 仅限假实体。姿势，用小写名称表示，如 `"crouching"` 或 `"sleeping"`。 |
| `name` | String | 仅限[假玩家](#fake-players)。名称，1 到 16 个字符。假玩家必须有名称。 |
| `skin` | 复合标签 | 仅限[假玩家](#fake-players)。皮肤，格式与 `player_skin` 返回的相同。空复合标签表示默认皮肤，未给出时也是默认皮肤。 |
| `equipment` | 复合标签 | 仅限生物类型的假实体。它手持和穿戴的物品堆，格式与 `item_make` 返回的相同，按槽位给出：`mainhand`、`offhand`、`head`、`chest`、`legs`、`feet`、`body` 和 `saddle`。空复合标签会清空该槽位。需要 API 1.65。 |
| `look_range` | Int | 仅限生物类型的假实体。玩家在多少格以内时它会看向该玩家，0 到 64。每个玩家都会看到它在看自己，更远的玩家看到它朝向自身的 `rotation`。不给出时为 0，即从不看向玩家。需要 API 1.65。 |
| `lines` | 列表 | 仅限全息图。每行是一个字符串或文本组件，最多 256 行。 |
| `nbt` | 复合标签 | 按实体存档数据中的形式给出的值，取自下面的列表。 |

任何类型都可以在 `nbt` 中给出 `CustomName`、`CustomNameVisible`、`Silent`、`NoGravity`、`Glowing` 和 `TicksFrozen`。方块、物品或文本展示实体还可以给出展示字段（`transformation`、`billboard`、`brightness`、`view_range`、`shadow_radius`、`shadow_strength`、`width`、`height`、`glow_color_override`、`interpolation_duration`、`start_interpolation`、`teleport_duration`）以及各自的字段：`block_state`；`item` 和 `item_display`；或 `text`、`line_width`、`text_opacity`、`background`、`shadow`、`see_through`、`default_background` 和 `alignment`。交互实体可以给出 `width`、`height` 和 `response`。值按实体自身的加载方式读取，因此无法读取的值保持默认。全息图的文字来自其 `lines`，而不是 `nbt`。

更新时可以给出其中任意字段，其余保持不变。`nbt` 中的值会加到之前给出的值上。新的 `type` 会采用该类型的范围，除非给出了 `range`，并且只保留任何类型都能有的 `nbt` 值，假玩家的 `name` 和 `skin` 以及 `equipment` 和 `look_range` 也会被去掉。更新中的 `equipment` 只改变给出的槽位。每个玩家在所有插件的对象中最多看到 4096 个假实体。一个对象的字段，连同其各行和所有更新的 `nbt` 值，最多占 256 KiB，其中每个字符串以 Modified UTF-8 计最多 65535 字节，列表和复合标签按热重启保留的形式最多嵌套 512 层，在这种形式中每行位于 4 层之内，`nbt` 的值位于 2 层之内。它们在一次调用的 1048576 个假方块中计为 1 个，每 16 字节再计 1 个。只给出 `pos`、`rotation` 或两者的更新计为 1 个，每向一名玩家显示再计 1 个，因此移动实体时请省略其他字段。一个插件的假实体和全息图合计最多占 32 MiB，超出的创建或更新返回 `denied`。

更新中还可以给出 `animation`，即生物类型的假实体做一次的动作：`swing_main_hand`、`swing_off_hand` 或 `hurt`。手会按其中物品的方式挥动，`hurt` 不会发出声音。只有当时该实体在其范围内的玩家能看到，并且不会保存任何内容。可以单独给出，也可以与 `pos` 和 `rotation` 一起给出，合起来与只移动时计数相同。需要 API 1.65。

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

与真实实体一样，当假实体位于玩家客户端已有的区块中，且水平距离不超过其范围与玩家视距中较小的一个时，会发送给向其显示的玩家。超出后会被移除，回来时再次发送。移动或值的更改会照此发送，更改类型、世界、名称或皮肤则会先移除再重新发送。

只有客户端能看到假实体。它不会自行移动、下落或发出声音。它的网络 ID 是负数，因此绝不会占用真实实体的 ID 或与之共用。如果插件的原始数据包在某个客户端上生成了一个带有假实体 ID 的真实实体，假实体会在该客户端上移到另一个 ID。

订阅 `virtual_interact` 即可接收玩家对你的插件向其显示的假实体发起的攻击和使用操作。事件包含玩家、虚拟对象句柄和操作类型。使用操作还包含所用的手、相对于实体的命中位置，以及玩家是否按住潜行键。这三个值由客户端提供。服务器不会执行原版操作，也会忽略对插件重载时已移除的假实体的点击。

## 假玩家 {#fake-players}

类型为 `player` 的假实体就是假玩家，例如店主。需要 API 1.65，较旧的服务器会返回 `bad_argument`。

`calcite.kit.FakeEntity` 用来构建规格。更新时从一个空的开始，只给出要改变的内容。

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

它的用法与其他假实体相同，点击也一样。它不会出现在玩家列表中，服务器也不会把它算作玩家。不过，在聊天栏输入时，客户端仍会提示它的名称。

头顶的文字是 `name`，而不是 `CustomName`。要给文字上色、隐藏文字或在前后添加内容，请创建一个 `members` 中包含该名称的[队伍](#virtual-hud)，并向同样的玩家显示。与真实玩家同名的假玩家和对方同属一个队伍，因此给其中一个设置的前缀或颜色也会显示在另一个上。

客户端只显示经 Mojang 签名的皮肤，因此也要给出 `signature`。没有签名时会显示默认皮肤。

## 一次性显示 {#showing-something-once}

以下六个调用只改变一名玩家看到的内容，之后没有任何东西需要隐藏或销毁。世界、实体以及其他人看到的内容都保持不变。它们同样需要 `virtual` 能力。

| 调用 | 显示 | 持续到 |
| --- | --- | --- |
| `player_show_blocks` | 最多 4096 个其他方块。 | 客户端再次收到该方块。 |
| `player_show_block_entity` | 方块实体的其他数据，例如告示牌上的文字。 | 客户端在该处收到其他数据或其他方块，或玩家将其破坏。 |
| `player_show_destroy_progress` | 方块上的裂纹。 | 你将其清除，或过了 20 秒。 |
| `player_show_equipment` | 玩家、生物或盔甲架身上的其他装备。 | 槽位中的实际内容改变，或客户端看不到该实体。 |
| `player_show_effect` | 活体实体身上的状态效果。 | 你将其显示为已消失。 |
| `player_show_entity_event` | 实体的事件，例如使用图腾。 | 播放结束。 |

服务器不会记录它显示过什么。方块改变、所在区块被重新发送或玩家使用该方块时，服务器会再次发送它；玩家站在上面而那里实际上什么都没有时也会如此，因此这样显示的地板会在玩家脚下消失。破坏一个实际上不存在的方块并不能去掉它，因为客户端会把它放回去。需要一直保留的内容，请使用[假方块](#fake-blocks)或[假实体](#fake-entities-and-holograms)。

`calcite.illusions` 用来构建这些调用所需的数据，并恢复原样。在下面的示例中，Boss 的武器在只有 `viewer` 能看到的方块上碎裂，之后 `mend` 会让玩家看到那里真实的样子：

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

客户端没有的内容会被略过，且不报错：未收到的区块中的方块，以及离它太远或[对它隐藏](players.md#hiding-players-and-entities)的实体。还有几点需要注意：

- 玩家在自己身上看到的效果会作用于自己的客户端。飘浮会让玩家升起，服务器则会以飞行为由将其踢出。
- 客户端从不自行结束效果。`hide_effect` 将其显示为已消失，`restore_effect` 则向玩家显示其真正拥有的效果。
- 裂纹属于造成它的实体，同一时间只显示在一个方块上。没有破坏者的裂纹，请用小于 0 的数代替实体。所有插件共用这些数。
- live 实例可以使用前三个调用，裂纹用数字指定。其余调用要在区域中查找实体，在那里会以 `unsupported` 失败。

## 重载和重启 {#reloads-and-restarts}

重载时，新版本加载完成后，旧版本的对象会从每个玩家那里移除，旧句柄从此失效。如果重载失败，旧版本保留它的对象。卸载插件，或在出错后禁用插件，都会移除它的对象。

热重启会保留除对话框以外的每个对象、它的句柄以及能看到它的玩家。仍在游戏中的玩家继续看到原来看到的内容；重新经过配置阶段的玩家会收到包含假方块的区块。接管玩家时，假实体会被移除并重新发送。如果某个插件在新进程中没有加载，它的对象会被移除，并重新发送真实方块。如果携带的内容超过某个上限（例如 128 MiB 的总量），放不下的对象会按创建顺序以同样方式被移除。

离开的玩家重新加入后什么都看不到。请重新向他们显示这些对象。

背后没有方块的容器界面是[物品栏](inventories.md)中的 `inventory_open_virtual`。[玩家](players.md)中的 `player_set_prefix` 和 `player_set_suffix` 也使用 `virtual` 能力。

参考文档（英文）：[virtual](../../../../../docs/plugins/api/virtual.md)。
