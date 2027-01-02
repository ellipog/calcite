---
title: The console
description: Console styles, dashboard, commands, and log files.
---

# The console

Calcite's console works as vanilla's does, so hosting panels and wrappers that read vanilla's lines read Calcite's too. On a terminal it can look like Calcite instead.

## Two styles

`console-style` in `calcite.properties` picks one:

- **`auto`**, the default: Calcite's own look on a terminal, and vanilla's exact lines in a file, in a pipe, or under a hosting panel (such as Pterodactyl or Pelican, detected via `P_SERVER_UUID`). Hosting panels and wrappers such as Pterodactyl, Pelican, AMP and Crafty read lines such as `Done (...)! For help`.
- **`calcite`** or **`vanilla`**: always that one.

`logs/latest.log` always has vanilla's lines.

`Done (...)! For help` comes once players can join. With plugins, that's after they've set themselves up. The time in it is counted from `Preparing level`, so it includes the plugins.

Calcite's look starts with the card when the server is ready, in place of vanilla's lines from `Starting minecraft server version` to `Done`. After it, each line is the time, a mark for what happened and the words: `→` for a player coming in, `←` for one going or turned away, `▲` for a warning and `×` for an error. Lines that tell whoever runs the server nothing new, such as `Loading properties`, aren't shown. `NO_COLOR` turns its colors off and keeps the layout.

## The dashboard

`console-dashboard=bottom` or `top` pins a bar to that edge of the terminal, redrawn once a second, while the log scrolls by:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** is ticks a second over the last 100 ticks, and **MSPT** the mean milliseconds they took. TPS turns amber under 19.5 and red under 15, MSPT amber over 40 and red over 50.
- **CPU** is the process's share of every processor over the last second, and **RAM** what it holds out of what it may: the machine's memory, or a container's limit.
- **Players**, the **chunks** in their views, and the time it's been **up**.
- With plugins enabled, how many and the milliseconds they take a tick, amber from 20 and red from 40. While `pregen` runs, how much of it is done and its chunks a second.

CPU turns amber from 80% and red from 95%, and RAM from 80% and 90% of what it may use. On a terminal too narrow for one line, the bar takes two.

Commands are typed beside the bar, after the `›`, with a shell's keys: arrows, Home and End, Ctrl+Left and Right by words, up and down for the commands typed before, and Ctrl+A, E, U, K and W as in a shell. Ctrl+C stops the server, and a second one ends it at once.

The bar is drawn only on a terminal that gives its size and takes raw input, never in a file, a pipe or a hosting panel, which get the plain log.

## Commands

The console takes what a vanilla console does, between ticks, so a hosting panel's `stop` works. Every command a vanilla dedicated server has runs, read from vanilla's own command tree, with vanilla's arguments, errors, feedback and results, for the console and for players by their permission level. What it doesn't know gets vanilla's answer.

Where Calcite differs:

- **`locate`** finds the nearest structure, biome or point of interest anywhere, and in the dimension that has it, where vanilla's stops at the first it comes to ([locate structure](../../rig/differences/locate-nearest.md), [locate biome](../../rig/differences/locate-biome-nearest.md), [locate poi](../../rig/differences/locate-poi-anywhere.md)). A long search answers when it's done without holding the tick up.
- **`jfr`** fails as it does on a JVM without the Flight Recorder, since Calcite isn't a JVM ([jfr](../../rig/differences/no-flight-recorder.md)). `perf` and `debug` record what Calcite can.
- **`test`** runs function tests and block-based tests, vanilla's two kinds. A test of any other kind fails as one Calcite doesn't run yet.
- **`version`** ends with a line for Calcite's build: its release or that it's a development build, its commit and its platform.

Calcite's own commands come after vanilla's. `gmc` and its like, `flyspeed`, `dimension`, `language`, `tps`, `mspt` and `health` need permission level 2, `profile` level 3, and `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` and `plugin` level 4:

| Command | What it does |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Short for `gamemode creative`, `survival`, `adventure` and `spectator` |
| `tps` | Live TPS (5s, 10s, 1m, 5m, 15m), 10s MSPT, CPU, and RAM |
| `mspt` | Tick time percentiles (avg, p50, p95, p99, max) over 10s, 1m, and 5m, plus top tick phases |
| `health` | Server health snapshot: TPS, MSPT, CPU, RAM, per-dimension counts, worker queues, and spikes |
| `profile ...` | Built-in profiler: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray`, `monitor` ([Profiling server lag](profiling.md)) |
| `diag [full]` | Writes one file with what it takes to look into a problem: the version, the machine, the settings, the ticks, the last crash reports, the end of the log and a profile ([A file to hand over](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Generates an area ahead of time ([How to pregenerate chunks](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Restarts the server, with the players kept connected where it can. Only the console can use `restart into`, and RCON with `restart-into-from-rcon=true` ([Hot restarts](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Installs the newest build for the same Minecraft version, says whether there is one, or goes back to the build before ([Updates and upgrades](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Says whether the server follows nightlies or stable releases, or switches it |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Moves to a newer Minecraft version, or lists the newer ones ([Updates and upgrades](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Lists what crashed the server and is kept out of the world, or lets one thing back ([Quarantine](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Lists the AI agents that can use the server, gives one a key, or takes it away ([AI agents](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Lists the saved moments of the server, saves one, goes back to one, or deletes one ([Moments](configuration.md#moments)) |
| `plugin ...` | Finds, installs, updates, removes and reloads plugins ([Installing plugins](installing-plugins.md)) |
| `flyspeed [<speed>]` | A player's flying speed as a multiple of vanilla's, up to 1,000, for testing. While they fly, how far a move may go before it's too quick grows with it, so a fast flight isn't sent back |
| `dimension <dimension> [<player>]` | Takes a player to another dimension, for testing |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Shows or switches the language for Calcite commands, in-game messages, and (from the console) the Calcite console UI and server logs |

A plugin made for Paper can take the name of one of these, such as `/health`, as it would there. The log says so once as it starts. Calcite's own is `/calcite:health` then. That name always works, so use it in scripts.

## In chat

A player who runs one of Calcite's commands reads the answer beside a colored edge, so it's clear where it starts and ends. The color says how it went:

| Edge | Meaning | Example |
| --- | --- | --- |
| Blue | An answer, a setting you changed, or something that has begun | `tps`, `flyspeed` or a page of the plugin store |
| Green | It's done, or there was nothing left to do | A backup is saved, or you already have the newest build |
| Yellow | It waits for you, or went another way than you asked for | A new build or a plugin that waits for a restart |
| Red | It wasn't done, and why | A download that failed |

While the server checks or downloads something, it says so above the hotbar. When it starts to download a new build or make a backup, it says so in chat too. Point at a plugin's name or a shortened text for the rest of it, and click the words in brackets, such as `[Install]`, to go on. The console, RCON and command blocks get the same answers as plain text.

## Logs

Each line goes to the console and to `logs/latest.log`, in Mojang's pattern, `[12:04:31] [Server thread/INFO]: ...`, and the file rolls as vanilla's does: at the start and at the first line of each day, into `logs/<day>-<N>.log.gz`, seven a day at most. The file is written, rolled and compressed off the server thread, so a slow disk never holds a tick up.
