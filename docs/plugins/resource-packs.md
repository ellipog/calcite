---
title: Resource packs
description: Publish resource packs from a plugin and give each player the address to download them from.
---

# Resource packs

A plugin can publish resource packs while the server runs. Players download them from the port they play on, so neither the plugin nor the server owner has to run a web server. Check `has_feature(FEATURE_RESOURCE_PACKS)` before relying on it.

This plugin publishes a folder as the server starts and tells a player where to download it:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Put the pack in `plugins/lobby/files/textures/`, with `pack.mcmeta` directly in that folder. The example needs the `commands` and `events` capabilities. Publishing itself needs none.

The [Pack links sample](../../plugins/samples/packlink/packlink.calx) publishes several packs and shows each as a link the player can click.

## Publishing

`kit.publish_pack(ctx, name, source, callback)` wraps `resource_pack_publish`. It works in global and region callbacks. The source is one of these:

| Source | The pack is |
| --- | --- |
| `PackSource.File(path)` | A finished zip under `plugins/<id>/files/`, served as it is |
| `PackSource.Folder(path)` | A folder there, which Calcite zips. Files and folders whose name starts with a dot are left out |
| `PackSource.Zip(bytes)` | A finished zip the plugin has in memory |
| `PackSource.Files(files)` | Files the plugin has in memory, each a path in the pack and its bytes, which Calcite zips |
| `PackSource.Bundle(path)` | A finished zip that comes with the plugin: `PackSource.Bundle(String("lobby.zip"))` is `assets/lobby.zip` in its `.calcite` file. Put it right in `assets/`: what's in a folder there is offered to every player. Needs Calcite 1.2 |

The work is done off the tick, and the [`@io`](async-io.md) callback runs once the pack is up. `r.pack` then has its SHA-1, its size and the path its address ends in. If it failed, `r.ok` is false and `r.error` says why. `r.pack_name` is the pack's name either way.

- The name is the plugin's own: 1 to 64 of `a` to `z`, `0` to `9`, `_`, `-` and `.`. Two plugins can use the same name.
- Publishing a name again replaces its pack once the new one is ready. If the new one fails, the old one stays up.
- A pack can be 250 MiB, or 128 MiB from the plugin's own `assets/`. A plugin can have 128 packs, 1 GiB together.
- A browser saves the pack as `<name>.zip`. Give `file_name` to pick another name.
- A plugin reload and a hot restart keep the packs. After an ordinary start, publish them again.

Calcite serves a copy of its own, so the plugin can change or delete its files afterwards. The copies are in `cache/plugins/packs/`. Each is deleted when its pack is replaced or taken back, or when its plugin unloads, and all of them when the server stops. Removing a plugin leaves none behind.

`kit.packs(ctx)` lists what the plugin has up (`resource_pack_list`). `ctx.resource_pack_withdraw(name)` takes a pack back, and an empty name takes back all of them. A download that has begun finishes. Players who have loaded the pack keep it.

## The address

`ctx.resource_pack_url(connection, name)` gives the address for one player, such as `http://play.example.org:25565/<sha1>.zip`. It has the host and port that player typed to join, since those are known to reach the server. Ask again for each player and don't store it. It works in region, global and net callbacks, and in a [translator's](raw-packets.md#protocol-translation-and-connection-state) `frame` call.

If the server owner has set `plugin-resource-pack-url`, every address starts with that instead.

| Error | Why |
| --- | --- |
| `not_found` | The plugin has no pack by that name, or it isn't up yet |
| `denied` | The address can't be known, because the server is behind Velocity forwarding or the client sent a host that isn't a plain name or IP address. The owner has to set `plugin-resource-pack-url` |

The address holds the pack's SHA-1, so a changed pack gets a new address and a client never takes an old copy for the new one. A request with an HTTP `Range` gets that part of the pack. An address isn't a secret. Anyone who has it can download the pack, so leave out what players mustn't see.

Calcite offers a published pack to nobody. The plugin decides who gets the address and how.

## A pack for every player

If all players should have the pack, the plugin needs no code for it. Put the files in the plugin's `assets/` folder, in a folder for their namespace as in any resource pack, such as `assets/lobby/textures/item/wand.png`. Leave out `pack.mcmeta`. Calcite merges the `assets/` of all plugins into one pack and offers it to each player who joins, who can decline it. Files right in `assets/`, and the ones `description_file` and `translations_file` name for the [directory](packaging.md), aren't part of it.

A server owner can turn this pack off or serve packs from another address: see [Plugin resource packs](../guide/configuration.md#plugin-resource-packs).

Reference: [resource packs](api/resource_pack.md).
