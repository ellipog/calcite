---
title: Cómo pregenerar chunks
description: Pregenera los chunks de un mundo de Minecraft con /pregen antes de que los jugadores lo exploren, para que no esperen al terreno nuevo. Tiene los subcomandos del mod Chunky.
---

# Cómo pregenerar chunks

Calcite puede generar los chunks de un área por adelantado, como hace el mod Chunky, para que los jugadores que exploran allí nunca esperen a la generación de mundo. Viene integrado: no hay que instalar nada. El comando es `/pregen`, con los subcomandos de Chunky, así que lo que ya conoces sigue sirviendo. Solo pueden usarlo la consola y los operadores de nivel 4, ya que puede mantener ocupados todos los hilos de generación durante horas.

## Inicio rápido {#quick-start}

```
pregen radius 5000
pregen start
```

Eso genera todos los chunks dentro de un cuadrado de 5000 bloques alrededor de 0, 0, en la dimensión en la que estás, o en el Overworld desde la consola. La consola informa del avance cada 5 segundos, y el panel de estado muestra cuánto lleva y a qué velocidad:

```
Pregeneración minecraft:overworld: 36466 de 62500 chunks (58,35 %), 2071 por segundo, 19 s transcurridos, 13 s restantes, en 63, 30
Pregeneración de minecraft:overworld completada: 62500 chunks en 31 s, 1956 por segundo
```

## Elegir qué generar {#choosing-what-to-generate}

Cada jugador, y la consola, tiene su propia selección. Empieza con el valor predeterminado de Chunky: un cuadrado de 500 bloques alrededor de 0, 0, región por región. La de un jugador se olvida cuando se va. Estos comandos la modifican, y el siguiente `pregen start` la utiliza:

| Comando | Qué hace |
| --- | --- |
| `pregen dimension <dimension>` | La dimensión, como `minecraft:the_nether`. También funciona `pregen world <dimension>` de Chunky. Hasta que se configure, usa la dimensión en la que estás. |
| `pregen center [<x> <z>]` | El centro, en bloques. Sin `x` ni `z`, usa tu posición actual. |
| `pregen spawn` | Coloca el centro en el spawn del mundo. |
| `pregen radius <radius> [<radius_z>]` | El radio, en bloques. Un rectángulo o una elipse pueden llevar otro radio en el eje `z`. |
| `pregen shape <shape>` | `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` o `star`. La primera punta de `triangle`, `pentagon`, `hexagon` o `star` apunta al norte. |
| `pregen pattern <pattern>` | El orden en que se generan los chunks: `region`, los 32 × 32 chunks de un archivo de región de una vez, que escribe cada archivo de golpe y es el más rápido; `concentric`, anillos cuadrados desde el centro; `spiral`, una espiral hacia afuera; o `loop`, fila por fila. |
| `pregen worldborder` | Un cuadrado del tamaño del borde del mundo más amplio posible, 29 999 984 bloques alrededor de 0, 0, sin importar cómo esté ajustado el borde del propio mundo. |
| `pregen selection` | Muestra cuál es la selección actual y cuántos chunks incluye. |

Un chunk entra en el área cuando su centro queda dentro de la forma.

## Tareas en ejecución {#running-tasks}

| Comando | Qué hace |
| --- | --- |
| `pregen start` | Empieza a generar la selección. Cada dimensión puede tener una tarea a la vez. |
| `pregen pause` | Pausa todas las tareas. Los chunks en curso terminan primero. |
| `pregen continue` | Reanuda todas las tareas pausadas. |
| `pregen cancel` | Cancela todas las tareas. |
| `pregen progress` | Informa del avance de cada tarea. |
| `pregen quiet <seconds>` | Con qué frecuencia se informa el avance en la consola: cada 5 segundos hasta que se cambie. |
| `pregen silent` | Desactiva o vuelve a activar esas líneas de progreso y las del chat del jugador que inició una tarea. El inicio, fin, pausa y cancelación se siguen anunciando. |

El jugador que inició una tarea recibe un aviso en el chat cada vez que se completa una décima parte y cuando termina. Los operadores reciben aviso cuando una tarea empieza, se pausa, se reanuda o se cancela, igual que vanilla les avisa de otros comandos.

## Cómo funciona {#how-it-works}

Una tarea mantiene hasta 1024 chunks a la vez o, si no hay nadie conectado, 64 por cada hilo de generación, entre 192 y 1536. Carga cada uno con su propio ticket y lo libera en cuanto el chunk queda completamente generado e iluminado. Después el chunk se guarda y se descarga, de modo que la memoria se mantiene estable sin importar lo grande que sea el área. Un chunk que ya estaba guardado completamente generado se lee en lugar de volver a generarse.

Las tareas sobreviven a reinicios y fallos. El progreso de cada una se guarda en `data/calcite/pregen.dat` del mundo: al iniciar, pausar, reanudar, cancelar o terminar, cada 30 segundos mientras corre y con cada guardado del mundo. Cuando el servidor arranca, cada tarea retoma donde estaba, pausada si estaba pausada. Los chunks que estaban en proceso al detenerse se vuelven a generar o se leen.

