---
title: Perfilado
description: Perfilado de un servidor Calcite con perf en Linux.
---

# Perfilado

Las compilaciones nightly de Linux conservan el frame pointer de cada función, así que `perf record -g` recorre toda la pila de llamadas de cada muestra, y los símbolos no se eliminan, de modo que muestra el nombre de cada función. Los frame pointers no tienen un coste medible: seis reproducciones de la misma sesión grabada tardaron de 8.7 a 10.4 segundos con ellos y de 9.2 a 10.6 segundos sin ellos.

## El hilo del servidor {#the-server-thread}

Los ticks se ejecutan en el primer hilo del proceso, cuyo identificador coincide con el del proceso. Esto lo muestrea 499 veces por segundo durante 15 segundos:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

Usar `-p` en lugar de `-t` muestrea todos los hilos, incluidos los trabajadores de generación de chunks y los de red. Ejecuta `tick query` en la consola mientras graba para ver los milisegundos por tick en ese momento.

Para leerlo:

| Comando | Muestra |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | El porcentaje de muestras en cada función y en lo que llama |
| `perf report -i calcite.data --no-children --sort symbol -g none` | El porcentaje en el código propio de cada función |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Las pilas de llamadas que llevaron a `NAME` |

El nombre de una función es la ruta de su módulo y su nombre unidos por `__`: `server_level__Level__structure_starts_at` corresponde a `Level.structure_starts_at` en `src/server/level.calx`.

## No `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` copia como máximo 64 KB de la pila en cada muestra y la desenrolla a partir de esa copia. Algunas de las funciones por las que pasa cada tick ocupan más que eso en la pila (`Network.tick_level` usa 150 KB), así que sus pilas se cortan uno o dos marcos por encima de la muestra. `-g` sigue los frame pointers en su lugar.

## En Docker {#in-docker}

Usar perf dentro de un contenedor requiere iniciarlo con `--cap-add PERFMON`. perf en el host también puede muestrear el servidor usando el identificador de proceso que ve el host.

## Tu propia compilación {#your-own-build}

`CALX_PROFILE=1` conserva los frame pointers al compilar desde el código fuente:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Las compilaciones de Windows no los necesitan: los perfiladores en Windows desenrollan la pila a partir de las tablas que tiene todo programa x64.

## Plugins {#plugins}

Cada llamada a un plugin se mide siempre, haya o no un perfil en marcha. El tiempo de un plugin es solo el suyo: cuando su handler llama al servicio de otro plugin, el tiempo del servicio va a la fila del proveedor, no a la de quien llama. Esto difiere de `plugin-tick-budget-ms`, que le carga a quien llama el tiempo de los servicios que espera. Las etapas en hilos de trabajo, como la generación del mundo, corren fuera del tick y se cuentan aparte.

Cada plugin guarda una fila por handler (`on_load`, `command`, `task`, cada evento y el resto) con sus llamadas, su tiempo, su llamada más larga, sus excesos de presupuesto y sus fallos. Su tiempo por tick es una media móvil de más o menos el último minuto.

El heap de un plugin, que muestran `/health`, `/profile plugins`, el informe de un perfil y `calcite:plugins`, es la mayor cantidad de memoria que ha ocupado a la vez. El heap de un plugin nativo se vacía al volver cada llamada, así que es lo máximo que ocupó una sola llamada desde que se cargó el plugin, incluidos los heaps temporales de sus etapas de generación del mundo. La memoria de un plugin WASM solo crece, así que su tamaño es la misma medida. `/health` suma los heaps de los plugins, así que su total puede ser mayor que lo que ocuparon al mismo tiempo.

- `/tps`, `/mspt` y `/health` muestran el tiempo por tick de los plugins cuando hay alguno cargado, y `/profile plugins` lista las filas de cada plugin y los handlers que más tiempo tomaron; mientras corre un perfil, lo que hizo cada uno desde que empezó.
- Un pico de lag o una línea de `/profile monitor` nombra el plugin que más tiempo tomó en ese tick y su handler más lento, si los plugins tomaron algo de él.
- El informe de un perfil incluye una lista `plugins` con las filas de cada plugin durante la grabación, entre ellas el tiempo, los excesos de presupuesto y los fallos de sus etapas en hilos de trabajo, y el tiempo de plugins de cada tick y de cada pico. En su resumen, `plugin_ns` es el tiempo de plugins dentro de los ticks y `plugin_between_ns` el de entre ticks, como los eventos de los paquetes de los jugadores; los dos suman el tiempo de las filas.
- Una [recarga en vivo](../plugins/reloading.md) conserva las filas de un plugin, así que su tiempo cuenta en ambas versiones, y `on_reload` tiene su propia fila.
- La barra de la consola muestra cuántos plugins están activos y su tiempo por tick.
- Con `enable-query`, la consulta completa incluye los plugins activos y sus versiones, como hace Bukkit. `query-plugins=false` en `calcite.properties` no incluye ninguno, igual que vanilla.
- El servidor de gestión responde a `calcite:plugins` con las filas de cada plugin en JSON, etapas en hilos de trabajo y métodos RPC de gestión que registró incluidos. `rpc.discover` no lo lista, así que su documento sigue siendo el de vanilla.

## Avisos de sobrecarga {#overload-warnings}

Al igual que en vanilla, Calcite avisa cuando el bucle de ticks acumula más de `1 s + 20 * step` de retraso (2 s a 20 TPS) y han pasado al menos `10 s + 100 * step` de tiempo de juego (15 s, o 300 ticks a 20 TPS) desde el aviso anterior. `logs/latest.log` y `console-style=vanilla` conservan la línea exacta de vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Debido a esa ventana de 300 ticks, una sobrecarga sostenida muestra el retraso acumulado en toda la ventana y no una pausa puntual: con una media de 85 ms/tick, 300 ticks tardan unos 25,5 s reales mientras avanzan 15 s de juego, lo que produce un aviso de ~10.500 ms (~210 ticks) cada ~25 s. Con `console-style=calcite`, el aviso indica directamente la duración de la ventana y el tiempo medio por tick (por ejemplo, `10500 ms de retraso acumulado en los últimos 25 s (media 85 ms/tick), omitiendo 210 ticks`). Usa `/mspt` o `/profile spikes` para distinguir una sobrecarga continua de un pico aislado.
