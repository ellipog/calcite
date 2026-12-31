---
title: Several servers on one port
description: Run a lobby and other Minecraft servers from one Calcite with network.toml. Profiles, servers that stop while empty, letting players change server, the console, and what goes wrong.
---

# Several servers on one port

One Calcite can run several servers behind one port, such as a lobby and a survival world. You name them in a file, `network.toml`, and one command starts them all. Players go from one to another without disconnecting, and need no mods and no proxy.

It works on Linux and macOS.

## Make a network

1. Put the `calcite` program in a new, empty folder.
2. Beside it, make a file named `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Start it with `./calcite nogui`. The first time it stops and asks you to agree to Minecraft's EULA: read it, set `eula=true` in `eula.txt`, and start it again.
4. Join at the computer's address. You're on `lobby`. [A plugin](#let-players-change-server) takes players to `survival`.

Each server gets a folder of its own, with its world, its players and its settings:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

If you already have a server, move its files into `servers/survival/`, or whatever you call it.

## How the file works

| Part | What it's for |
| --- | --- |
| The top of the file | The network itself: the port, who takes new players, what the server list shows |
| `[defaults]` | Settings for every server |
| `[profiles.NAME]` | Settings for the servers that ask for them. You choose the name, and any number of servers can use one |
| `[servers.ID]` | One server. The ID is its folder's name, and what commands and plugins call it |

A setting in a server wins over its profile's, and a profile's wins over `[defaults]`. Each setting is decided on its own, so a server can change one of its profile's and keep the rest.

An ID has 1 to 32 characters among `a-z`, `0-9`, `_` and `-`, and can't be `network`.

## An example

```toml
entry = "lobby"
motd = "Our network"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Second lobby"
profile = "hub"
max-players = 50

[servers.survival]
name = "Survival"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## The network's settings

They go at the top of the file, before the first line in `[brackets]`.

| Setting | What it does |
| --- | --- |
| `entry` | The server that takes new players, and those sent away from another. You have to say it |
| `port` | The port players join on. 25565 by default |
| `ip` | The address to listen on. Every address by default |
| `online-mode` | Checks players' accounts with Mojang, for every server. On by default |
| `motd` | The text in the server list. The entry's own `motd` by default |
| `icon` | The picture in the server list, a PNG of 64 by 64 pixels, by its path from `network.toml`. The entry's own `server-icon.png` by default |

## A server's settings

These work in `[defaults]`, in a profile and in a server:

