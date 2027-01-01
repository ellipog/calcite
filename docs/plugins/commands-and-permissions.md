---
title: Commands and permissions
description: Registering commands with @command, reading their arguments, replying, and gating them with permission nodes.
---

# Commands and permissions

A plugin registers its commands while it loads. The host merges them into vanilla's Brigadier tree, so clients complete and check their arguments as they do vanilla's. A command can require a permission node: a player without the node isn't sent the command and can't run it. A plugin registers its nodes at load too, each with who has it by default.

## Example

`/ping` shows a player's latency. Everyone may check their own, and operators of level 2 and up may check anyone's. The console and RCON can run it too, naming a player.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

The plugin requests the `commands` capability in `plugin.toml`, which is granted on request.

## Commands with @command

`@command("name")` goes on a function and registers it as `/name` when the plugin loads. Its parameters say how it runs:

- The first is the context. With `ctx: RegionCtx`, only players run it, in the region they're in. With `ctx: GlobalCtx`, it runs in the global instance, and the console and RCON can run it as well as players. With `ctx: ServerCtx`, for a plugin granted `whole_world`, it runs in the server scope, and players, the console and RCON can run it.
- An optional `src: Source` next says who ran it: `Source.Player(p)`, `Source.Console` or `Source.Rcon`. `src.player()` gives the player, if a player ran it.
- The rest are the command's arguments, in order. An argument whose type is optional (`Player?`) or that has a default may be left out, and every argument after it must be optional too.
- `requires: "node"` names the permission node it needs, and `aliases: "a, b"` registers the same command under other names.
- A name or alias can contain up to eight words. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registers three paths. Each runs the same handler, with the same arguments, completions and permission. `/help trip show` displays the text only if the sender can run that command.
- `@command` checks the help text at build time. The host checks it when registering the command.

The function returns nothing or a `Text`, which the sender sees as the reply. It fails with a `Text`, which the sender sees in red. A failed host call inside it, passed on with `try`, shows as "the server refused it" with the status's name.

Each command is reachable as `/<plugin>:<name>`, and as `/<name>` unless vanilla or Calcite has that name or a plugin earlier in plugin ID order took it.

## Arguments

Each parameter's type picks its Brigadier parser, so the client checks the argument before it's sent:

| Type | Parser | Reads |
| --- | --- | --- |
| `bool` | `bool` | `true` or `false` |
| `i32`, `i64` | `integer`, `long` | A whole number |
| `f32`, `f64` | `float`, `double` | A number |
| `String` | `word` | One word |
| `Phrase` | `quoted_string` | One word, or a quoted phrase |
| `Greedy` | `greedy_string` | The rest of the line |
| `Player` | `entity`, one player | A player name or selector, given to the plugin as the player's handle. One that matches no player fails as vanilla's do |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Coordinates, relative ones resolved against the sender |
| `Uuid` | `uuid` | A UUID |
| A type with `Argument` | `word`, `quoted_string` or `greedy_string` | Text the plugin parses, with suggestions it gives |

A type of the plugin's own implements `Argument`: `READS` (`"word"`, `"phrase"` or `"greedy"`), `parse_arg(raw)`, which returns the value or why the text isn't one, and `suggest_arg(partial)`, which returns completions for what the player has typed so far. Clients ask the server for those completions as the player types, and the plugin's command is called with the request instead of being run.

`@command` writes the code that reads the arguments. A plugin that registers commands itself, as the Homes sample does to suggest each player's own homes, reads them with these SDK helpers:

