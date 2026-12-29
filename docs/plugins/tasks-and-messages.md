---
title: Tasks and messages
description: Running code later or on a timer, and sending data between a plugin's instances and to other plugins.
---

# Tasks and messages

A task runs a plugin callback after a delay, once or repeating, wherever the thing it follows is when it's due. A message carries bytes from one of a plugin's instances to another, or to another plugin, and arrives in a later phase, never during the call that sent it. What a task or message needs travels with it as bytes.

A handler that fails schedules no tasks and sends no messages: what it scheduled and sent is dropped with the rest of its changes.

## Example

Every five minutes the global instance sends each online player a tip. The message is handled in the region that holds the player when it arrives.

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` schedules a repeating task on the global instance as the plugin loads. Neither tasks nor messages between a plugin's own instances need a capability.

## Tasks

A task follows an owner, a `TaskOn`: `TaskOn.Global`, the global instance, or `TaskOn.Player(p)`, a player. A global task runs in the global phase with a `GlobalCtx`. A player's task runs in the world phase, in the region that holds the player then, with a `RegionCtx`, and goes away when the player leaves. A chunk's, on `TaskOn.Chunk(c)` with a handle from [`chunk_at`](worlds-and-blocks.md#chunks), runs in the same phase in the chunk's region. A run that comes while the chunk isn't fully loaded is skipped, so a task that runs once is lost then. It goes away when the chunk unloads. An entity's, on `TaskOn.Entity(e)`, runs in the same phase in the region that holds the entity, and goes away when the entity is gone or unloads. A player's entity counts as the player.

`delay` and `period` are in ticks. A task scheduled in tick T first runs in tick T + `delay`, and a `delay` of 0 counts as 1, so a task never runs in the tick that scheduled it. With a `period` above 0 it runs again every `period` ticks after that, until it's cancelled or its owner goes away; with 0 it runs once. If a tick has no time left for a task that runs once, the task runs in the next tick instead. One that repeats skips that turn and waits for its next.

The callback is a number the plugin picks, and the host hands it back with the captures: the bytes given when the task was scheduled. `@task` on `fn(ctx: RegionCtx, captures: List<u8>)`, or the same with `GlobalCtx`, picks the number and makes the part's `after(ctx, on, delay, period, captures)`, which schedules it. Use `RegionCtx` for a task on a player, an entity or a chunk and `GlobalCtx` for a global one. `@every(ticks:, delay:)` on `fn(ctx: GlobalCtx)` is a global timer with no captures. Captures can be up to 64 KiB. Put in them what the task needs to find its target again, such as a player's UUID, as the [Homes sample](../../plugins/samples/homes/homes.calx)'s warmup does.

A plugin can have up to 65,536 tasks. A task scheduled in a region is committed at the barrier at the end of the tick. If several regions take the plugin's last free slots in one tick, the lower region IDs win, then the order the tasks were scheduled in; the host logs each task it rejects, and its handle goes stale.

| Call | Does | Fails with |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Schedules a task and returns its handle. `owner` is a `TASK_OWNER_*` and `key` its handle, or 0 for the global instance. `schedule(ctx, on, delay, period, callback, captures)` and `@task`'s `after` wrap it. Region or global instance. | `bad_argument` for an unknown owner, captures over 64 KiB, or a plugin with 65,536 tasks. `bad_handle` for a key that isn't the owner's kind of handle. `stale_handle` for a player who isn't online as of the start of the tick, an entity that isn't there, and a chunk handle that's no longer good. |
| `task_cancel(task)` | Cancels a task, including one that's due this tick and hasn't run yet. `cancel_task(ctx, task)` wraps it. Region or global instance. | `bad_handle` for a handle that isn't a task. `stale_handle` for a task that ran once, was cancelled, lost its owner or is another plugin's. |

Use `task_current` inside a task to get its handle. A one-shot has left the queue by then. For a repeating task, `task_queued` still sees its next run until you cancel it. `task_pending` and `task_cancel_all` see the same tasks as `task_cancel`, including this call's changes and the region's provisional handles. A player can take a task to another region in the same session. Other regions' changes become visible at the barrier. Tasks scheduled after a bulk cancellation survive. `task_cancel_all` isn't limited to the call's player or region: it cancels every task the plugin can see, `@every` timers included. To cancel only some, look at the owner of each row of `task_pending` and cancel those with `task_cancel`. What a service call schedules or cancels only shows once the outermost call has ended. After a hot restart, a single run that was already due can't be seen or cancelled, and still runs.

## Messages

A message goes to a `To`: `To.Global`, the plugin's global instance, or `To.Player(p)`, `To.Entity(e)` or `To.Chunk(c)`, the region that holds the player, entity or chunk when the message arrives. A message to an entity is dropped if the entity is gone or unloaded by then, and one to a chunk if the chunk isn't loaded. When a send succeeds, the message was accepted, not delivered: its target can still go before it arrives.

The receiver tells messages apart by channel, a number. A struct with `@message(channel:, region:, global:)` is sent with its `send(ctx, to, how)`, which encodes it as NBT, and is read back on the channel, by default a number made from the struct's name. `region` and `global` name the functions, `fn(ctx: RegionCtx, m: Self) ! AbiError` and the same with `GlobalCtx`, that handle it where it arrives. A message with no handler where it arrives is dropped. The handler isn't told who sent the message, or which player it went to, so put that in the message.

`Delivery` says what to do with a message to a player who's left by the time it's delivered. By default it's dropped. With `Delivery { offline_keep: true }` it's kept until the player joins again, up to 1,024 kept messages and 8 MiB of them on the server; past that, it's dropped. With `Delivery { load: true }`, a message to a chunk that isn't loaded is kept within the same limits while the server loads the chunk. The chunk takes one of the [`plugin-terrain-tickets`](../guide/configuration.md) all plugins share, so the message waits while they're all taken. The chunk can unload again once the message is delivered.

A message can also arrive in a tick that has no time left for the plugin. It then waits for the next tick and goes ahead of newer ones. Once the plugin has had a message in a tick, the rest of them wait too when less than a tenth of its tick budget is left, so that many small ones don't add up to a fault. Up to 1,024 messages and 8 MiB of them can wait this way on the server; past that, they're dropped and the log says so. Once half of that is taken, a plugin that still had messages waiting gets them until its budget is used up, and going past it is a fault again.

The host routes messages at the barrier at the end of each tick and again as the global and world phases start. Each goes, in a fixed order, to the next phase that runs its target: kept messages first, then the global instance's, then each region's in ascending region ID, each sender's in the order it sent them. A message from the global instance reaches a player's region in the world phase of the same tick. A message from a region to the global instance arrives in the next global phase, which is later in the same tick if it was sent in the packet phase. A message from a region to a player arrives in the packet phase of the next tick. The server runs the world as one region today.

| Call | Does | Fails with |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Sends a payload on a channel to one of the plugin's own instances. `target` is a `MESSAGE_TARGET_*` and `key` its handle, or 0 for the global instance. `flags` is `Delivery`'s: 1 to keep it for an offline player, and 2 to load a chunk. `send(ctx, to, channel, payload, how)` and a `@message` struct's `send` wrap it. Region, global instance or net call. From a net call it goes out only once the call returns successfully. | `bad_argument` for an unknown target, `flags` above 3, or a payload over 1 MiB. `bad_handle` and `stale_handle` as `task_schedule` gives them. `unsupported` for an entity in a net call. |
| `message_send_plugin(plugin, channel, payload)` | Sends a payload on a channel to another plugin's global instance, by its ID. Needs `messaging`, which is granted on request. `send_plugin(ctx, plugin, channel, payload)` wraps it. Region or global instance. | `missing_capability` without `messaging`. `not_found` for a plugin that isn't loaded. `bad_argument` for a payload over 1 MiB. |

The receiving plugin gets the payload on the channel in its global instance, as it gets its own messages. A `@message` struct there with an explicit `channel:` and a `global` handler reads it, so the sender passes that channel and the NBT of a struct with the same fields: `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

When a plugin unloads, its tasks and the messages to and from it are dropped.

In a plugin with a [live instance](live-instance.md#later), tasks and messages see its memory but can't use the `live_*` functions.

Reference: [task](api/task.md), [message](api/message.md).
