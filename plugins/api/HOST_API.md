---
title: Plugin host API
description: What Calcite's plugins can do, from new blocks and worlds to their own mob AI and combat, and the API and SDK they use.
---

# Plugin host API

A Calcite plugin is a native Calx library or a WebAssembly module. Both call the server through one flat ABI, `calcite_v1`, defined in [`plugins/api/v1/calcite_v1.toml`](v1/calcite_v1.toml). The [reference](../../docs/plugins/api/README.md) is generated from that file and lists every function, event, provider, status and layout. These pages explain how to use them.

## What plugins can do

- **Add to the game:** [blocks, items, mobs, fluids and recipes](../../docs/plugins/registries.md) of their own.
- **Make worlds:** [create worlds](../../docs/plugins/worlds-and-blocks.md) while people play, and [generate their terrain](../../docs/plugins/worldgen.md), whole or one step of it.
- **Change how the game plays:** [replace or adjust](../../docs/plugins/providers.md) combat, mob AI, pathfinding, spawning, block behavior, fluids, loot, trades and permissions.
- **React to what happens:** [events](../../docs/plugins/events.md) tell a plugin about it, and many can be changed or cancelled.
- **Show things to only some players:** [holograms, boss bars and fake blocks](../../docs/plugins/virtual-objects.md) that aren't in the world.
- **Talk to players' mods:** with [custom payloads and raw packets](../../docs/plugins/raw-packets.md).
- **Serve web pages:** [on the address players join by](../../docs/plugins/web-pages.md).
- **Reload while people play:** [the new version takes over](../../docs/plugins/reloading.md), and what the plugin saved stays.