Si se desactiva un plugin que genera los chunks de una dimensión, la tarea de esa dimensión se pausa y lo avisa. Corrige el plugin, reinicia el servidor y ejecuta `pregen continue`.

Los jugadores tienen prioridad. Mientras se cargan los chunks de un jugador en esa dimensión, al conectarse o al desplazarse hacia terreno nuevo, la tarea no inicia chunks nuevos y su línea de progreso dice `giving way to players`. Continúa en cuanto entran sus chunks. En nuestra máquina de pruebas, un cliente real conectándose con distancia de visión 32 recibió el 90% de sus chunks en 2.8 s sin pregeneración activa y en 3.5 a 3.7 s con una en marcha.

Un chunk pregenerado es el que habría generado un jugador al caminar hasta allí, salvo detalles como las menas y las manchas de granito. Estos dependen del orden en que se generan los chunks, como en vanilla, y pueden variar donde se juntan dos pregeneraciones o donde una se reinició.

En nuestra máquina de pruebas, con 32 hilos, el Overworld de un mundo nuevo pregenera a unos 2000 chunks por segundo: un radio de 2000 bloques, 62 500 chunks, tarda 31 segundos con un uso máximo de memoria de 764 MB. Va tan rápido como Calcite genera chunks, así que escala con más núcleos. `chunk-workers` en calcite.properties ajusta cuántos hilos generan chunks.

La [calculadora de pregeneración](https://calcitemc.com/es/pregeneration-calculator) da los chunks, el tiempo y el espacio en disco de un radio o un borde del mundo.

## Con una tarjeta gráfica {#with-a-graphics-card}

Una tarjeta gráfica puede calcular la mayor parte del terreno de cada chunk nuevo: la piedra, las cuevas y el agua y la lava que hay en ellas. El procesador sigue encargándose de los biomas, la superficie, las menas, las estructuras, las plantas y la luz. Con el servidor en cuatro núcleos de un Core i9-13900K, una RTX 4090 le quitó al procesador entre un 5 y un 10 % del trabajo de pregenerar el Overworld. Le quita más donde el terreno es una parte mayor del trabajo. Los gráficos pequeños integrados en un procesador pueden ser demasiado lentos para ayudar.

Está desactivado hasta que `gpu-worldgen`, en calcite.properties, diga lo contrario:

| `gpu-worldgen` | Cuándo se usa la tarjeta |
| --- | --- |
| `off` | Nunca. Es el valor predeterminado. |
| `pregen` | Mientras `/pregen` está en marcha. Se libera un minuto después, y los chunks vuelven a generarse en el procesador. |
| `always` | Para todos los chunks nuevos, también durante la partida. |

Para generar un mundo antes de abrir el servidor, pon `gpu-worldgen=pregen`, inicia el servidor y ejecuta `pregen start` desde la consola antes de que entre nadie. Después no hay que cambiar nada: cuando la tarea termina, el servidor deja de usar la tarjeta.

Los chunks son los mismos con tarjeta o sin ella. Antes de usar una tarjeta, Calcite le hace calcular unos miles de operaciones y, si algún resultado no es igual al del procesador, no la usa. Después, la tarjeta calcula cada chunk dos veces, y el procesador calcula también los primeros 16 y, a partir de ahí, uno de cada 16. Si dos resultados de un mismo chunk no coinciden, la tarjeta no vuelve a usarse hasta que se reinicie el servidor, y el registro lo indica. Así se descubre una tarjeta que falla de vez en cuando antes de que un chunk erróneo llegue al mundo. Una que se equivoca las dos veces de la misma manera solo se descubre cuando el procesador también calcula ese chunk, así que antes puede haber algunos chunks erróneos. En ese caso, el registro indica qué archivos de región tienen chunks hechos por la tarjeta, para que puedas volver a generarlos. No uses una tarjeta inestable o con demasiado overclock.

La tarjeta necesita un controlador con OpenCL, que en Windows viene con el controlador gráfico habitual y en Linux puede ser un paquete aparte, y doble precisión, que las de Apple no tienen. Se ha probado con una tarjeta NVIDIA y otra AMD. Si hay varias, `gpu-worldgen-device` elige una por parte de su nombre, como `nvidia`. La primera vez, el controlador tarda unos segundos en compilar lo que ejecuta, y hasta entonces los chunks los genera el procesador.

Nada espera a la tarjeta. Si no termina un chunk a tiempo, lo genera el procesador. Si no hay tarjeta o controlador, el servidor explica por qué y lo genera todo en el procesador. El controlador se ejecuta en un proceso propio, así que, si falla o se cuelga, el servidor sigue funcionando: vuelve a probar la tarjeta al cabo de unos segundos y deja de usarla tras tres fallos seguidos.

Algunos chunks se generan siempre en el procesador: los que están junto a chunks de una versión anterior, que se fusionan con ellos, y los de una dimensión cuyo paquete de datos usa algo que la tarjeta no puede calcular con exactitud. Con algunos paquetes de datos, la tarjeta solo hace una parte del terreno de una dimensión y ahorra menos. Cuando una dimensión queda fuera o se hace solo en parte, el registro lo dice y explica por qué.
