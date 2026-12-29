---
title: Web pages
description: Put web pages from a program on the server's machine at the address players join by.
---

# Web pages

A plugin can have web pages at the address players join by, such as `http://play.example.org:25565/`, so the server owner doesn't have to open another port. Calcite passes each request on to a program on the same machine and sends its answer back. The program can be one the plugin starts, or one the owner already runs.

A plugin's own calls are too short to answer requests, so the pages always come from a program of their own. Check `has_feature(FEATURE_WEB)` before relying on them, since a server owner can turn them off.

This plugin puts a program's pages under `/stats/` and tells a player where they are:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

The example needs the `commands` and `web` capabilities. With `require-trusted-plugins=true`, `web` needs the plugin in `trusted-plugins` or a grant, because it lets anyone who can reach the server reach a program that only this machine could reach before.

The [Web link sample](../../plugins/samples/README.md#web-link) takes the path and the address from its config, and shows the link so that a player can click it.

## Routes

`ctx.web_route(path, address)` sends requests under `path` to `address` from then on. It works in global callbacks, `part_load` among them.

- **The path** starts and ends with `/`, such as `/` or `/stats/`. If more than one route fits a request, the longest path wins. The program gets the whole path, `/stats/` included.
- **The address** is `127.0.0.1:<port>` or `[::1]:<port>`. Nothing off this machine is accepted, nor a name such as `localhost`.
- **Nothing outside the route gets in.** A request gets a 400, and never reaches the program, if a part of its path is `.` or `..`. It counts as that with `\` for `/`, written as `%2e`, `%2f`, `%5c` or `%3b`, and with something after a `;`. What's escaped twice, such as `%252e`, goes on as it is, because read once it's only a name with a `%` in it. So don't decode a path more than once.
- **Another plugin can have a path under yours.** If you have `/` or `/map/`, another plugin can still take `/map/admin/`, and the requests under that go to its program. Only the very same path is refused, with `conflict`.
- **Setting the same path again** changes its address. An empty address gives the path up.
- **A route ends** when its plugin is disabled or unloads. A reload's new version sets its own, so set it in `part_load`. Pages that are open stay open if the path and address are the same.

| Error | Why |
| --- | --- |
| `bad_argument` | The path or the address can't be one |
| `conflict` | Another plugin has the path |
| `budget_exceeded` | The plugin already has 32 routes |

If nothing answers at the address, Calcite tries again for 2 seconds. After that, visitors get a 503 and a line that says the page isn't up yet. A browser that opens a page gets a small page instead, which says the same and tries again by itself. So a plugin can set the route before its program is ready, and nobody notices a quick restart. Only requests that change nothing are sent again: `GET`, `HEAD` and `OPTIONS` without a body.

A program that takes a request and closes the connection without an answer is there, so only that visitor waits. Calcite sends the request up to 3 more times within about 1.5 seconds. After that the visitor gets a 502, or the same as above if the program hasn't answered anyone since it was last gone.

The same goes for a visitor who comes when there are as many connections as there can be. An `EventSource` in a page gives up for good when it gets a 503, so have the page open a new one after a few seconds.

If a program answers with a status outside 100 to 599, visitors get a 502 instead.

[Resource packs](resource-packs.md) are on the same port and come first. They're asked for by their SHA-1, so they don't get in the way.

## What the program gets

The program speaks ordinary HTTP/1.1. Several requests can come on one connection, and bodies, event streams and WebSockets all work. None of this happens on the server's tick, and a slow program doesn't slow the game down.

Calcite keeps connections to the program open and shares them between visitors, so the program must not tie anything to a connection, such as who is signed in. Let it keep connections open too. Each new connection takes one of the machine's outgoing ports for a while, and the game needs those as well, so Calcite makes at most 100 a second, after a first 64. Requests past that wait their turn. A program that closes the connection after each answer can't give more than about 100 a second.

Calcite takes out what a client says about where it comes from, and adds its own headers:

| Header | Holds |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | The address the visitor connected from |
| `X-Forwarded-Host` | The host and port in the visitor's address bar |
| `X-Forwarded-Proto` | `http`, or `https` if `plugin-web-url` is an `https://` address and the visitor used its host |
| `Forwarded` | The same, as RFC 7239 writes it |

Every request that comes through Calcite has them, and a visitor can't fake them or leave them out. A request without them comes from this machine, such as one the plugin sends itself. That's how a program can keep some paths for its plugin alone. Use a secret as well, since other programs on the machine can send requests too.

All other headers go through as the visitor sent them. Never trust one that some proxies use for a visitor's address, such as `True-Client-IP`, `CF-Connecting-IP` or `X-Client-IP`, because anyone can write what they like in it. Check which header your framework reads.

Calcite refuses a request that could be read in more than one way, such as one with two lengths. It doesn't pass on `Trailer` fields, `Expect` or any `Upgrade` but a WebSocket's. A request with a body comes with `Connection: close`, so that no part of the body can pass for a request.

## The address

`ctx.web_url(connection, path)` gives the address of a page for one player. It has the host that player typed to join, since that's known to reach the server. Ask again for each player and don't store it. The path can end in a query and a fragment, such as `/stats/me?tab=kills#top`. It works in region, global and net callbacks.

If the server owner has set `plugin-web-url`, every address starts with that instead.

| Error | Why |
| --- | --- |
| `bad_argument` | The path can't be a page path: it doesn't start with `/`, starts with `//`, has a `.` or `..` part in its path (even escaped), is over 2048 bytes, or has a control or non-ASCII character or a forbidden character such as a space or a backslash |
| `not_found` | The path isn't under any of the plugin's routes |
| `denied` | The address can't be known: the server is behind Velocity forwarding, the client sent a host that isn't a plain name or IP address, or `plugin-web-bind` is an address only this machine reaches. The owner has to set `plugin-web-url` |

Pages on the game's port come over plain HTTP. Anyone on the way can read them, cookies included. Put a secret for one player after the `#`, which browsers don't send, and let it work only once.

## Limits

| What | Limit |
| --- | --- |
| Connections at once | 1,000 in all, and `plugin-web-connections-per-address` from one public address |
| New connections to programs | 100 a second for all plugins together, after a first 64. A request waits at most 15 seconds for one |
| A request's head | 16 KiB, within 10 seconds |
| A request's body | At least 1 KiB a second, measured over a minute |
| Requests sent ahead | 64 KiB on one connection, while the ones before are answered |
| The start of an answer | 2 minutes |
| Silence in an event stream or a WebSocket | 1 hour. Send something now and then |
| A visitor who takes nothing | 1 minute |
| Visitors who are behind | 256 at once with something that has waited for over a second. Whoever has been behind the longest is cut off first |
| Memory for what waits to be sent | 64 MiB for all pages together, 16 MiB for one public address and 8 MiB for one connection |

If a visitor reads slowly, the program has to wait, and a big download still arrives whole. On Windows, Calcite can't make the program wait: a visitor who falls more than 8 MiB behind is cut off. There, pages on the game's port can also wait for a running tick, which they don't with `plugin-web-bind`.

For the server owner's side, see [Plugin web pages](../guide/configuration.md#plugin-web-pages).

Reference: [web pages](api/web.md).
