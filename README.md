<img src="assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <strong>English</strong> · <a href="docs/i18n/README.zh-CN.md">简体中文</a> · <a href="docs/i18n/README.ja.md">日本語</a> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.pt-BR.md">Português</a> · <a href="docs/i18n/README.nb.md">Norsk</a> · <a href="docs/i18n/README.sv.md">Svenska</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

A Minecraft Java Edition 26.4.1 server written from scratch in [Calx](https://calxlang.com).

## Current status

**Phase 7: plugin support is in development.** Native Calx plugins and sandboxed WebAssembly plugins share the `calcite_v1` API. Plugins can already save data, schedule tasks, send messages and change player inventories. Work continues on gameplay events, hot reload and the plugin directory.

**Phases 0 to 6 have passed their gates.** You can join with the vanilla client in online mode and use signed chat. The [oracle rig](rig/README.md) compares recorded sessions against vanilla, including mob AI, redstone, fluids, combat, items and commands.

**Parallelism.** World generation, lighting, chunk I/O, packet encoding, compression and saving run off the tick thread. The live server still ticks the world as one region. Parallel simulation across regions is in development.

## Benchmarks

These [measurements](bench/README.md) are from an i9-13900K on Linux. Vanilla worldgen (Calcite and Pumpkin) and light ran on Minecraft 26.4.1; the Terralith + Terratonic comparison and Java baselines ran on 26.3.

- **Worldgen matches vanilla.** The Overworld, the Nether and the End pass the worldgen suites on the rig's seed grid. With Terralith and Terratonic, every one of 264 sampled chunks has what must be vanilla's; the blocks that differ are those the order chunks are decorated in decides, which vanilla doesn't fix either.
- **Worlds round-trip** between vanilla and Calcite, and worldgen, lighting and chunk I/O give identical results on one thread and on many from the same input log.
- **Generation:** on the [worldgen benchmark](bench/README.md#worldgen-benchmark) (Linux, median of 3 rotating passes), without data packs on Minecraft 26.4.1, Calcite pregenerates 599.2 chunks a second through the whole server on one thread, 3,720.7 on 8 and 5,538.9 on 32 (against Pumpkin's 128.8, 518.9 and 1,346.2 on 26.4.1, and 26.3 Java baselines of C2ME's 82.8, 664.6 and 1,265.4, Paper's 90.1, 668.2 and 796.9, and vanilla's 63.1, 229.6 and 253.0). With Terralith and Terratonic on 26.3, set up as C2ME's own benchmark is, Calcite makes 239.5, 1,398.0 and 1,771.6 (against C2ME's 57.2, 442.8 and 848.7, Paper's 60.9, 369.3 and 398.7, and vanilla's 40.4, 86.5 and 90.2).
- **A real client:** Mojang's client joining a new world at view distance 32 has all 3,725 chunks in 3.2 s. Flying at 25 times vanilla's speed, 269 blocks a second, it has 98.4% of its view on average and never less than 93.6%.
- **Memory:** the server holds 176 MiB idle, 791 MiB with one still view-32 player, and at most 1,365 MiB while that player flies at 25×.
- **Light** is 2.4 to 3.7 times as fast as vanilla's engine on the rig's terrain workloads, with the same light to the nibble.

Task numbers in the docs and commits, such as CAL-163 for Calcite and CLX-580 for Calx, are internal. Report bugs and requests in [GitHub issues](https://github.com/ellipog/calcite/issues). The phase gates are in the [build plan](docs/PLAN.md).

## Download

There's no release yet. Each night the newest commit whose tests passed is built for Windows, Linux and macOS (x86-64 and ARM64): [calcitemc.com/download](https://calcitemc.com/download), or [GitHub Releases](https://github.com/ellipog/calcite/releases) (last 30 days of dated nightlies with changelogs, plus maintenance builds for older Minecraft versions). These are development builds, so back up a world before you open it with one. On Linux the server needs glibc and libcurl with CA certificates, which minimal container images lack ([what to install](docs/guide/start.md#download-a-nightly)). [Getting started](docs/guide/start.md) says how to start one, or build it yourself.

## Docs

- [Running Calcite](docs/guide/README.md): building and starting a server, its settings, proxies, the console, recording and moving worlds
- [Docker and hosting panels](docs/guide/docker.md): the image, Docker Compose, and the Pterodactyl and Pelican eggs
- [Build plan](docs/PLAN.md): phases, tasks and gates
- [Decision log](docs/decisions.md): everything that's settled, and why
- [Pregenerating chunks](docs/pregen.md): `/pregen`, Chunky built in
- [Write your first Calx plugin](docs/plugins/first-plugin.md) · [Package a plugin](docs/plugins/packaging.md) · [API reference](docs/plugins/api/README.md)
- [Source](src/README.md): Calcite's Calx modules and their tests
- [Oracle rig](rig/README.md): how Calcite is checked against vanilla, bit for bit
- [Benchmarks](bench/README.md): the server timed with 100 players, per commit; generating a world, with Terralith and Terratonic beside vanilla, Paper and C2ME, and without them beside Pumpkin, vanilla, Paper and C2ME; Mojang's own client joining and flying, with the server's memory; and the light engine against vanilla's
- [Data generator and tables](oracle/datagen/README.md): the tables Calcite's codegen reads, generated from the jar
- [Website](site/README.md): the public site and the brand guide, built from the files above

## License

Calcite is open source under the [MIT License](LICENSE).

The plugin API and sample plugins are MIT, so plugins can use any license. Calx, the language Calcite is written in, is MIT too. [NOTICE](NOTICE) lists everything under other licenses, and [CONTRIBUTING](CONTRIBUTING.md) says how contributions work.

Calcite contains no Mojang code or assets. It reads vanilla's data from Mojang's official client jar: from the game's copy if it's installed, or else by downloading just the part of the jar that holds the data, the first time it starts.
