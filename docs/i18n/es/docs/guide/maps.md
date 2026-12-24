---
title: Mapas de mundos y generadores
description: Dibuja un mundo guardado o el terreno de un generador en un PNG, desde arriba, en corte o en 3D, comprueba que un generador crea los mismos chunks cada vez y compara las imágenes en CI.
---

# Mapas de mundos y generadores

Tres comandos muestran terreno sin iniciar un servidor ni el juego:

| Comando | Qué hace |
| --- | --- |
| `calcite --render WORLD` | Dibuja un mundo guardado. |
| `calcite --render-generator PLUGIN` | Dibuja el terreno que crea el generador de un plugin. |
| `calcite --check-generator PLUGIN` | Crea los mismos chunks varias veces y dice si salieron iguales. |

`vanilla` en lugar de `PLUGIN` es el generador del propio juego. Las imágenes son archivos PNG en la carpeta actual, salvo que `--out` diga otra cosa.

![Mapa de 512 × 512 bloques de terreno de vanilla, visto desde arriba](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Se dibujaron 1024 chunks de minecraft:overworld, de -256, -256 a 255, 255, en vanilla-blocks.png (512 × 512 píxeles)
```

## Dibujar un mundo guardado {#draw-a-saved-world}

Indica la carpeta del mundo:

```sh
./calcite --render world
```

Eso dibuja todo lo guardado del Overworld, desde arriba y con el norte en la parte superior. Solo necesita el mundo: ni EULA, ni plugins, ni archivos del juego.

- **Dibuja lo que está guardado.** Si el servidor está en marcha, ejecuta antes `save-all flush` en su consola. El mundo puede seguir abierto mientras se dibuja.
- **Solo lee.** Los chunks que guardó una versión anterior se actualizan para la imagen, y nada cambia en el mundo.
- **Lo que no se puede dibujar queda transparente:** los chunks que no existen o no están terminados, los que no se pueden leer y los que guardó una versión más reciente. Los dos últimos se cuentan en lo que imprime. Un chunk que el servidor esté escribiendo en ese momento puede ser uno de ellos, así que vuelve a dibujar si hay alguno.

## Dibujar un generador {#draw-a-generator}

`PLUGIN` puede ser:

- un archivo `.calcite` terminado;
- una carpeta que acepte `calcite --pack-plugin`;
- un archivo `.wasm` con su manifiesto al lado;
- la carpeta con el código fuente del plugin.

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

El plugin se copia antes de cargarlo, así que nada cambia en su carpeta. Un plugin sin WebAssembly se compila desde su código fuente. Eso necesita Calx y el SDK, que se busca donde diga el `calx.toml` del plugin, junto a su carpeta o en `plugins/sdk`. Después, el código del plugin se ejecuta en tu máquina sin aislamiento, así que indica solo uno en el que confíes. Como en un servidor, una biblioteca nativa ya compilada no puede generar terreno: consulta [Generación de mundo](../plugins/worldgen.md#when-it-runs).

Los chunks se crean como los crea `/pregen`, en una carpeta temporal que se borra al terminar. Los datos del juego salen de `cache` en la carpeta actual, donde los deja un servidor. Si no están, `eula=true` en `eula.txt` acepta el [EULA de Minecraft](https://aka.ms/MinecraftEULA) y permite descargarlos.

## Opciones {#options}

`--render` y `--render-generator` aceptan estas:

| Opción | Qué hace | Sin ella |
| --- | --- | --- |
| `--view blocks` | El bloque más alto de cada columna. Las pendientes llevan sombra, y el agua es más oscura cuanto más profunda. | Esta vista |
| `--view biomes` | Un color para cada bioma. | |
| `--view heights` | La altura del suelo: azul hasta el nivel del mar y después verde, amarillo, marrón y blanco. | |
| `--area X1,Z1,X2,Z2` | Los bloques de dos esquinas opuestas. | Todo lo guardado, o en un generador 512 × 512 bloques alrededor de 0, 0 |
| `--slice X1,Z1,X2,Z2` | Corta el suelo a lo largo de una línea y lo muestra de lado. | Un mapa desde arriba |
| `--look YAW,PITCH` | Muestra los bloques en 3D, vistos desde cualquier lado. Admite [más opciones](#look-at-it-in-3d). | Un mapa desde arriba |
| `--y LOW,HIGH` | El bloque más bajo y el más alto de un corte o de una imagen en 3D. | Toda la altura de la dimensión |
| `--only BLOCKS` | Muestra solo [estos bloques](#show-only-some-blocks). | Todos los bloques |
| `--without BLOCKS` | Omite estos bloques. | Todos los bloques |
| `--dimension ID` | La dimensión, como `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | Un píxel por cada N × N bloques, hasta 1024. | 1 |
| `--out FILE.png` | El archivo de la imagen. Si ya existe, se reemplaza. | Un nombre nuevo, como `world-the_nether-biomes.png` |

`--render-generator` también acepta estas:

| Opción | Qué hace | Sin ella |
| --- | --- | --- |
| `--seed N` | La semilla del mundo, un número o un texto como en `server.properties`. | 0 |
| `--view density` | Dibuja una función de densidad, la que indica `--function`. | |
| `--function ID` | La función de densidad, como `minecraft:overworld/final_density`. | |
| `--y N` | La altura a la que se dibuja una función de densidad en un mapa. | 64 |

Cada bloque tiene el color de su número de color de mapa, y cada bioma uno propio. Son colores de Calcite, no del juego. Un bloque o bioma de un plugin o de un paquete de datos recibe un color que sale de su nombre, el mismo en todas las imágenes.

## Cortar el suelo {#cut-through-the-ground}

Un corte muestra las cuevas, los salientes y de qué está hecho el suelo. El primer extremo de la línea queda a la izquierda:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Corte de 512 bloques de terreno de vanilla, con cuevas bajo el suelo](../../../../guide/images/slice.png)

