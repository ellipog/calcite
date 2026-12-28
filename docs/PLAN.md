# Calx + Calcite: Build Plan

Oct 26, 2026 · Elliot. Revised the same day after review, adding decisions D18–D41.

## Goals

Calcite exists for three reasons (D18):

1. **Plugin development.** The best plugin experience of any Minecraft server: safe by default, fast, hot-reloadable, testable, well documented and well tooled.
2. **Performance.** Faster than Paper and Folia at every player count, and scaling across cores.
3. **Vanilla parity.** Everything vanilla does, worldgen included, block for block. The exceptions are bugs and exploits, which are fixed and listed.

When they conflict, parity wins wherever players, farms or data packs could observe the difference. Performance wins wherever nothing is observable. The plugin API never forces a parity or performance compromise in core.

## Overview

Build Calx and Calcite in ten phases, and don't start a phase until the one before it has passed its gate. The oracle rig comes before any server code, and Calx grows alongside Calcite: each phase adds only the language features it needs. The exception is the foundations that are expensive to retrofit (memory safety, generics, modules, the tick model), which Phase 0 settles up front.

Rough estimate: 3–6 months with AI assistance for Phases 0–4. Bit-exact worldgen in three dimensions (Phase 5) could take that long by itself, and simulation parity after it is a long tail.

| Phase | Builds | Gate |
| --- | --- | --- |
| 0 | Design on paper | Sample addons and sketches written with no hand-waving; spec and host API v0 |
| 1 | Oracle rig | Vanilla agrees with itself; the scoreboard shows Calcite at 0% |
| 2 | Generated data tables | One command regenerates everything, byte-identical on rerun |
| 3 | Calx compiler core | RNG probes 100% bit-exact; tick-loop benchmark within 10% of Rust |
| 4 | Protocol and a flat world | A real client joins in online mode, walks around and chats |
| 5 | Chunks, storage, regions, worldgen | Worldgen suites pass in all three dimensions; worlds round-trip; one thread and many give identical results |
| 6 | Simulation | Suite parity where you want it; a survival session feels like vanilla |
| 7 | Plugin host | Five sample addons run natively and one as WASM; runaways are stopped; reload keeps state |
| 8 | Benchmarks and your own servers | MSPT recorded against Paper, Folia and Pumpkin; one of your servers runs on Calcite |
| 9 | Plugin SDK, tooling and docs site | A newcomer ships a tested plugin in under an hour using only the docs |

Phase 9 can overlap Phase 8.

The Phase 3 gate is the one to take seriously. If Calx can't reproduce vanilla's RNG exactly or keep up with Rust on a tick loop, stop and change Calx (D37) before building a server on it.

Task IDs (`P3.5`) and gate IDs (`G3.1`) are stable. Never renumber them, and add new tasks at the end of their phase. The docs and commits also cite internal task numbers:

- `CAL-n` covers the server, the rig, the plugin host and every gate.
- `CLX-n` covers the language, compiler, runtime, standard library and Calx tooling. A task that is all Calx, like `P0.3` or `P4.1`, is a `CLX-n` task.

