---
title: Testing a plugin
description: Test a plugin on a real server with players, or the plugin host alone, in both runtimes and in replay.
---

# Testing a plugin

`plugins/test` in the Calcite repository is a package for tests, and `plugins/samples/template` is a small plugin that uses it. One command builds the plugin native and as WASM, then runs each test on a server and world of its own, with players on it.

## Test on a real server

You need:

- A checkout of the Calcite repository and Calx.
- A Calcite nightly newer than 29 December 2026, or Calcite 1.2 or later, unpacked with all its files. The archive has Wasmtime beside the server.
- `wasm-ld` on your `PATH` for the WASM build. It comes with `lld` on Linux and Homebrew, and with LLVM on Windows.

Run the template's tests:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

With `--accept-eula` you accept [Minecraft's EULA](https://aka.ms/MinecraftEULA). You need it once on each computer.

| Argument | What it does |
| --- | --- |
| `gift` | Runs only the tests with this text in their name |
| `--native` | Tests only the native build |
| `--wasm` | Tests only the WASM build |
| `--server` | The Calcite server to use. Without it, the variable `CALCITE` names the server, or `calcite` on your `PATH` is used |
| `--limit` | The seconds a test may take before it's ended and fails, 600 by default |

The command ends with status 1 if a test fails, so it works in CI as it is.

### Write a test

Copy `plugins/samples/template` to start your own plugin. In `calx.toml`, point `calcite` to `plugins/sdk` in your checkout, and in `tests/calx.toml`, point `calcite_test` to `plugins/test`.

A test is a function that gets a `Game`:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

The world is flat, with the grass at y -61, so players stand at y -60. It's always noon and clear, and no mobs spawn, fire spreads or crops grow unless the test changes that. Players are in survival and aren't operators. In commands, `bob` is called `AI-bob`. A server has at most 8 players.

| To | Use |
| --- | --- |
| Run a command | `g.command`, `g.command_fails`, `g.answers` |
| Let time go by | `g.runs(200)` runs 200 ticks as fast as it can |
| Check the world | `g.has_block`, `g.has_entities`, `g.logs` |
| Chat and use commands as a player | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Use a menu | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Check a player | `bob.has`, `bob.has_health`, `bob.is_at` |
| Move and build | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Use items and fight | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Check for anything else | `g.until("the shop is open", \|game\| ...)` |

A check waits until it's true, for at most 100 ticks. Give it another number with `ticks`, as in `bob.hears("Time's up", ticks: 600)`. `plugins/test/calcite_test.calx` describes every function.

### Files and restarts

- Files in `tests/server/` are copied to each server before it starts, such as `tests/server/plugins/welcome/config.toml`.
- `g.writes` writes a file while the server runs. A plugin reads its settings as it loads, so call `g.restarts()` after it. Players then have to join again with `bob.joins()`.
- `g.restarts()` keeps the world and saved data, so use it to test what your plugin remembers.
- `g.logs` finds only what the server has printed since it last started.
- A bundle's own `data/` loads only for the native build. To test a data pack with both, put its namespaces in `tests/server/plugins/<id>/data/`, such as `data/welcome/function/`.

### When a test fails

The output has the line in your test, what was expected and what was there, the step before it, and what your plugin logged. The server's folder stays, with its world and logs, and the last line says where it is.

A plugin that panics or runs out of time fails the test, even if every check passed.

## Test the host alone

The rest of this page tests a plugin inside a program, without a server. It's for work on Calcite itself and for what a server can't show, such as replays.

Start with [Your first native Calx plugin](first-plugin.md). Use its temporary directory and `src/try_hello.calx` runner, not a live server's `plugins` directory.

A world generator can also be [drawn and checked](../guide/maps.md#check-a-generator) without a test program.

## Check notices and logs

Call `PluginHost.start` with the test plugin's settings. Take notices immediately after startup and after each call you test. Fail on `Notice.Refused` or `Notice.Faulted`. Assert that `Notice.Loaded` names the expected plugin and version, and that `Notice.Log` has the expected plugin ID and message. For `hello`, expect `0.1.0` and `Hello from Calx!`. Compare those fields, not the console's formatted line or a timestamp. Shut the host down at the end.

A [live instance](live-instance.md#testing) needs a server with worlds, so test that through commands on a test server.

## Record and replay

For a replay test, start the host with `PluginHost.before_packs_with_inputs` and a recording `Link`. Drive the same inputs on a fresh host with a replay `Link` built from that recording. Check the results and notices again, and assert that the replay consumed the recorded decisions. If the behavior depends on a timeout, inject a clock rather than waiting for the machine to be slow.

## Run the same test in both runtimes

From the Calcite checkout root, run the clock replay test. The runner builds the native and WASM fixtures separately and uses a child process per runtime, so Windows can release the native library before cleanup.

Fetch the pinned vanilla server jar first.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Put `wasm-ld` on `PATH` and make Wasmtime available as described in [Building a WASM plugin](wasm.md). Check that the test actually ran both runtimes: look for `native ok` and `wasm ok`, with no Wasmtime skip message. The fixture in `src/test/plugin_clock_replay.calx` shows how to check which plugin loaded, drive its calls and compare its recorded and replayed verdicts.