La línea puede ir en cualquier dirección, y la imagen es tan ancha como larga es la línea. El aire es transparente. Con `--view biomes`, un bioma se ve más pálido donde no hay bloque. `--view heights` y `--area` no se pueden usar con un corte.

## Ver una función de densidad {#look-at-a-density-function}

El generador de vanilla, y paquetes de datos como Terralith, dan forma al suelo con funciones de densidad: piedra donde el valor está por encima de 0, aire o agua donde está por debajo. `--view density` dibuja una: marrón por encima de 0, azul por debajo y blanco en 0. Este es el corte anterior:

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Los valores de la función de densidad final en el mismo corte, marrones en el suelo y azules en el aire](../../../../guide/images/density.png)

```text
Se dibujó un corte de minecraft:overworld/final_density, de -256, 0 a 255, 0 y de la altura -64 a la 160, en vanilla-density-slice.png (512 × 225 píxeles)
Sus valores van de -0.45833334 a 0.43309215: azul por debajo de 0, marrón por encima de 0 y blanco en 0
```

Los colores son más intensos en el valor de la imagen más alejado de 0, así que dos imágenes pueden verse iguales con valores distintos. La última línea las distingue.

## Verlo en 3D {#look-at-it-in-3d}

`--look` muestra los bloques con su forma real. Recibe el giro y la inclinación en grados, los dos números que siguen a «Facing» en la pantalla F3 del juego: un giro de 0 mira al sur, 90 al oeste, 180 al norte y -90 al este, y una inclinación de 90 mira hacia abajo.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 bloques de terreno de vanilla en 3D, con cuevas y lagos en los lados por donde está cortado](../../../../guide/images/3d.png)

Por sí sola da una imagen isométrica con toda el área. Estas opciones la acompañan:

| Opción | Qué hace | Sin ella |
| --- | --- | --- |
| `--fov DEGREES` | Dibuja en perspectiva, con estos grados de arriba abajo, de 1 a 170. | Isométrica, o 70 con `--from` |
| `--from X,Y,Z` | Dónde está la cámara. | Donde cabe todo |
| `--size W,H` | El ancho y el alto de la imagen en píxeles. | 1280,960 |
| `--structures` | Dibuja una caja alrededor de cada estructura y otra alrededor de cada una de sus piezas. | Sin cajas |
| `--structure ID` | Muestra una sola estructura y nada a su alrededor. | Toda el área |

- **Cada bloque tiene un solo color,** el mismo que en un mapa, más claro arriba que en los lados. No hay texturas, luz ni sombras, ni mobs u otras entidades.
- **El agua, el cristal, el hielo y el slime son translúcidos,** igual donde son gruesos que donde son finos.
- **Para ver lo que hay bajo el suelo,** quita la parte de arriba con `--y`, por ejemplo `--y -64,30`.
- **Para acercarte,** dibuja primero con `--fov`. Así se indica dónde está la cámara, y `--from` recibe una posición más cercana.
- **Otras vistas:** `--view biomes` y `--view heights` colorean las mismas formas. `--view density`, `--slice` y `--scale` no se pueden usar con `--look`.

`--structure` busca la estructura en el área y, si hay varias, toma la más cercana al centro:

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![Una aldea de llanura sola en 3D, con sus casas, caminos y cultivos](../../../../guide/images/village.png)

