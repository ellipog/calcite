---
title: Tu primer plugin nativo en Calx
description: Compila un plugin desde el código fuente y comprueba su mensaje de inicio sin arrancar el servidor.
---

# Tu primer plugin nativo en Calx

En Linux, usa una versión nocturna de Calx que admita `--plugin` y esté en tu `PATH`. Desde la raíz del repositorio de Calcite, copia a un directorio temporal el código del cargador, el `calx.toml` del repositorio, el paquete del que depende y el SDK, todo de la misma revisión. Crea allí los cuatro archivos que se indican a continuación, no en el directorio `plugins` de un servidor en uso.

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

## Escribe el plugin {#write-the-plugin}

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

Como el ID del plugin es `hello`, Calcite busca `hello.calx` por defecto. Un ID de plugin tiene de 1 a 64 letras minúsculas, dígitos, `_` y `-`, y empieza por una letra. También es el espacio de nombres de las entradas que registra el plugin, así que Calcite no carga un plugin con el ID `minecraft`, el espacio de nombres de vanilla, ni `calcite`, el suyo. Al cargar el plugin, `abi.log` del SDK registra un mensaje de nivel 2 (información). El cargador también exige `on_call`, aunque este plugin no atienda llamadas.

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

## Ejecuta el cargador {#run-the-loader}

El programa aplica directamente el equivalente de `compile-source-plugins=true` y `trusted-source-plugins=hello`. Esto permite compilar en local con `--safe-only`, pero no cargar una biblioteca precompilada. Deja `trusted-plugins` vacío. El código nativo se ejecuta en el proceso anfitrión, sin aislamiento. Confía solo en código que hayas revisado.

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

Ejecuta el comando en el directorio temporal y comprueba que aparezcan ambas líneas. La primera la escribe el plugin y la segunda confirma que el cargador lo ha aceptado.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Para probar un plugin en un servidor real, parte de `plugins/samples/template` y sigue [Probar un plugin](testing.md).
