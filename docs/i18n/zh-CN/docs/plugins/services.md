---
title: 服务
description: 一个插件以名称和版本导出、供其他插件调用的函数，以及它添加到管理服务器的方法。
---

# 服务

服务是一个插件导出、供其他插件调用的一组函数，输入和输出都是字节，无论各插件是原生插件还是 WebAssembly 插件。插件在加载时以名称和语义化版本导出服务，另一个插件通过导出方的插件 ID、服务名称和版本要求查找它，然后按索引调用其函数。

这些调用需要 `services` 功能和 `messaging` 能力，该能力在申请后即授予。

## 导出 {#exporting}

`@export_service(name:, version:)` 用于 `fn(ctx, caller: String, input: List<u8>) -> List<u8>`，该函数也可以以 `AbiError` 失败。它在插件加载时导出服务，并在每次调用时运行该函数，在调用方的作用域中运行，调用方插件的 ID 作为 `caller` 传入，参数作为 `input` 传入；函数的返回值即调用方得到的结果。`version` 默认为 `1.0.0`。不需要知道调用方的服务可以省略 `caller`：`fn(ctx, input: List<u8>) -> List<u8>`。

任何已加载的插件都可以查找并调用服务。`caller` 由主机设置，因此插件无法冒充另一个插件调用。代表调用方行事、或信任收到内容的服务，要先检查 `caller`，并拒绝它不认识的插件。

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

对已导出服务的调用以 `service` 调用的形式到达：其目标是服务的句柄，其输入依次是 4 字节小端序的函数索引、调用方的 ID（1 字节的长度加上相应数量的字节），然后是参数。`calcite.kit` 中的 `service_input` 把它拆分为 `function`、`caller` 和 `args`。`@export_service` 为每个服务提供一个函数，并忽略索引。自行处理 `service` 调用的插件可以为一个服务提供多个函数。

## 调用服务 {#calling}

`service_lookup` 查找服务，`service_call` 调用其中一个函数。下面的商店在玩家运行 `/sell` 时向上面的银行存入 5 枚金币：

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

失败或出错的服务会撤销它自己的工作以及它调用的一切，它的调用方得到状态码后继续运行。出错记在出错的服务名下，从不记在调用方名下；出错次数足够多时，服务所在的插件会像其他插件一样被禁用。陷入 trap 的 WebAssembly 服务会一直处于损坏状态：之后对它的每次调用都得到 `service_failed`，并再记一次出错，直到出错次数足够多、它的插件被禁用，此后调用得到 `stale_handle`。

服务对玩家所做的更改（例如前缀）属于服务所在的插件，而不属于调用方：该插件可以撤销它，并且该插件被禁用时它也随之消失。

插件不能调用自己的服务，也不能调用已在调用链中运行的插件，包括调用方的调用方。调用链最多 4 层。

