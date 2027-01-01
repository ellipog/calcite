---
title: 服务
description: 一个插件以名称和版本导出、供其他插件调用的函数，以及它添加到管理服务器的方法。
---

# 服务

服务是一个插件导出、供其他插件调用的一组函数，无论各插件是原生插件还是 WebAssembly 插件。插件在加载时以名称和语义化版本导出服务，另一个插件通过导出方的插件 ID、服务名称和版本要求查找它，然后按索引调用其函数。每次调用的输入和输出都是字节，SDK 的类型化服务把这些字节转换为一个参数结构体和一个应答。

这些调用需要 `services` 功能和 `messaging` 能力，该能力在申请后即授予。

## 类型化服务 {#typed-services}

类型化服务的每个函数只声明一次，各自声明为一个包含其参数的结构体，导出插件和调用方各自保留一份所用声明的副本。参数和应答如何以字节传递，以及调用到达哪个函数，由 SDK 生成：

- `@service_fn(service:, version:, index:, answer:)` 用于函数的参数结构体。`service` 是服务名称，`version` 是该声明所属的服务版本，`index` 是函数在服务中的编号，`answer` 是应答类型的名称：`String`、数字类型、`bool` 或 `@nbt` 结构体。列表、映射或可选类型的应答要放进一个 `@nbt` 结构体。不作应答的函数省略 `answer`。该结构体获得 `lookup(ctx, plugin)`，它在具有该 ID 的插件中查找服务，接受与声明主版本相同的任何版本；以及 `call(ctx, service)`，它以结构体的字段作为参数调用该函数，并返回其应答。
- `@export_fn` 用于实现某个函数的函数：`fn(ctx, args: T) -> A`，或者需要知道调用方插件 ID 时用 `fn(ctx, caller: String, args: T) -> A`，其中 `T` 是 `@service_fn` 结构体，`A` 是其应答；不作应答时没有结果。上下文是调用方发起调用时所在的上下文，即 `RegionCtx`、`GlobalCtx` 或 `NetCtx`，函数可以以 `AbiError` 失败。如果结果不是 `T` 声明的应答，构建会失败。
- `@export_service(name:, version:)` 用于一个以服务的函数为字段的结构体，每个字段是某个 `@export_fn` 的部件：一个以函数名的 UpperCamelCase 形式命名的结构体，例如 `serve_deposit` 对应 `ServeDeposit`。`@plugin` 结构体包含 `@export_service` 结构体，而不是这些函数。除非插件在别处用到它的部件的名字，否则如果某个 `@export_fn` 没有被任何 `@export_service` 结构体包含，构建会失败。无论字段顺序如何，调用都会到达具有该索引的函数。

如果插件的服务中有两个函数使用同一个索引，或某个函数的 `@service_fn` 属于另一个服务或另一个主版本，该插件不会加载，并在日志中记录是哪一个。

下面的银行导出一个包含两个函数的服务：仅供商店使用的 `deposit`，以及 `balance`。

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

商店复制它要调用的声明，并在玩家运行 `/sell` 时存入 5 枚金币：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### 版本 {#versions}

类型化服务的版本，无论在 `@service_fn` 还是 `@export_service` 中，都是正式版本，即由三个数字组成的版本，例如 `1.2.0`，因为按主版本查找不会找到预发布版本。`lookup` 要求声明的主版本，因此针对某个服务的一个次版本构建的调用方，可以调用同一主版本下任何次版本的导出方。在一个主版本内，每种变更在两个方向上都能继续工作：

- 导出方忽略它不认识的字段，因此较新的调用方添加的字段到达较旧的导出方时，就像没有发送一样。
- 缺少的字段取其默认值，可选字段则为 `none`，因此较新的导出方读取较旧调用方的调用时，新增字段为默认值。两者都没有的字段必须存在，否则调用得到 `bad_argument`。
- 因此，在次版本中新增的字段要有默认值或是可选的。
- 在次版本中新增的函数使用自己的新索引。较旧的导出方对调用它的请求应答 `not_found`。

其他任何变更都会破坏调用方，需要新的主版本：删除、重命名字段或更改其类型，添加没有默认值的字段，把可选字段改为必需，更改函数的索引或其应答的类型，以及删除函数。一个插件的每个服务名称只以一个版本导出，因此一旦它导出新的主版本，针对旧主版本构建的调用方就会从 `lookup` 得到 `not_found`。

