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

## Avisos de sobrecarga {#overload-warnings}

Al igual que en vanilla, Calcite avisa cuando el bucle de ticks acumula más de `1 s + 20 * step` de retraso (2 s a 20 TPS) y han pasado al menos `10 s + 100 * step` de tiempo de juego (15 s, o 300 ticks a 20 TPS) desde el aviso anterior. `logs/latest.log` y `console-style=vanilla` conservan la línea exacta de vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Debido a esa ventana de 300 ticks, una sobrecarga sostenida muestra el retraso acumulado en toda la ventana y no una pausa puntual: con una media de 85 ms/tick, 300 ticks tardan unos 25,5 s reales mientras avanzan 15 s de juego, lo que produce un aviso de ~10.500 ms (~210 ticks) cada ~25 s. Con `console-style=calcite`, el aviso indica directamente la duración de la ventana y el tiempo medio por tick (por ejemplo, `10500 ms de retraso acumulado en los últimos 25 s (media 85 ms/tick), omitiendo 210 ticks`). Usa `/mspt` o `/profile spikes` para distinguir una sobrecarga continua de un pico aislado.
