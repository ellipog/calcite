---
title: Testing a plugin
description: Check a plugin's notices and logs, then test its behavior in both runtimes and in replay.
---

# Testing a plugin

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