| Helper | Does |
| --- | --- |
| `CommandInput.read(data)` | Reads a command call's input: `command` (the name it was registered under), `label` (the name as it was typed, such as `shop:balance`), `path` (every word of its path), `sender` (a `Source`), `args` by name, and `suggest`, the argument and partial text of a completion request. |
| `arg_text(cmd, name)` | A `String` argument, or a plugin argument's raw text. |
| `arg_value<T>(cmd, name)` | An argument read as `T`, such as `i32`, `BlockPos` or `Greedy`. |
| `arg_player(cmd, name)` | A `Player` argument. |
| `arg_parsed<T>(cmd, name)` | A plugin argument, read by `T.parse_arg`. |
| `need(value, name)` | The value, or the failure "missing argument" for a required one that's absent. |
| `reply(ctx, text, failure)` | Sends `text` to the sender, in red when `failure` is true. |
| `suggest(ctx, options)` | Answers a completion request. The first 1000 options are sent, and replace the whole argument. To complete a later word of a `greedy` one, set the output to a compound of `options` and `from`, the UTF-16 units before that word. An option there can be a compound of its own, with its `text`, a `tooltip`, which is a text component, and a `number` to sort it by. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Builds the spec `command_register` takes. `replace` is optional; when true, takes `/<name>` from vanilla, like the spec's `replace` key below. `arg_spec` builds each argument. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Builds the spec `command_register` takes. `replace` is optional; when true, takes `/<name>` from vanilla, like the spec's `replace` key below. `arg_spec` builds each argument. |

The `arg_` helpers return `none` for an argument that wasn't given, and fail with a `Text` for one that doesn't read as the type.

### Choosing a parser

In `@command`, use `parsers` to select a parser by parameter name. Separate `name=parser` pairs with commas. Name each parameter at most once and use the type shown below. Aliases use the same parsers.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

`/measure 1.25s 2..4 1..2 eyes` replies `25 ticks true true eyes`. The alias `/sample 0 4 ..1.125` uses the default `feet`.

| Type | Parser | Input and result |
| --- | --- | --- |
| `i32` | `time` | Ticks with `t` or no suffix, seconds with `s` (20 ticks), days with `d` (24000 ticks). |
| `IntRange` | `int_range` | Inclusive integer bounds of type `i32?`. |
| `DoubleRange` | `float_range` | Inclusive decimal bounds of type `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | A criterion such as `dummy` or a valid statistic such as `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Color names in ID order from 0 to 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` gives 0, `sidebar` 1 and `below_name` 2. For `sidebar.team.<color>`, add 3 to the color ID. `sidebar.team.gold` gives 9. |

In `CommandInput.args`, `i32` and `String` use `Tag.Int` and `Tag.String`. A range is a `Tag.Compound` with `min` and `max`. Both use `Tag.Int` for integers and `Tag.Double` for decimals. A single value sets both. `2..` omits the upper bound and `..4` the lower one. A missing bound reads as `none`. A range with neither bound or with reversed bounds fails.

### The spec

Use an NBT compound to give a command more precise argument rules, such as numeric limits.

| Key | Holds |
| --- | --- |
| `path` | A list of the command's literal words, 1 to 8. The first may start with a `/`, which gives a command such as `//set`. |
| `args` | A list of its arguments, up to 16. |
| `optional_from` | The index of the first argument that may be left out, or the number of arguments for none. |
| `permission` | The node it needs, or an empty string. |
| `scope` | `"region"` for players only, in their region, `"global"` for the global instance, the console and RCON too, or `"live"` for the same in the plugin's [live instance](live-instance.md#the-calls-it-gets). |
| `replace` | A bool, for a plugin granted `whole_world`: take `/<name>` though vanilla has it, as a Bukkit plugin's command does. Vanilla's is `/minecraft:<name>` then, and functions keep it as it was. |
| `replace_calcite` | The same for a name of Calcite's own, such as `/health`. Calcite's is `/calcite:<name>` then, and the log says so once. |
| `blocks` | A bool: command blocks and minecarts with one run the command too, with the scope `"global"`. `CommandInput.block` says which one it was, and `sender` is `Source.Console`. If the command takes the name of one of the game's, command blocks run the plugin's by that name too, and the game's after `minecraft:`. Without `blocks` the name stays the game's there. `block.name` is what it goes by: its custom name, `@` if it has none, or the name of the entity `execute as` runs the command as. |
| `alias` | A bool: the name is only another name of a command. Another plugin's command that is called that gets `/<name>` then, whichever comes first. |
| `qualified_only` | A bool: the command is only `/<plugin>:<name>`. `/<name>` stays with whatever else is called that, or is an unknown command. With `replace`, vanilla's command of that name is only `/minecraft:<name>`. |
| `namespace` | One of the plugin's [data folders](data-and-config.md) in small letters, such as `shop`: the command is then `/shop:<name>` in place of `/<plugin>:<name>`. Commands with the same path and different namespaces are different commands, and the first has the bare name. Needs the `data_folder` capability. With `whole_world` it can be any other word too, but not `minecraft`, `calcite` or the ID or folder of another plugin. |
| `help` | Optional plain text for `/help`, up to eight lines and 2048 UTF-8 bytes. LF is the only C0 or C1 control character allowed. Tabs, DEL and the section sign (`U+00A7`) used for color codes are forbidden. |

