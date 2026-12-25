---
title: Recording and replay
description: Recording server inputs and replaying them deterministically.
---

# Recording and replay

Calcite can record everything that comes into the server from outside, and play it back. A bug a player found can be replayed at the same tick, with the same packets, as often as you like, and replayed again with a fix to see that it's gone.

## Record

In `calcite.properties`:

```properties
record-inputs=true
```

Each start then writes a new input log in `recordings/`, named for the day: `2026-10-28-1.inputs`, then `-2` and on. It holds what the network handed the server and when, each tick, the clock, the random bytes it drew, Mojang's answers, each line typed into the console, and what the server read of the world's files, in the order the server asked for them, with a hash of each packet it sent and each line it logged.

With plugins loaded, it also holds what the clock decided of their calls, on the tick and as they load and unload: which ran out of time, which were skipped because their plugin had used up its time for the tick, and when each fault came. A replay goes by these, not by its own clock, so it stops, skips and disables plugins at the same calls on a faster or slower machine. Plugins can't be reloaded live while the server records.

A plugin with the capability `world_files`, such as one that makes backups, reads whole worlds. The log has only how many bytes each such read gave and their checksum. A replay can't give the plugin what was in them, so it says so when it comes to one, and is no longer the same from there.

A thread of its own writes the log after each turn of the loop, so the tick never waits for the disk. Recording costs about a microsecond for each 7 KB chunk sent, to hash it; with it off, it costs nothing.

The log holds what players sent, and the server's private key. Keep it to yourself.

## Replay

Start the server in the same folder with the log:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

It runs with no network, handed what the log holds wherever it would have asked the world outside, and checks that it sends and logs what it did:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

A replay that goes another way stops at the first difference and says where, such as `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

The files the server reads as it starts aren't in the log, so replay with the same settings and world. A replay writes nothing to the world and logs to the console alone.

For the plugin host's separate replay path, see [Async I/O](../plugins/async-io.md).

## Why it works

The server's tick is deterministic: given the same inputs, in the same order, it does the same thing, on one thread or many. Everything from outside the server comes through one place, which the log records and a replay stands in for. Every network test in Calcite's own suite records its scenario and replays it, so each path the tests take is checked to replay exactly.
