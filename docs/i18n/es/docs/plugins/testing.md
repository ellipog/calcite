---
title: Probar un plugin
description: Prueba un plugin en un servidor real con jugadores, o solo con el host, en ambos entornos de ejecución y durante la reproducción.
---

# Probar un plugin

`plugins/test`, en el repositorio de Calcite, es un paquete para pruebas, y `plugins/samples/template` es un plugin pequeño que lo usa. Un solo comando compila el plugin en versión nativa y WASM. Después, cada prueba se ejecuta en un servidor propio, con su propio mundo y con jugadores.

## Probar en un servidor real {#test-on-a-real-server}

Necesitas:

- Una copia del repositorio de Calcite y Calx.
- Una versión nocturna de Calcite posterior al 29 de diciembre de 2026, o Calcite 1.2 o posterior, descomprimida con todos sus archivos. Wasmtime viene en el archivo, junto al servidor.
- `wasm-ld` en tu `PATH` para la versión WASM. Viene con `lld` en Linux y Homebrew, y con LLVM en Windows.

Ejecuta las pruebas de la plantilla:

```sh
cd plugins/samples/template
calx tests/welcome.calx --server /path/to/calcite --accept-eula
```

Con `--accept-eula` aceptas el [EULA de Minecraft](https://aka.ms/MinecraftEULA). Hace falta una vez en cada equipo.

| Argumento | Qué hace |
| --- | --- |
| `gift` | Ejecuta solo las pruebas con este texto en el nombre |
| `--native` | Prueba solo la versión nativa |
| `--wasm` | Prueba solo la versión WASM |
| `--server` | El servidor de Calcite que se usa. Sin esta opción, se usa el de la variable `CALCITE` o el `calcite` de tu `PATH` |
| `--limit` | Los segundos que puede durar una prueba antes de que se detenga y falle, 600 por defecto |

El comando termina con estado 1 si falla una prueba, así que sirve tal cual en CI.

### Escribir una prueba {#write-a-test}

Copia `plugins/samples/template` para empezar tu propio plugin. En `calx.toml`, haz que `calcite` apunte a `plugins/sdk` en tu copia del repositorio, y en `tests/calx.toml`, que `calcite_test` apunte a `plugins/test`.

Una prueba es una función que recibe un `Game`:

```calx
import calcite_test.{Game, run_tests}

fn it_gives_one_gift(g: mut Game) {
    var bob = g.player("bob")
    bob.says("/gift")
    bob.has("bread", 3)
    bob.says("/gift")
    bob.hears("You've had your gift")
    bob.has("bread", 3)
}

fn main() {
    run_tests("..", [("gives one gift", it_gives_one_gift)])
}
```

El mundo es plano, con la hierba en y -61, así que los jugadores están en y -60. Siempre es mediodía y está despejado. No aparecen criaturas, el fuego no se extiende y los cultivos no crecen, salvo que la prueba lo cambie. Los jugadores están en modo supervivencia y no son operadores. En los comandos, `bob` se llama `AI-bob`. En un servidor caben 8 jugadores como máximo.

| Para | Usa |
| --- | --- |
| Ejecutar un comando | `g.command`, `g.command_fails`, `g.answers` |
| Dejar pasar el tiempo | `g.runs(200)` ejecuta 200 ticks lo más rápido posible |
| Comprobar el mundo | `g.has_block`, `g.has_entities`, `g.logs` |
| Chatear y usar comandos como jugador | `bob.says`, `bob.hears`, `bob.doesnt_hear` |
| Usar un menú | `bob.sees_menu`, `bob.clicks`, `bob.closes_menu`, `bob.sees_no_menu` |
| Comprobar un jugador | `bob.has`, `bob.has_health`, `bob.is_at` |
| Moverse y construir | `bob.goes_to`, `bob.breaks`, `bob.holds`, `bob.uses` |
| Usar objetos y luchar | `bob.uses_item`, `bob.uses_on`, `bob.attacks` |
| Comprobar otra cosa | `g.until("the shop is open", \|game\| ...)` |

Una comprobación espera hasta que se cumple, durante 100 ticks como máximo. Indica otro número con `ticks`, por ejemplo `bob.hears("Time's up", ticks: 600)`. `plugins/test/calcite_test.calx` describe todas las funciones.

### Archivos y reinicios {#files-and-restarts}

- Los archivos de `tests/server/` se copian a cada servidor antes de que arranque, por ejemplo `tests/server/plugins/welcome/config.toml`.
- `g.writes` escribe un archivo con el servidor en marcha. Un plugin lee su configuración al cargarse, así que llama después a `g.restarts()`. Los jugadores tienen que volver a entrar con `bob.joins()`.
- `g.restarts()` conserva el mundo y los datos guardados. Úsalo para probar lo que recuerda tu plugin.
- `g.logs` solo encuentra lo que el servidor ha escrito desde su último arranque.
- El `data/` del propio paquete del plugin solo se carga en la versión nativa. Para probar un paquete de datos con ambas, pon sus espacios de nombres en `tests/server/plugins/<id>/data/`, por ejemplo `data/welcome/function/`.

### Cuando falla una prueba {#when-a-test-fails}

La salida indica la línea de tu prueba, qué se esperaba y qué había, el paso anterior y lo que registró tu plugin. La carpeta del servidor se conserva, con su mundo y sus registros, y la última línea dice dónde está.

Si el plugin entra en pánico o agota su tiempo, la prueba falla, aunque se hayan cumplido todas las comprobaciones.

## Probar solo el host {#test-the-host-alone}

El resto de esta página prueba un plugin dentro de un programa, sin servidor. Es para trabajar en el propio Calcite y para lo que un servidor no puede mostrar, como la reproducción.

Empieza con [Tu primer plugin nativo en Calx](first-plugin.md). Usa su directorio temporal y el programa `src/try_hello.calx`, no el directorio `plugins` de un servidor en marcha.

Un generador de mundo también se puede [dibujar y comprobar](../guide/maps.md#check-a-generator) sin un programa de prueba.

## Comprobar avisos y registros {#check-notices-and-logs}

Llama a `PluginHost.start` con la configuración del plugin de prueba. Recoge los avisos justo después del arranque y después de cada llamada que pruebes. Haz fallar la prueba si aparece `Notice.Refused` o `Notice.Faulted`. Comprueba que `Notice.Loaded` indica el plugin y la versión esperados y que `Notice.Log` contiene el identificador y el mensaje esperados. Para `hello`, espera `0.1.0` y `Hello from Calx!`. Compara esos campos, no la línea formateada de la consola ni una marca de tiempo. Detén el host al final.

Una [instancia live](live-instance.md#testing) necesita un servidor con mundos, así que pruébala con comandos en un servidor de pruebas.

## Grabar y reproducir {#record-and-replay}

Para probar la reproducción, inicia el host con `PluginHost.before_packs_with_inputs` y un `Link` de grabación. Ejecuta las mismas entradas en un host nuevo con un `Link` de reproducción creado a partir de la grabación. Vuelve a comprobar los resultados y avisos y verifica que la reproducción consumió las decisiones grabadas. Si el comportamiento depende de un límite de tiempo, inyecta un reloj en lugar de esperar a que la máquina vaya lenta.

## Ejecutar la misma prueba en ambos entornos {#run-the-same-test-in-both-runtimes}

Desde la raíz del repositorio de Calcite, ejecuta la prueba de reproducción del reloj. El ejecutor compila por separado los plugins de prueba nativos y WASM y usa un proceso hijo para cada entorno. Así, Windows puede liberar la biblioteca nativa antes de limpiar los archivos.

Descarga primero el JAR fijado del servidor vanilla.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Pon `wasm-ld` en `PATH` y prepara Wasmtime como se indica en [Compilar un plugin WASM](wasm.md). Comprueba que la prueba ejecutó ambos entornos: busca `native ok` y `wasm ok` y asegúrate de que no se omitió Wasmtime. El código de `src/test/plugin_clock_replay.calx` muestra cómo comprobar qué plugin se cargó, ejecutar sus llamadas y comparar los resultados del reloj grabados y reproducidos.
