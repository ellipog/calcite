---
title: WASM プラグインのビルド
description: Calx プラグインを WebAssembly モジュールとしてビルドし、Wasmtime で読み込み、plugin.wasm としてバンドルにパッケージ化します。
---

# WASM プラグインのビルド

WASM プラグインは、Calcite が Wasmtime 上のサンドボックスで実行する WebAssembly モジュールです。ネイティブプラグインと同じ `calcite_v1` の関数を同じ権限で呼び出すので、1 つのソースから両方のビルドを作れます。1 つのモジュールがサーバーの動くすべてのシステムで動き、`trusted-plugins` なしで読み込まれます。

[初めての Calx ネイティブプラグイン](first-plugin.md) の一時ディレクトリで、その 4 つのファイルがある状態から始めます。`calx build --target wasm32` は LLVM の lld に含まれる `wasm-ld` でリンクします。calx が見つけられない場合は、lld をインストールするか、`wasm-ld` を `PATH` に置いてください。

## モジュールをビルドする {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` は変わりません。このビルドでは、SDK のホスト関数はモジュール `calcite_v1` からのインポートになり、プラグインの `@export_c` 関数はモジュールのエクスポートになります。

## ローダーを実行する {#run-the-loader}

単体の `.wasm` は、隣にある同じ名前の `.toml` ファイルからマニフェストを読みます。モジュールとマニフェストのコピーを新しい `wasm` フォルダーに置きます。

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

次のランナーは、どのプラグインも信頼せずに `wasm` フォルダーを読み込みます。`allow_download` により、Calcite が固定した Wasmtime のビルドを `cache/` にダウンロードし、その SHA-256 を確認します。サーバーが Wasmtime をダウンロードすることはありません。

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

## バンドルにパッケージ化する {#pack-the-bundle}

バンドルはモジュールを `plugin.wasm` としてルートに、`plugin.toml` の隣に持ちます。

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

[ネイティブプラグインのパッケージ化](packaging.md) にあるように、同じバンドルに `native/` 以下のネイティブビルドも入れられます。`plugins/hello.calcite` としてインストールします。開発中は、代わりに `hello.wasm` と `hello.toml` を `plugins/` に置くこともできます。どちらか一方だけをインストールしてください。同じ ID の 2 つ目のファイルは重複として拒否されます。

## どのビルドが動くか {#which-build-runs}

| プラグインにあるもの | 実行のされ方 |
| --- | --- |
| 単体の `.wasm`、またはビルドが `plugin.wasm` だけのバンドル | WASM で実行 |
| `plugin.wasm` と、ほかのシステム向けだけのネイティブビルド | WASM で実行 |
| `plugin.wasm` と `src/` があり、ネイティブビルドはない | WASM で実行。ソースはコンパイルされない |
| `plugin.wasm` と、サーバーの OS と CPU 向けのネイティブビルド | `trusted-plugins` にある ID はネイティブ、それ以外はデフォルトで WASM。`require-trusted-plugins=true` では、`wasm-plugins` で WASM を選ばない限り一覧にないバンドルを拒否 |
| `plugin.wasm` があり、ID が `wasm-plugins` にあるか `wasm-plugins=*` | 信頼の有無にかかわらず WASM で実行 |

`trusted-plugins` と `wasm-plugins` については [設定ガイド](../guide/configuration.md#plugins) を参照してください。

## 権限 {#capabilities}

WASM プラグインは `plugin.toml` で権限を要求し、ネイティブプラグインと同じ規則で付与されます（[機能と権限](../../plugins/api/HOST_API.md#features-and-capabilities) を参照）。デフォルトでは、`ore_settings`、`pause_hold` と `plugins/capabilities.toml` の `deny` に指定した権限を除き、プラグインが要求した権限が付与されます。`require-trusted-plugins=true` では、要求するだけで付与されるものに加え、`plugins/capabilities.toml` が付与するものを得ます。このモードでは、`trusted-plugins` にある ID は、ネイティブと同じく WASM でも、`session_op`、`action_audit`、`udp_listen`、`tcp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`ore_settings`、`pause_hold`、`mine_as_player` と `protect_mining` を除く要求したすべての権限を得ます。

## Wasmtime {#wasmtime}

サーバーは最初の WASM プラグインを読み込むときに、共有ライブラリである Wasmtime を開きます。Calcite のリリースアーカイブには、サーバーの実行ファイルの隣に `libwasmtime.so`、`wasmtime.dll`、`libwasmtime.dylib` のいずれかとして含まれており、`update` はサーバーと一緒にこれを置き換えます。`CALCITE_WASMTIME` で別のファイルを指定できます。ライブラリがないと、サーバーは WASM プラグインをそれぞれ拒否します。

## WASM プラグインにできないこと {#what-a-wasm-plugin-cant-do}

- システムに直接アクセスすること。`wasm32` ビルドは、`std.fs`、`std.net`、`std.process`、`std.thread`、`std.http`、`std.sqlite`、`std.c` などの Calx のシステムモジュールをコンパイル時に拒否します（Calx の [WebAssembly ターゲット](https://calxlang.com/reference/command/#webassembly-wasm32) を参照）。代わりに [データと設定](data-and-config.md) や [非同期 I/O](async-io.md) など、ホストの関数をその権限のもとで使ってください。
- 並列に実行すること。`parallel for` は各回を順番に実行します。
- ホストの関数以外をインポートすること。サーバーは、Calx のビルドが自ら加えるフックを除き、`calcite_v1` 以外のモジュールからインポートするモジュールを拒否します。
- データパックを読み込むこと。バンドルの `data/` パックは、ネイティブで実行されるプラグインの場合にだけ読み込まれます。`require-trusted-plugins=true` では、さらに信頼済みのプラグインに限られます。`data_pack_file` は `unsupported` を返します。[`data_pack_put`](registries.md#a-data-pack-of-its-own) は使え、プラグインの読み込み中にパックを作ります。

また、ネイティブビルドとは動作が異なります。`usize` は 32 ビットで、`plugin-heap-mb` はインスタンスごとのメモリの上限になり、時間の予算を超えた呼び出しはその場で止められ、呼び出しが止められたりパニックしたりすると、モジュールが呼び出しをまたいでメモリに保持していたものは失われます（[障害](capabilities-and-budgets.md#faults)を参照）。詳しくは [設定ガイド](../guide/configuration.md#plugins) を参照してください。