Si no hay ninguna, enumera las estructuras que sí están.

## Mostrar solo algunos bloques {#show-only-some-blocks}

`--only` y `--without` reciben bloques y etiquetas de bloques separados por comas, en un mapa, en un corte y en 3D. Una etiqueta empieza por `#` y necesita comillas, porque la mayoría de las shells toma el resto de la línea como comentario. Esto muestra dónde están los diamantes:

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

En un mundo guardado, las etiquetas necesitan los datos del juego, que salen del mismo sitio que para un generador. Las etiquetas que añaden los paquetes de datos del mundo no se conocen.

## Comprobar un generador {#check-a-generator}

Un generador tiene que crear el mismo chunk cada vez, sin importar en qué orden se pidan los chunks ni cuántos hilos los creen. Si no, dos servidores con la misma semilla tienen mundos distintos.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
Lo mismo con --workers 1,4,8 y con --workers 8 en orden inverso. Chunks: 1024 de minecraft:overworld, de -256, -256 a 255, 255
```

Crea los chunks con 1, 4 y 8 hilos, luego con 8 otra vez en orden inverso, y compara sus bloques, biomas y entidades con los de la primera pasada. `--workers 1,16` prueba otros números, hasta 8. También acepta `--seed`, `--area` y `--dimension`.

Si un chunk es distinto, dice cuál y el primer bloque o bioma que no coincide, y termina con estado 1:

```text
El chunk 3, -2 no es igual con --workers 4 que con --workers 1
El bloque en 51, 64, -27 era minecraft:granite y ahora es minecraft:diorite
```

La causa habitual es un estado que el plugin conserva entre chunks, como un contador o un generador aleatorio propio. Usa [`worldgen_seed()`](../plugins/worldgen.md#calls) en su lugar.

Hay algo que no se comprueba. En un servidor con jugadores, los árboles y las menas se colocan en el orden en que se piden los chunks, como en vanilla, así que donde se juntan dos chunks puede haber diferencias de una vez a otra. La comprobación los coloca según la posición, como `/pregen`.

## Comparar imágenes en CI {#compare-pictures-in-ci}

Los mismos chunks dan el mismo archivo, byte a byte, así que una imagen guardada en el repositorio del plugin muestra cuándo cambia su terreno. Dibújala con una semilla y un área fijas, añádela al repositorio y deja que CI la dibuje otra vez sobre la anterior:

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

El script se detiene en el primer comando que falla, y `git diff` falla cuando una imagen ha cambiado. Si el cambio es intencionado, haz commit de las imágenes nuevas, y la pull request las muestra junto a las anteriores.

- Conserva la carpeta `cache` entre ejecuciones, y los datos del juego se descargan una sola vez.
- Una versión más reciente de Calcite o de Minecraft también puede cambiar una imagen. Vuelve a dibujarlas cuando cambies de versión.
- Para ver en qué se diferencian dos imágenes, usa [ImageMagick](https://imagemagick.org): `compare before.png after.png difference.png`.

Una imagen muestra solo lo que se ve en ella. `--check-generator` compara todos los bloques, pero solo entre sus propias pasadas, no entre dos versiones del plugin.

## Límites {#limits}

- **Tamaño:** 67 108 864 píxeles, como 8192 × 8192. Una imagen mayor se rechaza antes de dibujar nada. En un mapa o un corte, el mensaje indica el `--scale` más pequeño con el que cabe, y en 3D basta un `--size` menor.
- **Chunks que crea un generador:** 262 144, los que hay en 8192 × 8192 bloques.
- **Memoria:** un mundo guardado dibujado al tamaño máximo usa unos 700 MB. Un generador usa unos 600 MB para 1024 chunks y alrededor de 1,1 GB para 16 384.
- **Tiempo:** en un Intel Core i9-13900K con 32 hilos, un mapa de 1024 chunks de un generador tarda menos de un segundo, uno de 16 384 chunks 4,5 segundos, y la comprobación de 1024 chunks unos 6 segundos.
- **En 3D:** 4096 chunks, los que hay en 1024 × 1024 bloques, en una imagen de 16 384 píxeles por lado como máximo. En el mismo procesador, 1024 chunks usan unos 600 MB y tardan 1,3 segundos, y 4096 usan unos 900 MB y tardan 2,5 segundos, o 1 GB y 10 segundos en la imagen más grande.

Un comando que no puede hacer lo que se le pide dice por qué y termina con estado 1. Ctrl+C lo detiene, y borra lo que había creado.
