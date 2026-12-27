---
title: How a network of servers works
description: How Calcite runs several servers behind one port. Its processes, how players move between servers, what happens when one fails, and what's left for later.
---

# How a network of servers works

With a `network.toml` beside it, one `./calcite` runs several servers behind one port, and players go from one to another without disconnecting. The [guide](guide/network.md) says how to use it. This page says how it works, for whoever changes it. [D2743](decisions/D2743.md) has the choices behind it.

Without `network.toml` nothing changes.

It doesn't cover:

- **Windows**, which has no gate.
- **Servers on other machines.** All of a network's servers run on one.
- **Shared inventories.** Each server has its own player files.
- **Clients a plugin translates from another version.** The gate doesn't know their packets, so it can't move them.

| Word | Meaning |
| --- | --- |
| Gate | What holds the port and the players' connections: `src/server/proxy.calx`. A server on its own has one too |
| Supervisor | The process that starts a server and starts it again after a crash: `src/server/supervisor.calx` |
| Network | The process that reads `network.toml`, holds the gate and starts the supervisors: `src/server/network_host.calx` |
| Entry | The server that takes new players and those sent away from another |

## The file

`src/server/network_file.calx` reads and checks `network.toml`.

1. **What wins:** a server over its profile, and a profile over `[defaults]`, setting by setting.
2. **Only what the file says is written.** Before a server starts, its settings go to its `server.properties` and `calcite.properties`, each on its line. Nothing else there is touched, so taking a setting out leaves the last value. Game rules, `idle` and `tick-rate` go on the server's command line, and apply at each start but not at a hot restart.
3. **Some settings are the network's**, and a mistake in a server: `server-port`, `server-ip`, `online-mode`, `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players`, `record-inputs`, and `auto-update=apply`.
4. **IDs** have 1 to 32 characters among `a-z`, `0-9`, `_` and `-`, as they're folder names.
5. **Everything's checked before anything's touched**, and every mistake is said at once. A value that the server would read as another is a mistake: `difficulty = "brutal"` doesn't quietly become `easy`. So are two servers with the same RCON, query or management port.
6. **A server's folder is never deleted.**
7. **The EULA** is agreed to once, in the `eula.txt` beside `network.toml`.
8. **Options of one server's**, such as `--world`, `--universe` and `--pidFile`, are a mistake with a `network.toml`.

`settings` and `calcite` are another way to write the settings of the two files, as a table for each. The mistakes in the file are said in English.

## The processes

```text
players ──► network (the gate)
              ├─ supervisor of lobby ─────► server lobby
              └─ supervisor of survival ──► server survival
```

Each supervisor is started with `--networked FD`, a channel to the network. When the network ends, however that comes, the channel closes, and each server saves and stops. The server gets the rest on its command line: `--member`, `--network`, `--network-names`, `--network-entry`, `--network-menu`, `--network-icon`, `--member-rules`, `--member-tick-rate` and `--member-idle`.

`restart` restarts the servers one after another, as a server that's restarting takes memory for two.

### Servers that sleep

