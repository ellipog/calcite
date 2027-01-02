---
title: Building a WASM plugin
description: Build a Calx plugin as a WebAssembly module, load it on Wasmtime, and pack it into a bundle as plugin.wasm.
---

# Building a WASM plugin

A WASM plugin is a WebAssembly module that Calcite runs sandboxed on Wasmtime. It calls the same `calcite_v1` functions as a native plugin, under the same capabilities, so one plugin source builds both ways. One module runs on every system the server runs on, and it loads without `trusted-plugins`.

Start in the temporary directory from [Your first native Calx plugin](first-plugin.md), with its four files. `calx build --target wasm32` links with `wasm-ld`, from LLVM's lld. If calx can't find it, install lld or put `wasm-ld` on your `PATH`.

## Build the module

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` doesn't change. In this build the SDK's host functions are imports from the module `calcite_v1`, and the plugin's `@export_c` functions are the module's exports.

## Run the loader

A loose `.wasm` reads its manifest from the `.toml` file of the same name beside it. Put the module and a copy of its manifest in a new `wasm` folder:

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

The runner below loads the `wasm` folder with no plugin trusted. `allow_download` lets it fetch Calcite's pinned Wasmtime build into `cache/` and check its SHA-256. A server never downloads Wasmtime.

`src/try_hello_wasm.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import plugin.wasm.{WasmConfig}
import server.i18n.{Locale}

fn main() {
    var settings = Settings { dir: String("wasm") }
    settings.wasm = some(WasmConfig { allow_download: true })
    var host = PluginHost.start(settings, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, runtime, _) => println("Loaded {id} {version} on {runtime}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello_wasm.calx
```

```text
hello: Hello from Calx!
Loaded hello 0.1.0 on wasm
```

## Pack the bundle

A bundle holds the module as `plugin.wasm` at its root, beside `plugin.toml`:

```sh
mkdir package &&
  cp plugins/hello/plugin.toml package/ &&
  cp plugins/hello/hello.wasm package/plugin.wasm &&
  path/to/calcite --pack-plugin package &&
  unzip -Z1 package.calcite
```

```text
plugin.toml
plugin.wasm
```

The same bundle can also hold native builds under `native/`, as [Packaging a native plugin](packaging.md) shows. Install it as `plugins/hello.calcite`. For development, `hello.wasm` and `hello.toml` can go in `plugins/` instead. Install one or the other: a second file with the same ID is refused as a duplicate.

## Which build runs

| The plugin has | It runs |
| --- | --- |
| A loose `.wasm`, or a bundle whose only build is `plugin.wasm` | On WASM |
| `plugin.wasm` and native builds for other systems only | On WASM |
| `plugin.wasm` and `src/`, with no native build | On WASM. The source isn't compiled |
| `plugin.wasm` and a native build for the server's OS and CPU | Native for an ID in `trusted-plugins`, otherwise WASM by default. With `require-trusted-plugins=true`, an unlisted bundle is refused unless `wasm-plugins` selects WASM |
| `plugin.wasm`, with its ID in `wasm-plugins`, or `wasm-plugins=*` | On WASM, trusted or not |

The [configuration guide](../guide/configuration.md#plugins) explains `trusted-plugins` and `wasm-plugins`.

## Capabilities

A WASM plugin requests capabilities in `plugin.toml` and is granted them by the same rules as a native one (see [Features and capabilities](../../plugins/api/HOST_API.md#features-and-capabilities)). By default a plugin gets the capabilities it requests except `ore_settings`, `pause_hold` and those listed under `deny` in `plugins/capabilities.toml`. With `require-trusted-plugins=true` it gets those granted on request, plus what `plugins/capabilities.toml` grants. In that mode an ID in `trusted-plugins` gets every capability it requests except `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player`, and `protect_mining`, on WASM as natively.

## Wasmtime

The server opens Wasmtime, a shared library, when the first WASM plugin loads. Calcite's release archives include it beside the server executable as `libwasmtime.so`, `wasmtime.dll` or `libwasmtime.dylib`, and `update` replaces it along with the server. `CALCITE_WASMTIME` names another file to use. Without the library, the server refuses each WASM plugin.

## What a WASM plugin can't do

- Reach the system directly. A `wasm32` build rejects `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` and Calx's other system modules when it compiles (see Calx's [WebAssembly target](https://calxlang.com/reference/command/#webassembly-wasm32)). Use the host's functions instead, such as [data and config](data-and-config.md) and [async I/O](async-io.md), under their capabilities.
- Run in parallel. `parallel for` runs its turns one after another.
- Import anything but the host's functions. The server refuses a module that imports from a module other than `calcite_v1`, apart from the hooks a Calx build adds itself.
- Load a data pack. A bundle's `data/` pack loads only for a plugin running native, and with `require-trusted-plugins=true` only for a trusted one. `data_pack_file` returns `unsupported`. [`data_pack_put`](registries.md#a-data-pack-of-its-own) works, and makes a pack as the plugin loads.

It also runs differently from a native build: `usize` is 32 bits, `plugin-heap-mb` caps the memory of each of its instances, a call over its time budget is stopped where it is, and a call that's stopped or panics loses what the module kept in memory between calls ([Faults](capabilities-and-budgets.md#faults)). The [configuration guide](../guide/configuration.md#plugins) gives the details.
