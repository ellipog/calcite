---
title: 命令和权限
description: 用 @command 注册命令、读取参数、回复，以及用权限节点限制命令。
---

# 命令和权限

插件在加载时注册命令。宿主把这些命令合并进原版的 Brigadier 命令树，因此客户端会像对待原版命令一样补全和检查其参数。命令可以要求一个权限节点：没有该节点的玩家不会收到这条命令，也无法运行它。插件同样在加载时注册自己的节点，并为每个节点指定默认拥有者。

## 示例 {#example}

`/ping` 显示玩家的延迟。每个人都可以查看自己的延迟，等级 2 及以上的管理员可以查看任何人的延迟。控制台和 RCON 也可以运行它，但需要指定一名玩家。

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

插件在 `plugin.toml` 中申请 `commands` 能力，该能力在申请后即授予。

## 用 @command 定义命令 {#commands-with-command}

`@command("name")` 用于函数，在插件加载时将其注册为 `/name`。函数的参数决定它如何运行：

- 第一个参数是上下文。使用 `ctx: RegionCtx` 时，只有玩家能运行它，并在玩家所在的区域中运行。使用 `ctx: GlobalCtx` 时，它在全局实例中运行，除玩家外，控制台和 RCON 也能运行它。使用 `ctx: ServerCtx` 时（插件需获得 `whole_world` 能力），它在服务器作用域中运行，玩家、控制台和 RCON 都能运行它。
- 接下来可选的 `src: Source` 表示运行者：`Source.Player(p)`、`Source.Console` 或 `Source.Rcon`。如果是玩家运行的，`src.player()` 给出该玩家。
- 其余参数按顺序是命令的参数。类型为可选（`Player?`）或带有默认值的参数可以省略，其后的每个参数也必须是可选的。
- `requires: "node"` 指定所需的权限节点，`aliases: "a, b"` 以其他名称注册同一条命令。
- 名称或别名最多可以包含八个词。`@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` 会注册三条路径。它们调用同一个处理函数，使用相同的参数、补全和权限。只有发送者能执行该命令时，`/help trip show` 才会显示说明。
- `@command` 在构建时检查帮助文本，宿主在注册命令时检查。

函数不返回任何内容，或返回一个 `Text`，发送者会看到它作为回复。函数以 `Text` 失败时，发送者会看到红色的该文本。函数内部用 `try` 向上传递的宿主调用失败，会显示为“the server refused it”，并附上状态的名称。

每条命令都可以用 `/<plugin>:<name>` 调用；除非原版或 Calcite 已有该名称，或插件 ID 排序在前的插件已占用它，否则也可以用 `/<name>` 调用。

## 参数 {#arguments}

每个参数的类型决定其 Brigadier 解析器，因此客户端在发送之前就会检查参数：

| 类型 | 解析器 | 读取内容 |
| --- | --- | --- |
| `bool` | `bool` | `true` 或 `false` |
| `i32`、`i64` | `integer`、`long` | 整数 |
| `f32`、`f64` | `float`、`double` | 数字 |
| `String` | `word` | 一个词 |
| `Phrase` | `quoted_string` | 一个词，或带引号的短语 |
| `Greedy` | `greedy_string` | 该行的剩余部分 |
| `Player` | `entity`，单个玩家 | 玩家名称或选择器，以玩家句柄的形式交给插件。不匹配任何玩家时，会像原版命令一样失败 |
| `BlockPos`、`Vec3` | `block_pos`、`vec3` | 坐标，相对坐标以发送者为基准解析 |
| `Uuid` | `uuid` | 一个 UUID |
| 实现了 `Argument` 的类型 | `word`、`quoted_string` 或 `greedy_string` | 由插件解析的文本，补全建议也由插件给出 |

插件自己的类型通过实现 `Argument` 成为参数类型：`READS`（`"word"`、`"phrase"` 或 `"greedy"`）；`parse_arg(raw)`，返回值，或说明该文本为何不是有效值；`suggest_arg(partial)`，根据玩家目前已输入的内容返回补全。玩家输入时，客户端会向服务器请求这些补全，此时插件的命令会收到该请求，而不是被运行。

`@command` 会生成读取参数的代码。自行注册命令的插件（如 Homes 示例，它这样做是为了向每名玩家建议其自己的家）用以下 SDK 辅助函数读取参数：

