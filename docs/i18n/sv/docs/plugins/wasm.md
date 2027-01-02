---
title: Bygga en WASM-plugin
description: Bygg en Calx-plugin som en WebAssembly-modul, ladda den på Wasmtime och packa den i ett paket som plugin.wasm.
---

# Bygga en WASM-plugin

En WASM-plugin är en WebAssembly-modul som Calcite kör i en sandlåda på Wasmtime. Den anropar samma `calcite_v1`-funktioner som en native plugin, med samma behörigheter, så samma pluginkälla byggs på båda sätten. En modul körs på varje system som servern körs på, och den laddas utan `trusted-plugins`.

Börja i den tillfälliga katalogen från [Din första native Calx-plugin](first-plugin.md), med dess fyra filer. `calx build --target wasm32` länkar med `wasm-ld`, från LLVM:s lld. Om calx inte hittar den, installera lld eller lägg `wasm-ld` i din `PATH`.

## Bygg modulen {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` ändras inte. I det här bygget är SDK:ns värdfunktioner importer från modulen `calcite_v1`, och pluginens `@export_c`-funktioner är modulens exporter.

## Kör laddaren {#run-the-loader}

En lös `.wasm` läser sitt manifest från `.toml`-filen med samma namn bredvid den. Lägg modulen och en kopia av dess manifest i en ny `wasm`-katalog:

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

Körprogrammet nedan laddar `wasm`-katalogen utan att lita på någon plugin. `allow_download` låter den hämta Calcites låsta Wasmtime-bygge till `cache/` och kontrollera dess SHA-256. En server laddar aldrig ned Wasmtime.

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

## Packa paketet {#pack-the-bundle}

Ett paket håller modulen som `plugin.wasm` i sin rot, bredvid `plugin.toml`:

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

Samma paket kan också hålla native byggen under `native/`, som [Paketera en native plugin](packaging.md) visar. Installera det som `plugins/hello.calcite`. Under utveckling kan `hello.wasm` och `hello.toml` läggas i `plugins/` i stället. Installera det ena eller det andra: en andra fil med samma id nekas som en dubblett.

## Vilket bygge som körs {#which-build-runs}

| Pluginen har | Den körs |
| --- | --- |
| En lös `.wasm`, eller ett paket vars enda bygge är `plugin.wasm` | På WASM |
| `plugin.wasm` och native byggen bara för andra system | På WASM |
| `plugin.wasm` och `src/`, utan något native bygge | På WASM. Källkoden kompileras inte |
| `plugin.wasm` och ett native bygge för serverns operativsystem och processor | Native för ett id i `trusted-plugins`, annars WASM som standard. Med `require-trusted-plugins=true` nekas ett paket som inte står i listan, om inte `wasm-plugins` väljer WASM |
| `plugin.wasm`, med sitt id i `wasm-plugins`, eller `wasm-plugins=*` | På WASM, betrodd eller inte |

[Guiden om inställningar](../guide/configuration.md#plugins) förklarar `trusted-plugins` och `wasm-plugins`.

## Behörigheter {#capabilities}

En WASM-plugin begär behörigheter i `plugin.toml` och beviljas dem enligt samma regler som en native (se [Features och behörigheter](../../plugins/api/HOST_API.md#features-and-capabilities)). Som standard får en plugin de behörigheter den begär utom `ore_settings`, `pause_hold` och de som står under `deny` i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` får den de som beviljas på begäran, plus det som `plugins/capabilities.toml` beviljar. I det läget får ett id i `trusted-plugins` varje behörighet det begär utom `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` och `protect_mining`, på WASM liksom native.

## Wasmtime {#wasmtime}

Servern öppnar Wasmtime, ett delat bibliotek, när den första WASM-pluginen laddas. Calcites utgivningsarkiv har det bredvid serverns körbara fil som `libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib`, och `update` ersätter det tillsammans med servern. `CALCITE_WASMTIME` namnger en annan fil att använda. Utan biblioteket nekar servern varje WASM-plugin.

## Vad en WASM-plugin inte kan göra {#what-a-wasm-plugin-cant-do}

- Nå systemet direkt. Ett `wasm32`-bygge avvisar `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` och Calx andra systemmoduler när det kompileras (se Calx [WebAssembly-mål](https://calxlang.com/reference/command/#webassembly-wasm32)). Använd värdens funktioner i stället, som [data och konfiguration](data-and-config.md) och [asynkron I/O](async-io.md), med deras behörigheter.
- Köra parallellt. `parallel for` kör sina varv ett efter ett.
- Importera något annat än värdens funktioner. Servern nekar en modul som importerar från en annan modul än `calcite_v1`, utom krokarna som ett Calx-bygge lägger till själv.
- Ladda ett datapaket. Ett pakets `data/`-paket laddas bara för en plugin som körs native, och med `require-trusted-plugins=true` bara för en betrodd. `data_pack_file` returnerar `unsupported`. [`data_pack_put`](registries.md#a-data-pack-of-its-own) fungerar och skapar ett datapaket medan pluginen laddas.

Den körs också annorlunda än ett native bygge: `usize` är 32 bitar, `plugin-heap-mb` begränsar minnet för var och en av dess instanser, ett anrop som överskrider sin tidsbudget stoppas där det är, och när ett anrop stoppas eller får panik försvinner det som modulen hade i minnet mellan anrop ([Krascher](capabilities-and-budgets.md#faults)). [Guiden om inställningar](../guide/configuration.md#plugins) ger detaljerna.
