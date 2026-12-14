---
title: Services
description: Functions one plugin exports under a name and a version for other plugins to call.
---

# Services

A service is a set of functions one plugin exports for others to call, with bytes in and bytes out, whether each plugin is native or WebAssembly. A plugin exports a service by name and semantic version while it loads, and another looks it up by the exporting plugin's ID, the name and a version requirement, then calls its functions by index.

The calls need the `services` feature and the `messaging` capability, which is granted on request.

## Exporting

`@export_service(name:, version:)` goes on `fn(ctx, input: List<u8>) -> List<u8>`, which may also fail with `AbiError`. It exports the service as the plugin loads, and runs the function for each call, in the caller's scope, with the arguments as `input`; what it returns is the caller's result. `version` defaults to `1.0.0`.

This bank keeps a total of coins and exports a deposit service that adds to it and answers with the new total as text:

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

A call to an exported service arrives as a `service` call: its target is the service's handle, and its input starts with the function's index, in 4 bytes, then the arguments. `@export_service` gives each service one function and ignores the index. A plugin that handles `service` calls itself can give a service several.

## Calling

`service_lookup` finds the service and `service_call` calls one of its functions. This shop deposits 5 coins in the bank above when a player runs `/sell`:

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

A service runs inside its caller's call, in the caller's scope, and what it does becomes part of that call. When the outermost call succeeds, what every service it reached did stands with it. When that call fails or faults, all of it is undone: the services' data writes, messages, tasks and changes to players included. Within one outer call, a service reads what an earlier call to it wrote.

A service that fails or faults undoes its own work and whatever it called, and its caller gets the status and carries on. A fault counts against the service that had it, never its caller, and enough of them disable the service's plugin as they would any plugin's.

A plugin can't call its own services, or a plugin already running in the chain of calls, its caller's caller included.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `service_export(name, version)` | Exports a service and returns its handle. Global instance, while the plugin loads. | `bad_argument` for a name or version that isn't valid, `conflict` when the plugin already exports that name. |
| `service_lookup(plugin, name, version)` | Finds another plugin's service whose version meets a requirement, such as `^1.2`, and returns its handle. Region, global instance and network thread. | `not_found` when the plugin isn't loaded or exports no such service, `bad_argument` for a malformed ID, name or requirement. |
| `service_call(service, function, input)` | Calls a function of a service, by its index, in the caller's scope, and returns its result. The service defines what `input` and the result hold. Region, global instance and network thread. | The statuses below. |

What `service_call` fails with:

| Status | When |
| --- | --- |
| `stale_handle` | The service's plugin was disabled or unloaded since the lookup. |
| `denied` | The service is the caller's own, or its plugin is already running in this chain of calls, or the chain is 8 calls deep. |
| `service_failed` | The service panicked, trapped, ran past its own fuel or time, or answered with more than 1 MiB. Nothing it did stands. |
| `budget_exceeded` | What the service did would put the caller over its own budget. |
| `bad_argument` | `input` is over 1 MiB. |
| The service's own status | The service failed with a negative status, which the caller gets unchanged. Nothing it did stands. |

Reference: [service](api/service.md).
