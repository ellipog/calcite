---
title: La consola
description: Estilos de consola, panel de estado, comandos y archivos de registro.
---

# La consola

La consola de Calcite funciona igual que la de vanilla, de modo que los paneles de alojamiento y los wrappers que leen las líneas de vanilla también leen las de Calcite. En una terminal puede usar el aspecto propio de Calcite.

## Dos estilos {#two-styles}

`console-style` en `calcite.properties` elige uno:

- **`auto`**, el valor predeterminado: el aspecto propio de Calcite en una terminal, y las líneas exactas de vanilla en un archivo, en un pipe o bajo un panel de alojamiento (como Pterodactyl o Pelican, detectados mediante `P_SERVER_UUID`). Los paneles de alojamiento y wrappers como Pterodactyl, Pelican, AMP y Crafty leen líneas como `Done (...)! For help`.
- **`calcite`** o **`vanilla`**: siempre ese estilo.

`logs/latest.log` siempre contiene las líneas de vanilla.

`Done (...)! For help` aparece cuando los jugadores ya pueden entrar. Con plugins, eso es después de que terminen de prepararse. El tiempo que indica se cuenta desde `Preparing level`, así que incluye los plugins.

El aspecto de Calcite empieza con la tarjeta cuando el servidor está listo, en lugar de las líneas de vanilla desde `Starting minecraft server version` hasta `Done`. Después, cada línea muestra la hora, una marca de lo que ocurrió y el texto: `→` para un jugador que entra, `←` para uno que sale o es rechazado, `▲` para una advertencia y `×` para un error. Las líneas que no aportan nada nuevo a quien administra el servidor, como `Loading properties`, se omiten. `NO_COLOR` desactiva los colores y mantiene el diseño.

## El panel de estado {#the-dashboard}

`console-dashboard=bottom` o `top` fija una barra en ese borde de la terminal, que se redibuja una vez por segundo mientras el registro avanza:

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** son los ticks por segundo de los últimos 100 ticks, y **MSPT** la media de milisegundos que tardaron. TPS pasa a ámbar por debajo de 19.5 y a rojo por debajo de 15; MSPT pasa a ámbar por encima de 40 y a rojo por encima de 50.
- **CPU** es la fracción de todos los procesadores usada por el proceso durante el último segundo, y **RAM** la memoria que ocupa sobre el máximo disponible: la memoria de la máquina o el límite del contenedor.
- **Players**, los **chunks** dentro de su distancia de visión y el tiempo que lleva en línea (**up**).
- Con plugins activos, cuántos hay y los milisegundos que toman por tick, en ámbar a partir de 20 y en rojo a partir de 40. Mientras corre `pregen`, cuánto lleva hecho y sus chunks por segundo.

CPU pasa a ámbar a partir del 80% y a rojo a partir del 95%, y RAM a partir del 80% y del 90% de lo que puede usar. En una terminal demasiado estrecha para una línea, la barra ocupa dos.

Los comandos se escriben junto a la barra, después de `›`, con las teclas habituales de una shell: flechas, Inicio y Fin, Ctrl+Izquierda y Ctrl+Derecha por palabras, arriba y abajo para los comandos escritos antes, y Ctrl+A, E, U, K y W como en una shell. Ctrl+C detiene el servidor, y un segundo Ctrl+C lo termina de inmediato.

La barra se dibuja solo en una terminal que informa su tamaño y acepta entrada en modo raw, nunca en un archivo, una tubería o un panel de alojamiento, que reciben el registro plano.

## Comandos {#commands}

La consola acepta lo mismo que una consola vanilla, entre ticks, así que el `stop` de un panel de alojamiento funciona. Todos los comandos de un servidor dedicado vanilla funcionan, leídos del propio árbol de comandos de vanilla, con sus argumentos, errores, respuestas y resultados, tanto para la consola como para los jugadores según su nivel de permisos. Lo que no reconoce devuelve la respuesta de vanilla.

Dónde difiere Calcite:

- **`locate`** encuentra la estructura, el bioma o el punto de interés más cercano en cualquier lugar, y en la dimensión que lo tiene, mientras que vanilla se detiene en el primero que encuentra ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). Una búsqueda larga responde cuando termina sin frenar el tick.
- **`jfr`** falla como en una JVM sin Flight Recorder, porque Calcite no es una JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). `perf` y `debug` registran lo que Calcite soporta.
- **`test`** ejecuta pruebas de funciones y pruebas basadas en bloques, los dos tipos de vanilla. Una prueba de cualquier otro tipo falla como una que Calcite todavía no ejecuta.
- **`version`** termina con una línea sobre la compilación de Calcite: su versión publicada o que es una compilación de desarrollo, su commit y su plataforma.

