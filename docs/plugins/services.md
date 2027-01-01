---
title: Services
description: Functions one plugin exports under a name and a version for other plugins to call, and methods it adds to the management server.
---

# Services

A service is a set of functions one plugin exports for others to call, whether each plugin is native or WebAssembly. A plugin exports a service by name and semantic version while it loads, and another looks it up by the exporting plugin's ID, the name and a version requirement, then calls its functions by index. Each call is bytes in and bytes out, and the SDK's typed services turn those bytes into a struct of arguments and an answer.

The calls need the `services` feature and the `messaging` capability, which is granted on request.

## Typed services

A typed service's functions are declared once, each as a struct of its arguments, and the exporting plugin and its callers each keep a copy of the declarations they use. The SDK writes how the arguments and the answer go as bytes, and which function a call reaches:

- `@service_fn(service:, version:, index:, answer:)` goes on a function's struct of arguments. `service` is the service's name, `version` the version of the service the declaration is from, `index` the function's number in the service, and `answer` the name of the type it answers with: `String`, a number type, `bool`, or an `@nbt` struct. A list, a map or an optional answer goes in an `@nbt` struct. A function that answers nothing leaves `answer` out. The struct gets `lookup(ctx, plugin)`, which finds the service in the plugin with that ID at any version with the declaration's major, and `call(ctx, service)`, which calls the function with the struct's fields as its arguments and gives its answer.
- `@export_fn` goes on the function that implements one: `fn(ctx, args: T) -> A`, or `fn(ctx, caller: String, args: T) -> A` to be told the calling plugin's ID, where `T` is the `@service_fn` struct and `A` its answer, or no result where it answers nothing. The context is the one its callers call from, a `RegionCtx`, `GlobalCtx` or `NetCtx`, and the function may fail with `AbiError`. The build fails where the result isn't the answer `T` declares.
- `@export_service(name:, version:)` goes on a struct that lists the service's functions as its fields, each the part of an `@export_fn`: a struct named after the function in UpperCamelCase, such as `ServeDeposit` for `serve_deposit`. The `@plugin` struct lists the `@export_service` struct, not the functions. Unless the plugin names its part somewhere else, the build fails at an `@export_fn` that no `@export_service` struct lists. A call goes to the function with its index, whatever the order of the fields.

A plugin whose service lists two functions at one index, or a function whose `@service_fn` is of another service or another major version, doesn't load, and logs which.

This bank exports a service of two functions: `deposit`, for the shop only, and `balance`.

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

The shop copies the declaration it calls, and deposits 5 coins when a player runs `/sell`:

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

### Versions

A typed service's version, in `@service_fn` and `@export_service` alike, is a release version, three numbers such as `1.2.0`, since a lookup by major version finds no prerelease. `lookup` asks for the declaration's major version, so a caller built against one minor version of a service calls an exporter at any minor version of the same major. Within a major version, each change keeps working both ways:

- The exporter ignores a field it doesn't know, so a field a newer caller adds reaches an older exporter as if it hadn't been sent.
- A field that's missing takes its default, or `none` where it's optional, so a newer exporter reads an older caller's call with the added field at its default. A field with neither must be there, or the call gets `bad_argument`.
- So a field added in a minor version has a default or is optional.
- A function added in a minor version takes an index of its own. An older exporter answers a call to it with `not_found`.

Any other change breaks callers and takes a new major version: removing, renaming or retyping a field, adding a field without a default, making an optional field required, changing a function's index or its answer's type, and removing a function. A plugin exports each service name at one version, so once it exports the new major, callers built against the old one get `not_found` from `lookup`.

### Answers and errors

The arguments go as one NBT compound with a key per field, by the field's name, and the answer as one NBT tag, each in the form the ABI passes NBT: the tag's kind, then its value, with no name. Each value goes as the tag its type takes, such as an int for an `i32`, a byte for a `bool`, a list for a `List` and a compound for an `@nbt` struct, and is read from that tag or, where nothing is lost, a narrower one: an `i16`, `i32` or `i64` from a narrower integer, such as a byte, and an `f64` from a float. Any other tag is another type. A function that answers nothing sends no bytes. A plugin in another language calls a typed service, or serves one, with the same bytes through `service_call` and its own `service` calls.