A command call that returns `COMMAND_ANSWER_UNKNOWN` says there's no such command for the sender, who gets the server's own answer for an unknown one.

Each argument has a `name`, a `parser`, optional `props` and, with `suggest: "ask_server"`, completions from the plugin. The parsers are vanilla's: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` and `word`.

`props` depends on the parser:

- `integer`, `long`, `float` and `double` take `min` and `max`, as the parser's own type. Both must be finite, and `min` no more than `max`. The client refuses a number outside them before it's sent.
- `time` converts to ticks and rounds to the nearest integer, with ties toward positive infinity. Then it checks the inclusive signed `i32` limits `min` and `max` in `props`. Both must fit `-2147483648..2147483647`. The default is `0..2147483647`. To accept −20 through 200 ticks, import `time_arg` from `calcite.kit` and pass `[time_arg("delay", -20, some(200))]` as `args` to `command_spec`.
- `entity` takes the bytes `single` (one match only) and `players` (players only).
- `resource` takes `registry`, the registry the ID must be in.
- `pattern` checks `props.pattern` on the client and server. Optional `props.error` is text markup up to 256 UTF-8 bytes. The SDK helper `pattern_arg(name, pattern, error, ask_server)` takes a `Text` or `none` and defaults to no suggestions. The client and server show `props.error` when nothing matches at the start of the argument. If only the first part matches, as in `vault:main!`, they show Minecraft's own message about a missing space. Use `arg_text` to read the match or `arg_parsed<T>` to convert it. Answer completion requests before parsing partial input.

  Both the pattern and its longest match are limited to 128 ASCII characters. Use letters, digits, `_`, `-`, `:`, `/` and `#`. A class `[...]` also accepts `.` and ascending ranges within `a-z`, `A-Z` or `0-9`. Put a literal hyphen last in a class. Repeat a character or class with `{n}` or `{min,max}` using positive decimal counts without leading zeros, with `min` at most `max`. After a variable repeat, the next character or class must share no characters with it. For example, `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` accepts `vault:main/blue-2.0`.

This part registers `/kit give <player> <count>`, with a count from 1 to 64:

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Its `part_call` then handles the call, as in the Homes sample. `CommandInput.read` gives every word of the path in `path`, so commands that share their first word can be told apart. `command` is only the first word. An older server sends no more than that, and `path` then has one word. There, compare the call's `target` with the handle `command_register` returned.

A command registered with the path `["/set"]`, or with `@command("/set")`, is `//set` in chat and `/<plugin>:/set` with the plugin's ID. The console and RCON take one `/` off the start of a line, so it's `//set` there too. A line in a function file can't start with a `/`, so write `<plugin>:/set` there. `command_run_console` takes its line as it is, so it's `/set` in that. An older server refuses such a name with `bad_layout`.

### One argument by itself

