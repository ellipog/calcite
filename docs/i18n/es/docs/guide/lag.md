---
title: Cómo quitar el lag del servidor
description: Encuentra con /tps y /profile qué causa el lag en tu servidor de Minecraft y corrígelo, ya sean mobs, granjas, plugins, terreno nuevo o la máquina.
---

# Cómo quitar el lag del servidor

Un servidor de Minecraft ejecuta 20 ticks por segundo (TPS), así que cada tick dispone de 50 milisegundos. Cuando los ticks tardan más, los mobs, los cultivos y la redstone van más lentos para todos. `/profile` graba los ticks y muestra qué consume el tiempo.

Los comandos de esta guía funcionan en el chat y, sin la `/`, en la consola del servidor. En el chat, `/tps` necesita el nivel de permisos 2 y `/profile` el 3. Alguien a quien hiciste operador con `op` tiene el nivel 4.

## 1. Comprueba que es el servidor {#1-check-that-its-the-server}

Ejecuta `/tps` mientras hay lag:

```text
TPS (5s, 10s, 1m, 5m, 15m): 2.2, 2.6, 14.0, 14.8, 14.8
MSPT (10s med/p95/max): 14.81 / 470.49 / 1388.99 ms  |  CPU 2.5%  |  RAM 939 MB / 42.75 GB
```

MSPT son los milisegundos que tarda un tick.

| Qué muestra | Qué significa |
| --- | --- |
| TPS en 20 y el MSPT más alto por debajo de 50 | El servidor va al día. Si un jugador sigue teniendo lag, revisa su conexión o su ordenador. |
| TPS en 20 o cerca y el MSPT más alto muy por encima de 50 | Unos pocos ticks son lentos y los jugadores notan parones cortos. |
| TPS por debajo de 20 | El servidor no da abasto. |

## 2. Graba un perfil {#2-record-a-profile}

1. Mientras hay lag, ejecuta `/profile start 60s`.
2. Al cabo de un minuto se detiene solo y te da un enlace.
3. Abre el enlace y lee **Hallazgos**, cerca del principio. Ahí están las causas más importantes y cuánto de cada tick consumen.

Si el lag va y viene, ejecuta `/profile spikes`. Muestra los últimos ticks lentos y qué consumió el tiempo en cada uno, y el servidor siempre los graba. `/profile monitor` muestra los ticks lentos según ocurren, hasta que ejecutes `/profile monitor stop`.

El informe se sube a calcitemc.com y se elimina después de que lo cierres. Para enseñárselo a otra persona, haz clic en **Compartir 24 horas**. Para no subir nada, usa `/profile start 60s --local` y suelta el archivo que indica en [calcitemc.com/profile](https://calcitemc.com/es/profile). [Profiler integrado](profiling.md#built-in-profiler) explica qué contiene un informe.

## 3. Corrige lo que encontró {#3-fix-what-it-found}

### Demasiados mobs u objetos {#too-many-mobs-or-items}

Hallazgos dice algo como «Entidades: 98 % del trabajo de los ticks» o «villager usa 464,81 ms por tick». «El chunk (1, 0) de … consume mucho tiempo» indica el lugar, con un comando que te lleva allí.

- `/profile entities` cuenta cada tipo de mob y de objeto.
- `/profile chunks` muestra los chunks más llenos. Haz clic en las coordenadas de uno para teletransportarte.

Ten menos animales y aldeanos en un mismo sitio. `/kill @e[type=minecraft:item]` elimina todos los objetos tirados en los chunks cargados. Lo mismo sirve para un mob, como `minecraft:villager`, pero también se lleva a los que tienen nombre, y no se puede deshacer.

Los números de arriba son de una prueba con 2500 aldeanos en un corral. Cuando desaparecieron, el servidor volvió a 20 TPS.

### Tolvas y otras máquinas {#hoppers-and-other-machines}

Hallazgos nombra un bloque, como `hopper`. `/profile entities` también los cuenta, en «Top Block Entities». Desmonta los que no necesites.

Si destacan las vagonetas, las barcas o la arena que cae, [dos ajustes las limitan](configuration.md#lag-machines).

### Gran parte del mundo funcionando a la vez {#much-of-the-world-running-at-once}

Los mobs, los cultivos y la redstone funcionan en los chunks que están dentro de `simulation-distance` de cada jugador. Si los jugadores están dispersos y no destaca ningún mob ni chunk, bájala en `server.properties`, por ejemplo de 10 a 5, y ejecuta `/restart`. Con un jugador, el servidor de prueba pasó así de 441 chunks en tick a 121. `/health` muestra el número como «ticking». Las granjas que quedan más lejos se paran hasta que alguien se acerca.

### Jugadores que van a sitios nuevos {#players-going-to-new-places}

El terreno nuevo consume mucho tiempo de procesador. Genéralo antes de que lleguen los jugadores con [`/pregen`](../pregen.md):

```text
pregen radius 5000
pregen start
```

### Plugins {#plugins}

`/profile plugins` muestra cuánto tarda cada plugin por tick. Actualiza uno lento con `/plugin update <id>`, o quítalo con `/plugin remove <id>` y luego `/restart`.

### Poco tiempo de procesador {#too-little-processor-time}

Hallazgos dice «Ticks lentos a los que les faltó CPU» o «Ticks lentos frenados por la cuota de CPU». Los ticks estaban listos, pero la máquina estaba ocupada o se había agotado el límite de CPU de tu plan de alojamiento. Cierra otros programas de la máquina, sube el límite o baja `simulation-distance`. Un informe solo incluye esto si el servidor funciona en Linux.

### Un disco lento {#a-slow-disk}

Hallazgos dice «Ticks lentos que esperaron al disco o a un hilo». Mira si una copia de seguridad u otro programa usaba el disco en ese momento, y guarda el mundo en un SSD.

## 4. Comprueba que ha funcionado {#4-check-that-it-worked}

Ejecuta `/tps` otra vez pasados 10 segundos. Los dos primeros números de TPS y el MSPT son de los últimos segundos, y los demás todavía cuentan el tiempo con lag.

## Si necesitas ayuda {#if-you-need-help}

`/diag` analiza el servidor durante 10 segundos y escribe en `debug/diag/` un archivo de texto que puedes dar a otra persona. Necesita el nivel de permisos 4. Lee el archivo antes de compartirlo. [Un archivo para entregar](profiling.md#a-file-to-hand-over) dice qué contiene.
