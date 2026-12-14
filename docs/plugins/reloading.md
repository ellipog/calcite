---
title: Reloading
description: Putting a plugin's new version in place on a running server with /calcite plugin reload, what it keeps, and when the server refuses.
---

# Reloading

`/calcite plugin reload <id>` puts the new version of a running plugin, as its file in `plugins/` is now, in place of the version running, with players online. `/calcite plugin reload all` does it for every running plugin, in load order. Server owners (permission level 4) and the console can run it.

## What happens

1. The command answers at once. The new version is made ready off the tick: the host finds the plugin's file by its ID, checks it and decides its capabilities as a start does, and extracts, builds or copies its native library, or compiles its WASM module.
2. At the end of a tick, the old version's `on_unload` runs, then the new version's `on_load`.
3. If that succeeds, the new version takes the old one's place in the load order. Its `@on_reload` function runs with the version it replaced, and players get the new command tree.
4. Operators are told it reloaded, from which version to which, and how long the swap took, or why it didn't.

If the new version fails to get ready, or its `on_load` fails or faults, the old version runs on as it was: its commands, permission nodes, tasks, events, mob claims and config are put back, and what the new version stored or sent is dropped. Its `on_unload` has run by then, and it isn't loaded again, as when a hot restart fails.

## What the new version keeps

| Kept | Not kept |
| --- | --- |
| Saved and session records. A record stored at an older `version` passes through `@migrate` as it's read. | Commands and permission nodes. The new version registers its own in `on_load`. |
| Messages waiting for it. | Scheduled tasks. The new version schedules its own. |
| Its random streams. | Async I/O the old version started, which is cancelled as an unload cancels it. |
| Its place in the load order, and the mob types it claims again in `on_load`. | Events it subscribed to. The new version subscribes in `on_load`. |
| The goals it adds again in `on_load` as the old version added them, with the same priority and controls and in the same order. They keep their places in mobs, running or not, and the new version answers their calls. | Goal edits. The new version makes its own in `on_load`. A goal it no longer adds, or adds another way, is taken out of its mobs at the next tick without a `stop` call. |

The config is read again before the new version's `on_load`, so `Config.get` returns what the file holds now.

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

## When it's refused

The server refuses a reload, and the old version runs on, where:

- inputs are being recorded or replayed, since a recording can't hold a plugin's new code;
- the server is stopping or restarting;
- another reload is being made ready;
- the plugin isn't running, its file is gone, or two files have its ID;
- the new version fails the checks a start makes: its API or protocol version, its trust, or its build;
- the plugin generates terrain, exports services, or registers content or network hooks that clients get when they join;
- the new version is granted other capabilities or is trusted differently, or ships other data or resource packs;
- a plugin that depends on it needs a version the new one isn't, or the new one needs a plugin that isn't running at the version it asks for;
- its config file can't be read.

Each refusal that needs a restart says to use `/restart`.

Most refusals come before anything of the old version is touched. Content or network hooks the new version registers, and services it exports, show only once its `on_load` has run, so the old version's `on_unload` has run by then, as when its `on_load` fails.

## Native libraries

A native library can't be unloaded, so each native reload maps a copy of its own, in `cache/plugins/reload/<run>/`. The copy is written beside its name and renamed into place, so a crash leaves no half-written library to map. Old versions stay in memory until the server stops, which is why a native plugin can be reloaded at most 32 times in one run. The next start removes the copies of earlier runs. The host doesn't stop threads a native plugin starts itself: end them in `on_unload`, or they keep running the old version's code.

At start, a loose native library (`plugins/<id>.so`, `.dylib` or `.dll`) is mapped from the plugins folder. Windows doesn't let a mapped file be replaced or removed, so rename it first, to a name that doesn't end in the library's extension, such as `<id>.dll.old`, then put the new version in its place. Bundles and source plugins are mapped from the cache and can be replaced as they are.