A plugin with `whole_world` that reads its commands with code of its own can have the server look at one argument. It registers the command with a `greedy_string` and asks `argument_look` about each part of the line. The server answers with the readers and completions of its own commands, so a selector, a block or an item reads as it does in vanilla's, with the same errors. This finds the players a selector names:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

What's asked is an NBT compound:

| Key | Holds |
| --- | --- |
| `do` | `read`, `suggest`, `find` or `test`. |
| `type` | The argument's type: any of vanilla's except `score_holder`, such as `entity` or `block_predicate`. Brigadier's texts are `word`, `quoted_string` and `greedy_string`. |
| `props` | What the type takes, as in a spec. `vec3` and `vec2` also take the byte `center`, 0 to leave whole numbers as they are and not move them to the middle of the block. `time` takes `min`. |
| `text` | The line, up to 32,767 UTF-16 units. |
| `at` | Where in `text` the argument starts, 0 if left out. |
| `by` | A compound of who asks: `entity`, the handle of an entity; `world`, `pos` and `turn` (the yaw and the pitch), if it isn't where that entity is; and the byte `selectors`, 1 if they may use selectors such as `@a`. The server checks no permission for that, so check it first. Without `by` it's the console, without selectors. |
| `world`, `pos` | The block a `block_predicate` is tested on. |
| `item` | The stack an `item_predicate` is tested on. |
| `about` | The handle of the entity that `*` in a `component`'s scores means. |

The answer is a compound too:

| `do` | Answer |
| --- | --- |
| `read` | `end`, where in `text` the argument ends, and `value`, what it says. An argument that names something to find has no `value`. |
| `suggest` | `options`, each with its `text`, a `tooltip` if it has one and a `number` if it is one, and `start` and `end`, the part of `text` they replace. The first 16,384 are given. If there are more, `total` says how many. |
| `find` | `found`: the handles of the entities a selector picks, the `uuid` and `name` of each player of a `game_profile`, the place that coordinates name, the yaw and the pitch of a `rotation`, the number of an `angle`, the names of a `function`, or of all those in a tag, the text of a `message` with the names its selectors pick, or a `component` with its selectors, scores and NBT replaced by what they say. |
| `test` | `passed`: 1, 0, or -1 for a block in a chunk that isn't loaded. |

If the argument doesn't read, or the one entity it should name isn't there, the answer has only `error`, vanilla's message as a text component, and `cursor`, its place in `text` or -1 for none. Places are counted in UTF-16 units, as Brigadier does.

### What a player is shown

A client completes and checks a command by the tree of commands the server sends it. A plugin that takes a `greedy_string` and reads the line itself can still show the client its command's real arguments. Each time a player's client is about to be sent the commands, `"commands_sent"` fires with `trees`, a list that starts empty. Add a compound to it for each command to show another way, and keep what other plugins have added:

| Key | Holds |
| --- | --- |
| `commands` | A list of the handles `command_register` returned for the commands. A tree whose nodes have `names` needs none. |
| `nodes` | A list of the tree's nodes, the command itself first. If it's empty, the player isn't shown the command. |

A node is a compound:

| Key | Holds |
| --- | --- |
| `name` | The word, or the argument's name. |
| `parser`, `props` | An argument's type and what it takes, as `argument_look` has them. `pattern`, `score_holder` and the types for loot, slot sources and number providers can't be shown. A node without `parser` is a word. |
| `suggest` | `ask_server` to have the plugin complete the argument, as in a spec. |
| `runs` | The byte 1 if the command can end here. |
| `restricted` | The byte 1 if some players may not use it. The client then asks before a click in chat runs it. |
| `children` | The indexes in `nodes` of the nodes that can follow. |
| `redirect` | The index of the node whose children follow this one, or -1 for all the commands there are, as after `execute run`. |
| `names` | The names of the commands that a word is shown as, as they are in the event's `commands`. They can be anyone's. A name that nobody has is shown too, but can't be run. |
| `adds` | The byte 1 to put the node's `children` beside what those commands already have, not in place of it. |

