---
title: 服务
description: 一个插件以名称和版本导出、供其他插件调用的函数。
---

# 服务

服务是一个插件导出、供其他插件调用的一组函数，输入和输出都是字节，无论各插件是原生插件还是 WebAssembly 插件。插件在加载时以名称和语义化版本导出服务，另一个插件通过导出方的插件 ID、服务名称和版本要求查找它，然后按索引调用其函数。

这些调用需要 `services` 功能和 `messaging` 能力，该能力在申请后即授予。

## 导出 {#exporting}

`@export_service(name:, version:)` 用于 `fn(ctx, input: List<u8>) -> List<u8>`，该函数也可以以 `AbiError` 失败。它在插件加载时导出服务，并在每次调用时运行该函数，在调用方的作用域中运行，参数作为 `input` 传入；函数的返回值即调用方得到的结果。`version` 默认为 `1.0.0`。

下面的银行记录金币总数，并导出一个存款服务：它把金币加到总数上，并以文本形式返回新的总数：

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT}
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
pub fn deposit(ctx: GlobalCtx, input: List<u8>) -> List<u8> ! AbiError {
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

对已导出服务的调用以 `service` 调用的形式到达：其目标是服务的句柄，其输入以 4 字节的函数索引开头，后面是参数。`@export_service` 为每个服务提供一个函数，并忽略索引。自行处理 `service` 调用的插件可以为一个服务提供多个函数。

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

服务在调用方的调用之中运行，处于调用方的作用域，它所做的一切都成为那次调用的一部分。最外层的调用成功时，它所触及的每个服务所做的事都随之保留。那次调用失败或出错时，这一切都会撤销，包括各服务的数据写入、消息、任务和对玩家的更改。在同一次外层调用中，服务能读到之前对它的调用所写入的内容。

失败或出错的服务会撤销它自己的工作以及它调用的一切，它的调用方得到状态码后继续运行。出错记在出错的服务名下，从不记在调用方名下；出错次数足够多时，服务所在的插件会像其他插件一样被禁用。

插件不能调用自己的服务，也不能调用已在调用链中运行的插件，包括调用方的调用方。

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
| `denied` | 服务是调用方自己的，或其插件已在这条调用链中运行，或调用链已有 8 层。 |
| `service_failed` | 服务发生 panic、陷入 trap、超出它自己的燃料或时间，或返回超过 1 MiB 的结果。它所做的一切都不保留。 |
| `budget_exceeded` | 服务所做的事会使调用方超出自己的预算。 |
| `bad_argument` | `input` 超过 1 MiB。 |
| 服务自己的状态码 | 服务以自己的负数状态码失败，调用方原样得到它。它所做的一切都不保留。 |

参考文档（英文）：[service](../../../../../docs/plugins/api/service.md)。
