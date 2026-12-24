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

- The first is the context. With `ctx: RegionCtx`, only players run it, in the region they're in. With `ctx: GlobalCtx`, it runs in the global instance, and the console and RCON can run it as well as players.
- An optional `src: Source` next says who ran it: `Source.Player(p)`, `Source.Console` or `Source.Rcon`. `src.player()` gives the player, if a player ran it.
- The rest are the command's arguments, in order. An argument whose type is optional (`Player?`) or that has a default may be left out, and every argument after it must be optional too.
- `requires: "node"` names the permission node it needs, and `aliases: "a, b"` registers the same command under other names.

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
| `suggest(ctx, options)` | Answers a completion request. The first 1000 options are sent, and replace the whole argument. To complete a later word of a `greedy` one, set the output to a compound of `options` and `from`, the UTF-16 units before that word. |
| `command_spec(path, args, optional_from, permission, scope)` | Builds the spec `command_register` takes. `arg_spec` builds each argument. |

The `arg_` helpers return `none` for an argument that wasn't given, and fail with a `Text` for one that doesn't read as the type.

### The spec

A spec gives commands more than `@command` can, such as a path of several words or a number with limits. It's an NBT compound:

| Key | Holds |
| --- | --- |
| `path` | A list of the command's literal words, 1 to 8. The first may start with a `/`, which gives a command such as `//set`. |
| `args` | A list of its arguments, up to 16. |
| `optional_from` | The index of the first argument that may be left out, or the number of arguments for none. |
| `permission` | The node it needs, or an empty string. |
| `scope` | `"region"` for players only, in their region, or `"global"` for the global instance, the console and RCON too. |
| `replace` | A bool, for a plugin granted `whole_world`: take `/<name>` though vanilla has it, as a Bukkit plugin's command does. Vanilla's is `/minecraft:<name>` then, and functions keep it as it was. Calcite's own names can't be taken. |
| `blocks` | A bool: command blocks and minecarts with one run the command too, with the scope `"global"`. `CommandInput.block` says which one it was, and `sender` is `Source.Console`. The game's own commands keep their names there. |
| `namespace` | One of the plugin's [data folders](data-and-config.md) in small letters, such as `shop`: the command is then `/shop:<name>` in place of `/<plugin>:<name>`. Commands with the same path and different namespaces are different commands, and the first has the bare name. Needs the `data_folder` capability. |

A command call that returns `COMMAND_ANSWER_UNKNOWN` says there's no such command for the sender, who gets the server's own answer for an unknown one.

Each argument has a `name`, a `parser`, optional `props` and, with `suggest: "ask_server"`, completions from the plugin. The parsers are vanilla's: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `float`, `game_profile`, `gamemode`, `greedy_string`, `hex_color`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `quoted_string`, `resource`, `resource_location`, `rotation`, `swizzle`, `team`, `uuid`, `vec2`, `vec3` and `word`.

`props` depends on the parser:

- `integer`, `long`, `float` and `double` take `min` and `max`, as the parser's own type. Both must be finite, and `min` no more than `max`. The client refuses a number outside them before it's sent.
- `entity` takes the bytes `single` (one match only) and `players` (players only).
- `resource` takes `registry`, the registry the ID must be in.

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

A plugin that claims the permissions provider can grant or deny any node for any player. Where it has no opinion, the default applies. See [Providers](providers.md). A node no plugin registered is held only by operators of level 4.

A command with `requires` is left out of the tree sent to each player who lacks the node, and they can't run it. When what a player may use changes, because a node is registered, a plugin loads or unloads, a permissions provider says so with `permission_invalidate`, or their operator level changes, the server sends them a fresh tree. The console and RCON can run every global command, whatever its node, and no region command.