Bugs and requests go to [GitHub issues](https://github.com/ellipog/calcite/issues).

**Rules for every phase**

- **Test first.** A feature starts as failing rig cases and is done when they pass. Progress is measured by the scoreboard, not by lines written.
- **Docs as you go.** A Calx feature isn't done until its reference page is written and the examples on it pass as tests (D40, D41). From Phase 7 the same applies to every host API function. Docs are never a later task.
- **You own the design, the model writes the code.** This plan, the decision log and `CALX_SPEC.md` are the source of truth. Give Opus small tasks against them, and let the rig, the compiler tests and the doc tests judge the result.
- **Bit-exact, not close.** Floats are compared as raw bits, so a near miss counts as a failure. The only exceptions are deliberate differences, such as fixed bugs and exploits, which the rig lists by name.
- **Keep vanilla material local.** The jar, any decompiled source and the full goldens stay out of both repos (D30). Commit only case inputs and hashes.
- **Grow Calx on demand.** Add a language feature when a Calcite phase needs it, with tests and docs, instead of building the whole language up front. The foundations Phase 0 settles are the exception.
- **Same inputs, same answer.** From the first multi-region test on, the same input log must give identical results with one region thread and with many (D21).
- **Track performance from Phase 3,** not just in Phase 8 (D34).
- **One version on `main`.** `main` follows one Minecraft version at a time, 26.4.1 now. See [Moving to new Minecraft versions](#moving-to-new-minecraft-versions).

## Phase 0: Design on paper

Settle the language, the tick model and the plugin API on paper before writing a compiler, because all three are expensive to change later. Plugins are native Calx first and WASM second, both built against one host API, so that API is the contract that matters most.

**How**

- **P0.1** Write the five sample addons in imagined syntax: a `/home` command with saved data, a chat filter, a custom mob drop, a teleport that crosses regions, and a timed world event. See `plugins/samples/README.md` for what each one has to test.
- **P0.2** Sketch three pieces of Calcite in imagined Calx: the tick loop with D20's phases, one region actor and one packet handler.
- **P0.3** Write `CALX_SPEC.md` v0 from what those needed. It must settle every "Must" in the spec skeleton:
  - Java-exact integer and float semantics
  - memory safety, handles and panics (D23–D25)
  - generics, interfaces and modules (D26)
  - strings and Java-compatible collections (D27, D28)
  - region actors and the tick phases (D19–D21)
  - FFI
  - what Calx leaves out
- **P0.4** Inventory vanilla's world-wide systems in `docs/global-systems.md`: every system that reads or writes beyond one region, where it runs (global phase or region), and whether it becomes a deliberate difference. Start with these:
  - commands and entity selectors, and data pack functions
  - sleeping
  - the phantom, patrol, wandering trader and cat spawners
  - raids, the world border, weather and time, and the dragon fight
  - maps, scoreboards and the player list
  - chunk tickets that cross regions (ender pearls, portals)
- **P0.5** Write the host API sketch in `plugins/api/HOST_API.md`, once for both kinds of plugin, with the plugin model built in:
  - one instance per region plus one global instance, with messages between them
  - host API only unless the plugin is trusted
  - chunky calls and handles
  - versioning and doc comments on everything
- **P0.6** Define the Phase 3 tick-loop benchmark in `calx/docs/benchmarks.md`, so the gate is fixed before the compiler exists. It should cover palette-container reads and writes, entity physics in doubles, hash-map work and actor messages.
- **P0.7** Keep the decision log current. Every settled question goes in it, numbered in order.

**Done when**

- [x] **G0.1** All five addons and all three sketches are written without hand-waving over a missing feature
- [x] **G0.2** `CALX_SPEC.md` v0 settles every "Must" in it
- [x] **G0.3** The host API sketch covers every call the five addons make
- [x] **G0.4** Every entry in the global-systems inventory has a home
- [x] **G0.5** The benchmark is defined

## Phase 1: Oracle rig

Build the rig before any server code, so every feature is measured from the day it starts. Begin with the cheap pure probes and add the heavier pieces just before the phase that needs them.

**How**

- **P1.1** Keep your own `server-<version>.jar` in the gitignored `oracle/jars/` folder, downloaded from Mojang and checked against the SHA-1 in Mojang's manifest. `oracle/fetch.calx` does it (P2.4).
- **P1.2** Write the vanilla adapter in Java 25: boot, a probe dispatcher over stdin/stdout, and the first probes (RNG, NBT, text components). The jar has been unobfuscated since 26.1, so the adapter calls vanilla by its real names, with no mapping step.
- **P1.3** Write the runner: case files, golden recording, hashes in `expected/<version>/`, the self-check and the scoreboard. Done: `rig/runner/rig.calx`, first in Python and in Calx since D637.
- **P1.4** Make the self-check vary everything vanilla itself might be sensitive to, not just run it twice: JVM restarts, worker thread counts and generation order. Quarantine anything that varies, or list it as a deliberate difference. Done: generation order does change vanilla's answer, so it's tested by cases in each order rather than by a variant, and Calcite matches each (D278).
- **P1.5** Add a `Math` against `StrictMath` probe for every transcendental function vanilla calls (`sin`, `cos`, `tan`, `atan2`, `exp`, `log`, `pow` and so on), and run it on Windows and on Linux. Done: HotSpot's x86-64 intrinsics differ from `StrictMath`, and can't be matched without copying GPL code. So the rig's reference is vanilla with the intrinsics off, where `Math` is exactly `StrictMath`, and default vanilla is recorded too, to measure the gap (D60).
- **P1.6** Add a Calcite adapter stub that answers "unimplemented" to every probe.
- **P1.7** Write `rig/PROTOCOL.md` for the adapter wire format: a JSON header plus raw byte blobs, sharing no code with Calcite.
- **P1.8** Keep a registry of deliberate differences in `rig/differences/`: each fixed vanilla bug or exploit, the cases it affects, and why. The scoreboard reports these separately instead of counting them as failures.
- **P1.9** Set up CI on Windows and Linux. Because only hashes are committed, CI can check Calcite without the vanilla jar. Done: it runs Calcite's tests, the runner's own tests and the committed hashes. `tools/ci_plan.calx` picks what a change needs.

**Add later, just before the phase that needs it**

| Rig piece | Add before |
| --- | --- |
| Command parse probe (inputs generated from the command tree, plus fuzzing) | Any time after Phase 2 |
| Java collection probes (iteration order of `HashMap`, `HashSet` and fastutil maps) | Phase 3 |
| Protocol bot and packet normalizer | Phase 4 |
| Input log recording and replay tools | Phase 4 |
| Noise, worldgen and light probes; canonical chunk format | Phase 5 |
| Canonical-order worldgen driver for vanilla (D29) | Phase 5 |
| Java agent: seeded randomness, tick control, RNG tape | Phase 6 |
| Sim probe with structure-file fixtures | Phase 6 |

**Done when**

- [x] **G1.1** Vanilla agrees with itself on every pure probe under the varied self-check, with any nondeterministic cases quarantined
- [x] **G1.2** The scoreboard shows Calcite at 0% across the board
- [x] **G1.3** CI runs on Windows and Linux

## Phase 2: Generated data tables

Generate every table from the vanilla jar instead of typing it, so moving to a new version means regenerating rather than rewriting.

**How**

- **P2.1** Run Mojang's data generator: `java -DbundlerMainClass=net.minecraft.data.Main -jar server-<version>.jar --all --output <dir>`, with Java 25. The options are `--all`, `--reports`, `--server`, `--dev`, `--validate`, `--input` and `--output`. The bundler unpacks its libraries into the working directory, so run it from the gitignored `oracle/work/`. Done: `oracle/datagen/datagen.calx` runs it, fetching the jar first, and drops the generator's timestamped `.cache/` (see [`oracle/datagen/README.md`](../oracle/datagen/README.md)).
- **P2.2** Write a converter that turns the reports into neutral input for Calx codegen: block states with global IDs and properties, registries, packet IDs per protocol state, the command tree and items. Done: `oracle/datagen/convert.calx` writes eight canonical tables, keeping every number's original text. Block states turned out to be pure arithmetic: consecutive IDs per block, mixed radix over the properties in name order. The converter checks every state against that rule, and the `block_state` probe confirms it against the live game.
- **P2.3** Split what is compiled in (block states, packet IDs) from what is loaded at startup (data packs: worldgen settings, loot tables, tags, recipes), so Calcite reads data packs the way vanilla does. Done: D61. What vanilla defines in code is compiled in, including item default components and the code-defined biome parameter lists. What its built-in data pack holds is loaded from the jar at startup.
- **P2.4** Write the jar fetch step for the build (D30), shared with the rig: read Mojang's version manifest, download the jar and check its SHA-1. Calcite gets its own runtime version in Phase 5. Done: `oracle/fetch.calx` (first `fetch.py`, D629), used by the adapter's build and the data generator step. The manifest is read once, to pin a version's URL, size and SHA-1 in the committed `oracle/versions.json`, so builds verify offline (D62).
- **P2.5** Write the cases for a block-state lookup probe (ID to properties and back), ready for when Calx can run them. Done: 104 cases in `cases/block_state/`, recorded against vanilla and repeatable under every self-check variant. Range cases cover every state and block ID with no game data in the repo. The parser cases found vanilla accepting trailing commas and leading zeros.

**Done when**

- [x] **G2.1** One command regenerates every table from a jar
- [x] **G2.2** Running it twice gives byte-identical output

## Phase 3: Calx compiler core

Build the smallest Calx that can run a tick loop and talk to C, written from zero. Then prove the two things everything else depends on: Java-exact math and native speed.

**How**

- **P3.1** Write the Rust version of the P0.6 benchmark and run it on both platforms.
- **P3.2** Build the compiler in C++ with CMake and Ninja: lexer, parser, type checker and C emitter, with clang compiling its output. Goose's design notes are worth reading for ideas, but no code is reused.
- **P3.3** Core language:
  - structs, enums with pattern matching, and functions
  - generics and interfaces, and modules with separate compilation (D26)
  - fixed-width integers with Java's semantics
  - bounds-checked arrays and optionals
  - arenas, `unsafe` and `extern` FFI, and panics (D23–D25)
- **P3.4** Java-exact semantics in the emitted C:
  - `-ffp-contract=off` and no fast-math
  - every case in the spec's integer list
  - vanilla's RNGs: java.util.Random's LCG, Xoroshiro128++ and the positional random factories, which need MD5
- **P3.5** A runtime library in C for Windows and Linux, with macOS later:
  - event-driven sockets (IOCP and epoll, D33), threads and typed queues
  - a monotonic clock and plugin library loading
  - zlib, lz4, hashes and crypto written in the runtime, and TLS from the system (D118, which replaces D32)
  - an HTTPS client for Mojang's session server

  Use clang on both platforms, and build and test on both from the first commit.
- **P3.6** Start the standard library: Java-compatible collections (D27) and strings (D28), checked against Java by the collection probes.
- **P3.7** Region actors, minimal at first: spawn an actor, send a flat message, receive it, and a lockstep tick barrier that delivers messages in a fixed order (D19, D20).
- **P3.8** Write the Calcite adapter in Calx: stdin/stdout and enough JSON to read `PROTOCOL.md` headers, answering the RNG probes.
- **P3.9** A compiler test suite of small Calx programs with expected output, run on every change in CI on both platforms. Docs examples run as part of it (D41).
- **P3.10** Debugging support: emit `#line` directives so debuggers and profilers on both platforms show Calx source lines, and make compiler errors readable. Editor support starts here (D65): a VS Code extension with a TextMate grammar, the compiler's errors as you type through `calx check --json`, and running files.
- **P3.11** Start performance tracking (D34): run the benchmark per commit and keep the results in `bench/`. Have the emitter add `restrict` where ownership proves there's no aliasing.
- **P3.12** Write the reference page for every feature as it lands (D40), and move its section out of `CALX_SPEC.md`. Start the guide with a first tutorial once there's enough language to write one.
- **P3.13** Make the type checker as strict as D63 says: exact-only `T(x)`, named lossy conversions, no implicit optionals, no dropped values, no unused names or shadowing, and parentheses where precedence surprises. Every rule gets a compile-fail test.
- **P3.14** Make builds fast (D64): a cache of objects keyed by their C text, parallel clang, a prebuilt runtime, lld, and `calx run` reusing an unchanged executable. Track build time per commit next to run time in `bench/`.

**Done when**

- [x] **G3.1** RNG probes are 100% bit-exact against vanilla
- [x] **G3.2** The tick-loop benchmark runs within about 10% of the Rust version on both platforms. If it doesn't, follow D37 before going further.
- [x] **G3.3** Every shipped language feature has a reference page, and every example in the docs passes in CI
- [x] **G3.4** On the reference machine, `calx run` on a small program takes under half a second from a cold cache and under 50 ms when nothing changed, and changing one module of the benchmark rebuilds it in debug mode in under a second

## Phase 4: Protocol and a flat world

Get a real 26.3 client connected and walking around before any real world exists.

**How**

- **P4.1** Add packet codegen to Calx: declare a packet's fields once and generate its reader and writer.
- **P4.2** Handshake and status, so the server shows up in the multiplayer list.
- **P4.3** Login, in this order:
  1. Offline mode.
  2. Online mode: RSA key exchange, AES/CFB8 encryption, and Mojang session authentication over HTTPS with the SHA-1 server hash. Minecraft 26.4 exchanges X25519 keys instead, which Calcite now does.
  3. Compression.
  4. Velocity's modern forwarding (HMAC-SHA256), so Calcite can run behind a proxy.
- **P4.4** Configuration state: registry data, known packs, tags and feature flags.
- **P4.5** Play state: join (with the SHA-256 hashed seed), a flat world sent as simple chunks, movement, keep-alive and chat. Start with unsigned chat (offline mode, `enforce-secure-profile=false`), then add signed chat: chat sessions, message chains and acknowledgements of recently seen messages.
- **P4.6** The network layer (D33):
  - the network layer owns connections and routes packets to the region that owns each player
  - encoding, compression and encryption run off the region threads
  - each connection flushes once per tick
- **P4.7** The input log (D21): record every handled packet with the tick that handled it, and add a replay mode.
- **P4.8** Point the rig's protocol bot at both servers and compare sessions packet by packet.
- **P4.9** Hardening: size limits on every packet and every decompressed payload, connection throttling, and a fuzzer on each packet decoder.
- **P4.10** Add a fixed bot scenario to performance tracking (D34).

**Done when**

- [x] **G4.1** A real client joins in online mode, walks around and chats, with signed chat on
- [x] **G4.2** The login and configuration protocol suites pass
- [x] **G4.3** A recorded session replays to identical output

## Phase 5: Chunks, storage, regions and worldgen

Make the world real: storage that vanilla can read, Folia-style regions on a lockstep tick, and terrain that matches vanilla block for block.

**How**

- **P5.1** Palette containers for block states and biomes as Calx primitives, plus chunk sections and heightmaps.
- **P5.2** Read and write the whole world folder, not just the region files, in the current version's format. Worlds saved by older versions are upgraded as vanilla upgrades them, which D31 left to vanilla and CAL-74 added since (D1172, D1182, D1487):
  - `region/`, `entities/` and `poi/`
  - `level.dat` and `playerdata/`
  - advancement and stats files
  - `data/`: maps, raids, scoreboard, command storage and random sequences

  Test round trips: a vanilla world loaded and saved by Calcite must open in vanilla unchanged.
- **P5.3** Crash-safe saving: write files atomically, and autosave each region without pausing its tick.
- **P5.4** Build regions in steps: one region, then several fixed regions, then regions that split and merge as players move (D22).
  - Every tick runs the global phase, the region phase and then message exchange (D19, D20).
  - Global state such as world time, weather, entity IDs, scoreboards and the player list lives in the central world actor.
  - Run every test with one thread and with many.
  - Done in Phase 5 (D283): the layout, which splits and merges as players move, the world phase by region, and the check that a session recorded on many threads replays on one. In the server, one owner holds every chunk, entity and player (D2279, D2568), and `parallel-regions`, on by default from three processors, runs natural spawning, random ticks and precipitation by region (CAL-2804, [D2575](decisions/D2575.md), [D2607](decisions/D2607.md)). Giving regions their own entity turns, random streams and mob caps (CAL-1580) is only for tests (CAL-101). [`global-systems.md`](global-systems.md) says what runs where.
- **P5.5** Chunk tickets and load levels as vanilla has them: view distance, simulation distance, entity ticking range, forced chunks, and portal and ender pearl tickets. What's loaded and ticking decides how farms behave, so this gets its own parity suite.
- **P5.6** Chunk loading and generation run as jobs off the region threads, and their completions go into the input log (D21).
- **P5.7** Lighting: sky light and block light, checked by the light probe.
- **P5.8** Load data packs at startup: the built-in pack from the client jar's data (D30, D140), plus the world's own packs. They mustn't slow the start much. The boot cache's key takes in each pack's path, size and modification time, and each file's for a pack that's a folder, so an unchanged world still starts from the cache. On a miss, the packs' files are read and parsed in parallel, and the cache is written again.
- **P5.9** Worldgen in vanilla's stage order, with a probe per stage: noise and density functions, biomes, terrain shape, surface, carvers, features, then structures. Features are decorated in the 3×3-colored order (D29), and the rig drives vanilla in the same order.
- **P5.10** The Overworld first, then the Nether and the End.
- **P5.11** Cache chunk packets: encode each chunk once and send the same bytes to every player who needs it.
- **P5.12** Pregenerate chunks, built in, as the Chunky mod does: `/pregen` with Chunky's subcommands generates every chunk in an area, a center and radius or the world border, in any of the usual shapes, region by region or in rings or a spiral.
  - Progress, rate, time spent and time left go mostly to the console and its dashboard, and now and then to chat for whoever started it, with no boss bar (Elliot, 2026-11-02).
  - A window of chunks is held at once, each until it's full and lit, then let go, so it's saved and unloaded, and memory stays flat (D275). Chunks saved full are read, not generated again.
  - A task's state is saved beside the world, so it resumes after a pause, a restart or a crash.
  - A pregenerated chunk is the chunk a player walking there would have generated (D29).
  - Phase 8 times it against Chunky on Paper and Folia.

**Done when**

- [x] **G5.1** The worldgen suites pass on the seed grid in all three dimensions
- [x] **G5.2** Worlds round-trip between vanilla and Calcite
- [x] **G5.3** One-thread and many-thread runs of the same input log give identical results

## Phase 6: Simulation

This is the long tail, and the scoreboard is how you track it. Work outward from the tick loop, in the order systems depend on each other.

**How**

- **P6.1** Copy vanilla's order of work inside a tick exactly, mapped onto the tick phases. Turn on the agent's seeded randomness and keep the RNG tape running from here on.
- **P6.2** Blocks: neighbor updates, scheduled and random ticks and fluids, then redstone (wire, repeaters, comparators, then pistons). Use the Java-compatible collections wherever vanilla's iteration order shows, starting with redstone wire.
- **P6.3** Players and items: inventories and containers, placing and breaking blocks, crafting.
- **P6.4** Entities: movement and collision, then mobs (AI goals, pathfinding, brains), then spawning.
- **P6.5** Combat, damage, effects, enchantments, loot tables, advancements and scoreboards.
- **P6.6** Commands: a parser driven by the generated command tree, then the commands themselves. Selectors and anything else that can reach beyond a region run in the global phase (D20).
- **P6.7** The rest of the data pack system: functions, predicates, item modifiers, recipes, `/reload` and `/datapack`.
- **P6.8** The world-wide systems from the Phase 0 inventory.
- **P6.9** Build test contraptions in vanilla, save them as structure files, and use them as sim fixtures. Vanilla's data-driven GameTest framework (`/test`) may already be able to run them in vanilla, so check that before building a custom harness.

Command parsing is a pure probe, so it can run in parallel with any phase after Phase 3.

**Done when**

- [x] **G6.1** Each suite's parity is where you want it on the scoreboard
- [x] **G6.2** You can play an ordinary survival session on Calcite without noticing a difference
- [x] **G6.3** Nothing in [parity/](parity/README.md) is left: Calcite has every feature vanilla 26.3 has ([D1152](decisions.md))
- [x] **G6.4** A second gap audit, run once G6.3 holds by fresh agents on slices none of them had before and without the old rows, finds nothing left unfixed; another round runs where one finds a lot (CAL-520, [D1161](decisions.md))
- [x] **G6.5** Every area in [parity/](parity/README.md), and those the audit called done, has its vanilla behaviour run by some rig session, and what those sessions show is fixed (CAL-521, [D1161](decisions.md))

Performance work (CAL-101, CAL-152, CAL-169, CAL-479) waits for G6.3 to G6.5.

## Phase 7: Plugin host (native Calx first, then WASM)

Plugins come in two kinds, both built against one stable `calcite_v1` host API using today's Calx (no imagined syntax). Native Calx plugins are the priority and run at full speed; WASM addons add sandboxing and plugins written in other languages with identical API capabilities. Beyond events and commands, plugins can wrap or replace whole game systems (worldgen, mob AI and pathfinding, combat, physics, dynamic worlds and chunk storage, authentication, and packets) and register extensible custom registries (blocks, items, components, entities, block entities, fluids, menus, recipes) plus modloader handshake/configuration tasks so full server-side mod ports like Create can run on Calcite. The host didn't wait for parallel lockstep regions (`CAL-101`) and parallel work inside a region (`CAL-1561`): plugins run the same with one owner or several, and that work goes on beside it. See [`docs/plugins/DESIGN.md`](plugins/DESIGN.md) for the full architecture (`D2274`).

**How**

- **P7.1** Define the single machine-readable `calcite_v1` ABI spec and code generator producing host dispatch, the native Calx SDK (`plugins/sdk/`), WASM imports, and reference docs (doc comments required on every item, D41, `CAL-1562`).
- **P7.2** Native Calx plugins: compile each to a stable C-ABI shared library (`calx build --plugin` / `--cdylib`, `CLX-390`, `CLX-620`) against `calcite_v1` and load them in parallel at startup. Startup is timed per plugin, slow plugins are logged, and deferrable work runs after listening. Supports `.calcite` multi-platform zip bundles, loose dev binaries, and opt-in cached dev source-plugin compilation (`compile-source-plugins`, `CAL-1563`).
- **P7.3** Tick budgets for native plugins: compiler-inserted cheap budget checks at loop back-edges and recursion entries in `--plugin` builds (`CLX-6`), stopping runaways without a sandbox (`10 ms` tick / `500 ms` worldgen defaults).
- **P7.4** Native plugin limits and isolation: a plugin built from source can't use `unsafe`/`extern` outside SDK glue unless it's in `trusted-plugins` (D15, D23), while a prebuilt native library loads with a warning unless `require-trusted-plugins=true` (D2502); each plugin instance allocates from its own isolated heap freed wholesale on panic or unload (`CLX-74`), stopping only that plugin while the region keeps ticking (D25), broadcasting loud terminal/log/OP-chat alerts on auto-disable (`5` faults in `60 s`), with crash-guard `/quarantine` attribution for trusted native crashes.
- **P7.5** Hot reload and hot-restart integration: barrier-synchronized live plugin reload keeping host-owned state, running `@migrate` hooks, and handling synced-registry diffs (configurable: warn and require `/restart` by default, or live client reconfigure), plus pre-warmed hot-restart handoff carrying plugin session state, active tasks, in-flight messages, and contract checks (`CAL-1570`).
- **P7.6** Per-plugin profiling integrated into `src/server/profiler.calx`, `/tps`, `/mspt`, `/health`, `/profile`, lag spike autopsies, and the `calcitemc.com/profile` viewer, always on with zero hot-path allocations (`CAL-1570`).
- **P7.7** Host API semver stability (D35, semantic version-resilient APIs separated from protocol-pinned raw packet APIs), plugin persistent/session NBT storage beside the world (D36) integrated with atomic saves and the rescue journal, and plugin data packs wired into the boot cache (`CAL-1564`).
- **P7.8** Permissions: `@permission` nodes with defaults by op level, replaceable by a region-cached `PermissionProvider` plugin (`CAL-1564`).
- **P7.9** Inter-plugin APIs and events: typed `@export_service` / `@export_fn` and plugin-defined `@event` routed across Native <-> Native, Native <-> WASM, and WASM <-> WASM (`CAL-1569`).
- **P7.10** WASM second: ship Wasmtime (D17) as a sidecar shared library loaded lazily via `std.c.CLibrary` (Option B), expose the exact same `calcite_v1` imports with per-worker-thread `Store` pools for parallel regions and worldgen, enforce fuel/epoch budgets and `64 MiB` default linear memory caps, and enforce per-plugin capabilities. Calx builds for `wasm32` from the same source (`CLX-7`, `CAL-1571`).
- **P7.11** Write the plugin developer guide in `docs/plugins/` alongside the host and update `plugins/api/HOST_API.md` and `plugins/samples/README.md` across all 7 languages (`CAL-1573`).
- **P7.12** Port the five sample addons (`homes`, `chatfilter`, `zombieheart`, `tpa`, `supplydrop`) plus three showcase plugins (custom worldgen, custom mob AI/combat, and modded-client custom registries/config tasks) as native plugins, and compile at least one sample and the worldgen showcase to WASM from the same source (`CAL-1572`).
- **P7.13** Full Tier 1 bitmask-gated event surface (`CAL-1566`), append-only extensible custom registries + modloader handshake/config tasks (`CAL-1565`), and Tier 2 replaceable game system providers (`CAL-1567`, `CAL-1568`, `CAL-1569`), with priority winners and loud log/OP-chat warnings on exclusive conflicts. World storage providers are their own workstream, `P7.13f`, apart from worldgen and dynamic worlds (`P7.13c`).
  - **P7.13c** Worldgen providers and dynamic worlds (`CAL-1567`): generation, `/locate`, `/pregen`, and creating and unloading worlds. A dynamic world names its storage when it's created, and the storage itself follows `P7.13f`.
  - **P7.13f** World storage providers ([`docs/plugins/STORAGE.md`](plugins/STORAGE.md), `CAL-1715`, `D2280`, `D2281`). Required for Phase 7: pinned per-world providers in a dedicated off-tick storage context, one writer instance per world and dimension store at a time that keeps its memory between calls and reaches only that host-placed store, keyed by world, dimension, record kind and coordinates, for chunk, entity and POI records with vanilla's deletions as tombstones, fenced with the rescue journal, with no silent fallback (P0, `CAL-1716`); and lossless section deltas, optional save batches and bounded scoped I/O (P1, `CAL-1717`). The host offers these as opt-in additions, Anvil stays the default, and a backend may keep the 1.0 whole-NBT ops. Production tooling (P2, `CAL-1718`) comes before recommending a provider for production; snapshots and clones (P3, `CAL-1719`) are optional. Neither is part of a gate.
- **P7.14** Deterministic async plugin I/O (HTTP, WebSockets, scoped file I/O, built-in per-plugin SQLite, capability-gated TCP/UDP) recorded in the `server.link` input log for deterministic `--replay` (D21, `CAL-1564`).
- **P7.15** Full server-feature integration (`CAL-1570`) and [free official plugin directory](plugins/DESIGN.md#7-official-free-plugin-directory-cal-1574) (`CAL-1574`, `D2283`):
  - Server: `/update --plugins`, `/upgrade` refusal on incompatible plugins with `--force` override, backups and rollback (`src/server/updater.calx`), Ed25519 + SHA-256 verification of approved releases, custom indexes, Management RPC, RCON, GS4 Query and console dashboard.
  - Directory: every new digest, whether an initial release, an update or replacement bytes, is staged as pending. One admin review panel covers every plugin, including Mod Ports, and approves or rejects the exact plugin ID, literal version and SHA-256. Only an approved release is signed, published, installed or auto-updated, and a pending or rejected update leaves the last approved release in place. Manual and BYO-CI OIDC submissions go through the same review, and no badge or provenance replaces it.
  - Mod ports: listings with a "Mod port" tag, among the others in the store, for community-maintained server-side ports outside Calcite core, showing server and player requirements per supported combination, the original project link, credits for original authors and port maintainers, the license or permission basis, and unofficial status unless the original project confirms it.

**Done when**

- [x] **G7.1** Five samples plus worldgen, mob AI/combat, and modded-client showcase plugins run natively. The server tests cover Homes (`plugin_homes`, `plugin_homes_restart`, `plugin_homes_wasm`, `plugin_homes_wasm_restart`, [#206](https://github.com/ellipog/calcite/pull/206)), Chat filter (`plugin_chatfilter`, [#512](https://github.com/ellipog/calcite/pull/512)), Teleport requests (`plugin_tpa`, [#513](https://github.com/ellipog/calcite/pull/513)), Zombie heart (`plugin_zombieheart`, [#613](https://github.com/ellipog/calcite/pull/613)), Supply drops (`plugin_supplydrop`, [#614](https://github.com/ellipog/calcite/pull/614)), the modded-client showcase (`plugin_modded_showcase`, [#562](https://github.com/ellipog/calcite/pull/562)), and the packaged worldgen and mob AI/combat showcases (`plugin_worldgen_showcase` and `plugin_mob_ai_showcase`, [#678](https://github.com/ellipog/calcite/pull/678)).
- [x] **G7.2** At least one sample and one system-override plugin also run as WASM, built from the same source. `plugin_tpa` and `plugin_chatfilter` run both builds on a test server; `plugin_terrain_jobs` and `plugin_terrain_jobs_wasm` exercise the Ridge terrain provider and compare blocks and biomes across builds. All four passed in Linux debug and release with leak checks at `cbd2ef21`.
- [x] **G7.3** A runaway or panicking plugin of either kind is stopped without hurting the tick or leaking memory. `plugin_goals` checks panic, heap exhaustion, repeated host reads, and a pure loop within a 50 ms tick, with clean disable and heap release. `plugin_clock_replay` replays the exact native stop poll. Both passed in Linux debug and release with leak checks.
- [x] **G7.4** Live plugin reload and pre-warmed hot restart keep plugin state cleanly. `plugin_reload` checks append-only registry reconfiguration on the same connection. `hot_restart --only plugins` checks native and WASM session data, tasks, and mail through pre-warmed takeover, probation, and rollback. `plugin_live_services` checks that both guests wait until handoff to run their load hooks and resume carried state and tasks.
- [x] **G7.5** Every host API function, event, and provider has generated reference docs and a guide page that covers it. `plugin_abi` runs `gen_plugin_abi --check`, which fails on a missing or stale reference page or a missing translation in any language, and `check_plugin_guides` fails when a function, event or provider is not named on a guide page in every language. Both passed for 169 functions, 52 events and 14 providers in all 5 languages with 0 English fallbacks at `9311a82c`.
- [x] **G7.6** Zero-plugin vanilla parity and multi-region lockstep determinism hold with the plugin host active, and `--replay` reproduces plugin async I/O deterministically. The Vanilla comparator matched 175 join packets, `play` compares raw packets and recorded output across a join and teleport with and without the empty host, `rig/lockstep.calx` checks raw split-region replay and `plugin_defined_events` compares byte-identical packets with native and WASM plugins across distinct region owners at one and four workers ([#652](https://github.com/ellipog/calcite/pull/652)), and `plugin_live_services` proves both runtimes replay live HTTP, SQLite and file I/O through `calcite --replay` without repeating it and with identical packet and callback output ([#672](https://github.com/ellipog/calcite/pull/672)); the suites passed in Linux debug and release with leak checks at `89ff5d55`.
- [x] **G7.7** `/update`, `/upgrade`, `/profile`, `/quarantine`, rescue journal, and 5-language i18n checks pass with plugins loaded. With native and WASM plugins loaded together, `plugin_ops_gate` checks bare `/update`, `/update --plugins` installation, cold activation and rollback, `/upgrade` refusal, forced staging and rollback, and rescue journal replay for both runtimes ([#633](https://github.com/ellipog/calcite/pull/633)), plus `/profile`, `/mspt`, `/tps`, `/health`, `/quarantine`, RPC, RCON, Query and dashboard output, and localized output in all five languages; it and `plugin_live_services` passed in Linux debug and release with leak checks at `945f99d3`.
- [ ] **G7.8** Mod Ports listings show each supported combination's server and player requirements, the original project link, credits for original authors and port maintainers, the license or permission basis, and unofficial or confirmed official status. For both a regular plugin and a port, from manual and BYO-CI submissions, only the exact approved plugin ID, literal version and SHA-256 is published, installed or auto-updated through the directory, and a pending or rejected update leaves the last approved release available ([`DESIGN.md`](plugins/DESIGN.md#admin-review-and-release-checks-g78), `CAL-1574`)
- [ ] **G7.9** World storage providers' P0 and P1 (`CAL-1716`, `CAL-1717`) pass together on one build: Anvil parity with no provider, crash recovery through the rescue journal, the same results from native and WASM providers, no silent fallback when a pinned provider is missing, and a single-block save on the negotiated delta path that builds no whole-chunk NBT, journal included ([`STORAGE.md`](plugins/STORAGE.md#5-gate-g79), `CAL-1715`)

## Phase 8: Benchmarks and your own servers

Measure Calcite against the servers it would replace, then run it for real.

**How**

- **P8.1** Reuse the rig's bot as a swarm of 25, 50, 100 and 200 bots that walk, explore new chunks, build and fight.
- **P8.2** Run the same seed and script on Calcite, Paper, Folia and Pumpkin. Record MSPT (mean and 99th percentile), memory and CPU use per core. Time pregenerating the same area against Chunky on Paper and Folia, in chunks a second (P5.12).
- **P8.3** Profile the slowest systems and fix them, rerunning the rig after every fix.
- **P8.4** Soak test: run the bot swarm for a full day to catch memory leaks and slow drift in tick time.
- **P8.5** Operations: read vanilla's server.properties, ops, whitelist and ban files so a server folder moves over unchanged, and add the console, RCON, logs, metrics and crash reports.
- **P8.6** Move one of your own servers over, keeping backups. Because worlds round-trip, a vanilla or Paper server of the same version stays your fallback. Calcite upgrades an older world as it opens it, as vanilla does, and `--forceUpgrade` upgrades every chunk at once.

**Done when**

- [ ] **G8.1** MSPT is recorded at every bot count for all four servers
- [ ] **G8.2** One of your own servers runs on Calcite

## Phase 9: Plugin SDK, tooling and docs site

Make Calcite the best server to write plugins for. Determinism (D21) is the secret weapon here: a plugin test can replay a real session and get the same result every time.

**How**

- **P9.1** A `calx` CLI for plugins:
  - `new` (from templates), `build` and `test`
  - `run`: a dev server that hot-reloads on save
  - a plugin manifest with dependencies on other plugins
- **P9.2** A Calx language server (diagnostics, completion, go-to-definition, hover docs from the host API), which the VS Code extension from P3.10 switches to (D65).
- **P9.3** A plugin test harness: headless Calcite, scripted bots (the rig's bot) and recorded input logs replayed against the plugin, with assertions on world state and packets.
- **P9.4** The docs website, built from the Markdown both repos have been keeping since Phase 0 (D40). It covers the Calx guide and reference, the plugin guide, and the generated host API reference. The five samples become tutorials. The Calx part is at https://calxlang.com, built in `calx/site/` (D174, CLX-60). Calcite's own site, in [`site/`](../site/README.md), has the server guide, the plugin guide and the host API reference at https://calcitemc.com/docs.
- **P9.5** A profiler view for the per-plugin data from P7.6.
- **P9.6** SDKs for WASM addons in other languages, Rust first, generated from the host API.
- **P9.7** Custom content without client mods: helpers for data components, item models, dialogs and data-pack registries.

**Done when**

- [ ] **G9.1** Someone new to Calcite goes from nothing to a working, tested plugin in under an hour using only the docs
- [ ] **G9.2** The language server works in VS Code on Windows and Linux
- [ ] **G9.3** The docs website is live and is rebuilt from the repos on every merge

## Moving to new Minecraft versions

New drops arrive roughly quarterly, so treat each one as a routine update rather than a project. `main` supports one version at a time, 26.4.1 now. It moved from 26.3 to 26.4 on 2026-12-09 (D2261). The version it leaves gets a branch named after it, such as `26.3`, whose own nightlies `nightly.yml` can still build.

1. Pin the new jar in `oracle/versions.json`, fetch it with `oracle/fetch.calx` and regenerate the data tables.
2. Record new goldens and diff them against the old ones. That diff shows exactly how vanilla's behavior changed. Since the jar is unobfuscated, a diff of the decompiled code between versions is readable too.
3. Run Calcite against the new goldens. Every failure is a to-do item.
4. Bump the protocol version once the suites are back where they were, and port the new version's data fixes, so existing worlds are upgraded as they're opened.

## Decisions

Every decision is in [`decisions.md`](decisions.md), or from D2560 on in a file of its own in [`decisions/`](decisions/README.md), with the date and the phase it applies from. New ones go in `decisions/`.

Notes on licensing and legal questions:

- **License (D8, D2190).** Calcite is open source under the MIT License, copyright Aaen Studios. The plugin API, the SDK, the translation layer and Calx are MIT.
- **Copying code (D59).** Copy only when it's clearly the best option and its license is compatible with MIT, keeping the notice. GPL code can't be copied.
- GPL code can't go into an MIT project, which is one more reason not to read GPL servers. Pumpkin, Paper and Folia are GPL; Pumpkin's plugin API crates are MIT/Apache.
- **Hosts and contributors (D2190).** Anyone may run or offer Calcite, hosting companies and panels included, with no separate license ([`hosting.md`](hosting.md)). Contributions are licensed under MIT like the rest of Calcite, with no CLA.
- **The name.** "Calcite" can't be registered for software as it stands: Adobe holds CALCITE for its typeface, in the EU for computer software (EUTM 001012731, renewed to 2028) and in the US for font software (2449593), and Apache Calcite is the ASF's unregistered mark for a data framework. Using it for a Minecraft server is a different market from both, so Calcite keeps it, but a hosting business needs a name of its own to register.
- **Code written by agents.** Copyright needs a human author: the US Copyright Office's 2025 report and *Thaler v. Perlmutter* say so, and Norway's and the EU's originality test, the author's own intellectual creation, points the same way. How much of Calcite is protected depends on how much of it is Elliot's creative choices rather than generated text, which no court has measured for code. That limits any license. The record of Elliot's direction, in the plan, the decision log and the task history, is the evidence, and the brand and running Calcite best are the protection that doesn't depend on it.
- Bit-exact parity means reproducing Mojang's behaviour closely, and vanilla's code is easy to read now that it's unobfuscated. Mojang's code has no license that allows copying, so Calcite is written from it as a reference, in its own structure for regions and actors. Where the bits force it, the arithmetic still follows vanilla's, in the same order. That raises the same derivative-work question every third-party server lives with. Mojang's EULA and usage guidelines apply to what's published; I'm not a lawyer.
- **Third-party code.** Release archives ship Wasmtime's library, under the Apache License 2.0 with LLVM exceptions, beside the server. Calx's runtime writes its own lz4 and crypto (D118), and carries a few pieces of others' code: libdeflate, Żmij, bzip2's decoder table, SQLite and more. [`THIRD_PARTY.txt`](../THIRD_PARTY.txt) has every notice for what's in the binaries, and goes in each archive. Code copied or ported from elsewhere adds its notice there in the same change.
- For Bedrock, Geyser's standalone proxy translates to the Java protocol, so it should work in front of Calcite unchanged. Bedrock-only accounts would need an auth plugin along the lines of Floodgate.

## Repo layout

There are two repos side by side (D38). Everything derived from the vanilla jar stays gitignored; only case inputs and hashes are committed.

```
calx/
├─ compiler/             # C++: lexer, parser, type checker, C emitter
├─ runtime/              # C: sockets, threads, queues, compression, crypto (Windows + Linux)
├─ std/                  # Calx standard library, including Java-compatible collections
├─ tests/                # small Calx programs with expected output
├─ tools/                # editor support (VS Code, Zed, Vim, Helix, Sublime), installers, table generators
├─ bench/                # the tick-loop benchmark in Calx and Rust, and others; results per commit
├─ site/                 # calxlang.com
└─ docs/
   ├─ README.md          # docs index and page order
   ├─ CALX_SPEC.md       # designed but not yet built
   ├─ benchmarks.md      # Phase 0: the tick-loop benchmark definition
   ├─ reference/         # one page per shipped feature (normative)
   └─ guide/             # learning Calx, in reading order

calcite/
├─ src/                  # Calcite, written in Calx
│  ├─ rig/               # the Calcite adapter, the protocol bot (session.calx) and the benchmark swarm (swarm.calx)
│  └─ test/              # Calcite's tests, run by run.calx
├─ plugins/
│  ├─ api/               # the host API: HOST_API.md and the calcite_v1 schema everything else is generated from
│  ├─ sdk/               # the SDK plugins import, generated from the schema
│  ├─ directory/         # the plugin directory's schemas and examples
│  └─ samples/           # the five sample addons and three showcases
├─ oracle/
│  ├─ jars/              # gitignored: server-<version>.jar, fetched by fetch.calx
│  ├─ work/              # gitignored: the data generator's working directory
│  ├─ datagen/           # runs the data generator into generated/<version>/ and converts it
│  ├─ fetch.calx         # fetches and verifies the jar against versions.json (D62)
│  ├─ versions.json      # committed: each version's pinned jar URL, size and SHA-1
│  └─ vanilla-adapter/   # Java 25 harness and agent
├─ rig/
│  ├─ runner/            # Calx: dispatch, goldens, diff, scoreboard, sessions
│  ├─ differences/       # registry of deliberate differences
│  ├─ fixtures/          # the commands and inputs sessions play
│  ├─ lockstep.calx      # compares two Calcite builds tick by tick
│  └─ PROTOCOL.md        # adapter wire format and probe signatures
├─ cases/                # committed: inputs only
├─ expected/<version>/   # committed: hash of vanilla's output per case
├─ golden/<version>/     # gitignored: full vanilla outputs
├─ generated/<version>/  # gitignored: data generator output
├─ bench/                # the bot benchmark and others, with results per commit
├─ site/                 # calcitemc.com: the website, the docs and the plugin store
├─ tools/                # CI's planner and checks, the ABI generator, chart and media publishing
├─ deploy/, docker/      # the store's deployment, container images and hosting panel eggs
├─ prototypes/           # design prototypes
└─ docs/
   ├─ PLAN.md            # this file
   ├─ decisions.md       # the decision log up to D2559
   ├─ decisions/         # the later decisions, a file each
   ├─ global-systems.md  # Phase 0: world-wide systems and where each runs
   ├─ sketches/          # Phase 0: the tick loop, a region and a packet handler in imagined Calx
   ├─ guide/             # the server guide
   ├─ parity/            # the gap audit, scenario coverage and the generated checklist
   ├─ i18n/              # translations
   └─ plugins/           # the plugin guide, and the generated host API reference
```

## Toolchain

| Tool | Version | Needed for |
| --- | --- | --- |
| Java | 25 (26.x requires it) | Vanilla adapter, data generator |
| Calx | The nightly CI uses, or newer | Everything: the server, its tests, the rig and the tools. It brings its own clang and lld |
| Bun | 1.4.5, as CI pins | The website and its charts |
| Clang 23, CMake 4 and Ninja 1.13 | | Building Calx itself, with Rust for its Phase 3 reference benchmark |
| Linux and Windows | CI runs Ubuntu 22.04 and 24.04, and Windows Server | Both platforms from the first commit |

## Terms

The plan's working vocabulary, so it reads the same wherever you take it.

| Term | Meaning |
| --- | --- |
| Calcite | The Minecraft Java server, written in Calx |
| Calx | The language: compiled to C by a C++ compiler, then built with clang |
| Canonical order | The fixed chunk order (D29) in which both Calcite and the rig's vanilla driver decorate features |
| Central world actor | The one actor, also called the global actor, that owns global state such as world time, weather, entity IDs and scoreboards, and runs the global phase |
| Deliberate difference | A place where Calcite intentionally differs from vanilla, such as a fixed exploit, listed in the rig |
| Global phase | The part of each tick where the central world actor has exclusive access to the whole world (D20) |
| Golden | Vanilla's recorded output for one case; hashes are committed, full outputs stay local |
| Handle | A checked reference to an entity, player, chunk or block entity, used instead of a pointer (D24) |
| Host API | The functions Calcite exposes to plugins; native and WASM bindings and the reference docs are generated from it |
| Input log | The tick-indexed record of everything that enters Calcite from outside; replaying it reproduces a run exactly (D21) |
| Lockstep | Every region finishes tick N before any region starts tick N+1 (D19) |
| MSPT | Milliseconds per tick; the budget is 50 ms at 20 ticks per second |
| Native plugin | A Calx plugin compiled to a shared library and loaded at startup |
| Oracle rig | The test harness that runs the same inputs through vanilla and Calcite and compares the outputs |
| Probe | One named function both rig adapters implement, such as an RNG sequence or one generated chunk |
| Region | A group of chunks ticked by its own actor, Folia-style; regions split and merge as players move. The server runs one owner, `WHOLE`, that holds the world and ticks its entities. Natural spawning, random ticks, rain and snow run by region where there are several |
| RNG tape | A log of every random draw with its call site, used to find where two runs diverge |
| Scoreboard | The rig's report of passing cases per suite, and the only measure of progress |
| Trusted plugin | A plugin listed in `trusted-plugins`: its source may be built with `unsafe` and `extern`, and with `require-trusted-plugins=true` only a listed plugin's prebuilt library loads |
| WASM addon | A plugin compiled to WebAssembly and run by Wasmtime, whose library ships beside the server |
