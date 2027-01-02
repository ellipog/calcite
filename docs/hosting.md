---
title: Restarts, crashes and hosting
description: Hot restarts, crash recovery, the rescue journal, and hosting.
---

# Hosting Calcite

Calcite is open source under the [MIT License](../LICENSE). Anyone may run or offer Calcite, including hosting companies and control panels, with no separate license or registration needed. Keep `LICENSE` and `NOTICE` with copies you distribute, as the MIT License requires.

For the plugin directory and publishing site, see [Store operations](store-operations.md).

## Hot restarts

A hot restart replaces the running server with a new process, a new build or the same one, and the players stay connected. They don't see a loading screen, and they aren't sent their chunks again unless ore decoys (`hide-ores-decoys`) are on. The world stops for a moment, about as long as a lag spike, and then play goes on.

Ways to start one:

- `restart` in the console, or `/restart` for an operator at level 4;
- `restart into <path>` in the console, which starts the program at that path in place of `restart-binary`. RCON can use it only with `restart-into-from-rcon=true`, and players can't;
- `restart transfer`, which sends the players to the new process by transfer instead, as happens when they can't be carried over (below);
- SIGUSR2, as in `kill -USR2 <pid>` or `docker kill --signal USR2 <container>`.

SIGTERM, SIGINT and SIGHUP still stop the server.

