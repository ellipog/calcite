---
title: Din første native Calx-plugin
description: Bygg en plugin fra kildekode, og les oppstartsmeldingen uten å starte en server.
---

# Din første native Calx-plugin

På Linux starter du i rotmappen til en utsjekket kopi av Calcite, med en nightly-versjon av Calx som støtter `--plugin`, i `PATH`. Kopier kildekoden til lasteren, `calx.toml` fra rotmappen, pakken den avhenger av, og SDK-en til en midlertidig mappe. Alt må være fra samme revisjon. Lag de fire filene nedenfor der, ikke i `plugins`-mappen til en server som er i bruk.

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

## Skriv pluginen {#write-the-plugin}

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

Calcite ser etter `hello.calx` som standard, fordi plugin-ID-en er `hello`. En plugin-ID må begynne med en liten bokstav og ha mellom 1 og 64 tegn. Du kan bruke små bokstaver, sifre, `_` og `-`. ID-en er også navnerommet for alt pluginen registrerer. Derfor laster ikke Calcite inn plugins med ID-en `minecraft` eller `calcite`. Disse navnerommene er reservert for henholdsvis vanilla og Calcite. `abi.log` i SDK-en skriver på nivå 2 (info) mens pluginen lastes inn. Lasteren krever også `on_call`, selv om denne pluginen ikke håndterer noen kall.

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

## Kjør lasteren {#run-the-loader}

Programmet nedenfor setter det som tilsvarer `compile-source-plugins=true` og `trusted-source-plugins=hello`, direkte. Det tillater et lokalt bygg med `--safe-only`, men ikke et ferdigbygd bibliotek. La `trusted-plugins` stå tom. Native kode kjører direkte på maskinen, i vertsprosessen, ikke i en sandbox. Stol bare på kildekode du har gått gjennom selv.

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

Kjør kommandoen fra den midlertidige mappen. Se etter begge linjene. Den første kommer fra pluginen, og den andre bekrefter at lasteren godtok den.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Vil du teste en plugin på en ekte server, kan du begynne med `plugins/samples/template` og følge [Test en plugin](testing.md).