| 辅助函数 | 作用 |
| --- | --- |
| `CommandInput.read(data)` | 读取一次命令调用的输入：`command`（注册时所用的名称）、`label`（输入时的名称，例如 `shop:balance`）、`path`（其路径中的所有词）、`sender`（一个 `Source`）、按名称索引的 `args`，以及 `suggest`，即补全请求中的参数和部分文本。 |
| `arg_text(cmd, name)` | 一个 `String` 参数，或插件参数的原始文本。 |
| `arg_value<T>(cmd, name)` | 按 `T` 读取的参数，如 `i32`、`BlockPos` 或 `Greedy`。 |
| `arg_player(cmd, name)` | 一个 `Player` 参数。 |
| `arg_parsed<T>(cmd, name)` | 一个插件参数，由 `T.parse_arg` 读取。 |
| `need(value, name)` | 该值；必需参数缺失时，失败并给出“missing argument”。 |
| `reply(ctx, text, failure)` | 向发送者发送 `text`，`failure` 为 true 时显示为红色。 |
| `suggest(ctx, options)` | 答复补全请求。只发送前 1000 个选项，它们会替换整个参数。要补全 `greedy` 参数中靠后的单词，请把输出设为包含 `options` 和 `from` 的复合标签，`from` 是该单词之前的 UTF-16 单元数。其中的选项本身也可以是复合标签，包含它的 `text`、作为文本组件的 `tooltip`，以及用于排序的 `number`。 |
| `command_spec(path, args, optional_from, permission, scope, replace)` | 构建 `command_register` 接受的规格；`replace` 可选，为 true 时像下文的规格键一样占用原版的 `/<name>`。每个参数由 `arg_spec` 构建。 |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | 构建 `command_register` 接受的规格；`replace` 可选，为 true 时像下文的规格键一样占用原版的 `/<name>`。每个参数由 `arg_spec` 构建。 |

`arg_` 系列辅助函数对未给出的参数返回 `none`，对无法按该类型读取的参数以 `Text` 失败。

### 选择解析器 {#choosing-a-parser}

在 `@command` 中，用 `parsers` 按参数名指定解析器。各组 `name=parser` 用逗号分隔。每个参数最多指定一次，类型须与下表一致。命令别名使用相同的解析器。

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

输入 `/measure 1.25s 2..4 1..2 eyes` 会收到 `25 ticks true true eyes`。使用别名 `/sample 0 4 ..1.125` 时，最后一个参数取默认值 `feet`。

| 类型 | 解析器 | 输入与结果 |
| --- | --- | --- |
| `i32` | `time` | 带 `t` 或不带后缀表示游戏刻，`s` 表示秒（20 游戏刻），`d` 表示天（24000 游戏刻）。 |
| `IntRange` | `int_range` | 整数范围，包含端点，端点类型为 `i32?`。 |
| `DoubleRange` | `float_range` | 小数范围，包含端点，端点类型为 `f64?`。 |
| `String` | `entity_anchor` | `feet`、`eyes` |
| `String` | `heightmap` | `world_surface`、`ocean_floor`、`motion_blocking`、`motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`、`left_right`、`front_back` |
| `String` | `template_rotation` | `none`、`clockwise_90`、`180`、`counterclockwise_90` |
| `String` | `objective_criteria` | 接受 `dummy` 等判据或 `minecraft.mined:minecraft.stone` 等有效统计项。 |
| `i32` | `team_color` | 按 ID 从 0 到 15 排列的颜色名（`black`、`dark_blue`、`dark_green`、`dark_aqua`、`dark_red`、`dark_purple`、`gold`、`gray`、`dark_gray`、`blue`、`green`、`aqua`、`red`、`light_purple`、`yellow`、`white`） |
| `i32` | `scoreboard_slot` | `list` 对应 0，`sidebar` 对应 1，`below_name` 对应 2。`sidebar.team.<color>` 的值为颜色 ID 加 3。例如 `sidebar.team.gold` 对应 9。 |

在 `CommandInput.args` 中，`i32` 和 `String` 分别用 `Tag.Int` 和 `Tag.String` 表示。范围用 `Tag.Compound` 表示，字段 `min` 和 `max` 在整数范围中为 `Tag.Int`，在小数范围中为 `Tag.Double`。单个值同时指定上下限。`2..` 省略上限，`..4` 省略下限。省略的端点读作 `none`。两端都省略或下限大于上限时，解析失败。

