---
title: Capabilities and budgets
description: The capabilities a plugin asks for, the time and memory each of its calls gets, and what happens when a call faults.
---

# Capabilities and budgets

A plugin asks for capabilities in its `plugin.toml`. Each call into the plugin runs on a time budget and within a memory cap. A call that panics or runs past its budget faults, and a plugin that faults too often is disabled until the server restarts.

## Capabilities

A capability is something the plugin is allowed, such as `files` or `net_http`. The plugin lists the ones it needs in `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

By default (`require-trusted-plugins=false`), Calcite grants the known capabilities in `plugin.toml` except [`ore_settings`](data-and-config.md#server-ore-settings), `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` and those listed under `deny` in `plugins/capabilities.toml`. All six require an explicit owner grant, even for trusted plugins. For these capabilities `deny` takes precedence over `grant`. When a plugin is automatically granted elevated capabilities (outside the 9 basic ones and not already granted by the operator), Calcite logs them at startup.

Set `require-trusted-plugins=true` in `calcite.properties` for strict mode. In strict mode, 9 of the 41 capabilities are granted on request, and the other 32 require the operator to grant them in `plugins/capabilities.toml`, where `deny` revokes a capability.

```toml
[plugins.notes]
grant = ["net_http"]
deny = ["files"]
```

In strict mode, a plugin whose ID is in `trusted-plugins` is granted every capability it asks for except `session_op`, `action_audit`, `udp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player`, and `protect_mining`, which still require explicit grants. Capability grants are not a sandbox for native code. The [reference](api/README.md#capabilities) lists which capabilities are granted on request. With `require-trusted-plugins=true`, a permissions provider's yes to one of Minecraft's commands only counts if the plugin also has `session_op`, and its no always does.

A plugin that asks for a capability it isn't granted still loads. The console names what it wasn't granted, `has_capability` returns false for it, and each function that needs it returns `missing_capability`. A [reload](reloading.md) whose new version would be granted other capabilities is refused, so the change needs a restart. When a valid policy withdraws recovery permissions, the plugin loses them on its next reload, even if loading the replacement fails.

For [read-only inventory snapshots](inventories.md#inventory-recovery), request `recovery_read` in `plugin.toml`. The owner can grant it to the plugin named `records` in `plugins/capabilities.toml`.

```toml
[plugins.records]
grant = ["recovery_read"]
```

If a fault disables a plugin, its `reserved_loot` rules stay in force. A plugin that is missing, fails to load or lacks the grant leaves its containers unprotected.

### Keeping an empty server ticking

Request `pause_hold` and ask the owner to grant it in `plugins/capabilities.toml`. To keep a job running when everyone leaves, call `server_pause_hold(PAUSE_HOLD_UNTIL_RELEASED)` in `on_load`, a global command or a global task. Call `server_pause_hold(PAUSE_HOLD_RELEASE)` when the job finishes. Repeating a request takes no extra hold. If the server has already paused, world ticks resume on the next tick. The usual `pause-when-empty-seconds` countdown starts again when the last hold ends and nobody is playing.

Instead of `PAUSE_HOLD_UNTIL_RELEASED` you can pass a number of server ticks. The hold then ends by itself. A plugin has only one hold, so each call replaces what is left of the last one. The server logs when a hold starts and ends. All of this needs API 1.123.

A world with nobody in it still follows the game's own rule. After 300 ticks its entities and block entities stand still and it gets no `level_tick`. If your job needs them, keep a chunk of that world loaded with `/forceload`.

`server_paused()` reports the last empty-server pause decision. Reading this flag leaves the countdown alone. A hold takes effect at the next decision. This flag is independent of `/tick freeze`.

```toml
[plugins.nightwatch]
grant = ["pause_hold"]
```

A disabled plugin loses its hold. After a successful reload or a restart the plugin must ask again. A failed reload leaves the old version in place. Restart to change grants. A hold does not override `/tick freeze` or prevent shutdown. A held server doesn't go into [deep sleep](../hosting.md#deep-sleep).

## Budgets

| Call | Budget |
|---|---|
| Most calls in a tick: events, commands, tasks | The tick budget, 10 ms by default, shared by the plugin's calls in the tick. Each call gets what the tick has left of it. |
| The same calls of a plugin with [`hold_tick`](#plugins-that-may-be-slow), and those for what a client sent | 5 s, or a fifth of `crash-hang-seconds` or `max-tick-time` where that's less |
| A call for what a client sent, such as a `"player_move"` handler, or a management client's call of a plugin's [RPC method](services.md#management-rpc-methods) | The tick budget for each call, with each client's calls held to a share of one more tick budget ([floods](events.md#floods)) |
| A world generation stage | The worldgen budget, 500 ms by default, for each chunk stage |
| A storage plugin's call for the world it keeps | The worldgen budget for each call, and at least 10 s in real time ([what a budget measures](#what-a-budget-measures)) |
| A raw network hook's call for a packet the server sends | The tick budget, shared by the plugin's calls for packets the server sends in the tick, apart from its other calls ([raw packets](raw-packets.md#budget)) |
| Another plugin's call of one of its [services](services.md#time), or its handler of [another plugin's event](events.md#a-plugins-own-events) | The tick budget for each call, apart from its own calls in the tick, and no more than its caller has left less 1 ms |
| A `"mob_ai"` [layer](providers.md#wraps) that the layer before it hands a call on to | What the plugin's tick budget has left, as for its other calls in the tick, and no more than its caller has left less 1 ms. Its time isn't charged to its caller. |
| Every call of a plugin with a [live instance](live-instance.md#limits), but for the calls in the two rows above, worldgen, raw packet frames, `on_load` and `on_unload` | 5 s for each call, or a fifth of `crash-hang-seconds` or `max-tick-time` where that's less, apart from the tick budget. Twice that for the instance's `start`. |
| `on_load`, `on_unload`, `on_reload`, and the `"server_started"` and `"server_stopping"` handlers | 5 s |

Once a plugin's calls in a tick have spent its tick budget, its later calls in that tick are skipped, with no fault. Messages, tasks that run once and the results of [async operations](async-io.md) aren't lost: they [wait for the next tick](tasks-and-messages.md#messages).

The server's tick deadline is separate from a plugin's budget. A command given to the console or over RCON isn't held to it, and runs even in a late tick. If it stops a call before the plugin runs out of budget, the host discards the call's pending effects. A message or a task that runs once then [gets one more try](tasks-and-messages.md#messages) in the next tick. The stop does not count as a fault or disable the plugin, and replay stops the call at the recorded point. The log names the plugin and the handler, at most once a minute for each. A plugin that needs longer can ask for `hold_tick`. On a server that can't keep up, plugins still have the first tenth of each tick, 5 ms at 20 ticks a second. A handler of an event it can cancel isn't held to the deadline and is asked in a late tick too, but an `Observe` handler isn't. The plugin's own budget still counts: once it's spent, its handlers are skipped, and what they could have cancelled happens, unless a player's packet caused it.

The operator sets the defaults with `plugin-tick-budget-ms` (1 to 1000), `plugin-call-wait-ms` (50 to 10000) and `plugin-worldgen-budget-ms` (1 to 60000) in `calcite.properties`, and a plugin's own in `plugins/capabilities.toml`, where `tick-budget-ms` goes up to 60000, `wait-ms` goes from 50 to 10000 and `worldgen-budget-ms` up to 600000:

```toml
[plugins.notes]
tick-budget-ms = 20
wait-ms = 250
worldgen-budget-ms = 1000
heap-mb = 512
```

For a protocol translator, `frame-budget-ms` sets a separate limit for each incoming or outgoing frame and the close notice (1 to 60000 ms). A fresh install allows 20 ms per translator frame and 10 ms for ordinary tick work. If `frame-budget-ms` is absent, an explicit `tick-budget-ms` for this plugin still applies, followed by a non-default server tick limit. Incoming frames still count against the sending client's share. A translator fault still disconnects the client.

### Plugins that may be slow

Code written for Paper holds the server up while it works, and nothing stops it. A plugin converted from Java therefore asks for `hold_tick`. The server then waits up to 5 seconds for its calls in a tick instead of stopping one at 10 ms, and its tick deadline doesn't stop them either. A `tick-budget-ms` you give the plugin by name counts in place of the 5 seconds. Every other plugin keeps the budget it had.

When such a plugin holds the server up for 50 ms or more in a tick, the log says for how long and in which handler, at most once in 10 seconds. A call that never ends is stopped after the 5 seconds, which is well before `crash-hang-seconds` restarts the server. Once these plugins have held a tick up for a second in all, their later calls in it are skipped, as after a spent budget.

With `require-trusted-plugins=true`, `hold_tick` needs your grant or a trusted plugin. Without it the plugin still loads, on the usual 10 ms, and the console warns that it may stop working.

### What a budget measures

A budget counts the CPU time the plugin's thread spends on the call, the host functions it calls included. Time the thread spends waiting to run, as when the machine is overloaded or swapping, doesn't count. A call that takes more than four times its budget in real time, and at least its wait allowance, is over budget whatever its CPU time. So one that sleeps or waits on a lock or I/O can hold the tick up for up to its wait allowance, and no longer. The wait allowance is one second by default: the server sets it with `plugin-call-wait-ms` (50 to 10000 ms) and `wait-ms` under `[plugins.<id>]` in `plugins/capabilities.toml` sets it for one plugin. The wait allowance can be longer than `crash-hang-seconds` or `max-tick-time`; the hang restart still stops the server first. A plugin that may hold the tick up, and a live instance, keep their longer allowance of one and a half times the budget. On Linux and Windows, that real time leaves out how long the machine held the thread back, as when every processor is busy or a container's CPU limit is used up. On Windows it counts if the thread also slept or waited on something at about that time, and on macOS it always counts, as they don't say how long it was. A translator frame has at least 1 second of real time, since each one over budget disconnects a player. Time spent in the [data folder](data-and-config.md#the-data-folder)'s calls counts toward neither.

A storage plugin's call for the world it keeps has at least 10 seconds of real time, since it waits for the disk. For `plugin-fault-window-seconds` after a fault of the plugin that's four times the budget again, so one that hangs each time doesn't hold up `save-all flush` for long.

### How a call is stopped

- **Native.** Code built with `--plugin` counts fuel at loop back-edges and function entries, 1,000,000 for each millisecond of budget, and a call that runs out stops where it is. A call that runs past its budget without running out, such as one that spends its time in the host or sleeping, stops at the next host function it calls, or runs to its end if it calls none, and is a fault either way.
- **WebAssembly.** Fuel counts instructions, 2,000,000 for each millisecond of budget, so a runaway loop stops at the same instruction on every machine. The engine also checks the time each millisecond and stops a call about 1 ms after it passes its whole budget or its real-time limit (16 ms on Windows). A call that ends over what its tick had left faults as it returns.

## Memory

`plugin-heap-mb` in `calcite.properties` (256 MiB by default, 1 to 1024) or a plugin's own `heap-mb` caps its memory. While `plugin-heap-mb` is 256, a plugin with [`hold_tick`](#plugins-that-may-be-slow) and no `heap-mb` of its own has 512.

- **Native.** Each call runs in a heap of the plugin's own that holds up to the cap and is reset when the call returns. A call that fills it panics, which is a fault. What a plugin keeps between calls lives in the host, such as its [data and config](data-and-config.md), and in the registration handles it sets in `on_load`. A plugin with the `live` capability has a [live instance](live-instance.md) too, whose memory isn't reset.
- **WebAssembly.** The cap is on each instance's linear memory, which lasts between calls and never shrinks. The plugin's calls share one instance, and a terrain plugin has up to 16 more for its worldgen stages. The module can't grow its memory past the cap: a Calx plugin panics, which is a fault.

A native plugin written in another language, such as C or Rust, has none of these limits. Its calls run in the server's own memory: no fuel is counted, no cap holds, and what a call allocates isn't freed when it returns or fails. A call over its budget still stops at the next host function it calls, but leaves what it had opened or locked as it was. One that calls none runs to its end, so a loop that never ends holds the server up until `crash-hang-seconds` restarts it. Install such a plugin only if you trust its author, or build it for WebAssembly, where the limits hold in every language.

## Faults

A call faults when:

- it panics, or a WebAssembly call traps,
- it runs out of fuel or past its budget,
- its `on_call` returns a negative status, except a service's or a handler's for another plugin's event, whose status goes back to its caller.

All but a negative status write `crash-reports/plugin-<time>-<id>.txt`, laid out as vanilla's crash reports are.

A fault costs a plugin that one call, and its next call runs as usual. After a panic, a trap or a call stopped over its budget, a WebAssembly plugin gets a new instance for it:

- What the host keeps stays: the plugin's records, tasks, handlers, commands, claims, services and handles, and whatever it's waiting for, such as a file.
- What the module kept in its own memory between calls is gone. A Calx plugin keeps something there only if it uses `Global` from `std.memory`, which is then empty. In a C or Rust plugin every static goes back to its first value, and `on_load` doesn't run again to set it. Keep what has to last in a [record](data-and-config.md), and have the code that needs a cached value read it again when it isn't there. `on_unload` runs in the new instance too, so one that saves statics has to check first that they were loaded, or it writes their first values over the record.

A plugin that asks for [`hold_tick`](#plugins-that-may-be-slow) is started again from the beginning instead. One converted from Java has everything it knows in that memory, so in a new instance it would do nothing and report no fault. It isn't called for the rest of the tick. Then it's [reloaded](reloading.md) from the code it's running, with its `on_load` but without `on_unload`, so what it hadn't saved is lost. The fault counts toward the limit as any other, and a plugin that can't be started again is disabled. While the server records its inputs this doesn't happen, nor for a plugin with `reloadable = false`, one that generates terrain or one that adds files to its data pack. Their later calls fault until you restart the server or the fault limit disables them.

A plugin that [stores worlds](STORAGE.md) does so in an instance apart from its other calls. A fault in a storage call closes that instance, native or WebAssembly, and the server opens a new one.

A [live instance](live-instance.md#faults) that's stopped loses its memory and starts again.

When a protocol translator faults on a frame, the line in the log and the report also say what it was working on: the packet, the player and the size of the packet's body, such as `in play/minecraft:container_set_content to Steve, 214312 bytes`. A packet from an older client is given by its number in that client's protocol.

After `plugin-fault-limit` faults (5 by default) within `plugin-fault-window-seconds` (60 by default), the plugin is disabled: it's called no more, its heap is freed, and the terminal, the log and the operators in chat are told. It stays disabled until the server restarts, since `/plugin reload` takes only a running plugin. A plugin with world generation in flight is disabled once that settles. If the permissions provider is disabled, only level 4 operators keep otherwise open plugin permissions until the server restarts or another plugin takes over. Set `plugin-permission-fallback=true` to use each permission’s default. Players may then gain permissions they were denied. The same rule applies if `permissions` in `plugins/overrides.toml` names a valid plugin ID but no plugin claims permissions. If this happens at startup, Calcite logs a warning. Restart the server after correcting the pin. Calcite checks the pin at startup and when a reloaded plugin takes, keeps or gives up that role.

A protocol translator that gives each connection a heap of its own (`TRANSLATE_FLAG_CONNECTION_HEAP`) can panic or return an error in a call for one client. That client is disconnected, and the fault doesn't count towards the limit, so the other players on an older version stay on. In each window, only the first 5 such faults get a line in the log and a crash report. One line then says how many more there were. A call that runs past its budget does count, since it holds the server up for everyone.

Set `plugin-fault-limit=0` to never disable a plugin for its faults, for example a translator that every player on an older version depends on. For one plugin, set `fault-limit` (0 to 1000) under `[plugins.<id>]` in `plugins/capabilities.toml`. It takes the place of the server's limit for that plugin.

With a limit of 0, a call that faults is still stopped, and a client whose frame a translator faulted on is still disconnected. In each window, only the first 5 faults get a line in the log and a crash report. One line then says how many more there were.

## Quarantine

Isolation can't contain everything a trusted native plugin does: a crash in its `unsafe` code, such as a segmentation fault, ends the server. Each call runs under the context `plugin:<id>:<handler>`, so the crash report names the plugin, and the server [quarantines](../hosting.md#the-crash-report-and-the-quarantine) it. It doesn't load at the next start until an operator takes its entry off with `quarantine release`, by the number `quarantine list` gives it.
