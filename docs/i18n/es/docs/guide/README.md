---
title: Ejecutar Calcite
description: Instalación, configuración, pregeneración, proxies, consola y perfilado.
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
2. [Jugar con amigos](friends.md)
3. [Configuración](configuration.md)
4. [Reinicios, fallos y alojamiento](../hosting.md)
5. [Cómo reiniciar un servidor de Minecraft sin expulsar a los jugadores](restart-without-kicking.md)
6. [Docker y paneles de alojamiento](docker.md)
7. [Pregenerar chunks](../pregen.md)
8. [Detrás de un proxy](proxies.md)
9. [La consola](console.md)
10. [Instalar plugins](installing-plugins.md)
11. [Cómo montar un servidor de Create con plugins](create-server.md)
12. [Grabación y reproducción](recording.md)
13. [Mundos y vanilla](vanilla.md)
14. [Mapas de mundos y generadores](maps.md)
15. [Perfilado](profiling.md)
16. [Tu primer plugin nativo en Calx](../plugins/first-plugin.md)
