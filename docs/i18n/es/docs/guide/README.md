---
title: Ejecutar Calcite
description: Guías para llevar un servidor de Minecraft con Calcite. Instalación, amigos, paso desde vanilla o Paper, Docker, Pterodactyl, lag, plugins y ajustes.
---

# Ejecutar Calcite

## Paridad con vanilla {#what-works-today}

Calcite ofrece paridad completa con vanilla para Minecraft: Java Edition. Un cliente puede:

- encontrarlo en la lista de servidores y unirse, en modo online con cuentas de Mojang o en modo offline, directamente o a través de un proxy Velocity;
- chatear, con chat firmado verificado igual que en vanilla;
- explorar mundos generados igual que en vanilla, en el Overworld, el Nether y el End, con datapacks como Terralith, mientras el servidor los guarda y carga en el formato de vanilla;
- jugar en supervivencia igual que en vanilla: romper, colocar y usar bloques y objetos, inventarios, fabricación, fundición, pociones, encantamientos y comercio; mobs con su IA, cría y aparición; redstone, fluidos y ticks de bloques; combate, efectos, botín y avances; incursiones, el Dragón del End y el Wither.

El banco de pruebas oráculo compara todo esto con el servidor de Mojang, paquete por paquete y bit por bit; las [diferencias deliberadas](../../../../../rig/differences/README.md) que Calcite mantiene a propósito (como errores y exploits corregidos) están documentadas, y cualquier otra diferencia es un error. Los comandos de vanilla funcionan, entre ellos `ban`, `whitelist` y `op`, junto con funciones de datapacks, predicados, modificadores de objetos y recetas, `/reload` y `/datapack`. Si un jugador llega a toparse con un caso límite aún sin implementar, Calcite lo registra en la consola como "… isn't in Calcite yet" para que pueda notificarse y corregirse. Los [plugins](installing-plugins.md) se instalan con `/plugin`.

En Linux y macOS, los jugadores permanecen conectados mientras el servidor se reinicia en una compilación nueva, y también ante un fallo, perdiendo como máximo alrededor de un cuarto de segundo de partida: consulta [Reinicios, fallos y alojamiento](../hosting.md).

## Páginas {#pages}

1. [Primeros pasos](start.md)
2. [Servidor de Minecraft para jugar con amigos](friends.md)
3. [Pasar de vanilla o Paper a Calcite](vanilla.md)
4. [Configuración](configuration.md)
5. [¿Cuánta RAM necesita un servidor de Minecraft?](server-ram.md)
6. [Reinicios, fallos y alojamiento](../hosting.md)
7. [Cómo reiniciar un servidor de Minecraft sin expulsar a los jugadores](restart-without-kicking.md)
8. [Servidor de Minecraft en Docker](docker.md)
9. [Egg para Pterodactyl y Pelican](pterodactyl.md)
10. [Cómo quitar el lag del servidor](lag.md)
11. [Analizar el lag del servidor](profiling.md)
12. [Cómo pregenerar chunks](../pregen.md)
13. [Detrás de un proxy](proxies.md)
14. [Varios servidores en un mismo puerto](network.md)
15. [Cómo dejar entrar versiones anteriores de Minecraft en tu servidor](older-versions.md)
16. [Cómo evitar el x-ray en un servidor de Minecraft](stop-xray.md)
17. [La consola](console.md)
18. [Instalar plugins](installing-plugins.md)
19. [Cómo montar un servidor de Create con plugins](create-server.md)
20. [Cómo usar Distant Horizons en un servidor](distant-horizons.md)
21. [Grabación y reproducción](recording.md)
22. [Mapas de mundos y generadores](maps.md)
23. [Cómo hacer un plugin de Minecraft sin Java](plugin-without-java.md)
24. [Tu primer plugin nativo en Calx](../plugins/first-plugin.md)
