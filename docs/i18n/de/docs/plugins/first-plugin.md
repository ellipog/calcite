---
title: Dein erstes natives Calx-Plugin
description: Ein Plugin aus dem Quellcode kompilieren und seine Startmeldung lesen, ohne einen Server zu starten.
---

# Dein erstes natives Calx-Plugin

Wechsle unter Linux ins Stammverzeichnis einer lokalen Calcite-Kopie. Auf deinem `PATH` muss ein Calx-Nightly mit Unterstützung für `--plugin` liegen. Kopiere den Quellcode des Loaders, die Datei `calx.toml`, das benötigte Paket und das SDK aus derselben Revision in ein temporäres Verzeichnis. Lege die vier unten gezeigten Dateien dort an. Verwende dafür keinesfalls das `plugins`-Verzeichnis eines laufenden Servers.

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

## Das Plugin schreiben {#write-the-plugin}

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

Da das Plugin die ID `hello` hat, sucht Calcite standardmäßig nach `hello.calx`. Eine Plugin-ID besteht aus 1 bis 64 Kleinbuchstaben, Ziffern, `_` und `-` und beginnt mit einem Buchstaben. Sie ist zugleich der Namensraum für alle Einträge, die das Plugin registriert. Daher sind `minecraft` und `calcite` als Namensräume von Vanilla und Calcite reserviert. Beim Laden schreibt `abi.log` aus dem SDK eine Meldung auf Stufe 2 (Info). Der Loader verlangt auch `on_call`, obwohl dieses Plugin keine Aufrufe verarbeitet.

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

## Loader ausführen {#run-the-loader}

Das folgende Testprogramm setzt die Entsprechungen von `compile-source-plugins=true` und `trusted-source-plugins=hello` direkt. Damit darf Calx das Plugin lokal mit `--safe-only` kompilieren. Eine vorkompilierte Bibliothek ist damit nicht zugelassen. Lass `trusted-plugins` leer. Nativer Code läuft direkt im Hostprozess ohne Sandbox. Vertraue nur Quellcode, den du geprüft hast.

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

Führe den Befehl im temporären Verzeichnis aus. Achte auf beide Zeilen. Die erste stammt vom Plugin, die zweite bestätigt, dass der Loader es akzeptiert hat.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Willst du ein Plugin auf einem echten Server testen, beginne mit `plugins/samples/template` und folge der Anleitung [Plugins testen](testing.md).