Hot restarts need Linux or macOS, and are tested on Linux. On Windows, and when the server records its inputs (`record-inputs`), `restart` stops the server and then starts it again ([Restarts that stop first](#restarts-that-stop-first)). A player connected through a plugin that translates their protocol version stays connected too if the plugin can take the connection up again. Otherwise they're told to join again.

### What happens

1. For an in-place hot restart, the old server starts the new program right away as its child with `--prewarm`, while the old server keeps ticking. The child inherits the listening socket, each in-world player's socket, the holder's channel and a private control channel. Before starting it, the old server snapshots the files the child reads that the running server may write (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` and `usercache.json`). The child opens the world folder without taking its lock, leaves `server.properties` untouched and holds back its log lines. It boots as far as what doesn't change while the old server runs (data packs, registries, world generators, block and mob facts, item codecs and loot tables), then says it's warm on the control channel and waits. Meanwhile the old server saves the chunks changed since their last save, for up to 15 seconds, so there's less to save once it freezes. A `stop` while it warms cancels the warm-up and stops the child, and another `restart` waits.
2. Once the child says it's warm and that save is done, the old server freezes. With `restart-messages` on, players are told over their hotbar: "Restarting… back in a moment". By default they're told nothing of a hot restart. The server stops ticking and stops reading what players send, which waits unread in the system's buffers. What it had already read and not yet handled is handled first, as the next tick would have, and the blocks changed since the last tick are sent. It stops accepting connections too, so new ones wait in the system's backlog for whichever process carries on. Each player's open screen is closed, so what was on their cursor or in their crafting grid goes back into their inventory. Connections still logging in or configuring are told to join again in a moment.
3. The world is saved as `stop` saves it, but nothing is unloaded: players, chunks, entities, points of interest, the world's data and `level.dat`. The server waits until all of it is on the disk (up to 30 seconds), and tells the clients the time every 10 seconds meanwhile, so a slow save doesn't make them time out. Then it tells them the time once more. From here on the old server neither writes nor reads the world's files, its world generation included, until the restart fails and it runs on, when it reads them afresh. Its rescue journal is removed first, as a clean stop removes it, and the new process starts its own; an old server that runs on starts its journal again. The old server then releases the world's lock.
4. Before handing anything to the warm child, the old server checks that every player now in the world was already handed to it when it started warming, and that none of the snapshotted files changed since. If a player left during the warm-up, the old server first names their socket so the child closes it. Over the control channel it then sends each player's connection state: the encryption state in both directions, mid-stream, the compression threshold, packets that arrived and weren't read, bytes already sent to the player's connection that the system hadn't taken yet, which the child sends first, the keep-alive, the player's entity ID, the chunks their client has, the teleport and block-change acknowledgements still pending, the block they're breaking, container IDs, the chat session and signing chain, the chat signatures their client keeps, and item cooldowns.
5. Once it receives the handoff, the child closes any sockets of players who left, flushes the log lines it held back, writes `server.properties`, takes the world lock and reads `level.dat` again as the freeze left it. If the world's enabled or disabled data packs, enabled features or generator settings changed since it started warming, it says why and stops so the old server runs on. Only then does it read the saved data (game rules, scoreboard, raids and the rest) and the players, so nothing saved during the freeze is read stale. It readies each player's chunks and advancements, and says it's ready. If it can't run on, for example because its management server's settings are wrong or it would have to upgrade the world's files, it says why instead, before writing to the world's files. Until it's told to go, nothing reads from or writes to a player's socket except the old server.
6. The old server stops RCON, the query listener and the management server, so the child can listen on their ports, and tells the child to go. The child takes over the sockets and joins each player as their client already has them, sending nothing they already have. The client gets fresh copies of the entities around it, its boss bars, the command tree and its inventory, and whatever changed since it joined (below). What each player sent is read once the chunks around them are loaded, so nothing they do lands in a chunk the server doesn't have yet. With `restart-messages` on, players see "Back! (restart took 312 ms)".
7. The child says it's running once it has run for 3 seconds. Until then the old server waits, without ticking, and keeps reading the console, passing on what's typed for the child to run, commands typed during the save too. The child reads the console itself once the old server has gone, so they never both read it. A restart asked for in those seconds waits until the old server has gone. A stop stops the child, and the old server lets go.

When the pre-warmed process can't be used:

- If the warming child doesn't say it's warm within `restart-timeout` seconds, the old server aborts and kills it, logs why on a line starting `**** RESTART FAILED`, and runs on with its players without ever freezing. With `restart-messages` on, players see "Restart failed, the server runs on".
- If the warming child exits early or says something other than warm (for example, an older build without `--prewarm`), or if a player joins during the warm-up (even on a socket number a player who left had used), the old server aborts and kills it, then runs the restart without pre-warming: it freezes, saves and starts the new program fresh after the freeze.
- If the new program can't be started to warm up at all, the old server logs a warning with the system's reason and runs the restart without pre-warming, which tries to start it again after the freeze.
- If a player joins during the freeze, or any of the snapshotted files (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` or `usercache.json`) changed during the warm-up or the freeze, the old server aborts and kills the warm child, starts the new program anew and hands it the already-frozen server.

If, after the freeze, the child says it can't run on, doesn't say it's ready in time, exits first or can't be started (or if the save doesn't finish in 30 seconds), the old server kills it, takes its world lock back and runs on with every player still connected. The console says why on a line starting `**** RESTART FAILED`, and with `restart-messages` on players see "Restart failed, the server runs on". In time means within `restart-timeout` seconds of the handoff being sent after the save is done, and never more than 27 seconds after the clients were last told the time, so they don't time out.

A program uploaded without its execute bit gets it back before the restart starts it. When the system still won't start the new program, the `**** RESTART FAILED` line names the system's error and what to do:

| Error | Usual cause |
|---|---|
| `EACCES` | The file has no execute bit the server could give it, a folder on its path can't be opened by the server's user, or its drive is mounted `noexec` |
| `ENOEXEC` | It isn't a program this system runs: a build for another system or CPU, a script without a `#!` line, or an upload that didn't finish |
| `ENOENT` | The file is there, but something it needs to run isn't: the interpreter on a script's `#!` line, or the loader or C library a build for another system needs |
| `EPERM` | A security policy such as SELinux, AppArmor or a container's seccomp profile, or the file's attributes, forbid running it |
| `ETXTBSY` | The file is still open for writing, as during an upload |

If the child ends, or doesn't say it's running within 60 seconds, after it was told to go, the old server takes the server back: it kills the child, takes the world lock back, listens again and starts RCON and the query listener again. The management server stays off until the next restart. The players' connections had already gone on in the child, and the old server can't carry on from there, so they're closed and the players can join again at once. With the supervisor holding the connections ([Players through a crash](#players-through-a-crash)), they aren't closed: it holds the players as through a crash, and the old server configures them again and logs them in. Only those of players whose protocol version a plugin translates are closed. The console says why on a line starting `**** RESTART FAILED after the new process took over`.

After the old server lets go, it either exits or, if it is the process that whatever started Calcite is waiting on, becomes a holder (below). The new process goes on writing the same `logs/latest.log`. A new build that crashes after it has said it's running is a crash like any other: see [Players through a crash](#players-through-a-crash).

### How long it takes

The new process starts while the old server still runs, and the old one freezes only once the new one says it's warm ([D2268](decisions.md)). So the players wait for the save and the handover, not for a server to start.

Measured with `src/rig/hot_restart.calx` on the release build, on Linux in Docker under WSL 2 with 16 threads and the machine otherwise idle: 2 players, online, encrypted and compressed, in a new flat world with view distance 4. "Freeze to handover" is from when the old server stopped ticking to when the new process had the players, as the server logs it, the median of 6 runs.

| Players | Mode | Freeze to handover |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 through the holder | 140 ms |
| 2 | one player not reading | 147 ms |
| 2 | after `view-distance`, `simulation-distance` and `difficulty` changed, applied in game | 143 ms |
| 2 | after settings changed that the players already connected keep as they were | 146 ms |
| 2 | after a data pack changed the registries, both players configured again | 140 ms |
| 2 | into another build | 143 ms |

Before D2268 the new process started only after the freeze, and the same seven took 386 to 871 ms. A slow save still makes the freeze as long as it takes: with the save made to take 25 s, measured before D2268, the freeze was 25.3 s, and the clients were told the time every 10 seconds meanwhile. A client gives up on a server it hears nothing from for 30 seconds, so the wait for the new process counts from when the clients were last told the time, after the save.

While the new process loads the world, the old one still holds its own, so for those seconds the machine needs memory for two servers. In a container with a memory limit, leave room for both, or the kernel's OOM killer may end one. If it ends the new process, the old one runs on with its players. If it ends the old one first, its players are disconnected.

### Hot restart settings

In calcite.properties:

| Setting | Default | What it does |
| --- | --- | --- |
| `hot-restart` | `true` | `false` makes `restart` send players to the new process by transfer instead |
| `restart-binary` | empty | The program a restart starts. It's read again at each restart. Empty means the program the server was started as, at the same path |
| `restart-into-from-rcon` | `false` | Lets RCON use `restart into <path>`, `update` and `upgrade`. It's read when the server starts |
| `restart-messages` | `false` | Tells players over the hotbar that the server is restarting, that it's back and how long it took, and that a restart failed, with the texts below |
| `restart-message-start` | `Restarting… back in a moment` | Said as the server freezes. Empty says nothing |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Said once the new process has the players. `{ms}` is how long the restart took. Empty says nothing |
| `restart-message-failed` | `Restart failed, the server runs on` | Said when a restart fails and the server runs on. Empty says nothing |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Said when the program to restart into isn't there. Empty says nothing |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Why a player is disconnected when a restart can't keep them connected and they have to join again. It's always said; empty means the default |
| `restart-timeout` | 15 | Seconds to wait for the new process to be ready before taking the players back, from 1 to 25 |

The `restart` command's own reply, "Restarting the server", is command feedback, as `stop`'s "Stopping the server" is. The player who ran it sees it where the `send_command_feedback` game rule lets them, and other operators see "[Name: Restarting the server]" as vanilla shows them any operator's command, or the console's where `broadcast-console-to-ops` is on.

### Upgrading

Put the new build at the path the server was started from, or wherever `restart-binary` names, then `restart`. Linux won't let you write over a program that's running ("Text file busy"), so copy the new build next to it and rename it into place: `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. If the new file has no execute bit, as after an upload over SFTP or through a panel's file manager, the restart gives its owner one. The running process keeps the old file open, and the restart starts the new one. A restart starts the path itself, not the file a link pointed to when the server started, so moving a link to the new build works too. To try a build without replacing anything, use `restart into /path/to/calcite`. If it fails to start, the old server runs on.

A build that would have to upgrade the world's files on disk can't take over while the old server has them open, so the old server runs on and says so: stop the server and start the new build instead.

### What changed since the players joined

A setting changed before the restart, or a new build, can mean the new process would tell clients something else than they were told as they joined. It says what changed on a line starting `Changed since the clients joined`, and applies each change in one of three ways. None of them disconnects anyone.

**In game.** The new process sends the packets vanilla sends when the same thing changes on a running server:

| What changed | What the players get |
| --- | --- |
| `view-distance`, `force-view-distance` | The new radius, then the chunks a wider view needs; a narrower one drops those beyond it |
| `simulation-distance` | The new simulation distance |
| `difficulty` | The new difficulty |
| `op-permission-level`, operators | Their permission level and the command tree |
| The `reduced_debug_info`, `immediate_respawn` and `limited_crafting` game rules | Their entity event and game events |
| `motd`, `server-icon.png` | The server's data |
| `bug-report-link` | The server's links |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | The old pack taken away and the new one offered. Declining a required pack disconnects, as it does at login |
| The pack made from plugins' `assets/` folders, `plugin-resource-pack-assets` | Where its contents changed, the old pack taken away and the new one offered. Otherwise players keep the one they have |
| `max-world-size`, the world border | The world border |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Their chunks again, nearest first, as much data as when they join. With `hide-ores-decoys` on every hot restart does this, as each process places its own decoys |
| Tags, recipes and advancements, from data packs or a new build | The tags, the recipes, the recipe book and the advancements |
| The channels plugins register | The new list |
| Anything else in game | The tab list, time, weather, spawn point, tick rate, health, experience, effects, attributes, boss bars, commands and inventory are sent again |

These tell clients nothing and apply from the new process's start: `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`; the listeners, `enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*`, `status-heartbeat-interval`; and every setting in calcite.properties that this section's other tables don't name. `crash-guard` and `crash-keep-players` are read only when the process you started starts, so a restart doesn't change them.

**Kept for the players already connected.** Each connection keeps what it was given as it logged in, and the new value applies to logins after:

| What changed | For the players already connected |
| --- | --- |
| `network-compression-threshold` | Each keeps the threshold it was given |
| `enforce-secure-profile` | Each keeps what its login said, and its chat is checked by that |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Nothing: they're past their login |
| `max-players` | Nobody connected is sent away |
| `white-list`, `enforce-whitelist` | Nobody connected is sent away |
| `gamemode`, `force-gamemode` | Nothing: they apply as players join |
| `enable-code-of-conduct` and its texts | Nothing: they apply as players join |
| `server-ip`, `server-port` | They stay; new connections go to the new address and port |
| The server's key pair, made at each start | Each keeps the encryption it set up |
| The brand, which names the build | It shows in the debug screen of players who join after, or are configured again |

**Configured again.** What only configuration and a new login tell a client. Each player is asked back to configuration, runs it again on the same connection with what the new process tells clients, then logs in again: a moment's loading screen, no disconnect, and nobody's told they left or joined. They come back at the place, with the inventory and on the vehicle they had, from what the old server saved as it froze. Their open screen was closed, as in any hot restart.

| What changed |
| --- |
| `hardcore` |
| The dimensions, as a data pack that adds or removes one |
| The registries, as a data pack that changes a painting variant, a biome or a dimension type, or a new build with other registries |
| The enabled features, as a feature pack |
| The blocks, items, entities and so on that plugins register, as with a plugin added, removed or updated |
| A data pack's registry that a plugin sends to clients with its mod |
| `level-name`, another world |
| Something the old build told clients that this build doesn't know of |

`level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` and `initial-disabled-packs` are used only when a world is made, so they change nothing for a world that exists. `use-native-transport` and `enable-jmx-monitoring` do nothing in Calcite.

Players are sent away only when the new process can't carry their connections at all: the clients speak a protocol it doesn't (a new game version), it can't read the handoff's format, `restart transfer` asked for it, a world kept by a storage plugin still has a recovery waiting, something the server saved may not be on the disk, the world is saved without the rescue journal, the server runs on Windows, or it records its inputs (`record-inputs`). The console says which on the restart's lines, and the players are sent back by transfer, or told to join again where `accepts-transfers` is off (below). An older build often can't read what a newer one hands over, so a restart back into one usually sends the players away.

### Restarts that stop first

Sometimes no new process can take over from a server that still runs. `restart` then stops the server as `stop` does, and starts it again once it has let go of its world. An update does the same. This applies:

- on Windows;
- while the server records its inputs (`record-inputs`);
- when a storage plugin keeps the server's own world;
- while the recovery of a world that a plugin made still waits;
- with `sync-chunk-writes=false`, once the disk couldn't take a region file;
- while the world is saved without the rescue journal, as that couldn't be written.

Players are sent back by transfer or told to join again, as in [Restarting by transfer](#restarting-by-transfer).

The process you start stays until the last server has stopped, so a container, a service, a hosting panel or a terminal sees no end and starts no second server. If the server is asked to stop meanwhile, by `stop`, Ctrl+C or a signal, it stays stopped. On Linux and macOS the supervisor starts the server again, and with `crash-guard=false` the new program takes the old one's place under the same process ID.

On Windows, the process you start runs the server as a second `calcite.exe` and waits for it, so Task Manager shows two. The first one uses about 5 MB, leaves the console to the server and ends with the server's status, and `--pidFile` gets its process ID. Ending either of them in Task Manager ends the server without saving. With `crash-guard=false` there's only one process. `restart` then stops the server without starting it again, and an update starts the new server as a process of its own.

### The holder

With `crash-guard` on, which is the default on Linux and macOS, the supervisor (see [Starting again after a crash](#starting-again-after-a-crash)) is the holder from the start: it passes the signals on, reaps, and ends with the last server, so none of what follows is needed.

With `crash-guard=false`, the first hot restart's old server can't simply exit if something is waiting on its process: PID 1 in a container, a systemd service, or a shell running it in a terminal. So it replaces itself with a small process under the same PID, which:

- passes SIGTERM, SIGINT, SIGHUP and SIGUSR2 on to the current server, so `docker stop`, `systemctl stop` and Ctrl+C stop it as before, and SIGUSR2 restarts it;
- passes on a stop signal that arrives while a restart hands over, too: one the old server got first goes to the new one with the handoff, and one that comes as the holder takes its place waits for it;
- reaps processes that end, as PID 1 has to;
- exits when the last server does, with the status that server exited with.

It uses about 6 MB, opens no log and writes nothing. Later restarts reuse it, so there is only ever one. If the holder is killed, the server sees its channel close and stops cleanly.

### Docker

Nothing extra is needed for a container where Calcite is PID 1, with `restart: unless-stopped`:

- the holder keeps PID 1 alive across restarts, and `docker stop` reaches the server through it;
- a restart writes nothing a normal start doesn't, and nothing outside the server's folder, so a read-only root filesystem works;
- with the build on a volume, for example `restart-binary=/data/calcite`, copy the new build there and `docker kill --signal USR2 calcite`;
- give `docker stop` time to save, as before: `--stop-timeout 60`.

### Security

The control channel is a socket pair, not a file or a named socket, so no other process can connect to it. The handoff, including connection keys, never touches the disk, and no key, cipher state or chat key is ever logged. Client sockets are open only in the old server and the new process. The holder keeps only its own channel. `restart into` runs the program at that path as the server's user, which is why only the console can use it, and RCON only with `restart-into-from-rcon=true`. Paths are made absolute against the server's folder before they're checked, so the file checked is the one started.

### What a hot restart doesn't carry over

- Open containers are closed, as on any disconnect. Their contents are saved.
- Things vanilla doesn't save reset as they would on a stop and start: an item being used, such as a bow being drawn or food being eaten, `/tick freeze`. Clients are told the new process's tick rate and that it isn't frozen.
- Entities other than the players get new IDs, since the world is loaded fresh, so clients are sent them again. They may jump back to their exact position.
- Connections that are still logging in or configuring are told to join again.
- A player connected through a plugin that translates their protocol version sees the world load again for a moment. What the plugin knew of their connection is in the old process, so the new one sends their client through configuration and lets them in where they were. They log in again, so a change to `unsigned-chat-for-older-versions` applies to them right away.
- That needs a plugin that can begin in the middle of a connection. With one that can't, they're told to join again. They leave as the server freezes, saved as on any disconnect, and if the restart then fails they still have to join again.

## Restarting by transfer

When a restart can't hand the players' connections to the new process, Calcite sends each player back to the server with vanilla's transfer packet instead of disconnecting them. That happens when a hot restart's new build can't read the old one's state or speak the clients' protocol, with `restart transfer`, on Windows, and while recording inputs. Anything else that changed is applied to the players carried on (above). A new process that fails or can't start doesn't lead to a transfer: the old server takes its players back and runs on. In a hot restart, the old server sends its players on only once the new process has run for 3 seconds; if it fails first, the old server still has them. Players see the "Connecting to the server" screen for a moment and come back where they were. They don't see "joined the game" or "left the game", and nobody else does either.

What happens:

1. Each player's open screen is closed as if they had closed it, so what was on their cursor or in their crafting grid goes back into their inventory. Sleeping players are woken.
2. The world is saved: by the hot restart before it starts the new process, or by the restart itself when there's no new process.
3. Each player in the world, or still being configured, gets a `calcite:restart` cookie and then a transfer to the host and port they connected to, or to `restart-transfer-address` if it's set. The server keeps each connection open until the client has read the transfer and closed it, for up to 5 seconds, reading and dropping what the client sends meanwhile. A connection closed with input unread would be reset, which can lose the transfer before the client reads it.
4. They connect again and are authenticated as usual. The login then asks for the cookie. With a valid cookie, the player joins quietly, at the place and look they had, back on what they were riding.

What it needs:

- `accepts-transfers=true` in server.properties. With it off, the server would refuse players who come back by transfer, so each player is told to join again instead, with `restart-rejoin-message`'s text.
- Something must already be accepting connections at that address when the transfer goes out. A vanilla client connects once, straight away, and shows "Failed to connect to the server" if nothing answers. A hot restart's new process already holds the listening socket by then. A restart that [stops the server first](#restarts-that-stop-first) only transfers players when `restart-transfer-address` names a server that answers. Otherwise they get the message above.

Who gets the message instead of a transfer:

- players still logging in, because the login protocol has no transfer packet;
- players on a version older than 1.20.5, connected through a plugin that translates it, because those versions have no transfer packet;
- players connected through a plugin that translates their protocol version and can't take the connection up again, when a new process takes over, because they leave as the server freezes, before any transfer is sent;
- everyone, when `accepts-transfers` is off;
- everyone, behind a Velocity proxy (`velocity-forwarding=true`), because a transfer would take them around the proxy.

### restart-transfer-address

`restart-transfer-address` in calcite.properties is where players are sent instead of the address they connected to, as `host` or `host:port`. The port defaults to 25565, and an IPv6 address goes in brackets: `[2001:db8::1]:25565`. Set it when players should go to another server while this one restarts, such as a lobby, or when the address players type isn't one the server can send them back to. Before sending anyone there, a restart that [stops the server first](#restarts-that-stop-first) stops listening and then checks that the address accepts a connection, so an address that points back at this server fails the check instead of answering for a server that's stopping. The server starts again here whether or not the players went there. To move a server for good, use `stop`.

The server at that address needs the same `calcite-restart.secret` to let players in quietly. Without it they join as anyone does. Keep the two machines' clocks within a few seconds of each other.

### The cookie and the secret

The cookie holds a token with:

- the player's UUID;
- when it was made, and when it expires (60 seconds later);
- a random nonce;
- where the player was: dimension, position, look, and the UUID of what they sat on.

It's signed with HMAC-SHA256 under a 32-byte secret in `calcite-restart.secret` in the server's folder. That file is made the first time a restart needs it, readable only by the server's user (mode 0600), and kept from then on. Calcite won't use a secret file that other users can read. It says so in the log, and if you delete the file, the next restart makes a new one. Neither the secret nor a token is ever written to the log. With `record-inputs` on, the input recording holds the tokens sent, as it already holds the server's private key, so keep it as private as the secret.

A login asks for the cookie only when the player came by transfer and the server has a secret. A cookie is turned down if:

- its signature doesn't match;
- it has expired, or says it was made more than 5 seconds in the future;
- it was made for another player;
- it was used before (each token works once, and a hot restart carries the used ones over);
- it isn't a token at all.

When a cookie is turned down, the log says why and the player joins as anyone does. The cookie never replaces authentication: in online mode every player is still checked with Mojang's session server, and the cookie's UUID has to match the authenticated profile. It only decides whether the join is quiet, and where a player whose saved data has no place lands. Their inventory and everything else come from their saved data.

## Plugins across upgrades and rollbacks

If a binary update or rollback was interrupted, don't replace the executable by hand with an older build. It may not understand the swap journal and can refuse to start. Let a build that understands the journal finish recovery before downgrading; don't delete the journal, since the executable and the Wasmtime library may not match.

`upgrade` copies `plugins/` and `plugins-data/` into `backups/pre-upgrade-<from>-<timestamp>-plugins/` after the world backup and before it changes the program. Where plugins run as WASM, the release has been downloaded by then, to check them against its Wasmtime library. Each file is read back and checked against its SHA-256 once it's written, and `plugin-set.txt` in the folder lists every file with its SHA-256 and size. The copy is taken while the server runs, as the world backup is. Each plugin's own database, `plugins/<id>/plugin.sqlite`, and each SQLite database a plugin has open in its data folder are copied whole, with everything the plugin had saved by then. Any other file a plugin is writing at that moment can be caught part way. If the copy fails, the upgrade stops and nothing live has changed.

Nothing puts an upgrade's backups back for you. To go back, stop the server and put the world backup and the plugin backup back by hand, together, as one set: the world folder from `backups/pre-upgrade-<from>-<timestamp>/`, and `plugins` and `plugins-data` from `backups/pre-upgrade-<from>-<timestamp>-plugins/` in place of `plugins/` and `plugins-data/` (move the current ones somewhere else first). Putting back one without the other leaves plugin data that doesn't match the world. `upgrade` names both folders when it saves them.

Each install, update and removal with `plugin` (see [Installing plugins](guide/installing-plugins.md)) and each plugin update with `update --plugins` leaves a rollback point in `backups/`, in place of the one before it. `plugin rollback confirm`, and `update rollback` if Calcite hasn't been updated separately since, puts `plugins/` and `plugins-data/` back as one set at the restart, before any plugin loads. It checks the backup against `plugin-set.txt` first and refuses a damaged one. At the restart it copies what's there now into `backups/plugins-replaced-<time>/`, checks that copy, then swaps both folders in. If the old process still holds a file in either folder, it waits up to 20 seconds for it to let go. If a start stops with a folder moved aside for that, the log names where it is, and no plugin loads until it's back. A rollback never writes over an older `plugins-replaced` folder. Plugins' state from the old process isn't carried into the new one. If anything fails before both folders are in, it puts back what it moved, logs why, and the server starts with the plugins it had. Where it then can't remove its record of the rollback, no plugin loads on that start, and the next full start tries again. If it can't put them back, it logs where the copy is, no plugin loads on that start or after a hot restart until a full start, and the next full start finishes or undoes it. The build that starts after the rollback has to be one with this rollback; an older one leaves it for the next start of a build that has it.

With a plugin rollback marked, the restart is a full one on every system: players are disconnected and the server starts again. During a hot restart the old process could take the server back and run on with the folders swapped under it, so a hot restart that starts before the full one leaves the rollback waiting and says so. A plugin change records its rollback point before it changes any plugin file, so if the server is killed part way through one, `plugin rollback` still goes back to the set from before it. The upgrade backup above goes back by hand.

Plugin data written after the backup isn't merged into the restored set: it stays in the `plugins-replaced` folder. To get some of it back, stop the server, copy the files you need from `backups/plugins-replaced-<time>/plugins-data/<plugin>/` into `plugins-data/<plugin>/`, and start the server. Copy only files the restored version of the plugin can read, since a plugin may store its data differently from one version to the next.

## After a crash

### What a crash costs a player

With the settings as they ship, on Linux or macOS, a player in the world when the server crashes:

1. sees the game's "Reconfiguring" screen. The connection stays open, because the [supervisor](#the-supervisor-holds-the-connections) holds it, and chat is kept;
2. is back in the world about a second later, where the server had them a moment before the crash;
3. has lost at most about a quarter second of what they did, and no item comes back twice or goes missing.

Nobody has to rejoin, start the server again or repair the world. The crash report is in `crash-reports/`, and whatever crashed the server is kept out of the world until an operator lets it back.

It takes longer where players have just been over a lot of new land, as every chunk in the journal is written into the world and checked first. Players stay connected and see "Reconfiguring" till then. In one test, 26,592 chunks and 45,598 entity chunks took 18 to 27 seconds to put back. In another, 25,355 chunks and 50,128 entity chunks took 19 to 37 seconds. Both ran on four cores of a Core i9-13900K with btrfs. With 500 or more to put back, the console says how many there are, then about every 5 seconds how far it is. Let it finish: if it's killed, the next start does it again.

Measured with `src/rig/crash_guard.calx --shipped`: three players placing blocks, walking, filling a chest, renaming a pet and dropping items, the console setting a score and the time, and the server crashed 22 to 31 seconds in, 10 times each way. The last column is a kill -9 with the supervisor and the journal off, which save as vanilla does, 20 runs with the last save 20 to 35 seconds before the kill. Vanilla autosaves every 5 minutes, so it can lose up to that. Median / worst, in seconds:

| | Panic on the server thread | Panic in a mob's tick | kill -9 of the server | kill -9, as vanilla |
| --- | --- | --- | --- | --- |
| Back in play | 0.93 / 1.54 | 1.02 / 1.76 | 0.64 / 0.93 | Disconnected |
| Server running again | 0.55 / 0.95 | 0.63 / 1.12 | 0.26 / 0.45 | When something starts it |
| Longest without a packet | 0.41 / 0.61 | 0.55 / 0.81 | 0.45 / 0.75 | |
| **Rolled back** | | | | |
| Blocks placed | 0.0 / 0.2 | 0.1 / 0.2 | 0.0 / 0.1 | 7.5 / 9.4 |
| A chest a player fills | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 6.5 / 9.7 |
| A player's place | 0.1 / 0.2 | 0.2 / 0.2 | 0.2 / 0.3 | 28.2 / 34.6 |
| A player's inventory | 0.0 / 0.2 | 0.0 / 0.2 | 0.0 / 0.0 | 27.7 / 34.2 |
| A pet's name | 0.0 / 0.0 | 0.0 / 0.1 | 0.0 / 0.0 | 27.5 / 34.0 |
| Dropped items | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 27.3 / 33.8 |
| A score | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.1 | 28.1 / 34.6 |
| The time | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 | 25.7 / 32.2 |
| Items duplicated or lost | None | None | None | 15 to 25 of 36 duplicated |

A rollback runs from when the player saw the action take (the block appear, the chest slot fill, the pet's name change, the console answer) to the crash. An action still on its way to the server when it crashed never showed, so it isn't counted. In every run all three players stayed connected, `calcite --check-world` found nothing wrong and a crash report was written. In the mob's runs the journal brought the mob back and the new server took it out as it loaded.

What each part does, and how to turn it off, in calcite.properties:

| Part | What it does | Turned off |
| --- | --- | --- |
| [Supervisor](#starting-again-after-a-crash) | Starts the server again after a crash, and writes the report for a kill or a hang | `crash-guard=false`: a crash ends the process, as vanilla's does, and the parts below that need it go too |
| [Holding the players](#players-through-a-crash) | Keeps each player's connection through the crash | `crash-keep-players=false`: everyone is disconnected and joins again once the server is back |
| [Rescue journal](#the-rescue-journal) | Keeps the last quarter second of play | `rescue-journal=false`: a crash loses what vanilla's does |
| [Hang guard](#hangs) | Kills a server that stopped ticking, and starts it again | `crash-hang-seconds=0` |
| [Crash-loop guard](#crash-loops) | Leaves the server stopped after 3 crashes in 10 minutes | Can't be off. `crash-loop-limit=100` comes closest |
| [Quarantine](#the-crash-report-and-the-quarantine) | Keeps what crashed the server out of the world | No setting. `quarantine release <id>` lets one thing back |
| Messages | Tells held players they're held and why they're back | Off by default. `crash-messages=true` turns them on |

Unlike vanilla:

| | Vanilla | Calcite |
| --- | --- | --- |
| After a crash | The process ends. Something else has to start it again | The supervisor starts it again, in about a second |
| Players | Disconnected. They join again once the server is back | Held, and back in play in about a second |
| Lost to kill -9 or the out-of-memory killer | Blocks about 10 seconds, everything else since the last autosave, up to 5 minutes | About a quarter second |
| Lost to an exception on the server thread | Nothing: it saves the world after the exception, from whatever state the exception left it in | About a quarter second. Nothing is saved from the world the crashed thread was changing |
| Items moved into a chest before a kill -9 | Come back in both places | Where they were, once |
| What crashed it | Loads again at the next start, often crashing it again | Quarantined |

### The rescue journal

Calcite keeps a rescue journal, so a crash loses a fraction of a second of play instead of everything since the last autosave, and items never come back in two places or in none. This is a deliberate improvement over vanilla.

Every quarter second, at the end of a tick, the server writes what changed to `rescue/<level-name>/` in the server's folder, beside the world rather than inside it. Where `level-name` is a path, ends in a `.` or a space, or holds a character Windows doesn't allow in a name, such as `:`, the folder is `rescue-paths/<SHA-256 of level-name>/` instead. Read `rescue/<level-name>/` below as that folder for such a world. What's written is all as that one tick left it:

- players: place, inventory, ender chest, XP, effects and what they ride, with their advancements and stats every 30 seconds;
- `level.dat`, and the saved data that changed: scores, maps, command storage, raids, the border, the time and the rest;
- every chunk changed in play: blocks placed or broken, chests and other block entities changed;
- the entities around each player, those that moved from one chunk to another, and every loaded entity every 10 seconds.

Each write is one batch with a checksum, synced to the disk. Because a player and the chest or the dropped items they handed items to are in the same batch, a crash brings them back together. On a busy server or a slow disk a write can come a few seconds later, as it waits until everything it needs can go in one batch. Every normal save of a player or the world's data goes into the journal before it reaches its file, and each dimension's entity saves are logged to a journal of their own first, so the journal is never older than the world. The world folder itself is written exactly as vanilla writes it. A clean stop removes the journal, and so does a hot restart once its save is on the disk. If anything couldn't be saved, the stop keeps the journal and says so in the log, and the next start recovers from it. With `sync-chunk-writes=false`, a chunk stays in the journal until the region file it was saved to is on the disk. If the disk can't take that file, the log says so and the journal stays. A hot restart that finds this out only once the server is frozen fails. Otherwise a restart [stops the server first](#restarts-that-stop-first), and the start puts back what the journal has. Check the disk before you restart.

The next start, before the world is read, puts the journal back into the world if every batch in it reads back cleanly: the checksums, every file and chunk parsing, each player's file being theirs, each chunk being where it says, this server's data version, and the world's `level.dat` being one the journal saw, so a world restored from a backup isn't written over. A last batch that the crash cut off is left out. If a file can't be read or written, as when the disk is full, another program has the file open on Windows or the server has no permission, the server puts back what it had changed and tries again for five seconds. If another program has the file open on Windows, it tries for a minute, and the log says at once which file it waits for: closing that program is enough. Then it stops, and the journal stays. The log names the file and the reason, and on a full disk says about how many MB are missing. There are two ways to go on. Free some room, or fix what's in the way, and start the server again: everything comes back. Or, if the log says that the world is as it was last saved, move `rescue/<level-name>/` somewhere else and start without the journal: what happened since the last full save is then lost. A file whose name is too long for the disk could never be saved in the world either, so it's left out and named in the log, and everything else comes back. So is a chunk with more than 128 MiB of data in it, as the server can't read one that large: it's put back as an older record in the journal has it, or stays as it was last saved if there's no such record or the save is newer. Entities always come back from the record, as their saves don't say when they were made. The log says which. If `level.dat` can never be read again, put an older copy in its place, such as one from a backup. The journal is usually newer than that one, so it is then moved away as below, and what happened since the last save is lost. If anything is wrong with the journal itself, or something doesn't read back as it was written, and no earlier start had begun applying the journal (below), the whole journal is moved to `rescue/<level-name>/refused-<time>/`, an error is logged, and the server starts from the world as it was last saved. Anything it had already changed is put back first. If something can't be put back, as on a full disk, or the start is cut off part way, as by another crash, the journal stays and the next start goes on with it. The server doesn't start until all of it is applied, so if the disk is full, make room on it and start the server again. Leave the rescue folder where it is then: without it the world may be incomplete. If the world's folder is empty, the journal is moved to `refused-<time>/` too, and the server makes a new world. If the folder's disk just wasn't mounted, the old world is still on it. Stop the server and mount the disk. If there are `.bin` files in `rescue/<level-name>/` itself, they're the new world's: move them somewhere else first. Then move the files in `refused-<time>/` back to `rescue/<level-name>/` and start the server again. Files and region files the journal replaces are copied first to `replaced/` in `rescue/<level-name>/recovering-<id>/`, which becomes `rescue/<level-name>/applied-<time>/` once the recovery is done, and the last 3 applied journals are kept. Chunks come back without their light, which is worked out again as they load. The log says what came back:

```
Recovered from an unclean stop with the rescue journal: 3 players, level.dat, 7 saved data files, 3 advancements and stats files, 9 chunks and 105 entity chunks, as of tick 800. What they replaced is in ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

A chunk saved after the last batch is put back to that batch, so it matches the players. When the [supervisor](#starting-again-after-a-crash) starts the server again, the line names the crash report.

Where a plugin keeps the world's chunks or entities in a storage of its own, the journal is written back through that storage in steps a later start can finish. Before the first change, the server writes `rescue/<level-name>/recovering-<id>/attempt.bin`, which names the level, the world, whether each region folder goes through the plugin's storage, and each journal being applied with its size and SHA-256, and what each change replaces is copied first to `replaced/` beside it. If the storage can't be opened, or a write, a flush or a read-back fails, nothing is put back: the journal and the copies stay, the log says the journal couldn't be applied in full and why, and the server doesn't start, on purpose, so the world is never played part way between its last save and the journal's. Check that the plugin is installed and loads and that its storage can be reached, then start the server again: the next start applies the journal again. It goes on only through the same storage, so a start without that plugin changes nothing and doesn't start either. A chunk or entity record the storage can't read is written over with the journal's, as one that reads is, with no copy kept, and the log names it. Once everything reads back, `recovering-<id>/` becomes `applied-<time>/`.

Don't edit the records in such a storage while the server runs, or after it stopped with a journal left. If something other than the server changes a record there, as an edit by hand in a database can, the server doesn't write over it. The server's own changes to that record stay in the journal, the log names the world and the record, and the server can't start again while they're there. The log of a start that stops for this names the record too. There are two ways out. To save the server's changes, put the record back as it was, its revision included: a running server tries again within about 30 seconds, and a stopped one as it starts. To keep the other change, stop the server and move `rescue/<level-name>/` aside. After a clean stop that loses only what the storage hadn't taken. After a crash it loses everything since the last save.

If such a storage can be reached but refuses to save a record at each start, the server doesn't start, and nothing is lost. The log names the record, why it's refused and a file. Get the plugin to take the record if you can, and start the server again. If you can't, make an empty file `leave-out-refused` in `rescue/<level-name>/` and start the server. It then goes on without the records the plugin refuses, applies everything else and names each one it left out in the log. What the journal has of them is kept in `rescue/<level-name>/left-out-<time>/`, but nothing puts it back later. In the world, the chunk, entities or points of interest in such a record stay as the storage last had them, so newer changes to them are missing. If the storage never had them, they start over: the chunk is generated again, without anything built in it. A chunk can then be older than the players and entities around it, and items can be there twice or be gone. The file counts for one start: the server removes it once the recovery is over, also if nothing was left out. The server still doesn't start, leaves nothing out and keeps the file if the plugin refuses more than 64 records, crashes or doesn't answer, if something else changed a refused record, or if the `left-out-<time>/` folder can't be written.

If a start before this one began applying the journal, so it may have changed the world, and the journal can't be applied now, because one of its journals is gone or changed, the world's `level.dat` isn't one the journal saw, or the server's data version changed, nothing is moved or set aside either, and the log says what's wrong. To start the server, put back the journals that start was applying, unchanged, or restore the world's folder, the plugin's storage and `rescue/<level-name>/` together from one backup. Leave `recovering-<id>/` where it is: it's how the next start knows the world may be part way to the journal's. Only if the backup has no `rescue/<level-name>/`, and you restore the whole world and the plugin's storage from it, move that folder aside: nothing in the world is part way then.

Any journal of a set may hold some chunk's newest record, so the journals are let go of together. Before moving the first, the server writes `rescue/<level-name>/retiring.bin`, which names each journal with its size and SHA-256 and where they go, and it removes the file once the last is moved. A start that finds it finishes moving those journals before anything else and logs that it did; a journal changed since is kept and recovered like any other. A journal that can't be moved is removed, and the log says so. If `retiring.bin` can't be read or is another world's, the server doesn't start and moves nothing. If a journal it names can't be read, or can be neither moved nor removed, the server doesn't start: the journals already moved stay moved, `retiring.bin` stays, and the next start finishes the rest. Either way the log says what to do.

For any world, with or without such a plugin, the server doesn't start and changes nothing while `rescue/<level-name>/` is there but can't be read, so a journal in it is never taken for gone: make it a folder the server can read, then start it again. Nor does it start while that folder holds a `recovering-<id>/` begun for another world, as when the folder was copied from another server: start that world first so its recovery finishes, or restore this world's folder, with its storage, and `rescue/<level-name>/` together from one backup.

Look for “The rescue journal in … couldn't be applied in full” in the startup log. Before retrying, check that `level-name` and the server version match the ones that wrote the journal. If it says instead that everything that can be put back is in the world but the last step failed, start the server again.

If the original storage is gone for good, restore a matching backup if you have one. As a last resort, with the server stopped, back up the world and any remaining plugin storage, then move the entire rescue folder named in the log (usually `rescue/<level-name>/`) aside. This skips recovery; it does not make a missing provider load. If the world can open without the journal, it may start partway between the last save and what the journal kept. Starting play in that state cannot be undone by putting the folder back.

| Setting (calcite.properties) | Default | What it does |
| --- | --- | --- |
| `rescue-journal` | `true` | `false` turns the journal off, and a crash loses what vanilla's does |
| `rescue-interval-ticks` | 5 | Ticks between the journal's writes, from 1 to 1200. 5 is a quarter second |
| `rescue-journal-max-mb` | 256 | Size in MiB past which the journal is compacted to each file's and chunk's last copy, from 16 to 65536. Until that's done it can take about twice as much on the disk, and more if it fails |

If the disk can't take the journal for a while, such as when it's full, the server goes on and says so in the log, with the reason. What's missing is kept in memory and tried again, after a second at first and every 30 seconds in the end, and the log says when it's written. Until then chunks and players' files aren't written to the world either, so a crash loses what came since, and `save-all` says it couldn't save. A player's file that can't be written is tried again the same way and holds up nothing else.

If you stop the server meanwhile, it saves the world without the journal. It first leaves an empty file in the world folder, `rescue-past-…`, which tells the next start that the journal is older than the world. Leave it there: the next start removes it.

Once the journal hasn't taken anything for 5 minutes while changes wait for it, or 256 MiB of them wait, the server stops waiting for it and saves the world without it, as with `rescue-journal=false`. A crash then loses what isn't saved yet. The same empty file goes in the world folder, and the old journal stays until the whole world is saved. After that a new journal starts by itself, and the log says each of these steps. If the world can't be saved either, as on a full disk, its chunks and entities wait in memory and are tried again. Past 512 MiB in all the oldest are lost, and the log names each one, so make room before that. If chunks were lost and never saved again, a new journal starts only after you stop and start the server. Until a new journal starts, a restart [stops the server first](#restarts-that-stop-first).

What it costs, measured with 20 bots walking and a few chunks changing every second: at the default quarter second, about 110 KiB/s written and 3.5 syncs a second; at a second (`rescue-interval-ticks=20`), about 45 KiB/s and 1 sync. Each write takes the server's tick about a millisecond at the default with 20 players, and about 5 at a second, where it holds more. With 100 players in 8 places it's about 2.8 MiB/s and 4 syncs a second at the default, and each write takes about 3 milliseconds of a tick. Chunks are saved to the world when vanilla saves them, and each is written to the disk once the journal's next write is, most often within a quarter second, so the world is never ahead of the journal.

### What a crash loses

| What | Lost in a crash, at most |
| --- | --- |
| Players: place, inventory, ender chest, XP, effects | about a quarter second |
| Advancements and stats | 30 seconds |
| `level.dat` and saved data | about a quarter second |
| Blocks and block entities changed in play, chest contents among them | about a quarter second |
| Entities near a player, or that moved between chunks: pets, dropped items, item frames, minecarts | about a quarter second |
| Other entities' place and state, such as a mob wandering inside its chunk | 10 seconds |

A write comes later when more chunks have changed than a tick has time to copy, or when the last two aren't on the disk yet. With 100 players, 99 of 100 writes came within 6 ticks (0.3 seconds) of the one before, and within 8 (0.4 seconds) while all of them were joining. The longest gaps come from the disk: on a machine busy with other work, one write took 3 seconds. An autosave hardly makes them longer, as the journal goes on while its files are written. With a third of the time to copy, to stand in for a slower machine, 99 of 100 came within 7 ticks, and within 10 while joining, and the longest gap was 17.

With `rescue-journal=false` a crash loses what vanilla's does: blocks about 10 seconds, everything else the time since the last autosave (up to 5 minutes), and items moved into a chest in the last minutes come back in both places. The measured numbers, with and without it, are in [What a crash costs a player](#what-a-crash-costs-a-player).

### The crash report and the quarantine

When the server panics, or crashes on a signal such as SIGSEGV or SIGABRT, a thread of its own runs before it ends:

1. It writes `crash-reports/crash-<time>-server.txt` in vanilla's layout and logs `This crash report has been saved to: <path>`. The description and category say what the server was doing: "Ticking entity" with the entity's UUID and place, "Ticking block entity" with its place, "Executing command block", a block, fluid or random tick, a function, or a command and who ran it, with the level. The exception is the panic's message and the Calx stack trace as Java's `at` lines.
2. It lets the saving threads finish what the server had already handed them (players, `level.dat`, saved data, chunks, entities, points of interest), for up to 7 seconds. Nothing is saved from the world the crashed thread was changing, since it may be half changed. Vanilla saves the whole world after a crash; Calcite doesn't, on purpose.
3. It quarantines what the report names, and the server ends with status 101.

Vanilla loads what crashed it again at the next start, and crashes again. Calcite keeps it out:

| What crashed | At the next start |
| --- | --- |
| An entity | Not loaded. Its data is saved to `debug/quarantine/entity-<uuid>.nbt` and the removal is logged |
| A block entity | Loaded, but doesn't tick |
| A block, fluid or random tick | Dropped at that place |
| A command block | Doesn't run |
| A function | Doesn't run |

The list is `calcite-quarantine.json`, beside `server.properties`. It stays across restarts and new builds until an entry is released:

- `quarantine list` lists it, each entry with its number.
- `quarantine release <id>` takes an entry off. A released entity is put back from its saved data, once its chunk is loaded (`forceload add`, or a player nearby).

Both need permission level 4, as `stop` does. A command a player or the console typed isn't quarantined; the report says who ran it.

A kill -9, the out-of-memory killer, or a crash before the world starts loading doesn't run that thread. A server started with `--after-crash <report>`, as a supervisor starts it, quarantines what the report's `while:` lines name.

### Checking the world's files

```
calcite --check-world <folder>
```

reads every file of the world in `<folder>`, the folder that holds `level.dat`, and prints a line for each one that doesn't read, then a summary. It ends with status 1 if any file didn't read, 0 if all did. It checks:

- region, entity and POI files: the header, where each chunk is, that no two chunks share space, and that every chunk reads and is the chunk its place says;
- `level.dat`, player data and saved data, `.dat_old` copies included;
- advancement and stats files.

It changes nothing and doesn't lock the world. Run it with the server stopped: a file the server is writing at that moment can read as missing. Temporary files that a save left behind (`*.tmp`) are counted but aren't problems.

### Repairing the world's region files

```
calcite --repair-world <folder>
```

repairs the region, entity and POI files of the world in `<folder>`, the folder that holds `level.dat` or `level.dat_old`. Run it with the server stopped, as the user that runs the server: changed files belong to whoever runs the command.

**What it does.** It takes the world's `session.lock` while it runs and stops if another server holds it. It refuses a folder without `level.dat` or `level.dat_old`, and a world kept by a storage plugin, saying which plugin. It skips `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (where a storage conversion keeps the old files), its own `repair-backups/` folder, which `--check-world` also skips, and linked files and folders, and prints a line for each link it skips. Kept chunks keep their saved times and are written again from the first sector after the header, which compacts shared sectors and unused space. A chunk whose bytes are in its `c.X.Z.mcc` file keeps that file and its stub is rewritten; a `c.X.Z.mcc` file of the region that no kept chunk uses is removed.

**What it drops.** It drops a chunk whose header entry points into the header, past the file or at no sectors, whose stream is truncated or doesn't inflate, whose compression is unknown, or that doesn't read as NBT of its kind. A chunk that says it belongs elsewhere is dropped only when the chunk it claims to be is also in the file with the same data; if the data differs, it is kept with a warning.

**What it keeps.** A readable chunk whose saved position is wrong or missing is kept with a warning. A chunk over 128 MiB is kept with a warning.

**Where the backup is.** Before a rewrite that drops a chunk or removes an external file, the original region file and any removed `.mcc` file are copied, synced and kept in a dated folder under `repair-backups/`, and the command prints that folder's path. Changed region files are replaced in one step and keep their file mode.

**Putting a backup back.** Stop the server. Copy the region file from `<folder>/repair-backups/<date>/` back to its old path in `<folder>` (for example, `dimensions/minecraft/overworld/region/r.0.0.mca`), and copy back any `.mcc` files from the same folder. Putting a region file back also undoes everything built in that region since the repair. Start the server again.

The command prints a line for each dropped or kept-with-warning chunk, removed file, skipped link, backup folder, repaired or compacted file and failure, then a summary that counts repaired and compacted files apart. It ends with status 1 if a file couldn't be read, listed or written, if a file isn't named `r.X.Z.mca`, if the folder isn't a world or is locked, or if a storage plugin keeps the world, and 0 otherwise.

## Starting again after a crash

Vanilla ends when it crashes, and whatever started it has to start it again. Calcite starts itself again. With `crash-guard=true`, the default on Linux and macOS, the process you start is a supervisor: it runs the server as a process of its own and starts it again after a crash. It keeps its process ID the whole time, so PID 1 in a container, a systemd service or a terminal goes on waiting on it, and it is the [holder](#the-holder) for hot restarts.

On Windows there's no supervisor. A crash ends the process you started, and whatever started it has to start it again. `crash-guard=true` only has the server start again [after a restart](#restarts-that-stop-first) there.

- **Signals** go through it: SIGTERM, SIGINT and SIGHUP stop the server, SIGUSR2 restarts it, and the supervisor ends with the status the server stopped with.
- **The console** is the server's, as before. The supervisor writes the server's standard error on to its own, and keeps the last 256 KB of it.
- **`--pidFile`** gets the supervisor's process ID, since that's the one that stays.
- **Full restarts** that `upgrade`, `update --plugins` and `plugin rollback` make go through it too: it keeps the port, waits for the old server to end and starts the new one, and players join again.

### When the server crashes

A crash is the server ending without `stop` or a stop signal: a panic, an abort, a kill -9, the out-of-memory killer, or the [hang guard](#hangs). The supervisor then:

1. writes a crash report in vanilla's layout to `crash-reports/crash-<time>-server.txt`, and logs `This crash report has been saved to: <path>`. For a panic, the report has the panic's message and the Calx stack trace as Java's `at` lines, in the exception and in the `-- Head --` part. For a signal, it says which, with the last 20 lines the server wrote to standard error. Both have the details the server last sent, every 5 seconds: the player count, the data packs, the feature flags and the seed. A report the server wrote itself is used as it is: its crash keeper writes one for a panic or a crash on a signal it catches ([The crash report and the quarantine](#the-crash-report-and-the-quarantine)), and its watchdog one for `max-tick-time`;
2. logs `**** The server crashed (<how>). The crash report is at <path>`, with how many crashes that makes;
3. starts the server again. The new server logs that it was started after a crash, and where the report is.

Players stay connected through it: see [Players through a crash](#players-through-a-crash). With `crash-keep-players=false` they're disconnected and can join again as soon as the server is back, and with `crash-messages=true` each player who joins in the 2 minutes after the restart gets `crash-message-back` in chat. A crash while the server is stopping isn't followed by a start. The supervisor writes the report and ends with status 1. The same goes for a crash or a hang after `stop` or `/stop` was typed on the console and before the server ran it, as when a hosting panel types `stop` while the server hangs. After a typed `stop`, the hang guard watches the server even with no players in play. One still starting is watched from when `stop` was typed or its start last went a step further, whichever is later, so a slow start that keeps going finishes and then runs the stop. The next start recovers the world from the rescue journal, as after any crash.

The new server puts back what the [rescue journal](#the-rescue-journal) kept before it reads the world, so a fraction of a second of play is lost.

### Panics that don't crash it

Some panics fail only the one thing they were in, and the server goes on. That's where the code that panicked can't have changed anything else:

| Where | What happens |
| --- | --- |
| Reading a chunk from its region file | The chunk's bytes are copied to `debug/quarantine/<dimension>/<x>.<z>.chunk` and kept in the region file: it's generated in their place but never saved over while the server runs. Vanilla saves the generated chunk over a chunk it can't read. |
| Encoding a chunk to save it | It isn't saved this time, and is saved again at the next save |
| Generating a chunk | Small jobs are tried once more. Otherwise the chunks the job had are air and aren't saved, so the next start generates them again |
| Reading a player's packet | That player is disconnected with `Internal Exception` |
| Encoding packets for a player | That player's connection is closed |
| Parsing a command | The sender gets "An unexpected error occurred while trying to execute that command" |
| Lighting chunks | The dimension's light starts again and lights every loaded chunk anew; until then chunks keep the light they had. Chunks saved in between are saved unlit, and are lit again when they next load. |
| Asking plugins about a hit or a heal during a plugin's [live call](plugins/live-instance.md) | The hit or the heal goes on as if no plugin had been asked |
| Running an AI agent's player | The player leaves the game and its agent is told. After 20 times, agents' players can't join until the server restarts |

Each writes a report to `crash-reports/contained-<time>-<where>.txt`, or for a chunk to `debug/`, and logs where it is. More than 20 of them in a minute in one place is a crash, or more than 3 in light. A panic anywhere else is a crash.

### The supervisor holds the connections

With `crash-keep-players=true`, the default, the supervisor also holds the server's port and every player's connection. It accepts each connection and passes it to the server over a private local socket, and passes the server's bytes back. The server still does the encryption and compression. The supervisor reads a copy of what each client sends, which is little, so it knows where each packet ends and where both directions' encryption is. It never decrypts what the server sends. RCON, the query port and the management server stay the server's own.

It costs little. With 8 players walking with view distance 10, the supervisor used about 0.12 % of a core per player, and a server list ping took 13 to 17 µs longer.

Hot restarts go through the supervisor too: the old server hands the new one its local connections, as it handed sockets before. A client that stops reading during one has what the server sends it wait in the supervisor rather than in the server. If the new process refuses the handoff, the players are sent back through the supervisor's port by transfer, or told to join again.

`crash-keep-players=false` has the server listen on the port itself, and a crash disconnects everyone. It's also off while the server records its inputs (`record-inputs`), and wherever `crash-guard` is off.

### Players through a crash

Because the supervisor holds the connections, a crash takes nobody's with it. Vanilla can't do this: a crash disconnects everyone. When the server crashes, the supervisor:

1. asks each player in play back to configuration, the way a server does to send new registries. The client shows its "Reconfiguring" screen, clears its world and keeps its chat. A server that's writing a core dump has its players held as soon as the dump starts, not after it;
2. keeps those clients alive with keep-alives while it writes the report and starts the server again, as long as that takes;
3. once the new server has ticked, hands it each one. The new server configures them again and logs them in from their saved data, without join or leave messages.

Players see a loading screen for about as long as the server takes to start, then they're back in the world where the server last saved them. With `crash-messages=true` they also see `crash-message-held` over the hotbar as they're held, and `crash-message-back` in chat once they're back. Measured with two players in a flat world, they were back in play 0.8 seconds after a kill -9, 1.3 seconds after a panic and 2.2 seconds after an abort. A hang takes longer, as the hang guard's SIGQUIT has the system write a core dump first: 23 to 53 seconds here, on a busy machine, with a keep-alive every 10 seconds meanwhile.

Some connections can't be held, because the client is partway into something that can't be restarted:

| Connection | What happens |
| --- | --- |
| In play | Held, then logged in again |
| Logging in or configuring, the server hasn't answered yet | Handed to the new server as a new connection |
| Logging in or configuring, the server has answered | Told `crash-message-rejoin` and closed. The player can join again at once |
| Through a plugin that translates the client's protocol version, the server has answered | Closed without a message, as the supervisor doesn't know that version's packets. The player can join again at once |
| Server list ping | Answered from the last status the server sent while no server is up |
| Connecting while no server is up | Waits, on the client's login screen, until the server is up |

If the server crashes `crash-loop-limit` times and is left stopped, everyone held is told `crash-loop-message` and disconnected. A player held through 3 crashes without getting back into play is let go.

A hang also counts as a crash. The hang guard kills a hung server after `crash-hang-seconds`, 25 by default. Clients have heard nothing from the server for that long, and give up after 30 seconds, so keep it below 28. Only a slow machine with heavy plugins converted from Paper may need 60, so that a long save isn't cut off by the restart, though players can lose the connection meanwhile.

If a hot restart's new process dies after it took the players over, the supervisor holds them the same way, and the old server, which takes the server back, configures them again and logs them in. Players whose protocol version a plugin translates are disconnected here too.

### Crash loops

If the server crashes `crash-loop-limit` times within `crash-loop-minutes`, 3 in 10 by default, the supervisor stops starting it. It keeps running instead of ending, so a container or a service manager doesn't restart it in a loop. It:

- writes `crash-reports/crash-loop-<time>.txt`, which lists the reports;
- listens on the server's port, where the server list shows `crash-loop-message` and each login is turned away with it. By default that's "The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/." This can't be turned off, since nobody can join, but the words can be changed;
- starts the server again on SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`), with the count reset;
- ends with status 1 on SIGTERM, SIGINT or SIGHUP.

### Hangs

A server that hasn't ticked for `crash-hang-seconds`, 25 by default, while players are in play, is killed: SIGQUIT first, so the system can keep a core dump, then SIGKILL 2 seconds later, or up to a minute later while the system is writing the dump. Its report is "Watching Server", as the watchdog's is, and it's started again like any crash. A second before the SIGQUIT, the supervisor asks the server what it's doing, for the report. If the SIGQUIT is already due when the supervisor starts watching, as when `stop` is typed to a hung server with no players in play, it asks then, and the SIGQUIT waits up to a second for the answer. Clients give up on a server after 30 seconds of silence. A hot restart tells the supervisor it may take up to 150 seconds, so a slow save isn't taken for a hang. So does `save-all flush`, and the save of a plugin's world before it's unloaded or a snapshot is taken of it, but a tick that saves is still stopped after `max-tick-time`, 60 seconds by default. With no players in play, or with `crash-hang-seconds=0`, hangs are left to `max-tick-time`, as in vanilla. After `stop` or `/stop` is typed on the console, a hang ends the supervisor instead, with no players in play too: see [When the server crashes](#when-the-server-crashes).

The report says where the server was stuck, and so does the one `max-tick-time` writes:

- After the exception come the calls the server's thread was in, the innermost first, each with its file and line. A plugin's calls are among them.
- "Server thread" says what it was working on, such as an entity, a command or a plugin, and how much processor time it used while it was looked at. Next to none means it was waiting.
- "Chunk generator" and "Light and entities" say what each dimension's threads had left to do, and what its chunk reads and saves were waiting for.
- "Calcite" has the version and build, memory, threads, the settings that affect speed, distances, changed chunks, who was playing where, and the plugins.
- "Thread Dump" has every thread's calls.

You can post the report in public. Calcite puts no player's address in it, no path outside the server's folder, and only the name of a command somebody typed. It does have the players' names and where they were, the world's seed, as vanilla's reports have, and in the supervisor's the last lines the server or a plugin wrote to standard error. If the names of the calls don't come within the second, the report has those of the server's thread as places in Calcite's files instead, with the build ID that's needed to look them up.

### Crash settings

In calcite.properties, read when the server starts and again before each start after a crash:

| Setting | Default | What it does |
| --- | --- | --- |
| `crash-guard` | `true` | `false` runs the server in the process you start, as vanilla does, with no restart after a crash. On Windows, `restart` then stops the server without starting it again. Read only when the process starts |
| `crash-loop-limit` | 3 | How many crashes within `crash-loop-minutes` stop the server being started again, from 1 to 100 |
| `crash-loop-minutes` | 10 | The minutes those crashes are counted over, from 1 to 1440 |
| `crash-hang-seconds` | 25 | How long the server may go without a tick while players play before it's killed and started again, from 3 to 600. 0 is off |
| `crash-messages` | `false` | Tells each player who joins in the 2 minutes after a crash restart, or a hang's, that the server restarted after a crash |
| `crash-message-back` | `The server restarted after a crash.` | What `crash-messages` tells them |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | What the server list and logins say while the server is left stopped. `{count}` and `{minutes}` are filled in |
| `crash-keep-players` | `true` | The supervisor holds the port and the players' connections, and keeps players through a crash ([above](#players-through-a-crash)). Read only when the process starts |
| `crash-message-held` | `Back in a moment` | With `crash-messages`, what players see over the hotbar as they're held through a crash |
| `crash-message-rejoin` | `The server restarted. Join again.` | What a player who was still joining when the server crashed is told. Always shown |

### Docker and systemd

Keep `restart: unless-stopped` or `Restart=on-failure`. The supervisor handles crashes itself. It ends only when the server stops, with the server's status, or with status 1 when it's told to stop while it's left the server stopped. Give `docker stop` time to save, as before: `--stop-timeout 60`.

As Java does, Calcite raises its limit on open files as far as the system lets it. If that's still under 4096, the log warns of it as the server starts. Raise it with `LimitNOFILE=` in the systemd unit, or with `docker run --ulimit nofile=`.

## Several servers behind one port

With a `network.toml` beside it, the process you start runs several servers behind one port ([How a network of servers works](network-design.md)). It holds the port and starts a supervisor for each server, so what this page says goes for each of them on its own. This is what's different:

- **SIGUSR2** to the process you started does what `restart` does in its console: every server that runs restarts, one after another. It also starts the servers that ended by themselves, such as one that crashed too often. One you stopped stays stopped, and one that's asleep stays asleep. SIGUSR1 does nothing.
- **SIGTERM, SIGINT and SIGHUP** stop every server. The process ends once they have.
- **A server that crashes too often** ends, and the others go on. `start SERVER`, `restart` or SIGUSR2 starts it again. Until then, if it's the entry, who joins is told that the server is closed.
- **A server that has to [stop first](#restarts-that-stop-first)** is started again by its supervisor. Its players go to the entry. If it's the entry itself, they're told to join again, and who joins meanwhile waits until it's up.
- **`update`** installs the new build for every server, as they share one program. Typed in the network's console it goes to the entry, or to the first server that's up if the entry isn't. Typed to a server or in the game, it goes to that one. That server restarts first, and once it runs the new build the others restart too, one after another. If the new build doesn't start, they stay on the one they have. The process you started, which holds the port, goes over to the new build last. It stays the same process, and nobody is disconnected. If the new build can't take over from it, the log says so, and it stays on the old one until you stop the network and start it again.
- **`upgrade`** also changes the program for every server, but checks the plugins and backs up the world of only the server you typed it to. Back up the other servers first. Afterwards, stop the network and start it again, so that all of them move to the new Minecraft version.
- **`auto-update=apply`** is refused in a network, as one server would change the program under the others.
- **The log.** What the network says itself, such as a crash or a restart, is in `logs/latest.log` beside `network.toml`. Each server has its own log in its folder.
- **The status it ends with** is 0 after a stop. If the servers ended by themselves, it's the status of the last one that did, and if none could be started, it's 1.

## Keeping the world in a storage plugin

Chunks, entities and points of interest are in vanilla's region files unless a storage plugin keeps them. Put the plugin in `plugins/` and grant it `providers` and `dynamic_worlds` in `plugins/capabilities.toml`. Then either start a new world on it or move the one you have.

| Setting (calcite.properties) | Default | What it does |
| --- | --- | --- |
| `world-storage` | `anvil` | What keeps a world that's made at this start: `anvil` for vanilla's region files, or a storage plugin's ID. A world that exists already stays where it is, and the server warns if that's somewhere else |

To move a world, stop the server, make a backup and start it once with `--convert-storage <plugin ID>`. `--convert-storage anvil` moves it back. The server copies every record, reads all of them again and compares them, and only then uses the new ones. If it stops before that, the world is as it was, and the next start with the flag begins again. The log says how far it is and what it came to.

- You need room for the world twice. The old files stay in each dimension's `storage/` folder, Anvil's in `storage/anvil/`. Delete them once you're happy with the world.
- Worlds that plugins made stay where they are.
- The world has to be one this version has opened before, and `rescue-journal` has to stay on.
- The log lists and counts damaged records that the server skips. If a read fails or a region file cannot be opened, the conversion stops.
- While a plugin keeps the world, a restart is always a full one: players are disconnected, and the plugin has to be there for the server to start. Vanilla and tools that read region files don't see the chunks until you move them back.
- Before you go back to an older Calcite, stop the server normally and check that the log doesn't say that saves are still in the rescue journal. If some are, a version before 1.2 may stop as it starts and report a `truncated section value`. Nothing is damaged then. Keep the `rescue/` folder and start the newer version again.

## Deep sleep

With `deep-sleep=true` in `calcite.properties`, the server shuts down while nobody is online and starts again when somebody joins. It's off by default. It's meant for machines that run many servers: on a new world, a server that was only paused (`pause-when-empty-seconds`) kept about 120 MB of memory, and one asleep on Linux under 0.1 MB. A server asleep on Linux uses no processor time at all until somebody connects. If `execveat` is unavailable, Calcite tries to start itself again through `/proc/self/exe`. On macOS, or if the system blocks the restart or `memfd_create`, the whole supervisor stays in memory, which takes about 11 MB on Linux.

Once nobody has been online for `deep-sleep-after-seconds`, the server saves and stops, as `stop` does. The [supervisor](#when-the-server-crashes) keeps running with the same process ID, so a hosting panel or a container still sees the server as running. While the server is asleep, the supervisor:

- answers the server list with the server's last status, so it shows as online with nobody on;
- starts the server when a player joins. They wait on the login screen until it's up: under a second on a small flat world, and as long as the server usually takes to start on a larger one;
- starts the server when something is typed in the console, which it then runs, and on SIGUSR2;
- ends with status 0 on SIGTERM, SIGINT or SIGHUP.

Seeing the server in the server list doesn't wake it, and neither does a health check that only connects. Every login does, also one from a bot or from a player who isn't on the whitelist.

Before you turn it on:

- **The world stands still.** Nothing grows or moves, as while the server is paused.
- **Plugins stop too.** They're unloaded as the server goes to sleep and loaded again as it wakes, so they do nothing in between, and the server doesn't look for updates. Where a plugin changes what the server list shows, the last answer it gave with nobody online is shown.
- **RCON, the query, the management server and `agent-tools` must be off**, as nothing would answer them. With one of them on, the server stays awake and says so in the log. It also stays awake while a plugin has a TCP port open, for a web map or for votes.
- **No plugin may have [web pages](plugins/web-pages.md)**, as nothing would answer for them. While one has, the server stays awake and says so in the log. `plugin-web=false` turns them off.
- **It needs the supervisor to hold the connections**: Linux or macOS, with `crash-guard` and `crash-keep-players` on and `record-inputs` off. Elsewhere the server stays awake and says so in the log.
- A command typed while the server is saving to go to sleep is lost. `stop` isn't.
- The server doesn't go to sleep while it checks for an update or downloads one. If it's still stopping 10 minutes after it began to, the supervisor kills it and starts it again, as after a [crash](#when-the-server-crashes). `crash-hang-seconds=0` turns that limit off.

Both settings are in calcite.properties and are read when the server starts:

| Setting | Default | What it does |
| --- | --- | --- |
| `deep-sleep` | `false` | `true` shuts the server down while nobody is online, and starts it again when somebody joins |
| `deep-sleep-after-seconds` | 60 | How long nobody has been online before the server goes to sleep, 1 or more |