The server still reads the command as it was registered, so this doesn't decide who can run it. A tree that no client could use, such as one that goes in a circle or has a parser there isn't, is left out with a warning in the log. The player then sees the arguments the command was registered with. All the trees for one player can have 8,192 nodes together.

## Permission nodes

`@permission("node")` goes on an empty struct and registers the node at load. The struct gets `node()` and `check(ctx, player)`, which calls `permission_check`. A node is 1 to 128 bytes of lowercase letters, digits, `_` and `-`, in parts separated by dots, such as `homes.use` or `homes.admin.reload`.

Who has a node by default is a `PermissionDefault`:

| `@permission` | `PermissionDefault` | Who has it |
| --- | --- | --- |
| `default: Access.Everyone` (the default) | `everyone` | Every player. |
| `default: Access.Op, level: n` | `op_level_1` to `op_level_4` | Operators of level `n` and up. `level` is 1 unless given. |
| `default: Access.Nobody` | `nobody` | No one, until a permissions provider grants it. |
| `permission_register` only | `not_op` | Every player who isn't an operator. |

A plugin that claims the permissions provider can grant or deny any node for any player. With `require-trusted-plugins=true`, a permissions provider's yes to one of Minecraft's commands only counts if the plugin also has `session_op`, and its no always does. Where it has no opinion, the default applies. See [Providers](providers.md). A node no plugin registered is held only by operators of level 4. A provider that allows Minecraft's commands should ask for `session_op` in its `plugin.toml`.

A command with `requires` is left out of the tree sent to each player who lacks the node, and they can't run it. When what a player may use changes, because a node is registered, a plugin loads or unloads, a permissions provider says so with `permission_invalidate`, or their operator level changes, the server sends them a fresh tree. A provider whose answers depend on where a player is or on the time calls it too when they change. Without that, the tree is only worked out again after 30 seconds. Running a command or completing one always asks the provider afresh. The console and RCON can run every global command, whatever its node, and no region command.

Answers are cached in each region for the rest of the tick, so checking the same node for the same player again is cheap.

### Minecraft's commands

With `player_set_permissions`, a plugin that has `player_admin` can also give players Minecraft's own commands, and take away the ones everybody has. Their nodes have the names Paper gives them: `minecraft.command.` and the command, such as `minecraft.command.time`. That includes `minecraft.command.op`: whoever is given it can run `/op`, and so make themselves an operator. Only give `player_admin` to plugins you'd trust with that. By default `player_admin` is enough for every command, as on Paper. With `require-trusted-plugins=true`, a node of one of Minecraft's commands, or `minecraft.commandblock`, set to true only counts from a plugin that also has `session_op`. Taking a command away only needs `player_admin` there too, and the log says once which plugin needs the grant.