Los comandos propios de Calcite vienen además de los de vanilla. `gmc` y similares, `flyspeed`, `dimension`, `language`, `tps`, `mspt` y `health` requieren nivel de permisos 2, `profile` nivel 3, y `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` y `plugin` nivel 4:

| Comando | Qué hace |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Abreviaturas de `gamemode creative`, `survival`, `adventure` y `spectator` |
| `tps` | TPS en tiempo real (5 s, 10 s, 1 min, 5 min y 15 min), MSPT en 10 s, CPU y RAM |
| `mspt` | Percentiles de la duración de los ticks (media, p50, p95, p99 y máximo) en 10 s, 1 min y 5 min, y las fases del tick que más tiempo toman |
| `health` | Estado del servidor: TPS, MSPT, CPU, RAM, recuentos por dimensión, colas de trabajo y picos de lag |
| `profile ...` | Profiler integrado: `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray`, `monitor` ([Analizar el lag del servidor](profiling.md)) |
| `diag [full]` | Escribe un único archivo con lo necesario para investigar un problema: la versión, la máquina, los ajustes, los ticks, los últimos informes de fallo, el final del registro y un perfil ([Un archivo para entregar](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Genera un área por adelantado ([Cómo pregenerar chunks](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Reinicia el servidor y mantiene conectados a los jugadores cuando puede. `restart into` solo puede usarlo la consola, y RCON con `restart-into-from-rcon=true` ([Reinicios en caliente](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Instala la compilación más reciente para la misma versión de Minecraft, dice si hay una o vuelve a la compilación anterior ([Actualizaciones y cambios de versión](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Dice si el servidor sigue las nightlies o las versiones estables, o lo cambia |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Pasa a una versión más reciente de Minecraft, o lista las que hay ([Actualizaciones y cambios de versión](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Lista lo que hizo fallar el servidor y se mantiene fuera del mundo, o devuelve un elemento ([Cuarentena](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Lista los agentes de IA que pueden usar el servidor, da una clave a uno o se la quita ([Agentes de IA](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Lista los momentos guardados del servidor, guarda uno, vuelve a uno o lo borra ([Momentos](configuration.md#moments)) |
| `plugin ...` | Busca, instala, actualiza, elimina y recarga plugins ([Instalar plugins](installing-plugins.md)) |
| `flyspeed [<speed>]` | Velocidad de vuelo de un jugador como múltiplo de la de vanilla, hasta 1000, para pruebas. Mientras vuela, el límite de distancia antes de considerar un movimiento demasiado rápido aumenta proporcionalmente, para no devolverlo atrás |
| `dimension <dimension> [<player>]` | Lleva a un jugador a otra dimensión, para pruebas |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Muestra o cambia el idioma de los comandos y avisos de Calcite (desde la consola también cambia la interfaz de consola y los registros de Calcite) |

Un plugin hecho para Paper puede tomar el nombre de uno de estos, como `/health`, igual que allí. El registro lo dice una vez cuando el plugin arranca. El de Calcite pasa a ser `/calcite:health`. Ese nombre funciona siempre, así que úsalo en los scripts.

## En el chat {#in-chat}

Cuando un jugador usa uno de los comandos de Calcite, la respuesta aparece junto a un borde de color, así se ve dónde empieza y dónde termina. El color indica cómo fue:

| Borde | Significado | Ejemplo |
| --- | --- | --- |
| Azul | Una respuesta, un ajuste que cambiaste o algo que ha empezado | `tps`, `flyspeed` o una página de la tienda de plugins |
| Verde | Está hecho, o no quedaba nada por hacer | Se guardó una copia de seguridad, o ya tienes la compilación más reciente |
| Amarillo | Espera algo de ti, o salió de otra forma de la que pediste | Una compilación nueva o un plugin que espera un reinicio |
| Rojo | No se hizo, y por qué | Una descarga que falló |

Mientras el servidor comprueba o descarga algo, lo indica encima de la barra de acceso rápido. Cuando empieza a descargar una compilación nueva o a hacer una copia de seguridad, también lo dice en el chat. Pasa el ratón sobre el nombre de un plugin o un texto recortado para ver el resto, y haz clic en las palabras entre corchetes, como `[Instalar]`, para continuar. La consola, RCON y los bloques de comandos reciben las mismas respuestas como texto simple.

## Registros {#logs}

Cada línea va a la consola y a `logs/latest.log`, con el formato de Mojang, `[12:04:31] [Server thread/INFO]: ...`, y el archivo rota igual que en vanilla: al arrancar y en la primera línea de cada día, hacia `logs/<day>-<N>.log.gz`, hasta siete por día. El archivo se escribe, rota y comprime fuera del hilo del servidor, de modo que un disco lento nunca retrasa un tick.
