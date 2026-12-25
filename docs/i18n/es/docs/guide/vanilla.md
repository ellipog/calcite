---
title: Mundos y vanilla
description: Paridad con vanilla, diferencias intencionadas y migración de mundos.
---

# Mundos y vanilla

Calcite busca hacer lo mismo que vanilla, bit por bit, en todo aquello que un jugador, una granja o un datapack pueda notar. Las excepciones son los errores y exploits de vanilla, que corrige y documenta.

## Cómo se verifica {#how-its-checked}

Un banco de pruebas oráculo ejecuta las mismas entradas sobre el código del servidor vanilla y sobre el de Calcite, y compara los resultados bit por bit: los flotantes como bits sin procesar, así que un resultado casi igual cuenta como fallo. Los resultados de vanilla se graban una vez y sus hashes se guardan en el repositorio, y Calcite se evalúa contra ellos en cada cambio. El banco cubre, entre otras cosas:

- **Generación de mundo.** El Overworld, el Nether y el End pasan las suites de generación de mundo sobre la cuadrícula de semillas del banco, bloque por bloque. Con Terralith y Terratonic, cada uno de los 264 chunks muestreados tiene todo lo que debe coincidir con vanilla; los bloques que difieren son aquellos que dependen del orden en que se decoran los chunks, algo que vanilla tampoco fija.
- **Iluminación.** Cada bloque obtiene el mismo nivel de luz, de 0 a 15, que en vanilla, en todas las cargas de trabajo.
- **El protocolo.** Las suites de inicio de sesión y configuración coinciden con vanilla paquete por paquete, y el cliente oficial de Mojang se conecta, camina y chatea.
- **Guardado.** Un mundo creado por vanilla, cargado y guardado por Calcite, se vuelve a leer en vanilla.
- **Determinismo (lockstep).** Una sesión grabada en varios hilos, reproducida en uno solo, produce los mismos paquetes y las mismas líneas de registro.

Cómo funciona el banco de pruebas y cómo ejecutarlo se describe en [su README](../../../../../rig/README.md).

## Mover un mundo {#moving-a-world}

Los mundos van y vuelven sin problemas: Calcite lee y escribe el formato de vanilla, sus archivos de región, `level.dat`, los datos de los jugadores y el resto, así que un mundo puede pasar de vanilla a Calcite y volver. Conserva una copia de seguridad de todos modos: Calcite es una versión preliminar.

Un mundo de Paper 26.4.1 se abre tal cual. Paper guarda la semilla, las reglas del juego, el clima, la hora, el comerciante ambulante y las funciones programadas en la carpeta de cada dimensión, y Calcite usa los del Overworld para todo el mundo. Los archivos de Paper se quedan como están.

Calcite actualiza un mundo de una versión anterior igual que vanilla, con las correcciones de datos de vanilla de 1.9 en adelante; como vanilla, lee cualquier mundo más antiguo como si fuera de 1.9. Un mundo que sigue en el formato McRegion, de antes de 1.2, no se abre.

## Datapacks {#data-packs}

Los datapacks de un mundo, en su carpeta `datapacks`, se cargan igual que en vanilla, con sus superposiciones y filtros, y los paquetes de generación de mundo como Terralith y Terratonic generan el terreno igual que en vanilla. Los datos propios de vanilla provienen del jar del cliente de Mojang, leído desde un juego instalado o descargado la primera vez; Calcite no contiene código ni recursos de Mojang.

## Diferencias deliberadas {#deliberate-differences}

Cada punto en el que Calcite difiere de vanilla a propósito está listado junto con los casos del banco de pruebas que cubre, para que una corrección nunca oculte un fallo ni un fallo pase por corrección. Cada diferencia es un error de vanilla que Calcite corrige (`bug`), un exploit que cierra (`exploit`), algo en lo que Calcite hace más que vanilla (`feature`), Calcite identificándose como tal (`identity`), un atajo que los jugadores no pueden notar pero el banco de pruebas sí (`performance`) o comportamiento de vanilla que depende de su JVM o sistema (`platform`).

<!-- differences -->

La lista completa, con los casos de cada diferencia, está en [`rig/differences/`](../../../../../rig/differences/README.md).