- A command that asks for an operator level is for players with the level or the node. Taking the node away takes nothing from an operator.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` and `/list` ask for no level. Once a plugin says something of their node, it decides alone, for operators too. `/tell` and `/w` go by `minecraft.command.msg`, and `/help` by `bukkit.command.help`.
- After `execute run`, a command needs its own node. Selectors such as `@a` need `minecraft.command.selector`.
- A few other nodes count too, for players without the level: `minecraft.commandblock` for changing and breaking command blocks in creative mode, `minecraft.debugstick` for the debug stick there, `minecraft.debugstick.always` for it in any mode, and `minecraft.nbt.place` for placing a spawner with its data. `minecraft.nbt.copy` is for picking a block with its data, which everybody can until it's taken away. `minecraft.admin.command_feedback` decides alone who is told of the commands others run.

A player no plugin says anything of has the commands their operator level gives them. What a plugin says counts from the next command they type. Their client isn't sent its commands again for it: the [act](entities.md#acts) `commands` does that.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `command_register(spec)` | Registers a command from an NBT spec: its literal path, its arguments with their parsers, the first optional argument, its permission node and its scope. Returns the command's handle. `@command` calls it. Global instance, load phase only. Needs `commands`. | `bad_layout` for a spec that doesn't read, with the reason in the server log: a path of more than 8 words, a word that isn't 1 to 64 bytes or has a space, a control character, a `:` or a letter from `A` to `Z` in it, more than 16 arguments, two arguments with one name, a `message` argument whose name is over 16 characters, limits that don't fit the parser, or a parser a plugin's command can't use. `conflict` for a path the plugin already registered, or a literal and an argument with the same name in one place. `bad_argument` for a plugin ID with a `.`, which can't prefix a command. `missing_capability` when `replace` is true on a plugin without `whole_world`. `wrong_phase` after load. |
| `command_reply(text, failure)` | Replies to whoever ran the current command, in red when `failure` is true. `text` is an NBT text component. Replies are sent in order when the call returns, and dropped if it fails. Region, global instance, server and live. | `bad_argument` if `text` isn't a text component or is over 1 MiB. `budget_exceeded` once the call's queued changes pass 8 MiB. |
| `command_run_console(line)` | Queues a command, without the `/`, to run as the console at the barrier. Commands queued by a failed callback are discarded. Asked for in `"player_quit"`, it runs while the player is still there, and what it does to them is saved. Global instance, server and live. Needs `console`, which runs any command there is, so with `require-trusted-plugins=true` an operator has to [grant it](capabilities-and-budgets.md#capabilities) or trust the plugin. | `bad_argument` for an empty line or one containing a newline; `budget_exceeded` when the call runs out of effect bytes. |
| `command_add(spec)` | Registers a command once the plugin has loaded, with the spec `command_register` takes. Players have it by the next tick. A failed callback registers none. Global instance. | As `command_register`, and `budget_exceeded` past 4096 commands. |
| `command_remove(command)` | Takes back a command the plugin registered. Global instance. | `stale_handle` for one it hasn't got. |
| `argument_look(ask)` | Reads, completes, finds or tests [one argument by itself](#one-argument-by-itself), as the server's own commands do. It changes nothing. Only in the server scope. | `bad_argument` for a question or a type there isn't, or an `at` that isn't in the text. `stale_handle` for an entity or a world that's gone. `budget_exceeded` for a text over 32,767 UTF-16 units, or a selector that picks more than 65,536 entities. `wrong_phase` where the server is in the middle of something and can't look around. `unsupported` for a native plugin that asks to `find` a `game_profile`, since Mojang may have to be asked. |
| `command_names()` | The names of every command, the server's own and the plugins', as an NBT list of strings. A plugin's is there after its namespace too, `<namespace>:<name>`. Region, global instance and net. | `wrong_phase` during the load. |
| `player_run_command(player, line)` | Queues a command, without the `/`, to run as the player at the barrier, as if they had typed it, but without `"command_preprocess"`. They have the permissions they had when it was asked for, also if the same call takes them back. Region or global instance. Needs `player_admin`. | `bad_argument` for an empty line or one with a newline. `stale_handle` for a player who's gone. |
| `command_run_now(from, line)` | Runs a command before it returns, as the console, an entity or a command block, and gives back what came of it. While a command runs, as in a handler of `@command` or of an event the command set off, it goes into that command's queue instead, as in the game, and runs once the call is over: the answer then has `later` with `command`. Where it can't, as when a plugin listens to something the command sets off, it's queued as above and the answer has `later` with the reason. A line that can't be read isn't run, and the answer has `fault` with what's wrong with it. Only in the server scope. | As `command_run_console`, and `stale_handle` where whoever runs it is gone. |
| `player_run_command_now(player, line)` | The same as a player. | As `player_run_command`. |
| `command_turn(number)` | While a command runs, has its queue call the plugin back once it comes to that: a call for a command whose `CommandInput.turn` is the number. False if no command runs. Only in the server scope. | |
| `command_check(from, line)` | Whether whoever `from` names has the command the line begins with, in `known`, and what's wrong with the line, in `fault`, if it can't be read. `from` is as for `command_run_now`, or has `player`. Only in the server scope. | `stale_handle` where they're gone. |
| `permission_register(node, granted_to)` | Registers a node with its `PermissionDefault`. Registering it again changes its default. `@permission` calls it. Global instance, load phase only. | `bad_argument` for a node that isn't valid or a default above 6. `conflict` for a node another plugin registered. `wrong_phase` after load. |
| `permission_set_default(node, granted_to)` | The same once the plugin has loaded. It counts at once, also for the commands players see, and is taken back if the call fails. Region, global instance and net. | As `permission_register`, but never `wrong_phase`. `budget_exceeded` once the server has 65536 nodes. |
| `permission_register_namespace(prefix, granted_to)` | Sets the default for every node under `prefix`, including ones first used later, such as `homes.warp.spawn` under `homes.warp`. The prefix itself isn't covered. It lasts until the plugin unloads. Global instance, load phase only. | `bad_argument` for a prefix that isn't the plugin's ID or under it, one over 126 bytes or a default above 6. `wrong_phase` after load. |
| `permission_list(in_namespaces, after, limit)` | Lists registered nodes, then namespaces, with each plugin ID and declared default. The SDK's `calcite.permissions.registrations` reads up to 128 rows at a time in a global, server or live call. Start with `false` and an empty name, then pass the last row's `is_namespace` and `name` until the page is empty. While plugins load, the list has only what has been registered so far. | `bad_argument` for a limit outside 1 to 128 or an invalid nonempty name. |
| `permission_check(player, node)` | Whether the player has the node: 1 for yes, 0 for no. It asks the permissions provider, if one is claimed, and otherwise goes by the default and the player's operator level. Region, global instance, net, server and live. | `bad_handle` for a handle that isn't a player's. `stale_handle` for a player the server doesn't know. `denied` inside a permissions provider's own check. |
| `player_set_permissions(player, nodes)` | Gives a player nodes or takes them from them, whatever anything else says. `nodes` is an NBT compound with a byte for each, 1 or 0. It replaces all the plugin said of the player before, so an empty compound takes it back. Where plugins disagree, the last to call decides. It holds until the player leaves or the plugin is reloaded. Region or global instance. Needs `player_admin`. | `bad_argument` for a node that isn't valid. `budget_exceeded` past 4096 nodes. `stale_handle` for a player who's gone. |
| `permission_answers(on)` | Has the server ask the plugin about nodes it said nothing of with `player_set_permissions`, or stop asking. Another plugin's `permission_check` in the global or server scope then waits for the answer, which the plugin gives in a call of the kind `provider` with target 0, the way a permissions provider gives its own. A check in a region never waits. The answer is kept until the plugin says something of that player again. Where several plugins call this, the last one is asked. Region or global instance. Needs `player_admin`. | |
| `permission_nodes(seen)` | The nodes plugins registered and those their commands need, each with its `PermissionDefault`, and a `version`. Passed as `seen` next time, that leaves the nodes out if nothing changed. Region, global instance and net. | |

Where several apply, what `player_set_permissions` says of the player wins, then the answer of the plugin that called `permission_answers`, then the permissions provider's, then the node's own registration, then the longest prefix.

To find the declaration for `homes.edit`, import `PermissionLookup` from `calcite.permissions` and start with `var lookup = try PermissionLookup.new("homes.edit")`. Invalid names, including uppercase letters, give `bad_argument`. Call `lookup.add(page)` for each page of registrations in the same callback. After the last page, `lookup.found()` gives the matching registration or `none`. A namespace covers only names that follow it with a dot. The declared default can differ from a player's actual permission. Use `permission_check` for access decisions.

Reference: [command](api/command.md), [permission](api/permission.md).
