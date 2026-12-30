---
title: Din första native Calx-plugin
description: Bygg en plugin från källkod och läs dess startmeddelande utan att starta en server.
---

# Din första native Calx-plugin

På Linux börjar du i roten av en utcheckad Calcite med en nightly-version av Calx som stöder `--plugin` i din `PATH`. Kopiera laddarens källkod, den utcheckade versionens `calx.toml`, paketet som den beror på och SDK:n från samma revision till en tillfällig katalog. Skapa de fyra filerna nedan där, inte i `plugins`-katalogen på en server som används.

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

Calcite letar efter `hello.calx` som standard eftersom pluginens id är `hello`. Ett plugin-id är 1 till 64 gemena bokstäver, siffror, `_` och `-`, och börjar med en bokstav. Det är också namnrymden för posterna som pluginen registrerar, så Calcite laddar inte en plugin med id:t `minecraft`, vanillas namnrymd, eller `calcite`, sin egen. SDK:ns `abi.log` skriver på nivå 2 (info) under laddningen. Laddaren kräver också `on_call`, även om den här pluginen inte hanterar några anrop.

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

## Kör laddaren {#run-the-loader}

Körprogrammet nedan sätter motsvarigheterna till `compile-source-plugins=true` och `trusted-source-plugins=hello` direkt. Det tillåter ett lokalt bygge med `--safe-only`, inte ett förbyggt bibliotek. Lämna `trusted-plugins` tomt. Native kod körs i värdprocessen, inte i en sandlåda. Lita bara på källkod som du har granskat.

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

Kör kommandot från den tillfälliga katalogen. Leta efter båda raderna: den första kommer från pluginen, den andra bekräftar att laddaren godtog den.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Vill du testa en plugin på en riktig server börjar du med `plugins/samples/template` och följer [Testa en plugin](testing.md).
