---
title: ¿Cuánta RAM necesita un servidor de Minecraft?
description: Cuánta memoria usa un servidor de Minecraft con Calcite y vanilla, medido con 1 a 20 jugadores, cuánta recomienda Paper y qué es lo que más consume.
---

# ¿Cuánta RAM necesita un servidor de Minecraft?

Depende sobre todo de cuánto mundo esté cargado: hasta dónde ven los jugadores y a qué distancia están unos de otros.

## Calcite {#calcite}

Calcite no es un programa de Java, así que no hay que asignarle memoria. Usa la memoria que necesita y la libera cuando los jugadores se van.

Calcite 1.0.0 en Linux con 4 hilos de procesador, en un mundo nuevo y con una distancia de visión de 10:

| Jugadores conectados | Memoria usada | Funcionó con un límite de |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 en el mismo sitio | 320 MiB | 512 MiB |
| 5, lejos unos de otros | De 800 a 900 MiB | 1 GiB |
| 10, lejos unos de otros | De 1,2 a 1,3 GiB | 2 GiB |
| 20, lejos unos de otros | De 1,9 a 2,2 GiB | 3 GiB. Con 2 GiB se quedó sin memoria |

Sin nadie conectado usó 105 MiB.

Los jugadores eran bots que caminaban. Los que estaban lejos unos de otros se repartían por 6000 bloques de terreno nuevo, así que cada uno tenía cargada su propia parte del mundo y ninguno la compartía. No había plugins, y el procesador era un i9-13900K. Con sus 32 hilos, 20 jugadores lejos unos de otros usaron de 2,2 a 2,6 GiB.

- **Deja memoria libre para los reinicios.** El servidor nuevo arranca antes de que se detenga el antiguo, así que durante unos segundos hay dos en marcha. Con 10 jugadores lejos unos de otros y 32 hilos, la memoria subió de 1,6 a 2,3 GiB durante un reinicio.
- **Mira cuánta usa ahora** con `tps` en la consola.

### Usar menos cuando no hay nadie conectado {#use-less-while-nobody-is-online}

En Linux y macOS, pon esto en `calcite.properties`:

```properties
deep-sleep=true
```

El servidor se apaga cuando lleva un minuto sin nadie conectado y vuelve a arrancar cuando alguien entra. Dormido en Linux, usa menos de 1 MB. Mientras tanto, el mundo se queda parado. Consulta [Suspensión profunda](../hosting.md#deep-sleep).

## Paper y otros servidores de Java {#paper-and-other-java-servers}

La memoria de un servidor de Java se asigna con `-Xms` y `-Xmx`, los dos con el mismo valor:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

El servidor va ocupando toda esa memoria mientras funciona, no la libera cuando los jugadores se van y necesita más aparte. El servidor de Mojang para 26.4.1, con los mismos bots y los mismos 4 hilos:

| Jugadores conectados | `-Xmx` | Memoria usada |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 en el mismo sitio | `1G` | 1,4 GiB |
| 5, lejos unos de otros | `1G` | 1,6 GiB |

La [documentación de Paper](https://docs.papermc.io/paper/aikars-flags/) recomienda al menos entre 6 y 10 GB, por pocos jugadores que haya. Para un modpack, mira lo que dice su página.

- **No le des toda la memoria.** Paper recomienda dejar el `-Xmx` entre 1000 y 1500 MB por debajo de lo que te da tu hosting, es decir, `-Xmx6500M` en un servidor de 8 GB.
- **Más no siempre es mejor.** Por encima de lo que el servidor necesita, la memoria extra no ayuda en nada contra el lag.

## Qué consume más memoria {#what-uses-the-most}

- **La distancia de visión.** Con 10, cada jugador tiene 473 chunks a su alrededor. Con 16, son 1057. Lo primero es bajar `view-distance` en `server.properties`.
- **Los jugadores lejos unos de otros.** Cada uno necesita su propia parte del mundo. 20 jugadores en el mismo sitio usaron más o menos lo mismo que uno.
- **Los mods y los plugins.** Mira cuánta memoria dice cada uno que necesita.

Si el servidor tiene lag pero le queda memoria, añadir más no servirá de nada. Mejor usa [el profiler](profiling.md).
