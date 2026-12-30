---
title: Ein WASM-Plugin erstellen
description: Ein Calx-Plugin als WebAssembly-Modul kompilieren, mit Wasmtime laden und als plugin.wasm paketieren.
---

# Ein WASM-Plugin erstellen

Ein WASM-Plugin ist ein WebAssembly-Modul, das Calcite mit Wasmtime in einer Sandbox ausführt. Es ruft dieselben `calcite_v1`-Funktionen auf wie ein natives Plugin und unterliegt denselben Berechtigungen. Du kannst daher beide Varianten aus demselben Quellcode erstellen. Ein einziges Modul läuft auf allen Systemen, auf denen der Server läuft, und lässt sich ohne Eintrag in `trusted-plugins` laden.

Starte im temporären Verzeichnis mit den vier Dateien aus [Dein erstes natives Calx-Plugin](first-plugin.md). Zum Linken verwendet `calx build --target wasm32` den Linker `wasm-ld` aus dem LLVM-Projekt lld. Falls calx ihn nicht findet, installiere lld oder nimm das Verzeichnis von `wasm-ld` in deinen `PATH` auf.

## Modul kompilieren {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` bleibt unverändert. Bei dieser Variante importiert das SDK die Host-Funktionen aus dem Modul `calcite_v1`. Die mit `@export_c` gekennzeichneten Funktionen des Plugins bilden die Exporte des WASM-Moduls.

## Ladeprogramm ausführen {#run-the-loader}

Bei einer einzelnen `.wasm`-Datei liest Calcite das Manifest aus der gleichnamigen `.toml`-Datei im selben Verzeichnis. Lege das Modul und eine Kopie des Manifests in einem neuen Ordner namens `wasm` ab.

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

Das folgende Testprogramm lädt die Plugins aus dem Ordner `wasm`, ohne eines davon als vertrauenswürdig einzustufen. Mit `allow_download` darf es die von Calcite vorgegebene Wasmtime-Version nach `cache/` herunterladen und deren SHA-256-Prüfsumme prüfen. Der Server selbst lädt Wasmtime nie herunter.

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

## Plugin-Paket erstellen {#pack-the-bundle}

Im Stammverzeichnis des Pakets liegt das Modul als `plugin.wasm` neben `plugin.toml`.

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

Dasselbe Paket kann unter `native/` auch native Varianten enthalten, wie unter [Native Plugins paketieren](packaging.md) beschrieben. Installiere das Paket als `plugins/hello.calcite`. Während der Entwicklung kannst du alternativ `hello.wasm` und `hello.toml` in `plugins/` ablegen. Verwende nur eine der beiden Möglichkeiten. Eine zweite Datei mit derselben Plugin-ID lehnt Calcite als Duplikat ab.

## Welche Variante wird ausgeführt? {#which-build-runs}

| Inhalt und Konfiguration des Plugins | Ausgeführte Variante |
| --- | --- |
| Einzelne `.wasm`-Datei oder Paket mit `plugin.wasm` als einziger Variante | WASM |
| `plugin.wasm` und native Varianten ausschließlich für andere Systeme | WASM |
| `plugin.wasm` und `src/` ohne native Variante | WASM. Der Quellcode wird nicht kompiliert. |
| `plugin.wasm` und eine native Variante für das Betriebssystem und den Prozessor des Servers | Steht die ID in `trusted-plugins`, läuft die native Variante, andernfalls standardmäßig WASM. Bei `require-trusted-plugins=true` lehnt der Server ein nicht aufgeführtes Paket ab, sofern `wasm-plugins` dafür nicht ausdrücklich WASM auswählt. |
| `plugin.wasm` mit einer ID in `wasm-plugins` oder der Einstellung `wasm-plugins=*` | WASM, unabhängig davon, ob das Plugin als vertrauenswürdig gilt. |

Die [Konfigurationsanleitung](../guide/configuration.md#plugins) erklärt die Einstellungen `trusted-plugins` und `wasm-plugins`.

## Berechtigungen {#capabilities}

Ein WASM-Plugin fordert seine Berechtigungen in `plugin.toml` an. Für die Vergabe gelten dieselben Regeln wie bei nativen Plugins (siehe [Features und Berechtigungen](../../plugins/api/HOST_API.md#features-and-capabilities)). Standardmäßig erhält ein Plugin die angeforderten Berechtigungen mit Ausnahme von `ore_settings`, `pause_hold` und den Einträgen unter `deny` in `plugins/capabilities.toml`. Bei `require-trusted-plugins=true` erhält es die auf Anfrage verfügbaren Berechtigungen und die in `plugins/capabilities.toml` ausdrücklich erteilten Berechtigungen. Steht die ID in diesem Modus in `trusted-plugins`, erhält das Plugin alle angeforderten Berechtigungen mit Ausnahme von `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` und `protect_mining`. Das gilt für WASM und native Plugins gleichermaßen.

## Wasmtime {#wasmtime}

Beim Laden des ersten WASM-Plugins öffnet der Server die dynamische Bibliothek Wasmtime. In den Release-Archiven von Calcite liegt sie als `libwasmtime.so`, `wasmtime.dll` oder `libwasmtime.dylib` neben der ausführbaren Serverdatei. Der Befehl `update` aktualisiert sie zusammen mit dem Server. Mit `CALCITE_WASMTIME` kannst du eine andere Datei angeben. Fehlt die Bibliothek, lehnt der Server alle WASM-Plugins ab.

## Einschränkungen für WASM-Plugins {#what-a-wasm-plugin-cant-do}

- Kein direkter Systemzugriff. Beim Kompilieren für `wasm32` weist der Compiler `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` und die übrigen Systemmodule von Calx zurück (siehe [WebAssembly als Zielplattform](https://calxlang.com/reference/command/#webassembly-wasm32) in der Calx-Dokumentation). Nutze mit den entsprechenden Berechtigungen die Host-Funktionen, etwa für [Daten und Konfiguration](data-and-config.md) oder [asynchrone Ein- und Ausgabe](async-io.md).
- Keine parallele Ausführung. Die Schleifendurchläufe von `parallel for` laufen nacheinander ab.
- Nur Host-Funktionen als Importe. Importiert ein Modul Funktionen aus einem anderen Modul als `calcite_v1`, lehnt der Server es ab. Ausgenommen sind die Hooks, die Calx beim Kompilieren selbst hinzufügt.
- Keine Datenpakete. Der Server lädt das Datenpaket unter `data/` nur, wenn das Plugin nativ läuft. Bei `require-trusted-plugins=true` muss es außerdem als vertrauenswürdig eingestuft sein. `data_pack_file` gibt `unsupported` zurück. [`data_pack_put`](registries.md#a-data-pack-of-its-own) funktioniert und erstellt ein Paket beim Laden des Plugins.

Auch zur Laufzeit gibt es Unterschiede zur nativen Variante. Der Typ `usize` ist 32 Bit breit und `plugin-heap-mb` begrenzt den Speicher jeder einzelnen Instanz. Überschreitet ein Aufruf sein Zeitbudget, wird er sofort abgebrochen. Bei einem Abbruch oder einer Panic verliert das Modul den Zustand, den es zwischen Aufrufen im Speicher hält (siehe [Fehlerfälle](capabilities-and-budgets.md#faults)). Einzelheiten findest du in der [Konfigurationsanleitung](../guide/configuration.md#plugins).
