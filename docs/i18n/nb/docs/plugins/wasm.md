---
title: Bygg en WASM-plugin
description: Bygg en Calx-plugin som en WebAssembly-modul, last den inn med Wasmtime og legg den i en pakke som plugin.wasm.
---

# Bygg en WASM-plugin

En WASM-plugin er en WebAssembly-modul som Calcite kjører i en sandbox med Wasmtime. Den kaller de samme `calcite_v1`-funksjonene med de samme rettighetene som en native plugin. Du kan derfor bygge begge fra samme kildekode. Én modul fungerer på alle systemer serveren kjører på, og kan lastes inn uten `trusted-plugins`.

Start i den midlertidige mappen med de fire filene fra [Din første native Calx-plugin](first-plugin.md). `calx build --target wasm32` lenker med `wasm-ld` fra LLVMs lld. Hvis calx ikke finner den, installer lld eller legg `wasm-ld` i `PATH`.

## Bygg modulen {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` forblir uendret. I dette bygget importeres host-funksjonene i SDK-et fra modulen `calcite_v1`, og pluginens `@export_c`-funksjoner eksporteres av modulen.

## Kjør lasteren {#run-the-loader}

En frittstående `.wasm` leser manifestet fra `.toml`-filen med samme navn ved siden av. Legg modulen og en kopi av manifestet i en ny mappe kalt `wasm`.

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

Testprogrammet nedenfor laster inn `wasm`-mappen uten å gi noen plugin særskilt tillit. Med `allow_download` kan det hente Wasmtime-versjonen Calcite har fastsatt, legge den i `cache/` og sjekke SHA-256. Serveren laster aldri ned Wasmtime.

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

## Lag pakken {#pack-the-bundle}

Legg modulen som `plugin.wasm` i roten av pakken ved siden av `plugin.toml`.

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

Samme pakke kan også inneholde native bygg under `native/` som vist i [Pakk en native plugin](packaging.md). Installer den som `plugins/hello.calcite`. Under utvikling kan du i stedet legge `hello.wasm` og `hello.toml` i `plugins/`. Velg én av delene. En fil til med samme ID avvises som et duplikat.

## Hvilket bygg som kjøres {#which-build-runs}

| Innhold i pluginen | Kjøremiljø |
| --- | --- |
| En frittstående `.wasm` eller en pakke der `plugin.wasm` er eneste bygg | WASM |
| `plugin.wasm` og native bygg bare for andre systemer | WASM |
| `plugin.wasm` og `src/`, uten native bygg | WASM. Kildekoden kompileres ikke. |
| `plugin.wasm` og et native bygg for serverens operativsystem og prosessor | Native for ID-er i `trusted-plugins`, ellers WASM som standard. Med `require-trusted-plugins=true` avvises en pakke som ikke står på listen, med mindre `wasm-plugins` velger WASM. |
| `plugin.wasm` med ID-en i `wasm-plugins`, eller `wasm-plugins=*` | WASM, uansett om pluginen er klarert |

[Konfigurasjonsguiden](../guide/configuration.md#plugins) forklarer `trusted-plugins` og `wasm-plugins`.

## Rettigheter {#capabilities}

En WASM-plugin ber om rettigheter i `plugin.toml` og får dem etter samme regler som en native plugin (se [Funksjoner og rettigheter](../../plugins/api/HOST_API.md#features-and-capabilities)). Som standard får en plugin rettighetene den ber om, bortsett fra `ore_settings`, `pause_hold` og dem som står under `deny` i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` får den rettighetene som gis på forespørsel, pluss dem `plugins/capabilities.toml` gir. Da får en ID i `trusted-plugins` alle rettigheter den ber om unntatt `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` og `protect_mining`, både i WASM og native.

## Wasmtime

Serveren åpner det delte biblioteket Wasmtime når den første WASM-pluginen lastes inn. I Calcites utgivelsesarkiver ligger det ved siden av serverprogrammet som `libwasmtime.so`, `wasmtime.dll` eller `libwasmtime.dylib`. Kommandoen `update` erstatter biblioteket sammen med serveren. Med `CALCITE_WASMTIME` kan du velge en annen fil. Uten biblioteket avviser serveren alle WASM-plugins.

## Dette kan ikke en WASM-plugin gjøre {#what-a-wasm-plugin-cant-do}

- Få direkte tilgang til systemet. Et `wasm32`-bygg avviser `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` og de andre systemmodulene i Calx ved kompilering (se [WebAssembly som målplattform](https://calxlang.com/reference/command/#webassembly-wasm32) i Calx). Bruk i stedet funksjonene til hosten med tilhørende rettigheter, som [data og konfigurasjon](data-and-config.md) og [asynkron I/O](async-io.md).
- Kjøre parallelt. `parallel for` kjører iterasjonene etter hverandre.
- Importere annet enn funksjoner fra hosten. Serveren avviser moduler som importerer fra andre moduler enn `calcite_v1`, med unntak av krokene Calx legger til under bygging.
- Laste inn en datapack. En datapack i `data/` i pakken lastes bare inn for en plugin som kjører native. Med `require-trusted-plugins=true` må pluginen også være klarert. `data_pack_file` returnerer `unsupported`. [`data_pack_put`](registries.md#a-data-pack-of-its-own) virker, og lager en datapakke mens pluginen lastes inn.

Det er også forskjeller under kjøring. `usize` er på 32 bit, `plugin-heap-mb` begrenser minnet til hver instans og et kall som overskrider tidsbudsjettet, stoppes der det er. Når et kall stoppes eller får panikk, går det modulen hadde i minnet mellom kall, tapt ([Feil](capabilities-and-budgets.md#faults)). Se [konfigurasjonsguiden](../guide/configuration.md#plugins) for detaljer.
