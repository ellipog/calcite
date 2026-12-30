---
title: Reloading
description: Putting a plugin's new version in place on a running server with /plugin reload, what it keeps, and when the server refuses.
---

# Reloading

`/plugin reload <id>` puts the new version of a running plugin, as its file in `plugins/` is now, in place of the version running, with players online. `/plugin reload <id> --cascade` reloads the plugins that depend on it after it, as [services](#services) describes. `/plugin reload all` does it for every running plugin, in load order. Server owners (permission level 4) and the console can run it.

It also starts a plugin again that was [disabled for its faults](capabilities-and-budgets.md#faults), from its file as it is now. That one is as fresh as after a restart: its faults count from zero, and its commands, permission nodes, tasks, boss bars and open menus of before are gone. Its saved records stay. Handles to its services from before are `stale_handle`, so a plugin that calls them has to look them up again. The console's `/plugin reload` doesn't fire `command_preprocess` for the plugin it names, so one that's broken doesn't count it as another fault.

## What happens

1. The command answers at once. The new version is made ready off the tick: the host finds the plugin's file by its ID, checks it and decides its capabilities as a start does, and extracts, builds or copies its native library, or compiles its WASM module.
2. At the end of a tick, the old version's [live instance](live-instance.md#the-life-of-an-instance), if it has one, gets `save` and `stop`. Then its `on_unload` runs, and the new version's `on_load`. For a plugin with `follows = "paper"` and `whole_world`, `on_unload` comes before all that, with the server's worlds and players lent to it. What it does there is done before the new version loads.
3. If that succeeds, the new version takes the old one's place in the load order. Its `@on_reload` function runs with the version it replaced, and players get the new command tree.
4. Operators are told it reloaded, from which version to which, and how long the swap took, or why it didn't.

If the new version fails to get ready, or its `on_load` fails or faults, the old version runs on as it was: its commands, permission nodes, tasks, events, mob claims and config are put back, and what the new version stored, sent or drew is dropped. Its `on_unload` has run by then, and it isn't loaded again, as when a hot restart fails. Its live instance gets `start` again.

## What the new version keeps

| Kept | Not kept |
| --- | --- |
| Saved and session records. A record stored at an older `version` passes through `@migrate` as it's read. | Commands and permission nodes. The new version registers its own in `on_load`. |
| Messages waiting for it. | Scheduled tasks. The new version schedules its own. |
| Its random streams. | Async I/O the old version started, which is cancelled as an unload cancels it. |
| Its place in the load order, and the mob types it claims again in `on_load`. | Events it subscribed to. The new version subscribes in `on_load`. |
| The goals it adds again in `on_load` as the old version added them, with the same priority and controls and in the same order. They keep their places in mobs, running or not, and the new version answers their calls. | Goal and path edits. The new version makes its own in `on_load`. A goal it no longer adds, or adds another way, is taken out of its mobs at the next tick without a `stop` call, and a malus or path type it no longer sets goes back to vanilla's at the next tick. |
| Other plugins' handles to the services it exports again, at a version they asked for. | Its own lookups of other plugins' services. The new version looks them up again. |
| | The memory of its [live instance](live-instance.md#the-life-of-an-instance), which is told to save first. |
| | Its virtual objects. They're removed from every player once the new version has loaded. |

The config is read again before the new version's `on_load`, so `Config.get` returns what the file holds now. The defaults the new version writes to it are saved once it takes over, so a version refused after its `on_load` leaves the file as it was.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

The function's struct, named after it in `CamelCase` (`Reloaded` here), goes in the `@plugin` struct with the plugin's other parts.

## Services

A plugin that exports [services](services.md) reloads with its callers running. The host keeps the version requirement each plugin looked a service up with. A plugin that looks one service up with more than 16 different requirements takes only the exact version it found. A service the new version exports again under the same name, at a version that meets every caller's requirement, keeps its handle: callers go on calling it with the handle they have, and their calls reach the old version up to the swap and the new one from the tick after.

A new version that doesn't export a service again, or exports it at a version a caller's requirement doesn't take, breaks that caller: its handle would go stale, and its calls would get `stale_handle`. The reload is refused, and the refusal names the caller and the service, unless the caller is reloaded after it in the same reload, so its new version looks the service up again in `on_load`. A caller whose new version will be refused for a reason of its own, such as changed capabilities, doesn't count.

`--cascade` reloads, after the plugin, each running plugin that depends on it in `[dependencies]` or looked up one of its services, then the plugins that depend on those, all of them in load order. Each is put in place in turn, as a reload of its own. A dependent reloaded this way is checked against its new version's `[dependencies]`, so a plugin and the plugins that need it can move to a new major version together. A dependent whose new version fails to load runs on as it was, and its calls to a service the new version broke get `stale_handle`. `/plugin reload all` reloads every plugin anyway, so a caller later in the load order doesn't stop it.

If a caller's reload fails after looking up a service, the host restores the caller's old version requirements. Those requirements still apply to later reloads of the provider.

## When it's refused

The server refuses a reload, and the old version runs on, where:

- inputs are being recorded or replayed, since a recording can't hold a plugin's new code;
- the server is stopping or restarting;
- another reload is being made ready;
- the plugin is neither running nor disabled for its faults, its file is gone, or two files have its ID;
- the running or the new version sets `reloadable = false` in `plugin.toml`;
- the plugin is the local identity provider in use, or is translating a live connection;
- crashes have put the plugin in quarantine, or a native plugin has been reloaded 32 times in this run;
- the new version fails the checks a start makes: its API or protocol version, its trust, or its build;
- the plugin generates terrain, changes network hooks or makes a registry change the operator's policy disallows.
- the new version is granted other capabilities or is trusted differently, names another data folder, or its bundle ships another data pack;
- a plugin that depends on it needs a version the new one isn't, and isn't reloaded after it with a new version that takes it, or the new one needs a plugin that isn't running at the version it asks for;
- the new version breaks a plugin that calls one of its services, and that plugin isn't reloaded after it;
- the new version drops a field of an event the plugin defines, or changes a field's type or whether it's mutable;
- its config file can't be read.

Each refusal that needs a restart says to use `/restart`, and each that `--cascade` would let through says so.

With `reconfigure`, `/plugin reload` lets a plugin add, change or remove its own [recipes](registries.md#recipes). If only recipes change, players stay in play without going through client configuration.

The old version runs `on_unload` before the replacement runs `on_load`. If the replacement's registrations or service exports are incompatible, or the workers cannot switch to the new registries, the old version resumes with its registrations and services.

The default `plugin-reload-registry-policy=refuse` requires `/restart` for changes to synced registries. Set `reconfigure` to allow additions and [compatible item edits](registries.md#items-on-vanilla-clients) without disconnecting players. Existing IDs, block-state ranges and handles stay the same. A plugin can also replace, retire or restore its own items with a vanilla base. Other changes to existing entries, apart from the plugin's own recipes, and changes to network hooks still require `/restart`. Reloads are refused while recording or replaying.

## Native libraries

A native library can't be unloaded, so each native reload maps a copy of its own, in `cache/plugins/reload/<run>/`. The copy is written beside its name and renamed into place, so a crash leaves no half-written library to map. Each copy is mapped at the end of a tick, as it's put in place, so the library's constructors run there and never off the tick. Old versions stay in memory until the server stops, which is why a native plugin can be reloaded at most 32 times in one run; a version refused once its copy is mapped counts too. A start removes the copies of servers that have stopped, and keeps those of a server still running that shares the cache folder. The host doesn't stop threads a native plugin starts itself: end them in `on_unload`, or they keep running the old version's code.

At start, a loose native library (`plugins/<id>.so`, `.dylib` or `.dll`) is mapped from the plugins folder. Windows doesn't let a mapped file be replaced or removed, so rename it first, to a name that doesn't end in the library's extension, such as `<id>.dll.old`, then put the new version in its place. Bundles and source plugins are mapped from the cache and can be replaced as they are.

## Hot restarts

During a pre-warmed `/restart`, the new process prepares native builds, compiles WASM modules and warms the data pack cache. It does not execute plugin code until the old process has saved the world and handed it over. The new process runs `on_load` with the restored session data and loads packs only from plugins that started successfully.

- Saved data stays on disk. Session data, scheduled tasks, queued messages and gameplay random streams carry over for plugins that load and, for player-owned state, players whose connections are handed over. Plugin memory does not carry over.
- In-flight async operations do not carry over. The new process starts its own operations and runs carried tasks only once the old process releases it.
- If only commands change, clients can stay in play and receive the new command tree. Other contract changes can require reconfiguration or a transfer. If the new process fails during probation, the old process resumes with its plugins.
