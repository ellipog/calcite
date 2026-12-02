---
title: Getting started
description: Download a nightly build of Calcite or build it from source, start it and join it with Minecraft: Java Edition 26.3.
---

# Getting started

There's no release of Calcite yet. You can download a nightly build, or build it from source, which is one command once Calx is installed.

## Download a nightly

Each night the newest commit on `main` whose tests passed is built for Windows and Linux on x86-64. [calcitemc.com/download](https://calcitemc.com/download) has the downloads, and so does the [`nightly` release](https://github.com/ellipog/calcite/releases/tag/nightly) on GitHub, with each build's commit and checksums. The archives' addresses don't change from night to night:

- Windows: <https://github.com/ellipog/calcite/releases/download/nightly/calcite-windows-x64.zip>
- Linux: <https://github.com/ellipog/calcite/releases/download/nightly/calcite-linux-x64.tar.gz>

A nightly has passed Calcite's tests and nothing more, so back up a world before you open it with one. Each archive unpacks to a folder, `calcite`, with the server, its `LICENSE`, `NOTICE` and a short readme. Start the server in that folder, or copy it to the folder you want the server's files in, and go on at [Start it](#start-it).

The download page can also [set the server up first](https://calcitemc.com/download#setup). Pick a preset, such as survival with friends or a flat creative world, change what you like, list the players who may join, and the archive comes with `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` and a `server-icon.png` in it, unpacking to a folder named after the server. It's put together in your browser.

On Linux the build needs:

- a glibc at least as new as the one the release notes name;
- libcurl (`libcurl.so.4`) and the system's CA certificates. Calcite makes its HTTPS requests through libcurl: the first start's download of vanilla's data, and Mojang's session servers in online mode. Without it, the first start fails with "there's no HTTP client on this system for the request; on Linux, install libcurl".

| System | Install |
| --- | --- |
| Ubuntu 24.04 and later, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Desktop installs and most server images have both already. Minimal container images such as `ubuntu` and `debian` don't: see [Docker](#docker).

## What you need to build it

- Windows or Linux, on x86-64.
- [Calx](https://calxlang.com), with clang and lld from LLVM 18 or later, which Calx builds programs with. [Install Calx](https://calxlang.com/guide/install/) says how to get them.
- Git.
- Minecraft: Java Edition 26.3, to join with.

## Install Calx

On Windows, in PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

On Linux:

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Build Calcite

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

On Windows, name it `server/calcite.exe`. The release build is the one to run: a debug build is many times slower.

## Start it

Calcite reads and writes its files in the folder it's started in, as vanilla does:

```sh
cd server
./calcite
```

The first time, it writes `server.properties` with every setting vanilla has, at its default, and `eula.txt`, and stops, as vanilla does. To agree to [Minecraft's EULA](https://aka.ms/MinecraftEULA), set `eula=true` in `eula.txt`, and start it again. Then it:

- writes `calcite.properties` with Calcite's own settings ([Configuration](configuration.md));
- reads vanilla's data from Minecraft's client jar: from the game, if Mojang's launcher, Prism Launcher or the Modrinth App has installed 26.3, or else by downloading only the 5.6 MB of the jar that hold it from Mojang, checked against its pinned hash and kept in `cache/`;
- writes `banned-players.json`, `banned-ips.json`, `ops.json` and `whitelist.json`, each empty;
- makes the world in `world/`, or the folder `level-name` names, from `level-seed` and `level-type`.

When it's ready, a terminal shows its card, here for a later start:

```text
   calcite   Minecraft 26.3 · ready in 4.8 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

A file or a pipe, which is how hosting panels run a server, gets vanilla's exact lines instead ([The console](console.md)). The first start makes the boot cache, `cache/boot.bin`, which takes about 50 ms more, or half a second with the download. Later starts read it, and listen a few milliseconds after they start.

## Let players in

The whitelist is on, as vanilla's is by default, and Calcite has no command to change it yet. Either:

- turn it off, with `white-list=false` in `server.properties`;
- list the players when you [set it up on the download page](https://calcitemc.com/download#setup), which looks each name up with Mojang and writes `whitelist.json`, and `ops.json` for those you mark op; or
- add each player to `whitelist.json`, as vanilla writes it:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

The lists are read as the server starts, so restart it after changing one. Operators go in `ops.json` the same way, with a `level`; `pregen` needs level 4, or the console.

## Join

In Minecraft 26.3, open Multiplayer, Add Server, and give it `localhost`, or the machine's address from another one. Calcite listens on 25565 unless `server-port` says otherwise.

To stop the server, type `stop` in its console, or press Ctrl+C. SIGTERM, which `docker stop`, `systemctl stop` and `kill` send, SIGINT and SIGHUP stop it the same way: it saves the world and its players, and exits with status 0. Another signal while it's stopping changes nothing, so the saves always finish.

## Docker

A minimal image needs libcurl and the CA certificates added. This `Dockerfile` runs the nightly with its files in `/data`:

```dockerfile
FROM ubuntu:26.04
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates libcurl4t64 \
 && rm -rf /var/lib/apt/lists/*
ADD https://github.com/ellipog/calcite/releases/download/nightly/calcite-linux-x64.tar.gz /tmp/calcite.tar.gz
RUN tar -xzf /tmp/calcite.tar.gz -C /opt && rm /tmp/calcite.tar.gz
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

The first start stops at the EULA, as on any system: set `eula=true` in `data/eula.txt` and start the container again. `docker stop` sends SIGTERM and waits 10 seconds by default before it kills the server. A large world can take longer than that to save, so `--stop-timeout` gives it a minute.

## Next

- [Configuration](configuration.md): what you can set, and how.
- [Pregenerating chunks](../pregen.md): make a world's chunks before anyone walks there.
- [Behind a proxy](proxies.md): run it behind Velocity.