[Deep sleep](hosting.md#deep-sleep) is what it is for a server on its own, but for who wakes it. No supervisor stays for a server that's asleep, as the gate is there already.

1. **At the start**, a server with `deep-sleep` stays off until it's needed. The entry always starts, as the server list shows what it says. It can fall asleep later, and the gate then answers with the last thing it said.
2. **It wakes** when a player goes there, when one joins or is sent back to it as the entry, and with `start`. The server list wakes nothing.
3. **A player who goes there** plays on where they are until it's ready. If they choose another server meanwhile, they go to that. After 60 seconds they're told it can't be reached.
4. **If it doesn't start**, as when its world doesn't load, it stays off until `start`.

## How a player moves

It uses what the gate does after a crash (D1813): it puts the client back in the configuration phase, keeps it alive, and hands it to a server with a `Resume`.

1. The player types `/server survival` on `lobby`, which sends the gate a `MOVE` record.
2. The gate wakes `survival` if it's asleep, and asks it for a place with `admit`, giving the player's profile and address.
3. `survival` checks bans, the whitelist and places. If it says yes, it keeps the place for 30 seconds. If it says no, the player stays on `lobby` and is told why.
4. The gate tells `lobby` to let the player go, with `release`. `lobby` closes their menus, takes them out of the world, saves them and sends `LET_GO`. From then on the gate ignores what `lobby` says of them.
5. The gate sends `start_configuration`, waits for the client's answer, takes `lobby`'s resource packs off it, and offers the client to `survival`.
6. `survival` asks its plugins (`player_login`), configures the client and lets the player in as one who joins.

| From | To | Message | Where |
| --- | --- | --- | --- |
| Server | Gate | `MOVE`, `LET_GO` | Records on the player's connection |
| Gate | Server | `admit`, `release`, `refused`, `waking`, `elsewhere` for a player who has joined again | The supervisor's channel |
| Server | Gate | `gate admitted`, `gate full`, `gate denied` | The supervisor's channel |
| Network | Entry | `crowd`: how many players and places the network has, and some names | The supervisor's channel |
| Supervisor | Network | `up`, `died`, `sleeping`, `asleep`, and the server's `gate`, `pages` and `pid` lines | The channel between the two |
| Network | Supervisor | `tell`, a line for the server, and `stop` | The channel between the two |

A `Resume` has format 1 after a crash, which an older server reads too, 2 for a player who moves, and 3 for one who's sent back, with the server they come from and why.

### Being sent back

The entry takes whoever another server is done with, for any reason: a kick, a ban, a stop, a crash. The server sends `LET_GO` with the reason in place of the disconnect packet, and the gate does the rest as for a move. After a crash the gate sends its players to the entry at once if it's up, and otherwise to the first of the two that comes back. The entry takes them even if it's full, but its own bans and whitelist hold.

A player leaves the network only when they're kicked from the entry, join again with the same account, when the network stops or the entry is stopped with nothing to start it, or when their client can't be moved.

### When something goes wrong

| What happens | What the player gets |
| --- | --- |
| `survival` isn't there, is down, says no, or doesn't answer in 10 seconds | They stay on `lobby` and are told why |
| `survival` crashes before step 4 | The same |
| `survival` crashes after step 4 | The gate holds them and offers them to the entry |
| `survival` doesn't take them in three offers, 5 seconds apart | The same |
| `survival` crashes while it configures them | They're told to join again: a client halfway through configuration can't start it over with another server |
| A plugin of `survival` turns them away in step 6 | They go back to the entry, with the plugin's reason |
| `lobby` crashes before step 4 | The move is off. They go to the entry, or wait for it if that's `lobby` |
| `lobby` crashes during step 4 | The move goes on. `lobby`'s last save of them counts |
| `lobby` doesn't let them go | The gate asks three times, then gives up. They stay |
| The entry is down too | They wait in configuration until it's back, or are disconnected if it was stopped |

### The same account twice

A login that succeeds closes the player's first connection, wherever on the network it is, with vanilla's message. The server that has the player closes it, so that it saves them. If it doesn't answer three times, or no server has them at that moment, the gate does. It's only after Mojang's check, so nobody can throw out someone else, but with `online-mode = false` there's no such check.

### How many players there are

The gate counts them and tells the entry when that changes, at most once a second. The places are every server's `max-players` added together, also those of servers that are off. While the entry sleeps, the gate puts the numbers in the last answer it gave. The entry's `hide-online-players` hides the names. `/list` is still of one server.

## The menu

The menu is a dialog of vanilla's, `calcite:servers`, in `src/server/server_menu.calx`. Each server adds it to the dialogs' registry and to the tags `pause_screen_additions` and `quick_actions`, with a button for each other server that runs `/server ID`. A client that moves goes through configuration again, so it gets the new server's menu. A data pack can have its own `calcite:servers`, which wins.

An icon is vanilla's `object` text component, drawn from the client's own pictures:

| Written as | What the client draws | What's checked |
| --- | --- | --- |
| `iron_sword` | `item/iron_sword` of the atlas `minecraft:items` | That there's such an item, with a flat picture |
| `block/…`, `item/…` | That picture of `minecraft:blocks` or `minecraft:items` | Nothing, as only the client has the pictures |
| `player:NAME` | The player's head | That a player can be called that |

A few items' pictures have another name, such as `item/compass_16` for `compass`. Those, and the blocks with a flat picture, are tables in the same file, checked against 26.4.1's client. A new version needs them checked again: a new block that's missing there is refused, though `item/NAME` still works.

## Slower ticks

A client slows down with the server only while the world moves (`Minecraft.getTickTargetMillis`). With `idle`, players walk at their usual speed at 10 ticks a second, and see others a little less smoothly. Without it, everything goes at half speed, walking too. Below 4 ticks a second the server gets more movements a tick than it accepts. This is from reading 26.4.1's client.

In a world made in adventure mode, vanilla puts a new player at the bottom of the world when the spawn's chunk isn't loaded yet (`PlayerSpawnFinder`). A network's server loads that chunk first. A server on its own does as vanilla.

## Security

- **Who a player is.** A server trusts the profile the gate hands it. That's safe only if every server checks accounts alike, which is why `online-mode` is the network's.
- **A new token for each offer.** The server a player left knows only the old one, so it can't take the connection back. The gate also keeps which server it offered each client to, and refuses the others.
- **Keys.** A `Resume` has the connection's encryption keys. It stays on local channels and is never logged.
- **Native plugins** run in their server's process with no sandbox. One that's hostile can lie to the gate, so a network's servers have to trust each other.

## Tests

| Test | What it checks |
| --- | --- |
| `src/test/network_file.calx` | Reading the file, and its mistakes |
| `src/test/network_host.calx` | The process, its console, sleep and restarts |
| `src/test/server_switch.calx` | Moves, being sent back, crashes at each step, the same account twice |
| `src/rig/network_live.calx` | The same with the real program and a client of the rig's |

Not measured yet: the gate's processor time with several servers, and how long a move's loading screen lasts. D1812's measure of the gate, about 0.12% of a core for each player, was with one.

Not checked with vanilla's own client: what's left of the server a player came from, such as its links on the pause screen, which the gate doesn't take away.

## Later

- Reading `network.toml` again without stopping the network.
- Servers made from a template while it runs.
- A queue for a server that's full. Now a player who finds one full stays where they are, and one who finds the entry full is refused, as in vanilla.
- Limits for a lobby, such as no block changes and fewer commands, as settings.
- Servers on other machines.
