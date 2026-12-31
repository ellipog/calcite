---
title: How a player goes from one server to another
description: How the gate has several servers behind one port, takes a player from one to another without disconnecting, and what happens when one of them fails.
---

# How a player goes from one server to another

The gate (`src/server/proxy.calx`) holds the port and every player's connection, so that a crash disconnects no one ([D1812 and D1813](decisions.md)). It can have several servers behind it, and take a player from one to another on the connection they have. [D2758](decisions/D2758.md) has the choices behind it.

A [network](network-design.md) is what starts several servers behind one gate. A server on its own is the gate's only one, and nothing changes for it.

| Word | Meaning |
| --- | --- |
| Member | A server behind the gate, `Proxy.members`, with an ID of its own |
| Entry | The member that takes new players and those sent back from another, `Proxy.entry` |

## A move

`Network.send_on` starts it, on the server the player is on, once a plugin's `player_change_server` has asked for it and no handler of the event of that name has cancelled it.

1. The server sends the gate a `MOVE` record with the other server's ID.
2. The gate asks the other server for a place with `admit`, giving the player's profile and address. One that's asleep is started first, and the player plays on meanwhile.
3. That server checks bans, the whitelist and places. If it says yes, it keeps the place for 30 seconds, and once the player has come, until they join or go. One who comes later than that gets in even if it's full. If it says no, the player stays where they are and is told why.
4. The gate tells the first server to let the player go, with `release`. It closes their menus, takes them out of the world, saves them and sends `LET_GO`. From then on the gate ignores what it says of them.
5. The gate sends `start_configuration`, waits for the client's answer, takes the first server's resource packs off it, and offers the client to the other server.
6. The other server asks its plugins (`player_login`), configures the client and lets the player in as one who joins.

| From | To | Message | Where |
| --- | --- | --- | --- |
| Server | Gate | `MOVE`, `LET_GO` | Records on the player's connection |
| Gate | Server | `admit`, `release`, `refused`, `waking`, `elsewhere` for a player who has joined again | The supervisor's channel |
| Server | Gate | `gate admitted`, `gate full`, `gate denied` | The supervisor's channel |

A `Resume`, which is what a server gets of a client it's to carry on, has format 1 after a crash, which an older server reads too, 2 for a player who moves, and 3 for one who's sent back, with the server they come from and why: the reason as JSON, nothing for a crash, or `not taken`.

The gate leaves alone an answer to `admit` it doesn't know, so a newer server can have more of them.

## Being sent back

The entry takes whoever another server is done with, for any reason: a kick, a ban, a stop, a crash. The server sends `LET_GO` with the reason in place of the disconnect packet, and the gate does the rest as for a move. A reason over 1 MiB is replaced by vanilla's "Disconnected". After a crash the gate sends its players to the entry at once if it's up, and otherwise to the first of the two that comes back. The entry takes them even if it's full, but its own bans and whitelist hold.

A player is disconnected only when they're kicked from the entry, when they join again with the same account, when the gate stops or the entry has stopped for good, or when their client can't be moved.

## When something goes wrong

Here a player on `lobby`, the entry, goes to `survival`.

| What happens | What the player gets |
| --- | --- |
| `survival` isn't there, is down, says no, or doesn't answer in 10 seconds | They stay on `lobby` and are told why |
| A plugin on `lobby` translates for their client, which has another version | They stay on `lobby` and are told which version they'd need |
| `survival` crashes before step 4 | The same |
| `survival` crashes after step 4 | The gate holds them and offers them to the entry, which takes them even if it's full and tells them `survival` stopped working |
| `survival` doesn't take them in three offers, 5 seconds apart | The same, but they're told `survival` couldn't take them |
| `survival` crashes while it configures them | They're told to join again: a client halfway through configuration can't start it over with another server |
| A plugin of `survival` turns them away in step 6 | They go back to the entry, with the plugin's reason |
| `lobby` crashes before step 4 | The move is off. They wait for `lobby`, or go to the entry if that's another server |
| `lobby` crashes during step 4 | The move goes on. `lobby`'s last save of them counts |
| `lobby` doesn't let them go | The gate asks three times, then gives up. They stay and are told so |
| The entry is down too | They wait in configuration until it's back, or are disconnected if it has stopped for good |

## Security

- **Who a player is.** A server trusts the profile the gate hands it, so every server behind a gate has to check accounts alike.
- **A new token for each offer.** The server a player left knows only the old one, so it can't take the connection back. The gate also keeps which server's connection each client is on, and ignores the others.
- **Keys.** A `Resume` has the connection's encryption keys. It stays on local channels and is never logged.
- **Native plugins** run in their server's process with no sandbox. One that's hostile can lie to the gate, so servers behind one gate have to trust each other.

## Tests

`src/test/server_switch.calx` has a gate with several servers, first made-up ones and then Calcite's own, and a client that answers as vanilla's does. It checks moves, a hundred in a row among them, being sent back, and a crash at each step. `src/test/proxy.calx` checks the messages.
