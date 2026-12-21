# Pregenerar chunks

Calcite puede generar los chunks de un área por adelantado, como hace el mod Chunky, para que los jugadores que exploran allí nunca esperen a la generación de mundo. Viene integrado: no hay que instalar nada. El comando es `/pregen`, con los subcomandos de Chunky, así que lo que ya conoces sigue sirviendo. Solo pueden usarlo la consola y los operadores de nivel 4, ya que puede mantener ocupados todos los hilos de generación durante horas.

## Inicio rápido {#quick-start}

```
pregen radius 5000
pregen start
```

Eso genera todos los chunks dentro de un cuadrado de 5000 bloques alrededor de 0, 0, en la dimensión en la que estás, o en el Overworld desde la consola. La consola informa del avance cada 5 segundos, y el panel de estado muestra cuánto lleva y a qué velocidad:

```
Pregen minecraft:overworld: 36466 of 62500 chunks (58.35%), 2071 a second, 19 s spent, 13 s left, at 63, 30
Pregen minecraft:overworld done: 62500 chunks in 31 s, 1956 a second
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

Los jugadores tienen prioridad. Mientras se cargan los chunks de un jugador en esa dimensión, al conectarse o al desplazarse hacia terreno nuevo, la tarea no inicia chunks nuevos y su línea de progreso dice `giving way to players`. Continúa en cuanto entran sus chunks. En nuestra máquina de pruebas, un cliente real conectándose con distancia de visión 32 recibió el 90% de sus chunks en 2.8 s sin pregeneración activa y en 3.5 a 3.7 s con una en marcha.

Un chunk pregenerado es idéntico al que habría generado un jugador al caminar hasta allí.

En nuestra máquina de pruebas, con 32 hilos, el Overworld de un mundo nuevo pregenera a unos 2000 chunks por segundo: un radio de 2000 bloques, 62 500 chunks, tarda 31 segundos con un uso máximo de memoria de 764 MB. Va tan rápido como Calcite genera chunks, así que escala con más núcleos. `chunk-workers` en calcite.properties ajusta cuántos hilos generan chunks.
