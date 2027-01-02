---
title: 构建 WASM 插件
description: 将 Calx 插件构建为 WebAssembly 模块，在 Wasmtime 上加载，并作为 plugin.wasm 打包进包中。
---

# 构建 WASM 插件

WASM 插件是 Calcite 在 Wasmtime 沙箱中运行的 WebAssembly 模块。它与原生插件调用相同的 `calcite_v1` 函数，受相同的能力约束，因此同一份插件源码可以构建成两种形式。一个模块可以在服务器支持的所有系统上运行，并且无需 `trusted-plugins` 即可加载。

从 [编写第一个原生 Calx 插件](first-plugin.md) 的临时目录开始，并保留其中的四个文件。`calx build --target wasm32` 使用 LLVM lld 中的 `wasm-ld` 进行链接。如果 calx 找不到它，请安装 lld，或把 `wasm-ld` 放到 `PATH` 中。

## 构建模块 {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` 无需修改。在这种构建中，SDK 的宿主函数是从模块 `calcite_v1` 导入的，插件的 `@export_c` 函数则是模块的导出。

## 运行加载器 {#run-the-loader}

单独的 `.wasm` 会从旁边同名的 `.toml` 文件读取清单。把模块和一份清单副本放进新建的 `wasm` 文件夹：

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

下面的程序在不信任任何插件的情况下加载 `wasm` 文件夹。`allow_download` 让它把 Calcite 固定版本的 Wasmtime 下载到 `cache/`，并校验其 SHA-256。服务器从不下载 Wasmtime。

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

## 打包 {#pack-the-bundle}

包把模块以 `plugin.wasm` 的名字放在根目录，与 `plugin.toml` 并列：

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

如 [打包原生插件](packaging.md) 所示，同一个包也可以在 `native/` 下放原生构建。把它安装为 `plugins/hello.calcite`。开发时也可以改为把 `hello.wasm` 和 `hello.toml` 放进 `plugins/`。两种方式只用一种：同一 ID 的第二个文件会作为重复项被拒绝。

## 运行哪个构建 {#which-build-runs}

| 插件包含 | 运行方式 |
| --- | --- |
| 单独的 `.wasm`，或唯一构建为 `plugin.wasm` 的包 | 以 WASM 运行 |
| `plugin.wasm`，以及只针对其他系统的原生构建 | 以 WASM 运行 |
| `plugin.wasm` 和 `src/`，没有原生构建 | 以 WASM 运行。不会编译源码 |
| `plugin.wasm`，以及针对服务器操作系统和 CPU 的原生构建 | 已列入 `trusted-plugins` 时优先运行原生构建，否则默认运行 WASM。开启 `require-trusted-plugins=true` 后会拒绝未列入的包，除非由 `wasm-plugins` 选择 WASM |
| `plugin.wasm`，且 ID 在 `wasm-plugins` 中，或 `wasm-plugins=*` | 无论是否受信任，都以 WASM 运行 |

`trusted-plugins` 和 `wasm-plugins` 的说明见 [配置指南](../guide/configuration.md#plugins)。

## 能力 {#capabilities}

WASM 插件在 `plugin.toml` 中申请能力，并按与原生插件相同的规则获得（见 [功能与能力](../../plugins/api/HOST_API.md#features-and-capabilities)）。默认情况下，插件会获得它申请的能力，但 `ore_settings`、`pause_hold` 和 `plugins/capabilities.toml` 中 `deny` 列出的能力除外。设为 `require-trusted-plugins=true` 时，它会获得申请即授予的能力，加上 `plugins/capabilities.toml` 授予的能力。在该模式下，`trusted-plugins` 中的 ID 会获得它申请的所有能力，`session_op`、`action_audit`、`udp_listen`、`tcp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`ore_settings`、`pause_hold`、`mine_as_player` 和 `protect_mining` 除外，在 WASM 上与原生相同。

## Wasmtime {#wasmtime}

服务器在加载第一个 WASM 插件时打开 Wasmtime 这个共享库。Calcite 的发布压缩包把它放在服务器可执行文件旁边，名为 `libwasmtime.so`、`wasmtime.dll` 或 `libwasmtime.dylib`，`update` 会把它与服务器一起替换。`CALCITE_WASMTIME` 可以指定要使用的其他文件。没有这个库时，服务器会拒绝每个 WASM 插件。

## WASM 插件不能做的事 {#what-a-wasm-plugin-cant-do}

- 直接访问系统。`wasm32` 构建会在编译时拒绝 `std.fs`、`std.net`、`std.process`、`std.thread`、`std.http`、`std.sqlite`、`std.c` 以及 Calx 的其他系统模块（见 Calx 的 [WebAssembly 目标](https://calxlang.com/reference/command/#webassembly-wasm32)）。请改用宿主的函数，例如 [数据与配置](data-and-config.md) 和 [异步 I/O](async-io.md)，并遵守相应的能力。
- 并行运行。`parallel for` 会依次执行每一轮。
- 导入宿主函数以外的任何东西。除了 Calx 构建自己添加的钩子外，服务器会拒绝从 `calcite_v1` 以外的模块导入的模块。
- 加载数据包。包中的 `data/` 只会为以原生方式运行的插件加载；设为 `require-trusted-plugins=true` 时，还必须是受信任的插件。`data_pack_file` 返回 `unsupported`。[`data_pack_put`](registries.md#a-data-pack-of-its-own) 可以使用，会在插件加载时创建数据包。

它的运行方式也与原生构建不同：`usize` 是 32 位，`plugin-heap-mb` 限制它每个实例的内存，超出时间预算的调用会在当前位置被停止，调用被停止或发生 panic 时，模块在调用之间保留在内存中的内容会丢失（见[故障](capabilities-and-budgets.md#faults)）。详情见 [配置指南](../guide/configuration.md#plugins)。