| Setting | What it does |
| --- | --- |
| Any of `server.properties` | Such as `gamemode`, `difficulty`, `max-players` or `level-seed`, by the same name. See [the list](configuration.md#serverproperties) |
| Any of `calcite.properties` | Such as `heartbeat` or `hide-ores`, by the same name. See [the file](configuration.md#calciteproperties) |
| `rules` | Game rules, as in `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` stops the world, as `/tick freeze` does: no mobs, growth, time or weather. Players still move, chat and use commands |
| `tick-rate` | How many ticks a second the server runs, from 1 to 10000. 20 by default |

These are for one server alone:

| Setting | What it does |
| --- | --- |
| `name` | What players see. The ID by default |
| `profile` | The profile it uses |

`server-port`, `server-ip` and `online-mode` are the network's, so a server can't have its own. Nor can it have `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` or `record-inputs`.

## Let players change server

A plugin takes players from one server to another. The [Servers sample](../../plugins/samples/README.md#servers) has a list and a command for it. Build it, put it in a `plugins` folder beside `network.toml`, and start the network again:

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

On macOS the program is `servers.dylib`.

| What players do | What happens |
| --- | --- |
| Press Esc and choose **Servers** | Shows the other servers. Choosing one takes them there |
| Type `/server` | Shows the same list |
| Type `/server survival` | Takes them to `survival` |

Its settings go in `plugins/servers/config.toml`:

```toml
button = "Change server"
title = "Where to?"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` is the text on the Esc screen, `title` the one over the list, and `icon` goes beside both. An icon is an item, a face of a block such as `block/grass_block_side`, or a player's head such as `player:Notch`. `hidden` leaves servers out of the list, and `/server` still goes to those.

To write a plugin of your own for it, see `player_change_server` in [Players](../plugins/players.md).

## Plugins for every server

What's in the `plugins` folder beside `network.toml` is for every server. Calcite copies it to each server's own `plugins` folder as the network starts.

- **A plugin for one server** goes in `servers/ID/plugins/`. A server with its own copy of a plugin keeps that one, and its settings.
- **A change** to a plugin or to its settings in the shared folder goes to every server at the next start. If a server's copy had been changed too, it's kept beside the new one, as `config.toml.old`.
- **Taking a plugin out** of the shared folder takes it out of every server at the next start. What it saved stays.
- **What a plugin saves**, such as players' homes, is each server's own.
- **`capabilities.toml`** in the shared folder is for servers without one of their own. The two aren't merged, so a new `deny` in the shared one doesn't reach a server that has its own. Add it there too.

## Common setups

### A lobby that costs little

`idle` stops the world, and a lower `tick-rate` and `simulation-distance` leave less to do:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Servers that stop while empty

With `deep-sleep`, a server that's been empty for a while saves and stops, and gives its memory back:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

It starts again when a player goes there. They're told it's starting and play on where they are until it's ready. The entry always starts with the network. RCON, the query and the management server keep a server awake. See [Deep sleep](../hosting.md#deep-sleep).

### Your own world

Stop the network and put the world in `servers/ID/world/`, with its `level.dat` right inside `world`. Without a `level.dat`, Calcite makes a new world there. [Moving from vanilla or Paper](vanilla.md) says more about worlds from other servers.

### RCON on more than one server

Each needs a port of its own:

```toml
[defaults]
enable-rcon = true
rcon.password = "choose a long one"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## What players see

- **Changing server.** They use [a plugin](#let-players-change-server), and see the game's loading screen for a moment. If the other server is full or doesn't let them in, they stay where they are and are told why.
- **Being sent back.** A player who's kicked or banned from a server, or whose server stops or crashes, goes to the entry and is told why. One kicked from the entry is disconnected.
- **The server list.** It shows the players of every server, out of every server's `max-players` added together.
- **One login each.** A player who joins again with the same account has their first connection closed, whichever server it's on.

Servers share nothing else: inventories, operators, bans and whitelists are each server's own.

## The console

Each line starts with the server it's from, such as `[survival]`. What you type goes to the network until you choose a server.

| Command | What it does |
| --- | --- |
| `servers` | Lists the servers and how each is doing |
| `use survival` | Sends what you type to `survival` from then on |
| `use network` | Goes back to the network |
| `start survival`, `stop survival` | Starts or stops one server. One you stop stays stopped until you start it |
| `restart survival`, `restart` | Restarts one server, or each in turn. Players stay on it |
| `update` | Installs the newest Calcite. One server runs it first, then the others restart too, one after another. Players stay on them |
| `stop` | Stops everything |

To make yourself an operator on `survival`, type `use survival`, then `op YourName`.

`update` does the same typed to one server or as `/update` in the game. If the new build doesn't start, the other servers stay on the one they have. The network itself, which holds the port, goes over to the new build last, and nobody is disconnected. [Updates and upgrades](configuration.md#updates-and-upgrades) has the rest, such as `update check` and `update rollback`.

`upgrade`, which goes to a newer Minecraft version, and `update --plugins` are for one server, so choose it with `use` first. `upgrade` replaces the program for all of them too: back up the other servers before it, and `stop` the network and start it again after it.

## Changing the file

Calcite reads `network.toml` as the network starts, so type `stop` and start it again. `restart` doesn't read it.

- **Taking a setting out** of the file doesn't undo it: the server keeps the last value. Write the value you want instead.
- **Taking a server out** of the file never deletes its folder.

## When it doesn't start

Calcite checks the whole file first. If something's wrong it changes nothing, starts nothing, and lists every mistake with where it is:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| It says | What to do |
| --- | --- |
| `there's no such setting here` | Check the spelling. The line goes on with what there is |
| `it's a game rule. Put it in rules` | Write it as `rules = { pvp = false }` |
| `it's the network's` | Move it to the top of the file, by the name it gives |
| `there's no [servers.lobby]` | `entry` names a server that isn't in the file |
| `port 25575 is lobby's rcon.port already` | Give each server a port of its own |
| `icon.png has to be a PNG of 64 by 64 pixels` | Resize the picture, or save it as PNG |