A typed call fails with the statuses `service_call` does, [below](#calls), and with these:

| Status | When |
| --- | --- |
| `not_found` | From `lookup`: the plugin isn't loaded, or exports no service by that name at the declaration's major version. From `call`: the exporter has no function at the index, such as one a later minor version added. |
| `bad_argument` | The exporter couldn't read the arguments as its declaration: they aren't one compound with nothing after it, a field without a default is missing, or a field holds another type. The function didn't run. |
| `bad_layout` | The answer isn't one tag of the type the caller's declaration names, or isn't empty where it names none. The function ran, so what it did stands unless the caller's own call fails. |
| The function's status | The function failed with `AbiError`, whose status the caller gets unchanged. Nothing it did stands. |

## Exporting

For both `@export_fn` and `@export_service`, call a handler that declares `RegionCtx`, `GlobalCtx`, or `NetCtx` only from that same scope. The service author must tell callers which scope to use. The SDK does not reject the mismatch before calling the handler, but the host still checks each operation against the caller's actual scope.

`@export_service(name:, version:)` also goes on a function with bytes in and out, `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, which may also fail with `AbiError`. It exports the service as the plugin loads, and runs the function for each call, in the caller's scope, with the calling plugin's ID as `caller` and the arguments as `input`; what it returns is the caller's result. `version` defaults to `1.0.0`. A service that doesn't need its caller can leave `caller` out: `fn(ctx, input: List<u8>) -> List<u8>`.

Any loaded plugin can look a service up and call it. The host sets `caller`, so a plugin can't call as another, and a service that acts for its caller, or trusts what it's told, checks `caller` first and refuses plugins it doesn't know.

For a service that needs unrecorded input, use `@export_service("live:bank", version: "1.2.0")` or pass `live:bank` to `service_export`. Only the export takes `live:`. Use `bank` in `@service_fn` and `service_lookup`. Exporting both `bank` and `live:bank` from one plugin returns `conflict`. Looking up `live:bank` returns `bad_argument`. The host denies live exports when `record-inputs` is enabled or during replay.

A plugin can export up to 256 services. The public name takes 1–128 bytes, excluding `live:`. Use lowercase `a-z`, `0-9`, `_` and `-` in nonempty segments separated by periods. The exported version takes at most 128 bytes and the lookup requirement at most 256 bytes.

This bank keeps a total of coins and exports a deposit service, for the shop only, that adds to it and answers with the new total as text:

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

A call to an exported service arrives as a `service` call: its target is the service's handle, and its input is the function's index, in 4 bytes, little-endian, then the caller's ID, as its length in 1 byte and that many bytes, then the arguments. `service_input` from `calcite.kit` splits it into `function`, `caller` and `args`. `@export_service` on a function gives its service that one function, at index 0, and answers a call to any other index with `not_found`. A plugin that handles `service` calls itself can give a service several, as `@export_service` on a struct does.

## Calling

Look up a service when your plugin loads. To follow later changes, use `@on("service_change")` with `GlobalCtx`, `events` and `messaging`. Match both `plugin` and `name`. The notification describes a registration and gives no handle. Call `service_lookup` with your version requirement to find the current service.

Use `ServiceChange.read(e)` from `calcite.services` to get the provider, name, version and reason. Check `matches` before calling `lookup`. On reload, even a removal notification looks up the new registration. If the provider no longer exports that name or the new version does not match, `lookup` returns `not_found`. Handle that case so the host does not count it as a fault.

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

`service_lookup` finds the service and `service_call` calls one of its functions, as a typed call does underneath. This shop deposits 5 coins in the bank above when a player runs `/sell`:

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

A service runs inside its caller's call, in the caller's scope, and what it does becomes part of that call. When the outermost call succeeds, what every service it reached did stands with it. When that call fails or faults, all of it is undone: the services' data writes, messages, tasks and changes to players included. Within one outer call, a service reads what an earlier call to it wrote. The messages the call and its services send go out in the order they were sent: a caller that sends one message, then calls a service that sends another, delivers its own first.

Undoing a call reaches what it asked the host to do, not the service plugin itself: its memory, the lines it logged, the draws from its random stream and its metrics stay. A service that keeps state in memory derives it from its stored data rather than counting calls, so an undone call leaves it right.

List exported names in `service_undo = ["bank"]` in `plugin.toml` to receive `CALL_KIND_SERVICE_UNDO` once per undone invocation. After the outermost call ends, the host sends it in the same scope with the original handle and input. The notification cannot route other services.

A service that fails or faults undoes its own work and whatever it called, and its caller gets the status and carries on. A fault counts against the service that had it, never its caller, and enough of them disable the service's plugin as they would any plugin's. A WebAssembly service that traps gets a [new instance](capabilities-and-budgets.md#faults) for its next call, or its plugin is started again where it asks for `hold_tick`. Once its plugin is disabled, calls get `stale_handle`.

A change a service makes to a player, such as a prefix, is the service's plugin's, not its caller's: that plugin can undo it, and it goes when that plugin is disabled.

A plugin can't call its own services, or a plugin already running in the chain of calls, its caller's caller included. A chain of calls goes at most 4 deep.

A [live reload](reloading.md#services) of the service's plugin keeps the handle where its new version exports the service again at a version that meets every requirement its callers looked it up with, so its callers go on calling the new version. Otherwise the handle goes stale.

If a plugin owns a resource for the life of the process, set `reloadable = false` at the top level of `plugin.toml`. It defaults to `true`. If either version sets it to `false`, replacing the plugin requires a restart. The active [local identity provider](providers.md#authentication) always requires a restart.

In `plugin.toml`, list exported names in `query_services = ["lookup"]` to allow `mob_ai` `sense` and `act` to call them. Queries can read and return bytes; host mutations, random draws, nested calls and mob orders return `wrong_phase`. WASM uses a disposable instance with the load registrations, not live guest memory. Trusted native code must not change persistent state outside the host ABI. Replay returns the recorded status and bytes, including budget refusals and late outcomes, without running the service.

An exported service listed in `act_services = ["write"]` may also be called from `mob_ai` `act`, but not from `sense`. Such a call can read through the query API, write or remove its own plugin records, and queue orders for the acting mob. It cannot mutate the world directly, call other services, draw random numbers, or perform external I/O. The records and orders commit only when `act` succeeds. A fault or exhausted budget rolls them back. Replay returns the recorded status and bytes and stages the recorded effects without running the service. Guest globals and heap memory are not part of the transaction.

## Time

Each call to a service gets the service's own tick budget, the full `tick_ms`, separate from the time the service's plugin spends on its own calls in the tick. A service that runs past it faults, as any call that runs past its budget does.

A call also runs on its caller's time. Its cap is the smaller of the service's own budget and what the caller has left less 1 ms, in time and in fuel: the 1 ms is the caller's reserve, to go on with once the call returns. A WebAssembly caller's fuel is what its own call has left. When nothing is left past the reserve, the call doesn't start.

The service is stopped at its cap: a native one when the fuel runs out, a WebAssembly one when the fuel or the time does, which gives it a fresh instance for its next call. A call that's stopped at its cap or ends past it is undone, and the caller gets `budget_exceeded` as a status. When the cap was the service's own budget, because the caller had more left, a service stopped on it or ending more than 2 ms past it gets `service_failed` instead, as a service that runs out of its own budget does: the caller can tell the service's budget running out from its own. A WebAssembly caller doesn't trap, and once a call exhausts the routed budget, every later service call in the same outermost call returns `budget_exceeded` without starting, at any depth.

The caller pays for the call's time up to the cap and never more, so after a call that's stopped or late it still has its reserve. A caller that then carries on past its own budget faults as usual. Nobody is at fault for a call that's stopped at its cap or ends within 2 ms past it (18 ms for a WebAssembly service on Windows). A service that ends later than that is at fault, not its caller, even inside its own budget: a native service that sleeps, for example, isn't stopped on fuel. A call in which the service faults is the service's time, report included, and isn't charged to its caller. The exclusion applies to both elapsed time and CPU time.

A service pays for the services it calls in the same way: their time is its own, so each level of a chain gets less, keeping its own 1 ms. The tick waits for a service until it stops, though, which can be past its cap. Fuel counts loop turns and calls, not time, so a native service stops later the slower its code runs for its fuel, and one that waits, as in a sleep, isn't stopped until it returns. A WebAssembly service is also stopped on time, within about 1 ms past its cap, or about 16 ms on Windows, where the system's timer runs in 15.6 ms steps.

A recording keeps what the clock decided of each call, and a replay decides each call the same way, whatever its own timing. A replayed service runs on the recorded fuel, not on its own clock, and its caller is charged no more of its time than the recording charged.

## Management RPC methods

A plugin can also add methods to the management server's JSON-RPC API, which its clients call with the management secret. Each is named `plugin:<id>/<name>` after the plugin's ID, so it can't take another plugin's name or vanilla's. Registering one needs the `management_rpc` feature and capability. With `require-trusted-plugins=true` the capability isn't granted on request: the operator grants it by trusting the plugin in `trusted-plugins`, or in `plugins/capabilities.toml`:

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` goes on `fn(ctx: GlobalCtx, params: String) -> String`, which may also fail with `String` or `AbiError`. It registers the method as the plugin loads, so a plugin that isn't granted the capability doesn't load. Each call runs the function on the server thread, in the global scope, on the plugin's budget for clients, as a player's command does: the call has the tick budget to itself, apart from the plugin's own calls, and once calls for clients have used their part of a tick, further calls in that tick are skipped. `params` is the request's `params` as JSON text, empty when it has none, and what the function returns is the result, as JSON text, empty for `null`. A failure with `String` answers error -32603 with the text as the error's `data`, cut to at most 1 KiB on a character's edge. A failure with `AbiError` answers the same error with no `data`. Neither counts as a fault.

This clock answers `plugin:clock/tick` with the server's tick:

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

A client sends `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` and gets `{"jsonrpc":"2.0","id":1,"result":1234}`.

A panic, a budget stop, a skipped call or a result that isn't JSON answers -32603 with no `data`, with the details in the log. A panic or a budget stop also writes a crash report and counts as a fault, as in any call, so a method should fail with a `String` on bad `params` rather than panic: a client that keeps sending a request that panics gets the plugin disabled. Plugin methods answer only once the server has started, as vanilla's do. A method goes when its plugin is disabled or unloaded, and a call to it then answers -32601, method not found. A live reload drops the old version's methods and the new version registers its own; when the reload fails, the old version keeps them.

`calcite:plugins` lists each plugin's methods with their descriptions. `rpc.discover` doesn't list them, so its document stays vanilla's. A plugin's method calls have a row of their own, `rpc`, in its timings. A recording keeps the requests with the server's other input, so a replay runs each method again.

## Calls

| Call | Does | Fails with |
| --- | --- | --- |
| `service_export(name, version)` | Exports a service and returns its handle. Global instance, while the plugin loads. | `bad_argument` for a name or version that isn't valid, `conflict` when the plugin already exports that name. `denied` for a live export during recording or replay. `budget_exceeded` at the service or handle limit. |
| `plugin_services(plugin)` | Lists an enabled plugin's services in export order. Reading the list takes no handle and records no version requirement. During a reload it shows the old services until the replacement takes over. One `name version` per line, without build metadata. Empty if the plugin exports no services. `ServiceList` in `calcite.plugins` reads it. Region, global instance and network thread. | `bad_argument` for a malformed ID, `not_found` if the plugin isn't enabled. |
| `service_lookup(plugin, name, version)` | Finds another plugin's service whose version meets a requirement, such as `^1.2`, and returns its handle. Region, global instance and network thread. | `not_found` when the plugin isn't loaded or exports no such service, `bad_argument` for a malformed ID, name or requirement. |
| `service_call(service, function, input)` | Calls a function of a service, by its index, in the caller's scope, and returns its result. The service defines what `input` and the result hold. Region, global instance and network thread. | The statuses below. |
| `rpc_register(name, description)` | Registers a management RPC method, `plugin:<id>/<name>`, and returns its handle. Global instance, while the plugin loads. | `bad_argument` for a name that isn't 1 to 64 of `a-z`, `0-9`, `_`, `-`, `.` and `/`, or starts or ends with `/`, or a description over 256 bytes; `conflict` when the plugin already registered that name; `missing_capability` without `management_rpc`. |

What `service_call` fails with:

| Status | When |
| --- | --- |
| `stale_handle` | The service's plugin was disabled or unloaded since the lookup, or a live reload put in a version of it that doesn't export the service at a version every lookup of it takes. |
| `denied` | The service is the caller's own, its plugin is already running in this chain of calls or runs on another runtime than native or WebAssembly, the chain is 4 calls deep, or a `"mob_ai"` caller may not call this service. |
| `service_failed` | The service panicked, trapped or answered with more than 1 MiB, or its own budget ran out: the caller had more left, and the service was stopped on its budget or ended more than 2 ms past it (18 ms for a WebAssembly service on Windows). Nothing it did stands. Each of these counts a fault against the service, except an answer over 1 MiB, which counts none. |
| `budget_exceeded` | The caller had nothing left past its 1 ms reserve of time or fuel when the call started, an earlier call in the same outermost call exhausted the routed budget, the service was stopped at the cap the caller's time or fuel set or ended past it, a service on its own budget ended up to 2 ms past it, or what the service changed would take the caller's queued changes past their limit. Nothing the service did stands. The service is at fault only when it ended more than 2 ms past its cap (18 ms for a WebAssembly service on Windows). |
| `bad_argument` | `input` is over 1 MiB. |
| The service's own status | The service failed with a negative status, which the caller gets unchanged. Nothing it did stands. |

Reference: [service](api/service.md), [rpc](api/rpc.md).
