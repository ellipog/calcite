---
title: Ejecutar Calcite
description: Cómo ejecutar un servidor Calcite, desde compilarlo hasta dejar entrar jugadores, pregenerar chunks, usar proxies, la consola, grabaciones y perfilado.
---

# Ejecutar Calcite

Esta guía es para quien administra un servidor Calcite. Está escrita para el estado actual de Calcite, antes de su primer lanzamiento: descargas una compilación nightly o lo compilas desde el código fuente, y hace lo que indica el [estado](#what-works-today) de abajo. El sitio web renderiza estas páginas; aquí también son Markdown plano.

## Qué funciona hoy {#what-works-today}

Calcite ha superado las metas de las Fases 0 a 5 de su [plan](../PLAN.md), y la Fase 6, simulación, está cerrando. Un cliente de Minecraft: Java Edition puede:

- encontrarlo en la lista de servidores y unirse, en modo online con cuentas de Mojang o en modo offline, directamente o a través de un proxy Velocity;
- chatear, con chat firmado verificado igual que en vanilla;
- explorar mundos generados igual que en vanilla, en el Overworld, el Nether y el End, con datapacks como Terralith, mientras el servidor los guarda y carga en el formato de vanilla;
- jugar en supervivencia igual que en vanilla: romper, colocar y usar bloques y objetos, inventarios, fabricación, fundición, pociones, encantamientos y comercio; mobs con su IA, cría y aparición; redstone, fluidos y ticks de bloques; combate, efectos, botín y avances; incursiones, el Dragón del End y el Wither.

El banco de pruebas compara cada una de estas cosas con el servidor oficial de vanilla, paquete por paquete; las [diferencias](../../rig/differences/README.md) que Calcite mantiene a propósito están documentadas. Los comandos de vanilla funcionan, entre ellos `ban`, `whitelist` y `op`, junto con funciones de datapacks, predicados, modificadores de objetos y recetas, `/reload` y `/datapack`. Cuando se alcanza una función que Calcite todavía no tiene, se registra en la consola como "… isn't in Calcite yet". Los plugins llegan en la Fase 7.

En Linux y macOS, los jugadores permanecen conectados mientras el servidor se reinicia en una compilación nueva, y también ante un fallo, perdiendo como máximo alrededor de un cuarto de segundo de partida: consulta [Reinicios, fallos y alojamiento](../hosting.md).

## Páginas {#pages}

1. [Primeros pasos](start.md)
2. [Configuración](configuration.md)
3. [Reinicios, fallos y alojamiento](../hosting.md)
4. [Pregenerar chunks](../pregen.md)
5. [Detrás de un proxy](proxies.md)
6. [La consola](console.md)
7. [Grabación y reproducción](recording.md)
8. [Mundos y vanilla](vanilla.md)
9. [Perfilado](profiling.md)
