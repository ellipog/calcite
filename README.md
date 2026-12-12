<img src="assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <strong>English</strong> · <a href="docs/i18n/README.zh-CN.md">简体中文</a> · <a href="docs/i18n/README.ja.md">日本語</a> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.pt-BR.md">Português</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

A Minecraft Java Edition server written from scratch in [Calx](https://calxlang.com).

Goals:

- **Plugin development.** Native Calx plugins at full speed and sandboxed WASM addons, both built against one documented host API.
- **Performance.** Worldgen, lighting, chunk I/O, packet encoding, compression and saving run across cores off the tick thread, with the same result on one thread as on 32. The simulation tick still runs on one thread; parallel lockstep regions are planned.
- **Vanilla parity.** Worldgen matches block for block and behavior matches vanilla, checked bit for bit by an oracle rig. Bugs and exploits are fixed and listed.

Status: Phases 0 to 5 have passed their gates, and Phase 6, simulation, is under way: mobs and their brains, redstone, fluids, combat, items' uses, the world-wide systems and vanilla's commands, each compared with vanilla's in the rig's sessions. Before Phase 5 came the design, the oracle rig, the data tables generated from the vanilla jar, the Calx compiler core, and the protocol: Mojang's own client joins in online mode, walks and chats with signed chat, the login and configuration suites match vanilla packet for packet, and a recorded session replays exactly. Calx runs the Phase 3 tick-loop benchmark in about 0.7× the time of its Rust reference ([results](https://github.com/ellipog/calx#performance)).

Phase 5 made the world: chunks, storage, regions and worldgen. On the [benchmarks](bench/README.md)' reference machine, an i9-13900K:

- **Worldgen matches vanilla.** The Overworld, the Nether and the End pass the worldgen suites on the rig's seed grid. With Terralith and Terratonic, every one of 264 sampled chunks has what must be vanilla's; the blocks that differ are those the order chunks are decorated in decides, which vanilla doesn't fix either.
- **Worlds round-trip** between vanilla and Calcite, and worldgen, lighting and chunk I/O give identical results on one thread and on many from the same input log.
- **Generation:** on the [worldgen benchmark](bench/README.md#worldgen-benchmark) (Minecraft 26.3 on Linux, median of 3 rotating passes), with Terralith and Terratonic, set up as C2ME's own benchmark is, Calcite pregenerates 239.5 chunks a second through the whole server on one thread, 1,398.0 on 8 and 1,771.6 on 32. On the same machine, C2ME makes 57.2, 442.8 and 848.7, Paper 60.9, 369.3 and 398.7, and vanilla 40.4, 86.5 and 90.2. Without the packs, Calcite makes 484.9 chunks a second on one thread and 3,824.4 on 32 (against C2ME's 82.8 and 1,265.4, Paper's 90.1 and 796.9, and vanilla's 63.1 and 253.0).
- **A real client:** Mojang's client joining a new world at view distance 32 has all 3,725 chunks in 3.2 s. Flying at 25 times vanilla's speed, 269 blocks a second, it has 98.4% of its view on average and never less than 93.6%.
- **Memory:** the server holds 176 MiB idle, 791 MiB with one still view-32 player, and at most 1,365 MiB while that player flies at 25×.
- **Light** is 1.4 to 1.6 times as fast as vanilla's engine on the rig's terrain workloads, with the same light to the nibble.

Acta board: aaen-studios/calcite ([open](https://acta.aaenz.no/aaen-studios/calcite)). Calx has its own board, aaen-studios/clx ([open](https://acta.aaenz.no/aaen-studios/clx)). The phase gates live here.

## Download

There's no release yet. Each night the newest commit whose tests passed is built for Windows, Linux and macOS (x86-64 and ARM64): [calcitemc.com/download](https://calcitemc.com/download), or [GitHub Releases](https://github.com/ellipog/calcite/releases) (last 30 days of dated nightlies with changelogs, plus maintenance builds for older Minecraft versions). These are development builds, so back up a world before you open it with one. On Linux the server needs glibc and libcurl with CA certificates, which minimal container images lack ([what to install](docs/guide/start.md#download-a-nightly)). [Getting started](docs/guide/start.md) says how to start one, or build it yourself.

## Docs

- [Running Calcite](docs/guide/README.md): building and starting a server, its settings, proxies, the console, recording and moving worlds
- [Build plan](docs/PLAN.md): phases, tasks and gates
- [Decision log](docs/decisions.md): everything that's settled, and why
- [Pregenerating chunks](docs/pregen.md): `/pregen`, Chunky built in
- [Host API sketch](plugins/api/HOST_API.md): the plugin contract
- [Source](src/README.md): Calcite's Calx modules and their tests
- [Oracle rig](rig/README.md): how Calcite is checked against vanilla, bit for bit
- [Benchmarks](bench/README.md): the server timed with 100 players, per commit; generating a world, with Terralith and Terratonic beside vanilla, Paper and C2ME, and without; Mojang's own client joining and flying, with the server's memory; and the light engine against vanilla's
- [Data generator and tables](oracle/datagen/README.md): the tables Calcite's codegen reads, generated from the jar
- [Website](site/README.md): the public site and the brand guide, built from the files above

## License

Calcite is open source under the [MIT License](LICENSE).

The plugin API and sample plugins are MIT, so plugins can use any license. Calx, the language Calcite is written in, is MIT too. [NOTICE](NOTICE) lists everything under other licenses, and [CONTRIBUTING](CONTRIBUTING.md) says how contributions work.

Calcite contains no Mojang code or assets. It reads vanilla's data from Mojang's official client jar: from the game's copy if it's installed, or else by downloading just the part of the jar that holds the data, the first time it starts.