### 应答与错误 {#answers-and-errors}

参数以一个 NBT 复合标签传递，每个字段一个键，键为字段名；应答以一个 NBT 标签传递。两者都采用 ABI 传递 NBT 的形式：先是标签类型，然后是它的值，没有名称。每个值以其类型对应的标签传递，例如 `i32` 为 int，`bool` 为 byte，`List` 为列表，`@nbt` 结构体为复合标签；读取时使用该标签，在不丢失任何信息时也接受更窄的标签：`i16`、`i32` 或 `i64` 可从更窄的整数（例如 byte）读取，`f64` 可从 float 读取。其他任何标签都属于另一种类型。不作应答的函数不发送字节。用其他语言编写的插件可以通过 `service_call` 和自己的 `service` 调用，以相同的字节调用或提供类型化服务。

类型化调用会以 `service_call` 失败时的状态码失败（见[下文](#calls)），此外还有：

| 状态码 | 何时 |
| --- | --- |
| `not_found` | 来自 `lookup`：插件未加载，或没有以声明的主版本导出该名称的服务。来自 `call`：导出方在该索引上没有函数，例如后来的次版本才新增的函数。 |
| `bad_argument` | 导出方无法按其声明读取参数：参数不是后面没有其他内容的单个复合标签，缺少没有默认值的字段，或某个字段的类型不同。函数没有运行。 |
| `bad_layout` | 应答不是调用方声明所指类型的单个标签，或调用方声明不作应答而应答不为空。函数已经运行，因此除非调用方自己的调用失败，它所做的都会保留。 |
| 函数的状态码 | 函数以 `AbiError` 失败，调用方原样得到其状态码。它所做的一切都不会保留。 |

## 导出 {#exporting}

无论使用 `@export_fn` 还是 `@export_service`，声明 `RegionCtx`、`GlobalCtx` 或 `NetCtx` 的处理函数都只能从相同的作用域调用。服务作者应告知调用者应使用哪个作用域。SDK 不会在执行处理函数前拒绝作用域不匹配的调用，但主机仍会根据调用方的实际作用域检查每项操作。

`@export_service(name:, version:)` 也可用于输入和输出都是字节的函数 `fn(ctx, caller: String, input: List<u8>) -> List<u8>`，该函数也可以以 `AbiError` 失败。它在插件加载时导出服务，并在每次调用时运行该函数，在调用方的作用域中运行，调用方插件的 ID 作为 `caller` 传入，参数作为 `input` 传入；函数的返回值即调用方得到的结果。`version` 默认为 `1.0.0`。不需要知道调用方的服务可以省略 `caller`：`fn(ctx, input: List<u8>) -> List<u8>`。

任何已加载的插件都可以查找并调用服务。`caller` 由主机设置，因此插件无法冒充另一个插件调用。代表调用方行事、或信任收到内容的服务，要先检查 `caller`，并拒绝它不认识的插件。

如果服务需要未录制的输入，请使用 `@export_service("live:bank", version: "1.2.0")`，或向 `service_export` 传入 `live:bank`。只有导出时才加 `live:`。在 `@service_fn` 和 `service_lookup` 中使用 `bank`。在同一个插件中同时导出 `bank` 和 `live:bank` 会返回 `conflict`。查找 `live:bank` 会返回 `bad_argument`。启用 `record-inputs` 或正在回放时，服务器会拒绝此类导出。

每个插件最多可导出 256 个服务。公开名称长度为 1–128 字节，不计 `live:`。用句点分隔非空的名称段，每段只允许小写字母 `a-z`、`0-9`、`_` 和 `-`。导出的版本号最多 128 字节，查找时的版本要求最多 256 字节。

下面的银行记录金币总数，并导出一个只供商店使用的存款服务：它把金币加到总数上，并以文本形式返回新的总数：

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

对已导出服务的调用以 `service` 调用的形式到达：其目标是服务的句柄，其输入依次是 4 字节小端序的函数索引、调用方的 ID（1 字节的长度加上相应数量的字节），然后是参数。`calcite.kit` 中的 `service_input` 把它拆分为 `function`、`caller` 和 `args`。用于函数的 `@export_service` 只为其服务提供这一个函数，位于索引 0，并对调用其他任何索引的请求应答 `not_found`。自行处理 `service` 调用的插件可以为一个服务提供多个函数，就像用于结构体的 `@export_service` 那样。

## 调用服务 {#calling}

在插件加载时查找服务。要跟踪之后的变更，请使用 `@on("service_change")`、`GlobalCtx`、`events` 和 `messaging`。同时匹配 `plugin` 和 `name`。通知说明注册情况，不提供句柄。请按所需的版本条件调用 `service_lookup` 查找当前服务。

使用 `calcite.services` 中的 `ServiceChange.read(e)` 获取提供方、名称、版本和原因。调用 `lookup` 前先用 `matches` 检查。重新加载时，即使收到的是旧服务的移除通知，`lookup` 查找的也是新注册的服务。如果提供方不再导出同名服务，或新版本不符合要求，调用会返回 `not_found`。请处理这种情况，避免服务器将其记为一次故障。

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

`service_lookup` 查找服务，`service_call` 调用其中一个函数，类型化调用在底层也是这样做的。下面的商店在玩家运行 `/sell` 时向上面的银行存入 5 枚金币：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

服务在调用方的调用之中运行，处于调用方的作用域，它所做的一切都成为那次调用的一部分。最外层的调用成功时，它所触及的每个服务所做的事都随之保留。那次调用失败或出错时，这一切都会撤销，包括各服务的数据写入、消息、任务和对玩家的更改。在同一次外层调用中，服务能读到之前对它的调用所写入的内容。调用及其服务发送的消息按发送顺序送达：调用方先发送一条消息，再调用一个发送另一条消息的服务时，它自己的消息先送达。

撤销一次调用涉及的是它请求主机做的事，而不是服务所在的插件本身：插件的内存、记录的日志行、从自己的随机流中取出的值以及指标都会保留。在内存中保存状态的服务应从已存储的数据推导状态，而不是对调用计数，这样被撤销的调用不会让它出错。

在 `plugin.toml` 的 `service_undo = ["bank"]` 中列出导出的名称，便可在每次调用被撤销时收到一次 `CALL_KIND_SERVICE_UNDO`。最外层调用结束后，主机在同一作用域中传入原句柄和输入。通知不能调用其他服务。

失败或出错的服务会撤销它自己的工作以及它调用的一切，它的调用方得到状态码后继续运行。出错记在出错的服务名下，从不记在调用方名下；出错次数足够多时，服务所在的插件会像其他插件一样被禁用。陷入 trap 的 WebAssembly 服务，下一次调用会使用[新的实例](capabilities-and-budgets.md#faults)；如果它的插件请求 `hold_tick`，则改为重新启动该插件。它的插件被禁用后，调用得到 `stale_handle`。

服务对玩家所做的更改（例如前缀）属于服务所在的插件，而不属于调用方：该插件可以撤销它，并且该插件被禁用时它也随之消失。

插件不能调用自己的服务，也不能调用已在调用链中运行的插件，包括调用方的调用方。调用链最多 4 层。

服务所在的插件[热重载](reloading.md#services)时，如果新版本以满足所有调用方查找要求的版本重新导出该服务，句柄保持不变，调用方继续调用新版本。否则句柄失效。

如果插件在进程存续期间一直持有某项资源，请在 `plugin.toml` 顶层设置 `reloadable = false`。默认值为 `true`。新旧版本中只要有一个设为 `false`，就必须重启才能替换插件。替换当前的[本地身份提供者](providers.md#authentication)始终需要重启。

在 `plugin.toml` 的 `query_services = ["lookup"]` 中列出允许 `mob_ai` 的 `sense` 和 `act` 调用的服务。查询可以读取并返回字节；修改主机状态、抽取随机数、嵌套调用和生物指令返回 `wrong_phase`。WASM 使用带有加载注册信息的一次性实例，而非正在使用的插件内存。受信任的原生代码不得在主机 ABI 之外修改持久状态。重放不执行服务，直接返回记录的状态和字节，包括预算拒绝或超时结果。

列在 `act_services = ["write"]` 中的导出服务可由 `mob_ai` 的 `act` 调用，但不可由 `sense` 调用。服务可以使用查询 API、写入或删除自身插件的记录，并为正在行动的生物排入指令。服务不能直接修改世界、调用其他服务、抽取随机数或执行外部 I/O。只有 `act` 成功时才提交记录和指令，发生故障或耗尽预算时则回滚。重放直接返回记录的状态和字节，并按记录暂存效果，不会再次运行服务。客体的全局变量和堆内存不属于事务。

## 时间 {#time}

对服务的每次调用都使用该服务自己的 tick 预算，即完整的 `tick_ms`，与该服务所在插件在本 tick 中自身调用所用的时间分开计算。超出预算的服务会出错，与任何超出预算的调用一样。

调用也占用调用方的时间。它的上限是服务自己的预算与调用方剩余量减去 1 ms 两者中较小的那个，时间和燃料都按此计算：这 1 ms 是调用方的预留，用于调用返回后继续运行。WebAssembly 调用方的燃料是它自己这次调用剩下的燃料。预留之外没有剩余时，调用不会开始。

服务在上限处被停止：原生服务在燃料用完时停止，WebAssembly 服务在燃料或时间用完时停止，之后它的下一次调用会使用新的实例。在上限处被停止或超过上限才结束的调用会被撤销，调用方得到状态 `budget_exceeded`。如果上限是服务自己的预算（因为调用方剩得更多），服务在该预算处被停止或超过它 2 ms 以上才结束时，会像用完自己预算的服务一样得到 `service_failed`：调用方可以区分是服务的预算用完了，还是自己的预算用完了。WebAssembly 调用方不会 trap；一旦某次调用耗尽路由预算，同一个最外层调用中之后的每次服务调用都会直接返回 `budget_exceeded` 而不开始，无论在哪一层。

调用方为调用支付的时间最多到上限为止，因此在调用被停止或超时之后，调用方仍有它的预留。之后仍超出自己预算继续运行的调用方照常出错。在上限处被停止或在超过上限 2 ms 内（Windows 上的 WebAssembly 服务为 18 ms）结束的调用，不算任何一方出错。更晚结束的服务算服务出错，而不是调用方出错，即使它仍在自己的预算之内：例如休眠的原生服务不会因燃料而停止。服务出错的那次调用是服务的时间，包括错误报告，不计入调用方。 经过的时间和 CPU 时间都不计入调用方。

服务以同样的方式为它调用的服务付出代价：它们的时间算作它自己的时间，因此调用链的每一层得到的更少，并各自保留自己的 1 ms。不过 tick 会一直等到服务停止，而这可能在上限之后。燃料计的是循环次数和调用，而不是时间，因此原生服务的代码相对燃料运行得越慢，停止得越晚，而像休眠那样在等待的服务要到返回时才停止。WebAssembly 服务也会按时间停止，在超过上限约 1 ms 内，而在系统计时器以 15.6 ms 为步长的 Windows 上约为 16 ms。

录制会保存时钟对每次调用的判定，回放时无论自身快慢，每次调用都按同样的判定进行。回放的服务按录制的燃料运行，而不是按自己的时钟，调用方为它付出的时间不会超过录制时所计的。

## 管理 RPC 方法 {#management-rpc-methods}

插件还可以向管理服务器的 JSON-RPC API 添加方法，管理服务器的客户端凭管理密钥调用它们。每个方法都以插件 ID 命名为 `plugin:<id>/<name>`，因此不会占用其他插件或原版的名称。注册方法需要 `management_rpc` 功能和能力。设为 `require-trusted-plugins=true` 时，该能力不会在申请后授予：由服务器管理员授予，方法是在 `trusted-plugins` 中信任该插件，或在 `plugins/capabilities.toml` 中授予：

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` 用于 `fn(ctx: GlobalCtx, params: String) -> String`，该函数也可以以 `String` 或 `AbiError` 失败。它在插件加载时注册方法，因此未获授予该能力的插件无法加载。每次调用都在服务器线程上、全局作用域中运行该函数，与玩家的命令一样使用插件面向客户端的预算：每次调用独享 tick 预算，不计插件自身的调用；一个 tick 内面向客户端的调用用完其份额后，该 tick 内的后续调用会被跳过。`params` 是请求的 `params` 的 JSON 文本，没有时为空；函数的返回值即结果，是 JSON 文本，为空时表示 `null`。以 `String` 失败时返回错误 -32603，文本作为错误的 `data`，在字符边界处截断到最多 1 KiB。以 `AbiError` 失败时返回同样的错误，但没有 `data`。两者都不算出错。

下面的时钟插件以服务器的 tick 回答 `plugin:clock/tick`：

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

客户端发送 `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}`，得到 `{"jsonrpc":"2.0","id":1,"result":1234}`。

panic、预算停止、被跳过的调用或不是 JSON 的结果返回 -32603，且没有 `data`，详情写入日志。panic 或预算停止还会写入崩溃报告，并像任何调用一样记一次出错，因此方法遇到错误的 `params` 时应以 `String` 失败，而不是 panic：客户端反复发送会导致 panic 的请求，就会让插件被禁用。与原版方法一样，插件方法只在服务器启动后才会响应。插件被禁用或卸载时，它的方法随之消失，此后调用该方法返回 -32601（找不到方法）。热重载会移除旧版本的方法，由新版本注册自己的方法；重载失败时，旧版本保留它们。

`calcite:plugins` 列出每个插件的方法及其描述。`rpc.discover` 不会列出这些方法，因此其文档与原版保持一致。插件的方法调用在其计时中有自己的一行 `rpc`。录制会把这些请求与服务器的其他输入一起保存，因此回放会再次运行每个方法。

## 调用 {#calls}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `service_export(name, version)` | 导出一个服务并返回其句柄。全局实例，仅在插件加载期间。 | 名称或版本无效时返回 `bad_argument`，插件已导出该名称时返回 `conflict`。录制或回放时导出实时服务会返回 `denied`，达到服务或句柄数量上限时返回 `budget_exceeded`。 |
| `plugin_services(plugin)` | 按导出顺序列出已启用插件的服务。读取列表不会获取句柄，也不会登记版本要求。重新加载期间，在新版本接管之前仍显示原有服务。每行一组 `name version`，省略构建元数据。插件未导出服务时为空。用 `calcite.plugins` 中的 `ServiceList` 读取。区域、全局实例和网络线程。 | ID 格式有误时返回 `bad_argument`，插件未启用时返回 `not_found`。 |
| `service_lookup(plugin, name, version)` | 查找另一个插件中版本满足某个要求（如 `^1.2`）的服务，并返回其句柄。区域、全局实例和网络线程。 | 插件未加载或没有导出这样的服务时返回 `not_found`，ID、名称或要求格式错误时返回 `bad_argument`。 |
| `service_call(service, function, input)` | 按索引调用服务的某个函数，在调用方的作用域中运行，并返回其结果。`input` 和结果的内容由服务定义。区域、全局实例和网络线程。 | 见下表中的状态码。 |
| `rpc_register(name, description)` | 注册一个管理 RPC 方法 `plugin:<id>/<name>` 并返回其句柄。全局实例，仅在插件加载期间。 | 名称不是由 `a-z`、`0-9`、`_`、`-`、`.` 和 `/` 组成的 1 到 64 个字符，或以 `/` 开头或结尾，或描述超过 256 字节时返回 `bad_argument`；插件已注册该名称时返回 `conflict`；没有 `management_rpc` 时返回 `missing_capability`。 |

`service_call` 的失败情况：

| 状态码 | 何时 |
| --- | --- |
| `stale_handle` | 查找之后，服务所在的插件被禁用或卸载，或者热重载换上的版本不再以每次查找都接受的版本导出该服务。 |
| `denied` | 服务是调用方自己的，或其插件已在这条调用链中运行或运行在原生和 WebAssembly 以外的运行时上，或调用链已有 4 层，或`"mob_ai"` 调用方无权调用该服务。 |
| `service_failed` | 服务发生 panic、陷入 trap、返回超过 1 MiB 的结果，或用完了它自己的预算：调用方剩得更多，而服务在自己的预算处被停止，或超过它 2 ms 以上（Windows 上的 WebAssembly 服务为 18 ms）才结束。它所做的一切都不保留。除了超过 1 MiB 的结果不记出错外，其余每种情况都给服务记一次出错。 |
| `budget_exceeded` | 调用开始时调用方的时间或燃料在 1 ms 预留之外没有剩余，同一个最外层调用中较早的调用耗尽了路由预算，服务在调用方的时间或燃料设定的上限处被停止或超过上限才结束，按自己预算运行的服务超过预算不到 2 ms 才结束，或服务所做的更改会使调用方排队的更改超出上限。服务所做的一切都不保留。只有在超过上限 2 ms 以上（Windows 上的 WebAssembly 服务为 18 ms）才结束时，才算服务出错。 |
| `bad_argument` | `input` 超过 1 MiB。 |
| 服务自己的状态码 | 服务以自己的负数状态码失败，调用方原样得到它。它所做的一切都不保留。 |

参考文档（英文）：[service](../../../../../docs/plugins/api/service.md)、[rpc](../../../../../docs/plugins/api/rpc.md)。
