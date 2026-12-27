---
title: Ejecutar Calcite
description: Guías para llevar un servidor de Minecraft con Calcite. Instalación, amigos, paso desde vanilla o Paper, Docker, Pterodactyl, lag, plugins y ajustes.
---

# Ejecutar Calcite

## Qué funciona hoy {#what-works-today}

Calcite ha superado las metas de las Fases 0 a 6 de su [plan](../../../../PLAN.md). A la Fase 7, plugins, le quedan dos metas: las fichas de ports de mods del lado del servidor en el directorio de plugins, y los plugins que guardan los mundos por sí mismos. Un cliente de Minecraft: Java Edition puede:

- encontrarlo en la lista de servidores y unirse, en modo online con cuentas de Mojang o en modo offline, directamente o a través de un proxy Velocity;
- chatear, con chat firmado verificado igual que en vanilla;
- explorar mundos generados igual que en vanilla, en el Overworld, el Nether y el End, con datapacks como Terralith, mientras el servidor los guarda y carga en el formato de vanilla;
- jugar en supervivencia igual que en vanilla: romper, colocar y usar bloques y objetos, inventarios, fabricación, fundición, pociones, encantamientos y comercio; mobs con su IA, cría y aparición; redstone, fluidos y ticks de bloques; combate, efectos, botín y avances; incursiones, el Dragón del End y el Wither.

El banco de pruebas compara cada una de estas cosas con el servidor oficial de vanilla, paquete por paquete; las [diferencias](../../../../../rig/differences/README.md) que Calcite mantiene a propósito están documentadas. Los comandos de vanilla funcionan, entre ellos `ban`, `whitelist` y `op`, junto con funciones de datapacks, predicados, modificadores de objetos y recetas, `/reload` y `/datapack`. Cuando se alcanza una función que Calcite todavía no tiene, se registra en la consola como "… isn't in Calcite yet". Los [plugins](installing-plugins.md) se instalan con `/plugin`.

En Linux y macOS, los jugadores permanecen conectados mientras el servidor se reinicia en una compilación nueva, y también ante un fallo, perdiendo como máximo alrededor de un cuarto de segundo de partida: consulta [Reinicios, fallos y alojamiento](../hosting.md).

## Páginas {#pages}

1. [Primeros pasos](start.md)
2. [Servidor de Minecraft para jugar con amigos](friends.md)
3. [Pasar de vanilla o Paper a Calcite](vanilla.md)
4. [Configuración](configuration.md)
5. [Reinicios, fallos y alojamiento](../hosting.md)
6. [Servidor de Minecraft en Docker](docker.md)
7. [Egg para Pterodactyl y Pelican](pterodactyl.md)
8. [Cómo quitar el lag del servidor](lag.md)
9. [Analizar el lag del servidor](profiling.md)
10. [Cómo pregenerar chunks](../pregen.md)
11. [Detrás de un proxy](proxies.md)
12. [La consola](console.md)
13. [Instalar plugins](installing-plugins.md)
14. [Grabación y reproducción](recording.md)
15. [Mapas de mundos y generadores](maps.md)
16. [Tu primer plugin nativo en Calx](../plugins/first-plugin.md)
