---
title: Virtual objects
description: Objects that exist only in packets, such as holograms, boss bars and fake blocks, shown to the players a plugin picks.
---

# Virtual objects

A virtual object exists only in the packets some players are sent: blocks shown in place of the real ones, entities, floating text, boss bars and so on. The server keeps no block or entity for it, and only the players it's shown to see it.

Fake blocks, fake entities, holograms, boss bars, sidebars, teams, tab entries, dialogs, cameras and per-player borders work. See the [kinds](#kinds) table. Check `has_feature(FEATURE_VIRTUAL)` before relying on any of it.

## Calls

An object is created hidden, shown to players one at a time, and destroyed for everyone at once. The calls need the `virtual` capability, which is granted on request.

| Call | Does | Fails with |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Creates an object of a `VIRTUAL_KIND_*` kind from an NBT compound, shown to no one yet. Region or global instance. | `unsupported` for a kind that isn't built, `bad_layout` if `spec` doesn't decode, `bad_argument` if it breaks the kind's rules, `denied` past the plugin's 4096 objects or the 128 MiB every plugin's objects share, `not_found` for a world the server doesn't have, `wrong_phase` in a `mob_ai` call. |
| `virtual_update(object, spec)` | Changes the fields `spec` gives and resends the object to the players who see it. Region or global instance. | `bad_layout`, `bad_argument`, `not_found` for a world the server doesn't have, `denied` past a player's limit or the 128 MiB every plugin's objects share. |
| `virtual_show(object, player)` | Shows the object to a player in the calling region. Showing it again does nothing. | `stale_handle` if the player left, `out_of_region` for a player elsewhere, `denied` past their limit or the 128 MiB every plugin's objects share, or for a dialog another player is looking at. |
| `virtual_hide(object, player)` | Hides the object from a player in the calling region. Hiding it again does nothing. | `stale_handle` if the player left, `out_of_region` for a player elsewhere. |
| `virtual_destroy(object)` | Removes the object from every player who sees it. Region or global instance. | |

Every call also fails with `bad_handle` for a handle that isn't one of the plugin's objects, and `stale_handle` for one already destroyed.

One invocation (a handler, task or command) may make at most 16384 changes to its objects, and they may touch at most 1048576 fake blocks in all: a spec's blocks count once, and again for each player who's sent them as an object is shown, hidden, changed or destroyed. A change past either fails with `denied`, except an invocation's first change, which goes through however many blocks it touches, so an object shown to many players can always be changed or destroyed.

Every plugin's objects share one total of 128 MiB, so one plugin's objects can leave no room for another's. An object counts what a hot restart carries of it: 16 bytes for each fake block, a fake entity's or hologram's fields (the same bytes its 256 KiB limit counts), the fields of a boss bar, scoreboard, tab entry or dialog, 64 bytes for a border, 16 bytes for each player it's shown to, and 32 bytes with its world's and plugin's names. A create, a show, or an update that makes an object take more fails with `denied` past the total, and the server logs a warning naming the plugin, at most once a minute for each plugin. A destroy, a hide, or an update that makes an object take less gives the room back.

A call's changes take effect when it returns, and the players are sent them at the end of the tick. Later calls in the same invocation already see them, so an object can be created, shown and destroyed in one command. If the invocation faults, none of its changes stand.

## Kinds

| Kind | Is |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Blocks](#fake-blocks) shown in place of the real ones. |
| `VIRTUAL_KIND_FAKE_ENTITY` | An [entity](#fake-entities-and-holograms), display entities and [fake players](#fake-players) included. |
| `VIRTUAL_KIND_HOLOGRAM` | [Lines of text](#fake-entities-and-holograms) floating at a position. |
| `VIRTUAL_KIND_BOSS_BAR` | A [boss bar](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | A [sidebar, a team, or scores](#virtual-hud) in the tab list or below names. |
| `VIRTUAL_KIND_TAB_LIST` | A [tab list](#virtual-hud) entry, header and footer, or hidden players. |
| `VIRTUAL_KIND_DIALOG` | A [dialog](#dialogs) screen. |
| `VIRTUAL_KIND_CAMERA` | A [camera](#camera-and-border) position the player sees from. |
| `VIRTUAL_KIND_WORLD_BORDER` | A [world border](#camera-and-border) only that player sees. |

## Dialogs

Build a dialog with `calcite.kit.Dialog.notice`, `Dialog.confirmation`, or a `Dialog` with up to eight buttons. Pass `dialog.spec()` to `virtual_create(VIRTUAL_KIND_DIALOG, ...)` and call `virtual_show` for one player. Use `virtual_hide` before showing the same object to a different player. Updating a dialog replaces its whole spec.

The title and every label are 1 to 1024 bytes of plain text. `kind` is `notice` (one button), `confirmation` (two) or `multi_action`.

A dialog has up to 16 inputs, shown in the order they're added:

| Method | Input | In the answer |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | A text box. | Its text, in `fields`. |
| `checkbox(name, label, initial: false)` | A checkbox. | Whether it's ticked, in `flags`. |
| `choice(name, label, options, initial: "")` | A button that switches between up to 64 options. `options` maps each option's ID to its label. It starts on `initial`, or on the first option. | The chosen ID, in `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | A slider from `start` to `end`. It starts on `initial`, or on `start`, and with a `step` it only stops at whole steps from there. | Its number, in `numbers`. |

Names and option IDs are 1 to 32 lowercase letters, digits and `_`, and two inputs can't have the same name. A text box has up to 64 lines, and the text boxes of one dialog hold up to 8192 characters together. In a box of several lines, wrapped text counts as lines too, about 32 characters each, and an `initial` text that needs more lines than the box has leaves it empty. `fields` is a shorter way to add up to eight text boxes of 32 characters: it maps each name to its label, and they come before the other inputs.

A slider's `start` is below its `end`, `initial` is between them, and `step` is no larger than the distance between them. The slider stops on `end` only if that's a whole number of steps away.

`paragraph(text)` and `item(stack, description: "", tooltip: true, decorations: true)` add up to 16 texts and items under the message. `stack` is what `item_make` returns, `description` is shown beside it, and `decorations` is its count and damage bar.

A plugin that writes the spec's NBT itself gives `inputs`, a list of compounds with `kind` (`text`, `checkbox`, `choice` or `number`), `name`, `label` and the arguments above by the same names, where `options` is a list of `{id, label}`. `body` is a list of `{text}` and `{item, description, tooltip, decorations}`. `max_length` and `lines` are ints, a slider's values floats, and what's on or off bytes. A server from before `inputs` and `body` were added returns `bad_argument` for a spec with either of them. Every server whose `abi_version` is 1.18 or newer takes both.

Add a handler `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` and include its part in `@plugin`. The answer gives the object, the player, a zero-based button index and the values by input name. The values come from the client, so don't trust the text in them: it can have characters nobody can type in the box, such as `§`. An answer the dialog can't have given, such as one with an option it doesn't have or a text that's too long, never reaches the plugin. A newer dialog replaces the previous one; each showing accepts at most one answer. Reload invalidates the old showing, and dialogs do not survive hot restart.

`/nick` asks for a nickname and shows it before the player's name:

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

This form asks for a colour and a number:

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

### Pause screen dialogs

`pause_dialog_set(dialog)` puts a button on players' Esc screen that opens a dialog of your plugin's, and `dialog_show(player, dialog)` shows a player one at once. Both take the dialog as a data pack has it, in NBT, and need `virtual`. The client does what the buttons say by itself, such as running a command as the player, so no `@on_dialog` handler is called.

- `pause_dialog_set` is for players who join from then on. Call it in `"server_started"`, before anyone can join, and in `@on_reload`, as a live reload takes the dialog away. An empty one takes it away too.
- The button's text is the dialog's `external_title`. Its `title` goes over the dialog.
- Both return `bad_argument` for a dialog vanilla can't read. `pause_dialog_set` returns `wrong_phase` while the server starts.

The [Servers sample](../../plugins/samples/README.md#servers) uses both.

## Camera and border

The camera takes `world`, `pos` (three doubles) and optional `rotation` (yaw and pitch, two floats). It works in the viewer's world, in range and in a chunk already sent to the viewer. The border takes optional `center` (two doubles), `size` (double), `warning_blocks` and `warning_time` (nonnegative integers, time in seconds). Omitted fields use vanilla defaults. The highest handle wins; hiding it restores the next view or the game's own. The real border does not change.

## Virtual HUD

Boss bars, sidebars, teams and tab entries are sent only to their viewers, in any dimension. Quitting drops that player's view; reloading removes the plugin's objects. Where sidebars or team memberships overlap, the highest object handle wins. Removing it restores the next overlay or the current world scoreboard.

Text fields take strings or text components. Updates can omit unchanged fields but cannot switch scoreboard modes.

- `VIRTUAL_KIND_BOSS_BAR`: `title` is required. `progress` is a float from 0 to 1 (default 1). Integers `color`, `overlay` and `flags` default to 0 and accept 0 to 6, 0 to 4 and 0 to 7 respectively.
- `VIRTUAL_KIND_SCOREBOARD`: The default `mode: sidebar` takes `title` and up to 15 text `lines`. `mode: team` takes `title`, optional `prefix` and `suffix`, integer `color` (-1 for none, or 0 to 15), and up to 64 distinct score holder names in `members` (40 bytes each). `mode: list` and `mode: below_name` take `title` and a `scores` compound of up to 64 score holder names (up to 40 bytes each) mapped to NBT ints. The highest handle wins independently per display slot. Removing it restores the next overlay or the current world objective.
- For `VIRTUAL_KIND_TAB_LIST`, creating an entry (`mode: entry`) requires `label`. Integers `latency` (milliseconds) and `order` are nonnegative and default to 0. Entries with a higher `order` come first. `mode: header_footer` takes `header` and `footer`. The highest handle wins. Removing it restores the next overlay or clears both fields.

`mode: sidebar` also accepts up to 15 `entries` instead of `lines`. Each compound has a text `label`, an NBT int `score` (negative values allowed), and an optional `number_format`: `{mode:"blank"}` hides the number, `{mode:"styled",style:{bold:1b}}` styles it, and `{mode:"fixed",text:"Points"}` replaces it with text. Without a format the number is shown as a plain integer. An update that sets `entries` replaces `lines`, and vice versa.

`mode: team` also accepts `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`), and the NBT byte booleans `friendly_fire` and `see_friendly_invisibles` (`0b` or `1b`). The defaults are `always`, `always`, and `0b` for both flags. These settings are sent to the viewer only and do not change server-side collisions or combat.

With the `virtual` grant, use `calcite.boss_bars` to show a boss bar to selected players. Supply a title with `BossBar.named` or set `title` to a text component. The default bar is full, pink and unsegmented, with all flags off.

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

An update keeps omitted fields. `progress` must be finite and between 0 and 1 inclusive. Supplying `flags` replaces `darken_screen`, `play_music` and `create_fog` together. Use `some(BarFlags {})` to clear all three. Use `virtual_hide` to hide the bar from one player and `virtual_destroy` to remove it for everyone.

Use `calcite.scoreboards` to build a scoreboard. Start with `Sidebar.plain` for simple lines or `SidebarRows.Entries` for individual scores and number formats. Use `ScoreView` with `ScoreSlot.PlayerList` or `ScoreSlot.BelowName` for scores next to player names.

For a team, start with `var team = TeamView.named("Blue")` and set `team.members = some(["Alex"])`. Pass `VIRTUAL_KIND_SCOREBOARD` and `try team.spec()` to `virtual_create`. Show the team to a player with `virtual_show`. To hide the name tags, set `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` and pass the handle and `try patch.spec()` to `virtual_update`. Omitting `members` keeps Alex on the team. Setting `members: some(List<String>())` clears the overlay’s membership.

With the `virtual` grant, use `calcite.tab_list` to build a tab list for one viewer. Create a separate object for each mode with `VIRTUAL_KIND_TAB_LIST` and `.spec()`. Use `TabEntry` for an entry, `TabHeader` for the header and footer, and `HiddenPlayers` for the players to hide. Updates must keep the same mode.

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

Pass the handle of a `TabHeader` object to `clear_tab_footer`. Omitting `header` keeps it unchanged. Set either field to `some(Tag.String(""))` to clear it. For `set_hidden_players`, pass the handle of a `HiddenPlayers` object and up to 64 distinct `calcite.Uuid` values (`most` and `least`). Each update replaces the list. An empty list reveals anyone this object alone hid. `hidden.spec()` encodes each UUID as a string.

`mode: hidden_players` takes `players`, a list of up to 64 distinct player UUID strings. Each UUID stays unlisted for this viewer while any shown object hides it, including when that player rejoins. Hiding a tab entry does not remove the profile or affect the entity or its skin. Hiding or destroying the last such object, or reloading its plugin, restores the entry. A hot restart keeps the hides of loaded plugins and restores entries hidden only by plugins that did not load.

## Fake blocks

A fake block object is a set of block states in one world:

| Field | Type | Is |
| --- | --- | --- |
| `world` | String | The world, such as `"overworld"` or `"minecraft:the_nether"`. Required on create. |
| `blocks` | List of compounds | Each a `pos`, an `IntArray` of x, y and z, and a `state`, an `Int` block state ID. |

An update may give either field, and keeps the one it doesn't give. No other fields are allowed, a position may appear once, and a state must be one the server has. An object holds at most 4096 blocks, a spec at most 256 KiB, and each player sees at most 65536 fake blocks across every plugin's objects.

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

Where two objects shown to a player cover the same position, the one created last wins. Hiding or destroying it shows the other again, or the real block where none is left.

Only the client sees a fake block. The server goes on using the real one for everything it decides:

- Light comes from the real block. The client lights the fake one as it would any block it was sent.
- The client collides with the fake block and the server doesn't. A player standing on a fake floor over air is floating to the server, which kicks them for flying after 80 ticks as it would a player on a block only their client has. When the client says it's on the ground with nothing under it, the server sends the blocks under the player again, and those show the fake floor.
- A fake block hides the real block's block entity: its data isn't sent while the fake block is shown, and is sent again when it's hidden. A fake chest or sign gets no block entity, so it's shown empty or blank.

## Fake entities and holograms

A fake entity object is one entity of any type a client can be sent, except an ender dragon. A hologram is a text display that faces whoever looks at it, its text made from lines.

| Field | Type | Is |
| --- | --- | --- |
| `world` | String | The world. Required on create. |
| `pos` | List of 3 doubles | Where it is: x, y and z. Required on create. |
| `rotation` | List of 2 floats | Its yaw and pitch, in degrees. 0 and 0 if not given. |
| `range` | Int | How many blocks away, across, a player sees it from, 1 up to its type's own range, which is also the default. |
| `type` | String | Fake entity only. Its entity type, such as `"zombie"` or `"minecraft:block_display"`. Required on create. |
| `data` | Int | Fake entity only. The spawn packet's data, such as a falling block's state ID, which each client is sent as it numbers that state, as for a real falling block. 0 if not given. |
| `invisible` | Byte | Fake entity only. 1 for invisible, 0 if not. |
| `pose` | String | Fake entity only. Its pose, by its name in lowercase, such as `"crouching"` or `"sleeping"`. |
| `name` | String | [Fake player](#fake-players) only. Its name, 1 to 16 characters. A fake player must have one. |
| `skin` | Compound | [Fake player](#fake-players) only. Its skin, as `player_skin` gives it. An empty one is the default skin, as is none given. |
| `equipment` | Compound | Fake entity only, of a living type. The stacks it holds and wears, as `item_make` gives them, by slot: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` and `saddle`. An empty compound empties its slot. Needs API 1.65. |
| `look_range` | Int | Fake entity only, of a living type. How many blocks off a player may be for it to look at them, 0 to 64. Each player sees it look at themselves, and players further off see it face its `rotation`. 0 if not given, which is never. Needs API 1.65. |
| `lines` | List | Hologram only. Each line a string or a text component, at most 256. |
| `nbt` | Compound | Values as the entity's save data has them, from the list below. |

`nbt` may give `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` and `TicksFrozen` for any type. A block, item or text display may also give its display fields (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`), and its own: `block_state`; `item` and `item_display`; or `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` and `alignment`. An interaction may give `width`, `height` and `response`. A value is read as the entity's own load reads it, so one it can't read is left at its default. A hologram's text comes from its `lines`, not `nbt`.

An update may give any of these fields and keeps the rest. Values in `nbt` are added to those given before. A new `type` takes that type's range unless `range` is given, and keeps only the `nbt` values any type may have, so a fake player's `name` and `skin` go too, and so do `equipment` and `look_range`. An update's `equipment` changes only the slots it gives. Each player sees at most 4096 fake entities across every plugin's objects. An object's fields, with its lines and every update's `nbt` values, take at most 256 KiB, its strings at most 65535 bytes each in Modified UTF-8, and its lists and compounds at most 512 levels deep as a hot restart carries them, where a line sits four levels in and an `nbt` value two. They count toward an invocation's 1048576 fake blocks as one, and one more for each 16 bytes. An update that gives only `pos`, `rotation` or both counts as one, and one more for each player it's shown to, so leave the other fields out when you move an entity. One plugin's fake entities and holograms take at most 32 MiB in all, and a create or update past that is `denied`.

An update may also give `animation`, which a fake entity of a living type does once: `swing_main_hand`, `swing_off_hand` or `hurt`. A hand swings as the item in it does, and `hurt` makes no sound. Only players who have the entity in range at that moment see it, and nothing of it is kept. Give it alone or with `pos` and `rotation`, which together count no more than a move. Needs API 1.65.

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

A player is sent a fake entity they're shown once it's in a chunk their client has, and no further away across than its range or their view distance, whichever is less, as for a real entity. It's removed when it goes out of that, and sent again when it comes back. A move or a change to its values is sent as that, and a change of type, world, name or skin removes it and sends it again.

Only the client sees a fake entity. It doesn't move, fall or make sounds by itself. Its network ID is negative, so it never takes or shares one with a real entity. If a plugin's raw packet spawns a real entity with a fake entity's ID on a client, the fake one is moved to another ID on that client.

Subscribe to `virtual_interact` to receive attacks and uses on your own spawned fake entities. The event gives the player, the virtual object handle, and the action. A use also includes the hand, the hit position relative to the entity, and whether the player held sneak. These three values come from the client. No vanilla action runs, and clicks on a fake entity removed by a plugin reload are ignored.

## Fake players

A fake entity of type `player` is a fake player, such as a shopkeeper. It needs API 1.65: an older server fails with `bad_argument`.

`calcite.kit.FakeEntity` builds the spec. For an update, start with an empty one and give it only what changes.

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

It works like any other fake entity, clicks included. It isn't in the tab list, and the server doesn't count it as a player. The client still suggests its name while typing in chat.

The text above its head is its `name`, not `CustomName`. To color or hide that text, or add to it, create a [team](#virtual-hud) with the name in `members` and show it to the same players. A fake player with the same name as a real one shares their team, so a prefix or color given to one shows on both.

Clients only show a skin that Mojang has signed, so give its `signature` too. Without it they show the default skin.

## Showing something once

Six calls change what one player sees and leave nothing to hide or destroy later. The world, the entity and what everyone else sees stay as they are. They need the `virtual` capability too.

| Call | Shows | Lasts until |
| --- | --- | --- |
| `player_show_blocks` | Up to 4096 other blocks. | The client is sent the block again. |
| `player_show_block_entity` | Other data in a block entity, such as a sign's text. | The client is sent other data or another block there, or the player breaks it. |
| `player_show_destroy_progress` | Cracks in a block. | You clear them, or 20 seconds have passed. |
| `player_show_equipment` | Other gear on a player, mob or armor stand. | What's really in the slot changes, or the client loses sight of the entity. |
| `player_show_effect` | A mob effect on a living entity. | You show it gone. |
| `player_show_entity_event` | An entity's event, such as a totem being used. | It has played. |

The server keeps no record of what it showed. It sends a block again when the block changes, its chunk is sent again or the player uses it, and also once they stand on it with nothing really there, so a floor shown like this drops away under them. Breaking a shown block with nothing really there doesn't get rid of it, as the client puts it back. For anything that has to stay, use a [fake block](#fake-blocks) or a [fake entity](#fake-entities-and-holograms).

`calcite.illusions` builds what the calls take and puts things back. Here, a boss's weapon breaks on a block only `viewer` sees, until `mend` shows them what's really there:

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

What the client doesn't have is left out without an error: blocks in chunks it wasn't sent, and entities too far away for it or [hidden from it](players.md#hiding-players-and-entities). A few things to know:

- An effect shown to the player who seems to have it acts on their own client. Levitation lifts them, and the server kicks them for flying.
- A client never ends an effect by itself. `hide_effect` shows it gone, and `restore_effect` shows players what they really have.
- Cracks belong to whoever makes them, and show in one block at a time. For cracks nobody makes, pass a number below 0 in place of the entity. All plugins share those numbers.
- A live instance can make the first three calls, with a number for the cracks. The others look for an entity in a region and fail with `unsupported` there.

## Reloads and restarts

A reload removes the old version's objects from every player once the new version has loaded, and the old handles are stale from then. If the reload fails, the old version keeps its objects. Unloading a plugin, or disabling it after a fault, removes its objects.

A hot restart carries every object except dialogs, with its handle and who sees it. A player kept in play goes on seeing what they saw, and one sent through configuration again is sent their chunks with the fake blocks in. Fake entities are removed and sent again as the player is taken over. If a plugin doesn't load in the new process, its objects are removed and the real blocks are sent again. If what's carried is past a limit, such as the 128 MiB total, the objects that don't fit, in the order they were made, are removed the same way.

A player who leaves sees nothing on rejoining. Show them the objects again.

A container screen with no block behind it is `inventory_open_virtual`, on [Inventories](inventories.md). `player_set_prefix` and `player_set_suffix`, on [Players](players.md), also use the `virtual` capability.

Reference: [virtual](api/virtual.md).