服务所在的插件[热重载](reloading.md#services)时，如果新版本以满足所有调用方查找要求的版本重新导出该服务，句柄保持不变，调用方继续调用新版本。否则句柄失效。

`"mob_ai"` 提供者的调用不能调用服务：从中发出的 `service_call` 返回 `denied`。在服务的调用中，生物指令 `mob_navigate`、`mob_stop`、`mob_look_at` 和 `entity_set_velocity` 返回 `wrong_phase`。

## 时间 {#time}

对服务的每次调用都使用该服务自己的 tick 预算，即完整的 `tick_ms`，与该服务所在插件在本 tick 中自身调用所用的时间分开计算。超出预算的服务会出错，与任何超出预算的调用一样。

调用也占用调用方的时间。它的上限是服务自己的预算与调用方剩余量减去 1 ms 两者中较小的那个，时间和燃料都按此计算：这 1 ms 是调用方的预留，用于调用返回后继续运行。WebAssembly 调用方的燃料是它自己这次调用剩下的燃料。预留之外没有剩余时，调用不会开始。

服务在上限处被停止：原生服务在燃料用完时停止，WebAssembly 服务在燃料或时间用完时停止，之后它的下一次调用会使用新的实例。在上限处被停止或超过上限才结束的调用会被撤销，调用方得到状态 `budget_exceeded`。如果上限是服务自己的预算（因为调用方剩得更多），服务在该预算处被停止或超过它 2 ms 以上才结束时，会像用完自己预算的服务一样得到 `service_failed`：调用方可以区分是服务的预算用完了，还是自己的预算用完了。WebAssembly 调用方不会 trap；一旦某次调用返回 `budget_exceeded`，同一个最外层调用中之后的每次服务调用都会直接返回它而不开始，无论在哪一层。

调用方为调用支付的时间最多到上限为止，因此在调用被停止或超时之后，调用方仍有它的预留。之后仍超出自己预算继续运行的调用方照常出错。在上限处被停止或在超过上限 2 ms 内（Windows 上的 WebAssembly 服务为 18 ms）结束的调用，不算任何一方出错。更晚结束的服务算服务出错，而不是调用方出错，即使它仍在自己的预算之内：例如休眠的原生服务不会因燃料而停止。服务出错的那次调用是服务的时间，包括错误报告，不计入调用方。

服务以同样的方式为它调用的服务付出代价：它们的时间算作它自己的时间，因此调用链的每一层得到的更少，并各自保留自己的 1 ms。不过 tick 会一直等到服务停止，而这可能在上限之后。燃料计的是循环次数和调用，而不是时间，因此原生服务的代码相对燃料运行得越慢，停止得越晚，而像休眠那样在等待的服务要到返回时才停止。WebAssembly 服务也会按时间停止，在超过上限约 1 ms 内，而在系统计时器以 15.6 ms 为步长的 Windows 上约为 16 ms。

录制会保存时钟对每次调用的判定，回放时无论自身快慢，每次调用都按同样的判定进行。回放的服务按录制的燃料运行，而不是按自己的时钟，调用方为它付出的时间不会超过录制时所计的。

## 管理 RPC 方法 {#management-rpc-methods}

插件还可以向管理服务器的 JSON-RPC API 添加方法，管理服务器的客户端凭管理密钥调用它们。每个方法都以插件 ID 命名为 `plugin:<id>/<name>`，因此不会占用其他插件或原版的名称。注册方法需要 `management_rpc` 功能和能力。该能力从不在申请后授予：由服务器管理员授予，方法是在 `trusted-plugins` 中信任该插件，或在 `plugins/capabilities.toml` 中授予：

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
| `service_export(name, version)` | 导出一个服务并返回其句柄。全局实例，仅在插件加载期间。 | 名称或版本无效时返回 `bad_argument`，插件已导出该名称时返回 `conflict`。 |
| `service_lookup(plugin, name, version)` | 查找另一个插件中版本满足某个要求（如 `^1.2`）的服务，并返回其句柄。区域、全局实例和网络线程。 | 插件未加载或没有导出这样的服务时返回 `not_found`，ID、名称或要求格式错误时返回 `bad_argument`。 |
| `service_call(service, function, input)` | 按索引调用服务的某个函数，在调用方的作用域中运行，并返回其结果。`input` 和结果的内容由服务定义。区域、全局实例和网络线程。 | 见下表中的状态码。 |
| `rpc_register(name, description)` | 注册一个管理 RPC 方法 `plugin:<id>/<name>` 并返回其句柄。全局实例，仅在插件加载期间。 | 名称不是由 `a-z`、`0-9`、`_`、`-`、`.` 和 `/` 组成的 1 到 64 个字符，或以 `/` 开头或结尾，或描述超过 256 字节时返回 `bad_argument`；插件已注册该名称时返回 `conflict`；没有 `management_rpc` 时返回 `missing_capability`。 |

`service_call` 的失败情况：

| 状态码 | 何时 |
| --- | --- |
| `stale_handle` | 查找之后，服务所在的插件被禁用或卸载，或者热重载换上的版本不再以每次查找都接受的版本导出该服务。 |
| `denied` | 服务是调用方自己的，或其插件已在这条调用链中运行或运行在原生和 WebAssembly 以外的运行时上，或调用链已有 4 层，或调用方是 `"mob_ai"` 提供者。 |
| `service_failed` | 服务发生 panic、陷入 trap、返回超过 1 MiB 的结果，或用完了它自己的预算：调用方剩得更多，而服务在自己的预算处被停止，或超过它 2 ms 以上（Windows 上的 WebAssembly 服务为 18 ms）才结束。它所做的一切都不保留。除了超过 1 MiB 的结果不记出错外，其余每种情况都给服务记一次出错。 |
| `budget_exceeded` | 调用开始时调用方的时间或燃料在 1 ms 预留之外没有剩余，同一个最外层调用中较早的调用返回了 `budget_exceeded`，服务在调用方的时间或燃料设定的上限处被停止或超过上限才结束，按自己预算运行的服务超过预算不到 2 ms 才结束，或服务所做的更改会使调用方排队的更改超出上限。服务所做的一切都不保留。只有在超过上限 2 ms 以上（Windows 上的 WebAssembly 服务为 18 ms）才结束时，才算服务出错。 |
| `bad_argument` | `input` 超过 1 MiB。 |
| 服务自己的状态码 | 服务以自己的负数状态码失败，调用方原样得到它。它所做的一切都不保留。 |

参考文档（英文）：[service](../../../../../docs/plugins/api/service.md)、[rpc](../../../../../docs/plugins/api/rpc.md)。
