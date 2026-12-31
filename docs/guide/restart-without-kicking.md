---
title: How to restart a Minecraft server without kicking players
description: Restart or update a Minecraft server while everyone stays connected, with Calcite's restart command, or with a proxy or /transfer on Paper, Fabric and vanilla.
---

# How to restart a Minecraft server without kicking players

Vanilla, Paper, Fabric and NeoForge servers disconnect everyone when they stop. There are three ways around it:

| Way | Works with | What players see |
| --- | --- | --- |
| [Calcite's restart](#restart-calcite) | Calcite on Linux and macOS | A short freeze. They stay in the world |
| [A proxy and a second server](#use-a-proxy-and-a-second-server) | Paper and Calcite, and Fabric or Forge with a mod for it | They're moved to the second server, and back afterwards |
| [`/transfer` and a second server](#use-transfer-and-a-second-server) | Any Java Edition server since Minecraft 1.20.5 | They connect to the second server, and back afterwards |

## Restart Calcite

Type this in the server's console, or `/restart` in the game as an operator with level 4:

```text
restart
```

The new server process starts while the old one still runs. Once it's ready, the old one saves the world and hands the players' connections over. Nobody is disconnected or sees a loading screen. With two players in a small world, the freeze [took 0.14 seconds](../hosting.md#how-long-it-takes). It takes longer when there's more to save.

Players may notice that:

- a chest or other screen they had open closes;
- food they were eating or a bow they were drawing has to be started again.

If the new process can't start, the old one runs on with everyone still connected, and the console says why.

### Update without kicking anyone

`update` installs the newest build of Calcite and restarts into it the same way:

```text
update
```

A new Minecraft version is different. `upgrade` moves the server to one, and players need that version too, so they have to join again.

### Restart at a set time

If Calcite was [installed as a service on Linux](start.md#install-it-with-one-command), run `crontab -e` and add this line to restart it at 5 every morning:

```text
0 5 * * * ~/calcite/manage console restart
```

For a server installed as root, use `sudo crontab -e` and `/usr/local/bin/calcite console restart`. In Docker, with a container named `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

On Pterodactyl or Pelican, make a schedule that sends the command `restart`.

These stop the server first, so they disconnect everyone: `~/calcite/manage restart`, `systemctl restart`, `docker restart`, and the panel's Restart button.

### Tell players about it

Players aren't told about a restart unless you set this in `calcite.properties`:

```properties
restart-messages=true
```

They then see "Restarting… back in a moment" above their hotbar, and "Back! (restart took 312 ms)" afterwards. You can [change both texts](../hosting.md#hot-restart-settings).

### When players still have to join again

- On Windows, `restart` stops the server and starts it again.
- Someone who is still logging in when it restarts has to try again.
- A few settings and plugins need the server to stop first, such as `record-inputs` or a plugin that stores the world. See [Restarts that stop first](../hosting.md#restarts-that-stop-first).

After you add a plugin with new blocks or items, or a data pack that changes biomes, players see a loading screen for a moment, but they stay connected.

## Use a proxy and a second server

Players connect to the proxy, and it can move them between servers. You need a second server that runs while the first one restarts. An empty world is enough.

1. Set up [Velocity](https://docs.papermc.io/velocity/getting-started/) in front of your server. Its docs say [which servers it works with](https://docs.papermc.io/velocity/server-compatibility/) and which mods Fabric and Forge need. For Calcite, see [Behind a proxy](proxies.md).
2. List both servers in `velocity.toml`. When someone joins or is kicked from a server, Velocity tries the ones in `try`, in that order:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Before the restart, type `send all lobby` in Velocity's console. Anyone still on `survival` when it stops is moved to `lobby` too.
4. Restart the server. When it's up again, type `send all survival`.

## Use `/transfer` and a second server

Without a proxy, `/transfer` can send players to another server. They have to be able to reach both addresses.

1. Set `accepts-transfers=true` in `server.properties` on both servers, and restart them once.
2. Before the restart, type this in the first server's console, with the second server's address and port:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Restart the first server. When it's up again, send everyone back from the second server's console:

   ```text
   transfer play.example.com 25565 @a
   ```

## Changes that don't need a restart

| What you changed | Type this instead |
| --- | --- |
| A data pack's recipes, loot tables, functions or advancements | `reload`, or `minecraft:reload` on Paper |
| `whitelist.json` | `whitelist reload` |
| A Calcite plugin | `plugin update <id>` or [`plugin reload <id>`](../plugins/reloading.md). The server says if a restart is needed after all |
