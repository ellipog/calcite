---
title: Your first native Calx plugin
description: Build a plugin from source and read its startup message without starting a server.
---

# Your first native Calx plugin

On Linux, start at the root of a Calcite checkout with a Calx nightly that supports `--plugin` on your `PATH`. Copy the loader sources, the checkout's `calx.toml`, the package it depends on and the SDK from the same revision into a temporary directory. Create the four files shown below there, not in a live server's `plugins` directory.

```sh
work=$(mktemp -d) &&
  mkdir -p "$work/bench" "$work/plugins/hello" &&
  cp calx.toml "$work/" &&
  cp -R src "$work/src" &&
  cp -R bench/properties "$work/bench/properties" &&
  cp -R plugins/sdk "$work/plugins/sdk" &&
  cd "$work"
```

```text
calx.toml
bench/
  properties/
src/try_hello.calx
plugins/
  sdk/
  hello/
    plugin.toml
    calx.toml
    hello.calx
```

## Write the plugin

`plugins/hello/plugin.toml`

```toml
id = "hello"
version = "0.1.0"
api_version = "1.0"
```

`plugins/hello/calx.toml`

```toml
[package]
name = "hello"
version = "0.1.0"

[dependencies]
calcite = { path = "../sdk" }
```

Calcite looks for `hello.calx` by default because the plugin ID is `hello`. A plugin ID is 1 to 64 lowercase letters, digits, `_` and `-`, starting with a letter. It's also the namespace of the entries the plugin registers, so Calcite doesn't load a plugin with the ID `minecraft`, vanilla's namespace, or `calcite`, its own. The SDK's `abi.log` writes at level 2 (info) during load. The loader also requires `on_call`, even though this plugin handles no calls.

`plugins/hello/hello.calx`

```calx
import calcite.abi

@export_c("calcite_v1_on_load")
fn on_load(ctx: u64) -> i32 {
    return abi.log(ctx, 2, String("Hello from Calx!"))
}

@export_c("calcite_v1_on_call")
fn on_call(_ctx: u64, _kind: u32, _target: u64, _input_len: u32) -> i32 {
    return 0
}
```

## Run the loader

The runner below sets the equivalents of `compile-source-plugins=true` and `trusted-source-plugins=hello` directly. This permits a local `--safe-only` build, not a prebuilt library. Leave `trusted-plugins` empty. Native code runs in the host process, not in a sandbox. Only trust source you have reviewed.

`src/try_hello.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import server.i18n.{Locale}

fn main() {
    var host = PluginHost.start(Settings { compile_source: true, trusted_source: [String("hello")] }, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, _, _) => println("Loaded {id} {version}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello.calx
```

Run the command from the temporary directory. Look for both lines: the first comes from the plugin, the second confirms that the loader accepted it.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

To test a plugin on a real server, start from `plugins/samples/template` and follow [Testing a plugin](testing.md).
