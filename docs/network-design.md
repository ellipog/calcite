---
title: How a network of servers works
description: How Calcite runs several servers behind one port. Its file, its processes, servers that sleep, who's counted where, and what's left for later.
---

# How a network of servers works

With a `network.toml` beside it, one `./calcite` runs several servers behind one port. This page says how it works, for whoever changes it. [The guide](guide/network.md) is for whoever runs one. [How a player goes from one server to another](server-moves.md) has the moves, and [D2759](decisions/D2759.md) the choices behind this part.

Without `network.toml` nothing changes.

Only plugins ask for a move, with `player_change_server` ([D2760](decisions/D2760.md)). Without one, players stay on the entry.

It doesn't cover:

- **Windows**, which has no gate, as [below](#the-channel).
- **Servers on other machines.** All of a network's servers run on one.
- **Shared inventories.** Each server has its own player files.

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

`settings` and `calcite` are another way to write the settings of the two files, as a table for each. The mistakes in the file are said in the language of the console, which is the entry's `language`. Some reasons are said in English: why a file isn't TOML, why a server's own `server.properties` or `calcite.properties` can't be read, what the system says of a port or a file, and why the options on the command line can't be read, such as one without its value.

## The plugins

`src/server/network_plugins.calx` copies what's in the `plugins` folder beside `network.toml` to each server's own, before any of them starts ([D2762](decisions/D2762.md)). A server that wakes or restarts later doesn't look there again.

## The processes

```text
players ──► network (the gate)
              ├─ supervisor of lobby ─────► server lobby
              └─ supervisor of survival ──► server survival
```

Each supervisor is started with `--networked`. Its server gets the rest on its command line: `--member`, `--network`, `--network-names`, `--network-entry`, `--network-icon`, `--member-rules`, `--member-tick-rate` and `--member-idle`.

`restart` restarts the servers one after another, as a server that's restarting takes memory for two. SIGUSR2 does the same. Both also start the servers that ended without being told to. One that stops or falls asleep while it waits for its turn stays so, unless it's asked to restart after that. [Hosting](hosting.md#several-servers-behind-one-port) has what signals, `update` and `upgrade` do.

Only its supervisor starts a server. One that has to stop to restart asks its supervisor for that, as it does on its own. It never starts its own replacement, which would be outside the network, on a port of its own and with the world of a server the network believes stopped.

What the network says itself is also in the `logs/latest.log` beside `network.toml`.

### An update

`update` belongs to a server, and in a network one server does it for all of them, as they run the same program file ([Hosting](hosting.md#several-servers-behind-one-port)).

1. **Who does it.** What's typed to the network goes to the entry, or to the first server that's up. With none up, one that's asleep starts for it. A server asked in its own console, in the game or over RCON does it as well.
2. **It says `updated`** once the new program is in place, and restarts for it. The network waits until that server has another process, so the new program has shown that it starts.
3. **The others restart** one after another, as with `restart`. One that's still starting may have started from the old file, so it restarts once it's up. One that's stopped or asleep has the new program as it starts.
4. **If it doesn't start,** the server goes on as it was, puts the old program back and says `undone`. The others then don't restart, or no more of them do. Those that still have to restart for an update before that one, which lasted, do. If it ends altogether before the new program ran there for certain, those that haven't restarted yet and the network's own process stay on the program they have, and the log says so.

5. **The network's own process goes over last,** once no server has a restart left to do and the first one has said `lasts`: from then on it can't go back to the old program. One that stops to start again, or that crashes and is started again, has nothing left to go back with either, so there it's once it's up. The process puts the new program in its own place with `exec`, so its ID, its terminal, its port and every connection stay as they are.

The old program first asks the new one whether it can go on from here, with all that it would be given. If it can't, or if it's from before it could, the log says so and the process stays as it is until the network is stopped. What's given is a file without a name, only for its user, and on Linux only in memory: the gate's connections with what's known of each client, encryption keys among it, what was still to be sent, and each server with its supervisor. Connections to the plugins' shared web address end, as in a restart. A file the gate is sending a player, such as a resource pack, is waited for, but only for 5 minutes, and then cut off.

A server prints to one socket and reads what's typed from another, as `exec` keeps sockets and `std.process` hands on no pipes. They're two because of Linux: when the network is killed with something a server printed still unread, that socket gives the server an error, and only the one it reads from gives it the end.

`update rollback` goes the same way. Each supervisor stays on the old program until its server is stopped and started, as the supervisor of a server on its own does. So the lines they talk to the network with have to stay readable from one build to the next. `upgrade` and `update --plugins` also change what's one server's own, its world and its plugins, so the network's console asks for a server first. After an `upgrade` the others don't restart, as their worlds have no backup yet.

### The channel

The network and each supervisor talk over a local socket, a line at a time.

1. The network gives the supervisor a new random key, in its environment as `CALCITE_NETWORK_KEY`.
2. The supervisor connects to the gate's local socket, the one its server connects to for each player (`--gate-socket NAME`), and says the key in a `Supervises` record.
3. The gate finds whose key it is and gives the connection to the network. The key is good once. Whoever says another is closed.
4. The supervisor takes the key out of the environment of the server it starts.

When the network ends, however that comes, the channel closes, and each server saves and stops.

| From | To | Message |
| --- | --- | --- |
| Supervisor | Network | `console` as it starts, if it was given sockets to print to and read from, `up`, `died`, `stopping`, `again` as it starts a server that stopped to restart, `sleeping`, `asleep`, `updated`, `undone`, `lasts`, and the server's `gate`, `pages` and `pid` lines |
| Network | Supervisor | `tell`, a line for the server, and `stop` |
| Network | Entry, by `tell` | `crowd`: how many players and places the network has, and some names |

No socket is handed from one process to the other, which Windows can't do. The channels between a supervisor and its server are still made that way, and so is the supervisor itself for Linux and macOS alone, so a network doesn't run on Windows yet.

### Servers that sleep

[Deep sleep](hosting.md#deep-sleep) is what it is for a server on its own, but for who wakes it. No supervisor stays for a server that's asleep, as the gate is there already.

1. **At the start**, a server with `deep-sleep` stays off until it's needed. One with RCON, the query or the management server on starts, as it stays awake on its own too. The entry always starts, as the server list shows what it says. It can fall asleep later, and the gate then answers with the last thing it said.
2. **It wakes** when a player goes there, when one joins or is sent back to it as the entry, and with `start`. The server list wakes nothing.
3. **A player who goes there** plays on where they are until it's ready. If they choose another server meanwhile, they go to that. After 60 seconds they're told it can't be reached.
4. **If it doesn't start**, as when its world doesn't load, it stays off until `start`.

### When the entry has stopped

Whoever joins is sent a login disconnect that says the server is closed. A connection that says nothing is closed after 30 seconds, as while a server sleeps.

## Who's on the network

### The same account twice

A login that succeeds closes the player's first connection, wherever on the network it is, with vanilla's message. The server that has the player closes it, so that it saves them. If it doesn't answer three times, or no server has them at that moment, the gate does. It's only after Mojang's check, so nobody can throw out someone else, but with `online-mode = false` there's no such check.

### How many players there are

The gate counts them and tells the entry when that changes, at most once a second. The places are every server's `max-players` added together, also those of servers that are off. While the entry sleeps, the gate puts the numbers in the last answer it gave. The entry's `hide-online-players` hides the names. `/list` is still of one server.

## Slower ticks

A client slows down with the server only while the world moves (`Minecraft.getTickTargetMillis`). With `idle`, players walk at their usual speed at 10 ticks a second, and see others a little less smoothly. Without it, everything goes at half speed, walking too. Below 4 ticks a second the server gets more movements a tick than it accepts. This is from reading 26.4.1's client.

In a world made in adventure mode, vanilla puts a new player at the bottom of the world when the spawn's chunk isn't loaded yet (`PlayerSpawnFinder`). A network's server loads that chunk first. A server on its own does as vanilla.

## Security

- **Who a player is.** Every server has to check accounts alike, which is why `online-mode` is the network's and not a server's.
- **The channel.** Only programs of the same user can connect to the local socket, and only one with a key that's still good is taken for a supervisor.

[Moves](server-moves.md#security) have the rest.

## Tests

| Test | What it checks |
| --- | --- |
| `src/test/network_file.calx` | Reading the file, and its mistakes |
| `src/test/network_host.calx` | The process, its console, sleep, restarts and updates, and how it goes over to another program and when it doesn't, with real supervisors |
| `src/test/network_restart.calx` | Real servers that restart, one of which has to stop first, and update and roll back |
| `src/test/proxy.calx` | Who's taken for a supervisor, who comes while the entry is stopped, and another gate that goes on with an encrypted client, and with one on the way to another server |
| `src/test/server_switch.calx` | Going to a server that sleeps, the same account twice, how many players there are |
| `src/test/network_plugins.calx` | The shared plugins in a server's folder, as they change and go |
| `src/test/plugin_servers.calx` | The list of servers, the send and its event, and the dialog on the pause screen, with the Servers sample |
| `src/rig/network_live.calx` | The real program with three servers and a client: moves, sleep, restarts, an update, kicks and a crash. Run by hand |

Not measured yet: the gate's processor time with several servers. D1812's measure of the gate, about 0.12% of a core for each player, was with one.

## Later

- Reading `network.toml` again without stopping the network.
- `auto-update=apply` in a network.
- Whether each server is up, and how many are on it, in the list plugins get.
- Servers made from a template while it runs.
- A queue for a server that's full. Now a player who finds one full stays where they are, and one who finds the entry full is refused, as in vanilla.
- Limits for a lobby, such as no block changes and fewer commands, as settings.
- Windows, once a supervisor and its server have such a channel too.
- Servers on other machines.
