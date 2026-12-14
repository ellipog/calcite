---
title: 服务
description: 一个插件以名称和版本导出、供其他插件调用的函数。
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

`"mob_ai"` 提供者的调用不能调用服务：从中发出的 `service_call` 返回 `denied`。在服务的调用中，生物指令 `mob_navigate`、`mob_stop`、`mob_look_at` 和 `entity_set_velocity` 返回 `wrong_phase`。

## 时间 {#time}

对服务的每次调用都使用该服务自己的 tick 预算，即完整的 `tick_ms`，与该服务所在插件在本 tick 中自身调用所用的时间分开计算。超出预算的服务会出错，与任何超出预算的调用一样。

服务所用的时间属于调用方：它计入调用方的预算，但服务出错的那次调用除外，那是服务的时间，包括错误报告。调用方剩余时间不足 1 ms 时，调用不会开始，而在调用方的时间用完之后才结束的调用会被撤销；两种情况下调用方都得到 `budget_exceeded`，服务不算出错。超出预算后仍继续运行的调用方照常出错。

服务要为它调用的服务付出代价。原生服务得到的燃料不超过调用方剩余的燃料减去 1 ms 的量，因此用完调用方剩余燃料的服务会停止，调用方得到 `budget_exceeded`，无论它在调用链的哪一层，服务都不算出错。WebAssembly 服务按它自己的预算运行，因为提前停止它会导致 trap；在调用方的时间用完之后才结束的调用会像上面一样被撤销。

## 调用 {#calls}

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `service_export(name, version)` | 导出一个服务并返回其句柄。全局实例，仅在插件加载期间。 | 名称或版本无效时返回 `bad_argument`，插件已导出该名称时返回 `conflict`。 |
| `service_lookup(plugin, name, version)` | 查找另一个插件中版本满足某个要求（如 `^1.2`）的服务，并返回其句柄。区域、全局实例和网络线程。 | 插件未加载或没有导出这样的服务时返回 `not_found`，ID、名称或要求格式错误时返回 `bad_argument`。 |
| `service_call(service, function, input)` | 按索引调用服务的某个函数，在调用方的作用域中运行，并返回其结果。`input` 和结果的内容由服务定义。区域、全局实例和网络线程。 | 见下表中的状态码。 |

`service_call` 的失败情况：

| 状态码 | 何时 |
| --- | --- |
| `stale_handle` | 查找之后，服务所在的插件被禁用或卸载。 |
| `denied` | 服务是调用方自己的，或其插件已在这条调用链中运行或运行在原生和 WebAssembly 以外的运行时上，或调用链已有 4 层，或调用方是 `"mob_ai"` 提供者。 |
| `service_failed` | 服务发生 panic、陷入 trap、超出它自己的燃料或时间，或返回超过 1 MiB 的结果。它所做的一切都不保留。除了超过 1 MiB 的结果不记出错外，其余每种情况都给服务记一次出错。 |
| `budget_exceeded` | 调用开始时调用方剩余的时间或燃料不足 1 ms，调用方的时间在调用结束前用完，服务因调用方剩余的燃料用完而停止，或服务所做的更改会使调用方排队的更改超出上限。服务所做的一切都不保留，服务也不算出错。 |
| `bad_argument` | `input` 超过 1 MiB。 |
| 服务自己的状态码 | 服务以自己的负数状态码失败，调用方原样得到它。它所做的一切都不保留。 |

参考文档（英文）：[service](../../../../../docs/plugins/api/service.md)。
