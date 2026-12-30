---
title: Compilar un plugin WASM
description: Compila un plugin de Calx como módulo WebAssembly, cárgalo en Wasmtime y empaquétalo como plugin.wasm.
---

# Compilar un plugin WASM

Un plugin WASM es un módulo WebAssembly que Calcite ejecuta aislado en Wasmtime. Llama a las mismas funciones `calcite_v1` que un plugin nativo, con las mismas capacidades, así que el mismo código fuente se compila de las dos formas. Un solo módulo funciona en todos los sistemas donde funciona el servidor, y se carga sin `trusted-plugins`.

Empieza en el directorio temporal de [Tu primer plugin nativo en Calx](first-plugin.md), con sus cuatro archivos. `calx build --target wasm32` enlaza con `wasm-ld`, de lld de LLVM. Si calx no lo encuentra, instala lld o pon `wasm-ld` en tu `PATH`.

## Compila el módulo {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

`hello.calx` no cambia. En esta compilación, las funciones del host del SDK son importaciones del módulo `calcite_v1`, y las funciones `@export_c` del plugin son las exportaciones del módulo.

## Ejecuta el cargador {#run-the-loader}

Un `.wasm` suelto lee su manifiesto del archivo `.toml` con el mismo nombre que está a su lado. Pon el módulo y una copia de su manifiesto en una carpeta nueva llamada `wasm`:

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

El programa de abajo carga la carpeta `wasm` sin ningún plugin de confianza. `allow_download` le permite descargar en `cache/` la versión de Wasmtime que fija Calcite y comprobar su SHA-256. Un servidor nunca descarga Wasmtime.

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

## Empaqueta el plugin {#pack-the-bundle}

Un paquete guarda el módulo como `plugin.wasm` en su raíz, junto a `plugin.toml`:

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

El mismo paquete también puede llevar versiones nativas en `native/`, como muestra [Empaquetar un plugin nativo](packaging.md). Instálalo como `plugins/hello.calcite`. Para desarrollo, puedes poner `hello.wasm` y `hello.toml` en `plugins/` en su lugar. Instala solo una de las dos formas: un segundo archivo con el mismo ID se rechaza como duplicado.

## Qué versión se ejecuta {#which-build-runs}

| El plugin tiene | Se ejecuta |
| --- | --- |
| Un `.wasm` suelto, o un paquete cuya única versión es `plugin.wasm` | En WASM |
| `plugin.wasm` y versiones nativas solo para otros sistemas | En WASM |
| `plugin.wasm` y `src/`, sin ninguna versión nativa | En WASM. El código fuente no se compila |
| `plugin.wasm` y una versión nativa para el sistema operativo y la CPU del servidor | Nativa para los ID en `trusted-plugins`; WASM por defecto para el resto. Con `require-trusted-plugins=true`, se rechaza el paquete no listado salvo que `wasm-plugins` seleccione WASM |
| `plugin.wasm`, con su ID en `wasm-plugins`, o `wasm-plugins=*` | En WASM, sea de confianza o no |

La [guía de configuración](../guide/configuration.md#plugins) explica `trusted-plugins` y `wasm-plugins`.

## Capacidades {#capabilities}

Un plugin WASM pide capacidades en `plugin.toml` y las recibe con las mismas reglas que uno nativo (consulta [Características y capacidades](../../plugins/api/HOST_API.md#features-and-capabilities)). Por defecto, un plugin recibe las capacidades que solicita salvo `ore_settings`, `pause_hold` y las que figuran en `deny` en `plugins/capabilities.toml`. Con `require-trusted-plugins=true` recibe las que se conceden al pedirlas, más lo que concede `plugins/capabilities.toml`. En ese modo, un ID en `trusted-plugins` recibe todas las capacidades que pide salvo `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` y `protect_mining`, en WASM igual que de forma nativa.

## Wasmtime {#wasmtime}

El servidor abre Wasmtime, una biblioteca compartida, cuando se carga el primer plugin WASM. Los archivos de las versiones de Calcite la incluyen junto al ejecutable del servidor como `libwasmtime.so`, `wasmtime.dll` o `libwasmtime.dylib`, y `update` la sustituye junto con el servidor. `CALCITE_WASMTIME` indica otro archivo que usar. Sin la biblioteca, el servidor rechaza cada plugin WASM.

## Lo que un plugin WASM no puede hacer {#what-a-wasm-plugin-cant-do}

- Acceder al sistema directamente. Una compilación `wasm32` rechaza al compilar `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` y los demás módulos de sistema de Calx (consulta el [destino WebAssembly](https://calxlang.com/reference/command/#webassembly-wasm32) de Calx). Usa en su lugar las funciones del host, como [datos y configuración](data-and-config.md) y [E/S asíncrona](async-io.md), con sus capacidades.
- Ejecutarse en paralelo. `parallel for` ejecuta sus vueltas una tras otra.
- Importar algo que no sean las funciones del host. El servidor rechaza un módulo que importe de un módulo distinto de `calcite_v1`, salvo los ganchos que añade la propia compilación de Calx.
- Cargar un paquete de datos. La carpeta `data/` de un paquete solo se carga para un plugin que se ejecuta de forma nativa y, con `require-trusted-plugins=true`, solo para uno de confianza. `data_pack_file` devuelve `unsupported`. [`data_pack_put`](registries.md#a-data-pack-of-its-own) sí funciona y crea un paquete mientras se carga el plugin.

Además, se ejecuta de forma distinta a una versión nativa: `usize` tiene 32 bits, `plugin-heap-mb` limita la memoria de cada una de sus instancias, una llamada que supera su presupuesto de tiempo se detiene donde esté, y, si una llamada se detiene o entra en pánico, se pierde lo que el módulo guardaba en memoria entre llamadas ([Fallos](capabilities-and-budgets.md#faults)). La [guía de configuración](../guide/configuration.md#plugins) da los detalles.
