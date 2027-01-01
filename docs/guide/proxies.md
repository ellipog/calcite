---
title: Behind a proxy
description: Running Calcite behind a Velocity proxy with modern forwarding.
---

# Behind a proxy

Calcite takes players from a [Velocity](https://papermc.io/software/velocity) proxy with its modern forwarding, as Paper does. The proxy checks each player's account and forwards who they are, signed with a secret both sides share.

## Set it up

In Velocity's `velocity.toml`:

```toml
player-info-forwarding-mode = "modern"
```

In Calcite's `calcite.properties`, with the text of Velocity's `forwarding.secret`:

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Then add the server to Velocity's `[servers]` as any other. Keep Calcite's port closed to everyone but the proxy: with forwarding on, it lets players in only through it.

Players can't download plugins' resource packs through the proxy. If your plugins have any, set `plugin-resource-pack-url` to an address players can reach. See [Plugin resource packs](configuration.md#plugin-resource-packs).

The same goes for plugins' web pages. Set `plugin-web-url` to an address browsers can reach. See [Plugin web pages](configuration.md#plugin-web-pages).

## What it does

- After a player's hello, Calcite asks the proxy for the player's data on `velocity:player_info`, version 4, and checks its signature with the secret.
- The player gets the address, UUID, name and skin the proxy sends. The log shows that address.
- The proxy has checked the account, so `online-mode` is ignored, and its warning isn't logged.
- `login-throttle` and `pending-connections-per-address` are ignored, since every player comes from the proxy's address.
- Velocity lets a player go who has said nothing for 30 seconds, whatever `resource-pack-load-seconds` says. If players on 1.12.2 and older are thrown out while they load a resource pack, raise `read-timeout` in `velocity.toml` too.

A client that comes straight to the server, past the proxy, is told `This server only lets players in through its Velocity proxy`. Data signed with another secret, or that can't be read, is turned away with a line in the log saying which.

`velocity-forwarding=true` with no `velocity-secret` stops the server as it starts, with a line saying so.

## Older versions

A protocol translator plugin can let in players on older versions of the game. Behind Velocity they need the same proof as anyone else: Calcite itself asks the proxy for the player's data and checks its signature with the secret. The plugin only changes the shape of the packets.

This needs Minecraft 1.13 or newer, as Velocity's modern forwarding does. Older games have no packet to ask with. Their players are told `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`, and the log gets a line. Velocity's `legacy` and `bungeeguard` modes work with those games, but Calcite doesn't take them: `legacy` has no proof at all, and `bungeeguard` only sends a token along, which doesn't sign what the proxy says about the player.
