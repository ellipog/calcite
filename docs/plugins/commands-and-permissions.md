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
| `CommandInput.read(data)` | Reads a command call's input: `command` (the name it was registered under), `path` (every word of its path), `sender` (a `Source`), `args` by name, and `suggest`, the argument and partial text of a completion request. |
| `arg_text(cmd, name)` | A `String` argument, or a plugin argument's raw text. |
| `arg_value<T>(cmd, name)` | An argument read as `T`, such as `i32`, `BlockPos` or `Greedy`. |
| `arg_player(cmd, name)` | A `Player` argument. |
| `arg_parsed<T>(cmd, name)` | A plugin argument, read by `T.parse_arg`. |
| `need(value, name)` | The value, or the failure "missing argument" for a required one that's absent. |
| `reply(ctx, text, failure)` | Sends `text` to the sender, in red when `failure` is true. |
| `suggest(ctx, options)` | Answers a completion request. The first 256 options are sent, and replace the whole argument. To complete a later word of a `greedy` one, set the output to a compound of `options` and `from`, the UTF-16 units before that word. |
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
| `replace` | A bool, for a plugin granted `whole_world`: take `/<name>` though vanilla has it, as a Bukkit plugin's command does. Vanilla's is `/minecraft:<name>` then, and functions keep it as it was. Calcite's own names can't be taken. |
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

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `command_register(spec)` | Registers a command from an NBT spec: its literal path, its arguments with their parsers, the first optional argument, its permission node and its scope. Returns the command's handle. `@command` calls it. Global instance, load phase only. Needs `commands`. | `bad_layout` for a spec that doesn't read, with the reason in the server log: a path of more than 8 words, a word that isn't 1 to 64 lowercase letters, digits, `_`, `-` or `.` (the first word may have a `/` before them), more than 16 arguments, two arguments with one name, a `message` argument whose name is over 16 characters, limits that don't fit the parser, or a parser a plugin's command can't use. `conflict` for a path the plugin already registered, or a literal and an argument with the same name in one place. `bad_argument` for a plugin ID with a `.`, which can't prefix a command. `missing_capability` when `replace` is true on a plugin without `whole_world`. `wrong_phase` after load. |
| `command_reply(text, failure)` | Replies to whoever ran the current command, in red when `failure` is true. `text` is an NBT text component. Replies are sent in order when the call returns, and dropped if it fails. Region, global instance, server and live. | `bad_argument` if `text` isn't a text component or is over 1 MiB. `budget_exceeded` once the call's queued changes pass 8 MiB. |
| `command_run_console(line)` | Queues a command, without the `/`, to run as the console at the barrier. Commands queued by a failed callback are discarded. Global instance, server and live. Needs `console`, which runs any command there is, so with `require-trusted-plugins=true` an operator has to [grant it](capabilities-and-budgets.md#capabilities) or trust the plugin. | `bad_argument` for an empty line or one containing a newline; `budget_exceeded` when the call runs out of effect bytes. |
| `permission_register(node, granted_to)` | Registers a node with its `PermissionDefault`. Registering it again changes its default. `@permission` calls it. Global instance, load phase only. | `bad_argument` for a node that isn't valid or a default above 6. `conflict` for a node another plugin registered. `wrong_phase` after load. |
| `permission_register_namespace(prefix, granted_to)` | Sets the default for every node under `prefix`, including ones first used later, such as `homes.warp.spawn` under `homes.warp`. The prefix itself isn't covered. It lasts until the plugin unloads. Global instance, load phase only. | `bad_argument` for a prefix that isn't the plugin's ID or under it, one over 126 bytes or a default above 6. `wrong_phase` after load. |
| `permission_list(in_namespaces, after, limit)` | Lists registered nodes, then namespaces, with each plugin ID and declared default. The SDK's `calcite.permissions.registrations` reads up to 128 rows at a time in a global, server or live call. Start with `false` and an empty name, then pass the last row's `is_namespace` and `name` until the page is empty. While plugins load, the list has only what has been registered so far. | `bad_argument` for a limit outside 1 to 128 or an invalid nonempty name. |
| `permission_check(player, node)` | Whether the player has the node: 1 for yes, 0 for no. It asks the permissions provider, if one is claimed, and otherwise goes by the default and the player's operator level. Region, global instance, net, server and live. | `bad_handle` for a handle that isn't a player's. `stale_handle` for a player the server doesn't know. `denied` inside a permissions provider's own check. |

Where several apply, the permissions provider's answer wins, then the node's own registration, then the longest prefix.

To find the declaration for `homes.edit`, import `PermissionLookup` from `calcite.permissions` and start with `var lookup = try PermissionLookup.new("homes.edit")`. Invalid names, including uppercase letters, give `bad_argument`. Call `lookup.add(page)` for each page of registrations in the same callback. After the last page, `lookup.found()` gives the matching registration or `none`. A namespace covers only names that follow it with a dot. The declared default can differ from a player's actual permission. Use `permission_check` for access decisions.

Reference: [command](api/command.md), [permission](api/permission.md).
