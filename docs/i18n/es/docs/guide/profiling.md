---
title: Analizar el lag del servidor
description: Mira qué causa el lag en un servidor de Minecraft con el profiler integrado de Calcite. Qué muestran /tps, /mspt, /health y /profile, el informe en el navegador y perf de Linux.
---

# Analizar el lag del servidor

Para encontrar y corregir el lag paso a paso, empieza por [Cómo quitar el lag del servidor](lag.md). Esta página tiene todos los comandos y explica qué contiene un informe.

Calcite incluye un profiler integrado, un registro de picos de lag siempre activo, comandos de rendimiento en vivo y un visor web en [calcitemc.com/profile](https://calcitemc.com/es/profile). Funciona en Linux, Windows y macOS sin permisos adicionales ni acceso a una shell.

## Comandos en vivo {#live-commands}

| Comando | Nivel | Qué muestra |
| --- | --- | --- |
| `/tps` | 2 (gamemaster) | TPS recientes (5 s, 10 s, 1 min, 5 min y 15 min), mediana, p95 y máximo de MSPT en 10 s, CPU y RAM del proceso y, si hay plugins cargados, su tiempo por tick |
| `/mspt` | 2 (gamemaster) | Duración de los ticks (media, p50, p95, p99 y máximo) en 10 s, 1 min y 5 min, las fases que más tiempo toman, la parte del tick que usan los plugins, los tres plugins más lentos y la parte de anti-xray si está activado |
| `/health` | 2 (gamemaster) | Estado completo: TPS, MSPT, CPU, RAM, chunks cargados y en tick, entidades, entidades de bloque, colas de trabajo, picos de lag recientes, y los plugins cargados y desactivados, su tiempo por tick, sus fallos y su heap; si anti-xray está activado, también sus capas, su tiempo por tick dentro y fuera del hilo del servidor y su memoria |
| `/profile ...` | 3 (admin) | Profiler integrado para un análisis más profundo, y vista de los picos de lag |

## Profiler integrado {#built-in-profiler}

Inicia una grabación en el chat o en la consola:

```text
/profile start 30s
/profile stop
/profile stop --share
/profile stop --local
```

`start` admite una duración opcional, como `30s` o `2m`, tras la cual la grabación se detiene sola, y `--share` o `--local`, que `stop` puede cambiar. Sin duración, sigue hasta `/profile stop`. `/profile stop --private` sube el perfil sin compartirlo, sin importar lo que indicara `start`.

Mientras graba, Calcite mide cada fase del tick por dimensión (entre ticks, tareas programadas, funciones de datapacks, ticks de bloques y fluidos, subfases del tick de chunks, eventos de bloque, entidades, entidades de bloque, red y guardado), cada tipo de entidad y de entidad de bloque que ejecuta ticks, los puntos calientes por chunk, las funciones de datapacks, el tiempo de cada plugin por handler y el tiempo del anti-xray por parte.

También mide los pasos que llenan el resto de un tick, como los turnos de los plugins y las comprobaciones con los servicios de Mojang, y los pasos más largos dentro de las fases, como el guardado y el envío de chunks. En Linux, el informe incluye además cuánto tiempo se ejecutó el hilo de ticks y cuánto esperó un procesador en cada tick, y cuántas veces agotó el servidor su cuota de CPU, si tiene una. Si un tick lento pasó casi todo el tiempo esperando, a la máquina le faltaba CPU o el servidor había agotado su cuota. Si ni se ejecutó ni esperó, lo retuvo un disco u otro hilo, o el anfitrión de un servidor virtual se quedó con ese tiempo. El informe incluye lo máximo que el anfitrión pudo quitarle a un tick así. El visor indica cuál fue la causa en cada tick lento en que las mediciones lo aclaran, y muestra los pasos más largos del tick. Todo esto añade unos 0,01 ms a cada tick mientras se graba un perfil, o 0,03 ms con una cuota de CPU.

El informe también incluye lo que hicieron los demás hilos del servidor. De cada grupo de hilos, como los que generan chunks o escriben archivos de región, indica cuántos hilos había y, en algunos, cuánto trabajo tenía el grupo al final de cada tick. En Linux indica además qué parte del tiempo estuvieron ocupados y qué parte esperaron un procesador. Muestra también cuántos chunks había pedido el servidor que aún no estaban listos. También incluye lo que esperó el propio hilo de ticks, como un chunk que necesitaba al momento o archivos que se escribían en el disco, cuántas veces y durante cuánto tiempo. El visor muestra una espera así en un tick lento cuando fue al menos una décima parte del tick. En Linux, los hilos se leen cada 10 segundos, lo que tarda unos 0,5 ms con 60 hilos. Ningún tick del informe se alarga por ello. El informe también cuenta los chunks leídos, generados, iluminados, guardados y enviados en cada tick, y cuánto de ese trabajo quedaba al acabar el tick. El visor muestra los totales y lo que hizo cada tick lento.

Cada 5 segundos aproximadamente, el informe anota cuántos chunks, entidades, entidades de bloque activas y jugadores hay y cuánta memoria usa el servidor, con la parte que ocupan los chunks cargados, los plugins, el anti-xray y los archivos asignados en memoria. En un plugin es el máximo que ha usado desde que se cargó. En un perfil largo lo hace con menos frecuencia. Cuenta cuántas veces se forzó la escritura en disco de los archivos de región y del diario de rescate, y cuánto tardó. En Linux también incluye lo que el servidor leyó y escribió en el disco, sus fallos de página y cuántas veces sus hilos tuvieron que ceder un procesador. Cuando el tiempo de las entidades, las entidades de bloque, los chunks o la red, o la memoria, crece al menos una cuarta parte más que la cantidad de aquello a lo que corresponde, el visor lo muestra entre sus hallazgos. Para eso hace falta un perfil de unos 40 segundos o más.

También cuenta los paquetes enviados y recibidos: cuántos hubo de cada tipo, su tamaño antes de comprimirlos y, en los enviados, también después, y cuánto recibieron los jugadores con más datos, hasta 100. Los jugadores son solo números, en el orden en que el perfil los encontró, y quien vuelve a entrar recibe un número nuevo. Además indica el tiempo dedicado a codificar y comprimir paquetes en todos los hilos, y el que tardó el hilo de ticks en entregarlos a la red. Un jugador con otra versión del juego, admitido por un plugin, usa tipos de paquete que el servidor no conoce, así que aparecen como desconocidos.

Al detenerla:

- El informe completo se guarda en local, en `debug/profiling/calcite-<timestamp>.calcite-profile.json`. Al lado hay un archivo con el mismo nombre que termina en `.txt` y dice en texto plano en qué se fue el tiempo, para un agente de IA o para quien prefiera leer a abrir el visor.
- Salvo que uses `--local` o `profile-upload=false` en `calcite.properties`, Calcite sube una copia comprimida con gzip en segundo plano (sin bloquear nunca un tick) a `profile-url` (`https://calcitemc.com` por defecto) y muestra un enlace en el que se puede hacer clic.
- Por defecto, los perfiles subidos son **efímeros**: cualquiera que tenga la URL aleatoria puede leer el enlace mientras está abierto (hasta 2 horas), y la primera pestaña del navegador que lo abre es la dueña de la sesión y elimina el perfil 15 segundos después de cerrarse. Un enlace que nadie abre se elimina a los 15 minutos. Haz clic en **Compartir 24 horas** en el visor (o ejecuta `/profile stop --share`) para crear un enlace que cualquiera puede leer y que dura 24 horas.
- Los perfiles nunca incluyen nombres de jugadores, UUID ni direcciones IP. Sí incluyen las coordenadas de los chunks con más actividad, los ID de dimensiones y de funciones de datapacks, los datos de sistema operativo, CPU y RAM, y el commit del servidor.
- También indican con qué se ejecutaba el servidor: su compilación, con el commit, la rama y si tenía cambios locales, el nombre del procesador, si detectó que estaba en un contenedor, cuántos hilos tiene cada grupo, y los ajustes y las reglas del juego que influyen en la velocidad. Nunca incluyen un ajuste que contenga texto libre, una ruta, una dirección o un puerto, ni el nombre del mundo. Los paquetes de datos de vanilla aparecen por su nombre, y los demás solo se cuentan.

Otros subcomandos de `/profile`:

| Subcomando | Qué hace |
| --- | --- |
| `/profile status` | Tiempo transcurrido y ticks capturados |
| `/profile cancel` | Descarta la grabación en curso sin guardarla ni subirla |
| `/profile spikes` | Lista los picos de lag recientes que captura el registro de actividad, siempre activo (ticks de `profile-spike-ms` o más, 50 ms por defecto) |
| `/profile entities` | Recuento actual de entidades y de entidades de bloque activas, por tipo y dimensión |
| `/profile chunks` | Los chunks cargados más densos, con coordenadas para `/tp` en las que se puede hacer clic |
| `/profile plugins` | El tiempo por tick de cada plugin, sus llamadas, la llamada media y la más larga, sus excesos de presupuesto, sus fallos, su heap y los handlers que más tiempo tomaron; mientras corre un perfil, lo que hizo cada uno desde que empezó |
| `/profile xray` | El tiempo del anti-xray por parte y dónde se ejecuta cada una, lo que contó y su memoria; mientras corre un perfil, desde que empezó, y si no, desde que arrancó el servidor |
| `/profile monitor [ms\|stop]` | Muestra en el chat o la consola los ticks lentos por encima de `ms` (50 por defecto), como máximo una vez por segundo |

Si la fase más larga de un tick lento es `chunks`, `/profile spikes` y `/profile monitor` muestran entre paréntesis qué parte de esa fase tardó más. El informe de `/diag` y el archivo `debug/snapshots/stall-<time>.txt` también muestran el nombre y la duración de esa parte. Ese tiempo ya está incluido en el total de `chunks` de todas las dimensiones. Por ejemplo, `chunk_unload` mide la descarga de chunks. `tick_and_events` abarca el intervalo entre la actualización de los tickets y el envío de los cambios, incluido el procesamiento de ticks de chunks, objetos soltados y eventos.

`/perf start|stop` de vanilla usa el mismo profiler por secciones y escribe desgloses jerárquicos completos en `server/profiling.txt` y `server/profile.json`, dentro de `debug/profiling/*.zip` (que puedes arrastrar directamente a `calcitemc.com/profile`).

## Un archivo para entregar {#a-file-to-hand-over}

Cuando un servidor va con lag, se queda parado o ha fallado, `/diag` escribe un único archivo de texto para quien vaya a investigarlo. Requiere nivel de permisos 4 y también funciona desde la consola. Perfila el servidor durante 10 segundos, escribe `debug/diag/diag-<time>.txt` en la carpeta del servidor y dice qué parte de los ticks tardó más. No se sube nada.

El archivo contiene:

- la versión, la máquina, la memoria, los hilos, y los ajustes y reglas del juego que incluye un perfil
- los tiempos de los ticks, los últimos picos de lag, las entidades y los chunks con más actividad con sus coordenadas, y el tiempo de cada plugin
- los tres últimos informes de fallo de los últimos 30 días
- las tres últimas instantáneas de un tick largo de los últimos 30 días
- los últimos avisos y errores del registro, hasta 500 líneas, y los del registro anterior si el servidor arrancó hace menos de media hora
- lo que dice el perfil, en texto plano
- el perfil, que se abre en el visor si guardas esa parte en un archivo aparte

Si ya hay otro perfilado en curso, el archivo se escribe al momento, sin perfil.

No incluye los nombres, UUID ni direcciones de los jugadores, el chat, los comandos, la semilla del mundo ni las rutas de fuera de la carpeta del servidor. Del registro solo muestra las líneas que Calcite sabe que se pueden compartir. Cualquier otro aviso, como el de un plugin, aparece con su hora y con `[left out]` en lugar del texto, para que puedas encontrarlo en el registro del servidor. Donde una línea repite un ajuste que no se comparte, como una contraseña, pone `[setting]`. Lee el archivo antes de compartirlo.

`/diag full` conserva todas las líneas del registro, con los nombres, las direcciones, el chat, los comandos y las rutas que contengan. Sigue sin incluir la semilla ni lo que contienen los ajustes.

## Plugins {#plugins}

Cada llamada a un plugin se mide siempre, haya o no un perfil en marcha. El tiempo de un plugin es solo el suyo: cuando su handler llama al servicio de otro plugin, el tiempo del servicio va a la fila del proveedor, no a la de quien llama. Esto difiere de `plugin-tick-budget-ms`, que le carga a quien llama el tiempo de los servicios que espera, porque fue quien decidió llamarlos. Las etapas en hilos de trabajo, como la generación del mundo, corren fuera del tick y se cuentan aparte.

Cada plugin guarda una fila por handler (`on_load`, `command`, `task`, cada evento y el resto) con sus llamadas, su tiempo, su llamada más larga, sus excesos de presupuesto y sus fallos. Su tiempo por tick es una media móvil de más o menos el último minuto.

El heap de un plugin, que muestran `/health`, `/profile plugins`, el informe de un perfil y `calcite:plugins`, es la mayor cantidad de memoria que ha ocupado a la vez. El heap de un plugin nativo se vacía al volver cada llamada, así que es lo máximo que ocupó una sola llamada desde que se cargó el plugin, incluidos los heaps temporales de sus etapas de generación del mundo. El de un plugin WASM es lo máximo que ha ocupado su memoria desde que se cargó, aunque después un fallo le haya dado una instancia nueva. `/health` suma los heaps de los plugins, así que su total puede ser mayor que lo que ocuparon al mismo tiempo.

- Un pico de lag o una línea de `/profile monitor` nombra el plugin que más tiempo tomó en ese tick y su handler más lento, si los plugins tomaron algo de él.
- El informe de un perfil incluye una lista `plugins` con las filas de cada plugin durante la grabación, entre ellas el tiempo, los excesos de presupuesto y los fallos de sus etapas en hilos de trabajo, y el tiempo de plugins de cada tick y de cada pico. En su resumen, `plugin_ns` es el tiempo de plugins dentro de los ticks y `plugin_between_ns` el de entre ticks, como los eventos de los paquetes de los jugadores; los dos suman el tiempo de las filas.
- Una [recarga en vivo](../plugins/reloading.md) conserva las filas de un plugin, así que su tiempo cuenta en ambas versiones, y `on_reload` tiene su propia fila.
- La barra de la consola muestra cuántos plugins están activos y su tiempo por tick.
- Con `enable-query`, la consulta completa incluye los plugins activos y sus versiones, como hace Bukkit. `query-plugins=false` en `calcite.properties` no incluye ninguno, igual que vanilla.
- El servidor de gestión responde a `calcite:plugins` con las filas de cada plugin en JSON, etapas en hilos de trabajo y métodos RPC de gestión que registró incluidos. `rpc.discover` no lo lista, así que su documento sigue siendo el de vanilla.

## Anti-xray {#anti-xray}

Con el anti-xray activado, su tiempo se mide siempre, haya o no un perfil en marcha, en diez partes. Cada parte se ejecuta en uno de tres sitios, y solo uno de ellos puede ralentizar el servidor:

| Dónde | Partes | ¿Puede ralentizar los ticks? |
| --- | --- | --- |
| Hilo del tick | `rays` (resultados de la línea de visión recogidos y avisados de los cambios), `sight` (bloques ocultos mostrados cuando los jugadores llegan a verlos), `far` (secciones lejanas mostradas), `keep` (paquetes de revelado guardados), `block_changes` (la línea de visión avisada de cambios de bloques), `repair` (bloques ocultos que un cambio destapó, enviados, y menas falsas que retiró) | Sí. Este tiempo está dentro del tick, sobre todo en las fases de red y de chunks |
| Hilos de rayos | `watch` (los rayos de la línea de visión), `reach` (sus secciones lejanas) | No, se ejecutan a la vez que el tick |
| Escritores de chunks | `writer` (bloques ocultados al escribir los paquetes de chunk), `decoys` (las menas falsas en ellos) | No, se ejecutan a la vez que el tick, en los mismos hilos que escriben todos los paquetes de chunk |

- `/mspt` muestra la parte del trabajo del hilo del tick que se lleva el anti-xray en 10 s, 1 min y 5 min, y su tiempo por tick en los hilos de rayos y en los escritores de chunks.
- `/health` muestra sus capas, su tiempo por tick en cada sitio durante el último minuto y la memoria que ocupa ahora, con un botón para `/profile xray`.
- Una línea de pico de lag o de `/profile monitor` nombra al anti-xray y su parte más lenta cuando se llevó una décima parte de ese tick o más.
- El informe de un perfil tiene una sección `hide_ores`: su modo y sus capas; su tiempo en el hilo del tick en total, por tick, como parte del trabajo de los ticks y en su tick más lento; su tiempo en los hilos de rayos y los escritores de chunks; el tiempo, los ticks y el máximo de cada parte; lo que contó durante la grabación; y su memoria ahora y el máximo desde el arranque. Su resumen tiene `xray_ns`, `xray_share` y `xray_off_tick_ns`, cada tick su `xray_ns` y cada pico su `xray_ns`, `xray_part` y `xray_part_ns`. El árbol pone las partes que se ejecutan al enviar chunks bajo ese paso de la fase de red, `send_chunks`, como `hide_ores`.
- Lo que cuenta: los chunks enviados ocultando bloques, los bloques que enviaron como otro y las menas falsas con que se enviaron; los pasos de la línea de visión, las líneas que probó, los pasos cortados por su presupuesto de tiempo y los recorridos de sus secciones lejanas; los bloques que mostró y volvió a ocultar, las secciones que mostró de una vez, las entidades de bloque que envió y sus bytes; los cambios que mostró un tick tarde; y cuántas veces respondió a un cliente que preguntaba por un bloque oculto para él, y cuántas de ellas se limitaron.
- Su memoria: las vigilancias y secciones lejanas de la línea de visión, el terreno que leen sus rayos, las cachés de revelado de cada nivel y los paquetes de chunk que guardan, con el máximo de cada uno, y cuántos bloques que su chunk ocultaba se mostraron a los jugadores.
- Con el anti-xray desactivado, nada de esto se mide ni se muestra, y un perfil no tiene sección `hide_ores`.
- Ninguna fila nombra a un jugador. Los recuentos y tiempos son totales.

## Perfilado de reproducciones y comparaciones A/B {#replay-profiling-and-ab-diffs}

El modo de reproducción determinista de Calcite puede ejecutarse con el profiler integrado:

```sh
./calcite --replay recordings/2026-12-10-1.inputs --profile before.calcite-profile.json
```

Arrastra `before.calcite-profile.json` a `calcitemc.com/profile` y haz clic en **Comparar con un archivo** con `after.calcite-profile.json` para ver las diferencias exactas por fase y por entidad con las mismas entradas. El contenido en texto plano queda al lado, en `before.calcite-profile.txt` y `after.calcite-profile.txt`.

## Avisos de sobrecarga {#overload-warnings}

Al igual que en vanilla, Calcite avisa cuando el bucle de ticks acumula más de `1 s + 20 * step` de retraso (2 s a 20 TPS) y han pasado al menos `10 s + 100 * step` de tiempo de juego (15 s, o 300 ticks a 20 TPS) desde el aviso anterior. `logs/latest.log` y `console-style=vanilla` conservan la línea exacta de vanilla: `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind`.

Debido a esa ventana de 300 ticks, una sobrecarga sostenida muestra el retraso acumulado en toda la ventana y no una pausa puntual: con una media de 85 ms/tick, 300 ticks tardan unos 25,5 s reales mientras avanzan 15 s de juego, lo que produce un aviso de ~10.500 ms (~210 ticks) cada ~25 s. Con `console-style=calcite`, el aviso indica directamente la duración de la ventana y el tiempo medio por tick (por ejemplo, `10500 ms de retraso acumulado en los últimos 25 s (media 85 ms/tick), omitiendo 210 ticks`). Usa `/mspt` o `/profile spikes` para distinguir una sobrecarga continua de un pico aislado.

El aviso también dice en qué se fue el tiempo: la parte del tick que más tardó mientras el servidor se retrasaba y su porcentaje, el tick más largo, los chunks cargados y la memoria que usa el servidor. La parte y el tick más largo son de los últimos 600 ticks como máximo. En `logs/latest.log` y con `console-style=vanilla` es una línea aparte justo después de la de vanilla, por ejemplo `Slowest part: entities, 62%. Worst tick: 412 ms. Loaded chunks: 2304. Memory: 3.10 GB`. Con `console-style=calcite` va al final de la misma línea. `The delay came between two ticks` significa que la mayor parte del retraso se produjo mientras no se ejecutaba ningún tick, por ejemplo porque la máquina estaba en pausa.

Cuando un tick tarda 5 segundos o más y el servidor sale de él, Calcite también escribe `debug/snapshots/stall-<time>.txt` y lo dice en el registro. El archivo tiene el tiempo de cada parte de ese tick y de los 100 anteriores, tomado del registrador que siempre está activo, así que no hace falta provocarlo de nuevo con un perfil en marcha. Se escribe como máximo uno por minuto y se conservan los cinco más recientes. Un tick del que el servidor nunca sale queda en el informe de fallo del watchdog.

## Perfilado nativo de CPU con `perf` de Linux {#native-cpu-profiling-with-linux-perf}

Las compilaciones nightly de Linux conservan el frame pointer de cada función, así que `perf record -g` recorre toda la pila de llamadas de cada muestra, y los símbolos no se eliminan, de modo que muestra el nombre de cada función. Los frame pointers no tienen un coste medible: seis reproducciones de la misma sesión grabada tardaron de 8.7 a 10.4 segundos con ellos y de 9.2 a 10.6 segundos sin ellos.

### El hilo del servidor {#the-server-thread}

Los ticks se ejecutan en el primer hilo del proceso, cuyo identificador coincide con el del proceso. Esto lo muestrea 499 veces por segundo durante 15 segundos:

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

Usar `-p` en lugar de `-t` muestrea todos los hilos, incluidos los trabajadores de generación de chunks y los de red. Ejecuta `tick query` o `tps` en la consola mientras graba.

Para leerlo:

| Comando | Muestra |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | El porcentaje de muestras en cada función y en lo que llama |
| `perf report -i calcite.data --no-children --sort symbol -g none` | El porcentaje en el código propio de cada función |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | Las pilas de llamadas que llevaron a `NAME` |

El nombre de una función es la ruta de su módulo y su nombre unidos por `__`: `server_level__Level__structure_starts_at` corresponde a `Level.structure_starts_at` en `src/server/level.calx`.

### No `--call-graph dwarf` {#not---call-graph-dwarf}

`--call-graph dwarf` copia como máximo 64 KB de la pila en cada muestra y la desenrolla a partir de esa copia. Algunas de las funciones por las que pasa cada tick ocupan más que eso en la pila (`Network.tick_level` usa 150 KB), así que sus pilas se cortan uno o dos marcos por encima de la muestra. `-g` sigue los frame pointers en su lugar.

### En Docker {#in-docker}

Usar perf dentro de un contenedor requiere iniciarlo con `--cap-add PERFMON`. perf en el host también puede muestrear el servidor usando el identificador de proceso que ve el host.

### Tu propia compilación {#your-own-build}

`CALX_PROFILE=1` conserva los frame pointers al compilar desde el código fuente:

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Las compilaciones de Windows no los necesitan: los perfiladores en Windows desenrollan la pila a partir de las tablas que tiene todo programa x64.