Answers are cached in each region for the rest of the tick, so checking the same node for the same player again is cheap.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `command_register(spec)` | Registers a command from an NBT spec: its literal path, its arguments with their parsers, the first optional argument, its permission node and its scope. Returns the command's handle. `@command` calls it. Global instance, load phase only. Needs `commands`. | `bad_layout` for a spec that doesn't read, with the reason in the server log: a path of more than 8 words, a word that isn't 1 to 64 lowercase letters, digits, `_`, `-` or `.` (the first word may have a `/` before them), more than 16 arguments, two arguments with one name, a `message` argument whose name is over 16 characters, limits that don't fit the parser, or a parser a plugin's command can't use. `conflict` for a path the plugin already registered, or a literal and an argument with the same name in one place. `bad_argument` for a plugin ID with a `.`, which can't prefix a command. `wrong_phase` after load. |
| `command_reply(text, failure)` | Replies to whoever ran the current command, in red when `failure` is true. `text` is an NBT text component. Replies are sent in order when the call returns, and dropped if it fails. Region or global instance. | `bad_argument` if `text` isn't a text component or is over 1 MiB. `budget_exceeded` once the call's queued changes pass 8 MiB. |
| `command_run_console(line)` | Queues a command, without the `/`, to run as the console at the barrier. Commands queued by a failed callback are discarded. Asked for in `"player_quit"`, it runs while the player is still there, and what it does to them is saved. Global instance. Needs `console`, which runs any command there is, so with `require-trusted-plugins=true` an operator has to [grant it](capabilities-and-budgets.md#capabilities) or trust the plugin. | `bad_argument` for an empty line or one containing a newline; `budget_exceeded` when the call runs out of effect bytes. |
| `command_add(spec)` | Registers a command once the plugin has loaded, with the spec `command_register` takes. Players have it by the next tick. A failed callback registers none. Global instance. | As `command_register`, and `budget_exceeded` past 4096 commands. |
| `command_remove(command)` | Takes back a command the plugin registered. Global instance. | `stale_handle` for one it hasn't got. |
| `command_names()` | The names of every command, the server's own and the plugins', as an NBT list of strings. A plugin's is there after its namespace too, `<namespace>:<name>`. Region, global instance and net. | `wrong_phase` during the load. |
| `player_run_command(player, line)` | Queues a command, without the `/`, to run as the player at the barrier, as if they had typed it, but without `"command_preprocess"`. They have the permissions they had when it was asked for, also if the same call takes them back. Region or global instance. Needs `player_admin`. | `bad_argument` for an empty line or one with a newline. `stale_handle` for a player who's gone. |
| `command_run_now(from, line)` | Runs a command before it returns, as the console, an entity or a command block, and gives back what came of it. While a command runs, as in a handler of `@command` or of an event the command set off, it goes into that command's queue instead, as in the game, and runs once the call is over: the answer then has `later` with `command`. Where it can't, as when a plugin listens to something the command sets off, it's queued as above and the answer has `later` with the reason. A line that can't be read isn't run, and the answer has `fault` with what's wrong with it. Only in the server scope. | As `command_run_console`, and `stale_handle` where whoever runs it is gone. |
| `player_run_command_now(player, line)` | The same as a player. | As `player_run_command`. |
| `command_turn(number)` | While a command runs, has its queue call the plugin back once it comes to that: a call for a command whose `CommandInput.turn` is the number. False if no command runs. Only in the server scope. | |
| `command_check(from, line)` | Whether whoever `from` names has the command the line begins with, in `known`, and what's wrong with the line, in `fault`, if it can't be read. `from` is as for `command_run_now`, or has `player`. Only in the server scope. | `stale_handle` where they're gone. |
| `permission_register(node, granted_to)` | Registers a node with its `PermissionDefault`. Registering it again changes its default. `@permission` calls it. Global instance, load phase only. | `bad_argument` for a node that isn't valid or a default above 5. `conflict` for a node another plugin registered. `wrong_phase` after load. |
| `permission_register_namespace(prefix, granted_to)` | Sets the default for every node under `prefix`, including ones first used later, such as `homes.warp.spawn` under `homes.warp`. The prefix itself isn't covered. It lasts until the plugin unloads. Global instance, load phase only. | `bad_argument` for a prefix that isn't the plugin's ID or under it, one over 126 bytes or a default above 5. `wrong_phase` after load. |
| `permission_check(player, node)` | Whether the player has the node: 1 for yes, 0 for no. It asks the permissions provider, if one is claimed, and otherwise goes by the default and the player's operator level. Region, global instance and net. | `bad_handle` for a handle that isn't a player's. `stale_handle` for a player the server doesn't know. `denied` inside a permissions provider's own check. |
| `player_set_permissions(player, nodes)` | Gives a player nodes or takes them from them, whatever anything else says. `nodes` is an NBT compound with a byte for each, 1 or 0. It replaces all the plugin said of the player before, so an empty compound takes it back. Where plugins disagree, the last to call decides. It holds until the player leaves or the plugin is reloaded. Region or global instance. Needs `player_admin`. | `bad_argument` for a node that isn't valid. `budget_exceeded` past 4096 nodes. `stale_handle` for a player who's gone. |

Where several apply, what `player_set_permissions` says of the player wins, then the permissions provider's answer, then the node's own registration, then the longest prefix.

Reference: [command](api/command.md), [permission](api/permission.md).
