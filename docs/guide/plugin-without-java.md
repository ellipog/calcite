---
title: How to make a Minecraft plugin without Java
description: Four ways to add to a Minecraft server without writing Java, with data packs, Skript, Kotlin or Calcite, and a first plugin with a command and a join message.
---

# How to make a Minecraft plugin without Java

| Way | Works on | You write |
| --- | --- | --- |
| [Data pack](#data-packs) | Every Java Edition server | Minecraft commands and JSON |
| [Skript](#skript) | Paper | Sentences in English |
| [Calcite plugin](#a-plugin-for-calcite) | Calcite | Calx, or another language that makes WebAssembly |
| Kotlin | Paper | Kotlin, with the same API as Java plugins |

If Minecraft's own commands can do it, use a data pack. It works on every server and needs no other program.

## A plugin for Calcite

This plugin changes the message when someone joins, and adds a command that rolls a die. The server builds it for you when it starts. It was tried on Calcite 1.0.0 on Linux.

### Get ready

1. [Install Calcite](start.md) and start it once.
2. [Install Calx](https://calxlang.com/guide/install/), the language Calcite is written in, on the same machine. Open a new terminal afterwards.
3. In the server's folder, get the files plugins are built with. Put your Calcite version in place of `1.0.0`, in both places:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Set these two in `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Write it

Make a folder `plugins/greeter` with these three files.

`plugin.toml` says what the plugin is and what it may do:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` says what it's built with:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` is the plugin:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Run it

Type `restart` in the console. The log says:

```text
Loaded plugin greeter 0.1.0 (native)
```

Type `roll` in the console, or `/roll` in the game:

```text
You rolled 3
```

### Change it

Change `You rolled {n}` to something else and save the file. Then type:

```text
plugin reload greeter
```

The new version is in place about a second later, and players stay online. If it doesn't build, the old one keeps running and the log says what's wrong.

### Go on from here

- [What a plugin can do](../../plugins/api/HOST_API.md), with a guide for each part: [commands](../plugins/commands-and-permissions.md), [events](../plugins/events.md), [saved data](../plugins/data-and-config.md), [menus](../plugins/inventories.md).
- [Sample plugins](../../plugins/samples/README.md): homes, teleport requests, a chat filter and supply drops.
- [Package it](../plugins/packaging.md) for other servers and the [plugin store](https://calcitemc.com/plugins).

### Other languages

A Calcite plugin can also be a [WebAssembly module](../plugins/wasm.md), and any language that can make one and call C functions will do. [Ridgeline](https://github.com/nyxiereal/Ridgeline) is written in C. The functions are in `plugins/sdk/include/calcite_v1.h`.

## Data packs

A data pack is a folder of text files in the world's `datapacks` folder. It can add recipes, loot, advancements and functions, which are lists of commands that run when something happens. The Minecraft Wiki has [a guide](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Data packs work on Calcite as well.

## Skript

[Skript](https://modrinth.com/plugin/skript) is a plugin for Paper that runs scripts written as sentences, such as `send "Hello" to player`. Put scripts in `plugins/Skript/scripts` and type `skript reload all`. On 27 December 2026, its newest version was for Minecraft 26.3.
