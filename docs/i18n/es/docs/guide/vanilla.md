---
title: Pasar de vanilla o Paper a Calcite
description: Lleva tu mundo de Minecraft desde un servidor vanilla o Paper y de vuelta, mira qué usar en lugar de los plugins de Paper y cómo se compara Calcite con vanilla.
---

# Pasar de vanilla o Paper a Calcite

Calcite lee y escribe el formato de mundo de vanilla: archivos de región, `level.dat`, datos de los jugadores y el resto. Por eso un mundo puede pasar de un servidor vanilla o Paper a Calcite y volver.

## Mover un mundo {#moving-a-world}

### A Calcite {#to-calcite}

1. Detén el servidor antiguo y copia toda su carpeta en un lugar seguro.
2. [Instala Calcite](start.md) en una carpeta nueva, inícialo una vez y detenlo.
3. Borra el mundo nuevo, `world` en la carpeta de Calcite, y copia el antiguo en su lugar. Si tiene otro nombre, pon ese nombre en `level-name`, en `server.properties`.
4. Para conservar los ajustes y las listas de jugadores, copia también `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` y `banned-ips.json`.
5. Inicia Calcite.

Si instalaste como root en Linux, o usas Docker, los archivos copiados tienen que pertenecer al usuario con el que se ejecuta el servidor: `calcite` con el instalador, y uid 1000 en la [imagen de Docker](docker.md#data).

Desde Paper:

- Los plugins de Bukkit, Spigot y Paper no funcionan en Calcite, que tampoco lee sus datos ni los ajustes propios de Paper. Mira [qué usar en su lugar](#plugins-to-use-instead-of-papers).
- Lo que los plugins guardaron en jugadores, mobs y otras entidades, chunks y bloques como cofres y carteles se sigue guardando con ellos: los `BukkitValues`, `ChunkBukkitValues` y `PublicBukkitValues` de Paper. Los plugins [convertidos de Java](configuration.md#plugins-converted-from-java) lo leen. Lo que cambian se guarda en `plugins-data/bukkit/`, y en el caso de los bloques, en el mundo. Si el mundo vuelve a Paper, sus plugins encuentran lo último que guardó Paper.
- Un mundo de Paper 26.4.1 se abre tal cual. Paper guarda la semilla, las reglas del juego, el clima, la hora, el comerciante ambulante y las funciones programadas en la carpeta de cada dimensión, y Calcite usa los del Overworld para todo el mundo. Los archivos de Paper se quedan como están.
- Un plugin [convertido de Java](configuration.md#plugins-converted-from-java) vuelve a encontrar lo que guardó para cada mundo, como los homes. Recibe el UUID de cada mundo del archivo `data/paper/metadata.dat` de Paper, en la carpeta de la dimensión, así que copia también ese archivo.
- Paper anterior a la 26.1 guarda el Nether y el End fuera de la carpeta del mundo. Antes de que Calcite abra el mundo por primera vez, copia `world_nether/DIM-1` y `world_the_end/DIM1` dentro de la carpeta del mundo, como `DIM-1` y `DIM1`. Sin ellos, Calcite crea un Nether y un End nuevos.
- Si Calcite ya ha abierto un mundo así y nadie ha entrado en su Nether ni en su End nuevos, detenlo y copia las carpetas `region`, `entities` y `poi`, las que haya, de `world_nether/DIM-1` a `world/dimensions/minecraft/the_nether` y de `world_the_end/DIM1` a `world/dimensions/minecraft/the_end`. Así no se traspasan los chunks con carga forzada ni los bordes del mundo.

### De vuelta a vanilla o Paper {#back-to-vanilla-or-paper}

1. Detén Calcite con `stop`. Si se cerró por un fallo, inícialo otra vez y luego detenlo, porque al arrancar devuelve al mundo los últimos momentos antes del fallo.
2. Copia toda su carpeta en un lugar seguro.
3. Copia la carpeta del mundo en el otro servidor, en lugar del mundo que haya. Ese servidor tiene que usar la misma versión de Minecraft que Calcite o una más nueva.

Los bloques que añadieron los plugins de Calcite desaparecen allí.

Un mundo que vino de Paper 26.4.1 sigue allí con las reglas de juego, la hora, el tiempo atmosférico y las funciones programadas que Paper guardó por última vez. Lo que se haya cambiado de eso en Calcite no se traspasa.

### Mundos más antiguos {#older-worlds}

Calcite actualiza un mundo de una versión anterior igual que vanilla, con las correcciones de datos de vanilla de 1.9 en adelante; como vanilla, lee cualquier mundo más antiguo como si fuera de 1.9. Un mundo que sigue en el formato McRegion, de antes de 1.2, no se abre. Una vez actualizado, un mundo ya no se abre en la versión antigua.

## Plugins para usar en lugar de los de Paper {#plugins-to-use-instead-of-papers}

Los plugins de Bukkit, Spigot y Paper no funcionan en Calcite. Los de la tabla hacen el mismo trabajo, o parte de él. Instala uno con `/plugin install` y el nombre de la tabla, y luego ejecuta `/restart` ([Instalar plugins](installing-plugins.md)).

| En Paper | En Calcite | Qué hace |
| --- | --- | --- |
| Chunky | Integrado: [`/pregen`](../pregen.md) | Genera chunks antes de que lleguen los jugadores, con los subcomandos de Chunky |
| spark | Integrado: [`/profile`](profiling.md) | Muestra qué consume el tiempo cuando el servidor tiene lag |
| Anti-xray de Paper, Orebfuscator | Integrado: [`hide-ores`](configuration.md#anti-xray) | Oculta los minerales y cofres a los jugadores hasta que pueden verlos |
| EssentialsX | [`calcentials`](https://calcitemc.com/es/plugins/calcentials) | Casas, warps, spawn, `/back`, solicitudes de teletransporte, correo, dinero, kits, cárceles, silenciar y AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/es/plugins/luxperms) | Rangos, permisos, prefijos y sufijos, en el juego o en un editor web. Importa lo que exporta LuckPerms. Necesita Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/es/plugins/caledit) | Selecciona, coloca, reemplaza, copia, pega y deshace, con pinceles y los archivos `.schem` de WorldEdit. Los comandos llevan una sola barra: `/set`, no `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/es/plugins/refract) | Permite entrar a jugadores con Java Edition 1.8 y posteriores |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/es/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/es/plugins/bedrock_identity) | Permite entrar a jugadores de Bedrock. El servidor necesita Java 21 para ello, en Windows o Linux con un procesador x86-64. Es una versión preliminar y necesita `hot-restart=false` en `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/es/plugins/atlas) | Un mapa del mundo con los jugadores, en un navegador del propio ordenador del servidor |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/es/plugins/sunstone) | Un mapa 3D en el navegador, en la dirección por la que entran los jugadores. Necesita Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/es/plugins/mercato) | Subastas, tiendas de cofre e intercambios entre jugadores |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/es/plugins/placeholderapi) | Marcadores como `%player_name%` para los plugins de Calcite. Las expansiones hechas para Paper no funcionan |
| SkinsRestorer | [`calskins`](https://calcitemc.com/es/plugins/calskins) | Cambia las skins de los jugadores |
| Plugins que guardan en una tumba los objetos de quien muere | [`universal_graves`](https://calcitemc.com/es/plugins/universal_graves) | Guarda los objetos y la XP en una tumba donde murió el jugador |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/es/plugins/chunkclaim) | Permite a los jugadores reclamar chunks para que otros no puedan construir allí. Solo Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/es/plugins/fancyholograms) | Textos, objetos y bloques flotantes. Solo Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/es/plugins/fancynpcs) | Personajes que están en el mundo y ejecutan comandos al hacer clic en ellos. Solo Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/es/plugins/invseeplusplus) | Abre el inventario y el cofre de Ender de otro jugador. Solo Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/es/plugins/tabmotd) | Texto encima y debajo de la lista de jugadores, y el texto del servidor en la lista de servidores. Solo Windows |

La tienda no tiene ningún plugin para regiones protegidas (como WorldGuard), un registro de cambios de bloques que se puedan revertir (CoreProtect) ni más mundos (Multiverse).

[Software para servidores de Minecraft](https://calcitemc.com/es/minecraft-server-software) compara Calcite con Paper y otros servidores.

## Cómo se verifica {#how-its-checked}

Calcite tiene paridad completa con vanilla, bit por bit, en todo aquello que un jugador, una granja o un datapack pueda notar. Las excepciones son las [diferencias deliberadas](#deliberate-differences) que se detallan abajo, como los errores y exploits de vanilla, que corrige y documenta.

Un banco de pruebas oráculo ejecuta las mismas entradas sobre el código del servidor vanilla y sobre el de Calcite, y compara los resultados bit por bit: los flotantes como bits sin procesar, así que un resultado casi igual cuenta como fallo. Los resultados de vanilla se graban una vez y sus hashes se guardan en el repositorio, y Calcite se evalúa contra ellos en cada cambio. El banco cubre, entre otras cosas:

- **Generación de mundo.** El Overworld, el Nether y el End pasan las suites de generación de mundo sobre la cuadrícula de semillas del banco, bloque por bloque. Con Terralith y Terratonic, cada uno de los 264 chunks muestreados tiene todo lo que debe coincidir con vanilla; los bloques que difieren son aquellos que dependen del orden en que se decoran los chunks, algo que vanilla tampoco fija.
- **Iluminación.** Cada bloque obtiene el mismo nivel de luz, de 0 a 15, que en vanilla, en todas las cargas de trabajo.
- **Simulación y jugabilidad.** Más de mil sesiones de bots de protocolo ejecutan supervivencia, redstone, fluidos, mobs e IA, combate, fabricación, comercio, encantamientos, incursiones, jefes, avances, comandos y datapacks tanto en vanilla como en Calcite, comparando cada paquete, rastro de entidades y tirada aleatoria.
- **El protocolo.** El inicio de sesión, la configuración y la fase de juego coinciden con vanilla paquete por paquete, y el cliente oficial de Mojang se conecta, camina, chatea y viaja entre dimensiones.
- **Guardado.** Un mundo creado por vanilla, cargado y guardado por Calcite, se vuelve a leer en vanilla.
- **Determinismo (lockstep).** Una sesión grabada en varios hilos, reproducida en uno solo, produce los mismos paquetes y las mismas líneas de registro.

Cómo funciona el banco de pruebas y cómo ejecutarlo se describe en [su README](../../../../../rig/README.md).

## Datapacks {#data-packs}

Los datapacks de un mundo, en su carpeta `datapacks`, se cargan igual que en vanilla, con sus superposiciones y filtros, y los paquetes de generación de mundo como Terralith y Terratonic generan el terreno igual que en vanilla. Los datos propios de vanilla provienen del jar del cliente de Mojang, leído desde un juego instalado o descargado la primera vez; Calcite no contiene código ni recursos de Mojang.

## Diferencias deliberadas {#deliberate-differences}

Calcite tiene paridad completa con vanilla. Lo que cambia a propósito está en la lista de abajo. Casi todo tiene que ver con la seguridad, los fallos, el guardado, los registros y el sistema en el que corre el servidor, y nada de la lista cambia la redstone, el combate ni la IA de los mobs. Cualquier otra diferencia es un error, así que [avísanos](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### Qué cambia en el juego {#what-changes-in-the-game}

Estas diferencias pueden cambiar algo del propio juego:

| Qué | Por defecto | Para tenerlo como en vanilla |
| --- | --- | --- |
| La aparición natural de mobs, los ticks aleatorios (como el crecimiento de los cultivos), la lluvia y la nieve se reparten entre varios hilos cuando los jugadores están lejos unos de otros. Las reglas son las de vanilla, pero el azar da otros resultados, y cada zona cuenta por separado el límite de mobs durante un tick, así que puede haber más de los que permite. Consulta [aparición de mobs](../../../../../rig/differences/split-natural-spawning.md), [ticks aleatorios](../../../../../rig/differences/split-random-ticks.md) y [zonas concurridas](../../../../../rig/differences/split-hot-regions.md) | Activado con 3 procesadores o más | `parallel-regions=false` |
| Los chunks [se cargan y se envían más rápido](../../../../../rig/differences/chunk-sending.md), así que alguno puede empezar a funcionar antes o después | Activado | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` y `chunk-send-batches=1` |
| `/locate` encuentra la [estructura](../../../../../rig/differences/locate-nearest.md), el [bioma](../../../../../rig/differences/locate-biome-nearest.md) o el [punto de interés](../../../../../rig/differences/locate-poi-anywhere.md) más cercano a cualquier distancia y en otras dimensiones. Los ojos de ender y los delfines buscan como en vanilla | Activado | Sin ajuste |
| La tapa de un cofre [no se queda al revés](../../../../../rig/differences/container-viewers.md) cuando se teletransporta a un jugador que lo tenía abierto | Activado | Sin ajuste |
| A un jugador rápido, por ejemplo con propulsión acuática, [no se le devuelve atrás](../../../../../rig/differences/moves-after-hitch.md) cuando sus movimientos llegan juntos tras un tirón, y el registro avisa menos de los movimientos demasiado rápidos | Activado | `late-move-ticks=0` comprueba los movimientos como vanilla |
| Un jugador con 1.12.2 o anterior, al que un plugin deja entrar, [tiene más tiempo para responder](../../../../../rig/differences/resource-pack-load-seconds.md) mientras carga un paquete de recursos, antes de que el servidor lo desconecte | Activado | `resource-pack-load-seconds=0` |
| Cuando explota mucha TNT a la vez, [se puede repartir entre varios ticks](../../../../../rig/differences/tnt-max-tick-time.md) | Desactivado | `tnt-max-tick-time=0`, el valor por defecto |
| En los montones de vagonetas y barcas, [cada una puede empujar a menos](../../../../../rig/differences/vehicle-crowd-limit.md) | Desactivado | `vehicle-crowd-limit=0`, el valor por defecto |
| Cuando caen muchos bloques a la vez, [pueden esperar su turno](../../../../../rig/differences/falling-block-limit.md) | Desactivado | `falling-block-limit=0`, el valor por defecto |
| Los jugadores con 1.19.2 y anteriores a los que deja entrar un plugin [pueden chatear sin firmar](../../../../../rig/differences/unsigned-chat-for-older-versions.md) aunque se exija el chat seguro | Desactivado | `unsigned-chat-for-older-versions=false`, el valor por defecto |

Los ajustes están en `calcite.properties`. Reinicia el servidor después de cambiarlos. Donde se solapan árboles, minerales o estructuras de chunks vecinos, los bloques [también pueden variar](../../../../../rig/differences/chunk-generation-pipeline.md), igual que entre dos servidores vanilla con la misma semilla.

### La lista completa {#the-whole-list}

Cada punto en el que Calcite difiere de vanilla a propósito está listado junto con los casos del banco de pruebas que cubre, para que una corrección nunca oculte un fallo ni un fallo pase por corrección. Cada diferencia es un error de vanilla que Calcite corrige (`bug`), un exploit que cierra (`exploit`), algo en lo que Calcite hace más que vanilla (`feature`), Calcite identificándose como tal (`identity`), un atajo que los jugadores no pueden notar pero el banco de pruebas sí (`performance`) o comportamiento de vanilla que depende de su JVM o sistema (`platform`).

<!-- differences -->

La lista completa, con los casos de cada diferencia, está en [`rig/differences/`](../../../../../rig/differences/README.md).
