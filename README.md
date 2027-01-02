<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite is a server for Minecraft: Java Edition 26.4.1 with full vanilla parity, written from scratch in [Calx](https://calxlang.com). Players join it with the normal game, and it plays like Mojang's own server while reading and writing the same worlds, data packs and `server.properties`.

[Download](https://calcitemc.com/download) · [Documentation](https://calcitemc.com/docs) · [Plugin store](https://calcitemc.com/plugins) · [Statistics](https://calcitemc.com/github) · [Discord](https://calcitemc.com/discord)

English · [简体中文](docs/i18n/README.zh-CN.md) · [日本語](docs/i18n/README.ja.md) · [Español](docs/i18n/README.es.md) · [Português](docs/i18n/README.pt-BR.md) · [Norsk](docs/i18n/README.nb.md) · [Svenska](docs/i18n/README.sv.md) · [Deutsch](docs/i18n/README.de.md) · [Polski](docs/i18n/README.pl.md) · [Русский](docs/i18n/README.ru.md)

## Features

- **Survival:** mobs, combat, redstone, farming, trading, enchanting, raids, the Nether, the End and the bosses, as in vanilla.
- **Worlds:** the same terrain as vanilla from the same seed. A world can [move from vanilla to Calcite and back](docs/guide/vanilla.md#moving-a-world). Back it up first.
- **Commands and data packs:** vanilla's commands, and data packs with functions, recipes, loot tables and world generation.
- **Accounts and chat:** online mode with Mojang accounts, signed chat and Velocity proxies.
- **Restarts:** players stay connected while the server restarts or moves to a new build, on Linux and macOS.
- **Crashes:** the server starts itself again, and players are back in the world [about a second later](docs/hosting.md#what-a-crash-costs-a-player) without rejoining, on Linux and macOS.
- **Plugins:** native plugins and sandboxed WebAssembly plugins, through Calcite's own API. They can add blocks, items and worlds, and [replace terrain, mob AI, combat and more](docs/plugins/providers.md). They can be reloaded while the server runs, and one made for Calcite 1.0 goes on working in every 1.x.
- **Hosting:** Windows, Linux and macOS builds, a Docker image, Pterodactyl and Pelican eggs, chunk pregeneration and a profiler.

## Limits

- **One thread ticks every entity**, as in vanilla. Generating, lighting, loading and saving chunks, and encoding and compressing packets, happen on other threads. With three processors or more, so do natural spawning, random ticks, rain and snow where players are far apart. [`parallel-regions=false`](docs/guide/configuration.md#multithreading) keeps those four on one thread too.
- **Plugins and mods for other servers don't run on Calcite as they are.** That includes Bukkit, Spigot and Paper plugins, and Fabric, Forge and NeoForge mods. A [converter](tools/jar2calcite.calx) for Bukkit and Paper plugins is being built. Few plugins work with it yet, and with `--inspect` it says what one still needs.
- **On Windows** a restart makes every player reconnect, and a server that crashes stays down until you start it again.

## Run a server

One command downloads the newest nightly, checks it and sets it up with a few questions, Minecraft's EULA among them.

On Windows, in PowerShell:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

On Linux:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

The installer uses nightlies unless you pick stable releases. A nightly is built each night from the newest changes. A stable release is for you if you'd rather have a build that has only had fixes for a while than the newest features. To install one, use the first of these commands on Windows or the second on Linux:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

A server can [switch between the two](docs/guide/start.md#nightlies-and-stable-releases) later.

[Hosting a server for friends](docs/guide/friends.md) says how others join. The steps below do the same by hand.

`eula=true` in these commands means you agree to [Minecraft's EULA](https://aka.ms/MinecraftEULA).

**Linux and macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

On ARM64 Linux the file is `calcite-linux-arm64.tar.gz`, and on a Mac with Apple Silicon `calcite-macos-arm64.tar.gz`. A minimal Linux system may need [libcurl and CA certificates](docs/guide/start.md#download-a-nightly) first.

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

These get the newest nightly. For the newest stable release, download from `https://calcitemc.com/download/archive/release/` instead of `https://calcitemc.com/download/archive/`, or use the Docker image `ghcr.io/ellipog/calcite:latest`.

The first start downloads a few megabytes of game data from Mojang and makes a new world. When the server is ready it prints this, and you can join it at `localhost`:

```text
   calcite   Minecraft 26.4.1 · ready in 1567.1 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

The [download page](https://calcitemc.com/download) has every build, including one for processors without AVX2, and can put your settings, whitelist and operators in the archive. [Getting started](docs/guide/start.md) explains each step, and how to build Calcite from source.

Once an hour the server tells calcitemc.com that it's running, with [a random ID and nothing else](docs/guide/configuration.md#heartbeat). `heartbeat=false` in `calcite.properties` turns that off.

## Benchmarks

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="assets/readme/worldgen-phone.png">
    <img alt="Bar chart of the chunks of vanilla's terrain generated per second on 32 threads. The table below has the numbers." src="assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Chunks of vanilla's terrain generated per second, by number of threads:

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Server | 1 thread | 8 threads | 32 threads |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3,721** | **5,539** |
| Pumpkin | 129 | 519 | 1,346 |
| C2ME | 83 | 665 | 1,265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Measured on an i9-13900K with Linux, the median of 3 runs. Calcite ran Minecraft 26.4.1, Pumpkin 26.4 and the others 26.3. On 1 and 8 threads, Pumpkin's whole process is held to that many threads, but only the generating threads of the others are.

More from the same machine:

| Measurement | Result |
| --- | --- |
| Mojang's client joins a new world at render distance 32 (Minecraft 26.4) | It has all 3,725 chunks after 3.2 s |
| That client flies at 269 blocks a second, 25 times the normal speed | It has 98.4% of the chunks in view on average, and never less than 93.6% |
| The server's memory with nobody online, with that player standing still, and at most while they fly | 176 MiB, 791 MiB and 1,365 MiB |
| Lighting terrain, against vanilla's light engine (Minecraft 26.4.1) | 4.6 times as fast, with the same light |

How long a tick takes hasn't been compared with other servers yet. [The benchmarks page](bench/README.md) has the full results and how to run each one.

## Plugins

A plugin is written in Calx, and the same source builds as a native library or as a WebAssembly module that runs in a sandbox. This one changes the message when a player joins:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Start with [your first plugin](docs/plugins/first-plugin.md), or read the [sample plugins](plugins/samples/README.md).

## How it's checked against vanilla

The [test rig](rig/README.md) gives vanilla and Calcite the same input and compares what comes out bit for bit: terrain, light, packets, mobs, redstone, fluids, combat, items, data packs and commands across over a thousand gameplay sessions and probe suites. Each pull request runs the parts it could affect.

Calcite has full vanilla parity wherever a player, a farm or a data pack could tell. None of the deliberate differences change redstone, combat or mob AI; every place it differs on purpose, such as fixed bugs and exploits, is [on a list](rig/differences/README.md), and anything else is a bug.

## Documentation

**Run a server:** [Getting started](docs/guide/start.md) · [Hosting a server for friends](docs/guide/friends.md) · [Moving from vanilla or Paper](docs/guide/vanilla.md) · [Configuration](docs/guide/configuration.md) · [Minecraft server in Docker](docs/guide/docker.md) · [Pterodactyl and Pelican egg](docs/guide/pterodactyl.md) · [Restarts, crashes and hosting](docs/hosting.md) · [How to fix server lag](docs/guide/lag.md) · [Profiling server lag](docs/guide/profiling.md) · [How to pregenerate chunks](docs/pregen.md) · [Behind a proxy](docs/guide/proxies.md) · [The console](docs/guide/console.md) · [Recording and replay](docs/guide/recording.md) · [Maps of worlds and generators](docs/guide/maps.md)

**Write plugins:** [Your first plugin](docs/plugins/first-plugin.md) · [Plugin API, with every guide](plugins/api/HOST_API.md) · [API reference](docs/plugins/api/README.md) · [Packaging](docs/plugins/packaging.md) · [WebAssembly](docs/plugins/wasm.md) · [Testing](docs/plugins/testing.md) · [Samples](plugins/samples/README.md)

**Work on Calcite:** [Contributing](CONTRIBUTING.md) · [Source code](src/README.md) · [Test rig](rig/README.md) · [Benchmarks](bench/README.md) · [Data generator](oracle/datagen/README.md) · [Website](site/README.md) · [Build plan](docs/PLAN.md) · [Decision log](docs/decisions.md)

## Help and contributing

Report bugs and ask for features in [GitHub Issues](https://github.com/ellipog/calcite/issues), and ask questions on [Discord](https://calcitemc.com/discord). [CONTRIBUTING](CONTRIBUTING.md) explains how to send a change. Numbers such as CAL-163 and CLX-580 in the docs and commits are internal task numbers.

## License

Calcite is open source under the [MIT License](LICENSE), and [NOTICE](NOTICE) lists what's under other licenses. A plugin can have any license.

Calcite contains no code or assets from Mojang. It reads vanilla's data from Mojang's client jar, either from an installed copy of the game or by downloading only that part of the jar.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