### 规格 {#the-spec}

可通过 NBT 复合标签为命令设置更精确的参数规则，例如数值范围。

| 键 | 内容 |
| --- | --- |
| `path` | 命令的字面词列表，1 到 8 个。第一个词可以以 `/` 开头，这样会得到 `//set` 之类的命令。 |
| `args` | 命令的参数列表，最多 16 个。 |
| `optional_from` | 第一个可以省略的参数的索引；没有可省略的参数时，为参数的数量。 |
| `permission` | 所需的节点，或空字符串。 |
| `scope` | `"region"` 表示只有玩家能运行，在其所在区域中运行；`"global"` 表示在全局实例中运行，控制台和 RCON 也能运行；`"live"` 与之相同，但在插件的 [live 实例](live-instance.md#the-calls-it-gets)中运行。 |
| `replace` | 布尔值，用于拥有 `whole_world` 的插件：即使原版已有 `/<name>` 也占用它，与 Bukkit 插件的命令一样。此时原版命令为 `/minecraft:<name>`，函数仍照旧使用它。|
| `replace_calcite` | 对 Calcite 自己的名称（例如 `/health`）作用相同。此时 Calcite 的命令为 `/calcite:<name>`，日志会提示一次。 |
| `blocks` | 布尔值：命令方块和命令方块矿车也可以运行该命令，作用域须为 `"global"`。`CommandInput.block` 说明是哪一个运行的，`sender` 为 `Source.Console`。如果该命令占用了游戏命令的名称，命令方块也会以该名称运行插件的命令，游戏的命令则加上 `minecraft:`。没有 `blocks` 时，该名称在其中仍属于游戏。`block.name` 是它显示的名称：自定义名称，没有时为 `@`，通过 `execute as` 运行时则为该实体的名称。 |
| `alias` | 布尔值：该名称只是命令的别名。如果其他插件有叫这个名称的命令，则无论先后，`/<name>` 都归那个命令。 |
| `qualified_only` | 布尔值：命令只能以 `/<plugin>:<name>` 使用。`/<name>` 仍归其他同名命令，没有时就是未知命令。同时设置 `replace` 时，原版的同名命令只能以 `/minecraft:<name>` 使用。 |
| `namespace` | 插件某个[数据文件夹](data-and-config.md)的小写名称，例如 `shop`：此时命令为 `/shop:<name>`，而不是 `/<plugin>:<name>`。`path` 相同而 `namespace` 不同的是不同的命令，第一个使用短名称。需要 `data_folder` 能力。 有 `whole_world` 时也可以是任何其他单词，但不能是 `minecraft`、`calcite`，也不能是其他插件的 ID 或文件夹名。 |
| `help` | 可选的 `/help` 纯文本，最多八行，按 UTF-8 编码计算不超过 2048 字节。C0 和 C1 控制字符中只允许换行符 LF。禁止使用制表符、DEL 和用作颜色代码前缀的分节号（`U+00A7`）。 |

命令调用返回 `COMMAND_ANSWER_UNKNOWN` 时，表示对发送者来说没有这个命令，服务器会像对待未知命令那样回答。

每个参数有 `name`、`parser` 和可选的 `props`；带有 `suggest: "ask_server"` 时，补全由插件给出。解析器是原版的：`angle`、`block_pos`、`block_state`、`bool`、`column_pos`、`component`、`dimension`、`double`、`entity`、`entity_anchor`、`float`、`float_range`、`game_profile`、`gamemode`、`greedy_string`、`heightmap`、`hex_color`、`int_range`、`integer`、`item_stack`、`long`、`message`、`nbt_compound_tag`、`nbt_tag`、`objective`、`objective_criteria`、`pattern`、`quoted_string`、`resource`、`resource_location`、`rotation`、`scoreboard_slot`、`swizzle`、`team`、`team_color`、`template_mirror`、`template_rotation`、`time`、`uuid`、`vec2`、`vec3` 和 `word`。

`props` 取决于解析器：

- `integer`、`long`、`float` 和 `double` 接受 `min` 和 `max`，类型与解析器相同。两者都必须是有限值，且 `min` 不能大于 `max`。客户端会在发送之前拒绝超出范围的数字。
- `time` 先换算成游戏刻，再取最接近的整数，恰好居中时取较大的整数。然后检查 `props` 中的有符号 `i32` 上下限 `min` 和 `max`，两端都包含在内。两者都必须在 `-2147483648..2147483647` 内。默认范围为 `0..2147483647`。要允许 −20 到 200 游戏刻，从 `calcite.kit` 导入 `time_arg`，将 `[time_arg("delay", -20, some(200))]` 作为 `args` 传给 `command_spec`。
- `entity` 接受字节 `single`（只能匹配一个）和 `players`（仅限玩家）。
- `resource` 接受 `registry`，即 ID 必须所在的注册表。
- `pattern` 在客户端和服务器上检查 `props.pattern`。可选的 `props.error` 接受带标记的文本，最多为 256 个 UTF-8 字节。SDK 函数 `pattern_arg(name, pattern, error, ask_server)` 接受 `Text` 或 `none`，默认不请求补全建议。当参数开头没有任何内容匹配时，客户端和服务器会显示 `props.error`。如果只有前一部分匹配，例如 `vault:main!`，则显示 Minecraft 自带的缺少空格的提示。用 `arg_text` 读取匹配结果，或用 `arg_parsed<T>` 转换结果。请先响应补全请求，再解析尚未输完的内容。

  模式及其最长匹配结果均不得超过 128 个 ASCII 字符。可以使用字母、数字、`_`、`-`、`:`、`/` 和 `#`。字符类 `[...]` 中还可使用 `.` 和位于 `a-z`、`A-Z` 或 `0-9` 内的升序范围。表示连字符本身时，将其放在字符类末尾。用 `{n}` 或 `{min,max}` 指定字符或字符类的重复次数。次数必须是无前导零的十进制正整数，且 `min` 不大于 `max`。重复次数可变时，紧随其后的字符或字符类不能与其包含相同字符。例如，`[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` 可以匹配 `vault:main/blue-2.0`。

下面的组件注册 `/kit give <player> <count>`，数量为 1 到 64：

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

之后由它的 `part_call` 处理调用，与 Homes 示例相同。`CommandInput.read` 在 `path` 中给出路径的所有词，因此可以区分第一个词相同的命令。`command` 只是第一个词。旧版服务器只发送这个词，此时 `path` 也只有一个词。遇到这种情况，请将调用的 `target` 与 `command_register` 返回的句柄进行比较。

用路径 `["/set"]` 或 `@command("/set")` 注册的命令，在聊天栏中是 `//set`，带上插件 ID 则是 `/<plugin>:/set`。控制台和 RCON 会去掉行首的一个 `/`，所以在那里也输入 `//set`。函数文件中的行不能以 `/` 开头，请写成 `<plugin>:/set`。`command_run_console` 会原样使用传入的行，所以在那里写 `/set`。旧版服务器会以 `bad_layout` 拒绝这样的名称。

### 单独查看一个参数 {#one-argument-by-itself}

拥有 `whole_world` 并用自己的代码读取命令的插件，可以让服务器查看单个参数。它用 `greedy_string` 注册命令，再就这一行的每个部分询问 `argument_look`。服务器用自身命令的读取和补全来回答，因此选择器、方块或物品的读法与原版相同，错误也相同。下面的代码查找选择器所指的玩家：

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

所问的是一个 NBT 复合标签：

| 键 | 内容 |
| --- | --- |
| `do` | `read`、`suggest`、`find` 或 `test`。 |
| `type` | 参数的类型：除 `score_holder` 以外的所有原版类型，例如 `entity` 或 `block_predicate`。Brigadier 的文本类型是 `word`、`quoted_string` 和 `greedy_string`。 |
| `props` | 该类型接受的设置，与规格中相同。`vec3` 和 `vec2` 还接受 byte `center`，为 0 时整数保持不变，不移到方块中央。`time` 接受 `min`。 |
| `text` | 这一行文本，最多 32,767 个 UTF-16 单元。 |
| `at` | 参数在 `text` 中开始的位置，省略时为 0。 |
| `by` | 说明由谁询问的复合标签：`entity` 是实体的句柄；`world`、`pos` 和 `turn`（偏航角和俯仰角）用于不在该实体所在处的情况；byte `selectors` 为 1 表示可以使用 `@a` 之类的选择器。服务器不会为此检查权限，请先自行检查。没有 `by` 时为控制台，且不能使用选择器。 |
| `world`、`pos` | 用 `block_predicate` 检验的方块。 |
| `item` | 用 `item_predicate` 检验的物品堆。 |
| `about` | `component` 的分数中 `*` 所指实体的句柄。 |

回答也是一个复合标签：

| `do` | 回答 |
| --- | --- |
| `read` | `end` 是参数在 `text` 中结束的位置，`value` 是它的内容。指向某个需要查找的对象的参数没有 `value`。 |
| `suggest` | `options` 中每一项都有 `text`，有提示时带 `tooltip`，是数字时带 `number`；`start` 和 `end` 是它们所替换的 `text` 部分。只给出前 16,384 项，更多时 `total` 说明总数。 |
| `find` | `found`：选择器选中的实体的句柄、`game_profile` 中每名玩家的 `uuid` 和 `name`、坐标所指的位置、`rotation` 的偏航角和俯仰角、`angle` 的数值、`function` 的名称（标签则为其中所有函数的名称）、填入选择器所选名称后的 `message` 文本，或把选择器、分数和 NBT 换成其内容后的 `component`。 |
| `test` | `passed`：1 或 0；方块所在区块未加载时为 -1。 |

如果参数无法读取，或它应指向的那一个实体不存在，回答中只有 `error`（原版的消息，为文本组件）和 `cursor`（它在 `text` 中的位置，没有时为 -1）。位置按 UTF-16 单元计算，与 Brigadier 相同。

### 玩家看到的内容 {#what-a-player-is-shown}

客户端根据服务器发来的命令树补全和检查命令。接收 `greedy_string` 并自行读取整行的插件，仍然可以向客户端显示其命令真正的参数。每当玩家的客户端即将收到命令时，`"commands_sent"` 会带着 `trees` 触发，它起初是空列表。为每个要以其他方式显示的命令添加一个复合标签，并保留其他插件添加的内容：

| 键 | 内容 |
| --- | --- |
| `commands` | `command_register` 为这些命令返回的句柄列表。节点带有 `names` 的树不需要它。 |
| `nodes` | 命令树的节点列表，第一个是命令本身。列表为空时，不向玩家显示该命令。 |

节点是一个复合标签：

| 键 | 内容 |
| --- | --- |
| `name` | 单词，或参数的名称。 |
| `parser`、`props` | 参数的类型及其设置，与 `argument_look` 中相同。`pattern`、`score_holder` 以及战利品、槽位来源和数值提供器的类型无法显示。没有 `parser` 的节点是单词。 |
| `suggest` | 设为 `ask_server` 时由插件补全该参数，与规格中相同。 |
| `runs` | 命令可以在此结束时为 byte 1。 |
| `restricted` | 有些玩家不能使用时为 byte 1。此时在聊天中点击运行之前，客户端会先询问。 |
| `children` | 可以跟在后面的节点在 `nodes` 中的索引。 |
| `redirect` | 某个节点的索引，由它的子节点跟在本节点之后；-1 表示所有命令，如 `execute run` 之后。 |
| `names` | 单词要显示为哪些命令，用事件的 `commands` 中的名称表示。可以是任何人的命令。没有人注册的名称也会显示，但无法运行。 |
| `adds` | 为 byte 1 时，把节点的 `children` 加在这些命令已有的内容旁边，而不是取代它们。 |

服务器仍按注册时的方式读取命令，因此这并不决定谁能运行它。客户端无法使用的树，例如成环的树或含有不存在的解析器的树，会被略去，并在日志中给出警告。这时玩家看到的是命令注册时的参数。同一玩家的所有树合计最多 8,192 个节点。

## 权限节点 {#permission-nodes}

`@permission("node")` 用于空结构体，在加载时注册该节点。该结构体会获得 `node()` 和 `check(ctx, player)`，后者调用 `permission_check`。节点长 1 到 128 字节，由小写字母、数字、`_` 和 `-` 组成，各部分以点分隔，如 `homes.use` 或 `homes.admin.reload`。

节点的默认拥有者由 `PermissionDefault` 决定：

| `@permission` | `PermissionDefault` | 拥有者 |
| --- | --- | --- |
| `default: Access.Everyone`（默认） | `everyone` | 所有玩家。 |
| `default: Access.Op, level: n` | `op_level_1` 到 `op_level_4` | 等级 `n` 及以上的管理员。未给出 `level` 时为 1。 |
| `default: Access.Nobody` | `nobody` | 任何人都没有，直到权限提供者授予。 |
| 仅 `permission_register` | `not_op` | 所有不是管理员的玩家。 |

声明了权限提供者的插件可以为任何玩家授予或拒绝任何节点。设为 `require-trusted-plugins=true` 时，权限提供者对 Minecraft 命令的授予只有在插件同时拥有 `session_op` 时才有效，拒绝则始终有效。提供者无意见时，使用默认值。见[提供者](providers.md)。没有任何插件注册的节点只有等级 4 的管理员拥有。要授予 Minecraft 命令的提供者应在其 `plugin.toml` 中申请 `session_op`。

带有 `requires` 的命令不会出现在发送给缺少该节点的玩家的命令树中，这些玩家也无法运行它。当玩家可用的内容发生变化时（注册了节点、插件加载或卸载、权限提供者通过 `permission_invalidate` 通知，或玩家的管理员等级变化），服务器会向其发送新的命令树。如果提供者的回答取决于玩家的位置或时间，那么在回答改变时也应调用它，否则命令树要在 30 秒后才会重新计算。运行或补全命令时，服务器总会重新询问提供者。控制台和 RCON 可以运行所有全局命令，不论其节点，但不能运行任何区域命令。

答复会在每个区域中缓存到本游戏刻结束，因此对同一玩家再次检查同一节点的开销很小。

### Minecraft 的命令 {#minecrafts-commands}

拥有 `player_admin` 的插件还可以用 `player_set_permissions` 把 Minecraft 自己的命令给予玩家，或收回所有人都有的命令。这些节点采用 Paper 的名称：`minecraft.command.` 加上命令名，例如 `minecraft.command.time`。其中也包括 `minecraft.command.op`：得到它的人可以运行 `/op`，从而让自己成为管理员。请只把 `player_admin` 授予你信得过的插件。默认情况下，与 Paper 一样，`player_admin` 足以给予任何命令。设为 `require-trusted-plugins=true` 时，设为 true 的 Minecraft 命令节点或 `minecraft.commandblock` 只有来自同时拥有 `session_op` 的插件时才有效。收回命令时仍只需要 `player_admin`，日志会说明一次哪个插件需要授权。

- 需要管理员等级的命令，有该等级或有该节点的玩家都能使用。收回节点不会让管理员失去任何东西。
- `/me`、`/msg`、`/teammsg`、`/random`、`/trigger`、`/help` 和 `/list` 不需要等级。一旦有插件说明了它们的节点，就只看节点，对管理员也是如此。`/tell` 和 `/w` 使用 `minecraft.command.msg`，`/help` 使用 `bukkit.command.help`。
- 在 `execute run` 之后，命令需要它自己的节点。`@a` 等目标选择器需要 `minecraft.command.selector`。
- 还有几个节点对没有等级的玩家也有效：`minecraft.commandblock` 用于在创造模式下修改和破坏命令方块，`minecraft.debugstick` 用于在该模式下使用调试棒，`minecraft.debugstick.always` 用于在任何模式下使用调试棒，`minecraft.nbt.place` 用于放置带数据的刷怪笼。`minecraft.nbt.copy` 用于选取方块及其数据，在被取走之前所有人都可以。`minecraft.admin.command_feedback` 单独决定谁会收到他人执行命令的通知。

没有任何插件说明过的玩家，拥有其管理员等级所给的命令。插件所说的内容从玩家输入的下一条命令起生效。客户端不会因此重新收到命令列表，[操作](entities.md#acts) `commands` 可以重新发送。

## 调用 {#calls}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `command_register(spec)` | 根据 NBT 规格注册一条命令：其字面路径、参数及其解析器、第一个可选参数、权限节点和作用域。返回命令的句柄。`@command` 会调用它。仅限全局实例的加载阶段。需要 `commands`。 | 规格无法读取时返回 `bad_layout`，原因写入服务器日志：路径超过 8 个词、某个词不是 1 到 64 个字节，或含有空格、控制字符、`:` 或 `A` 到 `Z` 的字母、参数超过 16 个、两个参数同名、`message` 参数的名称超过 16 个字符、限制与解析器不符，或使用了插件命令不能使用的解析器。插件已注册过该路径，或同一位置上有同名的字面量和参数时返回 `conflict`。插件 ID 含有 `.`（不能用作命令前缀）时返回 `bad_argument`。插件没有 `whole_world` 而规格的 `replace` 为 true 时返回 `missing_capability`。加载之后调用返回 `wrong_phase`。 |
| `command_reply(text, failure)` | 回复当前命令的运行者，`failure` 为 true 时显示为红色。`text` 是 NBT 文本组件。回复在调用返回时按顺序发送，调用失败时丢弃。区域、全局实例、server 和 live。 | `text` 不是文本组件或超过 1 MiB 时返回 `bad_argument`。调用排队的更改超过 8 MiB 后返回 `budget_exceeded`。 |
| `command_run_console(line)` | 将不带 `/` 的命令加入队列，在同步屏障处以控制台身份执行。失败的回调所排入的命令会被丢弃。在 `"player_quit"` 中请求的命令会在玩家仍在场时执行，它对玩家的改动会被保存。全局实例、server 和 live。需要 `console`，它可以运行任何现有的命令，因此设为 `require-trusted-plugins=true` 时，管理员必须[授予它](capabilities-and-budgets.md#capabilities)或信任该插件。 | 空行或包含换行符时返回 `bad_argument`；调用耗尽效果预算时返回 `budget_exceeded`。 |
| `command_add(spec)` | 在插件加载完成后注册命令，规格与 `command_register` 接受的相同。玩家最迟在下一个 tick 即可使用。失败的回调不会注册任何命令。全局实例。 | 与 `command_register` 相同；超过 4096 条命令时返回 `budget_exceeded`。 |
| `command_remove(command)` | 撤回插件注册的命令。全局实例。 | 插件没有该命令时返回 `stale_handle`。 |
| `argument_look(ask)` | 像服务器自身的命令那样，读取、补全、查找或检验[单个参数](#one-argument-by-itself)。它不改变任何东西。仅限服务器作用域。 | 没有这种询问或类型，或 `at` 不在文本中时返回 `bad_argument`。实体或世界已不存在时返回 `stale_handle`。文本超过 32,767 个 UTF-16 单元，或选择器选中超过 65,536 个实体时返回 `budget_exceeded`。服务器正处于某项操作中途、无法查看周围时返回 `wrong_phase`。原生插件请求 `find` 一个 `game_profile` 时返回 `unsupported`，因为可能需要询问 Mojang。 |
| `command_names()` | 全部命令的名称，包括服务器自带的和插件的，为由字符串组成的 NBT 列表。插件的命令还会以 `<命名空间>:<名称>` 的形式出现。区域、全局实例和 net。 | 加载期间返回 `wrong_phase`。 |
| `player_run_command(player, line)` | 将不带 `/` 的命令加入队列，在同步屏障处以玩家身份执行，如同玩家亲自输入，但不会触发 `"command_preprocess"`。玩家拥有请求时的权限，即使同一次调用随后将其收回。区域或全局实例。需要 `player_admin`。 | 空行或包含换行符时返回 `bad_argument`；玩家已离开时返回 `stale_handle`。 |
| `command_run_now(from, line)` | 以控制台、实体或命令方块的身份运行命令，运行完才返回结果。当有命令正在运行时（例如在 `@command` 的处理函数中，或在命令引发的事件的处理函数中），与游戏一样，它会进入该命令的队列，在调用结束后运行：此时答复中的 `later` 为 `command`。不能这样做时（例如有插件监听该命令引发的事），会像上面那样排队，答复中的 `later` 给出原因。无法读取的行不会运行，答复中的 `fault` 说明问题所在。仅限服务器作用域。 | 与 `command_run_console` 相同；运行者已不在时为 `stale_handle`。 |
| `player_run_command_now(player, line)` | 以玩家身份做同样的事。 | 与 `player_run_command` 相同。 |
| `command_turn(number)` | 当有命令正在运行时，让其队列在轮到时回调插件：这是一次命令调用，其 `CommandInput.turn` 为该编号。没有命令在运行时返回 false。仅限服务器作用域。 | |
| `command_check(from, line)` | 以 `known` 说明 `from` 所指的一方是否有该行开头的命令；该行无法读取时，以 `fault` 说明问题所在。`from` 与 `command_run_now` 相同，或带有 `player`。仅限服务器作用域。 | 对方已不在时为 `stale_handle`。 |
| `permission_register(node, granted_to)` | 注册一个节点及其 `PermissionDefault`。再次注册会更改其默认值。`@permission` 会调用它。仅限全局实例的加载阶段。 | 节点无效或默认值大于 6 时返回 `bad_argument`。节点已由其他插件注册时返回 `conflict`。加载之后调用返回 `wrong_phase`。 |
| `permission_set_default(node, granted_to)` | 在插件加载之后做同样的事。立即生效，玩家看到的命令也随之改变；调用失败时会撤销。区域、全局实例和网络。 | 与 `permission_register` 相同，但不会返回 `wrong_phase`。服务器已有 65536 个节点时返回 `budget_exceeded`。 |
| `permission_register_namespace(prefix, granted_to)` | 为 `prefix` 下的每个节点设置默认值，包括之后才首次使用的节点，例如 `homes.warp` 下的 `homes.warp.spawn`。不包括前缀本身。在插件卸载之前一直有效。仅限全局实例的加载阶段。 | 前缀不是插件的 ID 且不在其下、超过 126 字节，或默认值大于 6 时返回 `bad_argument`。加载之后调用返回 `wrong_phase`。 |
| `permission_list(in_namespaces, after, limit)` | 先列出已注册的节点，再列出命名空间，每项都附带注册它的插件 ID 和声明的默认值。在全局、服务器或 live 调用中使用 SDK 的 `calcite.permissions.registrations`，每次最多读取 128 行。首次传入 `false` 和空名称，之后传入上一页最后一行的 `is_namespace` 和 `name`，直到返回空页。插件加载期间，列表只包含到目前为止已注册的内容。 | 上限不在 1 到 128 的范围内，或非空名称无效时返回 `bad_argument`。 |
| `permission_check(player, node)` | 玩家是否拥有该节点：1 表示是，0 表示否。如果有插件声明了权限提供者，则询问该提供者，否则按默认值和玩家的管理员等级判断。区域、全局实例、net、server 和 live。 | 句柄不是玩家的句柄时返回 `bad_handle`。服务器不认识该玩家时返回 `stale_handle`。在权限提供者自己的检查中调用时返回 `denied`。 |
| `player_set_permissions(player, nodes)` | 给予或收回玩家的节点，不论其他设置怎么说。`nodes` 是 NBT compound，每个节点一个 byte，值为 1 或 0。它会替换该插件此前对该玩家的全部设置，因此传空 compound 即可撤回。多个插件不一致时，以最后一次调用为准。有效期到玩家离开或插件重载为止。区域或全局实例。需要 `player_admin`。 | 节点无效时返回 `bad_argument`。超过 4096 个节点返回 `budget_exceeded`。玩家已离开时返回 `stale_handle`。 |
| `permission_answers(on)` | 让服务器就插件未用 `player_set_permissions` 说明的节点询问该插件，或停止询问。此后，其他插件在 global 或 server 作用域中的 `permission_check` 会等待答复。插件在目标为 0 的 `provider` 类调用中作答，方式与权限提供者相同。区域中的检查从不等待。答复会一直保留，直到插件再次说明该玩家的权限。多个插件都调用时，询问最后调用的那个。区域或全局实例。需要 `player_admin`。 | |
| `permission_nodes(seen)` | 插件注册的节点及其命令所需的节点，各带其 `PermissionDefault`，以及一个 `version`。下次把它作为 `seen` 传入，若没有变化就不再返回节点。区域、全局实例和 net。 | |

同时适用多个时，`player_set_permissions` 对该玩家的设置优先，其次是调用了 `permission_answers` 的插件的答复，再次是权限提供者的答复，然后是节点自己的注册，最后是最长的前缀。

要查找 `homes.edit` 的声明，请从 `calcite.permissions` 导入 `PermissionLookup`，然后用 `var lookup = try PermissionLookup.new("homes.edit")` 开始查找。无效名称（例如含有大写字母的名称）会导致 `bad_argument` 错误。在同一次回调中，对每一页注册记录调用 `lookup.add(page)`。处理完最后一页后，`lookup.found()` 会返回匹配的注册记录，若没有匹配项则返回 `none`。命名空间只适用于前缀后紧跟句点的名称。声明的默认值可能与玩家的实际权限不同。请使用 `permission_check` 判断玩家能否访问。

参考文档（英文）：[command](../../../../../docs/plugins/api/command.md)、[permission](../../../../../docs/plugins/api/permission.md)。
