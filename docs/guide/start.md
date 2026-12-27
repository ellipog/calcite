---
title: Getting started
description: Install a nightly or a stable release, or build from source, start a server, and join with Minecraft.
---

# Getting started

Install a [nightly or a stable release](#nightlies-and-stable-releases), or build Calcite from source, which is one command once Calx is installed.

## Install it with one command

On Windows, open PowerShell from the Start menu and paste:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

On Linux, in a terminal:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

That gets the newest nightly. For the newest stable release, add `-Release` on Windows or `--release` on Linux:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

A stable release is for you if you'd rather have a build that has only had fixes for a while than the newest features. [Nightlies and stable releases](#nightlies-and-stable-releases) says how to change your mind later.

The installer downloads the build for your processor, checks its SHA-256, and asks for the folder, nightlies or stable releases, the server's name, your Minecraft name, who may join and whether you agree to Minecraft's EULA. Enter keeps the suggested answer, and saying yes to more settings adds the game mode, difficulty, world type, seed, player limit, view distance and port. If another server already uses port 25565, it offers the next free one. At the end it shows the address to join with, or says why the server couldn't start. The bar at the bottom of the server's window comes from [`console-dashboard`](console.md#the-dashboard). [Hosting a server for friends](friends.md) says how others reach it.

- On Windows, the server goes in `calcite` in your user folder, with a shortcut on the desktop and in the Start menu. It needs no administrator rights.
- On Linux, it goes in `~/calcite`, and it can run in the background with systemd and start with the machine. `~/calcite/manage` starts and stops it, follows its log and runs console commands. As root, the server gets a user of its own, `calcite`, and a system service with its files in `/opt/calcite`, and the command is `sudo /usr/local/bin/calcite`.

Run the same command again to update the program. On Windows, stop the server first. Your world, settings, player lists and plugins are never replaced. Or type `update` in the server's console. If you say yes to automatic updates, new builds for the same Minecraft version go in while nobody is online. A new Minecraft version never does by itself, since plugins and data packs may not work with it: `upgrade` moves to one ([Updates and upgrades](configuration.md#updates-and-upgrades)).

To set it up without questions, or with any setting of `server.properties`, give it options. `-AcceptEula` and `--accept-eula` mean you agree to [Minecraft's EULA](https://aka.ms/MinecraftEULA). `--help` on Linux, or the top of [the Windows script](https://calcitemc.com/install.ps1), lists them:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

To uninstall, run `~/calcite/manage uninstall` on Linux, or `sudo /usr/local/bin/calcite uninstall` if you installed it as root. On Windows, stop the server and open `uninstall.cmd` in its folder, or run this, with `-Dir` and the folder if you picked another one:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Both then ask whether to delete the world, settings and plugins too, and keep them unless you type `delete`.

## Nightlies and stable releases

- **A nightly** is built each night from the newest commit on `main` whose tests passed, so it has the newest features and fixes. It's named after its date, such as `nightly-2026-12-24`, and kept for 30 days.
- **A stable release** has a version, such as Calcite 1.0.0. Versions that start with the same two numbers, such as 1.0.1, only add fixes to it.

A new stable release comes out on Saturdays. It's branched off `main` a week earlier and only gets fixes during that week. A version such as 1.0.1 comes out in between only for a crash, lost data or a security hole, and only for the newest stable release.

A new Minecraft version gets a nightly first, usually within hours. Its stable release follows a few days later, on any day of the week: once Calcite matches the new version, old worlds upgrade cleanly, and people have run the nightly for two or three days without a crash or a lost world. The last stable release for the old Minecraft version can still be downloaded, but gets no more updates.

`update` and automatic updates get newer nightlies on a nightly, and newer stable releases on a stable release. To move a server from nightlies to stable releases, back up its world, then type this in the console, or in the game as an operator with level 4:

```text
update channel release
update
```

`update channel nightly` goes back to nightlies, and `update channel` says which the server follows. Switching installs nothing by itself. `update` does. The setting is `update-channel` in `calcite.properties` ([Updates and upgrades](configuration.md#updates-and-upgrades)).

- A nightly from before 1.0 doesn't know stable releases yet. Type `update` first to get a newer nightly.
- A nightly often has changes that no stable release has yet. `update` then says so and installs nothing, and the server gets the first stable release that has all of them.
- `update --force` installs the newest stable release anyway. That build is older than the nightly, and may not read everything the nightly saved. The server warns when a world was last opened with a newer build.

To pick one build, use `update 1.0.0` or `update nightly-2026-12-24`. The installer has `--build 1.0.0` and `-Build 1.0.0`. Docker and hosting panels have [tags](docker.md#tags) and [variables](docker.md#pterodactyl-and-pelican) for it.

## Download a nightly

Each night the newest commit on `main` whose tests passed is built for Windows, Linux and macOS (x86-64 and ARM64) as a dated prerelease (`nightly-YYYY-MM-DD`, kept for 30 days) with an automatic changelog. [calcitemc.com/download](https://calcitemc.com/download) has the recent nightlies and the stable releases, and [GitHub Releases](https://github.com/ellipog/calcite/releases) holds every build's commit, changelog and checksums. These addresses always have the newest nightly:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

The newest stable release is in `release/`, as in <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, and one build is under its tag, as in <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. The files have the same names.

The x86-64 builds above need a processor with AVX2 (x86-64-v3: Intel Haswell from 2013, AMD Excavator from 2015, and newer). On an older processor, such as an Ivy Bridge laptop, they stop at once with an illegal instruction. Use the Legacy x86-64-v2 build there:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

On Linux, `grep -c avx2 /proc/cpuinfo` prints `0` on a processor without AVX2. A Legacy server's `update` and `upgrade` install only Legacy builds.

Back up a world before you open it with a new build. Each archive unpacks to a folder, `calcite`, with the server, the Wasmtime library that WASM plugins run on (`libwasmtime.so`, `wasmtime.dll` or `libwasmtime.dylib`), `LICENSE`, `NOTICE`, `THIRD_PARTY.txt` and a short readme, and on Windows `start.cmd`. Keep the Wasmtime library beside the server. The 26.3 builds don't run WASM plugins and come without it. Start the server in that folder, or copy it to the folder you want the server's files in, and go on at [Start it](#start-it).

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

On macOS (Apple Silicon), the build is signed ad hoc. If you downloaded the archive in a browser, clear its quarantine attribute before starting it:

```sh
xattr -dr com.apple.quarantine calcite
```

## What you need to build it

- Windows or Linux (x86-64 or ARM64), or macOS on Apple Silicon.
- [Calx](https://calxlang.com), with clang and lld from LLVM 18 or later (the Calx installer brings its own; on macOS it also uses Apple's Command Line Tools). [Install Calx](https://calxlang.com/guide/install/) says how to get them.
- Git.
- Minecraft: Java Edition, to join with.

## Install Calx

On Windows, in PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

On Linux or macOS:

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

To see what the build is doing, add `--verbose`, which prints the clang and linker commands, or `--timings`, which prints how long each step took.

## Start it

Calcite reads and writes its files in the folder it's started in, as vanilla does:

```sh
cd server
./calcite
```

On Windows, run `.\start.cmd` from the archive instead of `calcite.exe`. Keep both files together so the script can restore the executable after an interrupted update. If your service or panel needs an executable, run the script through `cmd.exe /c`. For an existing install, copy the script from a newer Windows archive; the in-server updater does not install it.

On a new server, `start.cmd` first asks the installer's questions, the EULA among them, and then starts it. With arguments, or without a keyboard, as under a service or a panel, it asks nothing. Opened with a double-click, its window stays for a minute after the server stops, so you can read why.

Started any other way, the first time it writes `server.properties` with every setting vanilla has, at vanilla's default except `white-list`, which is off, and `eula.txt`, and stops, as vanilla does. To agree to [Minecraft's EULA](https://aka.ms/MinecraftEULA), set `eula=true` in `eula.txt`, and start it again. Then it:

- writes `calcite.properties` with Calcite's own settings ([Configuration](configuration.md));
- reads vanilla's data from Minecraft's client jar: from the game, if Mojang's launcher, Prism Launcher or the Modrinth App has installed it, or else by downloading only the 5.6 MB of the jar that hold it from Mojang, checked against its pinned hash and kept in `cache/`;
- writes `banned-players.json`, `banned-ips.json`, `ops.json` and `whitelist.json`, each empty;
- makes the world in `world/`, or the folder `level-name` names, from `level-seed` and `level-type`.

When it's ready, a terminal shows its card, here for a later start:

```text
   calcite   Minecraft 26.4.1 · ready in 4.8 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

A file or a pipe, which is how hosting panels run a server, gets vanilla's exact lines instead ([The console](console.md)). The first start makes the boot cache, `cache/boot.bin`, which takes about a tenth of a second more, or half a second with the download. Later starts read it, and listen within a tenth of a second.

## Let players in

The whitelist is off by default (`white-list=false`), so anyone can join right away. To limit the server to specific players:

- run `whitelist on` and `whitelist add <name>` in the server console (and `op <name>` to make someone an operator);
- list the players when you [set it up on the download page](https://calcitemc.com/download#setup), which looks each name up with Mojang and writes `whitelist.json`, and `ops.json` for those you mark op; or
- set `white-list=true` in `server.properties` and add each player to `whitelist.json`, as vanilla writes it:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Console commands save the lists right away; if you edit `whitelist.json` by hand, run `whitelist reload` or restart the server. Operators go in `ops.json` the same way, with a `level`; `pregen` needs level 4, or the console.

[Hosting a server for friends](friends.md) covers other computers at home and friends over the internet.

## Join

In Minecraft, open Multiplayer, Add Server, and give it `localhost`, or the machine's address from another one. Calcite listens on 25565 unless `server-port` says otherwise.

To stop the server, type `stop` in its console, or press Ctrl+C. SIGTERM, which `docker stop`, `systemctl stop` and `kill` send, SIGINT and SIGHUP stop it the same way: it saves the world and its players, and exits with status 0. Another signal while it's stopping changes nothing, so the saves always finish.

## Docker

Calcite has its own image, `ghcr.io/ellipog/calcite`, and an egg for Pterodactyl and Pelican: see [Minecraft server in Docker](docker.md) and [Pterodactyl and Pelican egg](pterodactyl.md). To build an image yourself on another base:

A minimal image needs libcurl and the CA certificates added. This `Dockerfile` runs the newest nightly with its files in `/data`, or the newest stable release if you put `release/` before the file's name, picking `calcite-linux-x64.tar.gz` or `calcite-linux-arm64.tar.gz` from Docker's `TARGETARCH` so the same file builds on both x86-64 and ARM64:

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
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
- [How to pregenerate chunks](../pregen.md): make a world's chunks before anyone walks there.
- [Behind a proxy](proxies.md): run it behind Velocity.
- [Moving from vanilla or Paper](vanilla.md): bring a world you already have.
- [Minecraft server in Docker](docker.md): the image, Docker Compose and settings.
- [Pterodactyl and Pelican egg](pterodactyl.md): run it on a hosting panel.