[Create Onward](https://calcitemc.com/plugins/create), with Create's machines, trains and contraptions, and [Sunstone](https://calcitemc.com/plugins/sunstone), a live 3D map in the browser, are both plugins.

## The SDK

Plugins written in Calx use the SDK in [`plugins/sdk/`](../sdk/). Most plugins need three of its modules:

| Module | What it is |
| --- | --- |
| `calcite` | Generated from the schema: constants such as `LOG_LEVEL_INFO` and `CAP_FILES`, records such as `PlayerInfo`, a type per handle kind such as `Player`, and a context type per scope whose methods are the functions that scope may call. |
| `calcite.attrs` | The attributes: `@plugin`, `@on`, `@command`, `@every`, `@override` and the rest. They write the plugin's exports and register each part at load. |
| `calcite.kit` | Hand-written helpers the attributes use and plugins call: `Text`, `Event`, `tell`, `reply`, stored records, tasks, messages and async I/O. |

The item modules, such as `calcite.items`, `calcite.item_types`, `calcite.item_models` and `calcite.equipment`, edit and build items: see [Inventories](../../docs/plugins/inventories.md) and [Events](../../docs/plugins/events.md). `calcite.abi` has the raw functions the other modules call.

A plugin lists its parts in one `@plugin` struct. Each attributed function becomes a part named after it in UpperCamelCase, so `count` is `Count`:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

A part the struct leaves out never runs. Unless the plugin names it somewhere else, as it names a task's part to schedule it, the build fails at its attribute:

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[Your first native Calx plugin](../../docs/plugins/first-plugin.md) builds and loads one.

## Contexts and scopes

Every call runs in a context the host made for it, and every function takes that context first. The SDK gives a handler its context as one of six types, and each type only has the methods its scope may call, so a call from the wrong scope doesn't compile.

| Scope | Context | Runs |
| --- | --- | --- |
| region | `RegionCtx` | Events, player commands, messages for a player, and tasks for a player or chunk, in the region that owns them. Views of anything in the region are valid until the handler returns. |
| global | `GlobalCtx` | The load and unload, `@every` timers, messages to the global instance and console commands. |
| worldgen | `WorldgenCtx` | A worldgen provider's calls: chunk stages on chunk worker threads, the spawn position and structure lookup. |
| net | `NetCtx` | A connection's network handling: status pings, logins, configuration, raw packets and custom payloads. |
| live | `LiveCtx` | A [live instance](../../docs/plugins/live-instance.md)'s calls, on the server thread, for native plugins with the `live` capability. What its `live_*` functions change is changed at once, anywhere on the server. |
| storage | `StorageCtx` | A world storage provider's calls, on its own worker. See [World storage](../../docs/plugins/STORAGE.md). |

A context lasts as long as its handler. Handles, such as `Player` or `Task`, can be stored and sent between regions; a handle whose player has left or whose entity is gone gives `stale_handle`.

## Errors

A failed call gives an `AbiError`. Its `code` is a negative status and `name()` is the status's name, such as `not_found`. `last_error` gives the reason in words, for a log line. Any call can fail with these:

| Status | When |
| --- | --- |
| `unsupported` | The host doesn't provide the function or its feature. |
| `missing_capability` | The plugin wasn't granted the capability the function needs. |
| `wrong_phase` | The function only works while the plugin loads, and the load is over. |
| `stale_context` | The context was kept past its handler. |
| `budget_exceeded` | The plugin ran past its tick budget, or logged too much in one call. |

Each guide page lists the statuses its own calls give. Every status is in the [reference](../../docs/plugins/api/README.md#statuses).

## Features and capabilities

A feature is something the host offers, and `has_feature` asks for one, such as `FEATURE_ASYNC_IO`. A capability is something the plugin is allowed, and `has_capability` asks for one. A plugin requests its capabilities in `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

By default a plugin gets the capabilities it requests except `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` and those listed under `deny` in `plugins/capabilities.toml`. All six require an explicit owner grant, even for trusted plugins. For these capabilities `deny` takes precedence over `grant`.

With `require-trusted-plugins=true` in `calcite.properties`, only 9 of the 41 capabilities are granted on request, such as `files`. The other 32, such as `providers`, `console` or `net_http`, also need the operator to grant them in `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

In that mode an ID in `trusted-plugins` gets them without a grant, except the ones that always need one. The [reference](../../docs/plugins/api/README.md#capabilities) lists which are granted on request, and [Capabilities and budgets](../../docs/plugins/capabilities-and-budgets.md) has the rules. Without the strict setting, the server logs at startup which of these capabilities a plugin got without a grant.

## Versions

The ABI is at version 1.193. A plugin built for `calcite_v1` loads on any Calcite with ABI major version 1: the server checks only the major version of `api_version`. The plugin store turns down a WASM plugin that calls a function newer than its `api_version`, so give the version its newest function came in. Minor versions only add functions, events and providers, and the reference gives the version each came in. On an older server a newer function returns `unsupported`, so a plugin checks `has_feature` or `abi_version` before relying on one. IDs are resolved by name at load, never compiled in, so plugins keep working across Minecraft updates.

From Calcite 1.0 on, the plugin API only gets additions, so a plugin made for 1.0 goes on working in every Calcite 1.x. A plugin that pins a Minecraft version in `mc_version`, or protocol numbers in `protocol`, still needs a server with those.

## Status

The pages describe ABI 1.193, and the host has every function and event in it. A plugin can't take over [recipe matching or what each player is sent](../../docs/plugins/providers.md#providers) yet: claiming either one fails with `unsupported`.

## Pages

1. [Your first native Calx plugin](../../docs/plugins/first-plugin.md)
2. [Calling the host](../../docs/plugins/calling-the-host.md)
3. [Events](../../docs/plugins/events.md)
4. [Players](../../docs/plugins/players.md)
5. [Entities](../../docs/plugins/entities.md)
6. [Worlds and blocks](../../docs/plugins/worlds-and-blocks.md)
7. [Inventories](../../docs/plugins/inventories.md)
8. [Virtual objects](../../docs/plugins/virtual-objects.md)
9. [Commands and permissions](../../docs/plugins/commands-and-permissions.md)
10. [Data and config](../../docs/plugins/data-and-config.md)
11. [Tasks and messages](../../docs/plugins/tasks-and-messages.md)
12. [Services](../../docs/plugins/services.md)
13. [Registries](../../docs/plugins/registries.md)
14. [Providers](../../docs/plugins/providers.md)
15. [World generation](../../docs/plugins/worldgen.md)
16. [Raw packets and modded clients](../../docs/plugins/raw-packets.md)
17. [Live instances](../../docs/plugins/live-instance.md)
18. [Async I/O](../../docs/plugins/async-io.md)
19. [Resource packs](../../docs/plugins/resource-packs.md)
20. [Web pages](../../docs/plugins/web-pages.md)
21. [Packaging a native plugin](../../docs/plugins/packaging.md)
22. [Building a WASM plugin](../../docs/plugins/wasm.md)
23. [Reloading](../../docs/plugins/reloading.md)
24. [Capabilities and budgets](../../docs/plugins/capabilities-and-budgets.md)
25. [Testing a plugin](../../docs/plugins/testing.md)
26. [Plugin store API](../../docs/plugins/store-api.md)
27. [Porting a Fabric mod](../../docs/plugins/porting-fabric.md)
28. [Porting a NeoForge or Forge mod](../../docs/plugins/porting-neoforge.md)
